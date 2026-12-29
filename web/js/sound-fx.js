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

  playTricksterAlert() {
    // Playful Zelda/Luigi's Mansion discovery cue
    this._tone(392.0, 0, 0.12, "triangle", 0.12);
    this._tone(466.16, 0.11, 0.12, "triangle", 0.12);
    this._tone(587.33, 0.22, 0.24, "triangle", 0.14);
  }

  playBubbleToss() {
    this._tone(320, 0, 0.14, "sine", 0.1, 680);
  }

  playBubbleBounce() {
    this._tone(523.25, 0, 0.14, "sine", 0.13, 1174.66);
    this._tone(783.99, 0.08, 0.16, "triangle", 0.13, 1318.5);
  }

  playFriendVictory() {
    const seq = [
      [523.25, 0.0, 0.11],
      [659.25, 0.1, 0.11],
      [783.99, 0.2, 0.11],
      [1046.5, 0.3, 0.16],
      [880.0, 0.46, 0.11],
      [1046.5, 0.58, 0.42],
    ];
    for (const [f, off, dur] of seq) {
      this._tone(f, off, dur, "triangle", 0.15);
    }
  }

  playZeldaChestFanfare() {
    // Classic Zelda treasure-chest reveal fanfare (G5 - A5 - B5 - C#6!)
    const seq = [
      [783.99, 0.0, 0.14],
      [880.0, 0.14, 0.14],
      [987.77, 0.28, 0.14],
      [1108.73, 0.44, 0.48],
    ];
    for (const [f, off, dur] of seq) {
      this._tone(f, off, dur, "triangle", 0.16);
      this._tone(f * 0.5, off, dur, "sine", 0.08);
    }
  }

  playKorokJingle() {
    // Sparkling playful Korok "Ya-ha-ha!" xylophone chime
    const notes = [880, 1174.66, 1318.51, 1567.98, 1760];
    notes.forEach((f, i) => this._tone(f, i * 0.065, 0.16, "sine", 0.13));
  }

  playZeldaCookingJingle() {
    // Playful rhythmic Hyrule cooking pot bounce + delicious chime!
    const bounce = [
      [440, 0.0, 0.09],
      [523.25, 0.12, 0.09],
      [587.33, 0.24, 0.09],
      [659.25, 0.36, 0.09],
      [783.99, 0.5, 0.14],
      [1046.5, 0.65, 0.36],
    ];
    for (const [f, off, dur] of bounce) {
      this._tone(f, off, dur, "triangle", 0.15);
    }
  }

  playShrineActivate() {
    // Mystical Sheikah ancient cyan-to-gold harmonic chord
    const notes = [329.63, 493.88, 659.25, 987.77, 1318.51];
    notes.forEach((f, i) => this._tone(f, i * 0.09, 0.42, "sine", 0.13));
  }

  playParagliderOpen() {
    this._tone(360, 0, 0.18, "sine", 0.1, 640);
  }

  playHorseGallop() {
    this._tone(165, 0, 0.045, "triangle", 0.06, 110);
    this._tone(130, 0.08, 0.045, "triangle", 0.05, 95);
  }

  playHorseMount() {
    this._tone(392, 0, 0.1, "triangle", 0.12, 523.25);
    this._tone(587.33, 0.09, 0.18, "triangle", 0.13);
  }
}

export const sfx = new SoundFX();
