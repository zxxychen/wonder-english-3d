/**
 * Procedural Nintendo-Style Web Audio Sound Effects Synthesizer (100% offline, zero audio files)
 */

class SoundFX {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  _ensure() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
    return this.ctx;
  }

  _tone(freq, startOffset, duration, type = "triangle", gainPeak = 0.14, freqEnd = null) {
    const ctx = this._ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (freqEnd !== null) {
      osc.frequency.exponentialRampToValueAtTime(freqEnd, t0 + duration);
    }
    gain.gain.setValueAtTime(0.001, t0);
    gain.gain.linearRampToValueAtTime(gainPeak, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  playJump() {
    this._tone(280, 0, 0.16, "sine", 0.12, 620);
  }

  playCoin() {
    // Classic bright Mario coin B5 -> E6
    this._tone(987.77, 0, 0.08, "square", 0.08);
    this._tone(1318.51, 0.075, 0.24, "square", 0.08);
  }

  playBlockBump() {
    this._tone(523.25, 0, 0.08, "triangle", 0.14);
    this._tone(659.25, 0.07, 0.08, "triangle", 0.14);
    this._tone(783.99, 0.14, 0.18, "triangle", 0.15);
  }

  playStarFanfare() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => this._tone(f, i * 0.075, 0.22, "triangle", 0.14));
  }

  playDemoChime() {
    // Soft Zelda harp-like cue for Peer NPC Demo Theater
    this._tone(440, 0, 0.2, "sine", 0.1);
    this._tone(554.37, 0.1, 0.2, "sine", 0.1);
    this._tone(659.25, 0.2, 0.35, "sine", 0.11);
  }

  playShadowSuccess(stars = 3) {
    const seq = stars >= 3 ? [523.25, 659.25, 783.99, 1046.5, 1318.5] : [523.25, 659.25, 783.99];
    seq.forEach((f, i) => this._tone(f, i * 0.07, 0.24, "triangle", 0.13));
  }

  playStep() {
    this._tone(140, 0, 0.04, "sine", 0.035, 90);
  }
}

export const sfx = new SoundFX();
