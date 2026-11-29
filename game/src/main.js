// Ember Clash — engine core: the match state machine, the fixed-step loop,
// keyboard/mouse wiring, attract mode, and the ?shot= screenshot staging.
// Fighters, moves, input, physics, rendering, sound and particles live in
// their own files; this file only conducts them.

import { makeFighter, resetFighter, ROUND_TIME, MAX_HP } from './fighters.js';
import { makeInput, attachInput, pollInput, ageBuffers } from './input.js';
import { stepMovement, stepPhysics, separateFighters, faceEachOther } from './physics.js';
import { startAttack, stepAttack, stepHitstun, FRAME } from './moves.js';
import { makeParticles, updateParticles } from './particles.js';
import { draw, BUTTONS, VIEW_W, VIEW_H } from './render.js';
import { makeAudio, unlockAudio, sfx, startMusic, setMuted } from './audio.js';
import { makeBrain, aiStep } from './ai.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const input = makeInput();
attachInput(input, canvas);
const audio = makeAudio();

const START_X = { p1: 420, p2: 860 };

function createGame() {
  return {
    phase: 'title', // title | intro | fight | roundEnd | matchEnd
    round: 1,
    timer: ROUND_TIME,
    fighters: [makeFighter('kira', 1, START_X.p1), makeFighter('vela', -1, START_X.p2)],
    displayHp: [MAX_HP, MAX_HP],
    particles: makeParticles(),
    time: 0,
    introT: 0,
    roundEndT: 0,
    roundEndText: '',
    roundEndSub: '',
    hitStop: 0,
    shake: 0,
    koPending: null,
    winner: null,
    loser: null,
    hover: null,
    frozen: false,
    attract: false,
    brains: [makeBrain(11), makeBrain(22)],
    status: '',
  };
}

const game = createGame();

function setStatus(text) {
  game.status = text;
  statusEl.textContent = text;
}

function startMatch() {
  game.fighters[0].wins = 0;
  game.fighters[1].wins = 0;
  game.round = 1;
  startRound();
  setStatus('Round 1. Kira versus Vela. Fight!');
}

function startRound() {
  resetFighter(game.fighters[0], START_X.p1);
  resetFighter(game.fighters[1], START_X.p2);
  game.fighters[0].facing = 1;
  game.fighters[1].facing = -1;
  game.displayHp = [MAX_HP, MAX_HP];
  game.timer = ROUND_TIME;
  game.phase = 'intro';
  game.introT = 0;
  game.koPending = null;
  sfx(audio, 'bell');
}

function takeFrom(buffer, action) {
  const index = buffer.findIndex((b) => b.action === action);
  if (index === -1) return false;
  buffer.splice(index, 1);
  return true;
}

function awardRound(winner, loser, text, sub) {
  winner.wins += 1;
  game.roundEndText = text;
  game.roundEndSub = sub;
  game.phase = 'roundEnd';
  game.roundEndT = 0;
  setStatus(`${text} ${winner.name} takes round ${game.round}.`);
}

function endMatch(winner, loser) {
  game.winner = winner;
  game.loser = loser;
  game.phase = 'matchEnd';
  sfx(audio, 'win');
  setStatus(`${winner.name} wins the match, ${winner.wins} rounds to ${loser.wins}. Press R for a rematch.`);
}

function knockOut(loser, winner) {
  loser.state = 'ko';
  loser.stateT = 0;
  loser.vy = -320;
  loser.vx = winner.facing * 240;
  loser.onGround = false;
  loser.hp = 0;
  game.koPending = { winner, loser, t: 0 };
  game.hitStop = 0.4;
  game.shake = reducedMotion ? 0 : 14;
  sfx(audio, 'ko');
}

function stepFight(game, in1, in2, dt) {
  const [f1, f2] = game.fighters;
  // Hit-stop freezes the fighters for a beat so hits land with weight.
  if (game.hitStop > 0) {
    game.hitStop -= dt;
    return;
  }
  // A knock-out plays out in slow motion before the round banner.
  if (game.koPending) {
    game.koPending.t += dt;
    stepPhysics(f1, dt);
    stepPhysics(f2, dt);
    if (game.koPending.t > 0.9) {
      const { winner, loser } = game.koPending;
      game.koPending = null;
      awardRound(winner, loser, 'K.O.!', `${winner.name} takes round ${game.round}`);
    }
    return;
  }
  game.timer -= dt;
  // Timer expiry: the healthier fighter takes the round; a tie replays it.
  if (game.timer <= 0) {
    game.timer = 0;
    if (f1.hp === f2.hp) {
      awardRound(f1, f2, 'DRAW', 'No winner this round — fight it again');
      game.fighters[0].wins -= 1; // a draw awards no round
    } else if (f1.hp > f2.hp) {
      knockOut(f2, f1);
    } else {
      knockOut(f1, f2);
    }
    return;
  }
  const ins = [in1, in2];
  for (let i = 0; i < 2; i++) {
    const f = game.fighters[i];
    const foe = game.fighters[1 - i];
    const held = ins[i].held || {};
    if (f.state === 'ko') continue;
    // Blocking: hold S (P1) or Down (P2) while grounded and free.
    f.blocking = Boolean(held.block) && f.onGround && f.state !== 'attack' && f.state !== 'hit';
    if (f.state === 'attack' || f.state === 'hit') {
      // No new input while attacking or reeling.
    } else {
      if (f.blocking) {
        f.state = 'block';
        f.vx *= 0.8;
      } else if (f.state === 'block') {
        f.state = 'idle';
      }
      if (!f.blocking) {
        stepMovement(f, held, dt);
        if (takeFrom(ins[i].buffer, 'jump') && f.onGround) {
          f.vy = -f.def.jumpSpeed;
          f.onGround = false;
          f.state = 'jump';
          sfx(audio, 'jump');
        }
        for (const action of ['light', 'heavy', 'special']) {
          if (takeFrom(ins[i].buffer, action)) {
            if (startAttack(f, action)) {
              if (action === 'special') sfx(audio, 'special');
              else if (action === 'heavy') sfx(audio, 'heavy');
              else sfx(audio, 'light');
            }
            break;
          }
        }
      }
    }
    stepHitstun(f, dt);
    if (f.hitFlash > 0) f.hitFlash -= dt;
    stepPhysics(f, dt);
  }
  separateFighters(f1, f2);
  faceEachOther(f1, f2);
  const fx = {
    onHit(move) {
      game.hitStop = move.hitstop / 60;
      game.shake = reducedMotion ? 0 : move.key === 'special' ? 12 : move.key === 'heavy' ? 7 : 3;
      sfx(audio, move.key === 'special' ? 'special' : move.key === 'heavy' ? 'heavy' : 'light');
    },
    onBlock() {
      game.hitStop = 3 / 60;
      sfx(audio, 'block');
    },
  };
  stepAttack(f1, f2, game.particles, fx);
  stepAttack(f2, f1, game.particles, fx);
  // A fighter at zero health is knocked out.
  for (let i = 0; i < 2; i++) {
    const loser = game.fighters[i];
    const winner = game.fighters[1 - i];
    if (loser.hp <= 0 && loser.state !== 'ko' && !game.koPending) knockOut(loser, winner);
  }
}

export function step(game, in1, in2, dt) {
  game.time += dt;
  updateParticles(game.particles, dt, VIEW_W, reducedMotion);
  // Health bars drain toward the real value.
  for (let i = 0; i < 2; i++) {
    const hp = game.fighters[i].hp;
    if (game.displayHp[i] > hp) game.displayHp[i] = Math.max(hp, game.displayHp[i] - dt * 55);
    else game.displayHp[i] = hp;
  }
  if (game.shake > 0) game.shake = Math.max(0, game.shake - dt * 40);
  if (game.phase === 'intro') {
    game.introT += dt;
    if (game.introT > 1.6) {
      game.phase = 'fight';
      setStatus(`Round ${game.round}. Fight!`);
    }
    return;
  }
  if (game.phase === 'fight') {
    stepFight(game, in1, in2, dt);
    return;
  }
  if (game.phase === 'roundEnd') {
    game.roundEndT += dt;
    for (const f of game.fighters) stepPhysics(f, dt);
    if (game.roundEndT > 2.6) {
      const winner = game.fighters[0].wins > game.fighters[1].wins ? game.fighters[0] : game.fighters[1];
      const loser = winner === game.fighters[0] ? game.fighters[1] : game.fighters[0];
      if (winner.wins >= 2) endMatch(winner, loser);
      else {
        game.round += 1;
        startRound();
      }
    }
  }
}

function aiInputs(game) {
  const t = game.time;
  return [
    aiStep(game.brains[0], game.fighters[0], game.fighters[1], t, 0.6),
    aiStep(game.brains[1], game.fighters[1], game.fighters[0], t, 0.6),
  ];
}

function pointIn(b, x, y) {
  return x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
}

function handleClick() {
  const at = input.mouse.clickedAt;
  if (!at) return;
  input.mouse.clickedAt = null;
  unlockAudio(audio);
  if (game.phase === 'title') {
    if (pointIn(BUTTONS.title.start, at.x, at.y)) {
      sfx(audio, 'click');
      game.attract = false;
      startMatch();
      startMusic(audio);
    } else if (pointIn(BUTTONS.title.demo, at.x, at.y)) {
      sfx(audio, 'click');
      game.attract = true;
      startMatch();
      startMusic(audio);
    } else if (pointIn(BUTTONS.title.sound, at.x, at.y)) {
      setMuted(audio, !audio.muted);
    }
  } else if (game.phase === 'matchEnd') {
    if (pointIn(BUTTONS.winner.rematch, at.x, at.y)) {
      sfx(audio, 'click');
      startMatch();
    } else if (pointIn(BUTTONS.winner.sound, at.x, at.y)) {
      setMuted(audio, !audio.muted);
    }
  }
}

canvas.addEventListener('mousemove', (e) => {
  const rect = canvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) * (canvas.width / rect.width);
  const y = (e.clientY - rect.top) * (canvas.height / rect.height);
  let hover = null;
  const sets = game.phase === 'title' ? BUTTONS.title : game.phase === 'matchEnd' ? BUTTONS.winner : {};
  for (const [name, b] of Object.entries(sets)) {
    if (pointIn(b, x, y)) hover = name;
  }
  game.hover = hover;
});

window.addEventListener('keydown', (e) => {
  unlockAudio(audio);
  if (e.code === 'Enter' && game.phase === 'title') {
    game.attract = false;
    startMatch();
    startMusic(audio);
  } else if (e.code === 'KeyR' && game.phase === 'matchEnd') {
    startMatch();
  } else if (e.code === 'KeyM') {
    setMuted(audio, !audio.muted);
  } else if (e.code === 'Escape' && (game.phase === 'fight' || game.phase === 'intro' || game.phase === 'roundEnd')) {
    game.phase = 'title';
    game.attract = false;
    setStatus('Ember Clash. Click START or press Enter to fight.');
  }
  // A human taking over player one ends the demo.
  if (game.attract && ['KeyA', 'KeyD', 'KeyW', 'KeyF', 'KeyG', 'KeyH'].includes(e.code)) {
    game.attract = false;
  }
});

// ---- boot ----
setStatus('Ember Clash. Click START or press Enter to fight.');
if (params.get('attract') === '1') {
  game.attract = true;
  startMatch();
  startMusic(audio);
}
if (params.get('shot')) {
  startMatch();
  stageShot(game, step, params.get('shot'));
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  handleClick();
  if (!game.frozen) {
    const polled = pollInput(input);
    let in1 = polled.p1;
    let in2 = polled.p2;
    if (game.attract && (game.phase === 'fight' || game.phase === 'intro')) {
      [in1, in2] = aiInputs(game);
    }
    // Fixed-step engine: accumulate real time in 60 Hz steps.
    frame.acc = (frame.acc || 0) + dt;
    let guard = 0;
    while (frame.acc >= FRAME && guard < 5) {
      step(game, in1, in2, FRAME);
      frame.acc -= FRAME;
      guard += 1;
    }
    ageBuffers(input);
  }
  ctx.save();
  if (game.shake > 0.2) {
    ctx.translate((Math.random() - 0.5) * game.shake, (Math.random() - 0.5) * game.shake);
  }
  draw(ctx, game);
  ctx.restore();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Exposed for screenshot tooling and debugging: the live match state.
window.__ember = game;
