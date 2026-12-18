import Phaser from "phaser";
import { QUEUE_X, TABLE_SLOTS, TABLE_W } from "../scenes/layout";
import type { CustomerArchetypeId, CustomerRuntime } from "../types/game";
import {
  npcTextureKey,
  registerAnimeCharacterTextures,
  type NpcMood,
} from "../graphics/animeCharacters";

// Keep feet in the open aisle between the two rows of tables.
const AISLE_Y = (TABLE_SLOTS[0].y + TABLE_SLOTS[2].y) / 2 - 32;
const FIRST_AISLE_X = TABLE_SLOTS[0].x - TABLE_W / 2 - 54;
const SECOND_AISLE_X = (TABLE_SLOTS[0].x + TABLE_SLOTS[1].x) / 2;
const DOOR_X = -44;

type Point = { x: number; y: number };

/**
 * Cel-shaded anime Filipino guest actor with expressive mood portraits,
 * crisp heart badges, and a cel-shaded patience meter.
 */
export class CustomerActor {
  readonly container: Phaser.GameObjects.Container;
  private readonly archetypeId: CustomerArchetypeId;
  private readonly sprite: Phaser.GameObjects.Image;
  private readonly selectRing: Phaser.GameObjects.Arc;
  private readonly heartText: Phaser.GameObjects.Text;
  private readonly bar: Phaser.GameObjects.Rectangle;
  private mood: NpcMood | "" = "";
  private readonly shadow: Phaser.GameObjects.Ellipse;
  private readonly status: Phaser.GameObjects.Container;
  private readonly route: Point[] = [];
  private destination?: Point;
  private stride = 0;
  private speed = 0;
  private breath = 0;
  private reactionTime = 0;

  constructor(scene: Phaser.Scene, archetypeId: CustomerArchetypeId) {
    this.archetypeId = archetypeId;
    const initKey = npcTextureKey(archetypeId, "happy");
    if (!scene.textures.exists(initKey)) {
      registerAnimeCharacterTextures(scene);
    }

    this.selectRing = scene.add
      .circle(0, 12, 30, 0xfde047, 0.22)
      .setStrokeStyle(3.5, 0xfacc15)
      .setVisible(false);

    this.shadow = scene.add.ellipse(0, 33, 39, 10, 0x321922, 0.28);
    this.sprite = scene.add.image(0, 33, initKey)
      .setOrigin(0.5, 0.92)
      .setDisplaySize(76, 88);

    const barFrame = scene.add
      .rectangle(0, 8, 46, 8, 0x231815)
      .setStrokeStyle(1.5, 0xfff8eb)
      .setOrigin(0.5);
    this.bar = scene.add.rectangle(-21, 8, 42, 5, 0x22c55e).setOrigin(0, 0.5);

    this.heartText = scene.add
      .text(0, -9, "", {
        fontFamily: '"Fredoka", "Trebuchet MS", "Segoe UI", sans-serif',
        fontSize: "13px",
        fontStyle: "bold",
        color: "#fb7185",
        stroke: "#231815",
        strokeThickness: 3,
      })
      .setOrigin(0.5);

    this.status = scene.add.container(59, 0, [barFrame, this.bar, this.heartText]);
    this.container = scene.add.container(0, 0, [
      this.shadow, this.selectRing, this.sprite, this.status,
    ]);
    this.container.setSize(76, 94);
    this.container.setInteractive(new Phaser.Geom.Circle(0, 0, 38), Phaser.Geom.Circle.Contains);
  }

  // Pointer drags must follow the cursor immediately, independent of walk speed.
  setPosition(x: number, y: number): void {
    this.destination = undefined;
    this.route.length = 0;
    this.speed = 0;
    this.place(x, y);
  }

  private place(x: number, y: number): void {
    this.container.setPosition(x, y);
    this.container.setDepth(24 + y * 0.02);
  }

  moveTo(x: number, y: number, dt: number): void {
    if (this.destination?.x !== x || this.destination.y !== y) {
      if (!this.destination && this.container.x === 0 && this.container.y === 0) {
        this.place(DOOR_X, y);
      }
      this.destination = { x, y };
      this.route.length = 0;
      if (x > SECOND_AISLE_X && this.container.x < FIRST_AISLE_X) {
        this.route.push({ x: FIRST_AISLE_X, y: AISLE_Y }, { x: SECOND_AISLE_X, y: AISLE_Y });
      } else if (x > QUEUE_X && this.container.x < FIRST_AISLE_X) {
        this.route.push({ x: FIRST_AISLE_X, y });
      }
      this.route.push(this.destination);
    }
    if (this.route.length) this.walk(dt);
  }

  depart(angry: boolean): void {
    this.container.disableInteractive();
    this.status.setVisible(false);
    this.selectRing.setVisible(false);
    this.mood = angry ? "angry" : "happy";
    this.route.length = 0;
    if (this.container.x > SECOND_AISLE_X) {
      this.route.push({ x: SECOND_AISLE_X, y: AISLE_Y });
    }
    if (this.container.x > FIRST_AISLE_X) {
      this.route.push({ x: FIRST_AISLE_X, y: AISLE_Y });
    }
    this.route.push({ x: DOOR_X, y: this.container.y });
  }

  updateExit(dt: number): boolean {
    this.walk(dt);
    if (this.route.length) return false;
    this.destroy();
    return true;
  }

  private walk(dt: number): void {
    const target = this.route[0];
    const dx = target.x - this.container.x;
    const dy = target.y - this.container.y;
    const distance = Math.hypot(dx, dy);
    // Accelerate from rest and brake only for the final stop.
    const limit = this.route.length === 1 ? Math.sqrt(4200 * distance) : 390;
    this.speed = Math.min(390, limit, this.speed + 2200 * dt);
    const step = Math.min(distance, this.speed * dt);
    if (step >= distance) {
      this.place(target.x, target.y);
      this.route.shift();
      if (!this.route.length) {
        this.speed = 0;
        this.sprite.setFlipX(false);
        this.showPose(0);
        return;
      }
    } else {
      this.place(this.container.x + dx * step / distance, this.container.y + dy * step / distance);
    }
    if (Math.abs(dx) > 2) this.sprite.setFlipX(dx < 0);
    this.stride += step * Math.PI / 65;
    const swing = Math.sin(this.stride);
    const lift = 2.2 * (1 - Math.abs(swing));
    this.showPose(swing > 0.45 ? 1 : swing < -0.45 ? -1 : 0);
    this.sprite.setY(33 - lift).setAngle((this.sprite.flipX ? -2 : 2) + swing);
    this.shadow.setScale(1 - lift * 0.04);
  }

  private showPose(stride: -1 | 0 | 1): void {
    const key = npcTextureKey(this.archetypeId, this.mood || "happy", stride);
    if (this.sprite.texture.key !== key) this.sprite.setTexture(key);
  }

  sync(customer: CustomerRuntime, selected: boolean, dt: number): void {
    // Once seated, the guest should never intercept taps meant for the table.
    if (customer.phase !== "queued" && this.container.input?.enabled) this.container.disableInteractive();
    const nextMood = this.moodFor(customer);
    if (nextMood !== this.mood) {
      if (!this.mood) {
        // Stagger arrivals without consuming the gameplay random stream.
        this.breath = (Number(customer.id.split("-").at(-1)) || 0) * 2.4;
      }
      this.reactionTime = 0;
      this.mood = nextMood;
    }

    if (!this.route.length) {
      this.showPose(0);
      this.animateBody(customer, selected, dt);
    }
    // The table takes over the patience display as soon as a seat is assigned.
    this.status.setVisible(customer.phase === "queued");
    this.heartText.setText(customer.hearts > 0 ? "♥".repeat(customer.hearts) : "!");
    this.heartText.setColor(customer.hearts <= 1 ? "#ef4444" : "#fb7185");
    const pct = customer.maxPatienceSec <= 0 ? 0 : customer.patienceSec / customer.maxPatienceSec;
    this.bar.setDisplaySize(42 * Math.max(0, Math.min(1, pct)), 5);
    const paused = customer.patiencePausedSec > 0;
    this.bar.setFillStyle(
      paused ? 0x38bdf8 : pct > 0.5 ? 0x22c55e : pct > 0.25 ? 0xf59e0b : 0xef4444
    );
    this.container.setAlpha(customer.phase === "walked_out" ? 0.35 : 1);
    this.selectRing.setVisible(selected);
  }

  private animateBody(customer: CustomerRuntime, selected: boolean, dt: number): void {
    this.sprite.setY(33);
    this.shadow.setScale(1);
    this.breath += dt * (this.mood === "stressed" ? 3.6 : 2.3);
    this.reactionTime = Math.min(0.32, this.reactionTime + dt);
    const beat = Math.sin(Math.PI * this.reactionTime / 0.32);
    const nod = this.mood === "eating" ? Math.pow(Math.max(0, Math.sin(customer.eatRemainingSec * 6)), 3) : 0;
    const upset = this.mood === "angry" || this.mood === "stressed";
    const lift = Math.sin(this.breath) * 0.7 + beat * (upset ? -2 : 2) - nod * 2.5;
    // Only animate the illustration. Hit targets, patience bars and hearts stay fixed.
    this.sprite.setDisplaySize(76 - lift * 0.28, 88 + lift);
    this.sprite.setAngle((upset ? -2 : 1) * beat + nod * 1.5);
    if (selected) this.selectRing.setScale(1 + Math.sin(this.breath * 2) * 0.04);
  }

  destroy(): void {
    this.container.destroy();
  }

  private moodFor(customer: CustomerRuntime): NpcMood {
    if (customer.phase === "eating") return "eating";
    if (customer.patiencePausedSec > 0) return "happy";
    if (customer.hearts <= 1) return "angry";
    if (customer.hearts <= 2) return "stressed";
    if (customer.hearts >= customer.maxHearts - 1) return "happy";
    return "ok";
  }
}
