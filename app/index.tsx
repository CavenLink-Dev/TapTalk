/**
 * TapTalk — Root Index
 *
 * Reads the resolved role from the store and redirects to the
 * correct app surface. If no session, sends to auth.
 */

import { Redirect } from 'expo-router';
import { useAppStore, roleToSurface } from '@/store/appStore';

export default function RootIndex() {
  const session = useAppStore((s) => s.session);
  const role = useAppStore((s) => s.role);
  const surface = roleToSurface(role);

  if (!session) return <Redirect href="/(auth)/welcome" />;

  switch (surface) {
    case 'worker':
      return <Redirect href="/(worker)/" />;
    case 'business':
      return <Redirect href="/(business)/" />;
    case 'aac':
    default:
      return <Redirect href="/(aac)/" />;
  }
}
