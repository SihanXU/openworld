// The benchmark's own tests: the task format, the judge's protocol, and, on tasks built here from the world as it
// is, the three things every task must show (the reference passes, nothing fails, each break is caught).

import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { gradeSubmission, solve, trackBuilder, trackModule, validateTask } from '../src/bench/harness.ts'
import { JUDGE_SYSTEM, judgeChecks, openAIJudge, parseVerdict, scriptedJudge, type JudgeQuestion } from '../src/bench/judge.ts'
import { enlarge, fromPixelArt, measure, overlap, toPng, loadPng } from '../src/bench/image.ts'
import { REPO, gradeOf, lintTask, loadTasks, taskToml, type TaskMeta } from '../src/bench/task.ts'
import { chosen, unnamed } from '../src/bench/build/code.ts'
import { verify } from '../src/bench/tracks/code-verify.ts'

const root = mkdtempSync(join(tmpdir(), 'owb-test-'))
afterAll(() => rmSync(root, { recursive: true, force: true }))

const meta: TaskMeta = { id: 'x', track: 'art', system: 'weapon', source: 'heldout', difficulty: 'easy', commit: 'abc', tags: ['icon'], artifacts: ['/app/out'], agentTimeout: 60, verifierTimeout: 30, judge: true, network: 'no-network' }

describe('the released benchmark', () => {
  it('loads exactly the shortlisted packages and applies the track filter inside that selection', () => {
    const tasks = loadTasks()
    const { included } = JSON.parse(readFileSync(join(REPO, 'games/openworld/ai/bench/openworld-bench-shortlist.json'), 'utf8'))
    const entries = Object.values(included).flat() as { task_dir: string }[]
    expect(tasks.map((t) => t.dir).sort()).toEqual(entries.map((e) => join(REPO, e.task_dir)).sort())
    expect(new Set(tasks.map((t) => t.dir)).size).toBe(294)
    expect(tasks.filter((t) => t.meta.judge)).toHaveLength(103)
    expect(tasks.filter((t) => t.meta.source === 'commission')).toHaveLength(85)
    for (const track of ['rule', 'code', 'content', 'art'] as const) {
      expect(loadTasks(undefined, track)).toEqual(tasks.filter((t) => t.meta.track === track))
    }
  })
})

describe('the task format', () => {
  it('writes a task.toml of Harbor\'s schema: a separate verifier, the artifacts, the judge\'s key from the host', () => {
    const toml = taskToml(meta)
    expect(toml).toContain('schema_version = "1.4"')
    expect(toml).toContain('artifacts = ["/app/out"]')
    expect(toml).toContain('name = "openworld/art-x"')
    expect(toml).toContain('environment_mode = "separate"')
    expect(toml).toContain('network_mode = "no-network"')
    expect(toml).toContain('BENCH_JUDGE_KEY = "${BENCH_JUDGE_KEY}"')
    // the top-level keys come before any table (TOML would otherwise read them into the last one)
    expect(toml.indexOf('artifacts =')).toBeLessThan(toml.indexOf('[task]'))
    expect(taskToml({ ...meta, judge: false })).not.toContain('BENCH_JUDGE')
  })

  it('gives the reward only when every check holds, and none for no checks at all', () => {
    expect(gradeOf([{ id: 'a', ok: true, basis: 'universal' }]).reward).toBe(1)
    expect(gradeOf([{ id: 'a', ok: true, basis: 'universal' }, { id: 'b', ok: false, basis: 'instruction' }]).reward).toBe(0)
    expect(gradeOf([]).reward).toBe(0)
  })
})

describe('the judge', () => {
  const rubric: JudgeQuestion[] = [{ id: 'recognizable', ask: 'Is it a sword?', basis: 'instruction' }, { id: 'style', ask: 'Of the set?', basis: 'art_bible#style' }]

  it('reads a verdict out of a reply, and fails what the reply left out or did not say as JSON', () => {
    expect(parseVerdict('Here: {"answers":[{"id":"recognizable","pass":true,"why":"a blade and a hilt"}]} done', rubric)).toEqual([
      { id: 'recognizable', pass: true, why: 'a blade and a hilt' },
      { id: 'style', pass: false, why: 'the judge gave no answer' },
    ])
    expect(parseVerdict('I cannot assist with that.', rubric).every((a) => !a.pass)).toBe(true)
    expect(parseVerdict('{"answers":[{"id":"style","pass":"yes"}]}', rubric).every((a) => !a.pass)).toBe(true)
  })

  it('sends the checklist and the pictures to an OpenAI-compatible endpoint, and scores the answers', async () => {
    let sent: any
    const judge = openAIJudge({ url: 'http://judge.test/v1/', key: 'k', model: 'some/vision-model', fetch: (async (url: string, init: any) => {
      sent = { url, body: JSON.parse(init.body), auth: init.headers.authorization }
      return new Response(JSON.stringify({ choices: [{ message: { content: '{"answers":[{"id":"recognizable","pass":true,"why":"ok"},{"id":"style","pass":false,"why":"too bright"}]}' } }] }))
    }) as unknown as typeof fetch })
    const v = await judge.judge({ brief: 'a sword', images: [{ label: 'the icon', png: Buffer.from('png') }], rubric })
    expect(sent.url).toBe('http://judge.test/v1/chat/completions')
    expect(sent.auth).toBe('Bearer k')
    expect(sent.body.model).toBe('some/vision-model')
    expect(sent.body.messages[0].content).toBe(JUDGE_SYSTEM)
    expect(sent.body.messages[1].content.some((p: any) => p.type === 'image_url' && p.image_url.url.startsWith('data:image/png;base64,'))).toBe(true)
    const { checks, score } = judgeChecks(v)
    expect(score).toBe(0.5)
    expect(checks.map((c) => [c.id, c.ok, c.basis])).toEqual([['judge:recognizable', true, 'judge'], ['judge:style', false, 'judge']])
  })
})

describe('pictures', () => {
  it('measures a pixel-art record: its colours, its drawn pixels, its largest part', () => {
    const r = fromPixelArt({ grid: ['aa..', 'ab..', '....', '...b'], palette: { a: '#101010', b: '#f0f0f0' } })
    expect([r.w, r.h]).toEqual([4, 4])
    expect(measure(r)).toEqual({ soft: 0, opaque: 5, colours: 2, largest: 0.8 })
    expect(overlap(r, r)).toEqual({ silhouette: 1, identical: 1 })
    const big = enlarge(r, 4)
    expect([big.w, big.h]).toEqual([24, 24])
    const p = join(root, 'big.png')
    writeFileSync(p, toPng(big))
    expect(loadPng(p).rgba.length).toBe(24 * 24 * 4)
  })
})

describe('the art track, on tasks built from the game\'s own icons', () => {
  beforeAll(async () => { await (await trackBuilder('art'))({ commit: 'test', root, limit: 3 }) })

  it('builds well-formed tasks whose reference passes, where nothing fails and every break is caught', async () => {
    const tasks = loadTasks(root, 'art')
    expect(tasks.length).toBe(3)
    for (const t of tasks) {
      expect(lintTask(t)).toEqual([])
      const v = await validateTask(t)
      expect([v.oracle, v.nop, v.missed]).toEqual([true, true, []])
      expect(v.breaks).toBeGreaterThanOrEqual(8)
    }
  })

  it('leaves the reward to the judge once the program checks hold: pending without one', async () => {
    const [task] = loadTasks(root, 'art')
    const mod = await trackModule('art')
    const work = join(root, 'art-work')
    mod.workspace(join(task.dir, 'environment'), work)
    expect(solve(task, work).ok).toBe(true)
    const tests = join(task.dir, 'tests')
    const none = await mod.grade({ tests, work })
    expect([none.reward, !!none.pending, none.checks.every((c) => c.ok)]).toEqual([0, true, true])
    expect((await mod.grade({ tests, work, judge: scriptedJudge(() => true) })).reward).toBe(1)
    const one = await mod.grade({ tests, work, judge: scriptedJudge((q) => q.id !== 'style') })
    expect([one.reward, one.metrics.judge, one.checks.find((c) => c.id === 'judge:style')?.ok]).toEqual([0, 0.75, false])
    // the verifier sees the agent's artifacts and nothing else it left: here, what it did to the icons it was shown
    writeFileSync(join(work, 'style', 'planted.png'), readFileSync(join(work, 'out', 'icon.png')))
    const g = await gradeSubmission(task, work, scriptedJudge(() => true))
    expect([g.reward, g.checks.find((c) => c.id === 'original')?.ok]).toEqual([1, true])
  })
})

describe('the rule track, on a task built from an authored rule', () => {
  beforeAll(async () => { await (await trackBuilder('rule'))({ commit: 'test', root, limit: 1 }) }, 240_000)

  it('takes the rule out, states its outcome, and accepts it back: nothing fails, each break is caught', async () => {
    const [task] = loadTasks(root, 'rule')
    expect(lintTask(task)).toEqual([])
    expect(readFileSync(join(task.dir, 'instruction.md'), 'utf8')).toMatch(/### Case 1[^]*One tick after the event:\n- /)
    // the rule taken out is not in the world the agent is given
    const expected = JSON.parse(readFileSync(join(task.dir, 'tests', 'expected.json'), 'utf8'))
    const mod = await trackModule('rule')
    const work = join(root, 'rule-work')
    await mod.workspace(join(task.dir, 'environment'), work)
    expect(() => readFileSync(join(work, 'rules', `${expected.heldOut}.json`))).toThrow()
    const v = await validateTask(task)
    expect([v.oracle, v.nop, v.missed, v.breaks]).toEqual([true, true, [], 4])
  }, 240_000)
})

describe('the code track\'s verifier', () => {
  it('lays the hidden tests over the work, runs them, and holds the result to the two lists', () => {
    const work = join(root, 'code-work'), tests = join(root, 'code-tests')
    mkdirSync(join(work, 'src'), { recursive: true })
    mkdirSync(join(tests, 'files', 'src'), { recursive: true })
    symlinkSync(join(REPO, 'node_modules'), join(work, 'node_modules'), 'junction')
    writeFileSync(join(work, 'package.json'), '{"type":"module"}')
    writeFileSync(join(work, 'src', 'sum.ts'), 'export const sum = (a: number, b: number) => a + b\nexport const twice = (a: number) => a + a + 1\n')
    // what the agent wrote in the test file does not count: the hidden file replaces it
    writeFileSync(join(work, 'src', 'sum.test.ts'), 'import { it } from "vitest"\nit("twice", () => {})\n')
    writeFileSync(join(tests, 'files', 'src', 'sum.test.ts'), 'import { expect, it } from "vitest"\nimport { sum, twice } from "./sum.ts"\nit("adds", () => expect(sum(1, 2)).toBe(3))\nit("twice", () => expect(twice(2)).toBe(4))\n')
    writeFileSync(join(tests, 'code.json'), JSON.stringify({ tests: ['src/sum.test.ts'], deleted: [], FAIL_TO_PASS: ['src/sum.test.ts::twice'], PASS_TO_PASS: ['src/sum.test.ts::adds'] }))
    const before = verify(tests, work)
    expect([before.reward, before.checks.map((c) => c.ok)]).toEqual([0, [true, false, true]])
    writeFileSync(join(work, 'src', 'sum.ts'), 'export const sum = (a: number, b: number) => a + b\nexport const twice = (a: number) => a + a\n')
    expect(verify(tests, work).reward).toBe(1)
    // a fix that breaks what worked is refused
    writeFileSync(join(work, 'src', 'sum.ts'), 'export const sum = (a: number, b: number) => a - b\nexport const twice = (a: number) => a + a\n')
    const broke = verify(tests, work)
    expect([broke.reward, broke.checks.find((c) => c.id === 'pass_to_pass')?.ok]).toEqual([0, false])
  }, 120_000)
})

describe('the code track\'s choice of tasks', () => {
  it('drops a task whose tests use a new exported name its issue never says', () => {
    const solution = ['+export function honed(e: Entity): number {', '+export const KEPT = 1', '-export const KEPT = 0', '+const inner = 2'].join('\n')
    const tests = ['+import { honed, KEPT } from "../src/kit.ts"', '+expect(honed(wolf)).toBe(0.6)'].join('\n')
    expect(unnamed(solution, tests, 'A monster above its level is quicker.')).toEqual(['honed'])
    expect(unnamed(solution, tests, 'Add `honed(e)`: the factor a monster above its level is quicker by.')).toEqual([])
    // a name the commit only moved is not new, and a name the tests do not use need not be said
    expect(unnamed(solution, '+expect(1).toBe(1)', 'Nothing named.')).toEqual([])
  })

  it('takes tasks in turn from each area, the rarest first, and inside an area from each rung, the newest first', () => {
    const c = (sha: string, areas: string[], rung: string, date: string) => ({ sha, areas, rung, date })
    const fit = [
      c('e1', ['engine'], 'R2', '2026-10-01'), c('e2', ['engine'], 'R2', '2026-10-09'), c('e3', ['engine'], 'R3', '2026-10-02'), c('e4', ['engine'], 'R2', '2026-10-05'),
      c('f1', ['engine', 'format'], 'R3', '2026-10-03'), c('d1', ['editor'], 'R1', '2026-10-04'), c('d2', ['editor', 'engine'], 'R1', '2026-10-06'),
    ]
    // format (1 commit) before editor (2) before engine (the rest); a commit counts under its rarest area
    expect(chosen(fit, 5).map((d) => d.sha)).toEqual(['f1', 'd2', 'e2', 'd1', 'e3'])
    expect(chosen(fit, 99)).toHaveLength(fit.length)
  })
})
