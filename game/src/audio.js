// Harbour Lights FC — synthesised sound, no audio files.
// One job: every noise the game makes, built from oscillators and filtered
// noise in WebAudio. Mute is a single flag the main loop reads.
let audioCtx = null;
let master = null;
let muted = false;

function ensure() {
  if (audioCtx) {
    if (audioCtx.state === 'suspended') void audioCtx.resume();
    return true;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  audioCtx = new AC();
  master = audioCtx.createGain();
  master.gain.value = 0.5;
  master.connect(audioCtx.destination);
  return true;
}

function thump() {
  if (!ensure() || muted) return;
  const t = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(150, t);
  osc.frequency.exponentialRampToValueAtTime(45, t + 0.12);
  gain.gain.setValueAtTime(0.9, t);
  gain.gain.exponentialRampToValueAtTime(0.01, t + 0.16);
  osc.connect(gain);
  gain.connect(master);
  osc.start(t);
  osc.stop(t + 0.18);
}

function whistleBlast(long) {
  if (!ensure() || muted) return;
  const t0 = audioCtx.currentTime;
  const blows = long ? [0, 0.28, 0.56] : [0];
  for (const offset of blows) {
    const t = t0 + offset;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(2350, t);
    osc.frequency.setValueAtTime(2650, t + 0.06);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.12, t + 0.02);
    gain.gain.setValueAtTime(0.12, t + 0.16);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t);
    osc.stop(t + 0.24);
  }
}

function crowdNoise(cheer) {
  if (!ensure() || muted) return;
  const t = audioCtx.currentTime;
  const length = Math.floor(audioCtx.sampleRate * 1.6);
  const buffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const src = audioCtx.createBufferSource();
  src.buffer = buffer;
  const filter = audioCtx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = cheer ? 900 : 320;
  filter.Q.value = 0.8;
  const gain = audioCtx.createGain();
  gain.gain.setValueAtTime(cheer ? 0.7 : 0.35, t);
  gain.gain.exponentialRampToValueAtTime(0.01, t + 1.6);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  src.start(t);
  // A cheer lifts: a rising whistle of voices over the roar.
  if (cheer) {
    const osc = audioCtx.createOscillator();
    const og = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, t);
    osc.frequency.exponentialRampToValueAtTime(880, t + 0.7);
    og.gain.setValueAtTime(0.0001, t);
    og.gain.exponentialRampToValueAtTime(0.12, t + 0.15);
    og.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
    osc.connect(og);
    og.connect(master);
    osc.start(t);
    osc.stop(t + 1.25);
  }
}

export function playEvent(name) {
  if (name === 'kick') thump();
  else if (name === 'whistle') whistleBlast(true);
  else if (name === 'cheer' || name === 'goal') crowdNoise(true);
  else if (name === 'groan') crowdNoise(false);
  else if (name === 'save') thump();
  else if (name === 'tackle') thump();
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

export function unlockAudio() {
  ensure();
}
