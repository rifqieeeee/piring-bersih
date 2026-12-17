/** Efek suara disintesis dengan Web Audio API, tanpa berkas audio. */
export class AudioSystem {
  constructor(enabled) {
    this.enabled = enabled;
    this.context = null;
    this.water = null;
    this.waterWanted = false;
    this.lastScrub = 0;
    this.lastBubble = 0;
  }

  /** Harus dipanggil dari interaksi pengguna (aturan autoplay browser). */
  unlock() {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return;
    if (!this.context) {
      this.context = new Context();
      this.master = this.context.createGain();
      this.master.gain.value = this.enabled ? 1 : 0;
      this.master.connect(this.context.destination);
      const length = this.context.sampleRate;
      this.noiseBuffer = this.context.createBuffer(1, length, length);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
      if (this.waterWanted) this.setWater(true);
    }
    if (this.context.state !== 'running' && !document.hidden) this.context.resume();
  }

  setEnabled(enabled) {
    this.enabled = enabled;
    if (this.context) this.master.gain.setTargetAtTime(enabled ? 1 : 0, this.context.currentTime, 0.02);
  }

  suspend() {
    this.context?.suspend();
  }

  resume() {
    this.context?.resume();
  }

  #tone(frequency, duration, { type = 'sine', volume = 0.18, delay = 0, to } = {}) {
    if (!this.context || !this.enabled) return;
    const start = this.context.currentTime + delay;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    if (to) oscillator.frequency.exponentialRampToValueAtTime(to, start + duration);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain).connect(this.master);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.02);
  }

  #noise(duration, frequency, volume) {
    if (!this.context || !this.enabled) return;
    const start = this.context.currentTime;
    const source = this.context.createBufferSource();
    source.buffer = this.noiseBuffer;
    const filter = this.context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = frequency;
    filter.Q.value = 1.1;
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    source.connect(filter).connect(gain).connect(this.master);
    source.start(start, Math.random() * 0.5, duration + 0.05);
  }

  click() {
    this.#tone(520, 0.1, { to: 760, volume: 0.15 });
  }

  scrub() {
    const now = performance.now();
    if (now - this.lastScrub < 110) return;
    this.lastScrub = now;
    this.#noise(0.13, 1600 + Math.random() * 1400, 0.16);
  }

  bubble() {
    const now = performance.now();
    if (now - this.lastBubble < 160) return;
    this.lastBubble = now;
    const base = 380 + Math.random() * 420;
    this.#tone(base, 0.09, { to: base * 2.1, volume: 0.09 });
  }

  soap() {
    this.#noise(0.3, 700, 0.18);
    for (let i = 0; i < 5; i++) this.#tone(360 + i * 90, 0.1, { delay: 0.18 + i * 0.08, to: 800 + i * 120, volume: 0.1 });
  }

  chime() {
    this.#tone(784, 0.18, { type: 'triangle', volume: 0.14 });
    this.#tone(1175, 0.26, { type: 'triangle', volume: 0.12, delay: 0.09 });
  }

  success() {
    [523, 659, 784, 1047].forEach((f, i) => this.#tone(f, 0.3, { type: 'triangle', volume: 0.17, delay: i * 0.09 }));
  }

  level() {
    [523, 523, 659, 784, 659, 784, 1047].forEach((f, i) =>
      this.#tone(f, i === 6 ? 0.7 : 0.2, { type: 'triangle', volume: 0.18, delay: i * 0.14 }));
  }

  setWater(on) {
    this.waterWanted = on;
    if (!this.context) return;
    const now = this.context.currentTime;
    if (on && !this.water) {
      const source = this.context.createBufferSource();
      source.buffer = this.noiseBuffer;
      source.loop = true;
      const filter = this.context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 2200;
      const gain = this.context.createGain();
      gain.gain.value = 0.0001;
      gain.gain.setTargetAtTime(0.11, now, 0.08);
      source.connect(filter).connect(gain).connect(this.master);
      source.start();
      this.water = { source, gain };
    } else if (!on && this.water) {
      this.water.gain.gain.setTargetAtTime(0.0001, now, 0.06);
      this.water.source.stop(now + 0.35);
      this.water = null;
    }
  }
}
