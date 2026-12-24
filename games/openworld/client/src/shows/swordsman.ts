// The swordsman's shows (docs/skill-shows.md §5): the katana's own — a cut with weight behind it, the edge's cold light
// — and each path's: the Sword Saint's stillness and the one line of light after it, the Sacrificer's price seen paid on
// the body before the blow it buys, the Spellblade's edge wreathed in whichever element it calls.

import { AIR, all, cut, dash, defineArt, fall, loose, standing, wave, blast, type Show, type Stage } from '@openworld/runtime/src/render/fx/shows.ts'
import type { P } from '@openworld/runtime/src/render/fx/kit.ts'
import { T, onHits, rnd } from './parts.ts'

const PI = Math.PI
const rad = (deg: number) => (deg * PI) / 180
const lerp = (a: P, b: P, k: number): P => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k })
type Cell = { x: number; y: number }

/** A cut thrown off a blade, seen flying: a crescent bulging the way it goes, `h` tall, `thick` at its middle. */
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
      row += d < -0.5 || d >= t ? '.' : d < 0.5 ? '1' : d < 1.5 ? '2' : d < t - 0.5 ? '3' : '4'
    }
    return row
  })
}
defineArt('sword-crescent', crescent(17, 4))
defineArt('sword-wave', crescent(31, 7))
/** A great blade, point to the right: a hilt, a guard, the edge either side of a hot heart, tapering to the point. */
const greatblade = (len: number, half: number): string[] =>
  Array.from({ length: half * 2 + 1 }, (_, j) => {
    const r = Math.abs(j - half)
    let row = ''
    for (let x = 0; x < len; x++) {
      if (x < 5) row += r === 0 ? '5' : '.'
      else if (x < 7) row += '4'
      else {
        const hw = Math.min(half - 1, Math.floor((len - 1 - x) / 3))
        row += r > hw ? '.' : r === 0 ? '1' : r === hw ? '3' : '2'
      }
    }
    return row
  })
defineArt('sword-offering', greatblade(46, 4))
// a sword of the rain (longer than the hand's, for a sky full of them), and the one they all come back to
defineArt('sword-rain', greatblade(25, 2))
defineArt('sword-one', greatblade(58, 5))
/** The swords of a rain standing in the floor, by who cast it: the last flight calls them back. */
const planted = new Map<string, { p: P; img: { destroy(): void } }[]>()
// a nail of pain, driven point first
defineArt('sword-nail', ['44......22....', '4433333222211.', '44333332222111', '4433333222211.', '44......22....'])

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

/** Blood let fall from a point. */
const bleed = (s: Stage, p: P, n = 3, look = 'blood'): void => {
  for (let i = 0; i < n; i++) s.kit.show('drop', p.x + rnd(-4, 4), p.y + 1, { look, ms: rnd(300, 460), dy: rnd(7, 12), delay: 40 + i * 70, fade: 100, ease: 'Quad.easeIn' })
}

/** The price paid, seen on the one who pays it: a cut opened on one's own body, blood out of it, the body driven back. */
const price = (s: Stage, heavy = 1): void => {
  const k = s.kit
  const me = s.me
  k.tint(s.c.who, 0xff4a5e, 80)
  k.recoil(s.c.who, -s.dv[0] * 2 * heavy, -s.dv[1] * 2 * heavy)
  k.slash(me.x, me.y, { look: 'blood', r: 9, span: 130, dir: rnd(200, 340), ms: 160 })
  k.spray(me.x, me.y, { look: 'blood', n: Math.round(8 * heavy), speed: [30, 100], angle: [-PI * 0.9, -PI * 0.1], gravity: 240, life: [280, 520], size: [1, 2], floor: 10 })
  k.sfx('hurt', 0.24, 0.85)
}

/** The blade held up before one in a look's colours a while: where its hilt and its point are. */
const raised = (s: Stage, look: string, ms: number): { hilt: P; tip: P } => {
  const me = s.me
  const lean = s.dv[0] !== 0 ? s.dv[0] : 1
  const c = { x: me.x + lean * 5, y: me.y - 14 }
  s.kit.show('sword', c.x, c.y, { look, angle: -90 + lean * 14, ms, fade: Math.min(220, ms * 0.5) })
  return { hilt: { x: c.x - lean * 2, y: c.y + 7 }, tip: { x: c.x + lean * 2, y: c.y - 8 } }
}

/** A crescent whose two ends are the two points, bulging to the left of the way from the first to the second (or the right). */
const span = (s: Stage, a: P, b: P, look: string, right: boolean, ms = 210): void => {
  const len = Math.hypot(b.x - a.x, b.y - a.y)
  if (len < 4) return
  const r = Math.max(10, Math.round(len * 0.577))
  const way = Math.atan2(b.y - a.y, b.x - a.x)
  const out = way + (right ? PI / 2 : -PI / 2)
  const mid = lerp(a, b, 0.5)
  s.kit.slash(mid.x - Math.cos(out) * r * 0.5, mid.y - Math.sin(out) * r * 0.5, { look, r, span: 120, dir: (out * 180) / PI, flip: !right, ms })
}

/** Lights drawn in to a point from all round it. */
const drawnIn = (s: Stage, p: P, n: number, look: string, ms = 180): void => {
  for (let i = 0; i < n; i++) {
    const a = rnd(0, PI * 2), d = rnd(16, 28)
    s.kit.shot({ x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d * 0.6 }, p, { art: 'needle', look, ms: ms * rnd(0.7, 1), delay: i * (ms / n) * 0.5, scale: 0.5 })
  }
}

/** Where the blade rides when it is sheathed. */
const hip = (s: Stage): P => ({ x: s.me.x - s.dv[0] * 3 - (s.dv[1] !== 0 ? 4 : 0), y: s.me.y + 3 })

const ELEMENTS = [
  { look: 'fire', sound: 'fire' },
  { look: 'frost', sound: 'ice' },
  { look: 'storm', sound: 'thunder' },
] as const

export const SWORDSMAN: Record<string, Show> = {
  // ------------------------------------------------------------------ the katana

  /** Two strokes, the second laid over the first: across the three cells, then down the facing — the sign left a moment in the air. */
  'cross-cut': all(
    cut({ r: 21, span: 190, lunge: 4, pow: { size: 1, look: 'blade', sound: 'hit2' }, sound: 'slash' }),
    (s) => {
      const k = s.kit
      k.beam(ahead(s, T, -23), ahead(s, T, 23), { look: 'blade', w: 2, ms: 300, delay: 30 })
      s.after(95, () => {
        const c = ahead(s, T)
        k.beam(ahead(s, 2), ahead(s, T + 15), { look: 'blade', w: 2, ms: 260 })
        k.spark(c.x, c.y, { look: 'blade', size: 17, n: 0 })
        k.swing(s.c.who, s.c.dir)
        k.lunge(s.c.who, s.dv[0] * 3, s.dv[1] * 3)
        k.sfx('slash2', 0.3, 1.25)
      })
    },
    onHits((s, p) => s.after(60, () => (s.kit.spark(p.x, p.y, { look: 'blade', size: 11, n: 4 }), s.kit.shake(0.8)))),
  ),

  /** The edge comes up out of the ground under the foe: it is thrown off its feet and comes down on its knees. */
  'rising-slash': (s) => {
    const k = s.kit
    const [dx, dy] = s.dv
    const p = ahead(s, T)
    k.lunge(s.c.who, dx * 4, dy * 4)
    k.hop(s.c.who, 5, 240)
    k.swing(s.c.who, s.c.dir)
    k.sfx('slash2', 0.36, 1.1)
    k.spray(p.x, p.y + 9, { look: 'earth', n: 6, angle: [-PI * 0.8, -PI * 0.2], speed: [30, 80], gravity: 220, life: [220, 420], floor: 2 })
    // the edge comes up at a slant, and goes on up past the foe; the air either side of it is drawn up after
    const tilt = dx ? -40 * dx : 35
    k.slash(p.x, p.y + 3, { look: 'blade', r: 19, span: 150, dir: s.deg + tilt, flip: dx > 0, ms: 200 })
    k.slash(p.x, p.y - 11, { look: 'blade', r: 12, span: 130, dir: s.deg + tilt, flip: dx > 0, ms: 180, delay: 70 })
    for (const side of [-1, 1]) k.beam({ x: p.x + side * 8, y: p.y + 8 }, { x: p.x + side * 10, y: p.y - rnd(12, 20) }, { look: 'blade', w: 1, ms: 200, delay: 40 })
    s.landRest(55, 0, { size: 2, look: 'blade', sound: 'hit2' })
    onHits((st, q, h) => {
      st.kit.hop(st.c.hits![h].id, 9, 340)
      st.kit.spray(q.x, q.y, { look: 'blade', n: 8, angle: [-PI * 0.75, -PI * 0.25], speed: [60, 150], gravity: 200, life: [240, 460] })
      st.after(340, () => (st.kit.puff(q.x, q.y + 9, { look: 'earth', n: 2, spread: 5, r: 4 }), st.kit.ring(q.x, q.y + 9, { look: 'earth', r: 8, ms: 200 }), st.kit.shake(0.9), st.kit.sfx('thud', 0.26, 1.2)))
    })(s)
  },

  /** Three strides in one: dust where one stood, the body low along the ground, one cut on the way through. */
  'step-cut': all(
    (s) => s.kit.puff(s.cell(s.c).x, s.cell(s.c).y + 6, { look: 'earth', n: 3, spread: 6, r: 5 }),
    dash({ ms: 100, streak: 0, slashes: false, hits: false, sound: 'whoosh' }),
    (s) => {
      const k = s.kit
      const [dx, dy] = s.dv
      const path = s.c.path ?? []
      const t = Math.max(0, path.length - 1) * 100
      // the ground kicked up at each stride
      for (let i = 1; i < path.length; i++) s.after(i * 60, () => k.puff(feetOf(path[i - 1]).x + dx * 8, feetOf(path[i - 1]).y - 3 + dy * 8, { look: 'earth', r: 4, alpha: 0.8 }))
      s.after(t, () => {
        const c = ahead(s, 10)
        k.slash(c.x, c.y, { look: 'blade', r: 17, span: 150, dir: s.deg - 30, ms: 180 })
        k.beam(ahead(s, 7, -11), ahead(s, T + 11, 10), { look: 'blade', w: 2, ms: 170, delay: 30 })
        k.swing(s.c.who, s.c.dir)
        k.lunge(s.c.who, dx * 4, dy * 4)
        k.puff(s.feet.x, s.feet.y, { look: 'earth', n: 2, spread: 5, r: 4 })
        k.sfx('slash', 0.36)
      })
      s.landRest(t + 45, 0, { size: 2, look: 'blade', sound: 'hit2' })
    },
  ),

  /** Round, and round again: the edge a ring about one, the dust of the floor dragged round after it. */
  'whirl-cut': (s) => {
    const k = s.kit
    const turns = Math.max(2, s.cuts)
    cut({ round: true, r: 22, stagger: 140, lunge: 0, count: turns, pow: { size: 1, look: 'blade', sound: 'hit2' }, sound: 'slash3' })(s)
    for (let i = 0; i < turns; i++)
      s.after(i * 140 + 20, () => {
        const f = s.feet
        k.ring(f.x, f.y, { look: 'blade', r: 23 + i * 3, ms: 230 })
        for (let j = 0; j < 8; j++) {
          const a = (j / 8) * PI * 2 + i * 0.4
          k.spray(f.x + Math.cos(a) * 17, f.y - 3 + Math.sin(a) * 9, { look: 'earth', n: 2, angle: [a + PI / 2 - 0.3, a + PI / 2 + 0.3], speed: [50, 110], life: [180, 340], drag: 3, flat: true })
        }
        k.hop(s.c.who, 2, 130)
      })
  },

  /** The blade raised level with the eyes: a line of light, a glint run up it to the point. */
  'focus-stance': (s) => {
    const k = s.kit
    const f = s.feet, me = s.me
    k.ring(f.x, f.y, { look: 'blade', r: 20, ms: 300, inward: true })
    k.sigil(f.x, f.y, { pattern: 'blade', r: 13, look: 'blade', ms: 900, delay: 220 })
    const foot = { x: me.x + s.dv[0] * 5, y: me.y + 3 }, tip = { x: me.x + s.dv[0] * 5, y: me.y - 17 }
    k.beam(foot, tip, { look: 'blade', w: 1, ms: 520 })
    k.shot(foot, tip, { art: 'star', look: 'blade', ms: 220, delay: 80, onArrive: () => (k.spark(tip.x, tip.y, { look: 'blade', size: 15, n: 0 }), k.glow(tip.x, tip.y, { look: 'blade', r: 9, ms: 240, alpha: 0.8 }), k.sfx('shimmer', 0.3, 1.3)) })
    k.recoil(s.c.who, -s.dv[0] * 1.5, -s.dv[1] * 1.5)
    k.sfx('sword', 0.22, 1.4)
  },

  /** A thrust: the whole body behind the point, the air parted either side of it. */
  'piercing-thrust': (s) => {
    const k = s.kit
    const [dx, dy] = s.dv
    const len = (s.c.lines?.[0]?.len ?? 3) * T
    k.lunge(s.c.who, dx * 7, dy * 7)
    k.swing(s.c.who, s.c.dir)
    k.sfx('stab', 0.4)
    const b = ahead(s, len + 5)
    k.beam(ahead(s, 6), b, { look: 'blade', w: 2, ms: 200 })
    k.spark(b.x, b.y, { look: 'blade', size: 13, n: 4, delay: 30 })
    for (const side of [-1, 1]) k.beam(ahead(s, 9, side * 3), ahead(s, len * 0.75, side * 7), { look: 'blade', w: 1, ms: 170, delay: 30 })
    s.hits().forEach((h, i) => s.land(h, 35 + i * 28, { size: 2, look: 'blade', sound: 'stab' }))
    onHits((st, p) => st.kit.spray(p.x, p.y, { look: 'blade', n: 6, angle: [rad(st.deg) - 0.35, rad(st.deg) + 0.35], speed: [70, 170], life: [160, 320], drag: 3 }))(s)
  },

  /**
   * Heaven Rending: the blade raised over the head, a light at its point; then down, one cut through the ground itself
   * — the floor opens along it row by row, thrown apart to either side.
   */
  'heaven-rending': (s) => {
    const k = s.kit
    const [dx, dy] = s.dv
    const range = s.c.range ?? 4
    const WIND = 170, ROW = 36
    k.hop(s.c.who, 6, 250)
    k.recoil(s.c.who, -dx * 2, -dy * 2)
    const top = { x: s.me.x, y: s.me.y - 26 }
    k.beam({ x: top.x, y: s.me.y - 5 }, top, { look: 'blade', w: 2, ms: WIND + 90 })
    k.glow(top.x, top.y, { look: 'blade', r: 9, ms: WIND + 50, alpha: 0.9, grow: 1.7 })
    k.spark(top.x, top.y, { look: 'blade', size: 15, n: 0, delay: WIND - 50 })
    drawnIn(s, top, 6, 'blade', WIND - 30)
    k.sfx('charge', 0.28, 1.6)
    s.after(WIND, () => {
      const c = ahead(s, 10)
      k.lunge(s.c.who, dx * 6, dy * 6)
      k.swing(s.c.who, s.c.dir)
      k.slash(c.x, c.y, { look: 'blade', r: 27, span: 180, dir: s.deg, ms: 210 })
      k.slash(c.x, c.y, { look: 'blade', r: 32, span: 180, dir: s.deg, flip: true, delay: 45, ms: 220 })
      k.beam(ahead(s, 6), ahead(s, range * T + 8), { look: 'blade', w: 3, ms: 180 })
      k.flash(0xffffff, 0.12, 140)
      k.shake(2.4, 240)
      k.stop(40)
      k.sfx('cleave', 0.5)
      k.sfx('crash', 0.28, 1.1)
    })
    for (let i = 1; i <= range; i++)
      s.after(WIND + 30 + i * ROW, () => {
        const p = row(s, i)
        k.decal(p.x, p.y + 3, { look: 'earth', kind: 'crack', r: 11, ms: 1500 })
        for (const side of [-1, 1]) {
          const q = row(s, i, side * 0.7)
          const out = Math.atan2(dx * side, -dy * side)
          k.spray(q.x, q.y + 3, { look: 'earth', n: 5, angle: [out - 0.5, out + 0.5], speed: [50, 130], gravity: 200, life: [240, 460], size: [1, 3], floor: 6 })
          k.puff(q.x, q.y + 2, { look: 'earth', r: 5, alpha: 0.85 })
        }
        k.spark(p.x, p.y, { look: 'blade', size: 11, n: 2 })
      })
    for (const h of s.hits()) s.land(h, WIND + 30 + depthOf(s, s.c.hits![h]) * ROW, { size: 2, look: 'blade', sound: 'hit3' })
  },

  /** The blade home in its sheath: light drawn in along it, and the click. */
  'sheath-cut': (s) => {
    const k = s.kit
    const f = s.feet
    const h = hip(s)
    drawnIn(s, h, 9, 'blade', 190)
    k.ring(f.x, f.y, { look: 'blade', r: 22, ms: 220, inward: true })
    k.sfx('whoosh', 0.2, 1.6)
    s.after(200, () => {
      const p = hip(s)
      k.spark(p.x, p.y, { look: 'blade', size: 15, n: 0 })
      k.show('star', p.x, p.y, { look: 'blade', ms: 320, scale: 2, grow: 0.4, turn: 90, fade: 150 })
      k.ring(p.x, p.y, { look: 'blade', r: 7, air: true, ms: 180 })
      k.sigil(s.feet.x, s.feet.y, { pattern: 'blade', r: 12, look: 'blade', ms: 1000 })
      k.shake(0.5)
      k.sfx('sword', 0.36, 1.8)
    })
  },

  /** A cut thrown off the blade: a crescent of the edge's light, flying. */
  'wind-cutter': all(
    (s) => {
      const c = ahead(s, 9)
      s.kit.slash(c.x, c.y, { look: 'blade', r: 15, span: 150, dir: s.deg, ms: 170 })
      s.kit.lunge(s.c.who, s.dv[0] * 3, s.dv[1] * 3)
    },
    loose({ art: 'sword-crescent', look: 'blade', speed: 0.5, trail: 5, sound: 'slash2', pow: { size: 2, look: 'blade', sound: 'hit2' } }),
    onHits((s, p) => s.kit.slash(p.x - s.dv[0] * 6, p.y - s.dv[1] * 6, { look: 'blade', r: 12, span: 170, dir: s.deg, ms: 170 })),
  ),

  // ------------------------------------------------------------------ the Sword Saint

  /**
   * Iaido: gone, and there — a hair of light through everything on the way. Nothing has happened yet. Then the blade
   * clicks home in its sheath, and every cut opens at once.
   */
  iaido: (s) => {
    const k = s.kit
    const path = s.c.path ?? []
    const legs = path.length - 1
    if (legs < 1) return void s.landRest(0, 30, { size: 2, look: 'blade' })
    const LEG = 70
    const CLICK = legs * LEG + 130
    const p0 = feetOf(path[0])
    k.puff(p0.x, p0.y - 2, { look: 'earth', n: 2, spread: 4, r: 4 })
    k.sfx('whoosh', 0.36, 1.35)
    dash({ ms: LEG, streak: 0, slashes: false, hits: false, sound: false })(s)
    for (let i = 0; i < legs; i++) {
      const a = s.mid(path[i]), b = s.mid(path[i + 1])
      k.beam(a, b, { look: 'blade', w: 1, ms: CLICK - i * LEG + 260, delay: i * LEG + 20 })
      k.beam(a, b, { look: 'blade', w: 2, ms: 200, delay: CLICK })
    }
    s.after(CLICK, () => {
      const h = hip(s)
      k.spark(h.x, h.y, { look: 'blade', size: 13, n: 0 })
      k.show('star', h.x, h.y, { look: 'blade', ms: 260, scale: 2, grow: 0.4, turn: 90, fade: 120 })
      k.sfx('sword', 0.4, 1.8)
    })
    s.hits().forEach((h, i) => s.land(h, CLICK + 20 + i * 22, { bare: true }))
    onHits((st, p, h, i) => {
      const leg = Math.min(legs - 1, st.c.hits![h].n ?? 0)
      const way = Math.atan2(path[leg + 1].y - path[leg].y, path[leg + 1].x - path[leg].x)
      const deg = (way * 180) / PI
      k.slash(p.x, p.y, { look: 'blade', r: 16, span: 170, dir: deg + 90 + rnd(-20, 20), ms: 180 })
      k.slash(p.x, p.y, { look: 'blade', r: 20, span: 170, dir: deg - 90 + rnd(-20, 20), flip: true, delay: 40, ms: 180 })
      k.spark(p.x, p.y, { look: 'blade', size: 17, n: 9 })
      k.spray(p.x, p.y, { look: 'blade', n: 8, angle: [way - 0.4, way + 0.4], speed: [70, 180], life: [180, 360], drag: 3 })
      if (i === 0) (k.stop(45), k.shake(2.2), k.sfx('slash3', 0.42))
      else k.sfx('hit2', 0.26, 1 + i * 0.08)
    })(s)
  },

  /** Out over, back under: two shallow crescents that close like a swallow's tail, a feather or two where it turned. */
  'swallow-return': (s) => {
    const k = s.kit
    const path = s.c.path ?? []
    const legs = path.length - 1
    const MS = 95
    if (legs < 1) return void s.landRest(0, 40, { size: 2, look: 'blade', sound: 'hit2' })
    k.sfx('whoosh', 0.34)
    // the way is flown here, not by the stage's `dash` (which leaves the body unseen after a way of two legs): the
    // body's own likeness down the last leg, a shade of it down each before
    k.fly(s.c.who, feetOf(path[legs - 1]), { ms: MS, delay: (legs - 1) * MS, trail: 'blade', ease: 'Quad.easeOut' })
    for (let i = 0; i < legs; i++) {
      const a = s.mid(path[i]), b = s.mid(path[i + 1])
      const fa = feetOf(path[i]), fb = feetOf(path[i + 1])
      if (i < legs - 1) {
        k.ghost(s.c.who, { look: 'blade', at: fa, dx: fb.x - fa.x, dy: fb.y - fa.y, ms: MS + 50, alpha: 0.95, delay: i * MS })
        k.ghost(s.c.who, { look: 'blade', at: fb, ms: 240, alpha: 0.7, delay: (i + 1) * MS - 20 })
      }
      s.after(i * MS, () => k.puff(fa.x, fa.y - 2, { look: 'earth', r: 4 }))
      s.after(i * MS + 15, () => {
        span(s, a, b, 'blade', i % 2 === 1, 230)
        k.sfx('slash', 0.3, i % 2 ? 1.25 : 1)
      })
      s.after((i + 1) * MS, () => {
        if (i + 1 < legs) k.show('bird', b.x, b.y - 12, { look: 'blade', ms: 380, dy: -9, dx: (b.x - a.x) * 0.2, fade: 180 })
        for (let j = 0; j < 2; j++) k.show('feather', b.x + rnd(-6, 6), b.y - rnd(2, 10), { look: 'blade', ms: rnd(520, 800), dy: rnd(8, 16), dx: rnd(-6, 6), angle: rnd(0, 360), turn: rnd(-140, 140), fade: 260, ease: 'Sine.easeOut' })
      })
    }
    s.hits().forEach((h) => s.land(h, Math.min(legs - 1, s.c.hits![h].n ?? 0) * MS + MS * 0.7, { size: 2, look: 'blade', sound: 'hit2' }))
    onHits((st, p) => st.kit.spray(p.x, p.y, { look: 'blade', n: 6, speed: [50, 130], life: [160, 320], drag: 3 }))(s)
  },

  /** Two shades of oneself step out to either side, and the three cut by turns: more blades than there are hands, the last all three at once. */
  'phantom-sword-dance': (s) => {
    const k = s.kit
    const [dx, dy] = s.dv
    const n = Math.max(5, s.cuts)
    const STEP = 78
    for (const side of [-1, 1]) {
      k.ghost(s.c.who, { look: 'blade', dx: -dy * side * 14, dy: dx * side * 14, ms: n * STEP + 300, alpha: 0.8 })
      k.ghost(s.c.who, { look: 'blade', dx: -dy * side * 7, dy: dx * side * 7, ms: 260, alpha: 0.5 })
    }
    k.sfx('shimmer', 0.24, 1.4)
    for (let i = 0; i < n; i++) {
      const t = 50 + i * STEP
      const last = i === n - 1
      const side = last ? 0 : (i % 3) - 1
      s.after(t, () => {
        const c = ahead(s, 10, side * 13)
        const sgn = i % 2 ? 1 : -1
        if (last) {
          k.slash(c.x, c.y, { look: 'blade', r: 25, span: 200, dir: s.deg, ms: 210 })
          for (const o of [-1, 1]) k.slash(ahead(s, 10, o * 13).x, ahead(s, 10, o * 13).y, { look: 'blade', r: 17, span: 160, dir: s.deg + o * 25, flip: o > 0, ms: 200, delay: 25 })
          k.sfx('slash3', 0.42)
        } else {
          k.slash(c.x, c.y, { look: 'blade', r: 15 + (i % 2) * 3, span: 150, dir: s.deg + ((i * 47) % 70) - 35, flip: i % 2 === 1, ms: 170 })
          k.sfx('slash', 0.26, 1 + i * 0.06)
        }
        // a blade of light thrown across the three cells
        k.shot(ahead(s, T + rnd(-5, 5), sgn * 27), ahead(s, T + rnd(-5, 5), -sgn * 27), { art: 'sword', look: 'blade', ms: 85, trail: 5 })
        if (side === 0) (k.swing(s.c.who, s.c.dir), k.lunge(s.c.who, dx * (last ? 5 : 2), dy * (last ? 5 : 2)))
      })
      s.landCut(i, t + 40, 0, { size: last ? 2 : 1, look: 'blade', sound: last ? 'hit3' : i % 2 ? 'hit2' : 'hit' })
    }
    s.landRest(50 + (n - 1) * STEP + 40, 0, { size: 2, look: 'blade' })
  },

  /** The ground drawn short: a line along it from here to there, and one is there. */
  'flash-step': all(
    (s) => {
      const k = s.kit
      const path = s.c.path ?? []
      if (path.length < 2) return
      const a = feetOf(path[0]), b = feetOf(path[path.length - 1])
      const way = Math.atan2(b.y - a.y, b.x - a.x)
      k.beam({ x: a.x, y: a.y - 2 }, { x: b.x, y: b.y - 2 }, { look: 'blade', w: 1, ms: 320 })
      k.ring(a.x, a.y - 2, { look: 'blade', r: 11, ms: 200, inward: true })
      k.puff(a.x, a.y - 3, { look: 'earth', n: 2, r: 4, spread: 4 })
      for (const o of [-7, -13]) k.beam({ x: a.x - Math.sin(way) * 4, y: a.y + o }, { x: b.x - Math.sin(way) * 4, y: b.y + o }, { look: 'blade', w: 1, ms: 180, delay: 20 })
      s.after(60, () => {
        k.ring(b.x, b.y - 2, { look: 'blade', r: 13, ms: 240 })
        k.spray(b.x, b.y - 2, { look: 'earth', n: 6, angle: [way - 0.5, way + 0.5], speed: [40, 110], life: [200, 380], drag: 3, flat: true })
        k.shake(0.5)
      })
    },
    dash({ ms: 60, streak: 0, slashes: false, sound: 'whoosh' }),
  ),

  /**
   * Issen: everything drawn in to the hilt, and still. One line of light, the length of the hall — then only a hair
   * of it, hanging. A held breath — and everything the line crossed comes apart.
   */
  issen: (s) => {
    const k = s.kit
    const [dx, dy] = s.dv
    const range = s.c.range ?? 6
    const WIND = 200, CUT = WIND + 170
    // (the one blink of dark a path's last skill is allowed: the line is all there is to see in it)
    k.dim(0.5, 300, 0x04060c)
    k.ring(s.feet.x, s.feet.y, { look: 'blade', r: 28, ms: WIND, inward: true })
    drawnIn(s, hip(s), 12, 'blade', WIND - 20)
    k.glow(hip(s).x, hip(s).y, { look: 'blade', r: 6, ms: WIND, alpha: 0.9, grow: 2.2 })
    k.recoil(s.c.who, -dx * 2.5, -dy * 2.5)
    k.sfx('charge', 0.3, 1.9)
    s.after(WIND, () => {
      // the draw: seen a moment as light, then only a hair of it left hanging the length of the hall
      k.beam(ahead(s, 3), ahead(s, range * T + 10), { look: 'blade', w: 4, ms: 90 })
      k.beam(ahead(s, 3), ahead(s, range * T + 10), { look: 'blade', w: 2, ms: 200 })
      k.beam(ahead(s, 3), ahead(s, range * T + 10), { look: 'blade', w: 1, ms: 640, delay: 60 })
      for (const side of [-1, 1]) k.beam(ahead(s, 6, side * T), ahead(s, range * T + 4, side * T), { look: 'blade', w: 1, ms: 440, delay: 25 })
      k.ghost(s.c.who, { look: 'blade', dx: dx * 16, dy: dy * 16, ms: 280, alpha: 0.85 })
      k.lunge(s.c.who, dx * 8, dy * 8)
      k.swing(s.c.who, s.c.dir)
      k.flash(0xffffff, 0.16, 150)
      k.stop(50)
      k.sfx('sword', 0.5, 1.3)
    })
    for (const h of s.hits()) s.land(h, CUT + depthOf(s, s.c.hits![h]) * 9, { bare: true })
    s.after(CUT, () => {
      k.beam(ahead(s, 3), ahead(s, range * T + 10), { look: 'blade', w: 3, ms: 150 })
      // the cut itself, come after its light: the whole lane's width, gone down it faster than the eye
      k.shot(ahead(s, 8), ahead(s, range * T + 6), { art: 'sword-wave', look: 'blade', ms: 120, trail: 3, glow: 20 })
      for (let i = 1; i <= range; i++)
        for (const side of [-1, 1]) {
          const q = row(s, i, side * 0.4)
          const out = Math.atan2(dx * side, -dy * side)
          k.spray(q.x, q.y, { look: 'blade', n: 4, angle: [out - 0.4, out + 0.4], speed: [60, 170], life: [200, 420], drag: 2.4, delay: i * 9 })
        }
      k.shake(s.c.hits?.length ? 3.2 : 1.8, 300)
      k.sfx('slash3', 0.5, 0.85)
      const h = hip(s)
      k.show('star', h.x, h.y, { look: 'blade', ms: 280, scale: 2, grow: 0.4, turn: 90, fade: 130 })
    })
    onHits((st, p, _h, i) => {
      const deg = st.deg + 90 + rnd(-22, 22)
      k.slash(p.x, p.y, { look: 'blade', r: 18, span: 180, dir: deg, ms: 190 })
      k.slash(p.x, p.y, { look: 'blade', r: 23, span: 180, dir: deg + 180, flip: true, delay: 40, ms: 200 })
      k.spark(p.x, p.y, { look: 'blade', size: 23, n: 12 })
      k.glow(p.x, p.y, { look: 'blade', r: 20, ms: 180, alpha: 0.8 })
      if (i === 0) (k.stop(40), k.sfx('hit3', 0.44, 0.9))
    })(s)
  },

  /** Still water: the floor under one a mirror, a drop let fall into it, the rings going out slow. */
  'mirror-stance': (s) => {
    const k = s.kit
    const f = s.feet
    const dur = (s.c.ticks ?? 40) * 100
    // a breath drawn in, and everything round one goes still
    k.ring(f.x, f.y, { look: 'blade', r: 30, ms: 260, inward: true })
    drawnIn(s, s.me, 14, 'blade', 240)
    k.recoil(s.c.who, -s.dv[0], -s.dv[1])
    k.sfx('shimmer', 0.24, 0.8)
    s.after(260, () => {
      const g = s.feet, m = s.me
      // the still water one stands on for as long as the stance holds, one's own shape in it
      k.decal(g.x, g.y + 1, { look: 'blade', kind: 'mirror', r: 26, ms: dur - 260 })
      k.ghost(s.c.who, { look: 'blade', dy: 6, ms: 1100, alpha: 0.34 })
      k.pillar(g.x, g.y + 1, { look: 'blade', w: 3, h: 84, from: 'sky', ms: 380 })
      k.ring(g.x, g.y, { look: 'blade', r: 27, ms: 420 })
      k.spark(m.x, m.y - 12, { look: 'blade', size: 17, n: 0 })
      k.flash(0xffffff, 0.07, 200)
      k.sfx('sword', 0.3, 1.5)
    })
    // one drop into it, before one: the rings go out and nothing else moves
    k.show('drop', f.x + s.dv[0] * 12 + 4, f.y + s.dv[1] * 8 - 40, { look: 'blade', ms: 240, delay: 320, dy: 38, ease: 'Quad.easeIn', fade: 30 })
    s.after(560, () => {
      const g = s.feet
      const at = { x: g.x + s.dv[0] * 12 + 4, y: g.y + s.dv[1] * 8 }
      for (let i = 0; i < 3; i++) k.ring(at.x, at.y, { look: 'blade', r: 7 + i * 8, ms: 520 + i * 160, delay: i * 150 })
      k.spray(at.x, at.y - 1, { look: 'blade', n: 6, angle: [-PI * 0.7, -PI * 0.3], speed: [30, 80], gravity: 220, life: [200, 380], floor: 2 })
      k.sfx('water', 0.24, 1.5)
    })
    // while it holds, the water answers every breath; as it ends, it closes
    for (let t = 1300; t < dur - 500; t += 800) s.after(t, () => k.ring(s.feet.x, s.feet.y, { look: 'blade', r: 22, ms: 760 }))
    s.after(dur - 240, () => k.ring(s.feet.x, s.feet.y, { look: 'blade', r: 26, ms: 240, inward: true }))
  },

  /** A cut that leaves the blade and does not stop: a great crescent through everything in its line, the air torn after it. */
  'void-slash': all(
    (s) => {
      const k = s.kit
      const c = ahead(s, 10)
      k.slash(c.x, c.y, { look: 'blade', r: 23, span: 190, dir: s.deg, ms: 200 })
      k.lunge(s.c.who, s.dv[0] * 5, s.dv[1] * 5)
      k.ring(s.feet.x, s.feet.y, { look: 'blade', r: 15, ms: 220 })
      k.sfx('slash3', 0.4, 0.9)
    },
    loose({ art: 'sword-wave', look: 'blade', speed: 0.4, trail: 3, glow: 16, sound: false, pow: { size: 2, look: 'blade', sound: 'slash2' }, onEnd: (s, end, ms) => s.after(ms, () => (s.kit.spark(end.x, end.y, { look: 'blade', size: 17, n: 8 }), s.kit.ring(end.x, end.y, { look: 'blade', r: 12, air: true, ms: 220 }))) }),
    (s) => {
      const k = s.kit
      const len = s.c.lines?.[0]?.len ?? 6
      k.beam(ahead(s, 8), ahead(s, len * T + 6), { look: 'blade', w: 1, ms: 520, delay: 70 })
      for (let i = 1; i <= len; i++)
        for (const side of [-1, 1]) {
          const a = ahead(s, i * T - 6, side * 6), b = ahead(s, i * T - 18, side * 15)
          k.beam(a, b, { look: 'blade', w: 1, ms: 170, delay: (i * T) / 0.4 + 20 })
        }
    },
    onHits((s, p) => {
      s.kit.slash(p.x - s.dv[0] * 7, p.y - s.dv[1] * 7, { look: 'blade', r: 15, span: 180, dir: s.deg, ms: 180 })
      s.kit.spray(p.x, p.y, { look: 'blade', n: 8, angle: [rad(s.deg) - 0.5, rad(s.deg) + 0.5], speed: [70, 180], life: [180, 360], drag: 3 })
    }),
  ),

  /** Ten Thousand Swords: every blade one has ever drawn leaves for the sky in a ring — and the circle on the ground says where they come home. */
  'ten-thousand-swords': (s) => {
    const k = s.kit
    const f = s.feet, me = s.me
    const r = ((s.c.radius ?? 2) + 0.5) * T
    planted.delete(s.c.who)
    // (the dark lifts as the last sword comes down: the light comes back with it)
    k.dim(0.5, 3300, 0x04060c)
    k.sigil(f.x, f.y, { pattern: 'blade', r: Math.round(r), look: 'blade', ms: 4400 })
    k.ring(f.x, f.y, { look: 'blade', r: Math.round(r), ms: 420 })
    k.ring(f.x, f.y, { look: 'blade', r: Math.round(r * 0.55), ms: 340, delay: 90 })
    k.hop(s.c.who, 4, 420)
    k.sfx('sword', 0.4, 0.9)
    k.sfx('shimmer', 0.3)
    // every sword the stance ever held goes up off it, a fan of them into the dark
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * PI * 2
      k.shot({ x: me.x + Math.cos(a) * 6, y: me.y - 2 }, { x: me.x + Math.cos(a) * r * 0.9, y: me.y - 150 + Math.sin(a) * 12 }, { art: 'sword-rain', look: 'blade', ms: 250, delay: 50 + i * 20, trail: 4, ease: 'Quad.easeIn' })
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
        art: 'sword-rain', look: 'blade', n: 14, height: 132, slant: 6, ms: 120, over: 480, trail: true,
        pow: { size: 1, look: 'blade', sound: 'stab' }, sound: 'hit3',
        onGround: (st, p) => {
          const img = st.kit.show('sword-rain', p.x, p.y - 8, { look: 'blade', angle: 90 + rnd(-8, 8), ms: Math.max(200, stay - (performance.now() - began)), fade: 120, depth: standing(p.y + 5) })
          mine.push({ p, img })
          st.kit.ring(p.x, p.y + 4, { look: 'blade', r: 6, ms: 180 })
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
      k.shot({ x: p.x, y: p.y - 8 }, { x: high.x + rnd(-3, 3), y: high.y + rnd(-14, 14) }, { art: 'sword-rain', look: 'blade', ms: GATHER - rnd(0, 70), ease: 'Quad.easeIn', trail: 5 })
    }
    k.ring(c.x, c.y, { look: 'blade', r: Math.round(r), ms: GATHER + 60, inward: true })
    k.sfx('shimmer', 0.36, 1.3)
    k.sfx('launch', 0.3, 0.8)
    s.after(GATHER, () => {
      k.show('sword-one', high.x, high.y, { look: 'blade', angle: 90, scale: 0.5, grow: 2, ms: HANG, fade: 1, ease: 'Back.easeOut' })
      k.glow(high.x, high.y, { look: 'blade', r: 30, ms: HANG + DROP, alpha: 0.5 })
      k.spark(high.x, high.y, { look: 'blade', size: 21, n: 8 })
      k.ring(high.x, high.y, { look: 'blade', r: 15, ms: 200, air: true })
      k.sfx('sword', 0.44, 0.7)
    })
    s.after(GATHER + HANG, () => k.show('sword-one', high.x, high.y, { look: 'blade', angle: 90, ms: DROP, fade: 1, dy: 62, ease: 'Quad.easeIn' }))
    s.landRest(down, 0, { size: 2, look: 'blade', sound: 'stab' })
    s.after(down, () => {
      // it stands behind the one who called it, a moment, and its light goes out over the whole ring
      k.show('sword-one', c.x, c.y - 25, { look: 'blade', angle: 90, ms: 760, fade: 320, depth: standing(c.y - 1) })
      k.decal(c.x, c.y + 3, { kind: 'crack', look: 'earth', r: 13, ms: 1700 })
      k.ring(c.x, c.y + 3, { look: 'blade', r: Math.round(r), ms: 380 })
      k.ring(c.x, c.y + 3, { look: 'blade', r: Math.round(r * 0.62), ms: 300, delay: 70 })
      k.spray(c.x, c.y + 3, { look: 'blade', n: 26, angle: [-PI, 0], speed: [60, 190], gravity: 240, life: [260, 560], size: [1, 3], floor: 4 })
      k.spray(c.x, c.y + 3, { look: 'earth', n: 10, angle: [-PI * 0.9, -PI * 0.1], speed: [40, 110], gravity: 260, life: [240, 460], floor: 3 })
      // and a cut thrown down every way off it
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * PI * 2
        k.shot({ x: c.x + Math.cos(a) * 8, y: c.y + 3 + Math.sin(a) * 5 }, { x: c.x + Math.cos(a) * r, y: c.y + 3 + Math.sin(a) * r * 0.62 }, { art: 'sword-crescent', look: 'blade', ms: 190, ease: 'Quad.easeOut', trail: 6, depth: standing(c.y + 3 + Math.sin(a) * r * 0.62) })
      }
      k.flash(0xffffff, 0.12, 150)
      k.shake(4, 320)
      k.stop(55)
      k.sfx('slash3', 0.46, 0.8)
      k.sfx('thud', 0.4, 0.7)
    })
  },

  // ------------------------------------------------------------------ the Sacrificer

  /** One's own palm opened: the blood falls, the circle under one drinks it, and it comes back up as strength. */
  'blood-offering': (s) => {
    const k = s.kit
    const f = s.feet, me = s.me
    price(s, 1.5)
    bleed(s, me, 5)
    k.decal(f.x, f.y + 1, { look: 'blood', kind: 'pool', r: 9, ms: 1500, delay: 220 })
    k.sigil(f.x, f.y, { pattern: 'hex', r: 17, look: 'pain', ms: 1300, delay: 260 })
    s.after(400, () => {
      const g = s.feet, m = s.me
      k.ring(g.x, g.y, { look: 'pain', r: 22, ms: 300 })
      k.pillar(g.x, g.y + 1, { look: 'pain', w: 4, h: 56, from: 'ground', ms: 360 })
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * PI * 2
        k.shot({ x: g.x + Math.cos(a) * 16, y: g.y + Math.sin(a) * 7 }, { x: m.x + Math.cos(a + 1.6) * 4, y: m.y - 14 }, { art: 'needle', look: 'pain', ms: 300, delay: i * 18, arc: 7, scale: 0.6 })
      }
      k.glow(m.x, m.y, { look: 'pain', r: 18, ms: 340, alpha: 0.7 })
      k.sfx('magic2', 0.3, 0.8)
    })
  },

  /** Round twice, and what the edge takes it throws: blood off it in a spiral, falling where it will. */
  'crimson-whirl': (s) => {
    const k = s.kit
    const turns = Math.max(2, s.cuts)
    cut({ look: 'pain', round: true, r: 22, stagger: 150, lunge: 0, count: turns, pow: { size: 1, look: 'blood', sound: 'hit2' }, sound: 'slash3' })(s)
    for (let i = 0; i < turns; i++)
      s.after(i * 150 + 30, () => {
        const f = s.feet, me = s.me
        k.ring(f.x, f.y, { look: 'pain', r: 24 + i * 4, ms: 250 })
        for (let j = 0; j < 9; j++) {
          const a = (j / 9) * PI * 2 + i * 0.35
          k.spray(me.x + Math.cos(a) * 14, me.y + Math.sin(a) * 8, { look: 'blood', n: 2, angle: [a + PI / 2 - 0.35, a + PI / 2 + 0.35], speed: [60, 150], gravity: 180, life: [240, 460], size: [1, 2], floor: 12 })
        }
        for (let j = 0; j < 3; j++) {
          const a = rnd(0, PI * 2), d = rnd(18, 30)
          k.decal(f.x + Math.cos(a) * d, f.y + Math.sin(a) * d * 0.55, { look: 'blood', kind: 'pool', r: 3 + Math.round(rnd(0, 2)), ms: 1300, delay: 220 })
        }
      })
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
    k.glow(edge.x, edge.y, { look: 'pain', r: 7, ms: WIND + 40, alpha: 0.85, grow: 2 })
    s.after(WIND, () => {
      const c = ahead(s, 10)
      k.lunge(s.c.who, dx * 7, dy * 7)
      k.swing(s.c.who, s.c.dir)
      k.slash(c.x, c.y, { look: 'pain', r: 27, span: 200, dir: s.deg, ms: 220 })
      k.slash(c.x, c.y, { look: 'blood', r: 32, span: 200, dir: s.deg, flip: true, delay: 45, ms: 240 })
      k.spray(c.x, c.y, { look: 'blood', n: 22, angle: [rad(s.deg) - 1.1, rad(s.deg) + 1.1], speed: [70, 200], gravity: 220, life: [300, 620], size: [1, 3], floor: 12 })
      k.sfx('cleave', 0.5, 0.9)
    })
    s.landRest(WIND + 50, 0, { size: 3, look: 'pain', sound: 'hit3' })
    onHits((st, p) => bleed(st, p, 4))(s)
  },

  /** The heart, twice — and then it does not slow: the body shakes with it, red going up off it. */
  frenzy: (s) => {
    const k = s.kit
    for (const [t, r] of [[0, 11], [170, 17]] as const)
      s.after(t, () => {
        const f = s.feet, me = s.me
        k.ring(f.x, f.y, { look: 'pain', r, ms: 220 })
        k.ring(me.x, me.y, { look: 'pain', r: r - 3, ms: 200, air: true })
        k.tint(s.c.who, 0xff4a6a, 60)
        k.recoil(s.c.who, rnd(-2.5, 2.5), rnd(-1, 1))
        k.sfx('thud', 0.3, t ? 1.5 : 1.3)
      })
    s.after(340, () => {
      const f = s.feet, me = s.me
      for (let i = 0; i < 8; i++) {
        const x = me.x + rnd(-10, 10)
        k.beam({ x, y: me.y + 8 }, { x, y: me.y - rnd(10, 24) }, { look: 'pain', w: 1, ms: 200, delay: i * 26 })
      }
      k.spray(f.x, f.y - 2, { look: 'pain', n: 14, angle: [-PI * 0.9, -PI * 0.1], speed: [40, 110], gravity: -60, life: [300, 600], spread: 8 })
      k.ghost(s.c.who, { look: 'pain', ms: 380, scale: 1.2, alpha: 0.6 })
      k.recoil(s.c.who, rnd(-2, 2), 0)
      k.shake(1.2)
      k.sfx('howl', 0.3, 1.6)
    })
  },

  /**
   * The Sixth Suffering: the Five stand round one as signs, and each is driven in as a nail. Then the one past them
   * shows itself overhead, and comes down — and what gets up is not quite what knelt.
   */
  'sixth-suffering': (s) => {
    const k = s.kit
    const R = 30
    const T6 = 120 + 5 * 110 + 170
    k.sigil(s.feet.x, s.feet.y, { pattern: 'hex', r: 26, look: 'pain', ms: T6 + 1400 })
    k.sfx('toll', 0.45, 0.7)
    for (let i = 0; i < 5; i++) {
      const a = -PI / 2 + ((i + 0.5) / 5) * PI * 2
      const t = 120 + i * 110
      const from = (): P => ({ x: s.me.x + Math.cos(a) * R, y: s.me.y + Math.sin(a) * R * 0.75 })
      const p0 = from()
      k.show('rune', p0.x, p0.y, { look: 'pain', ms: t + 30, fade: 40, grow: 1.5, delay: i * 30 })
      s.after(t, () =>
        k.shot(from(), s.me, {
          art: 'sword-nail', look: 'pain', ms: 80, trail: 5,
          onArrive: () => {
            const m = s.me
            k.spark(m.x, m.y, { look: 'blood', size: 13, n: 5 })
            k.spray(m.x, m.y, { look: 'blood', n: 6, angle: [a + PI - 0.5, a + PI + 0.5], speed: [50, 130], gravity: 200, life: [240, 460], floor: 10 })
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
      k.show('sword-nail', m.x, m.y - 46, { look: 'pain', angle: 90, scale: 2, ms: 280, dy: 5, fade: 20 })
      k.glow(m.x, m.y - 46, { look: 'pain', r: 16, ms: 280, alpha: 0.8 })
      k.sfx('charge', 0.3, 0.7)
    })
    s.after(T6, () => {
      const m0 = s.me
      k.shot({ x: m0.x, y: m0.y - 40 }, m0, {
        art: 'sword-nail', look: 'pain', ms: 70, scale: 2, trail: 3,
        onArrive: () => {
          const m = s.me, f = s.feet
          k.stop(50)
          k.flash(0xd02a52, 0.16, 260)
          k.spark(m.x, m.y, { look: 'pain', size: 23, n: 14 })
          for (let i = 0; i < 3; i++) k.ring(f.x, f.y, { look: i === 1 ? 'blood' : 'pain', r: 20 + i * 14, ms: 380 + i * 60, delay: i * 70 })
          k.pillar(f.x, f.y + 1, { look: 'pain', w: 5, h: 120, from: 'ground', ms: 420 })
          k.spray(m.x, m.y, { look: 'blood', n: 26, speed: [60, 190], gravity: 200, life: [340, 700], size: [1, 3], floor: 12 })
          k.hop(s.c.who, 7, 420)
          k.ghost(s.c.who, { look: 'pain', ms: 520, scale: 1.35, alpha: 0.7 })
          // the five it was nailed by burn on at their places
          for (let i = 0; i < 5; i++) {
            const a = -PI / 2 + ((i + 0.5) / 5) * PI * 2
            k.flame(f.x + Math.cos(a) * 24, f.y + Math.sin(a) * 12 + 2, { look: 'pain', h: 12, ms: 1100, delay: 60 + i * 50 })
          }
          k.shake(2.4, 300)
          k.sfx('blast', 0.46, 0.8)
          k.sfx('howl', 0.3, 0.7)
        },
      })
    })
    for (let j = 0; j < 6; j++) s.after(T6 + 220 + j * 150, () => k.spray(s.feet.x, s.feet.y - 2, { look: 'pain', n: 4, angle: [-PI * 0.75, -PI * 0.25], speed: [30, 80], gravity: -50, life: [400, 800], spread: 8 }))
  },

  /** The blade held up and fed: steel going red as it drinks, then back in the hand. */
  'flesh-for-blade': (s) => {
    const k = s.kit
    const me = s.me
    price(s)
    const b = raised(s, 'steel', 300)
    for (let i = 0; i < 7; i++) k.shot({ x: me.x + rnd(-4, 4), y: me.y + rnd(-2, 4) }, lerp(b.hilt, b.tip, i / 6), { art: 'drop', look: 'blood', ms: 190, delay: 40 + i * 28 })
    s.after(240, () => {
      const red = raised(s, 'pain', 560)
      const mid = lerp(red.hilt, red.tip, 0.5)
      k.glow(mid.x, mid.y, { look: 'pain', r: 13, ms: 320, alpha: 0.8 })
      k.spark(red.tip.x, red.tip.y, { look: 'pain', size: 13, n: 4 })
      k.ring(s.feet.x, s.feet.y, { look: 'pain', r: 14, ms: 260 })
      k.sfx('sword', 0.3, 0.8)
      s.after(480, () => k.spray(mid.x, mid.y, { look: 'pain', n: 12, speed: [10, 40], gravity: 70, life: [400, 800], spread: 6 }))
    })
  },

  /** What one bears, sent out: it goes as rings, and reaches each of them as a vein of red through the air. */
  'pain-spread': (s) => {
    const k = s.kit
    const WIND = 90
    price(s, 1.5)
    wave({ look: 'pain', wind: WIND, rings: 3, speed: 0.34, sound: false, pow: false })(s)
    s.after(WIND, () => (k.sfx('magic2', 0.3, 0.7), k.sfx('hit3', 0.24, 0.7)))
    for (const h of s.hits()) s.after(Math.max(0, (s.lands.get(h) ?? WIND) - 70), () => k.bolt(s.me, s.hitP(h), { look: 'pain', forks: 1, w: 1, ms: 190, jag: 4 }))
    onHits((st, p) => {
      st.pow(p, { size: 2, look: 'pain', sound: 'hit2' })
      st.kit.show('thorn', p.x, p.y - 13, { look: 'pain', ms: 520, dy: -5, fade: 220, scale: 1 })
      bleed(st, p, 3)
    })(s)
  },

  /**
   * The Final Offering: everything one has left goes up out of the body into a blade of blood stood over the head —
   * and it comes down the length of the hall, the floor opening under it row by row. What was spent rains after.
   */
  'final-offering': (s) => {
    const k = s.kit
    const [dx, dy] = s.dv
    const range = s.c.range ?? 5
    const WIND = 430, ROW = 42
    k.dim(0.6, WIND + range * ROW + 500, 0x14020a)
    price(s, 2)
    k.sfx('toll', 0.4, 0.6)
    k.sfx('charge', 0.34, 0.7)
    k.sigil(s.feet.x, s.feet.y, { pattern: 'hex', r: 20, look: 'pain', ms: WIND + 700 })
    k.hop(s.c.who, 5, WIND)
    const me = s.me
    for (let i = 0; i < 14; i++) k.shot({ x: me.x + rnd(-5, 5), y: me.y + rnd(-3, 5) }, { x: me.x + rnd(-2, 2), y: me.y - rnd(16, 52) }, { art: 'drop', look: 'blood', ms: rnd(170, 290), delay: i * 22 })
    // the blade of it, growing
    k.show('sword-offering', me.x, me.y - 6, { look: 'pain', angle: -90, originX: 0, scale: 0.3, grow: 1 / 0.3, ms: WIND + 30, fade: 30, ease: 'Quad.easeIn' })
    k.glow(me.x, me.y - 30, { look: 'pain', r: 14, ms: WIND, alpha: 0.55, grow: 1.8 })
    s.after(WIND, () => {
      const c = ahead(s, 12)
      k.lunge(s.c.who, dx * 8, dy * 8)
      k.swing(s.c.who, s.c.dir)
      k.slash(c.x, c.y, { look: 'pain', r: 32, span: 200, dir: s.deg, ms: 240 })
      k.slash(c.x, c.y, { look: 'blood', r: 38, span: 200, dir: s.deg, flip: true, delay: 50, ms: 260 })
      // the stroke itself is a hair of red the length of the hall: what it opens is told row by row
      k.beam(ahead(s, 6), ahead(s, range * T + 10), { look: 'pain', w: 4, ms: 170 })
      k.beam(ahead(s, 6), ahead(s, range * T + 10), { look: 'blood', w: 1, ms: 700, delay: 60 })
      k.flash(0xd02a52, 0.16, 220)
      k.stop(90)
      k.shake(4, 380)
      k.sfx('cleave', 0.55, 0.7)
      k.sfx('blast', 0.4, 0.8)
    })
    for (let i = 1; i <= range; i++)
      s.after(WIND + 40 + i * ROW, () => {
        const p = row(s, i)
        k.decal(p.x, p.y + 3, { look: 'earth', kind: 'crack', r: 12, ms: 1800 })
        k.decal(p.x + rnd(-8, 8), p.y + 3, { look: 'blood', kind: 'pool', r: 7, ms: 1800 })
        // thrown up either side of the line (the line itself is left clear: who stands on it is seen struck)
        for (const side of [-1, 1]) {
          const q = row(s, i, side * 0.75)
          const out = Math.atan2(dx * side, -dy * side)
          k.flame(q.x, q.y + 6, { look: 'pain', h: 13 + (i % 2) * 5, ms: 460 })
          k.slash(q.x, q.y, { look: 'blood', r: 11, span: 130, dir: (out * 180) / PI, flip: side > 0, ms: 200 })
          k.spray(q.x, q.y, { look: 'blood', n: 7, angle: [out - 0.9, out + 0.9], speed: [60, 170], gravity: 260, life: [300, 620], size: [1, 3], floor: 8 })
        }
        k.spark(p.x, p.y, { look: 'pain', size: 13, n: 3 })
        k.shake(1.4)
        if (i % 2) k.sfx('boom', 0.26, 0.8 + i * 0.05)
      })
    for (const h of s.hits()) s.land(h, WIND + 40 + depthOf(s, s.c.hits![h]) * ROW, { size: 3, look: 'pain', sound: 'hit3' })
    onHits((st, p) => bleed(st, p, 4))(s)
    s.after(WIND + 40 + range * ROW + 120, () => {
      k.recoil(s.c.who, -dx * 3, -dy * 3)
      for (let i = 0; i < 16; i++) {
        const q = row(s, rnd(0.5, range), rnd(-1.2, 1.2))
        k.show('drop', q.x, q.y - 44, { look: 'blood', dy: 44, ms: rnd(300, 480), delay: i * 28, ease: 'Quad.easeIn', fade: 50 })
      }
    })
  },

  // ------------------------------------------------------------------ the Spellblade

  /** Fire laid on the blade: it runs up the steel from the hilt, and the steel keeps it. */
  'flame-enchant': (s) => {
    const k = s.kit
    const f = s.feet
    raised(s, 'steel', 240)
    k.ring(f.x, f.y, { look: 'fire', r: 15, ms: 260, delay: 140 })
    k.sigil(f.x, f.y, { pattern: 'fire', r: 12, look: 'fire', ms: 900, delay: 140 })
    s.after(140, () => {
      const b = raised(s, 'fire', 640)
      for (let i = 0; i <= 4; i++) {
        const p = lerp(b.hilt, b.tip, i / 4)
        k.flame(p.x, p.y + 4, { look: 'fire', h: 9, ms: 520, delay: i * 45, depth: AIR })
      }
      k.glow(b.tip.x, b.tip.y + 6, { look: 'fire', r: 17, ms: 420, alpha: 0.8 })
      k.spray(b.tip.x, b.tip.y, { look: 'fire', n: 12, angle: [-PI * 0.75, -PI * 0.25], speed: [20, 60], gravity: -50, life: [400, 800], spread: 5, delay: 120 })
      k.sfx('flame', 0.36)
    })
  },

  /** Ice laid on the blade: it creeps up the steel, flakes fall off the edge, the floor rimes under one's feet. */
  'frost-enchant': (s) => {
    const k = s.kit
    const f = s.feet
    raised(s, 'steel', 240)
    k.decal(f.x, f.y + 1, { look: 'frost', kind: 'frost', r: 14, ms: 1300, delay: 140 })
    s.after(140, () => {
      const b = raised(s, 'frost', 640)
      for (let i = 0; i <= 4; i++) {
        const p = lerp(b.hilt, b.tip, i / 4)
        k.show('snow', p.x, p.y, { look: 'frost', ms: 560, delay: i * 45, dy: 12, dx: rnd(-6, 6), turn: 90, fade: 220 })
      }
      k.spark(b.tip.x, b.tip.y, { look: 'frost', size: 13, n: 4, delay: 240 })
      k.glow(b.tip.x, b.tip.y + 6, { look: 'frost', r: 15, ms: 420, alpha: 0.7 })
      const g = s.feet
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * PI * 2 + 0.4
        k.spike(g.x + Math.cos(a) * 14, g.y + Math.sin(a) * 6 + 3, { look: 'frost', h: 9, w: 7, delay: 40 + i * 40, hold: 320, flipX: i % 2 === 1 })
      }
      k.ring(g.x, g.y, { look: 'frost', r: 17, ms: 320 })
      k.sfx('ice', 0.34)
    })
  },

  /** Lightning called down on the raised blade — and it does not leave: it crawls on the steel and the hand. */
  'thunder-enchant': (s) => {
    const k = s.kit
    const f = s.feet
    raised(s, 'steel', 220)
    k.ring(f.x, f.y, { look: 'storm', r: 16, ms: 240, delay: 120 })
    k.sigil(f.x, f.y, { pattern: 'storm', r: 12, look: 'storm', ms: 900, delay: 120 })
    s.after(120, () => {
      const b = raised(s, 'storm', 640)
      k.bolt({ x: b.tip.x + rnd(-10, 10), y: b.tip.y - 110 }, b.tip, { look: 'storm', forks: 3, w: 2 })
      k.flash(0xe0f0ff, 0.1, 120)
      k.spark(b.tip.x, b.tip.y, { look: 'storm', size: 17, n: 8 })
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
  },

  /** Three lights stand about one, and each goes into the blade in its turn: fire, ice, lightning — and the steel holds all three. */
  'prism-enchant': (s) => {
    const k = s.kit
    k.sigil(s.feet.x, s.feet.y, { pattern: 'summon', r: 18, look: 'arcane', ms: 1400 })
    const b = raised(s, 'steel', 1000)
    k.sfx('shimmer', 0.3)
    ELEMENTS.forEach((e, i) => {
      const a0 = (i / 3) * PI * 2 - PI / 2
      const t = 170 + i * 150
      const m = s.me
      const from = { x: m.x + Math.cos(a0) * 22, y: m.y - 6 + Math.sin(a0) * 12 }
      const to = lerp(b.hilt, b.tip, 0.2 + i * 0.3)
      k.show('orb', from.x, from.y, { look: e.look, ms: t, fade: 30 })
      k.glow(from.x, from.y, { look: e.look, r: 9, ms: t, alpha: 0.6, grow: 1.1 })
      s.after(t, () =>
        k.shot(from, to, {
          art: 'orb', look: e.look, ms: 130, trail: true, glow: 10, arc: 6,
          onArrive: () => {
            raised(s, e.look, 160)
            k.spark(to.x, to.y, { look: e.look, size: 15, n: 6 })
            k.ring(s.feet.x, s.feet.y, { look: e.look, r: 12 + i * 5, ms: 260 })
            k.sfx(e.sound, 0.24, 1.3)
          },
        }),
      )
    })
    s.after(170 + 3 * 150 + 60, () => {
      const m = s.me
      const lit = raised(s, 'arcane', 460)
      k.spark(lit.tip.x, lit.tip.y, { look: 'arcane', size: 23, n: 0 })
      ELEMENTS.forEach((e, i) => {
        k.ring(s.feet.x, s.feet.y, { look: e.look, r: 18 + i * 7, ms: 340, delay: i * 50 })
        // the three thrown off the point as one light split: a fan of them, and each round the body once
        const a = -PI / 2 + (i - 1) * 0.62
        k.beam(lit.tip, { x: lit.tip.x + Math.cos(a) * 44, y: lit.tip.y + Math.sin(a) * 44 }, { look: e.look, w: 2, ms: 300, delay: i * 30 })
        k.slash(m.x, m.y - 2, { look: e.look, r: 19 + i * 5, span: 230, dir: i * 120 - 90, ms: 280, delay: 60 + i * 55 })
        k.spray(lit.tip.x, lit.tip.y, { look: e.look, n: 7, angle: [a - 0.3, a + 0.3], speed: [70, 180], gravity: 120, life: [260, 520], size: [1, 2] })
      })
      k.glow(m.x, m.y - 10, { look: 'arcane', r: 24, ms: 320, alpha: 0.8 })
      k.flash(0xffffff, 0.08, 160)
      k.shake(2)
      k.sfx('magic3', 0.36, 1.2)
    })
  },

  /** A cut of fire: the crescent burns, and the three cells it crossed burn after it. */
  'flame-slash': all(
    cut({ look: 'fire', r: 22, span: 190, lunge: 4, echo: true, pow: { size: 2, look: 'fire', sound: 'fire' }, sound: 'slash2' }),
    (s) => {
      const k = s.kit
      ;(s.c.cells ?? []).forEach((c, i) => {
        const p = s.cell(c)
        k.flame(p.x, p.y + 5, { look: 'fire', n: 3, spread: 5, ms: 640, delay: 50 + i * 30, h: 13 })
        k.decal(p.x, p.y + 3, { look: 'fire', kind: 'scorch', r: 7, ms: 1200, delay: 60 })
      })
      const c = ahead(s, 12)
      k.spray(c.x, c.y, { look: 'fire', n: 16, angle: [rad(s.deg) - 1.2, rad(s.deg) + 1.2], speed: [50, 150], gravity: -40, life: [300, 640], size: [1, 2] })
      s.after(40, () => k.sfx('flame', 0.3))
    },
  ),

  /** A thrust, and lightning let go off the point: it runs the whole line. */
  'thunder-thrust': (s) => {
    const k = s.kit
    const [dx, dy] = s.dv
    const len = (s.c.lines?.[0]?.len ?? 4) * T
    k.lunge(s.c.who, dx * 7, dy * 7)
    k.swing(s.c.who, s.c.dir)
    k.sfx('stab', 0.34)
    k.beam(ahead(s, 6), ahead(s, 17), { look: 'blade', w: 3, ms: 170 })
    s.after(40, () => {
      const a = ahead(s, 13), b = ahead(s, len + 6)
      k.bolt(a, b, { look: 'storm', forks: 4, w: 2, ms: 240 })
      k.beam(a, b, { look: 'storm', w: 1, ms: 240 })
      k.spark(a.x, a.y, { look: 'storm', size: 13, n: 4 })
      k.spark(b.x, b.y, { look: 'storm', size: 17, n: 8 })
      k.flash(0xe0f0ff, 0.08, 100)
      k.sfx('thunder', 0.34, 1.45)
    })
    s.hits().forEach((h, i) => s.land(h, 55 + i * 22, { size: 2, look: 'storm', sound: false }))
    onHits((st, p) => {
      st.kit.show('zap', p.x + rnd(-5, 5), p.y - 11, { look: 'storm', ms: 280, fade: 120 })
      st.kit.bolt({ x: p.x - 7, y: p.y - 8 }, { x: p.x + 6, y: p.y + 6 }, { look: 'storm', forks: 0, w: 1, ms: 150, jag: 3 })
    })(s)
  },

  /** One turn with ice on the edge: where it has passed, ice stands up out of the floor. */
  'frost-ring': all(
    cut({ look: 'frost', round: true, r: 23, lunge: 0, count: 1, pow: { size: 2, look: 'frost', sound: 'ice' }, sound: 'slash3' }),
    (s) => {
      const k = s.kit
      const f = s.feet
      k.decal(f.x, f.y, { look: 'frost', kind: 'frost', r: 26, ms: 1500 })
      k.ring(f.x, f.y, { look: 'frost', r: 27, ms: 300 })
      const cells = [...(s.c.cells ?? [])].sort((a, b) => Math.atan2(a.y - s.c.y, a.x - s.c.x) - Math.atan2(b.y - s.c.y, b.x - s.c.x))
      cells.forEach((c, i) => {
        const p = s.cell(c)
        k.spike(p.x + rnd(-2, 2), p.y + 6, { look: 'frost', h: 14 + (i % 2) * 4, w: 9, delay: 40 + i * 22, hold: 380, flipX: i % 2 === 1 })
      })
      for (let i = 0; i < 8; i++) k.show('snow', f.x + rnd(-24, 24), f.y - rnd(8, 26), { look: 'frost', ms: rnd(500, 800), dy: 10, dx: rnd(-5, 5), turn: 120, fade: 200, delay: 80 + i * 30 })
    },
  ),

  /** A Falling Star: up, fire off the blade the whole way — and down on them, the floor broken and burning where it lands. */
  'meteor-cut': (s) => {
    const k = s.kit
    const path = s.c.path ?? []
    const MS = path.length > 1 ? 300 : 150
    const land = s.cell(s.c.at ?? s.c)
    const p0 = s.cell(s.c)
    k.puff(p0.x, p0.y + 5, { look: 'earth', n: 3, spread: 6, r: 5 })
    if (path.length > 1) dash({ how: 'leap', ms: MS, arc: 34, hits: false, look: 'fire', sound: 'jump' })(s)
    else (k.hop(s.c.who, 14, MS), k.sfx('jump', 0.3))
    k.sigil(land.x, land.y + 2, { pattern: 'fire', r: 22, look: 'fire', ms: MS + 380 })
    k.beam({ x: land.x - s.dv[0] * 26 - 8, y: land.y - 92 }, { x: land.x, y: land.y - 4 }, { look: 'fire', w: 3, ms: 140, delay: MS - 110 })
    blast({ look: 'fire', at: MS, r: 1.1, flames: 7, decal: 'scorch', shake: 2.4, stop: 45, pow: { size: 2, look: 'fire', sound: false }, sound: 'explosion' })(s)
    s.after(MS, () => {
      k.slash(land.x, land.y - 6, { look: 'fire', r: 23, span: 200, dir: 90, ms: 210 })
      k.decal(land.x, land.y + 3, { look: 'earth', kind: 'crack', r: 16, ms: 1700 })
      k.sfx('cleave', 0.4, 0.8)
      for (let i = 0; i < 10; i++) {
        const q = { x: land.x + rnd(-27, 27), y: land.y + rnd(-12, 15) }
        k.shot({ x: q.x + rnd(-6, 6), y: q.y - rnd(30, 52) }, q, { art: 'orb', look: 'fire', ms: rnd(260, 420), delay: 170 + i * 30, scale: 0.5, trail: 6, ease: 'Quad.easeIn', onArrive: () => k.flame(q.x, q.y + 3, { look: 'fire', h: 8, ms: 320 }) })
      }
    })
  },

  /** Raikiri: the body is the bolt. Everything it passed is struck as it goes by — and the sky answers each a beat after. */
  raikiri: (s) => {
    const k = s.kit
    const path = s.c.path ?? []
    if (path.length < 2) return void s.landRest(0, 30, { size: 2, look: 'storm' })
    const LEG = 60
    dash({ ms: LEG, look: 'storm', streak: 0, slashes: false, hits: false, sound: false })(s)
    k.sfx('thunder', 0.4, 1.5)
    k.sfx('whoosh', 0.3, 1.4)
    k.flash(0xe0f0ff, 0.12, 120)
    for (let i = 0; i + 1 < path.length; i++) {
      const a = s.mid(path[i]), b = s.mid(path[i + 1])
      s.after(i * LEG, () => {
        k.bolt(a, b, { look: 'storm', forks: 5, w: 2, ms: 250, jag: 5 })
        k.beam(a, b, { look: 'storm', w: 1, ms: 300 })
        const n = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.y - a.y) / T))
        for (let j = 0; j <= n; j++) k.decal(a.x + ((b.x - a.x) * j) / n, a.y + ((b.y - a.y) * j) / n + 10, { look: 'storm', kind: 'scorch', r: 5, ms: 900 })
      })
    }
    s.hits().forEach((h) => {
      const t = Math.min(path.length - 2, s.c.hits![h].n ?? 0) * LEG + LEG * 0.6
      s.land(h, t, { size: 2, look: 'storm', sound: false })
      s.after(t + 100, () => {
        const p = s.hitP(h)
        k.bolt({ x: p.x + rnd(-8, 8), y: p.y - 100 }, p, { look: 'storm', forks: 2, w: 2 })
        k.ring(p.x, p.y + 6, { look: 'storm', r: 9, ms: 200 })
        k.show('zap', p.x + rnd(-4, 4), p.y - 12, { look: 'storm', ms: 260, fade: 120 })
        k.shake(1.2)
        k.sfx('thunder', 0.22, 1.7)
      })
    })
    s.after((path.length - 1) * LEG, () => {
      const m = s.me
      k.spark(m.x, m.y, { look: 'storm', size: 15, n: 8 })
      k.ring(s.feet.x, s.feet.y, { look: 'storm', r: 13, ms: 240 })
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
    k.sigil(s.feet.x, s.feet.y, { pattern: 'summon', r: 16, look: 'arcane', ms: END + 300 })
    for (let i = 0; i < n; i++) {
      const e = ELEMENTS[i % 3]
      const t = 60 + i * STEP
      const lean = [-28, 28, 0][i % 3]
      s.after(t, () => {
        const c = ahead(s, 10)
        k.slash(c.x, c.y, { look: e.look, r: 23, span: 190, dir: s.deg + lean, flip: i % 2 === 1, ms: 200 })
        k.slash(c.x, c.y, { look: e.look, r: 28, span: 190, dir: s.deg + lean, flip: i % 2 === 0, delay: 45, ms: 200 })
        k.swing(s.c.who, s.c.dir)
        k.lunge(s.c.who, dx * 4, dy * 4)
        k.sfx('slash2', 0.34, 0.95 + i * 0.1)
        cells.forEach((cell, j) => {
          const p = s.cell(cell)
          if (i % 3 === 0) k.flame(p.x, p.y + 5, { look: 'fire', n: 3, spread: 5, h: 14, ms: 520, delay: j * 25 })
          else if (i % 3 === 1) k.spike(p.x, p.y + 6, { look: 'frost', h: 18, w: 10, delay: j * 25, hold: 300 })
          else s.after(j * 25, () => (k.bolt({ x: p.x + rnd(-6, 6), y: p.y - 100 }, p, { look: 'storm', forks: 2, w: 2 }), k.ring(p.x, p.y + 4, { look: 'storm', r: 8, ms: 200 })))
        })
        s.after(40, () => k.sfx(e.sound, 0.3, 1.1))
      })
      s.landCut(i, t + 50, 0, { size: 2, look: e.look, sound: false })
    }
    s.after(END, () => {
      const c = ahead(s, T)
      ELEMENTS.forEach((e, i) => {
        k.ring(c.x, c.y + 4, { look: e.look, r: 16 + i * 9, ms: 340, delay: i * 45 })
        k.spray(c.x, c.y, { look: e.look, n: 10, speed: [60, 180], angle: [i * 2.09, i * 2.09 + 2.09], life: [300, 600], drag: 2 })
      })
      k.spark(c.x, c.y, { look: 'arcane', size: 23, n: 0 })
      k.glow(c.x, c.y, { look: 'arcane', r: 30, ms: 260, alpha: 0.9 })
      k.flash(0xffffff, 0.14, 180)
      k.stop(45)
      k.shake(2.4, 280)
      k.sfx('blast', 0.4, 1.2)
    })
    s.landRest(END, 0, { size: 2, look: 'arcane' })
  },

  /** Ten Thousand Thunders: the blade to the sky, the sky's answer down it — and the weather stays, over the circle. */
  'ten-thousand-thunders': (s) => {
    const k = s.kit
    const f = s.feet
    const r = ((s.c.radius ?? 2) + 0.5) * T
    k.dim(0.5, 2400, 0x05061a)
    k.sigil(f.x, f.y, { pattern: 'storm', r: Math.round(r), look: 'storm', ms: 4100 })
    const b = raised(s, 'storm', 760)
    k.hop(s.c.who, 4, 420)
    k.sfx('charge', 0.3, 1.2)
    for (let i = 0; i < 10; i++) k.puff(f.x + rnd(-r, r), f.y - 98 + rnd(-8, 8), { look: 'storm', r: 9, tones: [3, 4, 5], rise: 2, ms: rnd(3300, 4000), delay: i * 40, depth: AIR - 2 })
    s.after(150, () => {
      const g = s.feet
      k.bolt({ x: b.tip.x + 6, y: b.tip.y - 130 }, b.tip, { look: 'storm', forks: 4, w: 3, ms: 300 })
      k.pillar(g.x, g.y + 1, { look: 'storm', w: 4, h: 150, ms: 260 })
      k.flash(0xe0f0ff, 0.14, 160)
      k.ring(g.x, g.y, { look: 'storm', r: Math.round(r), ms: 420 })
      k.ring(g.x, g.y, { look: 'storm', r: Math.round(r * 0.6), ms: 320, delay: 80 })
      k.spark(b.tip.x, b.tip.y, { look: 'storm', size: 23, n: 12 })
      k.shake(2.6, 260)
      k.stop(40)
      k.sfx('thunder', 0.5, 0.8)
    })
  },
  'ten-thousand-thunders:volley': (s) => {
    const k = s.kit
    const last = (s.c.count ?? 1) <= 1
    fall({
      look: 'storm', bolt: true, n: last ? 11 : 6, over: last ? 240 : 520, ms: 60, height: 124, slant: 8,
      pow: { size: 2, look: 'storm', sound: false }, sound: 'thunder',
      onGround: (st, p) => {
        st.kit.ring(p.x, p.y + 4, { look: 'storm', r: 8, ms: 200 })
        st.kit.decal(p.x, p.y + 4, { look: 'storm', kind: 'scorch', r: 5, ms: 900 })
        st.kit.spray(p.x, p.y + 2, { look: 'storm', n: 5, angle: [-PI * 0.9, -PI * 0.1], speed: [40, 110], gravity: 220, life: [180, 360], floor: 4 })
        st.kit.shake(0.8)
      },
    })(s)
    k.flash(0xe0f0ff, last ? 0.14 : 0.06, 120)
    if (!last) return
    s.after(260, () => {
      const c = s.cell(s.c.at ?? s.c)
      const r = ((s.c.radius ?? 2) + 0.5) * T
      k.ring(c.x, c.y, { look: 'storm', r: Math.round(r), ms: 380 })
      k.ring(c.x, c.y, { look: 'storm', r: Math.round(r * 0.55), ms: 300, delay: 70 })
      k.shake(3.2, 300)
      k.sfx('thunder', 0.5, 0.7)
    })
  },
}
