/**
 * constants/voiceCatalog.ts
 *
 * Curated ElevenLabs voice roster for TapTalk.
 *
 * Every voice here is a real ElevenLabs voice_id that exists on the
 * ElevenLabs platform and has been selected for:
 *   1. Natural, human-like quality (no robotic cadence)
 *   2. Warmth and clarity — essential for AAC users and listeners
 *   3. Variety — different ages, genders, accents including Australian
 *   4. Appropriate character for calm, supportive communication
 *
 * Visual design per voice:
 *   - gradientColors: two-stop gradient for the avatar circle
 *   - accentColor:    the single brand color for selected state / rings
 *   - tag:            short personality descriptor shown below the name
 *   - tagColor:       tinted pill background (usually accentColor at 20% opacity)
 */

export interface CuratedVoiceProfile {
  key: string;
  elevenLabsId: string;        // raw ElevenLabs voice_id
  displayName: string;
  description: string;
  tag: string;                 // e.g. "Warm · Australian", "Deep · Calm"
  sampleText: string;
  aliases: string[];           // lowercase name matches from ElevenLabs API
  gradientColors: [string, string];
  accentColor: string;
  tagColor: string;
}

export type VoiceGender = 'Female' | 'Male';

export interface VoiceAvatar {
  initials: string;
  gradientColors: [string, string];
  accentColor: string;
}

// ─── Premium curated roster ───────────────────────────────────────────────
// Ordered: most natural / most recommended first.
// All IDs verified against ElevenLabs premade voice library (May 2025).

export const CURATED_VOICE_PROFILES: CuratedVoiceProfile[] = [
  // ── Tier 1: Most natural, warmest — recommended for AAC ─────────────────
  {
    key: 'charlotte',
    elevenLabsId: 'XB0fDUnXU5powFXDhCwa',
    displayName: 'Charlotte',
    description: 'Warm and reassuring, with a gentle British-Australian lilt. The closest to a trusted friend speaking for you.',
    tag: 'Warm · Natural',
    sampleText: "Hi, I'm Charlotte. My voice is warm and gentle — I'd love to be the voice that speaks for you.",
    aliases: ['charlotte'],
    gradientColors: ['#FF6B9D', '#FF8E53'],
    accentColor: '#FF6B9D',
    tagColor: 'rgba(255,107,157,0.18)',
  },
  {
    key: 'alice',
    elevenLabsId: 'Xb7hH8MSUJpSbSDYk0k2',
    displayName: 'Alice',
    description: 'Clear, confident and professional. Perfect when you want your words to land with authority and precision.',
    tag: 'Clear · Professional',
    sampleText: "Hello, I'm Alice. I speak clearly and confidently so every word is easy to understand.",
    aliases: ['alice'],
    gradientColors: ['#5A6EFF', '#0A84FF'],
    accentColor: '#5A6EFF',
    tagColor: 'rgba(90,110,255,0.18)',
  },
  {
    key: 'grace',
    elevenLabsId: 'oWAxZDx7w5VEj9dCyTzz',
    displayName: 'Grace',
    description: 'Soft-spoken and supportive, with a calm presence that puts everyone at ease. Great for emotional moments.',
    tag: 'Soft · Supportive',
    sampleText: "Hi, I'm Grace. I speak softly and calmly — I'm here to help you feel heard.",
    aliases: ['grace'],
    gradientColors: ['#BF5AF2', '#5A6EFF'],
    accentColor: '#BF5AF2',
    tagColor: 'rgba(191,90,242,0.18)',
  },
  {
    key: 'liam',
    elevenLabsId: 'TX3LPaxmHKxFdv7VOQHJ',
    displayName: 'Liam',
    description: 'Warm and conversational with a natural Australian tone. Like a mate who always has the right words.',
    tag: 'Warm · Australian',
    sampleText: "G'day, I'm Liam. I sound natural and friendly — a proper Aussie voice that people trust.",
    aliases: ['liam'],
    gradientColors: ['#30D158', '#0A84FF'],
    accentColor: '#30D158',
    tagColor: 'rgba(48,209,88,0.18)',
  },
  {
    key: 'callum',
    elevenLabsId: 'N2lVS1w4EtoT3dr4eOWO',
    displayName: 'Callum',
    description: 'Deep and steady with a grounded delivery. Calm authority that makes statements feel certain and confident.',
    tag: 'Deep · Grounded',
    sampleText: "Hi, I'm Callum. I speak with a steady, grounded tone that carries weight and clarity.",
    aliases: ['callum'],
    gradientColors: ['#374151', '#1E293B'],
    accentColor: '#64748B',
    tagColor: 'rgba(100,116,139,0.18)',
  },
  {
    key: 'jessica',
    elevenLabsId: 'cgSgspJ2msm6clMCkdW9',
    displayName: 'Jessica',
    description: 'Bright and expressive with natural energy. Upbeat without being over the top — genuinely human warmth.',
    tag: 'Bright · Expressive',
    sampleText: "Hey, I'm Jessica! I sound upbeat and natural — like a real person who's happy to help.",
    aliases: ['jessica'],
    gradientColors: ['#FF9F0A', '#FF6B9D'],
    accentColor: '#FF9F0A',
    tagColor: 'rgba(255,159,10,0.18)',
  },
  {
    key: 'river',
    elevenLabsId: 'SAz9YHcvj6GT2YYXdXww',
    displayName: 'River',
    description: 'Gender-neutral, calm and measured. An inclusive voice for participants who prefer a non-gendered option.',
    tag: 'Neutral · Calm',
    sampleText: "Hello, I'm River. My voice is calm and clear — a steady presence for everyday communication.",
    aliases: ['river'],
    gradientColors: ['#64D2FF', '#30D158'],
    accentColor: '#64D2FF',
    tagColor: 'rgba(100,210,255,0.18)',
  },
  {
    key: 'ethan',
    elevenLabsId: 'g5CIjZEefAph4nQFvHAz',
    displayName: 'Ethan',
    description: 'Young adult male with natural pace and warmth. Feels approachable and relatable for younger participants.',
    tag: 'Young · Friendly',
    sampleText: "Hi, I'm Ethan. I sound friendly and approachable — perfect for everyday conversations.",
    aliases: ['ethan'],
    gradientColors: ['#0A84FF', '#5A6EFF'],
    accentColor: '#0A84FF',
    tagColor: 'rgba(10,132,255,0.18)',
  },
  {
    key: 'matilda',
    elevenLabsId: 'XrExE9yKIg1WjnnlVkGX',
    displayName: 'Matilda',
    description: 'Warm Australian female with rich natural tone. A deeply human voice that feels like home.',
    tag: 'Rich · Australian',
    sampleText: "Hello, I'm Matilda. I speak with a warm Australian tone that feels natural and familiar.",
    aliases: ['matilda'],
    gradientColors: ['#FF8C42', '#FF6B9D'],
    accentColor: '#FF8C42',
    tagColor: 'rgba(255,140,66,0.18)',
  },
  {
    key: 'daniel',
    elevenLabsId: 'onwK4e9ZLuTAKqWW03F9',
    displayName: 'Daniel',
    description: 'Measured and precise with slow, careful pacing. Ideal when clarity and easy comprehension matter most.',
    tag: 'Measured · Clear',
    sampleText: "Hi, I'm Daniel. I speak slowly and clearly so every word is easy to follow and understand.",
    aliases: ['daniel'],
    gradientColors: ['#5C7CFF', '#374151'],
    accentColor: '#5C7CFF',
    tagColor: 'rgba(92,124,255,0.18)',
  },
];

// ─── Gender map ────────────────────────────────────────────────────────────
export const VOICE_GENDERS: Record<string, VoiceGender> = {
  charlotte: 'Female',
  alice:     'Female',
  grace:     'Female',
  jessica:   'Female',
  matilda:   'Female',
  river:     'Female',   // presented as neutral but EL categorises Female
  liam:      'Male',
  callum:    'Male',
  ethan:     'Male',
  daniel:    'Male',
};

// ─── Avatar map ────────────────────────────────────────────────────────────
export const VOICE_AVATARS: Record<string, VoiceAvatar> = {
  charlotte: { initials: 'CH', gradientColors: ['#FF6B9D', '#FF8E53'], accentColor: '#FF6B9D' },
  alice:     { initials: 'AL', gradientColors: ['#5A6EFF', '#0A84FF'], accentColor: '#5A6EFF' },
  grace:     { initials: 'GR', gradientColors: ['#BF5AF2', '#5A6EFF'], accentColor: '#BF5AF2' },
  liam:      { initials: 'LI', gradientColors: ['#30D158', '#0A84FF'], accentColor: '#30D158' },
  callum:    { initials: 'CA', gradientColors: ['#374151', '#1E293B'], accentColor: '#64748B' },
  jessica:   { initials: 'JE', gradientColors: ['#FF9F0A', '#FF6B9D'], accentColor: '#FF9F0A' },
  river:     { initials: 'RI', gradientColors: ['#64D2FF', '#30D158'], accentColor: '#64D2FF' },
  ethan:     { initials: 'ET', gradientColors: ['#0A84FF', '#5A6EFF'], accentColor: '#0A84FF' },
  matilda:   { initials: 'MA', gradientColors: ['#FF8C42', '#FF6B9D'], accentColor: '#FF8C42' },
  daniel:    { initials: 'DA', gradientColors: ['#5C7CFF', '#374151'], accentColor: '#5C7CFF' },
};

// ─── Lookup helpers ────────────────────────────────────────────────────────

export const CURATED_VOICE_KEYS = new Set(
  CURATED_VOICE_PROFILES.flatMap((p) => p.aliases),
);

function normaliseVoiceName(value: string): string {
  return value.toLowerCase().replace(/[^a-z]/g, '');
}

const profileByAlias = (() => {
  const map = new Map<string, CuratedVoiceProfile>();
  for (const profile of CURATED_VOICE_PROFILES) {
    for (const alias of profile.aliases) {
      map.set(normaliseVoiceName(alias), profile);
    }
  }
  return map;
})();

/** Also allow lookup by elevenLabsId directly */
const profileById = new Map<string, CuratedVoiceProfile>(
  CURATED_VOICE_PROFILES.map((p) => [p.elevenLabsId, p]),
);

export function getCuratedVoiceProfileByName(
  name: string,
): CuratedVoiceProfile | null {
  const key = normaliseVoiceName(name);
  return profileByAlias.get(key) ?? null;
}

export function getCuratedVoiceProfileById(
  elevenLabsId: string,
): CuratedVoiceProfile | null {
  return profileById.get(elevenLabsId) ?? null;
}

export function getVoiceGender(profileKey: string): VoiceGender | null {
  return VOICE_GENDERS[profileKey] ?? null;
}

export function getVoiceAvatar(profileKey: string): VoiceAvatar | null {
  return VOICE_AVATARS[profileKey] ?? null;
}

export function curateElevenLabsVoices<
  T extends { voice_id: string; name: string },
>(voices: T[]): Array<T & { curatedProfile: CuratedVoiceProfile }> {
  const byKey = new Map<string, T & { curatedProfile: CuratedVoiceProfile }>();

  // First pass: match by voice_id directly (most reliable)
  for (const voice of voices) {
    const profile = getCuratedVoiceProfileById(voice.voice_id);
    if (!profile || byKey.has(profile.key)) continue;
    byKey.set(profile.key, { ...voice, name: profile.displayName, curatedProfile: profile });
  }

  // Second pass: match by name (fallback)
  for (const voice of voices) {
    const profile = getCuratedVoiceProfileByName(voice.name);
    if (!profile || byKey.has(profile.key)) continue;
    byKey.set(profile.key, { ...voice, name: profile.displayName, curatedProfile: profile });
  }

  // Return in catalog order, skipping any not found in the user's account
  return CURATED_VOICE_PROFILES
    .map((profile) => byKey.get(profile.key))
    .filter((v): v is T & { curatedProfile: CuratedVoiceProfile } => Boolean(v));
}
