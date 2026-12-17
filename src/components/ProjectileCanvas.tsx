import { useEffect, useRef } from 'react';

export type ProjectilePhase = 'target' | 'flight' | 'impact' | 'rubble' | null;

/**
 * V10 — every character throws its OWN themed projectile, drawn with a
 * distinct shape (not a recolored orb):
 *   ben         green Omnitrix energy orb with hourglass core
 *   heatblast   blazing fireball with flame tongues + ember trail
 *   fourarms    tumbling boulder with dust trail
 *   xlr8        lightning-bolt orb with electric streaks
 *   diamondhead faceted crystal/ice shard, spinning, sparkle trail
 *   greymatter  tech blaster bolt with pulse rings
 *   upgrade     circuit plasma cube with node traces
 *   ripjaws     water sphere with orbiting droplets + splash trail
 *   stinkfly    toxic goo glob with drips and bubbles
 *   wildmutt    sonic claw-wave slashes
 *   ghostfreak  spectral soul orb with wisps and smoke trail
 * Flight arcs from the character's hand to a ground target on the right,
 * then a themed disaster impact: flash, shockwave, debris, ground cracks.
 */

const FLIGHT_MS = 850;
const IMPACT_MS = 1250;

interface Props {
  charId: string;
  primary: string;
  accent: string;
  phase: ProjectilePhase;
  runKey: number;
  reduced: boolean;
}

export default function ProjectileCanvas({ charId, primary, accent, phase, runKey, reduced }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!phase || reduced) return;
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

    // Character stands at canvas centre; hand ≈ centre-right, chest height.
    const sx = w * 0.56;
    const sy = h * 0.34;
    // Disaster target: ground to the right of the character.
    const tx = w * 0.652;
    const ty = h * 0.76; // pillar base / ground
    const hitY = ty - Math.min(272, h * 0.46) * 0.62;
    const apexY = h * 0.10;

    const rand = (() => { let s = runKey * 7919 + 13; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; })();
    interface Debris { ang: number; speed: number; size: number; spin: number; hue: number }
    const debris: Debris[] = Array.from({ length: 90 }, () => ({
      ang: -Math.PI * (0.08 + rand() * 0.84),
      speed: 120 + rand() * 420,
      size: 2 + rand() * 7,
      spin: (rand() - 0.5) * 14,
      hue: rand(),
    }));
    interface Trail { x: number; y: number; born: number; size: number; hue: number }
    const trail: Trail[] = [];

    const bez = (t: number) => {
      const mx = (sx + tx) / 2;
      const my = apexY;
      const x = (1 - t) * (1 - t) * sx + 2 * (1 - t) * t * mx + t * t * tx;
      const y = (1 - t) * (1 - t) * sy + 2 * (1 - t) * t * my + t * t * hitY;
      return { x, y };
    };

    const glow = (x: number, y: number, r: number, color: string, alpha: number) => {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = alpha;
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    };

    /** Draw the distinct projectile shape centred at (x,y), radius r. */
    const drawProjectile = (x: number, y: number, r: number, t: number, ang: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.shadowColor = primary;
      ctx.shadowBlur = 26;
      switch (charId) {
        case 'heatblast': { // fireball: flame tongues around a molten core
          glow(0, 0, r * 2.6, 'rgba(255,106,0,.55)', 0.9);
          for (let i = 0; i < 9; i++) {
            const a = ang + Math.PI + (i / 9) * Math.PI * 2 + Math.sin(t * 22 + i) * 0.22;
            const len = r * (1.5 + 0.55 * Math.sin(t * 26 + i * 1.7));
            ctx.fillStyle = i % 2 ? '#ff6a00' : '#dc2626';
            ctx.beginPath();
            ctx.moveTo(Math.cos(a - 0.24) * r * 0.55, Math.sin(a - 0.24) * r * 0.55);
            ctx.quadraticCurveTo(Math.cos(a) * len, Math.sin(a) * len,
              Math.cos(a + 0.24) * r * 0.55, Math.sin(a + 0.24) * r * 0.55);
            ctx.fill();
          }
          const core = ctx.createRadialGradient(-r * 0.25, -r * 0.25, 0, 0, 0, r);
          core.addColorStop(0, '#fff7cc'); core.addColorStop(0.45, '#fbbf24');
          core.addColorStop(0.8, '#ff6a00'); core.addColorStop(1, '#b91c1c');
          ctx.fillStyle = core;
          ctx.beginPath(); ctx.arc(0, 0, r * 0.82, 0, Math.PI * 2); ctx.fill();
          break;
        }
        case 'fourarms': { // tumbling boulder
          ctx.rotate(t * 7);
          ctx.shadowBlur = 10; ctx.shadowColor = 'rgba(0,0,0,.7)';
          const pts = 9;
          ctx.beginPath();
          for (let i = 0; i < pts; i++) {
            const a = (i / pts) * Math.PI * 2;
            const rr = r * (0.78 + 0.3 * Math.abs(Math.sin(i * 2.39)));
            const px = Math.cos(a) * rr, py = Math.sin(a) * rr;
            if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          }
          ctx.closePath();
          const rock = ctx.createRadialGradient(-r * 0.4, -r * 0.4, 0, 0, 0, r * 1.25);
          rock.addColorStop(0, '#a89a8c'); rock.addColorStop(0.55, '#6b5d4f'); rock.addColorStop(1, '#38291d');
          ctx.fillStyle = rock; ctx.fill();
          ctx.strokeStyle = 'rgba(239,68,68,.75)'; ctx.lineWidth = 2.4;
          ctx.beginPath(); // glowing magma cracks
          ctx.moveTo(-r * 0.6, -r * 0.2); ctx.lineTo(-r * 0.1, r * 0.15); ctx.lineTo(r * 0.35, -r * 0.05);
          ctx.moveTo(-r * 0.1, r * 0.15); ctx.lineTo(r * 0.05, r * 0.65);
          ctx.stroke();
          break;
        }
        case 'xlr8': { // lightning bolt orb
          glow(0, 0, r * 2.4, 'rgba(56,189,248,.55)', 0.9);
          ctx.rotate(ang);
          ctx.fillStyle = 'rgba(2,26,46,.85)';
          ctx.beginPath(); ctx.arc(0, 0, r * 0.8, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3; ctx.stroke();
          ctx.fillStyle = '#fef9c3'; ctx.shadowColor = '#38bdf8'; ctx.shadowBlur = 20;
          ctx.beginPath(); // bolt
          ctx.moveTo(r * 0.18, -r * 0.78); ctx.lineTo(-r * 0.34, r * 0.12);
          ctx.lineTo(-r * 0.02, r * 0.12); ctx.lineTo(-r * 0.2, r * 0.78);
          ctx.lineTo(r * 0.38, -r * 0.1); ctx.lineTo(r * 0.04, -r * 0.1);
          ctx.closePath(); ctx.fill();
          ctx.strokeStyle = 'rgba(165,243,252,.9)'; ctx.lineWidth = 2.2;
          for (let i = 0; i < 3; i++) { // speed streaks behind
            const yy = (i - 1) * r * 0.5;
            ctx.beginPath(); ctx.moveTo(-r * 0.9, yy);
            ctx.lineTo(-r * (1.7 + 0.4 * Math.sin(t * 30 + i)), yy); ctx.stroke();
          }
          break;
        }
        case 'diamondhead': { // faceted crystal / ice shard
          glow(0, 0, r * 2.3, 'rgba(45,212,191,.5)', 0.9);
          ctx.rotate(ang + Math.sin(t * 9) * 0.25);
          const shard = (scale: number, fill: string) => {
            ctx.fillStyle = fill;
            ctx.beginPath();
            ctx.moveTo(r * 1.55 * scale, 0);
            ctx.lineTo(r * 0.25 * scale, -r * 0.52 * scale);
            ctx.lineTo(-r * 1.15 * scale, -r * 0.3 * scale);
            ctx.lineTo(-r * 1.4 * scale, 0);
            ctx.lineTo(-r * 1.15 * scale, r * 0.3 * scale);
            ctx.lineTo(r * 0.25 * scale, r * 0.52 * scale);
            ctx.closePath(); ctx.fill();
          };
          shard(1, 'rgba(15,118,110,.92)');
          shard(0.72, 'rgba(45,212,191,.9)');
          shard(0.42, 'rgba(204,251,241,.95)');
          ctx.strokeStyle = 'rgba(240,253,250,.95)'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(-r * 1.3, 0); ctx.lineTo(r * 1.5, 0); ctx.stroke();
          for (let i = 0; i < 4; i++) { // ice sparkles
            const a = t * 6 + i * 1.57;
            ctx.fillStyle = '#f0fdfa';
            ctx.beginPath();
            ctx.arc(Math.cos(a) * r * 1.25, Math.sin(a) * r * 0.8, 2.6, 0, Math.PI * 2); ctx.fill();
          }
          break;
        }
        case 'greymatter': { // tech blaster bolt with pulse rings
          glow(0, 0, r * 2.2, 'rgba(163,230,53,.5)', 0.9);
          ctx.rotate(ang);
          for (let i = 0; i < 3; i++) {
            ctx.strokeStyle = `rgba(163,230,53,${0.75 - i * 0.2})`;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.ellipse(-r * (0.5 + i * 0.55), 0, r * 0.3, r * (0.62 - i * 0.1), 0, 0, Math.PI * 2);
            ctx.stroke();
          }
          const bolt = ctx.createLinearGradient(-r, 0, r * 1.4, 0);
          bolt.addColorStop(0, 'rgba(163,230,53,0)'); bolt.addColorStop(0.55, '#a3e635');
          bolt.addColorStop(1, '#ffffff');
          ctx.fillStyle = bolt;
          ctx.beginPath();
          ctx.moveTo(r * 1.45, 0); ctx.lineTo(-r * 0.9, -r * 0.34);
          ctx.lineTo(-r * 0.55, 0); ctx.lineTo(-r * 0.9, r * 0.34);
          ctx.closePath(); ctx.fill();
          break;
        }
        case 'upgrade': { // circuit plasma cube
          glow(0, 0, r * 2.3, 'rgba(74,222,128,.5)', 0.9);
          ctx.rotate(t * 5);
          const s = r * 0.85;
          ctx.fillStyle = 'rgba(3,23,11,.92)';
          ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.rect(-s, -s, s * 2, s * 2); ctx.fill(); ctx.stroke();
          ctx.strokeStyle = 'rgba(187,247,208,.95)'; ctx.lineWidth = 2.2;
          ctx.beginPath(); // circuit traces
          ctx.moveTo(-s, -s * 0.4); ctx.lineTo(-s * 0.2, -s * 0.4); ctx.lineTo(-s * 0.2, s * 0.3);
          ctx.lineTo(s * 0.55, s * 0.3);
          ctx.moveTo(s, -s * 0.65); ctx.lineTo(s * 0.3, -s * 0.65); ctx.lineTo(s * 0.3, -s * 0.05);
          ctx.stroke();
          ctx.fillStyle = '#bbf7d0';
          [[-s, -s * 0.4], [s * 0.55, s * 0.3], [s, -s * 0.65], [0, 0]].forEach(([px, py]) => {
            ctx.beginPath(); ctx.arc(px, py, 4.2, 0, Math.PI * 2); ctx.fill();
          });
          break;
        }
        case 'ripjaws': { // water sphere + orbiting droplets
          glow(0, 0, r * 2.3, 'rgba(34,211,238,.5)', 0.9);
          const water = ctx.createRadialGradient(-r * 0.35, -r * 0.4, 0, 0, 0, r);
          water.addColorStop(0, 'rgba(236,254,255,.98)');
          water.addColorStop(0.4, 'rgba(34,211,238,.9)');
          water.addColorStop(1, 'rgba(21,94,117,.95)');
          ctx.fillStyle = water;
          ctx.beginPath();
          for (let i = 0; i <= 24; i++) { // wobbly sphere edge
            const a = (i / 24) * Math.PI * 2;
            const rr = r * 0.88 * (1 + 0.07 * Math.sin(a * 3 + t * 16));
            const px = Math.cos(a) * rr, py = Math.sin(a) * rr;
            if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          }
          ctx.closePath(); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,.9)';
          ctx.beginPath(); ctx.ellipse(-r * 0.34, -r * 0.42, r * 0.24, r * 0.13, -0.6, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#a5f3fc';
          for (let i = 0; i < 6; i++) { // orbiting droplets
            const a = t * 7 + (i / 6) * Math.PI * 2;
            ctx.beginPath();
            ctx.arc(Math.cos(a) * r * 1.3, Math.sin(a) * r * 1.05, 3.6, 0, Math.PI * 2); ctx.fill();
          }
          break;
        }
        case 'stinkfly': { // toxic goo glob with drips
          glow(0, 0, r * 2.3, 'rgba(132,204,22,.5)', 0.9);
          ctx.rotate(Math.sin(t * 8) * 0.3);
          const goo = ctx.createRadialGradient(-r * 0.3, -r * 0.35, 0, 0, 0, r * 1.15);
          goo.addColorStop(0, '#fef9c3'); goo.addColorStop(0.4, '#a3e635');
          goo.addColorStop(0.8, '#65a30d'); goo.addColorStop(1, '#365314');
          ctx.fillStyle = goo;
          ctx.beginPath();
          for (let i = 0; i <= 28; i++) { // blobby edge with drips at bottom
            const a = (i / 28) * Math.PI * 2;
            let rr = r * 0.85 * (1 + 0.13 * Math.sin(a * 4 + t * 10));
            if (Math.sin(a) > 0.72) rr *= 1.28; // dripping underside
            const px = Math.cos(a) * rr, py = Math.sin(a) * rr;
            if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          }
          ctx.closePath(); ctx.fill();
          ctx.fillStyle = 'rgba(254,249,195,.9)';
          [[-0.3, -0.25, 0.16], [0.28, 0.05, 0.12], [-0.05, 0.38, 0.1]].forEach(([bx, by, br]) => {
            ctx.beginPath(); ctx.arc(bx * r, by * r, br * r, 0, Math.PI * 2); ctx.fill();
          });
          break;
        }
        case 'wildmutt': { // sonic claw-wave slashes
          glow(0, 0, r * 2.2, 'rgba(251,146,60,.45)', 0.85);
          ctx.rotate(ang);
          for (let i = 0; i < 3; i++) {
            const off = (i - 1) * r * 0.62;
            ctx.strokeStyle = i === 1 ? '#fff7ed' : '#fb923c';
            ctx.lineWidth = r * 0.3;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(-r * 0.9, off - r * 0.55);
            ctx.quadraticCurveTo(r * 0.75, off - r * 0.1, r * 1.05, off + r * 0.72);
            ctx.stroke();
          }
          break;
        }
        case 'ghostfreak': { // spectral soul orb with wisps
          glow(0, 0, r * 2.7, 'rgba(192,132,252,.55)', 0.95);
          for (let i = 0; i < 5; i++) { // trailing wisps
            const a = ang + Math.PI + (i - 2) * 0.42 + Math.sin(t * 9 + i) * 0.18;
            ctx.strokeStyle = 'rgba(192,132,252,.75)';
            ctx.lineWidth = 5 - Math.abs(i - 2);
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5);
            ctx.quadraticCurveTo(Math.cos(a + 0.35) * r * 1.3, Math.sin(a + 0.35) * r * 1.3,
              Math.cos(a) * r * 2, Math.sin(a) * r * 2);
            ctx.stroke();
          }
          const soul = ctx.createRadialGradient(-r * 0.2, -r * 0.3, 0, 0, 0, r);
          soul.addColorStop(0, '#ffffff'); soul.addColorStop(0.4, '#e9d5ff');
          soul.addColorStop(0.78, '#a855f7'); soul.addColorStop(1, 'rgba(88,28,135,.15)');
          ctx.fillStyle = soul;
          ctx.beginPath(); ctx.arc(0, 0, r * 0.85, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = 'rgba(28,5,48,.9)'; // hollow eyes
          ctx.beginPath(); ctx.ellipse(-r * 0.28, -r * 0.08, r * 0.13, r * 0.2, 0, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.ellipse(r * 0.28, -r * 0.08, r * 0.13, r * 0.2, 0, 0, Math.PI * 2); ctx.fill();
          break;
        }
        default: { // ben — Omnitrix energy orb with hourglass core
          glow(0, 0, r * 2.6, 'rgba(124,252,0,.55)', 0.95);
          const orb = ctx.createRadialGradient(-r * 0.25, -r * 0.3, 0, 0, 0, r);
          orb.addColorStop(0, '#ffffff'); orb.addColorStop(0.35, '#bef264');
          orb.addColorStop(0.75, '#7CFC00'); orb.addColorStop(1, 'rgba(21,128,61,.25)');
          ctx.fillStyle = orb;
          ctx.beginPath(); ctx.arc(0, 0, r * 0.85, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = 'rgba(236,252,203,.95)'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(0, 0, r * 1.12, t * 6, t * 6 + Math.PI * 1.35); ctx.stroke();
          ctx.beginPath(); ctx.arc(0, 0, r * 1.12, t * 6 + Math.PI, t * 6 + Math.PI * 2.35); ctx.stroke();
          ctx.fillStyle = '#052e16'; // hourglass
          ctx.beginPath();
          ctx.moveTo(-r * 0.34, -r * 0.42); ctx.lineTo(r * 0.34, -r * 0.42); ctx.lineTo(0, 0);
          ctx.lineTo(r * 0.34, r * 0.42); ctx.lineTo(-r * 0.34, r * 0.42); ctx.lineTo(0, 0);
          ctx.closePath(); ctx.fill();
          break;
        }
      }
      ctx.restore();
    };


    /** Detailed ruin stone pillar — the destruction target. */
    const drawPillar = (alpha: number, tint: string | null, crackGlow: number) => {
      const pw = 90, ph = Math.min(272, h * 0.46);
      const x0 = tx - pw / 2, y0 = ty - ph;
      ctx.save();
      ctx.globalAlpha = alpha;
      // ground shadow
      ctx.fillStyle = 'rgba(0,0,0,.55)';
      ctx.beginPath(); ctx.ellipse(tx, ty + 8, pw * 0.95, 13, 0, 0, Math.PI * 2); ctx.fill();
      // body with stone gradient + block seams
      const body = ctx.createLinearGradient(x0, 0, x0 + pw, 0);
      body.addColorStop(0, '#332c25'); body.addColorStop(0.35, '#5f5548');
      body.addColorStop(0.62, '#453d33'); body.addColorStop(1, '#1e1a16');
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.moveTo(x0 + 4, ty); ctx.lineTo(x0 + 8, y0 + 26); ctx.lineTo(x0 + 16, y0 + 8);
      ctx.lineTo(x0 + pw - 12, y0 + 2); ctx.lineTo(x0 + pw - 4, y0 + 30);
      ctx.lineTo(x0 + pw - 2, ty); ctx.closePath(); ctx.fill();
      ctx.strokeStyle='rgba(0,0,0,.75)'; ctx.lineWidth=2.4; ctx.stroke();
      // capital slab + base slab
      ctx.fillStyle = '#544a3e';
      ctx.fillRect(x0 - 5, y0 - 4, pw + 10, 15);
      ctx.fillStyle = '#3d362e';
      ctx.fillRect(x0 - 8, ty - 13, pw + 16, 14);
      ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.lineWidth = 1.6;
      for (let i = 1; i < 6; i++) { // horizontal block seams
        const yy = y0 + 18 + i * (ph - 30) / 6;
        ctx.beginPath(); ctx.moveTo(x0 + 5, yy); ctx.lineTo(x0 + pw - 4, yy + (i % 2 ? 2 : -2)); ctx.stroke();
      }
      ctx.beginPath(); ctx.moveTo(tx - 8, y0 + 20); ctx.lineTo(tx - 12, ty - 16); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(tx + 16, y0 + 44); ctx.lineTo(tx + 12, ty - 40); ctx.stroke();
      // cracks (glow with element on impact)
      ctx.strokeStyle = crackGlow > 0 ? primary : 'rgba(15,12,9,.85)';
      ctx.shadowColor = primary; ctx.shadowBlur = crackGlow * 16;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(tx - 18, y0 + 34); ctx.lineTo(tx - 4, y0 + 84); ctx.lineTo(tx - 16, y0 + 132);
      ctx.lineTo(tx + 2, y0 + 186);
      ctx.moveTo(tx - 4, y0 + 84); ctx.lineTo(tx + 22, y0 + 112);
      ctx.moveTo(tx + 24, y0 + 30); ctx.lineTo(tx + 12, y0 + 96); ctx.lineTo(tx + 26, y0 + 150);
      ctx.stroke();
      ctx.shadowBlur = 0;
      // moss / weathering speckles
      ctx.fillStyle = 'rgba(84,110,64,.5)';
      for (let i = 0; i < 14; i++) {
        const mx = x0 + 8 + ((i * 29) % (pw - 16));
        const my = y0 + 26 + ((i * 47) % (ph - 50));
        ctx.beginPath(); ctx.arc(mx, my, 2.5 + (i % 3), 0, Math.PI * 2); ctx.fill();
      }
      if (tint) { ctx.fillStyle = tint; ctx.fillRect(x0 - 6, y0 - 6, pw + 12, ph + 8); }
      ctx.restore();
    };

    /** Rubble mound left after destruction (element-tinted). */
    const drawRubble = (alpha: number) => {
      ctx.save(); ctx.globalAlpha = alpha;
      ctx.fillStyle = 'rgba(0,0,0,.5)';
      ctx.beginPath(); ctx.ellipse(tx, ty + 9, 86, 14, 0, 0, Math.PI * 2); ctx.fill();
      const chunks: [number, number, number][] = [
        [-64, 0, 34], [-34, -16, 46], [0, -26, 54], [36, -14, 44], [66, 0, 32],
        [-18, -48, 34], [20, -42, 30], [-50, -8, 28], [52, -28, 26], [0, -66, 26],
      ];
      chunks.forEach(([dx, dy, sz], i) => {
        const g = ctx.createLinearGradient(tx + dx, ty + dy - sz, tx + dx, ty + dy);
        g.addColorStop(0, i % 2 ? '#776a5a' : '#5d5347'); g.addColorStop(1, '#2c2620');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(tx + dx - sz / 2, ty + dy);
        ctx.lineTo(tx + dx - sz / 4, ty + dy - sz * 0.8);
        ctx.lineTo(tx + dx + sz / 3, ty + dy - sz);
        ctx.lineTo(tx + dx + sz / 2, ty + dy - sz * 0.35);
        ctx.lineTo(tx + dx + sz / 2, ty + dy);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = primary; ctx.globalAlpha = alpha * 0.55;
        ctx.shadowColor = primary; ctx.shadowBlur = 8; ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(tx + dx - sz / 4, ty + dy - sz * 0.55);
        ctx.lineTo(tx + dx + sz / 5, ty + dy - sz * 0.3); ctx.stroke();
        ctx.shadowBlur = 0; ctx.globalAlpha = alpha;
      });
      ctx.restore();
    };

    const drawImpact = (elapsed: number) => {
      const t = Math.min(1, elapsed / IMPACT_MS);
      const fade = 1 - t;
      // Pillar destruction: freeze/melt flash → collapse → rubble.
      // Element tint: ice freezes white, toxic melts green, spectral
      // phases purple, fire chars orange, water soaks cyan.
      const elemTint: Record<string, string> = {
        diamondhead: 'rgba(224,254,255,.78)', stinkfly: 'rgba(132,204,22,.55)',
        ghostfreak: 'rgba(192,132,252,.5)', heatblast: 'rgba(255,106,0,.5)',
        ripjaws: 'rgba(34,211,238,.5)', xlr8: 'rgba(165,243,252,.55)',
      };
      if (t < 0.34) {
        // Struck: pillar flashes with the element, cracks glow, shakes
        const shake = (rand() - 0.5) * 7 * (1 - t * 2);
        ctx.save(); ctx.translate(shake, 0);
        drawPillar(1, elemTint[charId] ?? null, Math.min(1, t * 4));
        ctx.restore();
      } else if (t < 0.62) {
        // Collapsing: top half topples, body sinks into rubble
        const ct = (t - 0.34) / 0.28;
        ctx.save();
        ctx.translate(tx, ty); ctx.rotate(ct * 0.5); ctx.translate(-tx, -ty);
        ctx.globalAlpha = 1 - ct * 0.85;
        drawPillar(1 - ct * 0.85, elemTint[charId] ?? null, 1);
        ctx.restore(); ctx.globalAlpha = 1;
        drawRubble(Math.min(1, ct * 1.6));
      } else {
        drawRubble(1);
      }
      // Smoke / dust / steam rising from the wreck
      for (let i = 0; i < 16; i++) {
        const st = Math.max(0, Math.min(1, t * 1.15 - (i % 5) * 0.07));
        if (st <= 0) continue;
        const px = tx + Math.sin(i * 2.4) * 44 + st * ((i % 3) - 1) * 34;
        const py = ty - 14 - st * (110 + (i % 4) * 34);
        const pr = 13 + st * 34;
        const smokeCol = charId === 'heatblast' ? '70,58,52'
          : charId === 'diamondhead' ? '210,240,248'
          : charId === 'stinkfly' ? '110,150,60' : '120,118,125';
        ctx.fillStyle = `rgba(${smokeCol},${0.34 * (1 - st)})`;
        ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.fill();
      }
      // Elemental arcs / shards / droplets bursting from the pillar
      if (t > 0.06 && t < 0.8) {
        ctx.strokeStyle = accent; ctx.shadowColor = primary; ctx.shadowBlur = 14;
        ctx.lineWidth = 2.4;
        for (let i = 0; i < 6; i++) {
          const a = -Math.PI * (0.12 + i * 0.15);
          const len = 60 + t * 190 + (i % 3) * 36;
          ctx.globalAlpha = Math.max(0, 0.9 - t);
          ctx.beginPath();
          ctx.moveTo(tx, ty - 90);
          ctx.lineTo(tx + Math.cos(a) * len * 0.55, ty - 90 + Math.sin(a) * len * 0.55 + (i % 2 ? 14 : -14));
          ctx.lineTo(tx + Math.cos(a) * len, ty - 90 + Math.sin(a) * len);
          ctx.stroke();
        }
        ctx.globalAlpha = 1; ctx.shadowBlur = 0;
      }
      // Flash + core fireball
      glow(tx, ty - 26, 235 * (0.4 + t), primary, 0.8 * fade);
      glow(tx, ty - 26, 105 * (0.5 + t * 0.9), accent, 0.85 * fade);
      glow(tx, ty - 26, 52, '#ffffff', Math.max(0, 0.95 - t * 1.6));
      // Rising disaster column
      const colH = 240 * Math.min(1, t * 2.2);
      const col = ctx.createLinearGradient(0, ty, 0, ty - colH);
      col.addColorStop(0, primary); col.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.4 * fade;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(tx - 56 * (1 - t * 0.4), ty);
      ctx.quadraticCurveTo(tx - 20, ty - colH * 0.6, tx, ty - colH);
      ctx.quadraticCurveTo(tx + 20, ty - colH * 0.6, tx + 56 * (1 - t * 0.4), ty);
      ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 1;
      // Shockwave rings on the ground
      for (let i = 0; i < 2; i++) {
        const rt = Math.max(0, Math.min(1, t * 1.5 - i * 0.22));
        if (rt <= 0) continue;
        ctx.strokeStyle = i ? accent : primary;
        ctx.globalAlpha = (1 - rt) * 0.9;
        ctx.lineWidth = 5 - i * 1.6;
        ctx.shadowColor = primary; ctx.shadowBlur = 18;
        ctx.beginPath();
        ctx.ellipse(tx, ty + 6, 30 + rt * 300, 9 + rt * 74, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1; ctx.shadowBlur = 0;
      // Glowing ground cracks radiating from impact
      ctx.strokeStyle = primary;
      ctx.shadowColor = primary; ctx.shadowBlur = 12;
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2 + 0.4;
        const len = (60 + (i % 3) * 46) * Math.min(1, t * 3);
        ctx.globalAlpha = 0.9 * Math.max(0, 1 - t * 0.55);
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(tx, ty + 4);
        ctx.lineTo(tx + Math.cos(a) * len * 0.55, ty + 4 + Math.sin(a) * len * 0.2);
        ctx.lineTo(tx + Math.cos(a + 0.3) * len, ty + 4 + Math.sin(a + 0.3) * len * 0.34);
        ctx.stroke();
      }
      ctx.globalAlpha = 1; ctx.shadowBlur = 0;
      // Themed debris burst with gravity
      const lt = elapsed / 1000;
      for (const d of debris) {
        const x = tx + Math.cos(d.ang) * d.speed * lt;
        const y = ty - 18 + Math.sin(d.ang) * d.speed * lt + 340 * lt * lt;
        if (y > ty + 26) continue;
        const alpha = Math.max(0, 1 - lt / 1.05);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(d.spin * lt);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = d.hue > 0.72 ? accent : d.hue > 0.4 ? primary : '#e7e5e4';
        ctx.shadowColor = primary; ctx.shadowBlur = 10;
        if (charId === 'diamondhead' || charId === 'fourarms') {
          ctx.beginPath(); // shard / rock chunk
          ctx.moveTo(0, -d.size); ctx.lineTo(d.size * 0.7, d.size * 0.6);
          ctx.lineTo(-d.size * 0.7, d.size * 0.6); ctx.closePath(); ctx.fill();
        } else if (charId === 'upgrade' || charId === 'greymatter') {
          ctx.fillRect(-d.size / 2, -d.size / 2, d.size, d.size); // tech squares
        } else {
          ctx.beginPath(); ctx.arc(0, 0, d.size * 0.55, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    };

    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const elapsed = now - start;
      ctx.clearRect(0, 0, w, h);
      if (phase === 'target') {
        drawPillar(Math.min(1, elapsed / 320), null, 0);
        if (elapsed < 340) raf = requestAnimationFrame(tick);
      } else if (phase === 'rubble') {
        drawRubble(Math.max(0, 1 - elapsed / 2600));
        if (elapsed < 2600) raf = requestAnimationFrame(tick);
        else ctx.clearRect(0, 0, w, h);
      } else if (phase === 'flight') {
        drawPillar(1, null, 0);
        const t = Math.min(1, elapsed / FLIGHT_MS);
        const eased = t * (0.82 + 0.18 * t * t); // explosive launch, gravity accelerates the arc
        const pos = bez(eased);
        const ahead = bez(Math.min(1, eased + 0.02));
        const ang = Math.atan2(ahead.y - pos.y, ahead.x - pos.x);
        trail.push({ x: pos.x, y: pos.y, born: elapsed, size: 7 + Math.random() * 9, hue: Math.random() });
        // Themed trail particles
        for (let i = trail.length - 1; i >= 0; i--) {
          const p = trail[i];
          const age = (elapsed - p.born) / 420;
          if (age >= 1) { trail.splice(i, 1); continue; }
          ctx.globalAlpha = (1 - age) * 0.75;
          ctx.fillStyle = p.hue > 0.7 ? accent : primary;
          ctx.shadowColor = primary; ctx.shadowBlur = 14;
          const drift = charId === 'ghostfreak' || charId === 'heatblast' ? -age * 26 : age * 18;
          ctx.beginPath();
          ctx.arc(p.x + Math.sin(p.born) * 7, p.y + drift, p.size * (1 - age * 0.6), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1; ctx.shadowBlur = 0;
        const r = 34 + Math.sin(elapsed / 55) * 3.5;
        drawProjectile(pos.x, pos.y, r, elapsed / 1000, ang);
        if (t < 1) raf = requestAnimationFrame(tick);
      } else {
        drawImpact(elapsed);
        if (elapsed < IMPACT_MS) raf = requestAnimationFrame(tick);
        else ctx.clearRect(0, 0, w, h);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [charId, primary, accent, phase, runKey, reduced]);

  if (!phase) return null;
  return <canvas ref={canvasRef} className="projectile-canvas" aria-hidden="true" />;
}
