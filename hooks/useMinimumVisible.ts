import { useEffect, useMemo, useRef, useState } from "react";
import { useReduceMotion } from "@/hooks/useReduceMotion";
import {
  resolveMinDurationMs,
  type LoadingPreset,
} from "@/lib/loading/minimum-visible";

type UseMinimumVisibleOptions = {
  isLoading: boolean;
  preset?: LoadingPreset;
  minDurationMs?: number;
  reduceMotionMinDurationMs?: number;
};

export function useMinimumVisible({
  isLoading,
  preset,
  minDurationMs,
  reduceMotionMinDurationMs = 0,
}: UseMinimumVisibleOptions): boolean {
  const prefersReducedMotion = useReduceMotion();
  const targetDuration = useMemo(() => {
    if (prefersReducedMotion) return Math.max(0, reduceMotionMinDurationMs);
    return resolveMinDurationMs(preset, minDurationMs);
  }, [minDurationMs, prefersReducedMotion, preset, reduceMotionMinDurationMs]);

  const [visibleLoading, setVisibleLoading] = useState(isLoading);
  const visibleRef = useRef(visibleLoading);
  const startedAtRef = useRef<number | null>(isLoading ? Date.now() : null);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    visibleRef.current = visibleLoading;
  }, [visibleLoading]);

  useEffect(() => {
    return () => {
      if (hideTimerRef.current) {
        clearTimeout(hideTimerRef.current);
        hideTimerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }

    if (isLoading) {
      startedAtRef.current ??= Date.now();
      if (!visibleRef.current) setVisibleLoading(true);
      return;
    }

    const startedAt = startedAtRef.current;
    startedAtRef.current = null;
    if (startedAt == null) {
      if (visibleRef.current) setVisibleLoading(false);
      return;
    }

    const elapsed = Date.now() - startedAt;
    const remaining = Math.max(0, targetDuration - elapsed);
    if (remaining === 0) {
      if (visibleRef.current) setVisibleLoading(false);
      return;
    }

    hideTimerRef.current = setTimeout(() => {
      setVisibleLoading(false);
      hideTimerRef.current = null;
    }, remaining);
  }, [isLoading, targetDuration]);

  return visibleLoading;
}
