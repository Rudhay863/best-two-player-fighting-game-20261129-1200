// Canvas drawing for Ember Clash: the forge stage, two vector fighters, the HUD,
// and the title / round / winner screens. Everything is drawn in code; there are
// no image assets. Colours come from each fighter's definition.

import { CONTROL_CARDS } from './input.js';
import { MAX_HP, GROUND_Y } from './fighters.js';
import { drawParticles } from './particles.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;

/** Button rectangles the title and winner screens show; main.js hit-tests clicks. */
export const BUTTONS = {
  title: {
    start: { x: 490, y: 600, w: 300, h: 64, label: 'START THE FIGHT' },
    sound: { x: 1060, y: 24, w: 190, h: 44, label: 'Sound: On' },
    demo: { x: 30, y: 24, w: 190, h: 44, label: 'Watch a demo' },
  },
  winner: {
    rematch: { x: 490, y: 540, w: 300, h: 64, label: 'REMATCH' },
    sound: { x: 1060, y: 24, w: 190, h: 44, label: 'Sound: On' },
  },
};

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStage(ctx, time) {
  // Dusk sky over the forge.
  const sky = ctx.createLinearGradient(0, 0, 0, 560);
  sky.addColorStop(0, '#2b1a0e');
  sky.addColorStop(0.55, '#1c120a');
  sky.addColorStop(1, '#120c06');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, 620);
  // Brick courses.
  ctx.strokeStyle = 'rgba(0,0,0,0.28)';
  ctx.lineWidth = 2;
  for (let y = 90; y < 560; y += 46) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(VIEW_W, y);
    ctx.stroke();
  }
  for (let y = 90; y < 560; y += 46) {
    for (let x = ((y / 46) % 2) * 60; x < VIEW_W; x += 120) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 46);
      ctx.stroke();
    }
  }
  // The furnace mouth, centre-back, glowing.
  const flick = 0.82 + Math.sin(time * 7) * 0.06 + Math.sin(time * 13.7) * 0.04;
  const glow = ctx.createRadialGradient(640, 470, 20, 640, 470, 340);
  glow.addColorStop(0, `rgba(255,150,50,${0.55 * flick})`);
  glow.addColorStop(0.5, 'rgba(255,110,30,0.16)');
  glow.addColorStop(1, 'rgba(255,110,30,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(240, 120, 800, 460);
  ctx.fillStyle = '#0d0805';
  ctx.beginPath();
  ctx.moveTo(540, 560);
  ctx.lineTo(540, 430);
  ctx.quadraticCurveTo(640, 340, 740, 430);
  ctx.lineTo(740, 560);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = `rgba(255,${Math.floor(120 + 60 * flick)},40,0.95)`;
  ctx.beginPath();
  ctx.moveTo(575, 560);
  ctx.lineTo(575, 455);
  ctx.quadraticCurveTo(640, 395, 705, 455);
  ctx.lineTo(705, 560);
  ctx.closePath();
  ctx.fill();
  // Chimney.
  ctx.fillStyle = '#241610';
  ctx.fillRect(600, 210, 80, 150);
  ctx.fillStyle = '#170e08';
  ctx.fillRect(588, 196, 104, 22);
  // Anvil, right side.
  ctx.fillStyle = '#0a0705';
  ctx.beginPath();
  ctx.moveTo(1050, 520);
  ctx.lineTo(1160, 520);
  ctx.lineTo(1150, 545);
  ctx.lineTo(1120, 545);
  ctx.lineTo(1112, 600);
  ctx.lineTo(1088, 600);
  ctx.lineTo(1080, 545);
  ctx.lineTo(1050, 545);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(1040, 600, 140, 14);
  // Hanging chains.
  ctx.strokeStyle = '#3a2a1a';
  ctx.lineWidth = 5;
  for (const cx of [180, 1090]) {
    ctx.beginPath();
    ctx.moveTo(cx, 0);
    ctx.lineTo(cx, 150);
    ctx.stroke();
    ctx.fillStyle = '#3a2a1a';
    ctx.beginPath();
    ctx.arc(cx, 168, 14, 0, Math.PI * 2);
    ctx.fill();
  }
  // Torches.
  for (const tx of [330, 950]) {
    ctx.fillStyle = '#4a2c12';
    ctx.fillRect(tx - 5, 470, 10, 60);
    const fl = 1 + Math.sin(time * 11 + tx) * 0.15;
    ctx.fillStyle = '#ff9a2f';
    ctx.beginPath();
    ctx.moveTo(tx, 440 - 14 * fl);
    ctx.quadraticCurveTo(tx + 14, 462, tx, 478);
    ctx.quadraticCurveTo(tx - 14, 462, tx, 440 - 14 * fl);
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(tx, 462, 6 * fl, 0, Math.PI * 2);
    ctx.fill();
  }
  // Floor: dark planks with a glowing seam.
  ctx.fillStyle = '#241708';
  ctx.fillRect(0, 600, VIEW_W, 120);
  ctx.fillStyle = '#1a1006';
  ctx.fillRect(0, 600, VIEW_W, 8);
  ctx.strokeStyle = 'rgba(255,150,50,0.14)';
  ctx.lineWidth = 2;
  for (let x = 40; x < VIEW_W; x += 160) {
    ctx.beginPath();
    ctx.moveTo(x, 608);
    ctx.lineTo(x - 24, 720);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,170,60,0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 604);
  ctx.lineTo(VIEW_W, 604);
  ctx.stroke();
}

function drawShadow(ctx, f) {
  const h = f.onGround ? 1 : Math.max(0.3, 1 - (GROUND_Y - f.y) / 420);
  ctx.fillStyle = `rgba(0,0,0,${0.4 * h})`;
  ctx.beginPath();
  ctx.ellipse(f.x, GROUND_Y + 12, 52 * h, 10 * h, 0, 0, Math.PI * 2);
  ctx.fill();
  // A ring in the fighter's colour marks whose feet these are, so the two
  // fighters stay tellable apart at a glance even when they are chest to chest.
  ctx.globalAlpha = 0.55 * h;
  ctx.strokeStyle = f.def.primary;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(f.x, GROUND_Y + 12, 60 * h, 12 * h, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function drawFighter(ctx, f, time) {
  const d = f.def;
  const bob = f.state === 'idle' ? Math.sin(time * 2.4 + (f.id === 'kira' ? 0 : 1.4)) * 3 : 0;
  const flash = f.hitFlash > 0;
  ctx.save();
  ctx.translate(f.x, f.y + bob);
  ctx.scale(f.facing * 1.25, 1.25);
  if (f.state === 'ko') {
    ctx.rotate(-Math.PI / 2 * 0.92);
    ctx.translate(0, -10);
  }
  const body = flash ? '#ffffff' : d.primary;
  const dark = flash ? '#dddddd' : d.dark;
  const glow = d.glow;
  // Legs.
  const legSwing = f.state === 'walk' ? Math.sin(f.walkPhase) * 14 : 0;
  const legBend = f.state === 'jump' ? -22 : 0;
  ctx.strokeStyle = dark;
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, -78);
  ctx.lineTo(-10 + legSwing, legBend);
  ctx.moveTo(8, -78);
  ctx.lineTo(12 - legSwing, legBend);
  ctx.stroke();
  // Torso: Kira broad, Vela slim. A dark outline keeps the fighter readable
  // against the bright furnace behind them.
  const torsoW = f.id === 'kira' ? 58 : 42;
  ctx.fillStyle = body;
  roundRect(ctx, -torsoW / 2, -142, torsoW, 68, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(10,6,3,0.65)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = dark;
  ctx.fillRect(-torsoW / 2, -96, torsoW, 8);
  // Belt / sash.
  ctx.fillStyle = glow;
  ctx.fillRect(-torsoW / 2, -100, torsoW, 5);
  // Head.
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath();
  ctx.arc(4, -158, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(10,6,3,0.65)';
  ctx.lineWidth = 3;
  ctx.stroke();
  if (f.id === 'kira') {
    // Horned smith helm.
    ctx.fillStyle = d.deep;
    ctx.beginPath();
    ctx.arc(4, -162, 18, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(-14, -164, 36, 7);
    ctx.strokeStyle = '#e8d9b0';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-12, -166);
    ctx.quadraticCurveTo(-26, -182, -20, -192);
    ctx.moveTo(20, -166);
    ctx.quadraticCurveTo(34, -182, 28, -192);
    ctx.stroke();
  } else {
    // Headband with flowing tails.
    ctx.fillStyle = d.deep;
    ctx.fillRect(-13, -172, 34, 8);
    ctx.strokeStyle = d.primary;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-12, -168);
    ctx.quadraticCurveTo(-34, -156 + Math.sin(time * 5) * 6, -48, -140 + Math.sin(time * 6) * 8);
    ctx.moveTo(-12, -164);
    ctx.quadraticCurveTo(-30, -146, -44, -128);
    ctx.stroke();
  }
  // Eyes.
  ctx.fillStyle = '#1a1006';
  ctx.fillRect(12, -162, 4, 5);
  // Arms and weapon, posed by state.
  const attackP = f.state === 'attack' && f.attack
    ? Math.min(1, f.attackFrame / Math.max(1, f.attack.startup + f.attack.active))
    : 0;
  const swing = f.state === 'attack' ? Math.sin(attackP * Math.PI) : 0;
  const armY = -128;
  if (f.state === 'block') {
    ctx.strokeStyle = body;
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(0, armY);
    ctx.lineTo(26, -108);
    ctx.moveTo(0, armY - 6);
    ctx.lineTo(24, -132);
    ctx.stroke();
    // Block shimmer.
    ctx.strokeStyle = 'rgba(159,216,255,0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(30, -118, 26, -1.2, 1.2);
    ctx.stroke();
  } else if (f.state === 'attack' && f.attack) {
    const reach = 30 + swing * 46;
    ctx.strokeStyle = body;
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(0, armY);
    ctx.lineTo(reach, armY - 14 + swing * 22);
    ctx.stroke();
    drawWeapon(ctx, f, reach, armY - 14 + swing * 22, swing);
  } else if (f.state === 'hit') {
    ctx.strokeStyle = body;
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(0, armY);
    ctx.lineTo(-22, -150);
    ctx.stroke();
    drawWeapon(ctx, f, -22, -150, 0);
  } else if (f.state === 'win') {
    ctx.strokeStyle = body;
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(0, armY);
    ctx.lineTo(18, -172);
    ctx.stroke();
    drawWeapon(ctx, f, 18, -172, 0);
  } else {
    ctx.strokeStyle = body;
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(0, armY);
    ctx.lineTo(20, -96 + bob);
    ctx.stroke();
    drawWeapon(ctx, f, 20, -96 + bob, 0);
  }
  // Vela's scarf.
  if (f.id === 'vela') {
    ctx.strokeStyle = d.primary;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-8, -136);
    ctx.quadraticCurveTo(-40, -128 + Math.sin(time * 5 + 1) * 7, -62, -112 + Math.sin(time * 6) * 9);
    ctx.stroke();
  }
  ctx.restore();
}

function drawWeapon(ctx, f, x, y, swing) {
  const d = f.def;
  ctx.save();
  ctx.translate(x, y);
  if (f.id === 'kira') {
    ctx.rotate(-0.5 - swing * 1.4);
    ctx.fillStyle = '#6b4423';
    ctx.fillRect(-4, -8, 8, 58);
    ctx.fillStyle = f.hitFlash > 0 ? '#ffffff' : '#8a8f98';
    roundRect(ctx, -26, -26, 52, 22, 6);
    ctx.fill();
    ctx.fillStyle = d.glow;
    ctx.fillRect(-26, -26, 52, 5);
  } else {
    ctx.rotate(-0.7 - swing * 1.2);
    ctx.strokeStyle = '#dfe9ec';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(34, -10);
    ctx.moveTo(0, 6);
    ctx.lineTo(30, 16);
    ctx.stroke();
    ctx.fillStyle = d.deep;
    ctx.fillRect(-6, -4, 10, 6);
    ctx.fillRect(-6, 2, 10, 6);
  }
  ctx.restore();
}

function drawHealthBar(ctx, x, y, w, hp, displayHp, color, flip) {
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath();
  ctx.moveTo(x + (flip ? 14 : 0), y);
  ctx.lineTo(x + w - (flip ? 0 : 14), y);
  ctx.lineTo(x + w - (flip ? 14 : 0), y + 26);
  ctx.lineTo(x + (flip ? 0 : 14), y + 26);
  ctx.closePath();
  ctx.fill();
  // Drained (white) portion trails the real health.
  const dw = (displayHp / MAX_HP) * (w - 28);
  const hw = (hp / MAX_HP) * (w - 28);
  ctx.fillStyle = '#e8e2d4';
  ctx.fillRect(flip ? x + w - 14 - dw : x + 14, y + 4, dw, 18);
  ctx.fillStyle = color;
  ctx.fillRect(flip ? x + w - 14 - hw : x + 14, y + 4, hw, 18);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

function drawMeter(ctx, x, y, w, meter, color, label, alignRight) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x, y, w, 12);
  ctx.fillStyle = meter >= 50 ? color : '#7a6a4a';
  ctx.fillRect(x, y, (meter / 100) * w, 12);
  ctx.strokeStyle = 'rgba(255,255,255,0.3)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, 11);
  ctx.fillStyle = meter >= 50 ? color : '#c9b896';
  ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = alignRight ? 'right' : 'left';
  ctx.fillText(meter >= 50 ? `${label} · SPECIAL READY` : label, alignRight ? x + w : x, y + 28);
  ctx.textAlign = 'left';
}

function drawPip(ctx, x, y, won, color) {
  ctx.beginPath();
  ctx.arc(x, y, 9, 0, Math.PI * 2);
  ctx.fillStyle = won ? color : 'rgba(0,0,0,0.5)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

export function drawHUD(ctx, game) {
  const [f1, f2] = game.fighters;
  ctx.textAlign = 'left';
  ctx.font = 'bold 20px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = f1.def.primary;
  ctx.fillText('KIRA', 40, 34);
  ctx.fillStyle = f2.def.primary;
  ctx.textAlign = 'right';
  ctx.fillText('VELA', 1240, 34);
  ctx.textAlign = 'left';
  drawHealthBar(ctx, 40, 44, 480, f1.hp, game.displayHp[0], f1.def.primary, false);
  drawHealthBar(ctx, 760, 44, 480, f2.hp, game.displayHp[1], f2.def.primary, true);
  // Round pips.
  drawPip(ctx, 596, 57, f1.wins >= 1, f1.def.primary);
  drawPip(ctx, 624, 57, f1.wins >= 2, f1.def.primary);
  drawPip(ctx, 656, 57, f2.wins >= 2, f2.def.primary);
  drawPip(ctx, 684, 57, f2.wins >= 1, f2.def.primary);
  // Timer.
  ctx.fillStyle = '#1f1710';
  ctx.beginPath();
  ctx.arc(640, 57, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#4a3421';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#f5ead6';
  ctx.font = 'bold 26px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.max(0, Math.ceil(game.timer))), 640, 66);
  ctx.textAlign = 'left';
  // Meters.
  drawMeter(ctx, 40, 668, 300, f1.meter, f1.def.primary, 'KIRA METER', false);
  drawMeter(ctx, 940, 668, 300, f2.meter, f2.def.primary, 'VELA METER', true);
  // Round label.
  ctx.fillStyle = '#c9b896';
  ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`ROUND ${game.round} · FIRST TO 2`, 640, 108);
  ctx.textAlign = 'left';
}

function drawBanner(ctx, text, sub, color) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(0, 250, VIEW_W, 120);
  ctx.fillStyle = color || '#ffd166';
  ctx.font = 'bold 84px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(text, 640, 330);
  if (sub) {
    ctx.fillStyle = '#f5ead6';
    ctx.font = 'bold 24px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(sub, 640, 362);
  }
  ctx.restore();
}

function drawButton(ctx, b, hover) {
  ctx.fillStyle = hover ? '#ff7a2f' : '#c33d12';
  roundRect(ctx, b.x, b.y, b.w, b.h, 10);
  ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#fff6e6';
  ctx.font = 'bold 22px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 8);
  ctx.textAlign = 'left';
}

function drawTitle(ctx, game, time) {
  drawStage(ctx, time);
  // The two fighters pose on the stage.
  const [f1, f2] = game.fighters;
  const saved1 = { ...f1 };
  const saved2 = { ...f2 };
  f1.x = 380; f1.y = GROUND_Y; f1.state = 'idle'; f1.facing = 1;
  f2.x = 900; f2.y = GROUND_Y; f2.state = 'idle'; f2.facing = -1;
  drawShadow(ctx, f1);
  drawShadow(ctx, f2);
  drawFighter(ctx, f1, time);
  drawFighter(ctx, f2, time);
  Object.assign(f1, saved1);
  Object.assign(f2, saved2);
  ctx.fillStyle = 'rgba(10,6,3,0.55)';
  ctx.fillRect(0, 0, VIEW_W, 720);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 92px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('EMBER CLASH', 640, 150);
  ctx.fillStyle = '#f5ead6';
  ctx.font = 'bold 28px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('Duel of the Twin Forges', 640, 192);
  ctx.font = '20px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#c9b896';
  ctx.fillText('Two fighters. One forge. Best of three rounds.', 640, 228);
  // Fighter cards.
  for (const [i, card] of CONTROL_CARDS.entries()) {
    const x = 150 + i * 640;
    ctx.fillStyle = 'rgba(31,23,16,0.92)';
    roundRect(ctx, x, 268, 340, 250, 12);
    ctx.fill();
    ctx.strokeStyle = card.color;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = card.color;
    ctx.font = 'bold 24px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(card.name, x + 20, 302);
    ctx.fillStyle = '#f5ead6';
    ctx.font = '17px "Trebuchet MS", Verdana, sans-serif';
    card.lines.forEach((line, li) => ctx.fillText(line, x + 20, 336 + li * 28));
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = '#c9b896';
  ctx.font = '18px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('Hold S / ↓ to block. Meter fills as you fight — at half meter, unleash your special.', 640, 552);
  drawButton(ctx, BUTTONS.title.start, game.hover === 'start');
  drawButton(ctx, BUTTONS.title.demo, game.hover === 'demo');
  drawButton(ctx, BUTTONS.title.sound, game.hover === 'sound');
  ctx.fillStyle = '#c9b896';
  ctx.font = '15px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('Click START or press Enter. Mouse works on every button.', 640, 690);
  ctx.textAlign = 'left';
}

function drawWinner(ctx, game) {
  drawStage(ctx, game.time);
  const winner = game.winner;
  ctx.fillStyle = 'rgba(10,6,3,0.6)';
  ctx.fillRect(0, 0, VIEW_W, 720);
  ctx.textAlign = 'center';
  ctx.fillStyle = winner.def.primary;
  ctx.font = 'bold 88px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(`${winner.name} WINS`, 640, 260);
  ctx.fillStyle = '#f5ead6';
  ctx.font = 'bold 26px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(`${winner.def.title} takes the forge, ${winner.wins} rounds to ${game.loser.wins}.`, 640, 310);
  ctx.fillStyle = '#c9b896';
  ctx.font = '20px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('Press R or click REMATCH to fight again.', 640, 348);
  // The winner poses.
  const w = { ...winner, x: 640, y: GROUND_Y, state: 'win', facing: 1 };
  drawShadow(ctx, w);
  drawFighter(ctx, w, game.time);
  drawButton(ctx, BUTTONS.winner.rematch, game.hover === 'rematch');
  drawButton(ctx, BUTTONS.winner.sound, game.hover === 'sound');
  ctx.textAlign = 'left';
}

/** Draw the whole game for the current phase. */
export function draw(ctx, game) {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  if (game.phase === 'title') {
    drawTitle(ctx, game, game.time);
    return;
  }
  drawStage(ctx, game.time);
  const [f1, f2] = game.fighters;
  drawShadow(ctx, f1);
  drawShadow(ctx, f2);
  // Draw the fighter further back first.
  const order = f1.x < f2.x ? [f1, f2] : [f2, f1];
  for (const f of order) drawFighter(ctx, f, game.time);
  drawParticles(ctx, game.particles);
  drawHUD(ctx, game);
  if (game.phase === 'intro') {
    drawBanner(ctx, `ROUND ${game.round}`, game.introT < 0.7 ? '' : 'FIGHT!', '#ffd166');
  } else if (game.phase === 'roundEnd') {
    drawBanner(ctx, game.roundEndText, game.roundEndSub, '#ff4d4d');
  } else if (game.phase === 'matchEnd') {
    drawWinner(ctx, game);
  }
}
