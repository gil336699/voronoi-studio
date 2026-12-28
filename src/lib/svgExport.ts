// SVG files at real size. "Artwork" looks like the preview; "laser" has hairlines with no fill, which laser
// software such as LightBurn and Glowforge reads by colour: cuts in red, the sheet outline in orange so it can
// be cut last, and sites and Delaunay lines, when shown, in their own colours so they can be scored or skipped.
import type { Polygon, Segment } from '../voronoi/geometry'
import type { Outline } from '../voronoi/holes'
import type { Geometry } from '../voronoi/pattern'
import { regionCenter, regionHeight, regionWidth, type Region } from '../voronoi/region'
import { cutPaths, num, tidyOutline } from './cutPaths'
import { PICTURE_OPACITY, pictureDataUrl, shownPicture } from './pictureLayer'
import { DELAUNAY_COLOR, SITE_COLOR, siteRadius, widthBuckets } from './style'
import type { Settings } from './settings'

export const LASER_RED = '#ff0000'
// The sheet outline (red like the rest before 1.16.0). A sheet cut free first can shift, so its colour has to come
// after red where software runs colours in order: LightBurn's list has blue 01, red 02, orange 05, and Glowforge goes
// by the colour's value. Blue would come before the cuts. This is LightBurn's exact orange; the DXF has the nearest one.
export const LASER_OUTLINE = '#ff8000'
export const LASER_SITES = '#00ff00'
export const LASER_DELAUNAY = '#ff00ff'
const HAIRLINE_MM = 0.025

// Physical size attributes. Inches stay inches; everything else is written in millimetres, except
// artwork in pixels, which keeps its pixel size for screen use.
function sizeAttributes(s: Settings, artwork: boolean): string {
  if (s.units === 'in') return `width="${num(s.width / 25.4, 4)}in" height="${num(s.height / 25.4, 4)}in"`
  if (s.units === 'px' && artwork) return `width="${Math.round((s.width / 25.4) * s.dpi)}" height="${Math.round((s.height / 25.4) * s.dpi)}"`
  return `width="${num(s.width)}mm" height="${num(s.height)}mm"`
}

function header(s: Settings, artwork: boolean, title: string): string {
  return `<?xml version="1.0" encoding="UTF-8"?>\n`
    + `<svg xmlns="http://www.w3.org/2000/svg" ${sizeAttributes(s, artwork)} viewBox="0 0 ${num(s.width)} ${num(s.height)}">\n`
    + `<title>${title}</title>\n`
}

// Straight-sided outlines (a custom shape's rings) as one path, filled even-odd so holes stay open.
export function ringsPath(rings: Polygon[]): string {
  return rings.map(ring => `M${ring.map(([x, y]) => `${num(x)} ${num(y)}`).join('L')}Z`).join('')
}

export function regionElement(r: Region, attributes: string): string {
  if (r.shape === 'custom') return `<path fill-rule="evenodd" d="${ringsPath(r.rings ?? [])}" ${attributes}/>`
  if (r.shape === 'rect') return `<rect x="${num(r.x0)}" y="${num(r.y0)}" width="${num(regionWidth(r))}" height="${num(regionHeight(r))}" ${attributes}/>`
  const [cx, cy] = regionCenter(r)
  return `<ellipse cx="${num(cx)}" cy="${num(cy)}" rx="${num(regionWidth(r) / 2)}" ry="${num(regionHeight(r) / 2)}" ${attributes}/>`
}

export function segmentsPath(segments: Segment[]): string {
  return segments.map(([x0, y0, x1, y1]) => `M${num(x0)} ${num(y0)}L${num(x1)} ${num(y1)}`).join('')
}

// A closed outline with true arcs. Positive bulges turn the way angles grow, which is SVG's sweep flag 1.
export function outlinePath({ points, bulges }: Outline): string {
  let d = `M${num(points[0][0])} ${num(points[0][1])}`
  for (let i = 0; i < points.length; i++) {
    const a = points[i], b = points[(i + 1) % points.length], bulge = bulges[i]
    if (Math.abs(bulge) < 1e-9) { if (i < points.length - 1) d += `L${num(b[0])} ${num(b[1])}`; continue }
    const theta = 4 * Math.atan(Math.abs(bulge))
    const r = Math.hypot(b[0] - a[0], b[1] - a[1]) / (2 * Math.sin(theta / 2))
    d += `A${num(r)} ${num(r)} 0 ${theta > Math.PI ? 1 : 0} ${bulge > 0 ? 1 : 0} ${num(b[0])} ${num(b[1])}`
  }
  return `${d}Z`
}

export function artworkSvg(g: Geometry, points: Float64Array, s: Settings): string {
  const width = num(s.lineWidth, 4)
  const stroke = `stroke="${s.lineColor}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"`
  const fill = s.fill ? s.fillColor : 'none'
  let svg = header(s, true, 'Voronoi Studio artwork')
  svg += `<g id="sheet">${regionElement(g.sheet, `fill="${s.background}"`)}</g>\n`
  // The picture guide sits over any fill and under the lines, as in the view, clipped to the sheet.
  const shown = shownPicture(s)
  // Holes as the cut files write them, without pieces under 10 µm (see tidyOutline).
  const cellShapes = () => s.cellStyle === 'holes' ? g.holes.map(hole => tidyOutline(hole.outline)).filter(o => o !== null).map(o => `<path d="${outlinePath(o)}"/>\n`).join('') : `${regionElement(g.region, '')}\n`
  if (s.showEdges && shown && s.fill) svg += `<g id="fills" fill="${s.fillColor}" fill-rule="evenodd" stroke="none">\n${cellShapes()}</g>\n`
  if (shown) {
    const { ox, oy, k, cols, rows } = shown.tones
    svg += `<clipPath id="sheet-clip">${regionElement(g.sheet, 'fill-rule="evenodd"')}</clipPath>\n`
      + `<g id="picture" opacity="${PICTURE_OPACITY}" clip-path="url(#sheet-clip)"><image xmlns:xlink="http://www.w3.org/1999/xlink" `
      + `x="${num(ox)}" y="${num(oy)}" width="${num(cols * k)}" height="${num(rows * k)}" preserveAspectRatio="none" style="image-rendering:pixelated" `
      + `xlink:href="${pictureDataUrl(shown.tones, shown.invert)}"/></g>\n`
  }
  if (s.showEdges) {
    svg += `<g id="cells" fill="${shown ? 'none' : fill}" ${stroke}>\n${cellShapes()}`
    if (s.cellStyle !== 'holes' && g.edges.internal.length) {
      if (!g.edges.widths) svg += `<path fill="none" d="${segmentsPath(g.edges.internal)}"/>\n`
      else for (const [share, segments] of widthBuckets(g.edges.internal, g.edges.widths)) {
        svg += `<path fill="none" stroke-width="${num(s.lineWidth * share, 4)}" d="${segmentsPath(segments)}"/>\n`
      }
    }
    svg += `</g>\n`
    if (s.cellStyle !== 'holes' && g.veins.length) svg += `<g id="veins" fill="${s.lineColor}" stroke="none"><path fill-rule="evenodd" d="${ringsPath(g.veins)}"/></g>\n`
  }
  if (s.showDelaunay && g.delaunay.length) {
    svg += `<g id="delaunay" fill="none" stroke="${DELAUNAY_COLOR}" stroke-opacity="0.6" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round">`
      + `<path d="${segmentsPath(g.delaunay)}"/></g>\n`
  }
  if (s.showSites && points.length) {
    const r = num(siteRadius(g.region, points.length / 2))
    svg += `<g id="sites" fill="${SITE_COLOR}">\n`
    for (let i = 0; i < points.length; i += 2) svg += `<circle cx="${num(points[i])}" cy="${num(points[i + 1])}" r="${r}"/>\n`
    svg += `</g>\n`
  }
  return `${svg}</svg>\n`
}

export function laserSvg(g: Geometry, points: Float64Array, s: Settings): string {
  const cut = cutPaths(g, points, s)
  const hairline = (colour: string) => `fill="none" stroke="${colour}" stroke-width="${HAIRLINE_MM}" stroke-linecap="round" stroke-linejoin="round"`
  let svg = header(s, false, 'Voronoi Studio cut lines')
  if (cut.delaunay.length) svg += `<g id="delaunay" ${hairline(LASER_DELAUNAY)}><path d="${segmentsPath(cut.delaunay)}"/></g>\n`
  if (cut.sites) {
    const { points: p, r } = cut.sites
    svg += `<g id="sites" ${hairline(LASER_SITES)}>\n`
    for (let i = 0; i < p.length; i += 2) svg += `<circle cx="${num(p[i])}" cy="${num(p[i + 1])}" r="${num(r)}"/>\n`
    svg += `</g>\n`
  }
  if (cut.outlines.length || cut.lines.length || cut.inner.length || cut.open.length) {
    svg += `<g id="cut-inner" ${hairline(LASER_RED)}>\n`
    for (const outline of cut.outlines) svg += `<path d="${outlinePath(outline)}"/>\n`
    if (cut.lines.length) svg += `<path d="${segmentsPath(cut.lines)}"/>\n`
    for (const r of cut.inner) svg += `${regionElement(r, '')}\n`
    if (cut.open.length) svg += `<path d="${cut.open.map(line => `M${line.map(([x, y]) => `${num(x)} ${num(y)}`).join('L')}`).join('')}"/>\n`
    svg += `</g>\n`
  }
  if (cut.outer.length) svg += `<g id="cut-outer" ${hairline(LASER_OUTLINE)}>${cut.outer.map(r => regionElement(r, '')).join('')}</g>\n`
  return `${svg}</svg>\n`
}
