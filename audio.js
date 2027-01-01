// Procedural Web Audio sound engine for Porter II 1-ton diesel truck
class PorterAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.engineOsc = null;
    this.engineGain = null;
    this.running = false;
    this.lastBeep = 0;
  }

  ensureContext() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  startEngine() {
    const ctx = this.ensureContext();
    if (!ctx || this.running) return;
    this.engineOsc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    this.engineGain = ctx.createGain();
    this.engineOsc.type = 'sawtooth';
    this.engineOsc.frequency.value = 46;
    filter.type = 'lowpass';
    filter.frequency.value = 180;
    this.engineGain.gain.value = 0.035;
    this.engineOsc.connect(filter);
    filter.connect(this.engineGain);
    this.engineGain.connect(ctx.destination);
    this.engineOsc.start();
    this.running = true;
  }

  stopEngine() {
    if (this.engineOsc) {
      try { this.engineOsc.stop(); } catch (_) {}
      this.engineOsc.disconnect();
      this.engineOsc = null;
    }
    if (this.engineGain) {
      this.engineGain.disconnect();
      this.engineGain = null;
    }
    this.running = false;
  }

  updateEngine(rpm, stalled) {
    if (this.muted || stalled) {
      if (this.engineGain && this.ctx) {
        this.engineGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
      }
      return;
    }
    if (!this.running) this.startEngine();
    if (!this.engineOsc || !this.ctx) return;
    const freq = 38 + (rpm / 4500) * 115;
    const vol = 0.025 + Math.min(0.05, (rpm / 4500) * 0.04);
    this.engineOsc.frequency.setTargetAtTime(freq, this.ctx.currentTime, 0.04);
    this.engineGain.gain.setTargetAtTime(vol, this.ctx.currentTime, 0.05);
  }

  playTone(freq, duration, type = 'sine', volume = 0.08) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0008, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  }

  shiftClick() { this.playTone(220, 0.05, 'triangle', 0.09); }
  blinkerTick(on) { this.playTone(on ? 780 : 620, 0.025, 'square', 0.025); }
  horn() {
    this.playTone(340, 0.25, 'sawtooth', 0.07);
    this.playTone(425, 0.25, 'sawtooth', 0.06);
  }
  stall() {
    this.playTone(95, 0.18, 'sawtooth', 0.09);
    setTimeout(() => this.playTone(55, 0.25, 'sawtooth', 0.08), 110);
  }
  ignite() {
    this.playTone(130, 0.12, 'sawtooth', 0.07);
    setTimeout(() => this.playTone(190, 0.14, 'triangle', 0.06), 110);
  }
  crash() {
    this.playTone(80, 0.35, 'sawtooth', 0.14);
    this.playTone(140, 0.22, 'square', 0.1);
  }
  clear() {
    this.playTone(523, 0.14, 'triangle', 0.09);
    setTimeout(() => this.playTone(659, 0.14, 'triangle', 0.09), 120);
    setTimeout(() => this.playTone(784, 0.28, 'triangle', 0.1), 240);
  }
  parkingBeep(distMeters, nowMs) {
    if (this.muted || distMeters > 2.6) return;
    const interval = distMeters < 0.65 ? 110 : distMeters < 1.3 ? 240 : 450;
    if (nowMs - this.lastBeep > interval) {
      this.lastBeep = nowMs;
      this.playTone(distMeters < 0.65 ? 1350 : 980, 0.06, 'sine', 0.055);
    }
  }
  toggleMute() {
    this.muted = !this.muted;
    if (this.muted) this.stopEngine();
    return this.muted;
  }
}

window.PorterAudio = PorterAudio;
