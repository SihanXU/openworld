// The icons of the assassin's eleven later skills (docs/advancement.md, 2026-12-25), one bold emblem each in the colours of
// the first set (skill-adv-assassin.ts): the first tree's plum and steel, the Necromancer's bone and grave-green, the
// Shadowdancer's indigo night and silver moon, the Demon Hunter's crimson, gold sigils and violet hexes.
//
//   npx tsx games/openworld/tools/src/art/skill-more-assassin.ts

import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { OUT } from './png.ts'
import { Raster, writeAtlas, type Palette } from './raster.ts'

const PAL: Palette = {
  k: [40, 18, 14, 255],
  // steel
  s1: [78, 84, 100, 255], s2: [138, 146, 162, 255], s3: [198, 205, 216, 255], s4: [246, 248, 252, 255],
  // wood and leather
  w1: [86, 46, 26, 255], w2: [136, 80, 42, 255], w3: [188, 124, 68, 255],
  // gold
  g1: [146, 92, 28, 255], g2: [212, 150, 50, 255], g3: [250, 208, 98, 255],
  // red, crimson
  r1: [116, 28, 30, 255], r2: [188, 50, 44, 255], r3: [234, 98, 72, 255],
  c1: [84, 12, 30, 255], c2: [150, 26, 50, 255], c3: [214, 62, 82, 255],
  // the night: indigo
  d1: [28, 26, 66, 255], d2: [52, 52, 120, 255], d3: [96, 100, 180, 255], d4: [170, 178, 234, 255],
  // the moon: ivory
  o1: [176, 164, 130, 255], o2: [222, 212, 178, 255], o3: [250, 246, 228, 255],
  // purple shadow, plum
  v1: [56, 28, 86, 255], v2: [106, 58, 148, 255], v3: [168, 108, 210, 255], v4: [226, 192, 252, 255],
  // poison: green, and a sickly yellow-green
  p1: [36, 104, 48, 255], p2: [76, 176, 66, 255], p3: [146, 228, 106, 255], p4: [222, 255, 190, 255],
  q1: [96, 112, 26, 255], q2: [156, 178, 46, 255], q3: [214, 230, 110, 255],
  // teal ribbons, wind
  t1: [36, 116, 116, 255], t2: [78, 178, 168, 255], t3: [160, 232, 214, 255],
  // smoke, iron
  m1: [86, 86, 94, 255], m2: [136, 136, 146, 255], m3: [188, 188, 198, 255], m4: [230, 230, 236, 255],
  b1: [28, 28, 38, 255], b2: [58, 58, 74, 255], b3: [100, 100, 122, 255],
  // bright
  f3: [255, 196, 76, 255], f4: [255, 242, 172, 255],
}

const S = 64
type P = [number, number]
type Ramp = [string, string, string, string?]
const STEEL: Ramp = ['s1', 's2', 's3', 's4']
const SOUL: Ramp = ['t1', 't2', 't3']
const NONE = null as unknown as string

const thick = (r: Raster, a: P, b: P, c: string, w: number) => r.line(a[0], a[1], b[0], b[1], c, w)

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

function blade(r: Raster, a: P, b: P, h: number, ramp: Ramp = STEEL): void {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1])
  const d: P = [(b[0] - a[0]) / len, (b[1] - a[1]) / len]
  const n: P = [-d[1], d[0]]
  const at = (t: number, o: number): P => [a[0] + d[0] * t + n[0] * o, a[1] + d[1] * t + n[1] * o]
  r.poly([at(0, h), at(len - h * 2.2, h), b, at(len - h * 2.2, -h), at(0, -h)], ramp[1])
  thick(r, at(0, -h + 0.6), at(len - h * 2.2, -h + 0.6), ramp[0], 1)
  thick(r, at(0, h * 0.35), at(len - h * 1.8, h * 0.35), ramp[2], 1)
  if (ramp[3]) thick(r, at(len - h * 3, h * 0.35), at(len - 1, 0), ramp[3], 1)
}

/** A dagger: blade from the guard to the point, a crossguard, a grip, a pommel (the grip's and guard's colours given). */
function dagger(r: Raster, hilt: P, point: P, h: number, grip = 7, ramp: Ramp = STEEL, guard = 'g2', wrap = 'w2'): void {
  const len = Math.hypot(point[0] - hilt[0], point[1] - hilt[1])
  const d: P = [(point[0] - hilt[0]) / len, (point[1] - hilt[1]) / len]
  const n: P = [-d[1], d[0]]
  blade(r, hilt, point, h, ramp)
  const g = h + 3
  thick(r, [hilt[0] + n[0] * g, hilt[1] + n[1] * g], [hilt[0] - n[0] * g, hilt[1] - n[1] * g], guard, 2)
  const end: P = [hilt[0] - d[0] * grip, hilt[1] - d[1] * grip]
  thick(r, [hilt[0] - d[0] * 2, hilt[1] - d[1] * 2], end, wrap, 2)
  r.ellipse(end[0] - d[0], end[1] - d[1], 1.6, 1.6, guard)
}

function sparkle(r: Raster, x: number, y: number, s: number, c: string, core = c): void {
  r.line(x - s, y, x + s, y, c)
  r.line(x, y - s, x, y + s, c)
  r.set(x, y, core)
}

/** A crescent: a disc with a second disc cut out of it (offset toward the upper right). */
function crescent(r: Raster, cx: number, cy: number, rad: number, cut: P, ramp: Ramp): void {
  const tmp = new Raster(S, S)
  tmp.ellipse(cx, cy, rad, rad, ramp[1])
  tmp.ellipse(cx - rad * 0.25, cy + rad * 0.2, rad * 0.55, rad * 0.55, ramp[2])
  if (ramp[3]) tmp.ellipse(cx - rad * 0.45, cy + rad * 0.35, rad * 0.2, rad * 0.2, ramp[3])
  tmp.ellipse(cx + cut[0], cy + cut[1], rad * 0.86, rad * 0.86, NONE)
  for (let i = 0; i < tmp.px.length; i++) if (tmp.px[i]) r.px[i] = tmp.px[i]
}

/** Drops of a colour (falling: a round body, a bright glint). */
function drop(r: Raster, x: number, y: number, s: number, ramp: Ramp): void {
  r.ellipse(x, y, s, s * 1.2, ramp[0])
  r.ellipse(x - s * 0.15, y, s * 0.75, s, ramp[1])
  r.poly([[x - s * 0.6, y - s * 0.5], [x, y - s * 2.4], [x + s * 0.6, y - s * 0.5]], ramp[1])
  r.set(x - s * 0.35, y - s * 0.3, ramp[2])
}

/** A hooded figure's silhouette (a cloak and an empty hood) in one ramp: dark, body, a rim of light. */
function hooded(r: Raster, cx: number, top: number, h: number, ramp: Ramp, eyes?: string): void {
  const w = h * 0.42
  r.poly([[cx - w, top + h], [cx - w * 0.62, top + h * 0.32], [cx, top + h * 0.16], [cx + w * 0.62, top + h * 0.32], [cx + w, top + h]], ramp[0])
  r.ellipse(cx, top + h * 0.2, h * 0.18, h * 0.2, ramp[0])
  r.poly([[cx - w * 0.78, top + h], [cx - w * 0.45, top + h * 0.4], [cx - w * 0.08, top + h * 0.3], [cx - w * 0.2, top + h]], ramp[1])
  r.ellipse(cx - h * 0.04, top + h * 0.17, h * 0.11, h * 0.12, ramp[1])
  r.ellipse(cx, top + h * 0.22, h * 0.09, h * 0.08, ramp[3] ?? 'b1')
  if (eyes) {
    r.set(cx - h * 0.04, top + h * 0.21, eyes)
    r.set(cx + h * 0.04, top + h * 0.21, eyes)
  }
  r.line(cx - w * 0.6, top + h * 0.34, cx - w * 0.95, top + h - 1, ramp[2])
}

/** A skull, front on: the dome, a jaw of teeth, two hollow eyes (a glint of `glow` in each), a nose (a ramp of bone). */
function skull(r: Raster, cx: number, cy: number, s: number, ramp: Ramp, glow?: string): void {
  r.ellipse(cx, cy, s, s * 0.88, ramp[0])
  r.ellipse(cx - s * 0.1, cy - s * 0.12, s * 0.84, s * 0.72, ramp[1])
  r.ellipse(cx - s * 0.38, cy - s * 0.42, s * 0.28, s * 0.2, ramp[2])
  r.rect(cx - s * 0.5, cy + s * 0.6, s, s * 0.45, ramp[1])
  r.rect(cx - s * 0.5, cy + s * 0.95, s, Math.max(1, s * 0.12), ramp[0])
  for (let x = cx - s * 0.5 + 2; x < cx + s * 0.5 - 1; x += 3) r.line(x, cy + s * 0.62, x, cy + s * 1.0, ramp[0])
  for (const d of [-1, 1]) {
    r.ellipse(cx + d * s * 0.4, cy + s * 0.08, s * 0.26, s * 0.24, 'b1')
    if (glow) r.set(cx + d * s * 0.4, cy + s * 0.08, glow)
  }
  r.poly([[cx, cy + s * 0.3], [cx - s * 0.13, cy + s * 0.52], [cx + s * 0.13, cy + s * 0.52]], 'b1')
}

/** A smooth path through points (Catmull-Rom), sampled. */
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

/** One part drawn by itself, outlined, and laid over what is there. */
function layer(r: Raster, draw: (l: Raster) => void): void {
  const l = new Raster(S, S)
  draw(l)
  l.outline('k')
  l.px.forEach((c, i) => c && (r.px[i] = c))
}

/** A ribbon through points, its width running from one to another: a dark edge, a body, a light along it. */
function ribbon(r: Raster, pts: P[], w0: number, w1: number, ramp: Ramp): void {
  const c = curve(pts, 14)
  ;([[0, 1], [1, 0.68], [2, 0.26]] as const).forEach(([tone, k]) => c.forEach(([x, y], i) => {
    const w = (w0 + ((w1 - w0) * i) / (c.length - 1)) * k
    r.ellipse(x, y, w, w, ramp[tone])
  }))
}

/** A long bone from one knuckle to the other. */
function bone(r: Raster, a: P, b: P, w: number): void {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1])
  const n: P = [-(b[1] - a[1]) / len, (b[0] - a[0]) / len]
  thick(r, a, b, 'o1', w + 1)
  thick(r, a, b, 'o2', w)
  for (const p of [a, b]) for (const d of [-1, 1]) {
    const x = p[0] + n[0] * d * w * 0.7, y = p[1] + n[1] * d * w * 0.7
    r.ellipse(x, y, w * 0.8, w * 0.8, 'o2')
    r.ellipse(x - 0.6, y - 0.6, w * 0.4, w * 0.4, 'o3')
  }
}

/** A wailing face: a long head, hollow eyes drawn down, the mouth a pit, its foot torn. */
function wail(r: Raster, cx: number, cy: number, s: number, ramp: Ramp): void {
  layer(r, (l) => {
    l.ellipse(cx, cy, s, s * 1.1, ramp[0])
    l.poly([[cx - s, cy], [cx + s, cy], [cx + s * 0.8, cy + s * 1.9], [cx + s * 0.35, cy + s * 1.35], [cx, cy + s * 2.1], [cx - s * 0.35, cy + s * 1.35], [cx - s * 0.8, cy + s * 1.9]], ramp[0])
    l.ellipse(cx - s * 0.1, cy - s * 0.06, s * 0.8, s * 0.92, ramp[1])
    l.ellipse(cx - s * 0.35, cy - s * 0.5, s * 0.36, s * 0.26, ramp[2])
    for (const d of [-1, 1]) l.ellipse(cx + d * s * 0.38, cy - s * 0.02, s * 0.2, s * 0.32, 'b1')
    l.ellipse(cx, cy + s * 0.8, s * 0.28, s * 0.42, 'b1')
  })
}

const out: Record<string, Raster> = {}
const icon = (id: string, draw: (r: Raster) => void) => {
  const r = new Raster(S, S)
  draw(r)
  out[id] = r
}

// ================================================================ the first tree: plum and steel

// Backstep: a plum arrow bent back over itself — sprung away — and the knife thrown out of it
icon('backstep', (r) => {
  layer(r, (l) => {
    arc(l, 34, 32, 19, -180, 40, 'v1', 10)
    arc(l, 34, 32, 19, -180, 40, 'v2', 7)
    arc(l, 33, 31, 20, -170, -40, 'v3', 2)
    l.poly([[2, 31], [28, 31], [15, 48]], 'v1')
    l.poly([[6, 32], [24, 32], [15, 44]], 'v2')
    l.line(8, 32, 22, 32, 'v3')
  })
  layer(r, (l) => dagger(l, [30, 38], [58, 58], 3.4, 8, STEEL, 'g2', 'v2'))
  sparkle(r, 55, 8, 2, 'v3', 'v4')
})

// Rupture: a wound torn wide, the blade coming out of it, what was in it thrown after
icon('rupture', (r) => {
  layer(r, (l) => {
    const c: P = [27, 36]
    const spikes: P[] = []
    for (let i = 0; i < 18; i++) {
      const t = (i * Math.PI) / 9
      const rad = i % 2 ? 12 : [25, 19, 23][i % 3]
      spikes.push([c[0] + Math.cos(t) * rad, c[1] + Math.sin(t) * rad])
    }
    l.poly(spikes, 'c1')
    l.poly(spikes.map(([x, y]) => [c[0] + (x - c[0]) * 0.78, c[1] + (y - c[1]) * 0.78] as P), 'r2')
    // the wound itself, a lens of the dark with a lit lip
    l.poly([[10, 24], [28, 27], [44, 50], [24, 44]], 'r3')
    l.poly([[13, 27], [27, 30], [41, 48], [25, 42]], 'b1')
  })
  layer(r, (l) => dagger(l, [48, 15], [26, 38], 3.6, 9, STEEL, 'g2', 'v2'))
  layer(r, (l) => {
    drop(l, 54, 40, 3.4, ['c1', 'r2', 'r3'])
    drop(l, 48, 56, 2.6, ['c1', 'r2', 'r3'])
    drop(l, 8, 57, 2.4, ['c1', 'r2', 'r3'])
  })
})

// ================================================================ the Necromancer: bone and grave-green

// Grasp of the Dead: two dead hands out of the ground, shut round a boot
icon('grasp-of-the-dead', (r) => {
  layer(r, (l) => {
    l.ellipse(32, 56, 29, 7, 'w1')
    l.ellipse(32, 55, 24, 4, 'b1')
  })
  layer(r, (l) => {
    l.poly([[23, 3], [41, 3], [40, 40], [53, 45], [54, 53], [23, 53]], 'w2')
    l.rect(22, 3, 20, 7, 'w3')
    l.poly([[25, 11], [30, 11], [30, 48], [25, 48]], 'w3')
    l.rect(23, 50, 32, 4, 'w1')
  })
  for (const side of [-1, 1]) {
    const x = (d: number) => 32 + side * d
    const y0 = side < 0 ? 14 : 21
    layer(r, (l) => {
      thick(l, [x(21), 57], [x(18), y0 + 8], 'p1', 8)
      thick(l, [x(21), 57], [x(18), y0 + 8], 'p2', 5)
      l.ellipse(x(17), y0 + 6, 6, 8, 'p2')
    })
    for (let i = 0; i < 4; i++) layer(r, (l) => {
      thick(l, [x(18), y0 + i * 4.5], [x(3 + (i % 2)), y0 + 1 + i * 4.5], 'p2', 3)
      thick(l, [x(16), y0 - 0.5 + i * 4.5], [x(6), y0 + i * 4.5], 'p3', 1)
      l.set(x(3 + (i % 2)), y0 + 1 + i * 4.5, 'p4')
    })
  }
  // the boot's foot, before the arm
  layer(r, (l) => {
    l.poly([[23, 43], [40, 41], [52, 45], [55, 53], [23, 53]], 'w2')
    l.poly([[25, 44], [39, 43], [48, 46], [25, 47]], 'w3')
    l.rect(23, 52, 33, 4, 'w1')
  })
})

// Bone Burst: the raised spent — bones flung every way out of one green flash
icon('bone-burst', (r) => {
  layer(r, (l) => {
    l.ellipse(32, 32, 16, 16, 'p1')
    l.ellipse(32, 32, 13, 13, 'p2')
  })
  for (let i = 0; i < 6; i++) {
    const t = ((i * 60 + 15) * Math.PI) / 180
    const at = (d: number): P => [32 + Math.cos(t) * d, 32 + Math.sin(t) * d]
    layer(r, (l) => bone(l, at(11), at(26), 3))
  }
  layer(r, (l) => {
    l.ellipse(32, 32, 9, 9, 'p3')
    l.ellipse(32, 32, 6, 6, 'p4')
  })
})

// Soul Siphon: one line of soul-fire run through skull after skull, down into the heart that drinks it
icon('soul-siphon', (r) => {
  layer(r, (l) => ribbon(l, [[56, 8], [34, 12], [46, 30], [28, 32], [20, 44]], 2.5, 5.5, SOUL))
  for (const [x, y, s] of [[52, 10, 7], [44, 31, 8]] as const) layer(r, (l) => skull(l, x, y, s, SOUL, 't3'))
  layer(r, (l) => {
    for (const [ramp, k] of [['c1', 1], ['c2', 0.82], ['c3', 0.42]] as const) {
      const cx = 19 - (1 - k) * 4, cy = 46 - (1 - k) * 4
      for (const d of [-1, 1]) l.ellipse(cx + d * 6.5 * k, cy - 4 * k, 7.5 * k, 7.5 * k, ramp)
      l.poly([[cx - 13.4 * k, cy - 1 * k], [cx + 13.4 * k, cy - 1 * k], [cx, cy + 15 * k]], ramp)
    }
  })
  sparkle(r, 12, 14, 2, 't3', 'p4')
})

// ================================================================ the Shadowdancer: indigo night, a silver moon

// Decoy: a shade hung on strings — somebody else's hand moves it
icon('decoy', (r) => {
  for (const [a, b] of [[[12, 11], [17, 45]], [[32, 8], [32, 24]], [[52, 11], [47, 45]]] as [P, P][]) thick(r, a, b, 'o2', 1)
  layer(r, (l) => {
    thick(l, [9, 11], [55, 11], 'w2', 5)
    thick(l, [9, 10], [55, 10], 'w3', 1)
    thick(l, [32, 3], [32, 18], 'w2', 5)
    thick(l, [31, 4], [31, 17], 'w3', 1)
  })
  layer(r, (l) => {
    hooded(l, 32, 20, 41, ['d1', 'd2', 'd3', 'b1'])
    for (const d of [-1, 1]) l.rect(32 + d * 3.4 - 1, 28, 3, 2, 'o3')
  })
  for (const x of [17, 47]) layer(r, (l) => l.ellipse(x, 47, 2.4, 2.4, 'o3'))
})

// Shadow Passage: down into one pool of the dark and up out of another, blade first
icon('shadow-passage', (r) => {
  layer(r, (l) => ribbon(l, [[14, 49], [30, 58], [50, 53]], 3, 4, ['d1', 'd2', 'd3']))
  for (const [x, y, w] of [[15, 45, 13], [46, 49, 16]] as const) layer(r, (l) => {
    l.ellipse(x, y, w, w * 0.46, 'd3')
    l.ellipse(x, y, w - 2, w * 0.46 - 2, 'd1')
    l.ellipse(x, y + 1, w - 5, w * 0.46 - 4, 'b1')
  })
  // the arm and the blade out of the far one
  layer(r, (l) => {
    l.poly([[38, 50], [40, 33], [50, 33], [54, 50]], 'd2')
    l.poly([[40, 49], [42, 34], [45, 34], [45, 49]], 'd3')
  })
  layer(r, (l) => dagger(l, [43, 27], [22, 5], 3.8, 7, STEEL, 'o2', 'd3'))
  layer(r, (l) => {
    l.ellipse(46, 31, 5, 4.5, 'd3')
    l.ellipse(45, 30, 2.6, 2, 'd4')
  })
  for (const [x, y] of [[10, 30], [18, 34], [13, 22]] as const) sparkle(r, x, y, 1, 'd3', 'd4')
})

// Phantom Flurry: under the moon, blades of shadow come in from every side
icon('phantom-flurry', (r) => {
  layer(r, (l) => crescent(l, 32, 32, 17, [8, -6], ['o1', 'o2', 'o3', 's4']))
  for (let i = 0; i < 5; i++) {
    const t = ((i * 72 + 18) * Math.PI) / 180
    // (each a little aside of the middle: a wheel of them, not a star)
    const at = (d: number, o: number): P => [32 + Math.cos(t) * d - Math.sin(t) * o, 32 + Math.sin(t) * d + Math.cos(t) * o]
    layer(r, (l) => dagger(l, at(26, 5), at(11, 5), 2.8, 3, i % 2 ? ['d1', 'd2', 'd3', 'd4'] : ['v1', 'v2', 'v3', 'v4'], 's3', 'b2'))
  }
})

// ================================================================ the Demon Hunter: crimson, gold, violet

// Demon Hook: a barbed hook of crimson iron on a chain of violet links
icon('demon-hook', (r) => {
  for (let i = 0; i < 4; i++) layer(r, (l) => {
    const x = 57 - i * 6.5, y = 7 + i * 6.5
    if (i % 2) thick(l, [x + 3, y - 3], [x - 3, y + 3], 'v3', 3)
    else {
      l.ellipse(x, y, 5.5, 5.5, 'v2')
      arc(l, x, y, 4.5, 150, 300, 'v4', 1)
      l.ellipse(x, y, 2, 2, NONE)
    }
  })
  layer(r, (l) => {
    const hook = curve([[35, 30], [43, 41], [36, 54], [21, 54], [12, 42], [14, 30]], 14)
    hook.forEach(([x, y], i) => l.ellipse(x, y, 5.6 - i * 0.035, 5.6 - i * 0.035, 'c1'))
    hook.forEach(([x, y], i) => l.ellipse(x, y, 4 - i * 0.03, 4 - i * 0.03, 'c2'))
    hook.forEach(([x, y]) => l.ellipse(x - 1, y - 1, 1.2, 1.2, 'c3'))
    // the point and its barb
    l.poly([[8, 34], [15, 11], [21, 34]], 'c2')
    l.poly([[19, 33], [29, 37], [18, 43]], 'c2')
    l.line(13, 31, 15, 16, 'c3')
  })
  layer(r, (l) => {
    l.ellipse(34, 30, 5, 5, 'g2')
    l.ellipse(33, 29, 2.4, 2.4, 'g3')
  })
})

// Exorcise: the written word split down its middle, and what it held driven out above it
icon('exorcise', (r) => {
  layer(r, (l) => {
    l.poly([[10, 32], [30, 28], [26, 42], [31, 48], [27, 62], [12, 60]], 'g3')
    l.poly([[10, 32], [14, 31], [16, 60], [12, 60]], 'f4')
  })
  layer(r, (l) => {
    l.poly([[35, 28], [54, 32], [52, 60], [32, 62], [36, 49], [31, 42]], 'g3')
    l.poly([[50, 31], [54, 32], [52, 60], [48, 60]], 'g2')
  })
  // its letter, broken with it
  for (const [a, b] of [[[16, 40], [24, 38]], [[20, 36], [20, 55]], [[16, 50], [25, 50]], [[40, 38], [48, 40]], [[44, 36], [43, 55]], [[38, 50], [47, 51]]] as [P, P][]) thick(r, a, b, 'c2', 2)
  wail(r, 32, 15, 11, ['v2', 'v3', 'v4'])
  sparkle(r, 9, 16, 3, 'f3', 'f4')
  sparkle(r, 55, 14, 3, 'f3', 'f4')
})

// Wailing Host: a file of wailing faces coming on, the foremost huge
icon('wailing-host', (r) => {
  layer(r, (l) => {
    ribbon(l, [[55, 9], [48, 17], [30, 30]], 4, 8, ['b1', 'd1', 'v1'])
    ribbon(l, [[56, 35], [46, 40], [30, 42]], 4, 7, ['b1', 'd1', 'v1'])
    ribbon(l, [[33, 8], [28, 14], [24, 26]], 3, 7, ['b1', 'd1', 'v1'])
  })
  wail(r, 52, 11, 6, ['v1', 'v2', 'v3'])
  wail(r, 31, 9, 5, ['v1', 'v2', 'v3'])
  wail(r, 53, 36, 7.5, ['v1', 'v2', 'v3'])
  wail(r, 24, 32, 14.5, ['v2', 'v3', 'v4'])
  for (const d of [-1, 1]) r.rect(24 + d * 5.5 - 1, 32, 2, 2, 'c3')
})

// ---------------------------------------------------------------- write them (never over another's picture)

const MINE = Object.keys(out)
for (const id of MINE) {
  const path = join(OUT, 'skills', `${id}.png`)
  if (existsSync(path) && !process.argv.includes('--again')) throw new Error(`skills/${id}.png is already drawn (pass --again to redraw this file's own)`)
}
for (const [id, r] of Object.entries(out)) writeAtlas(`skills/${id}.png`, [[r]], PAL)
console.log(`${MINE.length} more assassin icons → public/assets/lsw/skills`)
