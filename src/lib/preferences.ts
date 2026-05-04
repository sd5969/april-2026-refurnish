import { useCallback, useEffect, useState } from 'react';

// Per-couch user preferences, persisted to localStorage so they survive reloads.

export type Priority = 'high' | 'medium' | 'low';

export type CouchPref = {
  favorite?: boolean;
  priority?: Priority;
  notes?: string;
};

export type Preferences = {
  /** Map of couch SKU -> preference */
  couches: Record<string, CouchPref>;
};

const STORAGE_KEY = 'april-2026-refurnish:prefs:v1';
const EMPTY: Preferences = { couches: {} };

function load(): Preferences {
  if (typeof window === 'undefined') return EMPTY;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY;
    const parsed = JSON.parse(raw) as Preferences;
    if (!parsed || typeof parsed !== 'object' || !parsed.couches) return EMPTY;
    return parsed;
  } catch {
    return EMPTY;
  }
}

function save(prefs: Preferences) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    /* quota or privacy mode — silently ignore */
  }
}

export const PRIORITY_RANK: Record<Priority, number> = {
  high: 0,
  medium: 1,
  low: 2,
};

export function usePreferences() {
  const [prefs, setPrefs] = useState<Preferences>(EMPTY);

  // Hydrate once on mount (avoids SSR/StrictMode mismatch).
  useEffect(() => {
    setPrefs(load());
  }, []);

  // Persist on every change.
  useEffect(() => {
    save(prefs);
  }, [prefs]);

  const getPref = useCallback(
    (couchId: string): CouchPref => prefs.couches[couchId] ?? {},
    [prefs],
  );

  const setPref = useCallback((couchId: string, patch: Partial<CouchPref>) => {
    setPrefs((prev) => {
      const cur = prev.couches[couchId] ?? {};
      const next = { ...cur, ...patch };
      // Strip empty/falsy keys so the JSON stays small.
      const cleaned: CouchPref = {};
      if (next.favorite) cleaned.favorite = true;
      if (next.priority) cleaned.priority = next.priority;
      if (next.notes && next.notes.trim()) cleaned.notes = next.notes;
      const couches = { ...prev.couches };
      if (Object.keys(cleaned).length === 0) {
        delete couches[couchId];
      } else {
        couches[couchId] = cleaned;
      }
      return { ...prev, couches };
    });
  }, []);

  const toggleFavorite = useCallback(
    (couchId: string) => {
      const cur = prefs.couches[couchId] ?? {};
      setPref(couchId, { favorite: !cur.favorite });
    },
    [prefs, setPref],
  );

  const setPriority = useCallback(
    (couchId: string, priority: Priority | null) => {
      setPref(couchId, { priority: priority ?? undefined });
    },
    [setPref],
  );

  const clearAll = useCallback(() => {
    setPrefs(EMPTY);
  }, []);

  const favoriteCount = Object.values(prefs.couches).filter((p) => p.favorite).length;

  return { prefs, getPref, setPref, toggleFavorite, setPriority, clearAll, favoriteCount };
}
