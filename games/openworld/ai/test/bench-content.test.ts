// The content track on tasks built here from the world as it is: the format, the three things every task must
// show (the reference passes, nothing fails, each break is caught), and that the judge's checklist decides the
// reward once the program's checks hold.

import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { build } from '../src/bench/build/content.ts'
import { gradeSubmission, solve, validateTask, type BuildReport } from '../src/bench/harness.ts'
import { scriptedJudge, type JudgeInput } from '../src/bench/judge.ts'
import { loadPng } from '../src/bench/image.ts'
import { lintTask, loadTasks, type Task } from '../src/bench/task.ts'
import { breaks, selfCheck, workspace, type ContentScorecard } from '../src/bench/tracks/content.ts'

const root = mkdtempSync(join(tmpdir(), 'owb-content-'))
const dirs: string[] = [root]
afterAll(() => { for (const d of dirs) rmSync(d, { recursive: true, force: true }) })

/** The workspace of a task after the reference solution ran in it: what an oracle agent leaves. */
const solved = (task: Task): string => {
  const work = mkdtempSync(join(tmpdir(), 'owb-content-work-'))
  dirs.push(work)
  workspace(join(task.dir, 'environment'), work)
  expect(solve(task, work).ok).toBe(true)
  return work
}

describe('the content track', () => {
  let report: BuildReport
  let tasks: Task[]
  beforeAll(async () => {
    report = await build({ commit: 'test', root, limit: 2 })
    tasks = loadTasks(root, 'content')
  }, 60_000)

  it('builds tasks of the format through a funnel that only narrows', () => {
    expect(tasks.map((t) => t.meta.id)).toEqual([...report.tasks].sort())
    expect(tasks).toHaveLength(2)
    const n = report.funnel.map((s) => s.n)
    expect(n).toEqual([...n].sort((a, b) => b - a))
    // the last stage counts every task the world gives, whatever the limit
    expect(n[n.length - 1]).toBeGreaterThanOrEqual(tasks.length)
    for (const t of tasks) {
      expect(lintTask(t), t.meta.id).toEqual([])
      expect(t.meta).toMatchObject({ track: 'content', source: 'heldout', judge: true, network: 'no-network', artifacts: ['/app/out'] })
    }
  })

  it('states in the instruction every minimum the scorecard holds a map to, and shows no map near the one asked for', () => {
    for (const t of tasks) {
      const card = JSON.parse(readFileSync(join(t.dir, 'tests', 'scorecard.json'), 'utf8')) as ContentScorecard
      const instruction = readFileSync(join(t.dir, 'instruction.md'), 'utf8')
      expect(card.requires.length).toBeGreaterThan(0)
      expect(card.requires.length).toBeLessThanOrEqual(8)
      for (const r of card.requires) expect(instruction, `${t.meta.id}: ${r.id}`).toMatch(new RegExp(`At least ${r.min} (objects? of type|cells of the terrain) \`${r.id}\``))
      expect(instruction).toContain(`${card.bounds.width[0]} to ${card.bounds.width[1]} cells wide and ${card.bounds.height[0]} to ${card.bounds.height[1]} cells high`)
      expect(JSON.parse(readFileSync(join(t.dir, 'environment', 'workspace', 'brief.json'), 'utf8'))).toEqual({ split: 'map', map: card.map, name: card.name, kind: card.kind, bounds: card.bounds, requires: card.requires, maxObjects: card.maxObjects, layout: card.layout })
      // the answer is in the solution and the tests, and nowhere in what the agent is given
      const answer = readFileSync(join(t.dir, 'solution', 'map.json'), 'utf8')
      expect(readFileSync(join(t.dir, 'tests', 'reference.json'), 'utf8')).toBe(answer)
      expect(JSON.stringify(Object.keys(JSON.parse(answer)))).toBe('["map","entities"]')
    }
  })

  it('passes the reference, refuses nothing submitted, and catches every break with its own check', async () => {
    for (const t of tasks) {
      const v = await validateTask(t)
      expect(v.notes.filter((n) => !n.startsWith('pending')), t.meta.id).toEqual([])
      expect(v).toMatchObject({ oracle: true, nop: true, missed: [] })
      expect(v.breaks).toBe(breaks(t).length)
      expect(breaks(t).map((b) => b.expect)).toEqual(expect.arrayContaining(['file', 'known', 'size', 'navigation', 'features', 'original']))
    }
  }, 60_000)

  it('leaves the reward to the judge when the program checks hold: pending without one, 1 or 0 by its checklist', async () => {
    for (const t of tasks) {
      const work = solved(t)
      // the checks the agent can run are the verifier's program checks
      expect(selfCheck(work).map((c) => [c.id, c.ok])).toEqual([['file', true], ['known', true], ['size', true], ['navigation', true], ['features', true], ['layout', true], ['original', true]])
      const pending = await gradeSubmission(t, work)
      expect(pending.pending).toBeTruthy()
      expect(pending.reward).toBe(0)
      expect(pending.checks.every((c) => c.ok && c.basis !== 'judge')).toBe(true)

      let seen: JudgeInput | undefined
      const yes = await gradeSubmission(t, work, scriptedJudge((_q, i) => { seen = i; return true }))
      expect(yes.reward).toBe(1)
      expect(yes.pending).toBeUndefined()
      expect(yes.metrics.judge).toBe(1)
      expect(yes.checks.filter((c) => c.basis === 'judge').map((c) => c.id)).toEqual(['judge:place', 'judge:layout', 'judge:placement', 'judge:finished'])
      // the judge is shown two plans, the submission's and the authors', and told what the colours are
      expect(seen!.images).toHaveLength(2)
      expect(seen!.brief).toContain('Key to the plans')
      const plan = join(work, 'plan.png')
      writeFileSync(plan, seen!.images[0].png)
      const raster = loadPng(plan)
      const map = JSON.parse(readFileSync(join(t.dir, 'solution', 'map.json'), 'utf8')).map as { width: number; height: number }
      expect(raster.w / map.width).toBe(raster.h / map.height)
      expect(raster.w / map.width).toBeGreaterThanOrEqual(6)

      const no = await gradeSubmission(t, work, scriptedJudge(() => false))
      expect(no.reward).toBe(0)
      expect(no.metrics.judge).toBe(0)
      // one refused question is enough: the bar is the whole checklist
      expect((await gradeSubmission(t, work, scriptedJudge((q) => q.id !== 'layout'))).reward).toBe(0)
    }
  }, 60_000)

  it('does not call the judge on a map the program refuses', async () => {
    const t = tasks[0]
    const work = solved(t)
    breaks(t).find((b) => b.id === 'emptied')!.apply(work)
    let asked = 0
    const g = await gradeSubmission(t, work, scriptedJudge(() => { asked++; return true }))
    expect(asked).toBe(0)
    expect(g.reward).toBe(0)
    expect(g.checks.find((c) => c.id === 'features')?.ok).toBe(false)
  })
})
