import Phaser from "phaser";
import { RiveHudBridge } from "./rive/RiveHudBridge";
import { KitchenScene } from "./scenes/KitchenScene";

const kitchenScene = new KitchenScene();

const hudCanvas = document.getElementById("rive-hud-canvas") as HTMLCanvasElement | null;
const hudBridge = new RiveHudBridge({
  canvas: hudCanvas,
  rivAssetPath: "./assets/rive/hud.riv",
  stateMachineName: "HUD_StateMachine",
  onCommand: (command) => {
    switch (command.type) {
      case "START_DAY":
        kitchenScene.startDay(command.day);
        break;
      case "SET_PAUSED":
        kitchenScene.setPaused(command.paused);
        break;
      case "RETRY_SHIFT":
        kitchenScene.startDay(1);
        break;
      case "BUY_UPGRADE":
        // Upgrade shop hook for between-day Rive overlay
        break;
    }
  },
});

kitchenScene.setHudBridge(hudBridge);
void hudBridge.init();

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: "game-root",
  width: 1280,
  height: 720,
  backgroundColor: "#1e1612",
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [kitchenScene],
};

const game = new Phaser.Game(config);

// Clean up shared Rive overlay if Vite HMR reloads the entry module
if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    hudBridge.destroy();
    game.destroy(true);
  });
}
