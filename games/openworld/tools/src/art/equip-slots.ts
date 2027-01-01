// The empty equipment slots' silhouettes (16x16 each, in the order of the runtime's EQUIP_SLOT_FRAMES): what goes
// there, as a quiet ghost of the piece itself — the shape the gear's icons are drawn from (gear-shapes.ts), flat, in
// two tones of the slot's own night: its outline and its trim a line, the rest a fill barely above the slot. An
// earring, a helm, an amulet, pauldrons, a breastplate, a glove, a ring, a belt, a sword, a boot; the off hand (a
// parrying blade, a quiver, a tome, a scabbard, a rosary go there) a second, shorter blade turned the other way.
//
//   npx tsx games/openworld/tools/src/art/equip-slots.ts

import { SHAPES, WEAPONS, outlined, type Grid } from './gear-shapes.ts'
import { writePng } from './png.ts'

const LINE = [74, 67, 121, 255] // #4a4379
const FILL = [35, 31, 69, 255] // #231f45

const mirrored = (grid: Grid): Grid => grid.map((row) => [...row].reverse().join(''))

/** In the order of EQUIP_SLOT_FRAMES: ear head neck shoulders body hands ring waist weapon feet arm. */
const SLOTS: Grid[] = [
  SHAPES.earring,
  SHAPES.helm,
  SHAPES.amulet,
  SHAPES.pauldron,
  SHAPES.plate,
  SHAPES.glove,
  SHAPES.ring,
  SHAPES.belt,
  WEAPONS.sword,
  SHAPES.boot,
  mirrored(WEAPONS.dagger),
]

const W = SLOTS.length * 16
const px = new Uint8Array(W * 16 * 4)
SLOTS.forEach((shape, i) => {
  const grid = outlined(shape, '#')
  for (let y = 0; y < 16; y++)
    for (let x = 0; x < 16; x++) {
      const c = grid[y][x]
      // clear, and a hollow of the piece (a helm's face) left clear
      if (c === '.' || c === 'o') continue
      // the line round it, and its trim (a band, a buckle, a stone, a guard) drawn in the same line
      px.set(c === '#' || 'acbgG'.includes(c) ? LINE : FILL, (y * W + i * 16 + x) * 4)
    }
})
writePng('Ui/EquipSlots.png', W, 16, px)
console.log(`equip slots: ${SLOTS.length} silhouettes → Ui/EquipSlots.png`)
