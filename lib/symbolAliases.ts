/**
 * lib/symbolAliases.ts — Helper 9
 *
 * Symbol label alias map + Levenshtein fuzzy-match for typo correction.
 *
 * When a carer types a custom label like "toliet" or "hungy", the Mulberry
 * symbol lookup fails silently. This module:
 *   1. Maintains a curated alias map (common synonyms / alternate spellings)
 *   2. Runs a Levenshtein edit-distance check (<=2 edits) against the alias
 *      keys as a fallback when no exact alias match is found.
 *
 * Usage in cell-edit.tsx before saving a cell with no symbol_url:
 *   const suggestion = fuzzyMatchSymbolLabel(rawLabel);
 *   if (suggestion && suggestion !== rawLabel) {
 *     // show "Did you mean '<suggestion>'?" prompt
 *   }
 */

import { searchSymbols } from '@/lib/mulberry';

// ── Curated alias map ─────────────────────────────────────────────────────────
const ALIAS_MAP: Record<string, string> = {
  // Typos
  toliet:'toilet', toielt:'toilet', tiolet:'toilet',
  hungy:'hungry', hungey:'hungry',
  tireed:'tired', tierd:'tired',
  happey:'happy', hapyy:'happy',
  anrgy:'angry', angrey:'angry',
  scarred:'scared', scred:'scared',
  paiin:'pain', pian:'pain',
  drnik:'drink', drnk:'drink',
  eatting:'eating', eatng:'eating',
  siting:'sitting', sittig:'sitting',
  wlaking:'walking', wakling:'walking',
  sleepng:'sleeping', sleepin:'sleeping',
  medcine:'medicine', medicne:'medicine',
  // Synonyms
  pee:'toilet', wee:'toilet', lavatory:'toilet', bathroom:'toilet',
  restroom:'toilet', loo:'toilet',
  food:'eating', eat:'eating', snack:'eating', dinner:'eating',
  lunch:'eating', breakfast:'eating',
  beverage:'drink', water:'drink', juice:'drink',
  sleep:'sleeping', nap:'sleeping', rest:'sleeping', bed:'sleeping',
  walk:'walking', run:'running', jog:'running',
  sit:'sitting', chair:'sitting', sofa:'sitting', couch:'sitting',
  meds:'medicine', medication:'medicine', tablet:'medicine',
  pill:'medicine', drug:'medicine',
  hurt:'pain', ache:'pain', sore:'pain', ouch:'pain',
  upset:'angry', mad:'angry', cross:'angry',
  frightened:'scared', afraid:'scared',
  anxious:'worried', nervous:'worried',
  pleased:'happy', joyful:'happy', glad:'happy',
  unhappy:'sad', crying:'sad', cry:'sad',
  exhausted:'tired', sleepy:'tired', fatigued:'tired',
  unwell:'sick', ill:'sick', nauseous:'sick', vomit:'sick',
  chilly:'cold', freezing:'cold', boiling:'hot', sweating:'warm',
  tv:'television', telly:'television',
  phone:'telephone', mobile:'telephone',
  bike:'bicycle', auto:'car', vehicle:'car', cab:'taxi', uber:'taxi',
  plane:'aeroplane', airplane:'aeroplane', aircraft:'aeroplane',
  doc:'doctor', physician:'doctor', gp:'doctor',
  mum:'mother', mom:'mother', mama:'mother',
  dad:'father', daddy:'father', papa:'father',
  bro:'brother', sis:'sister',
  grandma:'grandmother', granny:'grandmother', nanna:'grandmother',
  grandpa:'grandfather', grandad:'grandfather', pop:'grandfather',
  bestie:'friend', pal:'friend', mate:'friend', buddy:'friend',
};

export const AAC_SYMBOL_ALIASES = ALIAS_MAP;

// ── String normalisation ──────────────────────────────────────────────────────

export function normaliseSymbolKey(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[''']/g, "'")
    .replace(/[?!.]+$/g, '')
    .replace(/[\s-]+/g, '_');
}

export function normaliseAliasKey(value: string): string {
  return normaliseSymbolKey(value).replace(/_/g, ' ');
}

export function getAliasedSymbolId(value: string): string | null {
  return ALIAS_MAP[normaliseAliasKey(value)] ?? null;
}

// ── Levenshtein distance ──────────────────────────────────────────────────────

function levenshtein(a: string, b: string): number {
<<<<<<< HEAD
  const la = a.length;
  const lb = b.length;
=======
  const la = a.length, lb = b.length;
>>>>>>> 1eea005d48477ff52a7da7cdb65f7c9b6843547d
  if (la === 0) return lb;
  if (lb === 0) return la;
  let prev = Array.from({ length: lb + 1 }, (_, i) => i);
  for (let i = 1; i <= la; i++) {
    const curr = [i];
    for (let j = 1; j <= lb; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
    }
    prev = curr;
  }
  return prev[lb];
}

// ── Public fuzzy matcher ──────────────────────────────────────────────────────

/**
 * Returns the best canonical label match for a potentially misspelled input.
<<<<<<< HEAD
 *
 * Resolution order:
 *   1. Exact alias-map match (fast path)
 *   2. Mulberry catalogue exact label match
 *   3. Levenshtein <=2 against alias map keys
 *   4. Levenshtein <=2 against Mulberry top-50 prefix results
 *   5. Returns null if nothing close enough is found
=======
 * Resolution: exact alias → Mulberry exact → Levenshtein <=2 alias →
 *             Levenshtein <=2 Mulberry top-50 → null
>>>>>>> 1eea005d48477ff52a7da7cdb65f7c9b6843547d
 */
export function fuzzyMatchSymbolLabel(input: string): string | null {
  if (!input.trim()) return null;
  const normalised = normaliseAliasKey(input);

  // 1. Exact alias map
  const exactAlias = ALIAS_MAP[normalised];
  if (exactAlias) return exactAlias;

<<<<<<< HEAD
  // 2. Mulberry exact
  const exactMulberry = searchSymbols(normalised, 1);
  if (
    exactMulberry.length > 0 &&
    exactMulberry[0].label.toLowerCase() === normalised
  ) return exactMulberry[0].label;

  // 3. Levenshtein against alias keys
  let bestDist = 3;
  let bestLabel: string | null = null;
=======
  // 2. Mulberry exact match
  const exactMulberry = searchSymbols(normalised, 1);
  if (exactMulberry.length > 0 && exactMulberry[0].label.toLowerCase() === normalised)
    return exactMulberry[0].label;

  // 3. Levenshtein against alias keys
  let bestDist = 3, bestLabel: string | null = null;
>>>>>>> 1eea005d48477ff52a7da7cdb65f7c9b6843547d
  for (const [key, canonical] of Object.entries(ALIAS_MAP)) {
    const dist = levenshtein(normalised, key);
    if (dist < bestDist) { bestDist = dist; bestLabel = canonical; }
  }
  if (bestDist <= 2 && bestLabel) return bestLabel;

<<<<<<< HEAD
  // 4. Levenshtein against Mulberry catalogue (prefix search, top 50)
=======
  // 4. Levenshtein against Mulberry catalogue (top 50 prefix hits)
>>>>>>> 1eea005d48477ff52a7da7cdb65f7c9b6843547d
  const mulberry = searchSymbols(normalised.slice(0, 4), 50);
  for (const sym of mulberry) {
    const dist = levenshtein(normalised, sym.label.toLowerCase());
    if (dist < bestDist) { bestDist = dist; bestLabel = sym.label; }
  }
  if (bestDist <= 2 && bestLabel) return bestLabel;

  return null;
}
