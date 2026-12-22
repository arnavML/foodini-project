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
// Noise through a band-pass filter: "freq" picks the colour (low = thud,
// mid = crunch, high = scratch or paper). Fades out like tone().
function filteredNoise(lengthMs, volume, freq, q, delayMs) {
  const ctx = audio();
  if (!ctx) return;
  if (ctx.state === "suspended") ctx.resume();
  const samples = Math.max(1, Math.floor((ctx.sampleRate * lengthMs) / 1000));
  const buffer = ctx.createBuffer(1, samples, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < samples; i++) data[i] = Math.random() * 2 - 1;
  const start = ctx.currentTime + (delayMs || 0) / 1000;
  const source = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  filter.type = "bandpass";
  filter.frequency.value = freq;
  filter.Q.value = q;
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + lengthMs / 1000);
  source.buffer = buffer;
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start(start);
}
// A tone that slides from one pitch to another (a thump drops in pitch).
function sweep(fromHz, toHz, lengthMs, wave, volume, delayMs) {
  const ctx = audio();
  if (!ctx) return;
  if (ctx.state === "suspended") ctx.resume();
  const start = ctx.currentTime + (delayMs || 0) / 1000;
  const end = start + lengthMs / 1000;
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = wave;
  oscillator.frequency.setValueAtTime(fromHz, start);
  oscillator.frequency.exponentialRampToValueAtTime(toHz, end);
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, end);
  oscillator.connect(gain).connect(ctx.destination);
  oscillator.start(start);
  oscillator.stop(end);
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
// One stroke on the scratch card's foil: a dry, papery scrape. "speed"
// (0 to 1) makes a fast scratch louder and brighter.
export function playScratch(speed = 0.5) {
  filteredNoise(55, 0.05 + 0.1 * speed, 2600 + 2400 * speed, 1.4);
  filteredNoise(30, 0.03, 6500, 2, 20); // the foil's metallic edge
}
// The last of the foil falls away: a soft whoosh and a little shimmer.
export function playFoilReveal() {
  filteredNoise(260, 0.06, 4500, 0.6);
  tone(1568, 140, "sine", 0.025, 60);
  tone(2093, 140, "sine", 0.022, 130);
  tone(2637, 220, "sine", 0.02, 200);
}
// A tap on the fortune cookie: a knock on the cookie and a dry crunch.
// "stage" (0 to 1) is how cracked it is already: later taps crunch harder.
export function playCookieTap(stage = 0) {
  sweep(150, 60, 90, "sine", 0.22 + 0.1 * stage); // the knock
  filteredNoise(70, 0.18 + 0.2 * stage, 1100 + 500 * stage, 1.1); // the crunch
  // a few tiny crackles right after
  filteredNoise(14, 0.08, 3200, 3, 25 + Math.random() * 15);
  filteredNoise(12, 0.06, 2600, 3, 55 + Math.random() * 25);
  buzz(12 + Math.round(12 * stage));
}
// The cookie breaks in two: a big crunch, crumbs, and the paper slip.
export function playCookieBreak() {
  sweep(170, 45, 220, "sine", 0.35);
  filteredNoise(240, 0.4, 900, 0.7);
  for (let i = 0; i < 7; i++) filteredNoise(16, 0.1, 2000 + Math.random() * 2500, 3, 40 + i * 32 + Math.random() * 20);
  filteredNoise(320, 0.04, 5200, 0.8, 330); // the slip sliding out
  buzz([25, 30, 60]);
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

// The mystery tile shakes: something inside knocks, louder every time ...
export function playMysteryShake() {
  for (let i = 0; i < 6; i++) {
    sweep(170 + i * 22, 80, 70, "sine", 0.1 + i * 0.025, i * 100);
    filteredNoise(25, 0.05 + i * 0.012, 1800, 1.5, i * 100);
  }
  buzz([8, 90, 10, 90, 14, 90, 20]);
}
// ... and pops out.
export function playMysteryPop() {
  sweep(220, 1100, 130, "triangle", 0.16);
  filteredNoise(180, 0.16, 2400, 0.7);
  tone(1320, 120, "square", 0.03, 120);
  buzz(35);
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
