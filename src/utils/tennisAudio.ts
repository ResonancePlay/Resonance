/**
 * Realistic Open-Air Grand Slam Tennis Spatial Web Audio Engine.
 * Synthesizes crisp racket sweet-spot thwacks, hard-court ball bounce pops,
 * net cord snaps, court sneaker squeaks, gentle living stadium crowd murmur
 * (respecting tennis point quietness), and stereo hand-clap applause.
 */
class TennisAudioEngine {
  private ctx: AudioContext | null = null;
  private dryGain: GainNode | null = null;
  private wetGain: GainNode | null = null;
  private masterGain: GainNode | null = null;
  private reverb: ConvolverNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private ambienceSource: AudioBufferSourceNode | null = null;
  private ambienceGain: GainNode | null = null;
  private ambienceRunning = false;
  private volume = 0.88;
  private enabled = true;

  private ensureContext(): AudioContext | null {
    if (!this.enabled) return null;
    try {
      if (!this.ctx || this.ctx.state === 'closed') {
        const AudioCtor =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtor) return null;
        const ctx = new AudioCtor();
        this.ctx = ctx;

        const comp = ctx.createDynamicsCompressor();
        comp.threshold.value = -16;
        comp.knee.value = 18;
        comp.ratio.value = 4.5;
        comp.attack.value = 0.004;
        comp.release.value = 0.16;

        const master = ctx.createGain();
        master.gain.value = this.volume;

        const dry = ctx.createGain();
        dry.gain.value = 0.9;

        const wet = ctx.createGain();
        wet.gain.value = 0.22;

        // Open-roof stadium slapback / outdoor bowl reverb
        const reverb = ctx.createConvolver();
        reverb.buffer = this.createBowlImpulse(ctx, 0.45, 3.2);

        dry.connect(comp);
        wet.connect(reverb);
        reverb.connect(comp);
        comp.connect(master);
        master.connect(ctx.destination);

        this.masterGain = master;
        this.dryGain = dry;
        this.wetGain = wet;
        this.reverb = reverb;
        this.noiseBuffer = this.createNoiseBuffer(ctx, 1.5);
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private createBowlImpulse(ctx: AudioContext, duration: number, decay: number): AudioBuffer {
    const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        const env = Math.pow(1 - i / length, decay);
        data[i] = (Math.random() * 2 - 1) * env * 0.5;
      }
    }
    return impulse;
  }

  private createNoiseBuffer(ctx: AudioContext, duration: number): AudioBuffer {
    const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buf = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < length; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + w * 0.029;
      b1 = 0.985 * b1 + w * 0.032;
      b2 = 0.95 * b2 + w * 0.048;
      data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + w * 0.2) * 1.7));
    }
    return buf;
  }

  public unlock(): void {
    this.ensureContext();
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) this.stopArenaAmbience();
  }

  public getVolume(): number {
    return this.volume;
  }

  public setVolume(vol: number): void {
    this.volume = Math.max(0.1, Math.min(1, vol));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.02);
    }
  }

  private routePanned(ctx: AudioContext, pan: number, reverbSend = 0.24): AudioNode {
    const clamped = Math.max(-0.98, Math.min(0.98, pan));
    const destDry = this.dryGain || ctx.destination;
    if (typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.value = clamped;
      panner.connect(destDry);
      if (this.wetGain && reverbSend > 0) {
        const send = ctx.createGain();
        send.gain.value = reverbSend;
        panner.connect(send);
        send.connect(this.wetGain);
      }
      return panner;
    }
    return destDry;
  }

  public startArenaAmbience(): void {
    if (!this.enabled || this.ambienceRunning) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;
    try {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.loop = true;

      const low = ctx.createBiquadFilter();
      low.type = 'lowpass';
      low.frequency.value = 650;

      const high = ctx.createBiquadFilter();
      high.type = 'highpass';
      high.frequency.value = 210;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.036, ctx.currentTime + 0.8);

      src.connect(low);
      low.connect(high);
      high.connect(gain);
      gain.connect(this.wetGain || this.dryGain || ctx.destination);
      src.start();

      this.ambienceSource = src;
      this.ambienceGain = gain;
      this.ambienceRunning = true;
    } catch {
      // ignore autoplay blocks prior to gesture
    }
  }

  public setCrowdMood(mood: 'quiet' | 'murmur' | 'excited'): void {
    if (!this.ctx || !this.ambienceGain) return;
    const target = mood === 'quiet' ? 0.012 : mood === 'excited' ? 0.08 : 0.036;
    this.ambienceGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.25);
  }

  public stopArenaAmbience(): void {
    if (this.ambienceSource) {
      try {
        this.ambienceSource.stop();
        this.ambienceSource.disconnect();
      } catch {
        // ignore
      }
      this.ambienceSource = null;
    }
    this.ambienceGain = null;
    this.ambienceRunning = false;
  }

  /** Crisp sweet-spot tennis racket impact (serve / forehand / backhand) */
  public playRacketHit(
    pan = 0,
    stroke: 'serve' | 'forehand' | 'backhand' = 'forehand',
    speedMultiplier = 1
  ): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const dest = this.routePanned(ctx, pan, 0.34);

    // 1) Hollow tight string-bed thump
    const thump = ctx.createOscillator();
    const tg = ctx.createGain();
    thump.type = 'triangle';
    const baseFreq = stroke === 'serve' ? 230 : stroke === 'forehand' ? 195 : 178;
    thump.frequency.setValueAtTime(baseFreq * (1 + Math.min(0.2, (speedMultiplier - 1) * 0.12)), now);
    thump.frequency.exponentialRampToValueAtTime(72, now + 0.085);
    tg.gain.setValueAtTime(0.001, now);
    tg.gain.linearRampToValueAtTime(stroke === 'serve' ? 0.42 : 0.34, now + 0.004);
    tg.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
    thump.connect(tg);
    tg.connect(dest);
    thump.start(now);
    thump.stop(now + 0.105);

    // 2) Crisp nylon string pop transient
    const pop = ctx.createBufferSource();
    pop.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = stroke === 'serve' ? 1650 : 1380;
    bp.Q.value = 1.6;
    const pg = ctx.createGain();
    pg.gain.setValueAtTime(0.001, now);
    pg.gain.linearRampToValueAtTime(stroke === 'serve' ? 0.3 : 0.24, now + 0.003);
    pg.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    pop.connect(bp);
    bp.connect(pg);
    pg.connect(dest);
    pop.start(now, Math.random() * 0.5, 0.085);
  }

  /** Crisp acrylic hard-court bounce pop */
  public playBounce(pan = 0, proximity = 0.6): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dest = this.routePanned(ctx, pan, 0.2);
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(240 + proximity * 45, now);
    osc.frequency.exponentialRampToValueAtTime(92, now + 0.055);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.14 + proximity * 0.08, now + 0.003);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.062);
    osc.connect(g);
    g.connect(dest);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  /** Subtle hard-court sneaker slide squeak */
  public playMoveSqueak(pan = 0): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const dest = this.routePanned(ctx, pan, 0.14);
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1900 + Math.random() * 450, now);
    bp.Q.value = 6.5;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.055, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    src.connect(bp);
    bp.connect(g);
    g.connect(dest);
    src.start(now, Math.random() * 0.5, 0.06);
  }

  public playNetCord(pan = 0): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dest = this.routePanned(ctx, pan, 0.25);
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(80, now + 0.07);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.18, now + 0.004);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(g);
    g.connect(dest);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  public playSwingWhoosh(pan = 0): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const dest = this.routePanned(ctx, pan, 0.12);
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(520, now);
    bp.frequency.exponentialRampToValueAtTime(1100, now + 0.08);
    bp.Q.value = 2;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.09, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    src.connect(bp);
    bp.connect(g);
    g.connect(dest);
    src.start(now, Math.random() * 0.4, 0.13);
  }

  public playCrowdApplause(durationSec = 1.6, intensity = 1): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const k = Math.max(0.4, Math.min(1.4, intensity));

    const roar = ctx.createBufferSource();
    roar.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(750, now);
    bp.frequency.linearRampToValueAtTime(1200, now + durationSec * 0.3);
    bp.Q.value = 0.85;
    const rg = ctx.createGain();
    rg.gain.setValueAtTime(0.001, now);
    rg.gain.linearRampToValueAtTime(0.1 * k, now + 0.15);
    rg.gain.exponentialRampToValueAtTime(0.001, now + durationSec);
    roar.connect(bp);
    bp.connect(rg);
    rg.connect(this.wetGain || this.dryGain || ctx.destination);
    roar.start(now, Math.random() * 0.3, durationSec + 0.08);

    const claps = Math.floor(durationSec * 16 * k);
    for (let i = 0; i < claps; i++) {
      const t = now + Math.random() * durationSec * 0.88;
      const dest = this.routePanned(ctx, Math.random() * 1.8 - 0.9, 0.3);
      const c = ctx.createBufferSource();
      c.buffer = this.noiseBuffer;
      const cf = ctx.createBiquadFilter();
      cf.type = 'bandpass';
      cf.frequency.value = 1000 + Math.random() * 1350;
      cf.Q.value = 2.4;
      const cg = ctx.createGain();
      cg.gain.setValueAtTime(0.001, t);
      cg.gain.linearRampToValueAtTime((0.038 + Math.random() * 0.05) * k, t + 0.004);
      cg.gain.exponentialRampToValueAtTime(0.001, t + 0.04 + Math.random() * 0.025);
      c.connect(cf);
      cf.connect(cg);
      cg.connect(dest);
      c.start(t, Math.random() * 0.7, 0.08);
    }
  }

  public playPaChime(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dest = this.routePanned(ctx, 0, 0.5);
    [659.25, 523.25].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.18;
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.06, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
      osc.connect(g);
      g.connect(dest);
      osc.start(t);
      osc.stop(t + 0.4);
    });
  }

  public playStereoTest(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [
      { pan: -0.95, delay: 0 },
      { pan: 0, delay: 0.42 },
      { pan: 0.95, delay: 0.84 },
    ].forEach(({ pan, delay }) => {
      const dest = this.routePanned(ctx, pan, 0.25);
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      const t = now + delay;
      osc.frequency.setValueAtTime(220, t);
      osc.frequency.exponentialRampToValueAtTime(80, t + 0.12);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.32, t + 0.005);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(g);
      g.connect(dest);
      osc.start(t);
      osc.stop(t + 0.16);
    });
  }
}

export const tennisAudio = new TennisAudioEngine();
