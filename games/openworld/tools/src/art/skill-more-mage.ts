// More of the mage's skill icons (content advancement.ts, "more of each"): eleven active skills — the first tree's
// Arcane Torrent and Kinetic Wave in the arcane's violet; the Cryomancer's Comet and Ice Barrier and Everwinter's Absolute
// Zero in ice blue and white; the Pyromancer's Living Bomb and Flamestrike and the Worldfire's Phoenix Flight in fire
// orange and red; the Stormcaller's Ball Lightning and Magnetize and the Wrath of Heaven's Lightning Rod in lightning
// yellow on violet and steel. 64x64, by code, in the look of skill-adv-mage.ts: one bold emblem on a clear ground, a dark
// outline round it, three or four tones a colour, a few bright accents.
//
//   npx tsx games/openworld/tools/src/art/skill-more-mage.ts

import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { OUT } from './png.ts'
import { Raster, writeAtlas, type Palette } from './raster.ts'

const PAL: Palette = {
  k: [40, 18, 14, 255],
  s1: [78, 84, 100, 255], s2: [138, 146, 162, 255], s3: [198, 205, 216, 255], s4: [246, 248, 252, 255],
  w1: [86, 46, 26, 255], w2: [136, 80, 42, 255], w3: [188, 124, 68, 255],
  g1: [146, 92, 28, 255], g2: [212, 150, 50, 255], g3: [250, 208, 98, 255],
  r1: [116, 28, 30, 255], r2: [188, 50, 44, 255], r3: [234, 98, 72, 255],
  f1: [196, 64, 28, 255], f2: [240, 126, 38, 255], f3: [255, 196, 76, 255], f4: [255, 242, 172, 255],
  v1: [56, 28, 86, 255], v2: [106, 58, 148, 255], v3: [168, 108, 210, 255], v4: [226, 192, 252, 255],
  i1: [46, 96, 158, 255], i2: [98, 168, 220, 255], i3: [170, 220, 246, 255], i4: [236, 250, 255, 255],
  m1: [86, 86, 94, 255], m2: [136, 136, 146, 255], m3: [188, 188, 198, 255], m4: [230, 230, 236, 255],
  y1: [198, 146, 28, 255], y2: [250, 218, 60, 255], y3: [255, 250, 182, 255],
  b1: [28, 28, 38, 255], b2: [58, 58, 74, 255], b3: [100, 100, 122, 255],
  e1: [78, 52, 38, 255], e2: [120, 84, 54, 255], e3: [166, 120, 80, 255],
  n1: [30, 54, 128, 255], n2: [56, 102, 200, 255],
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

/** A tongue of flame standing on (cx, by), w wide and h tall, leaning a little; its layers from the outer red to the white heart. */
function flame(r: Raster, cx: number, by: number, w: number, h: number, lean = 0, ramp: string[] = ['r2', 'f2', 'f3', 'f4']): void {
  const layer = (s: number, c: string) => {
    const W = w * s
    const H = h * s
    const L = lean * s
    r.poly(
      [
        [cx - W * 0.5, by - H * 0.22],
        [cx - W * 0.42, by - H * 0.5],
        [cx - W * 0.18 + L * 0.5, by - H * 0.72],
        [cx + L, by - H],
        [cx + W * 0.12 + L * 0.6, by - H * 0.74],
        [cx + W * 0.34 + L * 0.3, by - H * 0.6],
        [cx + W * 0.5, by - H * 0.3],
        [cx + W * 0.36, by - H * 0.04],
        [cx, by],
        [cx - W * 0.36, by - H * 0.04],
      ],
      c,
    )
  }
  ramp.forEach((c, i) => layer([1, 0.72, 0.48, 0.26][i], c))
}

/** A snowflake: three bars through its heart, each arm forked twice. */
function snowflake(r: Raster, cx: number, cy: number, rad: number, c: string, w = 2, tip = c): void {
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 - Math.PI / 2
    const end: P = [cx + Math.cos(a) * rad, cy + Math.sin(a) * rad]
    thick(r, [cx, cy], end, c, w)
    for (const t of [0.5, 0.78]) {
      const m: P = [cx + Math.cos(a) * rad * t, cy + Math.sin(a) * rad * t]
      for (const s of [-1, 1]) {
        const b = a + s * 0.75
        r.line(m[0], m[1], m[0] + Math.cos(b) * rad * 0.24, m[1] + Math.sin(b) * rad * 0.24, c)
      }
    }
    r.set(end[0], end[1], tip)
  }
}

/** A bolt of lightning along its turns: its body, a bright core. */
function bolt(r: Raster, pts: P[], w = 3, body = 'y2', core = 'y3'): void {
  for (let i = 0; i + 1 < pts.length; i++) thick(r, pts[i], pts[i + 1], body, w)
  for (let i = 0; i + 1 < pts.length; i++) thick(r, pts[i], pts[i + 1], core, 1)
}

const out: Record<string, Raster> = {}
const icon = (id: string, draw: (r: Raster) => void) => {
  const r = new Raster(S, S)
  draw(r)
  out[id] = r
}

// ---------------------------------------------------------------- the first tree: the arcane

// Arcane Torrent: a staff's head, and raw magic poured out of it in one widening flood, torn at its far end
icon('arcane-torrent', (r) => {
  // the flood: narrow at the stone, wide and ragged where it breaks — three tongues at its head
  r.poly([[20, 40], [34, 14], [46, 2], [50, 12], [60, 6], [58, 18], [63, 22], [56, 30], [60, 38], [48, 40], [26, 47]], 'v1')
  r.poly([[21, 41], [35, 17], [45, 6], [48, 15], [57, 10], [55, 20], [59, 23], [53, 30], [55, 36], [47, 37], [26, 45]], 'v2')
  r.poly([[22, 41], [37, 21], [45, 12], [47, 19], [54, 15], [52, 22], [55, 25], [50, 30], [45, 33], [26, 44]], 'v3')
  r.poly([[22, 42], [40, 24], [47, 20], [51, 22], [47, 28], [26, 43]], 'v4')
  r.poly([[23, 42], [42, 26], [48, 23], [44, 28]], 's4')
  // the run of it: dark threads drawn along the flow
  r.line(30, 30, 43, 10, 'v1')
  r.line(36, 40, 54, 33, 'v1')
  r.line(33, 27, 41, 16, 'v4')
  r.outline('k', ['v4', 's4'])
  // drops of it thrown ahead
  for (const [x, y] of [[57, 2], [62, 12], [61, 30], [54, 44]] as const) r.rect(x, y, 2, 2, 'v4')
  // the staff: its shaft from the corner, the claw that holds the stone, the stone alight
  thick(r, [4, 60], [17, 47], 'w1', 5)
  thick(r, [4, 59], [16, 47], 'w2', 3)
  r.line(5, 57, 15, 47, 'w3')
  r.poly([[13, 44], [19, 38], [22, 41], [20, 44], [26, 46], [23, 50], [16, 51]], 'g1')
  r.poly([[15, 44], [19, 40], [20, 44], [24, 47], [22, 49], [17, 49]], 'g2')
  r.outline('k', ['v1', 'v2', 'v3', 'v4', 's4'])
  ball(r, 21, 43, 5, ['v2', 'v3', 'v4', 's4'])
  r.outline('k', ['v1', 'v2', 'v3', 'v4', 's4'])
  sparkle(r, 8, 16, 2, 'v4', 's4')
  sparkle(r, 24, 6, 1, 'v4', 's4')
})

// Kinetic Wave: a shock thrown out every way from a heart — a ring of force going out, and the four ways it drives
icon('kinetic-wave', (r) => {
  // the wave itself: one heavy ring, a thin one run out ahead of it
  arc(r, 32, 32, 17, 0, 360, 'v1', 5)
  arc(r, 32, 32, 17, 0, 360, 'v2', 3)
  arc(r, 32, 32, 18, 200, 290, 'v4', 1)
  for (const a of [22, 112, 202, 292]) arc(r, 32, 32, 25, a, a + 46, 'v3', 2)
  r.outline('k')
  // the four ways it drives: an arrowhead out at each corner
  for (const a of [-45, 45, 135, 225]) {
    const c = Math.cos((a * Math.PI) / 180), d = Math.sin((a * Math.PI) / 180)
    const tip: P = [32 + c * 30, 32 + d * 30], base: P = [32 + c * 21, 32 + d * 21]
    const nx = -d * 6, ny = c * 6
    r.poly([tip, [base[0] + nx, base[1] + ny], [base[0] - nx, base[1] - ny]], 'v3')
    r.poly([tip, [base[0] + nx * 0.4, base[1] + ny * 0.4], [base[0] - nx * 0.4, base[1] - ny * 0.4]], 'v4')
  }
  r.outline('k')
  // the heart it leaves from: a hard white star
  r.poly([[32, 22], [34, 30], [42, 32], [34, 34], [32, 42], [30, 34], [22, 32], [30, 30]], 'v4')
  r.poly([[32, 27], [33, 31], [37, 32], [33, 33], [32, 37], [31, 33], [27, 32], [31, 31]], 's4')
  r.outline('k', ['s4'])
})

// ---------------------------------------------------------------- the Cryomancer: ice

// Comet: a great stone of ice come down out of the sky, its cold streaming up behind it to the corner
icon('comet', (r) => {
  // the tail: as wide as the stone where it leaves it, drawn out to a point — three streamers, the middle the longest
  r.poly([[16, 28], [62, 0], [42, 46]], 'i1')
  r.poly([[19, 29], [58, 4], [40, 43]], 'i2')
  r.poly([[23, 30], [54, 8], [38, 40]], 'i3')
  r.poly([[27, 32], [50, 12], [36, 38]], 'i4')
  r.poly([[30, 16], [48, 0], [38, 18]], 'i2')
  r.poly([[46, 32], [63, 20], [48, 38]], 'i2')
  r.outline('k', ['i4'])
  // the stone: a cut crystal, its facets from dark to white
  const body: P[] = [[4, 46], [10, 32], [24, 26], [38, 32], [40, 46], [28, 60], [12, 58]]
  r.poly(body, 'i1')
  r.poly([[10, 32], [24, 26], [22, 42]], 'i3')
  r.poly([[24, 26], [38, 32], [22, 42]], 'i2')
  r.poly([[4, 46], [10, 32], [22, 42]], 'i4')
  r.poly([[4, 46], [22, 42], [12, 58]], 'i3')
  r.poly([[22, 42], [28, 60], [12, 58]], 'i2')
  r.line(22, 42, 40, 46, 'i3')
  r.line(6, 45, 11, 34, 's4')
  r.outline('k')
  // chips knocked off it
  for (const [x, y] of [[46, 54], [54, 46], [50, 60]] as const) {
    r.poly([[x - 2, y], [x, y - 3], [x + 2, y], [x, y + 2]], 'i3')
    r.set(x, y - 1, 'i4')
  }
  r.outline('k', ['i4', 's4'])
  sparkle(r, 8, 12, 2, 'i3', 'i4')
  sparkle(r, 22, 8, 1, 'i3', 'i4')
})

// Ice Barrier: a wall of six plates of ice shut round a small light — the one it keeps
icon('ice-barrier', (r) => {
  const hex = (rad: number): P[] => Array.from({ length: 6 }, (_, i): P => [32 + Math.cos((i * Math.PI) / 3 - Math.PI / 2) * rad, 33 + Math.sin((i * Math.PI) / 3 - Math.PI / 2) * rad])
  const o = hex(27), n = hex(13)
  // the six plates, each its own tone as the light takes it
  const tones = ['i3', 'i2', 'i1', 'i1', 'i2', 'i4']
  for (let i = 0; i < 6; i++) r.poly([o[i], o[(i + 1) % 6], n[(i + 1) % 6], n[i]], tones[i])
  // the seams between them
  for (let i = 0; i < 6; i++) r.line(o[i][0], o[i][1], n[i][0], n[i][1], 'i1')
  // what it keeps: a dark hollow with a warm light in it
  r.poly(n, 'b1')
  r.poly(hex(10), 'n1')
  ball(r, 32, 33, 5, ['f2', 'f3', 'f4', 's4'])
  r.outline('k')
  // a white edge along the lit side, glints off the plates
  r.line(o[5][0] + 1, o[5][1], o[0][0], o[0][1] + 1, 's4')
  r.line(o[4][0] + 1, o[4][1] - 1, o[5][0] + 1, o[5][1], 's4')
  r.line(14, 24, 20, 20, 's4')
  sparkle(r, 54, 10, 2, 'i3', 'i4')
  sparkle(r, 8, 54, 2, 'i3', 'i4')
})

// Absolute Zero: a frozen thing shattered where it stood — a crystal broken into six, a white cold at its heart
icon('absolute-zero', (r) => {
  // the six pieces thrown apart from the heart
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 - Math.PI / 2 + 0.26
    const c = Math.cos(a), d = Math.sin(a)
    const far = [30, 23, 28, 31, 22, 27][i]
    const tip: P = [32 + c * far, 32 + d * far]
    const base: P = [32 + c * 13, 32 + d * 13]
    const wide = [7, 5, 8, 6, 5, 7][i]
    const nx = -d * wide, ny = c * wide
    r.poly([[base[0] + nx, base[1] + ny], tip, [base[0] - nx, base[1] - ny]], 'i1')
    r.poly([[base[0] + nx * 0.2, base[1] + ny * 0.2], tip, [base[0] - nx, base[1] - ny]], 'i2')
    r.poly([[base[0] - nx * 0.3, base[1] - ny * 0.3], tip, [base[0] - nx, base[1] - ny]], 'i3')
    r.line(base[0] - nx, base[1] - ny, tip[0], tip[1], 'i4')
  }
  r.outline('k')
  // the heart: a white star of cold, a flake in it
  const star: P[] = []
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6 - Math.PI / 2
    const rad = i % 2 ? 5 : 12
    star.push([32 + Math.cos(a) * rad, 32 + Math.sin(a) * rad])
  }
  r.poly(star, 'i4')
  r.outline('k', ['i4'])
  snowflake(r, 32, 32, 7, 'i2', 1, 'i1')
  r.set(32, 32, 's4')
  // splinters between the pieces
  for (const [x, y] of [[7, 9], [56, 8], [8, 55], [57, 56]] as const) {
    r.rect(x, y, 2, 2, 'i3')
    r.set(x, y, 'i4')
  }
})

// ---------------------------------------------------------------- the Pyromancer: fire

// Living Bomb: a coal with a fire shut inside it, its cracks alight, the fuse of its own flame burning down
icon('living-bomb', (r) => {
  // the pulse of it: two rings of heat about it
  arc(r, 31, 37, 26, 200, 250, 'f2', 2)
  arc(r, 31, 37, 26, 290, 340, 'f2', 2)
  arc(r, 31, 37, 26, 20, 70, 'f1', 2)
  arc(r, 31, 37, 26, 110, 160, 'f1', 2)
  ball(r, 31, 37, 18, ['b1', 'b2', 'b3'])
  // the fire inside: cracks from a heart low in the coal
  ball(r, 33, 40, 6, ['f1', 'f2', 'f3', 'f4'])
  for (const pts of [[[33, 40], [26, 33], [24, 25]], [[33, 40], [41, 33], [44, 27]], [[33, 40], [24, 44], [16, 43]], [[33, 40], [42, 46], [46, 44]], [[33, 40], [32, 50], [29, 54]]] as P[][]) {
    for (let i = 0; i + 1 < pts.length; i++) thick(r, pts[i], pts[i + 1], 'f2', 2)
    for (let i = 0; i + 1 < pts.length; i++) r.line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], 'f3')
  }
  r.ellipse(33, 40, 3, 3, 'f4')
  r.outline('k', ['f1', 'f2'])
  // the fuse: a stub at its crown, a flame on it
  thick(r, [34, 20], [38, 14], 'e2', 3)
  r.line(34, 19, 37, 14, 'e3')
  r.outline('k', ['f1', 'f2'])
  flame(r, 41, 14, 11, 14, 2)
  r.outline('k', ['f1', 'f2', 'f3', 'f4'])
  sparkle(r, 52, 6, 2, 'f3', 'f4')
  sparkle(r, 8, 12, 1, 'f3', 'f4')
})

// Flamestrike: a pillar of fire broken out of the ground, the circle it came up through lit round its foot
icon('flamestrike', (r) => {
  // the circle on the ground, seen from the side
  arc(r, 32, 52, 27, 0, 360, 'r1', 4, 0.3)
  arc(r, 32, 52, 27, 0, 360, 'f2', 2, 0.3)
  arc(r, 32, 52, 18, 0, 360, 'f1', 2, 0.3)
  r.outline('k')
  // the pillar: straight-sided, wider than a body, its top torn
  r.poly([[18, 54], [18, 20], [22, 8], [26, 16], [32, 2], [38, 14], [43, 6], [46, 20], [46, 54], [32, 58]], 'r2')
  r.poly([[21, 54], [21, 22], [24, 14], [27, 21], [32, 8], [37, 19], [41, 13], [43, 22], [43, 54], [32, 57]], 'f2')
  r.poly([[25, 55], [25, 26], [28, 24], [32, 14], [36, 23], [39, 26], [39, 55], [32, 57]], 'f3')
  r.poly([[29, 56], [29, 30], [32, 22], [35, 30], [35, 56]], 'f4')
  r.outline('k', ['f3', 'f4'])
  // the ground thrown up at its foot, sparks off its head
  for (const [x, y] of [[10, 44], [54, 44], [6, 52], [58, 52]] as const) {
    r.poly([[x - 2, y], [x + 2, y - 2], [x + 2, y + 2]], 'e1')
    r.set(x, y, 'r2')
  }
  r.outline('k', ['f3', 'f4'])
  sparkle(r, 8, 14, 2, 'f3', 'f4')
  sparkle(r, 56, 22, 2, 'f3', 'f4')
  sparkle(r, 54, 6, 1, 'f3', 'f4')
})

// Phoenix Flight: a bird of fire risen — its wings thrown up to either corner, its head high, a tail of flame under it
icon('phoenix-flight', (r) => {
  // the tail: three long feathers of fire down from the body
  for (const [ex, ey, w] of [[18, 62, 5], [32, 63, 6], [46, 62, 5]] as const) {
    thick(r, [32, 40], [ex, ey], 'r2', w)
    thick(r, [32, 40], [ex, ey - 2], 'f2', w - 2)
    r.line(32, 40, ex, ey - 5, 'f3')
  }
  // the wings: each swept out and up from the shoulder, its lower edge cut into feathers
  for (const side of [-1, 1]) {
    const X = (x: number) => 32 + side * x
    r.poly([[X(3), 30], [X(12), 18], [X(22), 8], [X(30), 2], [X(29), 14], [X(31), 20], [X(25), 22], [X(26), 30], [X(19), 29], [X(18), 37], [X(11), 34], [X(6), 40]], 'r2')
    r.poly([[X(4), 31], [X(13), 20], [X(22), 11], [X(27), 6], [X(26), 15], [X(27), 19], [X(22), 21], [X(22), 27], [X(16), 27], [X(15), 33], [X(10), 31], [X(6), 36]], 'f2')
    r.poly([[X(5), 31], [X(14), 22], [X(22), 14], [X(23), 18], [X(18), 24], [X(12), 28], [X(7), 33]], 'f3')
    r.line(X(7), 30, X(20), 17, 'f4')
  }
  // the breast and the head, the beak turned aside, a crest of three flames
  r.poly([[26, 30], [32, 24], [38, 30], [37, 40], [32, 46], [27, 40]], 'f2')
  r.poly([[28, 31], [32, 27], [36, 31], [35, 39], [32, 43], [29, 39]], 'f3')
  r.ellipse(32, 35, 2, 4, 'f4')
  r.ellipse(32, 20, 5, 5, 'f2')
  r.ellipse(32, 19, 4, 4, 'f3')
  r.poly([[36, 18], [43, 20], [36, 23]], 'g3')
  for (const [x, y] of [[28, 15], [32, 12], [36, 15]] as const) r.poly([[x - 1, y + 2], [x, y - 4], [x + 1, y + 2]], 'f3')
  r.set(34, 19, 'k')
  r.outline('k', ['f4'])
  sparkle(r, 8, 50, 2, 'f3', 'f4')
  sparkle(r, 56, 50, 2, 'f3', 'f4')
})

// ---------------------------------------------------------------- the Stormcaller: lightning

// Ball Lightning: a ball of the storm let loose — a violet heart in a white fire, arcs crawling off it every way
icon('ball-lightning', (r) => {
  // the arcs off it, behind
  for (const pts of [
    [[24, 22], [20, 12], [13, 16], [10, 6], [3, 8]],
    [[42, 22], [42, 12], [50, 15], [51, 5], [60, 4]],
    [[20, 40], [10, 40], [13, 48], [4, 50], [6, 58]],
    [[44, 42], [54, 40], [51, 49], [60, 50], [58, 60]],
    [[32, 46], [27, 54], [35, 55], [31, 62]],
  ] as P[][]) bolt(r, pts, 3)
  // a fork off two of them
  bolt(r, [[13, 16], [6, 20]], 2)
  bolt(r, [[51, 49], [46, 58]], 2)
  r.outline('k')
  // the ball: yellow fire, a white shell in it, the storm's violet at its heart
  r.ellipse(32, 32, 16, 16, 'y1')
  r.ellipse(32, 32, 14, 14, 'y2')
  r.ellipse(31, 31, 11, 11, 'y3')
  r.ellipse(31, 31, 8, 8, 's4')
  r.ellipse(32, 32, 5, 5, 'v3')
  r.ellipse(32, 32, 3, 3, 'v2')
  r.set(31, 31, 'v4')
  // a crackle across its face
  r.line(22, 28, 27, 31, 'y1')
  r.line(27, 31, 25, 36, 'y1')
  r.line(38, 25, 41, 30, 'y1')
  r.line(41, 30, 38, 36, 'y1')
  r.outline('k')
  sparkle(r, 8, 30, 2, 'y2', 'y3')
  sparkle(r, 56, 32, 2, 'y2', 'y3')
  sparkle(r, 34, 6, 1, 'y2', 'y3')
})

// Magnetize: a lodestone's horseshoe, its two poles drawing lightning — and whatever is near — in between them
icon('magnetize', (r) => {
  // the horseshoe, opening to the right: violet iron, steel at its poles
  const shoe = (rad: number, w: number, c: string) => {
    arc(r, 26, 32, rad, 90, 270, c, w)
    thick(r, [26, 32 - rad], [42, 32 - rad], c, w)
    thick(r, [26, 32 + rad], [42, 32 + rad], c, w)
  }
  shoe(19, 11, 'v1')
  shoe(19, 8, 'v2')
  shoe(21, 2, 'v3')
  r.rect(41, 8, 9, 11, 's2')
  r.rect(41, 46, 9, 11, 's2')
  r.rect(41, 9, 8, 3, 's4')
  r.rect(41, 47, 8, 3, 's4')
  r.rect(41, 16, 9, 2, 's1')
  r.rect(41, 54, 9, 2, 's1')
  r.outline('k')
  // the pull between the poles: lightning drawn in from the far side to each
  bolt(r, [[62, 22], [56, 18], [58, 14], [51, 13]], 3)
  bolt(r, [[62, 42], [56, 46], [58, 50], [51, 51]], 3)
  bolt(r, [[61, 32], [53, 30], [50, 34], [42, 32]], 2)
  r.outline('k')
  // what it draws: filings caught in the gap
  for (const [x, y] of [[38, 27], [34, 34], [39, 38], [45, 26]] as const) r.rect(x, y, 2, 2, 's3')
  sparkle(r, 8, 8, 2, 'y2', 'y3')
  sparkle(r, 8, 56, 1, 'y2', 'y3')
})

// Lightning Rod: a rod of iron stood up to the sky and answered — the bolt down on its point, the charge run to ground
icon('lightning-rod', (r) => {
  // the ground it stands in, the charge run out over it
  arc(r, 26, 55, 22, 0, 360, 'v1', 3, 0.28)
  arc(r, 26, 55, 22, 200, 340, 'v3', 1, 0.28)
  r.outline('k')
  // the rod: a foot, a long shaft, a point
  r.poly([[18, 58], [22, 50], [30, 50], [34, 58]], 's1')
  r.poly([[20, 57], [23, 52], [27, 52], [26, 57]], 's2')
  thick(r, [26, 52], [26, 20], 's1', 5)
  thick(r, [25, 52], [25, 20], 's2', 3)
  r.line(24, 50, 24, 22, 's4')
  r.poly([[22, 21], [26, 8], [30, 21]], 's2')
  r.line(25, 20, 26, 10, 's4')
  // two rings round the shaft
  r.rect(22, 30, 9, 3, 'g2')
  r.rect(22, 30, 9, 1, 'g3')
  r.rect(22, 42, 9, 3, 'g2')
  r.rect(22, 42, 9, 1, 'g3')
  r.outline('k')
  // the bolt out of the far corner onto the point
  bolt(r, [[60, 2], [46, 12], [52, 16], [38, 20], [42, 12], [27, 9]], 4)
  r.outline('k')
  // where it lands: a white star on the point, arcs run down to the ground
  r.poly([[26, 2], [28, 7], [33, 9], [28, 11], [26, 16], [24, 11], [19, 9], [24, 7]], 'y3')
  r.set(26, 9, 's4')
  bolt(r, [[20, 26], [14, 32], [18, 38], [12, 46]], 1, 'y2', 'y2')
  bolt(r, [[32, 26], [38, 34], [34, 40], [40, 48]], 1, 'y2', 'y2')
  sparkle(r, 52, 40, 2, 'y2', 'y3')
  sparkle(r, 8, 14, 1, 'y2', 'y3')
})

// ---------------------------------------------------------------- write them (never over another's picture)

const MINE = Object.keys(out)
for (const id of MINE) {
  const path = join(OUT, 'skills', `${id}.png`)
  if (existsSync(path) && !process.argv.includes('--again')) throw new Error(`skills/${id}.png is already drawn (pass --again to redraw this file's own)`)
}
for (const [id, r] of Object.entries(out)) writeAtlas(`skills/${id}.png`, [[r]], PAL)
console.log(`${MINE.length} more mage icons → public/assets/lsw/skills`)
