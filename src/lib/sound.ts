/**
 * DIAKO AI — original interface sound engine.
 *
 * Everything here is synthesised at runtime with the Web Audio API: no audio
 * files, no samples, no downloads, nothing licensed. The palette is deliberately
 * small and soft — low sine/triangle partials with short attacks and long
 * releases, band-passed noise for "air". Nothing loops, nothing is triggered
 * more often than every 90 ms per event, so the interface never nags.
 *
 * Voice playback (assistant speech) is a separate concern and must never be
 * routed through this graph — see `playVoice` intent note below.
 */

export type SoundEvent =
  | 'startup'
  | 'listening'
  | 'thinking'
  | 'speaking'
  | 'success'
  | 'warning';

interface SoundConfig {
  enabled: boolean;
  volume: number; // 0..1
}

const BASE_GAIN = 0.5;
/** Per-event minimum spacing, keeps rapid state flips from turning into noise. */
const MIN_INTERVAL: Record<SoundEvent, number> = {
  startup: 1200,
  listening: 260,
  thinking: 1400,
  speaking: 320,
  success: 220,
  warning: 900,
};

class SoundEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private config: SoundConfig = { enabled: true, volume: 0.45 };
  private lastPlayed: Partial<Record<SoundEvent, number>> = {};
  private lastAny = 0;

  configure(next: Partial<SoundConfig>) {
    this.config = { ...this.config, ...next };
    if (this.master) {
      this.master.gain.setTargetAtTime(
        this.config.enabled ? this.config.volume * BASE_GAIN : 0,
        this.ctx?.currentTime ?? 0,
        0.05,
      );
    }
  }

  get settings(): SoundConfig {
    return { ...this.config };
  }

  /** Must be called from a user gesture (click / key). Safe to call repeatedly. */
  async unlock(): Promise<boolean> {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') await this.ctx.resume().catch(() => undefined);
      return true;
    }
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return false;
    try {
      this.ctx = new Ctor();
      const master = this.ctx.createGain();
      master.gain.value = this.config.enabled ? this.config.volume * BASE_GAIN : 0;
      // gentle soft-knee limiting so stacked partials never clip
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -18;
      comp.knee.value = 24;
      comp.ratio.value = 4;
      comp.attack.value = 0.004;
      comp.release.value = 0.22;
      master.connect(comp);
      comp.connect(this.ctx.destination);
      this.master = master;
      if (this.ctx.state === 'suspended') await this.ctx.resume().catch(() => undefined);
      return true;
    } catch {
      this.ctx = null;
      return false;
    }
  }

  get ready(): boolean {
    return Boolean(this.ctx && this.master && this.ctx.state === 'running');
  }

  /** Returns true when a sound was actually scheduled. */
  play(event: SoundEvent): boolean {
    if (!this.config.enabled || !this.ready || !this.ctx || !this.master) return false;
    const now = performance.now();
    if (now - this.lastAny < 90) return false;
    if (now - (this.lastPlayed[event] ?? 0) < MIN_INTERVAL[event]) return false;
    this.lastPlayed[event] = now;
    this.lastAny = now;

    const t = this.ctx.currentTime + 0.01;
    switch (event) {
      case 'startup':
        this.startup(t);
        break;
      case 'listening':
        this.listening(t);
        break;
      case 'thinking':
        this.thinking(t);
        break;
      case 'speaking':
        this.speaking(t);
        break;
      case 'success':
        this.success(t);
        break;
      case 'warning':
        this.warning(t);
        break;
    }
    return true;
  }

  dispose() {
    this.ctx?.close().catch(() => undefined);
    this.ctx = null;
    this.master = null;
  }

  /* ------------------------------------------------------------------ */
  /* synth primitives                                                    */
  /* ------------------------------------------------------------------ */

  private tone(
    t: number,
    opts: {
      freq: number;
      to?: number;
      type?: OscillatorType;
      gain: number;
      attack?: number;
      release: number;
      delay?: number;
      detune?: number;
      pan?: number;
      filter?: { freq: number; q?: number; to?: number };
    },
  ) {
    if (!this.ctx || !this.master) return;
    const ctx = this.ctx;
    const start = t + (opts.delay ?? 0);
    const osc = ctx.createOscillator();
    osc.type = opts.type ?? 'sine';
    osc.frequency.setValueAtTime(opts.freq, start);
    if (opts.to) osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.to), start + opts.release);
    if (opts.detune) osc.detune.value = opts.detune;

    const gain = ctx.createGain();
    const attack = opts.attack ?? 0.012;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, opts.gain), start + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + attack + opts.release);

    let node: AudioNode = osc;
    if (opts.filter) {
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(opts.filter.freq, start);
      if (opts.filter.to) filter.frequency.exponentialRampToValueAtTime(opts.filter.to, start + opts.release);
      filter.Q.value = opts.filter.q ?? 0.9;
      node.connect(filter);
      node = filter;
    }
    node.connect(gain);

    if (opts.pan !== undefined && ctx.createStereoPanner) {
      const panner = ctx.createStereoPanner();
      panner.pan.value = opts.pan;
      gain.connect(panner);
      panner.connect(this.master);
    } else {
      gain.connect(this.master);
    }

    osc.start(start);
    osc.stop(start + attack + opts.release + 0.05);
  }

  /** Short band-passed noise burst — used for "air" and tactile ticks. */
  private air(
    t: number,
    opts: { gain: number; duration: number; freq: number; q?: number; delay?: number; sweepTo?: number },
  ) {
    if (!this.ctx || !this.master) return;
    const ctx = this.ctx;
    const start = t + (opts.delay ?? 0);
    const frames = Math.max(1, Math.floor(ctx.sampleRate * opts.duration));
    const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frames; i += 1) {
      // smooth fade in/out envelope over white noise
      const x = i / frames;
      const env = Math.sin(Math.PI * x) ** 1.6;
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(opts.freq, start);
    if (opts.sweepTo) filter.frequency.exponentialRampToValueAtTime(opts.sweepTo, start + opts.duration);
    filter.Q.value = opts.q ?? 1.1;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(opts.gain, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + opts.duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(start);
    src.stop(start + opts.duration + 0.02);
  }

  /* ------------------------------------------------------------------ */
  /* event voices                                                        */
  /* ------------------------------------------------------------------ */

  /** Rising perfect-fifth pair with a soft shimmer: "system coming alive". */
  private startup(t: number) {
    this.tone(t, { freq: 220, to: 330, type: 'sine', gain: 0.16, release: 1.4, filter: { freq: 900, to: 2400 } });
    this.tone(t, { freq: 330, to: 495, type: 'triangle', gain: 0.07, release: 1.2, delay: 0.06 });
    this.tone(t, { freq: 880, type: 'sine', gain: 0.045, release: 0.9, delay: 0.22, pan: 0.2 });
    this.tone(t, { freq: 1320, type: 'sine', gain: 0.03, release: 0.7, delay: 0.28, pan: -0.2 });
    this.air(t, { gain: 0.05, duration: 0.9, freq: 600, sweepTo: 3200, q: 0.8, delay: 0.02 });
  }

  /** Two-note upward "open channel" cue: listening engaged. */
  private listening(t: number) {
    this.tone(t, { freq: 784, type: 'sine', gain: 0.1, release: 0.22, filter: { freq: 2800 } });
    this.tone(t, { freq: 1175, type: 'sine', gain: 0.075, release: 0.34, delay: 0.085 });
    this.air(t, { gain: 0.022, duration: 0.28, freq: 2200, q: 1.6 });
  }

  /** Very quiet, slightly detuned low pulse: "reasoning". Optional by nature. */
  private thinking(t: number) {
    this.tone(t, {
      freq: 146.83,
      type: 'sine',
      gain: 0.05,
      attack: 0.18,
      release: 0.9,
      detune: -6,
      filter: { freq: 520, to: 340 },
    });
    this.tone(t, { freq: 220, type: 'triangle', gain: 0.028, attack: 0.25, release: 0.8, detune: 8 });
    this.tone(t, { freq: 1740, type: 'sine', gain: 0.012, release: 0.5, delay: 0.3 });
  }

  /** Warm, open triad: response is being voiced. */
  private speaking(t: number) {
    this.tone(t, { freq: 392, type: 'sine', gain: 0.08, release: 0.5, filter: { freq: 1800 } });
    this.tone(t, { freq: 523.25, type: 'sine', gain: 0.06, release: 0.55, delay: 0.07 });
    this.tone(t, { freq: 659.25, type: 'sine', gain: 0.045, release: 0.6, delay: 0.14 });
    this.air(t, { gain: 0.018, duration: 0.5, freq: 1400, q: 1.2 });
  }

  /** Clean two-step resolution for a completed action. */
  private success(t: number) {
    this.tone(t, { freq: 659.25, type: 'triangle', gain: 0.075, release: 0.16 });
    this.tone(t, { freq: 987.77, type: 'sine', gain: 0.06, release: 0.42, delay: 0.09 });
    this.tone(t, { freq: 1318.5, type: 'sine', gain: 0.028, release: 0.36, delay: 0.14 });
  }

  /** Low-to-high minor second shimmer: attention without alarm fatigue. */
  private warning(t: number) {
    this.tone(t, {
      freq: 233.08,
      type: 'triangle',
      gain: 0.085,
      attack: 0.02,
      release: 0.42,
      filter: { freq: 1100, to: 700 },
    });
    this.tone(t, { freq: 246.94, type: 'sine', gain: 0.075, attack: 0.02, release: 0.46, delay: 0.02 });
    this.tone(t, { freq: 466.16, type: 'sine', gain: 0.035, release: 0.5, delay: 0.18 });
    this.air(t, { gain: 0.03, duration: 0.34, freq: 420, q: 1.4 });
  }
}

export const soundEngine = new SoundEngine();

/**
 * Assistant voice playback is intentionally NOT implemented in this prototype
 * (no TTS model, no audio assets). When it arrives it must use its own audio
 * element / graph with its own mute control, never this interface bus.
 */
export const voicePlaybackImplemented = false;
