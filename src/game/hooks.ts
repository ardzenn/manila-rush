import type { AudioSystem } from "../systems/AudioSystem";
import type { HudSnapshot, ShiftReport } from "../types/game";

export interface SceneHooks {
  audio: AudioSystem;
  getBank(): number;
  onShiftEnd(report: ShiftReport): void;
  onHud(snapshot: HudSnapshot): void;
  onToast(message: string): void;
  onFever(active: boolean): void;
}
