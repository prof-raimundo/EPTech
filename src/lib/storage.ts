const PREFIX = 'eptech:v1';

export type ThemeMode = 'light' | 'dark';

function safeGet(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignora falhas de quota/modo privado
  }
}

export function getStoredTheme(): ThemeMode {
  const stored = safeGet(`${PREFIX}:theme`);
  if (stored === 'dark' || stored === 'light') return stored;
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }
  return 'light';
}

export function setStoredTheme(theme: ThemeMode): void {
  safeSet(`${PREFIX}:theme`, theme);
}

export function getCompletedLessons(disciplinaId: string): string[] {
  const raw = safeGet(`${PREFIX}:completed:${disciplinaId}`);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function toggleCompletedLesson(disciplinaId: string, slug: string): string[] {
  const current = new Set(getCompletedLessons(disciplinaId));
  if (current.has(slug)) {
    current.delete(slug);
  } else {
    current.add(slug);
  }
  const updated = Array.from(current).sort();
  safeSet(`${PREFIX}:completed:${disciplinaId}`, JSON.stringify(updated));
  return updated;
}

export function getLastVisitedLesson(disciplinaId: string): string | null {
  return safeGet(`${PREFIX}:lastLesson:${disciplinaId}`);
}

export function setLastVisitedLesson(disciplinaId: string, slug: string): void {
  safeSet(`${PREFIX}:lastLesson:${disciplinaId}`, slug);
}

export function getAutoavaliacaoChecks(disciplinaId: string, slug: string): number[] {
  const raw = safeGet(`${PREFIX}:autoaval:${disciplinaId}:${slug}`);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is number => typeof x === 'number') : [];
  } catch {
    return [];
  }
}

export function toggleAutoavaliacaoCheck(
  disciplinaId: string,
  slug: string,
  index: number
): number[] {
  const current = new Set(getAutoavaliacaoChecks(disciplinaId, slug));
  if (current.has(index)) {
    current.delete(index);
  } else {
    current.add(index);
  }
  const updated = Array.from(current).sort((a, b) => a - b);
  safeSet(`${PREFIX}:autoaval:${disciplinaId}:${slug}`, JSON.stringify(updated));
  return updated;
}

export function getPanelOpen(panel: 'left' | 'right', fallback = true): boolean {
  const raw = safeGet(`${PREFIX}:panel:${panel}`);
  if (raw === 'true') return true;
  if (raw === 'false') return false;
  return fallback;
}

export function setPanelOpen(panel: 'left' | 'right', isOpen: boolean): void {
  safeSet(`${PREFIX}:panel:${panel}`, String(isOpen));
}
