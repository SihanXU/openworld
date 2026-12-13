// Pictures as the art track handles them: a small RGBA raster, read from a PNG or from the engine's own pixel-art
// record (a character grid and a palette), measured, and enlarged for a judge to look at.

import { existsSync, readFileSync } from 'node:fs'
import { png, readPng } from '../../../tools/src/art/png.ts'

export interface Raster { w: number; h: number; rgba: Uint8Array }
export interface PixelArtJson { grid: string[]; palette: Record<string, string> }

export const loadPng = (path: string): Raster => readPng(path)
export const toPng = (r: Raster): Buffer => png(r.w, r.h, r.rgba)

/** The engine's pixel-art record as a raster ('.' and characters the palette does not name are clear). */
export function fromPixelArt(a: PixelArtJson): Raster {
  if (!Array.isArray(a?.grid) || typeof a.palette !== 'object' || !a.palette) throw new Error('not a pixel-art record: {grid: string[], palette: {char: "#rrggbb"}}')
  const h = a.grid.length, w = Math.max(0, ...a.grid.map((r) => [...String(r)].length))
  const rgba = new Uint8Array(w * h * 4)
  a.grid.forEach((row, y) => [...String(row)].forEach((c, x) => {
    const hex = a.palette[c]
    if (c === '.' || !/^#[0-9a-f]{6}$/i.test(hex ?? '')) return
    rgba.set([parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16), 255], (y * w + x) * 4)
  }))
  return { w, h, rgba }
}

/** A submitted picture: `<stem>.png` (8-bit RGBA), else `<stem>.json` (a pixel-art record). */
export function loadPicture(stem: string): { raster?: Raster; error?: string } {
  try {
    if (existsSync(`${stem}.png`)) return { raster: loadPng(`${stem}.png`) }
    if (existsSync(`${stem}.json`)) return { raster: fromPixelArt(JSON.parse(readFileSync(`${stem}.json`, 'utf8'))) }
    return { error: 'no picture was written' }
  } catch (err) {
    return { error: `the picture cannot be read: ${(err as Error).message}`.slice(0, 160) }
  }
}

const at = (r: Raster, i: number) => [r.rgba[i * 4], r.rgba[i * 4 + 1], r.rgba[i * 4 + 2], r.rgba[i * 4 + 3]] as const

export interface Measure {
  /** Pixels that are neither clear nor fully opaque. */
  soft: number
  opaque: number
  colours: number
  /** The largest 8-connected group of opaque pixels, as a share of them. */
  largest: number
}

export function measure(r: Raster): Measure {
  const n = r.w * r.h
  const solid = new Set<number>()
  const colours = new Set<number>()
  let soft = 0
  for (let i = 0; i < n; i++) {
    const [R, G, B, A] = at(r, i)
    if (A === 255) { solid.add(i); colours.add((R << 16) | (G << 8) | B) } else if (A !== 0) soft++
  }
  const left = new Set(solid)
  let largest = 0
  while (left.size) {
    const todo = [left.values().next().value as number]
    left.delete(todo[0])
    let size = 0
    while (todo.length) {
      const p = todo.pop()!
      size++
      const x = p % r.w, y = Math.floor(p / r.w)
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const X = x + dx, Y = y + dy
        if (X >= 0 && X < r.w && Y >= 0 && Y < r.h && left.delete(Y * r.w + X)) todo.push(Y * r.w + X)
      }
    }
    largest = Math.max(largest, size)
  }
  return { soft, opaque: solid.size, colours: colours.size, largest: solid.size ? largest / solid.size : 0 }
}

/** How much two pictures of one size share: the silhouettes' overlap (IoU), and the share of pixels alike in colour too. */
export function overlap(a: Raster, b: Raster): { silhouette: number; identical: number } {
  if (a.w !== b.w || a.h !== b.h) return { silhouette: 0, identical: 0 }
  let both = 0, either = 0, same = 0
  for (let i = 0; i < a.w * a.h; i++) {
    const p = at(a, i), q = at(b, i)
    const pa = p[3] === 255, qa = q[3] === 255
    if (pa && qa) both++
    if (pa || qa) either++
    if (pa === qa && (!pa || (p[0] === q[0] && p[1] === q[1] && p[2] === q[2]))) same++
  }
  return { silhouette: either ? both / either : 1, identical: same / (a.w * a.h) }
}

/** Enlarged by whole pixels on a flat ground, so a judge sees the pixels and the transparency. */
export function enlarge(r: Raster, scale: number, ground: [number, number, number] = [150, 150, 150], pad = 1): Raster {
  const W = (r.w + pad * 2) * scale, H = (r.h + pad * 2) * scale
  const rgba = new Uint8Array(W * H * 4)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const sx = Math.floor(x / scale) - pad, sy = Math.floor(y / scale) - pad
    const inside = sx >= 0 && sx < r.w && sy >= 0 && sy < r.h
    const [R, G, B, A] = inside ? at(r, sy * r.w + sx) : [0, 0, 0, 0]
    const k = A / 255
    rgba.set([Math.round(R * k + ground[0] * (1 - k)), Math.round(G * k + ground[1] * (1 - k)), Math.round(B * k + ground[2] * (1 - k)), 255], (y * W + x) * 4)
  }
  return { w: W, h: H, rgba }
}

/** Rasters of one height side by side. */
export function row(rs: Raster[]): Raster {
  const h = Math.max(0, ...rs.map((r) => r.h)), w = rs.reduce((n, r) => n + r.w, 0)
  const rgba = new Uint8Array(w * h * 4).fill(150)
  for (let i = 3; i < rgba.length; i += 4) rgba[i] = 255
  let x0 = 0
  for (const r of rs) {
    for (let y = 0; y < r.h; y++) rgba.set(r.rgba.subarray(y * r.w * 4, (y + 1) * r.w * 4), (y * w + x0) * 4)
    x0 += r.w
  }
  return { w, h, rgba }
}

// ---------------------------------------------------------------- pictures that are not hard-edged icons, and sets of pictures

/**
 * How a category of pictures is read. The icons are hard-edged (a pixel is clear or opaque, colours are exact). The
 * game's illustrated pictures are not: their edges are a little see-through and their tones run, so a pixel counts as
 * drawn from an alpha upward and colours are compared after each channel is divided by a step.
 */
export interface Reading { solid: number; quant: number }
export const HARD: Reading = { solid: 255, quant: 1 }

const keyAt = (r: Raster, i: number, q: number) => (Math.floor(r.rgba[i * 4] / q) << 16) | (Math.floor(r.rgba[i * 4 + 1] / q) << 8) | Math.floor(r.rgba[i * 4 + 2] / q)

export interface Census {
  /** Pixels at or above the reading's alpha. */
  drawn: number
  /** Pixels that are neither clear nor drawn. */
  faint: number
  colours: Set<number>
  /** The largest 8-connected group of drawn pixels, as a share of them. */
  largest: number
}

export function census(r: Raster, k: Reading = HARD): Census {
  const left = new Set<number>()
  const colours = new Set<number>()
  let faint = 0
  for (let i = 0; i < r.w * r.h; i++) {
    const a = r.rgba[i * 4 + 3]
    if (a >= k.solid) { left.add(i); colours.add(keyAt(r, i, k.quant)) } else if (a !== 0) faint++
  }
  const drawn = left.size
  let largest = 0
  while (left.size) {
    const todo = [left.values().next().value as number]
    left.delete(todo[0])
    let size = 0
    while (todo.length) {
      const p = todo.pop()!
      size++
      const x = p % r.w, y = Math.floor(p / r.w)
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const X = x + dx, Y = y + dy
        if (X >= 0 && X < r.w && Y >= 0 && Y < r.h && left.delete(Y * r.w + X)) todo.push(Y * r.w + X)
      }
    }
    largest = Math.max(largest, size)
  }
  return { drawn, faint, colours, largest: drawn ? largest / drawn : 0 }
}

/**
 * Two pictures of one size under a reading: the silhouettes' overlap (IoU), the share of the pixels drawn in either
 * that are drawn in both in the same colour (1 for a copy, however little of the frame is drawn), the pixels that differ.
 */
export function compare(a: Raster, b: Raster, k: Reading = HARD): { silhouette: number; same: number; differ: number } {
  const n = a.w * a.h
  if (a.w !== b.w || a.h !== b.h) return { silhouette: 0, same: 0, differ: Math.max(n, b.w * b.h) }
  let both = 0, either = 0, same = 0, differ = 0
  for (let i = 0; i < n; i++) {
    const pa = a.rgba[i * 4 + 3] >= k.solid, pb = b.rgba[i * 4 + 3] >= k.solid
    if (pa || pb) either++
    if (pa && pb) { both++; if (keyAt(a, i, k.quant) === keyAt(b, i, k.quant)) same++; else differ++ } else if (pa !== pb) differ++
  }
  return { silhouette: either ? both / either : 1, same: either ? same / either : 1, differ }
}

/** The share of a picture's drawn pixels whose colour is also drawn in one of the others: how far it keeps to their palette. */
export function sharedPalette(r: Raster, others: Raster[], k: Reading = HARD): number {
  const theirs = new Set<number>()
  for (const o of others) for (const c of census(o, k).colours) theirs.add(c)
  let drawn = 0, shared = 0
  for (let i = 0; i < r.w * r.h; i++) if (r.rgba[i * 4 + 3] >= k.solid) { drawn++; if (theirs.has(keyAt(r, i, k.quant))) shared++ }
  return drawn ? shared / drawn : 0
}

/** A frame cut out of a sheet. */
export function cut(r: Raster, x0: number, y0: number, w: number, h: number): Raster {
  if (x0 < 0 || y0 < 0 || x0 + w > r.w || y0 + h > r.h) throw new Error(`a ${w}x${h} frame at ${x0},${y0} is outside a ${r.w}x${r.h} sheet`)
  const rgba = new Uint8Array(w * h * 4)
  for (let y = 0; y < h; y++) rgba.set(r.rgba.subarray(((y0 + y) * r.w + x0) * 4, ((y0 + y) * r.w + x0 + w) * 4), y * w * 4)
  return { w, h, rgba }
}

/** A picture with every pixel moved by a function of its place (pixels sent outside are dropped). */
export function moved(r: Raster, to: (x: number, y: number) => [number, number]): Raster {
  const rgba = new Uint8Array(r.w * r.h * 4)
  for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) {
    const [X, Y] = to(x, y)
    if (X >= 0 && X < r.w && Y >= 0 && Y < r.h) rgba.set(r.rgba.subarray((y * r.w + x) * 4, (y * r.w + x) * 4 + 4), (Y * r.w + X) * 4)
  }
  return { ...r, rgba }
}

/** Rasters one above another, on the same flat ground as `row`. */
export function stack(rs: Raster[]): Raster {
  const w = Math.max(0, ...rs.map((r) => r.w)), h = rs.reduce((n, r) => n + r.h, 0)
  const rgba = new Uint8Array(w * h * 4).fill(150)
  for (let i = 3; i < rgba.length; i += 4) rgba[i] = 255
  let y0 = 0
  for (const r of rs) {
    for (let y = 0; y < r.h; y++) rgba.set(r.rgba.subarray(y * r.w * 4, (y + 1) * r.w * 4), ((y0 + y) * w) * 4)
    y0 += r.h
  }
  return { w, h, rgba }
}
