// Keyboard and pointer input for two players on one keyboard, plus the mouse.
// Held keys give a steering direction and a held block; one-shot presses (start,
// pause, attacks, jump) are queued as bit flags and taken once by the loop, so a
// press between two frames is never lost and never counted twice.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

// Player 1: A/D to move, W to jump, S to block, F jab, G kick, H special.
const P1_LEFT = new Set(['KeyA']);
const P1_RIGHT = new Set(['KeyD']);
const P1_JUMP = new Set(['KeyW']);
const P1_BLOCK = new Set(['KeyS']);
const P1_JAB = new Set(['KeyF']);
const P1_KICK = new Set(['KeyG']);
const P1_SPECIAL = new Set(['KeyH']);

// Player 2: arrows to move and jump, Down to block, K jab, L kick, ; special.
const P2_LEFT = new Set(['ArrowLeft']);
const P2_RIGHT = new Set(['ArrowRight']);
const P2_JUMP = new Set(['ArrowUp']);
const P2_BLOCK = new Set(['ArrowDown']);
const P2_JAB = new Set(['KeyK']);
const P2_KICK = new Set(['KeyL']);
const P2_SPECIAL = new Set(['Semicolon']);

const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);

export function createInput(target) {
  const held = { p1Left: false, p1Right: false, p1Block: false, p2Left: false, p2Right: false, p2Block: false };
  let actions = 0;
  let p1Press = 0;
  let p2Press = 0;

  // One-shot press flags, per player: bit 0 jump, bit 1 jab, bit 2 kick, bit 3 special.
  const press = (player, bit) => {
    if (player === 1) p1Press |= bit;
    else p2Press |= bit;
  };

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const code = event.code;
    if (P1_LEFT.has(code)) held.p1Left = true;
    else if (P1_RIGHT.has(code)) held.p1Right = true;
    else if (P1_BLOCK.has(code)) held.p1Block = true;
    else if (P1_JUMP.has(code)) press(1, 1);
    else if (P1_JAB.has(code)) press(1, 2);
    else if (P1_KICK.has(code)) press(1, 4);
    else if (P1_SPECIAL.has(code)) press(1, 8);
    else if (P2_LEFT.has(code)) held.p2Left = true;
    else if (P2_RIGHT.has(code)) held.p2Right = true;
    else if (P2_BLOCK.has(code)) held.p2Block = true;
    else if (P2_JUMP.has(code)) press(2, 1);
    else if (P2_JAB.has(code)) press(2, 2);
    else if (P2_KICK.has(code)) press(2, 4);
    else if (P2_SPECIAL.has(code)) press(2, 8);
    else if (CONFIRM.has(code)) actions |= ACTION_CONFIRM;
    else if (PAUSE.has(code)) actions |= ACTION_PAUSE;
    else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    const code = event.code;
    if (P1_LEFT.has(code)) held.p1Left = false;
    else if (P1_RIGHT.has(code)) held.p1Right = false;
    else if (P1_BLOCK.has(code)) held.p1Block = false;
    else if (P2_LEFT.has(code)) held.p2Left = false;
    else if (P2_RIGHT.has(code)) held.p2Right = false;
    else if (P2_BLOCK.has(code)) held.p2Block = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    held.p1Left = held.p1Right = held.p1Block = false;
    held.p2Left = held.p2Right = held.p2Block = false;
  });
  target.addEventListener('pointerdown', () => {
    actions |= ACTION_CONFIRM;
  });

  return {
    /** -1 for left, 1 for right, 0 for neither or both, for one player. */
    direction(player) {
      if (player === 1) return (held.p1Right ? 1 : 0) - (held.p1Left ? 1 : 0);
      return (held.p2Right ? 1 : 0) - (held.p2Left ? 1 : 0);
    },
    blocking(player) {
      return player === 1 ? held.p1Block : held.p2Block;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** One-shot attack/jump presses since the last call, per player (bits 1/2/4/8). */
    takePresses(player) {
      if (player === 1) {
        const taken = p1Press;
        p1Press = 0;
        return taken;
      }
      const taken = p2Press;
      p2Press = 0;
      return taken;
    },
  };
}
