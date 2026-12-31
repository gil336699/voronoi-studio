// Finds the separate things lying on a plain background in a picture, for the experiment Throw a handful. No page and
// no libraries: a smooth background is fitted to the picture, what differs from it is a thing, and things that touch are
// parted where they narrow. This file loads only when the experiment is opened.
export type Thing = { x: number; y: number; area: number } // centre and area, in pixels

// What stands out less than this from the background (0–255 a channel, over all three) is noise.
const FLOOR = 24
// A hand, or the edge of the paper: anything covering more of the picture than this isn't a thing to count.
const TOO_BIG = 0.12
// Two parts of a blob are two things when the neck between them is under this share of the smaller one's half-width.
const NECK = 0.72
export const MOST = 1500 // more than this is a patterned background, not things

export function findThings(rgba: Uint8ClampedArray, w: number, h: number): Thing[] {
  const n = w * h
  const contrast = differFromBackground(rgba, w, h)
  // First everything over the noise, then each blob again at a share of its own contrast, so a soft shadow round a dark
  // thing goes while a pale thing elsewhere stays. Specks far fainter than the rest are the table's.
  const found = new Uint8Array(n)
  for (let i = 0; i < n; i++) found[i] = contrast[i] > FLOOR ? 1 : 0
  const seen = blobs(found, w, h).filter(b => b.length >= 12).map(blob => {
    const levels = Array.from(blob, i => contrast[i]).sort((a, b) => a - b)
    return { blob, top: levels[Math.floor(levels.length * 0.7)] }
  })
  const tops = seen.map(b => b.top).sort((a, b) => a - b), usual = tops[Math.floor(tops.length * 0.8)] ?? 0
  const kept = new Uint8Array(n)
  for (const { blob, top } of seen) if (top > usual * 0.25) for (const i of blob) if (contrast[i] >= top * 0.5) kept[i] = 1
  // Small breaks, as in the relief of a coin, are closed.
  const mask = grow(grow(kept, w, h, 1, 1), w, h, 1, 0)
  // A shine on a coin, or the middle of a ring, belongs to it. The gap between coins that touch doesn't: it has several
  // things round it.
  const owner = part(mask, w, h).owner
  const gaps = mask.map(v => 1 - v)
  for (const gap of blobs(gaps, w, h)) {
    if (gap.length > n * 0.05 || gap.some(i => i % w === 0 || i % w === w - 1 || i < w || i >= n - w)) continue
    const round = new Set<number>()
    for (const i of gap) for (const j of [i - 1, i + 1, i - w, i + w]) if (mask[j]) round.add(owner(j))
    if (round.size === 1) for (const i of gap) mask[i] = 1
  }
  return part(mask, w, h).things
}

// How far each pixel is from a background that changes smoothly across the picture, as light on a table does. Each
// channel is a quadratic surface, fitted again and again without what stands out from it.
function differFromBackground(rgba: Uint8ClampedArray, w: number, h: number): Float32Array {
  const step = Math.max(1, Math.floor(Math.sqrt((w * h) / 3000)))
  const samples: { t: number[]; c: number[] }[] = []
  const terms = (x: number, y: number) => { const u = x / w - 0.5, v = y / h - 0.5; return [1, u, v, u * u, u * v, v * v] }
  for (let y = step >> 1; y < h; y += step) for (let x = step >> 1; x < w; x += step) {
    const i = (y * w + x) * 4
    samples.push({ t: terms(x, y), c: [rgba[i], rgba[i + 1], rgba[i + 2]] })
  }
  const middle = (values: number[]) => values.sort((a, b) => a - b)[values.length >> 1] ?? 0
  // The table is what the picture's edges show, even when things cover most of the rest.
  const rim = samples.filter(s => Math.max(Math.abs(s.t[1]), Math.abs(s.t[2])) > 0.42)
  let fit = [0, 1, 2].map(k => [middle(rim.map(s => s.c[k])), 0, 0, 0, 0, 0])
  const off = (s: { t: number[]; c: number[] }) => Math.hypot(...fit.map((f, k) => s.c[k] - f.reduce((sum, a, j) => sum + a * s.t[j], 0)))
  for (let round = 0; round < 14; round++) {
    const far = samples.map(off), limit = Math.max(9, 1.8 * middle(rim.map(off)))
    const near = samples.filter((_, i) => far[i] <= limit)
    if (near.length < 12) break
    // Straight surfaces first: a curved one could bend round the things before they've been left out.
    fit = [0, 1, 2].map(k => leastSquares(near.map(s => s.t), near.map(s => s.c[k]), round < 7 ? 3 : 6))
  }
  const raw = new Float32Array(w * h)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, u = x / w - 0.5, v = y / h - 0.5
    let sum = 0
    for (let k = 0; k < 3; k++) { const f = fit[k], d = rgba[i * 4 + k] - (f[0] + f[1] * u + f[2] * v + f[3] * u * u + f[4] * u * v + f[5] * v * v); sum += d * d }
    raw[i] = Math.sqrt(sum)
  }
  // The mean of each pixel and its neighbours, against camera noise.
  const out = new Float32Array(w * h)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let sum = 0, count = 0
    for (let j = Math.max(0, y - 1); j <= Math.min(h - 1, y + 1); j++) for (let i = Math.max(0, x - 1); i <= Math.min(w - 1, x + 1); i++) { sum += raw[j * w + i]; count++ }
    out[y * w + x] = sum / count
  }
  return out
}

// Spreads the pixels that are `value` by `by` pixels every way: 1 widens things, 0 narrows them again.
function grow(mask: Uint8Array, w: number, h: number, by: number, value: 0 | 1): Uint8Array {
  let from = mask
  for (const along of [1, w]) {
    const out = from.slice(), size = along === 1 ? w : h
    for (let i = 0; i < from.length; i++) if (from[i] === value) {
      const at = along === 1 ? i % w : Math.floor(i / w)
      for (let k = Math.max(-by, -at); k <= Math.min(by, size - 1 - at); k++) out[i + k * along] = value
    }
    from = out
  }
  return from
}

// The first `size` coefficients that fit best, the rest 0, by the normal equations.
function leastSquares(rows: number[][], values: number[], size: number): number[] {
  const m = Array.from({ length: size }, () => new Array<number>(size + 1).fill(0))
  rows.forEach((row, r) => { for (let i = 0; i < size; i++) { for (let j = 0; j < size; j++) m[i][j] += row[i] * row[j]; m[i][size] += row[i] * values[r] } })
  for (let i = 0; i < size; i++) {
    m[i][i] += 1e-6
    for (let r = 0; r < size; r++) { if (r === i) continue; const k = m[r][i] / m[i][i]; for (let c = i; c <= size; c++) m[r][c] -= k * m[i][c] }
  }
  return Array.from({ length: 6 }, (_, i) => (i < size ? m[i][size] / m[i][i] : 0))
}

// The groups of set pixels that share an edge.
function blobs(mask: Uint8Array, w: number, h: number): Int32Array[] {
  const seen = new Uint8Array(mask.length), queue = new Int32Array(mask.length), out: Int32Array[] = []
  for (let start = 0; start < mask.length; start++) {
    if (!mask[start] || seen[start]) continue
    let head = 0, tail = 0
    queue[tail++] = start; seen[start] = 1
    while (head < tail) {
      const i = queue[head++], x = i % w, y = (i - x) / w
      for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y > 0 ? i - w : -1, y < h - 1 ? i + w : -1]) if (j >= 0 && mask[j] && !seen[j]) { seen[j] = 1; queue[tail++] = j }
    }
    out.push(queue.slice(0, tail))
  }
  return out
}

// Parts things that touch. Each pixel's depth is its distance to the nearest edge. Going from the deepest pixels out,
// every peak starts a thing, and two that meet stay apart only if the neck where they meet is narrow against both.
function part(mask: Uint8Array, w: number, h: number): { things: Thing[]; owner: (i: number) => number } {
  const n = w * h, depth = new Uint16Array(n) // three for a step along, four for one across: close to true distance × 3
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : depth[y * w + x])
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (mask[y * w + x])
    depth[y * w + x] = Math.min(at(x - 1, y) + 3, at(x, y - 1) + 3, at(x - 1, y - 1) + 4, at(x + 1, y - 1) + 4)
  let deepest = 0
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) {
    const i = y * w + x
    if (!mask[i]) continue
    depth[i] = Math.min(depth[i], at(x + 1, y) + 3, at(x, y + 1) + 3, at(x + 1, y + 1) + 4, at(x - 1, y + 1) + 4)
    if (depth[i] > deepest) deepest = depth[i]
  }
  // Pixels sorted by depth, deepest first.
  const starts = new Int32Array(deepest + 2)
  for (let i = 0; i < n; i++) if (depth[i]) starts[deepest - depth[i] + 1]++
  for (let d = 0; d <= deepest; d++) starts[d + 1] += starts[d]
  const order = new Int32Array(starts[deepest + 1])
  for (let i = 0; i < n; i++) if (depth[i]) order[starts[deepest - depth[i]]++] = i

  const label = new Int32Array(n).fill(-1), parent: number[] = [], peak: number[] = []
  const root = (a: number) => { while (parent[a] !== a) a = parent[a] = parent[parent[a]]; return a }
  for (const i of order) {
    const x = i % w, y = (i - x) / w
    let mine = -1, deep = 0 // the thing of the deepest pixel beside this one, so each keeps its own rim
    const beside: number[] = []
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if ((!dx && !dy) || x + dx < 0 || x + dx >= w || y + dy < 0 || y + dy >= h) continue
      const j = i + dy * w + dx
      if (label[j] < 0) continue
      beside.push(label[j])
      if (depth[j] > deep) { deep = depth[j]; mine = label[j] }
    }
    for (const there of beside) {
      const a = root(mine), b = root(there)
      if (a === b) continue
      const [small, large] = peak[a] < peak[b] ? [a, b] : [b, a]
      // Meeting this deep, or a bump a pixel or so high: one thing.
      if (depth[i] >= NECK * peak[small] || peak[small] - depth[i] < 4) parent[small] = large
    }
    if (mine < 0) { mine = parent.length; parent.push(mine); peak.push(depth[i]) }
    label[i] = mine
  }
  const sums = new Map<number, { x: number; y: number; area: number; peak: number }>()
  for (const i of order) {
    const id = root(label[i]), s = sums.get(id) ?? { x: 0, y: 0, area: 0, peak: peak[id] }
    s.x += i % w; s.y += Math.floor(i / w); s.area++
    sums.set(id, s)
  }
  const whole = [...sums.values()].filter(s => s.area >= 12 && s.peak >= 5 && s.area < n * TOO_BIG)
  // Crumbs, and the scraps a shadow leaves, are far smaller than most of the things.
  const usual = whole.map(s => s.area).sort((a, b) => a - b)[whole.length >> 1] ?? 0
  const things = whole.filter(s => s.area > usual * 0.03).map(s => ({ x: s.x / s.area + 0.5, y: s.y / s.area + 0.5, area: s.area }))
  return { things, owner: i => root(label[i]) }
}

// Eases things that stayed about where they were toward their new places, so a shaky hand doesn't make every cell tremble.
export function steady(before: Thing[], now: Thing[], reach: number): Thing[] {
  if (before.length > 400) return now
  return now.map(t => {
    let near: Thing | null = null, d = reach
    for (const b of before) { const e = Math.hypot(b.x - t.x, b.y - t.y); if (e < d) { d = e; near = b } }
    return near ? { ...t, x: near.x + (t.x - near.x) * 0.4, y: near.y + (t.y - near.y) * 0.4 } : t
  })
}
