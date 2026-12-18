import Phaser from "phaser";
import { makeDishGraphic } from "../graphics/art";
import {
  nenaTextureKey,
  registerAnimeCharacterTextures,
  type NenaPose,
} from "../graphics/animeCharacters";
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
const BASE_SPEED = 360;
const WALK: NenaPose[] = ["walk_a", "walk_mid_a", "walk_b", "walk_mid_b"];
const CARRY: NenaPose[] = ["serve_a", "serve", "serve_b", "serve"];

/**
 * Cel-shaded anime Aling Nena: two-hand tray, three-action tap queue,
 * animated walk frames, expressive poses, and melting Halo-Halo tracking.
 */
export class AlingNena {
  readonly container: Phaser.GameObjects.Container;
  private readonly scene: Phaser.Scene;
  private readonly sprite: Phaser.GameObjects.Image;
  private readonly leftPlate: Phaser.GameObjects.Arc;
  private readonly rightPlate: Phaser.GameObjects.Arc;
  private readonly queueBadge: Phaser.GameObjects.Text;
  private readonly trayIcons: {
    icon: Phaser.GameObjects.Container;
    plate: Phaser.GameObjects.Arc;
  }[] = [];

  private walkSpeed = BASE_SPEED;
  private readonly tray: [TrayItem | null, TrayItem | null] = [null, null];
  private readonly actionQueue: QueuedAction[] = [];
  private activeAction: QueuedAction | null = null;
  private readonly shadow: Phaser.GameObjects.Ellipse;
  private stride = 0;
  private gesture: NenaPose = "idle";
  private gestureTime = 0;
  private breath = 0;
  private lean = 0;
  private lift = 0;
  private meltedFlag = false;
  private currentPose: NenaPose = "idle";
  private happyTimer = 0;
  private flusteredTimer = 0;

  constructor(scene: Phaser.Scene, startX: number, startY: number) {
    this.scene = scene;
    if (!scene.textures.exists(nenaTextureKey("idle"))) {
      registerAnimeCharacterTextures(scene);
    }

    // Separate the planted contact shadow from the moving illustration.
    this.shadow = scene.add.ellipse(0, 34, 46, 12, 0x321922, 0.32);
    this.sprite = scene.add.image(0, 34, nenaTextureKey("idle"))
      .setOrigin(0.5, 0.92)
      .setDisplaySize(86, 100);

    this.leftPlate = scene.add
      .circle(-25, -8, 15, 0xfff8eb, 0.92)
      .setStrokeStyle(2.5, 0x231815, 0.9);
    this.rightPlate = scene.add
      .circle(25, -8, 15, 0xfff8eb, 0.92)
      .setStrokeStyle(2.5, 0x231815, 0.9);


    this.queueBadge = scene.add
      .text(0, 42, "", {
        fontFamily: '"Fredoka", "Trebuchet MS", "Segoe UI", sans-serif',
        fontSize: "11px",
        color: "#231815",
        backgroundColor: "#fde047",
        fontStyle: "bold",
        padding: { x: 5, y: 1 },
      })
      .setOrigin(0.5);

    this.container = scene.add.container(startX, startY, [
      this.shadow,
      this.sprite,
      this.leftPlate,
      this.rightPlate,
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

  triggerHappy(durationSec = 1.2): void {
    this.happyTimer = Math.max(this.happyTimer, durationSec);
  }

  triggerFlustered(durationSec = 1.2): void {
    this.flusteredTimer = Math.max(this.flusteredTimer, durationSec);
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
      this.triggerFlustered(1.4);
      this.refreshTrayVisuals();
    }

    if (this.happyTimer > 0) this.happyTimer = Math.max(0, this.happyTimer - deltaSec);
    if (this.flusteredTimer > 0) this.flusteredTimer = Math.max(0, this.flusteredTimer - deltaSec);

    const carrying = this.tray[0] !== null || this.tray[1] !== null;

    this.gestureTime = Math.max(0, this.gestureTime - deltaSec);
    if (!this.activeAction && this.gestureTime > 0) {
      const reach = Math.sin(Math.PI * this.gestureTime / 0.38);
      this.setPose(this.gesture);
      this.animateBody(deltaSec, (this.sprite.flipX ? -1 : 1) * reach * 4, -reach * 3);
      return;
    }

    if (!this.activeAction) {
      this.breath += deltaSec * 2.4;
      this.animateBody(deltaSec, 0, Math.sin(this.breath) * 0.85);
      const idlePose: NenaPose =
        this.flusteredTimer > 0
          ? "flustered"
          : this.happyTimer > 0
            ? "happy"
            : carrying
              ? "serve"
              : "idle";
      this.setPose(idlePose);
      return;
    }

    const dx = this.activeAction.x - this.container.x;
    const dy = this.activeAction.y - this.container.y;
    const dist = Math.hypot(dx, dy);
    const step = this.walkSpeed * deltaSec;
    // Distance drives the footfalls so speed upgrades also change the cadence.
    this.stride += Math.min(dist, step) * Math.PI / 76;
    const swing = Math.sin(this.stride);
    const heading = dist > 0 ? dx / dist : 0;
    const lean = heading * (carrying ? 1.5 : 3) + swing * 0.6;
    this.animateBody(deltaSec, lean, Math.abs(swing) * (carrying ? 1.5 : 2.5));
    if (Math.abs(dx) > 3) this.sprite.setFlipX(dx < 0);

    // Anticipate the interaction on the last step without delaying queued actions.
    const cycle = carrying ? CARRY : WALK;
    const frame = Math.floor(this.stride * 2 / Math.PI) % cycle.length;
    this.gesture = this.activeAction.kind === "table" && carrying ? "serve" : "work";
    this.setPose(dist < 34 ? this.gesture : cycle[frame]);

    if (dist <= step + 4) {
      this.container.setPosition(this.activeAction.x, this.activeAction.y);
      const finished = this.activeAction;
      this.activeAction = this.actionQueue.shift() ?? null;
      this.refreshQueueBadge();
      this.gestureTime = 0.38;
      finished.onArrive();
      return;
    }

    this.container.x += (dx / dist) * step;
    this.container.y += (dy / dist) * step;
    this.container.setDepth(30 + this.container.y * 0.02);
  }

  private animateBody(deltaSec: number, lean: number, lift: number): void {
    const ease = 1 - Math.exp(-18 * deltaSec);
    this.lean += (lean - this.lean) * ease;
    this.lift += (lift - this.lift) * ease;
    const rise = Math.max(0, this.lift);
    this.shadow.setScale(1 - rise * 0.05);
    this.sprite.setY(34 - rise).setAngle(this.lean).setDisplaySize(86, 100 + Math.min(0, this.lift));

    // Counterbalance the trays with level plates, even when she changes direction.
    const offsetX = 42 * Math.sin(this.sprite.rotation);
    const trayY = -8 - this.lift;
    this.leftPlate.setPosition(-25 + offsetX, trayY);
    this.rightPlate.setPosition(25 + offsetX, trayY);
    for (const { icon, plate } of this.trayIcons) {
      icon.setPosition(plate.x, plate.y);
    }
  }

  private setPose(pose: NenaPose): void {
    if (pose === this.currentPose) return;
    this.currentPose = pose;
    const key = nenaTextureKey(pose);
    if (this.scene.textures.exists(key)) {
      this.sprite.setTexture(key);
    }
  }

  private refreshTrayVisuals(): void {
    for (const { icon } of this.trayIcons) icon.destroy();
    this.trayIcons.length = 0;
    this.tray.forEach((item, index) => {
      const plate = index === 0 ? this.leftPlate : this.rightPlate;
      plate.setVisible(Boolean(item));
      if (!item) return;
      const icon = makeDishGraphic(this.scene, item.dishId, 24, item.quality);
      icon.setPosition(plate.x, plate.y);
      this.container.add(icon);
      this.trayIcons.push({ icon, plate });
    });
  }

  private refreshQueueBadge(): void {
    const count = this.queueLength();
    this.queueBadge.setText(count > 0 ? `${count}/${MAX_ACTION_QUEUE}` : "");
    this.queueBadge.setVisible(count > 0);
  }
}
