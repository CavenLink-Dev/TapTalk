import { useAppStore } from '@/store/appStore';
import { Redirect, Stack, usePathname } from 'expo-router';

// Routes that authenticated, onboarded users should still be allowed to
// visit (instead of being auto-redirected straight to the main app).
const ALLOW_AFTER_ONBOARD = [
  'reset-password',
  'verify-email',
  'account-type',
  'welcome-aboard',
];

export default function AuthLayout() {
  const session = useAppStore((s) => s.session);
  const profile = useAppStore((s) => s.profile);
  const pathname = usePathname();

  const onAllowedRoute = ALLOW_AFTER_ONBOARD.some((slug) => pathname.includes(slug));
  if (session && profile?.onboarding_complete && !onAllowedRoute) {
    return <Redirect href="/" />;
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
