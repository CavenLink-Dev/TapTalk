import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

// VocaLink — Supabase project: wxiiziibjfqupsfdqwgw (ap-southeast-2, Sydney)
const SUPABASE_URL     = process.env.EXPO_PUBLIC_SUPABASE_URL     ?? 'https://wxiiziibjfqupsfdqwgw.supabase.co';
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? 'sb_publishable_HaEwXgyLNUxgzgho4TP8Uw_IjPFJE88';

const NativeSecureStoreAdapter = {
  getItem:    (key: string) => SecureStore.getItemAsync(key),
  setItem:    (key: string, value: string) => SecureStore.setItemAsync(key, value),
  removeItem: (key: string) => SecureStore.deleteItemAsync(key),
};

const WebStorageAdapter = {
  getItem:    async (key: string) => globalThis.localStorage?.getItem(key) ?? null,
  setItem:    async (key: string, value: string) => { globalThis.localStorage?.setItem(key, value); },
  removeItem: async (key: string) => { globalThis.localStorage?.removeItem(key); },
};

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: Platform.OS === 'web' ? WebStorageAdapter : NativeSecureStoreAdapter,
    autoRefreshToken: true,
    persistSession:   true,
    detectSessionInUrl: false,
  },
});
