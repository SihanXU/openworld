// The assassin's shows (docs/skill-shows.md §5): the knife's own (shadow, steel, blood) and each path's — the
// Necromancer's dead and the gates they come through (necro green, poison, the red of hell, the cold of the Styx), the
// Shadowdancer's afterimages, the Demon Hunter's sigils and chains (hex).

import { AIR, all, aura, cut, dash, fall, gather, loose, standing, wave, type Show, type Stage } from '@openworld/runtime/src/render/fx/shows.ts'
import type { P } from '@openworld/runtime/src/render/fx/kit.ts'
import { T, at, lastLand, onHits, rnd } from './parts.ts'

const PI = Math.PI
const feetOf = (m: { x: number; y: number }): P => ({ x: m.x * T + T / 2, y: (m.y + 1) * T - 2 })

/** The dead come up: a hand out of the ground first, then the thing itself drawn up after it, bones thrown about. */
const rises = (s: Stage, m: { id?: string; x: number; y: number }, t: number, look: string, ms = 420): void => {
  const k = s.kit
  const p = feetOf(m)
  k.sigil(p.x, p.y, { pattern: 'grave', r: 11, look, ms: ms + 700, delay: Math.max(0, t - 140) })
  k.show('hand', p.x, p.y + 3, { look, ms: 300, dy: -9, delay: Math.max(0, t - 200), fade: 80, originY: 1, depth: standing(p.y) })
  if (m.id) k.rise(m.id, { look, ms, delay: t })
  s.after(t, () => {
    k.decal(p.x, p.y, { look: 'earth', kind: 'crack', r: 9, ms: 1400 })
    k.spray(p.x, p.y, { look, n: 12, angle: [-PI * 0.9, -PI * 0.1], speed: [30, 100], gravity: 220, life: [300, 600], size: [1, 3], floor: 2 })
    for (let i = 0; i < 3; i++) k.shot({ x: p.x, y: p.y - 4 }, { x: p.x + rnd(-14, 14), y: p.y + rnd(-2, 5) }, { art: 'bone', look: 'steel', ms: rnd(280, 420), arc: rnd(10, 20), spin: 30, scale: 0.6 })
    k.puff(p.x, p.y - 2, { look, n: 3, spread: 7, r: 5, rise: 9 })
    k.glow(p.x, p.y - 8, { look, r: 16, ms: ms + 120, alpha: 0.55 })
    k.spray(p.x, p.y, { look, n: 6, angle: [-PI * 0.62, -PI * 0.38], speed: [40, 90], gravity: -30, life: [300, 520], spread: 4 })
    k.shake(1)
    k.sfx('bone', 0.34, rnd(0.85, 1.1))
  })
}

/** A gate stood up out of the ground on a spot: the ground breaks, it rises shut, opens. It tells when it stands open and when it shuts. */
const gateUp = (s: Stage, g: P, t: number, o: { w: number; h: number; ms: number; beyond: string }): { open: number; shut: number } => {
  const k = s.kit
  const half = o.w / 2
  s.after(t, () => {
    for (const side of [-1, 0, 1]) k.decal(g.x + side * half * 0.8, g.y + 1, { look: 'earth', kind: 'crack', r: 13, ms: o.ms + 900 })
    k.decal(g.x, g.y + 2, { look: 'hell', kind: 'scorch', r: Math.round(half * 0.9), ms: o.ms + 900 })
    for (const side of [-1, 1]) k.spray(g.x + side * half * 0.8, g.y, { look: 'earth', n: 12, angle: [-PI * 0.85, -PI * 0.15], speed: [50, 150], gravity: 260, life: [320, 700], size: [1, 3], floor: 2, spread: 5 })
    k.shake(2.6, 300)
    k.sfx('rumble', 0.46, 0.8)
    k.sfx('quake', 0.3, 0.9)
  })
  const at = k.gate(g.x, g.y, { look: 'hell', beyond: o.beyond, w: o.w, h: o.h, ms: o.ms, delay: t, rise: 300 })
  // it opens: the light of the beyond thrown out over the ground before it, what was shut in let out
  s.after(at.open - 200, () => k.sfx('door', 0.4, 0.55))
  s.after(at.open - 60, () => {
    k.flash(k.look(o.beyond).light, 0.1, 220)
    k.ring(g.x, g.y + 3, { look: o.beyond, r: Math.round(half * 1.5), ms: 420 })
    k.spray(g.x, g.y - o.h * 0.35, { look: o.beyond, n: 22, speed: [40, 150], angle: [0, PI], life: [300, 700], drag: 2, spread: half * 0.5 })
    k.sfx('magic3', 0.4, 0.7)
  })
  // while it stands: flames at its feet, souls drifting up out of its mouth
  for (const side of [-1, 1]) k.flame(g.x + side * (half - 3), g.y - 1, { look: 'hell', h: 14, n: 2, spread: 2, ms: at.shut - at.open + 200, delay: at.open - 120, depth: standing(g.y) - 2.8 })
  for (let i = 0; i < 9; i++)
    s.after(at.open + i * ((at.shut - at.open) / 9), () => k.spray(g.x + rnd(-half * 0.5, half * 0.5), g.y - rnd(4, o.h * 0.5), { look: o.beyond, n: 2, angle: [-PI * 0.6, -PI * 0.4], speed: [16, 40], gravity: -20, life: [500, 1000], depth: standing(g.y) - 2.7 }))
  s.after(at.shut + 200, () => (k.sfx('door', 0.3, 0.5), k.shake(1.4, 200)))
  return at
}

/** One of the called striding out of a gate's mouth to where it stands: a shape of the dark, lit as it comes clear, the ground answering as it plants itself. */
const strides = (s: Stage, m: { id?: string; x: number; y: number }, g: P, t: number, ms = 420): number => {
  const k = s.kit
  const p = feetOf(m)
  if (m.id) {
    k.hide(m.id, t)
    s.after(t, () => k.fly(m.id, { x: g.x, y: g.y + 2 }, { ms, ease: 'Sine.easeInOut', shade: 'hell', arc: 3, steps: 2 }))
  }
  // each stride
  s.after(t + ms * 0.5, () => {
    const q = { x: (g.x + p.x) / 2, y: (g.y + p.y) / 2 + 2 }
    k.ring(q.x, q.y, { look: 'hell', r: 12, ms: 240 })
    k.shake(1.6, 140)
    k.sfx('thud', 0.36, 0.7)
  })
  s.after(t + ms, () => {
    k.decal(p.x, p.y + 1, { look: 'hell', kind: 'scorch', r: 13, ms: 2200 })
    k.ring(p.x, p.y, { look: 'hell', r: 30, ms: 380 })
    k.ring(p.x, p.y, { look: 'hell', r: 19, ms: 300, delay: 70 })
    k.spray(p.x, p.y, { look: 'earth', n: 14, angle: [-PI * 0.95, -PI * 0.05], speed: [50, 150], gravity: 260, life: [300, 640], size: [1, 3], floor: 2, spread: 10 })
    k.spray(p.x, p.y - 4, { look: 'hell', n: 16, speed: [50, 170], angle: [-PI, 0], gravity: 140, life: [340, 760], size: [1, 3] })
    for (const side of [-1, 1]) k.flame(p.x + side * 15, p.y + 1, { look: 'hell', h: 12, ms: 520, depth: standing(p.y) - 1 })
    k.shake(3.6, 300)
    k.stop(60)
    k.sfx('boom2', 0.5, 0.75)
    k.sfx('crash', 0.3, 0.8)
  })
  return t + ms
}

/** The X an assassin leaves on what it struck: two thin cuts crossing, the second a breath after the first. */
const cross = (s: Stage, p: P, look: string, r = 13): void => {
  const k = s.kit
  const a = (rnd(35, 55) * PI) / 180
  for (const [i, t] of [a, PI - a].entries()) {
    const [ux, uy] = [Math.cos(t) * r, Math.sin(t) * r]
    k.beam({ x: p.x - ux, y: p.y - uy }, { x: p.x + ux, y: p.y + uy }, { look, w: 2, ms: 200, delay: i * 50 })
    s.after(i * 50, () => k.spray(p.x, p.y, { look, n: 4, angle: [t - 0.25, t + 0.25], speed: [70, 150], life: [140, 260], drag: 3 }))
  }
}

/** Smoke stood about a point a while. */
const smoke = (s: Stage, p: P, look: string, n = 8, spread = 18, ms = 800): void =>
  s.kit.puff(p.x, p.y - 4, { look, n, spread, r: 6, tones: [2, 3, 4], rise: 10, ms })

export const ASSASSIN: Record<string, Show> = {
  // ------------------------------------------------------------------ the knife

  /** Gone in a breath of smoke, there at its back: an X cut where it stood. */
  'shadow-strike': all(
    (s) => smoke(s, s.from, 'shadow', 3, 5, 420),
    dash({ how: 'blink', ms: 110, look: 'shadow', slashes: false, pow: { size: 2, look: 'shadow', sound: 'slash2' }, sound: 'whoosh' }),
    onHits((s, p) => cross(s, p, 'shadow')),
  ),
  /** Three foes, three shades left standing behind; the cuts all come due together. */
  'vanishing-strikes': all(
    (s) => smoke(s, s.from, 'shadow', 3, 5, 420),
    dash({ how: 'blink', ms: 95, look: 'shadow', slashes: false, pow: { size: 2, look: 'shadow', sound: 'slash2' }, sound: 'whoosh' }),
    (s) => {
      const p = s.c.path ?? []
      for (let i = 0; i + 1 < p.length; i++) s.kit.beam(s.mid(p[i]), s.mid(p[i + 1]), { look: 'shadow', w: 1, ms: 320, delay: i * 95 })
    },
    onHits((s, p) => cross(s, p, 'shadow')),
  ),
  /** A knife turning end over end, a glint, the thud of it. */
  'throwing-knives': all(
    loose({ art: 'knife', look: 'steel', spin: 42, speed: 0.55, trail: 6, recoil: 1.5, sound: 'whoosh', pow: { size: 1, look: 'steel', sound: 'stab' } }),
    onHits((s, p) => s.kit.show('knife', p.x, p.y - 1, { look: 'steel', angle: s.deg, ms: 420, fade: 200 })),
  ),
  /** Knives thrown every way at once as one turns. */
  'fan-of-knives': (s) => {
    const k = s.kit
    const me = s.me
    k.slash(me.x, me.y, { look: 'shadow', r: 20, span: 330, dir: s.deg })
    k.sfx('slash3', 0.34)
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * PI * 2
      k.shot({ x: me.x + Math.cos(a) * 5, y: me.y + Math.sin(a) * 4 }, { x: me.x + Math.cos(a) * 30, y: me.y + Math.sin(a) * 24 }, { art: 'knife', look: 'steel', ms: 130, delay: i * 6, trail: 7 })
    }
    k.ring(s.feet.x, s.feet.y, { look: 'shadow', r: 24, ms: 260 })
    s.landRest(110, 12, { size: 1, look: 'blood', sound: 'stab' })
    onHits((st, p) => st.kit.spray(p.x, p.y, { look: 'blood', n: 6, speed: [30, 90], gravity: 240, life: [240, 440], floor: 8 }))(s)
  },
  /** Four stabs faster than they can be counted, the last through. */
  flurry: all(
    cut({ look: 'shadow', r: 11, span: 80, stagger: 58, lunge: 2.5, turn: 41, out: 10, pow: { size: 1, look: 'shadow', sound: 'stab' }, sound: 'slash' }),
    (s) => s.after(lastLand(s), () => (s.kit.beam(s.me, { x: s.me.x + s.dv[0] * 26, y: s.me.y + s.dv[1] * 26 }, { look: 'shadow', w: 3, ms: 200 }), s.kit.shake(1.6))),
  ),
  /** A wire about the throat: thrown over, drawn tight, pulled through. */
  garrote: (s) => {
    const k = s.kit
    k.lunge(s.c.who, s.dv[0] * 5, s.dv[1] * 5)
    k.sfx('whoosh', 0.3, 1.3)
    const PULL = 150
    for (const h of s.hits()) {
      const p = s.hitP(h)
      // the loop closing
      k.ring(p.x, p.y - 3, { look: 'steel', r: 16, air: true, ms: PULL, inward: true })
      k.beam(s.me, { x: p.x, y: p.y - 3 }, { look: 'steel', w: 1, ms: PULL + 120 })
      s.land(h, PULL, { size: 2, look: 'blood', sound: 'stab' })
    }
    onHits((st, p) => {
      st.kit.beam({ x: p.x - 9, y: p.y - 3 }, { x: p.x + 9, y: p.y - 3 }, { look: 'blood', w: 2, ms: 220 })
      st.kit.spray(p.x, p.y - 3, { look: 'blood', n: 10, angle: [-PI * 0.9, -PI * 0.1], speed: [40, 120], gravity: 260, life: [240, 480], floor: 10 })
      for (let i = 0; i < 3; i++) st.kit.show('star', p.x + Math.cos((i / 3) * PI * 2) * 7, p.y - 13, { look: 'war', ms: 700, dy: -3, turn: 180, fade: 250, delay: 80 })
    })(s)
  },
  /** The edge drawn through a green that drips. */
  envenom: (s) => {
    const k = s.kit
    const hand = { x: s.me.x + s.dv[0] * 6, y: s.me.y + s.dv[1] * 6 }
    k.beam({ x: hand.x - 6, y: hand.y + 5 }, { x: hand.x + 6, y: hand.y - 7 }, { look: 'poison', w: 2, ms: 420 })
    for (let i = 0; i < 5; i++) k.show('drop', hand.x + rnd(-5, 5), hand.y - 2, { look: 'poison', ms: rnd(360, 560), dy: rnd(10, 16), delay: 80 + i * 60, fade: 120, ease: 'Quad.easeIn' })
    k.spray(hand.x, hand.y, { look: 'poison', n: 8, speed: [10, 40], gravity: -30, life: [320, 620] })
    k.tint(s.c.who, 0xc8f25a, 80)
    k.sfx('bubble', 0.34)
  },
  /** A bomb at one's own feet: nothing to see but smoke. */
  'smoke-bomb': (s) => {
    const k = s.kit
    k.spark(s.feet.x, s.feet.y - 2, { look: 'steel', size: 15, n: 8 })
    k.ring(s.feet.x, s.feet.y, { look: 'steel', r: 26, ms: 300 })
    smoke(s, s.me, 'steel', 14, 24, 1100)
    k.ghost(s.c.who, { look: 'shadow', ms: 500, alpha: 0.6 })
    k.sfx('boom', 0.3, 1.4)
    k.shake(1)
  },
  /** Iron stars scattered over the ground ahead. */
  caltrops: (s) => {
    const k = s.kit
    k.swing(s.c.who, s.c.dir)
    k.sfx('whoosh', 0.28)
    ;(s.c.made ?? []).forEach((m, i) => {
      const p = s.cell(m)
      const q = { x: p.x + rnd(-3, 3), y: p.y + rnd(-1, 4) }
      k.shot(s.me, q, { art: 'star', look: 'steel', ms: rnd(170, 250), delay: i * 14, arc: rnd(8, 16), spin: 40 })
      s.after(240 + i * 14, () => (k.spark(q.x, q.y, { look: 'steel', size: 9, n: 2 }), i % 3 === 0 && k.sfx('hit3', 0.16, 1.6)))
    })
  },

  // ------------------------------------------------------------------ the Necromancer

  /** Two of the dead called up out of the ground at the caster's side. */
  'raise-dead': (s) => {
    const k = s.kit
    k.sigil(s.feet.x, s.feet.y, { pattern: 'grave', r: 15, look: 'necro', ms: 900 })
    k.tint(s.c.who, 0xa6f29a, 80)
    k.sfx('spirit', 0.34)
    ;(s.c.made ?? []).forEach((m, i) => rises(s, m, 140 + i * 150, 'necro'))
  },
  /** An army: the ground for two cells round opens in hands, a wave of grave-cold goes out, and four stand up in it. */
  'army-of-the-dead': (s) => {
    const k = s.kit
    const f = s.feet
    const r = ((s.c.radius ?? 2) + 0.5) * T
    k.dim(0.4, 900, 0x04120c)
    k.sigil(f.x, f.y, { pattern: 'grave', r: Math.round(r), look: 'necro', ms: 1700 })
    k.sfx('spirit', 0.42, 0.8)
    k.sfx('toll', 0.3, 0.7)
    k.tint(s.c.who, 0xa6f29a, 120)
    // hands out of the ground all about
    for (let i = 0; i < 12; i++) {
      const a = rnd(0, PI * 2), d = rnd(0.35, 1) * r
      const p = { x: f.x + Math.cos(a) * d, y: f.y + Math.sin(a) * d * 0.6 }
      k.show('hand', p.x, p.y + 2, { look: 'necro', ms: 520, dy: -8, delay: 80 + i * 35, fade: 180, originY: 1, depth: standing(p.y) })
      s.after(80 + i * 35, () => k.spray(p.x, p.y, { look: 'earth', n: 3, angle: [-PI, 0], speed: [20, 60], gravity: 200, life: [200, 400], floor: 2 }))
    }
    wave({ look: 'necro', wind: 260, rings: 3, speed: 0.24, sound: false, pow: { size: 2, look: 'poison', sound: 'bone' } })(s)
    onHits((st, p) => st.kit.show('skull', p.x, p.y - 12, { look: 'necro', ms: 520, dy: -8, fade: 220 }))(s)
    ;(s.c.made ?? []).forEach((m, i) => rises(s, m, 380 + i * 130, 'necro', 460))
    s.after(380, () => k.shake(2.6, 300))
  },
  /** One guard of hell: a gate stands up out of the ground at the caster's side, and it strides out. */
  'hell-guard': (s) => {
    const k = s.kit
    const m = s.c.made?.[0]
    k.dim(0.36, 1400, 0x140404)
    k.sigil(s.feet.x, s.feet.y, { pattern: 'summon', r: 15, look: 'hell', ms: 1500 })
    k.tint(s.c.who, 0xffb347, 100)
    k.hop(s.c.who, 3, 400)
    k.sfx('charge', 0.36, 0.8)
    if (!m) return
    const p = feetOf(m)
    const g = { x: p.x, y: p.y - 13 }
    const at = gateUp(s, g, 100, { w: 59, h: 72, ms: 760, beyond: 'hell' })
    strides(s, m, g, at.open + 40, 300)
  },
  /**
   * The Gate of the Styx: the light goes out of the world and the river runs cold across the ground; a great gate
   * stands up out of it behind the caster and opens on the far shore; the cold comes out over everything near, the
   * souls it takes drawn back into the gate; and the two guards stride out of it to stand either side of the one who
   * called them.
   */
  'gate-of-the-styx': (s) => {
    const k = s.kit
    const f = s.feet
    const made = s.c.made ?? []
    const feet = made.map(feetOf)
    const r = ((s.c.radius ?? 3) + 0.5) * T
    // behind them all, between them
    const g = { x: Math.round((f.x + feet.reduce((n, p) => n + p.x, 0)) / (feet.length + 1)), y: Math.min(f.y, ...feet.map((p) => p.y)) - 15 }
    k.dim(0.6, 2300, 0x020a0c)
    k.sfx('toll', 0.5, 0.6)
    k.sfx('spirit', 0.45, 0.7)
    k.tint(s.c.who, 0x6ff2c8, 140)
    k.hop(s.c.who, 4, 600)
    k.sigil(f.x, f.y, { pattern: 'grave', r: 22, look: 'styx', ms: 2700 })
    for (let i = 0; i < 3; i++) k.ring(f.x, f.y, { look: 'styx', r: 16 + i * 14, ms: 520, delay: i * 120, inward: true })
    // the river: cold water run out across the ground from where the gate will stand, mist off it
    for (let i = -5; i <= 5; i++) {
      const x = g.x + i * 15, y = g.y + 3 + Math.round(Math.sin(i * 1.1) * 2)
      const t = 40 + Math.abs(i) * 50
      k.decal(x, y, { look: 'styx', kind: 'water', r: 13, ms: 2500 - t, delay: t })
      s.after(t, () => k.spray(x, y, { look: 'styx', n: 4, angle: [-PI * 0.7, -PI * 0.3], speed: [8, 30], gravity: -14, life: [700, 1400], spread: 7 }))
      for (let j = 0; j < 3; j++) s.after(t + 300 + j * 520, () => k.spray(x + rnd(-6, 6), y + rnd(-2, 2), { look: 'styx', n: 2, angle: [-PI * 0.7, -PI * 0.3], speed: [8, 26], gravity: -12, life: [700, 1300], spread: 5 }))
    }
    s.after(60, () => k.sfx('water', 0.3, 0.6))
    // the gate
    const at = gateUp(s, g, 260, { w: 75, h: 92, ms: 1500, beyond: 'styx' })
    // the cold out of its mouth over everything near; each soul it takes goes back in
    s.after(at.open, () => {
      for (let i = 0; i < 3; i++) k.ring(f.x, f.y, { look: 'styx', r: Math.round(r * (0.5 + i * 0.25)), ms: 480, delay: i * 80 })
      k.spray(g.x, g.y - 20, { look: 'styx', n: 34, speed: [r * 1.2, r * 3], life: [300, 640], drag: 2.4, flat: true })
      k.shake(2.6, 260)
    })
    for (const h of s.hits()) {
      const t = at.open + Math.hypot(s.hitP(h).x - g.x, s.hitP(h).y - g.y) / 0.32
      s.land(h, t, { size: 2, look: 'styx', sound: 'bone' })
      s.after(t, () => {
        const p = s.hitP(h)
        k.show('skull', p.x, p.y - 12, { look: 'styx', ms: 620, dy: -10, fade: 240 })
        k.ring(p.x, p.y + 5, { look: 'styx', r: 10, ms: 260, inward: true })
        k.shot(p, { x: g.x, y: g.y - 30 }, { art: 'orb', look: 'styx', ms: 460, arc: 16, trail: true, glow: 8, ease: 'Sine.easeIn' })
      })
    }
    // the guards, one after the other
    let stood = at.open
    made.forEach((m, i) => (stood = Math.max(stood, strides(s, m, g, at.open + 140 + i * 260, 440))))
    // both stand: the last word
    s.after(stood + 120, () => {
      k.flash(0xff4a2e, 0.14, 300)
      for (let i = 0; i < 2; i++) k.ring(f.x, f.y, { look: 'hell', r: Math.round(r * (0.7 + i * 0.3)), ms: 520, delay: i * 90 })
      k.sfx('blast', 0.46, 0.7)
      k.sfx('howl', 0.3, 0.5)
    })
  },
  /** A word and a pointing hand: the dead are on the foe together. */
  'drive-the-dead': (s) => {
    const k = s.kit
    const a = s.c.at
    if (a) k.shot(s.me, k.chest(a.id, a.x, a.y), { art: 'skull', look: 'necro', ms: 150, trail: true })
    k.sfx('spirit', 0.3, 1.2)
    k.swing(s.c.who, s.c.dir)
    ;(s.c.moves ?? []).forEach((m, i) => k.fly(m.id, { x: m.x * T + T / 2, y: (m.y + 1) * T }, { ms: 150, delay: 100 + i * 60, arc: 8, trail: 'necro' }))
    s.hits().forEach((h, i) => {
      const t = 250 + i * 60
      s.land(h, t, { size: 2, look: 'necro', sound: 'bone' })
      s.after(t, () => {
        const p = s.hitP(h)
        k.slash(p.x, p.y, { look: 'necro', r: 12, span: 150, dir: rnd(0, 360) })
        k.spray(p.x, p.y, { look: 'poison', n: 5, speed: [30, 80], life: [220, 420] })
      })
    })
  },
  /** A vial broken on the ground ahead: the green stands up off it and stays. */
  miasma: (s) => {
    const k = s.kit
    const cells = s.c.made ?? []
    if (!cells.length) return
    const c = { x: cells.reduce((n, m) => n + m.x, 0) / cells.length, y: cells.reduce((n, m) => n + m.y, 0) / cells.length }
    const mid = s.cell(c)
    k.swing(s.c.who, s.c.dir)
    k.shot(s.me, mid, { art: 'orb', look: 'poison', ms: 220, arc: 18, spin: 20, trail: 6 })
    s.after(220, () => {
      k.spark(mid.x, mid.y, { look: 'poison', size: 15, n: 8 })
      k.ring(mid.x, mid.y + 2, { look: 'poison', r: 26, ms: 340 })
      k.decal(mid.x, mid.y + 2, { look: 'poison', kind: 'pool', r: 20, ms: 3000 })
      k.sfx('bubble', 0.4)
      for (const m of cells) {
        const p = s.cell(m)
        const d = Math.hypot(p.x - mid.x, p.y - mid.y)
        s.after(d * 4, () => (k.puff(p.x, p.y - 2, { look: 'poison', n: 3, spread: 6, r: 8, rise: 12, ms: 1000, alpha: 0.9 }), k.spray(p.x, p.y, { look: 'poison', n: 3, angle: [-PI * 0.7, -PI * 0.3], speed: [8, 26], gravity: -14, life: [600, 1100], spread: 6 })))
      }
    })
  },
  /** Pestilence: a sick cloud gathered over everything near, and what falls out of it. */
  pestilence: (s) => {
    const k = s.kit
    const f = s.feet
    const r = ((s.c.radius ?? 2) + 0.5) * T
    k.dim(0.3, 800, 0x0a1404)
    k.sigil(f.x, f.y, { pattern: 'hex', r: Math.round(r), look: 'poison', ms: 3600 })
    for (let i = 0; i < 12; i++) k.puff(f.x + rnd(-r, r), f.y - 70 + rnd(-6, 6), { look: 'poison', r: 9, tones: [3, 4, 5], rise: 2, ms: rnd(1400, 2200), delay: i * 40, depth: AIR - 2 })
    k.pillar(f.x, f.y, { look: 'poison', w: 6, h: 90, from: 'ground', ms: 420 })
    k.tint(s.c.who, 0xc8f25a, 100)
    k.sfx('bubble', 0.4, 0.7)
    k.sfx('spirit', 0.3)
  },
  'pestilence:volley': all(
    fall({ art: 'drop', look: 'poison', n: 16, slant: 4, height: 66, ms: 190, over: 620, scale: 2, trail: true, pow: { size: 1, look: 'poison', sound: 'bubble' }, sound: false, onGround: (s, p) => (s.kit.ring(p.x, p.y + 3, { look: 'poison', r: 5, ms: 200 }), Math.random() < 0.3 && s.kit.decal(p.x, p.y + 3, { look: 'poison', kind: 'pool', r: 5, ms: 700 })) }),
    (s) => (s.c.n ?? 0) % 2 === 0 && s.kit.sfx('water', 0.16, 1.4),
  ),
  /** What was festering in each of them goes off at once. */
  'toxic-burst': (s) => {
    const k = s.kit
    k.sfx('charge', 0.28, 1.4)
    k.tint(s.c.who, 0xc8f25a, 70)
    s.hits().forEach((h, i) => {
      const t = 140 + i * 70
      const p0 = s.hitP(h)
      k.ring(p0.x, p0.y + 4, { look: 'poison', r: 12, ms: t, inward: true })
      s.land(h, t, { bare: true })
      s.after(t, () => {
        const p = s.hitP(h)
        k.glow(p.x, p.y, { look: 'poison', r: 20, ms: 220, alpha: 0.9 })
        k.spark(p.x, p.y, { look: 'poison', size: 21, n: 0 })
        k.ring(p.x, p.y + 4, { look: 'poison', r: 16, ms: 280 })
        k.spray(p.x, p.y, { look: 'poison', n: 16, speed: [50, 150], gravity: 200, life: [280, 560], size: [1, 3], floor: 8 })
        k.puff(p.x, p.y, { look: 'poison', n: 4, spread: 9, r: 7, rise: 12, ms: 700 })
        k.decal(p.x, p.y + 6, { look: 'poison', kind: 'pool', r: 10, ms: 1600 })
        k.show('skull', p.x, p.y - 12, { look: 'poison', ms: 560, dy: -9, fade: 220 })
        k.shake(1.8)
        k.stop(30)
        k.sfx('bubble', 0.42, 0.8)
      })
    })
  },
  /** (Corpse Burst: a poisoned foe felled goes off, bones and all.) */
  'corpse-burst:burst': (s) => {
    const k = s.kit
    const p = s.cell(s.c)
    const r = ((s.c.radius ?? 2) + 0.4) * T
    k.glow(p.x, p.y, { look: 'poison', r: 26, ms: 240, alpha: 0.95 })
    k.ring(p.x, p.y + 2, { look: 'poison', r: Math.round(r), ms: 340 })
    k.ring(p.x, p.y + 2, { look: 'necro', r: Math.round(r * 0.6), ms: 280, delay: 60 })
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * PI * 2 + rnd(-0.2, 0.2)
      k.shot(p, { x: p.x + Math.cos(a) * r * rnd(0.5, 0.9), y: p.y + Math.sin(a) * r * 0.6 }, { art: 'bone', look: 'steel', ms: rnd(260, 380), arc: rnd(10, 22), spin: 34, scale: 0.7 })
    }
    k.spray(p.x, p.y, { look: 'poison', n: 18, speed: [60, 170], gravity: 220, life: [280, 600], size: [1, 3], floor: 8 })
    k.puff(p.x, p.y, { look: 'poison', n: 5, spread: 12, r: 8, rise: 12, ms: 800 })
    k.decal(p.x, p.y + 3, { look: 'poison', kind: 'pool', r: 14, ms: 2000 })
    k.shake(2)
    k.sfx('bubble', 0.4, 0.7)
    k.sfx('bone', 0.3)
    for (const h of s.hits()) s.land(h, Math.hypot(s.hitP(h).x - p.x, s.hitP(h).y - p.y) / 0.32, { size: 1, look: 'poison', sound: false })
  },
  /** (Soul Harvest: what the dead fell sends its soul home to their raiser.) */
  'soul-harvest:soul': (s) => {
    const k = s.kit
    const a = s.c.at
    if (!a) return
    const from = s.mid(s.c)
    k.show('skull', from.x, from.y - 4, { look: 'styx', ms: 300, dy: -8, fade: 140 })
    s.after(160, () => {
      const to = k.chest(a.id, a.x, a.y)
      k.shot({ x: from.x, y: from.y - 10 }, to, { art: 'orb', look: 'styx', ms: 380, arc: 18, trail: true, glow: 10, ease: 'Sine.easeIn', onArrive: () => {
        const p = k.chest(a.id, a.x, a.y)
        k.ring(p.x, p.y, { look: 'styx', r: 10, air: true, ms: 220 })
        k.spray(p.x, p.y, { look: 'styx', n: 8, angle: [-PI * 0.8, -PI * 0.2], speed: [16, 44], gravity: -30, life: [320, 620] })
        k.tint(a.id, 0x6ff2c8, 90)
        k.sfx('heal2', 0.24, 1.3)
      } })
    })
  },

  // ------------------------------------------------------------------ the Shadowdancer

  /** One cut, and it is over: the world held dark for it. */
  assassinate: all(
    (s) => (s.kit.dim(0.42, 420, 0x06040e), smoke(s, s.from, 'shadow', 3, 5, 420)),
    dash({ how: 'blink', ms: 120, look: 'shadow', slashes: false, pow: { bare: true }, sound: 'whoosh' }),
    onHits((s, p, h) => {
      const k = s.kit
      const a = rnd(-30, 30)
      k.stop(90)
      k.slash(p.x, p.y, { look: 'blood', r: 22, span: 190, dir: a })
      k.slash(p.x, p.y, { look: 'shadow', r: 27, span: 190, dir: a, delay: 40, flip: true })
      k.beam({ x: p.x - Math.cos((a * PI) / 180) * 30, y: p.y - Math.sin((a * PI) / 180) * 30 }, { x: p.x + Math.cos((a * PI) / 180) * 30, y: p.y + Math.sin((a * PI) / 180) * 30 }, { look: 'blood', w: 2, ms: 240 })
      k.spark(p.x, p.y, { look: 'blood', size: 23, n: 16 })
      k.spray(p.x, p.y, { look: 'blood', n: 16, speed: [60, 190], gravity: 260, life: [280, 600], size: [1, 3], floor: 8 })
      k.show('skull', p.x, p.y - 14, { look: 'blood', ms: 600, dy: -8, fade: 240, delay: 80 })
      k.shake(3.4)
      k.sfx('sword', 0.5)
      k.recoil(s.c.hits![h].id, s.dv[0] * 4, s.dv[1] * 4)
    }),
  ),
  /** A stab out of its own shadow; what comes out with the blade keeps coming. */
  'shade-stab': all(
    (s) => smoke(s, s.from, 'shadow', 3, 5, 420),
    dash({ how: 'blink', ms: 110, look: 'shadow', slashes: false, pow: { size: 2, look: 'blood', sound: 'stab' }, sound: 'whoosh' }),
    onHits((s, p) => {
      const k = s.kit
      const me = s.me
      const d = Math.hypot(p.x - me.x, p.y - me.y) || 1
      const [ux, uy] = [(p.x - me.x) / d, (p.y - me.y) / d]
      k.beam({ x: p.x - ux * 8, y: p.y - uy * 8 }, { x: p.x + ux * 16, y: p.y + uy * 16 }, { look: 'shadow', w: 2, ms: 240 })
      k.spray(p.x, p.y, { look: 'blood', n: 10, angle: [Math.atan2(uy, ux) - 0.5, Math.atan2(uy, ux) + 0.5], speed: [60, 170], gravity: 200, life: [240, 480], floor: 8 })
      for (let i = 0; i < 3; i++) k.show('drop', p.x + rnd(-4, 4), p.y + 2, { look: 'blood', ms: rnd(320, 480), dy: rnd(7, 11), delay: 120 + i * 90, fade: 100, ease: 'Quad.easeIn' })
    }),
  ),
  /** Five foes; five shades of the dancer stand where each was cut, and go out together. */
  'thousand-shadows': all(
    (s) => (s.kit.dim(0.3, 620, 0x06040e), smoke(s, s.from, 'shadow', 3, 5, 420)),
    dash({ how: 'blink', ms: 78, look: 'shadow', slashes: false, pow: { size: 2, look: 'shadow', sound: 'slash2' }, sound: 'whoosh' }),
    (s) => {
      const p = s.c.path ?? []
      for (let i = 0; i + 1 < p.length; i++) s.kit.beam(s.mid(p[i]), s.mid(p[i + 1]), { look: 'shadow', w: 2, ms: 420, delay: i * 78 })
      // the shades stay till the last cut, then go
      for (let i = 1; i < p.length - 1; i++) s.after(i * 78, () => s.kit.ghost(s.c.who, { look: 'shadow', at: { x: p[i].x * T + T / 2, y: (p[i].y + 1) * T }, ms: 520 + (p.length - i) * 78, alpha: 0.85 }))
    },
    onHits((s, p) => cross(s, p, 'shadow', 14)),
    (s) => s.after(lastLand(s) + 90, () => (s.kit.ring(s.feet.x, s.feet.y, { look: 'shadow', r: 26, ms: 340 }), s.kit.shake(2.2), s.kit.sfx('sword', 0.36, 1.2))),
  ),
  /** The dancer blurs: two of them where one stood, and neither quite there. */
  blur: (s) => {
    const k = s.kit
    for (const side of [-1, 1]) {
      k.ghost(s.c.who, { look: 'shadow', ms: 520, dx: side * 12, alpha: 0.75 })
      k.ghost(s.c.who, { look: 'shadow', ms: 380, dx: side * 6, alpha: 0.55, delay: 90 })
    }
    k.ring(s.feet.x, s.feet.y, { look: 'shadow', r: 14, ms: 240 })
    k.tint(s.c.who, 0xb9a4ff, 80)
    k.sfx('whoosh', 0.3, 1.4)
  },
  /** The dance begun: knives of shadow turn about the dancer. */
  'shadow-dance': all(aura({ look: 'shadow', sigil: 'blade', orbit: 'knife', orbitN: 4, ghost: true, pillar: 'ground', sound: 'shimmer' }), (s) => s.kit.hop(s.c.who, 5, 260)),
  /** A second self steps out of the first. */
  'shadow-double': (s) => {
    const k = s.kit
    k.sigil(s.feet.x, s.feet.y, { pattern: 'blade', r: 13, look: 'shadow', ms: 700 })
    k.tint(s.c.who, 0xb9a4ff, 90)
    k.sfx('whoosh', 0.3, 0.8)
    ;(s.c.made ?? []).forEach((m, i) => {
      const p = feetOf(m)
      if (m.id) (k.hide(m.id, 80 + i * 80), s.after(80 + i * 80, () => k.fly(m.id, s.feet, { ms: 200, trail: 'shadow', ease: 'Quad.easeOut' })))
      k.beam(s.me, { x: p.x, y: p.y - 9 }, { look: 'shadow', w: 2, ms: 280, delay: 80 + i * 80 })
      s.after(280 + i * 80, () => (k.ring(p.x, p.y, { look: 'shadow', r: 11, ms: 240 }), smoke(s, { x: p.x, y: p.y - 4 }, 'shadow', 3, 6, 500), k.sfx('shimmer', 0.26)))
    })
  },
  /** Down into one's own shadow. */
  'umbral-step': (s) => {
    const k = s.kit
    k.decal(s.feet.x, s.feet.y, { look: 'shadow', kind: 'pool', r: 13, ms: 900 })
    k.ring(s.feet.x, s.feet.y, { look: 'shadow', r: 20, ms: 320, inward: true })
    k.ghost(s.c.who, { look: 'shadow', ms: 460, dy: 8, alpha: 0.85 })
    smoke(s, s.me, 'shadow', 5, 9, 600)
    k.spray(s.feet.x, s.feet.y, { look: 'shadow', n: 10, angle: [-PI * 0.9, -PI * 0.1], speed: [14, 40], gravity: -20, life: [400, 800], spread: 8, flat: true })
    k.sfx('wind', 0.3, 0.7)
  },

  // ------------------------------------------------------------------ the Demon Hunter

  /** A seal drawn on the ground ahead: chains run in from its corners and lock. */
  'binding-sigil': (s) => {
    const k = s.kit
    const cells = s.c.made ?? []
    if (!cells.length) return
    const c = s.cell({ x: cells.reduce((n, m) => n + m.x, 0) / cells.length, y: cells.reduce((n, m) => n + m.y, 0) / cells.length })
    k.beam(s.me, c, { look: 'hex', w: 1, ms: 200 })
    k.sigil(c.x, c.y + 2, { pattern: 'hex', r: 25, look: 'hex', ms: 1800, delay: 80 })
    for (const [dx, dy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.shot({ x: c.x + dx * 30, y: c.y + dy * 16 }, { x: c.x, y: c.y + 2 }, { art: 'chain', look: 'hex', ms: 200, delay: 160, trail: 8 })
    s.after(360, () => (k.ring(c.x, c.y + 2, { look: 'hex', r: 26, ms: 300 }), k.spark(c.x, c.y, { look: 'hex', size: 17, n: 8 }), k.sfx('hit3', 0.3, 0.7), k.shake(1)))
    k.sfx('magic2', 0.3)
  },
  /** A chain thrown that will not stop at one: it runs from the first to the next and the next, and holds them all. */
  'chains-of-binding': (s) => {
    const k = s.kit
    let from = s.me
    let t = 0
    k.swing(s.c.who, s.c.dir)
    k.sfx('whoosh', 0.3)
    s.hits().forEach((h) => {
      const to = s.hitP(h)
      const ms = Math.max(60, Math.hypot(to.x - from.x, to.y - from.y) / 0.5)
      k.shot(from, to, { art: 'chain', look: 'hex', ms, delay: t, trail: 4 })
      k.beam(from, to, { look: 'hex', w: 2, ms: 620, delay: t + ms })
      t += ms
      s.land(h, t, { size: 1, look: 'hex', sound: 'hit3' })
      s.after(t, () => (k.show('shackle', to.x, to.y + 2, { look: 'hex', ms: 800, fade: 300 }), k.ring(to.x, to.y + 5, { look: 'hex', r: 9, ms: 220, inward: true })))
      from = to
    })
  },
  /** A death's head set over the one to die. */
  'death-mark': (s) => {
    const k = s.kit
    const a = s.c.at
    if (!a) return
    const p = k.chest(a.id, a.x, a.y)
    k.beam(s.me, p, { look: 'blood', w: 1, ms: 240 })
    k.show('skull', p.x, p.y - 40, { look: 'blood', ms: 260, dy: 26, ease: 'Quad.easeIn', fade: 20, scale: 2 })
    s.after(260, () => {
      k.show('skull', p.x, p.y - 14, { look: 'blood', ms: 1000, fade: 400, scale: 2, grow: 0.5 })
      k.ring(p.x, p.y, { look: 'blood', r: 13, air: true, ms: 260 })
      k.sigil(p.x, p.y + 9, { pattern: 'hex', r: 11, look: 'blood', ms: 1100 })
      k.shake(1.2)
      k.sfx('bell', 0.34, 0.6)
    })
    s.landRest(260, 0, { size: 1, look: 'blood' })
  },
  /** A prison: light stood up post by post in a ring about the hunter, and what was inside it struck still. */
  'demon-prison': (s) => {
    const k = s.kit
    const f = s.feet
    k.sigil(f.x, f.y, { pattern: 'hex', r: 40, look: 'hex', ms: 2000 })
    k.sfx('magic3', 0.4)
    const made = [...(s.c.made ?? [])].sort((a, b) => Math.atan2(a.y - s.c.y, a.x - s.c.x) - Math.atan2(b.y - s.c.y, b.x - s.c.x))
    made.forEach((m, i) => {
      const p = s.cell(m)
      k.pillar(p.x, p.y + 5, { look: 'hex', w: 5, h: 70, from: 'ground', ms: 520, delay: i * 22 })
      s.after(i * 22, () => i % 4 === 0 && k.sfx('hit3', 0.16, 1 + i * 0.02))
    })
    wave({ look: 'hex', wind: 200, r: s.c.radius ?? 2, rings: 2, sound: false, pow: { size: 2, look: 'hex', sound: 'hit3' } })(s)
    onHits((st, p) => st.kit.show('shackle', p.x, p.y + 2, { look: 'hex', ms: 700, fade: 260 }))(s)
  },
  /** The howl of everything the hunter has put down: it goes out as faces. */
  'ghost-howl': (s) => {
    const k = s.kit
    const me = s.me
    const r = ((s.c.range ?? 4) + 0.5) * T
    k.dim(0.3, 520, 0x0a0614)
    k.sfx('spirit', 0.5, 0.6)
    k.sfx('howl', 0.3, 0.5)
    for (let i = 0; i < 3; i++) k.ring(s.feet.x, s.feet.y, { look: 'hex', r: Math.round(r * (0.4 + i * 0.3)), ms: 440, delay: i * 90 })
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * PI * 2
      k.shot({ x: me.x + Math.cos(a) * 6, y: me.y + Math.sin(a) * 4 }, { x: me.x + Math.cos(a) * r, y: me.y + Math.sin(a) * r * 0.75 }, { art: 'skull', look: 'hex', ms: 360, delay: i * 8, trail: true, ease: 'Quad.easeOut', scale: 1 })
    }
    k.shake(2.4, 300)
    for (const h of s.hits()) s.land(h, 40 + Math.hypot(s.hitP(h).x - me.x, s.hitP(h).y - me.y) / 0.3, { size: 2, look: 'hex', sound: false })
    onHits((st, p) => { for (let i = 0; i < 3; i++) st.kit.show('star', p.x + Math.cos((i / 3) * PI * 2) * 7, p.y - 13, { look: 'hex', ms: 700, dy: -3, turn: 180, fade: 250 }) })(s)
  },
  /** A curse sent out as a wave: it writes itself over every head it reaches. */
  'hex-wave': all(
    gather({ look: 'hex', sigil: 'hex', r: 14, sound: 'magic2' }),
    wave({ look: 'hex', rings: 2, speed: 0.26, sound: false, pow: { size: 1, look: 'hex', sound: false } }),
    onHits((s, p) => (s.kit.show('rune', p.x, p.y - 14, { look: 'hex', ms: 900, fade: 360, scale: 2, grow: 0.5 }), s.kit.ring(p.x, p.y + 5, { look: 'hex', r: 8, ms: 220, inward: true }))),
  ),
  /** The call to the hunt. */
  'hunt-call': all(aura({ look: 'hex', sigil: 'hunt', orbit: 'rune', orbitN: 3, pillar: 'ground', sound: 'howl' }), (s) => { for (let i = 0; i < 3; i++) s.kit.ring(s.feet.x, s.feet.y, { look: 'hex', r: 14 + i * 9, ms: 400, delay: i * 100 }) }),
  /** The hunter's own ground: a seal under their feet, light standing off it. */
  'hunters-sanctum': (s) => {
    const k = s.kit
    const f = s.feet
    k.sigil(f.x, f.y, { pattern: 'hex', r: 27, look: 'hex', ms: 2200 })
    k.pillar(f.x, f.y + 1, { look: 'hex', w: 16, h: 110, from: 'ground', ms: 520 })
    for (const m of s.c.made ?? []) {
      const p = s.cell(m)
      s.after(Math.hypot(p.x - f.x, p.y - f.y) * 5, () => (k.ring(p.x, p.y + 2, { look: 'hex', r: 7, ms: 240 }), k.spray(p.x, p.y, { look: 'hex', n: 3, angle: [-PI * 0.7, -PI * 0.3], speed: [14, 40], gravity: -24, life: [400, 800] })))
    }
    k.tint(s.c.who, 0xe0a8ff, 100)
    k.sfx('magic3', 0.36)
  },
  /** (Hex Plague: a hexed foe felled, the hex leaps to everything near.) */
  'hex-plague:pass': (s) => {
    const k = s.kit
    const p = s.mid(s.c)
    k.ring(p.x, p.y + 5, { look: 'hex', r: Math.round(((s.c.radius ?? 3) + 0.4) * T), ms: 420 })
    k.spark(p.x, p.y, { look: 'hex', size: 17, n: 8 })
    k.sfx('magic2', 0.3, 1.2)
    s.hits().forEach((h, i) => {
      const to = s.hitP(h)
      k.shot(p, to, { art: 'rune', look: 'hex', ms: 220, delay: i * 30, trail: true, arc: 8 })
      s.land(h, 220 + i * 30, { size: 1, look: 'hex', sound: false })
      s.after(220 + i * 30, () => k.show('rune', to.x, to.y - 14, { look: 'hex', ms: 800, fade: 320 }))
    })
  },
}

void at
