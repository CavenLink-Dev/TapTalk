import AsyncStorage from "@react-native-async-storage/async-storage";

import { useAppStore } from "@/store/appStore";

const HAS_SEEN_KEY = "TapTalk_hasSeenGuidedTour_v1";

const AAC_ROLES = new Set(["participant", "guardian"]);

export async function hasSeenGuidedTour(): Promise<boolean> {
  try {
    const raw = await AsyncStorage.getItem(HAS_SEEN_KEY);
    return raw === "1";
  } catch {
    return false;
  }
}

export async function markGuidedTourSeen(): Promise<void> {
  try {
    await AsyncStorage.setItem(HAS_SEEN_KEY, "1");
  } catch {
    // Non-fatal.
  }
}

/** First AAC login after onboarding — show tour once. */
export async function scheduleGuidedTourForFirstAacLogin(
  role: string | null | undefined,
): Promise<void> {
  if (!role || !AAC_ROLES.has(role)) return;
  const seen = await hasSeenGuidedTour();
  if (seen) return;
  useAppStore.getState().setPendingTour(true);
  await markGuidedTourSeen();
}

/** User explicitly replays the tour from Help or Settings. */
export function replayGuidedTour(): void {
  useAppStore.getState().setPendingTour(true);
}
