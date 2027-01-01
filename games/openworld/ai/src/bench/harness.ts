// What a track is to the harness, and the checks a task must pass before it counts (docs/bench.md §6):
// the reference solution earns the reward, a submission of nothing earns none, and each way the track knows
// of breaking the reference is caught by the check that should catch it.

import { cpSync, existsSync, mkdtempSync, rmSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { Judge } from './judge.ts'
import type { Grade, Task, Track } from './task.ts'

export interface GradeInput {
  /** The task's tests/ directory: the hidden scorecard and references. */
  tests: string
  /** The verifier's copy of the workspace, holding the agent's artifacts and otherwise as the image built it. */
  work: string
  judge?: Judge
}

/** A way of spoiling a correct submission, and the check that must then fail. */
export interface BreakCase {
  id: string
  expect: string
  apply(work: string): void
}

export interface BuildOptions { commit: string; root: string; limit?: number }
export interface BuildReport {
  track: Track
  /** From candidates to tasks, stage by stage: the construction funnel the paper reports. */
  funnel: { stage: string; n: number }[]
  tasks: string[]
  /** What a track wants kept beside its funnel (what was dropped, and why). */
  notes?: Record<string, unknown>
}

export interface TrackModule {
  /** The agent's starting directory, from the task's environment/ files (the Dockerfile runs the same). */
  workspace(env: string, out: string): void | Promise<void>
  grade(i: GradeInput): Promise<Grade>
  breaks?(task: Task): BreakCase[]
}

export const trackModule = async (track: Track): Promise<TrackModule> => (await import(`./tracks/${track}.ts`)) as TrackModule
export const trackBuilder = async (track: Track): Promise<(o: BuildOptions) => Promise<BuildReport>> => (await import(`./build/${track}.ts`)).build

const scratch = (id: string) => mkdtempSync(join(tmpdir(), `owb-${id.replace(/[^a-z0-9]/gi, '-').slice(0, 40)}-`))

/** The reference solution, run where an oracle agent would run it: in the workspace, with the task's solution/ at hand. */
export function solve(task: Task, work: string): { ok: boolean; out: string } {
  const r = spawnSync('bash', [join(task.dir, 'solution', 'solve.sh')], { cwd: work, env: { ...process.env, SOLUTION_DIR: join(task.dir, 'solution'), APP_DIR: work }, encoding: 'utf8', timeout: 600_000 })
  return { ok: r.status === 0, out: `${r.stdout ?? ''}${r.stderr ?? ''}` }
}

/**
 * A submission graded as the verifier grades it: a fresh workspace, into which only the task's artifacts are
 * copied from what the agent left (so nothing else the agent touched reaches the grader).
 */
export async function gradeSubmission(task: Task, agentDir: string, judge?: Judge): Promise<Grade> {
  const mod = await trackModule(task.meta.track)
  const work = scratch(task.meta.id)
  try {
    await mod.workspace(join(task.dir, 'environment'), work)
    for (const a of task.meta.artifacts) {
      const rel = a.replace(/^\/app\/?/, '')
      if (existsSync(join(agentDir, rel))) cpSync(join(agentDir, rel), join(work, rel), { recursive: true, force: true })
    }
    return await mod.grade({ tests: join(task.dir, 'tests'), work, judge })
  } finally {
    rmSync(work, { recursive: true, force: true })
  }
}

export interface Validity {
  id: string
  track: Track
  /** The reference solution earns the reward (or, where a judge decides and none ran, passes every program check). */
  oracle: boolean
  /** Nothing submitted earns nothing. */
  nop: boolean
  /** Break cases whose check did not fail. */
  missed: string[]
  breaks: number
  notes: string[]
}

const hardOk = (g: Grade) => g.checks.filter((c) => c.basis !== 'judge').every((c) => c.ok) && g.checks.some((c) => c.basis !== 'judge')

/** The three checks of §6 on one task, natively (no container): what CI runs on every task. */
export async function validateTask(task: Task, judge?: Judge): Promise<Validity> {
  const mod = await trackModule(task.meta.track)
  const notes: string[] = []
  const fresh = async () => { const w = scratch(task.meta.id); await mod.workspace(join(task.dir, 'environment'), w); return w }
  const tests = join(task.dir, 'tests')
  const dirs: string[] = []
  try {
    const empty = await fresh(); dirs.push(empty)
    const nopGrade = await mod.grade({ tests, work: empty, judge })
    const nop = nopGrade.reward === 0 && !hardOk(nopGrade)
    if (!nop) notes.push('a submission of nothing is not refused')

    const solved = await fresh(); dirs.push(solved)
    const s = solve(task, solved)
    if (!s.ok) notes.push(`solve.sh failed: ${s.out.trim().split('\n').pop()}`)
    const g = await mod.grade({ tests, work: solved, judge })
    const oracle = s.ok && (g.pending ? hardOk(g) : g.reward === 1)
    if (!oracle) notes.push(`reference refused: ${g.checks.filter((c) => !c.ok).map((c) => `${c.id}${c.observed ? ` (${c.observed})` : ''}`).join('; ') || 'no checks'}`)
    if (g.pending) notes.push(`pending: ${g.pending}`)

    const missed: string[] = []
    const cases = mod.breaks?.(task) ?? []
    for (const b of cases) {
      const w = await fresh(); dirs.push(w)
      solve(task, w)
      b.apply(w)
      const bg = await mod.grade({ tests, work: w, judge })
      if (bg.checks.find((c) => c.id === b.expect)?.ok !== false || bg.reward !== 0) missed.push(b.id)
    }
    return { id: task.meta.id, track: task.meta.track, oracle, nop, missed, breaks: cases.length, notes }
  } finally {
    for (const d of dirs) rmSync(d, { recursive: true, force: true })
  }
}
