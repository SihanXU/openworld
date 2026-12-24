// The mage's shows (docs/skill-shows.md §5): the staff's own (arcane light, the first fire, frost and lightning) and
// each path's element spoken in its own tongue — the Cryomancer's crystals, hoarfrost and driven snow; the
// Pyromancer's flame, embers and scorched ground; the Stormcaller's forked bolts out of a sky that answers.

import { AIR, GROUND, all, aura, blast, defineArt, fall, loose, standing, type Pow, type Show, type Stage } from '@openworld/runtime/src/render/fx/shows.ts'
import type { P } from '@openworld/runtime/src/render/fx/kit.ts'
import { T, drawn, gust, onHits, pick, rnd } from './parts.ts'

const PI = Math.PI

// ---------------------------------------------------------------------- the mage's own small pictures

/** A ball of fire in flight, its head to the right: `len` long, its head `r` round, a tail tapering behind it. */
const comet = (len: number, r: number): string[] => {
  const hx = len - r - 1
  return Array.from({ length: r * 2 + 1 }, (_, y) =>
    Array.from({ length: len }, (_, x) => {
      const dy = y - r, d = Math.hypot(x - hx, dy)
      if (d <= r + 0.2) return d / r < 0.4 ? '1' : d / r < 0.7 ? '2' : d / r < 0.95 ? '3' : '4'
      if (x >= hx) return '.'
      const k = x / hx, half = r * Math.pow(k, 0.9)
      if (Math.abs(dy) > half) return '.'
      const e = Math.abs(dy) / Math.max(0.5, half)
      return k > 0.6 && e < 0.45 ? '2' : k > 0.3 && e < 0.7 ? '3' : '4'
    }).join(''),
  )
}
/** A stone out of the sky, `r` round: dark and mottled, its leading face (the right) white-hot. */
const boulder = (r: number): string[] =>
  Array.from({ length: r * 2 + 1 }, (_, y) =>
    Array.from({ length: r * 2 + 1 }, (_, x) => {
      const dx = x - r, d = Math.hypot(dx, y - r) / r, lead = dx / r
      if (d > 1.05) return '.'
      if (d > 0.78 && lead > 0.25) return lead > 0.65 ? '1' : '2'
      if (d > 0.55 && lead > 0.05) return '3'
      return (x * 7 + y * 13) % 5 === 0 ? '4' : '5'
    }).join(''),
  )
/** A round light: white at its heart, the look's tones out to its rim. */
const disc = (r: number): string[] =>
  Array.from({ length: r * 2 + 1 }, (_, y) =>
    Array.from({ length: r * 2 + 1 }, (_, x) => {
      const d = Math.hypot(x - r, y - r) / r
      return d > 1.04 ? '.' : d < 0.45 ? '1' : d < 0.72 ? '2' : d < 0.92 ? '3' : '4'
    }).join(''),
  )

defineArt('mage-missile', ['.....2221..', '..43322111.', '44333221111', '..43322111.', '.....2221..'])
// a rune in the arcane's deeper tones (seen on pale ground)
defineArt('mage-rune', ['3.4.3', '.434.', '4.3.4', '.4.4.', '34.43'])
defineArt('mage-fireball', comet(13, 4))
defineArt('mage-pyro', comet(21, 5))
defineArt('mage-sun-small', disc(4))
defineArt('mage-sun-mid', disc(8))
defineArt('mage-sun', disc(12))
// a lance of ice; an icicle (both fly point first); a meteor's stone, its face alight; a clod of it; a storm cloud
defineArt('mage-lance', ['..................22....', '.............3332222211.', '444433333333322222111111', '.............3332222211.', '..................22....'])
defineArt('mage-icicle', ['..3322........', '.33222211.....', '4332222111111.', '43322221111111', '4332222111111.', '.33222211.....', '..3322........'])
defineArt('mage-meteor', boulder(7))
defineArt('mage-rock', ['.55.', '5545', '5455', '.55.'])
defineArt('mage-cloud', ['.....3333.......333....', '...33444433..33444433..', '..3444444443344444443..', '.344444444444444444443.', '34445544444445554444443', '44555555444455555544444', '.555555555555555555555.', '..5555555.5555555.555..'])

// ---------------------------------------------------------------------- parts

/** The staff's head: a little out along the facing, held high. */
const staff = (s: Stage): P => ({ x: s.me.x + s.dv[0] * 6, y: s.me.y + s.dv[1] * 4 - 5 })
/** Where a cast's one line ends. */
const lineEnd = (s: Stage): P => {
  const l = s.c.lines?.[0]
  return l ? { x: s.from.x + s.dv[0] * l.len * T, y: s.from.y + s.dv[1] * l.len * T } : s.from
}
/** How deep a cell lies down the facing from the caster (a slam's rows). */
const depthOf = (s: Stage, c: { x: number; y: number }): number => Math.abs((c.x - s.c.x) * s.dv[0] + (c.y - s.c.y) * s.dv[1])
const feetOf = (c: { x: number; y: number }): P => ({ x: c.x * T + T / 2, y: (c.y + 1) * T })

/** One struck by cold: lit pale a moment, ice broken off it, flakes let go. */
const chill = (s: Stage, p: P, h: number, big = false): void => {
  const k = s.kit
  k.tint(s.c.hits?.[h]?.id, 0xc8f0ff, big ? 190 : 120)
  k.spray(p.x, p.y, { look: 'frost', n: big ? 10 : 6, speed: [30, 110], gravity: 220, life: [260, 520], size: [1, 3], floor: 9 })
  for (let i = 0; i < (big ? 3 : 2); i++) k.show('snow', p.x + rnd(-7, 7), p.y - rnd(2, 10), { look: 'frost', ms: rnd(420, 700), dy: -rnd(6, 12), dx: rnd(-5, 5), turn: 120, fade: 200, delay: i * 50 })
}
/** One struck by fire: flame at its feet a moment, embers off it. */
const sear = (s: Stage, p: P, h = 12): void => {
  s.kit.flame(p.x, p.y + 9, { look: 'fire', n: 2, spread: 4, h, ms: 480 })
  s.kit.spray(p.x, p.y, { look: 'fire', n: 6, angle: [-PI * 0.8, -PI * 0.2], speed: [30, 90], gravity: -40, life: [300, 600] })
}
/** One struck by lightning: a sign of it over its head, arcs thrown off it along the ground. */
const shock = (s: Stage, p: P, arcs = 2): void => {
  const k = s.kit
  k.show('zap', p.x + rnd(-3, 3), p.y - 13, { look: 'storm', ms: 380, dy: -5, fade: 160 })
  for (let j = 0; j < arcs; j++) {
    const a = rnd(0, PI * 2)
    k.bolt(p, { x: p.x + Math.cos(a) * 11, y: p.y + 6 + Math.sin(a) * 5 }, { look: 'storm', forks: 0, w: 1, ms: 130, delay: j * 50, jag: 3 })
  }
}

/** Storm clouds drawn in over a place from either side, standing there so long. */
const clouds = (s: Stage, p: P, n: number, ms: number, wide = 15): void => {
  for (let i = 0; i < n; i++) {
    const side = i % 2 ? 1 : -1
    const x = p.x + (i - (n - 1) / 2) * wide, y = p.y + (i % 2) * 5 - (i % 3) * 3
    s.kit.show('mage-cloud', x + side * 40, y, { look: 'steel', ms, fade: 500, dx: -side * 40, ease: 'Cubic.easeOut', depth: AIR - 2, alpha: 0.92, delay: i * 60 })
  }
}

/** Lightning come down on a rain's cells: a bolt on each foe struck, the rest on open ground. */
const strikes = (s: Stage, o: { n: number; over: number; base?: number; height: number; sky?: number; w: number; forks: number; pow: Pow; wander?: number; onGround?: (g: P, hit: boolean) => void }): void => {
  const k = s.kit
  const base = o.base ?? 0
  const spots: { p: P; t: number; hit?: number }[] = s.hits().map((h) => ({ p: s.hitP(h), t: base + rnd(0, o.over * 0.6), hit: h }))
  const taken = new Set((s.c.hits ?? []).map((h) => `${h.x},${h.y}`))
  const free = (s.c.cells ?? []).filter((c) => !taken.has(`${c.x},${c.y}`))
  while (spots.length < o.n && free.length) {
    const q = s.cell(free.splice(Math.floor(Math.random() * free.length), 1)[0])
    spots.push({ p: { x: q.x + rnd(-4, 4), y: q.y + rnd(-3, 3) }, t: base + rnd(0, o.over) })
  }
  for (const sp of spots) {
    if (sp.hit !== undefined) s.land(sp.hit, sp.t, o.pow)
    s.after(sp.t, () => {
      const p = sp.hit !== undefined ? s.hitP(sp.hit) : sp.p
      const g = { x: p.x, y: p.y + (sp.hit !== undefined ? 8 : 3) }
      // out of the clouds where there are clouds (`sky`), else from so high over the place
      k.bolt({ x: g.x + rnd(-(o.wander ?? 8), o.wander ?? 8), y: Math.min(o.sky ?? g.y - o.height, g.y - 40) }, g, { look: 'storm', forks: o.forks, w: o.w, ms: 220 })
      o.onGround?.(g, sp.hit !== undefined)
    })
  }
}

/** The eight posts of a cage round a place: its corners and the middles of its sides. */
const posts = (p: P, r: number): P[] => [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]].map(([x, y]) => ({ x: p.x + x * r, y: p.y + y * r }))

export const MAGE: Record<string, Show> = {
  // ------------------------------------------------------------------ the staff

  /** Three lights conjured about the staff's head, then let go one after another, each closing on the one mark from its own side. */
  'arcane-missiles': (s) => {
    const k = s.kit
    const lines = s.c.lines ?? []
    const [dx, dy] = s.dv
    const tip = staff(s)
    const HOLD = 110
    k.sigil(s.feet.x, s.feet.y, { pattern: 'summon', r: 10, look: 'arcane', ms: 620 })
    k.swing(s.c.who, s.c.dir)
    k.sfx('shimmer', 0.22, 1.5)
    lines.forEach((l, i) => {
      const hit = s.hits(l.n ?? i)[0]
      const end = hit !== undefined ? s.hitP(hit) : { x: s.from.x + dx * l.len * T, y: s.from.y + dy * l.len * T }
      const side = i - (lines.length - 1) / 2
      // beside the staff, across the facing; the middle one a little ahead
      const from = { x: tip.x - dy * side * 11 + dx * (side === 0 ? 4 : 0), y: tip.y + dx * side * 11 + dy * (side === 0 ? 4 : 0) - (dx !== 0 && side === 0 ? 0 : 1) }
      const t0 = HOLD + i * 95
      const ms = Math.max(120, Math.hypot(end.x - from.x, end.y - from.y) / 0.36)
      k.show('orb', from.x, from.y, { look: 'arcane', ms: t0, fade: 10, delay: i * 25 })
      k.glow(from.x, from.y, { look: 'arcane', r: 8, ms: t0, alpha: 0.7, delay: i * 25 })
      s.after(t0, () => {
        k.spark(from.x, from.y, { look: 'arcane', size: 11, n: 3 })
        k.ring(from.x, from.y, { look: 'arcane', r: 6, air: true, ms: 160 })
        k.recoil(s.c.who, -dx, -dy)
        k.sfx('magic2', 0.24, 1 + i * 0.14)
      })
      k.shot(from, end, { art: 'mage-missile', look: 'arcane', ms, delay: t0, arc: dx !== 0 ? side * 10 : 0, trail: 2, glow: 11, ease: 'Sine.easeIn' })
      if (hit === undefined) return void s.after(t0 + ms, () => k.spark(end.x, end.y, { look: 'arcane', size: 9, n: 3 }))
      s.land(hit, t0 + ms, { size: 1, look: 'arcane', sound: 'hit3' })
      s.after(t0 + ms, () => {
        const p = s.hitP(hit)
        k.ring(p.x, p.y, { look: 'arcane', r: 8, air: true, ms: 200 })
        k.show('star', p.x + rnd(-5, 5), p.y - 7, { look: 'arcane', ms: 300, dy: -6, fade: 140 })
      })
    })
  },
  /** Come apart in lights where one stood, a thread of them run to where one stands again. */
  blink: (s) => {
    const k = s.kit
    const path = s.c.path ?? []
    if (path.length < 2) return
    const pa = feetOf(path[0]), pb = feetOf(path[path.length - 1])
    k.ghost(s.c.who, { look: 'arcane', at: pa, ms: 260, alpha: 0.8 })
    k.ring(pa.x, pa.y - 2, { look: 'arcane', r: 14, ms: 200, inward: true })
    k.pillar(pa.x, pa.y, { look: 'arcane', w: 3, h: 44, from: 'ground', ms: 180 })
    k.spray(pa.x, pa.y - 9, { look: 'arcane', n: 14, speed: [20, 80], life: [200, 420] })
    k.sfx('shimmer', 0.3, 1.3)
    k.beam({ x: pa.x, y: pa.y - 9 }, { x: pb.x, y: pb.y - 9 }, { look: 'arcane', w: 2, ms: 220, delay: 30 })
    for (let i = 0; i < 6; i++) k.shot({ x: pa.x + rnd(-4, 4), y: pa.y - rnd(3, 15) }, { x: pb.x + rnd(-3, 3), y: pb.y - rnd(3, 15) }, { art: 'needle', look: 'arcane', ms: 110, delay: 15 + i * 14, scale: 0.6 })
    k.hide(s.c.who, 120)
    s.after(120, () => {
      k.ring(pb.x, pb.y - 2, { look: 'arcane', r: 13, ms: 240 })
      k.spark(pb.x, pb.y - 9, { look: 'arcane', size: 15, n: 8 })
      k.tint(s.c.who, 0xd0dcff, 90)
      for (let i = 0; i < 3; i++) k.show('star', pb.x + rnd(-8, 8), pb.y - rnd(4, 18), { look: 'arcane', ms: 320, dy: -5, fade: 160, delay: i * 40 })
      k.sfx('magic2', 0.26, 1.4)
    })
  },
  /** Lightning from the staff to the first, and on from each to the next: every leap its own crack, arcs left crawling. */
  'chain-lightning': (s) => {
    const k = s.kit
    const tip = staff(s)
    k.glow(tip.x, tip.y, { look: 'storm', r: 9, ms: 200, alpha: 0.9 })
    k.spark(tip.x, tip.y, { look: 'storm', size: 11, n: 4 })
    k.swing(s.c.who, s.c.dir)
    k.recoil(s.c.who, -s.dv[0] * 2, -s.dv[1] * 2)
    k.sfx('thunder', 0.4, 1.3)
    let from: P = tip
    s.hits().forEach((h, i) => {
      const a = from, t = i * 85
      s.after(t, () => {
        k.bolt(a, s.hitP(h), { look: 'storm', forks: 3, w: 2, ms: 230 })
        k.bolt(a, s.hitP(h), { look: 'storm', forks: 0, w: 1, ms: 160, delay: 120, jag: 4 })
      })
      s.land(h, t + 30, { size: 2, look: 'storm', sound: i === 0 ? false : 'hit3' })
      s.after(t + 30, () => shock(s, s.hitP(h)))
      from = s.hitP(h)
    })
  },
  /** Fire gathered at the staff, a ball of it with its tail, the burst and what it leaves burning. */
  fireball: all(
    drawn(100, 5, 'fire'),
    loose({
      wind: 100, art: 'mage-fireball', look: 'fire', trail: 2, glow: 16, speed: 0.36, recoil: 2, pow: false, sound: 'fireball',
      onEnd: (s, _end, ms) => blast({ at: ms, look: 'fire', flames: 5, decal: 'scorch', pow: { size: 2, look: 'fire', sound: false }, sound: 'explosion' })(s),
    }),
    onHits((s, p) => sear(s, p)),
  ),
  /** A shard of ice that leaves its cold in the air behind it; what it strikes stands in crystals a moment. */
  'frost-bolt': all(
    drawn(80, 5, 'frost'),
    loose({
      wind: 80, art: 'shard', look: 'frost', trail: 3, glow: 9, speed: 0.5, recoil: 1.5, sound: 'ice', pow: { size: 2, look: 'frost', sound: 'ice' },
      onEnd: (s, end, ms) => !s.c.hits?.length && s.after(ms, () => s.kit.puff(end.x, end.y, { look: 'frost', r: 5, tones: [1, 2, 3], alpha: 0.8 })),
    }),
    onHits((s, p, h) => {
      chill(s, p, h)
      s.kit.decal(p.x, p.y + 9, { look: 'frost', kind: 'frost', r: 9, ms: 1200 })
      for (const side of [-1, 1]) s.kit.spike(p.x + side * 8, p.y + 10, { look: 'frost', h: 12, w: 7, hold: 420, flipX: side > 0 })
    }),
  ),
  /** The cold let go all round: rings of it over the ground, a crown of ice thrust up at its edge. */
  'frost-nova': (s) => {
    const k = s.kit
    const f = s.feet
    const r = (s.c.range ?? 2) * T + T / 2
    k.sfx('ice', 0.42)
    k.tint(s.c.who, 0xc8f0ff, 80)
    k.hop(s.c.who, 3, 180)
    k.decal(f.x, f.y, { look: 'frost', kind: 'frost', r: Math.round(r * 0.9), ms: 1500 })
    for (let i = 0; i < 3; i++) k.ring(f.x, f.y - 2, { look: 'frost', r: Math.round(r * (1 - i * 0.25)), ms: r / 0.3 + 100, delay: i * 60 })
    k.glow(f.x, f.y - 6, { look: 'frost', r: 30, ms: 240, alpha: 0.7 })
    k.spray(f.x, f.y - 2, { look: 'frost', n: 22, speed: [r * 1.4, r * 3], life: [240, 460], drag: 2.6, flat: true })
    const n = 8 + (s.c.range ?? 2) * 3
    for (let i = 0; i < n; i++) {
      const a = (i / n) * PI * 2
      k.spike(f.x + Math.cos(a) * r * 0.9, f.y + Math.sin(a) * r * 0.8 + 3, { look: 'frost', h: pick([14, 18, 22]), w: 9, hold: 380, delay: 100 + (i % 2) * 45, flipX: Math.cos(a) > 0 })
    }
    s.after(100, () => k.shake(2))
    for (const h of s.hits()) s.land(h, Math.hypot(s.hitP(h).x - f.x, s.hitP(h).y - f.y) / 0.3, { size: 1, look: 'frost', sound: 'ice' })
    onHits((st, p, h) => chill(st, p, h, true))(s)
  },
  /** Six runes come in from all round and lock into a ring about the caster: the ward is shut. */
  'mana-ward': (s) => {
    const k = s.kit
    const me = s.me, f = s.feet
    k.sigil(f.x, f.y, { pattern: 'summon', r: 16, look: 'arcane', ms: 1000 })
    k.sfx('magic2', 0.28)
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * PI * 2
      const to = { x: me.x + Math.cos(a) * 12, y: me.y + Math.sin(a) * 9 }
      const next = { x: me.x + Math.cos(a + PI / 3) * 12, y: me.y + Math.sin(a + PI / 3) * 9 }
      k.shot({ x: me.x + Math.cos(a) * 34, y: me.y + Math.sin(a) * 24 }, to, { art: 'mage-rune', look: 'arcane', ms: 200, delay: i * 25, ease: 'Quad.easeOut', spin: 9, onArrive: () => k.show('mage-rune', to.x, to.y, { look: 'arcane', ms: 520 - i * 25, fade: 160, depth: Math.sin(a) > 0 ? AIR : standing(me.y) - 2 }) })
      // the six joined: the ward's wall
      k.beam(to, next, { look: 'arcane', w: 2, ms: 300, delay: 350, depth: Math.sin(a + PI / 6) > 0 ? AIR : standing(me.y) - 2 })
    }
    s.after(360, () => {
      k.ring(me.x, me.y, { look: 'arcane', r: 15, air: true, ms: 300 })
      k.ring(me.x, me.y, { look: 'arcane', r: 12, air: true, ms: 240, delay: 60, inward: true })
      k.show('shield', me.x, me.y - 21, { look: 'arcane', ms: 620, dy: -4, fade: 260 })
      k.glow(me.x, me.y, { look: 'arcane', r: 20, ms: 360, alpha: 0.6 })
      k.tint(s.c.who, 0xd0dcff, 90)
      k.sfx('shimmer', 0.34)
    })
  },
  /**
   * The Meteor: the light goes; a mark burns on the ground and a shadow grows in it; the stone comes down out of the
   * sky on a slant with its fire behind it; where it lands the ground is broken and thrown about.
   */
  meteor: (s) => {
    const k = s.kit
    const p = s.cell(s.c.at ?? s.c)
    const r = (s.c.radius ?? 2) * T + T / 2
    const WIND = 420, FALL = 240, HIT = WIND + FALL
    const top = { x: p.x + 96, y: p.y - 170 }
    const tip = staff(s)
    k.dim(0.42, HIT + 500, 0x120604)
    k.hop(s.c.who, 3, 300)
    k.swing(s.c.who, s.c.dir)
    k.shot(tip, { x: tip.x + 30, y: tip.y - 150 }, { art: 'needle', look: 'fire', ms: 200, trail: 3 })
    k.sfx('charge', 0.4, 0.8)
    k.sigil(p.x, p.y, { pattern: 'fire', r: Math.round(r), look: 'fire', ms: HIT + 200 })
    for (let i = 0; i < 3; i++) k.ring(p.x, p.y, { look: 'fire', r: Math.round(r - i * 10), ms: 300, delay: i * 130, inward: true })
    k.decal(p.x, p.y + 2, { look: 'earth', kind: 'scorch', r: 8, ms: FALL, delay: WIND - 120, alpha: 0.6 })
    k.decal(p.x, p.y + 2, { look: 'earth', kind: 'scorch', r: 16, ms: 100, delay: WIND + 110, alpha: 0.7 })
    s.after(WIND, () => k.sfx('fireball', 0.5, 0.6))
    // what it does is done as it arrives: on the clock of its own flight, so a dropped frame cannot part the two
    k.shot(top, { x: p.x, y: p.y - 2 }, { art: 'mage-meteor', look: 'fire', ms: FALL, delay: WIND, trail: 1, glow: 30, ease: 'Quad.easeIn', onArrive: () => impact() })
    for (let j = 0; j < 3; j++) k.shot({ x: top.x + rnd(-9, 9), y: top.y + rnd(-9, 9) }, { x: p.x + rnd(-6, 6), y: p.y - 4 }, { art: 'mage-fireball', look: 'fire', ms: FALL - 30 - j * 25, delay: WIND + 10, trail: 2, ease: 'Quad.easeIn' })
    const impact = (): void => {
      k.flash(0xffd24a, 0.18, 240)
      k.stop(90)
      k.shake(5.5, 420)
      k.sfx('blast', 0.55, 0.8)
      k.sfx('explosion', 0.45, 0.7)
      k.glow(p.x, p.y - 4, { look: 'fire', r: r * 1.5, ms: 320, alpha: 0.95, grow: 1.7 })
      for (let i = 0; i < 3; i++) k.ring(p.x, p.y, { look: 'fire', r: Math.round(r * (1 - i * 0.28)), ms: 360 + i * 40, delay: i * 70 })
      k.spark(p.x, p.y - 4, { look: 'fire', size: 31, n: 0 })
      k.decal(p.x, p.y + 2, { look: 'earth', kind: 'crack', r: Math.round(r * 0.8), ms: 2600 })
      k.decal(p.x, p.y + 2, { look: 'fire', kind: 'scorch', r: Math.round(r * 0.95), ms: 2600 })
      k.spray(p.x, p.y - 4, { look: 'fire', n: 40, speed: [r * 1.5, r * 5], angle: [-PI, 0], gravity: 300, life: [400, 900], size: [1, 3], drag: 1, floor: 8 })
      for (let i = 0; i < 10; i++) {
        const a = rnd(0, PI * 2), d = rnd(0.5, 1.15) * r
        k.shot(p, { x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d * 0.6 }, { art: 'mage-rock', look: 'fire', ms: rnd(320, 540), arc: rnd(16, 36), spin: 24 })
      }
      k.flame(p.x, p.y + 3, { look: 'fire', n: 9, spread: r * 0.8, ms: 900, h: 16 })
      k.puff(p.x, p.y - 8, { look: 'earth', n: 5, spread: r * 0.5, r: 7, tones: [3, 4, 5], rise: 22, ms: 800, delay: 180, alpha: 0.8 })
    }
    for (const h of s.hits()) s.land(h, HIT + Math.hypot(s.hitP(h).x - p.x, s.hitP(h).y - p.y) / 0.5, { size: 1, look: 'fire', sound: false })
    onHits((st, q) => sear(st, q, 16))(s)
  },
  /** A spark sent up; clouds close over the mark and stand there, and lightning falls out of them. */
  thunderstorm: (s) => {
    const k = s.kit
    if (!s.c.at) return
    const p = s.cell(s.c.at)
    const tip = staff(s)
    const life = ((s.c.count ?? 3) - 1) * 1000 + 900
    k.swing(s.c.who, s.c.dir)
    k.bolt(tip, { x: tip.x + 4, y: tip.y - 120 }, { look: 'storm', forks: 1, w: 1, ms: 180 })
    k.sfx('thunder', 0.3, 1.5)
    k.sigil(p.x, p.y, { pattern: 'storm', r: 24, look: 'storm', ms: life })
    clouds(s, { x: p.x, y: p.y - 58 }, 3, life)
  },
  'thunderstorm:volley': (s) => {
    const k = s.kit
    const p = s.cell(s.c.at ?? s.c)
    k.glow(p.x + rnd(-12, 12), p.y - 58, { look: 'storm', r: 28, ms: 180, alpha: 0.6, depth: AIR - 1 })
    k.sfx('thunder', 0.34, rnd(1.1, 1.4))
    strikes(s, {
      n: 4, over: 380, height: 58, w: 2, forks: 2, wander: 5, pow: { size: 2, look: 'storm', sound: 'hit3' },
      onGround: (g, hit) => (k.ring(g.x, g.y, { look: 'storm', r: 9, ms: 200 }), !hit && k.spark(g.x, g.y, { look: 'storm', size: 11, n: 3 }), k.shake(0.8)),
    })
    onHits((st, q) => shock(st, q, 1))(s)
  },

  // ------------------------------------------------------------------ the Cryomancer

  /** A lance of ice the length of a body, thrown flat and fast: hoarfrost laid under its whole flight, crystals after it. */
  'ice-lance': all(
    drawn(110, 7, 'frost'),
    loose({ wind: 110, art: 'mage-lance', look: 'frost', trail: 2, streak: 3, speed: 0.95, glow: 10, recoil: 3, muzzle: true, sound: 'ice', pow: { size: 2, look: 'frost', sound: 'stab' } }),
    (s) => {
      const l = s.c.lines?.[0]
      if (!l) return
      for (let i = 1; i <= l.len; i++) {
        const p = s.cell({ x: l.x + s.dv[0] * i, y: l.y + s.dv[1] * i })
        const t = 110 + (i * T) / 0.95
        s.kit.decal(p.x, p.y + 3, { look: 'frost', kind: 'frost', r: 7, ms: 1000, delay: t })
        if (i % 2) s.kit.spike(p.x + rnd(-3, 3), p.y + 7, { look: 'frost', h: 10, w: 7, hold: 300, delay: t + 40 })
      }
    },
    onHits((s, p, h) => {
      const a = Math.atan2(s.dv[1], s.dv[0])
      chill(s, p, h)
      s.kit.spray(p.x, p.y, { look: 'frost', n: 8, angle: [a - 0.5, a + 0.5], speed: [70, 170], life: [180, 360], drag: 3, size: [1, 3] })
    }),
  ),
  /** A flake of cold sent over; where it touches, the ice stands up round the one it found and shuts. */
  'glacial-prison': (s) => {
    const k = s.kit
    if (!s.c.lines?.[0]) return
    const tip = staff(s)
    const h = s.hits()[0]
    const end = h !== undefined ? s.hitP(h) : lineEnd(s)
    const ms = Math.max(120, Math.hypot(end.x - tip.x, end.y - tip.y) / 0.4)
    drawn(90, 6, 'frost')(s)
    s.after(90, () => (k.swing(s.c.who, s.c.dir), k.sfx('ice', 0.3, 1.3)))
    let shut = (): void => {}
    k.shot(tip, end, { art: 'snow', look: 'frost', ms, delay: 90, trail: 2, glow: 12, spin: 14, onArrive: () => shut() })
    const T0 = 90 + ms
    if (h === undefined) return void s.after(T0, () => (k.puff(end.x, end.y, { look: 'frost', n: 2, spread: 4, r: 5, tones: [1, 2, 3], alpha: 0.8 }), k.spray(end.x, end.y, { look: 'frost', n: 6, speed: [20, 60], life: [200, 400] })))
    s.land(h, T0, { bare: true })
    shut = () => {
      const p = s.hitP(h), f = { x: p.x, y: p.y + 9 }
      k.ring(f.x, f.y, { look: 'frost', r: 18, ms: 200, inward: true })
      k.decal(f.x, f.y, { look: 'frost', kind: 'frost', r: 14, ms: 2600 })
      // tall behind it, low before it: shut in, and still seen
      const ice: [number, number, number, number][] = [[-8, -3, 26, 11], [8, -3, 28, 11], [0, -5, 32, 13], [-9, 3, 14, 9], [9, 3, 12, 9], [0, 5, 9, 7]]
      ice.forEach(([ox, oy, hh, w], i) => k.spike(f.x + ox, f.y + oy + 1, { look: 'frost', h: hh, w, hold: 1500, delay: 50 + i * 35, flipX: ox > 0 }))
      k.glow(p.x, p.y, { look: 'frost', r: 20, ms: 300, alpha: 0.8 })
      k.spark(p.x, p.y, { look: 'frost', size: 17, n: 10 })
      chill(s, p, h, true)
      k.shake(1.6)
      k.stop(30)
      k.sfx('ice', 0.45, 0.7)
    }
  },
  /** The staff driven at the ground: a crack of frost runs out, and the ice comes up through the place from its middle. */
  'ice-spikes': (s) => {
    const k = s.kit
    if (!s.c.at) return
    const c = s.c.at
    const p = s.cell(c), f = s.feet
    const [dx, dy] = s.dv
    const T0 = 150
    k.lunge(s.c.who, dx * 2, dy * 2)
    k.swing(s.c.who, s.c.dir)
    k.spark(f.x + dx * 8, f.y + dy * 6, { look: 'frost', size: 11, n: 4 })
    k.sfx('ice', 0.3, 1.4)
    for (let i = 1; i <= 3; i++) k.spike(f.x + dx * i * 9 + rnd(-2, 2), f.y + dy * i * 9 + 2, { look: 'frost', h: 6 + i * 2, w: 7, hold: 160, delay: i * 35 })
    k.decal(p.x, p.y + 2, { look: 'frost', kind: 'frost', r: 26, ms: 1800, delay: T0 })
    for (const cell of s.c.cells ?? []) {
      const q = s.cell(cell)
      const d = Math.max(Math.abs(cell.x - c.x), Math.abs(cell.y - c.y))
      const t = T0 + d * 70 + rnd(0, 30)
      k.spike(q.x + rnd(-3, 3), q.y + 7, { look: 'frost', h: d === 0 ? 30 : pick([18, 22, 26]), w: d === 0 ? 13 : 11, hold: 420, delay: t, flipX: Math.random() < 0.5 })
      if (Math.random() < 0.6) k.spike(q.x + rnd(-6, 6), q.y + 3, { look: 'frost', h: pick([10, 12, 14]), w: 7, hold: 380, delay: t + 30 })
    }
    s.after(T0, () => {
      k.shake(2.6, 240)
      k.ring(p.x, p.y + 2, { look: 'frost', r: 28, ms: 300 })
      k.sfx('ice', 0.45, 0.8)
      k.sfx('crash', 0.3, 1.2)
    })
    for (const h of s.hits()) {
      const v = s.c.hits![h]
      s.land(h, T0 + Math.max(Math.abs(v.x - c.x), Math.abs(v.y - c.y)) * 70 + 60, { size: 2, look: 'frost', sound: 'stab' })
    }
    onHits((st, q, h) => chill(st, q, h))(s)
  },
  /** The ground gone white from its middle out, a breath of mist standing over it, glints on the ice. */
  'frozen-ground': (s) => {
    const k = s.kit
    const made = s.c.made ?? []
    if (!made.length) return
    const mid = s.cell({ x: made.reduce((n, m) => n + m.x, 0) / made.length, y: made.reduce((n, m) => n + m.y, 0) / made.length })
    const tip = staff(s)
    k.swing(s.c.who, s.c.dir)
    k.beam(tip, mid, { look: 'frost', w: 1, ms: 160 })
    k.sfx('ice', 0.36, 0.8)
    s.after(100, () => {
      k.ring(mid.x, mid.y + 2, { look: 'frost', r: 32, ms: 420 })
      k.ring(mid.x, mid.y + 2, { look: 'frost', r: 20, ms: 320, delay: 80 })
      k.spark(mid.x, mid.y, { look: 'frost', size: 17, n: 8 })
      k.glow(mid.x, mid.y, { look: 'frost', r: 26, ms: 300, alpha: 0.7 })
      k.shake(1.2)
    })
    for (const m of made) {
      const q = s.cell(m)
      const t = 110 + Math.hypot(q.x - mid.x, q.y - mid.y) * 6
      k.decal(q.x, q.y + 2, { look: 'frost', kind: 'frost', r: 10, ms: 2400, delay: t })
      // rime at each cell's edge, a flake let go off it, a breath of cold rising
      k.spike(q.x + pick([-6, 6]), q.y + 7, { look: 'frost', h: pick([7, 9, 11]), w: 7, hold: 900, delay: t, flipX: Math.random() < 0.5 })
      k.show('snow', q.x + rnd(-4, 4), q.y - 2, { look: 'frost', ms: rnd(600, 900), dy: -rnd(8, 14), dx: rnd(-4, 4), turn: 140, fade: 240, delay: t + 40 })
      s.after(t, () => k.spray(q.x, q.y + 2, { look: 'frost', n: 5, angle: [-PI * 0.7, -PI * 0.3], speed: [8, 30], gravity: -12, life: [500, 1000], spread: 7, size: [1, 2] }))
      for (let j = 0; j < 2; j++) k.show('star', q.x + rnd(-6, 6), q.y + rnd(-4, 5), { look: 'frost', ms: 260, fade: 120, delay: t + rnd(300, 1600) })
    }
  },
  /** The Blizzard called down round the caster: the wind seen crossing it, snow driven with it, for as long as it lasts. */
  blizzard: (s) => {
    const k = s.kit
    const f = s.feet
    const r = ((s.c.radius ?? 2) + 0.5) * T
    const life = ((s.c.count ?? 5) - 1) * 1000 + 900
    k.dim(0.22, 700, 0x0a1a30)
    k.sigil(f.x, f.y, { pattern: 'frost', r: Math.round(r), look: 'frost', ms: life })
    k.hop(s.c.who, 3, 300)
    k.tint(s.c.who, 0xc8f0ff, 90)
    k.sfx('wind', 0.45, 0.8)
    k.sfx('ice', 0.3)
    for (let i = 0; i < 3; i++) k.ring(f.x, f.y, { look: 'frost', r: Math.round(r * (0.5 + i * 0.25)), ms: 420, delay: i * 90 })
    for (let i = 0; i < Math.floor(life / 140); i++)
      s.after(i * 140, () => {
        const q = { x: f.x + rnd(-r, r), y: f.y + rnd(-r, r) * 0.8 - 6 }
        gust(s, q, rnd(8, 20), rnd(18, 34), 'frost')
        k.show('snow', q.x + rnd(-10, 10), q.y - rnd(10, 30), { look: 'frost', ms: rnd(500, 800), dx: rnd(14, 26), dy: rnd(14, 24), turn: 180, fade: 200 })
      })
  },
  'blizzard:volley': all(
    fall({
      art: 'shard', look: 'frost', n: 14, slant: 26, height: 96, ms: 150, over: 700, trail: true, pow: { size: 1, look: 'frost', sound: 'ice' }, sound: 'ice',
      onGround: (s, p) => (s.kit.spray(p.x, p.y + 2, { look: 'frost', n: 5, angle: [-PI, 0], speed: [30, 90], gravity: 240, life: [220, 420], floor: 3 }), Math.random() < 0.4 && s.kit.decal(p.x, p.y + 3, { look: 'frost', kind: 'frost', r: 5, ms: 800 })),
    }),
    (s) => s.kit.sfx('wind', 0.25, rnd(0.9, 1.2)),
    onHits((s, p, h) => chill(s, p, h)),
  ),
  /** The Glacier: a wall of ice that goes down the ground row on row, each row thrust up as the last one stands. */
  glacier: (s) => {
    const k = s.kit
    const [dx, dy] = s.dv
    const cells = s.c.cells ?? []
    const range = s.c.range ?? 5
    const STEP = 55, T0 = 140
    k.lunge(s.c.who, dx * 3, dy * 3)
    k.swing(s.c.who, s.c.dir)
    k.ring(s.feet.x, s.feet.y, { look: 'frost', r: 14, ms: 240 })
    k.sfx('ice', 0.4, 0.7)
    k.sfx('rumble', 0.4)
    for (const c of cells) {
      const d = depthOf(s, c)
      const q = s.cell(c)
      const t = T0 + d * STEP
      const centre = (c.x - s.c.x) * dy === 0 && (c.y - s.c.y) * dx === 0
      k.spike(q.x + rnd(-2, 2), q.y + 7, { look: 'frost', h: centre ? 32 : 24, w: 13, hold: 300 + (range - d) * 30, delay: t, flipX: Math.random() < 0.5 })
      k.spike(q.x + rnd(-5, 5), q.y + 2, { look: 'frost', h: 14, w: 9, hold: 560, delay: t + 50 })
      k.decal(q.x, q.y + 2, { look: 'frost', kind: 'frost', r: 10, ms: 1700, delay: t })
      s.after(t, () => k.spray(q.x, q.y + 2, { look: 'frost', n: 4, angle: [-PI * 0.8, -PI * 0.2], speed: [30, 90], gravity: 200, life: [240, 460], spread: 6, floor: 4 }))
    }
    for (let d = 1; d <= range; d++) s.after(T0 + d * STEP, () => (k.shake(1.7, 120), d % 2 === 1 && k.sfx('ice', 0.3, 0.8 + d * 0.05)))
    for (const h of s.hits()) s.land(h, T0 + depthOf(s, s.c.hits![h]) * STEP + 40, { size: 2, look: 'frost', sound: 'crash' })
    onHits((st, p, h) => chill(st, p, h, true))(s)
  },
  /** The Cold Wave: a breath drawn in, then the cold rolled out every way, the ground white behind it, each foe shut in ice. */
  'cold-wave': (s) => {
    const k = s.kit
    const f = s.feet
    const r = (s.c.range ?? 3) * T + T / 2
    const T0 = 180, SPEED = 0.26
    k.dim(0.3, 620, 0x081830)
    k.hop(s.c.who, 4, 280)
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * PI * 2
      k.shot({ x: f.x + Math.cos(a) * 30, y: f.y - 6 + Math.sin(a) * 20 }, { x: f.x, y: f.y - 8 }, { art: 'snow', look: 'frost', ms: 160, delay: i * 4, spin: 12 })
    }
    k.sfx('wind', 0.4, 0.7)
    s.after(T0, () => {
      k.flash(0xc8f0ff, 0.1, 200)
      k.shake(3, 300)
      k.sfx('ice', 0.5, 0.6)
      for (let i = 0; i < 4; i++) k.ring(f.x, f.y - 2, { look: 'frost', r: Math.round(r * (1 - i * 0.2)), ms: r / SPEED + 140, delay: i * 55 })
      k.glow(f.x, f.y - 6, { look: 'frost', r: 40, ms: 300, alpha: 0.8 })
      k.decal(f.x, f.y, { look: 'frost', kind: 'frost', r: Math.round(r * 0.95), ms: 2400 })
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * PI * 2
        k.shot({ x: f.x + Math.cos(a) * 8, y: f.y - 2 + Math.sin(a) * 6 }, { x: f.x + Math.cos(a) * r, y: f.y - 2 + Math.sin(a) * r * 0.8 }, { art: 'snow', look: 'frost', ms: r / SPEED, trail: 4, spin: 10, ease: 'Quad.easeOut' })
      }
    })
    for (const c of s.c.cells ?? []) {
      const q = s.cell(c)
      if (Math.random() < 0.4) s.after(T0 + Math.hypot(q.x - f.x, q.y - f.y) / SPEED, () => k.spray(q.x, q.y + 2, { look: 'frost', n: 4, angle: [-PI * 0.7, -PI * 0.3], speed: [8, 30], gravity: -12, life: [400, 800], spread: 7, size: [1, 2] }))
    }
    for (const h of s.hits()) s.land(h, T0 + Math.hypot(s.hitP(h).x - f.x, s.hitP(h).y - f.y) / SPEED, { size: 2, look: 'frost', sound: 'ice' })
    onHits((st, p, h) => {
      chill(st, p, h, true)
      for (const [ox, oy, hh] of [[-8, -2, 22], [8, -2, 24], [0, 4, 10]]) st.kit.spike(p.x + ox, p.y + 10 + oy, { look: 'frost', h: hh, w: 9, hold: 900, flipX: ox > 0 })
    })(s)
  },
  /**
   * Endless Winter: the light goes cold; a breath drawn in from all round and let go as a ring of white; ice stands
   * up at the rim of everything near; and the snow falls over it for as long as the winter lasts.
   */
  'endless-winter': (s) => {
    const k = s.kit
    const f = s.feet
    const r = ((s.c.radius ?? 3) + 0.5) * T
    const life = ((s.c.count ?? 6) - 1) * 1000 + 1000
    const OUT = 380
    k.dim(0.5, 1500, 0x061224)
    k.hop(s.c.who, 6, 700)
    k.tint(s.c.who, 0xc8f0ff, 140)
    k.sfx('shimmer', 0.4, 0.7)
    k.sfx('wind', 0.5, 0.6)
    for (let i = 0; i < 4; i++) k.ring(f.x, f.y, { look: 'frost', r: Math.round(r * (1 - i * 0.2)), ms: 420, delay: i * 80, inward: true })
    k.pillar(f.x, f.y, { look: 'frost', w: 4, h: 160, from: 'ground', ms: 520, delay: OUT - 80 })
    s.after(OUT, () => {
      k.flash(0xc8f0ff, 0.14, 300)
      k.shake(3.5, 400)
      k.sfx('ice', 0.5, 0.5)
      for (let i = 0; i < 3; i++) k.ring(f.x, f.y, { look: 'frost', r: Math.round(r * (0.5 + i * 0.25)), ms: 520, delay: i * 90 })
      k.decal(f.x, f.y, { look: 'frost', kind: 'frost', r: Math.round(r), ms: life })
      k.spray(f.x, f.y - 4, { look: 'frost', n: 36, speed: [r * 1.2, r * 3], life: [300, 640], drag: 2.4, flat: true })
    })
    k.sigil(f.x, f.y, { pattern: 'frost', r: Math.round(r * 0.9), look: 'frost', ms: life, delay: OUT })
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * PI * 2
      k.spike(f.x + Math.cos(a) * r * 0.95, f.y + Math.sin(a) * r * 0.85 + 4, { look: 'frost', h: pick([16, 20, 26]), w: 11, hold: 1700, delay: OUT + 40 + i * 30, flipX: i % 2 === 0 })
    }
    for (let i = 0; i < Math.floor(life / 90); i++)
      s.after(OUT + i * 90, () => k.show('snow', f.x + rnd(-r, r) - 8, f.y + rnd(-r, r) * 0.8 - rnd(40, 70), { look: 'frost', ms: rnd(700, 1100), dx: rnd(6, 16), dy: rnd(34, 60), turn: rnd(-180, 180), fade: 240, alpha: 0.9 }))
  },
  'endless-winter:volley': all(
    (s) => {
      const k = s.kit
      const p = s.cell(s.c.at ?? s.c)
      const r = ((s.c.radius ?? 3) + 0.5) * T
      k.ring(p.x, p.y, { look: 'frost', r: Math.round(r), ms: 520 })
      for (let i = 0; i < 5; i++) gust(s, { x: p.x + rnd(-r, r), y: p.y + rnd(-r, r) * 0.8 }, rnd(6, 16), rnd(24, 40), 'frost', i * 90)
      k.shake(1.8, 300)
      k.sfx('wind', 0.3, rnd(0.7, 0.9))
    },
    fall({
      art: 'mage-icicle', look: 'frost', n: 16, slant: 14, height: 120, ms: 140, over: 760, trail: true, pow: { size: 2, look: 'frost', sound: 'ice' }, sound: 'ice',
      onGround: (s, p) => (s.kit.spike(p.x, p.y + 6, { look: 'frost', h: pick([12, 14, 18]), w: 9, hold: 300 }), s.kit.ring(p.x, p.y + 3, { look: 'frost', r: 7, ms: 200 })),
    }),
    onHits((s, p, h) => chill(s, p, h, true)),
  ),

  // ------------------------------------------------------------------ the Pyromancer

  /** A line drawn with the staff, and the fire stands up out of it cell after cell. */
  'flame-wall': (s) => {
    const k = s.kit
    const [dx, dy] = s.dv
    const made = [...(s.c.made ?? [])].sort((a, b) => depthOf(s, a) - depthOf(s, b))
    if (!made.length) return
    k.swing(s.c.who, s.c.dir)
    k.lunge(s.c.who, dx * 2, dy * 2)
    k.sfx('flame', 0.4)
    const a = s.cell(made[0]), b = s.cell(made[made.length - 1])
    k.beam({ x: a.x - dx * 6, y: a.y + 3 - dy * 6 }, { x: b.x + dx * 6, y: b.y + 3 + dy * 6 }, { look: 'fire', w: 2, ms: 300, delay: 40, depth: GROUND + 1 })
    made.forEach((m, i) => {
      const q = s.cell(m)
      const t = 60 + i * 55
      k.decal(q.x, q.y + 3, { look: 'fire', kind: 'scorch', r: 8, ms: 2000, delay: t })
      k.flame(q.x, q.y + 6, { look: 'fire', n: 3, spread: 5, h: 18, ms: 900, delay: t + 30 })
      k.flame(q.x, q.y + 4, { look: 'fire', n: 2, spread: 6, h: 12, ms: 1300, delay: t + 90 })
      s.after(t, () => {
        k.spark(q.x, q.y + 4, { look: 'fire', size: 11, n: 3 })
        k.ring(q.x, q.y + 3, { look: 'fire', r: 8, ms: 200 })
        if (i % 2 === 0) k.sfx('fire', 0.22, 1 + i * 0.06)
      })
      s.after(t + 60, () => k.spray(q.x, q.y, { look: 'fire', n: 5, angle: [-PI * 0.75, -PI * 0.25], speed: [30, 80], gravity: -60, life: [400, 800], spread: 5 }))
    })
  },
  /** A snap of the fingers: a thread of heat to each one burning, and the fire in it goes up all at once. */
  combustion: (s) => {
    const k = s.kit
    const tip = staff(s)
    k.spark(tip.x, tip.y, { look: 'fire', size: 11, n: 4 })
    k.tint(s.c.who, 0xffd24a, 40)
    k.sfx('fire', 0.3, 1.6)
    s.hits().forEach((h, i) => {
      const t = 120 + i * 80
      const p0 = s.hitP(h)
      k.beam(tip, p0, { look: 'fire', w: 1, ms: 160, delay: i * 30 })
      k.ring(p0.x, p0.y + 5, { look: 'fire', r: 13, ms: t - i * 30, inward: true, delay: i * 30 })
      s.land(h, t, { bare: true })
      s.after(t, () => {
        const p = s.hitP(h), f = { x: p.x, y: p.y + 9 }
        k.glow(p.x, p.y, { look: 'fire', r: 24, ms: 240, alpha: 0.95, grow: 1.6 })
        k.spark(p.x, p.y, { look: 'fire', size: 23, n: 0 })
        k.pillar(f.x, f.y, { look: 'fire', w: 5, h: 60, from: 'ground', ms: 220 })
        k.flame(f.x, f.y + 1, { look: 'fire', n: 4, spread: 7, h: 22, ms: 520 })
        k.ring(f.x, f.y, { look: 'fire', r: 18, ms: 280 })
        k.spray(p.x, p.y, { look: 'fire', n: 20, speed: [60, 190], angle: [-PI, 0], gravity: 260, life: [300, 700], size: [1, 3], floor: 10 })
        k.decal(f.x, f.y, { look: 'fire', kind: 'scorch', r: 11, ms: 1800 })
        k.shake(2.4)
        k.stop(40)
        k.sfx('explosion', 0.42, 1.1 + i * 0.05)
      })
    })
  },
  /** Fire breathed down the cells ahead for as long as the lungs hold: tongues of it thrown out in a widening cone, the ground lit under them. */
  'dragons-breath': (s) => {
    const k = s.kit
    const l = s.c.lines?.[0]
    if (!l) return
    const [dx, dy] = s.dv
    const mouth = (): P => ({ x: s.me.x + dx * 7, y: s.me.y + dy * 6 - 1 })
    const m0 = mouth()
    const len = l.len * T
    const ang = Math.atan2(dy, dx)
    k.recoil(s.c.who, -dx * 2, -dy * 2)
    k.sfx('flame', 0.5, 0.8)
    k.sfx('blaze', 0.35)
    k.glow(m0.x, m0.y, { look: 'fire', r: 12, ms: 480, alpha: 0.85, grow: 1.4 })
    for (let i = 0; i < 13; i++) {
      // each tongue lands a little wide of the last: the cone opens as it goes
      const far = rnd(0.55, 1.05) * len, off = rnd(-1, 1) * (4 + far * 0.2)
      const to = { x: m0.x + dx * far - dy * off, y: m0.y + dy * far + dx * off }
      k.shot({ x: m0.x + rnd(-1, 1), y: m0.y + rnd(-1, 1) }, to, {
        art: 'mage-fireball', look: 'fire', ms: rnd(170, 250), delay: i * 34, trail: 2, ease: 'Quad.easeOut',
        onArrive: () => (k.flame(to.x, to.y + 5, { look: 'fire', h: pick([10, 12, 16]), ms: 360 }), k.spark(to.x, to.y, { look: 'fire', size: 9, n: 0 })),
      })
      s.after(i * 34, () => {
        const m = mouth()
        k.spray(m.x, m.y, { look: 'fire', n: 8, angle: [ang - 0.26, ang + 0.26], speed: [len * 3, len * 5.5], life: [220, 380], size: [2, 4], drag: 1.2, ramp: [1, 2, 2, 3, 4, 5] })
      })
    }
    for (let i = 1; i <= l.len; i++) {
      const q = s.cell({ x: l.x + dx * i, y: l.y + dy * i })
      const t = 60 + i * 55
      k.glow(q.x, q.y, { look: 'fire', r: 15, ms: 420, alpha: 0.5, delay: t })
      k.flame(q.x + rnd(-3, 3), q.y + 5, { look: 'fire', n: 3, spread: 6, h: 16, ms: 620, delay: t })
      k.decal(q.x, q.y + 3, { look: 'fire', kind: 'scorch', r: 8, ms: 1600, delay: t })
    }
    for (const h of s.hits()) s.land(h, 60 + Math.hypot(s.hitP(h).x - m0.x, s.hitP(h).y - m0.y) / 0.3, { size: 1, look: 'fire', sound: 'fire' })
    onHits((st, p) => sear(st, p, 16))(s)
  },
  /** Fire climbs the caster: a ring of flame lit round its feet one tongue at a time, a column up through it, embers off it after. */
  immolate: (s) => {
    const k = s.kit
    const f = s.feet
    k.sfx('blaze', 0.45)
    k.tint(s.c.who, 0xffd24a, 60)
    k.hop(s.c.who, 3, 260)
    k.sigil(f.x, f.y, { pattern: 'fire', r: 15, look: 'fire', ms: 1100 })
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * PI * 2
      k.flame(f.x + Math.cos(a) * 11, f.y + Math.sin(a) * 6 + 1, { look: 'fire', h: i % 2 ? 14 : 20, ms: 820, delay: i * 30, depth: standing(f.y) + (Math.sin(a) > 0 ? 1 : -1) })
    }
    k.pillar(f.x, f.y, { look: 'fire', w: 5, h: 52, from: 'ground', ms: 300, delay: 240 })
    s.after(240, () => {
      const me = s.me
      k.ring(f.x, f.y, { look: 'fire', r: 22, ms: 300 })
      k.ring(f.x, f.y, { look: 'fire', r: 14, ms: 260, delay: 80 })
      k.spark(me.x, me.y - 4, { look: 'fire', size: 17, n: 6 })
      k.spray(me.x, me.y, { look: 'fire', n: 22, angle: [-PI * 0.85, -PI * 0.15], speed: [30, 110], gravity: -80, life: [400, 900], spread: 8 })
      k.glow(me.x, me.y, { look: 'fire', r: 22, ms: 400, alpha: 0.7 })
    })
    for (let i = 0; i < 10; i++)
      s.after(420 + i * 110, () => {
        const m = s.me
        k.spray(m.x, m.y + 4, { look: 'fire', n: 2, angle: [-PI * 0.6, -PI * 0.4], speed: [20, 50], gravity: -40, life: [400, 700], spread: 6 })
      })
  },
  /** A seed of fire lobbed to the place: the ground there takes light and keeps it, and the sky rains fire on it. */
  inferno: (s) => {
    const k = s.kit
    if (!s.c.at) return
    const p = s.cell(s.c.at)
    const r = ((s.c.radius ?? 2) + 0.5) * T
    const life = ((s.c.count ?? 4) - 1) * 1000 + 900
    const tip = staff(s)
    k.dim(0.24, 700, 0x1a0804)
    k.swing(s.c.who, s.c.dir)
    k.hop(s.c.who, 3, 260)
    k.sfx('charge', 0.3, 1.2)
    k.shot(tip, p, { art: 'mage-fireball', look: 'fire', ms: 220, arc: 30, trail: 2, glow: 12, onArrive: () => lit() })
    const lit = (): void => {
      k.spark(p.x, p.y, { look: 'fire', size: 17, n: 8 })
      for (let i = 0; i < 2; i++) k.ring(p.x, p.y, { look: 'fire', r: Math.round(r * (1 - i * 0.35)), ms: 380, delay: i * 70 })
      k.decal(p.x, p.y + 2, { look: 'fire', kind: 'scorch', r: Math.round(r * 0.9), ms: life })
      k.shake(1.6)
      k.sfx('fire', 0.4, 0.7)
    }
    k.sigil(p.x, p.y, { pattern: 'fire', r: Math.round(r), look: 'fire', ms: life, delay: 220 })
    for (let i = 0; i < Math.floor(life / 160); i++) s.after(240 + i * 160, () => k.flame(p.x + rnd(-r, r) * 0.9, p.y + rnd(-r, r) * 0.75, { look: 'fire', h: pick([8, 10, 12]), ms: 520 }))
  },
  'inferno:volley': all(
    fall({
      art: 'mage-fireball', look: 'fire', n: 9, slant: -14, height: 110, ms: 170, over: 620, trail: true, pow: { size: 2, look: 'fire', sound: 'explosion' }, sound: 'fire',
      onGround: (s, p) => {
        s.kit.flame(p.x, p.y + 4, { look: 'fire', n: 2, spread: 4, h: 14, ms: 600 })
        s.kit.ring(p.x, p.y + 3, { look: 'fire', r: 10, ms: 220 })
        s.kit.spray(p.x, p.y, { look: 'fire', n: 6, angle: [-PI, 0], speed: [40, 120], gravity: 260, life: [260, 520], floor: 4 })
        s.kit.decal(p.x, p.y + 3, { look: 'fire', kind: 'scorch', r: 6, ms: 900 })
      },
    }),
    (s) => s.kit.shake(1.6, 400),
  ),
  /** The fire gathered long at the staff till it is too great to hold, then let go: one great ball, and what it does. */
  pyroblast: (s) => {
    const k = s.kit
    if (!s.c.lines?.[0]) return
    const [dx, dy] = s.dv
    const hand = { x: s.me.x + dx * 8, y: s.me.y + dy * 7 - 2 }
    const h = s.hits()[0]
    const end = h !== undefined ? s.hitP(h) : lineEnd(s)
    const WIND = 340
    const ms = Math.max(160, Math.hypot(end.x - hand.x, end.y - hand.y) / 0.42)
    drawn(WIND, 18, 'fire')(s)
    k.glow(hand.x, hand.y, { look: 'fire', r: 5, ms: WIND, alpha: 0.95, grow: 4 })
    for (let i = 0; i < 3; i++) k.ring(s.feet.x, s.feet.y, { look: 'fire', r: 22 - i * 5, ms: 260, inward: true, delay: i * 100 })
    k.sfx('charge', 0.4, 1.1)
    k.recoil(s.c.who, -dx * 1.5, -dy * 1.5)
    s.after(WIND, () => {
      k.swing(s.c.who, s.c.dir)
      k.recoil(s.c.who, -dx * 5, -dy * 5)
      k.spark(hand.x, hand.y, { look: 'fire', size: 17, n: 8 })
      k.ring(s.feet.x, s.feet.y, { look: 'fire', r: 18, ms: 240 })
      k.shake(1.4)
      k.sfx('fireball', 0.5, 0.8)
    })
    k.shot(hand, end, { art: 'mage-pyro', look: 'fire', ms, delay: WIND, trail: 1, glow: 26, onArrive: () => burst() })
    const HIT = WIND + ms
    if (h !== undefined) s.land(h, HIT, { bare: true })
    const burst = (): void => {
      const p = h !== undefined ? s.hitP(h) : end
      k.flash(0xffd24a, 0.12, 200)
      k.stop(70)
      k.shake(4, 320)
      k.glow(p.x, p.y, { look: 'fire', r: 34, ms: 300, alpha: 0.95, grow: 1.7 })
      k.spark(p.x, p.y, { look: 'fire', size: 31, n: 0 })
      for (let i = 0; i < 3; i++) k.ring(p.x, p.y + 5, { look: 'fire', r: 34 - i * 10, ms: 340, delay: i * 60 })
      k.spray(p.x, p.y, { look: 'fire', n: 30, speed: [70, 240], gravity: 240, life: [320, 760], size: [1, 3], floor: 10 })
      // tongues of it thrown on past, the way it was going
      for (let i = 0; i < 5; i++) k.shot(p, { x: p.x + dx * rnd(16, 34) + dy * rnd(-14, 14), y: p.y + dy * rnd(16, 34) + dx * rnd(-14, 14) }, { art: 'mage-fireball', look: 'fire', ms: rnd(160, 260), arc: rnd(4, 12), trail: 3 })
      k.flame(p.x, p.y + 8, { look: 'fire', n: 7, spread: 14, h: 22, ms: 760 })
      k.decal(p.x, p.y + 8, { look: 'fire', kind: 'scorch', r: 16, ms: 2200 })
      k.sfx('explosion', 0.5, 0.8)
      k.sfx('boom', 0.4)
    }
  },
  /** Scorched Earth: the staff swept low, and a front of fire rolls down the ground row on row, leaving it burning black. */
  'scorched-earth': (s) => {
    const k = s.kit
    const [dx, dy] = s.dv
    const cells = s.c.cells ?? []
    const range = s.c.range ?? 5
    const STEP = 50, T0 = 120
    k.slash(s.me.x + dx * 9, s.me.y + dy * 9 + 4, { look: 'fire', r: 17, span: 170, dir: s.deg })
    k.lunge(s.c.who, dx * 3, dy * 3)
    k.swing(s.c.who, s.c.dir)
    k.ring(s.feet.x, s.feet.y, { look: 'fire', r: 14, ms: 240 })
    k.sfx('flame', 0.5, 0.7)
    k.sfx('blaze', 0.4)
    for (const c of cells) {
      const d = depthOf(s, c)
      const q = s.cell(c)
      const t = T0 + d * STEP
      k.decal(q.x, q.y + 3, { look: 'fire', kind: 'scorch', r: 10, ms: 2400, delay: t })
      k.flame(q.x + rnd(-3, 3), q.y + 6, { look: 'fire', n: 2, spread: 5, h: pick([16, 18, 22]), ms: 480, delay: t })
      k.flame(q.x + rnd(-5, 5), q.y + 5, { look: 'fire', h: pick([8, 10]), ms: 1300, delay: t + 200 })
      s.after(t, () => k.spray(q.x, q.y, { look: 'fire', n: 4, angle: [-PI * 0.8, -PI * 0.2], speed: [40, 110], gravity: -50, life: [300, 700] }))
    }
    for (let d = 1; d <= range; d++) {
      const row = cells.filter((c) => depthOf(s, c) === d).map((c) => s.cell(c))
      if (!row.length) continue
      const a = row.reduce((m, q) => (q.x + q.y < m.x + m.y ? q : m)), b = row.reduce((m, q) => (q.x + q.y > m.x + m.y ? q : m))
      k.beam({ x: a.x - Math.abs(dy) * 8, y: a.y + 3 - Math.abs(dx) * 8 }, { x: b.x + Math.abs(dy) * 8, y: b.y + 3 + Math.abs(dx) * 8 }, { look: 'fire', w: 3, ms: 160, delay: T0 + d * STEP, depth: GROUND + 1 })
      s.after(T0 + d * STEP, () => k.shake(1.3, 100))
    }
    for (const h of s.hits()) s.land(h, T0 + depthOf(s, s.c.hits![h]) * STEP + 30, { size: 2, look: 'fire', sound: 'fire' })
    onHits((st, p) => sear(st, p, 18))(s)
  },
  /**
   * Worldfire: the light goes red; over the mark a sun is kindled out of fire drawn up from the ground, and grows;
   * it comes down; and from where it lands the fire runs out over everything, cell by cell, to the edge.
   */
  worldfire: (s) => {
    const k = s.kit
    const p = s.cell(s.c.at ?? s.c)
    const r = (s.c.radius ?? 3) * T + T / 2
    const WIND = 620, FALL = 300, HIT = WIND + FALL
    // low enough over the mark to be seen kindled, whichever way the mark lies
    const sky = { x: p.x, y: p.y - 54 }
    k.dim(0.58, HIT + 900, 0x1a0604)
    k.hop(s.c.who, 5, 600)
    k.tint(s.c.who, 0xffd24a, 60)
    k.swing(s.c.who, s.c.dir)
    k.sfx('charge', 0.5, 0.6)
    k.sfx('blaze', 0.4, 0.7)
    k.sigil(p.x, p.y, { pattern: 'fire', r: Math.round(r * 0.95), look: 'fire', ms: HIT + 300 })
    for (let i = 0; i < 4; i++) k.ring(p.x, p.y, { look: 'fire', r: Math.round(r - i * 12), ms: 360, delay: i * 140, inward: true })
    k.glow(sky.x, sky.y, { look: 'fire', r: 10, ms: WIND, alpha: 0.9, grow: 5, depth: AIR - 1 })
    k.show('mage-sun-small', sky.x, sky.y, { look: 'fire', ms: WIND * 0.36, fade: 10 })
    k.show('mage-sun-mid', sky.x, sky.y, { look: 'fire', ms: WIND * 0.34, fade: 10, delay: WIND * 0.34 })
    k.show('mage-sun', sky.x, sky.y, { look: 'fire', ms: WIND * 0.34, fade: 10, delay: WIND * 0.66 })
    for (let i = 0; i < 3; i++) k.ring(sky.x, sky.y, { look: 'fire', r: 8 + i * 6, air: true, ms: 200, delay: WIND * (0.3 + i * 0.3) })
    for (let i = 0; i < 18; i++) k.shot({ x: p.x + rnd(-r, r), y: p.y + rnd(-r, r) * 0.7 }, sky, { art: 'needle', look: 'fire', ms: rnd(260, 420), delay: rnd(0, WIND - 320), scale: 0.6 })
    s.after(WIND, () => k.sfx('fireball', 0.55, 0.5))
    k.shot(sky, { x: p.x, y: p.y - 4 }, { art: 'mage-sun', look: 'fire', ms: FALL, delay: WIND, trail: 1, glow: 44, ease: 'Cubic.easeIn', onArrive: () => impact() })
    const impact = (): void => {
      k.flash(0xffe6a0, 0.17, 320)
      k.stop(120)
      k.shake(6.5, 600)
      k.sfx('blast', 0.6, 0.6)
      k.sfx('explosion', 0.5, 0.6)
      k.sfx('boom2', 0.5, 0.7)
      k.glow(p.x, p.y, { look: 'fire', r: r * 1.3, ms: 420, alpha: 1, grow: 1.6 })
      for (let i = 0; i < 4; i++) k.ring(p.x, p.y, { look: 'fire', r: Math.round(r * (1 - i * 0.2)), ms: 420 + i * 60, delay: i * 80 })
      k.spark(p.x, p.y - 4, { look: 'fire', size: 31, n: 0 })
      k.pillar(p.x, p.y + 4, { look: 'fire', w: 7, h: 150, from: 'ground', ms: 220 })
      k.decal(p.x, p.y + 2, { look: 'fire', kind: 'scorch', r: Math.round(r * 0.95), ms: 3200 })
      k.decal(p.x, p.y + 2, { look: 'earth', kind: 'crack', r: Math.round(r * 0.6), ms: 3200 })
      k.spray(p.x, p.y - 4, { look: 'fire', n: 60, speed: [r * 1.2, r * 5], angle: [-PI, 0], gravity: 260, life: [500, 1100], size: [1, 3], drag: 1, floor: 8 })
    }
    for (const cell of s.c.cells ?? []) {
      const q = s.cell(cell)
      const far = Math.hypot(q.x - p.x, q.y - p.y)
      const t = HIT + far / 0.28
      // tallest by where it fell, lower toward the edge
      k.flame(q.x + rnd(-4, 4), q.y + 6, { look: 'fire', n: far < r * 0.45 ? 2 : 1, spread: 5, h: far < r * 0.45 ? pick([20, 24]) : pick([12, 14, 18]), ms: rnd(700, 1300), delay: t })
      if (Math.random() < 0.3) s.after(t, () => k.spray(q.x, q.y, { look: 'fire', n: 3, angle: [-PI * 0.8, -PI * 0.2], speed: [30, 90], gravity: -60, life: [400, 900] }))
    }
    for (let i = 0; i < 12; i++)
      s.after(HIT + 300 + i * 90, () => {
        const x = p.x + rnd(-r, r), y = p.y + rnd(-r, r) * 0.7
        k.shot({ x: x + 10, y: y - 90 }, { x, y }, { art: 'needle', look: 'fire', ms: 300, scale: 0.6, trail: 6 })
      })
    for (const h of s.hits()) s.land(h, HIT + Math.hypot(s.hitP(h).x - p.x, s.hitP(h).y - p.y) / 0.28, { size: 2, look: 'fire', sound: false })
    onHits((st, q) => sear(st, q, 22))(s)
  },
  /** (Wildfire: a burning foe felled, its fire leaps to everything near.) */
  'wildfire:spread': (s) => {
    const k = s.kit
    const p = s.mid(s.c), f = { x: p.x, y: p.y + 8 }
    k.glow(p.x, p.y, { look: 'fire', r: 22, ms: 220, alpha: 0.9 })
    k.flame(f.x, f.y, { look: 'fire', n: 3, spread: 5, h: 16, ms: 500 })
    k.ring(f.x, f.y, { look: 'fire', r: 15, ms: 300 })
    k.spray(p.x, p.y, { look: 'fire', n: 14, speed: [50, 150], gravity: 200, life: [300, 600], floor: 9 })
    k.sfx('fire', 0.34, 1.2)
    s.hits().forEach((h, i) => {
      const t = 240 + i * 30
      k.shot(p, s.hitP(h), { art: 'mage-fireball', look: 'fire', ms: 240, delay: i * 30, arc: 14, trail: 3 })
      s.land(h, t, { size: 1, look: 'fire', sound: false })
      s.after(t, () => sear(s, s.hitP(h)))
    })
  },

  // ------------------------------------------------------------------ the Stormcaller

  /** The staff thrust up, a hair of light on the mark, and the bolt comes down out of the sky on it. */
  'lightning-bolt': (s) => {
    const k = s.kit
    if (!s.c.lines?.[0]) return
    const h = s.hits()[0]
    const tip = staff(s)
    const end = h !== undefined ? s.hitP(h) : lineEnd(s)
    const WIND = 130
    k.swing(s.c.who, s.c.dir)
    k.hop(s.c.who, 2, 160)
    k.bolt(tip, { x: tip.x, y: tip.y - 26 }, { look: 'storm', forks: 1, w: 1, ms: 120, jag: 3 })
    k.ring(end.x, end.y + 8, { look: 'storm', r: 12, ms: WIND, inward: true })
    k.beam({ x: end.x, y: end.y - 150 }, { x: end.x, y: end.y + 6 }, { look: 'storm', w: 1, ms: WIND })
    k.sfx('cast', 0.25, 1.6)
    if (h !== undefined) s.land(h, WIND, { bare: true })
    s.after(WIND, () => {
      const p = h !== undefined ? s.hitP(h) : end
      const g = { x: p.x, y: p.y + 8 }
      const top = { x: p.x + rnd(-14, 14), y: p.y - 160 }
      k.bolt(top, g, { look: 'storm', forks: 4, w: 3, ms: 240 })
      k.bolt(top, g, { look: 'storm', forks: 2, w: 1, ms: 200, delay: 90 })
      k.flash(0xe0f0ff, 0.08, 120)
      k.glow(g.x, g.y - 6, { look: 'storm', r: 22, ms: 220, alpha: 0.9 })
      k.spark(p.x, p.y, { look: 'storm', size: 21, n: 10 })
      k.ring(g.x, g.y, { look: 'storm', r: 16, ms: 260 })
      k.decal(g.x, g.y, { look: 'earth', kind: 'scorch', r: 8, ms: 1500 })
      if (h !== undefined) shock(s, p, 3)
      k.shake(2.6)
      k.stop(40)
      k.sfx('thunder', 0.5, 1.1)
    })
  },
  /** Sparks crawl in to the caster; then the clap: lightning thrown out along the ground every way at once. */
  thunderclap: (s) => {
    const k = s.kit
    const f = s.feet
    const r = (s.c.range ?? 2) * T + T / 2
    const T0 = 150
    k.hop(s.c.who, 5, T0)
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * PI * 2
      k.bolt({ x: f.x + Math.cos(a) * 22, y: f.y - 4 + Math.sin(a) * 14 }, { x: f.x, y: f.y - 6 }, { look: 'storm', forks: 0, w: 1, ms: 110, delay: i * 18, jag: 3 })
    }
    k.sfx('charge', 0.3, 1.8)
    s.after(T0, () => {
      const me = s.me
      k.flash(0xe0f0ff, 0.1, 140)
      k.shake(3.2, 260)
      k.stop(40)
      k.sfx('thunder', 0.55, 0.8)
      k.sfx('boom', 0.35, 1.2)
      for (let i = 0; i < 3; i++) k.ring(f.x, f.y - 2, { look: 'storm', r: Math.round(r * (1 - i * 0.28)), ms: 260 + i * 30, delay: i * 40 })
      k.ring(me.x, me.y, { look: 'storm', r: 20, air: true, ms: 220 })
      k.glow(f.x, f.y - 6, { look: 'storm', r: 36, ms: 220, alpha: 0.9 })
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * PI * 2 + rnd(-0.15, 0.15)
        k.bolt({ x: f.x + Math.cos(a) * 6, y: f.y - 3 + Math.sin(a) * 4 }, { x: f.x + Math.cos(a) * r, y: f.y - 3 + Math.sin(a) * r * 0.75 }, { look: 'storm', forks: 1, w: 2, ms: 200 })
      }
      k.decal(f.x, f.y, { look: 'earth', kind: 'crack', r: 14, ms: 1400 })
    })
    for (const h of s.hits()) s.land(h, T0 + 20, { size: 2, look: 'storm', sound: false })
    onHits((st, p) => shock(st, p))(s)
  },
  /** Lightning drawn out to a spear's length in the hand and thrown: the air torn along its whole way, crawling after. */
  'thunder-spear': (s) => {
    const k = s.kit
    const l = s.c.lines?.[0]
    if (!l) return
    const [dx, dy] = s.dv
    const hand = { x: s.me.x + dx * 7, y: s.me.y + dy * 7 }
    const end = { x: s.from.x + dx * l.len * T, y: s.from.y + dy * l.len * T }
    const WIND = 150, SPEED = 1.1
    const fly = Math.hypot(end.x - hand.x, end.y - hand.y) / SPEED
    k.bolt({ x: hand.x - dx * 10, y: hand.y - dy * 10 - 2 }, { x: hand.x + dx * 8, y: hand.y + dy * 8 - 2 }, { look: 'storm', forks: 2, w: 2, ms: WIND, jag: 2 })
    k.glow(hand.x, hand.y, { look: 'storm', r: 10, ms: WIND, alpha: 0.8, grow: 1.5 })
    k.recoil(s.c.who, -dx * 3, -dy * 3)
    k.sfx('charge', 0.3, 1.8)
    s.after(WIND, () => {
      k.swing(s.c.who, s.c.dir)
      k.lunge(s.c.who, dx * 4, dy * 4)
      k.spark(hand.x, hand.y, { look: 'storm', size: 15, n: 6 })
      k.sfx('thunder', 0.45, 1.4)
      k.sfx('launch', 0.3, 0.8)
    })
    k.shot(hand, end, { art: 'spear', look: 'storm', ms: fly, delay: WIND, trail: 2, glow: 14 })
    k.beam(hand, end, { look: 'storm', w: 4, ms: 260, delay: WIND + fly * 0.5 })
    s.after(WIND + fly, () => {
      k.bolt(hand, end, { look: 'storm', forks: 5, w: 1, ms: 220, jag: 5 })
      k.spark(end.x, end.y, { look: 'storm', size: 15, n: 6 })
    })
    for (const h of s.hits()) s.land(h, WIND + Math.min(fly, Math.hypot(s.hitP(h).x - hand.x, s.hitP(h).y - hand.y) / SPEED), { size: 2, look: 'storm', sound: 'stab' })
    onHits((st, p) => shock(st, p))(s)
  },
  /** The caster gone into a bolt: it is the lightning that crosses the way, and it stands at the far end with arcs still on it. */
  'lightning-step': (s) => {
    const k = s.kit
    const path = s.c.path ?? []
    if (path.length < 2) return
    const pa = feetOf(path[0]), pb = feetOf(path[path.length - 1])
    const a = { x: pa.x, y: pa.y - 9 }, b = { x: pb.x, y: pb.y - 9 }
    k.hide(s.c.who, 130)
    k.ghost(s.c.who, { look: 'storm', at: pa, ms: 240, alpha: 0.85 })
    k.spark(a.x, a.y, { look: 'storm', size: 15, n: 6 })
    k.bolt(a, b, { look: 'storm', forks: 4, w: 3, ms: 220 })
    k.bolt(a, b, { look: 'storm', forks: 2, w: 1, ms: 200, delay: 110, jag: 6 })
    k.beam(a, b, { look: 'storm', w: 3, ms: 200, delay: 20 })
    k.flash(0xe0f0ff, 0.06, 100)
    k.sfx('thunder', 0.5, 1.5)
    const len = Math.hypot(pb.x - pa.x, pb.y - pa.y)
    for (let d = T; d < len; d += T) {
      const q = { x: pa.x + ((pb.x - pa.x) * d) / len, y: pa.y + ((pb.y - pa.y) * d) / len }
      k.decal(q.x, q.y - 2, { look: 'earth', kind: 'scorch', r: 5, ms: 1100, delay: 40 })
      s.after(40 + d * 0.4, () => k.spray(q.x, q.y - 8, { look: 'storm', n: 3, speed: [20, 70], life: [160, 340] }))
    }
    s.after(130, () => {
      k.ring(pb.x, pb.y - 2, { look: 'storm', r: 14, ms: 240 })
      k.spark(b.x, b.y, { look: 'storm', size: 17, n: 8 })
      k.tint(s.c.who, 0xe0f0ff, 80)
      shock(s, b, 3)
    })
    for (const h of s.hits()) s.land(h, 40 + Math.hypot(s.hitP(h).x - pa.x, s.hitP(h).y - pa.y) / 2.5, { size: 2, look: 'storm', sound: 'hit3' })
    onHits((st, p) => shock(st, p, 1))(s)
  },
  /** A bolt taken on the caster's own head and kept: it wears the lightning, arcs crawling over it. */
  'thunder-shroud': (s) => {
    const k = s.kit
    const f = s.feet
    k.sigil(f.x, f.y, { pattern: 'storm', r: 14, look: 'storm', ms: 900 })
    k.bolt({ x: f.x + rnd(-10, 10), y: f.y - 150 }, { x: f.x, y: f.y - 16 }, { look: 'storm', forks: 3, w: 2, ms: 200 })
    k.flash(0xe0f0ff, 0.06, 100)
    k.tint(s.c.who, 0xe0f0ff, 110)
    k.hop(s.c.who, 3, 200)
    k.ring(f.x, f.y, { look: 'storm', r: 18, ms: 280 })
    k.sfx('thunder', 0.4, 1.3)
    for (let i = 0; i < 10; i++)
      s.after(120 + i * 75, () => {
        const m = s.me
        const a = rnd(0, PI * 2), b = a + rnd(1.2, 2.4)
        k.bolt({ x: m.x + Math.cos(a) * 9, y: m.y + Math.sin(a) * 11 }, { x: m.x + Math.cos(b) * 9, y: m.y + Math.sin(b) * 11 }, { look: 'storm', forks: 0, w: 1, ms: 110, jag: 3 })
      })
    aura({ look: 'storm', sigil: '', ring: false, motes: false, orbit: 'zap', orbitN: 4, sound: false })(s)
  },
  /**
   * The Bolt of Judgement: the light goes; a seal closes under the condemned and a hair of light marks it from
   * heaven; then the bolt, three times over, and what is left of it runs out along the broken ground.
   */
  'judgement-bolt': (s) => {
    const k = s.kit
    if (!s.c.lines?.[0]) return
    const h = s.hits()[0]
    const end = h !== undefined ? s.hitP(h) : lineEnd(s)
    const g0 = { x: end.x, y: end.y + 8 }
    const tip = staff(s)
    const WIND = 380
    k.dim(0.5, WIND + 420, 0x080a20)
    k.hop(s.c.who, 4, WIND)
    k.swing(s.c.who, s.c.dir)
    k.sfx('charge', 0.45, 0.9)
    k.sfx('toll', 0.35, 1.2)
    k.sigil(g0.x, g0.y, { pattern: 'storm', r: 20, look: 'storm', ms: WIND + 500 })
    for (let i = 0; i < 3; i++) k.ring(g0.x, g0.y, { look: 'storm', r: 30 - i * 7, ms: 280, inward: true, delay: i * 110 })
    k.beam({ x: end.x, y: end.y - 170 }, g0, { look: 'storm', w: 1, ms: WIND })
    for (let i = 0; i < 5; i++) k.bolt(tip, { x: tip.x + rnd(-8, 8), y: tip.y - rnd(10, 18) }, { look: 'storm', forks: 0, w: 1, ms: 90, delay: i * 70, jag: 3 })
    if (h !== undefined) s.land(h, WIND, { bare: true })
    s.after(WIND, () => {
      const p = h !== undefined ? s.hitP(h) : end
      const g = { x: p.x, y: p.y + 8 }
      const top = { x: p.x, y: p.y - 175 }
      k.flash(0xffffff, 0.18, 220)
      k.stop(100)
      k.shake(5.5, 420)
      k.sfx('thunder', 0.65, 0.7)
      k.sfx('blast', 0.5, 0.9)
      k.pillar(g.x, g.y, { look: 'storm', w: 5, h: 180, ms: 240 })
      k.bolt(top, g, { look: 'storm', forks: 5, w: 4, ms: 300 })
      k.bolt({ x: top.x - 12, y: top.y }, g, { look: 'storm', forks: 3, w: 2, ms: 260, delay: 60 })
      k.bolt({ x: top.x + 14, y: top.y }, g, { look: 'storm', forks: 3, w: 2, ms: 240, delay: 130 })
      k.glow(g.x, g.y - 6, { look: 'storm', r: 40, ms: 320, alpha: 1, grow: 1.6 })
      k.spark(p.x, p.y, { look: 'storm', size: 31, n: 20 })
      for (let i = 0; i < 3; i++) k.ring(g.x, g.y, { look: 'storm', r: 34 - i * 9, ms: 340, delay: i * 60 })
      k.decal(g.x, g.y, { look: 'earth', kind: 'crack', r: 18, ms: 2600 })
      k.decal(g.x, g.y, { look: 'earth', kind: 'scorch', r: 13, ms: 2600 })
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * PI * 2 + rnd(-0.2, 0.2)
        k.bolt(g, { x: g.x + Math.cos(a) * rnd(22, 36), y: g.y + Math.sin(a) * rnd(12, 20) }, { look: 'storm', forks: 1, w: 1, ms: 200, delay: 40 + i * 12 })
      }
      k.spray(p.x, p.y, { look: 'storm', n: 26, speed: [80, 260], life: [240, 600], drag: 2.4 })
    })
  },
  /** The Thunder Prison: a post of lightning set down on each corner and side of the place, and the cage is shut. */
  'thunder-prison': (s) => {
    const k = s.kit
    if (!s.c.at) return
    const p = s.cell(s.c.at)
    const r = ((s.c.radius ?? 2) + 0.5) * T
    const life = ((s.c.count ?? 5) - 1) * 1000 + 900
    const tip = staff(s)
    k.dim(0.24, 700, 0x080a20)
    k.swing(s.c.who, s.c.dir)
    k.hop(s.c.who, 3, 260)
    k.bolt(tip, { x: tip.x, y: tip.y - 130 }, { look: 'storm', forks: 1, w: 1, ms: 160 })
    k.sfx('thunder', 0.4, 1.2)
    k.sfx('charge', 0.3, 1.4)
    k.sigil(p.x, p.y, { pattern: 'storm', r: Math.round(r), look: 'storm', ms: life, delay: 120 })
    posts(p, r).forEach((q, i) => {
      const t = 120 + i * 45
      k.bolt({ x: q.x, y: q.y - 150 }, q, { look: 'storm', forks: 1, w: 2, ms: 220, delay: t })
      k.decal(q.x, q.y, { look: 'earth', kind: 'scorch', r: 5, ms: life, delay: t })
      s.after(t, () => (k.ring(q.x, q.y, { look: 'storm', r: 8, ms: 200 }), i % 2 === 0 && k.sfx('thunder', 0.22, 1.6)))
      // the post stands lit for as long as the prison does: a light on it, sparks crawling up it
      k.glow(q.x, q.y - 7, { look: 'storm', r: 6, ms: life - t, alpha: 0.55, delay: t })
      for (let j = 0; j < Math.floor((life - t) / 280); j++) s.after(t + 200 + j * 280 + rnd(0, 120), () => k.bolt({ x: q.x + rnd(-2, 2), y: q.y - rnd(14, 22) }, q, { look: 'storm', forks: 0, w: 1, ms: 150, jag: 3 }))
    })
  },
  'thunder-prison:volley': (s) => {
    const k = s.kit
    const p = s.cell(s.c.at ?? s.c)
    const ps = posts(p, ((s.c.radius ?? 2) + 0.5) * T)
    // the bars: each post struck again, lightning run from post to post round it
    ps.forEach((q, i) => {
      k.bolt({ x: q.x, y: q.y - 56 }, q, { look: 'storm', forks: 0, w: 2, ms: 260, jag: 3 })
      k.bolt({ x: q.x, y: q.y - 20 }, { x: ps[(i + 1) % ps.length].x, y: ps[(i + 1) % ps.length].y - 20 }, { look: 'storm', forks: 0, w: 1, ms: 240, delay: 40 + i * 20, jag: 4 })
    })
    k.shake(1.6)
    k.sfx('thunder', 0.35, 1.3)
    // and what is shut in is struck from them
    s.hits().forEach((h, i) => {
      const t = 120 + i * 70
      const from = pick(ps)
      s.land(h, t, { size: 2, look: 'storm', sound: 'hit3' })
      s.after(t, () => (k.bolt({ x: from.x, y: from.y - 40 }, s.hitP(h), { look: 'storm', forks: 2, w: 2, ms: 200 }), shock(s, s.hitP(h), 1)))
    })
    if (!s.c.hits?.length) k.bolt({ x: ps[0].x, y: ps[0].y - 40 }, { x: p.x + rnd(-10, 10), y: p.y + rnd(-8, 8) }, { look: 'storm', forks: 2, w: 2, ms: 200, delay: 120 })
  },
  /**
   * The Wrath of Heaven: the light goes; clouds close over everything near; heaven answers the raised staff with one
   * great bolt on the caster, who is not harmed by it; and from then the sky strikes all about for as long as it lasts.
   */
  'wrath-of-heaven': (s) => {
    const k = s.kit
    const f = s.feet
    const r = ((s.c.radius ?? 3) + 0.5) * T
    const life = ((s.c.count ?? 4) - 1) * 1000 + 1000
    const ANSWER = 300
    k.dim(0.55, 1500, 0x070820)
    k.hop(s.c.who, 6, 700)
    k.sfx('charge', 0.5, 0.7)
    k.sfx('wind', 0.4, 0.6)
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * PI * 2
      k.show('mage-cloud', f.x + Math.cos(a) * (r * (i % 2 ? 0.75 : 0.4) + 60), f.y - 88 + Math.sin(a) * 12, { look: 'steel', ms: life, fade: 600, dx: -Math.cos(a) * 60, ease: 'Cubic.easeOut', depth: AIR - 2, alpha: 0.88, delay: i * 30 })
    }
    for (let i = 0; i < 3; i++) k.ring(f.x, f.y, { look: 'storm', r: Math.round(r * (1 - i * 0.22)), ms: 300, delay: i * 80, inward: true })
    s.after(ANSWER, () => {
      const head = { x: f.x, y: f.y - 18 }
      k.bolt({ x: f.x + 8, y: f.y - 190 }, head, { look: 'storm', forks: 5, w: 4, ms: 300 })
      k.bolt({ x: f.x - 10, y: f.y - 190 }, head, { look: 'storm', forks: 2, w: 2, ms: 260, delay: 80 })
      k.flash(0xffffff, 0.16, 260)
      k.stop(80)
      k.shake(4.5, 400)
      k.tint(s.c.who, 0xffffff, 120)
      k.sfx('thunder', 0.65, 0.6)
      k.sfx('blast', 0.4, 1)
      for (let i = 0; i < 3; i++) k.ring(f.x, f.y, { look: 'storm', r: Math.round(r * (0.45 + i * 0.27)), ms: 480, delay: i * 80 })
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * PI * 2 + rnd(-0.15, 0.15)
        k.bolt({ x: f.x + Math.cos(a) * 6, y: f.y - 2 + Math.sin(a) * 4 }, { x: f.x + Math.cos(a) * r * 0.55, y: f.y - 2 + Math.sin(a) * r * 0.42 }, { look: 'storm', forks: 1, w: 1, ms: 220, delay: 30 + i * 10 })
      }
    })
    k.sigil(f.x, f.y, { pattern: 'storm', r: Math.round(r * 0.92), look: 'storm', ms: life, delay: ANSWER })
    for (let i = 0; i < Math.floor(life / 260); i++) s.after(ANSWER + 80 + i * 260, () => k.glow(f.x + rnd(-r, r) * 0.7, f.y - 86 + rnd(-10, 10), { look: 'storm', r: 26, ms: 160, alpha: 0.5, depth: AIR - 1 }))
  },
  'wrath-of-heaven:volley': (s) => {
    const k = s.kit
    const p = s.cell(s.c.at ?? s.c)
    s.after(220, () => (k.flash(0xe0f0ff, 0.07, 140), k.shake(2.6, 320), k.sfx('thunder', 0.5, rnd(0.7, 0.9))))
    strikes(s, {
      n: 9, base: 220, over: 600, height: 175, sky: p.y + 8 - 80, w: 3, forks: 4, wander: 16, pow: { size: 2, look: 'storm', sound: 'thunder' },
      onGround: (g) => {
        k.ring(g.x, g.y, { look: 'storm', r: 13, ms: 240 })
        k.decal(g.x, g.y, { look: 'earth', kind: 'scorch', r: 6, ms: 1200 })
        k.spark(g.x, g.y - 3, { look: 'storm', size: 15, n: 5 })
        for (let j = 0; j < 2; j++) {
          const a = rnd(0, PI * 2)
          k.bolt(g, { x: g.x + Math.cos(a) * 15, y: g.y + Math.sin(a) * 8 }, { look: 'storm', forks: 0, w: 1, ms: 150, delay: 40 + j * 40, jag: 3 })
        }
      },
    })
    onHits((st, p) => shock(st, p, 1))(s)
  },
}
