/**
 * Procedural Web Audio synthesizer for tactile Ular Tangga sound effects
 * and a cheerful, bouncy marimba/pizzicato background music loop.
 *
 * Mastering chain:
 *   [musicBus + SFX] -> presenceShelf -> compressor -> makeupGain -> userVolume -> softLimiter -> destination
 *
 * Placing the compressor + makeupGain BEFORE userVolume ensures commercial-game
 * loudness at high settings while keeping lower slider positions genuinely quiet
 * and preventing any digital clipping.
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

export const DEFAULT_VOLUME = 0.9;
// Makeup boost after compression to reach punchy, commercial-game loudness
const MAKEUP_GAIN = 3.1;
// Slight final drive into the soft limiter so 100% feels genuinely loud
const USER_MAX_GAIN = 1.18;

function createSoftLimiterCurve(): Float32Array<ArrayBuffer> {
  const samples = 1024;
  const buffer = new ArrayBuffer(samples * Float32Array.BYTES_PER_ELEMENT);
  const curve = new Float32Array(buffer);
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / (samples - 1) - 1;
    // Smooth tanh saturation capped at ~0.97 to maximize loudness without harsh clipping
    curve[i] = Math.tanh(x * 1.65) * 0.97;
  }
  return curve;
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private volume = DEFAULT_VOLUME;
  private musicEnabled = true;
  private musicPlaying = false;
  private musicPaused = false;
  private preBus: GainNode | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private stepTimer: number | null = null;
  private currentStep = 0;

  // Bouncy 122 BPM eighth-note step (~246ms)
  private readonly stepMs = 246;

  setMuted(muted: boolean) {
    this.muted = muted;
    this.updateMasterVolume();
    this.updateMusicVolume();
  }

  isMuted(): boolean {
    return this.muted;
  }

  setVolume(volume: number) {
    const clamped = Number.isFinite(volume) ? Math.min(1, Math.max(0, volume)) : DEFAULT_VOLUME;
    this.volume = clamped;
    this.updateMasterVolume();
    this.updateMusicVolume();
  }

  getVolume(): number {
    return this.volume;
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
    this.ensureMasterBus(ctx);
    this.ensureMusicGain(ctx);
    this.updateMasterVolume();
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

  private ensureMasterBus(ctx: AudioContext): GainNode {
    if (!this.preBus || !this.masterGain) {
      const preBus = ctx.createGain();
      preBus.gain.setValueAtTime(1.0, ctx.currentTime);

      // Gentle upper-mid presence boost (1.8 kHz) where ears and phone speakers are loudest
      const presence = ctx.createBiquadFilter();
      presence.type = 'highshelf';
      presence.frequency.setValueAtTime(1800, ctx.currentTime);
      presence.gain.setValueAtTime(3.5, ctx.currentTime);

      // Strong loudness leveling compressor
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-16, ctx.currentTime);
      compressor.knee.setValueAtTime(12, ctx.currentTime);
      compressor.ratio.setValueAtTime(9, ctx.currentTime);
      compressor.attack.setValueAtTime(0.003, ctx.currentTime);
      compressor.release.setValueAtTime(0.11, ctx.currentTime);

      // Makeup gain brings RMS loudness up to match commercial web/mobile games
      const makeup = ctx.createGain();
      makeup.gain.setValueAtTime(MAKEUP_GAIN, ctx.currentTime);

      // User-controlled volume sits AFTER compression so slider scales linearly & naturally
      const userGain = ctx.createGain();
      const initialGain = this.muted || this.volume <= 0 ? 0.0001 : this.volume * USER_MAX_GAIN;
      userGain.gain.setValueAtTime(initialGain, ctx.currentTime);

      // Zero-latency analog-style soft limiter prevents digital crackling
      const limiter = ctx.createWaveShaper();
      limiter.curve = createSoftLimiterCurve();
      limiter.oversample = '2x';

      preBus.connect(presence);
      presence.connect(compressor);
      compressor.connect(makeup);
      makeup.connect(userGain);
      userGain.connect(limiter);
      limiter.connect(ctx.destination);

      this.preBus = preBus;
      this.masterGain = userGain;
    }
    return this.preBus;
  }

  private ensureMusicGain(ctx: AudioContext): GainNode {
    if (!this.musicGain) {
      const bus = this.ensureMasterBus(ctx);
      this.musicGain = ctx.createGain();
      this.musicGain.gain.setValueAtTime(0.0001, ctx.currentTime);
      this.musicGain.connect(bus);
    }
    return this.musicGain;
  }

  private ensureNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (!this.noiseBuffer) {
      const len = Math.floor(ctx.sampleRate * 0.055);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buf;
    }
    return this.noiseBuffer;
  }

  private updateMasterVolume() {
    if (!this.ctx || !this.masterGain) return;
    const target = this.muted || this.volume <= 0 ? 0.0001 : this.volume * USER_MAX_GAIN;
    const now = this.ctx.currentTime;
    try {
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
      this.masterGain.gain.linearRampToValueAtTime(target, now + 0.04);
    } catch {
      this.masterGain.gain.value = target;
    }
  }

  private updateMusicVolume() {
    if (!this.ctx || !this.musicGain) return;
    const active = this.musicPlaying && this.musicEnabled && !this.muted && this.volume > 0;
    const target = !active ? 0.0001 : this.musicPaused ? 0.24 : 0.88;
    const now = this.ctx.currentTime;
    try {
      this.musicGain.gain.cancelScheduledValues(now);
      this.musicGain.gain.setValueAtTime(Math.max(0.0001, this.musicGain.gain.value), now);
      this.musicGain.gain.linearRampToValueAtTime(target, now + 0.14);
    } catch {
      this.musicGain.gain.value = target;
    }
  }

  private scheduleLoop() {
    if (this.stepTimer !== null) return;
    const tick = () => {
      this.stepTimer = null;
      if (!this.musicPlaying) return;

      if (
        this.musicEnabled &&
        !this.muted &&
        this.volume > 0 &&
        this.ctx &&
        this.ctx.state === 'running'
      ) {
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

    // 1. Rich, bright marimba melody with 2nd & 3rd harmonics for maximum perceived loudness
    const melFreq = MELODY_STEPS[step];
    if (melFreq > 0) {
      const osc = ctx.createOscillator();
      const harm2 = ctx.createOscillator();
      const harm3 = ctx.createOscillator();
      const gain = ctx.createGain();
      const harm2Gain = ctx.createGain();
      const harm3Gain = ctx.createGain();

      osc.type = 'sine';
      harm2.type = 'triangle';
      harm3.type = 'sine';
      osc.frequency.setValueAtTime(melFreq, now);
      harm2.frequency.setValueAtTime(melFreq * 2, now);
      harm3.frequency.setValueAtTime(melFreq * 3, now);

      harm2Gain.gain.setValueAtTime(0.32, now);
      harm3Gain.gain.setValueAtTime(0.08, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.32, now + 0.009);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.27);

      osc.connect(gain);
      harm2.connect(harm2Gain);
      harm2Gain.connect(gain);
      harm3.connect(harm3Gain);
      harm3Gain.connect(gain);
      gain.connect(bus);

      osc.start(now);
      harm2.start(now);
      harm3.start(now);
      osc.stop(now + 0.29);
      harm2.stop(now + 0.29);
      harm3.stop(now + 0.29);
    }

    // 2. Full pizzicato bass pluck with upper harmonics so it punches on laptop & phone speakers
    if (beatInBar === 0 || beatInBar === 4) {
      const bassFreq = beatInBar === 0 ? BASS_NOTES[bar] : BASS_NOTES[bar] * 1.498;
      const osc = ctx.createOscillator();
      const upper2 = ctx.createOscillator();
      const upper3 = ctx.createOscillator();
      const upper2Gain = ctx.createGain();
      const upper3Gain = ctx.createGain();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(bassFreq, now);

      upper2.type = 'sine';
      upper2.frequency.setValueAtTime(bassFreq * 2, now);
      upper2Gain.gain.setValueAtTime(0.4, now);

      upper3.type = 'triangle';
      upper3.frequency.setValueAtTime(bassFreq * 3, now);
      upper3Gain.gain.setValueAtTime(0.11, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(beatInBar === 0 ? 0.36 : 0.26, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);

      osc.connect(gain);
      upper2.connect(upper2Gain);
      upper2Gain.connect(gain);
      upper3.connect(upper3Gain);
      upper3Gain.connect(gain);
      gain.connect(bus);

      osc.start(now);
      upper2.start(now);
      upper3.start(now);
      osc.stop(now + 0.28);
      upper2.stop(now + 0.28);
      upper3.stop(now + 0.28);
    }

    // 3. Upbeat acoustic chord shimmer (steps 2 and 6)
    if (beatInBar === 2 || beatInBar === 6) {
      const chord = CHORD_VOICINGS[bar];
      chord.forEach((f) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.11, now + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
        osc.connect(gain);
        gain.connect(bus);
        osc.start(now);
        osc.stop(now + 0.18);
      });
    }

    // 4. Crisp upbeat shaker brush on off-beats
    if (beatInBar === 2 || beatInBar === 6) {
      const src = ctx.createBufferSource();
      src.buffer = this.ensureNoiseBuffer(ctx);
      const filter = ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(3800, now);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.1, now + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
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
    gainPeak = 0.42,
    delay = 0,
    endFreq?: number
  ) {
    if (this.muted || this.volume <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const bus = this.ensureMasterBus(ctx);
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.009);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(bus);
    osc.start(now);
    osc.stop(now + duration + 0.025);
  }

  playVolumePreview() {
    this.tone(523.25, 0.11, 'triangle', 0.42, 0, 620);
    this.tone(1046.5, 0.08, 'sine', 0.18, 0.01, 1240);
  }

  playDiceTick() {
    const pitch = 280 + Math.random() * 140;
    this.tone(pitch, 0.05, 'square', 0.22, 0, pitch * 0.6);
  }

  playDiceLand() {
    this.tone(220, 0.11, 'triangle', 0.62, 0, 108);
    this.tone(540, 0.075, 'triangle', 0.3, 0.012, 320);
  }

  playStepHop(stepIndex = 0) {
    const base = 320 + (stepIndex % 6) * 28;
    this.tone(base, 0.1, 'triangle', 0.48, 0, base * 1.18);
    this.tone(base * 2, 0.07, 'sine', 0.16, 0, base * 2.2);
  }

  playLadderClimb() {
    const notes = [330, 392, 440, 523.25, 659.25];
    notes.forEach((n, idx) => {
      this.tone(n, 0.22, 'triangle', 0.46, idx * 0.085, n * 1.015);
      this.tone(n * 2, 0.14, 'sine', 0.18, idx * 0.085);
    });
  }

  playSnakeSlide() {
    this.tone(520, 0.56, 'sawtooth', 0.28, 0, 125);
    this.tone(390, 0.52, 'triangle', 0.46, 0.04, 98);
    this.tone(180, 0.26, 'triangle', 0.44, 0.5, 92);
  }

  playBounce() {
    this.tone(310, 0.13, 'triangle', 0.46, 0, 190);
    this.tone(220, 0.14, 'triangle', 0.42, 0.09, 280);
  }

  playBonusSix() {
    this.tone(523.25, 0.2, 'triangle', 0.5, 0);
    this.tone(659.25, 0.26, 'triangle', 0.5, 0.09);
    this.tone(1046.5, 0.18, 'sine', 0.2, 0.09);
  }

  playVictory() {
    const chord = [392, 493.88, 587.33, 783.99, 987.77];
    chord.forEach((n, i) => {
      this.tone(n, 0.54, 'triangle', 0.52, i * 0.1);
      this.tone(n * 1.5, 0.4, 'sine', 0.2, i * 0.1 + 0.04);
    });
  }

  playChatPop() {
    this.tone(660, 0.075, 'sine', 0.28, 0, 920);
    this.tone(990, 0.085, 'triangle', 0.16, 0.045, 1180);
  }
}

export const sound = new SoundEngine();
