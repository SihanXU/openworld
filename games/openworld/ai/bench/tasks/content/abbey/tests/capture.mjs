// Verifier only. Reuse the pinned renderer and the program checks in the game.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const [track, tests, work, logs] = process.argv.slice(2)
if (!['art', 'content'].includes(track)) throw Error('Unsupported track')
const bench = resolve('games/openworld/ai/src/bench')
const { grade } = await import(pathToFileURL(resolve(bench, 'tracks', track + '.ts')))
const { JUDGE_SYSTEM, judgeUser } = await import(pathToFileURL(resolve(bench, 'judge.ts')))
mkdirSync(logs, { recursive: true })
const save = (file, data) => writeFileSync(resolve(logs, file), JSON.stringify(data) + '\n', { flag: 'wx' })

// Frozen public excerpt from instruction.md. Harbor mounts only tests in the verifier.
const brief = "# Abbey of the Thorn\n\nI'd like to walk off the Pilgrim's Road into the old abbey grounds, wind past the gravestones and still have a way through the pines when the undead appear.\n\n**Abbey of the Thorn** (map id `abbey`; kind `wild`, lit `outdoor`, a `combat` zone, in the region Frostfang Coast). The game connects it to The Chapter Hall, The Abbey Crypt, The Pilgrim's Road."

// Only catalogue type IDs and integer coordinates may cross the review boundary.
function legend(file) {
  const { entities, map } = JSON.parse(readFileSync(file, 'utf8'))
  const { ontology } = JSON.parse(readFileSync(resolve(work, 'world.json'), 'utf8'))
  const groups = new Map()
  for (const { type, place: { x, y } } of entities) {
    if (!Object.hasOwn(ontology.types, type) || !/^[a-zA-Z0-9_/-]{1,160}$/.test(type) || !Number.isSafeInteger(x) || !Number.isSafeInteger(y)
        || x < 0 || y < 0 || x >= map.width || y >= map.height) throw Error('Invalid marker')
    if (!groups.has(type)) groups.set(type, [])
    groups.get(type).push('(' + x + ',' + y + ')')
  }
  return [...groups.keys()].sort().map(type => type + ' ' + groups.get(type).join(' ')).join('\n')
}
function evidence() {
  return [
    'The marker keys below are part of each plan. Use them to identify objects, including markers of the same colour or sharing a cell.',
    'Coordinates (x,y) start at (0,0) in the top left, x right and y down. Judge how the objects and terrain work together. Presence alone does not show good placement.',
    'Image 1 marker key:', legend(resolve(work, 'out/map.json')),
    'Image 2 marker key:', legend(resolve(tests, 'reference.json'))
  ].join('\n')
}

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
        status: 'pending', system: JUDGE_SYSTEM.replace('Judge only what the images show.', 'Read the verifier annotations as part of each image.'),
        prompt: judgeUser({ ...input, brief: [brief, input.brief, evidence()].join('\n\n') }),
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
