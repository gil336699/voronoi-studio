// The border and cell count for a shape that was just imported: the user's own, unless the shape is too small for them.
import type { CustomShape } from '../voronoi/shape'
import { borderFor } from './border'
import { cellsFor } from './cellCount'
import type { Settings } from './settings'

// What was chosen for the last imported shape. from: the user's own number. to: the one that suits the shape, the same
// when theirs does. more: they asked for more cells than suit a shape, so the shapes after it keep their number too.
export type Fitted = { shape: CustomShape; border: { from: number; to: number }; cells: { from: number; to: number }; more: boolean }

// A number lowered for a shape and not changed since isn't the user's choice, so what comes after it starts from their own.
const unlowered = (value: number, lowered?: { from: number; to: number }) => (lowered && value === lowered.to ? lowered.from : value)

// The user's own border and count, for a sheet size picked from the presets once the lowered ones no longer fit the sheet.
// (In 1.15.0, a 200 mm tile picked after a 30 mm wing kept the wing's 1.5 mm border and 40 cells, with nothing to say
// so.) Turned into a rectangle, the wing's sheet is still as small, so the lowered ones stay until its size changes.
export function ownNumbers(fitted: Fitted | null, s: Settings): Pick<Settings, 'border' | 'count'> {
  const { border, count } = s
  const onIt = fitted && s.customShape === fitted.shape && (s.shape === 'custom' || (s.width === fitted.shape.width && s.height === fitted.shape.height))
  return onIt ? { border: unlowered(border, fitted.border), count: unlowered(count, fitted.cells) } : { border, count }
}

export function fitShape(shape: CustomShape, now: Settings, before: Fitted | null, veins: Partial<Settings> = {}): { patch: Partial<Settings>; fitted: Fitted } {
  const last = before && now.customShape === before.shape ? before : null
  // In 1.14.0 a large shape imported after a small one kept the small one's border.
  const border = unlowered(now.border, last?.border), cells = unlowered(now.count, last?.cells)
  const more = last ? (last.cells.to < last.cells.from ? now.count > last.cells.to : last.more) : false
  const fits = borderFor(shape, border, now.units, now.dpi)
  const patch: Partial<Settings> = { shape: 'custom', customShape: shape, width: shape.width, height: shape.height, border: fits, count: cells, ...veins }
  const suits = cellsFor({ ...now, ...patch })
  return {
    patch: { ...patch, count: more ? cells : suits },
    fitted: { shape, border: { from: border, to: fits }, cells: { from: cells, to: suits }, more },
  }
}

// What's still in use of it, for the notes on the Sheet and Pattern tabs. A note goes once its number or the shape changes.
export function fittedNow(fitted: Fitted | null, s: Settings): { border: Fitted['border'] | null; cells: Fitted['cells'] | null } {
  if (!fitted || s.shape !== 'custom' || s.customShape !== fitted.shape) return { border: null, cells: null }
  const { border, cells } = fitted
  const counts = s.autoSpacing || s.placement === 'random' // otherwise the spacing sets the count
  return {
    border: border.to < border.from && s.border === border.to ? border : null,
    cells: cells.to < cells.from && counts && (s.count === cells.to || (s.count === cells.from && cellsFor(s) < s.count)) ? cells : null,
  }
}
