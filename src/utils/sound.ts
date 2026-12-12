// Subtle procedural Web Audio cues for tactile corporate strategy feedback.
// Safe in headless/no-audio environments; never throws.

class SoundManager {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(val: boolean): void {
    this.muted = val;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    return this.muted;
  }

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.04,
    delay = 0
  ): void {
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      // Ignore audio errors
    }
  }

  public playClick(): void {
    this.playTone(420, 0.06, 'triangle', 0.03);
  }

  public playToggle(isShadow: boolean): void {
    if (isShadow) {
      this.playTone(310, 0.12, 'sine', 0.035, 0);
      this.playTone(465, 0.16, 'triangle', 0.03, 0.04);
    } else {
      this.playTone(465, 0.1, 'sine', 0.035, 0);
      this.playTone(340, 0.14, 'sine', 0.03, 0.04);
    }
  }

  public playDecision(): void {
    this.playTone(280, 0.14, 'triangle', 0.04, 0);
    this.playTone(420, 0.2, 'sine', 0.035, 0.07);
  }

  public playIntelDiscovered(): void {
    this.playTone(520, 0.12, 'sine', 0.03, 0);
    this.playTone(660, 0.18, 'sine', 0.03, 0.07);
  }

  public playChapterTransition(): void {
    this.playTone(220, 0.3, 'sine', 0.04, 0);
    this.playTone(330, 0.35, 'triangle', 0.035, 0.1);
    this.playTone(440, 0.45, 'sine', 0.03, 0.2);
  }

  public playAutopsy(isPositive: boolean): void {
    if (isPositive) {
      this.playTone(330, 0.25, 'sine', 0.04, 0);
      this.playTone(440, 0.3, 'sine', 0.04, 0.12);
      this.playTone(554.37, 0.45, 'triangle', 0.04, 0.24);
    } else {
      this.playTone(293.66, 0.3, 'sine', 0.04, 0);
      this.playTone(261.63, 0.35, 'triangle', 0.035, 0.15);
      this.playTone(220, 0.5, 'sine', 0.035, 0.3);
    }
  }
}

export const sound = new SoundManager();
