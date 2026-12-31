// Small parts the skills' shows share (docs/skill-shows.md §5): things a show does at each blow as it lands, a bow
// drawn, shafts loosed at the sky, feathers let fall, a beast run in from the side.

import { standing, type Show, type Stage } from '@openworld/runtime/src/render/fx/shows.ts'
import type { P } from '@openworld/runtime/src/render/fx/kit.ts'

export const T = 16
export const rnd = (a: number, b: number) => a + Math.random() * (b - a)
export const pick = <X>(xs: X[]): X => xs[Math.floor(Math.random() * xs.length)]

/** Something done at each blow as it lands (the acts before it in the show have said when): at the struck one's middle. */
export const onHits = (fn: (s: Stage, p: P, hit: number, i: number) => void): Show => (s) =>
  s.hits().forEach((h, i) => s.after(s.lands.get(h) ?? 0, () => fn(s, s.hitP(h), h, i)))

/** Something done once, so long from now. */
export const at = (ms: number, fn: (s: Stage) => void): Show => (s) => s.after(ms, () => fn(s))

/** The first blow's moment (0 when the cast struck nothing). */
export const firstLand = (s: Stage): number => Math.min(...(s.lands.size ? [...s.lands.values()] : [0]))
export const lastLand = (s: Stage): number => Math.max(0, ...s.lands.values())

/** The way one of the cast's lines goes, a cell of its length at a time: along the facing, or off it where it was aimed. */
export const wayOf = (l: NonNullable<Stage['c']['lines']>[number]): [number, number] => (l.offset && l.len ? [l.offset[0] / l.len, l.offset[1] / l.len] : VEC[l.dir])
const VEC: Record<string, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }

/** A bow drawn, a spell gathered: lights run in to the caster's hand over so long. */
export const drawn = (ms = 100, n = 6, look?: string, origin?: P): Show => (s) => {
  const [dx, dy] = s.dv
  const hand = origin ?? { x: s.me.x + dx * 6, y: s.me.y + dy * 6 }
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, d = rnd(12, 20)
    s.kit.shot({ x: hand.x + Math.cos(a) * d, y: hand.y + Math.sin(a) * d * 0.7 }, hand, { art: 'needle', look: look ?? s.look, ms: ms * rnd(0.6, 1), delay: i * (ms / n) * 0.4, scale: 0.5 })
  }
  s.kit.glow(hand.x, hand.y, { look: look ?? s.look, r: 7, ms: ms + 60, alpha: 0.5, grow: 1.5 })
}

/** Shafts loosed at the sky from the caster's hand (a rain to come). */
export const skyward = (n = 3, art = 'arrow', look?: string, stagger = 45): Show => (s) => {
  const projectile = s.c.missile === 'pellet' && art === 'arrow' ? 'pellet' : art
  const me = s.me
  // Rain leaves the raised weapon. The feathers come from the wings.
  const hand = art === 'arrow' ? { x: me.x - 7, y: me.y - 13 } : { x: me.x, y: me.y - 4 }
  for (let i = 0; i < n; i++) {
    s.kit.shot({ x: hand.x + rnd(-2, 2), y: hand.y }, { x: me.x + rnd(-14, 14), y: me.y - 150 }, { art: projectile, look: look ?? s.look, ms: 210, delay: i * stagger, trail: 5, ease: 'Quad.easeIn' })
    if (projectile === 'arrow') s.after(i * stagger, () => (s.kit.sfx('bow-string', 0.31, rnd(0.96, 1.04)), s.kit.recoil(s.c.who, 0, 1.5)))
  }
  if (art === 'arrow') s.kit.swing(s.c.who, 'up')
}

/** Feathers, leaves, petals let fall about a point. */
export const drift = (s: Stage, p: P, n = 5, art = 'feather', look = 'wind', spread = 8): void => {
  for (let i = 0; i < n; i++) s.kit.show(art, p.x + rnd(-spread, spread), p.y + rnd(-spread, spread * 0.4), { look, ms: rnd(520, 900), dy: rnd(8, 18), dx: rnd(-7, 7), angle: rnd(0, 360), turn: rnd(-140, 140), fade: 260, delay: i * 20, ease: 'Sine.easeOut' })
}

/** A shaft left standing in the ground where it fell. */
export const stuck = (s: Stage, p: P, art = 'arrow', look = 'wind', lean = rnd(62, 82)): void => {
  if (s.c.missile === 'pellet') return
  s.kit.show(art, p.x - 2, p.y - 3, { look, angle: lean, ms: 900, fade: 320, depth: standing(p.y + 4) })
}

/** One called runs in from beside where it stands (a beast out of the brush): hidden till then, dust at its heels. */
export const runIn = (s: Stage, id: string | undefined, to: { x: number; y: number }, t: number, side: number, look: string): void => {
  const p = { x: to.x * T + T / 2, y: (to.y + 1) * T - 2 }
  if (id) {
    s.kit.hide(id, t)
    s.after(t, () => s.kit.fly(id, { x: p.x + side * 62, y: p.y - 6 }, { ms: 230, arc: 12, trail: look, ease: 'Quad.easeOut' }))
  }
  s.after(t + 230, () => {
    s.kit.puff(p.x, p.y - 1, { look: 'earth', n: 3, spread: 7, r: 5 })
    s.kit.spray(p.x, p.y, { look: 'earth', n: 6, angle: [-Math.PI, 0], speed: [20, 60], gravity: 180, life: [240, 420], floor: 2 })
    s.kit.shake(0.8)
  })
  for (let i = 0; i < 4; i++) s.after(t + i * 55, () => s.kit.puff(p.x + side * (62 - i * 15), p.y - 1, { look: 'earth', r: 4 }))
}

/** A streak of wind crossing a point (a gust seen). */
export const gust = (s: Stage, p: P, deg: number, len = 26, look = 'wind', delay = 0): void => {
  const a = (deg * Math.PI) / 180
  const from = { x: p.x - (Math.cos(a) * len) / 2, y: p.y - (Math.sin(a) * len) / 2 }
  const to = { x: p.x + (Math.cos(a) * len) / 2, y: p.y + (Math.sin(a) * len) / 2 }
  s.kit.beam(from, to, { look, w: 1, ms: 220, delay })
}
