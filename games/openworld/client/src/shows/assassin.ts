// The assassin's shows (docs/skill-shows.md §5, §6): the dark. A cast begins with the body gone dark and its shade a
// step behind it; the assassin is gone and comes again; a cut is straight hairs seen a beat after it is made, then what
// falls from it and a stain. Nothing here is a crescent, a circle of letters or a light let down: smoke is dark, steel
// has a dark edge and draws the dark after it, and the ground answers by going dark, never with a ring of light.
// Each path's own inside that: the Shadowdancer's shades (the body in several places, each a dark likeness), the
// Necromancer's dead drawn as things (hands, bones, skulls, soul-fire, the ring of the dead, the gates), the Demon
// Hunter's hex (chains seen link by link, letters, a five-pointed circle drawn dark, a prison of lines).

import { AIR, GROUND, defineArt, gather, standing, type Pow, type Show, type Stage } from '@openworld/runtime/src/render/fx/shows.ts'
import type { P } from '@openworld/runtime/src/render/fx/kit.ts'
import { shadeMend } from './hands.ts'
import { T, rnd } from './parts.ts'

const PI = Math.PI
const UMBRA = 'umbra'
const VEC: Record<string, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }
const deg = (a: number) => (a * 180) / PI
const rad = (d: number) => (d * PI) / 180
const dist = (a: P, b: P) => Math.hypot(a.x - b.x, a.y - b.y)
const feetOf = (m: { x: number; y: number }): P => ({ x: m.x * T + T / 2, y: (m.y + 1) * T - 2 })

// steel with a dark edge, so a thrown blade shows on any ground; the dark it draws after it; an iron star; a chain's
// links, one seen flat and the next edge on
defineArt('shiv', ['....5.5555555..', '....5522222225.', '444452111111125', '....5522222225.', '....5.5555555..'])
defineArt('wake', ['......4455', '3344455555', '......4455'])
defineArt('caltrop', ['..5..', '.525.', '52125', '.525.', '..5..'])
defineArt('link', ['.55555.', '5322235', '52...25', '5322235', '.55555.'])
defineArt('linkbar', ['55555', '52225', '55555'])
// a barbed head for a chain; a wailing face; a dead hand shut on what it holds; a wisp of what is torn out of the struck;
// the moon a Shadowdancer works under
defineArt('shade-hook', ['....55.......', '....5255.....', '.....522555..', '5555552222225', '5333322111125', '5555552222225', '.....522555..', '....5255.....', '....55.......'])
defineArt('shade-wail', ['..33333..', '.3222223.', '322222223', '325525523', '325525523', '322222223', '322555223', '322555223', '322555223', '.3222223.', '.32.2.23.'])
defineArt('shade-hand', ['......5.5....', '....551515...', '...51515155..', '...525252525.', '...535353535.', '.5.525252525.', '515525252525.', '525522222225.', '522222222335.', '.52222223345.', '..5222223345.', '...52223345..', '....5223345..', '....5223345..', '....5223345..', '....5233445..', '....5233445..'])
defineArt('shade-fist', ['....5555555..', '...512121215.', '..5253535325.', '..5253535325.', '.55555555335.', '.51222222535.', '.55555555345.', '..5222233445.', '...52223345..', '....5223345..', '....5223345..', '....5233445..', '....5233445..'])
// a hex as it is written on one: the hunter's five points in their ring, on the dark
defineArt('shade-seal', ['.....5555555.....', '....552222255....', '..5522555552255..', '..5222555552225..', '.525522555225525.', '55255251515255255', '52555251115255525', '52555511511555525', '52552115551125525', '52522515551522525', '52222211111222225', '55255551515555255', '.525555252555525.', '..5255552555525..', '..5522552552255..', '....552222255....', '.....5555555.....'])
defineArt('shade-wisp', ['.33..', '3223.', '32123', '.323.', '..3..'])
defineArt('shade-moon', ['...1111..', '.11122...', '1112.....', '112......', '112......', '112......', '1112.....', '.11122...', '...1111..'])

// ====================================================================== the dark's own parts

/** Dark smoke stood about a point a while (an assassin's smoke is the dark itself, never a pale cloud). */
const smoke = (s: Stage, p: P, n = 6, spread = 14, ms = 700, r = 7, look = UMBRA, delay = 0): void =>
  s.kit.puff(p.x, p.y - 4, { look, n, spread, r, tones: [3, 4, 5], rise: 9, ms, delay })

/** The ground gone dark under a spot a while (where another hand would throw a ring): a small one a pool of shadow, a wide one the ground itself darkened, thinning at its rim. */
const gloom = (s: Stage, p: P, r: number, ms: number, look = UMBRA, delay = 0, alpha = 1): void =>
  s.kit.decal(p.x, p.y, { kind: r > 18 ? 'scorch' : 'pool', look, r: Math.round(r), ms, delay, alpha })

/** The dark rolled out low along the ground from a point as far as `r`: smoke, ring after ring. */
const rollOut = (s: Stage, p: P, r: number, o: { look?: string; speed?: number; t?: number; rings?: number; size?: number } = {}): void => {
  const rings = o.rings ?? 3
  for (let j = 1; j <= rings; j++) {
    const d = (r * j) / rings
    const n = Math.max(5, Math.round(d / 6))
    const t = (o.t ?? 0) + d / (o.speed ?? 0.3)
    for (let i = 0; i < n; i++) {
      const a = (i / n) * PI * 2 + j * 0.5 + rnd(-0.15, 0.15)
      s.kit.puff(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d * 0.55, { look: o.look ?? UMBRA, r: o.size ?? 5, tones: [3, 4, 5], rise: 4, ms: 420, delay: t })
    }
  }
}

/** A word gone out from a point, ring after ring as far as `r`: letters written small on the ground, or (`tall`) stood up large off it. */
const written = (s: Stage, p: P, r: number, o: { look?: string; speed?: number; t?: number; rings?: number; tall?: boolean } = {}): void => {
  const rings = o.rings ?? 3
  for (let j = 1; j <= rings; j++) {
    const d = (r * j) / rings
    const n = Math.max(5, Math.round(d / (o.tall ? 8 : 5)))
    for (let i = 0; i < n; i++) {
      const a = (i / n) * PI * 2 + j * 0.4
      const x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d * 0.55
      s.kit.show('rune', x, y - (o.tall ? 5 : 0), { look: o.look ?? 'hex', ms: 420, fade: 200, delay: (o.t ?? 0) + d / (o.speed ?? 0.3), scale: o.tall ? 2 : 1, dy: o.tall ? -5 : 0, depth: o.tall ? standing(y + 4) : GROUND + 0.3 })
    }
  }
}

/** Where the caster's body stands (what a likeness of it is placed by). */
const home = (s: Stage): P => ({ x: s.c.x * T + T / 2, y: (s.c.y + 1) * T })

/** A shade: the caster's dark likeness stood at a place a while, thinning (it may drift as it goes). */
const shade = (s: Stage, at: P, o: { ms?: number; delay?: number; alpha?: number; tone?: 'dark' | 'deep' | 'main'; dx?: number; dy?: number } = {}): void =>
  s.kit.ghost(s.c.who, { color: s.kit.look(UMBRA)[o.tone ?? 'dark'], at, ms: o.ms ?? 420, delay: o.delay, alpha: o.alpha ?? 0.85, dx: o.dx, dy: o.dy })

/** Gone: where one stood, its dark likeness sinking into its own shadow, smoke over it. */
const vanish = (s: Stage, at: P): void => {
  const k = s.kit
  k.ghost(s.c.who, { color: k.look(UMBRA).dark, at, ms: 240, alpha: 0.85, dy: 7 })
  gloom(s, at, 8, 380)
  smoke(s, { x: at.x, y: at.y - 6 }, 3, 5, 420, 6)
  k.spray(at.x, at.y - 8, { look: UMBRA, n: 6, speed: [10, 40], angle: [PI * 0.2, PI * 0.8], life: [200, 380], ramp: [2, 3, 4, 5] })
}

/**
 * The caster's way through a strike out of the dark (the record's path): gone where it stood, a beat of nothing, a
 * shade of it at each place it struck on the way, there at the last — out of smoke, or drawn up out of the ground.
 * It tells how many legs, when the last ends, and the feet of each place.
 */
const blinks = (s: Stage, ms: number, o: { shades?: boolean; sound?: string | false; rise?: boolean } = {}): { legs: number; end: number; feet: P[] } => {
  const k = s.kit
  const path = s.c.path ?? [s.c]
  const feet = path.map((c) => ({ x: c.x * T + T / 2, y: (c.y + 1) * T }))
  const legs = Math.max(0, path.length - 1)
  if (!legs) return { legs, end: 0, feet }
  if (o.sound !== false) k.sfx(o.sound ?? 'whoosh', 0.3, 0.8)
  vanish(s, feet[0])
  const dark = k.look(UMBRA).dark
  for (let i = 1; i < legs; i++)
    s.after(i * ms, () => {
      k.ghost(s.c.who, { color: dark, at: feet[i], ms: o.shades ? 420 + (legs - i) * ms : 260, alpha: 0.85 })
      smoke(s, { x: feet[i].x, y: feet[i].y - 6 }, 2, 4, 300, 5)
    })
  const end = legs * ms
  if (o.rise) k.rise(s.c.who, { look: UMBRA, ms: 150, delay: end, tint: false })
  else {
    k.hide(s.c.who, end)
    s.after(end, () => (smoke(s, { x: s.feet.x, y: s.feet.y - 6 }, 3, 5, 360, 6), k.tint(s.c.who, dark, 70)))
  }
  return { legs, end, feet }
}

/** Which leg of the way a blow belongs to. */
const legOf = (s: Stage, h: number, legs: number): number => (legs > 1 ? Math.min(legs - 1, s.c.hits![h].n ?? 0) : 0)

/** Steel thrown: the blade flown, the dark it draws after it. */
const thrown = (s: Stage, from: P, to: P, o: { ms: number; delay?: number; spin?: number; arc?: number; art?: string; look?: string; onArrive?: () => void }): void => {
  const k = s.kit
  k.shot(from, to, { art: 'wake', look: UMBRA, ms: o.ms, delay: (o.delay ?? 0) + 14, arc: o.arc })
  k.shot(from, to, { art: o.art ?? 'shiv', look: o.look ?? 'steel', ms: o.ms, delay: o.delay, spin: o.spin, arc: o.arc, onArrive: o.onArrive })
}

/** Blades thrown along the cast's lines: each flies its line, its blows landing as it reaches them, the blade left standing in each. */
const volley = (s: Stage, o: { speed?: number; spin?: number; pow?: Pow } = {}): void => {
  const k = s.kit
  const [dx, dy] = s.dv
  const lines = s.c.lines ?? []
  const speed = o.speed ?? 0.42
  lines.forEach((l, i) => {
    const [lx, ly] = VEC[l.dir] ?? s.dv
    const row = s.mid(l)
    const hand = s.me
    const start = lines.length === 1 ? { x: hand.x + dx * 7, y: hand.y + dy * 7 } : { x: row.x + lx * 7, y: row.y + ly * 7 }
    const end = { x: row.x + lx * l.len * T, y: row.y + ly * l.len * T }
    const ms = dist(start, end) / speed
    thrown(s, start, end, { ms, spin: o.spin })
    for (const h of lines.length === 1 ? s.hits() : s.hits(l.n ?? i)) {
      const t = Math.min(ms, dist(start, s.hitP(h)) / speed)
      s.land(h, t, o.pow ?? { size: 1, look: 'steel', sound: 'stab' })
      s.after(t, () => {
        const p = s.hitP(h)
        k.show('shiv', p.x - lx * 3, p.y - 1 - ly * 3, { look: 'steel', angle: deg(Math.atan2(ly, lx)), ms: 440, fade: 200 })
      })
    }
  })
}

/** A path's sign risen off a spot — a skull, a letter — large enough to be read. */
const sign = (s: Stage, p: P, art: string, look: string, o: { scale?: number; ms?: number; delay?: number } = {}): void =>
  void s.kit.show(art, p.x, p.y - 12, { look, ms: o.ms ?? 560, dy: -9, fade: 220, scale: o.scale ?? 2, delay: o.delay })

/** The dead's claws: three hairs side by side across one struck. */
const rake = (s: Stage, p: P, look: string, len = 14): void => {
  const a = rnd(0, PI)
  const nx = -Math.sin(a), ny = Math.cos(a)
  for (let i = -1; i <= 1; i++) s.kit.cut(p.x + nx * i * 3.5, p.y + ny * i * 3.5, { dir: deg(a), len: len - Math.abs(i) * 3, look, hold: 70, delay: (i + 1) * 22 })
}

/** A chain seen link by link from one point to another: each link set down after the last, the whole held, then let go. It tells when the last link is down. */
const chain = (s: Stage, from: P, to: P, o: { look?: string; t?: number; per?: number; hold?: number; depth?: number } = {}): number => {
  const n = Math.max(2, Math.round(dist(from, to) / 5))
  const angle = deg(Math.atan2(to.y - from.y, to.x - from.x))
  const per = o.per ?? 9
  const t0 = o.t ?? 0
  for (let i = 0; i < n; i++) {
    const q = (i + 0.5) / n
    s.kit.show(i % 2 ? 'linkbar' : 'link', from.x + (to.x - from.x) * q, from.y + (to.y - from.y) * q, { look: o.look ?? 'hex', angle, delay: t0 + i * per, ms: (n - i) * per + (o.hold ?? 500), fade: 160, depth: o.depth })
  }
  return t0 + n * per
}

/** A chain wound about one struck, link by link — behind it and before it — and locked at its feet. */
const bind = (s: Stage, p: P, t = 0, look = 'hex'): void => {
  const k = s.kit
  const N = 9
  for (let i = 0; i < N; i++) {
    const a = PI / 2 + (i / N) * PI * 2
    k.show(i % 2 ? 'linkbar' : 'link', p.x + Math.cos(a) * 9, p.y + 3 + Math.sin(a) * 4, { look, angle: deg(a) + 90, delay: t + i * 16, ms: (N - i) * 16 + 640, fade: 180, depth: Math.sin(a) > 0 ? AIR : standing(p.y) - 2 })
  }
  k.show('shackle', p.x, p.y + 8, { look, delay: t + N * 16, ms: 560, fade: 200 })
}

/** Things turning about the caster a moment (knives of shadow, letters). */
const orbit = (s: Stage, art: string, look: string, n: number, ms = 720, d0 = 12): void => {
  const k = s.kit
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * PI * 2
    const at = { k: 0 }
    const img = k.scene.add.image(s.me.x, s.me.y, k.art(art, look)).setDepth(AIR)
    k.scene.tweens.add({
      targets: at,
      k: 1,
      duration: ms,
      onUpdate: () => {
        const a = a0 + at.k * PI * 2.4, d = d0 + at.k * 4
        const m = s.me
        img.setPosition(Math.round(m.x + Math.cos(a) * d), Math.round(m.y + Math.sin(a) * d * 0.55)).setAngle(deg(a) + 90).setDepth(Math.sin(a) > 0 ? AIR : standing(m.y) - 2).setAlpha(at.k > 0.8 ? (1 - at.k) * 5 : 1)
      },
      onComplete: () => img.destroy(),
    })
  }
}

/** A rain's volley: things come down on the cast's cells, each on its spot at its own moment, a blow landing with the one over it. */
const rain = (s: Stage, o: { art: string; look: string; n: number; over: number; height: number; slant: number; ms: number; scale?: number; pow: Pow; ground: (p: P) => void }): void => {
  const cells = s.c.cells ?? (s.c.at ? [s.c.at] : [s.c])
  const struck = new Map((s.c.hits ?? []).map((h, i) => [`${h.x},${h.y}`, i]))
  const spots: { p: P; t: number; hit?: number }[] = []
  for (const [key, i] of struck) {
    const [x, y] = key.split(',').map(Number)
    spots.push({ p: s.mid({ x, y }), t: rnd(0, o.over * 0.6), hit: i })
  }
  const free = cells.filter((c) => !struck.has(`${c.x},${c.y}`))
  for (let i = spots.length; i < o.n && free.length; i++) {
    const c = free.splice(Math.floor(Math.random() * free.length), 1)[0]
    const p = s.cell(c)
    spots.push({ p: { x: p.x + rnd(-4, 4), y: p.y + rnd(-3, 3) }, t: rnd(0, o.over) })
  }
  for (const sp of spots) {
    s.kit.shot({ x: sp.p.x - o.slant, y: sp.p.y - o.height }, sp.p, { art: o.art, look: o.look, ms: o.ms, delay: sp.t, trail: true, scale: o.scale })
    s.after(sp.t + o.ms, () => o.ground(sp.p))
    if (sp.hit !== undefined) s.land(sp.hit, sp.t + o.ms, o.pow)
  }
  s.landRest(o.over * 0.5 + o.ms, 30, o.pow)
}

// ====================================================================== the Necromancer's dead and gates

/** The dead come up: its grave first (the ground gone dark, the ring of the dead, a hand out), then the thing itself drawn up, bones thrown about, soul-fire either side. */
const rises = (s: Stage, m: { id?: string; x: number; y: number }, t: number, look: string, ms = 420): void => {
  const k = s.kit
  const p = feetOf(m)
  gloom(s, p, 11, ms + 900, look, Math.max(0, t - 220))
  k.sigil(p.x, p.y, { pattern: 'grave', r: 12, look, ms: ms + 700, delay: Math.max(0, t - 140) })
  k.show('hand', p.x, p.y + 3, { look, ms: 320, dy: -10, delay: Math.max(0, t - 220), fade: 80, originY: 1, depth: standing(p.y), scale: 1.5 })
  if (m.id) k.rise(m.id, { look, ms, delay: t })
  s.after(t, () => {
    k.decal(p.x, p.y, { look: 'earth', kind: 'crack', r: 9, ms: 1400 })
    k.spray(p.x, p.y, { look: 'earth', n: 12, angle: [-PI * 0.9, -PI * 0.1], speed: [30, 100], gravity: 220, life: [300, 600], size: [1, 3], floor: 2 })
    for (let i = 0; i < 3; i++) k.shot({ x: p.x, y: p.y - 4 }, { x: p.x + rnd(-14, 14), y: p.y + rnd(-2, 5) }, { art: 'bone', look: 'steel', ms: rnd(280, 420), arc: rnd(10, 20), spin: 30, scale: 0.6 })
    k.puff(p.x, p.y - 2, { look, tones: [3, 4, 5], n: 3, spread: 7, r: 6, rise: 9 })
    for (const side of [-1, 1]) k.flame(p.x + side * 8, p.y + 1, { look, h: 10, ms: ms + 240, depth: standing(p.y) - 1 })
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
  // it opens: what was shut in comes out low over the ground before it
  s.after(at.open - 200, () => k.sfx('door', 0.4, 0.55))
  s.after(at.open - 60, () => {
    k.flash(k.look(o.beyond).light, 0.1, 220)
    rollOut(s, { x: g.x, y: g.y + 4 }, half * 1.5, { look: o.beyond, speed: 0.4, rings: 2, size: 5 })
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
  // each stride: the ground broken under it
  s.after(t + ms * 0.5, () => {
    const q = { x: (g.x + p.x) / 2, y: (g.y + p.y) / 2 + 2 }
    k.decal(q.x, q.y, { look: 'earth', kind: 'crack', r: 8, ms: 1200 })
    k.puff(q.x, q.y - 1, { look: 'hell', tones: [3, 4, 5], n: 3, spread: 7, r: 5, rise: 5 })
    k.shake(1.6, 140)
    k.sfx('thud', 0.36, 0.7)
  })
  s.after(t + ms, () => {
    k.decal(p.x, p.y + 1, { look: 'hell', kind: 'scorch', r: 13, ms: 2200 })
    k.decal(p.x, p.y + 1, { look: 'earth', kind: 'crack', r: 15, ms: 2200 })
    rollOut(s, { x: p.x, y: p.y }, 24, { look: 'hell', speed: 0.5, rings: 2, size: 5 })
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

// ====================================================================== more of each (2026-12-25)

/** A blade through one's shadow, and the shadow holds it: the dark pooled at its feet, the blade standing in it, threads of it up the legs. */
const pin = (s: Stage, id: string, p: P, ms = 900): void => {
  const k = s.kit
  const f = { x: p.x, y: p.y + 8 }
  gloom(s, f, 9, ms)
  k.show('shiv', f.x + 5, f.y - 4, { look: 'steel', angle: 76, ms, fade: 200, depth: standing(f.y) + 1 })
  for (const side of [-1, 1]) k.cut(f.x + side * 3, f.y - 4, { dir: 90 + side * 16, len: 9, look: UMBRA, hold: ms - 320, delay: 60, depth: standing(f.y) + 1 })
  k.spray(f.x, f.y, { look: UMBRA, n: 5, angle: [-PI * 0.8, -PI * 0.2], speed: [8, 26], gravity: -10, life: [400, 800], spread: 6, ramp: [3, 4, 5, 5] })
  k.tint(id, k.look(UMBRA).deep, 80)
}

/** A picture come up out of the ground at a spot — only what is above the ground is seen — held there, and drawn down again. */
const emerge = (s: Stage, art: string, look: string, p: P, o: { t?: number; up?: number; hold?: number; down?: number; depth?: number; flipX?: boolean } = {}): void => {
  const k = s.kit
  s.after(o.t ?? 0, () => {
    const x = Math.round(p.x), y = Math.round(p.y)
    const img = k.scene.add.image(x, y, k.art(art, look)).setOrigin(0.5, 0).setDepth(o.depth ?? standing(p.y)).setFlipX(!!o.flipX)
    const H = img.height
    const at = { k: o.up ? 0 : 1 }
    const draw = () => {
      const h = Math.max(0, Math.min(H, Math.round(H * at.k)))
      img.setY(y - h).setCrop(0, 0, img.width, h)
    }
    draw()
    k.scene.tweens.chain({
      targets: at,
      tweens: [
        { k: 1, duration: Math.max(1, o.up ?? 0), ease: 'Cubic.easeOut', onUpdate: draw },
        { k: 0, delay: o.hold ?? 300, duration: Math.max(1, o.down ?? 0), ease: 'Quad.easeIn', onUpdate: draw },
      ],
      onComplete: () => img.destroy(),
    })
  })
}

/** A hand of the dead out of the ground at a spot: the earth breaks, it comes up open and gropes, shuts on nothing, and is drawn down again. */
const reach = (s: Stage, p: P, t: number, look: string, flipX = false): void => {
  const k = s.kit
  s.after(t, () => {
    k.decal(p.x, p.y, { look: 'earth', kind: 'crack', r: 6, ms: 1000 })
    k.spray(p.x, p.y, { look: 'earth', n: 5, angle: [-PI * 0.9, -PI * 0.1], speed: [30, 90], gravity: 240, life: [240, 460], size: [1, 2], floor: 2 })
  })
  emerge(s, 'shade-hand', look, p, { t, up: 130, hold: 250, flipX })
  emerge(s, 'shade-fist', look, p, { t: t + 380, hold: 170, down: 210, flipX })
}

/** The dead take hold of one: a hand either side of it out of the ground, shut on it; it is dragged down a little, and held. */
const grip = (s: Stage, h: number, t: number, look = 'necro', ms = 1000): void => {
  const k = s.kit
  const c = s.c.hits![h]
  const f = { x: c.x * T + T / 2, y: (c.y + 1) * T - 1 }
  for (const side of [-1, 1]) {
    const q = { x: f.x + side * 8, y: f.y + (side > 0 ? 1 : -1) }
    // (the one behind it stands behind it; the one before it, before)
    const depth = standing(f.y) + (side > 0 ? 1.5 : -1.5)
    emerge(s, 'shade-hand', look, q, { t: Math.max(0, t - 120), up: 110, hold: 10, flipX: side > 0, depth })
    emerge(s, 'shade-fist', look, { x: q.x - side * 3, y: q.y }, { t, hold: ms, down: 260, flipX: side > 0, depth })
  }
  s.after(t, () => {
    const p = s.hitP(h)
    k.decal(f.x, f.y, { look: 'earth', kind: 'crack', r: 10, ms: 1300 })
    k.spray(f.x, f.y, { look: 'earth', n: 8, angle: [-PI * 0.9, -PI * 0.1], speed: [30, 100], gravity: 240, life: [260, 520], size: [1, 3], floor: 2 })
    k.spray(p.x, p.y, { look, n: 6, angle: [-PI * 0.8, -PI * 0.2], speed: [16, 44], gravity: -30, life: [300, 600] })
    k.tint(c.id, k.look(look).deep, 110)
    k.recoil(c.id, 0, 3)
  })
}

/** A cord hung between two points, sagging — its own colour with a dark edge: paid out from the first, held, then let go the same way. */
const cord = (s: Stage, a: P, b: P, t: number, hold: number, look = 'styx', sagBy = 0.12): void => {
  const k = s.kit
  const l = k.look(look)
  const far = dist(a, b)
  const n = Math.max(3, Math.round(far / 7))
  const sag = Math.min(7, far * sagBy)
  const pt = (q: number): P => ({ x: a.x + (b.x - a.x) * q, y: a.y + (b.y - a.y) * q + Math.sin(q * PI) * sag })
  for (let i = 0; i < n; i++) {
    const p = pt(i / n), q = pt((i + 1) / n)
    const len = dist(p, q) + 1, ang = deg(Math.atan2(q.y - p.y, q.x - p.x))
    const parts = ([[l.dark, 3, 0.8], [l.main, 1, 1]] as const).map(([c, w, al]) => k.scene.add.rectangle(Math.round(p.x), Math.round(p.y), len, w, c, al).setOrigin(0, 0.5).setAngle(ang).setDepth(AIR - 1).setScale(0, 1))
    k.scene.tweens.add({ targets: parts, scaleX: 1, delay: t + i * 7, duration: 30 })
    k.scene.tweens.add({ targets: parts, alpha: 0, delay: t + hold + i * 7, duration: 140, onComplete: () => parts.forEach((part) => part.destroy()) })
  }
  // what burns along it
  for (let j = 0; j < Math.round(hold / 110); j++) {
    const q = pt(rnd(0.1, 0.9))
    k.spray(q.x, q.y, { look, n: 1, angle: [-PI * 0.7, -PI * 0.3], speed: [10, 26], gravity: -20, life: [260, 460], delay: t + 40 + j * 110 })
  }
}

/** A soul sent back along the points of a line, from its far end to its first. */
const back = (s: Stage, pts: P[], j: number, look: string, done: () => void): void => {
  if (j <= 0) return done()
  const a = pts[j], b = pts[j - 1]
  s.kit.shot(a, b, { art: 'shade-wisp', look, ms: Math.max(50, dist(a, b) / 0.42), trail: 4, onArrive: () => back(s, pts, j - 1, look, done) })
}

/** What a cut lets out, a beat after it: thrown both ways across it, falling, a stain. */
const bleedOut = (s: Stage, h: number, a: number, z = 1): void => {
  const k = s.kit
  const p = s.hitP(h)
  for (const way of [a + PI / 2, a - PI / 2]) k.spray(p.x, p.y, { look: 'gore', n: 4 + z * 2, angle: [way - 0.4, way + 0.4], speed: [50, 150], gravity: 260, life: [220, 460], ramp: [2, 3, 4, 5], floor: 9 })
  for (let i = 0; i < 3 + z; i++) k.show('drop', p.x + rnd(-5, 5), p.y + 1, { look: 'gore', ms: rnd(300, 460), dy: rnd(8, 13), delay: 60 + i * 80, fade: 100, ease: 'Quad.easeIn' })
  k.decal(p.x, p.y + 7, { kind: 'stain', look: 'gore', r: 6 + z * 3, ms: 1300, delay: 120 })
  k.recoil(s.c.hits![h].id, Math.cos(a) * 3, Math.sin(a) * 3)
}

/** Which blow of a run of them this is, for the one who strikes (a run ends when the hand has rested a moment). */
const RUN = new Map<string, { n: number; at: number }>()
const beatOf = (who: string): number => {
  const now = performance.now()
  const was = RUN.get(who)
  const n = was && now - was.at < 1300 ? was.n + 1 : 0
  RUN.delete(who)
  RUN.set(who, { n, at: now })
  if (RUN.size > 48) RUN.delete(RUN.keys().next().value!)
  return n
}

/** Where an ordinary blow is aimed when it struck nothing: the cell ahead. */
const ahead = (s: Stage): P => s.mid(s.c.cells?.[0] ?? { x: s.c.x + s.dv[0], y: s.c.y + s.dv[1] })

/** Something thrown or shot as an ordinary blow: flown along its line, its blows landing as it reaches them; what `on` draws on each struck. */
const loosed = (s: Stage, art: string, look: string, on: (p: P, h: number) => void): void => {
  const k = s.kit
  const [dx, dy] = s.dv
  for (const [i, l] of (s.c.lines ?? []).entries()) {
    const [lx, ly] = VEC[l.dir] ?? s.dv
    const row = s.mid(l)
    const start = { x: row.x + lx * 7, y: row.y + ly * 7 }
    const end = { x: row.x + lx * l.len * T, y: row.y + ly * l.len * T }
    const ms = dist(start, end) / 0.62
    if (art === 'shiv') thrown(s, start, end, { ms, spin: 38 })
    else k.shot(start, end, { art, look, ms, trail: art === 'orb' ? 4 : undefined })
    const hits = (s.c.lines ?? []).length === 1 ? s.hits() : s.hits(l.n ?? i)
    for (const h of hits) {
      const t = Math.min(ms, dist(start, s.hitP(h)) / 0.62)
      s.land(h, t, { bare: true })
      s.after(t, () => on(s.hitP(h), h))
    }
    if (!hits.length && art === 'shiv') s.after(ms, () => k.show('shiv', end.x, end.y + 3, { look: 'steel', angle: deg(Math.atan2(ly, lx)) + 8, ms: 240, fade: 120 }))
  }
  k.recoil(s.c.who, -dx, -dy)
  k.sfx('whoosh', 0.16, 1.5)
}

export const ASSASSIN: Record<string, Show> = {
  // ------------------------------------------------------------------ the knife

  /** Gone into its own shadow; a beat of nothing; there at its back, and the cut comes due: two hairs crossed, a third through. */
  'shadow-strike': (s) => {
    const k = s.kit
    const { end, feet } = blinks(s, 130)
    const due = end + 60
    for (const h of s.hits()) {
      // the third hair lies across the way it came: drawn from behind, clean through
      const way = deg(Math.atan2(s.hitP(h).y - (feet[0].y - 9), s.hitP(h).x - feet[0].x)) + 90
      s.land(h, due, { size: 2, look: 'shadow', sound: 'stab' })
      s.after(due, () => {
        const p = s.hitP(h)
        k.cut(p.x, p.y, { dir: way, len: 40, look: UMBRA, hold: 120 })
      })
    }
  },
  /** Three foes, a shade left standing at each, not a mark on them yet: then the cuts all come due together. */
  'vanishing-strikes': (s) => {
    const k = s.kit
    const MS = 95
    const { legs, end } = blinks(s, MS, { shades: true })
    for (const h of s.hits())
      s.after(legOf(s, h, legs) * MS + MS * 0.7, () => {
        const p = s.hitP(h)
        k.cut(p.x, p.y, { dir: rnd(0, 180), len: 9, look: UMBRA, hold: 20 })
        k.sfx('whoosh', 0.14, 1.8)
      })
    const due = end + 150
    s.landRest(due, 0, { size: 2, look: 'shadow', sound: false })
    s.after(due, () => k.sfx('slash2', 0.42))
  },
  /** A blade turning end over end, the dark drawn after it, the thud of it: it stands in what it struck. */
  'throwing-knives': (s) => {
    const k = s.kit
    const [dx, dy] = s.dv
    k.swing(s.c.who, s.c.dir)
    k.recoil(s.c.who, -dx * 1.5, -dy * 1.5)
    k.sfx('whoosh', 0.3, 1.2)
    volley(s, { spin: 42 })
    s.landRest(120, 30, { size: 1, look: 'steel', sound: 'stab' })
  },
  /** Blades thrown every way at once as one turns: each stands in the ground where it stops. */
  'fan-of-knives': (s) => {
    const k = s.kit
    const me = s.me, f = s.feet
    const r = ((s.c.radius ?? 2) + 0.2) * T
    const dark = k.look(UMBRA).dark
    for (const side of [-1, 1]) k.ghost(s.c.who, { color: dark, alpha: 0.6, dx: side * 6, ms: 220 })
    k.swing(s.c.who, s.c.dir)
    smoke(s, f, 4, 8, 420, 5)
    k.sfx('slash3', 0.34)
    const N = 12
    for (let i = 0; i < N; i++) {
      const a = (i / N) * PI * 2 + 0.2
      const to = { x: me.x + Math.cos(a) * r, y: me.y + Math.sin(a) * r * 0.8 }
      thrown(s, { x: me.x + Math.cos(a) * 5, y: me.y + Math.sin(a) * 4 }, to, {
        ms: 150,
        delay: i * 6,
        onArrive: () => {
          k.show('shiv', to.x, to.y + 1, { look: 'steel', angle: deg(a), ms: 340, fade: 160 })
          k.spray(to.x, to.y + 3, { look: 'earth', n: 2, angle: [-PI, 0], speed: [10, 40], gravity: 160, life: [160, 300] })
        },
      })
    }
    for (const h of s.hits()) s.land(h, 40 + dist(s.hitP(h), me) / (r / 150), { size: 1, look: 'blood', sound: 'stab' })
  },
  /** Four stabs faster than they can be counted — each a hair through the struck one, from a new side — and the last one clean through. */
  flurry: (s) => {
    const k = s.kit
    const [dx, dy] = s.dv
    const n = Math.max(s.c.count ?? 1, s.cuts)
    const STEP = 58
    for (let i = 0; i < n; i++) {
      const t = i * STEP
      const last = i === n - 1
      const hits = s.hits(i)
      s.after(t, () => {
        const me = s.me
        k.lunge(s.c.who, dx * (last ? 5 : 2.5), dy * (last ? 5 : 2.5))
        if (i === 0) k.swing(s.c.who, s.c.dir)
        const p = hits.length ? s.hitP(hits[0]) : { x: me.x + dx * T, y: me.y + dy * T }
        const a = rad(s.deg + (last ? 0 : (i % 2 ? 1 : -1) * rnd(16, 38)))
        const on = last ? 12 : 0
        k.cut(p.x + Math.cos(a) * on, p.y + Math.sin(a) * on, { dir: deg(a), len: last ? 60 : 26, look: last ? 'gore' : UMBRA, hold: last ? 130 : 50 })
        if (hits.length && !last) k.spray(p.x, p.y, { look: 'gore', n: 3, angle: [a - 0.5, a + 0.5], speed: [50, 120], gravity: 240, life: [180, 340], ramp: [2, 3, 4, 5] })
        k.sfx(last ? 'slash2' : 'stab', last ? 0.4 : 0.26, rnd(0.95, 1.25))
      })
      s.landCut(i, t + 35, 0, last ? { size: 2, look: 'blood', sound: false } : { bare: true })
    }
    s.landRest(35, STEP, { size: 1, look: 'blood', sound: false })
  },
  /** A wire about the throat: thrown over, drawn tight, pulled through — one hair across, and what it lets out. */
  garrote: (s) => {
    const k = s.kit
    const [dx, dy] = s.dv
    k.lunge(s.c.who, dx * 5, dy * 5)
    k.sfx('whoosh', 0.3, 1.3)
    const PULL = 170
    for (const h of s.hits()) {
      const me = s.me
      const p = s.hitP(h)
      const throat = { x: p.x, y: p.y - 3 }
      k.cut((me.x + throat.x) / 2, (me.y + throat.y) / 2, { dir: deg(Math.atan2(throat.y - me.y, throat.x - me.x)), len: Math.max(8, dist(me, throat)), look: 'steel', hold: PULL - 45 })
      s.after(60, () => k.recoil(s.c.hits![h].id, -dx * 3, -dy * 3))
      s.land(h, PULL, { bare: true })
      s.after(PULL, () => {
        const q = s.hitP(h)
        k.cut(q.x, q.y - 3, { dir: dx ? 90 : 0, len: 24, look: 'gore', hold: 90 })
        k.recoil(s.c.who, -dx * 2, -dy * 2)
        k.sfx('stab', 0.4, 0.9)
        k.stop(28)
      })
      s.after(PULL + 135, () => {
        const q = s.hitP(h)
        k.spray(q.x, q.y - 3, { look: 'gore', n: 12, angle: [-PI * 0.9, -PI * 0.1], speed: [40, 120], gravity: 280, life: [260, 500], ramp: [2, 3, 4, 5], floor: 10 })
        k.decal(q.x, q.y + 7, { kind: 'stain', look: 'gore', r: 9, ms: 1200 })
      })
    }
  },
  /** The blade held up, a green drawn along its edge that drips. */
  envenom: (s) => {
    const k = s.kit
    const [dx, dy] = s.dv
    gather({ look: 'poison', sound: 'bubble' })(s)
    const hand = { x: s.me.x + dx * 6 + (dy ? 5 : 0), y: s.me.y + dy * 4 - 3 }
    k.show('shiv', hand.x, hand.y, { look: 'steel', angle: -60, ms: 600, fade: 160 })
    k.cut(hand.x + 1, hand.y - 1, { dir: -60, len: 13, look: 'poison', hold: 340, delay: 90 })
    for (let i = 0; i < 5; i++) k.show('drop', hand.x + rnd(-3, 3), hand.y + 2, { look: 'poison', ms: rnd(320, 480), dy: rnd(11, 17), delay: 140 + i * 70, fade: 100, ease: 'Quad.easeIn' })
    k.decal(hand.x, s.feet.y + 1, { kind: 'pool', look: 'poison', r: 6, ms: 900, delay: 300 })
  },
  /** A shell broken at one's own feet: the dark stands up out of it, and there is nothing else to see. */
  'smoke-bomb': (s) => {
    const k = s.kit
    const f = s.feet
    const dark = k.look(UMBRA).dark
    k.shot({ x: s.me.x, y: s.me.y - 2 }, { x: f.x + 3, y: f.y }, { art: 'orb', look: UMBRA, ms: 90 })
    s.after(90, () => {
      gloom(s, f, 24, 1300)
      smoke(s, s.me, 10, 14, 900, 9)
      smoke(s, s.me, 9, 30, 1200, 8, UMBRA, 80)
      k.tint(s.c.who, dark, 260)
      k.ghost(s.c.who, { color: dark, ms: 520, alpha: 0.6, dy: 4 })
      k.spray(f.x, f.y - 2, { look: 'steel', n: 6, angle: [-PI, 0], speed: [40, 110], gravity: 260, life: [200, 380], floor: 2 })
      k.sfx('boom', 0.3, 1.4)
    })
  },
  /** Iron stars scattered over the ground ahead. */
  caltrops: (s) => {
    const k = s.kit
    k.swing(s.c.who, s.c.dir)
    k.sfx('whoosh', 0.28)
    ;(s.c.made ?? []).forEach((m, i) => {
      const p = s.cell(m)
      const q = { x: p.x + rnd(-3, 3), y: p.y + rnd(-1, 4) }
      const ms = rnd(170, 250)
      k.shot(s.me, q, { art: 'caltrop', look: 'steel', ms, delay: i * 14, arc: rnd(8, 16), spin: 40 })
      s.after(ms + i * 14, () => {
        k.show('caltrop', q.x, q.y, { look: 'steel', ms: 500, fade: 240 })
        k.spray(q.x, q.y + 1, { look: 'earth', n: 2, angle: [-PI, 0], speed: [10, 40], gravity: 160, life: [160, 300] })
        if (i % 3 === 0) k.sfx('hit3', 0.16, 1.6)
      })
    })
    s.landRest(230, 30, { size: 1, look: 'steel', sound: 'stab' })
  },

  // ------------------------------------------------------------------ the Necromancer

  /** Two of the dead called up out of their graves at the caster's side. */
  'raise-dead': (s) => {
    gather({ look: 'necro', sigil: 'grave', r: 15, ms: 900, sound: 'spirit' })(s)
    gloom(s, s.feet, 14, 1000, 'necro')
    ;(s.c.made ?? []).forEach((m, i) => rises(s, m, 140 + i * 150, 'necro'))
    s.landRest(200, 40, { size: 1, look: 'necro', sound: 'bone' })
  },
  /** An army: the ground for two cells round goes dark and opens in hands, the grave's cold rolls out low, and four stand up in it. */
  'army-of-the-dead': (s) => {
    const k = s.kit
    const f = s.feet
    const r = ((s.c.radius ?? 2) + 0.5) * T
    k.dim(0.4, 900, 0x04120c)
    gather({ look: 'necro', sound: 'spirit', volume: 0.42 })(s)
    gloom(s, f, r, 1900, 'necro', 0, 0.8)
    k.sigil(f.x, f.y, { pattern: 'grave', r: Math.round(r), look: 'necro', ms: 1700 })
    k.sfx('toll', 0.3, 0.7)
    // hands out of the ground all about
    for (let i = 0; i < 16; i++) {
      const a = rnd(0, PI * 2), d = rnd(0.3, 1) * r
      const p = { x: f.x + Math.cos(a) * d, y: f.y + Math.sin(a) * d * 0.6 }
      k.show('hand', p.x, p.y + 2, { look: 'necro', ms: 560, dy: -9, delay: 80 + i * 30, fade: 180, originY: 1, depth: standing(p.y), scale: i % 3 === 0 ? 2 : 1.5 })
      s.after(80 + i * 30, () => k.spray(p.x, p.y, { look: 'earth', n: 3, angle: [-PI, 0], speed: [20, 60], gravity: 200, life: [200, 400], floor: 2 }))
    }
    // the cold of the grave rolled out low over the ground: what it reaches is struck
    const WIND = 260, SPEED = 0.24
    rollOut(s, { x: f.x, y: f.y - 2 }, r, { look: 'necro', speed: SPEED, t: WIND, size: 6 })
    s.after(WIND, () => k.sfx('bone', 0.3, 0.7))
    for (const h of s.hits()) s.land(h, WIND + dist(s.hitP(h), f) / SPEED, { size: 2, look: 'necro', sound: 'bone' })
    ;(s.c.made ?? []).forEach((m, i) => rises(s, m, 380 + i * 130, 'necro', 460))
    s.after(380, () => k.shake(2.6, 300))
  },
  /** One guard of hell: a gate stands up out of the ground at the caster's side, and it strides out. */
  'hell-guard': (s) => {
    const k = s.kit
    const m = s.c.made?.[0]
    k.dim(0.36, 1400, 0x140404)
    gather({ look: 'hell', sigil: 'grave', r: 15, ms: 1500, sound: 'charge', volume: 0.5 })(s)
    gloom(s, s.feet, 14, 1600, 'hell')
    k.hop(s.c.who, 3, 400)
    if (!m) return
    const p = feetOf(m)
    const g = { x: p.x, y: p.y - 13 }
    const at = gateUp(s, g, 100, { w: 59, h: 72, ms: 760, beyond: 'hell' })
    const stood = strides(s, m, g, at.open + 40, 300)
    s.landRest(stood, 0, { size: 2, look: 'hell', sound: false })
  },
  /**
   * The Gate of the Styx: the light goes out of the world and the river runs cold across the ground; a great gate
   * stands up out of it behind the caster and opens on the far shore; the cold comes out low over everything near, the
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
    gather({ look: 'styx', sigil: 'grave', r: 22, ms: 2700, sound: 'spirit', volume: 0.6 })(s)
    k.sfx('toll', 0.5, 0.6)
    k.hop(s.c.who, 4, 600)
    gloom(s, f, 22, 2700, 'styx')
    // what the caster calls on, drawn in to it out of the dark
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * PI * 2, d = rnd(30, 46)
      k.shot({ x: f.x + Math.cos(a) * d, y: f.y - 6 + Math.sin(a) * d * 0.6 }, { x: f.x, y: f.y - 6 }, { art: 'needle', look: 'styx', ms: rnd(260, 420), delay: i * 26, scale: 0.6 })
    }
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
    // the cold out of its mouth, low over everything near; each soul it takes goes back in
    const SPEED = 0.32
    rollOut(s, { x: g.x, y: g.y + 6 }, r * 1.15, { look: 'styx', speed: SPEED, t: at.open, rings: 4, size: 7 })
    s.after(at.open, () => {
      k.spray(g.x, g.y - 20, { look: 'styx', n: 34, speed: [r * 1.2, r * 3], life: [300, 640], drag: 2.4, flat: true })
      k.shake(2.6, 260)
    })
    for (const h of s.hits()) {
      const t = at.open + dist(s.hitP(h), g) / SPEED
      s.land(h, t, { size: 2, look: 'styx', sound: 'bone' })
      s.after(t, () => {
        const p = s.hitP(h)
        gloom(s, { x: p.x, y: p.y + 7 }, 8, 600, 'styx')
        k.shot(p, { x: g.x, y: g.y - 30 }, { art: 'orb', look: 'styx', ms: 460, arc: 16, trail: true, ease: 'Sine.easeIn' })
      })
    }
    // the guards, one after the other
    let stood = at.open
    made.forEach((m, i) => (stood = Math.max(stood, strides(s, m, g, at.open + 140 + i * 260, 440))))
    // both stand: the last word
    s.after(stood + 120, () => {
      k.flash(0xff4a2e, 0.14, 300)
      for (const p of feet) for (const side of [-1, 1]) k.flame(p.x + side * 11, p.y + 2, { look: 'hell', h: 16, n: 2, spread: 3, ms: 700, depth: standing(p.y) - 1 })
      rollOut(s, f, r * 0.8, { look: 'hell', speed: 0.5, rings: 2, size: 6 })
      k.sfx('blast', 0.46, 0.7)
      k.sfx('howl', 0.3, 0.5)
    })
  },
  /** A word and a pointing hand: the dead are on the foe together, and their claws go through it. */
  'drive-the-dead': (s) => {
    const k = s.kit
    const a = s.c.at
    gather({ look: 'necro', sound: 'spirit' })(s)
    if (a) {
      const to = k.chest(a.id, a.x, a.y)
      k.show('skull', s.me.x, s.me.y - 4, { look: 'necro', ms: 200, dx: to.x - s.me.x, dy: to.y - s.me.y, scale: 1, grow: 2, fade: 60, ease: 'Quad.easeIn' })
    }
    k.swing(s.c.who, s.c.dir)
    ;(s.c.moves ?? []).forEach((m, i) => k.fly(m.id, { x: m.x * T + T / 2, y: (m.y + 1) * T }, { ms: 150, delay: 100 + i * 60, arc: 8, trail: 'necro' }))
    s.hits().forEach((h, i) => {
      const t = 250 + i * 60
      s.land(h, t, { size: 2, look: 'necro', sound: 'bone' })
      s.after(t, () => rake(s, s.hitP(h), 'necro', 16))
    })
  },
  /** A vial broken on the ground ahead: the green stands up off it, dark and low, and stays. */
  miasma: (s) => {
    const k = s.kit
    const cells = s.c.made ?? []
    if (!cells.length) return
    const c = { x: cells.reduce((n, m) => n + m.x, 0) / cells.length, y: cells.reduce((n, m) => n + m.y, 0) / cells.length }
    const mid = s.cell(c)
    gather({ look: 'poison', sound: false })(s)
    k.swing(s.c.who, s.c.dir)
    k.shot(s.me, mid, { art: 'orb', look: 'poison', ms: 220, arc: 18, spin: 20, trail: 6 })
    s.after(220, () => {
      k.spray(mid.x, mid.y, { look: 'steel', n: 8, angle: [-PI, 0], speed: [40, 120], gravity: 280, life: [200, 400], floor: 3 })
      k.spray(mid.x, mid.y, { look: 'poison', n: 10, speed: [30, 90], gravity: 200, life: [240, 480], size: [1, 3], floor: 3 })
      k.decal(mid.x, mid.y + 2, { look: 'poison', kind: 'pool', r: 22, ms: 3000 })
      sign(s, { x: mid.x, y: mid.y - 4 }, 'skull', 'poison', { delay: 160, ms: 700 })
      k.sfx('bubble', 0.4)
      for (const m of cells) {
        const p = s.cell(m)
        const d = dist(p, mid)
        s.after(d * 4, () => {
          k.puff(p.x, p.y, { look: 'poison', tones: [4, 5, 5], n: 2, spread: 8, r: 7, rise: 4, ms: 1100 })
          k.puff(p.x, p.y - 5, { look: 'poison', tones: [3, 4, 5], spread: 5, r: 5, rise: 8, ms: 900, delay: 120 })
          k.spray(p.x, p.y, { look: 'poison', n: 3, angle: [-PI * 0.7, -PI * 0.3], speed: [8, 26], gravity: -14, life: [600, 1100], spread: 6 })
        })
      }
    })
    s.landRest(240, 40, { size: 1, look: 'poison', sound: false })
  },
  /** Pestilence: the sickness goes up off the ground as smoke and gathers over everything near; then what falls out of it. */
  pestilence: (s) => {
    const k = s.kit
    const f = s.feet
    const r = ((s.c.radius ?? 2) + 0.5) * T
    // the ground it will fall on
    const cells = s.c.cells ?? (s.c.at ? [s.c.at] : [])
    const g = cells.length ? s.cell({ x: cells.reduce((n, c) => n + c.x, 0) / cells.length, y: cells.reduce((n, c) => n + c.y, 0) / cells.length }) : f
    k.dim(0.3, 800, 0x0a1404)
    gather({ look: 'poison', sound: 'spirit' })(s)
    gloom(s, g, r, 3600, 'poison', 0, 0.7)
    k.sigil(g.x, g.y, { pattern: 'grave', r: Math.round(r), look: 'poison', ms: 3600 })
    // up off the caster in a column of smoke, to the cloud
    for (let i = 0; i < 7; i++) k.puff(f.x + rnd(-3, 3) + ((g.x - f.x) * i) / 7, f.y - 8 - i * 9 + ((g.y - f.y) * i) / 7, { look: 'poison', tones: [4, 5, 5], r: 6, rise: 10, ms: 520, delay: i * 45, depth: AIR - 2 })
    for (let i = 0; i < 16; i++) k.puff(g.x + rnd(-r, r), g.y - 70 + rnd(-6, 6), { look: 'poison', r: 10, tones: i % 4 ? [4, 5, 5] : [3, 4, 5], rise: 2, ms: rnd(1400, 2200), delay: 200 + i * 40, depth: AIR - 2 })
    k.sfx('bubble', 0.4, 0.7)
  },
  'pestilence:volley': (s) => {
    const k = s.kit
    rain(s, {
      art: 'drop',
      look: 'poison',
      n: 16,
      slant: 4,
      height: 66,
      ms: 190,
      over: 620,
      scale: 2,
      pow: { size: 1, look: 'poison', sound: 'bubble' },
      ground: (p) => {
        k.spray(p.x, p.y + 3, { look: 'poison', n: 3, angle: [-PI * 0.9, -PI * 0.1], speed: [20, 60], gravity: 220, life: [180, 340], floor: 2 })
        if (Math.random() < 0.4) k.decal(p.x, p.y + 3, { look: 'poison', kind: 'pool', r: 5, ms: 700 })
      },
    })
    if ((s.c.n ?? 0) % 2 === 0) k.sfx('water', 0.16, 1.4)
  },
  /** What was festering in each of them comes to a head — and goes off: dark green smoke, a pool, a death's head. */
  'toxic-burst': (s) => {
    const k = s.kit
    gather({ look: 'poison', sound: 'charge' })(s)
    const sick = k.look('poison').main
    s.hits().forEach((h, i) => {
      const t = 150 + i * 70
      const id = s.c.hits![h].id
      // it swells: the struck one gone green, bubbles off it
      k.tint(id, sick, t)
      const p0 = s.hitP(h)
      k.spray(p0.x, p0.y, { look: 'poison', n: 6, angle: [-PI * 0.8, -PI * 0.2], speed: [10, 34], gravity: -30, life: [t, t + 200], spread: 5 })
      s.land(h, t, { bare: true })
      s.after(t, () => {
        const p = s.hitP(h)
        k.puff(p.x, p.y, { look: 'poison', tones: [4, 5, 5], n: 8, spread: 14, r: 9, rise: 12, ms: 760 })
        k.puff(p.x, p.y - 4, { look: 'poison', tones: [3, 4, 5], n: 3, spread: 6, r: 6, rise: 14, ms: 560 })
        k.spray(p.x, p.y, { look: 'poison', n: 18, speed: [50, 150], gravity: 200, life: [280, 560], size: [1, 3], floor: 8 })
        // what was in it thrown wide: each gout a small pool where it falls
        for (let j = 0; j < 6; j++) {
          const a = (j / 6) * PI * 2 + rnd(-0.3, 0.3), d = rnd(16, 28)
          const q = { x: p.x + Math.cos(a) * d, y: p.y + 6 + Math.sin(a) * d * 0.55 }
          k.shot(p, q, { art: 'drop', look: 'poison', ms: rnd(240, 340), arc: rnd(10, 18), scale: 2, onArrive: () => k.decal(q.x, q.y, { look: 'poison', kind: 'pool', r: 5, ms: 1100 }) })
        }
        k.decal(p.x, p.y + 6, { look: 'poison', kind: 'pool', r: 13, ms: 1600 })
        sign(s, p, 'skull', 'poison', { ms: 600 })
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
    const SPEED = 0.32
    rollOut(s, { x: p.x, y: p.y + 2 }, r, { look: 'poison', speed: SPEED, rings: 2, size: 6 })
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * PI * 2 + rnd(-0.2, 0.2)
      k.shot(p, { x: p.x + Math.cos(a) * r * rnd(0.5, 0.9), y: p.y + Math.sin(a) * r * 0.6 }, { art: 'bone', look: 'steel', ms: rnd(260, 380), arc: rnd(10, 22), spin: 34, scale: 0.7 })
    }
    k.spray(p.x, p.y, { look: 'poison', n: 18, speed: [60, 170], gravity: 220, life: [280, 600], size: [1, 3], floor: 8 })
    k.puff(p.x, p.y, { look: 'poison', tones: [3, 4, 5], n: 5, spread: 12, r: 8, rise: 12, ms: 800 })
    k.decal(p.x, p.y + 3, { look: 'poison', kind: 'pool', r: 14, ms: 2000 })
    k.shake(2)
    k.sfx('bubble', 0.4, 0.7)
    k.sfx('bone', 0.3)
    for (const h of s.hits()) s.land(h, dist(s.hitP(h), p) / SPEED, { size: 1, look: 'poison', sound: false })
  },
  /** (Soul Harvest: what the dead fell sends its soul home to their raiser.) */
  'soul-harvest:soul': (s) => {
    const k = s.kit
    const a = s.c.at
    if (!a) return
    const from = s.mid(s.c)
    k.show('skull', from.x, from.y - 4, { look: 'styx', ms: 300, dy: -8, fade: 140, scale: 2 })
    s.after(160, () => {
      const to = k.chest(a.id, a.x, a.y)
      k.shot({ x: from.x, y: from.y - 10 }, to, { art: 'orb', look: 'styx', ms: 380, arc: 18, trail: true, ease: 'Sine.easeIn', onArrive: () => {
        const p = k.chest(a.id, a.x, a.y)
        k.flame(p.x, p.y + 6, { look: 'styx', h: 10, n: 2, spread: 3, ms: 320 })
        k.spray(p.x, p.y, { look: 'styx', n: 8, angle: [-PI * 0.8, -PI * 0.2], speed: [16, 44], gravity: -30, life: [320, 620] })
        k.tint(a.id, 0x6ff2c8, 90)
        k.sfx('heal2', 0.24, 1.3)
      } })
    })
  },

  // ------------------------------------------------------------------ the Shadowdancer

  /** One cut, and it is over: the world held dark, one hair run clean across it through the one to die — and then it parts. */
  assassinate: (s) => {
    const k = s.kit
    k.dim(0.5, 620, 0x040208)
    const { end, feet } = blinks(s, 150)
    const CUT = end + 70, PART = CUT + 245
    for (const h of s.hits()) {
      const p0 = s.hitP(h)
      // across the way it came, a little aslant: from behind, through the one, out past both edges of the view
      const way = (feet.length > 1 ? deg(Math.atan2(p0.y - (feet[0].y - 9), p0.x - feet[0].x)) : s.deg) + 90 + rnd(10, 22) * (Math.random() < 0.5 ? -1 : 1)
      const ux = Math.cos(rad(way)), uy = Math.sin(rad(way))
      s.land(h, PART, { bare: true })
      s.after(CUT, () => {
        const p = s.hitP(h)
        k.cut(p.x, p.y, { dir: way, len: 300, look: 'gore', hold: 200 })
        k.sfx('sword', 0.5, 1.2)
        s.after(55, () => k.stop(90))
      })
      s.after(PART, () => {
        const p = s.hitP(h)
        k.spray(p.x, p.y, { look: 'gore', n: 22, speed: [60, 200], gravity: 280, life: [300, 640], size: [1, 3], ramp: [2, 3, 4, 5], floor: 8 })
        for (const a of [rad(way), rad(way) + PI]) k.spray(p.x, p.y, { look: 'gore', n: 8, angle: [a - 0.2, a + 0.2], speed: [120, 260], drag: 3, life: [160, 320], ramp: [1, 2, 3, 4] })
        // what falls from it, all along it
        for (let i = -4; i <= 4; i++) {
          const q = { x: p.x + ux * i * 11 + rnd(-2, 2), y: p.y + uy * i * 11 }
          k.show('drop', q.x, q.y, { look: 'gore', ms: rnd(300, 460), dy: rnd(9, 16), delay: Math.abs(i) * 26, fade: 100, ease: 'Quad.easeIn' })
        }
        k.decal(p.x, p.y + 7, { kind: 'stain', look: 'gore', r: 16, ms: 1700 })
        k.recoil(s.c.hits![h].id, s.dv[0] * 4, s.dv[1] * 4)
        k.shake(3.2)
        k.sfx('slash2', 0.46, 0.8)
      })
    }
  },
  /** Up out of the foe's own shadow at its back, and a stab through it: what comes out with the blade keeps coming. */
  'shade-stab': (s) => {
    const k = s.kit
    const { end } = blinks(s, 120, { rise: true })
    const dark = k.look(UMBRA).dark
    // the shadow it comes up out of
    s.after(end - 60, () => (gloom(s, s.feet, 12, 800), k.ghost(s.c.who, { color: dark, ms: 300, alpha: 0.8, dy: -4 })))
    for (const h of s.hits()) {
      const t = end + 110
      s.land(h, t, { bare: true })
      s.after(t, () => {
        const p = s.hitP(h), me = s.me
        const a = Math.atan2(p.y - me.y, p.x - me.x)
        k.lunge(s.c.who, Math.cos(a) * 4, Math.sin(a) * 4)
        k.cut(p.x + Math.cos(a) * 5, p.y + Math.sin(a) * 5, { dir: deg(a), len: 36, look: 'gore', hold: 100 })
        k.spray(p.x, p.y, { look: 'gore', n: 10, angle: [a - 0.5, a + 0.5], speed: [60, 170], gravity: 200, life: [240, 480], ramp: [2, 3, 4, 5], floor: 8 })
        for (let i = 0; i < 4; i++) k.show('drop', p.x + rnd(-4, 4), p.y + 2, { look: 'gore', ms: rnd(320, 480), dy: rnd(7, 11), delay: 140 + i * 110, fade: 100, ease: 'Quad.easeIn' })
        k.decal(p.x, p.y + 7, { kind: 'stain', look: 'gore', r: 9, ms: 1400, delay: 200 })
        k.shake(1)
        k.sfx('stab', 0.4)
      })
    }
  },
  /** Five foes; a shade of the dancer stands where each was cut, the lines of the dance between them, and they all go out together. */
  'thousand-shadows': (s) => {
    const k = s.kit
    const MS = 78
    const { legs, end, feet } = blinks(s, MS, { shades: true })
    for (let i = 0; i < legs; i++) {
      const a = feet[i], b = feet[i + 1]
      k.cut((a.x + b.x) / 2, (a.y + b.y) / 2 - 8, { dir: deg(Math.atan2(b.y - a.y, b.x - a.x)), len: Math.max(8, dist(a, b)), look: UMBRA, hold: end - i * MS + 120, delay: i * MS })
    }
    for (const h of s.hits()) s.land(h, legOf(s, h, legs) * MS + MS * 0.7, { size: 2, look: 'shadow', sound: 'slash2' })
    s.landRest(end, 0, { size: 2, look: 'shadow', sound: 'slash2' })
    s.after(end + 170, () => {
      for (const p of feet.slice(1, -1)) smoke(s, { x: p.x, y: p.y - 6 }, 2, 4, 360, 6)
      smoke(s, s.me, 3, 6, 400, 6)
      k.shake(2.2)
      k.sfx('sword', 0.36, 1.2)
    })
  },
  /** The dancer blurs: its body in seven places at once, each a darker or a thinner likeness, and itself not quite there. */
  blur: (s) => {
    const k = s.kit
    const r = home(s)
    gather({ look: 'shadow', sound: false })(s)
    const steps: [number, 'dark' | 'deep' | 'main', number, number][] = [[9, 'dark', 0.85, 0], [18, 'deep', 0.7, 50], [27, 'main', 0.5, 100]]
    for (const [d, tone, alpha, t] of steps) for (const side of [-1, 1]) shade(s, { x: r.x + side * d, y: r.y }, { tone, alpha, delay: t, ms: 440, dx: side * 5 })
    k.hide(s.c.who, 60)
    s.after(140, () => k.hide(s.c.who, 60))
    s.after(280, () => k.hide(s.c.who, 40))
    k.sfx('whoosh', 0.3, 1.4)
  },
  /** The dance begun: knives of shadow turn about the dancer, its shades stepping out to either side. */
  'shadow-dance': (s) => {
    const k = s.kit
    gather({ look: 'shadow', sound: 'shimmer' })(s)
    gloom(s, s.feet, 12, 800)
    orbit(s, 'shiv', UMBRA, 5, 760)
    const r = home(s)
    for (const side of [-1, 1]) shade(s, { x: r.x + side * 12, y: r.y }, { alpha: 0.75, delay: 60, ms: 480, dx: side * 6 })
    k.hop(s.c.who, 5, 260)
  },
  /**
   * A second self steps out of the first: the world a shade darker, the dancer's likeness stood in a ring about it —
   * which of them is it? — and as they thin, the one that is real crosses the ground as a shape of the dark and comes clear.
   */
  'shadow-double': (s) => {
    const k = s.kit
    const f = s.feet, r = home(s)
    k.dim(0.36, 760, 0x040208)
    gather({ look: 'shadow', sound: 'whoosh' })(s)
    gloom(s, f, 14, 1000)
    const N = 8
    for (let i = 0; i < N; i++) {
      const a = (i / N) * PI * 2 + 0.3
      const at = { x: r.x + Math.cos(a) * 44, y: r.y + Math.sin(a) * 25 }
      const t = i * 34
      shade(s, at, { ms: 620, delay: t, alpha: 0.85, dx: Math.cos(a) * 5, dy: Math.sin(a) * 3 })
      gloom(s, at, 7, 560, UMBRA, t)
      smoke(s, { x: at.x, y: at.y - 6 }, 2, 4, 360, 5, UMBRA, t)
    }
    ;(s.c.made ?? []).forEach((m, i) => {
      const p = feetOf(m)
      const t = 200 + i * 90
      if (m.id) (k.hide(m.id, t), s.after(t, () => k.fly(m.id, f, { ms: 240, shade: UMBRA, trail: UMBRA, ease: 'Quad.easeOut' })))
      // the shadow it walks on, from the one to the other
      for (let j = 1; j <= 3; j++) gloom(s, { x: f.x + ((p.x - f.x) * j) / 4, y: f.y + ((p.y - f.y) * j) / 4 }, 5, 420, UMBRA, t + j * 40)
      s.after(t + 240, () => (gloom(s, p, 11, 800), smoke(s, { x: p.x, y: p.y - 4 }, 5, 8, 560, 6), k.sfx('shimmer', 0.26)))
    })
    s.landRest(440, 40, { size: 1, look: 'shadow', sound: 'stab' })
  },
  /** Down into one's own shadow: it pools, the body sinks into it, and what stands there after is hardly there. */
  'umbral-step': (s) => {
    const k = s.kit
    const f = s.feet
    gloom(s, f, 17, 1200)
    k.hide(s.c.who, 250)
    shade(s, home(s), { ms: 300, dy: 11, alpha: 0.95 })
    smoke(s, s.me, 5, 9, 600)
    k.spray(f.x, f.y - 12, { look: UMBRA, n: 12, angle: [PI * 0.25, PI * 0.75], speed: [14, 40], gravity: 40, life: [300, 600], spread: 8, ramp: [2, 3, 4, 5], floor: 12 })
    s.after(250, () => (k.tint(s.c.who, k.look(UMBRA).dark, 120), smoke(s, { x: f.x, y: f.y - 4 }, 3, 6, 420, 5)))
    k.sfx('wind', 0.3, 0.7)
  },

  // ------------------------------------------------------------------ the Demon Hunter

  /** A seal drawn dark on the ground ahead: chains run in from its corners link by link, and lock. */
  'binding-sigil': (s) => {
    const k = s.kit
    const cells = s.c.made ?? []
    if (!cells.length) return
    const c = s.cell({ x: cells.reduce((n, m) => n + m.x, 0) / cells.length, y: cells.reduce((n, m) => n + m.y, 0) / cells.length })
    const g = { x: c.x, y: c.y + 2 }
    gather({ look: 'hex', sound: 'magic2' })(s)
    k.shot(s.me, g, { art: 'rune', look: 'hex', ms: 110, trail: true })
    gloom(s, g, 25, 1900, UMBRA, 90)
    k.sigil(g.x, g.y, { pattern: 'hex', r: 25, look: UMBRA, ms: 1800, delay: 100 })
    let locked = 0
    for (const [cx, cy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) locked = Math.max(locked, chain(s, { x: g.x + cx * 32, y: g.y + cy * 16 }, g, { t: 170, per: 16, hold: 700, depth: GROUND + 0.5 }))
    s.after(locked, () => {
      k.show('shackle', g.x, g.y - 1, { look: 'hex', ms: 900, fade: 300, scale: 2, depth: GROUND + 0.4 })
      k.spray(g.x, g.y, { look: 'hex', n: 8, speed: [30, 90], life: [200, 400], drag: 3, flat: true })
      k.sfx('hit3', 0.3, 0.7)
      k.shake(1)
    })
    // those standing on it as it is laid: held as it locks
    for (const h of s.hits()) (s.land(h, locked, { size: 1, look: 'hex', sound: false }), s.after(locked, () => bind(s, s.hitP(h))))
  },
  /** A chain thrown that will not stop at one: link by link from the first to the next and the next, and it holds them all. */
  'chains-of-binding': (s) => {
    const k = s.kit
    let from = s.me
    let t = 0
    gather({ look: 'hex', sound: 'whoosh' })(s)
    k.swing(s.c.who, s.c.dir)
    for (const h of s.hits()) {
      const to = s.hitP(h)
      t = chain(s, from, to, { t, per: 7, hold: 640 })
      s.land(h, t, { size: 1, look: 'hex', sound: 'hit3' })
      bind(s, to, t)
      from = to
    }
  },
  /** A death's head let down out of the dark over the one to die, its two bones hairs crossed under it; the ground under them gone dark. */
  'death-mark': (s) => {
    const k = s.kit
    const a = s.c.at
    if (!a) return
    const p = k.chest(a.id, a.x, a.y)
    const DOWN = 300
    k.dim(0.3, 760, 0x140406)
    gather({ look: 'blood', sound: false })(s)
    k.shot({ x: p.x, y: p.y - 84 }, { x: p.x, y: p.y - 24 }, { art: 'wake', look: 'gore', ms: DOWN, ease: 'Quad.easeIn', scale: 2, delay: 14 })
    k.show('skull', p.x, p.y - 84, { look: 'gore', ms: DOWN, dy: 60, ease: 'Quad.easeIn', fade: 20, scale: 3 })
    s.after(DOWN, () => {
      const q = k.chest(a.id, a.x, a.y)
      k.show('skull', q.x, q.y - 24, { look: 'gore', ms: 1400, fade: 420, scale: 3 })
      k.cut(q.x, q.y - 5, { dir: 28, len: 34, look: 'gore', hold: 1000 })
      k.cut(q.x, q.y - 5, { dir: -28, len: 34, look: 'gore', hold: 960, delay: 60 })
      gloom(s, { x: q.x, y: q.y + 9 }, 16, 1500, 'gore')
      k.sigil(q.x, q.y + 9, { pattern: 'hex', r: 15, look: 'gore', ms: 1400 })
      k.spray(q.x, q.y - 24, { look: 'gore', n: 10, angle: [PI * 0.2, PI * 0.8], speed: [20, 70], gravity: 160, life: [300, 600], ramp: [2, 3, 4, 5], floor: 30 })
      k.shake(1.6)
      k.sfx('toll', 0.4, 0.6)
    })
    s.landRest(DOWN, 0, { bare: true })
  },
  /** A prison of lines: bars stood up post by post in a ring about the hunter, a rail run from head to head, and what was inside it written over and struck still. */
  'demon-prison': (s) => {
    const k = s.kit
    const f = s.feet
    gather({ look: 'hex', sound: 'magic3', volume: 0.4 })(s)
    gloom(s, f, 40, 2100, UMBRA, 0, 0.75)
    k.sigil(f.x, f.y, { pattern: 'hex', r: 40, look: UMBRA, ms: 2000 })
    const made = [...(s.c.made ?? [])].sort((a, b) => Math.atan2(a.y - s.c.y, a.x - s.c.x) - Math.atan2(b.y - s.c.y, b.x - s.c.x))
    const posts = made.map((m) => s.cell(m))
    const H = 26, STAND = 1500
    posts.forEach((p, i) => {
      const t = i * 22
      k.cut(p.x, p.y + 5 - H / 2, { dir: 90, len: H, look: 'hex', hold: STAND - t, delay: t })
      const q = posts[(i + 1) % posts.length]
      if (posts.length > 2 && dist(p, q) < T * 2.5) k.cut((p.x + q.x) / 2, (p.y + q.y) / 2 + 5 - H, { dir: deg(Math.atan2(q.y - p.y, q.x - p.x)), len: dist(p, q), look: 'hex', hold: STAND - t - 30, delay: t + 30 })
      s.after(t, () => i % 4 === 0 && k.sfx('hit3', 0.16, 1 + i * 0.02))
    })
    const WIND = 200, SPEED = 0.3
    written(s, { x: f.x, y: f.y - 2 }, ((s.c.radius ?? 2) + 0.3) * T, { speed: SPEED, t: WIND, rings: 2, tall: true })
    for (const h of s.hits()) {
      const t = WIND + dist(s.hitP(h), f) / SPEED
      s.land(h, t, { size: 2, look: 'hex', sound: 'hit3' })
      s.after(t, () => bind(s, s.hitP(h)))
    }
  },
  /** The howl of everything the hunter has put down: it goes out as faces, the dark rolling out under them. */
  'ghost-howl': (s) => {
    const k = s.kit
    const me = s.me
    const r = ((s.c.range ?? 4) + 0.5) * T
    const SPEED = 0.3
    k.dim(0.3, 520, 0x0a0614)
    gather({ look: 'hex', sound: 'spirit', volume: 0.6 })(s)
    k.sfx('howl', 0.3, 0.5)
    gloom(s, s.feet, 30, 1000)
    k.sigil(s.feet.x, s.feet.y, { pattern: 'hex', r: 22, look: UMBRA, ms: 800 })
    rollOut(s, { x: s.feet.x, y: s.feet.y - 2 }, r, { speed: SPEED, t: 40, rings: 4, size: 6 })
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * PI * 2
      const from = { x: me.x + Math.cos(a) * 6, y: me.y + Math.sin(a) * 4 }, to = { x: me.x + Math.cos(a) * r, y: me.y + Math.sin(a) * r * 0.75 }
      // the dark each face draws after it: going the same way, thinning as the face does
      for (const lag of [26, 52]) k.show('wake', from.x, from.y, { look: UMBRA, angle: deg(a), ms: r / SPEED + 120, dx: to.x - from.x, dy: to.y - from.y, delay: 40 + i * 8 + lag, ease: 'Quad.easeOut', fade: 220, depth: AIR - 1 })
      k.show('skull', from.x, from.y, { look: 'hex', ms: r / SPEED + 120, dx: to.x - from.x, dy: to.y - from.y, delay: 40 + i * 8, ease: 'Quad.easeOut', scale: 1, grow: i % 2 ? 2 : 3, fade: 140 })
    }
    k.shake(2.4, 300)
    const deep = k.look('hex').deep
    for (const h of s.hits()) {
      const t = 40 + dist(s.hitP(h), me) / SPEED
      s.land(h, t, { bare: true })
      s.after(t, () => {
        const p = s.hitP(h)
        k.puff(p.x, p.y, { look: UMBRA, tones: [3, 4, 5], r: 7, n: 2, spread: 4, rise: 8, ms: 400 })
        sign(s, p, 'skull', 'hex')
        k.tint(s.c.hits![h].id, deep, 90)
      })
    }
  },
  /** A curse sent out over the ground: the dark seal under the hunter drawn again wider, and wider, letters standing up along each as it goes; it writes itself over every head it reaches. */
  'hex-wave': (s) => {
    const k = s.kit
    const f = s.feet
    const r = ((s.c.range ?? s.c.radius ?? 3) + 0.5) * T
    const SPEED = 0.26
    gather({ look: 'hex', sound: 'magic2' })(s)
    gloom(s, f, r, 900, UMBRA, 0, 0.6)
    for (let j = 1; j <= 3; j++) {
      const d = (r * j) / 3
      k.sigil(f.x, f.y, { pattern: 'hex', r: Math.round(d), look: UMBRA, ms: 520 - j * 40, delay: Math.max(0, 60 + d / SPEED - 70) })
    }
    written(s, { x: f.x, y: f.y - 2 }, r, { speed: SPEED, t: 60, tall: true })
    const deep = k.look('hex').deep
    for (const h of s.hits()) {
      const t = 60 + dist(s.hitP(h), f) / SPEED
      s.land(h, t, { bare: true })
      s.after(t, () => {
        const p = s.hitP(h)
        k.show('rune', p.x, p.y - 17, { look: 'hex', ms: 900, fade: 360, scale: 3 })
        k.puff(p.x, p.y, { look: UMBRA, tones: [3, 4, 5], r: 6, rise: 6, ms: 360 })
        k.tint(s.c.hits![h].id, deep, 90)
      })
    }
  },
  /** The call to the hunt: an eye opened over the hunter, letters turning about it. */
  'hunt-call': (s) => {
    const k = s.kit
    const f = s.feet, me = s.me
    gather({ look: 'hex', sound: 'howl' })(s)
    gloom(s, f, 15, 900)
    k.sigil(f.x, f.y, { pattern: 'hunt', r: 15, look: UMBRA, ms: 800 })
    k.show('eye', me.x, me.y - 27, { look: 'hex', ms: 760, fade: 240, scale: 2 })
    orbit(s, 'rune', 'hex', 3, 760, 13)
    for (const m of s.c.on ?? []) {
      const p = k.chest(m.id, m.x, m.y)
      k.show('eye', p.x, p.y - 15, { look: 'hex', ms: 600, fade: 240, delay: 120 })
    }
  },
  /**
   * The hunter's own ground: the world a shade darker, the ground for cells round gone dark, and the five-pointed seal
   * drawn across it in one stroke of chain, link by link from point to point, a flame lit at each point it reaches;
   * the inner seal under the hunter, letters written on the ground it holds.
   */
  'hunters-sanctum': (s) => {
    const k = s.kit
    const f = s.feet
    const R = 54, RY = R * 0.55
    const point = (i: number): P => {
      const a = (i / 5) * PI * 2 - PI / 2
      return { x: f.x + Math.cos(a) * R, y: f.y + Math.sin(a) * RY }
    }
    k.dim(0.4, 1500, 0x0a0614)
    gather({ look: 'hex', sound: 'magic3', volume: 0.36 })(s)
    gloom(s, f, R + 6, 2700, UMBRA, 0, 0.8)
    k.sigil(f.x, f.y, { pattern: 'hex', r: 24, look: UMBRA, ms: 2500 })
    let t = 120
    for (let i = 0; i < 5; i++) {
      const from = point((i * 2) % 5), to = point((i * 2 + 2) % 5)
      const lit = t
      k.flame(from.x, from.y + 1, { look: 'hex', h: 15, ms: 2300 - lit, delay: lit })
      s.after(lit, () => k.sfx('hit3', 0.14, 0.8 + i * 0.08))
      t = chain(s, from, to, { t, per: 6, hold: 2200 - t, depth: GROUND + 0.5 })
    }
    s.after(t, () => {
      k.flash(k.look('hex').light, 0.12, 220)
      for (let i = 0; i < 5; i++) {
        const q = point(i)
        k.spray(q.x, q.y - 6, { look: 'hex', n: 6, angle: [-PI * 0.7, -PI * 0.3], speed: [30, 80], gravity: -20, life: [300, 600] })
      }
      k.shake(2.2, 260)
      k.sfx('toll', 0.34, 0.8)
    })
    s.landRest(t, 0, { size: 2, look: 'hex', sound: false })
    for (const m of s.c.made ?? []) {
      const p = s.cell(m)
      k.show('rune', p.x, p.y + 2, { look: 'hex', ms: 1100, fade: 300, delay: t + dist(p, f) * 4, depth: GROUND + 0.3 })
    }
  },
  /** (Hex Plague: a hexed foe felled, the hex leaps to everything near.) */
  'hex-plague:pass': (s) => {
    const k = s.kit
    const p = s.mid(s.c)
    k.puff(p.x, p.y, { look: UMBRA, tones: [3, 4, 5], n: 4, spread: 7, r: 7, rise: 8, ms: 460 })
    gloom(s, { x: p.x, y: p.y + 7 }, 10, 700)
    k.sfx('magic2', 0.3, 1.2)
    s.hits().forEach((h, i) => {
      const to = s.hitP(h)
      k.shot(p, to, { art: 'rune', look: 'hex', ms: 220, delay: i * 30, trail: true, arc: 8 })
      s.land(h, 220 + i * 30, { size: 1, look: 'hex', sound: false })
    })
  },

  // ------------------------------------------------------------------ more of each (2026-12-25)

  /** Sprung back out of reach, its shade left where it stood — and a blade thrown out of the leap, into the foe's own shadow: the shadow holds it. */
  backstep: (s) => {
    const k = s.kit
    const path = s.c.path ?? []
    const from = path.length > 1 ? { x: path[0].x * T + T / 2, y: (path[0].y + 1) * T } : undefined
    const LEAP = 170
    if (from) {
      shade(s, from, { ms: 420, alpha: 0.85 })
      gloom(s, from, 7, 460)
      smoke(s, { x: from.x, y: from.y - 4 }, 3, 5, 380, 5)
      k.fly(s.c.who, from, { ms: LEAP, arc: 9, trail: UMBRA, ease: 'Quad.easeOut' })
      k.sfx('hop', 0.3, 1.2)
      s.after(LEAP, () => k.spray(s.feet.x, s.feet.y, { look: 'earth', n: 4, angle: [-PI, 0], speed: [10, 40], gravity: 160, life: [160, 320], flat: true }))
    }
    const l = s.c.lines?.[0]
    if (!l) return
    const [lx, ly] = VEC[l.dir] ?? s.dv
    const row = s.mid(l)
    // thrown half way through the leap, from the air
    const THROW = from ? 70 : 0
    const start = from ? { x: (from.x + row.x) / 2 + lx * 6, y: (from.y - 9 + row.y) / 2 + ly * 6 - 6 } : { x: row.x + lx * 7, y: row.y + ly * 7 }
    const end = { x: row.x + lx * l.len * T, y: row.y + ly * l.len * T }
    const SPEED = 0.5
    const ms = dist(start, end) / SPEED
    s.after(THROW, () => (k.swing(s.c.who, s.c.dir), k.sfx('whoosh', 0.3, 1.4)))
    thrown(s, start, end, { ms, delay: THROW, spin: 40 })
    const hits = s.hits()
    for (const h of hits) {
      const t = THROW + Math.min(ms, dist(start, s.hitP(h)) / SPEED)
      s.land(h, t, { size: 1, look: 'steel', sound: 'stab' })
      s.after(t, () => pin(s, s.c.hits![h].id, s.hitP(h)))
    }
    if (!hits.length)
      s.after(THROW + ms, () => {
        k.show('shiv', end.x, end.y + 3, { look: 'steel', angle: deg(Math.atan2(ly, lx)) + 10, ms: 420, fade: 200 })
        k.spray(end.x, end.y + 4, { look: 'earth', n: 3, angle: [-PI, 0], speed: [10, 40], gravity: 160, life: [160, 300] })
      })
  },
  /** The blade goes into the wound that is there already, and is held — then torn out across it: everything in it comes at once, back along the blade. */
  rupture: (s) => {
    const k = s.kit
    const [dx, dy] = s.dv
    k.swing(s.c.who, s.c.dir)
    k.lunge(s.c.who, dx * 5, dy * 5)
    k.sfx('stab', 0.34, 0.9)
    const IN = 40, RIP = 200
    s.hits().forEach((h, i) => {
      const id = s.c.hits![h].id
      // (on one not bleeding: a plain cut)
      if ((s.c.hits![h].n ?? 0) !== 1) return s.land(h, IN + 20, { size: 1, look: 'blood', sound: false })
      const me = s.me
      const p0 = s.hitP(h)
      const a = Math.atan2(p0.y - me.y, p0.x - me.x)
      // in: a hair of steel from the hand into it, held; what is in the wound beads along the blade
      k.cut((me.x + p0.x) / 2 + Math.cos(a) * 5, (me.y + p0.y) / 2 + Math.sin(a) * 5, { dir: deg(a), len: Math.max(12, dist(me, p0) + 4), look: 'steel', hold: RIP - IN - 50, delay: IN })
      s.after(IN, () => (k.tint(id, k.look('gore').deep, 70), k.recoil(id, Math.cos(a) * 2, Math.sin(a) * 2)))
      for (let j = 0; j < 5; j++) k.show('drop', p0.x + rnd(-4, 4), p0.y + rnd(-3, 2), { look: 'gore', ms: 190, dy: 5, delay: IN + 20 + j * 26, fade: 60 })
      s.land(h, RIP, { bare: true })
      s.after(RIP, () => {
        const p = s.hitP(h)
        const across = deg(a) + 90 + rnd(-14, 14)
        k.cut(p.x, p.y, { dir: across, len: 48, look: 'gore', hold: 160 })
        k.cut(p.x, p.y, { dir: across - 28, len: 30, look: 'gore', hold: 110, delay: 30 })
        k.spray(p.x, p.y, { look: 'gore', n: 22, angle: [a + PI - 0.7, a + PI + 0.7], speed: [70, 230], gravity: 260, life: [280, 640], size: [1, 3], ramp: [2, 3, 4, 5], floor: 9 })
        k.spray(p.x, p.y, { look: 'gore', n: 10, speed: [30, 110], gravity: 280, life: [240, 500], ramp: [2, 3, 4, 5], floor: 9 })
        const ux = Math.cos(rad(across)), uy = Math.sin(rad(across))
        for (let j = -3; j <= 3; j++) k.show('drop', p.x + ux * j * 6 + rnd(-1, 1), p.y + uy * j * 6, { look: 'gore', ms: rnd(300, 460), dy: rnd(9, 15), delay: 40 + Math.abs(j) * 30, fade: 100, ease: 'Quad.easeIn' })
        k.decal(p.x - Math.cos(a) * 5, p.y + 8, { kind: 'stain', look: 'gore', r: 14, ms: 1700 })
        k.recoil(s.c.who, -dx * 4, -dy * 4)
        k.recoil(id, -Math.cos(a) * 4, -Math.sin(a) * 4)
        k.shake(2.2)
        if (i === 0) k.stop(46)
        k.sfx('slash2', 0.44, 0.75)
      })
    })
  },

  /** The ground two cells ahead goes dark and gives: a hand of the dead out of every cell of it, and on what stands there they shut. */
  'grasp-of-the-dead': (s) => {
    const k = s.kit
    const c = s.c.at ? s.cell(s.c.at) : s.cell(s.c)
    const g = { x: c.x, y: c.y + 2 }
    const R = 1.5 * T + 2
    const UP = 230
    gather({ look: 'necro', sound: 'spirit' })(s)
    k.swing(s.c.who, s.c.dir)
    gloom(s, g, R, 1500, 'necro', 0, 0.85)
    k.sigil(g.x, g.y, { pattern: 'grave', r: Math.round(R), look: 'necro', ms: 1400, delay: 40 })
    const struck = new Set((s.c.hits ?? []).map((h) => `${h.x},${h.y}`))
    for (const cell of s.c.cells ?? []) {
      if (struck.has(`${cell.x},${cell.y}`)) continue
      const p = s.cell(cell)
      reach(s, { x: p.x + rnd(-3, 3), y: p.y + rnd(3, 7) }, 90 + dist(p, c) * 4 + rnd(0, 60), 'necro', Math.random() < 0.5)
    }
    for (const h of s.hits()) {
      s.land(h, UP, { bare: true })
      grip(s, h, UP)
    }
    s.after(80, () => (k.sfx('quake', 0.3, 1.1), k.shake(1.6, 260)))
    s.after(UP, () => s.c.hits?.length && k.sfx('bone', 0.36, 0.8))
  },
  /**
   * The word, and the raised dead know it: each stands a moment gone bone-white and grave-green by turns, swelling — and
   * goes off, bones every way, its head thrown high, the grave's green rolled out low from where it stood.
   */
  'bone-burst': (s) => {
    const k = s.kit
    const r = ((s.c.radius ?? 1) + 0.5) * T
    const bone = k.look('steel').light, green = k.look('necro').main
    gather({ look: 'necro', sound: 'spirit' })(s)
    k.swing(s.c.who, s.c.dir)
    k.show('skull', s.me.x, s.me.y - 8, { look: 'necro', ms: 280, dy: -11, scale: 2, fade: 120 })
    ;(s.c.on ?? []).forEach((m, i) => {
      const t = 220 + i * 150
      const f = feetOf(m), p = { x: f.x, y: f.y - 8 }
      const root = { x: f.x, y: f.y + 2 }
      const beats = Math.max(2, Math.floor(t / 55))
      for (let j = 0; j < beats; j++) k.ghost(m.id, { color: j % 2 ? green : bone, at: root, alpha: 0.95, ms: 75, delay: j * 55, scale: 1 + (j / beats) * 0.3 })
      // a thread from the hand that spends it
      cord(s, { x: s.me.x, y: s.me.y - 6 }, p, 40, t - 60, 'necro', 0)
      s.after(t, () => {
        for (let j = 0; j < 9; j++) {
          const a = (j / 9) * PI * 2 + rnd(-0.2, 0.2), d = r * rnd(0.55, 1.05)
          const to = { x: p.x + Math.cos(a) * d, y: p.y + 6 + Math.sin(a) * d * 0.6 }
          const rib = j % 3 === 2
          k.shot(p, to, { art: rib ? 'needle' : 'bone', look: 'steel', ms: rnd(170, 260), arc: rnd(4, 12), spin: 36, trail: rib ? undefined : 3, onArrive: () => {
            k.show('bone', to.x, to.y, { look: 'steel', angle: rnd(0, 180), ms: 520, fade: 200, depth: GROUND + 0.6 })
            if (j % 2) k.decal(to.x, to.y + 1, { look: 'poison', kind: 'pool', r: 4, ms: 900 })
          } })
        }
        k.shot(p, { x: p.x + rnd(-10, 10), y: p.y + 5 }, { art: 'skull', look: 'necro', ms: 560, arc: 38 })
        // the grave's green: one ring run out along the ground as far as it reaches, its fire left standing round the rim
        k.ring(f.x, f.y, { r: Math.round(r), look: 'necro', ms: 300 })
        for (let j = 0; j < 5; j++) {
          const a = (j / 5) * PI * 2 + i
          k.flame(f.x + Math.cos(a) * r * 0.8, f.y + Math.sin(a) * r * 0.5, { look: 'necro', h: 8, ms: 420, delay: 90 + j * 20, depth: standing(f.y + Math.sin(a) * r * 0.5) })
        }
        k.spray(p.x, p.y, { look: 'necro', n: 10, speed: [50, 160], gravity: 160, life: [260, 560], size: [1, 3], floor: 10 })
        k.spray(p.x, p.y, { look: 'steel', n: 8, speed: [60, 190], gravity: 300, life: [240, 480], floor: 10 })
        k.decal(f.x, f.y, { look: 'necro', kind: 'scorch', r: Math.round(r * 0.7), ms: 1300, alpha: 0.7 })
        for (const side of [-1, 1]) k.flame(f.x + side * 6, f.y, { look: 'necro', h: 10, ms: 460, depth: standing(f.y) - 1 })
        k.shake(2)
        if (i === 0) k.stop(34)
        k.sfx('bone', 0.4, rnd(0.8, 1))
        k.sfx('boom', 0.26, 1.3)
      })
      for (const h of s.hits(i)) s.land(h, t + dist(s.hitP(h), p) / 0.5, { size: 1, look: 'poison', sound: false })
    })
    s.landRest(220, 40, { size: 1, look: 'poison', sound: false })
  },
  /**
   * A line of soul-fire thrown at the first and on from each to the next, hung between them; the soul of each is seen
   * over it a moment, and goes back down the line, foe to foe, to the one who holds its end — who drinks it.
   */
  'soul-siphon': (s) => {
    const k = s.kit
    const [dx, dy] = s.dv
    // (the show draws what its caster drinks: each soul come home)
    shadeMend.set(s, () => {})
    gather({ look: 'styx', sound: 'spirit' })(s)
    k.swing(s.c.who, s.c.dir)
    const hand = { x: s.me.x + dx * 5, y: s.me.y + dy * 4 - 2 }
    const pts: P[] = [hand]
    const cold = k.look('styx')
    const all = s.hits()
    let t = 60
    all.forEach((h, i) => {
      const to = s.hitP(h)
      const from = pts[pts.length - 1]
      const there = t + Math.max(60, dist(from, to) / 0.5)
      cord(s, from, to, t, 560 + (all.length - i) * 110)
      s.land(h, there, { bare: true })
      const id = s.c.hits![h].id
      const line = [...pts, to]
      s.after(there, () => {
        const p = s.hitP(h)
        k.tint(id, cold.deep, 110)
        k.show('skull', p.x, p.y - 4, { look: 'styx', ms: 260, dy: -8, scale: 2, fade: 100 })
        k.puff(p.x, p.y, { look: 'styx', tones: [3, 4, 5], r: 5, n: 2, spread: 4, rise: 7, ms: 380 })
        k.recoil(id, (from.x - p.x) / Math.max(1, dist(from, p)) * 3, (from.y - p.y) / Math.max(1, dist(from, p)) * 3)
        k.sfx('spirit', 0.18, 1.3 + i * 0.12)
        s.after(170, () =>
          back(s, line, line.length - 1, 'styx', () => {
            const m = s.me
            k.flame(m.x, m.y + 8, { look: 'styx', h: 10, ms: 260 })
            k.spray(m.x, m.y, { look: 'styx', n: 5, angle: [-PI * 0.8, -PI * 0.2], speed: [14, 40], gravity: -30, life: [260, 500] })
            k.tint(s.c.who, cold.light, 60)
            k.sfx('heal2', 0.18, 1.1 + i * 0.1)
          }),
        )
      })
      pts.push(to)
      t = there + 40
    })
  },

  /** One's own shadow peeled off the heel and stood up a few steps away, while the body goes down into the dark where it stands; what is near turns to look at the wrong one. */
  decoy: (s) => {
    const k = s.kit
    const r = home(s)
    const m = s.c.made?.[0]
    const dark = k.look(UMBRA)
    const OUT = 240
    k.sfx('wind', 0.3, 0.6)
    gloom(s, s.feet, 13, 900)
    // the body: down into its own shadow, and hardly there after
    k.hide(s.c.who, 220)
    shade(s, r, { ms: 280, dy: 10, alpha: 0.95 })
    smoke(s, s.me, 4, 8, 520)
    s.after(220, () => k.tint(s.c.who, dark.dark, 160))
    if (m) {
      const p = { x: m.x * T + T / 2, y: (m.y + 1) * T }
      if (m.id) k.hide(m.id, OUT)
      // the shadow: drawn out along the ground, likeness after likeness, to where it will stand
      for (let j = 0; j < 4; j++) shade(s, { x: r.x + ((p.x - r.x) * j) / 4, y: r.y + ((p.y - r.y) * j) / 4 }, { ms: 220, delay: j * (OUT / 4), alpha: 0.8, dx: (p.x - r.x) / 4, dy: (p.y - r.y) / 4 })
      for (let j = 1; j <= 3; j++) gloom(s, { x: r.x + ((p.x - r.x) * j) / 4, y: r.y + ((p.y - r.y) * j) / 4 }, 5, 420, UMBRA, j * 50)
      s.after(OUT, () => {
        gloom(s, p, 11, 1400)
        smoke(s, { x: p.x, y: p.y - 6 }, 4, 7, 520, 6)
        if (m.id) k.tint(m.id, dark.dark, 130)
        k.show('shade-moon', p.x + 9, p.y - 30, { look: 'steel', ms: 620, fade: 260, dy: -3, depth: standing(p.y) - 2 })
        k.sfx('shimmer', 0.24, 0.8)
      })
      // those near see it: an eye opened over each, turned its way
      s.hits().forEach((h, i) => {
        const t = OUT + 90 + i * 50
        s.land(h, t, { bare: true })
        s.after(t, () => {
          const q = s.hitP(h)
          const a = Math.atan2(p.y - 9 - q.y, p.x - q.x)
          k.show('eye', q.x, q.y - 15, { look: 'shadow', ms: 560, fade: 220, dy: -2 })
          k.cut(q.x + Math.cos(a) * 11, q.y + Math.sin(a) * 11, { dir: deg(a), len: 12, look: UMBRA, hold: 220 })
          if (i === 0) k.sfx('hit3', 0.12, 1.8)
        })
      })
    }
  },
  /**
   * Down into the dark and along the ground as a shadow, under everything in the way — and up again past them; then the
   * one cut it made on the way is seen, the whole length of it, and each it passed through bleeds.
   */
  'shadow-passage': (s) => {
    const k = s.kit
    const path = s.c.path ?? [s.c]
    const feet = path.map((c) => ({ x: c.x * T + T / 2, y: (c.y + 1) * T }))
    if (feet.length < 2) return s.landRest(0, 40, { size: 2, look: 'shadow' })
    const a = feet[0], b = feet[feet.length - 1]
    const MS = 180
    const ang = Math.atan2(b.y - a.y, b.x - a.x)
    const len = dist(a, b)
    const dark = k.look(UMBRA).dark
    k.sfx('whoosh', 0.32, 0.7)
    vanish(s, a)
    // the shadow on the ground: the way gone dark as it slides over, its likeness smeared along it
    const n = Math.max(3, Math.round(len / 9))
    for (let j = 0; j <= n; j++) k.decal(a.x + ((b.x - a.x) * j) / n, a.y + ((b.y - a.y) * j) / n, { kind: 'scorch', look: UMBRA, r: 11, ms: 460 - (j / n) * 100, delay: (j / n) * MS })
    for (let j = 0; j < 5; j++) k.ghost(s.c.who, { color: dark, at: { x: a.x + ((b.x - a.x) * j) / 5, y: a.y + ((b.y - a.y) * j) / 5 }, alpha: 0.8, ms: 190, delay: (j / 5) * MS, dx: (b.x - a.x) / 4, dy: (b.y - a.y) / 4 })
    k.rise(s.c.who, { look: UMBRA, ms: 140, delay: MS, tint: false })
    s.after(MS, () => (gloom(s, b, 11, 700), smoke(s, { x: b.x, y: b.y - 6 }, 3, 5, 380, 6)))
    // each it goes under: a flicker across it, no more
    for (const h of s.hits()) {
      const p = s.hitP(h)
      const q = Math.max(0, Math.min(1, ((p.x - a.x) * (b.x - a.x) + (p.y + 9 - a.y) * (b.y - a.y)) / Math.max(1, len * len)))
      k.cut(p.x, p.y, { dir: deg(ang), len: 18, look: UMBRA, hold: 20, delay: q * MS })
    }
    // … and it all comes due at once
    const DUE = MS + 170
    s.after(DUE - 50, () => {
      k.cut((a.x + b.x) / 2, (a.y + b.y) / 2 - 9, { dir: deg(ang), len: len + 28, look: 'steel', hold: 140 })
      k.sfx('sword', 0.4, 1.4)
    })
    for (const h of s.hits()) {
      s.land(h, DUE, { bare: true })
      s.after(DUE, () => bleedOut(s, h, ang, 2))
    }
    s.after(DUE, () => {
      if (!s.c.hits?.length) return
      k.shake(1.8)
      k.stop(30)
      k.sfx('slash2', 0.36, 0.9)
    })
  },
  /** The ground about the dancer goes dark and its shades step out to the corners: for two seconds they cut across it from every side. */
  'phantom-flurry': (s) => {
    const k = s.kit
    const r = home(s)
    const LAST = ((s.c.count ?? 6) - 1) * 300 + 500
    k.dim(0.3, LAST - 300, 0x040208)
    gather({ look: 'shadow', sound: 'whoosh' })(s)
    gloom(s, s.feet, 1.5 * T + 6, LAST, UMBRA, 0, 0.8)
    for (const [cx, cy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) shade(s, r, { ms: 380, alpha: 0.8, dx: cx * 22, dy: cy * 12 })
    k.hop(s.c.who, 3, 200)
  },
  'phantom-flurry:volley': (s) => {
    const k = s.kit
    const n = s.c.n ?? 0
    const last = (s.c.count ?? 2) <= 1
    const c = s.c.at ? s.cell(s.c.at) : s.cell(s.c)
    const mid = { x: c.x, y: c.y - 3 }
    const R = 1.5 * T
    const dark = k.look(UMBRA).dark
    // two shades this beat on opposite rims, a step round from the last beat's: each comes in across the ground between them
    const a0 = n * 1.05 + 0.4
    for (const [j, a] of [a0, a0 + PI].entries()) {
      const at = { x: c.x + Math.cos(a) * (R + 7), y: c.y + T / 2 + Math.sin(a) * (R + 7) * 0.6 }
      k.ghost(s.c.who, { color: dark, at, ms: 320, alpha: 0.9, dx: -Math.cos(a) * 16, dy: -Math.sin(a) * 9, delay: j * 40 })
      k.puff(at.x, at.y - 8, { look: UMBRA, tones: [3, 4, 5], r: 5, rise: 5, ms: 300, delay: j * 40 })
    }
    const ang = deg(Math.atan2(Math.sin(a0) * 0.6, Math.cos(a0)))
    k.cut(mid.x, mid.y, { dir: ang, len: R * 2 + 16, look: UMBRA, hold: last ? 130 : 40 })
    k.cut(mid.x, mid.y, { dir: ang + 64, len: R * 2, look: UMBRA, hold: last ? 110 : 30, delay: 45 })
    k.hide(s.c.who, 50)
    k.sfx('whoosh', 0.2, 1.5 + (n % 3) * 0.15)
    for (const h of s.hits()) {
      const t = 50 + rnd(0, 60)
      if (last) {
        s.land(h, 110, { size: 2, look: 'shadow', sound: false })
        continue
      }
      s.land(h, t, { bare: true })
      s.after(t, () => {
        const p = s.hitP(h)
        const d = ang + (n % 2 ? 90 : 0) + rnd(-30, 30)
        k.cut(p.x, p.y, { dir: d, len: 20, look: UMBRA, hold: 40 })
        k.spray(p.x, p.y, { look: 'gore', n: 3, angle: [rad(d) - 0.5, rad(d) + 0.5], speed: [50, 120], gravity: 240, life: [180, 340], ramp: [2, 3, 4, 5] })
        k.sfx('stab', 0.2, rnd(1, 1.3))
      })
    }
    if (last)
      s.after(110, () => {
        smoke(s, { x: c.x, y: c.y + 2 }, 6, R, 520, 6)
        k.shake(1.8)
        k.sfx('slash2', 0.4, 0.9)
      })
  },

  /**
   * A barbed head thrown on a chain, the chain paid out behind it link by link; it bites, the chain goes taut — and the
   * hunter hauls: the caught one dragged across the ground to its feet, the links taken in as it comes, and wound about it there.
   */
  'demon-hook': (s) => {
    const k = s.kit
    const [dx, dy] = s.dv
    const l = s.c.lines?.[0]
    if (!l) return
    const [lx, ly] = VEC[l.dir] ?? s.dv
    const h = s.hits()[0] as number | undefined
    const mv = h !== undefined ? s.c.moves?.find((m) => m.id === s.c.hits![h].id) : undefined
    const hand = { x: s.me.x + dx * 6, y: s.me.y + dy * 5 - 1 }
    const row = s.mid(l)
    // where the head bites: the struck one where it stood; else the end of the throw
    const bite = h !== undefined ? s.mid(s.c.hits![h]) : { x: row.x + lx * l.len * T, y: row.y + ly * l.len * T }
    const far = Math.max(8, dist(hand, bite))
    const OUT = Math.max(90, far / 0.6)
    const ang = Math.atan2(bite.y - hand.y, bite.x - hand.x)
    gather({ look: 'hex', sound: false })(s)
    k.swing(s.c.who, s.c.dir)
    k.sfx('whoosh', 0.3, 1.1)
    k.shot(hand, bite, { art: 'shade-hook', look: 'steel', ms: OUT })
    const N = Math.max(3, Math.round(far / 5))
    const at = (q: number): P => ({ x: hand.x + (bite.x - hand.x) * q, y: hand.y + (bite.y - hand.y) * q })
    /** Link `i`, laid as the head passes it, taken in so long after it was laid. */
    const link = (i: number, gone: number) => {
      const q = (i + 0.5) / N
      const p = at(q)
      k.show(i % 2 ? 'linkbar' : 'link', p.x, p.y, { look: 'hex', angle: deg(ang), delay: q * OUT, ms: Math.max(40, gone - q * OUT), fade: 40 })
    }
    if (h === undefined) {
      // nothing caught: the chain runs out and is drawn in again, the far links first
      for (let i = 0; i < N; i++) link(i, OUT + 60 + ((N - i) / N) * 170)
      s.after(OUT, () => (k.spray(bite.x, bite.y + 6, { look: 'earth', n: 4, angle: [-PI, 0], speed: [20, 60], gravity: 200, life: [160, 320] }), k.sfx('hit3', 0.14, 1.4)))
      return
    }
    const id = s.c.hits![h].id
    const HAUL = mv ? OUT + 340 : OUT + 120
    // where the caught one ends, along the chain (1 the bite, 0 the hand)
    const stop = mv ? Math.min(1, dist(hand, s.mid({ x: mv.tx, y: mv.ty })) / far) : 1
    for (let i = 0; i < N; i++) {
      const q = (i + 0.5) / N
      // (the caught one's way is eased hard in: it stands, then comes all at once — a link is taken in as it passes)
      const gone = q <= stop ? HAUL + 200 : HAUL * Math.cbrt((1 - q) / Math.max(0.001, 1 - stop))
      link(i, Math.max(OUT + 50, gone))
    }
    // it bites
    s.after(OUT, () => {
      k.cut(bite.x, bite.y, { dir: deg(ang) + 90, len: 18, look: 'hex', hold: 70 })
      k.spray(bite.x, bite.y, { look: 'hex', n: 7, angle: [ang + PI - 0.8, ang + PI + 0.8], speed: [40, 120], life: [160, 320], drag: 3 })
      k.tint(id, k.look('hex').deep, 90)
      // taut: one hair down the whole chain
      k.cut((hand.x + bite.x) / 2, (hand.y + bite.y) / 2, { dir: deg(ang), len: far, look: 'hex', hold: 50 })
      k.shake(0.8)
      k.sfx('hit3', 0.34, 0.8)
    })
    if (mv) {
      const start = { x: mv.x * T + T / 2, y: (mv.y + 1) * T }
      k.fly(id, start, { ms: HAUL, ease: 'Cubic.easeIn' })
      s.after(HAUL * 0.6, () => {
        k.recoil(s.c.who, -dx * 4, -dy * 4)
        k.sfx('whoosh', 0.34, 0.75)
      })
      // the ground it is dragged over
      for (const q of [0.75, 0.5, 0.25]) {
        const p = { x: start.x + (mv.tx * T + T / 2 - start.x) * (1 - q), y: start.y + ((mv.ty + 1) * T - start.y) * (1 - q) }
        s.after(HAUL * Math.cbrt(1 - q), () => (k.puff(p.x, p.y - 2, { look: 'earth', r: 5, n: 2, spread: 4, rise: 4, ms: 320 }), k.decal(p.x, p.y, { look: 'earth', kind: 'scar', r: 8, ms: 500, angle: Math.abs(lx) ? 0 : 90 })))
      }
    }
    s.land(h, HAUL - 20, { bare: true })
    s.after(HAUL, () => {
      const p = s.hitP(h)
      bind(s, p)
      k.spray(p.x, p.y + 7, { look: 'earth', n: 8, angle: [-PI * 0.9, -PI * 0.1], speed: [30, 90], gravity: 240, life: [220, 440], floor: 2 })
      k.spray(p.x, p.y, { look: 'hex', n: 6, speed: [30, 90], life: [180, 360], drag: 3 })
      k.shake(1.6)
      k.stop(30)
      k.sfx('thud', 0.36, 0.9)
    })
  },
  /**
   * The word of unbinding, thrown as a letter at each of the hexed: the hex over it is seen whole, cracks — and goes off,
   * its letters every way; and what was riding the body is driven out of it, wailing, and thins to nothing.
   */
  exorcise: (s) => {
    const k = s.kit
    const me = s.me
    const up = { x: me.x, y: me.y - 17 }
    const hex = k.look('hex')
    gather({ look: 'hex', sound: 'magic2' })(s)
    k.show('rune', up.x, up.y, { look: 'hex', ms: 220, scale: 2, fade: 60 })
    s.hits().forEach((h, i) => {
      const id = s.c.hits![h].id
      const p0 = s.hitP(h)
      const sent = 70 + i * 70
      const seen = sent + 150
      const t = seen + 150
      k.shot(up, { x: p0.x, y: p0.y - 15 }, { art: 'rune', look: 'hex', ms: 150, delay: sent, trail: 5 })
      // the hex seen whole over it, shaking; a crack run through it
      for (let j = 0; j < 3; j++) k.show('shade-seal', p0.x + (j % 2 ? 1 : -1), p0.y - 15, { look: 'hex', ms: 50, delay: seen + j * 50, fade: 5 })
      k.cut(p0.x, p0.y - 15, { dir: 62, len: 20, look: 'steel', hold: 60, delay: seen + 70 })
      s.after(seen, () => k.tint(id, hex.deep, 150))
      s.land(h, t, { bare: true })
      s.after(t, () => {
        const p = s.hitP(h)
        const top = { x: p.x, y: p.y - 15 }
        for (let j = 0; j < 7; j++) {
          const a = (j / 7) * PI * 2 + rnd(-0.3, 0.3), d = rnd(16, 28)
          k.shot(top, { x: top.x + Math.cos(a) * d, y: top.y + Math.sin(a) * d * 0.8 + 6 }, { art: 'rune', look: 'hex', ms: rnd(180, 280), spin: 24, arc: 5 })
        }
        k.spray(top.x, top.y, { look: 'hex', n: 16, speed: [50, 170], life: [220, 480], drag: 2.4 })
        // what rode it, driven out
        k.show('shade-wail', p.x, p.y - 6, { look: 'hex', ms: 620, dy: -26, scale: 2, grow: 1.5, fade: 320, ease: 'Sine.easeOut' })
        for (let j = 0; j < 4; j++) k.puff(p.x + rnd(-3, 3), p.y - 4 - j * 5, { look: UMBRA, tones: [3, 4, 5], r: 5, rise: 9, ms: 420, delay: j * 50 })
        gloom(s, { x: p.x, y: p.y + 8 }, 11, 800)
        k.ghost(id, { color: hex.main, alpha: 0.6, dy: -10, ms: 320, scale: 1.1 })
        k.recoil(id, 0, 2)
        k.shake(1.8)
        if (i === 0) k.stop(32)
        k.sfx('magic3', 0.36, 1.1)
        k.sfx('boom', 0.2, 1.5)
      })
    })
  },
  /**
   * The world a shade darker and the way ahead gone black: the host comes down it in files, wave after wave of wailing
   * faces, the dark drawn after each — through everything standing there, and what it goes through is left written on.
   */
  'wailing-host': (s) => {
    const k = s.kit
    const [dx, dy] = s.dv
    const range = s.c.range ?? 5
    const f = s.feet, me = s.me
    const SPEED = 0.34, WIND = 190
    const far = (range + 0.8) * T
    const hex = k.look('hex')
    k.dim(0.42, WIND + far / SPEED + 260, 0x0a0614)
    gather({ look: 'hex', sound: 'spirit', volume: 0.6 })(s)
    k.swing(s.c.who, s.c.dir)
    k.sfx('howl', 0.34, 0.45)
    gloom(s, f, 18, 1100)
    for (let i = 1; i <= range; i++) {
      const p = s.cell({ x: s.c.x + dx * i, y: s.c.y + dy * i })
      gloom(s, { x: p.x, y: p.y + 2 }, 26, 760 + (range - i) * 40, UMBRA, WIND * 0.4 + i * 26, 0.8)
      for (const o of [-1, 0, 1]) k.puff(p.x + dy * o * T + rnd(-4, 4), p.y + dx * o * T, { look: UMBRA, tones: [3, 4, 5], r: 6, rise: 5, ms: 420, delay: WIND + (i * T) / SPEED })
    }
    const ms = (far + 8) / SPEED
    for (let wv = 0; wv < 4; wv++)
      for (const o of [-1, 0, 1]) {
        const off = o * T + rnd(-4, 4)
        const from = { x: me.x - dx * 8 + dy * off, y: me.y - dy * 8 + dx * off - 4 }
        const go = { dx: dx * (far + 8), dy: dy * (far + 8) }
        const t = WIND + wv * 85 + Math.abs(o) * 30 + rnd(0, 30)
        const lead = wv === 0 && o === 0
        const scale = lead ? 3 : wv % 2 ? 1 : 2
        for (const lag of [30, 60]) k.show('wake', from.x, from.y, { look: UMBRA, angle: s.deg, ms, ...go, delay: t + lag, fade: 200, scale: lead ? 2 : 1, ease: 'Linear', depth: AIR - 1 })
        k.show('shade-wail', from.x, from.y, { look: 'hex', ms, ...go, delay: t, fade: 170, scale, grow: 1.15, ease: 'Linear' })
      }
    s.after(WIND, () => (k.shake(2.4, 420), k.sfx('spirit', 0.4, 0.7)))
    for (const h of s.hits()) {
      const p0 = s.hitP(h)
      const along = Math.abs((p0.x - me.x) * dx + (p0.y - me.y) * dy)
      const t = WIND + along / SPEED
      const id = s.c.hits![h].id
      s.land(h, t, { bare: true })
      s.after(t, () => {
        const p = s.hitP(h)
        k.tint(id, hex.deep, 110)
        // what was in it knocked a step out of it, the way the host went
        k.ghost(id, { color: hex.main, alpha: 0.65, dx: dx * 11, dy: dy * 11 - 3, ms: 380 })
        k.recoil(id, dx * 3, dy * 3)
        k.puff(p.x, p.y, { look: UMBRA, tones: [3, 4, 5], r: 6, n: 2, spread: 4, rise: 7, ms: 380 })
        k.show('shade-seal', p.x, p.y - 17, { look: 'hex', ms: 800, fade: 320, delay: 90 })
        k.sfx('hit3', 0.2, rnd(0.7, 0.9))
      })
    }
  },

  // ------------------------------------------------------------------ the ordinary blow (docs/skill-shows.md §7)

  /**
   * A hair across what is struck, from one hand and then the other, the body gone a step before its shade; every third
   * blow both at once, crossed. A path's own on top: a Shadowdancer's silver edge and smoke, the wisp a Necromancer
   * tears out of the struck (an ember, once hell's), a Demon Hunter's letter and broken link.
   */
  'attack:assassin': (s) => {
    const k = s.kit
    const [dx, dy] = s.dv
    const n = beatOf(s.c.who)
    const third = n % 3 === 2
    const side = n % 2 ? 1 : -1
    const way = s.look === 'necro' || s.look === 'hell' || s.look === 'hex' ? s.look : s.c.element ? 'element' : 'moon'
    const ink = way === 'necro' || way === 'hell' ? way : way === 'element' ? s.look : UMBRA
    const dark = k.look(UMBRA)
    /** What the path leaves on one struck. */
    const leave = (p: P, heavy: boolean) => {
      if (way === 'moon') {
        k.puff(p.x, p.y + 2, { look: UMBRA, tones: [3, 4, 5], r: 4, rise: 5, ms: 260 })
        k.spray(p.x, p.y, { look: 'gore', n: heavy ? 5 : 2, speed: [30, 90], gravity: 300, life: [200, 380], ramp: [2, 3, 4, 5], floor: 8 })
        k.show('shade-moon', p.x + dx * 3, p.y - 2 + dy * 3, { look: 'steel', ms: heavy ? 220 : 150, fade: 90, angle: s.deg + 180, scale: heavy ? 2 : 1, grow: 1.3 })
      } else if (way === 'necro') {
        k.show(heavy ? 'skull' : 'shade-wisp', p.x, p.y - 2, { look: 'necro', ms: heavy ? 340 : 280, dx: -dx * 9, dy: -dy * 7 - 9, fade: 130, scale: heavy ? 1 : 2 })
        k.spray(p.x, p.y, { look: 'necro', n: heavy ? 5 : 3, angle: [-PI * 0.85, -PI * 0.15], speed: [16, 50], gravity: -40, life: [220, 420] })
      } else if (way === 'hell') {
        k.spray(p.x, p.y, { look: 'hell', n: heavy ? 7 : 4, speed: [40, 120], gravity: 220, life: [200, 400], floor: 8 })
        if (heavy) k.flame(p.x, p.y + 7, { look: 'hell', h: 9, ms: 240 })
      } else if (way === 'hex') {
        k.show('rune', p.x, p.y - 3, { look: 'hex', ms: 190, fade: 90, dy: -4, scale: heavy ? 2 : 1 })
        k.spray(p.x, p.y, { look: 'hex', n: heavy ? 5 : 2, speed: [30, 90], life: [160, 320], drag: 3 })
        for (const w of heavy ? [-1, 1] : [n % 2 ? 1 : -1]) k.show('link', p.x, p.y + 1, { look: 'hex', ms: 240, fade: 110, dx: w * 10, dy: 5, turn: w * 120, angle: s.deg })
      } else k.spray(p.x, p.y, { look: s.look, n: heavy ? 6 : 3, speed: [30, 100], gravity: 120, life: [200, 380] })
    }
    k.swing(s.c.who, s.c.dir)
    k.ghost(s.c.who, { color: dark.dark, alpha: 0.45, dx: -dx * 6, dy: -dy * 6, ms: 170 })
    if (s.c.lines?.length) return loosed(s, s.c.missile === 'arrow' ? 'arrow' : s.c.missile || !s.c.element ? 'shiv' : 'orb', ink === UMBRA ? 'steel' : ink, (p) => (k.sfx('stab', 0.2, rnd(1, 1.25)), leave(p, third)))
    k.lunge(s.c.who, dx * (third ? 4 : 2.5), dy * (third ? 4 : 2.5))
    if (third) k.tint(s.c.who, dark.deep, 45)
    const hits = s.hits()
    const LAND = third ? 70 : 50
    const stroke = (q: P) => {
      // (struck up the map, it is drawn a little higher: clear of the striker's own head)
      const p = { x: q.x, y: q.y + (dy < 0 ? -5 : 0) }
      const d = s.deg + 90 + side * 35
      k.cut(p.x, p.y, { dir: d, len: third ? 30 : 24, look: ink, hold: third ? 80 : 60 })
      if (third) k.cut(p.x, p.y, { dir: s.deg + 90 - side * 35, len: 30, look: ink, hold: 60, delay: 40 })
      // (a Shadowdancer's edge: silver along the hair)
      if (way === 'moon') k.cut(p.x + dx, p.y + dy, { dir: d, len: third ? 15 : 12, look: 'steel', hold: 40, delay: 20 })
    }
    if (!hits.length) {
      stroke(ahead(s))
      return k.sfx('whoosh', 0.12, 1.7)
    }
    for (const h of hits) {
      stroke(s.hitP(h))
      s.land(h, LAND, { bare: true })
      s.after(LAND, () => leave(s.hitP(h), third))
    }
    s.after(LAND, () => {
      k.sfx(third ? 'slash2' : 'stab', third ? 0.26 : 0.2, rnd(1, 1.25))
      if (third) (k.shake(0.5), k.stop(14))
    })
  },
  /** One of the raised dead: its claws, three scratches of bone, the grave's green off them. */
  'attack:skeleton': (s) => {
    const k = s.kit
    k.swing(s.c.who, s.c.dir)
    const hits = s.hits()
    const claw = (p: P) => {
      const a = rad(s.deg + 90 + rnd(-25, 25))
      const nx = -Math.sin(a), ny = Math.cos(a)
      for (let i = -1; i <= 1; i++) k.cut(p.x + nx * i * 3.5, p.y + ny * i * 3.5, { dir: deg(a), len: 13 - Math.abs(i) * 3, look: 'steel', hold: 40, delay: (i + 1) * 16 })
    }
    if (!hits.length) return (claw(ahead(s)), k.sfx('whoosh', 0.1, 1.5))
    for (const h of hits) {
      claw(s.hitP(h))
      s.land(h, 60, { bare: true })
      s.after(60, () => k.spray(s.hitP(h).x, s.hitP(h).y, { look: 'necro', n: 4, angle: [-PI * 0.85, -PI * 0.15], speed: [16, 50], gravity: -30, life: [220, 420] }))
    }
    s.after(60, () => k.sfx('bone', 0.18, rnd(1.1, 1.3)))
  },
  /** A guard of hell: one heavy cleave, hell's fire along its edge; the ground it ends on scorched a moment. */
  'attack:hell_guard': (s) => {
    const k = s.kit
    const [dx, dy] = s.dv
    k.swing(s.c.who, s.c.dir)
    const me = s.me
    const at = { x: me.x + dx * 10, y: me.y + dy * 10 }
    k.slash(at.x, at.y, { look: 'hell', r: 19, span: 170, dir: s.deg, flip: beatOf(s.c.who) % 2 === 1, depth: dy < 0 ? standing(me.y) - 2 : AIR })
    k.sfx('cleave', 0.26, 0.8)
    const end = ahead(s)
    s.after(80, () => {
      k.spray(end.x, end.y + 4, { look: 'hell', n: 6, angle: [-PI * 0.9, -PI * 0.1], speed: [40, 120], gravity: 240, life: [200, 400], floor: 3 })
      k.flame(end.x, end.y + 8, { look: 'hell', h: 9, ms: 260 })
      k.shake(0.6)
    })
    for (const h of s.hits()) s.land(h, 80, { bare: true })
  },
  /** A shadow double: the dancer's own two hairs crossed, in shadow alone — no steel in it, nothing falls from it. */
  'attack:phantom': (s) => {
    const k = s.kit
    const [dx, dy] = s.dv
    k.swing(s.c.who, s.c.dir)
    k.ghost(s.c.who, { color: k.look(UMBRA).dark, alpha: 0.5, dx: -dx * 6, dy: -dy * 6, ms: 170 })
    const hits = s.hits()
    const cross = (p: P) => {
      const d = rnd(28, 46)
      k.cut(p.x, p.y, { dir: s.deg + 90 + d, len: 18, look: UMBRA, hold: 40 })
      k.cut(p.x, p.y, { dir: s.deg + 90 - d, len: 18, look: UMBRA, hold: 30, delay: 35 })
    }
    if (!hits.length) return (cross(ahead(s)), k.sfx('whoosh', 0.1, 1.9))
    for (const h of hits) {
      cross(s.hitP(h))
      s.land(h, 55, { bare: true })
      s.after(55, () => k.puff(s.hitP(h).x, s.hitP(h).y + 2, { look: UMBRA, tones: [3, 4, 5], r: 4, rise: 5, ms: 260 }))
    }
    s.after(55, () => k.sfx('stab', 0.16, rnd(1.3, 1.5)))
  },
}
