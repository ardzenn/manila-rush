import "@fontsource/lilita-one/latin-400.css";
import Phaser from "phaser";
import { GameDirector } from "./game/director";
import { KitchenScene } from "./scenes/KitchenScene";
import { RiveHudBridge } from "./rive/RiveHudBridge";
import { GameShell } from "./ui/GameShell";
import { mountPreviewGallery, type PreviewMode } from "./ui/PreviewGallery";

const previewParam = new URLSearchParams(window.location.search).get("preview");
if (previewParam === "aling-nena" || previewParam === "npcs" || previewParam === "dishes") {
  mountPreviewGallery(previewParam as PreviewMode);
} else {
  const kitchenScene = new KitchenScene();
  const hudCanvas = document.getElementById("rive-hud-canvas") as HTMLCanvasElement | null;

  const bridge = new RiveHudBridge({
    canvas: hudCanvas,
    rivAssetPath: "./assets/rive/hud.riv",
    stateMachineName: "HUD_StateMachine",
    onCommand: (command) => director.handleCommand(command),
  });

  const shell = new GameShell({
    onNewGame: () => director.newGame(),
    onContinue: () => director.continueGame(),
    onHelp: () => director.help(),
    onHelpBack: () => director.helpBack(),
    onStartShift: () => director.beginShift(),
    onBriefMenu: () => director.quitToTitle(),
    onScoreNext: () => director.advanceFromScore(),
    onScoreMenu: () => director.quitToTitle(),
    onBuy: (id) => director.buy(id),
    onShopNext: () => director.leaveShop(),
    onVictoryAgain: () => director.playAgain(),
    onVictoryMenu: () => director.quitToTitle(),
    onRetry: () => director.beginShift(),
    onOverMenu: () => director.quitToTitle(),
    onPause: () => director.pause(),
    onResume: () => director.resume(),
    onRestart: () => director.restartDay(),
    onQuit: () => director.quitToTitle(),
    onToggleMute: () => director.toggleMute(),
  });

  const director = new GameDirector(kitchenScene, bridge, shell);
  void bridge.init();
  director.start();

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: "game-root",
    width: 1280,
    height: 720,
    backgroundColor: "#231815",
    banner: false,
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    scene: [kitchenScene],
  });

  if (import.meta.env.DEV) {
    const devWindow = window as unknown as { __MANILA__?: unknown };
    devWindow.__MANILA__ = { game, director, scene: kitchenScene };
  }

  if (import.meta.hot) {
    import.meta.hot.dispose(() => {
      director.dispose();
      bridge.destroy();
      game.destroy(true);
    });
  }
}
