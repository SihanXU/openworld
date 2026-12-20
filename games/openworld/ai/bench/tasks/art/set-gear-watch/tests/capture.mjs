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
const brief = "# Firstlight Watch (6 pictures)\n\nPlayers find the pieces of Firstlight Watch separately. Draw a 16×16 icon for each one so that even before they put them on, the colors give away which pieces belong together. (`watch`; its look: woad)\n\nThe set's colours, as its definition gives them: main #4a6290, its shade #2b3550, trim #878d97, highlight #d9cfb6, with an outline darker than the shade.\n\n## Pictures to draw\n\n- `out/head.png`: Watch Kettle Hat (helmet, worn on the head). An iron kettle hat, its brim beaten out where something struck it. Firstlight keeps eleven of these and lends them to whoever stands the night watch that year.\n- `out/shoulders.png`: Militia Pauldrons (pauldrons, worn on the shoulders). Pauldrons of boiled leather over an iron plate, the straps renewed many times. The Watch had more men once. These belonged to one of them.\n- `out/body.png`: Rowan's Old Hauberk (breastplate, worn on the body). Rowan wore this in the Watch for twenty years, and took it off the spring his knee would not bend. The rings at the left side are newer than the rest.\n- `out/hands.png`: Watch Gauntlets (gloves, worn on the hands). Leather gauntlets with iron knuckle plates, sized large so that any hand will do. The Watch does not choose its hands.\n- `out/waist.png`: Watch Belt (belt, worn on the waist). A wide belt with a hook for a lantern and a ring for a horn. The horn is long gone; the lantern hook is worn bright.\n- `out/feet.png`: Watch Boots (boots, worn on the feet). Boots greased against the river damp. One of the Watch walks the bank from dusk to the bell, and back again."

// Use only measurements of the pixels the pinned renderer read.
const { loadPicture, census } = await import(pathToFileURL(resolve(bench, 'image.ts')))
function evidence() {
  const card = JSON.parse(readFileSync(resolve(tests, 'scorecard.json'), 'utf8'))
  const palette = brief.match(/#[0-9a-f]{6}/gi) ?? []
  const rows = (card.pictures ?? ['icon']).map(name => {
    const { raster } = loadPicture(resolve(work, 'out', name))
    const { drawn, largest, colours } = census(raster)
    const used = palette.filter(hex => colours.has(parseInt(hex.slice(1), 16)))
    const colors = palette.length ? ', listed colours present: ' + (used.join(' ') || 'none') : ''
    return name + ': ' + Math.round(drawn * largest) + '/' + drawn + ' opaque pixels in largest 8-connected group' + colors
  })
  return [
    'Judge the subject and palette against the original request below. Treat the examples as style references. A name alone does not require an extra motif.',
    'Distinguish requested symbols from lettering. Check the image for legibility and intentional detail even when pixels are connected.',
    ...rows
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
