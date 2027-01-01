// The art track's other splits, on tasks built here from the game's own pictures: a sprite (one picture that is not
// an item icon) and a set (several pictures that must agree). Each must show what every task shows (the reference
// passes, nothing fails, each break is caught), say in RULES.md exactly what the verifier holds it to, keep the
// answer out of the workspace, and leave the reward to the judge once the program checks hold.

import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { build } from '../src/bench/build/art.ts'
import { solve, validateTask } from '../src/bench/harness.ts'
import { compare, loadPng, type Raster } from '../src/bench/image.ts'
import { scriptedJudge, type JudgeInput } from '../src/bench/judge.ts'
import { lintTask, loadTasks, type Task } from '../src/bench/task.ts'
import * as art from '../src/bench/tracks/art.ts'

const root = mkdtempSync(join(tmpdir(), 'owb-art-test-'))
afterAll(() => rmSync(root, { recursive: true, force: true }))

const card = (t: Task) => JSON.parse(readFileSync(join(t.dir, 'tests', 'scorecard.json'), 'utf8')) as art.ArtScorecard
const text = (t: Task, f: string) => readFileSync(join(t.dir, f), 'utf8')
const pngsUnder = (dir: string): string[] => (existsSync(dir) ? readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? pngsUnder(join(dir, f)) : f.endsWith('.png') ? [join(dir, f)] : [])) : [])
/** A fresh workspace of the task with the reference solution in it. */
const solved = (t: Task, name: string): string => {
  const work = join(root, name)
  rmSync(work, { recursive: true, force: true })
  art.workspace(join(t.dir, 'environment'), work)
  expect(solve(t, work).ok).toBe(true)
  return work
}
/** What every task of the new splits owes: the format, the three validity checks, its rules in words, no answer in the workspace. */
async function sound(t: Task, split: art.Split): Promise<void> {
  const c = card(t)
  expect(lintTask(t)).toEqual([])
  expect(c.split).toBe(split)
  expect(t.meta.id.startsWith(`${split}-${c.category}-`)).toBe(true)
  expect(t.meta.tags).toContain(split)
  expect(t.meta.artifacts).toEqual(['/app/out'])
  const v = await validateTask(t)
  expect([v.oracle, v.nop, v.missed]).toEqual([true, true, []])
  expect(v.breaks).toBeGreaterThanOrEqual(8)
  // the rules the agent reads are written from the rules the verifier uses, and the instruction names the same size
  expect(text(t, 'environment/workspace/RULES.md')).toBe(art.rulesText(c))
  expect(text(t, 'instruction.md')).toContain(`${c.rules!.w}x${c.rules!.h}`)
  for (const n of c.pictures!) expect(text(t, 'instruction.md')).toContain(`out/${n}.png`)
  for (const f of ['instruction.md', 'environment/workspace/RULES.md', 'environment/workspace/ART.md']) expect(text(t, f)).not.toContain(String.fromCharCode(0x2014))
  // nothing shown is the picture asked for, a recolour of it, or another state of it
  const k = { solid: c.rules!.solid, quant: c.rules!.quant }
  const shown = pngsUnder(join(t.dir, 'environment', 'workspace', 'style')).map((p) => loadPng(p))
  expect(shown.length).toBeGreaterThan(0)
  for (const n of c.pictures!) {
    const reference = loadPng(join(t.dir, 'tests', 'reference', `${n}.png`))
    for (const s of shown) if (s.w === reference.w && s.h === reference.h) expect(compare(reference, s, k).silhouette).toBeLessThan(0.75)
  }
  expect(pngsUnder(join(t.dir, 'environment', 'workspace', 'out'))).toEqual([])
  // the image is built as the icons' is: from the repository, without the game's assets
  expect(text(t, 'environment/Dockerfile')).toMatch(/FROM node:22-bookworm AS source[^]*COPY workspace\/ \/app\//)
  expect(text(t, 'environment/Dockerfile')).not.toContain('public/assets')
}

describe('the sprite split: one picture that is not an item icon', () => {
  let tasks: Task[] = []
  let report: Awaited<ReturnType<typeof build>>
  beforeAll(async () => { report = await build({ commit: 'test', root, splits: ['sprite'], limit: 4 }); tasks = loadTasks(root, 'art').filter((t) => t.meta.id.startsWith('sprite-')) })

  it('builds a task from each category, with a funnel that ends in the tasks a full build makes', () => {
    expect(tasks.map((t) => card(t).category).sort()).toEqual(['fixture-tall', 'fixture-tile', 'fixture-wide', 'skill'])
    const stages = report.funnel.filter((s) => s.stage.startsWith('sprite: '))
    expect(stages.length).toBeGreaterThanOrEqual(4)
    for (let i = 1; i < stages.length; i++) expect(stages[i].n).toBeLessThanOrEqual(stages[i - 1].n)
    expect(stages[stages.length - 1].stage).toContain('(tasks)')
    expect(report.funnel.some((s) => s.stage.startsWith('icon: '))).toBe(false)
  })

  it('is well formed and valid: the reference passes, nothing fails, every break is caught', async () => {
    for (const t of tasks) await sound(t, 'sprite')
  })

  it('holds a picture to its category\'s size and bounds, which differ from the icons\'', () => {
    const sizes = tasks.map((t) => `${card(t).rules!.w}x${card(t).rules!.h}`)
    expect(sizes).toContain('64x64')
    expect(sizes).toContain('16x16')
    expect(new Set(sizes).size).toBeGreaterThanOrEqual(3)
    for (const t of tasks) {
      const r = card(t).rules!
      expect(r.maxDrawn).toBeLessThan(r.w * r.h)
      expect(r.minDrawn).toBeGreaterThan(r.maxColours)
    }
  })

  it('leaves the reward to the judge once the program checks hold: pending without one, 1 or 0 with one', async () => {
    const t = tasks.find((x) => card(x).category === 'skill')!
    const work = solved(t, 'sprite-work'), tests = join(t.dir, 'tests')
    const none = await art.grade({ tests, work })
    expect([none.reward, !!none.pending, none.checks.every((c) => c.ok), none.metrics.silhouette_iou]).toEqual([0, true, true, 1])
    let seen: JudgeInput | undefined
    const yes = await art.grade({ tests, work, judge: scriptedJudge((_q, i) => { seen = i; return true }) })
    expect([yes.reward, yes.pending, yes.metrics.judge]).toEqual([1, undefined, 1])
    expect(seen!.images.length).toBe(3)
    expect(seen!.rubric.map((q) => q.id)).toEqual(['recognizable', 'style', 'subject', 'craft'])
    const no = await art.grade({ tests, work, judge: scriptedJudge((q) => q.id !== 'recognizable') })
    expect([no.reward, no.metrics.judge, no.checks.find((c) => c.id === 'judge:recognizable')?.ok]).toEqual([0, 0.75, false])
  })
})

describe('the set split: several pictures that must agree', () => {
  let tasks: Task[] = []
  let report: Awaited<ReturnType<typeof build>>
  beforeAll(async () => { report = await build({ commit: 'test', root, splits: ['set'], limit: 3 }); tasks = loadTasks(root, 'art').filter((t) => t.meta.id.startsWith('set-')) })
  const of = (category: string) => tasks.find((t) => card(t).category === category)!
  /** The reference spoiled one way, graded: the checks that then fail. */
  const spoiled = async (t: Task, id: string): Promise<string[]> => {
    const b = art.breaks(t).find((x) => x.id === id)!
    const work = solved(t, `set-${id}`)
    b.apply(work)
    const g = await art.grade({ tests: join(t.dir, 'tests'), work, judge: scriptedJudge(() => true) })
    expect(g.reward).toBe(0)
    expect(g.checks.find((c) => c.id === b.expect)?.ok).toBe(false)
    return g.checks.filter((c) => !c.ok).map((c) => c.id)
  }

  it('builds a crop\'s stages, a gear set and a creature\'s walk, and drops what cannot be a task in its funnel', () => {
    expect(tasks.map((t) => card(t).category).sort()).toEqual(['crop', 'gear', 'walk'])
    expect([card(of('crop')).pictures, card(of('walk')).pictures!.length, card(of('walk')).set!.chains.length]).toEqual([['sprout', 'young', 'ripe'], 16, 4])
    const stages = report.funnel.filter((s) => s.stage.startsWith('set: '))
    for (let i = 1; i < stages.length; i++) expect(stages[i].n).toBeLessThanOrEqual(stages[i - 1].n)
    expect(stages[stages.length - 1].n).toBeLessThan(stages[0].n)
    expect(stages[stages.length - 1].stage).toContain('(tasks)')
  })

  it('is well formed and valid: the reference passes, nothing fails, every break is caught', async () => {
    for (const t of tasks) {
      await sound(t, 'set')
      expect(art.breaks(t).filter((b) => b.expect.startsWith('set:')).length).toBeGreaterThanOrEqual(2)
    }
  })

  it('states every rule across the pictures in numbers, from thresholds the authors\' own sets pass', () => {
    for (const t of tasks) {
      const c = card(t), rules = text(t, 'environment/workspace/RULES.md')
      expect(rules).toContain('## The pictures against each other')
      for (const n of c.pictures!) expect(rules).toContain(`${n} at least ${Math.round(c.set!.minShared[n] * 100)}%`)
      expect(rules).toContain(`at most ${c.set!.maxColours} colours`)
      expect(rules).toContain(`differ in at least ${c.set!.minDiffer} of the ${c.rules!.w * c.rules!.h} pixels`)
      if (c.set!.minOverlap !== undefined) expect(rules).toContain(`at least ${c.set!.minOverlap.toFixed(2)} of the pixels drawn in either`)
      const reference: Record<string, Raster> = Object.fromEntries(c.pictures!.map((n) => [n, loadPng(join(t.dir, 'tests', 'reference', `${n}.png`))]))
      expect(art.setFindings(c.pictures!, reference, c.rules!, c.set!).findings.map((f) => [f.id, f.ok]).filter(([, ok]) => !ok)).toEqual([])
    }
    // the gear sets keep one palette (exact colours), the crops' stages grow, a walk's frames follow one another in a loop
    expect([card(of('gear')).set!.distinct, card(of('gear')).set!.chains, card(of('gear')).rules!.quant]).toEqual(['all', [], 1])
    expect(card(of('crop')).set!.area![0][0]).toBeGreaterThan(1)
    expect([card(of('walk')).set!.cyclic, card(of('walk')).set!.distinct]).toEqual([true, 'chain'])
  })

  it('catches by the pictures held against each other what no single picture shows', async () => {
    // one picture in another palette: every picture is still a sound drawing, and only the shared palette fails
    for (const t of tasks) expect(await spoiled(t, 'recoloured')).toEqual(['set:palette'])
    // two pictures the same
    expect(await spoiled(of('gear'), 'twin')).toEqual(['set:distinct'])
    expect(await spoiled(of('walk'), 'twin')).toEqual(['set:distinct'])
    // a picture of another set in this one's place
    expect(await spoiled(of('gear'), 'foreign')).toEqual(['set:palette'])
    expect(await spoiled(of('walk'), 'foreign')).toContain('set:palette')
    // the stages out of order, and a stage or a frame off its place
    expect(await spoiled(of('crop'), 'out-of-order')).toContain('set:area')
    expect(await spoiled(of('crop'), 'jumped')).toEqual(['set:overlap'])
    expect(await spoiled(of('walk'), 'jumped')).toContain('set:overlap')
    // and still what a single picture shows: one frame missing, one a copy of a frame it was shown
    expect(await spoiled(of('walk'), 'removed')).toEqual(['file'])
    expect(await spoiled(of('gear'), 'copied')).toContain('original')
  })

  it('leaves the reward to the judge, who is shown the set, the authors\' own and the example sets', async () => {
    for (const t of tasks) {
      const work = solved(t, 'set-work'), tests = join(t.dir, 'tests')
      const none = await art.grade({ tests, work })
      expect([none.reward, !!none.pending, none.checks.every((c) => c.ok), none.metrics.pictures]).toEqual([0, true, true, card(t).pictures!.length])
      let seen: JudgeInput | undefined
      const yes = await art.grade({ tests, work, judge: scriptedJudge((_q, i) => { seen = i; return true }) })
      expect([yes.reward, yes.metrics.judge]).toEqual([1, 1])
      expect(seen!.images.map((m) => m.label.split(/[,:]/)[0])).toEqual(['the submitted set', 'the game\'s own drawing of the same set', 'other complete sets of the same kind from the game'])
      // the reference solution is the authors' set: the judge sees the same picture twice
      expect(seen!.images[0].png.equals(seen!.images[1].png)).toBe(true)
      expect(seen!.rubric.map((q) => q.id)).toEqual(['recognizable', 'one-thing', { crop: 'stages', gear: 'pieces', walk: 'motion' }[card(t).category!], 'style', 'craft'])
      const no = await art.grade({ tests, work, judge: scriptedJudge((q) => q.id !== 'one-thing') })
      expect([no.reward, no.metrics.judge, no.checks.find((c) => c.id === 'judge:one-thing')?.ok]).toEqual([0, 0.8, false])
    }
  })
})

describe('the three splits in one build', () => {
  it('makes the icons first, under the ids they had, then the sprites, then the sets', async () => {
    const all = mkdtempSync(join(tmpdir(), 'owb-art-order-'))
    try {
      const first = await build({ commit: 'test', root: all, limit: 3 })
      expect(first.tasks.length).toBe(3)
      expect(first.tasks.some((id) => /^(sprite|set)-/.test(id))).toBe(false)
      expect(loadTasks(all, 'art').every((t) => card(t).split === undefined && t.meta.tags[0] === 'icon')).toBe(true)
      expect(first.funnel.map((s) => s.stage.split(':')[0]).filter((s, i, xs) => xs.indexOf(s) === i)).toEqual(['icon', 'sprite', 'set'])
    } finally {
      rmSync(all, { recursive: true, force: true })
    }
  })
})
