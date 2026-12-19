import "@fontsource/lilita-one/latin-400.css";

const query = new URLSearchParams(location.search);
if (query.has("classic") || query.has("preview")) {
  void import("./classic").then(() => {
    document.getElementById("street-link")?.addEventListener("click", () => location.assign("?merienda"));
  });
} else {
  document.getElementById("app")!.innerHTML = '<div class="load-street">Opening Manila Rush…</div>';
  const load = query.has("jeepney") ? import("./street/game").then(m => m.startStreet()) : import("./street/stall").then(m => m.startStall());
  void load.catch(error => {
    console.error(error);
    document.getElementById("app")!.innerHTML =
      '<div class="load-street">The 3D kitchen needs WebGL 2. <a href="?classic">Play the 2D campaign</a></div>';
  });
}
