/**
 * lib/intentClassifier.ts
 *
 * Uses the `compromise` NLP library to detect the communicative intent of
 * the words currently in the speech bar, then routes to the correct sentence
 * template category in the prediction engine.
 *
 * Why this fixes "Afternoon + you" → wrong suggestions:
 *   Old approach: only looked at the last word ("you") → bigram → social phrases
 *   New approach: POS-tags the full phrase → Noun+Pronoun → "greeting" intent
 *                 → greeting templates score 3× higher → correct suggestions surface
 */

// @ts-ignore — compromise has no bundled types for React Native import
import nlp from 'compromise';

// ─── Intent types ────────────────────────────────────────────────────────────

export type CommunicativeIntent =
  | 'greeting'          // "Afternoon you", "Morning", "Hello"
  | 'need_request'      // "I need", "need help", "need water"
  | 'want_request'      // "I want", "want to", "would like"
  | 'feeling_negative'  // "feel sick", "am tired", "in pain"
  | 'feeling_positive'  // "feel happy", "I am good"
  | 'feeling_neutral'   // "feel okay", "am fine"
  | 'contact_request'   // "call my", "phone", "talk to"
  | 'environment'       // "too loud", "too hot", "too cold"
  | 'social_positive'   // "thank you", "yes please", "good"
  | 'social_negative'   // "no thank", "stop", "don't want"
  | 'location_move'     // "go to", "go home", "outside"
  | 'food_drink'        // "eat", "drink", "hungry", "thirsty"
  | 'body_pain'         // "hurts", "sore", "my head", "my back"
  | 'time'              // "now", "later", "today", "wait"
  | 'question'          // "what", "when", "where", "how"
  | 'unknown';

// ─── POS pattern → intent map ─────────────────────────────────────────────────
// Each rule is checked in order; first match wins.
// Pattern keys correspond to what compromise tags as simplified POS patterns.

interface IntentRule {
  test: (doc: any, words: string[]) => boolean;
  intent: CommunicativeIntent;
}

// Words that always signal a specific intent regardless of POS
const GREETING_WORDS = new Set([
  'morning','afternoon','evening','hello','hi','hey','howdy','gday','greetings','bye','goodbye','seeya','goodnight',
]);
const PAIN_WORDS = new Set([
  'pain','hurts','hurt','sore','ache','aching','throbbing','burning','stinging','cramping','tender',
]);
const FEELING_NEG = new Set([
  'sick','tired','unwell','dizzy','nauseous','anxious','scared','worried','upset','angry','sad','awful','terrible','horrible',
]);
const FEELING_POS = new Set([
  'happy','great','wonderful','good','fantastic','excited','calm','relaxed','joyful','cheerful','pleased',
]);
const FOOD_WORDS = new Set([
  'eat','food','hungry','lunch','dinner','breakfast','snack','meal','drink','water','thirsty','juice','milk','coffee','tea',
]);
const LOCATION_WORDS = new Set([
  'go','home','outside','toilet','bathroom','hospital','school','park','shops','work',
]);
const CONTACT_WORDS = new Set([
  'call','phone','text','contact','talk','speak','ring','message',
]);
const ENVIRONMENT_WORDS = new Set([
  'loud','noisy','hot','cold','bright','dark','quiet','warm','freezing','boiling',
]);

const INTENT_RULES: IntentRule[] = [
  // Greeting — any greeting word in the phrase
  {
    test: (_doc, words) => words.some(w => GREETING_WORDS.has(w)),
    intent: 'greeting',
  },
  // Pain — body pain words
  {
    test: (_doc, words) => words.some(w => PAIN_WORDS.has(w)),
    intent: 'body_pain',
  },
  // Environment complaint — "too loud", "too hot" etc
  {
    test: (_doc, words) => {
      const hasToo = words.includes('too') || words.includes('very') || words.includes('really');
      const hasEnv = words.some(w => ENVIRONMENT_WORDS.has(w));
      return hasToo && hasEnv;
    },
    intent: 'environment',
  },
  // Environment without "too" — just the env word alone
  {
    test: (_doc, words) => words.some(w => ENVIRONMENT_WORDS.has(w)),
    intent: 'environment',
  },
  // Need request — "need" anywhere or pronoun + verb pattern starting with need
  {
    test: (_doc, words) => words.includes('need'),
    intent: 'need_request',
  },
  // Want request — "want", "would", "like"
  {
    test: (_doc, words) => words.includes('want') || words.includes('would') || (words.includes('like') && words.includes('i')),
    intent: 'want_request',
  },
  // Food / drink
  {
    test: (_doc, words) => words.some(w => FOOD_WORDS.has(w)),
    intent: 'food_drink',
  },
  // Contact request
  {
    test: (_doc, words) => words.some(w => CONTACT_WORDS.has(w)),
    intent: 'contact_request',
  },
  // Negative feeling
  {
    test: (_doc, words) => words.some(w => FEELING_NEG.has(w)),
    intent: 'feeling_negative',
  },
  // Positive feeling
  {
    test: (_doc, words) => words.some(w => FEELING_POS.has(w)),
    intent: 'feeling_positive',
  },
  // Feel neutral
  {
    test: (_doc, words) => words.includes('okay') || words.includes('fine') || words.includes('alright'),
    intent: 'feeling_neutral',
  },
  // Location / movement
  {
    test: (_doc, words) => words.some(w => LOCATION_WORDS.has(w)),
    intent: 'location_move',
  },
  // Social positive — thank, yes, please without other context
  {
    test: (_doc, words) => words.includes('thank') || words.includes('yes'),
    intent: 'social_positive',
  },
  // Social negative — no, stop, don't
  {
    test: (_doc, words) => words.includes('no') || words.includes('stop') || words.includes('dont'),
    intent: 'social_negative',
  },
  // Time words
  {
    test: (_doc, words) => words.some(w => ['now','later','today','wait','soon','morning','night'].includes(w)),
    intent: 'time',
  },
  // Question words
  {
    test: (_doc, words) => words.some(w => ['what','when','where','who','how','why'].includes(w)),
    intent: 'question',
  },
  // POS fallback: Noun + Pronoun pattern without any other signal = likely greeting
  {
    test: (doc, words) => {
      const nouns = doc.nouns().out('array') as string[];
      const pronouns = doc.pronouns?.()?.out('array') as string[] ?? [];
      return nouns.length > 0 && pronouns.length > 0 && words.length <= 3;
    },
    intent: 'greeting',
  },
];

// ─── Main classifier ────────────────────────────────────────────────────────

export interface IntentResult {
  intent: CommunicativeIntent;
  confidence: number;  // 0..1
  posPattern: string;  // e.g. "Noun Pronoun" — for debugging
}

export function classifyIntent(words: string[]): IntentResult {
  if (words.length === 0) {
    return { intent: 'unknown', confidence: 0, posPattern: '' };
  }

  const joined = words.join(' ');
  const lower = words.map(w => w.toLowerCase().replace(/[^a-z]/g, ''));

  let doc: any;
  try {
    doc = nlp(joined);
  } catch {
    // If compromise fails for any reason, fall back to word-list rules only
    doc = { nouns: () => ({ out: () => [] }), pronouns: () => ({ out: () => [] }) };
  }

  // Build POS pattern string for debugging
  let posPattern = '';
  try {
    const terms = doc.terms().out('tags') as Array<{ text: string; tags: string[] }>;
    posPattern = terms.map(t => {
      if (t.tags.includes('ProperNoun')) return 'ProperNoun';
      if (t.tags.includes('Noun')) return 'Noun';
      if (t.tags.includes('Pronoun')) return 'Pronoun';
      if (t.tags.includes('Verb')) return 'Verb';
      if (t.tags.includes('Adjective')) return 'Adjective';
      if (t.tags.includes('Adverb')) return 'Adverb';
      return 'Other';
    }).join(' ');
  } catch {
    posPattern = lower.join(' ');
  }

  // Run rules in priority order
  for (const rule of INTENT_RULES) {
    try {
      if (rule.test(doc, lower)) {
        // Confidence is higher when words.length is small (less ambiguous)
        // and when we have a direct keyword match vs a POS fallback
        const confidence = Math.max(0.5, 1 - (words.length - 1) * 0.05);
        return { intent: rule.intent, confidence, posPattern };
      }
    } catch {
      continue;
    }
  }

  return { intent: 'unknown', confidence: 0.3, posPattern };
}

// ─── Intent → template category boost map ───────────────────────────────────
// Defines which sentence template keywords get a score multiplier for each intent.
// This is applied IN ADDITION to the normal overlap scoring in prediction.ts.

export const INTENT_BOOSTS: Record<CommunicativeIntent, string[]> = {
  greeting: [
    'afternoon','morning','evening','hello','hi','good afternoon','good morning',
    'good evening','how are you','how are you going','to you','everyone',
  ],
  need_request: [
    'need','help','water','food','rest','medicine','support','break','toilet','bathroom',
  ],
  want_request: [
    'want','would like','like to','some','go','eat','drink','watch','listen',
  ],
  feeling_negative: [
    'sick','tired','pain','anxious','sad','unwell','dizzy','nauseous','hurts','sore',
  ],
  feeling_positive: [
    'happy','good','great','wonderful','calm','relaxed','feel good',
  ],
  feeling_neutral: [
    'okay','fine','alright','not bad',
  ],
  contact_request: [
    'call','carer','family','support worker','mum','dad','doctor','nurse','phone',
  ],
  environment: [
    'loud','hot','cold','bright','quiet','turn down','open window','fan',
  ],
  social_positive: [
    'thank you','yes please','thank you so much','good','okay','sure',
  ],
  social_negative: [
    'no thank you','stop','do not','dont want','please stop','leave me alone',
  ],
  location_move: [
    'go home','go to','outside','toilet','bathroom','home','park','shops',
  ],
  food_drink: [
    'eat','drink','water','food','hungry','thirsty','snack','lunch','dinner','breakfast',
  ],
  body_pain: [
    'pain','hurts','sore','my back','my head','my stomach','my leg','my chest',
  ],
  time: [
    'now','later','today','wait','soon','time','ready','done',
  ],
  question: [
    'what','when','where','who','how','why',
  ],
  unknown: [],
};
