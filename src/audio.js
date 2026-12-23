export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.enabled = false;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    this.enabled = true;
  }

  playTone(freqStart, freqEnd, duration, type = 'sawtooth', gainPeak = 0.12) {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  playNoise(duration, gainPeak = 0.15, filterFreq = 800) {
    if (!this.enabled || !this.ctx) return;
    const bufferSize = this.ctx.sampleRate * duration;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;

    const gain = this.ctx.createGain();
    const now = this.ctx.currentTime;
    gain.gain.setValueAtTime(gainPeak, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    noise.start(now);
    noise.stop(now + duration);
  }

  slash() {
    this.playNoise(0.14, 0.14, 2200);
    this.playTone(320, 90, 0.12, 'triangle', 0.08);
  }

  hit() {
    this.playNoise(0.18, 0.22, 600);
    this.playTone(140, 45, 0.16, 'square', 0.12);
  }

  fireBreath() {
    this.playNoise(0.55, 0.18, 520);
    this.playTone(120, 60, 0.5, 'sawtooth', 0.06);
  }

  groundSlam() {
    this.playNoise(0.45, 0.28, 280);
    this.playTone(95, 28, 0.45, 'sawtooth', 0.18);
  }

  roar() {
    this.playTone(160, 58, 0.8, 'sawtooth', 0.16);
    this.playNoise(0.75, 0.12, 400);
  }

  victory() {
    this.playTone(261.6, 261.6, 0.35, 'triangle', 0.12);
    setTimeout(() => this.playTone(329.6, 329.6, 0.35, 'triangle', 0.12), 180);
    setTimeout(() => this.playTone(392.0, 523.2, 0.7, 'triangle', 0.14), 360);
  }
}
