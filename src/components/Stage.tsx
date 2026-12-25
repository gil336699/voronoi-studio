import { type RefObject, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { isDrag, isPinch } from '../lib/drag'
import type { Marks } from '../lib/preflight'
import { drawDesign, type Hover } from '../lib/render'
import { densitySettings, stretchOf, type Settings } from '../lib/settings'
import { boxCorners, pictureBox, resizePicture, type PictureSettings } from '../voronoi/picture'
import { nearestPoint } from '../voronoi/diagram'
import type { Geometry } from '../voronoi/pattern'
import { clampToRegion, contains } from '../voronoi/region'

export type Tool = 'move' | 'add' | 'erase' | 'pan' | 'picture'
export type PicturePatch = Partial<Pick<Settings, 'pictureScale' | 'pictureX' | 'pictureY'>>
export type StageControls = { fit: () => void; zoomBy: (factor: number) => void }
export type EditKind = 'move' | 'add' | 'erase'

type View = { zoom: number; panX: number; panY: number }
// Where a press went down on screen, and whether it has become a drag yet (see drag.ts): until then it moves nothing.
type Press = { downX: number; downY: number; dragging: boolean }
type Drag =
  | { kind: 'pan'; startX: number; startY: number; panX: number; panY: number }
  // A point being moved (or placed, just after Add, which counts as dragging from the start).
  | ({ kind: 'point'; index: number; dx: number; dy: number } & Press)
  | { kind: 'erase'; last: number }
  | { kind: 'pinch'; distance: number; midX: number; midY: number; view: View; worldX: number; worldY: number }
  // The Move picture tool: dragging the picture, or one of its corners, from the settings it started with.
  | ({ kind: 'picture-move'; startX: number; startY: number; from: PictureSettings; gesture: number } & Press)
  | ({ kind: 'picture-size'; corner: number; from: PictureSettings; gesture: number } & Press)

const ZOOM_MIN = 0.25, ZOOM_MAX = 40
const FIT_PADDING = 20

// The sheet preview. It fills the window behind the panels and fits the sheet into the free area between
// them (the frame). Pointer input edits points: drag to move, Alt-click to add, Shift-click to erase,
// Space or the Pan tool to pan, wheel or pinch to zoom.
export function Stage({ geometry, points, settings, tool, marks, frameRef, controlRef, onBeginEdit, onCancelEdit, onPoints, onRelease, onZoom, onNotice, onPicture }: {
  geometry: Geometry
  points: Float64Array
  settings: Settings
  tool: Tool
  marks: Marks | null // where a Ready to cut? check found problems, while its row is pointed at or pinned
  frameRef: RefObject<HTMLDivElement | null>
  controlRef: RefObject<StageControls | null>
  onBeginEdit: (kind: EditKind) => void
  onCancelEdit: () => void // take back the edit just begun: it was the first finger of a pinch
  // held: the index of the point under the pointer while dragging, so Auto-relax leaves it there.
  onPoints: (points: Float64Array, held?: number) => void
  onRelease: () => void
  onZoom: (zoom: number) => void
  onNotice: (text: string) => void
  // A step of a picture drag. Steps of one drag share a gesture number, so the drag is one Undo step.
  onPicture: (patch: PicturePatch, gesture: number) => void
}) {
  const box = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [size, setSize] = useState({ width: 0, height: 0, frame: { x: 0, y: 0, width: 0, height: 0 } })
  const [view, setView] = useState<View>({ zoom: 1, panX: 0, panY: 0 })
  const [hover, setHover] = useState<Hover>(null)
  const [cursor, setCursor] = useState('default')
  const drag = useRef<Drag | null>(null)
  const gestures = useRef(0)
  const pointers = useRef(new Map<number, { x: number; y: number }>())
  const space = useRef(false)
  // When the edit under way began (event time, ms), or −1 with none.
  const editing = useRef(-1)
  // Latest points for handlers that run between renders.
  const live = useRef(points)
  useEffect(() => { live.current = points }, [points])

  // Track the window and the free frame between panels.
  useLayoutEffect(() => {
    const measure = () => {
      const outer = box.current?.getBoundingClientRect()
      const inner = frameRef.current?.getBoundingClientRect()
      if (!outer) return
      const frame = inner && inner.width > 40 && inner.height > 40
        ? { x: inner.left - outer.left, y: inner.top - outer.top, width: inner.width, height: inner.height }
        : { x: 0, y: 0, width: outer.width, height: outer.height }
      setSize({ width: outer.width, height: outer.height, frame })
    }
    measure()
    const observer = new ResizeObserver(measure)
    if (box.current) observer.observe(box.current)
    if (frameRef.current) observer.observe(frameRef.current)
    window.addEventListener('resize', measure)
    return () => { observer.disconnect(); window.removeEventListener('resize', measure) }
  }, [frameRef])

  const fitScale = Math.max(1e-6, Math.min((size.frame.width - FIT_PADDING * 2) / settings.width, (size.frame.height - FIT_PADDING * 2) / settings.height))
  const centerX = size.frame.x + size.frame.width / 2, centerY = size.frame.y + size.frame.height / 2
  // Where the sheet's top-left corner lands for a scale and pan.
  const originX = useCallback((s: number, pan: number) => centerX - (settings.width / 2) * s + pan, [centerX, settings.width])
  const originY = useCallback((s: number, pan: number) => centerY - (settings.height / 2) * s + pan, [centerY, settings.height])
  const scale = fitScale * view.zoom
  const ox = originX(scale, view.panX), oy = originY(scale, view.panY)

  useEffect(() => onZoom(view.zoom), [view.zoom, onZoom])

  // The picture's outline, shown with handles while the Move picture tool is on.
  const pictureSettings = useMemo(() => densitySettings(settings).picture, [settings])
  const frame = useMemo(() => (tool === 'picture' && pictureSettings ? pictureBox(pictureSettings) : null), [tool, pictureSettings])

  // Draw whenever anything visible changes.
  useLayoutEffect(() => {
    const el = canvas.current
    if (!el || !size.width) return
    const dpr = window.devicePixelRatio || 1
    const w = Math.round(size.width * dpr), h = Math.round(size.height * dpr)
    if (el.width !== w || el.height !== h) { el.width = w; el.height = h }
    const ctx = el.getContext('2d')
    if (!ctx) return
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.clearRect(0, 0, w, h)
    drawDesign(ctx, geometry, points, settings, { scale, ox, oy, dpr, preview: true, hover, frame, marks })
    // Read-only view state for QA scripts in development builds.
    if (import.meta.env.DEV) (window as unknown as { __stage: unknown }).__stage = { scale, ox, oy, points, rect: box.current?.getBoundingClientRect() }
  }, [geometry, points, settings, scale, ox, oy, size, hover, frame, marks])

  const toWorld = useCallback((clientX: number, clientY: number) => {
    const r = box.current!.getBoundingClientRect()
    return [(clientX - r.left - ox) / scale, (clientY - r.top - oy) / scale] as const
  }, [ox, oy, scale])

  // Zoom by a factor, keeping the world point under the cursor (or the frame centre) in place.
  const zoomAround = useCallback((factor: number, clientX?: number, clientY?: number) => {
    const r = box.current?.getBoundingClientRect()
    if (!r) return
    const cx = clientX === undefined ? centerX : clientX - r.left
    const cy = clientY === undefined ? centerY : clientY - r.top
    setView(v => {
      const zoom = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, v.zoom * factor))
      const s0 = fitScale * v.zoom, s1 = fitScale * zoom
      const wx = (cx - originX(s0, v.panX)) / s0, wy = (cy - originY(s0, v.panY)) / s0
      return { zoom, panX: cx - wx * s1 - originX(s1, 0), panY: cy - wy * s1 - originY(s1, 0) }
    })
  }, [fitScale, centerX, centerY, originX, originY])

  useEffect(() => {
    controlRef.current = { fit: () => setView({ zoom: 1, panX: 0, panY: 0 }), zoomBy: factor => zoomAround(factor) }
  }, [controlRef, zoomAround])

  // Wheel zoom needs a non-passive listener to stop the page from scrolling.
  useEffect(() => {
    const el = canvas.current
    if (!el) return
    const onWheel = (event: WheelEvent) => {
      event.preventDefault()
      const delta = event.deltaMode === 1 ? event.deltaY * 16 : event.deltaY
      zoomAround(Math.exp(-delta * (event.ctrlKey ? 0.01 : 0.0015)), event.clientX, event.clientY)
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [zoomAround])

  // Hold Space to pan, as in most design tools. Ignored while typing, in a dialog, and on a button reached with the
  // keyboard, which Space presses. A button that was clicked keeps the focus in Chrome and Edge, and there Space pans too:
  // before 1.13.5 it pressed the button again, and dragging then edited with the tool just picked (Erase erased).
  useEffect(() => {
    let clicked = false // whether the focus was last moved by the pointer, not the keyboard
    const taken = (target: EventTarget | null) => target instanceof Element
      && Boolean(target.closest('input, select, textarea, [aria-modal]') || (!clicked && target.closest('button, summary')))
    const stop = () => { if (!space.current) return; space.current = false; setCursor('default') }
    const down = (event: KeyboardEvent) => {
      if (event.key === 'Tab' || event.key.startsWith('Arrow')) clicked = false
      if (event.code === 'Space' && (space.current || !taken(event.target))) { space.current = true; setCursor('grab'); event.preventDefault() }
    }
    // Firefox presses a focused button when Space is let go, so that's stopped too.
    const up = (event: KeyboardEvent) => { if (event.code === 'Space' && space.current) { event.preventDefault(); stop() } }
    const press = () => { clicked = true }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('pointerdown', press, true)
    // Switching to another app while holding Space: its release never arrives here.
    window.addEventListener('blur', stop)
    return () => {
      window.removeEventListener('keydown', down); window.removeEventListener('keyup', up)
      window.removeEventListener('pointerdown', press, true); window.removeEventListener('blur', stop)
    }
  }, [])

  const hitRadius = (event: React.PointerEvent) => (event.pointerType === 'touch' ? 24 : 12) / scale
  // With the Move picture tool: a corner handle within reach of x, y, or −1.
  const cornerAt = (x: number, y: number, reach: number) => (frame ? boxCorners(frame).findIndex(([cx, cy]) => Math.hypot(cx - x, cy - y) <= reach) : -1)
  const insideFrame = (x: number, y: number) => Boolean(frame && x >= frame.x0 && x <= frame.x1 && y >= frame.y0 && y <= frame.y1)
  const inRegion = (x: number, y: number) => contains(geometry.region, x, y)
  // The cell under the pointer is the nearest point measured with the stretch's ellipse; the dot under the
  // pointer is the nearest point on screen.
  const stretch = stretchOf(settings)

  const eraseAt = (x: number, y: number, last: number): number => {
    const current = live.current
    if (!inRegion(x, y) || current.length <= 2) return last
    const { index } = nearestPoint(current, x, y, stretch, geometry.region)
    if (index < 0 || index === last) return last
    const next = new Float64Array(current.length - 2)
    next.set(current.subarray(0, index * 2)); next.set(current.subarray(index * 2 + 2), index * 2)
    live.current = next
    onPoints(next)
    return -1
  }

  const onPointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
    try { event.currentTarget.setPointerCapture(event.pointerId) } catch { /* the pointer already ended */ }
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
    setHover(null)
    if (pointers.current.size === 2) {
      // Two fingers: pinch to zoom and drag to pan. What the first finger just did is taken back.
      const [a, b] = [...pointers.current.values()]
      const [wx, wy] = toWorld((a.x + b.x) / 2, (a.y + b.y) / 2)
      if (editing.current >= 0 && isPinch(event.timeStamp - editing.current)) onCancelEdit()
      else if (drag.current?.kind === 'point') onRelease()
      editing.current = -1
      drag.current = { kind: 'pinch', distance: Math.hypot(a.x - b.x, a.y - b.y), midX: (a.x + b.x) / 2, midY: (a.y + b.y) / 2, view, worldX: wx, worldY: wy }
      return
    }
    if (pointers.current.size > 2) return
    const [x, y] = toWorld(event.clientX, event.clientY)
    const panning = tool === 'pan' || space.current || event.button === 1
    if (panning) { drag.current = { kind: 'pan', startX: event.clientX, startY: event.clientY, panX: view.panX, panY: view.panY }; setCursor('grabbing'); return }
    if (event.button !== 0) return
    const press: Press = { downX: event.clientX, downY: event.clientY, dragging: false }
    if (tool === 'picture') {
      const from = pictureSettings
      const corner = cornerAt(x, y, hitRadius(event))
      if (from && corner >= 0) { drag.current = { kind: 'picture-size', corner, from, gesture: ++gestures.current, ...press }; return }
      if (from && insideFrame(x, y)) { drag.current = { kind: 'picture-move', startX: x, startY: y, from, gesture: ++gestures.current, ...press }; setCursor('grabbing'); return }
      // Outside the picture, dragging pans the view, as with the Move tool.
      drag.current = { kind: 'pan', startX: event.clientX, startY: event.clientY, panX: view.panX, panY: view.panY }
      setCursor('grabbing')
      return
    }
    const adding = tool === 'add' || (tool === 'move' && event.altKey)
    const erasing = tool === 'erase' || (tool === 'move' && event.shiftKey)
    if (adding) {
      if (!inRegion(x, y)) { onNotice('Points go inside the pattern area, within the border.'); return }
      if (live.current.length / 2 >= 20_000) { onNotice('This design has the most points the app allows (20,000).'); return }
      onBeginEdit('add'); editing.current = event.timeStamp
      const [px, py] = clampToRegion(geometry.region, x, y)
      const next = new Float64Array(live.current.length + 2)
      next.set(live.current); next[next.length - 2] = px; next[next.length - 1] = py
      live.current = next
      onPoints(next, next.length / 2 - 1)
      drag.current = { kind: 'point', index: next.length / 2 - 1, dx: 0, dy: 0, ...press, dragging: true }
      setCursor('grabbing')
      return
    }
    if (erasing) {
      if (!inRegion(x, y)) return
      onBeginEdit('erase'); editing.current = event.timeStamp
      drag.current = { kind: 'erase', last: eraseAt(x, y, -2) }
      return
    }
    const near = nearestPoint(live.current, x, y)
    if (near.index >= 0 && near.distance <= hitRadius(event)) {
      // Keep the grab offset so the point doesn't jump under the finger. The edit begins once the press is a drag.
      drag.current = { kind: 'point', index: near.index, dx: live.current[near.index * 2] - x, dy: live.current[near.index * 2 + 1] - y, ...press }
      setCursor('grabbing')
      return
    }
    // Dragging empty space pans the view.
    drag.current = { kind: 'pan', startX: event.clientX, startY: event.clientY, panX: view.panX, panY: view.panY }
    setCursor('grabbing')
  }

  const onPointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (pointers.current.has(event.pointerId)) pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
    const d = drag.current
    if (d?.kind === 'pinch') {
      const [a, b] = [...pointers.current.values()]
      if (!a || !b) return
      const zoom = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, d.view.zoom * (Math.hypot(a.x - b.x, a.y - b.y) / Math.max(1, d.distance))))
      const r = box.current!.getBoundingClientRect()
      const mx = (a.x + b.x) / 2 - r.left, my = (a.y + b.y) / 2 - r.top
      const s1 = fitScale * zoom
      setView({ zoom, panX: mx - d.worldX * s1 - originX(s1, 0), panY: my - d.worldY * s1 - originY(s1, 0) })
      return
    }
    if (d?.kind === 'pan') { setView(v => ({ ...v, panX: d.panX + event.clientX - d.startX, panY: d.panY + event.clientY - d.startY })); return }
    // A press moves nothing until it has moved far enough to be a drag (see drag.ts).
    if ((d?.kind === 'point' || d?.kind === 'picture-move' || d?.kind === 'picture-size') && !d.dragging) {
      if (!isDrag(event.clientX - d.downX, event.clientY - d.downY, event.pointerType)) return
      d.dragging = true
      if (d.kind === 'point') { onBeginEdit('move'); editing.current = event.timeStamp }
    }
    const [x, y] = toWorld(event.clientX, event.clientY)
    if (d?.kind === 'point') {
      const [px, py] = clampToRegion(geometry.region, x + d.dx, y + d.dy)
      const next = live.current.slice()
      next[d.index * 2] = px; next[d.index * 2 + 1] = py
      live.current = next
      onPoints(next, d.index)
      return
    }
    if (d?.kind === 'erase') { d.last = eraseAt(x, y, d.last); return }
    if (d?.kind === 'picture-move') {
      const round = (v: number) => Math.round(v * 100) / 100
      onPicture({ pictureX: round((d.from.offsetX ?? 0) + x - d.startX), pictureY: round((d.from.offsetY ?? 0) + y - d.startY) }, d.gesture)
      return
    }
    if (d?.kind === 'picture-size') {
      const r = resizePicture(d.from, d.corner, x, y)
      onPicture({ pictureScale: r.scale, pictureX: r.offsetX, pictureY: r.offsetY }, d.gesture)
      return
    }
    if (event.pointerType === 'touch') return
    // Hover feedback: the point that would move, or the cell that would be erased.
    const erasing = tool === 'erase' || (tool === 'move' && event.shiftKey)
    if (tool === 'pan' || space.current) { setHover(null); setCursor('grab'); return }
    if (tool === 'picture') {
      setHover(null)
      const corner = cornerAt(x, y, 12 / scale)
      setCursor(corner >= 0 ? (corner % 2 ? 'nesw-resize' : 'nwse-resize') : insideFrame(x, y) ? 'move' : 'default')
      return
    }
    if (erasing) {
      const near = inRegion(x, y) ? nearestPoint(live.current, x, y, stretch, geometry.region) : null
      setHover(near && near.index >= 0 ? { kind: 'cell', index: near.index } : null)
      setCursor(near ? 'pointer' : 'default')
      return
    }
    if (tool === 'add' || event.altKey) { setHover(null); setCursor(inRegion(x, y) ? 'crosshair' : 'not-allowed'); return }
    const near = nearestPoint(live.current, x, y)
    const hit = near.index >= 0 && near.distance <= 12 / scale
    setHover(hit ? { kind: 'site', index: near.index } : null)
    setCursor(hit ? 'grab' : 'default')
  }

  const onPointerUp = (event: React.PointerEvent<HTMLCanvasElement>) => {
    pointers.current.delete(event.pointerId)
    if (drag.current?.kind === 'pinch' && pointers.current.size === 1) {
      // Lifting one finger of a pinch carries on as a pan with the other.
      const [p] = [...pointers.current.values()]
      drag.current = { kind: 'pan', startX: p.x, startY: p.y, panX: view.panX, panY: view.panY }
      return
    }
    if (pointers.current.size === 0) {
      if (drag.current?.kind === 'point') onRelease()
      editing.current = -1
      drag.current = null; setCursor(space.current || tool === 'pan' ? 'grab' : 'default')
    }
  }

  return <div ref={box} className="stage-canvas">
    <canvas ref={canvas} style={{ cursor }} aria-label="Sheet preview. Drag points to move them; Alt-click to add; Shift-click to erase."
      role="img" onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp}
      onPointerLeave={() => { if (!drag.current) setHover(null) }} onContextMenu={event => event.preventDefault()} />
  </div>
}
