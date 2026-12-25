// The number of cells for a shape that was just imported. 300 cells suit a 200 mm sheet, but on a 30 mm wing every one
// of them is under 1 mm wide, too small to cut. Before 1.15.0 such an import kept its 300.
import { patternRegion } from '../voronoi/pattern'
import { regionArea } from '../voronoi/region'
import type { Settings } from './settings'

// The average cell's size (the square root of its area) over the size a cell needs. Measured on eight shapes, in both
// styles, with Random, Even and Hex placement: at 1, a third to three quarters of the cells are too small to cut (fewer
// on a hex grid); at 1.6, about 1 in 100, and at most 1 in 10.
export const TOO_SMALL = 1
export const GOOD_SIZE = 1.6
// From 3, the fewest that can be relaxed.
const ROUND = [3, 4, 5, 6, 8, ...[10, 100, 1000].flatMap(ten => [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8].map(n => Math.round(n * ten))), 10_000]

type CountSettings = Pick<Settings, 'cellStyle' | 'smallestWeb' | 'smallestFeature' | 'kerf' | 'web' | 'minHole' | 'stretch'>

// How wide a cell must be to be cut, mm. In Lines style each cell is a loose piece, checked against the smallest web; in
// Holes style it has to hold the web and a hole. A stretched cell is narrower than its area suggests.
export function sizeNeeded(s: CountSettings): number {
  const width = s.cellStyle === 'holes' ? s.web + Math.max(s.minHole, s.smallestFeature) : Math.max(s.smallestWeb, s.kerf)
  return width * Math.sqrt(Math.max(1, s.stretch))
}

// The same count when its cells are big enough to cut, otherwise the highest round number whose cells are.
export function cellsFor(s: Settings): number {
  if (!s.autoSpacing && s.placement !== 'random') return s.count // the spacing sets the count
  const need = sizeNeeded(s)
  const fit = need > 0 ? regionArea(patternRegion(s)) / need ** 2 : Infinity // cells of just the size needed
  if (fit / s.count >= TOO_SMALL ** 2) return s.count
  // Where not even 3 cells are big enough, no count helps, so it stays.
  return ROUND.filter(n => n < s.count && fit / n >= GOOD_SIZE ** 2).pop() ?? s.count
}
