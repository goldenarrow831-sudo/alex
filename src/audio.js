// Fully synthesized soundtrack + sound effects (Web Audio, no asset files).
const MODES = {
  minor: { scale: [0, 2, 3, 5, 7, 8, 10], prog: [0, 5, 3, 4] },
  dorian: { scale: [0, 2, 3, 5, 7, 9, 10], prog: [0, 3, 5, 4] },
  phrygian: { scale: [0, 1, 3, 5, 7, 8, 10], prog: [0, 1, 5, 3] },
  lydian: { scale: [0, 2, 4, 6, 7, 9, 11], prog: [0, 1, 4, 3] },
  mixo: { scale: [0, 2, 4, 5, 7, 9, 10], prog: [0, 4, 1, 5] },
};

const midiFreq = (m) => 440 * Math.pow(2, (m - 69) / 12);

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.musicBus = null;
    this.sfxBus = null;
    this.noiseBuf = null;
    this.vol = { music: 0.65, sfx: 0.8 };
    this.mood = null;
    this.timer = null;
    this.step = 0;
    this.nextTime = 0;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return this.ctx;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      this.ctx = new AC();
    } catch (err) {
      return null;
    }
    const c = this.ctx;
    this.master = c.createGain();
    this.master.gain.value = 0.9;
    this.master.connect(c.destination);
    this.musicBus = c.createGain();
    this.musicBus.gain.value = this.vol.music * 0.5;
    this.musicBus.connect(this.master);
    this.sfxBus = c.createGain();
    this.sfxBus.gain.value = this.vol.sfx * 0.85;
    this.sfxBus.connect(this.master);

    const len = Math.floor(c.sampleRate * 1.2);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this.noiseBuf = buf;
    if (c.state === 'suspended') c.resume().catch(() => {});
    return c;
  }

  unlock() {
    this.ensure();
  }

  setVolumes(music, sfx) {
    this.vol.music = music;
    this.vol.sfx = sfx;
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (this.musicBus) this.musicBus.gain.setTargetAtTime(music * 0.5, t, 0.04);
    if (this.sfxBus) this.sfxBus.gain.setTargetAtTime(sfx * 0.85, t, 0.04);
  }

  tone(o) {
    const c = this.ctx;
    if (!c) return;
    const {
      type = 'sine',
      f0 = 440,
      f1 = f0,
      d = 0.2,
      g = 0.15,
      at = 0.005,
      bus = 'sfx',
      detune = 0,
      lp = 0,
      when = 0,
    } = o;
    const t0 = c.currentTime + when;
    const osc = c.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, f0), t0);
    if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + d);
    osc.detune.value = detune;
    const gain = c.createGain();
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(g, t0 + Math.min(at, d * 0.5));
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
    let node = osc;
    if (lp) {
      const f = c.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = lp;
      node.connect(f);
      node = f;
    }
    node.connect(gain);
    gain.connect(bus === 'music' ? this.musicBus : this.sfxBus);
    osc.start(t0);
    osc.stop(t0 + d + 0.06);
  }

  noise(o) {
    const c = this.ctx;
    if (!c || !this.noiseBuf) return;
    const {
      d = 0.2,
      g = 0.15,
      f0 = 1400,
      f1 = 400,
      q = 1,
      type = 'bandpass',
      bus = 'sfx',
      when = 0,
      at = 0.004,
    } = o;
    const t0 = c.currentTime + when;
    const src = c.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;
    const flt = c.createBiquadFilter();
    flt.type = type;
    flt.Q.value = q;
    flt.frequency.setValueAtTime(Math.max(40, f0), t0);
    flt.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t0 + d);
    const gain = c.createGain();
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(g, t0 + at);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
    src.connect(flt);
    flt.connect(gain);
    gain.connect(bus === 'music' ? this.musicBus : this.sfxBus);
    src.start(t0);
    src.stop(t0 + d + 0.06);
  }

  sfx(name) {
    if (!this.ensure()) return;
    switch (name) {
      case 'jump':
        this.tone({ type: 'triangle', f0: 320, f1: 640, d: 0.17, g: 0.14 });
        this.noise({ d: 0.07, g: 0.025, f0: 900, f1: 2600 });
        break;
      case 'doubleJump':
        this.tone({ type: 'triangle', f0: 520, f1: 1000, d: 0.19, g: 0.12 });
        this.tone({ type: 'sine', f0: 790, f1: 1320, d: 0.15, g: 0.06, when: 0.02 });
        break;
      case 'land':
        this.noise({ d: 0.1, g: 0.09, f0: 620, f1: 110, type: 'lowpass' });
        break;
      case 'dash':
        this.noise({ d: 0.22, g: 0.12, f0: 2800, f1: 480, q: 1.4 });
        this.tone({ type: 'sawtooth', f0: 430, f1: 110, d: 0.2, g: 0.05, lp: 900 });
        break;
      case 'collect':
        this.tone({ type: 'sine', f0: 880, d: 0.11, g: 0.11 });
        this.tone({ type: 'sine', f0: 1320, d: 0.15, g: 0.085, when: 0.045 });
        break;
      case 'combo':
        this.tone({ type: 'sine', f0: 1175, d: 0.1, g: 0.1 });
        this.tone({ type: 'sine', f0: 1568, d: 0.16, g: 0.08, when: 0.05 });
        break;
      case 'heart':
        [523, 659, 784, 1047].forEach((f, i) =>
          this.tone({ type: 'sine', f0: f, d: 0.28, g: 0.1, when: i * 0.06 })
        );
        break;
      case 'hurt':
        this.tone({ type: 'sawtooth', f0: 300, f1: 85, d: 0.34, g: 0.15, lp: 800 });
        this.noise({ d: 0.2, g: 0.07, f0: 1300, f1: 180 });
        break;
      case 'defeat':
        this.noise({ d: 0.26, g: 0.11, f0: 1700, f1: 170 });
        this.tone({ type: 'square', f0: 230, f1: 68, d: 0.24, g: 0.07, lp: 700 });
        break;
      case 'checkpoint':
        [523, 659, 784, 1047].forEach((f, i) =>
          this.tone({ type: 'triangle', f0: f, d: 0.45, g: 0.1, when: i * 0.07 })
        );
        break;
      case 'goal':
        [523, 659, 784, 1047, 1319, 1568].forEach((f, i) =>
          this.tone({ type: 'triangle', f0: f, d: 0.6, g: 0.11, when: i * 0.08 })
        );
        this.noise({ d: 0.6, g: 0.05, f0: 5000, f1: 900, when: 0.1 });
        break;
      case 'gameover':
        [392, 330, 262, 196].forEach((f, i) =>
          this.tone({ type: 'triangle', f0: f, d: 0.7, g: 0.13, when: i * 0.18, lp: 1200 })
        );
        break;
      case 'fire':
        this.tone({ type: 'square', f0: 280, f1: 130, d: 0.19, g: 0.055, lp: 750 });
        break;
      case 'unlock':
        this.tone({ type: 'triangle', f0: 392, f1: 784, d: 0.3, g: 0.11 });
        this.tone({ type: 'sine', f0: 784, d: 0.4, g: 0.08, when: 0.12 });
        break;
      case 'ui':
        this.tone({ type: 'triangle', f0: 640, f1: 880, d: 0.09, g: 0.09 });
        break;
      case 'uiBack':
        this.tone({ type: 'triangle', f0: 540, f1: 340, d: 0.1, g: 0.08 });
        break;
      default:
        break;
    }
  }

  startMusic(mood) {
    if (!this.ensure()) return;
    this.stopMusic();
    this.mood = mood;
    this.step = 0;
    this.nextTime = this.ctx.currentTime + 0.15;
    this.timer = setInterval(() => this.schedule(), 60);
    this.schedule();
  }

  stopMusic() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.mood = null;
  }

  schedule() {
    const c = this.ctx;
    if (!c || !this.mood) return;
    const stepDur = 60 / this.mood.tempo / 4;
    if (this.nextTime < c.currentTime) this.nextTime = c.currentTime + 0.08;
    let guard = 0;
    while (this.nextTime < c.currentTime + 0.3 && guard++ < 40) {
      this.playStep(this.step, this.nextTime - c.currentTime, stepDur);
      this.step += 1;
      this.nextTime += stepDur;
    }
  }

  playStep(step, when, stepDur) {
    const m = this.mood;
    const mode = MODES[m.mode] || MODES.minor;
    const bar = Math.floor(step / 16);
    const s16 = step % 16;
    const prog = mode.prog;
    const chordDeg = prog[bar % prog.length];
    const n = mode.scale.length;
    const semi = (deg) => {
      const oct = Math.floor(deg / n);
      return mode.scale[((deg % n) + n) % n] + 12 * oct;
    };
    const chord = [0, 2, 4].map((k) => m.root + semi(chordDeg + k));
    const bassNote = m.root - 12 + semi(chordDeg);

    // Warm pad at the start of each bar
    if (s16 === 0) {
      const padLen = stepDur * 16 * 1.15;
      chord.forEach((note, i) => {
        const f = midiFreq(note + 12);
        this.tone({ type: 'triangle', f0: f, d: padLen, g: 0.032, at: 0.5, lp: 1100, bus: 'music', when, detune: -6 });
        this.tone({ type: 'triangle', f0: f, d: padLen, g: 0.03, at: 0.5, lp: 1100, bus: 'music', when, detune: 7 });
        if (i === 0) this.tone({ type: 'sine', f0: f * 2, d: padLen, g: 0.014, at: 0.6, bus: 'music', when });
      });
    }

    // Bass groove
    if (s16 === 0 || s16 === 6 || s16 === 8 || s16 === 14) {
      const f = midiFreq(bassNote);
      this.tone({ type: 'sine', f0: f, d: 0.32, g: 0.19, at: 0.02, bus: 'music', when });
      this.tone({ type: 'sawtooth', f0: f, d: 0.22, g: 0.035, at: 0.02, lp: 420, bus: 'music', when });
    }

    // Plucked arpeggio
    const arpSteps = [0, 2, 3, 5, 6, 8, 10, 11, 13, 14];
    const idx = arpSteps.indexOf(s16);
    if (idx >= 0) {
      const note = chord[(idx + bar) % chord.length] + 12 + (idx % 3 === 2 ? 12 : 0);
      const f = midiFreq(note);
      this.tone({ type: 'triangle', f0: f, d: 0.2, g: 0.042, at: 0.006, bus: 'music', when });
      this.tone({ type: 'sine', f0: f * 2, d: 0.12, g: 0.015, at: 0.006, bus: 'music', when });
    }

    // Soft percussion
    if (m.perc !== false) {
      if (s16 % 4 === 2) {
        this.noise({ d: 0.05, g: 0.016, f0: 7200, f1: 4200, q: 0.9, bus: 'music', when });
      }
      if (s16 === 0 || s16 === 10) {
        this.tone({ type: 'sine', f0: 128, f1: 46, d: 0.2, g: 0.15, at: 0.008, bus: 'music', when });
      }
      if (s16 === 8) {
        this.noise({ d: 0.09, g: 0.03, f0: 2400, f1: 900, q: 0.7, bus: 'music', when });
      }
    }
  }
}
