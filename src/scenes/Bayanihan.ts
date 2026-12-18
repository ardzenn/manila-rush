import Phaser from "phaser";

type Point = { x: number; y: number };
const center = { x: 1100, y: 506 };
const starCenter = { x: center.x - 53, y: center.y + 22 };
const capacity = 3;

// Folded paper facets alternate between the two sides of each star point.
function parol(scene: Phaser.Scene, radius: number) {
  const g = scene.add.graphics();
  const points = Array.from({ length: 10 }, (_, i) => {
    const angle = i * Math.PI / 5 - Math.PI / 2;
    const r = i % 2 ? radius * 0.46 : radius;
    return new Phaser.Math.Vector2(Math.cos(angle) * r, Math.sin(angle) * r);
  });
  points.forEach((p, i) => {
    const q = points[(i + 1) % 10];
    g.fillStyle(i % 2 ? 0xff9422 : 0xffeb70);
    g.fillTriangle(0, 0, p.x, p.y, q.x, q.y);
  });
  g.lineStyle(radius / 13, 0x47202b).strokePoints(points, true);
  g.fillStyle(0xfffadc).fillCircle(0, 0, radius / 5);
  return g;
}

export class Bayanihan {
  private charge = 0;
  private readonly lights: Phaser.GameObjects.Arc[];
  private readonly star: Phaser.GameObjects.Graphics;
  private readonly caption: Phaser.GameObjects.Text;
  private readonly reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  constructor(private scene: Phaser.Scene, activate: () => void) {
    const { x, y } = center;
    const panel = scene.add.container(x, y + 20).setDepth(65);
    const bg = scene.add.graphics();
    bg.fillStyle(0x291c27).fillRoundedRect(-94, -38, 188, 94, 22);
    bg.fillStyle(0x146060).fillRoundedRect(-90, -34, 180, 84, 18);
    bg.lineStyle(2, 0xffdfa0).strokeRoundedRect(-85, -29, 170, 74, 14);
    panel.add(bg);
    this.lights = [-1, 0, 1].map(i => scene.add.circle(24 + 20 * i, 24, 6, 0x183941));
    panel.add(this.lights);
    this.star = parol(scene, 37).setPosition(-53, 2).setAlpha(0.62);
    panel.add(this.star);
    this.caption = scene.add.text(25, -4, "Bayanihan", {
      fontFamily: "Lilita One, sans-serif", fontSize: "19px", color: "#fff6d5"
    }).setOrigin(0.5);
    panel.add(this.caption);
    panel.setSize(188, 90).setInteractive({ useHandCursor: true }).on("pointerdown", activate);
    if (!this.reduced) scene.tweens.add({
      targets: this.star, angle: 9, duration: 1000, yoyo: true, repeat: -1, ease: "Sine.easeInOut"
    });
  }

  get ready() { return this.charge === capacity; }

  earn(from: Point, count: number) {
    const earned = Math.min(capacity - this.charge, count);
    for (let i = 0; i < earned; i++) {
      this.fly(from, starCenter, i * 110);
      this.lights[this.charge++].setFillStyle(0xffeb70);
    }
    if (earned && this.ready) {
      this.caption.setText("Tap! +5s");
      this.star.setAlpha(1);
      if (!this.reduced) this.scene.tweens.add({
        targets: this.star, scale: 1.23, duration: 240, yoyo: true, repeat: 2
      });
    }
  }

  release(destinations: Point[]) {
    this.charge = 0;
    this.star.setAlpha(0.62);
    this.caption.setText("Bayanihan");
    this.lights.forEach(light => light.setFillStyle(0x183941));
    destinations.forEach((p, i) => this.fly(starCenter, p, i * 45));
  }

  private fly(from: Point, to: Point, delay: number) {
    if (this.reduced) return;
    const star = parol(this.scene, 17).setPosition(from.x, from.y).setDepth(250);
    const { x, y } = from;
    this.scene.tweens.addCounter({
      from: 0, to: 1, duration: 620, delay, ease: "Sine.easeInOut",
      onUpdate: tween => {
        const t = tween.getValue() ?? 0;
        star.setPosition(x + (to.x - x) * t, y + (to.y - y) * t - 380 * t * (1 - t));
        star.setAngle(288 * t).setScale(0.7 + Math.sin(Math.PI * t) * 0.7);
      },
      onComplete: () => star.destroy()
    });
  }
}
