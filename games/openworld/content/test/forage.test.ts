import { describe, expect, it } from 'vitest'
import { Game, RuleLibrary, TICKS_PER_HOUR, type Entity, type MapChunk, type WorldIndex } from '@openworld/engine'
import { BASE_RULES, STORY_RULES, buildOntology, wildChunk } from '../src/index.ts'

const BOAR = 'actor/creature/beast/boar'
const FOOD = 'item/food/mushroom/raw'
const onto = buildOntology()
const library = () => new RuleLibrary([...BASE_RULES, ...STORY_RULES])
const tile = (x: number, y = 4, map = 'wood') => ({ on: 'tile' as const, map, x, y })
function beast(id: string, x: number, type = BOAR): Entity {
  return { id, type, place: tile(x), ai: { home: tile(x), sight: 4, behaviour: 'melee', temper: 'aggressive' } }
}
const cap = (id: string, x: number, y = 4): Entity => ({ id, type: FOOD, place: tile(x, y) })
function wood(...entities: Entity[]): MapChunk {
  return { map: { id: 'wood', name: 'Wood', kind: 'wild', width: 16, height: 9, portals: [], terrain: Array(144).fill('grass') }, entities }
}

function play(chunk: MapChunk, hour = 12) {
  const { map } = chunk
  const start = tile(14, 1, map.id)
  const index: WorldIndex = {
    name: 'Forage', version: '1', seed: 4242, start, startHour: hour,
    player: { id: 'player', type: 'actor/person/player', place: start }, npcs: [],
    maps: [{ ...map, items: 0, npcs: 0 }], stats: { maps: 1, items: 0, creatures: 0, npcs: 0, fixtures: 0, itemKinds: 0 },
  }
  const game = Game.create(index, onto, library())
  game.loadChunk(structuredClone(chunk))
  const eng = game.engine, w = eng.world
  const tick = (n: number) => { for (let i = 0; i < n; i++) eng.tick() }
  return { game, eng, w, tick, index }
}

describe('foraging', () => {
  it('walks up, eats one loose mushroom through its own rule and leaves the next one alone', () => {
    const { eng, w, tick } = play(wood(beast('boar', 2), cap('near', 6), cap('far', 7)))
    tick(1)
    expect(w.get('boar')!.place).toMatchObject(tile(3))
    expect(w.get('near')).toBeDefined()
    tick(35)
    expect(w.get('near')).toBeUndefined()
    expect(eng.trace.filter(t => t.rule === 'food/eaten')).toHaveLength(1)
    expect(w.fx).toContainEqual({ t: 'emote', who: 'boar', mood: 'happy' })
    tick(100)
    expect(w.get('far')).toBeDefined()
  })

  it('finds a naturally generated meal in a forest', () => {
    const { w, tick } = play(wildChunk(4242, 2, 31, 'ow_forest', undefined, 'altar'))
    const before = w.ofType(FOOD).length
    expect(before).toBeGreaterThan(0)
    tick(50)
    expect(w.ofType(FOOD)).toHaveLength(before - 1)
  })

  it('goes round a tree, ignores a closer meal behind a wall and stays on its own storey', () => {
    const chunk = wood(beast('boar', 3), cap('behind', 1), cap('round', 6), { ...cap('above', 3), place: { ...tile(3), z: 1 } })
    for (let y = 0; y < 9; y++) chunk.map.terrain[16 * y + 2] = 'wall'
    chunk.map.terrain[16 * 4 + 4] = 'tree'
    const { tick, w } = play(chunk)
    tick(40)
    expect(w.get('round')).toBeUndefined()
    expect(w.get('behind')).toBeDefined()
    expect(w.get('above')).toBeDefined()
  })

  it('cannot bite across a drop or beyond its leash, even at a distance of one tile', () => {
    const boar = beast('boar', 4)
    boar.ai!.leash = 1
    const chunk = wood(boar, cap('low', 3), cap('far', 6))
    chunk.map.heights = chunk.map.terrain.map((_, i) => i % 16 < 4 ? 0 : 2)
    const { w, tick } = play(chunk)
    tick(1)
    expect(w.get('low')).toBeDefined()
    expect(w.get('far')).toBeDefined()
    expect(w.get('boar')!.place).toMatchObject(tile(4))
  })

  it('goes around a portal and never bites over the high end of built stairs', () => {
    const chunk = wood(beast('boar', 2), cap('across', 4))
    chunk.map.portals.push({ x: 3, y: 4, to: 'elsewhere', tx: 1, ty: 1 })
    const detour = play(chunk)
    detour.tick(40)
    expect(detour.w.get('across')).toBeUndefined()

    const stairs = play(wood(beast('boar', 3), cap('behind', 3, 3),
      { id: 'steps', type: 'structure/stairs', place: tile(3), facing: 'up' }))
    stairs.tick(1)
    expect(stairs.w.get('behind')).toBeDefined()
  })

  it('chooses again if the player picks up the meal on the way', () => {
    const { eng, w, tick } = play(wood(beast('boar', 2), cap('first', 5), cap('next', 2, 8)))
    tick(1)
    expect(w.get('boar')!.place).toMatchObject(tile(3))
    eng.author(() => eng.teleport(w.player, tile(6)))
    eng.act('take', w.player.id, { e: 'first' })
    eng.author(() => eng.teleport(w.player, tile(14, 1)))
    tick(50)
    expect(w.get('first')!.place).toEqual({ on: 'hand', holder: w.player.id })
    expect(w.get('next')).toBeUndefined()
  })

  it('only one of two neighbours takes the last bite', () => {
    const { eng, w, tick } = play(wood(beast('a', 2), beast('b', 4), cap('only', 3)))
    tick(1)
    expect(w.get('only')).toBeUndefined()
    expect(eng.trace.filter(t => t.rule === 'food/eaten')).toHaveLength(1)
    expect(w.fx.filter(f => f.t === 'emote' && f.mood === 'happy')).toHaveLength(1)
  })

  it('passes over owned, reserved, frozen and carried mushrooms, including shop stock', () => {
    const boar = beast('boar', 2)
    boar.ai!.temper = 'wary'
    const chunk = wood(boar, cap('stall', 4), { ...cap('owned', 3), props: { owner: 'player' } },
      { ...cap('key', 3), tags: ['important'] }, { ...cap('pending', 3), frozenBy: 'pending' },
      cap('quest', 3), { ...cap('wrong', 3), type: 'item/food/mushroom/roasted' }, cap('free', 5))
    chunk.map.regions = { stall: [4, 4, 1, 1] }
    chunk.map.regionProps = { stall: { owner: 'household:h1' } }
    const { eng, w, tick } = play(chunk)
    eng.author(() => {
      w.create('resident/quest', { on: 'resident' }, { props: { state: 'offered', 'alias.delivery': 'quest' } })
      const chest = w.create('fixture/container/chest', tile(2, 3))
      const seller = w.create('actor/person/herbalist', tile(2, 5), { tags: ['merchant'] })
      eng.teleport(w.player, tile(1))
      w.create(FOOD, { on: 'hand', holder: w.player.id })
      for (const holder of [chest, seller, w.player]) w.create(FOOD, { on: 'inside', holder: holder.id })
    })
    expect(eng.ownerOf(w.get('stall')!)).toBe('household:h1')
    const kept = structuredClone(w.ofType(FOOD).filter(i => i.id !== 'free').map(i => [i.id, i.place]))
    tick(40)
    expect(w.get('free')).toBeUndefined()
    expect(w.ofType(FOOD).map(i => [i.id, i.place])).toEqual(kept)
    expect(w.get('wrong')).toBeDefined()
  })

  it('rests at night and does not teach another species to forage', () => {
    const night = play(wood(beast('boar', 2), cap('cap', 3)), 23)
    night.tick(30)
    expect(night.w.get('boar')!.statuses?.dozing).toBeDefined()
    expect(night.w.get('cap')).toBeDefined()
    const day = play(wood(beast('wolf', 2, 'actor/creature/beast/wolf'), cap('cap', 3)))
    day.tick(50)
    expect(day.w.get('cap')).toBeDefined()
  })

  it('gives up a meal for a foe and returns to it when left alone', () => {
    const { eng, w, tick } = play(wood(beast('boar', 2), cap('cap', 5)))
    tick(1)
    eng.author(() => eng.teleport(w.player, tile(3, 3)))
    tick(10)
    expect(w.get('boar')!.ai!.state).toBe('chase')
    expect(w.get('cap')).toBeDefined()
    eng.author(() => eng.teleport(w.player, tile(14, 1)))
    tick(200)
    expect(w.get('cap')).toBeUndefined()
  })

  it('keeps the meal and its deadline across eviction and sparse save, then eats again', () => {
    const chunk = wood(beast('boar', 2), cap('first', 3), cap('second', 3))
    const { game, index, eng, w, tick } = play(chunk)
    tick(1)
    expect(w.get('first')).toBeUndefined()
    const next = w.state.tick + TICKS_PER_HOUR
    const other = wood()
    other.map.id = 'away'
    game.loadChunk(other)
    eng.author(() => eng.teleport(w.player, tile(4, 4, 'away')))
    expect(game.trim(1)).toContain('wood')
    tick(50)
    const loaded = Game.load(JSON.parse(JSON.stringify(game.save())), index, onto, library())
    loaded.loadChunk(other)
    loaded.loadChunk(chunk)
    const back = loaded.engine, world = back.world
    back.author(() => back.teleport(world.player, index.start))
    expect(world.get('first')).toBeUndefined()
    expect(world.get('boar')!.ai!.forageAfter).toBe(next)
    for (let i = 0; i < 500; i++) back.tick()
    expect(world.get('second')).toBeDefined()
    for (let i = 0; i < 200; i++) back.tick()
    expect(world.get('second')).toBeUndefined()
  })

  it('cannot smell across maps or through fire and does not run on a dormant map', () => {
    const { game, eng, w, tick } = play(wood(beast('boar', 2), cap('hot', 5),
      { id: 'fire', type: 'fixture/light/campfire', place: tile(6), statuses: { lit: -1 } }))
    const away = wood({ ...cap('elsewhere', 2), place: tile(2, 4, 'away') })
    away.map.id = 'away'
    game.loadChunk(away)
    tick(50)
    expect(w.get('hot')).toBeDefined()
    expect(w.get('elsewhere')).toBeDefined()
    eng.author(() => {
      eng.teleport(w.player, tile(14, 1, 'away'))
      w.destroy(w.get('fire')!)
    })
    tick(100)
    expect(w.get('hot')).toBeDefined()
    eng.author(() => eng.teleport(w.player, tile(14, 1)))
    tick(80)
    expect(w.get('hot')).toBeUndefined()
  })

  it('repeats the same walks and bites over several hours with no stale target or duplicate meal', () => {
    function run() {
      const { w, tick } = play(wood(beast('boar', 2), cap('a', 3), cap('b', 3), cap('c', 3)))
      const meals: number[] = []
      const walk = []
      for (let t = 0; t < 4 * TICKS_PER_HOUR; t++) {
        tick(1)
        const boar = w.get('boar')!
        if (t % 10 === 0) walk.push(w.posOf(boar))
        if (w.fx.some(f => f.t === 'emote' && f.who === 'boar' && f.mood === 'happy')) meals.push(t)
        w.fx.length = 0
      }
      expect(w.ofType(FOOD)).toHaveLength(0)
      expect(meals).toHaveLength(3)
      expect(meals[1] - meals[0]).toBeGreaterThanOrEqual(TICKS_PER_HOUR)
      expect(meals[2] - meals[1]).toBeGreaterThanOrEqual(TICKS_PER_HOUR)
      return { meals, walk, rng: w.state.rng }
    }
    expect(run()).toEqual(run())
  })
})
