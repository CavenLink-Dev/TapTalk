/**
 * lib/emotionPhrases.ts — Helper 3
 *
 * Emotion-aware phrase suggestion boosts.
 *
 * After a participant logs an emotion in the Emotions screen, the current
 * emotion is stored in appStore (currentEmotion). This module provides a
 * scoring multiplier so the autocomplete surface ranks contextually relevant
 * phrases higher.
 *
 * No AI needed — it's a simple lookup table mapping emotion keys to a list
 * of phrase prefix patterns that are boosted when that emotion is active.
 *
 * Usage in autocomplete scoring:
 *   const boost = getEmotionBoost(currentEmotion, phraseText);
 *   score = score * boost;   // boost > 1 = rank higher, 1 = no change
 */

type EmotionBoostMap = Record<string, string[]>;

/**
 * Maps emotion keys (from emotions.tsx EMOTIONS array) to phrase prefixes
 * that should be prioritised when that emotion is active.
 * Keys are lowercase to match the stored emotion string.
 */
const EMOTION_PHRASE_BOOSTS: EmotionBoostMap = {
  pain: [
    'I am in pain',
    'I need help',
    'Call my support worker',
    'I need medication',
    'It hurts',
    'Please help',
    'I need a doctor',
    'I feel sick',
  ],
  anxious: [
    'I need a break',
    'Please be quiet',
    'I need support',
    'I need space',
    'Too loud',
    'I feel worried',
    'I need calm',
    'Please stop',
  ],
  angry: [
    'I need space',
    'Please stop',
    'I am upset',
    'I need a break',
    'Leave me alone',
    'I need help',
  ],
  sad: [
    'I feel sad',
    'I need a hug',
    'I want to talk',
    'I need support',
    'Please stay',
    'I miss',
  ],
  happy: [
    'I want to',
    'Let\'s go',
    'Yes please',
    'I love',
    'Thank you',
    'That was fun',
    'I am happy',
  ],
  calm: [
    'I am okay',
    'I feel good',
    'Thank you',
    'All good',
    'I am relaxed',
  ],
  tired: [
    'I need to rest',
    'I am tired',
    'I want to sleep',
    'I need a break',
    'Please be quiet',
  ],
};

/**
 * Returns a score multiplier (>= 1.0) for a given phrase when an emotion
 * is active. Phrases that match a boost prefix get a 2x boost, others get 1.
 *
 * @param currentEmotion - The stored emotion key, or null if none active.
 * @param phraseText     - The phrase candidate to score.
 * @returns              - Multiplier: 2.0 if boosted, 1.0 otherwise.
 */
export function getEmotionBoost(
  currentEmotion: string | null,
  phraseText: string,
): number {
  if (!currentEmotion) return 1.0;

  const boosts = EMOTION_PHRASE_BOOSTS[currentEmotion.toLowerCase()];
  if (!boosts) return 1.0;

  const lower = phraseText.toLowerCase().trim();
  const isMatch = boosts.some((prefix) =>
    lower.startsWith(prefix.toLowerCase()),
  );

  return isMatch ? 2.0 : 1.0;
}

/**
 * Returns the list of boosted phrase prefixes for a given emotion.
 * Useful for pre-seeding phrase suggestions in the search UI.
 */
export function getEmotionPhrasePrefixes(
  currentEmotion: string | null,
): string[] {
  if (!currentEmotion) return [];
  return EMOTION_PHRASE_BOOSTS[currentEmotion.toLowerCase()] ?? [];
}

/**
 * Returns true if the given emotion has any phrase boosts configured.
 */
export function hasEmotionBoosts(emotion: string): boolean {
  return Boolean(EMOTION_PHRASE_BOOSTS[emotion.toLowerCase()]);
}
