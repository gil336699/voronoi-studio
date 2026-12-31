// Project files: the settings plus the exact points, so hand edits survive. Files carry a schema name and
// version; older or partial files open with defaults for anything missing.
import { MAX_POINTS } from '../voronoi/seeding'
import type { Fitted } from './fitShape'
import { RANGES, sanitizeSettings, type Settings } from './settings'

export const SCHEMA = 'voronoi-studio/project'
// Version 2 added imported sheet shapes (settings.customShape), version 3 density pictures
// (settings.densityPicture), version 4 stretched cells (settings.stretch), version 5 veins
// (settings.veins, settings.veinLines) and version 6 stretch that follows a field (settings.stretchField).
// Older files open unchanged. The machine values for Ready to cut? (settings.kerf, smallestWeb, smallestFeature,
// 1.13.0) came without a new version: they don't change the design, so older apps open the same design and only
// drop those three numbers. A file from before them keeps the values in use, as New does, since they describe the
// laser and material (1.13.0–1.13.2 gave such files the defaults). `fitted` (1.15.1) came the same way: it's what an
// imported shape's border and cell count were lowered from, and older apps ignore it.
export const VERSION = 6
export const EXTENSION = '.voronoi.json'

// unmade: the points for these settings are still on their way from the worker, so these are the ones from before.
export type Design = { settings: Settings; points: Float64Array; handEdited: boolean; unmade?: boolean }
export type ProjectFile = { schema: typeof SCHEMA; version: number; app: string; savedAt: string; handEdited: boolean; settings: Settings; points: number[]; unmade?: boolean; fitted?: Omit<Fitted, 'shape'> }

export function serializeProject(design: Design, fitted: Fitted | null = null): string {
  // Only while the design still has the shape it's about.
  const about = fitted && fitted.shape === design.settings.customShape ? { border: fitted.border, cells: fitted.cells, more: fitted.more } : undefined
  const file: ProjectFile = {
    schema: SCHEMA, version: VERSION, app: 'Voronoi Studio', savedAt: new Date().toISOString(), handEdited: design.handEdited,
    settings: design.settings,
    // A micrometre is far finer than any cutter, and keeps files small.
    points: Array.from(design.points, v => Math.round(v * 1000) / 1000),
    // Only ever in the copy kept for a reload, so the pattern is made then; Save waits for it.
    unmade: design.unmade || undefined,
    fitted: about,
  }
  return JSON.stringify(file)
}

export class ProjectError extends Error {}

// machine: the machine values in use, kept for a file that has none of its own (without it, the defaults).
export function parseProject(text: string, machine?: Pick<Settings, 'kerf' | 'smallestWeb' | 'smallestFeature'>): Design & { fitted: Fitted | null } {
  let data: unknown
  try { data = JSON.parse(text) } catch { throw new ProjectError('This file is not a Voronoi Studio project: it is not valid JSON.') }
  if (!data || typeof data !== 'object') throw new ProjectError('This file is not a Voronoi Studio project.')
  const file = data as Partial<ProjectFile>
  if (file.schema !== SCHEMA) throw new ProjectError('This file is not a Voronoi Studio project: it has no Voronoi Studio schema.')
  if (typeof file.version !== 'number' || file.version > VERSION) {
    throw new ProjectError(`This project was saved by a newer Voronoi Studio (file version ${String(file.version)}). Update the app to open it.`)
  }
  const given = file.settings && typeof file.settings === 'object' ? (file.settings as object) : {}
  const kept = machine ? Object.fromEntries((['kerf', 'smallestWeb', 'smallestFeature'] as const).filter(k => !(k in given)).map(k => [k, machine[k]])) : {}
  const settings = sanitizeSettings({ ...given, ...kept })
  const raw = Array.isArray(file.points) ? file.points : []
  if (raw.length % 2 || raw.length / 2 > MAX_POINTS || !raw.every(v => typeof v === 'number' && Number.isFinite(v))) {
    throw new ProjectError('The points in this project are damaged, so it cannot be opened.')
  }
  // Points outside the sheet are pulled onto it.
  const points = Float64Array.from(raw as number[], (v, i) => Math.min(i % 2 ? settings.height : settings.width, Math.max(0, v)))
  return { settings, points, handEdited: file.handEdited === true, ...(file.unmade === true && { unmade: true }), fitted: readFitted(file.fitted, settings) }
}

// A damaged or missing one only means no note about lowered numbers.
function readFitted(raw: unknown, { customShape: shape }: Settings): Fitted | null {
  if (!shape || !raw || typeof raw !== 'object') return null
  const { border, cells, more } = raw as Record<string, unknown>
  const pair = (v: unknown, most: number) => {
    const { from, to } = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>
    return typeof from === 'number' && typeof to === 'number' && to >= 0 && from >= to && from <= most ? { from, to } : null
  }
  const b = pair(border, RANGES.border[1]), c = pair(cells, RANGES.count[1])
  return b && c ? { shape, border: b, cells: c, more: more === true } : null
}
