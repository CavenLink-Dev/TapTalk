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

const CURATED_ALIAS_MAP: Record<string, string> = {
  karen: "Karen",
  daniel: "Daniel",
  moira: "Moira",
  rishi: "Rishi",
  samantha: "Samantha",
  tessa: "Tessa",
  eddy: "Eddy",
  eddie: "Eddy",
  flo: "Flo",
  flora: "Flo",
};

const CURATED_ORDER = [
  "Karen",
  "Daniel",
  "Moira",
  "Rishi",
  "Samantha",
  "Tessa",
  "Eddy",
  "Flo",
];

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
      const rawName = voice.name ?? "";
      const canonicalName = CURATED_ALIAS_MAP[normaliseVoiceName(rawName)];
      const voiceId = voice.voice_id ?? voice.voiceId ?? "";
      if (!canonicalName || !voiceId) continue;
      if (deduped.has(canonicalName)) continue;
      deduped.set(canonicalName, {
        voice_id: voiceId,
        name: canonicalName,
        category: voice.category ?? "premade",
        description: voice.description ?? null,
        preview_url: voice.preview_url ?? voice.previewUrl ?? null,
        labels: voice.labels ?? {},
      });
    }

    const voices = CURATED_ORDER.map((name) => deduped.get(name))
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
