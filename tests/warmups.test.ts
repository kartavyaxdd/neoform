import { it, expect } from "vitest";
import { warmupRamp, platesPerSide } from "../src/warmups";

it("ramps toward the first working load without reaching it", () => {
  const ramp = warmupRamp(100, { equipment: "Barbell", unit: "kg" });
  expect(ramp).toEqual([
    { weight: 50, reps: 8 },
    { weight: 70, reps: 4 },
    { weight: 85, reps: 2 },
  ]);
});

it("uses fewer warm-ups for light loads and none at or below the empty bar", () => {
  expect(warmupRamp(30, { equipment: "Barbell", unit: "kg" })).toEqual([
    { weight: 20, reps: 6 },
  ]);
  expect(warmupRamp(20, { equipment: "Barbell", unit: "kg" })).toEqual([]);
  expect(warmupRamp(0, { equipment: "Cable", unit: "kg" })).toEqual([]);
});

it("rounds in the displayed unit and snaps down to available loads", () => {
  // 225 lb working load stored as canonical kg.
  const lb = warmupRamp(225 / 2.20462262, { equipment: "Barbell", unit: "lb" });
  expect(lb.map((s) => Math.round(s.weight * 2.20462262))).toEqual([
    110, 155, 190,
  ]);
  const snapped = warmupRamp(40, {
    equipment: "Dumbbell",
    unit: "kg",
    availableLoads: [10, 16, 22, 28, 34, 40],
  });
  expect(snapped.map((s) => s.weight)).toEqual([16, 28, 34]);
});

it("drops duplicate or non-positive rounded steps", () => {
  const ramp = warmupRamp(45, {
    equipment: "Machine",
    unit: "kg",
    availableLoads: [5, 40, 45],
  });
  expect(ramp.map((s) => s.weight)).toEqual([5]);
});

it("computes plates per side for a barbell", () => {
  expect(platesPerSide(100, "kg")).toEqual({
    bar: 20,
    plates: [25, 15],
    rest: 0,
  });
  // 0.625 kg per side cannot be loaded: report the unloadable total remainder.
  expect(platesPerSide(61.25, "kg")).toEqual({
    bar: 20,
    plates: [20],
    rest: 1.25,
  });
  expect(platesPerSide(225 / 2.20462262, "lb")).toEqual({
    bar: 45,
    plates: [45, 45],
    rest: 0,
  });
  expect(platesPerSide(15, "kg")).toBeNull();
});
