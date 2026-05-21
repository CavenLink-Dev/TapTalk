/**
 * app/(auth)/register.tsx
 * Redirects to login with mode=signup — VocaLogin is a unified screen.
 */
import { Redirect } from 'expo-router';
export default function RegisterScreen() {
  return <Redirect href="/(auth)/login?mode=signup" />;
}
