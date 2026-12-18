// Ported from user's FocusFlow PRO SoundSynthesizer (Web Audio API — zero external audio files)

class FocusSoundSynthesizer {
  constructor() {
    this.ctx = null;
  }

  init() {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext) {
        this.ctx = new AudioContext();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  playTone(style = 'bell', volumePercent = 80, isMuted = false) {
    if (isMuted || volumePercent <= 0) return;
    this.init();
    if (!this.ctx) return;

    const gainValue = (volumePercent / 100) * 0.4;
    const now = this.ctx.currentTime;

    switch (style) {
      case 'chime':
        this._playCrystalChime(now, gainValue);
        break;
      case 'marimba':
        this._playMarimba(now, gainValue);
        break;
      case 'gong':
        this._playDeepGong(now, gainValue);
        break;
      case 'beep':
        this._playDualBeep(now, gainValue);
        break;
      case 'bell':
      default:
        this._playZenBell(now, gainValue);
        break;
    }
  }

  playTick(volumePercent = 80, isMuted = false) {
    if (isMuted || volumePercent <= 0) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1200, now);
    osc.frequency.exponentialRampToValueAtTime(300, now + 0.015);

    const tickVol = (volumePercent / 100) * 0.05;
    gain.gain.setValueAtTime(tickVol, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.015);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.02);
  }

  _playZenBell(now, baseGain) {
    const harmonics = [523.25, 1046.5, 1567.98, 2093.0];
    harmonics.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const dur = 2.5 - idx * 0.4;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      const hGain = (baseGain / (idx + 1)) * 0.8;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(hGain, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.1);
    });
  }

  _playCrystalChime(now, baseGain) {
    const notes = [1046.5, 1318.51, 1567.98, 2093.0];
    notes.forEach((freq, idx) => {
      const start = now + idx * 0.12;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(baseGain * 0.6, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.2);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(start);
      osc.stop(start + 1.3);
    });
  }

  _playMarimba(now, baseGain) {
    const freqs = [440, 554.37, 659.25];
    freqs.forEach((f, i) => {
      const t = now + i * 0.08;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(baseGain * 0.8, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.5);
    });
  }

  _playDeepGong(now, baseGain) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(146.83, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 2.5);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(baseGain, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 3.0);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 3.1);
  }

  _playDualBeep(now, baseGain) {
    [0, 0.16].forEach((delay) => {
      const t = now + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(880, t);
      gain.gain.setValueAtTime(baseGain * 0.3, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.1);
    });
  }
}

export const soundSynth = new FocusSoundSynthesizer();
