export function normaliseSymbolKey(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[?!.]+$/g, "")
    .replace(/[\s-]+/g, "_");
}

export function normaliseAliasKey(value: string): string {
  return normaliseSymbolKey(value).replaceAll("_", " ");
}
