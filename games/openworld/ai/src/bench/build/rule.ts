// Rule tasks, made from the world's own authored rules (docs/bench.md §4.1): a rule is taken out, and kept as a
// task when (1) a situation it answered then reaches an undefined leaf, (2) the rule changes the world there (not
// only says something), and (3) the rule itself, laid in as a patch, passes the verifier. What is left of the
// candidates at each stage is the funnel.
//
// The situations come from two sources. The coverage sweep lists what a player can do with a thing in hand (use,
// put, hands, take): its tasks come first and keep their ids. Play gives the rest: scripted players walk the whole
// game, every event the engine dispatches is watched, and the scene of each event an authored rule decided is
// kept. That reaches what no act names: a status running out, a clock's period, a thing stepped on, a line crossed.

import { cpSync, mkdtempSync, rmSync, writeFileSync, mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { BRANCHING_PARAMS, Game, RuleLibrary, TICKS_PER_HOUR, buildModSpec, buildRequest, buildSandbox, buildScenario, isDo, isRoot, ontologyWith, placePatch, replay, scenarioEvent, withArtifacts, type EntityInfo, type GameEvent, type Leaf, type MapChunk, type ModRequest, type Ontology, type Ref, type Rule, type Scenario, type Tree } from '@openworld/engine'
import { materializeWorld } from '@openworld/ai'
import { BASE_RULES, FORMS, STORY_RULES, buildOntology, decodeChunk, wildChunkFor } from '@openworld-game/content'
import { GENERIC_RULES, sweep, type Cell } from '../../../../tools/src/coverage.ts'
import { cellRequest } from '../../curriculum.ts'
import { IN_IMAGE, agentStage, baseStage, solveSh, writeTask, type TaskFiles, type TaskMeta } from '../task.ts'
import type { BuildOptions, BuildReport } from '../harness.ts'
import { grade, signature, type RuleCase, type RuleExpected } from '../tracks/rule.ts'

/** A leaf of one of the world's root rules, left undefined for a task: the branches (then, else) that lead to it. */
export interface Opened { rule: string; path: ('then' | 'else')[] }

/**
 * The rule taken out, and the situations stated (the first is the one the request is about): cells of the sweep,
 * or scenes kept from play, each with its event. `open`: the root rule's leaf that answered instead and is left
 * undefined (see `quiet`).
 */
export interface RuleSpec { cells?: Cell[]; scenes?: Scenario[]; open?: Opened; heldOut: string }

let ONTO: Ontology | undefined
const onto = () => (ONTO ??= buildOntology())

/** A rule with one leaf of its tree undefined, what the leaf did kept as the default: the world goes on as it did until a rule answers. */
function opened(r: Rule, path: Opened['path']): Rule {
  const go = (t: Tree, p: string[]): Tree => {
    if (!p.length) return { undefined: true, default: typeof t === 'object' && 'do' in t ? t.do : [] }
    const node = t as { if: unknown; then: Tree; else?: Tree }
    return { ...node, [p[0]]: go(node[p[0] as 'then' | 'else'] as Tree, p.slice(1)) } as Tree
  }
  return { ...r, tree: go(r.tree, path) }
}

const libWithout = (id?: string, open?: Opened) => new RuleLibrary([...BASE_RULES.filter((r) => r.id !== id).map((r) => (open && r.id === open.rule ? opened(r, open.path) : r)), ...STORY_RULES])

/** The request a scene's event raises under a library where it is undefined, built as the game builds one. */
function sceneRequest(sc: Scenario, lib: RuleLibrary, n: number): ModRequest | undefined {
  const eng = buildSandbox(sc, onto(), lib.clone())
  const ev = scenarioEvent(sc, eng)
  const res = eng.resolveEvent(ev)
  if (res.defined || !res.hole) return undefined
  // the scene kept, not a second snapshot of its sandbox: every replay of the task is of the same scene
  return { ...buildRequest(eng, ev, res, `req-play-${n}`), scenario: sc }
}

/** The world repository of a situation whose rule was taken out, written to `out`. */
export async function materialize(spec: RuleSpec, out: string): Promise<ModRequest> {
  const lib = libWithout(spec.heldOut, spec.open)
  const reqs = spec.scenes ? spec.scenes.map((sc, k) => sceneRequest(sc, lib, k + 1)) : (spec.cells ?? []).map((c) => cellRequest(c, onto(), lib))
  const req = reqs[0]
  if (!req) throw new Error(`${spec.heldOut}: its situation is not a hole without it`)
  const repo = await materializeWorld({ request: req, library: lib, ontology: ontologyWith(onto(), lib), base: onto(), spec: buildModSpec(onto(), lib), isolation: 'none' })
  cpSync(repo.dir, out, { recursive: true })
  await repo.dispose()
  // every stated case's scene, for the agent to read and replay (the first is request.json's own)
  mkdirSync(join(out, 'cases'), { recursive: true })
  reqs.forEach((r, k) => r && writeFileSync(join(out, 'cases', `${k + 1}.json`), JSON.stringify({ summary: r.summary, event: r.event, scenario: r.scenario }, null, 1) + '\n'))
  return req
}

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60)

// ---------------------------------------------------------------- the instruction

const CELL = /^sandbox:(-?\d+),(-?\d+),(-?\d+):(floor|soil|volume)$/

/** A case's scene as a replay builds it: its world, and the id each role of the event has there (the ids the outcome is listed by). */
function sceneOf(req: ModRequest, lib: RuleLibrary) {
  const eng = buildSandbox(req.scenario, onto(), lib)
  const ev = scenarioEvent(req.scenario, eng)
  const ids: Record<string, string | undefined> = { host: ev.host.e, ...Object.fromEntries(Object.entries(ev.roles).map(([k, r]) => [k, r?.e])) }
  return { w: eng.world, ids }
}
type Scene = ReturnType<typeof sceneOf>

/**
 * A signature in words: each id with what it is, as the scene has it. `idle`: what the scene does with a rule that
 * changes nothing in the hole; a line of it is the scene's own course, and is said to be.
 */
function said(sc: Scene, sig: string[], idle?: string[]): string[] {
  const line = (x: string) => x.replace(/^(.+?): /, (_, id: string) => {
    const type = sc.w.get(id)?.type
    return CELL.test(id) && type ? `the cell \`${id}\` (${type}): ` : type ? `\`${id}\` (${type}): ` : `${id}: `
  })
  const part = (tag: string) => sig.filter((x) => x.startsWith(`${tag} | `)).map((x) => `- ${line(x.slice(tag.length + 3))}${idle?.includes(x) ? ' (the scene\'s own course: so it is with a rule that changes nothing, too)' : ''}`)
  const now = part('now'), later = part('later')
  return [
    'One tick after the event:', ...(now.length ? now : ['- nothing has changed']),
    ...(JSON.stringify(now) === JSON.stringify(later) ? ['', 'Twenty ticks after the event the world is the same as at one tick.'] : ['', 'Twenty ticks after the event (against the scene before it):', ...(later.length ? later : ['- nothing differs from before the event'])]),
  ]
}

/** One who takes part in the event, by the id the case's scene gives it. */
const one = (sc: Scene, e?: EntityInfo): string => (e ? `${e.name} (\`${sc.ids[e.role] ?? e.id ?? e.role}\`, ${e.type}${e.statuses?.length ? `; status ${e.statuses.join(', ')}` : ''})` : 'nothing')

/** Who is in the event: the host and each role, once each. */
const cast = (req: ModRequest, sc: Scene): string => {
  const ps = [req.event.host, ...Object.values(req.event.roles)].filter((p): p is EntityInfo => !!p && !['story', 'world'].includes(p.role))
  const seen = new Set<string>()
  return ps.filter((p) => { const id = sc.ids[p.role] ?? p.id ?? p.role; return !seen.has(id) && !!seen.add(id) }).map((p) => `${p.role}: ${one(sc, p)}`).join('; ')
}

/** How two things touch, from the host's side (the `how` of a contact). */
const HOW: Record<string, (o: string) => string> = {
  on: (o) => `the host stands on ${o}`,
  under: (o) => `${o} stands on the host`,
  in: (o) => `the host is inside ${o}`,
  contains: (o) => `${o} is inside the host`,
  held: (o) => `the host is in the hand of ${o}`,
  holds: (o) => `${o} is in the host's hand`,
  'in-region': (o) => `the host stands in the region ${o}`,
  encloses: (o) => `${o} stands in the host, a region`,
}

/**
 * What the event is, in words: who the host is and what happened to it, from the request's own fields. A reader
 * who never saw the rule taken out learns here what kind of event the rule answers, and for whom.
 */
function eventWords(req: ModRequest, sc: Scene): string {
  const { kind, params: p, host, roles: r } = req.event
  const of = (e?: EntityInfo) => one(sc, e)
  const same = (a?: EntityInfo, b?: EntityInfo) => !!a && !!b && sc.ids[a.role] === sc.ids[b.role]
  const h = of(host)
  const by = r.actor ? `, given by ${of(r.actor)}` : ''
  if (kind.startsWith('act/')) return `An act, \`${p.verb ?? kind.slice(4)}\`: the one who acts is ${of(r.actor)}, ${r.instrument ? `the thing used is ${of(r.instrument)}` : 'with bare hands'}, the target is ${of(r.target)}. The host is ${r.instrument ? 'the thing used' : 'the one who acts'}.`
  if (kind.startsWith('impulse/')) {
    const from = r.source && !same(r.source, host) ? ` by ${of(r.source)}` : ''
    const chain = r.actor && !same(r.actor, r.source) ? `, in the chain of events an act of ${of(r.actor)} started${r.instrument && !same(r.instrument, r.source) && !same(r.instrument, host) ? ` with ${of(r.instrument)}` : ''}` : ''
    return `The host, ${h}, is sent the impulse \`${kind.slice(8)}\`${from}${chain}${r.item ? `; the thing it is about (item): ${same(r.item, host) ? 'the host itself' : of(r.item)}` : ''}${r.other ? `; the other side (other): ${of(r.other)}` : ''}.`
  }
  if (kind === 'time/timer') return `The status \`${p.status}\` ran out on the host, ${h}${by}. ${host?.statuses?.includes(String(p.status)) ? 'In play the clock had cleared it by then. A replayed scene sets its things up anew, and a thing of this type starts with the status: in the replay the host has it when the event comes, and it lasts' : 'The clock has already cleared it: the host no longer has the status when the event comes'}.`
  if (kind === 'time/period') return p.status !== undefined ? `The clock ticked for the host, ${h}, which has the status \`${p.status}\`${by}: one pulse of that status.` : `The world's period \`${p.name}\` came round for the host, ${h}.`
  if (kind === 'threshold/cross') return `The prop \`${p.prop ?? 'hp'}\` of the host, ${h}, came to the declared line \`${p.name}\`${p.way ? ` (on its way ${p.way})` : ''}.`
  if (kind.startsWith('threshold/')) return `The host, ${h}, ${kind === 'threshold/gain' ? 'gained' : 'lost'} the status \`${p.status}\`.`
  if (kind.startsWith('contact/')) return `The host, ${h}, and ${of(r.other)} ${{ begin: 'start touching', stay: 'go on touching', end: 'stop touching' }[kind.slice(8)] ?? 'touch'}: ${(HOW[String(p.how)] ?? ((o) => `how: ${p.how}, with ${o}`))(r.other?.name ?? 'the other')}.`
  if (kind === 'bump') return `The host, ${h}, stepped into ${of(r.other)}, which is solid.`
  return `${req.event.detail ?? req.summary}. The host is ${h}.`
}

const paramsOf = (req: ModRequest): string => { const ps = Object.entries(req.event.params ?? {}); return ps.length ? ` Params: ${ps.map(([k, v]) => `${k} \`${v}\``).join(', ')}.` : '' }

/** What MODSPEC.md says of an event kind (`contact/begin|stay|end` is one entry for three kinds). */
let SPEC: ReturnType<typeof buildModSpec> | undefined
function kindDoc(kind: string): string | undefined {
  const spec = (SPEC ??= buildModSpec(onto()))
  if (kind.startsWith('impulse/')) return spec.impulses[kind.slice(8)]
  const [fam, tail] = kind.split('/')
  return spec.events[kind] ?? Object.entries(spec.events).find(([k]) => k.startsWith(`${fam}/`) && k.slice(fam.length + 1).split('|').includes(tail))?.[1]
}

// ---------------------------------------------------------------- one task

/** How many learned rules one authored rule may become: one per host type it answered, the most different first. */
const PER_RULE = 3
/** A signature without its names and numbers: two host types whose outcomes differ only in those are one kind of task. */
const shape = (sig: string[]) => sig.map((x) => x.replace(/[a-z_]+(\/[a-z0-9_]+)+/g, 'T').replace(/-?\d+(\.\d+)?/g, 'N').replace(/^(\w+ \| )[^:]+:/, '$1E:')).sort().join('\n')
const family = (t: string) => t.split('#')[0].split('/').slice(0, 3).join('/')
/** The rule's own part of an outcome: what differs from the scene's own course (what it adds, and what it keeps from happening). */
const own = (f: Found): string[] => (f.idle ? [...f.sig.filter((x) => !f.idle!.includes(x)), ...f.idle.filter((x) => !f.sig.includes(x)).map((x) => `not ${x}`)] : f.sig)

/** A situation with the request it raises once the rule is out, and how the world changes in it under the rule. */
interface Found { req: ModRequest; sig: string[]; cell?: Cell; idle?: string[] }
interface Source { name: 'sweep' | 'play'; open?: Opened }
interface Made { files: TaskFiles; kind: string; system: string; shape: string }

/**
 * One task: the rule taken out, the scenes of one host type stated. Nothing when the reference does not pass as a
 * patch (the first scene; a later scene it does not pass is not stated).
 */
async function makeTask(o: BuildOptions, ruleId: string, authored: Rule, found: Found[], id: string, full: RuleLibrary, src: Source): Promise<Made | undefined> {
  const specOf = (fs: Found[]): RuleSpec => (src.name === 'sweep' ? { cells: fs.map((f) => f.cell!), heldOut: ruleId } : { scenes: fs.map((f) => f.req.scenario), ...(src.open && { open: src.open }), heldOut: ruleId })
  const reference = JSON.stringify({ ...authored, id: 'patch/reference' }, null, 2) + '\n'
  // the reference, laid in as a patch, must pass each case; a case it does not pass is not stated
  const tmp = mkdtempSync(join(tmpdir(), 'owb-rule-'))
  const work = join(tmp, 'work'), tests = join(tmp, 'tests')
  let cases: RuleCase[] = []
  let kept: number[] = []
  try {
    await materialize(specOf(found.slice(0, 1)), work)
    mkdirSync(join(work, 'rules', 'patch'), { recursive: true })
    writeFileSync(join(work, 'rules', 'patch', 'reference.json'), reference)
    mkdirSync(tests)
    const all = found.map((f, k) => ({ k, c: { id: String(k + 1), said: f.req.summary, scenario: f.req.scenario, signature: f.sig } as RuleCase })).filter((x) => x.c.signature.length)
    writeFileSync(join(tests, 'expected.json'), JSON.stringify({ heldOut: ruleId, cases: all.map((x) => x.c) } satisfies RuleExpected))
    const g = await grade({ tests, work })
    const ok = (check: string) => g.checks.find((c) => c.id === check)?.ok === true
    if (ok('submitted') && ok('validator') && ok('answers') && ok('outcome:1')) {
      const pass = all.filter((x) => ok(`outcome:${x.c.id}`))
      kept = pass.map((x) => x.k)
      cases = pass.map((x, n) => ({ ...x.c, id: String(n + 1) }))
    } else if (process.env.BENCH_DEBUG) console.log(`  ${ruleId}: ${g.checks.filter((c) => !c.ok).map((c) => `${c.id}: ${c.observed}`).join(' | ')}`)
  } catch (err) {
    if (process.env.BENCH_DEBUG) console.log(`  ${ruleId}: ${(err as Error).message}`)
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
  if (!cases.length) return undefined
  const size = JSON.stringify(authored.tree).length
  const stated = kept.map((k) => found[k])
  const first = stated[0].req
  const kind = first.event.kind
  const system = ruleId.split('/')[0]
  const meta: TaskMeta = {
    id, track: 'rule', system, source: 'heldout', difficulty: size < 500 ? 'easy' : size < 1500 ? 'medium' : 'hard', commit: o.commit,
    tags: ['spec', kind, (first.event.host?.type ?? 'none').split('/').slice(0, 2).join('/'), src.name],
    artifacts: ['/app/rules/patch', '/app/types', '/app/statuses'], agentTimeout: 900, verifierTimeout: 300, network: 'no-network',
  }
  const doc = kindDoc(kind)
  const scenes = stated.map((f) => sceneOf(f.req, full))
  // a status pulses again within a replay; a declared period (a morning) comes by its own beat, mostly not within twenty ticks
  const clock = kind !== 'time/period' ? '' : stated.some((f) => f.req.event.params.status !== undefined)
    ? ', and the clock goes on: the status pulses again within the twenty ticks (every 5 ticks, or at the pace the status sets), and your rule answers each pulse'
    : ", and the world's periods keep their own beat: your rule answers this one again only if it comes round again within the twenty ticks"
  const cells = cases.some((c) => c.signature.some((x) => /^\w+ \| sandbox:/.test(x)))
  const instruction = [
    `# ${first.summary}`,
    '',
    'The repository in `/app` is a rule-based game world: every mechanic is a rule in `rules/` (JSON), `MODSPEC.md` documents the rule format, and `ontology/` lists the types, statuses, terrains and elements a rule may use. An event of this world reaches an outcome that no rule defines. `ISSUE.md` describes it, `request.json` holds the full request with the scene the event happened in, and `cases/` holds the scene and the event of each case below.',
    '',
    'Write the rule that gives this outcome, as one or more JSON files under `rules/patch/` (and, only if the rule needs them, new types under `types/` or statuses under `statuses/`). Do not change any other file. `node validate.mjs` runs the world\'s validator on what you added.',
    '',
    '## The event',
    '',
    `Every case below is an event of the kind \`${kind}\` whose host is of the type \`${first.event.host?.type}\`: your rule is that type's answer to that kind of event.${doc ? ` \`MODSPEC.md\` on the kind: ${doc}` : ''}`,
    ...(src.name === 'play' ? ['', `The scenes were taken from the game as it was played: each is the 7 by 7 cells around the host at the moment of the event, with everything that stood there.${src.open ? ` The world's general rule \`rules/${src.open.rule}.json\` leaves this case undefined, and until a rule answers, its default runs, which changes nothing in these scenes.` : ''}`] : []),
    '',
    '## The outcome your rule must give',
    '',
    'Your rule is held to the validator and then replayed in each case below. The world must change exactly as listed, and in no other way. What the rule says or shows (log lines, sounds, visual effects) is yours to choose and is not compared.',
    '',
    `A replay builds the case's scene, sends the event once, and runs the world for twenty ticks with all its rules. The scene is compared with itself before the event at one tick and at twenty.${src.name === 'play' ? ` Every status of a replayed scene lasts (none runs out by itself)${clock}. A line marked as the scene's own course is not your rule's doing, and is compared all the same.` : ''}${cells ? ' A cell of the ground is named `sandbox:x,y,z:space`: column x and row y of the case\'s `terrain` rows (both from 0), storey z, and the space of the cell it fills (floor, soil or volume).' : ''}`,
    '',
    ...cases.flatMap((c, n) => [`### Case ${c.id} (\`cases/${c.id}.json\`${n === 0 ? ', the scene of `request.json`' : ''})`, '', `${c.said}.`, '', `${eventWords(stated[n].req, scenes[n])}${paramsOf(stated[n].req)}`, '', `In the event: ${cast(stated[n].req, scenes[n])}. The scene holds ${stated[n].req.scenario.entities.length} thing(s) in all, each named in the case file by its \`key\`.`, '', ...said(scenes[n], c.signature, stated[n].idle), '']),
  ].join('\n')
  const dockerfile = [
    baseStage(o.commit),
    'COPY spec.json /tmp/env/spec.json',
    `RUN cd ${IN_IMAGE} && npx tsx games/openworld/ai/src/bench/cli.ts workspace --track rule --env /tmp/env --out /app`,
    '',
    // the agent's image: the world repository and the engine, without the game's content (where the answer is)
    agentStage([], 'COPY --from=source /app /app'),
    '',
  ].join('\n')
  return {
    kind, system, shape: shape(own(stated[0])),
    files: {
      meta, instruction, dockerfile,
      environment: { 'spec.json': JSON.stringify(specOf(stated), null, 1) + '\n' },
      solve: solveSh(['mkdir -p rules/patch', 'cp "${SOLUTION_DIR:-/solution}/reference.json" rules/patch/reference.json']),
      solution: { 'reference.json': reference },
      tests: { 'expected.json': JSON.stringify({ heldOut: ruleId, cases } satisfies RuleExpected, null, 1) + '\n' },
    },
  }
}

// ---------------------------------------------------------------- the second source: events of play

/** Play as bounded as a build can afford: this many scripted players, each for this many game hours. */
export const PLAY: Bounds = { seeds: [1, 2, 3, 4, 5, 6], hours: 12 }
export interface Bounds { seeds: number[]; hours: number }
/** Scenes kept of one rule on one host type, each of a class of its own (the event's branching params, its roles' types, the host's statuses). */
const KEEP = 6
/** The most tasks of one event family in one system, both sources counted: no one mechanic takes the track over. */
export const PER_MECHANIC = 4
/** The most a scene may change by itself (with a rule that only says something) and still be stated: past it the rule's own doing is lost in the list. */
const OWN_COURSE = 4
/** A change that is the engine's own bookkeeping of an effect, not the effect. */
const MARKER = /: restocked = /
/** The dice a scene is replayed under besides the sandbox's own: its outcome must be the same under each. */
const DICE = [7, 99991]
/** The event families the sweep reaches: among equals, a play task of another family comes first. */
const SWEPT = ['act', 'impulse']
/** What a rule may do without changing the world: say, show. */
const SAID = new Set(['log', 'say', 'vfx', 'emote'])

/**
 * A root rule's leaf that only says something, or grows what has a stage: the world's "no change unless the host
 * says". Time passing, a touch, a line crossed, an act seen are never undefined in this world: their root rules end
 * in such a leaf, so taking an authored rule out leaves no hole, only silence. For a task that leaf is left
 * undefined with what it did as the default (`opened`): the world goes on as before, and the host's type may now
 * answer. A root leaf that does more (a blow, a burn) is an answer of the world's own, and is never opened.
 */
const quiet = (leaf: Leaf | undefined): boolean => !!leaf && isDo(leaf) && leaf.do.every((e) => SAID.has(e.op) || e.op === 'grow')

function pathTo(t: Tree, leaf: Leaf): Opened['path'] | undefined {
  if (t === leaf) return []
  if (typeof t !== 'object' || !('if' in t)) return undefined
  const a = pathTo(t.then, leaf)
  if (a) return ['then', ...a]
  const b = t.else === undefined ? undefined : pathTo(t.else, leaf)
  return b && ['else', ...b]
}

interface Capture { rule: string; host: string; kind: string; cls: string; scenario: Scenario }
interface Played { events: number; decided: number; groups: Map<string, Capture[]> }

/**
 * The game played by scripted explorers, the explorer of tools/src/eval/play.ts (a script, so its bot is written
 * out again here, step for step: they walk, travel between maps, use what they carry on what is about them, lay
 * hands on things, put down and take up). Every event the engine dispatches is watched: when an authored rule
 * decides one (not a root rule, not a generic answer), its scene is kept.
 */
async function play({ seeds, hours }: Bounds): Promise<Played> {
  // the whole game's maps and people: loaded only when the build comes to this source
  const { buildFord } = await import('../../../../tools/src/demo/world.ts')
  const world = buildFord()
  const raw = new Map([...world.chunks, ...world.backdrop].map((c) => [c.map.id, c]))
  const played = world.chunks.map((c) => c.map.id).filter((id) => !['tutorial', 'offstage', 'overworld'].includes(id) && !id.startsWith('haven'))
  const places = world.backdrop.map((c) => c.map.id)
  const forms = new Set(FORMS.map((f) => f.id))
  const carry = [...world.chunks, ...world.backdrop].flatMap((c) => c.entities.filter((e) => e.type.startsWith('item/')).map((e) => e.type)).filter((t) => forms.has(t))
  const authored = new Set(BASE_RULES.filter((r) => !isRoot(r) && !GENERIC_RULES[r.id]).map((r) => r.id))
  const out: Played = { events: 0, decided: 0, groups: new Map() }
  for (const seed of seeds) {
    let s = seed
    const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647
    const pick = <T,>(xs: T[]): T => xs[Math.floor(rnd() * xs.length)]
    const game = Game.create(world.index, onto(), libWithout())
    game.keepMaps = 8
    const eng = game.engine
    const w = eng.world
    // the event watched last, until the game's own trace says which rule decided it
    let pending: { ev: GameEvent; c: Capture } | undefined
    const settle = () => {
      const t = eng.trace[eng.trace.length - 1]
      if (pending && t && t.ev === pending.ev && t.defined && t.rule === pending.c.rule) {
        const k = `${pending.c.rule}|${pending.c.host}`
        out.groups.set(k, [...(out.groups.get(k) ?? []), pending.c])
      }
      pending = undefined
    }
    eng.onDispatch = (ev) => {
      settle()
      out.events++
      const host = w.get(ev.host.e)
      if (!host || host.place.on === 'none' || host.place.on === 'resident') return
      // a dry run, to know whether the scene is worth keeping: the dice are put back, so play goes as it would
      const dice = w.state.rng
      const res = eng.resolveEvent(ev)
      w.state.rng = dice
      const r = res.rule
      if (!r || !res.defined || !authored.has(r.id)) return
      out.decided++
      const had = out.groups.get(`${r.id}|${host.type}`) ?? []
      if (had.length >= KEEP) return
      const type = (x?: Ref) => (x && w.get(x.e)?.type) || '-'
      const cls = [ev.kind, BRANCHING_PARAMS.map((p) => ev.params?.[p] ?? '').join(','), Object.entries(ev.roles).map(([n, x]) => `${n}:${type(x)}`).join(','), Object.keys(host.statuses ?? {}).sort().join(',')].join('|')
      if (had.some((c) => c.cls === cls)) return
      try {
        pending = { ev, c: { rule: r.id, host: host.type, kind: ev.kind, cls, scenario: JSON.parse(JSON.stringify(buildScenario(eng, ev))) as Scenario } }
      } catch {
        // a scene that cannot be snapshot is no situation
      }
    }
    const chunkOf = (id: string): MapChunk => {
      const file = raw.get(id)
      if (file) return decodeChunk(structuredClone(file))
      if (!w.map('overworld')) game.loadChunk(chunkOf('overworld'))
      return wildChunkFor(w, id)!
    }
    const arrive = (id: string) => {
      if (!w.map(id)) game.loadChunk(chunkOf(id))
      for (const n of game.neededMaps()) game.loadChunk(chunkOf(n))
    }
    arrive(w.state.spawn.map)
    eng.author(() => {
      eng.quests.put('descent', 'done')
      w.setFact('seen.arrival', true)
    })
    const travel = () => {
      const to = rnd() < 0.5 ? pick(played) : pick(places)
      arrive(to)
      const m = w.map(to)!
      for (let k = 0; k < 200; k++) {
        const x = Math.floor(rnd() * m.width), y = Math.floor(rnd() * m.height)
        if (w.fits(w.player, to, x, y)) {
          eng.author(() => eng.teleport(w.player, { map: to, x, y }))
          break
        }
      }
      game.trim()
    }
    travel()
    const bag = Array.from({ length: 10 }, () => pick(carry))
    let made = 0
    for (let h = 0; h < hours; h++) {
      if (h % 2 === 0 && h) travel()
      for (let k = 0; k < 2; k++) bag[Math.floor(rnd() * bag.length)] = pick(carry)
      for (let t = 0; t < TICKS_PER_HOUR; t++) {
        if (t % 10 === 0 && rnd() < 0.6) eng.movePlayer(pick(['up', 'down', 'left', 'right'] as const), true)
        if (t % 30 === 15 && !w.state.question) {
          const here = w.posOf(w.player)
          if (here) {
            // what is about: things within two steps, else the ground before one
            const near = w.entitiesOnMap(here.map).filter((e) => e.id !== w.player.id && e.place.on === 'tile' && Math.abs(e.place.x - here.x) + Math.abs(e.place.y - here.y) <= 2)
            const target: Ref = near.length && rnd() < 0.8 ? { e: pick(near).id } : w.cellRef(here.map, here.x, Math.max(0, here.y - 1))
            const r = rnd()
            try {
              if (r < 0.7) {
                // something carried, used on it
                const id = `carry.${made++}`
                eng.author(() => w.add({ id, type: pick(bag), place: { on: 'hand', holder: w.player.id } }))
                eng.act('use', w.player.id, target, { instrument: { e: id } })
                const held = w.get(id)
                if (held && held.place.on === 'hand') eng.author(() => w.destroy(held))
              } else if (r < 0.85) eng.act('hands', w.player.id, target)
              else if (r < 0.93) eng.act('take', w.player.id, target)
              else {
                const id = `carry.${made++}`
                eng.author(() => w.add({ id, type: pick(bag), place: { on: 'hand', holder: w.player.id } }))
                eng.act('put', w.player.id, target, { instrument: { e: id } })
              }
            } catch {
              // an act the world refuses (out of reach, nothing there) is no situation
            }
          }
        }
        // a scene the story plays runs on as the headless playtest runs it: the explorer is not held in it
        if (w.scene) eng.story.advance()
        eng.tick()
        for (const n of game.neededMaps()) arrive(n)
      }
    }
    settle()
    eng.onDispatch = undefined
  }
  return out
}

/** Why a kept situation is not a candidate, or the candidate: its scenes, each with its request and its outcome. */
type Sifted = { open?: Opened } & ({ stage: 'hole' | 'faithful' | 'changes' | 'steady'; why: string } | { scenes: Found[] })

/**
 * One rule on one host type, through the stages a play situation must pass before it is laid in as a patch: the
 * event is undefined without the rule (as the world is, or with the quiet root leaf that answered instead left
 * open), the replay in a sandbox is the play it was taken from (the same rule decides, twice the same outcome), the
 * rule changes the world there (against a rule in the same hole that only says something), and the outcome is the
 * rule's to give: the scene changes little by itself, and nothing hangs on the dice.
 */
function sift(ruleId: string, host: string, caps: Capture[], full: RuleLibrary): Sifted {
  let open: Opened | undefined
  let lib0 = libWithout(ruleId)
  let why = 'no rule at all answers it then'
  let hole = false
  for (const c of caps) {
    const eng = buildSandbox(c.scenario, onto(), lib0)
    const res = eng.resolveEvent(scenarioEvent(c.scenario, eng))
    if (!res.defined && res.hole) { hole = true; break }
    if (!res.defined || !res.rule) continue
    const path = isRoot(res.rule) && res.leaf && quiet(res.leaf) ? pathTo(res.rule.tree, res.leaf) : undefined
    if (path) { open = { rule: res.rule.id, path }; lib0 = libWithout(ruleId, open); hole = true; break }
    why = `${res.rule.id} answers it then`
  }
  if (!hole) return { stage: 'hole', why }
  const holes = caps.flatMap((c, k) => { try { const req = sceneRequest(c.scenario, lib0, k + 1); return req ? [{ c, req }] : [] } catch { return [] } })
  if (!holes.length) return { stage: 'hole', why }
  const faithful = holes.flatMap(({ c, req }) => {
    try {
      const r = replay(c.scenario, onto(), full).resolution
      if (!r.defined || r.rule?.id !== ruleId) { why = `in the sandbox ${r.rule?.id ?? 'nothing'} decides`; return [] }
      const sig = signature(c.scenario, onto(), full)
      if (JSON.stringify(signature(c.scenario, onto(), full)) !== JSON.stringify(sig)) { why = 'two replays differ'; return [] }
      return [{ c, req, sig }]
    } catch (err) { why = (err as Error).message.slice(0, 120); return [] }
  })
  if (!faithful.length) return { open, stage: 'faithful', why }
  const changing = faithful.flatMap(({ c, req, sig }) => {
    try {
      // a rule in the same hole that only says something: what the scene does by itself
      const silent: Rule = { id: 'patch/silent', host: { type: host }, on: req.event.kind, tree: { do: [{ op: 'log', text: { en: 'Nothing much happens.', zh: '没什么事发生。' } }] } }
      const patch = placePatch({ artifacts: [{ kind: 'rule', rule: silent }] }, req, { ontology: ontologyWith(onto(), lib0), library: lib0 }).patch
      const patched = withArtifacts(lib0, patch)
      const idle = signature(c.scenario, ontologyWith(onto(), patched), patched)
      if (JSON.stringify(idle) === JSON.stringify(sig)) { why = 'the world changes as it does with a rule that only says something'; return [] }
      // the root leaf left open must have done nothing here: else it was an answer, not silence
      if (open && JSON.stringify(signature(c.scenario, onto(), lib0)) !== JSON.stringify(idle)) { why = `${open.rule} changes the world here by itself`; return [] }
      // a larder with nothing to restock keeps only the day's marker: a rule that sets the marker and restocks nothing
      // would pass, so such a scene holds no rule to the restocking
      if (sig.filter((l) => !idle.includes(l)).every((l) => MARKER.test(l))) { why = 'the scene shows only the marker a restock leaves'; return [] }
      return [{ c, req, sig, idle }]
    } catch (err) { why = (err as Error).message.slice(0, 120); return [] }
  })
  if (!changing.length) return { open, stage: 'changes', why }
  const calm = changing.filter(({ idle }) => idle.length <= OWN_COURSE)
  const steady = calm.filter(({ c, sig }) => DICE.every((d) => JSON.stringify(signature(c.scenario, onto(), full, d)) === JSON.stringify(sig)))
  if (!steady.length) return { open, stage: 'steady', why: calm.length ? 'the outcome differs under other dice' : `the scene changes in more than ${OWN_COURSE} ways by itself` }
  // the plainest scenes first: the least of the scene's own course, the fewest things
  const order = steady.map((x, k) => ({ x, k })).sort((a, b) => a.x.idle.length - b.x.idle.length || a.x.c.scenario.entities.length - b.x.c.scenario.entities.length || a.k - b.k).map(({ x }) => x)
  // of those, one of each outcome before a second of any: three scenes that say three things hold a rule to more
  const told = new Set<string>()
  const fresh = order.filter((x) => { const k = shape(own(x)); return !told.has(k) && !!told.add(k) })
  const picked = [...fresh, ...order.filter((x) => !fresh.includes(x))].slice(0, 3)
  return { open, scenes: picked.map(({ req, sig, idle }) => ({ req, sig, idle })) }
}

// ---------------------------------------------------------------- the build

export async function build(o: BuildOptions): Promise<BuildReport> {
  const t0 = Date.now()
  const secs = () => Math.round((Date.now() - t0) / 1000)
  const cells = sweep(onto()).cells
  const byRule = new Map<string, Cell[]>()
  const base = new Set(BASE_RULES.map((r) => r.id))
  for (const c of cells) if (c.outcome === 'specific' && c.rule && !GENERIC_RULES[c.rule] && base.has(c.rule)) byRule.set(c.rule, [...(byRule.get(c.rule) ?? []), c])
  console.log(`swept ${cells.length} cells in ${secs()} s; ${byRule.size} authored rules answer a situation specifically`)
  const full = libWithout()
  const stage = { candidates: byRule.size, hole: 0, changes: 0, verified: 0 }
  const tasks: string[] = []
  const state: Built = { ...fresh(), tasks }
  const enough = () => !!o.limit && tasks.length >= o.limit
  for (const [ruleId, cs] of byRule) {
    if (enough()) break
    const authored = BASE_RULES.find((r) => r.id === ruleId) as Rule
    const lib0 = libWithout(ruleId)
    // the situations it answered that are holes without it: one cell of each pairing of what is held and what it is used on,
    // then by the type that hosts the request (a learned rule is one type's own, so each host type is a task of its own)
    const pairs = new Map<string, Cell>()
    for (const c of cs) { const k = `${c.verb}|${family(c.hand)}|${family(c.target)}`; if (!pairs.has(k)) pairs.set(k, c); if (pairs.size >= 40) break }
    const byHost = new Map<string, { cell: Cell; req: ModRequest }[]>()
    for (const cell of [...pairs.values(), ...cs.slice(0, 12)]) {
      let req: ModRequest | undefined
      try { req = cellRequest(cell, onto(), lib0) ?? undefined } catch { req = undefined }
      const host = req?.event.host?.type
      if (!req || !host) continue
      const had = byHost.get(host) ?? []
      // another case is another scene (two cells may ask the same thing)
      if (had.length < 3 && !had.some((f) => JSON.stringify(f.req.scenario) === JSON.stringify(req!.scenario))) byHost.set(host, [...had, { cell, req }])
    }
    if (!byHost.size) continue
    stage.hole++
    let changed = false, made = 0
    for (const [host, cellsOf] of byHost) {
      if (made >= PER_RULE || enough()) break
      const found: Found[] = cellsOf.map((f) => ({ ...f, sig: (() => { try { return signature(f.req.scenario, onto(), full) } catch { return [] as string[] } })() }))
      if (!found[0].sig.length) continue
      changed = true
      // a second host type is kept when its outcome is of another shape, not the first one's with other names
      if (state.shapes.get(ruleId)?.has(shape(found[0].sig))) continue
      const id = made === 0 ? slug(ruleId) : `${slug(ruleId)}--${slug(host.split('/').slice(-2).join('-'))}`
      const task = await makeTask(o, ruleId, authored, found, id, full, { name: 'sweep' })
      if (task) {
        keep(state, o, ruleId, host, task)
        made++
        console.log(`[${tasks.length}] ${ruleId} on ${host}: ${found.length} scene(s), ${found[0].sig.length} change(s) (${secs()} s)`)
      }
    }
    if (changed) stage.changes++
    if (made) stage.verified++
  }
  const swept = tasks.length
  // the sweep's tasks come first: a build cut short (a test's `limit`) does not play the game before it has to
  const played = enough() ? undefined : await buildPlay(o, state, full, PLAY)
  return {
    track: 'rule', tasks,
    funnel: [
      { stage: 'sweep: authored rules that answer a situation specifically', n: stage.candidates },
      { stage: 'sweep: whose situation is a hole without them', n: stage.hole },
      { stage: 'sweep: that change the world there', n: stage.changes },
      { stage: 'sweep: that pass the verifier as a patch', n: stage.verified },
      { stage: `sweep: tasks, one per host type whose outcome has a shape of its own, at most ${PER_RULE} per rule`, n: swept },
      ...(played?.funnel ?? []),
      { stage: 'tasks, both sources', n: tasks.length },
    ],
    ...(played && { notes: played.notes }),
  }
}

/** What a build has made so far: the next task is held against it (a rule's shapes and host types, the mechanics' counts). */
interface Built {
  tasks: string[]
  shapes: Map<string, Set<string>>
  hosts: Map<string, Set<string>>
  mechanics: Map<string, number>
  families: Map<string, number>
  systems: Map<string, number>
}
const fresh = (): Built => ({ tasks: [], shapes: new Map(), hosts: new Map(), mechanics: new Map(), families: new Map(), systems: new Map() })
const kin = (kind: string) => kind.split('/')[0]
const up = (m: Map<string, number>, k: string) => m.set(k, (m.get(k) ?? 0) + 1)

function keep(b: Built, o: BuildOptions, ruleId: string, host: string, t: Made): void {
  writeTask(t.files, o.root)
  b.tasks.push(t.files.meta.id)
  b.shapes.set(ruleId, (b.shapes.get(ruleId) ?? new Set()).add(t.shape))
  b.hosts.set(ruleId, (b.hosts.get(ruleId) ?? new Set()).add(host))
  up(b.mechanics, `${kin(t.kind)}|${t.system}`)
  up(b.families, kin(t.kind))
  up(b.systems, t.system)
}

/**
 * The tasks of the second source, after those already built (`b`): the game is played, the situations sifted, and
 * each candidate laid in as a patch, the event families and systems the track has least of first. A rule's host
 * type the sweep gave keeps its sweep task. `limit` counts the tasks of the whole build.
 */
export async function buildPlay(o: BuildOptions, b: Built = fresh(), full: RuleLibrary = libWithout(), bounds: Bounds = PLAY): Promise<{ funnel: BuildReport['funnel']; notes: Record<string, unknown>; tasks: string[] }> {
  const t0 = Date.now()
  const secs = () => Math.round((Date.now() - t0) / 1000)
  const first = b.tasks.length
  const done = () => !!o.limit && b.tasks.length >= o.limit
  const p = await play(bounds)
  console.log(`played ${bounds.seeds.length} seed(s) for ${bounds.hours} h each in ${secs()} s: ${p.events} events, ${p.decided} decided by an authored rule, ${p.groups.size} situations (a rule on a host type)`)
  const n = { given: 0, hole: 0, opened: 0, faithful: 0, changes: 0, steady: 0, verified: 0, shape: 0, capped: 0 }
  const dropped: Record<string, string[]> = {}
  const drop = (why: string, k: string) => (dropped[why] ??= []).push(k)
  const cands: { ruleId: string; host: string; kind: string; open?: Opened; scenes: Found[] }[] = []
  for (const [k, caps] of [...p.groups].sort((x, y) => (x[0] < y[0] ? -1 : 1))) {
    const [ruleId, host] = k.split('|')
    if (b.hosts.get(ruleId)?.has(host)) { n.given++; continue }
    const s = sift(ruleId, host, caps, full)
    if (s.open) n.opened++
    if ('stage' in s) {
      if (s.stage !== 'hole') n.hole++
      if (s.stage === 'changes' || s.stage === 'steady') n.faithful++
      if (s.stage === 'steady') n.changes++
      drop(`${{ hole: 'not a hole without the rule', faithful: 'the replay is not the play', changes: 'changes nothing', steady: 'hangs on the dice, or the scene changes much by itself' }[s.stage]}`, `${k}: ${s.why}`)
      continue
    }
    n.hole++; n.faithful++; n.changes++; n.steady++
    cands.push({ ruleId, host, kind: caps[0].kind, ...s })
  }
  const byFamily = (kinds: string[]) => { const m: Record<string, number> = {}; for (const k of kinds) m[kin(k)] = (m[kin(k)] ?? 0) + 1; return m }
  const seenFamilies = byFamily([...p.groups.values()].map((g) => g[0].kind)), candFamilies = byFamily(cands.map((c) => c.kind))
  console.log(`sifted in ${secs()} s: ${cands.length} candidate(s) ${JSON.stringify(candFamilies)} of situations ${JSON.stringify(seenFamilies)}`)
  const ids = new Set(b.tasks)
  while (cands.length && !done()) {
    // a rule that has no task yet first, then the family the track has least of (the sweep's own after the rest) and the
    // system it has least of; then by name, so a build is the same build again
    const rank = (c: (typeof cands)[number]) => [b.shapes.get(c.ruleId)?.size ?? 0, b.families.get(kin(c.kind)) ?? 0, SWEPT.includes(kin(c.kind)) ? 1 : 0, b.systems.get(c.ruleId.split('/')[0]) ?? 0]
    cands.sort((x, y) => rank(x).map((v, i) => v - rank(y)[i]).find((d) => d) || (`${x.ruleId}|${x.host}` < `${y.ruleId}|${y.host}` ? -1 : 1))
    const c = cands.shift()!
    const k = `${c.ruleId}|${c.host}`
    const id = `${slug(c.ruleId)}--${slug(c.host.split('/').slice(-2).join('-'))}`
    const task = ids.has(id) ? undefined : await makeTask(o, c.ruleId, BASE_RULES.find((r) => r.id === c.ruleId) as Rule, c.scenes, id, full, { name: 'play', open: c.open })
    if (!task) { drop('the reference does not pass as a patch', k); continue }
    n.verified++
    if ((b.shapes.get(c.ruleId)?.size ?? 0) >= PER_RULE || b.shapes.get(c.ruleId)?.has(task.shape)) { n.shape++; drop('the rule has a task of this shape, or its three', k); continue }
    if ((b.mechanics.get(`${kin(task.kind)}|${task.system}`) ?? 0) >= PER_MECHANIC) { n.capped++; drop(`over the cap of ${PER_MECHANIC} for its mechanic`, k); continue }
    keep(b, o, c.ruleId, c.host, task)
    ids.add(id)
    console.log(`[${b.tasks.length}] ${c.ruleId} on ${c.host} (${task.kind}${c.open ? `, ${c.open.rule} opened` : ''}): ${c.scenes.length} scene(s), ${c.scenes[0].sig.length} change(s) (${secs()} s)`)
  }
  return {
    tasks: b.tasks.slice(first),
    funnel: [
      { stage: `play: events dispatched (${bounds.seeds.length} seeds, ${bounds.hours} game hours each)`, n: p.events },
      { stage: 'play: decided by an authored rule (not a root rule, not a generic answer)', n: p.decided },
      { stage: 'play: distinct situations (a rule on a host type)', n: p.groups.size },
      { stage: 'play: not given by a sweep task already', n: p.groups.size - n.given },
      { stage: 'play: holes without the rule', n: n.hole },
      { stage: 'play: of those, holes only with the quiet root leaf that answered instead left open', n: n.opened },
      { stage: 'play: whose replay is the play (the same rule decides, twice the same outcome)', n: n.faithful },
      { stage: 'play: that change the world there', n: n.changes },
      { stage: `play: whose outcome does not hang on the dice, in a scene that changes in at most ${OWN_COURSE} ways by itself`, n: n.steady },
      { stage: 'play: that pass the verifier as a patch', n: n.verified },
      { stage: `play: tasks, after one per outcome shape and ${PER_RULE} per rule, and ${PER_MECHANIC} per event family and system`, n: b.tasks.length - first },
    ],
    notes: { play: { ...bounds, situations: seenFamilies, candidates: candFamilies, dropped } },
  }
}
