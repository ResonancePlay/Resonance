import React, { useEffect, useRef } from 'react';
import type { GoalballViewState } from '../../shared/games/goalball';
import { goalballAudio } from '../../utils/goalballAudio';

interface GoalballCourtCanvasProps {
  view: GoalballViewState;
  yourSeat: number;
  lastPulseSignalRef: React.MutableRefObject<{
    eventId: number;
    kind: string;
    pan: number;
    forYou: boolean;
  } | null>;
  onBallPositionTick?: (x: number, y: number) => void;
}

interface TrailPoint {
  x: number;
  y: number;
  life: number;
}

interface Ripple {
  x: number;
  y: number;
  radius: number;
  alpha: number;
  color: string;
  maxRadius: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
}

interface CrowdFlash {
  x: number;
  y: number;
  life: number;
  maxLife: number;
  radius: number;
}

/**
 * High-DPI perspective HTML5 Canvas renderer locked onto the photorealistic
 * packed Paralympic Goalball stadium (`goalball_arena_clean_1798455230320.jpg`).
 * Renders grounded realistic athletes with knee pads, jerseys, blackout eyeshades,
 * floor reflections, dynamic diving block poses, floating broadcast name tags,
 * and an unmistakable high-contrast golden-amber bell ball.
 */
export const GoalballCourtCanvas: React.FC<GoalballCourtCanvasProps> = ({
  view,
  lastPulseSignalRef,
  onBallPositionTick,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const viewRef = useRef(view);
  viewRef.current = view;
  const cbRef = useRef(onBallPositionTick);
  cbRef.current = onBallPositionTick;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const trail: TrailPoint[] = [];
    const ripples: Ripple[] = [];
    const particles: Particle[] = [];
    const crowdFlashes: CrowdFlash[] = [];
    let nextFlashTimer = 0.4;
    let shake = 0;
    let screenFlashAlpha = 0;
    let screenFlashColor = '#38BDF8';
    let ballSpin = 0;
    let lastHandledEventId = -1;
    let smoothPlayerX = viewRef.current.yourLane * 0.72;
    let smoothPlayerY =
      viewRef.current.yourDepth === 0 ? 0.04 : viewRef.current.yourDepth === 1 ? 0.095 : 0.15;
    let smoothOppX = viewRef.current.opponentLane * 0.72;
    let smoothOppY =
      viewRef.current.opponentDepth === 0
        ? 0.96
        : viewRef.current.opponentDepth === 1
          ? 0.905
          : 0.85;
    let renderBallX = viewRef.current.ballX;
    let renderBallY = viewRef.current.ballY;
    let ballHopPhase = 0;
    let oppDiveTimer = 0;
    let prevTime = performance.now();
    let rafId = 0;

    // Full-screen elongated perspective court filling the entire playable viewport:
    // maximizes vertical travel distance and wide lane separation across Left / Center / Right.
    const project = (cx: number, cy: number, W: number, H: number) => {
      const clampedY = Math.max(-0.04, Math.min(1.06, cy));
      const perspT = Math.pow(Math.max(0, clampedY), 0.82);
      const nearY = H * 0.91;
      const farY = H * 0.09;
      const sy = nearY + (farY - nearY) * perspT;
      const aspectRatio = W / Math.max(1, H);
      // Use generous horizontal width on both mobile portrait and wide desktop viewports
      const nearHalfW = Math.min(W * 0.47, aspectRatio > 1.2 ? W * 0.44 : W * 0.47);
      const farHalfW = Math.min(W * 0.30, aspectRatio > 1.2 ? W * 0.25 : W * 0.30);
      const halfW = nearHalfW + (farHalfW - nearHalfW) * perspT;
      const sx = W * 0.5 + cx * halfW;
      const scale = 1 - perspT * 0.44;
      return { sx, sy, scale, halfW };
    };

    const drawElongatedCourt = (
      W: number,
      H: number,
      activeLane: -1 | 0 | 1 | null,
      yourLane: -1 | 0 | 1,
      yourDefending: boolean
    ) => {
      // 1) Deep indoor stadium surround gradient
      const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
      bgGrad.addColorStop(0, '#040914');
      bgGrad.addColorStop(0.18, '#081224');
      bgGrad.addColorStop(0.55, '#071122');
      bgGrad.addColorStop(1, '#040914');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);

      // Soft overhead arena light bloom
      const lightBloom = ctx.createRadialGradient(W * 0.5, H * 0.36, 12, W * 0.5, H * 0.48, Math.max(W, H) * 0.65);
      lightBloom.addColorStop(0, 'rgba(56, 189, 248, 0.14)');
      lightBloom.addColorStop(0.55, 'rgba(14, 116, 144, 0.05)');
      lightBloom.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = lightBloom;
      ctx.fillRect(0, 0, W, H);

      const bl = project(-1, 0, W, H);
      const br = project(1, 0, W, H);
      const tl = project(-1, 1, W, H);
      const tr = project(1, 1, W, H);

      // Outer wooden safety apron border
      const apronPad = 0.09;
      const abl = project(-1 - apronPad, -0.025, W, H);
      const abr = project(1 + apronPad, -0.025, W, H);
      const atl = project(-1 - apronPad, 1.025, W, H);
      const atr = project(1 + apronPad, 1.025, W, H);
      ctx.fillStyle = '#0F1B33';
      ctx.beginPath();
      ctx.moveTo(abl.sx, abl.sy);
      ctx.lineTo(abr.sx, abr.sy);
      ctx.lineTo(atr.sx, atr.sy);
      ctx.lineTo(atl.sx, atl.sy);
      ctx.closePath();
      ctx.fill();

      // 2) Main elongated matte royal-blue Goalball court surface
      const courtGrad = ctx.createLinearGradient(0, tl.sy, 0, bl.sy);
      courtGrad.addColorStop(0, '#0C3B7A');
      courtGrad.addColorStop(0.35, '#0F4C97');
      courtGrad.addColorStop(0.7, '#0D4285');
      courtGrad.addColorStop(1, '#092F62');
      ctx.fillStyle = courtGrad;
      ctx.beginPath();
      ctx.moveTo(bl.sx, bl.sy);
      ctx.lineTo(br.sx, br.sy);
      ctx.lineTo(tr.sx, tr.sy);
      ctx.lineTo(tl.sx, tl.sy);
      ctx.closePath();
      ctx.fill();

      // 3) Subtle 3-lane corridor floor bands (Left / Center / Right) for instant spatial reading
      const laneBounds: Array<{ lane: -1 | 0 | 1; x0: number; x1: number; tint: string; activeTint: string }> = [
        {
          lane: -1,
          x0: -1,
          x1: -0.36,
          tint: 'rgba(56, 189, 248, 0.055)',
          activeTint: 'rgba(56, 189, 248, 0.20)',
        },
        {
          lane: 0,
          x0: -0.36,
          x1: 0.36,
          tint: 'rgba(248, 250, 252, 0.04)',
          activeTint: 'rgba(248, 250, 252, 0.16)',
        },
        {
          lane: 1,
          x0: 0.36,
          x1: 1,
          tint: 'rgba(251, 191, 36, 0.055)',
          activeTint: 'rgba(251, 191, 36, 0.20)',
        },
      ];
      for (const lb of laneBounds) {
        const p00 = project(lb.x0, 0, W, H);
        const p10 = project(lb.x1, 0, W, H);
        const p11 = project(lb.x1, 1, W, H);
        const p01 = project(lb.x0, 1, W, H);
        const isActive = activeLane === lb.lane;
        ctx.fillStyle = isActive ? lb.activeTint : lb.tint;
        ctx.beginPath();
        ctx.moveTo(p00.sx, p00.sy);
        ctx.lineTo(p10.sx, p10.sy);
        ctx.lineTo(p11.sx, p11.sy);
        ctx.lineTo(p01.sx, p01.sy);
        ctx.closePath();
        ctx.fill();

        // Highlight player's defended lane pad inside near crease
        if (yourDefending && yourLane === lb.lane) {
          const d00 = project(lb.x0, 0, W, H);
          const d10 = project(lb.x1, 0, W, H);
          const d11 = project(lb.x1, 0.22, W, H);
          const d01 = project(lb.x0, 0.22, W, H);
          ctx.fillStyle = 'rgba(56, 189, 248, 0.24)';
          ctx.beginPath();
          ctx.moveTo(d00.sx, d00.sy);
          ctx.lineTo(d10.sx, d10.sy);
          ctx.lineTo(d11.sx, d11.sy);
          ctx.lineTo(d01.sx, d01.sy);
          ctx.closePath();
          ctx.fill();
        }
      }

      // 4) Crisp dashed lane corridor dividers at x = -0.36 and x = +0.36
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([7, 9]);
      for (const divX of [-0.36, 0.36]) {
        const dNear = project(divX, 0, W, H);
        const dFar = project(divX, 1, W, H);
        ctx.beginPath();
        ctx.moveTo(dNear.sx, dNear.sy);
        ctx.lineTo(dFar.sx, dFar.sy);
        ctx.stroke();
      }
      ctx.restore();

      // Subtle tactile lane center-line ticks inside both goal areas
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.lineWidth = 2;
      for (const cx of [-0.72, 0, 0.72]) {
        const n0 = project(cx, 0.015, W, H);
        const n1 = project(cx, 0.075, W, H);
        ctx.beginPath();
        ctx.moveTo(n0.sx, n0.sy);
        ctx.lineTo(n1.sx, n1.sy);
        ctx.stroke();

        const f0 = project(cx, 0.925, W, H);
        const f1 = project(cx, 0.985, W, H);
        ctx.beginPath();
        ctx.moveTo(f0.sx, f0.sy);
        ctx.lineTo(f1.sx, f1.sy);
        ctx.stroke();
      }

      // 5) Authentic Paralympic horizontal zone markings
      const drawCourtLine = (cy: number, width: number, alpha = 0.85) => {
        const l = project(-1, cy, W, H);
        const r = project(1, cy, W, H);
        ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
        ctx.lineWidth = width;
        ctx.beginPath();
        ctx.moveTo(l.sx, l.sy);
        ctx.lineTo(r.sx, r.sy);
        ctx.stroke();
      };
      drawCourtLine(0, 3.2, 0.95); // Near goal line
      drawCourtLine(0.16, 2.0, 0.72); // Near team orientation line
      drawCourtLine(0.33, 1.8, 0.65); // Near high-ball line
      drawCourtLine(0.5, 2.4, 0.88); // Center line
      drawCourtLine(0.67, 1.6, 0.6); // Far high-ball line
      drawCourtLine(0.84, 1.6, 0.68); // Far team orientation line
      drawCourtLine(1, 2.8, 0.95); // Far goal line

      // Center court circle marker
      const cc = project(0, 0.5, W, H);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(cc.sx, cc.sy, cc.halfW * 0.22, 18 * cc.scale, 0, 0, Math.PI * 2);
      ctx.stroke();

      // 6) Crisp white sideline borders
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(bl.sx, bl.sy);
      ctx.lineTo(tl.sx, tl.sy);
      ctx.moveTo(br.sx, br.sy);
      ctx.lineTo(tr.sx, tr.sy);
      ctx.stroke();

      // 7) Far Goal Frame & Net (opponent end)
      const gH = Math.max(26, H * 0.056);
      ctx.save();
      ctx.fillStyle = 'rgba(2, 6, 23, 0.36)';
      ctx.fillRect(tl.sx, tl.sy - gH, tr.sx - tl.sx, gH);
      // Net mesh lines
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.24)';
      ctx.lineWidth = 1;
      const netCols = 14;
      for (let i = 1; i < netCols; i++) {
        const nx = tl.sx + ((tr.sx - tl.sx) * i) / netCols;
        ctx.beginPath();
        ctx.moveTo(nx, tl.sy - gH);
        ctx.lineTo(nx, tl.sy);
        ctx.stroke();
      }
      for (let j = 1; j < 4; j++) {
        const ny = tl.sy - (gH * j) / 4;
        ctx.beginPath();
        ctx.moveTo(tl.sx, ny);
        ctx.lineTo(tr.sx, ny);
        ctx.stroke();
      }
      // Brushed-aluminum goalposts & crossbar
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(tl.sx, tl.sy);
      ctx.lineTo(tl.sx, tl.sy - gH);
      ctx.lineTo(tr.sx, tl.sy - gH);
      ctx.lineTo(tr.sx, tr.sy);
      ctx.stroke();
      ctx.restore();

      // 8) Subtle near goal-post ticks (player end)
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.78)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(bl.sx, bl.sy - 8);
      ctx.lineTo(bl.sx, bl.sy + 14);
      ctx.moveTo(br.sx, br.sy - 8);
      ctx.lineTo(br.sx, br.sy + 14);
      ctx.stroke();
    };

    const spawnBurst = (sx: number, sy: number, color: string, count: number, power = 160) => {
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
        const speed = power * (0.4 + Math.random() * 0.75);
        particles.push({
          x: sx,
          y: sy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 40,
          size: 2.5 + Math.random() * 4.2,
          life: 0,
          maxLife: 0.35 + Math.random() * 0.42,
          color,
        });
      }
    };

    const spawnConfetti = (W: number, H: number) => {
      const palette = ['#FBBF24', '#38BDF8', '#2DC4B6', '#F8FAFC', '#FB7185'];
      for (let i = 0; i < 46; i++) {
        particles.push({
          x: W * (0.14 + Math.random() * 0.72),
          y: H * (0.18 + Math.random() * 0.25),
          vx: (Math.random() - 0.5) * 280,
          vy: -150 - Math.random() * 140,
          size: 4 + Math.random() * 5,
          life: 0,
          maxLife: 1.0 + Math.random() * 0.7,
          color: palette[i % palette.length],
        });
      }
    };

    const drawAthlete = (
      sx: number,
      sy: number,
      scale: number,
      now: number,
      opts: {
        jerseyDark: string;
        jerseyMain: string;
        jerseyRim: string;
        trimColor: string;
        skinColor: string;
        skinShadow: string;
        hairColor: string;
        shortsColor: string;
        number: string;
        diving: boolean;
        cooldown: boolean;
        isYou: boolean;
      }
    ) => {
      const {
        jerseyDark,
        jerseyMain,
        jerseyRim,
        trimColor,
        skinColor,
        skinShadow,
        hairColor,
        shortsColor,
        number,
        diving,
        cooldown,
        isYou,
      } = opts;

      const s = scale * 1.12;
      const breathe = diving ? 0 : Math.sin(now / 320 + (isYou ? 0 : 1.7)) * 2.2 * s;

      ctx.save();
      ctx.translate(sx, sy);

      // 1) Glossy royal-blue court reflection (subtle vertical mirror)
      const reflGrad = ctx.createLinearGradient(0, 2 * s, 0, (diving ? 18 : 34) * s);
      reflGrad.addColorStop(0, isYou ? 'rgba(56, 189, 248, 0.24)' : 'rgba(251, 146, 60, 0.24)');
      reflGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = reflGrad;
      ctx.beginPath();
      ctx.ellipse(0, 12 * s, (diving ? 58 : 32) * s, (diving ? 12 : 18) * s, 0, 0, Math.PI * 2);
      ctx.fill();

      // 2) Crisp ambient ground contact shadow
      ctx.fillStyle = 'rgba(2, 6, 18, 0.56)';
      ctx.beginPath();
      ctx.ellipse(0, 5 * s, (diving ? 68 : 38) * s, 9.5 * s, 0, 0, Math.PI * 2);
      ctx.fill();

      // 3) Subtle real-life floor mark only when diving or recovering from miss
      if (cooldown) {
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.45)';
        ctx.lineWidth = Math.max(1.5, 2 * s);
        ctx.beginPath();
        ctx.ellipse(0, 4 * s, 40 * s, 10 * s, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      const activeDark = cooldown ? '#7F1D1D' : jerseyDark;
      const activeMain = cooldown ? '#DC2626' : jerseyMain;
      const activeRim = cooldown ? '#FCA5A5' : jerseyRim;

      if (diving) {
        // Subtle court dust puff beneath horizontal dive
        const dustGrad = ctx.createRadialGradient(0, -6 * s, 6 * s, 0, -6 * s, 66 * s);
        dustGrad.addColorStop(0, 'rgba(255, 255, 255, 0.22)');
        dustGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = dustGrad;
        ctx.beginPath();
        ctx.ellipse(0, -4 * s, 66 * s, 20 * s, 0, 0, Math.PI * 2);
        ctx.fill();

        // Trailing sneakers & socks (left side)
        ctx.fillStyle = '#F8FAFC';
        ctx.beginPath();
        ctx.roundRect(-72 * s, -12 * s, 14 * s, 10 * s, 4 * s);
        ctx.roundRect(-69 * s, -22 * s, 14 * s, 10 * s, 4 * s);
        ctx.fill();
        ctx.fillStyle = activeMain;
        ctx.fillRect(-62 * s, -12 * s, 5 * s, 8 * s);
        ctx.fillRect(-59 * s, -22 * s, 5 * s, 8 * s);

        // Athletic legs & black Goalball knee pads
        ctx.fillStyle = shortsColor;
        ctx.beginPath();
        ctx.roundRect(-60 * s, -16 * s, 42 * s, 11 * s, 5 * s);
        ctx.roundRect(-57 * s, -24 * s, 40 * s, 11 * s, 5 * s);
        ctx.fill();
        ctx.fillStyle = '#090D16';
        ctx.beginPath();
        ctx.ellipse(-42 * s, -12 * s, 6 * s, 5.5 * s, 0, 0, Math.PI * 2);
        ctx.fill();

        // Sculpted horizontal diving torso jersey
        const tg = ctx.createLinearGradient(-26 * s, -30 * s, 26 * s, -4 * s);
        tg.addColorStop(0, activeDark);
        tg.addColorStop(0.55, activeMain);
        tg.addColorStop(1, activeRim);
        ctx.fillStyle = tg;
        ctx.strokeStyle = 'rgba(255,255,255,0.55)';
        ctx.lineWidth = Math.max(1.2, 1.8 * s);
        ctx.beginPath();
        ctx.roundRect(-24 * s, -28 * s, 52 * s, 23 * s, 11 * s);
        ctx.fill();
        ctx.stroke();

        // Crisp jersey side stripe
        ctx.fillStyle = trimColor;
        ctx.fillRect(-16 * s, -20 * s, 34 * s, 4.5 * s);

        // Extended diving forearm + hand (right side)
        ctx.fillStyle = skinColor;
        ctx.beginPath();
        ctx.roundRect(22 * s, -23 * s, 40 * s, 10 * s, 5 * s);
        ctx.fill();
        ctx.fillStyle = skinShadow;
        ctx.beginPath();
        ctx.roundRect(24 * s, -16 * s, 36 * s, 5 * s, 2.5 * s);
        ctx.fill();
        // Open blocking palm & wrist wrap
        ctx.fillStyle = '#F8FAFC';
        ctx.fillRect(52 * s, -23 * s, 5 * s, 10 * s);
        ctx.fillStyle = skinColor;
        ctx.beginPath();
        ctx.ellipse(63 * s, -18 * s, 6.5 * s, 5.5 * s, 0, 0, Math.PI * 2);
        ctx.fill();

        // Head + hair + authentic Paralympic blackout eyeshade
        const hx = 10 * s;
        const hy = -34 * s;
        ctx.fillStyle = skinColor;
        ctx.beginPath();
        ctx.arc(hx, hy, 11.5 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = hairColor;
        ctx.beginPath();
        ctx.arc(hx, hy - 2 * s, 11.5 * s, Math.PI, Math.PI * 2);
        ctx.fill();
        // Blackout eyeshades + strap
        ctx.fillStyle = '#020617';
        ctx.beginPath();
        ctx.roundRect(hx - 11.5 * s, hy - 2 * s, 23 * s, 6.5 * s, 3 * s);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.45)';
        ctx.lineWidth = Math.max(0.8, 1 * s);
        ctx.stroke();

        // Keep diving athlete unobstructed without floating pill tags
      } else {
        // Athletic crouched Goalball defensive stance (facing opponent / camera!)
        const b = breathe;

        // Left & right court sneakers with bright white soles
        [-17, 17].forEach((lx) => {
          ctx.fillStyle = '#0F172A';
          ctx.beginPath();
          ctx.roundRect((lx - 9) * s, -6 * s, 18 * s, 10 * s, 4 * s);
          ctx.fill();
          ctx.fillStyle = '#F8FAFC';
          ctx.beginPath();
          ctx.roundRect((lx - 9.5) * s, 0.5 * s, 19 * s, 3.8 * s, 2 * s);
          ctx.fill();
          ctx.fillStyle = trimColor;
          ctx.fillRect((lx - 5) * s, -4.5 * s, 10 * s, 2.5 * s);
        });

        // Lower legs / calves with skin shading
        ctx.fillStyle = skinShadow;
        ctx.beginPath();
        ctx.roundRect(-22 * s, -22 * s + b * 0.4, 12 * s, 19 * s, 5 * s);
        ctx.roundRect(10 * s, -22 * s + b * 0.4, 12 * s, 19 * s, 5 * s);
        ctx.fill();

        // Heavy-duty Goalball knee pads
        ctx.fillStyle = '#090D16';
        ctx.strokeStyle = 'rgba(255,255,255,0.28)';
        ctx.lineWidth = Math.max(1, 1.2 * s);
        ctx.beginPath();
        ctx.ellipse(-16 * s, -16 * s + b * 0.4, 7.5 * s, 6.5 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(16 * s, -16 * s + b * 0.4, 7.5 * s, 6.5 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Athletic shorts
        ctx.fillStyle = shortsColor;
        ctx.beginPath();
        ctx.roundRect(-25 * s, -36 * s + b * 0.6, 50 * s, 18 * s, 7 * s);
        ctx.fill();
        ctx.fillStyle = trimColor;
        ctx.fillRect(-25 * s, -33 * s + b * 0.6, 4 * s, 13 * s);
        ctx.fillRect(21 * s, -33 * s + b * 0.6, 4 * s, 13 * s);

        // Outstretched bent arms ready to intercept
        ctx.lineCap = 'round';
        ctx.strokeStyle = skinColor;
        ctx.lineWidth = Math.max(4, 9.5 * s);
        ctx.beginPath();
        ctx.moveTo(-24 * s, -54 * s + b);
        ctx.lineTo(-37 * s, -37 * s + b * 0.7);
        ctx.lineTo(-44 * s, -29 * s + b * 0.6);
        ctx.moveTo(24 * s, -54 * s + b);
        ctx.lineTo(37 * s, -37 * s + b * 0.7);
        ctx.lineTo(44 * s, -29 * s + b * 0.6);
        ctx.stroke();

        // Wrist wraps & palms
        [-44, 44].forEach((hx) => {
          ctx.fillStyle = '#F8FAFC';
          ctx.beginPath();
          ctx.arc(hx * s, -31 * s + b * 0.6, 5 * s, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = skinColor;
          ctx.beginPath();
          ctx.arc(hx * s, -27 * s + b * 0.6, 5.2 * s, 0, Math.PI * 2);
          ctx.fill();
        });

        // Sculpted athletic jersey torso with stadium shading
        const torsoGrad = ctx.createLinearGradient(-26 * s, -62 * s + b, 26 * s, -30 * s + b);
        torsoGrad.addColorStop(0, activeDark);
        torsoGrad.addColorStop(0.5, activeMain);
        torsoGrad.addColorStop(1, activeRim);
        ctx.fillStyle = torsoGrad;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.lineWidth = Math.max(1.2, 1.8 * s);
        ctx.beginPath();
        ctx.moveTo(-22 * s, -62 * s + b);
        ctx.quadraticCurveTo(0, -67 * s + b, 22 * s, -62 * s + b);
        ctx.lineTo(29 * s, -52 * s + b);
        ctx.lineTo(22 * s, -32 * s + b * 0.6);
        ctx.lineTo(-22 * s, -32 * s + b * 0.6);
        ctx.lineTo(-29 * s, -52 * s + b);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Jersey sleeves & collar trim
        ctx.fillStyle = trimColor;
        ctx.beginPath();
        ctx.moveTo(-9 * s, -64 * s + b);
        ctx.lineTo(0, -56 * s + b);
        ctx.lineTo(9 * s, -64 * s + b);
        ctx.closePath();
        ctx.fill();

        // Jersey number (crisp white athletic print)
        ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
        ctx.font = `800 ${Math.max(11, Math.round(16 * s))}px system-ui, -apple-system, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(number, 0, -45 * s + b * 0.8);

        // Neck
        ctx.fillStyle = skinShadow;
        ctx.beginPath();
        ctx.roundRect(-6 * s, -69 * s + b, 12 * s, 9 * s, 3 * s);
        ctx.fill();

        // Head + ears + hair + blackout eyeshade
        const hy = -77 * s + b;
        ctx.fillStyle = skinColor;
        ctx.beginPath();
        ctx.arc(-12 * s, hy + 1 * s, 3.2 * s, 0, Math.PI * 2);
        ctx.arc(12 * s, hy + 1 * s, 3.2 * s, 0, Math.PI * 2);
        ctx.fill();

        const headGrad = ctx.createRadialGradient(-4 * s, hy - 4 * s, 2 * s, 0, hy, 14 * s);
        headGrad.addColorStop(0, '#F3D7B6');
        headGrad.addColorStop(0.65, skinColor);
        headGrad.addColorStop(1, skinShadow);
        ctx.fillStyle = headGrad;
        ctx.beginPath();
        ctx.arc(0, hy, 13 * s, 0, Math.PI * 2);
        ctx.fill();

        // Hair cap
        ctx.fillStyle = hairColor;
        ctx.beginPath();
        ctx.arc(0, hy - 2 * s, 13.2 * s, Math.PI * 0.98, Math.PI * 2.02);
        ctx.fill();

        // Iconic Paralympic blackout eyeshade
        ctx.fillStyle = '#020617';
        ctx.beginPath();
        ctx.roundRect(-13 * s, hy - 2.5 * s, 26 * s, 7.5 * s, 3.5 * s);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.lineWidth = Math.max(0.8, 1.1 * s);
        ctx.stroke();

        // Eyeshade lens specular shine
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.beginPath();
        ctx.roundRect(-8 * s, hy - 1 * s, 16 * s, 2 * s, 1 * s);
        ctx.fill();

        // Keep standing athlete pure and broadcast-clean (no cartoon floating pill tags)
      }

      ctx.restore();
    };

    const drawBellBall = (sx: number, sy: number, scale: number, speedMult: number) => {
      // Generous radius floor guarantees unmistakable visibility even at the far goal
      const r = Math.max(12, 24 * scale);

      // Glossy royal-blue floor reflection directly below ball
      const reflGrad = ctx.createRadialGradient(sx, sy + r * 1.15, 2, sx, sy + r * 1.15, r * 1.35);
      reflGrad.addColorStop(0, speedMult >= 2.2 ? 'rgba(251, 146, 60, 0.36)' : 'rgba(253, 224, 71, 0.35)');
      reflGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = reflGrad;
      ctx.beginPath();
      ctx.ellipse(sx, sy + r * 1.15, r * 1.35, r * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();

      // Ground contact shadow
      ctx.fillStyle = 'rgba(2, 6, 18, 0.62)';
      ctx.beginPath();
      ctx.ellipse(sx, sy + r * 0.8, r * 1.1, r * 0.36, 0, 0, Math.PI * 2);
      ctx.fill();

      // High-visibility luminous contrast aura (amber/gold → fiery orange-red at high speed)
      const haloColor =
        speedMult >= 2.2
          ? 'rgba(249, 115, 22, 0.68)'
          : speedMult >= 1.55
            ? 'rgba(250, 204, 21, 0.62)'
            : 'rgba(254, 240, 138, 0.58)';
      const halo = ctx.createRadialGradient(sx, sy, r * 0.45, sx, sy, r * 2.25);
      halo.addColorStop(0, haloColor);
      halo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(sx, sy, r * 2.25, 0, Math.PI * 2);
      ctx.fill();

      // High-contrast sunlit gold/white rubber Goalball (pops sharply on deep royal-blue court!)
      ctx.save();
      ctx.translate(sx, sy);

      const ballGrad = ctx.createRadialGradient(-r * 0.32, -r * 0.35, r * 0.1, 0, 0, r);
      if (speedMult >= 2.2) {
        ballGrad.addColorStop(0, '#FFFFFF');
        ballGrad.addColorStop(0.28, '#FDE047');
        ballGrad.addColorStop(0.68, '#F97316');
        ballGrad.addColorStop(1, '#991B1B');
      } else {
        ballGrad.addColorStop(0, '#FFFFFF');
        ballGrad.addColorStop(0.32, '#FEF08A');
        ballGrad.addColorStop(0.72, '#F59E0B');
        ballGrad.addColorStop(1, '#92400E');
      }

      ctx.fillStyle = ballGrad;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();

      // Crisp dark outline separates ball sharply against both blue court & white markings
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.78)';
      ctx.lineWidth = Math.max(1.5, r * 0.085);
      ctx.stroke();

      // Rotating seams & authentic Goalball acoustic bell holes
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.96, 0, Math.PI * 2);
      ctx.clip();

      ctx.rotate(ballSpin);
      ctx.strokeStyle = 'rgba(120, 53, 15, 0.42)';
      ctx.lineWidth = Math.max(1.2, r * 0.085);
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.44, r * 0.98, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-r, 0);
      ctx.lineTo(r, 0);
      ctx.stroke();

      // Acoustic bell holes
      ctx.fillStyle = '#0F172A';
      [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5].forEach((a) => {
        ctx.beginPath();
        ctx.arc(
          Math.cos(a) * r * 0.48,
          Math.sin(a) * r * 0.48,
          Math.max(1.6, r * 0.115),
          0,
          Math.PI * 2
        );
        ctx.fill();
      });
      ctx.restore();

      // Crisp overhead stadium specular highlight
      ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
      ctx.beginPath();
      ctx.ellipse(-r * 0.3, -r * 0.34, r * 0.28, r * 0.15, -0.52, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    };

    const drawLoop = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.004, (now - prevTime) / 1000));
      prevTime = now;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const W = Math.max(320, rect.width);
      const H = Math.max(200, rect.height);
      if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, W, H);

      const v = viewRef.current;

      // On ready state, showcase the gleaming golden ball prominently at center court
      let targetBx = v.phase === 'ready' ? 0 : v.ballX;
      let targetBy = v.phase === 'ready' ? 0.5 : v.ballY;

      if (v.phase === 'playing') {
        if (v.youHavePossession || v.opponentHasPossession) {
          // Ball is held securely during post-block micro-pause possession (no auto-throw!)
          targetBx = v.ballX;
          targetBy = v.ballY;
          renderBallX += (targetBx - renderBallX) * Math.min(1, dt * 20);
          renderBallY += (targetBy - renderBallY) * Math.min(1, dt * 20);
          ballHopPhase = 0;
          trail.length = 0;
        } else {
          const elapsed = Math.min(0.12, Math.max(0, (Date.now() - v.updatedAt) / 1000));
          targetBx = v.ballX + v.ballVx * elapsed;
          targetBy = v.ballY + v.ballVy * elapsed;
          if (targetBx < -0.96) targetBx = -0.96 + (-0.96 - targetBx);
          if (targetBx > 0.96) targetBx = 0.96 - (targetBx - 0.96);
          targetBy = Math.max(0, Math.min(1, targetBy));

          // Snap immediately on serve/reset teleports; otherwise blend silky-smooth at 60fps
          const jumpDist = Math.hypot(targetBx - renderBallX, targetBy - renderBallY);
          if (jumpDist > 0.35) {
            renderBallX = targetBx;
            renderBallY = targetBy;
            trail.length = 0;
          } else {
            const lerp = Math.min(1, dt * 22);
            renderBallX += (targetBx - renderBallX) * lerp;
            renderBallY += (targetBy - renderBallY) * lerp;
          }

          ballSpin += dt * (4.8 + v.speedMultiplier * 5.6) * (v.ballVy < 0 ? 1 : -1);
          ballHopPhase += dt * (7.2 + v.speedMultiplier * 2.5);

          const pulsed = goalballAudio.tickBallSound(
            renderBallX,
            renderBallY,
            v.ballVy,
            v.speedMultiplier,
            v.ballTargetLane
          );
          if (pulsed) {
            const bp = project(renderBallX, renderBallY, W, H);
            const ringColor =
              v.ballVy < 0
                ? v.ballTargetLane === -1
                  ? 'rgba(56, 189, 248, 0.9)'
                  : v.ballTargetLane === 1
                    ? 'rgba(251, 191, 36, 0.95)'
                    : 'rgba(241, 245, 249, 0.88)'
                : 'rgba(226, 232, 240, 0.55)';
            ripples.push({
              x: bp.sx,
              y: bp.sy,
              radius: 14 * bp.scale,
              maxRadius: 112 * bp.scale,
              alpha: v.ballVy < 0 ? 0.85 : 0.45,
              color: ringColor,
            });
          }

          trail.push({ x: renderBallX, y: renderBallY, life: 1 });
          if (trail.length > 26) trail.shift();
        }
      } else {
        renderBallX = targetBx;
        renderBallY = targetBy;
        ballHopPhase = 0;
        trail.length = 0;
        // Subtle gentle ambient spin at center court on ready screen
        if (v.phase === 'ready') {
          ballSpin += dt * 0.65;
        }
      }

      const bx = renderBallX;
      const by = renderBallY;
      cbRef.current?.(bx, by);

      // Smooth defender glide animations matched exactly to engine LANE_TO_X (±0.72) & DEPTH_FROM_GOAL_Y
      const targetPX = v.yourLane * 0.72;
      const targetPY = v.yourDepth === 0 ? 0.04 : v.yourDepth === 1 ? 0.095 : 0.15;
      smoothPlayerX += (targetPX - smoothPlayerX) * Math.min(1, dt * 16);
      smoothPlayerY += (targetPY - smoothPlayerY) * Math.min(1, dt * 16);

      const targetOX = v.opponentLane * 0.72;
      const targetOY = v.opponentDepth === 0 ? 0.96 : v.opponentDepth === 1 ? 0.905 : 0.85;
      smoothOppX += (targetOX - smoothOppX) * Math.min(1, dt * 12);
      smoothOppY += (targetOY - smoothOppY) * Math.min(1, dt * 12);

      // Juice effects on server/engine events
      const ev = lastPulseSignalRef.current;
      if (ev && ev.eventId !== lastHandledEventId) {
        lastHandledEventId = ev.eventId;
        if (ev.kind === 'block-success') {
          const bp = project(bx, by, W, H);
          shake = 7 + Math.min(6, v.speedMultiplier * 2);
          screenFlashColor = ev.forYou ? '#2DC4B6' : '#F59E0B';
          screenFlashAlpha = ev.forYou ? 0.2 : 0.12;
          if (!ev.forYou) {
            oppDiveTimer = 0.42;
          }
          ripples.push({
            x: bp.sx,
            y: bp.sy,
            radius: 16,
            maxRadius: 155,
            alpha: 0.95,
            color: ev.forYou ? 'rgba(153, 246, 228, 0.95)' : 'rgba(253, 230, 138, 0.95)',
          });
          spawnBurst(bp.sx, bp.sy, ev.forYou ? '#5EEAD4' : '#FBBF24', 22, 220);
        } else if (ev.kind === 'block-miss') {
          shake = 4;
          screenFlashColor = '#EF4444';
          screenFlashAlpha = 0.15;
        } else if (ev.kind === 'goal') {
          shake = 10;
          screenFlashColor = ev.forYou ? '#38BDF8' : '#F59E0B';
          screenFlashAlpha = 0.26;
          if (ev.forYou) spawnConfetti(W, H);
        } else if (ev.kind === 'win') {
          shake = 12;
          if (ev.forYou) {
            screenFlashColor = '#2DC4B6';
            screenFlashAlpha = 0.3;
            spawnConfetti(W, H);
            spawnConfetti(W, H);
          }
        }
      }

      // Subtle camera shake
      if (shake > 0.2) {
        ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
        shake *= Math.pow(0.05, dt);
      } else {
        shake = 0;
      }

      // Render the full-screen elongated Goalball court and active lane corridor
      const activeBallLane =
        v.phase === 'playing' && !v.youHavePossession && !v.opponentHasPossession
          ? v.ballTargetLane
          : null;
      drawElongatedCourt(W, H, activeBallLane, v.yourLane, v.yourDefending);

      // Subtle predicted lane trajectory guide from ball toward its destination lane
      if (v.phase === 'playing' && !v.youHavePossession && !v.opponentHasPossession && Math.abs(v.ballVy) > 0.01) {
        const destY = v.ballVy < 0 ? 0.04 : 0.96;
        const destX = v.ballTargetLane * 0.72;
        const pStart = project(bx, by, W, H);
        const pEnd = project(destX, destY, W, H);
        ctx.save();
        ctx.strokeStyle =
          v.ballTargetLane === -1
            ? 'rgba(56, 189, 248, 0.34)'
            : v.ballTargetLane === 1
              ? 'rgba(251, 191, 36, 0.34)'
              : 'rgba(241, 245, 249, 0.28)';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([8, 10]);
        ctx.beginPath();
        ctx.moveTo(pStart.sx, pStart.sy);
        ctx.lineTo(pEnd.sx, pEnd.sy);
        ctx.stroke();
        ctx.restore();
      }

      // Subtle distant arena camera flashes along top bleachers
      nextFlashTimer -= dt;
      if (nextFlashTimer <= 0) {
        nextFlashTimer = 0.35 + Math.random() * 0.85;
        const fx = W * (0.06 + Math.random() * 0.88);
        const fy = H * (0.02 + Math.random() * 0.065);
        crowdFlashes.push({ x: fx, y: fy, life: 0, maxLife: 0.2 + Math.random() * 0.14, radius: 4 + Math.random() * 5 });
      }
      for (let i = crowdFlashes.length - 1; i >= 0; i--) {
        const cf = crowdFlashes[i];
        cf.life += dt;
        if (cf.life >= cf.maxLife) {
          crowdFlashes.splice(i, 1);
          continue;
        }
        const a = Math.sin((cf.life / cf.maxLife) * Math.PI) * 0.7;
        const fg = ctx.createRadialGradient(cf.x, cf.y, 0.5, cf.x, cf.y, cf.radius);
        fg.addColorStop(0, `rgba(255, 255, 255, ${a.toFixed(2)})`);
        fg.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.arc(cf.x, cf.y, cf.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw subtle expanding acoustic wave ring on court when ball bounces/rings
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.radius += (rp.maxRadius - rp.radius) * Math.min(1, dt * 6);
        rp.alpha -= dt * 1.5;
        if (rp.alpha <= 0.02) {
          ripples.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = rp.color.replace(/[\d.]+\)$/, `${Math.max(0, rp.alpha * 0.45).toFixed(2)})`);
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.ellipse(rp.x, rp.y + 8, rp.radius, rp.radius * 0.26, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Subtle tactile defending lane highlight / possession aura on near crease
      if (v.phase === 'playing' || v.phase === 'serving') {
        const laneCenter = project(smoothPlayerX, 0.12, W, H);
        if (v.youHavePossession) {
          const pulse = 0.45 + 0.35 * Math.sin(now / 140);
          const color = v.canThrow
            ? `rgba(251, 191, 36, ${pulse.toFixed(2)})`
            : `rgba(45, 196, 182, ${pulse.toFixed(2)})`;
          ctx.strokeStyle = color;
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.ellipse(laneCenter.sx, laneCenter.sy + 10, 62 * laneCenter.scale, 18 * laneCenter.scale, 0, 0, Math.PI * 2);
          ctx.stroke();
        } else if (v.yourDefending) {
          ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
          ctx.strokeStyle = 'rgba(125, 211, 252, 0.52)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(laneCenter.sx, laneCenter.sy + 12, 56 * laneCenter.scale, 15 * laneCenter.scale, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }

      // Tapered luminous golden-amber ball motion trail
      if (trail.length > 2) {
        for (let i = 1; i < trail.length; i++) {
          const p0 = project(trail[i - 1].x, trail[i - 1].y, W, H);
          const p1 = project(trail[i].x, trail[i].y, W, H);
          const t = i / trail.length;
          ctx.strokeStyle =
            v.speedMultiplier >= 2.2
              ? `rgba(249, 115, 22, ${t * 0.7})`
              : `rgba(253, 224, 71, ${t * 0.65})`;
          ctx.lineWidth = Math.max(3, 30 * p1.scale * t);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(p0.sx, p0.sy);
          ctx.lineTo(p1.sx, p1.sy);
          ctx.stroke();
        }
      }

      // Draw far opponent athlete (vibrant crimson-orange championship kit)
      if (oppDiveTimer > 0) {
        oppDiveTimer = Math.max(0, oppDiveTimer - dt);
      }
      const oppProj = project(smoothOppX, smoothOppY, W, H);
      drawAthlete(oppProj.sx, oppProj.sy, oppProj.scale * 1.04, now, {
        jerseyDark: '#9A3412',
        jerseyMain: '#EA580C',
        jerseyRim: '#FBBF24',
        trimColor: '#FEF08A',
        skinColor: '#C68B59',
        skinShadow: '#9B633B',
        hairColor: '#1E140E',
        shortsColor: '#1E293B',
        number: '9',
        diving: oppDiveTimer > 0,
        cooldown: false,
        isYou: false,
      });

      // Depth-sort ball (with subtle natural rolling hop offset) and near player athlete cleanly
      const ballProj = project(bx, by, W, H);
      const flightHopFactor =
        v.phase === 'playing' && !v.youHavePossession && !v.opponentHasPossession
          ? Math.max(0.2, Math.min(1, v.ballVy < 0 ? by : 1 - by))
          : 0;
      const ballHopOffset =
        flightHopFactor > 0
          ? Math.abs(Math.sin(ballHopPhase)) * 12 * ballProj.scale * flightHopFactor
          : 0;
      const nearProj = project(smoothPlayerX, smoothPlayerY, W, H);

      const drawNearPlayer = () =>
        drawAthlete(nearProj.sx, nearProj.sy, nearProj.scale * 0.96, now, {
          jerseyDark: '#0369A1',
          jerseyMain: '#0EA5E9',
          jerseyRim: '#7DD3FC',
          trimColor: '#FDE047',
          skinColor: '#D4A373',
          skinShadow: '#A67549',
          hairColor: '#18181B',
          shortsColor: '#0F172A',
          number: '1',
          diving: v.yourDiveActive,
          cooldown: v.yourCooldownActive,
          isYou: true,
        });

      if (by > smoothPlayerY) {
        drawBellBall(ballProj.sx, ballProj.sy - ballHopOffset, ballProj.scale, v.speedMultiplier);
        drawNearPlayer();
      } else {
        drawNearPlayer();
        drawBellBall(ballProj.sx, ballProj.sy - ballHopOffset, ballProj.scale, v.speedMultiplier);
      }

      // Draw sparks & confetti
      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.life += dt;
        if (pt.life >= pt.maxLife) {
          particles.splice(i, 1);
          continue;
        }
        pt.vy += 380 * dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        const alpha = 1 - pt.life / pt.maxLife;
        ctx.fillStyle = pt.color;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Brief impact screen flash
      if (screenFlashAlpha > 0.01) {
        ctx.fillStyle = screenFlashColor;
        ctx.globalAlpha = screenFlashAlpha;
        ctx.fillRect(0, 0, W, H);
        ctx.globalAlpha = 1;
        screenFlashAlpha *= Math.pow(0.02, dt);
      }

      // Pure real-life stadium view: zero HUD bars overlapping the arena photography!
      ctx.restore();
      rafId = requestAnimationFrame(drawLoop);
    };

    rafId = requestAnimationFrame(drawLoop);
    return () => cancelAnimationFrame(rafId);
  }, [lastPulseSignalRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 w-full h-full"
    />
  );
};
