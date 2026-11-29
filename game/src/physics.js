// Movement, gravity and body collision for Ember Clash.
// A fighter is a rectangle standing on the forge floor; two fighters never overlap.

import { GROUND_Y, STAGE_LEFT, STAGE_RIGHT } from './fighters.js';

const GRAVITY = 2400;
const WALK_ACCEL = 4200;

/** Apply one player's held movement to a fighter that can move. */
export function stepMovement(f, held, dt) {
  if (f.state === 'attack' || f.state === 'hit' || f.state === 'ko') return;
  const want = (held.right ? 1 : 0) - (held.left ? 1 : 0);
  if (want !== 0 && f.onGround) {
    f.vx += want * WALK_ACCEL * dt;
    const max = f.def.walkSpeed;
    f.vx = Math.max(-max, Math.min(max, f.vx));
    f.state = 'walk';
    f.walkPhase += dt * 11;
  } else if (f.onGround) {
    f.vx *= Math.pow(0.0001, dt); // sharp stop on the forge floor
    if (Math.abs(f.vx) < 8) f.vx = 0;
    if (f.state === 'walk') f.state = 'idle';
  }
  if (held.jump && f.onGround && f.state !== 'block') {
    f.vy = -f.def.jumpSpeed;
    f.onGround = false;
    f.state = 'jump';
  }
}

/** Integrate velocity, gravity and the floor for one fighter. */
export function stepPhysics(f, dt) {
  if (!f.onGround) f.vy += GRAVITY * dt;
  f.x += f.vx * dt;
  f.y += f.vy * dt;
  if (f.y >= GROUND_Y) {
    f.y = GROUND_Y;
    f.vy = 0;
    f.onGround = true;
    if (f.state === 'jump') f.state = 'idle';
  }
  const half = f.width / 2;
  f.x = Math.max(STAGE_LEFT + half, Math.min(STAGE_RIGHT - half, f.x));
}

/** Push two overlapping fighters apart so their bodies never cross. */
export function separateFighters(a, b) {
  const overlap = (a.width + b.width) / 2 - Math.abs(a.x - b.x);
  if (overlap <= 0 || a.y < GROUND_Y - 120 || b.y < GROUND_Y - 120) return;
  const push = overlap / 2;
  if (a.x < b.x) {
    a.x -= push;
    b.x += push;
  } else {
    a.x += push;
    b.x -= push;
  }
  const halfA = a.width / 2;
  const halfB = b.width / 2;
  a.x = Math.max(STAGE_LEFT + halfA, Math.min(STAGE_RIGHT - halfA, a.x));
  b.x = Math.max(STAGE_LEFT + halfB, Math.min(STAGE_RIGHT - halfB, b.x));
}

/** Face each fighter toward the other (only when both are grounded and free). */
export function faceEachOther(a, b) {
  if (a.state === 'attack' || b.state === 'attack') return;
  if (!a.onGround || !b.onGround) return;
  a.facing = a.x < b.x ? 1 : -1;
  b.facing = b.x < a.x ? 1 : -1;
}
