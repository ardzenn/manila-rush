import { CUSTOMER_ARCHETYPES } from "../data/customers";
import { getDayConfig, SHOP_UPGRADES } from "../data/days";
import { MENU_DISHES } from "../data/menu";
import type { CampaignSave } from "../systems/SaveSystem";
import type { DishId, ShiftReport } from "../types/game";
import { renderNenaDataUrl, renderNpcDataUrl } from "../graphics/animeCharacters";
import { renderDishDataUrl } from "../graphics/animeFood";
import { escapeHtml, formatClock, formatPeso } from "../utils/format";

export interface ShellHandlers {
  onNewGame(): void;
  onContinue(): void;
  onHelp(): void;
  onHelpBack(): void;
  onStartShift(): void;
  onBriefMenu(): void;
  onScoreNext(): void;
  onScoreMenu(): void;
  onBuy(id: string): void;
  onShopNext(): void;
  onVictoryAgain(): void;
  onVictoryMenu(): void;
  onRetry(): void;
  onOverMenu(): void;
  onPause(): void;
  onResume(): void;
  onRestart(): void;
  onQuit(): void;
  onToggleMute(): void;
}

const SCREENS = ["title", "help", "brief", "score", "shop", "victory", "gameover", "pause"] as const;

export class GameShell {
  private confirmAction: (() => void) | null = null;

  constructor(private readonly handlers: ShellHandlers) {
    this.on("btn-new-game", () => handlers.onNewGame());
    this.on("btn-continue", () => handlers.onContinue());
    this.on("btn-help", () => handlers.onHelp());
    this.on("btn-help-back", () => handlers.onHelpBack());
    this.on("btn-start-shift", () => handlers.onStartShift());
    this.on("btn-brief-menu", () => handlers.onBriefMenu());
    this.on("btn-score-next", () => handlers.onScoreNext());
    this.on("btn-score-menu", () => handlers.onScoreMenu());
    this.on("btn-shop-next", () => handlers.onShopNext());
    this.on("btn-victory-again", () => handlers.onVictoryAgain());
    this.on("btn-victory-menu", () => handlers.onVictoryMenu());
    this.on("btn-over-retry", () => handlers.onRetry());
    this.on("btn-over-menu", () => handlers.onOverMenu());
    this.on("btn-pause-resume", () => handlers.onResume());
    this.on("btn-pause-help", () => handlers.onHelp());
    this.on("btn-pause-restart", () => handlers.onRestart());
    this.on("btn-pause-mute", () => handlers.onToggleMute());
    this.on("btn-pause-quit", () => handlers.onQuit());
    this.on("btn-hud-pause", () => handlers.onPause());
    this.on("btn-hud-mute", () => handlers.onToggleMute());
    this.on("btn-hud-restart", () => handlers.onRestart());
    this.on("btn-confirm-yes", () => {
      const action = this.confirmAction;
      this.closeConfirm();
      action?.();
    });
    this.on("btn-confirm-no", () => this.closeConfirm());
    this.hydrateAnimeArt();
  }

  private hydrateAnimeArt(): void {
    const heroImg = document.getElementById("title-nena-art") as HTMLImageElement | null;
    if (heroImg) heroImg.src = renderNenaDataUrl("serve");
    const hudAvatar = document.getElementById("hud-nena-avatar") as HTMLImageElement | null;
    if (hudAvatar) hudAvatar.src = renderNenaDataUrl("idle");
    const titleDishes = document.getElementById("title-dishes");
    if (titleDishes) {
      const showcase: DishId[] = ["tapsilog", "pork_adobo", "sinigang_na_baboy", "pork_bbq", "halo_halo"];
      titleDishes.innerHTML = showcase
        .map(
          (id) =>
            `<img class="title-dish-badge" src="${renderDishDataUrl(id, "perfect")}" alt="${escapeHtml(MENU_DISHES[id].name)}" title="${escapeHtml(MENU_DISHES[id].name)}" />`
        )
        .join("");
    }
  }

  showTitle(save: CampaignSave | null): void {
    this.show("title");
    const button = document.getElementById("btn-continue");
    if (!button) return;
    if (!save) {
      button.hidden = true;
      return;
    }
    button.hidden = false;
    const where =
      save.checkpoint === "shop" ? "shop" : save.checkpoint === "victory" ? "fiesta" : `Day ${save.day}`;
    button.textContent = `Continue · ${where} · ${formatPeso(save.bankPesos)}`;
  }

  showHelp(): void {
    this.show("help");
  }

  showBrief(save: CampaignSave): void {
    this.show("brief");
    const day = getDayConfig(save.day);
    this.text("brief-kicker", `Day ${day.day} · ${formatClock(day.shiftDurationSec)}`);
    this.text("brief-title", day.theme);
    this.text("brief-pacing", day.pacingNotes);
    this.text("brief-bank", `Carried bank ${formatPeso(save.bankPesos)}`);
    const unlocks = document.getElementById("brief-unlocks");
    if (unlocks) {
      const dishes = day.newDishUnlocks
        .map((id) => {
          const dish = MENU_DISHES[id];
          return `<div class="dish-pill"><img class="pill-art" src="${renderDishDataUrl(id, "perfect")}" alt="" />${escapeHtml(dish.name)} · ${formatPeso(dish.pricePesos)}</div>`;
        })
        .join("");
      const guests = Object.values(CUSTOMER_ARCHETYPES)
        .filter((guest) => guest.unlockDay === day.day)
        .map(
          (guest) =>
            `<div class="guest-pill"><img class="pill-art" src="${renderNpcDataUrl(guest.id, "happy")}" alt="" />${escapeHtml(guest.name)}</div>`
        )
        .join("");
      unlocks.innerHTML = dishes + guests;
    }
    const quota = document.getElementById("brief-quota");
    if (quota) {
      quota.innerHTML = day.quotaStars
        .map((amount, index) => `<div class="star-card"><strong>${"★".repeat(index + 1)}</strong>${formatPeso(amount)}</div>`)
        .join("");
    }
  }

  showPlay(): void {
    this.show(null);
    document.body.classList.add("playing");
  }

  showPause(): void {
    this.show("pause");
    document.body.classList.add("playing");
  }

  showScore(report: ShiftReport): void {
    this.show("score");
    this.text("score-kicker", `Day ${report.day} · ${report.theme}`);
    this.text("score-stars", "★".repeat(report.stars) + "☆".repeat(3 - report.stars));
    const title = report.passed ? `${report.stars}-star service` : report.reason === "strikes" ? "Three walk-outs" : "Under quota";
    this.text("score-title", title);
    const copy = report.passed
      ? `You plated ${formatPeso(report.pesos)} against a ${formatPeso(report.quota[0])} one-star line.`
      : report.reason === "strikes"
        ? "The carinderia closed early. Your bank and upgrades are still waiting."
        : `The bell rang at ${formatPeso(report.pesos)}. Day ${report.day} needs ${formatPeso(report.quota[0])}.`;
    this.text("score-copy", copy);
    const stats = document.getElementById("score-stats");
    if (stats) {
      const rows: [string, string][] = [
        ["Today", formatPeso(report.pesos)],
        ["Tips", formatPeso(report.tips)],
        ["Combo bonus", formatPeso(report.comboBonus)],
        ["Sabay serves", String(report.sabayCount)],
        ["Best chain", `${report.maxCombo}×`],
        ["Dishes", String(report.dishesServed)],
        ["Walk-outs", String(report.walkouts)],
        ["Dumped", String(report.trashCount)],
      ];
      stats.innerHTML = rows
        .map(([label, value]) => `<div><span>${label}</span><strong>${escapeHtml(value)}</strong></div>`)
        .join("");
    }
    const next = document.getElementById("btn-score-next");
    if (next) {
      next.textContent = !report.passed ? "See the damage" : report.day >= 5 ? "Fiesta night" : "Upgrade shop";
    }
  }

  showShop(save: CampaignSave): void {
    this.show("shop");
    this.text("shop-bank", `Bank ${formatPeso(save.bankPesos)}`);
    const grid = document.getElementById("shop-grid");
    if (!grid) return;
    grid.innerHTML = SHOP_UPGRADES.map((upgrade) => {
      const owned = save.upgrades.includes(upgrade.id);
      const afford = save.bankPesos >= upgrade.costPesos;
      return `<article class="upgrade${owned ? " owned" : ""}">
        <h3>${escapeHtml(upgrade.name)}</h3>
        <p>${escapeHtml(upgrade.description)}</p>
        <div class="cost">${owned ? "Owned" : formatPeso(upgrade.costPesos)}</div>
        <button type="button" data-buy="${escapeHtml(upgrade.id)}" ${owned || !afford ? "disabled" : ""}>${owned ? "In the kitchen" : afford ? "Buy" : "Too pricey"}</button>
      </article>`;
    }).join("");
    grid.querySelectorAll<HTMLButtonElement>("[data-buy]").forEach((button) => {
      button.addEventListener("click", () => {
        const id = button.dataset.buy;
        if (id) this.handlers.onBuy(id);
      });
    });
    const next = document.getElementById("btn-shop-next");
    if (next) next.textContent = save.day >= 5 ? "See the fiesta" : `Open Day ${save.day + 1}`;
  }

  showVictory(save: CampaignSave): void {
    this.show("victory");
    const stars = save.dayStars.reduce((sum, value) => sum + value, 0);
    this.text(
      "victory-copy",
      `${stars} of 15 stars. The bank closes at ${formatPeso(save.bankPesos)}. The barangay is full and the kawali can rest.`
    );
    const stats = document.getElementById("victory-stats");
    if (stats) {
      stats.innerHTML = [
        ["Stars", `${stars}/15`],
        ["Bank", formatPeso(save.bankPesos)],
        ["Tips", formatPeso(save.lifetimeTips)],
        ["Dishes", String(save.lifetimeDishes)],
        ["Walk-outs", String(save.lifetimeWalkouts)],
        ["Best chain", `${save.bestCombo}×`],
        ["Upgrades", String(save.upgrades.length)],
      ]
        .map(([label, value]) => `<div><span>${label}</span><strong>${escapeHtml(value)}</strong></div>`)
        .join("");
    }
  }

  showGameOver(report: ShiftReport): void {
    this.show("gameover");
    this.text("over-title", report.reason === "strikes" ? "Three strikes" : "Short of the quota");
    this.text(
      "over-copy",
      report.reason === "strikes"
        ? `Day ${report.day} ended when the third guest walked out. Retry with the same upgrades and bank.`
        : `Day ${report.day} finished at ${formatPeso(report.pesos)}. You need ${formatPeso(report.quota[0])} to open tomorrow.`
    );
  }

  setMuted(muted: boolean): void {
    const label = muted ? "Sound off" : "Sound on";
    for (const id of ["btn-hud-mute", "btn-pause-mute"]) {
      const button = document.getElementById(id);
      if (button) button.textContent = label;
    }
  }

  confirm(message: string, yesLabel: string, onYes: () => void): void {
    this.confirmAction = onYes;
    this.text("confirm-text", message);
    const yes = document.getElementById("btn-confirm-yes");
    if (yes) yes.textContent = yesLabel;
    document.getElementById("modal-confirm")?.classList.add("active");
  }

  private closeConfirm(): void {
    this.confirmAction = null;
    document.getElementById("modal-confirm")?.classList.remove("active");
  }

  private show(name: (typeof SCREENS)[number] | null): void {
    for (const screen of SCREENS) {
      document.getElementById(`screen-${screen}`)?.classList.toggle("active", screen === name);
    }
    document.body.classList.toggle("playing", name === null || name === "pause");
    if (name !== null && name !== "pause") document.body.classList.remove("fever");
  }

  private on(id: string, handler: () => void): void {
    document.getElementById(id)?.addEventListener("click", handler);
  }

  private text(id: string, value: string): void {
    const node = document.getElementById(id);
    if (node) node.textContent = value;
  }
}
