// Tiny WebAudio sound effects for Sunmeadow Terraces: no audio files,
// just short synthesized blips for tools, coins and the day bell.

let audioCtx = null;

function ensureContext() {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audioCtx = new AC();
  }
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

export function playTone(freq, seconds = 0.09, type = 'sine', gain = 0.05) {
  const ctx = ensureContext();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  amp.gain.setValueAtTime(gain, ctx.currentTime);
  amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + seconds);
  osc.connect(amp);
  amp.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + seconds);
}

export function playToolSound(toolId) {
  const notes = { hoe: 180, seeds: 520, can: 380, scythe: 660, feed: 300, spray: 440, basket: 560 };
  playTone(notes[toolId] || 400, 0.08, 'triangle');
}

export function playCoinSound() {
  playTone(880, 0.07, 'square', 0.03);
  setTimeout(() => playTone(1320, 0.1, 'square', 0.03), 60);
}

export function playDayBell() {
  playTone(523, 0.22, 'sine', 0.06);
  setTimeout(() => playTone(784, 0.3, 'sine', 0.05), 140);
}

export function playErrorBuzz() {
  playTone(140, 0.14, 'sawtooth', 0.04);
}
