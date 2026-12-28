// What a cutter should follow, shared by the laser SVG and the DXF. Like the other exports, cut files hold
// what the view shows: cell cuts while Edges or Holes is on, and sites and Delaunay lines while those are on.
// Each line appears once. Marks come first, then holes, then the outer outline, so parts don't drop out of
// the sheet before their holes are cut. A custom sheet's own holes count as inner cuts; they follow
// "Include the sheet outline", like the outside edge.
import { segmentLength, type Polygon, type Segment, type Vec } from '../voronoi/geometry'
import type { Outline } from '../voronoi/holes'
import type { Geometry } from '../voronoi/pattern'
import { regionPerimeter, regionRings, splitHoles, type Region } from '../voronoi/region'
import { boxOf, shapeIndex } from '../voronoi/shape'
import type { Settings } from './settings'
import { siteRadius } from './style'

export type CutSettings = Pick<Settings, 'cellStyle' | 'border' | 'sheetOutline' | 'showEdges' | 'showSites' | 'showDelaunay'>
export type CutPaths = {
  lines: Segment[]; outlines: Outline[]; inner: Region[]; outer: Region[]
  open: Polygon[] // veins' sides that run out to the sheet edge: lines with two ends, cut with the inner cuts
  // Marks, each on its own layer and colour, so laser software can score, engrave or skip them.
  delaunay: Segment[]
  sites: { points: Float64Array; r: number } | null
}

// Edges between points that lie almost on one circle, or clipped right at an imported outline, can be a few
// microns long or less. As cuts they'd only make a laser fire a dot, so cut files leave out anything under 5 µm.
export const MIN_CUT = 0.005
const cuttable = (segments: Segment[]) => segments.filter(([x0, y0, x1, y1]) => Math.hypot(x1 - x0, y1 - y0) >= MIN_CUT)

// Hole outlines lose pieces under 10 µm, a tenth of a laser's kerf. Holes clipped along a curved vein can have
// points 1–10 µm apart, some identical once written to 1 µm; a cutter would stall or fire a dot there. A dropped
// point's next piece starts at the point kept before it, so the outline stays closed and arcs stay arcs.
export const MIN_PIECE = 0.01
export function tidyOutline({ points, bulges }: Outline, min = MIN_PIECE): Outline | null {
  const P: Vec[] = [], B: number[] = []
  for (let i = 0; i < points.length; i++) {
    const p = points[i], last = P[P.length - 1]
    if (last && Math.hypot(p[0] - last[0], p[1] - last[1]) < min) { B[B.length - 1] = bulges[i]; continue }
    P.push(p); B.push(bulges[i])
  }
  // The closing piece, back to the first point.
  while (P.length > 3 && Math.hypot(P[P.length - 1][0] - P[0][0], P[P.length - 1][1] - P[0][1]) < min) { P.pop(); B.pop() }
  return P.length >= 3 ? { points: P, bulges: B } : null
}
const tidy = (outlines: Outline[]) => outlines.map(o => tidyOutline(o)).filter((o): o is Outline => o !== null)

// The outlines a cut file holds besides the cells' own lines or holes.
function cutOutlines(g: Geometry, s: CutSettings): Pick<CutPaths, 'inner' | 'outer' | 'open'> {
  const sheet = splitHoles(g.sheet)
  const outer = s.sheetOutline ? [sheet.outer] : []
  const sheetHoles = s.sheetOutline && sheet.holes ? [sheet.holes] : []
  if (!s.showEdges || s.cellStyle === 'holes') return { inner: sheetHoles, outer, open: [] }
  // The pattern's outline is its own cut when a border separates it from the sheet edge.
  if (s.border > 1e-9 || !s.sheetOutline) return { inner: [g.region, ...sheetHoles], outer, open: [] }
  // Without one the sheet's outline is that cut, which leaves the veins' sides.
  const { closed, open } = veinSides(g)
  const [x0, y0, x1, y1] = boxOf(closed)
  return { inner: [...(closed.length ? [{ shape: 'custom' as const, x0, y0, x1, y1, rings: closed }] : []), ...sheetHoles], outer, open }
}

// The veins' outline without the parts along the sheet edge, which the sheet's outline already cuts: a vein that reaches
// the edge ends there, and before 1.15.1 its end was cut twice. Kept for each set of veins, as relaxing asks again.
const sides = new WeakMap<Polygon[], { closed: Polygon[]; open: Polygon[] }>()
function veinSides(g: Geometry): { closed: Polygon[]; open: Polygon[] } {
  let out = sides.get(g.veins)
  if (out) return out
  out = { closed: [], open: [] }
  const edge = shapeIndex(regionRings(g.sheet))
  for (const ring of g.veins) {
    const n = ring.length, next = (i: number) => ring[(i + 1) % n]
    const shared = ring.map((p, i) => edge.follows([...p, ...next(i)], EDGE_NEAR))
    if (!shared.includes(true)) { out.closed.push(ring); continue }
    // Go round from the end of a shared piece, so no side starts half way along.
    const start = shared.findIndex((on, i) => on && !shared[(i + 1) % n]) + 1
    let line: Polygon = []
    for (let k = 0; k < n; k++) {
      const i = (start + k) % n
      if (shared[i]) { if (line.length) out.open.push(line); line = []; continue }
      if (!line.length) line.push(ring[i])
      line.push(next(i))
    }
    if (line.length) out.open.push(line)
  }
  sides.set(g.veins, out)
  return out
}
const EDGE_NEAR = 0.002 // mm: clipping rounds the veins' ends to 0.1 µm of the edge

export function cutPaths(g: Geometry, points: Float64Array, s: CutSettings): CutPaths {
  const holes = s.showEdges && s.cellStyle === 'holes', lines = s.showEdges && !holes
  return {
    ...cutOutlines(g, s),
    lines: lines ? cuttable(g.edges.internal) : [],
    outlines: holes ? tidy(g.holes.map(h => h.outline)) : [],
    delaunay: s.showDelaunay ? cuttable(g.delaunay) : [],
    sites: s.showSites && points.length ? { points, r: siteRadius(g.region, points.length / 2) } : null,
  }
}

// How far a cutter travels while cutting a cut file, in mm. Marks aren't counted. It adds up the same outlines the file
// gets (before 1.15.1 it had its own rules, and was as much as a third short with veins and no border).
export function cutLength(g: Geometry, s: CutSettings): number {
  const { inner, outer, open } = cutOutlines(g, s)
  let sum = [...inner, ...outer].reduce((n, r) => n + regionPerimeter(r), 0)
  for (const line of open) for (let i = 1; i < line.length; i++) sum += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1])
  if (!s.showEdges) return sum
  if (s.cellStyle === 'holes') for (const h of g.holes) sum += h.length
  else for (const e of g.edges.internal) sum += segmentLength(e)
  return sum
}

// The parts a cut file will hold, in plain words, for the File tab. Empty when there's nothing to cut.
export function cutContents(s: CutSettings): string[] {
  const parts: string[] = []
  if (s.showEdges) parts.push(s.cellStyle === 'holes' ? 'holes' : 'cell edges')
  if (s.showSites) parts.push('sites')
  if (s.showDelaunay) parts.push('Delaunay lines')
  if (s.sheetOutline) parts.push('the sheet outline')
  return parts
}

// Why the File tab can't make a cut file yet, or false. holes: how many holes there are in Holes style, else null.
export function cutProblem(s: CutSettings, holes: number | null): string | false {
  if (!cutContents(s).length) return `Nothing to cut. Turn on Sites, ${s.cellStyle === 'holes' ? 'Holes' : 'Edges'} or Delaunay above the sheet, or include the sheet outline.`
  // Holes on but none left: the cut file would hold no holes, only what's around them.
  if (holes === 0 && s.showEdges) return 'No holes to cut: every cell is narrower than the smallest hole once the web is taken out. Lower the web width or the smallest hole on the Style tab.'
  return false
}

// What the inner cuts are, in plain words. `sheetHoles`: the sheet is an imported shape with holes.
function innerCuts(s: CutSettings, sheetHoles: boolean): string {
  return s.showEdges ? (s.cellStyle === 'holes' ? 'holes' : 'cell edges') : s.sheetOutline && sheetHoles ? "the shape's holes" : ''
}

// How to cut the sheet outline last, for the File tab: both cut files have the same colours. Empty when it isn't in them.
export function outlineAdvice(s: CutSettings, sheetHoles: boolean): string {
  if (!s.sheetOutline) return ''
  const inner = innerCuts(s, sheetHoles)
  return inner ? `In both files, ${inner} are red and the outline is orange: set both colours to cut, orange last.` : 'In both files, the outline is orange.'
}

// Which layer holds what, for the File tab.
export function cutLayers(s: CutSettings, sheetHoles: boolean): string[] {
  const inner = innerCuts(s, sheetHoles)
  return [
    inner && `CUT_INNER for ${inner}`,
    s.sheetOutline && 'CUT_OUTER for the outline',
    s.showSites && 'SITES (green) for sites',
    s.showDelaunay && 'DELAUNAY (magenta) for Delaunay lines',
  ].filter((part): part is string => Boolean(part))
}

// "a", "a and b", "a, b and c".
export function listWords(words: string[]): string {
  return words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`
}

// Numbers for files: millimetres to a thousandth, without trailing zeros.
export function num(value: number, digits = 3): string {
  const text = value.toFixed(digits)
  const trimmed = text.includes('.') ? text.replace(/\.?0+$/, '') : text
  return trimmed === '-0' ? '0' : trimmed
}
