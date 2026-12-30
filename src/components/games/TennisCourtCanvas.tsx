import React, { useEffect, useRef } from 'react';
import type { TennisViewState } from '../../shared/games/tennis';

interface TennisCourtCanvasProps {
  view: TennisViewState;
  lastPulseSignalRef: React.MutableRefObject<{
    eventId: number;
    kind: string;
    forYou: boolean;
  } | null>;
}

interface TrailPoint {
  x: number;
  y: number;
  z: number;
}

interface Puff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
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
 * Pure, clutter-free Grand Slam perspective Canvas renderer aligned seamlessly over
 * `tennis_stadium_clean_1798456650654.jpg`. Renders sunlit realistic tennis players
 * with strung rackets & forehand/backhand/serve animations, an optic-yellow ball
 * with real parabolic height shadow, hard-court bounce puffs, and live crowd flashes.
 */
export const TennisCourtCanvas: React.FC<TennisCourtCanvasProps> = ({
  view,
  lastPulseSignalRef,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const viewRef = useRef(view);
  viewRef.current = view;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const trail: TrailPoint[] = [];
    const puffs: Puff[] = [];
    const flashes: CrowdFlash[] = [];
    let nextFlash = 0.5;
    let lastEventId = -1;
    let smoothPX = viewRef.current.yourX;
    let smoothPY = viewRef.current.yourY;
    let smoothOX = viewRef.current.opponentX;
    let smoothOY = viewRef.current.opponentY;
    let prev = performance.now();
    let rafId = 0;

    // Perspective mapping locked precisely to `tennis_stadium_clean_1798456650654.jpg`
    // Near baseline white line: y = 0.875*H, singles corners ~0.268..0.732*W
    // Net base: y ~ 0.642*H; Far baseline: y = 0.562*H, singles corners ~0.422..0.578*W
    const project = (cx: number, cy: number, cz: number, W: number, H: number) => {
      const clampedY = Math.max(-0.14, Math.min(1.12, cy));
      const normY = Math.max(0, Math.min(1, clampedY));
      const perspT = normY / (0.39 + normY * 0.61);
      const nearY = H * 0.87;
      const farY = H * 0.564;
      const groundY = nearY + (farY - nearY) * perspT;
      const nearHalfW = W * 0.232;
      const farHalfW = W * 0.078;
      const halfW = nearHalfW + (farHalfW - nearHalfW) * perspT;
      const sx = W * 0.5 + cx * halfW;
      const scale = 1 - perspT * 0.44;
      const liftPx = cz * H * 0.34 * scale;
      return { sx, sy: groundY - liftPx, groundY, scale };
    };

    const spawnPuff = (x: number, y: number, color: string, count: number) => {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 25 + Math.random() * 55;
        puffs.push({
          x,
          y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd * 0.45 - 18,
          r: 2 + Math.random() * 3.5,
          life: 0,
          maxLife: 0.28 + Math.random() * 0.22,
          color,
        });
      }
    };

    const drawRacket = (
      x: number,
      y: number,
      scale: number,
      angle: number,
      frameColor: string
    ) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      // Handle
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(-1.8 * scale, -2 * scale, 3.6 * scale, 16 * scale);
      // Shaft & frame
      ctx.strokeStyle = frameColor;
      ctx.lineWidth = Math.max(1.5, 2.6 * scale);
      ctx.beginPath();
      ctx.ellipse(0, -18 * scale, 9 * scale, 12.5 * scale, 0, 0, Math.PI * 2);
      ctx.stroke();
      // Subtle translucent string bed
      ctx.fillStyle = 'rgba(248, 250, 252, 0.25)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = Math.max(0.6, 0.7 * scale);
      ctx.beginPath();
      ctx.moveTo(-4 * scale, -29 * scale);
      ctx.lineTo(-4 * scale, -7 * scale);
      ctx.moveTo(4 * scale, -29 * scale);
      ctx.lineTo(4 * scale, -7 * scale);
      ctx.moveTo(-8.5 * scale, -18 * scale);
      ctx.lineTo(8.5 * scale, -18 * scale);
      ctx.stroke();
      ctx.restore();
    };

    const drawTennisPlayer = (
      sx: number,
      groundY: number,
      scale: number,
      now: number,
      opts: {
        shirt: string;
        shirtShadow: string;
        shorts: string;
        accent: string;
        skin: string;
        hair: string;
        racketColor: string;
        swinging: boolean;
        swingSide: 'forehand' | 'backhand' | 'serve';
        isYou: boolean;
      }
    ) => {
      const s = scale * 0.96;
      const idleBob = opts.swinging ? 0 : Math.sin(now / 300 + (opts.isYou ? 0 : 1.5)) * 1.8 * s;

      ctx.save();
      ctx.translate(sx, groundY);

      // Soft sunlit hard-court shadow angled slightly left-forward
      ctx.fillStyle = 'rgba(10, 24, 38, 0.42)';
      ctx.beginPath();
      ctx.ellipse(-6 * s, 3 * s, 26 * s, 7.5 * s, -0.06, 0, Math.PI * 2);
      ctx.fill();

      // Athletic sneakers
      [-11, 11].forEach((lx) => {
        ctx.fillStyle = '#F8FAFC';
        ctx.beginPath();
        ctx.roundRect((lx - 6.5) * s, -5 * s, 13 * s, 7.5 * s, 3 * s);
        ctx.fill();
        ctx.fillStyle = opts.accent;
        ctx.fillRect((lx - 4) * s, -3.5 * s, 8 * s, 2.2 * s);
      });

      // Legs
      ctx.fillStyle = opts.skin;
      ctx.beginPath();
      ctx.roundRect(-15 * s, -32 * s + idleBob * 0.3, 9.5 * s, 29 * s, 4 * s);
      ctx.roundRect(5.5 * s, -32 * s + idleBob * 0.3, 9.5 * s, 29 * s, 4 * s);
      ctx.fill();

      // Athletic tennis shorts / skirt trim
      ctx.fillStyle = opts.shorts;
      ctx.beginPath();
      ctx.roundRect(-17 * s, -48 * s + idleBob * 0.5, 34 * s, 19 * s, 6 * s);
      ctx.fill();

      // Sculpted polo/jersey torso
      const tg = ctx.createLinearGradient(-18 * s, -78 * s + idleBob, 18 * s, -44 * s + idleBob);
      tg.addColorStop(0, opts.shirt);
      tg.addColorStop(1, opts.shirtShadow);
      ctx.fillStyle = tg;
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.25)';
      ctx.lineWidth = Math.max(0.8, 1.2 * s);
      ctx.beginPath();
      ctx.moveTo(-16 * s, -76 * s + idleBob);
      ctx.quadraticCurveTo(0, -80 * s + idleBob, 16 * s, -76 * s + idleBob);
      ctx.lineTo(20 * s, -65 * s + idleBob);
      ctx.lineTo(15 * s, -44 * s + idleBob * 0.6);
      ctx.lineTo(-15 * s, -44 * s + idleBob * 0.6);
      ctx.lineTo(-20 * s, -65 * s + idleBob);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Accent stripe
      ctx.fillStyle = opts.accent;
      ctx.fillRect(-15 * s, -54 * s + idleBob * 0.7, 30 * s, 3.2 * s);

      // Head + cap/hair
      const hy = -90 * s + idleBob;
      ctx.fillStyle = opts.skin;
      ctx.beginPath();
      ctx.arc(0, hy, 10.5 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = opts.hair;
      ctx.beginPath();
      ctx.arc(0, hy - 2 * s, 10.8 * s, Math.PI, Math.PI * 2);
      ctx.fill();

      // Dynamic tennis racket arm + racket swing animation
      let handX = 24 * s;
      let handY = -56 * s + idleBob;
      let racketAngle = 0.65;
      if (opts.swinging) {
        if (opts.swingSide === 'serve') {
          handX = 12 * s;
          handY = -98 * s;
          racketAngle = -0.35;
        } else if (opts.swingSide === 'forehand') {
          handX = 32 * s;
          handY = -66 * s;
          racketAngle = -0.85;
        } else {
          handX = -28 * s;
          handY = -64 * s;
          racketAngle = 0.95;
        }
      } else if (!opts.isYou) {
        handX = -20 * s;
        handY = -56 * s + idleBob;
        racketAngle = -0.6;
      }

      // Holding arm
      ctx.strokeStyle = opts.skin;
      ctx.lineWidth = Math.max(2.5, 6.5 * s);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(opts.swingSide === 'backhand' && opts.swinging ? -16 * s : 16 * s, -70 * s + idleBob);
      ctx.lineTo(handX, handY);
      ctx.stroke();

      // Off arm balance
      ctx.beginPath();
      ctx.moveTo(-16 * s, -70 * s + idleBob);
      ctx.lineTo(-24 * s, -54 * s + idleBob);
      ctx.stroke();

      drawRacket(handX, handY, s, racketAngle, opts.racketColor);

      ctx.restore();
    };

    const drawTennisBall = (
      sx: number,
      sy: number,
      groundY: number,
      scale: number,
      ballZ: number
    ) => {
      const r = Math.max(7.2, 12.2 * scale * (1 + Math.min(0.22, ballZ * 0.35)));
      // Ground shadow shrinks and fades cleanly with altitude
      const shadowScale = Math.max(0.45, 1 - ballZ * 0.9);
      const shadowAlpha = Math.max(0.18, 0.52 - ballZ * 0.55);
      ctx.fillStyle = `rgba(10, 24, 38, ${shadowAlpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.ellipse(sx - 2, groundY + 2, r * 1.05 * shadowScale, r * 0.38 * shadowScale, 0, 0, Math.PI * 2);
      ctx.fill();

      // Crisp optic-yellow/lime felt tennis ball (unmistakable contrast on blue hard court!)
      ctx.save();
      ctx.translate(sx, sy);
      const bg = ctx.createRadialGradient(-r * 0.3, -r * 0.32, r * 0.1, 0, 0, r);
      bg.addColorStop(0, '#FFFFFF');
      bg.addColorStop(0.28, '#ECFCCB');
      bg.addColorStop(0.68, '#BEF264');
      bg.addColorStop(1, '#4D7C0F');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(15, 23, 42, 0.65)';
      ctx.lineWidth = Math.max(1, r * 0.1);
      ctx.stroke();

      // Iconic curved white tennis seam
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = Math.max(0.8, r * 0.11);
      ctx.beginPath();
      ctx.arc(-r * 0.5, 0, r * 0.68, -0.95, 0.95);
      ctx.stroke();

      ctx.restore();
    };

    const drawLoop = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.004, (now - prev) / 1000));
      prev = now;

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

      // Subtle living crowd camera flashes across the packed Grand Slam stands
      nextFlash -= dt;
      if (nextFlash <= 0) {
        nextFlash = 0.25 + Math.random() * 0.7;
        const side = Math.random();
        const fx =
          side < 0.36
            ? W * (0.04 + Math.random() * 0.24)
            : side < 0.72
              ? W * (0.72 + Math.random() * 0.24)
              : W * (0.32 + Math.random() * 0.36);
        const fy = side < 0.72 ? H * (0.2 + Math.random() * 0.22) : H * (0.26 + Math.random() * 0.1);
        flashes.push({ x: fx, y: fy, life: 0, maxLife: 0.2 + Math.random() * 0.16, radius: 5 + Math.random() * 5 });
      }
      for (let i = flashes.length - 1; i >= 0; i--) {
        const cf = flashes[i];
        cf.life += dt;
        if (cf.life >= cf.maxLife) {
          flashes.splice(i, 1);
          continue;
        }
        const a = Math.sin((cf.life / cf.maxLife) * Math.PI) * 0.75;
        const g = ctx.createRadialGradient(cf.x, cf.y, 0.5, cf.x, cf.y, cf.radius);
        g.addColorStop(0, `rgba(255,255,255,${a.toFixed(2)})`);
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cf.x, cf.y, cf.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Smooth interpolation of ball between 10Hz online updates
      let bx = v.ballX;
      let by = v.ballY;
      let bz = v.ballZ;
      if (v.phase === 'playing') {
        const elapsed = Math.min(0.12, Math.max(0, (Date.now() - v.updatedAt) / 1000));
        bx += v.ballVx * elapsed;
        by += v.ballVy * elapsed;
        bz = Math.max(0, bz + v.ballVz * elapsed - 0.5 * 1.38 * elapsed * elapsed);
        trail.push({ x: bx, y: by, z: bz });
        if (trail.length > 12) trail.shift();
      } else {
        trail.length = 0;
      }

      // Smooth player slides
      smoothPX += (v.yourX - smoothPX) * Math.min(1, dt * 16);
      smoothPY += (v.yourY - smoothPY) * Math.min(1, dt * 14);
      smoothOX += (v.opponentX - smoothOX) * Math.min(1, dt * 14);
      smoothOY += (v.opponentY - smoothOY) * Math.min(1, dt * 14);

      const ev = lastPulseSignalRef.current;
      if (ev && ev.eventId !== lastEventId) {
        lastEventId = ev.eventId;
        const bp = project(bx, by, bz, W, H);
        if (ev.kind === 'bounce') {
          spawnPuff(bp.sx, bp.groundY, 'rgba(255,255,255,0.65)', 6);
        } else if (ev.kind === 'hit' || ev.kind === 'serve') {
          spawnPuff(bp.sx, bp.sy, 'rgba(236, 252, 203, 0.8)', 8);
        }
      }

      // Draw crisp faint motion trail on fast shots
      if (trail.length > 2) {
        for (let i = 1; i < trail.length; i++) {
          const p0 = project(trail[i - 1].x, trail[i - 1].y, trail[i - 1].z, W, H);
          const p1 = project(trail[i].x, trail[i].y, trail[i].z, W, H);
          const t = i / trail.length;
          ctx.strokeStyle = `rgba(217, 249, 157, ${(t * 0.45).toFixed(2)})`;
          ctx.lineWidth = Math.max(1.5, 11 * p1.scale * t);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(p0.sx, p0.sy);
          ctx.lineTo(p1.sx, p1.sy);
          ctx.stroke();
        }
      }

      // Draw far opponent athlete (crisp crimson-white tennis kit)
      const oppP = project(smoothOX, 1 - smoothOY, 0, W, H);
      drawTennisPlayer(oppP.sx, oppP.groundY, oppP.scale * 1.05, now, {
        shirt: '#F8FAFC',
        shirtShadow: '#E2E8F0',
        shorts: '#991B1B',
        accent: '#EF4444',
        skin: '#D4A373',
        hair: '#292524',
        racketColor: '#EF4444',
        swinging: v.opponentSwingActive,
        swingSide: v.opponentSwingSide,
        isYou: false,
      });

      // Depth sort ball vs near player
      const ballP = project(bx, by, bz, W, H);
      const nearP = project(smoothPX, smoothPY, 0, W, H);

      const drawNear = () =>
        drawTennisPlayer(nearP.sx, nearP.groundY, nearP.scale * 1.02, now, {
          shirt: '#0EA5E9',
          shirtShadow: '#0369A1',
          shorts: '#0F172A',
          accent: '#BEF264',
          skin: '#E0B589',
          hair: '#18181B',
          racketColor: '#0EA5E9',
          swinging: v.yourSwingActive,
          swingSide: v.yourSwingSide,
          isYou: true,
        });

      if (by > smoothPY) {
        drawTennisBall(ballP.sx, ballP.sy, ballP.groundY, ballP.scale, bz);
        drawNear();
      } else {
        drawNear();
        drawTennisBall(ballP.sx, ballP.sy, ballP.groundY, ballP.scale, bz);
      }

      // Bounce puffs & impact sparks
      for (let i = puffs.length - 1; i >= 0; i--) {
        const pf = puffs[i];
        pf.life += dt;
        if (pf.life >= pf.maxLife) {
          puffs.splice(i, 1);
          continue;
        }
        pf.x += pf.vx * dt;
        pf.y += pf.vy * dt;
        ctx.globalAlpha = 1 - pf.life / pf.maxLife;
        ctx.fillStyle = pf.color;
        ctx.beginPath();
        ctx.arc(pf.x, pf.y, pf.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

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
