// The cleric's eleven more active skills (2026-12-25, docs/advancement.md): two of the profession's own tree in gold and
// ivory (Holy Nova, Purify), the Paladin's Aegis and Returning Cross and the Evangelist's Revelation in holy white-gold
// and pale blue, the Avenger's Pyre of the Guilty and Fallen Wing and the Sentence's Road of Sorrows in black, violet and
// crimson, the Inquisitor's Witch Hunt and Excommunicate and Doomsday's Last Trumpet in iron, fire and blood. 64x64, by
// code, in the look of skill-adv-cleric.ts: one bold emblem on a clear ground, a dark outline round it, three or four
// tones a colour, a few bright accents.
//
//   npx tsx games/openworld/tools/src/art/skill-more-cleric.ts            (refuses to draw over a picture already there)
//   npx tsx games/openworld/tools/src/art/skill-more-cleric.ts --again    (this file's own, drawn again)

import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { OUT } from './png.ts'
import { Raster, writeAtlas, type Palette } from './raster.ts'

const PAL: Palette = {
  k: [30, 16, 18, 255],
  // iron and steel
  s1: [78, 84, 100, 255], s2: [138, 146, 162, 255], s3: [198, 205, 216, 255], s4: [246, 248, 252, 255],
  b1: [26, 24, 34, 255], b2: [52, 50, 66, 255], b3: [92, 90, 112, 255],
  // gold and ivory: the profession's own
  g1: [146, 92, 28, 255], g2: [212, 150, 50, 255], g3: [250, 208, 98, 255],
  y2: [250, 218, 60, 255], y3: [255, 250, 182, 255],
  c1: [196, 186, 160, 255], c2: [232, 224, 202, 255], c3: [252, 248, 236, 255],
  // the Paladin's holy light and pale blue
  h1: [236, 214, 140, 255], h2: [255, 236, 170, 255], h3: [255, 248, 214, 255], h4: [255, 255, 246, 255],
  l1: [92, 138, 198, 255], l2: [146, 186, 236, 255], l3: [200, 224, 252, 255], l4: [236, 246, 255, 255],
  // the mending's green
  p1: [44, 122, 64, 255], p2: [92, 190, 92, 255], p3: [170, 236, 140, 255],
  // the Avenger's dark: black-violet, violet, crimson
  v0: [22, 10, 26, 255], v1: [52, 22, 62, 255], v2: [98, 44, 120, 255], v3: [156, 96, 186, 255],
  x1: [96, 14, 30, 255], x2: [168, 28, 48, 255], x3: [230, 70, 84, 255], x4: [255, 150, 150, 255],
  // fire: the Inquisitor's
  f1: [176, 52, 22, 255], f2: [234, 110, 34, 255], f3: [255, 186, 66, 255], f4: [255, 240, 168, 255],
  r1: [104, 20, 20, 255], r2: [176, 36, 34, 255], r3: [226, 84, 64, 255],
  // wood, leather
  w1: [80, 44, 26, 255], w2: [128, 78, 42, 255], w3: [178, 120, 70, 255],
  // thorns
  t1: [52, 64, 30, 255], t2: [88, 106, 48, 255], t3: [132, 150, 76, 255],
  // night and stone
  q1: [34, 38, 66, 255], q2: [58, 66, 104, 255], q3: [96, 106, 150, 255],
  m1: [86, 86, 94, 255], m2: [136, 136, 146, 255], m3: [188, 188, 198, 255], m4: [230, 230, 236, 255],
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

function sparkle(r: Raster, x: number, y: number, s: number, c: string, core = c): void {
  r.line(x - s, y, x + s, y, c)
  r.line(x, y - s, x, y + s, c)
  r.set(x, y, core)
}

/** A star of four long points round a white heart. */
function star4(r: Raster, x: number, y: number, s: number, c = 'y2', core = 'c3'): void {
  const pts = (k: number): P[] => [[x, y - s * k], [x + s * k * 0.26, y - s * k * 0.26], [x + s * k, y], [x + s * k * 0.26, y + s * k * 0.26], [x, y + s * k], [x - s * k * 0.26, y + s * k * 0.26], [x - s * k, y], [x - s * k * 0.26, y - s * k * 0.26]]
  r.poly(pts(1), c)
  r.poly(pts(0.5), core)
}

/** Rays round a point, from one radius out to another, every other one shorter. */
function rays(r: Raster, cx: number, cy: number, r0: number, r1: number, n: number, ramp: [string, string], a0 = 0, w = 1): void {
  for (let i = 0; i < n; i++) {
    const a = ((a0 + (i * 360) / n) * Math.PI) / 180
    const len = i % 2 ? r0 + (r1 - r0) * 0.6 : r1
    thick(r, [cx + Math.cos(a) * r0, cy + Math.sin(a) * r0], [cx + Math.cos(a) * len, cy + Math.sin(a) * len], ramp[i % 2], w)
  }
}

/** A Latin cross: its shaft from `top` down `h`, `t` thick, the arms a third of the way down; lit down its left edge. */
function cross(r: Raster, cx: number, top: number, h: number, t: number, ramp: [string, string, string?]): void {
  const arm = Math.round(h * 0.62)
  const ay = top + Math.round(h * 0.28)
  r.rect(cx - Math.floor(t / 2), top, t, h, ramp[0])
  r.rect(cx - Math.floor(arm / 2), ay, arm, t, ramp[0])
  r.rect(cx - Math.floor(t / 2), top, Math.max(1, Math.floor(t / 3)), h, ramp[1])
  r.rect(cx - Math.floor(arm / 2), ay, arm, Math.max(1, Math.floor(t / 3)), ramp[1])
  if (ramp[2]) r.set(cx - Math.floor(t / 2), ay, ramp[2])
}

/** A flame rising from its foot: outer, middle, core, each a tongue inside the last. */
function flame(r: Raster, x: number, base: number, h: number, w: number, ramp: [string, string, string]): void {
  const tongue = (k: number, c: string) => {
    const hw = w * k
    const hh = h * k
    r.poly([[x - hw, base - hh * 0.25], [x - hw * 0.8, base - hh * 0.62], [x - hw * 0.2, base - hh * 0.8], [x + hw * 0.15, base - hh], [x + hw * 0.35, base - hh * 0.72], [x + hw * 0.9, base - hh * 0.55], [x + hw, base - hh * 0.22], [x + hw * 0.6, base], [x - hw * 0.6, base]], c)
  }
  tongue(1, ramp[0])
  tongue(0.66, ramp[1])
  tongue(0.36, ramp[2])
}

/** A drop: a round foot drawn to a point above, lit at the left. */
function drop(r: Raster, x: number, y: number, s: number, c: string, lit?: string): void {
  r.ellipse(x, y, s, s, c)
  r.poly([[x - s * 0.9, y - s * 0.4], [x, y - s * 2.4], [x + s * 0.9, y - s * 0.4]], c)
  if (lit) r.set(x - s * 0.4, y - s * 0.3, lit)
}

/** A cloud of puffs, dark below and light above. */
function cloud(r: Raster, puffs: [number, number, number][], ramp: [string, string, string]): void {
  for (const [x, y, s] of puffs) r.ellipse(x, y, s, s * 0.85, ramp[0])
  for (const [x, y, s] of puffs) r.ellipse(x - s * 0.1, y - s * 0.18, s * 0.8, s * 0.62, ramp[1])
  for (const [x, y, s] of puffs) r.ellipse(x - s * 0.3, y - s * 0.38, s * 0.38, s * 0.28, ramp[2])
}

/** A kite shield: its top at `top`, `w` wide, `h` tall; a rim, a field, a lit left half. */
function shield(r: Raster, cx: number, top: number, w: number, h: number, rim: string, field: [string, string]): void {
  const hw = w / 2
  const body = (k: number, c: string) => r.poly([[cx - hw + k, top + k], [cx + hw - k, top + k], [cx + hw - k, top + h * 0.5], [cx + hw * 0.55 - k * 0.5, top + h * 0.8], [cx, top + h - k * 1.4], [cx - hw * 0.55 + k * 0.5, top + h * 0.8], [cx - hw + k, top + h * 0.5]], c)
  body(0, rim)
  body(2.4, field[0])
  r.poly([[cx - hw + 2.4, top + 2.4], [cx, top + 2.4], [cx, top + h - 3.4], [cx - hw * 0.55 + 1.2, top + h * 0.8], [cx - hw + 2.4, top + h * 0.5]], field[1])
}

/** A feather hanging from its quill at `a` to its tip at `b`: a vane either side of the shaft, barbs cut into the lee side. */
function feather(r: Raster, a: P, b: P, w: number, ramp: [string, string, string]): void {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1])
  const d: P = [(b[0] - a[0]) / len, (b[1] - a[1]) / len]
  const n: P = [-d[1], d[0]]
  const at = (t: number, o: number): P => [a[0] + d[0] * len * t + n[0] * o, a[1] + d[1] * len * t + n[1] * o]
  r.poly([at(0.08, 0), at(0.3, w), at(0.7, w * 0.9), at(1, 0), at(0.7, -w * 0.9), at(0.3, -w)], ramp[0])
  r.poly([at(0.12, 0), at(0.3, w * 0.9), at(0.7, w * 0.8), at(0.96, 0)], ramp[1])
  thick(r, at(0, 0), at(0.98, 0), ramp[2], 1)
}

const out: Record<string, Raster> = {}
const icon = (id: string, draw: (r: Raster) => void) => {
  const r = new Raster(S, S)
  draw(r)
  out[id] = r
}

/** A layer drawn and outlined on its own, then laid over (so it stands out against what is under it). */
function layer(r: Raster, draw: (l: Raster) => void, skip: string[] = []): void {
  const l = new Raster(S, S)
  draw(l)
  l.outline('k', skip)
  l.px.forEach((c, i) => c && (r.px[i] = c))
}
/** Holes punched: every pixel of the key `_` made empty again. */
const punch = (r: Raster) => r.px.forEach((v, i) => v === '_' && (r.px[i] = null))

const GILT: [string, string, string] = ['g2', 'g3', 'y3']

// ================================================================== the profession's own tree: gold and ivory

// Holy Nova: light broken out of a heart all round — a white core, a ring thrown wide, eight points; the mending in it
icon('holy-nova', (r) => {
  // the ring thrown out, seen a little from above
  r.ellipse(32, 34, 28, 21, 'g2')
  r.ellipse(32, 34, 25, 18, 'h2')
  r.ellipse(32, 34, 21, 14.5, '_')
  punch(r)
  r.outline('k')
  // the star at its heart
  layer(r, (l) => {
    star4(l, 32, 31, 25, 'g3', 'y3')
    const d = 12
    l.poly([[32 - d, 31 - d], [32 - 3, 31 - 6], [32, 31], [32 - 6, 31 - 3]], 'g2')
    l.poly([[32 + d, 31 - d], [32 + 3, 31 - 6], [32, 31], [32 + 6, 31 - 3]], 'g2')
    l.poly([[32 - d, 31 + d], [32 - 3, 31 + 6], [32, 31], [32 - 6, 31 + 3]], 'g2')
    l.poly([[32 + d, 31 + d], [32 + 3, 31 + 6], [32, 31], [32 + 6, 31 + 3]], 'g2')
    ball(l, 32, 31, 8, ['g3', 'y3', 'h4', 'c3'])
  })
  // what it mends
  for (const [x, y] of [[9, 12], [55, 13], [54, 55], [10, 54]] as const) {
    r.rect(x - 1, y - 3, 3, 7, 'p2')
    r.rect(x - 3, y - 1, 7, 3, 'p2')
    r.set(x, y, 'p3')
  }
  r.outline('k', ['g2', 'h2', 'g3', 'y3', 'h4', 'c3'])
})

// Purify: a drop of clear water with a cross of light in it, the dark washed off below
icon('purify', (r) => {
  // the dark it washes away, running off
  for (const [x, y, s] of [[14, 52, 3.4], [22, 58, 2.6], [50, 53, 3.2], [42, 59, 2.4], [8, 42, 2]] as const) {
    r.ellipse(x, y, s, s * 0.8, 'v1')
    r.ellipse(x - 0.6, y - 0.6, s * 0.5, s * 0.4, 'v2')
  }
  r.outline('k')
  // the drop
  layer(r, (l) => {
    l.ellipse(32, 38, 17, 17, 'l1')
    l.poly([[16.5, 32], [32, 2], [47.5, 32]], 'l1')
    l.ellipse(31, 37, 14.5, 14.5, 'l2')
    l.poly([[19, 31], [32, 7], [43, 31]], 'l2')
    l.ellipse(27, 33, 8, 9, 'l3')
    l.poly([[23, 28], [31, 12], [33, 28]], 'l3')
    l.ellipse(24.5, 30, 2.6, 3.6, 'l4')
    cross(l, 33, 24, 24, 5, ['h3', 'h4'])
  }, ['h3', 'h4'])
  for (const [x, y] of [[10, 14], [54, 20], [56, 38]] as const) sparkle(r, x, y, 2, 'h3', 'c3')
})

// ================================================================== the Paladin (and the Evangelist): holy white-gold, pale blue

// Aegis: one great shield of light before two lesser ones — the same shield on everyone who follows
icon('aegis', (r) => {
  layer(r, (l) => shield(l, 14, 16, 20, 30, 'g1', ['l1', 'l2']))
  layer(r, (l) => shield(l, 50, 16, 20, 30, 'g1', ['l1', 'l2']))
  layer(r, (l) => {
    shield(l, 32, 8, 36, 50, 'g2', ['h2', 'h4'])
    cross(l, 32, 17, 28, 6, GILT)
  })
  for (const [x, y] of [[8, 8], [56, 8], [32, 61]] as const) sparkle(r, x, y, 2, 'y3', 'c3')
})

// Returning Cross: a cross of gold thrown spinning, the road it flies out and home again curled round it
icon('returning-cross', (r) => {
  // its way: out, round, and home (an arrowhead where it comes back)
  arc(r, 31, 33, 25, 100, 395, 'h2', 3, 0.92)
  arc(r, 31, 33, 25, 110, 390, 'h4', 1, 0.92)
  r.poly([[21, 47], [34, 50], [24, 60]], 'h2')
  r.poly([[24, 50], [31, 51.5], [25.5, 57]], 'h4')
  r.outline('k')
  // the cross, turning
  layer(r, (l) => {
    thick(l, [18, 46], [44, 20], 'g2', 7)
    thick(l, [28, 20], [44, 36], 'g2', 7)
    thick(l, [17, 45], [43, 19], 'g3', 2)
    thick(l, [27, 21], [43, 37], 'g3', 2)
    l.ellipse(36, 28, 3, 3, 'y3')
    l.ellipse(36, 28, 1.2, 1.2, 'c3')
  })
  for (const [x, y] of [[52, 8], [9, 12], [56, 54]] as const) sparkle(r, x, y, 2, 'y3', 'c3')
})

// Revelation: heaven parted — a sun-eye between banks of cloud, its light let down in three shafts
icon('revelation', (r) => {
  // the shafts
  for (const [x0, x1, c0, c1] of [[26, 11, 'h1', 'h2'], [38, 53, 'h1', 'h2']] as const) {
    r.poly([[x0 - 4, 22], [x0 + 4, 22], [x1 + 4, 58], [x1 - 4, 58]], c0)
    r.poly([[x0 - 1.5, 22], [x0 + 1.5, 22], [x1 + 1.5, 58], [x1 - 1.5, 58]], c1)
  }
  r.poly([[26, 22], [38, 22], [40, 58], [24, 58]], 'h2')
  r.poly([[29, 22], [35, 22], [35, 58], [29, 58]], 'h4')
  r.outline('k')
  // the clouds drawn apart
  layer(r, (l) => cloud(l, [[5, 15, 8], [15, 10, 9], [9, 23, 6], [20, 20, 6]], ['q1', 'q2', 'q3']))
  layer(r, (l) => cloud(l, [[59, 15, 8], [49, 10, 9], [55, 23, 6], [44, 20, 6]], ['q1', 'q2', 'q3']))
  // the eye of heaven
  layer(r, (l) => {
    rays(l, 32, 14, 8, 14, 12, ['y3', 'g3'], -90, 1)
    l.poly([[19, 14], [26, 7.5], [38, 7.5], [45, 14], [38, 20.5], [26, 20.5]], 'g2')
    l.poly([[22, 14], [27, 9.5], [37, 9.5], [42, 14], [37, 18.5], [27, 18.5]], 'h4')
    l.ellipse(32, 14, 4, 4, 'l1')
    l.ellipse(32, 14, 1.8, 1.8, 'b1')
    l.set(31, 13, 'c3')
  }, ['y3', 'g3'])
  for (const [x, y] of [[14, 44], [50, 40], [32, 50]] as const) sparkle(r, x, y, 2, 'g3', 'h4')
})

// ================================================================== the Avenger (and the Sentence): black, violet, crimson

// Pyre of the Guilty: black fire broken up through a cracked floor
icon('pyre-of-the-guilty', (r) => {
  // the floor it breaks: slabs tilted apart
  r.poly([[2, 54], [20, 47], [29, 51], [26, 62], [4, 62]], 'm1')
  r.poly([[4, 55], [19, 49], [26, 52], [10, 57]], 'm2')
  r.poly([[62, 54], [44, 47], [35, 51], [38, 62], [60, 62]], 'm1')
  r.poly([[60, 55], [45, 49], [38, 52], [52, 57]], 'm2')
  r.outline('k')
  // the fire: three tongues, dark at the edge, blood at the heart
  layer(r, (l) => {
    flame(l, 16, 52, 30, 9, ['v0', 'v1', 'v2'])
    flame(l, 48, 52, 32, 9, ['v0', 'v1', 'v2'])
    flame(l, 32, 58, 54, 14, ['v0', 'v1', 'v2'])
    flame(l, 32, 58, 30, 8, ['x1', 'x2', 'x3'])
    l.ellipse(32, 53, 2.4, 3.4, 'x4')
    flame(l, 16, 52, 12, 4, ['x1', 'x2', 'x3'])
    flame(l, 48, 52, 13, 4, ['x1', 'x2', 'x3'])
  })
  for (const [x, y] of [[8, 14], [56, 10], [54, 30]] as const) sparkle(r, x, y, 2, 'x3', 'x4')
})

// Fallen Wing: one black wing spread, its pinions hanging, blood on its edge, a feather let fall
icon('fallen-wing', (r) => {
  layer(r, (l) => {
    // the arm of the wing, from its root (lower right) up and out to its wrist, and the pinions hung from it
    const top: P[] = [[54, 46], [50, 24], [40, 10], [26, 5], [10, 8], [4, 14]]
    const tips: P[] = [[6, 26], [11, 34], [17, 41], [24, 47], [31, 52], [39, 56], [47, 57]]
    l.poly([...top, ...tips], 'v0')
    // each pinion: a blade from the arm down to its tip
    const roots: P[] = [[10, 10], [17, 9], [24, 9], [31, 11], [38, 15], [44, 21], [49, 29]]
    tips.forEach((t, i) => {
      const a = roots[i]
      l.poly([[a[0] - 3, a[1] + 2], [a[0] + 3, a[1] + 3], [t[0] + 2, t[1] - 1], [t[0], t[1] + 1], [t[0] - 2, t[1] - 3]], i % 2 ? 'v2' : 'v1')
      thick(l, [a[0], a[1] + 3], [t[0], t[1] - 2], i % 2 ? 'v3' : 'v2', 1)
    })
    // the arm itself, and the coverts under it
    for (let i = 0; i < top.length - 1; i++) thick(l, top[i], top[i + 1], 'b2', 6)
    for (let i = 1; i < top.length - 1; i++) thick(l, [top[i][0], top[i][1]], [top[i + 1][0], top[i + 1][1]], 'b3', 1)
    for (const [x, y] of [[45, 27], [38, 19], [29, 14], [20, 13], [12, 14]] as const) (l.ellipse(x, y + 3, 3.4, 2.2, 'v1'), l.ellipse(x - 0.5, y + 2.5, 2, 1, 'v3'))
    // blood on its leading edge
    thick(l, [53, 44], [51, 26], 'x2', 2)
    thick(l, [50, 24], [41, 11], 'x3', 2)
    thick(l, [40, 10], [27, 5], 'x2', 1)
  })
  // what falls from it
  layer(r, (l) => feather(l, [56, 40], [60, 60], 3.4, ['v0', 'v1', 'v3']))
  for (const [x, y] of [[8, 46], [18, 56], [30, 60]] as const) drop(r, x, y, 2, 'x2', 'x4')
  r.outline('k')
})

// Road of Sorrows: the road up the hill between thorns, a cross on its crown against a red sky
icon('road-of-sorrows', (r) => {
  // the sky of that day: a low red sun behind the hill
  r.ellipse(32, 22, 17, 17, 'x1')
  r.ellipse(32, 22, 13.5, 13.5, 'x2')
  r.ellipse(32, 22, 9, 9, 'x3')
  r.outline('k')
  // the hill and the road run up it, wide at the foot
  layer(r, (l) => {
    l.poly([[0, 62], [0, 46], [14, 34], [26, 27], [38, 27], [50, 34], [64, 46], [64, 62]], 'v1')
    l.poly([[0, 62], [0, 52], [14, 41], [26, 33], [30, 33], [14, 62]], 'v2')
    l.poly([[14, 62], [50, 62], [36, 30], [29, 30]], 'c1')
    l.poly([[20, 62], [44, 62], [34.5, 32], [30.5, 32]], 'c2')
    // its stations: three stones across it, nearer and larger
    for (const [y, w] of [[38, 4], [46, 7], [55, 10]] as const) l.rect(32 - w, y, w * 2, 2, 'c1')
  })
  // the cross on the crown
  layer(r, (l) => cross(l, 32, 4, 27, 5, ['b1', 'b3']))
  // thorns either side of the way
  for (const side of [-1, 1]) {
    const pts: P[] = [[32 + side * 30, 60], [32 + side * 24, 50], [32 + side * 26, 42], [32 + side * 19, 37]]
    for (let i = 0; i < pts.length - 1; i++) thick(r, pts[i], pts[i + 1], 't2', 2)
    for (const [x, y, ox, oy] of [[28, 56, -5, -3], [24, 50, 5, -2], [25, 45, -5, -2], [22, 40, 4, -4]] as const) r.poly([[32 + side * x, y - 1], [32 + side * (x + ox), y + oy], [32 + side * x, y + 1]], 't3')
  }
  r.outline('k')
  for (const [x, y] of [[23, 50], [41, 44], [29, 58]] as const) drop(r, x, y, 1.6, 'x3', 'x4')
})

// ================================================================== the Inquisitor (and Doomsday): iron, fire, blood

// Witch Hunt: a torch and a pitchfork crossed, the brand glowing between them
icon('witch-hunt', (r) => {
  // the pitchfork, leaning right
  layer(r, (l) => {
    thick(l, [14, 60], [44, 18], 'w2', 3)
    thick(l, [14, 59], [43, 18], 'w3', 1)
    // its head: a bar across, three tines
    thick(l, [36, 14], [52, 24], 's1', 3)
    for (const [bx, by] of [[36, 14], [44, 19], [52, 24]] as const) {
      thick(l, [bx, by], [bx + 6, by - 11], 's2', 2)
      l.line(bx, by - 1, bx + 5, by - 11, 's4')
    }
  })
  // the torch, leaning left
  layer(r, (l) => {
    thick(l, [50, 60], [24, 22], 'w1', 4)
    thick(l, [49, 60], [23, 22], 'w2', 2)
    thick(l, [28, 28], [20, 17], 'b2', 6)
    flame(l, 17, 18, 22, 9, ['f1', 'f2', 'f3'])
    l.ellipse(17, 13, 2, 3, 'f4')
  })
  // the brand: a ring struck through with a saltire
  layer(r, (l) => {
    l.ellipse(32, 47, 9, 9, 'r2')
    l.ellipse(32, 47, 6.4, 6.4, 'f3')
    thick(l, [27, 42], [37, 52], 'r1', 2)
    thick(l, [37, 42], [27, 52], 'r1', 2)
    l.ellipse(32, 47, 1.4, 1.4, 'f4')
  })
  for (const [x, y] of [[8, 34], [58, 40], [30, 6]] as const) sparkle(r, x, y, 2, 'f3', 'f4')
})

// Excommunicate: the bell tolled, the candle put out — the door shut on one cast out
icon('excommunicate', (r) => {
  // the toll going out
  arc(r, 30, 30, 26, 150, 210, 'r2', 2)
  arc(r, 30, 30, 26, -30, 30, 'r2', 2)
  arc(r, 30, 30, 21, 155, 205, 'r3', 2)
  arc(r, 30, 30, 21, -25, 25, 'r3', 2)
  // the bell
  layer(r, (l) => {
    l.rect(27, 5, 6, 5, 's1')
    l.rect(28, 6, 2, 3, 's3')
    l.poly([[30, 9], [37, 13], [40, 22], [42, 36], [47, 44], [13, 44], [18, 36], [20, 22], [23, 13]], 'g1')
    l.poly([[30, 11], [35, 14], [38, 22], [40, 36], [43, 42], [17, 42], [20, 36], [22, 22], [25, 14]], 'g2')
    l.poly([[29, 12], [26, 15], [24, 23], [22, 36], [20, 41], [26, 41], [27, 23]], 'g3')
    l.rect(15, 41, 30, 3, 'g1')
    l.rect(16, 41, 10, 1, 'y3')
    l.ellipse(30, 47, 3.4, 3.4, 's1')
    l.ellipse(29, 46, 1.4, 1.4, 's3')
    // the mark of the ban on it
    thick(l, [25, 22], [35, 34], 'r1', 2)
    thick(l, [35, 22], [25, 34], 'r1', 2)
  })
  // the candle, snuffed: a curl of smoke
  layer(r, (l) => {
    l.rect(49, 44, 7, 16, 'c2')
    l.rect(49, 44, 2, 16, 'c3')
    l.rect(46, 59, 13, 3, 'g1')
    l.line(52, 44, 52, 41, 'b1')
  })
  for (const [x, y, s] of [[53, 37, 2], [55, 32, 2.4], [52, 27, 2], [55, 22, 1.6]] as const) r.ellipse(x, y, s, s, 'm2')
  for (const [x, y] of [[52, 36], [54, 31], [51, 26]] as const) r.set(x, y, 'm4')
  r.outline('k', ['r2', 'r3'])
})

// The Last Trumpet: a herald's long trumpet of gold sounded at a sun gone dark, its note going out in rings
icon('last-trumpet', (r) => {
  // the sun gone dark, a rim of fire left
  r.ellipse(15, 16, 13, 13, 'f2')
  r.ellipse(15, 16, 11.5, 11.5, 'f3')
  r.ellipse(15, 16, 10, 10, 'r1')
  r.ellipse(14, 17, 8, 8, 'b1')
  r.outline('k')
  // the note: rings thrown from the bell's mouth, up and to the right
  arc(r, 44, 20, 13, -92, 2, 'f4', 2)
  arc(r, 44, 20, 19, -86, -4, 'f3', 2)
  arc(r, 44, 20, 25, -78, -12, 'f2', 2)
  // the trumpet: a long tube from the lips (lower left), flaring to its bell (upper right)
  layer(r, (l) => {
    thick(l, [6, 58], [32, 32], 'g1', 5)
    thick(l, [6, 57], [32, 31], 'g2', 3)
    thick(l, [6, 56], [31, 31], 'g3', 1)
    l.poly([[29, 30], [34, 35], [42, 34], [53, 31], [33, 11], [30, 22]], 'g1')
    l.poly([[31, 30], [34, 33], [41, 32], [50, 29.5], [34.5, 14], [32, 23]], 'g2')
    l.poly([[31.5, 29], [33.5, 24], [35.5, 16.5], [39, 20], [35, 27]], 'g3')
    // its mouth, seen a little from the side
    thick(l, [33, 11], [53, 31], 'g3', 3)
    thick(l, [35, 14], [50, 29], 'w1', 1)
    // the lips' cup, and two rings on the tube
    l.ellipse(5, 59, 2.6, 2.6, 'g3')
    for (const t of [0.34, 0.62]) l.ellipse(6 + 26 * t, 58 - 26 * t, 2.8, 2.8, 'g3')
  })
  // the banner hung from it: red, a cross of fire on it
  layer(r, (l) => {
    l.poly([[16, 50], [27, 39], [40, 50], [36, 62], [31, 55], [25, 62]], 'r2')
    l.poly([[18, 50], [27, 41], [34, 48], [26, 54]], 'r3')
    cross(l, 29, 43, 13, 3, ['f3', 'f4'])
  })
  for (const [x, y] of [[58, 40], [52, 56], [34, 4]] as const) sparkle(r, x, y, 2, 'f3', 'f4')
})

// ---------------------------------------------------------------- write them (never over another's picture)

const MINE = Object.keys(out)
for (const id of MINE) {
  const path = join(OUT, 'skills', `${id}.png`)
  if (existsSync(path) && !process.argv.includes('--again')) throw new Error(`skills/${id}.png is already drawn (pass --again to redraw this file's own)`)
}
for (const [id, r] of Object.entries(out)) writeAtlas(`skills/${id}.png`, [[r]], PAL)
console.log(`${MINE.length} more cleric icons → public/assets/lsw/skills`)
