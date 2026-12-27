import { describe, expect, it } from 'vitest'
import type { Polygon, Segment } from '../voronoi/geometry'
import { buildGeometry, patternRegion } from '../voronoi/pattern'
import { regionPerimeter, regionRings } from '../voronoi/region'
import { seedPoints } from '../voronoi/seeding'
import { shapeFromOutlines, shapeIndex } from '../voronoi/shape'
import { cutLength, cutPaths } from './cutPaths'
import { cutDxf } from './dxfExport'
import { DEFAULTS, seedSettings, type Settings } from './settings'
import { laserSvg } from './svgExport'

const oval: Polygon = Array.from({ length: 96 }, (_, i) => [90 + 90 * Math.cos(i * Math.PI / 48), 50 + 50 * Math.sin(i * Math.PI / 48)])
const window: Polygon = [[80, 40], [80, 60], [100, 60], [100, 40]]
const plate = shapeFromOutlines([oval, window], 'plate.svg')
const custom = { shape: 'custom' as const, customShape: plate, width: plate.width, height: plate.height }

function design(over: Partial<Settings>) {
  const s: Settings = { ...DEFAULTS, showSites: false, count: 120, ...over }
  const points = seedPoints(seedSettings(s), patternRegion(s)).points
  return { s, points, g: buildGeometry(points, s) }
}

// Every red line in a Laser SVG: its length, arcs as arcs, and its straight pieces.
function redLines(svg: string): { length: number; pieces: Segment[] } {
  let length = 0
  const pieces: Segment[] = []
  const line = (a: number, b: number, c: number, d: number) => { length += Math.hypot(c - a, d - b); pieces.push([a, b, c, d]) }
  for (const [, group] of svg.matchAll(/<g id="cut-(?:inner|outer)"[^>]*>([\s\S]*?)<\/g>/g)) {
    for (const [, w, h] of group.matchAll(/<rect[^>]*?width="([\d.]+)" height="([\d.]+)"/g)) length += 2 * (+w + +h)
    for (const [, rx, ry] of group.matchAll(/<ellipse[^>]*?rx="([\d.]+)" ry="([\d.]+)"/g)) { const a = +rx, b = +ry; length += Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b))) }
    for (const [, d] of group.matchAll(/ d="([^"]+)"/g)) {
      let x = 0, y = 0, sx = 0, sy = 0
      for (const [, c, rest] of d.matchAll(/([MLAZ])([^MLAZ]*)/g)) {
        const n = rest.trim().split(/\s+/).map(Number)
        if (c === 'M') { [x, y] = n; [sx, sy] = n }
        else if (c === 'L') { line(x, y, n[0], n[1]); [x, y] = n }
        else if (c === 'Z') { line(x, y, sx, sy); x = sx; y = sy }
        else { const t = 2 * Math.asin(Math.min(1, Math.hypot(n[5] - x, n[6] - y) / (2 * n[0]))); length += n[0] * (n[3] ? 2 * Math.PI - t : t); x = n[5]; y = n[6] }
      }
    }
  }
  return { length, pieces }
}

const veined: [string, Partial<Settings>][] = [
  ['wing veins', { veins: 'wing', border: 0 }], ['leaf veins', { veins: 'leaf', border: 0 }],
  ['wing veins in an ellipse', { veins: 'wing', border: 0, shape: 'ellipse', width: 180, height: 120 }], ['wing veins in an imported shape', { veins: 'wing', border: 0, ...custom }],
]

describe('what a cut file holds', () => {
  it('says the length of the lines it writes', () => {
    const cases: [string, Partial<Settings>][] = [
      ['lines', {}], ['holes', { cellStyle: 'holes' }], ['no border', { border: 0 }], ['ellipse', { shape: 'ellipse' }], ['imported shape', custom], ['imported shape, holes', { ...custom, cellStyle: 'holes' }],
      ['no outline', { sheetOutline: false }], ['no outline or border', { sheetOutline: false, border: 0 }], ['edges hidden', { showEdges: false }], ['only marks', { showEdges: false, sheetOutline: false, showSites: true }],
      ['veins with a border', { veins: 'wing' }], ['veins, holes', { veins: 'wing', border: 0, cellStyle: 'holes' }], ['veins, no outline', { veins: 'wing', border: 0, sheetOutline: false }], ...veined,
    ]
    for (const [name, over] of cases) {
      const { s, points, g } = design(over), file = redLines(laserSvg(g, points, s)).length
      expect(Math.abs(cutLength(g, s) - file), `${name}: ${cutLength(g, s).toFixed(2)} shown, ${file.toFixed(2)} in the file`).toBeLessThan(0.2)
    }
  })

  it('cuts the sheet edge once where veins run out to it', () => {
    const length = (pieces: Segment[]) => pieces.reduce((n, p) => n + Math.hypot(p[2] - p[0], p[3] - p[1]), 0)
    for (const [name, over] of veined) {
      const { s, points, g } = design(over), cut = cutPaths(g, points, s), edge = shapeIndex(regionRings(g.sheet))
      expect(cut.open.length, name).toBeGreaterThan(1)
      // A rectangle and an ellipse are written whole, so only an imported outline shows up as pieces, once.
      const along = redLines(laserSvg(g, points, s)).pieces.filter(p => edge.follows(p, 0.002))
      expect(length(along), name).toBeCloseTo(s.shape === 'custom' ? regionPerimeter(g.sheet) : 0, 1)
      // Nothing else goes missing: the sides and the ends along the edge make up the veins' outline.
      const outline = g.veins.map(ring => ring.map((p, i): Segment => [...p, ...ring[(i + 1) % ring.length]]))
      const ends = length(outline.flat().filter(p => edge.follows(p, 0.002)))
      const sides = length(cut.open.flatMap(line => line.slice(1).map((p, i): Segment => [...line[i], ...p])))
      const closed = length(outline.filter(ring => !ring.some(p => edge.follows(p, 0.002))).flat())
      expect(ends, name).toBeGreaterThan(1)
      expect(sides + closed, name).toBeCloseTo(length(outline.flat()) - ends, 6)
    }
  })

  it('writes the veins\u2019 sides to a DXF as open lines', () => {
    const { s, points, g } = design(veined[0][1])
    const open = cutDxf(g, points, s).split('0\nPOLYLINE\n').slice(1).filter(p => /\n70\n0\n/.test(p.split('VERTEX')[0]))
    expect(open.length).toBe(cutPaths(g, points, s).open.length)
  })
})
