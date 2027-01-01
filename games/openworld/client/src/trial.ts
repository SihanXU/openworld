// The trial grounds' acts (docs/trial.md), run in the game's worker for the trial's panel (ui/trial.ts): a profession
// taken up on any path, its skills learned at once; any creature or boss set down on the field; the traveller made
// whole. A trial is a world of its own built by its author's hand, as the boss challenge is (boss-challenge.ts): nothing
// of it is saved, and nothing outside the trial grounds is touched.

import { OFFHAND, isA, learnSkill, onPath, tickAt, type Entity, type Game, type SkillDef } from '@openworld/engine'
import { castKey, chooseProfession, itemProfession, knownActives, refundProfessionSkills, setSkill, SKILLBAR_SLOTS } from '@openworld/modules'
import { BOSSES, BOSS_BY_ID, CREATURE_ROLES, PROFESSION_BY_ID, SKILLS, SKILL_PROFESSIONS, TRIAL, createBoss } from '@openworld-game/content'
import { TRIAL_WEAPONS } from './trial-weapons.ts'

/** How a creature set down behaves: it comes at one, it answers only a blow, or it stands and takes blows (a dummy). */
export type TrialMode = 'fight' | 'wary' | 'still'

export type TrialOp =
  /** Take up a profession: the first advancement only, or on a path (the second), or its third too; its skills learned, or the points to learn them. */
  | { op: 'profession'; id: string; path?: string; tier: 1 | 2 | 3; learn: boolean; sample?: number }
  /** Change only the issued trial weapon, leaving learned skills, timers and bar intact. */
  | { op: 'weapon'; id: string; sample: number }
  | { op: 'creature'; type: string; count: number; mode: TrialMode }
  | { op: 'boss'; id: string }
  /** Everything called on the field taken away. */
  | { op: 'clear' }
  /** Health full, every status gone, every skill ready. */
  | { op: 'heal' }
  | { op: 'god'; on: boolean }
  /** The hour of the day (forward only, as the dev console's: cooldowns are ticks). */
  | { op: 'hour'; hour: number }

/** Points over what the profession's own skills cost: the general branches, to try beside them. */
export const SPARE_POINTS = 30
/** A dummy's health: blow after blow, it stands. */
export const DUMMY_HP = 9999
/** The tag on what the trial sets down (the field is cleared of them). */
const CALLED = 'trial:called'

/** The creature kinds the trial sets down: every kind the world has, but the bosses' bodies (each set down whole: `boss`). */
export function trialCreatures(types: Record<string, unknown>): string[] {
  const ids = Object.keys(types)
  const parents = new Set(ids.map((id) => id.slice(0, id.lastIndexOf('/'))))
  const bodies = new Set(BOSSES.map((b) => b.type))
  return ids.filter((id) => id.startsWith('actor/creature/') && !parents.has(id) && !bodies.has(id) && !id.startsWith('actor/creature/sin/'))
}

/** The advancement a skill is of: its tier (the third's), else the second for a path's, else the first. */
export const skillAdvancement = (s: SkillDef): number => s.tier ?? (s.path ? 2 : 1)

/** The profession's own skills open on this path to this advancement (docs/advancement.md). */
export const trialSkills = (profession: string, path: string | undefined, tier: number) =>
  SKILLS.filter((s) => s.profession === profession && onPath(s, path) && skillAdvancement(s) <= tier)

/** What the field is cleared of: what the trial set down, what fights leave lying there (hazards, what was dropped). */
const leftOnField = (e: Entity) => e.place.on === 'tile' && (!!e.tags?.includes(CALLED) || e.type.startsWith('fixture/hazard/') || e.type.startsWith('item/'))

/** The trial's acts: false when there is no trial here, or the act asks for what is not. */
export function applyTrial(game: Game, op: TrialOp): boolean {
  const eng = game.engine, w = eng.world, p = w.player
  // (only on the trial grounds: the hook is the game's, the runtime passes any page's word through)
  if (w.posOf(p)?.map !== TRIAL.map || w.num(p, TRIAL.mark) !== 1) return false
  switch (op.op) {
    case 'profession': return profession(game, op)
    case 'weapon': return switchWeapon(game, op.id, op.sample)
    case 'creature': return creature(game, op)
    case 'boss': return boss(game, op.id)
    case 'clear':
      eng.author(() => { for (const e of w.entitiesOnMap(TRIAL.map).filter(leftOnField)) w.destroy(e) })
      return true
    case 'heal':
      eng.author(() => {
        for (const s of Object.keys(p.statuses ?? {})) w.clearStatus({ e: p.id }, s)
        w.setProp(p, 'hp', w.num(p, 'maxHp', 1))
      })
      for (const a of knownActives(eng, p)) eng.setCooldown(castKey(a.id, p.id), 0)
      return true
    case 'god':
      eng.author(() => {
        w.setProp(p, 'invulnerable', op.on || undefined)
        if (op.on) w.setProp(p, 'hp', w.num(p, 'maxHp', 1))
      })
      return true
    case 'hour': {
      if (!(op.hour >= 0 && op.hour < 24)) return false
      const today = tickAt(w.calendar().day, op.hour)
      w.state.tick = today >= w.state.tick ? today : tickAt(w.calendar().day + 1, op.hour)
      return true
    }
  }
  return false
}

function switchWeapon(game: Game, id: string, sample: number): boolean {
  const eng = game.engine, w = eng.world, p = w.player
  if (w.prop(p, 'profession') !== id || !Object.hasOwn(TRIAL_WEAPONS, id)) return false
  const line = TRIAL_WEAPONS[id]
  const next = line.find((entry) => entry.sample === sample)
  const arm = w.get(p.held)
  if (!next || !arm || arm.frozenBy || !line.some((entry) => entry.type === arm.type)) return false
  if (arm.type === next.type) return true
  // Trial types exist in this world's private ontology only. Transform the held
  // instance rather than issuing items, so switching cannot fill the bag.
  eng.author(() => {
    if (!w.onto.hasType(next.type)) w.onto.addType(next.def)
    w.transform(arm, next.type)
  })
  eng.controls.sync()
  return true
}

function profession(game: Game, op: Extract<TrialOp, { op: 'profession' }>): boolean {
  const eng = game.engine, w = eng.world, p = w.player
  if (!Object.hasOwn(PROFESSION_BY_ID, op.id)) return false
  const def = PROFESSION_BY_ID[op.id]
  const piece = TRIAL_WEAPONS[op.id]?.find((entry) => entry.sample === op.sample)
  if (op.sample !== undefined && !piece) return false
  const tier = Math.min(3, Math.max(1, Math.floor(op.tier))) as 1 | 2 | 3
  const path = tier >= 2 ? def?.paths?.find((x) => x.id === op.path)?.id : undefined
  if (!def || (tier >= 2 && !path)) return false
  for (const s of SKILLS) eng.skills.set(s.id, s)
  const own = trialSkills(def.id, path, tier)
  eng.author(() => {
    // every skill given back (the general ones too: each trial starts from the same points), the old kit taken away
    refundProfessionSkills(w, p, SKILLS, () => true)
    for (const id of [...(p.contents ?? []), ...(p.held ? [p.held] : [])]) {
      const item = w.get(id)
      if (item && itemProfession(w, item)) w.destroy(item)
    }
    w.setProp(p, OFFHAND, undefined)
    for (const r of SKILL_PROFESSIONS) w.setProp(p, `kit.${r.id}`, undefined)
    // taken up as at a trainer: the weapon handed over, the off-hand piece worn
    if (piece && !w.onto.hasType(piece.type)) w.onto.addType(piece.def)
    const offhand = piece && def.id === 'ranger' && def.offhand
      ? { ...def.offhand, name: { en: 'Ammunition Pouch', zh: '弹药袋' } }
      : def.offhand
    chooseProfession(w, p, piece ? { ...def, weapon: { type: piece.type }, offhand } : def, SKILLS)
    w.setProp(p, 'advancement', tier)
    w.setProp(p, 'path', path)
    w.setProp(p, 'skillPoints', SPARE_POINTS + own.reduce((n, s) => n + (s.cost ?? 1), 0))
    // learned in the tree's order: a skill once those it requires are
    if (op.learn) for (let left = own.slice(); left.length; ) {
      const next = left.findIndex((s) => learnSkill(w, p, s))
      if (next < 0) break
      left.splice(next, 1)
    }
    w.setProp(p, 'hp', w.num(p, 'maxHp', 1))
  })
  eng.controls.sync()
  // the weapon in hand: its slot of the toolbar chosen
  const weapon = (p.contents ?? []).map((id) => w.get(id)).find((e): e is Entity => !!e && isA(e.type, piece?.type ?? def.weapon!.type))
  const slot = weapon ? (p.slotItems ?? []).findIndex((ids) => ids?.includes(weapon.id)) : -1
  if (slot >= 0) eng.controls.select(slot)
  // the skill bar: the newest first (the third's, the path's, then the first tree's), as many as it holds
  const actives = knownActives(eng, p).map((a) => a.id)
  const order = (id: string) => { const def = eng.skills.get(id); return def ? -skillAdvancement(def) : 0 }
  const bar = [...actives].sort((a, b) => order(a) - order(b)).slice(0, SKILLBAR_SLOTS)
  for (let i = 0; i < SKILLBAR_SLOTS; i++) setSkill(eng, i, null)
  bar.forEach((id, i) => setSkill(eng, i, id))
  for (const id of actives) eng.setCooldown(castKey(id, p.id), 0)
  return true
}

/** The open cells of the field nearest a spot, clear of the traveller and of what stands there: as many as asked. */
function cellsNear(game: Game, at: [number, number], n: number, apart = 1): [number, number][] {
  const w = game.engine.world
  const [fx, fy, fw, fh] = TRIAL.field
  const me = w.posOf(w.player)!
  const out: [number, number][] = []
  for (let r = 0; r < Math.max(fw, fh) && out.length < n; r++)
    for (let dy = -r; dy <= r && out.length < n; dy++)
      for (let dx = -r; dx <= r && out.length < n; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue
        const x = at[0] + dx, y = at[1] + dy
        if (x < fx || y < fy || x >= fx + fw || y >= fy + fh) continue
        if (Math.max(Math.abs(x - me.x), Math.abs(y - me.y)) < 3) continue
        if (!w.walkable(TRIAL.map, x, y) || w.placedAt(TRIAL.map, x, y).length) continue
        if (out.some(([ox, oy]) => Math.max(Math.abs(ox - x), Math.abs(oy - y)) < apart)) continue
        out.push([x, y])
      }
  return out
}

function creature(game: Game, op: Extract<TrialOp, { op: 'creature' }>): boolean {
  const eng = game.engine, w = eng.world, p = w.player
  if (!trialCreatures(w.onto.data.types).includes(op.type)) return false
  const me = w.posOf(p)!
  // a little way up the field from where one stands, toward its middle
  const at: [number, number] = [me.x, Math.max(TRIAL.field[1] + 2, me.y - 6)]
  const cells = cellsNear(game, at, Math.min(10, Math.max(1, Math.floor(op.count))), 2)
  const ranged = CREATURE_ROLES[op.type] === 'caster'
  eng.author(() => {
    // (they stand up the field: one turns to them)
    p.facing = 'up'
    for (const [x, y] of cells) {
      const made = w.create(op.type, { on: 'tile', map: TRIAL.map, x, y }, {
        facing: 'down',
        tags: [CALLED],
        // (a dummy has no mind of its own: it stands where it is set and takes blows, and a blow makes it no one's foe,
        // as one with a mind is made the foe of whoever struck it)
        ...(op.mode === 'still'
          ? { props: { hp: DUMMY_HP, maxHp: DUMMY_HP } }
          : { ai: { behaviour: ranged ? 'ranged' : 'melee', temper: op.mode === 'fight' ? 'aggressive' : 'wary', sight: 8, leash: 40, home: { map: TRIAL.map, x, y } } }),
      })
      eng.touch({ e: made.id })
    }
  })
  return cells.length > 0
}

function boss(game: Game, id: string): boolean {
  const eng = game.engine, w = eng.world, p = w.player
  if (!BOSS_BY_ID[id]) return false
  const [x, y] = TRIAL.boss
  eng.author(() => {
    // one boss at a time on the field, the last fight's leavings swept away (what was called beside it stays): its body
    // is large and its fight the field's whole
    for (const e of w.entitiesOnMap(TRIAL.map).filter((e) => e.boss || (leftOnField(e) && !w.isAgent(e)))) w.destroy(e)
    // one stands facing it, within its sight (its encounter's), as one comes into its arena in the game
    eng.teleport(p, { map: TRIAL.map, x, y: y + TRIAL.facing })
    p.facing = 'up'
    const body = createBoss(id, { map: TRIAL.map, x, y }, `trial.${id}.${w.state.tick}`)
    body.tags = [...(body.tags ?? []), CALLED]
    w.add(body)
  })
  return true
}
