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
 */

// ── Symbol character overrides ──────────────────────────────────────────────

/** Exact-match tokens (trimmed) that need explicit spoken replacements. */
const SYMBOL_OVERRIDES: Record<string, string> = {
  '&':   'and',
  '+':   'plus',
  '-':   'minus or dash',
  '=':   'equals',
  '<':   'less than',
  '>':   'greater than',
  '%':   'percent',
  '#':   'number',
  '@':   'at',
  '...': 'dot dot dot',
  '?':   'question',
  '!':   'exclamation',
  '/':   'or',
  '\\':  'back-slash',
  '*':   'star',
  '^':   'up',
  '~':   'about',
};

// ── Single-letter pronunciation set ─────────────────────────────────────────

/**
 * Uppercase single characters that iOS TTS announces as "Capital X".
 * Lowercasing prevents the letter-name announcement while keeping the
 * intended phoneme identical (the pronoun "I" and the letter "i" sound
 * the same; the article "A" and the letter "a" sound the same).
 */
const UPPERCASE_LETTER_FIX = /^[A-Z]$/;

// ── Multi-word phrase overrides ──────────────────────────────────────────────

/**
 * Whole-phrase replacements for AAC labels that look unusual but need a
 * natural spoken form.  Keys must be lowercased for the lookup below.
 */
const PHRASE_OVERRIDES: Record<string, string> = {
  // Add per-report entries here as new issues surface, e.g.:
  // 'all done': 'all done',  // already fine; just a template
};

const TERMINAL_PUNCTUATION = /[.!?]$/;

function withTerminalPause(text: string): string {
  return TERMINAL_PUNCTUATION.test(text.trim()) ? text.trim() : `${text.trim()}.`;
}

// ── Helper 5: Terminal words that signal a sentence boundary ──────────────────
// When the last word in a sequence contains one of these, the next symbol's
// utterance gets a slightly heavier pause (achieved via an extra full stop).
const TERMINAL_WORDS = new Set([
  'please', 'thanks', 'thank you', 'bye', 'goodbye', 'done', 'finished',
  'yes', 'no', 'okay', 'ok', 'stop', 'help', 'go',
]);

export function isTerminalWord(word: string): boolean {
  return TERMINAL_WORDS.has(word.trim().toLowerCase());
}

// ── Helper 12: Natural speech formatter for long keyboard sentences ───────────
/**
 * Inserts commas before coordinating conjunctions in sentences over 60
 * characters, so TTS engines produce natural pauses instead of one long breath.
 *
 * Rules:
 *   - Only triggers for text longer than 60 characters
 *   - Inserts comma before: and, but, so, because, then
 *   - Never inserts two consecutive commas
 *   - Leaves short phrases completely untouched
 *
 * Usage: keyboard.tsx before speak() fires on long typed text.
 */
export function formatForNaturalSpeech(text: string): string {
  if (text.trim().length <= 60) return text;
  const CONJUNCTIONS = /\b(and|but|so|because|then)\b/gi;
  return text
    .replace(CONJUNCTIONS, (match, conj, offset, str) => {
      // Don't insert if there's already a comma immediately before
      const preceding = str.slice(Math.max(0, offset - 2), offset).trim();
      if (preceding.endsWith(',')) return match;
      return `, ${conj}`;
    })
    // Clean up any double commas created by edge cases
    .replace(/,\s*,/g, ',');
}

// ── Main export ──────────────────────────────────────────────────────────────

/**
 * Normalize `raw` text before passing it to `Speech.speak` or ElevenLabs.
 *
 * - Empty / whitespace-only input is returned as-is.
 * - Symbol characters are replaced with their spoken equivalent.
 * - Single uppercase letters are lowercased to suppress "Capital X" reading.
 * - Any other single character is returned unchanged.
 * - Multi-word text is returned unchanged unless a phrase override applies.
 *
 * This function is intentionally conservative: it touches only the known
 * problem cases so it cannot accidentally alter a well-formed sentence.
 */
export function normalizeSpeakText(raw: string): string {
  const text = raw.trim();
  if (!text) return text;

  // 1. Exact-match symbol override (e.g. "&" → "and")
  if (Object.prototype.hasOwnProperty.call(SYMBOL_OVERRIDES, text)) {
    return SYMBOL_OVERRIDES[text];
  }

  // 2. Single character: lowercase uppercase letters to suppress "Capital X"
  if (text.length === 1) {
    if (UPPERCASE_LETTER_FIX.test(text)) return text.toLowerCase();
    return text;
  }

  // 3. Multi-word phrase override
  const lower = text.toLowerCase();
  if (Object.prototype.hasOwnProperty.call(PHRASE_OVERRIDES, lower)) {
    return PHRASE_OVERRIDES[lower];
  }

  // 4. Default: return unchanged
  return text;
}

/**
 * Joins AAC picture labels with a tiny phrase boundary between each selected
 * picture. Native TTS engines do not expose a reliable short-pause API, but a
 * light full stop gives AVSpeech/Android TTS enough prosody to finish consonants
 * like the "k" in "park" before moving on.
 */
export function normalizeSpeakSequence(words: string[]): string {
  return words
    .map((word) => normalizeSpeakText(word))
    .filter(Boolean)
    .map(withTerminalPause)
    .join(' ');
}

/**
 * Single-tile previews are short enough that final consonants can get clipped
 * by some device voices. A terminal full stop encourages a complete utterance.
 */
export function normalizePreviewSpeakText(raw: string): string {
  const normalized = normalizeSpeakText(raw);
  return normalized ? withTerminalPause(normalized) : normalized;
}

// ── Helper 5: Terminal words that signal a sentence boundary ─────────────────
// When the last word in a sequence is a terminal word, the next utterance
// gets a heavier pause (extra full stop in the normalised string).
export const TERMINAL_WORDS = new Set([
  'please', 'thanks', 'thank you', 'bye', 'goodbye', 'done', 'finished',
  'yes', 'no', 'okay', 'ok', 'stop', 'help', 'go',
]);

export function isTerminalWord(word: string): boolean {
  return TERMINAL_WORDS.has(word.trim().toLowerCase());
}

// ── Helper 12: Natural speech formatter for long keyboard sentences ───────────
/**
 * Inserts commas before coordinating conjunctions in sentences over 60
 * characters so TTS engines produce natural pauses.
 *
 * Rules:
 *   - Only triggers for text longer than 60 characters
 *   - Inserts comma before: and, but, so, because, then
 *   - Never inserts two consecutive commas
 *   - Leaves short phrases completely untouched
 */
export function formatForNaturalSpeech(text: string): string {
  if (text.trim().length <= 60) return text;
  const CONJUNCTIONS = /\b(and|but|so|because|then)\b/gi;
  return text
    .replace(CONJUNCTIONS, (match, _conj, offset, str) => {
      const preceding = str.slice(Math.max(0, offset - 2), offset).trim();
      if (preceding.endsWith(',')) return match;
      return `, ${match}`;
    })
    .replace(/,\s*,/g, ',');
}
