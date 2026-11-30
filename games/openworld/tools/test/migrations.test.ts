// Older saves brought up to the world as it is now (content migrate*.ts, game.ts upgradeSave; the client's upgrade
// hooks, games/openworld/client/src/game.ts): what a save already holds is the save's, so what the maps or the content
// changed since must be brought to it by hand — the Held Ground's plots and Firstlight's loom, the merchants' goods, the
// forged sets' pieces, the professions' skills that went.

import { describe, expect, it } from 'vitest'
import { Game, LOOSE, MAINHAND, OFFHAND, RuleLibrary, type Entity } from '@openworld/engine'
import { socialOf } from '@openworld/modules'
import { BASE_RULES, GAME, PLOTS_LAYOUT, PROFESSIONS_LAYOUT, RANGER_LAYOUT, SET_DEFS, SOCIAL, STOCK_LAYOUT, STORY_RULES, buildOntology, decodeChunk, migratePlots, migrateProfessions, migrateRainBarrels, migrateStock } from '@openworld-game/content'
import { CLIENT_GAME } from '../../client/src/game.ts'
import { buildFord } from '../src/demo/world.ts'

const onto = buildOntology()
const lib = () => new RuleLibrary([...BASE_RULES, ...STORY_RULES])

function game() {
  const { index, chunks } = buildFord()
  const g = Game.create(index, onto, lib())
  for (const c of chunks) g.loadChunk(decodeChunk(c))
  g.mods.provider = { resolve: () => new Promise<null>(() => {}) }
  const chunk = (id: string) => decodeChunk(chunks.find((c) => c.map.id === id)!)
  return { g, index, chunks, chunk, eng: g.engine, w: g.engine.world }
}

describe('the Held Ground\'s plots and Firstlight\'s loom in an older save', () => {
  it('a save that had been to both before they were staked out (fb7bb3a) gets every plot and the loom where the maps have them, the waypoint statue moved aside for it; a building already paid for rises on its plot', () => {
    const { g, chunk, eng, w } = game()
    const plots = structuredClone(Object.values(w.state.entities).filter((e) => e.type.startsWith('fixture/build/plot/')))
    expect(plots.map((e) => e.id).sort()).toEqual(['apothecary', 'arcane', 'kitchen', 'lodge1', 'lodge2', 'lodge3', 'loom', 'storehouse', 'workshop'].map((id) => `haven.plot.${id}`))
    const statue = (w.get('wp.village')!.place as { x: number; y: number })
    const loom = (w.get('village.loom')!.place as { x: number; y: number })
    // as such a save has them: no plots, no loom, the statue where the loom stands now; the workshop's materials
    // already handed over (the steward's build set its fact, but there was no plot to rise on)
    eng.author(() => {
      for (const e of [...plots.map((x) => w.get(x.id)!), w.get('village.loom')!]) w.destroy(e)
      w.place(w.get('wp.village')!, { on: 'tile', map: 'meadow', x: loom.x, y: loom.y })
      w.setFact('haven.build.workshop', 1)
    })
    expect(w.state.loadedMaps).toEqual(expect.arrayContaining(['haven', 'meadow']))
    eng.author(() => migratePlots(g, [chunk('haven'), chunk('meadow')]))
    expect(w.fact(PLOTS_LAYOUT)).toBe(true)
    for (const p of plots) expect([p.id, w.get(p.id)?.type, w.get(p.id)?.place]).toEqual([p.id, p.type, p.place])
    expect(w.get('village.loom')).toMatchObject({ type: 'fixture/craft/loom', place: { map: 'meadow', x: loom.x, y: loom.y } })
    expect(w.get('wp.village')!.place).toMatchObject({ map: 'meadow', x: statue.x, y: statue.y })
    // the plot paid for becomes its building at its next look
    eng.author(() => eng.teleport(w.player, { map: 'haven', x: 24, y: 22 }))
    for (let i = 0; i < 60 && w.get('haven.plot.workshop')!.type !== 'fixture/craft/workbench'; i++) eng.tick()
    expect(w.get('haven.plot.workshop')!.type).toBe('fixture/craft/workbench')
    expect(w.get('haven.plot.kitchen')!.type).toBe('fixture/build/plot/kitchen')
  })

  it('a map the save has not been to is left to come as it is built; a save marked as the world is now is left alone', () => {
    const { g, chunk, eng, w } = game()
    eng.author(() => {
      w.destroy(w.get('haven.plot.loom')!)
      w.destroy(w.get('village.loom')!)
      w.state.loadedMaps = w.state.loadedMaps.filter((m) => m !== 'meadow')
    })
    eng.author(() => migratePlots(g, [chunk('haven'), chunk('meadow')]))
    expect([!!w.get('haven.plot.loom'), !!w.get('village.loom')]).toEqual([true, false])
    eng.author(() => w.destroy(w.get('haven.plot.loom')!))
    eng.author(() => migratePlots(g, [chunk('haven')]))
    expect(w.get('haven.plot.loom')).toBeUndefined()
  })

  it('brings the new board and tables into a Held Ground kept whole by an old save', async () => {
    const { g, index, chunk, eng, w } = game()
    const ids = ['haven.table.1', 'haven.table.2', 'haven.table.3']
    eng.author(() => {
      w.transform(w.get('haven.board')!, 'fixture/sign/questboard')
      for (const id of ids) w.destroy(w.get(id)!)
      w.setFact('content.haven-plots-v2', true)
    })
    const saved = structuredClone(g.save({ whole: true }))
    delete saved.state.chunks?.haven
    const previousLoad = Game.load(structuredClone(saved), index, onto, lib(), GAME.upgradeSave)
    previousLoad.loadChunk(chunk('haven'))
    const savedAgain = structuredClone(previousLoad.save())
    expect(savedAgain.state.chunks?.haven?.gone).toEqual(expect.arrayContaining(ids))
    const occupied = chunk('haven').entities.find((e) => e.id === ids[0])!.place
    previousLoad.engine.author(() => previousLoad.engine.world.create('fixture/craft/workbench', occupied, { id: 'player.bench' }))
    const withWorkbench = structuredClone(previousLoad.save())
    expect(withWorkbench.state.chunks?.haven?.things?.some((e) => e.id === 'player.bench')).toBe(true)
    for (const [old, blocked] of [[saved, false], [savedAgain, false], [withWorkbench, true]] as const) {
      const loaded = Game.load(old, index, onto, lib(), GAME.upgradeSave)
      const world = loaded.engine.world
      await CLIENT_GAME.upgrade!(loaded, { index, chunk: async (id) => chunk(id) })
      loaded.loadChunk(chunk('haven'))
      expect(world.get('haven.board')?.type).toBe('fixture/sign/questboard/commissions')
      const restored = blocked ? ids.slice(1) : ids
      if (blocked) {
        expect(world.get('player.bench')?.place).toEqual(occupied)
        expect(world.get(ids[0])).toBeUndefined()
      }
      for (const id of restored) {
        expect(world.get(id)?.type).toBe('fixture/furniture/table')
        expect(world.state.chunks?.haven?.gone ?? []).not.toContain(id)
      }
      const again = Game.load(structuredClone(loaded.save()), index, onto, lib(), GAME.upgradeSave)
      again.loadChunk(chunk('haven'))
      expect(again.engine.world.get('haven.board')?.type).toBe('fixture/sign/questboard/commissions')
      for (const id of restored) expect(again.engine.world.get(id)?.type).toBe('fixture/furniture/table')
      if (blocked) {
        expect(again.engine.world.get('player.bench')?.place).toEqual(occupied)
        expect(again.engine.world.get(ids[0])).toBeUndefined()
      }
    }
  })

  it('keeps a wide fixture when a sparse save predates the new table sites', async () => {
    const { index, chunk } = game()
    const old = Game.create(index, onto, lib())
    const haven = chunk('haven')
    old.loadChunk(chunk('ford'))
    old.loadChunk({ ...haven, entities: haven.entities
      .filter((e) => !e.id.startsWith('haven.table.'))
      .map((e) => e.id === 'haven.board' ? { ...e, type: 'fixture/sign/questboard' } : e) })
    const at = { on: 'tile', map: 'haven', x: 22, y: 22 } as const
    old.engine.author(() => old.engine.world.add({ id: 'player.long-table', type: 'fixture/furniture/table/long', place: at }))
    const saved = structuredClone(old.save())
    expect(saved.state.chunks?.haven?.away).toBe(true)
    expect(saved.state.chunks?.haven?.gone ?? []).not.toContain('haven.table.1')
    const loaded = Game.load(saved, index, onto, lib(), GAME.upgradeSave)
    await CLIENT_GAME.upgrade!(loaded, { index, chunk: async (id) => chunk(id) })
    loaded.loadChunk(haven)
    const world = loaded.engine.world
    expect(world.get('player.long-table')?.place).toEqual(at)
    expect(world.get('haven.table.1')).toBeUndefined()
    expect(world.get('haven.table.2')?.type).toBe('fixture/furniture/table')
    expect(world.get('haven.table.3')?.type).toBe('fixture/furniture/table')
    loaded.engine.author(() => world.destroy(world.get('haven.table.2')!))
    const again = Game.load(structuredClone(loaded.save()), index, onto, lib(), GAME.upgradeSave)
    await CLIENT_GAME.upgrade!(again, { index, chunk: async (id) => chunk(id) })
    again.loadChunk(haven)
    expect(again.engine.world.get('player.long-table')?.place).toEqual(at)
    expect(again.engine.world.get('haven.table.1')).toBeUndefined()
    expect(again.engine.world.get('haven.table.2')).toBeUndefined()
    expect(again.engine.world.get('haven.table.3')?.type).toBe('fixture/furniture/table')
  })
})

describe('the rain barrel of an older save (docs/logs/0026)', () => {
  it('comes apart where it stands into its four planks and two sticks, once', () => {
    const { eng, w } = game()
    eng.author(() => {
      w.add({ id: 'old.barrel', type: 'fixture/farm/rain_barrel', props: { stored: 2, holds: 3 }, place: { on: 'tile', map: 'haven', x: 20, y: 20 } })
    })
    const at = (type: string) => w.placedAt('haven', 20, 20).filter((e) => e.type === type).length
    const planks = at('item/material/plank'), sticks = at('item/material/stick')
    eng.author(() => migrateRainBarrels(w))
    expect(w.get('old.barrel')).toBeUndefined()
    expect([at('item/material/plank') - planks, at('item/material/stick') - sticks]).toEqual([4, 2])
    eng.author(() => migrateRainBarrels(w))
    expect(at('item/material/plank') - planks).toBe(4)
  })

  it('puts a held barrel\'s materials in the holder\'s inventory and frees their hand', () => {
    const { eng, w } = game()
    const player = w.player
    const prior = new Set(player.contents)
    eng.author(() => {
      w.add({ id: 'old.held-barrel', type: 'fixture/farm/rain_barrel', place: { on: 'hand', holder: player.id } })
    })
    expect(player.held).toBe('old.held-barrel')

    eng.author(() => migrateRainBarrels(w))

    expect(player.held).toBeUndefined()
    expect(w.get('old.held-barrel')).toBeUndefined()
    const recovered = (player.contents ?? []).filter((id) => !prior.has(id)).map((id) => w.get(id))
    expect(recovered.map((item) => item?.type).sort()).toEqual([
      ...Array<string>(4).fill('item/material/plank'),
      ...Array<string>(2).fill('item/material/stick'),
    ])
    for (const item of recovered) expect(item?.place).toEqual({ on: 'inside', holder: player.id })
  })

  it('leaves a packed barrel as loose materials with the same owner', () => {
    const { eng, w } = game()
    const at = { on: 'tile', map: 'haven', x: 20, y: 20 } as const
    const before = new Set(w.placedAt(at.map, at.x, at.y).map((e) => e.id))
    eng.author(() => {
      w.add({ id: 'old.pack', type: LOOSE, place: at, props: { owner: 'player' } })
      w.add({ id: 'old.packed-barrel', type: 'fixture/farm/rain_barrel', place: { on: 'inside', holder: 'old.pack' } })
      migrateRainBarrels(w)
    })
    expect(w.get('old.pack')).toBeUndefined()
    expect(w.get('old.packed-barrel')).toBeUndefined()
    const recovered = w.placedAt(at.map, at.x, at.y).filter((e) => !before.has(e.id))
    expect(recovered.filter((e) => e.type === 'item/material/plank')).toHaveLength(4)
    expect(recovered.filter((e) => e.type === 'item/material/stick')).toHaveLength(2)
    for (const item of recovered) expect(w.prop(item, 'owner')).toBe('player')
  })

  it('converts a barrel when restoring a map put away in a save already marked as upgraded', () => {
    const { g, index, chunk, eng, w } = game()
    const barrel = 'old.away-barrel'
    const at = { map: 'haven', x: 20, y: 20 }
    const materials = (g: Game, type: string) => g.engine.world.placedAt(at.map, at.x, at.y).filter((e) => e.type === `item/material/${type}`).length
    const before = ['plank', 'stick'].map((type) => materials(g, type))
    eng.author(() => {
      w.add({ id: barrel, type: 'fixture/farm/rain_barrel', place: { on: 'tile', ...at } })
      w.setFact('content.rain-barrels-gone', true)
    })
    const saved = structuredClone(g.save())
    expect(saved.state.chunks?.haven?.things?.some((e) => e.id === barrel)).toBe(true)
    const loaded = Game.load(saved, index, onto, lib(), GAME.upgradeSave)
    loaded.loadChunk(chunk('ford'))
    loaded.loadChunk(chunk('haven'))
    expect(loaded.engine.world.get(barrel)).toBeUndefined()
    expect(['plank', 'stick'].map((type, i) => materials(loaded, type) - before[i])).toEqual([4, 2])

    const again = Game.load(structuredClone(loaded.save()), index, onto, lib(), GAME.upgradeSave)
    again.loadChunk(chunk('haven'))
    expect(again.engine.world.get(barrel)).toBeUndefined()
    expect(['plank', 'stick'].map((type, i) => materials(again, type) - before[i])).toEqual([4, 2])
  })
})

describe('the merchants of an older save', () => {
  it('restores Gisela\'s rain tolerance when a save keeps her older tags', () => {
    const { g, index, eng, w } = game()
    eng.author(() => w.removeTag(w.get('npc.gisela')!, 'endures:wet'))
    const saved = structuredClone(g.save())
    expect(saved.state.chunks?.['@people']?.changed?.['npc.gisela']?.tags).not.toContain('endures:wet')
    const loaded = Game.load(saved, index, onto, lib(), GAME.upgradeSave)
    expect(loaded.engine.world.hasTag(loaded.engine.world.get('npc.gisela')!, 'endures:wet')).toBe(true)
  })

  it('a pedlar\'s goods that wait for the road come into her pack the morning after their chapter opens, an older save\'s list taking them in (docs/logs/0023)', () => {
    const { g, index, eng, w } = game()
    const gisela = w.get('npc.gisela')!
    const now = String(w.prop(gisela, 'stock'))
    expect(now).toContain('item/material/salt/redmarch_red_salt*2@world.ch2')
    // carried from the start: only what waits for nothing
    const has = (type: string) => (gisela.contents ?? []).filter((id) => w.get(id)?.type === type).length
    expect(has('item/material/salt/frostfang_sea_salt')).toBe(2)
    expect(has('item/material/salt/redmarch_red_salt')).toBe(0)
    // as a save from before kept it (round one's list: nothing that waits), and its layout fact unset
    eng.author(() => {
      w.setProp(gisela, 'stock', now.split('|').filter((part) => !part.includes('@')).join('|'))
      w.setFact(STOCK_LAYOUT, false)
    })
    eng.author(() => migrateStock(g, index))
    expect(String(w.prop(gisela, 'stock')).split('|').sort()).toEqual(now.split('|').sort())
    const morning = () => {
      eng.author(() => w.setProp(gisela, 'restocked', -1))
      eng.queue({ kind: 'time/period', host: { e: 'npc.gisela' }, roles: {}, params: { name: 'morning' }, origin: 'world' })
    }
    morning()
    expect(has('item/material/salt/redmarch_red_salt')).toBe(0)
    eng.author(() => w.setFact('world.ch2', true))
    morning()
    expect(has('item/material/salt/redmarch_red_salt')).toBe(2)
    expect(has('item/material/wool/redmarch_fat_tail_fleece')).toBe(2)
    expect(has('item/material/salt/tithe_rock_salt')).toBe(0)
  })

  it('one who traded before keeps what it sold and sells what it sells now (every kind, at least as many); its next restock brings them', () => {
    const { g, index, eng, w } = game()
    const marta = w.get('npc.marta')!
    const tobin = w.get('npc.tobin')!
    const now = { marta: w.prop(marta, 'stock'), tobin: w.prop(tobin, 'stock') }
    // as their records were kept before every person traded (fb7bb3a): Marta's bread, Tobin's four things (one firework),
    // and something a save may hold that the world never gave (kept)
    eng.author(() => {
      w.setProp(marta, 'stock', 'item/food/bread*6')
      w.setProp(tobin, 'stock', 'item/vessel/flask/oil*2|item/clothing/hood*1|item/tool/lockpick*2|item/misc/firework*1|item/misc/dice*1')
      for (const id of [...(marta.contents ?? [])]) if (w.get(id)?.type === 'item/food/pie') w.destroy(w.get(id)!)
    })
    eng.author(() => migrateStock(g, index))
    expect(w.fact(STOCK_LAYOUT)).toBe(true)
    expect(w.prop(marta, 'stock')).toBe(now.marta)
    const tobins = new Map(String(w.prop(tobin, 'stock')).split('|').map((p) => p.split('*') as [string, string]))
    for (const part of String(now.tobin).split('|')) {
      const [type, n] = part.split('*')
      expect([type, tobins.get(type)]).toEqual([type, n])
    }
    expect(tobins.get('item/misc/dice')).toBe('1')
    // the next morning's restock (or asked to trade) fills to the list: pies again
    const s = socialOf(eng)
    expect(s.stock(marta).some((e) => e.type === 'item/food/pie')).toBe(false)
    const at = w.posOf(marta)!
    eng.author(() => (w.setProp(marta, 'restocked', -1), eng.travel(w.player, { map: at.map, x: at.x, y: at.y + 1 })))
    eng.controls.talk(marta.id, 'trade')
    expect(s.stock(marta).filter((e) => e.type === 'item/food/pie').length).toBe(2)
  })
})

describe('the forged sets\' pieces of an older save', () => {
  it('each piece takes its slot\'s set (the armour, the trinkets, none for the weapon and the off hand): a helmet with jewels, a blade and a parrier is not the armour\'s six', () => {
    const { g, index, chunks, eng, w } = game()
    const p = w.player
    const set = SET_DEFS.find((s) => s.id === 'shadowfang')!
    const worn = ['head', 'neck', 'ear', 'ring', 'weapon', 'arm']
    // as they were forged before a profession's gear was two sets (134c875): every piece its profession's one set
    const pieces: Entity[] = eng.author(() => {
      w.setProp(p, 'profession', 'assassin')
      return worn.map((slot) => {
        const piece = set.pieces.find((x) => x.slot === slot)!
        const e = w.create(piece.type, { on: 'inside', holder: p.id }, { props: { set: set.id, ...(piece.props ?? {}) } })
        w.setProp(p, `wear:${slot}`, e.id)
        return e
      })
    })
    expect(w.worn(p).length).toBe(6)
    // the armour's six pieces' bonus (each hit draws a health) from one helmet and five that are not armour
    expect(w.stat(p, 'lifesteal')).toBe(1)
    const loaded = Game.load(structuredClone(g.save()), index, onto, lib(), GAME.upgradeSave)
    for (const c of chunks) loaded.loadChunk(decodeChunk(c))
    const lw = loaded.engine.world
    expect(pieces.map((e) => lw.get(e.id)!.props?.set)).toEqual(['shadowfang', 'shadowfang_trinkets', 'shadowfang_trinkets', 'shadowfang_trinkets', undefined, undefined])
    expect(lw.stat(lw.player, 'lifesteal')).toBe(0)
    // the trinkets, three of three, give theirs
    const t3 = set.trinkets.find((b) => b.pieces === 3)!
    expect(lw.stat(lw.player, 'holdFast')).toBeCloseTo(t3.props.holdFast ?? 0, 5)
  })
})

describe('the warrior gone and the mage\'s paths remade, in an older save (2026-11-05)', () => {
  it('a warrior\'s skills come back as points, their grants undone; it has no profession, to choose again; the bar lets go of what went; the Oathbrand is a sword like any other', () => {
    const { g, eng, w } = game()
    const p = w.player
    const [maxHp, atk] = [w.num(p, 'maxHp'), w.num(p, 'atk')]
    const sword = eng.author(() => {
      w.setProp(p, 'profession', 'warrior')
      w.setProp(p, 'path', 'berserker')
      w.setProp(p, 'advancement', 3)
      w.setProp(p, 'skillPoints', 1)
      // as such a save has them: the tags, and what Unbreakable, Iron Body and Weapon Master granted
      for (const id of ['vitality', 'warrior-arms', 'unbreakable', 'warlord', 'blood-rage', 'iron-body', 'weapon-master']) w.addTag(p, `skill:${id}`)
      w.setProp(p, 'maxHp', maxHp + 30)
      w.setProp(p, 'atk', atk + 3)
      p.skillbar = ['blood-rage', null, 'whirlwind']
      const it = w.create('item/weapon/blade/sword/oathbrand', { on: 'inside', holder: p.id }, { props: { relic: 'oathbrand', power: 9 } })
      w.setProp(p, MAINHAND, it.id)
      return it
    })
    eng.author(() => migrateProfessions(g))
    expect(w.fact(PROFESSIONS_LAYOUT)).toBe(true)
    // six skills gone, Warlord two points: seven back; Vitality (everyone's) kept
    expect([w.prop(p, 'profession'), w.prop(p, 'path'), w.num(p, 'skillPoints')]).toEqual([undefined, undefined, 8])
    expect([w.num(p, 'maxHp'), w.num(p, 'atk')]).toEqual([maxHp, atk])
    expect((p.tags ?? []).filter((t) => t.startsWith('skill:'))).toEqual(['skill:vitality'])
    expect(p.skillbar).toEqual([null, null, 'whirlwind'])
    expect([w.get(sword.id)?.type, w.prop(sword, 'relic'), w.num(sword, 'power'), w.prop(p, MAINHAND)]).toEqual(['item/weapon/blade/sword', undefined, 9, sword.id])
  })

  it('a Dawnbringer keeps the mage and chooses a path again; the shared mastery\'s skills come back as points; a shield (the Unfallen Wall too) is taken apart; the mage\'s tome is handed over', () => {
    const { g, eng, w } = game()
    const p = w.player
    const count = (type: string) => (p.contents ?? []).filter((id) => w.get(id)?.type === type).length
    const [wall, steel] = eng.author(() => {
      w.setProp(p, 'profession', 'mage')
      w.setProp(p, 'kit.mage', true)
      w.setProp(p, 'path', 'dawnbringer')
      w.setProp(p, 'advancement', 3)
      w.setProp(p, 'skillPoints', 0)
      for (const id of ['fireball', 'dawnlight', 'daybreak', 'arcane-mastery', 'mana-flow']) w.addTag(p, `skill:${id}`)
      w.setProp(p, 'cdr', 0.1)
      const it = w.create('item/armor/shield/unfallen', { on: 'inside', holder: p.id }, { props: { relic: 'unfallen', block: 0.15, slot: 'arm' } })
      w.setProp(p, OFFHAND, it.id)
      return [it, w.create('item/armor/shield', { on: 'inside', holder: p.id }, { tags: ['material:steel'], props: { slot: 'arm' } })]
    })
    const [planks, bars] = [count('item/material/plank'), count('item/material/steel_bar')]
    eng.author(() => migrateProfessions(g))
    expect([w.prop(p, 'profession'), w.prop(p, 'path'), w.num(p, 'advancement'), w.num(p, 'skillPoints'), w.num(p, 'cdr')]).toEqual(['mage', undefined, 3, 5, 0])
    expect((p.tags ?? []).filter((t) => t.startsWith('skill:'))).toEqual(['skill:fireball'])
    // the two shields gone: two planks each, two bars of the steel one's metal
    expect([w.get(wall.id), w.get(steel.id), count('item/material/plank') - planks, count('item/material/steel_bar') - bars]).toEqual([undefined, undefined, 4, 2])
    // the off hand freed, the mage's tome in it
    expect(w.get(w.prop(p, OFFHAND) as string)?.type).toBe('item/armor/tome')
    // (once is enough: a save marked as the world is now is left alone)
    eng.author(() => (w.setProp(p, 'path', 'dawnbringer'), migrateProfessions(g)))
    expect(w.prop(p, 'path')).toBe('dawnbringer')
  })
})

describe('the ranger\'s paths remade, in an older save (2026-11-12)', () => {
  it('a Trapper or a Beastmaster is a Hunter, a Sharpshooter the Sniper; every point of the old paths and the Master Archer comes back, the first tree kept; the bar lets go of them', () => {
    const { g, eng, w } = game()
    const p = w.player
    eng.author(() => {
      w.setProp(p, 'profession', 'ranger')
      w.setProp(p, 'path', 'beastmaster')
      w.setProp(p, 'advancement', 3)
      w.setProp(p, 'skillPoints', 1)
      // a Beastmaster's skills, its ultimate (two points), and the Master Archer's (Thousand Arrows two more)
      for (const id of ['ranger-archery', 'multishot', 'pack-bond', 'call-the-hound', 'the-pack', 'hawks-patience', 'thousand-arrows']) w.addTag(p, `skill:${id}`)
      p.skillbar = ['multishot', 'call-the-hound', 'thousand-arrows']
      // (as if the change before had been made already: only the ranger's is new)
      w.setFact(PROFESSIONS_LAYOUT, true)
    })
    eng.author(() => migrateProfessions(g))
    expect(w.fact(RANGER_LAYOUT)).toBe(true)
    expect([w.prop(p, 'profession'), w.prop(p, 'path'), w.num(p, 'advancement'), w.num(p, 'skillPoints')]).toEqual(['ranger', 'hunter', 3, 8])
    expect((p.tags ?? []).filter((t) => t.startsWith('skill:'))).toEqual(['skill:ranger-archery', 'skill:multishot'])
    expect(p.skillbar).toEqual(['multishot', null, null])
    // a Sharpshooter keeps its path, now the Sniper's, and is given back its points the same
    eng.author(() => {
      w.setFact(RANGER_LAYOUT, false)
      w.setProp(p, 'path', 'sharpshooter')
      w.setProp(p, 'skillPoints', 0)
      for (const id of ['eagle-eye', 'deadeye', 'heartseeker']) w.addTag(p, `skill:${id}`)
      migrateProfessions(g)
    })
    expect([w.prop(p, 'path'), w.num(p, 'skillPoints'), w.hasTag(p, 'skill:deadeye')]).toEqual(['sharpshooter', 4, false])
  })
})

describe('residents who came to live on the Held Ground before it had a table, in an older save (docs/logs/0011)', () => {
  /** Vigo asked to live on the Held Ground, then his day put back as such a save kept it: asleep in bed, the rest at his day place, no meal. */
  function oldResident() {
    const f = game()
    const { eng, w } = f
    const p = w.player
    const vigo = w.get('npc.vigo')!
    eng.author(() => {
      w.setFact('sins.defeated.alberic', 1)
      socialOf(eng).changeRegard(vigo, p.id, 1000)
      const at = w.posOf(vigo)!
      eng.travel(p, { map: at.map, x: at.x, y: at.y + 1 })
    })
    eng.controls.sync()
    eng.controls.talk(vigo.id, 'invite')
    eng.tick()
    const r = w.get(vigo.id)!.npc!.resident!
    expect(r.map).toBe(SOCIAL.residence!.map)
    const now = structuredClone(r.schedule)
    const bed = now.find((s) => s.activity === 'sleep')!
    const day = now.find((s) => s.activity === 'live')!
    eng.author(() => void (r.schedule = [{ ...bed }, { ...day, from: 7, to: 21 }]))
    expect(r.schedule.some((s) => s.activity === 'eat')).toBe(false)
    return { ...f, id: vigo.id, now, bed, day }
  }

  it('a day without meals becomes the residence\'s as it is now — two meals tending hunger, the day place the map\'s anchor by the hearth — and only once', () => {
    const { eng, w, id, now, bed, day } = oldResident()
    const r = () => w.get(id)!.npc!.resident!
    // (the day place where an older map had it: elsewhere — here, at the bed)
    eng.author(() => void (r().schedule = [{ ...bed }, { ...day, x: bed.x, y: bed.y, from: 7, to: 21 }]))
    eng.author(() => GAME.upgradeSave!(eng))
    expect(r().schedule).toEqual(now)
    for (const s of r().schedule.filter((s) => s.activity === 'eat')) expect(s.tends).toContain('hungry')
    // a day that has its meals already is left as it is
    eng.author(() => GAME.upgradeSave!(eng))
    expect(r().schedule).toEqual(now)
  })

  it('loaded from a save: the bed and the day place kept, the residence\'s day round them', () => {
    const { g, index, id, bed, day } = oldResident()
    const loaded = Game.load(structuredClone(g.save()), index, onto, lib(), GAME.upgradeSave)
    const r = loaded.engine.world.get(id)!.npc!.resident!
    expect(r.schedule.map((s) => [s.from, s.to, s.activity])).toEqual(SOCIAL.residence!.days.map((d) => [d.from, d.to, d.activity]))
    for (const s of r.schedule) expect([s.activity, s.x, s.y]).toEqual(s.activity === 'sleep' ? ['sleep', bed.x, bed.y] : [s.activity, day.x, day.y])
    for (const s of r.schedule.filter((s) => s.activity === 'eat')) expect(s.tends).toContain('hungry')
  })
})
