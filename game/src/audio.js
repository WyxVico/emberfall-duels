// audio.js — synthesized WebAudio sounds and a gentle lantern-lit music loop.
// No audio files: every note is an oscillator, so the game stays fully offline.

let ctx = null;
let muted = false;
let musicTimer = null;
let musicStep = 0;

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, { type = "sine", dur = 0.18, gain = 0.12, delay = 0, slide = 0 } = {}) {
  const ac = ensureContext();
  if (!ac || muted) return;
  const t = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.exponentialRampToValueAtTime(gain, t + 0.015);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

function noiseBurst({ dur = 0.12, gain = 0.1, delay = 0, freq = 900 } = {}) {
  const ac = ensureContext();
  if (!ac || muted) return;
  const t = ac.currentTime + delay;
  const buffer = ac.createBuffer(1, ac.sampleRate * dur, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = freq;
  const amp = ac.createGain();
  amp.gain.value = gain;
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t);
}

export const sfx = {
  click() { tone(660, { type: "triangle", dur: 0.07, gain: 0.06 }); },
  draw() { noiseBurst({ dur: 0.14, gain: 0.05, freq: 1600 }); tone(880, { type: "triangle", dur: 0.09, gain: 0.04, delay: 0.03 }); },
  play() { tone(392, { type: "triangle", dur: 0.16, gain: 0.1 }); tone(587, { type: "triangle", dur: 0.2, gain: 0.1, delay: 0.07 }); noiseBurst({ dur: 0.1, gain: 0.06, freq: 700 }); },
  spell() { tone(523, { dur: 0.3, gain: 0.09, slide: 520 }); tone(1046, { dur: 0.34, gain: 0.06, delay: 0.09, slide: 300 }); },
  attack() { noiseBurst({ dur: 0.16, gain: 0.12, freq: 500 }); tone(180, { type: "sawtooth", dur: 0.16, gain: 0.06, slide: -90 }); },
  hit() { tone(140, { type: "square", dur: 0.14, gain: 0.08, slide: -60 }); noiseBurst({ dur: 0.1, gain: 0.09, freq: 350 }); },
  heal() { [523, 659, 784].forEach((f, i) => tone(f, { type: "triangle", dur: 0.28, gain: 0.07, delay: i * 0.09 })); },
  freeze() { tone(1568, { dur: 0.3, gain: 0.06, slide: -700 }); noiseBurst({ dur: 0.2, gain: 0.04, freq: 3200 }); },
  death() { tone(330, { type: "sawtooth", dur: 0.4, gain: 0.07, slide: -220 }); },
  turn() { tone(440, { type: "triangle", dur: 0.14, gain: 0.07 }); tone(659, { type: "triangle", dur: 0.2, gain: 0.07, delay: 0.1 }); },
  error() { tone(196, { type: "square", dur: 0.16, gain: 0.06 }); },
  win() { [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => tone(f, { type: "triangle", dur: 0.42, gain: 0.11, delay: i * 0.14 })); },
  lose() { [392, 349, 311, 262].forEach((f, i) => tone(f, { type: "triangle", dur: 0.5, gain: 0.1, delay: i * 0.22 })); },
};

// A slow pentatonic pluck loop, quiet enough to think over.
const SCALE = [261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3];
const MELODY = [0, 2, 4, 3, 2, 1, 2, 0, 4, 5, 4, 2, 3, 2, 1, 0];

export function startMusic() {
  if (musicTimer || muted) return;
  ensureContext();
  musicTimer = setInterval(() => {
    if (muted) return;
    const note = SCALE[MELODY[musicStep % MELODY.length]];
    tone(note, { type: "triangle", dur: 0.9, gain: 0.028 });
    if (musicStep % 4 === 0) tone(note / 2, { type: "sine", dur: 1.6, gain: 0.035 });
    musicStep++;
  }, 620);
}

export function setMuted(value) {
  muted = value;
  if (muted && musicTimer) { clearInterval(musicTimer); musicTimer = null; }
  if (!muted) startMusic();
  return muted;
}

export function isMuted() { return muted; }
