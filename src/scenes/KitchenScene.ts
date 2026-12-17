import Phaser from "phaser";
import { CUSTOMER_ARCHETYPES, getUnlockedCustomersForDay } from "../data/customers";
import { getDayConfig } from "../data/days";
import { getUnlockedDishesForDay, MENU_DISHES } from "../data/menu";
import { BASURAHAN_CONFIG, SERVING_COUNTER_CONFIG, STATION_LIST } from "../data/stations";
import { AlingNena } from "../entities/AlingNena";
import type { RiveHudBridge } from "../rive/RiveHudBridge";
import { OrderSystem } from "../systems/OrderSystem";
import { TimerSystem } from "../systems/TimerSystem";
import type {
  CustomerRuntime,
  StationId,
  TrayItem,
} from "../types/game";

interface StationView {
  stationId: StationId;
  x: number;
  y: number;
  box: Phaser.GameObjects.Rectangle;
  statusText: Phaser.GameObjects.Text;
  progressFill: Phaser.GameObjects.Rectangle;
}

interface TableView {
  tableId: number;
  unlocked: boolean;
  x: number;
  y: number;
  needsCleaning: boolean;
  occupant: CustomerRuntime | null;
  tableShape: Phaser.GameObjects.Rectangle;
  labelText: Phaser.GameObjects.Text;
  orderText: Phaser.GameObjects.Text;
  patienceFill: Phaser.GameObjects.Rectangle;
}

/**
 * 2D Top-Down Filipino Carinderia Playfield (Phaser 4).
 * Renders the tiled floor, 5 labeled cooking stations, serving counter,
 * basurahan, customer spawn queue, 4 dining tables, and Aling Nena.
 */
export class KitchenScene extends Phaser.Scene {
  static readonly KEY = "KitchenScene";

  private bridge: RiveHudBridge | null = null;
  private readonly orderSystem = new OrderSystem(1);
  private readonly timerSystem = new TimerSystem();

  private alingNena!: AlingNena;
  private readonly stationViews = new Map<StationId, StationView>();
  private readonly tableViews: TableView[] = [];
  private readonly customers: CustomerRuntime[] = [];
  private readonly counterSlots: (TrayItem | null)[] = [null, null];

  private queueCustomer: CustomerRuntime | null = null;
  private queueBadge!: Phaser.GameObjects.Text;
  private counterText!: Phaser.GameObjects.Text;

  private currentDay = 1;
  private shiftTimeRemainingSec = 120;
  private shiftElapsedSec = 0;
  private shiftEnded = false;
  private paused = false;
  private customerSeq = 0;
  private spawnCooldownSec = 2;
  private hudSyncAccumSec = 0;

  constructor() {
    super({ key: KitchenScene.KEY });
  }

  setHudBridge(bridge: RiveHudBridge): void {
    this.bridge = bridge;
  }

  setPaused(paused: boolean): void {
    this.paused = paused;
  }

  startDay(day: number): void {
    this.currentDay = day;
    const cfg = getDayConfig(day);
    this.shiftTimeRemainingSec = cfg.shiftDurationSec;
    this.shiftElapsedSec = 0;
    this.shiftEnded = false;
    this.orderSystem.resetForDay(day);
    this.emitHudSync();
  }

  create(): void {
    const cfg = getDayConfig(this.currentDay);
    this.shiftTimeRemainingSec = cfg.shiftDurationSec;

    this.drawCarinderiaFloor();
    this.createCookingStations();
    this.createServingCounterAndBasurahan();
    this.createCustomerSpawnZone();
    this.createDiningTables(cfg.tableCount);

    this.alingNena = new AlingNena(this, 640, 345);

    this.add
      .text(
        640,
        694,
        "Tap a Station to cook/pick up • Tap Entry Queue to seat • Tap Table to serve / clear • Tap Basurahan to trash (-₱20)",
        {
          fontFamily: "system-ui, sans-serif",
          fontSize: "13px",
          color: "#fed7aa",
          backgroundColor: "#291c15dd",
          padding: { x: 12, y: 5 },
        }
      )
      .setOrigin(0.5);

    // Spawn first guest quickly so the prototype feels alive immediately
    this.spawnQueuedCustomer();
    this.emitHudSync();
  }

  update(_time: number, deltaMs: number): void {
    if (this.paused || this.shiftEnded) return;

    const deltaSec = Math.min(deltaMs / 1000, 0.1);
    this.shiftElapsedSec += deltaSec;
    this.shiftTimeRemainingSec = Math.max(0, this.shiftTimeRemainingSec - deltaSec);

    this.orderSystem.tickFever(deltaSec);
    this.alingNena.update(deltaSec);

    this.timerSystem.update(
      deltaSec,
      this.customers,
      this.orderSystem.isFeverActive,
      {
        onStationReady: (station) => {
          const view = this.stationViews.get(station.stationId);
          view?.statusText.setText("READY! Tap to pick up");
        },
        onStationBasteCue: (station) => {
          const view = this.stationViews.get(station.stationId);
          view?.statusText.setText("BASTE / FLIP NOW!");
        },
        onStationBurnt: (station) => {
          const view = this.stationViews.get(station.stationId);
          view?.statusText.setText("BURNT! Trash (-₱20)");
        },
        onCustomerReadyToOrder: (customer) => {
          if (customer.tableId !== null) {
            customer.order = this.orderSystem.createOrder(
              customer.tableId,
              customer.archetypeId,
              this.shiftElapsedSec
            );
          }
        },
        onCustomerFinishedEating: (customer) => {
          if (!customer.order) return;
          this.orderSystem.collectPayment(
            customer.order,
            customer.hearts,
            customer.maxHearts
          );
          const table = this.tableViews.find((t) => t.tableId === customer.tableId);
          if (table) {
            table.occupant = null;
            table.needsCleaning = true;
          }
          this.removeCustomer(customer.id);
          this.emitHudSync();
        },
        onCustomerWalkout: (customer) => {
          this.orderSystem.recordWalkoutStrike();
          if (this.queueCustomer?.id === customer.id) {
            this.queueCustomer = null;
          }
          const table = this.tableViews.find((t) => t.tableId === customer.tableId);
          if (table) {
            table.occupant = null;
          }
          this.removeCustomer(customer.id);
          this.emitHudSync();

          if (this.orderSystem.isFailedByStrikes) {
            this.finishShift(false);
          }
        },
      }
    );

    // Spawn new queued customers if entry mat is free
    if (!this.queueCustomer) {
      this.spawnCooldownSec -= deltaSec;
      if (this.spawnCooldownSec <= 0) {
        this.spawnQueuedCustomer();
        this.spawnCooldownSec = 6;
      }
    }

    this.refreshStationVisuals();
    this.refreshTableVisuals();
    this.refreshQueueVisual();

    this.hudSyncAccumSec += deltaSec;
    if (this.hudSyncAccumSec >= 0.2) {
      this.hudSyncAccumSec = 0;
      this.emitHudSync();
    }

    if (this.shiftTimeRemainingSec <= 0) {
      const stars = this.orderSystem.evaluateShiftStars();
      this.finishShift(stars >= 1);
    }
  }

  private drawCarinderiaFloor(): void {
    const g = this.add.graphics();

    // Warm tiled carinderia floor
    const tileSize = 48;
    for (let y = 72; y < 680; y += tileSize) {
      for (let x = 24; x < 1256; x += tileSize) {
        const isKitchenZone = y < 312;
        const alt = ((x + y) / tileSize) % 2 === 0;
        const fill = isKitchenZone
          ? alt
            ? 0x453227
            : 0x3c2b21
          : alt
            ? 0x6b4c35
            : 0x5f422d;
        g.fillStyle(fill, 1);
        g.fillRect(x, y, tileSize - 2, tileSize - 2);
      }
    }

    // Kitchen pass-through counter divider
    g.fillStyle(0x92400e, 1);
    g.fillRoundedRect(24, 294, 1232, 16, 6);

    // Zone labels
    this.add.text(40, 82, "KITCHEN LINE (5 STATIONS)", {
      fontFamily: "system-ui, sans-serif",
      fontSize: "12px",
      fontStyle: "bold",
      color: "#fdba74",
    });
    this.add.text(40, 322, "CARINDERIA DINING FLOOR", {
      fontFamily: "system-ui, sans-serif",
      fontSize: "12px",
      fontStyle: "bold",
      color: "#fde68a",
    });
  }

  private createCookingStations(): void {
    const startX = 156;
    const spacingX = 242;
    const y = 185;

    STATION_LIST.forEach((stationDef, index) => {
      const x = startX + index * spacingX;
      const box = this.add
        .rectangle(x, y, 206, 126, 0x291c15, 0.96)
        .setStrokeStyle(3, stationDef.color)
        .setInteractive({ useHandCursor: true });

      this.add
        .text(x, y - 42, stationDef.name, {
          fontFamily: "system-ui, sans-serif",
          fontSize: "15px",
          fontStyle: "bold",
          color: "#fff7ed",
        })
        .setOrigin(0.5);

      this.add
        .text(x, y - 22, stationDef.tagalogLabel, {
          fontFamily: "system-ui, sans-serif",
          fontSize: "11px",
          color: "#fdba74",
        })
        .setOrigin(0.5);

      const statusText = this.add
        .text(x, y + 6, "Idle — Tap to cook", {
          fontFamily: "system-ui, sans-serif",
          fontSize: "12px",
          color: "#e7e5e4",
        })
        .setOrigin(0.5);

      this.add.rectangle(x, y + 36, 168, 10, 0x1c1917);
      const progressFill = this.add
        .rectangle(x - 84, y + 36, 0, 10, stationDef.color)
        .setOrigin(0, 0.5);

      box.on("pointerdown", () => {
        this.alingNena.enqueueAction({
          kind: "station",
          targetId: stationDef.id,
          x,
          y: y + 84,
          onArrive: () => this.handleStationInteraction(stationDef.id),
        });
      });

      this.stationViews.set(stationDef.id, {
        stationId: stationDef.id,
        x,
        y,
        box,
        statusText,
        progressFill,
      });
    });
  }

  private createServingCounterAndBasurahan(): void {
    // Serving Counter (2 slots)
    const counterX = 960;
    const counterY = 365;
    const counterBox = this.add
      .rectangle(counterX, counterY, 220, 68, 0x3b2618, 0.95)
      .setStrokeStyle(2, 0xf59e0b)
      .setInteractive({ useHandCursor: true });

    this.add
      .text(counterX, counterY - 14, `${SERVING_COUNTER_CONFIG.name} (2 slots)`, {
        fontFamily: "system-ui, sans-serif",
        fontSize: "13px",
        fontStyle: "bold",
        color: "#fde68a",
      })
      .setOrigin(0.5);

    this.counterText = this.add
      .text(counterX, counterY + 12, "[ Empty ]  [ Empty ]", {
        fontFamily: "system-ui, sans-serif",
        fontSize: "12px",
        color: "#fff7ed",
      })
      .setOrigin(0.5);

    counterBox.on("pointerdown", () => {
      this.alingNena.enqueueAction({
        kind: "fixture",
        targetId: "serving_counter",
        x: counterX,
        y: counterY + 46,
        onArrive: () => this.handleCounterInteraction(),
      });
    });

    // Basurahan (Trash Bin)
    const trashX = 1165;
    const trashY = 365;
    const trashBox = this.add
      .rectangle(trashX, trashY, 130, 68, 0x451a1a, 0.95)
      .setStrokeStyle(2, 0xef4444)
      .setInteractive({ useHandCursor: true });

    this.add
      .text(trashX, trashY - 10, BASURAHAN_CONFIG.name, {
        fontFamily: "system-ui, sans-serif",
        fontSize: "13px",
        fontStyle: "bold",
        color: "#fecaca",
      })
      .setOrigin(0.5);

    this.add
      .text(trashX, trashY + 12, "Dump (-₱20)", {
        fontFamily: "system-ui, sans-serif",
        fontSize: "11px",
        color: "#fca5a5",
      })
      .setOrigin(0.5);

    trashBox.on("pointerdown", () => {
      this.alingNena.enqueueAction({
        kind: "fixture",
        targetId: "basurahan",
        x: trashX,
        y: trashY + 46,
        onArrive: () => {
          const dumped = this.alingNena.discardOneItem();
          if (dumped) {
            this.orderSystem.applyTrashPenalty();
            this.emitHudSync();
          }
        },
      });
    });
  }

  private createCustomerSpawnZone(): void {
    const x = 135;
    const y = 515;
    const zone = this.add
      .rectangle(x, y, 178, 220, 0x292524, 0.9)
      .setStrokeStyle(2, 0x38bdf8)
      .setInteractive({ useHandCursor: true });

    this.add
      .text(x, y - 88, "ENTRY QUEUE", {
        fontFamily: "system-ui, sans-serif",
        fontSize: "13px",
        fontStyle: "bold",
        color: "#7dd3fc",
      })
      .setOrigin(0.5);

    this.queueBadge = this.add
      .text(x, y, "Waiting for\ncustomers...", {
        fontFamily: "system-ui, sans-serif",
        fontSize: "13px",
        color: "#e7e5e4",
        align: "center",
      })
      .setOrigin(0.5);

    zone.on("pointerdown", () => {
      this.alingNena.enqueueAction({
        kind: "queue",
        targetId: "customer_queue",
        x: x + 115,
        y,
        onArrive: () => this.seatQueuedCustomerInFirstOpenTable(),
      });
    });
  }

  private createDiningTables(unlockedTableCount: number): void {
    const coords = [
      { x: 400, y: 470 },
      { x: 660, y: 470 },
      { x: 400, y: 605 },
      { x: 660, y: 605 },
    ];

    coords.forEach((pos, idx) => {
      const tableId = idx + 1;
      const unlocked = tableId <= unlockedTableCount;
      const tableShape = this.add
        .rectangle(
          pos.x,
          pos.y,
          208,
          104,
          unlocked ? 0x7c2d12 : 0x292524,
          unlocked ? 0.95 : 0.65
        )
        .setStrokeStyle(3, unlocked ? 0xf59e0b : 0x57534e)
        .setInteractive({ useHandCursor: unlocked });

      const labelText = this.add
        .text(
          pos.x,
          pos.y - 32,
          unlocked ? `Table ${tableId} — Open` : `Table ${tableId} (Locked — ₱250)`,
          {
            fontFamily: "system-ui, sans-serif",
            fontSize: "13px",
            fontStyle: "bold",
            color: unlocked ? "#fff7ed" : "#a8a29e",
          }
        )
        .setOrigin(0.5);

      const orderText = this.add
        .text(pos.x, pos.y - 2, unlocked ? "Tap Entry Queue to seat" : "Unlock Day 3+", {
          fontFamily: "system-ui, sans-serif",
          fontSize: "12px",
          color: "#fde68a",
          align: "center",
        })
        .setOrigin(0.5);

      this.add.rectangle(pos.x, pos.y + 32, 168, 9, 0x1c1917);
      const patienceFill = this.add
        .rectangle(pos.x - 84, pos.y + 32, 0, 9, 0x22c55e)
        .setOrigin(0, 0.5);

      const view: TableView = {
        tableId,
        unlocked,
        x: pos.x,
        y: pos.y,
        needsCleaning: false,
        occupant: null,
        tableShape,
        labelText,
        orderText,
        patienceFill,
      };

      if (unlocked) {
        tableShape.on("pointerdown", () => {
          this.alingNena.enqueueAction({
            kind: "table",
            targetId: tableId,
            x: pos.x,
            y: pos.y - 62,
            onArrive: () => this.handleTableInteraction(view),
          });
        });
      }

      this.tableViews.push(view);
    });
  }

  private handleStationInteraction(stationId: StationId): void {
    const runtime = this.timerSystem.stations.get(stationId);
    if (!runtime) return;

    if (runtime.needsBaste) {
      this.timerSystem.basteStation(stationId);
      return;
    }

    if (runtime.state === "idle") {
      const unlockedDishes = getUnlockedDishesForDay(this.currentDay);
      const candidate =
        unlockedDishes.find((d) => d.primaryStation === stationId) ??
        unlockedDishes.find((d) => d.stations.includes(stationId));
      if (candidate) {
        this.timerSystem.startCooking(stationId, candidate.id);
      }
      return;
    }

    if (
      runtime.state === "ready" ||
      runtime.state === "overcooked" ||
      runtime.state === "burnt"
    ) {
      if (!this.alingNena.hasFreeHand()) return;
      const serving = this.timerSystem.takeServing(stationId);
      if (!serving) return;
      const dishDef = MENU_DISHES[serving.dishId];
      this.alingNena.pickUpDish({
        dishId: serving.dishId,
        quality: serving.quality,
        remainingHoldSec: serving.dishId === "halo_halo" ? dishDef.readyHoldSec : null,
      });
    }
  }

  private handleCounterInteraction(): void {
    // If Aling Nena holds an item and a counter slot is open, place it; otherwise pick up.
    const emptyIdx = this.counterSlots.findIndex((s) => s === null);
    const held = this.alingNena.getTrayItems();

    if (held.length > 0 && emptyIdx !== -1) {
      const dropped = this.alingNena.discardOneItem();
      if (dropped) this.counterSlots[emptyIdx] = dropped;
    } else {
      const filledIdx = this.counterSlots.findIndex((s) => s !== null);
      if (filledIdx !== -1 && this.alingNena.hasFreeHand()) {
        const item = this.counterSlots[filledIdx];
        if (item && this.alingNena.pickUpDish(item)) {
          this.counterSlots[filledIdx] = null;
        }
      }
    }

    this.counterText.setText(
      this.counterSlots
        .map((s) => (s ? `[ ${MENU_DISHES[s.dishId].name} ]` : "[ Empty ]"))
        .join("  ")
    );
  }

  private handleTableInteraction(table: TableView): void {
    if (table.needsCleaning) {
      table.needsCleaning = false;
      const combo = this.orderSystem.recordComboAction("clean");
      if (combo.bonusPesos > 0) {
        this.bridge?.emit({
          type: "COMBO_POP",
          count: combo.comboCount,
          bonusPesos: combo.bonusPesos,
        });
      }
      this.emitHudSync();
      return;
    }

    if (!table.occupant) {
      this.seatQueuedCustomerInTable(table);
      return;
    }

    const customer = table.occupant;
    if (customer.phase === "waiting_order" && customer.order) {
      const trayItems = this.alingNena.getTrayItems();
      if (trayItems.length === 0) {
        // Quick "Malapit na po!" reassure tap pauses patience drain for 3s
        this.timerSystem.pauseCustomerPatience(customer, 3);
        return;
      }

      const result = this.orderSystem.attemptServe(
        customer.order,
        trayItems,
        this.shiftElapsedSec
      );

      for (const dishId of result.matchedDishes) {
        this.alingNena.removeDish(dishId);
        this.bridge?.emit({
          type: "DISH_SERVED_HERO",
          dishId,
          perfect: true,
        });
      }

      if (result.comboBonus > 0) {
        this.bridge?.emit({
          type: "COMBO_POP",
          count: this.orderSystem.buildHudSnapshot(
            this.shiftTimeRemainingSec,
            "calm"
          ).comboCount,
          bonusPesos: result.comboBonus + result.sabayServeBonus,
        });
      }

      if (result.orderCompleted) {
        customer.phase = "eating";
        customer.eatRemainingSec = 6.5;
      } else if (result.wrongDish) {
        const archetype = CUSTOMER_ARCHETYPES[customer.archetypeId];
        customer.hearts = Math.max(0, customer.hearts - archetype.wrongDishHeartPenalty);
        customer.patienceSec = Math.max(
          0,
          (customer.hearts / customer.maxHearts) * customer.maxPatienceSec
        );
      }

      this.emitHudSync();
    }
  }

  private spawnQueuedCustomer(): void {
    const unlocked = getUnlockedCustomersForDay(this.currentDay);
    const archetype = unlocked[this.customerSeq % unlocked.length];
    this.customerSeq += 1;

    const customer: CustomerRuntime = {
      id: `cust-${this.customerSeq}`,
      archetypeId: archetype.id,
      phase: "queued",
      tableId: null,
      patienceSec: archetype.maxPatienceSec,
      maxPatienceSec: archetype.maxPatienceSec,
      hearts: archetype.maxHearts,
      maxHearts: archetype.maxHearts,
      patiencePausedSec: 0,
      eatRemainingSec: 0,
      order: null,
    };

    this.queueCustomer = customer;
    this.customers.push(customer);
  }

  private seatQueuedCustomerInFirstOpenTable(): void {
    const openTable = this.tableViews.find(
      (t) => t.unlocked && !t.occupant && !t.needsCleaning
    );
    if (openTable) {
      this.seatQueuedCustomerInTable(openTable);
    }
  }

  private seatQueuedCustomerInTable(table: TableView): void {
    if (!this.queueCustomer || table.occupant || table.needsCleaning) return;
    const customer = this.queueCustomer;
    this.queueCustomer = null;

    // Seating immediately resets the guest's heart meter (3s browse before ordering)
    customer.tableId = table.tableId;
    customer.phase = "browsing";
    customer.patienceSec = customer.maxPatienceSec;
    customer.hearts = customer.maxHearts;
    customer.eatRemainingSec = 3;
    table.occupant = customer;

    const combo = this.orderSystem.recordComboAction("seat");
    if (combo.bonusPesos > 0) {
      this.bridge?.emit({
        type: "COMBO_POP",
        count: combo.comboCount,
        bonusPesos: combo.bonusPesos,
      });
    }
    this.emitHudSync();
  }

  private removeCustomer(id: string): void {
    const idx = this.customers.findIndex((c) => c.id === id);
    if (idx !== -1) this.customers.splice(idx, 1);
  }

  private refreshStationVisuals(): void {
    for (const [stationId, view] of this.stationViews.entries()) {
      const runtime = this.timerSystem.stations.get(stationId);
      if (!runtime) continue;

      const dishName = runtime.activeDishId
        ? MENU_DISHES[runtime.activeDishId].name
        : "";

      if (runtime.state === "idle") {
        view.statusText.setText("Idle — Tap to cook");
        view.progressFill.setDisplaySize(0, 10);
      } else if (runtime.state === "cooking") {
        const pct = Math.min(1, runtime.elapsedSec / runtime.targetCookSec);
        view.statusText.setText(
          runtime.needsBaste ? `BASTE ${dishName}!` : `Cooking ${dishName}...`
        );
        view.progressFill.setDisplaySize(168 * pct, 10);
      } else if (runtime.state === "ready") {
        view.statusText.setText(
          `READY: ${dishName} (${runtime.servingsRemaining}x)`
        );
        view.progressFill.setDisplaySize(168, 10);
      } else if (runtime.state === "overcooked") {
        view.statusText.setText(`OVERCOOKED: ${dishName}`);
        view.progressFill.setDisplaySize(168, 10);
      } else {
        view.statusText.setText("BURNT! Tap to clear");
        view.progressFill.setDisplaySize(168, 10);
      }
    }
  }

  private refreshTableVisuals(): void {
    for (const table of this.tableViews) {
      if (!table.unlocked) continue;

      if (table.needsCleaning) {
        table.labelText.setText(`Table ${table.tableId} — Dirty Plates`);
        table.orderText.setText("Tap to clean table");
        table.patienceFill.setDisplaySize(0, 9);
        continue;
      }

      if (!table.occupant) {
        table.labelText.setText(`Table ${table.tableId} — Open`);
        table.orderText.setText("Tap to seat guest");
        table.patienceFill.setDisplaySize(0, 9);
        continue;
      }

      const c = table.occupant;
      const arch = CUSTOMER_ARCHETYPES[c.archetypeId];
      table.labelText.setText(`T${table.tableId}: ${arch.name} (${"♥".repeat(c.hearts)})`);

      if (c.phase === "browsing") {
        table.orderText.setText("Browsing menu...");
      } else if (c.phase === "eating") {
        table.orderText.setText("Eating happily...");
      } else if (c.order) {
        const wanted = c.order.items
          .filter((i) => !i.delivered)
          .map((i) => MENU_DISHES[i.dishId].name)
          .join(" + ");
        table.orderText.setText(wanted ? `Wants: ${wanted}` : "Served!");
      }

      const pct = Math.max(0, Math.min(1, c.patienceSec / c.maxPatienceSec));
      table.patienceFill.setDisplaySize(168 * pct, 9);
      table.patienceFill.setFillStyle(
        pct > 0.5 ? 0x22c55e : pct > 0.25 ? 0xf59e0b : 0xef4444
      );
    }
  }

  private refreshQueueVisual(): void {
    if (!this.queueCustomer) {
      this.queueBadge.setText("No guest waiting\n(spawning soon...)");
      return;
    }
    const arch = CUSTOMER_ARCHETYPES[this.queueCustomer.archetypeId];
    const hearts = "♥".repeat(this.queueCustomer.hearts);
    this.queueBadge.setText(`${arch.name}\n${hearts}\nTap to seat!`);
  }

  private emitHudSync(): void {
    const rushWave =
      this.shiftTimeRemainingSec < 35
        ? "fiesta"
        : this.shiftTimeRemainingSec < 75
          ? "lunch"
          : "calm";

    this.bridge?.emit({
      type: "HUD_SYNC",
      payload: this.orderSystem.buildHudSnapshot(
        this.shiftTimeRemainingSec,
        rushWave
      ),
    });
  }

  private finishShift(passed: boolean): void {
    this.shiftEnded = true;
    this.bridge?.emit({
      type: "SHIFT_END",
      passed,
      stars: this.orderSystem.evaluateShiftStars(),
      pesos: this.orderSystem.currentPesos,
    });
  }
}
