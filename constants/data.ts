// Default starter content seeded for new users
import type { Ionicons } from "@expo/vector-icons";
import { CATEGORY_PRESETS_BULK } from "./generated/categoryPresetsBulk.generated";
import { mergeCategoryPresets } from "@/lib/vocabMerge";

type IoniconName = keyof typeof Ionicons.glyphMap;

export interface CategoryDef {
  key: string;
  label: string;
  color: string;
  icon: IoniconName;
  /** Mulberry lookup word for the home-board folder tile (verified in CATEGORY_PRESETS). */
  folderSymbol: string;
}

// ─── DEFAULT_CATEGORIES ────────────────────────────────────────────────
// Canonical category set used everywhere in the app:
//   • Home board renders one folder tile per entry.
//   • cell-edit picker shows them as the category palette.
//   • SymbolTile reads the colour + icon for fallback rendering.
//
// The set includes high-frequency communication folders plus practical
// daily-life folders requested for quick access.
//
// Legacy keys that older users may have on their cells (clothing, hygiene,
// transport, nature, home, school, medical, social) are normalised via
// `LEGACY_CATEGORY_MAP` below, so existing data keeps working without a
// destructive migration.
export const DEFAULT_CATEGORIES: CategoryDef[] = [
  {
    key: "core",
    label: "Core",
    color: "#007AFF",
    icon: "chatbubbles",
    folderSymbol: "help",
  },
  {
    key: "feelings",
    label: "Feelings",
    color: "#BF5AF2",
    icon: "heart",
    folderSymbol: "happy",
  },
  {
    key: "food",
    label: "Food",
    color: "#FF9F0A",
    icon: "restaurant",
    folderSymbol: "fruit",
  },
  {
    key: "outings",
    label: "Outings",
    color: "#32D74B",
    icon: "walk",
    folderSymbol: "park",
  },
  {
    key: "road_signs",
    label: "Road Signs",
    color: "#FF453A",
    icon: "warning",
    folderSymbol: "stop",
  },
  {
    key: "quick_answers",
    label: "Quick Answers",
    color: "#64D2FF",
    icon: "checkmark-done",
    folderSymbol: "yes",
  },
  {
    key: "quick_questions",
    label: "Quick Questions",
    color: "#FFD60A",
    icon: "help-circle",
    folderSymbol: "what",
  },
  {
    key: "people",
    label: "People",
    color: "#5E5CE6",
    icon: "people",
    folderSymbol: "family",
  },
  {
    key: "actions",
    label: "Actions",
    color: "#FF375F",
    icon: "flash",
    folderSymbol: "play",
  },
  {
    key: "places",
    label: "Places",
    color: "#30D158",
    icon: "location",
    folderSymbol: "home",
  },
  {
    key: "body",
    label: "Body",
    color: "#FF6B35",
    icon: "body",
    folderSymbol: "head",
  },
  {
    key: "time",
    label: "Time",
    color: "#34C759",
    icon: "time",
    folderSymbol: "morning",
  },
  {
    key: "describe",
    label: "Describe",
    color: "#AF52DE",
    icon: "color-palette",
    folderSymbol: "big",
  },
  {
    key: "self_care",
    label: "Self-Care",
    color: "#5AC8FA",
    icon: "water",
    folderSymbol: "bath",
  },
  {
    key: "social",
    label: "Social",
    color: "#FF6B6B",
    icon: "chatbubble-ellipses",
    folderSymbol: "hello",
  },
  {
    key: "activities",
    label: "Activities",
    color: "#4ECDC4",
    icon: "bicycle",
    folderSymbol: "swim",
  },
  {
    key: "colours",
    label: "Colours",
    color: "#FF9FF3",
    icon: "color-palette",
    folderSymbol: "red",
  },
  {
    key: "weather",
    label: "Weather",
    color: "#54A0FF",
    icon: "partly-sunny",
    folderSymbol: "sunny",
  },
  {
    key: "technology",
    label: "Technology",
    color: "#5F27CD",
    icon: "phone-portrait",
    folderSymbol: "phone",
  },
];

// Legacy -> current key normaliser. Used by `normaliseCategory` in
// `lib/categories.ts` so any old cell.category value still resolves to a
// valid bucket. Order matters for compactness only.
export const LEGACY_CATEGORY_MAP: Record<string, string> = {
  // merged into Self-Care
  hygiene: "self_care",
  clothing: "self_care",
  medical: "self_care",
  // merged into People (was 'social')
  social: "people",
  // merged into Places
  transport: "places",
  home: "places",
  nature: "places",
  school: "places",
};

// ─── CATEGORY_PRESETS ──────────────────────────────────────────────────
// Hand-curated, high-value AAC vocabulary for each of the 10 home folders.
// These words seed each sub-board the first time a new user opens the app
// (or when an existing flat board is migrated to folder layout).
//
// Curation rules:
//   • Every word must be a real Mulberry pictogram lookup hit (verified).
//   • Aim for 12-16 words per folder so a sub-board fills exactly 3-4
//     rows of the 4-col grid — no scroll required.
//   • Order = frequency of real-world AAC use, most common first.
//   • No duplicates across folders (one canonical home).
const CATEGORY_PRESETS_BASE: Record<string, string[]> = {
  core: [
    "yes",
    "no",
    "help",
    "stop",
    "more",
    "want",
    "please",
    "thank you",
    "wait",
    "all done",
    "go",
    "i want",
    "i need",
    "don't want",
    "not now",
  ],
  feelings: [
    "happy",
    "sad",
    "angry",
    "scared",
    "tired",
    "excited",
    "love",
    "calm",
    "frustrated",
    "proud",
    "sick",
    "hurt",
    "worried",
    "nervous",
    "confused",
    "overwhelmed",
  ],
  food: [
    "water",
    "juice",
    "milk",
    "bread",
    "fruit",
    "apple",
    "banana",
    "snack",
    "hungry",
    "thirsty",
    "eat",
    "drink",
    "yummy",
    "breakfast",
    "lunch",
    "dinner",
    "ice cream",
  ],
  outings: [
    "go outside",
    "go for a walk",
    "park",
    "shopping",
    "visit family",
    "visit friends",
    "go to cafe",
    "go to school",
    "go to doctor",
    "go home",
    "bus",
    "car",
    "taxi",
    "restaurant",
  ],
  road_signs: [
    "stop",
    "go",
    "wait",
    "cross",
    "traffic light",
    "pedestrian crossing",
    "school zone",
    "speed limit",
    "left",
    "right",
    "turn around",
    "danger",
  ],
  quick_answers: [
    "yes",
    "no",
    "maybe",
    "okay",
    "not now",
    "later",
    "all done",
    "i need help",
    "i like it",
    "i do not like it",
    "thank you",
    "please",
  ],
  quick_questions: [
    "what",
    "where",
    "when",
    "who",
    "why",
    "how",
    "what happened",
    "can you help me",
    "can i have this",
    "can i go",
    "what is next",
    "which one",
    "what time is it",
    "can i have a break",
  ],
  people: [
    "me",
    "you",
    "we",
    "they",
    "mum",
    "dad",
    "family",
    "friends",
    "teacher",
    "doctor",
    "he",
    "she",
    "carer",
    "support worker",
    "brother",
    "sister",
  ],
  actions: [
    "go",
    "come",
    "sit",
    "stand",
    "play",
    "look",
    "listen",
    "read",
    "write",
    "sleep",
    "walk",
    "run",
    "jump",
    "work",
    "open",
    "close",
    "eat",
    "drink",
    "help",
  ],
  places: [
    "home",
    "school",
    "shop",
    "park",
    "hospital",
    "toilet",
    "outside",
    "inside",
    "car",
    "bus",
    "kitchen",
    "bedroom",
    "library",
    "restaurant",
    "bathroom",
  ],
  body: [
    "head",
    "hands",
    "foot",
    "tummy",
    "back",
    "leg",
    "arm",
    "eye",
    "ear",
    "mouth",
    "nose",
    "hurt",
    "pain",
    "stomach",
    "teeth",
    "chest",
  ],
  time: [
    "now",
    "later",
    "today",
    "tomorrow",
    "yesterday",
    "morning",
    "night",
    "soon",
    "finish",
    "start",
    "wait",
    "again",
    "afternoon",
    "evening",
    "appointment",
  ],
  describe: [
    "big",
    "small",
    "hot",
    "cold",
    "good",
    "bad",
    "fast",
    "slow",
    "new",
    "old",
    "clean",
    "dirty",
    "loud",
    "quiet",
    "same",
    "different",
  ],
  self_care: [
    "bath",
    "shower",
    "brush teeth",
    "wash hands",
    "toilet",
    "sleep",
    "clothes",
    "shoes",
    "hair",
    "medicine",
    "doctor",
    "sick",
    "glasses",
    "wheelchair",
    "medication",
    "appointment",
    "therapy",
  ],
  social: [
    "hello",
    "goodbye",
    "please",
    "thank you",
    "sorry",
    "welcome",
    "good morning",
    "good night",
    "excuse me",
    "i love you",
    "see you later",
    "nice to meet you",
    "good afternoon",
    "friend",
  ],
  activities: [
    "swim",
    "draw",
    "dance",
    "sing",
    "game",
    "sport",
    "book",
    "music",
    "garden",
    "cook",
    "exercise",
    "ball",
    "movie",
    "puzzle",
    "watch",
    "bicycle",
  ],
  colours: [
    "red",
    "blue",
    "green",
    "yellow",
    "orange",
    "purple",
    "pink",
    "black",
    "white",
    "brown",
  ],
  weather: [
    "sunny",
    "raining",
    "windy",
    "cloudy",
    "snow",
    "hot",
    "cold",
    "umbrella",
  ],
  technology: [
    "phone",
    "tablet",
    "computer",
    "tv",
    "music",
    "movie",
    "internet",
    "call",
  ],
};

export const CATEGORY_PRESETS = mergeCategoryPresets(
  CATEGORY_PRESETS_BASE,
  CATEGORY_PRESETS_BULK,
);

// ─── Quick Phrases — common sentences spoken via the speech bar ──────────
export const QUICK_PHRASES: string[] = [
  "Yes",
  "No",
  "Help me",
  "I need a break",
  "I want",
  "Thank you",
  "Stop",
  "More please",
  "I don't like that",
  "I feel sick",
  "Toilet please",
  "I'm hungry",
  "I'm thirsty",
  "I'm tired",
  "I'm in pain",
  "Can you repeat?",
  "I don't understand",
  "Wait",
  "Go away",
  "Come here",
  "I love you",
  "Good morning",
  "Good night",
  "Excuse me",
];

// ─── StarterWord — individual AAC symbol preset ─────────────────────────
export interface StarterWord {
  label: string;
  category: string;
  icon: IoniconName;
}

// ─── STARTER AAC WORDS ──────────────────────────────────────────────────
// Comprehensive preset library of 200+ essential AAC symbols.
// Each maps to a Mulberry pictogram via label → keyword lookup.
// Organised by category for the cell-edit "Suggested" tab.

export const STARTER_AAC_WORDS: StarterWord[] = [
  // ── Core Communication ─────────────────────────────────
  { label: "yes", category: "core", icon: "checkmark-circle" },
  { label: "no", category: "core", icon: "close-circle" },
  { label: "help", category: "core", icon: "hand-left" },
  { label: "stop", category: "core", icon: "hand-right" },
  { label: "more", category: "core", icon: "add-circle" },
  { label: "all done", category: "core", icon: "checkmark-done" },
  { label: "want", category: "core", icon: "arrow-forward-circle" },
  { label: "don't want", category: "core", icon: "close" },
  { label: "go", category: "core", icon: "arrow-forward" },
  { label: "wait", category: "core", icon: "pause-circle" },
  { label: "please", category: "core", icon: "heart" },
  { label: "thank you", category: "core", icon: "happy" },
  { label: "sorry", category: "core", icon: "sad" },
  { label: "I", category: "core", icon: "person" },
  { label: "you", category: "core", icon: "person-circle" },
  { label: "he", category: "core", icon: "man" },
  { label: "she", category: "core", icon: "woman" },
  { label: "we", category: "core", icon: "people" },
  { label: "they", category: "core", icon: "people-circle" },
  { label: "this", category: "core", icon: "hand-right" },
  { label: "that", category: "core", icon: "arrow-forward" },
  { label: "here", category: "core", icon: "location" },
  { label: "there", category: "core", icon: "navigate" },
  { label: "what", category: "core", icon: "help-circle" },
  { label: "where", category: "core", icon: "map" },
  { label: "when", category: "core", icon: "time" },
  { label: "who", category: "core", icon: "person-circle" },
  { label: "why", category: "core", icon: "help" },
  { label: "how", category: "core", icon: "bulb" },

  // ── Quick Answers ─────────────────────────────────────
  { label: "yes", category: "quick_answers", icon: "checkmark-circle" },
  { label: "no", category: "quick_answers", icon: "close-circle" },
  { label: "maybe", category: "quick_answers", icon: "help-circle" },
  { label: "okay", category: "quick_answers", icon: "checkmark" },
  { label: "not now", category: "quick_answers", icon: "time" },
  { label: "later", category: "quick_answers", icon: "hourglass" },
  { label: "all done", category: "quick_answers", icon: "checkmark-done" },
  { label: "i need help", category: "quick_answers", icon: "hand-left" },
  { label: "thank you", category: "quick_answers", icon: "happy" },
  { label: "please", category: "quick_answers", icon: "heart" },

  // ── Quick Questions ───────────────────────────────────
  { label: "what", category: "quick_questions", icon: "help-circle" },
  { label: "where", category: "quick_questions", icon: "location" },
  { label: "when", category: "quick_questions", icon: "time" },
  { label: "who", category: "quick_questions", icon: "person-circle" },
  { label: "why", category: "quick_questions", icon: "bulb" },
  { label: "how", category: "quick_questions", icon: "help" },
  { label: "what happened", category: "quick_questions", icon: "alert-circle" },
  { label: "can i have this", category: "quick_questions", icon: "help-buoy" },
  {
    label: "what is next",
    category: "quick_questions",
    icon: "arrow-forward-circle",
  },

  // ── Outings ───────────────────────────────────────────
  { label: "go outside", category: "outings", icon: "walk" },
  { label: "go for a walk", category: "outings", icon: "walk" },
  { label: "go to park", category: "outings", icon: "leaf" },
  { label: "shopping", category: "outings", icon: "cart" },
  { label: "go to cafe", category: "outings", icon: "cafe" },
  { label: "visit family", category: "outings", icon: "people" },
  { label: "go home", category: "outings", icon: "home" },
  { label: "bus", category: "outings", icon: "bus" },
  { label: "car", category: "outings", icon: "car" },

  // ── Road Signs ────────────────────────────────────────
  { label: "stop", category: "road_signs", icon: "hand-right" },
  { label: "go", category: "road_signs", icon: "arrow-forward" },
  { label: "wait", category: "road_signs", icon: "pause-circle" },
  { label: "cross", category: "road_signs", icon: "git-merge" },
  { label: "traffic light", category: "road_signs", icon: "warning" },
  { label: "school zone", category: "road_signs", icon: "school" },
  { label: "speed limit", category: "road_signs", icon: "speedometer" },
  { label: "left", category: "road_signs", icon: "arrow-back" },
  { label: "right", category: "road_signs", icon: "arrow-forward" },
  { label: "danger", category: "road_signs", icon: "warning" },

  // ── Feelings & Emotions ────────────────────────────────
  { label: "happy", category: "feelings", icon: "happy" },
  { label: "sad", category: "feelings", icon: "sad" },
  { label: "angry", category: "feelings", icon: "flame" },
  { label: "scared", category: "feelings", icon: "alert-circle" },
  { label: "tired", category: "feelings", icon: "moon" },
  { label: "excited", category: "feelings", icon: "star" },
  { label: "bored", category: "feelings", icon: "remove-circle" },
  { label: "confused", category: "feelings", icon: "help-circle" },
  { label: "frustrated", category: "feelings", icon: "thunderstorm" },
  { label: "worried", category: "feelings", icon: "alert" },
  { label: "calm", category: "feelings", icon: "water" },
  { label: "love", category: "feelings", icon: "heart" },
  { label: "proud", category: "feelings", icon: "trophy" },
  { label: "embarrassed", category: "feelings", icon: "eye-off" },
  { label: "lonely", category: "feelings", icon: "person" },
  { label: "surprised", category: "feelings", icon: "alert-circle" },
  { label: "nervous", category: "feelings", icon: "pulse" },
  { label: "comfortable", category: "feelings", icon: "shield-checkmark" },
  { label: "uncomfortable", category: "feelings", icon: "warning" },
  { label: "safe", category: "feelings", icon: "shield" },
  { label: "sick", category: "feelings", icon: "medkit" },
  { label: "hurt", category: "feelings", icon: "bandage" },
  { label: "overwhelmed", category: "feelings", icon: "cloudy" },

  // ── Food & Drink ───────────────────────────────────────
  { label: "water", category: "food", icon: "water" },
  { label: "juice", category: "food", icon: "cafe" },
  { label: "milk", category: "food", icon: "cafe" },
  { label: "tea", category: "food", icon: "cafe" },
  { label: "coffee", category: "food", icon: "cafe" },
  { label: "bread", category: "food", icon: "restaurant" },
  { label: "rice", category: "food", icon: "restaurant" },
  { label: "pasta", category: "food", icon: "restaurant" },
  { label: "chicken", category: "food", icon: "restaurant" },
  { label: "fish", category: "food", icon: "fish" },
  { label: "egg", category: "food", icon: "egg" },
  { label: "cheese", category: "food", icon: "restaurant" },
  { label: "fruit", category: "food", icon: "nutrition" },
  { label: "apple", category: "food", icon: "nutrition" },
  { label: "banana", category: "food", icon: "nutrition" },
  { label: "vegetables", category: "food", icon: "leaf" },
  { label: "soup", category: "food", icon: "restaurant" },
  { label: "sandwich", category: "food", icon: "restaurant" },
  { label: "cereal", category: "food", icon: "restaurant" },
  { label: "yoghurt", category: "food", icon: "restaurant" },
  { label: "snack", category: "food", icon: "fast-food" },
  { label: "cake", category: "food", icon: "fast-food" },
  { label: "biscuit", category: "food", icon: "fast-food" },
  { label: "ice cream", category: "food", icon: "ice-cream" },
  { label: "hungry", category: "food", icon: "restaurant" },
  { label: "thirsty", category: "food", icon: "water" },
  { label: "eat", category: "food", icon: "restaurant" },
  { label: "drink", category: "food", icon: "cafe" },
  { label: "hot", category: "food", icon: "flame" },
  { label: "cold", category: "food", icon: "snow" },
  { label: "yummy", category: "food", icon: "happy" },
  { label: "yuck", category: "food", icon: "sad" },
  { label: "breakfast", category: "food", icon: "sunny" },
  { label: "lunch", category: "food", icon: "restaurant" },
  { label: "dinner", category: "food", icon: "moon" },

  // ── Actions & Verbs ────────────────────────────────────
  { label: "walk", category: "actions", icon: "walk" },
  { label: "run", category: "actions", icon: "speedometer" },
  { label: "sit", category: "actions", icon: "person" },
  { label: "stand", category: "actions", icon: "body" },
  { label: "play", category: "actions", icon: "game-controller" },
  { label: "read", category: "actions", icon: "book" },
  { label: "write", category: "actions", icon: "pencil" },
  { label: "draw", category: "actions", icon: "color-palette" },
  { label: "listen", category: "actions", icon: "ear" },
  { label: "look", category: "actions", icon: "eye" },
  { label: "watch", category: "actions", icon: "tv" },
  { label: "sleep", category: "actions", icon: "bed" },
  { label: "wake up", category: "actions", icon: "alarm" },
  { label: "open", category: "actions", icon: "open" },
  { label: "close", category: "actions", icon: "close" },
  { label: "give", category: "actions", icon: "gift" },
  { label: "take", category: "actions", icon: "hand-left" },
  { label: "put", category: "actions", icon: "download" },
  { label: "push", category: "actions", icon: "arrow-forward" },
  { label: "pull", category: "actions", icon: "arrow-back" },
  { label: "turn on", category: "actions", icon: "power" },
  { label: "turn off", category: "actions", icon: "power" },
  { label: "clean", category: "actions", icon: "sparkles" },
  { label: "cook", category: "actions", icon: "flame" },
  { label: "cut", category: "actions", icon: "cut" },
  { label: "throw", category: "actions", icon: "arrow-up" },
  { label: "catch", category: "actions", icon: "hand-right" },
  { label: "dance", category: "actions", icon: "musical-notes" },
  { label: "sing", category: "actions", icon: "mic" },
  { label: "swim", category: "actions", icon: "water" },

  // ── Medical & Health ───────────────────────────────────
  { label: "medicine", category: "medical", icon: "medkit" },
  { label: "medication", category: "medical", icon: "medical" },
  { label: "tablet", category: "medical", icon: "tablet-portrait" },
  { label: "pain", category: "medical", icon: "flash" },
  { label: "headache", category: "medical", icon: "alert-circle" },
  { label: "stomach ache", category: "medical", icon: "alert" },
  { label: "doctor", category: "medical", icon: "person" },
  { label: "nurse", category: "medical", icon: "person" },
  { label: "hospital", category: "medical", icon: "business" },
  { label: "ambulance", category: "medical", icon: "car" },
  { label: "wheelchair", category: "medical", icon: "accessibility" },
  { label: "glasses", category: "medical", icon: "glasses" },
  { label: "hearing aid", category: "medical", icon: "ear" },
  { label: "bandage", category: "medical", icon: "bandage" },
  { label: "injection", category: "medical", icon: "medkit" },
  { label: "therapy", category: "medical", icon: "heart-circle" },
  { label: "appointment", category: "medical", icon: "calendar" },
  { label: "allergic", category: "medical", icon: "warning" },
  { label: "temperature", category: "medical", icon: "thermometer" },
  { label: "blood pressure", category: "medical", icon: "pulse" },
  { label: "seizure", category: "medical", icon: "flash" },
  { label: "breathing", category: "medical", icon: "leaf" },
  { label: "oxygen", category: "medical", icon: "cloudy" },
  { label: "inhaler", category: "medical", icon: "medical" },
  { label: "epipen", category: "medical", icon: "medical" },

  // ── Places ─────────────────────────────────────────────
  { label: "home", category: "places", icon: "home" },
  { label: "school", category: "places", icon: "school" },
  { label: "shop", category: "places", icon: "cart" },
  { label: "park", category: "places", icon: "leaf" },
  { label: "hospital", category: "places", icon: "business" },
  { label: "library", category: "places", icon: "library" },
  { label: "pool", category: "places", icon: "water" },
  { label: "beach", category: "places", icon: "sunny" },
  { label: "playground", category: "places", icon: "game-controller" },
  { label: "church", category: "places", icon: "business" },
  { label: "restaurant", category: "places", icon: "restaurant" },
  { label: "cinema", category: "places", icon: "film" },
  { label: "toilet", category: "places", icon: "water" },
  { label: "bathroom", category: "places", icon: "water" },
  { label: "bedroom", category: "places", icon: "bed" },
  { label: "kitchen", category: "places", icon: "restaurant" },
  { label: "garden", category: "places", icon: "leaf" },
  { label: "outside", category: "places", icon: "sunny" },
  { label: "inside", category: "places", icon: "home" },
  { label: "upstairs", category: "places", icon: "arrow-up" },
  { label: "downstairs", category: "places", icon: "arrow-down" },
  { label: "car", category: "places", icon: "car" },

  // ── Body ───────────────────────────────────────────────
  { label: "head", category: "body", icon: "person" },
  { label: "eyes", category: "body", icon: "eye" },
  { label: "ears", category: "body", icon: "ear" },
  { label: "mouth", category: "body", icon: "chatbubble" },
  { label: "nose", category: "body", icon: "person" },
  { label: "teeth", category: "body", icon: "happy" },
  { label: "hand", category: "body", icon: "hand-right" },
  { label: "arm", category: "body", icon: "body" },
  { label: "leg", category: "body", icon: "walk" },
  { label: "foot", category: "body", icon: "footsteps" },
  { label: "stomach", category: "body", icon: "body" },
  { label: "back", category: "body", icon: "body" },
  { label: "chest", category: "body", icon: "body" },

  // ── Hygiene & Self-Care ────────────────────────────────
  { label: "brush teeth", category: "hygiene", icon: "water" },
  { label: "wash hands", category: "hygiene", icon: "water" },
  { label: "shower", category: "hygiene", icon: "water" },
  { label: "bath", category: "hygiene", icon: "water" },
  { label: "toilet", category: "hygiene", icon: "water" },
  { label: "nappy", category: "hygiene", icon: "person" },
  { label: "deodorant", category: "hygiene", icon: "sparkles" },
  { label: "shampoo", category: "hygiene", icon: "water" },
  { label: "towel", category: "hygiene", icon: "square" },
  { label: "comb hair", category: "hygiene", icon: "person" },
  { label: "sunscreen", category: "hygiene", icon: "sunny" },

  // ── Social & People ────────────────────────────────────
  { label: "hello", category: "social", icon: "hand-right" },
  { label: "goodbye", category: "social", icon: "hand-right" },
  { label: "friend", category: "social", icon: "people" },
  { label: "family", category: "social", icon: "people-circle" },
  { label: "mum", category: "social", icon: "woman" },
  { label: "dad", category: "social", icon: "man" },
  { label: "brother", category: "social", icon: "man" },
  { label: "sister", category: "social", icon: "woman" },
  { label: "grandma", category: "social", icon: "woman" },
  { label: "grandpa", category: "social", icon: "man" },
  { label: "teacher", category: "social", icon: "school" },
  { label: "support worker", category: "social", icon: "person" },
  { label: "carer", category: "social", icon: "heart" },
  { label: "pet", category: "social", icon: "paw" },
  { label: "dog", category: "social", icon: "paw" },
  { label: "cat", category: "social", icon: "paw" },
  { label: "share", category: "social", icon: "share-social" },
  { label: "hug", category: "social", icon: "heart" },
  { label: "my turn", category: "social", icon: "person" },
  { label: "your turn", category: "social", icon: "people" },

  // ── Time ───────────────────────────────────────────────
  { label: "now", category: "time", icon: "time" },
  { label: "later", category: "time", icon: "hourglass" },
  { label: "tomorrow", category: "time", icon: "calendar" },
  { label: "yesterday", category: "time", icon: "calendar" },
  { label: "today", category: "time", icon: "today" },
  { label: "morning", category: "time", icon: "sunny" },
  { label: "afternoon", category: "time", icon: "partly-sunny" },
  { label: "night", category: "time", icon: "moon" },
  { label: "before", category: "time", icon: "arrow-back" },
  { label: "after", category: "time", icon: "arrow-forward" },
  { label: "fast", category: "time", icon: "speedometer" },
  { label: "slow", category: "time", icon: "hourglass" },
  { label: "first", category: "time", icon: "podium" },
  { label: "last", category: "time", icon: "flag" },
  { label: "weekend", category: "time", icon: "calendar" },

  // ── Describe (Adjectives) ──────────────────────────────
  { label: "big", category: "describe", icon: "expand" },
  { label: "small", category: "describe", icon: "contract" },
  { label: "good", category: "describe", icon: "thumbs-up" },
  { label: "bad", category: "describe", icon: "thumbs-down" },
  { label: "new", category: "describe", icon: "sparkles" },
  { label: "old", category: "describe", icon: "hourglass" },
  { label: "loud", category: "describe", icon: "volume-high" },
  { label: "quiet", category: "describe", icon: "volume-mute" },
  { label: "soft", category: "describe", icon: "cloud" },
  { label: "hard", category: "describe", icon: "cube" },
  { label: "wet", category: "describe", icon: "rainy" },
  { label: "dry", category: "describe", icon: "sunny" },
  { label: "clean", category: "describe", icon: "sparkles" },
  { label: "dirty", category: "describe", icon: "warning" },
  { label: "same", category: "describe", icon: "git-compare" },
  { label: "different", category: "describe", icon: "swap-horizontal" },
  { label: "beautiful", category: "describe", icon: "flower" },
  { label: "favourite", category: "describe", icon: "star" },
  { label: "broken", category: "describe", icon: "construct" },
  { label: "full", category: "describe", icon: "battery-full" },
  { label: "empty", category: "describe", icon: "battery-dead" },

  // ── Transport ──────────────────────────────────────────
  { label: "car", category: "transport", icon: "car" },
  { label: "bus", category: "transport", icon: "bus" },
  { label: "train", category: "transport", icon: "train" },
  { label: "taxi", category: "transport", icon: "car-sport" },
  { label: "bicycle", category: "transport", icon: "bicycle" },
  { label: "airplane", category: "transport", icon: "airplane" },
  { label: "boat", category: "transport", icon: "boat" },

  // ── Clothing ───────────────────────────────────────────
  { label: "shirt", category: "clothing", icon: "shirt" },
  { label: "pants", category: "clothing", icon: "shirt" },
  { label: "shoes", category: "clothing", icon: "footsteps" },
  { label: "socks", category: "clothing", icon: "footsteps" },
  { label: "hat", category: "clothing", icon: "sunny" },
  { label: "jacket", category: "clothing", icon: "shirt" },
  { label: "pyjamas", category: "clothing", icon: "moon" },
  { label: "underpants", category: "clothing", icon: "shirt" },
  { label: "dress", category: "clothing", icon: "shirt" },
  { label: "get dressed", category: "clothing", icon: "shirt" },
  { label: "get undressed", category: "clothing", icon: "shirt" },

  // ── Home ───────────────────────────────────────────────
  { label: "tv", category: "home", icon: "tv" },
  { label: "phone", category: "home", icon: "phone-portrait" },
  { label: "tablet", category: "home", icon: "tablet-portrait" },
  { label: "computer", category: "home", icon: "laptop" },
  { label: "music", category: "home", icon: "musical-notes" },
  { label: "light", category: "home", icon: "bulb" },
  { label: "door", category: "home", icon: "log-in" },
  { label: "window", category: "home", icon: "grid" },
  { label: "bed", category: "home", icon: "bed" },
  { label: "chair", category: "home", icon: "person" },
  { label: "table", category: "home", icon: "grid" },
  { label: "blanket", category: "home", icon: "bed" },
  { label: "pillow", category: "home", icon: "bed" },
  { label: "fan", category: "home", icon: "sync" },
  { label: "key", category: "home", icon: "key" },

  // ── School & Learning ──────────────────────────────────
  { label: "book", category: "school", icon: "book" },
  { label: "pencil", category: "school", icon: "pencil" },
  { label: "paper", category: "school", icon: "document" },
  { label: "scissors", category: "school", icon: "cut" },
  { label: "glue", category: "school", icon: "color-fill" },
  { label: "paint", category: "school", icon: "color-palette" },
  { label: "numbers", category: "school", icon: "calculator" },
  { label: "letters", category: "school", icon: "text" },

  // ── Nature & Weather ───────────────────────────────────
  { label: "sun", category: "nature", icon: "sunny" },
  { label: "rain", category: "nature", icon: "rainy" },
  { label: "wind", category: "nature", icon: "cloudy" },
  { label: "snow", category: "nature", icon: "snow" },
  { label: "tree", category: "nature", icon: "leaf" },
  { label: "flower", category: "nature", icon: "flower" },
  { label: "grass", category: "nature", icon: "leaf" },
  { label: "bird", category: "nature", icon: "leaf" },
  { label: "bug", category: "nature", icon: "bug" },
  { label: "star", category: "nature", icon: "star" },
  { label: "moon", category: "nature", icon: "moon" },

  // ── Social ─────────────────────────────────────────────
  { label: "hello", category: "social", icon: "hand-right" },
  { label: "goodbye", category: "social", icon: "hand-left" },
  { label: "please", category: "social", icon: "heart" },
  { label: "thank you", category: "social", icon: "happy" },
  { label: "sorry", category: "social", icon: "sad" },
  { label: "excuse me", category: "social", icon: "megaphone" },
  { label: "good morning", category: "social", icon: "sunny" },
  { label: "good night", category: "social", icon: "moon" },
  { label: "i love you", category: "social", icon: "heart" },
  { label: "see you later", category: "social", icon: "walk" },
  { label: "welcome", category: "social", icon: "hand-right" },
  { label: "nice to meet you", category: "social", icon: "people" },
  { label: "how are you", category: "social", icon: "help-circle" },
  { label: "i am okay", category: "social", icon: "checkmark" },

  // ── Activities ─────────────────────────────────────────
  { label: "swim", category: "activities", icon: "water" },
  { label: "draw", category: "activities", icon: "pencil" },
  { label: "dance", category: "activities", icon: "musical-notes" },
  { label: "sing", category: "activities", icon: "mic" },
  { label: "exercise", category: "activities", icon: "barbell" },
  { label: "game", category: "activities", icon: "game-controller" },
  { label: "sport", category: "activities", icon: "football" },
  { label: "book", category: "activities", icon: "book" },
  { label: "music", category: "activities", icon: "musical-notes" },
  { label: "garden", category: "activities", icon: "leaf" },
  { label: "cook", category: "activities", icon: "restaurant" },
  { label: "ball", category: "activities", icon: "football" },
  { label: "movie", category: "activities", icon: "film" },
  { label: "puzzle", category: "activities", icon: "grid" },

  // ── Colours ────────────────────────────────────────────
  { label: "red", category: "colours", icon: "ellipse" },
  { label: "blue", category: "colours", icon: "ellipse" },
  { label: "green", category: "colours", icon: "ellipse" },
  { label: "yellow", category: "colours", icon: "ellipse" },
  { label: "orange", category: "colours", icon: "ellipse" },
  { label: "purple", category: "colours", icon: "ellipse" },
  { label: "pink", category: "colours", icon: "ellipse" },
  { label: "black", category: "colours", icon: "ellipse" },
  { label: "white", category: "colours", icon: "ellipse" },
  { label: "brown", category: "colours", icon: "ellipse" },

  // ── Weather ────────────────────────────────────────────
  { label: "sunny", category: "weather", icon: "sunny" },
  { label: "raining", category: "weather", icon: "rainy" },
  { label: "windy", category: "weather", icon: "partly-sunny" },
  { label: "cloudy", category: "weather", icon: "cloud" },
  { label: "snow", category: "weather", icon: "snow" },
  { label: "hot", category: "weather", icon: "thermometer" },
  { label: "cold", category: "weather", icon: "ice-cream" },
  { label: "umbrella", category: "weather", icon: "umbrella" },

  // ── Technology ─────────────────────────────────────────
  { label: "phone", category: "technology", icon: "phone-portrait" },
  { label: "tablet", category: "technology", icon: "tablet-portrait" },
  { label: "computer", category: "technology", icon: "laptop" },
  { label: "tv", category: "technology", icon: "tv" },
  { label: "music", category: "technology", icon: "musical-notes" },
  { label: "movie", category: "technology", icon: "film" },
  { label: "call", category: "technology", icon: "call" },
  { label: "internet", category: "technology", icon: "wifi" },
];

// ─── Emotion support data ────────────────────────────────────────────────

export const EMOTION_ICONS: Record<string, IoniconName> = {
  happy: "happy",
  calm: "leaf",
  sad: "sad",
  anxious: "pulse",
  angry: "flame",
  tired: "moon",
  scared: "alert-circle",
  excited: "star",
  bored: "remove-circle",
  lonely: "person",
  loved: "heart",
};

export const COPING_STRATEGIES: Record<string, string> = {
  anxious:
    "Take 5 slow, deep breaths. Count slowly from 1 to 10. Name 5 things you can see around you.",
  angry:
    "Take 5 slow, deep breaths. Walk away for a moment. Count slowly to 20. Tell someone how you feel.",
  sad: "Talk to someone you trust. Listen to your favourite music. Do something you enjoy. Ask for a hug.",
  tired:
    "Rest in a quiet place. Drink some water. Have a healthy snack. Close your eyes for a few minutes.",
  happy:
    "Share your good feelings! Tell someone what made you happy. Smile and enjoy the moment.",
  calm: "Enjoy this peaceful moment. Keep doing what you are doing. Share the calm with someone.",
  scared:
    "You are safe. Take slow breaths. Hold something comforting. Tell someone you feel scared.",
  excited:
    "Enjoy the feeling! Share it with someone. Take a moment to notice what made you excited.",
  bored:
    "Try something new. Ask for an activity. Go for a walk. Listen to music or draw.",
  lonely:
    "Reach out to someone you trust. Call a friend or family member. Do something you enjoy.",
  loved:
    "Enjoy this warm feeling. Tell someone you love them too. Draw or write about it.",
};

// ─── Crisis numbers (Australia / SA) ─────────────────────────────────────

export const CRISIS_NUMBERS = [
  {
    label: "Emergency",
    number: "000",
    icon: "alert-circle" as IoniconName,
    color: "#FF3B30",
  },
  {
    label: "Lifeline",
    number: "13 11 14",
    icon: "call" as IoniconName,
    color: "#007AFF",
  },
  {
    label: "Beyond Blue",
    number: "1300 22 4636",
    icon: "heart" as IoniconName,
    color: "#5E5CE6",
  },
  {
    label: "Suicide Call Back",
    number: "1300 659 467",
    icon: "chatbubbles" as IoniconName,
    color: "#BF5AF2",
  },
  {
    label: "1800RESPECT",
    number: "1800 737 732",
    icon: "ribbon" as IoniconName,
    color: "#FF6B9D",
  },
  {
    label: "Kids Helpline",
    number: "1800 55 1800",
    icon: "people" as IoniconName,
    color: "#30D158",
  },
  {
    label: "NDIS Quality & Safeguards",
    number: "1800 035 544",
    icon: "shield" as IoniconName,
    color: "#FF9F0A",
  },
  {
    label: "SA Disability Info",
    number: "1300 786 117",
    icon: "information-circle" as IoniconName,
    color: "#64D2FF",
  },
  {
    label: "Mental Health Triage",
    number: "13 14 65",
    icon: "medkit" as IoniconName,
    color: "#BF5AF2",
  },
  {
    label: "Abuse/Neglect",
    number: "1800 372 310",
    icon: "warning" as IoniconName,
    color: "#FF453A",
  },
  {
    label: "Poison Info",
    number: "13 11 26",
    icon: "flask" as IoniconName,
    color: "#FF6B35",
  },
];

// ─── NDIS Support Categories ─────────────────────────────────────────────

export const NDIS_SUPPORT_CATEGORIES = [
  {
    key: "core",
    label: "Core Supports",
    icon: "star" as IoniconName,
    color: "#007AFF",
    description: "Daily activities, consumables, transport",
  },
  {
    key: "capacity",
    label: "Capacity Building",
    icon: "trending-up" as IoniconName,
    color: "#30D158",
    description: "Skill development, therapy, training",
  },
  {
    key: "capital",
    label: "Capital Supports",
    icon: "construct" as IoniconName,
    color: "#FF9F0A",
    description: "Assistive technology, home modifications",
  },
  {
    key: "daily_living",
    label: "Assistance with Daily Living",
    icon: "home" as IoniconName,
    color: "#5E5CE6",
    description: "Personal care, household tasks",
  },
  {
    key: "community",
    label: "Community Participation",
    icon: "people" as IoniconName,
    color: "#BF5AF2",
    description: "Social and community activities",
  },
  {
    key: "transport",
    label: "Transport",
    icon: "car" as IoniconName,
    color: "#FFCC00",
    description: "Transport to activities and appointments",
  },
  {
    key: "consumables",
    label: "Consumables",
    icon: "cart" as IoniconName,
    color: "#8E8E93",
    description: "Everyday items, continence aids",
  },
  {
    key: "coordination",
    label: "Support Coordination",
    icon: "git-network" as IoniconName,
    color: "#64D2FF",
    description: "Navigating and coordinating supports",
  },
];

// ─── Default phrases for the Phrases screen ──────────────────────────────

export const NDIS_DEFAULT_PHRASES = [
  { text: "I need help with this", category: "core" },
  { text: "Can you help me please?", category: "core" },
  { text: "I would like a break", category: "core" },
  { text: "I need to use the bathroom", category: "core" },
  { text: "I am feeling unwell", category: "medical" },
  { text: "I need my medication", category: "medical" },
  { text: "I am in pain", category: "medical" },
  { text: "Can I have some water please?", category: "food" },
  { text: "I am hungry", category: "food" },
  { text: "I don't like this food", category: "food" },
  { text: "I want to go home", category: "places" },
  { text: "Where are we going?", category: "places" },
  { text: "I want to talk to my family", category: "social" },
  { text: "I feel sad today", category: "feelings" },
  { text: "I am happy", category: "feelings" },
  { text: "I feel anxious", category: "feelings" },
  { text: "It is too loud for me", category: "feelings" },
  { text: "I need a quiet space", category: "feelings" },
  { text: "Thank you for helping me", category: "social" },
  { text: "I don't understand", category: "core" },
  { text: "Please speak slowly", category: "core" },
  { text: "Can you show me?", category: "core" },
  { text: "I want to choose", category: "core" },
  { text: "I disagree", category: "core" },
  { text: "That hurts", category: "medical" },
  { text: "I need to rest", category: "medical" },
  { text: "Can you call my support worker?", category: "social" },
  { text: "I want to go outside", category: "places" },
  { text: "What time is it?", category: "time" },
  { text: "When is my next appointment?", category: "time" },
];

// ─── South Australia NDIS seed venues ────────────────────────────────────
// Coordinates verified via Google Maps Geocoding API (2026).
// `category` lets the UI group results; `place_id` enables lat/lng map deep-links.

export interface SeedVenue {
  name: string;
  address: string;
  suburb: string;
  phone?: string;
  latitude: number;
  longitude: number;
  wheelchair_accessible?: boolean;
  hearing_loop?: boolean;
  sensory_friendly?: boolean;
  accessible_parking?: boolean;
  category?:
    | "support"
    | "recreation"
    | "culture"
    | "community"
    | "play"
    | "food";
  place_id?: string;
}

export const SA_NDIS_VENUES: SeedVenue[] = [
  // ── Disability support hubs ───────────────────────────────────────
  {
    name: "Disability SA",
    address: "11 Blacks Rd, Gilles Plains SA 5086",
    suburb: "Gilles Plains",
    phone: "1300 786 117",
    latitude: -34.8548867,
    longitude: 138.6532085,
    wheelchair_accessible: true,
    hearing_loop: true,
    sensory_friendly: true,
    accessible_parking: true,
    category: "support",
    place_id: "ChIJS8UTY-61sGoRSQ4joDHKYAk",
  },

  // ── Recreation ────────────────────────────────────────────────────
  {
    name: "Adelaide Aquatic Centre",
    address: "Jeffcott Rd, North Adelaide SA 5006",
    suburb: "North Adelaide",
    phone: "(08) 8203 7665",
    latitude: -34.9007061,
    longitude: 138.5909254,
    wheelchair_accessible: true,
    hearing_loop: false,
    sensory_friendly: false,
    accessible_parking: true,
    category: "recreation",
    place_id: "ChIJqQ7SL9vIsGoRfB-VNQLZZow",
  },

  // ── Culture & museums (often quiet hours / sensory tours) ─────────
  {
    name: "South Australian Museum",
    address: "North Terrace, Adelaide SA 5000",
    suburb: "Adelaide",
    phone: "(08) 8207 7500",
    latitude: -34.9206597,
    longitude: 138.6032095,
    wheelchair_accessible: true,
    hearing_loop: true,
    sensory_friendly: true,
    accessible_parking: true,
    category: "culture",
    place_id: "ChIJF1k2tdXOsGoRKq4uZzLQMtg",
  },
  {
    name: "State Library of South Australia",
    address: "North Terrace, Adelaide SA 5000",
    suburb: "Adelaide",
    latitude: -34.9207067,
    longitude: 138.6024141,
    wheelchair_accessible: true,
    hearing_loop: true,
    sensory_friendly: true,
    accessible_parking: false,
    category: "culture",
    place_id: "ChIJO-oXXtTOsGoRfYnU7yRVa74",
  },
  {
    name: "MOD. (Museum of Discovery)",
    address: "North Terrace, adjacent Morphett St, Adelaide SA 5000",
    suburb: "Adelaide",
    latitude: -34.921598,
    longitude: 138.5930308,
    wheelchair_accessible: true,
    hearing_loop: true,
    sensory_friendly: true,
    accessible_parking: false,
    category: "culture",
    place_id: "ChIJh0BEHy_PsGoRKv8VgK0J6Vo",
  },

  // ── Community libraries (free quiet rooms, accessible bathrooms) ──
  {
    name: "Adelaide City Library",
    address: "Rundle Place L3, 77-91 Rundle Mall, Adelaide SA 5000",
    suburb: "Adelaide",
    latitude: -34.9232188,
    longitude: 138.6024123,
    wheelchair_accessible: true,
    hearing_loop: true,
    sensory_friendly: true,
    accessible_parking: false,
    category: "community",
    place_id: "ChIJLS_HSNTOsGoRzzdQ3I_0Zew",
  },
  {
    name: "Hutt Street Library",
    address: "235 Hutt St, Adelaide SA 5000",
    suburb: "Adelaide",
    latitude: -34.9334744,
    longitude: 138.6121741,
    wheelchair_accessible: true,
    hearing_loop: false,
    sensory_friendly: true,
    accessible_parking: false,
    category: "community",
    place_id: "ChIJWfQ2sMXOsGoRzDhY8sftQ_k",
  },
  {
    name: "North Adelaide Public Library",
    address: "176 Tynte St, North Adelaide SA 5006",
    suburb: "North Adelaide",
    latitude: -34.9062159,
    longitude: 138.5938613,
    wheelchair_accessible: true,
    hearing_loop: false,
    sensory_friendly: true,
    accessible_parking: true,
    category: "community",
    place_id: "ChIJ5WwfU9fIsGoRLTMsfMdyF-Y",
  },
  {
    name: "Prospect Library",
    address: "Payinthi/128 Prospect Rd, Prospect SA 5082",
    suburb: "Prospect",
    latitude: -34.8859919,
    longitude: 138.5935999,
    wheelchair_accessible: true,
    hearing_loop: true,
    sensory_friendly: true,
    accessible_parking: true,
    category: "community",
    place_id: "ChIJAdbBpADJsGoRsTx-h-OMk2k",
  },

  // ── Inclusive playgrounds ─────────────────────────────────────────
  {
    name: "Hendrie Street Reserve Inclusive Playground",
    address: "120B Hendrie St, Park Holme SA 5043",
    suburb: "Park Holme",
    latitude: -34.9919662,
    longitude: 138.549652,
    wheelchair_accessible: true,
    hearing_loop: false,
    sensory_friendly: true,
    accessible_parking: true,
    category: "play",
    place_id: "ChIJ3QBiVJfasGoR9Ccs6NBDpvs",
  },
  {
    name: "Princess Elizabeth Playspace",
    address: "35 South Tce, Adelaide SA 5000",
    suburb: "Adelaide",
    latitude: -34.9364187,
    longitude: 138.5913967,
    wheelchair_accessible: true,
    hearing_loop: false,
    sensory_friendly: true,
    accessible_parking: true,
    category: "play",
    place_id: "ChIJfYfaeBnPsGoRIES6RVU2Aw8",
  },
  {
    name: "Marshmallow Playground",
    address: "Glen Osmond Rd, Adelaide SA 5000",
    suburb: "Adelaide",
    latitude: -34.937749,
    longitude: 138.6099964,
    wheelchair_accessible: true,
    hearing_loop: false,
    sensory_friendly: true,
    accessible_parking: true,
    category: "play",
    place_id: "ChIJny1e18LOsGoRGigq07mJVR4",
  },

  // ── Cinemas (sensory-friendly screenings available) ───────────────
  {
    name: "Capri Theatre",
    address: "141 Goodwood Rd, Goodwood SA 5034",
    suburb: "Goodwood",
    latitude: -34.9528809,
    longitude: 138.5900726,
    wheelchair_accessible: true,
    hearing_loop: true,
    sensory_friendly: true,
    accessible_parking: true,
    category: "culture",
    place_id: "ChIJS0Sf8qjPsGoRE03lhgMFIyA",
  },
  {
    name: "Palace Nova Eastend Cinemas",
    address: "3 Cinema Pl, Adelaide SA 5000",
    suburb: "Adelaide",
    latitude: -34.9220355,
    longitude: 138.6093701,
    wheelchair_accessible: true,
    hearing_loop: true,
    sensory_friendly: true,
    accessible_parking: false,
    category: "culture",
    place_id: "ChIJQQPFYc3OsGoRZfEaWtmuXfs",
  },

  // ── Inclusive food / community markets ────────────────────────────
  {
    name: "Adelaide Central Market",
    address: "44/60 Gouger St, Adelaide SA 5000",
    suburb: "Adelaide",
    latitude: -34.9294838,
    longitude: 138.5974186,
    wheelchair_accessible: true,
    hearing_loop: false,
    sensory_friendly: false,
    accessible_parking: true,
    category: "food",
    place_id: "ChIJn0cxRyfPsGoRQw_Ns91wEbo",
  },

  // ── Parks (paved paths, rest spots, accessible toilets) ───────────
  {
    name: "Elder Park",
    address: "King William Rd, Adelaide SA 5000",
    suburb: "Adelaide",
    latitude: -34.9180527,
    longitude: 138.5984192,
    wheelchair_accessible: true,
    hearing_loop: false,
    sensory_friendly: true,
    accessible_parking: true,
    category: "recreation",
    place_id: "ChIJYVWbqivPsGoRUKe6RVU2Aw8",
  },
  {
    name: "Veale Gardens",
    address: "South Tce, Adelaide SA 5000",
    suburb: "Adelaide",
    latitude: -34.9360356,
    longitude: 138.5970887,
    wheelchair_accessible: true,
    hearing_loop: false,
    sensory_friendly: true,
    accessible_parking: true,
    category: "recreation",
    place_id: "ChIJx0isFB7PsGoRcVsjLpZylCk",
  },
];

// ─── NDIS Goal Templates ─────────────────────────────────────────────────

export const NDIS_GOAL_TEMPLATES = [
  {
    title: "Improve my communication skills",
    category: "capacity",
    description:
      "I want to express my needs and feelings more clearly using AAC tools and speech therapy.",
  },
  {
    title: "Be more independent with daily tasks",
    category: "daily_living",
    description:
      "I want to do more things on my own like cooking, cleaning, and getting dressed.",
  },
  {
    title: "Join community activities",
    category: "community",
    description:
      "I want to participate in social groups, classes, or events in my local area.",
  },
  {
    title: "Learn to use public transport",
    category: "transport",
    description:
      "I want to travel independently by bus or train to get to activities and appointments.",
  },
  {
    title: "Improve my physical health",
    category: "capacity",
    description:
      "I want to be more active and healthy through exercise and physiotherapy.",
  },
  {
    title: "Make and keep friendships",
    category: "community",
    description:
      "I want to build social skills and meet people I enjoy spending time with.",
  },
  {
    title: "Manage my medications independently",
    category: "daily_living",
    description:
      "I want to take my medications on time without needing reminders from others.",
  },
  {
    title: "Get assistive technology",
    category: "capital",
    description:
      "I want to get equipment or technology that helps me communicate or do daily tasks.",
  },
  {
    title: "Find and keep employment",
    category: "capacity",
    description:
      "I want to develop work skills and find a job that suits my abilities.",
  },
  {
    title: "Feel safe and manage my emotions",
    category: "capacity",
    description:
      "I want to learn strategies to manage anxiety, anger, or other strong feelings.",
  },
];

// ─── SA NDIS SMART Goal Templates ────────────────────────────────────────
// South Australia–oriented SMART goal templates organised by NDIS outcome
// domain. Used by goal creation flows in NDIS dashboard and plan review.
// SMART = Specific, Measurable, Achievable, Relevant, Time-bound.

export interface SmartGoalTemplate {
  title: string;
  description: string;
}

export interface SmartGoalGroup {
  domain: string;
  icon: IoniconName;
  color: string;
  templates: SmartGoalTemplate[];
}

export const SA_NDIS_GOAL_TEMPLATES: SmartGoalGroup[] = [
  {
    domain: "Daily Living",
    icon: "home",
    color: "#007AFF",
    templates: [
      {
        title: "Prepare a simple meal independently",
        description:
          "I will prepare one simple meal on my own three times a week with my support worker observing, within the next 6 months.",
      },
      {
        title: "Manage personal hygiene routine",
        description:
          "I will complete my morning hygiene routine (shower, teeth, dressing) without prompts on 5 of 7 days each week within 4 months.",
      },
      {
        title: "Take medication on time",
        description:
          "I will take my prescribed medication at the correct time, using my AAC reminder, with 90% accuracy over a 4-week period.",
      },
      {
        title: "Use public transport in Adelaide",
        description:
          "I will travel from home to one familiar destination using Adelaide Metro independently, supported by Travel Training, within 9 months.",
      },
    ],
  },
  {
    domain: "Social & Community Participation",
    icon: "people",
    color: "#BF5AF2",
    templates: [
      {
        title: "Join a weekly community group",
        description:
          "I will attend one community group in Adelaide (e.g. Bedford, Minda, Novita, or a local Council program) at least twice a month for 6 months.",
      },
      {
        title: "Build a friendship",
        description:
          "I will meet with one peer or friend for a planned activity once a fortnight for 6 months, with support worker assistance to plan and travel.",
      },
      {
        title: "Use AAC to communicate with new people",
        description:
          "I will use my AAC device to introduce myself and request items in community settings (cafe, library, shop) on 3 outings per month for 6 months.",
      },
    ],
  },
  {
    domain: "Health & Wellbeing",
    icon: "fitness",
    color: "#34C759",
    templates: [
      {
        title: "Attend regular physiotherapy",
        description:
          "I will attend fortnightly physiotherapy sessions and complete home exercises 3 days per week for 12 months to improve mobility.",
      },
      {
        title: "Manage strong emotions safely",
        description:
          "I will use 2 coping strategies from my behaviour support plan when I feel overwhelmed, recorded by my support worker, for 6 months.",
      },
      {
        title: "Improve sleep routine",
        description:
          "I will follow my evening wind-down routine on 5 nights per week, tracked in this app, for 3 months.",
      },
      {
        title: "Attend annual health check",
        description:
          "I will attend a comprehensive annual health assessment with my GP, including dental and optometry reviews, within 12 months.",
      },
    ],
  },
  {
    domain: "Employment",
    icon: "briefcase",
    color: "#5E5CE6",
    templates: [
      {
        title: "Complete pre-employment skills training",
        description:
          "I will complete a pre-employment program with an SA Disability Employment Service (DES) provider within 9 months.",
      },
      {
        title: "Trial supported employment",
        description:
          "I will trial supported work placements (e.g. Bedford, Orana) for 8 hours per week for 3 months to discover preferred work types.",
      },
      {
        title: "Develop a workplace communication plan",
        description:
          "I will work with my speech pathologist to create an AAC-based workplace communication plan within 6 months.",
      },
    ],
  },
  {
    domain: "Choice & Control",
    icon: "options",
    color: "#FF9F0A",
    templates: [
      {
        title: "Choose my own support workers",
        description:
          "I will participate in interviewing and selecting at least one new support worker, supported by an advocate, within 6 months.",
      },
      {
        title: "Review my NDIS plan with confidence",
        description:
          "I will read or have read to me my NDIS plan, identify 3 things I want to change, and raise them at my next plan review within 12 months.",
      },
      {
        title: "Make informed decisions about my supports",
        description:
          "I will use a decision-making tool with my advocate to make at least 3 major choices about my supports over the next 12 months.",
      },
      {
        title: "Learn about my rights",
        description:
          "I will complete a Self-Advocacy SA workshop or online module about NDIS participant rights within 6 months.",
      },
    ],
  },
];
