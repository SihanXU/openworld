// The verifier of a code task, alone in one file with nothing but Node's own modules: it runs in the task's own
// repository at an old commit, where this package does not exist (and must not: the code that solves the task is
// in every later commit). A code task's tests/ holds a copy of this file; tests/test.sh runs it.
//
// It lays the hidden test files over what the agent left (the agent's own edits to those files do not count), runs
// them with the repository's vitest, and holds the result to the task's two lists: every FAIL_TO_PASS test passes,
// and every PASS_TO_PASS test still does (SWE-bench's rule).

import { spawnSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

export interface CodeTests {
  /** Test files the commit added or changed: their content at the commit is under tests/files/. */
  tests: string[]
  /** Test files the commit removed. */
  deleted: string[]
  FAIL_TO_PASS: string[]
  PASS_TO_PASS: string[]
}

export interface CodeCheck { id: string; ok: boolean; basis: 'universal' | 'reference'; observed: string }
export interface CodeVerdict { reward: number; checks: CodeCheck[]; metrics: Record<string, number> }

export function verify(testsDir: string, work: string, timeoutMs = 900_000): CodeVerdict {
  // the test runner names files by their real path: a workspace reached through a link is named as it is
  work = realpathSync(work)
  const card = JSON.parse(readFileSync(join(testsDir, 'code.json'), 'utf8')) as CodeTests
  for (const f of card.tests) {
    const from = join(testsDir, 'files', f)
    if (!existsSync(from)) continue
    mkdirSync(dirname(join(work, f)), { recursive: true })
    copyFileSync(from, join(work, f))
  }
  for (const f of card.deleted) rmSync(join(work, f), { force: true })
  const files = card.tests.filter((f) => existsSync(join(work, f)))
  const report = join(work, '.bench-report.json')
  rmSync(report, { force: true })
  const run = spawnSync(process.execPath, [join(work, 'node_modules', 'vitest', 'vitest.mjs'), 'run', ...files, '--reporter=json', `--outputFile=${report}`], { cwd: work, timeout: timeoutMs, encoding: 'utf8', env: { ...process.env, CI: '1', NO_COLOR: '1' } })
  const status: Record<string, string> = {}
  try {
    const json = JSON.parse(readFileSync(report, 'utf8')) as { testResults?: { name: string; assertionResults?: { fullName: string; status: string }[] }[] }
    for (const f of json.testResults ?? []) for (const a of f.assertionResults ?? []) status[`${relative(work, f.name).split(sep).join('/')}::${a.fullName}`] = a.status
  } catch {
    // no report: the run died before any test (a syntax error, a missing module), or took too long
  }
  rmSync(report, { force: true })
  const passed = (ids: string[]) => ids.filter((t) => status[t] === 'passed').length
  const ran = Object.keys(status).length
  const f2p = passed(card.FAIL_TO_PASS), p2p = passed(card.PASS_TO_PASS)
  const checks: CodeCheck[] = [
    { id: 'tests-run', ok: ran > 0, basis: 'universal', observed: ran ? `${ran} test(s) reported` : run.error || run.signal ? 'the run did not finish in time' : 'no test reported a result' },
    { id: 'fail_to_pass', ok: card.FAIL_TO_PASS.length > 0 && f2p === card.FAIL_TO_PASS.length, basis: 'reference', observed: `${f2p}/${card.FAIL_TO_PASS.length} pass` },
    { id: 'pass_to_pass', ok: p2p === card.PASS_TO_PASS.length, basis: 'reference', observed: `${p2p}/${card.PASS_TO_PASS.length} still pass` },
  ]
  return { reward: checks.every((c) => c.ok) ? 1 : 0, checks, metrics: { fail_to_pass: card.FAIL_TO_PASS.length ? f2p / card.FAIL_TO_PASS.length : 0, pass_to_pass: card.PASS_TO_PASS.length ? p2p / card.PASS_TO_PASS.length : 1 } }
}

// run as the verifier: verify.ts <tests> <work> <out>
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [tests, work, out] = process.argv.slice(2)
  const v = verify(tests, work)
  mkdirSync(out, { recursive: true })
  writeFileSync(join(out, 'reward.json'), JSON.stringify({ reward: v.reward, ...v.metrics }) + '\n')
  writeFileSync(join(out, 'reward.txt'), `${v.reward}\n`)
  writeFileSync(join(out, 'grade.json'), JSON.stringify(v, null, 1) + '\n')
  console.log(`reward ${v.reward}\n${v.checks.map((c) => `${c.ok ? 'pass' : 'FAIL'} ${c.id}: ${c.observed}`).join('\n')}`)
}
