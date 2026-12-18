import { describe, expect, it } from 'vitest'
import { Game, RuleLibrary, decodeRawChunk, type Entity, type Ontology, type RawChunk, type WorldIndex } from '../src/index.ts'
import { STDLIB_ONTOLOGY, STDLIB_RULES } from '@openworld/stdlib'
import { diffPatch, mergePatch } from '../src/sparse.ts'

describe('sparse placement patches', () => {
  const old = { place: { on: 'tile', map: 'room', x: 1, y: 2, z: 3 } }
  it('records the full location even for a single changed coordinate', () => {
    const now = { place: { ...old.place, x: 4 } }
    const patch = diffPatch(old, now)!
    expect(patch).toEqual(now)
    expect(mergePatch({ place: { on: 'inside', holder: 'box' } }, patch)).toEqual(now)
    expect(diffPatch(now, mergePatch(old, patch))).toBeUndefined()
  })

  it('keeps legacy coordinate deltas and removes stale keys on a full replacement', () => {
    expect(mergePatch(old, { place: { y: 4 } })).toEqual({ place: { ...old.place, y: 4 } })
    const moved = { place: { on: 'tile', map: 'room', x: 4, y: 3 } }
    expect(mergePatch(old, moved)).toEqual(moved)
    const held = { place: { on: 'hand', holder: 'player' } }
    expect(mergePatch(old, held)).toEqual(held)
    expect(mergePatch(held, { place: { on: 'inside' } })).toEqual({ place: { on: 'inside', holder: 'player' } })
  })

  it('keeps ordinary nested properties incremental', () => {
    const before = { props: { place: { x: 1, y: 2 } } }
    const after = { props: { place: { x: 3, y: 2 } } }
    const delta = diffPatch(before, after)!
    expect(delta).toEqual({ props: { place: { x: 3 } } })
    expect(mergePatch(before, delta)).toEqual(after)
  })
})

// A save kept as what differs from its map's file (sparse.ts), loaded onto a newer revision of that file which puts
// things the save already knows into a fixture the save has never seen. The authored link must not hold a thing the
// player had taken, moved or destroyed: where the save left it wins, and the new fixture holds only the rest.

const CHAR = { '.': 'grass' }
const copy = <T>(v: T): T => structuredClone(v)
const ontology = (): Ontology => ({
  ...copy(STDLIB_ONTOLOGY as Ontology),
  terrains: { ...copy(STDLIB_ONTOLOGY.terrains!), grass: { id: 'grass', name: 'Grass', tags: ['ground'], color: '#74835a' } },
})
const library = () => new RuleLibrary(copy(STDLIB_RULES))
const field = (id: string) => ({ id, name: id, kind: 'wild', width: 6, height: 4, rows: Array(4).fill('......'), portals: [] })
const item = (id: string, x: number): Entity => ({ id, type: 'item/misc', place: { on: 'tile', map: 'room', x, y: 1 } })

const ITEMS = ['taken', 'moved', 'broken', 'kept']
/** The file the save was made on: four loose things in a row. */
const ROOM: RawChunk = { map: field('room'), entities: ITEMS.map((id, i) => item(id, i + 1)) }
/** Its next revision: a chest added, and the same four things put in it. */
const REVISED: RawChunk = {
  map: field('room'),
  entities: [
    { id: 'chest', type: 'fixture/container', place: { on: 'tile', map: 'room', x: 2, y: 2 } },
    ...ITEMS.map((id): Entity => ({ id, type: 'item/misc', place: { on: 'inside', holder: 'chest' } })),
  ],
}
const YARD: RawChunk = { map: field('yard'), entities: [] }
const index: WorldIndex = {
  name: 'A revised map under a save', version: 'sparse-tests-v1', seed: 3,
  start: { map: 'room', x: 1, y: 2 },
  maps: [field('room'), field('yard')].map(({ rows: _, ...m }) => ({ ...m, npcs: 0, items: 0 })),
  npcs: [], player: { id: 'player', type: 'actor/person/player', place: { on: 'none' } },
  stats: { maps: 2, npcs: 0, creatures: 0, items: 4, itemKinds: 1, fixtures: 0 },
}

/**
 * A game on the first file: one thing taken into the hand, one destroyed, one moved, the rest
 * left alone; saved with the room as the player's map (lean) or put away (the player in the yard); loaded on the
 * revision.
 */
function resume(room: 'lean' | 'away') {
  const onto = ontology()
  const game = Game.create(index, onto, library())
  game.loadChunk(decodeRawChunk(copy(ROOM), CHAR))
  game.loadChunk(decodeRawChunk(copy(YARD), CHAR))
  const eng = game.engine
  const w = eng.world
  eng.author(() => {
    eng.teleport(w.player, { map: 'room', x: 1, y: 2 })
    w.place(w.get('taken')!, { on: 'hand', holder: w.player.id })
    w.place(w.get('moved')!, { on: 'tile', map: 'room', x: 5, y: 3 })
    w.destroy(w.get('broken')!)
    if (room === 'away') eng.teleport(w.player, { map: 'yard', x: 1, y: 1 })
  })
  const save = copy(game.save())
  expect(save.state.chunks?.room?.[room]).toBe(true)
  const loaded = Game.load(save, index, onto, library())
  for (const c of room === 'away' ? [YARD, REVISED] : [REVISED, YARD]) loaded.loadChunk(decodeRawChunk(copy(c), CHAR))
  return loaded.engine.world
}

describe('a save loaded onto a revised map file that puts its things in a new fixture (sparse.ts)', () => {
  for (const mode of ['lean', 'away'] as const) {
    it(`preserves moved, carried and destroyed things with the room saved as ${mode}`, () => {
      const w = resume(mode)
      expect(w.get('chest')?.contents).toEqual(['kept'])
      expect(w.get('kept')?.place).toEqual({ on: 'inside', holder: 'chest' })
      expect(w.get('taken')?.place).toEqual({ on: 'hand', holder: 'player' })
      expect(w.player.held).toBe('taken')
      expect(w.get('moved')?.place).toEqual({ on: 'tile', map: 'room', x: 5, y: 3 })
      expect(w.get('broken')).toBeUndefined()
    })
  }
})
