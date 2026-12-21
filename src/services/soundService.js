// soundService.js
// -----------------------------------------------------------------------------
// Tiny sound effects (and phone vibration) for the daily bonus games, made
// with the browser's Web Audio API: no sound files to download.
// Presenters call these from event handlers; nothing here touches the model.
// Every function quietly does nothing where audio or vibration isn't available.
// -----------------------------------------------------------------------------
let context = null;

function audio() {
  if (context) return context;
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return null;
  context = new AudioContextClass();
  return context;
}

// One short tone: frequency in Hz, length in ms, starting "delayMs" from now.
function tone(frequency, lengthMs, wave, volume, delayMs) {
  const ctx = audio();
  if (!ctx) return;
  if (ctx.state === "suspended") ctx.resume();
  const start = ctx.currentTime + (delayMs || 0) / 1000;
  const end = start + lengthMs / 1000;
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = wave;
  oscillator.frequency.setValueAtTime(frequency, start);
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, end); // fade out, no click
  oscillator.connect(gain).connect(ctx.destination);
  oscillator.start(start);
  oscillator.stop(end);
}
// A short burst of noise (a crunch or a scratch).
function noise(lengthMs, volume) {
  const ctx = audio();
  if (!ctx) return;
  const samples = Math.floor((ctx.sampleRate * lengthMs) / 1000);
  const buffer = ctx.createBuffer(1, samples, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < samples; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / samples);
  const source = ctx.createBufferSource();
  const gain = ctx.createGain();
  gain.gain.value = volume;
  source.buffer = buffer;
  source.connect(gain).connect(ctx.destination);
  source.start();
}
function buzz(pattern) {
  if (navigator.vibrate) navigator.vibrate(pattern);
}

export function playTick() {
  tone(1700, 25, "square", 0.025);
  buzz(5);
}
// The pizza cutter slicing through the crust.
export function playSlice() {
  noise(160, 0.12);
  tone(180, 60, "triangle", 0.04);
  buzz(8);
}
// The pizza server lifting the prize slice out: a quick rising pop.
export function playLiftSlice() {
  tone(330, 90, "triangle", 0.06);
  tone(495, 110, "triangle", 0.05, 70);
  buzz(12);
}
export function playCrunch() {
  noise(90, 0.25);
  buzz(15);
}
export function playScratch() {
  noise(35, 0.05);
}
export function playWin() {
  tone(660, 110, "square", 0.04);
  tone(880, 110, "square", 0.04, 110);
  tone(1320, 220, "square", 0.04, 220);
  buzz([20, 40, 20]);
}
export function playLose() {
  tone(220, 200, "sawtooth", 0.05);
  tone(147, 320, "sawtooth", 0.05, 160);
  buzz(140);
}
export function playBlank() {
  tone(440, 160, "triangle", 0.04);
}

// One hop of the card lottery: a short click that gets lower as it slows down.
export function playLotteryHop(progress) {
  tone(1500 - 700 * progress, 30, "square", 0.03);
  buzz(4);
}
// The lottery stops: a rubber stamp hits the card.
export function playStamp() {
  noise(70, 0.18);
  tone(110, 140, "sine", 0.25);
  buzz(30);
}
