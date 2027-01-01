// The rule track's second source of situations (docs/bench.md §4.1): a short play of the whole game, the scenes of
// the events its authored rules decided, and a task built from one. The task must be what a sweep task is: well
// formed, its reference accepted, nothing refused, each break caught; and its workspace must come out of its
// stored scenes the same every time, without the rule that was taken out.

import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { buildPlay, type RuleSpec } from '../src/bench/build/rule.ts'
import { solve, trackModule, validateTask } from '../src/bench/harness.ts'
import { lintTask, loadTasks } from '../src/bench/task.ts'
import type { RuleExpected } from '../src/bench/tracks/rule.ts'

const root = mkdtempSync(join(tmpdir(), 'owb-rule-test-'))
afterAll(() => rmSync(root, { recursive: true, force: true }))
const json = <T,>(p: string): T => JSON.parse(readFileSync(p, 'utf8')) as T

describe('the rule track, on a task whose situation was taken from play', () => {
  let built: Awaited<ReturnType<typeof buildPlay>>
  // one explorer for two game hours, and the first candidate that passes: enough for a task, short enough for CI
  beforeAll(async () => { built = await buildPlay({ commit: 'test', root, limit: 1 }, undefined, undefined, { seeds: [2], hours: 2 }) }, 120_000)

  it('reports the play source stage by stage, each stage no more than the one before', () => {
    expect(built.tasks.length).toBe(1)
    expect(built.funnel.every((s) => s.stage.startsWith('play: '))).toBe(true)
    // (the opened holes are a part of the holes, not a stage after them)
    const main = built.funnel.filter((s) => !s.stage.includes('of those'))
    expect(main.length).toBe(10)
    for (let i = 1; i < main.length; i++) expect(main[i].n).toBeLessThanOrEqual(main[i - 1].n)
    expect(main.at(-1)!.n).toBe(1)
  })

  it('builds a well-formed task from an event no act names: the reference passes, nothing fails, each break is caught', async () => {
    const [task] = loadTasks(root, 'rule')
    expect(task.meta.id).toBe(built.tasks[0])
    expect(lintTask(task)).toEqual([])
    const spec = json<RuleSpec>(join(task.dir, 'environment', 'spec.json'))
    const expected = json<RuleExpected>(join(task.dir, 'tests', 'expected.json'))
    const kind = expected.cases[0].scenario.event.kind!
    // the source is said, and the first candidates are of the event families the sweep never reaches
    expect(task.meta.tags).toEqual(['spec', kind, task.meta.tags[2], 'play'])
    expect(kind).not.toMatch(/^(act|impulse)\//)
    expect(spec.cells).toBeUndefined()
    expect(spec.scenes!.length).toBe(expected.cases.length)
    expect(spec.heldOut).toBe(expected.heldOut)
    const instruction = readFileSync(join(task.dir, 'instruction.md'), 'utf8')
    expect(instruction).toMatch(/## The event\n\nEvery case below is an event of the kind `[a-z/]+` whose host is of the type `[a-z_/0-9]+`/)
    expect(instruction).toMatch(/### Case 1[^]*One tick after the event:\n- /)
    const v = await validateTask(task)
    expect([v.oracle, v.nop, v.missed, v.breaks]).toEqual([true, true, [], 4])
  }, 120_000)

  it('makes the same workspace from its scenes each time, without the rule taken out, and its validator runs', async () => {
    const [task] = loadTasks(root, 'rule')
    const spec = json<RuleSpec>(join(task.dir, 'environment', 'spec.json'))
    const mod = await trackModule('rule')
    const a = join(root, 'work-a'), b = join(root, 'work-b')
    await mod.workspace(join(task.dir, 'environment'), a)
    await mod.workspace(join(task.dir, 'environment'), b)
    for (const f of ['request.json', 'ISSUE.md', ...spec.scenes!.map((_, k) => `cases/${k + 1}.json`)]) expect(readFileSync(join(a, f), 'utf8'), f).toBe(readFileSync(join(b, f), 'utf8'))
    expect(readdirSync(join(a, 'cases')).length).toBe(spec.scenes!.length)
    // the request is about the first stored scene, and names the hole the answer goes into
    const request = json<{ scenario: unknown; event: { kind: string }; hole: { rule: string } }>(join(a, 'request.json'))
    expect(request.scenario).toEqual(spec.scenes![0])
    expect(request.event.kind).toBe(task.meta.tags[1])
    expect(existsSync(join(a, 'rules', `${spec.heldOut}.json`))).toBe(false)
    expect(readdirSync(join(a, 'rules', 'patch'))).toEqual([])
    // a root rule's leaf left open for the task is open in the world the agent reads, and is where the request points
    if (spec.open) {
      expect(readFileSync(join(a, 'rules', `${spec.open.rule}.json`), 'utf8')).toContain('"undefined": true')
      expect(request.hole.rule).toBe(spec.open.rule)
    }
    // the workspace's own validator accepts the reference laid in
    expect(solve(task, a).ok).toBe(true)
    const r = spawnSync('node', ['validate.mjs'], { cwd: a, encoding: 'utf8', timeout: 120_000 })
    expect(r.status, `${r.stdout}${r.stderr}`.slice(-400)).toBe(0)
  }, 120_000)
})
