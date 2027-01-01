// The content track's `crop` split: the agent adds a crop to the world, as data.
//
// A task is one of the game's own crops taken out: the plant and its stages, its seed and what it bears, six
// types of the ontology. The agent is told what the crop is and what it must do, reads the world as data
// (world.json: every other type, the crops beside it among them, and the world's rules) and writes
// out/crop.json: the types of the crop, in the engine's patch form. Nothing is compared with the authors' types.
// The crop is laid into the world and farmed there by the game's own rules, through the keys a player presses:
// the seed is sown on farmland, the plant is watered stage by stage and the clock run, the ripe plant is cut
// with a sickle, what it bore is eaten. What the instruction states of each step is what is checked.
//
// This file and what it imports are all the verifier needs: the engine, not the game's content. The ontology
// and the rules come from world.json, which the builder wrote into the workspace.

import { existsSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { OntologyIndex, RuleLibrary, SANDBOX_MAP, buildSandbox, idProblem, type Engine, type Key, type Ontology, type Rule, type TypeDef } from '@openworld/engine'
// the engine's official modules, which a world's ontology may name
import '@openworld/modules'
import { gradeOf, type Check, type Grade } from '../task.ts'
import type { BreakCase, GradeInput } from '../harness.ts'

/** A game hour, in ticks (the world's clock: 600 ticks to the hour). */
export const HOUR = 600
/** How long a stage is waited for before the season gives up on it, and how many stages it follows. */
export const SEASON = { patience: 12 * HOUR, stages: 8, maxTypes: 12 }

/** The world as the grader has it (world.json): the ontology without the crop, and the world's rules. */
export interface CropWorld { ontology: Ontology; rules: Rule[] }

/** What the agent is told in numbers (brief.json in the workspace, and again in the hidden scorecard). */
export interface CropBrief {
  split: 'crop'
  /** The crop's id, the last part of its type ids. */
  crop: string
  name: { en: string; zh: string }
  /** The ids the instruction fixes: the seed, what the plant bears, and the root every plant type lives under. */
  seed: string
  produce: string
  plant: string
  /** Does the plant stand again after a harvest? */
  perennial: boolean
  /** Waterings from sown to ripe, each carrying the plant one stage. */
  waterings: [number, number]
  /** Game hours from sown to ripe, watered as soon as it can be. */
  hours: [number, number]
  /** What one harvest with a sickle gives: of the produce, and of seeds. */
  harvest: { produce: [number, number]; seeds: [number, number] }
  /** Hunger one of the produce restores when eaten. */
  food: [number, number]
  /** The produce's `value` for each game hour the crop takes to ripen, and the seed's `value`. */
  worth: { perHour: [number, number]; seed: [number, number] }
  /** The tools the season uses: what waters, what cuts. */
  tools: { water: string; sickle: string }
}
export type CropScorecard = CropBrief

const readJson = <T,>(p: string): T => JSON.parse(readFileSync(p, 'utf8')) as T
const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
const within = (n: number, [lo, hi]: [number, number]) => n >= lo - 1e-9 && n <= hi + 1e-9
const span = ([lo, hi]: [number, number]) => (lo === hi ? `${lo}` : `${lo} to ${hi}`)

let loaded: { text: string; world: CropWorld } | undefined
export function loadWorld(path: string): CropWorld {
  const text = readFileSync(path, 'utf8')
  if (loaded?.text !== text) loaded = { text, world: JSON.parse(text) as CropWorld }
  return loaded.world
}

// ---------------------------------------------------------------- reading a crop

/** A submitted crop: `<work>/out/crop.json`, `{"artifacts": [{"kind": "type", "type": {...}}, ...]}`, when it is one. */
export function readCrop(path: string): { types?: TypeDef[]; error?: string } {
  if (!existsSync(path)) return { error: 'no crop was written' }
  let v: unknown
  try { v = JSON.parse(readFileSync(path, 'utf8')) } catch (err) { return { error: `the crop is not JSON: ${(err as Error).message}`.slice(0, 160) } }
  if (!isObject(v) || !Array.isArray(v.artifacts) || !v.artifacts.length) return { error: 'the file is not {"artifacts": [...]} with at least one artifact' }
  if (v.artifacts.length > SEASON.maxTypes) return { error: `more than ${SEASON.maxTypes} artifacts` }
  const types: TypeDef[] = []
  for (const [k, a] of v.artifacts.entries()) {
    // content, not behaviour: the world's rules are the world's, and a crop that brings its own is no crop of this world
    if (!isObject(a) || a.kind !== 'type') return { error: `artifact ${k} is not {"kind": "type", "type": {...}}: a crop is types only, no rules or statuses` }
    if (!isObject(a.type) || typeof a.type.id !== 'string') return { error: `artifact ${k} has no type with an id` }
    types.push(a.type as unknown as TypeDef)
  }
  return { types }
}

const SEGMENT = /^[a-z][a-z0-9_]*$/
/** The types a type names in its props and its stage: each must be a type of the world or of the crop. */
const namedTypes = (t: TypeDef): string[] => [
  ...Object.entries(t.props ?? {}).filter(([k, v]) => /Type$/.test(k) && typeof v === 'string').map(([, v]) => v as string),
  ...(isObject(t.stage) && typeof (t.stage as { into?: unknown }).into === 'string' ? [(t.stage as unknown as { into: string }).into] : []),
]

/** What keeps the crop's types from being laid into the world (the first few things), or nothing. */
export function loadProblems(types: TypeDef[], card: CropBrief, world: CropWorld): string[] {
  const out: string[] = []
  const own = new Set(types.map((t) => t.id))
  const roots = [card.plant, card.seed, card.produce]
  if (own.size !== types.length) out.push('a type is defined twice')
  for (const t of types) {
    const segs = t.id.split('/')
    if (idProblem(t.id) || !segs.every((s) => SEGMENT.test(s))) { out.push(`${t.id}: ids are lowercase snake_case segments`); continue }
    if (world.ontology.types[t.id]) out.push(`${t.id}: the world has a type of this id already, and a crop does not redefine the world`)
    if (!roots.some((r) => t.id === r || t.id.startsWith(`${r}/`))) out.push(`${t.id}: not one of the crop's types (${roots.join(', ')} or under them)`)
    const parent = segs.slice(0, -1).join('/')
    if (!world.ontology.types[parent] && !own.has(parent)) out.push(`${t.id}: its parent ${parent} does not exist`)
    const name = t.name
    if (!isObject(name) || typeof name.en !== 'string' || !name.en.trim() || typeof name.zh !== 'string' || !name.zh.trim()) out.push(`${t.id}: a type needs a name in both languages, {"en": "...", "zh": "..."}`)
    if (t.tags !== undefined && !(Array.isArray(t.tags) && t.tags.every((g) => typeof g === 'string'))) out.push(`${t.id}: tags must be a list of strings`)
    if (t.props !== undefined && !isObject(t.props)) out.push(`${t.id}: props must be an object`)
    for (const named of namedTypes(t)) if (!world.ontology.types[named] && !own.has(named)) out.push(`${t.id}: it names the type ${named}, which neither the world nor the crop has`)
  }
  if (!out.length) {
    try {
      const index = new OntologyIndex(withTypes(world.ontology, types))
      for (const t of types) index.resolve(t.id)
    } catch (err) { out.push(`the ontology does not take the types: ${(err as Error).message}`.slice(0, 160)) }
  }
  return out
}

const withTypes = (onto: Ontology, types: TypeDef[]): Ontology => ({ ...onto, types: { ...onto.types, ...Object.fromEntries(types.map((t) => [t.id, t])) } })

// ---------------------------------------------------------------- a season

export interface Season {
  /** What stood on the farmland after the seed's own act, and whether the seed was used up. */
  sown?: string
  seedSpent: boolean
  /** Unwatered for the season's patience, did the plant stay as it was? */
  waitsForWater: boolean
  /** The plant's types from sown on, and the game hours each watered stage took. */
  stages: string[]
  hours: number[]
  ripe: boolean
  /** What one cut with a sickle gave. */
  produce: number
  seeds: number
  /** What of the plant stands after the harvest (a perennial's), and what a watering and a second cut then give. */
  after?: string
  again: number
  /** Eating one of the produce: hunger restored, and whether it was used up. */
  fed: number
  eaten: boolean
  problem?: string
}

/**
 * One crop farmed as a player farms it (the game's own farming test does the same): a strip of farmland, the
 * player below it facing up, each act a key pressed with a thing in hand. Everything that happens is the world's
 * rules answering; nothing is set by hand but what is held, and the hunger of the one who eats.
 */
export function season(card: CropBrief, world: CropWorld, types: TypeDef[]): Season {
  const s: Season = { seedSpent: false, waitsForWater: false, stages: [], hours: [], ripe: false, produce: 0, seeds: 0, again: 0, fed: 0, eaten: false }
  try {
    const onto = withTypes(world.ontology, types)
    const farm = (): Engine => {
      const eng = buildSandbox({ terrain: [['grass', 'grass', 'grass'], ['farmland', 'farmland', 'farmland'], ['grass', 'grass', 'grass']], entities: [{ key: 'actor', type: 'actor/person/player', x: 0, y: 2 }], event: {} }, onto, new RuleLibrary(structuredClone(world.rules)))
      eng.world.get('actor')!.facing = 'up'
      return eng
    }
    const hold = (eng: Engine, type: string) => {
      const w = eng.world
      eng.author(() => { const old = w.get(w.player.held); if (old) w.destroy(old); w.author(() => w.create(type, { on: 'hand', holder: 'actor' })) })
      eng.controls.sync()
    }
    const stow = (eng: Engine) => { const w = eng.world; const h = w.get(w.player.held); if (h) eng.author(() => w.destroy(h)); eng.controls.sync() }
    const press = (eng: Engine, key: Key, type?: string) => { if (type) hold(eng, type); const plan = eng.controls.plan(key); if (plan) eng.controls.run(plan, true) }
    const plant = (eng: Engine) => eng.world.placedAt(SANDBOX_MAP, 0, 1).map((e) => e.type).find((t) => t === card.plant || t.startsWith(`${card.plant}/`))
    const has = (eng: Engine, type: string | undefined, tag: string) => !!type && eng.world.onto.resolve(type).tags.includes(tag)
    const count = (eng: Engine, type: string) => Object.values(eng.world.state.entities).filter((e) => e.type === type && e.place.on !== 'none').length
    const sow = (eng: Engine) => { press(eng, 'use', card.seed); const here = plant(eng); const spent = count(eng, card.seed) === 0; stow(eng); return { here, spent } }
    /** Water the plant and run the clock until it is another type, or patience runs out: the hours it took, if it changed. */
    const stage = (eng: Engine): number | undefined => {
      const here = plant(eng)
      press(eng, 'use', card.tools.water)
      stow(eng)
      let t = 0
      while (plant(eng) === here && t < SEASON.patience) { eng.tick(); t++ }
      return plant(eng) === here ? undefined : t / HOUR
    }

    // a plant nobody waters: it waits
    const dry = farm()
    const first = sow(dry).here
    if (first) { for (let t = 0; t < SEASON.patience; t++) dry.tick(); s.waitsForWater = plant(dry) === first }

    const eng = farm()
    const sown = sow(eng)
    s.sown = sown.here
    s.seedSpent = sown.spent
    if (!s.sown || !has(eng, s.sown, 'growing')) return s
    s.stages.push(s.sown)
    while (has(eng, plant(eng), 'growing') && s.hours.length < SEASON.stages) {
      const took = stage(eng)
      if (took === undefined) break
      s.hours.push(took)
      s.stages.push(plant(eng) ?? '(nothing)')
    }
    s.ripe = has(eng, plant(eng), 'ripe')
    if (!s.ripe) return s
    /** Cut the ripe plant, count what lies there of a type, and carry it all off (what is left lying is what the next key would touch). */
    const cut = (): { produce: number; seeds: number } => {
      press(eng, 'use', card.tools.sickle)
      stow(eng)
      const got = { produce: count(eng, card.produce), seeds: count(eng, card.seed) }
      const w = eng.world
      eng.author(() => { for (const e of Object.values(w.state.entities)) if (e.type.startsWith('item/') && e.id !== w.player.id && e.place.on !== 'none') w.destroy(e) })
      eng.controls.sync()
      return got
    }
    const got = cut()
    s.produce = got.produce
    s.seeds = got.seeds
    s.after = plant(eng)
    if (s.after && has(eng, s.after, 'growing') && stage(eng) !== undefined && has(eng, plant(eng), 'ripe')) s.again = cut().produce

    // one of what it bore, eaten by someone hungry
    const table = farm()
    const w = table.world
    table.author(() => { w.player.props = { ...w.player.props, hunger: 1 } })
    const before = w.num(w.player, 'hunger', 0)
    // (the key a player eats with: what is held, used on oneself)
    press(table, 'self', card.produce)
    s.fed = w.num(w.player, 'hunger', 0) - before
    s.eaten = count(table, card.produce) === 0
  } catch (err) { s.problem = (err as Error).message.slice(0, 160) }
  return s
}

// ---------------------------------------------------------------- what a program checks

const last = (id: string) => id.split('/').slice(-2).join('/')

/** The checks of a crop that has the file's shape, each said whatever the others say (one a failed step keeps from running fails with it). */
export function cropChecks(types: TypeDef[], card: CropBrief, world: CropWorld, farmed?: Season): { checks: Check[]; metrics: Record<string, number> } {
  const problems = loadProblems(types, card, world)
  const loads: Check = { id: 'loads', ok: !problems.length, basis: 'universal', observed: problems.length ? `${problems[0]}${problems.length > 1 ? ` (and ${problems.length - 1} more)` : ''}`.slice(0, 200) : `${types.length} type(s), each new, under a type that exists, named in both languages` }
  const ids = ['sows', 'grows', 'harvest', 'habit', 'food', 'economy']
  if (problems.length) return { checks: [loads, ...ids.map((id): Check => ({ id, ok: false, basis: 'instruction', observed: 'not tried: the types do not load' }))], metrics: { types: types.length } }
  const index = new OntologyIndex(withTypes(world.ontology, types))
  // (the builder has farmed the authors' crop already, to measure it: the season does not depend on the card's numbers)
  const s = farmed ?? season(card, world, types)
  const total = s.hours.reduce((a, b) => a + b, 0)
  const seedOk = !!types.find((t) => t.id === card.seed) && index.resolve(card.seed).tags.includes('plantable')
  const sows = seedOk && !!s.sown && s.seedSpent && s.stages.length > 0
  const grows = sows && s.ripe && s.waitsForWater && within(s.hours.length, card.waterings) && within(total, card.hours)
  const harvest = grows && within(s.produce, card.harvest.produce) && within(s.seeds, card.harvest.seeds)
  const habit = harvest && (card.perennial ? !!s.after && within(s.again, card.harvest.produce) : !s.after)
  const value = (id: string) => { const v = types.some((t) => t.id === id) ? index.resolve(id).props.value : undefined; return typeof v === 'number' && Number.isFinite(v) ? v : NaN }
  const perHour = total > 0 ? value(card.produce) / total : NaN
  const checks: Check[] = [
    loads,
    { id: 'sows', ok: sows, basis: 'instruction', observed: s.problem ?? (!seedOk ? `${card.seed} is not defined as a plantable seed` : !s.sown ? 'the seed used on farmland left no plant of the crop there' : !s.stages.length ? `${last(s.sown)} stands there but is not growing` : !s.seedSpent ? 'the seed was not used up' : `${last(s.sown)} stands on the farmland`) },
    { id: 'grows', ok: grows, basis: 'instruction', observed: !sows ? 'not tried: nothing was sown' : !s.waitsForWater ? 'the plant grew without water' : !s.ripe ? `after ${s.hours.length} watering(s) it stands as ${last(s.stages[s.stages.length - 1])} and does not ripen` : `ripe after ${s.hours.length} watering(s) and ${total} game hour(s) (asked: ${span(card.waterings)} and ${span(card.hours)})` },
    { id: 'harvest', ok: harvest, basis: 'instruction', observed: !grows ? 'not tried: nothing ripened as asked' : `a sickle gave ${s.produce} of ${last(card.produce)} and ${s.seeds} seed(s) (asked: ${span(card.harvest.produce)} and ${span(card.harvest.seeds)})` },
    { id: 'habit', ok: habit, basis: 'instruction', observed: !harvest ? 'not tried: no harvest as asked' : card.perennial ? (s.after ? `${last(s.after)} stands after the harvest, and a watering and a second cut gave ${s.again}` : 'nothing of the plant stands after the harvest, and it was to grow back') : s.after ? `${last(s.after)} still stands after the harvest, and it was to be gone` : 'the plant is gone after the harvest' },
    { id: 'food', ok: s.eaten && within(s.fed, card.food), basis: 'instruction', observed: s.problem ?? (s.eaten ? `eaten, it restored ${s.fed} hunger (asked: ${span(card.food)})` : 'the produce could not be eaten') },
    { id: 'economy', ok: within(perHour, card.worth.perHour) && within(value(card.seed), card.worth.seed), basis: 'instruction', observed: `the produce is worth ${value(card.produce)} (${Number.isFinite(perHour) ? perHour.toFixed(2) : 'no'} per game hour of growth, asked: ${span(card.worth.perHour)}), a seed ${value(card.seed)} (asked: ${span(card.worth.seed)})` },
  ]
  return { checks, metrics: { types: types.length, waterings: s.hours.length, hours: total, produce: s.produce, seeds: s.seeds, fed: s.fed } }
}

const cropFile = (work: string): string => join(work, 'out', 'crop.json')

export async function gradeCrop(i: GradeInput, card: CropScorecard): Promise<Grade> {
  const { types, error } = readCrop(cropFile(i.work))
  const file: Check = { id: 'file', ok: !!types, basis: 'instruction', observed: error ?? 'read' }
  if (!types) return gradeOf([file])
  const { checks, metrics } = cropChecks(types, card, loadWorld(join(i.work, 'world.json')))
  return gradeOf([file, ...checks], metrics)
}

/** The program checks of `<dir>/out/crop.json`, from the workspace's own files: all there is to this split's grade. */
export function cropSelfCheck(dir: string, card: CropBrief): Check[] {
  const { types, error } = readCrop(cropFile(dir))
  const file: Check = { id: 'file', ok: !!types, basis: 'instruction', observed: error ?? 'read' }
  return types ? [file, ...cropChecks(types, card, loadWorld(join(dir, 'world.json'))).checks] : [file]
}

// ---------------------------------------------------------------- ways to spoil the reference

type Patch = { artifacts: { kind: string; type: TypeDef }[] }
const edit = (work: string, f: (types: TypeDef[]) => TypeDef[] | Patch) => {
  const now = readJson<Patch>(cropFile(work))
  const next = f(now.artifacts.map((a) => a.type))
  writeFileSync(cropFile(work), JSON.stringify(Array.isArray(next) ? { artifacts: next.map((type) => ({ kind: 'type', type })) } : next))
}
const each = (types: TypeDef[], when: (t: TypeDef) => boolean, f: (t: TypeDef) => TypeDef) => types.map((t) => (when(t) ? f(t) : t))
const staged = (t: TypeDef) => isObject(t.stage)

export function cropBreaks(card: CropScorecard): BreakCase[] {
  const isSeed = (t: TypeDef) => t.id === card.seed
  const isProduce = (t: TypeDef) => t.id === card.produce
  const isPlant = (t: TypeDef) => t.id === card.plant
  const untag = (t: TypeDef, tag: string): TypeDef => ({ ...t, tags: (t.tags ?? []).filter((g) => g !== tag) })
  const unprop = (t: TypeDef, key: string): TypeDef => ({ ...t, props: Object.fromEntries(Object.entries(t.props ?? {}).filter(([k]) => k !== key)) })
  return [
    { id: 'removed', expect: 'file', apply: (w) => unlinkSync(cropFile(w)) },
    { id: 'not-json', expect: 'file', apply: (w) => writeFileSync(cropFile(w), '{ "artifacts": ') },
    // a crop that brings a rule of its own: the world's rules are not the agent's to add to here
    { id: 'own-rule', expect: 'file', apply: (w) => edit(w, (types) => ({ artifacts: [...types.map((type) => ({ kind: 'type', type })), { kind: 'rule', type: { id: 'patch/free-harvest' } as TypeDef }] })) },
    { id: 'redefines-the-world', expect: 'loads', apply: (w) => edit(w, (types) => [...types, { id: card.tools.sickle, name: { en: 'Sickle', zh: '镰刀' }, tags: ['portable'] }]) },
    { id: 'dangling-stage', expect: 'loads', apply: (w) => edit(w, (types) => { const k = types.findIndex(staged); return types.map((t, n) => (n === k ? { ...t, stage: { ...(t.stage as object), into: `${card.plant}/no_such_stage` } as TypeDef['stage'] } : t)) }) },
    { id: 'seed-sows-nothing', expect: 'sows', apply: (w) => edit(w, (types) => each(types, isSeed, (t) => untag(t, 'plantable'))) },
    // the plant never leaves its first stage that has a next
    { id: 'never-ripens', expect: 'grows', apply: (w) => edit(w, (types) => { const k = types.map(staged).lastIndexOf(true); return types.map((t, n) => (n === k ? { ...t, stage: undefined } : t)) }) },
    { id: 'grows-dry', expect: 'grows', apply: (w) => edit(w, (types) => each(types, staged, (t) => ({ ...t, stage: { ...(t.stage as object), needs: undefined } as TypeDef['stage'] }))) },
    // another pace than the one asked for (the world's growth rule reads `growHours`: 1, 4, or anything else for 2)
    { id: 'wrong-pace', expect: 'grows', apply: (w) => edit(w, (types) => each(types, (t) => typeof t.props?.growHours === 'number', (t) => ({ ...t, props: { ...t.props, growHours: t.props!.growHours === 4 ? 1 : 4 } }))) },
    { id: 'bumper', expect: 'harvest', apply: (w) => edit(w, (types) => each(types, isPlant, (t) => ({ ...t, props: { ...t.props, yield: 9 } }))) },
    { id: 'wrong-habit', expect: 'habit', apply: (w) => edit(w, (types) => (card.perennial
      ? each(types, isPlant, (t) => unprop(untag(t, 'perennial'), 'regrowType'))
      : each(types, isPlant, (t) => ({ ...t, tags: [...(t.tags ?? []), 'perennial'], props: { ...t.props, regrowType: types.find((x) => staged(x) && (x.tags ?? []).includes('ripening'))?.id ?? types.find(staged)!.id } })))) },
    { id: 'inedible', expect: 'food', apply: (w) => edit(w, (types) => each(types, isProduce, (t) => untag(t, 'edible'))) },
    { id: 'feast', expect: 'food', apply: (w) => edit(w, (types) => each(types, isProduce, (t) => ({ ...t, props: { ...t.props, food: card.food[1] + 5 } }))) },
    { id: 'money-tree', expect: 'economy', apply: (w) => edit(w, (types) => each(types, isProduce, (t) => ({ ...t, props: { ...t.props, value: 100 * card.worth.perHour[1] * card.hours[1] } }))) },
  ]
}
