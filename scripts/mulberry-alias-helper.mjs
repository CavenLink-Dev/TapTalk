#!/usr/bin/env node

/**
 * Suggest or add AAC label → Mulberry ID aliases.
 *
 * Examples:
 *   npm run symbols:alias -- "don't like that"
 *   npm run symbols:alias -- --add "don't like that=mistake_no_wrong"
 */

import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';

const ROOT = process.cwd();
const CATALOGUE_PATH = path.join(ROOT, 'assets', 'mulberry', 'mulberry-catalogue.json');
const ALIASES_PATH = path.join(ROOT, 'assets', 'mulberry', 'aac-symbol-aliases.json');

function normaliseSymbolKey(value) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[’]/g, "'")
    .replace(/[?!.]+$/g, '')
    .replace(/[\s-]+/g, '_');
}

function normaliseAliasKey(value) {
  return normaliseSymbolKey(value).replace(/_/g, ' ');
}

function words(value) {
  return new Set(normaliseAliasKey(value).split(/\s+/).filter(Boolean));
}

function intersectionSize(a, b) {
  let count = 0;
  for (const value of a) if (b.has(value)) count += 1;
  return count;
}

function levenshtein(a, b) {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  const previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  const current = new Array(b.length + 1);

  for (let i = 1; i <= a.length; i += 1) {
    current[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      current[j] = Math.min(
        current[j - 1] + 1,
        previous[j] + 1,
        previous[j - 1] + cost,
      );
    }
    previous.splice(0, previous.length, ...current);
  }

  return previous[b.length];
}

function scoreSymbol(query, symbol) {
  const queryAlias = normaliseAliasKey(query);
  const querySymbol = normaliseSymbolKey(query);
  const labelAlias = normaliseAliasKey(symbol.label);
  const idSymbol = normaliseSymbolKey(symbol.id);
  const categoryAlias = normaliseAliasKey(symbol.category);

  let score = 0;
  if (idSymbol === querySymbol) score += 120;
  if (labelAlias === queryAlias) score += 110;
  if (idSymbol.startsWith(querySymbol)) score += 75;
  if (labelAlias.startsWith(queryAlias)) score += 70;
  if (idSymbol.includes(querySymbol)) score += 55;
  if (labelAlias.includes(queryAlias)) score += 55;
  if (categoryAlias.includes(queryAlias)) score += 15;

  const queryWords = words(query);
  const labelWords = words(symbol.label);
  const idWords = words(symbol.id.replace(/_,_to$/u, ''));
  score += intersectionSize(queryWords, labelWords) * 24;
  score += intersectionSize(queryWords, idWords) * 20;

  const distance = Math.min(
    levenshtein(queryAlias, labelAlias),
    levenshtein(querySymbol, idSymbol),
  );
  const maxLength = Math.max(queryAlias.length, labelAlias.length, 1);
  score += Math.max(0, 35 - Math.round((distance / maxLength) * 35));

  return score;
}

function printHelp() {
  console.log(`Mulberry alias helper

Usage:
  npm run symbols:alias -- "label to find"
  npm run symbols:alias -- --add "label=mulberry_id"
  npm run symbols:alias -- --limit 12 "thank you"

What it does:
  - suggests real Mulberry IDs for AAC labels
  - validates IDs against assets/mulberry/mulberry-catalogue.json
  - writes aliases to assets/mulberry/aac-symbol-aliases.json
  - app lookup and symbol sync both read that one JSON file
`);
}

function sortObject(value) {
  return Object.fromEntries(Object.entries(value).sort(([left], [right]) => left.localeCompare(right)));
}

function syncCommandFor(ids) {
  const unique = Array.from(new Set(ids)).filter(Boolean);
  if (unique.length === 0) return null;
  return `set "MULBERRY_SYMBOL_IDS=${unique.join('|')}" && npm run symbols:sync`;
}

async function main() {
  const args = process.argv.slice(2);
  if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
    printHelp();
    return;
  }

  const catalogue = JSON.parse(await readFile(CATALOGUE_PATH, 'utf8'));
  const aliases = JSON.parse(await readFile(ALIASES_PATH, 'utf8'));
  const symbols = catalogue.symbols;
  const byId = new Map(symbols.map((symbol) => [symbol.id, symbol]));
  const byLabel = new Map();
  for (const symbol of symbols) {
    const key = normaliseAliasKey(symbol.label);
    if (!byLabel.has(key)) byLabel.set(key, symbol);
  }

  const additions = [];
  const queries = [];
  let limit = 8;

  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === '--limit') {
      limit = Number(args[index + 1] ?? limit);
      index += 1;
    } else if (arg === '--add') {
      additions.push(args[index + 1] ?? '');
      index += 1;
    } else {
      queries.push(arg);
    }
  }

  const changedIds = [];

  for (const addition of additions) {
    const separator = addition.lastIndexOf('=');
    if (separator <= 0) throw new Error(`Invalid --add value. Use "label=mulberry_id": ${addition}`);

    const label = normaliseAliasKey(addition.slice(0, separator));
    const id = addition.slice(separator + 1).trim();
    const symbol = byId.get(id);
    if (!symbol) throw new Error(`Unknown Mulberry ID: ${id}`);

    aliases[label] = id;
    changedIds.push(id);
    console.log(`Added alias: "${label}" -> ${id} (${symbol.label})`);
  }

  if (additions.length > 0) {
    await writeFile(ALIASES_PATH, `${JSON.stringify(sortObject(aliases), null, 2)}\n`, 'utf8');
    const command = syncCommandFor(changedIds);
    if (command) {
      console.log('\nOptional metadata sync for Supabase search terms:');
      console.log(`  ${command}`);
    }
  }

  for (const query of queries) {
    const key = normaliseAliasKey(query);
    console.log(`\n${query}`);
    console.log(`  normalised: ${key}`);

    const alias = aliases[key];
    if (alias && byId.has(alias)) {
      const symbol = byId.get(alias);
      console.log(`  current alias: ${alias} (${symbol.label}, ${symbol.category})`);
      continue;
    }

    const exactLabel = byLabel.get(key);
    if (exactLabel) {
      console.log(`  exact label: ${exactLabel.id} (${exactLabel.label}, ${exactLabel.category})`);
      continue;
    }

    const exactId = byId.get(normaliseSymbolKey(query));
    if (exactId) {
      console.log(`  exact id: ${exactId.id} (${exactId.label}, ${exactId.category})`);
      continue;
    }

    const candidates = symbols
      .map((symbol) => ({ symbol, score: scoreSymbol(query, symbol) }))
      .filter((candidate) => candidate.score > 0)
      .sort((left, right) => right.score - left.score || left.symbol.label.localeCompare(right.symbol.label))
      .slice(0, Number.isFinite(limit) && limit > 0 ? limit : 8);

    if (candidates.length === 0) {
      console.log('  no candidates found');
      continue;
    }

    console.log('  suggestions:');
    for (const { symbol, score } of candidates) {
      console.log(`    ${String(score).padStart(3, ' ')}  ${symbol.id.padEnd(28, ' ')} ${symbol.label} [${symbol.category}]`);
    }
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});