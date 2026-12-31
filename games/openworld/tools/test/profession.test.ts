import { describe, expect, it } from 'vitest'
import { Game, MAINHAND, OFFHAND, RuleLibrary, offhandOf, snapshot, weaponOf, type Engine, type Entity, type MapData } from '@openworld/engine'
import { PROFESSION_LEVEL, canWield, cast, combatDamage, combatDelay, combatStrike, rangeBonus, setSkill, takeProfession } from '@openworld/modules'
import { BASE_RULES, LEGENDARY_ARMS, PROFESSION_BY_ID, SKILLS, SKILL_BY_ID, SKILL_PROFESSIONS, STORY_RULES, buildOntology, createBoss, decodeChunk } from '@openworld-game/content'
import { buildFord } from '../src/demo/world.ts'

// Professions (docs/skill-tree.md): none at the start; Bram in Firstlight Village sets you on one
// from level 5; a change gives the profession branch's points back. Each new tree's talents.

function world(): Engine {
  const { index, chunks } = buildFord()
  const game = Game.create(index, buildOntology(), new RuleLibrary([...BASE_RULES, ...STORY_RULES]))
  for (const c of chunks) game.loadChunk(decodeChunk(c))
  return game.engine
}

/** The player beside Bram, at a level and with points. */
function atBram(eng: Engine, level: number, points = 0): Entity {
  const w = eng.world
  const bram = w.get('npc.bram')!
  const at = w.posOf(bram)!
  eng.author(() => eng.teleport(w.player, { map: at.map, x: at.x, y: at.y + 1 }))
  Object.assign((w.player.props ??= {}), { level, skillPoints: points })
  return bram
}

/** How many of a type the player carries, in hand or bag. */
const carries = (eng: Engine, type: string) => [eng.world.player.held, ...(eng.world.player.contents ?? [])].filter((id) => eng.world.get(id)?.type === type).length
const learnAll = (eng: Engine, ids: string[]) => ids.forEach((id) => expect(eng.controls.learn(SKILL_BY_ID[id]), id).toBe(true))
const weapon = (eng: Engine, type: string, props: Record<string, number | string> = {}) => eng.author(() => eng.world.create(type, { on: 'hand', holder: eng.world.state.player }, { props: { power: 3, ...props } }))

describe('professions', () => {

  it('an older save\'s Bram, who still kept a bed and milled about, keeps his spot when it is loaded (the world says his days and what he is)', () => {
    const { index, chunks } = buildFord()
    const onto = buildOntology()
    const lib = () => new RuleLibrary([...BASE_RULES, ...STORY_RULES])
    const game = Game.create(index, onto, lib())
    for (const c of chunks) game.loadChunk(decodeChunk(c))
    // (a save from before keeps every thing whole: docs/continent.md §9)
    const saved = structuredClone(game.save({ whole: true }))
    // as a save from before: no tag, a night in bed
    const old = saved.state.entities['npc.bram']
    old.tags = (old.tags ?? []).filter((t) => t !== 'stationary')
    old.npc!.schedule = [{ from: 22, to: 6, map: 'meadow', anchor: 'drill.bed', activity: 'sleep' } as never, ...old.npc!.schedule]
    const loaded = Game.load(saved, index, onto, lib())
    const bram = loaded.engine.world.get('npc.bram')!
    expect(bram.tags).toContain('stationary')
    expect(bram.npc!.schedule).toEqual(index.npcs.find((n) => n.id === 'npc.bram')!.npc!.schedule)
  })
  it('none at the start: no profession skill can be learned', () => {
    const eng = world()
    const p = eng.world.player
    expect(eng.world.prop(p, 'profession')).toBeUndefined()
    p.props!.skillPoints = 5
    for (const prof of SKILL_PROFESSIONS) expect(eng.controls.learn(SKILLS.find((s) => s.profession === prof.id && !s.requires?.length)!)).toBe(false)
  })

  it('every profession has a tree of at least twenty: talents, eleven active skills (one an ultimate), enhancements, a capstone; and a starter weapon', () => {
    for (const id of SKILL_PROFESSIONS.map((p) => p.id)) {
      // its first tree (the paths' and the mastery's are the advancements': advancement.test.ts)
      const own = SKILLS.filter((s) => s.profession === id && s.branch === 'profession')
      expect(PROFESSION_BY_ID[id]?.weapon, id).toBeDefined()
      expect(own.length, id).toBeGreaterThanOrEqual(20)
      expect(own.filter((s) => s.active), id).toHaveLength(11)
      expect(own.filter((s) => s.modifies), id).toHaveLength(5)
      // two ultimates: an active and a capstone talent, two points each, joining two arms
      expect(own.filter((s) => (s.cost ?? 1) === 2 && (s.requires?.length ?? 0) === 2).length, id).toBeGreaterThanOrEqual(3)
      // what an enhancement strengthens is the profession's own active skill
      for (const m of own.filter((s) => s.modifies)) expect(SKILLS.find((s) => s.id === m.modifies!.skill)?.profession, m.id).toBe(id)
    }
  })

  it('Bram, in Firstlight Village, opens the choice when spoken to', () => {
    const eng = world()
    const bram = atBram(eng, 1)
    expect(eng.world.posOf(bram)?.map).toBe('meadow')
    eng.world.fx.length = 0
    eng.interact('interact', eng.world.state.player, { e: bram.id }, { instrument: null })
    expect(eng.world.fx.some((x) => x.t === 'panel' && x.panel === 'profession')).toBe(true)
  })

  it(`is chosen from level ${PROFESSION_LEVEL}, beside a trainer`, () => {
    const eng = world()
    const w = eng.world
    atBram(eng, PROFESSION_LEVEL - 1)
    expect(takeProfession(eng, PROFESSION_BY_ID.swordsman, SKILLS)).toBe('level')
    eng.author(() => eng.teleport(w.player, { map: 'ford', x: 14, y: 17 }))
    w.player.props!.level = PROFESSION_LEVEL
    expect(takeProfession(eng, PROFESSION_BY_ID.swordsman, SKILLS)).toBe('trainer')
    atBram(eng, PROFESSION_LEVEL)
    expect(takeProfession(eng, PROFESSION_BY_ID.swordsman, SKILLS)).toBeUndefined()
    expect(w.prop(w.player, 'profession')).toBe('swordsman')
    // katana and scabbard: the scabbard is worn in the off hand at once
    expect(carries(eng, 'item/weapon/blade/katana')).toBe(1)
    expect(carries(eng, 'item/armor/scabbard')).toBe(1)
    expect(offhandOf(w, w.player)?.type).toBe('item/armor/scabbard')
  })

  it('a change gives the profession branch back: skills unlearned, grants undone, points returned, shared skills kept', () => {
    const eng = world()
    const w = eng.world
    const p = w.player
    atBram(eng, 9, 8)
    takeProfession(eng, PROFESSION_BY_ID.mage, SKILLS)
    const maxHp = w.num(p, 'maxHp')
    learnAll(eng, ['vitality', 'mage-focus', 'mana-shield', 'arcane-recovery', 'arcane-barrier'])
    expect(w.num(p, 'maxHp')).toBe(maxHp + 4 + 10)
    expect(p.props!.skillPoints).toBe(3)
    expect(takeProfession(eng, PROFESSION_BY_ID.swordsman, SKILLS)).toBeUndefined()
    expect(p.props!.skillPoints).toBe(7)
    expect(w.num(p, 'maxHp')).toBe(maxHp + 4)
    expect(p.tags).toContain('skill:vitality')
    for (const id of ['mage-focus', 'mana-shield', 'arcane-recovery', 'arcane-barrier']) expect(p.tags).not.toContain(`skill:${id}`)
    expect(carries(eng, 'item/weapon/blade/katana')).toBe(1)
    expect(offhandOf(w, p)?.type).toBe('item/armor/scabbard')
    // the ranger cannot wear the swordsman's scabbard: it came off into the bag, the ranger's quiver on in its place
    expect(takeProfession(eng, PROFESSION_BY_ID.ranger, SKILLS)).toBeUndefined()
    expect(carries(eng, 'item/weapon/ranged/bow')).toBe(1)
    expect(offhandOf(w, p)?.type).toBe('item/armor/quiver')
    expect(carries(eng, 'item/armor/scabbard')).toBe(1)
    // back to the swordsman: the katana and scabbard were handed over once already
    takeProfession(eng, PROFESSION_BY_ID.swordsman, SKILLS)
    expect(carries(eng, 'item/weapon/blade/katana')).toBe(1)
    expect(carries(eng, 'item/armor/scabbard')).toBe(1)
  })
})

describe('the new trees', () => {
  /** A player of a profession with these skills, a target slime beside them. */
  function fighter(profession: string, skills: string[]) {
    const eng = world()
    const w = eng.world
    atBram(eng, 20, 30)
    takeProfession(eng, PROFESSION_BY_ID[profession], SKILLS)
    learnAll(eng, skills)
    const pos = w.posOf(w.player)!
    const slime = w.author(() => w.create('actor/creature/slime/green_slime', { on: 'tile', map: pos.map, x: pos.x + 1, y: pos.y }, { props: { hp: 50, maxHp: 50 } }))
    return { eng, w, p: w.player, slime }
  }
  const power = (f: ReturnType<typeof fighter>, held: Entity, range = 1) => combatStrike(f.w, f.p, f.slime, 3, range, held, true).power

  it("a common weapon takes no profession talent: the sword and the mace are anyone's, the katana the swordsman's", () => {
    const f = fighter('swordsman', ['kenjutsu'])
    const katana = weapon(f.eng, 'item/weapon/blade/katana')
    f.p.held = katana.id
    // (a cut just made: the scabbard's draw is not ready)
    ;(f.p.combat ??= {}).lastAttackTick = f.w.state.tick
    expect(power(f, katana)).toBeCloseTo(3 * 1.1)
    for (const type of ['item/weapon/blade/sword', 'item/weapon/blunt/mace']) {
      const held = weapon(f.eng, type)
      f.p.held = held.id
      expect(canWield(f.w, f.p, held), type).toBe(true)
      expect(power(f, held), type).toBe(3)
    }
  })

  it('ranger: archery reach and power, steady aim, sniper', () => {
    const f = fighter('ranger', ['ranger-archery', 'steady-aim', 'sniper'])
    const bow = weapon(f.eng, 'item/weapon/ranged/bow', { range: 6 })
    // (archery's cell, and the quiver's fletching another)
    expect(rangeBonus(f.w, f.p, bow)).toBe(2)
    f.w.state.tick += 20 // stood still a while
    const pos = f.w.posOf(f.p)!
    f.w.author(() => f.w.place(f.slime, { on: 'tile', map: pos.map, x: pos.x + 4, y: pos.y }))
    expect(power(f, bow, 7)).toBeCloseTo(4 * (1 + 0.3 + 0.25))
  })

  it("ranger: hunter's mark makes every third hit on one target critical", () => {
    const f = fighter('ranger', ['ranger-archery', 'steady-aim', 'sniper', 'fleet-archer', 'quick-draw', 'hunters-mark'])
    const bow = weapon(f.eng, 'item/weapon/ranged/bow', { range: 6 })
    f.p.combat = { markTarget: f.slime.id, markHits: 2 }
    expect(combatStrike(f.w, f.p, f.slime, 3, 7, bow, true).critical).toBe(true)
  })

  it('mage: focus, elemental attunement, mana shield, archmage reach', () => {
    const f = fighter('mage', ['mage-focus', 'elemental-attunement', 'mana-shield'])
    const staff = weapon(f.eng, 'item/weapon/magic/staff', { range: 4, element: 'fire' })
    f.p.held = staff.id
    expect(power(f, staff, 4)).toBeCloseTo(4 * 1.25)
    expect(f.eng.author(() => combatDamage(f.eng, f.p, 10, f.slime, false))).toBe(8)
    expect(rangeBonus(f.w, f.p, staff)).toBe(0)
    // the wand is common to all: no focus, no attunement, no mana shield
    const wand = weapon(f.eng, 'item/weapon/magic/wand', { range: 5, element: 'fire' })
    expect(power(f, wand, 5)).toBe(3)
    expect(f.eng.author(() => combatDamage(f.eng, f.p, 10, f.slime, false))).toBe(10)
  })
})

describe('profession weapons', () => {
  it('dagger, bow, staff and katana, and each one\'s off hand, belong to one profession; the rest (the sword among them) are common', () => {
    const eng = world()
    const w = eng.world
    const own: Record<string, string> = {
      'item/weapon/blade/dagger': 'assassin',
      'item/weapon/ranged/bow': 'ranger',
      'item/weapon/magic/staff': 'mage',
      'item/weapon/blade/katana': 'swordsman',
      'item/armor/parrying_dagger': 'assassin',
      'item/armor/quiver': 'ranger',
      'item/armor/tome': 'mage',
      'item/armor/scabbard': 'swordsman',
    }
    const common = ['item/weapon/blade/sword', 'item/weapon/blade/scimitar', 'item/weapon/blade/axe', 'item/weapon/blunt/club', 'item/weapon/blunt/mace', 'item/weapon/blunt/warhammer', 'item/weapon/polearm/spear', 'item/weapon/polearm/halberd', 'item/weapon/magic/wand', 'item/weapon/blade/dragonsbane']
    const p = w.player
    for (const [type, profession] of [...Object.entries(own), ...Object.entries(LEGENDARY_ARMS).flatMap(([pr, arms]) => arms.map((a) => [a, pr]))]) {
      const item = eng.author(() => w.create(type, { on: 'inside', holder: p.id }))
      for (const other of SKILL_PROFESSIONS) {
        p.props!.profession = other.id
        expect(canWield(w, p, item), `${type} for ${other.id}`).toBe(other.id === profession)
      }
      delete p.props!.profession
      expect(canWield(w, p, item), `${type} without a profession`).toBe(false)
    }
    for (const type of common) {
      const item = eng.author(() => w.create(type, { on: 'inside', holder: p.id }))
      expect(canWield(w, p, item), type).toBe(true)
    }
  })

  it('another profession may carry the weapon, but its blow is refused (and said)', () => {
    const eng = world()
    const w = eng.world
    const p = w.player
    atBram(eng, 9)
    takeProfession(eng, PROFESSION_BY_ID.ranger, SKILLS)
    // the ranger's bow, back in the bag
    eng.author(() => { if (p.held) w.place(w.get(p.held)!, { on: 'inside', holder: p.id }) })
    const pos = w.posOf(p)!
    p.facing = 'right'
    const slime = eng.author(() => w.create('actor/creature/slime/green_slime', { on: 'tile', map: pos.map, x: pos.x + 1, y: pos.y }, { props: { hp: 50, maxHp: 50 } }))
    const katana = eng.author(() => w.create('item/weapon/blade/katana', { on: 'hand', holder: p.id }, { props: { power: 4 } }))
    expect(eng.attack(p, { e: slime.id })).toBe(false)
    w.fx = []
    eng.playerAttack({ e: slime.id })
    expect(w.num(slime, 'hp')).toBe(50)
    expect(w.fx.some((f) => f.t === 'log' && typeof f.text !== 'string' && f.text.zh === '只有剑客会用太刀战斗。')).toBe(true)
    const plan = eng.controls.plan('use', { x: pos.x + 1, y: pos.y })
    expect(plan?.attack).toBe(true)
    expect(typeof plan?.label === 'string' ? plan.label : plan?.label.zh).toBe('只有剑客会用太刀')
    // the ranger's own bow strikes
    eng.author(() => w.place(katana, { on: 'inside', holder: p.id }))
    eng.author(() => w.create('item/weapon/ranged/bow', { on: 'hand', holder: p.id }, { props: { power: 3, range: 6 } }))
    expect(eng.attack(p, { e: slime.id })).toBe(true)
    expect(w.num(slime, 'hp')).toBeLessThan(50)
  })

  it('a bow looses an arrow (its missile: drawn as one in flight); a wand a bolt of its element', () => {
    const eng = world()
    const w = eng.world
    const p = w.player
    atBram(eng, 9)
    takeProfession(eng, PROFESSION_BY_ID.ranger, SKILLS)
    // an open row in the village: the player, two empty cells, a slime
    const open = (x: number, y: number) => w.walkable('meadow', x, y) && !w.placedAt('meadow', x, y).length
    let at: [number, number] | undefined
    for (let y = 2; y < 30 && !at; y++) for (let x = 2; x < 36 && !at; x++) if ([0, 1, 2, 3].every((i) => open(x + i, y))) at = [x, y]
    eng.author(() => eng.teleport(p, { map: 'meadow', x: at![0], y: at![1] }))
    p.facing = 'right'
    const slime = eng.author(() => w.create('actor/creature/slime/green_slime', { on: 'tile', map: 'meadow', x: at![0] + 3, y: at![1] }, { props: { hp: 50, maxHp: 50 } }))
    eng.author(() => { if (p.held) w.place(w.get(p.held)!, { on: 'inside', holder: p.id }) })
    eng.author(() => w.create('item/weapon/ranged/bow', { on: 'hand', holder: p.id }, { props: { power: 3, range: 6 } }))
    w.fx = []
    expect(eng.attack(p, { e: slime.id })).toBe(true)
    expect(w.fx.find((f) => f.t === 'vfx' && f.fx.startsWith('bolt:'))).toMatchObject({ fx: 'bolt:none:right:3:arrow' })
    // a wand (anyone's): no missile of its own, the bolt of its element
    eng.author(() => { if (p.held) w.place(w.get(p.held)!, { on: 'inside', holder: p.id }) })
    eng.author(() => w.create('item/weapon/magic/wand', { on: 'hand', holder: p.id }, { props: { power: 3, range: 5, element: 'fire' } }))
    eng.setCooldown('atk:player', 0)
    w.fx = []
    expect(eng.attack(p, { e: slime.id })).toBe(true)
    expect(w.fx.find((f) => f.t === 'vfx' && f.fx.startsWith('bolt:'))).toMatchObject({ fx: 'bolt:fire:right:3' })
  })

  it('what is worn is on the body, not in the bag: putting it on frees its bag slot, taking it off takes one again; of two alike, the one not worn stays in the bag', () => {
    const eng = world()
    const w = eng.world
    const p = w.player
    const filled = () => snapshot(eng).player.slots.filter(Boolean).length
    const helmet = eng.author(() => w.create('item/armor/helmet', { on: 'inside', holder: p.id }, { props: { def: 1 } }))
    eng.controls.sync()
    const before = filled()
    eng.controls.wear(helmet.id, true)
    expect(w.prop(p, 'wear:head')).toBe(helmet.id)
    expect(filled()).toBe(before - 1)
    expect(snapshot(eng).player.worn.head?.id).toBe(helmet.id)
    eng.controls.wear(helmet.id)
    expect(w.prop(p, 'wear:head')).toBeUndefined()
    expect(filled()).toBe(before)
    // two rings alike: one worn, the other still a stack of one in the bag
    const [a, b] = eng.author(() => [0, 1].map(() => w.create('item/valuable/ring', { on: 'inside', holder: p.id }, { tags: ['material:gold'] })))
    eng.controls.sync()
    eng.controls.wear(a.id, true)
    const ring = snapshot(eng).player.slots.find((s) => s?.item.type === 'item/valuable/ring')
    expect([ring?.count, ring?.worn]).toEqual([1, undefined])
    void b
  })

  it('the main hand: a weapon readied there strikes while the hand holds something else; an empty hand strikes with it; its numbers count once', () => {
    const eng = world()
    const w = eng.world
    const p = w.player
    atBram(eng, 9)
    takeProfession(eng, PROFESSION_BY_ID.swordsman, SKILLS)
    // whatever the trainer handed over goes back to the bag; a sword (anyone's) readied in the main hand (the bag's Wear)
    eng.author(() => { if (p.held) w.place(w.get(p.held)!, { on: 'inside', holder: p.id }) })
    const sword = eng.author(() => w.create('item/weapon/blade/sword', { on: 'inside', holder: p.id }, { props: { power: 9 } }))
    const bread = eng.author(() => w.create('item/food/bread', { on: 'inside', holder: p.id }))
    eng.controls.sync()
    eng.controls.wear(sword.id, true)
    expect(w.prop(p, MAINHAND)).toBe(sword.id)
    // the hand takes up the bread: the sword is still the one fought with
    eng.author(() => w.place(bread, { on: 'hand', holder: p.id }))
    expect([w.get(p.held)?.type, weaponOf(w, p)?.id]).toEqual(['item/food/bread', sword.id])
    const pos = w.posOf(p)!
    p.facing = 'right'
    const slime = eng.author(() => w.create('actor/creature/slime/green_slime', { on: 'tile', map: pos.map, x: pos.x + 1, y: pos.y }, { props: { hp: 80, maxHp: 80 } }))
    const mark = eng.traced
    expect(eng.attack(p, { e: slime.id })).toBe(true)
    // the blow is the sword's: its power, and the act's instrument is the sword, not the bread
    expect(w.num(slime, 'hp')).toBeLessThanOrEqual(80 - 9)
    const blow = eng.trace.slice(-(eng.traced - mark)).find((t) => t.ev.kind === 'act/use' && t.ev.params?.attack)
    expect(blow?.ev.roles.instrument).toEqual({ e: sword.id })
    expect(w.get(bread.id)?.place).toMatchObject({ on: 'hand', holder: p.id })
    // an empty hand: a click on the slime is a blow with the sword (so its label says)
    eng.author(() => w.place(bread, { on: 'inside', holder: p.id }))
    const plan = eng.controls.plan('use', { x: pos.x + 1, y: pos.y })
    expect([plan?.attack, typeof plan?.label === 'string' ? plan.label : plan?.label.zh]).toEqual([true, '用剑打绿史莱姆'])
    // a weapon's own numbers count when it is fought with, not again for being worn (Galestring's haste)
    const legend = eng.author(() => w.create('item/weapon/ranged/bow/galestring', { on: 'inside', holder: p.id }))
    const bare = combatDelay(w, p, 100, 'attack')
    eng.author(() => w.setProp(p, 'profession', 'ranger'))
    eng.controls.wear(legend.id, true)
    expect(w.prop(p, MAINHAND)).toBe(legend.id)
    // (the sword it replaced is back in the bag; the hand is left empty, so the bow in the main hand is the one fought with)
    eng.controls.select(p.slots!.findIndex((k) => !k))
    expect(w.get(p.held)).toBeUndefined()
    expect(w.stat(p, 'attackHaste')).toBe(0)
    expect(combatDelay(w, p, 100, 'attack')).toBeLessThan(bare)
  })

  it("the off hand (the arm slot): each profession's own piece, handed over with its weapon and worn at once; a change takes it off; it turns blows aside by what is worn's block", () => {
    const eng = world()
    const w = eng.world
    const p = w.player
    const parrier = eng.author(() => w.create('item/armor/parrying_dagger', { on: 'inside', holder: p.id }, { props: { def: 1, block: 1 } }))
    eng.controls.sync()
    // no profession: it will not go on
    eng.controls.wear(parrier.id)
    expect(w.prop(p, OFFHAND)).toBeUndefined()
    // each profession its own, worn at once; the one before comes off
    atBram(eng, 9)
    for (const [profession, type] of [['assassin', 'item/armor/parrying_dagger'], ['ranger', 'item/armor/quiver'], ['mage', 'item/armor/tome'], ['swordsman', 'item/armor/scabbard']] as const) {
      expect(takeProfession(eng, PROFESSION_BY_ID[profession], SKILLS), profession).toBeUndefined()
      expect([profession, offhandOf(w, p)?.type]).toEqual([profession, type])
    }
    // the assassin's again: wear the other one; the slot shows it, and its defence counts
    takeProfession(eng, PROFESSION_BY_ID.assassin, SKILLS)
    eng.controls.wear(parrier.id)
    expect(w.prop(p, OFFHAND)).toBe(parrier.id)
    expect(snapshot(eng).player.offhand).toMatchObject({ id: parrier.id, works: true })
    expect(w.stat(p, 'def')).toBe(w.num(p, 'def') + 1)
    // it turns blows aside: a block of 1 is held to half the blows
    const slime = eng.author(() => w.create('actor/creature/slime/green_slime', { on: 'tile', map: 'meadow', x: 1, y: 1 }))
    const blows = Array.from({ length: 20 }, () => eng.author(() => combatDamage(eng, p, 10, slime, false)))
    expect(blows.filter((d) => d === 0).length).toBeGreaterThan(0)
    expect(blows.filter((d) => d > 0).length).toBeGreaterThan(0)
    // taken off from the slot: offered again, it comes off; a block with nothing in the off hand turns nothing
    eng.controls.wear()
    expect(w.prop(p, OFFHAND)).toBeUndefined()
    eng.author(() => w.setProp(p, 'block', 1))
    expect(Array.from({ length: 20 }, () => eng.author(() => combatDamage(eng, p, 10, slime, false))).every((d) => d > 0)).toBe(true)
  })

  it("the off hands' powers: the parrying dagger's second cut, the scabbard's draw, the quiver's reach and element, the tome's skills", () => {
    const fighter = (profession: string) => {
      const eng = world()
      const w = eng.world
      atBram(eng, 20, 30)
      takeProfession(eng, PROFESSION_BY_ID[profession], SKILLS)
      eng.author(() => (w.setProp(w.player, 'critChance', 0), w.setProp(w.player, 'atk', 50)))
      const pos = w.posOf(w.player)!
      w.player.facing = 'right'
      const slime = eng.author(() => w.create('actor/creature/slime/green_slime', { on: 'tile', map: pos.map, x: pos.x + 1, y: pos.y }, { props: { hp: 5000, maxHp: 5000 } }))
      return { eng, w, p: w.player, slime }
    }
    // Two Blades: one blow in four cuts again, half as hard
    const a = fighter('assassin')
    const dagger = weapon(a.eng, 'item/weapon/blade/dagger')
    const cuts = new Set(Array.from({ length: 60 }, () => combatStrike(a.w, a.p, a.slime, 10, 1, dagger, true).power))
    expect([...cuts].sort((u, v) => u - v)).toEqual([10, 15])
    // the Draw: the first cut after three seconds without one, half again as hard
    const s = fighter('swordsman')
    const katana = weapon(s.eng, 'item/weapon/blade/katana')
    ;(s.p.combat ??= {}).lastAttackTick = s.w.state.tick
    expect(combatStrike(s.w, s.p, s.slime, 10, 1, katana, true).power).toBe(10)
    s.p.combat.lastAttackTick = s.w.state.tick - 30
    expect(combatStrike(s.w, s.p, s.slime, 10, 1, katana, true).power).toBe(15)
    // Fletching: the bow reaches a cell farther; a quiver of fire lends its arrows its fire
    const r = fighter('ranger')
    const bow = weapon(r.eng, 'item/weapon/ranged/bow', { range: 6 })
    expect(rangeBonus(r.w, r.p, bow)).toBe(1)
    expect(combatStrike(r.w, r.p, r.slime, 10, 4, bow, true).element).toBeUndefined()
    const fiery = r.eng.author(() => r.w.create('item/armor/quiver', { on: 'inside', holder: r.p.id }, { props: { element: 'fire' } }))
    r.eng.controls.sync()
    r.eng.controls.wear(fiery.id)
    expect(combatStrike(r.w, r.p, r.slime, 10, 4, bow, true).element).toBe('fire')
    // the Written Word: a skill a tenth harder with the tome worn, its element's half as much again
    const m = fighter('mage')
    learnAll(m.eng, ['mage-focus', 'elemental-attunement', 'frost-bolt'])
    setSkill(m.eng, 0, 'frost-bolt')
    const bolt = () => {
      m.eng.author(() => m.w.setProp(m.slime, 'hp', 5000))
      m.eng.setCooldown(`skill:frost-bolt:${m.p.id}`, 0)
      expect(cast(m.eng, 0)).toBe(true)
      return 5000 - m.w.num(m.slime, 'hp')
    }
    const withTome = bolt()
    m.eng.controls.wear()
    const bare = bolt()
    const rime = m.eng.author(() => m.w.create('item/armor/tome', { on: 'inside', holder: m.p.id }, { props: { element: 'ice' } }))
    m.eng.controls.sync()
    m.eng.controls.wear(rime.id)
    const iced = bolt()
    expect(bare).toBeLessThan(withTome)
    expect(withTome).toBeLessThan(iced)
  })

  it('a fallen sin leaves its feller the first legendary of their profession the world has not seen', () => {
    const { index } = buildFord()
    const at = { map: 'arena', x: 16, y: 20 }
    Object.assign(index, { start: at, npcs: [], companions: [], steps: [], quests: [], invariants: [], waypoints: [] })
    index.player.place = { on: 'tile', ...at }
    index.player.props = { ...index.player.props, hp: 1000, maxHp: 1000, profession: 'mage' }
    const game = Game.create(index, buildOntology(), new RuleLibrary([...BASE_RULES, ...STORY_RULES]))
    const map: MapData = { id: 'arena', name: 'Arena', kind: 'wild', width: 40, height: 40, terrain: Array(1600).fill('grass'), portals: [], light: 'indoor' }
    game.loadChunk({ map, entities: [createBoss('pride', { map: 'arena', x: 16, y: 16 }), createBoss('envy', { map: 'arena', x: 30, y: 30 }), createBoss('lust', { map: 'arena', x: 6, y: 30 })] })
    const eng = game.engine
    const w = eng.world
    const dropped = (type: string) => w.entitiesOnMap('arena').filter((e) => e.type === type).length
    eng.damage(w.get('sin.pride')!, 10000, undefined, true, { e: w.player.id })
    expect(dropped('item/weapon/magic/staff/emberheart')).toBe(1)
    eng.damage(w.get('sin.envy')!, 10000, undefined, true, { e: w.player.id })
    expect(dropped('item/weapon/magic/staff/rimecrown')).toBe(1)
    expect(w.fact('legend.emberheart')).toBe(1)
    expect(w.fact('legend.rimecrown')).toBe(1)
    // both seen: the third sin leaves only its ordinary reward
    eng.damage(w.get('sin.lust')!, 10000, undefined, true, { e: w.player.id })
    expect(w.entitiesOnMap('arena').filter((e) => w.hasTag(e, 'legend')).length).toBe(2)
  })
})
