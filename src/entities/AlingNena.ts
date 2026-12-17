import Phaser from "phaser";
import { MENU_DISHES } from "../data/menu";
import type { AuxiliaryFixtureId, DishId, StationId, TrayItem } from "../types/game";

export type QueuedTargetKind = "station" | "table" | "queue" | "fixture";

export interface QueuedAction {
  kind: QueuedTargetKind;
  targetId: StationId | AuxiliaryFixtureId | number | "customer_queue";
  x: number;
  y: number;
  onArrive: () => void;
}

export const MAX_ACTION_QUEUE = 3;
export const MAX_TRAY_SLOTS = 2;

/**
 * Playable character: Aling Nena.
 * Manages her 2-hand tray, tap-to-move 3-action queue, and procedural Phaser 4 sprite.
 */
export class AlingNena {
  readonly container: Phaser.GameObjects.Container;
  private readonly leftHandBadge: Phaser.GameObjects.Arc;
  private readonly rightHandBadge: Phaser.GameObjects.Arc;
  private readonly queueLabel: Phaser.GameObjects.Text;

  private walkSpeedPxPerSec = 270;
  private readonly tray: [TrayItem | null, TrayItem | null] = [null, null];
  private readonly actionQueue: QueuedAction[] = [];
  private activeAction: QueuedAction | null = null;

  constructor(scene: Phaser.Scene, startX: number, startY: number) {
    const shadow = scene.add.ellipse(0, 22, 42, 16, 0x000000, 0.28);
    const body = scene.add.circle(0, 0, 22, 0xfef3c7).setStrokeStyle(3, 0x78350f);
    const apron = scene.add.rectangle(0, 8, 28, 20, 0xef4444).setStrokeStyle(2, 0x991b1b);
    const bun = scene.add.circle(0, -21, 9, 0x292524);
    const nameTag = scene.add
      .text(0, -40, "Aling Nena", {
        fontFamily: "system-ui, sans-serif",
        fontSize: "12px",
        fontStyle: "bold",
        color: "#fff7ed",
        backgroundColor: "#3b2618cc",
        padding: { x: 6, y: 2 },
      })
      .setOrigin(0.5);

    this.leftHandBadge = scene.add
      .circle(-24, 4, 9, 0x3b2618, 0.5)
      .setStrokeStyle(2, 0xf59e0b);
    this.rightHandBadge = scene.add
      .circle(24, 4, 9, 0x3b2618, 0.5)
      .setStrokeStyle(2, 0xf59e0b);

    this.queueLabel = scene.add
      .text(0, 32, "", {
        fontFamily: "system-ui, sans-serif",
        fontSize: "11px",
        color: "#fde68a",
      })
      .setOrigin(0.5);

    this.container = scene.add.container(startX, startY, [
      shadow,
      body,
      apron,
      bun,
      this.leftHandBadge,
      this.rightHandBadge,
      nameTag,
      this.queueLabel,
    ]);
    this.container.setDepth(20);
    this.refreshTrayVisuals();
  }

  get x(): number {
    return this.container.x;
  }

  get y(): number {
    return this.container.y;
  }

  applyFastTsinelasUpgrade(): void {
    this.walkSpeedPxPerSec = Math.round(270 * 1.25);
  }

  getTrayItems(): TrayItem[] {
    return this.tray.filter((item): item is TrayItem => item !== null);
  }

  hasFreeHand(): boolean {
    return this.tray[0] === null || this.tray[1] === null;
  }

  pickUpDish(item: TrayItem): boolean {
    if (this.tray[0] === null) {
      this.tray[0] = item;
      this.refreshTrayVisuals();
      return true;
    }
    if (this.tray[1] === null) {
      this.tray[1] = item;
      this.refreshTrayVisuals();
      return true;
    }
    return false;
  }

  removeDish(dishId: DishId): TrayItem | null {
    for (let i = 0; i < MAX_TRAY_SLOTS; i++) {
      const slot = this.tray[i];
      if (slot && slot.dishId === dishId) {
        this.tray[i] = null;
        this.refreshTrayVisuals();
        return slot;
      }
    }
    return null;
  }

  discardOneItem(): TrayItem | null {
    for (let i = MAX_TRAY_SLOTS - 1; i >= 0; i--) {
      const slot = this.tray[i];
      if (slot) {
        this.tray[i] = null;
        this.refreshTrayVisuals();
        return slot;
      }
    }
    return null;
  }

  /**
   * Queue up to 3 tap actions in sequence (Diner Dash action chaining).
   */
  enqueueAction(action: QueuedAction): boolean {
    const pendingCount = (this.activeAction ? 1 : 0) + this.actionQueue.length;
    if (pendingCount >= MAX_ACTION_QUEUE) {
      return false;
    }
    if (!this.activeAction) {
      this.activeAction = action;
    } else {
      this.actionQueue.push(action);
    }
    this.refreshQueueVisuals();
    return true;
  }

  clearQueue(): void {
    this.activeAction = null;
    this.actionQueue.length = 0;
    this.refreshQueueVisuals();
  }

  update(deltaSec: number): void {
    // Tick melt timers on held items (e.g., Halo-Halo melts after 8s)
    for (let i = 0; i < MAX_TRAY_SLOTS; i++) {
      const slot = this.tray[i];
      if (slot && slot.remainingHoldSec !== null && slot.quality !== "burnt") {
        slot.remainingHoldSec = Math.max(0, slot.remainingHoldSec - deltaSec);
        if (slot.remainingHoldSec === 0) {
          slot.quality = "burnt";
          this.refreshTrayVisuals();
        }
      }
    }

    if (!this.activeAction) return;

    const dx = this.activeAction.x - this.container.x;
    const dy = this.activeAction.y - this.container.y;
    const dist = Math.hypot(dx, dy);
    const step = this.walkSpeedPxPerSec * deltaSec;

    if (dist <= step + 4) {
      this.container.setPosition(this.activeAction.x, this.activeAction.y);
      const finished = this.activeAction;
      this.activeAction = this.actionQueue.shift() ?? null;
      this.refreshQueueVisuals();
      finished.onArrive();
      return;
    }

    this.container.x += (dx / dist) * step;
    this.container.y += (dy / dist) * step;
  }

  private refreshTrayVisuals(): void {
    const [left, right] = this.tray;
    this.leftHandBadge.setFillStyle(
      left ? (left.quality === "burnt" ? 0x1c1917 : MENU_DISHES[left.dishId].accentColor) : 0x3b2618,
      left ? 1 : 0.45
    );
    this.rightHandBadge.setFillStyle(
      right
        ? right.quality === "burnt"
          ? 0x1c1917
          : MENU_DISHES[right.dishId].accentColor
        : 0x3b2618,
      right ? 1 : 0.45
    );
  }

  private refreshQueueVisuals(): void {
    const count = (this.activeAction ? 1 : 0) + this.actionQueue.length;
    this.queueLabel.setText(count > 0 ? `Queue: ${count}/${MAX_ACTION_QUEUE}` : "");
  }
}
