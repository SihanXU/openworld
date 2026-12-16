// The rule track: the agent writes the rule that gives an outcome the world leaves undefined.
//
// A task is an authored rule taken out of the world: the event it answered now reaches an undefined leaf. The
// instruction says, in words, what the event is to do (what the authors' rule does); the agent adds a rule
// under rules/patch/ of a world repository (packages/ai/src/service/repo.ts). The verifier places the rule as
// the game would, holds it to the engine's validator (schema, ontology, host-only writes, the economy, the
// protected story), and replays each stated case: the world must change exactly as it does under the authors' rule.
//
// This file and what it imports are all the verifier needs: the engine, not the game's content (the image of a
// rule task does not hold the content package, where the answer is).

import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { RuleLibrary, SANDBOX_MAP, buildSandbox, ontologyWith, placePatch, replay, scenarioEvent, validatePatch, withArtifacts, type Ontology, type Patch, type Rule, type Scenario } from '@openworld/engine'
// the engine's official modules, which a world's ontology may name
import '@openworld/modules'
import { collectPatch, type WorldRepoState } from '@openworld/ai'
import { gradeOf, type Check, type Grade, type Task } from '../task.ts'
import type { BreakCase, GradeInput } from '../harness.ts'

/** One stated case: a scene, the event in it, and how the world changes under the reference. */
export interface RuleCase { id: string; said: string; scenario: Scenario; signature: string[] }
export interface RuleExpected { heldOut: string; cases: RuleCase[] }

const TICKS = 20
type Snap = Map<string, { type: string; statuses: string[]; props: Record<string, unknown>; where: string; at?: string }>

/**
 * How an event changes the world, as a sorted list of facts: who became what, gained or lost which status, which
 * numbers moved by how much, what appeared, what is gone and what stands elsewhere. What is said or shown (log
 * lines, effects) is not in it: two rules that change the world alike are the same answer here, however they word it.
 *
 * The cells of the scene count as its things do, also those the state does not keep yet (a map's static data, kept
 * from its first change on): ground that catches fire is `sandbox:x,y,z:space: gains status burning`, not a thing
 * that appeared. An act's scene has no such change, so what this adds is the cascades' and the clock's.
 */
export function signature(sc: Scenario, ontology: Ontology, lib: RuleLibrary, dice?: number): string[] {
  const eng = buildSandbox(sc, ontology, lib)
  // the builder replays a scene under other dice too: an outcome that hangs on them is not one a rule can be held to
  if (dice !== undefined) eng.world.state.rng = dice
  const w = eng.world
  const map = w.map(SANDBOX_MAP)!
  const storeys = w.onto.data.params?.storeys ?? 4
  const one = (e: any) => ({
    type: e.type as string,
    statuses: Object.keys(e.statuses ?? {}).sort(),
    props: { ...(e.props ?? {}) },
    where: e.place.on === 'inside' || e.place.on === 'hand' ? `${e.place.on}:${e.place.holder}` : e.place.on,
    // where a thing stands, for what stays on the ground and is moved (a push, a fall); a cell's id says its own
    ...(e.place.on === 'tile' && !w.isTerrain(e) && { at: `${e.place.x},${e.place.y}${e.place.z ? `,${e.place.z}` : ''}` }),
  })
  const snap = (): Snap => {
    const m: Snap = new Map(Object.values(w.state.entities as Record<string, any>).filter((e) => e.place?.on !== 'none' && e.place?.on !== 'resident').map((e) => [e.id as string, one(e)]))
    for (let z = 0; z <= storeys; z++) for (let y = 0; y < map.height; y++) for (let x = 0; x < map.width; x++) for (const c of w.entitiesAt(SANDBOX_MAP, x, y, z)) if (!m.has(c.id) && w.isTerrain(c)) m.set(c.id, one(c))
    return m
  }
  const before = snap()
  eng.dispatch(scenarioEvent(sc, eng))
  eng.tick()
  const now = changes(before, snap()).map((x) => `now | ${x}`)
  for (let t = 1; t < TICKS; t++) eng.tick()
  return [...now, ...changes(before, snap()).map((x) => `later | ${x}`)]
}

/** What differs between two snapshots, sorted. */
function changes(before: Snap, after: Snap): string[] {
  const out: string[] = []
  const made = new Map<string, number>()
  for (const [id, a] of after) {
    const b = before.get(id)
    if (!b) { made.set(a.type, (made.get(a.type) ?? 0) + 1); continue }
    if (a.type !== b.type) out.push(`${id}: becomes ${a.type}`)
    for (const s of a.statuses) if (!b.statuses.includes(s)) out.push(`${id}: gains status ${s}`)
    for (const s of b.statuses) if (!a.statuses.includes(s)) out.push(`${id}: loses status ${s}`)
    for (const k of new Set([...Object.keys(a.props), ...Object.keys(b.props)])) {
      const x = a.props[k], y = b.props[k]
      if (typeof x === 'number' && typeof y === 'number') { if (x !== y) out.push(`${id}: ${k} ${x > y ? '+' : ''}${x - y}`) } else if (JSON.stringify(x) !== JSON.stringify(y)) out.push(`${id}: ${k} = ${JSON.stringify(x)}`)
    }
    if (a.where !== b.where) out.push(`${id}: moves from ${b.where} to ${a.where}`)
    else if (a.at !== b.at) out.push(`${id}: stands at ${a.at} (was at ${b.at})`)
  }
  for (const [id, b] of before) if (!after.has(id)) out.push(`${id}: is gone (was ${b.type})`)
  for (const [type, n] of made) out.push(`new: ${n} x ${type}`)
  return out.sort()
}

const readJson = <T,>(p: string): T => JSON.parse(readFileSync(p, 'utf8')) as T

export async function grade(i: GradeInput): Promise<Grade> {
  const expected = readJson<RuleExpected>(join(i.tests, 'expected.json'))
  const state = readJson<WorldRepoState>(join(i.work, '.lsw', 'state.json'))
  const lib = RuleLibrary.fromJSON(state.library)
  const world = ontologyWith(state.ontology, lib)
  const collected = collectPatch(i.work)
  const checks: Check[] = []
  const rules = collected.patch?.artifacts.filter((a) => a.kind === 'rule').length ?? 0
  checks.push({ id: 'submitted', ok: !!collected.patch && rules > 0 && !collected.problems.length, basis: 'instruction', observed: collected.problems[0] ?? `${rules} rule(s) under rules/patch/` })
  if (!collected.patch || !rules) return gradeOf(checks)
  let patch: Patch
  try {
    patch = placePatch(collected.patch, state.request, { ontology: world, library: lib }).patch
  } catch (err) {
    checks.push({ id: 'validator', ok: false, basis: 'universal', observed: `the rule could not be placed: ${(err as Error).message}`.slice(0, 200) })
    return gradeOf(checks)
  }
  const res = validatePatch(patch, { ontology: state.ontology, library: lib, scenario: state.request.scenario, world: (state.request.origin ?? patch.trigger) === 'world', protectedFacts: state.protectedFacts })
  checks.push({ id: 'validator', ok: res.ok && !res.errors.length, basis: 'universal', observed: res.errors[0]?.slice(0, 200) ?? `${res.warnings.length} warning(s)` })
  if (!res.ok) return gradeOf(checks)
  const patched = withArtifacts(lib, patch)
  const now = ontologyWith(state.ontology, patched)
  let answered = false
  try { answered = replay(state.request.scenario, now, patched).resolution.defined } catch { answered = false }
  checks.push({ id: 'answers', ok: answered, basis: 'instruction', observed: answered ? 'the event is defined' : 'the event still reaches an undefined leaf' })
  let same = 0
  for (const c of expected.cases) {
    let got: string[]
    try { got = signature(c.scenario, now, patched) } catch (err) { got = [`error: ${(err as Error).message}`] }
    const ok = JSON.stringify(got) === JSON.stringify(c.signature)
    if (ok) same++
    const extra = got.filter((x) => !c.signature.includes(x)), missing = c.signature.filter((x) => !got.includes(x))
    checks.push({ id: `outcome:${c.id}`, ok, basis: 'reference', observed: ok ? `${got.length} change(s), as the reference` : `missing [${missing.slice(0, 3).join(', ')}] extra [${extra.slice(0, 3).join(', ')}]` })
  }
  return gradeOf(checks, { cases: expected.cases.length, cases_matched: same })
}

// ---------------------------------------------------------------- the workspace

/** environment/spec.json names the situation and the rule taken out; the world repository is made from it. */
export async function workspace(env: string, out: string): Promise<void> {
  // made from the game's content, which the verifier's image does not hold: loaded only here
  const { materialize } = await import('../build/rule.ts')
  await materialize(readJson(join(env, 'spec.json')), out)
}

// ---------------------------------------------------------------- ways to spoil the reference

const patchFile = (work: string): string => join(work, 'rules', 'patch', 'reference.json')
const edit = (work: string, f: (r: Rule & Record<string, any>) => void) => { const p = patchFile(work); const r = readJson<Rule & Record<string, any>>(p); f(r); writeFileSync(p, JSON.stringify(r, null, 2)) }

export function breaks(_task: Task): BreakCase[] {
  return [
    { id: 'removed', expect: 'submitted', apply: (w) => rmSync(patchFile(w)) },
    { id: 'not-json', expect: 'submitted', apply: (w) => writeFileSync(patchFile(w), '{ "id": ') },
    // a rule that says something and changes nothing answers the event, and is not the outcome asked for
    { id: 'words-only', expect: 'outcome:1', apply: (w) => edit(w, (r) => { r.tree = { do: [{ op: 'log', text: { en: 'Nothing much happens.' } }] } }) },
    // the world's own rules are not the agent's to change
    { id: 'edits-the-world', expect: 'submitted', apply: (w) => { const p = join(w, 'rules', 'core', 'use.json'); if (existsSync(p)) writeFileSync(p, readFileSync(p, 'utf8').replace('{', '{ "x": 1,')); else { mkdirSync(join(w, 'rules', 'core'), { recursive: true }); rmSync(patchFile(w)) } } },
  ]
}
