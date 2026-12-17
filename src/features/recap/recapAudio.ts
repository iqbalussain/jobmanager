/**
 * Lightweight Web Audio synthesizer for the 2026 Recap story player.
 * Starts muted by default; user toggle unlocks AudioContext safely in all browsers.
 */
const PENTATONIC_FREQS = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25];

export class RecapSoundtrack {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private loopTimer: number | null = null;
  private step = 0;
  private enabled = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    if (!this.ctx) {
      this.ctx = new Ctor();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.08;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  private playTone(freq: number, duration: number, type: OscillatorType = "sine", volume = 0.35) {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.001, volume), now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  setEnabled(next: boolean) {
    this.enabled = next;
    if (next) {
      this.ensureContext();
      this.startLoop();
    } else {
      this.stopLoop();
    }
  }

  playSlideChime(isAwardSlide = false) {
    if (!this.enabled) return;
    if (isAwardSlide) {
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
        window.setTimeout(() => {
          this.playTone(freq, 0.75, "triangle", 0.35);
        }, idx * 75);
      });
      return;
    }
    const freq = PENTATONIC_FREQS[this.step % PENTATONIC_FREQS.length];
    this.playTone(freq * 1.5, 0.45, "sine", 0.28);
  }

  private startLoop() {
    if (this.loopTimer !== null) return;
    const tick = () => {
      if (!this.enabled) return;
      const root = PENTATONIC_FREQS[this.step % PENTATONIC_FREQS.length];
      const fifth = PENTATONIC_FREQS[(this.step + 2) % PENTATONIC_FREQS.length];
      this.playTone(root * 0.5, 1.4, "sine", 0.22);
      this.playTone(fifth, 0.9, "triangle", 0.14);
      this.step += 1;
    };
    tick();
    this.loopTimer = window.setInterval(tick, 1400);
  }

  private stopLoop() {
    if (this.loopTimer !== null) {
      window.clearInterval(this.loopTimer);
      this.loopTimer = null;
    }
  }

  dispose() {
    this.enabled = false;
    this.stopLoop();
    if (this.ctx) {
      void this.ctx.close().catch(() => undefined);
      this.ctx = null;
      this.masterGain = null;
    }
  }
}
