// The match itself: two fighters, a round timer, best-of-three rounds, hitstop,
// screen shake and hit sparks. It owns the rules; fighter.js owns how a fighter
// moves, render.js owns how it all looks.

import { FIELD, FIGHTERS, HITSTOP, INTRO_TIME, KO_HOLD_TIME, MATCH_END_TIME, ROUNDS_TO_WIN, ROUND_TIME, STEP } from './config.js';
import { applyHit, createFighter, resetFighter, stepFighter } from './fighter.js';
import { createRandom } from './random.js';

export const PHASE_INTRO = 'intro';
export const PHASE_FIGHT = 'fight';
export const PHASE_KO = 'ko';
export const PHASE_MATCH_END = 'matchEnd';

export const EVENT_NONE = 0;
export const EVENT_HIT = 1;
export const EVENT_BLOCKED = 2;
export const EVENT_KO = 4;
export const EVENT_ROUND = 8;
export const EVENT_FIGHT = 16;

export function createWorld(random) {
  const world = {
    random: random || createRandom(1),
    p1: createFighter(FIGHTERS.ember, 420, 1),
    p2: createFighter(FIGHTERS.tide, 860, -1),
    phase: PHASE_INTRO,
    phaseTime: 0,
    round: 1,
    timer: ROUND_TIME,
    hitstop: 0,
    shake: 0,
    sparks: [],
    banner: '',
    winner: null,
    matchWinner: null,
    roundWinner: null,
  };
  return world;
}

export function resetMatch(world) {
  world.p1.roundsWon = 0;
  world.p2.roundsWon = 0;
  world.round = 1;
  world.matchWinner = null;
  startRound(world);
}

export function startRound(world) {
  resetFighter(world.p1, 420, 1);
  resetFighter(world.p2, 860, -1);
  world.phase = PHASE_INTRO;
  world.phaseTime = 0;
  world.timer = ROUND_TIME;
  world.hitstop = 0;
  world.shake = 0;
  world.sparks = [];
  world.banner = `Round ${world.round}`;
  world.winner = null;
  world.roundWinner = null;
}

function spawnSparks(world, x, y, color, count, speed) {
  for (let i = 0; i < count; i += 1) {
    const angle = world.random.range(0, Math.PI * 2);
    const velocity = world.random.range(speed * 0.3, speed);
    world.sparks.push({
      x,
      y,
      vx: Math.cos(angle) * velocity,
      vy: Math.sin(angle) * velocity - 60,
      life: world.random.range(0.18, 0.38),
      maxLife: 0.38,
      size: world.random.range(3, 7),
      color,
    });
  }
}

function resolveHit(world, attacker, defender, landed) {
  const { kind, move } = landed;
  const blocked = defender.state === 'block' && defender.onGround;
  const result = applyHit(defender, { ...move, kind }, blocked, attacker.facing);
  const hitX = attacker.facing > 0
    ? defender.x - defender.def.width / 2
    : defender.x + defender.def.width / 2;
  const hitY = defender.y - defender.def.height * 0.6;
  const sparkColor = blocked ? '#cfd6e4' : attacker.def.bright;
  spawnSparks(world, hitX, hitY, sparkColor, blocked ? 6 : 14, blocked ? 220 : 420);
  world.shake = Math.max(world.shake, blocked ? 3 : kind === 'special' ? 10 : 6);
  world.hitstop = HITSTOP[blocked ? 'jab' : kind] * STEP;
  if (result.ko) {
    world.phase = PHASE_KO;
    world.phaseTime = 0;
    world.hitstop = HITSTOP.ko * STEP;
    world.shake = 14;
    world.winner = attacker;
    world.roundWinner = attacker;
    attacker.roundsWon += 1;
    spawnSparks(world, hitX, hitY, attacker.def.bright, 26, 560);
    if (attacker.roundsWon >= ROUNDS_TO_WIN) {
      world.matchWinner = attacker;
    }
    return EVENT_KO;
  }
  return blocked ? EVENT_BLOCKED : EVENT_HIT;
}

function endRoundByTimer(world) {
  const p1 = world.p1;
  const p2 = world.p2;
  world.phase = PHASE_KO;
  world.phaseTime = 0;
  world.banner = 'Time up';
  if (p1.health === p2.health) {
    world.winner = null;
    world.roundWinner = null;
    return EVENT_ROUND;
  }
  const winner = p1.health > p2.health ? p1 : p2;
  world.winner = winner;
  world.roundWinner = winner;
  winner.roundsWon += 1;
  if (winner.roundsWon >= ROUNDS_TO_WIN) world.matchWinner = winner;
  return EVENT_ROUND;
}

/**
 * Advance the match one fixed step. `inputs` is { p1: {...}, p2: {...} } in the
 * shape stepFighter takes. Returns an EVENT_* bitmask for sounds and announcements.
 */
export function stepWorld(world, inputs) {
  let events = EVENT_NONE;
  world.phaseTime += STEP;

  // Sparks always drift and fade, even during hitstop.
  for (let i = world.sparks.length - 1; i >= 0; i -= 1) {
    const spark = world.sparks[i];
    spark.life -= STEP;
    spark.x += spark.vx * STEP;
    spark.y += spark.vy * STEP;
    spark.vy += 900 * STEP;
    if (spark.life <= 0) world.sparks.splice(i, 1);
  }
  world.shake = Math.max(0, world.shake - STEP * 40);

  // The ghost bar (recent damage) drains toward the live health, slowly.
  for (const fighter of [world.p1, world.p2]) {
    if (fighter.healthGhost > fighter.health) {
      fighter.healthGhost = Math.max(fighter.health, fighter.healthGhost - STEP * 34);
    } else {
      fighter.healthGhost = fighter.health;
    }
  }

  if (world.phase === PHASE_INTRO) {
    if (world.phaseTime >= INTRO_TIME) {
      world.phase = PHASE_FIGHT;
      world.phaseTime = 0;
      world.banner = 'Fight!';
      return EVENT_FIGHT;
    }
    return events;
  }
  if (world.phase === PHASE_KO) {
    // Let the loser fall and the winner pose; then the next round, or the match end.
    if (world.phaseTime >= KO_HOLD_TIME) {
      if (world.matchWinner) {
        world.phase = PHASE_MATCH_END;
        world.phaseTime = 0;
        world.banner = `${world.matchWinner.def.name} wins the match`;
      } else {
        world.round += 1;
        startRound(world);
        events |= EVENT_ROUND;
      }
    }
    return events;
  }
  if (world.phase === PHASE_MATCH_END) {
    return events;
  }

  // Hitstop freezes both fighters for a few frames after a hit lands.
  if (world.hitstop > 0) {
    world.hitstop -= STEP;
    return events;
  }

  world.timer -= STEP;
  if (world.timer <= 0) {
    world.timer = 0;
    return endRoundByTimer(world);
  }

  const hit1 = stepFighter(world.p1, inputs.p1, world.p2);
  const hit2 = stepFighter(world.p2, inputs.p2, world.p1);
  if (hit1) events |= resolveHit(world, world.p1, world.p2, hit1);
  if (hit2 && world.p2.state !== 'ko') events |= resolveHit(world, world.p2, world.p1, hit2);

  // The fighters cannot walk through each other.
  const a = world.p1;
  const b = world.p2;
  const minGap = (a.def.width + b.def.width) / 2 - 6;
  const overlap = minGap - Math.abs(a.x - b.x);
  if (overlap > 0 && a.y - a.def.height < b.y && b.y - b.def.height < a.y) {
    const push = overlap / 2;
    if (a.x < b.x) {
      a.x -= push;
      b.x += push;
    } else {
      a.x += push;
      b.x -= push;
    }
    a.x = Math.max(FIELD.leftWall, Math.min(FIELD.rightWall, a.x));
    b.x = Math.max(FIELD.leftWall, Math.min(FIELD.rightWall, b.x));
  }
  return events;
}
