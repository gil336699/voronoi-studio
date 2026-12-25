import { describe, expect, it } from 'vitest'
import type { Polygon } from '../voronoi/geometry'
import { buildGeometry } from '../voronoi/pattern'
import { shapeFromOutlines } from '../voronoi/shape'
import { runJob } from '../worker/jobs'
import { cellsFor, sizeNeeded } from './cellCount'
import { preflight, type CheckId } from './preflight'
import { DEFAULTS, stretchOf, type Settings } from './settings'

const oval = (w: number, h: number, x = 0, y = 0): Polygon => Array.from({ length: 128 }, (_, i) => [x + w / 2 + w / 2 * Math.cos(i * Math.PI / 64), y + h / 2 + h / 2 * Math.sin(i * Math.PI / 64)])
const box = (w: number, h: number, x = 0): Polygon => [[x, 0], [x + w, 0], [x + w, h], [x, h]]
const sheet = (rings: Polygon[], border: number, more: Partial<Settings> = {}): Settings => {
  const customShape = shapeFromOutlines(rings, 'test.svg')
  return { ...DEFAULTS, shape: 'custom', customShape, width: customShape.width, height: customShape.height, border, ...more }
}
// The share of cells Ready to cut? would list as too small, in the pattern the app really makes.
const TOO_SMALL: CheckId[] = ['thinCells', 'solid', 'smallHoles', 'collapsed']
function tooSmall(s: Settings): number {
  const { points } = runJob({ kind: 'generate', settings: s })
  const p = preflight(buildGeometry(points, { ...s, stretchSpec: stretchOf(s) }), points, s)
  return p.checks.filter(c => TOO_SMALL.includes(c.id)).reduce((n, c) => n + c.count, 0) / p.cells
}
const wing = [oval(30, 8.6)], ring = [oval(20, 20), oval(10, 10, 5, 5)]

describe('the cell count for an imported shape', () => {
  it('stays when its cells are big enough to cut', () => {
    for (const s of [sheet([oval(100, 100)], 5), sheet([oval(204, 102)], 5), sheet([oval(40, 40)], 5), sheet([oval(100, 100)], 5, { cellStyle: 'holes' }), sheet(wing, 1.5, { count: 60 })]) {
      expect(cellsFor(s)).toBe(s.count)
      expect(tooSmall(s)).toBeLessThan(0.2)
    }
  })

  it('is lowered to a round number whose cells can be cut, in both styles', () => {
    for (const s of [sheet(wing, 1.5), sheet([oval(20, 20)], 2.5), sheet(ring, 1)]) for (const cellStyle of ['lines', 'holes'] as const) {
      const was = { ...s, cellStyle }, now = { ...was, count: cellsFor(was) }
      expect(now.count).toBeLessThan(300)
      expect(tooSmall(was)).toBeGreaterThan(0.9)
      expect(tooSmall(now)).toBeLessThan(0.1)
    }
    expect(cellsFor(sheet(wing, 1.5))).toBe(40)
    expect(cellsFor(sheet(wing, 1.5, { cellStyle: 'holes' }))).toBe(10) // each cell holds a 2 mm web as well
  })

  it('leaves more room for stretched cells, which are narrower', () => {
    const s = sheet([oval(40, 40)], 5, { stretch: 3, stretchAngle: 20 })
    expect(cellsFor({ ...s, stretch: 1 })).toBe(300)
    expect(tooSmall({ ...s, stretch: 1 })).toBeLessThan(0.1)
    expect(tooSmall(s)).toBeGreaterThan(1 / 3)
    expect(cellsFor(s)).toBe(80)
    expect(tooSmall({ ...s, count: 80 })).toBeLessThan(0.1)
  })

  it('follows the material, and does nothing without its limits', () => {
    expect(cellsFor(sheet(wing, 1.5, { smallestWeb: 2 }))).toBe(10)
    expect(cellsFor(sheet(wing, 1.5, { smallestWeb: 0.3 }))).toBe(300)
    expect(cellsFor(sheet(wing, 1.5, { smallestWeb: 0, kerf: 0 }))).toBe(300)
    expect(sizeNeeded({ ...DEFAULTS, smallestWeb: 0.1, kerf: 0.3 })).toBe(0.3)
  })

  it('stays when the spacing sets the count, or when no count would help', () => {
    expect(cellsFor(sheet(wing, 1.5, { autoSpacing: false }))).toBe(300)
    expect(cellsFor(sheet(wing, 1.5, { autoSpacing: false, placement: 'random' }))).toBe(40) // Random has no spacing to set
    expect(cellsFor(sheet([box(4, 3)], 0, { cellStyle: 'holes' }))).toBe(300)
    expect(cellsFor(sheet([box(4, 3)], 3))).toBe(300) // the border leaves nothing
  })
})
