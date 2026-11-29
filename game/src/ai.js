// A simple autopilot that plays a fighter like a beginner: walk into range, throw
// a move, block sometimes, jump rarely. It drives the attract mode and the
// screenshot scenes, so both show a real fight, not a scripted pose.

export function makeBrain(seed = 12345) {
  let s = seed >>> 0;
  const next = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  return {
    next,
    decideAt: 0,
    plan: { left: false, right: false, jump: false, block: false },
    attackAt: 0,
    attack: null,
  };
}

/**
 * Fill `out` (an input-shaped object { held, buffer }) for `me` against `foe`.
 * `time` is the match clock in seconds; `skill` 0..1 tunes aggression.
 */
export function aiStep(brain, me, foe, time, skill = 0.55) {
  const out = {
    held: { left: false, right: false, jump: false, block: false },
    buffer: [],
  };
  if (me.state === 'ko' || me.state === 'hit' || me.state === 'attack') return out;
  const dist = Math.abs(foe.x - me.x);
  const toward = foe.x > me.x ? 'right' : 'left';
  const away = foe.x > me.x ? 'left' : 'right';

  // Re-decide every ~0.45s.
  if (time >= brain.decideAt) {
    brain.decideAt = time + 0.35 + brain.next() * 0.3;
    const roll = brain.next();
    brain.plan = { left: false, right: false, jump: false, block: false };
    if (foe.state === 'attack' && dist < 190 && roll < 0.45) {
      brain.plan.block = true;
    } else if (dist > 150) {
      brain.plan[toward] = true;
      if (roll < 0.1) brain.plan.jump = true;
    } else if (roll < 0.12) {
      brain.plan[away] = true;
    }
    // Queue an attack when in range.
    if (dist < 170 && time >= brain.attackAt) {
      const r = brain.next();
      let action = 'light';
      if (dist < 130 && r < 0.3) action = 'heavy';
      else if (me.meter >= 50 && r < 0.5) action = 'special';
      else if (r < 0.75) action = 'light';
      else action = 'heavy';
      brain.attack = action;
      brain.attackAt = time + 0.5 + brain.next() * 0.8 * (1.2 - skill);
    }
  }
  out.held = { ...brain.plan };
  if (brain.attack) {
    out.buffer = [{ action: brain.attack, framesLeft: 8 }];
    brain.attack = null;
  }
  return out;
}
