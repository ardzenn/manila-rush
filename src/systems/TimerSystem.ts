import { MENU_DISHES } from "../data/menu";
import { STATIONS } from "../data/stations";
import type {
  CustomerRuntime,
  DishId,
  StationId,
  StationRuntime,
} from "../types/game";

export interface TimerTickCallbacks {
  onStationReady?: (station: StationRuntime) => void;
  onStationBasteCue?: (station: StationRuntime) => void;
  onStationBurnt?: (station: StationRuntime) => void;
  onCustomerReadyToOrder?: (customer: CustomerRuntime) => void;
  onCustomerFinishedEating?: (customer: CustomerRuntime) => void;
  onCustomerWalkout?: (customer: CustomerRuntime) => void;
}

/**
 * Fixed-timestep timer engine for cooking stations (Idle -> Cooking -> Ready -> Overcooked -> Burnt)
 * and customer patience / browsing / eating timers.
 */
export class TimerSystem {
  readonly stations = new Map<StationId, StationRuntime>();

  constructor() {
    for (const stationId of Object.keys(STATIONS) as StationId[]) {
      this.stations.set(stationId, {
        stationId,
        state: "idle",
        activeDishId: null,
        elapsedSec: 0,
        targetCookSec: STATIONS[stationId].defaultCookTimeSec,
        servingsRemaining: 0,
        needsBaste: false,
        basted: false,
      });
    }
  }

  startCooking(stationId: StationId, dishId: DishId): boolean {
    const runtime = this.stations.get(stationId);
    if (!runtime || runtime.state !== "idle") return false;

    const stationDef = STATIONS[stationId];
    const dishDef = MENU_DISHES[dishId];

    runtime.state = "cooking";
    runtime.activeDishId = dishId;
    runtime.elapsedSec = 0;
    runtime.targetCookSec = stationDef.isBatchStation
      ? dishDef.batchCookTimeSec ?? stationDef.defaultCookTimeSec
      : dishDef.cookTimeSec;
    runtime.servingsRemaining = stationDef.batchServings ?? 1;
    runtime.needsBaste = false;
    runtime.basted = false;
    return true;
  }

  basteStation(stationId: StationId): boolean {
    const runtime = this.stations.get(stationId);
    if (!runtime || !runtime.needsBaste) return false;
    runtime.needsBaste = false;
    runtime.basted = true;
    return true;
  }

  takeServing(stationId: StationId): {
    dishId: DishId;
    quality: "perfect" | "overcooked" | "burnt";
  } | null {
    const runtime = this.stations.get(stationId);
    if (
      !runtime ||
      !runtime.activeDishId ||
      (runtime.state !== "ready" &&
        runtime.state !== "overcooked" &&
        runtime.state !== "burnt")
    ) {
      return null;
    }

    const dishId = runtime.activeDishId;
    const quality =
      runtime.state === "burnt"
        ? "burnt"
        : runtime.state === "overcooked"
          ? "overcooked"
          : "perfect";

    runtime.servingsRemaining = Math.max(0, runtime.servingsRemaining - 1);
    if (runtime.servingsRemaining === 0 || runtime.state === "burnt") {
      this.resetStation(stationId);
    }

    return { dishId, quality };
  }

  resetStation(stationId: StationId): void {
    const runtime = this.stations.get(stationId);
    if (!runtime) return;
    runtime.state = "idle";
    runtime.activeDishId = null;
    runtime.elapsedSec = 0;
    runtime.servingsRemaining = 0;
    runtime.needsBaste = false;
    runtime.basted = false;
  }

  /**
   * "Malapit na po!" quick reassure tap or serving a drink first pauses patience drain for 3s.
   */
  pauseCustomerPatience(customer: CustomerRuntime, seconds = 3): void {
    customer.patiencePausedSec = Math.max(customer.patiencePausedSec, seconds);
  }

  update(
    deltaSec: number,
    customers: CustomerRuntime[],
    feverFreezeActive: boolean,
    callbacks: TimerTickCallbacks = {}
  ): void {
    this.tickStations(deltaSec, callbacks);
    this.tickCustomers(deltaSec, customers, feverFreezeActive, callbacks);
  }

  private tickStations(deltaSec: number, callbacks: TimerTickCallbacks): void {
    for (const runtime of this.stations.values()) {
      if (runtime.state === "idle" || runtime.state === "burnt") continue;

      const stationDef = STATIONS[runtime.stationId];
      const dishDef = runtime.activeDishId ? MENU_DISHES[runtime.activeDishId] : null;
      runtime.elapsedSec += deltaSec;

      if (runtime.state === "cooking") {
        if (
          dishDef?.basteCueAtSec &&
          !runtime.basted &&
          !runtime.needsBaste &&
          runtime.elapsedSec >= dishDef.basteCueAtSec
        ) {
          runtime.needsBaste = true;
          callbacks.onStationBasteCue?.(runtime);
        }

        if (runtime.elapsedSec >= runtime.targetCookSec) {
          runtime.state = "ready";
          runtime.elapsedSec = 0;
          callbacks.onStationReady?.(runtime);
        }
        continue;
      }

      // Ready / Overcooked hold timers
      const holdWindow = dishDef?.readyHoldSec ?? stationDef.readyHoldSec;
      const burnAt =
        runtime.stationId === "kaldero"
          ? stationDef.burnAtSec
          : holdWindow;

      if (
        runtime.state === "ready" &&
        stationDef.overcookedAtSec !== undefined &&
        runtime.elapsedSec >= stationDef.overcookedAtSec
      ) {
        runtime.state = "overcooked";
      }

      if (burnAt !== null && runtime.elapsedSec >= burnAt) {
        runtime.state = "burnt";
        callbacks.onStationBurnt?.(runtime);
      }
    }
  }

  private tickCustomers(
    deltaSec: number,
    customers: CustomerRuntime[],
    feverFreezeActive: boolean,
    callbacks: TimerTickCallbacks
  ): void {
    for (const customer of customers) {
      if (customer.phase === "walked_out" || customer.phase === "paying") continue;

      if (customer.phase === "browsing") {
        customer.eatRemainingSec -= deltaSec;
        if (customer.eatRemainingSec <= 0) {
          customer.phase = "waiting_order";
          callbacks.onCustomerReadyToOrder?.(customer);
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

      // Queued or Waiting for Order -> patience ticks unless Fever or reassure pause is active
      if (feverFreezeActive) continue;
      if (customer.patiencePausedSec > 0) {
        customer.patiencePausedSec = Math.max(0, customer.patiencePausedSec - deltaSec);
        continue;
      }

      customer.patienceSec = Math.max(0, customer.patienceSec - deltaSec);
      const ratio = customer.patienceSec / customer.maxPatienceSec;
      customer.hearts = Math.ceil(ratio * customer.maxHearts);

      if (customer.patienceSec <= 0) {
        customer.hearts = 0;
        customer.phase = "walked_out";
        callbacks.onCustomerWalkout?.(customer);
      }
    }
  }
}
