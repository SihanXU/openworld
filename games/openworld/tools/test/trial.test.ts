// The trial grounds (docs/trial.md): a run of its own from the title, at a start of the world's; its panel's acts
// (client src/trial.ts) take up any profession on any path with its skills, and set down any creature or boss.
import '../../client/src/register.ts'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Game, OFFHAND, RuleLibrary, learnSkill, offhandOf, skillsOf, snapshot, weaponOf, type Entity } from '@openworld/engine'
import { cast, castLeft, chooseProfession, combatStrike, itemProfession, knownActives, rangeBonus, setSkill, skillbar } from '@openworld/modules'
import { catalog, game as client, itemPicture, setTrialRun } from '@openworld/runtime/src/game.ts'
import { basicActions } from '@openworld/runtime/src/render/fx/weapon-motion.ts'
import { TRIAL_WEAPONS } from '../../client/src/trial-weapons.ts'
import { BASE_RULES, BOSSES, LEGENDARY_ARMS, PATHS, PROFESSION_BY_ID, SKILLS, SKILL_BY_ID, SKILL_PROFESSIONS, STORY_RULES, TRIAL, buildOntology, decodeChunk } from '@openworld-game/content'
import { DUMMY_HP, SPARE_POINTS, applyTrial, trialCreatures, trialSkills } from '../../client/src/trial.ts'
import { buildFord } from '../src/demo/world.ts'

const { index, chunks } = buildFord()
const files = new Map(chunks.map((c) => [c.map.id, c]))

afterEach(() => setTrialRun(false))

function trial(grounds = true): Game {
  setTrialRun(grounds)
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

describe('profession weapon trials', () => {
  const target = (game: Game) => {
    const eng = game.engine, w = eng.world, p = w.player
    const [x, y] = [24, 16]
    eng.author(() => eng.teleport(p, { map: TRIAL.map, x, y }))
    p.facing = 'right'
    return eng.author(() => w.create('actor/creature/slime/green_slime', { on: 'tile', map: TRIAL.map, x: x + 3, y }, { props: { hp: DUMMY_HP, maxHp: DUMMY_HP } }))
  }

  it('keeps one item, one off-hand, the same skills and the same bar across all 25 pictures', () => {
    const game = trial(), eng = game.engine, w = eng.world, p = w.player
    const names = new Set<string>()
    for (const role of SKILL_PROFESSIONS) {
      const id = role.id
      expect(applyTrial(game, { op: 'profession', id, tier: 1, sample: 1, learn: true })).toBe(true)
      const bar = skillbar(eng), skills = skillsOf(p), points = w.num(p, 'skillPoints')
      const hand = p.held, offhand = offhandOf(w, p)?.id
      expect(TRIAL_WEAPONS[id]).toHaveLength(5)
      for (const entry of TRIAL_WEAPONS[id]) {
        expect(applyTrial(game, { op: 'weapon', id, sample: entry.sample })).toBe(true)
        const arm = weaponOf(w, p)!
        expect([arm.id, arm.type, offhandOf(w, p)?.id]).toEqual([hand, entry.type, offhand])
        expect(itemProfession(w, arm)).toBe(id)
        expect(w.hasTag(arm, 'weapon')).toBe(true)
        expect(w.prop(arm, 'relic')).toBeUndefined()
        if (id === 'cleric') expect(w.hasTag(arm, 'holy')).toBe(true)
        if (id === 'mage') expect(w.hasTag(arm, 'arcane')).toBe(true)
        const frame = snapshot(eng)
        expect(frame.player.held).toMatchObject({ id: hand, sprite: entry.sprite, name: entry.name })
        expect(itemPicture(frame.player.held!)).toMatchObject({ img: 'lsw/Items/TrialWeapons.png', x: (entry.sample - 1) * 16, w: 16, h: 16 })
        expect(entry.picture.hand?.img).toBe('lsw/Items/TrialHands.png')
        if (id === 'cleric') expect(entry.picture.swing).toBe('seal')
        if (id === 'ranger') {
          expect(entry.picture.swing).toBe(entry.sample < 4 ? 'shoot' : 'recoil')
          expect(entry.picture.burst ?? 1).toBe(entry.sample === 5 ? 3 : 1)
        }
        names.add(entry.sprite)
        expect([skillbar(eng), skillsOf(p), w.num(p, 'skillPoints')]).toEqual([bar, skills, points])
        expect((p.contents ?? []).map((eid) => w.get(eid)).filter((q) => q && w.hasTag(q, 'weapon'))).toHaveLength(0)
      }
    }
    expect(names.size).toBe(25)
    const before = structuredClone(snapshot(eng).player)
    for (const sample of [0, 1.5, 6, NaN]) {
      expect(applyTrial(game, { op: 'weapon', id: 'cleric', sample })).toBe(false)
      expect(applyTrial(game, { op: 'profession', id: 'mage', tier: 1, sample, learn: true })).toBe(false)
    }
    expect(applyTrial(game, { op: 'weapon', id: 'ranger', sample: 5 })).toBe(false)
    expect(snapshot(eng).player).toEqual(before)
    const outside = trial(false)
    expect(applyTrial(outside, { op: 'weapon', id: 'ranger', sample: 5 })).toBe(false)
    expect(outside.engine.world.onto.hasType(TRIAL_WEAPONS.ranger[4].type)).toBe(false)
  })

  it('keeps sample artwork, labels and definitions out of the campaign after leaving the trial', () => {
    const shared = buildOntology()
    const make = (start?: string) => {
      const run = Game.create(index, shared, new RuleLibrary([...BASE_RULES, ...STORY_RULES]), start)
      for (const id of run.neededMaps()) run.loadChunk(decodeChunk(structuredClone(files.get(id)!)))
      return run
    }
    const base = catalog()
    const yard = make(TRIAL.start)
    setTrialRun(true)
    for (const [id, samples] of Object.entries(TRIAL_WEAPONS)) {
      expect(applyTrial(yard, { op: 'profession', id, tier: 1, learn: false, sample: 1 })).toBe(true)
      for (const piece of samples) {
        expect(applyTrial(yard, { op: 'weapon', id, sample: piece.sample })).toBe(true)
        expect(yard.engine.world.onto.hasType(piece.type)).toBe(true)
        expect(catalog().items[piece.sprite]).toEqual(piece.picture)
        expect(base.items[piece.sprite]).toBeUndefined()
      }
    }
    setTrialRun(false)
    const story = make()
    expect(catalog()).toBe(base)
    const data = client()
    const sources = JSON.stringify([data.items, data.crafting, data.skills, LEGENDARY_ARMS, story.save(), shared.types])
    for (const piece of Object.values(TRIAL_WEAPONS).flat()) {
      expect(story.engine.world.onto.hasType(piece.type)).toBe(false)
      expect(base.itemIcons?.[piece.sprite]).toBeUndefined()
      expect(sources.includes(piece.type), piece.type).toBe(false)
      expect(sources.includes(piece.sprite), piece.sprite).toBe(false)
    }
    // Some samples intentionally share names with real relics. These two
    // working labels have no such counterpart in the campaign.
    for (const gun of TRIAL_WEAPONS.ranger.slice(3)) {
      expect(sources.includes(JSON.stringify(gun.name))).toBe(false)
    }
    // The wall-clock timestamp changes on every save, even without a tick.
    const persisted = () => JSON.stringify({ ...story.save(), savedAt: undefined })
    const before = persisted()
    expect(applyTrial(story, { op: 'profession', id: 'ranger', tier: 1, learn: true, sample: 5 })).toBe(false)
    expect(applyTrial(story, { op: 'weapon', id: 'ranger', sample: 4 })).toBe(false)
    expect(persisted() === before).toBe(true)
  })

  it('aims every bow, barrel and staff at the clicked cell without moving the player or multiplying hits', () => {
    const game = trial(), eng = game.engine, w = eng.world, p = w.player
    vi.spyOn(w, 'rand').mockReturnValue(0.99)
    const lanes = [[3, 2], [-2, -3], [3, -3], [-3, 3], [1, 3]]
    for (const id of ['ranger', 'mage']) {
      applyTrial(game, { op: 'profession', id, tier: 1, sample: 1, learn: true })
      const slime = target(game)
      for (const [i, [dx, dy]] of lanes.entries()) {
        const sample = i + 1
        applyTrial(game, { op: 'weapon', id, sample })
        const at = { x: 24 + dx, y: 16 + dy }
        eng.author(() => w.place(slime, { on: 'tile', map: TRIAL.map, ...at }))
        const plan = eng.controls.plan('primary', { ...at, stack: [{ e: slime.id }] })
        expect(plan, id + sample).toMatchObject({ attack: true, target: { e: slime.id } })
        w.fx = []
        eng.setCooldown('atk:' + p.id, 0)
        eng.controls.swing(plan!)
        const bolt = w.fx.filter(e => e.t === 'vfx' && e.fx.startsWith('bolt:'))
        expect(bolt, id + sample).toHaveLength(1)
        expect(bolt[0]).toMatchObject({ offset: [dx, dy], target: slime.id })
        expect(w.fx.filter(e => e.t === 'damage' && e.who === slime.id)).toHaveLength(1)
        expect(w.posOf(p)).toMatchObject({ x: 24, y: 16 })
      }
      eng.author(() => w.place(slime, { on: 'tile', map: TRIAL.map, x: 36, y: 16 }))
    }
  })

  it('uses the same pointer for the centre lane, a spell and the held repeat, even away from 45 degrees', () => {
    for (const id of ['ranger', 'mage']) {
      const game = trial(), eng = game.engine, w = eng.world, p = w.player
      applyTrial(game, { op: 'profession', id, tier: 1, sample: 5, learn: true })
      const slime = target(game)
      const aim = { x: 21, y: 18 }
      eng.author(() => w.place(slime, { on: 'tile', map: TRIAL.map, ...aim }))
      expect(setSkill(eng, 0, id === 'ranger' ? 'multishot' : 'frost-bolt')).toBe(true)
      w.fx = []
      expect(cast(eng, 0, p, aim)).toBe(true)
      const shot = w.fx.find(e => e.t === 'cast')
      if (shot?.t !== 'cast') throw Error('missing cast')
      expect(shot.lines?.[0]).toMatchObject({ offset: [-3, 2], len: 3 })
      expect(shot.hits?.filter(h => h.id === slime.id)).toHaveLength(1)
      expect(p.facing).toBe('left')
      const first = eng.controls.plan('primary', aim)!
      const next = { x: 26, y: 13 }
      eng.author(() => w.place(slime, { on: 'tile', map: TRIAL.map, ...next }))
      w.fx = []
      eng.controls.again(first, next)
      expect(w.fx.find(e => e.t === 'vfx' && e.fx.startsWith('bolt:'))).toMatchObject({ offset: [2, -3], target: slime.id })
    }
  })

  it('matches the marker for each melee weapon on a diagonal neighbour', () => {
    for (const id of ['assassin', 'cleric', 'swordsman']) {
      const game = trial(), eng = game.engine, w = eng.world
      applyTrial(game, { op: 'profession', id, tier: 1, sample: 5, learn: true })
      const slime = target(game)
      const aim = { x: 25, y: 17 }
      eng.author(() => w.place(slime, { on: 'tile', map: TRIAL.map, ...aim }))
      const item = TRIAL_WEAPONS[id][4].picture
      w.fx = []
      eng.controls.swing(eng.controls.plan('primary', aim)!)
      const [swing] = basicActions(w.fx, w.player.id, item.swing, item.burst, item.carry)
      expect(swing.cue.offset, id).toEqual([1, 1])
      expect(swing.mark, id).toMatchObject({ ...aim, fx: 'hit' })
      expect(swing.damage?.who).toBe(slime.id)
    }
  })

  it('keeps a multishot fan out of solid side cells and the outer lane beyond a wall', () => {
    const game = trial(), eng = game.engine, w = eng.world
    applyTrial(game, { op: 'profession', id: 'ranger', tier: 1, sample: 5, learn: true })
    const slime = target(game)
    eng.author(() => w.place(slime, { on: 'tile', map: TRIAL.map, x: 26, y: 17 }))
    const wall = vi.spyOn(w, 'blocked').mockImplementation((_map, x, y) => (x === 25 && y === 16) || (x === 24 && y === 17))
    expect(setSkill(eng, 0, 'multishot')).toBe(true)
    w.fx = []
    expect(cast(eng, 0, w.player, { x: 27, y: 19 })).toBe(true)
    const volley = w.fx.find(e => e.t === 'cast')
    if (volley?.t !== 'cast') throw Error('missing volley')
    expect(volley.lines?.map(l => l.x)).toEqual([24, 23, 22])
    expect(volley.hits ?? []).toEqual([])
    expect(w.num(slime, 'hp')).toBe(DUMMY_HP)
    wall.mockRestore()
  })

  it('carries the bearing of the first hit into both chain shows', () => {
    for (const id of ['ranger', 'mage']) {
      const game = trial(), eng = game.engine, w = eng.world
      if (id === 'ranger') applyTrial(game, { op: 'profession', id, path: 'skirmisher', tier: 3, sample: 5, learn: true })
      else applyTrial(game, { op: 'profession', id, tier: 1, sample: 2, learn: true })
      const slime = target(game), aim = { x: 28, y: 13 }
      eng.author(() => w.place(slime, { on: 'tile', map: TRIAL.map, ...aim }))
      expect(setSkill(eng, 0, id === 'ranger' ? 'ricochet' : 'chain-lightning')).toBe(true)
      w.fx = []
      expect(cast(eng, 0, w.player, aim)).toBe(true)
      expect(w.fx.find(f => f.t === 'cast')).toMatchObject({
        dir: 'right', lines: [{ len: 4, offset: [4, -3] }], hits: [{ id: slime.id }],
      })
    }
  })

  it('aims from a head pixel, rejects a stale hover and fires diagonally with Space', () => {
    const game = trial(), eng = game.engine, w = eng.world, p = w.player
    applyTrial(game, { op: 'profession', id: 'ranger', tier: 1, sample: 5, learn: true })
    const first = target(game)
    const second = eng.author(() => w.create(first.type, { on: 'tile', map: TRIAL.map, x: 21, y: 13 }, { props: { hp: DUMMY_HP, maxHp: DUMMY_HP } }))
    const pointer = { x: 21, y: 12, stack: [{ e: second.id }] }
    const plan = eng.controls.planFor('primary', pointer, undefined, { e: first.id })!
    expect(plan.target).toEqual({ e: second.id })
    expect(plan.at).toMatchObject({ x: 21, y: 13 })
    const before = structuredClone(p)
    expect(eng.shotGuide(p, plan.at, plan.target)).toEqual({ x: 21, y: 13, blocked: false })
    expect(p).toEqual(before)
    w.fx = []
    eng.controls.strike({ x: 23, y: 15 })
    expect(w.fx.find(f => f.t === 'vfx' && f.fx.startsWith('bolt:'))).toMatchObject({ target: second.id, offset: [-3, -3] })
    expect(w.fx.filter(f => f.t === 'damage' && f.who === second.id)).toHaveLength(1)
    expect(w.posOf(p)).toMatchObject({ x: 24, y: 16 })
  })

  it('aims past an empty cell, stops at the first body and leaves an unobstructed miss silent on contact', () => {
    const game = trial(), eng = game.engine, w = eng.world, p = w.player
    applyTrial(game, { op: 'profession', id: 'ranger', tier: 1, sample: 5, learn: true })
    const slime = target(game)
    eng.author(() => w.place(slime, { on: 'tile', map: TRIAL.map, x: 28, y: 18 }))
    const aim = { x: 26, y: 17 }
    const plan = eng.controls.plan('primary', aim)!
    expect(plan).toMatchObject({ whiff: true })
    w.fx = []
    eng.controls.swing(plan)
    expect(w.fx.find(f => f.t === 'vfx' && f.fx.startsWith('bolt:'))).toMatchObject({ target: slime.id, offset: [4, 2] })
    eng.setCooldown('atk:' + p.id, 0)
    w.fx = []
    const miss = eng.controls.plan('primary', { x: 22, y: 17 })!
    eng.controls.swing(miss)
    const [shot] = basicActions(w.fx, p.id, 'recoil', 3)
    expect(shot.length).toBe(8)
    expect(shot.cue.offset).toEqual([-8, 4])
    expect(shot.damage).toBeUndefined()
  })

  it('protects the selected target behind closed corners, side walls and bodies on an oblique ray', () => {
    const game = trial(), eng = game.engine, w = eng.world, p = w.player
    applyTrial(game, { op: 'profession', id: 'ranger', tier: 1, sample: 5, learn: true })
    const slime = target(game)
    const solid = vi.spyOn(w, 'blocked')
    const wall = new Set<string>()
    solid.mockImplementation((_map, x, y) => wall.has(x + ',' + y))
    const shoot = (dx: number, dy: number) => {
      eng.author(() => w.place(slime, { on: 'tile', map: TRIAL.map, x: 24 + dx, y: 16 + dy }))
      w.fx = []
      eng.attack(p, { e: slime.id })
      return w.fx.filter(f => f.t === 'damage' && f.who === slime.id).length
    }
    wall.add('25,16')
    expect(shoot(3, 2)).toBe(0)
    expect(shoot(3, 3)).toBe(1)
    wall.add('24,17')
    expect(shoot(3, 3)).toBe(0)
    expect(eng.shotGuide(p, w.posOf(slime)!, { e: slime.id })).toEqual({ x: 24, y: 16, blocked: true })
    wall.clear()
    wall.add('26,17')
    expect(shoot(3, 2)).toBe(0)
    wall.clear()
    eng.author(() => w.create(slime.type, { on: 'tile', map: TRIAL.map, x: 26, y: 17 }))
    expect(shoot(3, 2)).toBe(0)
    expect(shoot(10, 10)).toBe(0)
    solid.mockRestore()
  })

  it('lets a clicked boss take a shot on its own footprint from all four sides', () => {
    const game = trial(), eng = game.engine, w = eng.world, p = w.player
    applyTrial(game, { op: 'profession', id: 'ranger', tier: 1, sample: 1, learn: true })
    const boss = eng.author(() => w.create('actor/creature/sin/alberic', { on: 'tile', map: TRIAL.map, x: 24, y: 16 }))
    const aim = w.posOf(boss)!
    for (const [x, y, hitX, hitY, sample] of [[24, 12, 24, 15, 1], [20, 16, 23, 16, 4], [28, 16, 25, 16, 5], [24, 20, 24, 16, 1]]) {
      expect(applyTrial(game, { op: 'weapon', id: 'ranger', sample })).toBe(true)
      eng.author(() => eng.teleport(p, { map: TRIAL.map, x, y }))
      const plan = eng.controls.plan('primary', { ...aim, stack: [{ e: boss.id }] })!
      expect(plan).toMatchObject({ attack: true, target: { e: boss.id } })
      expect(eng.shotGuide(p, plan.at, plan.target)).toEqual({ x: hitX, y: hitY, blocked: false })
      w.fx = []
      eng.setCooldown('atk:' + p.id, 0)
      eng.controls.swing(plan)
      expect(w.fx.filter(e => e.t === 'damage' && e.who === boss.id)).toHaveLength(1)
      const stroke = sample === 1 ? 'shoot' : 'recoil'
      const [shot] = basicActions(w.fx, p.id, stroke, sample === 5 ? 3 : 1)
      expect(shot.length).toBe(Math.max(Math.abs(hitX - x), Math.abs(hitY - y)))
      expect(shot.damage?.who).toBe(boss.id)
      expect(shot.mark).toMatchObject({ fx: 'hit', x: aim.x, y: aim.y })
      const [miss] = basicActions(w.fx.filter(e => e.t !== 'damage'), p.id, stroke)
      expect(miss.mark).toBe(shot.mark)
      expect(miss.damage).toBeUndefined()
    }
  })

  it('keeps a large target in reach at its near edge without redirecting a blocked shot', () => {
    const game = trial(), eng = game.engine, w = eng.world, p = w.player
    applyTrial(game, { op: 'profession', id: 'ranger', tier: 1, sample: 1, learn: true })
    const boss = eng.author(() => w.create('actor/creature/sin/alberic', { on: 'tile', map: TRIAL.map, x: 24, y: 16 }))
    eng.author(() => eng.teleport(p, { map: TRIAL.map, x: 15, y: 16 }))
    const aim = { ...w.posOf(boss)!, stack: [{ e: boss.id }] }
    const clear = eng.controls.plan('primary', aim)!
    expect(clear).toMatchObject({ attack: true, target: { e: boss.id } })
    expect(eng.shotGuide(p, clear.at, clear.target)).toEqual({ x: 23, y: 16, blocked: false })
    eng.author(() => w.create('actor/creature/slime/green_slime', { on: 'tile', map: TRIAL.map, x: 19, y: 16 }))
    const blocked = eng.controls.plan('primary', aim)!
    expect(blocked).toMatchObject({ attack: true, target: { e: boss.id } })
    expect(eng.shotGuide(p, blocked.at, blocked.target)).toEqual({ x: 19, y: 16, blocked: true })
    w.fx = []
    eng.controls.swing(blocked)
    expect(w.fx.some(e => e.t === 'damage')).toBe(false)
  })

  it('leaps back along the walking axis before aiming the shot from the landing cell', () => {
    const game = trial(), eng = game.engine, w = eng.world, p = w.player
    applyTrial(game, { op: 'profession', id: 'ranger', tier: 1, sample: 4, learn: true })
    const foe = target(game)
    const aim = { x: 22, y: 12 }
    eng.author(() => w.place(foe, { on: 'tile', map: TRIAL.map, ...aim }))
    expect(setSkill(eng, 0, 'leap-shot')).toBe(true)
    w.fx = []
    expect(cast(eng, 0, p, aim)).toBe(true)
    expect(w.posOf(p)).toMatchObject({ x: 21, y: 16 })
    expect(w.fx.filter(e => e.t === 'damage' && e.who === foe.id)).toHaveLength(1)
  })

  it('advances one mark per landed shot across bow, cannon and burst and applies ammunition once', () => {
    const game = trial(), eng = game.engine, w = eng.world, p = w.player
    applyTrial(game, { op: 'profession', id: 'ranger', tier: 1, sample: 3, learn: true })
    const slime = target(game)
    const bag = offhandOf(w, p)!
    eng.author(() => w.setProp(bag, 'element', 'ice'))
    for (const sample of [3, 4, 5]) {
      expect(applyTrial(game, { op: 'weapon', id: 'ranger', sample })).toBe(true)
      const weapon = weaponOf(w, p)!
      expect(rangeBonus(w, p, weapon)).toBe(2)
      if (sample === 5) expect(combatStrike(w, p, slime, 3, 6, weapon, true).critical).toBe(true)
      w.fx = []
      expect(eng.attack(p, { e: slime.id })).toBe(true)
      const bolts = w.fx.filter((f) => f.t === 'vfx' && f.fx.startsWith('bolt:'))
      expect(bolts).toHaveLength(1)
      expect(bolts[0]).toMatchObject({ fx: 'bolt:ice:right:3:' + (sample === 3 ? 'arrow' : 'pellet'), target: slime.id })
      expect(p.combat?.markHits).toBe((sample - 2) % 3)
    }
    expect(setSkill(eng, 0, 'multishot')).toBe(true)
    w.fx = []
    expect(cast(eng, 0)).toBe(true)
    expect(w.fx.find((f) => f.t === 'cast')).toMatchObject({ missile: 'pellet', lines: Array(5).fill(expect.anything()) })
    expect(p.combat?.markHits).toBe(0)
    const cd = castLeft(eng, p, 'multishot')
    applyTrial(game, { op: 'weapon', id: 'ranger', sample: 1 })
    expect(cd).toBeGreaterThan(0)
    expect(castLeft(eng, p, 'multishot')).toBe(cd)
    expect(cast(eng, 0)).toBe(false)
  })

  it('respects the count of a learned skill and reduces its cooldown once per burst', () => {
    const game = trial(), eng = game.engine, w = eng.world, p = w.player
    applyTrial(game, { op: 'profession', id: 'ranger', path: 'skirmisher', tier: 3, sample: 5, learn: true })
    const slime = target(game)
    expect(setSkill(eng, 0, 'arrow-flurry')).toBe(true)
    expect(cast(eng, 0)).toBe(true)
    const show = w.fx.find((f) => f.t === 'cast' && f.skill === 'arrow-flurry')
    expect(show).toMatchObject({ count: 6, missile: 'pellet', hits: Array(6).fill(expect.anything()) })
    const cd = castLeft(eng, p, 'arrow-flurry')
    expect(eng.attack(p, { e: slime.id })).toBe(true)
    expect(cd - castLeft(eng, p, 'arrow-flurry')).toBe(3)
    expect(p.combat?.markHits).toBe(1)
  })

  it('returns on the second cut of perfected Iaido with every blade', () => {
    const game = trial(), eng = game.engine, w = eng.world, p = w.player
    applyTrial(game, { op: 'profession', id: 'swordsman', path: 'swordsaint', tier: 3, sample: 1, learn: true })
    target(game)
    const start = w.posOf(p)
    expect(setSkill(eng, 0, 'iaido')).toBe(true)
    for (const sample of [1, 2, 3, 4, 5]) {
      applyTrial(game, { op: 'weapon', id: 'swordsman', sample })
      applyTrial(game, { op: 'heal' })
      w.fx = []
      expect(cast(eng, 0)).toBe(true)
      expect(w.fx.find((f) => f.t === 'cast')).toMatchObject({ count: 2, range: 6, hits: [expect.anything(), expect.anything()] })
      expect(w.posOf(p)).toEqual(start)
    }
  })

  it('uses the last successful spell only for neutral staff attacks and clears it on retraining', () => {
    const game = trial(), eng = game.engine, w = eng.world, p = w.player
    vi.spyOn(w, 'rand').mockReturnValue(0.99)
    applyTrial(game, { op: 'profession', id: 'mage', tier: 1, sample: 3, learn: true })
    const slime = target(game)
    expect(setSkill(eng, 0, 'frost-bolt')).toBe(true)
    expect(cast(eng, 0)).toBe(true)
    expect(p.combat?.attunedElement).toBe('ice')
    const fire = weaponOf(w, p)!
    expect(w.prop(fire, 'element')).toBe('fire')
    expect(combatStrike(w, p, slime, 3, 4, fire, true).element).toBeUndefined()
    // Elementalist has already paid for the active spell in blow(). The
    // elemental staff must not add a second 15% to this elemental cast.
    expect(combatStrike(w, p, slime, 3, 4, fire, false, 'ice').power).toBe(4)
    expect(combatStrike(w, p, slime, 3, 4, fire, true).power).toBeCloseTo(4 * 1.4)
    for (const sample of [3, 4, 5, 1]) {
      applyTrial(game, { op: 'weapon', id: 'mage', sample })
      const weapon = weaponOf(w, p)!
      if (sample !== 3) {
        expect(w.prop(weapon, 'element')).toBeUndefined()
        expect(combatStrike(w, p, slime, 3, 4, weapon, true).element).toBe('ice')
      }
      if (sample === 1) expect(combatStrike(w, p, slime, 3, 4, weapon, true).critical).toBe(true)
      w.fx = []
      eng.attack(p, { e: slime.id })
      expect(w.fx.find((f) => f.t === 'vfx' && f.fx.startsWith('bolt:'))).toMatchObject({ fx: sample === 3 ? 'bolt:fire:right:3' : 'bolt:ice:right:3' })
    }
    expect(p.combat?.spellHits).toBe(4)
    applyTrial(game, { op: 'profession', id: 'assassin', tier: 1, sample: 5, learn: true })
    expect(p.combat?.attunedElement).toBeUndefined()
    expect(p.combat?.spellHits).toBeUndefined()
  })

  it('keeps a cleric seal on the primary foe when Sweep hits a neighbour', () => {
    const game = trial(), eng = game.engine, w = eng.world, p = w.player
    applyTrial(game, { op: 'profession', id: 'cleric', tier: 1, sample: 3, learn: true })
    const front = target(game)
    const side = eng.author(() => {
      w.addTag(p, 'skill:sweep')
      w.place(front, { on: 'tile', map: TRIAL.map, x: 25, y: 16 })
      w.setProp(front, 'dodge', 0.5)
      return w.create(front.type, { on: 'tile', map: TRIAL.map, x: 25, y: 17 }, { props: { hp: DUMMY_HP, maxHp: DUMMY_HP } })
    })
    const roll = vi.spyOn(w, 'rand').mockReturnValue(0)
    w.fx = []
    expect(eng.attack(p, { e: front.id })).toBe(true)
    expect(w.num(front, 'hp')).toBe(DUMMY_HP)
    expect(w.num(side, 'hp')).toBeLessThan(DUMMY_HP)
    const [miss] = basicActions(w.fx, p.id, 'seal')
    expect(miss.cue.target).toBe(front.id)
    expect(miss.damage).toBeUndefined()
    roll.mockReturnValue(0.99)
    w.fx = []
    expect(eng.attack(p, { e: front.id })).toBe(true)
    expect(basicActions(w.fx, p.id, 'seal')[0].damage?.who).toBe(front.id)
  })

  it('keeps backstabs and faith through all five melee samples', () => {
    const game = trial(), eng = game.engine, w = eng.world, p = w.player
    vi.spyOn(w, 'rand').mockReturnValue(0.99)
    const slime = target(game)
    eng.author(() => w.place(slime, { on: 'tile', map: TRIAL.map, x: 25, y: 16 }))
    for (const id of ['assassin', 'cleric']) {
      applyTrial(game, { op: 'profession', id, tier: 1, sample: 1, learn: true })
      for (const sample of [1, 2, 3, 4, 5]) {
        applyTrial(game, { op: 'weapon', id, sample })
        const hit = () => combatStrike(w, p, slime, 4, 1, weaponOf(w, p), true)
        slime.facing = 'left'
        const front = hit()
        slime.facing = 'right'
        if (id === 'assassin') expect(hit().power).toBeGreaterThan(front.power)
        else expect(front.drain).toBeGreaterThan(0)
      }
    }
  })

  it('remembers a trained mage and elemental focus through a normal save and a second cast', () => {
    const game = trial(false), eng = game.engine, w = eng.world, p = w.player
    for (const skill of SKILLS) eng.skills.set(skill.id, skill)
    eng.author(() => {
      chooseProfession(w, p, PROFESSION_BY_ID.mage, SKILLS)
      w.setProp(p, 'level', 20)
      w.setProp(p, 'skillPoints', 10)
      for (const id of ['mage-focus', 'elemental-attunement', 'frost-bolt']) expect(learnSkill(w, p, SKILL_BY_ID[id])).toBe(true)
    })
    eng.controls.sync()
    const staff = weaponOf(w, p)!
    expect(staff.type).toBe(PROFESSION_BY_ID.mage.weapon!.type)
    expect(setSkill(eng, 0, 'frost-bolt')).toBe(true)
    expect(cast(eng, 0)).toBe(true)
    expect(p.combat?.attunedElement).toBe('ice')
    const loaded = Game.load(JSON.parse(JSON.stringify(game.save())), index, buildOntology(), new RuleLibrary([...BASE_RULES, ...STORY_RULES]))
    for (const id of loaded.neededMaps()) loaded.loadChunk(decodeChunk(structuredClone(files.get(id)!)))
    const next = loaded.engine, mage = next.world.player
    for (const skill of SKILLS) next.skills.set(skill.id, skill)
    expect(skillsOf(mage)).toEqual(skillsOf(p))
    expect(next.world.num(mage, 'skillPoints')).toBe(w.num(p, 'skillPoints'))
    expect(skillbar(next)).toEqual(skillbar(eng))
    expect(weaponOf(next.world, mage)?.id).toBe(staff.id)
    expect(mage.combat?.attunedElement).toBe('ice')
    tick(loaded, 55)
    expect(cast(next, 0)).toBe(true)
  })
})
