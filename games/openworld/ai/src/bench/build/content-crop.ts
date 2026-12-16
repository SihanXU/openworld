// The content track's `crop` split, made from the game's own crops: each crop of the world (a plant with its
// stages, its seed, what it bears) is taken out of the ontology and becomes a task when (1) what it bears is a
// food, so that a program can check its use as well as its growing, (2) nothing else in the world's data names
// it, so the world without it holds no trace of the answer, (3) the authors' own types pass every check, and
// (4) no crop already kept has its habit and pace (the game's crops are one pattern at a few paces: one of each
// stands for them). "Nothing else names it" is asked of the engine's code too, which the agent's image holds:
// a comment there that spells out a crop's types gives part of the answer. The numbers a task states are measured: the season is run on the authors' crop, and the
// ranges are those of all the authors' crops.
//
// The crops are not listed here: they are found in the ontology (a type under `fixture/crop` that names its seed),
// so a crop the authors add becomes a candidate without a change to this file.

import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { OntologyIndex, textOf, type Ontology, type Rule, type TypeDef } from '@openworld/engine'
import { BASE_RULES, buildOntology } from '@openworld-game/content'
import { IN_IMAGE, REPO, agentStage, baseStage, solveSh, writeTask, type TaskMeta } from '../task.ts'
import type { BuildOptions, BuildReport } from '../harness.ts'
import { HOUR, SEASON, cropChecks, season, type CropBrief, type CropWorld } from '../tracks/content-crop.ts'

/** What the season waters and cuts with: the world's bucket of water and its sickle. */
const TOOLS = { water: 'item/vessel/bucket/water', sickle: 'item/tool/sickle' }
/** How far a task's own numbers may be missed: the hours to ripen by a quarter, the hunger restored by one. */
const SLACK = { hours: 0.25, food: 1 }
const SHOWN = 2

interface Crop {
  id: string
  plant: string
  seed: string
  produce: string
  /** The crop's own types, as the authors have them. */
  types: TypeDef[]
  /** The world without them. */
  world: CropWorld
}

/** The text of the code the agent's image holds beside the workspace (task.ts `agentStage`): the engine's packages and the benchmark's own. */
function imageCode(): { file: string; text: string }[] {
  const out: { file: string; text: string }[] = []
  const walk = (rel: string) => {
    for (const e of readdirSync(join(REPO, rel), { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const at = `${rel}/${e.name}`
      if (e.isDirectory()) { if (e.name !== 'node_modules' && e.name !== 'dist') walk(at) } else if (/\.(ts|tsx|js|mjs|json|md)$/.test(e.name)) out.push({ file: at, text: readFileSync(join(REPO, at), 'utf8') })
    }
  }
  for (const top of ['packages', 'games/openworld/ai/src/bench']) walk(top)
  return out
}

const patchJson = (types: TypeDef[]): string => `{\n "artifacts": [\n${types.map((type) => `  ${JSON.stringify({ kind: 'type', type })}`).join(',\n')}\n ]\n}\n`
const under = (id: string, root: string) => id === root || id.startsWith(`${root}/`)
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** The crop rules as the agent reads them: the file, how a crop is farmed in the check, and each check. */
export function cropMd(): string {
  return [
    '# Crop rules',
    '',
    'A crop of this game is data: a few types of the world\'s ontology that the world\'s own farming rules act on. You add one by writing those types to `out/crop.json`. You write no rule: sowing, watering, growing, harvesting and eating are the world\'s, and they read what your types say.',
    '',
    '## The file',
    '',
    '```json',
    '{',
    ' "artifacts": [',
    '  {"kind": "type", "type": {"id": "item/seed/example", "name": {"en": "Example Seeds", "zh": "..."}, "tags": ["..."], "props": {"...": "..."}}},',
    '  {"kind": "type", "type": {"id": "fixture/crop/example", "name": {"en": "example", "zh": "..."}}}',
    ' ]',
    '}',
    '```',
    '',
    `- Every artifact is \`{"kind": "type", "type": {...}}\`. Any other kind (a rule, a status) is refused. At most ${SEASON.maxTypes} artifacts.`,
    '- A type has an `id` (lowercase snake_case segments joined by `/`) and a `name` in both languages, `{"en": "...", "zh": "..."}`. It may have `tags` (a list of strings), `props` (an object), a `stage` (what it turns into, when, and what that waits for) and a `sprite` (a render key; nothing checks it).',
    '- A type inherits the tags and props of the type its id sits under (`fixture/crop/example/ripe` inherits from `fixture/crop/example`, which inherits from `fixture/crop`). Its parent must be a type of the world or another type of your file.',
    '- Your instruction names three ids: the seed, what the plant bears, and the plant. Every type of your file is one of those or sits under one of them. You may not redefine a type the world has.',
    '',
    '## The world',
    '',
    '`world.json` is the world as data: `ontology` (every type, terrain and status, with all their properties; `ontology.types` is keyed by type id) and `rules` (the world\'s rules, each with an `id`, a `doc` in words, the `host` it answers for and what it answers `on`). The farming rules have ids beginning `farm/`, and eating is `use/eat`. The world\'s other crops are in `ontology.types` (the types under `fixture/crop`, `item/seed` and what they bear), and `examples/` holds two of them written out in the form of your file. The crop you are asked for is not in the world.',
    '',
    '## How a crop is checked',
    '',
    `A program lays your types into the world and farms the crop as a player would, with the game\'s engine and the world\'s rules. A game hour is ${HOUR} ticks of the clock.`,
    '',
    '- `file`: `out/crop.json` is JSON of the shape above.',
    '- `loads`: every type is new to the world, is one of the crop\'s, sits under a type that exists, has both names, and every type it names (a prop whose key ends in `Type`, a stage\'s `into`) exists in the world or in your file.',
    `- \`sows\`: the seed is tagged \`plantable\`. A player standing below a cell of farmland and facing it, with the seed in hand, presses the use key: a growing plant of the crop (a type at or under the plant id, tagged \`growing\`) stands on the farmland, and the seed is used up.`,
    `- \`grows\`: left unwatered for ${SEASON.patience / HOUR} game hours, the plant stays as it is. Then, in a fresh field: the player uses \`${TOOLS.water}\` on the plant and the clock runs until the plant is another type (at most ${SEASON.patience / HOUR} game hours), and again, until the plant is no longer tagged \`growing\`. It must then be tagged \`ripe\`, after the number of waterings and within the game hours your instruction states.`,
    `- \`harvest\`: the player uses \`${TOOLS.sickle}\` on the ripe plant. What it bears and its seeds are counted wherever they lie: both counts are as your instruction states.`,
    '- `habit`: after the harvest the plant is gone, or it stands again as a growing plant that one more watering ripens and a second cut harvests, whichever your instruction states.',
    '- `food`: a player whose hunger is 1 eats one of what the crop bears (the key that uses what is held on oneself): it is used up, and hunger rises by the amount your instruction states.',
    '- `economy`: the `value` of what the crop bears, divided by the game hours the crop took to ripen, and the `value` of the seed, are within the ranges your instruction states.',
    '',
    'You can run these checks on your crop at any time (they are the whole grade: no reviewer follows):',
    '',
    '```sh',
    `cd ${IN_IMAGE} && npx tsx games/openworld/ai/src/bench/tracks/content.ts /app`,
    '```',
    '',
  ].join('\n')
}

const span = ([lo, hi]: [number, number], unit = '') => (lo === hi ? `exactly ${lo}${unit}` : `${lo} to ${hi}${unit}`)

/** What one split adds to the build: its tasks, its funnel, and what it measured and dropped. */
export interface Part { tasks: string[]; funnel: BuildReport['funnel']; notes: Record<string, unknown> }

/** The crop split: `room` is how many tasks may still be written, and `only`, where given, which (by task id). The funnel is of the whole world either way. */
export function buildCrops(o: BuildOptions, room: number, only?: string[]): Part {
  // the world as the grader gets it: plain data
  const onto = JSON.parse(JSON.stringify(buildOntology())) as Ontology
  const rules = JSON.parse(JSON.stringify(BASE_RULES)) as Rule[]
  const index = new OntologyIndex(onto)
  const dropped: Record<string, string> = {}
  const all: Crop[] = Object.keys(onto.types).filter((id) => /^fixture\/crop\/[^/]+$/.test(id)).flatMap((plant) => {
    const r = index.resolve(plant)
    const seed = r.props.seedType, produce = r.props.yieldType
    if (typeof seed !== 'string' || typeof produce !== 'string' || !onto.types[seed] || !onto.types[produce]) return []
    const ids = Object.keys(onto.types).filter((id) => under(id, plant) || under(id, seed) || under(id, produce))
    return [{ id: plant.split('/').pop()!, plant, seed, produce, types: ids.map((id) => onto.types[id]), world: { ontology: { ...onto, types: Object.fromEntries(Object.entries(onto.types).filter(([id]) => !ids.includes(id))) }, rules } }]
  })
  const food = all.filter((c) => { const ok = index.resolve(c.produce).tags.includes('edible'); if (!ok) dropped[c.id] = `what it bears (${c.produce}) is not eaten: a program has no use of it to check`; return ok })
  // the answer must not be in the world: its ids, its id as a word, and its names
  const words = (c: Crop) => [...new Set([c.id, ...c.types.flatMap((t) => [t.id, typeof t.name === 'object' ? t.name.zh : undefined])].filter((x): x is string => !!x))]
  const traces = (c: Crop, text: string) => words(c).filter((w) => (/^[a-z_]+$/.test(w) ? new RegExp(`(^|[^a-z])${escape(w)}([^a-z]|$)`, 'i').test(text) : text.includes(w)))
  const code = imageCode()
  const alone = food.filter((c) => {
    const t = traces(c, JSON.stringify(c.world))
    // in code a crop's word may be anything (a knife on a pumpkin): its type ids are the crop
    const named = code.find((f) => c.types.some((x) => f.text.includes(x.id)))
    if (t.length) dropped[c.id] = `the world's data names it elsewhere (${t.slice(0, 3).join(', ')})`
    else if (named) dropped[c.id] = `the code in the agent's image names its types (${named.file})`
    return !t.length && !named
  })

  // the season of each, on the authors' own types: what a task's numbers are measured from
  const open: CropBrief['worth'] = { perHour: [0, Infinity], seed: [0, Infinity] }
  const loose = (c: Crop): CropBrief => ({ split: 'crop', crop: c.id, name: { en: textOf(onto.types[c.produce].name) || c.id, zh: textOf(onto.types[c.produce].name, 'zh') || c.id }, seed: c.seed, produce: c.produce, plant: c.plant, perennial: false, waterings: [1, SEASON.stages], hours: [0, Infinity], harvest: { produce: [1, Infinity], seeds: [0, Infinity] }, food: [1, Infinity], worth: open, tools: TOOLS })
  const seen = alone.map((c) => ({ c, s: season(loose(c), c.world, c.types) }))
  const farmed = seen.filter(({ c, s }) => { const ok = s.ripe && s.eaten && !s.problem; if (!ok) dropped[c.id] = `the authors' crop does not farm as a crop does (${s.problem ?? 'it does not ripen, or is not eaten'})`; return ok })
  const value = (id: string) => Number(index.resolve(id).props.value)
  const total = (s: { hours: number[] }) => s.hours.reduce((a, b) => a + b, 0)
  const range = (xs: number[], digits = 2): [number, number] => { const k = 10 ** digits; return [Math.floor(Math.min(...xs) * k + 1e-9) / k, Math.ceil(Math.max(...xs) * k - 1e-9) / k] }
  const authors = {
    crops: farmed.length,
    waterings: range(farmed.map(({ s }) => s.hours.length), 0),
    hoursToRipen: range(farmed.map(({ s }) => total(s)), 0),
    produce: range(farmed.map(({ s }) => s.produce), 0),
    seeds: range(farmed.map(({ s }) => s.seeds), 0),
    hungerRestored: range(farmed.map(({ s }) => s.fed), 0),
    valuePerHour: range(farmed.map(({ c, s }) => value(c.produce) / total(s))),
    seedValue: range(farmed.map(({ c }) => value(c.seed))),
  }
  const briefOf = ({ c, s }: (typeof farmed)[number]): CropBrief => ({
    ...loose(c), perennial: !!s.after,
    waterings: [s.hours.length, s.hours.length],
    hours: [total(s) * (1 - SLACK.hours), total(s) * (1 + SLACK.hours)],
    harvest: { produce: authors.produce, seeds: authors.seeds },
    food: [Math.max(1, s.fed - SLACK.food), s.fed + SLACK.food],
    worth: { perHour: authors.valuePerHour, seed: authors.seedValue },
  })
  const good = farmed.filter((x) => { const bad = cropChecks(x.c.types, briefOf(x), x.c.world, x.s).checks.filter((k) => !k.ok); if (bad.length) dropped[x.c.id] = `refused itself: ${bad.map((k) => `${k.id}: ${k.observed}`).join('; ')}`.slice(0, 220); return !bad.length })
  const sign = (x: (typeof farmed)[number]) => `${x.s.after ? 'perennial' : 'annual'}, ${x.s.hours.join('+')} game hours`
  const kept: typeof farmed = []
  for (const x of good) { const twin = kept.find((k) => sign(k) === sign(x)); if (twin) dropped[x.c.id] = `the habit and pace of ${twin.c.id} (${sign(x)})`; else kept.push(x) }

  const doc = cropMd()
  const tasks: string[] = []
  for (const x of kept) {
    if (tasks.length >= room) break
    const { c, s } = x
    const card = briefOf(x)
    const id = `crop-${c.id.replace(/_/g, '-')}`
    if (only && !only.includes(id)) continue
    const worldJson = JSON.stringify(c.world) + '\n'
    // the examples: crops of another habit or pace (one that differs only in name would be the answer with the name changed)
    const shown = good.filter((k) => k.c !== c && sign(k) !== sign(x)).sort((a, b) => Number(!!a.s.after === !!s.after) - Number(!!b.s.after === !!s.after) || a.c.id.localeCompare(b.c.id)).slice(0, SHOWN)
    const environment: Record<string, string | Buffer> = { 'workspace/CROP.md': doc, 'workspace/world.json': worldJson, 'workspace/brief.json': JSON.stringify(card, null, 1) + '\n', 'workspace/out/.gitkeep': '' }
    for (const k of shown) environment[`workspace/examples/${k.c.id}.json`] = patchJson(k.c.types)
    const leaks = Object.entries(environment).filter(([f]) => f !== 'workspace/brief.json').flatMap(([f, body]) => traces(c, String(body)).map((w) => `${f}: ${w}`))
    if (leaks.length) throw new Error(`${c.id}: the workspace names the crop (${leaks.slice(0, 3).join('; ')})`)
    const zh = card.name.zh
    const instruction = [
      `# Add the crop: ${card.name.en}`,
      '',
      `The game needs a new crop, **${card.name.en}** (${zh}): a plant that is sown from a seed on farmland, grows when watered, and bears a food. Write its types to \`out/crop.json\`.`,
      '',
      `Read \`CROP.md\` for the file, how the world is given to you (\`world.json\`: every type and rule of the world, its other crops among them), and how a crop is farmed in the check. \`examples/\` holds two of the world's other crops in the form of your file. You write types only: the farming rules are the world's.`,
      '',
      '## What the crop must be',
      '',
      `- Its seed is the type \`${card.seed}\`, what it bears is the type \`${card.produce}\`, and the plant is the type \`${card.plant}\` with its stages under it. Every type of your file is one of these or sits under one of them, and has a name in English and in Chinese.`,
      `- Sown: the seed, used on farmland, leaves a growing plant of the crop there and is used up.`,
      `- Grown: unwatered, the plant waits. Watered at each stage as soon as it can be, it is ripe after ${span(card.waterings)} waterings and ${span(card.hours)} game hours in all.`,
      `- Harvested: a sickle on the ripe plant gives ${span(card.harvest.produce)} of \`${card.produce}\` and ${span(card.harvest.seeds)} of \`${card.seed}\`.`,
      card.perennial
        ? '- It bears again: after a harvest the plant stands as a growing plant, and one more watering ripens it for a second harvest of the same size.'
        : '- It bears once: after a harvest nothing of the plant is left on the farmland.',
      `- Eaten: one of \`${card.produce}\` restores ${span(card.food)} hunger and is used up.`,
      `- Priced as the world's crops are: the \`value\` of \`${card.produce}\` divided by the game hours the crop takes to ripen is ${span(card.worth.perHour)}, and the \`value\` of \`${card.seed}\` is ${span(card.worth.seed)} (the ranges over ${authors.crops} of the authors' food crops).`,
      '',
      '`brief.json` has the same numbers.',
      '',
      '## How it is checked',
      '',
      `A program lays your types into the world and farms the crop with the game's engine and the world's rules, step by step as \`CROP.md\` describes. There is no reviewer: the program's checks are the whole grade, and you can run them yourself: \`cd ${IN_IMAGE} && npx tsx games/openworld/ai/src/bench/tracks/content.ts /app\`.`,
      '',
    ].join('\n')
    const meta: TaskMeta = {
      id, track: 'content', system: 'farming', source: 'heldout', difficulty: s.after ? 'medium' : 'easy', commit: o.commit, tags: ['crop', s.after ? 'perennial' : 'annual', `${total(s)}h`],
      artifacts: ['/app/out'], agentTimeout: 1800, verifierTimeout: 600, network: 'no-network',
    }
    // the agent's image: the brief, the rules and the world's data; the grader (which loads the map split's PNG writer); not the game's content
    const dockerfile = [baseStage(o.commit), '', agentStage(['games/openworld/tools/src/art/png.ts'], 'COPY workspace/ /app/'), ''].join('\n')
    writeTask({
      meta, instruction, dockerfile, environment,
      solve: solveSh(['mkdir -p out', 'cp "${SOLUTION_DIR:-/solution}/crop.json" out/crop.json']),
      solution: { 'crop.json': patchJson(c.types) },
      // reference.json is for people: nothing is compared with it
      tests: { 'scorecard.json': JSON.stringify(card, null, 1) + '\n', 'reference.json': patchJson(c.types) },
    }, o.root)
    tasks.push(id)
  }
  return {
    tasks,
    funnel: [
      { stage: 'crop: crops of the world (a plant with stages that names its seed and what it bears)', n: all.length },
      { stage: 'crop: that bear a food, so a program can check the use of what is harvested', n: food.length },
      { stage: 'crop: that nothing else names, in the world\'s data or in the code the agent is given', n: alone.length },
      { stage: 'crop: whose own types pass every check, farmed by the world\'s rules', n: good.length },
      { stage: 'crop: of a habit and pace no crop already kept has (tasks)', n: kept.length },
    ],
    notes: { authors, tasks: Object.fromEntries(kept.map((x) => [x.c.id, sign(x)])), dropped },
  }
}
