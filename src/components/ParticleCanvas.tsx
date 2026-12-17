import { useEffect, useRef } from 'react';

export type ParticleMode = 'converge' | 'stream' | 'burst' | null;

/**
 * Particle choreography around the character:
 *  - converge: particles stream in from the dark and assemble the form
 *  - stream:   the form dissolves into a particle ribbon, arcs across
 *              the stage and reforms (movement without a giant image)
 *  - burst:    victory destruction — energy explosion + falling debris
 */
export default function ParticleCanvas({ mode, color, accent, runKey, reduced }: {
  mode: ParticleMode; color: string; accent: string; runKey: number; reduced: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!mode || reduced) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = rect.width;
    const h = rect.height;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const cx = w / 2;
    const cy = h * 0.48;
    const DURATION = mode === 'converge' ? 1500 : mode === 'stream' ? 1700 : 2300;
    const COUNT = mode === 'burst' ? 240 : 210;

    interface P {
      sx: number; sy: number; tx: number; ty: number;
      delay: number; size: number; hue: number; vx: number; vy: number;
    }
    const parts: P[] = Array.from({ length: COUNT }, () => {
      const ang = Math.random() * Math.PI * 2;
      // Target points form a tall humanoid-ish column in the centre
      const colY = (Math.random() - 0.5) * h * 0.72;
      const colX = (Math.random() - 0.5) * w * 0.34 * (1 - Math.abs(colY) / (h * 0.9));
      return {
        sx: cx + Math.cos(ang) * w * (0.42 + Math.random() * 0.35),
        sy: cy + Math.sin(ang) * h * (0.42 + Math.random() * 0.35),
        tx: cx + colX,
        ty: cy + colY,
        delay: Math.random() * 0.45,
        size: 1 + Math.random() * 2.6,
        hue: Math.random(),
        vx: Math.cos(ang) * (1.2 + Math.random() * 4.2),
        vy: Math.sin(ang) * (1.2 + Math.random() * 3.4) - 1.6,
      };
    });

    const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
    const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    let raf = 0;
    const start = performance.now();

    const tick = (now: number) => {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / DURATION);
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter';

      for (const p of parts) {
        let x = 0; let y = 0; let alpha = 0; let r = p.size;
        if (mode === 'converge') {
          const lt = Math.max(0, Math.min(1, (t - p.delay * 0.55) / (1 - p.delay * 0.55)));
          const e = easeOut(lt);
          // Spiral inward while converging
          const swirl = (1 - e) * 1.5;
          const dx = p.sx - cx; const dy = p.sy - cy;
          const cos = Math.cos(swirl); const sin = Math.sin(swirl);
          const rx = cx + dx * cos - dy * sin;
          const ry = cy + dx * sin + dy * cos;
          x = rx + (p.tx - rx) * e;
          y = ry + (p.ty - ry) * e;
          alpha = Math.sin(Math.min(1, lt) * Math.PI) * 0.95 + (lt >= 1 ? 0 : 0.1);
          if (t > 0.92) alpha *= (1 - t) / 0.08;
          r = p.size * (1.4 - e * 0.5);
        } else if (mode === 'stream') {
          const lt = Math.max(0, Math.min(1, (t - p.delay * 0.4) / (1 - p.delay * 0.4)));
          const e = easeInOut(lt);
          // Arc: leave centre, sweep right and up, loop back to centre
          const arcX = Math.sin(e * Math.PI) * w * 0.30;
          const arcY = -Math.sin(e * Math.PI) * h * 0.16;
          const spread = Math.sin(e * Math.PI);
          x = p.tx + arcX + (p.sx - cx) * 0.24 * spread;
          y = p.ty + arcY + (p.sy - cy) * 0.24 * spread + Math.sin(elapsed / 90 + p.delay * 20) * 3 * spread;
          alpha = 0.15 + Math.sin(lt * Math.PI) * 0.85;
          if (t > 0.94) alpha *= (1 - t) / 0.06;
          r = p.size * (1 + spread * 0.7);
        } else {
          // burst: explosion outward, gravity pulls debris down
          const lt = Math.max(0, (elapsed - p.delay * 260) / 1000);
          if (lt <= 0) continue;
          x = cx + p.vx * lt * 62;
          y = cy + p.vy * lt * 62 + 130 * lt * lt;
          alpha = Math.max(0, 1 - lt / 1.9);
          r = p.size * (1.5 - Math.min(1, lt) * 0.6);
        }
        if (alpha <= 0.01) continue;
        ctx.beginPath();
        ctx.arc(x, y, Math.max(0.4, r), 0, Math.PI * 2);
        ctx.fillStyle = p.hue > 0.72 ? accent : color;
        ctx.globalAlpha = alpha;
        ctx.shadowColor = color;
        ctx.shadowBlur = 9;
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;
      if (t < 1) raf = requestAnimationFrame(tick);
      else ctx.clearRect(0, 0, w, h);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [mode, color, accent, runKey, reduced]);

  if (!mode) return null;
  return <canvas ref={canvasRef} className="particle-canvas" aria-hidden="true" />;
}
