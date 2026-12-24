import { describe, expect, it } from 'vitest'
import { TICKS_PER_HOUR } from '@openworld/engine'
import { buildOntology } from '../src/index.ts'
import { animal, meadow, play, tile } from './wildlife.ts'

const WOLF = 'actor/creature/beast/wolf'
const BOAR = 'actor/creature/beast/boar'
const water = 4 * 16 + 7
function brook(x = 3, type = WOLF) {
  const chunk = meadow(animal(type, x))
  chunk.map.terrain[water] = 'water'
  return chunk
}

describe('drinking at the brook', () => {
  it('walks round a tree, drinks facing the brook and leaves the water intact', () => {
    const chunk = brook()
    chunk.map.terrain[water - 3] = 'tree'
    const { w, tick, reload } = play(chunk)
    tick(1)
    expect(w.get('wild')!.place).toMatchObject(tile(3, 3))
    tick(35)
    const wolf = w.get('wild')!
    expect(wolf.ai!.drinkAfter).toBeGreaterThan(w.state.tick)
    expect(w.terrainAt('pilgrimway', 7, 4)).toBe('water')
    expect(w.fx.filter(f => f.t === 'vfx' && f.fx === 'splash')).toEqual([{ t: 'vfx', fx: 'splash', map: 'pilgrimway', x: 7, y: 4 }])
    const back = reload()
    expect(back.world.get('wild')!.ai!.drinkAfter).toBe(wolf.ai!.drinkAfter)
    for (let i = 0; i < TICKS_PER_HOUR; i++) back.tick()
    expect(back.world.fx.some(f => f.t === 'vfx' && f.fx === 'splash')).toBe(false)
  })

  it('pauses on dry ground before the sip, rechecking the water each turn', () => {
    const { eng, w, tick } = play(brook(6))
    tick(3)
    expect(w.get('wild')).toMatchObject({ facing: 'right', place: tile(6) })
    expect(w.get('wild')!.ai!.drinkAfter).toBeUndefined()
    eng.author(() => w.setTerrain('pilgrimway', 7, 4, 'ice'))
    tick(30)
    expect(w.get('wild')!.ai!.drinkAfter).toBeUndefined()
    eng.author(() => w.setTerrain('pilgrimway', 7, 4, 'water'))
    tick(80)
    expect(w.get('wild')!.ai!.drinkAfter).toBeGreaterThan(w.state.tick)
  })

  it('checks that the wolf still fits on the bank and faces the brook throughout the sip', () => {
    const blocked = play(brook(6))
    blocked.tick(3)
    blocked.eng.author(() => blocked.w.setTerrain('pilgrimway', 6, 4, 'flowerbed'))
    blocked.tick(5)
    expect(blocked.w.get('wild')!.ai!.drinkAfter).toBeUndefined()
    blocked.eng.author(() => blocked.w.setTerrain('pilgrimway', 6, 4, 'grass'))
    blocked.tick(60)
    expect(blocked.w.get('wild')!.ai!.drinkAfter).toBeDefined()

    const { eng, w, tick } = play(brook(6))
    tick(3)
    eng.author(() => { w.get('wild')!.facing = 'left' })
    tick(4)
    expect(w.get('wild')!.ai!.drinkAfter).toBeUndefined()
    tick(4)
    expect(w.get('wild')!.ai!.drinkAfter).toBeDefined()
  })

  it('breaks off even at the bank for a foe, then comes back when safe', () => {
    const { eng, w, tick } = play(brook(6))
    tick(3)
    eng.author(() => eng.teleport(w.player, tile(4)))
    tick(10)
    expect(w.get('wild')!.ai!.state).toBe('chase')
    expect(w.get('wild')!.ai!.drinkAfter).toBeUndefined()
    eng.author(() => eng.teleport(w.player, tile(14, 1)))
    tick(200)
    expect(w.get('wild')!.ai!.drinkAfter).toBeDefined()
  })

  it('rejects a sealed or occupied bank, a diagonal, a bridge and a drop', () => {
    for (const obstruction of ['wall', 'diagonal', 'bridge', 'drop', 'occupied', 'portal', 'exit in water', 'stairs']) {
      const chunk = brook(obstruction === 'wall' || obstruction === 'occupied' ? 5 : 6)
      const { map } = chunk
      for (const i of [water + 1, water - 16, water + 16]) map.terrain[i] = 'wall'
      if (obstruction === 'diagonal') {
        map.terrain[water - 1] = 'wall'
        chunk.entities[0].place = tile(6, 3)
      } else if (obstruction === 'drop') map.heights = map.terrain.map((_, i) => i === water ? 0 : 3)
      else if (obstruction === 'occupied') chunk.entities.push({ id: 'other', type: BOAR, place: tile(6) })
      else if (obstruction === 'portal') map.portals.push({ x: 6, y: 4, to: 'away', tx: 0, ty: 0 })
      else if (obstruction === 'exit in water') map.portals.push({ x: 7, y: 4, to: 'away', tx: 0, ty: 0 })
      else if (obstruction === 'stairs') chunk.entities.push({ id: 'steps', type: 'structure/stairs', place: tile(6) })
      else map.terrain[water - 1] = obstruction
      const { w, tick } = play(chunk)
      tick(40)
      expect(w.get('wild')!.ai!.drinkAfter, obstruction).toBeUndefined()
    }
  })

  it('does not drink at night, from ice or deep water, on a different map, or as another species', () => {
    const night = play(brook(6), 23)
    night.tick(20)
    expect(night.w.get('wild')!.statuses?.dozing).toBeDefined()
    expect(night.w.get('wild')!.ai!.drinkAfter).toBeUndefined()
    for (const kind of ['ice', 'deepwater', 'bridge', 'ground']) {
      const c = brook(6)
      c.map.terrain[water] = kind === 'ground' ? 'grass' : kind
      const { w, tick } = play(c)
      tick(40)
      expect(w.get('wild')!.ai!.drinkAfter).toBeUndefined()
    }
    const { w, tick, eng, game } = play(brook(6))
    const away = meadow()
    away.map.id = 'away'
    game.loadChunk(away)
    eng.author(() => eng.teleport(w.player, tile(14, 1, 'away')))
    tick(40)
    expect(w.get('wild')!.ai!.drinkAfter).toBeUndefined()
    eng.author(() => eng.teleport(w.player, tile(14, 1)))
    tick(10)
    expect(w.get('wild')!.ai!.drinkAfter).toBeDefined()
    const other = play(brook(6, BOAR))
    other.tick(40)
    expect(other.w.get('wild')!.ai!.drinkAfter).toBeUndefined()
  })

  it('leaves a well, barrel and water bucket alone and ignores the same terrain outside its habitat', () => {
    const camp = meadow(animal(WOLF, 4), { id: 'well', type: 'fixture/water/well', place: tile(5) },
      { id: 'pail', type: 'item/vessel/bucket/water', place: tile(3) },
      { id: 'barrel', type: 'fixture/farm/rain_barrel', place: tile(4, 5), props: { stored: 3 } })
    const { w, tick } = play(camp)
    tick(40)
    expect(w.get('wild')!.ai!.drinkAfter).toBeUndefined()
    expect(w.get('pail')!.type).toBe('item/vessel/bucket/water')
    expect(w.prop(w.get('barrel')!, 'stored')).toBe(3)
    expect(w.get('well')!.place).toMatchObject(tile(5))
    const salt = brook(6)
    salt.map.id = 'salt'
    salt.entities[0].place = tile(6, 4, 'salt')
    salt.entities[0].ai!.home = tile(6, 4, 'salt')
    const shore = play(salt)
    shore.tick(40)
    expect(shore.w.get('wild')!.ai!.drinkAfter).toBeUndefined()
  })

  it('starts a fresh pause after a mid-sip save and drinks again after two hours', () => {
    const { game, tick, reload } = play(brook(6))
    tick(4)
    const eng = reload(game.save()), w = eng.world
    for (let i = 0; i < 4; i++) eng.tick()
    expect(w.get('wild')!.ai!.drinkAfter).toBeUndefined()
    for (let i = 0; i < 3 * TICKS_PER_HOUR; i++) eng.tick()
    expect(w.fx.filter(f => f.t === 'vfx' && f.fx === 'splash')).toHaveLength(2)
  })

  it('finishes a nearby meal first when both preferences are set and can drink while full', () => {
    const onto = buildOntology()
    const type = 'item/food/mushroom/raw'
    onto.types[WOLF].props!.forageFood = type
    const c = brook(6)
    c.entities.push({ id: 'cap', type, place: tile(5) })
    const { w, tick } = play(c, 13, onto)
    tick(1)
    expect(w.get('cap')).toBeUndefined()
    tick(25)
    expect(w.get('wild')!.ai!.forageAfter).toBeGreaterThan(w.state.tick)
    expect(w.get('wild')!.ai!.drinkAfter).toBeGreaterThan(w.state.tick)
  })
})
