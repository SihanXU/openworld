import { describe, expect, it } from 'vitest'
import { Game, RuleLibrary, type MapChunk, type WeatherSpan, type WorldIndex } from '@openworld/engine'
import { BASE_RULES, STORY_RULES, buildOntology, wildChunk } from '../src/index.ts'

const FOOD = 'item/food/mushroom/raw'
const forest = () => wildChunk(4242, 2, 31, 'ow_forest', undefined, 'altar')
const weather: WeatherSpan[] = [
  { day: 1, from: 13, to: 13.05, weather: 'rain' },
  { day: 1, from: 13.05, to: 13.1, weather: 'storm' },
  { day: 1, from: 13.2, to: 13.25, weather: 'rain' },
]
const onto = buildOntology()
const library = () => new RuleLibrary([...BASE_RULES, ...STORY_RULES])
function grove(chunk: MapChunk = forest(), plan = weather, hour = 13) {
  const { map } = chunk
  const start = { on: 'tile' as const, map: map.id, x: 22, y: 17 }
  const index: WorldIndex = {
    name: 'Grove', version: '1', seed: 4242, start, startHour: hour, weather: plan,
    player: { id: 'player', type: 'actor/person/player', place: start }, npcs: [],
    maps: [{ ...map, items: 0, npcs: 0 }], stats: { maps: 1, items: 0, creatures: 0, npcs: 0, fixtures: 0, itemKinds: 0 },
  }
  const game = Game.create(index, onto, library())
  game.loadChunk(structuredClone(chunk))
  const eng = game.engine, w = eng.world
  const tick = (n: number) => { for (let i = 0; i < n; i++) eng.tick() }
  const caps = () => w.ofType(FOOD).filter(e => e.place.on === 'tile' && e.place.map === map.id)
  return { game, eng, w, tick, caps, index }
}
function clearing() {
  const chunk = forest()
  chunk.entities = []
  return chunk
}

describe('after rain', () => {
  it('replaces a bite only when the storm clears, lets the player pick it and waits for another shower', () => {
    const { eng, w, tick, caps } = grove()
    const original = caps().map(e => e.id)
    expect(original).toHaveLength(4)
    tick(30)
    expect(w.calendar().weather).toBe('storm')
    expect(caps()).toHaveLength(3)
    tick(30)
    expect(caps()).toHaveLength(4)
    const fresh = caps().find(e => !original.includes(e.id))!
    const p = w.posOf(fresh)!
    expect(Math.max(Math.abs(p.x - 22), Math.abs(p.y - 17))).toBeGreaterThan(2)
    expect(w.terrainAt(p.map, p.x, p.y)).toBe('grass')
    eng.author(() => eng.teleport(w.player, p))
    eng.act('take', w.player.id, { e: fresh.id })
    expect(caps()).toHaveLength(3)
    tick(60)
    expect(caps()).toHaveLength(3)
    tick(30)
    expect(caps()).toHaveLength(4)
    expect(caps().some(e => e.id === fresh.id)).toBe(false)
  })

  it('honours the ground cap, clear skies and the opening across midnight', () => {
    const full = forest()
    full.entities = full.entities.filter(e => !e.ai)
    const g = grove(full)
    g.tick(160)
    expect(g.caps()).toHaveLength(4)
    const dry = grove(clearing(), [])
    dry.tick(120)
    expect(dry.caps()).toHaveLength(0)
    const dusk = grove(clearing(), [{ day: 1, weather: 'rain' }, { day: 2, weather: 'fog' }], 23)
    dusk.tick(600)
    expect(dusk.caps()).toHaveLength(1)
  })

  it('counts a short scripted shower only once and does not replace a cap picked after it', () => {
    const { tick, caps, eng, w } = grove(clearing(), [{ day: 1, from: 13.01, to: 13.03, weather: 'rain' }])
    tick(30)
    expect(caps()).toHaveLength(1)
    const fresh = caps()[0]
    eng.author(() => eng.teleport(w.player, w.posOf(fresh)!))
    eng.act('take', w.player.id, { e: fresh.id })
    tick(180)
    expect(caps()).toHaveLength(0)
  })

  it('leaves other grounds, special woods, owned land and indoor maps alone', () => {
    const claimed = clearing(), inside = clearing(), water = clearing()
    claimed.map.regions = { garden: [0, 0, 40, 30] }
    claimed.map.regionProps = { garden: { owner: 'player' } }
    inside.map.light = 'indoor'
    water.map.terrain.fill('water')
    for (const chunk of [claimed, inside, water, wildChunk(4242, 1, 1, 'ow_plain', undefined),
      wildChunk(4242, 1, 1, 'ow_forest', undefined, 'palefen'), wildChunk(4242, 4, 7, 'ow_forest', undefined)]) {
      chunk.entities = []
      const g = grove(chunk)
      g.tick(60)
      expect(g.caps()).toHaveLength(0)
    }
  })

  it('leaves the grass itself alone when claimed or frozen', () => {
    const { map } = clearing()
    for (const locked of [false, true]) {
      const { eng, w, tick, caps } = grove(clearing())
      eng.author(() => {
        for (let y = 0; y < map.height; y++) for (let x = 0; x < map.width; x++) {
          const tile = w.cellTop(map.id, x, y)!
          if (locked) tile.frozenBy = 'pending'
          else w.setProp(tile, 'owner', 'player')
        }
      })
      tick(60)
      expect(caps()).toHaveLength(0)
    }
  })

  it('lets a boar feed on a new cap through the ordinary food rule', () => {
    const { eng, w, tick, caps } = grove(clearing())
    tick(60)
    const cap = caps()[0], at = w.posOf(cap)!
    eng.author(() => w.create('actor/creature/beast/boar', { on: 'tile', ...at }, {
      ai: { behaviour: 'melee', temper: 'wary', sight: 4, home: at },
    }))
    tick(5)
    expect(w.get(cap.id)).toBeUndefined()
    expect(eng.trace.filter(t => t.rule === 'food/eaten')).toHaveLength(1)
  })

  it('keeps the new cap in a sparse save and does not replay a missed clearing on return', () => {
    const chunk = clearing()
    const { game, index, tick, caps } = grove(chunk)
    tick(60)
    expect(caps()).toHaveLength(1)
    const loaded = Game.load(JSON.parse(JSON.stringify(game.save())), index, onto, library())
    loaded.loadChunk(chunk)
    const eng = loaded.engine, w = eng.world
    expect(w.get(caps()[0].id)?.place).toEqual(caps()[0].place)
    const away = wildChunk(4242, 1, 1, 'ow_plain', undefined)
    loaded.loadChunk(away)
    for (let i = 0; i < 2; i++) {
      eng.author(() => eng.teleport(w.player, { ...index.start, map: away.map.id }))
      for (let j = 0; j < 100; j++) eng.tick()
      eng.author(() => eng.teleport(w.player, index.start))
      for (let j = 0; j < 35; j++) eng.tick()
      expect(w.ofType(FOOD).map(e => e.id)).toEqual([caps()[0].id])
    }
  })
})
