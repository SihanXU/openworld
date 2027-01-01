// The character sheet's backgrounds (docs/ui.md): the country behind the figure in the bag, one picture for each
// chapter of the main line. Flat colours only, as the interface is: a sky in bands, ridges cut out one before
// another, and the chapter's own sight to one side, because the figure stands in the middle. Drawn here by code
// (filled polygons, smoothed by drawing three times the size) and written as PNGs to public/assets/lsw/Ui/Sheet/.
//
//   npx tsx games/openworld/tools/src/art/sheet-backgrounds.ts [name …]

import { writePng } from './png.ts'

const W = 576
const H = 960
/** Drawn this many times the size and averaged down: the edges come out smooth. */
const SS = 3

type P = [number, number]

/** A seeded generator (mulberry32): the same picture every run. */
function rng(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const rgb = (hex: string): [number, number, number] => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)]

class Picture {
  private readonly w = W * SS
  private readonly h = H * SS
  private readonly px = new Uint8ClampedArray(this.w * this.h * 3)

  /** A polygon in one flat colour (non-zero winding), over what is there. */
  fill(pts: P[], hex: string, alpha = 1): this {
    const [r, g, b] = rgb(hex)
    const n = pts.length
    let top = Infinity
    let bottom = -Infinity
    for (const [, y] of pts) {
      top = Math.min(top, y)
      bottom = Math.max(bottom, y)
    }
    const from = Math.max(0, Math.floor(top * SS))
    const to = Math.min(this.h - 1, Math.ceil(bottom * SS))
    const xs: number[] = []
    const ds: number[] = []
    const order: number[] = []
    for (let row = from; row <= to; row++) {
      const y = (row + 0.5) / SS
      xs.length = ds.length = order.length = 0
      for (let i = 0; i < n; i++) {
        const [ax, ay] = pts[i]
        const [bx, by] = pts[(i + 1) % n]
        if ((ay <= y && by > y) || (by <= y && ay > y)) {
          order.push(xs.length)
          xs.push((ax + ((y - ay) / (by - ay)) * (bx - ax)) * SS)
          ds.push(by > ay ? 1 : -1)
        }
      }
      order.sort((i, j) => xs[i] - xs[j])
      let wind = 0
      for (let k = 0; k < order.length - 1; k++) {
        wind += ds[order[k]]
        if (wind === 0) continue
        const x0 = Math.max(0, Math.ceil(xs[order[k]] - 0.5))
        const x1 = Math.min(this.w - 1, Math.ceil(xs[order[k + 1]] - 0.5) - 1)
        let o = (row * this.w + x0) * 3
        if (alpha >= 1) for (let x = x0; x <= x1; x++, o += 3) (this.px[o] = r), (this.px[o + 1] = g), (this.px[o + 2] = b)
        else
          for (let x = x0; x <= x1; x++, o += 3) {
            this.px[o] += (r - this.px[o]) * alpha
            this.px[o + 1] += (g - this.px[o + 1]) * alpha
            this.px[o + 2] += (b - this.px[o + 2]) * alpha
          }
      }
    }
    return this
  }

  rect(x: number, y: number, w: number, h: number, hex: string, alpha = 1): this {
    return this.fill([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], hex, alpha)
  }

  ellipse(cx: number, cy: number, rx: number, ry: number, hex: string, alpha = 1): this {
    const pts: P[] = []
    const n = Math.max(24, Math.ceil((rx + ry) * 1.2))
    for (let i = 0; i < n; i++) pts.push([cx + Math.cos((i / n) * Math.PI * 2) * rx, cy + Math.sin((i / n) * Math.PI * 2) * ry])
    return this.fill(pts, hex, alpha)
  }

  disc(cx: number, cy: number, r: number, hex: string, alpha = 1): this {
    return this.ellipse(cx, cy, r, r, hex, alpha)
  }

  /** A line of one width, or tapering from `w` to `w2`, with round joints. */
  stroke(pts: P[], w: number, hex: string, w2 = w): this {
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, ay] = pts[i]
      const [bx, by] = pts[i + 1]
      const len = Math.hypot(bx - ax, by - ay) || 1
      const nx = -(by - ay) / len
      const ny = (bx - ax) / len
      const wa = (w + ((w2 - w) * i) / (pts.length - 1)) / 2
      const wb = (w + ((w2 - w) * (i + 1)) / (pts.length - 1)) / 2
      this.fill([[ax - nx * wa, ay - ny * wa], [ax + nx * wa, ay + ny * wa], [bx + nx * wb, by + ny * wb], [bx - nx * wb, by - ny * wb]], hex)
      if (i > 0 && wa > 0.8) this.disc(ax, ay, wa, hex)
    }
    return this
  }

  /** The sky: flat bands from the top, each from its `y` down to the next (the last down to the bottom). */
  sky(bands: [number, string][]): this {
    bands.forEach(([y, hex], i) => this.rect(0, y, W, (bands[i + 1]?.[0] ?? H) - y, hex))
    return this
  }

  /** Small four-pointed stars over the upper sky, never where `clear` says. */
  stars(seed: number, count: number, below: number, hex: string, clear: (x: number, y: number) => boolean = () => false): this {
    const r = rng(seed)
    for (let i = 0; i < count; i++) {
      const x = 12 + r() * (W - 24)
      const y = 14 + r() * (below - 14)
      const s = 1.6 + r() * 2.2
      if (clear(x, y)) continue
      this.fill([[x, y - s], [x + s * 0.55, y], [x, y + s], [x - s * 0.55, y]], hex).fill([[x - s, y], [x, y - s * 0.55], [x + s, y], [x, y + s * 0.55]], hex)
    }
    return this
  }

  write(name: string): void {
    const out = new Uint8Array(W * H * 4)
    const k = SS * SS
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        let r = 0
        let g = 0
        let b = 0
        for (let j = 0; j < SS; j++) {
          let o = ((y * SS + j) * this.w + x * SS) * 3
          for (let i = 0; i < SS; i++, o += 3) (r += this.px[o]), (g += this.px[o + 1]), (b += this.px[o + 2])
        }
        out.set([Math.round(r / k), Math.round(g / k), Math.round(b / k), 255], (y * W + x) * 4)
      }
    writePng(`Ui/Sheet/${name}.png`, W, H, out)
    console.log(`Ui/Sheet/${name}.png`)
  }
}

// ---------------------------------------------------------------- the shapes the pictures share

/** The ground from a line down to the bottom. */
const down = (line: P[]): P[] => [...line, [W + 20, H + 20], [-20, H + 20]]

/** Rolling ground: two slow waves, from edge to edge. */
function hills(seed: number, y: number, amp: number, wave: number): P[] {
  const r = rng(seed)
  const p1 = r() * 7
  const p2 = r() * 7
  const pts: P[] = []
  for (let x = -20; x <= W + 20; x += 8) pts.push([x, y + amp * (0.62 * Math.sin(x / wave + p1) + 0.38 * Math.sin(x / (wave * 0.41) + p2))])
  return pts
}

/** Broken ground: midpoint displacement, rougher as `rough` nears 1. */
function crags(seed: number, y: number, amp: number, rough = 0.55, steps = 6): P[] {
  const r = rng(seed)
  let hs = [y + (r() - 0.5) * amp, y + (r() - 0.5) * amp]
  let d = amp
  for (let s = 0; s < steps; s++) {
    const next: number[] = []
    for (let i = 0; i < hs.length - 1; i++) next.push(hs[i], (hs[i] + hs[i + 1]) / 2 + (r() - 0.5) * d)
    next.push(hs[hs.length - 1])
    hs = next
    d *= rough
  }
  return hs.map((h, i) => [-20 + (i / (hs.length - 1)) * (W + 40), h] as P)
}

/** A range of pointed peaks: their line, and each summit (for its snow). */
function peaks(seed: number, y: number, height: number, count: number): { line: P[]; tops: { x: number; y: number; left: P; right: P }[] } {
  const r = rng(seed)
  const line: P[] = [[-30, y]]
  const tops: { x: number; y: number; left: P; right: P }[] = []
  const step = (W + 60) / count
  for (let i = 0; i < count; i++) {
    const x = -30 + step * (i + 0.5) + (r() - 0.5) * step * 0.5
    const top = y - height * (0.45 + r() * 0.55)
    const left: P = [x - step * (0.34 + r() * 0.14), y - height * (0.08 + r() * 0.16)]
    const right: P = [x + step * (0.34 + r() * 0.14), y - height * (0.08 + r() * 0.16)]
    // a shoulder on one side, so no two peaks are the same triangle
    const sh = r() < 0.5 ? -1 : 1
    const shoulder: P = [x + sh * step * 0.17, top + (y - top) * (0.3 + r() * 0.12)]
    line.push(left, ...(sh < 0 ? [shoulder] : []), [x, top], ...(sh > 0 ? [shoulder] : []), right)
    tops.push({ x, y: top, left, right })
  }
  line.push([W + 30, y])
  return { line, tops }
}

/** The snow on a summit: from the top down a part of each flank, its lower edge in teeth. */
function snowcap(t: { x: number; y: number; left: P; right: P }, part: number): P[] {
  const at = (to: P, k: number): P => [t.x + (to[0] - t.x) * k, t.y + (to[1] - t.y) * k]
  const l = at(t.left, part)
  const r = at(t.right, part)
  const teeth: P[] = []
  for (let i = 1; i < 6; i++) teeth.push([r[0] + ((l[0] - r[0]) * i) / 6, (r[1] + ((l[1] - r[1]) * i) / 6) + (i % 2 ? -1 : 1) * (r[1] - t.y) * 0.24])
  return [[t.x, t.y], r, ...teeth, l]
}

/** A pine: a trunk and skirts narrowing to its tip. */
function pine(x: number, y: number, h: number, spread = 0.34, tiers = 5): P[] {
  const hw = (h * spread) / 2
  const trunk = Math.max(1.5, h * 0.03)
  const foot = h * 0.1
  const left: P[] = []
  const right: P[] = []
  for (let i = 0; i < tiers; i++) {
    const yb = y - foot - ((h - foot) * i) / tiers
    const yt = y - foot - ((h - foot) * (i + 1)) / tiers
    const wb = hw * (1 - (i / tiers) * 0.8)
    const wt = hw * (1 - ((i + 1) / tiers) * 0.8) * 0.4
    left.push([x - wb, yb])
    right.push([x + wb, yb])
    if (i < tiers - 1) (left.push([x - wt, yt]), right.push([x + wt, yt]))
  }
  return [[x - trunk, y], [x - trunk, y - foot], ...left, [x, y - h], ...right.reverse(), [x + trunk, y - foot], [x + trunk, y]]
}

/** A bare tree: each bough a tapering stroke that forks, `ang` from the upright in radians. */
function bare(pic: Picture, r: () => number, x: number, y: number, ang: number, len: number, w: number, depth: number, hex: string): void {
  const bend = ang + (r() - 0.5) * 0.25
  const mx = x + Math.sin(bend) * len * 0.55
  const my = y - Math.cos(bend) * len * 0.55
  const x2 = mx + Math.sin(ang) * len * 0.45
  const y2 = my - Math.cos(ang) * len * 0.45
  pic.stroke([[x, y], [mx, my], [x2, y2]], w, hex, w * 0.6)
  if (depth <= 0) return
  const forks = depth > 2 && r() < 0.4 ? 3 : 2
  for (let i = 0; i < forks; i++) {
    const side = i === 0 ? -1 : i === 1 ? 1 : r() < 0.5 ? -0.3 : 0.3
    bare(pic, r, x2, y2, ang + side * (0.32 + r() * 0.5), len * (0.56 + r() * 0.2), w * 0.6, depth - 1, hex)
  }
  // a twig off the bough's middle
  if (depth > 1 && r() < 0.7) bare(pic, r, mx, my, ang + (r() < 0.5 ? -1 : 1) * (0.7 + r() * 0.4), len * 0.42, w * 0.4, depth - 2, hex)
}

/** A stalk that leans as it rises: a reed, a blade, a stem of grain. */
function stalk(pic: Picture, x: number, y: number, h: number, lean: number, w: number, hex: string): P {
  const tip: P = [x + lean, y - h]
  pic.stroke([[x, y], [x + lean * 0.18, y - h * 0.45], [x + lean * 0.55, y - h * 0.8], tip], w, hex, w * 0.45)
  return tip
}

/** A gabled house: its wall and its roof as one outline. */
const house = (x: number, y: number, w: number, wall: number, roof: number, eave = 5): P[] => [[x, y], [x, y - wall], [x - eave, y - wall], [x + w / 2, y - wall - roof], [x + w + eave, y - wall], [x + w, y - wall], [x + w, y]]

/** A tower under a spire. */
const spire = (x: number, y: number, w: number, wall: number, point: number): P[] => [[x, y], [x, y - wall], [x - 3, y - wall], [x + w / 2, y - wall - point], [x + w + 3, y - wall], [x + w, y - wall], [x + w, y]]

/** A window with a pointed head. */
const lancet = (x: number, y: number, w: number, h: number): P[] => [[x, y], [x, y - h + w * 0.8], [x + w / 2, y - h], [x + w, y - h + w * 0.8], [x + w, y]]

/** A bird far off: two short wings. */
function bird(pic: Picture, x: number, y: number, s: number, hex: string): void {
  pic.stroke([[x - s, y - s * 0.35], [x - s * 0.4, y - s * 0.55], [x, y], [x + s * 0.4, y - s * 0.55], [x + s, y - s * 0.35]], Math.max(1.2, s * 0.22), hex)
}

// ---------------------------------------------------------------- Chapter 1: the Frostfang Coast — snow, pines, the ford, the chapel's flame

function frostfang(): Picture {
  const p = new Picture()
  p.sky([[0, '#121a36'], [200, '#18244a'], [370, '#20315f'], [510, '#2b4173'], [620, '#3a5587']])
  p.stars(11, 46, 430, '#b9c8e6', (x, y) => Math.hypot(x - 452, y - 118) < 60)
  // a young moon: a disc, and the sky's own colour over most of it
  p.disc(452, 118, 36, '#e6edf7').disc(468, 108, 33, '#121a36')
  const far = peaks(3, 690, 250, 5)
  p.fill(down(far.line), '#4a6594')
  for (const t of far.tops) p.fill(snowcap(t, 0.3), '#d5e0ef')
  const near = peaks(8, 700, 150, 7)
  p.fill(down(near.line), '#35507d')
  for (const t of near.tops) p.fill(snowcap(t, 0.22), '#aabdda')
  p.fill(down(hills(5, 706, 14, 90)), '#24395c')
  // the far wood, the chapel among it with its flame kept
  const r = rng(21)
  for (let x = -6; x < W + 10; x += 15 + r() * 10) p.fill(pine(x, 742 + r() * 6, 48 + r() * 46, 0.4, 4), '#172a45')
  p.fill(house(118, 746, 46, 36, 32), '#0f1b30').fill(spire(104, 746, 17, 76, 30), '#0f1b30')
  p.fill(lancet(135, 738, 12, 26), '#f6c232').rect(110, 692, 5, 11, '#f6c232')
  // the river and the ford: the footbridge's posts left standing, a beam down in the water
  p.rect(0, 742, W, 80, '#31507d')
  for (const [x, y, w] of [[30, 760, 120], [220, 754, 90], [400, 764, 140], [120, 782, 170], [360, 790, 110], [500, 778, 90], [-10, 800, 100]] as const) p.rect(x, y, w, 3, '#4d72a4')
  for (const [x, h] of [[414, 46], [440, 38], [470, 52], [496, 34]] as const) p.rect(x, 792 - h, 9, h, '#0f1b30')
  p.stroke([[410, 760], [458, 778]], 6, '#0f1b30').rect(406, 792, 106, 3, '#4d72a4')
  // the near bank, under snow
  p.fill(down(hills(9, 812, 9, 120)), '#b7c7de')
  p.fill(down(hills(14, 866, 10, 150)), '#9fb2d0')
  for (const [x, y, w] of [[70, 838, 90], [300, 846, 120], [470, 836, 80]] as const) p.ellipse(x, y, w / 2, 5, '#9fb2d0')
  // the pines at hand, one each side
  p.fill(pine(14, 900, 430, 0.38, 6), '#0d1829')
  p.fill(pine(580, 906, 480, 0.38, 6), '#0d1829')
  return p
}

// ---------------------------------------------------------------- Chapter 2: Cinder Peak and the Scarred March — the smoking mountain, red rock cut as by a lash

function march(): Picture {
  const p = new Picture()
  p.sky([[0, '#1c0e1b'], [180, '#2e1220'], [330, '#4a1a22'], [460, '#6f2a22'], [570, '#9a4326'], [650, '#c0622c']])
  // the mountain's smoke, blown east
  for (const [x, y, r] of [[150, 372, 22], [166, 336, 30], [196, 296, 40], [244, 258, 50], [308, 232, 56], [380, 220, 50], [444, 214, 40], [500, 214, 30], [544, 218, 22]] as const) p.disc(x, y, r, '#2a121c')
  const e = rng(4)
  for (let i = 0; i < 16; i++) {
    const x = 120 + e() * 90
    const y = 300 + e() * 90
    const s = 1.5 + e() * 2
    p.fill([[x, y - s], [x + s, y], [x, y + s], [x - s, y]], e() < 0.5 ? '#f6c232' : '#f08a34')
  }
  // the far buttes and the Host's tower on one
  p.fill([[430, 700], [452, 632], [468, 626], [560, 626], [590, 700]], '#93472b')
  p.fill([[330, 700], [362, 606], [378, 598], [476, 598], [490, 608], [520, 700]], '#7a3526')
  p.rect(424, 532, 30, 68, '#1d0c11').rect(420, 524, 8, 10, '#1d0c11').rect(435, 524, 8, 10, '#1d0c11').rect(450, 524, 8, 10, '#1d0c11')
  p.rect(388, 574, 36, 26, '#1d0c11').rect(454, 580, 26, 20, '#1d0c11').rect(438, 492, 3, 34, '#1d0c11').fill([[441, 494], [466, 501], [441, 508]], '#e2a83c')
  // Cinder Peak: its glow drawn first, the mountain over the lower half of it
  p.disc(150, 398, 34, '#b34a26').disc(150, 398, 20, '#f2a03c')
  p.fill([[-40, 720], [16, 648], [64, 534], [98, 446], [118, 394], [134, 406], [150, 399], [166, 406], [182, 394], [206, 446], [252, 528], [322, 626], [430, 720]], '#2a1319')
  p.stroke([[158, 404], [166, 440], [160, 482], [176, 530], [170, 580]], 7, '#d8572a', 2)
  // the March: red ground, the ravines across it like the marks of a lash
  p.rect(0, 700, W, 260, '#5b261f')
  p.fill(down(hills(6, 716, 6, 140)), '#6b2e22')
  for (const [x1, y1, x2, y2] of [[30, 736, 214, 768], [262, 730, 438, 752], [326, 772, 566, 812], [70, 800, 268, 836], [404, 742, 560, 760]] as const)
    p.stroke([[x1, y1], [(x1 + x2) / 2, (y1 + y2) / 2 + 4], [x2, y2]], 8, '#2c0f13', 2)
  // the near shelf of rock, and the post the March is named for
  p.fill(down(crags(12, 862, 26, 0.5, 5)), '#231014')
  p.fill([[-20, 960], [-20, 800], [40, 782], [78, 806], [96, 850], [120, 960]], '#1a0b0f')
  p.rect(498, 640, 14, 240, '#160a0d').rect(480, 652, 50, 9, '#160a0d').fill([[490, 880], [520, 880], [528, 898], [482, 898]], '#160a0d')
  for (const x of [486, 524]) p.stroke([[x, 661], [x - 2, 700], [x + 1, 732]], 2.2, '#160a0d').disc(x + 1, 738, 6, '#160a0d').disc(x + 1, 738, 3, '#5b261f')
  return p
}

// ---------------------------------------------------------------- Chapter 3: the Vale of Scales — the dead grain, the dust, the great balance

function vale(): Picture {
  const p = new Picture()
  p.sky([[0, '#3d3828'], [190, '#544d35'], [340, '#726845'], [470, '#8f8256'], [580, '#aa9c69'], [656, '#c2b37d']])
  // the sun behind the dust: a pale disc in a paler ring
  p.disc(118, 262, 66, '#655d40').disc(118, 262, 40, '#eae0b6')
  // the plain's edge: a market town low on it, a mill with its sails broken
  const r = rng(31)
  for (let x = 150; x < 400; x += 16 + r() * 14) p.rect(x, 722 - (12 + r() * 26), 14 + r() * 12, 40, '#9a8b5e')
  p.fill([[62, 724], [72, 600], [104, 600], [114, 724]], '#857750').fill([[66, 602], [88, 574], [110, 602]], '#857750')
  // (two sails whole, two broken short)
  for (const [a, len, whole] of [[-0.62, 96, true], [0.95, 44, false], [2.52, 90, true], [4.09, 34, false]] as const) {
    const dx = Math.cos(a)
    const dy = Math.sin(a)
    p.stroke([[88, 598], [88 + dx * len, 598 + dy * len]], 4, '#857750')
    if (whole) p.fill([[88 + dx * 26, 598 + dy * 26], [88 + dx * len, 598 + dy * len], [88 + dx * len - dy * 17, 598 + dy * len + dx * 17], [88 + dx * 26 - dy * 17, 598 + dy * 26 + dx * 17]], '#857750')
  }
  // the salt, then the cracked ground
  p.rect(0, 720, W, 44, '#beb48e').fill(down(hills(3, 762, 5, 170)), '#6b5e3e')
  const c = rng(17)
  for (let i = 0; i < 9; i++) {
    const x = 20 + c() * (W - 40)
    const y = 786 + c() * 70
    p.stroke([[x, y], [x + 22 + c() * 20, y + 7 - c() * 14], [x + 52 + c() * 30, y + 2 + c() * 10]], 2.2, '#4a4129')
  }
  // the dust lying over the plain
  p.fill([[-20, 690], ...hills(8, 690, 5, 110), [W + 20, 716], [-20, 716]], '#b5a672', 0.55)
  // the great balance: its post, the beam down on the full side
  const hex = '#2c2617'
  p.fill([[458, 770], [514, 770], [504, 746], [468, 746]], hex).rect(478, 400, 16, 348, hex).disc(486, 398, 12, hex)
  p.stroke([[420, 386], [550, 410]], 9, hex)
  for (const [x, y, drop] of [[422, 387, 118], [548, 410, 196]] as const) {
    p.stroke([[x, y], [x - 19, y + drop]], 2, hex).stroke([[x, y], [x + 19, y + drop]], 2, hex)
    p.fill([[x - 25, y + drop], [x + 25, y + drop], [x + 15, y + drop + 13], [x - 15, y + drop + 13]], hex)
  }
  p.fill([[532, 606], [548, 590], [564, 606]], hex)
  bird(p, 408, 330, 9, hex)
  bird(p, 444, 300, 7, hex)
  bird(p, 536, 346, 8, hex)
  // the grain at hand, dead on the stalk
  p.fill(down(hills(22, 900, 7, 130)), '#3e3623')
  const g = rng(5)
  for (let i = 0; i < 74; i++) {
    const side = i % 2 ? 1 : -1
    const off = g() ** 1.6 * 250
    const x = side < 0 ? off : W - off
    const h = 70 + g() * 150 * (1 - off / 330)
    const [tx, ty] = stalk(p, x, 930, h, (g() - 0.5) * 34 + side * -8, 2.6, '#2a2417')
    const a = (g() - 0.5) * 1.2 + side * -0.5
    p.stroke([[tx, ty], [tx + Math.sin(a) * 18, ty + Math.cos(a) * 12]], 5.5, '#2a2417', 2)
  }
  return p
}

// ---------------------------------------------------------------- Chapter 4: the Pale Fens — the dusk that hardly lifts, the dead wood, Nailgate on its stilts

function fens(): Picture {
  const p = new Picture()
  p.sky([[0, '#141c1b'], [210, '#1c2927'], [370, '#293b37'], [490, '#3a524b'], [586, '#526d65'], [656, '#6b867c']])
  p.disc(126, 452, 64, '#c7d1bd')
  // the far wood
  p.fill(down(crags(7, 704, 30, 0.62, 6)), '#2e413c')
  const far = rng(2)
  for (let x = 10; x < W; x += 34 + far() * 40) bare(p, far, x, 706, (far() - 0.5) * 0.3, 26 + far() * 20, 3, 2, '#2e413c')
  // the water, the moon lying on it in strips
  p.rect(0, 716, W, 180, '#20302d')
  for (const [y, w] of [[726, 96], [738, 70], [750, 108], [764, 54], [778, 84], [794, 40]] as const) p.rect(126 - w / 2, y, w, 4, '#8d9f92')
  for (const [x, y, w] of [[300, 730, 120], [440, 746, 100], [250, 772, 90], [470, 800, 90], [20, 818, 80], [330, 826, 130]] as const) p.rect(x, y, w, 3, '#35514a')
  // Nailgate: huts on stilts, a walk between them
  const hut = '#131d1b'
  for (const [x, w, wall, roof, leg] of [[408, 58, 30, 30, 40], [478, 44, 26, 26, 34], [528, 56, 34, 32, 46]] as const) {
    const y = 742 - leg + 40
    p.fill(house(x, y, w, wall, roof, 7), hut)
    for (const k of [0.1, 0.5, 0.9]) p.rect(x + w * k - 2, y, 4, leg + 14, hut)
  }
  p.rect(400, 778, 200, 5, hut).rect(428, 754, 9, 12, '#c2bb7c').rect(546, 748, 9, 12, '#c2bb7c')
  // the ferry of the dead, with nobody to carry
  p.fill([[70, 806], [92, 824], [170, 824], [194, 804], [170, 813], [94, 813]], hut).stroke([[168, 820], [182, 734]], 3, hut)
  p.rect(112, 788, 3, 26, hut).rect(107, 780, 13, 11, hut).rect(110, 783, 7, 5, '#c2bb7c')
  // the mist, in two flat bands
  p.fill([...hills(4, 672, 6, 90), ...hills(9, 700, 5, 120).reverse()], '#8aa398', 0.4)
  p.fill([...hills(13, 838, 4, 100), ...hills(19, 856, 4, 140).reverse()], '#8aa398', 0.28)
  // the near bank: mud, reeds, the dead wood either side
  const ink = '#0c1312'
  p.fill(down(hills(6, 892, 7, 110)), ink)
  const t = rng(40)
  bare(p, t, 34, 900, 0.1, 230, 24, 5, ink)
  bare(p, t, 566, 896, -0.06, 150, 16, 4, ink)
  const s = rng(8)
  for (let i = 0; i < 60; i++) {
    const side = i % 2 ? 1 : -1
    const off = 6 + s() ** 1.4 * 190
    const x = side < 0 ? off : W - off
    const [tx, ty] = stalk(p, x, 912, 46 + s() * 96, (s() - 0.5) * 30, 2.4, ink)
    if (s() < 0.3) p.stroke([[tx, ty + 4], [tx - 1, ty + 22]], 6, ink)
  }
  return p
}

// ---------------------------------------------------------------- Chapter 5: the White Altar Heights — chalk cliffs under the moon, the White Stair, the abbey at its head

function heights(): Picture {
  const p = new Picture()
  p.sky([[0, '#1b2340'], [180, '#263255'], [330, '#35446c'], [460, '#495a85'], [568, '#62739c'], [646, '#8090b3']])
  p.stars(23, 30, 300, '#aab8d8', (x, y) => Math.hypot(x - 446, y - 132) < 50)
  p.disc(446, 132, 24, '#eef1f8')
  // thin high cloud
  for (const [x, y, w] of [[250, 236, 150], [470, 286, 190], [360, 400, 170]] as const) p.ellipse(x, y, w / 2, 5, '#44547c')
  const far = peaks(15, 706, 130, 6)
  p.fill(down(far.line), '#7686ab')
  p.fill(down(hills(3, 712, 12, 100)), '#5d6e96')
  // the lower cliff across the valley, a shrine on it
  const lit = '#b9c0d2'
  const shade = '#8e98b1'
  p.fill([[396, 780], [418, 664], [462, 650], [480, 600], [548, 592], [562, 548], [600, 540], [600, 780]], lit)
  p.fill([[418, 664], [462, 650], [470, 780], [396, 780]], shade).fill([[480, 600], [512, 596], [522, 780], [488, 780]], shade)
  p.fill(house(516, 594, 26, 20, 16, 3), '#2b3350').fill(lancet(525, 592, 8, 14), '#f6d88a')
  // the great cliff, in its strata, the stair up its face
  p.fill([[-20, 960], [-20, 372], [150, 366], [196, 372], [206, 446], [240, 456], [250, 540], [288, 552], [298, 650], [344, 668], [362, 770], [380, 960]], lit)
  p.fill([[196, 372], [206, 446], [240, 456], [250, 540], [288, 552], [298, 650], [344, 668], [362, 770], [330, 770], [270, 668], [226, 552], [176, 456], [150, 366]], shade)
  for (const [y, x] of [[440, 174], [530, 222], [628, 268], [720, 326]] as const) p.stroke([[-20, y - 8], [x * 0.5, y - 3], [x, y]], 2.4, shade)
  p.stroke([[352, 772], [300, 742], [330, 706], [274, 672], [296, 634], [240, 596], [262, 556], [208, 512], [228, 470], [184, 430], [198, 392], [170, 370]], 4.5, '#5d6789')
  // Whiteveil Abbey at the head of the stair, its windows lit
  const wall = '#d3d8e4'
  const roof = '#4f5a80'
  p.fill(spire(20, 368, 30, 120, 44), wall).fill(lancet(31, 280, 8, 20), '#f6d88a').rect(33, 190, 4, 16, roof).rect(27, 196, 16, 4, roof)
  p.fill([[17, 248], [35, 204], [53, 248]], roof)
  p.fill(house(50, 368, 104, 52, 34, 4), wall).fill([[46, 316], [102, 282], [158, 316]], roof)
  for (const x of [64, 86, 108, 130]) p.fill(lancet(x, 360, 10, 30), '#f6d88a')
  bird(p, 300, 300, 8, '#141b33')
  bird(p, 330, 322, 6, '#141b33')
  bird(p, 388, 262, 7, '#141b33')
  // the ledge at hand
  p.fill(down(hills(10, 852, 6, 160)), '#a4adc3')
  p.fill(down(hills(16, 902, 6, 120)), '#828ca6')
  p.fill([[-20, 960], [-20, 838], [30, 826], [58, 846], [74, 960]], '#232b47').fill([[470, 960], [492, 860], [528, 842], [560, 852], [600, 838], [600, 960]], '#232b47')
  p.fill([[82, 960], [96, 900], [124, 892], [140, 960]], '#2f3858')
  return p
}

// ---------------------------------------------------------------- The finale: the Holy City — candles and gold leaf, the Most Holy Hall

function holy(): Picture {
  const p = new Picture()
  p.sky([[0, '#21182b'], [180, '#35233a'], [330, '#57343a'], [460, '#86503a'], [568, '#b9783f'], [646, '#e3ab52']])
  p.stars(6, 22, 300, '#c9a98a')
  const gold = '#f6d88a'
  // the city far off: roofs, a dome, small spires
  const r = rng(12)
  for (let x = -10; x < W; ) {
    const w = 16 + r() * 26
    const h = 26 + r() * 50
    if (r() < 0.22) p.fill(spire(x, 724, w * 0.6, h + 20, 30 + r() * 30), '#a3683c')
    else p.fill(house(x, 724, w, h, 8 + r() * 12, 2), '#a3683c')
    x += w + 1
  }
  p.disc(300, 676, 44, '#a3683c').rect(296, 610, 8, 30, '#a3683c')
  // the nearer roofs, their windows lit
  const m = rng(30)
  for (let x = -14; x < W; ) {
    const w = 30 + m() * 34
    const h = 44 + m() * 60
    p.fill(house(x, 790, w, h, 14 + m() * 16, 3), '#6a3f33')
    for (let k = 0; k < 2; k++) if (m() < 0.6) p.rect(x + 6 + m() * (w - 16), 790 - h + 12 + m() * (h - 40), 5, 8, gold)
    x += w + 2
  }
  // the Most Holy Hall: two towers, the rose between them, the door under it
  const hall = '#2a1b26'
  p.fill(spire(14, 800, 46, 330, 150), hall).fill(spire(120, 800, 46, 330, 150), hall)
  p.fill([[60, 800], [60, 520], [90, 470], [120, 520], [120, 800]], hall)
  for (const x of [28, 134]) {
    p.fill(lancet(x, 640, 8, 44), gold).fill(lancet(x + 12, 640, 8, 44), gold).fill(lancet(x + 4, 540, 12, 40), gold)
    p.rect(x + 9, 286, 2, 34, hall)
  }
  p.disc(90, 566, 22, gold).rect(88, 544, 4, 44, hall).rect(68, 564, 44, 4, hall).disc(90, 566, 7, hall)
  p.fill(lancet(74, 800, 32, 96), '#150d16').fill(lancet(82, 800, 16, 70), gold)
  // the bell tower across the way
  p.fill(spire(470, 800, 54, 360, 90), hall).rect(464, 440, 66, 8, hall)
  p.fill(lancet(482, 520, 12, 46), gold).fill(lancet(500, 520, 12, 46), gold).fill(lancet(484, 660, 10, 34), gold).fill(lancet(500, 660, 10, 34), gold)
  bird(p, 400, 330, 8, hall)
  bird(p, 428, 356, 6, hall)
  bird(p, 222, 292, 7, hall)
  // the Processional Way: its wall, its lamps, the banners
  const wall = '#1a111d'
  p.rect(0, 790, W, 60, wall)
  for (let x = 6; x < W; x += 44) p.fill(lancet(x, 850, 26, 44), '#3b2630')
  for (const x of [150, 420]) {
    p.rect(x - 2, 700, 5, 92, wall).rect(x - 9, 694, 19, 6, wall).fill([[x - 6, 694], [x, 672], [x + 7, 694]], gold)
  }
  for (const [x, drop] of [[196, 150], [560, 180]] as const) {
    p.rect(x - 2, 600, 4, 200, wall).rect(x - 26, 606, 28, 4, wall)
    p.fill([[x - 24, 610], [x - 4, 610], [x - 4, 610 + drop], [x - 14, 596 + drop], [x - 24, 610 + drop]], '#7a2630').rect(x - 16, 622, 4, drop - 34, '#d9a94e')
  }
  p.rect(0, 848, W, 112, '#8a6240')
  for (let i = 0; i < 4; i++) p.rect(0, 866 + i * 26, W, 2.5, '#6e4c33')
  for (let i = 0; i < 9; i++) p.stroke([[40 + i * 62 - 20, 960], [W / 2 + (40 + i * 62 - W / 2) * 0.72, 848]], 2, '#6e4c33')
  return p
}

const PICTURES: Record<string, () => Picture> = { frostfang, march, vale, fens, heights, holy }

const only = process.argv.slice(2)
for (const [name, draw] of Object.entries(PICTURES)) if (!only.length || only.includes(name)) draw().write(name)
