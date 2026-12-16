// The content track's two splits beyond what bench-content.test.ts holds: a map too large for the engine's own
// trial (walked by the benchmark), the layout rules and the bare box they are there to refuse, and a crop
// (graded by farming it with the world's rules, with no judge). One task of each is built from the world as it is.

import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { trialCreationMap, type RawChunk } from '@openworld/engine'
import { buildMaps } from '../src/bench/build/content.ts'
import { buildCrops, type Part } from '../src/bench/build/content-crop.ts'
import { gradeSubmission, solve, validateTask } from '../src/bench/harness.ts'
import { scriptedJudge } from '../src/bench/judge.ts'
import { lintTask, loadTasks, type Task } from '../src/bench/task.ts'
import { MAP, bootWorld, breaks, engineTakes, selfCheck, workspace, type ContentScorecard } from '../src/bench/tracks/content.ts'
import { ruleSaid, walkMap } from '../src/bench/tracks/content-layout.ts'
import type { CropScorecard } from '../src/bench/tracks/content-crop.ts'

const root = mkdtempSync(join(tmpdir(), 'owb-content2-'))
const dirs: string[] = [root]
afterAll(() => { for (const d of dirs) rmSync(d, { recursive: true, force: true }) })

/** A town larger than the engine's trial takes, a house within it, and a crop that bears again. */
const LARGE = 'fairweight', HOUSE = 'meadow-cook', CROP = 'crop-tomato'

const solved = (task: Task): string => {
  const work = mkdtempSync(join(tmpdir(), 'owb-content2-work-'))
  dirs.push(work)
  workspace(join(task.dir, 'environment'), work)
  expect(solve(task, work).ok).toBe(true)
  return work
}
const cardOf = <T,>(t: Task): T => JSON.parse(readFileSync(join(t.dir, 'tests', 'scorecard.json'), 'utf8')) as T
const narrows = (p: Part) => { const n = p.funnel.map((s) => s.n); expect(n).toEqual([...n].sort((a, b) => b - a)) }

describe('the content track, its splits', () => {
  let maps: Part, crops: Part
  let task: Record<string, Task>
  beforeAll(() => {
    maps = buildMaps({ commit: 'test', root }, Infinity, [LARGE, HOUSE])
    crops = buildCrops({ commit: 'test', root }, Infinity, [CROP])
    task = Object.fromEntries(loadTasks(root, 'content').map((t) => [t.meta.id, t]))
  }, 60_000)

  it('builds each split through its own funnel, and says what it measured', () => {
    expect(Object.keys(task).sort()).toEqual([CROP, LARGE, HOUSE].sort())
    expect([...maps.tasks, ...crops.tasks].sort()).toEqual(Object.keys(task).sort())
    for (const [split, part] of [['map', maps], ['crop', crops]] as const) {
      narrows(part)
      for (const s of part.funnel) expect(s.stage.startsWith(`${split}: `)).toBe(true)
    }
    for (const t of Object.values(task)) expect(lintTask(t), t.meta.id).toEqual([])
    expect(task[LARGE].meta).toMatchObject({ track: 'content', judge: true, artifacts: ['/app/out'] })
    expect(task[LARGE].meta.tags.slice(0, 2)).toEqual(['map', 'town'])
    expect(task[CROP].meta.tags[0]).toBe('crop')
    // a crop is graded by the program alone
    expect(task[CROP].meta.judge).toBeUndefined()
    const notes = maps.notes as { trial: { walkAgreesWithEngine: string; largerThatPass: number }; layout: { rules: Record<string, unknown[]> }; before: { tasks: number }; after: { tasks: number; kind: Record<string, number> } }
    // the benchmark's walk is let near a large map only because it agrees with the engine wherever both can be asked
    const [agreed, compared] = notes.trial.walkAgreesWithEngine.match(/\d+/g)!.map(Number)
    expect(agreed).toBe(compared)
    expect(compared).toBeGreaterThan(100)
    expect(notes.trial.largerThatPass).toBeGreaterThan(0)
    expect(notes.after.tasks).toBe(maps.funnel[maps.funnel.length - 1].n)
    // no kind of map is more than three in five of the split
    expect(Math.max(...Object.values(notes.after.kind)) / notes.after.tasks).toBeLessThan(0.6)
    for (const kind of ['interior', 'dungeon', 'field', 'wild', 'settlement']) expect(notes.layout.rules[kind].length, kind).toBeGreaterThanOrEqual(3)
  })

  it('takes a map larger than the engine\'s trial does, and walks it as the engine would', async () => {
    const t = task[LARGE]
    const card = cardOf<ContentScorecard>(t)
    const answer = JSON.parse(readFileSync(join(t.dir, 'solution', 'map.json'), 'utf8')) as RawChunk
    expect(engineTakes(answer)).toBe(false)
    expect(Math.max(answer.map.width, answer.map.height)).toBeGreaterThan(MAP.maxSide)
    expect(card.maxObjects).toBeGreaterThanOrEqual(answer.entities.length)
    // the engine refuses the map for its size alone, so the benchmark's walk is what tries it
    const work = solved(t)
    const { world, eng } = bootWorld(join(work, 'world.json'))
    const engine = trialCreationMap(eng, { id: 'submission', revision: 1, raw: answer }, world.chars)
    expect(engine.ok).toBe(false)
    expect(engine.errors.join(' ')).toMatch(/5.32 cells|at most 64/)
    expect(walkMap(eng, answer, world.chars)).toMatchObject({ ok: true, errors: [] })
    const navigation = selfCheck(work).find((c) => c.id === 'navigation')!
    expect(navigation.ok).toBe(true)
    expect(navigation.observed).toContain('walked by the benchmark')
    // what an instruction of a large map says stays short: the minimums are capped, and every rule is a line
    const instruction = readFileSync(join(t.dir, 'instruction.md'), 'utf8')
    expect(card.requires.length).toBeLessThanOrEqual(8)
    expect(instruction).toContain(`with at most ${card.maxObjects} objects`)
    for (const r of card.layout!) expect(instruction).toContain(`- ${ruleSaid(r)}`)
    expect(instruction.split('\n').length).toBeLessThan(45)

    const v = await validateTask(t)
    expect(v.notes.filter((n) => !n.startsWith('pending'))).toEqual([])
    expect(v).toMatchObject({ oracle: true, nop: true, missed: [], breaks: breaks(t).length })
    // sealed and walled in are caught by the walk, where the engine's trial cannot be asked
    expect(breaks(t).filter((b) => b.expect === 'navigation').length).toBeGreaterThanOrEqual(2)
    expect((await gradeSubmission(t, work)).pending).toBeTruthy()
    expect((await gradeSubmission(t, work, scriptedJudge(() => true))).reward).toBe(1)
    expect((await gradeSubmission(t, work, scriptedJudge(() => false))).reward).toBe(0)
  }, 60_000)

  it('agrees with the engine\'s trial on a map both take, whole and broken', () => {
    const t = task[HOUSE]
    for (const b of [undefined, ...breaks(t).filter((b) => b.expect === 'navigation')]) {
      const work = solved(t)
      b?.apply(work)
      const { world, eng } = bootWorld(join(work, 'world.json'))
      const raw = JSON.parse(readFileSync(join(work, 'out', 'map.json'), 'utf8')) as RawChunk
      const engine = trialCreationMap(eng, { id: 'submission', revision: 1, raw }, world.chars)
      const walk = walkMap(eng, raw, world.chars)
      expect(walk.ok, b?.id).toBe(engine.ok)
      expect(walk.ok).toBe(!b)
      expect(walk.errors, b?.id).toEqual(engine.errors)
      expect(walk.entry).toEqual(engine.entry)
    }
  })

  it('refuses a bare walled box with the required things in a row, by the layout rules and by nothing else', async () => {
    for (const id of [HOUSE, LARGE]) {
      const t = task[id]
      const box = breaks(t).find((b) => b.id === 'bare-box')!
      expect(box.expect).toBe('layout')
      const work = solved(t)
      box.apply(work)
      const raw = JSON.parse(readFileSync(join(work, 'out', 'map.json'), 'utf8')) as RawChunk
      // a box: every cell of the outer ring is closed, and no wall stands inside to make a room
      expect(raw.map.rows[0]).toBe(raw.map.rows[0][0].repeat(raw.map.width))
      const checks = selfCheck(work)
      // every minimum is met and the game walks it: the hole docs/bench.md §10 names
      expect(checks.filter((c) => !c.ok).map((c) => c.id), id).toEqual(['layout'])
      expect(checks.find((c) => c.id === 'layout')!.observed).toMatch(/^(line|touching|empty|parts|doorways|floors) /)
      // and the judge is not asked about it
      let asked = 0
      const g = await gradeSubmission(t, work, scriptedJudge(() => { asked++; return true }))
      expect(g.reward).toBe(0)
      expect(asked).toBe(0)
    }
  }, 60_000)

  it('grades a crop by farming it: the authors\' types pass, every break is caught, and nothing of the answer is given', async () => {
    const t = task[CROP]
    const card = cardOf<CropScorecard>(t)
    expect(card).toMatchObject({ split: 'crop', crop: 'tomato', perennial: true })
    const v = await validateTask(t)
    expect(v.notes).toEqual([])
    expect(v).toMatchObject({ oracle: true, nop: true, missed: [], breaks: breaks(t).length })
    expect(breaks(t).map((b) => b.expect)).toEqual(expect.arrayContaining(['file', 'loads', 'sows', 'grows', 'harvest', 'habit', 'food', 'economy']))

    const work = solved(t)
    expect(selfCheck(work).map((c) => [c.id, c.ok])).toEqual([['file', true], ['loads', true], ['sows', true], ['grows', true], ['harvest', true], ['habit', true], ['food', true], ['economy', true]])
    // the program's checks are the whole grade: 1 with no judge, and a judge changes nothing
    const g = await gradeSubmission(t, work)
    expect(g.pending).toBeUndefined()
    expect(g.reward).toBe(1)
    expect(g.checks.some((c) => c.basis === 'judge')).toBe(false)
    expect((await gradeSubmission(t, work, scriptedJudge(() => false))).reward).toBe(1)

    // the world the agent is given holds no type, rule or example that names the crop
    const given = join(t.dir, 'environment', 'workspace')
    const world = JSON.parse(readFileSync(join(given, 'world.json'), 'utf8')) as { ontology: { types: Record<string, unknown> }; rules: unknown[] }
    for (const id of [card.seed, card.produce, card.plant]) expect(world.ontology.types[id]).toBeUndefined()
    expect(world.rules.length).toBeGreaterThan(100)
    const files = ['world.json', 'CROP.md', ...readdirSync(join(given, 'examples')).map((f) => `examples/${f}`)]
    expect(files).toHaveLength(4)
    for (const f of files) {
      const text = readFileSync(join(given, f), 'utf8')
      expect(/(^|[^a-z])tomato([^a-z]|$)/i.test(text), f).toBe(false)
      expect(text.includes(card.name.zh), f).toBe(false)
    }
    // every number the checks hold the crop to is in the instruction
    const instruction = readFileSync(join(t.dir, 'instruction.md'), 'utf8')
    for (const said of [`\`${card.seed}\``, `\`${card.produce}\``, `\`${card.plant}\``, `exactly ${card.waterings[0]} waterings`, `${card.hours[0]} to ${card.hours[1]} game hours`, `${card.food[0]} to ${card.food[1]} hunger`, `${card.worth.perHour[0]} to ${card.worth.perHour[1]}`, `${card.worth.seed[0]} to ${card.worth.seed[1]}`, 'It bears again']) expect(instruction).toContain(said)
  }, 60_000)
})
