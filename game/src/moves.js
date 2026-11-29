// Attack execution, hit detection and damage for Ember Clash.
// A move has startup, active and recovery frames; only its active frames can hit,
// and only once per swing. Blocking (holding away from the foe) turns a hit into
// 1 chip damage and no hitstun; a clean hit freezes both fighters for a beat.

import { SPECIAL_COST } from './fighters.js';
import { spawnSparks, spawnRing, spawnFloater } from './particles.js';

export const FRAME = 1 / 60;

/** Start an attack if the fighter is free and can pay for it. Returns true when it starts. */
export function startAttack(f, moveKey) {
  if (f.state === 'attack' || f.state === 'hit' || f.state === 'ko') return false;
  if (!f.onGround) return false;
  const move = f.def.moves[moveKey];
  if (!move) return false;
  if (moveKey === 'special' && f.meter < SPECIAL_COST) return false;
  if (moveKey === 'special') f.meter -= SPECIAL_COST;
  f.state = 'attack';
  f.stateT = 0;
  f.attack = move;
  f.attackFrame = 0;
  f.attackHasHit = false;
  f.vx = 0;
  if (move.dash) f.vx = f.facing * move.dash;
  return true;
}

/** Total frames a move lasts. */
export function moveLength(move) {
  return move.startup + move.active + move.recovery;
}

function inActiveWindow(f) {
  return f.attackFrame >= f.attack.startup && f.attackFrame < f.attack.startup + f.attack.active;
}

/** The attack's reach box: in front of the fighter, at chest height. */
function attackBox(f) {
  const reach = f.attack.range;
  const x0 = f.facing === 1 ? f.x + f.width * 0.3 : f.x - f.width * 0.3 - reach;
  return { x: x0, y: f.y - f.height * 0.85, w: reach, h: f.height * 0.7 };
}

function hurtBox(f) {
  return { x: f.x - f.width / 2, y: f.y - f.height, w: f.width, h: f.height };
}

function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

/**
 * Advance one attacker's attack by a frame and resolve its hit, if any.
 * Returns 'hit' | 'blocked' | null. `fx` carries hit-stop, shake and sound hooks.
 */
export function stepAttack(attacker, defender, particles, fx) {
  if (attacker.state !== 'attack' || !attacker.attack) return null;
  attacker.attackFrame += 1;
  const move = attacker.attack;
  if (attacker.attackFrame >= moveLength(move)) {
    attacker.state = 'idle';
    attacker.stateT = 0;
    attacker.attack = null;
    return null;
  }
  if (!inActiveWindow(attacker) || attacker.attackHasHit) return null;
  const box = attackBox(attacker);
  if (!boxesOverlap(box, hurtBox(defender))) return null;
  attacker.attackHasHit = true;
  const blocked = defender.blocking && defender.onGround && defender.state !== 'hit' && defender.state !== 'ko';
  const hx = defender.x - defender.facing * defender.width * 0.4;
  const hy = defender.y - defender.height * 0.62;
  if (blocked) {
    defender.hp = Math.max(1, defender.hp - 1);
    defender.vx = attacker.facing * 160;
    defender.meter = Math.min(100, defender.meter + 6);
    spawnSparks(particles, hx, hy, '#9fd8ff', 8, 260);
    fx.onBlock();
    return 'blocked';
  }
  defender.hp = Math.max(0, defender.hp - move.damage);
  defender.meter = Math.min(100, defender.meter + 10);
  attacker.meter = Math.min(100, attacker.meter + move.meterGain);
  defender.state = 'hit';
  defender.stateT = 0;
  defender.vx = attacker.facing * move.knockback;
  defender.vy = 0;
  defender.hitFlash = 0.14;
  spawnSparks(particles, hx, hy, attacker.def.primary, move.key === 'special' ? 26 : 14, move.key === 'special' ? 640 : 420);
  spawnFloater(particles, defender.x, defender.y - defender.height - 18, `-${move.damage}`, attacker.def.primary);
  if (move.key === 'special') spawnRing(particles, attacker.x + attacker.facing * move.range * 0.6, attacker.y, attacker.def.glow);
  fx.onHit(move);
  return 'hit';
}

/** Advance hitstun and flash timers; returns true while the fighter is stunned. */
export function stepHitstun(f, dt) {
  if (f.state !== 'hit') return false;
  f.stateT += dt;
  f.hitFlash = Math.max(0, f.hitFlash - dt);
  if (f.stateT > 0.38) {
    f.state = 'idle';
    f.stateT = 0;
  }
  return true;
}
