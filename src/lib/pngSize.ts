// The real size of a PNG. A canvas writes pixels without saying how big they are, so a 200 mm sheet opened in Illustrator
// or Word at 72 or 96 pixels per inch, up to four times too big. PNG's "pHYs" chunk says how many pixels there are to a
// metre. It goes before the picture data, and any the browser wrote is replaced.

let table: Uint32Array | null = null
export function crc32(bytes: Uint8Array): number {
  if (!table) {
    table = new Uint32Array(256)
    for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; table[n] = c >>> 0 }
  }
  let c = 0xffffffff
  for (const b of bytes) c = table[(c ^ b) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

function sizeChunk(dpi: number): Uint8Array<ArrayBuffer> {
  const chunk = new Uint8Array(21), view = new DataView(chunk.buffer), perMetre = Math.round(dpi / 0.0254)
  view.setUint32(0, 9)
  chunk.set([0x70, 0x48, 0x59, 0x73], 4) // pHYs
  view.setUint32(8, perMetre); view.setUint32(12, perMetre)
  chunk[16] = 1 // the unit is the metre
  view.setUint32(17, crc32(chunk.subarray(4, 17)))
  return chunk
}

export async function withPrintSize(png: Blob, dpi: number): Promise<Blob> {
  // Everything before the picture data is a few small chunks, so only the start of the file is read.
  const head = new Uint8Array(await png.slice(0, 65_536).arrayBuffer()), view = new DataView(head.buffer)
  const name = (at: number) => String.fromCharCode(...head.subarray(at + 4, at + 8))
  if (head.length < 33 || view.getUint32(0) !== 0x89504e47 || name(8) !== 'IHDR' || !(dpi > 0)) return png
  const kept: Uint8Array<ArrayBuffer>[] = []
  let at = 33
  while (at + 12 <= head.length && name(at) !== 'IDAT') {
    const end = at + 12 + view.getUint32(at)
    if (end > head.length) break // a chunk bigger than what was read: the rest is kept as it is
    if (name(at) !== 'pHYs') kept.push(head.slice(at, end))
    at = end
  }
  return new Blob([head.slice(0, 33), sizeChunk(dpi), ...kept, png.slice(at)], { type: 'image/png' })
}
