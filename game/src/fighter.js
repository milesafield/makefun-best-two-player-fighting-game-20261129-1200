// One fighter: its state machine (idle, walk, jump, attack, block, hit, knocked out),
// its moves, and the hitbox each attack puts out. Damage, blocking and knockback
// are resolved by world.js; this file only knows how a fighter moves and strikes.

import { CHIP, FIELD, GRAVITY, HITSTUN, JUMP_SPEED, STEP, WALK_SPEED } from './config.js';

export const PRESS_JUMP = 1;
export const PRESS_JAB = 2;
export const PRESS_KICK = 4;
export const PRESS_SPECIAL = 8;

export function createFighter(def, x, facing) {
  return {
    def,
    x,
    y: FIELD.groundY,
    vx: 0,
    vy: 0,
    facing,
    health: 100,
    healthGhost: 100,
    state: 'idle',
    stateTime: 0,
    attack: null,
    attackHit: false,
    specialCooldown: 0,
    roundsWon: 0,
    onGround: true,
    walkPhase: 0,
  };
}

export function resetFighter(fighter, x, facing) {
  fighter.x = x;
  fighter.y = FIELD.groundY;
  fighter.vx = 0;
  fighter.vy = 0;
  fighter.facing = facing;
  fighter.health = 100;
  fighter.healthGhost = 100;
  fighter.state = 'idle';
  fighter.stateTime = 0;
  fighter.attack = null;
  fighter.attackHit = false;
  fighter.specialCooldown = 0;
  fighter.onGround = true;
}

function startAttack(fighter, kind) {
  const move = fighter.def[kind];
  fighter.attack = { kind, move, time: 0 };
  fighter.state = 'attack';
  fighter.stateTime = 0;
  fighter.attackHit = false;
  fighter.vx = 0;
  if (kind === 'special') fighter.specialCooldown = move.cooldown;
}

/** The attack's hitbox while it is in its active frames, else null. */
export function attackHitbox(fighter) {
  if (fighter.state !== 'attack' || !fighter.attack) return null;
  const { move, time } = fighter.attack;
  const frame = Math.floor(time / STEP);
  if (frame < move.startup || frame >= move.startup + move.active) return null;
  const half = fighter.def.width / 2;
  const front = fighter.facing > 0 ? fighter.x + half : fighter.x - half - move.range;
  return {
    x: front,
    y: fighter.y - fighter.def.height + 18,
    width: move.range,
    height: fighter.def.height - 36,
  };
}

/** The body box a hitbox must overlap to land. */
export function bodyBox(fighter) {
  return {
    x: fighter.x - fighter.def.width / 2,
    y: fighter.y - fighter.def.height,
    width: fighter.def.width,
    height: fighter.def.height,
  };
}

function boxesOverlap(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

/**
 * Advance one fighter one fixed step. `input` is { direction, blocking, presses }
 * for this fighter; `opponent` is the other fighter. Returns 'hit' with the landed
 * move when this fighter's active hitbox first overlaps the opponent, else null.
 * The caller (world.js) resolves the damage.
 */
export function stepFighter(fighter, input, opponent) {
  fighter.stateTime += STEP;
  if (fighter.specialCooldown > 0) fighter.specialCooldown -= STEP;

  // Face the opponent whenever free to turn.
  if (fighter.state === 'idle' || fighter.state === 'walk' || fighter.state === 'block') {
    fighter.facing = opponent.x >= fighter.x ? 1 : -1;
  }

  if (fighter.state === 'ko') return null;

  if (fighter.state === 'hit') {
    // Knockback decays; the stun ends on its own timer.
    fighter.vx *= 0.86;
    if (fighter.stateTime >= fighter.stunTime) {
      fighter.state = 'idle';
      fighter.stateTime = 0;
      fighter.vx = 0;
    }
  } else if (fighter.state === 'attack') {
    const { kind, move, time } = fighter.attack;
    fighter.attack.time += STEP;
    // A special lunges forward through its startup and active frames.
    if (kind === 'special' && move.dash) {
      const frame = Math.floor(time / STEP);
      if (frame < move.startup + move.active) fighter.vx = move.dash * fighter.facing;
      else fighter.vx = 0;
    }
    const total = move.startup + move.active + move.recovery;
    if (fighter.attack.time >= total * STEP) {
      fighter.state = 'idle';
      fighter.stateTime = 0;
      fighter.attack = null;
      fighter.vx = 0;
    }
  } else if (fighter.state === 'block') {
    fighter.vx = 0;
    if (!input.blocking || !fighter.onGround) {
      fighter.state = 'idle';
      fighter.stateTime = 0;
    }
  } else {
    // Idle, walk or jump: read the controls.
    const dir = input.direction;
    if (fighter.onGround) {
      if (input.blocking) {
        fighter.state = 'block';
        fighter.stateTime = 0;
        fighter.vx = 0;
      } else if (input.presses & PRESS_SPECIAL && fighter.specialCooldown <= 0) {
        startAttack(fighter, 'special');
      } else if (input.presses & PRESS_KICK) {
        startAttack(fighter, 'kick');
      } else if (input.presses & PRESS_JAB) {
        startAttack(fighter, 'jab');
      } else if (input.presses & PRESS_JUMP) {
        fighter.vy = -JUMP_SPEED;
        fighter.onGround = false;
        fighter.state = 'jump';
        fighter.stateTime = 0;
      } else if (dir !== 0) {
        fighter.state = 'walk';
        fighter.vx = dir * WALK_SPEED;
        fighter.walkPhase += STEP * 11;
      } else {
        fighter.state = 'idle';
        fighter.vx = 0;
      }
    } else {
      // Air control, no air attacks: jumping is for spacing.
      fighter.vx = dir * WALK_SPEED * 0.7;
    }
  }

  // Gravity and the floor.
  if (!fighter.onGround) {
    fighter.vy += GRAVITY * STEP;
    fighter.y += fighter.vy * STEP;
    if (fighter.y >= FIELD.groundY) {
      fighter.y = FIELD.groundY;
      fighter.vy = 0;
      fighter.onGround = true;
      if (fighter.state === 'jump') {
        fighter.state = 'idle';
        fighter.stateTime = 0;
      }
    }
  }

  fighter.x += fighter.vx * STEP;
  fighter.x = Math.max(FIELD.leftWall, Math.min(FIELD.rightWall, fighter.x));

  // The one hit this attack can land.
  if (fighter.state === 'attack' && !fighter.attackHit) {
    const hitbox = attackHitbox(fighter);
    if (hitbox && boxesOverlap(hitbox, bodyBox(opponent))) {
      fighter.attackHit = true;
      return { kind: fighter.attack.kind, move: fighter.attack.move };
    }
  }
  return null;
}

/** Put a fighter into hitstun (or blockstun) from a landed move. `fromFacing` is the
 * attacker's facing, so the knockback pushes the defender away from the attacker. */
export function applyHit(fighter, move, blocked, fromFacing) {
  const damage = blocked ? CHIP[move.kind] : move.damage;
  fighter.health = Math.max(0, fighter.health - damage);
  fighter.vx = fromFacing * move.knockback;
  if (fighter.health <= 0) {
    fighter.state = 'ko';
    fighter.stateTime = 0;
    fighter.attack = null;
    return { damage, ko: true, blocked };
  }
  fighter.state = 'hit';
  fighter.stateTime = 0;
  fighter.attack = null;
  fighter.stunTime = blocked ? 9 * STEP : HITSTUN[move.kind] * STEP;
  return { damage, ko: false, blocked };
}
