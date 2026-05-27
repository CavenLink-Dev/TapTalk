import { LoadingMinDuration } from "@/constants/motion";

export type LoadingPreset = keyof typeof LoadingMinDuration;

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function resolveMinDurationMs(
  preset: LoadingPreset | undefined,
  minDurationMs: number | undefined,
): number {
  if (typeof minDurationMs === "number") return Math.max(0, minDurationMs);
  if (!preset) return 0;
  return LoadingMinDuration[preset];
}

export async function withMinimumVisibleDuration<T>(
  work: () => Promise<T>,
  minDurationMs: number,
): Promise<T> {
  const floorMs = Math.max(0, minDurationMs);
  const [result] = await Promise.all([work(), sleep(floorMs)]);
  return result;
}
