// The cleric's shows (docs/skill-shows.md §5, §6), in the cleric's hand — light let down: a halo, a shaft from above, a
// star of four points where a blow lands, the ground made holy under it and out from it in steps, wings and feathers
// of light for the great ones, a long afterglow. No crescent, no turning circle, no ring thrown out as a shock. Each
// path turns it its own way: the Paladin's gold made solid (a shield, a hammer, the gate of heaven and its angel); the
// Avenger's dark side of the cloth (black flame come up from below, thorns, the lash; blood, penance); the
// Inquisitor's judgement (the brand let down, the eye opened above, irons, a sentence at the end of a count; doom).

import { AIR, GROUND, all, defineArt, gather, loose, standing, type Pow, type Show, type Stage } from '@openworld/runtime/src/render/fx/shows.ts'
import type { P } from '@openworld/runtime/src/render/fx/kit.ts'
import { selfMended } from './hands.ts'
import { T, drift, onHits, rnd } from './parts.ts'

const PI = Math.PI
const TAU = PI * 2
/** The cleric's light. */
const LIT = 'grace'
/** The colour one mended or blessed is lit a moment. */
const LIT_TINT = 0xfff0a8

/** A picture edged in its look's deep tone, so light shows on pale ground. */
const edged = (rows: string[]): string[] => {
  const w = Math.max(...rows.map((r) => r.length))
  const at = (x: number, y: number): string => rows[y]?.[x] ?? '.'
  return Array.from({ length: rows.length + 2 }, (_, y) =>
    Array.from({ length: w + 2 }, (_, x) => {
      const c = at(x - 1, y - 1)
      if (c !== '.') return c
      return at(x - 2, y - 1) !== '.' || at(x, y - 1) !== '.' || at(x - 1, y - 2) !== '.' || at(x - 1, y) !== '.' ? '4' : '.'
    }).join(''),
  )
}

// the cleric's own small pictures
/** A heretic's brand: a ring struck through with a saltire. */
defineArt('cleric-brand', ['..33333..', '.3.....3.', '32.3.3.23', '3..232..3', '3.32223.3', '3..232..3', '32.3.3.23', '.3.....3.', '..33333..'])
/** Pressed down: a chevron pointing at the ground. */
defineArt('cleric-down', edged(['2.....2', '22...22', '.22.22.', '..222..', '...2...']))
/** A nail (nail and wood), its point to the right. */
defineArt('cleric-nail', ['33.......', '3344443..', '332222221', '3344443..', '33.......'])
/** A hand bell. */
defineArt('cleric-bell', ['...44....', '..4334...', '..4224...', '.432234..', '.432234..', '43222234.', '432222234', '444444444', '...414...'])
/** A heart. */
defineArt('cleric-heart', edged(['.22.22.', '2112222', '2122222', '.22222.', '..222..', '...2...']))
/** A tall cross, flared at its ends. */
defineArt('cleric-rood', edged(['..222..', '..212..', '...1...', '2..1..2', '2211122', '2..1..2', '...1...', '...1...', '...1...', '...1...', '..212..', '..222..']))
/** A small cross (a word of a prayer going up). */
defineArt('cleric-cross', edged(['.1.', '212', '.1.', '.2.', '.2.']))
/** A plus of light, edged (a mending). */
defineArt('cleric-plus', ['..444..', '..424..', '4442444', '4221224', '4442444', '..424..', '..444..'])
/** A note of a psalm, edged. */
defineArt('cleric-note', ['...4444', '...4224', '...4..4', '...4..4', '.444.44', '4224.24', '4224.44', '.44....'])
/** A halo seen a little from above: its far rim light, its near rim gold. */
defineArt('cleric-halo', ['..3222222223..', '32..........23', '21..........12', '42..........24', '..4433333344..'])
/** A hammer of gold, its head to the right: a haft, a square head, edged. */
defineArt('cleric-maul', ['.........444444.', '.........4222214', '.........4222214', '4444444444222214', '4333333334221114', '4444444444222214', '.........4222214', '.........4222214', '.........444444.'])
/** A wing of light, its root at its right edge, its pinions hanging. */
const WING = [
  '......3333............',
  '....332222333.........',
  '..3322111122233.......',
  '.3221111111122233.....',
  '32211111111111222333..',
  '3211111111111111122233',
  '3211121111111111111122',
  '.321121121111111111223',
  '.32212212211211112233.',
  '..3223223223223333....',
  '..32.32.32332.........',
  '...3..3..3............',
]
defineArt('cleric-wing', WING)
/** A picture's tones changed for others (a wing of light gone black). */
const remap = (rows: string[], to: Record<string, string>): string[] => rows.map((r) => [...r].map((c) => to[c] ?? c).join(''))
/** The Avenger's wing: black, a violet edge. */
defineArt('cleric-fallen', remap(WING, { '1': '5', '2': '4' }))
/** A feather of ash. */
defineArt('cleric-ash', ['......4455......', '..445555555533..', '4445555555553333', '..445555555533..', '......4455......'])
/** The angel as it comes down: a robed shape under its halo, edged in gold, a cross on its breast (its left half and middle, mirrored). */
defineArt(
  'cleric-seraph',
  [
    '........333', '.......3...', '........333', '........444', '.......4333', '.......4311', '.......4311', '.......4431', '.....444233', '....4222233',
    '...42222234', '..422422244', '..424.42234', '..44..42234', '......42233', '......42223', '.....422223', '.....422222', '.....422222', '....4222322',
    '....4222322', '....4223222', '.....423222', '.....442322', '......44222', '.......4422', '........442', '.........44',
  ].map((r) => r + [...r.slice(0, -1)].reverse().join('')),
)
/** Light on its way down: a streak with its weight at its foot (an ordinary blow of the cross, seen coming). */
defineArt('cleric-fall', edged(['...3...', '...3...', '...2...', '..323..', '..323..', '..212..', '.32123.', '.32123.', '.21112.', '3211123', '.32123.', '..333..']))
/** A pyre laid: two brands crossed over a log. */
defineArt('cleric-pyre', ['55...............55', '.553...........355.', '..5533.......3355..', '....55333.33355....', '......5555555......', '....55333.33355....', '..5533.......3355..', '5555555555555555555', '5344443444434444435', '5555555555555555555'])
/** A black cross, a violet edge to it (the hill at the end of the road). */
defineArt('cleric-calvary', remap(edged(['..222..', '..212..', '...1...', '2..1..2', '2211122', '2..1..2', '...1...', '...1...', '...1...', '...1...', '..212..', '..222..']), { '1': '4', '2': '5', '4': '3' }))
/** A shield of light, edged, a cross on it. */
defineArt('cleric-ward', ['4444444444444', '4222222222224', '4222221222224', '4222221222224', '4211111111124', '4222221222224', '4222221222224', '.42222122224.', '.42222122224.', '..422212224..', '...4221224...', '....42124....', '.....444.....'])

// the larger pictures, drawn by rule: the gate of heaven (its frame, the leaves so far open; what shows in its mouth),
// a door of light, shafts of light, clouds
const grid = (w: number, h: number): string[][] => Array.from({ length: h }, () => Array<string>(w).fill('.'))
const rowsOf = (g: string[][]): string[] => g.map((r) => r.join(''))

const GW = 47, GH = 68, GCX = 23, SPR = 38, OW = 21, IW = 15
/** Inside a pointed arch of half-width `hw` on the gate's spring line, its legs down to the foot. */
const inArch = (x: number, y: number, hw: number): boolean => {
  const dx = Math.abs(x - GCX)
  if (dx > hw || y >= GH) return false
  if (y >= SPR) return true
  const r = hw * 1.5
  return Math.hypot(dx + (r - hw), y - SPR) <= r
}
/** A leaf of its doors at (`u` from the seam, `y`): gold, railed, half a sun on the seam. */
const leaf = (u: number, y: number): string => {
  if (u < 1 || u > IW - 1.6) return '4'
  if (y === SPR + 1 || y === SPR + 17 || y === GH - 5) return '4'
  const sun = Math.hypot(u, y - (SPR + 9))
  if (Math.abs(sun - 5) < 0.8 || sun < 2) return '1'
  return u >= 6 && u < 7 ? '2' : '3'
}
/** The gate: white stone, jointed, gold at its edges, a cross on its crown; its leaves `open` of the way (0 … 1). */
const gateFrame = (open: number): string[] => {
  const g = grid(GW, GH)
  const sw = Math.round(open * (IW - 2))
  for (let y = 0; y < GH; y++)
    for (let x = 0; x < GW; x++) {
      const dx = Math.abs(x - GCX)
      if (!inArch(x, y, OW)) continue
      if (inArch(x, y, IW)) {
        if (dx >= sw) g[y][x] = leaf(((dx - sw) * IW) / (IW - sw), y)
        continue
      }
      const edgeOut = !inArch(x - 1, y, OW) || !inArch(x + 1, y, OW) || !inArch(x, y - 1, OW)
      const edgeIn = inArch(x - 1, y, IW) || inArch(x + 1, y, IW) || inArch(x, y + 1, IW)
      let t = '1'
      if (y >= SPR ? (y - SPR) % 7 === 6 : Math.round((Math.atan2(SPR - y, x - GCX) * 180) / PI) % 18 === 9) t = '2'
      if (x > GCX && dx > OW - 3) t = '2'
      if (edgeIn) t = '3'
      if (edgeOut) t = '4'
      // capitals, bases, the keystone
      if (y >= SPR && y <= SPR + 2) t = y === SPR + 1 ? '2' : '3'
      if (y >= GH - 4) t = y === GH - 1 ? '4' : '3'
      if (y < SPR && dx <= 2) t = dx === 2 ? '4' : '3'
      g[y][x] = t
    }
  for (const side of [-1, 1]) for (const y of [SPR, SPR + 1, SPR + 2, GH - 4, GH - 3, GH - 2, GH - 1]) g[y][GCX + side * (OW + 1)] = '4'
  for (let y = 0; y < 9; y++) g[y][GCX] = '3'
  for (let x = GCX - 2; x <= GCX + 2; x++) g[2][x] = '3'
  g[2][GCX] = '1'
  return rowsOf(g)
}
/** What shows in its mouth: light from a point above, rayed, and a stair going up into it. */
const gateBeyond = (): string[] => {
  const g = grid(GW, GH)
  const sy = SPR - 6
  const steps = [GH - 2, GH - 7, GH - 11, GH - 14, GH - 16]
  for (let y = 0; y < GH; y++)
    for (let x = 0; x < GW; x++) {
      if (!inArch(x, y, IW)) continue
      const d = Math.hypot(x - GCX, y - sy)
      let t = d < 8 ? '1' : Math.floor((Math.atan2(y - sy, x - GCX) / PI) * 13 + 40) % 2 ? '1' : '2'
      const k = steps.findIndex((st) => y >= st)
      if (k >= 0 && Math.abs(x - GCX) <= IW - 1 - k * 2.4) t = y === steps[k] ? '3' : y === steps[k] + 1 ? '2' : '1'
      g[y][x] = t
    }
  return rowsOf(g)
}
/** A small door of light: a pointed arch, gold-edged, white within. */
const doorOf = (hw: number, h: number): string[] => {
  const w = hw * 2 + 3, cx = hw + 1, spr = Math.round(hw * 1.2) + 1
  const inside = (x: number, y: number, r: number): boolean => {
    const dx = Math.abs(x - cx)
    if (dx > r || y >= h) return false
    if (y >= spr) return true
    return Math.hypot(dx + r * 0.5, y - spr) <= r * 1.5
  }
  const g = grid(w, h)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (!inside(x, y, hw)) continue
      const edge = !inside(x - 1, y, hw) || !inside(x + 1, y, hw) || !inside(x, y - 1, hw)
      g[y][x] = edge ? '4' : !(inside(x, y, hw - 2) && y > 1) ? '3' : Math.abs(x - cx) <= hw - 4 ? '1' : '2'
    }
  return rowsOf(g)
}
/** A cloud: round lobes [x, y, r], lit above, gold beneath. */
const cloudOf = (w: number, h: number, lobes: [number, number, number][]): string[] => {
  const g = grid(w, h)
  const inC = (x: number, y: number): boolean => y >= 0 && y < h && lobes.some(([cx, cy, r]) => Math.hypot(x - cx, (y - cy) * 1.15) <= r)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (!inC(x, y)) continue
      g[y][x] = !inC(x, y + 1) ? '3' : !inC(x, y - 1) ? '1' : y > h * 0.62 ? '2' : '1'
    }
  return rowsOf(g)
}
/** A star of four points, edged: its arms `len` long, small points `between` them. The cleric's blow, seen. */
const starOf = (len: number, between: number): string[] => {
  const n = len * 2 + 3, c = len + 1
  const inside = (x: number, y: number): boolean => {
    const ax = Math.abs(x - c), ay = Math.abs(y - c)
    const arm = (along: number, across: number) => along <= len && across <= Math.max(0.4, (len / 4.5) * (1 - along / len))
    return arm(ay, ax) || arm(ax, ay) || (Math.abs(ax - ay) <= 0.6 && (ax + ay) / 2 <= between)
  }
  const g = grid(n, n)
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      if (inside(x, y)) {
        const r = Math.hypot(x - c, y - c)
        g[y][x] = r < len * 0.28 ? '1' : r < len * 0.62 ? '2' : '3'
      } else if (inside(x - 1, y) || inside(x + 1, y) || inside(x, y - 1) || inside(x, y + 1)) g[y][x] = '4'
    }
  return rowsOf(g)
}
/** The gate's frames, shut to open. */
const GATE = [0, 0.25, 0.55, 0.85, 1].map((open, i) => (defineArt(`cleric-gate${i}`, gateFrame(open)), `cleric-gate${i}`))
defineArt('cleric-beyond', gateBeyond())
defineArt('cleric-door', doorOf(6, 19))
defineArt('cleric-cloud', cloudOf(27, 11, [[6, 7, 5], [12, 5, 6.5], [19, 6, 5.5], [23, 8, 3.5], [3, 9, 3]]))
defineArt('cleric-cloud2', cloudOf(19, 8, [[5, 5, 4], [10, 4, 4.5], [14, 5.5, 3.5]]))
defineArt('cleric-flare', starOf(8, 3))
defineArt('cleric-flare2', starOf(14, 5))
/** A herald's trumpet, its lips' cup to the left, its bell to the right. */
const hornOf = (): string[] => {
  const W = 26, H = 15, c = 7
  const hw = (x: number): number => (x < 2 ? 1.6 : x < 14 ? 0.9 : 0.9 + ((x - 14) / 11) ** 1.7 * 5.4)
  const g = grid(W, H)
  for (let x = 0; x < W; x++)
    for (let y = 0; y < H; y++) {
      const d = Math.abs(y - c)
      if (d <= hw(x)) g[y][x] = x >= W - 2 ? '1' : y < c ? '2' : y === c ? '1' : '3'
      else if (d <= hw(x) + 1) g[y][x] = '4'
    }
  return rowsOf(g)
}
defineArt('cleric-trumpet', hornOf())

const dist = (a: P, b: P) => Math.hypot(a.x - b.x, a.y - b.y)

/** The top of one's head, as drawn now. */
const head = (s: Stage, id: string | undefined, x = 0, y = 0): P => {
  const f = s.kit.feet(id, x, y)
  const b = s.kit.host.viewOf(id)?.body
  return { x: f.x, y: f.y - Math.min(34, Math.max(13, (b?.displayHeight ?? 18) - 3)) }
}

/** How far a cast reaches from its caster, in pixels (its range, its radius, else its farthest cell). */
const reach = (s: Stage, cells = 2): number => {
  const far = Math.max(0, ...(s.c.cells ?? []).map((c) => Math.hypot(c.x - s.c.x, c.y - s.c.y)))
  return ((s.c.range ?? s.c.radius ?? (far || cells)) + 0.5) * T
}

// ---------------------------------------------------------------- the hand's own forms

/**
 * The shafts of light the cleric lets down, by name: so wide, so tall. Few sizes, and the hand's own where one fits (its
 * tell's, its marks'): a shaft's picture is made the first time its size is asked for, and that costs a long frame.
 */
const SHAFT = { thread: [7, 48], thin: [11, 84], soft: [15, 96], blow: [17, 116], wide: [27, 136], great: [33, 150] } as const

/**
 * Light let down from above onto a point on the ground: behind who stands there (it lights them, it does not hide
 * them) unless `over` — then it is the blow itself, and falls before everything.
 */
const letDown = (s: Stage, p: P, size: keyof typeof SHAFT = 'soft', o: { look?: string; ms?: number; delay?: number; over?: boolean; motes?: number } = {}): void => {
  const [w, h] = SHAFT[size]
  s.kit.shaft(p.x, p.y, { look: o.look ?? LIT, w, h, ms: o.ms ?? 300, delay: o.delay, motes: o.motes, ...(o.over && { depth: AIR - 2 }) })
}

/** A star of four points opened on a point and gone. */
const flare = (s: Stage, p: P, o: { big?: boolean; look?: string; ms?: number; delay?: number; scale?: number } = {}): void => {
  s.kit.show(o.big ? 'cleric-flare2' : 'cleric-flare', p.x, p.y, { look: o.look ?? LIT, scale: (o.scale ?? 1) * 0.4, grow: 2.5, ms: o.ms ?? 260, fade: 130, delay: o.delay, ease: 'Back.easeOut' })
}

/**
 * Ground made holy about a point: out to `r` in so many steps (from `from`: a light gone out along the ground — or in,
 * when `from` is the wider: an hour drawing in). The last step stays `ms`.
 */
const hallow = (s: Stage, p: P, r: number, o: { look?: string; steps?: number; gap?: number; ms?: number; delay?: number; from?: number } = {}): void => {
  const n = o.steps ?? 1
  const r0 = o.from ?? r / n
  for (let i = 0; i < n; i++)
    s.kit.decal(p.x, p.y, { kind: 'hallow', look: o.look ?? LIT, r: Math.round(n === 1 ? r : r0 + ((r - r0) * i) / (n - 1)), ms: i === n - 1 ? o.ms ?? 700 : (o.gap ?? 90) + 40, delay: (o.delay ?? 0) + i * (o.gap ?? 90) })
}

/** Motes thrown out along the ground all round a point: what a shock is, for the cleric. */
const shed = (s: Stage, p: P, r: number, n = 12, look = LIT): void => s.kit.spray(p.x, p.y, { look, n, speed: [r * 1.6, r * 3.2], life: [260, 520], drag: 2.6, flat: true, ramp: [1, 2, 3, 4] })

/** A halo let down over one's head, staying a moment. */
const halo = (s: Stage, id: string | undefined, x: number, y: number, o: { look?: string; ms?: number; delay?: number; scale?: number } = {}): void => {
  s.after(o.delay ?? 0, () => {
    const h = head(s, id, x, y)
    s.kit.show('cleric-halo', h.x, h.y - 15, { look: o.look ?? LIT, dy: 13, ms: o.ms ?? 760, fade: 280, ease: 'Cubic.easeOut', scale: o.scale })
  })
}

/**
 * Wings of light opened at one's back a moment (light: over everything): `lift` how high their tips are carried
 * (degrees), `beat` how far they come down as they stay.
 */
const wings = (s: Stage, p: P, o: { look?: string; scale?: number; grow?: number; ms?: number; delay?: number; lift?: number; beat?: number; dy?: number; ease?: string; fade?: number } = {}): void => {
  for (const side of [-1, 1])
    s.kit.show('cleric-wing', p.x + side * 3, p.y, { look: o.look ?? LIT, scale: o.scale ?? 0.5, grow: o.grow ?? 2, flipX: side > 0, originX: side > 0 ? 0 : 1, originY: 0.5, angle: -side * (o.lift ?? 16), turn: side * (o.beat ?? 14), ms: o.ms ?? 760, fade: o.fade ?? 300, delay: o.delay, dy: o.dy ?? -3, ease: o.ease ?? 'Back.easeOut' })
}

/** Small pictures carried once round the caster, upright (crosses, lights keeping watch). */
const orbit = (s: Stage, art: string, n: number, o: { ms?: number; look?: string; delay?: number; r?: number; scale?: number } = {}): void => {
  const k = s.kit
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * TAU
    const img = k.scene.add.image(0, 0, k.art(art, o.look ?? LIT)).setVisible(false).setScale(o.scale ?? 1)
    const at = { k: 0 }
    k.scene.tweens.add({
      targets: at,
      k: 1,
      delay: o.delay ?? 0,
      duration: o.ms ?? 760,
      onStart: () => img.setVisible(true),
      onUpdate: () => {
        const a = a0 + at.k * TAU * 1.1, d = (o.r ?? 12) + at.k * 3
        const m = s.me
        img.setPosition(Math.round(m.x + Math.cos(a) * d), Math.round(m.y - 2 + Math.sin(a) * d * 0.5)).setDepth(Math.sin(a) > 0 ? AIR : standing(m.y) - 2).setAlpha(at.k > 0.8 ? (1 - at.k) * 5 : 1)
      },
      onComplete: () => img.destroy(),
    })
  }
}

/**
 * A picture that fell, held where it ends about the moment `t` its blow lands: the falling one is gone a frame before
 * what the landing draws is there, and this stands in between.
 */
const held = (s: Stage, art: string, x: number, y: number, t: number, o: { look?: string; scale?: number; angle?: number } = {}): void => {
  s.kit.show(art, x, y, { look: o.look ?? LIT, scale: o.scale, angle: o.angle, delay: Math.max(0, t - 10), ms: 70, fade: 10 })
}

/** A picture hung over one's head a while, going where they go: let down onto its place, stirring a little, gone at the end. */
const hung = (s: Stage, id: string | undefined, x: number, y: number, art: string, o: { look?: string; scale?: number; ms: number }): void => {
  const k = s.kit
  const img = k.scene.add.image(0, 0, k.art(art, o.look ?? LIT)).setScale(o.scale ?? 1).setDepth(AIR).setAlpha(0)
  const at = { k: 0 }
  k.scene.tweens.add({
    targets: at,
    k: 1,
    duration: o.ms,
    onUpdate: () => {
      const t = at.k * o.ms
      const hd = head(s, id, x, y)
      const top = Math.max(hd.y - 12, k.feet(id, x, y).y - 30) - 12
      img.setPosition(Math.round(hd.x), Math.round(top - Math.max(0, 1 - t / 220) * 12 + Math.sin(t / 260) * 1.5)).setAlpha(Math.max(0, Math.min(1, t / 120, (o.ms - t) / 260)))
    },
    onComplete: () => img.destroy(),
  })
}

/** Stars turning over a dazed head. */
const stars = (s: Stage, p: P, look = LIT): void => {
  for (let i = 0; i < 3; i++) s.kit.show('star', p.x + Math.cos((i / 3) * TAU) * 7, p.y - 13 + Math.sin((i / 3) * TAU) * 3, { look, ms: 700, dx: rnd(-3, 3), dy: -3, turn: 180, fade: 250, delay: 60 })
}

/** Motes of light lifted off one who is mended. */
const lifted = (s: Stage, p: P, n = 8, look = LIT): void => s.kit.spray(p.x, p.y, { look, n, angle: [-PI * 0.8, -PI * 0.2], speed: [14, 44], gravity: -40, life: [380, 760], spread: 7, ramp: [1, 2, 2, 3] })

/** Which ordinary blow of its one's this is, from 0: they fall from one side and the other in turn. */
const blows = new Map<string, number>()
const blowOf = (who: string): number => {
  const n = (blows.get(who) ?? -1) + 1
  if (blows.size > 64) blows.clear()
  blows.set(who, n)
  return n
}

/** Where a shot or a thrust along the facing ended: the first struck, else the end of its line. */
const aimed = (s: Stage): (() => P) => {
  const [dx, dy] = s.dv
  const len = s.c.lines?.[0]?.len ?? 1
  const end = s.mid({ x: s.c.x + dx * len, y: s.c.y + dy * len })
  const h = s.hits()[0]
  return () => (h !== undefined ? s.hitP(h) : end)
}

/**
 * The gate of heaven hung in the air over a spot, on a bank of cloud: it comes down shut out of a light, its leaves
 * swing open on a stair going up into light, and that light falls from its sill to the ground under it (`ground`: that
 * ground's height); it shuts and goes up again. Its foot is at `g`; it stands open `life`. It tells when it stands
 * open and when it begins to shut, from now.
 */
const gateDown = (s: Stage, g: P, ground: number, t: number, life: number): { open: number; shut: number } => {
  const k = s.kit
  const d = AIR - 10
  const DOWN = 300, HOLD = 120, STEP = 55
  const open = t + DOWN + HOLD + STEP * 3, shut = open + life
  /** One frame of it, standing so long from a moment on. */
  const frame = (i: number, at: number, ms: number, more: { dy?: number; fade?: number; ease?: string; y?: number } = {}) =>
    k.show(GATE[i], g.x, g.y + (more.y ?? 0), { look: LIT, originY: 1, depth: d, delay: at, ms: ms + 30, fade: more.fade ?? 20, dy: more.dy, ease: more.ease })
  // the light that goes before it, and it let down out of that light
  k.shaft(g.x, g.y, { look: LIT, w: 11, h: 84, ms: 300, delay: Math.max(0, t - 80), depth: d - 0.3 })
  k.glow(g.x, g.y - 34, { look: LIT, r: 34, ms: 420, alpha: 0.5, depth: d + 0.1, delay: t })
  frame(0, t, DOWN, { y: -18, dy: 18, ease: 'Cubic.easeOut' })
  frame(0, t + DOWN, HOLD)
  for (let i = 1; i <= 3; i++) frame(i, t + DOWN + HOLD + (i - 1) * STEP, STEP)
  frame(4, open, life)
  for (let i = 3; i >= 1; i--) frame(i, shut + (3 - i) * STEP, STEP)
  frame(0, shut + STEP * 3, 320, { dy: -18, fade: 260, ease: 'Cubic.easeIn' })
  // what is beyond it, behind its leaves
  const seen = t + DOWN + HOLD - 20
  k.show('cleric-beyond', g.x, g.y, { look: LIT, originY: 1, depth: d - 0.2, delay: seen, ms: shut + STEP * 3 - seen, fade: 40 })
  // the cloud it stands on: banks drawn in from either side, drifting while it stands
  const CLOUDS: [string, number, number][] = [['cleric-cloud2', -33, 1], ['cleric-cloud', -20, 4], ['cleric-cloud', 21, 4], ['cleric-cloud2', 34, 1], ['cleric-cloud', -4, 6], ['cleric-cloud2', 9, 7]]
  CLOUDS.forEach(([name, x, y], i) => {
    const from = Math.sign(x || 1) * 12
    k.show(name, g.x + x + from, g.y + y, { look: LIT, originY: 1, depth: d + 0.2 + i * 0.01, delay: Math.max(0, t - 60) + i * 35, ms: shut + STEP * 3 + 300 - t, fade: 380, dx: -from + rnd(-3, 3), ease: 'Cubic.easeOut' })
  })
  s.after(t, () => (k.sfx('shimmer', 0.4, 0.8), k.shake(1.2, 240)))
  s.after(t + DOWN + HOLD, () => k.sfx('open', 0.34, 0.7))
  // it stands open: its light let down from its sill onto the ground under it, and that ground made holy
  k.shaft(g.x, ground + 1, { look: LIT, w: 27, h: Math.max(40, Math.round(ground - g.y) + 24), ms: life, delay: open - 60, motes: 10, depth: d - 0.25 })
  s.after(open - 60, () => {
    k.flash(LIT_TINT, 0.12, 260)
    hallow(s, { x: g.x, y: ground }, 30, { steps: 3, gap: 90, ms: life })
    k.sfx('heal3', 0.42, 0.8)
    k.sfx('bell', 0.3, 0.6)
  })
  for (let i = 0; i < 9; i++)
    s.after(open + i * (life / 9), () => k.spray(g.x + rnd(-11, 11), g.y - rnd(6, 30), { look: LIT, n: 2, angle: [PI * 0.4, PI * 0.6], speed: [10, 30], gravity: 14, life: [600, 1100], ramp: [1, 2, 2, 3] }))
  return { open, shut }
}

// The raised cross is visible beside the head when facing north. The body
// hides much of the next cell in that direction, so let its seal rise clear.
const heldSeal = (s: Stage): P => {
  const [dx, dy] = s.dv
  return { x: s.me.x + (dy < 0 ? -7 : dx * 10), y: s.me.y + (dy < 0 ? -13 : dy > 0 ? -3 : -7) }
}
const sealPoint = (s: Stage, p: P): P => s.c.dir === 'up' ? { x: p.x, y: p.y - 12 } : p
const sealLand = (s: Stage, t: number, pow: Pow, n?: number): void => {
  for (const h of s.hits(n)) {
    s.land(h, t, false)
    s.after(t, () => s.pow(sealPoint(s, s.hitP(h)), pow))
  }
}

export const CLERIC: Record<string, Show> = {
  // ------------------------------------------------------------------ the cross

  /** The upright cross held out, and its seal stood on the one ahead: a tall cross of light in the struck under a great star. Nothing is drawn where it meets no one. */
  smite: (s) => {
    const k = s.kit
    k.swing(s.c.who, s.c.dir)
    const seal = heldSeal(s)
    k.glow(seal.x, seal.y, { look: LIT, r: 7, ms: 120 })
    s.after(82, () => k.sfx('consecrate', 0.48))
    const t = 112
    sealLand(s, t, { size: 2, look: LIT, sound: 'seal-strike' })
    s.after(t, () => {
      const h = s.hits()[0]
      if (h === undefined) return
      const p = sealPoint(s, s.hitP(h))
      flare(s, { x: p.x, y: p.y - 2 }, { big: true })
      k.show('cleric-rood', p.x, p.y - 9, { look: LIT, scale: 2, ms: 360, fade: 170, dy: -3, ease: 'Back.easeOut' })
      shed(s, { x: p.x, y: p.y + 6 }, 13, 8)
      stars(s, p)
    })
  },
  /** A prayer said: the words go up, and light is let down on each one it mends, a halo after it. */
  prayer: (s) => {
    const k = s.kit
    const me = s.me
    gather({ look: LIT, sound: false })(s)
    k.sfx('heal', 0.36)
    for (let i = 0; i < 4; i++) k.show('cleric-cross', me.x + rnd(-8, 8), me.y - 10, { look: LIT, scale: i % 2 ? 1 : 2, ms: rnd(560, 800), dy: -rnd(18, 28), fade: 260, delay: i * 80, ease: 'Sine.easeOut' })
    ;(s.c.on ?? []).forEach((m, i) => {
      const t = 160 + i * 90
      halo(s, m.id, m.x, m.y, { delay: t })
      s.after(t, () => {
        const q = k.feet(m.id, m.x, m.y), p = k.chest(m.id, m.x, m.y)
        letDown(s, { x: q.x, y: q.y + 1 }, 'soft', { ms: 420 })
        hallow(s, q, 11, { ms: 600 })
        lifted(s, p)
        k.tint(m.id, LIT_TINT, 60)
      })
    })
  },
  /** The ground hallowed: light let down wide where the caster stands, the holy ground going out from it in steps, each cell of it lit by a thread of its own. */
  consecrate: (s) => {
    const k = s.kit
    const c = s.cell(s.c)
    const g = { x: c.x, y: c.y + 2 }
    k.swing(s.c.who, s.c.dir)
    k.sfx('shimmer', 0.36)
    halo(s, s.c.who, s.c.x, s.c.y, { ms: 700 })
    letDown(s, { x: g.x, y: g.y + 4 }, 'wide', { ms: 340 })
    hallow(s, g, 29, { steps: 3, gap: 110, ms: 2500, delay: 60 })
    for (const m of s.c.made ?? []) {
      const p = s.cell(m)
      const d = Math.hypot(m.x - s.c.x, m.y - s.c.y)
      const t = 70 + d * 110
      if (d > 0.5) letDown(s, { x: p.x, y: p.y + 4 }, d > 1.2 ? 'thin' : 'thread', { ms: 200, delay: t, motes: 3 })
      // (it stays alight a while)
      for (let j = 1; j <= 3; j++) s.after(t + j * 560, () => k.spray(p.x + rnd(-5, 5), p.y + rnd(-2, 4), { look: LIT, n: 2, angle: [-PI * 0.6, -PI * 0.4], speed: [10, 30], gravity: -18, life: [500, 900], ramp: [1, 2, 2, 3] }))
    }
  },
  /** A word of rebuke: the halo struck wide over the head, the word carried out along the ground; what hears it is pressed to its knees under a weight of light. */
  rebuke: (s) => {
    const k = s.kit
    const f = s.feet
    const hd = head(s, s.c.who, s.c.x, s.c.y)
    const R = reach(s, 2)
    k.hop(s.c.who, 2, 160)
    k.sfx('bell', 0.36, 1.2)
    k.show('cleric-halo', hd.x, hd.y - 4, { look: LIT, scale: 1, grow: 2.8, ms: 320, fade: 180, ease: 'Quad.easeOut' })
    letDown(s, { x: f.x, y: f.y + 1 }, 'thin', { ms: 160 })
    hallow(s, f, R, { steps: 3, gap: 80, ms: 420 })
    shed(s, { x: f.x, y: f.y - 2 }, R * 0.5, 12)
    k.shake(1)
    for (const h of s.hits()) {
      const t = 50 + dist(s.hitP(h), f) / 0.34
      s.land(h, t, { size: 1, look: LIT, sound: 'hit2' })
      s.after(t, () => {
        const p = s.hitP(h)
        k.show('cleric-down', p.x, p.y - 22, { look: LIT, scale: 2, dy: 10, ms: 420, fade: 160, ease: 'Quad.easeIn' })
        hallow(s, { x: p.x, y: p.y + 7 }, 9, { ms: 380 })
      })
    }
  },
  /** A bolt of light: a lance thrown from the raised hand; where it strikes, light is let down on the struck under a great star. */
  'holy-light': all(
    gather({ look: LIT, sound: false }),
    (s) => {
      const [dx, dy] = s.dv
      s.after(90, () => flare(s, { x: s.me.x + dx * 7, y: s.me.y + dy * 7 }, { scale: 0.7, ms: 180 }))
    },
    loose({ wind: 90, art: 'spear', look: LIT, scale: 2, speed: 0.72, trail: 3, glow: 10, recoil: 1.5, sound: 'magic2', pow: { size: 2, look: LIT, sound: 'hit2' } }),
    onHits((s, p) => {
      flare(s, { x: p.x, y: p.y - 2 }, { big: true })
      letDown(s, { x: p.x, y: p.y + 7 }, 'blow', { ms: 200, over: true })
      shed(s, { x: p.x, y: p.y + 6 }, 12, 8)
    }),
  ),
  /** A blessing: light let down on the caster and standing, a halo set on its head, the ground under it made holy, crosses carried round it. */
  blessing: (s) => {
    const k = s.kit
    const f = s.feet
    k.sfx('shimmer', 0.34)
    letDown(s, { x: f.x, y: f.y + 1 }, 'wide', { ms: 560, motes: 12 })
    halo(s, s.c.who, s.c.x, s.c.y, { delay: 120, ms: 900 })
    hallow(s, f, 17, { steps: 2, gap: 120, ms: 900, delay: 100 })
    orbit(s, 'cleric-cross', 3, { delay: 140, scale: 2, r: 14 })
    k.tint(s.c.who, LIT_TINT, 90)
  },
  /** Divine Wrath: the sky opened over the caster: a shaft of light let fall on each foe, thinner ones on the ground about, and all the ground made holy at the end. */
  'divine-wrath': (s) => {
    const k = s.kit
    const f = s.feet
    const r = ((s.c.range ?? 3) + 0.5) * T
    k.dim(0.42, 760, 0x140c02)
    k.hop(s.c.who, 4, 320)
    k.sfx('toll', 0.42, 0.9)
    // the cross raised: light let down on the one who calls it, a great halo over it
    letDown(s, { x: f.x, y: f.y + 1 }, 'soft', { ms: 440 })
    halo(s, s.c.who, s.c.x, s.c.y, { ms: 800, scale: 2 })
    const T0 = 240
    // on the ground about, where no one stands
    const struck = new Set((s.c.hits ?? []).map((h) => `${h.x},${h.y}`))
    const free = (s.c.cells ?? []).filter((c) => !struck.has(`${c.x},${c.y}`))
    for (let i = 0; i < 7 && free.length; i++) {
      const c = free.splice(Math.floor(Math.random() * free.length), 1)[0]
      const p = s.cell(c)
      const t = T0 + rnd(0, 380)
      letDown(s, { x: p.x, y: p.y + 5 }, 'thin', { ms: 140, delay: t, motes: 3 })
      s.after(t, () => (shed(s, { x: p.x, y: p.y + 4 }, 6, 4), k.shake(0.8), Math.random() < 0.5 && k.sfx('thunder', 0.16, rnd(1.2, 1.5))))
    }
    // and one for each foe, nearest first
    const order = s.hits().sort((a, b) => dist(s.hitP(a), f) - dist(s.hitP(b), f))
    order.forEach((h, i) => {
      const t = T0 + i * 80
      const p0 = s.hitP(h)
      letDown(s, { x: p0.x, y: p0.y + 7 }, 'blow', { ms: 220, delay: Math.max(0, t - 40), over: true })
      s.land(h, t, { size: 3, look: LIT, sound: 'thunder' })
      s.after(t, () => {
        const p = s.hitP(h)
        flare(s, { x: p.x, y: p.y - 2 }, { big: true })
        shed(s, { x: p.x, y: p.y + 6 }, 14, 10)
        stars(s, p)
      })
    })
    const end = T0 + Math.max(0, order.length - 1) * 80 + 90
    s.after(end, () => {
      hallow(s, f, r, { steps: 3, gap: 80, ms: 900 })
      k.flash(LIT_TINT, 0.14, 240)
      k.shake(3, 300)
    })
  },
  /** A hammer of gold let fall out of the sky, down the light opened for it, on the ground two cells ahead. */
  'hammer-of-heaven': (s) => {
    const k = s.kit
    const c = s.cell(s.c.at ?? s.c)
    const T0 = 120, FALL = 180
    gather({ look: LIT, sound: false, motes: 3 })(s)
    k.swing(s.c.who, s.c.dir)
    k.sfx('whoosh', 0.3, 0.7)
    // the light it comes down in, opened first; then its head down through it
    letDown(s, { x: c.x, y: c.y + 5 }, 'wide', { ms: T0 + FALL + 140 })
    hallow(s, { x: c.x, y: c.y + 3 }, 12, { ms: T0 + FALL })
    k.show('cleric-maul', c.x, c.y - 122, { look: LIT, angle: 90, scale: 3, dy: 96, ms: FALL, delay: T0, ease: 'Quad.easeIn', fade: 10 })
    held(s, 'cleric-maul', c.x, c.y - 26, T0 + FALL, { angle: 90, scale: 3 })
    s.landRest(T0 + FALL, 0, { size: 2, look: LIT, sound: false })
    s.after(T0 + FALL, () => {
      k.show('cleric-maul', c.x, c.y - 26, { look: LIT, angle: 90, scale: 3, ms: 300, fade: 200, dy: -3 })
      flare(s, { x: c.x, y: c.y + 1 }, { big: true, scale: 1.3 })
      hallow(s, { x: c.x, y: c.y + 3 }, 28, { steps: 3, gap: 70, ms: 700 })
      k.decal(c.x, c.y + 3, { look: 'earth', kind: 'crack', r: 20, ms: 1500 })
      k.spray(c.x, c.y, { look: LIT, n: 20, angle: [-PI, 0], speed: [60, 190], gravity: 300, life: [300, 620], size: [1, 3], floor: 5 })
      k.puff(c.x, c.y + 4, { look: 'earth', n: 5, spread: 16, r: 5 })
      shed(s, { x: c.x, y: c.y + 3 }, 18, 14)
      k.shake(2.4, 240)
      k.sfx('crash', 0.46)
      k.sfx('impact', 0.3, 0.8)
    })
  },
  /** A ward of light: light let down on the caster, four stars drawn in to its breast, a shield stood there; lights keep watch about it. */
  'ward-of-light': (s) => {
    const k = s.kit
    const me = s.me, f = s.feet
    k.sfx('shimmer', 0.34)
    letDown(s, { x: f.x, y: f.y + 1 }, 'soft', { ms: 300 })
    for (let i = 0; i < 4; i++) {
      const a = PI / 4 + (i / 4) * TAU
      k.shot({ x: me.x + Math.cos(a) * 28, y: me.y - 3 + Math.sin(a) * 17 }, { x: me.x, y: me.y - 3 }, { art: 'glint', look: LIT, ms: 200, delay: i * 30, ease: 'Quad.easeIn', trail: 5 })
    }
    k.show('cleric-ward', me.x, me.y - 3, { look: LIT, scale: 1, grow: 2.2, ms: 520, fade: 300, delay: 220, ease: 'Back.easeOut' })
    s.after(220, () => (flare(s, { x: s.me.x, y: s.me.y - 3 }), hallow(s, s.feet, 13, { ms: 700 }), k.tint(s.c.who, LIT_TINT, 80)))
    orbit(s, 'glint', 4, { delay: 260, r: 13 })
  },

  // ------------------------------------------------------------------ the Paladin (and the Evangelist)

  /** Light poured out: a star sent up from the caster's hand breaks, and a share of it comes down on each one mended, in a shaft of its own. */
  'healing-light': (s) => {
    const k = s.kit
    const me = s.me
    const top = { x: me.x, y: me.y - 46 }
    gather({ look: LIT, sound: false })(s)
    k.sfx('heal2', 0.38)
    k.shot({ x: me.x, y: me.y - 8 }, top, { art: 'glint', look: LIT, ms: 150, trail: 2, ease: 'Quad.easeOut', onArrive: () => flare(s, top, { big: true }) })
    ;(s.c.on ?? []).forEach((m, i) => {
      const t = 150 + i * 60
      const fall = 230
      s.after(t, () => k.shot(top, k.chest(m.id, m.x, m.y), { art: 'glint', look: LIT, ms: fall, arc: 10, trail: 3, ease: 'Sine.easeIn' }))
      s.after(t + fall, () => {
        const q = k.feet(m.id, m.x, m.y), p = k.chest(m.id, m.x, m.y)
        letDown(s, { x: q.x, y: q.y + 1 }, 'soft', { ms: 380 })
        hallow(s, q, 12, { steps: 2, gap: 90, ms: 560 })
        for (let j = 0; j < 4; j++) k.show('cleric-plus', p.x + rnd(-8, 8), p.y + rnd(-2, 6), { look: LIT, ms: rnd(480, 720), dy: -rnd(12, 20), fade: 220, delay: j * 70, ease: 'Sine.easeOut' })
        k.tint(m.id, LIT_TINT, 60)
        if (i === 0) k.sfx('heal', 0.3, 1.2)
      })
    })
  },
  /** A guardian's light: a shield of gold let down over the caster like a beacon; its light goes out along the ground, and every foe it reaches is drawn to it by a thread. */
  'guardian-light': (s) => {
    const k = s.kit
    const f = s.feet
    const hd = head(s, s.c.who, s.c.x, s.c.y)
    const q = { x: hd.x, y: hd.y - 17 }
    const R = reach(s, 3)
    letDown(s, { x: f.x, y: f.y + 1 }, 'blow', { ms: 560 })
    k.show('cleric-ward', q.x, q.y - 30, { look: LIT, scale: 2, dy: 30, ms: 150, ease: 'Quad.easeIn', fade: 10 })
    held(s, 'cleric-ward', q.x, q.y, 150, { scale: 2 })
    s.after(150, () => {
      k.show('cleric-ward', q.x, q.y, { look: LIT, scale: 2, ms: 700, fade: 300, grow: 1.12 })
      flare(s, q, { big: true, scale: 1.2 })
      hallow(s, f, R, { steps: 3, gap: 100, ms: 800 })
      shed(s, { x: f.x, y: f.y - 2 }, R * 0.5, 14)
      k.sfx('bell', 0.4, 0.9)
      k.shake(1.4)
    })
    for (const h of s.hits()) {
      const t = 150 + dist(s.hitP(h), f) / 0.3
      s.land(h, t, { size: 1, look: LIT, sound: 'hit2' })
      s.after(t, () => {
        // drawn to the light
        const p = s.hitP(h)
        k.beam(p, q, { look: LIT, w: 1, ms: 360 })
        k.show('eye', p.x, p.y - 15, { look: LIT, ms: 620, fade: 240, dy: -3 })
      })
    }
  },
  /** Renewed: light that keeps coming, a heartbeat at a time — let down, the ground lit a little wider, a heart lifted off the breast. */
  renew: (s) => {
    const k = s.kit
    const f = s.feet, me = s.me
    k.sfx('heal3', 0.36)
    halo(s, s.c.who, s.c.x, s.c.y, { ms: 1200 })
    for (let i = 0; i < 3; i++)
      s.after(i * 330, () => {
        const m = s.me, q = s.feet
        letDown(s, { x: q.x, y: q.y + 1 }, i === 2 ? 'soft' : 'thin', { ms: 220, motes: 4 })
        hallow(s, q, 11 + i * 3, { ms: 300 })
        k.show('cleric-heart', m.x + (i - 1) * 6, m.y - 6, { look: LIT, ms: 620, dy: -16, fade: 260, ease: 'Sine.easeOut' })
        lifted(s, m, 5)
      })
    for (let i = 0; i < 6; i++) k.show('cleric-plus', me.x + Math.cos((i / 6) * TAU) * 12, f.y - 2 + Math.sin((i / 6) * TAU) * 5, { look: LIT, ms: 900, dy: -rnd(18, 28), fade: 300, delay: 100 + i * 110, ease: 'Sine.easeOut' })
  },
  /** The cross filled with light let down into it, and the light breaks out of the one it is held against: a great star, lesser ones thrown from it, the ground lit wide. */
  'radiant-blow': (s) => {
    const k = s.kit
    const WIND = 130
    const hand = heldSeal(s)
    for (let i = 0; i < 6; i++) k.shot({ x: hand.x + rnd(-10, 10), y: hand.y - rnd(26, 42) }, hand, { art: 'needle', look: LIT, ms: WIND * rnd(0.6, 1), delay: i * 14, scale: 0.6 })
    k.glow(hand.x, hand.y, { look: LIT, r: 10, ms: WIND + 80, alpha: 0.7, grow: 1.6 })
    k.sfx('charge', 0.26, 1.5)
    k.swing(s.c.who, s.c.dir)
    s.after(WIND, () => (flare(s, hand, { scale: 0.8, ms: 200 }), k.sfx('toll', 0.32, 1.2)))
    const t = WIND + 70
    sealLand(s, t, { size: 3, look: LIT, sound: 'seal-strike' })
    s.after(t, () => {
      const h = s.hits()[0]
      if (h === undefined) return
      const p = sealPoint(s, s.hitP(h))
      flare(s, { x: p.x, y: p.y - 2 }, { big: true, scale: 1.4, ms: 320 })
      for (let i = 0; i < 4; i++) {
        const a = PI / 4 + (i / 4) * TAU
        k.shot(p, { x: p.x + Math.cos(a) * 32, y: p.y + Math.sin(a) * 21 }, { art: 'glint', look: LIT, ms: 230, ease: 'Quad.easeOut', trail: 4 })
      }
      letDown(s, { x: p.x, y: p.y + 7 }, 'wide', { ms: 260, over: true })
      hallow(s, { x: p.x, y: p.y + 6 }, 27, { steps: 3, gap: 70, ms: 800 })
      shed(s, { x: p.x, y: p.y + 6 }, 20, 16)
      stars(s, p)
    })
  },
  /** Divine Intervention: heaven's own hand: the dark held off, light let down wide on the caster and standing, a great halo and wings of light on it, the ground made holy far out. */
  'divine-intervention': (s) => {
    const k = s.kit
    const f = s.feet
    k.dim(0.36, 1100, 0x140e04)
    k.sfx('toll', 0.44, 1)
    k.hop(s.c.who, 5, 800)
    letDown(s, { x: f.x, y: f.y + 1 }, 'great', { ms: 1000, motes: 16 })
    // (its two sides, before the dark: the caster stands between them, unhidden)
    for (const side of [-1, 1]) letDown(s, { x: f.x + side * 15, y: f.y + 1 }, 'thin', { ms: 940, delay: 60, over: true, motes: 5 })
    s.after(200, () => {
      const me = s.me
      wings(s, { x: me.x, y: me.y - 9 }, { scale: 0.45, grow: 3, ms: 1000, lift: 40, beat: 18, fade: 340 })
      halo(s, s.c.who, s.c.x, s.c.y, { scale: 2, ms: 1000 })
      k.flash(LIT_TINT, 0.12, 300)
      k.tint(s.c.who, 0xffffff, 60)
      hallow(s, s.feet, 56, { steps: 4, gap: 110, ms: 1100 })
      k.shake(1.4, 240)
      k.sfx('heal3', 0.44, 0.8)
      k.sfx('wings', 0.36)
      drift(s, { x: me.x, y: me.y - 14 }, 9, 'plume', LIT, 24)
    })
    for (let i = 0; i < 5; i++) s.after(300 + i * 160, () => k.spray(s.feet.x, s.feet.y - 2, { look: LIT, n: 7, angle: [-PI * 0.9, -PI * 0.1], speed: [20, 70], gravity: -44, life: [420, 900], spread: 22, flat: true, ramp: [1, 2, 2, 3] }))
  },
  /** The faithful called: a bell rung, its notes thrown from it; light is let down where each will stand, a door of light stood up in it, and each comes out of the door singing. */
  'call-the-faithful': (s) => {
    const k = s.kit
    const hd = head(s, s.c.who, s.c.x, s.c.y)
    k.swing(s.c.who, s.c.dir)
    const bell = { x: hd.x, y: hd.y - 12 }
    k.show('cleric-bell', bell.x, bell.y, { look: LIT, scale: 2, ms: 700, fade: 220, angle: -26, turn: 52, ease: 'Sine.easeInOut', originY: 0 })
    k.sfx('bell', 0.42)
    for (let i = 0; i < 5; i++) {
      const a = -PI * 0.9 + (i / 4) * PI * 0.8
      k.show('cleric-note', bell.x, bell.y + 8, { look: LIT, ms: 620, dx: Math.cos(a) * 26, dy: Math.sin(a) * 18, fade: 240, delay: 140 + i * 70, ease: 'Sine.easeOut' })
    }
    hallow(s, s.feet, 14, { steps: 2, gap: 120, ms: 700, delay: 140 })
    ;(s.c.made ?? []).forEach((m, i) => {
      const t = 200 + i * 170
      const p = { x: m.x * T + T / 2, y: (m.y + 1) * T - 2 }
      letDown(s, { x: p.x, y: p.y + 1 }, 'blow', { ms: 520, delay: Math.max(0, t - 60) })
      hallow(s, p, 11, { ms: 900, delay: Math.max(0, t - 100) })
      k.show('cleric-door', p.x, p.y + 1, { look: LIT, originY: 1, scale: 0.7, grow: 2.3, ms: 640, fade: 240, delay: t, ease: 'Back.easeOut', depth: standing(p.y) - 1 })
      if (m.id) {
        k.hide(m.id, t + 160)
        s.after(t + 160, () => k.tint(m.id, LIT_TINT, 90))
      }
      s.after(t + 160, () => {
        flare(s, { x: p.x, y: p.y - 10 })
        lifted(s, { x: p.x, y: p.y - 8 }, 7)
        for (let j = 0; j < 2; j++) k.show('cleric-note', p.x + rnd(-6, 6), p.y - 20, { look: LIT, ms: 720, dy: -12, dx: rnd(-6, 6), fade: 260, delay: 200 + j * 160 })
        k.sfx('heal2', 0.26, 1.2)
      })
    })
  },
  /** A psalm sung: its notes go out from the singer in a widening turn, the ground made holy under them as they go; light is let down on each one it mends. */
  psalm: (s) => {
    const k = s.kit
    const f = s.feet, me = s.me
    const R = ((s.c.range ?? 8) * T) / 2
    k.sfx('heal3', 0.4)
    k.sfx('shimmer', 0.28, 1.2)
    gather({ look: LIT, sound: false })(s)
    hallow(s, f, R, { steps: 4, gap: 150, ms: 700, from: R * 0.3 })
    // the notes, each a little farther out than the last
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU * 1.4 - PI / 2, d = 12 + i * 4
      k.show('cleric-note', me.x + Math.cos(a) * 8, me.y - 10 + Math.sin(a) * 4, { look: LIT, ms: 760, dx: Math.cos(a) * d, dy: Math.sin(a) * d * 0.55 - 10, fade: 280, delay: i * 55, ease: 'Sine.easeOut' })
    }
    ;(s.c.on ?? []).forEach((m, i) => {
      const t = 240 + i * 80
      s.after(t, () => {
        const q = k.feet(m.id, m.x, m.y), p = k.chest(m.id, m.x, m.y)
        for (let j = 0; j < 3; j++) k.show('cleric-note', p.x + Math.cos((j / 3) * TAU) * 9, p.y - 12 + Math.sin((j / 3) * TAU) * 3, { look: LIT, ms: 700, dy: -9, turn: rnd(-30, 30), fade: 260, delay: j * 70 })
        letDown(s, { x: q.x, y: q.y + 1 }, 'soft', { ms: 340 })
        hallow(s, q, 12, { ms: 560 })
        lifted(s, p, 10)
        k.tint(m.id, LIT_TINT, 60)
      })
    })
  },
  /**
   * The Gate of Heaven: the day goes dim; over the place the angel will stand a gate comes down on a bank of cloud and
   * opens on light; that light is let down on every foe near; and the angel comes down through it on its wings,
   * feathers of light falling after.
   */
  'gate-of-heaven': (s) => {
    const k = s.kit
    const f = s.feet
    const m = s.c.made?.[0]
    const r = ((s.c.radius ?? 3) + 0.5) * T
    const p = m ? { x: m.x * T + T / 2, y: (m.y + 1) * T - 2 } : { x: f.x, y: f.y - T }
    // the gate: in the air above where the angel will stand
    const g = { x: p.x, y: Math.min(p.y, f.y) - 34 }
    k.dim(0.55, 2400, 0x100c04)
    k.sfx('toll', 0.42, 1.1)
    k.hop(s.c.who, 3, 500)
    gather({ look: LIT, sound: false })(s)
    hallow(s, f, 18, { ms: 2200 })
    const gate = gateDown(s, g, p.y, 140, 1300)
    // the light out over everything near
    s.after(gate.open, () => {
      hallow(s, f, r, { steps: 3, gap: 80, ms: 900, from: r * 0.5 })
      k.shake(2.4, 260)
    })
    for (const h of s.hits()) {
      const t = gate.open + 40 + dist(s.hitP(h), g) / 0.5
      const p0 = s.hitP(h)
      letDown(s, { x: p0.x, y: p0.y + 7 }, 'blow', { ms: 240, delay: Math.max(0, t - 50), over: true })
      s.land(h, t, { size: 2, look: LIT, sound: 'magic2' })
      s.after(t, () => {
        const q = s.hitP(h)
        flare(s, { x: q.x, y: q.y - 2 }, { big: true })
        k.show('cleric-rood', q.x, q.y - 9, { look: LIT, scale: 2, ms: 360, fade: 170, dy: -3, ease: 'Back.easeOut' })
      })
    }
    // the angel, down the stair and out of it: far off and small, then near, its six wings carried wide; it stays over
    // its place a moment and is gathered into the one that was called
    const T1 = gate.open + 180, DOWN = 900, LANDS = 600
    const from = { x: g.x, y: g.y - 38 }, fall = p.y - 23 - from.y
    s.after(T1, () => {
      k.sfx('wings', 0.46)
      const part = { ms: DOWN, dy: fall, ease: 'Cubic.easeOut', fade: 260 }
      // (its pairs: folded down, raised, spread)
      wings(s, { x: from.x, y: from.y - 1 }, { ...part, scale: 0.34, grow: 2.5, lift: -46, beat: 4 })
      wings(s, { x: from.x, y: from.y - 6 }, { ...part, scale: 0.4, grow: 2.5, lift: 54, beat: 12 })
      wings(s, { x: from.x, y: from.y - 4 }, { ...part, scale: 0.52, grow: 2.5, lift: 10, beat: 14 })
      k.show('cleric-seraph', from.x, from.y, { look: LIT, scale: 0.4, grow: 2.5, ...part })
    })
    for (let i = 0; i < 5; i++) s.after(T1 + i * 120, () => drift(s, { x: from.x, y: from.y + fall * Math.min(1, i / 3) }, 3, 'plume', LIT, 14))
    if (m?.id) k.hide(m.id, T1 + LANDS + 60)
    s.after(T1 + LANDS, () => {
      const q = { x: p.x, y: p.y - 23 }
      flare(s, q, { big: true, scale: 1.6, ms: 340 })
      hallow(s, p, 30, { steps: 3, gap: 90, ms: 900 })
      shed(s, { x: p.x, y: p.y - 2 }, 20, 16)
      drift(s, { x: q.x, y: q.y - 4 }, 9, 'plume', LIT, 24)
      k.flash(LIT_TINT, 0.1, 260)
      k.shake(1.6, 200)
      k.sfx('heal3', 0.4, 1.1)
      k.sfx('shimmer', 0.3, 1.2)
    })
    s.after(T1 + LANDS + 60, () => {
      k.tint(m?.id, 0xffffff, 110)
      halo(s, m?.id, m?.x ?? 0, m?.y ?? 0, { ms: 900 })
      const q = k.feet(m?.id, m?.x ?? 0, m?.y ?? 0)
      lifted(s, { x: q.x, y: q.y - 6 }, 10)
    })
  },
  /** (Crown of Glory: a foe felled: a crown of light lifted off where it fell in a thread of light, a share of it to each of the caster's own.) */
  'crown-of-glory:glory': (s) => {
    const k = s.kit
    const from = s.mid(s.c)
    const T0 = 320
    k.shaft(from.x, from.y + 7, { look: LIT, w: 11, h: 84, ms: 260, delay: T0 })
    k.show('crown', from.x, from.y - 6, { look: LIT, scale: 2, ms: 460, dy: -12, fade: 180, ease: 'Quad.easeOut', delay: T0 })
    k.decal(from.x, from.y + 6, { kind: 'hallow', look: LIT, r: 10, ms: 400, delay: T0 })
    s.after(T0, () => k.sfx('heal2', 0.16, 1.5))
    ;(s.c.on ?? []).slice(0, 6).forEach((m, i) => {
      s.after(T0 + 220 + i * 40, () =>
        k.shot({ x: from.x, y: from.y - 16 }, k.chest(m.id, m.x, m.y), { art: 'glint', look: LIT, ms: 300, arc: 12, trail: 4, ease: 'Sine.easeIn', onArrive: () => {
          const p = k.chest(m.id, m.x, m.y)
          flare(s, p, { scale: 0.8, ms: 200 })
          k.show('cleric-plus', p.x, p.y - 8, { look: LIT, ms: 420, dy: -9, fade: 180 })
        } }),
      )
    })
  },

  // ------------------------------------------------------------------ the Avenger (and the Sentence)

  /** One cross held up, and two lashes sprung from it: the scourge's thongs thrown out, a crack at the tip of each, weals laid on each one they met, and black flame come up where the blood falls. */
  scourge: (s) => {
    const k = s.kit
    const [dx, dy] = s.dv
    const n = Math.max(s.c.count ?? 2, s.cuts)
    k.swing(s.c.who, s.c.dir)
    for (let i = 0; i < n; i++) {
      const t = 112 + i * 150
      s.after(t - 40, () => {
        const me = s.me
        const side = i % 2 ? 1 : -1
        const seal = heldSeal(s)
        const depth = dy < 0 ? standing(s.feet.y) - 2 : AIR
        k.glow(seal.x, seal.y, { look: 'blood', r: 6, ms: 110 })
        k.sfx('slash3', 0.3, i ? 1.15 : 0.95)
        // the thongs: three thin lines bent wide of each other
        for (const o of [-1, 0, 1]) {
          const bend = o * 8 + side * 5
          const elbow = { x: seal.x + dx * 5 - dy * bend, y: seal.y + dy * 5 + dx * bend - 3 }
          const tip = sealPoint(s, { x: me.x + dx * 26 - dy * o * 16, y: me.y + dy * 26 + dx * o * 16 })
          k.beam(seal, elbow, { look: 'blood', w: o ? 1 : 2, ms: 130, depth })
          k.beam(elbow, tip, { look: 'blood', w: o ? 1 : 2, ms: 120, delay: 20, depth })
          k.show('glint', tip.x, tip.y, { look: 'blood', scale: 0.7, grow: 1.7, ms: 160, fade: 80, delay: 40 })
        }
      })
      sealLand(s, t, { size: 1, look: 'blood', sound: 'hit3' }, i)
    }
    onHits((st, hit, h) => {
      const kk = st.kit
      const p = sealPoint(st, hit)
      const a = (st.deg + ((st.c.hits?.[h]?.n ?? 0) % 2 ? 62 : 118)) * (PI / 180)
      const ax = Math.cos(a), ay = Math.sin(a)
      for (const o of [-1, 0, 1]) kk.beam({ x: p.x - ax * 8 - ay * o * 3, y: p.y - ay * 8 + ax * o * 3 }, { x: p.x + ax * 8 - ay * o * 3, y: p.y + ay * 8 + ax * o * 3 }, { look: 'blood', w: 1, ms: 300 })
      kk.spray(p.x, p.y, { look: 'blood', n: 6, speed: [30, 100], gravity: 240, life: [240, 460], floor: 8 })
      kk.flame(p.x, p.y + 7, { look: 'penance', h: 15, n: 3, spread: 5, ms: 520, delay: 80 })
      kk.shake(0.6)
    })(s)
  },
  /** A black flame thrown low: dark at its edge, hot at its heart; black fire is left standing along the way it went, and it takes hold where it lands. */
  'black-flame': all(
    gather({ look: 'penance', sound: false }),
    loose({ art: 'orb', look: 'penance', speed: 0.36, trail: 2, glow: 10, recoil: 1.5, sound: 'fireball', pow: { size: 2, look: 'penance', sound: 'flame' } }),
    (s) => {
      const [dx, dy] = s.dv
      const first = s.hits()[0]
      const far = first !== undefined ? Math.max(1, Math.abs(s.c.hits![first].x - s.c.x) + Math.abs(s.c.hits![first].y - s.c.y) - 1) : s.c.lines?.[0]?.len ?? 1
      for (let i = 1; i <= far; i++) {
        const p = s.cell({ x: s.c.x + dx * i, y: s.c.y + dy * i })
        s.kit.flame(p.x + rnd(-2, 2), p.y + 5, { look: 'penance', h: 9, ms: 360, delay: (i * T) / 0.36 })
      }
    },
    onHits((s, p) => {
      const k = s.kit
      k.flame(p.x, p.y + 6, { look: 'penance', n: 5, spread: 7, ms: 900, h: 20 })
      k.flame(p.x, p.y + 6, { look: 'penance', n: 3, spread: 4, ms: 700, h: 13, delay: 320 })
      k.spray(p.x, p.y, { look: 'penance', n: 12, angle: [-PI * 0.8, -PI * 0.2], speed: [30, 100], gravity: -50, life: [320, 700], spread: 5 })
      k.puff(p.x, p.y - 14, { look: 'penance', n: 3, spread: 5, r: 4, tones: [3, 4, 5], rise: 16, ms: 700, delay: 120 })
      k.decal(p.x, p.y + 6, { kind: 'scorch', look: 'penance', r: 9, ms: 1100 })
    }),
  ),
  /** Wrath let in: the red come up from under the feet through the body, fire standing up round the caster, the ground under it darkened. */
  wrath: (s) => {
    const k = s.kit
    const f = s.feet, me = s.me
    gather({ look: 'penance', sound: false })(s)
    k.hop(s.c.who, 2, 200)
    k.pillar(f.x, f.y + 1, { look: 'blood', w: 7, h: 70, from: 'ground', ms: 380, delay: 60 })
    s.after(160, () => {
      k.tint(s.c.who, 0xd8222e, 110)
      k.spray(me.x, me.y, { look: 'blood', n: 14, angle: [-PI * 0.85, -PI * 0.15], speed: [30, 90], gravity: -40, life: [300, 660], spread: 6 })
      hallow(s, s.feet, 18, { look: 'penance', steps: 2, gap: 90, ms: 600 })
      k.shake(1.2)
      k.sfx('blaze', 0.36, 0.8)
    })
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU
      const y = f.y + Math.sin(a) * 6 + 2
      k.flame(f.x + Math.cos(a) * 14, y, { look: 'blood', h: 14, ms: 760, delay: 140 + i * 22, depth: Math.sin(a) > 0 ? standing(y) : standing(f.y) - 1 })
    }
  },
  /** Torment: a thread drawn taut to each bleeding foe, thorns closing on it as it tightens, and all its blood wrung out of it at once. */
  torment: (s) => {
    const k = s.kit
    k.sfx('charge', 0.28, 0.7)
    gather({ look: 'penance', sound: false, motes: 3 })(s)
    s.hits().forEach((h, i) => {
      const t = 170 + i * 70
      const p0 = s.hitP(h)
      const wracked = (s.c.hits?.[h]?.n ?? 0) === 1
      k.beam(s.me, p0, { look: 'blood', w: 1, ms: t + 80 })
      for (let j = 0; j < 3; j++) {
        const a = -PI / 2 + (j / 3) * TAU
        k.shot({ x: p0.x + Math.cos(a) * 30, y: p0.y + Math.sin(a) * 19 }, p0, { art: 'thorn', look: 'thorn', ms: t - 20, ease: 'Quad.easeIn', scale: 2 })
      }
      s.land(h, t, { bare: true })
      s.after(t, () => {
        const p = s.hitP(h)
        k.show('glint', p.x, p.y, { look: 'blood', scale: wracked ? 1.6 : 1.1, grow: 1.8, ms: 220, fade: 110 })
        k.spray(p.x, p.y, { look: 'blood', n: wracked ? 20 : 8, speed: [60, 170], gravity: 260, life: [280, 600], size: [1, 3], floor: 8 })
        k.decal(p.x, p.y + 7, { look: 'blood', kind: 'pool', r: 8, ms: 1400 })
        for (let j = 0; j < 3; j++) k.show('drop', p.x + rnd(-5, 5), p.y, { look: 'blood', ms: rnd(320, 480), dy: rnd(8, 12), delay: 100 + j * 80, fade: 100, ease: 'Quad.easeIn' })
        k.flame(p.x, p.y + 7, { look: 'penance', h: wracked ? 20 : 15, n: wracked ? 4 : 2, spread: 5, ms: 620 })
        hallow(s, { x: p.x, y: p.y + 7 }, 13, { look: 'penance', ms: 700 })
        k.shake(wracked ? 2 : 1)
        k.sfx('stab', 0.4, 0.8)
      })
    })
  },
  /** The Night of Wrath: the dark drawn in on the caster along the ground, then black fire up out of it and out over the ground, ring by ring. */
  'night-of-wrath': (s) => {
    const k = s.kit
    const f = s.feet
    const R = s.c.range ?? 3
    const T0 = 230
    k.dim(0.5, 820, 0x0a0208)
    k.sfx('charge', 0.34, 0.6)
    gather({ look: 'penance', sound: false })(s)
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * TAU, d = rnd(30, 46)
      k.shot({ x: f.x + Math.cos(a) * d, y: f.y - 5 + Math.sin(a) * d * 0.55 }, { x: f.x, y: f.y - 5 }, { art: 'needle', look: 'penance', ms: rnd(140, T0), delay: i * 5, scale: 0.7 })
    }
    k.hop(s.c.who, 3, T0)
    s.after(T0, () => {
      k.tint(s.c.who, 0x3a1248, 120)
      k.flame(f.x, f.y + 3, { look: 'penance', h: 28, n: 5, spread: 9, ms: 560 })
      hallow(s, f, (R + 0.5) * T, { look: 'penance', steps: 3, gap: 75, ms: 700 })
      k.spray(f.x, f.y - 4, { look: 'penance', n: 30, speed: [R * T * 1.3, R * T * 3], life: [280, 600], drag: 2.4, flat: true })
      k.flash(0xe04a6a, 0.12, 220)
      k.shake(3.4, 320)
      k.stop(50)
      k.sfx('boom2', 0.5, 0.7)
      k.sfx('blaze', 0.36, 0.7)
    })
    // the fire run out over the ground
    for (let ring = 1; ring <= R; ring++) {
      const n = 5 + ring * 4
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + ring * 0.5
        const y = f.y + Math.sin(a) * ring * T * 0.62
        k.flame(f.x + Math.cos(a) * ring * T, y, { look: 'penance', h: 10 + ring * 2, ms: 620, delay: T0 + ring * 75 + rnd(0, 40) })
      }
    }
    for (const h of s.hits()) {
      const t = T0 + dist(s.hitP(h), f) / 0.24
      s.land(h, t, { size: 2, look: 'penance', sound: 'hit3' })
      s.after(t, () => {
        const p = s.hitP(h)
        k.spray(p.x, p.y, { look: 'blood', n: 8, speed: [40, 120], gravity: 240, life: [260, 500], floor: 8 })
      })
    }
  },
  /** A crown of thorns: set on the caster's own head a moment, and grown out of the ground in a ring round it, thorn after thorn. */
  'thorn-crown': (s) => {
    const k = s.kit
    const hd = head(s, s.c.who, s.c.x, s.c.y)
    const made = [...(s.c.made ?? [])].sort((a, b) => Math.atan2(a.y - s.c.y, a.x - s.c.x) - Math.atan2(b.y - s.c.y, b.x - s.c.x))
    gather({ look: 'penance', sound: false, motes: 3 })(s)
    k.swing(s.c.who, s.c.dir)
    k.sfx('rumble', 0.3, 1.3)
    k.show('crown', hd.x, hd.y - 12, { look: 'penance', scale: 2, ms: 900, dy: 10, fade: 320, ease: 'Bounce.easeOut' })
    s.landRest(110, 0, { size: 1, look: 'penance', sound: 'hit3' })
    made.forEach((m, i) => {
      const p = s.cell(m)
      const t = 70 + i * 26
      k.spike(p.x, p.y + 6, { look: 'thorn', h: 17, w: 9, hold: 360, delay: t, flipX: i % 2 === 1 })
      s.after(t, () => {
        k.show('thorn', p.x, p.y - 2, { look: 'thorn', ms: 520, angle: rnd(0, 360), turn: 90, fade: 200, scale: 1 })
        k.spray(p.x, p.y + 4, { look: 'earth', n: 4, angle: [-PI * 0.9, -PI * 0.1], speed: [20, 70], gravity: 220, life: [220, 420], floor: 3 })
        if (i % 3 === 0) k.flame(p.x, p.y + 6, { look: 'penance', h: 8, ms: 380, delay: 60 })
        if (i % 4 === 0) k.sfx('hit3', 0.18, 1.2 + i * 0.02)
      })
    })
  },
  /** The Spear of Sorrow: the dark drawn up out of the ground into the hand, a lance of it driven through the whole row, black fire left standing behind it; what it opens weeps. */
  'spear-of-sorrow': (s) => {
    const k = s.kit
    const [dx, dy] = s.dv
    const me = s.me
    const cells = s.c.lines?.[0]?.len ?? 5
    const len = cells * T
    const end = { x: me.x + dx * (len + 8), y: me.y + dy * (len + 8) }
    const T0 = 150, FLY = 110
    gather({ look: 'penance', sound: false })(s)
    for (let i = 0; i < 7; i++) k.shot({ x: me.x + rnd(-10, 10), y: me.y + 13 }, { x: me.x + dx * 6, y: me.y + dy * 6 }, { art: 'needle', look: 'penance', ms: T0 * rnd(0.6, 1), delay: i * 12, scale: 0.6 })
    k.sfx('charge', 0.3, 1.2)
    s.after(T0, () => {
      k.swing(s.c.who, s.c.dir)
      k.lunge(s.c.who, dx * 6, dy * 6)
      k.shake(1.8)
      k.sfx('magic3', 0.42, 1.2)
    })
    k.shot({ x: me.x + dx * 8, y: me.y + dy * 8 }, end, { art: 'spear', look: 'penance', scale: 2, ms: FLY, delay: T0, trail: 2, glow: 10 })
    k.beam(me, end, { look: 'blood', w: 1, ms: 460, delay: T0 + 70 })
    for (let i = 1; i <= cells; i++) {
      const p = s.cell({ x: s.c.x + dx * i, y: s.c.y + dy * i })
      k.flame(p.x + rnd(-2, 2), p.y + 5, { look: 'penance', h: 14, n: 2, spread: 3, ms: 540, delay: T0 + (i / cells) * FLY + 20 })
    }
    for (const h of s.hits()) s.land(h, T0 + (dist(me, s.hitP(h)) / Math.max(1, len)) * FLY, { size: 2, look: 'penance', sound: 'stab' })
    onHits((st, p) => {
      // opened across the lance's way; and tears
      st.kit.beam({ x: p.x - dy * 9, y: p.y - dx * 9 }, { x: p.x + dy * 9, y: p.y + dx * 9 }, { look: 'blood', w: 2, ms: 260 })
      for (let j = 0; j < 3; j++) st.kit.show('drop', p.x + rnd(-5, 5), p.y - 4, { look: 'penance', ms: rnd(420, 620), dy: rnd(12, 18), delay: 60 + j * 90, fade: 120, ease: 'Quad.easeIn' })
    })(s)
  },
  /**
   * All Five at Once: the Five Sufferings hung in the air about the caster, one after another, each to a bell; the star
   * drawn between them; and all five let fall together on every foe near, black fire where each lands.
   */
  'all-five': (s) => {
    const k = s.kit
    const f = s.feet
    const R = ((s.c.range ?? 4) + 0.5) * T
    const SIGNS: [string, string][] = [['thorn', 'thorn'], ['shackle', 'steel'], ['cleric-nail', 'blood'], ['orb', 'penance'], ['drop', 'blood']]
    const STEP = 95, T0 = 140
    k.dim(0.58, 1500, 0x0c0410)
    k.sfx('toll', 0.5, 0.55)
    k.hop(s.c.who, 4, 600)
    gather({ look: 'penance', sound: false })(s)
    const at5 = (i: number): P => {
      const a = -PI / 2 + (i / 5) * TAU
      return { x: f.x + Math.cos(a) * 52, y: f.y - 50 + Math.sin(a) * 27 }
    }
    const FALL = T0 + 5 * STEP + 140
    SIGNS.forEach(([art, look], i) => {
      const p = at5(i)
      const t = T0 + i * STEP
      k.show(art, p.x, p.y + 6, { look, scale: 2, ms: FALL - t + 60, dy: -6, fade: 60, delay: t, ease: 'Back.easeOut' })
      s.after(t, () => {
        k.show('glint', p.x, p.y, { look: 'penance', scale: 0.8, grow: 2, ms: 240, fade: 120 })
        k.sfx('bell', 0.3, 0.7 + i * 0.09)
      })
      // the star's stroke, from this one to the next but one
      k.beam(p, at5((i + 2) % 5), { look: 'blood', w: 2, ms: FALL - t - 60, delay: t + 60 })
    })
    // all five at once
    s.after(FALL, () => {
      for (let i = 0; i < 5; i++) k.show('glint', at5(i).x, at5(i).y, { look: 'penance', scale: 1, grow: 2.2, ms: 240, fade: 120 })
      hallow(s, f, R, { look: 'penance', steps: 4, gap: 80, ms: 900, from: R * 0.3 })
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * TAU
        k.flame(f.x + Math.cos(a) * R * 0.86, f.y + Math.sin(a) * R * 0.53, { look: 'penance', h: 20, n: 2, spread: 4, ms: 760, delay: 60 + (i % 5) * 30 })
      }
      k.flash(0xe04a6a, 0.14, 260)
      k.shake(4.4, 380)
      k.stop(90)
      k.sfx('blast', 0.5, 0.7)
      k.sfx('thunder', 0.3, 0.7)
    })
    for (const h of s.hits()) {
      const p0 = s.hitP(h)
      for (let i = 0; i < 5; i++) k.beam(at5(i), p0, { look: i % 2 ? 'blood' : 'penance', w: 2, ms: 300, delay: FALL - 30 })
      s.land(h, FALL + 30, { size: 3, look: 'penance', sound: 'stab' })
      s.after(FALL + 30, () => {
        const p = s.hitP(h)
        k.spray(p.x, p.y, { look: 'blood', n: 14, speed: [60, 170], gravity: 260, life: [280, 600], size: [1, 3], floor: 8 })
        k.show('shackle', p.x, p.y + 3, { look: 'steel', ms: 900, fade: 320 })
      })
    }
  },

  // ------------------------------------------------------------------ the Inquisitor (and the Last Days)

  /** The heretic's brand: an iron white from the fire, let down on it out of a thread of light and pressed home; it glows where it sits, embers going up from it. */
  'brand-heretic': (s) => {
    const k = s.kit
    const a = s.c.at
    if (!a) return
    const p0 = k.chest(a.id, a.x, a.y)
    const T0 = 200
    gather({ look: 'doom', sound: false, motes: 3 })(s)
    k.swing(s.c.who, s.c.dir)
    k.sfx('fire', 0.3, 1.3)
    k.shaft(p0.x, p0.y + 8, { look: 'doom', w: 11, h: 84, ms: T0 + 80 })
    k.show('cleric-brand', p0.x, p0.y - 38, { look: 'fire', scale: 2, dy: 36, ms: T0, ease: 'Quad.easeIn', fade: 10 })
    held(s, 'cleric-brand', p0.x, p0.y - 2, T0, { look: 'fire', scale: 2 })
    s.landRest(T0, 0, { size: 1, look: 'doom', sound: 'hit3' })
    s.after(T0, () => {
      const p = k.chest(a.id, a.x, a.y)
      k.show('cleric-brand', p.x, p.y - 2, { look: 'fire', scale: 2, ms: 1200, fade: 520 })
      k.spray(p.x, p.y, { look: 'fire', n: 12, angle: [-PI * 0.8, -PI * 0.2], speed: [20, 70], gravity: -30, life: [300, 720] })
      for (let j = 1; j <= 2; j++) s.after(j * 300, () => { const q = k.chest(a.id, a.x, a.y); k.spray(q.x, q.y - 2, { look: 'doom', n: 3, angle: [-PI * 0.65, -PI * 0.35], speed: [12, 34], gravity: -24, life: [420, 760], spread: 3 }) })
      hallow(s, { x: p.x, y: p.y + 7 }, 12, { look: 'doom', ms: 800 })
      k.shake(1.2)
      k.sfx('flame', 0.32, 1.5)
    })
  },
  /** Burn the Heretic: fire run along the ground to it, and a pyre stood up under it round a stake. */
  'burn-the-heretic': (s) => {
    const k = s.kit
    const [dx, dy] = s.dv
    const len = s.c.lines?.[0]?.len ?? 1
    const STEP = 42
    gather({ look: 'doom', sound: false, motes: 3 })(s)
    k.swing(s.c.who, s.c.dir)
    k.sfx('flame', 0.34)
    for (let i = 1; i <= len; i++) {
      const p = s.cell({ x: s.c.x + dx * i, y: s.c.y + dy * i })
      k.flame(p.x + rnd(-2, 2), p.y + 5, { look: 'fire', h: 11, ms: 420, delay: i * STEP })
      s.after(i * STEP, () => k.decal(p.x, p.y + 3, { look: 'fire', kind: 'scorch', r: 6, ms: 900 }))
    }
    for (const h of s.hits()) {
      const hit = s.c.hits![h]
      const t = (Math.abs(hit.x - s.c.x) + Math.abs(hit.y - s.c.y)) * STEP + 30
      s.land(h, t, { bare: true })
      s.after(t, () => {
        const p = s.hitP(h)
        // the stake, and the pyre round it
        k.show('cleric-rood', p.x, p.y - 10, { look: 'doom', scale: 3, ms: 760, fade: 320, depth: standing(p.y + 8) - 2, ease: 'Back.easeOut' })
        for (let j = 0; j < 7; j++) k.flame(p.x + (j - 3) * 4 + rnd(-1, 1), p.y + 7 + (j % 2), { look: 'fire', h: j === 3 ? 24 : 17, ms: 860, delay: j * 18 })
        k.pillar(p.x, p.y + 8, { look: 'fire', w: 4, h: 56, from: 'ground', ms: 380 })
        k.spray(p.x, p.y, { look: 'fire', n: 16, angle: [-PI * 0.8, -PI * 0.2], speed: [40, 130], gravity: -60, life: [360, 800], spread: 6 })
        for (let j = 1; j <= 3; j++) s.after(j * 220, () => k.spray(p.x + rnd(-6, 6), p.y - 6, { look: 'fire', n: 5, angle: [-PI * 0.65, -PI * 0.35], speed: [30, 80], gravity: -50, life: [420, 820], spread: 5 }))
        k.decal(p.x, p.y + 7, { look: 'fire', kind: 'scorch', r: 11, ms: 1300 })
        k.shake(2)
        k.sfx('blaze', 0.44)
      })
    }
  },
  /** Shackles: a chain thrown, and irons out of the ground either side of what it reaches, snapped shut. */
  shackles: (s) => {
    const k = s.kit
    const [dx, dy] = s.dv
    const me = s.me
    const where = aimed(s)
    const p0 = where()
    const ms = Math.max(90, dist(me, p0) / 0.5)
    k.swing(s.c.who, s.c.dir)
    k.sfx('whoosh', 0.3, 1.2)
    k.shot({ x: me.x + dx * 6, y: me.y + dy * 6 }, p0, { art: 'chain', look: 'steel', ms, trail: 5 })
    k.beam(me, p0, { look: 'steel', w: 1, ms: 420, delay: ms * 0.6 })
    s.landRest(ms, 0, { bare: true })
    if (!s.hits().length) return
    s.after(ms, () => {
      const p = where()
      for (const side of [-1, 1]) {
        k.beam({ x: p.x + side * 17, y: p.y + 9 }, { x: p.x + side * 3, y: p.y + 3 }, { look: 'steel', w: 2, ms: 760 })
        k.show('glint', p.x + side * 17, p.y + 9, { look: 'steel', scale: 0.6, grow: 1.6, ms: 180, fade: 90 })
        k.spray(p.x + side * 17, p.y + 9, { look: 'earth', n: 4, angle: [-PI * 0.9, -PI * 0.1], speed: [20, 60], gravity: 200, life: [200, 400], floor: 2 })
      }
      k.show('shackle', p.x, p.y + 3, { look: 'steel', scale: 2, ms: 900, fade: 320 })
      hallow(s, { x: p.x, y: p.y + 7 }, 12, { look: 'doom', ms: 700 })
      k.shake(0.8)
      k.sfx('hit3', 0.3)
    })
  },
  /** Purging Flame: a ball of white-gold fire lobbed, and where it breaks a cross of fire stood over the burning. */
  'purging-flame': all(
    gather({ look: 'doom', sound: false }),
    loose({
      art: 'orb', look: 'fire', speed: 0.34, arc: 12, trail: 2, glow: 12, recoil: 2, sound: 'fireball', pow: false,
      onEnd: (s, _end, ms) => {
        const k = s.kit
        const c = s.cell(s.c.at ?? s.c)
        const r = ((s.c.radius ?? 1) + 0.5) * T
        s.landRest(ms, 0, { size: 2, look: 'doom', sound: false })
        s.after(ms, () => {
          k.show('cleric-rood', c.x, c.y - 18, { look: 'fire', scale: 4, ms: 640, fade: 300, dy: -4, ease: 'Back.easeOut' })
          for (let i = 0; i < 9; i++) {
            const a = (i / 9) * TAU, d = rnd(0.3, 1) * r
            k.flame(c.x + Math.cos(a) * d, c.y + 4 + Math.sin(a) * d * 0.55, { look: 'fire', h: rnd(11, 18), ms: rnd(520, 820), delay: i * 18 })
          }
          k.decal(c.x, c.y + 3, { kind: 'scorch', look: 'fire', r: Math.round(r * 0.8), ms: 1300 })
          k.spray(c.x, c.y, { look: 'fire', n: 18, angle: [-PI * 0.9, -PI * 0.1], speed: [40, 150], gravity: -50, life: [320, 760], spread: r * 0.5 })
          hallow(s, { x: c.x, y: c.y + 3 }, r + 4, { look: 'doom', steps: 2, gap: 80, ms: 600 })
          k.shake(2.2)
          k.sfx('explosion', 0.42)
        })
      },
    }),
  ),
  /**
   * Sentence: the cross pointed, and the sword of the sentence hung over the one it names in a shaft of light — a
   * breath — then let fall through it.
   */
  sentence: (s) => {
    const k = s.kit
    const where = aimed(s)
    const p0 = where()
    const HANG = 300, FALL = 100, T1 = HANG + FALL
    k.dim(0.42, 900, 0x120804)
    k.sfx('toll', 0.5, 0.8)
    gather({ look: 'doom', sound: false, motes: 3 })(s)
    k.swing(s.c.who, s.c.dir)
    // the ground it stands on marked, the hour drawing in on it; light opened over it
    hallow(s, { x: p0.x, y: p0.y + 10 }, 9, { look: 'doom', steps: 3, gap: 100, ms: 500, from: 22 })
    k.shaft(p0.x, p0.y + 9, { look: 'doom', w: 17, h: 116, ms: T1 + 40 })
    // (its point down: the picture's middle rides 24 above its point)
    k.show('sword', p0.x, p0.y - 92, { look: 'fire', angle: 90, scale: 3, ms: HANG, dy: 8, ease: 'Sine.easeOut', fade: 10 })
    k.show('sword', p0.x, p0.y - 84, { look: 'fire', angle: 90, scale: 3, delay: HANG, ms: FALL, dy: 62, ease: 'Quad.easeIn', fade: 10 })
    held(s, 'sword', p0.x, p0.y - 22, T1, { look: 'fire', angle: 90, scale: 3 })
    s.landRest(T1, 0, { size: 3, look: 'doom', sound: 'sword' })
    s.after(T1, () => {
      const p = where()
      k.show('sword', p.x, p.y - 22, { look: 'fire', angle: 90, scale: 3, ms: 560, fade: 260 })
      flare(s, { x: p.x, y: p.y + 2 }, { big: true, look: 'doom', scale: 1.4, ms: 300 })
      hallow(s, { x: p.x, y: p.y + 8 }, 30, { look: 'doom', steps: 3, gap: 70, ms: 800 })
      shed(s, { x: p.x, y: p.y + 6 }, 22, 16, 'doom')
      k.decal(p.x, p.y + 8, { look: 'earth', kind: 'crack', r: 16, ms: 1600 })
      k.flash(0xffd24a, 0.16, 220)
      k.shake(4, 340)
      s.after(34, () => k.stop(70))
      k.sfx('blast', 0.5, 0.9)
      if (s.hits().length) stars(s, p, 'doom')
    })
  },
  /** Doom pronounced: a thread to the one it names, a death's head hung over it in a thin light, and the hour drawing in under its feet until it falls. */
  doom: (s) => {
    const k = s.kit
    const a = s.c.at
    if (!a) return
    // (how long until it falls)
    const span = Math.max(1500, (s.c.ticks ?? 50) * 100)
    gather({ look: 'doom', sound: false, motes: 3 })(s)
    k.swing(s.c.who, s.c.dir)
    k.sfx('toll', 0.42, 0.7)
    k.beam(s.me, k.chest(a.id, a.x, a.y), { look: 'doom', w: 1, ms: 320 })
    s.after(170, () => {
      const p = k.chest(a.id, a.x, a.y)
      k.shaft(p.x, p.y + 9, { look: 'doom', w: 11, h: 84, ms: 520 })
      hung(s, a.id, a.x, a.y, 'skull', { look: 'doom', scale: 2, ms: span - 320 })
      k.spray(p.x, p.y, { look: 'doom', n: 8, speed: [20, 60], life: [260, 520] })
    })
    // the hour drawing in: the marked ground closing on it stroke by stroke, a bell under the last of them
    const n = Math.max(3, Math.min(10, Math.round(span / 500)))
    const gap = (span - 420) / n
    for (let i = 0; i < n; i++)
      s.after(170 + i * gap, () => {
        const q = k.feet(a.id, a.x, a.y)
        k.decal(q.x, q.y, { kind: 'hallow', look: 'doom', r: Math.round(26 - (18 * i) / (n - 1)), ms: Math.max(60, gap - 240) })
        if (i >= n - 3) k.sfx('bell', 0.14, 0.6 + (i - (n - 3)) * 0.1)
      })
  },
  /** (The doom falls: the bell's last stroke, the death's head come down through the one it hung over in a shaft of light.) */
  'doom:fall': (s) => {
    const k = s.kit
    const a = s.c.at
    if (!a) return
    const p0 = k.chest(a.id, a.x, a.y)
    const FALL = 170
    k.sfx('toll', 0.5, 0.55)
    k.shaft(p0.x, p0.y + 9, { look: 'doom', w: 17, h: 116, ms: FALL + 120, depth: AIR - 2 })
    k.show('skull', p0.x, p0.y - 78, { look: 'doom', scale: 2, dy: 70, ms: FALL, ease: 'Quad.easeIn', fade: 10 })
    s.landRest(FALL, 0, { size: 3, look: 'doom', sound: 'thunder' })
    s.after(FALL, () => {
      const p = k.chest(a.id, a.x, a.y)
      flare(s, { x: p.x, y: p.y }, { big: true, look: 'doom', scale: 1.2 })
      hallow(s, { x: p.x, y: p.y + 8 }, 26, { look: 'doom', steps: 3, gap: 70, ms: 700 })
      shed(s, { x: p.x, y: p.y + 6 }, 18, 12, 'doom')
      k.decal(p.x, p.y + 8, { look: 'earth', kind: 'crack', r: 14, ms: 1500 })
      k.puff(p.x, p.y + 6, { look: 'earth', n: 4, spread: 12, r: 5 })
      k.shake(2.8, 260)
    })
  },
  /** Confess: an eye opened over the confessor; it looks at each one near, and each goes down under the look. */
  confess: (s) => {
    const k = s.kit
    const f = s.feet
    const hd = head(s, s.c.who, s.c.x, s.c.y)
    const eye = { x: hd.x, y: hd.y - 16 }
    gather({ look: 'doom', sound: false, motes: 3 })(s)
    hallow(s, f, reach(s, 3), { look: 'doom', steps: 3, gap: 90, ms: 700 })
    k.show('eye', eye.x, eye.y + 4, { look: 'doom', scale: 2.5, ms: 860, fade: 260, dy: -4, ease: 'Back.easeOut' })
    k.sfx('bell', 0.36, 0.7)
    s.hits().forEach((h, i) => {
      const t = 150 + i * 45
      k.beam(eye, s.hitP(h), { look: 'doom', w: 1, ms: 280, delay: t - 70 })
      s.land(h, t, { size: 1, look: 'doom', sound: i ? false : 'hit2' })
      s.after(t, () => {
        const p = s.hitP(h)
        k.show('cleric-down', p.x, p.y - 22, { look: 'doom', scale: 2, dy: 10, ms: 460, fade: 180, ease: 'Quad.easeIn' })
        k.puff(p.x, p.y + 7, { look: 'earth', n: 2, spread: 6, r: 4 })
      })
    })
  },
  /**
   * The Last Judgement: the light goes; seven seals are broken about the one judged, a thin light let down and a bell
   * for each; the marked ground draws in; then the judgement itself comes down on it, and the brand is left where it stood.
   */
  'last-judgement': (s) => {
    const k = s.kit
    const a = s.c.at
    if (!a) return
    const where = (): P => k.chest(a.id, a.x, a.y)
    const p0 = where()
    const g = { x: p0.x, y: p0.y + 9 }
    const STEP = 62, T0 = 180
    const T1 = T0 + 7 * STEP + 130
    k.dim(0.62, T1 + 500, 0x0c0604)
    k.sfx('toll', 0.5, 0.5)
    gather({ look: 'doom', sound: false })(s)
    k.swing(s.c.who, s.c.dir)
    k.hop(s.c.who, 3, 400)
    k.beam(s.me, p0, { look: 'doom', w: 1, ms: 500 })
    hallow(s, g, 31, { look: 'doom', ms: T1 + 200 })
    // the seven seals
    for (let i = 0; i < 7; i++) {
      const ang = -PI / 2 + (i / 7) * TAU
      const q = { x: g.x + Math.cos(ang) * 30, y: g.y + Math.sin(ang) * 17 }
      const t = T0 + i * STEP
      k.shaft(q.x, q.y, { look: 'doom', w: 7, h: 130, ms: T1 - t, delay: t, motes: 2, depth: AIR - 3 })
      s.after(t, () => {
        k.show('glint', q.x, q.y - 1, { look: 'doom', scale: 0.7, grow: 1.8, ms: 220, fade: 110 })
        k.sfx('bell', 0.24, 0.6 + i * 0.07)
        k.shake(0.6)
      })
    }
    hallow(s, g, 8, { look: 'doom', steps: 3, gap: 90, ms: 200, from: 30, delay: T1 - 300 })
    // the eighth
    k.shaft(g.x, g.y + 2, { look: 'doom', w: 33, h: 150, ms: 380, delay: T1 - 40, depth: AIR - 2, motes: 14 })
    s.landRest(T1, 0, { size: 3, look: 'doom', sound: 'thunder' })
    s.after(T1, () => {
      const p = where()
      k.show('cleric-brand', p.x, p.y - 2, { look: 'doom', scale: 2, ms: 1300, fade: 560, delay: 260 })
      flare(s, { x: p.x, y: p.y }, { big: true, look: 'doom', scale: 1.8, ms: 360 })
      hallow(s, g, 56, { look: 'doom', steps: 4, gap: 80, ms: 1100, from: 20 })
      shed(s, { x: g.x, y: g.y - 2 }, 30, 26, 'doom')
      k.decal(g.x, g.y, { look: 'earth', kind: 'crack', r: 22, ms: 2000 })
      k.decal(g.x, g.y, { look: 'doom', kind: 'scorch', r: 18, ms: 2000 })
      k.spray(g.x, g.y - 4, { look: 'doom', n: 30, angle: [-PI, 0], speed: [70, 230], gravity: 300, life: [320, 720], size: [1, 3], floor: 6 })
      k.puff(g.x, g.y, { look: 'earth', n: 6, spread: 20, r: 6 })
      k.flash(0xfff0c0, 0.18, 280)
      k.shake(5, 420)
      k.stop(120)
      k.sfx('blast', 0.55, 0.6)
      k.sfx('crash', 0.4, 0.7)
    })
  },

  // ------------------------------------------------------------------ the new skills of the cross

  /** Holy Nova: a star opened at the breast, its rays thrown along the ground; what they pass is struck, and the caster's own are mended as they reach them. */
  'holy-nova': (s) => {
    selfMended.add(s)
    const k = s.kit
    const f = s.feet
    const R = reach(s, 2)
    const T0 = 90
    k.hop(s.c.who, 5, 240)
    k.sfx('charge', 0.2, 1.7)
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU
      k.shot({ x: f.x + Math.cos(a) * 24, y: f.y - 8 + Math.sin(a) * 15 }, { x: f.x, y: f.y - 8 }, { art: 'glint', look: LIT, ms: T0, ease: 'Quad.easeIn' })
    }
    s.after(T0, () => {
      const me = s.me
      flare(s, me, { big: true, scale: 2, ms: 340 })
      letDown(s, { x: f.x, y: f.y + 1 }, 'wide', { ms: 200 })
      // the rays, laid along the ground: long ones and short in turn, each with a light flown off its end
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * TAU, long = i % 2 === 0
        const d = long ? R * 1.05 : R * 0.62
        const to = { x: f.x + Math.cos(a) * d, y: f.y - 2 + Math.sin(a) * d * 0.72 }
        k.beam({ x: f.x + Math.cos(a) * 7, y: f.y - 2 + Math.sin(a) * 5 }, to, { look: LIT, w: long ? 4 : 2, ms: long ? 240 : 170, depth: GROUND + 0.6 })
        if (long) k.shot({ x: f.x, y: f.y - 4 }, to, { art: 'cleric-flare', look: LIT, ms: 210, ease: 'Quad.easeOut', scale: 0.7, trail: 4 })
      }
      hallow(s, f, R, { steps: 4, gap: 55, ms: 800 })
      shed(s, { x: f.x, y: f.y - 2 }, R * 0.6, 22)
      k.shake(1.8, 200)
      k.sfx('heal2', 0.4, 1.1)
      k.sfx('magic2', 0.34, 0.9)
    })
    for (const h of s.hits()) {
      const t = T0 + 20 + dist(s.hitP(h), f) / 0.32
      s.land(h, t, { size: 2, look: LIT, sound: 'hit2' })
    }
    for (const m of s.c.on ?? []) {
      const t = T0 + 60 + dist(k.feet(m.id, m.x, m.y), f) / 0.32
      halo(s, m.id, m.x, m.y, { delay: t })
      s.after(t, () => {
        const q = k.feet(m.id, m.x, m.y), p = k.chest(m.id, m.x, m.y)
        letDown(s, { x: q.x, y: q.y + 1 }, 'thread', { ms: 240 })
        for (let j = 0; j < 3; j++) k.show('cleric-plus', p.x + (j - 1) * 8, p.y - 2, { look: LIT, ms: 620, dy: -rnd(13, 20), fade: 220, delay: j * 60, ease: 'Sine.easeOut' })
        lifted(s, p, 6)
        k.tint(m.id, LIT_TINT, 60)
      })
    }
  },
  /** Purify: water of light tipped out over each one's head; what clung to them runs off dark at their feet, and is gone out of the ground. */
  purify: (s) => {
    selfMended.add(s)
    const k = s.kit
    const me = s.me
    k.hop(s.c.who, 2, 260)
    k.sfx('shimmer', 0.3, 1.3)
    k.show('hand', me.x, me.y - 22, { look: LIT, scale: 2, ms: 420, dy: -5, fade: 180 })
    ;(s.c.on ?? []).forEach((m, i) => {
      const t = 150 + Math.min(i, 6) * 80
      const FALL = 170, POUR = 380
      s.after(t, () => {
        const hd = head(s, m.id, m.x, m.y), q = k.feet(m.id, m.x, m.y)
        // the water: gathered over the head, then down in a sheet
        const src = { x: hd.x, y: hd.y - 30 }
        k.show('cleric-halo', src.x, src.y, { look: 'frost', scale: 1.4, ms: FALL + POUR, fade: 160 })
        k.show('glint', src.x, src.y, { look: 'frost', scale: 0.8, grow: 1.8, ms: 220, turn: 45, fade: 100 })
        for (let j = 0; j < 16; j++) {
          const x = rnd(-6, 6)
          k.shot({ x: src.x + x, y: src.y + 2 }, { x: src.x + x * 1.2, y: hd.y + 2 }, { art: 'needle', look: 'frost', ms: FALL * rnd(0.7, 1), delay: j * (POUR / 16), ease: 'Quad.easeIn', scale: 0.9 })
        }
        for (const o of [-1, 0, 1]) k.beam({ x: hd.x + o * 4, y: src.y + 3 }, { x: hd.x + o * 4, y: hd.y + 3 }, { look: 'frost', w: o ? 2 : 4, ms: POUR, delay: FALL * 0.6 })
        k.decal(q.x, q.y, { kind: 'pool', look: 'umbra', r: 11, ms: 330, delay: FALL })
      })
      s.after(t + FALL, () => {
        const hd = head(s, m.id, m.x, m.y), q = k.feet(m.id, m.x, m.y), p = k.chest(m.id, m.x, m.y)
        if (!i) k.sfx('water', 0.36, 1.1)
        // it breaks on the crown and runs down both sides; the dark goes before it
        for (let j = 0; j < 3; j++) k.spray(hd.x, hd.y + 2, { look: 'frost', n: 7, angle: [-PI * 0.95, -PI * 0.05], speed: [30, 70], gravity: 260, life: [260, 460], size: [1, 3], floor: q.y - hd.y, delay: j * 90 })
        k.spray(p.x, p.y, { look: 'umbra', n: 12, angle: [PI * 0.1, PI * 0.9], speed: [14, 46], gravity: 170, life: [320, 560], size: [2, 3], spread: 5, floor: q.y - p.y, ramp: [3, 4, 4, 5] })
        k.tint(m.id, 0x9fd8ff, 90)
      })
      s.after(t + FALL + POUR, () => {
        const q = k.feet(m.id, m.x, m.y), p = k.chest(m.id, m.x, m.y)
        k.tint(m.id, 0xffffff, 70)
        flare(s, { x: p.x, y: p.y - 4 }, { big: true })
        hallow(s, q, 15, { steps: 2, gap: 80, ms: 600 })
        k.puff(q.x, q.y - 2, { look: 'umbra', n: 3, spread: 9, r: 4, rise: 14, ms: 480, tones: [3, 4, 5] })
        lifted(s, p, 9)
        if (!i) k.sfx('heal', 0.32, 1.2)
      })
    })
  },
  /** Aegis: a great shield of gold stood before the caster; the same shield is sent to each of its own, and seen to arrive. */
  aegis: (s) => {
    const k = s.kit
    const [dx, dy] = s.dv
    const me = s.me, f = s.feet
    const g = { x: me.x + dx * 13, y: me.y + dy * 13 - 3 }
    const T0 = 150
    /** The shield set down before one: large, then to its size; it stands, and goes into the one it keeps. */
    const stand = (p: P, scale: number, ms: number) => {
      k.show('cleric-ward', p.x, p.y, { look: LIT, scale: scale * 1.7, grow: 1 / 1.7, ms: 130, fade: 10, ease: 'Quad.easeIn' })
      k.show('cleric-ward', p.x, p.y, { look: LIT, scale, ms, fade: 260, delay: 120 })
    }
    letDown(s, { x: f.x, y: f.y + 1 }, 'soft', { ms: 320 })
    k.sfx('charge', 0.22, 1.4)
    for (const [ox, oy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.shot({ x: g.x + ox * 30, y: g.y + oy * 22 }, g, { art: 'glint', look: LIT, ms: T0, trail: 4, ease: 'Quad.easeIn' })
    s.after(T0 - 20, () => stand(g, 3, 760))
    s.after(T0 + 110, () => {
      flare(s, g, { big: true, scale: 1.5 })
      hallow(s, { x: g.x, y: g.y + 12 }, 24, { steps: 2, gap: 80, ms: 800 })
      shed(s, { x: g.x, y: g.y + 12 }, 18, 14)
      k.tint(s.c.who, LIT_TINT, 80)
      k.shake(1.6, 180)
      k.sfx('bell', 0.42, 0.8)
      k.sfx('thud', 0.3, 0.9)
    })
    orbit(s, 'glint', 4, { delay: T0 + 180, r: 15, ms: 900 })
    ;(s.c.on ?? []).forEach((m, i) => {
      const t = T0 + 190 + i * 60, FLY = 240
      s.after(t, () => k.shot(g, k.chest(m.id, m.x, m.y), { art: 'cleric-flare2', look: LIT, ms: FLY, arc: 18, trail: 2, glow: 12, scale: 0.7, ease: 'Sine.easeInOut' }))
      s.after(t + FLY, () => {
        const p = k.chest(m.id, m.x, m.y), q = k.feet(m.id, m.x, m.y)
        stand({ x: p.x, y: p.y - 1 }, 2, 640)
        s.after(110, () => {
          flare(s, p)
          hallow(s, q, 13, { ms: 700 })
          k.tint(m.id, LIT_TINT, 80)
          k.sfx('bell', 0.2, 1.2 + i * 0.08)
        })
      })
    })
  },
  /** The Returning Cross: a tall cross thrown turning down the whole line, and back to the hand; it cuts as it goes and as it comes. */
  'returning-cross': (s) => {
    const k = s.kit
    const [dx, dy] = s.dv
    const line = s.c.lines?.[0]
    const len = Math.max(1, line?.len ?? s.c.range ?? 5) * T
    const me = s.me
    const from = { x: me.x + dx * 8, y: me.y + dy * 8 - 1 }
    const end = { x: me.x + dx * len, y: me.y + dy * len - 1 }
    const span = dist(from, end) || 1
    const WIND = 80, OUT = 90 + span * 2.2, TURN = 60, BACK = 80 + span * 2
    const back = WIND + OUT + TURN
    gather({ look: LIT, sound: false, motes: 3 })(s)
    s.after(WIND, () => {
      k.swing(s.c.who, s.c.dir)
      k.lunge(s.c.who, dx * 4, dy * 4)
      k.sfx('whoosh', 0.4, 0.8)
      flare(s, from)
    })
    k.shot(from, end, { art: 'cleric-rood', look: LIT, scale: 2, spin: 26, ms: OUT, delay: WIND, ease: 'Quad.easeOut', trail: 4, glow: 15 })
    s.after(WIND + OUT, () => {
      k.show('cleric-rood', end.x, end.y, { look: LIT, scale: 2, turn: 200, ms: TURN + 20, fade: 10 })
      flare(s, end, { big: true })
      k.sfx('bell', 0.22, 1.5)
    })
    k.shot(end, from, { art: 'cleric-rood', look: LIT, scale: 2, spin: -26, ms: BACK, delay: back, ease: 'Quad.easeIn', trail: 4, glow: 15 })
    s.after(back, () => k.sfx('whoosh', 0.34, 1.1))
    s.after(back + BACK, () => {
      flare(s, from, { big: true })
      k.recoil(s.c.who, -dx * 3, -dy * 3)
      halo(s, s.c.who, s.c.x, s.c.y, { ms: 460 })
      k.sfx('bell', 0.3, 1.1)
    })
    // its light left on the ground it went over
    for (let i = 1; i <= Math.round(len / T); i++) {
      const p = s.cell({ x: s.c.x + dx * i, y: s.c.y + dy * i })
      const u = Math.min(1, (i * T) / span)
      hallow(s, { x: p.x, y: p.y + 4 }, 8, { ms: 460, delay: WIND + OUT * (1 - Math.sqrt(1 - u)) })
    }
    for (const h of s.hits()) {
      const home = (s.c.hits?.[h]?.n ?? 0) > 0
      const p0 = s.hitP(h)
      const u = Math.max(0, Math.min(1, Math.abs((p0.x - from.x) * dx + (p0.y - from.y) * dy) / span))
      const t = home ? back + BACK * Math.sqrt(1 - u) : WIND + OUT * (1 - Math.sqrt(1 - u))
      s.land(h, t, { size: home ? 2 : 1, look: LIT, sound: home ? 'slash2' : 'hit2' })
      s.after(t, () => {
        const p = s.hitP(h)
        k.beam({ x: p.x - dy * 13 - dx * 5, y: p.y - dx * 13 - dy * 5 }, { x: p.x + dy * 13 + dx * 5, y: p.y + dx * 13 + dy * 5 }, { look: LIT, w: 3, ms: 170 })
        if (home) shed(s, { x: p.x, y: p.y + 6 }, 13, 8)
      })
    }
  },
  /** Revelation: the clouds drawn back from over the caster and an eye of light behind them; it stays open while the light falls. */
  revelation: (s) => {
    const k = s.kit
    const f = s.feet
    const life = Math.max(1, s.c.count ?? 4) * 1000
    const sky = { x: f.x, y: f.y - 74 }
    k.dim(0.38, Math.min(1500, life), 0x120c04)
    k.hop(s.c.who, 4, 500)
    k.sfx('toll', 0.42, 1.2)
    k.sfx('shimmer', 0.32, 0.8)
    // the clouds: over the place together, then drawn away to either side
    const BANKS: [string, number, number][] = [['cleric-cloud', -8, 0], ['cleric-cloud2', 9, 2], ['cleric-cloud2', -24, 4], ['cleric-cloud', 25, 5]]
    BANKS.forEach(([name, x, y], i) => k.show(name, sky.x + x, sky.y + y, { look: LIT, scale: 2, ms: life, dx: Math.sign(x) * 24, fade: 600, ease: 'Cubic.easeOut', depth: AIR - 4 + i * 0.01 }))
    s.after(200, () => {
      k.glow(sky.x, sky.y, { look: LIT, r: 34, ms: 1100, alpha: 0.6, grow: 1.2, depth: AIR - 5 })
      k.show('cleric-flare2', sky.x, sky.y, { look: LIT, scale: 0.6, grow: 4, ms: life - 200, fade: 500, turn: 45, ease: 'Cubic.easeOut', depth: AIR - 4.5 })
      k.show('eye', sky.x, sky.y, { look: LIT, scale: 1, grow: 3, ms: life - 200, fade: 400, ease: 'Back.easeOut', depth: AIR - 3 })
      letDown(s, { x: f.x, y: f.y + 1 }, 'great', { ms: 620, motes: 14 })
      halo(s, s.c.who, s.c.x, s.c.y, { ms: 1400, scale: 2 })
      hallow(s, f, ((s.c.radius ?? 2) + 0.5) * T, { steps: 3, gap: 110, ms: life - 700 })
      k.tint(s.c.who, 0xffffff, 80)
      k.flash(LIT_TINT, 0.12, 300)
      k.shake(1.6, 260)
      k.sfx('heal3', 0.42, 0.8)
      drift(s, { x: f.x, y: f.y - 30 }, 7, 'plume', LIT, 26)
    })
  },
  'revelation:volley': (s) => {
    const k = s.kit
    const c = s.cell(s.c.at ?? s.c)
    const R = ((s.c.radius ?? 2) + 0.5) * T
    const last = (s.c.count ?? 1) <= 1
    const T0 = s.c.n ? 60 : 420
    const struck = new Set((s.c.hits ?? []).map((h) => `${h.x},${h.y}`))
    const free = (s.c.cells ?? []).filter((q) => !struck.has(`${q.x},${q.y}`) && Math.max(Math.abs(q.x * T + 8 - c.x), Math.abs(q.y * T + 8 - c.y)) > T)
    for (let i = 0; i < 6 && free.length; i++) {
      const p = s.cell(free.splice(Math.floor(Math.random() * free.length), 1)[0])
      const t = T0 + i * 45
      letDown(s, { x: p.x, y: p.y + 5 }, i % 2 ? 'thin' : 'soft', { ms: 170, delay: t, motes: 3 })
      s.after(t + 60, () => (flare(s, { x: p.x, y: p.y + 4 }, { scale: 0.8 }), shed(s, { x: p.x, y: p.y + 5 }, 8, 4)))
    }
    s.hits().forEach((h, i) => {
      const t = T0 + 40 + Math.min(i, 8) * 45
      const p0 = s.hitP(h)
      letDown(s, { x: p0.x, y: p0.y + 7 }, 'blow', { ms: 170, delay: Math.max(0, t - 50), over: true, motes: 4 })
      s.land(h, t, { size: 2, look: LIT, sound: i ? false : 'magic2' })
      s.after(t, () => flare(s, s.hitP(h), { big: true }))
    })
    s.after(T0, () => {
      // (the caster's own share of it, a little each time)
      const me = s.me
      k.show('cleric-plus', me.x + rnd(-7, 7), me.y - 8, { look: LIT, ms: 620, dy: -14, fade: 220 })
      lifted(s, me, 4)
      k.sfx('shimmer', 0.22, 1 + (s.c.n ?? 0) * 0.08)
      if (last) {
        hallow(s, { x: c.x, y: c.y + 3 }, R, { steps: 3, gap: 70, ms: 700 })
        k.shake(1.6, 200)
        k.sfx('heal2', 0.3, 0.8)
      }
    })
  },

  /** The Pyre of the Guilty: logs thrown up out of the broken ground, a stake over them, and black fire from the middle out through all who stand there. */
  'pyre-of-the-guilty': (s) => {
    const k = s.kit
    const c = s.cell(s.c.at ?? s.c)
    const g = { x: c.x, y: c.y + 5 }
    const T0 = 190
    k.dim(0.34, 700, 0x0a0208)
    gather({ look: 'penance', sound: false, motes: 3 })(s)
    k.swing(s.c.who, s.c.dir)
    k.hop(s.c.who, 4, 170)
    k.sfx('rumble', 0.4, 0.8)
    // the ground drawn in and split, the wood come up out of it
    hallow(s, g, 10, { look: 'penance', steps: 3, gap: 55, ms: 900, from: 30 })
    k.decal(g.x, g.y, { kind: 'crack', look: 'earth', r: 25, ms: 1700, delay: 90 })
    k.show('cleric-calvary', g.x, g.y + 2, { look: 'penance', scale: 2.4, originY: 1, dy: -2, ms: 1150, fade: 260, delay: 80, ease: 'Back.easeOut', depth: standing(g.y) - 0.3 })
    for (const [x, y, w] of [[-13, 2, 1.5], [13, 2, 1.5], [0, 6, 2]]) {
      k.show('cleric-pyre', g.x + x, g.y + y + 12, { look: 'earth', scale: w, originY: 1, dy: -12, ms: 1200, fade: 260, delay: 60, ease: 'Back.easeOut', depth: standing(g.y + y) })
      k.puff(g.x + x, g.y + y, { look: 'earth', n: 3, r: 5, spread: 6, delay: 70 })
    }
    // the fire: up through the middle, then cell by cell to the edge
    for (const q of s.c.cells ?? []) {
      const p = s.cell(q)
      const d = dist(p, c) / T
      const t = T0 + d * 55
      k.flame(p.x, p.y + 6, { look: 'penance', h: d < 0.5 ? 34 : 24, n: d < 0.5 ? 5 : 3, spread: 6, ms: 900 - d * 120, delay: t })
      k.flame(p.x, p.y + 7, { look: 'blood', h: 13, n: 1, spread: 5, ms: 620, delay: t + 60 })
    }
    for (const h of s.hits()) {
      const t = T0 + (dist(s.hitP(h), c) / T) * 55
      s.land(h, t, { size: 2, look: 'penance', sound: false })
      s.after(t, () => {
        const p = s.hitP(h)
        k.tint(s.c.hits![h].id, 0x3a1248, 100)
        k.spray(p.x, p.y, { look: 'penance', n: 10, angle: [-PI * 0.8, -PI * 0.2], speed: [40, 120], gravity: -60, life: [320, 700], spread: 6 })
      })
    }
    s.after(T0, () => {
      k.pillar(g.x, g.y, { look: 'penance', w: 15, h: 88, from: 'ground', ms: 420 })
      k.decal(g.x, g.y, { kind: 'scorch', look: 'penance', r: 27, ms: 1800 })
      k.spray(g.x, g.y - 6, { look: 'blood', n: 24, angle: [-PI * 0.9, -PI * 0.1], speed: [50, 170], gravity: 40, life: [420, 900], spread: 12 })
      k.shake(2.6, 300)
      k.stop(35)
      k.sfx('blaze', 0.48, 0.7)
      k.sfx('boom', 0.3, 0.8)
    })
    for (let i = 0; i < 5; i++) k.puff(g.x + rnd(-16, 16), g.y - 24, { look: 'penance', n: 2, spread: 7, r: 6, tones: [3, 4, 5], rise: 30, ms: 900, delay: T0 + 140 + i * 110 })
  },
  /** The Fallen Wing: black wings opened at the back, the fall on them, the ground broken where it ends; ash and feathers after. */
  'fallen-wing': (s) => {
    const k = s.kit
    const path = s.c.path ?? []
    const moved = path.length > 1
    const f = s.feet
    const from = moved ? { x: path[0].x * T + T / 2, y: (path[0].y + 1) * T } : f
    const to = moved ? { x: path[path.length - 1].x * T + T / 2, y: (path[path.length - 1].y + 1) * T } : f
    const RISE = 60, FLY = 270, ARC = 32
    const land = RISE + FLY
    k.dim(0.3, 560, 0x0a0208)
    k.sfx('wings', 0.5, 0.7)
    if (moved) k.fly(s.c.who, from, { ms: FLY, delay: RISE, arc: ARC, ease: 'Sine.easeIn', trail: 'penance' })
    else k.hop(s.c.who, ARC, FLY, RISE)
    if (moved) k.hide(s.c.who, RISE)
    k.puff(from.x, from.y - 2, { look: 'penance', n: 5, r: 6, spread: 10, tones: [3, 4, 5] })
    k.ghost(s.c.who, { look: 'penance', at: from, ms: 260, alpha: 0.8 })
    // the wings, going with the body: raised as it goes up, folded back as it drops
    for (const side of [-1, 1]) {
      const img = k.scene.add.image(from.x, from.y - 14, k.art('cleric-fallen', 'penance')).setOrigin(side > 0 ? 0 : 1, 0.5).setFlipX(side > 0).setDepth(AIR - 1).setScale(0.4)
      const at = { k: 0 }
      let shed0 = 0
      k.scene.tweens.add({
        targets: at,
        k: 1,
        duration: land,
        onUpdate: () => {
          const u = Math.max(0, (at.k * land - RISE) / FLY)
          const e = 1 - Math.cos((u * PI) / 2)
          const x = from.x + (to.x - from.x) * e, y = from.y + (to.y - from.y) * e - Math.sin(e * PI) * ARC
          img.setPosition(Math.round(x + side * 2), Math.round(y - 13)).setScale(Math.min(2, 0.4 + at.k * 5)).setAngle(side * (e < 0.6 ? 8 - 40 * e : -16 - (e - 0.6) * 120))
          if (at.k - shed0 > 0.16) (shed0 = at.k), k.show('cleric-ash', x + side * 16, y - 14, { look: 'penance', ms: 620, dy: 20, dx: rnd(-8, 8), angle: rnd(0, 360), turn: rnd(-150, 150), fade: 240 })
        },
        onComplete: () => img.destroy(),
      })
    }
    s.after(land, () => {
      const p = { x: to.x, y: to.y - 3 }
      // spread over the ground as it lands
      wings(s, { x: p.x, y: p.y - 9 }, { look: 'penance', scale: 1.6, grow: 1.35, ms: 420, lift: -20, beat: -16, fade: 260 })
      for (const side of [-1, 1]) k.show('cleric-fallen', p.x + side * 3, p.y - 9, { look: 'penance', scale: 1.7, grow: 1.25, flipX: side > 0, originX: side > 0 ? 0 : 1, angle: side * 22, turn: side * 12, ms: 480, fade: 260 })
      hallow(s, p, 28, { look: 'penance', steps: 3, gap: 60, ms: 800 })
      k.decal(p.x, p.y, { kind: 'crack', look: 'earth', r: 25, ms: 1700 })
      k.puff(p.x, p.y, { look: 'earth', n: 6, r: 6, spread: 20 })
      shed(s, p, 24, 18, 'penance')
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * TAU, d = rnd(18, 38)
        k.show('cleric-ash', p.x, p.y - 8, { look: 'penance', dx: Math.cos(a) * d, dy: Math.sin(a) * d * 0.7 + 5, angle: (a * 180) / PI, turn: rnd(-120, 120), ms: rnd(520, 1000), fade: 320, ease: 'Cubic.easeOut' })
      }
      k.shake(3, 300)
      k.stop(40)
      k.sfx('impact', 0.5, 0.8)
      k.sfx('crash', 0.3, 0.8)
    })
    s.landRest(land, 0, { size: 2, look: 'penance', sound: false })
    onHits((_, p) => {
      k.spray(p.x, p.y, { look: 'blood', n: 12, speed: [50, 150], gravity: 260, life: [280, 560], size: [1, 3], floor: 8 })
      k.decal(p.x, p.y + 7, { look: 'blood', kind: 'pool', r: 7, ms: 1300 })
    })(s)
  },
  /** The Road of Sorrows: the road laid out before the caster a station at a time — the crown, the lash, the nails, the lance — and a black cross stood at its end; all on it go down on their knees. */
  'road-of-sorrows': (s) => {
    const k = s.kit
    const [dx, dy] = s.dv
    const n = Math.max(1, s.c.range ?? 5)
    const T0 = 110, STEP = 85
    const row = (i: number): P => s.cell({ x: s.c.x + dx * i, y: s.c.y + dy * i })
    k.dim(0.46, T0 + n * STEP + 500, 0x0c0410)
    gather({ look: 'penance', sound: false })(s)
    k.swing(s.c.who, s.c.dir)
    k.lunge(s.c.who, dx * 4, dy * 4)
    k.sfx('toll', 0.46, 0.7)
    for (let i = 1; i <= n; i++) {
      const p = row(i)
      const t = T0 + (i - 1) * STEP
      hallow(s, { x: p.x, y: p.y + 3 }, 13, { look: 'penance', ms: 1500 - i * 90, delay: t })
      // the thorns along both its sides
      for (const side of [-1, 1]) {
        const q = { x: p.x + dy * side * 17, y: p.y + dx * side * 17 + 6 }
        k.spike(q.x, q.y, { look: 'penance', h: 20 + (i % 2) * 7, w: 10, delay: t, hold: 640 - i * 40, flipX: side > 0 })
        k.show('thorn', q.x, q.y - 4, { look: 'blood', scale: 1.5, ms: 700, fade: 240, delay: t + 90 })
        k.puff(q.x, q.y, { look: 'earth', n: 1, r: 4, delay: t })
      }
      s.after(t, () => (k.shake(0.9), k.sfx('bell', 0.24, 0.9 - i * 0.07)))
      const mid = { x: p.x, y: p.y - 2 }
      if (i === n) continue
      if (i % 4 === 1) k.show('crown', mid.x, mid.y - 24, { look: 'thorn', scale: 2, dy: 18, ms: 560, fade: 200, delay: Math.max(0, t - 60), ease: 'Quad.easeIn' })
      else if (i % 4 === 2) for (const o of [-1, 0, 1]) k.beam({ x: mid.x - 19, y: mid.y - 13 + o * 6 }, { x: mid.x + 19, y: mid.y + 9 + o * 6 }, { look: 'blood', w: 2, ms: 230, delay: t + (o + 1) * 35 })
      else if (i % 4 === 3) for (const o of [-1, 0, 1]) k.shot({ x: mid.x + o * 11, y: mid.y - 66 }, { x: mid.x + o * 11, y: mid.y + 5 }, { art: 'cleric-nail', look: 'steel', scale: 2, ms: 110, delay: Math.max(0, t - 80) + (o + 1) * 40, ease: 'Quad.easeIn' })
      else k.shot({ x: mid.x - 34, y: mid.y - 44 }, mid, { art: 'spear', look: 'blood', scale: 1.5, ms: 120, delay: Math.max(0, t - 80), ease: 'Quad.easeIn', trail: 3 })
    }
    // the hill at the end of it
    const e = row(n), te = T0 + (n - 1) * STEP
    k.pillar(e.x, e.y + 4, { look: 'blood', w: 9, h: 100, from: 'ground', ms: 460, delay: te })
    k.show('cleric-calvary', e.x, e.y + 20, { look: 'penance', scale: 3, originY: 1, dy: -14, ms: 1150, fade: 380, delay: te, ease: 'Back.easeOut', depth: standing(e.y + 6) - 0.2 })
    s.after(te, () => {
      k.glow(e.x, e.y - 14, { look: 'blood', r: 30, ms: 900, alpha: 0.5, depth: standing(e.y) - 1 })
      k.decal(e.x, e.y + 4, { kind: 'crack', look: 'earth', r: 20, ms: 1600 })
      k.puff(e.x, e.y + 4, { look: 'earth', n: 4, r: 6, spread: 12 })
      k.shake(2.6, 280)
      k.sfx('thunder', 0.36, 0.7)
      k.sfx('toll', 0.4, 0.5)
    })
    for (const h of s.hits()) {
      const hit = s.c.hits![h]
      const i = Math.max(1, Math.min(n, Math.abs((hit.x - s.c.x) * dx + (hit.y - s.c.y) * dy)))
      const t = T0 + (i - 1) * STEP + 30
      s.land(h, t, { size: 2, look: 'penance', sound: 'stab' })
      s.after(t, () => {
        const p = s.hitP(h)
        k.show('cleric-down', p.x, p.y - 24, { look: 'penance', scale: 2.4, dy: 12, ms: 520, fade: 180, ease: 'Quad.easeIn' })
        k.spray(p.x, p.y, { look: 'blood', n: 9, speed: [30, 110], gravity: 260, life: [260, 480], floor: 8 })
        k.puff(p.x, p.y + 7, { look: 'earth', n: 2, spread: 6, r: 4 })
      })
    }
  },

  /** The Witch Hunt: a brand taken red out of the fire and thrown; it is pressed on one, and goes on from that one to the next, its mark left burning on each. */
  'witch-hunt': (s) => {
    const k = s.kit
    const [dx, dy] = s.dv
    const me = s.me
    const hand = { x: me.x + dx * 8, y: me.y + dy * 8 - 3 }
    const T0 = 130
    gather({ look: 'doom', sound: false })(s)
    k.sfx('flame', 0.34, 1.1)
    k.show('cleric-brand', hand.x, hand.y - 4, { look: 'fire', scale: 0.6, grow: 2.4, turn: 90, ms: T0 + 20, fade: 20 })
    k.spray(hand.x, hand.y, { look: 'fire', n: 8, angle: [-PI, 0], speed: [20, 60], gravity: -30, life: [220, 440] })
    s.after(T0, () => (k.swing(s.c.who, s.c.dir), k.sfx('whoosh', 0.34, 0.9)))
    let t = T0, from: P = hand
    s.hits().forEach((h, i) => {
      const p0 = s.hitP(h)
      const d = dist(from, p0)
      const fly = i ? 150 + d * 0.9 : Math.max(60, d * 1.5)
      const a = from, at = t
      k.shot(a, p0, { art: 'cleric-brand', look: 'fire', scale: 1.6, spin: 22, ms: fly, delay: at, arc: i ? 16 : 0, trail: 2, glow: 11, ease: i ? 'Sine.easeInOut' : 'Quad.easeIn' })
      if (i) k.beam(a, p0, { look: 'doom', w: 1, ms: 700, delay: at + fly })
      t += fly
      const lands = t
      s.land(h, lands, { bare: true })
      s.after(lands, () => {
        const p = s.hitP(h)
        // pressed in, large then small; then left there
        k.show('cleric-brand', p.x, p.y - 1, { look: 'fire', scale: 3.4, grow: 0.5, ms: 130, fade: 10, ease: 'Quad.easeIn' })
        hung(s, s.c.hits![h].id, p.x, p.y, 'cleric-brand', { look: 'fire', scale: 1.5, ms: 1300 })
        k.flame(p.x, p.y + 7, { look: 'fire', h: 13, n: 3, spread: 6, ms: 520 })
        k.puff(p.x, p.y - 4, { look: 'doom', n: 3, spread: 5, r: 4, tones: [3, 4, 5], rise: 16, ms: 620 })
        k.spray(p.x, p.y, { look: 'fire', n: 12, angle: [-PI * 0.95, -PI * 0.05], speed: [40, 130], gravity: 180, life: [280, 560], floor: 8 })
        hallow(s, { x: p.x, y: p.y + 7 }, 13, { look: 'doom', ms: 1000 })
        k.shake(1.3)
        k.stop(20)
        k.sfx('hit3', 0.34, 1 + i * 0.1)
        k.sfx('fire', 0.28, 1.2 + i * 0.1)
      })
      // (it lies on the one a moment before it goes on)
      t += 110
      from = p0
    })
    if (!s.hits().length) {
      const end = aimed(s)()
      k.shot(hand, { x: end.x + dx * T * 2, y: end.y + dy * T * 2 }, { art: 'cleric-brand', look: 'fire', scale: 1.6, spin: 22, ms: 240, delay: T0, trail: 3 })
    }
  },
  /** Excommunicate: a great bell swung over the caster, and every brand called in at the stroke: the mark opens, and judgement stands on each who wears it. */
  excommunicate: (s) => {
    const k = s.kit
    const f = s.feet
    const hd = head(s, s.c.who, s.c.x, s.c.y)
    const bell = { x: hd.x, y: hd.y - 40 }
    const T0 = 330
    k.dim(0.56, T0 + 800, 0x0c0604)
    gather({ look: 'doom', sound: false })(s)
    k.hop(s.c.who, 3, 420)
    // the bell: let down, swung once each way
    k.show('cleric-bell', bell.x, bell.y - 10, { look: 'doom', scale: 4, originY: 0, dy: 10, angle: 0, turn: -28, ms: 180, fade: 10, ease: 'Sine.easeInOut' })
    k.show('cleric-bell', bell.x, bell.y, { look: 'doom', scale: 4, originY: 0, angle: -28, turn: 56, ms: 260, fade: 10, delay: 170, ease: 'Sine.easeInOut' })
    k.show('cleric-bell', bell.x, bell.y, { look: 'doom', scale: 4, originY: 0, angle: 28, turn: -44, ms: 520, fade: 260, delay: 420, ease: 'Sine.easeInOut' })
    s.after(T0 - 30, () => {
      k.sfx('toll', 0.56, 0.6)
      k.sfx('bell', 0.4, 0.5)
      hallow(s, f, 60, { look: 'doom', steps: 4, gap: 60, ms: 600, from: 14 })
    })
    s.hits().forEach((h, i) => {
      const p0 = s.hitP(h)
      const t = T0 + Math.min(i, 8) * 70
      // the brand on it answers: opened wide, drawn shut
      k.show('cleric-brand', p0.x, p0.y - 2, { look: 'fire', scale: 4.5, grow: 0.3, turn: 90, ms: 230, fade: 20, delay: Math.max(0, t - 230), ease: 'Quad.easeIn' })
      k.shaft(p0.x, p0.y + 9, { look: 'doom', w: 17, h: 116, ms: 330, delay: Math.max(0, t - 60), depth: AIR - 2, motes: 8 })
      s.land(h, t, { bare: true })
      s.after(t, () => {
        const p = s.hitP(h)
        const g = { x: p.x, y: p.y + 8 }
        flare(s, p, { big: true, look: 'doom', scale: 1.7, ms: 300 })
        k.tint(s.c.hits![h].id, 0x1e0806, 130)
        hallow(s, g, 26, { look: 'doom', steps: 3, gap: 55, ms: 900 })
        k.decal(g.x, g.y, { kind: 'scorch', look: 'doom', r: 15, ms: 1600 })
        // the mark broken, its pieces thrown
        for (let j = 0; j < 7; j++) {
          const a = (j / 7) * TAU + 0.3
          k.show('shard', p.x, p.y - 2, { look: 'fire', angle: (a * 180) / PI, turn: 160, dx: Math.cos(a) * 25, dy: Math.sin(a) * 18, ms: 380, fade: 160, ease: 'Cubic.easeOut' })
        }
        k.flame(g.x, g.y, { look: 'fire', h: 22, n: 4, spread: 8, ms: 620 })
        k.puff(p.x, p.y - 8, { look: 'doom', n: 3, spread: 7, r: 6, tones: [3, 4, 5], rise: 20, ms: 700 })
        k.shake(3, 220)
        if (!i) (k.stop(60), k.flash(0xfff0c0, 0.14, 220))
        k.sfx('thunder', 0.42, 0.8 + i * 0.05)
        k.sfx('blast', 0.26, 0.9)
      })
    })
  },
  /** The Last Trumpet: the sky goes dark; one note out of a great trumpet, seen going out over the ground; every foe it passes is marked. */
  'last-trumpet': (s) => {
    const k = s.kit
    const f = s.feet
    const hd = head(s, s.c.who, s.c.x, s.c.y)
    const R = reach(s, 4)
    const T0 = 380
    const way = s.c.dir === 'left' ? -1 : 1
    const horn = { x: hd.x + way * 14, y: hd.y - 24 }
    k.dim(0.58, T0 + 380, 0x0c0604)
    k.sfx('rumble', 0.36, 0.6)
    hallow(s, f, 16, { look: 'doom', ms: 1300 })
    // it comes down out of the dark in a light of its own, and is raised
    k.shaft(horn.x, horn.y + 4, { look: 'doom', w: 11, h: 84, ms: 300, pool: false, depth: AIR - 3 })
    k.show('cleric-trumpet', horn.x, horn.y - 22, { look: 'doom', scale: 2, flipX: way < 0, dy: 22, ms: 230, fade: 10, angle: way * 12, turn: way * -26, ease: 'Cubic.easeOut' })
    k.show('cleric-trumpet', horn.x, horn.y, { look: 'doom', scale: 2, flipX: way < 0, angle: way * -14, ms: 1050, fade: 320, delay: 220, dy: -2 })
    const mouth = { x: horn.x + way * 26, y: horn.y - 6 }
    for (let i = 0; i < 7; i++) k.shot({ x: mouth.x + way * rnd(16, 34), y: mouth.y + rnd(-20, 20) }, mouth, { art: 'needle', look: 'doom', ms: 130, delay: T0 - 170 + i * 8, ease: 'Quad.easeIn' })
    s.after(T0, () => {
      k.sfx('howl', 0.44, 0.45)
      k.sfx('toll', 0.5, 0.55)
      k.sfx('boom2', 0.3, 0.7)
      k.hop(s.c.who, 3, 300)
      k.flash(0xfff0c0, 0.16, 260)
      k.shake(3.4, 520)
      flare(s, mouth, { big: true, look: 'doom', scale: 1.6, ms: 320 })
      for (let i = 0; i < 3; i++) {
        // the note, a ring after a ring: at the mouth of it, and out over the ground
        k.sonic(mouth.x + way * (4 + i * 6), mouth.y - i * 2, { dir: way > 0 ? -14 : 194, r: 9 + i * 5, look: 'doom', delay: i * 110, ms: 320 })
        k.ring(f.x, f.y - 2, { look: 'doom', r: R - i * 7, ms: R / 0.24, delay: i * 120 })
      }
      hallow(s, f, R, { look: 'doom', steps: 4, gap: 75, ms: 900 })
      shed(s, { x: f.x, y: f.y - 2 }, R * 0.7, 30, 'doom')
    })
    for (const h of s.hits()) {
      const t = T0 + 30 + dist(s.hitP(h), f) / 0.27
      s.land(h, t, { size: 2, look: 'doom', sound: 'hit3' })
      s.after(t, () => {
        const p = s.hitP(h)
        k.shaft(p.x, p.y + 8, { look: 'doom', w: 11, h: 84, ms: 180, depth: AIR - 2, motes: 4 })
        k.show('cleric-brand', p.x, p.y - 1, { look: 'fire', scale: 3.6, grow: 0.45, ms: 140, fade: 10, ease: 'Quad.easeIn' })
        hung(s, s.c.hits![h].id, p.x, p.y, 'cleric-brand', { look: 'fire', scale: 1.5, ms: 1200 })
        k.puff(p.x, p.y + 6, { look: 'earth', n: 2, spread: 7, r: 4 })
      })
    }
    // ash out of the dark sky
    for (let i = 0; i < 18; i++) {
      const x = f.x + rnd(-R, R), y = f.y + rnd(-R, R * 0.5)
      k.show('petal', x, y - 26, { look: 'doom', ms: rnd(700, 1200), dy: 26, dx: rnd(-10, 10), turn: rnd(-160, 160), fade: 300, delay: T0 + rnd(0, 420), ease: 'Linear' })
    }
  },

  // ------------------------------------------------------------------ the ordinary blow (docs/skill-shows.md §7)

  /**
   * It comes from above: a short streak of light down onto the struck, a glint where it lands, a hair of light let down.
   * A path's own on top: the Paladin's ring of light at the struck's feet; the Avenger's black flame and a drop of
   * blood; the Inquisitor's brand, pressed small and smoking.
   */
  'attack:cleric': (s) => {
    const k = s.kit
    const [dx, dy] = s.dv
    const n = blowOf(s.c.who)
    const side = n % 2 ? 1 : -1
    const way = s.look === 'blood' || s.look === 'penance' ? 'black' : s.look === 'fire' || s.look === 'doom' ? (s.c.element ? 'plain' : 'brand') : s.look === 'holy' || s.look === LIT ? 'gold' : 'plain'
    const lit = way === 'black' ? 'penance' : way === 'brand' ? 'doom' : way === 'gold' ? LIT : s.look
    const high = s.look === 'penance' || s.look === 'doom'
    k.swing(s.c.who, s.c.dir)
    /** The streak, down and a little across onto a point. */
    const fall = (p: P, ms: number) => {
      const a = { x: p.x + side * 11 - dx * 6, y: p.y - 25 }
      const deg = (Math.atan2(p.y - a.y, p.x - a.x) * 180) / PI
      k.show('cleric-fall', a.x, a.y, { look: lit, angle: deg - 90, dx: p.x - a.x, dy: p.y - 3 - a.y, ms, fade: 10, scale: 1.2, ease: 'Quad.easeIn' })
      k.stroke(a, { x: p.x, y: p.y - 2 }, { look: lit, w: 3, ms: 150, delay: ms * 0.4 })
      if (way === 'black') for (let i = 0; i < 3; i++) k.flame(a.x + ((p.x - a.x) * (i + 0.5)) / 3, a.y + ((p.y - a.y) * (i + 0.5)) / 3 + 4, { look: 'penance', h: 9, ms: 190, delay: ms * (i / 3), depth: AIR - 1 })
    }
    const leave = (p: P, id?: string) => {
      const g = { x: p.x, y: p.y + 7 }
      k.show('cleric-flare', p.x, p.y - 2, { look: lit, scale: 0.7, grow: 1.6, ms: 170, fade: 90 })
      if (way === 'gold' || way === 'plain') {
        if (way === 'gold') k.shaft(g.x, g.y, { look: LIT, w: 7, h: 48, ms: 60, depth: AIR - 2, motes: 1, pool: false })
        k.ring(g.x, g.y, { look: lit, r: 11, ms: 240 })
        k.spray(p.x, p.y, { look: lit, n: 4, angle: [-PI * 0.85, -PI * 0.15], speed: [20, 60], gravity: -30, life: [180, 340] })
      } else if (way === 'black') {
        k.flame(g.x, g.y, { look: 'penance', h: high ? 15 : 11, n: high ? 2 : 1, spread: 3, ms: 300 })
        k.show('drop', p.x + side * 4, p.y, { look: 'blood', scale: 1.4, dy: 9, dx: side * 3, ms: 280, fade: 80, ease: 'Quad.easeIn' })
        k.spray(p.x, p.y, { look: 'blood', n: high ? 6 : 4, speed: [30, 90], gravity: 280, life: [180, 340], floor: 8 })
        if (high) k.show('thorn', p.x, p.y - 3, { look: 'blood', scale: 1.4, turn: 50, ms: 240, fade: 110 })
      } else {
        k.show('cleric-brand', p.x, p.y - 1, { look: 'fire', scale: high ? 1.9 : 1.5, grow: 0.55, ms: 330, fade: 130 })
        k.puff(p.x, p.y - 5, { look: 'doom', r: 3, n: 1, rise: 11, tones: [3, 4, 5], ms: 330 })
        k.spray(p.x, p.y - 1, { look: 'fire', n: high ? 5 : 3, angle: [-PI * 0.8, -PI * 0.2], speed: [30, 80], gravity: 120, life: [200, 380] })
        k.tint(id, 0xffb060, 35)
      }
    }
    const hits = s.hits()
    // one loosed down a line: a needle of the same light
    if (s.c.lines?.length) {
      const from = { x: s.me.x + dx * 7, y: s.me.y + dy * 7 - 2 }
      const to = aimed(s)()
      const ms = Math.max(50, dist(from, to) * 1.5)
      k.recoil(s.c.who, -dx, -dy)
      k.shot(from, to, { art: 'needle', look: lit, ms, trail: 4, streak: 12 })
      k.sfx('magic2', 0.14, 1.5)
      for (const h of hits) {
        const t = Math.max(50, dist(from, s.hitP(h)) * 1.5)
        s.land(h, t, { bare: true })
        s.after(t, () => (leave(s.hitP(h), s.c.hits![h].id), k.sfx('hit2', 0.2, rnd(1, 1.2))))
      }
      return
    }
    const LAND = 75
    k.lunge(s.c.who, dx * 3, dy * 3)
    k.sfx('whoosh', 0.12, rnd(0.9, 1.1))
    if (!hits.length) {
      const e = s.mid(s.c.cells?.[0] ?? { x: s.c.x + dx, y: s.c.y + dy })
      fall({ x: e.x, y: e.y + 6 }, LAND)
      return s.after(LAND, () => {
        k.show('glint', e.x, e.y + 5, { look: lit, scale: 0.6, turn: 45, ms: 150, fade: 80 })
        k.puff(e.x, e.y + 8, { look: 'earth', n: 1, r: 3, ms: 260 })
      })
    }
    for (const h of hits) {
      fall(s.hitP(h), LAND)
      s.land(h, LAND, { bare: true })
      s.after(LAND, () => leave(s.hitP(h), s.c.hits![h].id))
    }
    s.after(LAND, () => {
      k.shake(0.5)
      k.sfx(way === 'brand' ? 'hit3' : way === 'black' ? 'stab' : 'hit2', 0.22, rnd(0.92, 1.1))
    })
  },
  /** One of the faithful: a rap of its staff, a small spark of light off it. */
  'attack:disciple': (s) => {
    const k = s.kit
    const [dx, dy] = s.dv
    k.swing(s.c.who, s.c.dir)
    k.lunge(s.c.who, dx * 3, dy * 3)
    const rap = (p: P) => {
      k.show('glint', p.x - dx * 3, p.y - 3, { look: LIT, scale: 0.7, grow: 1.4, turn: 45, ms: 170, fade: 90 })
      k.spray(p.x, p.y - 2, { look: LIT, n: 4, angle: [-PI * 0.9, -PI * 0.1], speed: [20, 60], gravity: 60, life: [180, 340] })
    }
    const hits = s.hits()
    for (const h of hits) {
      s.land(h, 60, { bare: true })
      s.after(60, () => rap(s.hitP(h)))
    }
    if (!hits.length) return s.after(60, () => rap(s.mid(s.c.cells?.[0] ?? { x: s.c.x + dx, y: s.c.y + dy })))
    s.after(60, () => k.sfx('thud', 0.16, rnd(1.3, 1.5)))
  },
  /** The seraph: a lance of light out of its hand and through the struck; a feather let fall. */
  'attack:seraph': (s) => {
    const k = s.kit
    const [dx, dy] = s.dv
    const me = s.me
    k.swing(s.c.who, s.c.dir)
    k.lunge(s.c.who, dx * 4, dy * 4)
    const hits = s.hits()
    const from = { x: me.x + dx * 4, y: me.y + dy * 4 - 4 }
    const p0 = hits.length ? s.hitP(hits[0]) : aimed(s)()
    const d = Math.max(1, dist(from, p0))
    const u = { x: (p0.x - from.x) / d, y: (p0.y - from.y) / d }
    const end = { x: p0.x + u.x * 11, y: p0.y + u.y * 11 }
    k.beam(from, end, { look: LIT, w: 3, ms: 170, delay: 25 })
    k.shot(from, end, { art: 'spear', look: LIT, scale: 1.2, ms: 85, ease: 'Quad.easeOut' })
    k.show('plume', me.x + rnd(-8, 8), me.y - 12, { look: LIT, ms: 400, dy: 13, dx: rnd(-6, 6), angle: rnd(-40, 40), turn: rnd(-70, 70), fade: 160 })
    for (const h of hits) {
      s.land(h, 75, { bare: true })
      s.after(75, () => {
        const p = s.hitP(h)
        flare(s, { x: p.x, y: p.y - 1 }, { scale: 0.9, ms: 190 })
        k.spray(p.x, p.y, { look: LIT, n: 5, speed: [30, 90], life: [180, 340], drag: 3 })
      })
    }
    s.after(75, () => (hits.length && k.shake(0.5), k.sfx('stab', hits.length ? 0.2 : 0.1, rnd(1.2, 1.4))))
  },
}
