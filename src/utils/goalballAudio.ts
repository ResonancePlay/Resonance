import { LANE_STEREO_PAN, type GoalballDirection, type GoalballLane } from '../shared/games/goalball';

/**
 * Championship Indoor Arena Spatial Web Audio Engine for Goalball.
 * Combines stereo panning, indoor hardwood gymnasium convolution reverb,
 * master broadcast dynamics compression, multi-harmonic bell-ball synthesis,
 * rolling surface friction, side-wall knocks, pea-whistle trills, and crowd reactions.
 */
class GoalballAudioEngine {
  private ctx: AudioContext | null = null;
  private dryGain: GainNode | null = null;
  private wetGain: GainNode | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private reverb: ConvolverNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private ambienceSource: AudioBufferSourceNode | null = null;
  private ambienceGain: GainNode | null = null;
  private ambienceRunning = false;
  private lastPulseTime = 0;
  private lastZone: 'near' | 'mid' | 'far' | null = null;
  private lastWallSide: 'left' | 'right' | null = null;
  private lastWallTime = 0;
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

        // Broadcast dynamics compressor keeps punches warm & prevents distortion
        const comp = ctx.createDynamicsCompressor();
        comp.threshold.value = -16;
        comp.knee.value = 18;
        comp.ratio.value = 5;
        comp.attack.value = 0.004;
        comp.release.value = 0.16;

        const master = ctx.createGain();
        master.gain.value = this.volume;

        const dry = ctx.createGain();
        dry.gain.value = 0.88;

        const wet = ctx.createGain();
        wet.gain.value = 0.24;

        // Synthesized indoor sports-hall impulse response (~0.58s airy hardwood tail)
        const reverb = ctx.createConvolver();
        reverb.buffer = this.createArenaImpulse(ctx, 0.58, 2.8);

        dry.connect(comp);
        wet.connect(reverb);
        reverb.connect(comp);
        comp.connect(master);
        master.connect(ctx.destination);

        this.compressor = comp;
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

  private createArenaImpulse(ctx: AudioContext, duration: number, decay: number): AudioBuffer {
    const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      let lastOut = 0;
      for (let i = 0; i < length; i++) {
        const env = Math.pow(1 - i / length, decay);
        const white = Math.random() * 2 - 1;
        // Slight lowpass coloring mimics wooden court acoustics
        lastOut = lastOut * 0.42 + white * 0.58;
        data[i] = lastOut * env * 0.65;
      }
    }
    return impulse;
  }

  private createNoiseBuffer(ctx: AudioContext, duration: number): AudioBuffer {
    const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buf = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buf.getChannelData(0);
    // Warm pink-tinted noise
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < length; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + w * 0.029;
      b1 = 0.985 * b1 + w * 0.032;
      b2 = 0.950 * b2 + w * 0.048;
      data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + w * 0.18) * 1.8));
    }
    return buf;
  }

  public unlock(): void {
    this.ensureContext();
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.stopArenaAmbience();
    }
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

  /**
   * Starts a soft, natural indoor sports-arena crowd murmur bed so the stadium feels alive.
   * Respects Paralympic Goalball etiquette by ducking smoothly during active rallies ("Quiet please!").
   */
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
      low.frequency.value = 620;

      const high = ctx.createBiquadFilter();
      high.type = 'highpass';
      high.frequency.value = 180;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.042, ctx.currentTime + 0.9);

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

  /** Adjusts audience loudness: hush ('quiet') during serve/play, warm murmur ('murmur') on pause/ready */
  public setCrowdMood(mood: 'quiet' | 'murmur' | 'excited'): void {
    if (!this.ctx || !this.ambienceGain) return;
    const target = mood === 'quiet' ? 0.012 : mood === 'excited' ? 0.085 : 0.042;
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

  /** Soft classic arena PA announcement two-tone chime preceding big official announcements */
  public playStadiumPaChime(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dest = this.routePanned(ctx, 0, 0.55);
    [587.33, 440].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + idx * 0.2;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.065, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(t);
      osc.stop(t + 0.45);
    });
  }

  /** Realistic stereo hand-clap applause bursts spread across the grandstands */
  public playCrowdApplause(durationSec = 1.6, intensity = 1): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const clampedIntensity = Math.max(0.4, Math.min(1.4, intensity));

    // Underlying crowd roar swell
    const roar = ctx.createBufferSource();
    roar.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(700, now);
    bp.frequency.linearRampToValueAtTime(1180, now + durationSec * 0.35);
    bp.Q.value = 0.85;
    const rg = ctx.createGain();
    rg.gain.setValueAtTime(0.001, now);
    rg.gain.linearRampToValueAtTime(0.11 * clampedIntensity, now + 0.18);
    rg.gain.exponentialRampToValueAtTime(0.001, now + durationSec);
    roar.connect(bp);
    bp.connect(rg);
    rg.connect(this.wetGain || this.dryGain || ctx.destination);
    roar.start(now, Math.random() * 0.3, durationSec + 0.1);

    // Individual natural hand-claps scattered L→R across the crowd
    const clapCount = Math.floor(durationSec * 15 * clampedIntensity);
    for (let i = 0; i < clapCount; i++) {
      const t = now + Math.random() * durationSec * 0.88;
      const pan = Math.random() * 1.8 - 0.9;
      const dest = this.routePanned(ctx, pan, 0.35);
      const clap = ctx.createBufferSource();
      clap.buffer = this.noiseBuffer;
      const cFilter = ctx.createBiquadFilter();
      cFilter.type = 'bandpass';
      cFilter.frequency.value = 950 + Math.random() * 1400;
      cFilter.Q.value = 2.2;
      const cg = ctx.createGain();
      const peak = (0.04 + Math.random() * 0.055) * clampedIntensity;
      cg.gain.setValueAtTime(0.001, t);
      cg.gain.linearRampToValueAtTime(peak, t + 0.004);
      cg.gain.exponentialRampToValueAtTime(0.001, t + 0.042 + Math.random() * 0.025);
      clap.connect(cFilter);
      cFilter.connect(cg);
      cg.connect(dest);
      clap.start(t, Math.random() * 0.7, 0.08);
    }
  }

  private routePanned(ctx: AudioContext, pan: number, reverbSend = 0.25): AudioNode {
    const clamped = Math.max(-0.98, Math.min(0.98, pan));
    const destDry = this.dryGain || ctx.destination;
    const destWet = this.wetGain;
    if (typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.value = clamped;
      panner.connect(destDry);
      if (destWet && reverbSend > 0) {
        const send = ctx.createGain();
        send.gain.value = reverbSend;
        panner.connect(send);
        send.connect(destWet);
      }
      return panner;
    }
    return destDry;
  }

  /**
   * Called every animation frame during play.
   * ballX in [-1, 1], ballY in [0 (your goal), 1 (opponent goal)], ballVy < 0 = approaching.
   * Combines smooth stereo panning, lowpass proximity filter ramping, volume scaling,
   * AND distinct per-lane harmonic/pulse signatures (even distinguishable in mono!).
   * Returns true on the exact frame a bell pulse fires so visuals can sync ripple rings.
   */
  public tickBallSound(
    ballX: number,
    ballY: number,
    ballVy: number,
    speedMultiplier: number,
    targetLane?: GoalballLane
  ): boolean {
    if (!this.enabled) return false;
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return false;

    const now = ctx.currentTime;
    const approaching = ballVy < 0;
    const proximity = Math.max(0, Math.min(1, 1 - ballY)); // 1 right at viewer goal line

    // Side wall knock cue at hard left/right stereo edge
    if (ballX <= -0.92 && (this.lastWallSide !== 'left' || now - this.lastWallTime > 0.25)) {
      this.lastWallSide = 'left';
      this.lastWallTime = now;
      this.playWallKnock(ctx, -0.95);
    } else if (ballX >= 0.92 && (this.lastWallSide !== 'right' || now - this.lastWallTime > 0.25)) {
      this.lastWallSide = 'right';
      this.lastWallTime = now;
      this.playWallKnock(ctx, 0.95);
    } else if (Math.abs(ballX) < 0.72) {
      this.lastWallSide = null;
    }

    // Pulse cadence rises naturally with proximity AND ball velocity across the longer court
    const baseInterval = approaching
      ? Math.max(0.082, 0.29 - proximity * 0.155)
      : Math.max(0.19, 0.36 - (1 - proximity) * 0.045);
    const interval = Math.max(0.068, baseInterval / Math.max(1, Math.pow(speedMultiplier, 0.65)));

    if (now - this.lastPulseTime < interval) return false;
    this.lastPulseTime = now;

    // Determine effective spatial lane (Left: -0.95, Center: 0.0, Right: +0.95)
    const derivedLane: GoalballLane =
      targetLane !== undefined
        ? targetLane
        : ballX < -0.36
          ? -1
          : ballX > 0.36
            ? 1
            : 0;
    // Blend instantaneous position with target lane destination so players immediately hear Left vs Center vs Right
    const posPan = Math.max(-0.96, Math.min(0.96, (ballX / 0.72) * 0.92));
    const destPan = LANE_STEREO_PAN[derivedLane];
    const blendDestWeight = approaching ? (1 - proximity) * 0.42 + 0.18 : 0.32;
    const continuousPan = Math.max(
      -0.96,
      Math.min(0.96, posPan * (1 - blendDestWeight) + destPan * blendDestWeight)
    );

    // More dry presence up close, airier gymnasium reverb further away
    const reverbAmount = approaching ? 0.12 + (1 - proximity) * 0.52 : 0.42 + (1 - proximity) * 0.34;
    const dest = this.routePanned(ctx, continuousPan, reverbAmount);

    // Subtle proximity lowpass filter (muffled when far, crisp & bright as ball approaches)
    const proxFilter = ctx.createBiquadFilter();
    proxFilter.type = 'lowpass';
    proxFilter.frequency.value = approaching
      ? 620 + proximity * 3200 + Math.min(1200, (speedMultiplier - 1) * 550)
      : 480 + proximity * 900;
    proxFilter.Q.value = 0.7;
    proxFilter.connect(dest);

    // Distinct hollow wood-block ping when crossing center court
    const zone: 'near' | 'mid' | 'far' =
      ballY < 0.34 ? 'near' : ballY > 0.66 ? 'far' : 'mid';
    if (this.lastZone && this.lastZone !== zone && zone === 'mid') {
      this.playMiddleCrossPing(ctx, dest);
    }
    this.lastZone = zone;

    // 1) Textured hardwood rubber-roll friction
    const rollDuration = Math.min(interval * 0.9, 0.15);
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = approaching ? 340 + proximity * 520 : 220 + proximity * 140;
    filter.Q.value = 1.6;
    const noiseGain = ctx.createGain();
    const rollAmp = approaching ? 0.08 + proximity * 0.15 : 0.025 + proximity * 0.045;
    noiseGain.gain.setValueAtTime(0.001, now);
    noiseGain.gain.linearRampToValueAtTime(rollAmp, now + 0.012);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + rollDuration);
    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(proxFilter);
    noise.start(now, Math.random() * 0.8, rollDuration + 0.02);

    // 2) Subtle low hardwood floor bounce thump
    const thump = ctx.createOscillator();
    const thumpGain = ctx.createGain();
    thump.type = 'sine';
    const thumpFreq = approaching ? 120 + proximity * 45 : 90;
    thump.frequency.setValueAtTime(thumpFreq, now);
    thump.frequency.exponentialRampToValueAtTime(48, now + 0.055);
    thumpGain.gain.setValueAtTime(0.001, now);
    thumpGain.gain.linearRampToValueAtTime(approaching ? 0.055 + proximity * 0.095 : 0.02, now + 0.004);
    thumpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.062);
    thump.connect(thumpGain);
    thumpGain.connect(proxFilter);
    thump.start(now);
    thump.stop(now + 0.068);

    // 3) Distinct per-lane brass Goalball bell signature (unmistakable in stereo AND mono!)
    //    Left (-1): Low warm muted bass-triangle (~195–265 Hz)
    //    Center (0): Mid neutral balanced double-pulse sine (~440–530 Hz)
    //    Right (+1): High bright shimmering bell (~784–980 Hz + 2x harmonic)
    const speedPitchBoost = Math.min(160, (speedMultiplier - 1) * 65);
    const ampScale = approaching ? 0.92 + proximity * 0.85 : 0.34 + proximity * 0.32;

    if (derivedLane === -1) {
      const f = 196 + proximity * 68 + speedPitchBoost * 0.35;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 460 + proximity * 320;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(approaching ? f * 1.03 : f * 0.93, now + 0.12);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.13 * ampScale, now + 0.006);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.125);
      osc.connect(lp);
      lp.connect(g);
      g.connect(proxFilter);
      osc.start(now);
      osc.stop(now + 0.14);
    } else if (derivedLane === 0) {
      const f = 440 + proximity * 90 + speedPitchBoost * 0.55;
      [0, 0.044].forEach((offset, idx) => {
        const t = now + offset;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(idx === 0 ? f : f * 1.06, t);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime((idx === 0 ? 0.09 : 0.072) * ampScale, t + 0.004);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.038);
        osc.connect(g);
        g.connect(proxFilter);
        osc.start(t);
        osc.stop(t + 0.044);
      });
    } else {
      const f = 783.99 + proximity * 195 + speedPitchBoost * 0.95;
      [
        { ratio: 1, type: 'triangle' as OscillatorType, amp: 0.08, decay: 0.095 },
        { ratio: 2.0, type: 'sine' as OscillatorType, amp: 0.05, decay: 0.072 },
      ].forEach((p) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = p.type;
        osc.frequency.setValueAtTime(f * p.ratio, now);
        osc.frequency.exponentialRampToValueAtTime(
          approaching ? f * p.ratio * 1.06 : f * p.ratio * 0.94,
          now + p.decay
        );
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(p.amp * ampScale, now + 0.004);
        g.gain.exponentialRampToValueAtTime(0.001, now + p.decay);
        osc.connect(g);
        g.connect(proxFilter);
        osc.start(now);
        osc.stop(now + p.decay + 0.015);
      });
    }

    return true;
  }

  /**
   * Plays the unmistakable lane-specific audio signature for Left / Center / Right.
   * Pan: Left = -0.90, Center = 0.0, Right = +0.90.
   * Timbre (works in mono too!):
   * - Left (-1): Low pitch, warm muted tone (~220 Hz, low-passed)
   * - Center (0): Mid pitch, balanced double-click neutral chime (~440 Hz)
   * - Right (+1): High pitch, brighter harmonic bell tone (~698 Hz + 1396 Hz)
   */
  public playLaneSignature(lane: GoalballLane, intensity = 1, panOverride?: number): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const pan = panOverride ?? LANE_STEREO_PAN[lane];
    const dest = this.routePanned(ctx, pan, 0.22);
    const amp = Math.max(0.35, Math.min(1.4, intensity));

    if (lane === -1) {
      // Left: Low warm muted bass-triangle (~196 Hz)
      const osc = ctx.createOscillator();
      const lp = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      lp.type = 'lowpass';
      lp.frequency.value = 440;
      osc.frequency.setValueAtTime(196, now);
      osc.frequency.exponentialRampToValueAtTime(174, now + 0.12);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.24 * amp, now + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.135);
      osc.connect(lp);
      lp.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.15);
    } else if (lane === 0) {
      // Center: Mid pitch, balanced double-click neutral chime (~440 Hz)
      [0, 0.048].forEach((offset, i) => {
        const t = now + offset;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(i === 0 ? 440 : 493.88, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime((i === 0 ? 0.18 : 0.14) * amp, t + 0.004);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(t);
        osc.stop(t + 0.048);
      });
    } else {
      // Right: High pitch, brighter harmonic bell (~784 Hz + overtones)
      [
        { ratio: 1, type: 'triangle' as OscillatorType, peak: 0.145, decay: 0.13 },
        { ratio: 2.0, type: 'sine' as OscillatorType, peak: 0.095, decay: 0.1 },
        { ratio: 3.0, type: 'sine' as OscillatorType, peak: 0.045, decay: 0.075 },
      ].forEach((h) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = h.type;
        osc.frequency.setValueAtTime(783.99 * h.ratio, now);
        osc.frequency.exponentialRampToValueAtTime(810 * h.ratio, now + h.decay);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(h.peak * amp, now + 0.005);
        gain.gain.exponentialRampToValueAtTime(0.001, now + h.decay);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(now);
        osc.stop(now + h.decay + 0.015);
      });
    }
  }

  /** Crisp subtle readiness pulse signaling the ~180 ms post-block micro-pause unlocked manual throwing. */
  public playThrowReadyCue(lane: GoalballLane): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dest = this.routePanned(ctx, LANE_STEREO_PAN[lane], 0.16);
    [523.25, 783.99].forEach((freq, i) => {
      const t = now + i * 0.04;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.095, t + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.075);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(t);
      osc.stop(t + 0.085);
    });
  }

  /** Energetic throw-release whoosh + targeted lane tone. */
  public playThrowReleaseCue(targetViewerLane: GoalballLane, speedMultiplier = 1): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const pan = LANE_STEREO_PAN[targetViewerLane];
    const dest = this.routePanned(ctx, pan, 0.3);

    if (this.noiseBuffer) {
      const whoosh = ctx.createBufferSource();
      whoosh.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(420, now);
      bp.frequency.exponentialRampToValueAtTime(1600 + Math.min(800, speedMultiplier * 250), now + 0.12);
      bp.Q.value = 1.4;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.22, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      whoosh.connect(bp);
      bp.connect(g);
      g.connect(dest);
      whoosh.start(now, Math.random() * 0.4, 0.17);
    }

    this.playLaneSignature(targetViewerLane, 1.05, pan);
  }

  /**
   * Distant launch cue for incoming opponent throws and serves.
   * Always accepts the lane in the RECEIVER'S perspective so Left/Right stereo is never mirrored!
   */
  public playIncomingThrowCue(viewerTargetLane: GoalballLane, speedMultiplier = 1): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const pan = LANE_STEREO_PAN[viewerTargetLane];
    const dest = this.routePanned(ctx, pan, 0.52);

    if (this.noiseBuffer) {
      const whoosh = ctx.createBufferSource();
      whoosh.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(340, now);
      bp.frequency.exponentialRampToValueAtTime(1080 + Math.min(500, speedMultiplier * 160), now + 0.14);
      bp.Q.value = 1.6;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.14, now + 0.016);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
      whoosh.connect(bp);
      bp.connect(g);
      g.connect(dest);
      whoosh.start(now, Math.random() * 0.4, 0.19);
    }

    // Immediate lane signature on the receiver's side telegraphs Left / Center / Right from launch
    this.playLaneSignature(viewerTargetLane, 0.78, pan);
  }

  private playWallKnock(ctx: AudioContext, pan: number): void {
    const now = ctx.currentTime;
    const dest = this.routePanned(ctx, pan, 0.35);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(88, now + 0.075);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.2, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.095);
  }

  public resetRallyTracking(): void {
    this.lastPulseTime = 0;
    this.lastZone = null;
    this.lastWallSide = null;
  }

  private playMiddleCrossPing(ctx: AudioContext, dest: AudioNode): void {
    const now = ctx.currentTime;
    // Resonant double wood-block tap marking center line crossing
    [0, 0.06].forEach((offset, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + offset;
      osc.frequency.setValueAtTime(i === 0 ? 720 : 580, t);
      osc.frequency.exponentialRampToValueAtTime(i === 0 ? 540 : 460, t + 0.065);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.09, t + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.075);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(t);
      osc.stop(t + 0.085);
    });
  }

  /** Crisp court sneaker slide + subtle directional pitch cue on W/A/S/D or 1-finger swipe */
  public playMoveCue(direction: GoalballDirection, pan: number): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const dest = this.routePanned(ctx, pan, 0.22);

    // Subtle court friction slide
    const slide = ctx.createBufferSource();
    slide.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(direction === 'up' ? 1400 : direction === 'down' ? 750 : 1050, now);
    bp.Q.value = 3.2;
    const slideGain = ctx.createGain();
    slideGain.gain.setValueAtTime(0.001, now);
    slideGain.gain.linearRampToValueAtTime(0.09, now + 0.01);
    slideGain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    slide.connect(bp);
    bp.connect(slideGain);
    slideGain.connect(dest);
    slide.start(now, Math.random() * 0.5, 0.085);

    // Crisp directional orientation pip
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    const base =
      direction === 'up' ? 540 : direction === 'down' ? 280 : direction === 'left' ? 375 : 435;
    const end = direction === 'up' ? 680 : direction === 'down' ? 215 : base * 1.07;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(end, now + 0.06);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.072);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.082);
  }

  /** Heavy leather block thud + bright rising arena chime + crowd gasp/cheer scaling with speed */
  public playBlockSuccess(pan: number, speedMultiplier = 1): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dest = this.routePanned(ctx, pan, 0.45);

    // Deep impact thud (ball hitting defender torso/arms)
    const thud = ctx.createOscillator();
    const thudGain = ctx.createGain();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(190, now);
    thud.frequency.exponentialRampToValueAtTime(48, now + 0.16);
    thudGain.gain.setValueAtTime(0.001, now);
    thudGain.gain.linearRampToValueAtTime(0.38, now + 0.006);
    thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
    thud.connect(thudGain);
    thudGain.connect(dest);
    thud.start(now);
    thud.stop(now + 0.21);

    // Crisp leather slap transient
    if (this.noiseBuffer) {
      const slap = ctx.createBufferSource();
      slap.buffer = this.noiseBuffer;
      const lp = ctx.createBiquadFilter();
      lp.type = 'bandpass';
      lp.frequency.value = 1800;
      lp.Q.value = 1.1;
      const sg = ctx.createGain();
      sg.gain.setValueAtTime(0.001, now);
      sg.gain.linearRampToValueAtTime(0.24, now + 0.004);
      sg.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
      slap.connect(lp);
      lp.connect(sg);
      sg.connect(dest);
      slap.start(now, Math.random() * 0.4, 0.075);

      // Subtle short clap keeping spatial field clear for throw decision
      this.playCrowdApplause(0.45, 0.35);
    }

    // Brief arena whistle-chime confirmation
    const pitchBoost = 1 + Math.min(0.45, (speedMultiplier - 1) * 0.18);
    [523.25 * pitchBoost, 659.25 * pitchBoost].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.05;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.085, t + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(t);
      osc.stop(t + 0.2);
    });
  }

  /** Distinct hollow muffled whiff cue on early dive or wrong-lane miss */
  public playBlockMiss(pan: number): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dest = this.routePanned(ctx, pan, 0.28);

    [215, 148].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 460;
      const t = now + i * 0.068;
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.72, t + 0.095);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.11, t + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(dest);
      osc.start(t);
      osc.stop(t + 0.125);
    });
  }

  /** Authentic FM-modulated referee pea-whistle double-pip */
  public playServeWhistle(pan = 0): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dest = this.routePanned(ctx, pan, 0.6);

    [0, 0.14].forEach((offset, idx) => {
      const carrier = ctx.createOscillator();
      const mod = ctx.createOscillator();
      const modGain = ctx.createGain();
      const gain = ctx.createGain();
      const t = now + offset;
      const dur = idx === 0 ? 0.095 : 0.16;

      carrier.type = 'sine';
      carrier.frequency.setValueAtTime(2580, t);
      carrier.frequency.linearRampToValueAtTime(2740, t + dur);

      mod.type = 'sine';
      mod.frequency.setValueAtTime(42, t);
      modGain.gain.value = 95;
      mod.connect(modGain);
      modGain.connect(carrier.frequency);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.095, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);

      carrier.connect(gain);
      gain.connect(dest);
      carrier.start(t);
      mod.start(t);
      carrier.stop(t + dur + 0.02);
      mod.stop(t + dur + 0.02);
    });
  }

  /** Celebratory arena horn + crowd roar for viewer goal, or dramatic foghorn for opponent goal */
  public playGoal(forViewer: boolean): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dest = this.routePanned(ctx, 0, 0.72);

    if (forViewer) {
      // Bright stadium brass triad fanfare
      const notes = [392, 523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        filter.type = 'lowpass';
        filter.frequency.value = 1800;
        const t = now + i * 0.075;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.11, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(dest);
        osc.start(t);
        osc.stop(t + 0.58);
      });

      // Thunderous realistic stadium applause & cheering crowd
      this.playCrowdApplause(2.1, 1.25);
    } else {
      // Deep indoor arena buzzer + polite scattered applause for opponent score
      [146.83, 110].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        filter.type = 'lowpass';
        filter.frequency.value = 540;
        const t = now + i * 0.24;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.16, t + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.44);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(dest);
        osc.start(t);
        osc.stop(t + 0.46);
      });
      this.playCrowdApplause(1.2, 0.55);
    }
  }

  /** Rich stadium victory anthem or closing organ cadence */
  public playMatchEnd(won: boolean): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dest = this.routePanned(ctx, 0, 0.85);

    const chordSeq = won
      ? [
          [523.25, 659.25],
          [587.33, 783.99],
          [659.25, 987.77],
          [783.99, 1046.5, 1318.5],
        ]
      : [[392], [349.23], [311.13], [261.63]];

    chordSeq.forEach((notes, i) => {
      const t = now + i * 0.19;
      notes.forEach((freq) => {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = won ? 'sawtooth' : 'triangle';
        filter.type = 'lowpass';
        filter.frequency.value = won ? 1900 : 800;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(won ? 0.08 : 0.12, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.65);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(dest);
        osc.start(t);
        osc.stop(t + 0.68);
      });
    });

    // Standing ovation crowd applause at final whistle
    this.playCrowdApplause(won ? 3.1 : 1.9, won ? 1.35 : 0.72);
  }

  public playPauseCue(paused: boolean): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dest = this.routePanned(ctx, 0, 0.35);
    const freqs = paused ? [520, 360] : [360, 520];
    freqs.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.09;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.11, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(t);
      osc.stop(t + 0.16);
    });
  }

  /** Plays the 3 exact per-lane audio signatures in order: Left (-0.90), Center (0.0), Right (+0.90). */
  public playStereoTest(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.playLaneSignature(-1, 1.1, LANE_STEREO_PAN[-1]);
    window.setTimeout(() => this.playLaneSignature(0, 1.1, LANE_STEREO_PAN[0]), 460);
    window.setTimeout(() => this.playLaneSignature(1, 1.1, LANE_STEREO_PAN[1]), 920);
  }
}

export const goalballAudio = new GoalballAudioEngine();
