import { useEffect, useRef } from 'react';

/**
 * Layered dark atmosphere: drifting mist (CSS), eerie energy wisps (CSS)
 * and a lightweight canvas of floating depth particles / embers that
 * slowly rise and twinkle. Particle colour follows the active character.
 */
export default function Atmosphere({ color, reduced }: { color: string; reduced: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const colorRef = useRef(color);
  colorRef.current = color;

  useEffect(() => {
    if (reduced) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let w = 0;
    let h = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    interface Mote {
      x: number; y: number; r: number; speed: number;
      drift: number; phase: number; alpha: number; depth: number;
    }
    let motes: Mote[] = [];

    const resize = () => {
      const rect = canvas.parentElement?.getBoundingClientRect();
      w = rect?.width ?? window.innerWidth;
      h = rect?.height ?? window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(90, Math.floor((w * h) / 22000));
      motes = Array.from({ length: count }, () => spawn(true));
    };

    const spawn = (anywhere = false): Mote => ({
      x: Math.random() * w,
      y: anywhere ? Math.random() * h : h + 10,
      r: 0.6 + Math.random() * 2.4,
      speed: 0.12 + Math.random() * 0.45,
      drift: 0.2 + Math.random() * 0.7,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.15 + Math.random() * 0.55,
      depth: 0.4 + Math.random() * 0.6,
    });

    // Smoothly morph particle colour toward the active aura palette.
    const hexRgb = (hex: string): [number, number, number] => {
      const n = parseInt(hex.replace('#', ''), 16);
      return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    };
    let cur: [number, number, number] = hexRgb(colorRef.current);
    let onScreen = true;
    const io = new IntersectionObserver(es => { onScreen = es[0]?.isIntersecting ?? true; });
    io.observe(canvas);

    let t = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      if (!onScreen || document.hidden) return; // pause offscreen / hidden tab
      const target = hexRgb(colorRef.current);
      cur = cur.map((v, i) => v + (target[i] - v) * 0.035) as [number, number, number];
      const col = `rgb(${cur.map(v => Math.round(v)).join(',')})`;
      t += 0.008;
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < motes.length; i++) {
        const m = motes[i];
        m.y -= m.speed * m.depth;
        m.x += Math.sin(t * 2 + m.phase) * m.drift * 0.35;
        if (m.y < -12 || m.x < -12 || m.x > w + 12) motes[i] = spawn();
        const twinkle = 0.65 + 0.35 * Math.sin(t * 3 + m.phase * 3);
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r * m.depth, 0, Math.PI * 2);
        ctx.fillStyle = col;
        ctx.globalAlpha = m.alpha * twinkle;
        ctx.shadowColor = col;
        ctx.shadowBlur = 8 * m.depth;
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;
    };

    resize();
    tick();
    window.addEventListener('resize', resize);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener('resize', resize);
    };
  }, [reduced]);

  return (
    <div className="atmosphere" aria-hidden="true">
      <div className="atmosphere__glow" />
      <div className="mist mist--a" />
      <div className="mist mist--b" />
      <div className="mist mist--c" />
      <div className="wisp wisp--a" />
      <div className="wisp wisp--b" />
      <canvas ref={canvasRef} className="atmosphere__canvas" />
      <div className="atmosphere__vignette" />
    </div>
  );
}
