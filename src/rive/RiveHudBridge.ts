import { Alignment, Fit, Layout, Rive, type StateMachineInput } from "@rive-app/webgl2";
import { MENU_DISHES } from "../data/menu";
import type { GameToUiEvent, HudSnapshot, UiToGameCommand } from "../types/game";

export interface RiveHudBridgeOptions {
  canvas: HTMLCanvasElement | null;
  rivAssetPath?: string;
  stateMachineName?: string;
  onCommand?: (command: UiToGameCommand) => void;
}

/**
 * Typed Phaser 4 <-> Rive (@rive-app/webgl2) HUD & hero-moment bridge.
 *
 * Uses a single shared Rive WebGL2 overlay canvas to stay well below browser
 * WebGL context limits (~16 in Chrome). When `public/assets/rive/hud.riv` is not
 * yet present, it falls back gracefully to the built-in HTML HUD without errors.
 */
export class RiveHudBridge {
  private readonly canvas: HTMLCanvasElement | null;
  private readonly rivAssetPath: string;
  private readonly stateMachineName: string;
  private readonly onCommand?: (command: UiToGameCommand) => void;

  private riveInstance: Rive | null = null;
  private inputs = new Map<string, StateMachineInput>();
  private riveReady = false;
  private toastTimer: number | null = null;

  constructor(options: RiveHudBridgeOptions) {
    this.canvas = options.canvas;
    this.rivAssetPath = options.rivAssetPath ?? "./assets/rive/hud.riv";
    this.stateMachineName = options.stateMachineName ?? "HUD_StateMachine";
    this.onCommand = options.onCommand;
  }

  async init(): Promise<void> {
    if (!this.canvas) return;

    // Probe whether hud.riv exists before initializing Rive WebGL2 so missing
    // placeholder assets never spam console errors in early prototyping.
    try {
      const response = await fetch(this.rivAssetPath, { method: "HEAD" });
      const contentType = response.headers.get("content-type") ?? "";
      if (!response.ok || contentType.includes("text/html")) {
        this.setFallbackStatus("HUD: DOM Fallback (add hud.riv)");
        return;
      }
    } catch {
      this.setFallbackStatus("HUD: DOM Fallback (add hud.riv)");
      return;
    }

    this.riveInstance = new Rive({
      src: this.rivAssetPath,
      canvas: this.canvas,
      autoplay: true,
      stateMachines: this.stateMachineName,
      layout: new Layout({
        fit: Fit.Layout,
        alignment: Alignment.TopCenter,
      }),
      onLoad: () => {
        this.riveReady = true;
        this.riveInstance?.resizeDrawingSurfaceToCanvas();
        const smInputs =
          this.riveInstance?.stateMachineInputs(this.stateMachineName) ?? [];
        for (const input of smInputs) {
          this.inputs.set(input.name, input);
        }
        this.setFallbackStatus("HUD: Rive WebGL2 Active");
      },
      onLoadError: () => {
        this.riveReady = false;
        this.setFallbackStatus("HUD: DOM Fallback (hud.riv load error)");
      },
    });
  }

  emit(event: GameToUiEvent): void {
    switch (event.type) {
      case "HUD_SYNC":
        this.syncHud(event.payload);
        break;
      case "COMBO_POP":
        this.fireTrigger("onComboPop");
        this.showToast(`${event.count}x COMBO! +₱${event.bonusPesos}`);
        break;
      case "DISH_SERVED_HERO": {
        this.fireTrigger("onDishServed");
        const dishName = MENU_DISHES[event.dishId].name;
        this.showToast(
          event.perfect ? `Served ${dishName}!` : `Served ${dishName} (overcooked)`
        );
        break;
      }
      case "SHIFT_END":
        this.fireTrigger("onShiftEnd");
        this.showToast(
          event.passed
            ? `Shift Complete! ${"★".repeat(event.stars)} — ₱${event.pesos}`
            : `Shift Ended — ₱${event.pesos}`
        );
        break;
    }
  }

  /**
   * Forward button commands triggered by Rive menus/HUD back into Phaser 4.
   */
  dispatchCommand(command: UiToGameCommand): void {
    this.onCommand?.(command);
  }

  destroy(): void {
    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
    }
    this.riveInstance?.cleanup();
    this.riveInstance = null;
    this.inputs.clear();
    this.riveReady = false;
  }

  private syncHud(snapshot: HudSnapshot): void {
    if (this.riveReady) {
      this.setNumber("day", snapshot.day);
      this.setNumber("timeRemainingSec", snapshot.timeRemainingSec);
      this.setNumber("pesos", snapshot.pesos);
      this.setNumber("walkoutStrikes", snapshot.walkoutStrikes);
      this.setNumber("comboCount", snapshot.comboCount);
      this.setBoolean("feverActive", snapshot.feverActive);
      const waveIndex =
        snapshot.rushWave === "fiesta" ? 2 : snapshot.rushWave === "lunch" ? 1 : 0;
      this.setNumber("rushWaveIndex", waveIndex);
    }

    // Keep fallback DOM HUD synchronized so the prototype is always legible
    const mins = Math.floor(snapshot.timeRemainingSec / 60);
    const secs = String(snapshot.timeRemainingSec % 60).padStart(2, "0");

    this.setText("hud-day", `Day ${snapshot.day}`);
    this.setText("hud-clock", `${mins}:${secs}`);
    this.setText("hud-pesos", `₱${snapshot.pesos} / ₱${snapshot.quotaStars[0]}`);
    this.setText("hud-strikes", `Strikes: ${snapshot.walkoutStrikes}/3`);

    const comboEl = document.getElementById("hud-combo");
    if (comboEl) {
      comboEl.textContent = snapshot.feverActive
        ? `FEVER! ${snapshot.comboCount}x`
        : `Combo: ${snapshot.comboCount}x`;
      comboEl.classList.toggle("fever", snapshot.feverActive);
    }
  }

  private setNumber(name: string, value: number): void {
    const input = this.inputs.get(name);
    if (input) input.value = value;
  }

  private setBoolean(name: string, value: boolean): void {
    const input = this.inputs.get(name);
    if (input) input.value = value;
  }

  private fireTrigger(name: string): void {
    const input = this.inputs.get(name);
    if (input && typeof input.fire === "function") {
      input.fire();
    }
  }

  private setText(id: string, text: string): void {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  }

  private setFallbackStatus(status: string): void {
    this.setText("hud-rive-mode", status);
  }

  private showToast(message: string): void {
    const toast = document.getElementById("hud-toast");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("visible");
    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
    }
    this.toastTimer = window.setTimeout(() => {
      toast.classList.remove("visible");
    }, 1800);
  }
}
