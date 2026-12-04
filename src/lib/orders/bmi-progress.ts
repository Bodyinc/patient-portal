import { calculateBmiFromMetric, toHeightCm, toWeightKg } from "@/lib/intake/conversions";

export type BmiSnapshot = {
  weightLbs: number;
  bmi: number | null;
};

export function lbsFromKg(weightKg: number): number {
  return Math.round(weightKg / 0.453592);
}

export function snapshotFromMetric(heightCm: number, weightKg: number): BmiSnapshot {
  return {
    weightLbs: lbsFromKg(weightKg),
    bmi: calculateBmiFromMetric(heightCm, weightKg),
  };
}

export function currentSnapshot(options: {
  heightCm: number | null;
  heightFeet?: number | null;
  heightInches?: number | null;
  weightLbs: number;
}): { heightCm: number; weightKg: number; snapshot: BmiSnapshot } | null {
  const heightCm =
    options.heightCm && options.heightCm > 0
      ? options.heightCm
      : options.heightFeet != null && options.heightInches != null
        ? toHeightCm(options.heightFeet, options.heightInches)
        : null;
  if (!heightCm || heightCm <= 0 || options.weightLbs <= 0) return null;
  const weightKg = toWeightKg(options.weightLbs);
  return { heightCm, weightKg, snapshot: snapshotFromMetric(heightCm, weightKg) };
}

function signed(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  if (rounded === 0) return "0";
  return rounded > 0 ? `+${rounded}` : `${rounded}`;
}

export function progressLines(options: {
  starting: BmiSnapshot | null;
  previous: BmiSnapshot | null;
  current: BmiSnapshot;
}): string[] {
  const lines = [
    `Current weight: ${options.current.weightLbs} lb${options.current.bmi != null ? ` (BMI ${options.current.bmi})` : ""}`,
  ];
  if (options.starting) {
    lines.unshift(
      `Starting weight: ${options.starting.weightLbs} lb${options.starting.bmi != null ? ` (BMI ${options.starting.bmi})` : ""}`,
    );
    lines.push(
      `Change from start: ${signed(options.current.weightLbs - options.starting.weightLbs)} lb${
        options.current.bmi != null && options.starting.bmi != null
          ? `, BMI ${signed(options.current.bmi - options.starting.bmi)}`
          : ""
      }`,
    );
  }
  const previousIsDifferent =
    options.previous &&
    (!options.starting ||
      options.previous.weightLbs !== options.starting.weightLbs ||
      options.previous.bmi !== options.starting.bmi);
  if (options.previous && previousIsDifferent) {
    lines.splice(
      options.starting ? 2 : 1,
      0,
      `Previous check-in: ${options.previous.weightLbs} lb${options.previous.bmi != null ? ` (BMI ${options.previous.bmi})` : ""}`,
    );
    lines.push(
      `Change from last check-in: ${signed(options.current.weightLbs - options.previous.weightLbs)} lb${
        options.current.bmi != null && options.previous.bmi != null
          ? `, BMI ${signed(options.current.bmi - options.previous.bmi)}`
          : ""
      }`,
    );
  }
  return lines;
}
