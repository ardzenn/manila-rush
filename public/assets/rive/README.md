# Rive Assets for Manila Rush

Place exported `.riv` files here (keep total active Rive WebGL canvases to 1–2 max to respect Chrome's ~16 WebGL context limit):

- `hud.riv` — Main in-shift HUD overlay (top bar, Peso counter, clock, strike icons, Fever/Rush gauge, combo popup, dish-served hero celebration, and optional animated Aling Nena portrait reaction).
- `title.riv` — Animated title screen and Day Select / Carinderia Map (planned).
- `scoreboard.riv` — End-of-day star scoreboard & Between-Day Upgrade Shop (planned).

## Expected State Machine Inputs for `hud.riv`

Default state machine name: `HUD_StateMachine` (configurable in `src/rive/RiveHudBridge.ts`).

| Input Name | Type | Driven By |
| --- | --- | --- |
| `day` | Number | `HudSnapshot.day` (1..5) |
| `timeRemainingSec` | Number | `HudSnapshot.timeRemainingSec` |
| `pesos` | Number | `HudSnapshot.pesos` |
| `walkoutStrikes` | Number | `HudSnapshot.walkoutStrikes` (0..3) |
| `comboCount` | Number | `HudSnapshot.comboCount` |
| `feverActive` | Boolean | `HudSnapshot.feverActive` |
| `rushWaveIndex` | Number | `0` calm, `1` lunch, `2` fiesta |
| `onComboPop` | Trigger | `COMBO_POP` event |
| `onDishServed` | Trigger | `DISH_SERVED_HERO` event |
| `onShiftEnd` | Trigger | `SHIFT_END` event |

When `hud.riv` is absent, `RiveHudBridge` stays on the built-in HTML HUD and does not request the file (a missing asset would print a 404 in the browser console). After you add `public/assets/rive/hud.riv`, opt in by setting `data-rive-hud="present"` on the `<html>` tag.
