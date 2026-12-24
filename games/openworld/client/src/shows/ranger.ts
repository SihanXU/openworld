// The ranger's shows (docs/skill-shows.md §5): the bow's own — shafts with weight, a sky that answers, beasts that
// come running — and each path's: the Hunter's traps and pack (earth, thorn, beast), the Sharpshooter's one true line
// (steel, then the war-gold of the last shot), the Skirmisher's wind and feathers.

import { AIR, all, aura, dash, fall, gather, lay, loose, wave, type Show } from '@openworld/runtime/src/render/fx/shows.ts'
import { T, at, drawn, drift, gust, lastLand, onHits, rnd, runIn, skyward, stuck } from './parts.ts'

const PI = Math.PI

export const RANGER: Record<string, Show> = {
  // ------------------------------------------------------------------ the bow

  /** Three shafts side by side, loosed as one: the string's snap, three white lines, three small bursts. */
  multishot: all(
    drawn(80, 5),
    loose({ wind: 80, stagger: 18, trail: 5, streak: 1, speed: 0.6, recoil: 2.5, muzzle: true, pow: { size: 1, sound: 'hit2' } }),
    at(80, (s) => s.kit.ring(s.feet.x, s.feet.y, { look: 'wind', r: 9, ms: 180 })),
    onHits((s, p) => drift(s, p, 2)),
  ),

  /** Five through everything, and two more flights behind them that only the eye counts: a wall of shafts, the dust of their passing. */
  'arrow-storm': all(
    drawn(120, 10),
    at(120, (s) => (s.kit.ring(s.feet.x, s.feet.y, { look: 'wind', r: 20, ms: 260 }), s.kit.shake(1.4), s.kit.sfx('wind', 0.35))),
    loose({ wind: 120, stagger: 12, trail: 4, streak: 2, speed: 0.66, recoil: 3.5, muzzle: true, pow: { size: 2, sound: 'hit2' } }),
    loose({ wind: 190, stagger: 12, trail: 6, speed: 0.66, pow: false, swing: false, sound: false }),
    loose({ wind: 260, stagger: 12, trail: 6, streak: 1, speed: 0.66, pow: false, swing: false, sound: 'launch' }),
    (s) => {
      // the ground along each row, kicked up as they pass
      for (const l of s.c.lines ?? []) for (let i = 1; i <= l.len; i += 2) s.after(120 + i * 26, () => s.kit.puff((l.x + s.dv[0] * i) * T + 8, (l.y + s.dv[1] * i) * T + 12, { look: 'earth', r: 4, alpha: 0.8 }))
    },
    onHits((s, p) => drift(s, p, 2)),
  ),

  /** One heavy shaft drawn long: a light at the bow, a line through every body in the row, each opened as it goes. */
  'piercing-arrow': all(
    drawn(140, 8),
    loose({ wind: 140, art: 'bolt', trail: 3, streak: 3, speed: 0.85, glow: 9, recoil: 3.5, muzzle: true, pow: { size: 2, sound: 'stab' } }),
    onHits((s, p) => s.kit.spray(p.x, p.y, { look: 'wind', n: 6, angle: [s.deg * (PI / 180) - 0.4, s.deg * (PI / 180) + 0.4], speed: [60, 150], life: [160, 320], drag: 3 })),
  ),

  /** A blunt head: where it lands the air rings twice and the struck one sees stars. */
  'concussive-shot': all(
    loose({ art: 'broadhead', speed: 0.5, trail: 5, recoil: 2, pow: { size: 2, look: 'war', sound: 'thud' } }),
    onHits((s, p) => {
      s.kit.ring(p.x, p.y, { look: 'war', r: 13, air: true, ms: 240 })
      s.kit.ring(p.x, p.y, { look: 'war', r: 20, air: true, ms: 330, delay: 70 })
      for (let i = 0; i < 3; i++) s.kit.show('star', p.x + Math.cos((i / 3) * PI * 2) * 7, p.y - 12 + Math.sin((i / 3) * PI * 2) * 3, { look: 'war', ms: 700, dx: rnd(-3, 3), dy: -3, turn: 180, fade: 250, delay: 60 })
    }),
  ),

  /** A leap back and a shaft loosed from the top of it. */
  'leap-shot': all(
    (s) => s.kit.puff(s.cell(s.c).x, s.cell(s.c).y + 5, { look: 'earth', n: 3, spread: 6, r: 5 }),
    dash({ how: 'leap', ms: 210, arc: 13, hits: false, sound: 'jump' }),
    loose({ wind: 105, fan: true, trail: 5, streak: 1, speed: 0.6, muzzle: true, pow: { size: 2, sound: 'hit2' } }),
    at(210, (s) => (s.kit.puff(s.feet.x, s.feet.y, { look: 'earth', n: 2, spread: 5, r: 4 }), s.kit.shake(0.6))),
  ),

  /** A longer leap, the ground left churned where one stood, and a shaft that mires what it strikes. */
  disengage: all(
    (s) => {
      const p = s.cell(s.c)
      s.kit.ring(p.x, p.y + 4, { look: 'earth', r: 13, ms: 260 })
      s.kit.puff(p.x, p.y + 3, { look: 'earth', n: 6, spread: 10, r: 6, rise: 8 })
      s.kit.decal(p.x, p.y + 4, { look: 'earth', kind: 'pool', r: 9, ms: 900 })
      s.kit.spray(p.x, p.y + 4, { look: 'earth', n: 10, angle: [-PI, 0], speed: [30, 90], gravity: 260, life: [260, 480], floor: 3 })
    },
    dash({ how: 'leap', ms: 250, arc: 18, hits: false, sound: 'jump' }),
    loose({ wind: 125, fan: true, trail: 5, streak: 1, speed: 0.6, muzzle: true, pow: { size: 2, look: 'earth', sound: 'hit2' } }),
    onHits((s, p) => (s.kit.puff(p.x, p.y + 5, { look: 'earth', n: 3, spread: 6, r: 5 }), s.kit.decal(p.x, p.y + 7, { look: 'earth', kind: 'pool', r: 7, ms: 700 }))),
    at(250, (s) => s.kit.puff(s.feet.x, s.feet.y, { look: 'earth', n: 2, spread: 5, r: 4 })),
  ),

  /** The eye opened: a sight closes on the caster, the far things come near. */
  'hawk-eye': (s) => {
    const k = s.kit
    k.ring(s.feet.x, s.feet.y, { look: 'wind', r: 20, ms: 300, inward: true })
    k.sigil(s.feet.x, s.feet.y, { pattern: 'hunt', r: 13, look: 'wind', ms: 700, delay: 200 })
    k.show('eye', s.me.x, s.me.y - 17, { look: 'war', ms: 800, dy: -3, fade: 260, delay: 120 })
    k.show('reticle', s.me.x, s.me.y - 17, { look: 'wind', ms: 520, scale: 2, grow: 0.5, fade: 120, turn: 90 })
    drawn(260, 8, 'wind')(s)
    k.tint(s.c.who, 0xd8fff0, 80)
    k.sfx('shimmer', 0.3)
  },

  /** Three shafts at the sky; where they will come down the ground is marked; then they come, volley after volley, and stand where they fell. */
  'arrow-rain': all(skyward(3), (s) => s.c.at && s.kit.sigil(s.cell(s.c.at).x, s.cell(s.c.at).y, { pattern: 'hunt', r: 24, look: 'wind', ms: 2600 })),
  'arrow-rain:volley': all(
    fall({ art: 'arrow', n: 11, slant: 16, height: 124, ms: 120, over: 420, trail: true, pow: { size: 1, sound: 'hit2' }, onGround: (s, p) => (stuck(s, p), s.kit.puff(p.x, p.y + 3, { look: 'earth', r: 3, alpha: 0.8 })) }),
    (s) => s.kit.shake(0.8),
  ),

  /** One flight, all at once: the sky goes dark with it for a breath. */
  volley: all(skyward(5, 'arrow', undefined, 22), (s) => s.c.at && s.kit.sigil(s.cell(s.c.at).x, s.cell(s.c.at).y, { pattern: 'hunt', r: 24, look: 'wind', ms: 900 })),
  'volley:volley': all(
    fall({ art: 'arrow', n: 16, slant: 12, height: 130, ms: 110, wind: 160, over: 150, trail: true, pow: { size: 2, sound: 'hit2' }, onGround: (s, p) => stuck(s, p) }),
    at(270, (s) => (s.kit.shake(2), s.c.at && s.kit.ring(s.cell(s.c.at).x, s.cell(s.c.at).y, { look: 'wind', r: 26, ms: 300 }))),
  ),

  // ------------------------------------------------------------------ the Hunter

  /** A whistle; the hound comes out of the brush at a run. */
  'call-the-hound': (s) => {
    const k = s.kit
    k.show('note', s.me.x + 5, s.me.y - 14, { look: 'beast', ms: 600, dy: -8, dx: 4, fade: 220 })
    k.sfx('bird', 0.25, 1.4)
    k.swing(s.c.who, s.c.dir)
    ;(s.c.made ?? []).forEach((m, i) => {
      runIn(s, m.id, m, 160 + i * 120, i % 2 ? 1 : -1, 'beast')
      s.after(390 + i * 120, () => (k.sfx('dog', 0.4), k.show('paw', m.x * T + 8, m.y * T + 13, { look: 'beast', ms: 900, fade: 400, depth: -43, alpha: 0.8 })))
    })
  },

  /** A howl that goes out in rings; the pack answers from three sides. */
  'the-pack': (s) => {
    const k = s.kit
    for (let i = 0; i < 3; i++) k.ring(s.feet.x, s.feet.y, { look: 'thorn', r: 14 + i * 9, ms: 420, delay: i * 110 })
    k.show('note', s.me.x, s.me.y - 16, { look: 'thorn', ms: 700, dy: -9, fade: 240, scale: 1 })
    k.sfx('howl', 0.4, 0.7)
    k.tint(s.c.who, 0xb8e87a, 80)
    ;(s.c.made ?? []).forEach((m, i) => {
      runIn(s, m.id, m, 220 + i * 130, [-1, 1, -1][i % 3], 'thorn')
      s.after(450 + i * 130, () => (k.sfx('dog', 0.3, 0.8 + i * 0.1), k.ring(m.x * T + 8, m.y * T + 13, { look: 'thorn', r: 9, ms: 220 })))
    })
  },

  /** The word given: the beast is on the foe in one bound, and its claws open three lines. */
  sic: (s) => {
    const k = s.kit
    k.show('paw', s.me.x + s.dv[0] * 8, s.me.y - 12, { look: 'blood', ms: 360, dy: -5, fade: 160 })
    k.sfx('dog', 0.36, 1.15)
    ;(s.c.moves ?? []).forEach((m, i) => k.fly(m.id, { x: m.x * T + T / 2, y: (m.y + 1) * T }, { ms: 140, delay: i * 70, arc: 9, trail: 'beast' }))
    s.hits().forEach((h, i) => {
      const t = 140 + i * 70
      s.land(h, t, { size: 2, look: 'blood', sound: 'slash3' })
      s.after(t, () => {
        const p = s.hitP(h)
        k.show('claw', p.x, p.y, { look: 'blood', ms: 260, fade: 140, scale: 1, grow: 1.25, angle: rnd(-25, 25) })
        k.spray(p.x, p.y, { look: 'blood', n: 9, speed: [40, 120], gravity: 260, life: [240, 460], floor: 8 })
      })
    })
  },

  /** A sight closes on the prey and stays over it. */
  'mark-prey': (s) => {
    const k = s.kit
    const a = s.c.at
    if (!a) return
    const p = k.chest(a.id, a.x, a.y)
    k.beam(s.me, p, { look: 'blood', w: 1, ms: 200 })
    k.show('reticle', p.x, p.y, { look: 'blood', ms: 320, scale: 3, grow: 1 / 3, turn: 135, fade: 60 })
    s.after(300, () => {
      k.show('reticle', p.x, p.y, { look: 'blood', ms: 900, fade: 400 })
      k.ring(p.x, p.y, { look: 'blood', r: 10, air: true, ms: 220 })
      k.sigil(p.x, p.y + 9, { pattern: 'hunt', r: 11, look: 'blood', ms: 1100 })
      k.sfx('shimmer', 0.3, 0.8)
    })
    s.landRest(300, 0, { size: 1, look: 'blood' })
  },
  /** (Lord of the Hunt: the prey felled, its mark leaps to the next.) */
  'lord-of-the-hunt:pass': (s) => {
    const k = s.kit
    const a = s.c.at
    if (!a) return
    const from = s.mid(s.c)
    const p = k.chest(a.id, a.x, a.y)
    k.ring(from.x, from.y, { look: 'blood', r: 12, air: true, ms: 240 })
    k.shot(from, p, { art: 'reticle', look: 'blood', ms: 240, arc: 14, spin: 30, trail: true })
    k.sfx('howl', 0.22, 1.3)
    s.landRest(240, 0, { size: 1, look: 'blood', sound: false })
    s.after(240, () => {
      k.show('reticle', p.x, p.y, { look: 'blood', ms: 800, fade: 360 })
      k.sigil(p.x, p.y + 9, { pattern: 'hunt', r: 11, look: 'blood', ms: 1000 })
      k.sfx('shimmer', 0.26, 0.8)
    })
  },

  /** A snare tossed to the cell ahead: it snaps shut on the ground. */
  'snare-trap': (s) => {
    const k = s.kit
    for (const m of s.c.made ?? []) {
      const p = s.cell(m)
      k.shot(s.me, p, { art: 'shackle', look: 'earth', ms: 190, arc: 12, spin: 24 })
      s.after(190, () => (k.sigil(p.x, p.y + 2, { pattern: 'trap', r: 8, look: 'earth', ms: 800 }), k.spark(p.x, p.y + 2, { look: 'steel', size: 11, n: 4 }), k.puff(p.x, p.y + 3, { look: 'earth', r: 4 }), k.sfx('stab', 0.3, 1.3)))
    }
    k.swing(s.c.who, s.c.dir)
  },

  /** Spikes driven up out of the ground one cell after another. */
  'spike-trap': all(
    gather({ ring: false, motes: 3, look: 'earth', sound: false }),
    lay({ look: 'earth', stagger: 70, spikes: true, sound: 'stab', onCell: (s, p, ms) => s.after(ms, () => (s.kit.puff(p.x, p.y + 4, { look: 'earth', n: 2, spread: 4, r: 4 }), s.kit.shake(0.7))) }),
  ),

  /** A net thrown high: it opens as it falls and what is under it is held. */
  'hunting-net': (s) => {
    const k = s.kit
    if (!s.c.at) return
    const p = s.cell(s.c.at)
    k.swing(s.c.who, s.c.dir)
    k.sfx('whoosh', 0.34)
    k.shot(s.me, { x: p.x, y: p.y - 6 }, { art: 'net', look: 'earth', ms: 260, arc: 26, spin: 14, scale: 0.6 })
  },
  'hunting-net:volley': (s) => {
    const k = s.kit
    const p = s.c.at ? s.cell(s.c.at) : s.cell(s.c)
    s.after(190, () => {
      k.show('net', p.x, p.y, { look: 'earth', ms: 700, scale: 1, grow: 5, fade: 300, depth: AIR, ease: 'Back.easeOut' })
      k.ring(p.x, p.y + 2, { look: 'earth', r: 26, ms: 300 })
      k.puff(p.x, p.y + 3, { look: 'earth', n: 5, spread: 16, r: 5 })
      k.sfx('thud', 0.34)
      k.shake(1.2)
    })
    s.landRest(230, 20, { size: 1, look: 'earth' })
  },

  /** Charges thrown out in a ring, each ticking where it lands. */
  'killing-field': (s) => {
    const k = s.kit
    const made = [...(s.c.made ?? [])].sort((a, b) => Math.atan2(a.y - s.c.y, a.x - s.c.x) - Math.atan2(b.y - s.c.y, b.x - s.c.x))
    k.swing(s.c.who, s.c.dir)
    made.forEach((m, i) => {
      const p = s.cell(m)
      k.shot(s.me, p, { art: 'orb', look: 'fire', ms: 230, delay: i * 24, arc: 16, trail: 6 })
      s.after(230 + i * 24, () => (k.sigil(p.x, p.y + 2, { pattern: 'trap', r: 7, look: 'fire', ms: 900 }), k.spark(p.x, p.y + 1, { look: 'fire', size: 11, n: 3 }), i % 3 === 0 && k.sfx('stab', 0.22, 1.5)))
    })
    s.after(230 + made.length * 24, () => (k.ring(s.feet.x, s.feet.y, { look: 'fire', r: 40, ms: 420 }), k.sfx('fire', 0.3)))
  },

  /** Dawn Flight: every bird in the wood goes up at once, out through the foes, and the light of morning with them. */
  'dawn-flight': (s) => {
    const k = s.kit
    const me = s.me
    const r = ((s.c.range ?? 4) + 0.5) * T
    k.dim(0.22, 420, 0x1a2a10)
    k.glow(me.x, me.y, { look: 'war', r: 46, ms: 520, alpha: 0.7, grow: 2 })
    k.sigil(s.feet.x, s.feet.y, { pattern: 'hunt', r: 26, look: 'thorn', ms: 900 })
    k.sfx('wings', 0.5)
    k.sfx('bird', 0.3, 1.2)
    k.hop(s.c.who, 5, 260)
    const n = 22
    for (let i = 0; i < n; i++) {
      const a = (i / n) * PI * 2 + rnd(-0.12, 0.12)
      const d = r * rnd(0.85, 1.25)
      const to = { x: me.x + Math.cos(a) * d, y: me.y + Math.sin(a) * d * 0.8 - 14 }
      k.shot({ x: me.x + Math.cos(a) * 6, y: me.y + Math.sin(a) * 4 }, to, { art: 'bird', look: i % 3 ? 'thorn' : 'war', ms: rnd(300, 440), delay: i * 9, trail: i % 2 ? 7 : false, ease: 'Quad.easeOut', onArrive: () => i % 3 === 0 && drift(s, to, 1, 'feather', 'thorn', 2) })
    }
    for (let i = 0; i < 3; i++) k.ring(s.feet.x, s.feet.y, { look: i === 1 ? 'war' : 'thorn', r: Math.round(r * (0.5 + i * 0.25)), ms: 380, delay: 60 + i * 70 })
    for (const h of s.hits()) s.land(h, 90 + Math.hypot(s.hitP(h).x - me.x, s.hitP(h).y - me.y) / 0.34, { size: 2, look: 'thorn', sound: 'hit2' })
    onHits((st, p) => (drift(st, p, 3, 'feather', 'thorn'), st.kit.show('reticle', p.x, p.y, { look: 'thorn', ms: 700, fade: 300, delay: 40 })))(s)
    s.after(120, () => k.shake(2))
  },

  // ------------------------------------------------------------------ the Sharpshooter

  /** A line of sight, held a breath; then the shot is simply there. */
  deadeye: all(
    (s) => {
      const l = s.c.lines?.[0]
      if (l) s.kit.beam(s.me, { x: s.me.x + s.dv[0] * l.len * T, y: s.me.y + s.dv[1] * l.len * T }, { look: 'blood', w: 1, ms: 170 })
    },
    drawn(130, 7, 'steel'),
    loose({ wind: 130, art: 'broadhead', trail: 3, streak: 2, speed: 1.1, recoil: 4, muzzle: true, sound: 'launch', pow: { size: 3, look: 'steel', sound: 'stab' } }),
    onHits((s, p) => (s.kit.spray(p.x, p.y, { look: 'steel', n: 10, angle: [s.deg * (PI / 180) - 0.5, s.deg * (PI / 180) + 0.5], speed: [80, 190], life: [180, 360], drag: 3 }), s.kit.recoil(s.c.hits![0].id, s.dv[0] * 4, s.dv[1] * 4))),
  ),

  /** The red line first, through every heart in the row; then the shaft along it. */
  heartseeker: all(
    (s) => {
      const l = s.c.lines?.[0]
      if (l) s.kit.beam(s.me, { x: s.me.x + s.dv[0] * l.len * T, y: s.me.y + s.dv[1] * l.len * T }, { look: 'blood', w: 1, ms: 240 })
    },
    drawn(170, 8, 'blood'),
    loose({ wind: 170, art: 'bolt', look: 'blood', trail: 3, streak: 3, speed: 1.2, glow: 8, recoil: 4, muzzle: true, pow: { size: 2, look: 'blood', sound: 'stab' } }),
    onHits((s, p) => {
      s.kit.spray(p.x, p.y, { look: 'blood', n: 12, angle: [s.deg * (PI / 180) - 0.45, s.deg * (PI / 180) + 0.45], speed: [70, 200], gravity: 120, life: [220, 440], drag: 2.4 })
      s.kit.show('reticle', p.x, p.y, { look: 'blood', ms: 240, scale: 1.6, grow: 0.6, fade: 100 })
    }),
  ),

  /** The breath held: the world goes quiet round the archer. */
  'hold-breath': (s) => {
    const k = s.kit
    k.dim(0.3, 380, 0x0a1018)
    k.ring(s.feet.x, s.feet.y, { look: 'steel', r: 26, ms: 420, inward: true })
    k.ring(s.feet.x, s.feet.y, { look: 'steel', r: 16, ms: 360, inward: true, delay: 120 })
    drawn(380, 12, 'steel')(s)
    s.after(380, () => (k.tint(s.c.who, 0xffffff, 100), k.show('reticle', s.me.x, s.me.y - 17, { look: 'steel', ms: 600, fade: 260 }), k.sfx('shimmer', 0.3, 0.7)))
  },

  /** One Shot, One Kill: the world dims, the bow gathers everything, and a line of gold is drawn through the mark. */
  'one-shot': (s) => {
    const k = s.kit
    const l = s.c.lines?.[0]
    if (!l) return
    const [dx, dy] = s.dv
    const hand = { x: s.me.x + dx * 7, y: s.me.y + dy * 7 }
    const end = { x: s.me.x + dx * l.len * T, y: s.me.y + dy * l.len * T }
    const WIND = 420
    k.dim(0.55, WIND + 260)
    k.sigil(s.feet.x, s.feet.y, { pattern: 'hunt', r: 24, look: 'war', ms: WIND + 500 })
    k.beam(s.me, end, { look: 'blood', w: 1, ms: WIND })
    drawn(WIND, 22, 'war')(s)
    k.glow(hand.x, hand.y, { look: 'war', r: 6, ms: WIND, alpha: 0.9, grow: 3.4 })
    for (let i = 0; i < 3; i++) k.ring(s.feet.x, s.feet.y, { look: 'war', r: 30 - i * 7, ms: 300, inward: true, delay: i * 110 })
    k.sfx('charge', 0.45)
    k.recoil(s.c.who, -dx * 2, -dy * 2)
    const far = Math.hypot(end.x - hand.x, end.y - hand.y)
    const fly = far / 2.2
    s.after(WIND, () => {
      k.swing(s.c.who, s.c.dir)
      k.recoil(s.c.who, -dx * 7, -dy * 7)
      k.flash(0xfff6d0, 0.16, 160)
      k.shake(4, 260)
      k.sfx('blast', 0.5)
      k.sfx('launch', 0.4, 0.7)
      k.spark(hand.x, hand.y, { look: 'war', size: 23, n: 14 })
      k.ring(s.feet.x, s.feet.y, { look: 'war', r: 30, ms: 320 })
      k.puff(s.feet.x - dx * 6, s.feet.y - dy * 6, { look: 'earth', n: 5, spread: 10, r: 6 })
      k.shot(hand, end, { art: 'bolt', look: 'war', ms: fly, scale: 2, glow: 20, trail: 2 })
      k.beam(hand, end, { look: 'war', w: 9, ms: 420, delay: fly * 0.4 })
      k.beam(hand, end, { look: 'steel', w: 2, ms: 700, delay: fly * 0.4 })
    })
    s.hits().forEach((h) => {
      const t = WIND + Math.min(fly, Math.hypot(s.hitP(h).x - hand.x, s.hitP(h).y - hand.y) / 2.2)
      s.land(h, t, { bare: true })
      s.after(t, () => {
        const p = s.hitP(h)
        k.flash(0xffffff, 0.18, 200)
        k.stop(110)
        k.shake(5, 360)
        k.spark(p.x, p.y, { look: 'war', size: 31, n: 22 })
        k.glow(p.x, p.y, { look: 'war', r: 44, ms: 380, alpha: 1, grow: 2 })
        for (let i = 0; i < 3; i++) k.ring(p.x, p.y + 5, { look: 'war', r: 16 + i * 12, ms: 320 + i * 60, delay: i * 60 })
        k.ring(p.x, p.y, { look: 'steel', r: 22, air: true, ms: 300 })
        k.spray(p.x, p.y, { look: 'war', n: 26, angle: [s.deg * (PI / 180) - 0.7, s.deg * (PI / 180) + 0.7], speed: [120, 320], life: [260, 620], drag: 2.2, size: [1, 3] })
        k.decal(p.x, p.y + 6, { look: 'earth', kind: 'crack', r: 16, ms: 1800 })
        k.puff(p.x, p.y + 4, { look: 'earth', n: 6, spread: 14, r: 7, rise: 12, ms: 620, delay: 80 })
        k.recoil(s.c.hits![h].id, dx * 7, dy * 7)
        k.sfx('boom2', 0.55)
      })
    })
  },

  /** The shaft goes through and into the ground behind: the struck one is nailed where it stands. */
  'pinning-shot': all(
    loose({ art: 'spear', look: 'steel', speed: 0.7, trail: 4, streak: 1, recoil: 2.5, muzzle: true, pow: { size: 2, look: 'steel', sound: 'stab' } }),
    onHits((s, p) => {
      s.kit.show('spear', p.x - 3, p.y + 1, { look: 'steel', angle: 64, ms: 1200, fade: 400, scale: 1 })
      s.kit.sigil(p.x, p.y + 9, { pattern: 'trap', r: 9, look: 'steel', ms: 1100 })
      s.kit.puff(p.x, p.y + 7, { look: 'earth', n: 2, spread: 5, r: 4 })
    }),
  ),

  /** The sight locked: four corners close on the mark from far off, and a line holds it. */
  'sight-lock': (s) => {
    const k = s.kit
    const a = s.c.at
    if (!a) return
    const p = k.chest(a.id, a.x, a.y)
    k.show('reticle', s.me.x, s.me.y - 17, { look: 'steel', ms: 300, fade: 120 })
    k.beam(s.me, p, { look: 'blood', w: 1, ms: 420 })
    k.show('reticle', p.x, p.y, { look: 'blood', ms: 380, scale: 4, grow: 0.25, turn: -180, fade: 60 })
    s.after(360, () => {
      k.show('reticle', p.x, p.y, { look: 'blood', ms: 1100, fade: 500 })
      k.ring(p.x, p.y, { look: 'blood', r: 12, air: true, ms: 240 })
      k.sfx('shimmer', 0.32, 1.3)
    })
    s.landRest(360, 0, { size: 1, look: 'blood' })
  },

  /** Sunpiercer: the shaft is lit like the sun it is named for, and the whole of its way burns gold behind it. */
  sunpiercer: (s) => {
    const k = s.kit
    const l = s.c.lines?.[0]
    if (!l) return
    const [dx, dy] = s.dv
    const hand = { x: s.me.x + dx * 7, y: s.me.y + dy * 7 }
    const end = { x: s.me.x + dx * l.len * T, y: s.me.y + dy * l.len * T }
    const WIND = 260
    k.dim(0.35, WIND + 300)
    k.pillar(s.feet.x, s.feet.y + 1, { look: 'war', w: 14, h: 120, from: 'ground', ms: WIND + 80 })
    drawn(WIND, 16, 'war')(s)
    k.sfx('charge', 0.4, 1.2)
    const fly = Math.hypot(end.x - hand.x, end.y - hand.y) / 1.5
    s.after(WIND, () => {
      k.swing(s.c.who, s.c.dir)
      k.recoil(s.c.who, -dx * 5, -dy * 5)
      k.flash(0xfff6d0, 0.16, 160)
      k.shake(3)
      k.sfx('fireball', 0.45)
      k.shot(hand, end, { art: 'bolt', look: 'war', ms: fly, scale: 2, glow: 26, trail: 2 })
      k.beam(hand, end, { look: 'war', w: 7, ms: 520, delay: fly * 0.35 })
      // its way left burning
      const n = Math.floor(Math.hypot(end.x - hand.x, end.y - hand.y) / 12)
      for (let i = 0; i < n; i++) {
        const q = { x: hand.x + ((end.x - hand.x) * i) / n, y: hand.y + ((end.y - hand.y) * i) / n }
        s.after((fly * i) / n, () => (k.flame(q.x, q.y + 6, { look: 'war', h: 10, ms: 420 }), i % 3 === 0 && k.puff(q.x, q.y + 4, { look: 'earth', r: 4, alpha: 0.7 })))
      }
    })
    s.hits().forEach((h) => {
      const t = WIND + Math.hypot(s.hitP(h).x - hand.x, s.hitP(h).y - hand.y) / 1.5
      s.land(h, t, { size: 3, look: 'war', sound: 'boom' })
      s.after(t, () => (k.pillar(s.hitP(h).x, s.hitP(h).y + 8, { look: 'war', w: 9, h: 90, from: 'ground', ms: 300 }), k.spray(s.hitP(h).x, s.hitP(h).y, { look: 'war', n: 12, speed: [60, 180], life: [240, 520] })))
    })
  },

  // ------------------------------------------------------------------ the Skirmisher

  /** Four in the time of one: the string never still. */
  'arrow-flurry': all(
    loose({ stagger: 62, trail: 5, streak: 1, speed: 0.62, recoil: 1.5, muzzle: true, pow: { size: 1, sound: 'hit2' } }),
    (s) => {
      // the last of them lands the hardest
      const last = s.hits()[s.hits().length - 1]
      if (last !== undefined) s.after(s.lands.get(last) ?? 0, () => (s.kit.ring(s.hitP(last).x, s.hitP(last).y, { look: 'wind', r: 12, air: true, ms: 220 }), s.kit.shake(1.6), drift(s, s.hitP(last), 4)))
    },
  ),

  /** A wind out of nowhere, across everything near: it is seen in what it carries. */
  crosswind: all(
    (s) => {
      const k = s.kit
      const r = ((s.c.range ?? 2) + 0.5) * T
      for (let i = 0; i < 14; i++) gust(s, { x: s.me.x + rnd(-r, r), y: s.me.y + rnd(-r, r) * 0.7 }, s.deg + 90 + rnd(-8, 8), rnd(18, 40), 'wind', i * 14)
      drift(s, s.me, 8, 'leaf', 'thorn', r * 0.7)
      drift(s, s.me, 5, 'feather', 'wind', r * 0.7)
      k.sfx('wind', 0.45)
    },
    wave({ rings: 2, speed: 0.4, sound: false, pow: { size: 1, look: 'wind', sound: false } }),
    onHits((s, p, h) => (s.kit.recoil(s.c.hits![h].id, (p.x - s.me.x) * 0.25, (p.y - s.me.y) * 0.25), s.kit.puff(p.x, p.y + 5, { look: 'earth', r: 4 }))),
  ),

  /** Ten Thousand Feathers: wings open at the archer's back, and the sky lets fall everything it was holding. */
  'falling-feathers': (s) => {
    const k = s.kit
    const me = s.me
    k.dim(0.3, 700, 0x08141a)
    k.hop(s.c.who, 9, 420)
    for (const side of [-1, 1]) k.show('wing', me.x + side * 9, me.y - 6, { look: 'wind', ms: 760, flipX: side > 0, scale: 0.6, grow: 2.2, fade: 300, dy: -4, ease: 'Back.easeOut', originX: side > 0 ? 0 : 1 })
    k.sigil(s.feet.x, s.feet.y, { pattern: 'hunt', r: ((s.c.radius ?? 2) + 0.6) * T, look: 'wind', ms: 3200 })
    for (let i = 0; i < 3; i++) k.ring(s.feet.x, s.feet.y, { look: 'wind', r: 18 + i * 12, ms: 380, delay: i * 80 })
    skyward(7, 'feather', 'wind', 26)(s)
    k.sfx('wings', 0.5)
    drift(s, me, 10, 'feather', 'wind', 26)
  },
  'falling-feathers:volley': all(
    fall({ art: 'feather', look: 'wind', n: 16, slant: 22, height: 128, ms: 150, over: 520, trail: true, pow: { size: 1, look: 'wind', sound: 'hit2' }, onGround: (s, p) => (stuck(s, p, 'feather', 'wind'), Math.random() < 0.4 && drift(s, p, 1, 'feather', 'wind', 3)) }),
    (s) => (s.kit.shake(0.9), (s.c.n ?? 0) % 2 === 0 && s.kit.sfx('wings', 0.22, 1.3)),
  ),

  /** Gone on the wind and come again four cells on: feathers where one was. */
  flit: all(
    (s) => drift(s, s.from, 6, 'feather', 'wind', 6),
    dash({ how: 'blink', sound: 'wind' }),
    (s) => {
      const p = s.c.path
      if (p && p.length > 1) s.kit.beam(s.mid(p[0]), s.mid(p[p.length - 1]), { look: 'wind', w: 3, ms: 260 })
    },
  ),

  /** Five feathered darts fanned from the hand, turning as they go; what they strike is bogged. */
  'flying-feathers': all(
    loose({ art: 'feather', look: 'wind', fan: true, stagger: 16, spin: 0, trail: 6, speed: 0.5, recoil: 2, pow: { size: 1, look: 'wind', sound: 'hit2' } }),
    at(0, (s) => s.kit.ring(s.feet.x, s.feet.y, { look: 'wind', r: 12, ms: 200 })),
    onHits((s, p) => (drift(s, p, 2), s.kit.puff(p.x, p.y + 5, { look: 'earth', r: 4 }), s.kit.decal(p.x, p.y + 7, { look: 'earth', kind: 'pool', r: 6, ms: 600 }))),
  ),

  /** Gale Dance: from foe to foe faster than the eye; only the wind's line between them and a cut at each. */
  'gale-dance': all(
    dash({ how: 'blink', ms: 85, look: 'wind', streak: 2, pow: { size: 2, look: 'wind', sound: 'slash2' }, sound: 'wind' }),
    (s) => {
      const p = s.c.path ?? []
      for (let i = 0; i + 1 < p.length; i++) s.kit.beam(s.mid(p[i]), s.mid(p[i + 1]), { look: 'wind', w: 2, ms: 300, delay: i * 85 })
    },
    onHits((s, p) => drift(s, p, 2)),
    (s) => s.after(lastLand(s) + 60, () => (s.kit.ring(s.feet.x, s.feet.y, { look: 'wind', r: 18, ms: 300 }), drift(s, s.me, 6))),
  ),

  /** A shaft that will not stop at one: it rings off each and goes on to the next. */
  ricochet: (s) => {
    const k = s.kit
    let from = { x: s.me.x + s.dv[0] * 7, y: s.me.y + s.dv[1] * 7 }
    let t = 0
    k.swing(s.c.who, s.c.dir)
    k.sfx('launch', 0.3)
    k.recoil(s.c.who, -s.dv[0] * 2, -s.dv[1] * 2)
    s.hits().forEach((h, i) => {
      const to = s.hitP(h)
      const ms = Math.max(50, Math.hypot(to.x - from.x, to.y - from.y) / 0.6)
      k.shot(from, to, { art: 'arrow', look: 'wind', ms, delay: t, trail: 5, spin: i ? 30 : 0 })
      k.beam(from, to, { look: 'wind', w: 1, ms: 220, delay: t + ms * 0.5 })
      t += ms
      s.land(h, t, { size: 2, look: 'steel', sound: 'hit3' })
      const when = t
      s.after(when, () => k.ring(to.x, to.y, { look: 'steel', r: 9, air: true, ms: 180 }))
      from = to
    })
  },

  /** Wings beaten once: a gust thrown down, the archer light on their feet. */
  wingbeat: (s) => {
    const k = s.kit
    const me = s.me
    for (const side of [-1, 1]) k.show('wing', me.x + side * 8, me.y - 5, { look: 'wind', ms: 520, flipX: side > 0, scale: 0.7, grow: 1.7, fade: 220, dy: 3, ease: 'Back.easeOut', originX: side > 0 ? 0 : 1 })
    k.hop(s.c.who, 7, 300)
    k.ring(s.feet.x, s.feet.y, { look: 'wind', r: 22, ms: 300, delay: 120 })
    s.after(120, () => (k.puff(s.feet.x, s.feet.y, { look: 'earth', n: 5, spread: 14, r: 5 }), drift(s, me, 7, 'feather', 'wind', 12), k.sfx('wings', 0.45)))
    aura({ sigil: '', ring: false, motes: 'up', look: 'wind', sound: false })(s)
  },
}
