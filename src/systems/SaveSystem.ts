import { SHOP_UPGRADES } from "../data/days";

export type CampaignCheckpoint = "brief" | "shop";

export interface CampaignSave {
  version: 1;
  day: number;
  bankPesos: number;
  upgrades: string[];
  dayStars: number[];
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
    dayStars: [],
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
    const parsed = JSON.parse(raw) as Partial<Omit<CampaignSave, "checkpoint">> & { checkpoint?: string };
    if (parsed.version !== 1) return null;
    const day = parsed.day;
    if (typeof day !== "number" || !Number.isSafeInteger(day) || day < 1) return null;
    // Completed legacy campaigns resume in the shop before the first district.
    const checkpoint = parsed.checkpoint === "shop" || parsed.checkpoint === "victory" ? "shop" : "brief";
    const stars = Array.isArray(parsed.dayStars) ? parsed.dayStars.slice(0, day) : [];
    return {
      version: 1,
      day,
      bankPesos: Math.max(0, Math.round(Number(parsed.bankPesos) || 0)),
      upgrades: (parsed.upgrades ?? []).filter((id): id is string => typeof id === "string" && UPGRADE_IDS.has(id)),
      dayStars: stars.map((star) => {
        const value = Math.round(Number(star) || 0);
        return value < 0 ? 0 : value > 3 ? 3 : value;
      }),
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
