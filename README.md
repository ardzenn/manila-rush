# Manila Rush

A browser-based 2D top-down Filipino carinderia time-management game built with **Phaser 4** (kitchen playfield & simulation) and **Rive** (animated UI overlays & hero moments).

Run Aling Nena's sidewalk carinderia across a 5-day arc—seating guests, juggling 5 Filipino cooking stations, chaining two-handed combos, and unlocking 8 iconic dishes from Tapsilog and Pork Adobo to Sinigang and Halo-Halo.

- **Design Blueprint Page:** [Manila Rush: Prototype Game Design Blueprint](https://cursor.com/canvas/store-ad9c767b-a365-4ff5-bb2c-f3724241cdf1/0ba571c8-e72a-4303-aef4-46b5d28ec74c)
- **Local Design Mirror:** [`docs/GAME_DESIGN.md`](docs/GAME_DESIGN.md)
- **GitHub Repository:** `https://github.com/ardzenn/manila-rush`

## Hybrid Architecture (Phaser 4 + Rive)

| Layer | Engine | Responsibility |
| --- | --- | --- |
| Kitchen Playfield | **Phaser 4** (`phaser@4.3.0`) | Single WebGL canvas for top-down floor, 5 stations, tables, Aling Nena movement, tap-queue input, timers, per-entity patience bars, and WebAudio SFX. |
| HUD & Hero Overlays | **Rive** (`@rive-app/webgl2`) | 1–2 shared overlay canvases for the animated HUD bar, Rush/Fever meter, combo popups, dish-served bursts, title screen, upgrade shop, and end-of-day scoreboard. |

> **WebGL Context Cap Rule:** Never instantiate a separate Rive canvas per customer, table, or dish (browsers cap active WebGL contexts around ~16 in Chrome). Keep all world entities inside Phaser 4 and drive Rive through the typed bridge in `src/rive/RiveHudBridge.ts`.

## Quick Start

```bash
npm install
npm run dev
```

Open the local Vite URL (default `http://localhost:5173`). Click or tap any station, serving counter, basurahan, or dining table to queue movement and test interactions with Aling Nena.

### Typecheck & Production Build

```bash
npm run typecheck
npm run build
npm run preview
```

## Connecting & Pushing to GitHub

This repo is pre-configured for `ardzenn/manila-rush`:

```bash
git remote add origin https://github.com/ardzenn/manila-rush.git
git push -u origin main
```

*(If `origin` is already configured, run `git push -u origin main` directly.)*

## Project Structure

```text
manila-rush/
├── README.md
├── docs/
│   └── GAME_DESIGN.md          # Markdown mirror of the Manila Rush blueprint
├── public/
│   └── assets/
│       ├── audio/              # ElevenLabs SFX, BGM loops, Tagalog voice barks
│       ├── rive/               # hud.riv, title.riv, scoreboard.riv
│       └── sprites/            # Top-down carinderia art & dish atlases
├── src/
│   ├── main.ts                 # Initializes Phaser 4 + RiveHudBridge
│   ├── types/game.ts           # Shared domain types & Phaser <-> Rive event contract
│   ├── data/
│   │   ├── menu.ts             # 8 Filipino dishes (Days 1-5)
│   │   ├── stations.ts         # 5 cooking stations + counter & basurahan
│   │   ├── customers.ts        # 5 Filipino customer archetypes
│   │   └── days.ts             # 5-day schedules, quotas & 9 shop upgrades
│   ├── entities/
│   │   └── AlingNena.ts        # Playable character, 2-hand tray, 3-action tap queue
│   ├── systems/
│   │   ├── OrderSystem.ts      # Order matching, combos, Fever, quota & strikes
│   │   └── TimerSystem.ts      # Station cook/burn timers & customer patience ticks
│   ├── scenes/
│   │   └── KitchenScene.ts     # 2D top-down Phaser 4 carinderia playfield
│   └── rive/
│       └── RiveHudBridge.ts    # Typed Phaser <-> Rive overlay bridge w/ DOM fallback
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## Planned Asset & Docs Pipeline (Connected Tools)

- **Higgsfield (2D Art & Visual Concepts):** Warm carinderia color palettes, top-down dish icons, Aling Nena & customer portraits, and title key art before packing sprite atlases into `public/assets/sprites/`.
- **ElevenLabs (SFX, Music & Tagalog Voice Barks):** Kawali sizzles, rice cooker dings, jeepney horns, upbeat acoustic BGM loops, and Tagalog/Taglish barks (*"Order up!"*, *"Malapit na po!"*, *"Bayad po!"*, *"Salamat po!"*) exported into `public/assets/audio/`.
- **Notion (Production & Balancing):** Prototype milestones, playtest bug triage, and live tuning tables for cook times, patience curves, and upgrade costs.
- **GitHub (`ardzenn/manila-rush`):** Version control, PR reviews, and CI build verification.
