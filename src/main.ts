import "@fontsource/lilita-one/latin-400.css";
import { startStall } from "./street/stall";

startStall().catch(error => {
  console.error(error);
  document.getElementById("app")!.innerHTML =
    '<div class="load-street">Manila Rush needs WebGL 2. Enable graphics acceleration in your browser and reload.</div>';
});
