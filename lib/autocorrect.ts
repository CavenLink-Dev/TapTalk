import { STARTER_AAC_WORDS } from "@/constants/data";
import { mergeWordList } from "@/lib/vocabMerge";

export interface AutoCorrectReplacement {
  original: string;
  corrected: string;
  start: number;
  end: number;
}

export interface AutoCorrectResult {
  text: string;
  applied: boolean;
  replacement: AutoCorrectReplacement | null;
  alternatives: string[];
}

export interface SearchCorrectionResult {
  correctedQuery: string;
  corrections: Array<{ original: string; corrected: string }>;
}

const TYPO_DICTIONARY_CORE: Record<string, string> = {
  thsi: "this",
  waht: "what",
  taht: "that",
  adn: "and",
  teh: "the",
  dontt: "dont",
  pease: "please",
  plese: "please",
  pls: "please",
  pleaae: "please",
  pleas: "please",
  helpo: "help",
  hlpe: "help",
  waater: "water",
  wtaer: "water",
  toliet: "toilet",
  bathrom: "bathroom",
  medcine: "medicine",
  medecine: "medicine",
  anxous: "anxious",
  angryy: "angry",
  hapy: "happy",
  sadd: "sad",
  hungy: "hungry",
  thisty: "thirsty",
  sorre: "sorry",
  thanx: "thanks",
  goood: "good",
  familly: "family",
  suport: "support",
  docter: "doctor",
  nirse: "nurse",
  emergancy: "emergency",
  desrt: "dessert",
  desertt: "dessert",
  icecrem: "icecream",
  accomodation: "accommodation",
  alot: "a lot",
  appoitment: "appointment",
  becuase: "because",
  befor: "before",
  brekfast: "breakfast",
  calender: "calendar",
  comming: "coming",
  comunity: "community",
  confimed: "confirmed",
  continute: "continue",
  differnt: "different",
  dissable: "disable",
  enviroment: "environment",
  exersize: "exercise",
  famliy: "family",
  freind: "friend",
  freinds: "friends",
  gaurdian: "guardian",
  goin: "going",
  hav: "have",
  imporant: "important",
  indepent: "independent",
  intrested: "interested",
  intrnet: "internet",
  langauge: "language",
  lanch: "lunch",
  medsication: "medication",
  mesage: "message",
  mornng: "morning",
  ndiss: "ndis",
  nead: "need",
  neurse: "nurse",
  nigth: "night",
  notfication: "notification",
  ocassion: "occasion",
  paient: "patient",
  particpant: "participant",
  perscription: "prescription",
  pharse: "phrase",
  phon: "phone",
  plann: "plan",
  pratice: "practice",
  prefered: "preferred",
  presure: "pressure",
  privicy: "privacy",
  quik: "quick",
  recieve: "receive",
  remider: "reminder",
  reqest: "request",
  respose: "response",
  routin: "routine",
  safty: "safety",
  seperator: "separator",
  settngs: "settings",
  shcedule: "schedule",
  speach: "speech",
  specifc: "specific",
  sugestion: "suggestion",
  supprt: "support",
  symbl: "symbol",
  symptons: "symptoms",
  temprature: "temperature",
  tomorow: "tomorrow",
  tranport: "transport",
  triger: "trigger",
  tipe: "type",
  toaday: "today",
  usally: "usually",
  vison: "vision",
  voise: "voice",
  wrker: "worker",
  yu: "you",
  yuo: "you",
  ouy: "you",
  // Common English typos
  abotu: "about",
  abuot: "about",
  agian: "again",
  agan: "again",
  alomst: "almost",
  alwasy: "always",
  awlays: "always",
  anser: "answer",
  anwser: "answer",
  arund: "around",
  aroudn: "around",
  becase: "because",
  beacuse: "because",
  befoe: "before",
  beign: "being",
  belive: "believe",
  beleive: "believe",
  beter: "better",
  bettre: "better",
  betwen: "between",
  beautful: "beautiful",
  beatiful: "beautiful",
  borther: "brother",
  brohter: "brother",
  brign: "bring",
  bussy: "busy",
  buton: "button",
  chnage: "change",
  chenge: "change",
  childern: "children",
  chidlren: "children",
  chosse: "choose",
  confortable: "comfortable",
  comfotable: "comfortable",
  coudl: "could",
  cuold: "could",
  cosuin: "cousin",
  cousni: "cousin",
  daugher: "daughter",
  dauther: "daughter",
  deso: "does",
  doign: "doing",
  dirnk: "drink",
  drnk: "drink",
  durign: "during",
  durnig: "during",
  eahc: "each",
  earliy: "early",
  enugh: "enough",
  enogh: "enough",
  everythign: "everything",
  evrything: "everything",
  exaclty: "exactly",
  exacty: "exactly",
  exmaple: "example",
  exampel: "example",
  excitied: "excited",
  exctied: "excited",
  explian: "explain",
  expalin: "explain",
  favorit: "favourite",
  favrite: "favourite",
  feelign: "feeling",
  feellng: "feeling",
  finaly: "finally",
  finallly: "finally",
  finised: "finished",
  finshed: "finished",
  frist: "first",
  firts: "first",
  foget: "forget",
  forgte: "forget",
  frustated: "frustrated",
  frustraed: "frustrated",
  grandmther: "grandmother",
  grandfther: "grandfather",
  hapen: "happen",
  happpen: "happen",
  happpy: "happy",
  havign: "having",
  hvaing: "having",
  hospitl: "hospital",
  hosptial: "hospital",
  houes: "house",
  hosue: "house",
  hungrry: "hungry",
  informaton: "information",
  infomation: "information",
  intresting: "interesting",
  invitaton: "invitation",
  jucie: "juice",
  juic: "juice",
  kithcen: "kitchen",
  kicthen: "kitchen",
  latr: "later",
  latre: "later",
  litte: "little",
  littel: "little",
  mabye: "maybe",
  mayeb: "maybe",
  minue: "minute",
  minte: "minute",
  moring: "morning",
  mothre: "mother",
  moter: "mother",
  miself: "myself",
  mysefl: "myself",
  neccesary: "necessary",
  necassary: "necessary",
  nevr: "never",
  nevver: "never",
  nothign: "nothing",
  numbr: "number",
  nubmer: "number",
  oky: "okay",
  okey: "okay",
  otehr: "other",
  ohter: "other",
  outsde: "outside",
  outisde: "outside",
  peopel: "people",
  poeple: "people",
  perosn: "person",
  pesron: "person",
  pictue: "picture",
  picutre: "picture",
  prolbem: "problem",
  probelm: "problem",
  quesiton: "question",
  qustion: "question",
  realy: "really",
  reallly: "really",
  remeber: "remember",
  rember: "remember",
  repaeat: "repeat",
  repat: "repeat",
  resturant: "restaurant",
  restraunt: "restaurant",
  rgiht: "right",
  rigth: "right",
  sandwhich: "sandwich",
  sanwich: "sandwich",
  shcool: "school",
  scohol: "school",
  shwoer: "shower",
  showr: "shower",
  siter: "sister",
  sisiter: "sister",
  slep: "sleep",
  slepp: "sleep",
  somone: "someone",
  soemone: "someone",
  somethign: "something",
  someting: "something",
  somtimes: "sometimes",
  sory: "sorry",
  strat: "start",
  satrt: "start",
  sotp: "stop",
  stpo: "stop",
  stroy: "story",
  sotry: "story",
  studnet: "student",
  stduent: "student",
  tabelt: "tablet",
  tablt: "tablet",
  techer: "teacher",
  teachre: "teacher",
  thnak: "thank",
  thak: "thank",
  thnaks: "thanks",
  thier: "their",
  tehir: "their",
  tehre: "there",
  tehse: "these",
  thsee: "these",
  thign: "thing",
  thnig: "thing",
  thnk: "think",
  thikn: "think",
  thoght: "thought",
  thuoght: "thought",
  thorugh: "through",
  togehter: "together",
  togeter: "together",
  tommorow: "tomorrow",
  tongiht: "tonight",
  tonihgt: "tonight",
  troble: "trouble",
  troulbe: "trouble",
  undestand: "understand",
  understnd: "understand",
  unhapy: "unhappy",
  unhap: "unhappy",
  unitl: "until",
  utnil: "until",
  vrey: "very",
  veyr: "very",
  wlak: "walk",
  wakl: "walk",
  wnat: "want",
  awnt: "want",
  wter: "water",
  welcom: "welcome",
  welcoe: "welcome",
  wehre: "where",
  whre: "where",
  wihch: "which",
  whcih: "which",
  whiel: "while",
  hwile: "while",
  wiht: "with",
  wtih: "with",
  wrok: "work",
  wirte: "write",
  wrtie: "write",
  worng: "wrong",
  wrnog: "wrong",
  yesteray: "yesterday",
  yesturday: "yesterday",
  // AAC, NDIS, daily living
  nids: "ndis",
  ndsi: "ndis",
  carre: "carer",
  caerr: "carer",
  caregiiver: "caregiver",
  wheeelchair: "wheelchair",
  wheelcahir: "wheelchair",
  autsim: "autism",
  austism: "autism",
  therpy: "therapy",
  theraphy: "therapy",
  therpist: "therapist",
  disabilty: "disability",
  disablity: "disability",
  accessable: "accessible",
  behavoir: "behaviour",
  behavio: "behaviour",
  buget: "budget",
  budjet: "budget",
  evidnce: "evidence",
  evidene: "evidence",
  incidnet: "incident",
  incedent: "incident",
  wellbing: "wellbeing",
  welbeing: "wellbeing",
  resbite: "respite",
  resptie: "respite",
  advoate: "advocate",
  advicate: "advocate",
  concent: "consent",
  consnet: "consent",
  passcod: "passcode",
  pascode: "passcode",
  comunication: "communication",
  communcation: "communication",
  comunicate: "communicate",
  communicte: "communicate",
  disabilites: "disabilities",
  disablities: "disabilities",
  supportwrker: "support",
  planmanger: "plan",
  planmnager: "plan",
  servce: "service",
  servise: "service",
  provder: "provider",
  provdier: "provider",
  coordnator: "coordinator",
  coordiantor: "coordinator",
  assessmnt: "assessment",
  assesment: "assessment",
  checkn: "checkin",
  // Food and meals
  dinne: "dinner",
  dinr: "dinner",
  spagetti: "spaghetti",
  spageti: "spaghetti",
  choclate: "chocolate",
  choclates: "chocolate",
  bisuit: "biscuit",
  buscuit: "biscuit",
  yogut: "yogurt",
  yoogurt: "yogurt",
  cerial: "cereal",
  cerel: "cereal",
  bannana: "banana",
  banan: "banana",
  aplle: "apple",
  appel: "apple",
  vegtables: "vegetables",
  vegitables: "vegetables",
  cofee: "coffee",
  coffe: "coffee",
  teea: "tea",
  crckers: "crackers",
  crakers: "crackers",
  piza: "pizza",
  pizzaa: "pizza",
  noddles: "noodles",
  noodls: "noodles",
  // Feelings and wellbeing
  embarassed: "embarrassed",
  embarased: "embarrassed",
  nrvous: "nervous",
  nervos: "nervous",
  worreid: "worried",
  woried: "worried",
  lonley: "lonely",
  lonleyy: "lonely",
  porud: "proud",
  pruod: "proud",
  sacared: "scared",
  scard: "scared",
  overwelmed: "overwhelmed",
  overwhelemed: "overwhelmed",
  stresed: "stressed",
  stressd: "stressed",
  confusd: "confused",
  confuesd: "confused",
  // Body, health, self-care
  stomache: "stomach",
  stomack: "stomach",
  headach: "headache",
  headech: "headache",
  symtom: "symptom",
  sympton: "symptom",
  alergy: "allergy",
  alergies: "allergies",
  prescritpion: "prescription",
  presciption: "prescription",
  antibiotcs: "antibiotics",
  antiboitics: "antibiotics",
  vitamen: "vitamin",
  vitamn: "vitamin",
  bandaid: "bandage",
  bandad: "bandage",
  brushteeth: "brush",
  washhands: "wash",
  // Places, transport, outings
  libary: "library",
  librry: "library",
  supermaket: "supermarket",
  supermarkt: "supermarket",
  cafee: "cafe",
  coffeshop: "coffee",
  pedestrain: "pedestrian",
  pedestian: "pedestrian",
  trafic: "traffic",
  traficlight: "traffic",
  // Time and schedule
  yestarday: "yesterday",
  afternon: "afternoon",
  afternnon: "afternoon",
  eveining: "evening",
  evenng: "evening",
  minuts: "minutes",
  minut: "minute",
  oclock: "clock",
  // Technology and app
  keybord: "keyboard",
  keybaord: "keyboard",
  serch: "search",
  serach: "search",
  prediciton: "prediction",
  predicitng: "prediction",
  autocrrect: "autocorrect",
  autocorect: "autocorrect",
  symbo: "symbol",
  symboll: "symbol",
  foldr: "folder",
  foldre: "folder",
  settng: "settings",
  settins: "settings",
  notifcation: "notification",
  notificaton: "notification",
  // People and social
  grandad: "granddad",
  grandpa: "granddad",
  grandmum: "grandma",
  neigbour: "neighbour",
  nieghbor: "neighbour",
  classrom: "classroom",
  classromm: "classroom",
  // Actions and quick phrases
  lisen: "listen",
  listn: "listen",
  lok: "look",
  loook: "look",
  plaay: "play",
  paly: "play",
  slepe: "sleep",
  exercize: "exercise",
  exersise: "exercise",
  finsh: "finish",
  finihs: "finish",
  repeate: "repeat",
  repete: "repeat",
  explane: "explain",
  explin: "explain",
  // Question words
  whaat: "what",
  wha: "what",
  wher: "where",
  wehn: "when",
  whn: "when",
  hwo: "how",
  hoow: "how",
  whos: "who",
  // Core AAC
  ye: "yes",
  yse: "yes",
  ys: "yes",
  nno: "no",
  hlep: "help",
  hepl: "help",
  stopp: "stop",
  wiat: "wait",
  waitt: "wait",
  plase: "please",
  pleae: "please",
  thnks: "thanks",
  thankyou: "thanks",
  sorri: "sorry",
  sorrry: "sorry",
  helllo: "hello",
  helo: "hello",
  goodby: "goodbye",
  goodbey: "goodbye",
  mor: "more",
  moer: "more",
  alldone: "done",
  aldone: "done",
};

let BULK_TYPO_SEEDS: Record<string, string> = {};
let BULK_DOMAIN_WORDS: string[] = [];
let PERSONAL_DOMAIN_WORDS: string[] = [];

const EXTRA_WORDS_CORE = [
  // NDIS and care
  "ndis",
  "carer",
  "caregiver",
  "support",
  "worker",
  "supportworker",
  "participant",
  "guardian",
  "provider",
  "coordinator",
  "plan",
  "budget",
  "evidence",
  "assessment",
  "service",
  "services",
  "advocate",
  "consent",
  "respite",
  "disability",
  "disabilities",
  "accessible",
  "accommodation",
  "behaviour",
  "therapy",
  "therapist",
  "autism",
  "incident",
  "wellbeing",
  "checkin",
  // App and typing
  "keyboard",
  "search",
  "prediction",
  "autocorrect",
  "phrase",
  "symbol",
  "folder",
  "template",
  "builder",
  "settings",
  "notification",
  "privacy",
  "passcode",
  "communication",
  // Time
  "now",
  "later",
  "soon",
  "today",
  "tomorrow",
  "yesterday",
  "tonight",
  "morning",
  "afternoon",
  "evening",
  "night",
  "minute",
  "minutes",
  "calendar",
  "schedule",
  "appointment",
  "routine",
  "daily",
  "start",
  "finish",
  "again",
  "wait",
  // Meals and food
  "breakfast",
  "lunch",
  "dinner",
  "snack",
  "meal",
  "eat",
  "drink",
  "hungry",
  "thirsty",
  "water",
  "juice",
  "milk",
  "tea",
  "coffee",
  "bread",
  "fruit",
  "apple",
  "banana",
  "vegetables",
  "yogurt",
  "cereal",
  "biscuit",
  "crackers",
  "sandwich",
  "pizza",
  "noodles",
  "spaghetti",
  "chocolate",
  "dessert",
  "ice",
  "cream",
  "icecream",
  "yummy",
  "restaurant",
  "cafe",
  "kitchen",
  // Core communication
  "yes",
  "no",
  "maybe",
  "okay",
  "help",
  "stop",
  "more",
  "want",
  "please",
  "thanks",
  "thank",
  "sorry",
  "hello",
  "goodbye",
  "welcome",
  "ready",
  "done",
  "finished",
  "completed",
  "skipped",
  "reset",
  "repeat",
  "understand",
  "explain",
  // Feelings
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
  "anxious",
  "nervous",
  "worried",
  "lonely",
  "embarrassed",
  "overwhelmed",
  "stressed",
  "confused",
  "unhappy",
  // People
  "me",
  "you",
  "we",
  "they",
  "he",
  "she",
  "mum",
  "dad",
  "family",
  "friends",
  "friend",
  "teacher",
  "doctor",
  "nurse",
  "brother",
  "sister",
  "mother",
  "father",
  "grandmother",
  "grandfather",
  "grandma",
  "granddad",
  "neighbour",
  "classroom",
  "student",
  "person",
  "people",
  // Places
  "home",
  "school",
  "shop",
  "park",
  "hospital",
  "library",
  "supermarket",
  "outside",
  "inside",
  "community",
  "bedroom",
  "bathroom",
  "toilet",
  // Transport and outings
  "transport",
  "bus",
  "taxi",
  "car",
  "walk",
  "shopping",
  "visit",
  "cafe",
  // Body and health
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
  "stomach",
  "headache",
  "pain",
  "symptom",
  "symptoms",
  "allergy",
  "allergies",
  "medicine",
  "medication",
  "prescription",
  "antibiotics",
  "vitamin",
  "bandage",
  "wheelchair",
  "walker",
  "glasses",
  // Self-care
  "bath",
  "shower",
  "brush",
  "wash",
  "sleep",
  "clothes",
  "shoes",
  "hair",
  "exercise",
  // Actions
  "go",
  "come",
  "sit",
  "stand",
  "play",
  "look",
  "listen",
  "read",
  "write",
  "run",
  "jump",
  "work",
  "open",
  "close",
  "change",
  "choose",
  "bring",
  "start",
  "finish",
  "cross",
  "turn",
  // Describe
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
  "beautiful",
  "important",
  "different",
  "little",
  "early",
  "enough",
  "really",
  "very",
  // Colours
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
  // Weather
  "sunny",
  "raining",
  "windy",
  "cloudy",
  "snow",
  "umbrella",
  // Technology
  "phone",
  "tablet",
  "computer",
  "internet",
  "call",
  "music",
  "movie",
  "television",
  // Road signs and directions
  "cross",
  "traffic",
  "pedestrian",
  "danger",
  "left",
  "right",
  "around",
  // Questions
  "what",
  "where",
  "when",
  "who",
  "why",
  "how",
  "which",
  // Safety and emergency
  "safety",
  "emergency",
  "problem",
  "trouble",
  "remember",
  "forget",
  // Activities
  "swim",
  "draw",
  "dance",
  "sing",
  "game",
  "sport",
  "book",
  "garden",
  "cook",
  "ball",
  "puzzle",
  "story",
  "picture",
  // Social phrases (single tokens for fuzzy match)
  "morning",
  "night",
  "excuse",
  "later",
  "meet",
  "nice",
  "love",
  "break",
  "repeat",
  "information",
  "example",
  "answer",
  "question",
  "number",
  "button",
  "children",
  "daughter",
  "cousin",
  "someone",
  "something",
  "sometimes",
  "always",
  "never",
  "almost",
  "between",
  "before",
  "because",
  "believe",
  "better",
  "change",
  "could",
  "during",
  "each",
  "everything",
  "exactly",
  "finally",
  "first",
  "happen",
  "having",
  "house",
  "invitation",
  "necessary",
  "nothing",
  "other",
  "preferred",
  "pressure",
  "receive",
  "reminder",
  "request",
  "response",
  "separator",
  "specific",
  "suggestion",
  "temperature",
  "together",
  "through",
  "thought",
  "think",
  "thing",
  "there",
  "their",
  "these",
  "while",
  "wrong",
  "write",
  "walk",
  "voice",
  "vision",
  "speech",
  "language",
  "environment",
  "independent",
  "interested",
  "continue",
  "confirmed",
  "coming",
  "practice",
  "quick",
  "trigger",
  "type",
  "usually",
  "patient",
  "occasion",
  "message",
  "disable",
  "favourite",
  "feeling",
];

function getTypoDictionary(): Record<string, string> {
  return { ...BULK_TYPO_SEEDS, ...TYPO_DICTIONARY_CORE };
}

function getExtraWords(): string[] {
  return mergeWordList(EXTRA_WORDS_CORE, BULK_DOMAIN_WORDS);
}
const AUTOCORRECT_PHRASES_CORE = [
  "i need help",
  "i need water",
  "i feel sick",
  "i feel anxious",
  "i need a break",
  "i need the toilet",
  "please wait",
  "thank you",
];

const WORD_REGEX = /[a-z']+/gi;
const DELIMITER_REGEX = /[\s.,!?;:\n]$/;

function normaliseWord(raw: string): string {
  return raw.toLowerCase().replace(/[^a-z']/g, "");
}

function splitWords(text: string): string[] {
  return text.split(/\s+/).map(normaliseWord).filter(Boolean);
}

function buildDomainWords(): {
  words: string[];
  frequencies: Record<string, number>;
  bigrams: Set<string>;
} {
  const frequencies: Record<string, number> = {};
  const bigrams = new Set<string>();

  const bump = (word: string, weight = 1) => {
    if (!word) return;
    frequencies[word] = (frequencies[word] ?? 0) + weight;
  };

  const ingestPhrase = (phrase: string, weight = 1) => {
    const words = splitWords(phrase);
    words.forEach((w) => bump(w, weight));
    for (let i = 1; i < words.length; i += 1) {
      bigrams.add(`${words[i - 1]} ${words[i]}`);
    }
  };

  STARTER_AAC_WORDS.forEach((entry) => ingestPhrase(entry.label, 2));
  AUTOCORRECT_PHRASES_CORE.forEach((phrase) => ingestPhrase(phrase, 3));
  getExtraWords().forEach((word) => ingestPhrase(word, 2));
  PERSONAL_DOMAIN_WORDS.forEach((word) => ingestPhrase(word, 4));

  const words = Object.keys(frequencies);
  return { words, frequencies, bigrams };
}

let domainCache: ReturnType<typeof buildDomainWords> | null = null;
let wordSetCache: Set<string> | null = null;

function getDomain() {
  if (!domainCache) domainCache = buildDomainWords();
  return domainCache;
}

function getWordSet() {
  if (!wordSetCache) wordSetCache = new Set(getDomain().words);
  return wordSetCache;
}

export function warmAutoCorrectCache(): void {
  getDomain();
  getWordSet();
}

export function setAutoCorrectBulkPack(pack: {
  typoSeeds?: Record<string, string>;
  domainWords?: string[];
}): void {
  BULK_TYPO_SEEDS = pack.typoSeeds ?? {};
  BULK_DOMAIN_WORDS = pack.domainWords ?? [];
  domainCache = null;
  wordSetCache = null;
}

export function setAutoCorrectPersonalWords(words: string[]): void {
  PERSONAL_DOMAIN_WORDS = words.slice(-300);
  domainCache = null;
  wordSetCache = null;
}

const KEYBOARD_NEIGHBORS: Record<string, string[]> = {
  a: ["s", "q", "w"],
  b: ["v", "g", "h", "n"],
  c: ["x", "d", "f", "v"],
  d: ["s", "e", "r", "f", "c", "x"],
  e: ["w", "s", "d", "r"],
  f: ["d", "r", "t", "g", "v", "c"],
  g: ["f", "t", "y", "h", "b", "v"],
  h: ["g", "y", "u", "j", "n", "b"],
  i: ["u", "j", "k", "o"],
  j: ["h", "u", "i", "k", "m", "n"],
  k: ["j", "i", "o", "l", "m"],
  l: ["k", "o", "p"],
  m: ["n", "j", "k"],
  n: ["b", "h", "j", "m"],
  o: ["i", "k", "l", "p"],
  p: ["o", "l"],
  q: ["w", "a"],
  r: ["e", "d", "f", "t"],
  s: ["a", "w", "e", "d", "x", "z"],
  t: ["r", "f", "g", "y"],
  u: ["y", "h", "j", "i"],
  v: ["c", "f", "g", "b"],
  w: ["q", "a", "s", "e"],
  x: ["z", "s", "d", "c"],
  y: ["t", "g", "h", "u"],
  z: ["a", "s", "x"],
};

function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;

  const rows = a.length + 1;
  const cols = b.length + 1;
  const matrix = Array.from({ length: rows }, () => Array(cols).fill(0));

  for (let i = 0; i < rows; i += 1) matrix[i][0] = i;
  for (let j = 0; j < cols; j += 1) matrix[0][j] = j;

  for (let i = 1; i < rows; i += 1) {
    for (let j = 1; j < cols; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,
        matrix[i][j - 1] + 1,
        matrix[i - 1][j - 1] + cost,
      );
    }
  }

  return matrix[a.length][b.length];
}

function applyOriginalCasing(original: string, corrected: string): string {
  if (!original) return corrected;
  if (original === original.toUpperCase()) return corrected.toUpperCase();
  if (original[0] === original[0].toUpperCase()) {
    return corrected[0].toUpperCase() + corrected.slice(1);
  }
  return corrected;
}

function getTokenMatches(
  text: string,
): Array<{ raw: string; normalised: string; start: number; end: number }> {
  const matches: Array<{
    raw: string;
    normalised: string;
    start: number;
    end: number;
  }> = [];
  let match: RegExpExecArray | null = WORD_REGEX.exec(text);
  while (match) {
    const raw = match[0];
    const start = match.index;
    const end = start + raw.length;
    matches.push({ raw, normalised: normaliseWord(raw), start, end });
    match = WORD_REGEX.exec(text);
  }
  WORD_REGEX.lastIndex = 0;
  return matches;
}

function scoreCandidate(
  candidate: string,
  source: string,
  previous: string | null,
): number {
  const domain = getDomain();
  const distance = levenshteinDistance(source, candidate);
  const frequencyBoost = Math.min((domain.frequencies[candidate] ?? 0) / 12, 0.7);
  const contextBoost =
    previous && domain.bigrams.has(`${previous} ${candidate}`) ? 0.55 : 0;
  return distance - frequencyBoost - contextBoost;
}

function isGeneratedTypo(token: string, canonical: string): boolean {
  if (!token || !canonical) return false;
  if (token === canonical) return false;

  // Dropped character
  if (canonical.length - token.length === 1) {
    for (let i = 0; i < canonical.length; i += 1) {
      if (canonical.slice(0, i) + canonical.slice(i + 1) === token) return true;
    }
  }

  // Doubled character
  if (token.length - canonical.length === 1) {
    for (let i = 0; i < canonical.length; i += 1) {
      if (
        canonical.slice(0, i + 1) + canonical[i] + canonical.slice(i + 1) ===
        token
      ) {
        return true;
      }
    }
  }

  // Adjacent transposition
  if (token.length === canonical.length) {
    const chars = canonical.split("");
    for (let i = 0; i < chars.length - 1; i += 1) {
      [chars[i], chars[i + 1]] = [chars[i + 1], chars[i]];
      const swapped = chars.join("");
      [chars[i], chars[i + 1]] = [chars[i + 1], chars[i]];
      if (swapped === token) return true;
    }
  }

  // Keyboard-neighbor substitution
  if (token.length === canonical.length) {
    for (let i = 0; i < canonical.length; i += 1) {
      if (token[i] === canonical[i]) continue;
      const near = KEYBOARD_NEIGHBORS[canonical[i]] ?? [];
      if (
        near.includes(token[i]) &&
        token.slice(0, i) === canonical.slice(0, i) &&
        token.slice(i + 1) === canonical.slice(i + 1)
      ) {
        return true;
      }
    }
  }

  return false;
}

function getCandidates(
  token: string,
  previousWord: string | null,
  limit = 3,
): Array<{ word: string; score: number }> {
  const domain = getDomain();
  const fromDictionary = getTypoDictionary()[token];
  if (fromDictionary) {
    const primary = [
      { word: fromDictionary, score: -1 },
      ...domain.words
        .filter(
          (w) => w !== fromDictionary && w.startsWith(fromDictionary[0] ?? ""),
        )
        .slice(0, limit - 1)
        .map((w) => ({
          word: w,
          score: scoreCandidate(w, token, previousWord),
        })),
    ];
    return primary.slice(0, limit);
  }

  if (getWordSet().has(token) || token.length < 3) return [];

  const generatedVariant = domain.words
    .filter(
      (candidate) =>
        candidate &&
        candidate !== token &&
        candidate[0] === token[0] &&
        Math.abs(candidate.length - token.length) <= 1,
    )
    .find((candidate) => isGeneratedTypo(token, candidate));
  if (generatedVariant) {
    const variantResults = [{ word: generatedVariant, score: 0.5 }];
    const extras = domain.words
      .filter((w) => w !== generatedVariant && w.startsWith(generatedVariant[0] ?? ""))
      .slice(0, limit - 1)
      .map((w) => ({ word: w, score: scoreCandidate(w, token, previousWord) }));
    return [...variantResults, ...extras].slice(0, limit);
  }

  const ranked = domain.words
    .filter((candidate) => {
      if (!candidate || candidate === token) return false;
      if (Math.abs(candidate.length - token.length) > 2) return false;
      if (candidate[0] !== token[0]) return false;
      return true;
    })
    .map((candidate) => ({
      word: candidate,
      score: scoreCandidate(candidate, token, previousWord),
    }))
    .filter((entry) => entry.score <= 2.4)
    .sort((a, b) => a.score - b.score)
    .slice(0, limit);

  return ranked;
}

function shouldApply(
  best: { score: number },
  second?: { score: number },
): boolean {
  if (best.score <= 1.1) return true;
  if (best.score > 1.9) return false;
  if (!second) return true;
  return second.score - best.score >= 0.55;
}

export function applyAutoCorrectOnDelimiter(text: string): AutoCorrectResult {
  if (!text || !DELIMITER_REGEX.test(text)) {
    return { text, applied: false, replacement: null, alternatives: [] };
  }

  const matches = getTokenMatches(text);
  if (matches.length === 0) {
    return { text, applied: false, replacement: null, alternatives: [] };
  }

  const last = matches[matches.length - 1];
  const previous =
    matches.length > 1 ? matches[matches.length - 2].normalised : null;
  const candidates = getCandidates(last.normalised, previous, 4);
  if (!candidates.length) {
    return { text, applied: false, replacement: null, alternatives: [] };
  }

  const [best, second] = candidates;
  const alternatives = candidates.map((entry) => entry.word);
  if (!shouldApply(best, second)) {
    return { text, applied: false, replacement: null, alternatives };
  }

  const correctedWithCase = applyOriginalCasing(last.raw, best.word);
  const correctedText = `${text.slice(0, last.start)}${correctedWithCase}${text.slice(last.end)}`;
  return {
    text: correctedText,
    applied: correctedText !== text,
    replacement: {
      original: last.raw,
      corrected: correctedWithCase,
      start: last.start,
      end: last.start + correctedWithCase.length,
    },
    alternatives,
  };
}

export function getCorrectionAlternatives(
  word: string,
  previousWord: string | null,
  limit = 3,
): string[] {
  const token = normaliseWord(word);
  if (!token) return [];
  return getCandidates(token, previousWord, limit).map((entry) => entry.word);
}

export function getSearchCorrectedQuery(query: string): SearchCorrectionResult {
  const matches = getTokenMatches(query);
  if (!matches.length) return { correctedQuery: query, corrections: [] };

  let corrected = query;
  let cursorShift = 0;
  const corrections: Array<{ original: string; corrected: string }> = [];

  matches.forEach((token, idx) => {
    const previous = idx > 0 ? matches[idx - 1].normalised : null;
    const candidates = getCandidates(token.normalised, previous, 2);
    if (!candidates.length) return;
    const candidate = candidates[0];
    if (!shouldApply(candidate, candidates[1])) return;
    if (candidate.word === token.normalised) return;

    const start = token.start + cursorShift;
    const end = token.end + cursorShift;
    corrected = `${corrected.slice(0, start)}${candidate.word}${corrected.slice(end)}`;
    cursorShift += candidate.word.length - (token.end - token.start);
    corrections.push({ original: token.raw, corrected: candidate.word });
  });

  return { correctedQuery: corrected, corrections };
}
