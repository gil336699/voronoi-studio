import { describe, expect, it } from 'vitest'
import { runJob } from '../worker/jobs'
import { patternRegion } from '../voronoi/pattern'
import { contains } from '../voronoi/region'
import { planChange, type Doc } from './changes'
import { parseProject, serializeProject } from './project'
import { DEFAULTS } from './settings'
import { shapeFromOutlines } from '../voronoi/shape'
import type { Polygon } from '../voronoi/geometry'

const doc = (over: Partial<Doc> = {}): Doc => ({ settings: DEFAULTS, points: runJob({ kind: 'generate', settings: DEFAULTS }).points, handEdited: false, stale: false, ...over })

describe('what a settings change does to the points', () => {
  // Before 1.13.2 a change to the values already set made a new design, so choosing the option already chosen, or a
  // drag that didn't move the picture, marked a design that had just been opened or saved as having unsaved changes.
  it('gives back the same design for a change that changes nothing, so nothing is unsaved', () => {
    const prev = doc()
    for (const patch of [{ veins: prev.settings.veins }, { count: prev.settings.count, cellStyle: prev.settings.cellStyle }, { pictureX: prev.settings.pictureX }, {}]) {
      const { next, remake } = planChange(prev, patch)
      expect(next).toBe(prev)
      expect(remake).toBe(false)
    }
    expect(planChange(prev, { count: prev.settings.count + 1 }).next).not.toBe(prev)
  })

  it('makes a new pattern for pattern settings, or waits if points were edited by hand', () => {
    expect(planChange(doc(), { count: 120 }).remake).toBe(true)
    const prev = doc({ handEdited: true })
    const edited = planChange(prev, { count: 120 })
    expect(edited.remake).toBe(false)
    expect(edited.next.stale).toBe(true)
    expect(edited.next.points).toBe(prev.points)
  })

  it('stretches points to a new sheet when Keep points is on, and remakes when it is off', () => {
    const kept = planChange(doc(), { width: 400 })
    expect(kept.remake).toBe(false)
    expect(Math.max(...kept.next.points.filter((_, i) => i % 2 === 0))).toBeGreaterThan(300)
    expect(planChange(doc({ settings: { ...DEFAULTS, keepPoints: false } }), { width: 400 }).remake).toBe(true)
  })

  it('makes a pattern when the border is lowered after it left no room, even with Keep points on', () => {
    // Twenty 2.1 mm strokes: a 1.5 mm border leaves nothing to fill, so the design has no points to keep.
    const comb = shapeFromOutlines(Array.from({ length: 20 }, (_, k) => [[k * 10, 0], [k * 10 + 2.1, 0], [k * 10 + 2.1, 100], [k * 10, 100]] as Polygon), 'comb.svg')
    const settings = { ...DEFAULTS, shape: 'custom' as const, customShape: comb, width: 192.1, height: 100, border: 1.5, keepPoints: true }
    const empty: Doc = { settings, points: new Float64Array(), handEdited: false, stale: false }
    expect(planChange(empty, { border: 1 }).remake).toBe(true)
    expect(planChange(empty, { width: 150 }).remake).toBe(true)
    // With room, Keep points still keeps them.
    const roomy: Doc = { ...empty, settings: { ...settings, border: 0 }, points: Float64Array.from([1, 50]) }
    expect(planChange(roomy, { border: 0.5 }).remake).toBe(false)
  })

  it('keeps every point inside when the sheet becomes an ellipse', () => {
    const { next } = planChange(doc(), { shape: 'ellipse' })
    const region = patternRegion(next.settings)
    for (let i = 0; i < next.points.length; i += 2) expect(contains(region, next.points[i], next.points[i + 1])).toBe(true)
  })

  it('never remakes the pattern for style changes', () => {
    const before = doc()
    for (const patch of [{ lineColor: '#000000' }, { cellStyle: 'holes' as const }, { web: 5 }, { showSites: false }, { units: 'in' as const }]) {
      const { next, remake } = planChange(before, patch)
      expect(remake).toBe(false)
      expect(next.points.length).toBe(before.points.length)
    }
  })

  it('keeps pixel sizes when pixels per inch changes on a pixel sheet', () => {
    const px = doc({ settings: { ...DEFAULTS, units: 'px', width: 91.44, height: 91.44, web: 2 } })
    const { next } = planChange(px, { dpi: 72 })
    expect((next.settings.width / 25.4) * 72).toBeCloseTo(1080)
    expect(next.settings.web).toBeCloseTo(2 * (300 / 72))
    // On a millimetre sheet the size stays put.
    expect(planChange(doc(), { dpi: 72 }).next.settings.width).toBe(200)
  })
})

// 1.17.0. Undone and redone, or reloaded, before its pattern arrived, a design kept the new settings with the old points.
describe('a design whose pattern is still being made', () => {
  it('says so until the pattern arrives, through changes that ask for none', () => {
    const asked = planChange(doc(), { count: 500 }).next
    expect(asked.unmade).toBe(true)
    expect(planChange(asked, { lineColor: '#112233' }).next.unmade).toBe(true)
    expect(planChange(asked, { width: 300 }).next.unmade).toBe(true)
    expect(planChange(doc(), { lineColor: '#112233' }).next.unmade).toBeFalsy()
    expect(planChange(doc({ handEdited: true }), { count: 500 }).next.unmade).toBeFalsy()
  })
  it('is remembered by the copy kept for a reload, and never by a finished design', () => {
    expect(parseProject(serializeProject(planChange(doc(), { count: 500 }).next)).unmade).toBe(true)
    expect(serializeProject(doc({ unmade: false }))).not.toContain('unmade')
    expect(parseProject(serializeProject(doc())).unmade).toBeUndefined()
  })
})

// 1.17.0. A moved picture kept its millimetres while everything round it was scaled, so the cells no longer fitted it.
it('keeps a picture where it is on a pixel sheet when pixels per inch change', () => {
  const prev = doc({ settings: { ...DEFAULTS, units: 'px', dpi: 300, pictureX: 30, pictureY: -12, pictureSoftness: 2 } })
  const { settings } = planChange(prev, { dpi: 100 }).next
  expect([settings.width, settings.pictureX, settings.pictureY, settings.pictureSoftness].map(v => Math.round(v))).toEqual([600, 90, -36, 6])
})
