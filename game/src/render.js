// Everything the eye sees: the dusk arena, the two fighters (drawn procedurally,
// no copied art), the health bars, the round banners and the hit sparks. The playfield
// is a fixed 1280x720 logical area; the renderer scales it to the canvas, so the
// game looks the same at any window size.

import { FIELD, FONT, PALETTE } from './config.js';
import { PHASE_FIGHT, PHASE_INTRO, PHASE_KO, PHASE_MATCH_END } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const SKIN = '#e8b98a';
const SKIN_DARK = '#c99a6b';
const PANTS_EMBER = '#3a2a26';
const PANTS_TIDE = '#1d2f3d';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let view = { scale: 1, offsetX: 0, offsetY: 0, width: 0, height: 0 };

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cssWidth = canvas.clientWidth || window.innerWidth;
    const cssHeight = canvas.clientHeight || window.innerHeight;
    canvas.width = Math.round(cssWidth * dpr);
    canvas.height = Math.round(cssHeight * dpr);
    const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    view = {
      scale,
      offsetX: (canvas.width - FIELD.width * scale) / 2,
      offsetY: (canvas.height - FIELD.height * scale) / 2,
      width: canvas.width,
      height: canvas.height,
    };
  }
  resize();
  window.addEventListener('resize', resize);

  function limb(x1, y1, x2, y2, width, color) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  function circle(x, y, radius, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  function roundedRect(x, y, width, height, radius, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, radius);
    ctx.fill();
  }

  function drawBackground(time) {
    // Dusk sky.
    const sky = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
    sky.addColorStop(0, PALETTE.night);
    sky.addColorStop(0.55, PALETTE.dusk);
    sky.addColorStop(1, PALETTE.horizon);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Moon.
    const moonGlow = ctx.createRadialGradient(1080, 120, 10, 1080, 120, 130);
    moonGlow.addColorStop(0, 'rgba(244, 234, 210, 0.5)');
    moonGlow.addColorStop(1, 'rgba(244, 234, 210, 0)');
    ctx.fillStyle = moonGlow;
    ctx.fillRect(940, -10, 280, 280);
    circle(1080, 120, 46, PALETTE.moon);
    circle(1066, 108, 8, '#e2d5b8');
    circle(1094, 132, 6, '#e2d5b8');
    // Rooftops on the horizon.
    ctx.fillStyle = '#1a1d29';
    const roofs = [
      [0, 470, 190, 150], [170, 500, 150, 120], [300, 460, 210, 160],
      [880, 480, 180, 140], [1040, 500, 130, 120], [1150, 470, 130, 150],
    ];
    for (const [x, y, w, h] of roofs) {
      ctx.fillRect(x, y, w, h);
      ctx.beginPath();
      ctx.moveTo(x - 12, y);
      ctx.lineTo(x + w / 2, y - 34);
      ctx.lineTo(x + w + 12, y);
      ctx.closePath();
      ctx.fill();
    }
    // A string of paper lanterns, swaying gently.
    ctx.strokeStyle = '#0e0f16';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(60, 96);
    ctx.quadraticCurveTo(640, 150, 1220, 96);
    ctx.stroke();
    for (let i = 0; i < 7; i += 1) {
      const t = i / 6;
      const x = 60 + t * 1160;
      const y = 96 + Math.sin(t * Math.PI) * 40 + Math.sin(time * 1.2 + i * 1.7) * 4;
      const glow = ctx.createRadialGradient(x, y, 2, x, y, 34);
      glow.addColorStop(0, 'rgba(242, 201, 76, 0.55)');
      glow.addColorStop(1, 'rgba(242, 201, 76, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(x - 34, y - 34, 68, 68);
      circle(x, y, 13, PALETTE.lantern);
      ctx.fillStyle = '#c89a2e';
      ctx.fillRect(x - 13, y - 3, 26, 3);
    }
    // Wooden stage floor.
    ctx.fillStyle = PALETTE.floor;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    ctx.strokeStyle = PALETTE.floorLine;
    ctx.lineWidth = 2;
    for (let y = FIELD.groundY + 24; y < FIELD.height; y += 26) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(FIELD.width, y);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(242, 201, 76, 0.12)';
    ctx.fillRect(0, FIELD.groundY, FIELD.width, 4);
  }

  function drawShadow(fighter) {
    const width = fighter.def.width * 0.85;
    const squash = fighter.onGround ? 1 : 0.55;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(fighter.x, FIELD.groundY + 10, width * squash, 9 * squash, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  /**
   * Draw one fighter. The pose comes from the fighter's state: idle bobs, walking
   * swings the legs, attacks extend a fist or a foot, a hit leans back, a KO lies
   * flat and a win raises a fist. All coordinates are local, facing right.
   */
  function drawFighter(fighter, time, isWinner) {
    const def = fighter.def;
    const isEmber = def.id === 'ember';
    const legLen = def.height * 0.46;
    const torsoLen = def.height * 0.34;
    const headR = def.height * 0.115;
    const bob = Math.sin(time * 3 + (isEmber ? 0 : 2)) * 2.5;

    ctx.save();
    ctx.translate(fighter.x, fighter.y);
    ctx.scale(fighter.facing, 1);

    // The knocked-out fighter lies flat on the floor.
    if (fighter.state === 'ko') {
      ctx.translate(-def.height * 0.28, -12);
      ctx.rotate(0.06);
      limb(-def.height * 0.55, 0, -def.height * 0.2, -6, 16, isEmber ? PANTS_EMBER : PANTS_TIDE);
      limb(-def.height * 0.2, -6, 0, -4, 22, def.color);
      circle(def.height * 0.12, -8, headR, SKIN);
      limb(0, -4, def.height * 0.2, 6, 10, SKIN);
      limb(0, -4, -def.height * 0.12, 10, 10, SKIN_DARK);
      ctx.restore();
      return;
    }

    const attack = fighter.state === 'attack' ? fighter.attack : null;
    let extension = 0;
    if (attack) {
      const { move, time: attackTime } = attack;
      const frame = Math.floor(attackTime / (1 / 60));
      if (frame < move.startup) extension = frame / Math.max(1, move.startup) * 0.25;
      else if (frame < move.startup + move.active) extension = 1;
      else extension = Math.max(0, 1 - (frame - move.startup - move.active) / Math.max(1, move.recovery));
    }

    // Feet and hips.
    let frontFoot = { x: 16, y: 0 };
    let backFoot = { x: -16, y: 0 };
    let hipY = -legLen + bob * 0.4;
    let lean = 0;
    if (fighter.state === 'walk') {
      const swing = Math.sin(fighter.walkPhase);
      frontFoot = { x: swing * 20, y: -Math.max(0, Math.cos(fighter.walkPhase)) * 8 };
      backFoot = { x: -swing * 20, y: -Math.max(0, -Math.cos(fighter.walkPhase)) * 8 };
      lean = 4;
    } else if (!fighter.onGround) {
      frontFoot = { x: 14, y: -34 };
      backFoot = { x: -12, y: -26 };
      hipY = -legLen + 6;
    } else if (fighter.state === 'block') {
      frontFoot = { x: 20, y: 0 };
      backFoot = { x: -18, y: 0 };
      hipY = -legLen + 10;
      lean = -4;
    } else if (fighter.state === 'hit') {
      frontFoot = { x: 22, y: 0 };
      backFoot = { x: -10, y: 0 };
      lean = -16;
    }

    // Attack poses override the front limb.
    let frontHand = { x: 22, y: hipY - torsoLen + 16 };
    let backHand = { x: 6, y: hipY - torsoLen + 24 };
    if (attack) {
      if (attack.kind === 'jab') {
        frontHand = { x: 18 + extension * attack.move.range, y: hipY - torsoLen + 8 };
        backHand = { x: 4, y: hipY - torsoLen + 26 };
        lean = 8 * extension;
      } else if (attack.kind === 'kick') {
        frontFoot = { x: 10 + extension * attack.move.range, y: hipY + 8 };
        frontHand = { x: 2, y: hipY - torsoLen + 20 };
        backHand = { x: -14, y: hipY - torsoLen + 6 };
        lean = 6 * extension;
      } else if (attack.kind === 'special') {
        if (isEmber) {
          frontHand = { x: 16 + extension * 46, y: hipY - torsoLen + 10 };
          backHand = { x: 12 + extension * 40, y: hipY - torsoLen + 26 };
          lean = 14 * extension;
          frontFoot = { x: 26, y: 0 };
        } else {
          frontFoot = { x: 8 + extension * attack.move.range, y: -12 };
          frontHand = { x: -6, y: hipY - torsoLen + 4 };
          backHand = { x: -16, y: hipY - torsoLen + 18 };
          hipY = -legLen + 18;
          lean = -10 * extension;
        }
      }
    }
    if (isWinner) {
      frontHand = { x: 6, y: hipY - torsoLen - headR - 26 };
      backHand = { x: -10, y: hipY - torsoLen + 20 };
      lean = 2;
    }

    const hip = { x: 0, y: hipY };
    const shoulder = { x: lean, y: hipY - torsoLen + bob * 0.6 };
    const head = { x: lean + 4, y: shoulder.y - headR - 6 };

    // Legs (back leg darker).
    limb(hip.x, hip.y, backFoot.x, backFoot.y, 13, def.dark);
    limb(hip.x, hip.y, frontFoot.x, frontFoot.y, 13, isEmber ? PANTS_EMBER : PANTS_TIDE);
    // Torso.
    limb(hip.x, hip.y + 4, shoulder.x, shoulder.y, def.width * 0.52, def.color);
    // Belt.
    ctx.fillStyle = def.dark;
    ctx.fillRect(hip.x - def.width * 0.28, hip.y - 4, def.width * 0.56, 7);
    // Sash: Ember's is a tied belt, Tide's flows behind.
    if (isEmber) {
      ctx.fillStyle = def.bright;
      ctx.fillRect(hip.x + def.width * 0.2, hip.y - 2, 16, 5);
    } else {
      const wave = Math.sin(time * 2.4) * 6;
      ctx.strokeStyle = def.bright;
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(hip.x - 6, hip.y - 2);
      ctx.quadraticCurveTo(hip.x - 34, hip.y + 6 + wave, hip.x - 52, hip.y - 2 + wave);
      ctx.stroke();
    }
    // Arms (back arm darker).
    limb(shoulder.x, shoulder.y, backHand.x, backHand.y, 11, def.dark);
    limb(shoulder.x, shoulder.y, frontHand.x, frontHand.y, 11, SKIN);
    // Gloves.
    circle(frontHand.x, frontHand.y, 11, def.dark);
    circle(backHand.x, backHand.y, 10, def.dark);
    // Head.
    circle(head.x, head.y, headR, SKIN);
    // Ember's spiky crest; Tide's topknot and trailing headband ties.
    if (isEmber) {
      ctx.fillStyle = def.bright;
      ctx.beginPath();
      ctx.moveTo(head.x - headR + 2, head.y - headR * 0.4);
      ctx.lineTo(head.x - headR * 0.4, head.y - headR * 1.7);
      ctx.lineTo(head.x + headR * 0.2, head.y - headR * 0.9);
      ctx.lineTo(head.x + headR * 0.7, head.y - headR * 1.6);
      ctx.lineTo(head.x + headR, head.y - headR * 0.3);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = def.dark;
      ctx.fillRect(head.x - headR, head.y - headR * 0.35, headR * 2, 5);
    } else {
      circle(head.x - 2, head.y - headR - 2, 6, '#22242e');
      ctx.strokeStyle = def.bright;
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(head.x - headR, head.y - headR * 0.3);
      ctx.lineTo(head.x - headR - 16, head.y - headR * 0.1 + Math.sin(time * 2.8) * 4);
      ctx.moveTo(head.x - headR, head.y - headR * 0.3);
      ctx.lineTo(head.x - headR - 12, head.y + headR * 0.4 + Math.sin(time * 2.8 + 1) * 4);
      ctx.stroke();
    }
    // Eyes (one visible, looking at the opponent).
    circle(head.x + headR * 0.42, head.y - 2, 2.4, '#1a1a1a');
    // A flinch star on a hit.
    if (fighter.state === 'hit') {
      ctx.strokeStyle = PALETTE.spark;
      ctx.lineWidth = 3;
      const sx = head.x + headR + 12;
      const sy = head.y - headR - 6;
      for (let i = 0; i < 4; i += 1) {
        const angle = (i * Math.PI) / 2 + 0.4;
        ctx.beginPath();
        ctx.moveTo(sx + Math.cos(angle) * 4, sy + Math.sin(angle) * 4);
        ctx.lineTo(sx + Math.cos(angle) * 12, sy + Math.sin(angle) * 12);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawHealthBar(fighter, isLeft, x, y, width) {
    const def = fighter.def;
    const ratio = Math.max(0, fighter.health / 100);
    const ghost = Math.max(0, (fighter.healthGhost || fighter.health) / 100);
    // Frame.
    roundedRect(x - 4, y - 4, width + 8, 26, 6, 'rgba(0, 0, 0, 0.55)');
    // Ghost (recent damage, drains slowly) then the live bar.
    const fillX = isLeft ? x : x + width * (1 - ghost);
    ctx.fillStyle = PALETTE.healthGhost;
    ctx.fillRect(fillX, y, width * ghost, 18);
    const liveX = isLeft ? x : x + width * (1 - ratio);
    ctx.fillStyle = ratio < 0.25 ? PALETTE.healthLow : PALETTE.health;
    ctx.fillRect(liveX, y, width * ratio, 18);
    // Name and round pips.
    ctx.fillStyle = PALETTE.text;
    ctx.font = '700 22px ' + FONT;
    ctx.textAlign = isLeft ? 'left' : 'right';
    ctx.textBaseline = 'alphabetic';
    const nameX = isLeft ? x : x + width;
    ctx.fillText(`${def.name} — ${def.title}`, nameX, y - 10);
    // Round pips.
    for (let i = 0; i < 2; i += 1) {
      const px = isLeft ? x + width - 14 - i * 24 : x + 14 + i * 24;
      ctx.fillStyle = i < fighter.roundsWon ? PALETTE.lantern : 'rgba(244, 241, 234, 0.25)';
      ctx.beginPath();
      ctx.arc(px, y + 32, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // The special meter, down by the floor where the lanterns and moon never reach:
  // a thin bar that fills as the special recharges, glowing with its name when ready.
  function drawSpecial(fighter, isLeft) {
    const def = fighter.def;
    const width = 220;
    const x = isLeft ? 24 : FIELD.width - 24 - width;
    const y = FIELD.height - 52;
    const cd = fighter.specialCooldown;
    const ready = cd <= 0;
    const ratio = ready ? 1 : 1 - cd / def.special.cooldown;
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '600 13px ' + FONT;
    ctx.textAlign = isLeft ? 'left' : 'right';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(ready ? `${def.special.name} — ready` : `${def.special.name} — charging`, isLeft ? x : x + width, y - 6);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.fillRect(x, y, width, 6);
    ctx.fillStyle = ready ? def.bright : def.color;
    const fillX = isLeft ? x : x + width * (1 - ratio);
    ctx.fillRect(fillX, y, width * ratio, 6);
  }

  function drawBanner(text, subtext, color) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 92px ' + FONT;
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.65)';
    ctx.strokeText(text, FIELD.width / 2, 300);
    ctx.fillStyle = color || PALETTE.text;
    ctx.fillText(text, FIELD.width / 2, 300);
    if (subtext) {
      ctx.font = '600 26px ' + FONT;
      ctx.lineWidth = 6;
      ctx.strokeText(subtext, FIELD.width / 2, 372);
      ctx.fillStyle = PALETTE.text;
      ctx.fillText(subtext, FIELD.width / 2, 372);
    }
  }

  function drawSparks(sparks) {
    for (const spark of sparks) {
      const alpha = Math.max(0, spark.life / spark.maxLife);
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = spark.color;
      ctx.lineWidth = spark.size * 0.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(spark.x - spark.vx * 0.03, spark.y - spark.vy * 0.03);
      ctx.lineTo(spark.x, spark.y);
      ctx.stroke();
      circle(spark.x, spark.y, spark.size * 0.4, '#ffffff');
    }
    ctx.globalAlpha = 1;
  }

  function drawControlsHint() {
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '600 15px ' + FONT;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('Player 1 — A / D move · W jump · S block · F jab · G kick · H special', 24, FIELD.height - 16);
    ctx.textAlign = 'right';
    ctx.fillText('Player 2 — Arrows move · Up jump · Down block · K jab · L kick · ; special', FIELD.width - 24, FIELD.height - 16);
  }

  return {
    draw(world, screen, time) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = PALETTE.night;
      ctx.fillRect(0, 0, view.width, view.height);
      ctx.setTransform(view.scale, 0, 0, view.scale, view.offsetX, view.offsetY);

      // Screen shake on hits.
      if (world.shake > 0.5) {
        const mag = world.shake;
        ctx.translate(Math.sin(time * 91) * mag * 0.6, Math.cos(time * 113) * mag * 0.6);
      }

      drawBackground(time);

      if (screen === SCREEN_TITLE) {
        // Title screen: both fighters face off under the lanterns.
        drawShadow(world.p1);
        drawShadow(world.p2);
        drawFighter(world.p1, time, false);
        drawFighter(world.p2, time, false);
        drawHealthBar(world.p1, true, 24, 26, 480);
        drawHealthBar(world.p2, false, FIELD.width - 504, 26, 480);
        drawSpecial(world.p1, true);
        drawSpecial(world.p2, false);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '800 84px ' + FONT;
        ctx.lineWidth = 10;
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.6)';
        ctx.strokeText('Ember Clash', FIELD.width / 2, 210);
        const titleGrad = ctx.createLinearGradient(FIELD.width / 2 - 260, 0, FIELD.width / 2 + 260, 0);
        titleGrad.addColorStop(0, PALETTE.emberBright);
        titleGrad.addColorStop(0.5, PALETTE.lantern);
        titleGrad.addColorStop(1, PALETTE.tideBright);
        ctx.fillStyle = titleGrad;
        ctx.fillText('Ember Clash', FIELD.width / 2, 210);
        ctx.font = '600 24px ' + FONT;
        ctx.fillStyle = PALETTE.text;
        ctx.fillText('A two-player fighting game — first to two rounds takes the match', FIELD.width / 2, 268);
        ctx.font = '700 26px ' + FONT;
        ctx.fillStyle = PALETTE.lantern;
        const pulse = 0.75 + Math.sin(time * 3) * 0.25;
        ctx.globalAlpha = pulse;
        ctx.fillText('Press Enter or click to start', FIELD.width / 2, 470);
        ctx.globalAlpha = 1;
        drawControlsHint();
        return;
      }

      drawShadow(world.p1);
      drawShadow(world.p2);
      const winner = world.phase === PHASE_KO || world.phase === PHASE_MATCH_END ? world.winner : null;
      drawFighter(world.p1, time, winner === world.p1);
      drawFighter(world.p2, time, winner === world.p2);
      drawSparks(world.sparks);
      drawHealthBar(world.p1, true, 24, 26, 480);
      drawHealthBar(world.p2, false, FIELD.width - 504, 26, 480);
      drawSpecial(world.p1, true);
      drawSpecial(world.p2, false);

      // Timer.
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.beginPath();
      ctx.arc(FIELD.width / 2, 36, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = world.timer <= 10 ? PALETTE.healthLow : PALETTE.text;
      ctx.font = '800 30px ' + FONT;
      ctx.fillText(String(Math.ceil(world.timer)), FIELD.width / 2, 38);
      ctx.fillStyle = PALETTE.muted;
      ctx.font = '600 14px ' + FONT;
      ctx.fillText(`Round ${world.round}`, FIELD.width / 2, 78);

      if (screen === SCREEN_PAUSED) {
        ctx.fillStyle = 'rgba(10, 11, 18, 0.6)';
        ctx.fillRect(0, 0, FIELD.width, FIELD.height);
        drawBanner('Paused', 'Press P or Escape to keep playing');
      } else if (world.phase === PHASE_INTRO) {
        drawBanner(world.banner, world.round === 1 ? 'First to two rounds takes the match' : null);
      } else if (world.phase === PHASE_FIGHT && world.phaseTime < 0.7) {
        drawBanner('Fight!');
      } else if (world.phase === PHASE_KO) {
        if (world.roundWinner) {
          drawBanner(world.banner === 'Time up' ? 'Time up' : 'K.O.', `${world.roundWinner.def.name} takes round ${world.round}`);
        } else {
          drawBanner('Draw', 'No one takes this round');
        }
      } else if (world.phase === PHASE_MATCH_END) {
        drawBanner(`${world.matchWinner.def.name} wins`, 'Press Enter or click for a rematch', world.matchWinner.def.bright);
      }
      drawControlsHint();
    },
  };
}
