/**
 * lib/mulberryCache.ts
 *
 * Device-local cache for Mulberry symbols.
 * Downloads official Mulberry SVGs on first access; subsequent loads return
 * cached SVG XML — fully offline-safe after first use.
 *
 * ATTRIBUTION (required by CC BY-SA 4.0):
 *   Mulberry Symbols © Cboard OÜ / Steve Lee
 *   https://mulberrysymbols.org — CC BY-SA 4.0
 */

import { File, Paths } from 'expo-file-system';

const CDN_BASE =
  'https://raw.githubusercontent.com/mulberrysymbols/mulberry-symbols/master/EN/';

function toSvgFilename(filename: string): string {
  return filename.replace(/\.png$/i, '.svg');
}

function getSafeCacheName(cdnUrl: string): string {
  return (cdnUrl.split('/').pop() ?? 'symbol.svg').replace(/[^a-zA-Z0-9._%-]/g, '_');
}

/** Return the CDN URL for a Mulberry symbol filename (e.g. "happy_lady.png"). */
export function getMulberryCdnUrl(filename: string): string {
  return CDN_BASE + encodeURIComponent(toSvgFilename(filename));
}

function normaliseMulberryInput(input: string): string {
  return /^https?:\/\//i.test(input)
    ? input
    : getMulberryCdnUrl(input);
}

function warnFetchFailed(cdnUrl: string, err?: unknown): void {
  if (__DEV__) {
    // eslint-disable-next-line no-console
    console.warn('[mulberryCache] fetch failed', cdnUrl, err);
  }
}

export async function getCachedMulberrySvgXml(input: string): Promise<string | null> {
  const cdnUrl = normaliseMulberryInput(input);

  try {
    const cacheFile = new File(Paths.cache, `mulberry_${getSafeCacheName(cdnUrl)}`);
    if (cacheFile.exists) {
      return await cacheFile.text();
    }

    const response = await fetch(cdnUrl);
    if (!response.ok) {
      warnFetchFailed(cdnUrl, new Error(`HTTP ${response.status}`));
      return null;
    }

    const svgXml = await response.text();
    cacheFile.create({ overwrite: true });
    cacheFile.write(svgXml);
    return svgXml;
  } catch (err) {
    warnFetchFailed(cdnUrl, err);
    return null;
  }
}

/**
 * Return a local cached file URI for a CDN URL.
 * Downloads the file on first call; returns the local path on repeat calls.
 * Falls back to the original CDN URL if the download fails.
 *
 * Defensive: if the caller accidentally passes a bare filename (e.g.
 * "yesterday.png") we promote it to a full CDN URL before fetching, so
 * we never return a bundle-relative string that RN's image loader would
 * try to resolve against the Expo Go app bundle (producing the
 * "No suitable URL request handler found for file:///.../Expo Go.app/<file>.png"
 * crash that's been seen in the field).
 */
export async function getCachedMulberryUri(input: string): Promise<string> {
  // Normalise the input.  We treat anything that isn't an http(s) URL as a
  // raw filename and promote it through getMulberryCdnUrl.
  const cdnUrl = normaliseMulberryInput(input);

  if (!/^https?:\/\//i.test(input)) {
    if (__DEV__) {
      // eslint-disable-next-line no-console
      console.warn(
        `[mulberryCache] getCachedMulberryUri received a bare filename ("${input}"). ` +
        `Promoted to "${cdnUrl}". Callers should pass the full CDN URL.`,
      );
    }
  }

  try {
    const filename = getSafeCacheName(cdnUrl);
    const cacheFile = new File(Paths.cache, `mulberry_${filename}`);

    if (cacheFile.exists) {
      return cacheFile.uri;
    }

    const response = await fetch(cdnUrl);
    if (!response.ok) {
      warnFetchFailed(cdnUrl, new Error(`HTTP ${response.status}`));
      return cdnUrl;
    }

    const bytes = new Uint8Array(await response.arrayBuffer());

    cacheFile.create({ overwrite: true });
    cacheFile.write(bytes);
    return cacheFile.uri;
  } catch (err) {
    warnFetchFailed(cdnUrl, err);
    // Always return a fetchable URL — never the bare input.
    return cdnUrl;
  }
}
