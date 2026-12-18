// The rule condition that looks around its host (docs/logs/0018): `count … in: 'area'` counts the things in the cells
// within a radius, steps along the grid, the ground of those cells included, its own cell left out.

import { describe, expect, it } from 'vitest'
import { RuleLibrary, buildSandbox, evalCond, validatePatch, type Cond, type Engine, type Rule } from '@openworld/engine'
import { BASE_RULES, buildOntology } from '../src/index.ts'

const onto = buildOntology()

/** A 5×5 patch of grass, water at the top-left corner, a stone at (1,1) and another at (3,3). */
function patch(): Engine {
  const terrain = Array.from({ length: 5 }, (_, y) => Array.from({ length: 5 }, (_, x) => (x === 0 && y === 0 ? 'water' : 'grass')))
  return buildSandbox({
    terrain,
    entities: [
      { key: 'actor', type: 'actor/person/player', x: 4, y: 0 },
      { key: 'near', type: 'item/material/stone', x: 1, y: 0 },
      { key: 'mid', type: 'item/material/stone', x: 1, y: 1 },
      { key: 'far', type: 'item/material/stone', x: 3, y: 3 },
    ],
    event: {},
  }, onto, new RuleLibrary(BASE_RULES))
}
const water = (radius: number): Cond => ({ count: { role: 'host', in: 'area', radius, match: { type: 'tile', tags: ['water'] }, cmp: { gte: 1 } } })
const holds = (eng: Engine, key: string, c: Cond) => evalCond(c, { host: eng.world.view({ e: key })! }, eng.world)

describe('a rule can ask what lies around its host', () => {
  it('finds the ground beside it within its radius, counted in steps along the grid', () => {
    const eng = patch()
    expect(holds(eng, 'near', water(1))).toBe(true) // one step from the water
    expect(holds(eng, 'mid', water(1))).toBe(false) // two steps (diagonal is two)
    expect(holds(eng, 'mid', water(2))).toBe(true)
    expect(holds(eng, 'far', water(3))).toBe(false) // six steps
  })

  it('counts the things around it, not itself, and no farther than three', () => {
    const eng = patch()
    const stones = (radius: number, n: number): Cond => ({ count: { role: 'host', in: 'area', radius, match: { type: 'item/material/stone' }, cmp: { eq: n } } })
    expect(holds(eng, 'mid', stones(1, 1))).toBe(true) // the stone at (1,0), not itself
    expect(holds(eng, 'mid', stones(3, 1))).toBe(true) // (3,3) is four steps away: beyond any radius
    expect(holds(eng, 'mid', stones(9, 1))).toBe(true) // clamped to three
  })

  it('is checked: an area needs a radius of 1–3, and only an area takes one', () => {
    const rule = (c: Cond): Rule => ({ id: 'test/around', host: { type: 'item/material/stone' }, on: 'act/use', hole: 'test/hole', tree: { if: c, then: { do: [] }, else: { do: [] } } })
    const check = (c: Cond) => validatePatch({ artifacts: [{ kind: 'rule', rule: rule(c) }] }, { ontology: onto, library: new RuleLibrary() }).errors.filter((e) => e.includes('.count'))
    expect(check(water(2))).toEqual([])
    expect(check(water(4)).some((e) => e.includes('radius must be 1–3'))).toBe(true)
    expect(check({ count: { role: 'host', in: 'area', cmp: { eq: 1 } } } as Cond).some((e) => e.includes('radius must be 1–3'))).toBe(true)
    expect(check({ count: { role: 'host', in: 'tile', radius: 2, cmp: { eq: 1 } } }).some((e) => e.includes('only for in: area'))).toBe(true)
  })
})
