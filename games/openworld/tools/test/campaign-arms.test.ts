// Campaign acquisition through actual controls, away from the unsaved Trial Grounds.
import '../../client/src/register.ts'
import { describe, expect, it } from 'vitest'
import { Game, MAINHAND, RuleLibrary, itemInfo, offhandOf, snapshot, weaponOf, type Engine, type Entity, type MapData, type WorldIndex } from '@openworld/engine'
import { canWield, cast, castLeft, combatStrike, itemProfession, ownWeapon, rangeBonus, setSkill, socialOf, takeProfession } from '@openworld/modules'
import { BASE_RULES, GAME, LEGENDARY_ARMS, PROFESSION_BY_ID, RECIPE_BY_ID, SKILL_BY_ID, SKILL_PROFESSIONS, SKILLS, SOCIAL_COIN, STORY_RULES, buildOntology, createBoss, legendFact, migrateStock } from '@openworld-game/content'
import { itemPicture } from '@openworld/runtime/src/game.ts'
import { ARM_PICTURES } from '../../client/src/profession-arms.ts'
import { TRIAL_WEAPONS } from '../../client/src/trial-weapons.ts'
import { buildFord } from '../src/demo/world.ts'

const onto = buildOntology()
const lib = () => new RuleLibrary([...BASE_RULES, ...STORY_RULES])
const { index: ford } = buildFord()
const at = { map: 'yard', x: 11, y: 10 }
const room: MapData = { id: at.map, name: 'Yard', kind: 'wild', width: 40, height: 40, terrain: Array(1600).fill('grass'), portals: [], light: 'indoor' }
const traders = ['npc.bram', 'npc.garrick', 'npc.ottilie', 'npc.benedek']
const index: WorldIndex = {
  ...ford, start: at, steps: [], companions: [], quests: [], invariants: [], waypoints: [],
  player: { ...ford.player, place: { on: 'tile', ...at }, props: { ...ford.player.props, level: 16, skillPoints: 30, hp: 500, maxHp: 1000 } },
  npcs: traders.map((id, i) => ({
    ...structuredClone(ford.npcs.find((n) => n.id === id)!),
    place: { on: 'tile', ...at, x: at.x + [0, -1, 0, -1][i], y: at.y + [1, 0, -1, -1][i] },
  })),
}
const dirk = 'item/weapon/blade/dagger/frostfang_briar_dirk'
const crozier = 'item/weapon/magic/staff/altar_abbot_s_crozier'
const bronze = 'item/weapon/ranged/handcannon/bronze'
const three = 'item/weapon/ranged/handcannon/three_eye'
const mount = (g: Game) => {
  g.loadChunk({ map: structuredClone(room), entities: [] })
  for (const skill of SKILLS) g.engine.skills.set(skill.id, skill)
  return g
}
const start = (data = index) => mount(Game.create(data, onto, lib()))
const reload = (g: Game) => {
  const loaded = mount(Game.load(JSON.parse(JSON.stringify(g.save())), index, onto, lib(), GAME.upgradeSave))
  loaded.engine.author(() => migrateStock(loaded, index))
  return loaded
}
const join = (eng: Engine, role: string) => expect(takeProfession(eng, PROFESSION_BY_ID[role], SKILLS)).toBeUndefined()
const stock = (eng: Engine, who: string, type: string) => socialOf(eng).stock(eng.world.get(who)!).filter(e => e.type === type)
const offers = (eng: Engine, who: string) => socialOf(eng).verbs(eng.world.get(who)!, eng.world.player).map(v => v.id)
const morning = (eng: Engine, who: string) => {
  eng.author(() => eng.world.setProp(eng.world.get(who)!, 'restocked', -1))
  eng.queue({ kind: 'time/period', host: { e: who }, roles: {}, params: { name: 'morning' }, origin: 'world' })
}
function buy(eng: Engine, who: string, type: string) {
  const w = eng.world, item = stock(eng, who, type)[0]
  expect(item, type).toBeDefined()
  const price = socialOf(eng).priceToBuy(item, w.get(who)!, w.player)
  eng.author(() => { for (let i = 0; i < price; i++) w.create(SOCIAL_COIN, { on: 'inside', holder: w.player.id }) })
  eng.controls.sync()
  eng.controls.trade(who, item.id, true)
  expect(eng.controls.count(SOCIAL_COIN)).toBe(0)
  expect(item.place).toMatchObject({ holder: w.player.id })
  return item
}
function forge(eng: Engine, id: string) {
  const w = eng.world, c = eng.controls, r = RECIPE_BY_ID[id]
  eng.author(() => {
    const bag = { on: 'inside' as const, holder: w.player.id }
    if (!c.count('item/tool/smith_hammer')) w.create('item/tool/smith_hammer', bag)
    if (!w.get('anvil')) w.create('fixture/craft/anvil', { on: 'tile', ...at, x: 12 }, { id: 'anvil' })
    for (const n of r.needs) for (let i = 0; i < n.count; i++) w.create(n.type, bag)
    w.setFact('haven.build.smithy', 0)
  })
  if (id.startsWith('set/')) {
    expect(c.craft(r, 'anvil')).toBe(false)
    eng.author(() => w.setFact('haven.build.smithy', 2))
  }
  w.fx = []
  expect(c.craft(r, 'anvil'), id).toBe(true)
  for (const n of r.needs) expect(c.count(n.type), n.type).toBe(0)
  const pickup = w.fx.find(f => f.t === 'pickup')
  expect(pickup, id).toMatchObject({ sprite: r.sprite })
  const piece = w.get(pickup!.item)!
  expect(w.num(piece, 'critChance')).toBe(id.startsWith('set/') ? 0.03 : 0)
  expect(w.prop(piece, 'set')).toBeUndefined()
  return piece
}
function slay(eng: Engine, boss: string, trial = false) {
  const w = eng.world
  const body = createBoss(boss, { map: at.map, x: 20, y: 20 })
  if (trial) eng.author(() => w.setProp(w.player, 'trial', 1))
  eng.author(() => w.add(body))
  eng.damage(body, 10000, undefined, true, { e: w.player.id })
  if (trial) eng.author(() => w.setProp(w.player, 'trial', undefined))
  return w.entitiesOnMap(at.map).filter(e => w.hasTag(e, 'legend'))
}

const jobs = [
  ['swordsman', 'watercutter', 'kenjutsu', ['katana', 'watercutter', 'inlaid', 'black_lacquer', 'hengdao']],
  ['ranger', 'windrunner', 'ranger-archery', ['bow', 'windrunner', 'galestring', 'bronze', 'three_eye']],
  ['assassin', 'shadowfang', 'assassin-training', ['dagger', 'nightfang', 'shadowfang', 'briar', 'mirrorshard']],
  ['mage', 'starweave', 'mage-focus', ['staff', 'rimecrown', 'emberheart', 'starweave', 'crozier']],
  ['cleric', 'matins', 'faith', ['cross', 'steel_cross', 'matins', 'starburst', 'winged']],
] as const

describe('the profession arms in the campaign', () => {
  it.each(jobs)('%s gets five distinct pieces with its training, off hand and drawings intact', (job, set, skill, drawings) => {
    const g = start(), eng = g.engine, w = eng.world, p = w.player, c = eng.controls
    join(eng, job)
    const role = PROFESSION_BY_ID[job]
    const starter = w.ofType(role.weapon!.type).find(e => e.place.on === 'inside' && e.place.holder === p.id || p.held === e.id)!
    const pieces: Entity[] = [starter, forge(eng, `set/${set}/weapon`)]
    if (job === 'cleric') {
      pieces.push(forge(eng, 'smith/cross-steel'))
      for (const e of pieces.slice(1)) expect(w.materialOf(e)?.id).toBe('steel')
    }
    if (job === 'swordsman') pieces.push(buy(eng, 'npc.bram', starter.type))
    if (job === 'assassin') {
      const blade = buy(eng, 'npc.garrick', dirk)
      expect(w.materialOf(blade)?.id).toBe('iron')
      pieces.push(blade)
    }
    if (job === 'mage') {
      morning(eng, 'npc.benedek')
      expect(stock(eng, 'npc.benedek', crozier)).toHaveLength(0)
      eng.author(() => w.setFact('ch5.abbot', 1))
      morning(eng, 'npc.benedek')
      morning(eng, 'npc.benedek')
      expect(stock(eng, 'npc.benedek', crozier)).toHaveLength(1)
      const staff = buy(eng, 'npc.benedek', crozier)
      expect(['silver', 'mithril']).toContain(w.materialOf(staff)?.id)
      expect(w.num(staff, 'level')).toBe(17)
      expect(w.num(staff, 'range')).toBe(4)
      expect(w.prop(staff, 'element')).toBeUndefined()
      pieces.push(staff)
    }
    if (job === 'ranger') {
      eng.author(() => { w.setFact('mq.dragon', 1); w.setFact('ch3.end', 1) })
      c.talk('npc.garrick', 'collect-mq.handcannon')
      c.talk('npc.ottilie', 'collect-ch3.handcannon')
      pieces.push(w.ofType(bronze)[0], w.ofType(three)[0])
    }
    const [first, second] = LEGENDARY_ARMS[job]
    expect(slay(eng, 'pride').map(e => e.type)).toEqual([first])
    expect(slay(eng, 'envy').map(e => e.type).sort()).toEqual([first, second].sort())
    expect(slay(eng, 'lust')).toHaveLength(2)
    for (const type of [first, second]) {
      expect(w.fact(legendFact(type))).toBe(1)
      if (job === 'ranger' && type === second) {
        expect(type).toBe('item/weapon/ranged/bow/starfall')
        expect(w.num(w.ofType(type)[0], 'range')).toBe(8)
        continue
      }
      const piece = w.ofType(type)[0]
      expect(w.num(piece, 'power')).toBe(({ assassin: 13, ranger: 20, mage: 33, swordsman: 26, cleric: 26 })[job])
      eng.author(() => w.place(piece, { on: 'tile', ...at }))
      expect(snapshot(eng).entities.find(e => e.id === piece.id)?.sprite).toBe(w.spriteOf(piece))
      w.fx = []
      c.magnet()
      expect(w.fx).toContainEqual(expect.objectContaining({ t: 'pickup', item: piece.id, sprite: w.spriteOf(piece) }))
      pieces.push(piece)
    }
    expect(c.learn(SKILL_BY_ID[skill])).toBe(true)
    const dummy = eng.author(() => w.create('actor/creature/slime/green_slime', { on: 'tile', ...at, y: 9 }))
    expect(pieces.map(e => w.spriteOf(e)).sort()).toEqual(drawings.map(id => 'arm:' + id).sort())
    for (const [i, key] of drawings.entries()) {
      const sprite = 'arm:' + key
      const piece = pieces.find(e => w.spriteOf(e) === sprite)!
      const info = itemInfo(eng, piece.id)!
      expect(itemPicture(info)).toBe(ARM_PICTURES[sprite])
      expect(ARM_PICTURES[sprite]).toEqual(TRIAL_WEAPONS[job][i].picture)
      expect(itemProfession(w, piece)).toBe(job)
      expect(ownWeapon(w, p, piece)).toBe(true)
      for (const def of SKILL_PROFESSIONS) expect(canWield(w, { ...p, props: { ...p.props, profession: def.id } }, piece)).toBe(def.id === job)
      c.sync()
      c.select(9)
      c.wear(piece.id, true)
      expect(w.prop(p, MAINHAND), sprite).toBe(piece.id)
      // A weapon actively selected on the belt takes precedence over the main hand.
      c.select(p.slots!.findIndex(k => !k))
      expect(weaponOf(w, p)?.id, sprite).toBe(piece.id)
      expect(offhandOf(w, p)?.type).toBe(role.offhand!.type)
      expect(snapshot(eng).player.worn?.weapon?.sprite).toBe(sprite)
      // Keep base damage constant so the training bonus is observable on every drawing.
      // The three +1 talents and the two +10% talents must work on the equipped item.
      const range = w.num(piece, 'range', 1)
      const power = (primary: boolean) => {
        const hit = combatStrike(w, p, dummy, 5, range, piece, primary)
        if (job === 'cleric') {
          // A rolled health-per-hit affix is independent of Faith and the Winged Cross.
          const rolled = w.num(piece, 'sub:lifesteal')
          expect(w.stat(p, 'lifesteal'), key).toBe(rolled)
          expect(hit.drain - rolled, key).toBe(key === 'winged' ? 2 : 1)
        }
        return hit.power / (hit.critical ? 1.5 + w.stat(p, 'critDamage') : 1)
      }
      expect(power(false), key).toBeCloseTo(job === 'swordsman' || job === 'cleric' ? 5.5 : 6)
      if (job === 'swordsman') expect(power(true), key).toBeCloseTo(8) // ready scabbard
      if (job === 'ranger') expect(rangeBonus(w, p, piece), key).toBe(2) // Archery and Fletching
    }
    const loaded = reload(g).engine, lw = loaded.world
    for (const e of pieces) expect(itemInfo(loaded, e.id)?.sprite).toBe(w.spriteOf(e))
    expect(lw.prop(lw.player, MAINHAND)).toBe(w.prop(p, MAINHAND))
    expect(lw.hasTag(lw.player, 'skill:' + skill)).toBe(true)
    const unspent = lw.num(lw.player, 'skillPoints')
    join(loaded, job === 'assassin' ? 'mage' : 'assassin')
    expect(lw.num(lw.player, 'skillPoints')).toBe(unspent + 1)
    expect(lw.hasTag(lw.player, 'skill:' + skill)).toBe(false)
    expect(lw.prop(lw.player, MAINHAND)).toBeUndefined()
    const already = loaded.controls.count(starter.type)
    join(loaded, job)
    expect(loaded.controls.count(starter.type)).toBe(already)
  })
})

const claim = (eng: Engine, who: string, fact: string) => {
  expect(offers(eng, who)).toContain('collect-' + fact)
  eng.controls.talk(who, 'collect-' + fact)
  expect(eng.world.fact(fact)).toBe(1)
  expect(offers(eng, who)).not.toContain('collect-' + fact)
}

describe('optional commissions', () => {
  it('leaves a claim open when a manually split stack occupies the last slot', () => {
    const eng = start().engine, w = eng.world, p = w.player, c = eng.controls
    join(eng, 'ranger')
    const free = c.slotCount() - c.carried(true).size
    const bread = eng.author(() => {
      w.setFact('mq.dragon', 1)
      const place = { on: 'inside' as const, holder: p.id }
      for (let i = 0; i < free - 2; i++) w.create('item/weapon/blade/sword', place)
      return [w.create('item/food/bread', place), w.create('item/food/bread', place)]
    })
    c.sync()
    const from = p.slots!.indexOf(c.key(bread[0])), to = p.slots!.indexOf(null)
    expect(c.moveSlot(from, to, p.slotItems![from]![0], 1, 2)).toBe(true)
    expect(p.slots!.every(Boolean)).toBe(true)
    c.talk('npc.garrick', 'collect-mq.handcannon')
    expect(w.ofType(bronze)).toHaveLength(0)
    expect(w.fact('mq.handcannon')).toBeUndefined()
    expect(c.moveSlot(to, from, p.slotItems![to]![0], 1, 1)).toBe(true)
    claim(eng, 'npc.garrick', 'mq.handcannon')
    expect(c.count(bronze)).toBe(1)
  })

  it('checks the speaker, progress and free slot at hand-off, even for stale choices and late transfers', () => {
    const g = start(), eng = g.engine, w = eng.world, p = w.player, c = eng.controls
    const smith = 'npc.garrick', guild = 'npc.ottilie'
    const collect = () => c.talk(smith, 'collect-mq.handcannon')
    join(eng, 'ranger')
    collect()
    expect(c.count(bronze)).toBe(0)
    join(eng, 'mage')
    eng.author(() => {
      w.setFact('mq.dragon', 1)
      w.setFact('mq.blade', 1)
      w.setFact('ch3.granary', 1)
      w.setFact('mq.ore', 5)
      w.setFact('mq.coal', 3)
      w.create('item/weapon/blade/dragonsbane', { on: 'inside', holder: p.id })
    })
    collect()
    expect(c.count(bronze)).toBe(0)
    join(eng, 'ranger')
    expect(offers(eng, guild)).not.toContain('collect-ch3.handcannon')
    eng.author(() => w.setFact('ch3.end', 1))
    expect(offers(eng, smith)).toEqual(expect.arrayContaining(['trade', 'collect-mq.handcannon']))
    c.talk(guild, 'collect-mq.handcannon')
    c.talk(smith, 'trade')
    expect(w.fact('mq.handcannon')).toBeUndefined()
    claim(eng, guild, 'ch3.handcannon')
    expect([c.count(three), c.count(bronze)]).toEqual([1, 0])
    const free = c.slotCount() - c.carried(true).size
    const filler = eng.author(() => Array.from({ length: free }, () => w.create('item/weapon/blade/sword', { on: 'inside', holder: p.id })))
    c.sync()
    expect(c.carried(true).size).toBe(c.slotCount())
    collect()
    expect(w.ofType(bronze)).toHaveLength(0)
    expect(w.fact('mq.handcannon')).toBeUndefined()
    eng.author(() => w.destroy(filler[0]))
    c.sync()
    claim(eng, smith, 'mq.handcannon')
    collect()
    expect(w.ofType(bronze)).toHaveLength(1)
    expect(c.count(bronze)).toBe(1)
    expect(c.count('item/weapon/blade/dragonsbane')).toBe(1)
    expect(['mq.blade', 'mq.ore', 'mq.coal', 'mq.dragon', 'ch3.end'].map(k => w.fact(k))).toEqual([1, 5, 3, 1, 1])
    const again = reload(g).engine
    again.controls.talk(guild, 'collect-ch3.handcannon')
    again.controls.talk(smith, 'collect-mq.handcannon')
    expect([again.controls.count(three), again.controls.count(bronze)]).toEqual([1, 1])
  })

  it('uses one projectile, one mark and the quiver on diagonals, and keeps skill cooldowns across weapons', () => {
    const eng = start().engine, w = eng.world, p = w.player, c = eng.controls
    join(eng, 'ranger')
    const aim = { x: at.x + 3, y: at.y + 2 }
    const target = eng.author(() => {
      w.setFact('ch3.end', 1)
      w.setFact('mq.dragon', 1)
      w.setProp(offhandOf(w, p)!, 'element', 'ice')
      return w.create('actor/creature/slime/green_slime', { on: 'tile', map: at.map, ...aim }, { props: { hp: 5000, maxHp: 5000, def: 0 } })
    })
    claim(eng, 'npc.ottilie', 'ch3.handcannon')
    claim(eng, 'npc.garrick', 'mq.handcannon')
    for (const id of ['ranger-archery', 'steady-aim', 'sniper', 'fleet-archer', 'quick-draw', 'hunters-mark', 'multishot', 'multishot-plus', 'leap-shot', 'arrow-rain', 'rain-plus']) expect(c.learn(SKILL_BY_ID[id]), id).toBe(true)
    const bow = PROFESSION_BY_ID.ranger.weapon!.type
    const equip = (type: string) => {
      const piece = w.ofType(type).find(e => e.place.on === 'inside' && e.place.holder === p.id || e.id === p.held)!
      c.select(9)
      c.wear(piece.id, true)
      c.select(p.slots!.findIndex(k => !k))
      expect(weaponOf(w, p)?.id).toBe(piece.id)
    }
    for (const [i, type] of [bow, bronze, three].entries()) {
      equip(type)
      const plan = c.plan('primary', { ...aim, stack: [{ e: target.id }] })
      expect(plan).toMatchObject({ attack: true, target: { e: target.id } })
      w.fx = []
      eng.setCooldown('atk:' + p.id, 0)
      c.swing(plan!)
      const bolts = w.fx.filter(e => e.t === 'vfx' && e.fx.startsWith('bolt:'))
      expect(bolts).toHaveLength(1)
      expect(bolts[0]).toMatchObject({ offset: [3, 2], target: target.id, fx: expect.stringMatching(type === bow ? /^bolt:ice:.*:arrow$/ : /^bolt:ice:.*:pellet$/) })
      expect(w.fx.filter(e => e.t === 'damage' && e.who === target.id)).toHaveLength(1)
      expect(w.posOf(p)).toMatchObject(at)
      expect(p.combat?.markHits).toBe((i + 1) % 3)
    }
    expect(setSkill(eng, 0, 'multishot')).toBe(true)
    expect(setSkill(eng, 1, 'arrow-rain')).toBe(true)
    w.fx = []
    expect(cast(eng, 0, p, aim)).toBe(true)
    expect(w.fx.find(e => e.t === 'cast')).toMatchObject({ missile: 'pellet', lines: Array(5).fill(expect.anything()) })
    const cd = castLeft(eng, p, 'multishot')
    expect(cd).toBeGreaterThan(0)
    expect(cast(eng, 1, p, aim)).toBe(true)
    equip(bow)
    expect(p.combat?.rain).toMatchObject({ missile: 'pellet', left: 5 })
    expect(castLeft(eng, p, 'multishot')).toBe(cd)
    expect(cast(eng, 0, p, aim)).toBe(false)
  })
})

// Simulate the old roster file, not a whole-state save with the current roster already substituted.
function previous() {
  const old = structuredClone(index)
  delete old.player.props!.campaignArms
  const person = (id: string) => old.npcs.find(n => n.id === id) as Entity & { _items: Entity[] }
  const bram = person('npc.bram'), smith = person('npc.garrick'), abbot = person('npc.benedek')
  delete bram.props!['stockSprite:item/weapon/blade/katana']
  bram.props!.stock = String(bram.props!.stock).replace('|item/weapon/blunt/cross*1', '')
  bram._items = bram._items.filter(item => item.id !== 'npc.bram.stock5.0')
  delete bram._items.find(item => item.id === 'npc.bram.stock4.0')!.props!.itemSprite
  for (const n of old.npcs) for (const key of Object.keys(n.props!)) if (key.startsWith('stockMaterials:')) delete n.props![key]
  delete abbot.props!.gearLevel
  const dagger = 'item/weapon/blade/dagger'
  smith.props!.stock = String(smith.props!.stock).replace(dirk, dagger)
  const blade = smith._items.find(item => item.id === 'npc.garrick.stock2.0')!
  blade.type = dagger
  blade.name = { en: 'Steel Dagger', zh: '钢匕首' }
  blade.tags = ['material:steel', 'metal', 'conductive']
  blade.props!.power = 6
  abbot.props!.stock = String(abbot.props!.stock).replace('|' + crozier + '*1@ch5.abbot', '')
  return start(old)
}

describe('older campaign saves', () => {
  it('points once to a missed original on a stored map, with no replacement for a sold or missing weapon', () => {
    const old = previous(), eng = old.engine, w = eng.world
    const [loose, sold] = LEGENDARY_ARMS.assassin
    const remote = { ...structuredClone(room), id: 'ford' }
    old.loadChunk({ map: remote, entities: [] })
    eng.author(() => {
      w.create(loose, { on: 'tile', map: 'ford', x: 7, y: 9 })
      w.create(sold, { on: 'inside', holder: 'npc.garrick' })
      w.setFact('legend.galestring', 1)
    })
    const g = reload(old), after = g.engine.world
    expect(after.fact(legendFact(loose))).toBe(1)
    expect(after.fact(legendFact(sold))).toBe(1)
    expect(after.fact('legend.galestring')).toBe(1)
    const news = JSON.stringify(after.fx)
    expect(news).toContain('Nightfang')
    expect(news).toContain('7, 9')
    expect(news).not.toMatch(/Galestring|Mirrorshard/)
    g.loadChunk({ map: remote, entities: [] })
    expect(after.ofType(loose)).toHaveLength(1)
    expect(after.ofType(sold)).toHaveLength(1)
    expect(after.ofType(LEGENDARY_ARMS.ranger[0])).toHaveLength(0)
    expect(JSON.stringify(reload(g).engine.world.fx)).not.toContain('Nightfang')
  })

  it('ignores unverified old seal records and offers each earned arm only to the trained profession', () => {
    const old = previous(), eng = old.engine, w = eng.world
    join(eng, 'cleric')
    join(eng, 'swordsman')
    eng.author(() => {
      w.setFact('sins.defeated.alberic', 1)
      w.setFact('sins.defeated.matthias', 'unknown')
    })
    const after = reload(old).engine
    for (const job of ['swordsman', 'cleric']) {
      if (job !== 'swordsman') join(after, job)
      const [first, second] = LEGENDARY_ARMS[job]
      claim(after, 'npc.bram', legendFact(first))
      expect(after.controls.count(first)).toBe(1)
      expect(offers(after, 'npc.bram')).not.toContain('collect-' + legendFact(second))
    }
  })

  it('keeps a bought piece and its rolls through the sparse roster, never guessing the origin of plain pieces', () => {
    const old = previous(), eng = old.engine, w = eng.world
    join(eng, 'swordsman')
    const sword = buy(eng, 'npc.bram', 'item/weapon/blade/katana')
    const dagger = buy(eng, 'npc.garrick', 'item/weapon/blade/dagger')
    const named = eng.author(() => w.create(sword.type, { on: 'inside', holder: w.player.id }, { name: { en: 'Watercutter', zh: '断水' }, props: { power: 17, critChance: 0.03 } }))
    const g = reload(old), loaded = g.engine, after = loaded.world
    for (const e of [sword, dagger]) {
      const kept = after.get(e.id)!
      expect([kept.type, kept.name, kept.tags, kept.props, kept.place]).toEqual([e.type, e.name, e.tags, e.props, e.place])
      expect(after.spriteOf(kept)).not.toMatch(/^arm:/)
    }
    expect(itemInfo(loaded, named.id)).toMatchObject({ sprite: 'arm:watercutter', props: { power: 17, critChance: 0.03 } })
    morning(loaded, 'npc.bram')
    morning(loaded, 'npc.garrick')
    expect(stock(loaded, 'npc.bram', sword.type).map(e => after.spriteOf(e))).toEqual(['arm:inlaid'])
    const crosses = stock(loaded, 'npc.bram', 'item/weapon/blunt/cross')
    expect(crosses).toHaveLength(1)
    expect(after.materialOf(crosses[0])?.id).toBe('iron')
    expect(stock(loaded, 'npc.bram', 'item/weapon/blade/sword')).toHaveLength(1)
    expect(stock(loaded, 'npc.garrick', dirk)).toHaveLength(1)
    expect(after.materialOf(stock(loaded, 'npc.garrick', dirk)[0])).toBeDefined()
    const again = reload(g).engine
    expect(again.world.get(dagger.id)?.type).toBe(dagger.type)
    expect(again.world.get(sword.id)?.props).toEqual(sword.props)
    expect(stock(again, 'npc.bram', sword.type).map(e => again.world.spriteOf(e))).toEqual(['arm:inlaid'])
  })

  it('preserves unsold stock until the old slot is vacated, with no second slot or second gate', () => {
    const g = reload(previous()), eng = g.engine, w = eng.world
    const who = 'npc.garrick', dagger = 'item/weapon/blade/dagger'
    morning(eng, who)
    expect(stock(eng, who, dagger)).toHaveLength(1)
    expect(stock(eng, who, dirk)).toHaveLength(0)
    expect(stock(eng, 'npc.bram', dagger)).toHaveLength(1)
    expect(w.spriteOf(stock(eng, 'npc.bram', 'item/weapon/blade/katana')[0])).toBe('item:katana')
    buy(eng, who, dagger)
    const next = reload(g).engine
    morning(next, who)
    morning(next, who)
    expect(stock(next, who, dagger)).toHaveLength(0)
    expect(stock(next, who, dirk)).toHaveLength(1)
    expect(stock(next, 'npc.benedek', crozier)).toHaveLength(0)
    next.author(() => next.world.setFact('ch5.abbot', 1))
    morning(next, 'npc.benedek')
    expect(stock(next, 'npc.benedek', crozier)).toHaveLength(1)
  })

  it('replaces only one line of an expanded stock and preserves a player-sold dagger', () => {
    const old = previous(), w = old.engine.world, who = 'npc.garrick', dagger = 'item/weapon/blade/dagger'
    const smith = w.get(who)!
    old.engine.author(() => {
      const expanded = String(smith.props!.stock).replace(dagger + '*1', dagger + '*3')
      w.setProp(smith, 'stock', expanded + '|' + dagger + '*1@festival')
      w.create(dagger, { on: 'inside', holder: who }, { id: 'sold', name: 'Old knife', props: { power: 8 } })
    })
    const g = reload(old), eng = g.engine, after = eng.world
    const lines = String(after.prop(after.get(who)!, 'stock')).split('|')
    expect(lines).toEqual(expect.arrayContaining([dagger + '*2', dagger + '*1@festival', dirk + '*1']))
    expect(after.get('sold')).toMatchObject({ type: dagger, name: 'Old knife', props: { power: 8 } })
    morning(eng, who)
    expect(stock(eng, who, dirk)).toHaveLength(0)
    eng.author(() => after.place(after.get('npc.garrick.stock2.0')!, { on: 'inside', holder: 'player' }))
    const loaded = reload(g).engine
    morning(loaded, who)
    expect(stock(loaded, who, dagger)).toHaveLength(2)
    expect(stock(loaded, who, dirk)).toHaveLength(1)
    expect(loaded.world.get('sold')).toMatchObject({ type: dagger, name: 'Old knife', props: { power: 8 } })
  })

  it('reserves only the trained professions and seals already present at migration, sharing the natural drop facts', () => {
    const old = previous(), w = old.engine.world
    join(old.engine, 'swordsman')
    old.engine.author(() => {
      w.setFact('sins.defeated.alberic', 1)
      w.setFact('sins.defeated.matthias', 1)
      w.setFact('legend.nightfang', 1)
    })
    const g = reload(old), eng = g.engine, person = 'npc.bram'
    const [one, two] = LEGENDARY_ARMS.swordsman
    expect(offers(eng, person)).toContain('collect-' + legendFact(one))
    expect(offers(eng, person)).not.toContain('collect-' + legendFact(two))
    expect(slay(eng, 'pride').map(e => e.type)).toEqual([one])
    eng.controls.talk(person, 'collect-' + legendFact(one))
    expect(eng.controls.count(one)).toBe(0)
    claim(eng, person, legendFact(two))
    expect(slay(eng, 'envy').map(e => e.type)).toEqual([one])
    join(eng, 'cleric')
    const again = reload(g).engine
    expect(offers(again, person).some(id => id.startsWith('collect-'))).toBe(false)
    expect(again.world.fact('legend.nightfang')).toBe(1)
    expect(again.controls.count(two)).toBe(1)
    expect(again.world.ofType(one)).toHaveLength(1)
    expect(again.world.ofType('item/weapon/blade/dagger/nightfang')).toHaveLength(0)
  })

  it('never copies an existing item or extends eligibility after a transfer or a new seal', () => {
    const old = previous(), eng = old.engine, w = eng.world
    join(eng, 'cleric')
    const [one, two] = LEGENDARY_ARMS.cleric
    eng.author(() => {
      w.setFact('sins.defeated.alberic', 1)
      w.create(one, { on: 'inside', holder: 'npc.bram' })
    })
    const g = reload(old)
    expect(g.engine.world.fact(legendFact(one))).toBe(1)
    g.engine.author(() => g.engine.world.setFact('sins.defeated.matthias', 1))
    const after = reload(g).engine
    expect(offers(after, 'npc.bram').some(id => id.startsWith('collect-'))).toBe(false)
    expect(slay(after, 'envy', true)).toEqual([])
    expect(slay(after, 'pride').map(e => e.type)).toEqual([two])
    const fresh = start()
    join(fresh.engine, 'cleric')
    fresh.engine.author(() => fresh.engine.world.setFact('sins.defeated.alberic', 1))
    expect(offers(reload(fresh).engine, 'npc.bram').some(id => id.startsWith('collect-'))).toBe(false)
  })
})
