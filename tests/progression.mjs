import assert from "node:assert/strict";
import { createServer } from "vite";

const server = await createServer({ optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false }, appType: "custom" });
try {
  const { getDayConfig, routeStop, SPECIAL_BONUS } = await server.ssrLoadModule("/src/data/days.ts");
  const { OrderSystem } = await server.ssrLoadModule("/src/systems/OrderSystem.ts");
  const { spawnProfile } = await server.ssrLoadModule("/src/systems/waves.ts");
  const { loadSave, writeSave, freshSave } = await server.ssrLoadModule("/src/systems/SaveSystem.ts");
  const stops = new Set(), specials = new Set();
  for (let day = 6; day <= 1000; day++) {
    const config = getDayConfig(day);
    assert.equal(config.day, day);
    assert.ok(config.quotaStars[0] <= 2000);
    const stop = routeStop(day);
    stops.add(stop.name);
    specials.add(stop.special);
    const peak = spawnProfile(day, [15, 60, 100][stop.rush], config.shiftDurationSec);
    assert.equal(peak.rush, "fiesta");
    assert.equal(peak.weights.find(w => w.id === stop.crowd).weight, 7);
    for (const quality of ["perfect", "overcooked"]) {
      const system = new OrderSystem(day);
      const order = system.createOrder(1, stop.crowd, 0);
      assert.equal(order.items[0].dishId, stop.special);
      const tray = [{ dishId: stop.special, quality }];
      const result = system.attemptServe(order, tray, 1);
      assert.equal(result.specialBonus, quality === "perfect" ? SPECIAL_BONUS : 0);
      assert.equal(system.currentPesos, result.specialBonus);
    }
  }
  assert.equal(stops.size, 5);
  assert.equal(specials.size, 8);
  const storage = new Map();
  globalThis.localStorage = { getItem: key => storage.get(key), setItem: (k,v) => storage.set(k,v) };
  writeSave({ ...freshSave(), day: 5, dayStars: [1,2,3,2,1], checkpoint: "victory" });
  assert.equal(loadSave().checkpoint, "shop");
  const longSave = { ...freshSave(), day: 1001, dayStars: Array(1000).fill(3), upgrades: ["fast_tsinelas", "market_prep"] };
  writeSave(longSave);
  assert.deepEqual(loadSave(), longSave);
  console.log("Passed district, special, rush, legacy save and long campaign checks.");
} finally {
  await server.close();
}
