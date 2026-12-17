export const SAVED_PLAYLIST_KEY = "skiltrix_saved_playlist"
export const WATCH_HISTORY_KEY = "skiltrix_watch_history"

export interface HistoryEntry {
  key: string // e.g. "video:123" or "course:abc"
  kind: "video" | "course"
  id: string
  title: string
  subtitle?: string
  to: string
  thumb?: string
  visitedAt: string
}

export function getSavedItemKeys(): string[] {
  try {
    const raw = localStorage.getItem(SAVED_PLAYLIST_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

export function isItemSaved(key: string): boolean {
  return getSavedItemKeys().includes(key)
}

export function toggleSavedItem(key: string): boolean {
  const list = getSavedItemKeys()
  const exists = list.includes(key)
  const next = exists ? list.filter((k) => k !== key) : [key, ...list]
  try {
    localStorage.setItem(SAVED_PLAYLIST_KEY, JSON.stringify(next))
  } catch {
    // ignore
  }
  return !exists
}

export function getWatchHistory(): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(WATCH_HISTORY_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function recordWatchHistory(entry: Omit<HistoryEntry, "visitedAt">): void {
  const current = getWatchHistory().filter((item) => item.key !== entry.key)
  const next: HistoryEntry[] = [
    { ...entry, visitedAt: new Date().toISOString() },
    ...current,
  ].slice(0, 40)
  try {
    localStorage.setItem(WATCH_HISTORY_KEY, JSON.stringify(next))
  } catch {
    // ignore
  }
}

export function clearWatchHistory(): void {
  try {
    localStorage.removeItem(WATCH_HISTORY_KEY)
  } catch {
    // ignore
  }
}
