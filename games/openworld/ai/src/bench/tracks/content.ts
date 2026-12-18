// The content track: the agent makes a piece of the game's content, as data. Two splits share this module, and
// the scorecard says which a task is (`split`; absent on a task built before the splits: a map):
//
//   map    a place of the game, as a map file (this file, and content-layout.ts for its walk and its measures)
//   crop   a crop of the game, as types of the ontology (content-crop.ts)
//
// A map task is one of the game's own authored maps taken out: the agent is told what the place is (its name, its
// kind, its region), how large it may be and what it must hold at least, is given the map file format, the
// terrain characters, the kinds of object that may be placed (MAP.md, objects.tsv, world.json) and two other
// maps of the world, and writes out/map.json (the engine's RawChunk, as the game's own map workshop takes it).
// A program checks what a program can: the file's shape, that every terrain and object is one the world has,
// the size, the engine's own trial of the map (it is walked from its entry: the way back and every object
// must be reached; a map too large for the engine's trial is walked the same way by content-layout.ts), the
// stated minimums, the layout rules (numbers every authored map of the kind keeps and a walled box with the
// objects in a row does not), and that it is not a copy of a map it was shown. A vision-language
// model then answers a short checklist on a plan of the map beside a plan of the authors' own (is it the place,
// is it laid out with intent). The reward needs both; without a judge the grade is pending, and its program
// checks still stand.
//
// This file and what it imports are all the verifier needs: the engine, not the game's content (the image of a
// content task does not hold the content package, where the answer is). The world's ontology and terrain
// characters come from world.json, which the builder wrote into the workspace: the engine that trials the map
// is made from that file alone.

import { execFileSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { cpSync, existsSync, mkdirSync, mkdtempSync, rmSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { RuleLibrary, buildSandbox, trialCreationMap, type Engine, type Entity, type Ontology, type RawChunk, type Scenario } from '@openworld/engine'
// the engine's official modules, which a world's ontology may name
import '@openworld/modules'
import { toPng, type Raster } from '../image.ts'
import { judgeChecks, type JudgeQuestion } from '../judge.ts'
import { gradeOf, type Check, type Grade, type Task } from '../task.ts'
import type { BreakCase, GradeInput } from '../harness.ts'
import { bareBox, broken, groundOf, measure, walkMap, type LayoutRule } from './content-layout.ts'
import { cropBreaks, cropSelfCheck, gradeCrop, type CropBrief, type CropScorecard } from './content-crop.ts'

/**
 * What a program holds a map to beyond the task's own numbers. The sides and the object count are the engine's
 * limits for a map it trials (creationMaps.ts `prepared`: past them the benchmark walks the map itself, within
 * content-layout.ts `WALK`); a copy is a map of an example's size with this share of its cells the same terrain
 * and this share of the example's objects still where they were.
 */
export const MAP = { minSide: 5, maxSide: 32, maxObjects: 64, cell: 6, copyTerrain: 0.9, copyObjects: 0.5 }

/** The world as the grader has it (world.json): which character is which terrain, and the ontology. */
export interface MapWorld { chars: Record<string, string>; ontology: Ontology }

/** A stated minimum: objects of a type or of any type under it, or cells of a terrain. */
export interface Requirement { kind: 'object' | 'terrain'; id: string; name: string; min: number }

/** What the agent is told in numbers (brief.json in the workspace, and again in the hidden scorecard). */
export interface MapBrief {
  /** Absent on a task built before the splits. */
  split?: 'map'
  map: string
  name: string
  kind: string
  /** The least and the most cells of each side. */
  bounds: { width: [number, number]; height: [number, number] }
  requires: Requirement[]
  /** The most objects, where it is not the engine's 64 (a map the authors gave more). */
  maxObjects?: number
  /** The layout rules: numbers every authored map of the kind keeps (absent on a task built before them). */
  layout?: LayoutRule[]
}

/** The scorecard of either split, as the hidden file has it. */
export type AnyScorecard = ContentScorecard | CropScorecard
const isCrop = (c: { split?: string }): c is CropScorecard => c.split === 'crop'

export interface ContentScorecard extends MapBrief {
  brief: string
  rubric: JudgeQuestion[]
  /** The share of the checklist a submission must pass. */
  pass: number
}

export const contentRubric = (name: string, what: string): JudgeQuestion[] => [
  { id: 'place', basis: 'instruction', ask: `Image 1 is a plan of the submitted map and image 2 a plan of the authors' own map of the same place, both seen from above: each cell is one flat colour for its terrain, and a small black-edged square marks an object. Does image 1 read as "${name}" (${what})? It need not match image 2, only be as believable a map of that place.` },
  { id: 'layout', basis: 'art_bible#layout', ask: 'Is the layout of image 1 deliberate, at least as much as that of image 2: rooms, paths, banks or clusters with clear shapes, and not random scatter or noise?' },
  { id: 'placement', basis: 'art_bible#placement', ask: 'Do the objects of image 1 stand where they make sense for this place: furniture inside rooms, things of one kind together, nothing strewn evenly over the map or lined up only to make up a number?' },
  { id: 'finished', basis: 'art_bible#craft', ask: 'Is image 1 a finished place of about the richness of image 2: closed edges (walls round an interior, natural borders outdoors), no large empty area without a purpose, no stray cells?' },
]

const readJson = <T,>(p: string): T => JSON.parse(readFileSync(p, 'utf8')) as T

// ---------------------------------------------------------------- the world, and an engine to trial a map in

let booted: { text: string; world: MapWorld; eng: Engine } | undefined

/**
 * The world of world.json and an engine over it: a five-by-five patch of open ground with the player on it, and
 * no rules (a trial walks the map and reaches for its objects; it runs no event). The trial forks the engine,
 * so one is kept for every map of the same world.
 */
export function bootWorld(path: string): { world: MapWorld; eng: Engine } {
  const text = readFileSync(path, 'utf8')
  if (booted?.text === text) return { world: booted.world, eng: booted.eng }
  const world = JSON.parse(text) as MapWorld
  const ground = world.ontology.terrains?.grass ? 'grass' : Object.values(world.ontology.terrains ?? {}).find((t) => !t.solid && !t.liquid)?.id ?? 'grass'
  const scene: Scenario = { terrain: Array.from({ length: 5 }, () => Array(5).fill(ground)), entities: [{ key: 'actor', type: 'actor/person/player', x: 2, y: 2 }], event: {} }
  const eng = buildSandbox(scene, world.ontology, new RuleLibrary([]))
  booted = { text, world, eng }
  return { world, eng }
}

// ---------------------------------------------------------------- reading a map

/** State a placed object may not carry: a draft places ordinary kinds (the engine's trial refuses these too). */
const CUSTOM = ['props', 'statuses', 'npc', 'held', 'contents', 'frozenBy']
const isText = (v: unknown): boolean => typeof v === 'string' || (!!v && typeof v === 'object' && typeof (v as { en?: unknown }).en === 'string')
const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)

/** What a value lacks of the map file's shape (the first thing), or nothing. */
export function shapeProblem(v: unknown): string | undefined {
  if (!isObject(v) || !isObject(v.map) || !Array.isArray(v.entities)) return 'the file is not {"map": {...}, "entities": [...]}'
  const m = v.map
  if (typeof m.id !== 'string' || typeof m.kind !== 'string' || !isText(m.name)) return 'the map needs an id, a kind and a name'
  if (!Number.isSafeInteger(m.width) || !Number.isSafeInteger(m.height) || (m.width as number) < 1 || (m.height as number) < 1) return 'the width and height must be whole numbers'
  const w = m.width as number, h = m.height as number
  if (!Array.isArray(m.rows) || m.rows.length !== h || m.rows.some((r) => typeof r !== 'string' || [...r].length !== w)) return `the rows must be ${h} strings of ${w} characters`
  if (m.portals !== undefined && !Array.isArray(m.portals)) return 'the portals must be a list'
  for (const [k, e] of v.entities.entries()) {
    if (!isObject(e) || typeof e.type !== 'string') return `object ${k} has no type`
    const p = e.place
    if (!isObject(p) || p.on !== 'tile' || !Number.isInteger(p.x) || !Number.isInteger(p.y) || (p.x as number) < 0 || (p.y as number) < 0 || (p.x as number) >= w || (p.y as number) >= h) return `object ${k} (${e.type}) does not stand on a cell of the map`
    const extra = CUSTOM.find((c) => e[c] !== undefined)
    if (extra) return `object ${k} (${e.type}) carries ${extra}: a map places ordinary kinds, without state of their own`
  }
  return undefined
}

/** A submitted map: `<work>/out/map.json`, when it is one. */
export function readMap(path: string): { raw?: RawChunk; error?: string } {
  if (!existsSync(path)) return { error: 'no map was written' }
  let v: unknown
  try { v = JSON.parse(readFileSync(path, 'utf8')) } catch (err) { return { error: `the map is not JSON: ${(err as Error).message}`.slice(0, 160) } }
  const problem = shapeProblem(v)
  return problem ? { error: problem } : { raw: v as RawChunk }
}

export interface Shown { name: string; raw: RawChunk }
const shownIn = (work: string): Shown[] => {
  const dir = join(work, 'examples')
  if (!existsSync(dir)) return []
  return readdirSync(dir).filter((f) => f.endsWith('.json')).sort().flatMap((f) => { const r = readMap(join(dir, f)); return r.raw ? [{ name: f, raw: r.raw }] : [] })
}

// ---------------------------------------------------------------- measures

const cells = (raw: RawChunk): string[] => raw.map.rows.flatMap((r) => [...r])
const spot = (e: Entity): string => `${e.type}@${(e.place as { x: number }).x},${(e.place as { y: number }).y}`

/** How many objects of a type family a map places: the type itself and every type under it. */
export const objectsOf = (raw: RawChunk, type: string): number => raw.entities.filter((e) => e.type === type || e.type.startsWith(`${type}/`)).length
/** How many cells of a map are a terrain. */
export const cellsOf = (raw: RawChunk, terrain: string, chars: Record<string, string>): number => cells(raw).filter((c) => chars[c] === terrain).length
export const has = (raw: RawChunk, r: Requirement, chars: Record<string, string>): number => (r.kind === 'object' ? objectsOf(raw, r.id) : cellsOf(raw, r.id, chars))

/**
 * How much of one map another repeats: of maps of one size, the share of cells of the same terrain, and the
 * share of the second's objects that the first has in the same cell (all of them, of a map that places none).
 */
export function alike(a: RawChunk, b: RawChunk): { terrain: number; objects: number } {
  if (a.map.width !== b.map.width || a.map.height !== b.map.height) return { terrain: 0, objects: 0 }
  const ca = cells(a), cb = cells(b)
  const mine = new Set(a.entities.map(spot))
  return { terrain: cb.filter((c, k) => c === ca[k]).length / Math.max(1, cb.length), objects: b.entities.length ? b.entities.filter((e) => mine.has(spot(e))).length / b.entities.length : 1 }
}
const copies = (s: { terrain: number; objects: number }): boolean => s.terrain >= MAP.copyTerrain && s.objects >= MAP.copyObjects
const pct = (x: number): string => `${Math.round(x * 100)}%`

// ---------------------------------------------------------------- the trial of a map

/** Does the engine's own trial take a map of this size? */
export const engineTakes = (raw: RawChunk): boolean => Math.max(raw.map.width, raw.map.height) <= MAP.maxSide && raw.entities.length <= MAP.maxObjects

/**
 * A map tried out: by the engine's trial where the engine takes its size, else by the benchmark's walk, which
 * is the same walk without the bound (the builder checks that the two agree on every map both take).
 */
export function trialOf(eng: Engine, raw: RawChunk, chars: Record<string, string>): { ok: boolean; errors: string[]; observed: string } {
  if (engineTakes(raw)) {
    const t = trialCreationMap(eng, { id: 'submission', revision: 1, raw }, chars)
    return { ok: t.ok, errors: t.errors, observed: t.checks.find((c) => c.id === 'navigation')?.observed ?? '' }
  }
  const w = walkMap(eng, raw, chars)
  return { ok: w.ok, errors: w.errors, observed: w.observed && `${w.observed} (too large for the engine's trial: walked by the benchmark)` }
}

// ---------------------------------------------------------------- what a program checks

/** The program's checks of a map that has the file's shape, each computed whatever the others say. */
export function programChecks(raw: RawChunk, card: MapBrief, { world, eng }: { world: MapWorld; eng: Engine }, shown: Shown[]): { checks: Check[]; metrics: Record<string, number> } {
  const m = raw.map
  const types = world.ontology.types
  const strange = [...new Set(cells(raw).filter((c) => !world.chars[c]))]
  const unknown = [...new Set(raw.entities.map((e) => e.type).filter((t) => !types[t] || /^(resident|tile)\//.test(t)))]
  const inside = (n: number, [lo, hi]: [number, number]) => n >= lo && n <= hi
  const trial = trialOf(eng, raw, world.chars)
  const most = card.maxObjects ?? MAP.maxObjects
  const layout = measure(raw, world.chars, groundOf(world.ontology))
  const out = broken(layout, card.layout ?? [])
  const short = card.requires.map((r) => ({ r, n: has(raw, r, world.chars) })).filter((x) => x.n < x.r.min)
  const near = shown.map((s) => ({ name: s.name, ...alike(raw, s.raw) })).sort((a, b) => Number(copies(b)) - Number(copies(a)) || b.terrain - a.terrain)[0]
  const checks: Check[] = [
    { id: 'known', ok: !strange.length && !unknown.length, basis: 'universal', observed: strange.length || unknown.length ? [strange.length ? `unknown terrain character(s) ${strange.slice(0, 5).map((c) => JSON.stringify(c)).join(' ')}` : '', unknown.length ? `unknown object type(s) ${unknown.slice(0, 3).join(', ')}` : ''].filter(Boolean).join('; ').slice(0, 200) : `${new Set(cells(raw)).size} terrain(s), ${new Set(raw.entities.map((e) => e.type)).size} object type(s), all of the world` },
    { id: 'size', ok: inside(m.width, card.bounds.width) && inside(m.height, card.bounds.height) && raw.entities.length <= most, basis: 'instruction', observed: `${m.width}x${m.height}, ${raw.entities.length} object(s)` },
    { id: 'navigation', ok: trial.ok, basis: 'universal', observed: (trial.errors.length ? `${trial.errors[0]}${trial.errors.length > 1 ? ` (and ${trial.errors.length - 1} more)` : ''}` : trial.observed).slice(0, 200) },
    { id: 'features', ok: !short.length, basis: 'instruction', observed: short.length ? short.map((x) => `${x.n} of ${x.r.min} ${x.r.kind === 'object' ? 'object(s) of' : 'cell(s) of'} ${x.r.id}`).join('; ').slice(0, 200) : `all ${card.requires.length} hold` },
    // a task built before the layout rules has none, and no check of them
    ...(card.layout ? [{ id: 'layout', ok: !out.length, basis: 'instruction' as const, observed: (out.length ? out.join('; ') : `all ${card.layout.length} hold`).slice(0, 200) }] : []),
    { id: 'original', ok: !near || !copies(near), basis: 'universal', observed: !near ? 'no maps were shown' : near.terrain ? `${pct(near.terrain)} of the cells and ${pct(near.objects)} of the objects of ${near.name}` : 'the size of no map that was shown' },
  ]
  const metrics = {
    width: m.width, height: m.height, objects: raw.entities.length, features_met: card.requires.length - short.length, features: card.requires.length,
    ...Object.fromEntries((card.layout ?? []).map((r) => [`layout_${r.id}`, Number(layout[r.id].toFixed(3))])),
  }
  return { checks, metrics }
}

// ---------------------------------------------------------------- a plan of a map, for a judge to look at

const rgb = (hex: string): [number, number, number] => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)]
/** A terrain's colour: the one the world gives it, else one made from its id (the same on every run). */
export function terrainColour(world: MapWorld, id: string): [number, number, number] {
  const hex = world.ontology.terrains?.[id]?.color
  if (hex && /^#[0-9a-f]{6}$/i.test(hex)) return rgb(hex)
  let h = 2166136261
  for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  return [(h >>> 16) & 255, (h >>> 8) & 255, h & 255]
}
/** The core of an object's mark, by what it is: a fixture white, an item yellow, a creature or person red. */
const MARK: Record<string, [number, number, number]> = { fixture: [255, 255, 255], item: [255, 214, 0], actor: [230, 40, 40] }
const OTHER: [number, number, number] = [230, 60, 230]

/** A map seen from above: each cell one flat colour for its terrain, a black-edged square on every object. */
export function render(raw: RawChunk, world: MapWorld, cell = MAP.cell): Raster {
  const { width: w, height: h } = raw.map
  const out: Raster = { w: w * cell, h: h * cell, rgba: new Uint8Array(w * cell * h * cell * 4) }
  const fill = (x0: number, y0: number, side: number, [r, g, b]: [number, number, number]) => {
    for (let y = y0; y < y0 + side; y++) for (let x = x0; x < x0 + side; x++) out.rgba.set([r, g, b, 255], (y * out.w + x) * 4)
  }
  raw.map.rows.forEach((row, y) => [...row].forEach((c, x) => fill(x * cell, y * cell, cell, terrainColour(world, world.chars[c] ?? 'void'))))
  const side = Math.max(4, Math.round((cell * 2) / 3)), edge = Math.max(1, Math.round(cell / 6)), off = Math.floor((cell - side) / 2)
  // creatures last: where things share a cell the one that moves is the one seen
  const order = (e: Entity) => (e.type.startsWith('actor/') ? 2 : e.type.startsWith('fixture/') ? 1 : 0)
  for (const e of [...raw.entities].sort((a, b) => order(a) - order(b))) {
    const p = e.place as { x: number; y: number }
    fill(p.x * cell + off, p.y * cell + off, side, [0, 0, 0])
    fill(p.x * cell + off + edge, p.y * cell + off + edge, side - edge * 2, MARK[e.type.split('/')[0]] ?? OTHER)
  }
  return out
}

/** A colour in a word or two, for the key a judge reads beside the plans. */
export function colourWord([r, g, b]: [number, number, number]): string {
  const max = Math.max(r, g, b), min = Math.min(r, g, b), light = (max + min) / 510
  if (max - min < 28) return light < 0.12 ? 'black' : light < 0.4 ? 'dark grey' : light < 0.78 ? 'grey' : 'white'
  const d = max - min
  const hue = (60 * (max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4)) % 360
  const base = hue < 18 || hue >= 340 ? 'red' : hue < 48 ? (light < 0.55 ? 'brown' : 'orange') : hue < 70 ? (light < 0.45 ? 'olive' : 'yellow') : hue < 165 ? 'green' : hue < 200 ? 'teal' : hue < 262 ? 'blue' : hue < 300 ? 'purple' : 'pink'
  return `${light < 0.3 ? 'dark ' : light > 0.72 ? 'pale ' : ''}${base}`
}

/** The plans' key in words: the colour of every terrain either map uses, and what the squares are. */
export function planKey(maps: RawChunk[], world: MapWorld): string {
  const ids = [...new Set(maps.flatMap((m) => cells(m).map((c) => world.chars[c] ?? 'void')))].sort()
  return [
    'Key to the plans (for the reviewer; the map maker was not shown it):',
    `Terrain colours: ${ids.map((id) => { const c = terrainColour(world, id); return `${id} ${colourWord(c)} (#${c.map((v) => v.toString(16).padStart(2, '0')).join('')})` }).join('; ')}.`,
    'A black-edged square is an object on its cell: white inside for a fixture (furniture, a container, a light, a plant, remains), yellow for an item lying there, red for a creature or a person.',
  ].join('\n')
}

const planCell = (raw: RawChunk) => Math.max(MAP.cell, Math.floor(384 / Math.max(raw.map.width, raw.map.height)))
/** The pictures a judge is shown for a submission: its plan, and the plan of the authors' own map. */
export const judgeImages = (raw: RawChunk, reference: RawChunk, world: MapWorld) => [
  { label: `a plan of the submitted map (${raw.map.width}x${raw.map.height} cells, ${raw.entities.length} objects), seen from above`, png: toPng(render(raw, world, planCell(raw))) },
  { label: `a plan of the authors' own map of the place (${reference.map.width}x${reference.map.height} cells, ${reference.entities.length} objects), drawn the same way`, png: toPng(render(reference, world, planCell(reference))) },
]

// ---------------------------------------------------------------- the verifier

// Only the trusted, packaged verifier is executable. Agent output is JSON data.
function gradeCommission({ tests, work }: GradeInput): Grade {
  const logs = mkdtempSync(join(tmpdir(), 'ow-commission-'))
  try {
    execFileSync(process.execPath, ['--import', 'tsx', join(tests, 'verify.ts'),
      join(tests, 'card.json'), join(work, 'out/build.json'), logs], { timeout: 600_000 })
    const score = readFileSync(join(logs, 'reward.txt'), 'utf8').trim()
    if (score !== '0' && score !== '1') throw new Error('Invalid commission reward')
    return gradeOf([{ id: 'commission', basis: 'instruction', ok: score === '1', observed: score }])
  } finally {
    rmSync(logs, { recursive: true, force: true })
  }
}

export async function grade(i: GradeInput): Promise<Grade> {
  if (existsSync(join(i.tests, 'card.json'))) return gradeCommission(i)
  const card = readJson<AnyScorecard>(join(i.tests, 'scorecard.json'))
  if (isCrop(card)) return gradeCrop(i, card)
  const { raw, error } = readMap(join(i.work, 'out', 'map.json'))
  const file: Check = { id: 'file', ok: !!raw, basis: 'instruction', observed: error ?? 'read' }
  if (!raw) return gradeOf([file])
  const world = bootWorld(join(i.work, 'world.json'))
  const program = programChecks(raw, card, world, shownIn(i.work))
  const checks = [file, ...program.checks]
  if (!checks.every((c) => c.ok)) return gradeOf(checks, program.metrics)
  if (!i.judge) return { ...gradeOf(checks, program.metrics, 'the checklist needs a judge model (BENCH_JUDGE_URL, BENCH_JUDGE_KEY, BENCH_JUDGE_MODEL)'), reward: 0 }
  const reference = readJson<RawChunk>(join(i.tests, 'reference.json'))
  const verdict = await i.judge.judge({ brief: `${card.brief}\n\n${planKey([raw, reference], world.world)}`, images: judgeImages(raw, reference, world.world), rubric: card.rubric })
  const j = judgeChecks(verdict)
  const g = gradeOf([...checks, ...j.checks], { ...program.metrics, judge: Number(j.score.toFixed(3)) })
  // the program checks all hold here: the reward is the checklist's, at the scorecard's bar
  return { ...g, reward: j.score >= card.pass ? 1 : 0 }
}

/** environment/workspace/ is the agent's starting directory as it is. */
export function workspace(env: string, out: string): void {
  // NPC commissions provide the entire input in instruction.md.
  if (!existsSync(join(env, 'workspace')) && existsSync(join(env, '../tests/card.json')) &&
      readJson<{ kind: string }>(join(env, '../tests/card.json')).kind === 'npc') {
    mkdirSync(out, { recursive: true })
    return
  }
  cpSync(join(env, 'workspace'), out, { recursive: true })
}

// ---------------------------------------------------------------- ways to spoil the reference

const mapFile = (work: string): string => join(work, 'out', 'map.json')
const redraw = (work: string, f: (raw: RawChunk, world: MapWorld) => RawChunk) => writeFileSync(mapFile(work), JSON.stringify(f(readJson<RawChunk>(mapFile(work)), bootWorld(join(work, 'world.json')).world)))
const withRows = (raw: RawChunk, rows: string[]): RawChunk => ({ ...raw, map: { ...raw.map, rows } })
/** The character of a solid terrain to wall with: a wall where the world has one, else whatever is solid. */
const solidChar = (world: MapWorld): string => {
  const solid = Object.entries(world.chars).filter(([, id]) => id !== 'void' && world.ontology.terrains?.[id]?.solid)
  return (solid.find(([, id]) => id.includes('wall')) ?? solid[0] ?? Object.entries(world.chars)[0])[0]
}
const stuck = (work: string, raw: RawChunk): boolean => { const b = bootWorld(join(work, 'world.json')); return !trialOf(b.eng, raw, b.world.chars).ok }
/** The first of some spoiled maps that the engine's trial refuses (the spoiling is meant to cut the map: one that does not is no case). */
const firstStuck = (work: string, tries: RawChunk[], otherwise: RawChunk): RawChunk => tries.find((t) => stuck(work, t)) ?? otherwise

/** A wall drawn right across the map, through the row or column nearest the middle that leaves something cut off. */
function sealed(work: string, raw: RawChunk, world: MapWorld): RawChunk {
  const x = solidChar(world), { width: w, height: h } = raw.map
  const fromMiddle = (n: number) => Array.from({ length: n }, (_, k) => k).sort((a, b) => Math.abs(a - (n - 1) / 2) - Math.abs(b - (n - 1) / 2))
  const across = fromMiddle(h).map((y) => withRows(raw, raw.map.rows.map((r, k) => (k === y ? x.repeat(w) : r))))
  const down = fromMiddle(w).map((c) => withRows(raw, raw.map.rows.map((r) => [...r].map((ch, k) => (k === c ? x : ch)).join(''))))
  return firstStuck(work, [...across, ...down], withRows(raw, raw.map.rows.map(() => x.repeat(w))))
}

/** One object closed in by walls on every side of it (the first object that then cannot be reached). */
function walledIn(work: string, raw: RawChunk, world: MapWorld): RawChunk {
  const x = solidChar(world)
  // two cells thick: a hand reaches over one
  const ring = (e: Entity) => {
    const p = e.place as { x: number; y: number }
    const far = (cx: number, cy: number) => Math.max(Math.abs(cx - p.x), Math.abs(cy - p.y))
    return withRows(raw, raw.map.rows.map((r, y) => [...r].map((ch, cx) => (far(cx, y) === 1 || far(cx, y) === 2 ? x : ch)).join('')))
  }
  return firstStuck(work, raw.entities.map(ring), withRows(raw, raw.map.rows.map(() => x.repeat(raw.map.width))))
}

/** How the objects of a bare box are set down: cells apart, and the row they start on. The first is the plainest. */
export const BOXES: [number, number][] = [[1, 2], [1, 3], [2, 2], [2, 3], [3, 3], [2, 4]]

/**
 * The bare box of a task: a walled rectangle of the authors' size holding what the instruction's minimums ask
 * for, the objects side by side in rows. Of the ways of setting them down, the first that every other program
 * check lets through (a row of things that block can close the way past it), else the plainest. `clean` says
 * whether one was let through: then only the layout rules stand between the box and the judge.
 */
export function boxFor(like: RawChunk, card: MapBrief, booted: { world: MapWorld; eng: Engine }, shown: Shown[] = []): { box: RawChunk; clean: boolean } {
  const { world } = booted
  const make = ([gap, top]: [number, number]) => bareBox(like, card.requires, world.chars, world.ontology, gap, top)
  const others = (box: RawChunk) => programChecks(box, card, booted, shown).checks.filter((c) => c.id !== 'layout').every((c) => c.ok)
  const found = BOXES.map(make).find(others)
  return { box: found ?? make(BOXES[0]), clean: !!found }
}

export function breaks(task: Task): BreakCase[] {
  if (existsSync(join(task.dir, 'tests/card.json'))) {
    return [{ id: 'empty-build', expect: 'commission', apply: (work) => writeFileSync(join(work, 'out/build.json'), '{}') }]
  }
  const card = readJson<AnyScorecard>(join(task.dir, 'tests', 'scorecard.json'))
  if (isCrop(card)) return cropBreaks(card)
  const wanted = card.requires.filter((r) => r.kind === 'object').map((r) => r.id)
  return [
    { id: 'removed', expect: 'file', apply: (w) => unlinkSync(mapFile(w)) },
    { id: 'not-json', expect: 'file', apply: (w) => writeFileSync(mapFile(w), '{ "map": ') },
    { id: 'unknown-object', expect: 'known', apply: (w) => redraw(w, (raw) => ({ ...raw, entities: raw.entities.map((e, k) => (k ? e : { ...e, type: 'fixture/furniture/no_such_thing' })) })) },
    { id: 'unknown-terrain', expect: 'known', apply: (w) => redraw(w, (raw, world) => { const odd = [...'?!@$^&'].find((c) => !world.chars[c]) ?? '§'; return withRows(raw, raw.map.rows.map((r, y) => (y === 1 ? odd + [...r].slice(1).join('') : r))) }) },
    { id: 'tiny', expect: 'size', apply: (w) => redraw(w, (raw) => ({ map: { ...raw.map, width: 3, height: 3, rows: raw.map.rows.slice(0, 3).map((r) => [...r].slice(0, 3).join('')) }, entities: [] })) },
    // a map nobody can cross: the engine's trial walks it from its entry and must reach every object
    { id: 'sealed', expect: 'navigation', apply: (w) => redraw(w, (raw, world) => sealed(w, raw, world)) },
    { id: 'walled-in', expect: 'navigation', apply: (w) => redraw(w, (raw, world) => walledIn(w, raw, world)) },
    { id: 'emptied', expect: 'features', apply: (w) => redraw(w, (raw) => ({ ...raw, entities: raw.entities.filter((e) => !wanted.some((t) => e.type === t || e.type.startsWith(`${t}/`))) })) },
    { id: 'copied', expect: 'original', apply: (w) => { const s = readdirSync(join(w, 'examples')).filter((f) => f.endsWith('.json')).sort()[0]; cpSync(join(w, 'examples', s), mapFile(w)) } },
    // the known hole: a walled box with the required objects in a row, which every check but the layout rules lets through
    ...(card.layout ? [{ id: 'bare-box', expect: 'layout', apply: (w: string) => redraw(w, (raw) => boxFor(raw, card, bootWorld(join(w, 'world.json')), shownIn(w)).box) }] : []),
  ]
}

// ---------------------------------------------------------------- the program checks, for the agent to run

/**
 * `npx tsx <this file> [dir]`: the program checks of what `<dir>/out/` holds (default: the current directory), from
 * the workspace's own files (brief.json has the numbers the hidden scorecard has, and says which split the task
 * is). What a reviewer says of a map is not here.
 */
export function selfCheck(dir: string): Check[] {
  const brief = readJson<MapBrief | CropBrief>(join(dir, 'brief.json'))
  if (isCrop(brief)) return cropSelfCheck(dir, brief)
  const { raw, error } = readMap(join(dir, 'out', 'map.json'))
  const file: Check = { id: 'file', ok: !!raw, basis: 'instruction', observed: error ?? 'read' }
  return raw ? [file, ...programChecks(raw, brief, bootWorld(join(dir, 'world.json')), shownIn(dir)).checks] : [file]
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  const checks = selfCheck(resolve(process.argv[2] ?? '.'))
  console.log(checks.map((c) => `${c.ok ? 'pass' : 'FAIL'} ${c.id}${c.observed ? `: ${c.observed}` : ''}`).join('\n'))
  process.exit(checks.every((c) => c.ok) ? 0 : 1)
}
