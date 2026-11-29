// Synthesised sound for Ember Clash: every effect is built from oscillators and
// filtered noise in the Web Audio API. No audio files, no network.

export function makeAudio() {
  return {
    ctx: null,
    master: null,
    musicGain: null,
    muted: false,
    musicTimer: null,
    musicStep: 0,
    ready: false,
  };
}

function ensure(a) {
  if (a.ctx) return true;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    a.ctx = new Ctx();
    a.master = a.ctx.createGain();
    a.master.gain.value = 0.5;
    a.master.connect(a.ctx.destination);
    a.musicGain = a.ctx.createGain();
    a.musicGain.gain.value = 0.12;
    a.musicGain.connect(a.master);
    a.ready = true;
    return true;
  } catch {
    return false;
  }
}

/** Call from the first user gesture; browsers need one before sound may play. */
export function unlockAudio(a) {
  if (!ensure(a)) return;
  if (a.ctx.state === 'suspended') void a.ctx.resume();
}

function tone(a, { freq, freqEnd, dur, type = 'sine', vol = 0.3, when = 0 }) {
  if (!a.ready || a.muted) return;
  const t0 = a.ctx.currentTime + when;
  const osc = a.ctx.createOscillator();
  const gain = a.ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (freqEnd) osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain);
  gain.connect(a.master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(a, { dur, vol = 0.3, freq = 1200, when = 0 }) {
  if (!a.ready || a.muted) return;
  const t0 = a.ctx.currentTime + when;
  const len = Math.max(1, Math.floor(a.ctx.sampleRate * dur));
  const buffer = a.ctx.createBuffer(1, len, a.ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = a.ctx.createBufferSource();
  src.buffer = buffer;
  const filter = a.ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const gain = a.ctx.createGain();
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(a.master);
  src.start(t0);
}

export function sfx(a, name) {
  if (!ensure(a)) return;
  switch (name) {
    case 'light':
      noise(a, { dur: 0.08, vol: 0.35, freq: 2400 });
      tone(a, { freq: 220, freqEnd: 90, dur: 0.09, type: 'triangle', vol: 0.25 });
      break;
    case 'heavy':
      noise(a, { dur: 0.14, vol: 0.5, freq: 900 });
      tone(a, { freq: 140, freqEnd: 55, dur: 0.18, type: 'triangle', vol: 0.45 });
      break;
    case 'special':
      tone(a, { freq: 180, freqEnd: 900, dur: 0.3, type: 'sawtooth', vol: 0.16 });
      noise(a, { dur: 0.3, vol: 0.3, freq: 3000 });
      tone(a, { freq: 90, freqEnd: 40, dur: 0.35, type: 'triangle', vol: 0.5 });
      break;
    case 'block':
      tone(a, { freq: 1180, freqEnd: 900, dur: 0.07, type: 'square', vol: 0.12 });
      noise(a, { dur: 0.05, vol: 0.2, freq: 5200 });
      break;
    case 'jump':
      tone(a, { freq: 280, freqEnd: 520, dur: 0.12, type: 'sine', vol: 0.12 });
      break;
    case 'ko':
      tone(a, { freq: 70, freqEnd: 30, dur: 0.7, type: 'sine', vol: 0.7 });
      noise(a, { dur: 0.5, vol: 0.5, freq: 300 });
      break;
    case 'bell':
      tone(a, { freq: 880, dur: 0.5, type: 'sine', vol: 0.3 });
      tone(a, { freq: 1320, dur: 0.4, type: 'sine', vol: 0.15, when: 0.02 });
      break;
    case 'click':
      tone(a, { freq: 660, dur: 0.06, type: 'square', vol: 0.1 });
      break;
    case 'win':
      [523, 659, 784, 1047].forEach((f, i) => tone(a, { freq: f, dur: 0.22, type: 'triangle', vol: 0.2, when: i * 0.11 }));
      break;
    default:
      break;
  }
}

// A slow forge-drone loop: a low root note with a pentatonic pluck pattern.
const BASS = [55, 55, 65.41, 49];
const PLUCKS = [220, 261.63, 329.63, 392, 329.63, 261.63, 293.66, 220];

export function startMusic(a) {
  if (!ensure(a) || a.musicTimer) return;
  a.musicTimer = window.setInterval(() => {
    if (a.muted || !a.ready) return;
    const step = a.musicStep;
    const bar = Math.floor(step / 8) % BASS.length;
    if (step % 8 === 0) {
      const t0 = a.ctx.currentTime;
      const osc = a.ctx.createOscillator();
      const gain = a.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = BASS[bar];
      gain.gain.setValueAtTime(0.5, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 1.9);
      osc.connect(gain);
      gain.connect(a.musicGain);
      osc.start(t0);
      osc.stop(t0 + 2);
    }
    if (step % 2 === 0) {
      tone(a, { freq: PLUCKS[step % PLUCKS.length], dur: 0.5, type: 'triangle', vol: 0.08 });
    }
    a.musicStep += 1;
  }, 240);
}

export function stopMusic(a) {
  if (a.musicTimer) {
    window.clearInterval(a.musicTimer);
    a.musicTimer = null;
  }
}

export function setMuted(a, muted) {
  a.muted = muted;
  if (a.master) a.master.gain.value = muted ? 0 : 0.5;
}
