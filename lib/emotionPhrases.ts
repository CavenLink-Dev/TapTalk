/**
 * lib/emotionPhrases.ts — Helper 3
 *
 * Emotion-aware phrase suggestion boosts.
 * 15 emotions, 12+ phrase prefixes each.
 * getEmotionSentenceTemplates() returns 4-5 complete sentences
 * that are injected at the top of getPredictions() when active.
 */

type EmotionBoostMap = Record<string, string[]>;

const EMOTION_PHRASE_BOOSTS: EmotionBoostMap = {
  pain: [
    'I am in pain','I need help','Call my support worker','I need medication',
    'It hurts','Please help','I need a doctor','I feel sick','I need my medicine',
    'Please call the nurse','I am hurting','The pain is',
  ],
  anxious: [
    'I need a break','Please be quiet','I need support','I need space',
    'Too loud','I feel worried','I need calm','Please stop','I feel anxious',
    'I need to breathe','Please slow down','I am overwhelmed',
  ],
  angry: [
    'I need space','Please stop','I am upset','I need a break',
    'Leave me alone','I need help','I am angry','Please leave','I feel angry',
    'I do not like','Please do not','I want to be alone',
  ],
  sad: [
    'I feel sad','I need a hug','I want to talk','I need support',
    'Please stay','I miss','I am unhappy','I feel lonely','I need company',
    'I want to cry','Please be with me','I feel down',
  ],
  happy: [
    "I want to","Let's go","Yes please","I love","Thank you",
    "That was fun","I am happy","I feel great","I enjoyed","This is good",
    "I want more","Can we do",
  ],
  calm: [
    'I am okay','I feel good','Thank you','All good','I am relaxed',
    'I feel calm','I am at peace','Everything is fine','I am comfortable',
    'I feel settled','No worries','I am content',
  ],
  tired: [
    'I need to rest','I am tired','I want to sleep','I need a break',
    'Please be quiet','I am exhausted','I need to lie down','I feel sleepy',
    'I cannot continue','I need more time','Please let me rest','I am worn out',
  ],
  scared: [
    'I am scared','I feel scared','Please help me','I need support',
    'I am frightened','Please stay with me','I do not feel safe','I need someone',
    'Please do not leave','I am afraid','I feel unsafe','Please hold my hand',
  ],
  overwhelmed: [
    'I am overwhelmed','Too much is happening','I need a break',
    'Please slow down','I cannot cope','I need calm','Everything is too much',
    'I need quiet','Please reduce noise','I need support','One thing at a time',
    'I need to stop',
  ],
  lonely: [
    'I feel lonely','I need company','I want to talk','Please stay with me',
    'I miss my family','Can someone be here','I need a friend',
    'I do not want to be alone','Please call my family','I want to see people',
    'I need connection','I miss people',
  ],
  frustrated: [
    'I am frustrated','This is hard','I need help','Please be patient',
    'I cannot do this','I need more time','This is not working','I am struggling',
    'Please help me','I feel stuck','I do not understand','I need assistance',
  ],
  confused: [
    'I am confused','I do not understand','Can you explain','Please repeat that',
    'I need help','What is happening','I am not sure','Please slow down',
    'Can you show me','I need clarification','I am lost','Please explain again',
  ],
  excited: [
    'I am excited','I cannot wait','This is great','I love this',
    'Yes please','I want to','Let us go','I am looking forward',
    'This is fun','I am happy about','Can we do this','I really want',
  ],
  proud: [
    'I did it','I am proud','Look what I did','I finished',
    'I achieved','Thank you for helping','I completed','I feel proud',
    'I am happy with','I did well','I succeeded','I managed to',
  ],
  grateful: [
    'Thank you','I am grateful','I appreciate','That means a lot',
    'Thank you so much','I am thankful','You helped me','I could not have',
    'I really appreciate','You are kind','Thank you for being','I feel blessed',
  ],
};

// ─── Complete sentence templates per emotion ──────────────────────────────────
// These are injected directly at the top of getPredictions() when the
// matching emotion is active, bypassing normal scoring.

const EMOTION_SENTENCE_TEMPLATES: Record<string, Array<{ text: string; score: number }>> = {
  pain: [
    { text: 'I am in pain and need help',            score: 1.00 },
    { text: 'Please call my support worker',          score: 0.97 },
    { text: 'I need my medication now',               score: 0.95 },
    { text: 'It hurts and I need assistance',         score: 0.92 },
    { text: 'Please call the doctor',                 score: 0.90 },
  ],
  anxious: [
    { text: 'I am feeling anxious right now',         score: 1.00 },
    { text: 'I need a break and some quiet',          score: 0.97 },
    { text: 'Please be patient with me',             score: 0.94 },
    { text: 'I need my support worker please',        score: 0.92 },
    { text: 'Can we slow down please',               score: 0.89 },
  ],
  angry: [
    { text: 'I am upset and need some space',        score: 1.00 },
    { text: 'Please stop and give me a moment',      score: 0.96 },
    { text: 'I need to calm down',                   score: 0.93 },
    { text: 'I need help with how I am feeling',     score: 0.90 },
    { text: 'Please do not do that',                 score: 0.88 },
  ],
  sad: [
    { text: 'I am feeling sad today',                score: 1.00 },
    { text: 'I need a hug and some company',         score: 0.96 },
    { text: 'I want to talk to someone',             score: 0.93 },
    { text: 'Please stay with me',                   score: 0.91 },
    { text: 'I miss my family',                      score: 0.88 },
  ],
  happy: [
    { text: 'I am feeling really happy today',       score: 1.00 },
    { text: 'I want to celebrate',                   score: 0.93 },
    { text: 'Thank you this made me happy',          score: 0.91 },
    { text: 'Can we do something fun',               score: 0.89 },
    { text: 'I am having a great day',               score: 0.87 },
  ],
  calm: [
    { text: 'I am feeling calm and okay',            score: 1.00 },
    { text: 'I feel good thank you',                 score: 0.94 },
    { text: 'Everything is fine right now',          score: 0.91 },
    { text: 'I am comfortable and relaxed',          score: 0.89 },
    { text: 'Thank you for your support',            score: 0.86 },
  ],
  tired: [
    { text: 'I am very tired and need to rest',      score: 1.00 },
    { text: 'I need to lie down please',             score: 0.97 },
    { text: 'I cannot continue right now',           score: 0.94 },
    { text: 'Please let me have a break',            score: 0.92 },
    { text: 'I need to sleep',                       score: 0.90 },
  ],
  scared: [
    { text: 'I am scared and need help',             score: 1.00 },
    { text: 'Please stay with me I am frightened',   score: 0.97 },
    { text: 'I do not feel safe right now',          score: 0.95 },
    { text: 'Please call my support worker',         score: 0.93 },
    { text: 'I need someone to be here with me',     score: 0.91 },
  ],
  overwhelmed: [
    { text: 'I am overwhelmed and need a break',     score: 1.00 },
    { text: 'Too much is happening please slow down',score: 0.97 },
    { text: 'I need quiet and calm please',          score: 0.95 },
    { text: 'One thing at a time please',            score: 0.92 },
    { text: 'I need my support worker',              score: 0.90 },
  ],
  lonely: [
    { text: 'I am feeling lonely right now',         score: 1.00 },
    { text: 'Please call my family',                 score: 0.97 },
    { text: 'I want to talk to someone',             score: 0.94 },
    { text: 'Can someone please be with me',         score: 0.92 },
    { text: 'I do not want to be alone',             score: 0.90 },
  ],
  frustrated: [
    { text: 'I am frustrated and need help',         score: 1.00 },
    { text: 'Please be patient with me',            score: 0.97 },
    { text: 'I need more time please',              score: 0.94 },
    { text: 'This is not working I need assistance',score: 0.91 },
    { text: 'I am struggling and need support',     score: 0.89 },
  ],
  confused: [
    { text: 'I am confused and need help',          score: 1.00 },
    { text: 'Can you please explain that again',    score: 0.97 },
    { text: 'I do not understand what is happening',score: 0.94 },
    { text: 'Please slow down and show me',         score: 0.92 },
    { text: 'I need someone to help me understand', score: 0.90 },
  ],
  excited: [
    { text: 'I am really excited about this',       score: 1.00 },
    { text: 'Yes please I would love that',         score: 0.95 },
    { text: 'I cannot wait let us go',              score: 0.92 },
    { text: 'This is so fun I am happy',            score: 0.89 },
    { text: 'Can we do this again',                 score: 0.87 },
  ],
  proud: [
    { text: 'I did it and I am proud',              score: 1.00 },
    { text: 'Thank you for helping me achieve this',score: 0.95 },
    { text: 'I finished and it went well',          score: 0.92 },
    { text: 'I am happy with what I did',           score: 0.89 },
    { text: 'I managed to do it myself',            score: 0.87 },
  ],
  grateful: [
    { text: 'Thank you so much for everything',     score: 1.00 },
    { text: 'I really appreciate your help',        score: 0.97 },
    { text: 'That means a lot to me thank you',    score: 0.94 },
    { text: 'You have been very kind thank you',    score: 0.91 },
    { text: 'I am grateful for your support',      score: 0.89 },
  ],
};

// ─── Exports ─────────────────────────────────────────────────────────────────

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

/** Returns 4-5 complete sentence templates for the active emotion.
 *  These are injected at the TOP of getPredictions() results, bypassing scoring. */
export function getEmotionSentenceTemplates(
  currentEmotion: string | null,
): Array<{ text: string; score: number }> {
  if (!currentEmotion) return [];
  return EMOTION_SENTENCE_TEMPLATES[currentEmotion.toLowerCase()] ?? [];
}
