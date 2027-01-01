// Code tasks, from the ladder's validated commits (docs/bench.md §4.2; games/openworld/ai/tasks/history, mined by
// ladder.ts): each becomes a task package whose environment is the repository at the commit's parent, whose
// solution is the commit's change to the code, and whose hidden tests are the commit's test files.

import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { HISTORY, git, historyDefs } from '../../ladder.ts'
import { CANARY, REPO_URL, solveSh, writeTask, type TaskMeta } from '../task.ts'
import type { BuildOptions, BuildReport } from '../harness.ts'
import type { CodeSpec } from '../tracks/code.ts'
import type { CodeTests } from '../tracks/code-verify.ts'

const VERIFY = fileURLToPath(new URL('../tracks/code-verify.ts', import.meta.url))
const DIFFICULTY = { R1: 'easy', R2: 'medium', R3: 'hard', R4: 'hard' } as const
/** A task is small enough to read whole: at most this many tests to turn, this many lines changed. */
const CORE = { tests: 20, lines: 800 }
const word = (n: string) => new RegExp(`\\b${n.replace(/\$/g, '\\$')}\\b`)
const EXPORTED = (sign: string) => new RegExp(`^\\${sign}\\s*export\\s+(?:async\\s+)?(?:function\\*?|const|let|class|interface|type|enum)\\s+([A-Za-z_$][\\w$]*)`, 'gm')

/**
 * The names the commit newly exports that its tests use and its issue does not say: a task with one cannot be
 * solved from its issue (the tests import a name the agent was never told), so it is not a task.
 */
export function unnamed(solution: string, tests: string, issue: string): string[] {
  const gone = new Set([...solution.matchAll(EXPORTED('-'))].map((m) => m[1]))
  const fresh = [...new Set([...solution.matchAll(EXPORTED('+'))].map((m) => m[1]))].filter((n) => !gone.has(n))
  const added = tests.split('\n').filter((l) => l.startsWith('+')).join('\n')
  return fresh.filter((n) => word(n).test(added) && !word(n).test(issue))
}

const has = (sha: string, path: string): boolean => { try { git(['cat-file', '-e', `${sha}:${path}`]); return true } catch { return false } }

/** How many tasks the track keeps: enough to tell two agents apart, few enough to run and to read. */
const KEEP = 120
const RUNGS = ['R1', 'R2', 'R3', 'R4']

/**
 * The tasks kept of those that are fit: in turn from each area of the repository, the rarest area first, and inside
 * an area in turn from each rung, the newest commit first. A commit counts under the rarest area it touches, so
 * the engine and the game's screens, where most commits land, do not crowd out the editor, the format or the agent.
 */
export function chosen<T extends { sha: string; areas: string[]; rung: string; date: string }>(fit: T[], keep = KEEP): T[] {
  const count: Record<string, number> = {}
  for (const d of fit) for (const a of d.areas) count[a] = (count[a] ?? 0) + 1
  const rarest = (d: T) => [...d.areas].sort((x, y) => count[x] - count[y] || x.localeCompare(y))[0] ?? 'other'
  const byArea = new Map<string, T[]>()
  for (const d of fit) byArea.set(rarest(d), [...(byArea.get(rarest(d)) ?? []), d])
  // inside an area: R1, R2, R3, R4, R1, ... each rung's newest first
  const queues = [...byArea.entries()].sort((x, y) => x[1].length - y[1].length || x[0].localeCompare(y[0])).map(([, ds]) => {
    const rungs = RUNGS.map((r) => ds.filter((d) => d.rung === r).sort((x, y) => y.date.localeCompare(x.date) || x.sha.localeCompare(y.sha)))
    const out: T[] = []
    while (rungs.some((q) => q.length)) for (const q of rungs) { const d = q.shift(); if (d) out.push(d) }
    return out
  })
  const out: T[] = []
  while (out.length < keep && queues.some((q) => q.length)) for (const q of queues) { const d = q.shift(); if (d && out.length < keep) out.push(d) }
  return out
}

export async function build(o: BuildOptions): Promise<BuildReport> {
  const defs = historyDefs()
  const tasks: string[] = []
  let solvable = 0
  const dropped: { id: string; lacks: string[] }[] = []
  const large: string[] = []
  const fit: { d: (typeof defs)[number]; solution: string; issue: string }[] = []
  for (const d of defs) {
    const solution = git(['diff', '--binary', d.parent, d.sha, '--', ...d.code])
    if (!solution.trim()) continue
    solvable++
    const issue = readFileSync(join(HISTORY, d.id, 'ISSUE.md'), 'utf8')
    const lacks = unnamed(solution, git(['diff', d.parent, d.sha, '--', ...d.tests]), issue)
    if (lacks.length) { dropped.push({ id: d.sha.slice(0, 10), lacks }); continue }
    // a task is small enough to read whole: a person can check its issue against its tests, and a failure can be told
    if (d.FAIL_TO_PASS.length > CORE.tests || d.lines > CORE.lines) { large.push(d.sha.slice(0, 10)); continue }
    fit.push({ d, solution, issue })
  }
  const aligned = fit.length + large.length
  const pick = new Set(chosen(fit.map((f) => f.d)).map((d) => d.sha))
  const left = fit.filter((f) => !pick.has(f.d.sha)).map((f) => f.d.sha.slice(0, 10))
  for (const { d, solution, issue } of fit.filter((f) => pick.has(f.d.sha))) {
    if (o.limit && tasks.length >= o.limit) break
    const id = d.sha.slice(0, 10)
    const tests: Record<string, string | Buffer> = {}
    const kept: string[] = [], deleted: string[] = []
    for (const f of d.tests) {
      if (has(d.sha, f)) { tests[`files/${f}`] = git(['show', `${d.sha}:${f}`]); kept.push(f) } else deleted.push(f)
    }
    tests['code.json'] = JSON.stringify({ tests: kept, deleted, FAIL_TO_PASS: d.FAIL_TO_PASS, PASS_TO_PASS: d.PASS_TO_PASS } satisfies CodeTests, null, 1) + '\n'
    tests['verify.ts'] = readFileSync(VERIFY, 'utf8')
    const meta: TaskMeta = {
      id, track: 'code', system: d.areas[0] ?? 'engine', source: 'history', difficulty: DIFFICULTY[d.rung], commit: d.parent,
      tags: [d.rung, ...d.areas, `${d.lines}-lines`, d.date.slice(0, 10)], artifacts: ['/app/packages', '/app/games'], agentTimeout: 3600, verifierTimeout: 1200, network: 'no-network',
    }
    const instruction = [
      issue.trim(),
      '',
      '## Where you work',
      '',
      'The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.',
      '',
    ].join('\n')
    // one stage: the repository as it was, without its history (the commit that solves the task is the next one)
    const dockerfile = [
      'FROM node:22-bookworm',
      `RUN git clone ${REPO_URL} /app && cd /app && git checkout ${d.parent} && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund`,
      'WORKDIR /app',
      '',
    ].join('\n')
    writeTask({
      meta, instruction, dockerfile,
      environment: { 'spec.json': JSON.stringify({ sha: d.sha, parent: d.parent, lock: d.lock } satisfies CodeSpec, null, 1) + '\n' },
      solve: solveSh(['git apply --whitespace=nowarn "${SOLUTION_DIR:-/solution}/solution.patch"']),
      solution: { 'solution.patch': solution },
      tests,
      test: `#!/bin/bash\n# ${CANARY}\nset -uo pipefail\nmkdir -p /logs/verifier\ncd /app\nnode node_modules/tsx/dist/cli.mjs /tests/verify.ts /tests /app /logs/verifier\n`,
    }, o.root)
    tasks.push(id)
  }
  return {
    track: 'code', tasks,
    funnel: [
      { stage: 'commits the ladder validated (fail-to-pass in 3 runs of 3)', n: defs.length },
      { stage: 'whose change to the code is a patch', n: solvable },
      { stage: 'whose issue names every new exported name its tests use', n: aligned },
      { stage: `that are small enough to read whole: at most ${CORE.tests} fail-to-pass tests and ${CORE.lines} changed lines`, n: fit.length },
      { stage: `kept, in turn from each area of the repository and each rung (at most ${KEEP}; tasks)`, n: tasks.length },
    ],
    notes: { issue_lacks_a_name: dropped, too_large: large, fit_and_not_kept: left },
  }
}
