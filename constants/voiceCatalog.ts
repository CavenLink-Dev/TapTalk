export interface CuratedVoiceProfile {
  key: string;
  displayName: string;
  description: string;
  sampleText: string;
  aliases: string[];
}

export type VoiceGender = "Female" | "Male";

export interface VoiceAvatar {
  initials: string;
  color: string;
  emoji: string;
}

export const CURATED_VOICE_PROFILES: CuratedVoiceProfile[] = [
  {
    key: "karen",
    displayName: "Karen",
    description:
      "Calm and respectful, with a steady tone that feels reassuring.",
    sampleText:
      "Hello, I'm Karen. I speak calmly and clearly. I would love to be your voice.",
    aliases: ["karen"],
  },
  {
    key: "daniel",
    displayName: "Daniel",
    description:
      "Measured and concise, with slower pacing for easy understanding.",
    sampleText:
      "Hi, I'm Daniel. I speak slowly and concisely to keep every word easy to follow.",
    aliases: ["daniel"],
  },
  {
    key: "moira",
    displayName: "Moira",
    description:
      "Warm and thoughtful, with a soft and friendly conversational style.",
    sampleText:
      "Hi there, I'm Moira. My voice is warm and thoughtful, like a caring conversation I would love to be your voice.",
    aliases: ["moira"],
  },
  {
    key: "rishi",
    displayName: "Rishi",
    description:
      "Clear and composed, with a balanced rhythm for everyday communication.",
    sampleText:
      "Hello, I'm Rishi. I keep a clear and composed rhythm for everyday communication.",
    aliases: ["rishi"],
  },
  {
    key: "samantha",
    displayName: "Samantha",
    description: "Bright and natural, with expressive but professional energy.",
    sampleText:
      "Hey, I'm Samantha. I sound bright and natural while still keeping things professional.",
    aliases: ["samantha"],
  },
  {
    key: "tessa",
    displayName: "Tessa",
    description:
      "Friendly and upbeat, with confident clarity and human warmth.",
    sampleText:
      "Hey there, I'd love to be your voice. My name is Tessa, and I sound friendly and upbeat.",
    aliases: ["tessa"],
  },
  {
    key: "eddy",
    displayName: "Eddy",
    description:
      "Deep and steady, with grounded delivery for strong statements.",
    sampleText:
      "Hi, I'm Eddy. I use a deep, steady tone when you want your words to feel strong.",
    aliases: ["eddy", "eddie"],
  },
  {
    key: "flo",
    displayName: "Flo",
    description:
      "Light and conversational, with smooth pace for natural day-to-day speech.",
    sampleText:
      "Hi, I'm Flo. I sound light and conversational for natural day-to-day speech.",
    aliases: ["flo", "flora"],
  },
  {
    key: "zarzaur",
    displayName: "Zarzaur",
    description:
      "Bold and confident, with a rich resonant tone that commands attention.",
    sampleText:
      "Hi, I'm Zarzaur. My voice is rich and resonant — made to be heard clearly and confidently.",
    aliases: ["zarzaur", "zarza"],
  },
];

// ── Gender map (used in Voice settings UI) ─────────────────────────────────
export const VOICE_GENDERS: Record<string, VoiceGender> = {
  karen: "Female",
  moira: "Female",
  samantha: "Female",
  tessa: "Female",
  flo: "Female",
  daniel: "Male",
  rishi: "Male",
  eddy: "Male",
  zarzaur: "Male",
};

// ── Avatar map — colored circle with emoji glyph per voice persona ────────
// Personas chosen to match each voice's character. Colors tuned to feel
// distinct and pleasant in both light + dark mode (mid-tone saturated hues).
export const VOICE_AVATARS: Record<string, VoiceAvatar> = {
  karen: { initials: "KA", color: "#FF6B9D", emoji: "👩‍💼" },
  daniel: { initials: "DA", color: "#5C7CFF", emoji: "👨‍💼" },
  moira: { initials: "MO", color: "#FF8C42", emoji: "👩‍🦰" },
  rishi: { initials: "RI", color: "#4CAF82", emoji: "👨‍💼" },
  samantha: { initials: "SA", color: "#A855F7", emoji: "👩‍🎤" },
  tessa: { initials: "TE", color: "#F59E0B", emoji: "👩" },
  eddy: { initials: "ED", color: "#374151", emoji: "🧔" },
  flo: { initials: "FL", color: "#06B6D4", emoji: "👩‍🎨" },
  zarzaur: { initials: "ZA", color: "#DC2626", emoji: "👨‍🎤" },
};

// ── Canonical curated voice keys (used to filter device voices) ───────────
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

export function getCuratedVoiceProfileByName(
  name: string,
): CuratedVoiceProfile | null {
  const key = normaliseVoiceName(name);
  return profileByAlias.get(key) ?? null;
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
  const byCanonical = new Map<
    string,
    T & { curatedProfile: CuratedVoiceProfile }
  >();

  for (const voice of voices) {
    const profile = getCuratedVoiceProfileByName(voice.name);
    if (!profile) continue;
    if (byCanonical.has(profile.key)) continue;
    byCanonical.set(profile.key, {
      ...voice,
      name: profile.displayName,
      curatedProfile: profile,
    });
  }

  return CURATED_VOICE_PROFILES.map((profile) =>
    byCanonical.get(profile.key),
  ).filter((voice): voice is T & { curatedProfile: CuratedVoiceProfile } =>
    Boolean(voice),
  );
}
