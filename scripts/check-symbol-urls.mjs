/**
 * scripts/check-symbol-urls.mjs
 *
 * CI check: verifies every Mulberry URL that getSymbolUrl() would produce
 * for STARTER_AAC_WORDS actually returns a non-404 response from Supabase Storage.
 *
 * Usage:
 *   SUPABASE_URL=https://xxx.supabase.co node scripts/check-symbol-urls.mjs
 *
 * Exits 1 if any URL returns 404. The lint.yml workflow uses continue-on-error
 * so a Supabase-unreachable environment (e.g. no secrets) does not block the PR.
 */

import { readFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const SUPABASE_URL = process.env.SUPABASE_URL;

if (!SUPABASE_URL) {
  console.log('check-symbol-urls: SUPABASE_URL not set, skipping.');
  process.exit(0);
}

// Read the starter word list from constants/data.ts (extract labels only).
// We look for label: '...' entries rather than importing TS directly.
const dataFile = readFileSync(resolve(__dirname, '../constants/data.ts'), 'utf8');
const labelRe = /label:\s*['"]([^'"]+)['"]/g;
const labels = [];
let m;
while ((m = labelRe.exec(dataFile)) !== null) labels.push(m[1]);

const BUCKET_BASE = `${SUPABASE_URL}/storage/v1/object/public/mulberry-symbols/webp`;

async function checkUrl(label) {
  const slug = label.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_,]/g, '');
  const url = `${BUCKET_BASE}/${slug}.webp`;
  try {
    const res = await fetch(url, { method: 'HEAD', signal: AbortSignal.timeout(5000) });
    return { label, url, ok: res.ok, status: res.status };
  } catch {
    return { label, url, ok: false, status: 'timeout' };
  }
}

const CONCURRENCY = 8;
const results = [];
for (let i = 0; i < labels.length; i += CONCURRENCY) {
  const batch = labels.slice(i, i + CONCURRENCY);
  const batchResults = await Promise.all(batch.map(checkUrl));
  results.push(...batchResults);
}

const failures = results.filter((r) => !r.ok);
if (failures.length) {
  console.error(`\n${failures.length} symbol URL(s) returned non-200:\n`);
  failures.forEach((f) => console.error(`  ${f.status}  ${f.label}  →  ${f.url}`));
  process.exit(1);
} else {
  console.log(`Symbol URL check: all ${results.length} URLs OK.`);
}
