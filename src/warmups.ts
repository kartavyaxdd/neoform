import type { Exercise } from "./domain";

const LB = 2.20462262;
const round = (n: number) => Math.round(n * 1000) / 1000;
const toUnit = (kg: number, unit: "kg" | "lb") =>
  round(unit === "lb" ? kg * LB : kg);
const toKg = (v: number, unit: "kg" | "lb") => (unit === "lb" ? v / LB : v);
export const barWeight = (unit: "kg" | "lb") => (unit === "lb" ? 45 : 20);

/**
 * Warm-up ramp toward the first working load (canonical kg in and out).
 * Software heuristic for practice/preparation, not a source prescription;
 * warm-ups never count toward working volume.
 */
export function warmupRamp(
  workKg: number,
  {
    equipment,
    unit,
    availableLoads = [],
  }: {
    equipment: Exercise["equipment"];
    unit: "kg" | "lb";
    availableLoads?: number[];
  },
): { weight: number; reps: number }[] {
  const work = toUnit(workKg, unit),
    barbell = equipment === "Barbell",
    floor = barbell ? barWeight(unit) : 0, // caller passes "Barbell" only for total-load bars
    step = unit === "lb" ? 5 : equipment === "Dumbbell" ? 2 : 2.5;
  if (work <= floor) return [];
  const plan: [number, number][] =
    workKg < 35
      ? [[0.6, 6]]
      : [
          [0.5, 8],
          [0.7, 4],
          [0.85, 2],
        ];
  const inventory = availableLoads
    .map((kg) => toUnit(kg, unit))
    .sort((a, b) => a - b);
  const out: { weight: number; reps: number }[] = [];
  let last = 0;
  for (const [pct, reps] of plan) {
    let w = Math.max(floor, Math.floor(round((work * pct) / step)) * step);
    if (inventory.length) w = inventory.filter((x) => x <= w).at(-1) ?? 0;
    if (w <= 0 || w <= last || w >= work) continue;
    last = w;
    out.push({ weight: round(toKg(w, unit)), reps });
  }
  return out;
}

/** Greedy standard-plate breakdown per side; null when below the empty bar. */
export function platesPerSide(totalKg: number, unit: "kg" | "lb") {
  const total = Math.round(toUnit(totalKg, unit) * 100) / 100,
    bar = barWeight(unit);
  if (total < bar) return null;
  const sizes =
    unit === "lb" ? [45, 35, 25, 10, 5, 2.5] : [25, 20, 15, 10, 5, 2.5, 1.25];
  let side = round((total - bar) / 2);
  const plates: number[] = [];
  for (const p of sizes)
    while (side >= p - 1e-9) {
      plates.push(p);
      side = round(side - p);
    }
  return { bar, plates, rest: round(side * 2) };
}
