import Phaser from "phaser";
import type { CustomerArchetypeId, CustomerRuntime } from "../types/game";
import {
  npcTextureKey,
  registerAnimeCharacterTextures,
  type NpcMood,
} from "../graphics/animeCharacters";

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

    this.sprite = scene.add.image(0, 33, initKey)
      .setOrigin(0.5, 0.92)
      .setDisplaySize(76, 88);

    const barFrame = scene.add
      .rectangle(0, 38, 46, 8, 0x231815)
      .setStrokeStyle(1.5, 0xfff8eb)
      .setOrigin(0.5);
    this.bar = scene.add.rectangle(-21, 38, 42, 5, 0x22c55e).setOrigin(0, 0.5);

    this.heartText = scene.add
      .text(0, -46, "", {
        fontFamily: '"Fredoka", "Trebuchet MS", "Segoe UI", sans-serif',
        fontSize: "13px",
        fontStyle: "bold",
        color: "#fb7185",
        stroke: "#231815",
        strokeThickness: 3,
      })
      .setOrigin(0.5);

    this.container = scene.add.container(0, 0, [
      this.selectRing,
      this.sprite,
      barFrame,
      this.bar,
      this.heartText,
    ]);
    this.container.setSize(76, 94);
    this.container.setInteractive(new Phaser.Geom.Circle(0, 0, 38), Phaser.Geom.Circle.Contains);
  }

  setPosition(x: number, y: number): void {
    this.container.setPosition(x, y);
    this.container.setDepth(24 + y * 0.02);
  }

  sync(customer: CustomerRuntime, selected: boolean): void {
    const nextMood = this.moodFor(customer);
    if (nextMood !== this.mood) {
      if (!this.mood) {
        // Stagger arrivals without consuming the gameplay random stream.
        this.breath = (Number(customer.id.split("-").at(-1)) || 0) * 2.4;
      }
      this.reactionTime = 0;
      this.mood = nextMood;
      const key = npcTextureKey(this.archetypeId, nextMood);
      if (this.sprite.scene.textures.exists(key)) {
        this.sprite.setTexture(key);
      }
    }

    this.animateBody(customer, selected);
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

  private animateBody(customer: CustomerRuntime, selected: boolean): void {
    const dt = Math.min(this.sprite.scene.game.loop.delta / 1000, 0.1);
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
