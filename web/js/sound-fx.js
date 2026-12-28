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

  playMonsterAppear() {
    // Playful bouncy Mario/Kirby mini-boss entrance
    this._tone(220, 0, 0.14, "sawtooth", 0.08, 165);
    this._tone(185, 0.14, 0.14, "sawtooth", 0.08, 260);
    this._tone(310, 0.28, 0.24, "triangle", 0.13, 196);
  }

  playMagicCast() {
    // Sparkling star-beam launch whoosh
    this._tone(520, 0, 0.18, "sine", 0.13, 1280);
    this._tone(780, 0.06, 0.16, "triangle", 0.11, 1560);
  }

  playMonsterHit() {
    // Funny squishy cartoon boing + bright star ping
    this._tone(420, 0, 0.12, "square", 0.09, 180);
    this._tone(660, 0.09, 0.12, "triangle", 0.14, 990);
    this._tone(1174.66, 0.16, 0.2, "sine", 0.12);
  }

  playBossVictory() {
    // Triumphant Nintendo level-clear fanfare!
    const seq = [
      [523.25, 0.0, 0.11],
      [659.25, 0.1, 0.11],
      [783.99, 0.2, 0.11],
      [1046.5, 0.3, 0.18],
      [880.0, 0.48, 0.12],
      [1046.5, 0.6, 0.42],
    ];
    for (const [f, off, dur] of seq) {
      this._tone(f, off, dur, "triangle", 0.16);
    }
  }
}

export const sfx = new SoundFX();
