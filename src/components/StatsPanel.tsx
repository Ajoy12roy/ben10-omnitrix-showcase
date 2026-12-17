import { useEffect, useRef, useState } from 'react';
import type { Character } from '../data/characters';

const SHORT = ['POW', 'SPD', 'RNG', 'DEF', 'INT'];
const CX = 80;
const CY = 78;
const R = 54;

function point(i: number, value: number, radius = R) {
  const angle = (Math.PI * 2 * i) / 5 - Math.PI / 2;
  const r = (radius * value) / 100;
  return [CX + r * Math.cos(angle), CY + r * Math.sin(angle)] as const;
}
const polygon = (values: number[], radius = R) =>
  values.map((v, i) => point(i, v, radius).map(n => n.toFixed(1)).join(',')).join(' ');

/**
 * Premium glass DNA-scan panel: count-up numbers, segmented glowing bars,
 * an SVG radar chart that morphs between characters, and the Total Power
 * Index as an animated ring gauge.
 */
export default function StatsPanel({ character }: { character: Character }) {
  const target = character.stats.map(s => s.value);
  const total = target.reduce((a, b) => a + b, 0);
  const [shown, setShown] = useState<number[]>(target);
  const fromRef = useRef<number[]>(target);

  // Animate numbers + radar from the previous character's values to the new ones.
  useEffect(() => {
    const from = fromRef.current;
    const to = character.stats.map(s => s.value);
    const started = performance.now();
    const DURATION = 950;
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - started) / DURATION);
      const eased = 1 - Math.pow(1 - p, 3);
      const values = to.map((v, i) => from[i] + (v - from[i]) * eased);
      setShown(values);
      if (p < 1) raf = requestAnimationFrame(tick);
      else fromRef.current = to;
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); fromRef.current = to; };
  }, [character]);

  const shownTotal = shown.reduce((a, b) => a + b, 0);
  const ringC = 2 * Math.PI * 34;

  return (
    <aside className="stats" aria-label={`${character.name} stats`}>
      <div className="stats__head">
        <span>DNA SCAN</span><strong>{character.code}</strong>
      </div>
      <div className="stats__element">{character.element}</div>

      <div className="stats__viz">
        <svg className="radar" viewBox="0 0 160 156" role="img"
          aria-label={`Radar chart: ${character.stats.map(s => `${s.label} ${s.value}`).join(', ')}`}>
          {[25, 50, 75, 100].map(level => (
            <polygon key={level} className="radar__grid"
              points={polygon([level, level, level, level, level])} />
          ))}
          {character.stats.map((s, i) => {
            const [x, y] = point(i, 100);
            return <line key={s.label} className="radar__axis" x1={CX} y1={CY} x2={x} y2={y} />;
          })}
          <polygon className="radar__shape" points={polygon(shown)} />
          {shown.map((v, i) => {
            const [x, y] = point(i, v);
            return <circle key={i} className="radar__dot" cx={x} cy={y} r={3.2} />;
          })}
          {SHORT.map((label, i) => {
            const [x, y] = point(i, 128);
            return (
              <text key={label} className="radar__label" x={x} y={y + 3}
                textAnchor="middle">{label}</text>
            );
          })}
        </svg>

        <div className="ring" role="img" aria-label={`Total Power Index ${total} out of 500`}>
          <svg viewBox="0 0 84 84" aria-hidden="true">
            <circle className="ring__track" cx="42" cy="42" r="34" />
            <circle className="ring__arc" cx="42" cy="42" r="34"
              strokeDasharray={ringC}
              strokeDashoffset={ringC * (1 - shownTotal / 500)} />
          </svg>
          <div className="ring__value">
            <strong>{Math.round(shownTotal)}</strong>
            <span>POWER<br />INDEX</span>
          </div>
        </div>
      </div>

      <div key={character.id}>
        {character.stats.map((stat, i) => (
          <div className="stat" key={stat.label} style={{ animationDelay: `${i * 80}ms` }}>
            <div className="stat__row">
              <span>{stat.label}</span>
              <strong>{Math.round(shown[i] ?? stat.value)}</strong>
            </div>
            <div className="stat__track" role="img" aria-label={`${stat.label}: ${stat.value} out of 100`}>
              <div className="stat__fill" style={{ width: `${shown[i] ?? stat.value}%` }}>
                <i className="stat__tip" aria-hidden="true" />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="stats__species">
        <span>Species</span><strong>{character.species}</strong>
        <span>Homeworld</span><strong>{character.homeworld}</strong>
      </div>
    </aside>
  );
}
