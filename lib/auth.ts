// Native Apple / Google sign-in via Supabase Auth.
//
// Apple Sign In uses `expo-apple-authentication` and Supabase's
// `signInWithIdToken({ provider: 'apple' })` flow — Apple is REQUIRED by the
// App Store whenever any other third-party sign-in is offered, so this lives
// next to the email/password screens at all times.
//
// Google Sign In uses Supabase's web OAuth flow opened via `expo-web-browser`
// and `vocalink://` deep-link return URL. This avoids the need for native
// Google Sign-In SDK + GoogleService-Info.plist on iOS, at the cost of one
// extra browser hop.
//
// For both flows, callers should:
//   1. await ensureAuthRequirements() once at app start (no-op on Android/web).
//   2. await signInWithApple() / signInWithGoogle() from the auth buttons.
//   3. Supabase session is stored automatically via the configured adapter.

import * as AppleAuthentication from 'expo-apple-authentication';
import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';

import { supabase } from './supabase';
import { errorCode, toError } from './errors';

WebBrowser.maybeCompleteAuthSession();

export async function isAppleAvailable(): Promise<boolean> {
  if (Platform.OS !== 'ios') return false;
  try {
    return await AppleAuthentication.isAvailableAsync();
  } catch {
    return false;
  }
}

export async function signInWithApple(): Promise<{ error: Error | null }> {
  try {
    const credential = await AppleAuthentication.signInAsync({
      requestedScopes: [
        AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
        AppleAuthentication.AppleAuthenticationScope.EMAIL,
      ],
    });

    if (!credential.identityToken) {
      return { error: new Error('Apple did not return an identity token') };
    }

    const { error } = await supabase.auth.signInWithIdToken({
      provider: 'apple',
      token: credential.identityToken,
      // Optional nonce for replay protection — Supabase verifies the JWT for us.
    });

    if (error) return { error };

    // First-time sign-in: Apple only returns full name once; persist it.
    if (credential.fullName) {
      const fullName = [credential.fullName.givenName, credential.fullName.familyName]
        .filter(Boolean)
        .join(' ')
        .trim();
      if (fullName) {
        await supabase.auth.updateUser({ data: { full_name: fullName } });
      }
    }

    return { error: null };
  } catch (e) {
    if (errorCode(e) === 'ERR_REQUEST_CANCELED') return { error: null };
    return { error: toError(e) };
  }
}

// Native Google sign-in is wired through Supabase's OAuth web flow:
// 1. Supabase generates a provider URL targeting Google.
// 2. We open it in an in-app browser tab.
// 3. Google redirects to `vocalink://auth-callback` with code/state.
// 4. The Supabase JS client picks up the session via the URL.
export async function signInWithGoogle(): Promise<{ error: Error | null }> {
  try {
    const redirectTo =
      Platform.OS === 'web'
        ? globalThis.location?.origin ?? 'http://localhost:8081'
        : 'vocalink://auth-callback';

    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo, skipBrowserRedirect: Platform.OS !== 'web' },
    });
    if (error) return { error };
    if (!data?.url) return { error: new Error('No OAuth URL returned') };

    if (Platform.OS === 'web') {
      globalThis.location?.assign(data.url);
      return { error: null };
    }

    const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
    if (result.type !== 'success' || !result.url) {
      return { error: result.type === 'cancel' ? null : new Error('OAuth cancelled') };
    }

    // Parse `code` from the returned URL and exchange it for a session.
    const url = new URL(result.url);
    const code = url.searchParams.get('code');
    if (!code) return { error: new Error('No OAuth code in callback URL') };
    const { error: exchangeErr } = await supabase.auth.exchangeCodeForSession(code);
    return { error: exchangeErr };
  } catch (e) {
    return { error: toError(e) };
  }
}
