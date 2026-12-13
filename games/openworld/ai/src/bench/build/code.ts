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
const has = (sha: string, path: string): boolean => { try { git(['cat-file', '-e', `${sha}:${path}`]); return true } catch { return false } }

export async function build(o: BuildOptions): Promise<BuildReport> {
  const defs = historyDefs()
  const tasks: string[] = []
  let solvable = 0
  for (const d of defs) {
    if (o.limit && tasks.length >= o.limit) break
    const solution = git(['diff', '--binary', d.parent, d.sha, '--', ...d.code])
    if (!solution.trim()) continue
    solvable++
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
      tags: [d.rung, ...d.areas, `${d.lines}-lines`], artifacts: ['/app/packages', '/app/games'], agentTimeout: 3600, verifierTimeout: 1200, network: 'no-network',
    }
    const instruction = [
      readFileSync(join(HISTORY, d.id, 'ISSUE.md'), 'utf8').trim(),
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
      { stage: 'whose change to the code is a patch (tasks)', n: solvable },
    ],
  }
}
