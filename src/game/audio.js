// Procedural Web Audio Synthesizer — Korean Ink Action SFX & Pentatonic Stings

const COOLDOWNS = {
  swing: 0.05,
  heavy: 0.08,
  hit: 0.045,
  crit: 0.06,
  kill: 0.06,
  dash: 0.09,
  spin: 0.12,
  parry: 0.08,
  block: 0.07,
  ink: 0.08,
  orb: 0.045,
  hurt: 0.12,
  slam: 0.1,
  talisman: 0.08,
};

// Korean Pyongjo / Gyemyeonjo pentatonic frequencies (D4, E4, G4, A4, B4, D5, E5, A5)
const PENTA = [293.66, 329.63, 392.0, 440.0, 493.88, 587.33, 659.25, 880.0];

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.noiseBuf = null;
    this.enabled = true;
    this.volume = 0.75;
    this.lastPlayed = {};
    this.masterGain = null;
  }

  unlock() {
    if (!this.enabled) return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;
      this.masterGain.connect(this.ctx.destination);
      this._buildNoiseBuffer();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setConfig({ sound, volume }) {
    if (typeof sound === 'boolean') this.enabled = sound;
    if (typeof volume === 'number') this.volume = volume;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.enabled ? this.volume : 0, this.ctx.currentTime, 0.03);
    }
  }

  _buildNoiseBuffer() {
    const sr = this.ctx.sampleRate;
    const len = sr * 1.2;
    const buf = this.ctx.createBuffer(1, len, sr);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuf = buf;
  }

  _canPlay(name) {
    if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return false;
    const now = this.ctx.currentTime;
    const cd = COOLDOWNS[name] || 0;
    if (cd > 0 && this.lastPlayed[name] && now - this.lastPlayed[name] < cd) return false;
    this.lastPlayed[name] = now;
    return true;
  }

  play(name, opts = {}) {
    if (!this._canPlay(name)) return;
    const t = this.ctx.currentTime;
    const pitch = opts.pitch || 1;
    const vol = (opts.vol ?? 1);

    switch (name) {
      case 'swing':
        this._whoosh(t, 950 * pitch, 260 * pitch, 0.13, 0.24 * vol);
        this._tone(t, 'triangle', 320 * pitch, 140 * pitch, 0.08, 0.09 * vol);
        break;

      case 'heavy':
        this._whoosh(t, 680 * pitch, 140 * pitch, 0.22, 0.34 * vol);
        this._tone(t, 'sawtooth', 190 * pitch, 62, 0.18, 0.16 * vol);
        break;

      case 'spin':
        this._whoosh(t, 1200, 240, 0.3, 0.32 * vol);
        this._whoosh(t + 0.08, 1500, 320, 0.25, 0.24 * vol);
        this._tone(t, 'triangle', 260, 520, 0.22, 0.12 * vol);
        break;

      case 'dash':
        this._whoosh(t, 1800, 320, 0.16, 0.26 * vol);
        this._tone(t, 'sine', 520, 180, 0.12, 0.1 * vol);
        break;

      case 'hit':
        this._tone(t, 'triangle', 210 * pitch, 58, 0.09, 0.28 * vol);
        this._whoosh(t, 1400, 300, 0.06, 0.18 * vol);
        break;

      case 'crit':
        this._tone(t, 'sawtooth', 540, 120, 0.14, 0.22 * vol);
        this._tone(t, 'sine', 1174.66, 880, 0.18, 0.18 * vol);
        this._whoosh(t, 2200, 420, 0.11, 0.24 * vol);
        break;

      case 'kill':
        this._tone(t, 'triangle', 150, 42, 0.2, 0.26 * vol);
        this._whoosh(t, 760, 140, 0.18, 0.2 * vol);
        break;

      case 'parry':
        // Crisp steel hwando clang + resonant harmonic
        this._tone(t, 'square', 1320, 1180, 0.09, 0.16 * vol);
        this._tone(t, 'sine', 2637, 2200, 0.28, 0.22 * vol);
        this._tone(t, 'triangle', 1760, 1480, 0.34, 0.18 * vol);
        this._whoosh(t, 3200, 900, 0.09, 0.22 * vol);
        break;

      case 'stagger':
        // Deep temple gong + crack
        this._tone(t, 'sine', 146.83, 110, 0.65, 0.32 * vol);
        this._tone(t, 'triangle', 440, 293.66, 0.45, 0.22 * vol);
        this._whoosh(t, 900, 120, 0.28, 0.25 * vol);
        break;

      case 'block':
        this._tone(t, 'square', 380, 220, 0.08, 0.18 * vol);
        this._tone(t, 'triangle', 740, 520, 0.11, 0.14 * vol);
        break;

      case 'ink':
        this._tone(t, 'sine', 140, 38, 0.26, 0.34 * vol);
        this._whoosh(t, 820, 120, 0.24, 0.28 * vol);
        break;

      case 'slam':
        this._tone(t, 'sine', 110, 32, 0.38, 0.4 * vol);
        this._whoosh(t, 420, 75, 0.32, 0.3 * vol);
        break;

      case 'talisman':
        this._tone(t, 'sine', 780, 420, 0.16, 0.12 * vol);
        this._whoosh(t, 1600, 600, 0.1, 0.08 * vol);
        break;

      case 'orb': {
        const freq = PENTA[Math.floor(Math.random() * 5) + 2];
        this._tone(t, 'sine', freq, freq * 1.12, 0.11, 0.12 * vol);
        break;
      }

      case 'hurt':
        this._tone(t, 'sawtooth', 165, 55, 0.22, 0.3 * vol);
        this._whoosh(t, 600, 140, 0.16, 0.24 * vol);
        break;

      case 'wave':
        // Korean buk (drum) + pentatonic chime
        this._tone(t, 'sine', 120, 44, 0.45, 0.36 * vol);
        this._tone(t + 0.06, 'triangle', 293.66, 293.66, 0.5, 0.14 * vol);
        this._tone(t + 0.18, 'triangle', 440, 440, 0.55, 0.14 * vol);
        break;

      case 'boss':
        this._tone(t, 'sawtooth', 92, 42, 0.85, 0.32 * vol);
        this._tone(t, 'sine', 73.42, 55, 1.0, 0.38 * vol);
        this._whoosh(t, 520, 90, 0.7, 0.25 * vol);
        break;

      case 'levelup':
        [293.66, 392.0, 440.0, 587.33].forEach((f, idx) => {
          this._tone(t + idx * 0.075, 'triangle', f, f * 1.01, 0.45, 0.16 * vol);
        });
        break;

      case 'select':
        this._tone(t, 'triangle', 587.33, 659.25, 0.09, 0.14 * vol);
        break;

      case 'death':
        [440, 329.63, 293.66, 146.83].forEach((f, idx) => {
          this._tone(t + idx * 0.13, 'sawtooth', f, f * 0.85, 0.5, 0.15 * vol);
        });
        break;
    }
  }

  _tone(start, type, f0, f1, dur, gainPeak) {
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, f0), start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), start + dur);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(gainPeak, start + Math.min(0.012, dur * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(start);
    osc.stop(start + dur + 0.02);
  }

  _whoosh(start, f0, f1, dur, gainPeak) {
    if (!this.noiseBuf) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 1.6;
    filter.frequency.setValueAtTime(f0, start);
    filter.frequency.exponentialRampToValueAtTime(Math.max(60, f1), start + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(gainPeak, start + Math.min(0.015, dur * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    src.start(start);
    src.stop(start + dur + 0.02);
  }
}
