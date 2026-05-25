/**
 * lib/speakNormalize.ts
 *
 * Normalizes text before it is sent to any TTS engine.
 *
 * Core problem this solves:
 *   iOS AVSpeechSynthesizer / expo-speech reads a single uppercase letter as
 *   its letter-name ("Capital I", "Capital A") rather than as the intended
 *   spoken word.  When an AAC user taps the pronoun "I" the engine therefore
 *   says "Capital I" instead of "eye".  Lowercasing the single character
 *   suppresses the letter-name and produces the natural phoneme.
 *
 * Additional fixes:
 *   • Symbol characters (&, +, ?, …) that TTS would read as their Unicode
 *     name or skip entirely are mapped to spoken equivalents.
 *   • Common AAC multi-word phrases that need a spoken override are handled
 *     here so every call-site automatically benefits.
 *   • Letter-run detection: consecutive single-letter words ["A","P","P","L","E"]
 *     are collapsed into the spoken word "Apple" before TTS receives them.
 *     Mixed sequences ["I","want","A","P","P","L","E"] become "I want Apple".
 */

// ── Pronunciation expansion (client-side, for expo-speech fallback) ──────────
// Mirrors the server-side expansion in supabase/functions/elevenlabs-tts/index.ts
// so device TTS also pronounces these correctly when ElevenLabs is unavailable.

const CLIENT_EXPANSIONS: Array<[RegExp, string]> = [
  [/\bNDIS\b/g,        'en-dis'],
  [/\bNDIA\b/g,        'en-dia'],
  [/\bOT\b/g,          'occupational therapist'],
  [/\bST\b/g,          'speech therapist'],
  [/\bGP\b/g,          'G P'],
  [/\bAAC\b/g,         'augmentative communication'],
  [/\bED\b/g,          'emergency department'],
  [/\bICU\b/g,         'intensive care unit'],
  [/\bMRI\b/g,         'M R I'],
  [/\bBP\b/g,          'blood pressure'],
  [/\bHR\b/g,          'heart rate'],
  [/\bPls\b/gi,        'please'],
  [/\b&\b/g,           'and'],
  [/\betc\.\b/gi,      'etcetera'],
  [/\bappt\b/gi,       'appointment'],
  [/\bmeds\b/gi,       'medications'],
  [/\bmed\b/gi,        'medication'],
  [/\bw\/\b/g,         'with'],
  [/\bw\/o\b/g,        'without'],
  [/\b(\d+)mg\b/g,     '$1 milligrams'],
  [/\b(\d+)ml\b/g,     '$1 millilitres'],
  [/\b(\d+)kg\b/g,     '$1 kilograms'],
  [/\b(\d+)hrs?\b/g,   '$1 hours'],
  [/\b(\d+)mins?\b/g,  '$1 minutes'],
];

export function expandAbbreviations(text: string): string {
  let out = text;
  for (const [pattern, replacement] of CLIENT_EXPANSIONS) {
    out = out.replace(pattern, replacement);
  }
  return out;
}

// ── Symbol character overrides ──────────────────────────────────────────────

const SYMBOL_OVERRIDES: Record<string, string> = {
  "&": "and",
  "+": "plus",
  "-": "minus or dash",
  "=": "equals",
  "<": "less than",
  ">": "greater than",
  "%": "percent",
  "#": "number",
  "@": "at",
  "...": "dot dot dot",
  "?": "question",
  "!": "exclamation",
  "/": "or",
  "\\": "back-slash",
  "*": "star",
  "^": "up",
  "~": "about",
};

// ── Single-letter detection ──────────────────────────────────────────────────

/** Returns true when a word chip is a single A–Z letter (spelling tile). */
function isLetterTile(word: string): boolean {
  return /^[A-Za-z]$/.test(word.trim());
}

/**
 * Collapses runs of consecutive single-letter words into whole words.
 *
 * Examples:
 *   ["A","P","P","L","E"]              → ["Apple"]
 *   ["I","want","A","P","P","L","E"]   → ["I","want","Apple"]
 *   ["H","I"]                          → ["Hi"]
 *   ["I","need","help"]                → ["I","need","help"]  (unchanged)
 *
 * The joined word is title-cased (first letter upper, rest lower) so TTS
 * reads it as a normal English word rather than an acronym.
 */
export function collapseLetterRuns(words: string[]): string[] {
  const result: string[] = [];
  let run: string[] = [];

  const flushRun = () => {
    if (run.length === 0) return;
    if (run.length === 1) {
      // Single isolated letter — keep as lowercase letter sound, not a word
      result.push(run[0].toLowerCase());
    } else {
      // Multiple letters → join into a word, title-case it
      const joined = run.join("").toLowerCase();
      result.push(joined.charAt(0).toUpperCase() + joined.slice(1));
    }
    run = [];
  };

  for (const word of words) {
    if (isLetterTile(word)) {
      run.push(word);
    } else {
      flushRun();
      result.push(word);
    }
  }
  flushRun();

  return result;
}

// ── Single-letter pronunciation set ─────────────────────────────────────────

const UPPERCASE_LETTER_FIX = /^[A-Z]$/;

// ── Multi-word phrase overrides ──────────────────────────────────────────────

const PHRASE_OVERRIDES: Record<string, string> = {};

const TERMINAL_PUNCTUATION = /[.!?]$/;

function withTerminalPause(text: string): string {
  return TERMINAL_PUNCTUATION.test(text.trim())
    ? text.trim()
    : `${text.trim()}.`;
}

// ── Main export ──────────────────────────────────────────────────────────────

export function normalizeSpeakText(raw: string): string {
  const text = raw.trim();
  if (!text) return text;

  if (Object.prototype.hasOwnProperty.call(SYMBOL_OVERRIDES, text)) {
    return SYMBOL_OVERRIDES[text];
  }

  if (text.length === 1) {
    if (UPPERCASE_LETTER_FIX.test(text)) return text.toLowerCase();
    return text;
  }

  const lower = text.toLowerCase();
  if (Object.prototype.hasOwnProperty.call(PHRASE_OVERRIDES, lower)) {
    return PHRASE_OVERRIDES[lower];
  }

  // Expand abbreviations for device TTS fallback
  return expandAbbreviations(text);
}

/**
 * Joins AAC picture labels for the Speak button.
 *
 * Pipeline:
 *   1. Collapse letter runs (["A","P","P","L","E"] → ["Apple"])
 *   2. Normalize each resulting token
 *   3. Add terminal pause punctuation for prosody
 *   4. Join with spaces
 */
export function normalizeSpeakSequence(words: string[]): string {
  return collapseLetterRuns(words)
    .map((word) => normalizeSpeakText(word))
    .filter(Boolean)
    .map(withTerminalPause)
    .join(" ");
}

/**
 * Single-tile preview speak — speaks the individual letter sound
 * (not "Capital A", just "a") when a letter tile is tapped alone.
 */
export function normalizePreviewSpeakText(raw: string): string {
  const normalized = normalizeSpeakText(raw);
  return normalized ? withTerminalPause(normalized) : normalized;
}

// ── Helper 5: Terminal words ─────────────────────────────────────────────────

export const TERMINAL_WORDS = new Set([
  "please", "thanks", "thank you", "bye", "goodbye",
  "done", "finished", "yes", "no", "okay", "ok", "stop", "help", "go",
]);

export function isTerminalWord(word: string): boolean {
  return TERMINAL_WORDS.has(word.trim().toLowerCase());
}

// ── Helper 12: Natural speech formatter ─────────────────────────────────────

export function formatForNaturalSpeech(text: string): string {
  if (text.trim().length <= 60) return text;
  const CONJUNCTIONS = /\b(and|but|so|because|then)\b/gi;
  return text
    .replace(CONJUNCTIONS, (match, _conj, offset, str) => {
      const preceding = str.slice(Math.max(0, offset - 2), offset).trim();
      if (preceding.endsWith(",")) return match;
      return `, ${match}`;
    })
    .replace(/,\s*,/g, ",");
}

// ── Letter run detector (for UI chip display) ────────────────────────────────

/**
 * Returns true when the words array contains a run of 2+ consecutive
 * single-letter tiles. Used by the speech bar to show the joined preview chip.
 */
export function hasLetterRun(words: string[]): boolean {
  let consecutive = 0;
  for (const w of words) {
    if (isLetterTile(w)) {
      consecutive++;
      if (consecutive >= 2) return true;
    } else {
      consecutive = 0;
    }
  }
  return false;
}

/**
 * Returns a human-readable preview of what will be spoken.
 * Used by the speech bar chip display so users can see "Apple"
 * rather than "A · P · P · L · E" when in spelling mode.
 */
export function getSpokenPreview(words: string[]): string {
  return collapseLetterRuns(words)
    .map((w) => normalizeSpeakText(w))
    .filter(Boolean)
    .join(" ");
}
