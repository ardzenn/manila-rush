# Manila Rush

Manila Rush has two WebGL 2 street games and a 2D campaign. Run the game from a web server so saves stay attached to the same origin.

- **Merienda** (`/`) puts you across the counter from the vendor. Pick a matching tray with the mouse, touchscreen or 1–3 keys. Press **Dip!** or Space while the pointer is in the green zone for a ₱10 bonus. The shift lasts one minute.
- **Jeepney Rush** (`/?jeepney`) takes place at a roadside kitchen. Use 1–3 to cook and Q, W or E to serve the left, middle or right passenger. You can also tap the stations and orders. Select the passenger while cooking to queue a handoff. Each stop cuts two seconds off the clock down to a 14-second minimum.
- **2D campaign** (`/?classic`) keeps the original campaign save. Both 3D games have separate personal bests. Use Escape to pause or resume.

## Campaign

You play **Aling Nena** across an ongoing circuit of Manila neighborhoods. Seat the queue, cook eight dishes on five stations, chain combos into Fever, and hit the daily peso quota before three guests walk out.

**Bayanihan** — Serve three perfect dishes, then tap the glowing parol to pause waiting guests’ patience for five seconds.

Open `Manila Rush.code-workspace` for play and build tasks. The art galleries are at `/?preview=aling-nena`, `/?preview=npcs` and `/?preview=dishes`.

Phaser 4 draws the kitchen. A typed bridge in `src/rive/RiveHudBridge.ts` is ready for a single `@rive-app/webgl2` HUD canvas (`public/assets/rive/hud.riv`). Until that file is added, the animated DOM HUD runs the menus, shop, and in-shift readout. Sound is a self-contained WebAudio loop and effects — no external audio files.

- **Design:** [`docs/GAME_DESIGN.md`](docs/GAME_DESIGN.md)
- **Repository:** https://github.com/ardzenn/manila-rush

## Run

```bash
npm install
npm run dev
```

Open the Vite URL (default `http://localhost:5173`).

After `npm run build`, use `npm run offline` to produce `dist/Manila-Rush.html` with bundled code and fonts. Browser storage for a downloaded copy is separate from the web preview.

```bash
npm run typecheck
npm run build
npm run preview
```

Progress is saved in `localStorage` under `manila-rush-save-v1` (day, bank, upgrades, stars, mute). **Continue** picks up the day brief, the upgrade shop, or the next district.

## How to play

Each day is a timed shift. Clear the **1-star peso quota** when the bell rings for a pass, and push for 2 or 3 stars. **Three walk-outs** close the carinderia immediately. Between days, spend the bank in the upgrade shop. Day 5 opens the full menu. From Day 6 onward, cycle through five districts, chase daily specials for ₱40 per perfect plate, and spend ₱300 on an optional 15-second head start.

| Day | Theme | New dishes | New guests | 1★ / 2★ / 3★ |
| --- | --- | --- | --- | --- |
| 1 | Soft Opening | Tapsilog, Pork Adobo with Rice, Sago't Gulaman | Estudyante, Jeepney Driver | ₱450 / ₱650 / ₱850 |
| 2 | Merienda Crowd | Lumpiang Shanghai, Pancit Canton | Office Worker | ₱650 / ₱900 / ₱1,150 |
| 3 | Rainy Lunch | Sinigang na Baboy | Tita / Lola | ₱850 / ₱1,150 / ₱1,450 |
| 4 | Street Smoke | Pork BBQ | Balikbayan | ₱1,100 / ₱1,450 / ₱1,800 |
| 5 | Barangay Fiesta | Halo-Halo Special | Everyone | ₱1,400 / ₱1,850 / ₱2,300 |

### Controls

- **Seat:** tap an open table for the next guest; tap a guest then a table; tap a selected guest again to auto-seat; or drag a guest onto a table.
- **Order:** after a short browse, tap the table. Aling Nena walks over and starts the wait for food.
- **Cook:** tap a station. If it makes more than one dish, pick from the menu. She queues up to **3** taps — numbered markers show the path.
- **Rice:** the rice cooker stays warm and does not burn. Tapsilog, Adobo, and Sinigang will not plate without a scoop.
- **Baste:** when the Ihawan flashes **BASTE!**, tap it. Miss it and the BBQ comes out overcooked.
- **Serve:** walk to the table with the matching dish. Two dishes in one trip is **Sabay Serve (+₱25)**.
- **Malapit na po!:** once per guest, the button (or an empty-handed tap) pauses their patience for 3 seconds.
- **Clean:** after they pay, tap the dirty table before the next guest can sit.
- **Trash:** burnt food and melted Halo-Halo go in the Basurahan for **−₱20**.
- **Pause / sound / restart** sit on the shift bar. `Esc` pauses. `M` mutes.

### Combos

Repeat the same kind of action — seat, cook, serve, or clean.

| Chain | Bonus |
| --- | --- |
| 2× | +₱15 |
| 3× | +₱35 |
| 4× | +₱60 |
| 5× | +₱100 and **Fever** (5s, all patience frozen, tips doubled) |

Tips follow hearts: 4–5 hearts pay the full rate, 2–3 pay half, 1 pays none. Jeepney drivers also leave a ₱15 rush bonus. Office workers add ₱20 when both plates arrive within 4 seconds. Tita / Lola loses two hearts on a wrong or overcooked plate.

### Upgrades

All nine shop upgrades change the kitchen: turbo rice (2.5s, 8 scoops), fast tsinelas (+25% walk speed), a third counter slot, a non-stick second kawali (and +3s before food burns), an electric ice shaver (Halo-Halo in 2s), fan and decor (+20% patience), a double grill, a jumbo kaldero (6 servings), and the 4th table (also opens on its own from Day 4).

## Rive HUD

Keep a single overlay canvas. Expected state machine: `HUD_StateMachine`, with number inputs `day`, `timeRemainingSec`, `pesos`, `walkoutStrikes`, `comboCount`, `rushWaveIndex`, boolean `feverActive`, and triggers `onComboPop`, `onDishServed`, `onShiftEnd`. See `public/assets/rive/README.md`.

## Project layout

```text
src/
  main.ts                 Boot Phaser, the DOM shell, and the Rive bridge
  game/director.ts        ongoing shift flow, save, shop, pause
  scenes/KitchenScene.ts  Top-down carinderia simulation
  entities/               Aling Nena and guests
  systems/                Orders, timers, audio, save, waves, upgrades
  data/                   Menu, stations, customers, days
  rive/RiveHudBridge.ts   Phaser ↔ Rive contract + DOM HUD
  ui/GameShell.ts         Title, brief, scoreboard, shop
```
