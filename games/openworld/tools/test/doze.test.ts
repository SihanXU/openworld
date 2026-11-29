// Monsters asleep (kits module doze.ts, content kits.ts `dozes`, docs/creatures.md §25): a minor monster at home at its
// kind's hour settles down dozing; a foe sneaking up leaves it be, one on foot wakes it, and the first blow on it is a
// sneak strike, twice over, that wakes it too.

import { describe, expect, it } from 'vitest'
import { Game, RuleLibrary, type Entity } from '@openworld/engine'
import { BASE_RULES, CREATURE_ROLES, STORY_RULES, buildOntology, decodeChunk } from '@openworld-game/content'
import { buildFord } from '../src/demo/world.ts'

const onto = buildOntology()
const C = 'actor/creature'

function ford() {
  const { index, chunks } = buildFord()
  const g = Game.create(index, onto, new RuleLibrary([...BASE_RULES, ...STORY_RULES]))
  for (const c of chunks) g.loadChunk(decodeChunk(c))
  g.mods.provider = { resolve: () => new Promise<null>(() => {}) }
  return g
}

function scene(type: string) {
  const g = ford(), eng = g.engine, w = eng.world, p = w.player
  const at = w.posOf(p)!
  eng.author(() => w.ofType(type).forEach((e) => w.destroy(e)))
  let m!: Entity
  eng.author(() => (m = w.create(type, { on: 'tile', map: at.map, x: at.x, y: at.y + 2 })))
  m.ai = { behaviour: 'melee', temper: 'aggressive', sight: 6, home: { map: at.map, x: at.x, y: at.y + 2 } }
  const away = { on: 'tile' as const, map: at.map, x: at.x, y: at.y + 2 + m.ai!.sight + 2 }
  const put = (to: { x: number; y: number }) => eng.author(() => w.place(p, { on: 'tile', map: at.map, x: to.x, y: to.y }))
  const ticks = (n: number) => { for (let i = 0; i < n; i++) eng.tick() }
  const dozing = () => !!w.get(m.id)?.statuses?.dozing
  return { eng, w, p, m, at, away, put, ticks, dozing }
}

describe('monsters doze', () => {
  it('the living minor kinds sleep at their hour, the dead, the golems and the spirits never', () => {
    const dozes = Object.keys(CREATURE_ROLES).filter((t) => onto.types[t].props?.dozes)
    expect(dozes.length).toBeGreaterThanOrEqual(10)
    for (const t of dozes) expect(CREATURE_ROLES[t], t).not.toBe('elite')
    for (const t of dozes) expect(/undead|golem|wisp/.test(t), t).toBe(false)
    expect(onto.types[`${C}/beast/wolf`].props?.dozes).toBe('night')
    expect(onto.types[`${C}/beast/bat`].props?.dozes).toBe('day')
  })

  it('a bat by day dozes at home; one sneaking up leaves it be, and the first blow is a sneak strike', () => {
    const { eng, w, p, m, at, away, put, ticks, dozing } = scene(`${C}/beast/bat`)
    expect(w.isNight()).toBe(false)
    put(away)
    ticks(30)
    expect(dozing()).toBe(true)
    eng.author(() => eng.applyStatus({ e: p.id }, 'sneaking'))
    put({ x: at.x, y: at.y + 1 })
    ticks(30)
    expect(dozing()).toBe(true)
    const hp = w.num(m, 'hp')
    const strike = () => {
      eng.queue({ kind: 'impulse/strike', host: { e: m.id }, roles: { actor: { e: p.id } }, params: { power: 3 }, cause: p.id, origin: 'player' })
      eng.tick()
    }
    strike()
    expect(w.num(m, 'hp')).toBe(hp - 6)
    expect(dozing()).toBe(false)
    strike()
    expect(w.num(m, 'hp')).toBe(hp - 9)
  })

  it('one on foot coming near wakes it, and it comes on', () => {
    const { w, m, at, away, put, ticks, dozing } = scene(`${C}/beast/bat`)
    put(away)
    ticks(30)
    expect(dozing()).toBe(true)
    put({ x: at.x, y: at.y })
    ticks(20)
    expect(dozing()).toBe(false)
    expect(w.get(m.id)!.ai!.state).toBe('chase')
  })

  it('a wolf by day does not doze', () => {
    const { away, put, ticks, dozing } = scene(`${C}/beast/wolf`)
    put(away)
    ticks(40)
    expect(dozing()).toBe(false)
  })
})
