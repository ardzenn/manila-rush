import { MENU_DISHES } from "../data/menu";
import { STATIONS } from "../data/stations";
import type {
  CookSlot,
  CustomerRuntime,
  DishId,
  StationId,
  StationRuntime,
} from "../types/game";
import type { KitchenModifiers } from "./modifiers";

export interface PickupResult {
  dishId: DishId;
  quality: "perfect" | "overcooked" | "burnt";
  missedBaste: boolean;
}

export interface TimerTickCallbacks {
  onStationReady?: (stationId: StationId, slot: CookSlot) => void;
  onStationBasteCue?: (stationId: StationId, slot: CookSlot) => void;
  onStationBurnt?: (stationId: StationId, slot: CookSlot) => void;
  onBasteMissed?: (stationId: StationId) => void;
  onRiceReady?: () => void;
  onCustomerOrderReady?: (customer: CustomerRuntime) => void;
  onCustomerFinishedEating?: (customer: CustomerRuntime) => void;
  onCustomerWalkout?: (customer: CustomerRuntime) => void;
}

export interface CookStart {
  cookSec: number;
  servings: number;
  burnAtSec: number | null;
  overcookedAtSec: number | null;
}

function emptySlot(): CookSlot {
  return {
    state: "idle",
    activeDishId: null,
    elapsedSec: 0,
    targetCookSec: 1,
    needsBaste: false,
    basted: false,
    missedBaste: false,
    servingsRemaining: 0,
    burnAtSec: null,
    overcookedAtSec: null,
  };
}

/**
 * Cooking + customer timers.
 * Stations run Idle → Cooking → Ready → Overcooked → Burnt.
 * Rice stays warm. Ihawan raises a baste cue mid-cook.
 */
export class TimerSystem {
  readonly stations = new Map<StationId, StationRuntime>();

  constructor() {
    for (const stationId of Object.keys(STATIONS) as StationId[]) {
      this.stations.set(stationId, {
        stationId,
        slots: [emptySlot()],
        riceState: "idle",
        riceElapsed: 0,
        riceTarget: 4,
        riceScoops: 0,
        riceScoopMax: 6,
      });
    }
  }

  configure(mods: KitchenModifiers): void {
    const rice = this.stations.get("rice_cooker");
    if (rice) {
      rice.riceTarget = mods.riceCookSec;
      rice.riceScoopMax = mods.riceScoops;
    }
    this.setSlotCount("kawali", mods.kawaliSlots);
    this.setSlotCount("ihawan", mods.grillSlots);
  }

  setSlotCount(stationId: StationId, count: number): void {
    const station = this.stations.get(stationId);
    if (!station) return;
    while (station.slots.length < count) station.slots.push(emptySlot());
    if (station.slots.length > count) station.slots.length = count;
  }

  startRice(): boolean {
    const rice = this.stations.get("rice_cooker");
    if (!rice || rice.riceState === "cooking" || rice.riceScoops > 0) return false;
    rice.riceState = "cooking";
    rice.riceElapsed = 0;
    return true;
  }

  consumeRiceScoop(): boolean {
    const rice = this.stations.get("rice_cooker");
    if (!rice || rice.riceScoops <= 0) return false;
    rice.riceScoops -= 1;
    if (rice.riceScoops === 0) rice.riceState = "idle";
    return true;
  }

  riceScoops(): number {
    return this.stations.get("rice_cooker")?.riceScoops ?? 0;
  }

  hasIdleSlot(stationId: StationId): boolean {
    return this.stations.get(stationId)?.slots.some((slot) => slot.state === "idle") ?? false;
  }

  needsBaste(stationId: StationId): boolean {
    return this.stations.get(stationId)?.slots.some((slot) => slot.needsBaste) ?? false;
  }

  startDish(stationId: StationId, dishId: DishId, spec: CookStart): boolean {
    const station = this.stations.get(stationId);
    const slot = station?.slots.find((entry) => entry.state === "idle");
    if (!slot) return false;
    slot.state = "cooking";
    slot.activeDishId = dishId;
    slot.elapsedSec = 0;
    slot.targetCookSec = Math.max(0.4, spec.cookSec);
    slot.needsBaste = false;
    slot.basted = false;
    slot.missedBaste = false;
    slot.servingsRemaining = Math.max(1, spec.servings);
    slot.burnAtSec = spec.burnAtSec;
    slot.overcookedAtSec = spec.overcookedAtSec;
    return true;
  }

  baste(stationId: StationId): boolean {
    const slot = this.stations.get(stationId)?.slots.find((entry) => entry.needsBaste);
    if (!slot) return false;
    slot.needsBaste = false;
    slot.basted = true;
    return true;
  }

  pickup(stationId: StationId, prefer?: DishId): PickupResult | null {
    const station = this.stations.get(stationId);
    if (!station) return null;
    const ready = station.slots.filter(
      (slot) =>
        slot.activeDishId &&
        (slot.state === "ready" || slot.state === "overcooked" || slot.state === "burnt")
    );
    if (ready.length === 0) return null;
    const servable = ready.filter((slot) => slot.state !== "burnt");
    const pool = servable.length > 0 ? servable : ready;
    const slot =
      (prefer && pool.find((entry) => entry.activeDishId === prefer && entry.state !== "burnt")) ||
      pool.find((entry) => entry.state === "ready") ||
      pool.find((entry) => entry.state === "overcooked") ||
      pool[0];
    if (!slot?.activeDishId) return null;

    const quality: PickupResult["quality"] =
      slot.state === "burnt" ? "burnt" : slot.state === "overcooked" || slot.missedBaste ? "overcooked" : "perfect";
    const result: PickupResult = {
      dishId: slot.activeDishId,
      quality,
      missedBaste: slot.missedBaste,
    };
    slot.servingsRemaining = Math.max(0, slot.servingsRemaining - 1);
    if (slot.servingsRemaining === 0 || slot.state === "burnt") {
      Object.assign(slot, emptySlot());
    }
    return result;
  }

  discardBurnt(stationId: StationId): boolean {
    const slot = this.stations.get(stationId)?.slots.find((entry) => entry.state === "burnt");
    if (!slot) return false;
    Object.assign(slot, emptySlot());
    return true;
  }

  pauseCustomerPatience(customer: CustomerRuntime, seconds = 3): void {
    customer.patiencePausedSec = Math.max(customer.patiencePausedSec, seconds);
  }

  update(
    deltaSec: number,
    customers: CustomerRuntime[],
    feverFreezeActive: boolean,
    callbacks: TimerTickCallbacks = {}
  ): void {
    this.tickRice(deltaSec, callbacks);
    this.tickSlots(deltaSec, callbacks);
    this.tickCustomers(deltaSec, customers, feverFreezeActive, callbacks);
  }

  private tickRice(deltaSec: number, callbacks: TimerTickCallbacks): void {
    const rice = this.stations.get("rice_cooker");
    if (!rice || rice.riceState !== "cooking") return;
    rice.riceElapsed += deltaSec;
    if (rice.riceElapsed >= rice.riceTarget) {
      rice.riceState = "ready";
      rice.riceScoops = rice.riceScoopMax;
      rice.riceElapsed = rice.riceTarget;
      callbacks.onRiceReady?.();
    }
  }

  private tickSlots(deltaSec: number, callbacks: TimerTickCallbacks): void {
    for (const station of this.stations.values()) {
      for (const slot of station.slots) {
        if (slot.state === "idle" || slot.state === "burnt") continue;
        const dish = slot.activeDishId ? MENU_DISHES[slot.activeDishId] : null;
        slot.elapsedSec += deltaSec;

        if (slot.state === "cooking") {
          if (
            dish?.basteCueAtSec &&
            !slot.basted &&
            !slot.missedBaste &&
            !slot.needsBaste &&
            slot.elapsedSec >= dish.basteCueAtSec
          ) {
            slot.needsBaste = true;
            callbacks.onStationBasteCue?.(station.stationId, slot);
          }
          if (slot.needsBaste && dish?.basteCueAtSec && slot.elapsedSec >= dish.basteCueAtSec + 1.7) {
            slot.needsBaste = false;
            slot.missedBaste = true;
            callbacks.onBasteMissed?.(station.stationId);
          }
          if (slot.elapsedSec >= slot.targetCookSec) {
            if (dish?.basteCueAtSec && !slot.basted) slot.missedBaste = true;
            slot.state = "ready";
            slot.elapsedSec = 0;
            slot.needsBaste = false;
            callbacks.onStationReady?.(station.stationId, slot);
          }
          continue;
        }

        if (
          slot.state === "ready" &&
          slot.overcookedAtSec !== null &&
          slot.elapsedSec >= slot.overcookedAtSec
        ) {
          slot.state = "overcooked";
        }
        if (slot.burnAtSec !== null && slot.elapsedSec >= slot.burnAtSec) {
          slot.state = "burnt";
          slot.needsBaste = false;
          callbacks.onStationBurnt?.(station.stationId, slot);
        }
      }
    }
  }

  private tickCustomers(
    deltaSec: number,
    customers: CustomerRuntime[],
    feverFreezeActive: boolean,
    callbacks: TimerTickCallbacks
  ): void {
    for (const customer of [...customers]) {
      if (customer.phase === "walked_out" || customer.phase === "paying") continue;

      if (customer.phase === "browsing") {
        customer.eatRemainingSec -= deltaSec;
        if (customer.eatRemainingSec <= 0) {
          customer.phase = "order_ready";
          callbacks.onCustomerOrderReady?.(customer);
        }
        continue;
      }

      if (customer.phase === "eating") {
        customer.eatRemainingSec -= deltaSec;
        if (customer.eatRemainingSec <= 0) {
          customer.phase = "paying";
          callbacks.onCustomerFinishedEating?.(customer);
        }
        continue;
      }

      if (feverFreezeActive) continue;
      if (customer.patiencePausedSec > 0) {
        customer.patiencePausedSec = Math.max(0, customer.patiencePausedSec - deltaSec);
        continue;
      }

      // The doorway is a little more forgiving than a seated table.
      const drain = customer.phase === "queued" ? deltaSec * 0.55 : deltaSec;
      customer.patienceSec = Math.max(0, customer.patienceSec - drain);
      const ratio = customer.maxPatienceSec <= 0 ? 0 : customer.patienceSec / customer.maxPatienceSec;
      customer.hearts = customer.patienceSec <= 0 ? 0 : Math.ceil(ratio * customer.maxHearts);
      if (customer.patienceSec <= 0) {
        customer.hearts = 0;
        customer.phase = "walked_out";
        callbacks.onCustomerWalkout?.(customer);
      }
    }
  }
}
