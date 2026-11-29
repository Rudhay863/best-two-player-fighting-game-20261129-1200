// Screenshot scenes behind ?shot=cover|special|winner.
// Each one plays the real fight engine forward from a fresh match, steered by the
// autopilot, and freezes the frame at the moment the scene wants — so every
// screenshot is a real render of the game's own code, never a posed mock-up.

import { makeBrain, aiStep } from './ai.js';
import { startAttack } from './moves.js';

const STEP = 1 / 60;

/** Run one fixed engine step with both fighters on autopilot. */
function aiFrame(game, step, brain1, brain2, skill1, skill2, time) {
  const in1 = aiStep(brain1, game.fighters[0], game.fighters[1], time, skill1);
  const in2 = aiStep(brain2, game.fighters[1], game.fighters[0], time, skill2);
  step(game, in1, in2, STEP);
}

/** Put the match straight into the fight phase, skipping the intro banner. */
function openFight(game) {
  game.phase = 'fight';
  game.timer = 60;
}

function stageCover(game, step) {
  openFight(game);
  const b1 = makeBrain(777);
  const b2 = makeBrain(4242);
  for (let frame = 0; frame < 300; frame++) {
    aiFrame(game, step, b1, b2, 0.6, 0.6, frame * STEP);
    if (game.phase !== 'fight') break;
  }
  // Freeze on a frame where neither fighter is white-flashing from a hit,
  // so both read in their true colours.
  for (const f of game.fighters) f.hitFlash = 0;
}

function stageSpecial(game, step) {
  openFight(game);
  const [f1, f2] = game.fighters;
  f1.meter = 100;
  f1.x = 560;
  f2.x = 660;
  f1.facing = 1;
  f2.facing = -1;
  startAttack(f1, 'special');
  // Vela stands her ground, unguarded, so the slam lands clean: the shot
  // wants the hit sparks and the shockwave ring, not a blocked chip.
  const idle = { held: {}, buffer: [] };
  for (let frame = 0; frame < 60; frame++) {
    f2.x = 660; // hold Vela in range so the slam connects on camera
    f2.vx = 0;
    step(game, idle, idle, STEP);
    if (f1.attackHasHit || game.particles.sparks.length > 0) break;
  }
  // Hold the hit frame: freeze with the sparks still in the air.
  game.hitStop = 0.12;
}

function stageWinner(game, step) {
  // Kira already holds round one; round two is staged with Vela on 1 HP.
  game.fighters[0].wins = 1;
  game.round = 2;
  openFight(game);
  game.fighters[1].hp = 1;
  game.displayHp[1] = 1;
  const b1 = makeBrain(777);
  const b2 = makeBrain(4242);
  for (let frame = 0; frame < 60 * 45; frame++) {
    aiFrame(game, step, b1, b2, 0.9, 0.2, frame * STEP);
    if (game.phase === 'matchEnd') break;
    // If the round ended some other way, re-stage round two.
    if (game.phase === 'roundEnd' && game.fighters[1].hp > 0) {
      game.fighters[1].hp = 1;
      game.displayHp[1] = 1;
    }
  }
}

/**
 * Stage the named scene on a fresh game and freeze it for the screenshot.
 * Unknown names stage the cover.
 */
export function stageShot(game, step, name) {
  if (name === 'special') stageSpecial(game, step);
  else if (name === 'winner') stageWinner(game, step);
  else stageCover(game, step);
  game.frozen = true;
}
