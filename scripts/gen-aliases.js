/**
 * scripts/gen-aliases.js
 * Generates a comprehensive aac-symbol-aliases.json that maps natural-language
 * phrases (what AAC users say/type) → Mulberry symbol IDs.
 *
 * Run: node scripts/gen-aliases.js
 */

const fs = require('fs');
const path = require('path');

const catalogue = JSON.parse(
  fs.readFileSync(path.join(__dirname, '../assets/mulberry/mulberry-catalogue.json'), 'utf8')
);

const symbols = catalogue.symbols; // 2,949 entries

// ────────────────────────────────────────────────────────────────────────────
// HELPERS
// ────────────────────────────────────────────────────────────────────────────

function norm(s) { return s.toLowerCase().trim().replace(/\s+/g, ' '); }

// Strip trailing number + optional gender suffix: "afraid_lady" → "afraid"
function stripVariant(id) {
  return id
    .replace(/_[12][ab]?$/g, '')
    .replace(/_lady$|_man$|_female$|_male$|_girl$|_boy$|_woman$|_child$/, '')
    .replace(/,_to$/, '')
    .replace(/_+$/, '');
}

// Underscore id → human phrase: "wash_hands_,_to" → "wash hands"
function idToPhrase(id) {
  return id.replace(/_,_to$/, '').replace(/_/g, ' ').trim();
}

// Build preferred symbol ID map: prefer lady > man > 1a > 1b > base
function buildPreferred(symbols) {
  const groups = new Map();
  for (const sym of symbols) {
    const base = stripVariant(sym.id);
    if (!groups.has(base)) groups.set(base, []);
    groups.get(base).push(sym);
  }
  const preferred = new Map();
  for (const [base, group] of groups) {
    const order = ['lady', 'woman', 'female', '1a', '1', '_a', 'base'];
    let best = group[0];
    for (const o of order) {
      const found = group.find(s => s.id.includes(o));
      if (found) { best = found; break; }
    }
    // Pick shortest id (most generic)
    group.sort((a, b) => a.id.length - b.id.length);
    preferred.set(base, group[0].id);
  }
  return preferred;
}

const preferred = buildPreferred(symbols);
const byId = new Map(symbols.map(s => [s.id, s]));
const byLabel = new Map();
for (const s of symbols) {
  const k = norm(s.label);
  if (!byLabel.has(k)) byLabel.set(k, s.id);
}

// ────────────────────────────────────────────────────────────────────────────
// MANUAL / CURATED aliases (human-authored, high quality)
// ────────────────────────────────────────────────────────────────────────────

const MANUAL = {
  // Core communication
  "yes": "good", "yep": "good", "yeah": "good", "yup": "good",
  "no": "mistake_no_wrong", "nope": "mistake_no_wrong", "nah": "mistake_no_wrong",
  "not": "mistake_no_wrong", "don't": "mistake_no_wrong",
  "stop": "no_class", "stop it": "no_class", "stop that": "no_class",
  "done": "finish", "finished": "finish", "all done": "finish", "all finished": "finish",
  "want": "want_,_to", "wants": "want_,_to", "wanted": "want_,_to",
  "i want": "want_,_to", "i'd like": "want_,_to", "would like": "want_,_to",
  "don't want": "mistake_no_wrong", "do not want": "mistake_no_wrong",
  "please": "ask_,_to", "more please": "ask_,_to", "toilet please": "ask_,_to",
  "thank you": "good", "thanks": "good", "thank you very much": "good",
  "sorry": "mistake_no_wrong", "excuse me": "mistake_no_wrong",
  "help me": "help_,_to", "help": "help_,_to", "need help": "help_,_to",
  "i need help": "help_,_to", "assistance": "help_,_to",
  "can you help": "help_,_to", "i need": "want_,_to",

  // Greetings
  "hello": "hello_hi", "hi": "hello_hi", "hey": "hello_hi",
  "bye": "bye", "goodbye": "bye", "see you": "bye", "see you later": "bye",
  "good morning": "morning", "good afternoon": "afternoon",
  "good evening": "evening", "good night": "good_night",
  "welcome": "hello_hi", "nice to meet you": "hello_hi",

  // Pain / health
  "hurt": "headache", "hurts": "headache", "i hurt": "headache", "it hurts": "headache",
  "pain": "stomach_ache", "painful": "stomach_ache", "in pain": "stomach_ache",
  "ow": "itch", "ouch": "itch",
  "sore": "back_ache", "sore body": "back_ache",
  "tummy ache": "stomach_ache", "stomach ache": "stomach_ache", "tummy hurts": "stomach_ache",
  "head hurts": "headache", "headache": "headache",
  "toothache": "toothache", "tooth hurts": "toothache",
  "sick": "sneeze_cold", "unwell": "sneeze_cold", "ill": "sneeze_cold",
  "not well": "sneeze_cold", "feeling sick": "sneeze_cold", "i feel sick": "sneeze_cold",
  "itchy": "itch", "rash": "rash", "cut": "cut", "bleeding": "cut",
  "bruise": "broken_bone", "broken": "broken_bone", "broken bone": "broken_bone",
  "burn": "burn", "burned": "burn", "fell": "broken_bone", "fallen": "broken_bone",
  "injury": "broken_bone", "injured": "broken_bone",
  "dizzy": "dizzy", "nauseous": "sick", "nausea": "sick",
  "vomit": "sick", "throw up": "sick", "throwing up": "sick",
  "fever": "thermometer", "temperature": "thermometer", "hot body": "thermometer",
  "swollen": "rash", "swelling": "rash",
  "constipated": "toilet", "constipation": "toilet",
  "diarrhoea": "toilet", "diarrhea": "toilet",
  "coughing": "sneeze_cold", "cough": "sneeze_cold",
  "runny nose": "sneeze_cold", "blocked nose": "sneeze_cold",
  "sneeze": "sneeze_cold", "sneezing": "sneeze_cold",
  "asthma": "inhaler", "breathing problem": "inhaler",

  // Emotions
  "happy": "happy_lady", "happiness": "happy_lady", "joyful": "happy_lady", "cheerful": "happy_lady",
  "sad": "sad_lady", "unhappy": "sad_lady", "upset": "sad_lady", "miserable": "sad_lady",
  "angry": "angry_lady", "anger": "angry_lady", "mad": "angry_lady",
  "frustrated": "angry_lady", "frustrating": "angry_lady",
  "scared": "afraid_lady", "afraid": "afraid_lady", "frightened": "afraid_lady",
  "fear": "afraid_lady", "terrified": "afraid_lady",
  "worried": "worried_lady", "anxious": "worried_lady", "nervous": "worried_lady",
  "anxiety": "worried_lady", "stress": "worried_lady", "stressed": "worried_lady",
  "confused": "confused_lady", "don't understand": "confused_lady",
  "don't know": "confused_lady", "not sure": "confused_lady",
  "excited": "excited_lady", "excited!": "excited_lady", "so excited": "excited_lady",
  "tired": "sleep_female_,_to", "sleepy": "sleep_female_,_to", "exhausted": "sleep_female_,_to",
  "laugh": "laughing_lady", "laughing": "laughing_lady", "funny": "laughing_lady",
  "jealous": "jealous_lady", "disgusted": "disgusted_lady", "gross": "disgusted_lady",
  "surprised": "surprised_lady", "shocked": "surprised_lady",
  "calm": "serene_lady", "relaxed": "serene_lady", "peaceful": "serene_lady",
  "bored": "face_neutral_3", "okay": "face_neutral_3", "ok": "face_neutral_3",
  "fine": "good", "great": "good", "wonderful": "good", "brilliant": "good",
  "bad": "bad", "terrible": "bad", "awful": "bad",
  "love": "heart_shape", "i love you": "heart_shape", "loving": "heart_shape",
  "proud": "celebrate_1_,_to", "pride": "celebrate_1_,_to",
  "embarrassed": "face_neutral_3", "shy": "afraid_lady",
  "lonely": "alone", "alone": "alone",
  "hopeful": "happy_lady", "grateful": "good",
  "grumpy": "angry_lady", "cross": "angry_lady",
  "interested": "excited_lady", "curious": "confused_lady",

  // Eating / food / drink
  "eat": "eat_,_to", "eating": "eat_,_to", "food": "eat_,_to", "hungry": "hungry",
  "hunger": "hungry", "starving": "hungry",
  "drink": "drink", "drinking": "drink", "thirsty": "thirsty",
  "water": "drink", "want water": "drink",
  "juice": "orange_juice", "orange juice": "orange_juice",
  "apple juice": "apple_juice",
  "milk": "milk", "milky": "milk",
  "snack": "biscuit_chocolate_chip", "biscuit": "biscuit_chocolate_chip",
  "yummy": "good", "delicious": "good", "tasty": "good", "yuck": "bad",
  "fruit": "apple",
  "apple": "apple", "apples": "apple",
  "banana": "banana", "bananas": "banana",
  "orange": "orange_colour",
  "bread": "bread_roll", "bread roll": "bread_roll",
  "biscuits": "biscuit_chocolate_chip", "cookie": "biscuit_chocolate_chip", "cookies": "biscuit_chocolate_chip",
  "dinner": "eat_,_to", "lunch": "eat_,_to", "breakfast": "eat_,_to", "meal": "eat_,_to",
  "supper": "eat_,_to",
  "sandwich": "sandwich", "sanger": "sandwich",
  "pasta": "pasta", "spaghetti": "pasta", "noodles": "pasta",
  "rice": "rice", "salad": "salad",
  "pizza": "pizza", "chips": "chips_crisps", "crisps": "chips_crisps",
  "ice cream": "ice_cream", "icecream": "ice_cream", "gelato": "ice_cream",
  "chocolate": "chocolate", "choccy": "chocolate",
  "coffee": "coffee", "tea": "tea", "soup": "soup",
  "cheese": "cheese", "egg": "egg", "eggs": "egg",
  "toast": "toast", "cereal": "cereal",
  "yoghurt": "yoghurt", "yogurt": "yoghurt",
  "cake": "cake", "sweets": "sweets",
  "dessert": "cake", "pudding": "cake",
  "burger": "burger", "hot dog": "hot_dog", "chicken": "chicken_leg",
  "fish": "fish", "fish and chips": "fish_and_chips",
  "ham": "ham", "bacon": "bacon",
  "peas": "peas", "carrots": "carrots", "potato": "potato", "potatoes": "potato",
  "tomato": "tomato", "tomatoes": "tomato",
  "lettuce": "lettuce", "cucumber": "cucumber",
  "onion": "onion", "garlic": "garlic",
  "mushroom": "mushroom", "mushrooms": "mushroom",
  "strawberry": "strawberry", "strawberries": "strawberry",
  "grapes": "grapes", "grape": "grapes",
  "pear": "pear", "mango": "mango", "melon": "melon",
  "pineapple": "pineapple", "kiwi": "kiwi_fruit",
  "hot chocolate": "hot_chocolate", "milkshake": "milkshake",
  "lemonade": "lemonade", "smoothie": "smoothie",
  "sugar": "sugar", "salt": "salt", "butter": "butter",
  "jam": "jam", "honey": "honey",
  "crisp": "chips_crisps", "popcorn": "popcorn",
  "donut": "doughnut", "doughnut": "doughnut",
  "muffin": "muffin", "pancake": "pancake", "pancakes": "pancake",
  "waffle": "waffle", "waffles": "waffle",

  // Toilet / hygiene
  "toilet": "toilet", "bathroom": "toilet", "loo": "toilet",
  "need toilet": "toilet", "need the bathroom": "toilet",
  "wee": "toilet", "pee": "toilet", "poo": "toilet", "poop": "toilet",
  "wash": "wash_hands_,_to", "wash hands": "wash_hands_,_to",
  "brush teeth": "brush_teeth_,_to", "teeth": "brush_teeth_,_to",
  "shower": "shower", "have a shower": "shower",
  "bath": "bathe_,_to", "have a bath": "bathe_,_to", "bathing": "bathe_,_to",
  "hair": "hairbrush", "brush hair": "hairbrush", "comb hair": "hairbrush",
  "deodorant": "deodorant", "perfume": "perfume",
  "shampoo": "shampoo", "conditioner": "conditioner",
  "soap": "soap", "toothpaste": "toothpaste", "toothbrush": "toothbrush",
  "floss": "floss_dental",
  "makeup": "make_up", "lipstick": "lipstick", "nail polish": "nail_varnish",
  "mirror": "mirror", "comb": "comb",
  "razor": "razor", "shave": "razor", "shaving": "razor",
  "toilet paper": "toilet_paper", "towel": "towel",

  // Sleep / rest
  "sleep": "sleep_female_,_to", "sleeping": "sleep_female_,_to",
  "bed": "bed_time", "bedtime": "bed_time", "bedroom": "bed_time",
  "night": "night", "tonight": "night",
  "nap": "sleep_female_,_to", "have a nap": "sleep_female_,_to",
  "rest": "rest_,_to", "relax": "rest_,_to", "relaxing": "rest_,_to",
  "duvet": "duvet", "pillow": "pillow", "blanket": "blanket",

  // Movement / actions / verbs
  "go": "go_,_to", "going": "go_,_to", "went": "go_,_to",
  "walk": "walk_,_to", "walking": "walk_,_to", "walked": "walk_,_to",
  "run": "run_,_to", "running": "run_,_to", "ran": "run_,_to",
  "sit": "sit_,_to", "sitting": "sit_,_to", "sat": "sit_,_to",
  "stand": "stand_,_to", "standing": "stand_,_to", "stood": "stand_,_to",
  "come": "come_,_to", "coming": "come_,_to", "came": "come_,_to",
  "play": "play_,_to", "playing": "play_,_to", "played": "play_,_to",
  "jump": "jump_,_to", "jumping": "jump_,_to",
  "open": "open_,_to", "opening": "open_,_to", "opened": "open_,_to",
  "close": "close_,_to", "closing": "close_,_to", "closed": "close_,_to",
  "listen": "communication_aid_listen_to_me", "hear": "communication_aid_listen_to_me",
  "look": "look_,_to", "looking": "look_,_to",
  "read": "read_,_to", "reading": "read_,_to",
  "write": "write_,_to", "writing": "write_,_to",
  "work": "work_,_to", "working": "work_,_to",
  "start": "begin_start", "begin": "begin_start", "beginning": "begin_start",
  "swim": "swim_,_to", "swimming": "swim_,_to",
  "draw": "draw_,_to", "drawing": "draw_,_to",
  "paint": "paint_,_to", "painting": "paint_,_to",
  "dance": "dance_,_to", "dancing": "dance_,_to",
  "sing": "sing_,_to", "singing": "sing_,_to",
  "exercise": "exercise", "sport": "sport",
  "cook": "cook_,_to", "cooking": "cook_,_to",
  "bake": "cook_,_to", "baking": "cook_,_to",
  "clean": "clean_dishes", "cleaning": "clean_dishes",
  "tidy": "clean_dishes", "tidying": "clean_dishes",
  "cry": "cry_,_to", "crying": "cry_,_to", "cried": "cry_,_to",
  "smile": "smile_,_to", "smiling": "smile_,_to",
  "hug": "hug_,_to", "hugging": "hug_,_to",
  "kiss": "kiss_,_to", "kissing": "kiss_,_to",
  "wave": "wave_,_to", "waving": "wave_,_to",
  "clap": "clap_,_to", "clapping": "clap_,_to",
  "wait": "wait_,_to", "waiting": "wait_,_to",
  "climb": "climb_,_to", "climbing": "climb_,_to",
  "drive": "drive_,_to", "driving": "drive_,_to",
  "ride": "ride_,_to", "riding": "ride_,_to",
  "carry": "carry_,_to", "carrying": "carry_,_to",
  "give": "give_,_to", "giving": "give_,_to",
  "take": "take_,_to", "taking": "take_,_to",
  "put": "put_,_to", "putting": "put_,_to",
  "push": "push_,_to", "pushing": "push_,_to",
  "pull": "pull_,_to", "pulling": "pull_,_to",
  "throw": "throw_,_to", "throwing": "throw_,_to",
  "catch": "catch_,_to", "catching": "catch_,_to",
  "kick": "kick_,_to", "kicking": "kick_,_to",
  "hit": "hit_,_to", "hitting": "hit_,_to",
  "turn": "turn_,_to", "turning": "turn_,_to",
  "turn off": "finish", "turn on": "begin_start",
  "switch on": "begin_start", "switch off": "finish",
  "find": "find_,_to", "finding": "find_,_to",
  "choose": "choose_,_to", "choosing": "choose_,_to",
  "buy": "shop", "buying": "shop",
  "pay": "money", "paying": "money",
  "pour": "pour_,_to", "pouring": "pour_,_to",
  "cut food": "cut_,_to", "cutting food": "cut_,_to",
  "make": "make_,_to", "making": "make_,_to",
  "fix": "fix_,_to", "fixing": "fix_,_to",
  "build": "build_,_to", "building something": "build_,_to",
  "dig": "dig_,_to", "digging": "dig_,_to",
  "water plants": "water_plants_,_to",
  "plant": "plant_,_to", "planting": "plant_,_to",
  "brush": "hairbrush",
  "measure": "measure_,_to", "measuring": "measure_,_to",
  "count": "count_,_to", "counting": "count_,_to",
  "sort": "sort_,_to", "sorting": "sort_,_to",
  "share": "share_,_to", "sharing": "share_,_to",
  "talk": "talk_,_to", "talking": "talk_,_to",
  "think": "think_,_to", "thinking": "think_,_to",
  "watch": "watch_,_to", "watching": "watch_,_to",
  "see": "look_,_to", "seeing": "look_,_to",
  "touch": "touch_,_to", "touching": "touch_,_to",
  "smell": "smell_,_to", "smelling": "smell_,_to",
  "taste": "taste_,_to", "tasting": "taste_,_to",
  "point": "point_,_to", "pointing": "point_,_to",
  "ask": "ask_,_to", "asking": "ask_,_to",
  "tell": "tell_,_to", "telling": "tell_,_to",
  "show": "show_,_to", "showing": "show_,_to",
  "help with": "help_,_to",
  "tie": "tie_,_to", "tying": "tie_,_to",
  "zip": "zip_,_to", "button": "button_clothing_,_to",
  "dress myself": "dress_,_to", "get dressed": "dress_,_to", "dressing": "dress_,_to",
  "undress": "undress_,_to",
  "fold": "fold_,_to", "folding": "fold_,_to",
  "brush teeth to": "brush_teeth_,_to",
  "charge": "charge_,_to", "charging": "charge_,_to",
  "download": "computer", "upload": "computer",
  "print": "print_,_to", "printing": "print_,_to",
  "copy": "copy_,_to", "copying": "copy_,_to",
  "draw picture": "draw_,_to",
  "colour in": "colour_in_,_to", "colouring": "colour_in_,_to",
  "cut": "cut", "stick": "glue_stick",
  "glue": "glue_stick", "sticking": "glue_stick",
  "blow": "blow_,_to", "blowing": "blow_,_to",
  "fill": "fill_,_to", "filling": "fill_,_to",
  "empty": "empty_,_to", "emptying": "empty_,_to",
  "open door": "open_,_to", "close door": "close_,_to",
  "knock": "knock_,_to", "knocking": "knock_,_to",
  "ring bell": "ring_,_to",
  "phone someone": "telephone", "call someone": "telephone",
  "text someone": "telephone", "message": "telephone",
  "video call": "telephone",
  "pay attention": "communication_aid_listen_to_me",

  // People
  "i": "point_,_to", "me": "point_,_to", "my": "point_,_to",
  "you": "point_,_to", "your": "point_,_to",
  "we": "group_work", "us": "group_work", "our": "group_work",
  "they": "group_work", "them": "group_work", "their": "group_work",
  "he": "man_-_face", "him": "man_-_face", "his": "man_-_face",
  "she": "lady_-_face", "her": "lady_-_face", "hers": "lady_-_face",
  "mum": "mum_parent", "mummy": "mum_parent", "mom": "mum_parent", "mother": "mum_parent",
  "dad": "dad_parent", "daddy": "dad_parent", "father": "dad_parent",
  "parents": "family", "family": "family",
  "baby": "baby", "infant": "baby",
  "child": "child", "kid": "child", "children": "child", "kids": "child",
  "boy": "boy", "girl": "girl",
  "man": "man_-_face", "woman": "lady_-_face",
  "person": "man_-_face", "people": "group_work",
  "friend": "group_work", "friends": "group_work", "mate": "group_work",
  "teacher": "teacher_1a", "teachers": "teacher_1a",
  "doctor": "doctor_1a", "dr": "doctor_1a",
  "nurse": "nurse_1a", "nurses": "nurse_1a",
  "dentist": "dentist_1a", "dentists": "dentist_1a",
  "support worker": "support_worker",
  "carer": "carer", "caregiver": "carer",
  "therapist": "therapist", "physio": "physiotherapist",
  "police": "police_1a", "police officer": "police_1a",
  "firefighter": "fire_fighter_1a", "fireman": "fire_fighter_1a",
  "paramedic": "paramedic_1a", "ambulance person": "paramedic_1a",
  "driver": "driver_1a", "bus driver": "driver_1a",
  "chef": "chef_1a", "cook person": "chef_1a",
  "builder": "builder_1a", "plumber": "plumber_1a",
  "electrician": "electrician_1a",
  "hairdresser": "hairdresser_1a", "barber": "hairdresser_1a",
  "librarian": "librarian_1a",
  "shop assistant": "shop_assistant_1a",
  "receptionist": "receptionist_1a",
  "priest": "priest_1a", "vicar": "priest_1a", "pastor": "priest_1a",
  "sister": "sister", "brother": "brother", "sibling": "sibling",
  "grandma": "grand_mum", "grandmother": "grand_mum", "nan": "grand_mum", "nana": "grand_mum",
  "grandpa": "grand_dad", "grandfather": "grand_dad", "gramps": "grand_dad", "pop": "grand_dad",
  "uncle": "uncle", "aunt": "aunt", "auntie": "aunt",
  "cousin": "cousin", "nephew": "nephew", "niece": "niece",
  "neighbour": "neighbour",
  "stranger": "stranger",
  "this": "point_,_to", "that": "point_,_to", "here": "near", "there": "away",
  "where": "point_,_to",

  // Places
  "home": "house", "my house": "house", "house": "house", "my home": "house",
  "school": "school_1", "classroom": "school_1",
  "shop": "shop", "shops": "shop", "shopping": "shop",
  "park": "park_,_to", "playground": "playground_equipment",
  "hospital": "ambulance", "clinic": "ambulance",
  "outside": "out", "outdoors": "out", "outside please": "out",
  "inside": "in", "indoors": "in",
  "car": "car", "my car": "car",
  "bus": "bus", "on the bus": "bus",
  "train": "train",
  "kitchen": "cooker", "cooking area": "cooker",
  "living room": "house", "lounge": "house",
  "garden": "garden", "yard": "garden",
  "library": "library",
  "cinema": "cinema", "movies": "cinema", "movie theatre": "cinema",
  "pool": "swim_,_to", "swimming pool": "swim_,_to",
  "gym": "exercise",
  "church": "church", "mosque": "mosque", "temple": "temple",
  "supermarket": "shop", "grocery store": "shop",
  "pharmacy": "shop", "chemist": "shop",
  "bank": "money", "atm": "money",
  "restaurant": "eat_,_to", "cafe": "coffee", "coffee shop": "coffee",
  "dentist office": "dentist_1a",
  "doctors surgery": "doctor_1a", "gp": "doctor_1a",
  "vet": "vet_1a",
  "zoo": "zoo", "farm": "farm",
  "beach": "beach", "sea": "sea",
  "forest": "forest", "woods": "forest",
  "mountain": "mountain",
  "airport": "aeroplane", "plane": "aeroplane",
  "holiday": "holiday", "vacation": "holiday",
  "camping": "camping",
  "hotel": "hotel",
  "bedroom": "bed_time", "bathroom home": "toilet", "kitchen home": "cooker",

  // Body
  "tummy": "stomach", "stomach": "stomach", "belly": "stomach",
  "head": "head", "hair body": "hairbrush",
  "face": "face_neutral_3",
  "eye": "eye", "eyes": "eyes",
  "ear": "ear", "ears": "ear",
  "nose": "nosey_cup",
  "mouth": "mouth", "lips": "mouth",
  "teeth": "brush_teeth_,_to", "tooth": "toothache",
  "tongue": "tongue",
  "neck": "neck",
  "shoulder": "shoulder", "arm": "arm", "elbow": "elbow",
  "hand": "hand_bag", "hands": "hand_bag", "finger": "finger", "fingers": "finger",
  "thumb": "thumb_up",
  "leg": "leg", "legs": "leg",
  "knee": "knee", "ankle": "ankle", "foot": "foot", "feet": "foot",
  "toe": "toe", "toes": "toe",
  "back": "back", "chest": "chest", "heart body": "heart_shape",
  "tummy body": "stomach", "bottom": "bottom", "bum": "bottom",
  "skin": "skin",
  "brain": "brain", "blood": "blood",
  "bone": "broken_bone",
  "muscle": "muscle",
  "lung": "lung", "lungs": "lung",
  "throat": "throat",

  // Clothes
  "clothes": "coat", "clothing": "coat", "getting dressed": "coat",
  "dress clothing": "dress", "shirt": "t-shirt", "t-shirt": "t-shirt",
  "pants": "trousers", "trousers": "trousers", "jeans": "jeans",
  "shorts": "shorts", "skirt": "skirt",
  "shoes": "clean_shoes_,_to", "boots": "boots", "slippers": "slippers",
  "hat": "hat", "cap": "hat", "beanie": "hat",
  "jacket": "coat", "coat clothing": "coat",
  "jumper": "jumper", "sweater": "jumper", "hoodie": "hoodie",
  "glasses": "glasses", "sunglasses": "sunglasses",
  "socks": "socks", "underwear": "underwear", "knickers": "underwear", "boxers": "underwear",
  "bra": "bra", "swimsuit": "swimsuit", "bikini": "swimsuit",
  "pyjamas": "pyjamas", "pjs": "pyjamas", "nightgown": "pyjamas",
  "uniform": "uniform", "apron clothing": "apron",
  "gloves": "gloves", "mittens": "gloves",
  "scarf": "scarf", "tie clothing": "tie",
  "belt": "belt", "bag": "bag", "backpack": "rucksack", "rucksack": "rucksack",
  "handbag": "hand_bag", "purse": "hand_bag",
  "necklace": "necklace", "earrings": "earring", "bracelet": "bracelet",
  "ring": "ring",

  // Objects / electronics
  "phone": "telephone", "telephone": "telephone", "call": "telephone",
  "mobile": "telephone", "mobile phone": "telephone", "smartphone": "telephone",
  "tablet device": "tablets", "ipad": "tablets",
  "computer": "computer", "laptop": "computer", "pc": "computer",
  "tv": "television_watching", "television": "television_watching", "watch tv": "television_watching",
  "movie": "cinema", "film": "cinema",
  "music": "music", "listen to music": "music", "song": "music",
  "headphones": "headphones", "earphones": "headphones",
  "speaker": "speaker", "radio": "radio",
  "camera": "camera", "photo": "camera", "picture": "camera",
  "internet": "computer", "app": "computer", "wifi": "computer",
  "book": "book", "books": "book",
  "newspaper": "newspaper", "magazine": "magazine",
  "pen": "pen", "pencil": "pencil", "ruler": "ruler",
  "scissors": "scissors", "glue stick": "glue_stick",
  "paper": "paper",
  "envelope": "envelope", "letter mail": "letter",
  "clock": "clock", "watch device": "watch",
  "alarm": "alarm_clock", "alarm clock": "alarm_clock",
  "calendar": "calendar",
  "money": "money", "coins": "money", "cash": "money",
  "wallet": "purse_wallet",
  "key": "key", "keys": "key",
  "lock": "padlock", "padlock": "padlock",
  "torch": "torch", "flashlight": "torch",
  "candle": "candle",
  "lamp": "lamp",
  "chair": "chair", "chairs": "chair",
  "table": "table", "desk": "table",
  "bed furniture": "bed_time",
  "sofa": "sofa", "couch": "sofa",
  "shelf": "shelf", "shelves": "shelf",
  "cupboard": "cupboard",
  "fridge": "fridge", "refrigerator": "fridge",
  "cooker stove": "cooker", "oven": "oven",
  "microwave": "microwave",
  "toaster": "toaster",
  "kettle": "kettle",
  "dishwasher": "dishwasher",
  "washing machine": "washing_machine",
  "dryer": "dryer",
  "vacuum": "vacuum_cleaner", "hoover": "vacuum_cleaner",
  "mop": "mop", "broom": "broom",
  "bin": "bin", "rubbish bin": "bin", "trash": "bin",
  "recycling": "recycle",
  "door": "door", "window": "window",
  "stairs": "stairs", "lift": "lift",
  "garden tools": "garden",
  "lawnmower": "lawn_mower",
  "spade": "spade", "shovel": "spade",
  "watering can": "watering_can",
  "hammer": "hammer",
  "screwdriver": "screwdriver",
  "saw": "saw",
  "paint brush tool": "paint_brush",
  "syringe": "syringe_,_to",
  "stethoscope": "stethoscope",
  "wheelchair": "wheelchair",
  "crutches": "crutch", "crutch": "crutch",
  "walking frame": "zimmer_frame", "frame": "zimmer_frame", "zimmer": "zimmer_frame",
  "hearing aid": "hearing_aid",
  "glasses prescription": "glasses",

  // Time
  "morning": "morning", "good morning": "morning",
  "afternoon": "afternoon",
  "evening": "evening",
  "night time": "night",
  "today": "today",
  "tomorrow": "tomorrow",
  "yesterday": "yesterday",
  "now": "now", "right now": "now",
  "later": "wait_,_to", "soon": "now",
  "week": "week", "month": "month", "year": "year",
  "monday": "monday", "tuesday": "tuesday", "wednesday": "wednesday",
  "thursday": "thursday", "friday": "friday",
  "saturday": "saturday", "sunday": "sunday",
  "weekend": "weekend",
  "birthday": "birthday_cake", "birthday cake": "birthday_cake",
  "holiday": "holiday",
  "christmas": "christmas", "xmas": "christmas",
  "easter": "easter_egg",
  "halloween": "halloween",
  "new year": "new_year",
  "what time": "time_what_time_is_it",
  "time": "time_what_time_is_it",

  // Descriptors
  "big": "big_wheel", "large": "big_wheel", "huge": "big_wheel",
  "small": "little", "little": "little", "tiny": "little",
  "hot": "hot", "warm": "hot",
  "cold": "drink_cold_2", "cold weather": "drink_cold_2", "freezing": "drink_cold_2",
  "fast": "fast_2", "quick": "fast_2", "quickly": "fast_2",
  "slow": "bad", "slowly": "bad",
  "new": "new_document",
  "old": "old_object",
  "dirty": "dirty", "messy": "dirty",
  "loud": "loud", "noisy": "loud",
  "quiet": "quiet", "quiet time": "quiet",
  "full": "more", "empty thing": "empty_,_to",
  "hard": "hard", "soft": "soft",
  "heavy": "heavy", "light weight": "light",
  "wet": "wet", "dry": "dry",
  "sharp": "sharp", "smooth": "smooth",
  "rough": "rough", "flat": "flat",
  "round": "circle", "straight": "straight",
  "near": "near", "close to": "near", "far": "away", "away": "away",
  "in": "in", "out": "out", "on": "on", "off": "off",
  "up": "up", "down": "down", "left": "left", "right direction": "right",
  "under": "under", "over": "over", "above": "above", "below": "below",
  "beside": "beside", "between": "between", "behind": "behind", "in front": "in_front",
  "inside thing": "in", "outside thing": "out",
  "same": "same", "different": "different",
  "correct": "good", "wrong": "mistake_no_wrong",
  "finished": "finish", "not yet": "wait_,_to", "almost": "near",
  "first": "begin_start", "next": "next", "last": "finish",
  "more": "more", "again": "more", "another": "more",
  "less": "little", "enough": "finish",
  "too much": "more", "too little": "little",
  "all": "more", "some": "little", "none": "mistake_no_wrong",
  "yes please": "ask_,_to", "no thank you": "mistake_no_wrong",
  "hurry": "fast_2", "hurry up": "fast_2",

  // Colours
  "red": "red_car", "redish": "red_car",
  "blue": "blue", "light blue": "blue",
  "green": "green", "dark green": "green",
  "yellow": "yellow", "golden": "yellow",
  "orange colour": "orange_colour",
  "purple": "purple", "violet": "purple",
  "pink": "pink", "rose": "pink",
  "black": "black", "dark": "black",
  "white": "white", "light": "white",
  "brown": "brown", "tan": "brown",
  "grey": "grey", "gray": "grey",
  "colour": "colour", "color": "colour", "colours": "colour",
  "rainbow": "rainbow",

  // Weather
  "sunny": "sun", "sun": "sun", "sunshine": "sun",
  "raining": "rain", "rain": "rain", "rainy": "rain",
  "windy": "wind", "wind": "wind",
  "cloudy": "cloud", "cloud": "cloud",
  "snow": "snow", "snowing": "snow", "snowy": "snow",
  "weather": "sun", "umbrella": "umbrella",
  "thunder": "thunder", "lightning": "lightning",
  "foggy": "fog", "fog": "fog",
  "hail": "hail", "hailing": "hail",
  "hot weather": "sun", "cold weather outside": "snow",
  "storm": "thunder",

  // Animals
  "cat": "cat", "cats": "cat", "kitten": "cat", "kitty": "cat",
  "dog": "dog", "dogs": "dog", "puppy": "dog",
  "rabbit": "rabbit", "bunny": "rabbit",
  "bird": "bird", "birds": "bird",
  "horse": "horse", "pony": "horse",
  "cow": "cow", "cows": "cow",
  "pig": "pig", "piglet": "pig",
  "sheep": "sheep", "lamb": "sheep",
  "chicken animal": "chicken", "hen": "chicken", "chick": "chicken",
  "duck": "duck", "ducks": "duck",
  "goat": "goat",
  "donkey": "donkey",
  "mouse": "mouse_animal", "mice": "mouse_animal",
  "rat": "rat",
  "hamster": "hamster", "guinea pig": "guinea_pig",
  "goldfish": "goldfish", "fish pet": "goldfish",
  "snake": "snake",
  "frog": "frog",
  "turtle": "tortoise", "tortoise": "tortoise",
  "lion": "lion", "tiger": "tiger", "elephant": "elephant",
  "monkey": "monkey", "giraffe": "giraffe", "zebra": "zebra",
  "bear": "bear", "polar bear": "polar_bear",
  "penguin": "penguin",
  "crocodile": "crocodile", "alligator": "crocodile",
  "shark": "shark", "dolphin": "dolphin",
  "whale": "whale",
  "butterfly": "butterfly", "bee": "bee",
  "ant animal": "ant", "spider": "spider",
  "fly insect": "fly",
  "ladybird": "ladybird", "ladybug": "ladybird",
  "pet": "cat", "animal": "dog", "animals": "dog",

  // Nature
  "tree": "tree", "trees": "tree",
  "flower": "flower", "flowers": "flower", "rose flower": "rose",
  "grass": "grass",
  "leaf": "leaf", "leaves": "leaf",
  "sun nature": "sun", "moon": "moon", "stars": "star",
  "earth": "earth", "world": "earth",
  "sky": "sun", "rainbow nature": "rainbow",

  // Numbers
  "0": "0", "zero": "0",
  "1": "1", "one": "1",
  "2": "2", "two": "2",
  "3": "3", "three": "3",
  "4": "4", "four": "4",
  "5": "5", "five": "5",
  "6": "6", "six": "6",
  "7": "7", "seven": "7",
  "8": "8", "eight": "8",
  "9": "9", "nine": "9",
  "10": "10", "ten": "10",
  "add": "add", "plus": "add",
  "minus": "minus", "subtract": "minus",
  "multiply": "multiply", "times": "multiply",
  "divide": "divide",
  "equals": "equals",
  "number": "number_symbol",
  "percent": "percent",
  "count numbers": "count_,_to",
  "how many": "number_symbol",
  "how much": "money",
  "alphabet": "A", "letter": "A",

  // Questions
  "who": "who", "what": "what", "when": "when", "where question": "where",
  "why": "why", "how": "how", "which": "which",
  "question": "ask_,_to",

  // NDIS / Support
  "support": "support_worker", "ndis": "support_worker",
  "plan": "support_worker",
  "funding": "money",
  "care": "carer",
  "goals": "work_,_to",
  "independence": "work_,_to",
  "community": "group_work",

  // Activities / leisure
  "game": "game", "board game": "game",
  "ball": "ball",
  "football": "ball", "soccer": "ball",
  "basketball": "basketball",
  "tennis": "tennis_racket",
  "swimming activity": "swim_,_to",
  "cycling": "bicycle", "bike": "bicycle",
  "golf": "golf_club",
  "yoga": "yoga",
  "gym workout": "exercise",
  "toy": "toy", "toys": "toy",
  "puzzle": "puzzle", "jigsaw": "puzzle",
  "craft": "draw_,_to", "art activity": "draw_,_to",
  "music activity": "music",
  "reading": "read_,_to",
  "writing activity": "write_,_to",
  "movie time": "cinema", "film watching": "cinema",
  "music listening": "music",
  "card game": "playing_cards",
  "chess": "chess",
  "party": "celebrate_1_,_to", "celebrate": "celebrate_1_,_to",
  "birthday party": "birthday_cake",
  "christmas celebration": "christmas",
  "garden activity": "garden", "gardening activity": "garden",
  "walk outdoors": "walk_,_to",
  "run race": "run_,_to",
  "horse riding": "ride_,_to",
  "fishing": "fishing",
  "photography": "camera",
  "singing activity": "sing_,_to",
  "dancing activity": "dance_,_to",
  "colouring": "colour_in_,_to",
  "playdough": "playdough",
  "lego": "building_blocks", "blocks": "building_blocks",

  // Social / communication
  "talk to someone": "talk_,_to",
  "call someone": "telephone",
  "meeting": "meeting",
  "appointment": "appointment",
  "privacy": "alone",
  "personal space": "alone",
  "break": "rest_,_to", "quiet time activity": "quiet",
  "time out": "rest_,_to",
  "reward": "celebrate_1_,_to", "well done": "good",
  "try again": "more",
  "take turns": "share_,_to",
  "wait your turn": "wait_,_to",
  "share toys": "share_,_to",
  "be kind": "hug_,_to",
  "good job": "good",
  "awesome": "good",
  "amazing": "good",
  "perfect": "good",

  // Medical
  "medicine": "medicine", "medication": "medicine",
  "tablets": "tablets", "tablet pill": "tablets", "pills": "tablets",
  "inhaler": "inhaler",
  "bandage": "bandage_on", "plaster": "bandage_on",
  "first aid": "first_aid",
  "injection": "syringe", "needle": "syringe",
  "blood pressure": "blood_pressure",
  "xray": "xray", "x ray": "xray",
  "ambulance vehicle": "ambulance",
  "emergency services": "ambulance",
  "lungs": "lungs", "lung": "lungs",
  "muscles": "muscles", "muscle": "muscles",
  "chest": "chest_female",
  "toe": "toe_nail",
  "therapist": "occupational_therapist_1a",
  "occupational therapist": "occupational_therapist_1a",
  "physiotherapist": "physiotherapist_1a",
  "physio": "physiotherapist_1a",
  "farmer": "farmer_1a",
  "farm": "farmer_1a",
  "fish": "fish",
  "fishing": "fish_,_to",
  "pancakes": "pancakes",
  "toss pancake": "toss_pancake_,_to",
  "earrings": "earrings", "earring": "earrings",
  "bracelet": "bracelet_1",
  "speaker": "computer_speaker",
  "radio": "clock_radio",
  "bookshelf": "book_shelf", "book shelf": "book_shelf",
  "hairdryer": "hairdryer", "hair dryer": "hairdryer",
  "lawnmower": "lawnmower", "lawn mower": "lawnmower",
  "bee": "bee_honey", "bees": "bee_honey",
  "bumble bee": "bee_bumble",
  "thunder": "thunder_storm", "thunderstorm": "thunder_storm",
  "moon": "Moon", "full moon": "Moon",
  "earth": "Earth", "globe": "Earth",
  "mountains": "mountains",
  "guinea pig": "guinea_pig",
  "piglet": "piglet",
  "killer whale": "killer_whale",
  "hoodie": "hood_hoodie",
  "syringe": "syringe",
  "seagull": "seagull", "seahorse": "seahorse",
  "seal animal": "seal",
};

// ────────────────────────────────────────────────────────────────────────────
// AUTO-GENERATE from catalogue labels
// ────────────────────────────────────────────────────────────────────────────

const AUTO = {};

// Group symbols by base ID to pick preferred one
function getPreferredId(id) {
  const base = stripVariant(id);
  return preferred.get(base) || id;
}

for (const sym of symbols) {
  const labelNorm = norm(sym.label);
  const preferred_id = getPreferredId(sym.id);

  // 1. Direct label alias
  if (!MANUAL[labelNorm] && !AUTO[labelNorm]) {
    AUTO[labelNorm] = preferred_id;
  }

  // 2. Strip gender variants: "afraid lady" → "afraid"
  const stripped = labelNorm
    .replace(/\s+(lady|man|woman|female|male|boy|girl|1a|1b|2a|2b|\d+[ab]?)$/i, '')
    .trim();
  if (stripped && stripped !== labelNorm && !MANUAL[stripped] && !AUTO[stripped]) {
    AUTO[stripped] = preferred_id;
  }

  // 3. Verb forms: "run , to" → "run", also "running"
  if (labelNorm.includes(', to') || sym.id.includes('_,_to')) {
    const base = labelNorm.replace(/\s*,\s*to\s*$/, '').trim();
    if (base && !MANUAL[base] && !AUTO[base]) AUTO[base] = preferred_id;
    // Add -ing form
    const ing = base.endsWith('e') ? base.slice(0,-1) + 'ing' : base + 'ing';
    if (!MANUAL[ing] && !AUTO[ing]) AUTO[ing] = preferred_id;
    // Add -s form  
    const s = base + 's';
    if (!MANUAL[s] && !AUTO[s]) AUTO[s] = preferred_id;
  }

  // 4. Multi-word: first word only as partial alias (lower priority)
  const words = labelNorm.split(' ');
  if (words.length > 1) {
    const first = words[0];
    if (first.length > 3 && !MANUAL[first] && !AUTO[first]) {
      AUTO[first] = preferred_id;
    }
  }
}

// ────────────────────────────────────────────────────────────────────────────
// MERGE: MANUAL overrides AUTO
// ────────────────────────────────────────────────────────────────────────────

const merged = { ...AUTO, ...MANUAL };

// Filter out any that point to non-existent IDs
const validIds = new Set(symbols.map(s => s.id));
const final = {};
for (const [phrase, id] of Object.entries(merged)) {
  if (validIds.has(id)) {
    final[phrase] = id;
  }
}

// Sort by key
const sorted = Object.fromEntries(
  Object.entries(final).sort((a, b) => a[0].localeCompare(b[0]))
);

const outPath = path.join(__dirname, '../assets/mulberry/aac-symbol-aliases.json');
fs.writeFileSync(outPath, JSON.stringify(sorted, null, 2));

console.log(`✓ Generated ${Object.keys(sorted).length} aliases → ${outPath}`);

// Validate: check for broken IDs
let broken = 0;
for (const [phrase, id] of Object.entries(sorted)) {
  if (!validIds.has(id)) {
    console.warn(`  ✗ BROKEN: "${phrase}" → "${id}" (not in catalogue)`);
    broken++;
  }
}
if (!broken) console.log('✓ All aliases point to valid symbol IDs');
