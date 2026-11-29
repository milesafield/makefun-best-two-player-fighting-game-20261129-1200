// Ember Clash — every tuning number, colour and fighter definition in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720, groundY: 620, leftWall: 70, rightWall: 1210 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const GRAVITY = 2400;
export const WALK_SPEED = 300;
export const JUMP_SPEED = 820;
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;

/** Frames of hitstop (both fighters frozen) on a landed hit, by move. */
export const HITSTOP = { jab: 4, kick: 6, special: 8, ko: 14 };

/** Frames the defender cannot act after being hit, by move. */
export const HITSTUN = { jab: 13, kick: 17, special: 24 };

/** Frames the defender is stuck blocking after a blocked hit. */
export const BLOCKSTUN = 9;

export const PALETTE = {
  night: '#14161f',
  dusk: '#3d2b3d',
  horizon: '#7a4636',
  floor: '#232838',
  floorLine: '#323a4d',
  lantern: '#f2c94c',
  moon: '#f4ead2',
  text: '#f4f1ea',
  muted: '#9aa3b2',
  panel: '#1d2230',
  ember: '#e4572e',
  emberBright: '#f28c3c',
  emberDark: '#8f2f16',
  tide: '#2e86ab',
  tideBright: '#5fb8d9',
  tideDark: '#1b4a63',
  spark: '#ffd94d',
  health: '#58c96b',
  healthLow: '#e5534b',
  healthGhost: '#f4f1ea',
  ko: '#e4572e',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/**
 * The two fighters. Same frame data shape, different reach and flavour, so the
 * match-up is a real one: Ember closes distance with a dashing special, Tide
 * keeps people out with the longest kick. All numbers are in frames at 60fps.
 */
export const FIGHTERS = {
  ember: {
    id: 'ember',
    name: 'Ember',
    title: 'the cinder brawler',
    color: PALETTE.ember,
    bright: PALETTE.emberBright,
    dark: PALETTE.emberDark,
    height: 168,
    width: 62,
    jab: { name: 'Ember jab', damage: 6, range: 62, startup: 5, active: 3, recovery: 9, knockback: 150 },
    kick: { name: 'Cinder kick', damage: 10, range: 92, startup: 11, active: 4, recovery: 16, knockback: 260 },
    special: { name: 'Ember rush', damage: 16, range: 128, startup: 14, active: 6, recovery: 22, knockback: 420, cooldown: 5, dash: 620 },
  },
  tide: {
    id: 'tide',
    name: 'Tide',
    title: 'the swift current',
    color: PALETTE.tide,
    bright: PALETTE.tideBright,
    dark: PALETTE.tideDark,
    height: 186,
    width: 54,
    jab: { name: 'Tide jab', damage: 6, range: 62, startup: 5, active: 3, recovery: 9, knockback: 150 },
    kick: { name: 'Wave roundhouse', damage: 10, range: 100, startup: 12, active: 4, recovery: 17, knockback: 260 },
    special: { name: 'Tide sweep', damage: 16, range: 122, startup: 15, active: 6, recovery: 24, knockback: 420, cooldown: 5, dash: 520 },
  },
};

/** Blocked hits still hurt a little, and specials hurt more through a guard. */
export const CHIP = { jab: 1, kick: 1, special: 3 };

/** Seconds a round intro ("Round 1" / "Fight!") and a round end ("K.O.") hold. */
export const INTRO_TIME = 1.6;
export const FIGHT_TIME = 0.7;
export const KO_HOLD_TIME = 2.2;
export const MATCH_END_TIME = 3.5;
