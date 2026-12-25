import { describe, expect, it } from 'vitest'
import { readSession, writeSession, type Store } from './session'

// A browser storage with room for `room` characters, keys included, as localStorage counts them.
function fake(room = Infinity): Store & { size: () => number } {
  const items = new Map<string, string>()
  const size = () => [...items].reduce((n, [k, v]) => n + k.length + v.length, 0)
  return {
    size,
    getItem: key => items.get(key) ?? null,
    removeItem: key => { items.delete(key) },
    setItem: (key, value) => {
      const old = items.get(key)
      if (size() - (old === undefined ? 0 : key.length + old.length) + key.length + value.length > room) throw new DOMException('full', 'QuotaExceededError')
      items.set(key, value)
    },
  }
}

describe('the session copy', () => {
  it('comes back after a reload, saved or not', () => {
    const tab = fake(), shared = fake()
    expect(readSession(tab, shared)).toBeNull()
    expect(writeSession(tab, shared, 'design A', true)).toBe(true)
    expect(readSession(tab, shared)).toEqual({ text: 'design A', saved: false, old: false })
    writeSession(tab, shared, 'design A', false)
    expect(readSession(tab, shared)).toEqual({ text: 'design A', saved: true, old: false })
  })

  it('gives each tab its own design back, and a new tab the latest one', () => {
    const one = fake(), two = fake(), shared = fake()
    writeSession(one, shared, 'design in tab 1', true)
    writeSession(two, shared, 'design in tab 2', true)
    expect(readSession(one, shared)?.text).toBe('design in tab 1')
    expect(readSession(two, shared)?.text).toBe('design in tab 2')
    expect(readSession(fake(), shared)?.text).toBe('design in tab 2')
  })

  it('says when the shared storage is full, still survives a reload, and marks the older copy left behind', () => {
    const tab = fake(), shared = fake(120)
    expect(writeSession(tab, shared, 'small design', false)).toBe(true)
    const big = 'x'.repeat(200)
    expect(writeSession(tab, shared, big, true)).toBe(false)
    expect(readSession(tab, shared)).toEqual({ text: big, saved: false, old: false }) // a reload of this tab
    expect(readSession(fake(), shared)).toEqual({ text: 'small design', saved: false, old: true }) // the tab was closed
    expect(writeSession(tab, shared, 'small again', true)).toBe(true) // room again
    expect(readSession(fake(), shared)).toEqual({ text: 'small again', saved: false, old: false })
  })

  it('never lets a tab copy that could not be renewed hide a newer shared one', () => {
    const tab = fake(120), shared = fake()
    writeSession(tab, shared, 'first', true)
    writeSession(tab, shared, 'y'.repeat(200), true)
    expect(readSession(tab, shared)?.text).toBe('y'.repeat(200))
  })

  it('works with storage turned off', () => {
    const broken: Store = { getItem: () => { throw new Error('off') }, setItem: () => { throw new Error('off') }, removeItem: () => { throw new Error('off') } }
    for (const s of [null, broken]) { expect(readSession(s, s)).toBeNull(); expect(writeSession(s, s, 'design', true)).toBe(false) }
  })
})
