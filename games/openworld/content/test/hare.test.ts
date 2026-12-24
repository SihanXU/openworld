import { describe, expect, it } from 'vitest'
import { TICKS_PER_HOUR, isA, type Entity } from '@openworld/engine'
import { buildOntology, codexEntries, wildChunkFor } from '../src/index.ts'
import { animal, meadow, play, tile } from './wildlife.ts'

const HARE = 'actor/creature/animal/hare'
const TUFT = 'fixture/nature/tuft'
const GRASS = 'item/material/grass'
const tuft = (id: string, x: number): Entity => ({ id, type: TUFT, place: tile(x) })
function hare(x: number, id = 'hare') {
  const e = animal(HARE, x, id)
  e.ai!.behaviour = 'passive'
  e.ai!.temper = 'wary'
  return e
}
function edge(ground = 'ow_forest', region = 'frostfang') {
  const site = (id: string, x: number, ground: string): Entity => ({
    id, type: 'site/wild', place: tile(x), props: { map: id, ground, region },
  })
  const { w } = play(meadow(site('wild.18.7', 8, 'ow_plain'), site('wild.17.7', 5, ground)))
  return wildChunkFor(w, 'wild.18.7')!
}

describe('the woodland hare', () => {
  it('appears on a neighbouring plain, one at most, leaving every original placement intact', () => {
    const chunk = edge(), open = edge('ow_plain')
    expect(chunk.entities).toEqual(open.entities)
    expect(chunk.map.terrain).toEqual(open.map.terrain)
    for (const c of [open, edge('ow_forest', 'holy')]) expect(c.map.appear?.some(a => a.types[HARE])).toBe(false)
    expect(codexEntries().creatures).toContain(HARE)
    const { eng, w, tick, reload } = play(chunk)
    tick(TICKS_PER_HOUR)
    const first = w.ofType(HARE)
    expect(first).toHaveLength(1)
    expect(first[0].ai!.behaviour).toBe('passive')
    expect(eng.hostileTo(first[0], w.player)).toBe(false)
    expect(w.hasTag(first[0], 'livestock')).toBe(false)
    expect(w.hasTag(first[0], 'animal')).toBe(true)
    expect(isA(first[0].type, 'actor/creature/animal')).toBe(true)
    const back = reload()
    for (let i = 0; i < 4 * TICKS_PER_HOUR; i++) back.tick()
    expect(back.world.ofType(HARE).map(e => e.id)).toEqual([first[0].id])
  })

  it('grazes one tuft and never produces a gathering reward or changes the grass under it', () => {
    const { eng, w, tick, reload } = play(meadow(hare(2), tuft('near', 6), tuft('far', 7)))
    tick(1)
    expect(w.get('hare')!.place).toMatchObject(tile(3))
    tick(40)
    expect(w.get('near')).toBeUndefined()
    expect(w.get('far')).toBeDefined()
    expect(w.ofType(GRASS)).toHaveLength(0)
    expect(w.terrainAt('pilgrimway', 6, 4)).toBe('grass')
    expect(eng.trace.filter(t => t.rule === 'forage/graze')).toHaveLength(1)
    const back = reload()
    expect(back.world.get('near')).toBeUndefined()
    expect(back.world.get('hare')!.ai!.forageAfter).toBe(w.get('hare')!.ai!.forageAfter)
    for (let i = 0; i < 200; i++) back.tick()
    expect(back.world.get('far')).toBeDefined()
  })

  it('leaves the player the grass if they pick first and abandons a missing tuft', () => {
    const { eng, w, tick } = play(meadow(hare(2), tuft('first', 5), tuft('second', 8)))
    tick(1)
    eng.author(() => eng.teleport(w.player, tile(6)))
    eng.act('hands', w.player.id, { e: 'first' }, { instrument: null })
    expect(w.get('first')).toBeUndefined()
    expect(w.ofType(GRASS)).toHaveLength(1)
    eng.author(() => eng.teleport(w.player, tile(14, 1)))
    tick(60)
    expect(w.get('second')).toBeUndefined()
    expect(w.ofType(GRASS)).toHaveLength(1)
    expect(eng.trace.filter(t => t.rule === 'forage/graze')).toHaveLength(1)
  })

  it('lets only one of two hares finish the last tuft', () => {
    const { eng, w, tick } = play(meadow(hare(2, 'a'), hare(4, 'b'), tuft('last', 3)))
    tick(1)
    expect(w.get('last')).toBeUndefined()
    expect(eng.trace.filter(t => t.rule === 'forage/graze')).toHaveLength(1)
    expect(w.ofType(HARE).filter(e => e.ai!.forageAfter)).toHaveLength(1)
    expect(w.ofType(GRASS)).toHaveLength(0)
  })

  it('flees a nearby player without attacking and returns to graze when the player leaves', () => {
    const { eng, w, tick } = play(meadow(hare(4), tuft('tuft', 8)))
    tick(1)
    eng.author(() => eng.teleport(w.player, tile(6)))
    const hp = w.prop(w.player, 'hp')
    tick(5)
    expect(w.get('hare')!.ai!.state).toBe('flee')
    expect(w.posOf(w.get('hare')!)!.x).toBeLessThan(5)
    expect(w.prop(w.player, 'hp')).toBe(hp)
    expect(w.get('tuft')).toBeDefined()
    eng.author(() => eng.teleport(w.player, tile(14, 1)))
    tick(100)
    expect(w.get('tuft')).toBeUndefined()
  })

  it('wakes for a visitor and bolts without becoming an enemy', () => {
    const { eng, w, tick } = play(meadow(hare(4)), 22)
    tick(5)
    const wild = w.get('hare')!
    expect(w.hasStatus({ e: wild.id }, 'dozing')).toBe(true)
    eng.author(() => eng.teleport(w.player, tile(6)))
    tick(4)
    expect(w.hasStatus({ e: wild.id }, 'dozing')).toBe(false)
    expect(wild.ai!.state).toBe('flee')
    expect(eng.hostileTo(wild, w.player)).toBe(false)
    expect(w.fighting(w.player)).toBe(false)
  })

  it('accepts no feed even when the player feeds livestock beside it', () => {
    const { eng, w } = play(meadow(hare(4), { id: 'cow', type: 'actor/creature/animal/cow', place: tile(6) }))
    eng.author(() => {
      eng.teleport(w.player, tile(5))
      w.addTag(w.player, 'skill:stockman')
      w.add({ id: 'feed', type: 'item/material/feed', place: { on: 'hand', holder: w.player.id } })
    })
    const feed = (e: string) => eng.act('use', w.player.id, { e }, { instrument: { e: 'feed' } })
    feed('hare')
    expect(w.get('feed')).toBeDefined()
    feed('cow')
    expect(w.get('feed')).toBeUndefined()
    expect(w.hasStatus({ e: 'cow' }, 'fed')).toBe(true)
    expect(w.hasStatus({ e: 'hare' }, 'fed')).toBe(false)
  })

  it('cannot graze from a cell that no longer admits it', () => {
    const { eng, w, tick } = play(meadow(hare(3), tuft('near', 4)))
    eng.author(() => w.setTerrain('pilgrimway', 3, 4, 'flowerbed'))
    tick(1)
    expect(w.get('near')).toBeDefined()
    expect(w.get('hare')!.ai!.forageAfter).toBeUndefined()
  })

  it('leaves the tuft standing when the approaching hare dies', () => {
    const { eng, w, tick, reload } = play(meadow(hare(2), tuft('standing', 6)))
    tick(1)
    expect(w.get('hare')!.place).toMatchObject(tile(3))
    eng.author(() => eng.damage(w.get('hare')!, 100))
    tick(30)
    expect(w.get('hare')).toBeUndefined()
    const back = reload()
    back.tick()
    expect(back.world.get('hare')).toBeUndefined()
    expect(back.world.get('standing')).toBeDefined()
    expect(eng.trace.some(t => t.rule === 'forage/graze')).toBe(false)
  })

  it('wanders without grass and ignores husbandry notices', () => {
    const { eng, w, tick } = play(meadow(hare(4)))
    const wild = w.get('hare')!
    for (const what of ['fed', 'mate', 'resident-work-claim']) {
      eng.queue({ kind: 'impulse/notify', host: { e: wild.id }, roles: { actor: { e: w.player.id } }, params: { what }, cause: w.player.id, origin: 'world' })
    }
    expect(w.hasStatus({ e: wild.id }, 'fed')).toBe(false)
    expect(eng.ownerOf(wild)).toBeFalsy()
    const seen = new Set<string>()
    for (let i = 0; i < 150; i++) {
      tick(1)
      seen.add(JSON.stringify(wild.place))
    }
    expect(seen.size).toBeGreaterThan(1)
    expect(wild.ai!.forageAfter).toBeUndefined()
    expect(w.ofType(HARE)).toHaveLength(1)
  })

  it('passes over protected plants, cut grass and mushrooms, and never teaches a boar to graze', () => {
    const chunk = meadow(hare(2), { ...tuft('owner', 3), props: { owner: 'player' } },
      { ...tuft('key', 3), tags: ['important'] }, { ...tuft('locked', 3), frozenBy: 'waiting' },
      { ...tuft('material', 3), type: GRASS }, { ...tuft('cap', 3), type: 'item/food/mushroom/raw' },
      tuft('garden', 4), tuft('wild', 6))
    chunk.map.regions = { garden: [4, 4, 1, 1] }
    chunk.map.regionProps = { garden: { owner: 'player' } }
    const { w, tick } = play(chunk)
    tick(50)
    expect(w.get('wild')).toBeUndefined()
    for (const id of ['owner', 'key', 'locked', 'material', 'cap', 'garden']) expect(w.get(id)).toBeDefined()
    const boar = play(meadow(animal('actor/creature/beast/boar', 2), tuft('tuft', 3)))
    boar.tick(40)
    expect(boar.w.get('tuft')).toBeDefined()
    expect(buildOntology().types[TUFT].tags).not.toContain('edible')
  })
})
