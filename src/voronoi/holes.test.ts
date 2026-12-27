import { describe, expect, it } from 'vitest'
import { findWebs } from '../lib/preflight'
import type { Polygon } from './geometry'
import { makeHoles, type HoleSettings } from './holes'

const settings: HoleSettings = { web: 2, radius: 1, minHole: 1 }
// Two rooms joined by a waist of the given width, so the hole pinches in two there.
const waisted = (waist: number, right = 16): Polygon => {
  const y0 = 10 - waist / 2, y1 = 10 + waist / 2
  return [[0, 0], [20, 0], [20.5, y0], [21, 0], [21 + right, 0], [21 + right, 20], [21, 20], [20.5, y1], [20, 20], [0, 20]]
}
const thinnest = (holes: ReturnType<typeof makeHoles>) => Math.min(...findWebs(holes, [], 10).map(w => w.width))

describe('webs inside one cell', () => {
  it('leaves a full web where a cell with a narrow waist becomes two holes', () => {
    for (const waist of [1.99, 1.9, 1.5, 1, 0.2]) for (const radius of [0, 1, 3]) {
      const holes = makeHoles([waisted(waist)], 0, { ...settings, radius })
      expect(holes.length).toBe(2)
      expect(thinnest(holes)).toBeGreaterThanOrEqual(settings.web - 1e-3)
      expect(thinnest(holes)).toBeLessThan(settings.web * 1.6) // cut back no farther than it needs
    }
  })

  it('keeps every pair of holes apart when a cell has several waists', () => {
    const y0 = 9.2, y1 = 10.8
    const chain: Polygon = [[0, 0], [20, 0], [20.5, y0], [21, 0], [35, 0], [35.5, y0], [36, 0], [48, 0], [48, 20], [36, 20], [35.5, y1], [35, 20], [21, 20], [20.5, y1], [20, 20], [0, 20]]
    const holes = makeHoles([chain], 0, settings)
    expect(holes.length).toBe(3)
    expect(thinnest(holes)).toBeGreaterThanOrEqual(settings.web - 1e-3)
  })

  it('leaves the largest hole as it was, and one hole alone', () => {
    // The same room on its own gives the hole the pair keeps.
    const pair = makeHoles([waisted(1.5)], 0, settings), wide = makeHoles([waisted(8)], 0, settings)
    expect(pair[0].area).toBeGreaterThan(pair[1].area)
    expect(pair[0].area).toBeGreaterThan(17.5 * 17.5)
    expect(wide.length).toBe(1)
  })

  it('drops a sliver right beside another hole, however small', () => {
    // A cell of a tight whirl, whose upper edge left a hole 0.3 thousandths of a millimetre wide 0.11 mm from the main one.
    const cell: Polygon = [[16.9105, 4.8762], [16.2895, 4.9303], [15.8078, 5.0157], [15.8942, 5.2286], [15.5318, 5.1964], [15.3064, 5.3317], [15.2571, 5.6824], [14.9678, 5.7317], [14.7884, 6.415], [14.5952, 7.0187], [14.4411, 6.4958],
      [14.3009, 5.9153], [14.0532, 5.7802], [14.0471, 5.4197], [13.8761, 5.2716], [13.5476, 5.3266], [13.5805, 5.0753], [13.1756, 4.9681], [12.5694, 4.927], [12.5886, 4.8], [16.9125, 4.8]]
    expect(makeHoles([cell], 0, { web: 0.4, radius: 0, minHole: 0 }).map(h => h.area > 0.5)).toEqual([true])
  })

  it('gives a part no hole once a full web leaves it too small', () => {
    const holes = makeHoles([waisted(1.95, 3.2)], 0, { ...settings, radius: 0 })
    for (const hole of holes) expect(hole.width).toBeGreaterThanOrEqual(settings.minHole)
    if (holes.length > 1) expect(thinnest(holes)).toBeGreaterThanOrEqual(settings.web - 1e-3)
  })
})
