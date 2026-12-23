// soundService.js
// -----------------------------------------------------------------------------
// Short sound effects (and phone vibration) for the bonus games, made with the
// browser's Web Audio API, so there are no sound files to download.
// Every effect is made of two building blocks: a tone (a beep) and a noise (a
// hiss, for scratching and cracking). Presenters call the play... functions.
// They do nothing when the player turned the sound off.
// -----------------------------------------------------------------------------
// Sound on or off is remembered in this browser (localStorage), not in the account.
const SOUND_KEY = "foodiniSound";
let audio = null; // the browser's sound output, made at the first sound

export function isSoundOn() {
  return window.localStorage.getItem(SOUND_KEY) !== "off";
}
export function setSoundOn(on) {
  window.localStorage.setItem(SOUND_KEY, on ? "on" : "off");
}

// Plays a sound source: it starts after delayMs, then fades out in lengthMs.
// output = the source itself, or the filter it goes through.
function playSource(source, output, lengthMs, volume, delayMs) {
  const start = audio.currentTime + delayMs / 1000; // (Web Audio counts in seconds)
  const end = start + lengthMs / 1000;
  const loudness = audio.createGain();
  loudness.gain.setValueAtTime(volume, start);
  loudness.gain.exponentialRampToValueAtTime(0.0001, end);
  output.connect(loudness).connect(audio.destination);
  source.start(start);
  source.stop(end);
}
// Is sound on and possible? The first time, this also opens the sound output.
function audioReady() {
  if (!isSoundOn() || !window.AudioContext) return false;
  if (!audio) audio = new AudioContext();
  audio.resume(); // browsers pause it until the player has clicked something
  return true;
}
// A beep. shape: "sine" (soft), "triangle", "square" or "sawtooth" (sharp).
function tone(pitchHz, lengthMs, shape, volume, delayMs = 0) {
  if (!audioReady()) return;
  const beep = audio.createOscillator();
  beep.type = shape;
  beep.frequency.value = pitchHz;
  playSource(beep, beep, lengthMs, volume, delayMs);
}
// A hiss: random numbers played as sound. The filter keeps the part around
// pitchHz (low = a thud, high = paper or foil).
function noise(pitchHz, lengthMs, volume, delayMs = 0) {
  if (!audioReady()) return;
  const buffer = audio.createBuffer(1, (audio.sampleRate * lengthMs) / 1000, audio.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  const hiss = audio.createBufferSource();
  hiss.buffer = buffer;
  const filter = audio.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = pitchHz;
  hiss.connect(filter);
  playSource(hiss, filter, lengthMs, volume, delayMs);
}
// Vibrates the phone. pattern = milliseconds, or a list: buzz, pause, buzz...
function buzz(pattern) {
  if (isSoundOn() && navigator.vibrate) navigator.vibrate(pattern);
}

// (The numbers below were chosen by ear: pitch in Hz, length in ms, volume 0 to 1,
// and for a second sound how many ms later it starts.)
// ----- The pizza wheel -----
export function playTick() {
  // a peg slips past the server
  tone(1700, 25, "square", 0.025);
  buzz(5);
}
export function playSlice() {
  // the cutter goes through the crust
  noise(2500, 160, 0.2);
  tone(180, 60, "triangle", 0.04);
  buzz(8);
}
export function playLiftSlice() {
  // two notes going up
  tone(330, 90, "triangle", 0.06);
  tone(495, 110, "triangle", 0.05, 70);
  buzz(12);
}
// ----- The scratch card -----
export function playScratch() {
  noise(3800, 55, 0.1);
}
export function playFoilReveal() {
  // the last foil slides off, with a small sparkle
  noise(4500, 260, 0.06);
  tone(1568, 140, "sine", 0.025, 60);
  tone(2093, 140, "sine", 0.022, 130);
}
// ----- The fortune cookie -----
export function playCookieTap() {
  tone(100, 90, "sine", 0.25); // the knock
  noise(1300, 70, 0.28); // the crunch
  buzz(15);
}
export function playCookieBreak() {
  tone(80, 220, "sine", 0.35); // the blow
  noise(900, 240, 0.4); // the big crack
  noise(3000, 60, 0.12, 120); // crumbs
  noise(3500, 60, 0.1, 220);
  buzz([25, 30, 60]);
}
// ----- The card lottery -----
export function playLotteryHop() {
  tone(1200, 30, "square", 0.03);
  buzz(4);
}
export function playStamp() {
  // the stamp hits the card
  noise(800, 70, 0.3);
  tone(110, 140, "sine", 0.25);
  buzz(30);
}
// ----- The result: mood is "help", "hurt" or "blank" -----
export function playResult(mood) {
  if (mood === "help") {
    tone(660, 110, "square", 0.04);
    tone(880, 110, "square", 0.04, 110);
    tone(1320, 220, "square", 0.04, 220);
    buzz([20, 40, 20]);
  }
  if (mood === "hurt") {
    tone(220, 200, "sawtooth", 0.05);
    tone(147, 320, "sawtooth", 0.05, 160);
    buzz(140);
  }
  if (mood === "blank") tone(440, 160, "triangle", 0.04);
}
