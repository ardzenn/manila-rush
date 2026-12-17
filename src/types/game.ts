export type DishId =
  | "tapsilog"
  | "sagot_gulaman"
  | "pork_adobo"
  | "lumpiang_shanghai"
  | "pancit_canton"
  | "sinigang_na_baboy"
  | "pork_bbq"
  | "halo_halo";

export type StationId =
  | "rice_cooker"
  | "kawali"
  | "kaldero"
  | "ihawan"
  | "drink_dessert_bar";

export type AuxiliaryFixtureId = "serving_counter" | "basurahan";

export type StationState = "idle" | "cooking" | "ready" | "overcooked" | "burnt";

export type CustomerArchetypeId =
  | "estudyante"
  | "jeepney_driver"
  | "office_worker"
  | "tita_lola"
  | "balikbayan";

export type CustomerPhase =
  | "queued"
  | "browsing"
  | "order_ready"
  | "waiting_food"
  | "eating"
  | "paying"
  | "walked_out";

export type ComboActionKind = "seat" | "serve" | "clean" | "cook";

export type RushWaveKind = "calm" | "lunch" | "fiesta";

export interface DishDefinition {
  id: DishId;
  name: string;
  unlockDay: 1 | 2 | 3 | 4 | 5;
  stations: StationId[];
  primaryStation: StationId;
  requiresRiceBase: boolean;
  prepSteps: string[];
  cookTimeSec: number;
  batchCookTimeSec?: number;
  batchServings?: number;
  /** Seconds after ready before dish burns/melts (null = never burns) */
  readyHoldSec: number | null;
  /** Optional mid-cook interactive cue (e.g. Ihawan BBQ baste/flip at 3.5s) */
  basteCueAtSec?: number;
  pricePesos: number;
  accentColor: number;
}

export interface StationUpgrade {
  id: string;
  name: string;
  costPesos: number;
  description: string;
}

export interface StationDefinition {
  id: StationId;
  name: string;
  tagalogLabel: string;
  dishIds: DishId[];
  isBatchStation: boolean;
  defaultCookTimeSec: number;
  batchServings?: number;
  /** null means stays warm with no burn */
  readyHoldSec: number | null;
  /** Optional overcooked threshold before full burn (e.g. Kaldero at 15s, burns at 25s) */
  overcookedAtSec?: number;
  burnAtSec: number | null;
  trashPenaltyPesos: number;
  upgrade: StationUpgrade;
  color: number;
}

export interface CustomerArchetype {
  id: CustomerArchetypeId;
  name: string;
  maxPatienceSec: number;
  maxHearts: number;
  baseTipRate: number;
  rushBonusPesos?: number;
  /** Wrong or overcooked food heart penalty (Tita/Lola = 2, others = 1) */
  wrongDishHeartPenalty: number;
  minOrderSize: number;
  maxOrderSize: number;
  preferredDishes: DishId[];
  unlockDay: 1 | 2 | 3 | 4 | 5;
  quirkSummary: string;
  avatarColor: number;
}

export interface TrayItem {
  dishId: DishId;
  quality: "perfect" | "overcooked" | "burnt";
  /** Optional remaining melt/hold seconds (e.g., Halo-Halo melts after 8s) */
  remainingHoldSec: number | null;
}

export interface OrderItem {
  dishId: DishId;
  delivered: boolean;
  deliveredAtSec?: number;
  quality?: "perfect" | "overcooked";
}

export interface CustomerOrder {
  id: string;
  tableId: number;
  archetypeId: CustomerArchetypeId;
  items: OrderItem[];
  createdAtSec: number;
  completed: boolean;
}

export interface CookSlot {
  state: StationState;
  activeDishId: DishId | null;
  elapsedSec: number;
  targetCookSec: number;
  needsBaste: boolean;
  basted: boolean;
  missedBaste: boolean;
  servingsRemaining: number;
  burnAtSec: number | null;
  overcookedAtSec: number | null;
}

export interface StationRuntime {
  stationId: StationId;
  slots: CookSlot[];
  riceState: "idle" | "cooking" | "ready";
  riceElapsed: number;
  riceTarget: number;
  riceScoops: number;
  riceScoopMax: number;
}

export interface CustomerRuntime {
  id: string;
  archetypeId: CustomerArchetypeId;
  phase: CustomerPhase;
  tableId: number | null;
  patienceSec: number;
  maxPatienceSec: number;
  hearts: number;
  maxHearts: number;
  patiencePausedSec: number;
  /** Browse countdown while `browsing`, then eat countdown while `eating`. */
  eatRemainingSec: number;
  /** Once-per-guest "Malapit na po!" reassure has been used. */
  reassured: boolean;
  order: CustomerOrder | null;
}

export interface DayConfig {
  day: 1 | 2 | 3 | 4 | 5;
  theme: string;
  shiftDurationSec: number;
  tableCount: number;
  newDishUnlocks: DishId[];
  quotaStars: [number, number, number];
  pacingNotes: string;
}

// ============================================================================
// Shared Typed Bridge between Phaser 4 Playfield and Rive UI Layer
// ============================================================================

export interface HudOrderChip {
  tableId: number;
  label: string;
  urgent: boolean;
}

export interface HudTrayChip {
  name: string;
  color: string;
  spoiled: boolean;
  warn: boolean;
}

export interface HudSnapshot {
  day: number;
  theme: string;
  timeRemainingSec: number;
  pesos: number;
  bankPesos: number;
  quotaStars: [number, number, number];
  walkoutStrikes: number; // 0..3
  comboCount: number; // 0..n
  comboAction: ComboActionKind | null;
  feverActive: boolean;
  rushWave: RushWaveKind;
  hint: string;
  orders: HudOrderChip[];
  tray: HudTrayChip[];
  queueCount: number;
  statusLine: string;
}

export interface ShiftReport {
  day: number;
  theme: string;
  passed: boolean;
  reason: "cleared" | "quota" | "strikes";
  stars: 0 | 1 | 2 | 3;
  pesos: number;
  quota: [number, number, number];
  tips: number;
  comboBonus: number;
  sabayCount: number;
  maxCombo: number;
  walkouts: number;
  dishesServed: number;
  trashCount: number;
}

export interface ShiftLaunch {
  playing: boolean;
  day: number;
  upgrades: string[];
  bankPesos: number;
}

/** Phaser -> Rive (drives Rive ViewModel / State Machine inputs) */
export type GameToUiEvent =
  | { type: "HUD_SYNC"; payload: HudSnapshot }
  | { type: "COMBO_POP"; count: number; bonusPesos: number }
  | { type: "DISH_SERVED_HERO"; dishId: DishId; perfect: boolean }
  | {
      type: "SHIFT_END";
      passed: boolean;
      stars: 0 | 1 | 2 | 3;
      pesos: number;
      report: ShiftReport;
    };

/** Rive -> Phaser (emitted from Rive button triggers) */
export type UiToGameCommand =
  | { type: "START_DAY"; day: number }
  | { type: "BUY_UPGRADE"; upgradeId: string }
  | { type: "SET_PAUSED"; paused: boolean }
  | { type: "RETRY_SHIFT" };
