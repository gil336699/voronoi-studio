// The copy of the design that comes back after a reload, a crash or a closed tab. It's kept twice: in the tab's own
// storage, so a reload brings back this tab's design even with another design open in a second tab, and in the
// browser's shared storage, for the next time the app is opened. The shared storage has one limit (about 5 MB) for
// every app on the same address, so it can be full; write() then says so, and the older copy left there is marked.
// (Before 1.13.5 there was only the shared copy: a second tab replaced it, and a full storage kept an old one silently.)
export type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

const KEY = 'voronoi-studio:session'
const STATE_KEY = 'voronoi-studio:session-unsaved'
// What the copy is: saved as a file since its last change, not saved, or older than the last change.
const SAVED = '0', UNSAVED = '1', OLD = '2'

// Reading or writing can throw: in private windows, when storage is turned off, or when it's full.
const get = (store: Store | null, key: string) => { try { return store?.getItem(key) ?? null } catch { return null } }
const put = (store: Store | null, key: string, value: string) => { try { if (!store) return false; store.setItem(key, value); return true } catch { return false } }
const drop = (store: Store | null, key: string) => { try { store?.removeItem(key) } catch { /* nothing to drop */ } }

export type SessionCopy = { text: string; saved: boolean; old: boolean }

export function readSession(tab: Store | null, shared: Store | null): SessionCopy | null {
  for (const store of [tab, shared]) {
    const text = get(store, KEY), state = get(store, STATE_KEY)
    if (text) return { text, saved: state !== UNSAVED && state !== OLD, old: state === OLD }
  }
  return null
}

// Returns whether the shared copy was kept, so the design would still be there after closing the tab.
export function writeSession(tab: Store | null, shared: Store | null, text: string, unsaved: boolean): boolean {
  const state = unsaved ? UNSAVED : SAVED
  // A tab copy that couldn't be renewed would hide the shared one, so it goes.
  if (!(put(tab, KEY, text) && put(tab, STATE_KEY, state))) { drop(tab, KEY); drop(tab, STATE_KEY) }
  const kept = put(shared, KEY, text)
  put(shared, STATE_KEY, kept ? state : OLD)
  return kept
}
