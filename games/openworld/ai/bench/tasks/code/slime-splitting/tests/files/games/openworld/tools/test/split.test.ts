// A minor slime felled splits in two (content rules.ts combat/split, docs/creatures.md §24): two of its kind come off it
// with half its health and all its strength, split off for good; those are felled as any creature is, and split no further.

import { describe, expect, it } from 'vitest'
import { Game, RuleLibrary, type Entity } from '@openworld/engine'
import { BASE_RULES, CREATURE_ROLES, STORY_RULES, buildOntology, decodeChunk } from '@openworld-game/content'
import { buildFord } from '../src/demo/world.ts'

const onto = buildOntology()
const slimes = Object.keys(CREATURE_ROLES).filter((t) => t.startsWith('actor/creature/slime/'))

function ford() {
  const { index, chunks } = buildFord()
  const g = Game.create(index, onto, new RuleLibrary([...BASE_RULES, ...STORY_RULES]))
  for (const c of chunks) g.loadChunk(decodeChunk(c))
  g.mods.provider = { resolve: () => new Promise<null>(() => {}) }
  return g
}

describe('slimes split', () => {
  it('every minor slime splits, the King by its skill alone', () => {
    const ids = new Set(BASE_RULES.map((r) => r.id))
    for (const t of slimes) expect(ids.has(`combat/split/${t.split('/').pop()}`), t).toBe(CREATURE_ROLES[t] !== 'elite')
    expect(slimes.filter((t) => CREATURE_ROLES[t] !== 'elite')).toHaveLength(5)
  })

  it('a slime felled leaves two of its kind at half its health, and those split no further', () => {
    const g = ford(), eng = g.engine, w = eng.world, p = w.player
    const at = w.posOf(p)!
    const type = 'actor/creature/slime/fire_slime'
    const here = () => w.ofType(type).filter((e) => w.posOf(e)?.map === at.map && Math.abs(w.posOf(e)!.x - at.x) + Math.abs(w.posOf(e)!.y - at.y) <= 4)
    eng.author(() => here().forEach((e) => w.destroy(e)))
    let s!: Entity
    eng.author(() => (s = w.create(type, { on: 'tile', map: at.map, x: at.x, y: at.y + 1 }, { props: { hp: 1, maxHp: 11, atk: 6 } })))
    const fell = (e: Entity) => {
      eng.queue({ kind: 'impulse/strike', host: { e: e.id }, roles: { actor: { e: p.id } }, params: { power: 50 }, cause: p.id, origin: 'player' })
      for (let i = 0; i < 3; i++) eng.tick()
    }
    fell(s)
    expect(w.get(s.id)).toBeUndefined()
    const off = here()
    expect(off).toHaveLength(2)
    for (const e of off) {
      expect(e.statuses?.split_off).toBeDefined()
      expect(w.num(e, 'maxHp')).toBe(6)
      expect(w.num(e, 'atk')).toBe(6)
      expect(w.num(e, 'trophyChance')).toBe(0)
      expect(e.ai).toBeDefined()
    }
    for (const e of off) fell(e)
    expect(here()).toHaveLength(0)
  })
})
