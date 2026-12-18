// Verifier only. Reuse the pinned renderer and the program checks in the game.
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const [track, tests, work, logs] = process.argv.slice(2)
if (!['art', 'content'].includes(track)) throw Error('Unsupported track')
const bench = resolve('games/openworld/ai/src/bench')
const { grade } = await import(pathToFileURL(resolve(bench, 'tracks', track + '.ts')))
const { JUDGE_SYSTEM, judgeUser } = await import(pathToFileURL(resolve(bench, 'judge.ts')))
mkdirSync(logs, { recursive: true })
const save = (file, data) => writeFileSync(resolve(logs, file), JSON.stringify(data) + '\n', { flag: 'wx' })

const program = await grade({ tests, work })
if (!program.pending) {
  if (program.reward !== 0 || !program.checks.some(c => !c.ok)) throw Error('Expected a visual task')
  save('visual.json', { status: 'program_failed', checks: program.checks })
  save('reward.json', { program_pass: 0, visual_pending: 0 })
} else {
  if (!program.checks.every(c => c.ok)) throw Error('Unexpected program failure')
  // Capture only the renderer's labelled images and public brief plus the verifier rubric.
  // Stop before the upstream parser can convert a missing answer into an incorrect verdict.
  const captured = new Error('captured')
  const judge = {
    name: 'deferred',
    async judge(input) {
      const packet = {
        status: 'pending', system: JUDGE_SYSTEM, prompt: judgeUser(input),
        ids: input.rubric.map(q => q.id),
        images: input.images.map(({ png }) => png.toString('base64'))
      }
      save('visual.json', packet)
      throw captured
    }
  }
  try {
    await grade({ tests, work, judge })
    throw Error('Renderer did not request a judge')
  } catch (error) {
    if (error !== captured) throw error
  }
  const review = { model: 'gpt-6.1-terra', effort: 'high' }
  save('visual-judge.json', review)
  console.log(`Visual review pending: ${review.model} (${review.effort}). On the trusted host, run games/openworld/ai/bench/judge/terra.py on visual.json. See docs/bench.md.`)
  save('program.json', { checks: program.checks, metrics: program.metrics })
  save('reward.json', { program_pass: 1, visual_pending: 1 })
}
