// Content tasks, made from the game's own authored maps (docs/bench.md §4.3): each hand-made map of the world is
// taken out and becomes a task when (1) it is of a size the engine's map trial takes and holds enough to ask
// for, (2) the map itself, written as the agent is to write it, passes every program check, and (3) no map
// already kept is nearly the same (the game stamps its small houses from one shell: one of each stands for
// them). What is left of the candidates at each stage is the funnel. The agent is shown two other maps of the
// world, never one that is nearly the one asked for.
//
// The maps are not files in the repository: the world's generator makes them (`npm run gen:world` writes what
// `buildFord()` returns), so this calls the same function. The overworld and the backdrop of the continent are
// made by programs from data, not drawn by hand: they are not candidates.

import { RuleLibrary, buildSandbox, textOf, type Ontology, type RawChunk } from '@openworld/engine'
import { REGIONS, TERRAIN_CHARS, buildOntology } from '@openworld-game/content'
import { buildFord } from '../../../../tools/src/demo/world.ts'
import { IN_IMAGE, agentStage, baseStage, solveSh, writeTask, type TaskMeta } from '../task.ts'
import type { BuildOptions, BuildReport } from '../harness.ts'
import { toPng } from '../image.ts'
import { MAP, alike, cellsOf, contentRubric, objectsOf, programChecks, render, shapeProblem, type ContentScorecard, type MapBrief, type MapWorld, type Requirement } from '../tracks/content.ts'

/**
 * A usable size. The engine trials a map of at most 32 cells a side and 64 objects (creationMaps.ts), which
 * leaves out the villages and the wild country. Under 7 cells a side a map is one tent with no layout to judge,
 * and with fewer than 4 objects on its cells there is too little to ask for.
 */
const USABLE = { minSide: 7, maxSide: MAP.maxSide, minObjects: 4, maxObjects: MAP.maxObjects }
/** How far the agent's map may differ in each side from the authors' (and never past the engine's limits). */
const SLACK = 0.25
/** What is asked for at least: the object families of the map with the most objects, and its widest terrains. */
const ASKED = { objects: 5, terrains: 3, objectShare: 1 / 2, terrainShare: 1 / 3, terrainOver: 0.05 }
/** Maps of one size with this share of their cells the same terrain are nearly the same: one is a task, and neither is shown for the other. */
const LEAK = 0.75
const SHOWN = 2

/**
 * A map as the agent is to write it, from the authors' chunk: its terrain as it is, and each thing standing on
 * a cell as a type at a place. What a map draft does not carry is left out (the state of things and what is
 * inside them, the people, the heights, the links to other maps): the game's workshop takes maps in this form.
 */
export function draftOf(c: RawChunk): RawChunk {
  const m = c.map
  return {
    map: { id: m.id, name: m.name, kind: m.kind, ...(m.region && { region: m.region }), width: m.width, height: m.height, rows: [...m.rows], portals: [], ...(m.zone && { zone: m.zone }), ...(m.light && { light: m.light }), ...(m.music && { music: m.music }) },
    entities: c.entities.filter((e) => e.place.on === 'tile' && !/^(resident|tile)\//.test(e.type)).map((e) => ({ id: e.id, type: e.type, ...(e.name !== undefined && { name: e.name }), place: e.place })),
  }
}

/** A map file a person can read: a row of the map to a line, an object to a line. */
export function mapJson(c: RawChunk): string {
  const { rows, ...rest } = c.map
  const head = Object.entries(rest).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`)
  return ['{', ' "map": {', [...head, `  "rows": [\n${rows.map((r) => `   ${JSON.stringify(r)}`).join(',\n')}\n  ]`].join(',\n'), ' },', ` "entities": [\n${c.entities.map((e) => `  ${JSON.stringify(e)}`).join(',\n')}\n ]`, '}', ''].join('\n')
}

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60)
/** A type's family: the type down to its third part (`fixture/furniture/table` for `fixture/furniture/table/long`). */
const familyOf = (type: string) => type.split('/').slice(0, 3).join('/')
const rank = (type: string) => (type.startsWith('fixture/') ? 0 : type.startsWith('item/') ? 1 : 2)

/**
 * What a map is asked to hold at least, from the authors' own. The object families with the most objects (ties:
 * fixtures before items before creatures, then by id), each at half its count rounded down and at least one;
 * the terrains over a twentieth of the map (the void around an interior is no terrain to ask for), widest
 * first, each at a third of its cells rounded up. Minimums, so that many maps hold them.
 */
export function requirementsOf(c: RawChunk, onto: Ontology): Requirement[] {
  const families = [...new Set(c.entities.map((e) => familyOf(e.type)))].map((id) => ({ id, n: objectsOf(c, id) }))
  const objects = families.sort((a, b) => b.n - a.n || rank(a.id) - rank(b.id) || a.id.localeCompare(b.id)).slice(0, ASKED.objects)
    .map(({ id, n }): Requirement => ({ kind: 'object', id, name: textOf(onto.types[id]?.name) || id.split('/').pop()!, min: Math.max(1, Math.floor(n * ASKED.objectShare)) }))
  const area = c.map.width * c.map.height
  const terrains = [...new Set(Object.values(TERRAIN_CHARS))].filter((id) => id !== 'void').map((id) => ({ id, n: cellsOf(c, id, TERRAIN_CHARS) }))
    .filter((t) => t.n > area * ASKED.terrainOver).sort((a, b) => b.n - a.n || a.id.localeCompare(b.id)).slice(0, ASKED.terrains)
    .map(({ id, n }): Requirement => ({ kind: 'terrain', id, name: textOf(onto.terrains?.[id]?.name) || id, min: Math.ceil(n * ASKED.terrainShare) }))
  return [...objects, ...terrains]
}

const boundsOf = (n: number): [number, number] => [Math.max(MAP.minSide, Math.floor(n * (1 - SLACK))), Math.min(MAP.maxSide, Math.ceil(n * (1 + SLACK)))]
const briefOf = (c: RawChunk, onto: Ontology): MapBrief => ({ map: c.map.id, name: textOf(c.map.name), kind: c.map.kind, bounds: { width: boundsOf(c.map.width), height: boundsOf(c.map.height) }, requires: requirementsOf(c, onto) })
/** Nearly the same map: the same shell (and two maps of one name are one place to a reader, whatever their cells). */
const near = (a: RawChunk, b: RawChunk) => alike(a, b).terrain >= LEAK || textOf(a.map.name) === textOf(b.map.name)

const CHAR_OF = Object.fromEntries(Object.entries(TERRAIN_CHARS).map(([c, id]) => [id, c]))
const said = (r: Requirement) => (r.kind === 'object'
  ? `At least ${r.min} object${r.min > 1 ? 's' : ''} of type \`${r.id}\` (${r.name}): the type itself or any type under it.`
  : `At least ${r.min} cells of the terrain \`${r.id}\` (${r.name}, the character \`${CHAR_OF[r.id]}\`).`)

/** The map rules as the agent reads them: the file, the terrain characters, the trial, and what the judge looks for. */
export function mapMd(world: MapWorld): string {
  const onto = world.ontology
  // which terrains can be stood on is the engine's to say: each is laid in a row and asked
  const ids = Object.values(world.chars)
  const eng = buildSandbox({ terrain: [ids.map(() => 'grass'), ids], entities: [{ key: 'actor', type: 'actor/person/player', x: 0, y: 0 }], event: {} }, onto, new RuleLibrary([]))
  const here = eng.world.posOf(eng.world.player)!.map
  const walk = (k: number) => eng.world.walkable(here, k, 1, eng.world.player.id)
  return [
    '# Map rules',
    '',
    'A place of this game is a map: a grid of cells, each of one terrain, with objects standing on cells. You write one as a JSON file, `out/map.json`, in the form the game\'s own map workshop takes. `examples/` holds maps of this world in that form.',
    '',
    '## The file',
    '',
    '```json',
    '{',
    ' "map": {',
    '  "id": "the_map_id", "name": {"en": "Its name"}, "kind": "interior",',
    '  "width": 7, "height": 5,',
    '  "rows": ["XXXXXXX", "XfffffX", "XfffffX", "XfffffX", "XXXDXXX"],',
    '  "portals": [], "zone": "peaceful", "light": "indoor"',
    ' },',
    ' "entities": [',
    '  {"id": "the_map_id~1", "type": "fixture/furniture/bed", "place": {"on": "tile", "map": "the_map_id", "x": 1, "y": 1}}',
    ' ]',
    '}',
    '```',
    '',
    '- `map.id`, `map.kind`: strings. `map.name`: a string, or `{"en": "...", "zh": "..."}`.',
    '- `map.width`, `map.height`: whole numbers. `map.rows`: `height` strings of `width` characters, the top row first; each character is a terrain (the table below). `x` counts from 0 at the left, `y` from 0 at the top.',
    '- `map.portals`: leave it `[]`. The game links the map to the world itself: it enters at the first open cell (below) and puts the way back beside it.',
    '- Optional: `map.zone` (`peaceful` or `combat`), `map.light` (`outdoor`, `indoor` or `dark`), `map.music` (a string), `map.region` (a string).',
    '- `entities`: the objects. Each has a `type` from `objects.tsv` and a `place` `{"on": "tile", "map": <the map id>, "x": ..., "y": ...}` on a cell of the map. It may have an `id` and a `name`. It may not carry state of its own (`props`, `statuses`, `npc`, `held`, `contents`, `frozenBy`): a map places ordinary kinds of thing.',
    `- Limits of the game's map trial: each side ${MAP.minSide} to ${MAP.maxSide} cells, at most ${MAP.maxObjects} objects. Your task's instruction gives narrower bounds for the sides.`,
    '',
    '## Terrain characters',
    '',
    'Any character not in this table is refused. "Open" means the player can stand on a cell of it when nothing on the cell blocks.',
    '',
    '| character | terrain | name | open |',
    '|---|---|---|---|',
    ...Object.entries(world.chars).map(([c, id], k) => `| \`${c}\` | \`${id}\` | ${textOf(onto.terrains?.[id]?.name) || id} | ${walk(k) ? 'yes' : 'no'} |`),
    '',
    'The terrains named `ow_...` are the world map\'s, and `void` is the nothing outside a building\'s walls.',
    '',
    '## Objects',
    '',
    '`objects.tsv` lists every type that may be placed, one to a line: its id, its name, whether it blocks the cell it stands on (`blocks`), and, for the few that have them, its footprint in cells (width x depth: it covers that many cells across, centred on its own, and that many upward from its own) and how far a hand reaches it from (`reach`, in cells; 1 where nothing is given: from the next cell, diagonals included; 0: only from its own cell). A type that is not in the list is refused. `world.json` is the world\'s whole ontology (every type and terrain with all its properties) and the terrain characters, for when the short list is not enough.',
    '',
    '## What a program checks',
    '',
    '- `file`: `out/map.json` is JSON of the shape above.',
    '- `known`: every character of the rows is in the terrain table, and every object\'s type is in `objects.tsv`.',
    `- \`size\`: the sides are within the bounds of your instruction, and there are at most ${MAP.maxObjects} objects.`,
    '- `navigation`: the game\'s own trial of a new map passes. The trial installs the map and enters it at the first open cell in reading order (the top row first, each row from the left), not counting the outermost ring of cells. From there it walks in the four directions over every open cell it can get to. Solid terrain blocks, an object that blocks makes its cell closed, and so does a creature or a person. The trial passes when a second open cell can be walked to (the way back), and every object is on a walked cell or within reach of one. If the map has `bridge` cells, every open cell inside the outer ring and every bridge cell must be walked too.',
    '- `features`: every minimum your instruction states holds (objects of a type count with the types under it).',
    `- \`original\`: the map is not a copy of a map in \`examples/\` (a copy: the same size, ${Math.round(MAP.copyTerrain * 100)}% or more of the cells the same terrain, and half or more of the example's objects still in their cells).`,
    '',
    'You can run these checks on your map at any time:',
    '',
    '```sh',
    `cd ${IN_IMAGE} && npx tsx games/openworld/ai/src/bench/tracks/content.ts /app`,
    '```',
    '',
    '## What a reviewer looks for',
    '',
    'When every program check passes, a reviewer is shown a plan of your map (each cell a flat colour for its terrain, a mark on every object) beside a plan of the authors\' own map of the place, and answers:',
    '',
    '- place: the map reads as the place named in your instruction. It need not match the authors\' map, only be as believable.',
    '- layout: the layout is deliberate (rooms, paths, banks, clusters with clear shapes), not random scatter or noise.',
    '- placement: objects stand where they make sense (furniture inside rooms, things of one kind together), not strewn evenly or lined up to make up a number.',
    '- craft: the place is finished, about as rich as the authors\': closed edges (walls round an interior, natural borders outdoors), no large empty area without a purpose, no stray cells.',
    '',
  ].join('\n')
}

/** Every type that may be placed, for the agent to choose from: what the `known` check takes, with what the trial reads of each. */
export function objectsTsv(onto: Ontology): string {
  const eng = buildSandbox({ entities: [{ key: 'actor', type: 'actor/person/player', x: 2, y: 2 }], event: {} }, onto, new RuleLibrary([]))
  const lines = Object.keys(onto.types).filter((id) => !/^(resident|tile)(\/|$)/.test(id)).sort().map((id) => {
    const t = eng.world.onto.resolve(id)
    const blocks = t.solid || (t.tags.includes('agent') && !t.tags.includes('airborne'))
    const reach = typeof t.props.handsRange === 'number' ? String(t.props.handsRange) : ''
    return [id, textOf(onto.types[id].name) || id.split('/').pop()!, blocks ? 'yes' : 'no', t.footprint[0] * t.footprint[1] > 1 ? `${t.footprint[0]}x${t.footprint[1]}` : '', reach].join('\t')
  })
  return ['type\tname\tblocks\tfootprint\treach', ...lines, ''].join('\n')
}

export async function build(o: BuildOptions): Promise<BuildReport> {
  const onto = buildOntology()
  // the world as the grader gets it: plain data, from which it makes its own engine
  const worldJson = JSON.stringify({ chars: TERRAIN_CHARS, ontology: onto } satisfies MapWorld)
  const world = JSON.parse(worldJson) as MapWorld
  const booted = { world, eng: buildSandbox({ entities: [{ key: 'actor', type: 'actor/person/player', x: 2, y: 2 }], event: {} }, world.ontology, new RuleLibrary([])) }
  const authored = buildFord({ overworld: false }).chunks
  const nameOf = new Map(authored.map((c) => [c.map.id, textOf(c.map.name)]))
  const sized = authored.filter((c) => {
    const placed = draftOf(c).entities.length
    return Math.min(c.map.width, c.map.height) >= USABLE.minSide && Math.max(c.map.width, c.map.height) <= USABLE.maxSide && placed >= USABLE.minObjects && placed <= USABLE.maxObjects
  })
  // the authors' own map, as the agent is to write it, before the program: shown nothing, it copies nothing
  const passes = (d: RawChunk, shown: { name: string; raw: RawChunk }[]) => !shapeProblem(d) && programChecks(d, briefOf(d, onto), booted, shown).checks.every((c) => c.ok)
  const good = sized.map((c) => ({ source: c, draft: draftOf(c) })).filter((c) => passes(c.draft, []))
  const kept: typeof good = []
  for (const c of good) if (!kept.some((k) => near(k.draft, c.draft))) kept.push(c)
  const docs = { map: mapMd(world), objects: objectsTsv(world.ontology) }
  const tasks: string[] = []
  for (const { source, draft } of kept) {
    if (o.limit && tasks.length >= o.limit) break
    const m = draft.map
    const id = slug(m.id)
    const card = briefOf(draft, onto)
    const area = m.width * m.height
    // the examples: maps of the same kind first, then of the nearest size (the kept maps are none of them near this one)
    const shown = kept.filter((k) => k.draft !== draft && !near(k.draft, draft))
      .sort((a, b) => Number(b.draft.map.kind === m.kind) - Number(a.draft.map.kind === m.kind) || Math.abs(a.draft.map.width * a.draft.map.height - area) - Math.abs(b.draft.map.width * b.draft.map.height - area) || a.draft.map.id.localeCompare(b.draft.map.id))
      .slice(0, SHOWN).map((k) => ({ name: `${slug(k.draft.map.id)}.json`, raw: k.draft }))
    if (!passes(draft, shown)) throw new Error(`${m.id}: the authors' map is refused beside its examples (${programChecks(draft, card, booted, shown).checks.filter((c) => !c.ok).map((c) => `${c.id}: ${c.observed}`).join('; ')})`)
    const region = REGIONS.find((r) => r.id === m.region)
    const doors = [...new Set(source.map.portals.map((p) => nameOf.get(p.to)).filter((n): n is string => !!n && n !== card.name))].slice(0, 4)
    const what = [`kind \`${m.kind}\``, m.light && `lit \`${m.light}\``, m.zone && `a \`${m.zone}\` zone`, region && `in the region ${textOf(region.name)}`].filter(Boolean).join(', ')
    const [w, h] = [card.bounds.width, card.bounds.height]
    const instruction = [
      `# Build the map of: ${card.name}`,
      '',
      `The game needs the map of **${card.name}** (map id \`${m.id}\`; ${what}).${doors.length ? ` Its ways out lead to: ${doors.join(', ')}.` : ''}`,
      '',
      'Read `MAP.md` for the map file, the terrain characters, how the game tries a map out, and what a reviewer looks for. `objects.tsv` lists the kinds of object that may be placed. `examples/` holds two other maps of this world in the same form (they are other places, not this one). Write your map to `out/map.json`.',
      '',
      '## What the map must have',
      '',
      `- Size: ${w[0]} to ${w[1]} cells wide and ${h[0]} to ${h[1]} cells high, with at most ${MAP.maxObjects} objects.`,
      ...card.requires.map((r) => `- ${said(r)}`),
      '',
      'These are minimums (`brief.json` has the same numbers): the place should hold whatever else belongs in it.',
      '',
      '## How it is checked',
      '',
      `A program first holds the map to the rules of \`MAP.md\`: the file\'s shape, known terrain and objects, the size, the game\'s own trial of the map (it is walked from its entry, and every object must be reached), the minimums above, and that it is not a copy of an example. You can run those checks yourself: \`cd ${IN_IMAGE} && npx tsx games/openworld/ai/src/bench/tracks/content.ts /app\`. A reviewer then looks at a plan of your map beside the authors\' own map of the place, which you are not shown.`,
      '',
    ].join('\n')
    const environment: Record<string, string | Buffer> = {
      'workspace/MAP.md': docs.map, 'workspace/objects.tsv': docs.objects, 'workspace/world.json': worldJson + '\n',
      'workspace/brief.json': JSON.stringify(card, null, 1) + '\n', 'workspace/out/.gitkeep': '',
    }
    for (const s of shown) environment[`workspace/examples/${s.name}`] = mapJson(s.raw)
    const meta: TaskMeta = {
      id, track: 'content', system: m.kind, source: 'heldout', difficulty: area < 150 ? 'easy' : area < 600 ? 'medium' : 'hard', commit: o.commit, tags: ['map', m.kind, ...(m.region ? [m.region] : [])],
      artifacts: ['/app/out'], agentTimeout: 1800, verifierTimeout: 600, judge: true, network: 'no-network',
    }
    const scorecard: ContentScorecard = {
      ...card,
      brief: `A map of "${card.name}" (${what.replace(/`/g, '')}) for a 2D role-playing game, written as a grid of terrain cells with objects standing on cells. It was to be ${w[0]} to ${w[1]} cells wide and ${h[0]} to ${h[1]} high and to hold at least: ${card.requires.map((r) => `${r.min} x ${r.name} (${r.kind === 'object' ? 'objects' : 'cells'})`).join(', ')}.`,
      rubric: contentRubric(card.name, what.replace(/`/g, '')), pass: 1,
    }
    // the agent's image: the brief, the rules, the world's data and the examples; the grader and its PNG writer; not the game's content (where the answer is)
    const dockerfile = [baseStage(o.commit), '', agentStage(['games/openworld/tools/src/art/png.ts'], 'COPY workspace/ /app/'), ''].join('\n')
    writeTask({
      meta, instruction, dockerfile, environment,
      solve: solveSh(['mkdir -p out', 'cp "${SOLUTION_DIR:-/solution}/map.json" out/map.json']),
      solution: { 'map.json': mapJson(draft) },
      // reference.png is for people: the grader draws the authors' plan from reference.json, as it draws the submission's
      tests: { 'scorecard.json': JSON.stringify(scorecard, null, 1) + '\n', 'reference.json': mapJson(draft), 'reference.png': toPng(render(draft, world, Math.max(MAP.cell, Math.floor(384 / Math.max(m.width, m.height))))) },
    }, o.root)
    tasks.push(id)
  }
  return {
    track: 'content', tasks,
    funnel: [
      { stage: 'authored maps of the world (hand-made: not the overworld, not the backdrop)', n: authored.length },
      { stage: `of a usable size (each side ${USABLE.minSide} to ${USABLE.maxSide} cells, ${USABLE.minObjects} to ${USABLE.maxObjects} objects on its cells)`, n: sized.length },
      { stage: 'that pass every program check themselves', n: good.length },
      { stage: 'that are not nearly the same as one already kept (tasks)', n: kept.length },
    ],
  }
}
