import * as D from "./domain";
import { Button } from "./ui";
import { warmupRamp, platesPerSide } from "./warmups";

const fmt = (n: number) => Number(n.toFixed(2)).toLocaleString();

function Plates({ kg, unit }: { kg: number; unit: "kg" | "lb" }) {
  const p = platesPerSide(kg, unit);
  if (!p) return null;
  return (
    <span className="caption">
      {p.plates.length
        ? `${p.plates.map(fmt).join(" + ")} per side`
        : "Empty bar"}
      {p.rest ? ` · ${fmt(p.rest)} ${unit} not loadable` : ""}
    </span>
  );
}

/** Suggests a warm-up ramp toward the first working set; adding it is explicit. */
export function WarmupPlanner({
  entry: e,
  exercise: ex,
  unit,
  history,
  onChange,
}: {
  entry: D.Entry;
  exercise: D.Exercise;
  unit: "kg" | "lb";
  history: boolean;
  onChange: (e: D.Entry) => void;
}) {
  const convention = e.convention || ex.convention,
    first = e.sets.findIndex((t) => t.kind === "working"),
    work = e.sets[first],
    simple =
      (!e.technique || e.technique === "straight") &&
      !e.techniqueGroup &&
      !e.superset &&
      e.sets.every((t) => !t.bout || t.bout === "straight");
  if (history || !simple || !work || convention === "machine-label")
    return null;
  const barbell = ex.equipment === "Barbell" && convention === "total";
  const ramp = warmupRamp(work.weight, {
    equipment: barbell || ex.equipment !== "Barbell" ? ex.equipment : "Machine",
    unit,
    availableLoads: e.setup?.availableLoads,
  });
  const started = e.sets.some((t) => t.done),
    hasWarmups = e.sets.some((t) => t.kind === "warmup");
  return (
    <div className="training-coaching warmup-planner">
      <p>
        <strong>
          Working load {fmt(D.displayLoad(work.weight, convention, unit))}{" "}
          {unit}
        </strong>
        {barbell && (
          <>
            <br />
            <Plates kg={work.weight} unit={unit} />
          </>
        )}
      </p>
      {ramp.length ? (
        <>
          <ol aria-label="Suggested warm-up ramp">
            {ramp.map((r, i) => (
              <li key={i}>
                {fmt(D.displayLoad(r.weight, convention, unit))} {unit} ×{" "}
                {r.reps}
                {barbell && (
                  <>
                    {" "}
                    <Plates kg={r.weight} unit={unit} />
                  </>
                )}
              </li>
            ))}
          </ol>
          <p className="caption">
            A practice ramp, not extra training volume: stay far from failure.
          </p>
          <Button
            disabled={started || hasWarmups || e.sets.length + ramp.length > 40}
            onClick={() =>
              onChange({
                ...e,
                sets: [
                  ...e.sets.slice(0, first),
                  ...ramp.map((r) => ({
                    id: D.uid(),
                    weight: r.weight,
                    reps: r.reps,
                    rir: 5,
                    effortReported: false,
                    kind: "warmup" as const,
                    done: false,
                  })),
                  ...e.sets.slice(first),
                ],
              })
            }
          >
            {hasWarmups
              ? "Warm-ups already added"
              : started
                ? "Sets already logged"
                : `Add ${ramp.length} warm-up set${ramp.length > 1 ? "s" : ""}`}
          </Button>
        </>
      ) : (
        <p className="caption">
          {work.weight > 0
            ? "This load is light enough to start directly."
            : "Enter the working load to get a warm-up ramp."}
        </p>
      )}
    </div>
  );
}
