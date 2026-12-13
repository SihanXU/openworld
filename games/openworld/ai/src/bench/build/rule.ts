// Rule tasks, made from the world's own authored rules (docs/bench.md §4.1): each rule that answers a situation
// specifically is taken out, and kept as a task when (1) its situation then reaches an undefined leaf, (2) the
// rule changes the world there (not only says something), and (3) the rule itself, laid in as a patch, passes the
// verifier. What is left of the candidates at each stage is the funnel.

import { cpSync, mkdtempSync, rmSync, writeFileSync, mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { RuleLibrary, buildModSpec, buildSandbox, ontologyWith, type ModRequest, type Ontology, type Rule } from '@openworld/engine'
import { materializeWorld } from '@openworld/ai'
import { BASE_RULES, STORY_RULES, buildOntology } from '@openworld-game/content'
import { GENERIC_RULES, sweep, type Cell } from '../../../../tools/src/coverage.ts'
import { cellRequest } from '../../curriculum.ts'
import { IN_IMAGE, agentStage, baseStage, solveSh, writeTask, type TaskMeta } from '../task.ts'
import type { BuildOptions, BuildReport } from '../harness.ts'
import { grade, signature, type RuleCase, type RuleExpected } from '../tracks/rule.ts'

/** The rule taken out, and the situations stated: the first is the one the request is about. */
export interface RuleSpec { cells: Cell[]; heldOut: string }

let ONTO: Ontology | undefined
const onto = () => (ONTO ??= buildOntology())
const libWithout = (id?: string) => new RuleLibrary([...BASE_RULES.filter((r) => r.id !== id), ...STORY_RULES])

/** The world repository of a situation whose rule was taken out, written to `out`. */
export async function materialize(spec: RuleSpec, out: string): Promise<ModRequest> {
  const lib = libWithout(spec.heldOut)
  const reqs = spec.cells.map((c) => cellRequest(c, onto(), lib))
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

/** A signature in words: each id with what it is, as the scene has it. */
function said(req: ModRequest, sig: string[], lib: RuleLibrary): string[] {
  const eng = buildSandbox(req.scenario, onto(), lib)
  const types = new Map(Object.values(eng.world.state.entities as Record<string, any>).map((e) => [e.id as string, e.type as string]))
  const line = (x: string) => x.replace(/^([^:|]+): /, (_, id) => (types.has(id) ? `\`${id}\` (${types.get(id)}): ` : `${id}: `))
  const part = (tag: string) => sig.filter((x) => x.startsWith(`${tag} | `)).map((x) => `- ${line(x.slice(tag.length + 3))}`)
  const now = part('now'), later = part('later')
  return [
    'One tick after the event:', ...(now.length ? now : ['- nothing has changed']),
    ...(JSON.stringify(now) === JSON.stringify(later) ? ['', 'Twenty ticks after the event the world is the same as at one tick.'] : ['', 'Twenty ticks after the event (against the scene before it):', ...(later.length ? later : ['- nothing differs from before the event'])]),
  ]
}

const sceneOf = (req: ModRequest): string => {
  const ps = [req.event.host, ...Object.values(req.event.roles)].filter(Boolean) as { role: string; id?: string; name: string; type: string; statuses?: string[] }[]
  const seen = new Set<string>()
  return ps.filter((p) => !['story', 'world'].includes(p.role) && !seen.has(p.id ?? p.role) && seen.add(p.id ?? p.role)).map((p) => `${p.role}${p.id ? ` \`${p.id}\`` : ''}: ${p.name} (${p.type}${p.statuses?.length ? `; ${p.statuses.join(', ')}` : ''})`).join('; ')
}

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
  for (const [ruleId, cs] of byRule) {
    if (o.limit && tasks.length >= o.limit) break
    const authored = BASE_RULES.find((r) => r.id === ruleId) as Rule
    const lib0 = libWithout(ruleId)
    // the situations it answered that are holes without it, the first few
    const found: { cell: Cell; req: ModRequest }[] = []
    for (const cell of cs.slice(0, 12)) {
      if (found.length >= 3) break
      let req: ModRequest | undefined
      try { req = cellRequest(cell, onto(), lib0) ?? undefined } catch { req = undefined }
      // another case is another scene (two cells may ask the same thing), of the same host type: a learned rule is one type's own
      if (req && (!found.length || req.event.host?.type === found[0].req.event.host?.type) && !found.some((f) => JSON.stringify(f.req.scenario) === JSON.stringify(req!.scenario))) found.push({ cell, req })
    }
    if (!found.length) continue
    stage.hole++
    const sigs = found.map((f) => { try { return signature(f.req.scenario, onto(), full) } catch { return [] as string[] } })
    if (!sigs[0].length) continue
    stage.changes++
    const spec: RuleSpec = { cells: [found[0].cell], heldOut: ruleId }
    const reference = JSON.stringify({ ...authored, id: 'patch/reference' }, null, 2) + '\n'
    // the reference, laid in as a patch, must pass each case; a case it does not pass is not stated
    const tmp = mkdtempSync(join(tmpdir(), 'owb-rule-'))
    const work = join(tmp, 'work'), tests = join(tmp, 'tests')
    let cases: RuleCase[] = []
    let kept: number[] = []
    try {
      await materialize(spec, work)
      mkdirSync(join(work, 'rules', 'patch'), { recursive: true })
      writeFileSync(join(work, 'rules', 'patch', 'reference.json'), reference)
      mkdirSync(tests)
      const all = found.map((f, k) => ({ k, c: { id: String(k + 1), said: f.req.summary, scenario: f.req.scenario, signature: sigs[k] } as RuleCase })).filter((x) => x.c.signature.length)
      writeFileSync(join(tests, 'expected.json'), JSON.stringify({ heldOut: ruleId, cases: all.map((x) => x.c) } satisfies RuleExpected))
      const g = await grade({ tests, work })
      const ok = (id: string) => g.checks.find((c) => c.id === id)?.ok === true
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
    if (!cases.length) continue
    stage.verified++
    const size = JSON.stringify(authored.tree).length
    const id = slug(ruleId)
    const first = found[kept[0]].req
    const meta: TaskMeta = {
      id, track: 'rule', system: ruleId.split('/')[0], source: 'heldout', difficulty: size < 500 ? 'easy' : size < 1500 ? 'medium' : 'hard', commit: o.commit,
      tags: [first.event.kind, (first.event.host?.type ?? 'none').split('/').slice(0, 2).join('/')],
      artifacts: ['/app/rules/patch', '/app/types', '/app/statuses'], agentTimeout: 900, verifierTimeout: 300, network: 'no-network',
    }
    const instruction = [
      `# ${first.summary}`,
      '',
      'The repository in `/app` is a rule-based game world: every mechanic is a rule in `rules/` (JSON), `MODSPEC.md` documents the rule format, and `ontology/` lists the types, statuses, terrains and elements a rule may use. An event of this world reaches an outcome that no rule defines. `ISSUE.md` describes it, `request.json` holds the full request with the scene the event happened in, and `cases/` holds the scene and the event of each case below.',
      '',
      'Write the rule that gives this outcome, as one or more JSON files under `rules/patch/` (and, only if the rule needs them, new types under `types/` or statuses under `statuses/`). Do not change any other file. `node validate.mjs` runs the world\'s validator on what you added.',
      '',
      '## The outcome your rule must give',
      '',
      'Your rule is held to the validator and then replayed in each case below. The world must change exactly as listed, and in no other way. What the rule says or shows (log lines, sounds, visual effects) is yours to choose and is not compared.',
      '',
      ...cases.flatMap((c, n) => [`### Case ${c.id} (\`cases/${c.id}.json\`${n === 0 ? ', the scene of `request.json`' : ''})`, '', c.said, '', `In the scene: ${sceneOf(found[kept[n]].req)}.`, '', ...said(found[kept[n]].req, c.signature, full), '']),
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
    writeTask({
      meta, instruction, dockerfile,
      environment: { 'spec.json': JSON.stringify({ cells: kept.map((k) => found[k].cell), heldOut: ruleId } satisfies RuleSpec, null, 1) + '\n' },
      solve: solveSh(['mkdir -p rules/patch', 'cp "${SOLUTION_DIR:-/solution}/reference.json" rules/patch/reference.json']),
      solution: { 'reference.json': reference },
      tests: { 'expected.json': JSON.stringify({ heldOut: ruleId, cases } satisfies RuleExpected, null, 1) + '\n' },
    }, o.root)
    tasks.push(id)
    console.log(`[${tasks.length}] ${ruleId}: ${cases.length} case(s), ${cases[0].signature.length} change(s) (${secs()} s)`)
  }
  return {
    track: 'rule', tasks,
    funnel: [
      { stage: 'authored rules that answer a situation specifically', n: stage.candidates },
      { stage: 'whose situation is a hole without them', n: stage.hole },
      { stage: 'that change the world there', n: stage.changes },
      { stage: 'that pass the verifier as a patch (tasks)', n: stage.verified },
    ],
  }
}
