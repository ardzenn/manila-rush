import { SHOP_UPGRADES } from "../data/days";
import type { KitchenScene } from "../scenes/KitchenScene";
import { AudioSystem } from "../systems/AudioSystem";
import {
  clearSave,
  freshSave,
  loadSave,
  writeSave,
  type CampaignSave,
} from "../systems/SaveSystem";
import type { ShiftReport, UiToGameCommand } from "../types/game";
import { GameShell } from "../ui/GameShell";
import type { RiveHudBridge } from "../rive/RiveHudBridge";

type Mode = "title" | "help" | "brief" | "play" | "pause" | "score" | "shop" | "victory" | "gameover";

/**
 * Campaign flow: title, day brief, live shift, scoreboard, shop, victory, and retry.
 * The peso bank, owned upgrades, and mute flag persist in localStorage.
 */
export class GameDirector {
  readonly audio = new AudioSystem();
  save: CampaignSave;
  private mode: Mode = "title";
  private helpReturn: Mode = "title";
  private lastReport: ShiftReport | null = null;

  constructor(
    private readonly scene: KitchenScene,
    private readonly bridge: RiveHudBridge,
    private readonly shell: GameShell
  ) {
    this.save = loadSave() ?? freshSave();
    this.audio.setMuted(this.save.muted);
    this.shell.setMuted(this.save.muted);
    this.scene.setHooks({
      audio: this.audio,
      getBank: () => this.save.bankPesos,
      onShiftEnd: (report) => this.handleShiftEnd(report),
      onHud: (snapshot) => this.bridge.emit({ type: "HUD_SYNC", payload: snapshot }),
      onToast: (message) => this.bridge.toast(message),
      onFever: (active) => this.bridge.setFever(active),
    });
    window.addEventListener("keydown", this.onKey);
    window.addEventListener("pointerdown", this.unlockAudio, { once: true });
  }

  start(): void {
    this.mode = "title";
    this.shell.showTitle(loadSave());
  }

  handleCommand(command: UiToGameCommand): void {
    switch (command.type) {
      case "START_DAY":
        this.save.day = this.clampDay(command.day);
        this.save.checkpoint = "brief";
        writeSave(this.save);
        this.beginShift();
        break;
      case "SET_PAUSED":
        if (command.paused) this.pause();
        else this.resume();
        break;
      case "RETRY_SHIFT":
        this.beginShift();
        break;
      case "BUY_UPGRADE":
        this.buy(command.upgradeId);
        break;
    }
  }

  newGame(): void {
    const existing = loadSave();
    const start = () => {
      this.save = freshSave();
      this.save.muted = this.audio.isMuted;
      writeSave(this.save);
      this.showBrief();
    };
    if (existing) {
      this.shell.confirm("Start a new 5-day run? The saved campaign will be replaced.", "New game", start);
      return;
    }
    start();
  }

  continueGame(): void {
    const saved = loadSave();
    if (!saved) {
      this.newGame();
      return;
    }
    this.save = saved;
    this.audio.setMuted(saved.muted);
    this.shell.setMuted(saved.muted);
    if (saved.checkpoint === "shop") this.openShop();
    else if (saved.checkpoint === "victory") this.openVictory();
    else this.showBrief();
  }

  showBrief(): void {
    this.mode = "brief";
    this.scene.setPaused(true);
    this.shell.showBrief(this.save);
  }

  beginShift(): void {
    this.audio.unlock();
    this.audio.startMusic();
    this.save.checkpoint = "brief";
    this.save.muted = this.audio.isMuted;
    writeSave(this.save);
    this.mode = "play";
    this.shell.setMuted(this.audio.isMuted);
    this.shell.showPlay();
    this.scene.scene.restart({
      playing: true,
      day: this.save.day,
      upgrades: [...this.save.upgrades],
      bankPesos: this.save.bankPesos,
    });
  }

  pause(): void {
    if (this.mode !== "play") return;
    this.mode = "pause";
    this.scene.setPaused(true);
    this.shell.showPause();
  }

  resume(): void {
    if (this.mode !== "pause" && this.mode !== "help") return;
    this.mode = "play";
    this.scene.setPaused(false);
    this.shell.showPlay();
  }

  help(): void {
    this.helpReturn = this.mode === "pause" ? "pause" : "title";
    this.mode = "help";
    this.shell.showHelp();
  }

  helpBack(): void {
    if (this.helpReturn === "pause") {
      this.mode = "pause";
      this.shell.showPause();
      return;
    }
    this.toTitle();
  }

  toggleMute(): void {
    const muted = this.audio.toggleMuted();
    this.save.muted = muted;
    if (loadSave()) writeSave(this.save);
    this.shell.setMuted(muted);
    if (!muted) {
      this.audio.unlock();
      this.audio.startMusic();
    }
  }

  restartDay(): void {
    this.shell.confirm("Restart this day? Today's pesos will be lost.", "Restart", () => this.beginShift());
  }

  quitToTitle(): void {
    this.scene.setPaused(true);
    this.toTitle();
  }

  buy(id: string): void {
    if (this.save.upgrades.includes(id)) return;
    const upgrade = this.shopUpgrade(id);
    if (!upgrade || this.save.bankPesos < upgrade.costPesos) return;
    this.save.bankPesos -= upgrade.costPesos;
    this.save.upgrades.push(id);
    this.save.checkpoint = "shop";
    writeSave(this.save);
    this.audio.play("cash");
    this.shell.showShop(this.save);
  }

  advanceFromScore(): void {
    const report = this.lastReport;
    if (!report) return;
    if (!report.passed) {
      this.mode = "gameover";
      this.shell.showGameOver(report);
      return;
    }
    if (report.day >= 5) this.openVictory();
    else this.openShop();
  }

  leaveShop(): void {
    if (this.save.day >= 5) {
      this.openVictory();
      return;
    }
    this.save.day = this.clampDay(this.save.day + 1);
    this.save.checkpoint = "brief";
    writeSave(this.save);
    this.showBrief();
  }

  playAgain(): void {
    this.shell.confirm("Start the five days over from a soft opening?", "Play again", () => {
      clearSave();
      this.save = freshSave();
      this.save.muted = this.audio.isMuted;
      writeSave(this.save);
      this.showBrief();
    });
  }

  dispose(): void {
    window.removeEventListener("keydown", this.onKey);
    window.removeEventListener("pointerdown", this.unlockAudio);
    this.audio.dispose();
  }

  private handleShiftEnd(report: ShiftReport): void {
    this.lastReport = report;
    this.bridge.emit({
      type: "SHIFT_END",
      passed: report.passed,
      stars: report.stars,
      pesos: report.pesos,
      report,
    });
    this.audio.play(report.passed ? "cash" : "walkout");
    if (report.passed) {
      this.save.bankPesos += report.pesos;
      this.save.dayStars[report.day - 1] = report.stars;
      this.save.lifetimeTips += report.tips;
      this.save.lifetimeDishes += report.dishesServed;
      this.save.lifetimeWalkouts += report.walkouts;
      this.save.bestCombo = Math.max(this.save.bestCombo, report.maxCombo);
      this.save.checkpoint = report.day >= 5 ? "victory" : "shop";
      writeSave(this.save);
    } else {
      this.save.checkpoint = "brief";
      writeSave(this.save);
    }
    this.mode = "score";
    this.shell.showScore(report);
  }

  private openShop(): void {
    this.mode = "shop";
    this.save.checkpoint = "shop";
    writeSave(this.save);
    this.shell.showShop(this.save);
  }

  private openVictory(): void {
    this.mode = "victory";
    this.save.checkpoint = "victory";
    writeSave(this.save);
    this.shell.showVictory(this.save);
  }

  private toTitle(): void {
    this.mode = "title";
    this.shell.showTitle(loadSave());
  }

  private shopUpgrade(id: string): { costPesos: number } | undefined {
    return SHOP_UPGRADES.find((upgrade) => upgrade.id === id);
  }

  private clampDay(day: number): CampaignSave["day"] {
    if (day <= 1) return 1;
    if (day >= 5) return 5;
    return day as CampaignSave["day"];
  }

  private readonly unlockAudio = (): void => {
    this.audio.unlock();
  };

  private readonly onKey = (event: KeyboardEvent): void => {
    if (event.key === "m" || event.key === "M") {
      this.toggleMute();
      return;
    }
    if (event.key !== "Escape") return;
    if (this.mode === "play") this.pause();
    else if (this.mode === "pause") this.resume();
    else if (this.mode === "help") this.helpBack();
  };
}
