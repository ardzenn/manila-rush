import { CUSTOMER_ARCHETYPES } from "../data/customers";
import { MENU_DISHES } from "../data/menu";
import {
  renderNenaDataUrl,
  renderNpcDataUrl,
  type NenaPose,
  type NpcMood,
} from "../graphics/animeCharacters";
import { renderDirtyPlateDataUrl, renderDishDataUrl } from "../graphics/animeFood";
import type { CustomerArchetypeId, DishId } from "../types/game";
import { formatPeso } from "../utils/format";

export type PreviewMode = "aling-nena" | "npcs" | "dishes";

export function mountPreviewGallery(mode: PreviewMode): void {
  const app = document.getElementById("app");
  if (!app) return;
  document.documentElement.style.overflow = "auto";
  document.documentElement.style.height = "auto";
  document.body.style.overflow = "auto";
  document.body.style.height = "auto";
  app.style.height = "auto";
  app.style.minHeight = "100vh";
  document.body.style.background = "linear-gradient(180deg, #fff8eb 0%, #fed7aa 100%)";

  let title = "";
  let subtitle = "";
  let bodyHtml = "";

  if (mode === "aling-nena") {
    title = "Aling Nena · Motion studies";
    subtitle = "Watch the walk cycle, kitchen gestures and serving stride side by side.";
    const poses: { pose: NenaPose; label: string; desc: string }[] = [
      { pose: "idle", label: "Idle", desc: "Warm carinderia welcome" },
      { pose: "walk_a", label: "Walking", desc: "Four-frame stride" },
      { pose: "work", label: "At the stove", desc: "Spoon and wrist action" },
      { pose: "serve", label: "Serving Tray", desc: "Balancing the tray" },
      { pose: "happy", label: "Happy / Fever", desc: "Sabay serve & combo cheer" },
      { pose: "flustered", label: "Flustered", desc: "Burnt dish / walk-out sweatdrop" },
    ];
    bodyHtml = `<div class="pv-grid-3">${poses
      .map(
        (p) => `<div class="pv-card">
          <div class="pv-stage"><img data-pose="${p.pose}" src="${renderNenaDataUrl(p.pose)}" alt="${p.label}" /></div>
          <div class="pv-name">${p.label}</div>
          <div class="pv-meta">${p.desc}</div>
        </div>`
      )
      .join("")}</div>`;
  } else if (mode === "npcs") {
    title = "Barangay Regulars · Cast sheet";
    subtitle = "Distinct Philippine outfits & expressive anime mood states (Happy, Eating, Stressed Sweatdrop, Angry Vein)";
    const archetypes: CustomerArchetypeId[] = [
      "estudyante",
      "jeepney_driver",
      "office_worker",
      "tita_lola",
      "balikbayan",
    ];
    const moods: { mood: NpcMood; label: string }[] = [
      { mood: "happy", label: "Happy" },
      { mood: "eating", label: "Eating" },
      { mood: "stressed", label: "Stressed" },
      { mood: "angry", label: "Angry" },
    ];
    bodyHtml = `<div class="pv-npc-list">${archetypes
      .map((arch) => {
        const def = CUSTOMER_ARCHETYPES[arch];
        return `<div class="pv-npc-row">
          <div class="pv-npc-info">
            <div class="pv-name">${def.name}</div>
            <div class="pv-meta">Unlocks Day ${def.unlockDay} · ${def.maxHearts}♥ · ${def.quirkSummary}</div>
          </div>
          <div class="pv-moods">${moods
            .map(
              (m) => `<div class="pv-mood-cell">
                <img src="${renderNpcDataUrl(arch, m.mood)}" alt="${def.name} ${m.label}" />
                <span>${m.label}</span>
              </div>`
            )
            .join("")}</div>
        </div>`;
      })
      .join("")}</div>`;
  } else {
    title = "Manila Rush Menu — 8 Anime Filipino Dishes & States";
    subtitle = "Glossy cel-shaded Philippine dishes with steam, sparkles, plus Overcooked, Burnt, Melting Halo-Halo & Dirty Plate states";
    const dishes: DishId[] = [
      "tapsilog",
      "sagot_gulaman",
      "pork_adobo",
      "lumpiang_shanghai",
      "pancit_canton",
      "sinigang_na_baboy",
      "pork_bbq",
      "halo_halo",
    ];
    const dishCards = dishes
      .map((id) => {
        const d = MENU_DISHES[id];
        return `<div class="pv-card">
          <div class="pv-stage pv-dish"><img src="${renderDishDataUrl(id, "perfect")}" alt="${d.name}" /></div>
          <div class="pv-name">${d.name}</div>
          <div class="pv-meta">Day ${d.unlockDay} · ${formatPeso(d.pricePesos)}${d.requiresRiceBase ? " · Rice Base" : ""}</div>
        </div>`;
      })
      .join("");
    const stateCards = `
      <div class="pv-card pv-state">
        <div class="pv-stage pv-dish"><img src="${renderDishDataUrl("pork_adobo", "overcooked")}" alt="Overcooked" /></div>
        <div class="pv-name">Overcooked State</div>
        <div class="pv-meta">Scorched amber glaze &amp; smoke</div>
      </div>
      <div class="pv-card pv-state">
        <div class="pv-stage pv-dish"><img src="${renderDishDataUrl("tapsilog", "burnt")}" alt="Burnt" /></div>
        <div class="pv-name">Burnt State</div>
        <div class="pv-meta">Charred — dump at Basurahan (−₱20)</div>
      </div>
      <div class="pv-card pv-state">
        <div class="pv-stage pv-dish"><img src="${renderDishDataUrl("halo_halo", "burnt")}" alt="Melted Halo-Halo" /></div>
        <div class="pv-name">Melted Halo-Halo</div>
        <div class="pv-meta">Slumped ube slush after 8s hold</div>
      </div>
      <div class="pv-card pv-state">
        <div class="pv-stage pv-dish"><img src="${renderDirtyPlateDataUrl()}" alt="Dirty Plate" /></div>
        <div class="pv-name">Dirty Plate</div>
        <div class="pv-meta">Needs bussing before next guest</div>
      </div>`;
    bodyHtml = `<div class="pv-grid-4">${dishCards}${stateCards}</div>`;
  }

  app.innerHTML = `
    <style>
      .pv-wrap {
        max-width: 1240px;
        margin: 0 auto;
        padding: 18px 24px 24px;
        font-family: "Fredoka", "Trebuchet MS", "Segoe UI", sans-serif;
        color: #231815;
      }
      .pv-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 14px 22px;
        border-radius: 20px;
        background: #fffaf0;
        border: 4px solid #231815;
        box-shadow: 0 6px 0 #231815;
        margin-bottom: 16px;
        position: relative;
        overflow: hidden;
      }
      .pv-header::before {
        content: "";
        position: absolute;
        top: 0; left: 0; right: 0; height: 9px;
        background: repeating-linear-gradient(90deg, #ef4444 0 24px, #facc15 24px 48px, #0ea5e9 48px 72px, #ec4899 72px 96px, #22c55e 96px 120px);
        border-bottom: 2.5px solid #231815;
      }
      .pv-header h1 { margin: 6px 0 2px; font-size: 26px; color: #dc2626; }
      .pv-header p { margin: 0; font-size: 13.5px; color: #573628; font-weight: 600; }
      .pv-badge {
        padding: 6px 14px;
        border-radius: 999px;
        background: #facc15;
        border: 3px solid #231815;
        font-weight: 900;
        font-size: 13px;
        white-space: nowrap;
      }
      .pv-grid-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; }
      .pv-grid-4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; }
      .pv-card {
        background: #fffaf0;
        border: 3.5px solid #231815;
        border-radius: 18px;
        padding: 10px 12px 12px;
        box-shadow: 0 5px 0 #231815;
        text-align: center;
      }
      .pv-card.pv-state { background: #fef2f2; }
      .pv-stage {
        height: 185px;
        border-radius: 14px;
        background: radial-gradient(circle at 50% 45%, #fef08a 0%, #fed7aa 100%);
        border: 2.5px solid #231815;
        display: flex;
        align-items: center;
        justify-content: center;
        margin-bottom: 8px;
      }
      .pv-stage.pv-dish { height: 118px; background: radial-gradient(circle at 50% 50%, #ffffff 0%, #fef3c7 100%); }
      .pv-stage img { max-height: 92%; max-width: 92%; object-fit: contain; }
      .pv-name { font-weight: 900; font-size: 16px; }
      .pv-meta { font-size: 11.5px; color: #573628; font-weight: 700; margin-top: 2px; }
      .pv-npc-list { display: flex; flex-direction: column; gap: 8px; }
      .pv-npc-row {
        display: grid;
        grid-template-columns: 280px 1fr;
        gap: 12px;
        align-items: center;
        background: #fffaf0;
        border: 3.5px solid #231815;
        border-radius: 16px;
        padding: 6px 14px;
        box-shadow: 0 4px 0 #231815;
      }
      .pv-moods { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
      .pv-mood-cell {
        display: flex;
        flex-direction: column;
        align-items: center;
        padding: 3px 6px;
        border-radius: 12px;
        background: radial-gradient(circle at 50% 45%, #fef9c3, #fed7aa);
        border: 2px solid #231815;
      }
      .pv-mood-cell img { width: 72px; height: 80px; object-fit: contain; }
      .pv-mood-cell span { font-size: 11px; font-weight: 900; margin-top: -2px; }
      @media (max-width: 700px) {
        .pv-grid-3 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        .pv-header { flex-wrap: wrap; }
        .pv-npc-row { grid-template-columns: minmax(0, 1fr); }
        .pv-moods { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      }
    </style>
    <div class="pv-wrap">
      <header class="pv-header">
        <div>
          <h1>${title}</h1>
          <p>${subtitle}</p>
        </div>
        <div class="pv-badge">MANILA RUSH · STREET KITCHEN</div>
      </header>
      ${bodyHtml}
    </div>
  `;

  if (mode !== "aling-nena") return;
  const cycles: Partial<Record<NenaPose, NenaPose[]>> = {
    walk_a: ["walk_a", "walk_mid_a", "walk_b", "walk_mid_b"],
    serve: ["serve_a", "serve", "serve_b", "serve"],
    work: ["work", "work", "idle", "idle", "idle", "idle"],
  };
  const tracks = Object.entries(cycles).map(([pose, frames]) => ({
    img: app.querySelector<HTMLImageElement>(`img[data-pose="${pose}"]`)!,
    frames: frames.map(frame => renderNenaDataUrl(frame)),
  }));
  const toggle = document.createElement("button");
  app.querySelector(".pv-header")?.append(toggle);
  let timer: number | undefined;
  let frame = 0;
  function play(active: boolean) {
    window.clearInterval(timer);
    timer = undefined;
    toggle.textContent = active ? "Pause motion" : "Play motion";
    if (active) timer = window.setInterval(() => {
      frame++;
      for (const track of tracks) track.img.src = track.frames[frame % track.frames.length];
    }, 145);
  }
  toggle.onclick = () => play(timer === undefined);
  play(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
}
