/**
 * ElevenLabs TTS integration for TapTalk.
 *
 * Voices/audio are fetched through Supabase Edge Functions so the ElevenLabs
 * API key stays server-side. Audio is returned as a Uint8Array (MP3 bytes)
 * and played via expo-audio.
 */

import { supabase } from '@/lib/supabase';

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

export interface ElevenLabsVoice {
  voice_id: string;
  name: string;
  category: string;       // 'premade' | 'cloned' | 'generated'
  description: string | null;
  preview_url: string | null;
  labels: Record<string, string>;
}

/** Prefix used to distinguish ElevenLabs voice IDs stored in profile.preferred_voice */
export const ELEVENLABS_PREFIX = 'elevenlabs:';

/** Returns true when the stored preferred_voice is an ElevenLabs voice */
export function isElevenLabsVoice(voiceId: string | null | undefined): boolean {
  return Boolean(voiceId?.startsWith(ELEVENLABS_PREFIX));
}

/** Strip the prefix to get the raw ElevenLabs voice_id */
export function toRawVoiceId(prefixedId: string): string {
  return prefixedId.replace(ELEVENLABS_PREFIX, '');
}

/** Add prefix for storage */
export function toPrefixedVoiceId(rawId: string): string {
  return `${ELEVENLABS_PREFIX}${rawId}`;
}

// In-session voice cache so we don't hammer the API on every settings open.
let _voicesCache: ElevenLabsVoice[] | null = null;

async function getFunctionHeaders(): Promise<HeadersInit | null> {
  if (!SUPABASE_ANON_KEY) return null;

  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  const headers: Record<string, string> = {
    apikey: SUPABASE_ANON_KEY,
    'content-type': 'application/json',
  };

  // Only attach Authorization when we have a real JWT access token.
  // EXPO_PUBLIC_SUPABASE_ANON_KEY is now a "sb_publishable_*" key, not JWT.
  if (token?.startsWith('eyJ')) {
    headers.authorization = `Bearer ${token}`;
  }

  return headers;
}

/** Fetch voices from ElevenLabs (cached per session). */
export async function getElevenLabsVoices(): Promise<ElevenLabsVoice[]> {
  if (_voicesCache && _voicesCache.length > 0) return _voicesCache;

  try {
    const { data, error } = await supabase.functions.invoke(
      'elevenlabs-voices',
      { method: 'GET' },
    ) as { data: { voices?: ElevenLabsVoice[] } | null; error: unknown };
    if (error) return [];

    const voices = data?.voices ?? [];
    // Avoid permanently caching an empty list from transient failures/migrations.
    if (voices.length > 0) {
      _voicesCache = voices;
    }
    return voices;
  } catch {
    return [];
  }
}

/**
 * Convert text to speech using ElevenLabs.
 * Returns raw MP3 bytes as Uint8Array, or null on error.
 *
 * Speed and pitch are included in the request so the Edge Function can pass
 * them to the ElevenLabs API, and callers can build a cache key that covers
 * all synthesis parameters.
 */
export async function elevenLabsSpeak(
  rawVoiceId: string,
  text: string,
  options?: { speed?: number; pitch?: number },
): Promise<Uint8Array | null> {
  if (!SUPABASE_URL || !rawVoiceId || !text.trim()) return null;

  try {
    const headers = await getFunctionHeaders();
    if (!headers) return null;

    const response = await fetch(`${SUPABASE_URL}/functions/v1/elevenlabs-tts`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        voiceId: rawVoiceId,
        text,
        speed: options?.speed,
        pitch: options?.pitch,
      }),
    });

    if (!response.ok) return null;
    return new Uint8Array(await response.arrayBuffer());
  } catch {
    return null;
  }
}
