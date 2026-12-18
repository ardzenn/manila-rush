import { routeStop } from "../data/days";
import type { CustomerArchetypeId, RushWaveKind } from "../types/game";

export interface SpawnWeight {
  id: CustomerArchetypeId;
  weight: number;
}

export interface SpawnProfile {
  intervalSec: number;
  rush: RushWaveKind;
  weights: SpawnWeight[];
  queueCap: number;
}

function profile(
  intervalSec: number,
  rush: RushWaveKind,
  weights: SpawnWeight[],
  queueCap: number
): SpawnProfile {
  return { intervalSec, rush, weights, queueCap };
}

/**
 * Day wave pacing from the blueprint: tutorial tempo, merienda office rush,
 * rainy soup rush around the 1:00 mark, street-smoke grill, and fiesta twin rushes.
 */
export function spawnProfile(day: number, elapsed: number, duration: number): SpawnProfile {
  const remain = duration - elapsed;
  const cap = day <= 1 ? 3 : 4;

  if (day <= 1) {
    const lunch = elapsed > 40 && elapsed < 85;
    return profile(
      lunch ? 8.2 : 9.4,
      lunch ? "lunch" : "calm",
      [
        { id: "estudyante", weight: 3 },
        { id: "jeepney_driver", weight: 2 },
      ],
      cap
    );
  }

  if (day === 2) {
    const lunch = elapsed > 28 && elapsed < 96;
    return profile(
      lunch ? 5.8 : 7.6,
      lunch ? "lunch" : "calm",
      lunch
        ? [
            { id: "office_worker", weight: 4 },
            { id: "estudyante", weight: 2 },
            { id: "jeepney_driver", weight: 2 },
          ]
        : [
            { id: "estudyante", weight: 2 },
            { id: "jeepney_driver", weight: 2 },
            { id: "office_worker", weight: 2 },
          ],
      cap
    );
  }

  if (day === 3) {
    const soup = remain < 78 && remain > 38;
    return profile(
      soup ? 5.3 : 7.3,
      soup ? "lunch" : "calm",
      [
        { id: "tita_lola", weight: soup ? 4 : 2 },
        { id: "office_worker", weight: 3 },
        { id: "jeepney_driver", weight: 2 },
        { id: "estudyante", weight: 1 },
      ],
      cap
    );
  }

  if (day === 4) {
    const smoke = elapsed > 22 && elapsed < 108;
    return profile(
      smoke ? 5.4 : 6.8,
      smoke ? "fiesta" : "lunch",
      [
        { id: "jeepney_driver", weight: 2 },
        { id: "office_worker", weight: 2 },
        { id: "balikbayan", weight: smoke ? 3 : 1 },
        { id: "tita_lola", weight: 2 },
        { id: "estudyante", weight: 1 },
      ],
      cap
    );
  }

  const stop = routeStop(day);
  if (stop) {
    const start = [0.08, 0.34, 0.60][stop.rush] * duration;
    const peak = elapsed >= start && elapsed < start + 42;
    const guests: CustomerArchetypeId[] = [
      "estudyante", "office_worker", "tita_lola", "jeepney_driver", "balikbayan",
    ];
    const interval = (peak ? 4.7 : 6.6) - Math.min(0.8, (stop.circuit - 1) * 0.1);
    return profile(interval, peak ? "fiesta" : "calm",
      guests.map(id => ({ id, weight: id === stop.crowd ? (peak ? 7 : 4) : 1 })), cap);
  }

  const fiesta = (elapsed > 12 && elapsed < 50) || (elapsed > 72 && elapsed < 118);
  return profile(
    fiesta ? 4.35 : 6.1,
    fiesta ? "fiesta" : "lunch",
    [
      { id: "balikbayan", weight: fiesta ? 3 : 2 },
      { id: "tita_lola", weight: 2 },
      { id: "office_worker", weight: 2 },
      { id: "jeepney_driver", weight: 2 },
      { id: "estudyante", weight: 1 },
    ],
    cap
  );
}

export function rollArchetype(weights: SpawnWeight[], rng: () => number = Math.random): CustomerArchetypeId {
  const total = weights.reduce((sum, entry) => sum + entry.weight, 0);
  let roll = rng() * total;
  for (const entry of weights) {
    roll -= entry.weight;
    if (roll <= 0) return entry.id;
  }
  return weights[0]?.id ?? "estudyante";
}
