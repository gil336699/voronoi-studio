import { useEffect, useRef } from 'react'

// The browser's Back closes what's open over the page, the last opened first, rather than leaving the page. Each thing
// opened adds a history entry for Back to use up; closing it any other way takes its entry out again.
const open: { close: () => void }[] = []
let spare = 0 // entries whose thing has closed, about to be taken out
let ours = 0 // pops the page made itself, taking them out
let timer = 0

function onBack() {
  if (ours > 0) { ours--; return }
  open.pop()?.close()
}

// Takes entries out in one go: the browser may give one pop for several steps back.
function drop(n: number) {
  ours++
  window.addEventListener('popstate', onBack) // the same listener, so only ever once
  window.history.go(-n)
}

// A page reloaded with something open keeps its entries, with nothing open for them to close.
export function dropStale() {
  const left = Number((window.history.state as { open?: number } | null)?.open)
  if (left > 0) drop(left)
}

export function useBack(isOpen: boolean, close: () => void) {
  const latest = useRef(close)
  useEffect(() => { latest.current = close }, [close])
  useEffect(() => {
    if (!isOpen) return
    const me = { close: () => latest.current() }
    window.addEventListener('popstate', onBack)
    open.push(me)
    // One that opens just as another closes takes over its entry.
    if (spare > 0) spare--; else window.history.pushState({ open: open.length }, '')
    return () => {
      const at = open.indexOf(me)
      if (at < 0) return // Back closed it, and used its entry.
      open.splice(at, 1)
      spare++
      window.clearTimeout(timer)
      timer = window.setTimeout(() => { const n = spare; spare = 0; if (n) drop(n) }, 0)
    }
  }, [isOpen])
}
