/**
 * Procedural Web Audio synthesizer for tactile Ular Tangga sound effects
 * and a cheerful, bouncy marimba/pizzicato background music loop.
 */

// Frequencies (Hz) in C major for a bright, joyful tabletop melody
const NOTE = {
  C3: 130.81,
  D3: 146.83,
  E3: 164.81,
  F3: 174.61,
  G3: 196.0,
  A3: 220.0,
  B3: 246.94,
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  F4: 349.23,
  G4: 392.0,
  A4: 440.0,
  B4: 493.88,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  F5: 698.46,
  G5: 783.99,
  A5: 880.0,
} as const;

// 8-bar cheerful marimba loop (each bar = 8 eighth-notes, 0 = rest)
const MELODY_STEPS: number[] = [
  // Bar 1 (C)
  NOTE.E5, 0, NOTE.G5, NOTE.E5, NOTE.C5, 0, NOTE.D5, NOTE.E5,
  // Bar 2 (G)
  NOTE.D5, 0, NOTE.B4, NOTE.G4, 0, NOTE.A4, NOTE.B4, 0,
  // Bar 3 (Am)
  NOTE.C5, 0, NOTE.E5, NOTE.C5, NOTE.A4, 0, NOTE.B4, NOTE.C5,
  // Bar 4 (F -> G turnaround)
  NOTE.A4, 0, NOTE.F4, NOTE.A4, NOTE.G4, 0, NOTE.D5, 0,
  // Bar 5 (C - slightly higher cheerful lift)
  NOTE.G5, 0, NOTE.E5, NOTE.C5, NOTE.E5, 0, NOTE.G5, NOTE.A5,
  // Bar 6 (G)
  NOTE.G5, 0, NOTE.D5, NOTE.B4, 0, NOTE.D5, NOTE.F5, 0,
  // Bar 7 (Am)
  NOTE.E5, 0, NOTE.C5, NOTE.A4, NOTE.C5, 0, NOTE.E5, NOTE.D5,
  // Bar 8 (F -> G -> C resolve)
  NOTE.C5, 0, NOTE.A4, NOTE.B4, NOTE.C5, 0, 0, 0,
];

// One chord per bar (8 bars total)
const BASS_NOTES: number[] = [
  NOTE.C3, NOTE.G3, NOTE.A3, NOTE.F3,
  NOTE.C3, NOTE.G3, NOTE.A3, NOTE.G3,
];

const CHORD_VOICINGS: number[][] = [
  [NOTE.C4, NOTE.E4, NOTE.G4], // C
  [NOTE.B3, NOTE.D4, NOTE.G4], // G
  [NOTE.C4, NOTE.E4, NOTE.A4], // Am
  [NOTE.C4, NOTE.F4, NOTE.A4], // F
  [NOTE.C4, NOTE.E4, NOTE.G4], // C
  [NOTE.B3, NOTE.D4, NOTE.G4], // G
  [NOTE.C4, NOTE.E4, NOTE.A4], // Am
  [NOTE.B3, NOTE.D4, NOTE.G4], // G
];

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private musicEnabled = true;
  private musicPlaying = false;
  private musicPaused = false;
  private musicGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private stepTimer: number | null = null;
  private currentStep = 0;

  // Bouncy 122 BPM eighth-note step (~246ms)
  private readonly stepMs = 246;

  setMuted(muted: boolean) {
    this.muted = muted;
    this.updateMusicVolume();
  }

  isMuted(): boolean {
    return this.muted;
  }

  setMusicEnabled(enabled: boolean) {
    this.musicEnabled = enabled;
    if (enabled && this.musicPlaying) {
      this.ensureContext();
      this.scheduleLoop();
    }
    this.updateMusicVolume();
  }

  isMusicEnabled(): boolean {
    return this.musicEnabled;
  }

  setMusicPaused(paused: boolean) {
    this.musicPaused = paused;
    this.updateMusicVolume();
  }

  /**
   * Call from a user gesture (click / keypress) to safely unlock and start cheerful BGM.
   */
  startMusic() {
    this.musicPlaying = true;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.ensureMusicGain(ctx);
    this.updateMusicVolume();
    this.scheduleLoop();
  }

  stopMusic() {
    this.musicPlaying = false;
    if (this.stepTimer !== null) {
      window.clearTimeout(this.stepTimer);
      this.stepTimer = null;
    }
    this.currentStep = 0;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private ensureMusicGain(ctx: AudioContext): GainNode {
    if (!this.musicGain) {
      this.musicGain = ctx.createGain();
      this.musicGain.gain.setValueAtTime(0.0001, ctx.currentTime);
      this.musicGain.connect(ctx.destination);
    }
    return this.musicGain;
  }

  private ensureNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (!this.noiseBuffer) {
      const len = Math.floor(ctx.sampleRate * 0.05);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buf;
    }
    return this.noiseBuffer;
  }

  private updateMusicVolume() {
    if (!this.ctx || !this.musicGain) return;
    const active = this.musicPlaying && this.musicEnabled && !this.muted;
    const target = !active ? 0.0001 : this.musicPaused ? 0.28 : 0.88;
    const now = this.ctx.currentTime;
    try {
      this.musicGain.gain.cancelScheduledValues(now);
      this.musicGain.gain.setValueAtTime(Math.max(0.0001, this.musicGain.gain.value), now);
      this.musicGain.gain.linearRampToValueAtTime(target, now + 0.18);
    } catch {
      this.musicGain.gain.value = target;
    }
  }

  private scheduleLoop() {
    if (this.stepTimer !== null) return;
    const tick = () => {
      this.stepTimer = null;
      if (!this.musicPlaying) return;

      if (this.musicEnabled && !this.muted && this.ctx && this.ctx.state === 'running') {
        this.playMusicStep(this.currentStep);
      }

      this.currentStep = (this.currentStep + 1) % MELODY_STEPS.length;
      this.stepTimer = window.setTimeout(tick, this.stepMs);
    };
    tick();
  }

  private playMusicStep(step: number) {
    const ctx = this.ctx;
    if (!ctx) return;
    const bus = this.ensureMusicGain(ctx);
    const now = ctx.currentTime + 0.015;
    const bar = Math.floor(step / 8);
    const beatInBar = step % 8;

    // 1. Playful marimba/xylophone melody note
    const melFreq = MELODY_STEPS[step];
    if (melFreq > 0) {
      const osc = ctx.createOscillator();
      const harm = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      harm.type = 'triangle';
      osc.frequency.setValueAtTime(melFreq, now);
      harm.frequency.setValueAtTime(melFreq * 2, now);

      const harmGain = ctx.createGain();
      harmGain.gain.setValueAtTime(0.16, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.042, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);

      osc.connect(gain);
      harm.connect(harmGain);
      harmGain.connect(gain);
      gain.connect(bus);

      osc.start(now);
      harm.start(now);
      osc.stop(now + 0.26);
      harm.stop(now + 0.26);
    }

    // 2. Warm pizzicato bass pluck on beats 1 and 3 (steps 0 and 4)
    if (beatInBar === 0 || beatInBar === 4) {
      const bassFreq = beatInBar === 0 ? BASS_NOTES[bar] : BASS_NOTES[bar] * 1.498; // root / fifth bounce
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(bassFreq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(beatInBar === 0 ? 0.055 : 0.036, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
      osc.connect(gain);
      gain.connect(bus);
      osc.start(now);
      osc.stop(now + 0.25);
    }

    // 3. Light upbeat acoustic chord shimmer (steps 2 and 6)
    if (beatInBar === 2 || beatInBar === 6) {
      const chord = CHORD_VOICINGS[bar];
      chord.forEach((f) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.014, now + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
        osc.connect(gain);
        gain.connect(bus);
        osc.start(now);
        osc.stop(now + 0.16);
      });
    }

    // 4. Tiny soft shaker brush on off-beats for playful bounce
    if (beatInBar === 2 || beatInBar === 6) {
      const src = ctx.createBufferSource();
      src.buffer = this.ensureNoiseBuffer(ctx);
      const filter = ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(5200, now);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.011, now + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(bus);
      src.start(now);
    }
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainPeak = 0.09,
    delay = 0,
    endFreq?: number
  ) {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playDiceTick() {
    const pitch = 280 + Math.random() * 140;
    this.tone(pitch, 0.045, 'square', 0.028, 0, pitch * 0.6);
  }

  playDiceLand() {
    this.tone(220, 0.09, 'triangle', 0.11, 0, 110);
    this.tone(540, 0.06, 'sine', 0.04, 0.015, 320);
  }

  playStepHop(stepIndex = 0) {
    const base = 320 + (stepIndex % 6) * 28;
    this.tone(base, 0.085, 'triangle', 0.09, 0, base * 1.18);
  }

  playLadderClimb() {
    const notes = [330, 392, 440, 523.25, 659.25];
    notes.forEach((n, idx) => {
      this.tone(n, 0.18, 'triangle', 0.085, idx * 0.085, n * 1.015);
      this.tone(n * 2, 0.12, 'sine', 0.025, idx * 0.085);
    });
  }

  playSnakeSlide() {
    this.tone(520, 0.56, 'sawtooth', 0.045, 0, 125);
    this.tone(390, 0.52, 'triangle', 0.075, 0.04, 98);
    this.tone(180, 0.22, 'sine', 0.07, 0.5, 92);
  }

  playBounce() {
    this.tone(310, 0.11, 'sine', 0.08, 0, 190);
    this.tone(220, 0.12, 'triangle', 0.065, 0.09, 280);
  }

  playBonusSix() {
    this.tone(523.25, 0.16, 'triangle', 0.09, 0);
    this.tone(659.25, 0.22, 'triangle', 0.09, 0.09);
  }

  playVictory() {
    const chord = [392, 493.88, 587.33, 783.99, 987.77];
    chord.forEach((n, i) => {
      this.tone(n, 0.48, 'triangle', 0.095, i * 0.1);
      this.tone(n * 1.5, 0.35, 'sine', 0.025, i * 0.1 + 0.04);
    });
  }
}

export const sound = new SoundEngine();
