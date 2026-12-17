# Ben 10 — Omnitrix Showcase

A cinematic, interactive fan showcase of Ben Tennyson and his 10 alien
transformations, built with React, TypeScript and Vite. Pick an alien from the
hologram orbit above the Omnitrix, watch it blast into full form, power up its
own aura, throw its signature projectile, destroy the target, land a dash
strike and celebrate — all in one choreographed animation sequence.

## Features

- **Hologram selector** — 10 aliens orbit as small holograms above a
  horizontal Omnitrix disc, perfectly centred between the info panel and the
  DNA stats card. Click one and it spike-shock blasts into the full character.
- **7-frame fighting combo per character** — aura power-up levitation, windup,
  swing, projectile throw, disaster impact, dash signature strike and an
  arms-up victory, with real limb movement in every pose.
- **Individual skills** — Heatblast throws a magma fireball, Diamondhead an ice
  crystal shard, Four Arms a boulder, XLR8 a lightning bolt, Ripjaws a water
  orb, Stinkfly a toxic glob, Ghostfreak a spectral orb, and more. Each
  projectile destroys the ruin pillar in its own elemental way.
- **Living background** — a haunted ruins scene that morphs into each
  character's action environment: inferno, frozen, storm, underwater,
  spectral mist and more.
- **DNA stats panel** — radar chart, animated stat bars and a power index
  ring for every form.
- **Synthesized sound** — background music and sound effects generated with
  WebAudio, no audio files needed. Music and SFX can be toggled.
- **Auto mode** — hands-free transformations on a loop.
- Fully responsive, fits a laptop screen in one view, respects
  reduced-motion settings.

## Characters

Ben Tennyson, Heatblast, Four Arms, XLR8, Diamondhead, Grey Matter, Upgrade,
Ripjaws, Stinkfly, Wildmutt and Ghostfreak.

## Tech Stack

- React + TypeScript
- Vite
- Canvas particle, aura and destruction effects
- WebAudio synthesized music and SFX
- CSS 3D transforms for the Omnitrix disc and hologram orbit

## Run Locally

Prerequisite: Node.js LTS installed.

```powershell
npm install
npm run dev
```

Then open the local address Vite prints, usually http://localhost:5173/

## Build for Production

```powershell
npm run build
```

## Controls

- Click the Omnitrix to open the hologram orbit
- Click a hologram, roster alien or press Enter to transform
- Arrow keys rotate the hologram selection
- Replay button replays the fighting combo
- Auto, Aura, Music and SFX toggles in the header

## Project Structure

- `src/App.tsx` — main showcase flow and animation state machine
- `src/components/` — Omnitrix disc, aura canvas, particle canvas, stats panel
- `src/data/characters.ts` — character data, stats, auras and skills
- `src/lib/sound.ts` — synthesized music and sound effects
- `public/characters/` — transparent character pose frames

## Note

Unofficial fan project made for learning and fun. All character artwork is
original AI-generated art created for this project. Ben 10 is a trademark of
Cartoon Network / Warner Bros. Discovery; this project is not affiliated with
or endorsed by them.