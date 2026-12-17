export type MoveStyle =
  | 'pulse' | 'hurl' | 'slam' | 'dash' | 'shards' | 'hologram'
  | 'techpulse' | 'lunge' | 'swoop' | 'pounce' | 'phase';

export type AuraType =
  | 'emerald' | 'inferno' | 'titan' | 'lightning' | 'crystal' | 'hologram'
  | 'circuit' | 'tide' | 'toxic' | 'feral' | 'phantom';

export type AuraParticle =
  | 'spark' | 'ember' | 'debris' | 'streak' | 'shard' | 'glyph'
  | 'square' | 'bubble' | 'spore' | 'claw' | 'smoke';

export interface AuraConfig {
  name: string;                 // aura skill name shown during the fight
  type: AuraType;
  /** [core, mid, outer] hex colors for the aura flames */
  colors: [string, string, string];
  arc: number;                  // lightning-arc intensity 0..1
  particle: AuraParticle;       // rising particle style
}

export interface Character {
  id: string;
  name: string;
  short: string;
  species: string;
  homeworld: string;
  tagline: string;
  description: string;
  moves: string[];
  signature: string;      // name shown during the signature-move animation
  projectile: string;     // the character's own themed thrown projectile (v10)
  strike: string;         // signature melee strike name (v12 combo finisher)
  moveStyle: MoveStyle;   // choreography variant for the signature move
  aura: AuraConfig;       // per-character aura skill (canvas-rendered)
  stats: { label: string; value: number }[];
  colors: { primary: string; secondary: string; accent: string; deep: string; glow: string };
  particles: string[];
  element: string;
  code: string;
}

const s = (power: number, speed: number, range: number, defense: number, intelligence: number) => [
  { label: 'Power', value: power },
  { label: 'Speed', value: speed },
  { label: 'Range', value: range },
  { label: 'Defense', value: defense },
  { label: 'Intelligence', value: intelligence },
];

export const characters: Character[] = [
  {
    id: 'ben', name: 'Ben Tennyson', short: 'BEN', species: 'Human · Omnitrix Wielder', homeworld: 'Earth',
    tagline: "IT'S HERO TIME.",
    description: 'A seasoned hero carrying the most powerful device in the universe on his wrist. Ben does not just wear the Omnitrix — he improvises with it, turning every alien form into a brand-new way to save the day.',
    moves: ['Omnitrix Dial', 'Quick Change', 'Hero Instinct'],
    signature: 'Omnitrix Dial Slam', projectile: 'Omnitrix Energy Orb', strike: 'Omnitrix Energy Punch', moveStyle: 'pulse',
    aura: { name: 'Omnitrix Emerald Aura', type: 'emerald', colors: ['#ecfccb', '#7CFC00', '#15803d'], arc: 0.55, particle: 'spark' },
    stats: s(45, 55, 40, 50, 78),
    colors: { primary: '#7CFC00', secondary: '#0e7490', accent: '#facc15', deep: '#042f2e', glow: 'rgba(124,252,0,.55)' },
    particles: ['✦', '⬢', '✧', '◉', '✦', '⬡'], element: 'Omnitrix Energy', code: 'DNA-000',
  },
  {
    id: 'heatblast', name: 'Heatblast', short: 'HB', species: 'Pyronite', homeworld: 'Pyros',
    tagline: 'THE ROOF IS ON FIRE. LITERALLY.',
    description: 'A living magma core wrapped in volcanic rock. Heatblast hurls fireballs, rides jets of flame, and can melt steel with a touch — every battlefield becomes his personal volcano.',
    moves: ['Fireball Barrage', 'Flame Jet Flight', 'Magma Eruption'],
    signature: 'Magma Fireball Hurl', projectile: 'Magma Fireball', strike: 'Flaming Punch', moveStyle: 'hurl',
    aura: { name: 'Magma Inferno Aura', type: 'inferno', colors: ['#fef9c3', '#ff6a00', '#b91c1c'], arc: 0.12, particle: 'ember' },
    stats: s(92, 62, 88, 70, 55),
    colors: { primary: '#ff6a00', secondary: '#dc2626', accent: '#fde047', deep: '#2a0a02', glow: 'rgba(255,106,0,.6)' },
    particles: ['✹', '●', '✦', '▲', '✹', '●'], element: 'Fire / Magma', code: 'DNA-001',
  },
  {
    id: 'fourarms', name: 'Four Arms', short: '4A', species: 'Tetramand', homeworld: 'Khoros',
    tagline: 'FOUR FISTS. ZERO MERCY.',
    description: 'Twelve feet of red muscle with two extra arms for good measure. Four Arms can lift tanks, clap shockwaves into existence, and punch through problems other heroes would need a plan for.',
    moves: ['Quad Slam', 'Sonic Clap', 'Ground Quake'],
    signature: 'Quad Ground Slam', projectile: 'Titan Boulder', strike: 'Quad Hammer Slam', moveStyle: 'slam',
    aura: { name: 'Crimson Titan Aura', type: 'titan', colors: ['#fee2e2', '#ef4444', '#7f1d1d'], arc: 0.2, particle: 'debris' },
    stats: s(98, 48, 35, 90, 42),
    colors: { primary: '#ef4444', secondary: '#7f1d1d', accent: '#fbbf24', deep: '#260505', glow: 'rgba(239,68,68,.55)' },
    particles: ['◆', '✦', '⬢', '◆', '✚', '⬢'], element: 'Raw Strength', code: 'DNA-002',
  },
  {
    id: 'xlr8', name: 'XLR8', short: 'X8', species: 'Kineceleran', homeworld: 'Kinet',
    tagline: 'GONE BEFORE YOU BLINK.',
    description: 'Built like a living race car, XLR8 moves faster than the eye can follow. He creates tornadoes by running in circles and delivers a hundred strikes before his enemy feels the first.',
    moves: ['Mach Dash', 'Vortex Run', 'Rapid Strike'],
    signature: 'Mach Dash Strike', projectile: 'Mach Lightning Bolt', strike: 'Mach Spinning Kick', moveStyle: 'dash',
    aura: { name: 'Mach Lightning Aura', type: 'lightning', colors: ['#f0f9ff', '#38bdf8', '#1d4ed8'], arc: 1, particle: 'streak' },
    stats: s(58, 100, 45, 52, 66),
    colors: { primary: '#38bdf8', secondary: '#1d4ed8', accent: '#a5f3fc', deep: '#021a2e', glow: 'rgba(56,189,248,.6)' },
    particles: ['≫', '—', '✦', '≫', '➤', '—'], element: 'Super Speed', code: 'DNA-003',
  },
  {
    id: 'diamondhead', name: 'Diamondhead', short: 'DH', species: 'Petrosapien', homeworld: 'Petropia',
    tagline: 'UNBREAKABLE BY DESIGN.',
    description: 'A walking crystal fortress. Diamondhead reshapes his diamond-hard body into blades, shields and crystal shards, shrugging off attacks that would level a building.',
    moves: ['Crystal Blades', 'Shard Storm', 'Diamond Shield'],
    signature: 'Crystal Shard Storm', projectile: 'Crystal Ice Shard', strike: 'Crystal Blade Slash', moveStyle: 'shards',
    aura: { name: 'Crystal Prism Aura', type: 'crystal', colors: ['#f0fdfa', '#2dd4bf', '#0f766e'], arc: 0.3, particle: 'shard' },
    stats: s(84, 44, 76, 98, 60),
    colors: { primary: '#2dd4bf', secondary: '#0f766e', accent: '#ccfbf1', deep: '#022c2a', glow: 'rgba(45,212,191,.6)' },
    particles: ['◆', '◇', '✦', '▲', '◆', '◇'], element: 'Living Crystal', code: 'DNA-004',
  },
  {
    id: 'greymatter', name: 'Grey Matter', short: 'GM', species: 'Galvan', homeworld: 'Galvan Prime',
    tagline: 'SMALL BODY. GALAXY BRAIN.',
    description: 'Six inches tall and smarter than everyone in the room combined. Grey Matter rewires alien tech mid-battle, out-thinks supercomputers, and wins fights before they start.',
    moves: ['Tech Rewire', 'Micro Infiltration', 'Genius Gambit'],
    signature: 'Hologram Genius Gambit', projectile: 'Tech Blaster Bolt', strike: 'Gadget Blast', moveStyle: 'hologram',
    aura: { name: 'Hologram Genius Aura', type: 'hologram', colors: ['#f7fee7', '#a3e635', '#4d7c0f'], arc: 0.25, particle: 'glyph' },
    stats: s(18, 58, 30, 25, 100),
    colors: { primary: '#a3e635', secondary: '#4d7c0f', accent: '#ecfccb', deep: '#162a02', glow: 'rgba(163,230,53,.55)' },
    particles: ['⬢', '✦', '○', '⬡', '✧', '⬢'], element: 'Super Intelligence', code: 'DNA-005',
  },
  {
    id: 'upgrade', name: 'Upgrade', short: 'UP', species: 'Galvanic Mechamorph', homeworld: 'Galvan B',
    tagline: 'YOUR TECH WORKS FOR ME NOW.',
    description: 'A liquid-metal symbiote that merges with any machine and upgrades it into a weapon. Cars, computers, spaceships — if it has circuits, Upgrade owns it.',
    moves: ['Tech Merge', 'Laser Eye', 'System Override'],
    signature: 'Techno Pulse Override', projectile: 'Circuit Plasma', strike: 'Arm-Cannon Fire', moveStyle: 'techpulse',
    aura: { name: 'Circuit Override Aura', type: 'circuit', colors: ['#f0fdf4', '#4ade80', '#166534'], arc: 0.7, particle: 'square' },
    stats: s(72, 64, 70, 68, 88),
    colors: { primary: '#4ade80', secondary: '#111827', accent: '#bbf7d0', deep: '#03170b', glow: 'rgba(74,222,128,.6)' },
    particles: ['⬢', '◉', '✦', '⬡', '◉', '⬢'], element: 'Techno-Organic', code: 'DNA-006',
  },
  {
    id: 'ripjaws', name: 'Ripjaws', short: 'RJ', species: 'Piscciss Volann', homeworld: 'Piscciss',
    tagline: 'KING OF THE DEEP.',
    description: 'An anglerfish nightmare with jaws that can bite through steel. In water Ripjaws is unstoppable — a torpedo with teeth, hunting in darkness no one else can survive.',
    moves: ['Steel-Crushing Bite', 'Deep Dive', 'Tail Torpedo'],
    signature: 'Steel-Crushing Lunge', projectile: 'Abyssal Water Orb', strike: 'Steel Jaw Lunge', moveStyle: 'lunge',
    aura: { name: 'Abyssal Tide Aura', type: 'tide', colors: ['#ecfeff', '#22d3ee', '#155e75'], arc: 0.15, particle: 'bubble' },
    stats: s(80, 74, 32, 66, 48),
    colors: { primary: '#22d3ee', secondary: '#155e75', accent: '#fef08a', deep: '#02202e', glow: 'rgba(34,211,238,.6)' },
    particles: ['○', '◌', '●', '○', '◍', '○'], element: 'Deep Sea', code: 'DNA-007',
  },
  {
    id: 'stinkfly', name: 'Stinkfly', short: 'SF', species: 'Lepidopterran', homeworld: 'Lepidopterra',
    tagline: 'DEATH FROM ABOVE. AND IT STINKS.',
    description: 'A four-eyed insect ace who owns the sky. Stinkfly sprays adhesive goo, dodges with 360° vision, and ends fights with a stench no villain can stand.',
    moves: ['Goo Spray', 'Aerial Dodge', 'Stink Bomb'],
    signature: 'Aerial Swoop Strike', projectile: 'Toxic Goo Glob', strike: 'Tail-Sting Dive', moveStyle: 'swoop',
    aura: { name: 'Toxic Wing Aura', type: 'toxic', colors: ['#fefce8', '#84cc16', '#3f6212'], arc: 0.2, particle: 'spore' },
    stats: s(55, 86, 82, 45, 52),
    colors: { primary: '#84cc16', secondary: '#365314', accent: '#fde68a', deep: '#1a2a02', glow: 'rgba(132,204,22,.55)' },
    particles: ['✦', '◍', '✧', '●', '✦', '◍'], element: 'Flight / Goo', code: 'DNA-008',
  },
  {
    id: 'wildmutt', name: 'Wildmutt', short: 'WM', species: 'Vulpimancer', homeworld: 'Vulpin',
    tagline: 'NO EYES. ALL INSTINCT.',
    description: 'A beast that sees through smell and sound. Wildmutt tracks anything across any terrain, then tears through obstacles with claws, quills and pure animal fury.',
    moves: ['Scent Tracking', 'Quill Barrage', 'Feral Charge'],
    signature: 'Feral Pounce', projectile: 'Sonic Claw Wave', strike: 'Pounce Claw Slash', moveStyle: 'pounce',
    aura: { name: 'Feral Beast Aura', type: 'feral', colors: ['#fff7ed', '#fb923c', '#9a3412'], arc: 0.1, particle: 'claw' },
    stats: s(82, 78, 28, 72, 35),
    colors: { primary: '#fb923c', secondary: '#9a3412', accent: '#ffedd5', deep: '#2a1002', glow: 'rgba(251,146,60,.55)' },
    particles: ['▲', '✦', '◆', '▲', '✚', '◆'], element: 'Primal Senses', code: 'DNA-009',
  },
  {
    id: 'ghostfreak', name: 'Ghostfreak', short: 'GF', species: 'Ectonurite', homeworld: 'Anur Phaetos',
    tagline: 'YOU CANNOT FIGHT A GHOST.',
    description: 'A phantom that slips through walls, turns invisible, and possesses its enemies. Ghostfreak is the transformation even Ben is a little afraid of — and for good reason.',
    moves: ['Phase Shift', 'Invisibility', 'Possession'],
    signature: 'Phantom Phase Shift', projectile: 'Spectral Soul Orb', strike: 'Phantom Claw Slash', moveStyle: 'phase',
    aura: { name: 'Phantom Lich Aura', type: 'phantom', colors: ['#faf5ff', '#c084fc', '#581c87'], arc: 0.8, particle: 'smoke' },
    stats: s(76, 70, 64, 60, 82),
    colors: { primary: '#c084fc', secondary: '#581c87', accent: '#f5d0fe', deep: '#1c0530', glow: 'rgba(192,132,252,.6)' },
    particles: ['☾', '✦', '○', '✧', '☾', '◌'], element: 'Phantom / Spectral', code: 'DNA-010',
  },
];
