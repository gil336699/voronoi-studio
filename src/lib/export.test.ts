import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { arcFromBulge, type Outline } from '../voronoi/holes'
import { buildGeometry, patternRegion } from '../voronoi/pattern'
import { seedPoints } from '../voronoi/seeding'
import { shapeFromOutlines } from '../voronoi/shape'
import { cutContents, cutLayers, cutProblem, outlineAdvice, tidyOutline } from './cutPaths'
import { parseProject } from './project'
import { cutDxf, LAYER_DELAUNAY, LAYER_INNER, LAYER_OUTER, LAYER_SITES } from './dxfExport'
import { DEFAULTS, seedSettings, type Settings } from './settings'
import { artworkSvg, LASER_DELAUNAY, LASER_OUTLINE, LASER_RED, LASER_SITES, laserSvg, outlinePath } from './svgExport'
import { runJob } from '../worker/jobs'

const design = (over: Partial<Settings> = {}) => {
  const s = { ...DEFAULTS, ...over }
  const points = seedPoints(seedSettings(s), patternRegion(s)).points
  return { s, points, g: buildGeometry(points, s) }
}

// Pairs of DXF group codes and values, as a reader sees them.
const dxfPairs = (text: string) => {
  const lines = text.trimEnd().split('\n')
  const pairs: [number, string][] = []
  for (let i = 0; i < lines.length; i += 2) pairs.push([Number(lines[i]), lines[i + 1]])
  return pairs
}

describe('SVG export', () => {
  it('leaves cuts shorter than 5 µm out of cut files, so a laser never fires a dot', () => {
    const { s, points, g } = design({ showSites: false, showDelaunay: true })
    const tiny = [[50, 50, 50.0004, 50], [60, 60, 60, 60]] as [number, number, number, number][]
    const geometry = { ...g, edges: { internal: [...g.edges.internal, ...tiny] }, delaunay: [...g.delaunay, ...tiny] }
    const svg = laserSvg(geometry, points, s)
    const zero = [...svg.matchAll(/M(-?[\d.]+) (-?[\d.]+)L(-?[\d.]+) (-?[\d.]+)/g)].filter(m => m[1] === m[3] && m[2] === m[4])
    expect(zero).toEqual([])
    expect(dxfPairs(cutDxf(geometry, points, s)).filter(([c, v]) => c === 0 && v === 'LINE').length).toBe(g.edges.internal.length + g.delaunay.length)
  })

  it('writes the artwork at real size, with each edge once', () => {
    const { s, points, g } = design()
    const svg = artworkSvg(g, points, s)
    expect(svg).toContain('width="200mm" height="200mm" viewBox="0 0 200 200"')
    const edges = svg.match(/M[\d.]+ [\d.]+L/g) ?? []
    expect(edges.length).toBe(g.edges.internal.length)
    expect(svg.match(/<circle /g)).toHaveLength(300)
  })

  it('keeps pixel sizes for pixel artwork and inches for inch sheets', () => {
    expect(artworkSvg(design({ units: 'px' }).g, new Float64Array(), { ...DEFAULTS, units: 'px' })).toContain('width="2362" height="2362"')
    expect(laserSvg(design().g, new Float64Array(), { ...DEFAULTS, units: 'in', width: 254, height: 127 })).toContain('width="10in" height="5in" viewBox="0 0 254 127"')
  })

  it('writes laser cuts as red hairlines, holes before the outer cut', () => {
    const { s, points, g } = design({ cellStyle: 'holes', showSites: false })
    const svg = laserSvg(g, points, s)
    expect(svg).toContain('stroke="#ff0000" stroke-width="0.025"')
    expect(svg).not.toContain('<circle')
    expect(svg.match(/<path d=/g)).toHaveLength(g.holes.length)
    expect(svg.indexOf('cut-inner')).toBeLessThan(svg.indexOf('cut-outer'))
    expect(laserSvg(g, points, { ...s, sheetOutline: false })).not.toContain('cut-outer')
  })

  it('gives the sheet outline a colour of its own, so it can be cut last (red like the holes before 1.16.0)', () => {
    const colours = (svg: string) => Object.fromEntries([...svg.matchAll(/<g id="([^"]+)" fill="none" stroke="([^"]+)"/g)].map(m => [m[1], m[2]]))
    for (const cellStyle of ['holes', 'lines'] as const) {
      const { s, points, g } = design({ cellStyle, showSites: true, showDelaunay: true })
      const all = colours(laserSvg(g, points, s))
      expect(all).toEqual({ delaunay: LASER_DELAUNAY, sites: LASER_SITES, 'cut-inner': LASER_RED, 'cut-outer': LASER_OUTLINE })
      expect(new Set(Object.values(all)).size).toBe(4)
      // Only the outline is orange, and without it nothing is.
      expect(laserSvg(g, points, s).split(LASER_OUTLINE)).toHaveLength(2)
      expect(laserSvg(g, points, { ...s, sheetOutline: false })).not.toContain(LASER_OUTLINE)
    }
    // An imported shape's own holes are inner cuts, so they stay red.
    const ring = shapeFromOutlines([[[0, 0], [100, 0], [100, 100], [0, 100]], [[40, 40], [60, 40], [60, 60], [40, 60]]], 'ring')
    const { s, points, g } = design({ shape: 'custom', customShape: ring, width: 100, height: 100, showEdges: false, showSites: false })
    const svg = laserSvg(g, points, s)
    expect(colours(svg)).toEqual({ 'cut-inner': LASER_RED, 'cut-outer': LASER_OUTLINE })
    expect(svg.split('cut-outer')[1].match(/M/g)).toHaveLength(1)
  })

  it('gives the DXF layers the same colours as the Laser SVG (the outline was blue before 1.16.1)', () => {
    // AutoCAD's colour numbers, as RGB.
    const rgb: Record<number, string> = { 1: '#ff0000', 3: '#00ff00', 5: '#0000ff', 6: '#ff00ff', 30: '#ff7f00' }
    const { s, points, g } = design({ cellStyle: 'holes', showSites: true, showDelaunay: true })
    const pairs = dxfPairs(cutDxf(g, points, s)), colours: Record<string, string> = {}
    pairs.forEach(([code, value], i) => { if (code === 0 && value === 'LAYER') colours[pairs[i + 1][1]] = rgb[Number(pairs[i + 3][1])] })
    expect(Object.keys(colours).sort()).toEqual([LAYER_INNER, LAYER_OUTER, LAYER_DELAUNAY, LAYER_SITES].sort())
    const near = (a: string, b: string) => Math.max(...[1, 3, 5].map(i => Math.abs(parseInt(a.slice(i, i + 2), 16) - parseInt(b.slice(i, i + 2), 16))))
    for (const [layer, colour] of [[LAYER_INNER, LASER_RED], [LAYER_OUTER, LASER_OUTLINE], [LAYER_SITES, LASER_SITES], [LAYER_DELAUNAY, LASER_DELAUNAY]]) expect(near(colours[layer], colour), layer).toBeLessThanOrEqual(1)
    // Lines take their layer's colour: none has one of its own.
    expect(pairs.filter(([code]) => code === 62)).toHaveLength(4)
  })

  it('picks an outline colour that comes after red where laser software runs colours in order', () => {
    // By value (Glowforge), by brightness, and by place in LightBurn's list of layers.
    const value = (c: string) => parseInt(c.slice(1), 16)
    const light = (c: string) => [1, 3, 5].reduce((sum, i, k) => sum + [0.2126, 0.7152, 0.0722][k] * parseInt(c.slice(i, i + 2), 16), 0)
    const lightBurn = ['#000000', '#0000ff', '#ff0000', '#00e000', '#d0d000', '#ff8000', '#00e0e0', '#ff00ff']
    for (const place of [value, light, (c: string) => lightBurn.indexOf(c)]) expect(place(LASER_OUTLINE)).toBeGreaterThan(place(LASER_RED))
  })

  it('drops hole-outline pieces under 10 µm, keeping holes closed and arcs as arcs', () => {
    // A square hole with a 1 µm piece, a 6 µm piece before an arc, and a last point 7 µm from the first.
    const o: Outline = { points: [[0, 0], [0.001, 0], [10, 0], [10.006, 0], [10, 10], [0, 10], [0, 0.007]], bulges: [0, 0, 0, 0.3, 0, 0, 0] }
    expect(tidyOutline(o)).toEqual({ points: [[0, 0], [10, 0], [10, 10], [0, 10]], bulges: [0, 0.3, 0, 0] })
    expect(tidyOutline({ points: [[0, 0], [0.002, 0], [0, 0.002]], bulges: [0, 0, 0] })).toBeNull()
  })

  it('writes holes along veins without pieces a cutter would stall on (1.11.0 had 88 under 10 µm)', () => {
    const s: Settings = { ...DEFAULTS, count: 400, showSites: false, seed: 3, shape: 'ellipse', veins: 'leaf', veinLoops: true, veinWidth: 2,
      cellStyle: 'holes', web: 0.8, cornerRadius: 0.5, minHole: 0.3 }
    let points = runJob({ kind: 'generate', settings: s }).points
    points = runJob({ kind: 'relax', settings: s, points, steps: 20 }).points
    const g = buildGeometry(points, s)
    // Each piece of each hole path, from its end points (written to 1 µm, so a 10 µm piece can read 9.x µm).
    const pieces = (d: string) => {
      const n = d.match(/-?\d*\.?\d+/g)!.map(Number), out: number[] = []
      const cmds = d.match(/[MLAZ]/g)!
      let k = 0, x = 0, y = 0, x0 = 0, y0 = 0
      for (const c of cmds) {
        if (c === 'M') { x = x0 = n[k++]; y = y0 = n[k++] }
        else if (c === 'L' || c === 'A') { if (c === 'A') k += 5; const nx = n[k++], ny = n[k++]; out.push(Math.hypot(nx - x, ny - y)); x = nx; y = ny }
        else if (Math.hypot(x - x0, y - y0) > 1e-9) out.push(Math.hypot(x - x0, y - y0))
      }
      return out
    }
    const svg = laserSvg(g, points, s)
    const holes = [...svg.matchAll(/<path d="(M[^"]*Z)"\/>/g)].map(m => m[1])
    expect(holes.length).toBeGreaterThan(300)
    expect(Math.min(...holes.flatMap(pieces))).toBeGreaterThanOrEqual(0.009)
    // The DXF's hole polylines too: no two vertices in a row closer than that.
    const pairs = dxfPairs(cutDxf(g, points, s))
    let prev: [number, number] | null = null, nearest = Infinity
    for (let i = 0; i < pairs.length; i++) {
      const [c, v] = pairs[i]
      if (c === 0 && v === 'POLYLINE') prev = null
      if (c === 0 && v === 'VERTEX') {
        const x = Number(pairs.slice(i, i + 12).find(([cc]) => cc === 10)![1]), y = Number(pairs.slice(i, i + 12).find(([cc]) => cc === 20)![1])
        if (prev) nearest = Math.min(nearest, Math.hypot(x - prev[0], y - prev[1]))
        prev = [x, y]
      }
    }
    expect(nearest).toBeGreaterThanOrEqual(0.009)
  })

  it('gives every stroke in the SVG files a deliberate width, cap and join', () => {
    for (const over of [{ cellStyle: 'holes' as const, showSites: true, showDelaunay: true }, { showDelaunay: true }]) {
      const { s, points, g } = design(over)
      for (const svg of [laserSvg(g, points, s), artworkSvg(g, points, s)]) {
        const stroked = [...svg.matchAll(/<g id="([^"]+)"([^>]*)>/g)].filter(m => /stroke="(?!none)/.test(m[2]))
        expect(stroked.length).toBeGreaterThan(1)
        for (const [, id, attrs] of stroked) expect(attrs, id).toMatch(/stroke-width="[\d.]+".*stroke-linecap="round".*stroke-linejoin="round"|stroke-linecap="round" stroke-linejoin="round"/)
      }
    }
  })

  it('adds the sites and Delaunay lines the view shows, in their own colours, before the cuts', () => {
    const { s, points, g } = design({ cellStyle: 'holes', showSites: true, showDelaunay: true })
    const svg = laserSvg(g, points, s)
    const sites = /<g id="sites" ([^>]*)>(.*?)<\/g>/s.exec(svg)!
    expect(sites[1]).toBe(`fill="none" stroke="${LASER_SITES}" stroke-width="0.025" stroke-linecap="round" stroke-linejoin="round"`)
    expect(sites[2].match(/<circle /g)).toHaveLength(points.length / 2)
    const delaunay = /<g id="delaunay" ([^>]*)><path d="([^"]*)"/.exec(svg)!
    expect(delaunay[1]).toContain(`stroke="${LASER_DELAUNAY}"`)
    expect(delaunay[2].match(/M/g)).toHaveLength(g.delaunay.length)
    expect(svg.indexOf('id="sites"')).toBeLessThan(svg.indexOf('cut-inner'))
    expect(svg.indexOf('id="delaunay"')).toBeLessThan(svg.indexOf('cut-inner'))
    // Hidden in the view, left out of the file.
    const hidden = laserSvg(g, points, { ...s, showSites: false, showDelaunay: false })
    expect(hidden).not.toContain('id="sites"')
    expect(hidden).not.toContain('id="delaunay"')
  })

  it('leaves out the cells when Holes or Edges is hidden', () => {
    const { s, points, g } = design({ cellStyle: 'holes', showEdges: false, showSites: true })
    const svg = laserSvg(g, points, s)
    expect(svg).not.toContain('cut-inner')
    expect(svg).toContain('cut-outer')
    expect(svg.match(/<circle /g)).toHaveLength(points.length / 2)
    expect(cutContents(s)).toEqual(['sites', 'the sheet outline'])
    expect(cutContents({ ...s, showSites: false, sheetOutline: false })).toEqual([])
    expect(cutLayers(s, false)).toEqual(['CUT_OUTER for the outline', 'SITES (green) for sites'])
    expect(cutLayers(s, true)[0]).toBe("CUT_INNER for the shape's holes")
    // The File tab says which colours a Laser SVG has, only for what's in it.
    expect(outlineAdvice({ ...s, showEdges: true }, false)).toBe('In both files, holes are red and the outline is orange: set both colours to cut, orange last.')
    expect(outlineAdvice({ ...s, showEdges: true, cellStyle: 'lines' }, false)).toContain('cell edges are red')
    expect(outlineAdvice(s, true)).toContain("the shape's holes are red")
    expect(outlineAdvice(s, false)).toBe('In both files, the outline is orange.')
    expect(outlineAdvice({ ...s, showEdges: true, sheetOutline: false }, true)).toBe('')
    expect(cutLayers({ ...s, showEdges: true, showDelaunay: true }, true)).toEqual(['CUT_INNER for holes', 'CUT_OUTER for the outline', 'SITES (green) for sites', 'DELAUNAY (magenta) for Delaunay lines'])
    const lines = design({ cellStyle: 'lines', border: 5, showEdges: false })
    expect(laserSvg(lines.g, lines.points, lines.s)).not.toContain('cut-inner')
  })

  it('draws rounded corners as SVG arcs', () => {
    const { g } = design({ cellStyle: 'holes', cornerRadius: 1 })
    const d = outlinePath(g.holes[0].outline)
    expect(d.match(/A/g)?.length).toBe(g.holes[0].outline.points.length / 2)
    expect(d.endsWith('Z')).toBe(true)
  })

  // A fixed project for the zero-hole rule, with its points saved: Codex's retest of 1.12.1 found that "Web width
  // 20 mm" on its own A4 pattern left one hole, so the step needed a design that always gives none.
  it('turns cut files off, with the reason, when Holes leaves no hole, in a fixed project', () => {
    const { settings: s, points } = parseProject(readFileSync(new URL('../../test-fixtures/zero-holes.voronoi.json', import.meta.url), 'utf8'))
    const g = buildGeometry(points, s)
    expect([s.width, s.height, points.length / 2, s.cellStyle, s.web]).toEqual([200, 200, 300, 'holes', 20])
    expect([g.holes.length, g.metrics.dropped]).toEqual([0, 300])
    expect(cutProblem(s, g.holes.length)).toMatch(/^No holes to cut: /)
    // A thinner web brings the holes and the cut files back; hiding Holes leaves only the outline, which can be cut.
    const thin = { ...s, web: 2 }, back = buildGeometry(points, thin)
    expect(back.holes.length).toBeGreaterThan(250)
    expect(cutProblem(thin, back.holes.length)).toBe(false)
    expect(cutProblem({ ...s, showEdges: false }, 0)).toBe(false)
    expect(cutProblem({ ...s, showEdges: false, sheetOutline: false }, 0)).toMatch(/^Nothing to cut/)
  })
})

describe('DXF export', () => {
  it('writes a well-formed R12 file with layers and units', () => {
    const { s, points, g } = design({ cellStyle: 'holes' })
    const pairs = dxfPairs(cutDxf(g, points, s))
    expect(pairs[0]).toEqual([0, 'SECTION'])
    expect(pairs[pairs.length - 1]).toEqual([0, 'EOF'])
    expect(pairs.every(([code]) => Number.isInteger(code))).toBe(true)
    expect(pairs.filter(p => p[0] === 0 && p[1] === 'POLYLINE')).toHaveLength(g.holes.length + 1)
    const header = pairs.findIndex(p => p[1] === '$INSUNITS')
    expect(pairs[header + 1]).toEqual([70, '4'])
    expect(pairs.some(p => p[0] === 8 && p[1] === LAYER_OUTER)).toBe(true)
  })

  // The header's extents are the sheet's, at its real size; the drawing can stop short of them (Codex's Fusion
  // check measured 285.5 × 286.6 mm of lines on a 300 mm sheet, with no border cut), which isn't a scaling error.
  it('writes the sheet as the header extents, in mm or inches', () => {
    const value = (pairs: [number, string][], name: string) => { const i = pairs.findIndex(p => p[1] === name); return [Number(pairs[i + 1][1]), Number(pairs[i + 2][1])] }
    const mm = design({ width: 300, height: 180, showSites: false, sheetOutline: false })
    const a = dxfPairs(cutDxf(mm.g, mm.points, mm.s))
    expect([value(a, '$EXTMIN'), value(a, '$EXTMAX')]).toEqual([[0, 0], [300, 180]])
    const inch = design({ units: 'in', width: 254, height: 127 })
    const b = dxfPairs(cutDxf(inch.g, inch.points, inch.s))
    expect([value(b, '$EXTMIN'), value(b, '$EXTMAX')]).toEqual([[0, 0], [10, 5]])
    // Every line lies inside the extents.
    const xs = a.filter(p => p[0] === 10 || p[0] === 11).map(p => Number(p[1])), ys = a.filter(p => p[0] === 20 || p[0] === 21).map(p => Number(p[1]))
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(0); expect(Math.max(...xs)).toBeLessThanOrEqual(300)
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(0); expect(Math.max(...ys)).toBeLessThanOrEqual(180)
  })

  it('writes inches, lines and a true circle for round sheets', () => {
    const { s, points, g } = design({ units: 'in', width: 254, height: 254, shape: 'ellipse', showSites: false })
    const pairs = dxfPairs(cutDxf(g, points, s))
    expect(pairs[pairs.findIndex(p => p[1] === '$INSUNITS') + 1]).toEqual([70, '1'])
    expect(pairs.filter(p => p[0] === 0 && p[1] === 'LINE')).toHaveLength(g.edges.internal.length)
    expect(pairs.filter(p => p[0] === 0 && p[1] === 'CIRCLE')).toHaveLength(2)
    const radius = pairs.find(p => p[0] === 40)
    expect(Number(radius?.[1])).toBeCloseTo(5 - 5 / 25.4, 4)
  })

  it('puts shown sites and Delaunay lines on their own layers', () => {
    const { s, points, g } = design({ cellStyle: 'holes', showSites: true, showDelaunay: true })
    const pairs = dxfPairs(cutDxf(g, points, s))
    const layerTable = pairs.findIndex(p => p[1] === 'LAYER')
    expect(pairs[layerTable + 1]).toEqual([70, '4'])
    const on = (kind: string, layer: string) => pairs.filter((p, i) => p[0] === 0 && p[1] === kind && pairs[i + 1][1] === layer).length
    expect(on('CIRCLE', LAYER_SITES)).toBe(points.length / 2)
    expect(on('LINE', LAYER_DELAUNAY)).toBe(g.delaunay.length)
    const hidden = dxfPairs(cutDxf(g, points, { ...s, showSites: false, showDelaunay: false }))
    expect(hidden.some(p => p[1] === LAYER_SITES || p[1] === LAYER_DELAUNAY)).toBe(false)
    expect(hidden[hidden.findIndex(p => p[1] === 'LAYER') + 1]).toEqual([70, '2'])
  })

  it('flips y and keeps each arc centred on its corner', () => {
    const { s, points, g } = design({ cellStyle: 'holes', cornerRadius: 1.5 })
    const hole = g.holes[0]
    const pairs = dxfPairs(cutDxf(g, points, s))
    // Read the first hole's vertices and bulges back.
    const start = pairs.findIndex(p => p[1] === 'POLYLINE')
    const vertices: [number, number][] = [], bulges: number[] = []
    for (let i = start + 1; pairs[i][1] !== 'SEQEND'; i++) {
      if (pairs[i][1] !== 'VERTEX') continue
      const get = (code: number) => { for (let j = i + 1; j < pairs.length && pairs[j][0] !== 0; j++) if (pairs[j][0] === code) return Number(pairs[j][1]); return 0 }
      vertices.push([get(10), get(20)]); bulges.push(get(42))
    }
    const outline: Outline = { points: vertices, bulges }
    expect(outline.points).toHaveLength(hole.outline.points.length)
    const i = hole.outline.bulges.findIndex(b => b !== 0)
    const original = arcFromBulge(hole.outline.points[i], hole.outline.points[i + 1], hole.outline.bulges[i])
    const flipped = arcFromBulge(outline.points[i], outline.points[i + 1], outline.bulges[i])
    expect(flipped.cx).toBeCloseTo(original.cx, 3)
    expect(flipped.cy).toBeCloseTo(s.height - original.cy, 3)
    expect(flipped.r).toBeCloseTo(1.5, 3)
    expect(pairs.some(p => p[0] === 8 && p[1] === LAYER_INNER)).toBe(true)
  })
})
