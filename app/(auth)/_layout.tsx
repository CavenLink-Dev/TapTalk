import { useAppStore } from "@/store/appStore";
import { Redirect, Stack, usePathname } from "expo-router";

// Routes that authenticated users should still be allowed to visit
// (mid-flow onboarding / recovery screens). All other auth screens redirect
// signed-in or demo users back to the role surface.
const ALLOW_AFTER_AUTH = [
  "reset-password",
  "verify-email",
  "account-type",
  "consent",
  "welcome-aboard",
  "setup-wizard",
];

export default function AuthLayout() {
  const session = useAppStore((s) => s.session);
  const isDemo = useAppStore((s) => s.isDemo);
  const pathname = usePathname();

  const onAllowedRoute = ALLOW_AFTER_AUTH.some((slug) =>
    pathname.includes(slug),
  );
  const isAuthed = !!session || isDemo;
  if (isAuthed && !onAllowedRoute) {
    return <Redirect href="/" />;
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: "slide_from_right",
        gestureEnabled: true,
      }}
    />
  );
}
