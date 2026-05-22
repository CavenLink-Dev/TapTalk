/**
 * lib/auth.ts
 * Shared sign-out helper — used by every surface.
 *
 * Correct order: signOut → clearStore → navigate
 * Handles demo users (no real session to revoke — supabase.auth.signOut is a no-op).
 */
import { router } from "expo-router";
import { supabase } from "@/lib/supabase";
import { useAppStore } from "@/store/appStore";

export async function signOutAndReset(): Promise<void> {
  try {
    await supabase.auth.signOut();
  } catch {
    // Demo users and offline — no session to revoke, safe to continue.
  }
  useAppStore.getState().clearStore();
  router.replace("/(auth)/welcome");
}
