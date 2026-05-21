#!/usr/bin/env node

/**
 * Upload Mulberry SVG masters plus optimized WebP/PNG derivatives to Supabase.
 *
 * Required env:
 *   EXPO_PUBLIC_SUPABASE_URL or SUPABASE_URL
 *   SUPABASE_SERVICE_ROLE_KEY
 *
 * Optional env:
 *   MULBERRY_SYMBOL_LIMIT=50
 *   MULBERRY_SYMBOL_IDS=yes_,_good,no_class,help
 *   MULBERRY_SYMBOL_IDS=want_,_to|ask_,_to|point_,_to
 *   MULBERRY_SYMBOL_CONCURRENCY=4
 *   MULBERRY_FETCH_TIMEOUT_MS=30000
 */

import { createClient } from '@supabase/supabase-js';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import sharp from 'sharp';

const BUCKET = 'mulberry-symbols';
const RAW_BASE = 'https://raw.githubusercontent.com/mulberrysymbols/mulberry-symbols/master/EN/';
const ROOT = process.cwd();
const CATALOGUE_PATH = path.join(ROOT, 'assets', 'mulberry', 'mulberry-catalogue.json');
const ALIASES_PATH = path.join(ROOT, 'assets', 'mulberry', 'aac-symbol-aliases.json');
const DEFAULT_CONCURRENCY = 4;
const DEFAULT_FETCH_TIMEOUT_MS = 30_000;
const AAC_SYMBOL_ALIASES = JSON.parse(await readFile(ALIASES_PATH, 'utf8'));

async function loadDotEnv() {
  try {
    const text = await readFile(path.join(ROOT, '.env'), 'utf8');
    for (const line of text.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const separator = trimmed.indexOf('=');
      if (separator === -1) continue;
      const key = trimmed.slice(0, separator).trim();
      const rawValue = trimmed.slice(separator + 1).trim();
      const value = rawValue.replace(/^['"]|['"]$/g, '');
      if (key && process.env[key] === undefined) process.env[key] = value;
    }
  } catch {
    // .env is optional; explicit shell env still works.
  }
}

await loadDotEnv();

const supabaseUrl = process.env.SUPABASE_URL ?? process.env.EXPO_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error('Missing SUPABASE_URL/EXPO_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

function toSvgFilename(filename) {
  return filename.replace(/\.png$/i, '.svg');
}

function slugify(value) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9_,.-]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

function searchTerms(symbol) {
  const aliasTerms = Object.entries(AAC_SYMBOL_ALIASES)
    .filter(([, id]) => id === symbol.id)
    .map(([term]) => term);

  return Array.from(new Set([
    symbol.id,
    symbol.label,
    symbol.category,
    slugify(symbol.id).replace(/_/g, ' '),
    slugify(symbol.label).replace(/_/g, ' '),
    ...aliasTerms,
  ].filter(Boolean)));
}

function positiveNumber(value, fallback) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function errorMessage(error) {
  return error instanceof Error ? error.message : String(error);
}

function parseSymbolIds(value) {
  if (!value) return undefined;
  const separator = value.includes('|') ? '|' : ',';
  return value.split(separator).map((id) => id.trim()).filter(Boolean);
}

async function fetchWithTimeout(url, timeoutMs) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { signal: controller.signal });
  } finally {
    clearTimeout(timeout);
  }
}

async function upload(pathname, body, contentType) {
  const { error } = await supabase.storage.from(BUCKET).upload(pathname, body, {
    contentType,
    upsert: true,
  });
  if (error) throw error;
}

async function ensureBucket() {
  const { error } = await supabase.storage.createBucket(BUCKET, { public: true });
  if (error && !error.message.toLowerCase().includes('already exists')) throw error;
}

async function syncSymbol(symbol, fetchTimeoutMs) {
  const slug = slugify(symbol.id);
  const svgFilename = toSvgFilename(symbol.filename);
  const sourceUrl = RAW_BASE + encodeURIComponent(svgFilename);
  const response = await fetchWithTimeout(sourceUrl, fetchTimeoutMs);

  if (!response.ok) {
    console.warn(`skip ${symbol.id}: ${response.status} ${sourceUrl}`);
    return null;
  }

  const svg = Buffer.from(await response.arrayBuffer());
  const webp = await sharp(svg).resize(256, 256, { fit: 'contain' }).webp({ quality: 90 }).toBuffer();
  const png = await sharp(svg).resize(256, 256, { fit: 'contain' }).png().toBuffer();

  const svgPath = `svg/${slug}.svg`;
  const webpPath = `webp/${slug}.webp`;
  const pngPath = `png/${slug}.png`;

  await upload(svgPath, svg, 'image/svg+xml');
  await upload(webpPath, webp, 'image/webp');
  await upload(pngPath, png, 'image/png');

  return {
    id: symbol.id,
    slug,
    name: symbol.label,
    category: symbol.category,
    search_terms: searchTerms(symbol),
    svg_path: svgPath,
    webp_path: webpPath,
    png_path: pngPath,
    source: 'Mulberry Symbols',
    source_url: 'https://github.com/mulberrysymbols/mulberry-symbols',
    license: 'CC BY-SA 4.0',
    attribution: 'Mulberry Symbols © Cboard OÜ / Steve Lee · CC BY-SA 4.0',
    is_active: true,
  };
}

async function main() {
  await ensureBucket();

  const catalogue = JSON.parse(await readFile(CATALOGUE_PATH, 'utf8'));
  let symbols = catalogue.symbols;

  const ids = parseSymbolIds(process.env.MULBERRY_SYMBOL_IDS);
  if (ids?.length) {
    const wanted = new Set(ids);
    symbols = symbols.filter((symbol) => wanted.has(symbol.id));
  }

  const limit = Number(process.env.MULBERRY_SYMBOL_LIMIT ?? 0);
  if (Number.isFinite(limit) && limit > 0) symbols = symbols.slice(0, limit);

  const concurrency = Math.min(
    positiveNumber(process.env.MULBERRY_SYMBOL_CONCURRENCY, DEFAULT_CONCURRENCY),
    symbols.length || 1,
  );
  const fetchTimeoutMs = positiveNumber(process.env.MULBERRY_FETCH_TIMEOUT_MS, DEFAULT_FETCH_TIMEOUT_MS);

  console.log(`Syncing ${symbols.length} Mulberry symbols to ${BUCKET} with concurrency ${concurrency}...`);

  let synced = 0;
  let skipped = 0;
  let nextIndex = 0;

  async function worker() {
    while (nextIndex < symbols.length) {
      const symbol = symbols[nextIndex++];
      let row = null;

      try {
        row = await syncSymbol(symbol, fetchTimeoutMs);
      } catch (error) {
        skipped += 1;
        console.warn(`skip ${symbol.id}: ${errorMessage(error)}`);
        continue;
      }

      if (!row) {
        skipped += 1;
        continue;
      }

      const { error } = await supabase.from('symbols').upsert(row, { onConflict: 'id' });
      if (error) throw error;

      synced += 1;
      if (synced % 25 === 0) console.log(`  synced ${synced}/${symbols.length}`);
    }
  }

  await Promise.all(Array.from({ length: concurrency }, () => worker()));

  console.log(`Done. Synced ${synced} symbols. Skipped ${skipped}.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
