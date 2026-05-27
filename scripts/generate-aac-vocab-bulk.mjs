/**
 * Generates bulk AAC vocabulary for autocorrect, prediction, and category presets.
 * Run: node scripts/generate-aac-vocab-bulk.mjs
 *
 * Routing policy:
 * - TYPO_DICTIONARY_BULK / EXTRA_WORDS_BULK -> lib/generated/autocorrectBulk.generated.ts only
 * - TRIGRAMS_BULK / BIGRAMS_BULK / SENTENCE_TEMPLATES_BULK -> lib/generated/predictionBulk.generated.ts only
 * - CATEGORY_PRESETS_BULK -> constants/generated/categoryPresetsBulk.generated.ts only
 *
 * Keep domain phrase expansion in prediction/category presets.
 * Do not wire CATEGORY_PRESETS bulk directly into autocorrect ranking logic.
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const DATA_TS = fs.readFileSync(path.join(ROOT, "constants/data.ts"), "utf8");

const starterRe = /\{\s*label:\s*"([^"]+)",\s*category:\s*"([^"]+)"/g;
const starterByCategory = {};
for (const match of DATA_TS.matchAll(starterRe)) {
  const [, label, category] = match;
  const key = label.toLowerCase();
  if (!starterByCategory[category]) starterByCategory[category] = [];
  if (!starterByCategory[category].includes(key)) {
    starterByCategory[category].push(key);
  }
}

const PRESET_CATEGORY_MAP = {
  core: ["core", "quick_answers"],
  feelings: ["feelings"],
  food: ["food"],
  outings: ["outings", "transport"],
  road_signs: ["road_signs"],
  quick_answers: ["quick_answers", "core"],
  quick_questions: ["quick_questions", "core"],
  people: ["people", "social"],
  actions: ["actions"],
  places: ["places", "home", "nature"],
  body: ["body", "medical"],
  time: ["time"],
  describe: ["describe", "colours"],
  self_care: ["self_care", "hygiene", "medical", "clothing"],
  social: ["social", "people"],
  activities: ["activities", "sport"],
  colours: ["colours", "describe"],
  weather: ["weather"],
  technology: ["technology"],
};

const DOMAIN_WORDS = [
  ...new Set(
    Object.values(starterByCategory)
      .flat()
      .flatMap((phrase) => phrase.split(/\s+/))
      .map((w) => w.replace(/[^a-z']/g, ""))
      .filter((w) => w.length >= 2),
  ),
  "ndis",
  "aac",
  "routine",
  "schedule",
  "calendar",
  "appointment",
  "dessert",
  "icecream",
  "supportworker",
  "wellbeing",
  "checkin",
  "autocorrect",
  "prediction",
  "passcode",
  "participant",
  "coordinator",
  "provider",
  "assessment",
  "evidence",
  "budget",
  "funding",
  "review",
  "manager",
  "overwhelmed",
  "confused",
  "embarrassed",
  "frustrated",
  "uncomfortable",
  "comfortable",
  "ambulance",
  "emergency",
  "allergy",
  "allergic",
  "prescription",
  "medication",
  "wheelchair",
  "walker",
  "physio",
  "therapist",
  "breakfast",
  "afternoon",
  "evening",
  "tomorrow",
  "yesterday",
  "grandma",
  "grandpa",
  "granddad",
  "neighbour",
  "supermarket",
  "library",
  "restaurant",
  "bathroom",
  "toilet",
  "outside",
  "inside",
  "finished",
  "completed",
  "skipped",
  "repeat",
  "understand",
  "happening",
  "wrong",
];

const BLOCKLIST_KEYS = new Set([
  "a",
  "i",
  "n",
  "no",
  "go",
  "am",
  "an",
  "as",
  "at",
  "be",
  "by",
  "do",
  "he",
  "if",
  "in",
  "is",
  "it",
  "me",
  "my",
  "of",
  "on",
  "or",
  "so",
  "to",
  "up",
  "us",
  "we",
  "wh",
]);

function transposeAdjacent(word) {
  const out = [];
  for (let i = 0; i < word.length - 1; i += 1) {
    const chars = word.split("");
    [chars[i], chars[i + 1]] = [chars[i + 1], chars[i]];
    const typo = chars.join("");
    if (typo !== word) out.push(typo);
  }
  return out;
}

function dropChar(word) {
  if (word.length < 4) return [];
  const out = [];
  for (let i = 0; i < word.length; i += 1) {
    out.push(word.slice(0, i) + word.slice(i + 1));
  }
  return out;
}

function doubleChar(word) {
  const out = [];
  for (let i = 0; i < word.length; i += 1) {
    out.push(`${word.slice(0, i + 1)}${word[i]}${word.slice(i + 1)}`);
  }
  return out;
}

function keyboardNear(word) {
  const neighbors = {
    a: "s",
    b: "v",
    c: "x",
    d: "s",
    e: "w",
    f: "d",
    g: "h",
    h: "g",
    i: "o",
    k: "l",
    l: "k",
    m: "n",
    n: "m",
    o: "i",
    p: "o",
    r: "t",
    s: "a",
    t: "r",
    u: "y",
    v: "b",
    w: "e",
    y: "u",
  };
  const out = [];
  for (let i = 0; i < word.length; i += 1) {
    const ch = word[i];
    const near = neighbors[ch];
    if (!near) continue;
    out.push(word.slice(0, i) + near + word.slice(i + 1));
  }
  return out;
}

function generateTypos(words) {
  const wordSet = new Set(words);
  const dict = {};
  for (const word of words) {
    if (word.length < 3) continue;
    const variants = new Set([
      ...transposeAdjacent(word),
      ...dropChar(word),
      ...doubleChar(word),
      ...keyboardNear(word),
    ]);
    for (const typo of variants) {
      if (typo === word || typo.length < 3) continue;
      if (wordSet.has(typo)) continue;
      if (BLOCKLIST_KEYS.has(typo)) continue;
      if (!dict[typo]) dict[typo] = word;
    }
  }
  return dict;
}

const PHRASE_STARTERS = [
  "I need",
  "I want",
  "I am",
  "I feel",
  "I have",
  "I would like",
  "Can I have",
  "Can you help me with",
  "Please call my",
  "Please help me with",
  "My",
  "What is next on my",
  "When is my",
  "Where is my",
  "I need help with my",
  "I finished my",
  "I am ready for my",
  "I am not ready for my",
  "Can we go to the",
  "Can I go to the",
  "I want to go to the",
  "I need to go to the",
  "I want to eat",
  "I want to drink",
  "I need to take my",
  "I need my",
  "It is too",
  "I do not like",
  "I do not want",
  "I do not understand",
  "Good",
];

const PHRASE_OBJECTS = [
  "help",
  "water",
  "food",
  "break",
  "rest",
  "sleep",
  "quiet",
  "medicine",
  "medication",
  "tablet",
  "carer",
  "support worker",
  "family",
  "mum",
  "dad",
  "doctor",
  "nurse",
  "wheelchair",
  "walker",
  "phone",
  "bag",
  "glasses",
  "routine",
  "plan",
  "schedule",
  "appointment",
  "toilet",
  "bathroom",
  "shower",
  "bath",
  "home",
  "outside",
  "park",
  "shop",
  "school",
  "library",
  "hospital",
  "bus",
  "taxi",
  "car",
  "lunch",
  "dinner",
  "breakfast",
  "snack",
  "dessert",
  "ice cream",
  "juice",
  "milk",
  "tea",
  "coffee",
  "music",
  "tv",
  "book",
  "game",
  "walk",
  "therapy",
  "physio",
  "pain",
  "headache",
  "allergy",
  "ambulance",
  "emergency",
  "space",
  "time",
  "company",
  "hug",
  "door",
  "window",
  "light",
  "fan",
  "morning",
  "afternoon",
  "evening",
  "night",
  "today",
  "tomorrow",
  "review",
  "funding",
  "coordinator",
  "provider",
  "settings",
  "passcode",
  "privacy",
  "keyboard",
  "search",
  "prediction",
  "autocorrect",
  "symbol",
  "phrase",
  "folder",
  "template",
  "reminder",
  "calendar",
  "check in",
  "wellbeing",
  "safety",
  "community",
  "transport",
  "shopping",
  "cooking",
  "cleaning",
  "garden",
  "exercise",
  "swim",
  "draw",
  "dance",
  "sing",
  "puzzle",
  "ball",
  "sport",
  "bike",
  "sandwich",
  "pizza",
  "noodles",
  "spaghetti",
  "chocolate",
  "cake",
  "biscuits",
  "yoghurt",
  "cereal",
  "fruit",
  "bread",
  "vegetables",
  "back",
  "head",
  "stomach",
  "teeth",
  "hands",
  "clothes",
  "shoes",
  "hair",
  "teacher",
  "friend",
  "grandma",
  "grandpa",
  "pet",
  "dog",
  "cat",
  "loud",
  "hot",
  "cold",
  "bright",
  "dark",
  "sick",
  "tired",
  "hungry",
  "thirsty",
  "anxious",
  "scared",
  "worried",
  "sad",
  "happy",
  "calm",
  "upset",
  "angry",
  "confused",
  "overwhelmed",
  "embarrassed",
  "frustrated",
  "nervous",
];

const PHRASE_SUFFIXES = ["please", "now please"];

const PHRASE_TO_STARTERS = new Set([
  "I want",
  "I need",
  "Can we go to the",
  "Can I go to the",
  "I want to go to the",
  "I need to go to the",
  "I want to eat",
  "I want to drink",
]);

function expandPhraseTemplates(base) {
  const set = new Set(base);
  for (const starter of PHRASE_STARTERS) {
    for (const object of PHRASE_OBJECTS) {
      for (const suffix of PHRASE_SUFFIXES) {
        set.add(`${starter} ${object} ${suffix}`.replace(/\s+/g, " ").trim());
        if (PHRASE_TO_STARTERS.has(starter)) {
          set.add(
            `${starter} to ${object} ${suffix}`.replace(/\s+/g, " ").trim(),
          );
        }
      }
    }
  }
  return [...set]
    .sort((a, b) => a.length - b.length || a.localeCompare(b))
    .slice(0, 5000);
}

const PHRASE_TEMPLATES = expandPhraseTemplates([
  "I need help please",
  "I need water please",
  "I need food please",
  "I need a break please",
  "I need to rest please",
  "I need to sleep please",
  "I need to eat please",
  "I need to drink please",
  "I need to go home please",
  "I need to go outside please",
  "I need to use the toilet please",
  "I need my medicine please",
  "I need my medication please",
  "I need my carer please",
  "I need my support worker please",
  "I need my wheelchair please",
  "I need my walker please",
  "I need more time please",
  "I need some quiet please",
  "I need an appointment please",
  "I need a taxi please",
  "I want to go home please",
  "I want to go outside please",
  "I want to eat lunch please",
  "I want to eat dinner please",
  "I want to eat breakfast please",
  "I want some water please",
  "I want some food please",
  "I want dessert please",
  "I want ice cream please",
  "I want a snack please",
  "I want to watch tv please",
  "I want to listen to music please",
  "I want to talk to my family please",
  "I am hungry please",
  "I am thirsty please",
  "I am tired please",
  "I am in pain please",
  "I am not feeling well please",
  "I am not feeling okay please",
  "I am feeling anxious please",
  "I am feeling scared please",
  "I am feeling overwhelmed please",
  "I am feeling confused please",
  "I am ready for my appointment please",
  "I feel sick please",
  "I feel unwell please",
  "I feel dizzy please",
  "I feel nauseous please",
  "I feel worried please",
  "I feel frustrated please",
  "I feel embarrassed please",
  "I finished my routine please",
  "I finished my plan please",
  "What is next on my plan please",
  "What is next on my routine please",
  "What time is it please",
  "Can I have a break please",
  "Can you help me please",
  "Can you please repeat that",
  "Can you please wait for me",
  "Please call my carer",
  "Please call my support worker",
  "Please call my family",
  "Please call my mum",
  "Please call my dad",
  "Please call the doctor",
  "Please call the nurse",
  "Please be quiet",
  "Please stop",
  "Please wait",
  "Please come here",
  "Please help me",
  "It is too loud please",
  "It is too hot please",
  "It is too cold please",
  "It is too bright please",
  "My appointment is today please",
  "My support worker is here please",
  "My back is sore please",
  "My head hurts please",
  "My stomach hurts please",
  "I have a headache please",
  "I have pain in my back please",
  "I have pain in my head please",
  "I have pain in my stomach please",
  "I have an allergy please",
  "I need an ambulance please",
  "This is an emergency please",
  "Good morning everyone",
  "Good afternoon everyone",
  "Good evening everyone",
  "Good night everyone",
  "Thank you very much",
  "Thank you so much",
  "Yes please thank you",
  "No thank you",
  "I do not understand please",
  "I do not like that please",
  "I do not want that please",
  "Can we go home please",
  "Can we go outside please",
  "Can we stop please",
  "Can we eat please",
  "I would like some water please",
  "I would like some food please",
  "I would like a snack please",
  "I would like to rest please",
  "I would like to sleep please",
  "I would like to go home please",
  "I need help with my routine please",
  "I need help getting dressed please",
  "I need to have a shower please",
  "I need to have a bath please",
  "I need to brush my teeth please",
  "I need to wash my hands please",
  "I want to use my phone please",
  "I need to catch the bus please",
  "I need a taxi please",
  "Can we take the car please",
  "I have a plan review soon please",
  "My NDIS plan review is soon please",
  "I am all done thank you",
  "I am ready now please",
  "I am not ready please",
  "I am finished thank you",
  "I am happy today please",
  "I am sad today please",
  "I am worried about this please",
  "I am nervous about this please",
  "I am calm now please",
  "I am upset please help me",
  "I miss my family please",
  "I love you",
  "See you later",
  "Nice to meet you",
  "Excuse me please",
  "Sorry please help me",
  "Where is my bag please",
  "Where is my phone please",
  "Where is the toilet please",
  "Where is the bathroom please",
  "When is my appointment please",
  "When can I eat please",
  "When can I rest please",
  "Who is coming today please",
  "Why is it so loud please",
  "How long do I wait please",
  "What happened please",
  "What is wrong please",
  "What is happening please",
  "Can I go to the park please",
  "Can I go to the shop please",
  "Can I go to school please",
  "Can I go to the library please",
  "Can I have this please",
  "Can I have more please",
  "Can I have juice please",
  "Can I have milk please",
  "Can I have tea please",
  "Can I have coffee please",
  "Can I have bread please",
  "Can I have fruit please",
  "Can I have a sandwich please",
  "Can I have pizza please",
  "Can I have noodles please",
  "Can I have spaghetti please",
  "Can I have chocolate please",
  "Can I have cake please",
  "Can I have biscuits please",
  "Can I have yoghurt please",
  "Can I have cereal please",
  "I want to play outside please",
  "I want to play a game please",
  "I want to draw please",
  "I want to dance please",
  "I want to sing please",
  "I want to swim please",
  "I want to read a book please",
  "I want to watch a movie please",
  "I want to go for a walk please",
  "I want to visit family please",
  "I want to visit friends please",
  "I want to go shopping please",
  "I want to go to the cafe please",
  "I want to go to the restaurant please",
  "I want to go to the doctor please",
  "I need to see the doctor please",
  "I need to see the nurse please",
  "I need to go to the hospital please",
  "I need to take my tablet please",
  "I have taken my medicine please",
  "I have taken my medication please",
  "I need physio today please",
  "I need therapy today please",
  "I need my glasses please",
  "I need my hearing aid please",
  "I need a bandage please",
  "I cannot breathe properly please",
  "I am having trouble breathing please",
  "I am allergic to that please",
  "Call an ambulance please",
  "Call my support worker please",
  "My routine is finished please",
  "My plan is finished please",
  "Start my routine please",
  "Start my plan please",
  "Skip this step please",
  "Reset my routine please",
  "I need a drink of water please",
  "I need something to eat please",
  "I need the bathroom now please",
  "I need the toilet now please",
  "Turn the tv on please",
  "Turn the tv off please",
  "Turn the light off please",
  "Turn the light on please",
  "Open the door please",
  "Close the door please",
  "Sit down please",
  "Stand up please",
  "Come with me please",
  "Go away please",
  "Leave me alone please",
  "I need space please",
  "I need a hug please",
  "I need company please",
  "I need my mum please",
  "I need my dad please",
  "I need my teacher please",
  "I need my friend please",
  "I need quiet time please",
  "It hurts here please",
  "It is sore here please",
  "It is hurting please",
  "Help me now please",
  "Help me with this please",
  "Wait for me please",
  "Slow down please",
  "Speak slowly please",
  "Show me please",
  "Tell me please",
  "I am okay now thank you",
  "I am not okay please help",
  "I am fine thank you",
  "I am not fine please help",
  "I am done eating thank you",
  "I am done drinking thank you",
  "I am done showering thank you",
  "I am done with therapy thank you",
  "I am done with school thank you",
  "I am done with work thank you",
  "I am done with shopping thank you",
  "I am done with the appointment thank you",
  "What is for breakfast please",
  "What is for lunch please",
  "What is for dinner please",
  "What is for snack please",
  "What is on my schedule please",
  "What is on my routine please",
  "What is on my plan please",
  "When is lunch please",
  "When is dinner please",
  "When is breakfast please",
  "When is my routine please",
  "When is my appointment please",
  "When is my support worker coming please",
  "Where are we going please",
  "Where is my support worker please",
  "Where is my carer please",
  "Who can help me please",
  "Who is my support worker today please",
  "Why do I feel sick please",
  "Why am I tired please",
  "Why is it so hot please",
  "Why is it so cold please",
  "How do I feel today please",
  "How are you going today",
  "Good to see you today",
  "Have a good day please",
  "Have a great day please",
  "I need support please",
  "I need my NDIS plan please",
  "I need plan review help please",
  "My funding is low please",
  "I need evidence for my plan please",
  "I need to talk to my coordinator please",
  "I need to talk to my provider please",
  "I need consent form help please",
  "I need privacy help please",
  "I need passcode help please",
  "I need settings help please",
  "I need keyboard help please",
  "I need search help please",
  "I need prediction help please",
  "I need autocorrect help please",
  "I need a symbol please",
  "I need a phrase please",
  "I need a folder please",
  "I need a template please",
  "I need a reminder please",
  "I need a calendar please",
  "I need a schedule please",
  "I need a routine please",
  "I need a check in please",
  "I need wellbeing help please",
  "I need safety help please",
  "I need community help please",
  "I need transport help please",
  "I need shopping help please",
  "I need cooking help please",
  "I need cleaning help please",
  "I need garden help please",
  "I need exercise help please",
  "I need swim help please",
  "I need music help please",
  "I need movie help please",
  "I need puzzle help please",
  "I need ball help please",
  "I need sport help please",
  "I need bike help please",
  "I need walk help please",
  "I need run help please",
  "I need jump help please",
  "I need dance help please",
  "I need sing help please",
  "I need draw help please",
  "I need read help please",
  "I need write help please",
  "I need listen help please",
  "I need look help please",
  "I need play help please",
  "I need sit help please",
  "I need stand help please",
  "I need open help please",
  "I need close help please",
  "I need turn on help please",
  "I need turn off help please",
  "I need push help please",
  "I need pull help please",
  "I need give help please",
  "I need take help please",
  "I need put help please",
  "I need catch help please",
  "I need throw help please",
  "I need cut help please",
  "I need cook help please",
  "I need clean help please",
  "I need wake up help please",
  "I need sleep help please",
  "I need bath help please",
  "I need shower help please",
  "I need brush teeth help please",
  "I need wash hands help please",
  "I need toilet help please",
  "I need clothes help please",
  "I need shoes help please",
  "I need hair help please",
  "I need glasses help please",
  "I need wheelchair help please",
  "I need walker help please",
  "I need medicine help please",
  "I need medication help please",
  "I need tablet help please",
  "I need doctor help please",
  "I need nurse help please",
  "I need hospital help please",
  "I need ambulance help please",
  "I need emergency help please",
  "I need allergy help please",
  "I need pain help please",
  "I need headache help please",
  "I need stomach ache help please",
  "I need temperature help please",
  "I need breathing help please",
  "I need oxygen help please",
  "I need inhaler help please",
  "I need injection help please",
  "I need bandage help please",
  "I need therapy help please",
  "I need physio help please",
  "I need appointment help please",
  "I need routine help please",
  "I need plan help please",
  "I need schedule help please",
  "I need calendar help please",
  "I need reminder help please",
  "I need notification help please",
  "I need privacy help please",
  "I need passcode help please",
  "I need settings help please",
]);

function tokenize(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z\s']/g, "")
    .split(/\s+/)
    .filter(Boolean);
}

function buildTrigrams(phrases) {
  const trigrams = {};
  for (const phrase of phrases) {
    const words = tokenize(phrase);
    for (let i = 0; i < words.length - 1; i += 1) {
      const key = `${words[i]} ${words[i + 1]}`;
      if (!trigrams[key]) trigrams[key] = {};
      if (i + 2 < words.length) {
        const next = words[i + 2];
        trigrams[key][next] = (trigrams[key][next] ?? 0) + 1;
      }
    }
  }
  const out = {};
  for (const [key, counts] of Object.entries(trigrams)) {
    out[key] = Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 12)
      .map(([word, count]) => [word, Math.min(3, 1.1 + count * 0.25)]);
  }
  return out;
}

function buildBigrams(phrases) {
  const bigrams = {};
  for (const phrase of phrases) {
    const words = tokenize(phrase);
    for (let i = 0; i < words.length - 1; i += 1) {
      const prev = words[i];
      const next = words[i + 1];
      if (!bigrams[prev]) bigrams[prev] = {};
      bigrams[prev][next] = (bigrams[prev][next] ?? 0) + 1;
    }
  }
  const out = {};
  for (const [prev, counts] of Object.entries(bigrams)) {
    out[prev] = Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 16)
      .map(([word, count]) => [word, Math.min(3, 1 + count * 0.22)]);
  }
  return out;
}

function buildSentenceTemplates(phrases) {
  return phrases.map((text) => {
    const keywords = [...new Set(tokenize(text))].slice(0, 8);
    const score = Math.min(1, 0.72 + keywords.length * 0.03);
    return { text, keywords, score: Number(score.toFixed(2)) };
  });
}

function toCompactTemplate(text, keywords, score, idx) {
  const lower = text.toLowerCase().trim();
  const iNeed = /^i need (.+) please$/i.exec(text);
  if (iNeed) {
    return {
      id: `tpl_${idx}`,
      pattern: ["I", "need", "{object}", "please"],
      slots: { object: [iNeed[1].trim()] },
      keywords,
      score,
    };
  }
  const iWant = /^i want (.+)$/i.exec(text);
  if (iWant) {
    return {
      id: `tpl_${idx}`,
      pattern: ["I", "want", "{object}"],
      slots: { object: [iWant[1].trim()] },
      keywords,
      score,
    };
  }
  return {
    id: `tpl_${idx}`,
    pattern: [text],
    slots: {},
    keywords: [...new Set([...(keywords ?? []), ...tokenize(lower)])].slice(0, 8),
    score,
  };
}

function buildCompactTemplates(templates) {
  return templates.map((tpl, idx) =>
    toCompactTemplate(tpl.text, tpl.keywords, tpl.score, idx),
  );
}

function simpleChecksum(input) {
  let hash = 0;
  for (let i = 0; i < input.length; i += 1) {
    hash = (hash * 31 + input.charCodeAt(i)) >>> 0;
  }
  return hash.toString(16).padStart(8, "0");
}

function buildCategoryPresetsBulk() {
  const out = {};
  for (const [presetKey, sourceCategories] of Object.entries(
    PRESET_CATEGORY_MAP,
  )) {
    const phrases = new Set();
    for (const cat of sourceCategories) {
      for (const label of starterByCategory[cat] ?? []) {
        phrases.add(label);
      }
    }
    out[presetKey] = [...phrases];
  }
  return out;
}

function serializeRecordOfTuples(name, record) {
  const lines = Object.entries(record).map(([key, tuples]) => {
    const entries = tuples
      .map(([word, score]) => `    ["${word}", ${Number(score.toFixed(2))}],`)
      .join("\n");
    return `  "${key}": [\n${entries}\n  ],`;
  });
  return `export const ${name}: Record<string, Array<[string, number]>> = {\n${lines.join("\n")}\n};\n`;
}

function serializeTypoDict(name, dict) {
  const lines = Object.entries(dict).map(
    ([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)},`,
  );
  return `export const ${name}: Record<string, string> = {\n${lines.join("\n")}\n};\n`;
}

function serializeStringArray(name, arr) {
  const lines = arr.map((w) => `  ${JSON.stringify(w)},`);
  return `export const ${name} = [\n${lines.join("\n")}\n];\n`;
}

function serializeTemplates(name, templates) {
  const lines = templates.map(
    (t) =>
      `  { text: ${JSON.stringify(t.text)}, keywords: ${JSON.stringify(t.keywords)}, score: ${t.score} },`,
  );
  return `export const ${name} = [\n${lines.join("\n")}\n];\n`;
}

function serializeCategoryPresets(name, presets) {
  const lines = Object.entries(presets).map(([key, phrases]) => {
    const phraseLines = phrases
      .map((p) => `    ${JSON.stringify(p)},`)
      .join("\n");
    return `  ${JSON.stringify(key)}: [\n${phraseLines}\n  ],`;
  });
  return `export const ${name}: Record<string, string[]> = {\n${lines.join("\n")}\n};\n`;
}

const typoBulk = generateTypos(DOMAIN_WORDS);
const trigramBulk = buildTrigrams(PHRASE_TEMPLATES);
const bigramBulk = buildBigrams(PHRASE_TEMPLATES);
const templateBulk = buildSentenceTemplates(PHRASE_TEMPLATES);
const compactTemplateBulk = buildCompactTemplates(templateBulk);
const categoryBulk = buildCategoryPresetsBulk();
const extraWordsBulk = [...new Set(DOMAIN_WORDS)].sort();

const genDir = path.join(ROOT, "lib/generated");
const catGenDir = path.join(ROOT, "constants/generated");
fs.mkdirSync(genDir, { recursive: true });
fs.mkdirSync(catGenDir, { recursive: true });

fs.writeFileSync(
  path.join(genDir, "autocorrectBulk.generated.ts"),
  `// Auto-generated by scripts/generate-aac-vocab-bulk.mjs — do not edit by hand.\n\n${serializeTypoDict("TYPO_DICTIONARY_BULK", typoBulk)}\n\n${serializeStringArray("EXTRA_WORDS_BULK", extraWordsBulk)}\n`,
);

fs.writeFileSync(
  path.join(genDir, "predictionBulk.generated.ts"),
  `// Auto-generated by scripts/generate-aac-vocab-bulk.mjs — do not edit by hand.\n\n${serializeRecordOfTuples("TRIGRAMS_BULK", trigramBulk)}\n\n${serializeRecordOfTuples("BIGRAMS_BULK", bigramBulk)}\n\n${serializeTemplates("SENTENCE_TEMPLATES_BULK", templateBulk)}\n`,
);

fs.writeFileSync(
  path.join(catGenDir, "categoryPresetsBulk.generated.ts"),
  `// Auto-generated by scripts/generate-aac-vocab-bulk.mjs — do not edit by hand.\n\n${serializeCategoryPresets("CATEGORY_PRESETS_BULK", categoryBulk)}\n`,
);

const assetsVocabDir = path.join(ROOT, "assets", "vocab");
fs.mkdirSync(assetsVocabDir, { recursive: true });
const packVersion = 1;
const packPath = `vocab/packs/v${packVersion}.json`;
const packPayload = {
  version: packVersion,
  updatedAt: new Date().toISOString(),
  checksum: "",
  trigrams: trigramBulk,
  bigrams: bigramBulk,
  templates: compactTemplateBulk,
  typoSeeds: typoBulk,
  domainWords: extraWordsBulk,
};
const packString = JSON.stringify(packPayload);
packPayload.checksum = simpleChecksum(packString);
fs.writeFileSync(
  path.join(assetsVocabDir, `pack.v${packVersion}.json`),
  JSON.stringify(packPayload, null, 2),
);
fs.writeFileSync(
  path.join(assetsVocabDir, "manifest.json"),
  JSON.stringify(
    {
      version: packVersion,
      checksum: packPayload.checksum,
      updatedAt: packPayload.updatedAt,
      path: packPath,
    },
    null,
    2,
  ),
);

console.log("Generated bulk vocab:");
console.log(`  typos: ${Object.keys(typoBulk).length}`);
console.log(`  extra words: ${extraWordsBulk.length}`);
console.log(`  trigrams: ${Object.keys(trigramBulk).length}`);
console.log(`  bigram keys: ${Object.keys(bigramBulk).length}`);
console.log(`  sentence templates: ${templateBulk.length}`);
console.log(`  compact templates: ${compactTemplateBulk.length}`);
console.log(
  `  category preset phrases: ${Object.values(categoryBulk).reduce((n, v) => n + v.length, 0)}`,
);
console.log(`  vocab pack: assets/vocab/pack.v${packVersion}.json`);
