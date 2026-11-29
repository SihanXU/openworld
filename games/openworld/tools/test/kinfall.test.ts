// Kin fallen (content kits.ts KIN_FALL, rules.ts combat/defeat, kits module tactics.ts, docs/creatures.md §26): one of a
// kind felled, its kin about rage (the wolves, quicker and harder) or break and run (the bats); a kind of another kin, or
// one too far off, makes nothing of it.

import { describe, expect, it } from 'vitest'
import { Game, RuleLibrary, type Entity } from '@openworld/engine'
import { BASE_RULES, STORY_RULES, buildOntology, decodeChunk } from '@openworld-game/content'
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

function scene(kinds: [string, number, number][]) {
  const g = ford(), eng = g.engine, w = eng.world, p = w.player
  const at = w.posOf(p)!
  eng.author(() => [...new Set(kinds.map(([t]) => t))].forEach((t) => w.ofType(t).forEach((e) => w.destroy(e))))
  const made: Entity[] = []
  for (const [type, dx, dy] of kinds) {
    const pos = { on: 'tile' as const, map: at.map, x: at.x + dx, y: at.y + dy }
    let m!: Entity
    eng.author(() => (m = w.create(type, pos)))
    m.ai = { behaviour: 'melee', temper: 'aggressive', sight: 6, home: { map: at.map, x: pos.x, y: pos.y } }
    made.push(m)
  }
  const fell = (m: Entity) => {
    eng.queue({ kind: 'impulse/strike', host: { e: m.id }, roles: { actor: { e: p.id } }, params: { power: 999 }, cause: p.id, origin: 'player' })
    eng.tick()
  }
  const has = (m: Entity, s: string) => !!w.get(m.id)?.statuses?.[s]
  return { eng, w, p, at, made, fell, has }
}

describe('kin fallen', () => {
  it('a wolf felled: its packmate rages, quicker and harder; one of another kin does not', () => {
    const { w, made: [a, b, boar], fell, has } = scene([[`${C}/beast/wolf`, 1, 0], [`${C}/beast/frost_wolf`, 3, 0], [`${C}/beast/boar`, 0, 3]])
    const atk = w.stat(b, 'atk', 1)
    fell(a)
    expect(w.get(a.id)).toBeUndefined()
    expect(has(b, 'enraged')).toBe(true)
    expect(w.stat(w.get(b.id)!, 'atk', 1)).toBe(atk + 2)
    expect(has(boar, 'enraged')).toBe(false)
  })

  it('a bat felled: the bat beside it breaks and runs from the one who felled it', () => {
    const { eng, w, p, made: [a, b], fell, has } = scene([[`${C}/beast/bat`, 1, 0], [`${C}/beast/bat`, 0, 2]])
    fell(a)
    expect(has(b, 'routed')).toBe(true)
    const d = () => { const m = w.posOf(w.get(b.id)!)!, q = w.posOf(p)!; return Math.abs(m.x - q.x) + Math.abs(m.y - q.y) }
    const before = d()
    for (let i = 0; i < 30; i++) eng.tick()
    expect(d()).toBeGreaterThan(before)
  })

  it('a spider dozing by day, its kin felled near it, wakes in a rage and lies down no more while it lasts', () => {
    const { eng, made: [a, b], fell, has } = scene([[`${C}/spider`, 1, 0], [`${C}/spider`, 1, 4]])
    const sleeper = eng.world.get(b.id)!
    sleeper.ai!.sight = 3
    for (let i = 0; i < 30; i++) eng.tick()
    expect(has(b, 'dozing')).toBe(true)
    fell(a)
    expect(has(b, 'enraged')).toBe(true)
    for (let i = 0; i < 40; i++) eng.tick()
    expect(has(b, 'dozing')).toBe(false)
  })

  it('one felled too far off goes unseen by its kin', () => {
    const { made: [a, b], fell, has } = scene([[`${C}/beast/wolf`, 1, 0], [`${C}/beast/wolf`, 9, 0]])
    fell(a)
    expect(has(b, 'enraged')).toBe(false)
  })
})
