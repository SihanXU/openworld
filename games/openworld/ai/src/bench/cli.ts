// The benchmark's command line (docs/bench.md §9):
//
//   build     --track <t> --root <dir> [--limit n]      make the track's tasks under <dir>/<t>/ (and print the funnel)
//   list      [--track <t>]                print one task path per line
//   lint      [--track <t>]                the format of each selected task
//   validate  [--track <t>] [--id <id>] [--report <file> [--resume 1]]    the reference passes, nothing fails, the breaks are caught
//   workspace --track <t> --env <dir> --out <dir>     the agent's starting directory (a Dockerfile runs this)
//   grade     --track <t> --tests <dir> --work <dir> --out <dir>     the verifier (tests/test.sh runs this)
//   stats                                   the tasks by track, system, source and difficulty

import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, relative, resolve, sep } from 'node:path'
import { trackBuilder, trackModule, validateTask, type Validity } from './harness.ts'
import { judgeFromEnv } from './judge.ts'
import { BENCH, REPO, TASKS, TRACKS, lintTask, loadTasks, writeGrade, type Track } from './task.ts'

const argv = process.argv.slice(2)
const cmd = argv[0]
const opt = (name: string): string | undefined => { const i = argv.indexOf(`--${name}`); return i >= 0 ? argv[i + 1] : undefined }
const need = (name: string): string => { const v = opt(name); if (!v) { console.error(`--${name} is required`); process.exit(2) } return v }
const track = (): Track | undefined => { const t = opt('track'); if (t && !TRACKS.includes(t as Track)) { console.error(`no track ${t} (${TRACKS.join(', ')})`); process.exit(2) } return t as Track | undefined }
const tally = <T,>(xs: T[], key: (x: T) => string) => { const m: Record<string, number> = {}; for (const x of xs) m[key(x)] = (m[key(x)] ?? 0) + 1; return m }

async function main(): Promise<void> {
  if (cmd === 'build') {
    const t = track() ?? (console.error('--track is required'), process.exit(2))
    const commit = opt('commit') ?? execFileSync('git', ['rev-parse', 'HEAD'], { cwd: REPO, encoding: 'utf8' }).trim()
    const root = resolve(need('root'))
    if (root === TASKS || root.startsWith(TASKS + sep)) throw new Error('Build into a separate scratch directory')
    if (existsSync(join(root, t))) throw new Error('Choose a fresh build directory for this track')
    const report = await (await trackBuilder(t))({ commit, root, limit: opt('limit') ? Number(opt('limit')) : undefined })
    mkdirSync(root, { recursive: true })
    writeFileSync(join(root, `funnel-${t}.json`), JSON.stringify({ ...report, commit }, null, 1) + '\n')
    for (const s of report.funnel) console.log(`${String(s.n).padStart(6)}  ${s.stage}`)
  } else if (cmd === 'list') {
    for (const t of loadTasks(opt('root') ?? TASKS, track())) console.log(relative(REPO, t.dir))
  } else if (cmd === 'lint') {
    let bad = 0
    for (const t of loadTasks(opt('root') ?? TASKS, track())) { const p = lintTask(t); if (p.length) { bad++; console.log(`${t.meta.track}/${t.meta.id}: ${p.join('; ')}`) } }
    console.log(bad ? `${bad} task(s) with problems` : 'every task is well formed')
    process.exit(bad ? 1 : 0)
  } else if (cmd === 'validate') {
    const judge = judgeFromEnv()
    // --shard i/n: every n-th task from the i-th, so a long track is validated by several processes, a report each
    const [si, sn] = (opt('shard') ?? '0/1').split('/').map(Number)
    if (!Number.isInteger(si) || !Number.isInteger(sn) || si < 0 || si >= sn) throw new Error('Expected --shard i/n with 0 <= i < n')
    const tasks = loadTasks(opt('root') ?? TASKS, track()).filter((t) => !opt('id') || t.meta.id === opt('id')).filter((_, k) => k % sn === si)
    if (opt('id') && !tasks.length) throw new Error('Task is outside the selection')
    // a long run keeps what it has: the report is written after every task, and --resume takes up where one stopped
    const report = opt('report')
    const out: Validity[] = report && opt('resume') && existsSync(report) ? JSON.parse(readFileSync(report, 'utf8')) : []
    if (out.some((v) => !tasks.some((t) => t.meta.track === v.track && t.meta.id === v.id))) throw new Error('Resume report contains tasks outside the selection')
    for (const t of tasks) {
      if (out.some((v) => v.track === t.meta.track && v.id === t.meta.id)) continue
      let v: Validity
      try { v = await validateTask(t, judge) } catch (err) { v = { id: t.meta.id, track: t.meta.track, oracle: false, nop: false, missed: [], breaks: 0, notes: [`error: ${(err as Error).message.slice(0, 200)}`] } }
      out.push(v)
      if (report) writeFileSync(report, JSON.stringify(out, null, 1) + '\n')
      const good = v.oracle && v.nop && !v.missed.length
      if (!good || opt('verbose')) console.log(`${good ? 'ok  ' : 'FAIL'} ${v.track}/${v.id}: reference ${v.oracle ? 'passes' : 'REFUSED'}, nothing ${v.nop ? 'fails' : 'PASSES'}, breaks caught ${v.breaks - v.missed.length}/${v.breaks}${v.missed.length ? ` (missed ${v.missed.join(', ')})` : ''}${v.notes.length ? ` | ${v.notes.join(' | ')}` : ''}`)
    }
    const bad = out.filter((v) => !(v.oracle && v.nop && !v.missed.length))
    console.log(`${out.length - bad.length}/${out.length} task(s) valid: reference passes ${out.filter((v) => v.oracle).length}, nothing fails ${out.filter((v) => v.nop).length}, breaks caught ${out.reduce((n, v) => n + v.breaks - v.missed.length, 0)}/${out.reduce((n, v) => n + v.breaks, 0)}`)
    process.exit(bad.length ? 1 : 0)
  } else if (cmd === 'workspace') {
    await (await trackModule(track()!)).workspace(need('env'), need('out'))
  } else if (cmd === 'grade') {
    if (existsSync(join(need('tests'), 'capture.mjs'))) {
      throw new Error('Deferred visual task. Run the package tests/test.sh in the verifier, then use the host judge in docs/bench.md (gpt-6.1-terra, high).')
    }
    const g = await (await trackModule(track()!)).grade({ tests: need('tests'), work: need('work'), judge: judgeFromEnv() })
    writeGrade(need('out'), g)
    console.log(`reward ${g.reward}${g.pending ? ` (pending: ${g.pending})` : ''}\n${g.checks.map((c) => `${c.ok ? 'pass' : 'FAIL'} ${c.id}${c.observed ? `: ${c.observed}` : ''}`).join('\n')}`)
  } else if (cmd === 'stats') {
    const tasks = loadTasks(opt('root') ?? TASKS, track())
    const visual = tasks.filter(t => t.meta.judge).length
    const judge = visual && !opt('root') ? JSON.parse(readFileSync(join(BENCH, 'openworld-bench-shortlist.json'), 'utf8')).visual_judge : undefined
    console.log(JSON.stringify({ tasks: tasks.length, visual_tasks: visual, visual_judge: judge, track: tally(tasks, (t) => t.meta.track), source: tally(tasks, (t) => t.meta.source), difficulty: tally(tasks, (t) => `${t.meta.track}:${t.meta.difficulty}`), system: tally(tasks, (t) => `${t.meta.track}:${t.meta.system}`) }, null, 1))
  } else {
    console.error('usage: bench <build|list|lint|validate|workspace|grade|stats> [--track rule|code|content|art] ...')
    process.exit(2)
  }
}

main().catch((err) => { console.error(err); process.exit(1) })
