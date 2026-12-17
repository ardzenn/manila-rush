import { CUSTOMER_ARCHETYPES } from "../data/customers";
import { getDayConfig } from "../data/days";
import { getUnlockedDishesForDay, MENU_DISHES } from "../data/menu";
import type {
  ComboActionKind,
  CustomerArchetypeId,
  CustomerOrder,
  DishId,
  HudSnapshot,
  RushWaveKind,
  TrayItem,
} from "../types/game";

export const MAX_WALKOUT_STRIKES = 3;
export const SABAY_SERVE_BONUS_PESOS = 25;
export const TRASH_PENALTY_PESOS = 20;
export const FEVER_FREEZE_SEC = 5;

const COMBO_BONUSES: Record<number, number> = {
  2: 15,
  3: 35,
  4: 60,
  5: 100,
};

export interface ServeResult {
  matchedDishes: DishId[];
  wrongDish: boolean;
  orderCompleted: boolean;
  sabayServeBonus: number;
  comboBonus: number;
  feverTriggered: boolean;
}

/**
 * Manages order generation, 2-hand tray matching, action-chaining combos,
 * Fever triggers, daily Peso quota, and 3-strike walk-out fail states.
 */
export class OrderSystem {
  private orderSeq = 0;
  private day: number;
  private pesos = 0;
  private walkoutStrikes = 0;
  private comboCount = 0;
  private comboAction: ComboActionKind | null = null;
  private feverRemainingSec = 0;

  constructor(day = 1) {
    this.day = day;
  }

  get currentPesos(): number {
    return this.pesos;
  }

  get strikes(): number {
    return this.walkoutStrikes;
  }

  get isFeverActive(): boolean {
    return this.feverRemainingSec > 0;
  }

  get isFailedByStrikes(): boolean {
    return this.walkoutStrikes >= MAX_WALKOUT_STRIKES;
  }

  resetForDay(day: number): void {
    this.day = day;
    this.pesos = 0;
    this.walkoutStrikes = 0;
    this.comboCount = 0;
    this.comboAction = null;
    this.feverRemainingSec = 0;
  }

  tickFever(deltaSec: number): void {
    if (this.feverRemainingSec > 0) {
      this.feverRemainingSec = Math.max(0, this.feverRemainingSec - deltaSec);
    }
  }

  createOrder(
    tableId: number,
    archetypeId: CustomerArchetypeId,
    nowSec: number
  ): CustomerOrder {
    const archetype = CUSTOMER_ARCHETYPES[archetypeId];
    const unlocked = getUnlockedDishesForDay(this.day).map((d) => d.id);
    const pool = archetype.preferredDishes.filter((id) => unlocked.includes(id));
    const effectivePool = pool.length > 0 ? pool : unlocked;

    const sizeSpan = archetype.maxOrderSize - archetype.minOrderSize + 1;
    const itemCount =
      archetype.minOrderSize + Math.floor(Math.random() * Math.max(1, sizeSpan));

    const items = Array.from({ length: itemCount }, (_, idx) => {
      const dishId = effectivePool[(this.orderSeq + idx) % effectivePool.length];
      return { dishId, delivered: false };
    });

    this.orderSeq += 1;
    return {
      id: `ord-${this.day}-${this.orderSeq}`,
      tableId,
      archetypeId,
      items,
      createdAtSec: nowSec,
      completed: false,
    };
  }

  /**
   * Matches Aling Nena's carried tray items against a table's active order.
   * Supports delivering 1 or 2 matching items in a single trip (Sabay Serve bonus).
   */
  attemptServe(
    order: CustomerOrder,
    trayItems: TrayItem[],
    nowSec: number
  ): ServeResult {
    const matchedDishes: DishId[] = [];
    const remainingBefore = order.items.filter((i) => !i.delivered).length;

    for (const carried of trayItems) {
      if (carried.quality === "burnt") continue;
      const needed = order.items.find(
        (item) => !item.delivered && item.dishId === carried.dishId
      );
      if (needed) {
        needed.delivered = true;
        needed.deliveredAtSec = nowSec;
        matchedDishes.push(carried.dishId);
      }
    }

    if (matchedDishes.length === 0) {
      this.resetCombo();
      return {
        matchedDishes: [],
        wrongDish: trayItems.length > 0,
        orderCompleted: false,
        sabayServeBonus: 0,
        comboBonus: 0,
        feverTriggered: false,
      };
    }

    const allDelivered = order.items.every((i) => i.delivered);
    order.completed = allDelivered;

    // Sabay Serve Bonus: delivering all items of a multi-dish order in one two-handed trip
    const sabayServeBonus =
      allDelivered && order.items.length >= 2 && matchedDishes.length === remainingBefore
        ? SABAY_SERVE_BONUS_PESOS
        : 0;
    if (sabayServeBonus > 0) {
      this.pesos += sabayServeBonus;
    }

    const { bonusPesos, feverTriggered } = this.recordComboAction("serve");

    return {
      matchedDishes,
      wrongDish: false,
      orderCompleted: allDelivered,
      sabayServeBonus,
      comboBonus: bonusPesos,
      feverTriggered,
    };
  }

  /**
   * Calculates dish subtotal + heart-based tip when a customer finishes eating.
   */
  collectPayment(
    order: CustomerOrder,
    heartsRemaining: number,
    maxHearts: number
  ): { basePesos: number; tipPesos: number; totalPesos: number } {
    const archetype = CUSTOMER_ARCHETYPES[order.archetypeId];
    const basePesos = order.items.reduce(
      (sum, item) => sum + MENU_DISHES[item.dishId].pricePesos,
      0
    );

    let tipMultiplier = 0;
    if (heartsRemaining >= Math.max(4, maxHearts - 1)) {
      tipMultiplier = 1;
    } else if (heartsRemaining >= 2) {
      tipMultiplier = 0.5;
    }

    const rushBonus = archetype.rushBonusPesos ?? 0;
    const tipPesos = Math.round(basePesos * archetype.baseTipRate * tipMultiplier) + rushBonus;
    const totalPesos = basePesos + tipPesos;
    this.pesos += totalPesos;

    return { basePesos, tipPesos, totalPesos };
  }

  recordComboAction(action: ComboActionKind): {
    comboCount: number;
    bonusPesos: number;
    feverTriggered: boolean;
  } {
    if (this.comboAction === action) {
      this.comboCount += 1;
    } else {
      this.comboAction = action;
      this.comboCount = 1;
    }

    const cappedKey = Math.min(5, this.comboCount);
    const bonusPesos = COMBO_BONUSES[cappedKey] ?? 0;
    if (bonusPesos > 0) {
      this.pesos += bonusPesos;
    }

    let feverTriggered = false;
    if (this.comboCount >= 5) {
      this.feverRemainingSec = FEVER_FREEZE_SEC;
      feverTriggered = true;
    }

    return { comboCount: this.comboCount, bonusPesos, feverTriggered };
  }

  resetCombo(): void {
    this.comboCount = 0;
    this.comboAction = null;
  }

  applyTrashPenalty(): void {
    this.pesos = Math.max(0, this.pesos - TRASH_PENALTY_PESOS);
  }

  recordWalkoutStrike(): number {
    this.walkoutStrikes = Math.min(MAX_WALKOUT_STRIKES, this.walkoutStrikes + 1);
    this.resetCombo();
    return this.walkoutStrikes;
  }

  evaluateShiftStars(): 0 | 1 | 2 | 3 {
    const [star1, star2, star3] = getDayConfig(this.day).quotaStars;
    if (this.pesos >= star3) return 3;
    if (this.pesos >= star2) return 2;
    if (this.pesos >= star1) return 1;
    return 0;
  }

  buildHudSnapshot(timeRemainingSec: number, rushWave: RushWaveKind): HudSnapshot {
    return {
      day: this.day,
      timeRemainingSec: Math.max(0, Math.ceil(timeRemainingSec)),
      pesos: this.pesos,
      quotaStars: getDayConfig(this.day).quotaStars,
      walkoutStrikes: this.walkoutStrikes,
      comboCount: this.comboCount,
      comboAction: this.comboAction,
      feverActive: this.isFeverActive,
      rushWave,
    };
  }
}
