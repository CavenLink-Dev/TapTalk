const MAX_HISTORY = 64;

let history: string[] = [];

export function recordRoute(path: string): void {
  if (!path) return;
  if (history.at(-1) === path) return;
  history.push(path);
  if (history.length > MAX_HISTORY) {
    history = history.slice(history.length - MAX_HISTORY);
  }
}

export function getPreviousRoute(currentPath: string): string | null {
  for (let i = history.length - 2; i >= 0; i -= 1) {
    const candidate = history[i];
    if (candidate !== currentPath) return candidate;
  }
  return null;
}

export function pruneHistoryTo(path: string): void {
  const idx = history.lastIndexOf(path);
  if (idx >= 0) {
    history = history.slice(0, idx + 1);
  }
}
