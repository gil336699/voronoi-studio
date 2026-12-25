// A press on the sheet becomes a drag only once the pointer has moved a few pixels from where it went down: 4 with a
// mouse or pen, 8 with a finger, about what operating systems use. A click, or the small wobble of a hand or a mouse
// while clicking, then moves nothing. Before 1.13.2 a click on a point that moved it by nothing at all still marked
// the design as edited and unsaved, as if it had been dragged.
export const DRAG_SLOP = { mouse: 4, touch: 8 }

// The first finger of a pinch always lands alone, so with Add or Erase it has already placed or removed a cell when the
// second one lands. A second finger this soon after (ms) means a pinch, and the first one's edit is taken back; later, it
// was an edit of its own and stays. (Before 1.13.5 pinching with Add or Erase changed the design.)
export const PINCH_MS = 400
export const isPinch = (sinceFirstFinger: number) => sinceFirstFinger <= PINCH_MS

// Whether a press that has moved by dx, dy screen pixels is a drag yet.
export function isDrag(dx: number, dy: number, pointerType: string): boolean {
  return Math.hypot(dx, dy) >= (pointerType === 'touch' ? DRAG_SLOP.touch : DRAG_SLOP.mouse)
}
