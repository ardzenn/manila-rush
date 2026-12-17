import Phaser from "phaser";
import { makeDishGraphic } from "../graphics/art";
import type { DishId, TrayItem } from "../types/game";
import type { AuxiliaryFixtureId, StationId } from "../types/game";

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
const BASE_SPEED = 360;

/**
 * Aling Nena: two-hand tray, three-action tap queue, and a walk bob.
 * Halo-Halo keeps melting while it sits on her tray.
 */
export class AlingNena {
  readonly container: Phaser.GameObjects.Container;
  private readonly scene: Phaser.Scene;
  private readonly body: Phaser.GameObjects.Container;
  private readonly leftPlate: Phaser.GameObjects.Arc;
  private readonly rightPlate: Phaser.GameObjects.Arc;
  private readonly queueBadge: Phaser.GameObjects.Text;
  private readonly trayIcons: Phaser.GameObjects.Container[] = [];

  private walkSpeed = BASE_SPEED;
  private readonly tray: [TrayItem | null, TrayItem | null] = [null, null];
  private readonly actionQueue: QueuedAction[] = [];
  private activeAction: QueuedAction | null = null;
  private bob = 0;
  private meltedFlag = false;

  constructor(scene: Phaser.Scene, startX: number, startY: number) {
    this.scene = scene;
    const shadow = scene.add.ellipse(0, 26, 46, 16, 0x000000, 0.28);
    const bun = scene.add.circle(0, -24, 8, 0x292524);
    const flower = scene.add.circle(6, -28, 3, 0xfb7185);
    const head = scene.add.circle(0, -12, 11, 0xfde7c7).setStrokeStyle(2, 0x78350f);
    const eyeL = scene.add.circle(-4, -13, 1.4, 0x1c1917);
    const eyeR = scene.add.circle(4, -13, 1.4, 0x1c1917);
    const smile = scene.add.graphics();
    smile.lineStyle(2, 0x9f1239, 1);
    smile.beginPath();
    smile.arc(0, -8, 4, 0.2 * Math.PI, 0.8 * Math.PI, false);
    smile.strokePath();
    const dress = scene.add.ellipse(0, 10, 28, 26, 0xf97316).setStrokeStyle(2, 0x9a3412);
    const apron = scene.add.rectangle(0, 12, 16, 16, 0xfff7ed).setStrokeStyle(2, 0xf43f5e);
    const footL = scene.add.ellipse(-8, 24, 8, 4, 0xfacc15);
    const footR = scene.add.ellipse(8, 24, 8, 4, 0xfacc15);

    this.body = scene.add.container(0, 0, [
      footL,
      footR,
      dress,
      apron,
      head,
      bun,
      flower,
      eyeL,
      eyeR,
      smile,
    ]);

    this.leftPlate = scene.add.circle(-26, 6, 10, 0x3b2618, 0.45).setStrokeStyle(2, 0xf59e0b);
    this.rightPlate = scene.add.circle(26, 6, 10, 0x3b2618, 0.45).setStrokeStyle(2, 0xf59e0b);
    const nameTag = scene.add
      .text(0, -42, "Aling Nena", {
        fontFamily: "\"Noto Sans\", \"Segoe UI\", sans-serif",
        fontSize: "12px",
        fontStyle: "bold",
        color: "#fff7ed",
        backgroundColor: "#3b2618cc",
        padding: { x: 6, y: 2 },
      })
      .setOrigin(0.5);
    this.queueBadge = scene.add
      .text(0, 36, "", {
        fontFamily: "\"Noto Sans\", \"Segoe UI\", sans-serif",
        fontSize: "11px",
        color: "#fde68a",
        fontStyle: "bold",
      })
      .setOrigin(0.5);

    this.container = scene.add.container(startX, startY, [
      shadow,
      this.body,
      this.leftPlate,
      this.rightPlate,
      nameTag,
      this.queueBadge,
    ]);
    this.container.setDepth(40);
    this.refreshTrayVisuals();
  }

  get x(): number {
    return this.container.x;
  }

  get y(): number {
    return this.container.y;
  }

  setSpeedMultiplier(multiplier: number): void {
    this.walkSpeed = BASE_SPEED * multiplier;
  }

  queueLength(): number {
    return (this.activeAction ? 1 : 0) + this.actionQueue.length;
  }

  getQueuePoints(): { x: number; y: number }[] {
    const points: { x: number; y: number }[] = [];
    if (this.activeAction) points.push({ x: this.activeAction.x, y: this.activeAction.y });
    for (const action of this.actionQueue) points.push({ x: action.x, y: action.y });
    return points;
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
    for (let i = 0; i < MAX_TRAY_SLOTS; i += 1) {
      const slot = this.tray[i];
      if (slot && slot.dishId === dishId) {
        this.tray[i] = null;
        this.refreshTrayVisuals();
        return slot;
      }
    }
    return null;
  }

  takeOne(): TrayItem | null {
    for (let i = 0; i < MAX_TRAY_SLOTS; i += 1) {
      const slot = this.tray[i];
      if (slot) {
        this.tray[i] = null;
        this.refreshTrayVisuals();
        return slot;
      }
    }
    return null;
  }

  discardOneItem(): TrayItem | null {
    for (let i = MAX_TRAY_SLOTS - 1; i >= 0; i -= 1) {
      const slot = this.tray[i];
      if (slot) {
        this.tray[i] = null;
        this.refreshTrayVisuals();
        return slot;
      }
    }
    return null;
  }

  enqueueAction(action: QueuedAction): boolean {
    if (this.queueLength() >= MAX_ACTION_QUEUE) return false;
    if (!this.activeAction) this.activeAction = action;
    else this.actionQueue.push(action);
    this.refreshQueueBadge();
    return true;
  }

  clearQueue(): void {
    this.activeAction = null;
    this.actionQueue.length = 0;
    this.refreshQueueBadge();
  }

  consumeMelted(): boolean {
    const melted = this.meltedFlag;
    this.meltedFlag = false;
    return melted;
  }

  update(deltaSec: number): void {
    let melted = false;
    for (const slot of this.tray) {
      if (!slot || slot.remainingHoldSec === null || slot.quality === "burnt") continue;
      slot.remainingHoldSec = Math.max(0, slot.remainingHoldSec - deltaSec);
      if (slot.remainingHoldSec === 0) {
        slot.quality = "burnt";
        melted = true;
      }
    }
    if (melted) {
      this.meltedFlag = true;
      this.refreshTrayVisuals();
    }

    if (!this.activeAction) {
      this.bob += deltaSec * 2;
      this.body.y = Math.sin(this.bob) * 0.6;
      return;
    }

    const dx = this.activeAction.x - this.container.x;
    const dy = this.activeAction.y - this.container.y;
    const dist = Math.hypot(dx, dy);
    const step = this.walkSpeed * deltaSec;
    this.bob += deltaSec * 14;
    this.body.y = Math.sin(this.bob) * 2.4;
    if (Math.abs(dx) > 3) this.body.scaleX = dx < 0 ? -1 : 1;

    if (dist <= step + 4) {
      this.container.setPosition(this.activeAction.x, this.activeAction.y);
      const finished = this.activeAction;
      this.activeAction = this.actionQueue.shift() ?? null;
      this.refreshQueueBadge();
      finished.onArrive();
      return;
    }

    this.container.x += (dx / dist) * step;
    this.container.y += (dy / dist) * step;
    this.container.setDepth(30 + this.container.y * 0.02);
  }

  private refreshTrayVisuals(): void {
    for (const icon of this.trayIcons) icon.destroy();
    this.trayIcons.length = 0;
    this.tray.forEach((item, index) => {
      const plate = index === 0 ? this.leftPlate : this.rightPlate;
      plate.setFillStyle(item ? 0xfff7ed : 0x3b2618, item ? 1 : 0.4);
      if (!item) return;
      const icon = makeDishGraphic(this.scene, item.dishId, 18, item.quality);
      icon.setPosition(index === 0 ? -26 : 26, 6);
      this.container.add(icon);
      this.trayIcons.push(icon);
    });
  }

  private refreshQueueBadge(): void {
    const count = this.queueLength();
    this.queueBadge.setText(count > 0 ? `${count}/${MAX_ACTION_QUEUE}` : "");
  }
}
