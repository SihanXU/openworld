// The casts' shows (docs/skill-shows.md §4): a cast of an active skill arrives as one record of what happened (the
// engine's CastFx — whom its blows struck and in what order, the cells, the shafts, the way gone, what was made), and a
// show stages it: what is seen, in what order, and WHEN each blow lands — the struck one's flinch, the number over it and
// its fall wait for that moment. A game writes a show per skill out of the acts below (ClientGame.skillShows); a skill
// with none is staged by its kind's own here, so a game of data alone is shown whole.

import type { CastFx, Dir } from '@openworld/engine'
import { T } from '../../assets/ground.ts'
import { AIR, GROUND, standing, type FxKit, type P, type ShotOpts } from './kit.ts'
import { lookOf } from './pixels.ts'

const VEC: Record<Dir, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }
const DEG: Record<Dir, number> = { right: 0, down: 90, left: 180, up: 270 }

type Cell = { x: number; y: number }

/** How a blow is seen landing: its colours, how heavy (1 a touch, 2 a blow, 3 a great one), its sound. */
export interface Pow {
  look?: string
  size?: 1 | 2 | 3
  sound?: string | false
  /** Nothing drawn: the show draws its own. */
  bare?: boolean
}

/**
 * A hand (docs/skill-shows.md §6): the forms one kind of caster's shows are made of and no other's. Every show staged in
 * a hand begins and lands its blows that hand's way: what `gather` draws, and the mark a blow is seen to land with.
 */
export interface Hand {
  /** In place of the light a cast gathers as it begins (the act `gather`). */
  tell?(s: Stage, o: Gather): void
  /** In place of the star a blow lands with (`Stage.pow`). */
  mark?(s: Stage, at: P, o: Pow): void
  /** In place of the crescent of a cut (the act `cut`): the hand's own stroke. */
  slash?(s: Stage, x: number, y: number, o: { look: string; r: number; span: number; dir: number; flip: boolean; depth: number; delay?: number }): void
  /** In place of the plain flight of a thing loosed (the act `loose`). */
  shot?(s: Stage, from: P, to: P, o: ShotOpts): void
  /** In place of the motes a cast's mending rises in (what it drinks back, what it gives its own): `feet` and `at`, the mended one's. */
  mend?(s: Stage, feet: P, at: P, who: string | undefined): void
}

/** A show staged in a hand. */
export const inHand = (hand: Hand, shows: Record<string, Show>): Record<string, Show> =>
  Object.fromEntries(Object.entries(shows).map(([id, show]) => [id, (s: Stage) => ((s.hand = hand), show(s))]))

/** A cast being staged: where things are, and when its blows land. */
export class Stage {
  /** When each blow lands (its place in the cast's `hits` → milliseconds from now). */
  readonly lands = new Map<number, number>()
  /** The hand the show is staged in (inHand). */
  hand?: Hand
  readonly dv: [number, number]
  readonly deg: number
  readonly look: string

  constructor(readonly kit: FxKit, readonly c: CastFx, readonly weapon?: string) {
    const lane = c.lines?.[0]
    this.dv = lane?.offset && lane.len ? [lane.offset[0] / lane.len, lane.offset[1] / lane.len] : VEC[c.dir] ?? [0, 1]
    this.deg = lane?.offset ? (Math.atan2(this.dv[1], this.dv[0]) * 180 / Math.PI + 360) % 360 : DEG[c.dir] ?? 90
    this.look = c.look
  }

  /** Retain the weapon and the bearing through a delayed release. */
  swing(): void {
    const offset = this.c.lines?.[0]?.offset
    if (offset) this.kit.swing(this.c.who, this.c.dir, this.weapon, offset)
    else this.kit.swing(this.c.who, this.c.dir, this.weapon)
  }

  /** The middle of a cell's ground. */
  cell(c: Cell): P {
    return { x: c.x * T + T / 2, y: c.y * T + T / 2 }
  }
  /** The middle of a body standing on a cell. */
  mid(c: Cell): P {
    return { x: c.x * T + T / 2, y: c.y * T + T / 2 - 3 }
  }
  /** Where the caster stood as it cast: its body's middle, its feet. */
  get from(): P {
    return this.mid(this.c)
  }
  get ground(): P {
    return { x: this.c.x * T + T / 2, y: this.c.y * T + T - 3 }
  }
  /** The caster as drawn now (a cast may have moved it): its body's middle, its feet. */
  get me(): P {
    return this.kit.chest(this.c.who, this.c.x, this.c.y)
  }
  get feet(): P {
    return this.kit.feet(this.c.who, this.c.x, this.c.y)
  }
  /** The middle of the one a blow struck, as drawn now. */
  hitP(k: number): P {
    const h = this.c.hits?.[k]
    return h ? this.kit.chest(h.id, h.x, h.y) : this.me
  }
  /** The blows of one of the cast's cuts or shafts (all of them, when none is asked). */
  hits(n?: number): number[] {
    return (this.c.hits ?? []).flatMap((h, k) => (n === undefined || (h.n ?? 0) === n ? [k] : []))
  }
  /** How many cuts or shafts the cast was of. */
  get cuts(): number {
    return Math.max(1, ...(this.c.hits ?? []).map((h) => (h.n ?? 0) + 1), ...(this.c.lines ?? []).map((l) => (l.n ?? 0) + 1))
  }

  after(ms: number, fn: () => void): void {
    this.kit.after(ms, fn)
  }

  /** A blow seen landing at a point: a star, what it throws off, the ground's answer — by how heavy it is. */
  pow(at: P, o: Pow = {}): void {
    if (o.bare) return
    if (this.hand?.mark) return this.hand.mark(this, at, o)
    const k = this.kit
    const look = o.look ?? this.look
    const size = o.size ?? 1
    k.spark(at.x, at.y, { look, size: size === 1 ? 13 : size === 2 ? 17 : 23, n: size === 1 ? 5 : size === 2 ? 9 : 14 })
    // a light under the spark, kept faint: over bright ground a strong one is a white disc hiding what was struck
    if (size >= 2) k.glow(at.x, at.y, { look, r: size === 2 ? 11 : 20, ms: 150, alpha: size === 2 ? 0.28 : 0.42 })
    if (size >= 2) k.ring(at.x, at.y + 4, { look, r: size === 2 ? 9 : 16, ms: 220 })
    if (size === 3) k.puff(at.x, at.y + 4, { look: 'earth', n: 3, spread: 8, r: 5 })
    k.shake(size === 1 ? 0.6 : size === 2 ? 1.6 : 3.2)
    if (size >= 2) k.stop(size === 2 ? 28 : 60)
    if (o.sound !== false) k.sfx(o.sound ?? 'hit', size === 1 ? 0.28 : 0.4, size === 3 ? 0.8 : 1)
  }

  /** A blow lands so long from now: the struck one answers then (its flinch, its number, its fall), and the blow is seen. */
  land(k: number, ms: number, pow: Pow | false = {}): void {
    if (!this.c.hits?.[k]) return
    this.lands.set(k, Math.max(0, Math.round(ms)))
    if (pow !== false && !pow.bare) this.after(ms, () => this.pow(this.hitP(k), pow))
  }
  /** Every blow not yet given its moment, a step apart. */
  landRest(ms: number, step = 0, pow: Pow | false = {}): void {
    let i = 0
    for (const k of this.hits()) if (!this.lands.has(k)) this.land(k, ms + step * i++, pow)
  }
  /** The blows of one cut or shaft. */
  landCut(n: number, ms: number, step = 0, pow: Pow | false = {}): void {
    this.hits(n).forEach((k, i) => this.land(k, ms + step * i, pow))
  }
}

export type Show = (s: Stage) => void

/** Shows one after another on the same cast (each adds its part). */
export const all = (...shows: (Show | undefined | false)[]): Show => (s) => shows.forEach((f) => f && f(s))

const dist = (a: P, b: P) => Math.hypot(a.x - b.x, a.y - b.y)
const rnd = (a: number, b: number) => a + Math.random() * (b - a)

// ====================================================================== the acts

/** The caster gathers itself as it casts: a ring or a circle under it, motes drawn up, its body lit a moment. */
export interface Gather {
  look?: string
  /** A circle's pattern under the caster (pixels.ts SIGILS), its radius in pixels and how long it stays. */
  sigil?: string
  r?: number
  ms?: number
  /** A plain ring thrown out at the feet (no circle). */
  ring?: boolean
  motes?: number
  tint?: boolean
  sound?: string | false
  volume?: number
  /** Where: the caster's feet now (default), or where it cast from. */
  at?: 'me' | 'from'
}
export const gather = (o: Gather = {}): Show => (s) => {
  if (s.hand?.tell) return s.hand.tell(s, o)
  const k = s.kit
  const look = o.look ?? s.look
  const p = o.at === 'from' ? s.ground : s.feet
  if (o.sigil) k.sigil(p.x, p.y, { pattern: o.sigil, r: o.r ?? 14, look, ms: o.ms ?? 520 })
  else if (o.ring !== false) k.ring(p.x, p.y, { look, r: o.r ?? 11, ms: 240 })
  if (o.motes !== 0) k.spray(p.x, p.y - 2, { look, n: o.motes ?? 6, angle: [-Math.PI * 0.85, -Math.PI * 0.15], speed: [18, 46], gravity: -30, life: [260, 520], spread: 6, flat: true })
  if (o.tint !== false) k.tint(s.c.who, lookOf(look).light, 70)
  if (o.sound !== false) k.sfx(o.sound ?? lookOf(look).sound, o.volume ?? 0.3)
}

/** Things loosed along the cast's shafts: each flies its line, and the blows on it land as it reaches them. */
export interface Loose {
  /** What flies (pixels.ts art), in what colours. */
  art?: string
  look?: string
  /** Pixels a millisecond (0.42: an arrow). */
  speed?: number
  /** Before the first is loosed, and between one and the next. */
  wind?: number
  stagger?: number
  trail?: boolean | number
  glow?: number
  scale?: number
  spin?: number
  /** Lobbed: how high. */
  arc?: number
  /** A streak of light left along its whole way, so wide. */
  streak?: number
  /** The blows it lands: seen how; `false`, landed by another act of the show (a blast at its end). */
  pow?: Pow | false
  /** The caster drawn loosing it: its weapon swung, driven back so far. */
  swing?: boolean
  recoil?: number
  /** A flash where it leaves. */
  muzzle?: boolean
  sound?: string | false
  /** They all leave the caster's hand (a fan), not each its own row. */
  fan?: boolean
  /** What happens where each ends (ms: when). */
  onEnd?: (s: Stage, end: P, ms: number, n: number) => void
}
export const loose = (o: Loose = {}): Show => (s) => {
  const k = s.kit
  const look = o.look ?? s.look
  const pellet = s.c.missile === 'pellet'
  const speed = o.speed ?? 0.42
  const lines = s.c.lines ?? []
  const [dx, dy] = s.dv
  lines.forEach((l, i) => {
    const n = l.n ?? i
    const t0 = (o.wind ?? 0) + i * (o.stagger ?? 0)
    const [lx, ly] = l.offset && l.len ? [l.offset[0] / l.len, l.offset[1] / l.len] : VEC[l.dir] ?? s.dv
    const row = s.mid(l)
    const hand = s.mid(s.c.path?.length ? s.c.path[s.c.path.length - 1] : s.c)
    // from the hand, a little out (a fan); else each on its own row, side by side
    const start = o.fan || lines.length === 1 ? { x: hand.x + dx * 7, y: hand.y + dy * 7 } : { x: row.x + lx * 7, y: row.y + ly * 7 }
    const end = { x: row.x + lx * l.len * T, y: row.y + ly * l.len * T }
    const ms = dist(start, end) / speed
    s.after(t0, () => {
      if (o.sound !== false && !pellet) {
        const bow = s.c.missile === 'arrow' && (!o.sound || o.sound === 'launch')
        k.sfx(bow ? 'bow-string' : o.sound ?? 'launch', bow ? 0.47 : 0.3, rnd(0.97, 1.04))
      }
      if (o.swing !== false && i === 0) s.swing()
      if (o.recoil && !pellet) k.recoil(s.c.who, -dx * o.recoil, -dy * o.recoil)
      if (o.muzzle && !pellet) (k.spark(start.x, start.y, { look, size: 11, n: 3 }), k.glow(start.x, start.y, { look, r: 10, ms: 120 }))
    })
    if (!l.len) return
    const flown: ShotOpts = { art: pellet && o.art !== 'feather' ? 'pellet' : o.art ?? 'arrow', look, ms, delay: t0, trail: o.trail, glow: o.glow, scale: o.scale, spin: o.spin, arc: o.arc }
    if (s.hand?.shot) s.hand.shot(s, start, end, flown)
    else k.shot(start, end, flown)
    if (o.streak) k.beam(start, end, { look, w: o.streak, ms: 200, delay: t0 + ms * 0.5 })
    if (o.pow !== false)
      for (const h of lines.length === 1 ? s.hits() : s.hits(n)) s.land(h, t0 + Math.min(ms, dist(start, s.hitP(h)) / speed), o.pow ?? {})
    o.onEnd?.(s, end, t0 + ms, n)
  })
}

/** Cuts swept across the cells before the caster (or round it): a crescent a cut, the blows of that cut landing with it. */
export interface Cut {
  look?: string
  /** The crescent's reach and sweep (degrees); round the caster when `round`. */
  r?: number
  span?: number
  round?: boolean
  wind?: number
  stagger?: number
  /** How far the caster leans into each. */
  lunge?: number
  pow?: Pow | false
  swing?: boolean
  /** Each cut turned from the one before (a cross: 90). */
  turn?: number
  /** How many, when the cast struck nothing to count them by. */
  count?: number
  sound?: string | false
  /** Where the crescent is drawn from the caster, in pixels along the facing. */
  out?: number
  /** A second crescent laid over each, larger and later (a heavy edge). */
  echo?: boolean
}
export const cut = (o: Cut = {}): Show => (s) => {
  const k = s.kit
  const look = o.look ?? s.look
  const [dx, dy] = s.dv
  const n = o.count ?? Math.max(s.c.count ?? 1, s.cuts)
  for (let i = 0; i < n; i++) {
    const t = (o.wind ?? 0) + i * (o.stagger ?? 110)
    s.after(t, () => {
      const me = s.me
      const at = o.round ? me : { x: me.x + dx * (o.out ?? 9), y: me.y + dy * (o.out ?? 9) }
      const dir = s.deg + (o.turn ?? 0) * i
      const arc = { look, r: o.r ?? 15, span: o.round ? 330 : o.span ?? 150, dir, flip: i % 2 === 1, depth: dy < 0 && !o.round ? standing(me.y) - 2 : AIR }
      if (s.hand?.slash) s.hand.slash(s, at.x, at.y, arc)
      else k.slash(at.x, at.y, arc)
      if (o.echo) {
        const second = { ...arc, r: arc.r + 5, flip: !arc.flip, delay: 50, depth: AIR }
        if (s.hand?.slash) s.hand.slash(s, at.x, at.y, second)
        else k.slash(at.x, at.y, second)
      }
      if (o.swing !== false) k.swing(s.c.who, s.c.dir)
      if (o.lunge !== 0) k.lunge(s.c.who, dx * (o.lunge ?? 3), dy * (o.lunge ?? 3))
      if (o.sound !== false) k.sfx(o.sound ?? 'slash', 0.32, rnd(0.92, 1.12))
    })
    s.landCut(i, t + 45, 0, o.pow ?? {})
  }
  s.landRest((o.wind ?? 0) + 45, 0, o.pow ?? {})
}

/** A wave thrown out from a point: rings on the ground, the blows landing as it reaches them. */
export interface Wave {
  look?: string
  /** How far, in cells (the cast's range or radius when none). */
  r?: number
  rings?: number
  /** Pixels a millisecond. */
  speed?: number
  /** From where: the caster (default), where it is aimed, where it was cast. */
  at?: 'me' | 'aim' | 'from'
  wind?: number
  pow?: Pow | false
  shake?: number
  motes?: number
  sound?: string | false
  /** A light at its heart. */
  glow?: boolean
  /** What stands on each cell it covers as it passes (ms: when). */
  onCell?: (s: Stage, p: P, ms: number, c: Cell) => void
}
export const wave = (o: Wave = {}): Show => (s) => {
  const k = s.kit
  const look = o.look ?? s.look
  const cells = o.r ?? s.c.range ?? s.c.radius ?? 2
  const r = cells * T + T / 2
  const speed = o.speed ?? 0.3
  const t0 = o.wind ?? 0
  const centre = (): P => (o.at === 'aim' && s.c.at ? s.cell(s.c.at) : o.at === 'from' ? s.cell(s.c) : { x: s.feet.x, y: s.feet.y - 4 })
  const p0 = centre()
  s.after(t0, () => {
    const p = centre()
    for (let i = 0; i < (o.rings ?? 2); i++) k.ring(p.x, p.y, { look, r: Math.round(r * (1 - i * 0.28)), ms: r / speed + 120, delay: i * 70 })
    if (o.glow !== false) k.glow(p.x, p.y - 4, { look, r: Math.min(40, r * 0.7), ms: 240, alpha: 0.75 })
    k.spray(p.x, p.y, { look, n: o.motes ?? 8 + cells * 4, speed: [r * 1.4, r * 3], life: [240, 460], drag: 2.6, flat: true })
    if (o.shake !== 0) k.shake(o.shake ?? 1 + cells * 0.5)
    if (o.sound !== false) k.sfx(o.sound ?? lookOf(look).sound, 0.38)
  })
  for (const h of s.hits()) if (!s.lands.has(h)) s.land(h, t0 + dist(p0, s.hitP(h)) / speed, o.pow ?? {})
  if (o.onCell) for (const c of s.c.cells ?? []) o.onCell(s, s.cell(c), t0 + dist(p0, s.cell(c)) / speed, c)
}

/** A burst at a point (a blast's heart, a landing, a thing gone off): a flash, a ring, what is thrown up, a mark left. */
export interface Blast {
  look?: string
  /** Its half-width in cells. */
  r?: number
  /** When (from now). */
  at?: number
  /** Where: where the cast is aimed (default), the caster, where it was cast, or each blow's own spot. */
  where?: 'aim' | 'me' | 'from' | 'hits'
  flames?: number
  smoke?: boolean
  decal?: 'scorch' | 'crack' | 'pool' | 'frost' | false
  shake?: number
  stop?: number
  flash?: number
  pow?: Pow | false
  sound?: string | false
  spikes?: boolean
  pillar?: boolean
}
export const blast = (o: Blast = {}): Show => (s) => {
  const k = s.kit
  const look = o.look ?? s.look
  const cells = o.r ?? s.c.radius ?? 1
  const r = cells * T + T / 2
  const t = o.at ?? 0
  const go = (p: P) => {
    k.glow(p.x, p.y - 3, { look, r: r * 1.2, ms: 220, alpha: 0.95, grow: 1.8 })
    k.ring(p.x, p.y, { look, r: Math.round(r), ms: 300 })
    k.ring(p.x, p.y, { look, r: Math.round(r * 0.6), ms: 240, delay: 60 })
    k.spark(p.x, p.y - 3, { look, size: cells >= 2 ? 23 : 17, n: 0 })
    k.spray(p.x, p.y - 2, { look, n: 10 + cells * 8, speed: [r * 1.5, r * 4], angle: [-Math.PI, 0], gravity: 260, life: [300, 620], size: [1, 3], drag: 1.2, floor: 6 })
    if (o.flames) k.flame(p.x, p.y + 2, { look, n: o.flames, spread: r * 0.7, ms: 520, h: cells >= 2 ? 16 : 12 })
    if (o.smoke !== false) k.puff(p.x, p.y - 2, { look, n: 3 + cells * 2, spread: r * 0.6, r: 6, tones: [3, 4, 5], rise: 10, ms: 520, delay: 90 })
    if (o.spikes) for (let i = 0; i < 4 + cells * 3; i++) k.spike(p.x + rnd(-r, r) * 0.8, p.y + rnd(-r, r) * 0.45 + 4, { look, h: Math.round(rnd(14, 24)), delay: i * 22, flipX: Math.random() < 0.5 })
    if (o.pillar) k.pillar(p.x, p.y + 4, { look, w: 8 + cells * 6, h: 140 })
    if (o.decal !== false) k.decal(p.x, p.y + 2, { look, kind: o.decal ?? 'scorch', r: Math.round(r * 0.9) })
    k.shake(o.shake ?? 1.6 + cells * 0.9)
    if (o.stop !== 0) k.stop(o.stop ?? 30 + cells * 14)
    if (o.flash) k.flash(lookOf(look).light, o.flash, 200)
    if (o.sound !== false) k.sfx(o.sound ?? 'explosion', 0.42)
  }
  if (o.where === 'hits') {
    s.hits().forEach((h, i) => {
      s.land(h, t + i * 60, { bare: true })
      s.after(t + i * 60, () => go(s.hitP(h)))
    })
    return
  }
  const p = o.where === 'me' ? { x: s.feet.x, y: s.feet.y - 4 } : o.where === 'from' ? s.cell(s.c) : s.c.at ? s.cell(s.c.at) : s.cell(s.c)
  s.after(t, () => go(p))
  if (o.pow !== false) s.landRest(t, 0, o.pow ?? { size: 1 })
}

/** Things come down on the cast's cells (a volley of a rain): each on its spot at its own moment, a blow landing with the one over it. */
export interface Fall {
  art?: string
  look?: string
  /** How many come down (the cells', when none), over how long, from how high, how slanted (pixels sideways). */
  n?: number
  over?: number
  height?: number
  slant?: number
  /** One's fall, in milliseconds. */
  ms?: number
  wind?: number
  pow?: Pow | false
  trail?: boolean
  scale?: number
  sound?: string | false
  /** What it does to the ground it lands on. */
  onGround?: (s: Stage, p: P, ms: number) => void
  /** A bolt out of the sky in place of a thing falling. */
  bolt?: boolean
  pillar?: boolean
}
export const fall = (o: Fall = {}): Show => (s) => {
  const k = s.kit
  const look = o.look ?? s.look
  const cells = s.c.cells ?? (s.c.at ? [s.c.at] : [s.c])
  const over = o.over ?? 320
  const t0 = o.wind ?? 0
  const struck = new Map((s.c.hits ?? []).map((h, i) => [`${h.x},${h.y}`, i]))
  // one on every cell a blow lands on, the rest scattered over the others
  const spots: { p: P; t: number; hit?: number }[] = []
  for (const [key, i] of struck) {
    const [x, y] = key.split(',').map(Number)
    spots.push({ p: s.mid({ x, y }), t: t0 + rnd(0, over * 0.6), hit: i })
  }
  const free = cells.filter((c) => !struck.has(`${c.x},${c.y}`))
  const want = Math.max(0, (o.n ?? Math.min(cells.length, 10)) - spots.length)
  for (let i = 0; i < want && free.length; i++) {
    const c = free.splice(Math.floor(Math.random() * free.length), 1)[0]
    const p = s.cell(c)
    spots.push({ p: { x: p.x + rnd(-4, 4), y: p.y + rnd(-3, 3) }, t: t0 + rnd(0, over) })
  }
  const ms = o.ms ?? 150
  let said = false
  for (const sp of spots) {
    const top = { x: sp.p.x - (o.slant ?? 10), y: sp.p.y - (o.height ?? 110) }
    if (o.bolt) s.after(sp.t + ms, () => k.bolt(top, sp.p, { look, forks: 2, w: 2 }))
    else if (o.pillar) k.pillar(sp.p.x, sp.p.y + 5, { look, w: 7, h: 130, delay: sp.t + ms, ms: 260 })
    else k.shot(top, sp.p, { art: s.c.missile === 'pellet' && o.art === 'arrow' ? 'pellet' : o.art ?? 'arrow', look, ms, delay: sp.t, trail: o.trail, scale: o.scale })
    s.after(sp.t + ms, () => {
      if (sp.hit === undefined) (k.spark(sp.p.x, sp.p.y + 3, { look, size: 11, n: 3 }), k.shake(0.4))
      if (o.sound !== false && !said) (said = true), k.sfx(o.sound ?? 'hit', 0.25, rnd(0.9, 1.2)), s.after(90, () => (said = false))
      o.onGround?.(s, sp.p, 0)
    })
    if (sp.hit !== undefined) s.land(sp.hit, sp.t + ms, o.pow ?? {})
  }
  s.landRest(t0 + over * 0.5 + ms, 30, o.pow ?? {})
}

/** The caster's way through a cast (a dash, a leap, a blink, a strike from foe to foe): how it is seen going, the blows on the way. */
export interface Dash {
  look?: string
  /** How it goes: flown along the ground (default), leapt in an arc, or gone and come again (a blink). */
  how?: 'fly' | 'leap' | 'blink'
  /** A leg's time, in milliseconds. */
  ms?: number
  arc?: number
  /** A cut drawn along each leg (a streak), so wide. */
  streak?: number
  /** A crescent at each one struck. */
  slashes?: boolean
  pow?: Pow | false
  sound?: string | false
  /** What happens as it lands at the end (ms: when). */
  onLand?: (s: Stage, ms: number) => void
  /** Blows landed by another act of the show. */
  hits?: false
}
export const dash = (o: Dash = {}): Show => (s) => {
  const k = s.kit
  const look = o.look ?? s.look
  const path = s.c.path ?? [s.c]
  const legs = Math.max(1, path.length - 1)
  const ms = o.ms ?? (o.how === 'leap' ? 240 : 90)
  const feet = (c: Cell): P => ({ x: c.x * T + T / 2, y: (c.y + 1) * T })
  if (path.length < 2) {
    o.onLand?.(s, 0)
    if (o.hits !== false) s.landRest(0, 60, o.pow ?? {})
    return
  }
  if (o.sound !== false) k.sfx(o.sound ?? 'whoosh', 0.34)
  const v = k.host.viewOf(s.c.who)
  // the body is already where the cast left it: it is hidden there and seen going the way, leg by leg
  if (v && o.how !== 'blink') k.hide(s.c.who, ms * (legs - 1))
  for (let i = 0; i < legs; i++) {
    const a = path[i], b = path[i + 1]
    const t = i * ms
    const pa = feet(a), pb = feet(b)
    if (o.how === 'blink') {
      s.after(t, () => {
        k.ghost(s.c.who, { look, at: pa, ms: 300, alpha: 0.7 })
        k.spray(pa.x, pa.y - 8, { look, n: 10, speed: [20, 70], life: [220, 420] })
        k.puff(pb.x, pb.y - 6, { look, n: 2, r: 5, spread: 4 })
        k.ring(pb.x, pb.y - 2, { look, r: 9, ms: 200 })
      })
    } else if (i === legs - 1) {
      // the last leg is the body's own likeness, flown to where it stands
      k.fly(s.c.who, pa, { ms, delay: t, arc: o.how === 'leap' ? o.arc ?? 18 : 0, trail: look, ease: o.how === 'leap' ? 'Sine.easeInOut' : 'Quad.easeOut' })
    } else {
      // an earlier leg: a shade of it left at each end
      s.after(t, () => k.ghost(s.c.who, { look, at: pb, ms: 260 + (legs - i) * 40, alpha: 0.75 }))
    }
    s.after(t, () => k.spray(pa.x, pa.y - 2, { look: 'earth', n: 4, speed: [10, 40], angle: [-Math.PI, 0], life: [200, 380], flat: true }))
    if (o.streak) k.beam({ x: pa.x, y: pa.y - 8 }, { x: pb.x, y: pb.y - 8 }, { look, w: o.streak, ms: 240, delay: t + ms * 0.6 })
  }
  // the blows: those of a leg as it is run (a cut `n` is the leg), else all as the way ends
  const perLeg = (s.c.hits ?? []).some((h) => (h.n ?? 0) > 0) || legs > 1
  if (o.hits !== false)
    s.hits().forEach((h) => {
      const n = perLeg ? Math.min(legs - 1, s.c.hits![h].n ?? 0) : legs - 1
      const t = n * ms + ms * 0.7
      s.land(h, t, o.pow ?? {})
      if (o.slashes !== false) s.after(t, () => {
        const p = s.hitP(h)
        k.slash(p.x, p.y, { look, r: 13, span: 170, dir: Math.random() * 360, flip: Math.random() < 0.5 })
      })
    })
  o.onLand?.(s, legs * ms)
}

/** What a cast lays on its caster a while (a buff, a guard, a veil): a circle under it, a light risen or fallen on it, its body lit. */
export interface Aura {
  look?: string
  sigil?: string
  r?: number
  /** A pillar of light on the caster: from the sky, or up from the ground. */
  pillar?: 'sky' | 'ground' | false
  /** Motes drawn in to the caster (gathered), or thrown up from it. */
  motes?: 'in' | 'up' | false
  /** What circles the caster a moment (pixels.ts art): so many of them. */
  orbit?: string
  orbitN?: number
  ghost?: boolean
  sound?: string | false
  ring?: boolean
  hop?: number
}
export const aura = (o: Aura = {}): Show => (s) => {
  const k = s.kit
  const look = o.look ?? s.look
  const f = s.feet, me = s.me
  if (o.sigil !== '') k.sigil(f.x, f.y, { pattern: o.sigil ?? 'blade', r: o.r ?? 15, look, ms: 700 })
  if (o.ring !== false) k.ring(f.x, f.y, { look, r: (o.r ?? 15) + 5, ms: 300 })
  if (o.pillar) k.pillar(f.x, f.y + 1, { look, w: 12, h: 90, from: o.pillar, ms: 360 })
  if (o.motes === 'in') {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2, d = rnd(18, 26)
      k.shot({ x: me.x + Math.cos(a) * d, y: me.y + Math.sin(a) * d * 0.6 }, me, { art: 'needle', look, ms: rnd(180, 300), delay: i * 12, scale: 0.5 })
    }
  } else if (o.motes !== false) k.spray(f.x, f.y - 2, { look, n: 12, angle: [-Math.PI * 0.9, -Math.PI * 0.1], speed: [24, 70], gravity: -50, life: [320, 640], spread: 8, flat: true })
  if (o.orbit) {
    const n = o.orbitN ?? 3
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2
      const at = { k: 0 }
      const img = k.scene.add.image(me.x, me.y, k.art(o.orbit, look)).setDepth(AIR)
      k.scene.tweens.add({
        targets: at,
        k: 1,
        duration: 620,
        onUpdate: () => {
          const a = a0 + at.k * Math.PI * 2.2, d = 11 + at.k * 3
          const m = s.me
          img.setPosition(Math.round(m.x + Math.cos(a) * d), Math.round(m.y + Math.sin(a) * d * 0.55)).setAngle((a * 180) / Math.PI + 90).setDepth(Math.sin(a) > 0 ? AIR : standing(m.y) - 2).setAlpha(at.k > 0.8 ? (1 - at.k) * 5 : 1)
        },
        onComplete: () => img.destroy(),
      })
    }
  }
  if (o.ghost) k.ghost(s.c.who, { look, ms: 420, dy: -6, alpha: 0.7, scale: 1.15 })
  if (o.hop) k.hop(s.c.who, o.hop, 240)
  k.tint(s.c.who, lookOf(look).light, 90)
  k.glow(me.x, me.y, { look, r: 18, ms: 300, alpha: 0.6 })
  if (o.sound !== false) k.sfx(o.sound ?? lookOf(look).sound, 0.32)
}

/** What a cast called up (its `made` with ids): a circle where each comes, the ground giving, the thing itself drawn up out of it. */
export interface Raise {
  look?: string
  sigil?: string
  r?: number
  /** Between one and the next, and how long each takes to come up. */
  stagger?: number
  ms?: number
  wind?: number
  /** What comes with each: a pillar from the sky or the ground, the earth broken, smoke. */
  pillar?: 'sky' | 'ground' | false
  crack?: boolean
  smoke?: boolean
  sound?: string | false
  /** Dropped from above in place of rising (a beast leaping in). */
  how?: 'rise' | 'drop' | 'step'
  shake?: number
  /** What happens as each stands (ms: when; i: which). */
  onStand?: (s: Stage, p: P, ms: number, i: number, id?: string) => void
}
export const raise = (o: Raise = {}): Show => (s) => {
  const k = s.kit
  const look = o.look ?? s.look
  ;(s.c.made ?? []).forEach((m, i) => {
    const t = (o.wind ?? 0) + i * (o.stagger ?? 110)
    const p = { x: m.x * T + T / 2, y: (m.y + 1) * T - 2 }
    const ms = o.ms ?? 420
    k.sigil(p.x, p.y, { pattern: o.sigil ?? 'summon', r: o.r ?? 11, look, ms: ms + 420, delay: Math.max(0, t - 120) })
    if (m.id) {
      if (o.how === 'drop') {
        k.hide(m.id, t)
        s.after(t, () => k.fly(m.id, { x: p.x, y: p.y - 70 }, { ms: 200, ease: 'Quad.easeIn' }))
      } else if (o.how === 'step') {
        k.hide(m.id, t)
        s.after(t, () => (k.ghost(m.id, { look, ms: 380, alpha: 0.8, scale: 1.2 }), k.tint(m.id, lookOf(look).light, 120)))
      } else k.rise(m.id, { look, ms, delay: t })
    }
    s.after(t, () => {
      if (o.crack !== false) k.decal(p.x, p.y, { look: 'earth', kind: 'crack', r: 9, ms: 1200 })
      if (o.pillar) k.pillar(p.x, p.y + 2, { look, w: 10, h: 110, from: o.pillar, ms: ms })
      k.spray(p.x, p.y, { look, n: 10, angle: [-Math.PI * 0.9, -Math.PI * 0.1], speed: [30, 90], gravity: 200, life: [300, 560], size: [1, 3], floor: 2 })
      if (o.smoke !== false) k.puff(p.x, p.y - 2, { look, n: 3, spread: 7, r: 5, rise: 8 })
      k.shake(o.shake ?? 1)
      if (o.sound !== false) k.sfx(o.sound ?? lookOf(look).sound, 0.34, rnd(0.9, 1.1))
    })
    o.onStand?.(s, p, t + (o.how === 'drop' ? 200 : ms), i, m.id)
  })
}

/** What a cast laid on the ground (its `made` cells): each cell taken in turn, outward from the caster. */
export interface Lay {
  look?: string
  /** Between one cell and the next. */
  stagger?: number
  wind?: number
  sigil?: string
  /** What is seen on each as it is laid (ms: when). */
  onCell?: (s: Stage, p: P, ms: number, i: number) => void
  sound?: string | false
  flames?: boolean
  spikes?: boolean
  smoke?: boolean
  ring?: boolean
}
export const lay = (o: Lay = {}): Show => (s) => {
  const k = s.kit
  const look = o.look ?? s.look
  const made = [...(s.c.made ?? [])].sort((a, b) => Math.hypot(a.x - s.c.x, a.y - s.c.y) - Math.hypot(b.x - s.c.x, b.y - s.c.y))
  made.forEach((m, i) => {
    const t = (o.wind ?? 0) + i * (o.stagger ?? 35)
    const p = s.cell(m)
    if (o.sigil) k.sigil(p.x, p.y + 2, { pattern: o.sigil, r: 7, look, ms: 700, delay: t })
    s.after(t, () => {
      if (o.ring !== false) k.ring(p.x, p.y + 2, { look, r: 8, ms: 220 })
      k.spray(p.x, p.y + 2, { look, n: 4, angle: [-Math.PI * 0.9, -Math.PI * 0.1], speed: [20, 60], gravity: 120, life: [240, 440] })
      if (o.flames) k.flame(p.x, p.y + 5, { look, n: 2, spread: 4, ms: 600 })
      if (o.spikes) k.spike(p.x, p.y + 6, { look, h: 14, w: 9, hold: 320 })
      if (o.smoke) k.puff(p.x, p.y, { look, n: 2, spread: 5, r: 6, rise: 6, ms: 600 })
      if (o.sound !== false && i % 3 === 0) k.sfx(o.sound ?? lookOf(look).sound, 0.22, 1 + i * 0.03)
    })
    o.onCell?.(s, p, t, i)
  })
}

/** A sign set on the one a cast is aimed at (a mark, a doom pronounced): it comes down on them and stays a moment. */
export interface Brand {
  look?: string
  art?: string
  sigil?: string
  r?: number
  /** A line run from the caster to them first. */
  thread?: boolean
  wind?: number
  pow?: Pow | false
  sound?: string | false
  pillar?: boolean
}
export const brand = (o: Brand = {}): Show => (s) => {
  const k = s.kit
  const look = o.look ?? s.look
  const a = s.c.at
  if (!a) return
  const t = o.wind ?? 0
  const where = (): P => k.chest(a.id, a.x, a.y)
  if (o.thread) k.beam(s.me, where(), { look, w: 2, ms: 220, delay: t })
  s.after(t, () => {
    const p = where()
    k.sigil(p.x, p.y + 8, { pattern: o.sigil ?? 'hunt', r: o.r ?? 11, look, ms: 900 })
    k.shot({ x: p.x, y: p.y - 34 }, { x: p.x, y: p.y - 12 }, { art: o.art ?? 'eye', look, ms: 160, ease: 'Back.easeOut', onArrive: () => (k.ring(p.x, p.y - 2, { look, r: 10, air: true, ms: 220 }), k.spray(p.x, p.y - 8, { look, n: 6, speed: [20, 60], life: [200, 400] })) })
    if (o.pillar) k.pillar(p.x, p.y + 8, { look, w: 8, h: 100, ms: 300 })
    if (o.sound !== false) k.sfx(o.sound ?? lookOf(look).sound, 0.32)
  })
  s.landRest(t + 160, 0, o.pow ?? {})
}

/** A cast's good laid on those it names (`on`: the mended, the blessed): a light on each, motes risen off them. */
export interface Bless {
  look?: string
  pillar?: boolean
  art?: string
  stagger?: number
  sound?: string | false
}
export const bless = (o: Bless = {}): Show => (s) => {
  const k = s.kit
  const look = o.look ?? s.look
  ;(s.c.on ?? []).forEach((m, i) => {
    s.after(i * (o.stagger ?? 70), () => {
      const f = k.feet(m.id, m.x, m.y), p = k.chest(m.id, m.x, m.y)
      if (o.pillar !== false) k.pillar(f.x, f.y + 1, { look, w: 9, h: 80, ms: 340 })
      k.ring(f.x, f.y, { look, r: 10, ms: 260 })
      k.spray(p.x, p.y, { look, n: 9, angle: [-Math.PI * 0.8, -Math.PI * 0.2], speed: [16, 44], gravity: -40, life: [360, 700], spread: 7 })
      if (o.art) for (let j = 0; j < 3; j++) k.shot({ x: p.x + rnd(-7, 7), y: p.y + 4 }, { x: p.x + rnd(-9, 9), y: p.y - rnd(14, 22) }, { art: o.art, look, ms: rnd(420, 620), delay: j * 60, ease: 'Quad.easeOut' })
      k.tint(m.id, lookOf(look).light, 110)
      if (o.sound !== false && i === 0) k.sfx(o.sound ?? 'heal', 0.36)
    })
  })
}

// ====================================================================== each kind's own, for a skill with no show

const ELEMENT_ART: Record<string, string> = { fire: 'orb', ice: 'shard', lightning: 'needle' }
const missile = (c: CastFx): string => (c.missile === 'knife' ? 'knife' : c.missile === 'arrow' ? 'arrow' : c.missile === 'ice' ? 'shard' : c.element ? ELEMENT_ART[c.element] ?? 'orb' : c.missile === 'wave' ? 'feather' : 'arrow')
const elemental = (c: CastFx) => !!c.element || !['arrow', 'knife'].includes(missile(c))

/** A thing shot: an arrow or a knife loosed plain, a bolt of an element with its light and its burst. */
const shotOf: Show = (s) =>
  elemental(s.c)
    ? all(gather({ ring: false, motes: 3, sound: false }), loose({ art: missile(s.c), trail: true, glow: 12, speed: 0.36, stagger: 90, sound: 'cast', pow: { size: 2, sound: lookOf(s.look).sound } }))(s)
    : loose({ art: missile(s.c), trail: 6, speed: 0.5, stagger: 80, recoil: 1.5, pow: { size: 1 } })(s)

const rainOf: Show = (s) => {
  if (s.c.beat !== 'volley') return all(gather({ sigil: 'storm', r: 12 }), (st) => st.c.at && st.kit.sigil(st.cell(st.c.at).x, st.cell(st.c.at).y, { pattern: st.c.element ? 'storm' : 'hunt', r: ((st.c.radius ?? 1) + 0.5) * T, look: st.look, ms: 900 }))(s)
  const e = s.c.element
  if (e === 'lightning') return fall({ bolt: true, n: 5, pow: { size: 2, sound: 'thunder' }, sound: 'thunder' })(s)
  if (e === 'fire') return fall({ art: 'orb', trail: true, n: 6, pow: { size: 2, sound: 'explosion' }, onGround: (st, p) => st.kit.flame(p.x, p.y + 4, { look: st.look, n: 1, ms: 420 }) })(s)
  if (e === 'ice') return fall({ art: 'shard', n: 8, pow: { size: 1, sound: 'ice' }, onGround: (st, p) => st.kit.spray(p.x, p.y, { look: st.look, n: 4, speed: [20, 60], gravity: 200, life: [200, 400] }) })(s)
  return fall({ art: s.c.missile === 'knife' ? 'knife' : s.c.missile || s.look === 'wind' || s.look === 'steel' ? 'arrow' : 'orb', n: 9, pow: { size: 1 } })(s)
}

export const DEFAULTS: Record<string, Show> = {
  whirlwind: all(gather({ ring: false, motes: 0, sound: false }), cut({ round: true, r: 22, stagger: 130, lunge: 0 }), (s) => s.kit.puff(s.feet.x, s.feet.y, { look: 'earth', n: 4, spread: 12, r: 5 })),
  cleave: cut({ r: 17, span: 170, lunge: 4, echo: true, pow: { size: 2 } }),
  flurry: cut({ r: 13, span: 120, stagger: 70, lunge: 2, turn: 37 }),
  bash: all(cut({ r: 12, span: 110, lunge: 5, pow: { size: 2 } })),
  arc: cut({ r: 21, span: 190, stagger: 120, lunge: 3 }),
  slam: all(cut({ r: 18, span: 160, lunge: 4, pow: false }), (s) => {
    // a wave run down the cells ahead, row by row
    const rows = new Map<number, Cell[]>()
    for (const c of s.c.cells ?? []) {
      const d = Math.abs(c.x - s.c.x) + Math.abs(c.y - s.c.y)
      rows.set(d, [...(rows.get(d) ?? []), c])
    }
    for (const [d, cs] of rows) for (const c of cs) s.after(60 + d * 38, () => (s.c.element === 'ice' ? s.kit.spike(s.cell(c).x, s.cell(c).y + 6, { look: s.look, h: 16 + d * 2 }) : s.c.element === 'fire' ? s.kit.flame(s.cell(c).x, s.cell(c).y + 5, { look: s.look, n: 2, spread: 4 }) : (s.kit.puff(s.cell(c).x, s.cell(c).y, { look: 'earth', r: 5 }), s.kit.spark(s.cell(c).x, s.cell(c).y, { look: s.look, size: 11, n: 2 }))))
    s.hits().forEach((h) => s.land(h, 60 + (Math.abs(s.c.hits![h].x - s.c.x) + Math.abs(s.c.hits![h].y - s.c.y)) * 38, { size: 2 }))
    s.kit.shake(2.4)
  }),
  quake: all(gather({ ring: false, sound: false }), (s) => (s.c.element === 'ice' ? blast({ at: 120, spikes: true, decal: 'frost', smoke: false, sound: 'ice', pow: { size: 2 } })(s) : blast({ at: 120, decal: 'crack', pow: { size: 2 }, sound: 'impact' })(s))),
  charge: all(dash({ streak: 3, pow: { size: 2 } }), cut({ wind: 90, r: 14, pow: false, lunge: 0 })),
  'dash-strike': dash({ streak: 3, ms: 100, pow: { size: 2 } }),
  'shadow-strike': dash({ how: 'blink', ms: 110, pow: { size: 2 } }),
  blink: dash({ how: 'blink' }),
  leap: all(dash({ how: 'leap', hits: false }), blast({ at: 240, where: 'me', decal: 'crack', pow: { size: 2 }, sound: 'impact' })),
  'leap-shot': all(dash({ how: 'leap', ms: 180, arc: 10, hits: false, sound: 'hop' }), loose({ wind: 120, trail: 6, speed: 0.5 })),
  shot: shotOf,
  multishot: loose({ trail: 6, speed: 0.5, stagger: 28, recoil: 2 }),
  pierce: (s) => (s.c.missile === 'blade' ? all(cut({ r: 12, span: 60, lunge: 6, pow: false }), (st) => (st.kit.beam(st.me, { x: st.me.x + st.dv[0] * (st.c.lines?.[0]?.len ?? 2) * T, y: st.me.y + st.dv[1] * (st.c.lines?.[0]?.len ?? 2) * T }, { look: st.look, w: 4, ms: 220 }), st.landRest(50, 25, { size: 2 })))(s) : loose({ art: missile(s.c), trail: true, streak: 3, speed: 0.7, glow: elemental(s.c) ? 12 : 0, pow: { size: 2 } })(s)),
  fireball: all(gather({ ring: false, motes: 4, sound: false }), loose({ art: 'orb', trail: true, glow: 16, speed: 0.34, pow: false, sound: 'cast', onEnd: (s, _end, ms) => blast({ at: ms, flames: 4 + (s.c.radius ?? 1) * 3, pow: { size: 2, sound: false } })(s) })),
  nova: (s) => all(gather({ ring: false, sound: false }), wave({ onCell: s.c.element === 'ice' ? (st, p, ms) => Math.random() < 0.5 && st.kit.spike(p.x, p.y + 6, { look: st.look, h: 14, delay: ms }) : undefined }))(s),
  taunt: all(wave({ rings: 3, pow: { size: 1 } }), aura({ sigil: 'holy', ring: false })),
  chain: (s) => {
    // a bolt from the caster to the first, then on from each to the next
    let from = s.me
    s.hits().forEach((h, i) => {
      const a = from, t = i * 90
      s.after(t, () => s.kit.bolt(a, s.hitP(h), { look: s.look }))
      s.land(h, t + 30, { size: 2, sound: i === 0 ? lookOf(s.look).sound : false })
      from = s.hitP(h)
    })
    gather({ ring: false, motes: 3, sound: false })(s)
  },
  detonate: blast({ where: 'hits', r: 0.6, pow: { size: 2 } }),
  rain: rainOf,
  doom: (s) => (s.c.beat === 'fall' ? all(brand({ art: 'skull', sigil: 'hex', pow: false, sound: false }), blast({ at: 160, pillar: true, pow: { size: 3 }, flash: 0.35 }))(s) : all(gather({ sigil: 'hex' }), brand({ art: 'skull', sigil: 'hex', thread: true }))(s)),
  mark: all(gather({ ring: false, motes: 3, sound: false }), brand({ thread: true })),
  mend: all(gather({ sigil: 'holy', sound: false }), bless({ art: 'cross' })),
  haste: aura({ sigil: '', motes: 'up', hop: 4 }),
  rally: aura({ sigil: 'blade', pillar: 'ground' }),
  guard: aura({ sigil: 'blade', orbit: 'cross', orbitN: 2 }),
  aim: aura({ sigil: 'hunt', motes: 'in' }),
  envenom: aura({ sigil: '', motes: 'in', orbit: 'needle' }),
  veil: (s) => (s.kit.puff(s.feet.x, s.feet.y - 6, { look: s.look, n: 9, spread: 18, r: 8, rise: 10, ms: 700, tones: [3, 4, 5] }), s.kit.ghost(s.c.who, { look: s.look, ms: 500 }), s.kit.sfx('wind', 0.3)),
  buff: aura({ pillar: 'ground' }),
  ward: aura({ sigil: 'holy', orbit: 'orb', orbitN: 3 }),
  rest: aura({ sigil: 'storm', motes: 'in' }),
  field: (s) => all(gather({ ring: false, motes: 3 }), s.c.hits?.length ? wave({ r: s.c.radius, sound: false }) : undefined, lay({ sigil: 'trap', flames: s.look === 'fire', smoke: s.look === 'poison' }))(s),
  summon: (s) => all(gather({ sigil: 'summon', r: 16, ms: 800 }), s.c.hits?.length ? wave({ r: s.c.radius, sound: false }) : undefined, raise({ wind: 120 }))(s),
  sacrifice: (s) => {
    // each one given up (`on`): a thread from the caster, its shade held a breath, then it goes off — the blows of its
    // burst (cut `n`: which of them) landing with it
    const k = s.kit
    const cells = s.c.radius ?? 1
    const r = cells * T + T / 2
    gather({ sigil: 'hex', r: 12, sound: false })(s)
    ;(s.c.on ?? []).forEach((m, i) => {
      const t = 140 + i * 130
      const p = k.chest(m.id, m.x, m.y)
      k.ghost(m.id, { look: s.look, at: { x: m.x * T + T / 2, y: (m.y + 1) * T }, ms: t + 60, alpha: 0.85 })
      k.beam(s.me, p, { look: s.look, w: 2, ms: 180, delay: Math.max(0, t - 120) })
      s.after(t, () => {
        k.glow(p.x, p.y, { look: s.look, r: r * 1.1, ms: 220, alpha: 0.9, grow: 1.7 })
        k.ring(p.x, p.y + 4, { look: s.look, r: Math.round(r), ms: 300 })
        k.spark(p.x, p.y, { look: s.look, size: 23, n: 0 })
        k.spray(p.x, p.y, { look: s.look, n: 16 + cells * 6, speed: [r * 1.5, r * 4], gravity: 220, life: [280, 600], size: [1, 3], drag: 1.2, floor: 6 })
        k.puff(p.x, p.y, { look: s.look, n: 4, spread: r * 0.5, r: 6, tones: [3, 4, 5], rise: 10, ms: 520, delay: 60 })
        k.decal(p.x, p.y + 6, { look: s.look, kind: 'scorch', r: Math.round(r * 0.8) })
        k.shake(2.2)
        k.stop(36)
        k.sfx('explosion', 0.4, rnd(0.9, 1.1))
      })
      s.landCut(i, t, 0, { size: 2, sound: false })
    })
    s.landRest(140, 0, { size: 2 })
  },
  command: (s) => {
    // each beast sent: a shade of it where it was, itself flown at the foe, its bite
    ;(s.c.moves ?? []).forEach((m, i) => s.kit.fly(m.id, { x: m.x * T + T / 2, y: (m.y + 1) * T }, { ms: 130, delay: i * 60, arc: 6, trail: s.look }))
    s.hits().forEach((h, i) => (s.land(h, 130 + i * 60, { size: 2 }), s.after(130 + i * 60, () => s.kit.slash(s.hitP(h).x, s.hitP(h).y, { look: s.look, r: 11, span: 140, dir: Math.random() * 360 }))))
    brand({ art: 'paw', sigil: 'hunt', pow: false, sound: 'howl' })(s)
  },
  proc: (s) =>
    s.c.beat === 'soul' && s.c.at
      ? s.kit.shot(s.mid(s.c), s.kit.chest(s.c.at.id, s.c.at.x, s.c.at.y), { art: 'orb', look: s.look, ms: 420, arc: 14, trail: true, glow: 10, ease: 'Sine.easeIn', onArrive: () => s.c.at && s.kit.ring(s.kit.chest(s.c.at.id, s.c.at.x, s.c.at.y).x, s.kit.chest(s.c.at.id, s.c.at.x, s.c.at.y).y, { look: s.look, r: 8, air: true }) })
      : s.c.beat === 'glory'
        ? bless({ sound: false })(s)
        : s.c.beat === 'pass' && s.c.at
          ? all((st) => st.kit.shot(st.mid(st.c), st.mid(st.c.at!), { art: 'eye', look: st.look, ms: 200, trail: true }), (st) => st.landRest(200, 0, { size: 1 }))(s)
          : wave({ at: 'from', r: s.c.radius ?? 2, pow: { size: 1 } })(s),
}

// ====================================================================== the runner

/** What a kit only tells (where things are, what a picture is called): answered at once, however late its show. */
const TOLD = new Set(['look', 'art', 'cell', 'feet', 'chest'])
/**
 * A kit for a show that begins `lag` from now: whatever the show asks of it while it is being staged is done so much
 * later (and so answers nothing: a show staged late keeps no picture the kit hands back); what the show asks afterwards,
 * from its own waits, is done as asked. `done` ends the staging.
 */
function late(kit: FxKit, lag: number): { kit: FxKit; done: () => void } {
  let staging = true
  const put = new Proxy(kit, {
    get(t, name) {
      const v: unknown = Reflect.get(t, name, t)
      if (typeof v !== 'function' || typeof name !== 'string' || TOLD.has(name)) return typeof v === 'function' ? v.bind(t) : v
      return (...args: unknown[]) => {
        if (!staging) return (v as (...a: unknown[]) => unknown).apply(t, args)
        if (name === 'after') return t.after(lag + (args[0] as number), args[1] as () => void)
        t.after(lag, () => void (v as (...a: unknown[]) => unknown).apply(t, args))
      }
    },
  })
  return { kit: put, done: () => (staging = false) }
}

/** A kit for the show of a blow whose weapon sounds (`sound`), or moves and sounds (`hand`), by itself. */
function without(kit: FxKit, own: 'sound' | 'hand'): FxKit {
  return new Proxy(kit, {
    get(t, name) {
      if (name === 'sfx' || (own === 'hand' && name === 'swing')) return () => {}
      const v: unknown = Reflect.get(t, name, t)
      return typeof v === 'function' ? v.bind(t) : v
    },
  })
}

export class Shows {
  /** The casts lately staged, by their number: what one of them mends afterwards is drawn in its hand and colours. */
  private staged = new Map<number, Stage>()

  constructor(readonly kit: FxKit, private own: () => Record<string, Show> | undefined) {}

  private showOf(c: CastFx): Show | undefined {
    return this.own()?.[c.beat ? `${c.skill}:${c.beat}` : c.skill] ?? (c.beat ? this.own()?.[`${c.skill}:*`] : undefined) ?? DEFAULTS[c.kind]
  }

  /** Whether anything stages this cast: an ordinary blow (kind `attack`) only where the game has a show for it. */
  has(c: CastFx): boolean {
    return !!this.showOf(c)
  }

  /**
   * What a cast mended (a blow drunk back, its own made whole) seen `wait` from now in the cast's own hand, at the
   * mended one. False when the cast was not staged here: the plain mark is the scene's.
   */
  mend(cast: number, who: string | undefined, x: number, y: number, wait = 0): boolean {
    const s = this.staged.get(cast)
    if (!s) return false
    const k = this.kit
    k.after(wait, () => {
      const feet = k.feet(who, x, y), at = k.chest(who, x, y)
      if (s.hand?.mend) return s.hand.mend(s, feet, at, who)
      k.spray(at.x, at.y + 4, { look: s.look, n: 7, angle: [-Math.PI * 0.8, -Math.PI * 0.2], speed: [14, 40], gravity: -40, life: [320, 620], spread: 6 })
      k.ring(feet.x, feet.y, { look: s.look, r: 8, ms: 240 })
      k.tint(who, lookOf(s.look).light, 90)
      k.sfx('heal', 0.22)
    })
    return true
  }

  /**
   * Stage a cast: its show runs (the game's for the skill, else its kind's), and says when each of its blows lands.
   * `lag`: so long from now (a talent's answer to a blow still on its way begins as that blow lands).
   * `own`: the weapon has sounds of its own (weapon-sound.ts), or moves in the hand by itself as well (weapon-layer.ts):
   * the show leaves them to it.
   */
  stage(c: CastFx, lag = 0, weapon?: string, own?: 'sound' | 'hand'): Map<number, number> {
    const put = lag > 0 ? late(own ? without(this.kit, own) : this.kit, lag) : undefined
    const s = new Stage(put?.kit ?? (own ? without(this.kit, own) : this.kit), c, weapon)
    const show = this.showOf(c)
    this.staged.set(c.seq, s)
    if (this.staged.size > 96) this.staged.delete(this.staged.keys().next().value!)
    try {
      show?.(s)
    } catch (err) {
      // a show that fails costs its picture, never the blow: everything lands at once
      console.warn(`[show] ${c.skill}: ${String(err)}`)
      s.lands.clear()
    }
    put?.done()
    if (lag > 0) for (const [k, ms] of s.lands) s.lands.set(k, ms + lag)
    return s.lands
  }

  /** What waits for a blow to land waits on the shows' own clock (the kit's `after`), so it meets its picture. */
  after(ms: number, fn: () => void): void {
    this.kit.after(ms, fn)
  }
}

export { AIR, GROUND, standing }
export { defineArt } from './pixels.ts'
