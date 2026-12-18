import { Alignment, Fit, Layout, Rive, type StateMachineInput } from "@rive-app/webgl2";
import { MENU_DISHES } from "../data/menu";
import { renderNenaDataUrl, type NenaPose } from "../graphics/animeCharacters";
import type { GameToUiEvent, HudSnapshot, UiToGameCommand } from "../types/game";
import { escapeHtml, formatClock, formatPeso } from "../utils/format";

export interface RiveHudBridgeOptions {
  canvas: HTMLCanvasElement | null;
  rivAssetPath?: string;
  stateMachineName?: string;
  onCommand?: (command: UiToGameCommand) => void;
}

/**
 * Typed Phaser <-> Rive (@rive-app/webgl2) overlay bridge.
 * One shared WebGL2 canvas stays under the browser's context cap.
 * When `hud.riv` is absent, the animated DOM HUD remains the playable interface.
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
  private toastQueue: string[] = [];
  private toastActive = false;
  private lastAvatarPose: NenaPose | "" = "";

  constructor(options: RiveHudBridgeOptions) {
    this.canvas = options.canvas;
    this.rivAssetPath = options.rivAssetPath ?? "./assets/rive/hud.riv";
    this.stateMachineName = options.stateMachineName ?? "HUD_StateMachine";
    this.onCommand = options.onCommand;
  }

  async init(): Promise<void> {
    if (!this.canvas) return;
    // A missing hud.riv would 404 in the console. Load Rive only when the page
    // declares the asset is really there: <html data-rive-hud="present">.
    const hudDeclared = document.documentElement.dataset.riveHud === "present";
    if (!hudDeclared) {
      this.setFallbackStatus("Rive WebGL2 Ready · Anime HUD");
      return;
    }
    try {
      const response = await fetch(this.rivAssetPath, { method: "HEAD" });
      const contentType = response.headers.get("content-type") ?? "";
      if (!response.ok || contentType.includes("text/html")) {
        this.setFallbackStatus("Rive WebGL2 Ready · Anime HUD");
        return;
      }
    } catch {
      this.setFallbackStatus("Rive WebGL2 Ready · Anime HUD");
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
        const smInputs = this.riveInstance?.stateMachineInputs(this.stateMachineName) ?? [];
        for (const input of smInputs) this.inputs.set(input.name, input);
        this.setFallbackStatus("Rive WebGL2 linked");
      },
      onLoadError: () => {
        this.riveReady = false;
        this.setFallbackStatus("Rive WebGL2 Ready · Anime HUD");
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
        this.toast(`${event.count}× combo +₱${event.bonusPesos}`);
        break;
      case "DISH_SERVED_HERO": {
        this.fireTrigger("onDishServed");
        const dishName = MENU_DISHES[event.dishId].name;
        this.toast(event.perfect ? `Served ${dishName}` : `Served ${dishName} (overcooked)`);
        break;
      }
      case "SHIFT_END":
        this.fireTrigger("onShiftEnd");
        break;
    }
  }

  toast(message: string): void {
    this.toastQueue.push(message);
    if (this.toastQueue.length > 4) this.toastQueue.shift();
    this.pumpToast();
  }

  setFever(active: boolean): void {
    document.body.classList.toggle("fever", active);
    document.getElementById("fever-banner")?.classList.toggle("show", active);
    if (active) this.fireTrigger("onComboPop");
  }

  dispatchCommand(command: UiToGameCommand): void {
    this.onCommand?.(command);
  }

  destroy(): void {
    if (this.toastTimer !== null) window.clearTimeout(this.toastTimer);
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
      const waveIndex = snapshot.rushWave === "fiesta" ? 2 : snapshot.rushWave === "lunch" ? 1 : 0;
      this.setNumber("rushWaveIndex", waveIndex);
    }

    this.setText("hud-day", `Day ${snapshot.day}`);
    this.setText("hud-theme", snapshot.theme);
    this.setText("hud-clock", formatClock(snapshot.timeRemainingSec));
    this.setText("hud-pesos", `${formatPeso(snapshot.pesos)} today`);
    this.setText("hud-bank", `Bank ${formatPeso(snapshot.bankPesos)}`);
    this.setText("hud-hint", snapshot.hint);
    this.setText("hud-status", snapshot.statusLine);

    const clock = document.getElementById("hud-clock");
    clock?.classList.toggle("danger", snapshot.timeRemainingSec <= 15);

    const combo = document.getElementById("hud-combo");
    if (combo) {
      const label = snapshot.comboAction ? snapshot.comboAction : "chain";
      combo.textContent = snapshot.feverActive
        ? `FEVER ${snapshot.comboCount}×`
        : snapshot.comboCount > 0
          ? `${snapshot.comboCount}× ${label}`
          : "Combo";
      combo.classList.toggle("fever", snapshot.feverActive);
    }

    const hearts = document.querySelectorAll<HTMLElement>("#hud-hearts .heart");
    hearts.forEach((heart, index) => {
      heart.classList.toggle("on", index < 3 - snapshot.walkoutStrikes);
    });

    const max = Math.max(1, snapshot.quotaStars[2]);
    const fill = document.getElementById("hud-quota-fill");
    if (fill) {
      const pct = Math.max(0, Math.min(100, (snapshot.pesos / max) * 100));
      fill.style.width = `${pct}%`;
      fill.classList.toggle("full", snapshot.pesos >= snapshot.quotaStars[2]);
    }
    snapshot.quotaStars.forEach((quota, index) => {
      const mark = document.getElementById(`hud-mark-${index + 1}`);
      if (!mark) return;
      mark.style.left = `${(quota / max) * 100}%`;
      mark.classList.toggle("met", snapshot.pesos >= quota);
      mark.textContent = `${index + 1}★`;
    });

    const orders = document.getElementById("hud-orders");
    if (orders) {
      orders.innerHTML =
        snapshot.orders.length === 0
          ? `<span class="order-chip quiet">No open orders</span>`
          : snapshot.orders
              .map(
                (order) =>
                  `<span class="order-chip${order.urgent ? " urgent" : ""}">T${order.tableId} ${escapeHtml(order.label)}</span>`
              )
              .join("");
    }

    const tray = document.getElementById("hud-tray");
    if (tray) {
      const slots = [0, 1].map((index) => snapshot.tray[index]);
      tray.innerHTML = slots
        .map((slot) => {
          if (!slot) return `<span class="tray-slot empty">Empty hand</span>`;
          const klass = slot.spoiled ? "spoiled" : slot.warn ? "warn" : "";
          return `<span class="tray-slot ${klass}" style="--dish:${escapeHtml(slot.color)}">${escapeHtml(slot.name)}</span>`;
        })
        .join("");
    }

    document.body.classList.toggle("fever", snapshot.feverActive);
    document.getElementById("fever-banner")?.classList.toggle("show", snapshot.feverActive);
    const nextPose: NenaPose =
      snapshot.feverActive || snapshot.comboCount >= 3
        ? "happy"
        : snapshot.walkoutStrikes >= 2
          ? "flustered"
          : snapshot.tray.length > 0
            ? "serve"
            : "idle";
    if (nextPose !== this.lastAvatarPose) {
      this.lastAvatarPose = nextPose;
      const avatar = document.getElementById("hud-nena-avatar") as HTMLImageElement | null;
      if (avatar) avatar.src = renderNenaDataUrl(nextPose);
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
    if (input && typeof input.fire === "function") input.fire();
  }

  private setText(id: string, text: string): void {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  }

  private setFallbackStatus(status: string): void {
    this.setText("hud-rive-mode", status);
  }

  private pumpToast(): void {
    if (this.toastActive || this.toastQueue.length === 0) return;
    const message = this.toastQueue.shift();
    const toast = document.getElementById("hud-toast");
    if (!toast || !message) return;
    toast.textContent = message;
    toast.classList.add("visible");
    this.toastActive = true;
    if (this.toastTimer !== null) window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      toast.classList.remove("visible");
      this.toastActive = false;
      this.pumpToast();
    }, 1100);
  }
}
