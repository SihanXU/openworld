// A clock caught up after an absence stands for the hour it was due (docs/logs/0025): its event carries `at`, and the
// `weather` condition reads the weather of that hour, not of the hour one came back in.

import { describe, expect, it } from 'vitest'
import { RuleLibrary, buildSandbox, tickAt, type Rule } from '@openworld/engine'
import { BASE_RULES, buildOntology } from '../src/index.ts'

describe('a kept clock caught up reads the weather of the hour it stands for', () => {
  it('a stone counts the hours of rain while the clock jumped thirteen hours: two, though it is fine when it runs on', () => {
    const onto = buildOntology()
    onto.periods = [...(onto.periods ?? []), { name: 'test-rain', every: 600, kept: true, host: { type: 'item/material/stone' } }]
    const count: Rule = {
      id: 'test/rain-hours', source: { origin: 'base' }, host: { type: 'item/material/stone' }, on: 'time/period',
      tree: { if: { all: [{ param: { key: 'name', cmp: 'test-rain' } }, { weather: ['rain'] }] }, then: { do: [{ op: 'addProp', key: 'wet', delta: 1 }] }, else: 'inherit' },
    }
    const eng = buildSandbox({ terrain: [['grass', 'grass'], ['grass', 'grass']], entities: [{ key: 'actor', type: 'actor/person/player', x: 0, y: 0 }, { key: 'stone', type: 'item/material/stone', x: 1, y: 1 }], event: {} }, onto, new RuleLibrary([...BASE_RULES, count]))
    const w = eng.world
    w.state.tick = tickAt(2, 7)
    for (let i = 0; i < 2; i++) eng.tick()
    w.weather = [{ day: 2, from: 9, to: 11, weather: 'rain' }, { day: 2, weather: 'sun' }]
    w.state.tick = tickAt(2, 20)
    for (let i = 0; i < 40; i++) eng.tick()
    expect(w.calendar().weather).toBe('sun')
    expect(w.num(w.get('stone')!, 'wet', 0)).toBe(2)
  })
})
