import { describe, expect, it } from 'vitest'
import { crc32, withPrintSize } from './pngSize'

const text = (s: string) => Uint8Array.from(s, c => c.charCodeAt(0))
function chunk(name: string, data: number[] | Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length), view = new DataView(out.buffer)
  view.setUint32(0, data.length); out.set(text(name), 4); out.set(data, 8)
  view.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)))
  return out
}
const start = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
const header = chunk('IHDR', [0, 0, 0, 1, 0, 0, 0, 1, 8, 0, 0, 0, 0]), data = chunk('IDAT', new Uint8Array(90_000).fill(7)), end = chunk('IEND', [])
const png = (...parts: Uint8Array[]) => new Blob([start, header, ...parts, data, end] as BlobPart[], { type: 'image/png' })

// Each chunk's name and data, checking every checksum on the way.
async function chunks(blob: Blob) {
  const bytes = new Uint8Array(await blob.arrayBuffer()), view = new DataView(bytes.buffer), out: [string, Uint8Array][] = []
  for (let at = 8; at < bytes.length;) {
    const size = view.getUint32(at)
    expect(view.getUint32(at + 8 + size)).toBe(crc32(bytes.subarray(at + 4, at + 8 + size)))
    out.push([String.fromCharCode(...bytes.subarray(at + 4, at + 8)), bytes.slice(at + 8, at + 8 + size)])
    at += 12 + size
  }
  return out
}
const perMetre = (d: Uint8Array) => { const v = new DataView(d.buffer); return [v.getUint32(0), v.getUint32(4), d[8]] }

describe('the real size of a PNG', () => {
  it('knows the checksum PNG uses', () => {
    expect(crc32(text('123456789'))).toBe(0xcbf43926)
    expect(crc32(text('IEND'))).toBe(0xae426082)
  })

  it('writes the pixels per metre before the picture, and leaves the rest alone', async () => {
    const colour = chunk('sRGB', [0]), before = await chunks(png(colour)), after = await chunks(await withPrintSize(png(colour), 300))
    expect(after.map(c => c[0])).toEqual(['IHDR', 'pHYs', 'sRGB', 'IDAT', 'IEND'])
    expect(perMetre(after[1][1])).toEqual([11811, 11811, 1])
    expect(after.filter(c => c[0] !== 'pHYs')).toEqual(before)
    expect(perMetre((await chunks(await withPrintSize(png(), 72)))[1][1])).toEqual([2835, 2835, 1])
  })

  it('replaces a size the browser wrote', async () => {
    const after = await chunks(await withPrintSize(png(chunk('pHYs', [0, 0, 11, 19, 0, 0, 11, 19, 1]), chunk('sRGB', [0])), 300))
    expect(after.map(c => c[0])).toEqual(['IHDR', 'pHYs', 'sRGB', 'IDAT', 'IEND'])
    expect(perMetre(after[1][1])[0]).toBe(11811)
  })

  it('leaves anything that is not a PNG as it was', async () => {
    const jpeg = new Blob([Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, ...new Array(60).fill(1)])])
    expect(await withPrintSize(jpeg, 300)).toBe(jpeg)
  })
})
