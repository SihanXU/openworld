// The swordsman's shows (docs/skill-shows.md §5, §6): ink. A cut is a brush's stroke — black in its body, the edge's
// white along it; a thrust, a dash, a crossing is a stroke drawn straight along its way; what is cut shows a hair of
// light a beat after, and the frame holds. The body is the effect: it lunges, crosses, is elsewhere. No light is
// gathered, no circle drawn, nothing let down from the sky: where another would draw a circle under its feet, the
// swordsman stands on one level line. Each path keeps the hand and changes the ink — the Sword Saint's is black and
// white alone, the fewest marks and the longest held breath, a petal falling after; the Sacrificer's is blood, drawn
// out of its own body before it is struck with; the Spellblade's is the element on the edge, and the element's own
// matter thrown up where the stroke lands. Under a path's last stroke the world goes to paper, and is drawn on.

import { AIR, GROUND, all, defineArt, fall, loose, standing, type Pow, type Show, type Stage } from '@openworld/runtime/src/render/fx/shows.ts'
import type { P } from '@openworld/runtime/src/render/fx/kit.ts'
import { inkCut, inkOf, matter } from './hands.ts'
import { T, onHits, rnd } from './parts.ts'

const PI = Math.PI
const rad = (d: number) => (d * PI) / 180
const deg = (a: number) => (a * 180) / PI
const lerp = (a: P, b: P, k: number): P => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k })
const dist = (a: P, b: P) => Math.hypot(b.x - a.x, b.y - a.y)
type Cell = { x: number; y: number }

/** The world gone to paper under a path's last stroke (the dimmer's colour): the ink is all there is to see on it. */
const PAPER = 0xf1eadc

/** A cut thrown off a blade, seen flying: a crescent of ink bulging the way it goes — the edge's white before it, `h` tall, `thick` at its middle. */
const crescent = (h: number, thick: number): string[] => {
  const R = h / 2
  const w = Math.ceil(R * 0.5) + thick
  return Array.from({ length: h }, (_, y) => {
    const v = (y + 0.5 - R) / R
    const edge = Math.sqrt(Math.max(0, 1 - v * v)) * (w - 1)
    const t = Math.max(1, Math.round(thick * (1 - Math.abs(v)) + 0.5))
    let row = ''
    for (let x = 0; x < w; x++) {
      const d = edge - x
      row += d < -0.5 || d >= t ? '.' : d < 0.5 ? '1' : d < 1.5 ? '3' : d < t - 0.5 ? '5' : '4'
    }
    return row
  })
}
defineArt('sword-crescent', crescent(21, 5))
defineArt('sword-wave', crescent(41, 9))
/** A blade, point to the right: a hilt, a guard, a hot heart between two edges (drawn in the `edge` tone, the flat between in `flat`), tapering to the point. */
const greatblade = (len: number, half: number, edge = '5', flat = '2'): string[] =>
  Array.from({ length: half * 2 + 1 }, (_, j) => {
    const r = Math.abs(j - half)
    let row = ''
    for (let x = 0; x < len; x++) {
      if (x < 5) row += r === 0 ? '5' : '.'
      else if (x < 7) row += '4'
      else {
        const hw = Math.min(half - 1, Math.floor((len - 1 - x) / 3))
        row += r > hw ? '.' : r === 0 ? '1' : r === hw ? edge : flat
      }
    }
    return row
  })
// the blade in the hand, inked (steel, blood) and lit (an element laid on it)
defineArt('sword-held', greatblade(19, 2))
defineArt('sword-lit', greatblade(19, 2, '3'))
// the blade of a guard: longer, so that it is seen past the shoulders of one standing before it
defineArt('sword-guard', greatblade(33, 3))
defineArt('sword-offering', greatblade(46, 4))
// a sword of the rain (longer than the hand's, for a sky full of them), and the one they all come back to
defineArt('sword-rain', greatblade(25, 2))
defineArt('sword-one', greatblade(58, 5, '5', '4'))
/** The swords of a rain standing in the floor, by who cast it: the last flight calls them back. */
const planted = new Map<string, { p: P; img: { destroy(): void } }[]>()
// a nail of pain, driven point first
defineArt('sword-nail', ['55......33....', '5544444333311.', '55444443333111', '5544444333311.', '55......33....'])

/** A point so far ahead of the caster's middle as it is drawn now (and so far to its right hand). */
const ahead = (s: Stage, d: number, side = 0): P => {
  const m = s.me
  return { x: m.x + s.dv[0] * d - s.dv[1] * side, y: m.y + s.dv[1] * d + s.dv[0] * side }
}
/** How many cells down the facing a cell lies from where the cast was made. */
const depthOf = (s: Stage, c: Cell): number => (c.x - s.c.x) * s.dv[0] + (c.y - s.c.y) * s.dv[1]
/** The ground `i` cells down the facing from where the cast was made (and `side` cells to its right). */
const row = (s: Stage, i: number, side = 0): P => ({ x: (s.c.x + s.dv[0] * i - s.dv[1] * side) * T + T / 2, y: (s.c.y + s.dv[1] * i + s.dv[0] * side) * T + T / 2 })
const feetOf = (c: Cell): P => ({ x: c.x * T + T / 2, y: (c.y + 1) * T })

// ---------------------------------------------------------------------- the brush

/**
 * A stroke of the brush before the caster, its heart the caster's own middle (an arm's arc): `r` its reach, `lean`
 * degrees off the facing; all the way round when `round`. Behind the caster's body when it faces away (unless `over`:
 * on a world gone to paper the ink is over everything).
 */
const sweep = (s: Stage, o: { r: number; span?: number; look?: string; lean?: number; flip?: boolean; ms?: number; delay?: number; out?: number; round?: boolean; over?: boolean }): void => {
  const c = o.round ? s.me : ahead(s, o.out ?? 0)
  s.kit.ink(c.x, c.y, { look: inkOf(o.look ?? s.look), r: o.r, span: o.round ? 330 : o.span ?? 170, dir: s.deg + (o.lean ?? 0), flip: o.flip, ms: o.ms, delay: o.delay, depth: s.dv[1] < 0 && !o.round && !o.over ? standing(s.me.y) - 2 : AIR })
}

/** A stroke drawn straight from one point to another: a thrust's line, a crossing's, something thrown. */
const line = (s: Stage, a: P, b: P, o: { look?: string; w?: number; ms?: number; delay?: number; depth?: number } = {}): void =>
  s.kit.stroke(a, b, { look: inkOf(o.look ?? s.look), w: o.w ?? 7, ms: o.ms, delay: o.delay, depth: o.depth })

/** A hair of light from one point to another — a cut seen before it opens: it stands so long, then parts. */
const hair = (s: Stage, a: P, b: P, o: { look?: string; hold?: number; delay?: number } = {}): void => {
  const m = lerp(a, b, 0.5)
  s.kit.cut(m.x, m.y, { dir: deg(Math.atan2(b.y - a.y, b.x - a.x)), len: Math.round(dist(a, b)), look: inkOf(o.look ?? s.look), hold: o.hold, delay: o.delay })
}

/** A crescent of ink whose two ends are the two points, bulging to the left of the way from the first to the second (or the right). */
const across = (s: Stage, a: P, b: P, look: string, right: boolean, ms = 300, span = 120): void => {
  const len = dist(a, b)
  if (len < 4) return
  const half = rad(span / 2)
  const r = Math.max(10, Math.round(len / (2 * Math.sin(half))))
  const out = Math.atan2(b.y - a.y, b.x - a.x) + (right ? PI / 2 : -PI / 2)
  const mid = lerp(a, b, 0.5)
  s.kit.ink(mid.x - Math.cos(out) * r * Math.cos(half), mid.y - Math.sin(out) * r * Math.cos(half), { look: inkOf(look), r, span, dir: deg(out), flip: !right, ms })
}

/** Ink drawn in to a point from round it: short strokes run home (a breath drawn, a blade going to its sheath). */
const inkIn = (s: Stage, p: P, n: number, look: string, ms = 180): void => {
  for (let i = 0; i < n; i++) {
    const a = rnd(0, PI * 2), d = 16 + 4 * Math.floor(rnd(0, 4))
    s.kit.stroke({ x: p.x + Math.cos(a) * (d + 4), y: p.y + Math.sin(a) * (d + 4) * 0.7 }, { x: p.x + Math.cos(a) * 4, y: p.y + Math.sin(a) * 4 * 0.7 }, { look: inkOf(look), w: 5, ms: ms + 110, delay: i * (ms / n) * 0.6 })
  }
}

/** The line one stands on: one level stroke on the floor under the feet (a stance taken, where another would draw a circle). */
const footing = (s: Stage, look: string, half = 18, ms = 720, delay = 0): void => {
  const f = s.feet
  s.kit.stroke({ x: f.x - half, y: f.y + 1 }, { x: f.x + half, y: f.y + 1 }, { look: inkOf(look), w: 5, ms, delay, depth: GROUND + 0.3 })
}

/** A cut left in the floor along a way (degrees). */
const scar = (s: Stage, p: P, way: number, r = 12, ms = 1500, delay = 0): void => s.kit.decal(p.x, p.y, { kind: 'scar', look: 'ink', r, angle: way, ms, delay })

/** Steel thrown off along a way (radians). */
const steel = (s: Stage, p: P, way: number, n = 5, look = 'steel'): void =>
  s.kit.spray(p.x, p.y, { look, n, angle: [way - 0.4, way + 0.4], speed: [70, 170], drag: 3, life: [150, 320] })

/** A glint on steel: a star of four points opened and gone. */
const glint = (s: Stage, p: P, look = 'steel', delay = 0, big = 2): void => {
  s.kit.show('glint', p.x, p.y, { look, ms: 240, scale: 0.6, grow: big, turn: 45, fade: 110, delay })
}

/** Petals let fall about a point: the Sword Saint's sign, after the stroke. */
const petals = (s: Stage, p: P, n = 3, delay = 0, spread = 10): void => {
  for (let i = 0; i < n; i++) s.kit.show('petal', p.x + rnd(-spread, spread), p.y - rnd(6, 20), { look: 'pain', ms: rnd(700, 1100), dy: rnd(12, 22), dx: rnd(-10, 10), turn: rnd(-200, 200), fade: 300, delay: delay + i * 60, ease: 'Sine.easeOut' })
}

/**
 * The caster's way run (the world has set it at its end already): unseen until the last leg and flown down that, no
 * shade of itself left behind — a stroke of ink along each leg is what it leaves. It tells how long the way takes.
 */
const crossing = (s: Stage, o: { ms: number; look?: string; w?: number; arc?: number; stroke?: boolean; dry?: number } = { ms: 90 }): number => {
  const k = s.kit
  const path = s.c.path ?? []
  const legs = path.length - 1
  if (legs < 1) return 0
  k.fly(s.c.who, feetOf(path[legs - 1]), { ms: o.ms, delay: (legs - 1) * o.ms, arc: o.arc ?? 0, ease: o.arc ? 'Sine.easeInOut' : 'Quad.easeOut' })
  for (let i = 0; i < legs; i++) {
    const f = feetOf(path[i])
    if (o.stroke !== false) line(s, s.mid(path[i]), s.mid(path[i + 1]), { look: o.look, w: o.w ?? 7, ms: o.dry ?? 340, delay: i * o.ms + 10 })
    s.after(i * o.ms, () => k.puff(f.x, f.y - 2, { look: 'earth', r: 4, alpha: 0.85 }))
  }
  return legs * o.ms
}

/** The blows of each cut of a cast landed in turn, a step apart; any left over with the first. */
const landCuts = (s: Stage, t0: number, step: number, pow: Pow): void => {
  for (let i = 0; i < s.cuts; i++) s.landCut(i, t0 + i * step, 0, pow)
  s.landRest(t0, 0, pow)
}

// ---------------------------------------------------------------------- the body

/** Blood let fall from a point. */
const bleed = (s: Stage, p: P, n = 3, look = 'blood'): void => {
  for (let i = 0; i < n; i++) s.kit.show('drop', p.x + rnd(-4, 4), p.y + 1, { look, ms: rnd(300, 460), dy: rnd(7, 12), delay: 40 + i * 70, fade: 100, ease: 'Quad.easeIn' })
}

/** The price paid, seen on the one who pays it: a hair opened across one's own body, blood out of it, the body driven back. */
const price = (s: Stage, heavy = 1): void => {
  const k = s.kit
  const me = s.me
  k.tint(s.c.who, 0xff4a5e, 80)
  k.recoil(s.c.who, -s.dv[0] * 2 * heavy, -s.dv[1] * 2 * heavy)
  k.cut(me.x, me.y - 1, { dir: rnd(-38, 38), len: Math.round(11 + heavy * 5), look: 'gore', hold: 70 })
  k.spray(me.x, me.y, { look: 'blood', n: Math.round(8 * heavy), speed: [30, 100], angle: [-PI * 0.9, -PI * 0.1], gravity: 240, life: [280, 520], size: [1, 2], floor: 10 })
  k.sfx('hurt', 0.24, 0.85)
}

/** The blade held up before one a while — inked (steel, blood) or lit in an element's colours: where its hilt and its point are. */
const raised = (s: Stage, look: string, ms: number): { hilt: P; tip: P } => {
  const me = s.me
  const lean = s.dv[0] !== 0 ? s.dv[0] : 1
  const c = { x: me.x + lean * 5, y: me.y - 14 }
  s.kit.show(look === 'ink' ? 'sword-held' : 'sword-lit', c.x, c.y, { look, angle: -90 + lean * 14, ms, fade: Math.min(220, ms * 0.5) })
  return { hilt: { x: c.x - lean * 2, y: c.y + 8 }, tip: { x: c.x + lean * 2, y: c.y - 9 } }
}

/** Where the blade rides when it is sheathed. */
const hip = (s: Stage): P => ({ x: s.me.x - s.dv[0] * 3 - (s.dv[1] !== 0 ? 4 : 0), y: s.me.y + 3 })

/** The blade home: a glint at the hilt, a hair across it, the click. */
const click = (s: Stage, rate = 1.8): void => {
  const h = hip(s)
  glint(s, h, 'steel', 0, 2.2)
  s.kit.cut(h.x, h.y, { dir: s.deg + 90, len: 12, look: 'ink', hold: 110 })
  s.kit.sfx('sword', 0.4, rate)
}

/** The lit blade brought round once before one: a stroke left in the air in the element's ink (the edge has it now). */
const flourish = (s: Stage, look: string, delay: number): void => {
  s.after(delay, () => {
    sweep(s, { look, r: 22, span: 170, lean: -15, ms: 320 })
    s.kit.swing(s.c.who, s.c.dir)
    s.kit.sfx('slash', 0.22, 1.2)
  })
}

const ELEMENTS = [
  { look: 'fire', sound: 'fire' },
  { look: 'frost', sound: 'ice' },
  { look: 'storm', sound: 'thunder' },
] as const

/** The storm's own on a point: its forked matter, a burn left on the floor. */
const struckByStorm = (s: Stage, p: P, z: 1 | 2 | 3 = 2): void => {
  matter(s, p, 'storm', z)
  s.kit.decal(p.x, p.y + 6, { look: 'storm', kind: 'scorch', r: 4 + z, ms: 900 })
}

// ---------------------------------------------------------------------- more pictures (2026-12-25)

// a sickle of wind thrown off the edge: shorter than a crescent, more of a hook
defineArt('sword-sickle', crescent(17, 4))
/** A lance, point to the right: drawn out of nothing at its butt, full at its shoulder, a long point; a hot heart down it. */
const lance = (len: number, half: number): string[] =>
  Array.from({ length: half * 2 + 1 }, (_, j) => {
    const r = Math.abs(j - half)
    let row = ''
    for (let x = 0; x < len; x++) {
      const hw = Math.min(half, x / 5, (len - 1 - x) / 3.5)
      row += r > hw + 0.3 ? '.' : r === 0 ? (x > len * 0.3 ? '1' : '2') : r >= hw - 0.7 ? '5' : '3'
    }
    return row
  })
defineArt('sword-lance', lance(42, 3))
/** A late moon: a thin crescent, its back to the left — ink, and the edge's white along its hollow. */
const thinMoon = (R: number, bite: number): string[] =>
  Array.from({ length: R * 2 + 1 }, (_, y) => {
    let row = ''
    for (let x = 0; x <= R * 2; x++) {
      const d = Math.hypot(x - R, y - R), b = Math.hypot(x - R - bite, y - R + bite * 0.35)
      row += d > R + 0.3 || b < R - 0.1 ? '.' : b < R + 1 ? '1' : '5'
    }
    return row
  })
defineArt('sword-moon', thinMoon(9, 4))
/** A moon, full: lit from its upper left, pocked, a dark rim. */
const fullMoon = (R: number): string[] =>
  Array.from({ length: R * 2 + 1 }, (_, y) => {
    let row = ''
    for (let x = 0; x <= R * 2; x++) {
      const d = Math.hypot(x - R, y - R)
      const lit = Math.hypot(x - R * 0.62, y - R * 0.62)
      const pock = [[0.7, 0.72, 0.19], [1.36, 1.08, 0.24], [0.94, 1.5, 0.15], [1.42, 0.52, 0.11]].some(([cx, cy, cr]) => Math.hypot(x - R * cx, y - R * cy) < R * cr)
      row += d > R + 0.3 ? '.' : d > R - 1.1 ? '5' : pock ? '4' : lit < R * 0.5 ? '2' : lit < R * 1.05 ? '3' : '4'
    }
    return row
  })
defineArt('sword-bloodmoon', fullMoon(14))
/** The sun half over a horizon (its flat side down), as a brush sets it down: one disc of red, a hot heart. */
const halfSun = (R: number): string[] =>
  Array.from({ length: R + 1 }, (_, y) => {
    let row = ''
    for (let x = 0; x <= R * 2; x++) {
      const d = Math.hypot(x - R, y - R)
      row += d > R + 0.3 ? '.' : d > R - 1.1 ? '4' : d < R * 0.4 ? '1' : d < R * 0.7 ? '2' : '3'
    }
    return row
  })
defineArt('sword-sun', halfSun(13))

/** A picture the caster carries a while: it keeps its place by the body as the body moves, and goes with a fade. */
const carried = (s: Stage, art: string, look: string, ms: number, o: { dx?: number; dy?: number; angle?: number; fade?: number; delay?: number; behind?: boolean } = {}): void => {
  const k = s.kit
  s.after(o.delay ?? 0, () => {
    const img = k.scene.add.image(0, 0, k.art(art, look)).setAngle(o.angle ?? 0)
    const fade = o.fade ?? 160
    const at = { k: 0 }
    const place = () => {
      const p = s.me
      const left = ms * (1 - at.k)
      img.setPosition(Math.round(p.x + (o.dx ?? 0)), Math.round(p.y + (o.dy ?? 0))).setDepth(o.behind ? standing(p.y) - 2 : AIR).setAlpha(left < fade ? left / fade : 1)
    }
    place()
    k.scene.tweens.add({ targets: at, k: 1, duration: ms, onUpdate: place, onComplete: () => img.destroy() })
  })
}

/** A picture hung on another a while (a mark left on a foe): it keeps to them as they move, rocking a little. */
const hung = (s: Stage, art: string, look: string, ms: number, on: () => P, o: { dy?: number; angle?: number; fade?: number; delay?: number } = {}): void => {
  const k = s.kit
  s.after(o.delay ?? 0, () => {
    const img = k.scene.add.image(0, 0, k.art(art, look)).setDepth(AIR)
    const fade = o.fade ?? 120
    const at = { k: 0 }
    const place = () => {
      const p = on()
      const t = ms * at.k
      img.setPosition(Math.round(p.x), Math.round(p.y + (o.dy ?? 0) + Math.sin(t / 190) * 1.2)).setAngle((o.angle ?? 0) + Math.sin(t / 260) * 5).setAlpha(t < 70 ? t / 70 : ms - t < fade ? (ms - t) / fade : 1)
    }
    place()
    k.scene.tweens.add({ targets: at, k: 1, duration: ms, onUpdate: place, onComplete: () => img.destroy() })
  })
}

// ---------------------------------------------------------------------- the ordinary blow

/** Where each swordsman is in its three strokes: which it made last, and when. */
const combo = new Map<string, { n: number; at: number }>()
/** Which stroke of the three this blow is (0, 1, the finishing 2): the count begins again after a breath without one. */
const beat = (who: string): number => {
  const now = performance.now()
  const c = combo.get(who)
  const n = c && now - c.at < 900 ? (c.n + 1) % 3 : 0
  if (combo.size > 48) for (const [id, v] of combo) if (now - v.at > 4000) combo.delete(id)
  combo.set(who, { n, at: now })
  return n
}
/** The ink an ordinary blow is drawn in: its path's — a Spellblade's own violet while no element rides its edge. */
const edgeInk = (look: string): string => (look === 'arcane' ? 'arcane' : inkOf(look))
/** What an ink throws off as motes: steel for black, blood for blood, the element for an element's. */
const offInk = (ink: string): string => (ink === 'ink' ? 'steel' : ink === 'gore' ? 'blood' : ink)

/** What an edge throws off as its stroke ends, by what the stroke is made of: filings, drops, embers, rime, a crackle, letters. */
const thrown = (s: Stage, ink: string, from: P, end: P, way: number, heavy: boolean): void => {
  const k = s.kit
  const n = heavy ? 6 : 3
  if (ink === 'gore') k.spray(end.x, end.y, { look: 'blood', n: n + 1, angle: [way - 0.45, way + 0.45], speed: [50, 140], gravity: 240, life: [220, 400], size: [1, 2], floor: 12 })
  else if (ink === 'fire') {
    k.spray(end.x, end.y, { look: 'fire', n, angle: [way - 0.5, way + 0.5], speed: [30, 90], gravity: -60, life: [220, 420], ramp: [1, 2, 3, 5] })
    if (heavy) k.flame(end.x, end.y + 3, { look: 'fire', h: 8, ms: 240, depth: AIR })
  } else if (ink === 'frost') {
    for (let i = 0; i < (heavy ? 4 : 2); i++) {
      const q = lerp(from, end, rnd(0.3, 1))
      k.show('snow', q.x, q.y, { look: 'frost', ms: rnd(260, 380), dy: rnd(6, 11), dx: rnd(-3, 3), turn: 90, fade: 140 })
    }
    if (heavy) k.spray(end.x, end.y, { look: 'frost', n: 5, angle: [way - 0.4, way + 0.4], speed: [50, 120], gravity: 200, life: [200, 360], size: [1, 2], floor: 10 })
  } else if (ink === 'storm') {
    k.bolt(from, end, { look: 'storm', forks: heavy ? 2 : 0, w: 1, ms: 110, jag: 3 })
    k.show('zap', end.x, end.y, { look: 'storm', ms: 160, fade: 80 })
  } else if (ink === 'arcane') {
    k.spray(end.x, end.y, { look: 'arcane', n, angle: [way - 0.5, way + 0.5], speed: [30, 90], drag: 2.5, life: [200, 380] })
    if (heavy) k.show('rune', end.x, end.y, { look: 'arcane', ms: 260, fade: 140, dy: -5 })
  } else k.spray(end.x, end.y, { look: 'steel', n, angle: [way - 0.4, way + 0.4], speed: [70, 170], drag: 3, life: [130, 280] })
}

/** An ordinary blow seen on the one it struck: a nick of the stroke's own ink across it — on the finishing stroke a longer one, a hair of light through it. */
const nick = (s: Stage, p: P, ink: string, dir: number, heavy: boolean): void => {
  const k = s.kit
  const a = rad(dir)
  const r = heavy ? 13 : 9
  k.ink(p.x - Math.cos(a) * r * 0.8, p.y - Math.sin(a) * r * 0.8, { look: ink, r, span: 130, dir, flip: Math.random() < 0.5, ms: 200 })
  if (heavy) k.cut(p.x, p.y, { dir: dir + 90, len: 26, look: ink, hold: 50, delay: 15 })
  const t = a + PI / 2
  for (const way of [t, t + PI]) k.spray(p.x, p.y, { look: offInk(ink), n: heavy ? 4 : 2, angle: [way - 0.35, way + 0.35], speed: [60, 140], drag: 3, life: [110, 230] })
}

/** Where a blood moon hangs over the ground it rains on. */
const moonOver = (c: P): P => ({ x: c.x, y: c.y - 76 })

export const SWORDSMAN: Record<string, Show> = {
  // ------------------------------------------------------------------ the katana

  /** Two strokes, the second laid over the first: across the three cells, then down the facing — the sign left a moment in the air. */
  'cross-cut': (s) => {
    const k = s.kit
    const [dx, dy] = s.dv
    sweep(s, { r: 40, span: 80, out: -14, ms: 300 })
    hair(s, ahead(s, T, -20), ahead(s, T, 20), { hold: 200, delay: 60 })
    k.swing(s.c.who, s.c.dir)
    k.lunge(s.c.who, dx * 4, dy * 4)
    k.sfx('slash', 0.32)
    s.after(100, () => {
      line(s, ahead(s, 5), ahead(s, T + 21), { w: 9, ms: 300 })
      hair(s, ahead(s, 4), ahead(s, T + 20), { hold: 140, delay: 30 })
      k.swing(s.c.who, s.c.dir)
      k.lunge(s.c.who, dx * 3, dy * 3)
      k.sfx('slash2', 0.3, 1.25)
    })
    landCuts(s, 50, 100, { size: 1, sound: 'hit2' })
  },

  /** The edge comes up out of the ground under the foe: it is thrown off its feet and comes down on its knees. */
  'rising-slash': (s) => {
    const k = s.kit
    const [dx, dy] = s.dv
    const p = ahead(s, T)
    k.lunge(s.c.who, dx * 4, dy * 4)
    k.hop(s.c.who, 5, 240)
    k.swing(s.c.who, s.c.dir)
    k.sfx('slash2', 0.36, 1.1)
    k.spray(p.x, p.y + 9, { look: 'earth', n: 7, angle: [-PI * 0.8, -PI * 0.2], speed: [30, 90], gravity: 220, life: [220, 420], floor: 2 })
    // the edge comes up at a slant out of the floor, and goes on up past the foe: one stroke from under it to over its head
    const lean = dx ? dx * 7 : 6
    line(s, { x: p.x - lean, y: p.y + 13 }, { x: p.x + lean, y: p.y - 35 }, { w: 11, ms: 320 })
    sweep(s, { r: 22, span: 150, lean: dx ? -40 * dx : 35, flip: dx > 0, ms: 280 })
    s.landRest(55, 0, { size: 2, sound: 'hit2' })
    onHits((st, q, h) => {
      st.kit.hop(st.c.hits![h].id, 9, 340)
      steel(st, q, -PI / 2, 7)
      st.after(340, () => (st.kit.puff(q.x, q.y + 9, { look: 'earth', n: 3, spread: 6, r: 4 }), st.kit.shake(0.9), st.kit.sfx('thud', 0.26, 1.2)))
    })(s)
  },

  /** Three strides in one: dust where one stood, a stroke along the ground where one went, one cut on the way through. */
  'step-cut': (s) => {
    const k = s.kit
    const [dx, dy] = s.dv
    const p0 = s.cell(s.c)
    k.puff(p0.x, p0.y + 6, { look: 'earth', n: 3, spread: 6, r: 5 })
    k.sfx('whoosh', 0.34)
    const t = crossing(s, { ms: 100, w: 7 })
    s.after(t, () => {
      sweep(s, { r: 24, span: 160, lean: -25, ms: 280 })
      k.swing(s.c.who, s.c.dir)
      k.lunge(s.c.who, dx * 4, dy * 4)
      k.puff(s.feet.x, s.feet.y, { look: 'earth', n: 2, spread: 5, r: 4 })
      k.sfx('slash', 0.36)
    })
    s.landRest(t + 50, 0, { size: 2, sound: 'hit2' })
  },

  /** Round, and round again: the brush taken all the way about one, the dust of the floor dragged round after it. */
  'whirl-cut': (s) => {
    const k = s.kit
    const turns = Math.max(2, s.cuts)
    for (let i = 0; i < turns; i++) {
      const t = i * 140
      s.after(t, () => {
        const f = s.feet
        sweep(s, { r: 28 + i * 4, round: true, flip: i % 2 === 1, lean: i * 150, ms: 310 })
        k.swing(s.c.who, s.c.dir)
        k.hop(s.c.who, 2, 130)
        k.sfx('slash3', 0.32, rnd(0.92, 1.12))
        for (let j = 0; j < 8; j++) {
          const a = (j / 8) * PI * 2 + i * 0.4
          k.spray(f.x + Math.cos(a) * 20, f.y - 3 + Math.sin(a) * 10, { look: 'earth', n: 2, angle: [a + PI / 2 - 0.3, a + PI / 2 + 0.3], speed: [50, 110], life: [180, 340], drag: 3, flat: true })
        }
      })
      s.landCut(i, t + 60, 0, { size: 1, sound: 'hit2' })
    }
    s.landRest(60, 0, { size: 1, sound: 'hit2' })
  },

  /** The blade raised level with the eyes, a glint run up it to the point; one line on the floor to stand on. */
  'focus-stance': (s) => {
    const k = s.kit
    footing(s, 'ink', 18, 760)
    const b = raised(s, 'ink', 640)
    k.shot(b.hilt, b.tip, { art: 'star', look: 'steel', ms: 220, delay: 90, onArrive: () => (glint(s, b.tip, 'steel', 0, 2.4), k.sfx('shimmer', 0.3, 1.3)) })
    k.recoil(s.c.who, -s.dv[0] * 1.5, -s.dv[1] * 1.5)
    k.sfx('sword', 0.22, 1.4)
  },

  /** A thrust: the whole body behind the point, one stroke the length of it, the air parted either side. */
  'piercing-thrust': (s) => {
    const k = s.kit
    const [dx, dy] = s.dv
    const len = (s.c.lines?.[0]?.len ?? 3) * T
    k.lunge(s.c.who, dx * 7, dy * 7)
    k.swing(s.c.who, s.c.dir)
    k.sfx('stab', 0.4)
    line(s, ahead(s, 4), ahead(s, len + 8), { w: 9, ms: 300 })
    for (const side of [-1, 1]) line(s, ahead(s, 10, side * 3), ahead(s, len * 0.72 + 2, side * 9), { w: 3, ms: 240, delay: 30 })
    s.after(40, () => steel(s, ahead(s, len + 8), rad(s.deg), 5))
    s.hits().forEach((h, i) => s.land(h, 35 + i * 28, { size: 2, sound: 'stab' }))
    onHits((st, p) => steel(st, p, rad(st.deg), 6))(s)
  },

  /**
   * Heaven Rending: the blade raised over the head, the ink drawn up to its point; then down, one stroke through the
   * ground itself — the floor opens along it row by row, thrown apart to either side.
   */
  'heaven-rending': (s) => {
    const k = s.kit
    const [dx, dy] = s.dv
    const range = s.c.range ?? 4
    const WIND = 170, ROW = 36
    k.hop(s.c.who, 6, 250)
    k.recoil(s.c.who, -dx * 2, -dy * 2)
    const top = { x: s.me.x, y: s.me.y - 28 }
    k.show('sword-held', s.me.x, s.me.y - 17, { look: 'ink', angle: -90, ms: WIND + 40, fade: 30 })
    inkIn(s, top, 6, 'ink', WIND - 40)
    glint(s, top, 'steel', WIND - 90)
    k.sfx('charge', 0.28, 1.6)
    s.after(WIND, () => {
      k.lunge(s.c.who, dx * 6, dy * 6)
      k.swing(s.c.who, s.c.dir)
      sweep(s, { r: 34, span: 180, ms: 320 })
      sweep(s, { r: 40, span: 180, flip: true, delay: 45, ms: 340 })
      line(s, ahead(s, 5), ahead(s, range * T + 9), { w: 13, ms: 380 })
      hair(s, ahead(s, 5), ahead(s, range * T + 9), { hold: range * ROW + 60, delay: 40 })
      k.flash(0xffffff, 0.12, 140)
      k.shake(2.4, 240)
      k.stop(40)
      k.sfx('cleave', 0.5)
      k.sfx('crash', 0.28, 1.1)
    })
    for (let i = 1; i <= range; i++)
      s.after(WIND + 30 + i * ROW, () => {
        const p = row(s, i)
        scar(s, { x: p.x, y: p.y + 4 }, s.deg, 10, 1600)
        k.decal(p.x, p.y + 3, { look: 'earth', kind: 'crack', r: 11, ms: 1500 })
        for (const side of [-1, 1]) {
          const q = row(s, i, side * 0.7)
          const out = Math.atan2(dx * side, -dy * side)
          k.spray(q.x, q.y + 3, { look: 'earth', n: 5, angle: [out - 0.5, out + 0.5], speed: [50, 130], gravity: 200, life: [240, 460], size: [1, 3], floor: 6 })
          k.puff(q.x, q.y + 2, { look: 'earth', r: 5, alpha: 0.85 })
        }
      })
    for (const h of s.hits()) s.land(h, WIND + 30 + depthOf(s, s.c.hits![h]) * ROW, { size: 2, sound: 'hit3' })
  },

  /** The blade home in its sheath: the ink drawn in along it, and the click. */
  'sheath-cut': (s) => {
    const k = s.kit
    inkIn(s, hip(s), 9, 'ink', 190)
    footing(s, 'ink', 16, 660, 190)
    k.sfx('whoosh', 0.2, 1.6)
    s.after(200, () => {
      click(s)
      k.shake(0.5)
    })
  },

  /** A cut thrown off the blade: a crescent of ink, flying, the edge's white before it. */
  'wind-cutter': all(
    (s) => {
      sweep(s, { r: 20, span: 150, ms: 240 })
      s.kit.lunge(s.c.who, s.dv[0] * 3, s.dv[1] * 3)
      s.kit.swing(s.c.who, s.c.dir)
    },
    loose({ art: 'sword-crescent', look: 'ink', speed: 0.5, trail: 5, swing: false, sound: 'slash2', pow: { size: 2, sound: 'hit2' } }),
    onHits((s, p) => steel(s, p, rad(s.deg), 5)),
  ),

  /**
   * The ordinary blow: three strokes of the brush and then again — a rising one, the return, and a third laid down
   * longer and thicker than both, a hair of light through what it met. Black for the katana and the Sword Saint, steel
   * off its end; a Sacrificer's is its own blood, flung off the edge; a Spellblade's is its element riding the stroke.
   */
  'attack:swordsman': (s) => {
    const k = s.kit
    const [dx, dy] = s.dv
    const ink = edgeInk(s.look)
    const n = beat(s.c.who)
    const heavy = n === 2
    const me = s.me
    k.swing(s.c.who, s.c.dir)
    k.lunge(s.c.who, dx * (heavy ? 4 : 2), dy * (heavy ? 4 : 2))
    // something held that throws (a bow, a staff): the stroke leaves the edge and flies its line
    const shaft = s.c.lines?.[0]
    if (shaft) {
      const from = ahead(s, 7), to = ahead(s, shaft.len * T + 2)
      const ms = Math.max(40, dist(from, to) / 0.55)
      sweep(s, { look: ink, r: 16, span: 130, lean: n === 1 ? 20 : -20, flip: n === 1, ms: 200 })
      k.shot(from, to, { art: heavy ? 'sword-crescent' : 'sword-sickle', look: ink, ms, trail: 3 })
      k.sfx('slash2', 0.2, [1.2, 1.3, 1][n])
      s.hits().forEach((h) => s.land(h, Math.min(ms, dist(from, s.hitP(h)) / 0.55), { bare: true }))
      onHits((st, p) => (nick(st, p, ink, st.deg, heavy), st.kit.shake(heavy ? 0.6 : 0.3), st.kit.sfx(heavy ? 'hit2' : 'hit', 0.2, rnd(0.95, 1.15))))(s)
      return
    }
    const r = heavy ? 26 : 18, span = heavy ? 200 : 140
    const lean = [18, -18, 0][n], flip = n === 0
    k.ink(me.x, me.y, { look: ink, r, span, dir: s.deg + lean, flip, ms: heavy ? 250 : 200, depth: dy < 0 ? standing(me.y) - 2 : AIR })
    k.sfx(heavy ? 'slash2' : 'slash', heavy ? 0.24 : 0.18, [1.15, 1.3, 0.92][n])
    // where the stroke was set down, where it left the page, and the way it was going there
    const a0 = rad(s.deg + lean + (flip ? span / 2 : -span / 2)), a1 = rad(s.deg + lean + (flip ? -span / 2 : span / 2))
    const from = { x: me.x + Math.cos(a0) * r, y: me.y + Math.sin(a0) * r }, end = { x: me.x + Math.cos(a1) * r, y: me.y + Math.sin(a1) * r }
    s.after(heavy ? 60 : 45, () => thrown(s, ink, from, end, a1 + (flip ? -PI / 2 : PI / 2), heavy))
    if (heavy) glint(s, ahead(s, r - 3), offInk(ink) === 'blood' ? 'gore' : offInk(ink), 70, 1.8)
    if (ink === 'gore') bleed(s, ahead(s, 5), heavy ? 2 : 1)
    const t = heavy ? 75 : 50
    s.hits().forEach((h) => s.land(h, t, { bare: true }))
    onHits((st, p, _h, i) => {
      nick(st, p, ink, st.deg + [62, -62, 0][n], heavy)
      if (ink === 'gore') bleed(st, p, heavy ? 3 : 1)
      else if (heavy && (ink === 'fire' || ink === 'frost' || ink === 'storm')) matter(st, p, ink, 1)
      if (i > 0) return
      st.kit.shake(heavy ? 0.6 : 0.35)
      if (heavy) st.kit.stop(26)
      st.kit.sfx(heavy ? 'hit2' : 'hit', heavy ? 0.26 : 0.2, rnd(0.95, 1.12))
    })(s)
  },

  /**
   * Deflect: no cut at all. The blade snaps up across the body and stays — one bright line of edge, held for as long as
   * the guard holds, the light catching on it again and again. It comes down with the next cut in it.
   */
  deflect: (s) => {
    const k = s.kit
    const [dx, dy] = s.dv
    const dur = (s.c.ticks ?? 15) * 100
    // across the body: level when one faces up or down the hall, upright before one when one faces along it
    const side = dx !== 0
    const off = side ? { x: dx * 10, y: -5 } : { x: 0, y: dy > 0 ? 0 : -6 }
    const angle = side ? -90 + dx * 14 : dy > 0 ? 174 : 6
    const ends = (): { hilt: P; tip: P } => {
      const m = s.me, a = rad(angle)
      const c = { x: m.x + off.x, y: m.y + off.y }
      return { hilt: { x: c.x - Math.cos(a) * 10, y: c.y - Math.sin(a) * 10 }, tip: { x: c.x + Math.cos(a) * 15, y: c.y + Math.sin(a) * 15 } }
    }
    // the blade brought up into the guard: the short stroke of its coming, and then it is simply there
    sweep(s, { look: 'ink', r: 15, span: 120, ms: 190, flip: true })
    k.recoil(s.c.who, -dx * 1.5, -dy * 1.5)
    k.swing(s.c.who, s.c.dir)
    k.sfx('sword', 0.34, 1.7)
    footing(s, 'ink', 15, dur)
    carried(s, 'sword-guard', 'ink', dur - 50, { dx: off.x, dy: off.y, angle, delay: 50, fade: 150, behind: dy < 0 })
    s.after(70, () => {
      const b = ends()
      k.shot(b.hilt, b.tip, { art: 'star', look: 'steel', ms: 150, onArrive: () => (glint(s, ends().tip, 'steel', 0, 2.4), k.sfx('shimmer', 0.22, 1.6)) })
    })
    // while it holds, the edge catches the light again and again: the guard is seen kept
    for (let t = 430; t < dur - 260; t += 360)
      s.after(t, () => {
        const b = ends()
        const q = lerp(b.hilt, b.tip, rnd(0.35, 0.95))
        glint(s, q, 'steel', 0, 1.7)
      })
    // the guard let down: what it kept goes into the next cut
    s.after(dur - 110, () => {
      const b = ends()
      steel(s, b.tip, rad(angle), 4)
      k.sfx('sword', 0.18, 2)
    })
  },

  /**
   * Withdrawing Cut: the cut is made where one stands — and one is not standing there. The stroke hangs in the air one
   * sprang back out of, and goes on down the hall without one.
   */
  'withdrawing-cut': (s) => {
    const k = s.kit
    const [dx, dy] = s.dv
    const path = s.c.path ?? []
    const was = s.mid(s.c)
    const LEAP = 190, T0 = 70, SPEED = 0.5
    // the cut, made at the old place as the body leaves it
    k.ink(was.x, was.y, { look: 'ink', r: 25, span: 180, dir: s.deg, ms: 320, depth: dy < 0 ? standing(was.y) - 2 : AIR })
    k.cut(was.x + dx * 13, was.y + dy * 13, { dir: s.deg + 90, len: 30, look: 'ink', hold: 150, delay: 30 })
    k.swing(s.c.who, s.c.dir)
    k.sfx('slash2', 0.34, 1.05)
    if (path.length > 1) {
      // sprung back out of it: the body in the air, dust where it left the floor and where it comes down
      const f0 = feetOf(path[0])
      k.fly(s.c.who, f0, { ms: LEAP, arc: 11, ease: 'Quad.easeOut' })
      k.puff(f0.x, f0.y - 2, { look: 'earth', n: 3, spread: 5, r: 4 })
      k.sfx('jump', 0.2, 1.25)
      s.after(LEAP, () => {
        const f = s.feet
        k.puff(f.x - dx * 4, f.y - dy * 3, { look: 'earth', n: 2, spread: 5, r: 4 })
        k.spray(f.x, f.y - 1, { look: 'earth', n: 5, angle: [rad(s.deg) - 0.5, rad(s.deg) + 0.5], speed: [30, 80], life: [180, 340], drag: 3, flat: true })
      })
    }
    // the stroke goes on down the hall without one
    const l = s.c.lines?.[0]
    const start = { x: was.x + dx * 13, y: was.y + dy * 13 }
    const end = l ? { x: s.mid(l).x + dx * l.len * T, y: s.mid(l).y + dy * l.len * T } : { x: was.x + dx * 3 * T, y: was.y + dy * 3 * T }
    const ms = Math.max(40, dist(start, end) / SPEED)
    k.shot(start, end, { art: 'sword-crescent', look: 'ink', ms, delay: T0, trail: 4, onArrive: () => steel(s, end, rad(s.deg), 5) })
    line(s, start, end, { w: 3, ms: 260, delay: T0 + 30 })
    s.hits().forEach((h) => s.land(h, T0 + Math.min(ms, dist(start, s.hitP(h)) / SPEED), { size: 2, sound: 'hit2' }))
    onHits((st, p) => steel(st, p, rad(st.deg), 5))(s)
  },

  // ------------------------------------------------------------------ the Sword Saint

  /**
   * Iaido: gone, and there — a stroke along the way already drying, a hair of light through everything on it. Nothing
   * has happened yet. Then the blade clicks home in its sheath, and every cut opens at once.
   */
  iaido: (s) => {
    const k = s.kit
    const path = s.c.path ?? []
    const legs = path.length - 1
    if (legs < 1) return void s.landRest(0, 30, { size: 2 })
    const LEG = 70
    const CLICK = legs * LEG + 150
    const p0 = feetOf(path[0])
    k.puff(p0.x, p0.y - 2, { look: 'earth', n: 2, spread: 4, r: 4 })
    k.sfx('whoosh', 0.36, 1.35)
    crossing(s, { ms: LEG, w: 9, dry: 300 })
    for (let i = 0; i < legs; i++) hair(s, s.mid(path[i]), s.mid(path[i + 1]), { hold: Math.max(40, CLICK - i * LEG - 65), delay: i * LEG + 20 })
    s.after(CLICK, () => click(s))
    s.hits().forEach((h, i) => s.land(h, CLICK + 20 + i * 22, { bare: true }))
    onHits((st, p, h, i) => {
      const leg = Math.min(legs - 1, st.c.hits![h].n ?? 0)
      const way = deg(Math.atan2(path[leg + 1].y - path[leg].y, path[leg + 1].x - path[leg].x))
      inkCut(st, p, { size: i === 0 ? 3 : 2, dir: way + (i % 2 ? 90 : -90) + rnd(-18, 18) })
      if (i === 0) (k.stop(60), k.shake(2.2), k.sfx('slash3', 0.42))
      else k.sfx('hit2', 0.26, 1 + i * 0.08)
    })(s)
    s.after(CLICK + 160, () => petals(s, s.me, 3))
  },

  /** Out over, back under: two shallow strokes that close like a swallow's tail, a petal or two where it turned. */
  'swallow-return': (s) => {
    const k = s.kit
    const path = s.c.path ?? []
    const legs = path.length - 1
    const MS = 95
    if (legs < 1) return void s.landRest(0, 40, { size: 2, sound: 'hit2' })
    k.sfx('whoosh', 0.34)
    crossing(s, { ms: MS, stroke: false })
    for (let i = 0; i < legs; i++) {
      const a = s.mid(path[i]), b = s.mid(path[i + 1])
      // the cut out, and the cut back the same way before the first has dried: the two close like a tail
      s.after(i * MS + 15, () => {
        across(s, a, b, 'ink', i % 2 === 1, 330, 100)
        k.sfx('slash', 0.3, 1)
      })
      s.after(i * MS + 125, () => {
        across(s, b, a, 'ink', i % 2 === 1, 330, 100)
        k.sfx('slash', 0.3, 1.25)
      })
      s.after((i + 1) * MS + 110, () => petals(s, b, 2, 0, 6))
    }
    s.hits().forEach((h) => {
      const t = Math.min(legs - 1, s.c.hits![h].n ?? 0) * MS + MS * 0.7
      s.land(h, t, { size: 2, sound: 'hit2' })
      s.after(t + 110, () => inkCut(s, s.hitP(h), { size: 1, dir: s.deg + 90 }))
    })
  },

  /**
   * Two blades of ink stand out to either side of one, drawn out of one's own: and the three cut by turns — more
   * blades than there are hands, the last all three at once.
   */
  'phantom-sword-dance': (s) => {
    const k = s.kit
    const [dx, dy] = s.dv
    const n = Math.max(5, s.cuts)
    const STEP = 78
    const depth = dy < 0 ? standing(s.me.y) - 2 : AIR
    for (const side of [-1, 1]) {
      const q = ahead(s, 0, side * 15)
      line(s, s.me, q, { w: 5, ms: 220 })
      k.show('sword-held', q.x, q.y - 5, { look: 'ink', angle: -90, ms: n * STEP + 160, fade: 140, delay: 60, dy: -3, ease: 'Sine.easeInOut' })
    }
    k.sfx('shimmer', 0.24, 1.4)
    for (let i = 0; i < n; i++) {
      const t = 50 + i * STEP
      const last = i === n - 1
      const side = last ? 0 : (i % 3) - 1
      s.after(t, () => {
        const c = ahead(s, 0, side * 14)
        const sgn = i % 2 ? 1 : -1
        if (last) {
          sweep(s, { r: 32, span: 200, ms: 320 })
          for (const o of [-1, 1]) k.ink(ahead(s, 0, o * 14).x, ahead(s, 0, o * 14).y, { look: 'ink', r: 24, span: 160, dir: s.deg + o * 25, flip: o > 0, ms: 300, delay: 25, depth })
          k.sfx('slash3', 0.42)
        } else {
          k.ink(c.x, c.y, { look: 'ink', r: 20 + (i % 2) * 4, span: 150, dir: s.deg + ((i * 47) % 70) - 35, flip: i % 2 === 1, ms: 250, depth })
          k.sfx('slash', 0.26, 1 + i * 0.06)
        }
        // a stroke thrown across the three cells by a hand that is not there
        line(s, ahead(s, T + rnd(-5, 5), sgn * 28), ahead(s, T + rnd(-5, 5), -sgn * 28), { w: 5, ms: 230 })
        if (side === 0) (k.swing(s.c.who, s.c.dir), k.lunge(s.c.who, dx * (last ? 5 : 2), dy * (last ? 5 : 2)))
      })
      s.landCut(i, t + 40, 0, { size: last ? 2 : 1, sound: last ? 'hit3' : i % 2 ? 'hit2' : 'hit' })
    }
    s.landRest(50 + (n - 1) * STEP + 40, 0, { size: 2 })
    s.after(50 + n * STEP + 80, () => petals(s, ahead(s, T), 3))
  },

  /** The ground drawn short: one line along the floor from here to there, and one is there. */
  'flash-step': (s) => {
    const k = s.kit
    const path = s.c.path ?? []
    const legs = path.length - 1
    if (legs < 1) return void s.landRest(0, 0, { size: 1 })
    const a = feetOf(path[0]), b = feetOf(path[legs])
    const way = Math.atan2(b.y - a.y, b.x - a.x)
    k.puff(a.x, a.y - 3, { look: 'earth', n: 2, r: 4, spread: 4 })
    k.sfx('whoosh', 0.34)
    k.stroke({ x: a.x, y: a.y - 2 }, { x: b.x, y: b.y - 2 }, { look: 'ink', w: 5, ms: 380, depth: GROUND + 0.3 })
    const t = crossing(s, { ms: 60, stroke: false })
    s.after(t, () => {
      k.spray(b.x, b.y - 2, { look: 'earth', n: 7, angle: [way - 0.5, way + 0.5], speed: [40, 110], life: [200, 380], drag: 3, flat: true })
      k.cut(b.x, b.y - 2, { dir: deg(way) + 90, len: 16, look: 'ink', hold: 90 })
      k.shake(0.5)
    })
    s.landRest(t * 0.8, 0, { size: 1 })
  },

  /**
   * Issen: the ink drawn in to the hilt, and still — and the world goes to paper. One stroke the length of the hall;
   * then only a hair of it, hanging. A held breath — and everything the line crossed comes apart.
   */
  issen: (s) => {
    const k = s.kit
    const [dx, dy] = s.dv
    const range = s.c.range ?? 6
    const WIND = 200, CUT = WIND + 190
    // (the one blink a path's last skill is allowed: the page, and one line on it)
    k.dim(0.55, 330, PAPER)
    inkIn(s, hip(s), 12, 'ink', WIND - 20)
    k.recoil(s.c.who, -dx * 2.5, -dy * 2.5)
    k.sfx('charge', 0.3, 1.9)
    s.after(WIND, () => {
      const far = ahead(s, range * T + 10)
      line(s, ahead(s, 3), far, { w: 15, ms: 300 })
      hair(s, ahead(s, 3), far, { hold: CUT - WIND - 60, delay: 15 })
      k.lunge(s.c.who, dx * 8, dy * 8)
      k.swing(s.c.who, s.c.dir)
      k.flash(0xffffff, 0.16, 150)
      k.stop(50)
      k.sfx('sword', 0.5, 1.3)
    })
    for (const h of s.hits()) s.land(h, CUT + depthOf(s, s.c.hits![h]) * 9, { bare: true })
    s.after(CUT, () => {
      // the cut itself, come after its line: the whole lane's width, gone down it faster than the eye
      k.shot(ahead(s, 8), ahead(s, range * T + 6), { art: 'sword-wave', look: 'ink', ms: 120, trail: 3 })
      for (let i = 1; i <= range; i++) {
        const p = row(s, i)
        scar(s, { x: p.x, y: p.y + 5 }, s.deg, 9, 1600, i * 9)
        for (const side of [-1, 1]) {
          const q = row(s, i, side * 0.4)
          const out = Math.atan2(dx * side, -dy * side)
          k.spray(q.x, q.y, { look: 'steel', n: 4, angle: [out - 0.4, out + 0.4], speed: [60, 170], life: [200, 420], drag: 2.4, delay: i * 9 })
        }
      }
      k.shake(s.c.hits?.length ? 3.2 : 1.8, 300)
      k.sfx('slash3', 0.5, 0.85)
      click(s, 1.5)
    })
    onHits((st, p, _h, i) => {
      inkCut(st, p, { size: 3, dir: st.deg + (i % 2 ? 90 : -90) + rnd(-20, 20) })
      if (i === 0) (k.stop(50), k.sfx('hit3', 0.44, 0.9))
    })(s)
    s.after(CUT + 220, () => petals(s, ahead(s, (range * T) / 2), 5, 0, 26))
  },

  /** Still water: the floor under one a mirror, a drop let fall into it, and the water answers in level lines. */
  'mirror-stance': (s) => {
    const k = s.kit
    const dur = (s.c.ticks ?? 40) * 100
    // a breath drawn in, and everything round one goes still
    inkIn(s, s.me, 12, 'ink', 240)
    k.recoil(s.c.who, -s.dv[0], -s.dv[1])
    k.sfx('shimmer', 0.24, 0.8)
    /** Water as the brush draws it: level hairs, going out from a point. */
    const lines = (at: P, n: number, step: number, hold: number) => {
      for (let i = 0; i < n; i++)
        for (const side of i === 0 ? [0] : [-1, 1]) k.cut(at.x + side * i * 2, at.y + side * i * 3, { dir: 0, len: 10 + i * step, look: 'ink', hold, delay: i * 120, depth: GROUND + 0.4 })
    }
    s.after(260, () => {
      const g = s.feet, m = s.me
      // the still water one stands on for as long as the stance holds, and the line of the body over it
      k.decal(g.x, g.y + 1, { look: 'blade', kind: 'mirror', r: 26, ms: dur - 260 })
      footing(s, 'ink', 24, 900)
      k.cut(m.x, m.y - 20, { dir: 90, len: 44, look: 'ink', hold: 220 })
      glint(s, { x: m.x, y: m.y - 12 }, 'steel', 0, 2.4)
      k.flash(0xffffff, 0.07, 200)
      k.sfx('sword', 0.3, 1.5)
    })
    // one drop into it, before one: the water answers and nothing else moves
    const at = (): P => ({ x: s.feet.x + s.dv[0] * 12 + 4, y: s.feet.y + s.dv[1] * 8 })
    k.show('drop', at().x, at().y - 40, { look: 'ink', ms: 240, delay: 320, dy: 38, ease: 'Quad.easeIn', fade: 30 })
    s.after(560, () => {
      const p = at()
      lines(p, 4, 9, 420)
      k.spray(p.x, p.y - 1, { look: 'steel', n: 6, angle: [-PI * 0.7, -PI * 0.3], speed: [30, 80], gravity: 220, life: [200, 380], floor: 2 })
      k.sfx('water', 0.24, 1.5)
    })
    // while it holds, the water answers every breath; as it ends, the line under one is drawn once more
    for (let t = 1300; t < dur - 500; t += 800) s.after(t, () => lines({ x: s.feet.x, y: s.feet.y + 1 }, 3, 13, 380))
    s.after(dur - 300, () => (footing(s, 'ink', 24, 420), petals(s, s.me, 2)))
  },

  /** A cut that leaves the blade and does not stop: a great crescent of ink through everything in its line, the air torn after it. */
  'void-slash': all(
    (s) => {
      const k = s.kit
      sweep(s, { r: 30, span: 190, ms: 320 })
      k.lunge(s.c.who, s.dv[0] * 5, s.dv[1] * 5)
      k.swing(s.c.who, s.c.dir)
      k.sfx('slash3', 0.4, 0.9)
    },
    loose({ art: 'sword-wave', look: 'ink', speed: 0.4, trail: 3, swing: false, sound: false, pow: { size: 2, sound: 'slash2' }, onEnd: (s, end, ms) => s.after(ms, () => (steel(s, end, rad(s.deg), 9), s.kit.shake(1.2))) }),
    (s) => {
      const len = s.c.lines?.[0]?.len ?? 6
      // the air torn after it: a hair the length of its way, and the air peeled back to either side as it passes
      hair(s, ahead(s, 8), ahead(s, len * T + 6), { hold: (len * T) / 0.4 + 140, delay: 60 })
      for (let i = 1; i <= len; i++)
        for (const side of [-1, 1]) line(s, ahead(s, i * T - 4, side * 5), ahead(s, i * T - 20, side * 15), { w: 3, ms: 230, delay: (i * T) / 0.4 + 20 })
      scar(s, { x: ahead(s, T * 1.5).x, y: ahead(s, T * 1.5).y + 9 }, s.deg, 14, 1500, 120)
    },
    onHits((s, p) => steel(s, p, rad(s.deg), 7)),
  ),

  /**
   * Ten Thousand Swords: the world goes to paper; the brush touches the floor all round where they will come home, and
   * every blade one has ever drawn leaves for the sky.
   */
  'ten-thousand-swords': (s) => {
    const k = s.kit
    const f = s.feet, me = s.me
    const r = ((s.c.radius ?? 2) + 0.5) * T
    planted.delete(s.c.who)
    // (the page lasts as long as the rain: the world comes back as the last sword comes down)
    k.dim(0.42, 3300, PAPER)
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * PI * 2
      k.stroke({ x: f.x + Math.cos(a) * r, y: f.y + Math.sin(a) * r * 0.5 }, { x: f.x + Math.cos(a) * (r - 12), y: f.y + Math.sin(a) * (r - 12) * 0.5 }, { look: 'ink', w: 5, ms: 1100, delay: i * 16, depth: GROUND + 0.3 })
    }
    footing(s, 'ink', 22, 1000)
    k.hop(s.c.who, 4, 420)
    k.sfx('sword', 0.4, 0.9)
    k.sfx('shimmer', 0.3)
    // every sword the stance ever held goes up off it, a fan of them
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * PI * 2
      k.shot({ x: me.x + Math.cos(a) * 6, y: me.y - 2 }, { x: me.x + Math.cos(a) * r * 0.9, y: me.y - 150 + Math.sin(a) * 12 }, { art: 'sword-rain', look: 'ink', ms: 250, delay: 50 + i * 20, trail: 4, ease: 'Quad.easeIn' })
      s.after(50 + i * 20, () => i % 4 === 0 && k.sfx('launch', 0.2, 1.2 + i * 0.03))
    }
  },
  'ten-thousand-swords:volley': (s) => {
    const k = s.kit
    const left = s.c.count ?? 1
    const mine = planted.get(s.c.who) ?? []
    planted.set(s.c.who, mine)
    if (left > 1) {
      // a flight of them: each stands in the floor where it fell, until the last flight calls it back (a flight a second)
      const began = performance.now()
      const stay = (left - 1) * 1000 + 260
      fall({
        art: 'sword-rain', look: 'ink', n: 11, height: 132, slant: 6, ms: 120, over: 480, trail: true,
        pow: { size: 1, sound: 'stab' }, sound: 'hit3',
        onGround: (st, p) => {
          // (over the page, as all its ink is: they stand in the order of their rows)
          const img = st.kit.show('sword-rain', p.x, p.y - 8, { look: 'ink', angle: 90 + rnd(-8, 8), ms: Math.max(200, stay - (performance.now() - began)), fade: 120, depth: AIR - 10 + p.y * 0.001 })
          mine.push({ p, img })
          scar(st, { x: p.x, y: p.y + 5 }, rnd(-30, 30), 5, 1100)
          st.kit.spray(p.x, p.y + 4, { look: 'earth', n: 3, angle: [-PI * 0.8, -PI * 0.2], speed: [30, 70], gravity: 200, life: [180, 340], floor: 2 })
        },
      })(s)
      return
    }
    // the last flight is one sword: every blade in the floor leaves it for a point over the middle, they are one there,
    // and it comes down behind where the cast was made
    planted.delete(s.c.who)
    const c = s.cell(s.c.at ?? s.c)
    const r = ((s.c.radius ?? 2) + 0.5) * T
    const high = { x: c.x, y: c.y - 87 }
    const GATHER = 230, HANG = 170, DROP = 90
    const down = GATHER + HANG + DROP
    for (const { p, img } of mine) {
      img.destroy()
      k.shot({ x: p.x, y: p.y - 8 }, { x: high.x + rnd(-3, 3), y: high.y + rnd(-14, 14) }, { art: 'sword-rain', look: 'ink', ms: GATHER - rnd(0, 70), ease: 'Quad.easeIn', trail: 5 })
    }
    k.sfx('shimmer', 0.36, 1.3)
    k.sfx('launch', 0.3, 0.8)
    s.after(GATHER, () => {
      k.show('sword-one', high.x, high.y, { look: 'ink', angle: 90, scale: 0.5, grow: 2, ms: HANG, fade: 1, ease: 'Back.easeOut' })
      glint(s, { x: high.x, y: high.y - 24 }, 'steel', 0, 3)
      k.sfx('sword', 0.44, 0.7)
    })
    s.after(GATHER + HANG, () => k.show('sword-one', high.x, high.y, { look: 'ink', angle: 90, ms: DROP, fade: 1, dy: 62, ease: 'Quad.easeIn' }))
    s.landRest(down, 0, { size: 2, sound: 'stab' })
    s.after(down, () => {
      // it stands behind the one who called it, a moment; the ink of it is thrown out along the floor every way
      k.show('sword-one', c.x, c.y - 25, { look: 'ink', angle: 90, ms: 760, fade: 320, depth: standing(c.y - 1) })
      k.decal(c.x, c.y + 3, { kind: 'crack', look: 'earth', r: 13, ms: 1700 })
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * PI * 2 + 0.3
        k.stroke({ x: c.x + Math.cos(a) * 6, y: c.y + 3 + Math.sin(a) * 4 }, { x: c.x + Math.cos(a) * r, y: c.y + 3 + Math.sin(a) * r * 0.6 }, { look: 'ink', w: 7, ms: 520, depth: GROUND + 0.4 })
      }
      k.spray(c.x, c.y + 3, { look: 'steel', n: 26, angle: [-PI, 0], speed: [60, 190], gravity: 240, life: [260, 560], size: [1, 3], floor: 4 })
      k.spray(c.x, c.y + 3, { look: 'earth', n: 10, angle: [-PI * 0.9, -PI * 0.1], speed: [40, 110], gravity: 260, life: [240, 460], floor: 3 })
      // and a cut thrown down every way off it
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * PI * 2
        k.shot({ x: c.x + Math.cos(a) * 8, y: c.y + 3 + Math.sin(a) * 5 }, { x: c.x + Math.cos(a) * r, y: c.y + 3 + Math.sin(a) * r * 0.62 }, { art: 'sword-crescent', look: 'ink', ms: 190, ease: 'Quad.easeOut', depth: standing(c.y + 3 + Math.sin(a) * r * 0.62) })
      }
      k.flash(0xffffff, 0.12, 150)
      k.shake(4, 320)
      k.stop(55)
      k.sfx('slash3', 0.46, 0.8)
      k.sfx('thud', 0.4, 0.7)
      petals(s, { x: c.x, y: c.y - 10 }, 7, 200, r * 0.8)
    })
  },

  /**
   * Lingering Moon: nothing is seen. A step toward them, a hair of light — and the blade is already home: the click of
   * the guard, and a thin moon left hanging on the one it passed through. The cut has not opened yet.
   */
  'lingering-moon': (s) => {
    const k = s.kit
    const a = s.c.at
    if (!a) return
    const dur = (s.c.ticks ?? 12) * 100
    const foe = (): P => k.chest(a.id, a.x, a.y)
    const p0 = foe(), me = s.me
    const way = Math.atan2(p0.y - me.y, p0.x - me.x)
    const cutDir = deg(way) - 62
    // the draw: the body a step toward them and back, one hair through them, gone before it is seen
    k.lunge(s.c.who, Math.cos(way) * 6, Math.sin(way) * 6)
    k.swing(s.c.who, s.c.dir)
    k.cut(p0.x, p0.y, { dir: cutDir, len: 38, look: 'ink', hold: 10 })
    k.sfx('whoosh', 0.2, 2.2)
    footing(s, 'ink', 16, dur + 150)
    // the blade home — and the moon is there, on them, for as long as the cut waits
    s.after(140, () => click(s))
    hung(s, 'sword-moon', 'ink', dur - 150, foe, { dy: -3, angle: cutDir - 90, delay: 140, fade: 60 })
    s.after(140, () => {
      const p = foe()
      k.spray(p.x, p.y - 2, { look: 'steel', n: 4, speed: [20, 60], drag: 3, life: [160, 300] })
    })
  },
  'lingering-moon:fall': (s) => {
    const k = s.kit
    const a = s.c.at
    const at = a ? k.chest(a.id, a.x, a.y) : s.hitP(0)
    const me = k.chest(s.c.who, s.c.x, s.c.y)
    const way = Math.atan2(at.y - me.y, at.x - me.x)
    const cutDir = deg(way) - 62
    const u = { x: Math.cos(rad(cutDir)), y: Math.sin(rad(cutDir)) }
    const p1 = { x: at.x - u.x * 17, y: at.y - u.y * 17 }, p2 = { x: at.x + u.x * 17, y: at.y + u.y * 17 }
    const OPEN = 130
    // the moon closes: its other half is drawn, the two meet through them — and the cut that was there all along is seen
    across(s, p1, p2, 'ink', false, 300, 110)
    s.after(45, () => across(s, p2, p1, 'ink', false, 300, 110))
    hair(s, { x: at.x - u.x * 24, y: at.y - u.y * 24 }, { x: at.x + u.x * 24, y: at.y + u.y * 24 }, { hold: OPEN - 60, delay: 20 })
    k.sfx('sword', 0.3, 1.9)
    s.landRest(OPEN, 0, { bare: true })
    s.after(OPEN, () => {
      const p = a ? k.chest(a.id, a.x, a.y) : at
      inkCut(s, p, { size: 3, dir: cutDir + 90 })
      for (const side of [0, PI]) k.spray(p.x, p.y, { look: 'blood', n: 9, angle: [rad(cutDir) + side - 0.4, rad(cutDir) + side + 0.4], speed: [60, 170], gravity: 220, life: [260, 520], size: [1, 2], floor: 10 })
      bleed(s, p, 4)
      k.stop(60)
      k.shake(2.4)
      k.sfx('slash3', 0.44, 0.9)
      k.sfx('hit3', 0.34, 0.85)
      petals(s, p, 4, 180, 12)
    })
  },

  /** Kamaitachi: one turn of the wrist, three sickles of wind — each down its own lane, through everything in it, the air closing after. */
  kamaitachi: (s) => {
    const k = s.kit
    const [dx, dy] = s.dv
    const lines = s.c.lines ?? []
    const SPEED = 0.52
    sweep(s, { r: 30, span: 210, ms: 300 })
    k.swing(s.c.who, s.c.dir)
    k.lunge(s.c.who, dx * 4, dy * 4)
    k.sfx('slash3', 0.34, 1.15)
    k.sfx('wind', 0.26, 1.3)
    const hand = ahead(s, 8)
    lines.forEach((l, i) => {
      const t0 = 30 + i * 45
      const lane = s.mid(l)
      // out of the one hand to its own lane, then straight down it
      const fan = { x: lane.x + dx * 15, y: lane.y + dy * 15 }
      const end = { x: lane.x + dx * (l.len * T + 4), y: lane.y + dy * (l.len * T + 4) }
      const t1 = dist(hand, fan) / SPEED, t2 = Math.max(30, dist(fan, end) / SPEED)
      k.shot(hand, fan, { art: 'sword-sickle', look: 'ink', ms: t1, delay: t0 })
      k.shot(fan, end, { art: 'sword-sickle', look: 'ink', ms: t2, delay: t0 + t1, trail: 3, onArrive: () => (steel(s, end, rad(s.deg), 4), k.gust(end.x, end.y, { dir: s.deg + (i === 1 ? -50 : i === 2 ? 50 : 0), len: 22, look: 'wind', ms: 240 })) })
      // the wind it rides, and the air it leaves cut
      k.gust(fan.x, fan.y, { dir: s.deg, len: Math.min(64, l.len * T), look: 'wind', ms: 320, delay: t0 + t1, flip: i === 2 })
      hair(s, fan, end, { hold: 50, delay: t0 + t1 + t2 * 0.6 })
      for (const h of s.hits(l.n ?? i)) s.land(h, t0 + t1 + Math.max(0, dist(fan, s.hitP(h)) / SPEED), { bare: true })
    })
    s.landRest(60, 20, { bare: true })
    onHits((st, p) => {
      inkCut(st, p, { size: 1, dir: st.deg })
      st.kit.gust(p.x, p.y - 4, { dir: st.deg + rnd(-35, 35), len: 18, look: 'wind', ms: 220 })
      st.kit.shake(0.8)
      st.kit.sfx('hit2', 0.24, rnd(1, 1.25))
    })(s)
  },

  /**
   * Setsugekka: three cuts, each a picture of its own. Snow — a level stroke, cold, and flakes come down after it.
   * Moon — the brush taken all the way round them, and the ring stands a breath, pale. Flower — the breath held, then
   * let go: the heavy stroke, and the cut opens as petals.
   */
  setsugekka: (s) => {
    const k = s.kit
    const [dx, dy] = s.dv
    const SNOW = 30, MOON = 250, FLOWER = 590
    const depth = dy < 0 ? standing(s.me.y) - 2 : AIR
    const foe = (): P => (s.c.hits?.length ? s.hitP(0) : ahead(s, T))
    footing(s, 'ink', 18, FLOWER + 300)
    // snow
    s.after(SNOW, () => {
      const m = s.me
      k.ink(m.x, m.y, { look: 'frost', r: 27, span: 150, dir: s.deg - 22, ms: 300, depth })
      k.swing(s.c.who, s.c.dir)
      k.lunge(s.c.who, dx * 3, dy * 3)
      k.sfx('slash', 0.3, 1.35)
      k.sfx('ice', 0.16, 1.5)
    })
    s.landCut(0, SNOW + 50, 0, { bare: true })
    s.after(SNOW + 50, () => {
      const p = foe()
      if (s.hits(0).length) (nick(s, p, 'frost', s.deg + 62, true), k.shake(1), k.sfx('hit2', 0.26, 1.3))
      for (let i = 0; i < 8; i++) k.show('snow', p.x + rnd(-14, 14), p.y - rnd(8, 24), { look: 'frost', ms: rnd(520, 860), dy: rnd(12, 20), dx: rnd(-5, 5), turn: 120, fade: 220, delay: i * 30 })
      k.decal(p.x, p.y + 8, { look: 'frost', kind: 'frost', r: 9, ms: 500 })
    })
    // moon
    s.after(MOON, () => {
      const p = foe()
      k.ink(p.x, p.y - 1, { look: 'steel', r: 19, span: 330, dir: s.deg + 180, flip: true, ms: 400 })
      k.glow(p.x, p.y - 1, { color: 0xe6eef6, r: 17, ms: 320, alpha: 0.4 })
      k.swing(s.c.who, s.c.dir)
      k.lunge(s.c.who, dx * 3, dy * 3)
      k.sfx('slash2', 0.3, 1)
      k.sfx('shimmer', 0.2, 1.5)
    })
    s.landCut(1, MOON + 70, 0, { bare: true })
    s.after(MOON + 70, () => {
      const p = foe()
      if (!s.hits(1).length) return
      k.cut(p.x, p.y, { dir: 0, len: 40, look: 'ink', hold: 150 })
      for (const way of [0, PI]) k.spray(p.x, p.y, { look: 'steel', n: 4, angle: [way - 0.3, way + 0.3], speed: [70, 160], drag: 3, life: [130, 280] })
      k.shake(1.2)
      k.sfx('hit2', 0.28, 1.05)
    })
    // flower: the breath held —
    s.after(MOON + 150, () => {
      k.recoil(s.c.who, -dx * 3, -dy * 3)
      glint(s, hip(s), 'steel', 60, 2.2)
      const h = hip(s)
      for (let i = 0; i < 7; i++) {
        const a = rnd(0, PI * 2)
        k.shot({ x: h.x + Math.cos(a) * 26, y: h.y + Math.sin(a) * 18 }, h, { art: 'petal', look: 'pain', ms: 130, delay: i * 9, ease: 'Quad.easeIn' })
      }
    })
    // — and let go
    s.after(FLOWER, () => {
      const m = s.me
      k.ink(m.x, m.y, { look: 'pain', r: 34, span: 200, dir: s.deg + 12, ms: 340, depth })
      k.ink(m.x, m.y, { look: 'pain', r: 40, span: 200, dir: s.deg - 12, flip: true, ms: 360, delay: 45, depth })
      k.swing(s.c.who, s.c.dir)
      k.lunge(s.c.who, dx * 7, dy * 7)
      k.sfx('cleave', 0.46, 0.95)
    })
    s.landCut(2, FLOWER + 60, 0, { bare: true })
    s.landRest(FLOWER + 60, 0, { bare: true })
    s.after(FLOWER + 60, () => {
      const p = foe()
      if (s.hits(2).length) {
        inkCut(s, p, { size: 3, dir: s.deg })
        k.stop(60)
        k.shake(2.6)
        k.sfx('hit3', 0.4, 0.85)
      }
      // the cut opens as a flower: petals thrown out of it every way, and let fall
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * PI * 2 + rnd(-0.2, 0.2), d = rnd(14, 30)
        k.show('petal', p.x, p.y - 2, { look: 'pain', ms: rnd(420, 700), dx: Math.cos(a) * d, dy: Math.sin(a) * d * 0.7 + 6, turn: rnd(-260, 260), fade: 220, ease: 'Cubic.easeOut' })
      }
      petals(s, p, 6, 260, 18)
    })
  },

  // ------------------------------------------------------------------ the Sacrificer

  /** One's own palm opened: the blood falls, the floor under one drinks it, and it comes back up into the body as strength. */
  'blood-offering': (s) => {
    const k = s.kit
    const f = s.feet, me = s.me
    price(s, 1.5)
    bleed(s, me, 5)
    k.decal(f.x, f.y + 1, { look: 'blood', kind: 'pool', r: 11, ms: 1500, delay: 220 })
    footing(s, 'gore', 18, 820, 240)
    s.after(420, () => {
      const g = s.feet, m = s.me
      // what the floor drank is drawn back up out of it: drops of it risen into the one who bled, one stroke of it up the body
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * PI * 2
        k.shot({ x: g.x + Math.cos(a) * 11, y: g.y + 1 + Math.sin(a) * 4 }, { x: m.x + rnd(-2, 2), y: m.y - 4 + rnd(-3, 3) }, { art: 'drop', look: 'blood', ms: 230, delay: i * 28, trail: 5, ease: 'Quad.easeIn' })
      }
      k.stroke({ x: g.x, y: g.y + 1 }, { x: m.x, y: g.y - 39 }, { look: 'gore', w: 7, ms: 360, delay: 140, depth: standing(m.y) - 2 })
      k.spray(g.x, g.y - 2, { look: 'blood', n: 10, angle: [-PI * 0.75, -PI * 0.25], speed: [30, 80], gravity: -60, life: [300, 560], spread: 8 })
      s.after(240, () => (k.tint(s.c.who, 0xff4a5e, 110), glint(s, { x: s.me.x, y: s.me.y - 5 }, 'gore', 0, 2.2)))
      k.sfx('magic2', 0.3, 0.8)
    })
  },

  /** Round twice, and what the edge takes it throws: blood off it in a spiral, falling where it will. */
  'crimson-whirl': (s) => {
    const k = s.kit
    const turns = Math.max(2, s.cuts)
    for (let i = 0; i < turns; i++) {
      const t = i * 150
      s.after(t, () => {
        const f = s.feet, me = s.me
        sweep(s, { look: 'gore', r: 28 + i * 4, round: true, flip: i % 2 === 1, lean: i * 160, ms: 320 })
        k.swing(s.c.who, s.c.dir)
        k.hop(s.c.who, 2, 130)
        k.sfx('slash3', 0.32, rnd(0.9, 1.1))
        for (let j = 0; j < 9; j++) {
          const a = (j / 9) * PI * 2 + i * 0.35
          k.spray(me.x + Math.cos(a) * 16, me.y + Math.sin(a) * 9, { look: 'blood', n: 2, angle: [a + PI / 2 - 0.35, a + PI / 2 + 0.35], speed: [60, 150], gravity: 180, life: [240, 460], size: [1, 2], floor: 12 })
        }
        for (let j = 0; j < 3; j++) {
          const a = rnd(0, PI * 2), d = rnd(20, 34)
          k.decal(f.x + Math.cos(a) * d, f.y + Math.sin(a) * d * 0.55, { look: 'blood', kind: 'pool', r: 3 + Math.round(rnd(0, 2)), ms: 1300, delay: 220 })
        }
      })
      s.landCut(i, t + 60, 0, { size: 1, look: 'gore', sound: 'hit2' })
    }
    s.landRest(60, 0, { size: 1, look: 'gore', sound: 'hit2' })
    onHits((st, p) => bleed(st, p, 3))(s)
  },

  /** The blade fed from one's own veins, and then one cut with everything behind it. */
  'rending-sacrifice': (s) => {
    const k = s.kit
    const [dx, dy] = s.dv
    const WIND = 150
    price(s)
    const edge = ahead(s, 7)
    for (let i = 0; i < 6; i++) k.shot({ x: s.me.x + rnd(-4, 4), y: s.me.y + rnd(-3, 4) }, edge, { art: 'drop', look: 'blood', ms: WIND - 40, delay: i * 12, trail: 6 })
    glint(s, edge, 'gore', WIND - 70)
    s.after(WIND, () => {
      k.lunge(s.c.who, dx * 7, dy * 7)
      k.swing(s.c.who, s.c.dir)
      sweep(s, { look: 'gore', r: 34, span: 200, ms: 330 })
      sweep(s, { look: 'gore', r: 40, span: 200, flip: true, delay: 45, ms: 350 })
      const c = ahead(s, 14)
      k.spray(c.x, c.y, { look: 'blood', n: 22, angle: [rad(s.deg) - 1.1, rad(s.deg) + 1.1], speed: [70, 200], gravity: 220, life: [300, 620], size: [1, 3], floor: 12 })
      k.sfx('cleave', 0.5, 0.9)
    })
    s.landRest(WIND + 50, 0, { size: 3, look: 'gore', sound: 'hit3' })
    onHits((st, p) => bleed(st, p, 4))(s)
  },

  /** The heart, twice — a cut opens on the body at each beat — and then it does not slow: red goes up off one in strokes. */
  frenzy: (s) => {
    const k = s.kit
    for (const [t, len] of [[0, 12], [170, 18]] as const)
      s.after(t, () => {
        const me = s.me
        k.cut(me.x, me.y - 1, { dir: t ? -28 : 24, len, look: 'gore', hold: 80 })
        k.spray(me.x, me.y, { look: 'blood', n: t ? 9 : 5, speed: [40, 110], gravity: 220, life: [220, 420], floor: 10 })
        k.tint(s.c.who, 0xff4a6a, 60)
        k.recoil(s.c.who, rnd(-2.5, 2.5), rnd(-1, 1))
        k.sfx('thud', 0.3, t ? 1.5 : 1.3)
      })
    footing(s, 'gore', 16, 700, 170)
    s.after(340, () => {
      const f = s.feet, me = s.me
      // three strokes of it stood up behind one like hackles, the middle the tallest
      for (const [side, h, d] of [[-1, 28, 50], [0, 40, 0], [1, 28, 100]] as const)
        k.stroke({ x: me.x + side * 6, y: me.y + 8 }, { x: me.x + side * 11, y: me.y + 8 - h }, { look: 'gore', w: 9, ms: 380, delay: d, depth: standing(me.y) - 2 })
      k.spray(f.x, f.y - 2, { look: 'blood', n: 14, angle: [-PI * 0.9, -PI * 0.1], speed: [40, 110], gravity: -60, life: [300, 600], spread: 8 })
      k.tint(s.c.who, 0xff4a6a, 90)
      k.recoil(s.c.who, rnd(-2, 2), 0)
      k.shake(1.2)
      k.sfx('howl', 0.3, 1.6)
    })
  },

  /**
   * The Sixth Suffering: the Five stand round one as nails, points in, and each is driven home. Then the one past them
   * shows itself overhead, and comes down — and what gets up is not quite what knelt.
   */
  'sixth-suffering': (s) => {
    const k = s.kit
    const R = 30
    const T6 = 120 + 5 * 110 + 170
    footing(s, 'gore', 22, T6 + 400)
    k.sfx('toll', 0.45, 0.7)
    for (let i = 0; i < 5; i++) {
      const a = -PI / 2 + ((i + 0.5) / 5) * PI * 2
      const t = 120 + i * 110
      const from = (): P => ({ x: s.me.x + Math.cos(a) * R, y: s.me.y + Math.sin(a) * R * 0.75 })
      const p0 = from()
      k.show('sword-nail', p0.x, p0.y, { look: 'gore', angle: deg(a) + 180, ms: t - i * 30, fade: 20, delay: i * 30, dx: Math.cos(a) * 3, dy: Math.sin(a) * 2 })
      s.after(t, () =>
        k.shot(from(), s.me, {
          art: 'sword-nail', look: 'gore', ms: 80,
          onArrive: () => {
            const m = s.me
            k.cut(m.x, m.y, { dir: deg(a) + 90, len: 15, look: 'gore', hold: 70 })
            k.spray(m.x, m.y, { look: 'blood', n: 7, angle: [a + PI - 0.5, a + PI + 0.5], speed: [50, 130], gravity: 200, life: [240, 460], floor: 10 })
            k.recoil(s.c.who, -Math.cos(a) * 2.5, -Math.sin(a) * 2)
            k.tint(s.c.who, 0xff4a6a, 50)
            k.shake(1.2)
            k.sfx('stab', 0.34, 0.9 + i * 0.06)
          },
        }),
      )
    }
    s.after(T6 - 280, () => {
      const m = s.me
      k.show('sword-nail', m.x, m.y - 46, { look: 'gore', angle: 90, scale: 2, ms: 280, dy: 5, fade: 20 })
      k.sfx('charge', 0.3, 0.7)
    })
    s.after(T6, () => {
      const m0 = s.me
      k.shot({ x: m0.x, y: m0.y - 40 }, m0, {
        art: 'sword-nail', look: 'gore', ms: 70, scale: 2,
        onArrive: () => {
          const m = s.me, f = s.feet
          k.stop(50)
          k.flash(0xd02a52, 0.16, 260)
          // everything one bore, out of the body every way at once
          for (let i = 0; i < 12; i++) {
            const a = (i / 12) * PI * 2 + 0.26
            k.stroke({ x: m.x + Math.cos(a) * 5, y: m.y + Math.sin(a) * 4 }, { x: m.x + Math.cos(a) * 41, y: m.y + Math.sin(a) * 30 }, { look: 'gore', w: i % 2 ? 5 : 9, ms: 380, delay: (i % 3) * 20 })
          }
          k.spray(m.x, m.y, { look: 'blood', n: 28, speed: [60, 190], gravity: 200, life: [340, 700], size: [1, 3], floor: 12 })
          k.hop(s.c.who, 7, 420)
          k.tint(s.c.who, 0xff4a6a, 140)
          // the five it was nailed by stand on in the floor at their places
          for (let i = 0; i < 5; i++) {
            const a = -PI / 2 + ((i + 0.5) / 5) * PI * 2
            const q = { x: f.x + Math.cos(a) * 24, y: f.y + Math.sin(a) * 12 + 2 }
            k.show('sword-nail', q.x, q.y - 6, { look: 'gore', angle: 90, ms: 1100, fade: 300, delay: 60 + i * 50, depth: standing(q.y) })
            k.decal(q.x, q.y + 1, { look: 'blood', kind: 'pool', r: 4, ms: 1200, delay: 60 + i * 50 })
          }
          k.shake(2.4, 300)
          k.sfx('blast', 0.46, 0.8)
          k.sfx('howl', 0.3, 0.7)
        },
      })
    })
    for (let j = 0; j < 6; j++) s.after(T6 + 220 + j * 150, () => k.spray(s.feet.x, s.feet.y - 2, { look: 'blood', n: 4, angle: [-PI * 0.75, -PI * 0.25], speed: [30, 80], gravity: -50, life: [400, 800], spread: 8 }))
  },

  /** The blade held up and fed: steel going red as it drinks, then back in the hand. */
  'flesh-for-blade': (s) => {
    const k = s.kit
    const me = s.me
    price(s)
    footing(s, 'gore', 16, 760, 200)
    const b = raised(s, 'ink', 300)
    for (let i = 0; i < 7; i++) k.shot({ x: me.x + rnd(-4, 4), y: me.y + rnd(-2, 4) }, lerp(b.hilt, b.tip, i / 6), { art: 'drop', look: 'blood', ms: 190, delay: 40 + i * 28 })
    s.after(240, () => {
      const red = raised(s, 'gore', 560)
      const mid = lerp(red.hilt, red.tip, 0.5)
      glint(s, red.tip, 'gore', 0, 2.2)
      k.cut(mid.x, mid.y, { dir: -90 + (s.dv[0] !== 0 ? s.dv[0] : 1) * 14, len: 24, look: 'gore', hold: 200 })
      k.sfx('sword', 0.3, 0.8)
      s.after(480, () => k.spray(mid.x, mid.y, { look: 'blood', n: 12, speed: [10, 40], gravity: 70, life: [400, 800], spread: 6 }))
    })
  },

  /** What one bears, sent out: it leaves the body every way, and reaches each of them as a vein of red through the air. */
  'pain-spread': (s) => {
    const k = s.kit
    const WIND = 90, SPEED = 0.34
    price(s, 1.5)
    s.after(WIND, () => {
      const m = s.me
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * PI * 2 + rnd(-0.15, 0.15)
        k.stroke({ x: m.x + Math.cos(a) * 5, y: m.y + Math.sin(a) * 4 }, { x: m.x + Math.cos(a) * 29, y: m.y + Math.sin(a) * 22 }, { look: 'gore', w: 5, ms: 300 })
      }
      k.spray(m.x, m.y, { look: 'blood', n: 14, speed: [50, 140], gravity: 160, life: [260, 520], floor: 12 })
      k.shake(1.6)
      k.sfx('magic2', 0.3, 0.7)
      k.sfx('hit3', 0.24, 0.7)
    })
    const from = s.me
    for (const h of s.hits()) {
      const t = WIND + dist(from, s.hitP(h)) / SPEED
      s.land(h, t, { bare: true })
      s.after(Math.max(0, t - 90), () => k.stroke(s.me, s.hitP(h), { look: 'gore', w: 5, ms: 280 }))
    }
    onHits((st, p) => {
      inkCut(st, p, { look: 'gore', size: 2 })
      st.kit.shake(1.2)
      st.kit.sfx('hit2', 0.3, rnd(0.9, 1.1))
      bleed(st, p, 3)
    })(s)
  },

  /**
   * The Final Offering: the world goes to paper; everything one has left goes up out of the body into a blade of blood
   * stood over the head — and it comes down the length of the hall, the floor opening under it row by row. What was
   * spent rains after.
   */
  'final-offering': (s) => {
    const k = s.kit
    const [dx, dy] = s.dv
    const range = s.c.range ?? 5
    const WIND = 430, ROW = 42
    k.dim(0.55, WIND + range * ROW + 500, PAPER)
    price(s, 2)
    k.sfx('toll', 0.4, 0.6)
    k.sfx('charge', 0.34, 0.7)
    footing(s, 'gore', 20, WIND + 300)
    k.hop(s.c.who, 5, WIND)
    const me = s.me
    for (let i = 0; i < 14; i++) k.shot({ x: me.x + rnd(-5, 5), y: me.y + rnd(-3, 5) }, { x: me.x + rnd(-2, 2), y: me.y - rnd(16, 52) }, { art: 'drop', look: 'blood', ms: rnd(170, 290), delay: i * 22 })
    // the blade of it, growing
    k.show('sword-offering', me.x, me.y - 6, { look: 'gore', angle: -90, originX: 0, scale: 0.3, grow: 1 / 0.3, ms: WIND + 30, fade: 30, ease: 'Quad.easeIn' })
    s.after(WIND, () => {
      k.lunge(s.c.who, dx * 8, dy * 8)
      k.swing(s.c.who, s.c.dir)
      sweep(s, { look: 'gore', r: 40, span: 200, ms: 360, over: true })
      sweep(s, { look: 'gore', r: 48, span: 200, flip: true, delay: 50, ms: 380, over: true })
      // the stroke itself, the length of the hall; then a hair of it, until the last row has opened
      line(s, ahead(s, 5), ahead(s, range * T + 10), { look: 'gore', w: 15, ms: 420 })
      hair(s, ahead(s, 5), ahead(s, range * T + 10), { look: 'gore', hold: range * ROW + 120, delay: 50 })
      k.flash(0xd02a52, 0.16, 220)
      k.stop(90)
      k.shake(4, 380)
      k.sfx('cleave', 0.55, 0.7)
      k.sfx('blast', 0.4, 0.8)
    })
    for (let i = 1; i <= range; i++)
      s.after(WIND + 40 + i * ROW, () => {
        const p = row(s, i)
        scar(s, { x: p.x, y: p.y + 4 }, s.deg, 11, 1800)
        k.decal(p.x, p.y + 3, { look: 'earth', kind: 'crack', r: 12, ms: 1800 })
        k.decal(p.x + rnd(-8, 8), p.y + 3, { look: 'blood', kind: 'pool', r: 7, ms: 1800 })
        // thrown up either side of the line (the line itself is left clear: who stands on it is seen struck)
        for (const side of [-1, 1]) {
          const q = row(s, i, side * 0.75)
          const out = Math.atan2(dx * side, -dy * side)
          k.stroke({ x: q.x, y: q.y + 6 }, { x: q.x + Math.cos(out) * 5, y: q.y - 18 - (i % 2) * 8 }, { look: 'gore', w: 7, ms: 340 })
          k.spray(q.x, q.y, { look: 'blood', n: 7, angle: [out - 0.9, out + 0.9], speed: [60, 170], gravity: 260, life: [300, 620], size: [1, 3], floor: 8 })
        }
        k.shake(1.4)
        if (i % 2) k.sfx('boom', 0.26, 0.8 + i * 0.05)
      })
    for (const h of s.hits()) s.land(h, WIND + 40 + depthOf(s, s.c.hits![h]) * ROW, { size: 3, look: 'gore', sound: 'hit3' })
    onHits((st, p) => bleed(st, p, 4))(s)
    s.after(WIND + 40 + range * ROW + 120, () => {
      k.recoil(s.c.who, -dx * 3, -dy * 3)
      for (let i = 0; i < 16; i++) {
        const q = row(s, rnd(0.5, range), rnd(-1.2, 1.2))
        k.show('drop', q.x, q.y - 44, { look: 'blood', dy: 44, ms: rnd(300, 480), delay: i * 28, ease: 'Quad.easeIn', fade: 50 })
      }
    })
  },

  /**
   * Blood Lance: one's own blood drawn off the body to the hand, and it is a lance — then the whole hall's length of it
   * at once. What it took runs back along the line (the hand's `mend`).
   */
  'blood-lance': (s) => {
    const k = s.kit
    const [dx, dy] = s.dv
    const len = (s.c.lines?.[0]?.len ?? s.c.range ?? 5) * T
    const WIND = 190
    price(s, 1.2)
    footing(s, 'gore', 16, WIND + 420)
    const grip = ahead(s, 5)
    for (let i = 0; i < 9; i++) k.shot({ x: s.me.x + rnd(-5, 5), y: s.me.y + rnd(-4, 5) }, { x: grip.x + dx * rnd(0, 16), y: grip.y + dy * rnd(0, 16) }, { art: 'drop', look: 'blood', ms: WIND - 70, delay: i * 12, trail: 5 })
    // the lance, growing out of the hand
    k.show('sword-lance', grip.x, grip.y, { look: 'gore', angle: s.deg, originX: 0, scale: 0.25, grow: 4, ms: WIND + 10, fade: 20, ease: 'Quad.easeIn', depth: dy < 0 ? standing(s.me.y) - 2 : AIR })
    k.sfx('charge', 0.26, 1.4)
    s.after(WIND, () => {
      const a = ahead(s, 6), b = ahead(s, len + 10)
      k.lunge(s.c.who, dx * 8, dy * 8)
      k.swing(s.c.who, s.c.dir)
      k.shot(ahead(s, 24), ahead(s, len - 6), { art: 'sword-lance', look: 'gore', ms: 80 })
      line(s, a, b, { look: 'gore', w: 11, ms: 400 })
      hair(s, a, b, { look: 'gore', hold: 150, delay: 30 })
      for (const side of [-1, 1]) line(s, ahead(s, 12, side * 3), ahead(s, len * 0.72, side * 9), { look: 'gore', w: 3, ms: 250, delay: 30 })
      k.spray(b.x, b.y, { look: 'blood', n: 14, angle: [rad(s.deg) - 0.6, rad(s.deg) + 0.6], speed: [60, 180], gravity: 220, life: [260, 520], size: [1, 3], floor: 10 })
      k.shake(1.6)
      k.sfx('stab', 0.44, 0.85)
    })
    s.hits().forEach((h) => s.land(h, WIND + 20 + depthOf(s, s.c.hits![h]) * 14, { bare: true }))
    onHits((st, p, _h, i) => {
      inkCut(st, p, { look: 'gore', size: 2, dir: st.deg + 90 })
      bleed(st, p, 3)
      st.kit.shake(1.2)
      if (i === 0) (st.kit.stop(40), st.kit.sfx('hit3', 0.36, 0.9))
    })(s)
    // what is left of it lets go, and falls
    s.after(WIND + 320, () => {
      for (let i = 0; i < 9; i++) {
        const q = ahead(s, rnd(8, len))
        k.show('drop', q.x + rnd(-3, 3), q.y - 2, { look: 'blood', dy: rnd(8, 14), ms: rnd(260, 420), delay: i * 30, ease: 'Quad.easeIn', fade: 60 })
      }
    })
  },

  /**
   * Exsanguinate: the blade held up, and their blood comes to it — a thread out of every one that bleeds, drawn tight.
   * Then the threads are pulled.
   */
  exsanguinate: (s) => {
    const k = s.kit
    const [dx, dy] = s.dv
    const hits = s.hits()
    const drained = hits.filter((h) => (s.c.hits![h].n ?? 0) === 1)
    if (!drained.length) {
      // none of them bleeds: a plain cut on the one in reach
      sweep(s, { look: 'gore', r: 24, span: 170, ms: 300 })
      k.swing(s.c.who, s.c.dir)
      k.lunge(s.c.who, dx * 4, dy * 4)
      k.sfx('slash', 0.32, 0.9)
      s.landRest(50, 0, { size: 1, look: 'gore', sound: 'hit2' })
      return
    }
    const PULL = 260
    const b = raised(s, 'gore', PULL + 460)
    footing(s, 'gore', 18, PULL + 520)
    k.recoil(s.c.who, 0, 1.5)
    k.sfx('magic2', 0.3, 0.6)
    drained.forEach((h, i) => {
      const t = 30 + i * 40
      const p = s.hitP(h)
      // the thread: out of the wound, to the point of the blade
      k.stroke(p, b.tip, { look: 'gore', w: 5, ms: PULL + 220 - t, delay: t })
      for (let j = 0; j < 7; j++) k.shot({ x: p.x + rnd(-3, 3), y: p.y + rnd(-3, 3) }, { x: b.tip.x + rnd(-2, 2), y: b.tip.y + rnd(-2, 2) }, { art: 'drop', look: 'blood', ms: 200, delay: t + 30 + j * 26, trail: 4, ease: 'Quad.easeIn' })
      s.after(t, () => {
        k.cut(p.x, p.y, { dir: rnd(-30, 30), len: 14, look: 'gore', hold: Math.max(40, PULL - t - 60) })
        k.tint(s.c.hits![h].id, 0xff4a5e, 60)
      })
      s.land(h, PULL + i * 35, { bare: true })
    })
    for (const h of hits) if (!drained.includes(h)) s.land(h, PULL, { size: 1, look: 'gore' })
    onHits((st, p, h, i) => {
      if (!drained.includes(h)) return
      // pulled: everything it had left, torn out toward the blade
      const way = Math.atan2(b.tip.y - p.y, b.tip.x - p.x)
      inkCut(st, p, { look: 'gore', size: 2, dir: deg(way) })
      st.kit.spray(p.x, p.y, { look: 'blood', n: 12, angle: [way - 0.5, way + 0.5], speed: [70, 190], gravity: 200, life: [260, 520], size: [1, 3], floor: 10 })
      st.kit.decal(p.x, p.y + 8, { look: 'blood', kind: 'pool', r: 6, ms: 900 })
      st.kit.shake(1.3)
      st.kit.sfx('hit3', 0.3, rnd(0.8, 1))
      if (i === 0) st.kit.stop(40)
    })(s)
    // the blade has drunk
    s.after(PULL + drained.length * 35 + 90, () => {
      glint(s, b.tip, 'gore', 0, 2.6)
      const mid = lerp(b.hilt, b.tip, 0.5)
      k.spray(mid.x, mid.y, { look: 'blood', n: 10, speed: [10, 40], gravity: 80, life: [380, 760], spread: 6 })
      k.sfx('sword', 0.28, 0.7)
    })
  },

  /**
   * Blood Moon: what one pays goes up — out of the body, into a red moon stood over one's head. While it hangs the floor
   * round one is its ground, and blades of blood come down out of it, flight after flight.
   */
  'blood-moon': (s) => {
    const k = s.kit
    const c = s.cell(s.c.at ?? s.c)
    const r = ((s.c.radius ?? 2) + 0.5) * T
    const n = s.c.count ?? 4
    const RISE = 240, FULL = 660
    const dur = n * 1000 + 650
    const high = moonOver(c)
    k.dim(0.3, dur - 420, 0x1c0408)
    price(s, 2)
    footing(s, 'gore', 20, 900)
    k.hop(s.c.who, 4, 380)
    k.sfx('toll', 0.4, 0.55)
    k.sfx('charge', 0.3, 0.6)
    const me = s.me
    for (let i = 0; i < 16; i++) k.shot({ x: me.x + rnd(-5, 5), y: me.y + rnd(-4, 5) }, { x: high.x + rnd(-6, 6), y: high.y + rnd(-6, 6) }, { art: 'drop', look: 'blood', ms: rnd(260, 380), delay: i * 20, trail: 4, ease: 'Quad.easeIn' })
    k.stroke({ x: me.x, y: me.y - 8 }, { x: high.x, y: high.y + 10 }, { look: 'gore', w: 7, ms: 420, delay: 60 })
    // the moon: it swells out of what was sent up, and hangs for as long as it rains
    k.show('sword-bloodmoon', high.x, high.y, { look: 'gore', scale: 0.2, grow: 5, ms: FULL - RISE, delay: RISE, fade: 1, ease: 'Back.easeOut' })
    k.show('sword-bloodmoon', high.x, high.y, { look: 'gore', ms: dur - FULL, delay: FULL, fade: 420, dy: 3, ease: 'Sine.easeInOut' })
    s.after(FULL, () => {
      k.ring(high.x, high.y, { look: 'gore', r: 24, air: true, ms: 320 })
      k.shake(1.6)
      k.sfx('magic2', 0.3, 0.5)
    })
    // its ground: marked on the floor round one
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * PI * 2
      k.stroke({ x: c.x + Math.cos(a) * r, y: c.y + Math.sin(a) * r * 0.8 }, { x: c.x + Math.cos(a) * (r - 11), y: c.y + Math.sin(a) * (r - 11) * 0.8 }, { look: 'gore', w: 5, ms: 1300, delay: RISE + i * 14, depth: GROUND + 0.3 })
    }
    k.decal(c.x, c.y + 4, { look: 'blood', kind: 'pool', r: 11, ms: 1500, delay: 280 })
    // while it hangs, it drips
    for (let t = 900; t < dur - 600; t += 300) s.after(t, () => k.show('drop', high.x + rnd(-10, 10), high.y + 13, { look: 'blood', dy: rnd(16, 26), ms: rnd(320, 460), ease: 'Quad.easeIn', fade: 80 }))
  },
  'blood-moon:volley': (s) => {
    const k = s.kit
    const c = s.cell(s.c.at ?? s.c)
    const high = moonOver(c)
    const cells = s.c.cells ?? []
    const last = (s.c.count ?? 1) <= 1
    // (the first flight waits for the moon to be full)
    const T0 = (s.c.n ?? 0) === 0 ? 700 : 0
    const FALL = 130, over = 420
    // a flight of blades out of the moon: one on every foe on its ground, the rest about the floor
    const spots: { p: P; t: number; hit?: number }[] = (s.c.hits ?? []).map((h, i) => ({ p: s.mid(h), t: T0 + rnd(0, over * 0.5), hit: i }))
    const taken = new Set((s.c.hits ?? []).map((h) => `${h.x},${h.y}`))
    const free = cells.filter((q) => !taken.has(`${q.x},${q.y}`))
    for (let i = spots.length; i < 8 && free.length; i++) {
      const q = s.cell(free.splice(Math.floor(Math.random() * free.length), 1)[0])
      spots.push({ p: { x: q.x + rnd(-4, 4), y: q.y + rnd(-3, 3) }, t: T0 + rnd(0, over) })
    }
    s.after(T0, () => {
      k.ring(high.x, high.y, { look: 'gore', r: 21, air: true, ms: 260 })
      k.sfx('whoosh', 0.22, 0.7)
    })
    let said = 0
    for (const sp of spots) {
      k.shot({ x: high.x + rnd(-9, 9), y: high.y + rnd(-4, 8) }, sp.p, { art: 'sword-nail', look: 'gore', ms: FALL, delay: sp.t, trail: 3, ease: 'Quad.easeIn' })
      if (sp.hit !== undefined) s.land(sp.hit, sp.t + FALL, { bare: true })
      s.after(sp.t + FALL, () => {
        // where it lands, a cut: a short stroke of blood, drops, a stain that stays a while
        const dir = rnd(0, 360)
        const struck = sp.hit !== undefined
        k.ink(sp.p.x - Math.cos(rad(dir)) * 8, sp.p.y - Math.sin(rad(dir)) * 8, { look: 'gore', r: struck ? 12 : 9, span: 130, dir, flip: Math.random() < 0.5, ms: 240 })
        k.spray(sp.p.x, sp.p.y, { look: 'blood', n: struck ? 7 : 3, angle: [-PI * 0.9, -PI * 0.1], speed: [40, 110], gravity: 240, life: [200, 420], floor: 8 })
        k.decal(sp.p.x, sp.p.y + 5, { look: 'blood', kind: 'pool', r: 3 + Math.round(rnd(0, 2)), ms: 700 })
        if (struck) {
          k.cut(sp.p.x, sp.p.y, { dir: dir + 90, len: 22, look: 'gore', hold: 70 })
          bleed(s, sp.p, 2)
          k.shake(0.9)
        }
        const now = performance.now()
        if (now - said > 80) ((said = now), k.sfx(struck ? 'hit2' : 'stab', 0.22, rnd(0.8, 1.1)))
      })
    }
    s.landRest(T0 + over * 0.5 + FALL, 30, { bare: true })
    // the last flight spends it: what is left of the moon comes down as rain
    if (last) s.after(T0 + over + FALL + 120, () => {
      for (let i = 0; i < 16; i++) k.show('drop', high.x + rnd(-13, 13), high.y + rnd(-8, 10), { look: 'blood', dy: rnd(40, 72), ms: rnd(360, 560), delay: i * 22, ease: 'Quad.easeIn', fade: 80 })
    })
  },

  // ------------------------------------------------------------------ the Spellblade

  /** Fire laid on the blade: it runs up the steel from the hilt, and the steel keeps it. */
  'flame-enchant': (s) => {
    const k = s.kit
    raised(s, 'ink', 240)
    footing(s, 'fire', 16, 760, 140)
    s.after(140, () => {
      const b = raised(s, 'fire', 460)
      for (let i = 0; i <= 4; i++) {
        const p = lerp(b.hilt, b.tip, i / 4)
        k.flame(p.x, p.y + 4, { look: 'fire', h: 9, ms: 400, delay: i * 45, depth: AIR })
      }
      glint(s, b.tip, 'fire', 200, 2.2)
      k.spray(b.tip.x, b.tip.y, { look: 'fire', n: 12, angle: [-PI * 0.75, -PI * 0.25], speed: [20, 60], gravity: -50, life: [400, 800], spread: 5, delay: 120 })
      k.sfx('flame', 0.36)
    })
    flourish(s, 'fire', 560)
  },

  /** Ice laid on the blade: it creeps up the steel, flakes fall off the edge, the floor rimes under one's feet. */
  'frost-enchant': (s) => {
    const k = s.kit
    const f = s.feet
    raised(s, 'ink', 240)
    footing(s, 'frost', 16, 760, 140)
    k.decal(f.x, f.y + 1, { look: 'frost', kind: 'frost', r: 14, ms: 1300, delay: 140 })
    s.after(140, () => {
      const b = raised(s, 'frost', 460)
      for (let i = 0; i <= 4; i++) {
        const p = lerp(b.hilt, b.tip, i / 4)
        k.show('snow', p.x, p.y, { look: 'frost', ms: 560, delay: i * 45, dy: 12, dx: rnd(-6, 6), turn: 90, fade: 220 })
      }
      glint(s, b.tip, 'frost', 240, 2.2)
      const g = s.feet
      for (const side of [-1, 1]) k.spike(g.x + side * 15, g.y + 3, { look: 'frost', h: 9, w: 7, delay: 60, hold: 340, flipX: side > 0 })
      k.sfx('ice', 0.34)
    })
    flourish(s, 'frost', 560)
  },

  /** Lightning taken on the raised blade — and it does not leave: it crawls on the steel and the hand. */
  'thunder-enchant': (s) => {
    const k = s.kit
    raised(s, 'ink', 220)
    footing(s, 'storm', 16, 760, 120)
    s.after(120, () => {
      const b = raised(s, 'storm', 460)
      // (it leaps to the point from the air just over it: a blade's lightning is on the blade, not out of the sky)
      k.bolt({ x: b.tip.x + rnd(-6, 6), y: b.tip.y - 26 }, b.tip, { look: 'storm', forks: 2, w: 2, ms: 180 })
      k.bolt(b.tip, b.hilt, { look: 'storm', forks: 0, w: 1, ms: 220, jag: 3, delay: 60 })
      k.flash(0xe0f0ff, 0.1, 120)
      glint(s, b.tip, 'storm', 0, 2.4)
      k.shake(1.4)
      k.sfx('thunder', 0.34, 1.25)
      for (let i = 0; i < 4; i++)
        s.after(110 + i * 110, () => {
          const m = s.me
          const a = { x: m.x + rnd(-9, 9), y: m.y + rnd(-14, 6) }, c = { x: m.x + rnd(-9, 9), y: m.y + rnd(-14, 6) }
          k.bolt(a, c, { look: 'storm', forks: 0, w: 1, ms: 120, jag: 3 })
          k.show('zap', a.x, a.y, { look: 'storm', ms: 200, fade: 100 })
        })
    })
    flourish(s, 'storm', 540)
  },

  /**
   * Three marks of the brush stand about one, each in an element's ink, and each is drawn into the blade in its turn:
   * fire, ice, lightning — and the steel holds all three.
   */
  'prism-enchant': (s) => {
    const k = s.kit
    footing(s, 'ink', 20, 1300)
    const b = raised(s, 'ink', 1000)
    k.sfx('shimmer', 0.3)
    ELEMENTS.forEach((e, i) => {
      const a0 = (i / 3) * PI * 2 - PI / 2
      const t = 170 + i * 150
      const m = s.me
      const from = { x: m.x + Math.cos(a0) * 24, y: m.y - 6 + Math.sin(a0) * 13 }
      const to = lerp(b.hilt, b.tip, 0.2 + i * 0.3)
      k.ink(from.x - Math.cos(a0) * 9, from.y - Math.sin(a0) * 9, { look: e.look, r: 11, span: 150, dir: deg(a0), ms: t + 120, delay: i * 40 })
      s.after(t, () => {
        k.stroke(from, to, { look: e.look, w: 5, ms: 260 })
        s.after(70, () => {
          raised(s, e.look, 160)
          matter(s, to, e.look, 1)
          k.sfx(e.sound, 0.24, 1.3)
        })
      })
    })
    s.after(170 + 3 * 150 + 60, () => {
      const m = s.me
      const lit = raised(s, 'ink', 460)
      glint(s, lit.tip, 'steel', 0, 3)
      ELEMENTS.forEach((e, i) => {
        // the three thrown off the point as one stroke split: a fan of them, and each round the body once
        const a = -PI / 2 + (i - 1) * 0.62
        k.stroke(lit.tip, { x: lit.tip.x + Math.cos(a) * 44, y: lit.tip.y + Math.sin(a) * 44 }, { look: e.look, w: 7, ms: 340, delay: i * 30 })
        k.ink(m.x, m.y - 2, { look: e.look, r: 22 + i * 6, span: 230, dir: i * 120 - 90, ms: 340, delay: 60 + i * 55 })
        k.spray(lit.tip.x, lit.tip.y, { look: e.look, n: 7, angle: [a - 0.3, a + 0.3], speed: [70, 180], gravity: 120, life: [260, 520], size: [1, 2] })
      })
      k.flash(0xffffff, 0.08, 160)
      k.shake(2)
      k.sfx('magic3', 0.36, 1.2)
    })
  },

  /** A cut of fire: the stroke burns as it is drawn, and the three cells it crossed burn after it. */
  'flame-slash': (s) => {
    const k = s.kit
    const [dx, dy] = s.dv
    sweep(s, { look: 'fire', r: 28, span: 190, ms: 320 })
    sweep(s, { look: 'fire', r: 34, span: 190, flip: true, delay: 50, ms: 340 })
    k.swing(s.c.who, s.c.dir)
    k.lunge(s.c.who, dx * 4, dy * 4)
    k.sfx('slash2', 0.34)
    s.after(40, () => k.sfx('flame', 0.3))
    ;(s.c.cells ?? []).forEach((c, i) => {
      const p = s.cell(c)
      k.flame(p.x, p.y + 5, { look: 'fire', n: 3, spread: 5, ms: 640, delay: 50 + i * 30, h: 13 })
      k.decal(p.x, p.y + 3, { look: 'fire', kind: 'scorch', r: 7, ms: 1200, delay: 60 })
    })
    const c = ahead(s, 14)
    k.spray(c.x, c.y, { look: 'fire', n: 16, angle: [rad(s.deg) - 1.2, rad(s.deg) + 1.2], speed: [50, 150], gravity: -40, life: [300, 640], size: [1, 2] })
    landCuts(s, 50, 60, { size: 2, look: 'fire', sound: 'fire' })
  },

  /** A thrust, and lightning let go off the point: it runs the whole stroke. */
  'thunder-thrust': (s) => {
    const k = s.kit
    const [dx, dy] = s.dv
    const len = (s.c.lines?.[0]?.len ?? 4) * T
    k.lunge(s.c.who, dx * 7, dy * 7)
    k.swing(s.c.who, s.c.dir)
    k.sfx('stab', 0.34)
    line(s, ahead(s, 4), ahead(s, len + 8), { look: 'storm', w: 9, ms: 320 })
    s.after(40, () => {
      const a = ahead(s, 13), b = ahead(s, len + 6)
      k.bolt(a, b, { look: 'storm', forks: 4, w: 2, ms: 240 })
      struckByStorm(s, b, 1)
      k.flash(0xe0f0ff, 0.08, 100)
      k.sfx('thunder', 0.34, 1.45)
    })
    s.hits().forEach((h, i) => s.land(h, 55 + i * 22, { size: 2, look: 'storm', sound: false }))
    onHits((st, p) => {
      st.kit.show('zap', p.x + rnd(-5, 5), p.y - 11, { look: 'storm', ms: 280, fade: 120 })
      struckByStorm(st, p, 1)
    })(s)
  },

  /** One turn with ice on the edge: where the brush has passed, ice stands up out of the floor. */
  'frost-ring': (s) => {
    const k = s.kit
    const f = s.feet
    sweep(s, { look: 'frost', r: 31, round: true, ms: 340 })
    k.swing(s.c.who, s.c.dir)
    k.hop(s.c.who, 2, 130)
    k.sfx('slash3', 0.34)
    k.decal(f.x, f.y, { look: 'frost', kind: 'frost', r: 26, ms: 1500 })
    const cells = [...(s.c.cells ?? [])].sort((a, b) => Math.atan2(a.y - s.c.y, a.x - s.c.x) - Math.atan2(b.y - s.c.y, b.x - s.c.x))
    cells.forEach((c, i) => {
      const p = s.cell(c)
      k.spike(p.x + rnd(-2, 2), p.y + 6, { look: 'frost', h: 14 + (i % 2) * 4, w: 9, delay: 40 + i * 22, hold: 380, flipX: i % 2 === 1 })
    })
    for (let i = 0; i < 8; i++) k.show('snow', f.x + rnd(-24, 24), f.y - rnd(8, 26), { look: 'frost', ms: rnd(500, 800), dy: 10, dx: rnd(-5, 5), turn: 120, fade: 200, delay: 80 + i * 30 })
    landCuts(s, 60, 0, { size: 2, look: 'frost', sound: 'ice' })
  },

  /** A Falling Star: up, fire off the blade the whole way — and down on them, the floor broken and burning where it lands. */
  'meteor-cut': (s) => {
    const k = s.kit
    const path = s.c.path ?? []
    const MS = path.length > 1 ? 300 : 150
    const land = s.cell(s.c.at ?? s.c)
    const p0 = s.cell(s.c)
    k.puff(p0.x, p0.y + 5, { look: 'earth', n: 3, spread: 6, r: 5 })
    k.sfx('jump', 0.3)
    if (path.length > 1) crossing(s, { ms: MS, arc: 34, stroke: false })
    else k.hop(s.c.who, 14, MS)
    // the way down drawn in fire before one comes down it
    line(s, { x: land.x - s.dv[0] * 26 - 8, y: land.y - 92 }, { x: land.x, y: land.y - 2 }, { look: 'fire', w: 11, ms: 300, delay: MS - 120 })
    s.landRest(MS, 0, { size: 2, look: 'fire', sound: false })
    s.after(MS, () => {
      k.ink(land.x, land.y - 22, { look: 'fire', r: 34, span: 200, dir: 90, ms: 330 })
      k.ink(land.x, land.y - 22, { look: 'fire', r: 40, span: 200, dir: 90, flip: true, ms: 350, delay: 45 })
      k.flame(land.x, land.y + 2, { look: 'fire', n: 7, spread: 17, ms: 560, h: 13 })
      k.spray(land.x, land.y - 2, { look: 'fire', n: 20, speed: [40, 150], angle: [-PI, 0], gravity: 240, life: [300, 620], size: [1, 3], floor: 6 })
      k.spray(land.x, land.y, { look: 'earth', n: 10, speed: [40, 110], angle: [-PI * 0.9, -PI * 0.1], gravity: 260, life: [240, 460], floor: 4 })
      k.decal(land.x, land.y + 2, { look: 'fire', kind: 'scorch', r: 18, ms: 1500 })
      k.decal(land.x, land.y + 3, { look: 'earth', kind: 'crack', r: 16, ms: 1700 })
      scar(s, { x: land.x, y: land.y + 6 }, 0, 14, 1700)
      k.shake(2.4)
      k.stop(45)
      k.sfx('explosion', 0.42)
      k.sfx('cleave', 0.4, 0.8)
      for (let i = 0; i < 10; i++) {
        const q = { x: land.x + rnd(-27, 27), y: land.y + rnd(-12, 15) }
        k.shot({ x: q.x + rnd(-6, 6), y: q.y - rnd(30, 52) }, q, { art: 'orb', look: 'fire', ms: rnd(260, 420), delay: 170 + i * 30, scale: 0.5, trail: 6, ease: 'Quad.easeIn', onArrive: () => k.flame(q.x, q.y + 3, { look: 'fire', h: 8, ms: 320 }) })
      }
    })
    onHits((st, p) => matter(st, p, 'fire', 1))(s)
  },

  /** Raikiri: the body is the bolt — one stroke of the storm's ink down each leg, and everything it passed opens a beat after. */
  raikiri: (s) => {
    const k = s.kit
    const path = s.c.path ?? []
    if (path.length < 2) return void s.landRest(0, 30, { size: 2, look: 'storm' })
    const LEG = 60
    crossing(s, { ms: LEG, look: 'storm', w: 11, dry: 360 })
    k.sfx('thunder', 0.4, 1.5)
    k.sfx('whoosh', 0.3, 1.4)
    k.flash(0xe0f0ff, 0.12, 120)
    for (let i = 0; i + 1 < path.length; i++) {
      const a = s.mid(path[i]), b = s.mid(path[i + 1])
      s.after(i * LEG, () => {
        k.bolt(a, b, { look: 'storm', forks: 5, w: 1, ms: 250, jag: 5 })
        const n = Math.max(1, Math.round(dist(a, b) / T))
        for (let j = 0; j <= n; j++) k.decal(a.x + ((b.x - a.x) * j) / n, a.y + ((b.y - a.y) * j) / n + 10, { look: 'storm', kind: 'scorch', r: 5, ms: 900 })
      })
    }
    s.hits().forEach((h) => {
      const t = Math.min(path.length - 2, s.c.hits![h].n ?? 0) * LEG + LEG * 0.6
      s.land(h, t, { size: 2, look: 'storm', sound: false })
      s.after(t + 110, () => {
        const p = s.hitP(h)
        struckByStorm(s, p, 2)
        k.show('zap', p.x + rnd(-4, 4), p.y - 12, { look: 'storm', ms: 260, fade: 120 })
        k.shake(1.2)
        k.sfx('thunder', 0.22, 1.7)
      })
    })
    s.after((path.length - 1) * LEG, () => {
      glint(s, s.me, 'storm', 0, 2.6)
      k.puff(s.feet.x, s.feet.y, { look: 'earth', n: 3, spread: 6, r: 4 })
      k.shake(2)
    })
  },

  /** The Trinity Cut: fire, then ice, then lightning — each stroke leaves its own on the three cells — and then the three as one. */
  'trinity-cut': (s) => {
    const k = s.kit
    const [dx, dy] = s.dv
    const STEP = 190
    const cells = s.c.cells ?? []
    const n = Math.max(3, s.cuts)
    const END = 60 + n * STEP + 40
    for (let i = 0; i < n; i++) {
      const e = ELEMENTS[i % 3]
      const t = 60 + i * STEP
      const lean = [-28, 28, 0][i % 3]
      s.after(t, () => {
        sweep(s, { look: e.look, r: 28, span: 190, lean, flip: i % 2 === 1, ms: 300 })
        sweep(s, { look: e.look, r: 34, span: 190, lean, flip: i % 2 === 0, delay: 45, ms: 320 })
        k.swing(s.c.who, s.c.dir)
        k.lunge(s.c.who, dx * 4, dy * 4)
        k.sfx('slash2', 0.34, 0.95 + i * 0.1)
        cells.forEach((cell, j) => {
          const p = s.cell(cell)
          if (i % 3 === 0) k.flame(p.x, p.y + 5, { look: 'fire', n: 3, spread: 5, h: 14, ms: 520, delay: j * 25 })
          else if (i % 3 === 1) k.spike(p.x, p.y + 6, { look: 'frost', h: 18, w: 10, delay: j * 25, hold: 300 })
          else s.after(j * 25, () => struckByStorm(s, p, 2))
        })
        s.after(40, () => k.sfx(e.sound, 0.3, 1.1))
      })
      s.landCut(i, t + 50, 0, { size: 2, look: e.look, sound: false })
    }
    s.after(END, () => {
      const c = ahead(s, T)
      // the three as one: three strokes of three inks laid over each other
      ELEMENTS.forEach((e, i) => {
        sweep(s, { look: e.look, r: 34 + i * 3, span: 200, lean: (i - 1) * 55, flip: i === 1, ms: 360, delay: i * 30 })
        k.spray(c.x, c.y, { look: e.look, n: 10, speed: [60, 180], angle: [i * 2.09, i * 2.09 + 2.09], life: [300, 600], drag: 2 })
      })
      glint(s, c, 'steel', 60, 3.4)
      scar(s, { x: c.x, y: c.y + 8 }, s.dv[0] ? -20 : 0, 14, 1500)
      k.swing(s.c.who, s.c.dir)
      k.lunge(s.c.who, dx * 6, dy * 6)
      k.flash(0xffffff, 0.14, 180)
      k.stop(45)
      k.shake(2.4, 280)
      k.sfx('blast', 0.4, 1.2)
    })
    s.landRest(END, 0, { size: 2, look: 'ink' })
  },

  /** Ten Thousand Thunders: the blade to the sky, the storm's own stroke down it — and the weather stays, over where it will fall. */
  'ten-thousand-thunders': (s) => {
    const k = s.kit
    const f = s.feet
    const r = ((s.c.radius ?? 2) + 0.5) * T
    k.dim(0.42, 2400, 0x05061a)
    footing(s, 'storm', 22, 1000)
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * PI * 2
      k.stroke({ x: f.x + Math.cos(a) * r, y: f.y + Math.sin(a) * r * 0.5 }, { x: f.x + Math.cos(a) * (r - 12), y: f.y + Math.sin(a) * (r - 12) * 0.5 }, { look: 'storm', w: 5, ms: 1100, delay: i * 16, depth: GROUND + 0.3 })
    }
    const b = raised(s, 'storm', 760)
    k.hop(s.c.who, 4, 420)
    k.sfx('charge', 0.3, 1.2)
    for (let i = 0; i < 6; i++) k.puff(f.x + rnd(-r, r), f.y - 98 + rnd(-8, 8), { look: 'storm', r: 9, tones: [3, 4, 5], rise: 2, ms: rnd(3300, 4000), delay: i * 60, depth: AIR - 2 })
    s.after(150, () => {
      // the sky's answer, as the blade would draw it: one stroke from overhead to the point, the storm crawling on it
      const top = { x: b.tip.x + 6, y: b.tip.y - 116 }
      k.stroke(top, b.tip, { look: 'storm', w: 11, ms: 340 })
      k.bolt(top, b.tip, { look: 'storm', forks: 4, w: 1, ms: 280 })
      k.flash(0xe0f0ff, 0.14, 160)
      glint(s, b.tip, 'storm', 0, 3.2)
      struckByStorm(s, s.feet, 2)
      k.shake(2.6, 260)
      k.stop(40)
      k.sfx('thunder', 0.5, 0.8)
    })
  },
  'ten-thousand-thunders:volley': (s) => {
    const k = s.kit
    const last = (s.c.count ?? 1) <= 1
    const cells = s.c.cells ?? (s.c.at ? [s.c.at] : [s.c])
    const over = last ? 240 : 520
    const FALL = 70
    // a stroke of the storm's ink for each: one on every foe struck, the rest thrown down about the ground
    const spots: { p: P; t: number; hit?: number }[] = (s.c.hits ?? []).map((h, i) => ({ p: s.mid(h), t: rnd(0, over * 0.6), hit: i }))
    const taken = new Set((s.c.hits ?? []).map((h) => `${h.x},${h.y}`))
    const free = cells.filter((c) => !taken.has(`${c.x},${c.y}`))
    for (let i = spots.length; i < (last ? 11 : 6) && free.length; i++) {
      const p = s.cell(free.splice(Math.floor(Math.random() * free.length), 1)[0])
      spots.push({ p: { x: p.x + rnd(-4, 4), y: p.y + rnd(-3, 3) }, t: rnd(0, over) })
    }
    let said = 0
    for (const sp of spots) {
      const slant = Math.random() < 0.5 ? -1 : 1
      k.stroke({ x: sp.p.x + slant * 16, y: sp.p.y - 118 }, { x: sp.p.x, y: sp.p.y + 3 }, { look: 'storm', w: 9, ms: 280, delay: sp.t })
      if (sp.hit !== undefined) s.land(sp.hit, sp.t + FALL, { size: 2, look: 'storm', sound: false })
      s.after(sp.t + FALL, () => {
        struckByStorm(s, { x: sp.p.x, y: sp.p.y }, sp.hit === undefined ? 1 : 2)
        scar(s, { x: sp.p.x, y: sp.p.y + 6 }, slant * 55, 6, 1000)
        k.spray(sp.p.x, sp.p.y + 2, { look: 'storm', n: 5, angle: [-PI * 0.9, -PI * 0.1], speed: [40, 110], gravity: 220, life: [180, 360], floor: 4 })
        k.shake(0.8)
        const now = performance.now()
        if (now - said > 90) ((said = now), k.sfx('thunder', 0.25, rnd(1.2, 1.6)))
      })
    }
    s.landRest(over * 0.5 + FALL, 30, { size: 2, look: 'storm', sound: false })
    k.flash(0xe0f0ff, last ? 0.14 : 0.06, 120)
    if (!last) return
    s.after(260, () => {
      // the last of it: one great stroke down the middle of the ground, and its ink thrown out along the floor
      const c = s.cell(s.c.at ?? s.c)
      const r = ((s.c.radius ?? 2) + 0.5) * T
      k.stroke({ x: c.x - 14, y: c.y - 132 }, { x: c.x, y: c.y + 3 }, { look: 'storm', w: 15, ms: 380 })
      s.after(80, () => {
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * PI * 2 + 0.2
          k.stroke({ x: c.x + Math.cos(a) * 6, y: c.y + 3 + Math.sin(a) * 4 }, { x: c.x + Math.cos(a) * r, y: c.y + 3 + Math.sin(a) * r * 0.6 }, { look: 'storm', w: 5, ms: 460, depth: GROUND + 0.4 })
        }
        struckByStorm(s, c, 3)
        k.decal(c.x, c.y + 3, { look: 'earth', kind: 'crack', r: 13, ms: 1500 })
        k.shake(3.2, 300)
        k.stop(45)
        k.sfx('thunder', 0.5, 0.7)
      })
    })
  },
  /** Prismatic Wave: three cuts thrown one after another off the one edge — each stroke drawn in its element's ink, its matter thrown up where it lands. */
  'prismatic-wave': (s) => {
    const k = s.kit
    const [dx, dy] = s.dv
    const lines = s.c.lines ?? []
    const SPEED = 0.5, STEP = 130
    lines.forEach((l, i) => {
      const e = ELEMENTS[Math.max(0, ['fire', 'ice', 'lightning'].indexOf(l.element ?? '')) || i % 3]
      const t0 = 20 + i * STEP
      s.after(t0, () => {
        sweep(s, { look: e.look, r: 24, span: 170, lean: [-30, 30, 0][i % 3], flip: i % 2 === 1, ms: 280 })
        k.swing(s.c.who, s.c.dir)
        k.lunge(s.c.who, dx * 3, dy * 3)
        k.sfx('slash2', 0.3, 0.95 + i * 0.12)
        s.after(30, () => k.sfx(e.sound, 0.22, 1.2))
      })
      const start = ahead(s, 9), end = { x: s.mid(l).x + dx * l.len * T, y: s.mid(l).y + dy * l.len * T }
      const ms = Math.max(50, dist(start, end) / SPEED)
      k.shot(start, end, { art: 'sword-crescent', look: e.look, ms, delay: t0 + 20, trail: 5 })
      // what each leaves along its way
      for (let j = 1; j <= Math.max(1, l.len); j++) {
        const q = row(s, j)
        const tj = t0 + 20 + Math.max(0, j * T - 9) / SPEED
        if (e.look === 'fire') k.flame(q.x, q.y + 5, { look: 'fire', h: 8, ms: 300, delay: tj })
        else if (e.look === 'frost') k.decal(q.x, q.y + 5, { look: 'frost', kind: 'frost', r: 6, ms: 500, delay: tj })
        else s.after(tj, () => k.bolt({ x: q.x - dx * 8 + rnd(-3, 3), y: q.y - dy * 8 - 3 }, { x: q.x + dx * 8, y: q.y + dy * 8 - 3 + rnd(-3, 3) }, { look: 'storm', forks: 0, w: 1, ms: 120, jag: 3 }))
      }
      for (const h of s.hits(l.n ?? i)) s.land(h, t0 + 20 + Math.min(ms, dist(start, s.hitP(h)) / SPEED), { bare: true })
    })
    s.landRest(60, 30, { bare: true })
    onHits((st, p, h) => {
      const e = ELEMENTS[(st.c.hits![h].n ?? 0) % 3]
      matter(st, p, e.look, 2)
      inkCut(st, p, { look: e.look, size: 1, dir: st.deg })
      st.kit.shake(1)
      st.kit.sfx(e.sound, 0.24, 1.1)
    })(s)
  },

  /**
   * Frost Furrow: the point set to the floor and dragged — one stroke along the ground, and the ground opens white
   * behind it: ice thrown up either side of the furrow, the bed between them left frozen.
   */
  'frost-furrow': (s) => {
    const k = s.kit
    const [dx, dy] = s.dv
    const range = s.c.range ?? 3
    const ROW = 48, T0 = 50
    k.lunge(s.c.who, dx * 6, dy * 6)
    k.swing(s.c.who, s.c.dir)
    const a = { x: s.feet.x + dx * 6, y: s.feet.y - 3 + dy * 4 }
    const far = row(s, range)
    const b = { x: far.x + dx * 9, y: far.y + 5 + dy * 9 }
    // the edge dragged: one stroke along the floor, a hair down the middle of it until the last row has opened
    k.stroke(a, b, { look: 'frost', w: 11, ms: 480, depth: GROUND + 0.4 })
    k.cut((a.x + b.x) / 2, (a.y + b.y) / 2, { dir: deg(Math.atan2(b.y - a.y, b.x - a.x)), len: Math.round(dist(a, b)), look: 'frost', hold: range * ROW + 90, delay: 30, depth: GROUND + 0.5 })
    k.spray(a.x, a.y, { look: 'steel', n: 7, angle: [rad(s.deg) + PI - 0.7, rad(s.deg) + PI + 0.7], speed: [50, 130], drag: 3, life: [140, 300] })
    k.sfx('slash2', 0.32, 0.8)
    k.sfx('ice', 0.3, 0.9)
    for (let i = 1; i <= range; i++) {
      const t = T0 + i * ROW
      const mid = row(s, i)
      // the furrow's bed, frozen; its lips, ice thrown up and out
      k.decal(mid.x, mid.y + 3, { look: 'frost', kind: 'frost', r: 10, ms: 1500, delay: t })
      s.after(t, () => {
        for (const side of [-1, 1]) {
          const q = row(s, i, side * 0.85)
          const out = Math.atan2(dx * side, -dy * side)
          k.spike(q.x + rnd(-2, 2), q.y + 6, { look: 'frost', h: 13 + i * 3, w: 9, hold: 380 + (range - i) * 40, flipX: Math.random() < 0.5 })
          k.spray(q.x, q.y + 2, { look: 'frost', n: 4, angle: [out - 0.6, out + 0.6], speed: [40, 110], gravity: 220, life: [220, 420], size: [1, 2], floor: 6 })
          k.decal(q.x, q.y + 3, { look: 'frost', kind: 'frost', r: 7, ms: 1300 })
        }
        k.shake(0.8)
        if (i % 2) k.sfx('ice', 0.2, 1 + i * 0.1)
      })
    }
    for (const h of s.hits()) s.land(h, T0 + Math.max(1, depthOf(s, s.c.hits![h])) * ROW, { size: 2, look: 'frost', sound: false })
    onHits((st, p) => (matter(st, p, 'frost', 2), st.kit.sfx('ice', 0.28, 1.2)))(s)
    // flakes come down over the lane after
    s.after(T0 + range * ROW + 80, () => {
      for (let i = 0; i < 9; i++) {
        const q = row(s, rnd(0.6, range + 0.3), rnd(-1.1, 1.1))
        k.show('snow', q.x, q.y - rnd(14, 26), { look: 'frost', ms: rnd(500, 800), dy: rnd(10, 16), dx: rnd(-4, 4), turn: 120, fade: 200, delay: i * 35 })
      }
    })
  },

  /**
   * Dawnbreak: night first. Then three waves down the hall off the one edge — fire, ice, the storm — and behind the third
   * the sun comes up at the hall's far end, as a brush sets it down, its three lights run back along the floor to one's feet.
   */
  dawnbreak: (s) => {
    const k = s.kit
    const [dx, dy] = s.dv
    const range = s.c.range ?? 4
    const n = Math.max(3, s.cuts)
    const SPEED = 0.4, STEP = 190, T0 = 150
    const reach = range * T + 6
    const run = reach / SPEED
    const DAWN = T0 + (n - 1) * STEP + run
    const far = row(s, range)
    // the night it breaks
    k.dim(0.5, DAWN - 120, 0x05061a)
    footing(s, 'ink', 20, DAWN + 300)
    const b = raised(s, 'ink', T0)
    glint(s, b.tip, 'steel', 40, 2.4)
    k.sfx('charge', 0.28, 1.3)
    for (let i = 0; i < n; i++) {
      const e = ELEMENTS[i % 3]
      const t = T0 + i * STEP
      s.after(t, () => {
        sweep(s, { look: e.look, r: 30, span: 200, lean: [-22, 22, 0][i % 3], flip: i % 2 === 1, ms: 320, over: true })
        k.swing(s.c.who, s.c.dir)
        k.lunge(s.c.who, dx * 5, dy * 5)
        k.sfx('slash3', 0.34, 0.9 + i * 0.1)
        s.after(40, () => k.sfx(e.sound, 0.3, 1))
      })
      // the wave: the hall's whole width, gone down it
      k.shot(ahead(s, 10), ahead(s, reach), { art: 'sword-wave', look: e.look, ms: run, delay: t + 20, trail: 4 })
      for (let j = 1; j <= range; j++) {
        const tj = t + 20 + Math.max(0, j * T - 8) / SPEED
        for (const side of [-1, 0, 1]) {
          const q = row(s, j, side)
          if (i % 3 === 0) k.flame(q.x + rnd(-3, 3), q.y + 5, { look: 'fire', h: side === 0 ? 13 : 10, ms: 380, delay: tj })
          else if (i % 3 === 1) {
            if (side !== 0) k.spike(q.x, q.y + 6, { look: 'frost', h: 12 + j * 2, w: 8, delay: tj, hold: 240, flipX: side > 0 })
            else k.decal(q.x, q.y + 3, { look: 'frost', kind: 'frost', r: 9, ms: 700, delay: tj })
          } else s.after(tj, () => (side === 0 ? struckByStorm(s, q, 1) : k.bolt({ x: q.x + rnd(-4, 4), y: q.y - 22 }, { x: q.x, y: q.y + 3 }, { look: 'storm', forks: 1, w: 1, ms: 140 })))
        }
      }
      for (const h of s.hits(i)) s.land(h, t + 20 + Math.max(0, depthOf(s, s.c.hits![h]) * T - 8) / SPEED, { size: 2, look: e.look, sound: false })
    }
    s.landRest(DAWN, 0, { size: 2 })
    onHits((st, p, h) => matter(st, p, ELEMENTS[(st.c.hits![h].n ?? 0) % 3].look, 1))(s)
    // dawn: the night goes to paper, and the sun is set down on it
    s.after(DAWN, () => {
      k.dim(0.34, 520, PAPER)
      k.flash(0xfff0c8, 0.14, 240)
      const sun = { x: far.x, y: far.y - 2 }
      k.show('sword-sun', sun.x, sun.y + 8, { look: 'fire', originY: 1, ms: 900, fade: 360, dy: -8, ease: 'Cubic.easeOut' })
      // the horizon it comes up over: one level stroke
      k.stroke({ x: sun.x - 30, y: sun.y + 1 }, { x: sun.x + 30, y: sun.y + 1 }, { look: 'ink', w: 5, ms: 760 })
      for (let i = 0; i < 7; i++) {
        const a = -PI + ((i + 0.5) / 7) * PI
        k.stroke({ x: sun.x + Math.cos(a) * 17, y: sun.y - 3 + Math.sin(a) * 17 }, { x: sun.x + Math.cos(a) * 36, y: sun.y - 3 + Math.sin(a) * 36 }, { look: ELEMENTS[i % 3].look, w: 5, ms: 460, delay: 60 + i * 16 })
      }
      // its three lights run back along the floor, lane by lane, to one's feet
      ELEMENTS.forEach((e, i) => k.stroke(row(s, range - 0.3, i - 1), row(s, 0.5, (i - 1) * 0.7), { look: e.look, w: i === 1 ? 9 : 7, ms: 560, delay: 60 + Math.abs(i - 1) * 50, depth: GROUND + 0.4 }))
      glint(s, { x: sun.x, y: sun.y - 8 }, 'steel', 80, 3.4)
      k.shake(2.4, 280)
      k.stop(40)
      k.sfx('blast', 0.36, 1.3)
      k.sfx('shimmer', 0.34, 0.9)
    })
  },
}
