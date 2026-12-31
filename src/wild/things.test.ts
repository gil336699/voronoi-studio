import { describe, expect, it } from 'vitest'
import { createRng } from '../voronoi/random'
import { findThings, steady } from './things'

type Paint = (x: number, y: number) => [number, number, number] | null
// A table lit from one corner, with camera noise, and things painted on it.
function photo(w: number, h: number, things: Paint[], paper: [number, number, number] = [225, 220, 210]) {
  const rnd = createRng(3), out = new Uint8ClampedArray(w * h * 4)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const light = 1 - 0.35 * (x / w) - 0.15 * (y / h) ** 2
    let c = paper
    for (const paint of things) c = paint(x, y) ?? c
    for (let k = 0; k < 3; k++) out[(y * w + x) * 4 + k] = c[k] * light + (rnd() - 0.5) * 14
    out[(y * w + x) * 4 + 3] = 255
  }
  return out
}
const disc = (cx: number, cy: number, r: number, c: [number, number, number]): Paint => (x, y) => (Math.hypot(x - cx, y - cy) < r ? c : null)
const grain = (cx: number, cy: number, turn: number, c: [number, number, number], long = 9, wide = 3.2): Paint => (x, y) => {
  const u = (x - cx) * Math.cos(turn) + (y - cy) * Math.sin(turn), v = (y - cy) * Math.cos(turn) - (x - cx) * Math.sin(turn)
  return (u / long) ** 2 + (v / wide) ** 2 < 1 ? c : null
}

describe('things on a table', () => {
  it('finds dark and pale things under uneven light, each at its centre', () => {
    const spots: [number, number, number, [number, number, number]][] = [[60, 50, 14, [120, 70, 40]], [200, 60, 9, [250, 160, 60]], [300, 200, 20, [90, 95, 105]], [120, 180, 6, [40, 90, 160]]]
    const found = findThings(photo(360, 240, spots.map(([x, y, r, c]) => disc(x, y, r, c))), 360, 240)
    expect(found).toHaveLength(4)
    for (const [x, y] of spots) expect(Math.min(...found.map(f => Math.hypot(f.x - x - 0, f.y - y)))).toBeLessThan(1.2)
  })
  it('counts coins that touch, and long grains once each', () => {
    const coins = [disc(100, 100, 20, [150, 100, 50]), disc(139, 100, 20, [150, 100, 50]), disc(120, 134, 20, [150, 100, 50])]
    expect(findThings(photo(300, 220, coins), 300, 220)).toHaveLength(3)
    const rnd = createRng(8), rice: Paint[] = []
    for (let i = 0; i < 48; i++) rice.push(grain(30 + (i % 8) * 42 + rnd() * 10, 30 + Math.floor(i / 8) * 40 + rnd() * 10, rnd() * 3.14, [252, 250, 240]))
    expect(findThings(photo(370, 270, rice, [60, 70, 90]), 370, 270)).toHaveLength(48)
  })
  it('counts a ring once, leaves out a soft shadow and a hand, and finds nothing on an empty table', () => {
    const ring: Paint = (x, y) => { const d = Math.hypot(x - 80, y - 80); return d < 18 && d > 10 ? [170, 130, 40] : null }
    const shadow: Paint = (x, y) => (Math.hypot(x - 206, y - 86) < 17 ? [190, 185, 176] : null)
    const hand: Paint = (x, y) => (y > 170 && x > 90 && x < 330 ? [205, 150, 120] : null)
    const found = findThings(photo(360, 260, [ring, shadow, disc(200, 80, 12, [30, 30, 40]), hand]), 360, 260)
    expect(found.map(f => [Math.round(f.x / 5) * 5, Math.round(f.y / 5) * 5]).sort((a, b) => a[0] - b[0])).toEqual([[80, 80], [200, 80]])
    expect(findThings(photo(300, 200, []), 300, 200)).toEqual([])
  })
  it('steadies things that hardly moved, and lets moved and new ones go straight to their place', () => {
    const at = (x: number) => ({ x, y: 0, area: 9 })
    expect(steady([at(10), at(50)], [at(12), at(90)], 5).map(t => t.x)).toEqual([10.8, 90])
  })
})
