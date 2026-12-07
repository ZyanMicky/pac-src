// All sound is synthesized with WebAudio — no audio files, no network.
// A slow minor-key music-box arpeggio plus short UI sound effects.
const NOTE_FREQ = {
  A3: 220.0, C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23,
  G4: 392.0, A4: 440.0, B4: 493.88, C5: 523.25, D5: 587.33,
  E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.0,
};

// A wandering A-minor music-box line; each bar is one chord's arpeggio.
const MELODY = [
  ['A4', 'C5', 'E5', 'A5'], ['F4', 'A4', 'C5', 'F5'],
  ['D4', 'F4', 'A4', 'D5'], ['E4', 'G4', 'B4', 'E5'],
  ['A4', 'C5', 'E5', 'A5'], ['F4', 'A4', 'C5', 'E5'],
  ['G4', 'B4', 'D5', 'G5'], ['E4', 'G4', 'B4', 'E5'],
];
const BAR_SECONDS = 2.4;

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.musicTimer = null;
    this.barIndex = 0;
    this.noteIndex = 0;
  }

  // Called from the first user gesture; browsers block audio before that.
  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return true;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
    this.startMusic();
    return true;
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.5;
  }

  startMusic() {
    if (this.musicTimer !== null || !this.ctx) return;
    const stepMs = (BAR_SECONDS * 1000) / 4;
    this.musicTimer = window.setInterval(() => {
      if (this.muted || this.ctx.state !== 'running') return;
      const bar = MELODY[this.barIndex % MELODY.length];
      const note = bar[this.noteIndex % bar.length];
      this.pluck(NOTE_FREQ[note], 0.055, BAR_SECONDS / 4 + 0.35);
      this.noteIndex += 1;
      if (this.noteIndex % 4 === 0) this.barIndex += 1;
    }, stepMs);
  }

  // A soft plucked string: triangle wave with a fast decay envelope.
  pluck(freq, volume, decaySeconds) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + decaySeconds);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + decaySeconds + 0.05);
  }

  // A short filtered noise burst, used for footsteps and page rustles.
  noiseBurst(volume, durationSeconds, filterFreq) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * durationSeconds));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = this.ctx.createGain();
    gain.gain.value = volume;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(t0);
  }

  click() { this.pluck(NOTE_FREQ.E5, 0.08, 0.09); }
  pickup() {
    this.pluck(NOTE_FREQ.C5, 0.1, 0.14);
    window.setTimeout(() => this.pluck(NOTE_FREQ.G5, 0.09, 0.2), 70);
  }
  unlock() {
    this.pluck(NOTE_FREQ.A4, 0.1, 0.16);
    window.setTimeout(() => this.pluck(NOTE_FREQ.E5, 0.1, 0.24), 90);
    window.setTimeout(() => this.pluck(NOTE_FREQ.A5, 0.09, 0.3), 180);
  }
  error() { this.pluck(NOTE_FREQ.F4, 0.12, 0.28); }
  step() { this.noiseBurst(0.05, 0.07, 700); }
  page() { this.noiseBurst(0.09, 0.18, 2400); }
  win() {
    const notes = ['C5', 'E5', 'G5', 'C5', 'E5', 'G5', 'A5'];
    notes.forEach((n, i) => {
      window.setTimeout(() => this.pluck(NOTE_FREQ[n], 0.11, 0.5), i * 110);
    });
  }
  lose() {
    const notes = ['A4', 'F4', 'D4', 'A3'];
    notes.forEach((n, i) => {
      window.setTimeout(() => this.pluck(NOTE_FREQ[n], 0.11, 0.55), i * 160);
    });
  }
}
