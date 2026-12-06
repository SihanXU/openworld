// The trial grounds (docs/trial.md): a run of its own from the title, at a start of the world's; its panel's acts
// (client src/trial.ts) take up any profession on any path with its skills, and set down any creature or boss.
import '../../client/src/register.ts'
import { describe, expect, it } from 'vitest'
import { Game, OFFHAND, RuleLibrary, skillsOf, type Entity } from '@openworld/engine'
import { knownActives, skillbar } from '@openworld/modules'
import { BASE_RULES, BOSSES, PATHS, SKILL_PROFESSIONS, STORY_RULES, TRIAL, buildOntology, decodeChunk } from '@openworld-game/content'
import { DUMMY_HP, SPARE_POINTS, applyTrial, trialCreatures, trialSkills } from '../../client/src/trial.ts'
import { buildFord } from '../src/demo/world.ts'

const { index, chunks } = buildFord()
const files = new Map(chunks.map((c) => [c.map.id, c]))

function trial(grounds = true): Game {
  const game = Game.create(index, buildOntology(), new RuleLibrary([...BASE_RULES, ...STORY_RULES]), grounds ? TRIAL.start : undefined)
  for (const id of game.neededMaps()) game.loadChunk(decodeChunk(structuredClone(files.get(id)!)))
  return game
}
const tick = (game: Game, n: number) => { for (let i = 0; i < n; i++) game.engine.tick() }
const called = (game: Game) => game.engine.world.entitiesOnMap(TRIAL.map).filter((e) => e.tags?.includes('trial:called'))

describe('the trial grounds', () => {
  it('begin at their own start, on a field linked to nothing, with nothing begun of the story and no guide', () => {
    const game = trial()
    const w = game.engine.world
    expect(w.posOf(w.player)).toMatchObject({ map: TRIAL.map, x: TRIAL.spawn[0], y: TRIAL.spawn[1] })
    expect(w.num(w.player, 'level')).toBe(TRIAL.level)
    expect(index.maps.find((m) => m.id === TRIAL.map)!.portals).toEqual([])
    tick(game, 300)
    expect(game.engine.quests.active()).toEqual([])
    expect(w.posOf(w.player)?.map).toBe(TRIAL.map)
  })

  it('take up every profession on every path, to the third, its skills learned and laid on the bar, its weapon in hand', () => {
    const game = trial()
    const eng = game.engine, w = eng.world, p = w.player
    for (const role of SKILL_PROFESSIONS)
      for (const path of [undefined, ...PATHS[role.id].map((x) => x.id)])
        for (const tier of path ? [2, 3] as const : [1] as const) {
          expect(applyTrial(game, { op: 'profession', id: role.id, ...(path && { path }), tier, learn: true }), `${role.id} ${path} ${tier}`).toBe(true)
          const own = trialSkills(role.id, path, tier)
          const have = new Set(skillsOf(p))
          expect(own.filter((s) => !have.has(s.id)).map((s) => s.id), `${role.id} ${path} ${tier}`).toEqual([])
          // nothing of another profession's, nor of another path's
          expect([...have].filter((id) => !own.some((s) => s.id === id))).toEqual([])
          expect([w.prop(p, 'profession'), w.prop(p, 'path'), w.num(p, 'advancement')]).toEqual([role.id, path, tier])
          expect(w.num(p, 'skillPoints')).toBe(SPARE_POINTS)
          expect(w.get(p.held)?.type).toBe(role.weapon!.type)
          expect(w.get(w.prop(p, OFFHAND) as string)?.type).toBe(role.offhand!.type)
          // one weapon and one off-hand piece carried, the old profession's gone
          expect((p.contents ?? []).map((id) => w.get(id)!).filter((e) => e.type.startsWith('item/weapon/') || e.type === role.offhand!.type).length).toBeLessThanOrEqual(1)
          const bar = skillbar(eng).filter(Boolean)
          expect(bar.length).toBe(Math.min(6, knownActives(eng, p).length))
          expect(bar.length).toBeGreaterThan(0)
        }
  })

  it('give the points instead when the skills are not to be learned', () => {
    const game = trial()
    const w = game.engine.world, p = w.player
    applyTrial(game, { op: 'profession', id: 'cleric', path: 'paladin', tier: 3, learn: false })
    expect(skillsOf(p)).toEqual([])
    const cost = trialSkills('cleric', 'paladin', 3).reduce((n, s) => n + (s.cost ?? 1), 0)
    expect(w.num(p, 'skillPoints')).toBe(SPARE_POINTS + cost)
    expect(applyTrial(game, { op: 'profession', id: 'cleric', path: 'nowhere', tier: 2, learn: true })).toBe(false)
  })

  it('set down every creature kind on the field: one that comes at one, one that answers, a dummy that stands', () => {
    const game = trial()
    const eng = game.engine, w = eng.world, p = w.player
    applyTrial(game, { op: 'profession', id: 'swordsman', tier: 1, learn: true })
    const kinds = trialCreatures(w.onto.data.types)
    expect(kinds.length).toBeGreaterThan(20)
    for (const type of kinds) {
      expect(applyTrial(game, { op: 'creature', type, count: 1, mode: 'still' }), type).toBe(true)
      const made = called(game).at(-1)!
      expect(made.type).toBe(type)
      const [fx, fy, fw, fh] = TRIAL.field
      expect(made.place).toMatchObject({ map: TRIAL.map })
      const at = w.posOf(made)!
      expect(at.x >= fx && at.x < fx + fw && at.y >= fy && at.y < fy + fh).toBe(true)
      expect(w.num(made, 'hp')).toBe(DUMMY_HP)
    }
    // a boss's body is no creature of the list: it is set down whole
    expect(applyTrial(game, { op: 'creature', type: BOSSES[0].type, count: 1, mode: 'fight' })).toBe(false)
    applyTrial(game, { op: 'clear' })
    expect(called(game)).toEqual([])
    // a dummy stands and takes blows, struck or not, and never answers one; a wolf that comes at one, comes
    const hp = () => w.num(p, 'hp')
    applyTrial(game, { op: 'creature', type: 'actor/creature/beast/wolf', count: 3, mode: 'still' })
    expect(called(game).length).toBe(3)
    tick(game, 200)
    expect(hp()).toBe(w.num(p, 'maxHp'))
    const dummy = called(game)[0], me = w.posOf(p)!
    eng.author(() => w.place(dummy, { on: 'tile', map: TRIAL.map, x: me.x, y: me.y - 1 }))
    p.facing = 'up'
    for (let i = 0; i < 20; i++) (eng.controls.strike(), tick(game, 10))
    expect(w.num(dummy, 'hp')).toBeLessThan(DUMMY_HP)
    expect(w.posOf(dummy)).toMatchObject({ x: me.x, y: me.y - 1 })
    expect(hp()).toBe(w.num(p, 'maxHp'))
    applyTrial(game, { op: 'clear' })
    applyTrial(game, { op: 'creature', type: 'actor/creature/beast/wolf', count: 1, mode: 'fight' })
    tick(game, 300)
    expect(hp()).toBeLessThan(w.num(p, 'maxHp'))
    applyTrial(game, { op: 'heal' })
    expect(hp()).toBe(w.num(p, 'maxHp'))
  })

  it('set down every boss, one at a time, and its fight begins', () => {
    const game = trial()
    const eng = game.engine, w = eng.world
    applyTrial(game, { op: 'profession', id: 'mage', path: 'pyromancer', tier: 3, learn: true })
    applyTrial(game, { op: 'god', on: true })
    for (const b of BOSSES) {
      expect(applyTrial(game, { op: 'boss', id: b.id }), b.id).toBe(true)
      const bosses = w.entitiesOnMap(TRIAL.map).filter((e) => e.boss)
      expect(bosses.map((e) => e.type)).toEqual([b.type])
      tick(game, 120)
      const body = w.entitiesOnMap(TRIAL.map).find((e) => e.boss) as Entity | undefined
      expect(body?.boss?.action, b.id).not.toBe('idle')
    }
    expect(w.num(w.player, 'hp')).toBe(w.num(w.player, 'maxHp'))
  })

  it('do nothing outside the trial grounds', () => {
    const game = trial(false)
    expect(applyTrial(game, { op: 'profession', id: 'assassin', tier: 1, learn: true })).toBe(false)
    expect(applyTrial(game, { op: 'creature', type: 'actor/creature/beast/wolf', count: 1, mode: 'fight' })).toBe(false)
  })
})
