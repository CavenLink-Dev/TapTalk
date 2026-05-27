const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface ElevenLabsApiVoice {
  voice_id?: string;
  voiceId?: string;
  name?: string;
  category?: string;
  description?: string | null;
  preview_url?: string | null;
  previewUrl?: string | null;
  labels?: Record<string, string>;
}

type CuratedVoice = {
  key: string;
  name: string;
  id: string;
  aliases: string[];
};

const CURATED_VOICES: CuratedVoice[] = [
  // Female
  {
    key: "alice",
    name: "Alice",
    id: "Xb7hH8MSUJpSbSDYk0k2",
    aliases: ["alice"],
  },
  {
    key: "jessica",
    name: "Jessica",
    id: "cgSgspJ2msm6clMCkdW9",
    aliases: ["jessica"],
  },
  {
    key: "matilda",
    name: "Matilda",
    id: "XrExE9yKIg1WjnnlVkGX",
    aliases: ["matilda"],
  },
  // Male
  {
    key: "liam",
    name: "Liam",
    id: "TX3LPaxmHKxFdv7VOQHJ",
    aliases: ["liam"],
  },
  {
    key: "daniel",
    name: "Daniel",
    id: "onwK4e9ZLuTAKqWW03F9",
    aliases: ["daniel"],
  },
  {
    key: "charlie",
    name: "Charlie",
    id: "IKne3meq5aSn9XLyUdCD",
    aliases: ["charlie"],
  },
];

const CURATED_BY_ID = new Map<string, CuratedVoice>(
  CURATED_VOICES.map((voice) => [voice.id, voice]),
);

const CURATED_BY_ALIAS = (() => {
  const map = new Map<string, CuratedVoice>();
  for (const voice of CURATED_VOICES) {
    for (const alias of voice.aliases) {
      map.set(normaliseVoiceName(alias), voice);
    }
  }
  return map;
})();

function normaliseVoiceName(value: string): string {
  return value.toLowerCase().replace(/[^a-z]/g, "");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const apiKey = Deno.env.get("ELEVENLABS_API_KEY");
    if (!apiKey) throw new Error("ELEVENLABS_API_KEY not set");

    const response = await fetch("https://api.elevenlabs.io/v1/voices", {
      method: "GET",
      headers: {
        "xi-api-key": apiKey,
        accept: "application/json",
      },
    });

    if (!response.ok) {
      const message = await response.text();
      return new Response(
        JSON.stringify({
          error: message || "Failed to fetch ElevenLabs voices",
        }),
        {
          status: response.status,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    const data = await response.json();
    const deduped = new Map<
      string,
      {
        voice_id: string;
        name: string;
        category: string;
        description: string | null;
        preview_url: string | null;
        labels: Record<string, string>;
      }
    >();

    for (const voice of (data.voices ?? []) as ElevenLabsApiVoice[]) {
      const voiceId = voice.voice_id ?? voice.voiceId ?? "";
      if (!voiceId) continue;

      const rawName = voice.name ?? "";
      const byId = CURATED_BY_ID.get(voiceId);
      const byAlias = CURATED_BY_ALIAS.get(normaliseVoiceName(rawName));
      const curated = byId ?? byAlias;

      if (!curated || deduped.has(curated.key)) continue;

      deduped.set(curated.key, {
        voice_id: voiceId,
        name: curated.name,
        category: voice.category ?? "premade",
        description: voice.description ?? null,
        preview_url: voice.preview_url ?? voice.previewUrl ?? null,
        labels: voice.labels ?? {},
      });
    }

    const voices = CURATED_VOICES.map((voice) => deduped.get(voice.key))
      .filter((voice): voice is NonNullable<typeof voice> => Boolean(voice))
      .map((voice) => ({
        ...voice,
      }))
      .filter((voice) => voice.voice_id.length > 0);

    return new Response(JSON.stringify({ voices }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
