import { CUSTOMER_ARCHETYPES } from "../data/customers";
import { getDayConfig, routeStop, SPECIAL_BONUS } from "../data/days";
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
  matchedQualities: Array<"perfect" | "overcooked">;
  wrongDish: boolean;
  orderCompleted: boolean;
  specialBonus: number;
  sabayServeBonus: number;
  comboBonus: number;
  comboCount: number;
  feverTriggered: boolean;
}

export interface PaymentResult {
  basePesos: number;
  tipPesos: number;
  totalPesos: number;
  officeBonus: number;
}

export interface ShiftStats {
  tips: number;
  comboBonus: number;
  sabayCount: number;
  maxCombo: number;
  walkouts: number;
  dishesServed: number;
  trashCount: number;
}

/**
 * Orders, tray matching, Sabay Serve, action-chain combos, Fever, quota, and strikes.
 * Combo bonuses are paid once per threshold (2x, 3x, 4x, 5x) in a single chain.
 * Reaching 5x starts (or refreshes) a 5 second patience freeze.
 */
export class OrderSystem {
  private orderSeq = 0;
  private day: number;
  private pesos = 0;
  private walkoutStrikes = 0;
  private comboCount = 0;
  private comboAction: ComboActionKind | null = null;
  private feverRemainingSec = 0;
  private tips = 0;
  private comboBonusTotal = 0;
  private sabayCount = 0;
  private maxCombo = 0;
  private walkouts = 0;
  private dishesServed = 0;
  private trashCount = 0;

  constructor(day = 1) {
    this.day = day;
  }

  get currentPesos(): number {
    return this.pesos;
  }

  get strikes(): number {
    return this.walkoutStrikes;
  }

  get combo(): number {
    return this.comboCount;
  }

  get comboKind(): ComboActionKind | null {
    return this.comboAction;
  }

  get isFeverActive(): boolean {
    return this.feverRemainingSec > 0;
  }

  get isFailedByStrikes(): boolean {
    return this.walkoutStrikes >= MAX_WALKOUT_STRIKES;
  }

  stats(): ShiftStats {
    return {
      tips: this.tips,
      comboBonus: this.comboBonusTotal,
      sabayCount: this.sabayCount,
      maxCombo: this.maxCombo,
      walkouts: this.walkouts,
      dishesServed: this.dishesServed,
      trashCount: this.trashCount,
    };
  }

  resetForDay(day: number): void {
    this.day = day;
    this.pesos = 0;
    this.walkoutStrikes = 0;
    this.comboCount = 0;
    this.comboAction = null;
    this.feverRemainingSec = 0;
    this.tips = 0;
    this.comboBonusTotal = 0;
    this.sabayCount = 0;
    this.maxCombo = 0;
    this.walkouts = 0;
    this.dishesServed = 0;
    this.trashCount = 0;
    this.orderSeq = 0;
  }

  tickFever(deltaSec: number): void {
    if (this.feverRemainingSec > 0) {
      this.feverRemainingSec = Math.max(0, this.feverRemainingSec - deltaSec);
    }
  }

  createOrder(tableId: number, archetypeId: CustomerArchetypeId, nowSec: number): CustomerOrder {
    const archetype = CUSTOMER_ARCHETYPES[archetypeId];
    const unlocked = getUnlockedDishesForDay(this.day).map((dish) => dish.id);
    const preferred = archetype.preferredDishes.filter((id) => unlocked.includes(id));
    const pool = [...(preferred.length > 0 ? preferred : unlocked)];
    const span = archetype.maxOrderSize - archetype.minOrderSize + 1;
    const itemCount = archetype.minOrderSize + Math.floor(Math.random() * Math.max(1, span));
    const items: CustomerOrder["items"] = [];
    const bag = [...pool];
    const stop = routeStop(this.day);
    // Every second table requests the featured dish. Keep the original order size.
    if (stop && this.orderSeq % 2 === 0) {
      items.push({ dishId: stop.special, delivered: false });
      const i = bag.indexOf(stop.special);
      if (i >= 0) bag.splice(i, 1);
    }
    for (let index = items.length; index < itemCount; index += 1) {
      if (bag.length === 0) bag.push(...pool);
      const pick = Math.floor(Math.random() * bag.length);
      const dishId = bag.splice(pick, 1)[0];
      items.push({ dishId, delivered: false });
    }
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

  attemptServe(order: CustomerOrder, trayItems: TrayItem[], nowSec: number): ServeResult {
    const matchedDishes: DishId[] = [];
    const matchedQualities: Array<"perfect" | "overcooked"> = [];
    const servable = trayItems.filter((item) => item.quality !== "burnt");

    for (const carried of servable) {
      const needed = order.items.find((item) => !item.delivered && item.dishId === carried.dishId);
      if (!needed) continue;
      const quality = carried.quality === "overcooked" ? "overcooked" : "perfect";
      needed.delivered = true;
      needed.deliveredAtSec = nowSec;
      needed.quality = quality;
      matchedDishes.push(carried.dishId);
      matchedQualities.push(quality);
    }

    if (matchedDishes.length === 0) {
      if (servable.length > 0) this.resetCombo();
      return {
        matchedDishes,
        matchedQualities,
        wrongDish: servable.length > 0,
        orderCompleted: false,
        specialBonus: 0,
        sabayServeBonus: 0,
        comboBonus: 0,
        comboCount: this.comboCount,
        feverTriggered: false,
      };
    }

    const allDelivered = order.items.every((item) => item.delivered);
    order.completed = allDelivered;
    this.dishesServed += matchedDishes.length;

    const special = routeStop(this.day)?.special;
    const specialBonus = SPECIAL_BONUS * matchedDishes.filter(
      (dish, i) => dish === special && matchedQualities[i] === "perfect"
    ).length;
    this.pesos += specialBonus;

    let sabayServeBonus = 0;
    if (matchedDishes.length >= 2) {
      sabayServeBonus = SABAY_SERVE_BONUS_PESOS;
      this.pesos += sabayServeBonus;
      this.sabayCount += 1;
    }

    let comboBonus = 0;
    let feverTriggered = false;
    for (let i = 0; i < matchedDishes.length; i += 1) {
      const step = this.recordComboAction("serve");
      comboBonus += step.bonusPesos;
      feverTriggered = feverTriggered || step.feverTriggered;
    }

    return {
      matchedDishes,
      matchedQualities,
      wrongDish: false,
      orderCompleted: allDelivered,
      specialBonus,
      sabayServeBonus,
      comboBonus,
      comboCount: this.comboCount,
      feverTriggered,
    };
  }

  collectPayment(
    order: CustomerOrder,
    heartsRemaining: number,
    maxHearts: number,
    feverActive: boolean
  ): PaymentResult {
    const archetype = CUSTOMER_ARCHETYPES[order.archetypeId];
    const basePesos = order.items.reduce((sum, item) => sum + MENU_DISHES[item.dishId].pricePesos, 0);
    const fullHeartLine = Math.max(4, maxHearts - 1);
    let tipMultiplier = 0;
    if (heartsRemaining >= fullHeartLine) tipMultiplier = 1;
    else if (heartsRemaining >= 2) tipMultiplier = 0.5;

    let tipPesos = Math.round(basePesos * archetype.baseTipRate * tipMultiplier);
    const overcooked = order.items.some((item) => item.quality === "overcooked");
    if (overcooked) tipPesos = Math.round(tipPesos * 0.5);

    let officeBonus = 0;
    if (order.archetypeId === "office_worker" && order.items.length >= 2) {
      const times = order.items
        .map((item) => item.deliveredAtSec)
        .filter((value): value is number => typeof value === "number");
      if (times.length >= 2 && Math.max(...times) - Math.min(...times) <= 4) {
        officeBonus = 20;
        tipPesos += officeBonus;
      }
    }

    if (feverActive) tipPesos *= 2;
    const rushBonus = archetype.rushBonusPesos ?? 0;
    tipPesos += rushBonus;

    const totalPesos = basePesos + tipPesos;
    this.pesos += totalPesos;
    this.tips += tipPesos;
    return { basePesos, tipPesos, totalPesos, officeBonus };
  }

  recordComboAction(action: ComboActionKind): {
    comboCount: number;
    bonusPesos: number;
    feverTriggered: boolean;
  } {
    if (this.comboAction === action) this.comboCount += 1;
    else {
      this.comboAction = action;
      this.comboCount = 1;
    }
    if (this.comboCount > this.maxCombo) this.maxCombo = this.comboCount;

    const bonusPesos = COMBO_BONUSES[this.comboCount] ?? 0;
    if (bonusPesos > 0) {
      this.pesos += bonusPesos;
      this.comboBonusTotal += bonusPesos;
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
    this.trashCount += 1;
  }

  recordWalkoutStrike(): number {
    this.walkoutStrikes = Math.min(MAX_WALKOUT_STRIKES, this.walkoutStrikes + 1);
    this.walkouts += 1;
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

  buildHudSnapshot(
    timeRemainingSec: number,
    rushWave: RushWaveKind,
    extras: Pick<HudSnapshot, "theme" | "bankPesos" | "hint" | "orders" | "tray" | "queueCount" | "statusLine">
  ): HudSnapshot {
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
      ...extras,
    };
  }
}
