// The effects' own pictures, drawn by code on the pixel grid (docs/skill-shows.md §2): rings, sparks, cuts, smoke,
// flames, shards, spikes, circles on the ground and what flies — each a strip of frames in a look's five tones, made
// the first time it is asked for. Nothing here is smoothed: a shape is the pixels it covers at the world's own scale,
// and it fades by losing pixels (a dither), never by going soft.

import type Phaser from 'phaser'

/** A look's five tones, hottest first, and the sound a burst of it makes (the catalogue's sfx). */
export interface Look {
  hot: number
  light: number
  main: number
  deep: number
  dark: number
  sound: string
}

const look = (hot: number, light: number, main: number, deep: number, dark: number, sound: string): Look => ({ hot, light, main, deep, dark, sound })

export const LOOKS: Record<string, Look> = {
  necro: look(0xe8ffe0, 0xa6f29a, 0x4fc46a, 0x1f7a4a, 0x0d2f24, 'bone'),
  poison: look(0xf4ffc8, 0xc8f25a, 0x86c832, 0x4a7a1a, 0x1f3310, 'bubble'),
  hell: look(0xfff0b0, 0xffb347, 0xff4a2e, 0xa8141e, 0x3a060c, 'fire'),
  styx: look(0xd8fff0, 0x6ff2c8, 0x1fb89a, 0x0d5a5e, 0x041c24, 'spirit'),
  shadow: look(0xf0e8ff, 0xb9a4ff, 0x7a5cff, 0x3a2a8a, 0x120c2a, 'wind'),
  hex: look(0xfff0c0, 0xe0a8ff, 0xa45cff, 0x5a2a9a, 0x1c0c36, 'cast'),
  holy: look(0xffffff, 0xfff4b8, 0xffd24a, 0xc8861a, 0x5a3a0a, 'heal'),
  fire: look(0xfff6c8, 0xffd24a, 0xff7a1e, 0xc8281a, 0x4a0e08, 'fire'),
  frost: look(0xffffff, 0xc8f0ff, 0x6cc8ff, 0x2a78c8, 0x0e2a5a, 'ice'),
  storm: look(0xffffff, 0xe0f0ff, 0x8ac8ff, 0x5a6aff, 0x1a1c5a, 'thunder'),
  blood: look(0xffd8d0, 0xff7a6a, 0xd8222e, 0x8a0e1e, 0x2e040c, 'hit'),
  steel: look(0xffffff, 0xe6eef6, 0xb4c0d0, 0x6a7890, 0x2a3040, 'hit'),
  war: look(0xfff6d0, 0xffd870, 0xffa62a, 0xb85a12, 0x3e1c06, 'impact'),
  thorn: look(0xf0ffd0, 0xb8e87a, 0x6cb84a, 0x3a7a2a, 0x24180c, 'impact'),
  beast: look(0xfff4d8, 0xf0c888, 0xd09048, 0x8a5a26, 0x33200e, 'howl'),
  wind: look(0xffffff, 0xd8fff0, 0x8ae8c8, 0x3aa890, 0x0e4a40, 'wind'),
  earth: look(0xfff0d8, 0xe6c090, 0xb88858, 0x7a5432, 0x32200f, 'impact'),
  arcane: look(0xffffff, 0xecd2ff, 0xc07cff, 0x7a3ee0, 0x24105e, 'cast'),
  // a swordsman's: the edge's cold light; a Sacrificer's pain
  blade: look(0xffffff, 0xd2eaff, 0x74b0f0, 0x3562b4, 0x13224c, 'slash'),
  pain: look(0xffd0dc, 0xff7a9a, 0xd02a52, 0x7a1232, 0x26040f, 'hurt'),
  // a cleric's dark side: an Avenger's black flame; an Inquisitor's last days
  penance: look(0xff9aa8, 0xe04a6a, 0x8a2a8a, 0x3a1248, 0x0c0410, 'fire'),
  doom: look(0xfff0c0, 0xffc24a, 0xd8762a, 0x7a2a12, 0x1e0806, 'thunder'),
}

export const lookOf = (name: string | undefined): Look => LOOKS[name ?? ''] ?? LOOKS.arcane

/** A tone of a look by its number: 1 the hottest … 5 the darkest. */
export type Tone = 1 | 2 | 3 | 4 | 5
export const tone = (l: Look, t: number): number => [l.hot, l.light, l.main, l.deep, l.dark][Math.max(0, Math.min(4, Math.round(t) - 1))]

/** Sets a pixel of the frame being drawn: a tone of the look (or 0xRRGGBB when `raw`), an alpha. */
export type Px = (x: number, y: number, t: number, a?: number) => void

const css = (c: number, a = 1) => `rgba(${(c >> 16) & 255},${(c >> 8) & 255},${c & 255},${a})`

/** The same noise for the same place and frame, so a strip made twice is the same strip. */
export const hash = (x: number, y: number, s = 0): number => {
  let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0
  h = (h ^ (h >>> 13)) * 1274126177
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
/** The 4×4 ordered dither: true where a pixel of this cover (0–1) is kept. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
export const keep = (x: number, y: number, cover: number): boolean => cover >= 1 || (cover > 0 && (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16 < cover)

/**
 * A strip of frames, each `w`×`h`, drawn pixel by pixel in a look's tones and kept under a key: `<name>:<look>`; the
 * frames are the texture's frames 0…n−1.
 */
export function strip(scene: Phaser.Scene, name: string, lookName: string, w: number, h: number, frames: number, draw: (px: Px, f: number, k: number) => void): string {
  const key = `fx:${name}:${lookName}`
  if (scene.textures.exists(key)) return key
  const l = lookOf(lookName)
  const c = document.createElement('canvas')
  c.width = w * frames
  c.height = h
  const g = c.getContext('2d')!
  for (let f = 0; f < frames; f++) {
    const px: Px = (x, y, t, a = 1) => {
      x = Math.round(x)
      y = Math.round(y)
      if (x < 0 || y < 0 || x >= w || y >= h || t <= 0 || a <= 0) return
      g.clearRect(f * w + x, y, 1, 1)
      g.fillStyle = css(t > 5 ? t : tone(l, t), a)
      g.fillRect(f * w + x, y, 1, 1)
    }
    draw(px, f, frames > 1 ? f / (frames - 1) : 0)
  }
  const tex = scene.textures.addCanvas(key, c)!
  for (let f = 0; f < frames; f++) tex.add(f, 0, f * w, 0, w, h)
  return key
}

// ---------------------------------------------------------------- shapes

/** A ring growing to `r` (flattened on the ground when `flat`), thinning and breaking up as it goes. */
export function ringStrip(scene: Phaser.Scene, lookName: string, r: number, flat: boolean, frames = 8): { key: string; w: number; h: number; frames: number } {
  const ry = flat ? Math.max(2, Math.round(r * 0.5)) : r
  const w = r * 2 + 3, h = ry * 2 + 3
  const key = strip(scene, `ring${r}${flat ? 'f' : ''}`, lookName, w, h, frames, (px, f, k) => {
    const rad = Math.max(1.5, r * (0.25 + 0.75 * (1 - (1 - k) * (1 - k))))
    const thick = Math.max(0.9, (r > 20 ? 3.2 : 2.4) * (1 - k * 0.75))
    const cover = k < 0.5 ? 1 : 1 - (k - 0.5) * 1.7
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const dx = x - (w - 1) / 2, dy = ((y - (h - 1) / 2) * r) / ry
        const d = Math.hypot(dx, dy)
        const off = d - rad
        if (Math.abs(off) > thick / 2 + 0.5 || !keep(x, y, cover)) continue
        // the leading edge hot, the body the look's own, its inside trailing dark
        px(x, y, off > thick * 0.15 ? (k < 0.35 ? 1 : 2) : off > -thick * 0.25 ? 3 : 4)
      }
  })
  return { key, w, h, frames }
}

/** A blow landing: a star that opens into flying dashes. */
export function sparkStrip(scene: Phaser.Scene, lookName: string, size = 15): { key: string; w: number; h: number; frames: number } {
  const frames = 6
  const c = (size - 1) / 2
  const key = strip(scene, `spark${size}`, lookName, size, size, frames, (px, f) => {
    const arms: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]
    if (f === 0) {
      // a small bright diamond
      for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) if (Math.abs(x) + Math.abs(y) <= 2) px(c + x, c + y, Math.abs(x) + Math.abs(y) <= 1 ? 1 : 2)
      return
    }
    const reach = [0, 0.45, 0.75, 0.95, 1, 1][f] * c
    const len = [0, 0.55, 0.5, 0.36, 0.22, 0.1][f] * c
    arms.forEach(([ax, ay], i) => {
      const diag = i >= 4
      const m = diag ? 0.62 : 1
      for (let s = Math.max(0, reach - len); s <= reach; s += 0.5) {
        const head = s > reach - 1.2
        px(c + ax * s * m, c + ay * s * m, head ? (f < 3 ? 1 : 2) : f < 4 ? 3 : 4)
      }
    })
    if (f === 1) for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) px(c + x, c + y, 1)
  })
  return { key, w: size, h: size, frames }
}

/**
 * A cut: a crescent swept across the way one faces (drawn facing right, turned by quarter turns for the rest), its
 * head hot and its tail trailing off, then the whole arc thinning out.
 */
export function slashStrip(scene: Phaser.Scene, lookName: string, r: number, span = 150, frames = 7): { key: string; w: number; h: number; frames: number } {
  const size = r * 2 + 5
  const c = (size - 1) / 2
  const half = ((span / 2) * Math.PI) / 180
  const key = strip(scene, `slash${r}_${span}`, lookName, size, size, frames, (px, f) => {
    // the sweep runs over the first frames; the last ones hold the whole arc and thin it
    const sweep = Math.min(1, (f + 1) / (frames - 3))
    const fade = f <= frames - 4 ? 0 : (f - (frames - 4)) / 3
    const head = -half + sweep * 2 * half
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const dx = x - c, dy = y - c
        const a = Math.atan2(dy, dx)
        if (a < -half || a > head) continue
        const d = Math.hypot(dx, dy)
        // a crescent: thickest in the middle of the arc, a point at each end
        const along = 1 - Math.abs(a) / half
        const thick = (r * 0.34) * Math.pow(Math.max(0, along), 0.6) * (1 - fade * 0.7)
        const inner = r - thick
        if (d > r + 0.5 || d < inner) continue
        const behind = (head - a) / (2 * half)
        const cover = 1 - fade * 0.9 - Math.max(0, behind - 0.55) * 1.2
        if (!keep(x, y, cover)) continue
        const edge = (d - inner) / Math.max(1, thick)
        px(x, y, behind < 0.12 && fade === 0 ? 1 : edge > 0.62 ? (fade > 0.4 ? 3 : 2) : edge > 0.25 ? 3 : 4)
      }
  })
  return { key, w: size, h: size, frames }
}

/** Smoke or dust: a clump of round lobes swelling and thinning away (three tones: light, main, deep). */
export function puffStrip(scene: Phaser.Scene, lookName: string, r = 7, tones: [number, number, number] = [2, 3, 4]): { key: string; w: number; h: number; frames: number } {
  const frames = 7
  const size = r * 2 + 6
  const c = (size - 1) / 2
  const lobes = [[0, 0, 1], [-0.45, 0.15, 0.7], [0.5, 0.1, 0.65], [0.1, -0.5, 0.6], [-0.2, 0.45, 0.55]]
  const key = strip(scene, `puff${r}_${tones.join('')}`, lookName, size, size, frames, (px, f, k) => {
    const grow = 0.55 + 0.45 * Math.sqrt(k)
    // never a solid clump (that reads as a body): thin from the first, its rim thinner than its heart, thinning out as it ages
    const cover = k < 0.15 ? 0.92 : 0.92 - (k - 0.15) * 1.02
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        let inside = 0
        let lit = 0
        let near = 1
        for (const [lx, ly, lr] of lobes) {
          const ox = lx * r * grow, oy = ly * r * grow - k * 2
          const d = Math.hypot(x - c - ox, y - c - oy) / (lr * r * grow)
          if (d < 1) (inside = 1), (near = Math.min(near, d)), (lit = Math.max(lit, (oy - (y - c)) / (lr * r * grow) + 0.2 - d * 0.3))
        }
        if (!inside || !keep(x, y, cover * (near > 0.72 ? 0.55 : near > 0.45 ? 0.85 : 1))) continue
        px(x, y, lit > 0.45 ? tones[0] : lit > -0.1 ? tones[1] : tones[2])
      }
  })
  return { key, w: size, h: size, frames }
}

/** A tongue of flame, rising and curling: its heart hot, its edge the look's own. */
export function flameStrip(scene: Phaser.Scene, lookName: string, h = 14): { key: string; w: number; h: number; frames: number } {
  const frames = 6
  const w = Math.round(h * 0.75) | 1
  const key = strip(scene, `flame${h}`, lookName, w, h, frames, (px, f) => {
    for (let y = 0; y < h; y++) {
      const up = 1 - y / (h - 1)
      // a teardrop, its tip leaning one way then the other
      const sway = Math.sin(f * 1.3 + up * 3.2) * up * 1.6
      const half = (w / 2) * Math.pow(1 - up, 0.6) * (0.75 + 0.25 * Math.sin(f * 2.1 + y))
      for (let x = 0; x < w; x++) {
        const dx = Math.abs(x - (w - 1) / 2 - sway)
        if (dx > half) continue
        const core = dx / Math.max(0.6, half)
        px(x, y, up < 0.35 && core < 0.4 ? 1 : core < 0.55 && up < 0.7 ? 2 : up > 0.82 ? 4 : 3)
      }
    }
  })
  return { key, w, h, frames }
}

/** A crystal thrust up out of the ground: a faceted spike growing to its height, lit on one side. */
export function spikeStrip(scene: Phaser.Scene, lookName: string, h = 22, w = 11): { key: string; w: number; h: number; frames: number } {
  const frames = 5
  const key = strip(scene, `spike${h}_${w}`, lookName, w, h, frames, (px, f) => {
    const tall = Math.round(h * [0.35, 0.8, 1.06, 0.97, 1][f])
    for (let y = 0; y < Math.min(h, tall); y++) {
      const up = y / Math.max(1, tall - 1)
      const half = ((w - 1) / 2) * (1 - Math.pow(up, 1.25))
      const yy = h - 1 - y
      for (let x = 0; x < w; x++) {
        const dx = x - (w - 1) / 2
        if (Math.abs(dx) > half + 0.2) continue
        const edge = Math.abs(dx) > half - 0.9
        // the facet toward the light, the ridge down its middle, the side away from it
        px(x, yy, edge ? (dx < 0 ? 2 : 5) : dx < -0.4 ? (hash(x, y, 3) > 0.86 ? 1 : 2) : dx < 0.7 ? 1 : dx < half * 0.55 ? 3 : 4)
      }
    }
  })
  return { key, w, h, frames }
}

/** What a circle on the ground is made of, in its own space (a unit disc, turned by `turn`): the tone at a point, 0 for none. */
type Sigil = (u: number, v: number, d: number, a: number, px: number) => number

const band = (d: number, at: number, half: number) => Math.abs(d - at) <= half
/** The distance from a point to a segment of a star drawn through `n` points on the unit circle, joined every `step`. */
function starDist(u: number, v: number, n: number, step: number, r: number): number {
  let best = 9
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2 - Math.PI / 2, a1 = (((i + step) % n) / n) * Math.PI * 2 - Math.PI / 2
    const x0 = Math.cos(a0) * r, y0 = Math.sin(a0) * r, x1 = Math.cos(a1) * r, y1 = Math.sin(a1) * r
    const t = Math.max(0, Math.min(1, ((u - x0) * (x1 - x0) + (v - y0) * (y1 - y0)) / ((x1 - x0) ** 2 + (y1 - y0) ** 2)))
    best = Math.min(best, Math.hypot(u - x0 - (x1 - x0) * t, v - y0 - (y1 - y0) * t))
  }
  return best
}

export const SIGILS: Record<string, Sigil> = {
  // a summoner's: two rings, runes between them, a six-pointed star
  summon: (u, v, d, a, p) => (band(d, 0.96, p) ? 2 : band(d, 0.74, p * 0.8) ? 3 : d > 0.78 && d < 0.92 && Math.sin(a * 14) > 0.35 ? 3 : starDist(u, v, 6, 2, 0.72) < p * 0.8 ? 2 : band(d, 0.3, p * 0.7) ? 3 : 0),
  // a hex: a five-pointed star in a ring, teeth round its rim
  hex: (u, v, d, a, p) => (band(d, 0.94, p) ? 2 : starDist(u, v, 5, 2, 0.9) < p * 0.8 ? 3 : d > 0.96 && d < 1 && Math.sin(a * 10) > 0.2 ? 3 : band(d, 0.36, p * 0.7) ? 2 : 0),
  // a hallowed ground: a cross in a ring, rays between its arms
  holy: (u, v, d, a, p) => (band(d, 0.95, p) ? 1 : band(d, 0.82, p * 0.6) ? 3 : (Math.abs(u) < p * 1.2 || Math.abs(v) < p * 1.2) && d < 0.78 ? 2 : d > 0.3 && d < 0.7 && Math.abs(Math.sin(a * 4)) > 0.985 ? 3 : 0),
  // a trap's: a ring of teeth, a cross-hair
  trap: (u, v, d, a, p) => (band(d, 0.92, p) && Math.sin(a * 8) > -0.3 ? 2 : band(d, 0.5, p * 0.7) ? 3 : (Math.abs(u) < p || Math.abs(v) < p) && d > 0.5 && d < 0.92 ? 3 : 0),
  // a winter's: a six-armed flake, barbed
  frost: (u, v, d, a, p) => {
    const arm = Math.abs(Math.sin(a * 3))
    const barb = Math.abs(((d * 5) % 1) - 0.5) < 0.18 && arm < 0.42 && d > 0.3
    return band(d, 0.96, p) ? 2 : arm < p * 0.9 / Math.max(0.2, d) && d < 0.9 ? 1 : barb ? 3 : 0
  },
  // a storm's: three broken rings turning, a bolt's zigzag across
  storm: (u, v, d, a, p) => (band(d, 0.95, p) && Math.sin(a * 3) > -0.4 ? 1 : band(d, 0.7, p * 0.8) && Math.sin(a * 3 + 2) > -0.2 ? 3 : band(d, 0.42, p * 0.8) && Math.sin(a * 3 + 4) > 0 ? 2 : 0),
  // a fire's: a sun, its rays long and short by turns
  fire: (u, v, d, a, p) => (band(d, 0.5, p) ? 1 : d > 0.55 && d < (Math.sin(a * 8) > 0 ? 0.98 : 0.78) && Math.abs(Math.sin(a * 8)) > 0.8 ? 2 : band(d, 0.97, p * 0.7) ? 3 : 0),
  // a hunt's: a target's rings, four notches
  hunt: (u, v, d, a, p) => (band(d, 0.94, p) && Math.abs(Math.sin(a * 2)) > 0.25 ? 2 : band(d, 0.55, p * 0.8) ? 3 : d < p * 1.4 ? 1 : (Math.abs(u) < p || Math.abs(v) < p) && d > 0.7 ? 2 : 0),
  // a blade's: one clean ring, a second cut through
  blade: (u, v, d, a, p) => (band(d, 0.95, p * 0.8) ? 1 : band(d, 0.8, p * 0.5) && Math.sin(a * 2 + 0.6) > 0.2 ? 3 : 0),
  // the dead's: a ring of bones (dashes), an inner ring, a skull's three holes
  grave: (u, v, d, a, p) => (band(d, 0.94, p) && Math.sin(a * 12) > -0.2 ? 2 : band(d, 0.68, p * 0.8) ? 3 : starDist(u, v, 3, 1, 0.62) < p * 0.7 ? 4 : Math.hypot(u + 0.2, v + 0.08) < 0.11 || Math.hypot(u - 0.2, v + 0.08) < 0.11 || Math.hypot(u, v - 0.16) < 0.07 ? 2 : 0),
}

/** A circle on the ground of radius `r`, flattened, turning a step a frame. */
export function sigilStrip(scene: Phaser.Scene, lookName: string, pattern: string, r: number, frames = 8): { key: string; w: number; h: number; frames: number } {
  const ry = Math.round(r * 0.5)
  const w = r * 2 + 3, h = ry * 2 + 3
  const sig = SIGILS[pattern] ?? SIGILS.summon
  const key = strip(scene, `sigil_${pattern}${r}`, lookName, w, h, frames, (px, f) => {
    const turn = (f / frames) * (Math.PI * 2) / 6
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const u0 = (x - (w - 1) / 2) / r, v0 = (y - (h - 1) / 2) / ry
        const d = Math.hypot(u0, v0)
        if (d > 1.02) continue
        const u = u0 * Math.cos(turn) + v0 * Math.sin(turn), v = -u0 * Math.sin(turn) + v0 * Math.cos(turn)
        const t = sig(u, v, d, Math.atan2(v, u), 1.1 / r)
        if (t) px(x, y, t)
      }
  })
  return { key, w, h, frames }
}

/** A mark left on the ground: a scorch, a crack, a frost, a pool — an uneven patch, darker at its heart. */
export function decalStrip(scene: Phaser.Scene, lookName: string, kind: 'scorch' | 'crack' | 'pool' | 'frost' | 'water' | 'mirror', r: number): { key: string; w: number; h: number; frames: number } {
  const ry = Math.max(2, Math.round(r * (kind === 'water' ? 0.3 : kind === 'mirror' ? 0.45 : 0.55)))
  const w = r * 2 + 3, h = ry * 2 + 3
  const key = strip(scene, `decal_${kind}${r}`, lookName, w, h, 1, (px) => {
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const u = (x - (w - 1) / 2) / r, v = (y - (h - 1) / 2) / ry
        const d = Math.hypot(u, v)
        const a = Math.atan2(v, u)
        if (kind === 'crack') {
          // cracks running out from the middle, forking
          const ray = Math.abs(Math.sin(a * 3.5 + Math.sin(d * 9) * 0.5))
          if (d < 1 && ray < 0.1 + (1 - d) * 0.08 && hash(x, y, 1) > d * 0.5) px(x, y, d < 0.35 ? 5 : 4)
          continue
        }
        if (kind === 'mirror') {
          // still bright water with the sky held in it: a pale level sheet, its rim a line of light, glints lying along it
          if (d > 1) continue
          const glint = y % 2 === 0 && hash(Math.floor(x / 4), y, 7) > 0.72
          if (d > 0.9) px(x, y, 2, 0.9)
          else px(x, y, glint ? 1 : d < 0.5 ? 2 : 3, glint ? 0.9 : 0.4)
          continue
        }
        if (kind === 'water') {
          // a stretch of still dark water: level, its rim thinning out, short glints lying along it
          if (d > 1) continue
          const glint = y % 2 === 0 && hash(Math.floor(x / 3), y, 7) > 0.74
          if (d > 0.72) keep(x, y, (1 - d) * 3.2) && px(x, y, 5, 0.8)
          else px(x, y, glint ? (hash(x, y, 9) > 0.7 ? 2 : 3) : d < 0.45 ? 4 : 5, 0.86)
          continue
        }
        const edge = 0.78 + 0.22 * Math.sin(a * 5 + 1.7) * Math.sin(a * 3)
        if (d > edge) continue
        const k = d / edge
        if (kind === 'frost') px(x, y, hash(x, y, 2) > 0.9 ? 1 : k < 0.5 ? 2 : keep(x, y, 0.7) ? 3 : 0, 0.8)
        else if (kind === 'pool') px(x, y, k < 0.3 && hash(x, y, 4) > 0.8 ? 2 : k < 0.7 ? 4 : 5, 0.85)
        else px(x, y, k < 0.45 ? 5 : keep(x, y, 1.25 - k) ? 5 : 0, k < 0.45 ? 0.7 : 0.5)
      }
  })
  return { key, w, h, frames: 1 }
}

// ---------------------------------------------------------------- things drawn from a small picture

/** Small pictures, a row a line: a digit is a tone (1–5), a dot nothing. Pointing right where they fly. */
const ART: Record<string, string[]> = {
  arrow: ['.........2....', '55...333332...', '4555555555511.', '55...333332...', '.........2....'],
  // a heavy shaft, its head alight
  bolt: ['...........22.....', '55......3333221...', '455555555555511111', '55......3333221...', '...........22.....'],
  // a broad head, barbed
  broadhead: ['..........2.....', '.........22.....', '55....3332221...', '455555555551111.', '55....3332221...', '.........22.....', '..........2.....'],
  knife: ['......2222....', '555533311111..', '......2222....'],
  feather: ['....3322....', '.3332222211.', '444333222211', '.3332222211.', '....3322....'],
  bone: ['22......22', '2222222222', '.22222222.', '2222222222', '22......22'],
  needle: ['44333222211111'],
  spear: ['..............22......', '...........3322211....', '4444333333322221111111', '...........3322211....', '..............22......'],
  shard: ['....22......', '..3322211...', '443322211111', '..3322211...', '....22......'],
  orb: ['..333..', '.32223.', '3221123', '3211123', '3221123', '.32223.', '..333..'],
  skull: ['.22222.', '2222222', '2522252', '2522252', '2225222', '.22222.', '.2.2.2.'],
  cross: ['...22...', '...22...', '.222222.', '.222222.', '...22...', '...22...', '...22...', '...22...'],
  paw: ['.3..3..', '.3..3.3', '......3', '.3333..', '333333.', '333333.', '.3333..'],
  leaf: ['..33...', '.3223..', '322223.', '.32223.', '..333..'],
  chain: ['.333..333..333.', '3...33...33...3', '.333..333..333.'],
  eye: ['..33333..', '.3222223.', '322151223', '.3222223.', '..33333..'],
  wing: ['......2222....', '...22222222...', '.222222222222.', '2222222..2222.', '222222....22..', '2222.......2..', '22............'],
  note: ['..222', '..2.2', '..2.2', '222.2', '222..'],
  // a sight closing on its mark; a bird on the wing; a star; a net; a blade with its guard; a hammer; a flake; a drop
  reticle: ['...222...', '.22.2.22.', '.2..2..2.', '2.......2', '222.1.222', '2.......2', '.2..2..2.', '.22.2.22.', '...222...'],
  bird: ['2.......2', '22.....22', '.222.222.', '..22222..', '...212...'],
  star: ['..1..', '.121.', '12121', '.121.', '..1..'],
  net: ['3.3.3.3.3', '.3.3.3.3.', '3.3.3.3.3', '.3.3.3.3.', '3.3.3.3.3', '.3.3.3.3.', '3.3.3.3.3'],
  sword: ['....4..........', '....4.2222222..', '5555422222222211', '....4.2222222..', '....4..........'],
  hammer: ['.......2222', '.......2332', '44444442332', '44444442332', '.......2332', '.......2222'],
  snow: ['2.2.2', '.222.', '22122', '.222.', '2.2.2'],
  drop: ['.2.', '.2.', '232', '333', '.3.'],
  zap: ['...22', '..22.', '.2222', '..22.', '.22..', '22...'],
  thorn: ['..2....', '.232.2.', '2333232', '.232.2.', '..2....'],
  crown: ['2..2..2', '2.222.2', '2222222', '2323232', '2222222'],
  // a dead hand out of the ground (drawn standing: its wrist down); a claw's three cuts; a fang
  hand: ['2.2.2..', '2.2.2.2', '2.2.2.2', '2222222', '.22222.', '..222..', '..232..', '..232..'],
  claw: ['2........', '.22......', '...222...', '......221', '2........', '.22......', '...222...', '......221', '2........', '.22......', '...222...', '......221'],
  // a shield; a scale of judgement; a halo; a chain's shackle
  shield: ['2222222', '2333332', '2322232', '2322232', '2333332', '.23332.', '..232..', '...2...'],
  halo: ['.2222222.', '2.......2', '2.......2', '.2222222.'],
  shackle: ['.333.', '3...3', '3...3', '33333', '32223', '33333'],
  rune: ['2.2.2', '.222.', '2.2.2', '.2.2.', '22.22'],
}

/**
 * A gate: an arch of dressed stone on its plinths, horned at the shoulders, a mask at its crown, runes burning down its
 * posts. The `frame` is the stone alone, its mouth left clear; the `beyond` is what shows through the mouth — shut, a
 * slit of light widening (`open` frames), then the beyond itself turning (`loop` frames, one whole turn).
 */
export function gateStrip(scene: Phaser.Scene, lookName: string, w = 27, h = 36, part: 'frame' | 'beyond' = 'frame', open = 4, loop = 8): { key: string; w: number; h: number; frames: number; open: number } {
  const frames = open + loop
  const cx = (w - 1) / 2
  const crown = Math.round(h * 0.14)
  const R = cx - 1
  const post = Math.max(3, Math.round(w * 0.14))
  const r = R - post
  const ay = crown + R
  const plinth = Math.max(2, Math.round(h * 0.06))
  const outer = (x: number, y: number) => (y >= ay ? Math.abs(x - cx) <= R : Math.hypot(x - cx, y - ay) <= R + 0.3)
  const mouth = (x: number, y: number) => (y >= ay ? Math.abs(x - cx) <= r : Math.hypot(x - cx, y - ay) <= r + 0.2)
  const GLYPHS = ['101010111', '111101010', '010111010', '110011110', '011110011']
  const key = strip(scene, `gate_${part}${w}_${h}`, lookName, w, h, frames, (px, f) => {
    if (part === 'beyond') {
      const wide = f < open ? f / open : 1
      const phase = f < open ? 0 : ((f - open) / loop) * Math.PI * 2
      const sy = ay + (h - ay) * 0.3
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          if (!mouth(x, y)) continue
          const dx = x - cx
          const slit = r * Math.pow(wide, 1.4)
          if (Math.abs(dx) > slit + 0.2) {
            // the doors: dark, a seam where they meet, a stud here and there
            px(x, y, Math.abs(dx) < 0.6 || (y - ay + 400) % 16 === 3 ? 4 : (y - ay + 400) % 16 === 4 && Math.abs(Math.abs(dx) - r * 0.5) < 1 ? 3 : 5)
            continue
          }
          if (f < open) {
            // light through the slit: white at its heart, the look's own at its edges
            const k = Math.abs(dx) / Math.max(0.6, slit)
            px(x, y, k < 0.35 ? 1 : k < 0.7 ? 2 : 3)
            continue
          }
          // the beyond: arms of light turning about a heart low in the mouth, the dark between them
          const rr = Math.hypot(dx, (y - sy) * 0.85)
          const ang = Math.atan2(y - sy, dx)
          const arm = Math.sin(ang * 2 + rr * 0.42 - phase)
          const v = (1 - rr / (r * 1.3)) * 1.5 + arm * 0.5 + Math.max(0, (y - (h - 7)) / 7) * 0.5
          px(x, y, v > 1.6 ? 1 : v > 1.2 ? 2 : v > 0.72 ? 3 : v > 0.25 ? 4 : 5)
        }
      return
    }
    const stone = (x: number, y: number) => {
      if (mouth(x, y)) return false
      if (y >= h - plinth) return Math.abs(x - cx) <= R + 1
      return outer(x, y)
    }
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        if (!stone(x, y)) continue
        const dx = x - cx
        const edge = !stone(x - 1, y) || !stone(x + 1, y) || !stone(x, y - 1) || (y < h - 1 && !stone(x, y + 1))
        if (edge) {
          px(x, y, 5)
          continue
        }
        // courses of stone: level joints down the posts, joints toward the heart round the arch
        const joint = y >= ay ? (y - ay) % 7 === 6 : Math.abs(Math.sin(Math.atan2(y - ay, dx) * 7)) < 0.16
        const lit = dx < 0 ? x - (cx - R) <= 2 : x - (cx + r) <= 2
        px(x, y, joint ? 5 : y >= h - plinth ? 3 : lit ? 3 : 4)
      }
    // runes down the posts, burning by turns
    const col = Math.round(r + post / 2)
    for (const side of [-1, 1])
      for (let k = 0, y0 = ay + 2; y0 + 4 < h - plinth; k++, y0 += 9) {
        const g = GLYPHS[(k + (side > 0 ? 2 : 0)) % GLYPHS.length]
        const hot = (f + k * 2 + (side > 0 ? 1 : 0)) % 4 === 0
        for (let i = 0; i < 9; i++) if (g[i] === '1') px(Math.round(cx + side * col) - 1 + (i % 3), y0 + Math.floor(i / 3), hot ? 1 : 2)
      }
    // horns off the shoulders, curving up and out
    for (const side of [-1, 1]) {
      const bx = cx + side * Math.sin(0.62) * R, by = ay - Math.cos(0.62) * R
      const len = crown + 3
      for (let i = 0; i <= len * 2; i++) {
        const k = i / (len * 2)
        const hx = Math.round(bx + side * (k * len * 0.75 - k * k * len * 0.35)), hy = Math.round(by - k * len)
        const thick = k < 0.35 ? 2 : k < 0.7 ? 1 : 0
        for (let t = -thick; t <= 0; t++) px(hx + t * side, hy, k > 0.82 ? 2 : t === -thick || t === 0 ? 5 : 3)
      }
    }
    // the mask at the crown: a brow, two eyes that burn, teeth
    const my = Math.max(0, Math.round(ay - R) - 2)
    const MASK = ['.55555.', '5333335', '5313135', '5333335', '.53535.', '..555..']
    MASK.forEach((row, j) =>
      [...row].forEach((ch, i) => {
        if (ch === '.') return
        const eye = ch === '1'
        px(Math.round(cx) - 3 + i, my + j, eye ? (f % 3 === 0 ? 2 : 1) : Number(ch))
      }),
    )
  })
  return { key, w, h, frames, open }
}

/** A game's own small picture, under the name its shows ask for it by (rows as the pictures above: a digit a tone, a dot nothing). */
export function defineArt(name: string, rows: string[]): void {
  ART[name] = rows
}

/** One of the small pictures, in a look's tones. */
export function art(scene: Phaser.Scene, name: string, lookName: string): { key: string; w: number; h: number } {
  const rows = ART[name] ?? ART.orb
  const w = Math.max(...rows.map((r) => r.length)), h = rows.length
  const key = strip(scene, `art_${name}`, lookName, w, h, 1, (px) => rows.forEach((row, y) => [...row].forEach((ch, x) => ch !== '.' && px(x, y, Number(ch)))))
  return { key, w, h }
}

/** A square of one colour, for motes. */
export function dot(scene: Phaser.Scene): string {
  const key = 'fx:dot'
  if (scene.textures.exists(key)) return key
  const c = document.createElement('canvas')
  c.width = c.height = 2
  const g = c.getContext('2d')!
  g.fillStyle = '#fff'
  g.fillRect(0, 0, 2, 2)
  scene.textures.addCanvas(key, c)
  return key
}
