class SoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;

  private getCtx(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(freq: number, duration: number, type: OscillatorType = 'sine', volume = 0.12, slideTo?: number) {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    }
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  playClawMove() {
    this.tone(180, 0.18, 'triangle', 0.06, 240);
  }

  playClawGrab() {
    this.tone(320, 0.08, 'square', 0.08, 160);
    setTimeout(() => this.tone(480, 0.1, 'triangle', 0.08, 600), 70);
  }

  playCapsuleOpen(rarity: 3 | 4 | 5) {
    if (rarity === 5) {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
        setTimeout(() => this.tone(f, 0.35, 'triangle', 0.14), idx * 90);
      });
    } else if (rarity === 4) {
      [440, 554.37, 659.25].forEach((f, idx) => {
        setTimeout(() => this.tone(f, 0.25, 'triangle', 0.11), idx * 75);
      });
    } else {
      this.tone(440, 0.15, 'sine', 0.09, 620);
    }
  }

  playSlash(comboStep = 1) {
    const base = 260 + comboStep * 70;
    this.tone(base, 0.11, 'sawtooth', 0.07, 90);
  }

  playImpactFrame() {
    this.tone(120, 0.28, 'sawtooth', 0.18, 35);
    this.tone(880, 0.18, 'square', 0.09, 160);
  }

  playUltimate() {
    this.tone(95, 0.45, 'sawtooth', 0.2, 40);
    setTimeout(() => this.tone(523, 0.35, 'triangle', 0.14, 1046), 80);
  }

  playHit() {
    this.tone(160, 0.07, 'square', 0.06, 70);
  }

  playCoin() {
    this.tone(987, 0.08, 'sine', 0.07);
    setTimeout(() => this.tone(1318, 0.14, 'sine', 0.08), 60);
  }

  playVictory() {
    [523, 659, 784, 1046].forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.32, 'triangle', 0.13), i * 110);
    });
  }
}

export const sound = new SoundEngine();
