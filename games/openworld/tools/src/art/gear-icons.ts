// The common gear's icons (2026-12-14): every plain piece and weapon drawn by the project, 16x16, from the shapes the
// sets' pieces are drawn from (gear-shapes.ts) — so a helmet, a set's helm and a monster's read as one family in the
// bag, each in its material's colours: steel with gilt trim, leather, cloth, gold. Before, they came from four places
// (the pack's 24x24 skill icons with their backdrop cut off, its thin in-hand weapon sprites, tiles of its tilesets,
// three pieces drawn here) and no two matched. The bag frames gear by its quality (the runtime's slot borders), so an
// icon is only the thing.
//
//   npx tsx games/openworld/tools/src/art/gear-icons.ts

import { SHAPES, WEAPONS, WEAPON_COLOURS, colours, outlined } from './gear-shapes.ts'
import { OUT, writeIcon } from './png.ts'

const GILT = '#e0b04e'
const STEEL = colours('#9aa7b8', '#6e7b8f', GILT, '#c3cedb')
const leather = (trim: string) => colours('#a06a3c', '#7a4c2a', trim, '#c48a54')
const GOLD = colours('#e0b04e', '#b07f2e', '#63b4ff', '#f6d478')

/** A file under Items/Gear/ → its shape and its colours. */
const GEAR: Record<string, [shape: string, palette: Record<string, string>]> = {
  Helmet: ['helm', STEEL],
  Hat: ['cap', colours('#8f6a4a', '#6a4a34', '#d9c79a', '#b08a62')],
  Hood: ['hood', colours('#4f8a6a', '#366a50', GILT, '#73ae8c')],
  Crown: ['circlet', colours('#e0b04e', '#b07f2e', '#e0564e', '#f6d478')],
  Pauldrons: ['pauldron', STEEL],
  Cloak: ['cloak', colours('#a8484a', '#7c3038', GILT, '#cf6c66')],
  Breastplate: ['plate', STEEL],
  Jerkin: ['jerkin', leather('#e6d6b0')],
  Robe: ['robe', colours('#5a66a8', '#3f4884', GILT, '#7f8cd0')],
  Gloves: ['glove', leather('#e6d6b0')],
  Belt: ['belt', leather(GILT)],
  Boots: ['boot', leather('#d9b98a')],
  Ring: ['ring', GOLD],
  Amulet: ['amulet', GOLD],
  Earring: ['earring', GOLD],
}

for (const [name, [shape, palette]] of Object.entries(GEAR)) writeIcon(`Items/Gear/${name}.png`, outlined(SHAPES[shape]), palette)

const title = (s: string) => s[0].toUpperCase() + s.slice(1)
for (const [name, grid] of Object.entries(WEAPONS)) writeIcon(`Items/Gear/${title(name)}.png`, outlined(grid), WEAPON_COLOURS)

console.log(`gear icons: ${Object.keys(GEAR).length} pieces, ${Object.keys(WEAPONS).length} weapons → ${OUT}/Items/Gear`)
