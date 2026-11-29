// Hit sparks, embers, shockwaves and floating damage numbers.
// Particles are pure presentation: they never change the fight.

export function makeParticles() {
  return { sparks: [], embers: [], rings: [], floaters: [] };
}

/** A burst of hit sparks at a point, in the attacker's colour. */
export function spawnSparks(p, x, y, color, count = 14, speed = 420) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const v = speed * (0.35 + Math.random() * 0.85);
    p.sparks.push({
      x, y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v - 120,
      life: 0.28 + Math.random() * 0.22,
      t: 0,
      size: 2 + Math.random() * 4,
      color: Math.random() < 0.35 ? '#ffe9a8' : color,
    });
  }
}

/** An expanding ring (a special move's shockwave). */
export function spawnRing(p, x, y, color) {
  p.rings.push({ x, y, r: 12, t: 0, life: 0.45, color });
}

/** A floating damage number over a fighter. */
export function spawnFloater(p, x, y, text, color) {
  p.floaters.push({ x, y, text, color, t: 0, life: 0.9 });
}

/** Ambient forge embers drifting up from the furnace. */
export function spawnEmber(p, w) {
  p.embers.push({
    x: 120 + Math.random() * (w - 240),
    y: 690,
    vx: (Math.random() - 0.5) * 24,
    vy: -(28 + Math.random() * 55),
    t: 0,
    life: 4 + Math.random() * 4,
    size: 1.5 + Math.random() * 2.5,
    flicker: Math.random() * Math.PI * 2,
  });
}

export function updateParticles(p, dt, w, reducedMotion) {
  for (const s of p.sparks) {
    s.t += dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.vy += 900 * dt;
  }
  p.sparks = p.sparks.filter((s) => s.t < s.life);
  for (const r of p.rings) {
    r.t += dt;
    r.r += 900 * dt;
  }
  p.rings = p.rings.filter((r) => r.t < r.life);
  for (const f of p.floaters) {
    f.t += dt;
    f.y -= 55 * dt;
  }
  p.floaters = p.floaters.filter((f) => f.t < f.life);
  if (!reducedMotion) {
    for (const e of p.embers) {
      e.t += dt;
      e.x += (e.vx + Math.sin(e.t * 2 + e.flicker) * 14) * dt;
      e.y += e.vy * dt;
    }
    p.embers = p.embers.filter((e) => e.t < e.life && e.y > 40);
    if (p.embers.length < 26 && Math.random() < 0.35) spawnEmber(p, w);
  } else {
    p.embers = [];
  }
}

export function drawParticles(ctx, p) {
  for (const e of p.embers) {
    const a = Math.max(0, 1 - e.t / e.life) * (0.5 + 0.5 * Math.sin(e.t * 9 + e.flicker));
    ctx.globalAlpha = Math.max(0, a) * 0.8;
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const s of p.sparks) {
    const a = 1 - s.t / s.life;
    ctx.globalAlpha = a;
    ctx.fillStyle = s.color;
    ctx.fillRect(s.x - s.size / 2, s.y - s.size / 2, s.size, s.size);
  }
  ctx.globalAlpha = 1;
  for (const r of p.rings) {
    const a = 1 - r.t / r.life;
    ctx.globalAlpha = a * 0.9;
    ctx.strokeStyle = r.color;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r, r.r * 0.32, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  ctx.font = 'bold 26px "Trebuchet MS", Verdana, sans-serif';
  for (const f of p.floaters) {
    const a = 1 - f.t / f.life;
    ctx.globalAlpha = a;
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}
