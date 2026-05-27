const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface TtsRequest {
  voiceId?: string;
  text?: string;
  speed?: number;
  pitch?: number;
}

// ── Pronunciation pre-processor ───────────────────────────────────────────────
// ElevenLabs reads acronyms, abbreviations and AAC-specific terms incorrectly.
// Expand them to their natural spoken form before sending to the API.
// Order matters — longer matches must come before shorter ones.

const SPOKEN_EXPANSIONS: Array<[RegExp, string]> = [
  // NDIS / Australian support system
  [/\bNDIS\b/g, "en-dis"],
  [/\bNDIA\b/g, "en-dia"],
  [/\bOT\b/g, "occupational therapist"],
  [/\bST\b/g, "speech therapist"],
  [/\bGP\b/g, "G P"],
  [/\bED\b/g, "emergency department"],
  [/\bICU\b/g, "intensive care unit"],
  [/\bAAC\b/g, "augmentative communication"],
  [/\bSIL\b/g, "supported independent living"],
  [/\bSTA\b/g, "short term accommodation"],
  [/\bMTA\b/g, "medium term accommodation"],
  [/\bILO\b/g, "individualised living option"],
  [/\bSDA\b/g, "specialist disability accommodation"],
  [/\bABA\b/g, "applied behaviour analysis"],
  [/\bCBS\b/g, "capacity building supports"],
  // Medical / clinical
  [/\bMRI\b/g, "M R I"],
  [/\bCT\b/g, "C T scan"],
  [/\bEEG\b/g, "E E G"],
  [/\bECG\b/g, "E C G"],
  [/\bBMI\b/g, "B M I"],
  [/\bBP\b/g, "blood pressure"],
  [/\bHR\b/g, "heart rate"],
  [/\bOT's\b/g, "occupational therapist's"],
  [/\bGP's\b/g, "G P's"],
  // Common abbreviations that get mispronounced
  [/\bPls\b/gi, "please"],
  [/\bThanks\b/gi, "thank you"],
  [/\bw\/\b/g, "with"],
  [/\bw\/o\b/g, "without"],
  [/\b&\b/g, "and"],
  [/\betc\.\b/gi, "etcetera"],
  [/\bappt\b/gi, "appointment"],
  [/\bmeds\b/gi, "medications"],
  [/\bmed\b/gi, "medication"],
  // Numbers that trip up TTS
  [/\b(\d+)x\b/g, "$1 times"],
  [/\b(\d+)mg\b/g, "$1 milligrams"],
  [/\b(\d+)ml\b/g, "$1 millilitres"],
  [/\b(\d+)kg\b/g, "$1 kilograms"],
  [/\b(\d+)km\b/g, "$1 kilometres"],
  [/\b(\d+)cm\b/g, "$1 centimetres"],
  [/\b(\d+)hrs?\b/g, "$1 hours"],
  [/\b(\d+)mins?\b/g, "$1 minutes"],
];

function expandForSpeech(text: string): string {
  let out = text;
  for (const [pattern, replacement] of SPOKEN_EXPANSIONS) {
    out = out.replace(pattern, replacement);
  }
  return out;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    if (req.method !== "POST") {
      return new Response(JSON.stringify({ error: "Method not allowed" }), {
        status: 405,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const apiKey = Deno.env.get("ELEVENLABS_API_KEY");
    if (!apiKey) throw new Error("ELEVENLABS_API_KEY not set");

    const body = (await req.json()) as TtsRequest;
    const voiceId = body.voiceId?.trim() ?? "";
    const rawText = body.text?.trim() ?? "";
    const speed = Math.min(Math.max(body.speed ?? 1.0, 0.5), 2.0);

    if (!voiceId || !/^[A-Za-z0-9_-]+$/.test(voiceId)) {
      return new Response(JSON.stringify({ error: "Invalid voiceId" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (!rawText || rawText.length > 1000) {
      return new Response(
        JSON.stringify({ error: "Text must be between 1 and 1000 characters" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    // Expand abbreviations and acronyms before sending to ElevenLabs
    const text = expandForSpeech(rawText);

    // Use the streaming endpoint with max latency optimization for AAC speed.
    // optimize_streaming_latency=4 trades minimal quality for fastest first-byte.
    const ttsUrl = new URL(
      `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}/stream`,
    );
    ttsUrl.searchParams.set("optimize_streaming_latency", "4");
    ttsUrl.searchParams.set("output_format", "mp3_22050_32");

    const response = await fetch(ttsUrl.toString(), {
      method: "POST",
      headers: {
        "xi-api-key": apiKey,
        accept: "audio/mpeg",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        text,
        // eleven_turbo_v2_5: optimised for low-latency, English-focused.
        // ~300-500ms faster first-byte than multilingual_v2 — critical for AAC.
        model_id: "eleven_turbo_v2_5",
        voice_settings: {
          // Higher stability = more consistent, clearer short phrases
          stability: 0.65,
          similarity_boost: 0.75,
          // Low style = less processing overhead and more direct delivery
          style: 0.15,
          use_speaker_boost: false,
          speed,
        },
      }),
    });

    if (!response.ok) {
      const message = await response.text();
      return new Response(
        JSON.stringify({ error: message || "Failed to generate speech" }),
        {
          status: response.status,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    // Collect streamed MP3 chunks into a single buffer for the client.
    const chunks: Uint8Array[] = [];
    const reader = response.body?.getReader();
    if (!reader) throw new Error("No response body");
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
    }
    let totalLen = 0;
    for (const c of chunks) totalLen += c.length;
    const merged = new Uint8Array(totalLen);
    let offset = 0;
    for (const c of chunks) {
      merged.set(c, offset);
      offset += c.length;
    }

    return new Response(merged, {
      headers: {
        ...corsHeaders,
        "Content-Type": "audio/mpeg",
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
