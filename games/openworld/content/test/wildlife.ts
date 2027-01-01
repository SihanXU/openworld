// Small real-content habitats for the wild animals. The player starts outside their sight.
import { Game, RuleLibrary, type Entity, type MapChunk, type SaveData, type WorldIndex } from '@openworld/engine'
import { BASE_RULES, STORY_RULES, buildOntology } from '../src/index.ts'

export const tile = (x: number, y = 4, map = 'pilgrimway') => ({ on: 'tile' as const, map, x, y })
export const animal = (type: string, x: number, id = 'wild'): Entity => ({
  id, type, place: tile(x), ai: { behaviour: 'melee', temper: 'aggressive', sight: 4, leash: 6, home: tile(x) },
})
export function meadow(...entities: Entity[]): MapChunk {
  return { map: { id: 'pilgrimway', name: 'Brook', kind: 'wild', width: 16, height: 9, portals: [], terrain: Array(144).fill('grass') }, entities }
}

export function play(chunk: MapChunk, hour = 13, onto = buildOntology()) {
  const { map } = chunk
  const start = tile(14, 1, map.id)
  const index: WorldIndex = {
    name: 'Wild', version: '1', seed: 4242, start, startHour: hour,
    player: { id: 'player', type: 'actor/person/player', place: start }, npcs: [],
    maps: [{ ...map, items: 0, npcs: 0 }], stats: { maps: 1, items: 0, creatures: 0, npcs: 0, fixtures: 0, itemKinds: 0 },
  }
  const library = () => new RuleLibrary([...BASE_RULES, ...STORY_RULES])
  const game = Game.create(index, onto, library())
  game.loadChunk(structuredClone(chunk))
  const eng = game.engine, w = eng.world
  const tick = (n: number) => { for (let i = 0; i < n; i++) eng.tick() }
  const reload = (save: SaveData = JSON.parse(JSON.stringify(game.save()))) => {
    const back = Game.load(save, index, onto, library())
    back.loadChunk(structuredClone(chunk))
    return back.engine
  }
  return { game, eng, w, tick, reload }
}
