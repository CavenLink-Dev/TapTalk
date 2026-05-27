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
  elevenLabsId: string; // raw ElevenLabs voice_id
  displayName: string;
  description: string;
  tag: string; // e.g. "Warm · Australian", "Deep · Calm"
  sampleText: string;
  aliases: string[]; // lowercase name matches from ElevenLabs API
  gradientColors: [string, string];
  accentColor: string;
  tagColor: string;
}

export type VoiceGender = "Female" | "Male";

export interface VoiceAvatar {
  initials: string;
  gradientColors: [string, string];
  accentColor: string;
}

// ─── Premium curated roster ───────────────────────────────────────────────
// Ordered: most natural / most recommended first.
// All IDs verified against ElevenLabs premade voice library (May 2025).

export const CURATED_VOICE_PROFILES: CuratedVoiceProfile[] = [
  // ── Female ──────────────────────────────────────────────────────────────
  {
    key: "alice",
    elevenLabsId: "Xb7hH8MSUJpSbSDYk0k2",
    displayName: "Alice",
    description:
      "Clear British voice with a calm, educational tone — easy to follow and friendly.",
    tag: "Clear · British",
    sampleText: "Hi, I'm Alice. I'm here to help you communicate.",
    aliases: ["alice"],
    gradientColors: ["#5A6EFF", "#0A84FF"],
    accentColor: "#5A6EFF",
    tagColor: "rgba(90,110,255,0.18)",
  },
  {
    key: "jessica",
    elevenLabsId: "cgSgspJ2msm6clMCkdW9",
    displayName: "Jessica",
    description:
      "Warm, friendly American voice — gentle and approachable for everyday conversations.",
    tag: "Warm · Friendly",
    sampleText: "Hi, I'm Jessica. I'm here to help you communicate.",
    aliases: ["jessica"],
    gradientColors: ["#FF9F0A", "#FF6B9D"],
    accentColor: "#FF9F0A",
    tagColor: "rgba(255,159,10,0.18)",
  },
  {
    key: "matilda",
    elevenLabsId: "XrExE9yKIg1WjnnlVkGX",
    displayName: "Matilda",
    description:
      "Upbeat, professional American voice — bright and natural without being rushed.",
    tag: "Upbeat · Professional",
    sampleText: "Hi, I'm Matilda. I'm here to help you communicate.",
    aliases: ["matilda"],
    gradientColors: ["#FF8C42", "#FF6B9D"],
    accentColor: "#FF8C42",
    tagColor: "rgba(255,140,66,0.18)",
  },

  // ── Male ────────────────────────────────────────────────────────────────
  {
    key: "liam",
    elevenLabsId: "TX3LPaxmHKxFdv7VOQHJ",
    displayName: "Liam",
    description:
      "Confident, clear American voice — steady delivery that lands every word.",
    tag: "Confident · Clear",
    sampleText: "Hi, I'm Liam. I'm here to help you communicate.",
    aliases: ["liam"],
    gradientColors: ["#30D158", "#0A84FF"],
    accentColor: "#30D158",
    tagColor: "rgba(48,209,88,0.18)",
  },
  {
    key: "daniel",
    elevenLabsId: "onwK4e9ZLuTAKqWW03F9",
    displayName: "Daniel",
    description:
      "Steady, calm British voice — measured pacing for relaxed, clear communication.",
    tag: "Steady · Calm",
    sampleText: "Hi, I'm Daniel. I'm here to help you communicate.",
    aliases: ["daniel"],
    gradientColors: ["#5C7CFF", "#374151"],
    accentColor: "#5C7CFF",
    tagColor: "rgba(92,124,255,0.18)",
  },
  {
    key: "charlie",
    elevenLabsId: "IKne3meq5aSn9XLyUdCD",
    displayName: "Charlie",
    description:
      "Natural Australian voice — warm and conversational, like a familiar friend.",
    tag: "Natural · Australian",
    sampleText: "Hi, I'm Charlie. I'm here to help you communicate.",
    aliases: ["charlie"],
    gradientColors: ["#64D2FF", "#30D158"],
    accentColor: "#64D2FF",
    tagColor: "rgba(100,210,255,0.18)",
  },
];

// ─── Gender map ────────────────────────────────────────────────────────────
export const VOICE_GENDERS: Record<string, VoiceGender> = {
  alice: "Female",
  jessica: "Female",
  matilda: "Female",
  liam: "Male",
  daniel: "Male",
  charlie: "Male",
};

// ─── Avatar map ────────────────────────────────────────────────────────────
export const VOICE_AVATARS: Record<string, VoiceAvatar> = {
  alice: {
    initials: "AL",
    gradientColors: ["#5A6EFF", "#0A84FF"],
    accentColor: "#5A6EFF",
  },
  jessica: {
    initials: "JE",
    gradientColors: ["#FF9F0A", "#FF6B9D"],
    accentColor: "#FF9F0A",
  },
  matilda: {
    initials: "MA",
    gradientColors: ["#FF8C42", "#FF6B9D"],
    accentColor: "#FF8C42",
  },
  liam: {
    initials: "LI",
    gradientColors: ["#30D158", "#0A84FF"],
    accentColor: "#30D158",
  },
  daniel: {
    initials: "DA",
    gradientColors: ["#5C7CFF", "#374151"],
    accentColor: "#5C7CFF",
  },
  charlie: {
    initials: "CH",
    gradientColors: ["#64D2FF", "#30D158"],
    accentColor: "#64D2FF",
  },
};

// ─── Lookup helpers ────────────────────────────────────────────────────────

export const CURATED_VOICE_KEYS = new Set(
  CURATED_VOICE_PROFILES.flatMap((p) => p.aliases),
);

function normaliseVoiceName(value: string): string {
  return value.toLowerCase().replace(/[^a-z]/g, "");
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
    byKey.set(profile.key, {
      ...voice,
      name: profile.displayName,
      curatedProfile: profile,
    });
  }

  // Second pass: match by name (fallback)
  for (const voice of voices) {
    const profile = getCuratedVoiceProfileByName(voice.name);
    if (!profile || byKey.has(profile.key)) continue;
    byKey.set(profile.key, {
      ...voice,
      name: profile.displayName,
      curatedProfile: profile,
    });
  }

  // Return in catalog order, skipping any not found in the user's account
  return CURATED_VOICE_PROFILES.map((profile) => byKey.get(profile.key)).filter(
    (v): v is T & { curatedProfile: CuratedVoiceProfile } => Boolean(v),
  );
}
