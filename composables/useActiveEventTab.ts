export type EventSubTabKey = 'portal' | 'students' | 'skl' | 'share'

export interface ActiveEventTab {
  id: string
  title: string
  tab?: EventSubTabKey
}

const STORAGE_KEY = 'kabary:active-event-tab'

export function useActiveEventTab() {
  const activeEvent = useState<ActiveEventTab | null>('kabary-active-event-tab', () => null)
  const cachedEventsCount = useState<number | null>('kabary-events-count', () => null)

  function setActiveEvent(payload: ActiveEventTab) {
    activeEvent.value = payload
    if (import.meta.client) {
      try {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
      } catch {
        // Ignore storage quota/privacy mode errors
      }
    }
  }

  function clearActiveEvent() {
    activeEvent.value = null
    if (import.meta.client) {
      try {
        sessionStorage.removeItem(STORAGE_KEY)
      } catch {
        // Ignore storage errors
      }
    }
  }

  function hydrateFromStorage() {
    if (!import.meta.client || activeEvent.value) return
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY)
      if (!raw) return
      const parsed = JSON.parse(raw) as Partial<ActiveEventTab>
      if (parsed && typeof parsed.id === 'string' && typeof parsed.title === 'string') {
        activeEvent.value = {
          id: parsed.id,
          title: parsed.title,
          tab:
            parsed.tab === 'portal' ||
            parsed.tab === 'students' ||
            parsed.tab === 'skl' ||
            parsed.tab === 'share'
              ? parsed.tab
              : undefined
        }
      }
    } catch {
      // Ignore malformed JSON
    }
  }

  function setCachedEventsCount(count: number) {
    cachedEventsCount.value = count
  }

  return {
    activeEvent,
    cachedEventsCount,
    setActiveEvent,
    clearActiveEvent,
    hydrateFromStorage,
    setCachedEventsCount
  }
}
