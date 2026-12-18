// Synthesised sound: every effect is built from oscillators and a noise buffer at play time, so the
// game ships no audio files and needs no network. The context is created on the first real gesture
// (browsers require one) and a mute toggle silences it without discarding it.

const MUTE_KEY = 'emberspire.muted';

export class Audio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    try {
      this.muted = window.localStorage.getItem(MUTE_KEY) === '1';
    } catch {
      this.muted = false;
    }
  }

  /** Call from a click or key handler: makes the context and the master gain. */
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const Ctor = window.AudioContext ?? window.webkitAudioContext;
    if (!Ctor) return;
    this.ctx = new Ctor();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.55;
    this.master.connect(this.ctx.destination);
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.55;
    try {
      window.localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
    } catch {
      /* storage off: the choice lasts this visit */
    }
  }

  toggle() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  get ready() {
    return Boolean(this.ctx) && !this.muted;
  }

  /** A tone with an exponential decay; `type` is an oscillator shape. */
  tone(freq, { type = 'sine', dur = 0.18, gain = 0.3, slide = 0, delay = 0 } = {}) {
    if (!this.ready) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), now + dur);
    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(gain, now + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(env);
    env.connect(this.master);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  /** A filtered noise burst; used for hits, shuffles and card play. */
  noise({ dur = 0.16, gain = 0.28, cutoff = 1200, delay = 0 } = {}) {
    if (!this.ready) return;
    const now = this.ctx.currentTime + delay;
    const length = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = cutoff;
    filter.Q.value = 0.9;
    const env = this.ctx.createGain();
    env.gain.setValueAtTime(gain, now);
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(filter);
    filter.connect(env);
    env.connect(this.master);
    src.start(now);
  }

  play(name) {
    if (!this.ready) return;
    switch (name) {
      case 'click':
        this.tone(520, { type: 'triangle', dur: 0.06, gain: 0.18 });
        break;
      case 'play':
        this.noise({ dur: 0.12, gain: 0.2, cutoff: 2400 });
        this.tone(660, { type: 'triangle', dur: 0.16, gain: 0.22, slide: 380 });
        break;
      case 'attack':
        this.noise({ dur: 0.14, gain: 0.3, cutoff: 900 });
        this.tone(180, { type: 'sawtooth', dur: 0.16, gain: 0.2, slide: -90 });
        break;
      case 'hit':
        this.noise({ dur: 0.18, gain: 0.34, cutoff: 700 });
        this.tone(120, { type: 'square', dur: 0.12, gain: 0.16, slide: -50 });
        break;
      case 'block':
        this.tone(880, { type: 'square', dur: 0.14, gain: 0.18, slide: 220 });
        this.tone(1320, { type: 'sine', dur: 0.1, gain: 0.1, delay: 0.02 });
        break;
      case 'heal':
        this.tone(523, { type: 'sine', dur: 0.22, gain: 0.2 });
        this.tone(784, { type: 'sine', dur: 0.26, gain: 0.16, delay: 0.07 });
        break;
      case 'energy':
        this.tone(1046, { type: 'triangle', dur: 0.12, gain: 0.16, slide: 200 });
        break;
      case 'draw':
        this.noise({ dur: 0.1, gain: 0.14, cutoff: 3200 });
        break;
      case 'turn':
        this.tone(220, { type: 'sine', dur: 0.3, gain: 0.16, slide: -90 });
        break;
      case 'summon':
        this.tone(140, { type: 'sawtooth', dur: 0.4, gain: 0.14, slide: 60 });
        this.noise({ dur: 0.3, gain: 0.12, cutoff: 400 });
        break;
      case 'phase':
        this.tone(90, { type: 'sawtooth', dur: 0.5, gain: 0.24, slide: 40 });
        this.tone(180, { type: 'square', dur: 0.4, gain: 0.14, delay: 0.05 });
        break;
      case 'win':
        [523, 659, 784, 1046].forEach((freq, i) => this.tone(freq, { type: 'triangle', dur: 0.4, gain: 0.2, delay: i * 0.11 }));
        break;
      case 'lose':
        [392, 330, 262, 196].forEach((freq, i) => this.tone(freq, { type: 'sine', dur: 0.5, gain: 0.2, delay: i * 0.13 }));
        break;
      default:
        break;
    }
  }
}

export const audio = new Audio();
