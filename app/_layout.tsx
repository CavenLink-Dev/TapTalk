/**
 * TapTalk — Root Layout
 *
 * Role-based routing at the root level:
 *   aac surface         → /(aac)/ tabs  (participant, guardian)
 *   worker surface      → /(worker)/ stack
 *   business surface    → /(business)/ stack
 *   practitioner surface→ /(practitioner)/ stack
 *
 * Auth gate at (auth)/ — same for all roles.
 */

import ToastHost from '@/components/Toast';
import ErrorBoundary from '@/components/ErrorBoundary';
import LoadingScreen from '@/components/LoadingScreen';
import { initSentry, sentrySetUser } from '@/lib/sentry';
import {
  areNotificationsAvailableInCurrentRuntime,
  registerNotificationCategories,
  registerPushToken,
} from '@/lib/notifications';
import { ensureProfileExists } from '@/lib/profiles';
import { supabase } from '@/lib/supabase';
import { preloadCommonSymbols } from '@/lib/symbols';
import { ThemeProvider } from '@/lib/theme';
import { useAppStore } from '@/store/appStore';
import type { AuthChangeEvent, Session } from '@supabase/supabase-js';
import { useFonts } from 'expo-font';
import { Stack, router } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Linking } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Constants from 'expo-constants';

function readAuthParams(url: string) {
  const params = new URLSearchParams();
  const query = url.split('?')[1]?.split('#')[0] ?? '';
  const hash = url.split('#')[1] ?? '';
  for (const source of [query, hash]) {
    const parsed = new URLSearchParams(source);
    parsed.forEach((value, key) => params.set(key, value));
  }
  return params;
}

async function handleIncomingUrl(url: string | null) {
  if (!url) return;
  const isResetLink = url.includes('reset-password') || url.includes('type=recovery');
  if (!isResetLink) return;
  const params = readAuthParams(url);
  const code = params.get('code');
  const accessToken = params.get('access_token');
  const refreshToken = params.get('refresh_token');
  let exchanged = false;
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code).catch(() => ({ error: new Error('exchange failed') }));
    exchanged = !error;
  } else if (accessToken && refreshToken) {
    const { error } = await supabase.auth.setSession({ access_token: accessToken, refresh_token: refreshToken }).catch(() => ({ error: new Error('set session failed') }));
    exchanged = !error;
  }
  if (exchanged) router.replace('/(auth)/reset-password');
}

SplashScreen.preventAutoHideAsync();

if (Constants.appOwnership !== 'expo') {
  initSentry();
}

export default function RootLayout() {
  const setSession   = useAppStore((s) => s.setSession);
  const loadProfile  = useAppStore((s) => s.loadProfile);
  const loadTotalWordsSpoken = useAppStore((s) => s.loadTotalWordsSpoken);
  const [sessionLoaded, setSessionLoaded] = useState(false);
  const [minLoadDone, setMinLoadDone] = useState(false);

  // Deliberately show the LoadingScreen for 3-6 seconds so all animations are visible.
  // This also ensures fonts, session, and assets are fully settled before render.
  useEffect(() => {
    const delay = 3000 + Math.random() * 3000; // 3–6 seconds
    const t = setTimeout(() => setMinLoadDone(true), delay);
    return () => clearTimeout(t);
  }, []);

  const [fontsLoaded] = useFonts({
    'SFProRounded-Thin':       require('../fonts/SF-Pro-Rounded-Thin.otf'),
    'SFProRounded-Ultralight': require('../fonts/SF-Pro-Rounded-Ultralight.otf'),
    'SFProRounded-Light':      require('../fonts/SF-Pro-Rounded-Light.otf'),
    'SFProRounded-Regular':    require('../fonts/SF-Pro-Rounded-Regular.otf'),
    'SFProRounded-Medium':     require('../fonts/SF-Pro-Rounded-Medium.otf'),
    'SFProRounded-Semibold':   require('../fonts/SF-Pro-Rounded-Semibold.otf'),
    'SFProRounded-Bold':       require('../fonts/SF-Pro-Rounded-Bold.otf'),
    'SFProRounded-Heavy':      require('../fonts/SF-Pro-Rounded-Heavy.otf'),
    'SFProRounded-Black':      require('../fonts/SF-Pro-Rounded-Black.otf'),
  });

  // Dismiss native splash as soon as fonts are ready.
  // Must be inside useEffect — cannot call async side effects at render time.
  useEffect(() => {
    if (fontsLoaded) SplashScreen.hideAsync().catch(() => undefined);
  }, [fontsLoaded]);

  useEffect(() => {
    registerNotificationCategories();
  }, []);

  useEffect(() => {
    handleIncomingUrl(null).catch(() => undefined);
    Linking.getInitialURL().then(handleIncomingUrl).catch(() => undefined);
    const sub = Linking.addEventListener('url', ({ url }) => {
      handleIncomingUrl(url).catch(() => undefined);
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    supabase.auth
      .getSession()
      .then(({ data: { session } }: { data: { session: Session | null } }) => {
        setSession(session);
        if (session?.user.id) {
          loadProfile(session.user.id);
          loadTotalWordsSpoken().catch(() => undefined);
          preloadCommonSymbols().catch(() => undefined);
          ensureProfileExists(session.user.id).catch(() => undefined);
          loadTotalWordsSpoken().catch(() => undefined);
        }
        setSessionLoaded(true);
      })
      .catch(() => { setSessionLoaded(true); });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (_event: AuthChangeEvent, session: Session | null) => {
        setSession(session);
        if (session?.user.id) loadProfile(session.user.id);
        if (_event === 'PASSWORD_RECOVERY') router.replace('/(auth)/reset-password');
        if (_event === 'SIGNED_IN' && session?.user.id) {
          sentrySetUser(session.user.id);
          registerPushToken().catch(() => undefined);
          preloadCommonSymbols().catch(() => undefined);
          ensureProfileExists(session.user.id).catch(() => undefined);
        }
        if (_event === 'SIGNED_OUT') {
          useAppStore.getState().clearStore();
        }
      }
    );
    return () => subscription.unsubscribe();
  }, []);

  // All hooks above this line. Safe to early-return after all hooks have run.
  if (!fontsLoaded || !sessionLoaded) return <LoadingScreen />;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider>
        <ErrorBoundary>
          <StatusBar style="auto" />
          <Stack screenOptions={{ headerShown: false, animation: 'fade', animationDuration: 180 }}>
            {/* Auth group */}
            <Stack.Screen name="(auth)" />
            {/* Role-based app groups */}
            <Stack.Screen name="(aac)" />
            <Stack.Screen name="(worker)" />
            <Stack.Screen name="(business)" />
            <Stack.Screen name="(practitioner)" />
            {/* Root index handles role redirect */}
            <Stack.Screen name="index" />
          </Stack>
          <ToastHost />
        </ErrorBoundary>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
