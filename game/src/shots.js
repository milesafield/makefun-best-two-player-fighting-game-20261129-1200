// The screenshot scenes behind ?shot=cover|fight|ko|rematch. Each one sets the match
// to a fixed, real state — the same world the loop runs, the same renderer — so the
// frame is what the game really looks like and the same seed always gives the same
// frame. No randomness is read while staging, so the shots are deterministic.

import { FIELD, STEP } from './config.js';
import { PHASE_FIGHT, PHASE_KO, PHASE_MATCH_END, startRound } from './world.js';
import { SCREEN_PLAY, SCREEN_TITLE } from './render.js';

function setHealth(fighter, health) {
  fighter.health = health;
  fighter.healthGhost = health;
}

function placeAttack(fighter, kind, progress) {
  const move = fighter.def[kind];
  fighter.attack = { kind, move, time: (move.startup + 1) * STEP * progress };
  fighter.state = 'attack';
  fighter.stateTime = 0;
  fighter.attackHit = true;
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * cover: the title screen, both fighters facing off. fight: a kick landing with
 * sparks. ko: the round's end, one fighter down. rematch: the match's end.
 */
export function stageShot(name, world) {
  if (name === 'fight') {
    startRound(world);
    world.phase = PHASE_FIGHT;
    world.phaseTime = 3;
    world.timer = 41;
    setHealth(world.p1, 62);
    setHealth(world.p2, 74);
    world.p1.x = 560;
    world.p2.x = 700;
    world.p1.facing = 1;
    world.p2.facing = -1;
    placeAttack(world.p1, 'kick', 1);
    world.p2.state = 'hit';
    world.p2.stateTime = 0.08;
    world.p2.stunTime = 0.3;
    world.sparks = [];
    for (let i = 0; i < 14; i += 1) {
      const angle = (i / 14) * Math.PI * 2;
      world.sparks.push({
        x: 668 + Math.cos(angle) * 14,
        y: 500 + Math.sin(angle) * 14,
        vx: Math.cos(angle) * 320,
        vy: Math.sin(angle) * 320,
        life: 0.3,
        maxLife: 0.38,
        size: 5,
        color: '#f28c3c',
      });
    }
    return { screen: SCREEN_PLAY };
  }
  if (name === 'ko') {
    startRound(world);
    world.phase = PHASE_KO;
    world.phaseTime = 0.9;
    world.timer = 23;
    setHealth(world.p1, 48);
    setHealth(world.p2, 0);
    world.p1.x = 620;
    world.p2.x = 760;
    world.p1.facing = 1;
    world.p2.facing = -1;
    world.p2.state = 'ko';
    world.p2.stateTime = 0.9;
    world.winner = world.p1;
    world.roundWinner = world.p1;
    world.p1.roundsWon = 1;
    world.banner = 'K.O.';
    world.sparks = [];
    return { screen: SCREEN_PLAY };
  }
  if (name === 'rematch') {
    startRound(world);
    world.round = 3;
    world.phase = PHASE_MATCH_END;
    world.phaseTime = 1.2;
    world.timer = 12;
    setHealth(world.p1, 34);
    setHealth(world.p2, 0);
    world.p1.x = 600;
    world.p2.x = 780;
    world.p1.facing = 1;
    world.p2.facing = -1;
    world.p2.state = 'ko';
    world.p2.stateTime = 1.2;
    world.winner = world.p1;
    world.matchWinner = world.p1;
    world.p1.roundsWon = 2;
    world.p2.roundsWon = 1;
    world.banner = 'Ember wins the match';
    world.sparks = [];
    return { screen: SCREEN_PLAY };
  }
  // cover (and anything else): the title screen.
  startRound(world);
  world.p1.x = 430;
  world.p2.x = 850;
  world.p1.facing = 1;
  world.p2.facing = -1;
  return { screen: SCREEN_TITLE };
}
