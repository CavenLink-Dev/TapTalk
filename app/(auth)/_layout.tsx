import { useAppStore } from '@/store/appStore';
import { Redirect, Stack, usePathname } from 'expo-router';

// Routes that authenticated, onboarded users should still be allowed to
// visit (instead of being auto-redirected straight to the main app).
// The onboarding journey writes `onboarding_complete = true` on the
// consent screen, but the user still has subscribe and the final
// celebration screen to see. These routes opt out of the redirect.
const ALLOW_AFTER_ONBOARD = [
  'reset-password',
  'verify-email',
  'account-type',
  'subscribe',
  'welcome-aboard',
];

export default function AuthLayout() {
  const session = useAppStore((s) => s.session);
  const profile = useAppStore((s) => s.profile);
  const pathname = usePathname();

  // Authenticated + onboarded:
  //   - Theme already picked? → root role gate
  //   - Theme empty / legacy 'default'? → /(auth)/appearance
  const onAllowedRoute = ALLOW_AFTER_ONBOARD.some((slug) => pathname.includes(slug));
  if (session && profile?.onboarding_complete && !onAllowedRoute) {
    const theme = profile?.theme;
    const hasTheme = !!theme && theme !== 'default';
    if (hasTheme) {
      return <Redirect href="/" />;
    }
    return <Redirect href="/(auth)/appearance" />;
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
        gestureEnabled: true,
      }}
    />
  );
}
