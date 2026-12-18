# Manila Rush: Prototype Game Design Blueprint

> Canonical interactive Page: [Manila Rush: Prototype Game Design Blueprint](https://cursor.com/canvas/store-ad9c767b-a365-4ff5-bb2c-f3724241cdf1/0ba571c8-e72a-4303-aef4-46b5d28ec74c)

A browser-based 2D top-down Filipino carinderia time-management game built on **Phaser 4** for the kitchen playfield and **Rive** for animated UI overlays and hero moments.

## 1. Core Gameplay Loop

Each shift runs **2:00 to 2:30** in real time. Players manage **Aling Nena's** carinderia by queueing up to **3 tap actions** in sequence while carrying up to **2 items at once** (one per hand). Chaining identical actions—seating, serving, or clearing tables back-to-back—triggers combo multipliers.

1. **Customer Arrives** — Queue patience meter starts.
2. **Seat** — Tap/drag guest to an open table; immediately resets their heart meter.
3. **Take Order** — After a 3s browse, an order bubble shows 1–3 dishes.
4. **Cook at Stations** — `Idle -> Cooking -> Ready -> Burnt/Penalty`.
5. **Plate & Serve** — 2-hand tray allows delivering a Main + Drink or multi-dish order in one trip.
6. **Pay & Tip** — Guest eats (6–8s), pays Pesos + heart-based tip.
7. **Clean Table** — Clear plates to open the table for the next guest.
8. **Walk-Out** — 0 hearts triggers an angry walk-out and 1 Reputation Strike (max 3).

## 2. Filipino Menu (8 Dishes, Days 1–5)

| Dish | Unlock | Station(s) | Prep Steps | Cook Time | Price |
| --- | --- | --- | --- | --- | --- |
| **Tapsilog** | Day 1 | Rice Cooker + Kawali | Scoop garlic sinangag (2s) + fry beef tapa & egg (5s) | 7s | ₱85 |
| **Sago't Gulaman** | Day 1 | Drink & Dessert Bar | Scoop sago, gulaman jelly, arnibal syrup & ice | 2s | ₱30 |
| **Pork Adobo w/ Rice** | Day 1 | Kaldero + Rice Cooker | Pre-simmer 4-serving pot (8s); ladle over rice (1.5s) | 1.5s (8s batch) | ₱95 |
| **Lumpiang Shanghai** | Day 2 | Kawali (Fry) | Deep-fry pork spring rolls + plate with sweet chili | 5s | ₱65 |
| **Pancit Canton** | Day 2 | Kawali (Wok) | Stir-fry egg noodles, veggies, soy & calamansi | 6s | ₱80 |
| **Sinigang na Baboy** | Day 3 | Kaldero + Rice Cooker | Pre-simmer 4-serving tamarind pot (10s); ladle (2s) | 2s (10s batch) | ₱110 |
| **Pork BBQ (2 sticks)** | Day 4 | Ihawan (Grill) | Grill marinated skewers; tap mid-cook baste/flip at 3.5s | 7s | ₱75 |
| **Halo-Halo Special** | Day 5 | Drink & Dessert Bar | Layer beans, sago, leche flan, ube, shaved ice & milk | 4s | ₱90 |

## 3. Cooking Stations & Timers

Batch stations (**Rice Cooker** and **Kaldero**) reward foresight before the lunch rush, while single-order stations (**Kawali** and **Ihawan**) create active timing pressure. A dedicated **Basurahan** (trash bin) lets players dump burnt or wrong items at a **-₱20** ingredient penalty.

| Station | Dishes | Cook Time | Ready Hold | Burn / Penalty | Upgrade Path |
| --- | --- | --- | --- | --- | --- |
| **Rice Cooker (Saingan)** | Steamed rice & sinangag base | 4s (6-scoop batch) | Stays warm (no burn) | None; empty pot blocks plating | Turbo Cooker (2.5s, 8 scoops) — ₱150 |
| **Kawali (Frying / Wok)** | Tapsilog, Lumpia, Pancit | 5s – 6s per order | 5s ready window | Burnt -> trash (-₱20 loss) | 2nd Kawali Burner — ₱180 |
| **Kaldero (Stew Pot)** | Pork Adobo, Sinigang | 8s – 10s (4-serving batch) | 15s warm hold | Overcooked at 15s (half tip); burns at 25s | Jumbo Kaldero (6 servings) — ₱220 |
| **Ihawan (Charcoal Grill)** | Pork BBQ Skewers | 7s (baste cue at 3.5s) | 4s ready window | Charred -> trash (-₱20 loss) | Double Grill Grate — ₱210 |
| **Drink & Dessert Bar** | Sago't Gulaman, Halo-Halo | 2s drink / 4s dessert | Drink: infinite; Halo-Halo: 8s | Halo-Halo melts after 8s (-₱20) | Electric Ice Shaver (2s Halo-Halo) — ₱190 |
| **Serving Counter (2 slots)** | Hold plated items | Instant drop/pick | Follows dish timer | Full counter blocks pickups | 3rd Counter Slot — ₱170 |

## 4. Customer Archetypes & Patience

| Customer | Patience | Tip Behaviour | Quirks & Order Profile |
| --- | --- | --- | --- |
| **Estudyante (Student)** | 35s (4 hearts) | 10% base | Orders cheap/fast dishes (Sago't Gulaman, Lumpia, Tapsilog); forgiving queue patience. |
| **Jeepney Driver** | 22s (3 hearts) | 15% + ₱15 rush bonus | Short queue patience between routes; orders heavy rice meals (Adobo, Tapsilog, BBQ). |
| **Office Worker** | 26s (4 hearts) | 20% base | Lunch-rush regular; orders Main + Drink combos. Bonus tip if both arrive within 4s. |
| **Tita / Lola** | 40s (5 hearts) | 25% base | Patient while waiting, but loses 2 hearts immediately on wrong or overcooked food. Loves Sinigang & Halo-Halo. |
| **Balikbayan** | 32s (5 hearts) | 35% base (highest) | Orders 2–3 dishes at once (feast order). Appears Days 4–5; biggest score swing. |

**Heart Meter Rules:** 4–5 hearts pay full tip + happy emote; 2–3 hearts pay half tip; 1 heart flashes red with zero tip; 0 hearts triggers an angry walk-out and 1 Reputation Strike. Serving a drink first or tapping a table once for *"Malapit na po!"* pauses drain for 3 seconds.

## 5. Ongoing Progression & Upgrade Shop

| Day & Theme | Shift | Tables | New Unlocks | 1★ / 2★ / 3★ Quota | Pacing & Rush Beat |
| --- | --- | --- | --- | --- | --- |
| **Day 1: Soft Opening** | 2:00 | 3 tables | Tapsilog, Adobo, Sago't Gulaman | ₱450 / ₱650 / ₱850 | Steady tutorial pace; 1-dish orders, Estudyante & Jeepney Driver. |
| **Day 2: Merienda Crowd** | 2:10 | 3 tables | Lumpiang Shanghai, Pancit Canton | ₱650 / ₱900 / ₱1,150 | Office Workers arrive; kawali contention teaches batching & combos. |
| **Day 3: Rainy Lunch** | 2:15 | 3–4 tables | Sinigang na Baboy + Tita/Lola | ₱850 / ₱1,150 / ₱1,450 | Two kaldero stews compete for pot time; soup rush at 1:00 mark. |
| **Day 4: Street Smoke** | 2:20 | 4 tables | Pork BBQ (Ihawan) + Balikbayan | ₱1,100 / ₱1,450 / ₱1,800 | Active grill flipping while managing multi-dish Balikbayan tables. |
| **Day 5: Barangay Fiesta** | 2:30 | 4 tables | Halo-Halo Special | ₱1,400 / ₱1,850 / ₱2,300 | All 8 dishes & 5 customer types; twin rush waves + melting Halo-Halo. |

**Upgrade Shop (9 upgrades):** Turbo Rice Cooker (₱150), Fast Tsinelas +25% walk speed (₱160), 3rd Counter Slot (₱170), 2nd Kawali Burner (₱180), Electric Ice Shaver (₱190), Electric Fan & Decor +20% patience (₱200), Double Grill Grate (₱210), Jumbo Kaldero (₱220), 4th Dining Table (₱250).

After Day 5, shifts continue through Binondo, Ermita, Sampaloc, Intramuros and Quiapo. Each has a signature crowd. An eight-dish special rotation overlaps three rush timings. Every other table requests the special and each perfect special pays ₱40 extra. Each circuit raises targets by ₱75 and shortens arrival intervals by 0.1 seconds for eight circuits, then difficulty levels off. The Early Market Run costs ₱300 and adds 15 seconds until the next successful shift.

## 6. Scoring, Combos & Fail States

- **Bayanihan** — Each perfect dish served lights one of three dots on the parol. Tap the charged lantern to pause patience for five seconds for all current guests in line, ready to order or waiting for food. Charges reset each shift.
- **Action Chaining Combos:** 2x = +₱15, 3x = +₱35, 4x = +₱60, **5x+ Fever** = +₱100 + 5s global patience freeze.
- **Sabay Serve Bonus (+₱25):** Deliver all items of a multi-dish order in one two-handed trip.
- **Fail States:** Total Pesos below 1★ quota at closing bell, OR **3 Strikes** (3 angry walk-outs immediately close the carinderia early).
- **Recoverable Penalties:** Burnt/melted dish trashed (-₱20), wrong dish served (-1 heart, or -2 for Tita/Lola, and plate wasted).

## 7. Engine Split: Phaser 4 vs. Rive

- **Phaser 4** owns the single WebGL kitchen playfield, entity rendering, per-entity patience/cook bars, fixed-timestep simulation, tap-queue input, and WebAudio SFX.
- **Rive (`@rive-app/webgl2`)** owns 1–2 shared overlay canvases: animated HUD bar, Rush/Fever meter, combo popups, dish-served hero moments, title screen, upgrade shop, and end-of-day scoreboard.
- Both communicate through the typed contract in `src/types/game.ts` (`HudSnapshot`, `GameToUiEvent`, `UiToGameCommand`).
