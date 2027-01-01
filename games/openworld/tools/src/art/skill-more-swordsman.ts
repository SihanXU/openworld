// More of the swordsman's icons (2026-12-25): the eleven active skills added to its trees — two of the first tree
// (the katana's steel, a pale blue edge light), two of each path and one of each third: the Sword Saint's and Sword
// Heart's (silver, the moon's ivory, a cold blue), the Sacrificer's and the Mad Martyr's (crimson and black), the
// Spellblade's and the Nightbreaker's (each element's own on an edge: fire, ice, lightning). 64x64, drawn by code in
// the look of the swordsman's other icons (skill-swordsman.ts): one bold emblem, a dark outline, three or four tones a
// colour, a bright accent.
//
//   npx tsx games/openworld/tools/src/art/skill-more-swordsman.ts

import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { OUT } from './png.ts'
import { Raster, writeAtlas, type Palette } from './raster.ts'

const PAL: Palette = {
  k: [40, 18, 14, 255],
  s1: [78, 84, 100, 255], s2: [138, 146, 162, 255], s3: [198, 205, 216, 255], s4: [246, 248, 252, 255],
  g1: [146, 92, 28, 255], g2: [212, 150, 50, 255], g3: [250, 208, 98, 255],
  r1: [116, 28, 30, 255], r2: [188, 50, 44, 255], r3: [234, 98, 72, 255],
  c1: [74, 10, 24, 255], c2: [140, 20, 44, 255], c3: [204, 58, 80, 255],
  b1: [24, 22, 32, 255], b2: [52, 50, 66, 255], b3: [92, 92, 112, 255],
  e1: [70, 110, 160, 255], e2: [140, 190, 230, 255], e3: [220, 240, 255, 255],
  t1: [36, 116, 116, 255], t2: [78, 178, 168, 255], t3: [160, 232, 214, 255],
  o1: [176, 164, 130, 255], o2: [222, 212, 178, 255], o3: [250, 246, 228, 255],
  v1: [56, 28, 86, 255], v2: [106, 58, 148, 255], v3: [168, 108, 210, 255], v4: [226, 192, 252, 255],
  h1: [40, 30, 70, 255], h2: [100, 90, 150, 255],
  m1: [86, 86, 94, 255], m2: [136, 136, 146, 255], m3: [188, 188, 198, 255],
  f1: [200, 96, 28, 255], f2: [244, 142, 40, 255], f3: [255, 196, 76, 255], f4: [255, 242, 172, 255],
  y1: [168, 120, 20, 255], y2: [240, 200, 56, 255], y3: [255, 246, 168, 255],
  // a blossom's pink
  q1: [176, 70, 104, 255], q2: [240, 136, 164, 255], q3: [255, 212, 224, 255],
}

const S = 64
type P = [number, number]
type Ramp = [string, string, string, string?]
const EDGE: Ramp = ['s1', 's3', 'e3', 's4']
const ICE: Ramp = ['e1', 'e2', 'e3', 's4']
const FIRE: Ramp = ['r2', 'f2', 'f3', 'f4']
const BOLT: Ramp = ['y1', 'y2', 'y3', 's4']

const thick = (r: Raster, a: P, b: P, c: string, w: number) => r.line(a[0], a[1], b[0], b[1], c, w)

function ball(r: Raster, cx: number, cy: number, rad: number, ramp: Ramp): void {
  r.ellipse(cx, cy, rad, rad, ramp[0])
  r.ellipse(cx - rad * 0.12, cy - rad * 0.12, rad * 0.82, rad * 0.82, ramp[1])
  r.ellipse(cx - rad * 0.3, cy - rad * 0.3, rad * 0.5, rad * 0.5, ramp[2])
  if (ramp[3]) r.ellipse(cx - rad * 0.42, cy - rad * 0.42, Math.max(1, rad * 0.18), Math.max(1, rad * 0.18), ramp[3])
}

function arc(r: Raster, cx: number, cy: number, rad: number, a0: number, a1: number, c: string, w = 1): void {
  const steps = Math.max(8, Math.ceil(Math.abs(a1 - a0) * rad * 0.05))
  let prev: P | undefined
  for (let i = 0; i <= steps; i++) {
    const a = ((a0 + ((a1 - a0) * i) / steps) * Math.PI) / 180
    const p: P = [cx + Math.cos(a) * rad, cy + Math.sin(a) * rad]
    if (prev) thick(r, prev, p, c, w)
    prev = p
  }
}

function sparkle(r: Raster, x: number, y: number, s: number, c: string, core = c): void {
  r.line(x - s, y, x + s, y, c)
  r.line(x, y - s, x, y + s, c)
  r.set(x, y, core)
}

function drop(r: Raster, x: number, y: number, s: number, ramp: Ramp): void {
  r.ellipse(x, y, s, s * 1.2, ramp[0])
  r.ellipse(x - s * 0.15, y, s * 0.75, s, ramp[1])
  r.poly([[x - s * 0.6, y - s * 0.5], [x, y - s * 2.4], [x + s * 0.6, y - s * 0.5]], ramp[1])
  r.set(x - s * 0.35, y - s * 0.3, ramp[2])
}

function curve(pts: P[], steps = 6): P[] {
  const out: P[] = []
  for (let i = 0; i + 1 < pts.length; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)]
    for (let s = 0; s < steps; s++) {
      const t = s / steps
      const t2 = t * t, t3 = t2 * t
      out.push([
        0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
      ])
    }
  }
  out.push(pts[pts.length - 1])
  return out
}

/** A katana: a narrow blade from the guard to the point, its edge lit, a round guard, a wrapped grip and a pommel. */
function katana(r: Raster, hilt: P, tip: P, h = 2.4, ramp: Ramp = EDGE, guard = 'g2', wrap: [string, string] = ['h1', 'h2']): void {
  const len = Math.hypot(tip[0] - hilt[0], tip[1] - hilt[1])
  const d: P = [(tip[0] - hilt[0]) / len, (tip[1] - hilt[1]) / len]
  const n: P = [-d[1], d[0]]
  const at = (t: number, o: number): P => [hilt[0] + d[0] * t + n[0] * o, hilt[1] + d[1] * t + n[1] * o]
  r.poly([at(0, h), at(len - h * 3, h), tip, at(len - h * 1.2, -h * 0.6), at(0, -h * 0.8)], ramp[1])
  thick(r, at(1, h * 0.7), at(len - h * 3.2, h * 0.7), ramp[0], 1)
  thick(r, at(1, -h * 0.3), at(len - h * 1.6, -h * 0.3), ramp[2], 1)
  if (ramp[3]) r.set(tip[0] - d[0], tip[1] - d[1], ramp[3])
  r.ellipse(hilt[0], hilt[1], h + 2.2, h + 2.2, guard)
  const grip = 11
  for (let i = 1; i <= grip; i++) {
    const p = at(-i, 0)
    r.rect(p[0] - 1.2, p[1] - 1.2, 3, 3, i % 3 === 0 ? wrap[1] : wrap[0])
  }
  const end = at(-grip - 1, 0)
  r.ellipse(end[0], end[1], 1.8, 1.8, guard)
}

/** A cut of light through the air: a crescent along an arc, thick in its middle and thin at its ends (`fat`: how thick). */
function slash(r: Raster, cx: number, cy: number, rad: number, a0: number, a1: number, ramp: Ramp = ICE, fat = 1): void {
  const steps = 24
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const a = ((a0 + (a1 - a0) * t) * Math.PI) / 180
    const w = (1 + Math.sin(t * Math.PI) * 4) * fat
    r.ellipse(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad, w, w, ramp[0])
  }
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const a = ((a0 + (a1 - a0) * t) * Math.PI) / 180
    const w = Math.sin(t * Math.PI) * 2.6 * fat
    r.ellipse(cx + Math.cos(a) * (rad - 1), cy + Math.sin(a) * (rad - 1), w, w, ramp[1])
  }
  arc(r, cx, cy, rad - 1.5, a0 + (a1 - a0) * 0.2, a0 + (a1 - a0) * 0.8, ramp[2], 1)
  if (ramp[3]) arc(r, cx, cy, rad - 1.5, a0 + (a1 - a0) * 0.42, a0 + (a1 - a0) * 0.58, ramp[3], 1)
}

/** A figure's silhouette (a cloak and its head) in one ramp: dark, body, a rim of light. */
function figure(r: Raster, cx: number, top: number, h: number, ramp: Ramp): void {
  const w = h * 0.36
  r.poly([[cx - w, top + h], [cx - w * 0.7, top + h * 0.3], [cx + w * 0.7, top + h * 0.3], [cx + w, top + h]], ramp[0])
  r.ellipse(cx, top + h * 0.16, h * 0.15, h * 0.16, ramp[0])
  r.poly([[cx - w * 0.8, top + h], [cx - w * 0.55, top + h * 0.35], [cx - w * 0.1, top + h * 0.32], [cx - w * 0.25, top + h]], ramp[1])
  r.ellipse(cx - h * 0.04, top + h * 0.14, h * 0.09, h * 0.1, ramp[1])
  r.line(cx - w * 0.68, top + h * 0.34, cx - w * 0.95, top + h - 1, ramp[2])
}

/** A moon not full: a ball with a bite taken out of it (the bite's middle so far from the moon's). */
function moon(r: Raster, cx: number, cy: number, rad: number, bite: P, biteRad: number, ramp: Ramp): void {
  ball(r, cx, cy, rad, ramp)
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) if (Math.hypot(x - cx - bite[0], y - cy - bite[1]) <= biteRad) r.set(x, y, null)
}

/** A crystal of ice stood up out of the ground: a lit face, a dark face, its point white. */
function crystal(r: Raster, x: number, base: number, h: number, w: number, lean = 0): void {
  const top: P = [x + lean, base - h]
  r.poly([[x - w, base], top, [x + w, base]], 'e2')
  r.poly([[x - w, base], top, [x - w * 0.15, base]], 'e3')
  r.poly([[x + w * 0.35, base], top, [x + w, base]], 'e1')
  r.line(top[0], top[1], top[0] - lean * 0.2, top[1] + Math.min(4, h * 0.25), 's4')
}

const out: Record<string, Raster> = {}
const icon = (id: string, draw: (r: Raster) => void) => {
  const r = new Raster(S, S)
  draw(r)
  out[id] = r
}

// ================================================================ the first tree: steel, an edge's light

// Deflect: the blade held across one, a blow come in on it and thrown off — the spark where they met
icon('deflect', (r) => {
  // the blow: an axe's edge come down from the upper right — and the way it was sent, up and off
  thick(r, [62, 2], [44, 24], 'm1', 5)
  thick(r, [61, 2], [44, 23], 'm3', 1)
  r.poly([[47, 14], [56, 26], [46, 30], [40, 24]], 'm2')
  r.poly([[42, 24], [47, 28], [46, 30], [40, 24]], 'm3')
  r.outline('k')
  const off = curve([[32, 24], [24, 20], [16, 12], [12, 2]])
  for (let i = 0; i + 1 < off.length; i += 2) thick(r, off[i], off[i + 1], 'e2', 2)
  katana(r, [10, 56], [56, 24], 3.2)
  r.outline('k')
  // where they met
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4
    const len = i % 2 ? 6 : 10
    r.line(38, 31, 38 + Math.cos(a) * len, 31 + Math.sin(a) * len, i % 2 ? 'f3' : 'f4')
  }
  r.ellipse(38, 31, 2.4, 2.4, 'f4')
  r.set(38, 31, 's4')
})

// Withdrawing Cut: the cut left hanging where one stood, flying on; oneself sprung back from it
icon('withdrawing-cut', (r) => {
  slash(r, 40, 34, 27, 118, 242, ICE, 1.15)
  r.outline('k')
  figure(r, 49, 20, 40, ['b2', 'b3', 'm2'])
  r.outline('k')
  // the spring back: the air drawn after one
  for (const [y, x, len] of [[14, 30, 10], [8, 40, 12], [58, 22, 12]] as const) thick(r, [x, y], [x + len, y], 't2', 2)
  r.outline('k')
})

// ================================================================ the Sword Saint: silver, the moon's ivory, a cold blue

// Lingering Moon: a late moon, the cut already through it; the blade is back in its sheath
icon('lingering-moon', (r) => {
  moon(r, 32, 24, 22, [10, -7], 19, ['o1', 'o2', 'o3'])
  r.outline('k')
  // the sheath, the blade home in it
  r.rect(6, 53, 38, 6, 'b2')
  r.rect(6, 53, 38, 2, 'b3')
  r.rect(6, 53, 3, 6, 'g2')
  r.ellipse(46, 56, 3.4, 4.6, 'g2')
  for (let i = 0; i < 4; i++) r.rect(50 + i * 3, 54, 3, 4, i % 2 ? 'h2' : 'h1')
  r.ellipse(62, 56, 1.6, 2, 'g2')
  r.outline('k')
  // the cut: a hair of light, standing in the air
  thick(r, [4, 44], [60, 6], 'e2', 3)
  thick(r, [4, 44], [60, 6], 's4', 1)
  r.outline('k')
})

// Kamaitachi: three sickles of wind thrown side by side
icon('kamaitachi', (r) => {
  for (const [y, x, len] of [[6, 2, 14], [32, 2, 12], [58, 2, 14], [20, 6, 8], [44, 6, 8]] as const) thick(r, [x, y], [x + len, y], 't2', 2)
  r.outline('k')
  for (const [cx, cy, a0, a1] of [[20, 20, -82, 22], [20, 46, -22, 82], [28, 33, -58, 58]] as const) {
    slash(r, cx, cy, 18, a0, a1, ['t1', 't3', 'e3', 's4'], 0.85)
    r.outline('k')
  }
})

// Setsugekka: snow, moon and flower, and the blade across all three
icon('setsugekka', (r) => {
  ball(r, 33, 26, 21, ['o1', 'o2', 'o3'])
  r.outline('k')
  katana(r, [6, 58], [58, 12], 2.4)
  r.outline('k')
  // snow: a flake of six arms
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 + Math.PI / 6
    const tip: P = [13 + Math.cos(a) * 9, 14 + Math.sin(a) * 9]
    thick(r, [13, 14], tip, 'e2', 2)
    r.line(13, 14, tip[0], tip[1], 'e3')
    for (const side of [-1, 1]) r.line(13 + Math.cos(a) * 5, 14 + Math.sin(a) * 5, 13 + Math.cos(a + side * 0.7) * 8, 14 + Math.sin(a + side * 0.7) * 8, 'e3')
  }
  r.set(13, 14, 's4')
  // flower: five petals
  for (let i = 0; i < 5; i++) {
    const a = (i * 2 * Math.PI) / 5 - Math.PI / 2
    const x = 50 + Math.cos(a) * 6.5, y = 49 + Math.sin(a) * 6.5
    r.ellipse(x, y, 4.6, 4.6, 'q1')
    r.ellipse(x, y, 3.6, 3.6, 'q2')
    r.ellipse(x - 0.8, y - 0.8, 1.6, 1.6, 'q3')
  }
  r.ellipse(50, 49, 2.2, 2.2, 'f3')
  r.set(50, 49, 'f4')
  r.outline('k')
})

// ================================================================ the Sacrificer: crimson and black

// Blood Lance: one's own blood drawn out into a lance
icon('blood-lance', (r) => {
  const butt: P = [6, 58], tip: P = [59, 5]
  const len = Math.hypot(tip[0] - butt[0], tip[1] - butt[1])
  const d: P = [(tip[0] - butt[0]) / len, (tip[1] - butt[1]) / len]
  const n: P = [-d[1], d[0]]
  const at = (t: number, o: number): P => [butt[0] + d[0] * t + n[0] * o, butt[1] + d[1] * t + n[1] * o]
  // the shaft, the head's shoulders, the point
  r.poly([at(0, 2), at(len * 0.58, 3.6), at(len * 0.64, 9), tip, at(len * 0.64, -9), at(len * 0.58, -3.6), at(0, -2)], 'c2')
  r.poly([at(2, 0.6), at(len * 0.6, 1.8), at(len * 0.66, 6.4), tip, at(len * 0.7, 0)], 'c3')
  r.poly([at(len * 0.68, 3.4), tip, at(len * 0.74, 0.6)], 'r3')
  r.poly([at(len * 0.6, -3.6), at(len * 0.64, -9), at(len * 0.74, -5)], 'c1')
  // the blood still winding into it
  for (let i = 0; i < 4; i++) {
    const t = 8 + i * 10
    thick(r, at(t, 4.4), at(t + 5, -4.4), 'c1', 2)
    thick(r, at(t + 2, 4.4), at(t + 7, -4.4), 'r3', 1)
  }
  thick(r, at(len - 7, 0), at(len - 2, 0), 'f4', 1)
  r.outline('k')
  for (const [x, y, s] of [[30, 54, 3], [44, 46, 2.4], [52, 34, 2], [14, 30, 2.2]] as const) drop(r, x, y, s, ['c1', 'c2', 'c3'])
  r.outline('k')
})

// Exsanguinate: their blood torn out of them, every thread of it come to the blade
icon('exsanguinate', (r) => {
  const threads: P[][] = [
    [[3, 8], [14, 12], [20, 22], [30, 26]],
    [[61, 8], [50, 12], [44, 22], [34, 26]],
    [[3, 50], [12, 40], [22, 40], [30, 34]],
    [[61, 50], [52, 40], [42, 40], [34, 34]],
  ]
  for (const pts of threads) {
    const c = curve(pts)
    for (let i = 0; i + 1 < c.length; i++) thick(r, c[i], c[i + 1], 'c2', 3)
    for (let i = 0; i + 1 < c.length; i++) r.line(c[i][0], c[i][1] - 1, c[i + 1][0], c[i + 1][1] - 1, 'c3')
    ball(r, pts[0][0] + (pts[0][0] < 32 ? 2 : -2), pts[0][1], 3.4, ['c1', 'c2', 'c3'])
  }
  r.outline('k')
  katana(r, [32, 56], [32, 4], 3)
  r.outline('k')
  for (const [x, y] of [[24, 46], [40, 46]] as const) drop(r, x, y, 2, ['c1', 'c2', 'c3'])
  r.outline('k')
})

// Blood Moon: a red moon, and what falls from it
icon('blood-moon', (r) => {
  ball(r, 32, 22, 20, ['c1', 'c2', 'c3'])
  for (const [x, y, s] of [[25, 16, 4], [40, 26, 5], [29, 32, 3], [41, 12, 2.4]] as const) {
    r.ellipse(x, y, s, s * 0.8, 'c1')
    r.ellipse(x + 0.6, y + 0.8, s * 0.7, s * 0.5, 'c2')
  }
  arc(r, 32, 22, 19, 200, 290, 'r3', 1)
  r.outline('k')
  // blades of blood, falling
  for (const [x, y, h] of [[12, 40, 16], [32, 46, 16], [52, 40, 16], [22, 50, 11], [42, 50, 11]] as const) {
    r.poly([[x, y - 2], [x + 3.4, y + 4], [x, y + h], [x - 3.4, y + 4]], 'r2')
    r.poly([[x, y - 1], [x + 0.6, y + 4], [x, y + h - 2], [x - 2.4, y + 4]], 'r3')
    r.line(x - 1, y + 2, x - 1, y + 5, 'f4')
  }
  r.outline('k')
})

// ================================================================ the Spellblade: each element on an edge

// Prismatic Wave: three cuts thrown one after another — fire first, then ice, then lightning
icon('prismatic-wave', (r) => {
  for (const [cx, ramp] of [[-2, BOLT], [16, ICE], [34, FIRE]] as [number, Ramp][]) {
    slash(r, cx, 32, 25, -62, 62, ramp, 1.05)
    r.outline('k')
  }
  for (const [x, y, c] of [[54, 8, 'f3'], [58, 56, 'f3'], [38, 4, 'e3'], [20, 60, 'y3']] as const) sparkle(r, x, y, 2, c, 's4')
})

// Frost Furrow: the edge dragged along the ground, and a furrow of ice thrown up after it
icon('frost-furrow', (r) => {
  // the frozen ground under it
  r.poly([[2, 60], [10, 52], [62, 52], [58, 60]], 'e1')
  r.poly([[8, 56], [12, 53], [60, 53], [58, 56]], 'e2')
  crystal(r, 14, 53, 14, 5, 2)
  crystal(r, 50, 53, 20, 6, 4)
  crystal(r, 26, 53, 26, 7, 3)
  crystal(r, 39, 53, 36, 8, 5)
  r.outline('k')
  // the blade, low, its point down the furrow
  katana(r, [14, 44], [60, 58], 2.2)
  r.outline('k')
  for (const [x, y] of [[8, 16], [54, 12], [22, 8]] as const) sparkle(r, x, y, 2, 'e3', 's4')
})

// Dawnbreak: the night cut along its horizon, and the sun through it in three colours
icon('dawnbreak', (r) => {
  // the rays: fire, ice, lightning by turns
  const rays: Ramp[] = [FIRE, ICE, BOLT]
  for (let i = 0; i < 7; i++) {
    const a = Math.PI + ((i + 0.5) * Math.PI) / 7
    const ramp = rays[i % 3]
    const from: P = [32 + Math.cos(a) * 19, 40 + Math.sin(a) * 19]
    const to: P = [32 + Math.cos(a) * 34, 40 + Math.sin(a) * 34]
    const side: P = [-Math.sin(a) * 3.4, Math.cos(a) * 3.4]
    r.poly([[from[0] - side[0], from[1] - side[1]], to, [from[0] + side[0], from[1] + side[1]]], ramp[1])
    r.line(from[0], from[1], to[0], to[1], ramp[2])
  }
  r.outline('k')
  // the sun, half risen
  ball(r, 32, 40, 16, ['f1', 'f2', 'f3', 'f4'])
  for (let y = 41; y < S; y++) for (let x = 0; x < S; x++) r.set(x, y, null)
  r.outline('k')
  // the night under the cut, and what the three lights lay on it
  r.poly([[4, 46], [60, 46], [54, 60], [10, 60]], 'h1')
  for (const [y, x0, x1, c] of [[49, 22, 42, 'f3'], [53, 16, 34, 'e2'], [53, 38, 48, 'y2'], [57, 26, 40, 'h2']] as const) thick(r, [x0, y], [x1, y], c, 1)
  r.outline('k')
  // the cut itself: the blade laid along the horizon
  katana(r, [14, 43], [62, 43], 2.6)
  r.outline('k')
})

// ---------------------------------------------------------------- write them (never over another's picture)

const MINE = Object.keys(out)
for (const id of MINE) {
  const path = join(OUT, 'skills', `${id}.png`)
  if (existsSync(path) && !process.argv.includes('--again')) throw new Error(`skills/${id}.png is already drawn (pass --again to redraw this file's own)`)
}
// (the corners of a picture stay clear)
for (const r of Object.values(out)) for (let i = 0; i < 3; i++) for (let j = 0; i + j < 3; j++) (r.set(63 - i, j, null), r.set(i, 63 - j, null))
for (const [id, r] of Object.entries(out)) writeAtlas(`skills/${id}.png`, [[r]], PAL)
console.log(`${MINE.length} more swordsman icons → public/assets/lsw/skills`)
