// The shows of the skills anyone may learn (docs/skill-shows.md §5): a whirlwind, a cleave, the gale step, mending.

import { type Show } from '@openworld/runtime/src/render/fx/shows.ts'
import { T, gust, onHits, rnd } from './parts.ts'

const PI = Math.PI

export const GENERAL: Record<string, Show> = {
  /** One whole turn, the blade out: two crescents chasing each other round, the dust thrown off the ground under them. */
  whirlwind: (s) => {
    const k = s.kit
    const me = s.me
    const f = s.feet
    const start = s.deg - 90
    k.swing(s.c.who, s.c.dir)
    k.sfx('slash3', 0.4, 0.9)
    // the blade's way round: four quarter arcs, each begun as the last ends
    for (let i = 0; i < 4; i++) {
      k.slash(me.x, me.y + 2, { look: s.look, r: 22, span: 130, dir: start + i * 90, delay: i * 45, ms: 170 })
      s.after(i * 45, () => {
        const a = ((start + i * 90) * PI) / 180
        k.spray(f.x + Math.cos(a) * 16, f.y + Math.sin(a) * 10, { look: 'earth', n: 4, angle: [a - 0.5, a + 0.5], speed: [40, 100], gravity: 200, life: [220, 420], floor: 3 })
      })
    }
    k.ghost(s.c.who, { look: s.look, ms: 260, alpha: 0.5, dx: -3 })
    k.ghost(s.c.who, { look: s.look, ms: 260, alpha: 0.5, dx: 3, delay: 90 })
    k.ring(f.x, f.y, { look: 'earth', r: 26, ms: 320, delay: 60 })
    // each struck as the blade comes round to it
    for (const h of s.hits()) {
      const p = s.hitP(h)
      const turn = (((Math.atan2(p.y - me.y, p.x - me.x) * 180) / PI - start + 720) % 360) / 360
      s.land(h, 30 + turn * 180, { size: 1, look: s.look, sound: 'hit2' })
    }
    onHits((st, p) => st.kit.spray(p.x, p.y, { look: st.look, n: 5, angle: [Math.atan2(p.y - me.y, p.x - me.x) - 0.6, Math.atan2(p.y - me.y, p.x - me.x) + 0.6], speed: [50, 120], life: [160, 320], drag: 2 }))(s)
    s.after(200, () => k.shake(1.2))
  },
  /** The blade taken back over the shoulder, then brought down with everything: the ground opens where it lands. */
  cleave: (s) => {
    const k = s.kit
    const [dx, dy] = s.dv
    const me = s.me
    const to = { x: me.x + dx * T, y: me.y + dy * T }
    const WIND = 130
    // back, and up
    k.recoil(s.c.who, -dx * 3, -dy * 3)
    k.hop(s.c.who, 4, WIND + 60)
    k.show('sword', me.x - dx * 5, me.y - 12, { look: s.look, angle: s.deg - 90, turn: 40, ms: WIND, fade: 30 })
    k.sfx('whoosh', 0.3, 0.8)
    s.after(WIND, () => {
      k.lunge(s.c.who, dx * 6, dy * 6)
      k.swing(s.c.who, s.c.dir)
      k.slash(me.x + dx * 9, me.y + dy * 9, { look: s.look, r: 20, span: 190, dir: s.deg, ms: 170 })
      k.slash(me.x + dx * 10, me.y + dy * 10, { look: s.look, r: 26, span: 190, dir: s.deg, ms: 220, delay: 35 })
      k.sfx('cleave', 0.45)
    })
    s.landRest(WIND + 60, 0, { size: 3, look: s.look, sound: 'hit3' })
    s.after(WIND + 60, () => {
      k.decal(to.x, to.y + 6, { look: 'earth', kind: 'crack', r: 14, ms: 1500 })
      k.spray(to.x, to.y + 4, { look: 'earth', n: 14, angle: [-PI * 0.9, -PI * 0.1], speed: [50, 150], gravity: 260, life: [280, 560], size: [1, 3], floor: 4 })
      k.beam({ x: to.x - dy * 12 - dx * 3, y: to.y + dx * 12 - dy * 3 }, { x: to.x + dy * 12 + dx * 3, y: to.y - dx * 12 + dy * 3 }, { look: s.look, w: 2, ms: 180 })
    })
  },
  /** The wind taken up about one's feet: streaks of it past the legs, a shade left a step behind. */
  'gale-step': (s) => {
    const k = s.kit
    const f = s.feet
    k.sfx('wind', 0.36, 1.2)
    k.hop(s.c.who, 4, 240)
    k.ring(f.x, f.y, { look: 'wind', r: 16, ms: 260 })
    k.ring(f.x, f.y, { look: 'wind', r: 24, ms: 320, delay: 70 })
    for (let i = 0; i < 7; i++) gust(s, { x: f.x + rnd(-12, 12), y: f.y - rnd(0, 20) }, s.deg + 180 + rnd(-12, 12), rnd(14, 26), 'wind', i * 35)
    for (let i = 0; i < 3; i++) k.ghost(s.c.who, { look: 'wind', ms: 300, alpha: 0.45, dx: -s.dv[0] * (6 + i * 5), dy: -s.dv[1] * (6 + i * 5), delay: i * 60 })
    k.spray(f.x, f.y, { look: 'wind', n: 12, angle: [-PI * 0.95, -PI * 0.05], speed: [30, 90], gravity: -20, life: [300, 600], spread: 8 })
    for (let i = 0; i < 4; i++) k.show('leaf', f.x + rnd(-10, 10), f.y - rnd(2, 10), { look: 'thorn', ms: rnd(420, 700), dx: -s.dv[0] * rnd(16, 30) + rnd(-6, 6), dy: -s.dv[1] * rnd(16, 30) - rnd(4, 12), turn: rnd(-200, 200), fade: 200, delay: i * 40 })
  },
  /** Light gathered in at the feet and drawn up through the body: the hurt closes. */
  mend: (s) => {
    const k = s.kit
    k.sfx('heal2', 0.4)
    for (const o of s.c.on ?? [{ id: s.c.who, x: s.c.x, y: s.c.y }]) {
      const f = k.feet(o.id, o.x, o.y)
      const c = k.chest(o.id, o.x, o.y)
      k.ring(f.x, f.y, { look: 'thorn', r: 20, ms: 300, inward: true })
      k.ring(f.x, f.y, { look: 'thorn', r: 13, ms: 260, inward: true, delay: 90 })
      s.after(240, () => {
        k.tint(o.id, 0xb8f2a0, 110)
        k.glow(c.x, c.y, { look: 'thorn', r: 16, ms: 380, alpha: 0.5 })
        k.spray(f.x, f.y, { look: 'thorn', n: 14, angle: [-PI * 0.62, -PI * 0.38], speed: [30, 80], gravity: -40, life: [400, 800], spread: 9 })
        for (let i = 0; i < 4; i++) k.show('cross', c.x + rnd(-9, 9), c.y + rnd(-2, 8), { look: 'thorn', ms: rnd(520, 760), dy: -rnd(14, 22), fade: 240, delay: i * 70 })
        k.sfx('shimmer', 0.24, 1.2)
      })
    }
  },
}
