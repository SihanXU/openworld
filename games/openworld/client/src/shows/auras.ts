// The skills' auras (docs/skill-shows.md §8): what a ward, a buff or a mark of this game's skills is drawn as on the one
// it lies on, for as long as it stays — by the skill's id, each in its profession's hand (hands.ts): a swordsman's
// stance is a glint kept on the edge and blood or the element running off it, never a ring; a ranger's is feathers and
// a sight; a mage's is its element's own matter turning round it; an assassin's is the dark; a cleric's is a halo.
// One with none here is drawn by its kind's (the runtime's AURA_DEFAULTS).

import { orbit, overhead, rising, type AuraShow, type AuraStage } from '@openworld/runtime/src/render/fx/auras.ts'
import { rnd } from './parts.ts'

// ---------------------------------------------------------------------- the swordsman: the edge

/** A stance held: a glint kept on the edge, lit again and again. */
const edge = (look = 'steel', every = 520): AuraShow => (a) =>
  a.every(every, () => {
    const m = a.chest
    a.kit.show('glint', m.x + rnd(3, 6), m.y + rnd(-3, 1), { look, ms: 240, scale: 0.45, grow: 1.7, turn: 45, fade: 120 })
  })

/** Blood let: drops running off the body, the more the deeper the pact. */
const bleeding = (every: number, flush = false): AuraShow => (a) => {
  a.every(every, () => {
    const m = a.chest
    a.kit.spray(m.x + rnd(-4, 4), m.y + rnd(-2, 3), { look: 'gore', n: 1, speed: [0, 8], gravity: 130, life: [320, 520], floor: 10 })
  })
  if (flush) a.every(1500, () => a.kit.tint(a.who, a.kit.look('gore').main, 70), true)
}

/** An element on the blade: its matter running off the edge, the edge lit in it again and again. */
const enchanted = (element: 'fire' | 'frost' | 'storm'): ((a: AuraStage) => void) => (a) => {
  const k = a.kit
  // (the hand the blade is in: a little to the side of the body's middle)
  const hand = () => ({ x: a.chest.x + 5, y: a.chest.y + 1 })
  a.every(460, () => k.show('glint', hand().x + rnd(-1, 2), hand().y - rnd(2, 8), { look: element, ms: 260, scale: 0.5, grow: 1.8, turn: 45, fade: 130 }))
  if (element === 'fire') a.every(120, () => k.spray(hand().x + rnd(-2, 2), hand().y - rnd(0, 8), { look: 'fire', n: 2, angle: [-Math.PI * 0.7, -Math.PI * 0.3], speed: [14, 34], gravity: -60, life: [300, 520], size: [2, 3] }))
  else if (element === 'frost') a.every(210, () => k.show('snow', hand().x + rnd(-6, 4), hand().y - rnd(2, 10), { look: 'frost', ms: 640, scale: 0.6, dy: 9, turn: 60, fade: 320 }))
  else a.every(190, () => k.show('zap', hand().x + rnd(-4, 4), hand().y - rnd(-2, 10), { look: 'storm', ms: 170, scale: 0.9, angle: rnd(0, 360), fade: 80 }))
}

// ---------------------------------------------------------------------- the ranger: the sight, the wing

/** A sight held steady over the head (a breath held): it does not bob. */
const sighted: AuraShow = (a) => overhead(a, 'reticle', { look: 'steel', up: 19, bob: 0 })

/** Wings of wind at the shoulders, beating. */
const winged: AuraShow = (a) => {
  const wings = [a.image('pinion', 'wind'), a.image('pinion', 'wind').setFlipX(true)]
  a.frame((t) => {
    const m = a.chest
    const beat = Math.sin(t / 110)
    wings.forEach((w, i) => w.setPosition(Math.round(m.x + (i ? 8 : -8)), Math.round(m.y - 4 - beat * 1.5)).setScale(0.6, 0.6 + beat * 0.14).setAlpha(0.8))
  })
  a.every(520, () => a.kit.spray(a.feet.x, a.feet.y - 6, { look: 'wind', n: 1, angle: [Math.PI * 0.9, Math.PI * 1.1], speed: [20, 40], life: [300, 500], flat: true }))
}

/** A mark kept on the prey: a sight on it, turning. */
const preyed = (look: string, big = false): AuraShow => (a) => {
  const img = a.image('reticle', look)
  a.frame((t) => {
    const m = a.chest
    img.setPosition(Math.round(m.x), Math.round(m.y - (big ? 2 : 17))).setAngle(big ? (t / 14) % 360 : 0).setScale(big ? 1.5 : 1)
  })
}

// ---------------------------------------------------------------------- the mage: the element's own matter

/** A ward of letters: runes turning round the warded. */
const lettered: AuraShow = (a) => {
  orbit(a, 'rune', 3, { look: 'arcane', r: 11, period: 2400 })
  a.every(800, () => a.kit.ring(a.feet.x, a.feet.y, { look: 'arcane', r: 10, ms: 800 }))
}
/** Plates of ice turning, rime let fall. */
const iced: AuraShow = (a) => {
  orbit(a, 'shard', 3, { look: 'frost', r: 11, period: 2000, tilt: true })
  a.every(420, () => a.kit.spray(a.chest.x + rnd(-8, 8), a.chest.y - 6, { look: 'frost', n: 1, speed: [0, 5], gravity: 22, life: [600, 900], drag: 1.4 }))
}
/** One's own body alight: flame licking up from the feet. */
const alight = (look = 'fire'): AuraShow => (a) =>
  a.every(170, () => a.kit.flame(a.feet.x + rnd(-6, 6), a.feet.y + 1, { look, n: 1, spread: 2, ms: 460, h: 13, depth: a.feet.y + (Math.random() < 0.5 ? 2 : -2) }))
/** A shroud of the storm: arcs across the body, a spark turning round it. */
const shrouded: AuraShow = (a) => {
  orbit(a, 'orb', 1, { look: 'storm', r: 10, period: 700 })
  a.every(170, () => a.kit.show('zap', a.chest.x + rnd(-8, 8), a.chest.y + rnd(-8, 6), { look: 'storm', ms: 170, scale: 1, angle: rnd(0, 360), fade: 80 }))
}

// ---------------------------------------------------------------------- the assassin: the dark

/** A body blurred: shades of it thrown off to either side. */
const blurred: AuraShow = (a) =>
  a.every(90, () => {
    const f = a.feet
    a.kit.ghost(a.who, { look: 'umbra', ms: 240, alpha: 0.4, at: { x: f.x + (Math.random() < 0.5 ? -1 : 1) * rnd(3, 7), y: f.y + 1 } })
  })
/** Blades of shadow turning round the dancer. */
const dancing: AuraShow = (a) => orbit(a, 'dagger', 2, { look: 'shadow', r: 11, period: 620, tilt: true })
/** A sign kept over a head, with something falling from it now and then. */
const signed = (art: string, look: string, drip = true): AuraShow => (a) => {
  overhead(a, art, { look })
  if (drip) a.every(560, () => a.kit.spray(a.chest.x, a.chest.y - 12, { look, n: 1, speed: [0, 6], gravity: 80, life: [300, 500] }))
}

// ---------------------------------------------------------------------- the cleric: the halo

/** A halo kept over the head, a mote of light let go now and then. */
const haloed = (look = 'grace', motes = true): AuraShow => (a) => {
  overhead(a, 'halo', { look, up: 19, bob: 0.8 })
  if (motes) rising(a, { look, every: 620 })
}
/** A shield of light kept turning round the warded, a halo's ring under it. */
const shielded: AuraShow = (a) => {
  orbit(a, 'shield', 2, { look: 'grace', r: 11, period: 2600 })
  a.every(900, () => a.kit.ring(a.feet.x, a.feet.y, { look: 'grace', r: 9, ms: 900 }))
}

export const SKILL_AURAS: Record<string, AuraShow> = {
  // the swordsman
  'focus-stance': edge(),
  'mirror-stance': edge('steel', 300),
  'sheath-cut': edge('steel', 260),
  deflect: edge('steel', 160),
  'blood-offering': bleeding(240),
  frenzy: bleeding(170),
  'sixth-suffering': bleeding(110, true),
  'flesh-for-blade': bleeding(200, true),
  'flame-enchant': enchanted('fire'),
  'frost-enchant': enchanted('frost'),
  'thunder-enchant': enchanted('storm'),
  'prism-enchant': (a) => (enchanted('fire')(a), enchanted('frost')(a), enchanted('storm')(a)),
  // the ranger
  'hold-breath': sighted,
  wingbeat: winged,
  'mark-prey': preyed('blood'),
  'sight-lock': preyed('blood', true),
  // the mage
  'mana-ward': lettered,
  'ice-barrier': iced,
  immolate: alight(),
  'thunder-shroud': shrouded,
  // the assassin
  blur: blurred,
  'shadow-dance': dancing,
  'hunt-call': signed('rune', 'hex', false),
  'death-mark': signed('skull', 'blood'),
  // (the scene draws a veiled body half seen: the dark at its heel is the assassin's)
  veil: (a) => a.every(280, () => a.kit.puff(a.feet.x + rnd(-5, 5), a.feet.y - 3, { look: 'umbra', r: 4, rise: 8, ms: 560, alpha: 0.75 })),
  // the cleric
  blessing: haloed(),
  renew: haloed('grace'),
  'divine-intervention': (a) => (haloed('grace', false)(a), shielded(a)),
  wrath: alight('penance'),
  'ward-of-light': shielded,
  aegis: shielded,
  'brand-heretic': signed('shackle', 'hex'),
  'last-judgement': signed('crown', 'doom'),
}
