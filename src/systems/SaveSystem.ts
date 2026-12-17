import { SHOP_UPGRADES } from "../data/days";

export type CampaignCheckpoint = "brief" | "shop" | "victory";

export interface CampaignSave {
  version: 1;
  day: 1 | 2 | 3 | 4 | 5;
  bankPesos: number;
  upgrades: string[];
  dayStars: [number, number, number, number, number];
  checkpoint: CampaignCheckpoint;
  muted: boolean;
  lifetimeTips: number;
  lifetimeDishes: number;
  lifetimeWalkouts: number;
  bestCombo: number;
}

const STORAGE_KEY = "manila-rush-save-v1";
const UPGRADE_IDS = new Set(SHOP_UPGRADES.map((upgrade) => upgrade.id));

export function freshSave(): CampaignSave {
  return {
    version: 1,
    day: 1,
    bankPesos: 0,
    upgrades: [],
    dayStars: [0, 0, 0, 0, 0],
    checkpoint: "brief",
    muted: false,
    lifetimeTips: 0,
    lifetimeDishes: 0,
    lifetimeWalkouts: 0,
    bestCombo: 0,
  };
}

export function loadSave(): CampaignSave | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CampaignSave>;
    if (parsed.version !== 1) return null;
    const day = parsed.day;
    if (day !== 1 && day !== 2 && day !== 3 && day !== 4 && day !== 5) return null;
    const stars = Array.isArray(parsed.dayStars) ? parsed.dayStars.slice(0, 5) : [];
    while (stars.length < 5) stars.push(0);
    const checkpoint: CampaignCheckpoint =
      parsed.checkpoint === "shop" || parsed.checkpoint === "victory" ? parsed.checkpoint : "brief";
    return {
      version: 1,
      day,
      bankPesos: Math.max(0, Math.round(Number(parsed.bankPesos) || 0)),
      upgrades: (parsed.upgrades ?? []).filter((id): id is string => typeof id === "string" && UPGRADE_IDS.has(id)),
      dayStars: [0, 1, 2, 3, 4].map((index) => {
        const value = Math.round(Number(stars[index]) || 0);
        return value < 0 ? 0 : value > 3 ? 3 : value;
      }) as CampaignSave["dayStars"],
      checkpoint,
      muted: Boolean(parsed.muted),
      lifetimeTips: Math.max(0, Math.round(Number(parsed.lifetimeTips) || 0)),
      lifetimeDishes: Math.max(0, Math.round(Number(parsed.lifetimeDishes) || 0)),
      lifetimeWalkouts: Math.max(0, Math.round(Number(parsed.lifetimeWalkouts) || 0)),
      bestCombo: Math.max(0, Math.round(Number(parsed.bestCombo) || 0)),
    };
  } catch {
    return null;
  }
}

export function writeSave(save: CampaignSave): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
}

export function clearSave(): void {
  localStorage.removeItem(STORAGE_KEY);
}

export function hasSave(): boolean {
  return loadSave() !== null;
}
