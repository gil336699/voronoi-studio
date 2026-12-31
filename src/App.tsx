import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { Dock, Inspector, ViewBar } from './components/Bars'
import { FilePanel, type ExportKind } from './components/FilePanel'
import { ConfirmDialog, HelpDialog, QuickStart, type Pending } from './components/Help'
import { PatternPanel } from './components/PatternPanel'
import { SheetPanel } from './components/SheetPanel'
import { Stage, type PicturePatch, type StageControls, type Tool } from './components/Stage'
import { StylePanel } from './components/StylePanel'
import { TabPanel, Tabs } from './components/Tabs'
import { TooltipLayer } from './components/Tooltip'
import { createAutosave, type Autosave } from './lib/autosave'
import { cutDxf } from './lib/dxfExport'
import { EXTENSION, parseProject, ProjectError, serializeProject } from './lib/project'
import { pngProblem, renderPng } from './lib/render'
import { saveFile } from './lib/saveFile'
import { readSession, writeSession, type Store } from './lib/session'
import { fitShape, fittedNow, ownNumbers, type Fitted } from './lib/fitShape'
import type { CheckId } from './lib/preflight'
import { DEFAULTS, machineOf, seedSettings, stretchOf, type Settings } from './lib/settings'
import { artworkSvg, laserSvg } from './lib/svgExport'
import { PICTURE_ACCEPT, PictureError, readPicture } from './lib/pictureFile'
import { readSvgOutlines, SvgShapeError } from './lib/svgShape'
import { formatLength, pixelSize, trimZeros, toUnits, UNIT_LABEL } from './lib/units'
import { freshDoc, spacingOf, useDesign, type Doc, type Status } from './useDesign'
import { useBack } from './useBack'
import { useMedia } from './useMedia'
import { usePreflight } from './usePreflight'
import { integrateDensity, densityField } from './voronoi/density'
import { buildGeometry, patternRegion } from './voronoi/pattern'
import { randomSeed } from './voronoi/random'
import { contains, regionArea } from './voronoi/region'
import { boxOf, shapeFromOutlines, ShapeError } from './voronoi/shape'
import { veinsFromLines } from './voronoi/veinLines'

type TabId = 'pattern' | 'sheet' | 'style' | 'file'
const QUICK_START_KEY = 'voronoi-studio:quick-start-dismissed'

const storage = {
  get: (key: string) => { try { return localStorage.getItem(key) } catch { return null } },
  set: (key: string, value: string) => { try { localStorage.setItem(key, value) } catch { /* private mode or full: skip */ } },
}

// This tab's storage and the browser's shared one, or null where a browser blocks them.
const store = (which: 'sessionStorage' | 'localStorage'): Store | null => { try { return window[which] } catch { return null } }

// The last session comes back after a reload or a closed tab, so work is never lost to an accident.
function initialDesign(): { doc: Doc; saved: boolean; status: Status; fitted: Fitted | null } {
  const copy = readSession(store('sessionStorage'), store('localStorage'))
  if (copy) {
    try {
      const { fitted, ...design } = parseProject(copy.text)
      return { doc: { ...design, stale: false }, fitted, saved: copy.saved, status: copy.old
        ? { text: 'Restored an older copy: the browser had no room for the latest.', warning: true } : { text: 'Restored your last session.' } }
    } catch { /* an unreadable session starts fresh */ }
  }
  return { doc: freshDoc(DEFAULTS), fitted: null, saved: true, status: null }
}

// The spacing Auto spacing would use, shown in the Spacing field while it is on.
function autoSpacingFor(s: Settings): number {
  const region = patternRegion(s)
  const count = Math.max(2, s.count)
  if (s.placement === 'hex') return Math.sqrt((2 * regionArea(region)) / (Math.sqrt(3) * count))
  if (s.placement === 'square') return Math.sqrt(regionArea(region) / count)
  const mass = integrateDensity(densityField(seedSettings(s).density, region), region, (x, y) => contains(region, x, y), 32)
  return Math.sqrt((0.62 * 2 / Math.sqrt(3)) * mass / count)
}

const baseName = (s: Settings) => {
  const unit = s.units === 'px' ? 'px' : s.units === 'in' ? 'in' : 'mm'
  const v = (mm: number) => trimZeros(toUnits(mm, unit, s.dpi).toFixed(unit === 'in' ? 2 : unit === 'px' ? 0 : 1))
  return `voronoi-${v(s.width)}x${v(s.height)}${UNIT_LABEL[unit]}`
}

export function App() {
  const [first] = useState(initialDesign)
  const [status, setStatus] = useState<Status>(first.status)
  // Warnings stay until something else happens, a save's result until it fades and "Reading…" until the file is read;
  // Auto-relax's step messages don't count.
  const designStatus = useCallback((next: Status) => setStatus(prev => (next?.quiet && (prev?.warning || prev?.keep || prev?.reading) ? prev : next)), [])
  const design = useDesign(() => first, designStatus)
  const { doc } = design
  const s = doc.settings
  const [tab, setTab] = useState<TabId>('pattern')
  const [tool, setTool] = useState<Tool>('move')
  const [zoom, setZoom] = useState(1)
  const [showHelp, setShowHelp] = useState(false)
  const [showQuickStart, setShowQuickStart] = useState(() => storage.get(QUICK_START_KEY) !== '1')
  const [pending, setPending] = useState<Pending | null>(null)
  // The browser's Back closes a dialog, as Esc does, before it leaves the page.
  useBack(showHelp, () => setShowHelp(false))
  useBack(pending !== null, () => setPending(null))
  // On phones the quick start goes below the sheet: over it, it covers the bars.
  const phone = useMedia('(max-width: 599px), (max-width: 999px) and (max-height: 500px)')
  // The experiment Throw a handful (Pattern tab): its code loads when it's opened.
  const [Throw, setThrow] = useState<{ View: typeof import('./wild/Throw').Throw } | null>(null)
  useBack(Throw !== null, () => setThrow(null))
  const [openError, setOpenError] = useState('')
  // The border and cell count chosen for the last imported shape, so the panels can say what was lowered.
  const [fitted, setFitted] = useState<Fitted | null>(first.fitted)
  const frameRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<StageControls | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  const shapeInput = useRef<HTMLInputElement>(null)
  const pictureInput = useRef<HTMLInputElement>(null)
  const veinInput = useRef<HTMLInputElement>(null)

  // Routine messages fade back to the cell count; warnings stay until something else happens.
  useEffect(() => {
    if (!status || status.warning || status.reading) return
    const timer = window.setTimeout(() => setStatus(null), 5000)
    return () => window.clearTimeout(timer)
  }, [status])

  // Geometry depends on a few settings only, so colour and visibility changes don't rebuild it.
  const { width, height, shape, customShape, border, cellStyle, web, cornerRadius, minHole, showDelaunay, stretch, stretchAngle } = s
  const { veins, veinCount, veinStart, veinWidth, veinTaper, veinLines, veinLoops, wallsFollow } = s
  // The stretch with any field it follows: the same object until a setting it reads changes (see stretchOf).
  const stretchSpec = stretchOf(s)
  const patternSettings = useMemo(() => ({ width, height, shape, customShape, border, cellStyle, web, cornerRadius, minHole, showDelaunay, stretch, stretchAngle,
    stretchSpec, veins, veinCount, veinStart, veinWidth, veinTaper, veinLines, veinLoops, wallsFollow }),
  [width, height, shape, customShape, border, cellStyle, web, cornerRadius, minHole, showDelaunay, stretch, stretchAngle,
    stretchSpec, veins, veinCount, veinStart, veinWidth, veinTaper, veinLines, veinLoops, wallsFollow])
  const geometry = useMemo(() => buildGeometry(doc.points, patternSettings), [doc.points, patternSettings])
  const exactSpacing = useCallback(() => spacingOf(s), [s])
  const count = doc.points.length / 2

  // Ready to cut?: the check whose row is pointed at (on the File tab) or pinned is highlighted on the sheet. The report
  // is only worked out while the File tab is open or a highlight is pinned.
  const [pointedCheck, setPointedCheck] = useState<CheckId | null>(null)
  const [pinnedCheck, setPinnedCheck] = useState<CheckId | null>(null)
  const pinCheck = useCallback((id: CheckId) => setPinnedCheck(pinned => (pinned === id ? null : id)), [])
  const readiness = usePreflight(tab === 'file' || pinnedCheck !== null, geometry, doc.points, s)
  const shownCheck = (tab === 'file' ? pointedCheck : null) ?? pinnedCheck
  const marks = readiness?.checks.find(c => c.id === shownCheck)?.marks ?? null
  const chooseTab = (next: TabId) => { setTab(next); setPointedCheck(null) }

  // Keep a copy of the session: a moment after the last change, at least every 2 s while Auto-relax keeps
  // changing the points, and at once when the page is hidden or closed.
  // storageFull: the browser's shared storage has no room for it (or is turned off), so closing the tab would lose the design.
  const latest = useRef({ doc, fitted, unsaved: design.unsaved })
  const autosave = useRef<Autosave | null>(null)
  const [storageFull, setStorageFull] = useState(false)
  const warned = useRef(false)
  useEffect(() => {
    const a = createAutosave(() => {
      const full = !writeSession(store('sessionStorage'), store('localStorage'), serializeProject(latest.current.doc, latest.current.fitted), latest.current.unsaved)
      const risk = full && latest.current.unsaved
      if (risk && !warned.current) setStatus({ text: 'This browser has no room for a copy of the design. Save it as a file.', warning: true })
      warned.current = risk
      setStorageFull(full)
    })
    autosave.current = a
    const hidden = () => { if (document.visibilityState === 'hidden') a.flush() }
    window.addEventListener('pagehide', a.flush)
    document.addEventListener('visibilitychange', hidden)
    return () => { a.dispose(); window.removeEventListener('pagehide', a.flush); document.removeEventListener('visibilitychange', hidden) }
  }, [])
  useEffect(() => {
    latest.current = { doc, fitted, unsaved: design.unsaved }
    autosave.current?.changed()
  }, [doc, fitted, design.unsaved])

  // With no copy kept, the browser asks before the tab closes on unsaved work.
  const atRisk = storageFull && design.unsaved
  useEffect(() => {
    if (!atRisk) return
    const ask = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', ask)
    return () => window.removeEventListener('beforeunload', ask)
  }, [atRisk])

  // Asks before discarding unsaved work, in an in-app dialog (embedded browsers can block confirm()).
  const guard = useCallback((when: boolean, p: Pending) => { if (when) setPending(p); else p.run() }, [])

  const generateNew = useCallback(() => guard(doc.handEdited, {
    title: 'Replace your edited points?', confirm: 'Generate new',
    body: 'A new pattern replaces the points you moved, added or erased. Undo brings them back.',
    run: () => design.generate(randomSeed()),
  }), [guard, doc.handEdited, design])

  // The other cell count for an imported shape, from the note about it.
  const chooseCells = (count: number) => guard(doc.handEdited, {
    title: 'Replace your edited points?', confirm: `Use ${count.toLocaleString()} cells`,
    body: 'A new pattern replaces the points you moved, added or erased. Undo brings them back.',
    run: () => { design.change({ count }, 'cellChoice', true); setStatus(null) }, // "cells to 40" isn't true any more
  })

  const applySettings = () => guard(true, {
    title: 'Apply the new settings?', confirm: 'Apply settings',
    body: 'Your hand-edited points will be replaced by a new pattern from the current settings. Undo brings them back.',
    run: () => design.generate(),
  })

  const newDesign = () => guard(design.unsaved, {
    title: 'Start a new design?', confirm: 'Discard and start new',
    body: 'Unsaved changes in the current design will be lost. Undo can still bring it back during this session.',
    // The machine values for Ready to cut? stay: they describe the laser and material, not the design.
    run: () => { design.replace(freshDoc({ ...DEFAULTS, ...machineOf(s), seed: randomSeed() }), true); setOpenError(''); setStatus({ text: 'New design.' }) },
  })

  const openProject = () => guard(design.unsaved, {
    title: 'Open another project?', confirm: 'Discard and open',
    body: 'Unsaved changes in the current design will be lost. Undo can still bring it back during this session.',
    run: () => fileInput.current?.click(),
  })

  const reading = (file: File) => setStatus({ text: `Reading ${file.name}…`, reading: true })

  const readProject = async (file: File) => {
    reading(file)
    try {
      const { fitted: about, ...opened } = parseProject(await file.text(), machineOf(s))
      design.replace({ ...opened, stale: false }, true)
      if (about) setFitted(about) // without one, Undo can still go back to the shape it was about
      setOpenError('')
      setStatus({ text: `Opened ${file.name}.` })
    } catch (error) {
      // The current design stays as it was.
      setStatus(null)
      setOpenError(error instanceof ProjectError ? error.message : `${file.name} could not be read.`)
      chooseTab('file')
    }
  }

  // A message about what's undone isn't true any more. Warnings stay.
  const undo = () => { setStatus(prev => (prev?.warning || prev?.reading ? prev : null)); design.undo() }

  const openThrow = async () => {
    try {
      const { Throw: View } = await import('./wild/Throw')
      if (!document.querySelector('[aria-modal]')) setThrow({ View }) // unless another dialog was opened while it loaded
    } catch {
      setStatus({ text: 'The experiment couldn’t be loaded. Check your connection, or reload the page: your design comes back.', warning: true })
    }
  }
  const useThrown = (points: Float64Array) => {
    setThrow(null)
    design.placePoints(points)
    setStatus({ text: `${(points.length / 2).toLocaleString()} cells from your table. Undo brings back the pattern from before.` })
    document.querySelector('.stage')?.scrollIntoView({ block: 'start' }) // on phones and tablets it's above the panel
  }

  // An SVG outline becomes the sheet. A new shape means a new pattern, so hand edits are confirmed first.
  const replaceEdits = (run: () => void) => guard(doc.handEdited, {
    title: 'Replace your edited points?', confirm: 'Use the new shape',
    body: 'A new sheet shape gets a new pattern, which replaces the points you moved, added or erased. Undo brings them back.',
    run,
  })
  const importShape = () => replaceEdits(() => shapeInput.current?.click())

  const readShape = async (file: File) => {
    reading(file)
    try {
      const outlines = readSvgOutlines(await file.text())
      const shape = shapeFromOutlines(outlines.rings, file.name, outlines.units)
      // Open lines in the same file are veins, placed on the outline they were drawn with.
      const veinLines = outlines.lines.length ? veinsFromLines(outlines.lines, file.name, boxOf(outlines.rings)) : null
      // A border and a cell count made for a bigger sheet can leave a small shape empty, or with cells too small to cut, so
      // they're lowered in the same Undo step.
      const now = latest.current.doc.settings
      const fit = fitShape(shape, now, fitted, veinLines ? { veinLines, veins: 'imported' } : {})
      design.change(fit.patch, 'customShape', true) // replacing hand edits is already confirmed
      setFitted(fit.fitted)
      chooseTab('sheet')
      const veined = veinLines ? ` Its ${veinLines.lines.length} open ${veinLines.lines.length === 1 ? 'line is a vein' : 'lines are veins'}, on the Pattern tab.` : ''
      // What was lowered goes first: a long message can be cut off at the end of the status line.
      const { border, cells, more } = fit.fitted, thin = border.to < border.from, few = !more && cells.to < cells.from
      const lower = [thin && `border lowered to ${formatLength(border.to, now.units, now.dpi, true)}`, few && `cells ${thin ? '' : 'lowered '}to ${cells.to.toLocaleString()}`].filter(Boolean).join(' and ')
      const fits = lower && `${lower[0].toUpperCase()}${lower.slice(1)}`
      const using = outlines.fromClip ? `${file.name} is a picture, so the outline of its clipping mask is the sheet.${fits && ` ${fits}.`}`
        : fits ? `${fits} to suit ${file.name}.` : `Using ${file.name} as the sheet.`
      setStatus({ text: `${using}${veined}`, warning: outlines.fromClip })
    } catch (error) {
      const known = error instanceof SvgShapeError || error instanceof ShapeError
      setStatus({ text: known ? error.message : `${file.name} could not be read as a shape.`, warning: true })
    }
  }

  // Veins from an SVG's open lines, placed by its outline if it has one (as when it's the sheet's own file), or
  // by its page. A pattern setting, so with hand edits they wait to be applied.
  const importVeins = useCallback(() => veinInput.current?.click(), [])
  const readVeins = async (file: File) => {
    reading(file)
    try {
      const found = readSvgOutlines(await file.text(), 0.02, true)
      const box: [number, number, number, number] = found.rings.length ? boxOf(found.rings)
        : found.page[0] > 0 && found.page[1] > 0 ? [0, 0, found.page[0], found.page[1]] : boxOf(found.lines)
      const veinLines = veinsFromLines(found.lines, file.name, box)
      if (!veinLines) throw new SvgShapeError(`${file.name} has no open lines to use as veins.`)
      design.change({ veins: 'imported', veinLines }, 'veinLines')
      chooseTab('pattern')
      setStatus({ text: `Veins: ${veinLines.lines.length} ${veinLines.lines.length === 1 ? 'line' : 'lines'} from ${file.name}` })
    } catch (error) {
      setStatus({ text: error instanceof SvgShapeError ? error.message : `${file.name} could not be read for veins.`, warning: true })
    }
  }

  const { change } = design
  // A sheet size from the presets also brings back the border and cells that were lowered for an imported shape.
  const changeSheet = useCallback((patch: Partial<Settings>, key?: string) =>
    change(key === 'preset' ? { ...ownNumbers(fitted, latest.current.doc.settings), ...patch } : patch, key), [change, fitted])
  // Each drag of the picture on the sheet is one Undo step.
  const movePicture = useCallback((patch: PicturePatch, gesture: number) => change(patch, `pictureDrag:${gesture}`), [change])

  // A picture for the Picture gradient. It's a pattern setting, so with hand edits it waits to be applied.
  const choosePicture = useCallback(() => pictureInput.current?.click(), [])
  const readDensityPicture = async (file: File) => {
    reading(file)
    try {
      const densityPicture = await readPicture(file)
      design.change({ density: 'picture', densityPicture, showPicture: true }, 'densityPicture')
      chooseTab('pattern')
      // The name goes last: a long one is cut off at the end of the status line.
      setStatus({ text: `Density picture: ${file.name}` })
    } catch (error) {
      setStatus({ text: error instanceof PictureError ? error.message : `${file.name} could not be read as a picture.`, warning: true })
    }
  }

  // Files dropped on the window: pictures set the Picture gradient, project files open, and an SVG can be
  // either the sheet shape or a picture, so it asks.
  useEffect(() => {
    const over = (event: DragEvent) => { if (event.dataTransfer?.types.includes('Files')) event.preventDefault() }
    const drop = (event: DragEvent) => {
      const file = event.dataTransfer?.files[0]
      if (!file) return
      event.preventDefault()
      if (Throw) return // its own picture is chosen there
      if (/\.svg$/i.test(file.name) || file.type === 'image/svg+xml') setPending({
        title: `Use ${file.name} as…`, confirm: 'Sheet shape', confirmTip: 'Its outline becomes the sheet, with shapes inside it as holes.',
        body: 'As the sheet shape, its outline becomes the sheet. As a density picture, cells get smaller where the drawing is dark.',
        run: () => replaceEdits(() => void readShape(file)),
        other: { label: 'Density picture', tip: 'Use the drawing for the Picture gradient on the Pattern tab.', run: () => void readDensityPicture(file) },
      })
      else if (/\.json$/i.test(file.name)) guard(design.unsaved, {
        title: 'Open another project?', confirm: 'Discard and open',
        body: 'Unsaved changes in the current design will be lost. Undo can still bring it back during this session.',
        run: () => void readProject(file),
      })
      else if (file.type.startsWith('image/') || /\.(jpe?g|jfif|png|gif|webp|avif|bmp|ico|tiff?|heic|heif|jxl)$/i.test(file.name)) void readDensityPicture(file)
      else setStatus({ text: `${file.name} isn’t a picture, an SVG or a Voronoi Studio project.`, warning: true })
    }
    window.addEventListener('dragover', over)
    window.addEventListener('drop', drop)
    return () => { window.removeEventListener('dragover', over); window.removeEventListener('drop', drop) }
  })

  // Every save and export ends with a message, so a file never silently fails to appear.
  const report = (name: string, result: Awaited<ReturnType<typeof saveFile>>) => {
    if (result === 'saved' || result === 'downloaded') setStatus({ text: `${result === 'saved' ? 'Saved' : 'Downloaded'} ${name}.`, keep: true })
    else if (result === 'cancelled') setStatus({ text: `Cancelled: ${name} wasn’t saved.`, keep: true })
    else setStatus({ text: `${name} could not be saved.`, warning: true })
    return result === 'saved' || result === 'downloaded'
  }

  const saveProject = async () => {
    const snapshot = doc
    const name = `${baseName(s)}${EXTENSION}`
    if (report(name, await saveFile(name, serializeProject(snapshot, fitted), 'application/json', 'Voronoi Studio project'))) { design.markSaved(snapshot); setOpenError('') }
  }

  // ⌘S: a number still being typed is applied first, and a pattern on its way is waited for, so the file holds what's
  // shown a moment later. (Before 1.13.5 it held the old points with the new settings.)
  const saveAsked = useRef(false)
  const [, look] = useReducer((n: number) => n + 1, 0)
  useEffect(() => {
    if (!saveAsked.current || design.busy) return
    saveAsked.current = false
    void saveProject()
  })

  const exportFile = async (kind: ExportKind) => {
    const base = baseName(s)
    if (kind === 'svg') report(`${base}.svg`, await saveFile(`${base}.svg`, artworkSvg(geometry, doc.points, s), 'image/svg+xml', 'SVG image'))
    if (kind === 'laser') report(`${base}-cut.svg`, await saveFile(`${base}-cut.svg`, laserSvg(geometry, doc.points, s), 'image/svg+xml', 'SVG cut file'))
    if (kind === 'dxf') report(`${base}.dxf`, await saveFile(`${base}.dxf`, cutDxf(geometry, doc.points, s), 'application/dxf', 'DXF drawing'))
    if (kind === 'png') {
      const [w, h] = pixelSize(s.width, s.height, s.dpi)
      const problem = pngProblem(w, h)
      if (problem) { setStatus({ text: problem, warning: true }); return }
      setStatus({ text: `Drawing a ${w.toLocaleString()} × ${h.toLocaleString()} px PNG…` })
      const blob = await renderPng(geometry, doc.points, s, w, h)
      if (!blob) { setStatus({ text: 'The browser could not draw a PNG this large. Lower the pixels per inch.', warning: true }); return }
      report(`${base}.png`, await saveFile(`${base}.png`, blob, 'image/png', 'PNG image'))
    }
  }

  const relaxBlocked = count < 3 && 'Relaxing needs at least 3 points.'
  const toggle = (key: 'showSites' | 'showEdges' | 'showDelaunay' | 'showPicture') => design.change({ [key]: !s[key] }, key)
  const pictureOn = s.density === 'picture' && Boolean(s.densityPicture)
  // The Move picture tool only exists with a Picture gradient; without one it acts as Move.
  const activeTool: Tool = tool === 'picture' && !pictureOn ? 'move' : tool
  const closeQuickStart = () => { setShowQuickStart(false); storage.set(QUICK_START_KEY, '1') }

  // Keyboard shortcuts, ignored while typing. Re-registered each render so handlers see current state.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target instanceof Element ? event.target : null
      // Sliders and switches don't take typing, so shortcuts such as ⌘Z still work right after using one.
      const typing = Boolean(target?.closest('input, select, textarea'))
        && !(target instanceof HTMLInputElement && ['range', 'checkbox', 'radio'].includes(target.type))
      const mod = event.metaKey || event.ctrlKey
      const key = event.key.toLowerCase()
      // Never the browser's own Save Page or Open File, even while a dialog here is open.
      if (mod && (key === 's' || key === 'o')) event.preventDefault()
      // Esc does one thing: closes a dialog, or leaves a number box, or else goes back to Move and clears a pinned
      // Ready to cut? row. (Before 1.13.3 closing a dialog also cleared the pinned row.)
      if (event.key === 'Escape') {
        if (pending || showHelp || Throw) { setShowHelp(false); setPending(null); setThrow(null); return }
        if (typing) { if (target instanceof HTMLElement) target.blur(); return }
        setTool('move'); setPinnedCheck(null); return
      }
      if (pending || showHelp || Throw) return
      // Holding a key repeats it. That's for zooming and undoing; the rest act once per press.
      if (event.repeat && !['+', '=', '-', '_', 'z', 'y'].includes(key)) return
      if (mod && key === 's') {
        if (typing && target instanceof HTMLElement) target.blur()
        saveAsked.current = true
        look()
        return
      }
      if (mod && key === 'o') { openProject(); return }
      if (typing) return
      if (mod && key === 'z') { event.preventDefault(); if (event.shiftKey) design.redo(); else undo(); return }
      if (mod && key === 'y') { event.preventDefault(); design.redo(); return }
      if (mod || event.altKey) return
      if (key === 'g') generateNew()
      else if (key === 'r') { if (!relaxBlocked) design.relaxOnce() }
      else if (key === 'p') { if (!relaxBlocked) design.toggleAuto() }
      else if (key === 'v') setTool('move')
      else if (key === 'a') setTool('add')
      else if (key === 'e') setTool('erase')
      else if (key === 'h') setTool('pan')
      else if (key === 'm') { if (pictureOn) setTool('picture') }
      else if (key === '1') toggle('showSites')
      else if (key === '2') toggle('showEdges')
      else if (key === '3') toggle('showDelaunay')
      else if (key === '4') { if (pictureOn) toggle('showPicture') }
      else if (key === 'f' || key === '0') stageRef.current?.fit()
      else if (key === '+' || key === '=') stageRef.current?.zoomBy(1.25)
      else if (key === '-' || key === '_') stageRef.current?.zoomBy(1 / 1.25)
      else if (event.key === '?') setShowHelp(true)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  // At 1280 px the status line holds about 220 px, so it keeps to the count and one or two short notes. While
  // Auto-relax runs the seed no longer describes the points, and the panel notes held-back settings.
  const notes = design.auto ? ['Auto-relax on'] : [`seed ${s.seed}`, doc.handEdited ? 'edited' : '']
  // A border wider than half of every part of an imported shape leaves nowhere for cells.
  // (Rectangles and ellipses can't run out: their border is capped at a third of the sheet.)
  const noRoom = geometry.region.shape === 'custom' && !geometry.region.rings?.length
  const lowered = fittedNow(fitted, s)
  const loweredBorder = lowered.border && fitted ? { ...lowered.border, shape: fitted.shape } : null
  const cellChoice = lowered.cells && { ...lowered.cells, count: s.count }
  const statusText = status?.text ?? (design.busy ? 'Updating the pattern…' : noRoom ? 'No cells fit inside the border.'
    : [`${count.toLocaleString()} cells`, ...notes].filter(Boolean).join(' · '))

  return <main className="studio">
    <TooltipLayer />
    <div className="stage">
      <Stage geometry={geometry} points={doc.points} settings={s} tool={activeTool} marks={marks} frameRef={frameRef} controlRef={stageRef}
        onBeginEdit={() => { design.beginEdit(); setStatus(null) }} onCancelEdit={design.cancelEdit} onPoints={design.editPoints} onRelease={design.releasePoint} onZoom={setZoom}
        onNotice={text => setStatus({ text })} onPicture={movePicture} />
    </div>

    <header className="brand glass">
      <div><p className="app-kicker">Voronoi patterns for making</p><h1>Voronoi Studio</h1></div>
      <button type="button" className="icon-button" aria-label="Keyboard shortcuts and help" data-tip="Keyboard shortcuts and the quick start." data-key="?" onClick={() => setShowHelp(true)}>?</button>
    </header>

    <aside className="sidebar side-panel glass" aria-label="Design controls">
      <Tabs label="Design controls" idBase="design" value={tab} onChange={chooseTab} tabs={[
        { id: 'pattern', label: 'Pattern', title: 'How many cells, where the points go, gradients and relaxation.', badge: doc.stale ? 'settings not applied' : undefined },
        { id: 'sheet', label: 'Sheet', title: 'Sheet size, shape, units and border.' },
        { id: 'style', label: 'Style', title: 'Lines or holes, web width, corner radius and colours.' },
        { id: 'file', label: 'File', title: 'Save or open a project, and export laser SVG, DXF, SVG or PNG.', badge: design.unsaved ? 'unsaved changes' : undefined },
      ]} />
      <TabPanel idBase="design" id="pattern" value={tab}>
        <PatternPanel s={s} change={design.change} stale={doc.stale} onApply={applySettings} actualCount={count}
          autoSpacingValue={design.spacing || autoSpacingFor(s)} exactSpacing={exactSpacing} capped={design.capped} onShuffle={generateNew} onChoosePicture={choosePicture} onImportVeins={importVeins}
          cellChoice={cellChoice} onCells={chooseCells} onThrow={() => void openThrow()} />
      </TabPanel>
      <TabPanel idBase="design" id="sheet" value={tab}><SheetPanel s={s} change={changeSheet} onImportShape={importShape} noRoom={noRoom}
        lowered={loweredBorder} cellChoice={cellChoice} onCells={chooseCells} /></TabPanel>
      <TabPanel idBase="design" id="style" value={tab}><StylePanel s={s} change={design.change} holes={geometry.metrics.holes} dropped={geometry.metrics.dropped} /></TabPanel>
      <TabPanel idBase="design" id="file" value={tab}>
        <FilePanel s={s} change={design.change} unsaved={design.unsaved} storageFull={storageFull} busy={design.busy} openError={openError} holes={cellStyle === 'holes' ? geometry.holes.length : null}
          report={readiness} pinned={pinnedCheck} onPoint={setPointedCheck} onPin={pinCheck}
          onNew={newDesign} onOpen={openProject} onSave={() => void saveProject()} onExport={kind => void exportFile(kind)} />
      </TabPanel>
      <input ref={fileInput} type="file" accept=".json,application/json" hidden aria-label="Choose a project file" onChange={event => {
        const file = event.currentTarget.files?.[0]
        event.currentTarget.value = ''
        if (file) void readProject(file)
      }} />
      <input ref={shapeInput} type="file" accept=".svg,image/svg+xml" hidden aria-label="Choose an SVG shape" onChange={event => {
        const file = event.currentTarget.files?.[0]
        event.currentTarget.value = ''
        if (file) void readShape(file)
      }} />
      <input ref={veinInput} type="file" accept=".svg,image/svg+xml" hidden aria-label="Choose an SVG with veins" onChange={event => {
        const file = event.currentTarget.files?.[0]
        event.currentTarget.value = ''
        if (file) void readVeins(file)
      }} />
      <input ref={pictureInput} type="file" accept={PICTURE_ACCEPT} hidden aria-label="Choose a picture for the density gradient" onChange={event => {
        const file = event.currentTarget.files?.[0]
        event.currentTarget.value = ''
        if (file) void readDensityPicture(file)
      }} />
    </aside>

    <div className="center">
      <ViewBar tool={activeTool} setTool={setTool} s={s} toggle={toggle} picture={pictureOn} zoom={zoom} onFit={() => stageRef.current?.fit()} onZoom={f => stageRef.current?.zoomBy(f)} />
      <div className="sheet-frame" ref={frameRef}>
        {showQuickStart && !phone && <QuickStart onClose={closeQuickStart} />}
      </div>
      <Dock relaxSteps={s.relaxSteps} auto={design.auto} busy={design.busy} canRelax={relaxBlocked}
        onGenerate={generateNew} onRelax={design.relaxOnce} onAuto={design.toggleAuto}
        status={statusText} spoken={status?.spoken ?? statusText} warning={Boolean(status?.warning) || (!status && !design.busy && noRoom)}
        canUndo={design.canUndo} canRedo={design.canRedo} onUndo={undo} onRedo={design.redo} />
    </div>

    {showQuickStart && phone && <QuickStart onClose={closeQuickStart} />}

    <aside className="inspector side-panel glass" aria-label="Measurements">
      <Inspector g={geometry} s={s} count={count} />
    </aside>

    {pending && <ConfirmDialog pending={pending} onCancel={() => setPending(null)} />}
    {Throw && <Throw.View settings={s} onUse={useThrown} onClose={() => setThrow(null)} />}
    {showHelp && <HelpDialog onClose={() => setShowHelp(false)} onQuickStart={() => {
      setShowHelp(false); setShowQuickStart(true)
      if (phone) window.setTimeout(() => document.querySelector('.quick-start')?.scrollIntoView({ block: 'center' }), 60) // below the sheet there
    }} />}
  </main>
}
