// The main line's sets' pictures (docs/sets.md): a 16x16 icon for every piece, drawn from its slot's shape (a helm, a
// hood, a robe, a ring …; a piece's `shape` picks among its slot's — gear-shapes.ts, the shapes the common gear is
// drawn from too) in its set's four colours — its main colour and the shade of it, its trim, its highlight. The pieces
// of one set read as one. A set whose colours are too dark to be read on the bag's slot is drawn lifted (`readable`).
//
//   npx tsx games/openworld/tools/src/art/sets.ts

import { MAIN_SETS, type PieceDef, type SetDef } from '@openworld-game/content'
import { SHAPES, colours, mix, outlined } from './gear-shapes.ts'
import { writeIcon } from './png.ts'

/** A slot's shape when its piece names none, by its form. */
const DEFAULT: Record<string, string> = {
  'item/armor/helmet': 'helm',
  'item/clothing/hood': 'hood',
  'item/clothing/hat': 'cap',
  'item/valuable/crown': 'circlet',
  'item/armor/pauldrons': 'pauldron',
  'item/clothing/cloak': 'cloak',
  'item/armor/breastplate': 'plate',
  'item/armor/jerkin': 'jerkin',
  'item/clothing/robe': 'robe',
  'item/clothing/gloves': 'glove',
  'item/clothing/belt': 'belt',
  'item/clothing/boots': 'boot',
  'item/valuable/amulet': 'amulet',
  'item/valuable/earring': 'earring',
  'item/valuable/ring': 'ring',
}

const hex = (c: string) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]
const toHex = (rgb: number[]) => `#${rgb.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')}`
const luma = (c: string) => { const [r, g, b] = hex(c); return 0.299 * r + 0.587 * g + 0.114 * b }

/** The bag's slot is a dark plate: a main colour below this lightness would sink into it. */
const FLOOR = 78

/** A set's main colours lifted together, by as much as brings its main colour to the floor (a dark set stays the darkest, and is seen). */
function readable(palette: SetDef['palette']): SetDef['palette'] {
  const [m, d, a, l] = palette
  const lift = FLOOR - luma(m)
  if (lift <= 0) return palette
  const up = (c: string) => toHex(hex(c).map((v) => v + lift))
  return [up(m), up(d), a, up(l)]
}

export function shapeOf(p: PieceDef): string {
  const name = p.shape && SHAPES[p.shape] ? p.shape : DEFAULT[p.form]
  if (!name || !SHAPES[name]) throw new Error(`sets: no shape for ${p.form} (${p.shape ?? 'default'})`)
  return name
}

function draw(s: SetDef, p: PieceDef): void {
  // a set's shade and highlight are its extremes (its deepest fold, its glint): the piece is modelled in the tones
  // halfway to them, and they are kept for the deep shade and the brightest light
  const [m, d, a, l] = readable(s.palette)
  writeIcon(`Items/Sets/${s.id}/${p.slot}.png`, outlined(SHAPES[shapeOf(p)]), { ...colours(m, mix(m, d, 0.5), a, mix(m, l, 0.5)), e: mix(m, d, 0.9), h: mix(m, l, 0.95) })
}

let n = 0
for (const s of MAIN_SETS) for (const p of s.pieces) draw(s, p), n++
console.log(`sets: ${n} icons for ${MAIN_SETS.length} sets → public/assets/lsw/Items/Sets/`)
