// The professions' hands (docs/skill-shows.md §6): the forms each profession's shows are made of and no other's — how a
// cast begins (in place of a gathered light) and the mark its blows land with (in place of a star). A profession's
// whole file is staged in its hand (index.ts); a path within it is told by its look.
//
//   swordsman  ink: a brush's stroke, a hair of light through what is cut, steel thrown off; the body is the effect
//   ranger     the bow drawn, wind curled in; a shaft standing in what it struck, feathers and leaves knocked loose
//   mage       a circle drawn under the feet, letters rising; a blow lands as its element's own matter
//   assassin   the body gone dark, smoke at the heel; two hairs crossed on the struck, then what falls from them
//   cleric     a halo, light let down from above; a star of four points, a thread of light, ground made holy

import { AIR, standing, type Gather, type Hand, type Pow, type Stage } from '@openworld/runtime/src/render/fx/shows.ts'
import type { P, ShotOpts } from '@openworld/runtime/src/render/fx/kit.ts'
import { drift, pick, rnd } from './parts.ts'

const deg = (a: number) => (a * 180) / Math.PI
const rad = (d: number) => (d * Math.PI) / 180
const size = (o: Pow): 1 | 2 | 3 => o.size ?? 1

// ====================================================================== the swordsman: ink

/** The ink a swordsman's look is cut in: blood for a Sacrificer, the element on a Spellblade's edge, else black. */
export const inkOf = (look: string): string => (look === 'pain' || look === 'blood' || look === 'gore' ? 'gore' : look === 'fire' || look === 'frost' || look === 'storm' ? look : 'ink')

/** A cut seen on one struck: a stroke of ink across it, a hair of light through it, steel thrown off along the cut. */
export const inkCut = (s: Stage, at: P, o: { look?: string; size?: 1 | 2 | 3; dir?: number; delay?: number } = {}): void => {
  const k = s.kit
  const z = o.size ?? 1
  const look = inkOf(o.look ?? s.look)
  const dir = o.dir ?? s.deg + pick([-1, 1]) * rnd(48, 78)
  const a = rad(dir)
  const r = [9, 13, 18][z - 1]
  s.after(o.delay ?? 0, () => {
    // (the crescent's belly through the struck one: its heart set back the way it bulges)
    k.ink(at.x - Math.cos(a) * r * 0.8, at.y - Math.sin(a) * r * 0.8, { look, r, span: 130, dir, flip: Math.random() < 0.5 })
    k.cut(at.x, at.y, { dir: dir + 90, len: r * 2.7, look, hold: 60 + z * 30, delay: 30 })
    const t = a + Math.PI / 2
    for (const way of [t, t + Math.PI]) k.spray(at.x, at.y, { look: look === 'ink' ? 'steel' : look, n: 2 + z, angle: [way - 0.35, way + 0.35], speed: [60, 150], drag: 3, life: [120, 260] })
    // (a cut in the floor lies near level, whichever way the blade went: upright it reads as a pole standing there)
    if (z === 3) k.decal(at.x, at.y + 6, { kind: 'scar', look: 'ink', r: 14, angle: Math.max(-28, Math.min(28, ((((dir + 90) % 180) + 270) % 180) - 90)), ms: 1400 })
  })
}

export const SWORD: Hand = {
  // no light gathered: the hand goes to the hilt — the body set back, a glint on the edge, dust at the heel
  tell(s: Stage, o: Gather) {
    const k = s.kit
    const [dx, dy] = s.dv
    const me = s.me, f = s.feet
    const look = inkOf(o.look ?? s.look)
    k.recoil(s.c.who, -dx * 2, -dy * 2)
    k.show('glint', me.x + (dy ? 5 : 0) - dx * 2, me.y + (dx ? 2 : 0) - dy * 2, { look: look === 'ink' ? 'steel' : look, ms: 170, scale: 0.5, grow: 2, turn: 45, fade: 90 })
    k.puff(f.x - dx * 5, f.y - dy * 3, { look: 'earth', r: 4, n: 2, spread: 4, rise: 3, ms: 300 })
    if (o.sound !== false) k.sfx(o.sound ?? 'sword', (o.volume ?? 0.3) * 0.8, rnd(1.05, 1.2))
  },
  // a cut is a brush's stroke, a size larger than a crescent would be: the ink is the swordsman's whole show
  slash(s, x, y, o) {
    s.kit.ink(x, y, { look: inkOf(o.look), r: Math.round(o.r * 1.35), span: Math.min(330, o.span + 10), dir: o.dir, flip: o.flip, depth: o.depth, delay: o.delay })
  },
  mark(s: Stage, at: P, o: Pow) {
    const k = s.kit
    const z = size(o)
    inkCut(s, at, { look: o.look, size: z })
    k.shake([0.7, 1.7, 3.2][z - 1])
    if (z >= 2) k.stop(z === 2 ? 30 : 65)
    if (o.sound !== false) k.sfx(o.sound ?? (z === 3 ? 'cleave' : 'slash'), z === 1 ? 0.28 : 0.4, rnd(0.95, 1.1))
  },
  // what a cut gives back (a blow's share drunk, a cast's own mending): no light let down — it runs home along a line
  // from the one it was taken from, drop after drop, and the body flushes with it; with no one struck, the line under
  // one's feet is drawn once more
  mend(s: Stage, feet: P, at: P, who: string | undefined) {
    const k = s.kit
    const look = inkOf(s.look)
    const blood = look === 'gore'
    // (the blows in the order they land: each mending is the next one's)
    const n = swordMended.get(s) ?? 0
    swordMended.set(s, n + 1)
    const order = [...s.lands.entries()].sort((a, b) => a[1] - b[1]).map(([h]) => h)
    const h = order.length ? order[Math.min(n, order.length - 1)] : undefined
    if (h !== undefined) {
      const from = s.hitP(h)
      k.stroke(from, at, { look, w: 5, ms: 260 })
      for (let i = 0; i < 5; i++) k.shot({ x: from.x + rnd(-3, 3), y: from.y + rnd(-3, 3) }, { x: at.x + rnd(-2, 2), y: at.y + rnd(-2, 2) }, { art: 'drop', look: blood ? 'blood' : 'steel', ms: 180 + i * 20, delay: i * 26, trail: 4, ease: 'Quad.easeIn' })
    } else k.stroke({ x: feet.x - 14, y: feet.y + 1 }, { x: feet.x + 14, y: feet.y + 1 }, { look, w: 5, ms: 420 })
    s.after(h !== undefined ? 200 : 60, () => {
      k.tint(who, blood ? 0xff4a5e : 0xffffff, 80)
      k.show('glint', at.x, at.y - 4, { look: blood ? 'gore' : 'steel', ms: 220, scale: 0.5, grow: 2.2, turn: 45, fade: 100 })
      k.spray(at.x, at.y + 2, { look: blood ? 'blood' : 'steel', n: 5, angle: [-Math.PI * 0.75, -Math.PI * 0.25], speed: [16, 44], gravity: -40, life: [280, 520], spread: 5 })
      k.sfx('heal', 0.16, 0.8)
    })
  },
}
/** How many mendings of a cast the swordsman's hand has drawn (each is the next blow's). */
const swordMended = new WeakMap<Stage, number>()

// ====================================================================== the ranger: bow, shaft and wind

/** The bow come up and drawn at the caster's hand, held so long, the air pulled in behind it. */
export const bowDrawn = (s: Stage, ms = 150): void => {
  const k = s.kit
  const [dx, dy] = s.dv
  const me = s.me
  // (facing away from who looks, the bow is raised clear of the head: held at the chest it would be behind the body)
  const at = dy < 0 ? { x: me.x, y: me.y - 16 } : { x: me.x + dx * 8, y: me.y + dy * 6 }
  const depth = AIR
  k.show('bow', at.x, at.y, { look: 'wood', angle: s.deg, ms: 70, fade: 10, depth })
  k.show('bowdrawn', at.x - dx * 2, at.y - dy * 2, { look: 'wood', angle: s.deg, ms, delay: 60, fade: 40, depth })
  k.recoil(s.c.who, -dx * 1.5, -dy * 1.5)
  for (const side of [-1, 1]) k.gust(me.x - dx * 10 + dy * side * 9, me.y - dy * 10 + dx * side * 9, { dir: s.deg, len: 18, look: 'wood', delay: 20, flip: side > 0, ms: 240 })
}

export const BOW: Hand = {
  tell(s: Stage, o: Gather) {
    bowDrawn(s)
    if (o.sound !== false) s.kit.sfx(o.sound ?? 'whoosh', (o.volume ?? 0.3) * 0.6, 1.5)
  },
  // a shaft flies with its own speed drawn out behind it, the air broken where it left the string
  shot(s: Stage, from: P, to: P, o: ShotOpts) {
    const k = s.kit
    k.shot(from, to, { ...o, streak: o.streak ?? 28 })
    k.sonic(from.x, from.y, { dir: deg(Math.atan2(to.y - from.y, to.x - from.x)), r: 6, look: 'wood', delay: o.delay })
  },
  // a shaft standing in what it struck a moment, feathers and leaves knocked loose, splinters back the way it came
  mark(s: Stage, at: P, o: Pow) {
    const k = s.kit
    const z = size(o)
    const look = o.look ?? s.look
    const a = rad(s.deg + rnd(-16, 16))
    if (look === 'beast') k.show('claw', at.x, at.y, { look: 'blood', angle: rnd(-30, 30), ms: 260, fade: 130, scale: z >= 2 ? 1.4 : 1 })
    else k.show('arrow', at.x - Math.cos(a) * 5, at.y - Math.sin(a) * 5, { look: 'wood', angle: deg(a), ms: 240 + z * 90, fade: 120 })
    drift(s, at, 1 + z * 2, pick(['plume', 'leaf']), 'wood', 5 + z * 2)
    k.spray(at.x, at.y, { look: 'wood', n: 3 + z * 2, angle: [a + Math.PI - 0.7, a + Math.PI + 0.7], speed: [40, 110], gravity: 220, life: [200, 380], ramp: [1, 2, 5, 5] })
    if (z >= 2) k.sonic(at.x, at.y, { dir: deg(a), r: 6 + z * 2, look: 'wood' })
    if (z === 3) k.puff(at.x, at.y + 5, { look: 'earth', n: 3, spread: 8, r: 5 })
    k.shake([0.5, 1.3, 2.6][z - 1])
    if (z === 3) k.stop(40)
    if (o.sound !== false) k.sfx(o.sound ?? 'thud', z === 1 ? 0.26 : 0.38, rnd(1.1, 1.3))
  },
}

// ====================================================================== the mage: circles and the elements' matter

/** The circle an element is cast from. */
export const circleOf = (look: string): string => (look === 'fire' || look === 'frost' || look === 'storm' ? look : 'arcane')

/** An element's own matter thrown up where a blow of it lands. */
export const matter = (s: Stage, at: P, look: string, z: 1 | 2 | 3 = 1): void => {
  const k = s.kit
  if (look === 'fire' || look === 'hell' || look === 'doom') {
    k.flame(at.x, at.y + 5, { look, h: 9 + z * 4, n: 1 + z, spread: 3 + z * 2, ms: 240 + z * 60 })
    k.spray(at.x, at.y, { look, n: 4 + z * 3, angle: [-Math.PI * 0.9, -Math.PI * 0.1], speed: [30, 90], gravity: -50, life: [260, 520], ramp: [1, 2, 3, 5] })
    if (z >= 2) k.decal(at.x, at.y + 6, { kind: 'scorch', look, r: 5 + z * 3, ms: 900 })
  } else if (look === 'frost') {
    for (let i = 0; i < 2 + z * 2; i++) {
      const a = rnd(0, Math.PI * 2), d = rnd(8, 12 + z * 4)
      k.show('shard', at.x, at.y, { look, angle: deg(a), dx: Math.cos(a) * d, dy: Math.sin(a) * d * 0.7, ms: 200 + rnd(0, 120), fade: 90, scale: z === 3 ? 1 : 0.75 })
    }
    k.spray(at.x, at.y, { look, n: 3 + z * 2, speed: [30, 80], gravity: 240, life: [240, 440], size: [1, 3], floor: 8 })
    if (z >= 2) k.decal(at.x, at.y + 6, { kind: 'frost', look, r: 6 + z * 3, ms: 1000 })
  } else if (look === 'storm') {
    for (let i = 0; i < 2 + z; i++) {
      const a = rnd(0, Math.PI * 2), d = rnd(8, 10 + z * 4)
      k.bolt(at, { x: at.x + Math.cos(a) * d, y: at.y + Math.sin(a) * d * 0.8 }, { look, forks: 0, ms: 130, w: 1, jag: 3, delay: i * 18 })
    }
    k.spark(at.x, at.y, { look, size: z === 3 ? 17 : 13, n: 0 })
  } else {
    k.circle(at.x, at.y, { pattern: 'arcane', r: 6 + z * 3, look, upright: true, ms: 90, draw: 70, letters: z })
    k.spray(at.x, at.y, { look, n: 3 + z * 2, speed: [30, 90], life: [180, 360], drag: 3 })
  }
}

export const SPELL: Hand = {
  // a circle drawn under the feet in the element's own figure, letters let go of its rim, what it draws on rising
  tell(s: Stage, o: Gather) {
    const k = s.kit
    const look = o.look ?? s.look
    const p = o.at === 'from' ? s.ground : s.feet
    const r = Math.max(18, (o.r ?? 14) + 6)
    k.circle(p.x, p.y, { pattern: o.sigil && o.sigil !== 'summon' ? o.sigil : circleOf(look), r, look, ms: Math.max(300, (o.ms ?? 520) - 170), draw: 150 })
    k.spray(p.x, p.y - 4, { look, n: o.motes ?? 6, angle: [-Math.PI * 0.8, -Math.PI * 0.2], speed: [14, 40], gravity: -40, life: [300, 560], spread: r * 0.7, flat: true })
    if (o.tint !== false) k.tint(s.c.who, k.look(look).light, 70)
    if (o.sound !== false) k.sfx(o.sound ?? k.look(look).sound, o.volume ?? 0.3)
  },
  // what is loosed comes out of a circle stood in the air before the hand
  shot(s: Stage, from: P, to: P, o: ShotOpts) {
    const k = s.kit
    const look = o.look ?? s.look
    // (cast away from who looks, the circle stands beyond the caster: behind its body, not over its head)
    const away = to.y < from.y - 4
    k.circle(from.x, from.y, { pattern: circleOf(look), r: 8, look, upright: true, ms: 110, draw: 80, delay: Math.max(0, (o.delay ?? 0) - 90), letters: 0, ...(away && { depth: standing(s.me.y) - 2 }) })
    k.shot(from, to, { ...o, glow: o.glow ?? 9 })
  },
  mark(s: Stage, at: P, o: Pow) {
    const k = s.kit
    const z = size(o)
    const look = o.look ?? s.look
    matter(s, at, look, z)
    if (z >= 2) k.ring(at.x, at.y + 5, { look, r: 7 + z * 4, ms: 240 })
    k.shake([0.6, 1.5, 3][z - 1])
    if (z === 3) k.stop(50)
    if (o.sound !== false) k.sfx(o.sound ?? 'hit', z === 1 ? 0.24 : 0.36, z === 3 ? 0.8 : 1)
  },
  // what a spell mends: a small circle under the mended one, letters of it going up through them
  mend(s: Stage, feet: P, at: P, who: string | undefined) {
    // (the bird's ashes come home at the end of its flight: that show draws its own)
    if (s.c.skill === 'phoenix-flight') return
    const k = s.kit
    k.circle(feet.x, feet.y, { pattern: circleOf(s.look), r: 11, look: s.look, draw: 90, ms: 180, letters: 3 })
    k.spray(at.x, at.y + 5, { look: s.look, n: 6, angle: [-Math.PI * 0.7, -Math.PI * 0.3], speed: [16, 42], gravity: -40, life: [320, 600], spread: 6 })
    k.tint(who, k.look(s.look).light, 90)
    k.sfx('heal', 0.2, 1.2)
  },
}

// ====================================================================== the assassin: the dark, and two hairs crossed

/** What rises off one struck by the dead's arts, a poison, a hex, hell's fire: a path's own sign. */
const SOUL: Record<string, string> = { necro: 'skull', styx: 'skull', poison: 'drop', hell: 'thorn', hex: 'rune' }

/** Two hairs crossed on one struck, the second a beat after the first; then what falls from them, and a stain. */
export const crossCut = (s: Stage, at: P, o: { look?: string; size?: 1 | 2 | 3; delay?: number } = {}): void => {
  const k = s.kit
  const z = o.size ?? 1
  const ink = (o.look ?? s.look) === 'blood' ? 'gore' : 'umbra'
  const len = [14, 20, 28][z - 1]
  const d0 = rnd(28, 52) * pick([-1, 1])
  const t = o.delay ?? 0
  k.cut(at.x, at.y, { dir: d0, len, look: ink, hold: 90, delay: t })
  k.cut(at.x, at.y, { dir: -d0, len, look: ink, hold: 50, delay: t + 50 })
  s.after(t + 150, () => {
    k.spray(at.x, at.y, { look: 'gore', n: 3 + z * 3, speed: [30, 90], gravity: 300, life: [240, 440], ramp: [2, 3, 4, 5], floor: 8 })
    if (z >= 2) k.decal(at.x, at.y + 7, { kind: 'stain', look: 'umbra', r: 4 + z * 3, ms: 1100 })
  })
}

/** A show's own way of drawing what its cast drinks back (set for its stage), in place of the hand's. */
export const shadeMend = new WeakMap<Stage, (feet: P, at: P, who: string | undefined) => void>()

export const SHADE: Hand = {
  // what a cast drinks back: no light — what was taken drawn in to the body out of the dark about it, the body cold a moment
  mend(s: Stage, feet: P, at: P, who: string | undefined) {
    const own = shadeMend.get(s)
    if (own) return own(feet, at, who)
    const k = s.kit
    const look = SOUL[s.look] ? s.look : 'gore'
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + rnd(-0.3, 0.3), d = rnd(13, 19)
      k.shot({ x: at.x + Math.cos(a) * d, y: at.y + Math.sin(a) * d * 0.7 }, at, { art: 'needle', look, ms: rnd(150, 220), delay: i * 14, scale: 0.5 })
    }
    k.puff(feet.x, feet.y - 1, { look: 'umbra', tones: [3, 4, 5], r: 5, n: 2, spread: 4, rise: 3, ms: 300 })
    s.after(170, () => (k.tint(who, k.look(look).light, 60), k.sfx('heal2', 0.14, 1.3)))
  },
  // no light: the body goes dark a moment, its shade left a step behind it, smoke at the heel
  tell(s: Stage, o: Gather) {
    const k = s.kit
    const look = o.look ?? s.look
    const f = s.feet
    const [dx, dy] = s.dv
    const dark = k.look('umbra')
    k.tint(s.c.who, dark.deep, 90)
    k.ghost(s.c.who, { color: dark.dark, alpha: 0.55, dx: -dx * 7, dy: -dy * 7, ms: 260 })
    k.puff(f.x, f.y - 1, { look: 'umbra', tones: [3, 4, 5], r: 6, n: 3, spread: 6, rise: 4, ms: 380 })
    // (a Necromancer's, a Demonhunter's circle is theirs still: the dead's ring, the hex)
    if (o.sigil) k.sigil(f.x, f.y, { pattern: o.sigil, r: o.r ?? 14, look, ms: o.ms ?? 520 })
    if (SOUL[look]) k.spray(f.x, f.y - 2, { look, n: o.motes ?? 6, angle: [-Math.PI * 0.8, -Math.PI * 0.2], speed: [14, 40], gravity: -30, life: [300, 560], spread: 8, flat: true })
    if (o.sound !== false) k.sfx(o.sound ?? k.look(look).sound, (o.volume ?? 0.3) * 0.7)
  },
  mark(s: Stage, at: P, o: Pow) {
    const k = s.kit
    const z = size(o)
    const look = o.look ?? s.look
    const soul = SOUL[look]
    if (soul) {
      k.puff(at.x, at.y, { look, tones: [3, 4, 5], r: 5 + z, n: z, spread: 4, rise: 7, ms: 360 })
      k.show(soul, at.x, at.y - 3, { look, dy: -(9 + z * 3), ms: 360 + z * 60, fade: 180, scale: z === 3 ? 1.5 : 1 })
      k.spray(at.x, at.y, { look, n: 3 + z * 2, angle: [-Math.PI * 0.9, -Math.PI * 0.1], speed: [20, 60], gravity: -40, life: [300, 560] })
    } else crossCut(s, at, { look, size: z })
    // (quiet work: a touch does not shake the ground)
    if (z >= 2) k.shake(z === 2 ? 1 : 2.4)
    if (z === 3) k.stop(45)
    if (o.sound !== false) k.sfx(o.sound ?? (soul ? 'hit' : 'stab'), z === 1 ? 0.24 : 0.36, rnd(0.95, 1.1))
  },
}

// ====================================================================== the cleric: light let down

/** The light a cleric's look is of: an Avenger's black flame, an Inquisitor's last days, else grace. */
export const lightOf = (look: string): string => (look === 'penance' || look === 'doom' ? look : 'grace')

export const LIGHT: Hand = {
  // a halo over the head, light let down on the one who calls it (a flame at the feet, for the dark side of the cloth)
  tell(s: Stage, o: Gather) {
    const k = s.kit
    const lit = lightOf(o.look ?? s.look)
    const me = s.me, f = s.feet
    k.show('halo', me.x, me.y - 15, { look: lit, ms: Math.min(520, o.ms ?? 420), scale: 0.6, grow: 1.7, fade: 160 })
    if (lit === 'grace') k.shaft(f.x, f.y + 1, { look: lit, w: 11, h: 84, ms: 170 })
    else k.flame(f.x, f.y + 1, { look: lit, h: 12, n: 3, spread: 6, ms: 380 })
    k.spray(f.x, f.y - 2, { look: lit, n: o.motes ?? 5, angle: [-Math.PI * 0.7, -Math.PI * 0.3], speed: [12, 34], gravity: -30, life: [320, 600], spread: 7, flat: true, ramp: [1, 2, 2, 3] })
    if (o.sigil) k.decal(f.x, f.y, { kind: 'hallow', look: lit, r: Math.max(14, o.r ?? 14), ms: o.ms ?? 520 })
    if (o.sound !== false) k.sfx(o.sound ?? 'shimmer', o.volume ?? 0.28)
  },
  // a star of four points on the struck, a thread of light down onto it, motes going up; the ground under it made holy
  mark(s: Stage, at: P, o: Pow) {
    const k = s.kit
    const z = size(o)
    const lit = lightOf(o.look ?? s.look)
    k.show('glint', at.x, at.y - 2, { look: lit, ms: 200 + z * 40, scale: 0.6 + z * 0.2, grow: 1.6, turn: 45, fade: 110 })
    if (lit === 'grace') k.shaft(at.x, at.y + 6, { look: lit, w: [7, 11, 17][z - 1], h: [48, 76, 116][z - 1], ms: 120 + z * 30, depth: AIR - 2 })
    else k.flame(at.x, at.y + 6, { look: lit, h: 10 + z * 4, n: z + 1, spread: 3 + z * 2, ms: 260 + z * 60 })
    k.spray(at.x, at.y, { look: lit, n: 3 + z * 2, angle: [-Math.PI * 0.85, -Math.PI * 0.15], speed: [20, 60], gravity: -50, life: [280, 520], ramp: [1, 2, 2, 3] })
    if (z >= 2) k.decal(at.x, at.y + 6, { kind: 'hallow', look: lit, r: 5 + z * 4, ms: 700 })
    k.shake([0.5, 1.4, 2.8][z - 1])
    if (z === 3) k.stop(50)
    if (o.sound !== false) k.sfx(o.sound ?? 'hit', z === 1 ? 0.24 : 0.36, z === 3 ? 0.8 : 1)
  },
  // what a cast mends (a blow drunk back, its own made whole): a small halo let down over the head and a hair of light
  // onto them, motes lifted off — or, on the dark side of the cloth, what was spilt drawn back up into the one it mends
  mend(s: Stage, feet: P, at: P, who: string | undefined) {
    if (selfMended.has(s)) return
    const k = s.kit
    const lit = lightOf(s.look)
    if (lit === 'grace') {
      k.show('halo', at.x, at.y - 22, { look: lit, dy: 8, ms: 440, fade: 200, ease: 'Cubic.easeOut' })
      k.shaft(feet.x, feet.y + 1, { look: lit, w: 7, h: 48, ms: 150, motes: 2, pool: false })
      k.spray(at.x, at.y + 3, { look: lit, n: 5, angle: [-Math.PI * 0.75, -Math.PI * 0.25], speed: [14, 40], gravity: -36, life: [340, 620], spread: 6, ramp: [1, 2, 2, 3] })
      k.tint(who, 0xfff0a8, 60)
      k.sfx('heal', 0.2, 1.25)
    } else {
      for (let i = 0; i < 4; i++) k.shot({ x: at.x + rnd(-10, 10), y: feet.y + rnd(-1, 3) }, { x: at.x + rnd(-2, 2), y: at.y - 2 }, { art: 'drop', look: 'blood', ms: rnd(200, 320), delay: i * 35, ease: 'Quad.easeIn' })
      k.show('glint', at.x, at.y - 2, { look: lit, ms: 220, scale: 0.6, grow: 1.5, turn: 45, fade: 110, delay: 240 })
      k.tint(who, 0xd8222e, 60)
      k.sfx('spirit', 0.16, 1.2)
    }
  },
}

/** A cast whose show draws its own mending (a prayer, a psalm): the cleric's hand leaves its small one out for it. */
export const selfMended = new WeakSet<Stage>()
