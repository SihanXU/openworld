// The mage's shows (docs/skill-shows.md §5, its hand §6): every cast is drawn before it is let go — a circle with
// letters runs round under the feet as the spell is gathered, a second where a spell will come up out of the ground, a
// third stood in the air before the staff for what is loosed — and then the element comes as its own matter, large:
// the Cryomancer's crystals, hoarfrost and driven snow; the Pyromancer's standing flame, embers and scorched ground;
// the Stormcaller's forked bolts out of a sky that answers. A channel, then the burst.

import { AIR, GROUND, all, aura, blast, defineArt, fall, loose, standing, type Pow, type Show, type Stage } from '@openworld/runtime/src/render/fx/shows.ts'
import type { P } from '@openworld/runtime/src/render/fx/kit.ts'
import { T, onHits, pick, rnd } from './parts.ts'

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
// (2026-12-25) what the ordinary blow throws — a mote of the arcane, an ember —, a comet of ice, a plate of a barrier
defineArt('mage-mote', ['..3..', '.323.', '32123', '.323.', '..3..'])
defineArt('mage-ember', comet(9, 2))
defineArt('mage-comet', comet(27, 6))
defineArt('mage-plate', ['..212..', '.21112.', '2111223', '2112233', '2122333', '2122334', '2223334', '.223344', '.23344.', '..344..'])
/**
 * A bird of fire seen from above, flying to the right — so it reads turned to any facing: its wings `spread` (1 wide
 * open, less swept back: two of them are its wingbeat), their trailing edge cut into feathers, three feathers of a tail.
 */
const phoenix = (spread: number): string[] => {
  const L = 36, half = 19
  const tip = Math.round(half * (0.55 + 0.45 * spread))
  return Array.from({ length: half * 2 + 1 }, (_, y) =>
    Array.from({ length: L }, (_, x) => {
      const d = Math.abs(y - half)
      if (Math.hypot(x - 29, d) <= 2.3) return d < 1 ? '1' : '2'
      if (d === 0 && x >= 31 && x <= 33) return '2'
      if (((x - 22) / 7) ** 2 + (d / 2.6) ** 2 <= 1) return d < 1.2 ? '1' : '2'
      if (d >= 2 && d <= tip) {
        const k = (d - 2) / Math.max(1, tip - 2)
        const lead = 26 - Math.pow(k, 1.25) * (9 + (1 - spread) * 9)
        const chord = 9 * (1 - k * 0.72)
        const e = (lead - x) / Math.max(1, chord)
        if (x <= lead && x >= lead - chord - (d % 3 === 0 ? 2 : 0)) return e < 0.22 ? '2' : e < 0.6 ? '3' : '4'
      }
      if (x < 16) {
        const back = (16 - x) / 16
        if (d <= 1.3 - back * 0.4) return back < 0.4 ? '2' : back < 0.75 ? '3' : '4'
        if (x >= 3 && x < 15 && Math.abs(d - back * 6.5) <= 0.8) return back < 0.5 ? '3' : '4'
      }
      return '.'
    }).join(''),
  )
}
defineArt('mage-phoenix-a', phoenix(1))
defineArt('mage-phoenix-b', phoenix(0.55))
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

// ---------------------------------------------------------------------- the circles (the mage's hand)

/** The figure a circle of an element is drawn in. */
const fig = (look: string): string => (look === 'fire' || look === 'frost' || look === 'storm' ? look : 'arcane')

/**
 * The cast drawn before it is let go: a circle under the caster's feet in the element's figure — its line run round as
 * the spell is gathered, gone out hot as it is loosed, `ms` from now — and what the spell is made of drawn up off its
 * rim into the staff.
 */
const channel = (s: Stage, look: string, ms: number, r = 19, motes = 6): void => {
  const k = s.kit
  const f = s.feet, tip = staff(s)
  const draw = Math.min(150, ms * 0.55)
  k.circle(f.x, f.y, { pattern: fig(look), r, look, draw, ms: Math.max(40, ms - draw), letters: Math.round(r / 7) })
  for (let i = 0; i < motes; i++) {
    const a = rnd(0, PI * 2)
    k.shot({ x: f.x + Math.cos(a) * r * 0.9, y: f.y + Math.sin(a) * r * 0.45 }, tip, { art: 'needle', look, ms: Math.max(90, ms * rnd(0.5, 0.9)), delay: (i / motes) * ms * 0.4, scale: 0.5, ease: 'Quad.easeIn' })
  }
}
/**
 * A circle stood in the air (before the staff, over a mark, about a body): its line closed by `t`, standing `hold`
 * more, then gone out hot. One stood beyond the caster or about it is drawn behind the body: it never hides who casts.
 */
const airCircle = (s: Stage, at: P, look: string, r: number, t: number, hold = 0, letters = 0): void => {
  const draw = Math.min(110, Math.max(50, t))
  const beyond = Math.abs(at.x - s.me.x) < 10 && at.y < s.me.y + 1 && at.y > s.me.y - 30
  s.kit.circle(at.x, at.y, { pattern: fig(look), r, look, upright: true, draw, ms: Math.max(30, hold), delay: Math.max(0, t - draw), letters, ...(beyond && { depth: standing(s.feet.y) - 0.5 }) })
}
/**
 * The circle a spell comes up out of, drawn on the ground where it will: its line run round as the spell is cast,
 * standing till the spell lands there (`ms` from now), gone out hot as it does. (No wider than a texture will hold.)
 */
const seal = (s: Stage, p: P, look: string, r: number, ms: number, delay = 0): void => {
  const span = Math.max(80, ms - delay)
  const draw = Math.min(280, span * 0.6)
  s.kit.circle(p.x, p.y, { pattern: fig(look), r: Math.min(66, Math.round(r)), look, draw, ms: Math.max(40, span - draw), delay })
}
/** A circle that stands on the ground for as long as what it holds lasts, letters going up off it the while. */
const field = (s: Stage, p: P, look: string, r: number, life: number, delay = 0): void =>
  s.kit.circle(p.x, p.y, { pattern: fig(look), r: Math.min(66, Math.round(r)), look, draw: 260, ms: life, delay, letters: Math.round(life / 240) })

// ---------------------------------------------------------------------- what an element leaves on one it struck
// (the blow itself is the hand's: flame, shards, forked sparks thrown up where it lands — hands.ts `matter`)

/** One struck by cold: lit pale a moment, flakes let go of it. */
const chill = (s: Stage, p: P, h: number, big = false): void => {
  const k = s.kit
  k.tint(s.c.hits?.[h]?.id, 0xc8f0ff, big ? 190 : 120)
  for (let i = 0; i < (big ? 4 : 2); i++) k.show('snow', p.x + rnd(-7, 7), p.y - rnd(2, 10), { look: 'frost', ms: rnd(420, 700), dy: -rnd(6, 12), dx: rnd(-5, 5), turn: 120, fade: 200, delay: i * 50 })
}
/** One struck by fire: lit a moment, a flame left on it burning after the burst has gone. */
const sear = (s: Stage, p: P, h = 12): void => {
  s.kit.flame(p.x, p.y + 9, { look: 'fire', h, ms: 760, delay: 120 })
  s.kit.spray(p.x, p.y, { look: 'fire', n: 3, angle: [-PI * 0.7, -PI * 0.3], speed: [20, 60], gravity: -40, life: [400, 800], delay: 200 })
}
/** One struck by lightning: a sign of it over its head, arcs thrown off it along the ground. */
const shock = (s: Stage, p: P, arcs = 1): void => {
  const k = s.kit
  k.show('zap', p.x + rnd(-3, 3), p.y - 13, { look: 'storm', ms: 380, dy: -5, fade: 160 })
  for (let j = 0; j < arcs; j++) {
    const a = rnd(0, PI * 2)
    k.bolt(p, { x: p.x + Math.cos(a) * 11, y: p.y + 6 + Math.sin(a) * 5 }, { look: 'storm', forks: 0, w: 1, ms: 130, delay: j * 50, jag: 3 })
  }
}

/** Snow driven flat across a place by a wind not otherwise seen: a flake flown fast, what it sheds strung out behind it. */
const driven = (s: Stage, q: P, delay = 0): void => {
  const len = rnd(26, 44), fall = rnd(4, 12)
  s.kit.shot({ x: q.x - len / 2, y: q.y - fall / 2 }, { x: q.x + len / 2, y: q.y + fall / 2 }, { art: 'snow', look: 'frost', ms: rnd(170, 260), delay, trail: 3, spin: 16, scale: pick([0.6, 1]) })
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

// ---------------------------------------------------------------------- pictures drawn as they go
// What no strip holds — a torrent that turns with who pours it, a ball that rolls, a rod that walks with its foe, a
// leash to a body being dragged: one Graphics drawn again every frame in whole pixels, on the tweens' clock (so a held
// frame holds it too).

type Gfx = ReturnType<Stage['kit']['scene']['add']['graphics']>
type Img = ReturnType<Stage['kit']['scene']['add']['image']>
type Tones = ReturnType<Stage['kit']['look']>

/** A picture drawn again every frame — `t` ms since it began, `dt` since the last — till `draw` says it is done (false). */
const live = (s: Stage, depth: number, draw: (g: Gfx, t: number, dt: number) => boolean | void, max = 30000): Gfx => {
  const sc = s.kit.scene
  const g = sc.add.graphics().setDepth(depth)
  const at = { t: 0 }
  let last = 0
  const tw = sc.tweens.add({
    targets: at,
    t: max,
    duration: max,
    onUpdate: () => {
      if (!g.active) return void tw.stop()
      const dt = at.t - last
      last = at.t
      g.clear()
      if (draw(g, at.t, dt) === false) (tw.stop(), g.destroy())
    },
    onComplete: () => g.destroy(),
  })
  return g
}
/** A block of whole pixels. */
const px = (g: Gfx, x: number, y: number, w: number, h: number, c: number, a = 1): void => void g.fillStyle(c, a).fillRect(Math.round(x), Math.round(y), w, h)
/** A round of whole pixels, `squash` its height over its width (1 a ball, less a disc lying on the ground). */
const blob = (g: Gfx, x: number, y: number, r: number, c: number, a = 1, squash = 1): void => {
  g.fillStyle(c, a)
  const cx = Math.round(x), cy = Math.round(y), ry = Math.max(0, Math.round(r * squash))
  for (let dy = -ry; dy <= ry; dy++) {
    const w = Math.round(Math.sqrt(Math.max(0, r * r - (ry ? (dy * r) / ry : 0) ** 2)))
    g.fillRect(cx - w, cy + dy, w * 2 + 1, 1)
  }
}
/** The rim of such a round alone: a whole line, or `n` dots of it. */
const rim = (g: Gfx, x: number, y: number, rx: number, ry: number, c: number, a = 1, n = Math.max(8, Math.ceil((rx + ry) * 3.4)), w = 1): void => {
  g.fillStyle(c, a)
  for (let i = 0; i < n; i++) g.fillRect(Math.round(x + Math.cos((i / n) * PI * 2) * rx), Math.round(y + Math.sin((i / n) * PI * 2) * ry), w, w)
}
/** A straight line of whole pixels. */
const line = (g: Gfx, a: P, b: P, c: number, w = 1, alpha = 1): void => {
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y))))
  g.fillStyle(c, alpha)
  for (let i = 0; i <= n; i++) g.fillRect(Math.round(a.x + ((b.x - a.x) * i) / n - (w - 1) / 2), Math.round(a.y + ((b.y - a.y) * i) / n - (w - 1) / 2), w, w)
}
/** The corners of a broken line between two points (lightning's way): made once, drawn as often as it stands. */
const jags = (a: P, b: P, jag = 3, every = 7): P[] => {
  const len = Math.hypot(b.x - a.x, b.y - a.y)
  const n = Math.max(2, Math.round(len / every))
  const nx = -(b.y - a.y) / Math.max(1, len), ny = (b.x - a.x) / Math.max(1, len)
  return Array.from({ length: n + 1 }, (_, i) => {
    const off = i === 0 || i === n ? 0 : rnd(-jag, jag)
    return { x: a.x + ((b.x - a.x) * i) / n + nx * off, y: a.y + ((b.y - a.y) * i) / n + ny * off }
  })
}
/** A broken line drawn as the kit draws a bolt: the look's colour with a hot hair down it, `spent` its deep with the colour. */
const crackle = (g: Gfx, pts: P[], l: Tones, w = 1, spent = false): void => {
  for (let i = 0; i + 1 < pts.length; i++) line(g, pts[i], pts[i + 1], spent ? l.deep : l.main, w + 2)
  for (let i = 0; i + 1 < pts.length; i++) line(g, pts[i], pts[i + 1], spent ? l.main : l.hot, w)
}
/** An arc of lightning that stands a moment and is gone: redrawn broken anew a few times while it lasts, no light at its ends. */
const arc = (s: Stage, a: P | (() => P), b: P | (() => P), o: { ms?: number; delay?: number; look?: string; jag?: number; w?: number; depth?: number } = {}): void => {
  const ms = o.ms ?? 110
  const l = s.kit.look(o.look ?? 'storm')
  s.after(o.delay ?? 0, () => {
    let pts: P[] = [], drawn = -1
    live(s, o.depth ?? AIR, (g, t) => {
      if (t >= ms) return false
      const beat = Math.floor(t / 45)
      if (beat !== drawn) (drawn = beat), (pts = jags(typeof a === 'function' ? a() : a, typeof b === 'function' ? b() : b, o.jag ?? 3))
      crackle(g, pts, l, o.w ?? 1, t > ms * 0.65)
    }, ms + 50)
  })
}

/**
 * One thrown from where a blow found it to where the world has set it (a push, a pull). The scene glides a moved body
 * to its new cell as the frame arrives, before any blow of the show has landed: so the body is hidden, a likeness of it
 * kept where it stood till `t0`, and that flown the way over `ms` — `arc` pixels off the ground at the middle.
 */
const thrown = (s: Stage, m: { id: string; x: number; y: number; tx: number; ty: number }, t0: number, ms: number, o: { arc?: number; ease?: string; onMove?: (p: P) => void; onLand?: (p: P) => void } = {}): void => {
  const k = s.kit
  const v = k.host.viewOf(m.id)
  const a = feetOf(m), b = feetOf({ x: m.tx, y: m.ty })
  if (!v) return void s.after(t0 + ms, () => o.onLand?.(b))
  const body = v.body
  k.hide(m.id, t0 + ms)
  const img = k.scene.add.image(a.x + body.x, a.y + body.y, body.texture.key, body.frame.name).setOrigin(body.originX, body.originY).setScale(body.scaleX, body.scaleY).setFlipX(body.flipX).setDepth(standing(a.y))
  const at = { k: 0 }
  k.scene.tweens.add({
    targets: at,
    k: 1,
    delay: t0,
    duration: ms,
    ease: o.ease ?? 'Quad.easeOut',
    onUpdate: () => {
      const x = a.x + (b.x - a.x) * at.k, y = a.y + (b.y - a.y) * at.k
      img.setPosition(Math.round(x + body.x), Math.round(y + body.y - Math.sin(at.k * PI) * (o.arc ?? 0))).setDepth(standing(y))
      o.onMove?.({ x, y: y - 9 })
    },
    onComplete: () => {
      img.destroy()
      o.onLand?.(b)
    },
  })
}

// What one cast keeps drawn from volley to volley, by who cast it (`until`: on the page's clock, put off by each volley,
// so a cast broken off early goes out by itself).

/** A torrent being poured: its way and length now, the pulse running down it (pixels along; under 0, none). */
interface Torrent { dv: [number, number]; len: number; until: number; pulse: number }
const torrents = new Map<string, Torrent>()
/** A ball rolling: from where to where, `t` of `ms` on its way, and where it is drawn. */
interface Ball { from: P; to: P; t: number; ms: number; until: number; burst: boolean; at?: P }
const balls = new Map<string, Ball>()
/** A rod standing over a foe: whose, where it is drawn, how long since the sky last ran down it. */
interface Rod { id?: string; x: number; y: number; until: number; lit: number; p: P }
const rods = new Map<string, Rod>()

export const MAGE: Record<string, Show> = {
  // ------------------------------------------------------------------ the staff

  /** A circle under the feet; three lights conjured about the staff's head, each in a circle of its own, then let go one after another, each closing on the one mark from its own side. */
  'arcane-missiles': (s) => {
    const k = s.kit
    const lines = s.c.lines ?? []
    const [dx, dy] = s.dv
    const tip = staff(s)
    const HOLD = 160
    channel(s, 'arcane', HOLD + (lines.length - 1) * 95, 18, 4)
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
      // each conjured in a small circle of its own stood in the air, a light held in it till it is let go
      const closed = 70 + i * 25
      airCircle(s, from, 'arcane', 6, closed, t0 - closed)
      k.show('orb', from.x, from.y, { look: 'arcane', ms: t0 - closed + 30, fade: 10, delay: closed - 30 })
      s.after(t0, () => {
        k.spark(from.x, from.y, { look: 'arcane', size: 11, n: 3 })
        k.recoil(s.c.who, -dx, -dy)
        k.sfx('magic2', 0.24, 1 + i * 0.14)
      })
      k.shot(from, end, { art: 'mage-missile', look: 'arcane', ms, delay: t0, arc: dx !== 0 ? side * 10 : 0, trail: 2, glow: 11, ease: 'Sine.easeIn' })
      if (hit === undefined) return void s.after(t0 + ms, () => k.spark(end.x, end.y, { look: 'arcane', size: 9, n: 3 }))
      s.land(hit, t0 + ms, { size: 1, look: 'arcane', sound: 'hit3' })
      s.after(t0 + ms, () => {
        const p = s.hitP(hit)
        k.show('mage-rune', p.x + rnd(-5, 5), p.y - 7, { look: 'arcane', ms: 320, dy: -8, fade: 150 })
      })
    })
  },
  /** A circle where one stands and a circle where one will: the body comes apart in letters over the one, they run across, and it stands again on the other. */
  blink: (s) => {
    const k = s.kit
    const path = s.c.path ?? []
    if (path.length < 2) return
    const pa = feetOf(path[0]), pb = feetOf(path[path.length - 1])
    const GONE = 140
    k.circle(pa.x, pa.y - 1, { pattern: 'arcane', r: 14, look: 'arcane', draw: 60, ms: 70, letters: 0 })
    k.circle(pb.x, pb.y - 1, { pattern: 'arcane', r: 14, look: 'arcane', draw: 90, ms: 110, delay: 20, letters: 0 })
    k.ghost(s.c.who, { look: 'arcane', at: pa, ms: 240, alpha: 0.8, dy: -5 })
    for (let i = 0; i < 6; i++) k.show('mage-rune', pa.x + rnd(-6, 6), pa.y - rnd(2, 17), { look: 'arcane', ms: rnd(260, 420), dy: -rnd(8, 16), fade: 160, delay: i * 18 })
    k.spray(pa.x, pa.y - 9, { look: 'arcane', n: 12, speed: [20, 80], life: [200, 420] })
    k.sfx('shimmer', 0.3, 1.3)
    // the letters of it run across
    for (let i = 0; i < 9; i++) k.shot({ x: pa.x + rnd(-4, 4), y: pa.y - rnd(3, 16) }, { x: pb.x + rnd(-3, 3), y: pb.y - rnd(3, 16) }, { art: i % 3 ? 'needle' : 'mage-rune', look: 'arcane', ms: 110, delay: 12 + i * 12, scale: i % 3 ? 0.7 : 0.8, trail: i % 3 ? false : 4 })
    k.hide(s.c.who, GONE)
    s.after(GONE, () => {
      k.ring(pb.x, pb.y - 2, { look: 'arcane', r: 15, ms: 240 })
      k.spark(pb.x, pb.y - 9, { look: 'arcane', size: 15, n: 8 })
      k.tint(s.c.who, 0xd0dcff, 90)
      for (let i = 0; i < 4; i++) k.show('mage-rune', pb.x + rnd(-8, 8), pb.y - rnd(18, 28), { look: 'arcane', ms: 300, dy: rnd(6, 12), fade: 150, delay: i * 30 })
      k.sfx('magic2', 0.26, 1.4)
    })
  },
  /** Lightning out of a circle at the staff's head to the first, and on from each to the next: every leap its own crack, arcs left crawling. */
  'chain-lightning': (s) => {
    const k = s.kit
    const tip = staff(s)
    const T0 = 120
    channel(s, 'storm', T0, 17, 3)
    airCircle(s, tip, 'storm', 7, T0 - 10, 40)
    k.sfx('charge', 0.2, 2)
    s.after(T0, () => {
      k.spark(tip.x, tip.y, { look: 'storm', size: 11, n: 4 })
      k.swing(s.c.who, s.c.dir)
      k.recoil(s.c.who, -s.dv[0] * 2, -s.dv[1] * 2)
      k.sfx('thunder', 0.4, 1.3)
    })
    let from: P = tip
    s.hits().forEach((h, i) => {
      const a = from, t = T0 + i * 85
      s.after(t, () => {
        k.bolt(a, s.hitP(h), { look: 'storm', forks: 3, w: 2, ms: 230 })
        k.bolt(a, s.hitP(h), { look: 'storm', forks: 0, w: 1, ms: 160, delay: 120, jag: 4 })
      })
      s.land(h, t + 30, { size: 2, look: 'storm', sound: i === 0 ? false : 'hit3' })
      s.after(t + 30, () => shock(s, s.hitP(h), 2))
      from = s.hitP(h)
    })
  },
  /** A circle of fire under the feet, a ball of it with its tail out of a circle at the staff, the burst and what it leaves burning. */
  fireball: all(
    (s) => (channel(s, 'fire', 160, 18, 5), s.kit.sfx('charge', 0.18, 1.9)),
    loose({
      wind: 160, art: 'mage-fireball', look: 'fire', trail: 2, glow: 16, speed: 0.36, recoil: 2, pow: false, sound: 'fireball',
      onEnd: (s, _end, ms) => blast({ at: ms, look: 'fire', flames: 6, decal: 'scorch', pow: { size: 2, look: 'fire', sound: false }, sound: 'explosion' })(s),
    }),
    onHits((s, p) => sear(s, p, 14)),
  ),
  /** A shard of ice that leaves its cold in the air behind it; what it strikes stands in crystals a moment. */
  'frost-bolt': all(
    (s) => channel(s, 'frost', 150, 18, 5),
    loose({
      wind: 150, art: 'mage-icicle', look: 'frost', trail: 3, glow: 9, speed: 0.5, recoil: 1.5, sound: 'ice', pow: { size: 2, look: 'frost', sound: 'ice' },
      onEnd: (s, end, ms) => !s.c.hits?.length && s.after(ms, () => s.kit.puff(end.x, end.y, { look: 'frost', r: 5, tones: [1, 2, 3], alpha: 0.8 })),
    }),
    onHits((s, p, h) => {
      chill(s, p, h)
      s.kit.decal(p.x, p.y + 9, { look: 'frost', kind: 'frost', r: 12, ms: 1300 })
      for (const [side, hh] of [[-1, 18], [1, 22], [0, 12]]) s.kit.spike(p.x + side * 9, p.y + (side ? 9 : 12), { look: 'frost', h: hh, w: side ? 9 : 7, hold: 460, flipX: side > 0, delay: side ? 0 : 40 })
    }),
  ),
  /** A flake's circle drawn out to the spell's whole reach, then the cold let go: rings of it over the ground, a crown of ice thrust up at its edge. */
  'frost-nova': (s) => {
    const k = s.kit
    const f = s.feet
    const r = (s.c.range ?? 2) * T + T / 2
    const T0 = 150
    // the whole reach of it drawn under the caster first: a flake's figure, closed as the cold is let go
    seal(s, f, 'frost', r, T0)
    k.sfx('ice', 0.3, 1.5)
    k.tint(s.c.who, 0xc8f0ff, 80)
    k.hop(s.c.who, 3, T0 + 40)
    s.after(T0, () => {
      k.sfx('ice', 0.42)
      k.decal(f.x, f.y, { look: 'frost', kind: 'frost', r: Math.round(r * 0.9), ms: 1500 })
      for (let i = 0; i < 3; i++) k.ring(f.x, f.y - 2, { look: 'frost', r: Math.round(r * (1 - i * 0.25)), ms: r / 0.3 + 100, delay: i * 60 })
      k.spray(f.x, f.y - 2, { look: 'frost', n: 22, speed: [r * 1.4, r * 3], life: [240, 460], drag: 2.6, flat: true })
    })
    const n = 8 + (s.c.range ?? 2) * 3
    for (let i = 0; i < n; i++) {
      const a = (i / n) * PI * 2
      k.spike(f.x + Math.cos(a) * r * 0.9, f.y + Math.sin(a) * r * 0.8 + 3, { look: 'frost', h: pick([16, 20, 26]), w: 11, hold: 400, delay: T0 + 90 + (i % 2) * 45, flipX: Math.cos(a) > 0 })
    }
    s.after(T0 + 90, () => k.shake(2))
    for (const h of s.hits()) s.land(h, T0 + Math.hypot(s.hitP(h).x - f.x, s.hitP(h).y - f.y) / 0.3, { size: 1, look: 'frost', sound: 'ice' })
    onHits((st, p, h) => chill(st, p, h, true))(s)
  },
  /** A circle under the feet; six runes come in from all round and lock into a circle stood about the caster: the ward is shut. */
  'mana-ward': (s) => {
    const k = s.kit
    const me = s.me, f = s.feet
    k.circle(f.x, f.y, { pattern: 'arcane', r: 20, look: 'arcane', ms: 820 })
    k.sfx('magic2', 0.28)
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * PI * 2
      const to = { x: me.x + Math.cos(a) * 12, y: me.y + Math.sin(a) * 9 }
      const next = { x: me.x + Math.cos(a + PI / 3) * 12, y: me.y + Math.sin(a + PI / 3) * 9 }
      k.shot({ x: me.x + Math.cos(a) * 34, y: me.y + Math.sin(a) * 24 }, to, { art: 'mage-rune', look: 'arcane', ms: 200, delay: i * 25, ease: 'Quad.easeOut', spin: 9, onArrive: () => k.show('mage-rune', to.x, to.y, { look: 'arcane', ms: 520 - i * 25, fade: 160, depth: Math.sin(a) > 0 ? AIR : standing(me.y) - 2 }) })
      // the six joined: the ward's wall
      k.beam(to, next, { look: 'arcane', w: 2, ms: 300, delay: 350, depth: Math.sin(a + PI / 6) > 0 ? AIR : standing(me.y) - 2 })
    }
    // shut: the six are one circle stood about the body, turning a while
    airCircle(s, me, 'arcane', 15, 360, 420, 3)
    s.after(360, () => {
      k.ring(me.x, me.y, { look: 'arcane', r: 13, air: true, ms: 240, inward: true })
      k.tint(s.c.who, 0xd0dcff, 90)
      k.sfx('shimmer', 0.34)
    })
  },
  /**
   * The Meteor: the light goes; a great circle is drawn on the ground and a shadow grows in it; the stone comes down
   * out of the sky on a slant with its fire behind it; where it lands the ground is broken and thrown about.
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
    channel(s, 'fire', WIND, 21, 8)
    k.shot(tip, { x: tip.x + 30, y: tip.y - 150 }, { art: 'needle', look: 'fire', ms: 200, trail: 3, delay: 120 })
    k.sfx('charge', 0.4, 0.8)
    // the place it is called to, drawn whole on the ground: it stands till the stone comes down in it
    seal(s, p, 'fire', r, HIT)
    for (let i = 0; i < 2; i++) k.ring(p.x, p.y, { look: 'fire', r: Math.round(r - i * 12), ms: 300, delay: 200 + i * 150, inward: true })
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
  /** A spark sent up; a storm's circle on the mark, clouds closing over it, and lightning falls out of them. */
  thunderstorm: (s) => {
    const k = s.kit
    if (!s.c.at) return
    const p = s.cell(s.c.at)
    const tip = staff(s)
    const life = ((s.c.count ?? 3) - 1) * 1000 + 900
    channel(s, 'storm', 170, 17, 4)
    k.swing(s.c.who, s.c.dir)
    k.bolt(tip, { x: tip.x + 4, y: tip.y - 120 }, { look: 'storm', forks: 1, w: 1, ms: 180, delay: 150 })
    k.sfx('thunder', 0.3, 1.5)
    field(s, p, 'storm', 30, life, 90)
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
    (s) => {
      const [dx, dy] = s.dv
      channel(s, 'frost', 170, 20, 7)
      // a greater circle than a bolt's before the staff: the lance is drawn out through it
      airCircle(s, { x: s.me.x + dx * 9, y: s.me.y + dy * 8 - 2 }, 'frost', 12, 150, 60)
    },
    loose({ wind: 170, art: 'mage-lance', look: 'frost', trail: 2, streak: 3, speed: 0.95, glow: 10, recoil: 3, sound: 'ice', pow: { size: 2, look: 'frost', sound: 'stab' } }),
    (s) => {
      const l = s.c.lines?.[0]
      if (!l) return
      for (let i = 1; i <= l.len; i++) {
        const p = s.cell({ x: l.x + s.dv[0] * i, y: l.y + s.dv[1] * i })
        const t = 170 + (i * T) / 0.95
        s.kit.decal(p.x, p.y + 3, { look: 'frost', kind: 'frost', r: 8, ms: 1000, delay: t })
        s.kit.spike(p.x + rnd(-4, 4), p.y + 7, { look: 'frost', h: i % 2 ? 14 : 9, w: 7, hold: 320, delay: t + 40, flipX: i % 2 === 0 })
      }
    },
    onHits((s, p, h) => {
      const a = Math.atan2(s.dv[1], s.dv[0])
      chill(s, p, h)
      s.kit.spray(p.x, p.y, { look: 'frost', n: 8, angle: [a - 0.5, a + 0.5], speed: [70, 170], life: [180, 360], drag: 3, size: [1, 3] })
    }),
  ),
  /** A flake of cold sent over out of the staff's circle; where it touches, on a circle drawn there to receive it, the ice stands up round the one it found and shuts. */
  'glacial-prison': (s) => {
    const k = s.kit
    if (!s.c.lines?.[0]) return
    const tip = staff(s)
    const h = s.hits()[0]
    const end = h !== undefined ? s.hitP(h) : lineEnd(s)
    const ms = Math.max(120, Math.hypot(end.x - tip.x, end.y - tip.y) / 0.4)
    const WIND = 160
    channel(s, 'frost', WIND, 19, 6)
    airCircle(s, tip, 'frost', 8, WIND - 10, 30)
    s.after(WIND, () => (k.swing(s.c.who, s.c.dir), k.sfx('ice', 0.3, 1.3)))
    let shut = (): void => {}
    k.shot(tip, end, { art: 'snow', look: 'frost', ms, delay: WIND, trail: 2, glow: 12, spin: 14, onArrive: () => shut() })
    const T0 = WIND + ms
    if (h === undefined) return void s.after(T0, () => (k.puff(end.x, end.y, { look: 'frost', n: 2, spread: 4, r: 5, tones: [1, 2, 3], alpha: 0.8 }), k.spray(end.x, end.y, { look: 'frost', n: 6, speed: [20, 60], life: [200, 400] })))
    s.land(h, T0, { bare: true })
    // the circle the ice will stand on, drawn under the one it is meant for while the flake is on its way
    seal(s, { x: end.x, y: end.y + 9 }, 'frost', 21, T0, 60)
    shut = () => {
      const p = s.hitP(h), f = { x: p.x, y: p.y + 9 }
      k.ring(f.x, f.y, { look: 'frost', r: 22, ms: 220 })
      k.decal(f.x, f.y, { look: 'frost', kind: 'frost', r: 17, ms: 2600 })
      // tall behind it, low before it: shut in, and still seen
      const ice: [number, number, number, number][] = [[-10, -3, 30, 13], [10, -3, 34, 13], [0, -6, 40, 15], [-11, 3, 16, 9], [11, 3, 14, 9], [0, 5, 10, 7]]
      ice.forEach(([ox, oy, hh, w], i) => k.spike(f.x + ox, f.y + oy + 1, { look: 'frost', h: hh, w, hold: 1500, delay: 50 + i * 35, flipX: ox > 0 }))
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
    const T0 = 210
    channel(s, 'frost', T0, 17, 3)
    // the place the ice will come up through, drawn on the ground first
    seal(s, { x: p.x, y: p.y + 2 }, 'frost', 30, T0)
    k.lunge(s.c.who, dx * 2, dy * 2)
    k.swing(s.c.who, s.c.dir)
    k.spark(f.x + dx * 8, f.y + dy * 6, { look: 'frost', size: 11, n: 4 })
    k.sfx('ice', 0.3, 1.4)
    for (let i = 1; i <= 3; i++) k.spike(f.x + dx * i * 9 + rnd(-2, 2), f.y + dy * i * 9 + 2, { look: 'frost', h: 6 + i * 2, w: 7, hold: 160, delay: 60 + i * 35 })
    k.decal(p.x, p.y + 2, { look: 'frost', kind: 'frost', r: 28, ms: 1800, delay: T0 })
    for (const cell of s.c.cells ?? []) {
      const q = s.cell(cell)
      const d = Math.max(Math.abs(cell.x - c.x), Math.abs(cell.y - c.y))
      const t = T0 + d * 70 + rnd(0, 30)
      k.spike(q.x + rnd(-3, 3), q.y + 7, { look: 'frost', h: d === 0 ? 40 : pick([22, 26, 30]), w: d === 0 ? 15 : 12, hold: 440, delay: t, flipX: Math.random() < 0.5 })
      if (Math.random() < 0.6) k.spike(q.x + rnd(-6, 6), q.y + 3, { look: 'frost', h: pick([10, 12, 14]), w: 7, hold: 380, delay: t + 30 })
    }
    s.after(T0, () => {
      k.shake(2.6, 240)
      k.ring(p.x, p.y + 2, { look: 'frost', r: 32, ms: 300 })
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
    const WIND = 150, OUT = WIND + 110
    channel(s, 'frost', WIND, 18, 5)
    airCircle(s, tip, 'frost', 7, WIND - 10, 30)
    s.after(WIND, () => k.swing(s.c.who, s.c.dir))
    k.shot(tip, mid, { art: 'snow', look: 'frost', ms: 110, delay: WIND, trail: 2, spin: 14, glow: 9 })
    // the ground it will take, drawn first: the white runs out from the circle's heart as it closes
    seal(s, { x: mid.x, y: mid.y + 2 }, 'frost', 34, OUT, 40)
    k.sfx('ice', 0.36, 0.8)
    s.after(OUT, () => {
      k.ring(mid.x, mid.y + 2, { look: 'frost', r: 36, ms: 420 })
      k.ring(mid.x, mid.y + 2, { look: 'frost', r: 22, ms: 320, delay: 80 })
      k.spark(mid.x, mid.y, { look: 'frost', size: 17, n: 8 })
      k.shake(1.2)
    })
    for (const m of made) {
      const q = s.cell(m)
      const t = OUT + 10 + Math.hypot(q.x - mid.x, q.y - mid.y) * 6
      k.decal(q.x, q.y + 2, { look: 'frost', kind: 'frost', r: 10, ms: 2400, delay: t })
      // rime at each cell's edge, a flake let go off it, a breath of cold rising
      k.spike(q.x + pick([-6, 6]), q.y + 7, { look: 'frost', h: pick([9, 12, 15]), w: 8, hold: 900, delay: t, flipX: Math.random() < 0.5 })
      k.show('snow', q.x + rnd(-4, 4), q.y - 2, { look: 'frost', ms: rnd(600, 900), dy: -rnd(8, 14), dx: rnd(-4, 4), turn: 140, fade: 240, delay: t + 40 })
      s.after(t, () => k.spray(q.x, q.y + 2, { look: 'frost', n: 5, angle: [-PI * 0.7, -PI * 0.3], speed: [8, 30], gravity: -12, life: [500, 1000], spread: 7, size: [1, 2] }))
      for (let j = 0; j < 2; j++) k.show('star', q.x + rnd(-6, 6), q.y + rnd(-4, 5), { look: 'frost', ms: 260, fade: 120, delay: t + rnd(300, 1600) })
    }
  },
  /** The Blizzard called down round the caster: a flake's circle under it all, snow driven flat across it, for as long as it lasts. */
  blizzard: (s) => {
    const k = s.kit
    const f = s.feet
    const r = ((s.c.radius ?? 2) + 0.5) * T
    const life = ((s.c.count ?? 5) - 1) * 1000 + 900
    k.dim(0.22, 700, 0x0a1a30)
    field(s, f, 'frost', r, life)
    k.hop(s.c.who, 3, 300)
    k.tint(s.c.who, 0xc8f0ff, 90)
    k.sfx('wind', 0.45, 0.8)
    k.sfx('ice', 0.3)
    for (let i = 0; i < 3; i++) k.ring(f.x, f.y, { look: 'frost', r: Math.round(r * (0.5 + i * 0.25)), ms: 420, delay: i * 90 })
    for (let i = 0; i < Math.floor(life / 140); i++)
      s.after(i * 140, () => {
        const q = { x: f.x + rnd(-r, r), y: f.y + rnd(-r, r) * 0.8 - 6 }
        // the snow itself is the wind seen: a flake driven flat across, what it sheds strung out behind it
        driven(s, q)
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
    const STEP = 55, T0 = 190
    channel(s, 'frost', T0, 23, 7)
    k.lunge(s.c.who, dx * 3, dy * 3)
    k.swing(s.c.who, s.c.dir)
    s.after(T0, () => k.ring(s.feet.x, s.feet.y, { look: 'frost', r: 18, ms: 240 }))
    k.sfx('ice', 0.4, 0.7)
    k.sfx('rumble', 0.4)
    for (const c of cells) {
      const d = depthOf(s, c)
      const q = s.cell(c)
      const t = T0 + d * STEP
      const centre = (c.x - s.c.x) * dy === 0 && (c.y - s.c.y) * dx === 0
      k.spike(q.x + rnd(-2, 2), q.y + 7, { look: 'frost', h: centre ? 42 : 30, w: centre ? 15 : 13, hold: 300 + (range - d) * 30, delay: t, flipX: Math.random() < 0.5 })
      k.spike(q.x + rnd(-5, 5), q.y + 2, { look: 'frost', h: 16, w: 9, hold: 560, delay: t + 50 })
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
    const T0 = 230, SPEED = 0.26
    k.dim(0.3, 660, 0x081830)
    k.hop(s.c.who, 4, 300)
    // the wave's whole reach drawn under the caster as the breath is drawn in
    seal(s, f, 'frost', r, T0)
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
      for (const [ox, oy, hh] of [[-9, -2, 26], [9, -2, 30], [0, 4, 11]]) st.kit.spike(p.x + ox, p.y + 10 + oy, { look: 'frost', h: hh, w: 11, hold: 900, flipX: ox > 0 })
    })(s)
  },
  /**
   * Endless Winter: the light goes cold; the winter's circle is drawn under everything near and a second over the
   * caster's head; a breath drawn in from all round and let go as a ring of white; ice stands up at the rim; and the
   * snow falls over it for as long as the winter lasts.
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
    for (let i = 0; i < 3; i++) k.ring(f.x, f.y, { look: 'frost', r: Math.round(r * (1 - i * 0.25)), ms: 420, delay: i * 100, inward: true })
    // the winter's circle under everything it will hold, and a second stood in the air over the one who calls it
    field(s, f, 'frost', r * 0.92, life + OUT)
    airCircle(s, { x: f.x, y: f.y - 44 }, 'frost', 19, OUT - 40, 620, 4)
    s.after(OUT, () => {
      k.flash(0xc8f0ff, 0.14, 300)
      k.shake(3.5, 400)
      k.sfx('ice', 0.5, 0.5)
      for (let i = 0; i < 3; i++) k.ring(f.x, f.y, { look: 'frost', r: Math.round(r * (0.5 + i * 0.25)), ms: 520, delay: i * 90 })
      k.decal(f.x, f.y, { look: 'frost', kind: 'frost', r: Math.round(r), ms: life })
      k.spray(f.x, f.y - 4, { look: 'frost', n: 36, speed: [r * 1.2, r * 3], life: [300, 640], drag: 2.4, flat: true })
    })
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * PI * 2
      k.spike(f.x + Math.cos(a) * r * 0.95, f.y + Math.sin(a) * r * 0.85 + 4, { look: 'frost', h: pick([20, 26, 34]), w: 13, hold: 1700, delay: OUT + 40 + i * 30, flipX: i % 2 === 0 })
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
      for (let i = 0; i < 6; i++) driven(s, { x: p.x + rnd(-r, r), y: p.y + rnd(-r, r) * 0.8 }, i * 80)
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

  /** A circle of fire under the feet, a line drawn with the staff, and the fire stands up out of it cell after cell. */
  'flame-wall': (s) => {
    const k = s.kit
    const [dx, dy] = s.dv
    const made = [...(s.c.made ?? [])].sort((a, b) => depthOf(s, a) - depthOf(s, b))
    if (!made.length) return
    const T0 = 130
    channel(s, 'fire', T0, 18, 4)
    k.swing(s.c.who, s.c.dir)
    k.lunge(s.c.who, dx * 2, dy * 2)
    k.sfx('flame', 0.4)
    const a = s.cell(made[0]), b = s.cell(made[made.length - 1])
    k.beam({ x: a.x - dx * 6, y: a.y + 3 - dy * 6 }, { x: b.x + dx * 6, y: b.y + 3 + dy * 6 }, { look: 'fire', w: 2, ms: 300, delay: T0 - 20, depth: GROUND + 1 })
    made.forEach((m, i) => {
      const q = s.cell(m)
      const t = T0 + i * 55
      k.decal(q.x, q.y + 3, { look: 'fire', kind: 'scorch', r: 9, ms: 2000, delay: t })
      k.flame(q.x, q.y + 6, { look: 'fire', n: 3, spread: 5, h: 24, ms: 900, delay: t + 30 })
      k.flame(q.x, q.y + 4, { look: 'fire', n: 2, spread: 6, h: 14, ms: 1300, delay: t + 90 })
      s.after(t, () => {
        k.spark(q.x, q.y + 4, { look: 'fire', size: 11, n: 3 })
        k.ring(q.x, q.y + 3, { look: 'fire', r: 8, ms: 200 })
        if (i % 2 === 0) k.sfx('fire', 0.22, 1 + i * 0.06)
      })
      s.after(t + 60, () => k.spray(q.x, q.y, { look: 'fire', n: 5, angle: [-PI * 0.75, -PI * 0.25], speed: [30, 80], gravity: -60, life: [400, 800], spread: 5 }))
    })
  },
  /** A snap of the fingers: a thread of heat to each one burning, a sun's circle closing under it, and the fire in it goes up all at once. */
  combustion: (s) => {
    const k = s.kit
    const tip = staff(s)
    channel(s, 'fire', 140, 16, 3)
    k.spark(tip.x, tip.y, { look: 'fire', size: 11, n: 4 })
    k.sfx('fire', 0.3, 1.6)
    s.hits().forEach((h, i) => {
      const t = 170 + i * 80
      const p0 = s.hitP(h)
      k.beam(tip, p0, { look: 'fire', w: 1, ms: 160, delay: i * 30 })
      // a sun's circle closed under each one burning: the fire in it goes up as the line meets
      seal(s, { x: p0.x, y: p0.y + 9 }, 'fire', 14, t, i * 30)
      s.land(h, t, { bare: true })
      s.after(t, () => {
        const p = s.hitP(h), f = { x: p.x, y: p.y + 9 }
        k.glow(p.x, p.y, { look: 'fire', r: 18, ms: 200, alpha: 0.8, grow: 1.5 })
        k.spark(p.x, p.y, { look: 'fire', size: 23, n: 0 })
        // up, not out: a jet of it through the one burning, tongues standing tall about its feet
        k.flame(f.x, f.y + 1, { look: 'fire', n: 5, spread: 8, h: 30, ms: 560 })
        k.spray(p.x, p.y + 4, { look: 'fire', n: 16, angle: [-PI * 0.58, -PI * 0.42], speed: [140, 320], gravity: 120, life: [260, 520], size: [1, 3], ramp: [1, 2, 3, 5] })
        k.ring(f.x, f.y, { look: 'fire', r: 22, ms: 300 })
        k.ring(f.x, f.y, { look: 'fire', r: 13, ms: 240, delay: 60 })
        k.spray(p.x, p.y, { look: 'fire', n: 20, speed: [60, 190], angle: [-PI, 0], gravity: 260, life: [300, 700], size: [1, 3], floor: 10 })
        k.decal(f.x, f.y, { look: 'fire', kind: 'scorch', r: 13, ms: 1800 })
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
    const T0 = 110, N = 13
    // a circle under the feet, and a sun's circle stood in the air before the mouth for as long as the lungs hold: the fire comes out of it
    channel(s, 'fire', T0 + N * 34, 19, 6)
    airCircle(s, { x: m0.x + dx * 3, y: m0.y + dy * 3 }, 'fire', 12, T0, N * 34 + 30, 2)
    s.after(T0, () => {
      k.recoil(s.c.who, -dx * 2, -dy * 2)
      k.sfx('flame', 0.5, 0.8)
      k.sfx('blaze', 0.35)
    })
    for (let i = 0; i < N; i++) {
      // each tongue lands a little wide of the last: the cone opens as it goes
      const far = rnd(0.55, 1.05) * len, off = rnd(-1, 1) * (4 + far * 0.2)
      const to = { x: m0.x + dx * far - dy * off, y: m0.y + dy * far + dx * off }
      k.shot({ x: m0.x + rnd(-1, 1), y: m0.y + rnd(-1, 1) }, to, {
        art: 'mage-fireball', look: 'fire', ms: rnd(170, 250), delay: T0 + i * 34, trail: 2, ease: 'Quad.easeOut',
        onArrive: () => (k.flame(to.x, to.y + 5, { look: 'fire', h: pick([12, 16, 20]), ms: 360 }), k.spark(to.x, to.y, { look: 'fire', size: 9, n: 0 })),
      })
      s.after(T0 + i * 34, () => {
        const m = mouth()
        k.spray(m.x, m.y, { look: 'fire', n: 8, angle: [ang - 0.26, ang + 0.26], speed: [len * 3, len * 5.5], life: [220, 380], size: [2, 4], drag: 1.2, ramp: [1, 2, 2, 3, 4, 5] })
      })
    }
    for (let i = 1; i <= l.len; i++) {
      const q = s.cell({ x: l.x + dx * i, y: l.y + dy * i })
      const t = T0 + 60 + i * 55
      k.flame(q.x + rnd(-3, 3), q.y + 5, { look: 'fire', n: 3, spread: 6, h: 18, ms: 620, delay: t })
      k.decal(q.x, q.y + 3, { look: 'fire', kind: 'scorch', r: 9, ms: 1600, delay: t })
    }
    for (const h of s.hits()) s.land(h, T0 + 60 + Math.hypot(s.hitP(h).x - m0.x, s.hitP(h).y - m0.y) / 0.3, { size: 1, look: 'fire', sound: 'fire' })
    onHits((st, p) => sear(st, p, 16))(s)
  },
  /** Fire climbs the caster: a sun's circle under it, a ring of flame lit round its feet one tongue at a time, tall tongues up behind it, embers off it after. */
  immolate: (s) => {
    const k = s.kit
    const f = s.feet
    k.sfx('blaze', 0.45)
    k.tint(s.c.who, 0xffd24a, 60)
    k.hop(s.c.who, 3, 260)
    k.circle(f.x, f.y, { pattern: 'fire', r: 21, look: 'fire', ms: 900 })
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * PI * 2
      k.flame(f.x + Math.cos(a) * 14, f.y + Math.sin(a) * 7 + 1, { look: 'fire', h: i % 2 ? 16 : 24, ms: 820, delay: 60 + i * 28, depth: standing(f.y) + (Math.sin(a) > 0 ? 1 : -1) })
    }
    // the fire climbs: tall tongues stood up behind the body as the ring closes
    k.flame(f.x, f.y - 1, { look: 'fire', n: 3, spread: 5, h: 34, ms: 480, delay: 240, depth: standing(f.y) - 1 })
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
    const WIND = 150, SEED = WIND + 220
    k.dim(0.24, 760, 0x1a0804)
    channel(s, 'fire', WIND, 19, 5)
    airCircle(s, tip, 'fire', 8, WIND - 10, 30)
    k.hop(s.c.who, 3, 260)
    k.sfx('charge', 0.3, 1.2)
    s.after(WIND, () => k.swing(s.c.who, s.c.dir))
    k.shot(tip, p, { art: 'mage-fireball', look: 'fire', ms: 220, delay: WIND, arc: 30, trail: 2, glow: 12, onArrive: () => lit() })
    const lit = (): void => {
      k.spark(p.x, p.y, { look: 'fire', size: 17, n: 8 })
      for (let i = 0; i < 2; i++) k.ring(p.x, p.y, { look: 'fire', r: Math.round(r * (1 - i * 0.35)), ms: 380, delay: i * 70 })
      k.decal(p.x, p.y + 2, { look: 'fire', kind: 'scorch', r: Math.round(r * 0.9), ms: life })
      k.shake(1.6)
      k.sfx('fire', 0.4, 0.7)
    }
    // the ground it will keep alight, drawn as the seed is on its way
    field(s, p, 'fire', r, life, WIND - 40)
    for (let i = 0; i < Math.floor(life / 150); i++) s.after(SEED + 20 + i * 150, () => k.flame(p.x + rnd(-r, r) * 0.9, p.y + rnd(-r, r) * 0.75, { look: 'fire', h: pick([10, 12, 16]), ms: 520 }))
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
    const WIND = 360
    const ms = Math.max(160, Math.hypot(end.x - hand.x, end.y - hand.y) / 0.42)
    // the long gathering: a great circle under the feet, a second before the hand and a greater one about it, the fire growing in them
    channel(s, 'fire', WIND, 25, 14)
    airCircle(s, hand, 'fire', 8, 100, WIND - 100)
    airCircle(s, hand, 'fire', 14, WIND * 0.6, WIND * 0.4, 3)
    k.glow(hand.x, hand.y, { look: 'fire', r: 4, ms: WIND, alpha: 0.8, grow: 3.4 })
    k.sfx('charge', 0.4, 1.1)
    k.recoil(s.c.who, -dx * 1.5, -dy * 1.5)
    s.after(WIND, () => {
      k.swing(s.c.who, s.c.dir)
      k.recoil(s.c.who, -dx * 5, -dy * 5)
      k.spark(hand.x, hand.y, { look: 'fire', size: 17, n: 8 })
      k.ring(s.feet.x, s.feet.y, { look: 'fire', r: 24, ms: 260 })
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
      k.glow(p.x, p.y, { look: 'fire', r: 30, ms: 260, alpha: 0.85, grow: 1.6 })
      k.spark(p.x, p.y, { look: 'fire', size: 31, n: 0 })
      for (let i = 0; i < 3; i++) k.ring(p.x, p.y + 5, { look: 'fire', r: 42 - i * 12, ms: 360, delay: i * 60 })
      k.spray(p.x, p.y, { look: 'fire', n: 34, speed: [70, 260], gravity: 240, life: [320, 760], size: [1, 3], floor: 10 })
      // tongues of it thrown on past, the way it was going
      for (let i = 0; i < 5; i++) k.shot(p, { x: p.x + dx * rnd(16, 34) + dy * rnd(-14, 14), y: p.y + dy * rnd(16, 34) + dx * rnd(-14, 14) }, { art: 'mage-fireball', look: 'fire', ms: rnd(160, 260), arc: rnd(4, 12), trail: 3 })
      k.flame(p.x, p.y + 8, { look: 'fire', n: 9, spread: 17, h: 28, ms: 760 })
      k.decal(p.x, p.y + 8, { look: 'fire', kind: 'scorch', r: 21, ms: 2200 })
      k.decal(p.x, p.y + 8, { look: 'earth', kind: 'crack', r: 14, ms: 2200 })
      k.sfx('explosion', 0.5, 0.8)
      k.sfx('boom', 0.4)
    }
  },
  /** Scorched Earth: a great circle under the feet, the staff swept low, and a front of fire rolls down the ground row on row, leaving it burning black. */
  'scorched-earth': (s) => {
    const k = s.kit
    const [dx, dy] = s.dv
    const cells = s.c.cells ?? []
    const range = s.c.range ?? 5
    const STEP = 50, T0 = 170
    channel(s, 'fire', T0, 23, 7)
    k.lunge(s.c.who, dx * 3, dy * 3)
    k.swing(s.c.who, s.c.dir)
    // the staff swept low: a first low line of fire lit across the caster's feet, the front set off from it
    for (let i = -3; i <= 3; i++) k.flame(s.feet.x + dx * 9 - dy * i * 6, s.feet.y + dy * 7 + dx * i * 6, { look: 'fire', h: 10 - Math.abs(i), ms: 300, delay: T0 - 90 + Math.abs(i) * 14 })
    s.after(T0, () => k.ring(s.feet.x, s.feet.y, { look: 'fire', r: 18, ms: 240 }))
    k.sfx('flame', 0.5, 0.7)
    k.sfx('blaze', 0.4)
    for (const c of cells) {
      const d = depthOf(s, c)
      const q = s.cell(c)
      const t = T0 + d * STEP
      k.decal(q.x, q.y + 3, { look: 'fire', kind: 'scorch', r: 10, ms: 2400, delay: t })
      k.flame(q.x + rnd(-3, 3), q.y + 6, { look: 'fire', n: 2, spread: 5, h: pick([20, 24, 28]), ms: 480, delay: t })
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
   * Worldfire: the light goes red; a circle is drawn round all that will burn; over the mark, in a circle of its own
   * in the air, a sun is kindled out of fire drawn up from the ground, and grows; it comes down; and from where it
   * lands the fire runs out over everything, cell by cell, to the edge.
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
    channel(s, 'fire', WIND, 25, 10)
    // the circle of all it will burn, drawn whole on the ground, and a second in the sky about the sun as it is kindled
    seal(s, p, 'fire', r * 0.95, HIT)
    airCircle(s, sky, 'fire', 19, 180, WIND - 180, 4)
    for (let i = 0; i < 3; i++) k.ring(p.x, p.y, { look: 'fire', r: Math.round(r - i * 14), ms: 360, delay: 240 + i * 150, inward: true })
    k.glow(sky.x, sky.y, { look: 'fire', r: 10, ms: WIND, alpha: 0.8, grow: 4.4, depth: AIR - 1 })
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
      // where it landed the fire stands up taller than a body, and a jet of embers goes up out of it
      k.flame(p.x, p.y + 5, { look: 'fire', n: 7, spread: 13, h: 40, ms: 620 })
      k.spray(p.x, p.y, { look: 'fire', n: 30, angle: [-PI * 0.6, -PI * 0.4], speed: [180, 420], gravity: 160, life: [320, 700], size: [1, 3], ramp: [1, 2, 3, 5] })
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
    k.circle(f.x, f.y, { pattern: 'fire', r: 13, look: 'fire', draw: 60, ms: 60, letters: 0 })
    k.flame(f.x, f.y, { look: 'fire', n: 4, spread: 6, h: 20, ms: 500 })
    k.ring(f.x, f.y, { look: 'fire', r: 19, ms: 300 })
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

  /** The staff thrust up, a storm's circle drawn under the mark, and as it closes the bolt comes down out of the sky on it. */
  'lightning-bolt': (s) => {
    const k = s.kit
    if (!s.c.lines?.[0]) return
    const h = s.hits()[0]
    const tip = staff(s)
    const end = h !== undefined ? s.hitP(h) : lineEnd(s)
    const WIND = 180
    channel(s, 'storm', WIND, 17, 3)
    k.swing(s.c.who, s.c.dir)
    k.hop(s.c.who, 2, 160)
    k.bolt(tip, { x: tip.x, y: tip.y - 26 }, { look: 'storm', forks: 1, w: 1, ms: 120, jag: 3, delay: 60 })
    // the mark is a circle drawn under it: where the last of its line closes, the bolt comes down
    seal(s, { x: end.x, y: end.y + 8 }, 'storm', 16, WIND)
    k.sfx('cast', 0.25, 1.6)
    if (h !== undefined) s.land(h, WIND, { bare: true })
    s.after(WIND, () => {
      const p = h !== undefined ? s.hitP(h) : end
      const g = { x: p.x, y: p.y + 8 }
      const top = { x: p.x + rnd(-14, 14), y: p.y - 160 }
      k.bolt(top, g, { look: 'storm', forks: 4, w: 3, ms: 240 })
      k.bolt(top, g, { look: 'storm', forks: 2, w: 1, ms: 200, delay: 90 })
      k.flash(0xe0f0ff, 0.08, 120)
      k.spark(p.x, p.y, { look: 'storm', size: 21, n: 10 })
      k.ring(g.x, g.y, { look: 'storm', r: 20, ms: 280 })
      k.decal(g.x, g.y, { look: 'earth', kind: 'scorch', r: 9, ms: 1500 })
      // what is left of it runs out along the ground
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * PI * 2 + rnd(-0.3, 0.3)
        k.bolt(g, { x: g.x + Math.cos(a) * rnd(14, 22), y: g.y + Math.sin(a) * rnd(8, 12) }, { look: 'storm', forks: 0, w: 1, ms: 170, delay: 40 + i * 14, jag: 3 })
      }
      if (h !== undefined) shock(s, p, 2)
      k.shake(2.6)
      k.stop(40)
      k.sfx('thunder', 0.5, 1.1)
    })
  },
  /** A storm's circle drawn out to the clap's reach, sparks crawling in to the caster; then the clap: lightning thrown out along the ground every way at once. */
  thunderclap: (s) => {
    const k = s.kit
    const f = s.feet
    const r = (s.c.range ?? 2) * T + T / 2
    const T0 = 190
    // the clap's whole reach drawn under the caster as the sparks come in
    seal(s, f, 'storm', r, T0)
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
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * PI * 2 + rnd(-0.15, 0.15)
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
    const WIND = 180, SPEED = 1.1
    const fly = Math.hypot(end.x - hand.x, end.y - hand.y) / SPEED
    channel(s, 'storm', WIND, 19, 5)
    // drawn out to a spear's length through a circle stood before the hand
    airCircle(s, { x: hand.x + dx * 5, y: hand.y + dy * 5 - 2 }, 'storm', 11, WIND - 30, 70)
    k.bolt({ x: hand.x + dx * 2, y: hand.y + dy * 2 - 2 }, { x: hand.x + dx * 18, y: hand.y + dy * 18 - 2 }, { look: 'storm', forks: 2, w: 2, ms: WIND - 50, jag: 2, delay: 50 })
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
    // a circle where it went into the bolt and a circle where it comes out of it
    k.circle(pa.x, pa.y - 1, { pattern: 'storm', r: 13, look: 'storm', draw: 50, ms: 50, letters: 0 })
    k.circle(pb.x, pb.y - 1, { pattern: 'storm', r: 13, look: 'storm', draw: 80, ms: 110, delay: 20, letters: 0 })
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
      k.ring(pb.x, pb.y - 2, { look: 'storm', r: 17, ms: 240 })
      k.spark(b.x, b.y, { look: 'storm', size: 17, n: 8 })
      k.tint(s.c.who, 0xe0f0ff, 80)
      shock(s, b, 3)
    })
    for (const h of s.hits()) s.land(h, 40 + Math.hypot(s.hitP(h).x - pa.x, s.hitP(h).y - pa.y) / 2.5, { size: 2, look: 'storm', sound: 'hit3' })
    onHits((st, p) => shock(st, p, 1))(s)
  },
  /** A storm's circle under the feet; a bolt taken on the caster's own head and kept: it wears the lightning, arcs crawling over it. */
  'thunder-shroud': (s) => {
    const k = s.kit
    const f = s.feet
    k.circle(f.x, f.y, { pattern: 'storm', r: 19, look: 'storm', draw: 120, ms: 760 })
    k.bolt({ x: f.x + rnd(-10, 10), y: f.y - 150 }, { x: f.x, y: f.y - 16 }, { look: 'storm', forks: 3, w: 2, ms: 200, delay: 110 })
    s.after(110, () => {
      k.flash(0xe0f0ff, 0.06, 100)
      k.tint(s.c.who, 0xe0f0ff, 110)
      k.hop(s.c.who, 3, 200)
      k.ring(f.x, f.y, { look: 'storm', r: 22, ms: 280 })
      k.sfx('thunder', 0.4, 1.3)
    })
    for (let i = 0; i < 10; i++)
      s.after(230 + i * 75, () => {
        const m = s.me
        const a = rnd(0, PI * 2), b = a + rnd(1.2, 2.4)
        k.bolt({ x: m.x + Math.cos(a) * 9, y: m.y + Math.sin(a) * 11 }, { x: m.x + Math.cos(b) * 9, y: m.y + Math.sin(b) * 11 }, { look: 'storm', forks: 0, w: 1, ms: 110, jag: 3 })
      })
    aura({ look: 'storm', sigil: '', ring: false, motes: false, orbit: 'zap', orbitN: 4, sound: false })(s)
  },
  /**
   * The Bolt of Judgement: the light goes; a seal closes under the condemned and its like is drawn in the sky over
   * it; then the bolt comes down through the one onto the other, three times over, and what is left of it runs out
   * along the broken ground.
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
    channel(s, 'storm', WIND, 23, 8)
    // the seal closes under the condemned, and its like is drawn in the sky over it: the bolt will come through that one
    seal(s, g0, 'storm', 28, WIND)
    airCircle(s, { x: end.x, y: end.y - 74 }, 'storm', 21, WIND - 60, 380, 4)
    for (let i = 0; i < 3; i++) k.ring(g0.x, g0.y, { look: 'storm', r: 38 - i * 9, ms: 280, inward: true, delay: i * 110 })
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
      k.bolt(top, g, { look: 'storm', forks: 6, w: 5, ms: 320 })
      k.bolt({ x: top.x - 14, y: top.y }, g, { look: 'storm', forks: 3, w: 3, ms: 270, delay: 60 })
      k.bolt({ x: top.x + 16, y: top.y }, g, { look: 'storm', forks: 3, w: 3, ms: 250, delay: 130 })
      k.bolt(top, g, { look: 'storm', forks: 2, w: 1, ms: 220, delay: 210, jag: 6 })
      k.glow(g.x, g.y - 6, { look: 'storm', r: 34, ms: 280, alpha: 0.85, grow: 1.5 })
      k.spark(p.x, p.y, { look: 'storm', size: 31, n: 20 })
      for (let i = 0; i < 3; i++) k.ring(g.x, g.y, { look: 'storm', r: 44 - i * 12, ms: 360, delay: i * 60 })
      k.decal(g.x, g.y, { look: 'earth', kind: 'crack', r: 22, ms: 2600 })
      k.decal(g.x, g.y, { look: 'earth', kind: 'scorch', r: 15, ms: 2600 })
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * PI * 2 + rnd(-0.2, 0.2)
        k.bolt(g, { x: g.x + Math.cos(a) * rnd(28, 46), y: g.y + Math.sin(a) * rnd(15, 26) }, { look: 'storm', forks: 1, w: 1, ms: 200, delay: 40 + i * 12 })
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
    channel(s, 'storm', 150, 18, 4)
    k.swing(s.c.who, s.c.dir)
    k.hop(s.c.who, 3, 260)
    k.bolt(tip, { x: tip.x, y: tip.y - 130 }, { look: 'storm', forks: 1, w: 1, ms: 160, delay: 60 })
    k.sfx('thunder', 0.4, 1.2)
    k.sfx('charge', 0.3, 1.4)
    field(s, p, 'storm', r, life, 60)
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
    // the storm's circle under everything it will strike, drawn as the clouds close
    field(s, f, 'storm', r * 0.92, life + ANSWER)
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

  // ------------------------------------------------------------------ the ordinary blow

  /**
   * The staff's plain blow, seen three times a second: a small lettered ring flicked open at its tip, then the element's
   * own matter, each by its own flight — a mote of the arcane that comes apart in letters, an ember that bursts in a lick
   * of flame, a shard that shatters to splinters and rime, a spark with no flight at all.
   */
  'attack:mage': (s) => {
    const k = s.kit
    const [dx, dy] = s.dv
    k.swing(s.c.who, s.c.dir)
    const l = s.c.lines?.[0]
    if (!l) {
      // no staff in hand: a plain rap
      k.lunge(s.c.who, dx * 3, dy * 3)
      k.sfx('attack', 0.22, 1.1)
      for (const h of s.hits()) {
        s.land(h, 70, { bare: true })
        s.after(70, () => (k.spark(s.hitP(h).x, s.hitP(h).y, { look: 'steel', size: 9, n: 3 }), k.shake(0.4), k.sfx('hit', 0.2, 1.2)))
      }
      return
    }
    const look = fig(s.look) === 'arcane' ? 'arcane' : s.look
    const tip = staff(s)
    const hit = s.hits()[0]
    const end = hit !== undefined ? s.hitP(hit) : lineEnd(s)
    const far = Math.hypot(end.x - tip.x, end.y - tip.y)
    k.circle(tip.x, tip.y, { pattern: fig(look), r: 6, look, upright: true, draw: 45, ms: 40, letters: 0, ...(dy < 0 && { depth: standing(s.feet.y) - 0.5 }) })
    k.recoil(s.c.who, -dx, -dy)
    const FROM = 45
    const speed = look === 'fire' ? 0.42 : look === 'frost' ? 0.7 : look === 'storm' ? 99 : 0.52
    const ms = look === 'storm' ? 10 : Math.max(50, far / speed)
    const t = FROM + ms
    s.hits().forEach((h) => s.land(h, t, { bare: true }))
    s.after(t, () => {
      const p = hit !== undefined ? s.hitP(hit) : end
      if (hit !== undefined) k.shake(0.4)
      k.sfx(look === 'fire' ? 'fire' : look === 'frost' ? 'ice' : 'hit3', hit === undefined ? 0.08 : 0.18, rnd(1.2, 1.4))
      if (look === 'fire') {
        k.flame(p.x, p.y + 6, { look, h: 13, n: hit === undefined ? 1 : 2, spread: 3, ms: 260 })
        k.spray(p.x, p.y, { look, n: 6, angle: [-PI * 0.95, -PI * 0.05], speed: [25, 80], gravity: -30, life: [180, 380], ramp: [1, 2, 3, 5] })
      } else if (look === 'frost') {
        for (let i = 0; i < 4; i++) {
          const a = Math.atan2(dy, dx) + rnd(-1.5, 1.5), d = rnd(9, 15)
          k.show('needle', p.x, p.y, { look, angle: (a * 180) / PI, dx: Math.cos(a) * d, dy: Math.sin(a) * d, ms: rnd(170, 260), fade: 80 })
        }
        k.puff(p.x, p.y + 4, { look, r: 4, tones: [1, 2, 3], ms: 280, alpha: 0.75 })
      } else if (look === 'storm') {
        for (let j = 0; j < 2; j++) {
          const a = rnd(0, PI * 2)
          arc(s, p, { x: p.x + Math.cos(a) * 11, y: p.y + 3 + Math.sin(a) * 7 }, { ms: 100, delay: 50 + j * 55 })
        }
        k.spark(p.x, p.y, { look, size: 9, n: 3 })
      } else {
        for (let i = 0; i < 3; i++) {
          const a = -PI / 2 + (i - 1) * 1.1 + rnd(-0.3, 0.3)
          k.show('mage-rune', p.x, p.y, { look, dx: Math.cos(a) * 11, dy: Math.sin(a) * 10, ms: 330, fade: 140, scale: 0.8 })
        }
        k.ring(p.x, p.y, { look, r: 7, ms: 190, air: true })
      }
    })
    k.sfx(look === 'storm' ? 'thunder' : look === 'fire' ? 'flame' : 'magic2', look === 'storm' ? 0.14 : 0.13, rnd(1.5, 1.75))
    if (look === 'storm') return k.bolt(tip, end, { look, forks: 1, w: 1, ms: 120, delay: FROM, jag: 3 })
    k.shot(tip, end, {
      art: look === 'fire' ? 'mage-ember' : look === 'frost' ? 'shard' : 'mage-mote', look, ms, delay: FROM,
      ...(look === 'fire' ? { trail: 3, glow: 8 } : look === 'frost' ? { streak: 16 } : { trail: 4, spin: 14, glow: 7 }),
    })
  },

  // ------------------------------------------------------------------ the staff's later arts (2026-12-25)

  /** One torrent of the arcane, never let go while it is poured: it turns as the caster turns, white knots running down it. */
  'arcane-torrent': (s) => {
    const k = s.kit
    const who = s.c.who ?? ''
    const life = (s.c.count ?? 6) * 300 + 150
    const f = s.feet
    k.circle(f.x, f.y, { pattern: 'arcane', r: 20, look: 'arcane', draw: 90, ms: life, letters: 8 })
    k.sfx('magic3', 0.4, 0.8)
    k.sfx('charge', 0.25, 1.4)
    k.swing(s.c.who, s.c.dir)
    const me: Torrent = { dv: s.dv, len: s.c.lines?.[0]?.len ?? s.c.range ?? 6, until: performance.now() + 700, pulse: -1 }
    torrents.set(who, me)
    const l = k.look('arcane')
    let shut = 0, splash = 0
    const g = live(s, AIR, (g, t, dt) => {
      if (torrents.get(who) !== me) return false
      if (performance.now() > me.until) shut += dt
      const close = Math.max(0, 1 - shut / 180)
      if (close <= 0) return void torrents.delete(who), false
      const [dx, dy] = me.dv
      const body = k.chest(s.c.who, s.c.x, s.c.y)
      g.setDepth(dy < 0 ? standing(body.y + 9) - 0.6 : AIR)
      const tip = { x: body.x + dx * 9, y: body.y + dy * 6 - 5 }
      const full = me.len * T + 2
      const reach = Math.min(full, t * 0.75)
      const at = (d: number): P => ({ x: tip.x + dx * d, y: tip.y + dy * d + (dx ? (d / full) * 5 : 0) })
      if (me.pulse >= 0) me.pulse += dt * 0.55
      const wide = (d: number): number => {
        const swell = me.pulse >= 0 ? Math.max(0, 1 - Math.abs(d - me.pulse) / 14) * 3.5 : 0
        return (Math.min(1, 0.35 + d / 16) * (6 + Math.sin(d * 0.23 - t * 0.03) * 1.1 + Math.sin(d * 0.11 + t * 0.021)) + swell) * close
      }
      const layer = (of: number, more: number, c: number, a: number) => {
        for (let d = 0; d < reach; d += 2) {
          const h = Math.max(0, Math.round(wide(d) * of + more)), p = at(d)
          if (dx) px(g, p.x - 1, p.y - h, 2, h * 2 + 1, c, a)
          else px(g, p.x - h, p.y - 1, h * 2 + 1, 2, c, a)
        }
      }
      layer(1, 2, l.deep, 0.5)
      layer(1, 0, l.main, 0.95)
      layer(0.62, 0, l.light, 1)
      layer(0.26, 0, l.hot, 1)
      // knots of white run down it, two strands wound about it
      for (let d = (t * 0.32) % 24; d < reach; d += 24) blob(g, at(d).x, at(d).y, Math.max(1, wide(d) * 0.55), l.hot)
      for (let d = 4; d < reach; d += 2) for (const side of [0, PI]) {
        const o = Math.sin(d * 0.16 - t * 0.022 + side) * (wide(d) + 3), p = at(d)
        px(g, p.x + (dx ? 0 : o), p.y + (dx ? o : 0), 2, 2, Math.cos(d * 0.16 - t * 0.022 + side) > 0 ? l.light : l.deep)
      }
      // the lens it comes out of, and where it breaks
      if (dx) rim(g, tip.x, tip.y, 3, 10 * close, l.light)
      else rim(g, tip.x, tip.y, 10 * close, 4, l.light)
      const e = at(reach), r = (7 + Math.sin(t * 0.05) * 1.5) * close
      blob(g, e.x, e.y, r + 2, l.deep, 0.5)
      blob(g, e.x, e.y, r, l.main)
      blob(g, e.x, e.y, r * 0.65, l.light)
      blob(g, e.x, e.y, r * 0.35, l.hot)
      if (t - splash > 60 && close === 1) {
        splash = t
        const a = Math.atan2(-dy, -dx)
        k.spray(e.x, e.y, { look: 'arcane', n: 3, angle: [a - 1.3, a + 1.3], speed: [40, 110], life: [160, 340], drag: 2 })
      }
    }, life + 2500)
    g.setDepth(s.dv[1] < 0 ? standing(f.y) - 0.6 : AIR)
  },
  'arcane-torrent:volley': (s) => {
    const k = s.kit
    const me = torrents.get(s.c.who ?? '')
    if (me) {
      me.dv = s.dv
      me.len = s.c.lines?.[0]?.len ?? me.len
      me.until = performance.now() + ((s.c.count ?? 1) <= 1 ? 200 : 480)
      me.pulse = 0
    }
    k.recoil(s.c.who, -s.dv[0] * 1.2, -s.dv[1] * 1.2)
    k.sfx('magic2', 0.2, 0.9 + (s.c.n ?? 0) * 0.07)
    k.shake(0.9, 160)
    for (const h of s.hits()) {
      const p = s.hitP(h), t = 20 + Math.hypot(p.x - s.me.x, p.y - s.me.y) / 0.55
      s.land(h, t, { bare: true })
      s.after(t, () => {
        const q = s.hitP(h)
        k.spark(q.x, q.y, { look: 'arcane', size: 13, n: 5 })
        k.show('mage-rune', q.x + rnd(-7, 7), q.y - 6, { look: 'arcane', dx: rnd(-6, 6), dy: -12, ms: 380, fade: 180 })
      })
    }
  },
  /** Force with no colour of its own: the air drawn in to the caster, then flung off — a wall of it seen by its edge and the dust, and everyone thrown back. */
  'kinetic-wave': (s) => {
    const k = s.kit
    const f = s.feet
    const r = ((s.c.range ?? 2) + 1.2) * T
    const T0 = 130
    channel(s, 'arcane', T0, 17, 0)
    k.ring(f.x, f.y - 2, { look: 'steel', r: Math.round(r * 0.8), ms: T0, inward: true })
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * PI * 2
      k.shot({ x: f.x + Math.cos(a) * r * 0.8, y: f.y - 4 + Math.sin(a) * r * 0.5 }, { x: f.x, y: f.y - 8 }, { art: 'needle', look: 'steel', ms: T0, scale: 0.7, ease: 'Quad.easeIn' })
    }
    k.hop(s.c.who, 5, T0 + 60)
    k.sfx('wind', 0.3, 1.5)
    s.after(T0, () => {
      k.sfx('boom', 0.42, 1.1)
      k.sfx('whoosh', 0.4, 0.7)
      k.shake(2.6)
      k.stop(35)
      k.decal(f.x, f.y, { look: 'earth', kind: 'crack', r: 17, ms: 1500 })
      const steel = k.look('steel'), vio = k.look('arcane')
      const span = 300
      // the wall: a dome's edge thrown out, thick at first, thinning as it goes; behind it a second, violet
      live(s, AIR - 3, (g, t) => {
        const q = t / span
        if (q >= 1) return false
        const o = 1 - (1 - q) ** 2.2
        const rx = 6 + r * o, ry = rx * 0.62
        const thick = Math.max(1, Math.round(6 * (1 - q)))
        for (let i = 0; i < thick; i++) rim(g, f.x, f.y - 6, rx - i, ry - i * 0.7, i === 0 ? steel.main : i < 3 ? steel.hot : steel.light, (1 - q * 0.7) * (i < 3 ? 1 : 0.55))
        rim(g, f.x, f.y - 6, rx * 0.72, ry * 0.72, vio.light, 0.8 * (1 - q))
        blob(g, f.x, f.y - 6, rx * 0.95, 0xffffff, 0.16 * (1 - q), 0.62)
      }, span + 60)
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * PI * 2 + rnd(-0.1, 0.1), c = Math.cos(a), v = Math.sin(a) * 0.62
        k.show(i % 3 ? 'mage-rock' : 'needle', f.x + c * 10, f.y - 2 + v * 10, { look: i % 3 ? 'earth' : 'steel', angle: (a * 180) / PI, dx: c * r * rnd(0.7, 1.05), dy: v * r * rnd(0.7, 1.05), ms: rnd(280, 440), fade: 130, turn: i % 3 ? 300 : 0 })
        if (i % 2) s.after(60 + i * 8, () => k.puff(f.x + c * r * 0.62, f.y + v * r * 0.62, { look: 'earth', r: 5, n: 2, spread: 5, ms: 480 }))
      }
    })
    for (const h of s.hits()) {
      const p = s.hitP(h), m = s.c.moves?.find((m) => m.id === s.c.hits?.[h]?.id)
      const a0 = m ? { x: feetOf(m).x, y: feetOf(m).y - 9 } : p
      const t = T0 + Math.hypot(a0.x - f.x, a0.y - f.y + 9) / 0.45
      const a = Math.atan2(a0.y - f.y + 9, a0.x - f.x)
      s.land(h, t, { bare: true })
      s.after(t, () => {
        k.sonic(a0.x, a0.y, { dir: (a * 180) / PI, r: 13, look: 'steel', ms: 260 })
        k.spark(a0.x, a0.y, { look: 'steel', size: 17, n: 7 })
        k.sfx('thud', 0.34, 0.9)
      })
      if (m) thrown(s, m, t, 230, {
        arc: 10,
        onLand: (q) => (k.puff(q.x, q.y - 1, { look: 'earth', n: 4, spread: 8, r: 5 }), k.spray(q.x, q.y - 1, { look: 'earth', n: 6, angle: [-PI, 0], speed: [20, 70], gravity: 200, life: [220, 380], floor: 2 }), k.sfx('fell', 0.2, 1.2)),
      })
    }
  },

  // ------------------------------------------------------------------ the Cryomancer's

  /** A star of ice called down: its circle on the ground, its shadow growing, the thing itself from the north-west trailing cold; where it breaks, a crown of crystal and ground left frozen. */
  comet: (s) => {
    const k = s.kit
    const p = s.cell(s.c.at ?? s.c)
    const r = ((s.c.radius ?? 1) + 0.5) * T
    const FALL = 260, LAND = 560
    channel(s, 'frost', 280, 20, 8)
    k.sfx('charge', 0.26, 1.6)
    seal(s, p, 'frost', r + 5, LAND)
    for (const m of s.c.made ?? []) k.hide(m.id, LAND + 60)
    const from = { x: p.x - 92, y: p.y - 165 }
    live(s, GROUND + 0.6, (g, t) => {
      if (t > LAND) return false
      const q = Math.max(0, (t - FALL) / (LAND - FALL))
      blob(g, p.x, p.y, 3 + q * 12, 0x081428, 0.18 + q * 0.3, 0.5)
    }, LAND + 100)
    s.after(FALL, () => k.sfx('whoosh', 0.4, 0.6))
    k.shot(from, { x: p.x, y: p.y - 4 }, { art: 'mage-comet', look: 'frost', ms: LAND - FALL, delay: FALL, ease: 'Quad.easeIn', trail: 2, glow: 26, streak: 44, scale: 1.5 })
    for (let i = 0; i < 9; i++) s.after(FALL + 40 + i * 28, () => {
      const q = ((40 + i * 28) / (LAND - FALL)) ** 2
      k.show('snow', from.x + (p.x - from.x) * q + rnd(-7, 7), from.y + (p.y - from.y) * q + rnd(-7, 7), { look: 'frost', ms: 620, dy: 14, dx: rnd(-8, 4), turn: 140, fade: 300 })
    })
    s.after(LAND, () => {
      k.flash(0xc8f0ff, 0.12, 200)
      k.stop(65)
      k.shake(4, 300)
      k.sfx('crash', 0.5, 0.9)
      k.sfx('ice', 0.55, 0.7)
      k.sfx('boom', 0.35, 0.9)
      k.glow(p.x, p.y - 4, { look: 'frost', r: 34, ms: 260, alpha: 0.7 })
      k.decal(p.x, p.y, { look: 'frost', kind: 'frost', r: Math.round(r + 6), ms: 2600 })
      for (let i = 0; i < 3; i++) k.ring(p.x, p.y, { look: 'frost', r: Math.round(r * (1.5 - i * 0.3)), ms: 340, delay: i * 55 })
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * PI * 2 + rnd(-0.15, 0.15), d = rnd(24, 48)
        k.show(i % 2 ? 'shard' : 'mage-icicle', p.x, p.y - 6, { look: 'frost', angle: (a * 180) / PI, dx: Math.cos(a) * d, dy: Math.sin(a) * d * 0.7, ms: rnd(260, 420), fade: 140, scale: i % 2 ? 1 : 0.7 })
      }
      k.spray(p.x, p.y - 6, { look: 'frost', n: 24, angle: [-PI, 0], speed: [50, 170], gravity: 260, life: [360, 720], size: [1, 3], floor: 8 })
      k.puff(p.x, p.y, { look: 'frost', n: 7, spread: r, r: 8, tones: [1, 2, 3], ms: 700, alpha: 0.75, rise: 10 })
    })
    // the crown: tall in the middle, leaning out
    k.spike(p.x, p.y + 5, { look: 'frost', h: 40, w: 17, hold: 620, delay: LAND + 20 })
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * PI * 2
      k.spike(p.x + Math.cos(a) * r * (i % 2 ? 0.55 : 0.92), p.y + Math.sin(a) * r * 0.62 + 5, { look: 'frost', h: i % 2 ? 28 : 18, w: i % 2 ? 13 : 9, hold: 480 + i * 30, delay: LAND + 30 + (i % 2 ? 0 : 60), flipX: Math.cos(a) > 0 })
    }
    for (const h of s.hits()) s.land(h, LAND + Math.min(80, Math.hypot(s.hitP(h).x - p.x, s.hitP(h).y - p.y) * 1.6), { size: 2, look: 'frost', sound: false })
    onHits((st, q, h) => chill(st, q, h, true))(s)
    for (const m of s.c.made ?? []) s.after(LAND + 300 + rnd(0, 700), () => k.show('glint', s.cell(m).x + rnd(-5, 5), s.cell(m).y + rnd(-5, 3), { look: 'frost', ms: 380, fade: 200, turn: 90 }))
  },
  /** Six plates of ice drawn up from a flake's rim, whirled in and locked about the caster; three stay on, turning slowly before and behind. */
  'ice-barrier': (s) => {
    const k = s.kit
    const f = s.feet
    const LOCK = 620
    const life = Math.min(6000, (s.c.ticks ?? 60) * 100)
    channel(s, 'frost', LOCK, 22, 6)
    k.sfx('ice', 0.36, 1.3)
    k.sfx('charge', 0.2, 1.7)
    const key = k.art('mage-plate', 'frost')
    const plates: Img[] = Array.from({ length: 6 }, () => k.scene.add.image(f.x, f.y, key).setAlpha(0))
    let locked = false
    live(s, AIR, (g, t) => {
      const c = k.feet(s.c.who, s.c.x, s.c.y)
      if (t >= life) return plates.forEach((p) => p.destroy()), false
      const q = Math.min(1, t / LOCK), ease = 1 - (1 - q) ** 3
      const late = Math.max(0, t - LOCK)
      plates.forEach((p, i) => {
        if (!p.active) return
        const stay = i % 2 === 0
        const a = (i / 6) * PI * 2 + ease * PI * 2.6 + late * 0.0017
        const rx = 30 - ease * 14 , y = c.y - 1 - ease * 9 + Math.sin(a) * rx * 0.42
        p.setPosition(Math.round(c.x + Math.cos(a) * rx), Math.round(y)).setDepth(standing(c.y) + (Math.sin(a) > 0 ? 0.6 : -0.6))
        // seen edge on at either side of the ring, full at the front and back
        p.setScale(Math.max(0.35, Math.abs(Math.sin(a)) * 0.6 + 0.45) * (0.7 + ease * 0.5), 0.8 + ease * 0.5)
        p.setAlpha(Math.min(1, t / 90) * (stay ? Math.min(1, (life - t) / 400) : Math.max(0, 1 - Math.max(0, late - 260) / 340)) * (late > 700 ? 0.72 : 1))
      })
      if (!locked && t >= LOCK) {
        locked = true
        k.ring(c.x, c.y - 2, { look: 'frost', r: 24, ms: 320 })
        k.ring(c.x, c.y - 9, { look: 'frost', r: 18, ms: 260, air: true })
        k.tint(s.c.who, 0xc8f0ff, 110)
        k.show('glint', c.x + 7, c.y - 18, { look: 'frost', ms: 300, turn: 90, scale: 1.4 })
        k.spray(c.x, c.y - 9, { look: 'frost', n: 14, speed: [50, 110], life: [240, 460], drag: 3 })
        k.decal(c.x, c.y, { look: 'frost', kind: 'frost', r: 18, ms: 1500 })
        k.sfx('ice', 0.45, 0.9)
        k.sfx('close', 0.2, 1.6)
        k.shake(1)
      }
      // the shell's edge, told only as it shuts
      if (late > 0 && late < 420) rim(g, c.x, c.y - 9, 17, 15, 0xc8f0ff, 0.9 * (1 - late / 420))
    }, life + 200)
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * PI * 2
      k.spike(f.x + Math.cos(a) * 24, f.y + Math.sin(a) * 11 + 2, { look: 'frost', h: 13, w: 7, hold: 160, delay: i * 35, flipX: Math.cos(a) > 0 })
    }
  },
  /** All that is frozen, colder still: threads of frost from the staff to each, the light gone blue, then one white beat with no sound in it, and every one of them shatters at once. */
  'absolute-zero': (s) => {
    const k = s.kit
    const T0 = 420
    const tip = staff(s)
    k.dim(0.5, T0 + 260, 0x041430)
    channel(s, 'frost', T0, 24, 10)
    k.hop(s.c.who, 5, T0)
    k.sfx('charge', 0.4, 0.6)
    k.sfx('shimmer', 0.25, 0.6)
    const l = k.look('frost')
    s.hits().forEach((h, i) => {
      const p = s.hitP(h), kind = s.c.hits?.[h]?.n === 1
      seal(s, { x: p.x, y: p.y + 9 }, 'frost', 15, T0, 40)
      const pts = jags(tip, p, 4, 9)
      live(s, AIR - 1, (g, t) => {
        if (t > T0) return false
        const n = Math.ceil(Math.min(1, t / 200) * (pts.length - 1))
        for (let j = 0; j < n; j++) line(g, pts[j], pts[j + 1], l.main, 1), j % 2 && px(g, pts[j].x - 1, pts[j].y - 1, 3, 3, l.hot)
      }, T0 + 100)
      for (const [x, hh] of [[-8, 20], [8, 23], [0, 15]]) k.spike(p.x + x, p.y + (x ? 8 : 12), { look: 'frost', h: hh, w: 9, hold: Math.max(40, T0 - 290), delay: 130 + i * 10, flipX: x > 0 })
      s.after(150, () => k.tint(s.c.hits?.[h]?.id, 0xc8f0ff, T0 - 160))
      s.land(h, T0, { bare: true })
      s.after(T0, () => {
        const q = s.hitP(h)
        for (let j = 0; j < (kind ? 12 : 7); j++) {
          const a = (j / (kind ? 12 : 7)) * PI * 2 + rnd(-0.2, 0.2), d = rnd(20, 40)
          k.show(j % 3 ? 'shard' : 'mage-icicle', q.x, q.y, { look: 'frost', angle: (a * 180) / PI, dx: Math.cos(a) * d, dy: Math.sin(a) * d * 0.8, ms: rnd(300, 520), fade: 180, scale: j % 3 ? 1.2 : 0.8 })
        }
        k.spray(q.x, q.y, { look: 'frost', n: 20, speed: [60, 190], gravity: 280, life: [360, 760], size: [1, 4], floor: 9 })
        k.ring(q.x, q.y + 8, { look: 'frost', r: 28, ms: 380 })
        k.ring(q.x, q.y, { look: 'frost', r: 20, ms: 300, air: true })
        k.decal(q.x, q.y + 8, { look: 'frost', kind: 'frost', r: 17, ms: 2000 })
        k.puff(q.x, q.y + 4, { look: 'frost', n: 4, spread: 12, r: 7, tones: [1, 2, 3], ms: 800, alpha: 0.7, rise: 12 })
      })
    })
    s.after(T0, () => {
      // the white beat: everything held, nothing heard
      k.flash(0xffffff, 0.3, 130)
      k.stop(130)
      k.after(12, () => {
        k.sfx('crash', 0.6, 0.8)
        k.sfx('ice', 0.6, 0.6)
        k.sfx('boom2', 0.35, 1.1)
        k.shake(4.4, 340)
      })
      const c = s.me
      for (let i = 0; i < 18; i++) k.show('snow', c.x + rnd(-90, 90), c.y - rnd(20, 100), { look: 'frost', ms: rnd(900, 1500), dy: rnd(24, 46), dx: rnd(-12, 12), turn: 160, fade: 500, delay: 120 + i * 25, scale: pick([0.6, 1]) })
    })
  },

  // ------------------------------------------------------------------ the Pyromancer's

  /** An ember lobbed into one: it beats in the breast like a second heart, quicker and quicker, till it is let out. */
  'living-bomb': (s) => {
    const k = s.kit
    const at = s.c.at ?? s.c
    const id = s.c.at?.id
    const heart = (): P => k.chest(id, at.x, at.y)
    const life = (s.c.ticks ?? 30) * 100
    const PLANT = 400
    channel(s, 'fire', 170, 18, 5)
    k.sfx('charge', 0.2, 1.8)
    k.swing(s.c.who, s.c.dir)
    k.shot(staff(s), heart(), { art: 'mage-sun-small', look: 'fire', ms: PLANT - 170, delay: 170, arc: 22, trail: 2, glow: 14 })
    for (const h of s.hits()) s.land(h, PLANT, { size: 1, look: 'fire', sound: 'fire' })
    s.after(PLANT, () => {
      const p = heart()
      k.ring(p.x, p.y, { look: 'fire', r: 16, ms: 260, air: true, inward: true })
      k.spray(p.x, p.y, { look: 'fire', n: 9, speed: [30, 80], life: [200, 420] })
      k.sfx('flame', 0.3, 1.2)
    })
    // the ember, seen through whoever carries it: it swells at each beat, and the beats close up
    const beats: number[] = []
    for (let t = PLANT + 120, gap = 520; t < life - 30; t += gap, gap = Math.max(85, gap * 0.8)) beats.push(t)
    const l = k.look('fire')
    let n = 0, since = 999
    live(s, AIR - 2, (g, t, dt) => {
      if (t >= life || (id && !k.host.viewOf(id))) return false
      if (t < PLANT) return
      since += dt
      const near = (t - PLANT) / (life - PLANT)
      const p = heart()
      if (n < beats.length && t >= beats[n]) {
        n++
        since = 0
        k.sfx('step', 0.18 + near * 0.16, 1 + near * 0.9)
        k.ring(p.x, p.y, { look: 'fire', r: Math.round(9 + near * 9), ms: 190, air: true, inward: true })
        if (near > 0.45) k.tint(id, near > 0.8 ? 0xfff6c8 : 0xffb060, 50)
        k.spray(p.x, p.y, { look: 'fire', n: 2 + Math.round(near * 5), angle: [-PI * 0.9, -PI * 0.1], speed: [20, 70], gravity: -40, life: [240, 460], ramp: [1, 2, 3, 5] })
      }
      const r = 2.4 + near * 2.4 + Math.max(0, 1 - since / 130) * (2 + near * 2.5)
      blob(g, p.x, p.y, r + 3, l.deep, 0.4)
      blob(g, p.x, p.y, r + 1, l.main)
      blob(g, p.x, p.y, r * 0.7, l.light)
      blob(g, p.x, p.y, r * 0.35, l.hot)
      // cracks of light run out from it as it comes near its time
      if (near > 0.4) for (let i = 0; i < 5; i++) {
        const a = (i / 5) * PI * 2 + 0.5, d = r + (near - 0.4) * 9
        line(g, p, { x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d }, l.light)
      }
    }, life + 100)
  },
  'living-bomb:fall': (s) => {
    const k = s.kit
    const at = s.c.at ?? s.c
    const p = k.chest(s.c.at?.id, at.x, at.y), g = { x: p.x, y: p.y + 8 }
    const r = ((s.c.radius ?? 1) + 0.5) * T
    k.flash(0xffa040, 0.13, 220)
    k.stop(65)
    k.shake(4, 320)
    k.sfx('explosion', 0.55, 0.9)
    k.sfx('blast', 0.35, 1.1)
    k.show('mage-sun', p.x, p.y, { look: 'fire', ms: 190, fade: 100, grow: 2.1 })
    k.glow(p.x, p.y, { look: 'fire', r: 40, ms: 320, alpha: 0.8 })
    for (let i = 0; i < 3; i++) k.ring(g.x, g.y, { look: 'fire', r: Math.round(r * (1.55 - i * 0.35)), ms: 340, delay: i * 50 })
    // what was in it thrown out, a ball a side, each bursting where it falls
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * PI * 2 + rnd(-0.12, 0.12), d = r * rnd(1.15, 1.5)
      const e = { x: g.x + Math.cos(a) * d, y: g.y + Math.sin(a) * d * 0.75 }
      const ms = rnd(230, 340)
      k.shot(p, e, { art: 'mage-ember', look: 'fire', ms, arc: 18, trail: 2, onArrive: () => (k.flame(e.x, e.y + 2, { h: 11, ms: 420 }), k.spray(e.x, e.y, { look: 'fire', n: 4, angle: [-PI, 0], speed: [20, 60], life: [200, 380] })) })
    }
    k.decal(g.x, g.y, { look: 'earth', kind: 'crack', r: 14, ms: 2000 })
    k.decal(g.x, g.y, { look: 'fire', kind: 'scorch', r: Math.round(r), ms: 2200 })
    for (const c of s.c.cells ?? []) {
      const q = s.cell(c)
      k.flame(q.x + rnd(-3, 3), q.y + 6, { h: pick([18, 22, 26]), ms: rnd(380, 760), delay: Math.hypot(q.x - g.x, q.y - g.y) * 2.4 })
    }
    k.spray(p.x, p.y, { look: 'fire', n: 26, speed: [60, 200], gravity: 60, life: [360, 800], size: [1, 4], ramp: [1, 2, 3, 4, 5], drag: 1.5 })
    k.puff(p.x, p.y - 6, { look: 'earth', n: 6, spread: r * 0.8, r: 8, tones: [4, 5, 5], ms: 900, rise: 22, delay: 140, alpha: 0.6 })
    s.hits().forEach((h) => s.land(h, Math.min(110, Math.hypot(s.hitP(h).x - p.x, s.hitP(h).y - p.y) * 2.2), { size: 2, look: 'fire', sound: false }))
    onHits((st, q) => sear(st, q, 14))(s)
  },
  /** The staff struck on the ground; a circle shut ahead, and out of it a column of standing fire as wide as the circle. */
  flamestrike: (s) => {
    const k = s.kit
    const p = s.cell(s.c.at ?? s.c)
    const T0 = 300
    const r = 1.5 * T
    channel(s, 'fire', T0 - 40, 19, 6)
    k.lunge(s.c.who, s.dv[0] * 4, s.dv[1] * 4)
    seal(s, p, 'fire', r + 5, T0)
    k.ring(p.x, p.y, { look: 'fire', r: Math.round(r + 6), ms: T0, inward: true })
    k.sfx('rumble', 0.4, 1.1)
    for (let i = 0; i < 7; i++) k.spray(p.x + rnd(-r, r) * 0.8, p.y + rnd(-r, r) * 0.5, { look: 'fire', n: 2, angle: [-PI * 0.6, -PI * 0.4], speed: [30, 80], gravity: -40, life: [200, 400], delay: 60 + i * 30 })
    for (const m of s.c.made ?? []) k.hide(m.id, T0 + 120)
    const l = k.look('fire')
    s.after(T0, () => {
      k.flash(0xff8a30, 0.11, 200)
      k.stop(50)
      k.shake(3.6, 300)
      k.sfx('blaze', 0.55, 0.9)
      k.sfx('explosion', 0.35, 1.2)
      k.decal(p.x, p.y, { look: 'fire', kind: 'scorch', r: Math.round(r + 4), ms: 2600 })
      for (let i = 0; i < 2; i++) k.ring(p.x, p.y, { look: 'fire', r: Math.round(r * (1.5 - i * 0.35)), ms: 320, delay: i * 60 })
      // the column: licked at its edges, white down its heart, torn into tongues at its head
      const H = 104, LIFE = 520
      live(s, standing(p.y + 6), (g, t) => {
        if (t >= LIFE) return false
        const up = Math.min(1, t / 90), out = Math.max(0, (t - 230) / (LIFE - 230))
        const h = H * up, w0 = (r - 3) * (1 - out ** 1.4)
        for (const [of, c, a] of [[1.12, l.deep, 0.75], [0.94, l.main, 1], [0.62, l.light, 1], [0.3, l.hot, 1]] as const) {
          for (let y = 0; y < h * (of > 0.9 ? 1 : 0.55 + of * 0.45); y += 2) {
            const v = y / H
            const taper = v > 0.55 ? Math.max(0, 1 - ((v - 0.55) / 0.45) ** 1.3) : 1 + (0.12 - Math.min(0.12, v)) * 2.2
            const w = w0 * of * taper * (0.86 + 0.14 * Math.sin(y * 0.21 + t * 0.045)) + Math.sin(y * 0.5 + t * 0.06) * 1.2
            if (w < 0.6) continue
            px(g, p.x - w + Math.sin(y * 0.09 + t * 0.03) * 3 * v, p.y + 6 - y, w * 2, 2, c, a)
          }
        }
      }, LIFE + 60)
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * PI * 2
        k.flame(p.x + Math.cos(a) * r * 0.95, p.y + 5 + Math.sin(a) * r * 0.6, { h: pick([18, 24, 30]), ms: rnd(420, 760), delay: rnd(0, 90) })
      }
      k.spray(p.x, p.y - 20, { look: 'fire', n: 30, angle: [-PI * 0.75, -PI * 0.25], speed: [70, 210], gravity: 30, life: [420, 950], spread: r * 0.7, size: [1, 3], ramp: [1, 2, 3, 4, 5] })
      k.puff(p.x, p.y - 70, { look: 'earth', n: 5, spread: 18, r: 8, tones: [4, 5, 5], ms: 900, rise: 24, delay: 260, alpha: 0.5 })
    })
    s.hits().forEach((h, i) => s.land(h, T0 + 20 + i * 25, { size: 2, look: 'fire', sound: false }))
    onHits((st, q) => sear(st, q, 14))(s)
    for (const m of s.c.made ?? []) for (let j = 0; j < 3; j++) {
      const q = s.cell(m)
      k.spray(q.x, q.y, { look: 'fire', n: 2, angle: [-PI * 0.65, -PI * 0.35], speed: [15, 45], gravity: -30, life: [420, 800], spread: 6, delay: T0 + 500 + j * 380 + rnd(0, 200) })
    }
  },
  /** The bird: it opens out of the caster's own circle, goes down the lane with its wings over all three rows and burns out at the end of it — and its ashes come home and make whole. */
  'phoenix-flight': (s) => {
    const k = s.kit
    const [dx, dy] = s.dv
    const range = s.c.range ?? 7
    const T0 = 280, SPEED = 0.3
    const from = { x: s.from.x + dx * 6, y: s.from.y + dy * 6 }
    const L = range * T, fly = L / SPEED
    const END = T0 + fly
    k.dim(0.36, END + 200, 0x1a0604)
    channel(s, 'fire', T0, 24, 10)
    k.hop(s.c.who, 5, T0 + 60)
    k.sfx('charge', 0.36, 1)
    k.glow(s.me.x, s.me.y, { look: 'fire', r: 26, ms: T0 + 60, alpha: 0.6, grow: 0.5 })
    s.after(T0, () => {
      k.sfx('bird', 0.45, 0.6)
      k.sfx('fireball', 0.45, 0.8)
      k.sfx('wings', 0.35, 0.8)
      k.recoil(s.c.who, -dx * 3, -dy * 3)
      k.swing(s.c.who, s.c.dir)
      k.ring(from.x, from.y + 6, { look: 'fire', r: 26, ms: 300 })
      k.shake(2.4)
      const wings = [k.art('mage-phoenix-a', 'fire'), k.art('mage-phoenix-b', 'fire')]
      const bird = k.scene.add.image(from.x, from.y, wings[0]).setDepth(AIR).setAngle(s.deg)
      const light = k.scene.add.image(from.x, from.y, 'glow').setTint(k.look('fire').main).setDepth(AIR - 1).setAlpha(0.6)
      let shed = 0
      live(s, GROUND + 0.6, (g, t) => {
        const q = Math.min(1, t / fly), d = q * L
        if (q >= 1) return bird.destroy(), light.destroy(), false
        const p = { x: from.x + dx * d, y: from.y + dy * d - 4 }
        bird.setTexture(wings[Math.floor(t / 85) % 2]).setPosition(Math.round(p.x), Math.round(p.y)).setScale(Math.min(1.25, 0.4 + t / 120))
        light.setPosition(p.x, p.y).setScale(1.15 + Math.sin(t * 0.03) * 0.1)
        blob(g, p.x, p.y + 14, 13, 0x1a0604, 0.3, 0.5)
        // plumes let fall, fire left standing in the rows it has passed over
        while (shed < d) {
          const b = { x: from.x + dx * (shed - 8), y: from.y + dy * (shed - 8) }
          for (const side of [-1, 0, 1]) {
            const q2 = { x: b.x + dy * side * T + rnd(-4, 4), y: b.y + dx * side * T + 10 + rnd(-3, 3) }
            k.flame(q2.x, q2.y, { h: side ? pick([12, 16]) : pick([18, 22]), ms: rnd(420, 820) })
          }
          k.show('plume', b.x + rnd(-16, 16), b.y + rnd(-12, 6), { look: 'fire', ms: 800, dy: 14, dx: rnd(-8, 8), angle: rnd(0, 360), turn: rnd(-150, 150), fade: 350 })
          if (Math.round(shed / T) % 2 === 0) k.decal(b.x, b.y + 9, { look: 'fire', kind: 'scorch', r: 15, ms: 1700 })
          shed += T
        }
        k.spray(p.x - dx * 14, p.y - dy * 14, { look: 'fire', n: 2, speed: [10, 50], gravity: -20, life: [260, 560], spread: 9, ramp: [1, 2, 3, 4, 5] })
      }, fly + 100)
    })
    for (const h of s.hits()) s.land(h, T0 + Math.max(30, (depthOf(s, s.c.hits![h]) * T - 6) / SPEED), { size: 2, look: 'fire', sound: 'hit2' })
    onHits((st, q) => sear(st, q, 15))(s)
    const end = { x: from.x + dx * L, y: from.y + dy * L }
    s.after(END, () => {
      k.sfx('explosion', 0.42, 1.2)
      k.shake(3, 260)
      k.show('mage-sun', end.x, end.y, { look: 'fire', ms: 170, fade: 90, grow: 1.9 })
      for (let i = 0; i < 2; i++) k.ring(end.x, end.y + 8, { look: 'fire', r: 34 - i * 10, ms: 340, delay: i * 60 })
      k.spray(end.x, end.y, { look: 'fire', n: 22, speed: [50, 170], life: [360, 760], drag: 2, ramp: [1, 2, 3, 4, 5] })
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * PI * 2
        k.show('plume', end.x, end.y, { look: 'fire', angle: (a * 180) / PI, dx: Math.cos(a) * rnd(20, 34), dy: Math.sin(a) * rnd(16, 26), ms: rnd(420, 700), fade: 260, turn: rnd(-90, 90) })
      }
    })
    // the ashes come home: gold, to the caster and whoever stands with it
    if (!s.c.on?.length) return
    for (const m of s.c.on) {
      const to = (): P => k.chest(m.id, m.x, m.y)
      s.after(END + 60, () => {
        for (let i = 0; i < 8; i++) k.shot({ x: end.x + rnd(-14, 14), y: end.y + rnd(-10, 10) }, to(), { art: i % 3 ? 'mage-mote' : 'plume', look: 'holy', ms: 330 + i * 24, delay: i * 16, arc: rnd(8, 30), trail: 5, scale: 0.8 })
      })
      s.after(END + 440, () => {
        const p = to(), f = k.feet(m.id, m.x, m.y)
        k.glow(p.x, p.y, { look: 'holy', r: 20, ms: 420, alpha: 0.7 })
        k.ring(f.x, f.y, { look: 'holy', r: 16, ms: 320 })
        k.spray(p.x, p.y + 5, { look: 'holy', n: 12, angle: [-PI * 0.7, -PI * 0.3], speed: [20, 55], gravity: -40, life: [420, 800], spread: 8 })
        k.tint(m.id, 0xfff4b8, 120)
        k.sfx('heal2', 0.3, 1.1)
      })
    }
  },

  // ------------------------------------------------------------------ the Stormcaller's

  /** One ball of lightning set rolling: the same ball from the staff to the end of its road, crawling with arcs, reaching out at each cell to whatever it passes. */
  'ball-lightning': (s) => {
    const k = s.kit
    const who = s.c.who ?? ''
    const first = s.cell(s.c.at ?? { x: s.c.x + s.dv[0], y: s.c.y + s.dv[1] })
    const tip = staff(s)
    const T0 = 90
    channel(s, 'storm', 160, 19, 6)
    k.swing(s.c.who, s.c.dir)
    k.sfx('charge', 0.32, 1.2)
    k.sfx('thunder', 0.22, 1.7)
    const me: Ball = { from: tip, to: { x: first.x, y: first.y - 5 }, t: -T0, ms: 160, until: performance.now() + 1100, burst: false }
    balls.set(who, me)
    const l = k.look('storm')
    let arcs: P[][] = [], beat = -1, scorched = 0
    live(s, AIR - 1, (g, t, dt) => {
      me.t += dt
      const q = Math.min(1, Math.max(0, me.t / me.ms))
      const p = { x: me.from.x + (me.to.x - me.from.x) * q, y: me.from.y + (me.to.y - me.from.y) * q + Math.sin(t * 0.012) * 1.5 }
      me.at = p
      if (me.burst || performance.now() > me.until) {
        if (balls.get(who) === me) balls.delete(who)
        k.sfx('thunder', 0.42, 1.1)
        k.shake(2.4)
        k.show('mage-sun', p.x, p.y, { look: 'storm', ms: 150, fade: 80, grow: 1.7 })
        for (let i = 0; i < 2; i++) k.ring(p.x, p.y + 6, { look: 'storm', r: 28 - i * 9, ms: 300, delay: i * 50 })
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * PI * 2 + rnd(-0.2, 0.2)
          arc(s, p, { x: p.x + Math.cos(a) * rnd(20, 32), y: p.y + 4 + Math.sin(a) * rnd(12, 22) }, { ms: 170, delay: rnd(0, 60) })
        }
        k.spray(p.x, p.y, { look: 'storm', n: 16, speed: [60, 170], life: [220, 480], drag: 2 })
        return false
      }
      const grown = Math.min(1, t / 200), r = (7.5 + Math.sin(t * 0.04) * 0.8) * (0.4 + 0.6 * grown)
      // its light and its shadow on the ground, its core, the arcs crawling over and off it
      blob(g, p.x, p.y + 11, r + 5, l.deep, 0.28, 0.45)
      blob(g, p.x, p.y, r + 4, l.deep, 0.3)
      blob(g, p.x, p.y, r + 1, l.deep)
      blob(g, p.x, p.y, r, l.main)
      blob(g, p.x - 1, p.y - 1, r * 0.72, l.light)
      blob(g, p.x - 1, p.y - 1, r * 0.42, l.hot)
      const b = Math.floor(t / 55)
      if (b !== beat) {
        beat = b
        arcs = Array.from({ length: 6 }, (_, i) => {
          const a = rnd(0, PI * 2), out = i < 3 ? rnd(13, 21) : rnd(8, 11)
          return jags({ x: Math.cos(a) * r * 0.5, y: Math.sin(a) * r * 0.5 }, { x: Math.cos(a + rnd(-0.7, 0.7)) * out, y: Math.sin(a + rnd(-0.7, 0.7)) * out * 0.9 }, 3, 4)
        })
      }
      for (const pts of arcs) for (let i = 0; i + 1 < pts.length; i++) line(g, { x: p.x + pts[i].x, y: p.y + pts[i].y }, { x: p.x + pts[i + 1].x, y: p.y + pts[i + 1].y }, i % 2 ? l.main : l.hot)
      if (t - scorched > 170 && t > 260) {
        scorched = t
        k.decal(p.x, p.y + 10, { look: 'earth', kind: 'scorch', r: 6, ms: 1300 })
        k.spray(p.x, p.y + 9, { look: 'storm', n: 3, angle: [-PI, 0], speed: [30, 80], gravity: 160, life: [200, 380], floor: 3 })
      }
    }, 9000)
  },
  'ball-lightning:volley': (s) => {
    const k = s.kit
    const me = balls.get(s.c.who ?? '')
    const cell = s.cell(s.c.at ?? s.c), here = { x: cell.x, y: cell.y - 5 }
    const p = (): P => me?.at ?? here
    const last = (s.c.count ?? 1) <= 1
    const T0 = s.c.n ? 30 : 130
    s.after(T0, () => {
      const q = p()
      k.ring(q.x, q.y + 9, { look: 'storm', r: 26, ms: 260 })
      k.sfx('thunder', 0.26, rnd(1.3, 1.6))
      k.shake(1.2)
      for (let i = 0; i < 3; i++) {
        const a = rnd(0, PI * 2)
        arc(s, p, { x: q.x + Math.cos(a) * 22, y: q.y + 8 + Math.sin(a) * 13 }, { ms: 140, delay: i * 30 })
      }
    })
    s.hits().forEach((h, i) => {
      const t = T0 + 20 + i * 45
      s.land(h, t, { size: 1, look: 'storm', sound: 'hit3' })
      s.after(t, () => (k.bolt(p(), s.hitP(h), { look: 'storm', forks: 2, w: 2, ms: 200 }), shock(s, s.hitP(h), 1)))
    })
    if (!me) return
    me.until = performance.now() + 640
    // rolled on to the next cell, there by the next beat
    s.after(T0 + 10, () => {
      if (last) return void s.after(130, () => (me.burst = true))
      me.from = me.at ?? here
      me.to = { x: here.x + s.dv[0] * T, y: here.y + s.dv[1] * T }
      me.t = 0
      me.ms = 440
    })
  },
  /** The other way about: everything near caught on a leash of lightning and dragged in to the staff. */
  magnetize: (s) => {
    const k = s.kit
    const f = s.feet
    const r = ((s.c.range ?? 4) + 0.5) * T
    const T0 = 170, DRAG = 260
    channel(s, 'storm', T0 + DRAG, 20, 4)
    k.sfx('charge', 0.36, 0.9)
    // the pull itself: rings closing, one after another, needles of light run in along the ground
    for (let i = 0; i < 4; i++) k.ring(f.x, f.y - 2, { look: 'storm', r: Math.round(r * (1 - i * 0.12)), ms: 330, delay: i * 80, inward: true })
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * PI * 2 + rnd(-0.1, 0.1)
      k.shot({ x: f.x + Math.cos(a) * r, y: f.y + Math.sin(a) * r * 0.7 }, { x: f.x + Math.cos(a) * 6, y: f.y - 6 + Math.sin(a) * 4 }, { art: 'needle', look: 'storm', ms: rnd(200, 330), delay: rnd(0, 230), ease: 'Quad.easeIn', streak: 14 })
    }
    const tip = (): P => { const m = s.me; return { x: m.x, y: m.y - 9 } }
    const l = k.look('storm')
    s.after(T0, () => (k.sfx('thunder', 0.42, 1.2), k.shake(1.6)))
    s.hits().forEach((h) => {
      const m = s.c.moves?.find((m) => m.id === s.c.hits?.[h]?.id)
      const start = m ? { x: feetOf(m).x, y: feetOf(m).y - 9 } : s.hitP(h)
      let p = start
      s.land(h, T0, { bare: true })
      s.after(T0, () => {
        k.spark(start.x, start.y, { look: 'storm', size: 15, n: 5 })
        let pts: P[] = [], beat = -1
        live(s, AIR - 1, (g, t) => {
          if (t > (m ? DRAG : 170)) return false
          const b = Math.floor(t / 40)
          if (b !== beat) (beat = b), (pts = jags(tip(), p, 4, 7))
          crackle(g, pts, l, 2, false)
          rim(g, p.x, p.y, 9, 9, b % 2 ? l.hot : l.main)
        }, DRAG + 100)
      })
      if (m) {
        let n = 0
        thrown(s, m, T0, DRAG, {
          ease: 'Quad.easeIn',
          onMove: (q) => {
            p = q
            if (n++ % 3 === 0) k.puff(q.x, q.y + 9, { look: 'earth', r: 4, ms: 380 })
          },
          onLand: (q) => (shock(s, { x: q.x, y: q.y - 9 }, 2), k.sfx('thud', 0.26, 1.1)),
        })
      } else s.after(T0 + 40, () => shock(s, s.hitP(h), 2))
    })
    s.after(T0 + DRAG, () => {
      const q = tip()
      k.show('mage-sun-mid', q.x, q.y, { look: 'storm', ms: 150, fade: 70, grow: 0.3, scale: 1.4 })
      k.spark(q.x, q.y, { look: 'storm', size: 19, n: 8 })
      k.ring(f.x, f.y - 2, { look: 'storm', r: 22, ms: 240 })
      k.shake(1.8)
      k.sfx('hit3', 0.35, 0.8)
    })
  },
  /** A rod of light stood over one foe's head, going where it goes; and the sky, each time, down the rod. */
  'lightning-rod': (s) => {
    const k = s.kit
    const who = s.c.who ?? ''
    const at = s.c.at ?? s.c
    channel(s, 'storm', 240, 19, 6)
    k.swing(s.c.who, s.c.dir)
    k.hop(s.c.who, 4, 240)
    k.sfx('charge', 0.32, 1.5)
    const me: Rod = { id: s.c.at?.id, x: at.x, y: at.y, until: performance.now() + 1500, lit: 999, p: s.me }
    rods.set(who, me)
    const head = k.chest(me.id, at.x, at.y)
    arc(s, staff(s), { x: head.x, y: head.y - 40 }, { ms: 190, w: 2, jag: 5 })
    const l = k.look('storm')
    let out = 0
    live(s, AIR - 1, (g, t, dt) => {
      if (rods.get(who) !== me) return false
      if (performance.now() > me.until) out += dt
      if (out > 260) return void rods.delete(who), false
      const f = k.feet(me.id, me.x, me.y)
      // (it follows its foe a breath behind)
      const drawn = me.p === undefined || t < 20 ? 1 : Math.min(1, dt / 70)
      me.p = { x: me.p.x + (f.x - me.p.x) * drawn, y: me.p.y + (f.y - me.p.y) * drawn }
      me.lit += dt
      const a = (1 - out / 260) * Math.min(1, t / 160)
      const H = 46, foot = me.p.y - 19, x = me.p.x, drop = (1 - Math.min(1, t / 200)) * 60
      const top = foot - H - drop, hot = me.lit < 160
      // the rod: a steel hair with two collars, forked at its head; its circle on the ground turning under the foe
      for (let i = 0; i < 16; i++) {
        const b = (i / 16) * PI * 2 + t * 0.003
        px(g, x + Math.cos(b) * 13, me.p.y - 1 + Math.sin(b) * 6, 2, 1, i % 2 ? l.deep : l.main, a)
      }
      px(g, x - 2, top + 4, 5, H - 4, l.deep, a * 0.8)
      px(g, x - 1, top + 3, 3, H - 3, hot ? l.light : l.main, a)
      px(g, x, top, 1, H + 4, l.hot, a)
      for (const y of [0.3, 0.62]) px(g, x - 4, top + H * y, 9, 2, hot ? l.hot : l.light, a)
      for (const side of [-1, 1]) line(g, { x, y: top + 8 }, { x: x + side * 5, y: top + 1 }, l.light, 1, a)
      blob(g, x, top - 1, hot ? 4 : 2 + Math.sin(t * 0.02) * 0.6, l.hot, a)
      // small current climbing it
      const c = (t * 0.05) % H
      px(g, x - 3, foot - c, 2, 2, l.hot, a)
      px(g, x + 2, foot - ((c + H / 2) % H), 2, 2, l.hot, a)
    }, 20000)
    s.after(200, () => (k.sfx('stab', 0.2, 1.6), k.ring(me.p.x, me.p.y, { look: 'storm', r: 16, ms: 240 })))
  },
  'lightning-rod:volley': (s) => {
    const k = s.kit
    const at = s.c.at ?? s.c
    const me = rods.get(s.c.who ?? '')
    let t0 = s.c.n ? 40 : 240
    if (me) {
      if (me.id !== s.c.at?.id && s.c.n) {
        // its foe is down: it leaps to the next
        const to = k.feet(s.c.at?.id, at.x, at.y)
        arc(s, { x: me.p.x, y: me.p.y - 50 }, { x: to.x, y: to.y - 50 }, { ms: 200, w: 2, jag: 5 })
        t0 = 170
      }
      Object.assign(me, { id: s.c.at?.id, x: at.x, y: at.y, until: performance.now() + ((s.c.count ?? 1) <= 1 ? 600 : 1350) })
    }
    s.after(t0, () => {
      const f = me ? me.p : k.feet(s.c.at?.id, at.x, at.y)
      const g = { x: f.x, y: f.y }, top = { x: f.x, y: f.y - 66 }
      if (me) me.lit = 0
      k.bolt({ x: top.x + rnd(-14, 14), y: top.y - 110 }, top, { look: 'storm', forks: 3, w: 3, ms: 230 })
      k.beam(top, { x: g.x, y: g.y - 6 }, { look: 'storm', w: 5, ms: 200 })
      k.ring(g.x, g.y, { look: 'storm', r: 20, ms: 280 })
      k.decal(g.x, g.y, { look: 'earth', kind: 'scorch', r: 9, ms: 1500 })
      k.shake(2.2)
      k.sfx('thunder', 0.42, rnd(1, 1.2))
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * PI * 2 + rnd(0, 1.2)
        arc(s, g, { x: g.x + Math.cos(a) * 19, y: g.y + Math.sin(a) * 10 }, { ms: 150, delay: 30 + i * 20 })
      }
    })
    for (const h of s.hits()) s.land(h, t0 + 25, { size: 2, look: 'storm', sound: false })
    onHits((st, p) => shock(st, p, 1))(s)
  },
}
