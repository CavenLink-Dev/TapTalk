import { normaliseAliasKey } from '@/lib/symbol-normalize';

export interface PhraseOverride {
  canonical: string;
  candidates: string[];
  blocked?: string[];
}

export interface CandidatePoolEntry {
  word: string;
  weight: number;
}

export interface DiversityRules {
  blockedByPhrase: Record<string, string[]>;
  genericSymbols: string[];
}

export interface PhraseCandidate {
  word: string;
  probability: number;
  reason: string;
}

/**
 * Phrase-level explicit mappings.
 * Canonical stays stable for consistency; candidates provide variety.
 */
export const PHRASE_OVERRIDES: Record<string, PhraseOverride> = {
  yes: {
    canonical: 'yes',
    candidates: ['yes', 'agree', 'ok'],
    blocked: ['thank you', 'good job'],
  },
  'thank you': {
    canonical: 'thank you',
    candidates: ['thank you', 'thanks', 'grateful'],
    blocked: ['yes', 'agree', 'ok', 'good'],
  },
  'i like it': {
    canonical: 'i like it',
    candidates: ['i like it', 'like', 'good'],
  },
  'i do not like it': {
    canonical: 'i do not like it',
    candidates: ['i do not like it', "don't like", 'not good', 'angry'],
  },
  'not now': {
    canonical: 'not now',
    candidates: ['not now', 'later', 'wait'],
  },
  "i don't want to": {
    canonical: "don't want",
    candidates: ["don't want", 'stop', 'all done', 'no'],
  },
  'i do not want to': {
    canonical: "don't want",
    candidates: ["don't want", 'stop', 'all done', 'no'],
  },
  'i hate you': {
    canonical: 'angry',
    candidates: ['angry', 'upset', 'sad', "don't like"],
  },
  'not happy': {
    canonical: 'angry',
    candidates: ['angry', 'sad', 'upset'],
  },
  'i am not happy': {
    canonical: 'angry',
    candidates: ['angry', 'sad', 'upset'],
  },
  'help me': {
    canonical: 'help',
    candidates: ['help', 'i need help', 'support'],
  },
  'i need a break': {
    canonical: 'break',
    candidates: ['break', 'quiet', 'rest', 'stop'],
  },
  'more please': {
    canonical: 'more',
    candidates: ['more', 'please'],
  },
  "i don't like that": {
    canonical: "don't like",
    candidates: ["don't like", 'no', 'stop', 'angry'],
  },
  'i feel sick': {
    canonical: 'sick',
    candidates: ['sick', 'hurt', 'doctor'],
  },
  'toilet please': {
    canonical: 'toilet',
    candidates: ['toilet', 'bathroom', 'please'],
  },
  "i'm hungry": {
    canonical: 'hungry',
    candidates: ['hungry', 'eat', 'food'],
  },
  "i'm thirsty": {
    canonical: 'thirsty',
    candidates: ['thirsty', 'drink', 'water'],
  },
  "i'm tired": {
    canonical: 'tired',
    candidates: ['tired', 'sleep', 'rest'],
  },
  "i'm in pain": {
    canonical: 'pain',
    candidates: ['pain', 'hurt', 'help'],
  },
  'can you repeat': {
    canonical: 'repeat',
    candidates: ['repeat', "don't understand", 'help'],
  },
  "i don't understand": {
    canonical: "don't understand",
    candidates: ["don't understand", 'what', 'help'],
  },
  'go away': {
    canonical: 'go away',
    candidates: ['go away', 'stop', 'no'],
  },
  'come here': {
    canonical: 'come',
    candidates: ['come', 'here'],
  },
  'i love you': {
    canonical: 'i love you',
    candidates: ['i love you', 'love', 'heart'],
  },
  'good morning': {
    canonical: 'good morning',
    candidates: ['good morning', 'morning', 'hello'],
  },
  'good night': {
    canonical: 'good night',
    candidates: ['good night', 'night', 'sleep'],
  },
  'excuse me': {
    canonical: 'excuse me',
    candidates: ['excuse me', 'please', 'help'],
  },
};

/**
 * Semantic candidate pools.
 * Weights are relative preference scores.
 */
export const CANDIDATE_POOLS: Record<string, CandidatePoolEntry[]> = {
  agreement: [
    { word: 'yes', weight: 1.0 },
    { word: 'agree', weight: 0.8 },
    { word: 'ok', weight: 0.6 },
  ],
  gratitude: [
    { word: 'thank you', weight: 1.0 },
    { word: 'thanks', weight: 0.85 },
    { word: 'grateful', weight: 0.7 },
  ],
  refusal: [
    { word: 'no', weight: 1.0 },
    { word: "don't want", weight: 0.9 },
    { word: 'stop', weight: 0.75 },
    { word: 'all done', weight: 0.65 },
  ],
  anger: [
    { word: 'angry', weight: 1.0 },
    { word: 'upset', weight: 0.82 },
    { word: 'sad', weight: 0.7 },
  ],
  delay: [
    { word: 'not now', weight: 1.0 },
    { word: 'later', weight: 0.82 },
    { word: 'wait', weight: 0.75 },
  ],
  help: [
    { word: 'help', weight: 1.0 },
    { word: 'i need help', weight: 0.9 },
    { word: 'support', weight: 0.7 },
  ],
  pain: [
    { word: 'pain', weight: 1.0 },
    { word: 'hurt', weight: 0.92 },
    { word: 'sick', weight: 0.66 },
  ],
  hunger: [
    { word: 'hungry', weight: 1.0 },
    { word: 'eat', weight: 0.85 },
    { word: 'food', weight: 0.7 },
  ],
  thirst: [
    { word: 'thirsty', weight: 1.0 },
    { word: 'drink', weight: 0.85 },
    { word: 'water', weight: 0.75 },
  ],
  affection: [
    { word: 'i love you', weight: 1.0 },
    { word: 'love', weight: 0.9 },
    { word: 'heart', weight: 0.7 },
  ],
  greeting: [
    { word: 'hello', weight: 1.0 },
    { word: 'good morning', weight: 0.85 },
    { word: 'good night', weight: 0.8 },
  ],
};

/**
 * Diversity guard: blocks generic "same icon" semantics for specific phrases.
 */
export const DIVERSITY_RULES: DiversityRules = {
  blockedByPhrase: {
    'thank you': ['yes', 'agree', 'ok', 'good'],
    yes: ['thank you', 'thanks', 'grateful'],
    'i like it': ['yes', 'agree'],
    'i do not like it': ['yes', 'thank you', 'thanks'],
  },
  genericSymbols: ['yes', 'good', 'ok', 'okay', 'thumbs up'],
};

function clampProbability(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function addCandidate(
  map: Map<string, PhraseCandidate>,
  word: string,
  probability: number,
  reason: string,
): void {
  const key = normaliseAliasKey(word);
  if (!key) return;
  const next: PhraseCandidate = { word: key, probability: clampProbability(probability), reason };
  const prev = map.get(key);
  if (!prev || next.probability > prev.probability) map.set(key, next);
}

function detectConcepts(phrase: string): Array<{ concept: string; score: number }> {
  const results: Array<{ concept: string; score: number }> = [];
  const has = (re: RegExp): boolean => re.test(phrase);

  if (has(/\b(thank|thanks|thank you)\b/)) results.push({ concept: 'gratitude', score: 0.95 });
  if (has(/\b(yes|yeah|yep|agree)\b/)) results.push({ concept: 'agreement', score: 0.9 });
  if (has(/\b(no|not|never|don't|do not)\b/) && has(/\b(want|like)\b|^no$/)) {
    results.push({ concept: 'refusal', score: 0.92 });
  }
  if (has(/\b(not now|later|wait)\b/)) results.push({ concept: 'delay', score: 0.88 });
  if (has(/\b(hate|angry|mad|upset|not happy)\b/)) results.push({ concept: 'anger', score: 0.9 });
  if (has(/\b(help|support|assist)\b/)) results.push({ concept: 'help', score: 0.92 });
  if (has(/\b(pain|hurt|sick|unwell)\b/)) results.push({ concept: 'pain', score: 0.9 });
  if (has(/\b(hungry|eat|food)\b/)) results.push({ concept: 'hunger', score: 0.88 });
  if (has(/\b(thirsty|drink|water)\b/)) results.push({ concept: 'thirst', score: 0.88 });
  if (has(/\b(love)\b/)) results.push({ concept: 'affection', score: 0.9 });
  if (has(/\b(hello|morning|night|good morning|good night)\b/)) {
    results.push({ concept: 'greeting', score: 0.82 });
  }

  return results.sort((a, b) => b.score - a.score);
}

function addSemanticFallbacks(phrase: string, map: Map<string, PhraseCandidate>): void {
  if (/\b(not happy|am not happy|is not happy|isn't happy)\b/.test(phrase)) {
    addCandidate(map, 'angry', 0.78, 'negated_emotion');
    addCandidate(map, 'sad', 0.72, 'negated_emotion');
    addCandidate(map, 'upset', 0.66, 'negated_emotion');
  }

  if (/\bhate\b/.test(phrase)) {
    addCandidate(map, 'angry', 0.9, 'hate_rewrite');
    addCandidate(map, 'upset', 0.78, 'hate_rewrite');
    addCandidate(map, "don't like", 0.74, 'hate_rewrite');
    addCandidate(map, 'sad', 0.55, 'hate_rewrite');
  }

  if (/\b(don't want to|do not want to|don't want|do not want)\b/.test(phrase)) {
    addCandidate(map, "don't want", 0.9, 'refusal_rewrite');
    addCandidate(map, 'stop', 0.7, 'refusal_rewrite');
    addCandidate(map, 'all done', 0.62, 'refusal_rewrite');
    addCandidate(map, 'no', 0.58, 'refusal_rewrite');
  }
}

function applyDiversityGuards(phrase: string, candidates: PhraseCandidate[]): PhraseCandidate[] {
  const blocked = new Set<string>([
    ...(DIVERSITY_RULES.blockedByPhrase[phrase] ?? []),
    ...(PHRASE_OVERRIDES[phrase]?.blocked ?? []),
  ].map((entry) => normaliseAliasKey(entry)));

  return candidates.filter((candidate) => {
    const key = normaliseAliasKey(candidate.word);
    if (!key) return false;
    if (blocked.has(key)) return false;

    // Generic icons are allowed for direct agreement phrases only.
    if (phrase !== 'yes' && DIVERSITY_RULES.genericSymbols.includes(key)) return false;
    return true;
  });
}

export function buildPhraseCandidates(input: string, limit = 12): PhraseCandidate[] {
  const phrase = normaliseAliasKey(input);
  if (!phrase) return [];

  const candidates = new Map<string, PhraseCandidate>();
  const override = PHRASE_OVERRIDES[phrase];

  if (override) {
    addCandidate(candidates, override.canonical, 1.0, 'phrase_override_canonical');
    override.candidates.forEach((word, idx) =>
      addCandidate(candidates, word, 0.92 - idx * 0.06, 'phrase_override_candidate'),
    );
  }

  addSemanticFallbacks(phrase, candidates);

  const conceptMatches = detectConcepts(phrase);
  for (const { concept, score } of conceptMatches) {
    for (const poolEntry of CANDIDATE_POOLS[concept] ?? []) {
      addCandidate(
        candidates,
        poolEntry.word,
        score * poolEntry.weight,
        `concept_${concept}`,
      );
    }
  }

  // Always include original phrase + token-level options as last-chance paths.
  addCandidate(candidates, phrase, 0.45, 'original_phrase');
  const tokens = phrase.split(/\s+/).filter(Boolean);
  for (const token of tokens) {
    addCandidate(candidates, token, 0.28, 'token_fallback');
  }

  const ranked = Array.from(candidates.values()).sort((a, b) => b.probability - a.probability);
  return applyDiversityGuards(phrase, ranked).slice(0, limit);
}
