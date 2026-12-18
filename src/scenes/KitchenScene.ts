import { Bayanihan } from "./Bayanihan";
import Phaser from "phaser";
import { CUSTOMER_ARCHETYPES } from "../data/customers";
import { getDayConfig } from "../data/days";
import { MENU_DISHES, dishShort } from "../data/menu";
import { STATIONS, STATION_LIST } from "../data/stations";
import { AlingNena } from "../entities/AlingNena";
import { CustomerActor } from "../entities/CustomerActor";
import { makeDishGraphic } from "../graphics/art";
import { registerAnimeFoodTextures } from "../graphics/animeFood";
import { registerAnimeCharacterTextures } from "../graphics/animeCharacters";
import { registerAnimeEnvironmentTextures } from "../graphics/animeEnvironment";
import type { SceneHooks } from "../game/hooks";
import { OrderSystem } from "../systems/OrderSystem";
import { cookSpecFor, recipesForStation, type RecipeChoice } from "../systems/recipes";
import { TimerSystem } from "../systems/TimerSystem";
import type { KitchenModifiers } from "../systems/modifiers";
import { resolveModifiers } from "../systems/modifiers";
import { rollArchetype, spawnProfile } from "../systems/waves";
import type {
  CookSlot,
  CustomerArchetypeId,
  CustomerRuntime,
  DishId,
  ShiftLaunch,
  StationId,
  TrayItem,
} from "../types/game";
import { formatClock, formatPeso, hexColor } from "../utils/format";
import {
  COUNTER_POS,
  GAME_HEIGHT,
  GAME_WIDTH,
  NENA_START,
  QUEUE_X,
  QUEUE_Y,
  STATION_H,
  STATION_POS,
  STATION_W,
  TABLE_H,
  TABLE_SLOTS,
  TABLE_W,
  TRASH_POS,
} from "./layout";

const FONT = '"Fredoka", "Trebuchet MS", "Segoe UI", sans-serif';

const GUEST_SHORT: Record<CustomerArchetypeId, string> = {
  estudyante: "Estudyante",
  jeepney_driver: "Driver",
  office_worker: "Office",
  tita_lola: "Tita",
  balikbayan: "Balikbayan",
};

interface SlotBar {
  fill: Phaser.GameObjects.Rectangle;
  caption: Phaser.GameObjects.Text;
}

interface StationView {
  stationId: StationId;
  x: number;
  y: number;
  card: Phaser.GameObjects.Rectangle;
  status: Phaser.GameObjects.Text;
  bars: SlotBar[];
  baste: Phaser.GameObjects.Text;
}

interface TableView {
  tableId: number;
  unlocked: boolean;
  x: number;
  y: number;
  needsCleaning: boolean;
  occupant: CustomerRuntime | null;
  card: Phaser.GameObjects.Rectangle;
  plates: Phaser.GameObjects.Container[];
  stains: Phaser.GameObjects.Image;
  label: Phaser.GameObjects.Text;
  patience: Phaser.GameObjects.Rectangle;
  bubble: Phaser.GameObjects.Container;
  bubbleSig: string;
  reassure: Phaser.GameObjects.Text;
}

interface DragState {
  id: string;
  originX: number;
  originY: number;
  moved: boolean;
}

/**
 * Top-down carinderia: seating, orders, five stations, tray service, and cleaning.
 */
export class KitchenScene extends Phaser.Scene {
  static readonly KEY = "KitchenScene";

  private hooks: SceneHooks | null = null;
  private launch: ShiftLaunch = { playing: false, day: 1, upgrades: [], bankPesos: 0 };
  private mods: KitchenModifiers = resolveModifiers(1, []);
  private orderSystem = new OrderSystem(1);
  private timerSystem = new TimerSystem();
  private alingNena: AlingNena | null = null;
  private customers: CustomerRuntime[] = [];
  private readonly actors = new Map<string, CustomerActor>();
  private readonly stationViews = new Map<StationId, StationView>();
  private tableViews: TableView[] = [];
  private counterSlots: (TrayItem | null)[] = [];
  private counterIcons: Phaser.GameObjects.Container[] = [];
  private counterText: Phaser.GameObjects.Text | null = null;
  private counterSig = "";
  private recipeButtons: Phaser.GameObjects.GameObject[] = [];
  private markers: Phaser.GameObjects.Graphics | null = null;
  private markerLabels: Phaser.GameObjects.Text[] = [];
  private banderitas: Phaser.GameObjects.Graphics | null = null;
  private banderitaPhase = 0;

  private simActive = false;
  private paused = false;
  private shiftEnded = false;
  private currentDay = 1;
  private shiftTimeRemainingSec = 120;
  private shiftElapsed = 0;
  private spawnTimer = 0.4;
  private customerSeq = 0;
  private hudAcc = 0;
  private steamAcc = 0;
  private sizzleAcc = 0;
  private lantern?: Bayanihan;
  private feverOn = false;
  private selectedCustomerId: string | null = null;
  private drag: DragState | null = null;

  constructor() {
    super({ key: KitchenScene.KEY });
  }

  setHooks(hooks: SceneHooks): void {
    this.hooks = hooks;
  }

  setPaused(paused: boolean): void {
    this.paused = paused;
  }

  init(data?: Partial<ShiftLaunch>): void {
    this.launch = {
      playing: Boolean(data?.playing),
      day: data?.day ?? 1,
      upgrades: data?.upgrades ?? [],
      bankPesos: data?.bankPesos ?? 0,
    };
    this.currentDay = this.launch.day;
    this.mods = resolveModifiers(this.launch.day, this.launch.upgrades);
    this.orderSystem = new OrderSystem(this.launch.day);
    this.timerSystem = new TimerSystem();
    this.timerSystem.configure(this.mods);
    this.lantern = undefined;
    this.customers = [];
    this.actors.clear();
    this.stationViews.clear();
    this.tableViews = [];
    this.counterSlots = Array.from({ length: this.mods.counterSlots }, () => null);
    this.counterIcons = [];
    this.counterText = null;
    this.counterSig = "";
    this.recipeButtons = [];
    this.markerLabels = [];
    this.markers = null;
    this.alingNena = null;
    this.simActive = this.launch.playing;
    this.paused = false;
    this.shiftEnded = false;
    this.shiftTimeRemainingSec = getDayConfig(this.launch.day).shiftDurationSec;
    this.shiftElapsed = 0;
    this.spawnTimer = 0.35;
    this.customerSeq = 0;
    this.hudAcc = 0;
    this.steamAcc = 0;
    this.sizzleAcc = 0;
    this.feverOn = false;
    this.selectedCustomerId = null;
    this.drag = null;
  }

  create(): void {
    this.cameras.main.setBackgroundColor("#231815");
    registerAnimeFoodTextures(this);
    registerAnimeCharacterTextures(this);
    registerAnimeEnvironmentTextures(this);
    this.drawFloor();
    if (!this.simActive) return;
    this.createStations();
    this.createCounterAndTrash();
    this.createTables();
    this.lantern = new Bayanihan(this, () => this.shareBayanihan());
    this.createQueueBooth();
    this.alingNena = new AlingNena(this, NENA_START.x, NENA_START.y);
    this.alingNena.setSpeedMultiplier(this.mods.walkSpeedMultiplier);
    this.markers = this.add.graphics().setDepth(140);
    this.markerLabels = [0, 1, 2].map(() =>
      this.add
        .text(0, 0, "", {
          fontFamily: FONT,
          fontSize: "12px",
          fontStyle: "bold",
          color: "#431407",
        })
        .setOrigin(0.5)
        .setDepth(141)
        .setVisible(false)
    );

    this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT - 16, "3 taps queued  ·  2 hands  ·  Basurahan −₱20  ·  5× chain = FEVER!", {
        fontFamily: FONT,
        fontSize: "12px",
        fontStyle: "bold",
        color: "#fff8eb",
        backgroundColor: "#231815cc",
        padding: { x: 12, y: 3 },
      })
      .setOrigin(0.5)
      .setDepth(8);

    this.input.setTopOnly(true);
    this.input.on("pointermove", this.onPointerMove);
    this.input.on("pointerup", this.onPointerUp);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.input.off("pointermove", this.onPointerMove);
      this.input.off("pointerup", this.onPointerUp);
    });

    this.spawnCustomer();
    const dayLength = getDayConfig(this.currentDay).shiftDurationSec;
    this.spawnTimer = spawnProfile(this.currentDay, 0, dayLength).intervalSec;
    this.emitHud();
  }

  update(_time: number, deltaMs: number): void {
    const dt = Math.min(deltaMs / 1000, 0.1);
    this.banderitaPhase += dt * 2.2;
    this.drawBanderitas(this.banderitaPhase);
    if (!this.simActive || this.paused || this.shiftEnded || !this.alingNena || !this.hooks) return;
    const delta = dt;
    this.shiftElapsed += delta;
    this.shiftTimeRemainingSec = Math.max(0, this.shiftTimeRemainingSec - delta);
    this.orderSystem.tickFever(delta);
    this.alingNena.update(delta);
    if (this.alingNena.consumeMelted()) {
      this.hooks.audio.play("burn");
      this.hooks.onToast("Halo-Halo melted on the tray! Dump it (−₱20).");
    }
    this.tickCounterMelt(delta);

    this.timerSystem.update(delta, this.customers, this.orderSystem.isFeverActive, {
      onRiceReady: () => {
        this.hooks?.audio.play("ding");
        this.hooks?.onToast("Garlic rice is ready!");
        this.burst(STATION_POS.rice_cooker.x, STATION_POS.rice_cooker.y, 0xfef3c7, 8);
      },
      onStationReady: (stationId, slot) => {
        const name = slot.activeDishId ? dishShort(slot.activeDishId) : "Food";
        this.hooks?.audio.play("ding");
        this.hooks?.onToast(`${name} is ready to plate`);
        const pos = STATION_POS[stationId];
        this.burst(pos.x, pos.y, 0xfde68a, 8);
      },
      onStationBasteCue: (stationId) => {
        this.hooks?.audio.play("baste");
        this.hooks?.onToast("Ihawan: tap BASTE before it chars!");
        const pos = STATION_POS[stationId];
        this.float(pos.x, pos.y - 88, "BASTE!");
      },
      onBasteMissed: () => {
        this.hooks?.onToast("Missed the baste — BBQ will come out overcooked.");
      },
      onStationBurnt: (stationId) => {
        this.hooks?.audio.play("burn");
        this.hooks?.onToast("Burnt! Scrap it into the Basurahan (−₱20).");
        const pos = STATION_POS[stationId];
        this.float(pos.x, pos.y, "Burnt!", "#fecaca");
      },
      onCustomerOrderReady: (customer) => {
        if (customer.tableId == null || customer.order || this.shiftEnded) return;
        customer.order = this.orderSystem.createOrder(
          customer.tableId,
          customer.archetypeId,
          this.shiftElapsed
        );
        this.hooks?.audio.play("order");
        this.floatAtCustomer(customer, "Ready to order!");
      },
      onCustomerFinishedEating: (customer) => this.payCustomer(customer),
      onCustomerWalkout: (customer) => this.resolveWalkout(customer),
    });

    if (this.shiftEnded) return;

    const fever = this.orderSystem.isFeverActive;
    if (fever !== this.feverOn) {
      this.feverOn = fever;
      this.hooks.onFever(fever);
      if (fever && this.alingNena) {
        this.hooks.audio.play("fever");
        this.hooks.onToast("FEVER! Patience is frozen for 5 seconds.");
        this.burst(this.alingNena.x, this.alingNena.y, 0xfbbf24, 18);
      }
    }

    this.tickSpawn(delta);
    this.tickAtmosphere(delta);
    this.syncActors();
    this.drawMarkers();
    this.refreshStations();
    this.refreshTables();
    this.refreshCounter();

    this.hudAcc += delta;
    if (this.hudAcc >= 0.2) {
      this.hudAcc = 0;
      this.emitHud();
    }

    if (this.shiftTimeRemainingSec <= 0) this.finishShift("time");
  }

  fastForward(ms: number): void {
    let left = ms;
    while (left > 0) {
      const step = Math.min(50, left);
      this.update(0, step);
      left -= step;
    }
  }

  cookDish(stationId: StationId, dishId: DishId): void {
    this.enqueueArrive(stationId, () => this.beginCook(stationId, dishId));
  }

  tapStation(stationId: StationId): void {
    this.onStationTap(stationId);
  }

  tapTable(tableId: number): void {
    const table = this.tableViews.find((entry) => entry.tableId === tableId);
    if (table) this.onTableTap(table);
  }

  tapTrash(): void {
    this.enqueueTrash();
  }

  debugState(): Record<string, unknown> {
    return {
      playing: this.simActive,
      paused: this.paused,
      ended: this.shiftEnded,
      day: this.currentDay,
      time: this.shiftTimeRemainingSec,
      pesos: this.orderSystem.currentPesos,
      strikes: this.orderSystem.strikes,
      stars: this.orderSystem.evaluateShiftStars(),
      fever: this.orderSystem.isFeverActive,
      combo: this.orderSystem.combo,
      queue: this.queuedCustomers().map((customer) => ({
        id: customer.id,
        arch: customer.archetypeId,
        hearts: customer.hearts,
        patience: customer.patienceSec,
      })),
      tables: this.tableViews.map((table) => ({
        id: table.tableId,
        unlocked: table.unlocked,
        dirty: table.needsCleaning,
        x: table.x,
        y: table.y,
        phase: table.occupant?.phase ?? null,
        arch: table.occupant?.archetypeId ?? null,
        hearts: table.occupant?.hearts ?? null,
        order: table.occupant?.order?.items.map((item) => ({
          dish: item.dishId,
          delivered: item.delivered,
        })) ?? null,
      })),
      stations: [...this.timerSystem.stations.entries()].map(([id, station]) => ({
        id,
        rice: station.riceState,
        scoops: station.riceScoops,
        slots: station.slots.map((slot) => ({
          state: slot.state,
          dish: slot.activeDishId,
          elapsed: slot.elapsedSec,
          target: slot.targetCookSec,
          baste: slot.needsBaste,
          servings: slot.servingsRemaining,
        })),
      })),
      tray: this.alingNena?.getTrayItems().map((item) => ({
        dish: item.dishId,
        quality: item.quality,
        hold: item.remainingHoldSec,
      })) ?? [],
      nena: this.alingNena
        ? { x: this.alingNena.x, y: this.alingNena.y, queue: this.alingNena.queueLength() }
        : null,
      counter: this.counterSlots.map((slot) => slot?.dishId ?? null),
      upgrades: this.launch.upgrades,
      tablesOpen: this.mods.tableCount,
    };
  }

  private drawFloor(): void {
    this.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2, "anime_bg_carinderia").setDepth(0);
    this.banderitas = this.add.graphics().setDepth(3);
    this.drawBanderitas(0);
  }

  private drawBanderitas(phase: number): void {
    if (!this.banderitas) return;
    const g = this.banderitas;
    g.clear();
    // Rope arc across top storefront
    g.lineStyle(2.5, 0x231815, 0.9);
    g.beginPath();
    g.moveTo(18, 92);
    for (let x = 18; x <= GAME_WIDTH - 18; x += 40) {
      const sag = Math.sin((x / GAME_WIDTH) * Math.PI) * 5 + Math.sin(phase + x * 0.015) * 2.5;
      g.lineTo(x, 92 + sag);
    }
    g.strokePath();

    // Vibrant fiesta triangular banderitas gently swaying
    const colors = [0xef4444, 0xfacc15, 0x0ea5e9, 0xec4899, 0x22c55e, 0xf97316];
    let idx = 0;
    for (let x = 36; x <= GAME_WIDTH - 48; x += 48) {
      if (Math.abs(x - GAME_WIDTH / 2) < 224) continue;
      const sag = Math.sin((x / GAME_WIDTH) * Math.PI) * 5 + Math.sin(phase + x * 0.015) * 2.5;
      const sway = Math.sin(phase * 1.4 + idx * 0.7) * 3.5;
      const y = 92 + sag;
      g.fillStyle(colors[idx % colors.length], 1);
      g.fillTriangle(x - 14, y, x + 14, y, x + sway, y + 22);
      g.lineStyle(2, 0x231815, 0.95);
      g.strokeTriangle(x - 14, y, x + 14, y, x + sway, y + 22);
      idx += 1;
    }
  }

  private createStations(): void {
    for (const def of STATION_LIST) {
      const pos = STATION_POS[def.id];
      this.add.image(pos.x, pos.y, `anime_station_${def.id}`).setDepth(4);
      const card = this.add
        .rectangle(pos.x, pos.y, STATION_W, STATION_H, 0xfff8eb, 0.001)
        .setStrokeStyle(3.5, 0x231815)
        .setDepth(5);
      this.add
        .text(pos.x, pos.y - 38, def.name, {
          fontFamily: FONT,
          fontSize: "14px",
          fontStyle: "bold",
          color: "#fff8eb",
          stroke: "#231815",
          strokeThickness: 3.5,
        })
        .setOrigin(0.5)
        .setDepth(6);
      this.add
        .text(pos.x + 24, pos.y - 14, this.stationSubtitle(def.id), {
          fontFamily: FONT,
          fontSize: "10px",
          fontStyle: "bold",
          color: "#7c2d12",
        })
        .setOrigin(0.5)
        .setDepth(6);

      const slotCount = def.id === "kawali" ? this.mods.kawaliSlots : def.id === "ihawan" ? this.mods.grillSlots : 1;
      const bars: SlotBar[] = [];
      for (let index = 0; index < slotCount; index += 1) {
        const y = pos.y + (slotCount === 1 ? 34 : 20 + index * 19);
        this.add.rectangle(pos.x + 24, y, 124, 9, 0x231815).setStrokeStyle(1.5, 0xfff8eb).setDepth(6);
        const fill = this.add.rectangle(pos.x - 38, y, 0, 7, def.color).setOrigin(0, 0.5).setDepth(7);
        const caption = this.add
          .text(pos.x + 24, y - 10, "", {
            fontFamily: FONT,
            fontSize: "10px",
            fontStyle: "bold",
            color: "#231815",
          })
          .setOrigin(0.5)
          .setDepth(7);
        bars.push({ fill, caption });
      }

      const status = this.add
        .text(pos.x + 24, pos.y + 4, "Idle", {
          fontFamily: FONT,
          fontSize: "11px",
          fontStyle: "bold",
          color: "#231815",
          align: "center",
        })
        .setOrigin(0.5)
        .setDepth(7);

      const baste = this.add
        .text(pos.x, pos.y - 72, "★ BASTE! ★", {
          fontFamily: FONT,
          fontSize: "14px",
          fontStyle: "bold",
          color: "#fef08a",
          backgroundColor: "#dc2626",
          stroke: "#231815",
          strokeThickness: 3,
          padding: { x: 10, y: 4 },
        })
        .setOrigin(0.5)
        .setDepth(80)
        .setVisible(false);
      baste.on("pointerdown", () => this.doBaste(def.id));

      const hit = this.add
        .rectangle(pos.x, pos.y, STATION_W, STATION_H, 0xffffff, 0.001)
        .setDepth(8)
        .setInteractive({ useHandCursor: true });
      hit.on("pointerdown", () => this.onStationTap(def.id));

      this.stationViews.set(def.id, {
        stationId: def.id,
        x: pos.x,
        y: pos.y,
        card,
        status,
        bars,
        baste,
      });
    }
  }

  private stationSubtitle(id: StationId): string {
    if (id === "rice_cooker" && this.mods.riceScoops === 8) return "Turbo · 8 scoops";
    if (id === "kawali" && this.mods.kawaliSlots === 2) return "Non-stick · 2 burners";
    if (id === "kaldero" && this.mods.kalderoServings === 6) return "Jumbo · 6 servings";
    if (id === "ihawan" && this.mods.grillSlots === 2) return "Double grate";
    if (id === "drink_dessert_bar" && this.mods.haloHaloCookSec === 2) return "Ice shaver ready";
    if (id === "ihawan" && this.currentDay < 4) return "Unlocks Day 4";
    return STATIONS[id].tagalogLabel;
  }

  private createCounterAndTrash(): void {
    this.add.image(COUNTER_POS.x, COUNTER_POS.y, "anime_prop_counter").setDepth(4);
    const counter = this.add
      .rectangle(COUNTER_POS.x, COUNTER_POS.y, 230, 84, 0xffffff, 0.001)
      .setDepth(5)
      .setInteractive({ useHandCursor: true });
    this.add
      .text(COUNTER_POS.x, COUNTER_POS.y - 28, `Turo-Turo Counter · ${this.mods.counterSlots} slots`, {
        fontFamily: FONT,
        fontSize: "12px",
        fontStyle: "bold",
        color: "#231815",
      })
      .setOrigin(0.5)
      .setDepth(6);
    this.counterText = this.add
      .text(COUNTER_POS.x, COUNTER_POS.y + 30, "", {
        fontFamily: FONT,
        fontSize: "10px",
        fontStyle: "bold",
        color: "#7c2d12",
      })
      .setOrigin(0.5)
      .setDepth(6);
    counter.on("pointerdown", () => this.enqueueCounter());

    this.add.image(TRASH_POS.x, TRASH_POS.y, "anime_prop_basurahan").setDepth(4);
    const trash = this.add
      .rectangle(TRASH_POS.x, TRASH_POS.y, 120, 84, 0xffffff, 0.001)
      .setDepth(5)
      .setInteractive({ useHandCursor: true });
    this.add
      .text(TRASH_POS.x, TRASH_POS.y - 27, "Basurahan", {
        fontFamily: FONT,
        fontSize: "13px",
        fontStyle: "bold",
        color: "#fff8eb",
        stroke: "#231815",
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(6);
    this.add
      .text(TRASH_POS.x, TRASH_POS.y + 10, "Dump −₱20", {
        fontFamily: FONT,
        fontSize: "12px",
        fontStyle: "bold",
        color: "#991b1b",
      })
      .setOrigin(0.5)
      .setDepth(6);
    trash.on("pointerdown", () => this.enqueueTrash());
  }

  private createTables(): void {
    TABLE_SLOTS.forEach((pos, index) => {
      const tableId = index + 1;
      const unlocked = tableId <= this.mods.tableCount;
      this.add.image(pos.x, pos.y, unlocked ? "anime_table_open" : "anime_table_locked").setDepth(4);
      const card = this.add
        .rectangle(pos.x, pos.y, TABLE_W, TABLE_H, 0xfff8eb, 0.001)
        .setStrokeStyle(3.5, unlocked ? 0x231815 : 0x57534e)
        .setDepth(5)
        .setInteractive({ useHandCursor: true });
      const stains = this.add
        .image(pos.x, pos.y + 6, "anime_dirty_plate")
        .setDisplaySize(56, 56)
        .setDepth(6)
        .setVisible(false);
      const label = this.add
        .text(pos.x, pos.y - 31, unlocked ? `Table ${tableId}` : "Table locked", {
          fontFamily: FONT,
          fontSize: "12px",
          fontStyle: "bold",
          color: unlocked ? "#231815" : "#d6d3d1",
          backgroundColor: unlocked ? "#fef08aee" : "#292524cc",
          padding: { x: 8, y: 2 },
        })
        .setOrigin(0.5)
        .setDepth(7);
      this.add.rectangle(pos.x, pos.y + 40, 152, 9, 0x231815).setStrokeStyle(1.5, 0xfff8eb).setDepth(7);
      const patience = this.add
        .rectangle(pos.x - 75, pos.y + 40, 0, 7, 0x22c55e)
        .setOrigin(0, 0.5)
        .setDepth(8);
      const bubble = this.add.container(pos.x, pos.y - 118).setDepth(200);
      const reassure = this.add
        .text(pos.x, pos.y - 72, "💬 Malapit na po!", {
          fontFamily: FONT,
          fontSize: "11px",
          fontStyle: "bold",
          color: "#082f49",
          backgroundColor: "#7dd3fc",
          stroke: "#ffffff",
          strokeThickness: 2,
          padding: { x: 8, y: 3 },
        })
        .setOrigin(0.5)
        .setDepth(210)
        .setVisible(false);

      const view: TableView = {
        tableId,
        unlocked,
        x: pos.x,
        y: pos.y,
        needsCleaning: false,
        occupant: null,
        card,
        plates: [],
        stains,
        label,
        patience,
        bubble,
        bubbleSig: "",
        reassure,
      };
      card.on("pointerdown", () => this.onTableTap(view));
      reassure.on("pointerdown", () => {
        if (view.occupant) this.reassure(view.occupant);
      });
      this.tableViews.push(view);
    });
  }

  private createQueueBooth(): void {
    // Queue mat & lane are illustrated directly on anime_bg_carinderia
  }

  private onStationTap(stationId: StationId): void {
    if (!this.canAct()) return;
    this.closeRecipeMenu();
    if (this.timerSystem.needsBaste(stationId)) {
      this.doBaste(stationId);
      return;
    }
    if (stationId === "ihawan" && this.currentDay < 4 && !this.slotReady(stationId)) {
      this.hooks?.onToast("The Ihawan opens on Day 4 — Pork BBQ.");
      return;
    }
    if (stationId === "rice_cooker") {
      this.onRiceTap();
      return;
    }
    const idle = this.timerSystem.hasIdleSlot(stationId);
    const ready = this.slotReady(stationId);
    const recipes = recipesForStation(stationId, this.currentDay, this.mods);
    if (ready && idle) {
      this.openChoiceMenu(stationId, recipes, true);
      return;
    }
    if (ready) {
      this.enqueueArrive(stationId, () => this.pickupStation(stationId));
      return;
    }
    if (!idle) {
      this.hooks?.onToast("That station is still cooking.");
      return;
    }
    if (recipes.length === 0) {
      this.hooks?.onToast("Nothing unlocked for this station yet.");
      return;
    }
    if (recipes.length === 1) {
      this.enqueueArrive(stationId, () => this.beginCook(stationId, recipes[0].dishId));
      return;
    }
    this.openChoiceMenu(stationId, recipes, false);
  }

  private onRiceTap(): void {
    const rice = this.timerSystem.stations.get("rice_cooker");
    if (!rice) return;
    if (rice.riceState === "cooking") {
      this.hooks?.onToast("Rice is steaming…");
      return;
    }
    if (rice.riceScoops > 0) {
      this.hooks?.onToast(`Garlic rice ready · ${rice.riceScoops} scoop${rice.riceScoops === 1 ? "" : "s"}`);
      return;
    }
    this.enqueueArrive("rice_cooker", () => this.beginRice());
  }

  private beginRice(): void {
    if (!this.timerSystem.startRice()) {
      this.hooks?.onToast("Rice cooker isn't empty yet.");
      return;
    }
    const step = this.orderSystem.recordComboAction("cook");
    this.hooks?.audio.play("sizzle");
    const pos = STATION_POS.rice_cooker;
    this.float(pos.x, pos.y - 20, "Rice on!");
    this.noteCombo(step, pos.x, pos.y - 44);
    this.emitHud();
  }

  private beginCook(stationId: StationId, dishId: DishId): void {
    const spec = cookSpecFor(dishId, stationId, this.mods);
    if (!this.timerSystem.startDish(stationId, dishId, spec)) {
      this.hooks?.onToast("No free burner.");
      return;
    }
    const step = this.orderSystem.recordComboAction("cook");
    this.hooks?.audio.play(stationId === "ihawan" || stationId === "kawali" ? "sizzle" : "click");
    const pos = STATION_POS[stationId];
    this.float(pos.x, pos.y - 20, dishShort(dishId));
    this.noteCombo(step, pos.x, pos.y - 44);
    this.emitHud();
  }

  private pickupStation(stationId: StationId): void {
    const preview = this.previewPickup(stationId);
    const pos = STATION_POS[stationId];
    if (!preview?.activeDishId) return;
    if (preview.state === "burnt") {
      this.timerSystem.discardBurnt(stationId);
      this.orderSystem.applyTrashPenalty();
      this.hooks?.audio.play("burn");
      this.float(pos.x, pos.y - 16, "−₱20", "#fecaca");
      this.hooks?.onToast("Burnt food dumped (−₱20).");
      this.emitHud();
      return;
    }
    const dish = MENU_DISHES[preview.activeDishId];
    if (dish.requiresRiceBase && this.timerSystem.riceScoops() <= 0) {
      this.float(pos.x, pos.y - 16, "Need rice!");
      this.hooks?.onToast("Cook garlic rice first, then plate this.");
      return;
    }
    if (!this.alingNena?.hasFreeHand()) {
      this.hooks?.onToast("Both hands are full.");
      return;
    }
    if (dish.requiresRiceBase) this.timerSystem.consumeRiceScoop();
    const got = this.timerSystem.pickup(stationId, preview.activeDishId);
    if (!got || !this.alingNena) return;
    this.alingNena.pickUpDish({
      dishId: got.dishId,
      quality: got.quality,
      remainingHoldSec: got.dishId === "halo_halo" && got.quality !== "burnt" ? 8 : null,
    });
    this.hooks?.audio.play(got.quality === "burnt" ? "burn" : "ding");
    const label = got.quality === "perfect" ? dishShort(got.dishId) : `${dishShort(got.dishId)} (${got.quality})`;
    this.float(pos.x, pos.y - 16, label);
    this.emitHud();
  }

  private doBaste(stationId: StationId): void {
    if (!this.canAct()) return;
    if (!this.timerSystem.baste(stationId)) return;
    this.hooks?.audio.play("baste");
    const pos = STATION_POS[stationId];
    this.float(pos.x, pos.y - 70, "Basted!");
    this.burst(pos.x, pos.y - 10, 0xf97316, 6);
  }

  private onTableTap(table: TableView): void {
    if (!this.canAct()) return;
    this.closeRecipeMenu();
    if (!table.unlocked) {
      this.hooks?.onToast("The 4th table opens with the shop upgrade, or on Day 4.");
      return;
    }
    if (this.selectedCustomerId && !table.occupant && !table.needsCleaning) {
      const id = this.selectedCustomerId;
      this.selectedCustomerId = null;
      this.enqueueSeat(id, table);
      return;
    }
    if (!table.occupant && !table.needsCleaning) {
      const first = this.queuedCustomers()[0];
      if (!first) {
        this.hooks?.onToast("Nobody is waiting at the door.");
        return;
      }
      this.enqueueSeat(first.id, table);
      return;
    }
    this.selectedCustomerId = null;
    this.enqueue({
      kind: "table",
      targetId: table.tableId,
      x: table.x,
      y: Math.min(GAME_HEIGHT - 40, table.y + 62),
      onArrive: () => this.arriveTable(table.tableId),
    });
  }

  private enqueueSeat(customerId: string, table: TableView): void {
    this.enqueue({
      kind: "table",
      targetId: table.tableId,
      x: table.x,
      y: Math.min(GAME_HEIGHT - 40, table.y + 62),
      onArrive: () => this.seatCustomer(customerId, table.tableId),
    });
  }

  private seatCustomer(customerId: string, tableId: number): void {
    const table = this.tableViews.find((entry) => entry.tableId === tableId);
    const customer = this.customers.find((entry) => entry.id === customerId);
    if (!table || !customer || !table.unlocked || table.occupant || table.needsCleaning) return;
    if (customer.phase !== "queued") return;
    customer.tableId = table.tableId;
    customer.phase = "browsing";
    customer.patienceSec = customer.maxPatienceSec;
    customer.hearts = customer.maxHearts;
    customer.eatRemainingSec = 3;
    customer.patiencePausedSec = 0;
    table.occupant = customer;
    if (this.selectedCustomerId === customerId) this.selectedCustomerId = null;
    const step = this.orderSystem.recordComboAction("seat");
    this.hooks?.audio.play("seat");
    this.float(table.x, table.y - 24, "Seated!");
    this.noteCombo(step, table.x, table.y - 46);
    this.emitHud();
  }

  private arriveTable(tableId: number): void {
    const table = this.tableViews.find((entry) => entry.tableId === tableId);
    if (!table?.unlocked) return;
    if (table.needsCleaning) {
      this.cleanTable(table);
      return;
    }
    const customer = table.occupant;
    if (!customer) return;
    if (customer.phase === "browsing") {
      this.float(table.x, table.y - 78, "Still browsing…");
      return;
    }
    if (customer.phase === "eating") {
      this.float(table.x, table.y - 78, "Sarap!");
      return;
    }
    const justTaken = customer.phase === "order_ready";
    if (justTaken) this.takeOrder(customer);
    if (customer.phase === "waiting_food") this.serveTable(table, customer, !justTaken);
  }

  private takeOrder(customer: CustomerRuntime): void {
    if (customer.phase !== "order_ready") return;
    customer.phase = "waiting_food";
    this.hooks?.audio.play("click");
    this.floatAtCustomer(customer, "Noted, po!");
    this.emitHud();
  }

  private serveTable(table: TableView, customer: CustomerRuntime, allowReassure = true): void {
    if (!customer.order || !this.alingNena) return;
    const tray = this.alingNena.getTrayItems();
    const servable = tray.filter((item) => item.quality !== "burnt");
    if (servable.length === 0) {
      if (tray.length > 0) this.hooks?.onToast("That dish is burnt. Dump it (−₱20).");
      else if (allowReassure) this.reassure(customer);
      return;
    }
    const result = this.orderSystem.attemptServe(customer.order, tray, this.shiftElapsed);
    for (const dishId of result.matchedDishes) this.alingNena.removeDish(dishId);

    if (result.matchedDishes.length > 0) {
      const count = customer.order.items.length;
      const spacing = count > 2 ? 44 : 56;
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      for (const [index, id] of result.matchedDishes.entries()) {
        const x = table.x + 10 + (table.plates.length - (count - 1) / 2) * spacing;
        const y = table.y + 7;
        const plate = makeDishGraphic(this, id, count > 2 ? 36 : 45, result.matchedQualities[index]);
        this.add.existing(plate);
        table.plates.push(plate);
        plate.setDepth(9).setPosition(x, y);
        if (!reduced) {
          plate.setPosition(this.alingNena.x, this.alingNena.y - 20).setAngle(-12).setScale(0.55);
          this.tweens.add({
            targets: plate, x, y, angle: 0, scale: 1, delay: index * 90,
            duration: 370, ease: "Back.easeOut"
          });
        }
      }
      this.lantern?.earn(table, result.matchedQualities.filter(q => q === "perfect").length);
      this.hooks?.audio.play("serve");
      this.burst(table.x, table.y, 0xfbbf24, 8);
      this.float(table.x, table.y - 56, result.matchedDishes.map((id) => dishShort(id)).join(" + "));
      if (result.sabayServeBonus > 0) {
        this.float(table.x, table.y - 78, `Sabay +₱${result.sabayServeBonus}`, "#fde68a");
        this.hooks?.onToast("Sabay Serve! +₱25");
      }
      this.noteCombo(
        {
          comboCount: result.comboCount,
          bonusPesos: result.comboBonus,
          feverTriggered: result.feverTriggered,
        },
        table.x,
        table.y - 98
      );
      if (result.matchedQualities.some((quality) => quality === "overcooked")) {
        const penalty = CUSTOMER_ARCHETYPES[customer.archetypeId].wrongDishHeartPenalty;
        this.float(table.x, table.y - 30, "Overcooked…", "#fecaca");
        if (this.applyHeartHit(customer, penalty)) return;
      }
      if (result.orderCompleted && customer.phase !== "walked_out") {
        customer.phase = "eating";
        customer.eatRemainingSec = 6 + Math.random() * 2;
      } else if (!result.orderCompleted && result.matchedDishes.includes("sagot_gulaman")) {
        this.timerSystem.pauseCustomerPatience(customer, 3);
        this.float(table.x, table.y - 30, "Drink paused the clock");
      }
      this.emitHud();
      return;
    }

    if (result.wrongDish) {
      const waste = servable[0];
      this.alingNena.removeDish(waste.dishId);
      this.hooks?.audio.play("burn");
      this.float(table.x, table.y - 36, "Wrong order!", "#fecaca");
      const penalty = CUSTOMER_ARCHETYPES[customer.archetypeId].wrongDishHeartPenalty;
      this.applyHeartHit(customer, penalty);
      this.emitHud();
    }
  }

  private shareBayanihan(): void {
    if (!this.canAct() || !this.lantern) return;
    if (!this.lantern.ready) {
      this.hooks?.onToast("Serve 3 perfect dishes to light the parol.");
      return;
    }
    const guests = this.customers.filter(c =>
      c.phase === "queued" || c.phase === "order_ready" || c.phase === "waiting_food"
    );
    if (!guests.length) {
      this.hooks?.onToast("Save the parol for guests who are waiting.");
      return;
    }
    for (const guest of guests) {
      this.timerSystem.pauseCustomerPatience(guest, guest.patiencePausedSec + 5);
    }
    this.lantern.release(guests.flatMap(c => {
      const actor = this.actors.get(c.id);
      return actor ? [actor.container] : [];
    }));
    this.hooks?.audio.play("serve", 1.4);
    this.hooks?.onToast("Bayanihan! Waiting guests get 5 extra seconds.");
  }

  private reassure(customer: CustomerRuntime): void {
    if (customer.phase !== "waiting_food") return;
    if (customer.reassured) {
      this.hooks?.onToast("You already told this guest malapit na.");
      return;
    }
    customer.reassured = true;
    this.timerSystem.pauseCustomerPatience(customer, 3);
    this.hooks?.audio.play("click", 1.15);
    this.floatAtCustomer(customer, "Malapit na po!");
  }

  private cleanTable(table: TableView): void {
    table.needsCleaning = false;
    const step = this.orderSystem.recordComboAction("clean");
    this.hooks?.audio.play("clean");
    this.burst(table.x, table.y, 0xfff7ed, 8);
    this.float(table.x, table.y - 20, "Clean!");
    this.noteCombo(step, table.x, table.y - 42);
    this.emitHud();
  }

  private clearPlates(table: TableView): void {
    for (const plate of table.plates) {
      this.tweens.killTweensOf(plate);
      plate.destroy();
    }
    table.plates.length = 0;
  }

  private payCustomer(customer: CustomerRuntime): void {
    if (!customer.order) {
      this.removeCustomer(customer.id);
      return;
    }
    const pay = this.orderSystem.collectPayment(
      customer.order,
      customer.hearts,
      customer.maxHearts,
      this.orderSystem.isFeverActive
    );
    const table = this.tableViews.find((entry) => entry.tableId === customer.tableId);
    const x = table?.x ?? 480;
    const y = table?.y ?? 480;
    this.float(x, y - 12, `+₱${pay.basePesos}`, "#fde68a");
    if (pay.tipPesos > 0) {
      const extra = pay.officeBonus > 0 ? " · fast lunch" : "";
      this.float(x, y - 34, `Tip +₱${pay.tipPesos}${extra}`, "#fb7185");
    }
    this.alingNena?.triggerHappy(1.1);
    this.burst(x, y, 0xfbbf24, 10);
    this.hooks?.audio.play("cash");
    if (table) {
      this.clearPlates(table);
      table.occupant = null;
      table.needsCleaning = true;
    }
    this.removeCustomer(customer.id);
    this.emitHud();
  }

  private resolveWalkout(customer: CustomerRuntime): void {
    if (!this.customers.includes(customer)) return;
    customer.phase = "walked_out";
    customer.hearts = 0;
    this.orderSystem.recordWalkoutStrike();
    this.alingNena?.triggerFlustered(1.5);
    this.hooks?.audio.play("walkout");
    const table = this.tableViews.find((entry) => entry.occupant?.id === customer.id);
    const actor = this.actors.get(customer.id);
    this.float(actor?.container.x ?? table?.x ?? QUEUE_X, (actor?.container.y ?? table?.y ?? 420) - 20, "Walk-out!", "#fecaca");
    if (table) {
      this.clearPlates(table);
      table.occupant = null;
      table.needsCleaning = false;
    }
    if (this.selectedCustomerId === customer.id) this.selectedCustomerId = null;
    if (this.drag?.id === customer.id) this.drag = null;
    this.removeCustomer(customer.id);
    this.cameras.main.shake(140, 0.0035);
    this.hooks?.onToast(`Walk-out. Strike ${this.orderSystem.strikes}/3.`);
    if (this.orderSystem.isFailedByStrikes) this.finishShift("strikes");
    else this.emitHud();
  }

  private applyHeartHit(customer: CustomerRuntime, amount: number): boolean {
    customer.hearts = Math.max(0, customer.hearts - amount);
    customer.patienceSec = (customer.hearts / Math.max(1, customer.maxHearts)) * customer.maxPatienceSec;
    if (customer.hearts <= 0) {
      this.resolveWalkout(customer);
      return true;
    }
    return false;
  }

  private enqueueCounter(): void {
    if (!this.canAct()) return;
    this.closeRecipeMenu();
    this.enqueue({
      kind: "fixture",
      targetId: "serving_counter",
      x: COUNTER_POS.x,
      y: COUNTER_POS.y + 58,
      onArrive: () => this.useCounter(),
    });
  }

  private useCounter(): void {
    if (!this.alingNena) return;
    const empty = this.counterSlots.findIndex((slot) => slot === null);
    const held = this.alingNena.getTrayItems();
    if (held.length > 0 && empty !== -1) {
      const item = this.alingNena.takeOne();
      if (item) this.counterSlots[empty] = item;
      this.hooks?.audio.play("click");
      this.refreshCounter(true);
      return;
    }
    const filled = this.counterSlots.findIndex((slot) => slot !== null);
    if (filled !== -1 && this.alingNena.hasFreeHand()) {
      const item = this.counterSlots[filled];
      if (item && this.alingNena.pickUpDish(item)) this.counterSlots[filled] = null;
      this.hooks?.audio.play("click");
      this.refreshCounter(true);
      return;
    }
    this.hooks?.onToast(held.length > 0 ? "The counter is full." : "The counter is empty.");
  }

  private enqueueTrash(): void {
    if (!this.canAct()) return;
    this.closeRecipeMenu();
    this.enqueue({
      kind: "fixture",
      targetId: "basurahan",
      x: TRASH_POS.x - 20,
      y: TRASH_POS.y + 58,
      onArrive: () => this.dumpHand(),
    });
  }

  private dumpHand(): void {
    const item = this.alingNena?.discardOneItem();
    if (!item) {
      this.hooks?.onToast("Your hands are empty.");
      return;
    }
    this.orderSystem.applyTrashPenalty();
    this.hooks?.audio.play("trash");
    this.float(TRASH_POS.x, TRASH_POS.y - 24, "−₱20", "#fecaca");
    this.hooks?.onToast(`Dumped ${dishShort(item.dishId)} (−₱20).`);
    this.emitHud();
  }

  private spawnCustomer(): void {
    const dayLength = getDayConfig(this.currentDay).shiftDurationSec;
    const profile = spawnProfile(this.currentDay, this.shiftElapsed, dayLength);
    let archetypeId = rollArchetype(profile.weights);
    if (this.currentDay === 1 && this.customerSeq === 0) archetypeId = "estudyante";
    const arch = CUSTOMER_ARCHETYPES[archetypeId];
    const patience = arch.maxPatienceSec * this.mods.patienceMultiplier;
    this.customerSeq += 1;
    this.customers.push({
      id: `guest-${this.currentDay}-${this.customerSeq}`,
      archetypeId,
      phase: "queued",
      tableId: null,
      patienceSec: patience,
      maxPatienceSec: patience,
      hearts: arch.maxHearts,
      maxHearts: arch.maxHearts,
      patiencePausedSec: 0,
      eatRemainingSec: 0,
      reassured: false,
      order: null,
    });
  }

  private tickSpawn(delta: number): void {
    const dayLength = getDayConfig(this.currentDay).shiftDurationSec;
    const profile = spawnProfile(this.currentDay, this.shiftElapsed, dayLength);
    if (this.queuedCustomers().length >= profile.queueCap || this.shiftTimeRemainingSec < 8) return;
    this.spawnTimer -= delta;
    if (this.spawnTimer > 0) return;
    this.spawnCustomer();
    this.spawnTimer = profile.intervalSec * (0.88 + Math.random() * 0.28);
  }

  private tickAtmosphere(delta: number): void {
    this.steamAcc += delta;
    this.sizzleAcc -= delta;
    let frying = false;
    for (const [id, station] of this.timerSystem.stations) {
      if (station.riceState === "cooking" && this.steamAcc > 0.45) {
        this.steam(STATION_POS.rice_cooker.x, STATION_POS.rice_cooker.y - 20, 0xfff7ed);
      }
      for (const slot of station.slots) {
        if (slot.state !== "cooking") continue;
        if (this.steamAcc > 0.45) this.steam(STATION_POS[id].x, STATION_POS[id].y - 10, 0xe7e5e4);
        if (id === "kawali" || id === "ihawan") frying = true;
      }
    }
    if (this.steamAcc > 0.45) this.steamAcc = 0;
    if (frying && this.sizzleAcc <= 0) {
      this.hooks?.audio.play("sizzle");
      this.sizzleAcc = 1.6;
    }
  }

  private tickCounterMelt(delta: number): void {
    for (const slot of this.counterSlots) {
      if (!slot || slot.remainingHoldSec === null || slot.quality === "burnt") continue;
      slot.remainingHoldSec = Math.max(0, slot.remainingHoldSec - delta);
      if (slot.remainingHoldSec === 0) {
        slot.quality = "burnt";
        this.hooks?.audio.play("burn");
        this.hooks?.onToast("Halo-Halo melted on the counter. Dump it (−₱20).");
      }
    }
  }

  private syncActors(): void {
    const alive = new Set(this.customers.map((customer) => customer.id));
    for (const [id, actor] of this.actors) {
      if (alive.has(id)) continue;
      actor.destroy();
      this.actors.delete(id);
    }
    const queue = this.queuedCustomers();
    for (const customer of this.customers) {
      let actor = this.actors.get(customer.id);
      if (!actor) {
        actor = new CustomerActor(this, customer.archetypeId);
        this.actors.set(customer.id, actor);
        actor.container.on("pointerdown", (pointer: Phaser.Input.Pointer) => {
          this.onCustomerDown(customer.id, pointer);
        });
      }
      const selected = this.selectedCustomerId === customer.id || this.drag?.id === customer.id;
      actor.sync(customer, selected);
      if (this.drag?.id === customer.id && this.drag.moved) continue;
      if (customer.phase === "queued") {
        const index = Math.max(0, queue.findIndex((entry) => entry.id === customer.id));
        actor.setPosition(QUEUE_X, QUEUE_Y[index] ?? QUEUE_Y[QUEUE_Y.length - 1]);
      } else if (customer.tableId) {
        const table = this.tableViews.find((entry) => entry.tableId === customer.tableId);
        if (table) actor.setPosition(table.x - 88, table.y + 6);
      }
    }
  }

  private refreshStations(): void {
    const needed = new Set(this.neededDishes());
    for (const [id, view] of this.stationViews) {
      const station = this.timerSystem.stations.get(id);
      if (!station) continue;
      const urgent = station.slots.some((slot) => slot.needsBaste);
      view.baste.setVisible(urgent);
      if (urgent) {
        if (!view.baste.input?.enabled) view.baste.setInteractive({ useHandCursor: true });
        view.baste.setScale(1 + Math.sin(this.shiftElapsed * 12) * 0.06);
      } else if (view.baste.input?.enabled) {
        view.baste.disableInteractive();
      }

      if (id === "rice_cooker") {
        if (station.riceState === "cooking") {
          const pct = Math.min(1, station.riceElapsed / Math.max(0.1, station.riceTarget));
          view.status.setText("Steaming garlic rice…");
          view.bars[0]?.fill.setDisplaySize(124 * pct, 7);
          view.bars[0]?.caption.setText(`${Math.ceil(station.riceTarget - station.riceElapsed)}s`);
          view.card.setFillStyle(0xf59e0b, 0.14);
        } else if (station.riceScoops > 0) {
          view.status.setText(`Rice ready · ${station.riceScoops} scoops`);
          view.bars[0]?.fill.setDisplaySize(124, 7);
          view.bars[0]?.caption.setText("stays warm");
          view.card.setFillStyle(0x22c55e, 0.16);
        } else {
          view.status.setText("Idle — tap to cook");
          view.bars[0]?.fill.setDisplaySize(0, 7);
          view.bars[0]?.caption.setText("");
          view.card.setFillStyle(0xfff8eb, 0.001);
        }
      }

      station.slots.forEach((slot, index) => {
        const bar = view.bars[index];
        if (!bar || id === "rice_cooker") return;
        const caption = slot.activeDishId ? dishShort(slot.activeDishId) : "";
        if (slot.state === "cooking") {
          const pct = Math.min(1, slot.elapsedSec / Math.max(0.1, slot.targetCookSec));
          bar.fill.setDisplaySize(124 * pct, 7);
          bar.caption.setText(slot.needsBaste ? "BASTE!" : caption);
          view.card.setFillStyle(0xf97316, 0.14);
        } else if (slot.state === "ready" || slot.state === "overcooked") {
          bar.fill.setDisplaySize(124, 7);
          const left = slot.burnAtSec === null ? "" : `${Math.max(0, Math.ceil(slot.burnAtSec - slot.elapsedSec))}s`;
          bar.caption.setText(slot.state === "overcooked" ? `${caption} soft` : `${caption} ${left}`.trim());
          view.card.setFillStyle(slot.state === "overcooked" ? 0xea580c : 0x22c55e, 0.18);
        } else if (slot.state === "burnt") {
          bar.fill.setDisplaySize(124, 7);
          bar.caption.setText("BURNT!");
          view.card.setFillStyle(0xdc2626, 0.28);
        } else {
          bar.fill.setDisplaySize(0, 7);
          bar.caption.setText("");
        }
      });

      if (id !== "rice_cooker") {
        const summary = this.slotSummary(station.slots);
        view.status.setText(
          id === "ihawan" && this.currentDay < 4 && station.slots.every((slot) => slot.state === "idle")
            ? "Locked until Day 4"
            : summary
        );
        if (station.slots.every((slot) => slot.state === "idle")) view.card.setFillStyle(0xfff8eb, 0.001);
      }

      const hot =
        STATIONS[id].dishIds.some((dishId) => needed.has(dishId)) &&
        (station.slots.some((slot) => slot.state === "idle" || slot.state === "ready") || station.riceScoops > 0);
      view.card.setStrokeStyle(hot || urgent ? 4.5 : 3, urgent ? 0xef4444 : hot ? 0xfacc15 : 0x231815);
    }
  }

  private slotSummary(slots: CookSlot[]): string {
    const active = slots.filter((slot) => slot.state !== "idle");
    if (active.length === 0) return "Idle — tap to cook";
    return active
      .map((slot) => {
        const name = slot.activeDishId ? dishShort(slot.activeDishId) : "Food";
        if (slot.state === "cooking") return slot.needsBaste ? `${name} BASTE` : `${name}…`;
        if (slot.state === "ready") return `${name} ×${slot.servingsRemaining}`;
        if (slot.state === "overcooked") return `${name} soft`;
        return `${name} burnt`;
      })
      .join("  ");
  }

  private refreshTables(): void {
    const selecting = this.selectedCustomerId !== null;
    for (const table of this.tableViews) {
      const customer = table.occupant;
      if (!table.unlocked) {
        table.label.setText("4th table · ₱250");
        table.reassure.setVisible(false);
        table.reassure.disableInteractive();
        continue;
      }
      if (table.needsCleaning) {
        table.card.setFillStyle(0x231815, 0.25);
        table.card.setStrokeStyle(3.5, 0xef4444);
        table.label.setText(`Table ${table.tableId} · Bus dishes`);
        table.patience.setDisplaySize(0, 7);
        table.stains.setVisible(true);
      } else if (!customer) {
        table.card.setFillStyle(selecting ? 0x22c55e : 0xfff8eb, selecting ? 0.18 : 0.001);
        table.label.setText(selecting ? `Table ${table.tableId} · Seat here!` : `Table ${table.tableId} · Open`);
        table.patience.setDisplaySize(0, 7);
        table.stains.setVisible(false);
        table.card.setStrokeStyle(selecting ? 4.5 : 3, selecting ? 0x22c55e : 0x231815);
      } else {
        table.stains.setVisible(false);
        table.card.setFillStyle(0xfacc15, 0.08);
        table.card.setStrokeStyle(3.5, 0xf59e0b);
        table.label.setText(`T${table.tableId} ${GUEST_SHORT[customer.archetypeId]}  ${"♥".repeat(customer.hearts)}`);
        const pct = customer.maxPatienceSec <= 0 ? 0 : customer.patienceSec / customer.maxPatienceSec;
        table.patience.setDisplaySize(150 * Math.max(0, Math.min(1, pct)), 7);
        const paused = customer.patiencePausedSec > 0 || this.feverOn;
        table.patience.setFillStyle(paused ? 0x38bdf8 : pct > 0.5 ? 0x22c55e : pct > 0.25 ? 0xf59e0b : 0xef4444);
      }
      const showReassure = Boolean(customer && customer.phase === "waiting_food" && !customer.reassured);
      table.reassure.setVisible(showReassure);
      if (showReassure) table.reassure.setInteractive({ useHandCursor: true });
      else table.reassure.disableInteractive();
      this.refreshBubble(table);
    }
  }

  private refreshBubble(table: TableView): void {
    const customer = table.occupant;
    let sig = table.needsCleaning ? "dirty" : "empty";
    if (customer && !table.needsCleaning) {
      const items = customer.order?.items.map((item) => `${item.dishId}:${item.delivered ? 1 : 0}`).join(",") ?? "";
      sig = `${customer.phase}|${items}`;
    }
    if (sig === table.bubbleSig) return;
    table.bubbleSig = sig;
    table.bubble.removeAll(true);
    if (!customer || table.needsCleaning || customer.phase === "queued" || customer.phase === "paying") return;

    if (customer.phase === "browsing" || customer.phase === "eating") {
      const note = this.add
        .text(0, 0, customer.phase === "browsing" ? "Browsing…" : "★ Sarap! ★", {
          fontFamily: FONT,
          fontSize: "13px",
          fontStyle: "bold",
          color: "#231815",
          backgroundColor: customer.phase === "eating" ? "#fef08a" : "#fff8eb",
          padding: { x: 10, y: 5 },
        })
        .setOrigin(0.5);
      table.bubble.add(note);
      return;
    }
    if (!customer.order) return;
    const items = customer.order.items;
    const width = Math.max(114, items.length * 86);
    const bg = new Phaser.GameObjects.Graphics(this);
    // Cel drop shadow
    bg.fillStyle(0x231815, 0.28);
    bg.fillRoundedRect(-width / 2 + 3, -49, width, 70, 14);
    // Cream anime speech bubble
    bg.fillStyle(0xfffaf0, 0.99);
    bg.fillRoundedRect(-width / 2, -52, width, 70, 14);
    bg.fillTriangle(-9, 17, 9, 17, 0, 29);
    bg.lineStyle(3, 0x231815, 1);
    bg.strokeRoundedRect(-width / 2, -52, width, 70, 14);
    table.bubble.add(bg);
    items.forEach((item, index) => {
      const x = -width / 2 + 43 + index * 86;
      const icon = makeDishGraphic(this, item.dishId, 34, "perfect");
      icon.setPosition(x, -26);
      icon.setAlpha(item.delivered ? 0.3 : 1);
      const label = this.add
        .text(x, 6, dishShort(item.dishId), {
          fontFamily: FONT,
          fontSize: "10px",
          fontStyle: "bold",
          color: item.delivered ? "#a8a29e" : "#231815",
        })
        .setOrigin(0.5);
      table.bubble.add(icon);
      table.bubble.add(label);
    });
  }

  private refreshCounter(force = false): void {
    const sig = this.counterSlots
      .map((slot) => (slot ? `${slot.dishId}:${slot.quality}:${Math.ceil(slot.remainingHoldSec ?? -1)}` : "_"))
      .join("|");
    if (!force && sig === this.counterSig) return;
    this.counterSig = sig;
    for (const icon of this.counterIcons) icon.destroy();
    this.counterIcons = [];
    const labels: string[] = [];
    this.counterSlots.forEach((slot, index) => {
      if (!slot) {
        labels.push("·");
        return;
      }
      const span = this.counterSlots.length;
      const x = COUNTER_POS.x + (index - (span - 1) / 2) * 58;
      const icon = makeDishGraphic(this, slot.dishId, 26, slot.quality);
      icon.setPosition(x, COUNTER_POS.y + 6);
      icon.setDepth(12);
      this.add.existing(icon);
      this.counterIcons.push(icon);
      labels.push(slot.quality === "burnt" ? "burnt" : dishShort(slot.dishId));
    });
    this.counterText?.setText(labels.map((label) => `[${label}]`).join("  "));
  }

  private drawMarkers(): void {
    if (!this.markers || !this.alingNena) return;
    this.markers.clear();
    const points = this.alingNena.getQueuePoints();
    if (points.length > 0) {
      this.markers.lineStyle(2, 0xfde68a, 0.8);
      this.markers.beginPath();
      this.markers.moveTo(this.alingNena.x, this.alingNena.y);
      for (const point of points) this.markers.lineTo(point.x, point.y);
      this.markers.strokePath();
    }
    this.markerLabels.forEach((label, index) => {
      const point = points[index];
      if (!point) {
        label.setVisible(false);
        return;
      }
      this.markers?.fillStyle(index === 0 ? 0xf97316 : 0xfde68a, 1);
      this.markers?.fillCircle(point.x, point.y, 11);
      this.markers?.lineStyle(2, 0x7c2d12, 1);
      this.markers?.strokeCircle(point.x, point.y, 11);
      label.setPosition(point.x, point.y);
      label.setText(String(index + 1));
      label.setVisible(true);
    });
  }

  private finishShift(kind: "time" | "strikes"): void {
    if (this.shiftEnded) return;
    this.shiftEnded = true;
    this.closeRecipeMenu();
    this.alingNena?.clearQueue();
    for (const customer of [...this.customers]) {
      if (customer.phase === "eating" && customer.order) {
        this.orderSystem.collectPayment(
          customer.order,
          customer.hearts,
          customer.maxHearts,
          this.orderSystem.isFeverActive
        );
      }
    }
    const stars = kind === "strikes" ? 0 : this.orderSystem.evaluateShiftStars();
    const passed = kind !== "strikes" && stars >= 1;
    const cfg = getDayConfig(this.currentDay);
    const stats = this.orderSystem.stats();
    this.emitHud();
    this.hooks?.onShiftEnd({
      day: this.currentDay,
      theme: cfg.theme,
      passed,
      reason: passed ? "cleared" : kind === "strikes" ? "strikes" : "quota",
      stars,
      pesos: this.orderSystem.currentPesos,
      quota: cfg.quotaStars,
      tips: stats.tips,
      comboBonus: stats.comboBonus,
      sabayCount: stats.sabayCount,
      maxCombo: stats.maxCombo,
      walkouts: stats.walkouts,
      dishesServed: stats.dishesServed,
      trashCount: stats.trashCount,
    });
  }

  private emitHud(): void {
    if (!this.hooks) return;
    const cfg = getDayConfig(this.currentDay);
    const profile = spawnProfile(this.currentDay, this.shiftElapsed, cfg.shiftDurationSec);
    const orders = this.tableViews.flatMap((table) => {
      const customer = table.occupant;
      if (!customer) return [];
      if (customer.phase === "browsing") return [{ tableId: table.tableId, label: "Browsing…", urgent: false }];
      if (customer.phase === "eating") return [{ tableId: table.tableId, label: "Eating", urgent: false }];
      if (customer.phase !== "order_ready" && customer.phase !== "waiting_food") return [];
      const label =
        customer.order?.items.map((item) => `${item.delivered ? "✓ " : ""}${dishShort(item.dishId)}`).join(" + ") ??
        "…";
      return [{ tableId: table.tableId, label, urgent: customer.hearts <= 1 }];
    });
    const tray =
      this.alingNena?.getTrayItems().map((item) => ({
        name: item.quality === "burnt" ? `Burnt ${dishShort(item.dishId)}` : dishShort(item.dishId),
        color: hexColor(MENU_DISHES[item.dishId].accentColor),
        spoiled: item.quality === "burnt",
        warn: item.remainingHoldSec !== null && item.remainingHoldSec < 4,
      })) ?? [];
    this.hooks.onHud(
      this.orderSystem.buildHudSnapshot(this.shiftTimeRemainingSec, profile.rush, {
        theme: cfg.theme,
        bankPesos: this.hooks.getBank(),
        hint: this.hintLine(),
        orders,
        tray,
        queueCount: this.queuedCustomers().length,
        statusLine: `Day ${this.currentDay}, ${formatClock(this.shiftTimeRemainingSec)} left, ${formatPeso(this.orderSystem.currentPesos)}, strikes ${this.orderSystem.strikes}, queue ${this.queuedCustomers().length}`,
      })
    );
  }

  private hintLine(): string {
    if (this.orderSystem.isFeverActive) return "Fever! Patience is frozen — plate and serve everything you can.";
    const queued = this.queuedCustomers();
    const open = this.tableViews.some((table) => table.unlocked && !table.occupant && !table.needsCleaning);
    if (this.currentDay === 1) {
      if (queued.length > 0 && open && !this.tableViews.some((table) => table.occupant)) {
        return "Tap an open table to seat the guest, or tap the guest and then a table.";
      }
      if (this.tableViews.some((table) => table.occupant?.phase === "order_ready")) {
        return "Tap the table so Aling Nena takes the order.";
      }
      const rice = this.timerSystem.stations.get("rice_cooker");
      const wantsRice = this.neededDishes().some((id) => MENU_DISHES[id].requiresRiceBase);
      if (wantsRice && rice && rice.riceScoops === 0 && rice.riceState !== "cooking") {
        return "Start the rice cooker. Tapsilog and Adobo need garlic rice.";
      }
      if (this.tableViews.some((table) => table.needsCleaning)) return "Tap a dirty table to bus the plates.";
      if ((this.alingNena?.getTrayItems().length ?? 0) > 0) return "Tap the table to serve the dish in your hands.";
    }
    if (queued.length > 0 && open) return "Seat guests: tap a table, tap a guest twice, or drag them.";
    if (this.tableViews.some((table) => table.needsCleaning)) return "Bus dirty tables before the queue loses patience.";
    return "Chain seats, cooks, serves, or cleans. A 5x chain starts Fever.";
  }

  private neededDishes(): DishId[] {
    const ids: DishId[] = [];
    for (const table of this.tableViews) {
      const customer = table.occupant;
      if (!customer?.order) continue;
      if (customer.phase !== "waiting_food" && customer.phase !== "order_ready") continue;
      for (const item of customer.order.items) {
        if (!item.delivered) ids.push(item.dishId);
      }
    }
    return ids;
  }

  private previewPickup(stationId: StationId): CookSlot | undefined {
    const station = this.timerSystem.stations.get(stationId);
    if (!station) return undefined;
    const ready = station.slots.filter(
      (slot) =>
        slot.activeDishId && (slot.state === "ready" || slot.state === "overcooked" || slot.state === "burnt")
    );
    const servable = ready.filter((slot) => slot.state !== "burnt");
    const pool = servable.length > 0 ? servable : ready;
    const needed = this.neededDishes();
    return (
      pool.find((slot) => slot.activeDishId && needed.includes(slot.activeDishId) && slot.state !== "burnt") ||
      pool.find((slot) => slot.state === "ready") ||
      pool.find((slot) => slot.state === "overcooked") ||
      pool[0]
    );
  }

  private slotReady(stationId: StationId): boolean {
    return Boolean(this.previewPickup(stationId));
  }

  private queuedCustomers(): CustomerRuntime[] {
    return this.customers.filter((customer) => customer.phase === "queued");
  }

  private enqueueArrive(stationId: StationId, onArrive: () => void): void {
    const pos = STATION_POS[stationId];
    this.enqueue({
      kind: "station",
      targetId: stationId,
      x: pos.x,
      y: pos.y + 86,
      onArrive,
    });
  }

  private enqueue(action: Parameters<AlingNena["enqueueAction"]>[0]): boolean {
    if (!this.alingNena) return false;
    const ok = this.alingNena.enqueueAction(action);
    if (!ok) this.hooks?.onToast("Only 3 actions fit in the queue.");
    else this.hooks?.audio.play("click");
    return ok;
  }

  private openChoiceMenu(stationId: StationId, recipes: RecipeChoice[], includePickup: boolean): void {
    this.closeRecipeMenu();
    const pos = STATION_POS[stationId];
    const dir = pos.x > 900 ? -1 : 1;
    const x = pos.x + dir * 130;
    const options: { label: string; run: () => void }[] = [];
    if (includePickup) {
      options.push({
        label: "Pick up",
        run: () => this.enqueueArrive(stationId, () => this.pickupStation(stationId)),
      });
    }
    for (const recipe of recipes) {
      options.push({
        label: recipe.label,
        run: () => this.enqueueArrive(stationId, () => this.beginCook(stationId, recipe.dishId)),
      });
    }
    options.push({ label: "Cancel", run: () => undefined });
    options.forEach((option, index) => {
      const y = pos.y - 36 + index * 34;
      const bg = this.add
        .rectangle(x, y, 182, 32, 0xfff8eb, 0.98)
        .setStrokeStyle(3, 0x231815)
        .setDepth(300)
        .setInteractive({ useHandCursor: true });
      const text = this.add
        .text(x, y, option.label, {
          fontFamily: FONT,
          fontSize: "13px",
          fontStyle: "bold",
          color: "#231815",
        })
        .setOrigin(0.5)
        .setDepth(301);
      bg.on("pointerdown", () => {
        option.run();
        this.time.delayedCall(0, () => this.closeRecipeMenu());
      });
      this.recipeButtons.push(bg, text);
    });
  }

  private closeRecipeMenu(): void {
    for (const button of this.recipeButtons) button.destroy();
    this.recipeButtons = [];
  }

  private onCustomerDown(id: string, pointer: Phaser.Input.Pointer): void {
    if (!this.canAct()) return;
    const customer = this.customers.find((entry) => entry.id === id);
    if (!customer || customer.phase !== "queued") return;
    this.closeRecipeMenu();
    this.drag = { id, originX: pointer.worldX, originY: pointer.worldY, moved: false };
  }

  private readonly onPointerMove = (pointer: Phaser.Input.Pointer): void => {
    if (!this.drag) return;
    const dx = pointer.worldX - this.drag.originX;
    const dy = pointer.worldY - this.drag.originY;
    if (!this.drag.moved && Math.hypot(dx, dy) > 14) this.drag.moved = true;
    if (!this.drag.moved) return;
    this.actors.get(this.drag.id)?.setPosition(pointer.worldX, pointer.worldY);
  };

  private readonly onPointerUp = (pointer: Phaser.Input.Pointer): void => {
    if (!this.drag) return;
    const drag = this.drag;
    this.drag = null;
    if (!this.canAct()) return;
    if (drag.moved) {
      const table = this.tableAt(pointer.worldX, pointer.worldY);
      if (table?.unlocked && !table.occupant && !table.needsCleaning) this.enqueueSeat(drag.id, table);
      return;
    }
    if (this.selectedCustomerId === drag.id) {
      const open = this.tableViews.find((table) => table.unlocked && !table.occupant && !table.needsCleaning);
      this.selectedCustomerId = null;
      if (!open) this.hooks?.onToast("No clean table is open.");
      else this.enqueueSeat(drag.id, open);
      return;
    }
    this.selectedCustomerId = drag.id;
    this.hooks?.onToast("Tap a glowing table, or tap the guest again to auto-seat.");
  };

  private tableAt(x: number, y: number): TableView | undefined {
    return this.tableViews.find(
      (table) => Math.abs(table.x - x) <= TABLE_W / 2 && Math.abs(table.y - y) <= TABLE_H / 2
    );
  }

  private noteCombo(
    step: { comboCount: number; bonusPesos: number; feverTriggered: boolean },
    x: number,
    y: number
  ): void {
    if (step.bonusPesos <= 0) return;
    this.float(x, y, `${step.comboCount}× +₱${step.bonusPesos}`, "#fde68a");
    this.hooks?.audio.play("combo", 0.8 + Math.min(5, step.comboCount) * 0.08);
  }

  private floatAtCustomer(customer: CustomerRuntime, message: string): void {
    const actor = this.actors.get(customer.id);
    const table = this.tableViews.find((entry) => entry.tableId === customer.tableId);
    this.float(actor?.container.x ?? table?.x ?? QUEUE_X, (actor?.container.y ?? table?.y ?? 400) - 36, message);
  }

  private float(x: number, y: number, message: string, color = "#fff7ed"): void {
    const text = this.add
      .text(x, y, message, {
        fontFamily: FONT,
        fontSize: "15px",
        fontStyle: "bold",
        color,
        stroke: "#1c1917",
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(260);
    this.tweens.add({
      targets: text,
      y: y - 36,
      alpha: 0,
      duration: 900,
      ease: "Quad.easeOut",
      onComplete: () => text.destroy(),
    });
  }

  private burst(x: number, y: number, color: number, count: number): void {
    for (let i = 0; i < count; i += 1) {
      const dot = this.add.circle(x, y, 2 + Math.random() * 2.5, color, 0.9).setDepth(250);
      const angle = Math.random() * Math.PI * 2;
      const dist = 16 + Math.random() * 36;
      this.tweens.add({
        targets: dot,
        x: x + Math.cos(angle) * dist,
        y: y + Math.sin(angle) * dist - 12,
        alpha: 0,
        duration: 480 + Math.random() * 280,
        onComplete: () => dot.destroy(),
      });
    }
  }

  private steam(x: number, y: number, color: number): void {
    const puff = this.add.circle(x + (Math.random() * 18 - 9), y, 4, color, 0.35).setDepth(70);
    this.tweens.add({
      targets: puff,
      y: y - 26,
      alpha: 0,
      scale: 1.8,
      duration: 700,
      onComplete: () => puff.destroy(),
    });
  }

  private removeCustomer(id: string): void {
    const index = this.customers.findIndex((customer) => customer.id === id);
    if (index >= 0) this.customers.splice(index, 1);
    const actor = this.actors.get(id);
    if (actor) {
      actor.destroy();
      this.actors.delete(id);
    }
  }

  private canAct(): boolean {
    return Boolean(this.simActive && !this.paused && !this.shiftEnded && this.hooks);
  }
}
