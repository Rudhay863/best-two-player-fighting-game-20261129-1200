// Keyboard and mouse input for Ember Clash, with an 8-frame input buffer so a move
// pressed a moment early still comes out when the fighter recovers.

const BUFFER_FRAMES = 8;

const P1_KEYS = {
  left: ['KeyA'], right: ['KeyD'], jump: ['KeyW'], block: ['KeyS'],
  light: ['KeyF'], heavy: ['KeyG'], special: ['KeyH'],
};
const P2_KEYS = {
  left: ['ArrowLeft'], right: ['ArrowRight'], jump: ['ArrowUp'], block: ['ArrowDown'],
  light: ['Comma'], heavy: ['Period'], special: ['Slash'],
};

export function makeInput() {
  return {
    keys: new Set(),
    pressed: new Set(), // edge-triggered codes, consumed once per frame
    buffer: { p1: [], p2: [] }, // { action, framesLeft }
    mouse: { x: 0, y: 0, clicked: false, clickedAt: null },
    anyKey: false,
  };
}

export function attachInput(input, canvas) {
  window.addEventListener('keydown', (e) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
    if (!e.repeat) {
      input.keys.add(e.code);
      input.pressed.add(e.code);
      input.anyKey = true;
    }
  });
  window.addEventListener('keyup', (e) => input.keys.delete(e.code));
  canvas.addEventListener('click', (e) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = (e.clientX - rect.left) * (canvas.width / rect.width);
    input.mouse.y = (e.clientY - rect.top) * (canvas.height / rect.height);
    input.mouse.clicked = true;
    input.mouse.clickedAt = { x: input.mouse.x, y: input.mouse.y };
  });
}

/** Held state for one player this frame: { left, right, jump, block }. */
function held(input, map) {
  const down = (action) => map[action].some((code) => input.keys.has(code));
  return { left: down('left'), right: down('right'), jump: down('jump'), block: down('block') };
}

/** Queue a buffered attack press for a player. */
function queueBuffer(input, player, action) {
  const list = input.buffer[player];
  if (!list.some((b) => b.action === action)) list.push({ action, framesLeft: BUFFER_FRAMES });
}

function readPresses(input, player, map) {
  for (const action of ['light', 'heavy', 'special']) {
    if (map[action].some((code) => input.pressed.has(code))) queueBuffer(input, player, action);
  }
  if (map.jump.some((code) => input.pressed.has(code))) queueBuffer(input, player, 'jump');
}

/**
 * Read both players' input for this frame. Returns
 * { p1: { held, buffer }, p2: { held, buffer } } where buffer is the list of
 * still-live buffered actions (oldest first). Call once per frame, after the
 * engine has consumed the previous frame's buffers.
 */
export function pollInput(input) {
  readPresses(input, 'p1', P1_KEYS);
  readPresses(input, 'p2', P2_KEYS);
  const out = {
    p1: { held: held(input, P1_KEYS), buffer: input.buffer.p1 },
    p2: { held: held(input, P2_KEYS), buffer: input.buffer.p2 },
  };
  input.pressed.clear();
  return out;
}

/** Age buffered actions by one frame; call at the end of each engine step. */
export function ageBuffers(input) {
  for (const player of ['p1', 'p2']) {
    input.buffer[player] = input.buffer[player]
      .map((b) => ({ ...b, framesLeft: b.framesLeft - 1 }))
      .filter((b) => b.framesLeft > 0);
  }
}

/** Take (and remove) the oldest buffered action of this kind for a player, if any. */
export function takeBuffered(input, player, action) {
  const list = input.buffer[player];
  const index = list.findIndex((b) => b.action === action);
  if (index === -1) return false;
  list.splice(index, 1);
  return true;
}

/** The on-screen control cards shown on the title screen. */
export const CONTROL_CARDS = [
  {
    name: 'KIRA · Player 1',
    color: '#ff7a2f',
    lines: ['Move  A / D', 'Jump  W', 'Block  S', 'Light  F', 'Heavy  G', 'Special  H'],
  },
  {
    name: 'VELA · Player 2',
    color: '#2fd8c8',
    lines: ['Move  ← / →', 'Jump  ↑', 'Block  ↓', 'Light  ,', 'Heavy  .', 'Special  /'],
  },
];
