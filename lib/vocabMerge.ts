export type ScoreTuple = [string, number];

export function mergeScoreTupleMaps(
  bulk: Record<string, readonly ScoreTuple[]>,
  core: Record<string, ScoreTuple[]>,
  limit = 16,
): Record<string, ScoreTuple[]> {
  const merged: Record<string, Record<string, number>> = {};

  const ingest = (
    source: Record<string, readonly ScoreTuple[]>,
    override: boolean,
  ) => {
    for (const [key, tuples] of Object.entries(source)) {
      if (!merged[key]) merged[key] = {};
      for (const [word, score] of tuples) {
        if (override || merged[key][word] == null) {
          merged[key][word] = score;
        }
      }
    }
  };

  ingest(bulk, false);
  ingest(core, true);

  return Object.fromEntries(
    Object.entries(merged).map(([key, scores]) => [
      key,
      Object.entries(scores)
        .sort((a, b) => b[1] - a[1])
        .slice(0, limit)
        .map(([word, score]) => [word, score] as ScoreTuple),
    ]),
  );
}

export function mergeSentenceTemplates<
  T extends { text: string; keywords: string[]; score: number },
>(bulk: T[], core: T[]): T[] {
  const byText = new Map<string, T>();
  for (const tpl of bulk) byText.set(tpl.text.toLowerCase(), tpl);
  for (const tpl of core) byText.set(tpl.text.toLowerCase(), tpl);
  return [...byText.values()];
}

export function mergeCategoryPresets(
  base: Record<string, string[]>,
  bulk: Record<string, string[]>,
): Record<string, string[]> {
  const out: Record<string, string[]> = { ...base };
  for (const [key, phrases] of Object.entries(bulk)) {
    const seen = new Set(out[key] ?? []);
    const merged = [...(out[key] ?? [])];
    for (const phrase of phrases) {
      if (seen.has(phrase)) continue;
      seen.add(phrase);
      merged.push(phrase);
    }
    out[key] = merged;
  }
  return out;
}

export function mergeTypoDictionary(
  bulk: Record<string, string>,
  core: Record<string, string>,
): Record<string, string> {
  return { ...bulk, ...core };
}

export function mergeWordList(base: string[], bulk: string[]): string[] {
  return [...new Set([...base, ...bulk])];
}
