import { describe, expect, it } from 'vitest'
import type { Polygon } from '../voronoi/geometry'
import { offset, ringsArea, shapeFromOutlines, shapeRings } from '../voronoi/shape'
import { borderFor, GOOD_ROOM, LEAST_ROOM, roomInside } from './border'

const oval = (w: number, h: number): Polygon => Array.from({ length: 128 }, (_, i) => [w / 2 + w / 2 * Math.cos(i * Math.PI / 64), h / 2 + h / 2 * Math.sin(i * Math.PI / 64)])
const shape = (...rings: Polygon[]) => shapeFromOutlines(rings, 'test.svg')
const box = (w: number, h: number, x = 0): Polygon => [[x, 0], [x + w, 0], [x + w, h], [x, h]]

describe('the border for an imported shape', () => {
  it('stays when the shape has room for it', () => {
    for (const s of [shape(oval(100, 100)), shape(oval(40, 40)), shape(oval(204, 102)), shape(box(300, 16))]) {
      expect(roomInside(s, 5)).toBeGreaterThan(LEAST_ROOM)
      expect(borderFor(s, 5, 'mm', 300)).toBe(5)
    }
    // A border someone already made narrow, or turned off, isn't touched.
    expect(borderFor(shape(oval(44, 18)), 1, 'mm', 300)).toBe(1)
    expect(borderFor(shape(oval(3, 3)), 0, 'mm', 300)).toBe(0)
  })

  it('is lowered to the widest round number that leaves half the shape', () => {
    // The wing that showed an empty sheet: 30 × 8.6 mm. And one that kept only a sliver.
    for (const [s, was, up] of [[shape(oval(30, 8.6)), 5, 2], [shape(oval(44, 14)), 5, 3], [shape(oval(20, 20)), 5, 3]] as const) {
      const now = borderFor(s, was, 'mm', 300)
      expect(roomInside(s, was)).toBeLessThan(LEAST_ROOM)
      expect(roomInside(s, now)).toBeGreaterThanOrEqual(GOOD_ROOM)
      expect(roomInside(s, up)).toBeLessThan(GOOD_ROOM)
      expect(now).toBeLessThan(up)
    }
    expect(borderFor(shape(oval(30, 8.6)), 5, 'mm', 300)).toBe(1.5)
    expect(borderFor(shape(oval(20, 20)), 5, 'mm', 300)).toBe(2.5)
  })

  it('counts every part and hole, not the size of the box round them', () => {
    // Twenty 2.1 mm strokes across 192 mm, and a ring whose band is 5 mm wide.
    const comb = shape(...Array.from({ length: 20 }, (_, k) => box(2.1, 100, k * 10)))
    expect(borderFor(comb, 5, 'mm', 300)).toBe(0.5)
    const ring = shape(oval(20, 20), oval(10, 10).map(([x, y]) => [x + 5, y + 5]))
    expect(borderFor(ring, 5, 'mm', 300)).toBe(1)
  })

  it('estimates the room left within half a percent', () => {
    const wavy: Polygon = Array.from({ length: 6000 }, (_, i) => { const t = i * Math.PI / 3000, r = 9 + Math.sin(t * 60); return [r * Math.cos(t) + 10, r * Math.sin(t) + 10] })
    for (const s of [shape(wavy), shape(oval(30, 8.6)), shape(oval(20, 20), oval(10, 10).map(([x, y]) => [x + 5, y + 5]))]) for (const d of [0.3, 1, 2]) {
      const rings = shapeRings(s, s.width, s.height)
      expect(Math.abs(roomInside(s, d) - ringsArea(offset(rings, -d)) / ringsArea(rings))).toBeLessThan(0.005)
    }
  })

  it('is a round number in the units shown, and none at all on hairlines', () => {
    const wing = shape(oval(30, 8.6))
    expect(borderFor(wing, 5, 'in', 300) / 25.4).toBeCloseTo(0.06, 9)
    expect(borderFor(wing, 5, 'px', 300) / 25.4 * 300).toBeCloseTo(15, 9)
    expect(borderFor(shape(...Array.from({ length: 5 }, (_, k) => box(0.1, 100, k * 10))), 5, 'mm', 300)).toBe(0)
  })
})
