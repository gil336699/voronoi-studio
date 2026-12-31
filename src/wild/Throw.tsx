import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Button } from '../components/Controls'
import { Modal } from '../components/Modal'
import { openPicture, PICTURE_ACCEPT, PictureError, type Source } from '../lib/pictureFile'
import { outlinePath, regionPath } from '../lib/render'
import { stretchOf, type Settings } from '../lib/settings'
import { buildGeometry, patternRegion } from '../voronoi/pattern'
import { clampToRegion, contains, regionHeight, regionWidth } from '../voronoi/region'
import { findThings, MOST, steady, type Thing } from './things'
import './throw.css'

// The experiment Throw a handful: real things on a real table are the pattern's points. The camera (or a photo) sees
// them, and the cells between them are drawn over the picture with the design's own sheet and style, so moving a coin
// moves its cell. What it gives back is a set of points, like any others. Nothing leaves the device.

const LOOK_LIVE = 420, LOOK_PHOTO = 640 // px along the longer side of what's searched
const PAUSE = 110 // ms between looks

type Mode = 'start' | 'asking' | 'live' | 'photo'
type Look = { points: Float64Array; outside: number; things: number; cropped: boolean }

const waitFor = (video: HTMLVideoElement) => video.readyState >= 2 && video.videoWidth > 0

export function Throw({ settings: s, onUse, onClose }: { settings: Settings; onUse: (points: Float64Array) => void; onClose: () => void }) {
  const [mode, setMode] = useState<Mode>('start')
  const [problem, setProblem] = useState('')
  const [look, setLook] = useState<Look | null>(null)
  const [cameras, setCameras] = useState<string[]>([])
  const canvas = useRef<HTMLCanvasElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const picker = useRef<HTMLInputElement>(null)
  const stream = useRef<MediaStream | null>(null)
  const open = useRef(true)
  const starting = useRef(false) // the camera was asked for and isn't on yet
  const asked = useRef(0) // the latest camera asked for, or photo opened; older ones that arrive late are dropped

  // The picture covers the area cells fill, cut to its proportions. With an imported shape, things outside it don't count.
  const area = useMemo(() => ({ region: patternRegion(s), whole: patternRegion({ ...s, veins: 'none' }) }), [s])
  const wide = regionWidth(area.region), high = regionHeight(area.region)
  const room = Number.isFinite(wide) && Number.isFinite(high) && wide > 0 && high > 0

  const stop = useCallback(() => { stream.current?.getTracks().forEach(t => t.stop()); stream.current = null }, [])
  useEffect(() => { open.current = true; return () => { open.current = false; stop() } }, [stop])

  // Finds the things in a picture and draws it with the cells between them.
  const seen = useRef<Thing[]>([])
  const show = useCallback((image: CanvasImageSource, iw: number, ih: number, live: boolean) => {
    const el = canvas.current, ctx = el?.getContext('2d', { willReadFrequently: true })
    if (!el || !ctx) return
    // As much of the picture as fits, never enlarged: that adds no detail, only blur.
    const { region, whole } = area, fit = Math.min(iw / wide, ih / high)
    const k = Math.min((live ? LOOK_LIVE : LOOK_PHOTO) / Math.max(wide, high), fit)
    const w = Math.max(24, Math.round(wide * k)), h = Math.max(24, Math.round(high * k))
    const cut = Math.min(iw / w, ih / h), sx = (iw - w * cut) / 2, sy = (ih - h * cut) / 2
    const eye = document.createElement('canvas')
    eye.width = w; eye.height = h
    const e = eye.getContext('2d', { willReadFrequently: true })
    if (!e) return
    e.fillStyle = '#fff'; e.fillRect(0, 0, w, h)
    e.imageSmoothingQuality = 'high'
    e.drawImage(image, sx, sy, w * cut, h * cut, 0, 0, w, h)
    let things = findThings(e.getImageData(0, 0, w, h).data, w, h)
    if (live) things = steady(seen.current, things, Math.max(w, h) * 0.02)
    seen.current = things
    const busy = things.length > MOST
    const at: number[] = []
    let outside = 0
    for (const t of busy ? [] : things) {
      const x = region.x0 + (t.x / w) * wide, y = region.y0 + (t.y / h) * high
      if (!contains(whole, x, y)) { outside++; continue }
      at.push(...clampToRegion(region, x, y))
    }
    const points = Float64Array.from(at)

    // More pixels than what's searched, so the lines are crisp.
    const scale = Math.max(2, Math.ceil(1000 / Math.max(w, h)))
    if (el.width !== w * scale || el.height !== h * scale) { el.width = w * scale; el.height = h * scale }
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, el.width, el.height)
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(image, sx, sy, w * cut, h * cut, 0, 0, el.width, el.height)
    if (points.length >= 4) {
      const g = buildGeometry(points, { ...s, showDelaunay: false, stretchSpec: stretchOf(s) })
      const px = (wide / w) / scale * (w * scale / Math.max(1, el.clientWidth || w * scale)) // a screen pixel, in mm
      ctx.setTransform((w * scale) / wide, 0, 0, (h * scale) / high, (-region.x0 * w * scale) / wide, (-region.y0 * h * scale) / high)
      ctx.lineCap = 'round'; ctx.lineJoin = 'round'
      ctx.beginPath()
      if (s.cellStyle === 'holes') for (const hole of g.holes) outlinePath(ctx, hole.outline)
      else { regionPath(ctx, g.region); for (const [x0, y0, x1, y1] of g.edges.internal) { ctx.moveTo(x0, y0); ctx.lineTo(x1, y1) } }
      // A pale line round the coloured one, so it shows on any table.
      ctx.lineWidth = 5 * px; ctx.strokeStyle = 'rgba(255, 255, 255, .8)'; ctx.stroke()
      ctx.lineWidth = 2 * px; ctx.strokeStyle = s.lineColor; ctx.stroke()
      // A dot on each thing that was found, so one that was missed shows.
      ctx.beginPath()
      for (let i = 0; i < points.length; i += 2) { ctx.moveTo(points[i] + 3 * px, points[i + 1]); ctx.arc(points[i], points[i + 1], 3 * px, 0, Math.PI * 2) }
      ctx.lineWidth = 2.5 * px; ctx.strokeStyle = 'rgba(255, 255, 255, .9)'; ctx.stroke()
      ctx.fillStyle = s.lineColor; ctx.fill()
    }
    setLook({ points, outside, things: busy ? -1 : things.length, cropped: sx > iw * 0.02 || sy > ih * 0.02 })
  }, [area, high, s, wide])

  // Looks again and again while the camera is on.
  useEffect(() => {
    if (mode !== 'live') return
    let timer = 0
    const again = () => {
      const v = video.current
      if (v && waitFor(v) && !document.hidden) show(v, v.videoWidth, v.videoHeight, true)
      timer = window.setTimeout(again, PAUSE)
    }
    again()
    return () => window.clearTimeout(timer)
  }, [mode, show])

  const startCamera = async (device?: string) => {
    const mine = ++asked.current
    stop(); setProblem(''); setLook(null); seen.current = []; starting.current = true; setMode('asking')
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new DOMException('', 'NotFoundError')
      const got = await navigator.mediaDevices.getUserMedia({ audio: false, video: { width: { ideal: 1280 }, ...(device ? { deviceId: { exact: device } } : { facingMode: { ideal: 'environment' } }) } })
      const v = video.current
      if (!open.current || mine !== asked.current || !v) { got.getTracks().forEach(t => t.stop()); return }
      stream.current = got
      got.getVideoTracks()[0]?.addEventListener('ended', () => { if (stream.current === got) { stop(); setMode('start'); setProblem('The camera stopped. Start it again, or choose a photo.') } })
      v.srcObject = got
      await v.play()
      if (!open.current || mine !== asked.current) return
      starting.current = false; setMode('live')
      const all = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput' && d.deviceId).map(d => d.deviceId)
      if (open.current) setCameras(all)
    } catch (error) {
      if (!open.current || mine !== asked.current) return
      starting.current = false; stop(); setMode('start')
      const name = error instanceof DOMException ? error.name : ''
      setProblem(name === 'NotAllowedError' ? 'This page may not use the camera. Allow it in the browser’s settings for this site, or choose a photo.'
        : name === 'NotFoundError' || name === 'OverconstrainedError' ? 'No camera was found. Take a photo with your phone and choose it here.'
          : 'The camera didn’t start. Another app may be using it. You can choose a photo instead.')
    }
  }
  const nextCamera = () => {
    const now = stream.current?.getVideoTracks()[0]?.getSettings().deviceId ?? ''
    void startCamera(cameras[(cameras.indexOf(now) + 1) % cameras.length])
  }

  const readPhoto = async (file: File) => {
    const mine = ++asked.current
    setProblem('')
    let photo: Source | null = null
    try {
      photo = await openPicture(file)
      if (!open.current || mine !== asked.current) return
      starting.current = false; stop(); seen.current = []
      flushSync(() => setMode('photo')) // the canvas has to be on the page to know its size
      show(photo.image, photo.width, photo.height, false)
    } catch (error) {
      if (!open.current || mine !== asked.current) return
      // The camera being started was given up for this photo.
      if (starting.current) { starting.current = false; stop(); setMode('start') }
      setProblem(error instanceof PictureError ? error.message : `${file.name} could not be read as a picture.`)
    } finally { photo?.close?.() }
  }

  const n = look ? look.points.length / 2 : 0
  const looking = mode === 'live' || mode === 'photo'
  const words = !looking ? '' : !look ? 'Looking for things…'
    : look.things < 0 ? 'This table has too much of a pattern. Try a plain sheet of paper under your things.'
      : n < 2 ? `${n ? 'One thing' : 'Nothing'} found${look.outside ? ' inside the sheet' : ''}. Lay a few things apart on a plain table or a sheet of paper.`
        : `${n.toLocaleString()} things, ${n.toLocaleString()} cells.${look.outside ? ` ${look.outside.toLocaleString()} more ${look.outside === 1 ? 'is' : 'are'} outside the sheet.` : ''}${mode === 'live' ? ' Move them by hand, and the cells follow.' : look.cropped ? ' The photo is cropped to the sheet.' : ''} Missing some? Put plain paper under them.`

  return <Modal labelledBy="throw-title" describedBy="throw-about" onClose={onClose}>
    <div className="throw-view">
      <h2 id="throw-title">Throw a handful</h2>
      {!looking && <p id="throw-about" className="hint">Scatter rice, coins or buttons on a plain table. Each one becomes a cell. The camera’s picture stays on this device.</p>}
      <video ref={video} className="visually-hidden" muted playsInline aria-hidden="true" />
      <canvas ref={canvas} hidden={!looking} role="img" aria-label="Your table, with the cells between the things on it"
        style={{ aspectRatio: `${wide} / ${high}`, width: `min(100%, calc(52dvh * ${wide / high}))` }} />
      {looking && <p className="hint throw-count" role="status">{words}</p>}
      {problem && <p className="hint error" role="alert">{problem}</p>}
      {!room && <p className="hint error">No cells fit inside the border. Lower the border on the Sheet tab first.</p>}
      <div className="confirm-actions">
        <Button tip="Back to the design as it was." onClick={onClose}>Cancel</Button>
        <Button tip="Use a photo of things on a table, such as one from your phone." unavailable={!room && 'Lower the border first.'} onClick={() => picker.current?.click()}>{mode === 'photo' ? 'Another photo…' : 'Choose a photo…'}</Button>
        {mode === 'live' && cameras.length > 1 && <Button tip="Look through another camera." onClick={nextCamera}>Other camera</Button>}
        {looking
          ? <Button className="primary" tip="These cells replace the pattern. Undo brings it back." unavailable={n < 2 && 'Lay at least two things on the table.'} onClick={() => { if (look) onUse(look.points) }}>{n < 2 ? 'Use these cells' : `Use these ${n.toLocaleString()} cells`}</Button>
          : <Button className="primary" tip="The browser asks first. The picture stays on this device." unavailable={!room ? 'Lower the border first.' : mode === 'asking' && 'Answer the browser’s question about the camera.'} onClick={() => void startCamera()}>{mode === 'asking' ? 'Starting…' : 'Use the camera'}</Button>}
      </div>
      <input ref={picker} type="file" accept={PICTURE_ACCEPT} hidden aria-label="Choose a photo of your table" onChange={event => {
        const file = event.currentTarget.files?.[0]
        event.currentTarget.value = ''
        if (file) void readPhoto(file)
      }} />
    </div>
  </Modal>
}
