// The cleric's shows (docs/skill-shows.md §5): the cross's own — thin rays let down, halos, a hammer of light, heaven's
// gold lightning — and each path's: the Paladin's shields, wings and psalms, the angel come down through the gate of
// heaven (holy); the Avenger's lash, black flame and the Five (blood, penance); the Inquisitor's brand, pyre and irons,
// the sword of a sentence, the seven seals of the last judgement (fire, steel, doom).

import { AIR, all, aura, blast, cut, defineArt, gather, loose, standing, wave, type Show, type Stage } from '@openworld/runtime/src/render/fx/shows.ts'
import type { P } from '@openworld/runtime/src/render/fx/kit.ts'
import { T, at, drawn, drift, lastLand, onHits, rnd } from './parts.ts'

const PI = Math.PI
const TAU = PI * 2

// the cleric's own small pictures
/** A heretic's brand: a ring struck through with a saltire. */
defineArt('cleric-brand', ['..33333..', '.3.....3.', '32.3.3.23', '3..232..3', '3.32223.3', '3..232..3', '32.3.3.23', '.3.....3.', '..33333..'])
/** Pressed down: a chevron pointing at the ground. */
defineArt('cleric-down', ['2.....2', '22...22', '.22.22.', '..222..', '...2...'])
/** A nail (nail and wood), its point to the right. */
defineArt('cleric-nail', ['33.......', '3344443..', '332222221', '3344443..', '33.......'])
/** A hand bell. */
defineArt('cleric-bell', ['...44....', '..4334...', '..4224...', '.432234..', '.432234..', '43222234.', '432222234', '444444444', '...414...'])
/** A heart. */
defineArt('cleric-heart', ['.22.22.', '2112222', '2122222', '.22222.', '..222..', '...2...'])
/** A tall cross, flared at its ends. */
defineArt('cleric-rood', ['..222..', '..212..', '...1...', '2..1..2', '2211122', '2..1..2', '...1...', '...1...', '...1...', '...1...', '..212..', '..222..'])
/** A plus of light, edged (a mending). */
defineArt('cleric-plus', ['..444..', '..424..', '4442444', '4221224', '4442444', '..424..', '..444..'])
/** A note of a psalm, edged. */
defineArt('cleric-note', ['...4444', '...4224', '...4..4', '...4..4', '.444.44', '4224.24', '4224.44', '.44....'])
/** A wing of light, its root at its right edge, its pinions hanging. */
defineArt('cleric-wing', [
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
])
/** The angel as it comes down: a robed shape under its halo, edged in gold, a cross on its breast (its left half and middle, mirrored). */
defineArt(
  'cleric-seraph',
  [
    '........333', '.......3...', '........333', '........444', '.......4333', '.......4311', '.......4311', '.......4431', '.....444233', '....4222233',
    '...42222234', '..422422244', '..424.42234', '..44..42234', '......42233', '......42223', '.....422223', '.....422222', '.....422222', '....4222322',
    '....4222322', '....4223222', '.....423222', '.....442322', '......44222', '.......4422', '........442', '.........44',
  ].map((r) => r + [...r.slice(0, -1)].reverse().join('')),
)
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
/** A shaft of light widening as it comes down, in streaks, thinning toward its foot (laid on added, faint). */
const shaftOf = (h: number, top: number, bottom: number, stripes: number): string[] => {
  const w = bottom * 2 + 1
  const g = grid(w, h)
  for (let y = 0; y < h; y++) {
    const hw = top + ((bottom - top) * y) / (h - 1)
    const f = y / h
    for (let x = 0; x < w; x++) {
      const t = (x - bottom) / hw
      if (Math.abs(t) > 1 || Math.floor(((t + 1) / 2) * stripes) % 2) continue
      if (f > 0.8 ? (x + y * 2) % 4 !== 0 : f > 0.5 ? (x + y) % 2 !== 0 : false) continue
      g[y][x] = Math.abs(t) < 0.35 ? '1' : Math.abs(t) < 0.7 ? '2' : '3'
    }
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
/** The gate's frames, shut to open. */
const GATE = [0, 0.25, 0.55, 0.85, 1].map((open, i) => (defineArt(`cleric-gate${i}`, gateFrame(open)), `cleric-gate${i}`))
defineArt('cleric-beyond', gateBeyond())
defineArt('cleric-door', doorOf(6, 19))
defineArt('cleric-cone', shaftOf(46, 12, 35, 11))
defineArt('cleric-shaft', shaftOf(120, 6, 22, 9))
defineArt('cleric-cloud', cloudOf(27, 11, [[6, 7, 5], [12, 5, 6.5], [19, 6, 5.5], [23, 8, 3.5], [3, 9, 3]]))
defineArt('cleric-cloud2', cloudOf(19, 8, [[5, 5, 4], [10, 4, 4.5], [14, 5.5, 3.5]]))

const dist = (a: P, b: P) => Math.hypot(a.x - b.x, a.y - b.y)

/** The top of one's head, as drawn now. */
const head = (s: Stage, id: string | undefined, x = 0, y = 0): P => {
  const f = s.kit.feet(id, x, y)
  const b = s.kit.host.viewOf(id)?.body
  return { x: f.x, y: f.y - Math.min(34, Math.max(13, (b?.displayHeight ?? 18) - 3)) }
}

/** Rays thrown out from a point, all round. */
const rays = (s: Stage, p: P, o: { n?: number; r0?: number; r1?: number; look?: string; w?: number; ms?: number; delay?: number; turn?: number; flat?: boolean } = {}): void => {
  const n = o.n ?? 8
  for (let i = 0; i < n; i++) {
    const a = (o.turn ?? 0) + (i / n) * TAU
    const c = Math.cos(a), v = Math.sin(a) * (o.flat ? 0.6 : 1)
    s.kit.beam({ x: p.x + c * (o.r0 ?? 4), y: p.y + v * (o.r0 ?? 4) }, { x: p.x + c * (o.r1 ?? 16), y: p.y + v * (o.r1 ?? 16) }, { look: o.look ?? 'holy', w: o.w ?? 1, ms: o.ms ?? 220, delay: o.delay })
  }
}

/** A cross of light stood on a point: its upright, then its arms. */
const crossOf = (s: Stage, p: P, o: { look?: string; h?: number; ms?: number; delay?: number; thick?: number } = {}): void => {
  const h = o.h ?? 22, w = Math.round(h * 0.62)
  const top = p.y - h * 0.62
  s.kit.beam({ x: p.x, y: top }, { x: p.x, y: top + h }, { look: o.look ?? 'holy', w: o.thick ?? 2, ms: o.ms ?? 280, delay: o.delay })
  s.kit.beam({ x: p.x - w / 2, y: top + h * 0.3 }, { x: p.x + w / 2, y: top + h * 0.3 }, { look: o.look ?? 'holy', w: o.thick ?? 2, ms: o.ms ?? 280, delay: (o.delay ?? 0) + 40 })
}

/** A thin ray let down from the sky on a point. */
const ray = (s: Stage, p: P, o: { look?: string; w?: number; h?: number; ms?: number; delay?: number } = {}): void =>
  s.kit.pillar(p.x, p.y, { look: o.look ?? 'holy', w: o.w ?? 3, h: o.h ?? 110, ms: o.ms ?? 260, delay: o.delay })

/** A halo let down over one's head, staying a moment. */
const halo = (s: Stage, id: string | undefined, x: number, y: number, o: { look?: string; ms?: number; delay?: number; scale?: number } = {}): void => {
  s.after(o.delay ?? 0, () => {
    const h = head(s, id, x, y)
    s.kit.show('cleric-halo', h.x, h.y - 15, { look: o.look ?? 'holy', dy: 13, ms: o.ms ?? 760, fade: 280, ease: 'Cubic.easeOut', scale: o.scale })
  })
}

/**
 * Wings of light opened at one's back a moment (light: over everything): `lift` how high their tips are carried
 * (degrees), `beat` how far they come down as they stay.
 */
const wings = (s: Stage, p: P, o: { look?: string; scale?: number; grow?: number; ms?: number; delay?: number; lift?: number; beat?: number; dy?: number; ease?: string; fade?: number } = {}): void => {
  for (const side of [-1, 1])
    s.kit.show('cleric-wing', p.x + side * 3, p.y, { look: o.look ?? 'holy', scale: o.scale ?? 0.5, grow: o.grow ?? 2, flipX: side > 0, originX: side > 0 ? 0 : 1, originY: 0.5, angle: -side * (o.lift ?? 16), turn: side * (o.beat ?? 14), ms: o.ms ?? 760, fade: o.fade ?? 300, delay: o.delay, dy: o.dy ?? -3, ease: o.ease ?? 'Back.easeOut' })
}

/** Stars turning over a dazed head. */
const stars = (s: Stage, p: P, look = 'holy'): void => {
  for (let i = 0; i < 3; i++) s.kit.show('star', p.x + Math.cos((i / 3) * TAU) * 7, p.y - 13 + Math.sin((i / 3) * TAU) * 3, { look, ms: 700, dx: rnd(-3, 3), dy: -3, turn: 180, fade: 250, delay: 60 })
}

/** Motes of light lifted off one who is mended. */
const lifted = (s: Stage, p: P, n = 8, look = 'holy'): void => s.kit.spray(p.x, p.y, { look, n, angle: [-PI * 0.8, -PI * 0.2], speed: [14, 44], gravity: -40, life: [380, 760], spread: 7 })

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
 * swing open on a stair going up into light, a shaft of that light falls before it; it shuts and goes up again. Its
 * foot is at `g`; it stands open `life`. It tells when it stands open and when it begins to shut, from now.
 */
const gateDown = (s: Stage, g: P, t: number, life: number): { open: number; shut: number } => {
  const k = s.kit
  const d = AIR - 10
  const DOWN = 300, HOLD = 120, STEP = 55
  const open = t + DOWN + HOLD + STEP * 3, shut = open + life
  /** One frame of it, standing so long from a moment on. */
  const frame = (i: number, at: number, ms: number, more: { dy?: number; fade?: number; ease?: string; y?: number } = {}) =>
    k.show(GATE[i], g.x, g.y + (more.y ?? 0), { look: 'holy', originY: 1, depth: d, delay: at, ms: ms + 30, fade: more.fade ?? 20, dy: more.dy, ease: more.ease })
  // the light that goes before it, and it let down out of that light
  k.pillar(g.x, g.y, { look: 'holy', w: 4, h: 150, ms: 340, delay: Math.max(0, t - 80) })
  k.glow(g.x, g.y - 34, { look: 'holy', r: 40, ms: 420, alpha: 0.85, depth: d + 0.1, delay: t })
  frame(0, t, DOWN, { y: -18, dy: 18, ease: 'Cubic.easeOut' })
  frame(0, t + DOWN, HOLD)
  for (let i = 1; i <= 3; i++) frame(i, t + DOWN + HOLD + (i - 1) * STEP, STEP)
  frame(4, open, life)
  for (let i = 3; i >= 1; i--) frame(i, shut + (3 - i) * STEP, STEP)
  frame(0, shut + STEP * 3, 320, { dy: -18, fade: 260, ease: 'Cubic.easeIn' })
  // what is beyond it, behind its leaves
  const seen = t + DOWN + HOLD - 20
  k.show('cleric-beyond', g.x, g.y, { look: 'holy', originY: 1, depth: d - 0.2, delay: seen, ms: shut + STEP * 3 - seen, fade: 40 })
  for (let at = open; at < shut - 200; at += 330) k.glow(g.x, g.y - 34, { look: 'holy', r: 20, ms: 520, alpha: 0.45, grow: 1.5, depth: d - 0.1, delay: at })
  // the cloud it stands on: banks drawn in from either side, drifting while it stands
  const CLOUDS: [string, number, number][] = [['cleric-cloud2', -33, 1], ['cleric-cloud', -20, 4], ['cleric-cloud', 21, 4], ['cleric-cloud2', 34, 1], ['cleric-cloud', -4, 6], ['cleric-cloud2', 9, 7]]
  CLOUDS.forEach(([name, x, y], i) => {
    const from = Math.sign(x || 1) * 12
    k.show(name, g.x + x + from, g.y + y, { look: 'holy', originY: 1, depth: d + 0.2 + i * 0.01, delay: Math.max(0, t - 60) + i * 35, ms: shut + STEP * 3 + 300 - t, fade: 380, dx: -from + rnd(-3, 3), ease: 'Cubic.easeOut' })
  })
  s.after(t, () => (k.sfx('shimmer', 0.4, 0.8), k.shake(1.2, 240)))
  s.after(t + DOWN + HOLD, () => k.sfx('open', 0.34, 0.7))
  // it stands open: its light falls on the ground before it
  k.show('cleric-cone', g.x, g.y - 5, { look: 'holy', originY: 0, add: true, alpha: 0.36, delay: open - 60, ms: life + 100, fade: 320, grow: 1.05 })
  s.after(open - 60, () => {
    k.flash(0xfff4b8, 0.12, 260)
    k.ring(g.x, g.y + 32, { look: 'holy', r: 30, ms: 460 })
    k.sfx('heal3', 0.42, 0.8)
    k.sfx('bell', 0.3, 0.6)
  })
  for (let i = 0; i < 9; i++)
    s.after(open + i * (life / 9), () => k.spray(g.x + rnd(-11, 11), g.y - rnd(6, 30), { look: 'holy', n: 2, angle: [PI * 0.4, PI * 0.6], speed: [10, 30], gravity: 14, life: [600, 1100] }))
  return { open, shut }
}

export const CLERIC: Record<string, Show> = {
  // ------------------------------------------------------------------ the cross

  /** The cross swung as a mace: a short gold arc, and a cross of light struck into what it met. */
  smite: (s) => {
    const k = s.kit
    const [dx, dy] = s.dv
    const tgt = s.mid(s.c.cells?.[0] ?? s.c)
    k.swing(s.c.who, s.c.dir)
    k.lunge(s.c.who, dx * 5, dy * 5)
    k.sfx('whoosh', 0.3, 0.9)
    k.slash(s.me.x + dx * 9, s.me.y + dy * 9, { look: 'holy', r: 13, span: 120, dir: s.deg, depth: dy < 0 ? standing(s.me.y) - 2 : AIR })
    const t = 70
    s.landRest(t, 0, { size: 2, look: 'holy', sound: 'thud' })
    s.after(t, () => {
      const h = s.hits()[0]
      const p = h !== undefined ? s.hitP(h) : tgt
      crossOf(s, p, { h: 30, thick: 3, ms: 320 })
      k.ring(p.x, p.y + 6, { look: 'holy', r: 12, ms: 240 })
      k.spray(p.x, p.y, { look: 'holy', n: 8, speed: [40, 120], gravity: 200, life: [240, 480], floor: 8 })
      if (h !== undefined) stars(s, p)
    })
  },
  /** A prayer said: the words go up, and a halo comes down on each one it mends. */
  prayer: (s) => {
    const k = s.kit
    const f = s.feet, me = s.me
    k.sigil(f.x, f.y, { pattern: 'holy', r: 14, look: 'holy', ms: 900 })
    k.sfx('heal', 0.36)
    for (let i = 0; i < 4; i++) k.show('cleric-cross', me.x + rnd(-7, 7), me.y - 10, { look: 'holy', ms: rnd(560, 800), dy: -rnd(18, 28), fade: 260, delay: i * 80, ease: 'Sine.easeOut' })
    ;(s.c.on ?? []).forEach((m, i) => {
      const t = 160 + i * 90
      halo(s, m.id, m.x, m.y, { delay: t })
      s.after(t, () => {
        const q = k.feet(m.id, m.x, m.y), p = k.chest(m.id, m.x, m.y)
        if (m.id !== s.c.who) k.beam(s.me, p, { look: 'holy', w: 1, ms: 260 })
        k.ring(q.x, q.y, { look: 'holy', r: 10, ms: 280 })
        lifted(s, p)
        k.tint(m.id, 0xfff4b8, 60)
      })
    })
  },
  /** The ground hallowed: a great circle laid down under the caster, each cell of it lit in turn, rays at its corners. */
  consecrate: (s) => {
    const k = s.kit
    const c = s.cell(s.c)
    k.swing(s.c.who, s.c.dir)
    k.sfx('shimmer', 0.36)
    k.sigil(c.x, c.y + 2, { pattern: 'holy', r: 27, look: 'holy', ms: 2600 })
    k.ring(c.x, c.y + 2, { look: 'holy', r: 30, ms: 380 })
    for (const m of s.c.made ?? []) {
      const p = s.cell(m)
      const d = Math.hypot(m.x - s.c.x, m.y - s.c.y)
      const t = 70 + d * 70
      s.after(t, () => (k.ring(p.x, p.y + 2, { look: 'holy', r: 7, ms: 260 }), k.spray(p.x, p.y + 2, { look: 'holy', n: 4, angle: [-PI * 0.7, -PI * 0.3], speed: [14, 40], gravity: -24, life: [400, 800], spread: 5 })))
      // (it stays alight a while)
      for (let j = 1; j <= 3; j++) s.after(t + j * 560, () => k.spray(p.x + rnd(-5, 5), p.y + rnd(-2, 4), { look: 'holy', n: 2, angle: [-PI * 0.6, -PI * 0.4], speed: [10, 30], gravity: -18, life: [500, 900] }))
      if (d > 1.2) ray(s, { x: p.x, y: p.y + 4 }, { w: 2, h: 70, ms: 420, delay: 180 })
    }
  },
  /** A word of rebuke: it rings out of the mouth, and what hears it is pressed to its knees. */
  rebuke: all(
    (s) => {
      const k = s.kit
      const me = s.me
      k.hop(s.c.who, 2, 160)
      k.sfx('bell', 0.36, 1.2)
      for (let i = 0; i < 3; i++) k.ring(me.x, me.y - 12, { look: 'holy', r: 9 + i * 9, air: true, ms: 230 + i * 50, delay: i * 55 })
    },
    wave({ look: 'holy', rings: 1, speed: 0.34, glow: false, motes: 6, shake: 1, sound: false, pow: { size: 1, look: 'holy', sound: 'hit2' } }),
    onHits((s, p) => {
      s.kit.show('cleric-down', p.x, p.y - 20, { look: 'holy', dy: 9, ms: 420, fade: 160, ease: 'Quad.easeIn' })
      ray(s, { x: p.x, y: p.y + 8 }, { w: 2, h: 44, ms: 200 })
      s.kit.ring(p.x, p.y + 7, { look: 'holy', r: 9, ms: 240, inward: true })
    }),
  ),
  /** A bolt of light: gathered at the hand, a lance with a white heart, a star of rays where it strikes. */
  'holy-light': all(
    drawn(90, 6, 'holy'),
    loose({ wind: 90, art: 'spear', look: 'holy', speed: 0.72, trail: 3, glow: 12, streak: 2, muzzle: true, recoil: 1.5, sound: 'magic2', pow: { size: 2, look: 'holy', sound: 'hit2' } }),
    onHits((s, p) => (rays(s, p, { n: 8, r0: 5, r1: 16, turn: PI / 8 }), s.kit.ring(p.x, p.y, { look: 'holy', r: 12, air: true, ms: 220 }))),
  ),
  /** A blessing: light let down on the caster in a fan, a halo set on its head, crosses turning about it. */
  blessing: all(
    (s) => {
      const k = s.kit
      const f = s.feet, me = s.me
      k.pillar(f.x, f.y + 1, { look: 'holy', w: 5, h: 96, ms: 320 })
      halo(s, s.c.who, s.c.x, s.c.y, { delay: 120, ms: 900 })
      for (let i = 0; i < 2; i++) k.ring(f.x, f.y, { look: 'holy', r: 16 + i * 8, ms: 340, delay: 120 + i * 110 })
      void me
      k.spray(f.x, f.y - 2, { look: 'holy', n: 14, angle: [-PI * 0.9, -PI * 0.1], speed: [20, 60], gravity: -40, life: [400, 800], spread: 10, flat: true })
    },
    aura({ look: 'holy', sigil: 'holy', r: 16, orbit: 'cross', orbitN: 3, motes: false, sound: 'shimmer' }),
  ),
  /** Divine Wrath: the sky's own gold lightning let fall round the caster, a bolt for each foe and more for the ground. */
  'divine-wrath': (s) => {
    const k = s.kit
    const f = s.feet
    const r = ((s.c.range ?? 3) + 0.5) * T
    k.dim(0.42, 760, 0x140c02)
    k.sigil(f.x, f.y, { pattern: 'holy', r: Math.round(r), look: 'holy', ms: 1400 })
    k.hop(s.c.who, 4, 320)
    k.sfx('toll', 0.42, 0.9)
    // the cross raised: a thread of light up from it
    k.beam({ x: f.x, y: f.y - 12 }, { x: f.x, y: f.y - 140 }, { look: 'holy', w: 2, ms: 360 })
    const T0 = 240
    const strike = (p: P, big: boolean) => {
      k.bolt({ x: p.x + rnd(-10, 10), y: p.y - 130 }, { x: p.x, y: p.y + 4 }, { look: 'holy', forks: big ? 3 : 1, w: big ? 3 : 2 })
      k.ring(p.x, p.y + 6, { look: 'holy', r: big ? 14 : 8, ms: 260 })
      k.spray(p.x, p.y + 4, { look: 'holy', n: big ? 10 : 4, angle: [-PI, 0], speed: [40, 130], gravity: 220, life: [240, 520], floor: 4 })
    }
    // on the ground about, where no one stands
    const struck = new Set((s.c.hits ?? []).map((h) => `${h.x},${h.y}`))
    const free = (s.c.cells ?? []).filter((c) => !struck.has(`${c.x},${c.y}`))
    for (let i = 0; i < 7 && free.length; i++) {
      const c = free.splice(Math.floor(Math.random() * free.length), 1)[0]
      const p = s.cell(c)
      s.after(T0 + rnd(0, 380), () => (strike(p, false), k.shake(0.8), Math.random() < 0.5 && k.sfx('thunder', 0.18, rnd(1.1, 1.4))))
    }
    // and one for each foe, nearest first
    const order = s.hits().sort((a, b) => dist(s.hitP(a), f) - dist(s.hitP(b), f))
    order.forEach((h, i) => {
      const t = T0 + i * 80
      s.land(h, t, { size: 3, look: 'holy', sound: 'thunder' })
      s.after(t, () => (strike(s.hitP(h), true), stars(s, s.hitP(h))))
    })
    const end = T0 + Math.max(0, order.length - 1) * 80 + 90
    s.after(end, () => {
      for (let i = 0; i < 2; i++) k.ring(f.x, f.y, { look: 'holy', r: Math.round(r * (0.6 + i * 0.4)), ms: 420, delay: i * 80 })
      k.flash(0xfff4b8, 0.14, 240)
      k.shake(3, 300)
    })
  },
  /** A hammer of light let fall out of the sky on the ground two cells ahead. */
  'hammer-of-heaven': (s) => {
    const k = s.kit
    const c = s.cell(s.c.at ?? s.c)
    const T0 = 100, FALL = 180
    k.swing(s.c.who, s.c.dir)
    k.sfx('whoosh', 0.3, 0.7)
    k.sigil(c.x, c.y + 2, { pattern: 'holy', r: 23, look: 'holy', ms: 620 })
    // its head down; where its face meets the ground
    k.show('cleric-maul', c.x, c.y - 122, { look: 'holy', angle: 90, scale: 3, dy: 96, ms: FALL, delay: T0, ease: 'Quad.easeIn', fade: 10 })
    k.beam({ x: c.x, y: c.y - 150 }, { x: c.x, y: c.y - 50 }, { look: 'holy', w: 3, ms: 240, delay: T0 + FALL * 0.6 })
    s.landRest(T0 + FALL, 0, { size: 2, look: 'holy', sound: false })
    s.after(T0 + FALL, () => {
      k.show('cleric-maul', c.x, c.y - 26, { look: 'holy', angle: 90, scale: 3, ms: 300, fade: 200, dy: -3 })
      k.glow(c.x, c.y, { look: 'holy', r: 34, ms: 240, alpha: 0.9, grow: 1.7 })
      k.ring(c.x, c.y + 3, { look: 'holy', r: 27, ms: 320 })
      k.ring(c.x, c.y + 3, { look: 'holy', r: 16, ms: 260, delay: 60 })
      k.decal(c.x, c.y + 3, { look: 'earth', kind: 'crack', r: 20, ms: 1500 })
      k.spray(c.x, c.y, { look: 'holy', n: 20, angle: [-PI, 0], speed: [60, 190], gravity: 300, life: [300, 620], size: [1, 3], floor: 5 })
      k.puff(c.x, c.y + 4, { look: 'earth', n: 5, spread: 16, r: 5 })
      rays(s, { x: c.x, y: c.y + 2 }, { n: 8, r0: 10, r1: 30, flat: true, w: 2, ms: 240 })
      k.shake(2.4, 240)
      k.sfx('crash', 0.46)
      k.sfx('impact', 0.3, 0.8)
    })
  },
  /** A ward of light: a shell drawn in close round the caster, a shield set before its breast, lights keeping watch about it. */
  'ward-of-light': all(
    (s) => {
      const k = s.kit
      const me = s.me
      for (let i = 0; i < 3; i++) k.ring(me.x, me.y, { look: 'holy', r: 24 - i * 6, air: true, ms: 300, delay: i * 80, inward: true })
      k.show('cleric-ward', me.x, me.y - 3, { look: 'holy', scale: 1, grow: 2.2, ms: 460, fade: 300, delay: 220 })
      s.after(220, () => (k.glow(me.x, me.y - 3, { look: 'holy', r: 18, ms: 320, alpha: 0.7 }), k.ring(me.x, me.y, { look: 'holy', r: 14, air: true, ms: 260 })))
    },
    aura({ look: 'holy', sigil: '', ring: false, orbit: 'orb', orbitN: 4, motes: false, sound: 'shimmer' }),
  ),

  // ------------------------------------------------------------------ the Paladin (and the Evangelist)

  /** Light poured out: a star sent up from the caster's hand breaks, and a share of it comes down on each one mended. */
  'healing-light': (s) => {
    const k = s.kit
    const me = s.me
    const top = { x: me.x, y: me.y - 44 }
    k.sfx('heal2', 0.38)
    k.shot({ x: me.x, y: me.y - 8 }, top, { art: 'star', look: 'holy', ms: 150, trail: 2, glow: 10, ease: 'Quad.easeOut', onArrive: () => (rays(s, top, { n: 8, r0: 3, r1: 12 }), k.glow(top.x, top.y, { look: 'holy', r: 20, ms: 260, alpha: 0.8 })) })
    ;(s.c.on ?? []).forEach((m, i) => {
      const t = 150 + i * 60
      const fall = 230
      s.after(t, () => k.shot(top, k.chest(m.id, m.x, m.y), { art: 'star', look: 'holy', ms: fall, arc: 10, trail: 3, glow: 8, ease: 'Sine.easeIn' }))
      s.after(t + fall, () => {
        const q = k.feet(m.id, m.x, m.y), p = k.chest(m.id, m.x, m.y)
        ray(s, { x: q.x, y: q.y + 1 }, { w: 3, h: 70, ms: 300 })
        for (let j = 0; j < 2; j++) k.ring(q.x, q.y, { look: 'holy', r: 9 + j * 6, ms: 280, delay: j * 90 })
        for (let j = 0; j < 4; j++) k.show('cleric-plus', p.x + rnd(-8, 8), p.y + rnd(-2, 6), { look: 'holy', ms: rnd(480, 720), dy: -rnd(12, 20), fade: 220, delay: j * 70, ease: 'Sine.easeOut' })
        k.tint(m.id, 0xfff4b8, 60)
        if (i === 0) k.sfx('heal', 0.3, 1.2)
      })
    })
  },
  /** A guardian's light: a shield set down before the caster like a beacon, every foe near drawn to it by a thread. */
  'guardian-light': all(
    (s) => {
      const k = s.kit
      const f = s.feet
      const hd = head(s, s.c.who, s.c.x, s.c.y)
      const q = { x: hd.x, y: hd.y - 17 }
      k.show('cleric-ward', q.x, q.y - 30, { look: 'holy', scale: 2, dy: 30, ms: 150, ease: 'Quad.easeIn', fade: 10 })
      s.after(150, () => {
        k.show('cleric-ward', q.x, q.y, { look: 'holy', scale: 2, ms: 640, fade: 300, grow: 1.12 })
        k.glow(q.x, q.y, { look: 'holy', r: 24, ms: 320, alpha: 0.6 })
        rays(s, q, { n: 10, r0: 17, r1: 30, w: 2, ms: 260 })
        rays(s, q, { n: 10, r0: 17, r1: 26, ms: 260, delay: 200, turn: PI / 10 })
        k.sigil(f.x, f.y, { pattern: 'holy', r: 16, look: 'holy', ms: 900 })
        k.sfx('bell', 0.4, 0.9)
        k.shake(1.4)
      })
    },
    wave({ look: 'holy', wind: 150, rings: 3, speed: 0.3, glow: false, sound: false, pow: { size: 1, look: 'holy', sound: 'hit2' } }),
    onHits((s, p) => {
      // drawn to the light
      const hd = head(s, s.c.who, s.c.x, s.c.y)
      s.kit.beam(p, { x: hd.x, y: hd.y - 17 }, { look: 'holy', w: 1, ms: 360 })
      s.kit.show('eye', p.x, p.y - 15, { look: 'holy', ms: 620, fade: 240, dy: -3 })
    }),
  ),
  /** Renewed: light that keeps coming, a heartbeat at a time. */
  renew: (s) => {
    const k = s.kit
    const f = s.feet, me = s.me
    k.sigil(f.x, f.y, { pattern: 'holy', r: 12, look: 'holy', ms: 1500, alpha: 0.85 })
    k.sfx('heal3', 0.36)
    // three beats: a ring, a heart lifted off the breast, motes after it
    for (let i = 0; i < 3; i++)
      s.after(i * 330, () => {
        const m = s.me, q = s.feet
        k.ring(q.x, q.y, { look: 'holy', r: 13 + i * 3, ms: 320 })
        k.show('cleric-heart', m.x + (i - 1) * 6, m.y - 6, { look: 'holy', ms: 620, dy: -16, fade: 260, ease: 'Sine.easeOut' })
        lifted(s, m, 5)
      })
    for (let i = 0; i < 6; i++) k.show('cleric-plus', me.x + Math.cos((i / 6) * TAU) * 12, f.y - 2 + Math.sin((i / 6) * TAU) * 5, { look: 'holy', ms: 900, dy: -rnd(18, 28), fade: 300, delay: 100 + i * 110, ease: 'Sine.easeOut' })
  },
  /** The cross full of light: it gathers, comes down, and the light breaks out of what it struck. */
  'radiant-blow': (s) => {
    const k = s.kit
    const [dx, dy] = s.dv
    const tgt = s.mid(s.c.cells?.[0] ?? s.c)
    const WIND = 130
    const hand = { x: s.me.x + dx * 6, y: s.me.y + dy * 6 - 4 }
    drawn(WIND, 8, 'holy')(s)
    k.glow(hand.x, hand.y, { look: 'holy', r: 12, ms: WIND + 80, alpha: 0.8, grow: 1.6 })
    k.sfx('charge', 0.26, 1.5)
    s.after(WIND, () => {
      const me = s.me
      k.swing(s.c.who, s.c.dir)
      k.lunge(s.c.who, dx * 6, dy * 6)
      k.slash(me.x + dx * 9, me.y + dy * 9, { look: 'holy', r: 17, span: 150, dir: s.deg, depth: dy < 0 ? standing(me.y) - 2 : AIR })
      k.slash(me.x + dx * 9, me.y + dy * 9, { look: 'holy', r: 22, span: 150, dir: s.deg, flip: true, delay: 50 })
      k.sfx('cleave', 0.4)
    })
    const t = WIND + 70
    s.landRest(t, 0, { size: 3, look: 'holy', sound: 'magic2' })
    s.after(t, () => {
      const h = s.hits()[0]
      const p = h !== undefined ? s.hitP(h) : tgt
      rays(s, p, { n: 12, r0: 5, r1: 26, w: 1, ms: 300 })
      rays(s, p, { n: 4, r0: 4, r1: 34, w: 2, ms: 340, turn: PI / 4 })
      k.ring(p.x, p.y, { look: 'holy', r: 18, air: true, ms: 260 })
      k.ring(p.x, p.y, { look: 'holy', r: 27, air: true, ms: 340, delay: 60 })
      if (h !== undefined) stars(s, p)
    })
  },
  /** Divine Intervention: heaven's own hand: the dark held off, a great halo and wings of light on the caster, the light shed all round. */
  'divine-intervention': (s) => {
    const k = s.kit
    const f = s.feet
    k.dim(0.36, 1100, 0x140e04)
    k.sfx('toll', 0.44, 1)
    k.hop(s.c.who, 5, 800)
    k.sigil(f.x, f.y, { pattern: 'holy', r: 32, look: 'holy', ms: 1800 })
    // the light let down on the caster: a shaft widening to the ground, a thin core in it
    k.show('cleric-shaft', f.x, f.y + 5, { look: 'holy', originY: 1, add: true, alpha: 0.5, ms: 1050, fade: 380, grow: 1.04 })
    ray(s, { x: f.x, y: f.y + 1 }, { w: 3, h: 130, ms: 380 })
    s.after(200, () => {
      const me = s.me
      wings(s, { x: me.x, y: me.y - 9 }, { scale: 0.45, grow: 3, ms: 1000, lift: 40, beat: 18, fade: 340 })
      halo(s, s.c.who, s.c.x, s.c.y, { scale: 2, ms: 1000 })
      k.flash(0xfff4b8, 0.12, 300)
      k.tint(s.c.who, 0xffffff, 60)
      for (let i = 0; i < 3; i++) k.ring(s.feet.x, s.feet.y, { look: 'holy', r: 22 + i * 16, ms: 460, delay: i * 110 })
      k.shake(1.4, 240)
      k.sfx('heal3', 0.44, 0.8)
      k.sfx('wings', 0.36)
      drift(s, { x: me.x, y: me.y - 14 }, 9, 'feather', 'holy', 24)
    })
    for (let i = 0; i < 5; i++) s.after(300 + i * 160, () => k.spray(s.feet.x, s.feet.y - 2, { look: 'holy', n: 7, angle: [-PI * 0.9, -PI * 0.1], speed: [20, 70], gravity: -44, life: [420, 900], spread: 22, flat: true }))
  },
  /** The faithful called: a bell rung, and each comes out of a ray of light where it will stand, singing. */
  'call-the-faithful': (s) => {
    const k = s.kit
    const f = s.feet
    const hd = head(s, s.c.who, s.c.x, s.c.y)
    k.swing(s.c.who, s.c.dir)
    const bell = { x: hd.x, y: hd.y - 12 }
    k.show('cleric-bell', bell.x, bell.y, { look: 'holy', scale: 2, ms: 700, fade: 220, angle: -26, turn: 52, ease: 'Sine.easeInOut', originY: 0 })
    k.sfx('bell', 0.42)
    for (let i = 0; i < 3; i++) k.ring(bell.x, bell.y + 9, { look: 'holy', r: 19 + i * 10, air: true, ms: 300 + i * 60, delay: 140 + i * 120 })
    k.sigil(f.x, f.y, { pattern: 'holy', r: 13, look: 'holy', ms: 800 })
    ;(s.c.made ?? []).forEach((m, i) => {
      const t = 200 + i * 170
      const p = { x: m.x * T + T / 2, y: (m.y + 1) * T - 2 }
      k.sigil(p.x, p.y, { pattern: 'holy', r: 10, look: 'holy', ms: 900, delay: t - 100 })
      // a door of light stood up where it will stand; it comes out of it
      k.show('cleric-door', p.x, p.y + 1, { look: 'holy', originY: 1, scale: 0.7, grow: 2.3, ms: 640, fade: 240, delay: t, ease: 'Back.easeOut', depth: standing(p.y) - 1 })
      k.glow(p.x, p.y - 12, { look: 'holy', r: 18, ms: 420, alpha: 0.6, delay: t, depth: standing(p.y) - 1.1 })
      ray(s, { x: p.x, y: p.y + 2 }, { w: 3, h: 120, ms: 300, delay: t })
      if (m.id) {
        k.hide(m.id, t + 160)
        s.after(t + 160, () => (k.ghost(m.id, { look: 'holy', ms: 420, alpha: 0.85, scale: 1.25 }), k.tint(m.id, 0xfff4b8, 60)))
      }
      s.after(t + 160, () => {
        k.ring(p.x, p.y, { look: 'holy', r: 12, ms: 280 })
        lifted(s, { x: p.x, y: p.y - 8 }, 7)
        for (let j = 0; j < 2; j++) k.show('cleric-note', p.x + rnd(-6, 6), p.y - 20, { look: 'holy', ms: 720, dy: -12, dx: rnd(-6, 6), fade: 260, delay: 200 + j * 160 })
        k.sfx('heal2', 0.26, 1.2)
      })
    })
  },
  /** A psalm sung: its notes go out from the singer in a widening turn, and settle on each one it mends. */
  psalm: (s) => {
    const k = s.kit
    const f = s.feet, me = s.me
    const R = ((s.c.range ?? 8) * T) / 2
    k.sfx('heal3', 0.4)
    k.sfx('shimmer', 0.28, 1.2)
    k.sigil(f.x, f.y, { pattern: 'holy', r: 13, look: 'holy', ms: 1100 })
    for (let i = 0; i < 3; i++) k.ring(f.x, f.y, { look: 'holy', r: Math.round(R * (0.35 + i * 0.3)), ms: 520, delay: i * 150 })
    // the notes, each a little farther out than the last
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU * 1.4 - PI / 2, d = 12 + i * 4
      k.show('cleric-note', me.x + Math.cos(a) * 8, me.y - 10 + Math.sin(a) * 4, { look: 'holy', ms: 760, dx: Math.cos(a) * d, dy: Math.sin(a) * d * 0.55 - 10, fade: 280, delay: i * 55, ease: 'Sine.easeOut' })
    }
    ;(s.c.on ?? []).forEach((m, i) => {
      const t = 240 + i * 80
      s.after(t, () => {
        const q = k.feet(m.id, m.x, m.y), p = k.chest(m.id, m.x, m.y)
        for (let j = 0; j < 3; j++) k.show('cleric-note', p.x + Math.cos((j / 3) * TAU) * 9, p.y - 12 + Math.sin((j / 3) * TAU) * 3, { look: 'holy', ms: 700, dy: -9, turn: rnd(-30, 30), fade: 260, delay: j * 70 })
        k.ring(q.x, q.y, { look: 'holy', r: 11, ms: 300 })
        k.ring(q.x, q.y, { look: 'holy', r: 17, ms: 360, delay: 110 })
        lifted(s, p, 10)
        k.tint(m.id, 0xfff4b8, 60)
      })
    })
  },
  /**
   * The Gate of Heaven: the day goes dim; over the place the angel will stand a gate comes up out of a bank of cloud
   * and opens on light; the light goes out over every foe near; and the angel comes down through it on its wings,
   * feathers falling after.
   */
  'gate-of-heaven': (s) => {
    const k = s.kit
    const f = s.feet
    const m = s.c.made?.[0]
    const r = ((s.c.radius ?? 3) + 0.5) * T
    const p = m ? { x: m.x * T + T / 2, y: (m.y + 1) * T - 2 } : { x: f.x, y: f.y - T }
    // the gate: in the air above where the angel will stand, behind everything on that row
    const g = { x: p.x, y: Math.min(p.y, f.y) - 34 }
    k.dim(0.55, 2400, 0x100c04)
    k.sfx('toll', 0.42, 1.1)
    k.hop(s.c.who, 3, 500)
    k.sigil(f.x, f.y, { pattern: 'holy', r: 18, look: 'holy', ms: 2400 })
    k.sigil(p.x, p.y, { pattern: 'holy', r: 13, look: 'holy', ms: 2400, delay: 200 })
    const gate = gateDown(s, g, 140, 1300)
    // the light out over everything near
    s.after(gate.open, () => {
      for (let i = 0; i < 3; i++) k.ring(f.x, f.y, { look: 'holy', r: Math.round(r * (0.5 + i * 0.25)), ms: 480, delay: i * 80 })
      k.shake(2.4, 260)
    })
    for (const h of s.hits()) {
      const t = gate.open + 40 + dist(s.hitP(h), g) / 0.5
      k.beam({ x: g.x, y: g.y - 30 }, s.hitP(h), { look: 'holy', w: 3, ms: 300, delay: t - 60 })
      s.land(h, t, { size: 2, look: 'holy', sound: 'magic2' })
      s.after(t, () => (crossOf(s, s.hitP(h), { h: 22, thick: 3 }), s.kit.ring(s.hitP(h).x, s.hitP(h).y + 6, { look: 'holy', r: 10, ms: 240 })))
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
      k.show('cleric-seraph', from.x, from.y, { look: 'holy', scale: 0.4, grow: 2.5, ...part })
      k.glow(from.x, from.y, { look: 'holy', r: 16, ms: 420, alpha: 0.7, grow: 1.6 })
    })
    for (let i = 0; i < 5; i++) s.after(T1 + i * 120, () => drift(s, { x: from.x, y: from.y + fall * Math.min(1, i / 3) }, 3, 'feather', 'holy', 14))
    if (m?.id) k.hide(m.id, T1 + LANDS + 60)
    s.after(T1 + LANDS, () => {
      const q = { x: p.x, y: p.y - 23 }
      for (let i = 0; i < 2; i++) k.ring(p.x, p.y, { look: 'holy', r: 16 + i * 11, ms: 400, delay: i * 90 })
      rays(s, q, { n: 12, r0: 12, r1: 38, w: 2, ms: 340 })
      k.glow(q.x, q.y, { look: 'holy', r: 30, ms: 380, alpha: 0.75 })
      drift(s, { x: q.x, y: q.y - 4 }, 9, 'feather', 'holy', 24)
      k.flash(0xfff4b8, 0.1, 260)
      k.shake(1.6, 200)
      k.sfx('heal3', 0.4, 1.1)
      k.sfx('shimmer', 0.3, 1.2)
    })
    s.after(T1 + LANDS + 60, () => {
      k.ghost(m?.id, { look: 'holy', ms: 460, alpha: 0.85, scale: 1.5 })
      halo(s, m?.id, m?.x ?? 0, m?.y ?? 0, { ms: 900 })
      const q = k.feet(m?.id, m?.x ?? 0, m?.y ?? 0)
      lifted(s, { x: q.x, y: q.y - 6 }, 10)
    })
  },
  /** (Crown of Glory: a foe felled: a crown of light off where it fell, a share of it to each of the caster's own.) */
  'crown-of-glory:glory': (s) => {
    const k = s.kit
    const from = s.mid(s.c)
    const T0 = 320
    k.show('crown', from.x, from.y - 6, { look: 'holy', scale: 2, ms: 460, dy: -12, fade: 180, ease: 'Quad.easeOut', delay: T0 })
    s.after(T0, () => (k.sfx('heal2', 0.16, 1.5), k.ring(from.x, from.y + 6, { look: 'holy', r: 10, ms: 260 })))
    ;(s.c.on ?? []).slice(0, 6).forEach((m, i) => {
      s.after(T0 + 220 + i * 40, () =>
        k.shot({ x: from.x, y: from.y - 16 }, k.chest(m.id, m.x, m.y), { art: 'star', look: 'holy', ms: 300, arc: 12, trail: 4, ease: 'Sine.easeIn', onArrive: () => {
          const p = k.chest(m.id, m.x, m.y)
          k.ring(p.x, p.y, { look: 'holy', r: 7, air: true, ms: 200 })
          k.show('cleric-plus', p.x, p.y - 8, { look: 'holy', ms: 420, dy: -9, fade: 180 })
        } }),
      )
    })
  },

  // ------------------------------------------------------------------ the Avenger (and the Sentence)

  /** Two lashes across the cells ahead: the scourge thrown out and snapped back, a weal laid on each one it met. */
  scourge: all(
    cut({ look: 'blood', r: 22, span: 200, stagger: 150, lunge: 3, sound: 'slash3', pow: { size: 1, look: 'blood', sound: 'hit3' } }),
    (s) => {
      const [dx, dy] = s.dv
      for (let i = 0; i < Math.max(s.c.count ?? 2, s.cuts); i++)
        s.after(i * 150, () => {
          const me = s.me
          const side = i % 2 ? 1 : -1
          // the thongs: three thin lines thrown wide of each other
          for (const o of [-1, 0, 1]) s.kit.beam(me, { x: me.x + dx * 25 + dy * (side * 10 + o * 6), y: me.y + dy * 25 + dx * (side * 10 + o * 6) }, { look: 'blood', w: 1, ms: 170 })
        })
    },
    onHits((s, p, h) => {
      const n = s.c.hits?.[h]?.n ?? 0
      const a = (s.deg + (n % 2 ? 62 : 118)) * (PI / 180)
      s.kit.beam({ x: p.x - Math.cos(a) * 8, y: p.y - Math.sin(a) * 8 }, { x: p.x + Math.cos(a) * 8, y: p.y + Math.sin(a) * 8 }, { look: 'blood', w: 2, ms: 300 })
      s.kit.spray(p.x, p.y, { look: 'blood', n: 6, speed: [30, 100], gravity: 240, life: [240, 460], floor: 8 })
    }),
  ),
  /** A black flame thrown: dark at its edge, hot at its heart; it takes hold where it lands. */
  'black-flame': all(
    gather({ look: 'penance', ring: false, motes: 5, sound: false, tint: false }),
    loose({ art: 'orb', look: 'penance', speed: 0.36, trail: 2, glow: 12, recoil: 1.5, sound: 'fireball', pow: { size: 2, look: 'penance', sound: 'flame' } }),
    onHits((s, p) => {
      const k = s.kit
      k.glow(p.x, p.y, { look: 'penance', r: 18, ms: 420, alpha: 0.75 })
      k.flame(p.x, p.y + 6, { look: 'penance', n: 5, spread: 7, ms: 900, h: 20 })
      k.flame(p.x, p.y + 6, { look: 'penance', n: 3, spread: 4, ms: 700, h: 13, delay: 320 })
      k.spray(p.x, p.y, { look: 'penance', n: 12, angle: [-PI * 0.8, -PI * 0.2], speed: [30, 100], gravity: -50, life: [320, 700], spread: 5 })
      k.puff(p.x, p.y - 14, { look: 'penance', n: 3, spread: 5, r: 4, tones: [3, 4, 5], rise: 16, ms: 700, delay: 120 })
      k.ring(p.x, p.y + 6, { look: 'penance', r: 12, ms: 260 })
    }),
  ),
  /** Wrath let in: the red drawn in at the feet, fire standing up round the caster, itself seen larger a moment. */
  wrath: (s) => {
    const k = s.kit
    const f = s.feet, me = s.me
    k.ring(f.x, f.y, { look: 'blood', r: 24, ms: 300, inward: true })
    k.ring(f.x, f.y, { look: 'blood', r: 15, ms: 240, delay: 90, inward: true })
    k.hop(s.c.who, 2, 200)
    s.after(160, () => {
      k.ghost(s.c.who, { look: 'blood', ms: 460, scale: 1.3, alpha: 0.7, dy: -4 })
      k.spray(me.x, me.y, { look: 'blood', n: 14, angle: [-PI * 0.85, -PI * 0.15], speed: [30, 90], gravity: -40, life: [300, 660], spread: 6 })
      k.shake(1.2)
      k.sfx('blaze', 0.36, 0.8)
    })
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU
      const y = f.y + Math.sin(a) * 5 + 2
      k.flame(f.x + Math.cos(a) * 12, y, { look: 'blood', h: 12, ms: 760, delay: 140 + i * 25, depth: Math.sin(a) > 0 ? standing(y) : standing(f.y) - 1 })
    }
  },
  /** Torment: a thread drawn taut to each bleeding foe, and all its blood wrung out of it at once. */
  torment: (s) => {
    const k = s.kit
    k.sfx('charge', 0.28, 0.7)
    s.hits().forEach((h, i) => {
      const t = 170 + i * 70
      const p0 = s.hitP(h)
      const wracked = (s.c.hits?.[h]?.n ?? 0) === 1
      k.beam(s.me, p0, { look: 'blood', w: 1, ms: t + 80 })
      k.ring(p0.x, p0.y, { look: 'blood', r: 13, air: true, ms: t, inward: true })
      s.land(h, t, { bare: true })
      s.after(t, () => {
        const p = s.hitP(h)
        for (let j = 0; j < 3; j++) k.slash(p.x, p.y, { look: 'blood', r: 11, span: 120, dir: j * 60 + rnd(-12, 12), delay: j * 32, flip: j % 2 === 1 })
        k.spark(p.x, p.y, { look: 'blood', size: wracked ? 21 : 13, n: 0 })
        k.spray(p.x, p.y, { look: 'blood', n: wracked ? 20 : 8, speed: [60, 170], gravity: 260, life: [280, 600], size: [1, 3], floor: 8 })
        k.decal(p.x, p.y + 7, { look: 'blood', kind: 'pool', r: 8, ms: 1400 })
        for (let j = 0; j < 3; j++) k.show('drop', p.x + rnd(-5, 5), p.y, { look: 'blood', ms: rnd(320, 480), dy: rnd(8, 12), delay: 100 + j * 80, fade: 100, ease: 'Quad.easeIn' })
        k.shake(wracked ? 2 : 1)
        k.sfx('stab', 0.4, 0.8)
      })
    })
  },
  /** The Night of Wrath: the dark drawn in on the caster, then black fire out of it over the ground, ring by ring. */
  'night-of-wrath': (s) => {
    const k = s.kit
    const f = s.feet, me = s.me
    const R = s.c.range ?? 3
    const T0 = 230
    k.dim(0.5, 820, 0x0a0208)
    k.sfx('charge', 0.34, 0.6)
    for (let i = 0; i < 3; i++) k.ring(f.x, f.y, { look: 'penance', r: 34 - i * 9, ms: 220, delay: i * 60, inward: true })
    k.hop(s.c.who, 3, T0)
    s.after(T0, () => {
      k.ghost(s.c.who, { look: 'penance', ms: 520, scale: 1.5, alpha: 0.8 })
      k.glow(me.x, me.y, { look: 'penance', r: 42, ms: 320, alpha: 0.9, grow: 2 })
      for (let i = 0; i < 3; i++) k.ring(f.x, f.y, { look: i === 1 ? 'blood' : 'penance', r: Math.round((R + 0.5) * T * (0.45 + i * 0.28)), ms: 440, delay: i * 70 })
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
      s.land(h, t, { size: 2, look: 'blood', sound: 'hit3' })
      s.after(t, () => {
        const p = s.hitP(h)
        k.flame(p.x, p.y + 6, { look: 'blood', n: 2, spread: 4, ms: 800, h: 14 })
        k.spray(p.x, p.y, { look: 'blood', n: 8, speed: [40, 120], gravity: 240, life: [260, 500], floor: 8 })
      })
    }
  },
  /** A crown of thorns: set on the caster's own head a moment, and grown out of the ground in a ring round it, thorn after thorn. */
  'thorn-crown': (s) => {
    const k = s.kit
    const f = s.feet
    const hd = head(s, s.c.who, s.c.x, s.c.y)
    const made = [...(s.c.made ?? [])].sort((a, b) => Math.atan2(a.y - s.c.y, a.x - s.c.x) - Math.atan2(b.y - s.c.y, b.x - s.c.x))
    k.swing(s.c.who, s.c.dir)
    k.sfx('rumble', 0.3, 1.3)
    k.show('crown', hd.x, hd.y - 12, { look: 'penance', ms: 900, dy: 10, fade: 320, ease: 'Bounce.easeOut' })
    k.sigil(f.x, f.y, { pattern: 'trap', r: Math.round(2.45 * T), look: 'thorn', ms: 1500, alpha: 0.9 })
    made.forEach((m, i) => {
      const p = s.cell(m)
      const t = 70 + i * 26
      k.spike(p.x, p.y + 6, { look: 'thorn', h: 15, w: 9, hold: 360, delay: t, flipX: i % 2 === 1 })
      s.after(t, () => {
        k.show('thorn', p.x, p.y - 2, { look: 'thorn', ms: 520, angle: rnd(0, 360), turn: 90, fade: 200, scale: 1 })
        k.spray(p.x, p.y + 4, { look: 'earth', n: 4, angle: [-PI * 0.9, -PI * 0.1], speed: [20, 70], gravity: 220, life: [220, 420], floor: 3 })
        if (i % 4 === 0) k.sfx('hit3', 0.18, 1.2 + i * 0.02)
      })
    })
  },
  /** The Spear of Sorrow: a lance of dark light gathered and driven through the whole row; what it opens weeps. */
  'spear-of-sorrow': (s) => {
    const k = s.kit
    const [dx, dy] = s.dv
    const me = s.me
    const len = (s.c.lines?.[0]?.len ?? 5) * T
    const end = { x: me.x + dx * (len + 8), y: me.y + dy * (len + 8) }
    const T0 = 150, FLY = 110
    drawn(T0, 9, 'penance')(s)
    k.sfx('charge', 0.3, 1.2)
    s.after(T0, () => {
      k.swing(s.c.who, s.c.dir)
      k.lunge(s.c.who, dx * 6, dy * 6)
      k.shake(1.8)
      k.sfx('magic3', 0.42, 1.2)
    })
    k.shot({ x: me.x + dx * 8, y: me.y + dy * 8 }, end, { art: 'spear', look: 'penance', scale: 2, ms: FLY, delay: T0, trail: 2, glow: 14 })
    k.beam(me, end, { look: 'penance', w: 5, ms: 320, delay: T0 + 50 })
    k.beam(me, end, { look: 'blood', w: 1, ms: 460, delay: T0 + 70 })
    for (const h of s.hits()) s.land(h, T0 + (dist(me, s.hitP(h)) / Math.max(1, len)) * FLY, { size: 2, look: 'penance', sound: 'stab' })
    onHits((st, p) => {
      // opened across the lance's way; and tears
      st.kit.beam({ x: p.x - dy * 9, y: p.y - dx * 9 }, { x: p.x + dy * 9, y: p.y + dx * 9 }, { look: 'blood', w: 2, ms: 260 })
      for (let j = 0; j < 3; j++) st.kit.show('drop', p.x + rnd(-5, 5), p.y - 4, { look: 'penance', ms: rnd(420, 620), dy: rnd(12, 18), delay: 60 + j * 90, fade: 120, ease: 'Quad.easeIn' })
    })(s)
  },
  /**
   * All Five at Once: the Five Sufferings hung in the air about the caster, one after another, each to a bell; the star
   * drawn between them; and all five let fall together on every foe near.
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
    k.sigil(f.x, f.y, { pattern: 'hex', r: Math.round(R * 0.8), look: 'penance', ms: 1900 })
    const at5 = (i: number): P => {
      const a = -PI / 2 + (i / 5) * TAU
      return { x: f.x + Math.cos(a) * 40, y: f.y - 46 + Math.sin(a) * 22 }
    }
    const FALL = T0 + 5 * STEP + 140
    SIGNS.forEach(([art, look], i) => {
      const p = at5(i)
      const t = T0 + i * STEP
      k.show(art, p.x, p.y + 6, { look, scale: 2, ms: FALL - t + 60, dy: -6, fade: 60, delay: t, ease: 'Back.easeOut' })
      s.after(t, () => {
        k.glow(p.x, p.y, { look: 'penance', r: 16, ms: 260, alpha: 0.8 })
        k.ring(p.x, p.y, { look: 'penance', r: 9, air: true, ms: 220 })
        k.sfx('bell', 0.3, 0.7 + i * 0.09)
      })
      // the star's stroke, from this one to the next but one
      k.beam(p, at5((i + 2) % 5), { look: 'penance', w: 1, ms: FALL - t - 60, delay: t + 60 })
    })
    // all five at once
    s.after(FALL, () => {
      for (let i = 0; i < 5; i++) k.spark(at5(i).x, at5(i).y, { look: 'penance', size: 13, n: 5 })
      for (let i = 0; i < 3; i++) k.ring(f.x, f.y, { look: i === 1 ? 'blood' : 'penance', r: Math.round(R * (0.5 + i * 0.25)), ms: 480, delay: i * 80 })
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
        rays(s, p, { n: 5, r0: 5, r1: 20, look: 'penance', w: 2, ms: 300, turn: -PI / 2 })
        k.spray(p.x, p.y, { look: 'blood', n: 14, speed: [60, 170], gravity: 260, life: [280, 600], size: [1, 3], floor: 8 })
        k.show('shackle', p.x, p.y + 3, { look: 'steel', ms: 900, fade: 320 })
      })
    }
  },

  // ------------------------------------------------------------------ the Inquisitor (and the Last Days)

  /** The heretic's brand: an iron white from the fire, pressed home; it smokes where it sits. */
  'brand-heretic': (s) => {
    const k = s.kit
    const a = s.c.at
    if (!a) return
    const p0 = k.chest(a.id, a.x, a.y)
    const T0 = 200
    k.swing(s.c.who, s.c.dir)
    k.beam(s.me, p0, { look: 'fire', w: 1, ms: 240 })
    k.sfx('fire', 0.3, 1.3)
    k.show('cleric-brand', p0.x, p0.y - 38, { look: 'fire', scale: 2, dy: 36, ms: T0, ease: 'Quad.easeIn', fade: 10 })
    s.landRest(T0, 0, { size: 1, look: 'fire', sound: 'hit3' })
    s.after(T0, () => {
      const p = k.chest(a.id, a.x, a.y)
      k.show('cleric-brand', p.x, p.y - 2, { look: 'fire', scale: 2, ms: 1200, fade: 520 })
      k.glow(p.x, p.y - 2, { look: 'fire', r: 18, ms: 420, alpha: 0.8 })
      k.puff(p.x, p.y - 12, { look: 'steel', n: 3, spread: 4, r: 4, tones: [2, 3, 4], rise: 16, ms: 760, alpha: 0.8 })
      k.ring(p.x, p.y + 7, { look: 'fire', r: 11, ms: 260 })
      k.spray(p.x, p.y, { look: 'fire', n: 8, angle: [-PI * 0.8, -PI * 0.2], speed: [20, 70], gravity: -30, life: [300, 620] })
      k.shake(1.2)
      k.sfx('flame', 0.32, 1.5)
    })
  },
  /** Burn the Heretic: fire run along the ground to it, and a pyre stood up under it. */
  'burn-the-heretic': (s) => {
    const k = s.kit
    const [dx, dy] = s.dv
    const len = s.c.lines?.[0]?.len ?? 1
    const STEP = 42
    k.swing(s.c.who, s.c.dir)
    k.sfx('flame', 0.34)
    for (let i = 1; i <= len; i++) {
      const p = s.cell({ x: s.c.x + dx * i, y: s.c.y + dy * i })
      k.flame(p.x + rnd(-2, 2), p.y + 5, { look: 'fire', h: 10, ms: 400, delay: i * STEP })
      s.after(i * STEP, () => k.decal(p.x, p.y + 3, { look: 'fire', kind: 'scorch', r: 6, ms: 900 }))
    }
    for (const h of s.hits()) {
      const hit = s.c.hits![h]
      const t = (Math.abs(hit.x - s.c.x) + Math.abs(hit.y - s.c.y)) * STEP + 30
      s.land(h, t, { bare: true })
      s.after(t, () => {
        const p = s.hitP(h)
        // the pyre
        for (let j = 0; j < 5; j++) k.flame(p.x + (j - 2) * 4 + rnd(-1, 1), p.y + 7 + (j % 2), { look: 'fire', h: j === 2 ? 22 : 16, ms: 820, delay: j * 20 })
        k.pillar(p.x, p.y + 8, { look: 'fire', w: 4, h: 56, from: 'ground', ms: 380 })
        k.glow(p.x, p.y, { look: 'fire', r: 26, ms: 320, alpha: 0.85 })
        k.spray(p.x, p.y, { look: 'fire', n: 16, angle: [-PI * 0.8, -PI * 0.2], speed: [40, 130], gravity: -60, life: [360, 800], spread: 6 })
        k.puff(p.x, p.y - 22, { look: 'steel', n: 3, spread: 5, r: 5, tones: [3, 4, 5], rise: 18, ms: 900, delay: 160, alpha: 0.8 })
        k.ring(p.x, p.y + 7, { look: 'fire', r: 13, ms: 260 })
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
    s.landRest(ms, 0, { size: 1, look: 'steel', sound: 'hit3' })
    if (!s.hits().length) return
    s.after(ms, () => {
      const p = where()
      for (const side of [-1, 1]) {
        k.beam({ x: p.x + side * 17, y: p.y + 9 }, { x: p.x + side * 3, y: p.y + 3 }, { look: 'steel', w: 2, ms: 760 })
        k.spark(p.x + side * 17, p.y + 9, { look: 'steel', size: 9, n: 3 })
        k.spray(p.x + side * 17, p.y + 9, { look: 'earth', n: 4, angle: [-PI * 0.9, -PI * 0.1], speed: [20, 60], gravity: 200, life: [200, 400], floor: 2 })
      }
      k.show('shackle', p.x, p.y + 3, { look: 'steel', scale: 2, ms: 900, fade: 320 })
      k.ring(p.x, p.y + 6, { look: 'steel', r: 13, ms: 240, inward: true })
    })
  },
  /** Purging Flame: a ball of white-gold fire lobbed, and where it breaks a cross of fire stood over the burning. */
  'purging-flame': all(
    gather({ look: 'fire', ring: false, motes: 5, sound: false, tint: false }),
    loose({
      art: 'orb', look: 'fire', speed: 0.34, arc: 12, trail: 2, glow: 16, recoil: 2, sound: 'fireball', pow: false,
      onEnd: (s, _end, ms) => {
        blast({ look: 'fire', at: ms, flames: 7, decal: 'scorch', pow: { size: 2, look: 'fire', sound: false }, sound: 'explosion' })(s)
        const c = s.cell(s.c.at ?? s.c)
        const r = ((s.c.radius ?? 1) + 0.5) * T
        s.kit.beam({ x: c.x - r, y: c.y - 6 }, { x: c.x + r, y: c.y - 6 }, { look: 'fire', w: 4, ms: 360, delay: ms + 40 })
        s.kit.beam({ x: c.x, y: c.y - 40 }, { x: c.x, y: c.y + 10 }, { look: 'fire', w: 4, ms: 360, delay: ms })
      },
    }),
  ),
  /**
   * Sentence: the cross pointed, and the sword of the sentence hung over the one it names — a breath — then let fall
   * through it.
   */
  sentence: (s) => {
    const k = s.kit
    const where = aimed(s)
    const p0 = where()
    const HANG = 300, FALL = 100, T1 = HANG + FALL
    k.dim(0.5, 900, 0x120804)
    k.sfx('toll', 0.5, 0.8)
    k.swing(s.c.who, s.c.dir)
    k.beam(s.me, p0, { look: 'fire', w: 1, ms: 420 })
    k.sigil(p0.x, p0.y + 10, { pattern: 'holy', r: 17, look: 'fire', ms: 1200 })
    // (its point down: the picture's middle rides 24 above its point)
    k.show('sword', p0.x, p0.y - 92, { look: 'fire', angle: 90, scale: 3, ms: HANG, dy: 8, ease: 'Sine.easeOut', fade: 10 })
    k.glow(p0.x, p0.y - 86, { look: 'fire', r: 24, ms: HANG, alpha: 0.6 })
    k.show('sword', p0.x, p0.y - 84, { look: 'fire', angle: 90, scale: 3, delay: HANG, ms: FALL, dy: 62, ease: 'Quad.easeIn', fade: 10 })
    s.landRest(T1, 0, { size: 3, look: 'fire', sound: 'sword' })
    s.after(T1, () => {
      const p = where()
      k.show('sword', p.x, p.y - 22, { look: 'fire', angle: 90, scale: 3, ms: 560, fade: 260 })
      k.beam({ x: p.x, y: p.y - 140 }, { x: p.x, y: p.y + 4 }, { look: 'fire', w: 3, ms: 300 })
      rays(s, { x: p.x, y: p.y + 6 }, { n: 10, r0: 8, r1: 34, look: 'fire', flat: true, w: 2, ms: 300 })
      k.ring(p.x, p.y + 8, { look: 'fire', r: 28, ms: 360 })
      k.ring(p.x, p.y + 8, { look: 'fire', r: 17, ms: 280, delay: 70 })
      k.decal(p.x, p.y + 8, { look: 'earth', kind: 'crack', r: 16, ms: 1600 })
      k.flash(0xffd24a, 0.16, 220)
      k.shake(4, 340)
      s.after(34, () => k.stop(70))
      k.sfx('blast', 0.5, 0.9)
      if (s.hits().length) stars(s, p, 'fire')
    })
  },
  /** Doom pronounced: a thread to the one it names, a death's head hung over it, and the hour drawing in under its feet. */
  doom: (s) => {
    const k = s.kit
    const a = s.c.at
    if (!a) return
    k.sigil(s.feet.x, s.feet.y, { pattern: 'hex', r: 13, look: 'doom', ms: 700 })
    k.swing(s.c.who, s.c.dir)
    k.sfx('toll', 0.42, 0.7)
    k.beam(s.me, k.chest(a.id, a.x, a.y), { look: 'doom', w: 1, ms: 320 })
    s.after(170, () => {
      const p = k.chest(a.id, a.x, a.y), hd = head(s, a.id, a.x, a.y)
      k.show('skull', hd.x, Math.max(hd.y - 12, k.feet(a.id, a.x, a.y).y - 30) - 12, { look: 'doom', scale: 2, dy: 12, ms: 1600, fade: 520, ease: 'Back.easeOut' })
      k.sigil(p.x, p.y + 9, { pattern: 'hex', r: 15, look: 'doom', ms: 2300 })
      for (let i = 0; i < 4; i++) k.ring(p.x, p.y + 9, { look: 'doom', r: 24, ms: 460, delay: i * 430, inward: true })
      k.spray(p.x, p.y, { look: 'doom', n: 8, speed: [20, 60], life: [260, 520] })
    })
  },
  /** (The doom falls: the bell's last stroke, the death's head come down through the one it hung over.) */
  'doom:fall': (s) => {
    const k = s.kit
    const a = s.c.at
    if (!a) return
    const p0 = k.chest(a.id, a.x, a.y)
    const FALL = 170
    k.sfx('toll', 0.5, 0.55)
    k.sigil(p0.x, p0.y + 9, { pattern: 'hex', r: 15, look: 'doom', ms: 700 })
    k.show('skull', p0.x, p0.y - 78, { look: 'doom', scale: 2, dy: 70, ms: FALL, ease: 'Quad.easeIn', fade: 10 })
    k.beam({ x: p0.x, y: p0.y - 130 }, { x: p0.x, y: p0.y + 4 }, { look: 'doom', w: 3, ms: 280, delay: FALL - 50 })
    s.landRest(FALL, 0, { size: 3, look: 'doom', sound: 'thunder' })
    s.after(FALL, () => {
      const p = k.chest(a.id, a.x, a.y)
      k.ring(p.x, p.y + 8, { look: 'doom', r: 24, ms: 340 })
      k.ring(p.x, p.y + 8, { look: 'doom', r: 14, ms: 260, delay: 60 })
      rays(s, { x: p.x, y: p.y + 6 }, { n: 8, r0: 8, r1: 28, look: 'doom', flat: true, w: 2, ms: 280 })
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
    k.sigil(f.x, f.y, { pattern: 'hex', r: Math.round(((s.c.range ?? 3) + 0.3) * T), look: 'doom', ms: 1000, alpha: 0.75 })
    k.show('eye', eye.x, eye.y + 4, { look: 'doom', scale: 2, ms: 820, fade: 260, dy: -4, ease: 'Back.easeOut' })
    k.glow(eye.x, eye.y, { look: 'doom', r: 18, ms: 420, alpha: 0.6 })
    k.sfx('bell', 0.36, 0.7)
    s.hits().forEach((h, i) => {
      const t = 150 + i * 45
      k.beam(eye, s.hitP(h), { look: 'doom', w: 1, ms: 280, delay: t - 70 })
      s.land(h, t, { size: 1, look: 'doom', sound: i ? false : 'hit2' })
      s.after(t, () => {
        const p = s.hitP(h)
        k.show('cleric-down', p.x, p.y - 22, { look: 'doom', scale: 2, dy: 10, ms: 460, fade: 180, ease: 'Quad.easeIn' })
        k.ring(p.x, p.y + 7, { look: 'doom', r: 11, ms: 260, inward: true })
        k.puff(p.x, p.y + 7, { look: 'earth', n: 2, spread: 6, r: 4 })
      })
    })
  },
  /**
   * The Last Judgement: the light goes; seven seals are broken about the one judged, a ray and a bell for each; then
   * the judgement itself comes down on it, and the brand is left where it stood.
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
    k.swing(s.c.who, s.c.dir)
    k.hop(s.c.who, 3, 400)
    k.beam(s.me, p0, { look: 'doom', w: 1, ms: 500 })
    k.sigil(g.x, g.y, { pattern: 'hex', r: 30, look: 'doom', ms: T1 + 900 })
    // the seven seals
    for (let i = 0; i < 7; i++) {
      const ang = -PI / 2 + (i / 7) * TAU
      const q = { x: g.x + Math.cos(ang) * 27, y: g.y + Math.sin(ang) * 15 }
      const t = T0 + i * STEP
      ray(s, q, { look: 'doom', w: 2, h: 130, ms: T1 - t + 120, delay: t })
      s.after(t, () => {
        k.ring(q.x, q.y, { look: 'doom', r: 6, ms: 220 })
        k.sfx('bell', 0.24, 0.6 + i * 0.07)
        k.shake(0.6)
      })
    }
    for (let i = 0; i < 3; i++) k.ring(g.x, g.y, { look: 'doom', r: 34, ms: 300, delay: T1 - 300 + i * 90, inward: true })
    // the eighth
    k.pillar(g.x, g.y + 2, { look: 'doom', w: 14, h: 170, ms: 400, delay: T1 })
    s.landRest(T1, 0, { size: 3, look: 'doom', sound: 'thunder' })
    s.after(T1, () => {
      const p = where()
      k.show('cleric-brand', p.x, p.y - 2, { look: 'doom', scale: 2, ms: 1300, fade: 560, delay: 260 })
      for (let i = 0; i < 3; i++) k.ring(g.x, g.y, { look: 'doom', r: 22 + i * 16, ms: 420, delay: i * 80 })
      rays(s, g, { n: 14, r0: 12, r1: 52, look: 'doom', flat: true, w: 2, ms: 360 })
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
}

void at
void lastLand
