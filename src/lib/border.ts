// The border for a shape that was just imported. A border made for a 200 mm sheet leaves nothing, or a sliver, of a small
// or thin outline: 5 mm leaves 1 % of a 44 × 18 mm wing. Before 1.14.0 such an import showed an empty sheet.
import { roomLeft, shapeRings, type CustomShape } from '../voronoi/shape'
import { mmPerUnit, type Units } from './units'

// The border is too wide when less than a third of the shape's area is left for cells. On a long strip that's a border
// wider than a third of its width, which is where the Border slider stops. A lowered border leaves at least half.
export const LEAST_ROOM = 1 / 3
export const GOOD_ROOM = 1 / 2
const THINNEST = 0.05 // mm: a frame thinner than this is no frame, so the border goes to 0
const ROUND = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8]

// How much of the shape's area a border leaves, 0–1.
export const roomInside = (shape: CustomShape, border: number) => roomLeft(shapeRings(shape, shape.width, shape.height), border)

// The same border when it leaves enough room, otherwise the widest round number, in the units shown, that does.
export function borderFor(shape: CustomShape, border: number, units: Units, dpi: number): number {
  if (roomInside(shape, border) >= LEAST_ROOM) return border
  const borders: number[] = []
  for (let power = -3; power <= 4; power++) for (const n of ROUND) {
    const mm = Number((n * 10 ** power).toPrecision(2)) * mmPerUnit(units, dpi)
    if (mm >= THINNEST && mm < border) borders.push(mm)
  }
  // A wider border always leaves less, so halve the list until the widest that fits is found.
  let fits = -1, tooWide = borders.length
  while (tooWide - fits > 1) {
    const mid = (fits + tooWide) >> 1
    if (roomInside(shape, borders[mid]) >= GOOD_ROOM) fits = mid
    else tooWide = mid
  }
  return fits < 0 ? 0 : borders[fits]
}
