/**
 * lib/emotionPhrases.ts — Helper 3
 *
 * Emotion-aware phrase suggestion boosts.
 * After a participant logs an emotion, the current emotion is stored in
 * appStore (currentEmotion). This module provides a scoring multiplier so
 * autocomplete ranks contextually relevant phrases higher.
 */

type EmotionBoostMap = Record<string, string[]>;

const EMOTION_PHRASE_BOOSTS: EmotionBoostMap = {
  pain: ['I am in pain','I need help','Call my support worker','I need medication','It hurts','Please help','I need a doctor','I feel sick'],
  anxious: ['I need a break','Please be quiet','I need support','I need space','Too loud','I feel worried','I need calm','Please stop'],
  angry: ['I need space','Please stop','I am upset','I need a break','Leave me alone','I need help'],
  sad: ['I feel sad','I need a hug','I want to talk','I need support','Please stay','I miss'],
  happy: ["I want to","Let's go","Yes please","I love","Thank you","That was fun","I am happy"],
  calm: ['I am okay','I feel good','Thank you','All good','I am relaxed'],
  tired: ['I need to rest','I am tired','I want to sleep','I need a break','Please be quiet'],
};

export function getEmotionBoost(currentEmotion: string | null, phraseText: string): number {
  if (!currentEmotion) return 1.0;
  const boosts = EMOTION_PHRASE_BOOSTS[currentEmotion.toLowerCase()];
  if (!boosts) return 1.0;
  const lower = phraseText.toLowerCase().trim();
  return boosts.some(prefix => lower.startsWith(prefix.toLowerCase())) ? 2.0 : 1.0;
}

export function getEmotionPhrasePrefixes(currentEmotion: string | null): string[] {
  if (!currentEmotion) return [];
  return EMOTION_PHRASE_BOOSTS[currentEmotion.toLowerCase()] ?? [];
}

export function hasEmotionBoosts(emotion: string): boolean {
  return Boolean(EMOTION_PHRASE_BOOSTS[emotion.toLowerCase()]);
}
