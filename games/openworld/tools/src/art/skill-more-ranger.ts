// More of the ranger (docs/advancement.md, 2026-12-25): the eleven active skills added to the profession — two of the
// first tree (the ranger's green and bark, the wind and fire on an arrow), the Hunter's falcon and straw man and the
// Greenwood Dawn's roots, the Sniper's charge and hamstringing shaft and the Hawkeye's one arrow out of the sky, the
// Skirmisher's vault and spin and the Skywing's dive. 64x64, by code, in the look of skill-adv-ranger.ts: one bold
// emblem on a clear ground, a dark outline round it, three or four tones a colour, a few bright accents.
//
//   npx tsx games/openworld/tools/src/art/skill-more-ranger.ts          (refuses to draw over a picture that is there)
//   npx tsx games/openworld/tools/src/art/skill-more-ranger.ts --again  (this file's own, drawn again)

import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { OUT } from './png.ts'
import { Raster, writeAtlas, type Palette } from './raster.ts'

const PAL: Palette = {
  k: [40, 18, 14, 255],
  // steel and iron
  s1: [78, 84, 100, 255], s2: [138, 146, 162, 255], s3: [198, 205, 216, 255], s4: [246, 248, 252, 255],
  b1: [28, 28, 38, 255], b2: [58, 58, 74, 255], b3: [100, 100, 122, 255],
  // wood, leather, rope, straw
  w1: [86, 46, 26, 255], w2: [136, 80, 42, 255], w3: [188, 124, 68, 255],
  e1: [78, 52, 38, 255], e2: [120, 84, 54, 255], e3: [166, 120, 80, 255],
  o1: [150, 108, 44, 255], o2: [206, 162, 70, 255], o3: [240, 208, 120, 255], o4: [255, 238, 176, 255],
  // gold and ivory: the Sniper
  g1: [146, 92, 28, 255], g2: [212, 150, 50, 255], g3: [250, 208, 98, 255],
  y2: [250, 218, 60, 255], y3: [255, 250, 182, 255],
  c1: [196, 186, 160, 255], c2: [232, 224, 202, 255], c3: [252, 248, 236, 255],
  // red, fire
  r1: [116, 28, 30, 255], r2: [188, 50, 44, 255], r3: [234, 98, 72, 255],
  f1: [196, 64, 28, 255], f2: [240, 126, 38, 255], f3: [255, 196, 76, 255], f4: [255, 242, 172, 255],
  // greens: the ranger's, the forest's
  p1: [36, 104, 48, 255], p2: [76, 176, 66, 255], p3: [146, 228, 106, 255],
  q1: [30, 66, 40, 255], q2: [52, 104, 60, 255], q3: [92, 148, 88, 255],
  // fur, smoke
  m1: [86, 86, 94, 255], m2: [136, 136, 146, 255], m3: [188, 188, 198, 255], m4: [230, 230, 236, 255],
  // the wind
  t1: [36, 116, 116, 255], t2: [78, 178, 168, 255], t3: [160, 232, 214, 255], t4: [220, 252, 240, 255],
  // the hawk's plumage, earth
  h1: [92, 58, 34, 255], h2: [150, 102, 62, 255], h3: [222, 196, 152, 255],
  d1: [70, 50, 32, 255], d2: [104, 76, 48, 255], d3: [140, 108, 72, 255],
  // the Skywing's sky
  a1: [52, 108, 176, 255], a2: [96, 160, 226, 255], a3: [160, 208, 250, 255], a4: [228, 244, 255, 255],
  // the Greenwood Dawn's pinks
  n1: [170, 70, 100, 255], n2: [226, 120, 140, 255], n3: [252, 182, 176, 255], n4: [255, 228, 208, 255],
}

const S = 64
type P = [number, number]
type Ramp = [string, string, string, string?]

const thick = (r: Raster, a: P, b: P, c: string, w: number) => r.line(a[0], a[1], b[0], b[1], c, w)

function ball(r: Raster, cx: number, cy: number, rad: number, ramp: Ramp): void {
  r.ellipse(cx, cy, rad, rad, ramp[0])
  r.ellipse(cx - rad * 0.12, cy - rad * 0.12, rad * 0.82, rad * 0.82, ramp[1])
  r.ellipse(cx - rad * 0.3, cy - rad * 0.3, rad * 0.5, rad * 0.5, ramp[2])
  if (ramp[3]) r.ellipse(cx - rad * 0.42, cy - rad * 0.42, Math.max(1, rad * 0.18), Math.max(1, rad * 0.18), ramp[3])
}

function arc(r: Raster, cx: number, cy: number, rad: number, a0: number, a1: number, c: string, w = 1, squash = 1): void {
  const steps = Math.max(8, Math.ceil(Math.abs(a1 - a0) * rad * 0.05))
  let prev: P | undefined
  for (let i = 0; i <= steps; i++) {
    const a = ((a0 + ((a1 - a0) * i) / steps) * Math.PI) / 180
    const p: P = [cx + Math.cos(a) * rad, cy + Math.sin(a) * rad * squash]
    if (prev) thick(r, prev, p, c, w)
    prev = p
  }
}

/** An arrow from its nock to its point: a shaft `w` thick, a head, fletching in two colours. */
function arrow(r: Raster, nock: P, point: P, head = 4, fletch = ['r2', 'r3'], shaft = ['w2', 'w3'], tip = ['s2', 's4'], w = 3): void {
  const len = Math.hypot(point[0] - nock[0], point[1] - nock[1])
  const d: P = [(point[0] - nock[0]) / len, (point[1] - nock[1]) / len]
  const n: P = [-d[1], d[0]]
  const base: P = [point[0] - d[0] * head * 1.7, point[1] - d[1] * head * 1.7]
  thick(r, nock, base, shaft[0], w)
  r.line(nock[0], nock[1], base[0], base[1], shaft[1])
  r.poly([[base[0] + n[0] * head, base[1] + n[1] * head], point, [base[0] - n[0] * head, base[1] - n[1] * head], [base[0] + d[0] * head * 0.4, base[1] + d[1] * head * 0.4]], tip[0])
  r.line(base[0] + d[0] * 2, base[1] + d[1] * 2, point[0] - d[0], point[1] - d[1], tip[1])
  for (const s of [1, -1]) {
    for (let t = 0; t < 8; t++) {
      const x = nock[0] + d[0] * (t + 1)
      const y = nock[1] + d[1] * (t + 1)
      r.line(x, y, x + n[0] * s * 4 - d[0] * 3, y + n[1] * s * 4 - d[1] * 3, t % 2 ? fletch[0] : fletch[1])
    }
  }
}

function sparkle(r: Raster, x: number, y: number, s: number, c: string, core = c): void {
  r.line(x - s, y, x + s, y, c)
  r.line(x, y - s, x, y + s, c)
  r.set(x, y, core)
}

/** A feather from its quill to its tip: a vane `w` wide at its fullest, a lit half, the quill down its middle. */
function feather(r: Raster, base: P, tip: P, w: number, ramp: [string, string, string] = ['m3', 'm4', 'a4'], quill = 'a2'): void {
  const len = Math.hypot(tip[0] - base[0], tip[1] - base[1])
  const d: P = [(tip[0] - base[0]) / len, (tip[1] - base[1]) / len]
  const n: P = [-d[1], d[0]]
  const side = (k: number, from = 0.12): P[] => {
    const pts: P[] = []
    for (let i = 0; i <= 8; i++) {
      const t = from + ((1 - from) * i) / 8
      const half = w * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.08)), 0.7) * 0.5
      pts.push([base[0] + d[0] * len * t + n[0] * half * k, base[1] + d[1] * len * t + n[1] * half * k])
    }
    return pts
  }
  r.poly([...side(1), ...side(-1).reverse()], ramp[0])
  r.poly([...side(1, 0.18).map(([x, y]): P => [x - n[0] * 0.6, y - n[1] * 0.6]), ...Array.from({ length: 9 }, (_, i): P => { const t = 0.18 + (0.82 * (8 - i)) / 8; return [base[0] + d[0] * len * t, base[1] + d[1] * len * t] })], ramp[1])
  r.line(base[0], base[1], tip[0] - d[0] * 2, tip[1] - d[1] * 2, quill)
  r.set(tip[0] - d[0] * 3, tip[1] - d[1] * 3, ramp[2])
}

const out: Record<string, Raster> = {}
const icon = (id: string, draw: (r: Raster) => void) => {
  const r = new Raster(S, S)
  draw(r)
  out[id] = r
}

// ================================================================== the first tree: the ranger's green, bark and wind

// Gale Arrow: an arrow flying up to the right, the wind running with it on either side and curled over before its head
icon('gale-arrow', (r) => {
  /** A line of wind along the arrow's way, curled over at its end. */
  const gust = (from: P, to: P, curl: number, turn: 1 | -1, c: string, w: number): void => {
    thick(r, from, to, c, w)
    const d = Math.atan2(to[1] - from[1], to[0] - from[0])
    const cx = to[0] + Math.cos(d + (turn * Math.PI) / 2) * curl, cy = to[1] + Math.sin(d + (turn * Math.PI) / 2) * curl
    const a0 = ((d - (turn * Math.PI) / 2) * 180) / Math.PI
    arc(r, cx, cy, curl, a0, a0 + turn * 250, c, w)
  }
  const lines: [P, P, number, 1 | -1][] = [[[4, 34], [34, 10], 6, 1], [[24, 60], [54, 36], 6, -1], [[2, 50], [14, 40], 3, 1]]
  for (const [a, b, curl, turn] of lines) gust(a, b, curl, turn, 't1', 5)
  r.outline('k')
  for (const [a, b, curl, turn] of lines) gust(a, b, curl, turn, 't2', 3)
  for (const [a, b, curl, turn] of lines) gust([a[0], a[1] - 1], [b[0], b[1] - 1], curl, turn, 't4', 1)
  arrow(r, [10, 54], [52, 14], 5, ['p2', 'p3'])
  r.outline('k', ['t1', 't2', 't4'])
  sparkle(r, 58, 6, 2, 't4', 's4')
})

// Fire Arrow: an arrow up to the right, its head wrapped in a flame blown back along the shaft, embers shed behind
icon('fire-arrow', (r) => {
  arrow(r, [6, 56], [44, 20], 4, ['p2', 'p3'])
  r.outline('k')
  // the flame, blown back down the shaft
  r.poly([[60, 4], [58, 18], [60, 26], [52, 32], [50, 42], [42, 40], [36, 50], [32, 40], [24, 44], [30, 32], [26, 26], [36, 22], [34, 12], [44, 14], [48, 4], [52, 10]], 'f1')
  r.poly([[57, 9], [55, 19], [56, 25], [50, 29], [47, 37], [41, 35], [37, 43], [35, 36], [30, 38], [34, 31], [31, 27], [39, 24], [38, 16], [45, 17], [49, 9], [52, 14]], 'f2')
  r.poly([[54, 14], [52, 21], [48, 26], [44, 31], [40, 33], [42, 27], [39, 26], [44, 22], [44, 18], [49, 18]], 'f3')
  r.poly([[52, 17], [50, 22], [46, 26], [47, 21]], 'f4')
  r.outline('k')
  // the head showing through it
  r.poly([[47, 23], [54, 11], [42, 18]], 's3')
  r.line(48, 20, 53, 12, 's4')
  // embers
  for (const [x, y, c] of [[22, 50, 'f3'], [14, 40, 'f2'], [26, 28, 'f3'], [50, 44, 'f2'], [58, 34, 'f3']] as const) {
    r.rect(x, y, 2, 2, c)
    r.set(x, y, 'f4')
  }
  r.outline('k', ['s3', 's4'])
})

// ================================================================== the Hunter: fur grey, forest green, the falcon's brown

// Falcon Strike: a falcon stooping down to the left — wings folded back in a W, talons out before it, the air cut behind
icon('falcon-strike', (r) => {
  // the wings, swept back and up
  r.poly([[30, 34], [44, 14], [60, 4], [56, 20], [62, 22], [48, 36], [38, 42]], 'h1')
  r.poly([[30, 36], [20, 10], [26, 2], [34, 16], [40, 26]], 'h1')
  r.poly([[34, 32], [46, 16], [56, 9], [52, 20], [42, 34]], 'h2')
  r.poly([[30, 32], [24, 12], [27, 8], [32, 18], [36, 26]], 'h2')
  for (const [a, b] of [[[48, 18], [56, 12]], [[44, 24], [54, 20]], [[26, 14], [28, 8]]] as [P, P][]) r.line(a[0], a[1], b[0], b[1], 'h3')
  // the tail
  r.poly([[40, 40], [54, 44], [58, 52], [50, 50], [44, 48]], 'h1')
  r.line(44, 43, 55, 49, 'h2')
  // the body and the head
  r.poly([[42, 44], [28, 28], [18, 34], [14, 44], [20, 52], [32, 52]], 'h2')
  r.poly([[36, 46], [26, 34], [20, 38], [18, 46], [24, 50]], 'h3')
  for (const [x, y] of [[24, 42], [28, 46], [30, 40]] as const) r.line(x, y, x + 1, y + 2, 'h2')
  r.ellipse(17, 39, 6, 6, 'h1')
  r.ellipse(16, 40, 4, 3.4, 'h2')
  // the eye and the hooked beak
  r.ellipse(15, 38, 2, 2, 'g3')
  r.set(15, 38, 'b1')
  r.poly([[12, 42], [6, 46], [9, 50], [14, 46]], 'g2')
  r.poly([[8, 46], [6, 50], [10, 50]], 'b2')
  r.outline('k')
  // the talons, reaching
  for (const [x, y] of [[18, 54], [26, 56]] as const) {
    thick(r, [x + 4, y - 4], [x, y], 'g2', 2)
    r.line(x, y, x - 4, y + 4, 'b1')
    r.line(x, y, x - 1, y + 5, 'b1')
    r.line(x, y, x - 5, y + 1, 'b1')
  }
  r.outline('k')
  // the air cut behind it
  for (const [x, y, l] of [[46, 4, 8], [58, 30, 5], [36, 6, 5]] as const) r.line(x, y, x + l, y - l, 'c3')
  r.outline('k', ['c3'])
})

// Bait: a straw man on a stake — a sack head with stitched eyes, straw arms on a crossbar, a red rag at its neck
icon('bait', (r) => {
  // the stake and the crossbar
  r.rect(30, 26, 4, 34, 'w1')
  r.rect(31, 26, 2, 34, 'w2')
  r.rect(10, 28, 44, 4, 'w1')
  r.rect(10, 28, 44, 2, 'w2')
  r.outline('k')
  // the straw arms, bound at the wrists, loose at the ends
  for (const side of [-1, 1]) {
    r.poly([[32 + side * 6, 25], [32 + side * 20, 24], [32 + side * 22, 34], [32 + side * 6, 35]], 'o2')
    r.poly([[32 + side * 6, 25], [32 + side * 20, 24], [32 + side * 20, 28], [32 + side * 6, 29]], 'o3')
    for (let i = 0; i < 4; i++) r.line(32 + side * 21, 25 + i * 3, 32 + side * 28, 22 + i * 4, i % 2 ? 'o2' : 'o3')
    r.rect(32 + side * 19 - 1, 24, 2, 11, 'e2')
  }
  // the body: a sheaf bound in the middle, its skirt of straw
  r.poly([[24, 30], [40, 30], [43, 46], [46, 56], [18, 56], [21, 46]], 'o2')
  r.poly([[25, 30], [34, 30], [33, 46], [28, 56], [19, 56], [22, 46]], 'o3')
  for (const x of [22, 27, 32, 37, 42]) r.line(x, 47, x + (x - 32) * 0.25, 56, 'o1')
  r.rect(21, 43, 22, 3, 'e2')
  r.rect(21, 43, 22, 1, 'e3')
  // the head: a sack tied at the neck
  r.ellipse(32, 17, 10, 10, 'o2')
  r.ellipse(30, 15, 8, 7.5, 'o3')
  r.ellipse(28, 12, 3, 2.4, 'o4')
  for (const x of [26, 31, 36]) r.line(x, 6, x + 1, 9, 'o1')
  r.outline('k')
  // stitched eyes and mouth
  for (const x of [27, 36]) {
    r.line(x - 2, 14, x + 2, 18, 'b1')
    r.line(x - 2, 18, x + 2, 14, 'b1')
  }
  r.line(27, 22, 37, 22, 'b1')
  for (const x of [29, 32, 35]) r.line(x, 21, x, 23, 'b1')
  // the rag
  r.poly([[22, 25], [42, 25], [42, 30], [22, 30]], 'r2')
  r.poly([[22, 25], [42, 25], [42, 27], [22, 27]], 'r3')
  r.poly([[40, 28], [50, 36], [46, 42], [42, 34]], 'r2')
  r.line(42, 30, 47, 37, 'r3')
  r.outline('k', ['b1'])
})

// Rootsnare (the Greenwood Dawn): roots broken out of the earth like the fingers of a hand closing, clods thrown up,
// the dawn's blossom opened on one
icon('rootsnare', (r) => {
  // the earth, broken
  r.ellipse(32, 56, 28, 6, 'd1')
  r.ellipse(30, 55, 22, 4, 'd2')
  for (const [x, y] of [[10, 55], [44, 57], [54, 54]] as const) r.line(x, y, x + 6, y - 1, 'd1')
  r.outline('k')
  /** A root from the ground up to a point: thick below, a lit side, knuckled. */
  const root = (pts: P[], w0: number): void => {
    const n = pts.length - 1
    for (let i = 0; i < n; i++) thick(r, pts[i], pts[i + 1], 'w1', Math.max(2, Math.round(w0 * (1 - (i / n) * 0.8))))
    for (let i = 0; i < n; i++) thick(r, [pts[i][0] - 1, pts[i][1] - 1], [pts[i + 1][0] - 1, pts[i + 1][1] - 1], 'w2', Math.max(1, Math.round((w0 - 3) * (1 - (i / n) * 0.8))))
    for (let i = 0; i < n - 1; i++) r.line(pts[i][0] - 2, pts[i][1] - 2, pts[i + 1][0] - 2, pts[i + 1][1] - 2, 'w3')
  }
  // the two outer fingers hook in over the middle; the two inner ones stand shorter between them
  root([[8, 56], [4, 44], [5, 30], [11, 18], [21, 10], [30, 12]], 9)
  root([[56, 56], [60, 44], [59, 30], [53, 18], [43, 10], [35, 14]], 9)
  r.outline('k')
  root([[24, 57], [21, 46], [23, 36], [29, 28]], 7)
  root([[41, 57], [44, 46], [42, 36], [37, 30]], 7)
  r.outline('k')
  // thorns along the outer fingers
  for (const [x, y, sx] of [[4, 40, -1], [8, 24, -1], [60, 40, 1], [56, 24, 1]] as const) r.poly([[x, y - 2], [x + sx * 5, y - 4], [x, y + 2]], 'w2')
  // leaves, and the blossom
  for (const [x, y, sx] of [[18, 10, -1], [46, 9, 1], [24, 38, -1]] as const) {
    r.poly([[x, y], [x + sx * 5, y - 5], [x + sx * 7, y + 1]], 'p2')
    r.set(x + sx * 4, y - 2, 'p3')
  }
  for (const [dx, dy] of [[0, -4], [4, 0], [0, 4], [-4, 0]] as const) r.ellipse(42 + dx, 34 + dy, 2.6, 2.6, 'n2')
  for (const [dx, dy] of [[0, -4], [4, 0], [0, 4], [-4, 0]] as const) r.set(42 + dx, 34 + dy, 'n4')
  r.ellipse(42, 34, 1.8, 1.8, 'y2')
  // clods thrown up
  for (const [x, y] of [[14, 46], [50, 48], [32, 46]] as const) {
    r.rect(x, y, 3, 3, 'd2')
    r.set(x, y, 'd3')
  }
  r.outline('k')
})

// ================================================================== the Sniper: gold, ivory and steel

// Explosive Arrow: an arrow up to the right with a charge lashed under its head, the fuse lit and spitting
icon('explosive-arrow', (r) => {
  arrow(r, [6, 56], [54, 12], 5, ['g2', 'g3'], ['w2', 'w3'], ['s2', 's4'])
  r.outline('k')
  // the charge: an iron pot bound to the shaft with cord
  ball(r, 34, 36, 11, ['b1', 'b2', 'b3', 'm3'])
  r.outline('k')
  for (const o of [-3, 3]) {
    r.line(26 + o, 30 + o, 42 + o, 44 + o, 'o3')
    r.line(27 + o, 30 + o, 43 + o, 44 + o, 'o1')
  }
  // the fuse and its fire
  thick(r, [40, 28], [46, 30], 'e2', 2)
  thick(r, [46, 30], [50, 38], 'e2', 2)
  r.outline('k')
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4
    const len = i % 2 ? 5 : 8
    r.line(51 + Math.cos(a) * 2, 41 + Math.sin(a) * 2, 51 + Math.cos(a) * len, 41 + Math.sin(a) * len, i % 2 ? 'f2' : 'f3')
  }
  r.ellipse(51, 41, 2.6, 2.6, 'f3')
  r.set(51, 41, 'f4')
  r.set(50, 40, 'f4')
  r.outline('k', ['f2', 'f3', 'f4'])
  sparkle(r, 12, 12, 2, 'g3', 'c3')
})

// Crippling Shot: a booted leg caught in mid-stride, a gold-fletched arrow through the back of the knee, blood let fall
icon('crippling-shot', (r) => {
  // the leg: thigh down from the upper right, the boot to the lower left
  r.poly([[40, 2], [56, 4], [50, 26], [46, 40], [34, 38], [36, 24]], 'q2')
  r.poly([[42, 3], [50, 4], [46, 24], [42, 38], [36, 37], [38, 24]], 'q3')
  // the boot
  r.poly([[32, 36], [48, 40], [44, 54], [38, 58], [14, 58], [12, 52], [24, 48], [30, 44]], 'e1')
  r.poly([[33, 38], [42, 40], [38, 52], [34, 55], [16, 56], [16, 53], [26, 50], [31, 45]], 'e2')
  r.line(34, 40, 30, 47, 'e3')
  r.rect(13, 57, 26, 2, 'b1')
  r.poly([[32, 35], [49, 39], [48, 43], [31, 39]], 'e3')
  r.outline('k')
  // the arrow, through the knee from the right
  arrow(r, [62, 16], [22, 30], 4, ['g2', 'g3'], ['w2', 'w3'], ['s2', 's4'])
  r.outline('k')
  // the leg over the middle of the shaft
  r.poly([[40, 18], [48, 16], [47, 28], [39, 30]], 'q3')
  r.poly([[45, 16], [49, 16], [48, 28], [44, 29]], 'q2')
  // blood
  r.ellipse(38, 25, 2.4, 2.4, 'r2')
  for (const [x, y, s] of [[28, 36, 2], [20, 42, 2.6], [10, 40, 1.6]] as const) {
    r.poly([[x, y - s * 2], [x + s, y], [x, y + s], [x - s, y]], 'r2')
    r.set(x - 0.5, y - 0.5, 'r3')
  }
  r.outline('k')
})

// Skyfall (the Hawkeye): one great gold shaft straight down out of a break in the cloud, the mark waiting under it
icon('skyfall', (r) => {
  // the cloud, broken open
  for (const [x, y, s] of [[12, 10, 8], [24, 7, 7], [44, 7, 7], [54, 11, 8]] as const) r.ellipse(x, y, s, s * 0.8, 'm2')
  for (const [x, y, s] of [[12, 9, 6], [24, 6, 5.5], [44, 6, 5.5], [54, 10, 6]] as const) r.ellipse(x, y - 1, s, s * 0.62, 'm4')
  // the light through it
  r.poly([[28, 6], [40, 6], [46, 44], [22, 44]], 'y3')
  r.poly([[31, 6], [37, 6], [40, 44], [28, 44]], 'c3')
  r.outline('k', ['y3', 'c3'])
  // the mark on the ground
  r.ellipse(34, 55, 22, 6, 'r1')
  r.ellipse(34, 55, 17, 4.4, 'c2')
  r.ellipse(34, 55, 11, 2.8, 'r2')
  r.ellipse(34, 55, 5, 1.4, 'c3')
  r.outline('k')
  // the shaft
  arrow(r, [34, 4], [34, 52], 6, ['g2', 'g3'], ['h1', 'h2'], ['g2', 'y3'], 4)
  r.outline('k')
  for (const [x, y, l] of [[18, 20, 12], [50, 18, 14], [12, 34, 8], [56, 36, 8]] as const) {
    r.line(x, y, x, y + l, 'g3')
    r.set(x, y + l + 1, 'y3')
  }
  r.outline('k', ['g3', 'y3', 'c3'])
})

// ================================================================== the Skirmisher: teal wind and white feathers

// Vault: the leap drawn as one teal arc over a foe's back, an arrow loosed straight down from the top of it
icon('vault', (r) => {
  // the foe: a squat dark shape with two eyes
  r.poly([[20, 58], [20, 46], [26, 38], [38, 38], [44, 46], [44, 58]], 'b2')
  r.poly([[22, 56], [22, 47], [27, 40], [34, 40], [30, 48], [30, 56]], 'b3')
  for (const x of [27, 37]) {
    r.rect(x, 46, 3, 3, 'r3')
    r.set(x, 46, 'f4')
  }
  r.outline('k')
  // the arc, from the ground on the left to the ground on the right
  arc(r, 32, 56, 27, 182, 352, 't1', 5, 0.9)
  r.outline('k', ['t1'])
  arc(r, 32, 56, 27, 186, 348, 't2', 3, 0.9)
  arc(r, 32, 55, 27, 200, 300, 't4', 1, 0.9)
  // its head, come down behind the foe
  r.poly([[52, 50], [64, 50], [58, 61]], 't2')
  r.line(55, 51, 58, 57, 't4')
  r.outline('k', ['t1', 't2', 't4'])
  // the shaft loosed from the top
  arrow(r, [32, 12], [32, 35], 4, ['c2', 'c3'], ['w2', 'w3'], ['s2', 's4'], 2)
  r.outline('k')
  // feathers shed off the leap
  feather(r, [8, 20], [16, 12], 5, ['m3', 'm4', 'a4'], 't2')
  feather(r, [52, 14], [58, 22], 4, ['m3', 'm4', 'a4'], 't2')
  r.outline('k')
})

// Cyclone Shot: the wind wound in three arms about the archer's place, four shafts thrown out of it to the four corners
icon('cyclone-shot', (r) => {
  for (const a of [45, 135, 225, 315]) {
    const c = Math.cos((a * Math.PI) / 180), s = Math.sin((a * Math.PI) / 180)
    arrow(r, [32 + c * 12, 32 + s * 12], [32 + c * 40, 32 + s * 40], 5, ['c2', 'c3'], ['w2', 'w3'], ['s2', 's4'], 3)
  }
  r.outline('k')
  /** An arm of the wheel: out from the heart, widening, swept round. */
  const arm = (turn: number, c: string, w: number, from = 0, to = 1): void => {
    let prev: P | undefined
    for (let i = Math.round(from * 24); i <= Math.round(to * 24); i++) {
      const t = i / 24
      const a = ((turn + t * 230) * Math.PI) / 180, rad = 4 + t * 19
      const p: P = [32 + Math.cos(a) * rad, 32 + Math.sin(a) * rad]
      if (prev) thick(r, prev, p, c, Math.max(1, Math.round(w * (0.45 + t * 0.55))))
      prev = p
    }
  }
  for (const turn of [0, 120, 240]) arm(turn, 't1', 6)
  r.outline('k', ['t1'])
  for (const turn of [0, 120, 240]) arm(turn, 't2', 4)
  for (const turn of [0, 120, 240]) arm(turn + 4, 't4', 1, 0.3, 0.9)
  ball(r, 32, 32, 4, ['t2', 't3', 't4'])
  r.outline('k', ['t1', 't2', 't3', 't4'])
})

// ================================================================== the Skywing: sky blue and white wings

// Swoop: two white wings thrown up and back in a dive, a sky-blue shaft straight down between them, the ground rung
// where it will land
icon('swoop', (r) => {
  // the ring on the ground
  r.ellipse(32, 57, 22, 5, 'a1')
  r.ellipse(32, 57, 16, 3.2, 'a3')
  r.ellipse(32, 57, 9, 1.6, 'a1')
  r.outline('k')
  // the wings: each a blade of long feathers swept up from the shoulder, scalloped along its trailing edge
  for (const side of [-1, 1]) {
    const at = (u: number, v: number): P => [32 + side * u, v]
    r.poly([at(4, 40), at(8, 26), at(16, 12), at(28, 2), at(27, 12), at(30, 14), at(25, 22), at(28, 25), at(21, 31), at(23, 35), at(14, 38), at(13, 43)], 'a2')
    r.poly([at(5, 38), at(9, 26), at(17, 13), at(26, 5), at(25, 12), at(27, 14), at(22, 21), at(24, 24), at(18, 29), at(19, 33), at(12, 36)], 'm4')
    r.poly([at(6, 36), at(10, 26), at(17, 15), at(23, 9), at(20, 18), at(14, 28)], 'a4')
    for (const [a, b] of [[[12, 30], [22, 12]], [[13, 34], [23, 22]], [[11, 37], [19, 31]]] as [P, P][]) r.line(32 + side * a[0], a[1], 32 + side * b[0], b[1], 'a3')
  }
  r.outline('k')
  // the shaft, down between them
  arrow(r, [32, 6], [32, 52], 6, ['a2', 'a3'], ['a1', 'a2'], ['a3', 'a4'], 4)
  r.outline('k')
  for (const [x, y, l] of [[9, 44, 6], [55, 44, 6]] as const) {
    r.line(x, y, x, y + l, 'a3')
    r.set(x, y - 2, 'a4')
  }
  r.outline('k', ['a3', 'a4'])
})

// ---------------------------------------------------------------- write them (never over another's picture)

const MINE = Object.keys(out)
for (const id of MINE) {
  const path = join(OUT, 'skills', `${id}.png`)
  if (existsSync(path) && !process.argv.includes('--again')) throw new Error(`skills/${id}.png is already drawn (pass --again to redraw this file's own)`)
}
for (const [id, r] of Object.entries(out)) writeAtlas(`skills/${id}.png`, [[r]], PAL)
console.log(`${MINE.length} more ranger icons → public/assets/lsw/skills`)
