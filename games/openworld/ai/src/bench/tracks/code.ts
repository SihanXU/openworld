// The code track: the agent changes the engine's and the game's own code to resolve an issue.
//
// A task is a commit of this repository's history (games/openworld/ai/src/ladder.ts mined and validated them): the
// agent gets the repository as it was before the commit and the issue, and edits the code. The verifier lays the
// commit's test files over the result and runs them: the tests the commit made pass must pass, and those that
// passed before must still pass (code-verify.ts, which also runs alone inside the task's image).

import { appendFileSync, existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gradeOf, type Grade, type Task } from '../task.ts'
import type { BreakCase, GradeInput } from '../harness.ts'
import { verify } from './code-verify.ts'

export interface CodeSpec { sha: string; parent: string; lock: string }

export async function grade(i: GradeInput): Promise<Grade> {
  const v = verify(i.tests, i.work)
  return gradeOf(v.checks, v.metrics)
}

/** The repository at the commit's parent, with the dependencies of its lockfile (installed once per lockfile). */
export async function workspace(env: string, out: string): Promise<void> {
  const spec = JSON.parse(readFileSync(join(env, 'spec.json'), 'utf8')) as CodeSpec
  // the ladder's own workspace: the same files and dependencies its validation ran the task's tests in
  const ladder = await import('../../ladder.ts')
  ladder.workspace(spec.parent, out)
  ladder.linkDeps(out, ladder.deps(spec), ladder.workspaceDirs(spec.parent))
}

/** The code files the reference changes. */
const touched = (task: Task): string[] => [...readFileSync(join(task.dir, 'solution', 'solution.patch'), 'utf8').matchAll(/^\+\+\+ b\/(.+)$/gm)].map((m) => m[1])

export function breaks(task: Task): BreakCase[] {
  // every code file the reference changes, left unparsable: the tests the commit made pass load at least one of them
  const files = touched(task).filter((f) => /\.(ts|mjs|js)$/.test(f))
  return files.length
    ? [{ id: 'does-not-compile', expect: 'fail_to_pass', apply: (w) => { for (const f of files) if (existsSync(join(w, f))) appendFileSync(join(w, f), '\nexport const broken: number = (\n') } }]
    : []
}
