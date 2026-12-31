// The five selected silhouettes per profession, left to right in the two 5×5 sheets.
// These are comparison pieces for the Trial Grounds. Their order is independent of
// advancement. Names are working labels, local to this panel and its unsaved
// world. Neither recipes nor relic powers are inferred from the label.
import type { Text, TypeDef } from '@openworld/engine'
import type { ItemSpriteDef, Swing } from '@openworld/runtime/src/assets/types.ts'

const inventory = 'lsw/Items/TrialWeapons.png'
const hands = 'lsw/Items/TrialHands.png'
const limbs: Record<string, [string, string, string]> = {
  cloud: ['#675575', '#9994ad', '#e0dbea'],
  'red-string': ['#763139', '#b9573c', '#eb995c'],
  galestring: ['#405334', '#849235', '#cbd248'],
}
const cell = (img: string, col: number, row: number) => ({ img, x: col * 16, y: row * 16, w: 16, h: 16, ax: 8, ay: 16 })

interface TrialWeapon {
  sample: number
  type: string
  name: Text
  sprite: string
  picture: ItemSpriteDef
  def: TypeDef
}

type Choice = [id: string, en: string, zh: string, variant?: 'ice' | 'fire' | 'shot' | 'burst']

function line(row: number, base: string, swing: Swing, choices: Choice[]): TrialWeapon[] {
  return choices.map(([id, en, zh, variant], col) => {
    const gun = variant === 'shot' || variant === 'burst'
    const type = `${gun ? 'item/weapon/ranged/handcannon' : base}/trial-${id}`
    const name = { en, zh }
    const sprite = `trial:weapon:${row}:${col}`
    const picture: ItemSpriteDef = {
      ...cell(inventory, col, row), hand: cell(hands, col, row),
      swing: gun ? 'recoil' : swing,
      bow: limbs[id],
      carry: swing === 'point' ? 'staff' : swing === 'sweep' ? (base.endsWith('/dagger') ? 'knife' : 'blade') : undefined,
      ...(variant === 'burst' && { burst: 3 }),
    }
    const def: TypeDef = { id: type, name, sprite }
    if (gun) {
      // A sibling of the bow, with the same profession and test range. One bolt
      // in the simulation even when its hand animation has three flashes.
      def.tags = ['profession:ranger']
      def.props = { power: 3, range: 6, missile: 'pellet' }
    } else if (variant) {
      def.tags = [`element:${variant}`]
      def.props = { element: variant }
    }
    return { sample: col + 1, type, name, sprite, picture, def }
  })
}

export const TRIAL_WEAPONS: Record<string, TrialWeapon[]> = {
  swordsman: line(0, 'item/weapon/blade/katana', 'sweep', [
    ['katana', 'Katana', '太刀'],
    ['han-gate', 'Gate of Han', '汉阙'],
    ['changan-moon', "Chang'an Moon", '长安月'],
    ['pine-wind', 'Pine Wind Sheathed', '松风入鞘'],
    ['sea-line', 'Sea Horizon', '沧海一线'],
  ]),
  ranger: line(1, 'item/weapon/ranged/bow', 'shoot', [
    ['cloud', 'Passing Cloud', '行云'],
    ['red-string', 'Vermilion String', '朱弦'],
    ['galestring', 'Galestring', '疾风之弦'],
    ['star-river', 'River of Stars', '星河', 'shot'],
    ['three-peals', 'Three Peals', '三叠响', 'burst'],
  ]),
  assassin: line(2, 'item/weapon/blade/dagger', 'sweep', [
    ['sparrow', 'Sparrow Tongue', '雀舌'],
    ['fish-gut', 'Fish Gut', '鱼肠'],
    ['swallowtail', 'Swallowtail', '燕尾'],
    ['broken-ring', 'Broken Ring', '断环'],
    ['black-awl', 'Black Awl', '乌锥'],
  ]),
  mage: line(3, 'item/weapon/magic/staff', 'point', [
    ['staff', 'Staff', '法杖'],
    ['rimecrown', 'Rimecrown', '霜冠法杖', 'ice'],
    ['emberheart', 'Emberheart', '烬心法杖', 'fire'],
    ['starweave', 'Starweave', '星辉法杖'],
    ['celestial-orbit', 'Celestial Orbit', '周天'],
  ]),
  cleric: line(4, 'item/weapon/blunt/cross', 'seal', [
    ['traveler', 'Wayfarer', '旅人'],
    ['snow-prayer', 'Snow Prayer', '雪祷'],
    ['matins', 'Matins Cross', '晨祷十字架'],
    ['star-crown', 'Crown of Stars', '星冕'],
    ['first-light', 'First Light', '初光'],
  ]),
}

export const TRIAL_WEAPON_ART: Record<string, ItemSpriteDef> = Object.fromEntries(
  Object.values(TRIAL_WEAPONS).flat().map((w) => [w.sprite, w.picture]),
)
