// The ranger's shows (docs/skill-shows.md §5, §6): the bow, the shaft, feathers, leaves, the wind. Every shot begins
// with the bow come up and drawn, held as long as its wind-up; a flight is seen — the shaft draws its own speed out
// behind it and breaks the air where it leaves the string — and what it strikes keeps it: shafts stand in the ground
// and in the struck, feathers and leaves settle, dust rises. Wind is a curled line, never a ring; nothing here is a
// circle, a column or a light. Each path keeps the hand and has its own things in it. The Hunter's are living and made:
// the hound and the pack as bodies running in with their prints behind them, traps with teeth, a net seen to open,
// birds, a red plume over the prey. The Sharpshooter's is stillness and then one line: the long bow held, a sight
// closing on the mark, the breath, a single streak through everything with the air broken along it. The Skirmisher's
// is the body gone with the wind: gusts curling past it, feathers thrown and falling, shafts loosed in mid-leap.

import { AIR, GROUND, all, defineArt, standing, type Pow, type Show, type Stage } from '@openworld/runtime/src/render/fx/shows.ts'
import type { P, ShotOpts } from '@openworld/runtime/src/render/fx/kit.ts'
import { bowDrawn } from './hands.ts'
import { T, drift, lastLand, onHits, pick, rnd, wayOf } from './parts.ts'

const PI = Math.PI
const rad = (d: number) => (d * PI) / 180
const deg = (a: number) => (a * 180) / PI
const lerp = (a: P, b: P, k: number): P => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k })
const dist = (a: P, b: P) => Math.hypot(b.x - a.x, b.y - a.y)
/** The way from one point to another, in degrees (right 0, down 90). */
const way = (a: P, b: P) => deg(Math.atan2(b.y - a.y, b.x - a.x))
type Cell = { x: number; y: number }
/** Where a body's own picture hangs when it stands on a cell (what a flight of it is given), and its chest above that. */
const rootOf = (c: Cell): P => ({ x: c.x * T + T / 2, y: (c.y + 1) * T })
const CHEST = 11
/** A flight's wake: a mote of its look left every so many pixels of its way (its line of speed is light; the motes age to leaf and bark, so one of the two shows over any ground). */
const WAKE = 4
/** Lying on the ground, over the marks left on it. */
const FLAT = GROUND + 0.5

// ====================================================================== the pictures (they point right)

/** A bow, its belly to the right: limbs of bark, the string, and — drawn `pull` pixels — the shaft nocked on it. */
const bowArt = (h: number, pull: number): string[] => {
  const half = (h - 1) / 2
  const D = Math.round(h * 0.28)
  const G = D + pull
  return Array.from({ length: h }, (_, y) => {
    const v = (y - half) / half
    const limb = G - Math.round(D * v * v) + (Math.abs(v) > 0.86 ? 1 : 0)
    const string = Math.round(G - D - pull * (1 - Math.abs(v)))
    let row = ''
    for (let x = 0; x < G + 6; x++) {
      if (y === half && pull && x >= string) row += x >= G + 4 ? '1' : '4'
      else if (x === limb || (x === limb - 1 && Math.abs(v) < 0.45)) row += Math.abs(v) < 0.14 ? '4' : '5'
      else if (x === string) row += '2'
      else row += '.'
    }
    return row
  })
}
/** A war shaft, `len` long: white fletching swept back at its tail, a leaf of a head. */
const shaftArt = (len: number): string[] => {
  const g = Array.from({ length: 5 }, () => Array<string>(len).fill('.'))
  for (let x = 0; x < len; x++) g[2][x] = x >= len - 2 ? '1' : x === 0 ? '4' : '5'
  for (const j of [0, 4]) (g[j][0] = '2'), (g[j][1] = '2'), (g[j][len - 5] = '2')
  for (const j of [1, 3]) {
    g[j][1] = '2'
    g[j][2] = '2'
    for (let x = len - 9; x < len - 3; x++) g[j][x] = x < len - 4 ? '3' : '2'
  }
  return g.map((r) => r.join(''))
}
/** A net seen from over it, `d` across: a rim of rope, its cords knotted where they cross, stones tied round the rim. */
const netArt = (d: number): string[] => {
  const R = (d - 1) / 2
  const mod = (n: number) => ((n % 6) + 6) % 6
  const stones = Array.from({ length: d < 20 ? 4 : 8 }, (_, i) => {
    const a = (i / (d < 20 ? 4 : 8)) * PI * 2 + PI / 8
    return { x: Math.round(R + Math.cos(a) * (R - 1)), y: Math.round(R + Math.sin(a) * (R - 1)) }
  })
  return Array.from({ length: d }, (_, y) => {
    let row = ''
    for (let x = 0; x < d; x++) {
      const r = Math.hypot(x - R, y - R)
      const a = mod(x + y) === 0, b = mod(x - y) === 0
      if (stones.some((st) => Math.abs(st.x - x) <= 1 && Math.abs(st.y - y) <= 1)) row += '5'
      else row += r > R + 0.3 ? '.' : r > R - 1.2 ? '4' : a && b ? '2' : a || b ? '3' : '.'
    }
    return row
  })
}
/** Three gashes raked down across a body. */
const clawArt = (n: number): string[] =>
  Array.from({ length: n }, (_, y) => {
    const row = Array<string>(n + 9).fill('.')
    for (let g = 0; g < 3; g++) {
      row[y + g * 4] = y < 2 || y > n - 3 ? '3' : '2'
      if (y >= 3 && y <= n - 4) row[y + g * 4 + 1] = '1'
    }
    return row.join('')
  })

// the Sharpshooter's long bow, at rest and at full draw; its shaft, and the one a path ends on
defineArt('rg-longbow', bowArt(25, 0))
defineArt('rg-longbow-drawn', bowArt(25, 8))
defineArt('rg-shaft', shaftArt(22))
defineArt('rg-greatshaft', shaftArt(34))
// a blunt head, to stun and not to bite
defineArt('rg-blunt', ['..........222.', '55........2222', '45555555552222', '55........2222', '..........222.'])
// a sight's corner (the upper left one); a dash of a line of sight; a thing's shadow on the ground
defineArt('rg-bracket', ['555555', '522222', '52....', '52....', '52....', '52....'])
defineArt('rg-dash', ['555', '222'])
defineArt('rg-shade', ['.555.', '55555', '.555.'])
// the Hunter's made things: a trap's jaws lying open, its teeth out and its plate in the middle; sharpened stakes (and
// their points alone, as they break the ground); the cord that springs them; a charge with its fuse; a net and its bundle
defineArt('rg-trap', ['....2..2..2....', '..2.4444444.2..', '.2.44.....44.2.', '..44...3...44..', '2.4...333...4.2', '..44...3...44..', '.2.44.....44.2.', '..2.4444444.2..', '....2..2..2....'])
const STAKES = ['..1...1...1..', '..2...2...2..', '.23..23..23..', '.34..34..34..', '.34..34..34..', '.34..34..34..', '.44..44..44..', '.45..45..45..', '.45..45..45..', '.55..55..55..']
defineArt('rg-stakes', STAKES)
defineArt('rg-stakes-low', STAKES.slice(0, 4))
defineArt('rg-cord', ['5.55.55.55.55.55'])
defineArt('rg-charge', ['....1..', '...2...', '..44...', '.4334..', '433334.', '433334.', '433334.', '.4444..'])
defineArt('rg-netball', ['.33333.', '3.3.3.3', '33.3.33', '3.3.3.3', '33.3.33', '3.3.3.3', '.33333.'])
defineArt('rg-net1', netArt(15))
defineArt('rg-net2', netArt(29))
defineArt('rg-net3', netArt(45))
defineArt('rg-net5', netArt(77))
defineArt('rg-claws', clawArt(13))
// living things, seen from over them, flying right: a hawk, its wings swept; a small bird with its wings out, and beaten back
defineArt('rg-hawk', ['.....33..........', '....3322.........', '....33222........', '.....33222.......', '......332222.....', '55...33322222211.', '......332222.....', '.....33222.......', '....33222........', '....3322.........', '.....33..........'])
defineArt('rg-bird', ['...22..', '...22..', '..222..', '5522221', '..222..', '...22..', '...22..'])
defineArt('rg-bird-b', ['.......', '.22....', '..222..', '5522221', '..222..', '.22....', '.......'])

// the Hunter's falcon, seen from over it, flying right: its wings out (climbing, wheeling), and folded back in the stoop;
// its feet as it strikes
defineArt('rg-falcon', [
  '.........53..........',
  '........5543.........',
  '........55443........',
  '........554443.......',
  '.......5544443.......',
  '.......5544443.......',
  '55.....5544443.......',
  '5455.554444443.......',
  '544454444444444252...',
  '54444333333333322211.',
  '544454444444444252...',
  '5455.554444443.......',
  '55.....5544443.......',
  '.......5544443.......',
  '.......5544443.......',
  '........554443.......',
  '........55443........',
  '........5543.........',
  '.........53..........',
])
defineArt('rg-stoop', ['....555............', '...55444...........', '....554443.........', '.....5544433.......', '55....55444433.....', '5544444433333322211', '55....55444433.....', '.....5544433.......', '....554443.........', '...55444...........', '....555............'])
defineArt('rg-talons', ['3...3...3', '33..3..33', '.33.3.33.', '..33333..', '...333...', '...343...'])
// a straw man in its bundle, as it is thrown; what stands over one whose eye it has caught
defineArt('rg-straw', ['...222...', '..22222..', '..25252..', '..22222..', '...444...', '222333222', '..23332..', '..23332..', '..33333..', '.3333333.', '....5....'])
defineArt('rg-bang', ['33', '33', '33', '33', '..', '33'])
// roots: one broken out of the ground in an arch, and one thrust up (it curls to the right)
defineArt('rg-root', ['....55555....', '..554444455..', '.54433333445.', '.5433...3345.', '5443.....3445', '543.......345', '54.........45'])
defineArt('rg-rootspike', ['......55.', '.....545.', '.....545.', '....5445.', '....5435.', '...54435.', '...5435..', '..54435..', '..54335..', '.544335..', '.5443355.', '55443345.', '54433445.'])
// a shaft with a charge lashed behind its head; one fletched with a hawk's barred feathers; a hair of a line
defineArt('rg-boltshaft', ['..............444....', '22...........45554...', '255555555555555554211', '22...........45554...', '..............444....'])
defineArt('rg-hunt-arrow', ['.4.4........2...', '4343....33332...', '4555555555555511', '4343....33332...', '.4.4........2...'])
// a beast's upper jaw (turned over for the lower)
defineArt('rg-jaw', ['...4444444...', '.44422222444.', '4422.2.2.2244', '422..1.1..224', '22.........22', '1...........1'])
// a great thing's shadow on the ground
defineArt('rg-shadow', ['...555555555...', '.5555555555555.', '555555555555555', '.5555555555555.', '...555555555...'])

/** How far back from its head a planted thing's middle is. */
const HALF: Record<string, number> = { arrow: 5, bolt: 8, plume: 6, feather: 4, 'rg-shaft': 9, 'rg-greatshaft': 15, 'rg-hunt-arrow': 6 }

// ====================================================================== the hand's small acts

/** Dust kicked up off the ground at a point: `z` how much. */
const dust = (s: Stage, p: P, z = 1, delay = 0): void => {
  s.kit.puff(p.x, p.y, { look: 'earth', n: z + 1, spread: 2 + z * 3, r: 3 + z, alpha: 0.85, delay })
  if (z >= 2) s.kit.spray(p.x, p.y, { look: 'earth', n: 2 + z * 2, angle: [-PI, 0], speed: [20, 70], gravity: 220, life: [220, 420], floor: 2, delay })
}

/** A wind's curled line, of one of a few lengths (a picture is kept for each). */
const gustLen = (want: number): number => [20, 28, 36, 44].reduce((a, b) => (Math.abs(b - want) < Math.abs(a - want) ? b : a))

/** How a shaft flown level along a lane stands where it stops: its head a little down into the ground. */
const lean = (dir: number): number => (dir === 0 ? rnd(12, 26) : dir === 180 ? 180 - rnd(12, 26) : dir + rnd(-12, 12))
/** How one come steeply down stands: nearly upright, its head in the ground. */
const steep = (dir: number): number => (dir === 0 ? rnd(48, 60) : dir === 180 ? 180 - rnd(48, 60) : rnd(74, 86))

/** A shaft left standing where it came down, its head at the point: it quivers, then is still. */
const plant = (s: Stage, p: P, angle: number, o: { art?: string; look?: string; ms?: number; delay?: number } = {}): void => {
  const k = s.kit
  const art = o.art ?? 'arrow', look = o.look ?? 'wood', t = o.delay ?? 0
  const a = rad(angle), half = HALF[art] ?? 5
  const x = p.x - Math.cos(a) * half, y = p.y - Math.sin(a) * half
  const depth = standing(p.y + 4)
  ;[8, -6, 3].forEach((w, i) => k.show(art, x, y, { look, angle: angle + w, ms: 42, fade: 1, delay: t + i * 40, depth }))
  k.show(art, x, y, { look, angle, ms: o.ms ?? 900, fade: 320, delay: t + 120, depth })
}

/** The bow come up and drawn (the hand's own), held till the shot's wind-up is out. */
const draw = (wind: number): Show => (s) => bowDrawn(s, Math.max(60, wind - 60))

/** The string let go: the bow at rest a moment, the body driven back, and — by how hard it was drawn — dust at the heel and the air thrown forward past the hand. */
const release = (s: Stage, z: 1 | 2 | 3 = 1, bow = 'bow', look = 'wood'): void => {
  const k = s.kit
  const [dx, dy] = s.dv
  const me = s.me
  const out = bow === 'bow' ? 6 : 9
  k.show(bow, me.x + dx * out, me.y + dy * (out - 1), { look, angle: s.deg, ms: 100 + z * 30, fade: 50, depth: dy < 0 ? standing(me.y) - 2 : AIR })
  s.swing()
  k.recoil(s.c.who, -dx * (1 + z * 1.2), -dy * (1 + z * 1.2))
  if (z < 2) return
  dust(s, { x: s.feet.x - dx * 5, y: s.feet.y - dy * 4 }, z - 1)
  for (const side of [-1, 1]) k.gust(me.x + dx * 6 + dy * side * 8, me.y + dy * 6 + dx * side * 8, { dir: s.deg, len: z === 2 ? 20 : 28, look: 'wood', flip: side > 0, ms: 260 })
}

interface Shafts {
  /** What flies (a picture), in what colours. */
  art?: string
  look?: string
  /** Pixels a millisecond. */
  speed?: number
  /** Before the first leaves the string, and between one and the next. */
  wind?: number
  stagger?: number
  /** The line of its own speed drawn out behind each, in pixels. */
  streak?: number
  /** The air broken across its way every so many pixels, as it passes. */
  every?: number
  /** All off the one string, spread to their rows (else each along its own row). */
  fan?: boolean
  /** One after another off the one string: each leaves it so far to one side, by turns. */
  jitter?: number
  /** A small thing let fall from each on its way (a feather shed). */
  shed?: string
  pow?: Pow | false
  /** How hard the string is let go; `false`: nobody is seen loosing them (a flight behind the first, things thrown). */
  z?: 1 | 2 | 3 | false
  sound?: string | false
  /** In place of the one that struck nobody left standing in the ground: what happens where each ends (`kept`: it ended in a body). */
  onEnd?: (s: Stage, end: P, ms: number, kept: boolean, dir: number) => void
}
/** Shafts loosed along the cast's lines: each is seen to fly, the blows on its way land as it reaches them, and one that found nobody stands in the ground where it stopped. */
const shafts = (o: Shafts = {}): Show => (s) => {
  const k = s.kit
  const art = o.art ?? 'arrow', look = o.look ?? 'wood'
  const speed = o.speed ?? 0.62
  const lines = s.c.lines ?? []
  const [dx, dy] = s.dv
  const hand = s.mid(s.c.path?.length ? s.c.path[s.c.path.length - 1] : s.c)
  lines.forEach((l, i) => {
    const n = l.n ?? i
    const t0 = (o.wind ?? 0) + i * (o.stagger ?? 0)
    const [lx, ly] = wayOf(l)
    const row = s.mid(l)
    const j = o.jitter ? (i % 2 ? 1 : -1) * o.jitter : 0
    const start = o.fan
      ? { x: hand.x + dx * 7 + (row.x - hand.x) * 0.2 - dy * j, y: hand.y + dy * 7 + (row.y - hand.y) * 0.2 + dx * j }
      : { x: row.x + lx * 7 - dy * j, y: row.y + ly * 7 + dx * j }
    const end = { x: row.x + lx * l.len * T - dy * j, y: row.y + ly * l.len * T + dx * j }
    const far = dist(start, end), ms = far / speed, dir = way(start, end)
    const struck = lines.length === 1 ? s.hits() : s.hits(n)
    s.after(t0, () => {
      if (o.sound !== false) k.sfx(o.sound ?? 'launch', 0.3, rnd(0.95, 1.1))
      if (o.z !== false && (i === 0 || (o.stagger ?? 0) >= 40)) release(s, o.z ?? 1)
    })
    k.shot(start, end, { art, look, ms, delay: t0, streak: o.streak ?? 16, trail: WAKE })
    k.sonic(start.x, start.y, { dir, r: 6, look: 'wood', delay: t0 })
    if (o.every) for (let d = o.every; d < far - 6; d += o.every) k.sonic(start.x + ((end.x - start.x) * d) / far, start.y + ((end.y - start.y) * d) / far, { dir, r: 7, look: 'wood', delay: t0 + d / speed })
    const shed = o.shed
    if (shed) for (const f of [0.4, 0.75]) s.after(t0 + ms * f, () => drift(s, lerp(start, end, f), 1, shed, look, 2))
    if (o.pow !== false) for (const h of struck) s.land(h, t0 + Math.min(ms, dist(start, s.hitP(h)) / speed), o.pow ?? {})
    const kept = struck.some((h) => dist(s.hitP(h), end) < T)
    if (o.onEnd) o.onEnd(s, end, t0 + ms, kept, dir)
    else if (!kept) s.after(t0 + ms, () => (plant(s, { x: end.x, y: end.y + 6 }, lean(s.deg), { art, look }), dust(s, { x: end.x, y: end.y + 8 })))
  })
}

/** The bow raised and shafts loosed at the sky off it, one after another (a rain to come). */
const aloft = (n: number, stagger = 45, look = 'wood'): Show => (s) => {
  const k = s.kit
  const me = s.me
  const tip = s.dv[0] * 12
  const hand = { x: me.x + s.dv[0] * 3, y: me.y - 9 }
  k.swing(s.c.who, 'up')
  k.show('bowdrawn', hand.x, hand.y + 2, { look: 'wood', angle: 270 + tip, ms: 60, fade: 10 })
  k.show('bow', hand.x, hand.y, { look: 'wood', angle: 270 + tip, ms: (n - 1) * stagger + 120, delay: 60, fade: 60 })
  for (let i = 0; i < n; i++) {
    const t = 60 + i * stagger
    k.shot({ x: hand.x + rnd(-2, 2), y: hand.y - 4 }, { x: me.x + tip * 2 + rnd(-16, 16), y: me.y - 170 }, { art: 'arrow', look, ms: 200, delay: t, streak: 18, trail: WAKE })
    k.sonic(hand.x, hand.y - 8, { dir: 270, r: 6, look: 'wood', delay: t })
    s.after(t, () => (k.sfx('launch', 0.24, rnd(0.95, 1.15)), k.recoil(s.c.who, 0, 1.5)))
  }
}

/** The first shaft finds the range: lobbed to the near edge of where the rest will fall, it stands there with its plume till they have. */
const ranging = (stay: number): Show => (s) => {
  if (!s.c.at) return
  const k = s.kit
  const c = s.cell(s.c.at)
  const p = { x: c.x - s.dv[0] * 12, y: c.y - s.dv[1] * 12 + 4 }
  k.shot({ x: s.me.x, y: s.me.y - 8 }, p, { art: 'arrow', look: 'wood', ms: 230, arc: 34, streak: 10, trail: WAKE })
  s.after(230, () => {
    plant(s, p, 80, { ms: stay })
    k.show('plume', p.x - 4, p.y - 12, { look: 'wood', angle: 205, turn: 26, ms: stay + 120, delay: 120, fade: 300, ease: 'Sine.easeInOut' })
    dust(s, { x: p.x, y: p.y + 2 }, 2)
    k.sfx('thud', 0.3, 1.2)
  })
}

interface Rain {
  art?: string
  look?: string
  /** How many come down, over how long, from how high, how slanted (pixels sideways). */
  n?: number
  over?: number
  height?: number
  slant?: number
  /** One's fall, in milliseconds; before the first. */
  ms?: number
  wind?: number
  pow?: Pow | false
  streak?: number
  /** How long one stands in the ground it found. */
  stay?: number
  onGround?: (s: Stage, p: P) => void
}
/** What was loosed at the sky comes down on the cast's cells: one on every body it strikes, the rest over the ground — each with its shadow before it, and each left standing where it fell. */
const rain = (o: Rain = {}): Show => (s) => {
  const k = s.kit
  const art = o.art ?? 'arrow', look = o.look ?? 'wood'
  const cells = s.c.cells ?? (s.c.at ? [s.c.at] : [s.c])
  const over = o.over ?? 320, t0 = o.wind ?? 0, ms = o.ms ?? 130
  const spots: { p: P; t: number; hit?: number }[] = []
  const seen = new Set<string>()
  ;(s.c.hits ?? []).forEach((h, i) => {
    if (seen.has(`${h.x},${h.y}`)) return
    seen.add(`${h.x},${h.y}`)
    spots.push({ p: s.mid(h), t: t0 + rnd(0, over * 0.6), hit: i })
  })
  const want = Math.max(0, (o.n ?? Math.min(cells.length, 10)) - spots.length)
  for (let i = 0; i < want; i++) {
    const p = s.cell(pick(cells))
    spots.push({ p: { x: p.x + rnd(-6, 6), y: p.y + rnd(-5, 5) }, t: t0 + rnd(0, over) })
  }
  let said = false
  for (const sp of spots) {
    const top = { x: sp.p.x - (o.slant ?? 10), y: sp.p.y - (o.height ?? 110) }
    const angle = way(top, sp.p)
    k.shot(top, sp.p, { art, look, ms, delay: sp.t, streak: o.streak ?? 14, trail: WAKE + 2 })
    k.show('rg-shade', sp.p.x, sp.p.y + 7, { look: 'earth', ms: ms + 50, delay: Math.max(1, sp.t - 50), fade: 1, alpha: 0.35, depth: FLAT })
    s.after(sp.t + ms, () => {
      if (sp.hit === undefined) {
        plant(s, { x: sp.p.x, y: sp.p.y + 4 }, angle, { art, look, ms: o.stay ?? 900 })
        dust(s, { x: sp.p.x, y: sp.p.y + 6 })
        k.shake(0.3)
        if (!said) (said = true), k.sfx('thud', 0.2, rnd(1.2, 1.6)), s.after(80, () => (said = false))
      }
      o.onGround?.(s, sp.p)
    })
    if (sp.hit !== undefined) s.land(sp.hit, sp.t + ms, o.pow ?? {})
  }
  s.landRest(t0 + over * 0.5 + ms, 30, o.pow ?? {})
}

/**
 * A leap the cast took the caster on, seen as one arc of its own body (no shade of it left behind): dust where it left
 * the ground, the wind of its going curled after it, dust where it comes down. What it returns says where the chest is
 * so far through the leap (0–1).
 */
const leap = (s: Stage, ms: number, arc: number): ((tau: number) => P) => {
  const k = s.kit
  const path = s.c.path
  if (!path || path.length < 2) return () => s.me
  const a = rootOf(path[0]), b = rootOf(path[path.length - 1])
  const dir = way(a, b)
  const near = lerp(a, b, 0.3)
  k.sfx('jump', 0.34)
  k.fly(s.c.who, a, { ms, arc, ease: 'Sine.easeInOut' })
  dust(s, { x: a.x, y: a.y - 3 }, 2)
  for (const side of [-1, 1]) k.gust(near.x + side * 5, near.y - 7 + side * 5, { dir, len: 20, look: 'wood', delay: 40, flip: side > 0, ms: 260 })
  s.after(ms, () => (dust(s, { x: b.x, y: b.y - 3 }, 1), k.shake(0.6)))
  return (tau) => {
    const g = 0.5 - 0.5 * Math.cos(PI * tau)
    const q = lerp(a, b, g)
    return { x: q.x, y: q.y - CHEST - Math.sin(g * PI) * arc }
  }
}

/** A leap back and a shaft loosed from the top of it: the bow goes up with the body, drawn, and is let go in the air. */
const leapShot = (o: { ms: number; arc: number; pow: Pow }): Show => (s) => {
  const k = s.kit
  const [dx, dy] = s.dv
  const chest = leap(s, o.ms, o.arc)
  const l = s.c.lines?.[0]
  if (!l) return
  const t = o.ms * 0.5
  const depth = dy < 0 ? standing(chest(0).y + CHEST) - 2 : AIR
  const SLICE = 34
  for (let u = 40; u < t; u += SLICE) {
    const c = chest(u / o.ms)
    k.show('bowdrawn', c.x + dx * 4, c.y + dy * 3, { look: 'wood', angle: s.deg, ms: Math.min(SLICE, t - u) + 2, delay: u, fade: 1, depth })
  }
  const top = chest(0.5)
  const hand = { x: top.x + dx * 7, y: top.y + dy * 6 }
  k.show('bow', hand.x - dx, hand.y - dy, { look: 'wood', angle: s.deg, ms: 80, delay: t, fade: 30, depth })
  const row = s.mid(l)
  const end = { x: row.x + dx * l.len * T, y: row.y + dy * l.len * T }
  const ms = dist(hand, end) / 0.62
  k.shot(hand, end, { art: 'arrow', look: 'wood', ms, delay: t, streak: 18, trail: WAKE })
  k.sonic(hand.x, hand.y, { dir: way(hand, end), r: 7, look: 'wood', delay: t })
  s.after(t, () => k.sfx('launch', 0.3, rnd(0.95, 1.1)))
  const hits = s.hits()
  for (const h of hits) s.land(h, t + Math.min(ms, dist(hand, s.hitP(h)) / 0.62), o.pow)
  if (!hits.length) s.after(t + ms, () => (plant(s, { x: end.x, y: end.y + 6 }, lean(s.deg)), dust(s, { x: end.x, y: end.y + 8 })))
}

// ---------------------------------------------------------------- the Hunter's

/** A whistle: a note gone up from the mouth on a curl of breath. */
const whistle = (s: Stage, look = 'beast'): void => {
  const k = s.kit
  const me = s.me
  k.show('note', me.x + 5, me.y - 14, { look, ms: 600, dy: -8, dx: 4, fade: 220 })
  k.gust(me.x + 6, me.y - 13, { dir: 300, len: 20, look: 'wood', ms: 260 })
  k.sfx('bird', 0.25, 1.4)
  k.hop(s.c.who, 2, 140)
}

/** Prints left along the ground from one point to another, one after the next (a trail run, or a trail found). */
const prints = (s: Stage, from: P, to: P, o: { look?: string; t?: number; step?: number; ms?: number } = {}): void => {
  const n = Math.max(1, Math.floor(dist(from, to) / 11))
  const dir = way(from, to), a = rad(dir), step = o.step ?? 34
  for (let i = 1; i <= n; i++) {
    const q = lerp(from, to, i / (n + 1)), side = i % 2 ? 3 : -3
    s.kit.show('paw', q.x - Math.sin(a) * side, q.y + Math.cos(a) * side, { look: o.look ?? 'earth', angle: dir + 90, ms: Math.max(320, (o.ms ?? 900) - i * step), delay: (o.t ?? 0) + i * step, fade: 300, depth: FLAT, alpha: 0.8 })
  }
}

/** One called runs in from beside where it will stand: out of the brush in a burst of leaves, bounding, dust at each stride and its prints behind it. */
const runIn = (s: Stage, id: string | undefined, to: Cell, t: number, side: [number, number], far = 62, ms = 300): void => {
  const k = s.kit
  const p = rootOf(to)
  const from = { x: p.x + side[0] * far, y: p.y + side[1] * far * 0.6 }
  if (id) {
    k.hide(id, t)
    s.after(t, () => k.fly(id, from, { ms, arc: 6, steps: 3, ease: 'Sine.easeOut' }))
  }
  s.after(t, () => (drift(s, { x: from.x, y: from.y - 9 }, 5, 'leaf', 'thorn', 9), dust(s, { x: from.x, y: from.y - 2 }, 2)))
  for (let i = 1; i <= 3; i++) s.after(t + ms * (1 - Math.cos((PI / 2) * (i / 3.4))), () => dust(s, lerp(from, { x: p.x, y: p.y - 2 }, Math.sin((PI / 2) * (i / 3.4)))))
  prints(s, { x: from.x, y: from.y - 2 }, { x: p.x, y: p.y - 2 }, { t, step: ms / 6 })
  s.after(t + ms, () => (dust(s, { x: p.x, y: p.y - 2 }, 2), k.shake(0.8), k.hop(id, 4, 160)))
}

/** The Hunter's own mark: a red plume standing over the prey a while. */
const preyMark = (s: Stage, p: P, ms = 1100): void => {
  s.kit.show('plume', p.x + 2, p.y - 16, { look: 'blood', angle: 262, turn: 24, ms, fade: 400, ease: 'Sine.easeInOut' })
  s.kit.show('plume', p.x - 3, p.y - 14, { look: 'blood', angle: 292, turn: -20, ms, fade: 400, ease: 'Sine.easeInOut' })
}

// ---------------------------------------------------------------- the Sharpshooter's

/** The long bow drawn and held so long: nothing else of the archer moves. */
const longbow = (s: Stage, ms: number, look = 'wood'): void => {
  const k = s.kit
  const [dx, dy] = s.dv
  const me = s.me
  const depth = dy < 0 ? standing(me.y) - 2 : AIR
  k.show('rg-longbow', me.x + dx * 9, me.y + dy * 8, { look, angle: s.deg, ms: 70, fade: 10, depth })
  k.show('rg-longbow-drawn', me.x + dx * 5, me.y + dy * 4, { look, angle: s.deg, ms, delay: 60, fade: 30, depth })
  k.recoil(s.c.who, -dx * 1.5, -dy * 1.5)
  for (const side of [-1, 1]) k.gust(me.x - dx * 12 + dy * side * 11, me.y - dy * 12 + dx * side * 11, { dir: s.deg, len: 20, look: 'wood', delay: 20, flip: side > 0, ms: 260 })
}

/** The lane of one shot: where the shaft leaves the long bow, where it ends. */
const lane = (s: Stage): { hand: P; end: P; len: number } | undefined => {
  const l = s.c.lines?.[0]
  if (!l) return
  const [dx, dy] = s.dv
  const hand = { x: s.me.x + dx * 10, y: s.me.y + dy * 9 }
  const end = { x: s.me.x + dx * l.len * T, y: s.me.y + dy * l.len * T }
  return { hand, end, len: dist(hand, end) }
}

/** A sight closing on a mark: four corners come in on it from `from` pixels out to `to`, and hold there. */
const sight = (s: Stage, p: P, o: { look?: string; from?: number; to?: number; ms?: number; hold?: number; delay?: number } = {}): void => {
  const look = o.look ?? 'steel', r0 = o.from ?? 22, r1 = o.to ?? 8, ms = o.ms ?? 200, hold = o.hold ?? 200
  for (const [sx, sy, angle] of [[-1, -1, 0], [1, -1, 90], [1, 1, 180], [-1, 1, 270]]) {
    s.kit.show('rg-bracket', p.x + sx * r0, p.y + sy * r0, { look, angle, ms, fade: 1, delay: o.delay, dx: -sx * (r0 - r1), dy: -sy * (r0 - r1), ease: 'Cubic.easeOut' })
    s.kit.show('rg-bracket', p.x + sx * r1, p.y + sy * r1, { look, angle, ms: hold, fade: Math.min(hold, 140), delay: (o.delay ?? 0) + ms })
  }
}

/** A line of sight run out from the eye to the mark, dash after dash, and held till the shot. */
const sightline = (s: Stage, a: P, b: P, o: { look?: string; run?: number; ms?: number } = {}): void => {
  const n = Math.floor(dist(a, b) / 7)
  const angle = way(a, b), ms = o.ms ?? 300, run = o.run ?? 120
  for (let i = 1; i < n; i++) {
    const q = lerp(a, b, i / n), t = (run * i) / n
    s.kit.show('rg-dash', q.x, q.y, { look: o.look ?? 'blood', angle, ms: Math.max(40, ms - t), delay: t, fade: 40 })
  }
}

/**
 * The one line: a shaft so fast that its whole way is a single streak behind it, the air broken across that way at
 * intervals as it passes (wider the farther it has come, by `grow`), and the line left standing a moment after. It
 * returns how long the shaft flies.
 */
const oneLine = (s: Stage, from: P, to: P, t: number, o: { art?: string; look?: string; speed?: number; every?: number; r?: number; grow?: number; linger?: number; w?: number } = {}): number => {
  const k = s.kit
  const look = o.look ?? 'wood', speed = o.speed ?? 2.2
  const len = dist(from, to), ms = len / speed, dir = way(from, to)
  k.shot(from, to, { art: o.art ?? 'rg-shaft', look, ms, delay: t, streak: len, trail: WAKE })
  for (let d = 4, i = 0; d < len - 8; d += o.every ?? 30, i++) {
    const q = lerp(from, to, d / len)
    k.sonic(q.x, q.y, { dir, r: Math.round((o.r ?? 6) + Math.min(i, 7) * (o.grow ?? 0)), look, delay: t + d / speed, ms: 240 })
  }
  if (o.linger) k.beam(from, to, { look, w: o.w ?? 1, ms: o.linger, delay: t + ms })
  return ms
}

// ---------------------------------------------------------------- the Skirmisher's

/** A wing made of what the Skywing throws: long feathers fanned at one side of the back, swept down together. */
const featherWing = (s: Stage, side: number, o: { n?: number; ms?: number; sweep?: number; delay?: number; reach?: number; at?: P; drift?: P } = {}): void => {
  // (at a body in the air: where it is, and carried on the way it goes while they show)
  const me = o.at ?? s.me
  const n = o.n ?? 5
  for (let i = 0; i < n; i++) {
    // from high over the shoulder round to level: each feather's quill at the back, its tip out
    const up = -82 + (i / (n - 1)) * 70
    const a = side > 0 ? up : 180 - up
    const r = o.reach ?? 10
    s.kit.show('plume', me.x + side * 4 + Math.cos(rad(a)) * r, me.y - 5 + Math.sin(rad(a)) * r, { look: 'wind', angle: a, turn: side * (o.sweep ?? 46), ms: o.ms ?? 420, delay: (o.delay ?? 0) + (o.drift ? 0 : i * 18), fade: o.drift ? 60 : 160, dx: o.drift?.x ?? 0, dy: o.drift?.y ?? 6, ease: o.drift ? 'Linear' : 'Sine.easeIn' })
  }
}

// ---------------------------------------------------------------- what a cast throws about

type Move = { id: string; x: number; y: number; tx: number; ty: number }
/** Where the cast drove the one a blow struck (its `moves`), when it did. */
const moveOf = (s: Stage, hit: number): Move | undefined => (s.c.moves ?? []).find((m) => m.id === s.c.hits?.[hit]?.id)

/**
 * One the cast drove off, seen standing where it stood until its blow lands (`t` from now), then thrown — lifted `arc`
 * at the middle — over `ms` to where the cast left it. The scene has already begun to slide it there: it is set where it
 * will be, and its likeness (the kit's `fly`) holds the old place and then crosses the way. While it is held, what marks
 * it is drawn where it stood (`s.mid` of the blow's own cell), not at `s.hitP`, which is already where it is going.
 */
const thrown = (s: Stage, m: Move, t: number, ms = 220, arc = 8): void => {
  const k = s.kit
  const v = k.host.viewOf(m.id)
  if (!v) return
  const from = { x: v.root.x, y: v.root.y }
  const stood = rootOf(m), to = rootOf({ x: m.tx, y: m.ty })
  // (raised ground: it is drawn as far above its cell there as it was here)
  const lift = Math.abs(from.x - stood.x) < 1 ? stood.y - from.y : 0
  k.scene.tweens.killTweensOf(v.root)
  v.root.setPosition(to.x, to.y - lift)
  const total = t + ms, hold = t / total
  const ease = (u: number): number => (u <= hold ? 0 : 1 - (1 - (u - hold) / (1 - hold)) ** 2)
  k.fly(m.id, from, { ms: total, arc, ease: ease as unknown as string })
}

/** The ground a thrown one is dragged over: dust at each cell of its way as it passes, and more where it comes down. */
const skid = (s: Stage, m: Move, t: number, ms = 220): void => {
  const a = rootOf(m), b = rootOf({ x: m.tx, y: m.ty })
  const cells = Math.max(1, Math.abs(m.tx - m.x) + Math.abs(m.ty - m.y))
  for (let i = 1; i <= cells; i++) dust(s, { x: lerp(a, b, i / cells).x, y: lerp(a, b, i / cells).y - 2 }, i === cells ? 2 : 1, t + (ms * i) / cells)
  s.after(t + ms, () => (s.kit.shake(0.9), s.kit.sfx('thud', 0.26, 0.9)))
}

/** A hair of a line from one point to another, there and gone (a tracer: the eye's memory of a shaft too fast to see). */
const hair = (s: Stage, a: P, b: P, look: string, ms = 120, delay = 0): void => {
  const k = s.kit
  const line = k.scene.add.rectangle(a.x, a.y, dist(a, b), 1, k.look(look).light).setOrigin(0, 0.5).setAngle(way(a, b)).setDepth(AIR).setAlpha(0)
  k.scene.tweens.add({ targets: line, alpha: { from: 0.9, to: 0 }, delay, duration: ms, ease: 'Quad.easeIn', onComplete: () => line.destroy() })
}

/** A beast's bite on the one before it: its jaws open on the struck and shut — a hound worries what it has, a wolf rakes it after. */
const bite = (wolf: boolean): Show => (s) => {
  const k = s.kit
  const [dx, dy] = s.dv
  const h = s.hits()[0]
  const me = s.me
  const at = h !== undefined ? s.hitP(h) : { x: me.x + dx * 13, y: me.y + dy * 12 }
  const look = wolf ? 'steel' : 'beast'
  const SNAP = 65
  // (the scene's own lunge of a beast with nothing in its hand)
  s.swing()
  dust(s, { x: s.feet.x - dx * 4, y: s.feet.y - dy * 3 })
  if (Math.random() < 0.3) k.sfx('dog', 0.16, wolf ? 0.7 : 1.15)
  for (const side of [-1, 1]) k.show('rg-jaw', at.x, at.y + side * 10, { look, ms: 170, fade: 50, dy: -side * 7, flipY: side > 0, ease: 'Cubic.easeOut' })
  if (h === undefined) return void s.after(SNAP, () => k.sfx('hit3', 0.12, 1.7))
  const id = s.c.hits![h].id
  s.land(h, SNAP, { bare: true })
  s.after(SNAP, () => {
    const p = s.hitP(h)
    k.spray(p.x, p.y, { look: 'blood', n: 4, speed: [30, 90], gravity: 240, life: [180, 340], floor: 8 })
    // (fur off it)
    k.spray(p.x, p.y, { look: 'earth', n: 3, speed: [20, 60], gravity: 120, life: [200, 380], ramp: [2, 3, 3, 4] })
    k.recoil(id, wolf ? dx * 2 : -dx * 2, wolf ? dy * 2 : -dy * 2)
    k.shake(0.4)
    k.sfx(wolf ? 'slash3' : 'hit3', 0.2, rnd(1.1, 1.35))
  })
  if (wolf)
    s.after(SNAP + 75, () => {
      const p = s.hitP(h)
      k.show('claw', p.x, p.y, { look: 'steel', angle: rnd(-25, 25), ms: 200, fade: 110, flipX: dx < 0 })
      k.spray(p.x, p.y, { look: 'steel', n: 3, speed: [40, 100], life: [120, 240], drag: 3 })
    })
  else s.after(SNAP + 70, () => k.recoil(id, -dx * 2, -dy * 2))
}

// ====================================================================== the shows

const SHOWS: Record<string, Show> = {
  // ------------------------------------------------------------------ the bow

  /** Three shafts on one string, fanned to their rows: the draw, three lines of speed, three thuds — and one that found nobody left standing in the ground. */
  multishot: all(draw(120), shafts({ wind: 120, fan: true, stagger: 12, pow: { size: 1 } })),

  /** Five through everything, and two more flights behind them that only the eye counts: a wall of shafts, the air broken down every row, the ground lifted along it, and five left standing where the wall is. */
  'arrow-storm': all(
    draw(170),
    (s) => {
      const k = s.kit
      const [dx, dy] = s.dv
      for (const l of s.c.lines ?? []) {
        const p = s.mid(l)
        // the air drawn in behind every row, then the ground along it kicked up and its leaves torn off as they pass
        k.gust(p.x - dx * 12, p.y - dy * 12, { dir: s.deg, len: 20, look: 'wood', delay: 40 + rnd(0, 70), flip: Math.random() < 0.5 })
        for (let i = 1; i <= l.len; i += 2) {
          const q = { x: p.x + dx * i * T, y: p.y + dy * i * T }
          dust(s, { x: q.x, y: q.y + 9 }, 1, 170 + (i * T) / 0.7)
          if (i % 4 === 1) s.after(190 + (i * T) / 0.7, () => drift(s, q, 1, pick(['leaf', 'plume']), 'wood', 6))
        }
      }
      s.after(170, () => (k.shake(1.8, 260), k.sfx('wind', 0.35)))
    },
    shafts({ wind: 170, stagger: 10, speed: 0.7, streak: 26, every: 44, z: 2, pow: { size: 2 } }),
    shafts({ wind: 235, stagger: 10, speed: 0.7, streak: 20, z: false, pow: false, sound: false, onEnd: () => {} }),
    shafts({ wind: 300, stagger: 10, speed: 0.7, streak: 20, z: false, pow: false, onEnd: () => {} }),
    (s) => s.lands.size && s.after(Math.min(...s.lands.values()), () => s.kit.stop(40)),
  ),

  /** One war shaft drawn long: through every body in the row — the air broken behind each as it is opened, splinters on ahead — and into the ground at the row's end. */
  'piercing-arrow': all(
    draw(150),
    shafts({ wind: 150, art: 'rg-shaft', speed: 0.9, streak: 34, z: 2, pow: { size: 2, sound: 'stab' } }),
    onHits((s, p) => {
      const a = rad(s.deg)
      s.kit.sonic(p.x + s.dv[0] * 7, p.y + s.dv[1] * 7, { dir: s.deg, r: 9, look: 'wood', delay: 30 })
      s.kit.spray(p.x, p.y, { look: 'wood', n: 6, angle: [a - 0.35, a + 0.35], speed: [70, 160], life: [160, 320], drag: 3, ramp: [1, 2, 5, 5] })
    }),
  ),

  /** A blunt head: it does not bite. The air rings twice round the struck one, the shaft is thrown back off it turning, and it sees stars. */
  'concussive-shot': all(
    draw(120),
    shafts({ wind: 120, art: 'rg-blunt', speed: 0.55, streak: 10, pow: { bare: true }, onEnd: (s, end, ms, kept) => kept || s.after(ms, () => dust(s, { x: end.x, y: end.y + 8 })) }),
    onHits((s, p, h) => {
      const k = s.kit
      const back = rad(s.deg + 180 + rnd(-35, 35))
      k.sonic(p.x, p.y, { dir: s.deg, r: 9, look: 'wood' })
      k.sonic(p.x, p.y, { dir: s.deg, r: 15, look: 'wood', delay: 80, ms: 260 })
      k.shot(p, { x: p.x + Math.cos(back) * 22, y: p.y + Math.sin(back) * 22 + 8 }, { art: 'rg-blunt', look: 'wood', ms: 340, arc: 16, spin: 24, ease: 'Quad.easeOut' })
      for (let i = 0; i < 3; i++) k.show('star', p.x + Math.cos((i / 3) * PI * 2) * 7, p.y - 12 + Math.sin((i / 3) * PI * 2) * 3, { look: 'war', ms: 700, dx: rnd(-3, 3), dy: -3, turn: 180, fade: 250, delay: 60 })
      k.recoil(s.c.hits![h].id, s.dv[0] * 3, s.dv[1] * 3)
      k.shake(1.4)
      k.sfx('thud', 0.4, 0.8)
    }),
  ),

  /** A leap back, the bow drawn on the way up, and a shaft loosed from the top of it. */
  'leap-shot': leapShot({ ms: 230, arc: 14, pow: { size: 2 } }),

  /** A longer leap, the ground left churned where one stood, and a shaft that mires what it strikes. */
  disengage: all(
    (s) => {
      const p = s.cell(s.c)
      s.kit.decal(p.x, p.y + 4, { look: 'earth', kind: 'pool', r: 9, ms: 900 })
      s.kit.spray(p.x, p.y + 4, { look: 'earth', n: 10, angle: [-PI, 0], speed: [30, 90], gravity: 260, life: [260, 480], floor: 3 })
      drift(s, { x: p.x, y: p.y - 6 }, 3, 'leaf', 'wood', 8)
    },
    leapShot({ ms: 270, arc: 19, pow: { size: 2 } }),
    onHits((s, p) => (dust(s, { x: p.x, y: p.y + 6 }, 2), s.kit.decal(p.x, p.y + 7, { look: 'earth', kind: 'pool', r: 7, ms: 700 }))),
  ),

  /** The hawk's eye borrowed: it stoops over the archer's head, its shadow crossing the ground, and a sight closes on the eye it leaves there. */
  'hawk-eye': (s) => {
    const k = s.kit
    const me = s.me
    const over = { x: me.x, y: me.y - 23 }
    k.shot({ x: me.x - 50, y: me.y - 46 }, { x: me.x, y: me.y - 26 }, { art: 'rg-hawk', look: 'beast', ms: 210, ease: 'Sine.easeOut' })
    k.shot({ x: me.x, y: me.y - 26 }, { x: me.x + 52, y: me.y - 50 }, { art: 'rg-hawk', look: 'beast', ms: 230, delay: 210, ease: 'Sine.easeIn' })
    k.show('rg-shade', me.x - 50, s.feet.y + 1, { look: 'earth', dx: 102, ms: 440, fade: 1, alpha: 0.35, depth: FLAT, ease: 'Linear' })
    k.gust(me.x - 6, me.y - 30, { dir: 0, len: 28, look: 'wood', delay: 150, ms: 280 })
    k.sfx('bird', 0.3, 0.9)
    s.after(210, () => {
      k.show('eye', over.x, over.y, { look: 'wood', ms: 760, fade: 260 })
      sight(s, over, { look: 'wood', from: 20, to: 9, ms: 170, hold: 520 })
      drift(s, { x: me.x, y: me.y - 24 }, 3, 'plume', 'wood', 10)
      k.sfx('shimmer', 0.3)
    })
  },

  /** Three shafts at the sky off a raised bow, and one lobbed to find the range: it stands where the rest will come down — volley after volley, each with its shadow before it, each left standing where it fell. */
  'arrow-rain': all(aloft(3), ranging(2700)),
  'arrow-rain:volley': (s) => {
    rain({ n: 11, slant: 16, height: 124, ms: 120, over: 420, wind: s.c.n ? 0 : 260, pow: { size: 1 } })(s)
    s.kit.shake(0.8)
  },

  /** One flight, all at once: the ground goes dark with its shadows for a breath, and then it is a thicket. */
  volley: all(aloft(5, 22), ranging(900)),
  'volley:volley': all(rain({ n: 16, slant: 12, height: 130, ms: 110, wind: 200, over: 130, pow: { size: 2 } }), (s) =>
    s.after(330, () => {
      s.kit.shake(2)
      for (const c of s.c.cells ?? []) Math.random() < 0.5 && dust(s, { x: s.cell(c).x, y: s.cell(c).y + 6 }, 2, rnd(0, 60))
    }),
  ),

  // ------------------------------------------------------------------ the Hunter

  /** A whistle; the hound comes out of the brush at a run, leaves flying, its prints behind it. */
  'call-the-hound': (s) => {
    whistle(s)
    ;(s.c.made ?? []).forEach((m, i) => {
      runIn(s, m.id, m, 180 + i * 120, [i % 2 ? 1 : -1, 0.25])
      s.after(480 + i * 120, () => s.kit.sfx('dog', 0.4))
    })
  },

  /** A howl seen in the air it shakes, curling up and away; the wood lets its leaves go, and the pack comes in from three sides, each answering as it arrives. */
  'the-pack': (s) => {
    const k = s.kit
    const me = s.me
    for (let i = 0; i < 3; i++) for (const side of [-1, 1]) k.gust(me.x + side * (6 + i * 7), me.y - 12 - i * 6, { dir: 270 + side * (28 + i * 14), len: gustLen(22 + i * 8), look: 'thorn', delay: i * 110, flip: side < 0, ms: 380 })
    k.show('note', me.x, me.y - 16, { look: 'thorn', ms: 700, dy: -9, fade: 240 })
    k.sfx('howl', 0.4, 0.7)
    k.hop(s.c.who, 3, 260)
    drift(s, { x: me.x, y: me.y - 30 }, 9, 'leaf', 'thorn', 42)
    const sides: [number, number][] = [[-1, 0.2], [1, 0.2], [-s.dv[0] || 0.4, -s.dv[1] * 1.4]]
    ;(s.c.made ?? []).forEach((m, i) => {
      const t = 240 + i * 130
      runIn(s, m.id, m, t, sides[i % 3], 80, 340)
      s.after(t + 340, () => {
        const p = rootOf(m)
        k.sfx('dog', 0.3, 0.8 + i * 0.1)
        k.gust(p.x, p.y - 20, { dir: 270, len: 20, look: 'thorn', ms: 300, flip: i % 2 === 0 })
      })
    })
  },

  /** The word given: the beast is on the foe in one bound — dust where it sprang from, its prints, the wind of it — and its claws rake three lines. */
  sic: (s) => {
    const k = s.kit
    whistle(s, 'blood')
    k.sfx('dog', 0.36, 1.15)
    ;(s.c.moves ?? []).forEach((m, i) => {
      const from = rootOf(m), to = rootOf({ x: m.tx, y: m.ty })
      k.fly(m.id, from, { ms: 150, delay: i * 70, arc: 10 })
      s.after(i * 70, () => (dust(s, { x: from.x, y: from.y - 2 }, 2), k.gust(lerp(from, to, 0.45).x, lerp(from, to, 0.45).y - 9, { dir: way(from, to), len: gustLen(dist(from, to) * 0.6), look: 'wood', ms: 240 })))
      prints(s, { x: from.x, y: from.y - 2 }, { x: to.x, y: to.y - 2 }, { t: i * 70, step: 22 })
    })
    s.hits().forEach((h, i) => {
      const t = 150 + i * 70
      s.land(h, t, { bare: true })
      s.after(t, () => {
        const p = s.hitP(h)
        k.show('rg-claws', p.x, p.y, { look: 'blood', ms: 300, fade: 150, flipX: Math.random() < 0.5 })
        k.spray(p.x, p.y, { look: 'blood', n: 10, speed: [40, 130], gravity: 260, life: [240, 460], floor: 8 })
        dust(s, { x: p.x, y: p.y + 6 }, 1)
        k.shake(1.6)
        k.sfx('slash3', 0.4)
      })
    })
  },

  /** The trail found — prints run out over the ground to the prey — and a red-fletched shaft sent after them: its plume stands over the marked one. */
  'mark-prey': (s) => {
    const k = s.kit
    const a = s.c.at
    if (!a) return
    const p = k.chest(a.id, a.x, a.y)
    const me = s.me
    const dir = way(me, p), r = rad(dir)
    const WIND = 130
    prints(s, s.feet, k.feet(a.id, a.x, a.y), { look: 'blood', step: 16, ms: 1100 })
    const hand = { x: me.x + Math.cos(r) * 6, y: me.y + Math.sin(r) * 5 }
    const depth = Math.sin(r) < -0.5 ? standing(me.y) - 2 : AIR
    k.show('bowdrawn', hand.x - Math.cos(r) * 2, hand.y - Math.sin(r) * 2, { look: 'wood', angle: dir, ms: WIND, fade: 20, depth })
    k.show('bow', hand.x, hand.y, { look: 'wood', angle: dir, ms: 130, delay: WIND, fade: 50, depth })
    const ms = dist(hand, p) / 0.7
    k.shot(hand, p, { art: 'arrow', look: 'blood', ms, delay: WIND, streak: 16, trail: WAKE })
    k.sonic(hand.x, hand.y, { dir, r: 6, look: 'wood', delay: WIND })
    s.after(WIND, () => (k.sfx('launch', 0.3, 1.2), k.recoil(s.c.who, -Math.cos(r) * 2, -Math.sin(r) * 2)))
    s.landRest(WIND + ms, 0, { size: 1 })
    s.after(WIND + ms, () => (preyMark(s, p), k.sfx('shimmer', 0.3, 0.8)))
  },
  /** (Lord of the Hunt: the prey felled, its plume is taken by the wind to the next, the trail running on before it.) */
  'lord-of-the-hunt:pass': (s) => {
    const k = s.kit
    const a = s.c.at
    if (!a) return
    const from = s.mid(s.c)
    const p = k.chest(a.id, a.x, a.y)
    prints(s, { x: from.x, y: from.y + 9 }, k.feet(a.id, a.x, a.y), { look: 'blood', step: 18, ms: 1000 })
    k.shot({ x: from.x, y: from.y - 12 }, { x: p.x, y: p.y - 14 }, { art: 'plume', look: 'blood', ms: 260, arc: 16, spin: 22 })
    k.gust(lerp(from, p, 0.5).x, lerp(from, p, 0.5).y - 14, { dir: way(from, p), len: gustLen(dist(from, p) * 0.7), look: 'wood', ms: 280 })
    k.sfx('howl', 0.22, 1.3)
    s.landRest(260, 0, { bare: true })
    s.after(260, () => (preyMark(s, p, 1000), k.shake(0.5), k.sfx('shimmer', 0.26, 0.8)))
  },

  /** A trap tossed to the cell ahead: it lands with its jaws open, teeth out, and leaves are scuffed over it. */
  'snare-trap': (s) => {
    const k = s.kit
    k.lunge(s.c.who, s.dv[0] * 3, s.dv[1] * 3)
    k.sfx('whoosh', 0.26, 1.2)
    for (const m of s.c.made ?? []) {
      const p = s.cell(m)
      // (the trap itself kept out of sight until what was tossed has landed)
      k.hide(m.id, 200)
      k.shot(s.me, { x: p.x, y: p.y + 2 }, { art: 'rg-trap', look: 'steel', ms: 200, arc: 14, spin: 20 })
      s.after(200, () => {
        k.show('rg-trap', p.x, p.y + 2, { look: 'steel', ms: 560, fade: 220, depth: standing(p.y + 6) })
        dust(s, { x: p.x, y: p.y + 5 }, 2)
        k.spray(p.x, p.y + 1, { look: 'steel', n: 5, angle: [-PI, 0], speed: [30, 80], gravity: 200, life: [160, 300] })
        k.sfx('stab', 0.3, 1.3)
        k.shake(0.6)
      })
      s.after(440, () => drift(s, { x: p.x, y: p.y - 6 }, 4, 'leaf', 'thorn', 7))
    }
  },

  /** A cord pulled taut along the ground, and the stakes it held down spring up out of it, one cell after another. */
  'spike-trap': (s) => {
    const k = s.kit
    const [dx, dy] = s.dv
    k.lunge(s.c.who, -dx * 3, -dy * 3)
    k.sfx('whoosh', 0.25, 1.3)
    ;(s.c.made ?? []).forEach((m, i) => {
      const p = s.cell(m)
      const t = 80 + i * 70
      k.hide(m.id, t)
      k.show('rg-cord', p.x, p.y + 5, { look: 'earth', angle: s.deg, ms: t - i * 14 + 30, delay: 1 + i * 14, fade: 30, depth: FLAT })
      const depth = standing(p.y + 5)
      k.show('rg-stakes-low', p.x, p.y + 7, { look: 'earth', originY: 1, ms: 44, delay: t, fade: 1, depth })
      k.show('rg-stakes', p.x, p.y + 7, { look: 'earth', originY: 1, ms: 460, delay: t + 44, fade: 220, depth })
      s.after(t, () => {
        dust(s, { x: p.x, y: p.y + 6 }, 2)
        k.spray(p.x, p.y + 3, { look: 'earth', n: 6, angle: [-PI * 0.8, -PI * 0.2], speed: [50, 120], gravity: 300, life: [200, 380], ramp: [2, 3, 4, 5] })
        k.shake(0.8)
        k.sfx('stab', 0.3, rnd(0.9, 1.1))
      })
    })
  },

  /** A net thrown high in its bundle: it opens in the air, size after size, and comes down on what is under it with its stones. */
  'hunting-net': (s) => {
    const k = s.kit
    if (!s.c.at) return
    const p = s.cell(s.c.at)
    k.lunge(s.c.who, s.dv[0] * 3, s.dv[1] * 3)
    k.sfx('whoosh', 0.34)
    k.shot(s.me, { x: p.x, y: p.y - 24 }, { art: 'rg-netball', look: 'earth', ms: 240, arc: 20, spin: 16 })
  },
  'hunting-net:volley': (s) => {
    const k = s.kit
    const p = s.c.at ? s.cell(s.c.at) : s.cell(s.c)
    const big = (s.c.radius ?? 1) >= 2
    const R = big ? 38 : 22
    const OPEN = 170
    k.show('rg-net1', p.x, p.y - 24, { look: 'earth', ms: 60, delay: OPEN, fade: 1, dy: 6, ease: 'Linear' })
    k.show('rg-net2', p.x, p.y - 18, { look: 'earth', ms: 60, delay: OPEN + 60, fade: 1, dy: 6, ease: 'Linear' })
    k.show(big ? 'rg-net5' : 'rg-net3', p.x, p.y - 12, { look: 'earth', ms: 900, delay: OPEN + 120, fade: 320, dy: 12, ease: 'Bounce.easeOut' })
    s.after(OPEN + 240, () => {
      // its stones find the ground all round
      for (let i = 0; i < 8; i++) dust(s, { x: p.x + Math.cos((i / 8) * PI * 2 + PI / 8) * R, y: p.y + 3 + Math.sin((i / 8) * PI * 2 + PI / 8) * R * 0.9 }, 1, i * 12)
      k.sfx('thud', 0.34)
      k.shake(1.2)
    })
    s.landRest(OPEN + 240, 20, { bare: true })
    onHits((st, q, h) => (st.kit.recoil(st.c.hits![h].id, 0, 3), dust(st, { x: q.x, y: q.y + 6 }, 1)))(s)
  },

  /** Charges thrown out in a ring, each a pot with its fuse lit: they sit where they land, spitting, and when the last is down they all catch together. */
  'killing-field': (s) => {
    const k = s.kit
    const made = [...(s.c.made ?? [])].sort((a, b) => Math.atan2(a.y - s.c.y, a.x - s.c.x) - Math.atan2(b.y - s.c.y, b.x - s.c.x))
    const fuse = (p: P, n: number, delay = 0) => k.spray(p.x + 1, p.y - 5, { look: 'fire', n, angle: [-PI * 0.8, -PI * 0.2], speed: [20, 70], gravity: 160, life: [120, 280], delay })
    k.hop(s.c.who, 3, 200)
    k.sfx('whoosh', 0.3)
    made.forEach((m, i) => {
      const p = s.cell(m)
      const t = i * 24
      k.hide(m.id, t + 240)
      k.shot(s.me, { x: p.x, y: p.y + 1 }, { art: 'rg-charge', look: 'earth', ms: 240, delay: t, arc: 18, spin: 18 })
      s.after(t + 240, () => {
        k.show('rg-charge', p.x, p.y, { look: 'earth', ms: 1100, fade: 300, depth: standing(p.y + 3) })
        dust(s, { x: p.x, y: p.y + 5 }, 1)
        for (let j = 0; j < 5; j++) fuse(p, 2, 1 + j * 150)
        if (i % 3 === 0) k.sfx('stab', 0.22, 1.5)
      })
    })
    s.after(300 + made.length * 24, () => {
      k.stop(40)
      k.shake(1.8, 240)
      k.sfx('fire', 0.3)
      for (const m of made) (fuse(s.cell(m), 7), dust(s, { x: s.cell(m).x, y: s.cell(m).y + 5 }, 1))
    })
  },

  /** Dawn Flight: the wood lets go of every bird in it at once — out through the foes from round the archer, and the morning's own wedge of them over the whole field with their shadows under them. */
  'dawn-flight': (s) => {
    const k = s.kit
    const me = s.me
    const [dx, dy] = s.dv
    const r = ((s.c.range ?? 4) + 0.5) * T
    const BIRDS = ['rg-bird', 'rg-bird-b']
    k.dim(0.3, 560, 0x1a2a10)
    k.sfx('wings', 0.5)
    k.sfx('bird', 0.3, 1.2)
    k.hop(s.c.who, 5, 260)
    // leaves torn loose all round, the wind of a thousand wings wound out from the archer
    drift(s, me, 14, 'leaf', 'thorn', r * 0.8)
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * PI * 2, d = r * (0.35 + (i % 3) * 0.25)
      k.gust(me.x + Math.cos(a) * d, me.y + Math.sin(a) * d * 0.75, { dir: deg(a) + 70, len: i % 2 ? 36 : 44, look: 'thorn', delay: 40 + i * 28, ms: 380 })
    }
    const n = 34
    for (let i = 0; i < n; i++) {
      const a = (i / n) * PI * 2 + rnd(-0.14, 0.14)
      const d = r * rnd(1, 1.7)
      const to = { x: me.x + Math.cos(a) * d, y: me.y + Math.sin(a) * d * 0.8 - 18 }
      k.shot({ x: me.x + Math.cos(a) * rnd(4, 16), y: me.y + Math.sin(a) * rnd(3, 10) }, to, { art: BIRDS[i % 2], look: i % 4 ? 'thorn' : 'beast', ms: rnd(340, 520), delay: i * 8, ease: 'Quad.easeOut', onArrive: () => i % 3 === 0 && drift(s, to, 1, 'plume', 'wood', 2) })
    }
    for (let i = 0; i < 19; i++) {
      const rank = Math.ceil(i / 2), side = i % 2 ? 1 : -1
      const off = { x: -dx * rank * 9 - dy * side * rank * 10, y: -dy * rank * 9 + dx * side * rank * 10 }
      const a = { x: me.x - dx * 180 + off.x, y: me.y - dy * 130 + off.y - 30 }
      const b = { x: me.x + dx * 240 + off.x, y: me.y + dy * 170 + off.y - 30 }
      k.shot(a, b, { art: BIRDS[(i + rank) % 2], look: 'beast', ms: 640, delay: 140 })
      k.show('rg-shade', a.x, a.y + 46, { look: 'earth', dx: b.x - a.x, dy: b.y - a.y, ms: 640, delay: 140, fade: 1, alpha: 0.3, depth: FLAT, ease: 'Linear' })
    }
    s.after(100, () => (k.flash(0xfff0c0, 0.12, 220), k.shake(3, 700)))
    for (const h of s.hits()) {
      const p = s.hitP(h)
      const t = 110 + dist(me, p) / 0.36
      const a = Math.atan2(p.y - me.y, p.x - me.x)
      // one of them through each foe, talons first; the Hunter's plume left over it
      k.shot(me, { x: p.x + Math.cos(a) * 28, y: p.y + Math.sin(a) * 28 - 10 }, { art: 'rg-hawk', look: 'beast', ms: t + 28 / 0.36 })
      s.land(h, t, { size: 2, look: 'beast', sound: 'hit2' })
      s.after(t, () => (drift(s, p, 3, 'feather', 'thorn'), preyMark(s, p, 900)))
    }
    if (s.lands.size) s.after(Math.min(...s.lands.values()), () => k.stop(50))
  },

  // ------------------------------------------------------------------ the Sharpshooter

  /** The long bow held; a line of sight run out, a sight closed on the mark; then the shot is simply there, the air broken all along where it went. */
  deadeye: (s) => {
    const k = s.kit
    const ln = lane(s)
    if (!ln) return
    const [dx, dy] = s.dv
    const WIND = 240, SPEED = 2.4
    const hits = s.hits()
    const mark = hits.length ? s.hitP(hits[0]) : ln.end
    longbow(s, WIND - 60)
    sightline(s, ln.hand, mark, { look: 'steel', run: 110, ms: WIND })
    sight(s, mark, { look: 'steel', from: 20, to: 8, ms: 150, hold: WIND - 150, delay: 40 })
    k.sfx('shimmer', 0.2, 1.6)
    s.after(WIND, () => (release(s, 3, 'rg-longbow'), k.sfx('launch', 0.4, 0.8)))
    const fly = oneLine(s, ln.hand, ln.end, WIND, { speed: SPEED, every: 28, linger: 220 })
    for (const h of hits) {
      const t = WIND + Math.min(fly, dist(ln.hand, s.hitP(h)) / SPEED)
      s.land(h, t, { size: 3, sound: 'stab' })
      s.after(t, () => {
        const p = s.hitP(h), a = rad(s.deg)
        k.recoil(s.c.hits![h].id, dx * 5, dy * 5)
        k.spray(p.x, p.y, { look: 'wood', n: 10, angle: [a - 0.5, a + 0.5], speed: [80, 190], life: [180, 360], drag: 3, ramp: [1, 2, 5, 5] })
      })
    }
    if (!hits.length) s.after(WIND + fly, () => (plant(s, { x: ln.end.x, y: ln.end.y + 6 }, lean(s.deg), { art: 'rg-shaft' }), dust(s, { x: ln.end.x, y: ln.end.y + 8 }, 2)))
  },

  /** The red line first, and every heart in the row found by it, one after another; then a red-fletched shaft along it through them all, and the frame holds. */
  heartseeker: (s) => {
    const k = s.kit
    const ln = lane(s)
    if (!ln) return
    const [dx, dy] = s.dv
    const WIND = 280, SPEED = 2.6
    const hits = s.hits()
    longbow(s, WIND - 60)
    sightline(s, ln.hand, ln.end, { look: 'blood', run: 150, ms: WIND + 40 })
    hits.forEach((h, i) => {
      const p = s.hitP(h)
      k.show('reticle', p.x, p.y, { look: 'blood', ms: WIND - 60 - i * 40, delay: 80 + i * 40, fade: 40 })
      s.after(80 + i * 40, () => k.sfx('stab', 0.12, 1.8 + i * 0.1))
    })
    s.after(WIND, () => (release(s, 3, 'rg-longbow'), k.sfx('launch', 0.4, 0.75), k.sfx('whoosh', 0.3, 0.7), k.shake(2.2, 220)))
    const fly = oneLine(s, ln.hand, ln.end, WIND, { look: 'blood', speed: SPEED, every: 24, grow: 0.8, linger: 380, w: 2 })
    for (const h of hits) {
      const t = WIND + Math.min(fly, dist(ln.hand, s.hitP(h)) / SPEED)
      s.land(h, t, { size: 2, sound: 'stab' })
      s.after(t, () => {
        const p = s.hitP(h), a = rad(s.deg)
        k.spray(p.x, p.y, { look: 'blood', n: 12, angle: [a - 0.45, a + 0.45], speed: [70, 200], gravity: 120, life: [220, 440], drag: 2.4 })
        k.sonic(p.x + dx * 7, p.y + dy * 7, { dir: s.deg, r: 12, look: 'blood', delay: 40, ms: 260 })
      })
    }
    if (s.lands.size) s.after(Math.min(...s.lands.values()), () => (k.stop(60), k.shake(2.6, 280)))
    s.after(WIND + fly, () => (plant(s, { x: ln.end.x, y: ln.end.y + 6 }, lean(s.deg), { art: 'rg-shaft', look: 'blood', ms: 1100 }), dust(s, { x: ln.end.x, y: ln.end.y + 8 }, 2)))
  },

  /** The breath held: the long bow at full draw and nothing let go; what was falling hangs in the air; a sight comes slowly in on the archer's eye. Then the air moves again. */
  'hold-breath': (s) => {
    const k = s.kit
    const me = s.me
    const HOLD = 440
    k.dim(0.24, HOLD - 100, 0x0a1018)
    longbow(s, HOLD)
    const hung = Array.from({ length: 8 }, (_, i) => ({ x: me.x + rnd(-38, 38), y: me.y + rnd(-34, 12), art: i % 2 ? 'leaf' : 'feather', angle: rnd(0, 360) }))
    for (const h of hung) k.show(h.art, h.x, h.y, { look: 'wood', angle: h.angle, ms: HOLD, fade: 1 })
    sight(s, { x: me.x, y: me.y - 18 }, { look: 'steel', from: 26, to: 8, ms: HOLD - 60, hold: 460 })
    k.sfx('shimmer', 0.3, 0.7)
    s.after(HOLD, () => {
      for (const h of hung) k.show(h.art, h.x, h.y, { look: 'wood', angle: h.angle, turn: rnd(-140, 140), dx: rnd(-7, 7), dy: rnd(10, 18), ms: rnd(520, 800), fade: 260, ease: 'Sine.easeOut' })
      k.show('eye', me.x, me.y - 18, { look: 'steel', ms: 440, fade: 240 })
      k.sfx('wind', 0.2, 0.7)
    })
  },

  /** One Shot, One Kill: the world dims; the long bow gathers everything — the air, the leaves, the dust — a sight comes in on the mark from the edges of the view, and the breath is held; then one line of gold is drawn through the mark, and the air breaks open all along it. */
  'one-shot': (s) => {
    const k = s.kit
    const ln = lane(s)
    if (!ln) return
    const [dx, dy] = s.dv
    const me = s.me
    const WIND = 460, SPEED = 2.6
    const hits = s.hits()
    const mark = hits.length ? s.hitP(hits[0]) : ln.end
    k.dim(0.55, WIND + 300)
    longbow(s, WIND - 60, 'war')
    for (let i = 0; i < 6; i++) {
      const side = i % 2 ? 1 : -1, back = 16 + (i >> 1) * 9
      k.gust(me.x - dx * back + dy * side * (11 + i * 2), me.y - dy * back + dx * side * (11 + i * 2), { dir: s.deg, len: 28, look: 'wood', delay: 40 + i * 50, flip: side > 0, ms: 300 })
    }
    for (let i = 0; i < 9; i++) {
      const a = rnd(0, PI * 2), d = rnd(30, 54)
      k.shot({ x: me.x + Math.cos(a) * d, y: me.y + Math.sin(a) * d * 0.7 }, { x: me.x - dx * 4, y: me.y - dy * 4 + 4 }, { art: i % 2 ? 'leaf' : 'feather', look: 'wood', ms: rnd(200, 300), delay: i * 30, spin: 14, ease: 'Quad.easeIn' })
    }
    k.glow(ln.hand.x + dx * 5, ln.hand.y + dy * 5, { look: 'war', r: 6, ms: WIND, alpha: 0.7, grow: 1.8 })
    k.sfx('charge', 0.45)
    sightline(s, ln.hand, mark, { look: 'blood', run: 220, ms: WIND })
    sight(s, mark, { look: 'war', from: 72, to: 26, ms: 240, hold: 60 })
    sight(s, mark, { look: 'war', from: 26, to: 9, ms: 110, hold: WIND - 410 + 90, delay: 300 })
    k.show('reticle', mark.x, mark.y, { look: 'war', ms: WIND - 320, delay: 380, fade: 40 })
    s.after(300, () => k.sfx('stab', 0.14, 2))
    // the breath held: for a beat nothing at all moves
    s.after(WIND - 60, () => k.stop(70))
    const fly = ln.len / SPEED
    s.after(WIND, () => {
      release(s, 3, 'rg-longbow', 'war')
      k.flash(0xfff6d0, 0.16, 160)
      k.shake(4, 260)
      k.sfx('launch', 0.4, 0.7)
      // the ground behind the archer blown clear
      for (let i = 0; i < 5; i++) dust(s, { x: s.feet.x - dx * (8 + i * 7) + dy * rnd(-8, 8), y: s.feet.y - dy * (6 + i * 6) + dx * rnd(-8, 8) }, 2, i * 30)
      drift(s, { x: me.x - dx * 14, y: me.y - dy * 12 }, 6, 'leaf', 'wood', 12)
      for (const side of [-1, 1]) k.gust(me.x - dx * 8 + dy * side * 14, me.y - dy * 8 + dx * side * 14, { dir: s.deg + 180 + side * 30, len: 36, look: 'wood', flip: side > 0 })
    })
    oneLine(s, ln.hand, ln.end, WIND, { art: 'rg-greatshaft', look: 'war', speed: SPEED, every: 22, grow: 1.6, linger: 700, w: 2 })
    k.beam(ln.hand, ln.end, { look: 'steel', w: 1, ms: 900, delay: WIND + fly })
    for (const h of hits) {
      const t = WIND + Math.min(fly, dist(ln.hand, s.hitP(h)) / SPEED)
      s.land(h, t, { bare: true })
      s.after(t, () => {
        const p = s.hitP(h), a = rad(s.deg)
        k.flash(0xffffff, 0.18, 200)
        k.stop(110)
        k.shake(5, 420)
        // the air broken wide open where it goes through, and everything behind the mark thrown on down the line
        k.sonic(p.x, p.y, { dir: s.deg, r: 16, look: 'war', ms: 260 })
        k.sonic(p.x + dx * 9, p.y + dy * 9, { dir: s.deg, r: 26, look: 'war', delay: 60, ms: 320 })
        k.sonic(p.x + dx * 20, p.y + dy * 20, { dir: s.deg, r: 36, look: 'wood', delay: 120, ms: 380 })
        // and the shock goes on up the lane past it, dying as it goes
        ;[30, 24, 18, 13, 9].forEach((r, i) => k.sonic(p.x + dx * (38 + i * 19), p.y + dy * (38 + i * 19), { dir: s.deg, r, look: i % 2 ? 'war' : 'wood', delay: 180 + i * 45, ms: 300 }))
        k.spray(p.x, p.y, { look: 'war', n: 28, angle: [a - 0.6, a + 0.6], speed: [120, 340], life: [260, 620], drag: 2.2, size: [1, 3] })
        k.spray(p.x, p.y, { look: 'wood', n: 12, angle: [a + PI - 0.8, a + PI + 0.8], speed: [40, 140], gravity: 240, life: [240, 480], ramp: [1, 2, 5, 5] })
        for (let i = 1; i <= 5; i++) dust(s, { x: p.x + dx * i * 11 + dy * rnd(-5, 5), y: p.y + 7 + dy * i * 11 + dx * rnd(-5, 5) }, 2, i * 28)
        drift(s, p, 9, 'plume', 'wood', 14)
        drift(s, p, 5, 'leaf', 'wood', 16)
        k.decal(p.x, p.y + 6, { look: 'earth', kind: 'crack', r: 16, ms: 1800 })
        // the shaft itself, through the mark and standing in the ground beyond it
        plant(s, { x: p.x + dx * 14, y: p.y + dy * 14 + 5 }, lean(s.deg), { art: 'rg-greatshaft', look: 'war', ms: 1500 })
        k.recoil(s.c.hits![h].id, dx * 7, dy * 7)
        k.sfx('boom2', 0.55)
      })
    }
    if (!hits.length) s.after(WIND + fly, () => (plant(s, { x: ln.end.x, y: ln.end.y + 6 }, lean(s.deg), { art: 'rg-greatshaft', look: 'war', ms: 1500 }), dust(s, { x: ln.end.x, y: ln.end.y + 8 }, 3), k.shake(2)))
  },

  /** Loosed high: the shaft comes down on the mark from over the lane, through it and into the ground — the struck one is nailed where it stands. */
  'pinning-shot': (s) => {
    const k = s.kit
    const ln = lane(s)
    if (!ln) return
    const WIND = 150
    const hits = s.hits()
    const mark = hits.length ? s.hitP(hits[0]) : ln.end
    longbow(s, WIND - 60)
    const ms = dist(ln.hand, mark) / 0.75
    s.after(WIND, () => (release(s, 2, 'rg-longbow'), k.sfx('launch', 0.34, 0.9)))
    k.shot(ln.hand, { x: mark.x, y: mark.y + 4 }, { art: 'rg-shaft', look: 'wood', ms, delay: WIND, arc: 18, streak: 14, trail: WAKE })
    k.sonic(ln.hand.x, ln.hand.y, { dir: s.deg, r: 7, look: 'wood', delay: WIND })
    s.landRest(WIND + ms, 0, { bare: true })
    s.after(WIND + ms, () => {
      const a = rad(steep(s.deg))
      plant(s, { x: mark.x + 2, y: mark.y + 10 }, steep(s.deg), { art: 'rg-shaft', ms: 1300 })
      dust(s, { x: mark.x, y: mark.y + 9 }, 2)
      k.decal(mark.x, mark.y + 9, { look: 'earth', kind: 'crack', r: 7, ms: 1300 })
      if (!hits.length) return
      k.spray(mark.x, mark.y, { look: 'wood', n: 8, angle: [a + PI - 0.7, a + PI + 0.7], speed: [40, 120], gravity: 220, life: [200, 380], ramp: [1, 2, 5, 5] })
      k.sonic(mark.x, mark.y - 2, { dir: steep(s.deg), r: 9, look: 'wood' })
      drift(s, mark, 2, 'plume', 'wood', 5)
      k.recoil(s.c.hits![hits[0]].id, 0, 3)
      k.shake(1.6)
      k.sfx('stab', 0.38)
    })
  },

  /** The sight locked: the eye's line run out to the mark, four corners come in on it from far off — once, and again closer — and it is held there. */
  'sight-lock': (s) => {
    const k = s.kit
    const a = s.c.at
    if (!a) return
    const p = k.chest(a.id, a.x, a.y)
    sightline(s, { x: s.me.x, y: s.me.y - 4 }, p, { look: 'blood', run: 200, ms: 1300 })
    sight(s, p, { look: 'blood', from: 46, to: 19, ms: 200, hold: 60 })
    sight(s, p, { look: 'blood', from: 19, to: 8, ms: 100, hold: 1000, delay: 260 })
    k.show('eye', s.me.x, s.me.y - 18, { look: 'steel', ms: 420, fade: 200 })
    s.after(200, () => k.sfx('stab', 0.14, 2))
    s.after(360, () => (k.show('reticle', p.x, p.y, { look: 'blood', ms: 1000, fade: 400 }), k.sfx('shimmer', 0.32, 1.3), k.shake(0.5)))
    s.landRest(360, 0, { bare: true })
  },

  /** Sunpiercer: a shaft the colour of the sun it is named for, and the whole of its way is its wake — the air broken wider and wider behind it, the ground's dust lifted under it, leaves torn along it, gold shed. */
  sunpiercer: (s) => {
    const k = s.kit
    const ln = lane(s)
    if (!ln) return
    const [dx, dy] = s.dv
    const WIND = 280, SPEED = 2
    longbow(s, WIND - 60, 'war')
    k.glow(ln.hand.x + dx * 5, ln.hand.y + dy * 5, { look: 'war', r: 6, ms: WIND, alpha: 0.7, grow: 1.6 })
    k.sfx('charge', 0.4, 1.2)
    s.after(WIND, () => (release(s, 3, 'rg-longbow', 'war'), k.flash(0xfff6d0, 0.14, 160), k.shake(3, 320), k.sfx('launch', 0.45, 0.7)))
    const fly = oneLine(s, ln.hand, ln.end, WIND, { art: 'rg-greatshaft', look: 'war', speed: SPEED, every: 22, grow: 1.4, linger: 520, w: 2 })
    for (let d = 10, i = 0; d < ln.len; d += 16, i++) {
      const q = lerp(ln.hand, ln.end, d / ln.len), t = WIND + d / SPEED
      dust(s, { x: q.x + dy * rnd(-4, 4), y: q.y + 9 + dx * rnd(-4, 4) }, 1, t)
      k.spray(q.x, q.y, { look: 'war', n: 2, speed: [10, 50], gravity: 50, life: [300, 600], delay: t })
      if (i % 2) s.after(t, () => drift(s, { x: q.x + dy * (i % 4 === 1 ? 9 : -9), y: q.y + dx * (i % 4 === 1 ? 9 : -9) }, 1, 'leaf', 'war', 3))
    }
    for (const h of s.hits()) {
      const t = WIND + Math.min(fly, dist(ln.hand, s.hitP(h)) / SPEED)
      s.land(h, t, { size: 3, sound: 'boom' })
      s.after(t, () => {
        const p = s.hitP(h), a = rad(s.deg)
        k.sonic(p.x + dx * 6, p.y + dy * 6, { dir: s.deg, r: 18, look: 'war', ms: 280 })
        k.spray(p.x, p.y, { look: 'war', n: 14, angle: [a - 0.6, a + 0.6], speed: [80, 220], life: [240, 520], drag: 2.4 })
        k.recoil(s.c.hits![h].id, dx * 5, dy * 5)
      })
    }
    s.after(WIND + fly, () => (plant(s, { x: ln.end.x, y: ln.end.y + 6 }, lean(s.deg), { art: 'rg-greatshaft', look: 'war', ms: 1200 }), dust(s, { x: ln.end.x, y: ln.end.y + 8 }, 3)))
  },

  // ------------------------------------------------------------------ the Skirmisher

  /** Four in the time of one, loosed off the one hop: the string never still, shafts leaving either side of it by turns, and the last lands hardest. */
  'arrow-flurry': all(
    (s) => (bowDrawn(s, 40), s.kit.hop(s.c.who, 4, (s.c.lines?.length ?? 4) * 62 + 80)),
    shafts({ wind: 60, stagger: 62, speed: 0.7, streak: 12, jitter: 3, pow: { size: 1 } }),
    (s) => {
      const last = s.hits()[s.hits().length - 1]
      if (last === undefined) return
      s.after(s.lands.get(last) ?? 0, () => {
        const p = s.hitP(last)
        s.kit.sonic(p.x, p.y, { dir: s.deg, r: 11, look: 'wind' })
        s.kit.shake(1.6)
        drift(s, p, 4, 'feather', 'wind')
      })
    },
  ),

  /** A wind out of nowhere, across everything near: it is seen in what it carries — its own curled lines, front after front, leaves and feathers flung across, the dust off the ground — and each foe is struck as the front reaches it. */
  crosswind: (s) => {
    const k = s.kit
    const me = s.me
    const R = ((s.c.range ?? 2) + 0.5) * T
    const [wx, wy] = [-s.dv[1], s.dv[0]]
    const dir = s.deg + 90
    const SWEEP = 260
    const when = (p: P) => 60 + (((p.x - me.x) * wx + (p.y - me.y) * wy + R) / (2 * R)) * SWEEP
    k.sfx('wind', 0.45)
    s.swing()
    for (let i = 0; i < 16; i++) {
      const q = { x: me.x + rnd(-R, R), y: me.y + rnd(-R, R) * 0.8 }
      k.gust(q.x, q.y, { dir: dir + rnd(-8, 8), len: pick([28, 36, 44]), look: 'wind', delay: Math.max(1, when(q) - 50), flip: Math.random() < 0.5, ms: 320 })
    }
    for (let i = 0; i < 13; i++) {
      const off = rnd(-R, R)
      const a = { x: me.x - wx * (R + 12) + s.dv[0] * off, y: me.y - wy * (R + 12) + s.dv[1] * off - 4 }
      k.shot(a, { x: a.x + wx * (2 * R + 34) + rnd(-8, 8), y: a.y + wy * (2 * R + 34) + rnd(-8, 8) }, { art: i % 3 ? 'leaf' : 'feather', look: i % 3 ? 'thorn' : 'wind', ms: rnd(300, 420), delay: 30 + i * 16, spin: rnd(8, 18) })
    }
    for (const h of s.hits()) {
      const p = s.hitP(h)
      const t = when(p)
      s.land(h, t, { bare: true })
      s.after(t, () => {
        k.recoil(s.c.hits![h].id, wx * 5, wy * 5)
        k.sonic(p.x - wx * 4, p.y - wy * 4, { dir, r: 9, look: 'wind' })
        dust(s, { x: p.x, y: p.y + 6 }, 2)
        k.decal(p.x, p.y + 7, { look: 'earth', kind: 'pool', r: 6, ms: 700 })
        drift(s, p, 2, 'feather', 'wind', 5)
        k.shake(0.7)
        k.sfx('hit2', 0.24, 1.2)
      })
    }
    s.after(60 + SWEEP * 0.5, () => k.sfx('whoosh', 0.3, 0.8))
  },

  /** Ten Thousand Feathers: the archer goes up on wings of thrown feathers, the wind of them wound out over the whole field, every shaft in the quiver at the sky — and the sky begins to let fall what it was holding. */
  'falling-feathers': (s) => {
    const k = s.kit
    const me = s.me
    const R = ((s.c.radius ?? 2) + 0.5) * T
    k.dim(0.3, 800, 0x08141a)
    k.hop(s.c.who, 12, 520)
    k.sfx('wings', 0.5)
    k.shake(2.2, 700)
    for (const side of [-1, 1]) {
      featherWing(s, side, { n: 7, ms: 620, sweep: 58, reach: 12 })
      featherWing(s, side, { n: 5, ms: 520, sweep: 40, delay: 110, reach: 7 })
      dust(s, { x: s.feet.x + side * 14, y: s.feet.y }, 2, 240)
    }
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * PI * 2, d = R * (0.45 + (i % 3) * 0.3)
      k.gust(me.x + Math.cos(a) * d, me.y + Math.sin(a) * d * 0.75, { dir: deg(a) + 90, len: i % 2 ? 36 : 44, look: 'wind', delay: 80 + i * 34, ms: 380 })
    }
    for (let i = 0; i < 9; i++) {
      const x = (i - 4) * 9, t = 120 + i * 22
      k.shot({ x: me.x + x * 0.2, y: me.y - 10 }, { x: me.x + x * 3, y: me.y - 180 }, { art: 'arrow', look: 'wind', ms: 210, delay: t, streak: 18, trail: WAKE })
      k.sonic(me.x + x * 0.5, me.y - 26, { dir: 270, r: 6, look: 'wind', delay: t })
      s.after(t, () => k.sfx('launch', 0.2, rnd(1, 1.3)))
    }
    // feathers over the whole view, slow
    for (let i = 0; i < 46; i++) k.show(i % 4 ? 'feather' : 'plume', me.x + rnd(-200, 200), me.y + rnd(-135, 60), { look: 'wind', angle: rnd(0, 360), turn: rnd(-160, 160), dx: rnd(-14, 14), dy: rnd(26, 60), ms: rnd(1400, 2600), delay: 260 + i * 30, fade: 400, ease: 'Sine.easeInOut' })
  },
  'falling-feathers:volley': (s) => {
    const k = s.kit
    const me = s.me
    rain({ look: 'wind', n: 18, slant: 22, height: 128, ms: 150, over: 520, wind: s.c.n ? 0 : 320, pow: { size: 1 }, onGround: (st, p) => Math.random() < 0.4 && drift(st, p, 1, 'feather', 'wind', 3) })(s)
    k.shake(0.9)
    if ((s.c.n ?? 0) % 2 === 0) k.sfx('wings', 0.22, 1.3)
    for (let i = 0; i < 10; i++) k.show(i % 3 ? 'feather' : 'plume', me.x + rnd(-170, 170), me.y + rnd(-120, 40), { look: 'wind', angle: rnd(0, 360), turn: rnd(-160, 160), dx: rnd(-12, 12), dy: rnd(24, 50), ms: rnd(900, 1500), delay: 1 + i * 60, fade: 360, ease: 'Sine.easeInOut' })
  },

  /** Gone with the wind and set down four cells on: the body crosses in one low breath, the wind's lines curling along its way, feathers where it was. */
  flit: (s) => {
    const k = s.kit
    const path = s.c.path
    if (!path || path.length < 2) return
    const a = rootOf(path[0]), b = rootOf(path[path.length - 1])
    const dir = way(a, b)
    const len = gustLen(dist(a, b) * 0.5)
    k.sfx('wind', 0.34, 1.3)
    k.fly(s.c.who, a, { ms: 120, arc: 3, ease: 'Quad.easeOut' })
    dust(s, { x: a.x, y: a.y - 2 }, 1)
    drift(s, { x: a.x, y: a.y - 12 }, 6, 'feather', 'wind', 6)
    const [px, py] = [-Math.sin(rad(dir)), Math.cos(rad(dir))]
    for (let i = 0; i < 6; i++) {
      const q = lerp(a, b, 0.12 + i * 0.15), side = (i % 2 ? 1 : -1) * (4 + (i % 3) * 3)
      k.gust(q.x + px * side, q.y - 9 + py * side, { dir, len, look: 'wind', delay: 1 + i * 20, flip: i % 2 === 1, ms: 320 })
      s.after(30 + i * 24, () => drift(s, { x: q.x, y: q.y - 12 }, 2, 'feather', 'wind', 6))
    }
    s.after(120, () => (dust(s, { x: b.x, y: b.y - 2 }, 2), k.gust(b.x, b.y - 4, { dir, len: 20, look: 'wind', ms: 240 })))
  },

  /** Five long feathers thrown from the hand at the top of a hop, fanned to their rows and shedding as they go; what they strike is bogged, and those that miss stand in the ground. */
  'flying-feathers': all(
    (s) => (s.after(90, () => s.swing()), s.kit.hop(s.c.who, 6, 240), s.kit.lunge(s.c.who, s.dv[0] * 3, s.dv[1] * 3), s.kit.gust(s.me.x, s.me.y - 4, { dir: s.deg, len: 28, look: 'wind', delay: 70 })),
    shafts({ art: 'plume', look: 'wind', wind: 90, fan: true, stagger: 14, speed: 0.55, streak: 8, shed: 'feather', z: false, sound: 'whoosh', pow: { bare: true } }),
    onHits((s, p) => {
      const k = s.kit
      plant(s, { x: p.x, y: p.y + 2 }, lean(s.deg), { art: 'plume', look: 'wind', ms: 380 })
      drift(s, p, 2, 'feather', 'wind', 5)
      dust(s, { x: p.x, y: p.y + 6 }, 1)
      k.decal(p.x, p.y + 7, { look: 'earth', kind: 'pool', r: 6, ms: 600 })
      k.shake(0.5)
      k.sfx('thud', 0.24, 1.4)
    }),
  ),

  /** Gale Dance: from foe to foe faster than the eye — the body is not seen between; only the wind's lines curling from stop to stop, feathers flung at each, and a shaft loosed into each foe from arm's length — till the last leg sets it down. */
  'gale-dance': (s) => {
    const k = s.kit
    const path = s.c.path ?? []
    const legs = path.length - 1
    if (legs < 1) return void s.landRest(0, 60, { size: 2 })
    const LEG = 95
    k.sfx('wind', 0.4, 1.2)
    k.fly(s.c.who, rootOf(path[legs - 1]), { ms: LEG, delay: (legs - 1) * LEG, arc: 7, ease: 'Quad.easeOut' })
    for (let i = 0; i < legs; i++) {
      const a = rootOf(path[i]), b = rootOf(path[i + 1])
      const dir = way(a, b), t = 1 + i * LEG
      const m = lerp(a, b, 0.5), n = lerp(a, b, 0.3)
      k.gust(m.x, m.y - 9, { dir, len: gustLen(dist(a, b) * 0.9), look: 'wind', delay: t, flip: i % 2 === 1, ms: 320 })
      k.gust(n.x, n.y - 17, { dir, len: 36, look: 'wind', delay: t + 20, flip: i % 2 === 0, ms: 280 })
      k.gust(m.x, m.y - 1, { dir, len: 28, look: 'wind', delay: t + 40, flip: i % 2 === 1, ms: 260 })
      s.after(t, () => (dust(s, { x: a.x, y: a.y - 2 }, 1), drift(s, { x: a.x, y: a.y - 12 }, 2, 'feather', 'wind', 5)))
      if (i < legs - 1) s.after(t + LEG, () => dust(s, { x: b.x, y: b.y - 2 }, 1))
    }
    for (const h of s.hits()) {
      const leg = Math.min(legs - 1, s.c.hits![h].n ?? 0)
      const stop = rootOf(path[leg + 1])
      const hand = { x: stop.x, y: stop.y - CHEST }
      const to = s.hitP(h)
      const t = leg * LEG + LEG * 0.8, dir = way(hand, to)
      const ms = Math.max(40, dist(hand, to) / 0.6)
      k.show('bow', lerp(hand, to, 0.3).x, lerp(hand, to, 0.3).y, { look: 'wood', angle: dir, ms: 120, delay: t - 30, fade: 40 })
      k.shot(hand, to, { art: 'arrow', look: 'wood', ms, delay: t, streak: 10, trail: WAKE })
      k.sonic(hand.x, hand.y, { dir, r: 6, look: 'wind', delay: t })
      s.after(t, () => k.sfx('launch', 0.22, rnd(1.1, 1.4)))
      s.land(h, t + ms, { size: 2 })
      // the wind of the passing wound round the struck one
      k.gust(to.x, to.y - 6, { dir: dir + 90, len: 36, look: 'wind', delay: t + ms, ms: 300 })
      k.gust(to.x, to.y + 3, { dir: dir - 90, len: 28, look: 'wind', delay: t + ms + 40, flip: true, ms: 280 })
      s.after(t + ms, () => drift(s, to, 3, 'feather', 'wind', 8))
    }
    s.after(lastLand(s), () => (k.stop(45), k.shake(2, 240)))
    s.after(legs * LEG + 40, () => (drift(s, s.me, 7, 'feather', 'wind', 14), dust(s, s.feet, 2)))
  },

  /** A shaft that will not stop at one: it rings off each — sparks, a feather, the struck one knocked — and goes on to the next, and stays in the last. */
  ricochet: all(draw(100), (s) => {
    const k = s.kit
    let from = { x: s.me.x + s.dv[0] * 7, y: s.me.y + s.dv[1] * 7 }
    let t = 100
    s.after(t, () => (release(s, 1), k.sfx('launch', 0.3)))
    const hits = s.hits()
    hits.forEach((h, i) => {
      const to = s.hitP(h)
      const ms = Math.max(50, dist(from, to) / 0.7)
      const dir = way(from, to)
      k.shot(from, to, { art: 'arrow', look: 'wood', ms, delay: t, streak: 16, trail: WAKE })
      k.sonic(from.x, from.y, { dir, r: i ? 9 : 6, look: 'wood', delay: t })
      t += ms
      const last = i === hits.length - 1
      s.land(h, t, last ? { size: 2 } : { bare: true })
      if (!last)
        s.after(t, () => {
          k.spray(to.x, to.y, { look: 'steel', n: 6, speed: [50, 130], life: [120, 260], drag: 3 })
          drift(s, to, 1, 'plume', 'wood', 4)
          k.recoil(s.c.hits![h].id, Math.cos(rad(dir)) * 3, Math.sin(rad(dir)) * 3)
          k.shake(0.9)
          k.sfx('hit3', 0.3, 1.2 + i * 0.15)
        })
      from = to
    })
  }),

  /** Wings beaten once — two fans of thrown feathers swept down at the archer's back — the stroke's wind curled out along the ground on either side, and the archer light on their feet after. */
  wingbeat: (s) => {
    const k = s.kit
    const me = s.me
    k.hop(s.c.who, 8, 320)
    for (const side of [-1, 1]) {
      featherWing(s, side, { ms: 440, sweep: 55 })
      k.gust(me.x + side * 14, s.feet.y - 2, { dir: side > 0 ? 0 : 180, len: 36, look: 'wind', delay: 150, flip: side < 0, ms: 340 })
      k.gust(me.x + side * 9, s.feet.y - 10, { dir: side > 0 ? 18 : 162, len: 28, look: 'wind', delay: 190, flip: side < 0, ms: 300 })
      dust(s, { x: s.feet.x + side * 12, y: s.feet.y }, 2, 150)
    }
    s.after(150, () => (drift(s, me, 6, 'feather', 'wind', 14), k.sfx('wings', 0.45), k.shake(0.8)))
    for (let i = 0; i < 3; i++) k.gust(s.feet.x + (i % 2 ? 6 : -6), s.feet.y - 3, { dir: 270, len: 20, look: 'wind', delay: 440 + i * 160, flip: i % 2 === 0, ms: 300 })
  },

  // ------------------------------------------------------------------ learned later: the bow

  /** The wind drawn into the string and sent with the shaft: it flies in the middle of its own gale, and the one it finds is lifted off the ground and thrown back down the lane. */
  'gale-arrow': (s) => {
    const k = s.kit
    const way0 = lane(s)
    if (!way0) return
    const { hand, end, len } = way0
    const [dx, dy] = s.dv
    const WIND = 190, SPEED = 0.8
    draw(WIND)(s)
    // the air for yards about drawn in to the nock
    for (let i = 0; i < 6; i++) {
      const a = rad(s.deg + 180 + (i - 2.5) * 34), r = rnd(26, 38)
      k.gust(s.me.x + Math.cos(a) * r * 0.6, s.me.y + Math.sin(a) * r * 0.6, { dir: deg(a) + 180, len: 28, look: 'wind', delay: i * 18, flip: i % 2 === 0, ms: 230 })
    }
    k.sfx('wind', 0.34, 1.2)
    const ms = len / SPEED
    s.after(WIND, () => (release(s, 2), k.sfx('launch', 0.36, 0.85), k.sfx('whoosh', 0.35, 0.8)))
    k.shot(hand, end, { art: 'rg-shaft', look: 'wind', ms, delay: WIND, streak: 32, trail: WAKE })
    for (let d = 4, i = 0; d < len; d += 13, i++) {
      const q = lerp(hand, end, d / len), t = WIND + d / SPEED
      k.sonic(q.x, q.y, { dir: s.deg, r: 7 + Math.min(i, 6) * 1.6, look: 'wind', delay: t, ms: 280 })
      const side = i % 2 ? 1 : -1
      k.gust(q.x + dy * side * 9, q.y + dx * side * 9, { dir: s.deg + side * 14, len: 28, look: 'wind', delay: t, flip: side > 0, ms: 320 })
      if (i % 2) dust(s, { x: q.x, y: q.y + 9 }, 1, t)
    }
    const hits = s.hits()
    for (const h of hits) {
      const p = s.mid(s.c.hits![h])
      const t = WIND + Math.max(30, dist(hand, p) / SPEED)
      s.land(h, t, { bare: true })
      const m = moveOf(s, h)
      if (m) (thrown(s, m, t, 260, 10), skid(s, m, t, 260))
      s.after(t, () => {
        k.stop(35)
        k.shake(1.9)
        k.sfx('impact', 0.36, 1.1)
        k.sfx('wind', 0.45, 0.8)
        k.sonic(p.x, p.y, { dir: s.deg, r: 14, look: 'wind', ms: 260 })
        k.sonic(p.x + dx * 8, p.y + dy * 8, { dir: s.deg, r: 21, look: 'wind', delay: 60, ms: 320 })
        for (const a of [-24, 0, 24]) k.gust(p.x + Math.cos(rad(s.deg + a)) * 24, p.y + Math.sin(rad(s.deg + a)) * 24, { dir: s.deg + a, len: 44, look: 'wind', flip: a > 0, ms: 400 })
        k.spray(p.x, p.y, { look: 'wind', n: 14, angle: [rad(s.deg - 28), rad(s.deg + 28)], speed: [90, 220], life: [220, 440], drag: 2.4 })
        for (let i = 0; i < 6; i++) k.show(i % 2 ? 'leaf' : 'feather', p.x + rnd(-6, 6), p.y + rnd(-6, 6), { look: i % 2 ? 'wood' : 'wind', angle: rnd(0, 360), turn: rnd(180, 420), dx: dx * rnd(30, 60) + rnd(-12, 12), dy: dy * rnd(30, 60) + rnd(-12, 12), ms: rnd(480, 760), fade: 220 })
      })
    }
    if (!hits.length) s.after(WIND + ms, () => (plant(s, { x: end.x, y: end.y + 6 }, lean(s.deg), { art: 'rg-shaft' }), dust(s, { x: end.x, y: end.y + 8 }, 2), k.gust(end.x, end.y, { dir: s.deg, len: 36, ms: 340 })))
  },

  /** Pitch lit at the head: a burning shaft trailing smoke, that stands where it struck and lets the fire out cell by cell round it — a slow catch, not a blast. */
  'fire-arrow': (s) => {
    const k = s.kit
    if (!s.c.at) return
    const [dx, dy] = s.dv
    const WIND = 190, SPEED = 0.62
    draw(WIND)(s)
    const tip = { x: s.me.x + dx * 17, y: s.me.y + dy * 15 - (dy < 0 ? 6 : 0) }
    k.flame(tip.x, tip.y + 3, { h: 10, ms: WIND, depth: AIR })
    k.spray(tip.x, tip.y, { look: 'fire', n: 6, angle: [-PI * 0.8, -PI * 0.2], speed: [14, 44], gravity: -40, life: [240, 460], delay: 40 })
    k.sfx('fire', 0.26, 1.3)
    const hand = { x: s.me.x + dx * 8, y: s.me.y + dy * 7 }
    const at = s.cell(s.c.at)
    const end = { x: at.x, y: at.y - 2 }
    const ms = Math.max(50, dist(hand, end) / SPEED), T0 = WIND + ms
    s.after(WIND, () => (release(s, 1), k.sfx('launch', 0.3)))
    k.shot(hand, end, { art: 'rg-shaft', look: 'fire', ms, delay: WIND, streak: 18, trail: 3, glow: 14 })
    for (let f = 0.15; f < 1; f += 0.2) k.puff(lerp(hand, end, f).x, lerp(hand, end, f).y - 2, { look: 'ink', tones: [3, 4, 4], n: 1, r: 4, rise: 12, ms: 520, alpha: 0.55, delay: WIND + ms * f + 40 })
    plant(s, { x: end.x, y: end.y + 7 }, lean(s.deg), { art: 'rg-shaft', look: 'fire', ms: 900, delay: T0 })
    k.decal(at.x, at.y + 3, { kind: 'scorch', look: 'fire', r: 21, ms: 1500, delay: T0 + 60 })
    // the fire's own way over the ground: the middle, the four beside it, the corners
    const catches = (c: Cell): number => T0 + (Math.abs(c.x - s.c.at!.x) + Math.abs(c.y - s.c.at!.y)) * 85
    for (const c of s.c.cells ?? []) {
      const p = s.cell(c), t = catches(c), mid = t === T0
      k.flame(p.x, p.y + 6, { h: mid ? 24 : 16, n: mid ? 3 : 2, spread: 5, ms: 950 - (t - T0), delay: t })
      k.spray(p.x, p.y + 2, { look: 'fire', n: 4, angle: [-PI * 0.8, -PI * 0.2], speed: [20, 70], gravity: -30, life: [280, 560], delay: t })
      k.puff(p.x, p.y - 6, { look: 'ink', tones: [3, 4, 4], n: 1, r: 5, rise: 16, ms: 700, alpha: 0.5, delay: t + 620 })
    }
    s.after(T0, () => (k.glow(at.x, at.y, { look: 'fire', r: 30, ms: 420, alpha: 0.4 }), k.shake(1.3), k.sfx('fire', 0.45, 0.9), k.sfx('thud', 0.25, 1.2)))
    for (const h of s.hits()) {
      const v = s.c.hits![h], t = catches(v) + 30
      s.land(h, t, { bare: true })
      s.after(t, () => {
        const p = s.hitP(h)
        k.tint(v.id, 0xffa040, 90)
        k.spark(p.x, p.y, { look: 'fire', size: 13, n: 6 })
        k.flame(p.x, p.y + 7, { h: 14, n: 2, spread: 3, ms: 700, depth: AIR })
        k.sfx('hit', 0.24, 0.9)
      })
    }
  },

  // ------------------------------------------------------------------ learned later: the Hunter

  /** No arrow: the falcon goes up off the glove, hangs, folds, and is a stone with talons; it rakes what it strikes and beats away up out of the feathers. */
  'falcon-strike': (s) => {
    const k = s.kit
    const way0 = lane(s)
    if (!way0) return
    const [dx] = s.dv
    const h0 = s.hits()[0]
    const mark = h0 !== undefined ? s.hitP(h0) : way0.end
    const glove = { x: s.me.x + dx * 8, y: s.me.y - 6 }
    const top = { x: lerp(glove, mark, 0.3).x - (dx ? 0 : 22), y: Math.min(glove.y, lerp(glove, mark, 0.3).y) - 46 }
    const UP = 230, HANG = 90
    k.lunge(s.c.who, dx * 2, -3)
    k.sfx('bird', 0.32, 1.1)
    k.sfx('wings', 0.34, 1.2)
    k.shot(glove, top, { art: 'rg-falcon', look: 'beast', ms: UP, ease: 'Sine.easeOut' })
    drift(s, glove, 3, 'feather', 'beast', 6)
    for (const side of [-1, 1]) k.gust(glove.x + side * 7, glove.y + 3, { dir: 90 + side * 30, len: 20, look: 'wood', flip: side > 0, ms: 240 })
    const dive = way(top, mark)
    k.show('rg-falcon', top.x, top.y, { look: 'beast', angle: way(glove, top), turn: ((dive - way(glove, top) + 540) % 360) - 180, ms: HANG, fade: 1, delay: UP, ease: 'Linear' })
    const T1 = UP + HANG, ms = Math.max(120, dist(top, mark) / 0.75), T2 = T1 + ms
    // its shadow runs over the ground to meet it
    k.show('rg-shade', glove.x, s.feet.y, { look: 'earth', dx: mark.x - glove.x, dy: mark.y + 8 - s.feet.y, ms: T2, fade: 1, alpha: 0.4, grow: 1.7, depth: FLAT, ease: 'Quad.easeIn' })
    s.after(T1, () => k.sfx('whoosh', 0.4, 1.3))
    k.shot(top, mark, { art: 'rg-stoop', look: 'beast', ms, delay: T1, ease: 'Quad.easeIn', streak: 36 })
    for (const f of [0.35, 0.62, 0.85]) {
      const q = lerp(top, mark, f), t = T1 + ms * Math.sqrt(f)
      k.sonic(q.x, q.y, { dir: dive, r: 6 + f * 6, look: 'wood', delay: t })
      s.after(t, () => drift(s, q, 1, 'feather', 'beast', 3))
    }
    s.landRest(T2, 0, { bare: true })
    s.after(T2, () => {
      if (h0 !== undefined) {
        k.stop(40)
        k.show('rg-talons', mark.x, mark.y - 5, { look: 'beast', angle: dive - 90, ms: 200, fade: 80, dy: 5 })
        k.show('rg-claws', mark.x, mark.y, { look: 'blood', ms: 380, fade: 200, flipX: dx < 0 })
        k.spray(mark.x, mark.y, { look: 'blood', n: 14, speed: [50, 150], gravity: 260, life: [260, 500], floor: 9 })
        k.recoil(s.c.hits![h0].id, Math.cos(rad(dive)) * 3, 3)
        k.decal(mark.x, mark.y + 9, { kind: 'pool', look: 'earth', r: 9, ms: 1500 })
        k.shake(1.8)
        k.sfx('slash3', 0.4)
        k.sfx('impact', 0.3, 1.1)
        for (const t of [260, 560, 900]) s.after(t, () => k.spray(s.hitP(h0).x, s.hitP(h0).y + 2, { look: 'blood', n: 3, speed: [6, 24], gravity: 240, life: [240, 400], floor: 8 }))
      } else k.shake(0.8)
      drift(s, mark, 6, 'feather', 'beast', 12)
      dust(s, { x: mark.x, y: mark.y + 8 }, 3)
    })
    // it beats up out of it, over the hunter's shoulder and away
    const out = { x: mark.x + (dx < 0 ? -64 : 64), y: mark.y - 78 }
    k.shot(mark, out, { art: 'rg-falcon', look: 'beast', ms: 520, arc: -14, delay: T2 + 110, ease: 'Sine.easeIn' })
    s.after(T2 + 110, () => (k.sfx('wings', 0.3), k.sfx('bird', 0.24, 0.85), k.gust(mark.x, mark.y - 6, { dir: way(mark, out), len: 28, look: 'wood', ms: 280 })))
  },

  /** A straw man, thrown end over end and planted: a red rag set flying off it, and every eye within reach turned that way — seen as it turns. */
  bait: (s) => {
    const k = s.kit
    const m = s.c.made?.[0]
    if (!m) return
    const [dx, dy] = s.dv
    const p = s.cell(m)
    const FLY = 320, LURE = FLY + 170
    k.lunge(s.c.who, dx * 4, dy * 4)
    k.sfx('whoosh', 0.32, 0.9)
    k.hide(m.id, FLY)
    k.shot({ x: s.me.x, y: s.me.y - 6 }, { x: p.x, y: p.y - 3 }, { art: 'rg-straw', look: 'beast', ms: FLY, arc: 28, spin: 17 })
    s.after(FLY, () => {
      k.hop(m.id, 4, 170)
      dust(s, { x: p.x, y: p.y + 6 }, 3)
      k.spray(p.x, p.y, { look: 'beast', n: 12, angle: [-PI, 0], speed: [30, 90], gravity: 200, life: [320, 620], ramp: [2, 2, 3, 4], floor: 8 })
      k.shake(1)
      k.sfx('thud', 0.42, 0.9)
    })
    // the rag: caught by the wind and let fall, over and over while they come
    for (let i = 0; i < 4; i++) {
      k.show('plume', p.x + 7, p.y - 13, { look: 'blood', angle: i % 2 ? -26 : 14, turn: i % 2 ? 40 : -40, ms: 340, fade: i === 3 ? 160 : 1, delay: LURE + i * 340, ease: 'Sine.easeInOut' })
      k.gust(p.x + 14, p.y - 13 + (i % 2) * 5, { dir: 0, len: 20, look: 'blood', delay: LURE + i * 340, flip: i % 2 > 0, ms: 300 })
    }
    k.ring(p.x, p.y + 5, { look: 'blood', r: 26, ms: 420, delay: LURE })
    s.after(LURE, () => k.sfx('shimmer', 0.3, 0.7))
    s.hits().forEach((h, i) => {
      const t = LURE + 90 + i * 60
      const q = s.hitP(h)
      s.land(h, t, { bare: true })
      k.show('rg-bang', q.x, q.y - 15, { look: 'blood', ms: 620, fade: 160, delay: t, dy: -3, ease: 'Back.easeOut' })
      s.after(t, () => {
        k.hop(s.c.hits![h].id, 4, 160)
        sightline(s, { x: q.x, y: q.y }, { x: p.x, y: p.y - 4 }, { look: 'blood', run: 200, ms: 620 })
        k.sfx('talk', 0.2, 1.5)
      })
    })
  },

  /** The wood answers from under: roots go out through the ground like spokes, heaving it, and close over the ankles of whatever stands on it. */
  rootsnare: (s) => {
    const k = s.kit
    const o = { x: s.feet.x, y: s.feet.y - 4 }
    const R = (s.c.range ?? 3) * T
    const WIND = 170, SPEED = 0.2
    const reach = (p: P): number => WIND + Math.hypot(p.x - o.x, p.y - o.y) / SPEED
    k.hop(s.c.who, 5, WIND)
    k.sfx('charge', 0.24, 0.6)
    drift(s, s.me, 5, 'leaf', 'thorn', 16)
    k.decal(o.x, o.y + 2, { kind: 'crack', look: 'thorn', r: 18, ms: 1700, delay: WIND })
    s.after(WIND, () => (k.sfx('quake', 0.45), k.shake(2.2, 420), dust(s, o, 3), k.recoil(s.c.who, 0, 2)))
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * PI * 2 + 0.2
      for (let d = 14, j = 0; d <= R + 6; d += 13, j++) {
        const w = a + Math.sin(d / 11 + i) * 0.16
        const p = { x: o.x + Math.cos(w) * d, y: o.y + Math.sin(w) * d * 0.9 }
        const t = reach(p), left = 1250 - (t - WIND) + rnd(-60, 60)
        const last = d + 13 > R + 6
        if (last) k.show('rg-rootspike', p.x, p.y + 4, { look: 'thorn', originY: 1, ms: left, fade: 220, delay: t, flipX: Math.cos(w) < 0, depth: standing(p.y + 3) })
        else k.show('rg-root', p.x, p.y + 1, { look: 'thorn', scale: j % 2 ? 0.8 : 1, ms: left, fade: 220, delay: t, flipX: i % 2 > 0, depth: standing(p.y) })
        k.spray(p.x, p.y, { look: 'earth', n: 3, angle: [-PI * 0.85, -PI * 0.15], speed: [30, 90], gravity: 280, life: [220, 420], floor: 3, delay: t })
        if (last) k.puff(p.x, p.y, { look: 'earth', n: 2, r: 4, spread: 4, delay: t })
      }
    }
    for (const h of s.hits()) {
      const q = s.hitP(h), t = Math.max(WIND + 60, reach({ x: q.x, y: q.y + 9 }))
      s.land(h, t, { bare: true })
      s.after(t, () => {
        const p = s.hitP(h), foot = p.y + 10, HOLD = 1300
        k.show('rg-rootspike', p.x - 7, foot, { look: 'thorn', originY: 1, ms: HOLD, fade: 240, depth: standing(foot - 9) })
        k.show('rg-rootspike', p.x + 7, foot, { look: 'thorn', originY: 1, flipX: true, ms: HOLD, fade: 240, delay: 40, depth: standing(foot - 9) })
        k.show('rg-root', p.x, foot - 3, { look: 'thorn', ms: HOLD, fade: 240, delay: 80, depth: standing(foot + 4) })
        k.show('rg-root', p.x, foot - 9, { look: 'thorn', scale: 0.8, flipX: true, ms: HOLD, fade: 240, delay: 130, depth: standing(foot + 4) })
        k.spray(p.x, foot - 2, { look: 'earth', n: 9, angle: [-PI, 0], speed: [40, 120], gravity: 280, life: [240, 460], floor: 3 })
        k.spray(p.x, p.y, { look: 'thorn', n: 6, speed: [30, 80], life: [180, 340], drag: 3 })
        k.recoil(s.c.hits![h].id, 0, 3)
        k.shake(1)
        k.sfx('thud', 0.32, 0.8)
        // it strains, and they hold
        for (const w of [380, 760]) s.after(w, () => k.recoil(s.c.hits![h].id, w === 380 ? 2 : -2, 0))
        drift(s, { x: p.x, y: p.y - 8 }, 3, 'leaf', 'thorn', 9)
      })
    }
  },

  // ------------------------------------------------------------------ learned later: the Sharpshooter

  /** A charge lashed behind the head, its fuse spitting: the bolt goes in — there is a breath in which nothing happens — and then iron everywhere. */
  'explosive-arrow': (s) => {
    const k = s.kit
    const way0 = lane(s)
    if (!way0 || !s.c.at) return
    const [dx, dy] = s.dv
    const { hand } = way0
    const c = s.cell(s.c.at), at = { x: c.x, y: c.y - 3 }
    const WIND = 260, FUSE = 170
    longbow(s, WIND - 60)
    k.sfx('charge', 0.22, 1.5)
    for (let t = 30; t < WIND; t += 34) k.spray(hand.x + dx * 9, hand.y + dy * 8 - 3, { look: 'fire', n: 3, speed: [20, 80], life: [90, 200], ramp: [1, 1, 2, 3], delay: t })
    const ms = Math.max(40, dist(hand, at) / 1.0), T1 = WIND + ms, BOOM = T1 + FUSE
    s.after(WIND, () => (release(s, 2, 'rg-longbow'), k.sfx('launch', 0.4, 0.75)))
    k.shot(hand, at, { art: 'rg-boltshaft', look: 'steel', ms, delay: WIND, streak: 28 })
    for (let f = 0.1; f < 1; f += 0.15) k.spray(lerp(hand, at, f).x, lerp(hand, at, f).y - 2, { look: 'fire', n: 3, speed: [10, 50], gravity: 120, life: [160, 340], ramp: [1, 2, 3, 4], delay: WIND + ms * f })
    // it sticks, spitting
    k.show('rg-boltshaft', at.x - dx * 7, at.y - dy * 7, { look: 'steel', angle: s.deg, ms: FUSE, fade: 1, delay: T1 })
    s.after(T1, () => (k.sfx('stab', 0.35), k.shake(0.5)))
    for (let t = 0; t < FUSE; t += 28) k.spray(at.x - dx * 4, at.y - dy * 4 - 4, { look: 'fire', n: 4, angle: [-PI, 0], speed: [40, 120], life: [80, 180], ramp: [1, 1, 2, 2], delay: T1 + t })
    k.glow(at.x, at.y, { look: 'fire', r: 7, ms: FUSE, alpha: 0.7, grow: 2, delay: T1 })
    s.landRest(BOOM, 0, { bare: true })
    s.after(BOOM, () => {
      k.stop(70)
      k.flash(0xffe0a0, 0.22, 130)
      k.shake(4, 360)
      k.sfx('boom2', 0.55)
      k.sfx('blast', 0.4, 0.8)
      k.glow(at.x, at.y, { look: 'fire', r: 40, ms: 320, alpha: 0.7 })
      k.spark(at.x, at.y, { look: 'fire', size: 30, n: 18 })
      k.ring(at.x, at.y + 5, { look: 'fire', r: 32, ms: 260 })
      k.decal(c.x, c.y + 3, { kind: 'crack', look: 'earth', r: 18, ms: 1700 })
      k.decal(c.x, c.y + 3, { kind: 'scorch', look: 'fire', r: 25, ms: 1900 })
      k.puff(at.x, at.y, { look: 'fire', n: 6, r: 9, spread: 16, rise: 12, ms: 340 })
      k.puff(at.x, at.y - 4, { look: 'ink', tones: [3, 4, 5], n: 9, r: 9, spread: 22, rise: 30, ms: 950, alpha: 0.8, delay: 90 })
      k.spray(at.x, at.y, { look: 'fire', n: 18, speed: [80, 240], gravity: 220, life: [260, 620] })
      // the iron of it: each piece on its own arc, and the dust where it comes down
      for (let i = 0; i < 11; i++) {
        const a = (i / 11) * PI * 2 + rnd(-0.2, 0.2), r = rnd(28, 52), t = rnd(260, 400)
        const to = { x: at.x + Math.cos(a) * r, y: at.y + 6 + Math.sin(a) * r * 0.75 }
        k.shot(at, to, { art: 'shard', look: i % 3 ? 'steel' : 'fire', ms: t, arc: rnd(10, 26), spin: 22, streak: 10, ease: 'Quad.easeOut' })
        dust(s, to, 1, t)
      }
      for (const h of s.hits()) {
        const v = s.c.hits![h], q = s.hitP(h), d = Math.max(1, dist(at, q))
        k.tint(v.id, 0xfff0c0, 90)
        k.recoil(v.id, ((q.x - at.x) / d) * 4, ((q.y - at.y) / d) * 4)
        k.spark(q.x, q.y, { look: 'war', size: 15, n: 6 })
      }
    })
    s.after(BOOM + 420, () => k.flame(c.x, c.y + 6, { h: 10, n: 4, spread: 15, ms: 600 }))
  },

  /** Aimed low. The line of sight goes to the knee and the shaft goes through it, and what is left standing drags that leg through its own blood. */
  'crippling-shot': (s) => {
    const k = s.kit
    const way0 = lane(s)
    if (!way0) return
    const [dx, dy] = s.dv
    const h = s.hits()[0]
    const p = h !== undefined ? s.hitP(h) : way0.end
    const leg = { x: p.x, y: p.y + 6 }
    const hand = { x: way0.hand.x, y: way0.hand.y + 3 }
    const WIND = 270, SPEED = 1.7
    longbow(s, WIND - 60)
    k.recoil(s.c.who, 0, 2)
    sightline(s, hand, leg, { look: 'blood', run: 120, ms: WIND })
    sight(s, leg, { look: 'blood', from: 14, to: 6, ms: 150, hold: 130, delay: 60 })
    const ms = dist(hand, leg) / SPEED, T1 = WIND + ms
    s.after(WIND, () => (release(s, 2, 'rg-longbow'), k.sfx('launch', 0.4, 1.15)))
    k.shot(hand, leg, { art: 'rg-shaft', look: 'steel', ms, delay: WIND, streak: 60, trail: WAKE })
    // so low that the ground goes up after it
    for (let d = 12; d < dist(hand, leg); d += 14) dust(s, { x: lerp(hand, leg, d / dist(hand, leg)).x, y: lerp(hand, leg, d / dist(hand, leg)).y + 4 }, 1, WIND + d / SPEED)
    if (h === undefined) return void s.after(T1, () => (plant(s, { x: leg.x, y: leg.y + 2 }, lean(s.deg), { art: 'rg-shaft' }), dust(s, leg, 2)))
    const id = s.c.hits![h].id
    s.land(h, T1, { bare: true })
    s.after(T1, () => {
      k.stop(38)
      k.shake(1.6)
      k.sfx('stab', 0.42)
      k.sfx('bone', 0.4, 0.9)
      k.recoil(id, dx * 2, 4)
      const a = rad(s.deg)
      k.spray(leg.x, leg.y, { look: 'blood', n: 16, angle: [a - 0.5, a + 0.5], speed: [80, 200], gravity: 200, life: [220, 460], floor: 4 })
      k.cut(leg.x, leg.y, { dir: s.deg, len: 22, look: 'blood' })
      // through it, the head out on the far side
      k.show('rg-shaft', leg.x + dx * 3, leg.y + dy * 3, { look: 'steel', angle: s.deg + (dx ? dx * 14 : 10), ms: 1400, fade: 260, depth: standing(leg.y + 6) })
      k.decal(leg.x, leg.y + 4, { kind: 'pool', look: 'blood', r: 9, ms: 1700, delay: 120 })
    })
    // it tries the leg, and the leg will not have it
    ;[380, 760, 1140].forEach((t, i) =>
      s.after(T1 + t, () => {
        k.recoil(id, i % 2 ? -2 : 2, 3)
        k.spray(s.hitP(h).x, s.hitP(h).y + 5, { look: 'blood', n: 4, speed: [8, 34], gravity: 240, life: [220, 380], floor: 5 })
        dust(s, { x: s.hitP(h).x, y: s.hitP(h).y + 9 })
      }),
    )
  },

  /** One, straight up. The archer lowers the bow and waits. */
  skyfall: (s) => {
    const k = s.kit
    const me = s.me
    const WIND = 190
    const hand = { x: me.x, y: me.y - 14 }
    k.show('rg-longbow', hand.x, hand.y, { look: 'wood', angle: 270, ms: 60, fade: 10 })
    k.show('rg-longbow-drawn', hand.x, hand.y + 3, { look: 'wood', angle: 270, ms: WIND - 50, delay: 50, fade: 10 })
    k.show('rg-longbow', hand.x, hand.y, { look: 'wood', angle: 270, ms: 300, delay: WIND, fade: 120 })
    for (const side of [-1, 1]) k.gust(me.x + side * 11, me.y + 2, { dir: 270, len: 28, look: 'war', flip: side > 0, ms: 260 })
    k.sfx('charge', 0.28, 1.2)
    k.shot({ x: hand.x, y: hand.y - 8 }, { x: me.x, y: me.y - 260 }, { art: 'rg-greatshaft', look: 'war', ms: 170, delay: WIND, streak: 60, trail: WAKE })
    for (let i = 0; i < 4; i++) k.sonic(hand.x, hand.y - 12 - i * 26, { dir: 270, r: 8 + i * 4, look: 'war', delay: WIND + i * 20, ms: 280 })
    s.after(WIND, () => (k.recoil(s.c.who, 0, 5), dust(s, s.feet, 3), k.shake(1.4), k.sfx('launch', 0.45, 0.65), k.sfx('whoosh', 0.4, 0.8)))
  },
  /** Its shadow comes first, and grows; the sight closes; then it has already landed, and the ground is what moves. */
  'skyfall:volley': (s) => {
    const k = s.kit
    const cells = s.c.cells ?? (s.c.at ? [s.c.at] : [])
    const c0 = s.c.at ?? cells[Math.floor(cells.length / 2)]
    if (!c0) return
    const c = s.cell(c0)
    const LOOK = 430, FALL = 95, T1 = LOOK + 470, HIT = T1 + FALL
    k.show('rg-shadow', c.x, c.y + 5, { look: 'earth', scale: 0.3, grow: 9, ms: HIT - LOOK + 60, delay: LOOK - 60, fade: 1, alpha: 0.42, depth: FLAT, ease: 'Quad.easeIn' })
    sight(s, c, { look: 'war', from: 46, to: 22, ms: 380, hold: HIT - LOOK - 380, delay: LOOK })
    s.after(LOOK, () => k.sfx('shimmer', 0.26, 0.6))
    s.after(T1 - 130, () => k.sfx('whoosh', 0.5, 0.55))
    const top = { x: c.x - 10, y: c.y - 230 }
    k.shot(top, { x: c.x, y: c.y + 2 }, { art: 'rg-greatshaft', look: 'war', ms: FALL, delay: T1, streak: 120, trail: 3, scale: 1.5 })
    s.after(HIT, () => {
      k.stop(70)
      k.shake(4.4, 420)
      k.flash(0xfff0c8, 0.16, 110)
      k.sfx('crash', 0.5, 0.8)
      k.sfx('quake', 0.4)
      k.beam({ x: c.x - 9, y: c.y - 210 }, { x: c.x, y: c.y }, { look: 'war', w: 3, ms: 260 })
      k.decal(c.x, c.y + 5, { kind: 'crack', look: 'earth', r: 28, ms: 2100 })
      k.spark(c.x, c.y, { look: 'war', size: 27, n: 14 })
      k.ring(c.x, c.y + 5, { look: 'war', r: 34, ms: 300 })
      k.ring(c.x, c.y + 5, { look: 'earth', r: 44, ms: 420, delay: 70 })
      k.spray(c.x, c.y + 3, { look: 'earth', n: 26, angle: [-PI, 0], speed: [70, 210], gravity: 340, life: [340, 720], size: [1, 3], floor: 6 })
      for (const q of cells) dust(s, { x: s.cell(q).x, y: s.cell(q).y + 5 }, 2, (Math.abs(q.x - c0.x) + Math.abs(q.y - c0.y)) * 40)
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * PI * 2
        k.gust(c.x + Math.cos(a) * 26, c.y + 4 + Math.sin(a) * 20, { dir: deg(a), len: 28, look: 'war', flip: i % 2 > 0, ms: 320 })
      }
    })
    plant(s, { x: c.x, y: c.y + 6 }, 84, { art: 'rg-greatshaft', look: 'war', ms: 1500, delay: HIT })
    for (const h of s.hits()) {
      const v = s.c.hits![h], t = HIT + (Math.abs(v.x - c0.x) + Math.abs(v.y - c0.y)) * 34
      s.land(h, t, { bare: true })
      s.after(t, () => {
        const p = s.hitP(h)
        k.hop(v.id, 7, 240)
        k.tint(v.id, 0xffffff, 80)
        k.spark(p.x, p.y, { look: 'war', size: 15, n: 6 })
        for (let i = 0; i < 3; i++) k.show('star', p.x + Math.cos((i / 3) * PI * 2) * 7, p.y - 13 + Math.sin((i / 3) * PI * 2) * 3, { look: 'war', ms: 1100, dx: Math.cos((i / 3) * PI * 2 + 2) * 6, turn: 270, fade: 260, delay: 200, ease: 'Linear' })
      })
    }
  },

  // ------------------------------------------------------------------ learned later: the Skirmisher

  /** Hands to the ground and over: the foe is under the archer for one beat, and that is the beat the string is let go in. */
  vault: (s) => {
    const k = s.kit
    const path = s.c.path
    const h = s.hits()[0]
    if (!path || path.length < 2 || h === undefined) return void s.landRest(120)
    const MS = 380, ARC = 34, LOOSE = MS * 0.5
    const chest = leap(s, MS, ARC)
    const a = rootOf(path[0]), b = rootOf(path[path.length - 1])
    const foe = s.hitP(h)
    // the line the body turned along, left in the air as it goes
    for (const u of [0.18, 0.36, 0.54, 0.72, 0.88]) {
      const q = chest(u), q2 = chest(Math.min(1, u + 0.08))
      k.gust(q.x, q.y, { dir: way(q, q2), len: 28, look: 'wind', delay: MS * u, flip: b.x < a.x, ms: 340 })
      s.after(MS * u, () => u !== 0.54 && drift(s, q, 1, 'feather', 'wind', 4))
    }
    // drawn as the body goes up, held on the one below, let go over it
    for (let u = 0.2; u < 0.5; u += 0.075) k.show('bowdrawn', chest(u).x, chest(u).y + 7, { look: 'wood', angle: way(chest(u), foe), ms: MS * 0.075 + 8, fade: 1, delay: MS * u })
    const top = chest(0.5), hand = { x: top.x, y: top.y + 8 }
    k.show('bow', hand.x, hand.y - 2, { look: 'wood', angle: way(hand, foe), ms: 120, fade: 50, delay: LOOSE })
    const ms = Math.max(36, dist(hand, foe) / 0.9)
    k.shot(hand, foe, { art: 'arrow', look: 'wind', ms, delay: LOOSE, streak: 24, trail: WAKE })
    k.sonic(hand.x, hand.y + 3, { dir: way(hand, foe), r: 9, look: 'wind', delay: LOOSE })
    s.after(LOOSE, () => k.sfx('launch', 0.34, 1.2))
    s.land(h, LOOSE + ms, { size: 2 })
    s.after(LOOSE + ms, () => {
      k.recoil(s.c.hits![h].id, 0, 4)
      dust(s, { x: foe.x, y: foe.y + 9 }, 2)
      k.show('arrow', foe.x, foe.y - 6, { look: 'wood', angle: 84, ms: 700, fade: 200 })
      for (const side of [-1, 1]) k.gust(foe.x + side * 12, foe.y + 7, { dir: side > 0 ? 0 : 180, len: 20, look: 'wind', flip: side > 0, ms: 280 })
    })
    s.after(MS, () => (drift(s, { x: b.x, y: b.y - 12 }, 4, 'feather', 'wind', 9), k.sfx('step', 0.3)))
  },

  /** One turn on the heel with the string never still: a shaft for every quarter of the wind, and the wind itself thrown outward behind them. */
  'cyclone-shot': (s) => {
    const k = s.kit
    const me = s.me
    const N = 8, STEP = 34, T0 = 70
    k.hop(s.c.who, 7, N * STEP + 60)
    k.sfx('wind', 0.42, 1.3)
    dust(s, s.feet, 2)
    const ang = (i: number): number => s.deg + i * (360 / N)
    const struck = new Map<number, number>()
    for (const h of s.hits()) {
      const p = s.mid(s.c.hits![h])
      struck.set(((Math.round((way(s.from, p) - s.deg) / (360 / N)) % N) + N) % N, h)
    }
    for (let i = 0; i < N; i++) {
      const a = rad(ang(i)), t = T0 + i * STEP
      const u = { x: Math.cos(a), y: Math.sin(a) }
      const hand = { x: me.x + u.x * 9, y: me.y + u.y * 8 }
      k.show('bow', hand.x, hand.y, { look: 'wood', angle: deg(a), ms: STEP + 26, fade: 24, delay: t - 8, depth: u.y < -0.3 ? standing(me.y) - 2 : AIR })
      // the turn itself, swept round
      k.gust(me.x + u.x * 17, me.y + 4 + u.y * 13, { dir: deg(a) + 90, len: 28, look: 'wind', delay: t, ms: 300 })
      k.gust(me.x + u.x * 30, me.y + 5 + u.y * 24, { dir: deg(a) + 62, len: 36, look: 'wind', delay: t + 60, ms: 360 })
      const h = struck.get(i)
      const far = h === undefined ? 46 : 14
      const end = { x: me.x + u.x * far, y: me.y + u.y * far * 0.9 + (h === undefined ? 6 : 0) }
      const ms = Math.max(24, dist(hand, end) / 0.55)
      k.shot(hand, end, { art: 'arrow', look: 'wind', ms, delay: t, streak: 14, trail: WAKE })
      if (i % 2 === 0) s.after(t, () => k.sfx('launch', 0.22, 1 + i * 0.05))
      if (h === undefined) {
        plant(s, end, deg(a) + (Math.abs(u.x) > 0.3 ? Math.sign(u.x) * 24 : 0), { ms: 620, delay: t + ms })
        dust(s, { x: end.x, y: end.y + 1 }, 1, t + ms)
        continue
      }
      const p = s.mid(s.c.hits![h]), land = t + ms
      s.land(h, land, { bare: true })
      const m = moveOf(s, h)
      if (m) (thrown(s, m, land, 240, 9), skid(s, m, land, 240))
      s.after(land, () => {
        k.spark(p.x, p.y, { look: 'wind', size: 15, n: 7 })
        k.sonic(p.x + u.x * 5, p.y + u.y * 5, { dir: deg(a), r: 13, look: 'wind', ms: 260 })
        k.gust(p.x + u.x * 20, p.y + u.y * 20, { dir: deg(a), len: 36, look: 'wind', ms: 340 })
        k.shake(1.1)
        k.sfx('hit2', 0.3, 1.1)
      })
    }
    s.after(T0 + N * STEP, () => {
      drift(s, me, 7, 'feather', 'wind', 20)
      k.ring(s.feet.x, s.feet.y - 3, { look: 'wind', r: 34, ms: 320 })
      dust(s, s.feet, 2)
    })
  },

  /** Up on wings, out of the frame almost; then down with the bow pointed at one's own shadow, the string let go all the way to the ground. */
  swoop: (s) => {
    const k = s.kit
    const MS = 560, ARC = 58
    const chest = leap(s, MS, ARC)
    const b = rootOf(s.c.at ?? s.c), ground = { x: b.x, y: b.y - 4 }
    const cells = s.c.cells ?? []
    k.sfx('wings', 0.45, 0.9)
    // the wings: one great beat as the body tops the arc, carried with it
    for (const [u0, u1, sweep] of [[0.2, 0.36, -18], [0.36, 0.52, 10], [0.52, 0.68, 40]]) {
      const p = chest(u0), q = chest(u1)
      for (const side of [-1, 1]) featherWing(s, side, { at: p, drift: { x: q.x - p.x, y: q.y - p.y }, ms: MS * (u1 - u0) + 60, sweep, delay: MS * u0, reach: 13, n: 6 })
    }
    k.show('rg-shadow', ground.x, ground.y, { look: 'earth', scale: 0.4, grow: 4, ms: MS * 0.7, delay: MS * 0.3, fade: 1, alpha: 0.3, depth: FLAT, ease: 'Quad.easeIn' })
    // the string let go all the way down
    const spots = [...cells].sort(() => Math.random() - 0.5).slice(0, 7)
    spots.forEach((c, i) => {
      const u = 0.5 + (i / 7) * 0.4, t = MS * u, from = chest(u), p = { x: s.cell(c).x + rnd(-3, 3), y: s.cell(c).y + 3 }
      const ms = Math.max(40, dist(from, p) / 0.75)
      k.shot({ x: from.x, y: from.y + 7 }, p, { art: 'arrow', look: 'wind', ms, delay: t, streak: 22, trail: WAKE })
      plant(s, p, way(from, p), { ms: 900, delay: t + ms })
      dust(s, { x: p.x, y: p.y + 2 }, 1, t + ms)
      if (i % 2 === 0) s.after(t, () => k.sfx('launch', 0.24, 1.1 + i * 0.04))
    })
    s.landRest(MS, 0, { bare: true })
    s.after(MS, () => {
      k.stop(45)
      k.shake(2.6, 260)
      k.sfx('thud', 0.45, 0.8)
      k.sfx('wind', 0.45, 0.9)
      dust(s, ground, 3)
      k.ring(ground.x, ground.y, { look: 'wind', r: 32, ms: 300 })
      k.spray(ground.x, ground.y, { look: 'wind', n: 16, flat: true, speed: [70, 180], life: [240, 460], drag: 2.6 })
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * PI * 2 + 0.39
        k.gust(ground.x + Math.cos(a) * 25, ground.y + Math.sin(a) * 18, { dir: deg(a), len: 36, look: 'wind', flip: i % 2 > 0, ms: 360 })
      }
      drift(s, { x: ground.x, y: ground.y - 12 }, 9, 'plume', 'wind', 22)
      for (const h of s.hits()) {
        const p = s.hitP(h)
        k.spark(p.x, p.y, { look: 'wind', size: 16, n: 7 })
        k.recoil(s.c.hits![h].id, 0, 4)
        k.show('arrow', p.x + 2, p.y - 6, { look: 'wood', angle: 78, ms: 700, fade: 200 })
        k.decal(p.x, p.y + 8, { kind: 'pool', look: 'earth', r: 9, ms: 1500 })
      }
    })
  },

  // ------------------------------------------------------------------ the ordinary blow, and the beasts'

  /**
   * One shaft, three a second: the string's snap, the streak, the shaft left where it went. The paths by what comes off
   * it — a Hunter's hawk feather and a leaf knocked loose; a Sharpshooter's hair of a line and the glint of its point;
   * a Skirmisher's curl of wind off the string and the light foot.
   */
  'attack:ranger': (s) => {
    const k = s.kit
    const [dx, dy] = s.dv
    s.swing()
    const l = s.c.lines?.[0]
    const h = s.hits()[0]
    if (!l) {
      // nothing on the string: a knife, quick and plain
      const p = { x: s.from.x + dx * 11, y: s.from.y + dy * 10 }
      k.slash(p.x - dx * 4, p.y - dy * 4, { look: 'steel', dir: s.deg, r: 11, span: 120, ms: 140 })
      k.sfx('slash', 0.18, 1.35)
      if (h !== undefined) (s.land(h, 45, { bare: true }), s.after(45, () => (k.spark(s.hitP(h).x, s.hitP(h).y, { look: 'steel', size: 9, n: 3 }), k.sfx('hit', 0.2), k.shake(0.3))))
      return
    }
    const kind = s.c.element ? 'element' : s.look === 'beast' || s.look === 'thorn' ? 'hunter' : s.look === 'steel' || s.look === 'war' ? 'sharp' : 'skirmish'
    const third = s.look === 'thorn' || s.look === 'war'
    const T0 = 60, SPEED = kind === 'sharp' ? 1.4 : 0.8
    const from = s.mid(l)
    const hand = { x: from.x + dx * 8, y: from.y + dy * 7 }
    const end = h !== undefined ? s.hitP(h) : { x: from.x + dx * l.len * T, y: from.y + dy * l.len * T }
    const len = dist(hand, end), ms = Math.max(20, len / SPEED), T1 = T0 + ms
    const art = kind === 'hunter' ? 'rg-hunt-arrow' : 'arrow'
    const look = kind === 'element' ? s.look : kind === 'hunter' ? (third ? 'thorn' : 'beast') : kind === 'sharp' ? (third ? 'war' : 'steel') : 'wood'
    s.after(T0, () => k.sfx('launch', 0.2, rnd(0.95, 1.15) * (kind === 'sharp' ? 1.2 : 1)))
    k.sonic(hand.x, hand.y, { dir: s.deg, r: 5, look: kind === 'skirmish' ? 'wind' : 'wood', delay: T0, ms: 150 })
    k.shot(hand, end, { art, look, ms, delay: T0, streak: kind === 'sharp' ? 40 : 20 })
    if (kind === 'sharp') {
      s.after(T0 + ms * 0.6, () => hair(s, hand, end, third ? 'war' : 'steel', 170))
      k.show('glint', hand.x + dx * 5, hand.y + dy * 5, { look: third ? 'war' : 'steel', scale: 0.5, turn: 45, ms: 90, fade: 50, delay: T0 - 30 })
      if (third && h !== undefined) sight(s, end, { look: 'war', from: 9, to: 6, ms: 60, hold: 90, delay: 20 })
    } else if (kind === 'skirmish') {
      k.gust(hand.x + dy * 6, hand.y + dx * 6, { dir: s.deg, len: 20, look: 'wind', delay: T0, flip: Math.random() < 0.5, ms: 230 })
      k.hop(s.c.who, 3, 130)
      k.recoil(s.c.who, -dx * 2, -dy * 2)
    }
    const shed = kind === 'hunter' ? [third ? 'leaf' : 'feather', third ? 'thorn' : 'beast'] : ['feather', kind === 'skirmish' ? 'wind' : 'wood']
    if (kind !== 'sharp' && len > 20) {
      const q = lerp(hand, end, rnd(0.3, 0.6))
      k.show(shed[0], q.x, q.y, { look: shed[1], angle: rnd(0, 360), turn: rnd(-120, 120), dx: rnd(-7, 7), dy: rnd(6, 12), ms: 360, fade: 160, delay: T0 + ms * 0.5, ease: 'Sine.easeOut' })
    }
    if (h === undefined) {
      const p = { x: end.x, y: end.y + 6 }
      k.show(art, p.x - dx * 4, p.y - dy * 4 - 1, { look, angle: lean(s.deg), ms: 380, fade: 140, delay: T1, depth: standing(p.y + 4) })
      return dust(s, { x: p.x, y: p.y + 2 }, 1, T1)
    }
    s.land(h, T1, { bare: true })
    s.after(T1, () => {
      const p = s.hitP(h)
      k.show(art, p.x - dx * 5, p.y - dy * 5, { look, angle: s.deg + rnd(-9, 9), ms: 250, fade: 100, depth: dy > 0 ? standing(p.y) - 3 : AIR })
      if (kind === 'element') k.spark(p.x, p.y, { look: s.look, size: 11, n: 4 })
      else k.spray(p.x, p.y, { look: 'wood', n: 3, angle: [rad(s.deg + 120), rad(s.deg + 240)], speed: [40, 100], life: [120, 240], ramp: [1, 2, 4, 5], drag: 3 })
      if (kind === 'hunter') k.show('leaf', p.x + rnd(-4, 4), p.y - 5, { look: 'wood', angle: rnd(0, 360), turn: 140, dx: rnd(-10, 10), dy: 12, ms: 380, fade: 160 })
      k.shake(0.4)
      k.sfx('hit', 0.22, rnd(1.05, 1.25))
    })
  },
  'attack:hound': bite(false),
  'attack:wolf': bite(true),
}

// ====================================================================== what is in the hand

const BOWS = new Set(['bow', 'bowdrawn', 'rg-longbow', 'rg-longbow-drawn'])
const SHAFTS = new Set(['arrow', 'bolt', 'broadhead', 'spear', 'rg-shaft', 'rg-greatshaft', 'rg-hunt-arrow'])
/**
 * The shows above are written for a bow of their own drawing. Where the archer is seen with a weapon in the hand already
 * (weapon-layer.ts) no second bow is drawn beside it; and a hand cannon (its shots `pellet`s) throws pellets, leaves no
 * shaft standing, and keeps its own kick and its own report.
 */
const armed = (show: Show): Show => (s) => {
  const cannon = s.c.missile === 'pellet'
  type Kit = Stage['kit']
  const over = {
    show: (...a: Parameters<Kit['show']>) => (BOWS.has(a[0]) ? cannon || s.weapon : cannon && SHAFTS.has(a[0])) ? undefined : s.kit.show(...a),
    shot: (a: P, b: P, o: ShotOpts = {}) => s.kit.shot(a, b, cannon && SHAFTS.has(o.art ?? '') ? { ...o, art: 'pellet' } : o),
    recoil: (...a: Parameters<Kit['recoil']>) => { if (!cannon || a[0] !== s.c.who) s.kit.recoil(...a) },
    sfx: (name: string, volume = 0.5, rate = 1) => {
      if (name !== 'launch') return void s.kit.sfx(name, volume, rate)
      if (!cannon) s.kit.sfx('bow-string', Math.min(0.62, volume * 1.5), 1 + (rate - 1) * 0.3)
    },
  }
  const kit = new Proxy(s.kit, {
    get(t, name) {
      const v: unknown = Reflect.get(over, name) ?? Reflect.get(t, name, t)
      return typeof v === 'function' ? v.bind(t) : v
    },
  })
  show(Object.create(s, { kit: { value: kit } }) as Stage)
}

export const RANGER: Record<string, Show> = Object.fromEntries(Object.entries(SHOWS).map(([id, show]) => [id, armed(show)]))
