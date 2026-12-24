// The Held Ground's water and processing (docs/logs/0005, 0006): a bucket's draughts by its quality, rain collection,
// the sprinkler, the millstone and bread, the cask, the orchard and the sheep — each played through its rules in a sandbox.

import { describe, expect, it } from 'vitest'
import { OntologyIndex, RuleLibrary, SANDBOX_MAP, TICKS_PER_DAY, TICKS_PER_HOUR, buildSandbox, madeOf, tickAt, type Engine, type ScenarioEntity } from '@openworld/engine'
import { BASE_RULES, BREWS_FOR, MILLS_FOR, RECIPE_BY_ID, TREE_GROWS, buildOntology, priceOf } from '../src/index.ts'

const onto = buildOntology()
const index = new OntologyIndex(onto)

/** A 5×5 patch of `ground` (water at the top-left corner), the player at `at` (else (2,2)) facing up, these things placed. */
function patch(entities: ScenarioEntity[] = [], ground = 'grass', at: [number, number] = [2, 2]): Engine {
  const terrain = Array.from({ length: 5 }, (_, y) => Array.from({ length: 5 }, (_, x) => (x === 0 && y === 0 ? 'water' : ground)))
  const eng = buildSandbox({ terrain, entities: [{ key: 'actor', type: 'actor/person/player', x: at[0], y: at[1] }, ...entities], event: {} }, onto, new RuleLibrary(BASE_RULES))
  eng.world.get('actor')!.facing = 'up'
  eng.controls.sync()
  return eng
}
const get = (eng: Engine, key: string) => eng.world.get(key)!
const period = (eng: Engine, key: string, name: string) => eng.queue({ kind: 'time/period', host: { e: key }, roles: {}, params: { name }, origin: 'world' })
const lying = (eng: Engine, type: string) => Object.values(eng.world.state.entities).filter((e) => e.type === type).length

describe('a bucket holds as many draughts as it is well made', () => {
  it('a master\'s bucket is made to hold fifteen, a crude one eight; a common one keeps its kind\'s ten and nothing of its own', () => {
    const made = (q: string) => madeOf(onto, index, 'item/vessel/bucket/empty', undefined, q).props?.draughts
    expect(made('masterwork')).toBe(15)
    expect(made('crude')).toBe(8)
    expect(made('common')).toBeUndefined()
  })

  it('filled, a master\'s bucket holds fifteen; part spent, topped up, fifteen again', () => {
    // (the player at (1,1): beside the water at (0,0), and the grass at (2,1) to splash)
    const eng = patch([{ key: 'pail', type: 'item/vessel/bucket/empty', x: 1, y: 1, heldBy: 'actor' }], 'grass', [1, 1])
    const w = eng.world
    eng.author(() => Object.assign(get(eng, 'pail'), madeOf(onto, index, 'item/vessel/bucket/empty', undefined, 'masterwork'), { type: 'item/vessel/bucket/empty' }))
    eng.act('use', 'actor', w.cellRef(SANDBOX_MAP, 0, 0))
    expect(get(eng, 'pail').type).toBe('item/vessel/bucket/water')
    expect(w.num(get(eng, 'pail'), 'fill')).toBe(15)
    eng.act('use', 'actor', w.cellRef(SANDBOX_MAP, 2, 1))
    expect(w.num(get(eng, 'pail'), 'fill')).toBe(14)
    eng.act('use', 'actor', w.cellRef(SANDBOX_MAP, 0, 0))
    expect(w.num(get(eng, 'pail'), 'fill')).toBe(15)
  })
})

describe('a bucket left out in the rain (docs/logs/0026)', () => {
  const rainy = (eng: Engine) => { eng.world.weather = [{ day: eng.world.calendar().day, weather: 'rain' }] }
  const hour = (eng: Engine, key: string) => period(eng, key, 'rain')

  it('an empty one catches a draught an hour, up to what it holds', () => {
    const eng = patch([{ key: 'pail', type: 'item/vessel/bucket/empty', x: 2, y: 1 }])
    hour(eng, 'pail')
    expect(get(eng, 'pail').type).toBe('item/vessel/bucket/empty')
    rainy(eng)
    hour(eng, 'pail')
    expect(get(eng, 'pail').type).toBe('item/vessel/bucket/water')
    expect(eng.world.num(get(eng, 'pail'), 'fill')).toBe(1)
    for (let i = 0; i < 12; i++) hour(eng, 'pail')
    expect(eng.world.num(get(eng, 'pail'), 'fill')).toBe(10)
  })

  it('a master\'s bucket fills to its fifteen; one of milk catches nothing', () => {
    const eng = patch([
      { key: 'pail', type: 'item/vessel/bucket/water', x: 2, y: 1, props: { draughts: 15, fill: 14 } },
      { key: 'milk', type: 'item/vessel/bucket/milk', x: 3, y: 1 },
    ])
    rainy(eng)
    for (let i = 0; i < 3; i++) (hour(eng, 'pail'), hour(eng, 'milk'))
    expect(eng.world.num(get(eng, 'pail'), 'fill')).toBe(15)
    expect(get(eng, 'milk').type).toBe('item/vessel/bucket/milk')
  })

  it('away, it still catches the rain: the hours missed are caught up, each with its own weather (docs/logs/0027)', () => {
    const eng = patch([{ key: 'pail', type: 'item/vessel/bucket/empty', x: 2, y: 1 }])
    const w = eng.world
    w.state.tick = tickAt(2, 7)
    for (let i = 0; i < 2; i++) eng.tick()
    w.weather = [{ day: 2, from: 9, to: 11, weather: 'rain' }, { day: 2, weather: 'sun' }]
    // the clock jumps thirteen hours (as a map left behind is caught up when one comes back), then runs on
    w.state.tick = tickAt(2, 20)
    for (let i = 0; i < 40; i++) eng.tick()
    expect(get(eng, 'pail').type).toBe('item/vessel/bucket/water')
    expect(w.num(get(eng, 'pail'), 'fill')).toBe(2)
  })

  it('carried through the rain, then set down: only the hours after it lies out count (docs/logs/0027)', () => {
    const eng = patch([{ key: 'pail', type: 'item/vessel/bucket/empty', x: 2, y: 1 }])
    const w = eng.world
    w.weather = [{ day: 2, from: 0, to: 8, weather: 'sun' }, { day: 2, weather: 'rain' }]
    // out on the ground in the dry morning (its clock running), then taken up at eight
    w.state.tick = tickAt(2, 7)
    for (let i = 0; i < 30; i++) eng.tick()
    w.state.tick = tickAt(2, 8) - 10
    for (let i = 0; i < 5; i++) eng.tick()
    eng.author(() => w.place(get(eng, 'pail'), { on: 'inside', holder: 'actor' }))
    // four rainy hours carried, then set down on the ground again
    const dropped = tickAt(2, 12) + 10
    w.state.tick = dropped
    eng.author(() => w.place(get(eng, 'pail'), { on: 'tile', map: SANDBOX_MAP, x: 2, y: 1 }))
    while (w.state.tick < dropped + TICKS_PER_HOUR - 1) eng.tick()
    expect(get(eng, 'pail').type).toBe('item/vessel/bucket/empty')
    // Its first hour on the ground is complete.
    eng.tick()
    expect(get(eng, 'pail').type).toBe('item/vessel/bucket/water')
    expect(w.num(get(eng, 'pail'), 'fill')).toBe(1)
  })

  it('forgets a destroyed bucket clock but keeps the clock of an unloaded bucket', () => {
    const eng = patch()
    const w = eng.world
    eng.author(() => {
      for (const id of ['gone', 'away']) {
        const bucket = w.create('item/vessel/bucket/empty', { on: 'inside', holder: 'actor' }, { id })
        w.place(bucket, { on: 'tile', map: SANDBOX_MAP, x: 2, y: 1 })
      }
    })
    const clock = { done: 0, at: w.state.tick }
    expect(w.state.paces?.['rain|gone']).toEqual(clock)
    eng.author(() => {
      w.takeOut(get(eng, 'away'))
      w.destroy(get(eng, 'gone'))
    })
    expect(w.state.paces?.['rain|gone']).toBeUndefined()
    expect(w.state.paces?.['rain|away']).toEqual(clock)
  })

  it('catches the hours away even when the player leaves in the tick they put it down', () => {
    const eng = patch([{ key: 'pail', type: 'item/vessel/bucket/empty', x: 2, y: 2, heldBy: 'actor' }])
    const w = eng.world
    const other = 'other'
    eng.loadChunk({ map: { ...w.map(SANDBOX_MAP)!, id: other }, entities: [] })
    w.state.tick = tickAt(2, 8) + 20
    rainy(eng)
    const drop = eng.controls.plan('put', { x: 2, y: 1 })!
    eng.controls.run(drop, true)
    expect(get(eng, 'pail').place).toMatchObject({ on: 'tile', map: SANDBOX_MAP })
    eng.author(() => eng.teleport(w.player, { map: other, x: 2, y: 2 }))
    w.state.tick += 3 * TICKS_PER_HOUR
    eng.author(() => eng.teleport(w.player, { map: SANDBOX_MAP, x: 2, y: 2 }))
    for (let i = 0; i < 8; i++) eng.tick()
    expect(w.num(get(eng, 'pail'), 'fill')).toBe(3)
  })

  it('its clock comes only to one lying on the ground: carried, it catches nothing', () => {
    const eng = patch([
      { key: 'out', type: 'item/vessel/bucket/empty', x: 2, y: 1 },
      { key: 'held', type: 'item/vessel/bucket/empty', x: 2, y: 2, inside: 'actor' },
    ])
    rainy(eng)
    eng.world.state.tick = Math.ceil(eng.world.state.tick / 600) * 600 - 1
    for (let i = 0; i < 602; i++) eng.tick()
    expect(get(eng, 'out').type).toBe('item/vessel/bucket/water')
    expect(get(eng, 'held').type).toBe('item/vessel/bucket/empty')
  })
})

describe('the sprinkler', () => {
  it('takes a bucket poured into it, and each morning waters the growing crops two steps round it and spends a day', () => {
    const eng = patch([
      { key: 'sprinkler', type: 'fixture/farm/sprinkler', x: 2, y: 1 },
      { key: 'pail', type: 'item/vessel/bucket/water', x: 2, y: 2, heldBy: 'actor' },
      { key: 'near', type: 'fixture/crop/carrot/sprout', x: 3, y: 1 },
      { key: 'far', type: 'fixture/crop/carrot/sprout', x: 4, y: 3 },
    ], 'farmland')
    const w = eng.world
    period(eng, 'sprinkler', 'morning')
    expect(w.hasStatus({ e: 'near' }, 'watered')).toBe(false)
    eng.act('use', 'actor', { e: 'sprinkler' })
    expect(get(eng, 'pail').type).toBe('item/vessel/bucket/empty')
    expect(w.num(get(eng, 'sprinkler'), 'fill')).toBe(10)
    period(eng, 'sprinkler', 'morning')
    expect(w.hasStatus({ e: 'near' }, 'watered')).toBe(true)
    expect(w.hasStatus({ e: 'far' }, 'watered')).toBe(false)
    expect(w.num(get(eng, 'sprinkler'), 'fill')).toBe(9)
  })

  it('an empty flask filled at the water holds one draught, and poured into a sprinkler gives it one morning (docs/logs/0015)', () => {
    const eng = patch([
      { key: 'sprinkler', type: 'fixture/farm/sprinkler', x: 2, y: 1 },
      { key: 'vial', type: 'item/vessel/flask/empty', x: 1, y: 1, heldBy: 'actor' },
    ], 'grass', [1, 1])
    const w = eng.world
    eng.act('use', 'actor', w.cellRef(SANDBOX_MAP, 0, 0))
    expect(get(eng, 'vial').type).toBe('item/vessel/flask/water')
    // a flask holds no draughts: filled, it keeps no count of its own
    expect(get(eng, 'vial').props?.fill).toBeUndefined()
    eng.act('use', 'actor', { e: 'sprinkler' })
    expect(get(eng, 'vial').type).toBe('item/vessel/flask/empty')
    expect(w.num(get(eng, 'sprinkler'), 'fill')).toBe(1)
  })
})

describe('the millstone and the oven of a fire', () => {
  it('grinds five wheat into two flour at the millstone; flour over a lit fire is bread, and a loaf keeps its price', () => {
    const eng = patch([
      { key: 'mill', type: 'fixture/machine/millstone', x: 3, y: 2 },
      ...Array.from({ length: 5 }, (_, i) => ({ key: `wheat${i}`, type: 'item/material/wheat', x: 2, y: 2, inside: 'actor' })),
      { key: 'fire', type: 'fixture/light/campfire', x: 2, y: 1, statuses: ['lit'] },
    ])
    eng.controls.sync()
    // made at the millstone the act names (its panel, opened by a hand on it: life.ts STATIONS)
    eng.act('hands', 'actor', { e: 'mill' })
    expect(eng.world.fx).toContainEqual(expect.objectContaining({ t: 'panel', panel: 'station:mill', by: 'mill' }))
    expect(eng.controls.craft(RECIPE_BY_ID['mill/flour'], 'mill')).toBe(true)
    expect(eng.controls.count('item/material/flour')).toBe(2)
    expect(eng.controls.count('item/material/wheat')).toBe(0)
    const flour = eng.world.ofType('item/material/flour')[0]
    eng.act('use', 'actor', { e: 'fire' }, { instrument: { e: flour.id } })
    expect(eng.controls.count('item/food/bread')).toBe(1)
    expect(Math.round(priceOf('item/food/bread'))).toBe(6)
  })
})

describe('the cask', () => {
  it('takes apples one by one, sealed works two days, and gives a cider for each; another kind waits until it is empty', () => {
    const eng = patch([
      { key: 'cask', type: 'fixture/machine/cask', x: 2, y: 1 },
      ...Array.from({ length: 3 }, (_, i) => ({ key: `apple${i}`, type: 'item/food/apple', x: 2, y: 2, inside: 'actor' })),
      { key: 'berries', type: 'item/food/berries', x: 2, y: 2, inside: 'actor' },
    ])
    const w = eng.world
    for (let i = 0; i < 3; i++) eng.act('use', 'actor', { e: 'cask' }, { instrument: { e: `apple${i}` } })
    expect(w.num(get(eng, 'cask'), 'batch')).toBe(3)
    expect(w.get('apple0')).toBeUndefined()
    eng.act('use', 'actor', { e: 'cask' }, { instrument: { e: 'berries' } })
    expect(w.get('berries')).toBeDefined()
    expect(w.num(get(eng, 'cask'), 'batch')).toBe(3)
    eng.act('hands', 'actor', { e: 'cask' })
    expect(w.hasStatus({ e: 'cask' }, 'brewing')).toBe(true)
    expect(get(eng, 'cask').statuses!.brewing - w.state.tick).toBeGreaterThan(BREWS_FOR - 10)
    eng.queue({ kind: 'time/timer', host: { e: 'cask' }, roles: {}, params: { status: 'brewing' }, origin: 'world' })
    expect(lying(eng, 'item/food/cider')).toBe(3)
    expect(w.num(get(eng, 'cask'), 'batch')).toBe(0)
    expect(w.prop(get(eng, 'cask'), 'makes')).toBe('')
  })
})

describe('the waterwheel turns the millstone', () => {
  // water at (0,0); the wheel at (1,0) beside the water and the stone; the stone at (1,1), the water two steps from it
  const mill = (wheel = true, wheat = 10) => patch([
    { key: 'mill', type: 'fixture/machine/millstone', x: 1, y: 1 },
    ...(wheel ? [{ key: 'wheel', type: 'fixture/machine/waterwheel', x: 1, y: 0 }] : []),
    ...Array.from({ length: wheat }, (_, i) => ({ key: `wheat${i}`, type: 'item/material/wheat', x: 2, y: 1, inside: 'actor' })),
  ], 'grass', [2, 1])
  const put = (eng: Engine, n: number) => {
    for (let i = 0; i < n; i++) eng.act('use', 'actor', { e: 'mill' }, { instrument: { e: `wheat${i}` } })
  }

  it('takes wheat put into it, and grinds five into two of flour an hour, as long as five more are in it', () => {
    const eng = mill()
    const w = eng.world
    put(eng, 4)
    expect(w.num(get(eng, 'mill'), 'batch')).toBe(4)
    expect(w.hasStatus({ e: 'mill' }, 'grinding')).toBe(false)
    put(eng, 10)
    expect(w.num(get(eng, 'mill'), 'batch')).toBe(10)
    expect(w.hasStatus({ e: 'mill' }, 'grinding')).toBe(true)
    for (let i = 0; i <= MILLS_FOR; i++) eng.tick()
    expect(lying(eng, 'item/material/flour')).toBe(2)
    expect(w.num(get(eng, 'mill'), 'batch')).toBe(5)
    for (let i = 0; i <= MILLS_FOR; i++) eng.tick()
    expect(lying(eng, 'item/material/flour')).toBe(4)
    expect(w.num(get(eng, 'mill'), 'batch')).toBe(0)
    expect(w.hasStatus({ e: 'mill' }, 'grinding')).toBe(false)
  })

  it('without a wheel, or with no water near, the millstone takes nothing put into it: it is turned by hand', () => {
    const bare = mill(false)
    put(bare, 1)
    expect(bare.world.get('wheat0')).toBeDefined()
    expect(bare.world.num(get(bare, 'mill'), 'batch')).toBe(0)
    // the stone and the wheel moved off, away from the water
    const dry = mill()
    dry.author(() => {
      dry.relocate(get(dry, 'mill'), { map: SANDBOX_MAP, x: 3, y: 3 })
      dry.relocate(get(dry, 'wheel'), { map: SANDBOX_MAP, x: 3, y: 4 })
      dry.relocate(get(dry, 'actor'), { map: SANDBOX_MAP, x: 2, y: 3 })
    })
    put(dry, 1)
    expect(dry.world.get('wheat0')).toBeDefined()
  })

  it('stops with a full hopper and restarts when the wheel is set up again', () => {
    const eng = mill(true, 20)
    put(eng, 20)
    expect(eng.world.hasStatus({ e: 'mill' }, 'grinding')).toBe(true)
    const wheel = get(eng, 'wheel')
    eng.author(() => eng.world.create('item/tool/pickaxe', { on: 'hand', holder: 'actor' }, { id: 'pick' }))
    eng.act('use', 'actor', { e: 'wheel' }, { instrument: { e: 'pick' } })
    if (wheel.place.on !== 'inside') throw new Error('Expected a packed wheel')
    eng.act('take', 'actor', { e: wheel.place.holder }, { instrument: null, params: { into: 'contents' } })
    expect(wheel.place).toMatchObject({ on: 'inside', holder: 'actor' })
    for (let i = 0; i <= MILLS_FOR; i++) eng.tick()
    expect(lying(eng, 'item/material/flour')).toBe(0)
    expect(eng.world.hasStatus({ e: 'mill' }, 'grinding')).toBe(false)
    expect(eng.world.num(get(eng, 'mill'), 'batch')).toBe(20)
    eng.act('use', 'actor', eng.world.cellRef(SANDBOX_MAP, 1, 0), { instrument: { e: 'wheel' } })
    expect(wheel.place.on).toBe('tile')
    expect(eng.world.hasStatus({ e: 'mill' }, 'grinding')).toBe(true)
    for (let i = 0; i <= MILLS_FOR; i++) eng.tick()
    expect(lying(eng, 'item/material/flour')).toBe(2)
    expect(eng.world.num(get(eng, 'mill'), 'batch')).toBe(15)
  })

  it('does not grind inside a loose pack on the powered tile and resumes after rebuilding', () => {
    const eng = mill()
    const w = eng.world
    put(eng, 5)
    eng.author(() => w.create('item/tool/pickaxe', { on: 'hand', holder: 'actor' }, { id: 'pick' }))
    eng.act('use', 'actor', { e: 'mill' }, { instrument: { e: 'pick' } })
    const stone = get(eng, 'mill')
    if (stone.place.on !== 'inside') throw new Error('Expected a packed millstone')
    const pack = stone.place.holder
    for (let i = 0; i <= MILLS_FOR; i++) eng.tick()
    expect(lying(eng, 'item/material/flour')).toBe(0)
    expect(w.hasStatus({ e: 'mill' }, 'grinding')).toBe(false)
    expect(w.num(stone, 'batch')).toBe(5)
    eng.act('take', 'actor', { e: pack }, { instrument: null, params: { into: 'contents' } })
    expect(stone.place).toMatchObject({ on: 'inside', holder: 'actor' })
    eng.act('use', 'actor', w.cellRef(SANDBOX_MAP, 1, 1), { instrument: { e: 'mill' } })
    expect(w.hasStatus({ e: 'mill' }, 'grinding')).toBe(true)
  })

  it('waits without a timer until a ditch brings water back', () => {
    const eng = mill()
    const w = eng.world
    put(eng, 5)
    eng.author(() => {
      w.transform(w.get(w.cellRef(SANDBOX_MAP, 0, 0).e)!, 'tile/dirt')
      w.transform(w.get(w.cellRef(SANDBOX_MAP, 4, 1).e)!, 'tile/water')
      w.create('item/tool/shovel', { on: 'hand', holder: 'actor' }, { id: 'shovel' })
    })
    for (let i = 0; i <= MILLS_FOR; i++) eng.tick()
    expect(w.hasStatus({ e: 'mill' }, 'grinding')).toBe(false)
    eng.act('use', 'actor', w.cellRef(SANDBOX_MAP, 3, 1), { instrument: { e: 'shovel' } })
    expect(w.terrainAt(SANDBOX_MAP, 3, 1)).toBe('ditch')
    expect(w.hasStatus({ e: 'mill' }, 'grinding')).toBe(true)
    for (let i = 0; i <= MILLS_FOR; i++) eng.tick()
    expect(lying(eng, 'item/material/flour')).toBe(2)
  })
})

describe('the orchard', () => {
  it('a seedling planted grows into an apple tree, which bears; picked, three apples and it is bare again', () => {
    const eng = patch([{ key: 'seedling', type: 'item/seed/apple', x: 2, y: 2, heldBy: 'actor' }])
    const w = eng.world
    eng.act('use', 'actor', w.cellRef(SANDBOX_MAP, 2, 1))
    const tree = () => w.placedAt(SANDBOX_MAP, 2, 1).find((e) => e.type.startsWith('fixture/orchard/'))
    expect(tree()?.type).toBe('fixture/orchard/apple_sapling')
    // each stage's clock as its kind says (two days, then a day); its end played at once rather than waited for
    const ends = (lasts: number) => {
      const t = tree()!
      expect(t.statuses!.stage - w.state.tick).toBeGreaterThan(lasts - 10)
      eng.queue({ kind: 'time/timer', host: { e: t.id }, roles: {}, params: { status: 'stage' }, origin: 'world' })
    }
    ends(TREE_GROWS)
    expect(tree()?.type).toBe('fixture/orchard/apple_tree')
    ends(TICKS_PER_DAY)
    expect(tree()?.type).toBe('fixture/orchard/apple_fruiting')
    eng.act('hands', 'actor', { e: tree()!.id })
    expect(eng.controls.count('item/food/apple')).toBe(3)
    expect(tree()?.type).toBe('fixture/orchard/apple_tree')
  })
})

describe('the sheep', () => {
  const strike = (eng: Engine) =>
    eng.queue({ kind: 'impulse/strike', host: { e: 'sheep' }, roles: { actor: { e: 'actor' }, source: { e: 'actor' }, instrument: { e: 'sickle' } }, params: { power: 1 }, origin: 'world' })

  it('a fed sheep shorn with a sickle gives two wool and no wound; shorn, or unfed, it gives none', () => {
    const eng = patch([
      { key: 'sheep', type: 'actor/creature/animal/sheep', x: 2, y: 1 },
      { key: 'sickle', type: 'item/tool/sickle', x: 2, y: 2, heldBy: 'actor' },
    ])
    const w = eng.world
    strike(eng)
    expect(lying(eng, 'item/material/wool')).toBe(0)
    eng.queue({ kind: 'impulse/notify', host: { e: 'sheep' }, roles: { actor: { e: 'actor' } }, params: { what: 'fed' }, origin: 'world' })
    const hp = w.num(get(eng, 'sheep'), 'hp')
    strike(eng)
    expect(lying(eng, 'item/material/wool')).toBe(2)
    expect(w.hasStatus({ e: 'sheep' }, 'shorn')).toBe(true)
    expect(w.num(get(eng, 'sheep'), 'hp')).toBe(hp)
    strike(eng)
    expect(lying(eng, 'item/material/wool')).toBe(2)
  })
})

describe('the new things are priced from what they take', () => {
  it('flour from wheat, cider from apples, fruit wine from berries: none worth more than its makings and the work once', () => {
    expect(priceOf('item/material/flour')).toBeCloseTo((5 * priceOf('item/material/wheat') / 2) * 1.25)
    expect(priceOf('item/food/cider')).toBeCloseTo(priceOf('item/food/apple') * 1.25)
    expect(priceOf('item/food/fruit_wine')).toBeCloseTo(priceOf('item/food/berries') * 1.25)
  })
})
