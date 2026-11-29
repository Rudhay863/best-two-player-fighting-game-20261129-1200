// Fighter definitions and move tables for Ember Clash.
// Kira the Ember Smith: slow, heavy, long reach. Vela the Gale Dancer: fast, short reach, dashing.
// Every move names its startup, active and recovery frames, its reach in pixels, and its damage,
// so a reader can learn the match-up from this file alone.

export const ROUND_TIME = 60;
export const MAX_HP = 100;
export const SPECIAL_COST = 50;
export const GROUND_Y = 600;
export const STAGE_LEFT = 70;
export const STAGE_RIGHT = 1210;

export const MOVES = {
  light: { key: 'light', label: 'Light', startup: 6, active: 4, recovery: 10, range: 78, damage: 4, knockback: 90, hitstop: 4, meterGain: 8 },
  heavy: { key: 'heavy', label: 'Heavy', startup: 14, active: 6, recovery: 22, range: 118, damage: 9, knockback: 220, hitstop: 6, meterGain: 12 },
  special: { key: 'special', label: 'Special', startup: 18, active: 8, recovery: 30, range: 150, damage: 16, knockback: 380, hitstop: 9, meterGain: 0 },
};

// Per-fighter overrides: Vela's special is a dashing slash, Kira's is a ground slam.
export const FIGHTER_DEFS = {
  kira: {
    id: 'kira',
    name: 'KIRA',
    title: 'the Ember Smith',
    walkSpeed: 260,
    jumpSpeed: 780,
    width: 62,
    height: 168,
    primary: '#ff7a2f',
    deep: '#c33d12',
    glow: '#ffb347',
    dark: '#7a2a08',
    weapon: 'hammer',
    moves: {
      light: { ...MOVES.light, label: 'Hammer Poke', range: 82, damage: 5 },
      heavy: { ...MOVES.heavy, label: 'Forge Swing', range: 128, damage: 10 },
      special: { ...MOVES.special, label: 'Forge Slam', range: 160, damage: 17 },
    },
    blurb: 'A smith who fights like she works: slow, heavy, and impossible to ignore.',
  },
  vela: {
    id: 'vela',
    name: 'VELA',
    title: 'the Gale Dancer',
    walkSpeed: 340,
    jumpSpeed: 840,
    width: 52,
    height: 158,
    primary: '#2fd8c8',
    deep: '#0e7d72',
    glow: '#8ff5e8',
    dark: '#075049',
    weapon: 'blades',
    moves: {
      light: { ...MOVES.light, label: 'Twin Slash', range: 66, damage: 3, startup: 4, recovery: 8 },
      heavy: { ...MOVES.heavy, label: 'Cyclone Kick', range: 96, damage: 7, startup: 11, recovery: 18 },
      special: { ...MOVES.special, label: 'Gale Rush', range: 170, damage: 13, startup: 14, recovery: 24, dash: 520 },
    },
    blurb: 'A dancer with two blades and no patience. Fast hands, faster feet.',
  },
};

/** A fresh fighter in its starting stance. `side` is +1 for the left fighter, -1 for the right. */
export function makeFighter(defId, side, startX) {
  const def = FIGHTER_DEFS[defId];
  return {
    def,
    id: defId,
    name: def.name,
    x: startX,
    y: GROUND_Y,
    vx: 0,
    vy: 0,
    facing: side,
    width: def.width,
    height: def.height,
    hp: MAX_HP,
    meter: 0,
    wins: 0,
    state: 'idle', // idle | walk | jump | attack | block | hit | ko | win
    stateT: 0,
    attack: null,
    attackFrame: 0,
    attackHasHit: false,
    blocking: false,
    onGround: true,
    walkPhase: 0,
    hitFlash: 0,
    koT: 0,
  };
}

/** Reset a fighter to its corner for a new round, keeping its round wins. */
export function resetFighter(f, startX) {
  const wins = f.wins;
  const fresh = makeFighter(f.id, f.facing, startX);
  fresh.wins = wins;
  Object.assign(f, fresh);
}
