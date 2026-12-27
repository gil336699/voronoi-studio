import { describe, expect, it } from 'vitest'
import type { Polygon } from '../voronoi/geometry'
import { shapeFromOutlines } from '../voronoi/shape'
import { fitShape, fittedNow, ownNumbers } from './fitShape'
import { parseProject, serializeProject } from './project'
import { DEFAULTS, type Settings } from './settings'

const oval = (w: number, h: number): Polygon => Array.from({ length: 128 }, (_, i) => [w / 2 + w / 2 * Math.cos(i * Math.PI / 64), h / 2 + h / 2 * Math.sin(i * Math.PI / 64)])
const shape = (w: number, h: number) => shapeFromOutlines([oval(w, h)], `${w}.svg`)
const wing = shape(30, 8.6), disc = shape(20, 20), coaster = shape(100, 100)
const numbers = (s: Partial<Settings>) => [s.border, s.count]
// The settings after importing a shape, and after a change of the user's.
const bring = (now: Settings, before: Parameters<typeof fitShape>[2], what = wing) => { const { patch, fitted } = fitShape(what, now, before); return { s: { ...now, ...patch }, fitted } }

describe('fitting the settings to an imported shape', () => {
  it('lowers the border and the cells together, and leaves a big shape alone', () => {
    expect(numbers(bring(DEFAULTS, null).s)).toEqual([1.5, 40])
    expect(numbers(bring(DEFAULTS, null, coaster).s)).toEqual([5, 300])
  })

  it('starts each shape from your own numbers, not the ones it lowered for the shape before', () => {
    const small = bring(DEFAULTS, null)
    expect(numbers(bring(small.s, small.fitted, coaster).s)).toEqual([5, 300])
    const next = bring(small.s, small.fitted, disc)
    expect(next.fitted.cells.from).toBe(300)
    expect(numbers(bring(next.s, next.fitted, coaster).s)).toEqual([5, 300])
    // Numbers you set yourself are yours.
    expect(numbers(bring({ ...small.s, border: 1, count: 25 }, small.fitted, coaster).s)).toEqual([1, 25])
  })

  it('stops lowering the cells once you ask for more', () => {
    const small = bring(DEFAULTS, null)
    for (const count of [300, 120]) {
      const again = bring({ ...small.s, count }, small.fitted)
      expect(again.s.count).toBe(count)
      expect(again.fitted.cells).toEqual({ from: count, to: 40 }) // still offered
      const big = bring(again.s, again.fitted, coaster)
      expect(bring(big.s, big.fitted, disc).s.count).toBe(count)
    }
    // Going back to the fewer cells means yes to them again.
    const more = bring({ ...small.s, count: 300 }, small.fitted)
    expect(bring({ ...more.s, count: 40 }, more.fitted, disc).s.count).toBe(60)
  })

  it('forgets a design it no longer belongs to', () => {
    const small = bring(DEFAULTS, null)
    // Another design that happens to use the same numbers: they're its own.
    const other: Settings = { ...DEFAULTS, border: 1.5, count: 40 }
    expect(numbers(bring(other, small.fitted, coaster).s)).toEqual([1.5, 40])
    expect(numbers(bring({ ...DEFAULTS, count: 300 }, small.fitted).s)).toEqual([1.5, 40])
  })

  it('gives your own numbers back for a sheet picked from the presets', () => {
    const { s, fitted } = bring(DEFAULTS, null)
    const own = (over: Partial<Settings> = {}) => numbers(ownNumbers(fitted, { ...s, ...over }))
    expect(own()).toEqual([5, 300])
    expect(own({ width: 300, height: 86 })).toEqual([5, 300]) // the wing made bigger first
    expect(own({ shape: 'rect' })).toEqual([5, 300]) // or its sheet turned into a rectangle
    // Numbers you set since are yours, and so are those on a sheet that has left the shape behind.
    expect(own({ border: 1, count: 25 })).toEqual([1, 25])
    expect(own({ shape: 'rect', width: 200, height: 200 })).toEqual([1.5, 40])
    expect(numbers(ownNumbers(null, s))).toEqual([1.5, 40])
    expect(numbers(ownNumbers(fitted, { ...DEFAULTS, border: 1.5, count: 40 }))).toEqual([1.5, 40]) // another design
  })

  it('comes back with a saved or reloaded design', () => {
    const { s, fitted } = bring({ ...DEFAULTS, count: 250 }, null), design = { settings: s, points: new Float64Array(), handEdited: false }
    const back = parseProject(serializeProject(design, fitted))
    expect(back.fitted).toEqual({ ...fitted, shape: back.settings.customShape })
    expect(fittedNow(back.fitted, back.settings)).toEqual({ border: { from: 5, to: 1.5 }, cells: { from: 250, to: 40 } })
    expect(numbers(ownNumbers(back.fitted, back.settings))).toEqual([5, 250])
    // Not for another shape, nor from a file without one or with a damaged one.
    expect(serializeProject({ ...design, settings: { ...s, customShape: disc } }, fitted)).not.toContain('fitted')
    expect(parseProject(serializeProject(design)).fitted).toBeNull()
    for (const bad of [7, {}, { border: { from: 1, to: 5 }, cells: { from: 300, to: 40 } }, { border: { from: 5, to: 1 }, cells: { from: 1e9, to: 40 } }, { border: { from: '5', to: 1 }, cells: null }]) {
      const file = JSON.parse(serializeProject(design, fitted)) as Record<string, unknown>
      expect(parseProject(JSON.stringify({ ...file, fitted: bad })).fitted).toBeNull()
    }
  })

  it('keeps each note for as long as it is true', () => {
    const { s, fitted } = bring(DEFAULTS, null)
    expect(fittedNow(fitted, s)).toEqual({ border: { from: 5, to: 1.5 }, cells: { from: 300, to: 40 } })
    expect(fittedNow(fitted, { ...s, count: 300, border: 1 })).toEqual({ border: null, cells: { from: 300, to: 40 } }) // offers 40 again
    expect(fittedNow(fitted, { ...s, count: 300, width: 300, height: 86 }).cells).toBeNull() // big enough at this size
    expect(fittedNow(fitted, { ...s, count: 100 }).cells).toBeNull()
    expect(fittedNow(fitted, { ...s, autoSpacing: false }).cells).toBeNull()
    expect(fittedNow(fitted, { ...s, shape: 'rect' })).toEqual({ border: null, cells: null })
    expect(fittedNow(null, s)).toEqual({ border: null, cells: null })
    expect(fittedNow(bring(DEFAULTS, null, coaster).fitted, DEFAULTS)).toEqual({ border: null, cells: null })
  })
})
