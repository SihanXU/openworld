// Active skills (docs/skill-tree.md, the skill bar): a skill learned in the tree that is cast — from the
// skill bar's six slots (1–6 with the skill bar up: F) — and then rests for its cooldown. Like the dash (combat.ts), a cast is
// the game's own logic made of the acts every actor has: its blows are acts of using the weapon on what
// it strikes (their outcomes are the rules'), its steps are moves; what it leaves on the caster (a speed,
// a guard, a veil, a poisoned edge) is combat bookkeeping, as a dash's slipstream is; a mending is told
// to the caster, who answers it (content body/stage). Content says the numbers (SkillDef.active); this
// says what each kind does.

import { DIRS, OPPOSITE, offhandOf, shotFacing, shotPath, shotVector, weaponOf, type ShotVector, type ActiveDef, type CastFx, type Dir, type Engine, type Entity, type FxEvent, type KnownActive, type Pos, type SkillDef } from '@openworld/engine'
import { alone, combatStrike, finishCombatStrike, offhandsOf, paid, setPowersOf, summonerOf, type Strike } from './combat.ts'
import { advancementOf, ownWeapon, pathOf, professionOf } from './profession.ts'

/** How many slots the skill bar has. */
export const SKILLBAR_SLOTS = 6

/** The cooldown an actor's cast of a skill rests on. */
export const castKey = (skill: string, actor: string) => `skill:${skill}:${actor}`

export type CastRefusal = 'unknown' | 'passive' | 'unlearned' | 'profession' | 'busy' | 'cooling' | 'nothing'


/**
 * The active skills an actor has now: those it learned (in the tree, or from a book: its `skillFrom:<id>`), and those
 * what it wears lends it (a piece's `skill` prop: while it is worn, whatever one's profession).
 */
export function knownActives(eng: Engine, e: Entity): KnownActive[] {
  const w = eng.world
  const out: KnownActive[] = []
  for (const t of [...(e.tags ?? [])]) {
    if (!t.startsWith('skill:')) continue
    const id = t.slice('skill:'.length)
    if (eng.skills.get(id)?.active) out.push({ id, source: w.prop(e, `skillFrom:${id}`) === 'book' ? 'book' : 'tree' })
  }
  for (const it of w.worn(e)) {
    const id = w.prop(it, 'skill')
    if (typeof id === 'string' && eng.skills.get(id)?.active && !out.some((k) => k.id === id)) out.push({ id, source: 'gear', item: it.id })
  }
  return out
}

/** Why an actor cannot cast a skill now (undefined: it can). */
export function cannotCast(eng: Engine, e: Entity, def: SkillDef | undefined): CastRefusal | undefined {
  const w = eng.world
  if (!def) return 'unknown'
  if (!def.active) return 'passive'
  const known = knownActives(eng, e).find((k) => k.id === def.id)
  if (!known) return 'unlearned'
  // what a piece lends is its own, whoever wears it; what one learned follows one's profession
  if (known.source !== 'gear' && def.profession && def.profession !== professionOf(w, e)) return 'profession'
  if (eng.busy(e) || e.place.on !== 'tile') return 'busy'
  if (!eng.ready(castKey(def.id, e.id))) return 'cooling'
  return undefined
}

const has = (e: Entity, id: string) => !!e.tags?.includes(`skill:${id}`)

/**
 * A skill as the caster casts it: its own numbers, plus what the talents it learned that strengthen it add
 * (SkillDef.modifies), its cooldown shortened by the caster's `cdr` (Mana Surge; at most by half).
 */
export function effectiveActive(eng: Engine, e: Entity, def: SkillDef): ActiveDef {
  const a: ActiveDef = { ...def.active! }
  // Bind the projectile at cast time. A delayed volley keeps its original
  // ammunition even if the ranger changes weapons before the first impact.
  if (def.profession === 'ranger' && (a.missile === 'arrow' || (!a.missile && ['multishot', 'leap-shot', 'pierce', 'rain', 'chain', 'shot'].includes(a.kind)))) {
    const weapon = weaponOf(eng.world, e)
    if (weapon && ownWeapon(eng.world, e, weapon) && eng.world.prop(weapon, 'missile') === 'pellet') a.missile = 'pellet'
  }
  for (const t of eng.skills.values()) {
    const m = t.modifies
    if (!m || m.skill !== def.id || !has(e, t.id)) continue
    for (const k of ['cooldown', 'power', 'range', 'count', 'ticks', 'radius'] as const) if (m[k] !== undefined) a[k] = (a[k] ?? (k === 'power' ? 1 : 0)) + m[k]!
  }
  // (the sets' own: the Shroud's keeper rests less near the end, one with a companion at their side always — content SET_POWERS)
  const powers = setPowersOf(eng.world, e)
  const kept = (powers.has('shroudward') && eng.world.num(e, 'hp') <= eng.world.num(e, 'maxHp', 1) * 0.5 ? 0.25 : 0) + (powers.has('second') && !alone(eng.world, e) ? 0.15 : 0)
  // (the advancements' passives and buffs; Ember Heart's fire, a Storm Spirit's lightning)
  const quick = Object.entries(QUICKER).some(([id, element]) => a.element === element && has(e, id)) ? 0.2 : 0
  a.cooldown = Math.max(5, Math.round(a.cooldown * (1 - Math.min(0.5, Math.max(0, eng.world.stat(e, 'cdr') + kept + paid(eng.world, e, 'cdr') + quick)))))
  return a
}

/** A blow of the cast landed (Marksman counts a cast that hit). */
let landed = false
/** The skill being cast (castSkill sets it): what a buff and a mark are kept under. */
let casting = ''
/** The colours its effects are drawn in (ActiveDef.look; the renderer's skill effects). */
let look = 'arcane'

/**
 * The cast being resolved, as it will be shown (FxEvent `cast`, docs/skill-shows.md §3): begun before anything happens,
 * so it stands before its blows' harm among the frame's events, and filled as the cast goes — the blows it lands
 * (`blow`), the way its caster went (`leap`), and what each kind knows of its own shape.
 */
let rec: CastFx | undefined
/** Which of a cast's cuts or shafts the blows now landing are of. */
let cut: number | undefined
/** The blow of a cast that has just felled someone, while what follows a felling is worked out (`onDefeat`). */
let felling: { cast: number; hit: number } | undefined
const SEQ = new WeakMap<Engine, number>()

function begin(eng: Engine, a: Entity, skill: string, kind: string, colours: string, where: { map: string; x: number; y: number }, more: Partial<CastFx> = {}): CastFx {
  const seq = (SEQ.get(eng) ?? 0) + 1
  SEQ.set(eng, seq)
  // (a talent's answer to a felling names the blow of a cast that felled, when one did: its show waits for it)
  const after = kind === 'proc' && felling ? { after: felling } : undefined
  const r: CastFx = { t: 'cast', seq, skill, kind, look: colours, who: a.id, map: where.map, x: where.x, y: where.y, dir: a.facing ?? 'down', ...after, ...more }
  eng.world.fx.push(r)
  return r
}
/** A part of a cast with a record of its own (a talent's burst off a felling, a rain's volley): what it does, shown as its own. */
function part<T>(eng: Engine, a: Entity, skill: string, kind: string, colours: string, where: { map: string; x: number; y: number }, more: Partial<CastFx>, run: (r: CastFx) => T): T {
  const [was, wasCut] = [rec, cut]
  rec = begin(eng, a, skill, kind, colours, where, more)
  cut = undefined
  try {
    return run(rec)
  } finally {
    ;[rec, cut] = [was, wasCut]
  }
}
/** What a cast says of its own numbers (those its show reads). */
const numbers = (a: ActiveDef): Partial<CastFx> => ({
  ...(a.range !== undefined && { range: a.range }),
  ...(a.radius !== undefined && { radius: a.radius }),
  ...(a.count !== undefined && { count: a.count }),
  ...(a.ticks !== undefined && { ticks: a.ticks }),
  ...(a.element && { element: a.element }),
  ...(a.missile && { missile: a.missile }),
  ...(a.pattern && { pattern: a.pattern }),
  ...(a.afflict && { afflict: a.afflict }),
  ...(a.status && { status: a.status }),
})
const xy = (c: { x: number; y: number }) => ({ x: c.x, y: c.y })

const ELEMENT_LOOK: Record<string, string> = { fire: 'fire', ice: 'frost', lightning: 'storm' }
/** What an element is seen as where it lands (a fire's burst, ice's frost, lightning's sparks). */
const ELEMENT_FX: Record<string, string> = { fire: 'explosion', ice: 'frost', lightning: 'sparks' }
/** The three elements, in the turn a Convergence or a Trinity Cut takes them, and what each of a Trinity Cut's leaves. */
const TRINITY = ['fire', 'ice', 'lightning']
const TRINITY_AFFLICT: Record<string, Pick<ActiveDef, 'afflict' | 'ticks'>> = { fire: { afflict: 'burning', ticks: 30 }, ice: { afflict: 'frozen', ticks: 10 }, lightning: { afflict: 'electrified', ticks: 5 } }
const PROFESSION_LOOK: Record<string, string> = { assassin: 'shadow', ranger: 'wind', mage: 'arcane', swordsman: 'blade', cleric: 'holy' }
/** The talents that make an element's skills rest less (a fifth): Ember Heart, a Storm Spirit. */
const QUICKER: Record<string, string> = { 'ember-heart': 'fire', 'storm-spirit': 'lightning' }
/** The thirds' hearts: an element's skills strike a fifth harder (Heart of Winter, of the Worldfire, Heaven's Might). */
const HEARTS: Record<string, string> = { 'heart-of-winter': 'ice', 'kalpa-heart': 'fire', 'heavens-might': 'lightning' }
/** A skill's look: its own, else its element's, its kind's (a mend's light, a gale's wind), its profession's. */
export function lookOf(def: SkillDef, a: ActiveDef = def.active!): string {
  return a.look ?? (a.element && ELEMENT_LOOK[a.element]) ?? (a.kind === 'mend' ? 'holy' : a.kind === 'haste' ? 'wind' : undefined) ?? PROFESSION_LOOK[def.profession ?? ''] ?? 'steel'
}

/** Cast a skill: what it does, then it rests. False when it cannot be cast, or finds nothing to act on (no cooldown then). */
export function castSkill(eng: Engine, e: Entity, id: string, aim?: Cell): boolean {
  const def = eng.skills.get(id)
  if (cannotCast(eng, e, def)) return false
  const a = effectiveActive(eng, e, def!)
  landed = false
  casting = id
  look = lookOf(def!, a)
  const from = at(e)
  // a price in health (a Sacrificer's cuts): not paid by one who has not got it to spare
  const price = a.cost ? Math.ceil(eng.world.num(e, 'maxHp', 1) * a.cost) : 0
  if (price && eng.world.num(e, 'hp') <= price) return false
  // the cast as it will be shown: begun here, filled as it resolves; one that came to nothing is not shown
  const shown = (rec = begin(eng, e, id, a.kind, look, from!, numbers(a)))
  cut = undefined
  // Only aimed projectiles follow the pointer. Movement, ground patterns and
  // unaimed keyboard casts keep their original four-way controls.
  const directed = (def!.profession === 'ranger' || def!.profession === 'mage')
    && ['multishot', 'leap-shot', 'pierce', 'rain', 'fireball', 'chain', 'shot'].includes(a.kind) && a.pattern !== 'around'
  const pointer = directed && from && shotVector(from, aim) ? aim : undefined
  if (pointer) shown.dir = shotFacing(shotVector(from!, pointer)!)
  const done = CAST[a.kind](eng, e, a, pointer)
  if (done) riders(eng, e, a, shown)
  rec = undefined
  if (!done) {
    if (!shown.hits?.length) eng.world.fx.splice(eng.world.fx.indexOf(shown), 1)
    return false
  }
  if (pointer) e.facing = shown.dir
  if (price) eng.script([{ op: 'emit', impulse: 'notify', to: 'target', params: { what: 'price', amount: price } }], { target: { e: e.id } }, 'skill')
  const state = (e.combat ??= {})
  state.casts = (state.casts ?? 0) + 1
  if (def!.profession === 'mage' && a.element && a.element !== 'all' && has(e, 'elemental-attunement') && ownWeapon(eng.world, e, weaponOf(eng.world, e))) {
    state.attunedElement = a.element
  }
  // Elemental Master: every third cast does not rest
  if (!(has(e, 'elemental-master') && state.casts % 3 === 0)) eng.setCooldown(castKey(id, e.id), a.cooldown)
  // Blade and Spell: the blow after a cast strikes harder, carrying its element (Ringing Blade: two blows, a while longer)
  if (has(e, 'blade-and-spell')) {
    const two = has(e, 'ringing-blade')
    state.bladeUntil = eng.world.state.tick + (two ? 50 : 30)
    state.bladeHits = two ? 2 : 1
    if (a.element && a.element !== 'all') state.bladeElement = a.element
    else delete state.bladeElement
  }
  // Marksman: a cast that hit brings the others half a second nearer; Storm Unending: a lightning cast, a second
  if (landed && has(e, 'marksman')) hasten(eng, e, 5, id)
  if (a.element === 'lightning' && has(e, 'storm-unending')) hasten(eng, e, 10, id)
  return true
}

/**
 * What a blow of one's weapon brings once it lands (combat.ts strikes it): the element it was lent, seen on the struck;
 * a Channeling Blade brings every skill nearer, a Seamless charged blow a second more.
 */
export function afterBlow(eng: Engine, a: Entity, v: Entity | undefined, strike: Strike, before: number): void {
  const w = eng.world
  if (!v || !w.isAgent(v) || before <= 0 || w.num(v, 'hp') >= before) return
  const q = at(v) ?? strike.at
  if (strike.element && q) fx(eng, ELEMENT_FX[strike.element] ?? 'hit', q.map, q.x, q.y)
  if (has(a, 'blade-channel') && ownWeapon(w, a, weaponOf(w, a))) hasten(eng, a, 3)
  if (strike.spellblade && has(a, 'seamless')) hasten(eng, a, 10)
  // Still Time: a freeze shattered brings every skill a second nearer
  if (strike.ends === 'frozen' && has(a, 'still-time')) hasten(eng, a, 10)
  // Ride the Wind: once per landed basic attack, irrespective of the muzzle count.
  if (has(a, 'ride-the-wind') && ownWeapon(w, a, weaponOf(w, a)) && w.num(weaponOf(w, a)!, 'range', 1) > 1) hasten(eng, a, 3)
  // Atonement (the Sentence of Suffering's): the lance laid, the fifth Suffering, mends a tenth and brings every skill two
  // seconds nearer; a rosary's litany mends 2 one blow of the cross in four
  if (strike.suffering === 5 && has(a, 'atonement')) (mendOf(eng, a, Math.ceil(w.num(a, 'maxHp', 1) * 0.1)), hasten(eng, a, 20))
  if (offhandsOf(w, a).has('litany') && ownWeapon(w, a, weaponOf(w, a)) && w.rand() < 0.25) mendOf(eng, a, 2)
}

/** Tell one to mend by so much (its own outcome: a person's body/stage, a called creature's adv/summon-mends), if hurt. */
function mendOf(eng: Engine, e: Entity, amount: number, hit?: number): void {
  const w = eng.world
  if (!(amount > 0 && w.get(e.id) && w.num(e, 'hp') > 0 && w.num(e, 'hp') < w.num(e, 'maxHp'))) return
  const mark = w.fx.length
  eng.script([{ op: 'emit', impulse: 'notify', to: 'target', params: { what: 'mend', amount } }], { target: { e: e.id } }, 'skill')
  // (a mending within a cast is that cast's — and that blow's, when a blow brought it: its show draws it)
  if (rec) for (let i = mark; i < w.fx.length; i++) {
    const f = w.fx[i]
    if (f.t === 'vfx' && f.fx === 'heal' && f.cast === undefined) (f.cast = rec.seq), hit !== undefined && (f.hit = hit)
  }
}
/**
 * What any kind may bring as it is cast (ActiveDef `veil`, `mends`, `leaves`): its caster unseen a while, the caster and
 * those who follow mended, the ground it struck left changed.
 */
function riders(eng: Engine, e: Entity, a: ActiveDef, shown: CastFx): void {
  const w = eng.world
  if (a.veil) {
    const state = (e.combat ??= {})
    state.veilUntil = Math.max(state.veilUntil ?? 0, w.state.tick + a.veil)
  }
  if (a.mends) {
    const more = 1 + Math.max(0, paid(w, e, 'mend'))
    for (const one of [e, ...companionsOf(eng, e, 6)]) {
      if (w.num(one, 'hp') >= w.num(one, 'maxHp')) continue
      mendOf(eng, one, Math.ceil(w.num(one, 'maxHp') * a.mends * more))
      const q = at(one)
      if (q) (shown.on ??= []).push({ id: one.id, x: q.x, y: q.y })
    }
  }
  if (a.leaves && a.kind !== 'field' && shown.cells?.length) lay(eng, e, a.leaves, shown.cells)
}
/** Those who follow one (their `companion` names one) within so many cells, standing. */
function companionsOf(eng: Engine, e: Entity, range: number): Entity[] {
  const w = eng.world
  const p = at(e)
  if (!p) return []
  return w.entitiesOnMap(p.map).filter((c) => { const q = at(c); return c.id !== e.id && c.props?.companion === e.id && !!q && dist(p, q) <= range && w.num(c, 'hp') > 0 && !w.hasStatus({ e: c.id }, 'down') })
}

/** Bring every other active skill one has nearer by so many ticks. */
export function hasten(eng: Engine, e: Entity, ticks: number, except?: string): void {
  for (const k of knownActives(eng, e)) {
    if (k.id === except) continue
    const key = castKey(k.id, e.id)
    const left = eng.cooldown(key) - eng.world.state.tick
    if (left > 0) eng.setCooldown(key, Math.max(0, left - ticks))
  }
}

/**
 * What a defeat brings the one who dealt it (its talents): Master Assassin readies Shadow Strike again; the
 * advancements' below.
 */
export function onDefeat(eng: Engine, a: Entity): void {
  const w = eng.world
  if (has(a, 'master-assassin')) eng.setCooldown(castKey('shadow-strike', a.id), 0)
  // the advancements (docs/advancement.md): a poisoned foe felled bursts (a Corpse Burst: felled by the Necromancer or
  // the dead it raised, the burst its), a Death Mark's foe readies every skill, a burning one spreads its fire (Wildfire)
  // and brings every skill nearer (All Is Kindling)
  const felled = a.combat?.felled
  if (felled && felled.tick === w.state.tick && felled.burning) {
    if (has(a, 'wildfire'))
      part(eng, a, 'wildfire', 'proc', 'fire', felled, { beat: 'spread', radius: 2, element: 'fire' }, () => {
        for (const v of w.entitiesOnMap(felled.map).filter((v) => v.id !== felled.id && foe(eng, a, v) && dist(felled, at(v) ?? felled) <= 2)) blow(eng, a, v, { kind: 'nova', cooldown: 0, element: 'fire', afflict: 'burning', ticks: 30, look: 'fire' }, 0.3)
      })
    if (has(a, 'all-is-kindling')) hasten(eng, a, 20)
  }
  // (Soul Harvest: a felling by the dead mends their raiser and brings its skills a second nearer)
  const raiser = summonerOf(w, a)
  if (raiser && has(raiser, 'soul-harvest')) {
    if (w.num(raiser, 'hp') < w.num(raiser, 'maxHp')) eng.script([{ op: 'emit', impulse: 'notify', to: 'target', params: { what: 'mend', amount: 3 } }], { target: { e: raiser.id } }, 'skill')
    hasten(eng, raiser, 10)
    // (the soul flown home to its raiser)
    const home = at(raiser)
    if (felled && felled.tick === w.state.tick && home && home.map === felled.map) begin(eng, raiser, 'soul-harvest', 'proc', 'hell', felled, { beat: 'soul', at: { x: home.x, y: home.y, id: raiser.id } })
  }
  const burster = has(a, 'corpse-burst') ? a : raiser
  if (felled && felled.tick === w.state.tick && felled.poisoned && burster && has(burster, 'corpse-burst'))
    part(eng, burster, 'corpse-burst', 'proc', 'poison', felled, { beat: 'burst', radius: 2 }, () => {
      for (const v of w.entitiesOnMap(felled.map).filter((v) => v.id !== felled.id && foe(eng, burster, v) && dist(felled, at(v) ?? felled) <= 2)) blow(eng, burster, v, { kind: 'detonate', cooldown: 0, afflict: 'poisoned', ticks: 30, look: 'poison' }, 0.6)
    })
  if (felled && felled.tick === w.state.tick && felled.marked && has(a, 'death-mark')) for (const k of knownActives(eng, a)) eng.setCooldown(castKey(k.id, a.id), 0)
  // Hex Plague (Ghostwail's): a hexed foe felled by the Demon Hunter or one who follows it passes the hex to every foe
  // within 3 (a light blow of the hunter's that hexes: each takes it as its own), and the hunter's skills come two
  // seconds nearer
  const lead = typeof a.props?.companion === 'string' ? w.get(a.props.companion) : undefined
  const hunter = has(a, 'hex-plague') ? a : lead && has(lead, 'hex-plague') ? lead : undefined
  if (felled && felled.tick === w.state.tick && felled.hexed && hunter) {
    part(eng, hunter, 'hex-plague', 'proc', 'hex', felled, { beat: 'pass', radius: 3 }, () => {
      for (const v of w.entitiesOnMap(felled.map).filter((v) => v.id !== felled.id && foe(eng, hunter, v) && dist(felled, at(v) ?? felled) <= 3)) blow(eng, hunter, v, { kind: 'nova', cooldown: 0, afflict: 'hexed', ticks: 40, look: 'hex' }, 0.2)
    })
    hasten(eng, hunter, 20)
  }
  // Lord of the Hunt (Greenwood Dawn's): a Hunter's prey felled by the Hunter or one who follows them passes the mark to
  // the nearest foe within 4 (a light blow of the Hunter's that marks it), and the Hunter's skills come two seconds nearer
  const master = has(a, 'lord-of-the-hunt') ? a : lead && has(lead, 'lord-of-the-hunt') ? lead : raiser && has(raiser, 'lord-of-the-hunt') ? raiser : undefined
  if (felled && felled.tick === w.state.tick && felled.hunted && master) {
    const next = w.entitiesOnMap(felled.map).filter((v) => v.id !== felled.id && foe(eng, master, v) && dist(felled, at(v) ?? felled) <= 4).sort((u, v) => dist(felled, at(u)!) - dist(felled, at(v)!))[0]
    if (next) {
      const q = at(next)!
      part(eng, master, 'lord-of-the-hunt', 'proc', 'thorn', felled, { beat: 'pass', at: { x: q.x, y: q.y, id: next.id } }, () => blow(eng, master, next, { kind: 'mark', cooldown: 0, afflict: 'hunted', ticks: 100, look: 'thorn' }, 0.1))
    }
    hasten(eng, master, 20)
  }
  // Crown of Glory (the Evangelist's): a foe felled by the cleric or one who follows them mends the cleric and those within 6
  // three, and brings the cleric's skills a second nearer
  const glory = has(a, 'crown-of-glory') ? a : lead && has(lead, 'crown-of-glory') ? lead : raiser && has(raiser, 'crown-of-glory') ? raiser : undefined
  if (felled && felled.tick === w.state.tick && glory) {
    const blessed = [glory, ...companionsOf(eng, glory, 6)]
    for (const e of blessed) mendOf(eng, e, 3)
    begin(eng, glory, 'crown-of-glory', 'proc', 'holy', felled, { beat: 'glory', on: blessed.flatMap((e) => { const q = at(e); return q ? [{ id: e.id, x: q.x, y: q.y }] : [] }) })
    hasten(eng, glory, 10)
  }
}

/**
 * An ordinary blow of one with a profession, or of a creature one called, told as a cast of its own (kind `attack`,
 * its skill `attack:<profession>` or `attack:<the creature's kind>`): the swing or the bolt the engine drew for it is
 * marked as this cast's, and so is the harm it did — so a game may stage every profession's plain blow in its own hand
 * (docs/skill-shows.md §7), the number and the flinch waiting for the blow as they do for a skill's. A game with no
 * show for it sees the plain marks as before. The blow's place in the record, for what follows a felling.
 */
export function attackShown(eng: Engine, a: Entity, victim: Entity | undefined, element?: string): { cast: number; hit: number } | undefined {
  const w = eng.world
  const prof = professionOf(w, a)
  if (!prof && typeof a.props?.summoner !== 'string') return undefined
  const p = at(a)
  if (!p) return undefined
  // the swing or the bolt drawn for this blow: this actor's last among the frame's events
  let i = w.fx.length - 1
  for (; i >= 0; i--) {
    const f = w.fx[i]
    if (f.t === 'vfx' && f.who === a.id && (f.fx.startsWith('swing:') || f.fx.startsWith('bolt:'))) break
  }
  if (i < 0) return undefined
  const drawn = w.fx[i] as Extract<FxEvent, { t: 'vfx' }>
  let r: CastFx | undefined
  if (drawn.cast !== undefined) r = w.fx.find((f): f is CastFx => f.t === 'cast' && f.seq === drawn.cast)
  else {
    const seq = (SEQ.get(eng) ?? 0) + 1
    SEQ.set(eng, seq)
    const dir = a.facing ?? 'down'
    // (a bolt: `bolt:<element>:<dir>:<cells>[:<missile>]`)
    const [kind, el, , len, missile] = drawn.fx.split(':')
    const carried = element ?? (kind === 'bolt' && el !== 'none' ? el : undefined)
    // its colours: the element it carries, else its path's (its third's, once advanced so far), else its profession's
    const looks = prof ? w.onto.data.professions?.[prof]?.looks : undefined
    const path = pathOf(w, a)
    const colours = (carried && ELEMENT_LOOK[carried]) ?? (path && advancementOf(w, a) >= 3 ? looks?.[`${path}:3`] : undefined) ?? (path ? looks?.[path] : undefined) ?? looks?.[''] ?? PROFESSION_LOOK[prof ?? ''] ?? 'steel'
    const [dx, dy] = DIRS[dir]
    r = {
      t: 'cast', seq, skill: `attack:${prof ?? a.type.split('/').pop()}`, kind: 'attack', look: colours, who: a.id, map: p.map, x: p.x, y: p.y, dir,
      ...(carried && { element: carried }),
      ...(kind === 'bolt' ? { lines: [{ x: p.x, y: p.y, dir, len: Math.max(1, Number(len) || 1), ...(drawn.offset && { offset: drawn.offset }) }], range: Math.max(1, Number(len) || 1), ...(missile && { missile }) } : { cells: [{ x: p.x + dx, y: p.y + dy }] }),
    }
    w.fx.splice(i, 0, r)
    drawn.cast = seq
  }
  if (!r || !victim) return undefined
  // where the struck stood (felled, it is gone: what its striker remembers of the felling)
  const felled = a.combat?.felled
  const q = at(victim) ?? (felled && felled.id === victim.id ? felled : undefined)
  if (!q) return undefined
  const k = (r.hits ??= []).length
  r.hits.push({ id: victim.id, x: q.x, y: q.y })
  for (let j = w.fx.indexOf(r) + 1; j < w.fx.length; j++) {
    const f = w.fx[j]
    if (f.t === 'damage' && f.who === victim.id && f.cast === undefined) (f.cast = r.seq), (f.hit = k)
    else if (f.t === 'vfx' && f.cast === undefined && f.who === undefined && f.map === q.map && f.x === q.x && f.y === q.y) (f.cast = r.seq), (f.hit = k)
  }
  return { cast: r.seq, hit: k }
}
/**
 * What lies on each of these for now that is no status, as the page draws it while it stays (EntitySnap.auras): a ward
 * and the buffs up in their skills' colours, a veil, the plain skills' quickness, rally, guard and aim, a blade
 * envenomed — and on one marked, the mark (its marker's).
 */
export function aurasOf(eng: Engine, ids: Iterable<string>): Map<string, string[]> {
  const w = eng.world
  const now = w.state.tick
  const out = new Map<string, string[]>()
  const add = (id: string, key: string) => void (out.get(id) ?? out.set(id, []).get(id)!).push(key)
  for (const id of ids) {
    const e = w.get(id)
    const c = e?.combat
    if (!e || !c) continue
    if ((c.ward ?? 0) > 0 && (c.wardUntil ?? 0) > now) add(id, `ward:${c.wardOf?.look ?? 'arcane'}:${c.wardOf?.skill ?? ''}`)
    for (const [skill, until] of Object.entries(c.buffs ?? {})) {
      const def = eng.skills.get(skill)
      if (until <= now || !def?.active) continue
      add(id, `buff:${lookOf(def)}:${skill}`)
      // (a buff shared with one's company lies on each of them near enough to have it)
      if (def.active.buff?.party) for (const one of companionsOf(eng, e, 6)) add(one.id, `buff:${lookOf(def)}:${skill}`)
    }
    if ((c.veilUntil ?? 0) > now) add(id, 'veil')
    if ((c.hasteUntil ?? 0) > now) add(id, 'haste')
    if ((c.rallyUntil ?? 0) > now) add(id, 'rally')
    if ((c.ironUntil ?? 0) > now) add(id, 'guard')
    if ((c.aimUntil ?? 0) > now) add(id, 'aim')
    if ((c.envenomHits ?? 0) > 0) add(id, 'envenom')
    const def = c.mark && c.mark.until > now ? eng.skills.get(c.mark.skill) : undefined
    if (c.mark && def?.active) add(c.mark.target, `mark:${lookOf(def)}:${c.mark.skill}`)
  }
  // (in one order whatever order they were found in: a frame tells a thing again only when it changed)
  for (const keys of out.values()) keys.sort()
  return out
}

/** What a felling brings its striker (onDefeat), as the answer to this blow of a cast: its shows wait for the blow. */
export function onDefeatBy(eng: Engine, a: Entity, by: { cast: number; hit: number } | undefined): void {
  const was = felling
  felling = by
  try {
    onDefeat(eng, a)
  } finally {
    felling = was
  }
}

/** Ticks a skill rests after a cast, as this caster casts it. */
export function castCooldown(eng: Engine, e: Entity, id: string): number {
  const def = eng.skills.get(id)
  return def?.active ? effectiveActive(eng, e, def).cooldown : 0
}

/** Ticks left before an actor may cast a skill again. */
export function castLeft(eng: Engine, e: Entity, id: string): number {
  return Math.max(0, eng.cooldown(castKey(id, e.id)) - eng.world.state.tick)
}

// ---------------------------------------------------------------- what the kinds share

const at = (e: Entity): Pos | undefined => (e.place.on === 'tile' ? { map: e.place.map, x: e.place.x, y: e.place.y, z: e.place.z } : undefined)
const dist = (a: Pos, b: Pos) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y))

/** What a cast strikes: a living thing that stands, not oneself, nor one's own companion — what one would fight. */
function foe(eng: Engine, a: Entity, v: Entity | undefined): v is Entity {
  const w = eng.world
  if (!v || v.id === a.id || !w.isAgent(v) || w.hasStatus({ e: v.id }, 'down') || w.num(v, 'hp') <= 0) return false
  if (v.props?.companion === a.id || v.props?.summoner === a.id || v.npc) return false
  return w.hasTag(v, 'creature') || eng.hostileTo(v, a)
}

/** The foes standing on these cells. */
function foesOn(eng: Engine, a: Entity, cells: { x: number; y: number }[]): Entity[] {
  const p = at(a)!
  const out: Entity[] = []
  for (const c of cells) {
    if (!eng.world.inBounds(p.map, c.x, c.y)) continue
    const v = eng.world.actorAt(p.map, c.x, c.y, a.id, p.z ?? 0)
    if (foe(eng, a, v) && !out.includes(v)) out.push(v)
  }
  return out
}

type Cell = { x: number; y: number }

/** Shared wall and corner checks for a simple ray and a piercing line. */
function trace(eng: Engine, a: Entity, from: Cell, dir: Dir, range: number, vector?: ShotVector, through = false) {
  const w = eng.world, p = at(a)!
  const solid = (x: number, y: number) => w.blocked(p.map, x, y, undefined, p.z ?? 0)
  const cells: Cell[] = [], foes: Entity[] = []
  for (const { x, y } of shotPath(from, vector ?? DIRS[dir], range, solid)) {
    if (!w.inBounds(p.map, x, y)) break
    cells.push({ x, y })
    const v = w.actorAt(p.map, x, y, a.id, p.z ?? 0)
    if (foe(eng, a, v)) {
      foes.push(v)
      if (!through) break
    }
    if (solid(x, y)) break
  }
  return { cells, foes, first: foes[0], end: cells.at(-1) }
}

const ray = (eng: Engine, a: Entity, from: Cell, dir: Dir, range: number, vector?: ShotVector) => trace(eng, a, from, dir, range, vector)
const line = (eng: Engine, a: Entity, from: Cell, dir: Dir, range: number, vector?: ShotVector) => trace(eng, a, from, dir, range, vector, true)

/** Pass the actual end cell to the show. Cardinal events retain their original shape. */
function lane(from: Cell, dir: Dir, end?: Cell) {
  const offset = shotVector(from, end)
  const len = offset ? Math.max(Math.abs(offset[0]), Math.abs(offset[1])) : 0
  return { x: from.x, y: from.y, dir, len, ...(offset && offset[0] && offset[1] && { offset }) }
}

/** How far a shot or a bolt of the skill flies: its own range, or the caster's weapon's (a bow's) when that is farther. */
function reach(eng: Engine, a: Entity, def: ActiveDef): number {
  return Math.max(eng.reachOf('use', a, undefined, weaponOf(eng.world, a)) ?? 1, def.range ?? 1)
}

/**
 * A blow of the cast on one foe: the caster's own (its atk and weapon, its talents: a critical, a combo — as a side
 * blow, never the primary's), times the skill's power, carrying what the skill leaves (a status, an element).
 */
function blow(eng: Engine, a: Entity, v: Entity, def: ActiveDef, mult = def.power ?? 1): void {
  const w = eng.world
  // the weapon one fights with — never some other thing the hand happens to hold (a helmet is not swung by a skill)
  const arm = weaponOf(w, a)
  const weapon = arm && w.hasTag(arm, 'weapon') ? arm : undefined
  const base = w.stat(a, 'atk', 1) + (weapon ? w.num(weapon, 'power', 0) : 0)
  const p = at(a)!
  const q = at(v)
  const far = q ? dist(p, q) : 1
  const before = w.num(v, 'hp')
  // Elementalist: what carries an element strikes harder
  if (def.element && has(a, 'elementalist')) mult *= 1.15
  // Doctrine (a set's power): a skill's blows strike a quarter harder; the advancements' skill damage; a third's heart its element's
  if (setPowersOf(w, a).has('curia')) mult *= 1.25
  mult *= 1 + paid(w, a, 'skillDamage', v)
  if (def.element && Object.entries(HEARTS).some(([id, element]) => def.element === element && has(a, id))) mult *= 1.2
  // a tome in the off hand: every skill a tenth harder, its element's half as much again
  const tome = offhandOf(w, a)
  if (tome && w.prop(tome, 'offhand') === 'codex') mult *= 1.1 * (def.element && w.prop(tome, 'element') === def.element ? 1.15 : 1)
  // a sure critical (a Heartseeker, an Assassinate)
  if (def.sure) (a.combat ??= {}).sureNext = true
  const strike = combatStrike(w, a, v, Math.max(1, Math.round(base * mult)), far, weapon, false, def.element)
  // (a freeze it shatters: Still Time brings every skill nearer)
  const shattered = strike.ends === 'frozen'
  if (def.afflict && def.ticks) strike.afflict = { status: def.afflict, ticks: def.ticks }
  // Kindling: fire sets the struck burning one time in three; Static: lightning electrifies it one time in four
  else if (def.element === 'fire' && has(a, 'kindling') && w.rand() < 0.33) strike.afflict = { status: 'burning', ticks: 30 }
  else if (def.element === 'lightning' && has(a, 'static') && w.rand() < 0.25) strike.afflict = { status: 'electrified', ticks: 5 }
  // Permafrost: what one freezes stays frozen half again as long
  if (strike.afflict?.status === 'frozen' && has(a, 'permafrost')) strike.afflict = { status: 'frozen', ticks: Math.ceil(strike.afflict.ticks * 1.5) }
  if (def.bleed) strike.bleed = Math.max(strike.bleed, def.bleed)
  // (a detonation ends what it burst — Burnout's fire goes on burning)
  if (def.kind === 'detonate' && def.status && !(def.status === 'burning' && has(a, 'burnout'))) strike.ends = def.status
  const defeats = a.combat?.defeats ?? 0
  const mark = w.fx.length
  eng.act('use', a.id, { e: v.id }, {
    instrument: weapon ? { e: weapon.id } : null,
    // a cast reaches as far as it says (a whirlwind round one, a fireball's blast), not only the weapon's reach
    reach: far + 1,
    params: {
      attack: true,
      power: strike.power,
      ...((def.element ?? strike.element) && { element: def.element ?? strike.element }),
      ...(strike.critical && { critical: true }),
      ...(strike.bleed && { bleed: strike.bleed }),
      ...(strike.drain && { drain: strike.drain }),
      ...(strike.afflict && { afflict: strike.afflict.status, afflictFor: strike.afflict.ticks }),
      ...(strike.ends && { ends: strike.ends }),
    },
  })
  finishCombatStrike(w, a, v, strike, before, far, false)
  // the blow in the cast's record, and the harm it did marked as that blow's: its show lands them together
  let mine: typeof felling
  if (rec && q) {
    const k = (rec.hits ??= []).length
    mine = { cast: rec.seq, hit: k }
    rec.hits.push({ id: v.id, x: q.x, y: q.y, ...(cut !== undefined && { n: cut }), ...(a.id !== rec.who && { by: a.id }) })
    for (let i = mark; i < w.fx.length; i++) {
      const f = w.fx[i]
      if (f.t === 'damage' && f.who === v.id && f.cast === undefined) (f.cast = rec.seq), (f.hit = k)
      // (and what else the blow brought where it struck — the body's own answer, its element's)
      else if (f.t === 'vfx' && f.cast === undefined && f.map === q.map && f.x === q.x && f.y === q.y) (f.cast = rec.seq), (f.hit = k)
    }
  }
  if (def.sure && a.combat) delete a.combat.sureNext
  // what else the blow brings: a share of its harm mended to the one who dealt it (a leech), the struck driven back from
  // the caster or drawn in to it
  const harm = before - (w.get(v.id) ? Math.max(0, w.num(v, 'hp')) : 0)
  if (def.leech && harm > 0) mendOf(eng, a, Math.max(1, Math.round(harm * def.leech)), mine?.hit)
  if (def.push && w.get(v.id) && w.num(v, 'hp') > 0) shove(eng, at(a) ?? p, v, def.push, a.facing ?? 'down')
  if (w.num(v, 'hp') < before || !w.get(v.id)) landed = true
  if (shattered && landed && has(a, 'still-time')) hasten(eng, a, 10)
  if ((a.combat?.defeats ?? 0) > defeats) {
    const was = felling
    felling = mine
    try {
      onDefeat(eng, a)
    } finally {
      felling = was
    }
  }
}

const fx = (eng: Engine, name: string, map: string, x: number, y: number, who?: string) => eng.world.fx.push({ t: 'vfx', fx: name, map, x, y, ...(who && { who }) })

/**
 * Drive one struck back from a cell, so many cells — or, below zero, draw it toward that cell, never onto it. Each cell is
 * a push told to the struck, which steps as it can (content core/push): a wall, a body or the map's edge stops it.
 */
function shove(eng: Engine, from: { x: number; y: number }, v: Entity, cells: number, facing: Dir): void {
  const start = at(v)
  // (a boss stands where it stands: its fight is laid out round it)
  if (!start || eng.world.hasTag(v, 'boss')) return
  for (let i = 0; i < Math.abs(cells); i++) {
    const q = at(v)
    if (!q) break
    const [dx, dy] = [q.x - from.x, q.y - from.y]
    // (drawn to one's side, not onto one)
    if (cells < 0 && Math.abs(dx) + Math.abs(dy) <= 1) break
    // along the greater of the two ways between them (the caster's facing when they share a cell)
    const away: Dir = !dx && !dy ? facing : Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up'
    eng.script([{ op: 'emit', impulse: 'push', to: 'target', params: { dir: cells < 0 ? OPPOSITE[away] : away } }], { target: { e: v.id } }, 'skill')
    const now = at(v)
    if (!now || (now.x === q.x && now.y === q.y)) break
  }
  const end = at(v)
  if (rec && end && (end.x !== start.x || end.y !== start.y)) (rec.moves ??= []).push({ id: v.id, x: start.x, y: start.y, tx: end.x, ty: end.y })
}

/** Lay a hazard of the game's on cells (the open ones), the caster its owner; each told with the thing itself. How many were laid. */
function lay(eng: Engine, a: Entity, type: string, cells: { x: number; y: number }[]): number {
  const w = eng.world
  const p = at(a)!
  let laid = 0
  for (const c of cells) {
    if (!w.inBounds(p.map, c.x, c.y) || w.blocked(p.map, c.x, c.y, undefined, p.z ?? 0)) continue
    const was = new Set(w.entitiesAt(p.map, c.x, c.y, p.z ?? 0).map((e) => e.id))
    eng.script([{ op: 'spawn', type, at: 'target', owner: 'actor' }], { target: w.cellRef(p.map, c.x, c.y), actor: { e: a.id } }, 'skill')
    // (told with the thing itself, so its show may keep it out of sight until what was thrown has landed)
    const made = w.entitiesAt(p.map, c.x, c.y, p.z ?? 0).find((e) => e.type === type && !was.has(e.id))
    if (rec) (rec.made ??= []).push({ ...(made && { id: made.id }), ...xy(c) })
    laid++
  }
  return laid
}

/** Step the caster to a cell as a move (a dash's way): it lands there, or nowhere. */
function leap(eng: Engine, a: Entity, to: { x: number; y: number }): boolean {
  const p = at(a)!
  eng.act('move', a.id, { e: a.id }, { instrument: null, params: { map: p.map, x: to.x, y: to.y, dash: true } })
  const now = at(a)
  const done = !!now && now.x === to.x && now.y === to.y
  // (the way gone, for the cast's show: the caster's own, or another's it sent)
  if (done && rec) {
    if (a.id === rec.who) (rec.path ??= [xy(p)]).push(xy(to))
    else (rec.moves ??= []).push({ id: a.id, x: p.x, y: p.y, tx: to.x, ty: to.y })
  }
  return done
}

/** The farthest cell along the facing (up to `range`) the caster may land on; through creatures when `through`. */
function landing(eng: Engine, a: Entity, dir: Dir, range: number, through: boolean): { x: number; y: number } | undefined {
  const w = eng.world
  const p = at(a)!
  const [dx, dy] = DIRS[dir]
  let land: { x: number; y: number } | undefined
  for (let i = 1; i <= range; i++) {
    const x = p.x + dx * i
    const y = p.y + dy * i
    if (!w.inBounds(p.map, x, y) || w.blocked(p.map, x, y)) break
    if (w.walkable(p.map, x, y, a.id)) land = { x, y }
    else if (!through) break
  }
  return land
}

const around = (p: { x: number; y: number }, r: number) => {
  const out: { x: number; y: number }[] = []
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (dx || dy) out.push({ x: p.x + dx, y: p.y + dy })
  return out
}
const square = (c: { x: number; y: number }, r = 1) => [c, ...around(c, r)]
/**
 * Where a great body may be called to stand, `d` cells off the caster: to either side of the facing first, then the
 * corners ahead and behind, then ahead and behind — each as the cells from the caster out to it (all must be open).
 */
const flanks = (p: { x: number; y: number }, dir: Dir, d: number): { x: number; y: number }[][] => {
  const [fx, fy] = DIRS[dir]
  const [sx, sy] = [fy, -fx]
  return [[sx, sy], [-sx, -sy], [sx + fx, sy + fy], [-sx + fx, -sy + fy], [sx - fx, sy - fy], [-sx - fx, -sy - fy], [fx, fy], [-fx, -fy]].map(([x, y]) => Array.from({ length: d }, (_, i) => ({ x: p.x + x * (i + 1), y: p.y + y * (i + 1) })))
}

/** A blow round the caster as a summon or a field is cast, when it has a power (an Army of the Dead, a Demon Prison). */
function burst(eng: Engine, a: Entity, def: ActiveDef): void {
  if (!def.power || !def.radius) return
  const p = at(a)!
  for (const v of foesOn(eng, a, around(p, def.radius))) blow(eng, a, v, def)
}

/** One volley of an Arrow Rain on its 3×3 (the world's turn: engine.tick). */
export function rainTick(eng: Engine, active: string): void {
  const w = eng.world
  for (const e of w.entitiesOnMap(active)) {
    // a buff that mends (a Consecrate, a Renew): once a second, told to the one it mends — and to those who follow one, a
    // buff shared (`party`)
    const lead = typeof e.props?.companion === 'string' ? w.get(e.props.companion) : undefined
    if ((e.combat?.buffs || lead?.combat?.buffs) && w.state.tick - (e.combat?.regenTick ?? -Infinity) >= 10) {
      const mend = paid(w, e, 'regen')
      if (mend > 0 && w.num(e, 'hp') < w.num(e, 'maxHp')) {
        ;(e.combat ??= {}).regenTick = w.state.tick
        eng.script([{ op: 'emit', impulse: 'notify', to: 'target', params: { what: 'mend', amount: mend } }], { target: { e: e.id } }, 'skill')
      }
    }
    // a doom pronounced (an Inquisitor's) falls when its while is out: twice as hard on one still branded
    const doom = e.combat?.doom
    if (doom && w.state.tick >= doom.at) {
      delete e.combat!.doom
      const v = w.get(doom.target)
      const q = v && at(v)
      if (v && q && q.map === active && at(e)?.map === active && foe(eng, e, v)) {
        const fall: ActiveDef = { kind: 'doom', cooldown: 0, look: doom.look, ...(doom.element && { element: doom.element }), ...(doom.bleed && { bleed: doom.bleed }) }
        const twice = (u: Entity) => doom.power * (w.hasStatus({ e: u.id }, 'branded') ? 2 : 1)
        part(eng, e, doom.skill ?? 'doom', 'doom', doom.look, q, { beat: 'fall', at: { x: q.x, y: q.y, id: v.id }, ...(doom.radius && { radius: doom.radius, cells: square(q, doom.radius).map(xy) }), ...(doom.element && { element: doom.element }) }, () => {
          blow(eng, e, v, fall, twice(v))
          // (a Living Bomb's: the burst takes those round the doomed as well)
          if (doom.radius) for (const u of foesOn(eng, e, around(q, doom.radius))) blow(eng, e, u, fall, twice(u))
        })
      }
    }
    const r = e.combat?.rain
    if (!r || w.state.tick < r.next) continue
    if (r.map !== active || r.left <= 0) {
      delete e.combat!.rain
      continue
    }
    const here = at(e)!
    const drop: ActiveDef = { kind: 'rain', cooldown: 0, ...(r.element && { element: r.element }), ...(r.look && { look: r.look }), ...(r.afflict && { afflict: r.afflict, ticks: r.ticks }), ...(r.bleed && { bleed: r.bleed }), ...(r.push && { push: r.push }) }
    const told = { beat: 'volley', n: r.n ?? 0, count: r.left, ...(r.element && { element: r.element }), ...(r.missile && { missile: r.missile }) }
    if (r.beam) {
      // a beam: poured from its caster down the way it faces now, through every body to the first wall
      const dir = e.facing ?? 'down'
      const hit = line(eng, e, here, dir, r.beam)
      part(eng, e, r.skill ?? 'arrow-rain', 'rain', r.shown ?? r.look ?? 'steel', here, { ...told, pattern: 'beam', dir, lines: [lane(here, dir, hit.end)], cells: hit.cells }, () => {
        for (const v of hit.foes) blow(eng, e, v, drop, r.power)
      })
    } else {
      // one that follows keeps over its foe — over the nearest left within reach of where it was, once that one is gone
      if (r.follow) {
        let v = w.get(r.follow)
        if (!foe(eng, e, v) || at(v)?.map !== active) v = w.entitiesOnMap(active).filter((u) => foe(eng, e, u) && dist({ ...here, x: r.x, y: r.y }, at(u) ?? here) <= 4).sort((u, k) => dist({ ...here, x: r.x, y: r.y }, at(u)!) - dist({ ...here, x: r.x, y: r.y }, at(k)!))[0]
        const q = v && at(v)
        if (v && q) (r.follow = v.id), (r.x = q.x), (r.y = q.y)
      }
      const area = square(r, r.radius ?? 1)
      // (a volley, shown as its own: what falls is its element's, its missile's, its look's)
      part(eng, e, r.skill ?? 'arrow-rain', 'rain', r.shown ?? r.look ?? 'steel', r, { ...told, at: { ...xy(r), ...(r.follow && { id: r.follow }) }, cells: area.map(xy), radius: r.radius ?? 1, ...(r.roll && { pattern: 'roll', dir: r.roll }), ...(r.follow && { pattern: 'follow' }) }, () => {
        for (const v of foesOn(eng, e, area)) blow(eng, e, v, drop, r.power)
      })
      // one that rolls goes a cell on the way it was sent, until something solid stops it
      if (r.roll) {
        const [dx, dy] = DIRS[r.roll]
        if (w.inBounds(active, r.x + dx, r.y + dy) && !w.blocked(active, r.x + dx, r.y + dy, undefined, here.z ?? 0)) (r.x += dx), (r.y += dy)
        else r.left = 0
      }
    }
    r.n = (r.n ?? 0) + 1
    r.left -= 1
    r.next = w.state.tick + (r.every ?? 10)
    if (r.left <= 0) delete e.combat!.rain
  }
}

// ---------------------------------------------------------------- the kinds

const CAST: Record<ActiveDef['kind'], (eng: Engine, a: Entity, def: ActiveDef, aim?: Cell) => boolean> = {
  // general
  whirlwind: (eng, a, def) => {
    const p = at(a)!
    // (spun more than once: a Whirling Edge)
    rec!.cells = around(p, 1)
    for (let i = 0; i < (def.count ?? 1); i++) {
      cut = i
      for (const v of foesOn(eng, a, around(p, 1))) blow(eng, a, v, def)
    }
    return true
  },
  cleave: (eng, a, def) => {
    const p = at(a)!
    const [dx, dy] = DIRS[a.facing ?? 'down']
    rec!.cells = [{ x: p.x + dx, y: p.y + dy }]
    for (const v of foesOn(eng, a, rec!.cells)) blow(eng, a, v, def)
    return true
  },
  haste: (eng, a, def) => {
    ;(a.combat ??= {}).hasteUntil = eng.world.state.tick + (def.ticks ?? 50)
    return true
  },
  mend: (eng, a, def) => {
    const w = eng.world
    // the caster, and with a `range` those who follow it within it (a Prayer, a Healing Light, a Psalm); one's mending a
    // share more (a Paladin's oath, an Evangelist's gospel), a rosary's litany a fifth more with the cross
    const all = [a, ...(def.range ? companionsOf(eng, a, def.range) : [])]
    const hurt = all.filter((e) => w.num(e, 'hp') < w.num(e, 'maxHp'))
    // (a Purify: each is told to be clean of what ails it as well — its own answer —, hurt or not)
    if (def.cleanse) for (const e of all) {
      eng.script([{ op: 'emit', impulse: 'notify', to: 'target', params: { what: 'cleanse' } }], { target: { e: e.id } }, 'skill')
      const q = at(e)
      if (q && !hurt.includes(e)) (rec!.on ??= []).push({ id: e.id, x: q.x, y: q.y })
    }
    if (!hurt.length) return !!def.cleanse
    const more = (1 + Math.max(0, paid(w, a, 'mend'))) * (offhandsOf(w, a).has('litany') && ownWeapon(w, a, weaponOf(w, a)) ? 1.2 : 1)
    // told to mend, each mends itself (its own outcome: content body/stage, adv/summon-mends)
    for (const e of hurt) {
      mendOf(eng, e, Math.ceil(w.num(e, 'maxHp') * (def.power ?? 0.3) * more))
      const q = at(e)
      if (q) (rec!.on ??= []).push({ id: e.id, x: q.x, y: q.y })
    }
    return true
  },

  // the assassin
  'shadow-strike': (eng, a, def) => {
    const w = eng.world
    const p = at(a)!
    const near = w.entitiesOnMap(p.map).filter((v) => foe(eng, a, v) && dist(p, at(v) ?? p) <= (def.range ?? 4)).sort((u, v) => dist(p, at(u)!) - dist(p, at(v)!))
    let struck = 0
    for (const v of near) {
      if (struck >= (def.count ?? 1)) break
      const q = at(v)!
      // behind it (the way it does not face), else any side it leaves open
      const behind = DIRS[OPPOSITE[v.facing ?? 'down']]
      const sides = [behind, ...Object.values(DIRS).filter((d) => d !== behind)]
      const spot = sides.map(([dx, dy]) => ({ x: q.x + dx, y: q.y + dy })).find((c) => (c.x !== p.x || c.y !== p.y) && w.walkable(p.map, c.x, c.y, a.id))
      if (!spot) continue
      if (!leap(eng, a, spot)) continue
      cut = struck
      a.facing = spot.x < q.x ? 'right' : spot.x > q.x ? 'left' : spot.y < q.y ? 'down' : 'up'
      blow(eng, a, v, def)
      struck++
    }
    return struck > 0
  },
  envenom: (eng, a, def) => {
    ;(a.combat ??= {}).envenomHits = def.count ?? 5
    return true
  },
  veil: (eng, a, def) => {
    ;(a.combat ??= {}).veilUntil = eng.world.state.tick + (def.ticks ?? 30)
    // an Umbral Step: out of the veil the next blow is a sure critical
    if (def.sure) a.combat.sureNext = true
    rec!.cells = square(at(a)!)
    return true
  },
  flurry: (eng, a, def) => {
    const p = at(a)!
    const [dx, dy] = DIRS[a.facing ?? 'down']
    rec!.cells = [{ x: p.x + dx, y: p.y + dy }]
    rec!.count = def.count ?? 4
    for (let i = 0; i < (def.count ?? 4); i++) {
      cut = i
      for (const v of foesOn(eng, a, rec!.cells)) blow(eng, a, v, def)
    }
    return true
  },

  // the close blows
  bash: (eng, a, def) => {
    const p = at(a)!
    const [dx, dy] = DIRS[a.facing ?? 'down']
    rec!.cells = [{ x: p.x + dx, y: p.y + dy }]
    for (const v of foesOn(eng, a, rec!.cells)) blow(eng, a, v, def)
    return true
  },
  charge: (eng, a, def) => {
    const w = eng.world
    const p = at(a)!
    const dir = a.facing ?? 'down'
    const line = ray(eng, a, p, dir, def.range ?? 3)
    // up to the first foe (it is struck), else as far as the ground goes
    const [dx, dy] = DIRS[dir]
    let stop: { x: number; y: number } | undefined
    for (const c of line.cells) {
      if (line.first && c.x === at(line.first)!.x && c.y === at(line.first)!.y) break
      if (!w.walkable(p.map, c.x, c.y, a.id)) break
      stop = c
    }
    if (stop) leap(eng, a, stop)
    else if (!line.first || Math.abs(at(line.first)!.x - p.x) + Math.abs(at(line.first)!.y - p.y) !== 1) return false
    const now = at(a)!
    rec!.cells = [{ x: now.x + dx, y: now.y + dy }]
    const hit = foesOn(eng, a, rec!.cells)
    for (const v of hit) blow(eng, a, v, def)
    return true
  },
  rally: (eng, a, def) => {
    ;(a.combat ??= {}).rallyUntil = eng.world.state.tick + (def.ticks ?? 50)
    return true
  },
  /** A blow on the 3×3 two cells ahead, out of the ground (Ice Spikes: in its element's colours). */
  quake: (eng, a, def) => {
    const p = at(a)!
    const [dx, dy] = DIRS[a.facing ?? 'down']
    const centre = { x: p.x + dx * 2, y: p.y + dy * 2 }
    rec!.at = centre
    rec!.cells = square(centre)
    for (const v of foesOn(eng, a, square(centre))) blow(eng, a, v, def)
    return true
  },

  // the ranger
  multishot: (eng, a, def, aim) => {
    const p = at(a)!
    const dir = rec!.dir
    const [dx, dy] = DIRS[dir]
    const range = reach(eng, a, def)
    // Shift parallel lanes across the short axis. Every lane uses the same
    // vector, so the edges never converge onto the centre target.
    const vector = shotVector(p, aim)
    const n = def.count ?? 3
    // A neighbouring lane cannot originate inside a wall, or on the far
    // side of one when an upgrade adds a second lane on that side.
    const open = (offset: number) => {
      const w = eng.world
      for (let i = 1; i <= Math.abs(offset); i++) {
        const x = p.x + dy * i * Math.sign(offset), y = p.y + dx * i * Math.sign(offset)
        if (!w.inBounds(p.map, x, y) || w.blocked(p.map, x, y, undefined, p.z)) return false
      }
      return true
    }
    rec!.lines = []
    for (const [i, o] of [0, 1, -1, 2, -2, 3, -3].slice(0, n).entries()) {
      if (!open(o)) continue
      const from = { x: p.x + dy * o, y: p.y + dx * o }
      cut = i
      if (def.through) {
        const hit = line(eng, a, from, dir, range, vector)
        rec!.lines.push({ ...lane(from, dir, hit.end), n: i })
        for (const v of hit.foes) blow(eng, a, v, def)
        continue
      }
      const r = ray(eng, a, from, dir, range, vector)
      rec!.lines.push({ ...lane(from, dir, r.end), n: i })
      if (r.first) blow(eng, a, r.first, def)
    }
    return true
  },
  'leap-shot': (eng, a, def, aim) => {
    // Retreat along the original facing. Only the shot tracks the pointer,
    // from the actual landing cell (the path may have been cut short).
    const facing = a.facing ?? 'down'
    const back = landing(eng, a, OPPOSITE[facing], def.count ?? 2, false)
    if (back) leap(eng, a, back)
    const now = at(a)!
    const vector = shotVector(now, aim)
    const dir = rec!.dir = vector ? shotFacing(vector) : facing
    a.facing = dir
    const line = ray(eng, a, now, dir, reach(eng, a, def), vector)
    rec!.lines = [lane(now, dir, line.end)]
    if (line.first) blow(eng, a, line.first, def)
    return true
  },
  pierce: (eng, a, def, aim) => {
    const p = at(a)!
    const dir = rec!.dir
    // through every body in the row, to the first wall (a blade's thrust: no arrow flies, the cells it reaches flash; a cut
    // thrown off a blade, `wave`, flies as the wind)
    const hit = line(eng, a, p, dir, reach(eng, a, def), shotVector(p, aim))
    rec!.lines = [lane(p, dir, hit.end)]
    if (!def.count || def.count < 2) for (const v of hit.foes) blow(eng, a, v, def)
    // (thrown out and come back: a Returning Cross strikes each on its way there, and again, the far ones first, on its way home)
    else for (let i = 0; i < def.count; i++) {
      cut = i
      for (const v of i % 2 ? [...hit.foes].reverse() : hit.foes) if (foe(eng, a, v)) blow(eng, a, v, def)
    }
    return true
  },
  rain: (eng, a, def, aim) => {
    const p = at(a)!
    const dir = rec!.dir
    const w = eng.world
    const [dx, dy] = DIRS[dir]
    // (what falls: its element's, else arrows when it looses them, else its own look's — a Pestilence's poison —, else arrows)
    const falls = { map: p.map, next: w.state.tick, left: def.count ?? 3, power: def.power ?? 0.6, skill: casting, shown: look, ...(def.element && { element: def.element }), ...(def.look && def.missile !== 'arrow' && { look: def.look }), ...(def.missile && def.missile !== 'arrow' && { missile: def.missile }), ...(def.radius !== undefined && { radius: def.radius }), ...(def.afflict && { afflict: def.afflict, ticks: def.ticks }), ...(def.every && { every: def.every }), ...(def.bleed && { bleed: def.bleed }), ...(def.push && { push: def.push }) }
    rec!.count = def.count ?? 3
    if (def.pattern === 'beam') {
      // poured from the caster down the way it faces, volley after volley (rainTick), turning as its caster turns
      const far = reach(eng, a, def)
      ;(a.combat ??= {}).rain = { ...falls, x: p.x, y: p.y, beam: far }
      rec!.lines = [lane(p, dir, line(eng, a, p, dir, far).end)]
      return true
    }
    let c: { x: number; y: number } | undefined
    let follow: Entity | undefined
    if (def.pattern === 'follow') {
      // called over the nearest foe within reach, and kept over it
      follow = w.entitiesOnMap(p.map).filter((u) => foe(eng, a, u) && dist(p, at(u) ?? p) <= (def.range ?? 6)).sort((u, k) => dist(p, at(u)!) - dist(p, at(k)!))[0]
      c = follow && at(follow)
    } else if (def.pattern === 'roll') {
      // set rolling from the cell ahead
      c = w.inBounds(p.map, p.x + dx, p.y + dy) && !w.blocked(p.map, p.x + dx, p.y + dy, undefined, p.z ?? 0) ? { x: p.x + dx, y: p.y + dy } : undefined
    } else {
      // round the first foe ahead, or (a Blizzard) round the caster
      const line = def.pattern === 'around' ? undefined : ray(eng, a, p, dir, reach(eng, a, def), shotVector(p, aim))
      c = !line ? p : line.first ? at(line.first)! : line.end
    }
    if (!c) return false
    ;(a.combat ??= {}).rain = { ...falls, x: c.x, y: c.y, ...(def.pattern === 'roll' && { roll: dir }), ...(follow && { follow: follow.id }) }
    rec!.at = { ...xy(c), ...(follow && { id: follow.id }) }
    rec!.cells = square(c, def.radius ?? 1)
    // what the caster takes as it falls (Ten Thousand Feathers': quicker on one's feet, hard to strike)
    if (def.buff) ((a.combat ??= {}).buffs ??= {})[casting] = eng.world.state.tick + (def.ticks ?? 50)
    return true
  },

  // the mage
  fireball: (eng, a, def, aim) => {
    const p = at(a)!
    const dir = rec!.dir
    const line = ray(eng, a, p, dir, reach(eng, a, def), shotVector(p, aim))
    const c = line.first ? at(line.first)! : line.end
    if (!c) return false
    rec!.lines = [lane(p, dir, c)]
    rec!.at = xy(c)
    rec!.cells = square(c, def.radius ?? 1)
    rec!.radius = def.radius ?? 1
    for (const v of foesOn(eng, a, square(c, def.radius ?? 1))) blow(eng, a, v, def)
    return true
  },
  nova: (eng, a, def) => {
    const p = at(a)!
    rec!.range = def.range ?? 2
    rec!.cells = around(p, def.range ?? 2)
    for (const v of foesOn(eng, a, around(p, def.range ?? 2))) blow(eng, a, v, def)
    return true
  },
  chain: (eng, a, def, aim) => {
    const w = eng.world
    const p = at(a)!
    const dir = rec!.dir
    const line = ray(eng, a, p, dir, reach(eng, a, def), shotVector(p, aim))
    if (!line.first) return false
    rec!.lines = [lane(p, dir, line.end)]
    const hit: Entity[] = [line.first]
    // it leaps on to the nearest foe not yet struck, within three cells of the last
    while (hit.length < (def.count ?? 3)) {
      const last = at(hit[hit.length - 1])!
      const next = w.entitiesOnMap(p.map).filter((v) => foe(eng, a, v) && !hit.includes(v) && dist(last, at(v) ?? last) <= 3).sort((u, v) => dist(last, at(u)!) - dist(last, at(v)!))[0]
      if (!next) break
      hit.push(next)
    }
    for (const v of hit) blow(eng, a, v, def)
    return true
  },
  blink: (eng, a, def) => {
    const land = landing(eng, a, a.facing ?? 'down', def.range ?? 4, true)
    return !!land && leap(eng, a, land)
  },

  // the professions, deeper
  /** One shot along the facing, on the first foe in its line (a knife, a concussive arrow, an ice bolt). */
  shot: (eng, a, def, aim) => {
    const p = at(a)!
    const dir = rec!.dir
    // (more than one: Arcane Missiles; a Convergence's three elements in turn)
    for (let i = 0; i < (def.count ?? 1); i++) {
      const element = def.element === 'all' ? TRINITY[i % 3] : def.element
      const r = ray(eng, a, p, dir, reach(eng, a, def), shotVector(p, aim))
      ;(rec!.lines ??= []).push({ ...lane(p, dir, r.end), n: i, ...(element && { element }) })
      cut = i
      if (r.first) blow(eng, a, r.first, { ...def, ...(element ? { element } : {}) })
    }
    return true
  },
  /** A wide blow: the cell ahead and the two beside it; `count` cuts of it (a Phantom Sword Dance), of an element each
   * in turn when it carries `all` (a Trinity Cut: fire, ice, lightning, each leaving its own). */
  arc: (eng, a, def) => {
    const p = at(a)!
    const [dx, dy] = DIRS[a.facing ?? 'down']
    const cells = [-1, 0, 1].map((o) => ({ x: p.x + dx + dy * o, y: p.y + dy + dx * o }))
    rec!.cells = cells
    for (let i = 0; i < (def.count ?? 1); i++) {
      const element = def.element === 'all' ? TRINITY[i % 3] : def.element
      const swing = def.element === 'all' ? { ...def, element, ...(!def.afflict && TRINITY_AFFLICT[element!]) } : def
      cut = i
      for (const v of foesOn(eng, a, cells)) blow(eng, a, v, swing)
    }
    return true
  },
  /** Braced behind the shield a while: blows taken much lighter, steps slower (combat.ts). */
  guard: (eng, a, def) => {
    ;(a.combat ??= {}).ironUntil = eng.world.state.tick + (def.ticks ?? 30)
    return true
  },
  /** A keen eye a while: a shooting weapon reaches farther and strikes true more often (combat.ts). */
  aim: (eng, a, def) => {
    ;(a.combat ??= {}).aimUntil = eng.world.state.tick + (def.ticks ?? 50)
    return true
  },
  /** A blow down the facing: every foe on the cells ahead, `range` deep and three wide (a Glacier, a Scorched Earth: in
   * their element's colours). */
  slam: (eng, a, def) => {
    const p = at(a)!
    const [dx, dy] = DIRS[a.facing ?? 'down']
    const cells: { x: number; y: number }[] = []
    for (let i = 1; i <= (def.range ?? 5); i++) for (const o of [-1, 0, 1]) cells.push({ x: p.x + dx * i + dy * o, y: p.y + dy * i + dx * o })
    rec!.cells = cells
    rec!.range = def.range ?? 5
    if (!def.count || def.count < 2) for (const v of foesOn(eng, a, cells)) blow(eng, a, v, def)
    // (wave after wave: a Dawnbreak's three, fire, ice and lightning in turn when it carries `all`, each leaving its own)
    else for (let i = 0; i < def.count; i++) {
      const element = def.element === 'all' ? TRINITY[i % 3] : def.element
      const wave = def.element === 'all' ? { ...def, element, ...(!def.afflict && TRINITY_AFFLICT[element!]) } : def
      cut = i
      for (const v of foesOn(eng, a, cells)) blow(eng, a, v, wave)
    }
    return true
  },

  // the advancements (docs/advancement.md §4)
  /** What it pays a while (SkillPassive, combat.ts paid); its price in health, if it asks one, is castSkill's. */
  buff: (eng, a, def) => {
    const w = eng.world
    const buffs = ((a.combat ??= {}).buffs ??= {})
    // (one enchantment on the blade at a time: a new one ends the one before)
    if (def.buff?.imbue) for (const id of Object.keys(buffs)) if (id !== casting && eng.skills.get(id)?.active?.buff?.imbue) delete buffs[id]
    buffs[casting] = w.state.tick + (def.ticks ?? 50)
    // (a Deflect: the blow one answers with is a sure critical)
    if (def.sure) a.combat!.sureNext = true
    return true
  },
  /** A hazard of the game's laid on a pattern (a line ahead, the 3×3 ahead, a ring round one, one cell ahead, round one). */
  field: (eng, a, def) => {
    burst(eng, a, def)
    const w = eng.world
    const p = at(a)!
    if (!def.leaves) return false
    const [dx, dy] = DIRS[a.facing ?? 'down']
    const r = def.range ?? 3
    const cells =
      def.pattern === 'line' ? Array.from({ length: r }, (_, i) => ({ x: p.x + dx * (i + 1), y: p.y + dy * (i + 1) }))
      : def.pattern === 'square' ? square({ x: p.x + dx * 2, y: p.y + dy * 2 })
      : def.pattern === 'ring' ? around(p, 2).filter((c) => Math.max(Math.abs(c.x - p.x), Math.abs(c.y - p.y)) === 2)
      : def.pattern === 'around' ? square(p)
      : [{ x: p.x + dx, y: p.y + dy }]
    const laid = lay(eng, a, def.leaves, cells)
    // what the caster takes as it lays it (a Hunter's Sanctum's)
    if (def.buff) ((a.combat ??= {}).buffs ??= {})[casting] = w.state.tick + (def.ticks ?? 50)
    return laid > 0
  },
  /** Every foe within reach in a status bursts: a blow, the status ended (a Rupture, a Combustion). */
  detonate: (eng, a, def) => {
    const w = eng.world
    const p = at(a)!
    const r = def.range ?? 1
    const near = w.entitiesOnMap(p.map).filter((v) => foe(eng, a, v) && dist(p, at(v) ?? p) <= r)
    const burst = near.filter((v) => !def.status || w.hasStatus({ e: v.id }, def.status))
    // (on one in reach not in the status, a plain blow: a Rupture's cut)
    const struck = burst.length ? burst : r <= 1 ? near.slice(0, 1) : []
    for (const v of struck) {
      cut = burst.includes(v) ? 1 : 0
      blow(eng, a, v, burst.includes(v) ? def : { ...def, status: undefined, kind: 'cleave' }, burst.includes(v) ? def.power : (def.power ?? 1) / 2.5)
    }
    return struck.length > 0
  },
  /** Through the foes in a line to the farthest open cell, a blow on each passed (an Iaido); `count` times, back and forth (a Swallow Return). */
  'dash-strike': (eng, a, def) => {
    let any = false
    let dir = a.facing ?? 'down'
    for (let n = 0; n < (def.count ?? 1); n++) {
      const p = at(a)!
      const land = landing(eng, a, dir, def.range ?? 4, true)
      if (!land) break
      const [dx, dy] = DIRS[dir]
      const len = Math.abs(land.x - p.x) + Math.abs(land.y - p.y)
      const passed = foesOn(eng, a, Array.from({ length: len }, (_, i) => ({ x: p.x + dx * (i + 1), y: p.y + dy * (i + 1) })))
      if (!leap(eng, a, land)) break
      cut = n
      for (const v of passed) blow(eng, a, v, def)
      any = true
      dir = OPPOSITE[dir]
      a.facing = dir
    }
    return any
  },
  /** Up to a cell before the first foe ahead (or as far as the ground goes), and a blow on the 3×3 there (a Falling Star). */
  leap: (eng, a, def) => {
    const p = at(a)!
    const dir = a.facing ?? 'down'
    const line = ray(eng, a, p, dir, def.range ?? 5)
    const [dx, dy] = DIRS[dir]
    const first = line.first ? at(line.first) : undefined
    const to = first ? { x: first.x - dx, y: first.y - dy } : landing(eng, a, dir, def.range ?? 5, false)
    if (to && (to.x !== p.x || to.y !== p.y) && !leap(eng, a, to)) return false
    const now = at(a)!
    rec!.at = xy(now)
    rec!.cells = square(now)
    for (const v of foesOn(eng, a, around(now, 1))) blow(eng, a, v, def)
    return true
  },
  /** A creature of the game's that fights for the caster a while (its companion; Pack Bond strengthens a beast, a Grave
   * Pact the dead). */
  summon: (eng, a, def) => {
    const w = eng.world
    const p = at(a)!
    if (!def.creature) return false
    burst(eng, a, def)
    // it grows with the one who calls it (its kind's numbers at level 1, a sixth more each level), bound stronger (Pack
    // Bond, a Grave Pact), a Hell Pact stronger again
    const bond = has(a, 'pack-bond') || has(a, 'grave-pact') || has(a, 'apostles')
    const hell = has(a, 'hell-pact') ? 1.3 : 1
    const kind = w.onto.resolve(def.creature).props
    const grow = 1 + (w.num(a, 'level', 1) - 1) / 6
    const hp = Math.round(Number(kind.maxHp ?? 20) * grow * (bond ? 1.5 : 1) * hell)
    const atk = Math.round(Number(kind.atk ?? 3) * grow * (bond ? 1.3 : 1) * hell)
    for (let i = 0; i < (def.count ?? 1); i++) {
      // (set down `range` cells ahead, as far as the ground is open: a Bait thrown; else to either side, a great body; else beside one)
      const c = (def.pattern === 'cell' ? landing(eng, a, a.facing ?? 'down', def.range ?? 3, false) : undefined) ?? (def.apart && def.apart > 1 ? flanks(p, a.facing ?? 'down', def.apart).find((q) => q.every((k) => w.walkable(p.map, k.x, k.y, a.id)))?.at(-1) : undefined) ?? around(p, 1).find((q) => w.walkable(p.map, q.x, q.y, a.id)) ?? p
      // (its caller's, and following them — unless it stays where it is set: a Decoy, a Bait)
      eng.script([{ op: 'spawn', type: def.creature, at: 'target', props: { ...(!def.stays && { companion: a.id }), summoner: a.id, hp, maxHp: hp, atk } }], { target: w.cellRef(p.map, c.x, c.y) }, 'skill')
      // what was called, for its show; it takes a moment to arrive (rising, stepping out) before it acts
      const made = w.entitiesOnMap(p.map).find((m) => m.props?.summoner === a.id && !rec!.made?.some((k) => k.id === m.id) && at(m)?.x === c.x && at(m)?.y === c.y)
      ;(rec!.made ??= []).push({ ...(made && { id: made.id }), ...xy(c) })
      if (made) eng.setCooldown(made.id, def.stays ? 1e6 : def.arrive ?? 6)
      // (what draws the foes onto itself: each within reach is struck lightly by it, and comes for it)
      if (made && def.lure) for (const v of foesOn(eng, a, around(c, def.lure))) blow(eng, made, v, { kind: 'summon', cooldown: 0, look }, 0.1)
    }
    return true
  },
  /** Those the caster called (the nearest `count` of them) are spent where they stand: every foe within `radius` of each is
   * struck by the caster's own blow, and the spent are told so (their own answer: content adv/summon-mends). */
  sacrifice: (eng, a, def) => {
    const w = eng.world
    const p = at(a)!
    const spent = w.entitiesOnMap(p.map).filter((h) => h.props?.summoner === a.id && w.num(h, 'hp') > 0 && !!at(h)).sort((h, k) => dist(at(h)!, p) - dist(at(k)!, p)).slice(0, def.count ?? 3)
    if (!spent.length) return false
    const r = def.radius ?? 1
    rec!.cells = []
    rec!.radius = r
    for (const [i, h] of spent.entries()) {
      const q = at(h)!
      ;(rec!.on ??= []).push({ id: h.id, x: q.x, y: q.y })
      for (const c of square(q, r)) if (!rec!.cells.some((k) => k.x === c.x && k.y === c.y)) rec!.cells.push(xy(c))
      cut = i
      for (const v of foesOn(eng, a, around(q, r))) blow(eng, a, v, def)
      eng.script([{ op: 'emit', impulse: 'notify', to: 'target', params: { what: 'spent' } }], { target: { e: h.id } }, 'skill')
    }
    return true
  },
  /** The caster's summoned creature (the nearest `count` of them) leaps on the foe ahead and strikes it (a Sic, a Drive the Dead). */
  command: (eng, a, def) => {
    const w = eng.world
    const p = at(a)!
    const line = ray(eng, a, p, a.facing ?? 'down', reach(eng, a, def))
    const v = line.first
    const beasts = w.entitiesOnMap(p.map).filter((h) => h.props?.summoner === a.id && w.num(h, 'hp') > 0).sort((h, k) => dist(at(h) ?? p, p) - dist(at(k) ?? p, p)).slice(0, def.count ?? 1)
    if (!v || !beasts.length) return false
    const q = at(v)!
    for (const beast of beasts) {
      const spot = around(q, 1).find((c) => w.walkable(p.map, c.x, c.y, beast.id))
      if (spot) leap(eng, beast, spot)
      blow(eng, beast, v, def)
    }
    rec!.at = { x: q.x, y: q.y, id: v.id }
    return true
  },
  /** The nearest foe (or the one ahead, struck) takes more from the caster a while (a Death Mark). */
  mark: (eng, a, def) => {
    const w = eng.world
    const p = at(a)!
    let v: Entity | undefined
    if ((def.range ?? 1) > 1) v = w.entitiesOnMap(p.map).filter((u) => foe(eng, a, u) && dist(p, at(u) ?? p) <= (def.range ?? 6)).sort((u, k) => dist(p, at(u)!) - dist(p, at(k)!))[0]
    else {
      const [dx, dy] = DIRS[a.facing ?? 'down']
      v = foesOn(eng, a, [{ x: p.x + dx, y: p.y + dy }])[0]
    }
    if (!v) return false
    // (what it pays its caster against the marked: a Death Mark's, Sighted's; a Hunter's prey is a status, paid in data)
    ;(a.combat ??= {}).mark = { target: v.id, until: w.state.tick + (def.ticks ?? 80), damage: def.buff?.damage ?? 0, skill: casting }
    const q = at(v)!
    rec!.at = { x: q.x, y: q.y, id: v.id }
    if (def.power) blow(eng, a, v, def)
    return true
  },
  /** Those within reach struck lightly and turned on the caster (struck, they come for it), the caster braced a while. */
  taunt: (eng, a, def) => {
    const p = at(a)!
    const near = foesOn(eng, a, around(p, def.range ?? 3))
    // (dazed a moment: the buff's while is the caster's, not theirs)
    for (const v of near) blow(eng, a, v, { ...def, ticks: 5 })
    ;((a.combat ??= {}).buffs ??= {})[casting] = eng.world.state.tick + (def.ticks ?? 40)
    rec!.range = def.range ?? 3
    return true
  },
  /** A ward that takes so much of one's health in harm before one does, a while (a Mana Ward). */
  ward: (eng, a, def) => {
    const w = eng.world
    // (with a `range`, those who follow within it are warded as well, each by its own health: an Aegis)
    for (const e of [a, ...(def.range ? companionsOf(eng, a, def.range) : [])]) {
      const state = (e.combat ??= {})
      state.ward = Math.ceil(w.num(e, 'maxHp', 1) * (def.power ?? 0.3))
      state.wardUntil = w.state.tick + (def.ticks ?? 60)
      state.wardOf = { skill: casting, look }
      const q = at(e)
      if (q && e.id !== a.id) (rec!.on ??= []).push({ id: e.id, x: q.x, y: q.y })
    }
    return true
  },
  /** A doom on the nearest foe within reach: its blow falls `ticks` later (rainTick), twice as hard on one still branded. */
  doom: (eng, a, def) => {
    const w = eng.world
    const p = at(a)!
    const v = w.entitiesOnMap(p.map).filter((u) => foe(eng, a, u) && dist(p, at(u) ?? p) <= (def.range ?? 6)).sort((u, k) => dist(p, at(u)!) - dist(p, at(k)!))[0]
    if (!v) return false
    ;(a.combat ??= {}).doom = { target: v.id, at: w.state.tick + Math.max(0, def.ticks ?? 50), power: def.power ?? 4, look, skill: casting, ...(def.radius && { radius: def.radius }), ...(def.element && { element: def.element }), ...(def.bleed && { bleed: def.bleed }) }
    const q = at(v)!
    rec!.at = { x: q.x, y: q.y, id: v.id }
    return true
  },
  /** Every other skill's rest cut by a share. */
  rest: (eng, a, def) => {
    const w = eng.world
    for (const k of knownActives(eng, a)) {
      if (k.id === casting) continue
      const key = castKey(k.id, a.id)
      const left = eng.cooldown(key) - w.state.tick
      if (left > 0) eng.setCooldown(key, Math.round(left * (1 - (def.power ?? 0.5))))
    }
    return true
  },
}
