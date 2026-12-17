import { useCallback, useEffect, useRef, useState } from 'react';
import { characters } from './data/characters';
import Atmosphere from './components/Atmosphere';
import StatsPanel from './components/StatsPanel';
import AuraCanvas from './components/AuraCanvas';
import ParticleCanvas, { type ParticleMode } from './components/ParticleCanvas';
import ProjectileCanvas, { type ProjectilePhase } from './components/ProjectileCanvas';
import { sound } from './lib/sound';

/**
 * V14 flow — spike-shock transformation + pro fighting combo:
 *   intro       wide horizontal watch at exact display centre, equal gaps
 *               to the left text card and right stats card, small Ben
 *               hologram above it, rings rotating (NO hand any more)
 *   hologram    click watch → small alien holograms orbit in a round ring
 *   blast       the chosen hologram stays SMALL, particles pull inward,
 *               then an instantaneous SPIKE SHOCK (sharp radial spikes,
 *               hard shockwave, flash only at the blast instant — NO
 *               cartoon light cone/pillar pouring beforehand); the watch
 *               shatters into particles (watch ONLY while switching)
 *   emerge      the character scales suddenly small → BIG from the blast
 *   aura        AURA pose: levitating power-up, own aura crackling
 *   windup      anticipation crouch, arm pulled back, charging
 *   swing       mid-throw frame, torso twisting
 *   throw       release + follow-through overshoot + flash move
 *   flight      the character's own projectile flies across the stage
 *   impact      disaster explosion where the projectile lands
 *   strike      DASH into the signature melee strike, second explosion
 *   victory     both arms raised up (no text label)
 *   idle        stands straight, NO watch — roster / arrows bring it back
 */
type Phase = 'intro' | 'hologram' | 'blast' | 'emerge' | 'aura'
  | 'windup' | 'swing' | 'throw' | 'flight' | 'impact' | 'strike'
  | 'victory' | 'idle';

const T = {
  blast: 1250,         // hologram small, inward charge → SPIKE SHOCK → watch shatters
  emerge: 750,         // character scales suddenly small → BIG (overshoot, settle)
  aura: 1500,          // levitating aura power-up (own aura skill)
  windup: 800,         // anticipation hold beat (slow, precise)
  swing: 230,          // explosive mid-swing frame
  throw: 220,          // release + follow-through overshoot
  flight: 800,
  impact: 1250,        // projectile DESTROYS the ruin pillar (elemental)
  strike: 1000,        // dash in → signature strike → dash back
  victory: 1800,
  idleAuto: 6000,      // idle → watch returns + hologram blast (auto mode)
  holoAutoPick: 7200,  // hologram → auto-select highlighted (auto mode)
};

/** Transparent cutouts: only the character, no background, no pedestal. */
export const charImage = (id: string) => `${import.meta.env.BASE_URL}characters/${id}.webp`;
export const actionImage = (id: string) => `${import.meta.env.BASE_URL}characters/${id}-action.webp`;
export const windupImage = (id: string) => `${import.meta.env.BASE_URL}characters/${id}-windup.webp`;
export const swingImage = (id: string) => `${import.meta.env.BASE_URL}characters/${id}-swing.webp`;
export const victoryImage = (id: string) => `${import.meta.env.BASE_URL}characters/${id}-victory.webp`;
export const auraImage = (id: string) => `${import.meta.env.BASE_URL}characters/${id}-aura.webp`;
export const strikeImage = (id: string) => `${import.meta.env.BASE_URL}characters/${id}-strike.webp`;
const hauntedBg = `${import.meta.env.BASE_URL}haunted-bg.webp`;

/** The ONE Omnitrix: wide horizontal disc at the exact display centre,
 *  equal gaps to the left text card and the right stats card, rings
 *  rotating. It exists ONLY while switching: intro, hologram orbit, and
 *  the hologram blast. During the fight and idle there is NO watch. */
function CenterWatch({ phase, label, active, onClick }: {
  phase: Phase; label: string; active: boolean; onClick: () => void;
}) {
  return (
    <button type="button"
      className={`hwatch center-watch${active ? ' is-active' : ''}${phase === 'blast' ? ' is-blasting' : ''}`}
      onClick={onClick} aria-label={label}>
      <span className="hwatch__glow" aria-hidden="true" />
      <span className="hwatch__disc" aria-hidden="true">
        <span className="hwatch__rim" />
        <span className="hwatch__top">
          <span className="hwatch__ticks">
            {Array.from({ length: 24 }).map((_, i) => (
              <i key={i} style={{ '--r': `${i * 15}deg` } as React.CSSProperties} />
            ))}
          </span>
          <span className="hwatch__ringseg" />
          <span className="hwatch__face">
            <svg viewBox="0 0 100 100">
              <path d="M22 16 H78 L50 50 Z M22 84 H78 L50 50 Z" fill="#7CFC00" />
            </svg>
          </span>
        </span>
      </span>
    </button>
  );
}

export default function App() {
  const params = new URLSearchParams(window.location.search);
  const still = params.has('still');
  const startChar = characters.findIndex(c => c.id === params.get('char'));
  const phaseParam = params.get('phase') as Phase | null;
  const validPhases: Phase[] = ['intro', 'hologram', 'blast', 'emerge', 'aura', 'windup', 'swing', 'throw', 'flight', 'impact', 'strike', 'victory', 'idle'];
  const [phase, setPhase] = useState<Phase>(
    still && phaseParam && validPhases.includes(phaseParam) ? phaseParam
    : still && startChar > 0 ? 'idle' : 'intro');
  const [index, setIndex] = useState(startChar > 0 ? startChar : 0);
  const [highlight, setHighlight] = useState(startChar > 0 ? startChar : 1); // hologram selector (aliens 1..10)
  const [auto, setAuto] = useState(!still);
  const [musicOn, setMusicOn] = useState(true);
  const [sfxOn, setSfxOn] = useState(true);
  const [auraOn, setAuraOn] = useState(true);
  const [hovering, setHovering] = useState(false);
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const [runKey, setRunKey] = useState(0);
  const [progress, setProgress] = useState(0);
  // V9 round hologram orbit: continuous angle (deg), front alien = highlighted
  const [orbitAngle, setOrbitAngle] = useState(90);
  const [orbitRadius, setOrbitRadius] = useState(() => (window.innerWidth < 680 ? 126 : 178));
  useEffect(() => {
    const onResize = () => setOrbitRadius(window.innerWidth < 680 ? 126 : 178);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  const [orbitHover, setOrbitHover] = useState(false);
  const orbitPauseUntil = useRef(0);
  const highlightRef = useRef(highlight);
  highlightRef.current = highlight;
  const stageRef = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const reduced = useRef(
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  ).current;

  const inSelector = phase === 'intro' || phase === 'hologram';
  const showSelector = inSelector || phase === 'blast';
  const showWatch = phase === 'intro' || phase === 'hologram' || phase === 'blast';
  const displayIndex = phase === 'hologram' ? highlight : index;
  const current = characters[displayIndex];
  const chosen = characters[index];
  const busy = phase !== 'intro' && phase !== 'hologram' && phase !== 'idle';

  useEffect(() => {
    characters.forEach(ch => {
      [charImage(ch.id), actionImage(ch.id), windupImage(ch.id), swingImage(ch.id), victoryImage(ch.id), auraImage(ch.id), strikeImage(ch.id)].forEach(src => { const img = new Image(); img.src = src; });
    });
    const bg = new Image(); bg.src = hauntedBg;
  }, []);

  const later = useCallback((fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  }, []);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  /**
   * Pro fighting combo. With `withBlast`, the watch + hologram orbit are
   * on stage: the chosen hologram flies to centre, charges and BLASTS,
   * the watch dissolves in the blast light and the character emerges
   * from the blast particles. Replay runs the combo only (no watch).
   * Combo: emerge → aura power-up → windup → swing → release → projectile
   * flight → disaster impact → dash signature strike → arms-up victory.
   */
  const runCombo = useCallback((target: number, withBlast: boolean) => {
    setIndex(target);
    setHighlight(target === 0 ? 1 : target);
    setRunKey(k => k + 1);
    if (reduced) { setPhase('idle'); return; }
    let at = 0;
    if (withBlast) {
      setPhase('blast');
      sound.energyBlast();
      at += T.blast;
      later(() => { setPhase('emerge'); sound.materialize(); }, at);
      at += T.emerge;
    }
    later(() => { setPhase('aura'); sound.power(); }, at);
    at += T.aura;
    later(() => setPhase('windup'), at);
    at += T.windup;
    later(() => { setPhase('swing'); sound.throwWhoosh(); }, at);
    at += T.swing;
    later(() => setPhase('throw'), at);
    at += T.throw;
    later(() => setPhase('flight'), at);
    at += T.flight;
    later(() => { setPhase('impact'); sound.destruction(characters[target].id); }, at);
    at += T.impact;
    later(() => { setPhase('strike'); sound.strikeSlash(); }, at);
    at += T.strike;
    later(() => { setPhase('victory'); sound.victory(); }, at);
    at += T.victory;
    later(() => setPhase('idle'), at);
  }, [later, reduced]);

  const openHologram = useCallback((fromIndex: number) => {
    // Highlight the next alien after the current form
    const nextAlien = fromIndex >= 10 ? 1 : Math.max(1, fromIndex + 1);
    setHighlight(nextAlien);
    setPhase('hologram');
    sound.holoOpen();
  }, []);

  /** Any pick (hologram / roster / card) → watch + orbit return, hologram blasts. */
  const selectCharacter = useCallback((target: number) => {
    sound.unlock();
    if (busy) return;
    sound.watchClick();
    runCombo(target, true);
  }, [busy, runCombo]);

  const onWatchClick = useCallback(() => {
    sound.unlock();
    if (busy) return;
    if (phase === 'intro') { sound.watchClick(); openHologram(0); }
    else if (phase === 'hologram') { sound.watchClick(); runCombo(highlight, true); }
  }, [busy, phase, highlight, openHologram, runCombo]);

  const cycleHighlight = useCallback((dir: 1 | -1) => {
    const nextH = highlightRef.current + dir;
    const wrapped = nextH > 10 ? 1 : nextH < 1 ? 10 : nextH;
    setHighlight(wrapped);
    // Rotate the round orbit so the chosen alien swings to the front
    orbitPauseUntil.current = Date.now() + 1400;
    setOrbitAngle(90 - (wrapped - 1) * 36);
    sound.holoTick();
  }, []);

  // Round hologram orbit: continuous rotation, front alien is highlighted.
  // Pauses on hover / briefly after arrow-key nudges. Highlight tick sound on change.
  useEffect(() => {
    if (phase !== 'hologram' || reduced) return;
    let raf = 0; let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(64, now - last); last = now;
      if (!orbitHover && Date.now() > orbitPauseUntil.current) {
        setOrbitAngle(a => {
          const next = a - dt * 0.02; // 20deg/s → one alien every 1.8s
          const front = ((Math.round((90 - next) / 36) % 10) + 10) % 10 + 1;
          if (front !== highlightRef.current) {
            highlightRef.current = front;
            setHighlight(front);
            sound.holoTick();
          }
          return next;
        });
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [phase, reduced, orbitHover]);

  // When the selector opens, align the orbit so the highlighted alien is front
  useEffect(() => {
    if (phase === 'hologram') setOrbitAngle(90 - (highlightRef.current - 1) * 36);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  // Auto mode: hologram auto-picks, idle reopens the selector
  useEffect(() => {
    if (!auto || hovering || reduced) return;
    if (phase === 'hologram') {
      const id = window.setTimeout(() => runCombo(highlightRef.current, true), T.holoAutoPick);
      return () => clearTimeout(id);
    }
    if (phase === 'idle') {
      const started = Date.now();
      const id = window.setInterval(() => {
        const p = (Date.now() - started) / T.idleAuto;
        if (p >= 1) { clearInterval(id); setProgress(0); runCombo(index >= 10 ? 1 : index + 1, true); }
        else setProgress(p);
      }, 50);
      return () => { clearInterval(id); setProgress(0); };
    }
  }, [auto, hovering, phase, index, reduced, runCombo]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (busy) return;
      if (phase === 'hologram') {
        if (e.key === 'ArrowRight') cycleHighlight(1);
        if (e.key === 'ArrowLeft') cycleHighlight(-1);
        if (e.key === 'Enter' || e.key === ' ') { sound.unlock(); runCombo(highlight, true); }
      } else if (phase === 'idle' || phase === 'intro') {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { sound.unlock(); openHologram(index); }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [busy, phase, highlight, index, cycleHighlight, runCombo, openHologram]);

  const onMouseMove = (e: React.MouseEvent) => {
    if (reduced) return;
    setParallax({
      x: (e.clientX / window.innerWidth - 0.5) * 2,
      y: (e.clientY / window.innerHeight - 0.5) * 2,
    });
  };

  const theme = {
    '--primary': current.colors.primary,
    '--secondary': current.colors.secondary,
    '--accent': current.colors.accent,
    '--deep': current.colors.deep,
    '--glow': current.colors.glow,
  } as React.CSSProperties;

  const particleMode: ParticleMode =
    phase === 'emerge' ? 'converge'
    : phase === 'victory' ? 'burst'
    : null;

  const projectilePhase: ProjectilePhase =
    phase === 'windup' || phase === 'swing' || phase === 'throw' ? 'target'
    : phase === 'flight' ? 'flight'
    : phase === 'impact' ? 'impact'
    : phase === 'strike' || phase === 'victory' ? 'rubble' : null;
  // Aura ignites at the aura power-up, burns through the whole combo
  const powering = phase === 'aura' || phase === 'windup' || phase === 'swing'
    || phase === 'throw' || phase === 'flight' || phase === 'impact' || phase === 'strike';

  return (
    <div className="app" style={theme}>
      <header className="nav">
        <a className="logo" href="#showcase" aria-label="Omnitrix Showcase home">
          <span className="logo__mark" aria-hidden="true">
            <svg viewBox="0 0 100 100"><path d="M22 16 H78 L50 50 Z M22 84 H78 L50 50 Z" fill="#7CFC00" /></svg>
          </span>
          OMNITRIX<span>SHOWCASE</span>
        </a>
        <nav aria-label="Main">
          <a href="#showcase">Showcase</a>
          <a href="#aliens">Aliens</a>
          <a href="#omnitrix">The Omnitrix</a>
        </nav>
        <div className="nav__tools">
          <button type="button" onClick={() => setAuto(a => !a)} aria-pressed={auto}
            aria-label={auto ? 'Pause auto mode' : 'Resume auto mode'}>
            {auto ? '❚❚ Auto' : '▶ Auto'}
          </button>
          <button type="button" onClick={() => setAuraOn(a => !a)} aria-pressed={auraOn}
            aria-label={auraOn ? 'Turn aura skills off' : 'Turn aura skills on'}>
            {auraOn ? '✦ Aura' : 'Aura Off'}
          </button>
          <button type="button"
            onClick={() => { const on = !musicOn; setMusicOn(on); sound.setMusic(on); }}
            aria-pressed={musicOn} aria-label={musicOn ? 'Turn background music off' : 'Turn background music on'}>
            {musicOn ? '🎵 Music' : 'Music Off'}
          </button>
          <button type="button"
            onClick={() => { const on = !sfxOn; setSfxOn(on); sound.setSfx(on); }}
            aria-pressed={sfxOn} aria-label={sfxOn ? 'Mute sound effects' : 'Unmute sound effects'}>
            {sfxOn ? '🔊' : '🔇'}
          </button>
        </div>
      </header>

      <main>
        <section id="showcase"
          className={`hero hero--${phase}${powering ? ' hero--fighting' : ''}${still ? ' hero--still' : ''}`}
          onMouseMove={onMouseMove}
          onMouseEnter={() => setHovering(true)} onMouseLeave={() => setHovering(false)}>
          {/* Haunted mysterious background + aura-colour overlay */}
          <div className="haunted" aria-hidden="true"
            style={{ backgroundImage: `url(${hauntedBg})`, transform: `translate(${parallax.x * -10}px, ${parallax.y * -6}px) scale(1.04)` }} />
          <div className="haunted__tint" aria-hidden="true" />
          {/* Action-scene background: environment changes with the move */}
          <div className={`scene-fx scene-fx--${chosen.aura.type}${powering || phase === 'victory' || phase === 'emerge' ? ' is-on' : ''}`}
            key={`scene-${chosen.id}`} aria-hidden="true">
            <span className="scene-fx__wash" />
            <span className="scene-fx__pattern" />
            <span className="scene-fx__edges" />
            {Array.from({ length: 26 }).map((_, i) => (
              <span key={i} className="scene-fx__mote" style={{
                '--x': `${3 + (i * 37) % 94}%`,
                '--s': `${2 + (i % 4) * 2}px`,
                '--delay': `${(i % 9) * 0.45}s`,
                '--drift': `${((i % 5) - 2) * 26}px`,
              } as React.CSSProperties} />
            ))}
          </div>
          <Atmosphere color={current.colors.primary} reduced={reduced} />

          {(powering || phase === 'victory') && (
            <div className="arena" key={`arena-${runKey}`} aria-hidden="true">
              <span className="arena__vortex" />
              <span className="arena__speedlines" />
              <span className="arena__darken" />
              {Array.from({ length: 22 }).map((_, i) => (
                <span key={i} className="arena__ember" style={{
                  '--x': `${6 + (i * 41) % 88}%`,
                  '--s': `${3 + (i % 4) * 2}px`,
                  '--delay': `${(i % 7) * 0.32}s`,
                  '--drift': `${((i % 5) - 2) * 34}px`,
                } as React.CSSProperties} />
              ))}
            </div>
          )}

          {(phase === 'throw' || phase === 'impact' || phase === 'strike') && (
            <div className={`flashmove flashmove--${phase}`} key={`flash-${phase}-${runKey}`} aria-hidden="true">
              <span className="flashmove__lines" />
              <span className="flashmove__core" />
              <span className="flashmove__vignette" />
            </div>
          )}

          {/* Left: story / selector instructions */}
          <div className="hero__copy" key={`copy-${phase === 'hologram' ? 'holo' : current.id}`}>
            {phase === 'intro' ? (
              <>
                <p className="eyebrow">THE OMNITRIX AWAITS</p>
                <h1>IT'S HERO<br />TIME.</h1>
                <p className="tagline">TEN ALIENS. ONE WATCH.</p>
                <p className="desc">
                  The Omnitrix holds the DNA of ten alien heroes. Click the watch at the
                  centre and their holograms will rise — choose a form and its hologram
                  spike-shocks into the hero at full size, who unleashes its aura, its projectile,
                  and its signature strike.
                </p>
                <button type="button" className="replay-move" onClick={onWatchClick}>
                  ⌚ Click the Omnitrix
                </button>
              </>
            ) : phase === 'hologram' ? (
              <>
                <p className="eyebrow">SELECT YOUR ALIEN</p>
                <h1>{current.name.toUpperCase()}</h1>
                <p className="tagline">{current.tagline}</p>
                <p className="desc">{current.description}</p>
                <ul className="moves" aria-label="Signature moves">
                  {current.moves.map(m => <li key={m}>{m}</li>)}
                </ul>
                <button type="button" className="replay-move" onClick={() => selectCharacter(highlight)}>
                  Spike-shock into {current.name} →
                </button>
              </>
            ) : (
              <>
                <p className="eyebrow">{String(index).padStart(2, '0')} — {index === 0 ? 'THE HERO' : `ALIEN ${String(index).padStart(2, '0')} / 10`} · {chosen.species.toUpperCase()}</p>
                <h1>{chosen.name.toUpperCase()}</h1>
                <p className="tagline">{chosen.tagline}</p>
                <p className="desc">{chosen.description}</p>
                <ul className="moves" aria-label="Signature moves">
                  {chosen.moves.map(m => <li key={m}>{m}</li>)}
                </ul>
                <div className="hero__badge">
                  <span>{chosen.code}</span>
                  <strong>{chosen.element}</strong>
                </div>
                <button type="button" className="replay-move"
                  onClick={() => { sound.unlock(); if (!busy) runCombo(index, false); }}
                  disabled={busy || reduced}
                  aria-label={`Replay ${chosen.name}'s fighting combo`}>
                  ↻ Replay combo
                </button>
              </>
            )}
          </div>

          {/* Center stage */}
          <div className="stage" ref={stageRef}>
            <div className="stage__halo" aria-hidden="true" />
            <div className="stage__ground" aria-hidden="true">
              <span className="stage__shadow" />
              <span className="stage__groundglow" />
            </div>

            {showSelector ? (
              <div className={`selector${phase === 'blast' ? ' is-blasting' : ''}`}>
                {phase === 'intro' || (phase === 'blast' && index === 0) ? (
                  <div className="orbit-stage orbit-stage--intro" aria-hidden="true">
                    <span className="orbit-ring" />
                    <div className={`ben-holo${phase === 'blast' ? ' is-blasting' : ''}`}>
                      <img src={charImage('ben')} alt="" draggable={false} />
                    </div>
                  </div>
                ) : (
                  <div className={`orbit-stage${orbitHover || reduced ? ' is-paused' : ''}`}
                    role="listbox" aria-label="Alien hologram orbit selector"
                    onMouseLeave={() => setOrbitHover(false)}>
                    <span className="orbit-ring" aria-hidden="true" />
                    <span className="orbit-ring orbit-ring--inner" aria-hidden="true" />
                    {characters.slice(1).map((ch, i) => {
                      const idx = i + 1;
                      const theta = ((orbitAngle + i * 36) * Math.PI) / 180;
                      const depth = Math.sin(theta); // 1 = front, -1 = back
                      const x = Math.cos(theta) * orbitRadius;
                      const y = depth * (orbitRadius * 0.34);
                      const scale = 0.66 + (depth + 1) * 0.27;
                      return (
                        <button key={ch.id} type="button" role="option"
                          aria-selected={idx === highlight}
                          aria-label={`Select ${ch.name}`}
                          className={`orbit-item${idx === highlight ? ' is-highlighted' : ''}${phase === 'blast' ? (idx === index ? ' is-blasting' : ' is-scattering') : ''}`}
                          style={{
                            transform: `translate(calc(-50% + ${x.toFixed(1)}px), calc(-50% + ${y.toFixed(1)}px)) scale(${scale.toFixed(3)})`,
                            opacity: 0.42 + (depth + 1) * 0.29,
                            zIndex: phase === 'blast' && idx === index ? 60 : Math.round(20 + depth * 10),
                            filter: `brightness(${0.72 + (depth + 1) * 0.22})`,
                            '--c': ch.colors.primary,
                            '--ox': `${x.toFixed(1)}px`,
                            '--oy': `${y.toFixed(1)}px`,
                            '--os': scale.toFixed(3),
                          } as React.CSSProperties}
                          onMouseEnter={() => setOrbitHover(true)}
                          onClick={() => selectCharacter(idx)}>
                          <img src={charImage(ch.id)} alt="" draggable={false} />
                        </button>
                      );
                    })}
                    <p className="orbit-name" aria-hidden="true">{characters[highlight].name}</p>
                  </div>
                )}


              </div>
            ) : (
              <>
                {auraOn && <AuraCanvas aura={chosen.aura} active={powering} layer="back" reduced={reduced} />}
                <div className={`stage__char${powering && auraOn ? ' is-levitating' : ''}`}
                  key={`char-${chosen.id}-${runKey}`}
                  style={{ transform: `translate(${parallax.x * 6}px, ${parallax.y * 8 - 30}px)` }}>
                  {/* Frame-by-frame limb animation: emerge → aura (arms
                      spread, levitating) → windup → swing → action (release)
                      → strike (signature melee) → victory (both arms up) */}
                  <div className={`char-seq seq--${phase}`}>
                    <img className="char-main char-idle" src={charImage(chosen.id)}
                      alt={`${chosen.name}, full-body transparent cutout, both legs and shoes fully visible`}
                      draggable={false} />
                    <img className="char-main char-aura" src={auraImage(chosen.id)}
                      alt="" aria-hidden="true" draggable={false} />
                    <img className="char-main char-windup" src={windupImage(chosen.id)}
                      alt="" aria-hidden="true" draggable={false} />
                    <img className="char-main char-swing" src={swingImage(chosen.id)}
                      alt="" aria-hidden="true" draggable={false} />
                    {phase === 'strike' && (
                      <img className="char-main char-ghost char-ghost--strike" src={strikeImage(chosen.id)}
                        alt="" aria-hidden="true" draggable={false} />
                    )}
                    {(phase === 'swing' || phase === 'throw') && (
                      <>
                        <img className="char-main char-ghost char-ghost--a" src={windupImage(chosen.id)}
                          alt="" aria-hidden="true" draggable={false} />
                        <img className="char-main char-ghost char-ghost--b" src={swingImage(chosen.id)}
                          alt="" aria-hidden="true" draggable={false} />
                        <img className="char-main char-ghost char-ghost--c" src={actionImage(chosen.id)}
                          alt="" aria-hidden="true" draggable={false} />
                      </>
                    )}
                    <img className="char-main char-action" src={actionImage(chosen.id)}
                      alt="" aria-hidden="true" draggable={false} />
                    <img className="char-main char-strike" src={strikeImage(chosen.id)}
                      alt="" aria-hidden="true" draggable={false} />
                    <img className="char-main char-victory" src={victoryImage(chosen.id)}
                      alt="" aria-hidden="true" draggable={false} />
                  </div>
                </div>
                {auraOn && <AuraCanvas aura={chosen.aura} active={powering} layer="front" reduced={reduced} />}
                <ProjectileCanvas charId={chosen.id} primary={chosen.colors.primary}
                  accent={chosen.colors.accent} phase={projectilePhase}
                  runKey={runKey} reduced={reduced} />
                <ParticleCanvas mode={particleMode} color={chosen.colors.primary}
                  accent={chosen.colors.accent} runKey={runKey} reduced={reduced} />

                {phase === 'emerge' && (
                  <div className="emerge-light" key={`emerge-${runKey}`} aria-hidden="true">
                    <span className="emerge-light__ring" />
                    {Array.from({ length: 14 }).map((_, i) => (
                      <span key={i} className="spike-shard spike-shard--emerge" style={{
                        '--a': `${i * 25.7 + (i % 3) * 6}deg`,
                        '--len': `${90 + (i % 4) * 42}px`,
                      } as React.CSSProperties} />
                    ))}
                  </div>
                )}
                {phase === 'strike' && (
                  <div className="strike-fx" key={`strike-${runKey}`} aria-hidden="true">
                    <span className="strike-fx__slash" />
                    <span className="strike-fx__slash strike-fx__slash--b" />
                    <span className="strike-fx__burst" />
                    <span className="strike-fx__ring" />
                  </div>
                )}
                {(phase === 'aura' || phase === 'windup' || phase === 'swing' || phase === 'throw' || phase === 'flight' || phase === 'strike') && (
                  <div className="move-label" key={`label-${runKey}`} aria-hidden="true">
                    <span>{phase === 'aura' ? chosen.aura.name.toUpperCase()
                      : phase === 'strike' ? 'SIGNATURE STRIKE'
                      : `${chosen.signature.toUpperCase()} — ${chosen.aura.name.toUpperCase()}`}</span>
                    <strong>{phase === 'aura' ? chosen.aura.name
                      : phase === 'strike' ? chosen.strike
                      : chosen.projectile}</strong>
                  </div>
                )}
              </>
            )}

            {/* The watch exists ONLY while switching: intro, hologram
                orbit, and the hologram blast. Never during fight/idle. */}
            {showWatch && (
              <CenterWatch phase={phase} active={phase === 'blast'}
                onClick={onWatchClick}
                label={phase === 'intro'
                  ? 'Click the Omnitrix to reveal the alien holograms'
                  : phase === 'hologram'
                    ? `Transform into ${characters[highlight].name}`
                    : 'Transforming'} />
            )}
            {phase === 'blast' && (
              <div className="blast-scene" key={`blast-${runKey}`} aria-hidden="true">
                {/* Charge: particles pulled INWARD (no light pouring out) */}
                {Array.from({ length: 22 }).map((_, i) => (
                  <span key={`in-${i}`} className="charge-mote" style={{
                    '--a': `${(i * 137.5) % 360}deg`,
                    '--d': `${130 + (i % 5) * 38}px`,
                    '--delay': `${(i % 6) * 0.07}s`,
                  } as React.CSSProperties} />
                ))}
                {/* Spike shock: sharp radial energy spikes at the instant */}
                {Array.from({ length: 20 }).map((_, i) => (
                  <span key={`sp-${i}`} className="spike-shard" style={{
                    '--a': `${i * 18 + (i % 3) * 5}deg`,
                    '--len': `${120 + (i % 5) * 52}px`,
                    '--delay': `${(i % 4) * 0.012}s`,
                  } as React.CSSProperties} />
                ))}
                <span className="blast-flash" />
                <span className="blast-ring" />
                <span className="blast-ring blast-ring--late" />
                <span className="blast-shock" />
                {Array.from({ length: 30 }).map((_, i) => (
                  <span key={i} className="blast-spark" style={{
                    '--a': `${(i * 137.5) % 360}deg`,
                    '--d': `${150 + (i % 6) * 52}px`,
                    '--s': `${3 + (i % 4) * 3}px`,
                    '--delay': `${(i % 5) * 0.02}s`,
                  } as React.CSSProperties} />
                ))}
              </div>
            )}
            {(phase === 'intro' || phase === 'hologram') && (
              <p className="watch-hint" aria-hidden="true">
                {phase === 'intro' && 'Click the Omnitrix'}
                {phase === 'hologram' && `Click a hologram — spike shock into ${characters[highlight].name}`}
              </p>
            )}
            {phase === 'idle' && (
              <p className="idle-hint" aria-hidden="true">
                Pick a roster alien or press → — the watch returns for the next transformation
              </p>
            )}
          </div>

          {/* Right: stats card (watch sits in the gap between the two cards) */}
          <div className="hero__side">
            <StatsPanel character={current} />
            <p className="next-up">
              {phase === 'intro' && <>The watch is <strong>waiting…</strong></>}
              {phase === 'hologram' && <>Selected: <strong>{characters[highlight].name}</strong></>}
              {busy && <strong>⚡ {phase === 'strike' ? chosen.strike : chosen.projectile}</strong>}
              {phase === 'idle' && <>Pick the <strong>next alien</strong> below — its hologram will blast</>}
            </p>
          </div>

          <button type="button" className="arrow arrow--prev" aria-label="Previous alien hologram"
            onClick={() => { sound.unlock(); if (phase === 'hologram') cycleHighlight(-1); else if (!busy) openHologram(index); }}>‹</button>
          <button type="button" className="arrow arrow--next" aria-label="Next alien hologram"
            onClick={() => { sound.unlock(); if (phase === 'hologram') cycleHighlight(1); else if (!busy) openHologram(index); }}>›</button>

          <div className="roster" role="tablist" aria-label="Choose a character">
            {characters.map((ch, i) => (
              <button key={ch.id} type="button" role="tab"
                aria-selected={i === displayIndex}
                className={`roster__item ${i === displayIndex ? 'is-active' : ''}`}
                style={{ '--c': ch.colors.primary } as React.CSSProperties}
                onClick={() => selectCharacter(i)}
                aria-label={`Transform into ${ch.name}`} title={ch.name}>
                <img src={charImage(ch.id)} alt="" draggable={false} loading="lazy" />
                <em>{ch.name}</em>
              </button>
            ))}
          </div>

          <div className="autobar" aria-hidden="true">
            <i style={{ width: `${(auto && !hovering && phase === 'idle' ? progress : 0) * 100}%` }} />
          </div>
          <p className="sr-only" aria-live="polite">
            {phase === 'intro' && 'The Omnitrix watch. Click it to reveal the alien holograms.'}
            {phase === 'hologram' && `Choose an alien. ${characters[highlight].name} highlighted.`}
            {busy && `${chosen.name} emerges from the hologram blast, ignites the ${chosen.aura.name}, throws the ${chosen.projectile}, lands the ${chosen.strike}, and raises both arms in victory.`}
            {phase === 'idle' && `Now showing ${chosen.name}.`}
          </p>
        </section>

        <section id="aliens" className="index-section">
          <h2>THE ALIEN INDEX</h2>
          <p>Ten DNA samples. One watch. Pick a card and the Omnitrix does the rest.</p>
          <div className="cards">
            {characters.slice(1).map((ch, i) => (
              <button key={ch.id} type="button" className="card"
                style={{ '--c': ch.colors.primary, '--g': ch.colors.glow } as React.CSSProperties}
                onClick={() => {
                  document.getElementById('showcase')?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
                  selectCharacter(i + 1);
                }}
                aria-label={`Transform into ${ch.name}`}>
                <span className="card__art">
                  <img src={charImage(ch.id)} alt="" draggable={false} loading="lazy" />
                </span>
                <strong>{ch.name}</strong>
                <span>{ch.species} · {ch.homeworld}</span>
                <em>{ch.element}</em>
              </button>
            ))}
          </div>
        </section>

        <section id="omnitrix" className="lore">
          <div className="lore__dial" aria-hidden="true">
            <svg viewBox="0 0 100 100"><path d="M22 16 H78 L50 50 Z M22 84 H78 L50 50 Z" fill="#7CFC00" /></svg>
          </div>
          <div>
            <h2>ONE WATCH. TEN WAYS TO BE A HERO.</h2>
            <p>
              The Omnitrix stores the DNA of alien species from across the galaxy. Click the
              watch, choose a hologram, and it spike-shocks — a hard radial blast
              and Ben Tennyson becomes someone — or something — entirely new: a living
              volcano, a crystal fortress, a ghost. The watch vanishes while each form
              fights: aura power-up, its own themed projectile hurled into a disaster,
              a dashing signature strike, then both arms raised in victory.
            </p>
            <button type="button" className="lore__cta"
              onClick={() => {
                document.getElementById('showcase')?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
                sound.unlock();
                if (!busy) openHologram(index);
              }}>
              Open the Omnitrix →
            </button>
          </div>
        </section>
      </main>

      <footer>
        <p>Unofficial fan project made for fun and learning. Ben 10 and all related names belong to their respective owners. Character renders and the haunted background here are original AI-generated artwork created for this project, not official artwork. All sound is synthesized in your browser — no audio files.</p>
      </footer>
    </div>
  );
}
