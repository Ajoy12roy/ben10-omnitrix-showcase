import { useEffect, useRef } from 'react';
import type { AuraConfig } from '../data/characters';

/**
 * Canvas-rendered per-character AURA skill, in the style of a premium
 * hero-ability showcase: layered wavy energy-flame tongues rising around the
 * body, crackling lightning arcs, rising themed particles, orbiting shards /
 * glyphs, and a rotating rune ring under the pedestal.
 *
 * Two layers are mounted around the character render:
 *  - "back":  rune ring, main flame column, orbiters, particles (behind body)
 *  - "front": lightning arcs, low front flames, sparse particles (in front)
 *
 * Intensity envelope: a subtle idle ember glow at rest; when `active` flips
 * true the aura IGNITES (flames grow ground-up), flares at the skill strike,
 * then dies back down to the idle glow over ~4.6s, synced with the fight
 * sequence in App.tsx.
 */

interface Props {
  aura: AuraConfig;
  active: boolean;
  layer: 'back' | 'front';
  reduced: boolean;
}

interface Particle {
  x: number; y: number; vx: number; vy: number;
  life: number; maxLife: number; size: number;
  rot: number; vr: number; seed: number;
}

interface Arc {
  pts: [number, number][];
  branch: [number, number][];
  life: number; maxLife: number;
}

const MOVE_MS = 5450; // v12 combo: aura1500+windup800+swing230+throw220+flight800+impact900+strike1000
const IDLE_ENV = 0.16;

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function rgba(hex: string, a: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},${Math.max(0, Math.min(1, a))})`;
}
const fract = (x: number) => x - Math.floor(x);
const seeded = (i: number, salt: number) => fract(Math.sin(i * 127.1 + salt * 311.7) * 43758.5453);
const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export default function AuraCanvas({ aura, active, layer, reduced }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const auraRef = useRef(aura);
  const activeRef = useRef(active);
  const activeStartRef = useRef(0);
  auraRef.current = aura;

  useEffect(() => {
    if (active) activeStartRef.current = performance.now();
    activeRef.current = active;
  }, [active]);

  useEffect(() => {
    if (reduced) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let w = 0;
    let h = 0;
    let raf = 0;
    let visible = true;
    let env = IDLE_ENV;
    let last = performance.now();
    const particles: Particle[] = [];
    const arcs: Arc[] = [];

    const resize = () => {
      const dpr = Math.min(1.5, window.devicePixelRatio || 1); // capped for smooth, reliable fps
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.max(1, Math.round(w * dpr));
      canvas.height = Math.max(1, Math.round(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    const io = new IntersectionObserver(entries => { visible = entries[0]?.isIntersecting ?? true; });
    io.observe(canvas);

    const spawnParticle = (cx: number, baseY: number, colW: number, charH: number) => {
      const kind = auraRef.current.particle;
      const seed = Math.random() * 1000;
      particles.push({
        x: cx + (Math.random() - 0.5) * colW * 1.05,
        y: baseY - Math.random() * charH * 0.12,
        vx: (Math.random() - 0.5) * 14,
        vy: -(26 + Math.random() * 70) * (kind === 'smoke' ? 0.45 : kind === 'debris' ? 0.8 : 1),
        life: 0,
        maxLife: 1.6 + Math.random() * 2.4,
        size: kind === 'smoke' ? 26 + Math.random() * 44
          : kind === 'debris' ? 4 + Math.random() * 8
          : 1.6 + Math.random() * 3.4,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 2.4,
        seed,
      });
    };

    const spawnArc = (cx: number, baseY: number, colW: number, charTop: number, charH: number) => {
      const cfg = auraRef.current;
      const side = Math.random() < 0.5 ? -1 : 1;
      const sx = cx + side * colW * (0.1 + Math.random() * 0.34);
      const sy = charTop + charH * (0.12 + Math.random() * 0.62);
      const reach = (cfg.type === 'lightning' ? 120 : 80) + Math.random() * 150;
      const ex = sx + side * reach * (0.55 + env * 0.65);
      const ey = Math.min(baseY, sy + (Math.random() - 0.3) * charH * 0.5);
      const segs = 8;
      const pts: [number, number][] = [];
      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const jitter = Math.sin(t * Math.PI) * (10 + Math.random() * 22);
        let x = sx + (ex - sx) * t + (Math.random() - 0.5) * jitter;
        let y = sy + (ey - sy) * t + (Math.random() - 0.5) * jitter;
        if (cfg.type === 'circuit') { // right-angle digital arcs
          x = Math.round(x / 16) * 16;
          y = Math.round(y / 16) * 16;
        }
        pts.push([x, y]);
      }
      const mid = pts[4];
      const branch: [number, number][] = [mid];
      let bx = mid[0];
      let by = mid[1];
      for (let i = 0; i < 4; i++) {
        bx += side * (14 + Math.random() * 26);
        by += (Math.random() - 0.2) * 44;
        branch.push([bx, by]);
      }
      arcs.push({ pts, branch, life: 0, maxLife: 0.09 + Math.random() * 0.1 });
    };

    const drawFlames = (
      t: number, cx: number, baseY: number, colW: number, charH: number,
    ) => {
      const cfg = auraRef.current;
      const [core, mid, outer] = cfg.colors;
      const front = layer === 'front';
      const tongues = front ? 15 : 30;
      const alphaScale = (front ? 0.27 : 0.5) * Math.min(1, env * 1.7);
      ctx.globalCompositeOperation = 'lighter';

      const tongue = (i: number, heightMul: number, widthMul: number, bright: boolean) => {
        const r1 = seeded(i, front ? 7 : 3);
        const r2 = seeded(i, front ? 11 : 5);
        const xOff = (r1 - 0.5) * colW * (front ? 1.25 : 1.12);
        const centerFactor = Math.max(0.22, 1 - Math.abs(xOff) / (colW * 0.68));
        const flicker = 0.78 + 0.22 * Math.sin(t * 9 + i * 2.7) + 0.14 * Math.sin(t * 23 + i * 5.1);
        const swayAmp = cfg.type === 'tide' || cfg.type === 'phantom' ? 26 : 15;
        const sway = Math.sin(t * 3.1 + i * 1.7) * swayAmp * env + Math.sin(t * 7.7 + i) * 5;
        const height = charH * (0.3 + 0.82 * env) * centerFactor * flicker * heightMul
          * (cfg.type === 'titan' ? 0.78 : cfg.type === 'phantom' ? 1.12 : 1);
        const width = (15 + 24 * r2) * (0.65 + 0.55 * env) * widthMul
          * (cfg.type === 'tide' || cfg.type === 'titan' ? 1.35 : cfg.type === 'phantom' ? 0.72 : 1);
        const x = cx + xOff;
        const tipX = x + sway;
        const base = baseY + (seeded(i, 31) - 0.5) * 26;
        const tipY = base - height;
        const grad = ctx.createLinearGradient(0, base, 0, tipY);
        grad.addColorStop(0, rgba(bright ? core : mid, alphaScale * 0.12));
        grad.addColorStop(0.16, rgba(bright ? core : mid, alphaScale * (bright ? 0.95 : 0.85)));
        grad.addColorStop(0.5, rgba(mid, alphaScale * 0.55));
        grad.addColorStop(1, rgba(outer, 0));
        ctx.fillStyle = grad;
        ctx.beginPath();
        if (cfg.type === 'crystal' && !bright) {
          // Faceted shard-flames: straight crystal edges instead of curves.
          ctx.moveTo(x - width / 2, base);
          ctx.lineTo(x - width * 0.18 + sway * 0.4, base - height * 0.55);
          ctx.lineTo(tipX, tipY);
          ctx.lineTo(x + width * 0.22 + sway * 0.4, base - height * 0.48);
          ctx.lineTo(x + width / 2, base);
        } else {
          ctx.moveTo(x - width / 2, base);
          ctx.quadraticCurveTo(x - width * 0.24 + sway * 0.35, base - height * 0.55, tipX, tipY);
          ctx.quadraticCurveTo(x + width * 0.24 + sway * 0.35, base - height * 0.55, x + width / 2, base);
        }
        ctx.closePath();
        ctx.fill();
      };

      for (let i = 0; i < tongues; i++) tongue(i, front ? 0.46 : 1, 1, false);
      if (!front && env > 0.28) {
        for (let i = 0; i < 17; i++) tongue(i + 40, 0.6, 0.52, true);
      }
      ctx.globalCompositeOperation = 'source-over';
    };

    const drawRing = (t: number, cx: number, baseY: number, colW: number) => {
      const cfg = auraRef.current;
      const [, mid, outer] = cfg.colors;
      const rx = colW * 0.8 * (0.88 + 0.18 * env);
      const ry = rx * 0.22;
      const cy = baseY + 10;
      const a = Math.min(1, env * 1.5);

      // Ground glow pool
      const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, rx * 1.25);
      glow.addColorStop(0, rgba(mid, 0.4 * a));
      glow.addColorStop(1, rgba(outer, 0));
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(1, 0.24);
      ctx.translate(-cx, -cy);
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, rx * 1.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.shadowColor = rgba(mid, 0.9);
      ctx.shadowBlur = 16 * env;
      // Main rune ellipse + counter-rotating dashed ellipse
      ctx.strokeStyle = rgba(mid, 0.85 * a);
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = rgba(cfg.colors[0], 0.55 * a);
      ctx.lineWidth = 1.4;
      ctx.setLineDash([10, 14]);
      ctx.lineDashOffset = -t * 46 * (0.4 + env);
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx * 0.82, ry * 0.82, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      // Rotating rune ticks around the ring
      const rot = t * (0.25 + env * 0.9);
      for (let i = 0; i < 28; i++) {
        const ang = rot + (i / 28) * Math.PI * 2;
        const px = cx + Math.cos(ang) * rx;
        const py = cy + Math.sin(ang) * ry;
        const len = i % 4 === 0 ? 13 : 7;
        const nx = Math.cos(ang);
        const ny = Math.sin(ang) * 0.24;
        ctx.strokeStyle = rgba(i % 4 === 0 ? cfg.colors[0] : mid, 0.8 * a);
        ctx.lineWidth = i % 4 === 0 ? 2.2 : 1.4;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px + nx * len, py + ny * len);
        ctx.stroke();
      }
      // Ben: hourglass sigil at the front of the ring
      if (cfg.type === 'emerald') {
        const s = 11 + env * 5;
        const hy = cy + ry + 4;
        ctx.fillStyle = rgba(cfg.colors[0], 0.9 * a);
        ctx.beginPath();
        ctx.moveTo(cx - s, hy - s);
        ctx.lineTo(cx + s, hy - s);
        ctx.lineTo(cx, hy);
        ctx.closePath();
        ctx.moveTo(cx - s, hy + s);
        ctx.lineTo(cx + s, hy + s);
        ctx.lineTo(cx, hy);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    };

    const drawOrbiters = (t: number, cx: number, baseY: number, colW: number, charTop: number, charH: number) => {
      const cfg = auraRef.current;
      if (!['crystal', 'hologram', 'circuit', 'emerald'].includes(cfg.type)) return;
      const [core, mid] = cfg.colors;
      const cy = charTop + charH * 0.48;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 9; i++) {
        const ang = t * (0.7 + env * 1.3) + (i / 9) * Math.PI * 2;
        const x = cx + Math.cos(ang) * colW * 0.88;
        const y = cy + Math.sin(ang) * charH * 0.36;
        const depth = 0.55 + 0.45 * Math.sin(ang);
        const s = (7 + seeded(i, 21) * 9) * (0.6 + env * 0.7) * depth;
        const alpha = Math.min(1, env * 1.6) * (0.35 + depth * 0.65);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(t * 1.6 + i);
        ctx.shadowColor = rgba(mid, 0.9);
        ctx.shadowBlur = 12;
        if (cfg.type === 'crystal') {
          ctx.fillStyle = rgba(mid, alpha * 0.75);
          ctx.beginPath();
          ctx.moveTo(0, -s);
          ctx.lineTo(s * 0.45, 0);
          ctx.lineTo(0, s);
          ctx.lineTo(-s * 0.45, 0);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = rgba(core, alpha);
          ctx.beginPath();
          ctx.moveTo(0, -s);
          ctx.lineTo(s * 0.45, 0);
          ctx.lineTo(0, 0);
          ctx.closePath();
          ctx.fill();
        } else if (cfg.type === 'hologram') {
          ctx.strokeStyle = rgba(mid, alpha);
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(0, 0, s * 0.75, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = rgba(core, alpha);
          ctx.font = `700 ${Math.round(s)}px ui-monospace, monospace`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('01⬢✦'[i % 4], 0, 0);
        } else if (cfg.type === 'circuit') {
          ctx.strokeStyle = rgba(mid, alpha);
          ctx.lineWidth = 1.6;
          ctx.strokeRect(-s / 2, -s / 2, s, s);
          ctx.fillStyle = rgba(core, alpha);
          ctx.fillRect(-2, -2, 4, 4);
        } else {
          ctx.fillStyle = rgba(core, alpha);
          ctx.beginPath();
          ctx.arc(0, 0, s * 0.32, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      void baseY;
      ctx.restore();
    };

    const drawTypeExtras = (t: number, cx: number, baseY: number, colW: number, charTop: number, charH: number) => {
      const cfg = auraRef.current;
      const [core, mid] = cfg.colors;
      const a = Math.min(1, env * 1.5);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      if (cfg.type === 'tide') {
        // Water swirl bands wrapping the column
        for (let band = 0; band < 3; band++) {
          ctx.strokeStyle = rgba(mid, 0.4 * a);
          ctx.lineWidth = 5 - band;
          ctx.shadowColor = rgba(mid, 0.8);
          ctx.shadowBlur = 14;
          ctx.beginPath();
          for (let i = 0; i <= 40; i++) {
            const p = i / 40;
            const ang = p * Math.PI * 4 + t * (2 + env * 3) + band * 2.1;
            const x = cx + Math.cos(ang) * colW * 0.52;
            const y = baseY - p * charH * (0.35 + 0.6 * env);
            if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
      } else if (cfg.type === 'hologram' || cfg.type === 'circuit') {
        // Rising scan rings
        for (let i = 0; i < 3; i++) {
          const p = fract(t * 0.32 + i / 3);
          const y = baseY - p * charH * (0.4 + 0.55 * env);
          ctx.strokeStyle = rgba(mid, 0.5 * a * (1 - p));
          ctx.lineWidth = 1.8;
          ctx.setLineDash([8, 7]);
          ctx.lineDashOffset = t * 30;
          ctx.beginPath();
          ctx.ellipse(cx, y, colW * 0.62, colW * 0.14, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.setLineDash([]);
      } else if (cfg.type === 'titan') {
        // Periodic ground shock rings
        for (let i = 0; i < 2; i++) {
          const p = fract(t * 0.55 + i / 2);
          ctx.strokeStyle = rgba(mid, 0.55 * a * (1 - p));
          ctx.lineWidth = 3 * (1 - p) + 1;
          ctx.beginPath();
          ctx.ellipse(cx, baseY + 10, colW * (0.4 + p * 1.15), colW * 0.22 * (0.4 + p * 1.15), 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (cfg.type === 'toxic') {
        // Wing-buzz blur arcs at the shoulders
        const wy = charTop + charH * 0.3;
        const flap = Math.sin(t * 26) * 16 * env;
        for (const side of [-1, 1]) {
          ctx.strokeStyle = rgba(mid, 0.4 * a);
          ctx.lineWidth = 6;
          ctx.shadowColor = rgba(mid, 0.8);
          ctx.shadowBlur = 16;
          ctx.beginPath();
          ctx.ellipse(cx + side * colW * 0.62, wy + flap * side * 0.3, colW * 0.34, charH * 0.1, side * -0.5, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (cfg.type === 'feral' && layer === 'front') {
        // Claw-slash energy marks flashing across the front
        const cycle = fract(t * 0.5);
        if (cycle < 0.32 && env > 0.45) {
          const fade = Math.sin((cycle / 0.32) * Math.PI);
          ctx.strokeStyle = rgba(core, 0.85 * fade);
          ctx.lineWidth = 4;
          ctx.lineCap = 'round';
          ctx.shadowColor = rgba(mid, 0.95);
          ctx.shadowBlur = 18;
          for (let i = 0; i < 3; i++) {
            const ox = (i - 1) * 34;
            const oy = charTop + charH * 0.34 + i * 12;
            ctx.beginPath();
            ctx.moveTo(cx + ox - 56, oy - 44);
            ctx.quadraticCurveTo(cx + ox, oy, cx + ox + 62, oy + 52);
            ctx.stroke();
          }
        }
      }
      ctx.restore();
    };

    const drawParticles = (dt: number, t: number, cx: number, baseY: number, colW: number, charH: number) => {
      const cfg = auraRef.current;
      const [core, mid] = cfg.colors;
      const front = layer === 'front';
      const maxParticles = front ? 34 : 84;
      const spawnRate = (front ? 14 : 42) * env;
      if (particles.length < maxParticles && Math.random() < spawnRate * dt) {
        spawnParticle(cx, baseY, colW, charH);
        if (env > 0.7 && particles.length < maxParticles) spawnParticle(cx, baseY, colW, charH);
      }
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) { particles.splice(i, 1); continue; }
        const kind = cfg.particle;
        if (kind === 'debris') {
          // Levitating rocks: rise, then hover and bob
          const hoverY = baseY - charH * (0.18 + fract(p.seed) * 0.55) * env;
          p.vy += (p.y > hoverY ? -160 : 60) * dt;
          p.vy *= 0.92;
        } else if (kind === 'square') {
          if (Math.random() < dt * 2.2) p.x += (Math.random() < 0.5 ? -14 : 14);
        }
        p.x += (p.vx + Math.sin(t * 2.6 + p.seed) * 16) * dt;
        p.y += p.vy * (0.5 + env) * dt;
        p.rot += p.vr * dt;
        const fade = Math.sin(Math.min(1, p.life / p.maxLife) * Math.PI);
        const alpha = fade * Math.min(1, env * 1.8) * (front ? 0.75 : 1);
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.shadowColor = rgba(mid, 0.9);
        ctx.shadowBlur = kind === 'smoke' ? 0 : 10;
        switch (kind) {
          case 'smoke': {
            const r = p.size * (0.7 + p.life / p.maxLife);
            const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
            g.addColorStop(0, rgba(mid, alpha * 0.16));
            g.addColorStop(1, rgba(cfg.colors[2], 0));
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(0, 0, r, 0, Math.PI * 2);
            ctx.fill();
            break;
          }
          case 'bubble':
            ctx.strokeStyle = rgba(core, alpha * 0.85);
            ctx.lineWidth = 1.3;
            ctx.beginPath();
            ctx.arc(0, 0, p.size * 1.7, 0, Math.PI * 2);
            ctx.stroke();
            ctx.fillStyle = rgba(core, alpha);
            ctx.beginPath();
            ctx.arc(-p.size * 0.6, -p.size * 0.6, p.size * 0.4, 0, Math.PI * 2);
            ctx.fill();
            break;
          case 'debris':
            ctx.fillStyle = rgba('#57534e', alpha);
            ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.78);
            ctx.fillStyle = rgba(mid, alpha * 0.85);
            ctx.fillRect(-p.size / 2, p.size * 0.18, p.size, 1.8);
            break;
          case 'streak':
            ctx.strokeStyle = rgba(core, alpha);
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(0, -16 - p.size * 4);
            ctx.lineTo(0, 6);
            ctx.stroke();
            break;
          case 'shard':
            ctx.fillStyle = rgba(mid, alpha * 0.9);
            ctx.beginPath();
            ctx.moveTo(0, -p.size * 2.4);
            ctx.lineTo(p.size, p.size * 1.6);
            ctx.lineTo(-p.size, p.size * 1.6);
            ctx.closePath();
            ctx.fill();
            break;
          case 'glyph':
            ctx.fillStyle = rgba(core, alpha);
            ctx.font = `700 ${Math.round(10 + p.size * 2)}px ui-monospace, monospace`;
            ctx.textAlign = 'center';
            ctx.fillText('01⬢✦◇'[Math.floor(p.seed) % 4], 0, 0);
            break;
          case 'square':
            ctx.strokeStyle = rgba(mid, alpha);
            ctx.lineWidth = 1.5;
            ctx.strokeRect(-p.size, -p.size, p.size * 2, p.size * 2);
            ctx.fillStyle = rgba(core, alpha);
            ctx.fillRect(-1.5, -1.5, 3, 3);
            break;
          case 'claw':
            ctx.strokeStyle = rgba(core, alpha * 0.9);
            ctx.lineWidth = 2;
            ctx.lineCap = 'round';
            for (let k = -1; k <= 1; k++) {
              ctx.beginPath();
              ctx.moveTo(k * 6 - 7, -11);
              ctx.lineTo(k * 6 + 7, 11);
              ctx.stroke();
            }
            break;
          case 'spore': {
            const g = ctx.createRadialGradient(0, 0, 0, 0, 0, p.size * 3);
            g.addColorStop(0, rgba(core, alpha * 0.8));
            g.addColorStop(1, rgba(mid, 0));
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(0, 0, p.size * 3, 0, Math.PI * 2);
            ctx.fill();
            break;
          }
          default: // ember / spark
            ctx.fillStyle = rgba(core, alpha);
            ctx.beginPath();
            ctx.arc(0, 0, p.size * (kind === 'ember' ? 0.85 : 0.65), 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = rgba(mid, alpha * 0.55);
            ctx.beginPath();
            ctx.arc(0, 0, p.size * 1.8, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
      }
      ctx.restore();
    };

    const drawArcs = (dt: number, cx: number, baseY: number, colW: number, charTop: number, charH: number) => {
      const cfg = auraRef.current;
      const rate = cfg.arc * env * (layer === 'front' ? 16 : 5);
      if (env > 0.38 && arcs.length < 8 && Math.random() < rate * dt) {
        spawnArc(cx, baseY, colW, charTop, charH);
      }
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (let i = arcs.length - 1; i >= 0; i--) {
        const arc = arcs[i];
        arc.life += dt;
        if (arc.life >= arc.maxLife) { arcs.splice(i, 1); continue; }
        const alpha = Math.sin(Math.min(1, arc.life / arc.maxLife) * Math.PI);
        for (const pts of [arc.pts, arc.branch]) {
          ctx.strokeStyle = rgba(cfg.colors[1], alpha * 0.75);
          ctx.lineWidth = 4;
          ctx.shadowColor = rgba(cfg.colors[1], 0.95);
          ctx.shadowBlur = 18;
          ctx.beginPath();
          pts.forEach(([x, y], j) => (j === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
          ctx.stroke();
          ctx.strokeStyle = rgba('#ffffff', alpha * 0.95);
          ctx.lineWidth = 1.4;
          ctx.shadowBlur = 8;
          ctx.beginPath();
          pts.forEach(([x, y], j) => (j === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
          ctx.stroke();
        }
      }
      ctx.restore();
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!visible || document.hidden || w === 0 || h === 0) return; // pause offscreen / hidden tab
      const t = now / 1000;

      // Intensity envelope
      let target = IDLE_ENV;
      if (activeRef.current) {
        const p = Math.min(1, (now - activeStartRef.current) / MOVE_MS);
        const ignite = smoothstep(0, 0.27, p); // full ignition by end of aura power-up
        const flare = 1 + 0.42 * Math.exp(-((p - 0.46) ** 2) / (2 * 0.06 ** 2)); // flare peaks at release
        const die = 1 - smoothstep(0.82, 1, p) * 0.84; // dies down after the strike
        target = Math.max(IDLE_ENV, ignite * flare * die);
      }
      env += (target - env) * Math.min(1, dt * 6.5);

      ctx.clearRect(0, 0, w, h);
      const cx = w / 2;
      const baseY = h * 0.9;
      const charTop = h * 0.06;
      const charH = baseY - charTop;
      const colW = Math.min(w * 0.44, 350);

      if (layer === 'back') {
        drawRing(t, cx, baseY, colW);
        drawFlames(t, cx, baseY, colW, charH);
        drawTypeExtras(t, cx, baseY, colW, charTop, charH);
        drawOrbiters(t, cx, baseY, colW, charTop, charH);
        drawParticles(dt, t, cx, baseY, colW, charH);
        drawArcs(dt, cx, baseY, colW, charTop, charH);
      } else {
        drawFlames(t, cx, baseY, colW, charH);
        drawTypeExtras(t, cx, baseY, colW, charTop, charH);
        drawParticles(dt, t, cx, baseY, colW, charH);
        drawArcs(dt, cx, baseY, colW, charTop, charH);
      }
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
  }, [layer, reduced]);

  if (reduced) return null;
  return (
    <canvas
      ref={canvasRef}
      className={`aura-canvas aura-canvas--${layer}`}
      aria-hidden="true"
    />
  );
}
