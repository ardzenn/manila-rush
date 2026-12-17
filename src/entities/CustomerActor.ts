import Phaser from "phaser";
import { CUSTOMER_ARCHETYPES } from "../data/customers";
import type { CustomerArchetypeId, CustomerRuntime } from "../types/game";

type Mood = "happy" | "ok" | "stressed" | "angry" | "eating" | "paused";

/**
 * Procedural guest: colored outfit, face, and a patience bar.
 */
export class CustomerActor {
  readonly container: Phaser.GameObjects.Container;
  private readonly mouth: Phaser.GameObjects.Graphics;
  private readonly heartText: Phaser.GameObjects.Text;
  private readonly bar: Phaser.GameObjects.Rectangle;
  private readonly body: Phaser.GameObjects.Arc;
  private mood: Mood | "" = "";

  constructor(scene: Phaser.Scene, archetypeId: CustomerArchetypeId) {
    const arch = CUSTOMER_ARCHETYPES[archetypeId];
    const shadow = scene.add.ellipse(0, 24, 36, 12, 0x000000, 0.25);
    this.body = scene.add.circle(0, 6, 16, arch.avatarColor).setStrokeStyle(2, 0x1c1917);
    const head = scene.add.circle(0, -12, 11, 0xfde7c7).setStrokeStyle(2, 0x78350f);
    const accessories = this.accessories(scene, archetypeId);
    const eyeL = scene.add.circle(-4, -13, 1.5, 0x1c1917);
    const eyeR = scene.add.circle(4, -13, 1.5, 0x1c1917);
    this.mouth = scene.add.graphics();
    const barBg = scene.add.rectangle(0, 32, 34, 5, 0x1c1917).setOrigin(0.5);
    this.bar = scene.add.rectangle(-16, 32, 32, 4, 0x22c55e).setOrigin(0, 0.5);
    this.heartText = scene.add
      .text(0, -30, "", {
        fontFamily: "\"Noto Sans\", \"Segoe UI\", sans-serif",
        fontSize: "11px",
        color: "#fecdd3",
      })
      .setOrigin(0.5);

    this.container = scene.add.container(0, 0, [
      shadow,
      ...accessories,
      this.body,
      head,
      eyeL,
      eyeR,
      this.mouth,
      barBg,
      this.bar,
      this.heartText,
    ]);
    this.container.setSize(64, 78);
    this.container.setInteractive(new Phaser.Geom.Circle(0, 0, 34), Phaser.Geom.Circle.Contains);
  }

  setPosition(x: number, y: number): void {
    this.container.setPosition(x, y);
    this.container.setDepth(24 + y * 0.02);
  }

  sync(customer: CustomerRuntime, selected: boolean): void {
    this.paintMood(this.moodFor(customer));
    this.heartText.setText(customer.hearts > 0 ? "♥".repeat(customer.hearts) : "!");
    this.heartText.setColor(customer.hearts <= 1 ? "#ef4444" : "#fb7185");
    const pct = customer.maxPatienceSec <= 0 ? 0 : customer.patienceSec / customer.maxPatienceSec;
    this.bar.setDisplaySize(32 * Math.max(0, Math.min(1, pct)), 4);
    const paused = customer.patiencePausedSec > 0;
    this.bar.setFillStyle(paused ? 0x38bdf8 : pct > 0.5 ? 0x22c55e : pct > 0.25 ? 0xf59e0b : 0xef4444);
    this.container.setAlpha(customer.phase === "walked_out" ? 0.35 : 1);
    this.body.setStrokeStyle(selected ? 4 : 2, selected ? 0xfde68a : 0x1c1917);
  }

  destroy(): void {
    this.container.destroy();
  }

  private moodFor(customer: CustomerRuntime): Mood {
    if (customer.phase === "eating") return "eating";
    if (customer.patiencePausedSec > 0) return "paused";
    if (customer.hearts <= 1) return "angry";
    if (customer.hearts <= 2) return "stressed";
    if (customer.hearts >= customer.maxHearts - 1) return "happy";
    return "ok";
  }

  private paintMood(mood: Mood): void {
    if (mood === this.mood) return;
    this.mood = mood;
    this.mouth.clear();
    this.mouth.lineStyle(2, 0x7f1d1d, 1);
    if (mood === "happy" || mood === "paused" || mood === "eating") {
      this.mouth.beginPath();
      this.mouth.arc(0, -8, 4, 0.15 * Math.PI, 0.85 * Math.PI, false);
      this.mouth.strokePath();
    } else if (mood === "angry" || mood === "stressed") {
      this.mouth.beginPath();
      this.mouth.arc(0, -4, 4, 1.15 * Math.PI, 1.85 * Math.PI, false);
      this.mouth.strokePath();
    } else {
      this.mouth.lineBetween(-3, -7, 3, -7);
    }
    if (mood === "eating") {
      this.mouth.fillStyle(0x7f1d1d, 1);
      this.mouth.fillCircle(0, -7, 2);
    }
    if (mood === "angry") {
      this.mouth.lineBetween(-7, -16, -3, -14);
      this.mouth.lineBetween(7, -16, 3, -14);
    }
  }

  private accessories(scene: Phaser.Scene, id: CustomerArchetypeId): Phaser.GameObjects.GameObject[] {
    if (id === "estudyante") {
      return [scene.add.rectangle(-14, 8, 8, 12, 0x1d4ed8).setStrokeStyle(1, 0x1e3a8a)];
    }
    if (id === "jeepney_driver") {
      return [
        scene.add.rectangle(0, -20, 16, 5, 0xfacc15).setStrokeStyle(1, 0x854d0e),
        scene.add.rectangle(6, -18, 8, 3, 0xeab308),
      ];
    }
    if (id === "office_worker") {
      const glasses = scene.add.rectangle(0, -13, 14, 4, 0xffffff, 0).setStrokeStyle(1, 0x1e1b4b);
      return [glasses];
    }
    if (id === "tita_lola") {
      return [
        scene.add.circle(0, -22, 5, 0xd6d3d1).setStrokeStyle(1, 0x57534e),
        scene.add.rectangle(0, 10, 22, 6, 0xfbcfe8),
      ];
    }
    return [
      scene.add.rectangle(0, -13, 14, 5, 0x111827, 0.85),
      scene.add.rectangle(15, 10, 8, 10, 0x064e3b).setStrokeStyle(1, 0x022c22),
    ];
  }
}
