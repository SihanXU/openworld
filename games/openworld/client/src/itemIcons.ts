import type { IconItem } from '@openworld/runtime/src/game.ts'
import type { SpriteDef } from '@openworld/runtime/src/assets/types.ts'
import { FORMS, SET_RECIPES } from '@openworld-game/content'
import rows from './itemIconRows.json'
import { ARM_PICTURES } from './profession-arms.ts'

// Each row packs one illustrated 6 by 4 sheet, in reading order. Keep the keys next to the
// sheet layout so additions to FORMS or a change to a chapter's order cannot move existing art.
const size = 16
export const ITEM_ICONS: Record<string, SpriteDef> = Object.fromEntries(rows.flatMap((row, y) =>
  row.map((key, x) => [key, { img: 'lsw/Items/Inventory.png', x: size * x, y: size * y, w: size, h: size, ax: 0, ay: 0 }]),
))

// The wheel has a separate 16px drawing. The placed fixture uses the full-size mill artwork.
ITEM_ICONS['fixture:waterwheel'] = { img: 'lsw/Items/WaterWheel.png', x: 0, y: 0, w: size, h: size, ax: 0, ay: 0 }

// Regional versions inherit a base's specific picture (e.g. a scimitar shares the sword's map sprite).
for (const f of FORMS) {
  if (f.base && ITEM_ICONS[f.base] && !ITEM_ICONS[f.id]) ITEM_ICONS[f.id] = ITEM_ICONS[f.base]
}

// A loose piece is drawn directly by sprite. Packed pieces also have a type default.
for (const [key, picture] of Object.entries(ARM_PICTURES)) ITEM_ICONS[key] = picture

// Forged sets use ordinary types. Armour and jewellery carry a set id. Weapons and offhands
// retain only the recipe's name and type, including in existing saves.
const worn = new Map<string, string>()
const named = new Map<string, string>()
for (const recipe of SET_RECIPES) {
  const { type, props, name } = recipe.make
  if (props?.set) worn.set(`${type}:${props.set}`, recipe.id)
  if (name) named.set(`${type}:${typeof name === 'string' ? name : name.en}`, ARM_PICTURES[recipe.sprite] ? recipe.sprite : recipe.id)
}

export function forgedIconKey(item: IconItem): string | undefined {
  if (ARM_PICTURES[item.sprite]) return item.sprite
  if (item.props?.set) return worn.get(`${item.type}:${item.props.set}`)
  // A dropped piece retains the recipe name even when its properties stay in the worker.
  return named.get(`${item.type}:${typeof item.name === 'string' ? item.name : item.name.en}`)
}
