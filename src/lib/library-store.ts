import { useCallback, useSyncExternalStore } from "react";
import type { Work, WrittenWork } from "@/content/types";
import { orderedSections } from "@/content/registry";

/**
 * Reader memory: where you stopped, how far you got, and your typography choices.
 *
 * Everything lives in localStorage under one versioned key — that "v1" is your migration
 * hook. When the shape changes, read v1, write v2, drop the old key (Part 5 of the
 * tutorial covers why an unversioned key eventually eats a reader's progress).
 */

export type ReaderPrefs = { size: "sm" | "md" | "lg"; width: "reading" | "wide" };

export type LibraryState = {
  /** "workId:sectionId" -> 0..1 fraction scrolled */
  read: Record<string, number>;
  /** workId -> last sectionId opened */
  last: Record<string, string>;
  /** videoId -> seconds watched */
  positions: Record<string, number>;
  prefs: ReaderPrefs;
};

const KEY = "orbit-library-v1";
const EMPTY: LibraryState = { read: {}, last: {}, positions: {}, prefs: { size: "md", width: "reading" } };

let state: LibraryState = load();
const listeners = new Set<() => void>();

function load(): LibraryState {
  if (typeof window === "undefined") return EMPTY;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return EMPTY;
    const p = JSON.parse(raw) as Partial<LibraryState>;
    return { ...EMPTY, ...p, prefs: { ...EMPTY.prefs, ...(p.prefs || {}) } };
  } catch {
    return EMPTY;
  }
}

function commit(next: LibraryState) {
  state = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* private mode or full quota: the reader still works, it just won't remember */
  }
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function useLibrary(): LibraryState {
  return useSyncExternalStore(subscribe, () => state, () => EMPTY);
}

const posKey = (workId: string, sectionId: string) => workId + ":" + sectionId;

export function useLibraryActions() {
  const setProgress = useCallback((workId: string, sectionId: string, fraction: number) => {
    const key = posKey(workId, sectionId);
    const prev = state.read[key] || 0;
    const next = Math.max(prev, Math.min(1, fraction));
    if (next - prev < 0.02 && next < 0.98) return; // don't write on every scroll frame
    commit({ ...state, read: { ...state.read, [key]: next }, last: { ...state.last, [workId]: sectionId } });
  }, []);

  const openSection = useCallback((workId: string, sectionId: string) => {
    if (state.last[workId] === sectionId) return;
    commit({ ...state, last: { ...state.last, [workId]: sectionId } });
  }, []);

  const setPrefs = useCallback((prefs: Partial<ReaderPrefs>) => {
    commit({ ...state, prefs: { ...state.prefs, ...prefs } });
  }, []);

  const setPosition = useCallback((videoId: string, seconds: number) => {
    commit({ ...state, positions: { ...state.positions, [videoId]: seconds } });
  }, []);

  const reset = useCallback(() => {
    commit({ ...EMPTY, prefs: state.prefs });
  }, []);

  return { setProgress, openSection, setPrefs, setPosition, reset };
}

/** Fraction of a written work read, 0..100 — partial credit per section, capped at 1. */
export function workProgress(w: WrittenWork, s: LibraryState): number {
  const list = orderedSections(w);
  if (!list.length) return 0;
  const total = list.reduce((a, x) => a + Math.min(1, s.read[posKey(w.id, x.id)] || 0), 0);
  return Math.round((total / list.length) * 100);
}

export function lastSection(w: WrittenWork, s: LibraryState) {
  const list = orderedSections(w);
  const last = s.last[w.id];
  return list.find((x) => x.id === last) || list.find((x) => (s.read[posKey(w.id, x.id)] || 0) > 0) || list[0];
}

/** The first work you have started but not finished, for "continue" prompts. */
export function continuePoint(w: Work[], s: LibraryState) {
  for (const item of w) {
    if (!("sections" in item)) continue;
    const p = workProgress(item, s);
    if (p > 0 && p < 100) return { work: item, progress: p, section: lastSection(item, s) };
  }
  return null;
}

export const libraryKey = KEY;
