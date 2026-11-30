// The irrigation ditch (docs/logs/0019): a shovel digs it from water, a cell at a time; a bucket fills there; a crop
// right beside it has water at every stage; a shovel fills it in again. Played through the player's keys.

import { describe, expect, it } from 'vitest'
import { RuleLibrary, SANDBOX_MAP, buildSandbox, type Engine, type Key } from '@openworld/engine'
import { BASE_RULES, buildOntology } from '../src/index.ts'

const onto = buildOntology()
const HOURS = 600

/** A patch drawn row by row (W water, - ditch, . grass, m farmland), these things on it, the player at `at` facing up. */
function ground(rows: string[], at: [number, number], things: { key: string; type: string; x: number; y: number }[] = []): Engine {
  const T: Record<string, string> = { W: 'water', '-': 'ditch', '.': 'grass', m: 'farmland' }
  const eng = buildSandbox({ terrain: rows.map((r) => [...r].map((c) => T[c])), entities: [{ key: 'actor', type: 'actor/person/player', x: at[0], y: at[1] }, ...things], event: {} }, onto, new RuleLibrary(BASE_RULES))
  eng.world.get('actor')!.facing = 'up'
  return eng
}
const standAt = (eng: Engine, x: number, y: number) => {
  eng.relocate(eng.world.get('actor')!, { map: SANDBOX_MAP, x, y })
  eng.world.get('actor')!.facing = 'up'
}
/** Press a key at the cell in front holding a fresh `type`; the defined rules the chain resolved to. */
const press = (eng: Engine, key: Key, type: string): string[] => {
  const w = eng.world
  eng.author(() => {
    const old = w.get(w.player.held)
    if (old) w.destroy(old)
    w.author(() => w.create(type, { on: 'hand', holder: 'actor' }))
  })
  eng.controls.sync()
  const plan = eng.controls.plan(key)
  eng.trace.length = 0
  if (plan) eng.controls.run(plan, true)
  return eng.trace.filter((t) => t.defined && t.rule).map((t) => t.rule!)
}
const wait = (eng: Engine, ticks: number) => {
  for (let i = 0; i < ticks; i++) eng.tick()
}
const terrain = (eng: Engine, x: number, y: number) => eng.world.terrainAt(SANDBOX_MAP, x, y)
const SHOVEL = 'item/tool/shovel'

describe('the irrigation ditch', () => {
  it('is dug with a shovel from the water out, a cell at a time; never where no water is beside', () => {
    const eng = ground(['W...', '.mmm', '....'], [1, 1])
    // (1,0) lies beside the water: dug
    expect(press(eng, 'use', SHOVEL)).toContain('farm/till')
    expect(terrain(eng, 1, 0)).toBe('ditch')
    // (3,1): nothing wet beside it yet — the ground stays as it was
    standAt(eng, 3, 2)
    press(eng, 'use', SHOVEL)
    expect(terrain(eng, 3, 1)).toBe('farmland')
    // (2,0) beside the new ditch, then (3,0), then (3,1) beside that: the ditch reaches the field
    standAt(eng, 2, 1)
    press(eng, 'use', SHOVEL)
    standAt(eng, 3, 1)
    press(eng, 'use', SHOVEL)
    standAt(eng, 3, 2)
    press(eng, 'use', SHOVEL)
    expect([terrain(eng, 2, 0), terrain(eng, 3, 0), terrain(eng, 3, 1)]).toEqual(['ditch', 'ditch', 'ditch'])
  })

  it('fills a bucket, and is filled in again with a shovel', () => {
    const eng = ground(['W-..', '....'], [1, 1])
    expect(press(eng, 'use', 'item/vessel/bucket/empty')).toContain('use/fill')
    expect(eng.world.get(eng.world.player.held)?.type).toBe('item/vessel/bucket/water')
    expect(press(eng, 'use', SHOVEL)).toContain('farm/fill-ditch')
    expect(terrain(eng, 1, 0)).toBe('dirt')
  })

  it('waters a crop right beside it at every stage, with no bucket; not one only diagonal to it', () => {
    // the ditch runs along the top; (1,1) is under it, (3,1) only diagonal to its end at (2,0)
    const eng = ground(['W--.', '.m.m', '....'], [0, 2], [
      { key: 'beside', type: 'fixture/crop/wheat/sprout', x: 1, y: 1 },
      { key: 'diagonal', type: 'fixture/crop/wheat/sprout', x: 3, y: 1 },
    ])
    wait(eng, 24 * HOURS)
    expect(eng.world.get('beside')?.type).toBe('fixture/crop/wheat/ripe')
    expect(eng.world.get('diagonal')?.type).toBe('fixture/crop/wheat/sprout')
  })

  it('shows its water on a crop beside it once the first stage is grown, and spends it on the last', () => {
    const eng = ground(['W-.', '.m.', '...'], [0, 2], [{ key: 'crop', type: 'fixture/crop/wheat/sprout', x: 1, y: 1 }])
    let young = false
    for (let i = 0; i < 24 * HOURS && !young; i++) {
      eng.tick()
      young = eng.world.get('crop')?.type === 'fixture/crop/wheat/young'
    }
    expect(young).toBe(true)
    expect(eng.world.hasStatus({ e: 'crop' }, 'watered')).toBe(true)
    wait(eng, 24 * HOURS)
    expect(eng.world.get('crop')?.type).toBe('fixture/crop/wheat/ripe')
    expect(eng.world.hasStatus({ e: 'crop' }, 'watered')).toBe(false)
  })
})
