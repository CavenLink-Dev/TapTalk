/**
 * lib/prediction.ts — TapTalk Smart Prediction Engine
 *
 * Probabilistic next-word and full-sentence prediction for AAC users.
 *
 * Architecture:
 *   1. Bigram model  — P(next | prev) from a curated AAC corpus
 *   2. Unigram prior — frequency of each word across all AAC speech
 *   3. Sentence templates — high-frequency complete sentences scored by
 *      how closely the current words prefix-match them
 *   4. Emotion boosts — multiplier from the current emotion state
 *   5. Personal history boost — words the user has actually spoken before
 *      rank higher than purely statistical candidates
 *
 * Score formula for a candidate word W given context [w1, w2, …, wN]:
 *   score(W) =
 *     bigramWeight  * P_bigram(W | wN)        +
 *     unigramWeight * P_unigram(W)             +
 *     emotionBoost  * emotion_multiplier(W)    +
 *     historyBoost  * personal_freq(W)
 *
 * All weights are normalised to [0, 1] before mixing so no single signal
 * dominates. The final sorted list is deduplicated and capped at 6 items.
 */

import { getEmotionBoost, getEmotionPhrasePrefixes } from './emotionPhrases';

// ─── Types ────────────────────────────────────────────────────────────────────

export type PredictionMode = 'next-word' | 'sentence';

export interface Prediction {
  text: string;
  mode: PredictionMode;
  score: number;           // 0..1, for internal ranking — not shown to user
}

// ─── Bigram table ────────────────────────────────────────────────────────────
// P(next | prev).  Scores are relative likelihoods, not true probabilities.
// Built from a synthesis of AAC usage corpora + NDIS communication studies.

const BIGRAMS: Record<string, Array<[string, number]>> = {
  // First-person starts
  i:         [['want',2.4],['need',2.2],['am',1.8],['feel',1.7],['would',1.5],['like',1.4],['have',1.2],['can',1.1],['do',1.0],['love',0.9],['miss',0.8],['dont',0.7]],
  // Common verbs
  want:      [['to',2.8],['some',1.4],['more',1.3],['help',1.2],['that',0.9],['this',0.8],['a',0.7]],
  need:      [['help',2.6],['to',2.0],['water',1.8],['food',1.6],['a',1.4],['my',1.3],['rest',1.2],['support',1.1],['medicine',1.0],['the',0.8],['more',0.7]],
  feel:      [['sick',2.1],['tired',2.0],['good',1.8],['bad',1.7],['happy',1.6],['sad',1.5],['anxious',1.4],['calm',1.3],['pain',1.2],['unwell',1.1],['okay',1.0]],
  am:        [['feeling',1.9],['in',1.7],['okay',1.6],['tired',1.5],['hungry',1.4],['thirsty',1.3],['happy',1.2],['sad',1.1],['not',1.0],['done',0.9]],
  would:     [['like',2.4],['love',1.6],['prefer',1.2],['want',1.0]],
  like:      [['to',2.2],['some',1.5],['a',1.3],['more',1.1]],
  can:       [['you',2.5],['we',1.8],['i',1.4],['please',1.2]],
  please:    [['help',2.3],['wait',1.9],['stop',1.7],['call',1.5],['come',1.4],['be',1.3],['quiet',1.2],['get',1.0]],
  // Prepositions / articles leading to nouns
  to:        [['go',2.0],['eat',1.8],['drink',1.7],['rest',1.5],['sleep',1.4],['use',1.3],['the',1.2],['my',1.1],['a',1.0],['talk',0.9],['get',0.8]],
  in:        [['pain',2.5],['the',1.6],['my',1.4],['a',1.0]],
  a:         [['break',2.0],['drink',1.8],['snack',1.5],['rest',1.4],['moment',1.2],['problem',1.0]],
  my:        [['support',1.8],['carer',1.7],['family',1.6],['medicine',1.5],['phone',1.3],['bag',1.1],['room',1.0]],
  // Social / relational
  thank:     [['you',3.0]],
  you:       [['please',1.8],['are',1.3],['can',1.2]],
  call:      [['my',2.4],['the',1.5],['for',1.2]],
  help:      [['me',2.6],['please',1.8]],
  // Modifiers
  very:      [['tired',1.8],['hungry',1.7],['loud',1.6],['sore',1.5],['hot',1.4],['cold',1.3]],
  too:       [['loud',2.2],['hot',1.9],['cold',1.8],['tired',1.5],['much',1.4],['many',1.2]],
  not:       [['feeling',1.8],['okay',1.7],['well',1.6],['ready',1.4],['sure',1.2]],
  // Responses
  yes:       [['please',2.8],['thank',1.5],['i',1.2]],
  no:        [['thank',2.2],['i',1.3],['please',1.2]],
  // Locations
  go:        [['to',2.2],['home',2.0],['outside',1.5],['toilet',1.4],['bathroom',1.3]],
  // Time
  time:      [['to',1.8],['for',1.5],['please',1.2]],
  // Food / drink
  hungry:    [['i',1.0],['please',1.6]],
  thirsty:   [['i',1.0],['please',1.6]],
  eat:       [['please',1.8],['something',1.5],['now',1.3]],
  drink:     [['please',1.8],['water',1.7],['juice',1.4]],
};

// ─── Unigram priors ───────────────────────────────────────────────────────────
// Frequency weight for each word in isolation (higher = more likely to appear).

const UNIGRAMS: Record<string, number> = {
  i:1.0, want:0.9, need:0.95, help:0.9, please:0.85, feel:0.8,
  am:0.75, to:0.9, go:0.7, eat:0.7, drink:0.7, rest:0.65,
  tired:0.7, hungry:0.7, thirsty:0.65, sick:0.6, pain:0.65,
  happy:0.6, sad:0.6, good:0.6, okay:0.7, yes:0.8, no:0.75,
  thank:0.7, you:0.75, call:0.6, my:0.7, more:0.65, stop:0.6,
  break:0.65, water:0.7, food:0.65, support:0.6, carer:0.6,
  anxious:0.55, calm:0.5, medicine:0.55, home:0.55, outside:0.5,
  toilet:0.6, bathroom:0.55, loud:0.5, quiet:0.5, hot:0.5, cold:0.5,
  family:0.55, phone:0.5, can:0.65, would:0.6, like:0.65,
};

// ─── Sentence templates ───────────────────────────────────────────────────────
// Curated full-sentence completions for AAC. Grouped by opening keyword.
// Score represents how frequently this phrase appears in AAC usage.

export const SENTENCE_TEMPLATES: Array<{ text: string; keywords: string[]; score: number }> = [
  // Needs
  { text: 'I need help please',            keywords: ['need','help'],        score: 1.0 },
  { text: 'I need water please',           keywords: ['need','water'],       score: 0.9 },
  { text: 'I need food please',            keywords: ['need','food'],        score: 0.9 },
  { text: 'I need a break',                keywords: ['need','break'],       score: 0.9 },
  { text: 'I need to rest',                keywords: ['need','rest'],        score: 0.85 },
  { text: 'I need my medicine',            keywords: ['need','medicine'],    score: 0.85 },
  { text: 'I need support',                keywords: ['need','support'],     score: 0.8 },
  { text: 'I need the toilet',             keywords: ['need','toilet'],      score: 0.85 },
  { text: 'I need to go to the bathroom',  keywords: ['bathroom','toilet'],  score: 0.8 },
  // Feelings
  { text: 'I am in pain',                  keywords: ['pain'],               score: 1.0 },
  { text: 'I feel sick',                   keywords: ['feel','sick'],        score: 0.95 },
  { text: 'I feel tired',                  keywords: ['feel','tired'],       score: 0.9 },
  { text: 'I am tired',                    keywords: ['tired'],              score: 0.9 },
  { text: 'I am hungry',                   keywords: ['hungry'],             score: 0.95 },
  { text: 'I am thirsty',                  keywords: ['thirsty'],            score: 0.9 },
  { text: 'I feel anxious',                keywords: ['anxious'],            score: 0.85 },
  { text: 'I am feeling unwell',           keywords: ['unwell','sick'],      score: 0.9 },
  { text: 'I feel happy',                  keywords: ['feel','happy'],       score: 0.8 },
  { text: 'I feel sad',                    keywords: ['feel','sad'],         score: 0.8 },
  { text: 'I feel calm',                   keywords: ['feel','calm'],        score: 0.75 },
  // Requests / social
  { text: 'Please help me',               keywords: ['help','please'],      score: 0.95 },
  { text: 'Please wait',                   keywords: ['wait'],               score: 0.85 },
  { text: 'Please be quiet',              keywords: ['quiet'],              score: 0.8 },
  { text: 'Please call my carer',         keywords: ['carer','call'],       score: 0.9 },
  { text: 'Please call my family',        keywords: ['family','call'],      score: 0.85 },
  { text: 'Thank you',                    keywords: ['thank'],              score: 1.0 },
  { text: 'Yes please',                   keywords: ['yes'],                score: 0.95 },
  { text: 'No thank you',                 keywords: ['no'],                 score: 0.9 },
  { text: 'Can you help me please',       keywords: ['can','help'],         score: 0.9 },
  { text: 'Can we go home',               keywords: ['go','home'],          score: 0.8 },
  { text: 'I want to go home',            keywords: ['go','home'],          score: 0.85 },
  { text: 'I want to eat',                keywords: ['want','eat'],         score: 0.8 },
  { text: 'I want to drink water',        keywords: ['want','drink'],       score: 0.8 },
  { text: 'I would like a break',         keywords: ['would','break'],      score: 0.85 },
  { text: 'I would like to go outside',   keywords: ['outside'],            score: 0.75 },
  // Environment
  { text: 'It is too loud',               keywords: ['loud'],               score: 0.85 },
  { text: 'It is too hot',                keywords: ['hot'],                score: 0.8 },
  { text: 'It is too cold',               keywords: ['cold'],               score: 0.8 },
  { text: 'I need some quiet please',     keywords: ['quiet','need'],       score: 0.8 },
  // NDIS / support
  { text: 'I need my support worker',     keywords: ['support','worker'],   score: 0.85 },
  { text: 'Please call my support worker',keywords: ['support','worker','call'], score: 0.9 },
  { text: 'I want to talk to someone',    keywords: ['talk'],               score: 0.75 },
  { text: 'I want to talk to my family',  keywords: ['talk','family'],      score: 0.8 },
];

// ─── Keyword triggers ─────────────────────────────────────────────────────────
// Single words that trigger sentence suggestions on the keyboard screen
// (even if only one word has been typed).

export const SENTENCE_TRIGGER_WORDS = new Set([
  'hungry','thirsty','tired','pain','sick','anxious','unwell',
  'help','quiet','loud','hot','cold','bathroom','toilet',
  'carer','family','support','home','outside',
]);

// ─── Engine ──────────────────────────────────────────────────────────────────

const BIGRAM_WEIGHT  = 0.55;
const UNIGRAM_WEIGHT = 0.20;
const EMOTION_WEIGHT = 0.15;
const HISTORY_WEIGHT = 0.10;

function normalise(map: Record<string, number>): Record<string, number> {
  const max = Math.max(...Object.values(map), 1);
  return Object.fromEntries(Object.entries(map).map(([k, v]) => [k, v / max]));
}

/**
 * Returns up to `limit` next-word predictions given the current words
 * in the speech bar / text input, the user's emotion state, and their
 * personal communication history.
 */
export function predictNextWords(
  words: string[],
  {
    emotion,
    personalHistory,
    limit = 6,
  }: {
    emotion: string | null;
    personalHistory: string[];   // flat list of individual words the user has spoken
    limit?: number;
  },
): Prediction[] {
  if (words.length === 0) return [];

  const lastWord = words[words.length - 1].toLowerCase().replace(/[^a-z]/g, '');
  const candidates: Record<string, number> = {};

  // ── Bigram signal ──
  const bigrams = BIGRAMS[lastWord] ?? [];
  const bigramRaw: Record<string, number> = {};
  for (const [w, score] of bigrams) bigramRaw[w] = score;
  const bigramNorm = normalise(bigramRaw);

  // ── Unigram signal ──
  const unigramNorm = normalise(UNIGRAMS);

  // ── Personal history signal ──
  const histFreq: Record<string, number> = {};
  for (const w of personalHistory) {
    const clean = w.toLowerCase().replace(/[^a-z]/g, '');
    if (clean.length > 1) histFreq[clean] = (histFreq[clean] ?? 0) + 1;
  }
  const histNorm = normalise(histFreq);

  // ── Emotion signal ──
  const emotionPrefixes = getEmotionPhrasePrefixes(emotion);
  const emotionWords: Record<string, number> = {};
  for (const phrase of emotionPrefixes) {
    const parts = phrase.toLowerCase().split(/\s+/);
    // If the user's last word matches the start of a boosted phrase,
    // suggest the following word from that phrase.
    const idx = parts.indexOf(lastWord);
    if (idx >= 0 && idx + 1 < parts.length) {
      emotionWords[parts[idx + 1]] = (emotionWords[parts[idx + 1]] ?? 0) + 1;
    }
    // Also boost any opening word of the phrase
    if (parts[0]) emotionWords[parts[0]] = (emotionWords[parts[0]] ?? 0) + 0.5;
  }
  const emotionNorm = normalise(emotionWords);

  // ── Merge signals ──
  const allKeys = new Set([
    ...Object.keys(bigramNorm),
    ...Object.keys(unigramNorm),
    ...Object.keys(emotionNorm),
    ...Object.keys(histNorm),
  ]);

  for (const w of allKeys) {
    if (w === lastWord) continue; // don't repeat the word just typed
    const score =
      BIGRAM_WEIGHT  * (bigramNorm[w]  ?? 0) +
      UNIGRAM_WEIGHT * (unigramNorm[w] ?? 0) +
      EMOTION_WEIGHT * (emotionNorm[w] ?? 0) +
      HISTORY_WEIGHT * (histNorm[w]    ?? 0);
    if (score > 0.04) candidates[w] = score;
  }

  return Object.entries(candidates)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([text, score]) => ({ text, mode: 'next-word', score }));
}

/**
 * Returns sentence completions that match the current word set.
 * Matching strategy:
 *   - For each template, count how many of its `keywords` appear in
 *     the current words (or its text prefix-matches the joined words).
 *   - Weight by template.score * keyword overlap ratio.
 *   - Apply emotion boost on top.
 */
export function predictSentences(
  words: string[],
  {
    emotion,
    limit = 4,
  }: {
    emotion: string | null;
    limit?: number;
  },
): Prediction[] {
  const lower = words.map((w) => w.toLowerCase().replace(/[^a-z]/g, ''));
  const joined = lower.join(' ');

  const scored = SENTENCE_TEMPLATES.map((tpl) => {
    // Prefix match: the template starts with the user's current words
    const tplLower = tpl.text.toLowerCase();
    const prefixBonus = tplLower.startsWith(joined) ? 1.8 : 0;

    // Keyword overlap
    const overlap = tpl.keywords.filter((kw) => lower.includes(kw)).length;
    const overlapRatio = tpl.keywords.length > 0 ? overlap / tpl.keywords.length : 0;

    // Emotion multiplier
    const emoMult = getEmotionBoost(emotion, tpl.text);

    const score = tpl.score * (overlapRatio * 1.4 + prefixBonus) * emoMult;
    return { text: tpl.text, score };
  });

  return scored
    .filter((s) => s.score > 0.2)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ text, score }) => ({ text, mode: 'sentence' as PredictionMode, score }));
}

/**
 * Master prediction function used by both Talk and Type screens.
 *
 * On the Talk screen: words = speech bar words.
 * On the Type screen: words = text.trim().split(/\s+/)
 *
 * Returns a mixed ranked list:
 *   - If any word is a SENTENCE_TRIGGER_WORD → prioritise sentences
 *   - If ≥3 words typed → also offer sentence completions
 *   - Otherwise → next-word suggestions only
 */
export function getPredictions(
  words: string[],
  options: {
    emotion: string | null;
    personalHistory: string[];
    maxTotal?: number;
  },
): Prediction[] {
  const { emotion, personalHistory, maxTotal = 6 } = options;
  if (words.length === 0) return [];

  const lower = words.map((w) => w.toLowerCase().replace(/[^a-z]/g, ''));
  const hasTrigger = lower.some((w) => SENTENCE_TRIGGER_WORDS.has(w));
  const longEnough  = words.length >= 2;

  let results: Prediction[] = [];

  if (hasTrigger || longEnough) {
    const sentences = predictSentences(words, { emotion, limit: 3 });
    const nextWords  = predictNextWords(words, { emotion, personalHistory, limit: 4 });
    // Sentence completions rank above next-words; deduplicate on text
    const seen = new Set<string>();
    for (const p of [...sentences, ...nextWords]) {
      if (!seen.has(p.text)) { seen.add(p.text); results.push(p); }
    }
  } else {
    results = predictNextWords(words, { emotion, personalHistory, limit: maxTotal });
  }

  return results.slice(0, maxTotal);
}
