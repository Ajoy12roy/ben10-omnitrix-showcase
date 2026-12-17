/**
 * Synthesized sound engine — no audio files.
 * Dark ambient background music (pad chords + slow arpeggio) plus
 * distinct SFX for the watch, holograms, materialization, power
 * unleash and the victory celebration. Starts on first user gesture
 * (browser autoplay policy), low volume, fully toggleable.
 */

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let musicGain: GainNode | null = null;
let sfxGain: GainNode | null = null;
let musicTimer: number | null = null;
let step = 0;
let musicOn = true;
let sfxOn = true;

// A-minor dark progression: Am – F – Dm – E (frequencies in Hz)
const CHORDS: number[][] = [
  [110.0, 164.81, 220.0, 261.63],   // Am
  [87.31, 130.81, 174.61, 220.0],   // F
  [73.42, 110.0, 146.83, 174.61],   // Dm
  [82.41, 123.47, 164.81, 207.65],  // E
];
const ARP = [440, 523.25, 659.25, 880, 659.25, 523.25, 493.88, 392];

function ensure(): AudioContext | null {
  try {
    if (!ctx) {
      ctx = new AudioContext();
      master = ctx.createGain();
      master.gain.value = 0.9;
      master.connect(ctx.destination);
      musicGain = ctx.createGain();
      musicGain.gain.value = musicOn ? 0.16 : 0;
      musicGain.connect(master);
      sfxGain = ctx.createGain();
      sfxGain.gain.value = sfxOn ? 0.9 : 0;
      sfxGain.connect(master);
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(
  freq: number, dur: number, type: OscillatorType, vol: number,
  dest: GainNode, slideTo?: number, delay = 0,
) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + Math.min(0.04, dur * 0.2));
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(dest);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise(dur: number, vol: number, filterFreq: number, delay = 0, sweepTo?: number) {
  if (!ctx || !sfxGain) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(filterFreq, t0);
  if (sweepTo) filter.frequency.exponentialRampToValueAtTime(sweepTo, t0 + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(g).connect(sfxGain);
  src.start(t0);
}

function padChord(freqs: number[]) {
  if (!ctx || !musicGain) return;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 720;
  filter.connect(musicGain);
  freqs.forEach((f, i) => {
    // Two detuned oscillators per note = slow, haunted chorus shimmer
    [-4, 4].forEach(detune => {
      if (!ctx) return;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = i === 0 ? 'sine' : 'triangle';
      osc.frequency.value = f;
      osc.detune.value = detune;
      const t0 = ctx.currentTime;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.055, t0 + 1.4);
      g.gain.setValueAtTime(0.055, t0 + 3.2);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 4.6);
      osc.connect(g).connect(filter);
      osc.start(t0);
      osc.stop(t0 + 4.7);
    });
  });
}

function musicStep() {
  if (!ctx || !musicGain) return;
  const bar = Math.floor(step / 8) % CHORDS.length;
  if (step % 8 === 0) padChord(CHORDS[bar]);
  // Sparse, echoing arpeggio pluck
  if (step % 2 === 0) {
    const note = ARP[(step / 2 + bar * 2) % ARP.length];
    tone(note, 1.1, 'sine', 0.045, musicGain);
    tone(note * 2, 0.7, 'sine', 0.012, musicGain, undefined, 0.02);
  }
  step++;
}

export const sound = {
  /** Call on first user interaction: unlocks audio + starts music. */
  unlock() {
    if (!ensure()) return;
    if (musicTimer === null) {
      musicStep();
      musicTimer = window.setInterval(musicStep, 500);
    }
  },
  setMusic(on: boolean) {
    musicOn = on;
    if (ctx && musicGain) {
      musicGain.gain.cancelScheduledValues(ctx.currentTime);
      musicGain.gain.linearRampToValueAtTime(on ? 0.16 : 0, ctx.currentTime + 0.6);
    }
    if (on) this.unlock();
  },
  setSfx(on: boolean) {
    sfxOn = on;
    if (ctx && sfxGain) sfxGain.gain.value = on ? 0.9 : 0;
  },
  /** Mechanical watch click + dial whir */
  watchClick() {
    if (!ensure() || !sfxGain) return;
    noise(0.05, 0.25, 4200);
    tone(220, 0.12, 'square', 0.05, sfxGain, 440);
    tone(880, 0.28, 'sine', 0.07, sfxGain, 1320, 0.05);
    noise(0.35, 0.05, 2600, 0.04, 700);
  },
  /** Hologram carousel tick as the highlight rotates */
  holoTick() {
    if (!ensure() || !sfxGain) return;
    tone(1560, 0.09, 'sine', 0.035, sfxGain, 1180);
  },
  /** Hologram selector opens: rising sci-fi sweep + hum */
  holoOpen() {
    if (!ensure() || !sfxGain) return;
    tone(320, 0.7, 'sine', 0.08, sfxGain, 1280);
    tone(641, 0.7, 'triangle', 0.04, sfxGain, 2560, 0.03);
    noise(0.6, 0.035, 900, 0, 3600);
  },
  /** Particles converge and the character materializes */
  materialize() {
    if (!ensure() || !sfxGain) return;
    [660, 880, 1108, 1318, 1760].forEach((f, i) =>
      tone(f, 0.55, 'sine', 0.055, sfxGain!, undefined, i * 0.13));
    noise(1.1, 0.05, 500, 0, 4200);
    tone(98, 1.2, 'sine', 0.1, sfxGain, 196);
  },
  /** Power unleash: deep boom + energy crackle (new arrival sound) */
  power() {
    if (!ensure() || !sfxGain) return;
    tone(160, 0.9, 'sine', 0.32, sfxGain, 36);
    noise(0.8, 0.22, 3200, 0, 180);
    tone(1244, 0.4, 'sawtooth', 0.045, sfxGain, 311);
    [2093, 2637, 3136].forEach((f, i) =>
      tone(f, 0.3, 'sine', 0.03, sfxGain!, f * 0.6, 0.08 + i * 0.07));
  },
  /** Throw: fast whoosh as the arm swings and the projectile launches */
  throwWhoosh() {
    if (!ensure() || !sfxGain) return;
    noise(0.45, 0.2, 500, 0, 5200);
    tone(340, 0.4, 'sine', 0.06, sfxGain, 1180);
  },
  /** Disaster impact: deep explosion boom + debris rumble */
  explosion() {
    if (!ensure() || !sfxGain) return;
    tone(120, 1.1, 'sine', 0.4, sfxGain, 28);
    noise(1.0, 0.3, 2600, 0, 90);
    noise(1.5, 0.14, 700, 0.08, 110);
    [180, 240, 320].forEach((f, i) =>
      tone(f, 0.5, 'triangle', 0.05, sfxGain!, f * 0.5, 0.05 + i * 0.09));
  },
  /** Arms-up victory: triumphant chime only (no destruction rumble) */
  victory() {
    if (!ensure() || !sfxGain) return;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
      tone(f, 0.9, 'triangle', 0.09, sfxGain!, undefined, i * 0.16));
    [1568, 2093].forEach((f, i) =>
      tone(f, 0.8, 'sine', 0.04, sfxGain!, undefined, 0.65 + i * 0.18));
  },

  /** V14 spike shock: inward suck, then a hard radial blast instant */
  energyBlast() {
    if (!ensure() || !sfxGain) return;
    // Charge: particles pulled inward — reverse sweep, tightening, dimming
    tone(1440, 0.72, 'sine', 0.07, sfxGain, 240);
    noise(0.72, 0.045, 5200, 0, 500);
    tone(96, 0.72, 'sine', 0.12, sfxGain, 64);
    // Spike shock at ~0.73s: crack + deep boom + shard sparkle
    noise(0.16, 0.34, 7200, 0.73, 2400);
    tone(170, 1.0, 'sine', 0.44, sfxGain, 28, 0.73);
    noise(0.95, 0.3, 3600, 0.73, 110);
    noise(1.25, 0.13, 850, 0.8, 130);
    [2093, 2637, 3136, 4186].forEach((f, i) =>
      tone(f, 0.5, 'sine', 0.035, sfxGain!, f * 0.62, 0.76 + i * 0.06));
  },
  /** Pillar destruction crash, voiced per element */
  destruction(charId: string) {
    if (!ensure() || !sfxGain) return;
    // Stone collapse: low rumble + tumbling chunks
    tone(105, 1.3, 'sine', 0.42, sfxGain, 26);
    noise(1.25, 0.3, 1800, 0, 90);
    [0.18, 0.34, 0.52, 0.74].forEach((d, i) =>
      noise(0.22, 0.16 - i * 0.025, 900 - i * 140, d, 160));
    if (charId === 'diamondhead') { // ice shatter: bright crystalline cracks
      [2637, 3520, 4698, 6271].forEach((f, i) =>
        tone(f, 0.42, 'sine', 0.05, sfxGain!, f * 0.7, 0.05 + i * 0.09));
      noise(0.7, 0.14, 8000, 0.04, 3200);
    } else if (charId === 'heatblast') { // fire: roaring burn
      noise(1.4, 0.2, 2400, 0.05, 420);
      tone(82, 1.2, 'sawtooth', 0.07, sfxGain, 46, 0.05);
    } else if (charId === 'xlr8') { // lightning split
      noise(0.24, 0.3, 9000, 0, 3000);
      tone(1568, 0.5, 'sawtooth', 0.05, sfxGain, 196, 0.03);
    } else if (charId === 'ripjaws') { // water burst
      noise(1.1, 0.22, 3600, 0, 500);
    } else if (charId === 'stinkfly') { // toxic melt sizzle
      noise(1.3, 0.13, 6200, 0.05, 1800);
      tone(392, 0.9, 'sine', 0.05, sfxGain, 147, 0.08);
    } else if (charId === 'ghostfreak') { // spectral crumble
      tone(659, 1.1, 'sine', 0.07, sfxGain, 165, 0.04);
      tone(988, 0.9, 'triangle', 0.04, sfxGain, 247, 0.12);
    }
  },
  /** Signature strike: fast slash + impact crack */
  strikeSlash() {
    if (!ensure() || !sfxGain) return;
    noise(0.32, 0.24, 900, 0, 6400);
    tone(880, 0.28, 'sawtooth', 0.05, sfxGain, 220, 0.16);
    tone(140, 0.55, 'sine', 0.34, sfxGain, 40, 0.18);
    noise(0.5, 0.2, 2400, 0.18, 160);
  },
};
