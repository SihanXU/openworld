// The project's own sprites for what a skill sets down that the pack has no sheet for (content advancement.ts SUMMONS): a
// Hunter's bait, a straw man on a stake with a red rag round its neck, rocking where it stands. Drawn by code on the
// creatures' raster (raster.ts), in the pack's layout: 16x16 frames, columns down / up / left / right, rows the walk — a
// thing that never walks, so its four steps are its rocking.
//
//   npx tsx games/openworld/tools/src/art/summons.ts

import { fileURLToPath } from 'node:url'
import { Raster, writeAtlas, type Palette, type RGBA } from './raster.ts'

type View = 'down' | 'up' | 'side'

const hex = (h: string, a = 255): RGBA => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16), a]

/** A straw man: a stake, a bundle of straw tied at the waist, a crossbar for arms, a sack for a head, a red rag. */
function bait(view: View, step: number): Raster {
  const r = new Raster(16, 16)
  // it rocks: upright, a lean one way, upright, a lean the other
  const lean = step === 1 ? 1 : step === 3 ? -1 : 0
  // the stake, planted
  r.rect(7, 11, 2, 5, 'w')
  r.set(7, 15, 'v')
  r.set(8, 15, 'v')
  // the body: straw, wider at the hem, tied at the waist
  r.rect(5 + lean, 7, 6, 3, 's')
  r.rect(4, 10, 8, 3, 's')
  r.rect(5 + lean, 9, 6, 1, 'w')
  for (const x of [4, 6, 8, 10]) r.set(x, 13, 's')
  for (const x of [5, 7, 9, 11]) r.set(x, 12, 't')
  // the crossbar and the straw hands
  if (view !== 'side') {
    r.rect(2 + lean, 7, 12, 1, 'w')
    r.set(1 + lean, 6, 's'), r.set(1 + lean, 7, 's'), r.set(1 + lean, 8, 's')
    r.set(14 + lean, 6, 's'), r.set(14 + lean, 7, 's'), r.set(14 + lean, 8, 's')
  } else {
    r.rect(6 + lean, 7, 4, 1, 'w')
    r.set(10 + lean, 7, 's'), r.set(10 + lean, 8, 's')
  }
  // the head: a sack, a straw fringe under a flat hat
  r.rect(6 + lean * 2, 2, 4, 4, 'c')
  r.rect(5 + lean * 2, 1, 6, 1, 'h')
  r.rect(6 + lean * 2, 0, 4, 1, 'h')
  if (view === 'down') {
    r.set(6 + lean * 2, 3, 'k'), r.set(8 + lean * 2, 3, 'k')
    r.set(7 + lean * 2, 5, 'v')
  } else if (view === 'side') r.set(6 + lean * 2, 3, 'k')
  // the rag round its neck, the end of it lifted as it rocks
  r.rect(6 + lean, 6, 4, 1, 'r')
  if (view !== 'up') r.set(10 + lean + (step % 2), 6 + (step === 1 ? -1 : 0), 'r')
  else r.set(7 + lean, 7, 'r')
  r.outline('k', ['k'])
  return r
}

const BAIT: Palette = { k: hex('#3a2a1c'), w: hex('#7a5632'), v: hex('#5a3e24'), s: hex('#e8c860'), t: hex('#c09a3a'), c: hex('#d8c8a4'), h: hex('#8a6a3c'), r: hex('#c8402c') }

const sheetOf = (draw: (view: View, step: number) => Raster): Raster[][] =>
  [0, 1, 2, 3].map((step) => {
    const side = draw('side', step)
    return [draw('down', step), draw('up', step), side, side.flip()]
  })

export const SUMMON_SHEETS: [string, (v: View, s: number) => Raster, Palette][] = [['Creature/Bait/SpriteSheet.png', bait, BAIT]]

// written only when run, never when imported
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  for (const [path, draw, pal] of SUMMON_SHEETS) writeAtlas(path, sheetOf(draw), pal)
  console.log(`summon sheets written: ${SUMMON_SHEETS.length}`)
}
