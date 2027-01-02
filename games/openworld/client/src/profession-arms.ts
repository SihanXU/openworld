// The inventory and hand sheets have identical coordinates. The catalog uses durable
// item art keys. The comparison panel uses the same pictures under its own keys.
import type { ItemSpriteDef } from '@openworld/runtime/src/assets/types.ts'

const cell = (img: string, col: number, row: number) => ({ img, x: col * 16, y: row * 16, w: 16, h: 16, ax: 8, ay: 16 })
const blade = { swing: 'sweep', carry: 'blade' } as const
const knife = { swing: 'sweep', carry: 'knife' } as const
const staff = { swing: 'point', carry: 'staff' } as const
const cross = { swing: 'seal' } as const
type Pose = Pick<ItemSpriteDef, 'swing' | 'carry' | 'bow' | 'burst'>
const rows: [string, Pose][][] = [
  [['katana', blade], ['watercutter', blade], ['inlaid', blade], ['black_lacquer', blade], ['hengdao', blade]],
  [
    ['bow', { swing: 'shoot', bow: ['#675575', '#9994ad', '#e0dbea'] }],
    ['windrunner', { swing: 'shoot', bow: ['#763139', '#b9573c', '#eb995c'] }],
    ['galestring', { swing: 'shoot', bow: ['#405334', '#849235', '#cbd248'] }],
    ['bronze', { swing: 'recoil' }],
    ['three_eye', { swing: 'recoil', burst: 3 }],
  ],
  [['dagger', knife], ['nightfang', knife], ['shadowfang', knife], ['briar', knife], ['mirrorshard', knife]],
  [['staff', staff], ['rimecrown', staff], ['emberheart', staff], ['starweave', staff], ['crozier', staff]],
  [['cross', cross], ['steel_cross', cross], ['matins', cross], ['starburst', cross], ['winged', cross]],
]

export const ARM_SHEET = rows.map((line, row) => line.map(([key, pose], col) => ({
  key: `arm:${key}`,
  picture: { ...cell('lsw/Items/TrialWeapons.png', col, row), hand: cell('lsw/Items/TrialHands.png', col, row), ...pose },
})))
export const ARM_PICTURES: Record<string, ItemSpriteDef> = Object.fromEntries(ARM_SHEET.flat().map(({ key, picture }) => [key, picture]))
