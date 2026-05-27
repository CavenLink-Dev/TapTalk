/**
 * lib/prediction.ts — TapTalk Smart Prediction Engine v2
 *
 * Architecture:
 *   1. Trigram model  — P(next | prev2, prev1) — checks two-word context first
 *   2. Bigram model   — P(next | prev) — single previous word
 *   3. Unigram prior  — P(word) — frequency across all AAC speech
 *   4. Sentence templates — full-sentence completions with prefix + keyword scoring
 *   5. Emotion boosts — multiplier from current emotion state
 *   6. Personal history — user's own communication log boosts familiar words
 *
 * Score formula:
 *   score(W) =
 *     trigramWeight  * P_trigram(W | w[-2], w[-1])   +
 *     bigramWeight   * P_bigram(W | w[-1])            +
 *     unigramWeight  * P_unigram(W)                   +
 *     emotionWeight  * emotion_signal(W)              +
 *     historyWeight  * personal_freq_norm(W)
 *
 * All component scores are normalised to [0,1] before mixing.
 * Weights sum to 1.0. Final list is deduped and capped at maxTotal.
 */

import {
  getEmotionBoost,
  getEmotionPhrasePrefixes,
  getEmotionSentenceTemplates,
} from "./emotionPhrases";
import { classifyIntent, INTENT_BOOSTS } from "./intentClassifier";
import { createLazyGetter, warmLazyGetters } from "./vocab/lazyVocab";
import type { CompactTemplate, ExpandedTemplate, ScoreTuple } from "./vocab/types";
import { mergeScoreTupleMaps } from "./vocabMerge";

// ─── Types ─────────────────────────────────────────────────────────────────

export type PredictionMode = "next-word" | "sentence";

export interface Prediction {
  text: string;
  mode: PredictionMode;
  score: number;
}

// ─── Trigram table ──────────────────────────────────────────────────────────
// P(next | prev2 + prev1). Key = "word1 word2" (two previous words joined).
// Covers the most common two-word contexts in AAC to give a sharp prediction
// when context is available.

const TRIGRAMS_CORE: Record<string, Array<[string, number]>> = {
  "i need": [
    ["help", 3.0],
    ["to", 2.6],
    ["water", 2.4],
    ["food", 2.2],
    ["a", 2.0],
    ["my", 1.9],
    ["rest", 1.8],
    ["the", 1.7],
    ["support", 1.6],
    ["medicine", 1.5],
    ["quiet", 1.3],
    ["more", 1.2],
  ],
  "i want": [
    ["to", 3.0],
    ["some", 2.0],
    ["more", 1.8],
    ["help", 1.6],
    ["a", 1.5],
    ["my", 1.4],
    ["this", 1.2],
    ["that", 1.1],
  ],
  "i am": [
    ["in", 2.8],
    ["feeling", 2.6],
    ["okay", 2.2],
    ["tired", 2.0],
    ["hungry", 1.9],
    ["thirsty", 1.8],
    ["happy", 1.6],
    ["sad", 1.5],
    ["not", 1.4],
    ["fine", 1.3],
    ["ready", 1.2],
    ["done", 1.1],
    ["unwell", 1.0],
  ],
  "i feel": [
    ["sick", 2.8],
    ["tired", 2.6],
    ["good", 2.2],
    ["bad", 2.0],
    ["anxious", 1.9],
    ["happy", 1.8],
    ["sad", 1.7],
    ["calm", 1.6],
    ["sore", 1.5],
    ["unwell", 1.4],
    ["dizzy", 1.3],
    ["pain", 1.2],
    ["nauseous", 1.1],
  ],
  "i would": [
    ["like", 3.0],
    ["love", 1.8],
    ["prefer", 1.4],
    ["want", 1.2],
  ],
  "i dont": [
    ["want", 2.2],
    ["feel", 1.8],
    ["understand", 1.5],
    ["like", 1.4],
    ["know", 1.3],
  ],
  "i have": [
    ["a", 2.0],
    ["pain", 1.8],
    ["finished", 1.6],
    ["taken", 1.5],
    ["an", 1.3],
    ["not", 1.2],
  ],
  "i can": [
    ["not", 2.4],
    ["hear", 1.8],
    ["see", 1.6],
    ["walk", 1.5],
    ["talk", 1.4],
  ],
  "need to": [
    ["go", 2.8],
    ["eat", 2.4],
    ["drink", 2.2],
    ["rest", 2.0],
    ["sleep", 1.9],
    ["use", 1.8],
    ["call", 1.7],
    ["talk", 1.5],
    ["take", 1.4],
    ["sit", 1.3],
    ["lie", 1.2],
  ],
  "want to": [
    ["go", 2.8],
    ["eat", 2.4],
    ["drink", 2.0],
    ["sleep", 1.9],
    ["watch", 1.8],
    ["listen", 1.7],
    ["talk", 1.6],
    ["sit", 1.5],
    ["play", 1.4],
    ["rest", 1.3],
    ["leave", 1.2],
    ["come", 1.1],
  ],
  "would like": [
    ["to", 3.0],
    ["some", 1.8],
    ["a", 1.6],
    ["more", 1.4],
    ["water", 1.3],
    ["help", 1.2],
  ],
  "please help": [["me", 3.0]],
  "please call": [
    ["my", 3.0],
    ["the", 1.6],
    ["an", 1.2],
  ],
  "please come": [
    ["here", 3.0],
    ["back", 1.9],
    ["now", 1.8],
    ["with", 1.5],
  ],
  "come here": [
    ["please", 2.8],
    ["now", 2.1],
    ["and", 1.4],
  ],
  "please be": [
    ["quiet", 2.8],
    ["careful", 1.8],
    ["patient", 1.5],
    ["gentle", 1.3],
  ],
  "can you": [
    ["help", 2.8],
    ["please", 2.4],
    ["come", 2.0],
    ["call", 1.8],
    ["hear", 1.6],
    ["see", 1.5],
    ["get", 1.4],
    ["wait", 1.3],
    ["turn", 1.2],
    ["open", 1.1],
  ],
  "can we": [
    ["go", 2.8],
    ["have", 2.2],
    ["stop", 1.8],
    ["eat", 1.6],
    ["sit", 1.5],
    ["leave", 1.4],
  ],
  "it is": [
    ["too", 2.8],
    ["okay", 2.0],
    ["hot", 1.8],
    ["cold", 1.7],
    ["loud", 1.6],
    ["time", 1.5],
    ["not", 1.4],
    ["fine", 1.3],
    ["hurting", 1.2],
  ],
  "too loud": [
    ["in", 1.6],
    ["here", 2.2],
    ["for", 1.4],
    ["please", 1.8],
  ],
  "too hot": [
    ["in", 1.6],
    ["here", 2.2],
    ["for", 1.3],
    ["please", 1.5],
  ],
  "too cold": [
    ["in", 1.6],
    ["here", 2.2],
    ["for", 1.3],
    ["please", 1.5],
  ],
  "in pain": [
    ["please", 2.8],
    ["help", 2.4],
    ["and", 1.6],
    ["need", 2.0],
  ],
  "call my": [
    ["carer", 2.8],
    ["support", 2.4],
    ["family", 2.2],
    ["mum", 2.0],
    ["dad", 1.9],
    ["worker", 1.7],
    ["doctor", 1.5],
    ["nurse", 1.4],
  ],
  "my support": [["worker", 3.0]],
  "support worker": [
    ["please", 2.4],
    ["is", 1.8],
    ["said", 1.5],
    ["will", 1.4],
  ],
  "go to": [
    ["the", 2.4],
    ["toilet", 2.2],
    ["bathroom", 2.0],
    ["home", 1.9],
    ["hospital", 1.7],
    ["school", 1.6],
    ["shops", 1.5],
    ["park", 1.4],
    ["work", 1.3],
  ],
  "go home": [
    ["please", 2.8],
    ["now", 2.2],
    ["after", 1.5],
  ],
  "no thank": [["you", 3.0]],
  "yes please": [
    ["thank", 2.0],
    ["and", 1.4],
    ["i", 1.2],
  ],
  "thank you": [
    ["very", 2.2],
    ["so", 1.8],
    ["for", 1.6],
  ],
  "not feeling": [
    ["well", 2.8],
    ["good", 2.4],
    ["okay", 2.0],
  ],
  "feeling well": [
    ["please", 1.8],
    ["today", 1.5],
  ],
  "am feeling": [
    ["unwell", 2.4],
    ["sick", 2.0],
    ["tired", 1.8],
    ["good", 1.6],
    ["anxious", 1.5],
    ["pain", 1.3],
  ],
  "take my": [
    ["medicine", 2.8],
    ["medication", 2.4],
    ["tablet", 2.0],
  ],
  "need my": [
    ["medicine", 2.8],
    ["medication", 2.4],
    ["carer", 2.0],
    ["bag", 1.8],
    ["phone", 1.6],
    ["walker", 1.5],
    ["wheelchair", 1.4],
  ],
  "my medicine": [
    ["please", 2.8],
    ["now", 2.0],
  ],
  "feel sick": [
    ["please", 2.4],
    ["and", 1.6],
    ["i", 1.4],
    ["help", 1.8],
  ],
  "feel tired": [
    ["please", 2.4],
    ["and", 1.6],
    ["need", 1.8],
  ],
  "am hungry": [
    ["please", 2.8],
    ["can", 1.8],
    ["i", 1.5],
  ],
  "am thirsty": [
    ["please", 2.8],
    ["can", 1.8],
    ["water", 2.0],
  ],
  "a break": [
    ["please", 3.0],
    ["from", 1.8],
    ["now", 1.5],
  ],
  "a drink": [
    ["please", 2.8],
    ["of", 1.6],
    ["water", 2.0],
  ],
  "want water": [["please", 3.0]],
  "need water": [["please", 3.0]],
  "need help": [
    ["please", 3.0],
    ["now", 2.4],
    ["with", 1.8],
    ["to", 1.5],
  ],
  "to eat": [
    ["please", 2.8],
    ["something", 2.0],
    ["now", 1.8],
    ["lunch", 1.5],
    ["dinner", 1.4],
    ["breakfast", 1.3],
  ],
  "to drink": [
    ["please", 2.8],
    ["water", 2.2],
    ["something", 1.8],
    ["juice", 1.6],
  ],
  "to go": [
    ["to", 2.8],
    ["home", 2.4],
    ["outside", 2.0],
    ["toilet", 1.9],
    ["now", 1.6],
  ],
  "to rest": [
    ["please", 2.8],
    ["now", 2.0],
    ["a", 1.5],
  ],
  "to sleep": [
    ["please", 2.4],
    ["now", 2.0],
    ["in", 1.5],
  ],
  "to talk": [
    ["to", 2.8],
    ["about", 1.8],
    ["with", 1.6],
  ],
  "talk to": [
    ["my", 2.8],
    ["someone", 2.2],
    ["you", 1.8],
    ["the", 1.5],
  ],
  "feeling unwell": [
    ["please", 2.8],
    ["and", 1.6],
    ["need", 2.0],
  ],
  "have pain": [
    ["in", 2.8],
    ["please", 2.0],
    ["and", 1.5],
  ],
  "have taken": [
    ["my", 2.8],
    ["the", 1.8],
  ],
  "like to": [
    ["go", 2.4],
    ["eat", 2.0],
    ["drink", 1.8],
    ["have", 1.7],
    ["sit", 1.5],
    ["watch", 1.4],
    ["listen", 1.3],
  ],
  "some water": [["please", 3.0]],
  "some food": [["please", 3.0]],
  "some help": [["please", 3.0]],
  "i like": [
    ["it", 2.4],
    ["this", 2.2],
    ["that", 2.0],
    ["to", 1.8],
    ["dessert", 1.6],
  ],
  "want some": [
    ["water", 2.4],
    ["food", 2.2],
    ["help", 2.0],
    ["dessert", 1.8],
    ["more", 1.6],
  ],
  "need an": [
    ["appointment", 2.6],
    ["ambulance", 2.4],
    ["break", 2.0],
  ],
  "have an": [
    ["appointment", 2.8],
    ["allergy", 2.0],
  ],
  "my routine": [
    ["please", 2.4],
    ["is", 2.0],
    ["today", 1.8],
  ],
  "my plan": [
    ["please", 2.2],
    ["review", 2.0],
    ["is", 1.8],
  ],
  "plan review": [
    ["please", 2.4],
    ["is", 2.0],
    ["today", 1.8],
  ],
  "good afternoon": [
    ["everyone", 2.4],
    ["to", 2.0],
    ["please", 1.4],
  ],
  "good morning": [
    ["everyone", 2.4],
    ["to", 2.0],
  ],
  "after lunch": [
    ["please", 2.2],
    ["i", 1.8],
    ["can", 1.6],
  ],
  "before bed": [
    ["please", 2.2],
    ["i", 1.8],
  ],
  "feel overwhelmed": [
    ["please", 2.8],
    ["and", 1.6],
    ["i", 1.5],
  ],
  "feel confused": [
    ["please", 2.6],
    ["and", 1.6],
    ["i", 1.5],
  ],
  "want dessert": [["please", 3.0]],
  "want ice": [["cream", 3.0]],
  "ice cream": [["please", 3.0]],
  "my appointment": [
    ["please", 2.6],
    ["is", 2.2],
    ["today", 2.0],
  ],
  "what is": [
    ["next", 2.6],
    ["wrong", 2.0],
    ["happening", 1.8],
    ["it", 1.6],
  ],
  "what time": [["is", 3.0]],
  "i finished": [
    ["my", 2.6],
    ["please", 2.2],
    ["and", 1.6],
  ],
  "all done": [
    ["thank", 2.4],
    ["please", 2.0],
    ["for", 1.6],
  ],
};

let BULK_TRIGRAMS: Record<string, ScoreTuple[]> = {};
let BULK_BIGRAMS: Record<string, ScoreTuple[]> = {};
let BULK_TEMPLATES: CompactTemplate[] = [];
let trigramsCache: Record<string, ScoreTuple[]> | null = null;
let bigramsCache: Record<string, ScoreTuple[]> | null = null;
let expandedTemplatesCache: ExpandedTemplate[] | null = null;
let templateIndexCache: {
  byFirstWord: Record<string, number[]>;
  byKeyword: Record<string, number[]>;
} | null = null;
let triggerWordsCache: Set<string> | null = null;

function getTrigrams() {
  if (!trigramsCache) {
    trigramsCache = mergeScoreTupleMaps(BULK_TRIGRAMS, TRIGRAMS_CORE);
  }
  return trigramsCache;
}

// ─── Bigram table ───────────────────────────────────────────────────────────
// P(next | prev). Scores are relative likelihoods 0.5–3.0.

const BIGRAMS_CORE: Record<string, Array<[string, number]>> = {
  // ── First person ──────────────────────────────────────────────────────────
  i: [
    ["need", 2.4],
    ["want", 2.3],
    ["am", 2.0],
    ["feel", 1.9],
    ["would", 1.7],
    ["have", 1.6],
    ["like", 1.5],
    ["can", 1.4],
    ["do", 1.3],
    ["love", 1.2],
    ["miss", 1.1],
    ["dont", 1.0],
    ["hurt", 0.9],
    ["think", 0.8],
    ["know", 0.7],
  ],
  // ── Core verbs ───────────────────────────────────────────────────────────
  need: [
    ["help", 2.8],
    ["to", 2.5],
    ["water", 2.3],
    ["food", 2.1],
    ["a", 1.9],
    ["my", 1.8],
    ["rest", 1.7],
    ["support", 1.6],
    ["medicine", 1.5],
    ["the", 1.3],
    ["more", 1.2],
    ["quiet", 1.1],
    ["time", 1.0],
    ["assistance", 0.9],
  ],
  want: [
    ["to", 3.0],
    ["some", 1.8],
    ["more", 1.7],
    ["help", 1.6],
    ["a", 1.5],
    ["my", 1.4],
    ["this", 1.2],
    ["that", 1.1],
    ["water", 1.0],
  ],
  feel: [
    ["sick", 2.6],
    ["tired", 2.4],
    ["good", 2.2],
    ["bad", 2.0],
    ["happy", 1.9],
    ["sad", 1.8],
    ["anxious", 1.7],
    ["calm", 1.6],
    ["sore", 1.5],
    ["unwell", 1.4],
    ["dizzy", 1.3],
    ["nauseous", 1.2],
    ["okay", 1.1],
    ["worried", 1.0],
    ["scared", 0.9],
    ["angry", 0.8],
    ["pain", 0.7],
  ],
  am: [
    ["in", 2.6],
    ["feeling", 2.4],
    ["okay", 2.0],
    ["tired", 1.9],
    ["hungry", 1.8],
    ["thirsty", 1.7],
    ["happy", 1.6],
    ["sad", 1.5],
    ["not", 1.4],
    ["fine", 1.3],
    ["ready", 1.2],
    ["done", 1.1],
    ["unwell", 1.0],
    ["upset", 0.9],
    ["scared", 0.8],
    ["worried", 0.7],
  ],
  would: [
    ["like", 3.0],
    ["love", 1.8],
    ["prefer", 1.4],
    ["want", 1.2],
    ["appreciate", 0.9],
  ],
  have: [
    ["a", 2.0],
    ["pain", 1.9],
    ["taken", 1.7],
    ["finished", 1.5],
    ["an", 1.4],
    ["not", 1.3],
    ["my", 1.2],
  ],
  like: [
    ["to", 2.5],
    ["some", 1.7],
    ["a", 1.5],
    ["more", 1.3],
    ["help", 1.1],
  ],
  do: [
    ["not", 2.4],
    ["you", 1.6],
    ["i", 1.3],
    ["we", 1.1],
  ],
  dont: [
    ["want", 2.2],
    ["feel", 1.8],
    ["understand", 1.5],
    ["like", 1.4],
    ["know", 1.3],
    ["have", 1.1],
  ],
  // ── Requests / polite forms ───────────────────────────────────────────────
  please: [
    ["help", 2.6],
    ["wait", 2.2],
    ["stop", 2.0],
    ["call", 1.9],
    ["come", 1.8],
    ["be", 1.7],
    ["quiet", 1.6],
    ["get", 1.5],
    ["turn", 1.4],
    ["open", 1.3],
    ["sit", 1.2],
    ["let", 1.1],
    ["give", 1.0],
  ],
  can: [
    ["you", 2.8],
    ["we", 2.0],
    ["i", 1.6],
    ["please", 1.4],
    ["he", 0.9],
    ["she", 0.9],
  ],
  could: [
    ["you", 2.8],
    ["we", 1.8],
    ["i", 1.5],
    ["please", 1.3],
  ],
  // ── Prepositions / articles ───────────────────────────────────────────────
  to: [
    ["go", 2.4],
    ["eat", 2.2],
    ["drink", 2.0],
    ["rest", 1.9],
    ["sleep", 1.8],
    ["use", 1.7],
    ["the", 1.6],
    ["my", 1.5],
    ["a", 1.4],
    ["talk", 1.3],
    ["get", 1.2],
    ["take", 1.1],
    ["come", 1.0],
    ["call", 0.9],
    ["sit", 0.8],
    ["lie", 0.7],
    ["walk", 0.6],
  ],
  in: [
    ["pain", 2.8],
    ["the", 1.8],
    ["my", 1.6],
    ["a", 1.2],
    ["here", 1.1],
    ["bed", 1.0],
    ["hospital", 0.9],
  ],
  at: [
    ["home", 2.2],
    ["the", 1.8],
    ["school", 1.5],
    ["work", 1.4],
    ["hospital", 1.3],
  ],
  a: [
    ["break", 2.2],
    ["drink", 2.0],
    ["snack", 1.8],
    ["rest", 1.7],
    ["moment", 1.5],
    ["problem", 1.2],
    ["headache", 1.1],
    ["pain", 1.0],
    ["little", 0.9],
    ["lot", 0.8],
  ],
  the: [
    ["toilet", 2.4],
    ["bathroom", 2.2],
    ["doctor", 1.8],
    ["nurse", 1.7],
    ["hospital", 1.6],
    ["shops", 1.5],
    ["park", 1.4],
    ["phone", 1.3],
    ["pain", 1.2],
    ["medicine", 1.1],
  ],
  my: [
    ["support", 2.0],
    ["carer", 1.9],
    ["family", 1.8],
    ["medicine", 1.7],
    ["phone", 1.6],
    ["bag", 1.5],
    ["room", 1.4],
    ["mum", 1.3],
    ["dad", 1.2],
    ["head", 1.1],
    ["back", 1.0],
    ["stomach", 0.9],
    ["leg", 0.8],
    ["arm", 0.7],
    ["chest", 0.7],
    ["medication", 0.7],
  ],
  // ── Social / relational ───────────────────────────────────────────────────
  thank: [["you", 3.0]],
  thanks: [
    ["so", 1.8],
    ["very", 1.7],
    ["heaps", 1.5],
    ["for", 1.4],
  ],
  you: [
    ["please", 2.0],
    ["are", 1.5],
    ["can", 1.4],
    ["could", 1.3],
    ["need", 1.0],
  ],
  call: [
    ["my", 2.6],
    ["the", 1.7],
    ["for", 1.3],
    ["an", 1.1],
    ["a", 0.9],
  ],
  help: [
    ["me", 2.8],
    ["please", 2.0],
    ["with", 1.5],
    ["i", 1.2],
  ],
  // ── Modifiers / intensifiers ──────────────────────────────────────────────
  very: [
    ["tired", 2.0],
    ["hungry", 1.9],
    ["loud", 1.8],
    ["sore", 1.7],
    ["hot", 1.6],
    ["cold", 1.5],
    ["sad", 1.4],
    ["happy", 1.3],
    ["anxious", 1.2],
    ["much", 1.1],
  ],
  really: [
    ["need", 2.2],
    ["tired", 1.9],
    ["hungry", 1.8],
    ["sore", 1.7],
    ["want", 1.6],
    ["feel", 1.5],
    ["hot", 1.4],
    ["cold", 1.3],
    ["loud", 1.2],
    ["scared", 1.1],
    ["happy", 1.0],
  ],
  so: [
    ["tired", 2.0],
    ["hungry", 1.9],
    ["thirsty", 1.8],
    ["hot", 1.7],
    ["cold", 1.6],
    ["loud", 1.5],
    ["sore", 1.4],
    ["sorry", 1.3],
    ["much", 1.2],
  ],
  too: [
    ["loud", 2.4],
    ["hot", 2.2],
    ["cold", 2.0],
    ["tired", 1.8],
    ["much", 1.7],
    ["many", 1.5],
    ["bright", 1.3],
    ["sore", 1.2],
    ["fast", 1.1],
    ["slow", 1.0],
    ["hard", 0.9],
  ],
  not: [
    ["feeling", 2.0],
    ["okay", 1.9],
    ["well", 1.8],
    ["ready", 1.6],
    ["sure", 1.4],
    ["hungry", 1.3],
    ["in", 1.2],
    ["able", 1.1],
    ["want", 1.0],
  ],
  more: [
    ["water", 2.0],
    ["food", 1.8],
    ["help", 1.7],
    ["time", 1.5],
    ["rest", 1.4],
    ["please", 1.3],
  ],
  // ── Responses ─────────────────────────────────────────────────────────────
  yes: [
    ["please", 3.0],
    ["thank", 1.8],
    ["i", 1.3],
    ["that", 1.2],
    ["okay", 1.1],
  ],
  no: [
    ["thank", 2.4],
    ["i", 1.5],
    ["please", 1.4],
    ["not", 1.3],
    ["dont", 1.2],
  ],
  okay: [
    ["thank", 1.8],
    ["i", 1.5],
    ["let", 1.3],
    ["please", 1.2],
  ],
  sure: [
    ["i", 1.8],
    ["please", 1.5],
    ["okay", 1.3],
  ],
  // ── Locations ─────────────────────────────────────────────────────────────
  home: [
    ["please", 2.6],
    ["now", 2.2],
    ["after", 1.5],
    ["and", 1.3],
  ],
  outside: [
    ["please", 2.4],
    ["now", 2.0],
    ["for", 1.6],
    ["a", 1.4],
  ],
  toilet: [
    ["please", 3.0],
    ["now", 2.4],
    ["i", 1.8],
  ],
  bathroom: [
    ["please", 3.0],
    ["now", 2.4],
    ["i", 1.8],
  ],
  // ── Time ──────────────────────────────────────────────────────────────────
  time: [
    ["to", 2.0],
    ["for", 1.8],
    ["please", 1.5],
    ["out", 1.3],
    ["now", 1.2],
  ],
  now: [
    ["please", 2.6],
    ["i", 1.8],
    ["thank", 1.5],
    ["and", 1.2],
  ],
  later: [
    ["please", 2.2],
    ["today", 1.6],
    ["thank", 1.4],
  ],
  today: [
    ["i", 1.8],
    ["please", 1.6],
    ["is", 1.4],
    ["was", 1.2],
  ],
  soon: [
    ["please", 2.4],
    ["i", 1.6],
    ["thank", 1.4],
  ],
  // ── Food and drink ─────────────────────────────────────────────────────────
  hungry: [
    ["please", 2.2],
    ["i", 1.5],
    ["and", 1.3],
    ["need", 1.0],
  ],
  thirsty: [
    ["please", 2.2],
    ["i", 1.5],
    ["and", 1.3],
    ["need", 1.0],
  ],
  eat: [
    ["please", 2.4],
    ["something", 2.0],
    ["now", 1.8],
    ["lunch", 1.5],
    ["dinner", 1.4],
    ["breakfast", 1.3],
    ["a", 1.1],
  ],
  drink: [
    ["please", 2.4],
    ["water", 2.2],
    ["something", 1.8],
    ["juice", 1.6],
    ["now", 1.5],
  ],
  water: [
    ["please", 3.0],
    ["now", 2.2],
    ["thank", 1.6],
  ],
  food: [
    ["please", 2.8],
    ["now", 2.0],
    ["thank", 1.6],
    ["i", 1.3],
  ],
  lunch: [
    ["please", 2.4],
    ["now", 1.8],
    ["i", 1.5],
  ],
  dinner: [
    ["please", 2.4],
    ["now", 1.8],
    ["i", 1.5],
  ],
  breakfast: [
    ["please", 2.4],
    ["now", 1.8],
    ["i", 1.5],
  ],
  snack: [
    ["please", 2.6],
    ["now", 2.0],
    ["i", 1.5],
  ],
  juice: [
    ["please", 2.6],
    ["now", 2.0],
  ],
  milk: [
    ["please", 2.6],
    ["now", 2.0],
  ],
  coffee: [
    ["please", 2.6],
    ["now", 2.0],
  ],
  tea: [
    ["please", 2.6],
    ["now", 2.0],
  ],
  // ── Body / medical ─────────────────────────────────────────────────────────
  pain: [
    ["please", 2.4],
    ["help", 2.2],
    ["in", 1.8],
    ["and", 1.5],
    ["i", 1.4],
  ],
  sore: [
    ["please", 2.2],
    ["and", 1.6],
    ["very", 1.4],
    ["i", 1.3],
    ["back", 1.2],
    ["head", 1.1],
    ["knee", 1.0],
    ["shoulder", 0.9],
  ],
  hurt: [
    ["please", 2.4],
    ["and", 1.6],
    ["i", 1.5],
    ["my", 1.8],
    ["a", 1.2],
  ],
  hurts: [
    ["please", 2.4],
    ["a", 1.8],
    ["and", 1.5],
    ["really", 1.4],
  ],
  dizzy: [
    ["please", 2.4],
    ["and", 1.6],
    ["i", 1.5],
    ["need", 1.8],
  ],
  nauseous: [
    ["please", 2.4],
    ["and", 1.6],
    ["i", 1.5],
    ["need", 1.8],
  ],
  sick: [
    ["please", 2.4],
    ["and", 1.6],
    ["i", 1.5],
    ["need", 1.7],
    ["very", 1.3],
  ],
  tired: [
    ["please", 2.2],
    ["and", 1.6],
    ["very", 1.5],
    ["need", 1.7],
    ["so", 1.3],
    ["i", 1.2],
  ],
  medicine: [
    ["please", 2.8],
    ["now", 2.2],
    ["i", 1.6],
    ["my", 1.4],
  ],
  medication: [
    ["please", 2.8],
    ["now", 2.2],
    ["i", 1.6],
    ["my", 1.4],
  ],
  tablet: [
    ["please", 2.8],
    ["now", 2.2],
    ["my", 1.6],
  ],
  doctor: [
    ["please", 1.8],
    ["my", 1.6],
    ["the", 1.5],
    ["i", 1.4],
  ],
  nurse: [
    ["please", 2.2],
    ["my", 1.6],
    ["the", 1.5],
    ["i", 1.4],
  ],
  hospital: [
    ["please", 2.0],
    ["now", 1.8],
    ["i", 1.6],
    ["the", 1.4],
  ],
  appointment: [
    ["please", 1.8],
    ["my", 1.6],
    ["i", 1.4],
    ["the", 1.2],
  ],
  physio: [
    ["appointment", 1.8],
    ["please", 1.6],
    ["my", 1.5],
    ["said", 1.3],
  ],
  // ── Emotions ──────────────────────────────────────────────────────────────
  happy: [
    ["today", 1.8],
    ["and", 1.6],
    ["i", 1.5],
    ["please", 1.4],
    ["about", 1.3],
  ],
  sad: [
    ["please", 2.0],
    ["and", 1.8],
    ["i", 1.6],
    ["today", 1.5],
    ["about", 1.3],
  ],
  anxious: [
    ["please", 2.4],
    ["and", 1.6],
    ["i", 1.5],
    ["need", 1.8],
    ["about", 1.3],
  ],
  angry: [
    ["please", 2.2],
    ["and", 1.6],
    ["i", 1.5],
    ["about", 1.4],
    ["because", 1.3],
  ],
  scared: [
    ["please", 2.4],
    ["and", 1.6],
    ["i", 1.5],
    ["need", 1.8],
    ["of", 1.3],
  ],
  worried: [
    ["please", 2.2],
    ["about", 1.8],
    ["i", 1.6],
    ["and", 1.5],
  ],
  calm: [
    ["please", 2.0],
    ["and", 1.5],
    ["i", 1.4],
    ["thank", 1.3],
  ],
  upset: [
    ["please", 2.4],
    ["and", 1.6],
    ["i", 1.5],
    ["need", 1.8],
  ],
  // ── Support / NDIS ─────────────────────────────────────────────────────────
  support: [
    ["worker", 2.8],
    ["please", 2.0],
    ["my", 1.8],
    ["i", 1.5],
    ["need", 1.4],
  ],
  worker: [
    ["please", 2.4],
    ["is", 1.8],
    ["my", 1.6],
    ["will", 1.5],
    ["can", 1.4],
  ],
  carer: [
    ["please", 2.4],
    ["my", 2.0],
    ["is", 1.7],
    ["will", 1.5],
    ["can", 1.4],
  ],
  plan: [
    ["review", 2.0],
    ["please", 1.8],
    ["my", 1.7],
    ["meeting", 1.5],
    ["is", 1.4],
  ],
  ndis: [
    ["plan", 2.2],
    ["funding", 2.0],
    ["support", 1.8],
    ["goals", 1.6],
    ["review", 1.5],
  ],
  funding: [
    ["please", 1.8],
    ["my", 1.7],
    ["for", 1.5],
    ["is", 1.4],
    ["running", 1.3],
  ],
  goals: [
    ["please", 1.6],
    ["my", 1.5],
    ["are", 1.4],
    ["i", 1.3],
    ["for", 1.2],
  ],
  // ── Communication ─────────────────────────────────────────────────────────
  talk: [
    ["to", 2.8],
    ["about", 1.8],
    ["with", 1.6],
    ["please", 1.5],
  ],
  speak: [
    ["to", 2.8],
    ["with", 1.8],
    ["please", 1.5],
  ],
  listen: [
    ["to", 2.6],
    ["please", 2.2],
    ["music", 2.0],
    ["i", 1.5],
  ],
  hear: [
    ["me", 2.4],
    ["please", 2.0],
    ["you", 1.6],
  ],
  understand: [
    ["please", 2.4],
    ["i", 1.8],
    ["you", 1.5],
    ["me", 1.4],
  ],
  // ── Environment / sensory ─────────────────────────────────────────────────
  loud: [
    ["please", 2.6],
    ["it", 2.0],
    ["too", 1.8],
    ["and", 1.5],
    ["very", 1.4],
  ],
  quiet: [
    ["please", 2.8],
    ["and", 1.6],
    ["it", 1.5],
    ["i", 1.4],
    ["need", 1.8],
  ],
  bright: [
    ["please", 2.4],
    ["it", 2.0],
    ["too", 1.8],
    ["and", 1.5],
  ],
  dark: [
    ["please", 2.0],
    ["it", 1.8],
    ["and", 1.5],
    ["i", 1.4],
  ],
  hot: [
    ["please", 2.6],
    ["it", 2.2],
    ["too", 1.8],
    ["and", 1.5],
    ["very", 1.4],
    ["i", 1.3],
  ],
  cold: [
    ["please", 2.6],
    ["it", 2.2],
    ["too", 1.8],
    ["and", 1.5],
    ["very", 1.4],
    ["i", 1.3],
  ],
  // ── Family / people ───────────────────────────────────────────────────────
  family: [
    ["please", 2.2],
    ["my", 1.8],
    ["and", 1.5],
    ["i", 1.4],
    ["call", 1.3],
  ],
  mum: [
    ["please", 2.4],
    ["my", 2.0],
    ["and", 1.5],
    ["i", 1.4],
    ["call", 1.3],
  ],
  dad: [
    ["please", 2.4],
    ["my", 2.0],
    ["and", 1.5],
    ["i", 1.4],
    ["call", 1.3],
  ],
  friend: [
    ["please", 2.0],
    ["my", 1.8],
    ["a", 1.6],
    ["and", 1.4],
  ],
  friends: [
    ["please", 2.0],
    ["my", 1.8],
    ["and", 1.5],
    ["i", 1.4],
  ],
  // ── Daily activities ──────────────────────────────────────────────────────
  sit: [
    ["down", 2.4],
    ["please", 2.0],
    ["here", 1.8],
    ["and", 1.5],
  ],
  stand: [
    ["up", 2.4],
    ["please", 2.0],
    ["here", 1.5],
  ],
  walk: [
    ["please", 2.0],
    ["to", 1.8],
    ["i", 1.6],
    ["with", 1.4],
  ],
  sleep: [
    ["please", 2.4],
    ["now", 2.0],
    ["i", 1.6],
    ["need", 1.8],
  ],
  rest: [
    ["please", 2.4],
    ["now", 2.0],
    ["i", 1.6],
    ["need", 1.8],
  ],
  shower: [
    ["please", 2.6],
    ["now", 2.0],
    ["i", 1.6],
    ["need", 1.8],
  ],
  bath: [
    ["please", 2.6],
    ["now", 2.0],
    ["i", 1.6],
  ],
  dress: [
    ["please", 2.4],
    ["i", 1.8],
    ["myself", 1.5],
  ],
  watch: [
    ["tv", 2.2],
    ["please", 2.0],
    ["a", 1.7],
    ["the", 1.5],
    ["my", 1.4],
  ],
  music: [
    ["please", 2.6],
    ["on", 2.0],
    ["i", 1.6],
    ["my", 1.4],
  ],
  phone: [
    ["please", 2.4],
    ["my", 2.0],
    ["the", 1.7],
    ["call", 1.6],
    ["i", 1.5],
  ],
  tv: [
    ["please", 2.4],
    ["on", 2.0],
    ["the", 1.7],
    ["i", 1.5],
  ],
  // ── Transport ─────────────────────────────────────────────────────────────
  car: [
    ["please", 2.2],
    ["the", 1.8],
    ["my", 1.7],
    ["in", 1.6],
    ["i", 1.4],
  ],
  bus: [
    ["please", 2.2],
    ["the", 1.8],
    ["i", 1.6],
    ["catch", 1.5],
  ],
  taxi: [
    ["please", 2.4],
    ["a", 2.0],
    ["the", 1.7],
    ["i", 1.5],
    ["need", 1.4],
  ],
  // ── Affirmatives / fillers ─────────────────────────────────────────────────
  done: [
    ["thank", 2.0],
    ["i", 1.8],
    ["please", 1.6],
    ["and", 1.4],
  ],
  finished: [
    ["thank", 2.0],
    ["i", 1.8],
    ["please", 1.6],
    ["my", 1.6],
  ],
  ready: [
    ["please", 2.2],
    ["i", 1.8],
    ["and", 1.5],
    ["now", 1.4],
  ],
  wait: [
    ["please", 2.8],
    ["i", 1.8],
    ["for", 1.6],
    ["a", 1.5],
  ],
  stop: [
    ["please", 2.8],
    ["i", 1.8],
    ["it", 1.6],
    ["that", 1.4],
    ["now", 1.3],
  ],
  come: [
    ["please", 2.6],
    ["here", 2.2],
    ["and", 1.6],
    ["with", 1.5],
    ["now", 1.4],
  ],
  go: [
    ["to", 2.6],
    ["home", 2.4],
    ["outside", 2.0],
    ["toilet", 1.9],
    ["bathroom", 1.8],
    ["please", 1.8],
    ["now", 1.6],
    ["soon", 1.3],
    ["for", 1.2],
    ["away", 1.4],
  ],
  get: [
    ["me", 2.4],
    ["my", 2.0],
    ["the", 1.8],
    ["some", 1.7],
    ["a", 1.5],
    ["up", 1.4],
  ],
  put: [
    ["it", 2.0],
    ["my", 1.8],
    ["the", 1.6],
    ["that", 1.4],
    ["down", 1.3],
  ],
  open: [
    ["please", 2.4],
    ["the", 2.0],
    ["it", 1.8],
    ["my", 1.6],
  ],
  close: [
    ["please", 2.4],
    ["the", 2.0],
    ["it", 1.8],
  ],
  turn: [
    ["off", 2.2],
    ["on", 2.0],
    ["down", 1.8],
    ["up", 1.7],
    ["please", 1.5],
  ],
  // ── Question starters ─────────────────────────────────────────────────────
  what: [
    ["is", 2.2],
    ["time", 2.0],
    ["are", 1.8],
    ["do", 1.6],
    ["can", 1.4],
    ["was", 1.3],
  ],
  when: [
    ["is", 2.2],
    ["will", 2.0],
    ["can", 1.8],
    ["are", 1.6],
    ["do", 1.4],
  ],
  where: [
    ["is", 2.4],
    ["are", 2.0],
    ["can", 1.8],
    ["do", 1.6],
    ["my", 1.5],
  ],
  who: [
    ["is", 2.4],
    ["are", 2.0],
    ["can", 1.8],
    ["will", 1.6],
  ],
  how: [
    ["are", 2.4],
    ["long", 2.0],
    ["much", 1.8],
    ["do", 1.6],
    ["can", 1.5],
    ["many", 1.4],
  ],
  // ── Routine, plan, meals ─────────────────────────────────────────────────
  routine: [
    ["please", 2.4],
    ["today", 2.0],
    ["is", 1.8],
    ["now", 1.6],
    ["done", 1.5],
  ],
  schedule: [
    ["please", 2.2],
    ["today", 2.0],
    ["my", 1.8],
    ["is", 1.6],
  ],
  calendar: [
    ["please", 2.0],
    ["today", 1.8],
    ["my", 1.6],
  ],
  dessert: [
    ["please", 2.8],
    ["after", 2.0],
    ["now", 1.8],
    ["i", 1.5],
  ],
  ice: [
    ["cream", 3.0],
    ["please", 2.0],
  ],
  cream: [["please", 2.8]],
  review: [
    ["please", 2.4],
    ["my", 2.0],
    ["is", 1.8],
    ["today", 1.6],
  ],
  manager: [
    ["please", 2.2],
    ["my", 2.0],
    ["is", 1.6],
  ],
  afternoon: [
    ["please", 2.2],
    ["today", 2.0],
    ["i", 1.6],
  ],
  evening: [
    ["please", 2.2],
    ["today", 2.0],
    ["i", 1.6],
  ],
  overwhelmed: [
    ["please", 2.6],
    ["and", 1.6],
    ["i", 1.5],
    ["need", 1.8],
  ],
  confused: [
    ["please", 2.4],
    ["and", 1.6],
    ["i", 1.5],
  ],
  nervous: [
    ["please", 2.4],
    ["and", 1.6],
    ["about", 1.8],
    ["i", 1.5],
  ],
  embarrassed: [
    ["please", 2.2],
    ["and", 1.6],
    ["i", 1.5],
  ],
  next: [
    ["please", 2.2],
    ["on", 1.8],
    ["is", 1.6],
    ["step", 1.4],
  ],
  wrong: [
    ["please", 2.2],
    ["with", 1.6],
    ["i", 1.5],
  ],
  happening: [
    ["please", 2.4],
    ["now", 2.0],
    ["i", 1.5],
  ],
};

function getBigrams() {
  if (!bigramsCache) {
    bigramsCache = mergeScoreTupleMaps(BULK_BIGRAMS, BIGRAMS_CORE);
  }
  return bigramsCache;
}

// ─── Unigram priors ─────────────────────────────────────────────────────────
// Frequency weight 0.1–1.0. Every word that appears in bigrams should be here.

const UNIGRAMS: Record<string, number> = {
  // Ultra-high frequency
  i: 1.0,
  need: 0.98,
  want: 0.96,
  please: 0.95,
  help: 0.94,
  to: 0.93,
  you: 0.92,
  my: 0.91,
  the: 0.9,
  am: 0.89,
  feel: 0.88,
  okay: 0.87,
  yes: 0.86,
  no: 0.85,
  thank: 0.84,
  in: 0.83,
  a: 0.82,
  can: 0.81,
  // High frequency
  go: 0.79,
  eat: 0.78,
  drink: 0.77,
  water: 0.76,
  food: 0.75,
  would: 0.74,
  like: 0.73,
  tired: 0.72,
  hungry: 0.71,
  pain: 0.7,
  good: 0.69,
  not: 0.68,
  more: 0.67,
  rest: 0.66,
  have: 0.65,
  sick: 0.64,
  stop: 0.63,
  come: 0.62,
  get: 0.61,
  now: 0.6,
  home: 0.59,
  call: 0.58,
  do: 0.57,
  so: 0.56,
  // Medium-high
  too: 0.55,
  very: 0.54,
  really: 0.53,
  hot: 0.52,
  cold: 0.51,
  loud: 0.5,
  quiet: 0.49,
  thirsty: 0.48,
  sad: 0.47,
  happy: 0.46,
  bad: 0.45,
  done: 0.44,
  wait: 0.43,
  ready: 0.42,
  soon: 0.41,
  today: 0.4,
  time: 0.39,
  medicine: 0.38,
  carer: 0.37,
  support: 0.36,
  family: 0.35,
  sore: 0.34,
  hurt: 0.33,
  hurts: 0.33,
  dizzy: 0.32,
  anxious: 0.31,
  angry: 0.3,
  toilet: 0.38,
  bathroom: 0.36,
  outside: 0.34,
  sleep: 0.33,
  break: 0.38,
  // Medium
  medication: 0.37,
  tablet: 0.35,
  doctor: 0.34,
  nurse: 0.33,
  hospital: 0.32,
  appointment: 0.3,
  physio: 0.28,
  ot: 0.25,
  therapist: 0.24,
  worried: 0.29,
  scared: 0.28,
  upset: 0.27,
  calm: 0.26,
  fine: 0.32,
  snack: 0.3,
  lunch: 0.29,
  dinner: 0.28,
  breakfast: 0.27,
  juice: 0.26,
  milk: 0.25,
  coffee: 0.24,
  tea: 0.24,
  mum: 0.35,
  dad: 0.35,
  friend: 0.28,
  music: 0.27,
  tv: 0.26,
  phone: 0.3,
  car: 0.28,
  bus: 0.25,
  taxi: 0.24,
  worker: 0.35,
  ndis: 0.3,
  plan: 0.28,
  funding: 0.27,
  goals: 0.25,
  sit: 0.28,
  stand: 0.25,
  walk: 0.28,
  shower: 0.28,
  bath: 0.26,
  watch: 0.25,
  listen: 0.25,
  talk: 0.32,
  speak: 0.28,
  open: 0.28,
  close: 0.27,
  turn: 0.27,
  put: 0.25,
  back: 0.28,
  head: 0.28,
  stomach: 0.27,
  leg: 0.26,
  arm: 0.25,
  chest: 0.24,
  // Lower frequency but important for AAC
  nauseous: 0.22,
  vomiting: 0.2,
  bleeding: 0.2,
  breathe: 0.22,
  emergency: 0.25,
  ambulance: 0.24,
  allergy: 0.22,
  allergic: 0.22,
  wheelchair: 0.24,
  walker: 0.22,
  hearing: 0.23,
  vision: 0.22,
  communication: 0.2,
  nonverbal: 0.18,
  aac: 0.18,
  device: 0.22,
  wee: 0.35,
  poo: 0.3,
  wet: 0.25,
  exercise: 0.22,
  stretch: 0.22,
  therapy: 0.25,
  schedule: 0.25,
  routine: 0.28,
  activity: 0.25,
  morning: 0.28,
  afternoon: 0.26,
  evening: 0.25,
  night: 0.24,
  bed: 0.28,
  dessert: 0.28,
  icecream: 0.26,
  review: 0.24,
  manager: 0.22,
  overwhelmed: 0.24,
  confused: 0.23,
  nervous: 0.23,
  embarrassed: 0.22,
  happening: 0.2,
  wrong: 0.2,
  next: 0.28,
  finished: 0.3,
  email: 0.22,
  message: 0.22,
};

// ─── Sentence templates ─────────────────────────────────────────────────────
// 120+ templates. score 0.5–1.0 = how commonly this appears in AAC usage.
// keywords = words that should surface this template.

const SENTENCE_TEMPLATES_CORE: Array<{
  text: string;
  keywords: string[];
  score: number;
}> = [
  // ── Greetings / time of day ───────────────────────────────────────────────
  {
    text: "Good afternoon to you",
    keywords: ["afternoon", "you"],
    score: 0.95,
  },
  { text: "Good afternoon everyone", keywords: ["afternoon"], score: 0.9 },
  {
    text: "Good afternoon how are you",
    keywords: ["afternoon", "how"],
    score: 0.92,
  },
  {
    text: "Good afternoon how are you going",
    keywords: ["afternoon", "going"],
    score: 0.9,
  },
  { text: "Have a good afternoon", keywords: ["afternoon"], score: 0.85 },
  { text: "Good morning to you", keywords: ["morning", "you"], score: 0.95 },
  { text: "Good morning everyone", keywords: ["morning"], score: 0.9 },
  {
    text: "Good morning how are you",
    keywords: ["morning", "how"],
    score: 0.92,
  },
  { text: "Good evening to you", keywords: ["evening", "you"], score: 0.92 },
  { text: "Good evening everyone", keywords: ["evening"], score: 0.88 },
  { text: "Hello how are you", keywords: ["hello", "how"], score: 0.9 },
  {
    text: "Hello how are you going",
    keywords: ["hello", "going"],
    score: 0.88,
  },
  { text: "Hi how are you", keywords: ["hi", "how"], score: 0.9 },
  {
    text: "How are you going today",
    keywords: ["how", "going", "today"],
    score: 0.88,
  },
  { text: "How are you", keywords: ["how", "you"], score: 0.92 },
  { text: "Nice to see you", keywords: ["see", "you"], score: 0.85 },
  { text: "Good to see you", keywords: ["good", "see", "you"], score: 0.85 },
  { text: "Have a good day", keywords: ["good", "day"], score: 0.85 },
  { text: "Have a great day", keywords: ["great", "day"], score: 0.83 },
  { text: "See you later", keywords: ["see", "later"], score: 0.85 },
  { text: "Goodbye see you soon", keywords: ["goodbye", "soon"], score: 0.85 },
  { text: "Goodbye take care", keywords: ["goodbye"], score: 0.85 },

  // ── Core needs ─────────────────────────────────────────────────────────────
  { text: "I need help please", keywords: ["need", "help"], score: 1.0 },
  {
    text: "I need help right now",
    keywords: ["need", "help", "now"],
    score: 0.95,
  },
  { text: "Please help me", keywords: ["help", "please"], score: 0.95 },
  { text: "Can you help me please", keywords: ["can", "help"], score: 0.93 },
  { text: "I need water please", keywords: ["need", "water"], score: 0.92 },
  { text: "I want some water please", keywords: ["want", "water"], score: 0.9 },
  { text: "I need food please", keywords: ["need", "food"], score: 0.9 },
  { text: "I am hungry please", keywords: ["hungry"], score: 0.95 },
  { text: "I am thirsty please", keywords: ["thirsty"], score: 0.92 },
  { text: "I need a break", keywords: ["need", "break"], score: 0.9 },
  { text: "I need to rest", keywords: ["need", "rest"], score: 0.88 },
  { text: "I need to sleep", keywords: ["need", "sleep"], score: 0.85 },
  { text: "I need to eat something", keywords: ["need", "eat"], score: 0.88 },
  {
    text: "I need to drink some water",
    keywords: ["need", "drink"],
    score: 0.88,
  },
  {
    text: "I need to use the toilet please",
    keywords: ["toilet"],
    score: 0.95,
  },
  { text: "I need the bathroom please", keywords: ["bathroom"], score: 0.93 },
  {
    text: "I need to go to the toilet",
    keywords: ["need", "toilet"],
    score: 0.93,
  },
  {
    text: "I need my medicine please",
    keywords: ["need", "medicine"],
    score: 0.9,
  },
  {
    text: "I need to take my medication",
    keywords: ["medication", "take"],
    score: 0.88,
  },
  { text: "I need my tablet please", keywords: ["tablet"], score: 0.88 },
  { text: "I need support please", keywords: ["need", "support"], score: 0.85 },
  { text: "I need more time please", keywords: ["need", "time"], score: 0.82 },
  {
    text: "I need some quiet please",
    keywords: ["quiet", "need"],
    score: 0.85,
  },
  { text: "I need to go outside", keywords: ["outside"], score: 0.82 },
  { text: "I need to go home", keywords: ["home", "need"], score: 0.88 },
  // ── Pain and physical ──────────────────────────────────────────────────────
  { text: "I am in pain", keywords: ["pain"], score: 1.0 },
  { text: "I am in a lot of pain", keywords: ["pain", "lot"], score: 0.95 },
  { text: "I have pain in my back", keywords: ["pain", "back"], score: 0.88 },
  { text: "I have pain in my head", keywords: ["pain", "head"], score: 0.88 },
  {
    text: "I have pain in my stomach",
    keywords: ["pain", "stomach"],
    score: 0.88,
  },
  { text: "I have a headache", keywords: ["headache", "head"], score: 0.9 },
  { text: "My back is sore", keywords: ["sore", "back"], score: 0.87 },
  { text: "My head hurts", keywords: ["head", "hurts"], score: 0.88 },
  { text: "My stomach hurts", keywords: ["stomach", "hurts"], score: 0.88 },
  { text: "It hurts here", keywords: ["hurts"], score: 0.85 },
  { text: "I feel sick", keywords: ["feel", "sick"], score: 0.95 },
  { text: "I feel unwell", keywords: ["unwell"], score: 0.92 },
  {
    text: "I am feeling unwell today",
    keywords: ["unwell", "feeling"],
    score: 0.9,
  },
  { text: "I feel dizzy", keywords: ["dizzy"], score: 0.93 },
  { text: "I feel nauseous", keywords: ["nauseous"], score: 0.9 },
  { text: "I am going to be sick", keywords: ["sick", "going"], score: 0.88 },
  { text: "I cannot breathe properly", keywords: ["breathe"], score: 0.95 },
  {
    text: "I am having trouble breathing",
    keywords: ["breathe", "breathing"],
    score: 0.95,
  },
  { text: "I have an allergy", keywords: ["allergy", "allergic"], score: 0.9 },
  { text: "I am allergic to that", keywords: ["allergic"], score: 0.9 },
  { text: "I need an ambulance", keywords: ["ambulance"], score: 1.0 },
  { text: "This is an emergency", keywords: ["emergency"], score: 1.0 },
  {
    text: "Call an ambulance please",
    keywords: ["ambulance", "call"],
    score: 1.0,
  },
  // ── Feelings / emotions ───────────────────────────────────────────────────
  { text: "I feel tired", keywords: ["feel", "tired"], score: 0.92 },
  { text: "I am very tired", keywords: ["tired"], score: 0.9 },
  {
    text: "I feel really tired today",
    keywords: ["tired", "today"],
    score: 0.87,
  },
  { text: "I feel happy", keywords: ["feel", "happy"], score: 0.85 },
  { text: "I am happy today", keywords: ["happy", "today"], score: 0.83 },
  { text: "I feel sad", keywords: ["feel", "sad"], score: 0.88 },
  { text: "I am feeling sad today", keywords: ["sad", "today"], score: 0.85 },
  { text: "I feel anxious", keywords: ["anxious"], score: 0.9 },
  {
    text: "I am feeling anxious right now",
    keywords: ["anxious", "now"],
    score: 0.88,
  },
  { text: "I feel scared", keywords: ["scared"], score: 0.9 },
  { text: "I am upset", keywords: ["upset"], score: 0.88 },
  { text: "I feel angry", keywords: ["angry", "anger"], score: 0.87 },
  { text: "I am worried", keywords: ["worried"], score: 0.87 },
  { text: "I feel calm", keywords: ["calm"], score: 0.83 },
  { text: "I feel okay today", keywords: ["okay", "today"], score: 0.82 },
  { text: "I am not feeling well", keywords: ["not", "well"], score: 0.9 },
  { text: "I am not feeling okay", keywords: ["not", "okay"], score: 0.88 },
  // ── Requests / social ─────────────────────────────────────────────────────
  { text: "Thank you", keywords: ["thank"], score: 1.0 },
  { text: "Thank you very much", keywords: ["thank", "much"], score: 0.95 },
  { text: "Thank you so much", keywords: ["thank", "so"], score: 0.95 },
  { text: "Yes please", keywords: ["yes"], score: 0.98 },
  { text: "No thank you", keywords: ["no"], score: 0.95 },
  { text: "Please wait", keywords: ["wait"], score: 0.9 },
  { text: "Please wait for me", keywords: ["wait", "me"], score: 0.88 },
  { text: "Please be quiet", keywords: ["quiet"], score: 0.88 },
  { text: "It is too loud", keywords: ["loud"], score: 0.9 },
  { text: "It is too loud in here", keywords: ["loud", "here"], score: 0.88 },
  { text: "Please turn it down", keywords: ["turn", "down"], score: 0.85 },
  { text: "Please stop", keywords: ["stop"], score: 0.9 },
  { text: "Please do not do that", keywords: ["stop", "that"], score: 0.85 },
  { text: "I do not want that", keywords: ["dont", "want"], score: 0.88 },
  { text: "I do not like that", keywords: ["dont", "like"], score: 0.85 },
  { text: "I do not understand", keywords: ["understand"], score: 0.88 },
  { text: "Can you please repeat that", keywords: ["repeat"], score: 0.85 },
  {
    text: "Can you speak more slowly please",
    keywords: ["slowly", "speak"],
    score: 0.83,
  },
  {
    text: "I need more time to think",
    keywords: ["time", "think"],
    score: 0.83,
  },
  // ── Support / NDIS ────────────────────────────────────────────────────────
  { text: "Please call my carer", keywords: ["carer", "call"], score: 0.93 },
  {
    text: "Please call my support worker",
    keywords: ["support", "worker", "call"],
    score: 0.93,
  },
  {
    text: "I need my support worker",
    keywords: ["support", "worker"],
    score: 0.9,
  },
  { text: "Please call my family", keywords: ["family", "call"], score: 0.9 },
  { text: "Please call my mum", keywords: ["mum", "call"], score: 0.9 },
  { text: "Please call my dad", keywords: ["dad", "call"], score: 0.9 },
  {
    text: "I want to talk to my family",
    keywords: ["talk", "family"],
    score: 0.88,
  },
  { text: "I want to talk to someone", keywords: ["talk"], score: 0.83 },
  {
    text: "My support worker is coming today",
    keywords: ["support", "worker", "today"],
    score: 0.82,
  },
  {
    text: "I have an NDIS plan review",
    keywords: ["ndis", "plan", "review"],
    score: 0.8,
  },
  {
    text: "My NDIS funding is running low",
    keywords: ["ndis", "funding"],
    score: 0.78,
  },
  {
    text: "I need to talk to my plan manager",
    keywords: ["plan", "manager"],
    score: 0.8,
  },
  {
    text: "I have a physio appointment today",
    keywords: ["physio", "appointment"],
    score: 0.83,
  },
  { text: "I need to see my doctor", keywords: ["doctor", "see"], score: 0.87 },
  {
    text: "I have a doctors appointment",
    keywords: ["doctor", "appointment"],
    score: 0.85,
  },
  { text: "I need to go to the hospital", keywords: ["hospital"], score: 0.9 },
  { text: "Please call the doctor", keywords: ["doctor", "call"], score: 0.9 },
  { text: "Please call the nurse", keywords: ["nurse", "call"], score: 0.9 },
  // ── Environment / home ────────────────────────────────────────────────────
  { text: "I want to go home", keywords: ["go", "home"], score: 0.92 },
  { text: "I want to go outside", keywords: ["outside"], score: 0.87 },
  { text: "Can we go home", keywords: ["go", "home"], score: 0.88 },
  { text: "It is too hot in here", keywords: ["hot"], score: 0.88 },
  { text: "It is too cold in here", keywords: ["cold"], score: 0.88 },
  {
    text: "Can you open a window please",
    keywords: ["window", "open"],
    score: 0.82,
  },
  { text: "Can you turn on the fan please", keywords: ["fan"], score: 0.8 },
  {
    text: "The light is too bright",
    keywords: ["bright", "light"],
    score: 0.83,
  },
  // ── Food and daily living ─────────────────────────────────────────────────
  { text: "I want to eat lunch", keywords: ["eat", "lunch"], score: 0.85 },
  { text: "I want to eat dinner", keywords: ["eat", "dinner"], score: 0.85 },
  {
    text: "I want to eat breakfast",
    keywords: ["eat", "breakfast"],
    score: 0.85,
  },
  { text: "I would like a snack please", keywords: ["snack"], score: 0.88 },
  {
    text: "I want to drink some juice",
    keywords: ["drink", "juice"],
    score: 0.83,
  },
  { text: "I want a cup of tea please", keywords: ["tea"], score: 0.83 },
  { text: "I want a coffee please", keywords: ["coffee"], score: 0.83 },
  { text: "I need to have a shower", keywords: ["shower"], score: 0.88 },
  { text: "I need to have a bath", keywords: ["bath"], score: 0.85 },
  { text: "I need help getting dressed", keywords: ["dressed"], score: 0.85 },
  { text: "I want to watch TV", keywords: ["tv", "watch"], score: 0.83 },
  {
    text: "I want to listen to music",
    keywords: ["music", "listen"],
    score: 0.83,
  },
  { text: "I want to use my phone", keywords: ["phone"], score: 0.83 },
  // ── Mobility / transport ──────────────────────────────────────────────────
  { text: "I need my wheelchair please", keywords: ["wheelchair"], score: 0.9 },
  { text: "I need my walker please", keywords: ["walker"], score: 0.88 },
  { text: "Can we take the car", keywords: ["car"], score: 0.8 },
  { text: "I need a taxi please", keywords: ["taxi"], score: 0.85 },
  { text: "I need to catch the bus", keywords: ["bus"], score: 0.82 },
  // ── Routine, plan, dessert ────────────────────────────────────────────────
  {
    text: "I finished my routine please",
    keywords: ["finished", "routine"],
    score: 0.88,
  },
  {
    text: "What is next on my plan",
    keywords: ["next", "plan"],
    score: 0.85,
  },
  {
    text: "I need help with my routine",
    keywords: ["routine", "help"],
    score: 0.85,
  },
  {
    text: "I am ready for my appointment",
    keywords: ["appointment", "ready"],
    score: 0.87,
  },
  {
    text: "My appointment is today",
    keywords: ["appointment", "today"],
    score: 0.85,
  },
  {
    text: "I want dessert please",
    keywords: ["dessert", "want"],
    score: 0.88,
  },
  {
    text: "Can I have ice cream please",
    keywords: ["ice", "cream"],
    score: 0.87,
  },
  {
    text: "I want a snack after lunch",
    keywords: ["snack", "lunch"],
    score: 0.83,
  },
  {
    text: "I feel overwhelmed please",
    keywords: ["overwhelmed"],
    score: 0.9,
  },
  {
    text: "I feel confused please",
    keywords: ["confused"],
    score: 0.88,
  },
  {
    text: "I am nervous about this",
    keywords: ["nervous"],
    score: 0.85,
  },
  {
    text: "Good afternoon everyone",
    keywords: ["afternoon"],
    score: 0.9,
  },
  {
    text: "I have a plan review soon",
    keywords: ["plan", "review"],
    score: 0.82,
  },
  {
    text: "My support worker is here",
    keywords: ["support", "worker"],
    score: 0.85,
  },
  {
    text: "What time is it please",
    keywords: ["time"],
    score: 0.83,
  },
  {
    text: "Can I have a break please",
    keywords: ["break"],
    score: 0.88,
  },
  {
    text: "I am all done thank you",
    keywords: ["done", "thank"],
    score: 0.86,
  },
];

function expandCompactTemplate(tpl: CompactTemplate): ExpandedTemplate[] {
  const parts: string[] = [];
  const results: ExpandedTemplate[] = [];

  const walk = (idx: number) => {
    if (idx >= tpl.pattern.length) {
      const text = parts.join(" ").replace(/\s+/g, " ").trim();
      if (text.length > 0) results.push({ text, keywords: tpl.keywords, score: tpl.score });
      return;
    }
    const token = tpl.pattern[idx];
    if (token.startsWith("{") && token.endsWith("}")) {
      const slotName = token.slice(1, -1);
      const options = tpl.slots?.[slotName] ?? [];
      if (options.length === 0) return;
      for (const option of options) {
        parts.push(option);
        walk(idx + 1);
        parts.pop();
      }
      return;
    }
    parts.push(token);
    walk(idx + 1);
    parts.pop();
  };

  walk(0);
  return results;
}

function getSentenceTemplates() {
  if (!expandedTemplatesCache) {
    const core = SENTENCE_TEMPLATES_CORE.map((tpl) => ({
      text: tpl.text,
      keywords: tpl.keywords,
      score: tpl.score,
    }));
    const bulk = BULK_TEMPLATES.flatMap(expandCompactTemplate);
    const dedup = new Map<string, ExpandedTemplate>();
    for (const tpl of [...bulk, ...core]) {
      dedup.set(tpl.text.toLowerCase(), tpl);
    }
    expandedTemplatesCache = [...dedup.values()];
  }
  return expandedTemplatesCache;
}

const SENTENCE_TRIGGER_WORDS_BASE = [
  // Physical / medical
  "hungry",
  "thirsty",
  "tired",
  "pain",
  "sick",
  "unwell",
  "dizzy",
  "nauseous",
  "hurts",
  "hurt",
  "sore",
  "headache",
  "breathe",
  "breathing",
  "vomiting",
  "bleeding",
  "allergic",
  "allergy",
  "emergency",
  "ambulance",
  // Emotional
  "anxious",
  "scared",
  "upset",
  "angry",
  "worried",
  "sad",
  // Sensory
  "loud",
  "hot",
  "cold",
  "bright",
  "dark",
  "quiet",
  // People / support
  "carer",
  "worker",
  "family",
  "mum",
  "dad",
  "doctor",
  "nurse",
  "physio",
  // Locations
  "toilet",
  "bathroom",
  "home",
  "outside",
  "hospital",
  // NDIS
  "ndis",
  "funding",
  "plan",
  "wheelchair",
  "walker",
  "medication",
  "medicine",
  "tablet",
  // Daily living
  "shower",
  "bath",
  "dressed",
  "phone",
  "tv",
  "music",
  "taxi",
  "bus",
  // Routine / meals / plan
  "routine",
  "schedule",
  "appointment",
  "dessert",
  "breakfast",
  "lunch",
  "dinner",
  "snack",
  "overwhelmed",
  "confused",
  "nervous",
  "embarrassed",
  "ready",
  "break",
  "review",
];

function getTemplateIndexes() {
  if (!templateIndexCache) {
    const byFirstWord: Record<string, number[]> = {};
    const byKeyword: Record<string, number[]> = {};
    const templates = getSentenceTemplates();
    for (let idx = 0; idx < templates.length; idx += 1) {
      const tpl = templates[idx];
      const first = tpl.text.toLowerCase().split(/\s+/)[0] ?? "";
      if (first) {
        if (!byFirstWord[first]) byFirstWord[first] = [];
        byFirstWord[first].push(idx);
      }
      for (const kw of tpl.keywords) {
        const key = kw.toLowerCase();
        if (!byKeyword[key]) byKeyword[key] = [];
        byKeyword[key].push(idx);
      }
    }
    templateIndexCache = { byFirstWord, byKeyword };
  }
  return templateIndexCache;
}

const getSentenceTriggerWords = createLazyGetter(() => {
  if (triggerWordsCache) return triggerWordsCache;
  triggerWordsCache = new Set([
    ...SENTENCE_TRIGGER_WORDS_BASE,
    ...getSentenceTemplates().flatMap((tpl) => tpl.keywords),
  ]);
  return triggerWordsCache;
});

export function warmPredictionCache(): void {
  warmLazyGetters([getTrigrams, getBigrams, getSentenceTemplates, getSentenceTriggerWords]);
}

export function setPredictionBulkPack(pack: {
  trigrams?: Record<string, ScoreTuple[]>;
  bigrams?: Record<string, ScoreTuple[]>;
  templates?: CompactTemplate[];
}): void {
  BULK_TRIGRAMS = pack.trigrams ?? {};
  BULK_BIGRAMS = pack.bigrams ?? {};
  BULK_TEMPLATES = pack.templates ?? [];
  trigramsCache = null;
  bigramsCache = null;
  expandedTemplatesCache = null;
  templateIndexCache = null;
  triggerWordsCache = null;
}

// ─── Weights ────────────────────────────────────────────────────────────────

const TRIGRAM_WEIGHT = 0.46;
const BIGRAM_WEIGHT = 0.29;
const UNIGRAM_WEIGHT = 0.1;
const EMOTION_WEIGHT = 0.1;
const HISTORY_WEIGHT = 0.05;
const PERSONAL_CONTEXT_WEIGHT = 0.08;
const PERSONAL_HISTORY_TOKEN_CAP = 1200;

// ─── Helpers ────────────────────────────────────────────────────────────────

function normalise(map: Record<string, number>): Record<string, number> {
  const vals = Object.values(map);
  if (vals.length === 0) return {};
  const max = Math.max(...vals, 0.001);
  return Object.fromEntries(Object.entries(map).map(([k, v]) => [k, v / max]));
}

function buildPersonalLanguageModel(history: string[]): {
  unigrams: Record<string, number>;
  bigrams: Record<string, number>;
  trigrams: Record<string, number>;
} {
  const window = history
    .slice(-PERSONAL_HISTORY_TOKEN_CAP)
    .map((w) => w.toLowerCase().replace(/[^a-z]/g, ""))
    .filter((w) => w.length > 1);
  const unigrams: Record<string, number> = {};
  const bigrams: Record<string, number> = {};
  const trigrams: Record<string, number> = {};
  const total = Math.max(window.length, 1);
  for (let i = 0; i < window.length; i += 1) {
    const weight = 0.2 + 0.8 * ((i + 1) / total);
    const curr = window[i];
    unigrams[curr] = (unigrams[curr] ?? 0) + weight;
    if (i >= 1) {
      const prev = window[i - 1];
      const biKey = `${prev} ${curr}`;
      bigrams[biKey] = (bigrams[biKey] ?? 0) + weight;
    }
    if (i >= 2) {
      const prev2 = window[i - 2];
      const prev1 = window[i - 1];
      const triKey = `${prev2} ${prev1} ${curr}`;
      trigrams[triKey] = (trigrams[triKey] ?? 0) + weight;
    }
  }
  return { unigrams, bigrams, trigrams };
}

// ─── Next-word prediction ────────────────────────────────────────────────────

export function predictNextWords(
  words: string[],
  {
    emotion,
    personalHistory,
    limit = 6,
  }: {
    emotion: string | null;
    personalHistory: string[];
    limit?: number;
  },
): Prediction[] {
  if (words.length === 0) return [];

  const clean = words.map((w) => w.toLowerCase().replace(/[^a-z]/g, ""));
  const last = clean[clean.length - 1] ?? "";
  const prev = clean.length >= 2 ? clean[clean.length - 2] : "";
  const triKey = prev && last ? `${prev} ${last}` : "";
  const trigrams = getTrigrams();
  const bigrams = getBigrams();

  // ── Trigram signal ──────────────────────────────────────────────────────
  const trigramRaw: Record<string, number> = {};
  if (triKey && trigrams[triKey]) {
    for (const [w, s] of trigrams[triKey]) trigramRaw[w] = s;
  }
  const trigramNorm = normalise(trigramRaw);

  // ── Bigram signal ───────────────────────────────────────────────────────
  const bigramRaw: Record<string, number> = {};
  if (bigrams[last]) {
    for (const [w, s] of bigrams[last]) bigramRaw[w] = s;
  }
  const bigramNorm = normalise(bigramRaw);

  // ── Unigram signal ──────────────────────────────────────────────────────
  const unigramNorm = normalise({ ...UNIGRAMS });

  // ── Personal history signal ─────────────────────────────────────────────
  const histFreq: Record<string, number> = {};
  const personalModel = buildPersonalLanguageModel(personalHistory);
  for (const [word, weight] of Object.entries(personalModel.unigrams)) {
    histFreq[word] = (histFreq[word] ?? 0) + weight;
  }
  const histNorm = normalise(histFreq);

  const personalContextRaw: Record<string, number> = {};
  for (const [key, score] of Object.entries(personalModel.bigrams)) {
    const [prevWord, nextWord] = key.split(" ");
    if (prevWord === last && nextWord) {
      personalContextRaw[nextWord] = (personalContextRaw[nextWord] ?? 0) + score;
    }
  }
  if (prev && last) {
    for (const [key, score] of Object.entries(personalModel.trigrams)) {
      const [prev2, prev1, nextWord] = key.split(" ");
      if (prev2 === prev && prev1 === last && nextWord) {
        personalContextRaw[nextWord] = (personalContextRaw[nextWord] ?? 0) + score * 1.25;
      }
    }
  }
  const personalContextNorm = normalise(personalContextRaw);

  // ── Emotion signal ──────────────────────────────────────────────────────
  const emotionPrefixes = getEmotionPhrasePrefixes(emotion);
  const emotionWords: Record<string, number> = {};
  for (const phrase of emotionPrefixes) {
    const parts = phrase.toLowerCase().split(/\s+/);
    const idx = parts.indexOf(last);
    if (idx >= 0 && idx + 1 < parts.length) {
      emotionWords[parts[idx + 1]] = (emotionWords[parts[idx + 1]] ?? 0) + 1;
    }
    if (parts[0]) emotionWords[parts[0]] = (emotionWords[parts[0]] ?? 0) + 0.4;
  }
  const emotionNorm = normalise(emotionWords);

  // ── Merge ───────────────────────────────────────────────────────────────
  const allKeys = new Set([
    ...Object.keys(trigramNorm),
    ...Object.keys(bigramNorm),
    ...Object.keys(unigramNorm),
    ...Object.keys(emotionNorm),
    ...Object.keys(histNorm),
    ...Object.keys(personalContextNorm),
  ]);

  const candidates: Record<string, number> = {};
  for (const w of allKeys) {
    if (w === last || w === prev) continue; // don't repeat recent words
    const score =
      TRIGRAM_WEIGHT * (trigramNorm[w] ?? 0) +
      BIGRAM_WEIGHT * (bigramNorm[w] ?? 0) +
      UNIGRAM_WEIGHT * (unigramNorm[w] ?? 0) +
      EMOTION_WEIGHT * (emotionNorm[w] ?? 0) +
      HISTORY_WEIGHT * (histNorm[w] ?? 0) +
      PERSONAL_CONTEXT_WEIGHT * (personalContextNorm[w] ?? 0);
    if (score > 0.03) candidates[w] = score;
  }

  return Object.entries(candidates)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([text, score]) => ({ text, mode: "next-word", score }));
}

// ─── Sentence prediction ─────────────────────────────────────────────────────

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
  const lower = words.map((w) => w.toLowerCase().replace(/[^a-z]/g, ""));
  const joined = lower.join(" ");
  const sentenceTemplates = getSentenceTemplates();
  const { byFirstWord, byKeyword } = getTemplateIndexes();

  // ── Intent classification via compromise ─────────────────────────────────
  const { intent, confidence } = classifyIntent(words);
  const intentKeywords = INTENT_BOOSTS[intent] ?? [];
  const candidateIdxs = new Set<number>();
  const last = lower[lower.length - 1] ?? "";
  if (byFirstWord[last]) {
    byFirstWord[last].forEach((idx) => candidateIdxs.add(idx));
  }
  for (const token of lower) {
    if (byKeyword[token]) {
      byKeyword[token].forEach((idx) => candidateIdxs.add(idx));
    }
  }
  for (const keyword of intentKeywords) {
    const key = keyword.toLowerCase();
    if (byKeyword[key]) byKeyword[key].forEach((idx) => candidateIdxs.add(idx));
  }
  if (candidateIdxs.size === 0) {
    for (let i = 0; i < sentenceTemplates.length; i += 1) candidateIdxs.add(i);
  }

  const scored = [...candidateIdxs].map((tplIdx) => {
    const tpl = sentenceTemplates[tplIdx];
    const tplLower = tpl.text.toLowerCase();

    // Prefix match bonus — strongest signal
    const prefixBonus = tplLower.startsWith(joined) ? 2.2 : 0;

    // Keyword overlap ratio
    const matches = tpl.keywords.filter((kw) => lower.includes(kw)).length;
    const overlapRatio =
      tpl.keywords.length > 0 ? matches / tpl.keywords.length : 0;

    // Partial word match bonus
    const partialBonus =
      lower.length > 0 && tplLower.includes(lower[lower.length - 1]) ? 0.3 : 0;

    // ── Intent boost — key innovation ─────────────────────────────────────
    // If the classified intent maps to keywords that appear in this template,
    // boost its score proportionally to classification confidence.
    // This is what makes "Afternoon you" → greeting templates surface correctly.
    const intentMatchCount = intentKeywords.filter((kw) =>
      tplLower.includes(kw.toLowerCase()),
    ).length;
    const intentBonus =
      intentMatchCount > 0
        ? (intentMatchCount / intentKeywords.length) * 2.0 * confidence
        : 0;

    // Emotion multiplier
    const emoMult = getEmotionBoost(emotion, tpl.text);

    const score =
      tpl.score *
      (overlapRatio * 1.6 + prefixBonus + partialBonus + intentBonus) *
      emoMult;
    return { text: tpl.text, score };
  });

  return scored
    .filter((s) => s.score > 0.1) // lowered from 0.18 — intent boost handles noise
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ text, score }) => ({
      text,
      mode: "sentence" as PredictionMode,
      score,
    }));
}

// ─── Master prediction function ──────────────────────────────────────────────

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

  const seen = new Set<string>();
  const results: Prediction[] = [];

  const push = (p: Prediction) => {
    if (!seen.has(p.text)) {
      seen.add(p.text);
      results.push(p);
    }
  };

  // ── Emotion injection — highest priority ─────────────────────────────────
  // If an emotion is active, prepend its curated sentences before any
  // statistical predictions. These always surface first.
  if (emotion) {
    const emotionTemplates = getEmotionSentenceTemplates(emotion);
    emotionTemplates.forEach(({ text, score }) =>
      push({ text, mode: "sentence", score }),
    );
  }

  const lower = words.map((w) => w.toLowerCase().replace(/[^a-z]/g, ""));
  const sentenceTriggerWords = getSentenceTriggerWords();
  const hasTrigger = lower.some((w) => sentenceTriggerWords.has(w));
  const longEnough = words.length >= 2;

  if (hasTrigger || longEnough) {
    const sentences = predictSentences(words, { emotion, limit: 3 });
    const nextWords = predictNextWords(words, {
      emotion,
      personalHistory,
      limit: 4,
    });
    sentences.forEach(push);
    nextWords.forEach(push);
  } else {
    predictNextWords(words, {
      emotion,
      personalHistory,
      limit: maxTotal,
    }).forEach(push);
  }

  return results.slice(0, maxTotal);
}
