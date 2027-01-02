import '../../client/src/register.ts'
import { describe, expect, it } from 'vitest'
import { FORMS, FORM_BY_ID, RECIPES, SET_RECIPES } from '@openworld-game/content'
import { itemIconFor, itemPicture } from '@openworld/runtime/src/game.ts'
import { ARM_PICTURES } from '../../client/src/profession-arms.ts'
import { CATALOG } from '../../client/src/catalog.ts'
import rows from '../../client/src/itemIconRows.json'
import { readPng } from '../src/art/png.ts'

const icons = CATALOG.itemIcons!
const atlas = 'lsw/Items/Inventory.png'

describe('OpenWorld item pixel art', () => {
  it('packs distinct native 16px sprites with hard edges and a limited palette', () => {
    const { w, h, rgba } = readPng(atlas.slice('lsw/'.length))
    expect(new Set(rows.flat()).size).toBe(rows.flat().length)
    const pictures = new Set<string>()
    expect(h).toBe(rows.length * 16)
    for (const row of rows) {
      expect(w).toBe(row.length * 16)
      for (const key of row) {
        const d = icons[key]
        expect(d.img, key).toBe(atlas)
        expect([d.w, d.h], key).toEqual([16, 16])
        const pixels: number[] = []
        const colors = new Set<number>()
        let solid = 0
        for (let y = 0; y < d.h; y++) for (let x = 0; x < d.w; x++) {
          const i = ((d.y + y) * w + d.x + x) * 4
          const color = (rgba[i] << 16) | (rgba[i + 1] << 8) | rgba[i + 2]
          if (rgba[i + 3]) {
            if (rgba[i + 3] !== 255) throw new Error(`Partial alpha in ${key} at ${x},${y}`)
            colors.add(color)
            solid++
          }
          pixels.push(rgba[i + 3] ? color : -1)
        }
        expect(solid, key).toBeGreaterThan(32)
        expect(solid, key).toBeLessThan(256)
        expect(colors.size, key).toBeGreaterThan(2)
        expect(colors.size, key).toBeLessThanOrEqual(10)
        expect(pictures.has(pixels.join()), key).toBe(false)
        pictures.add(pixels.join())
      }
    }
  })

  it('covers all sprites and recipes, with distinct base forms and inherited regional pictures', () => {
    for (const sprite of Object.keys(CATALOG.items)) expect(icons[sprite], sprite).toBeDefined()
    for (const r of RECIPES) expect(icons[r.sprite], r.id).toBeDefined()
    const cells = new Set<string>()
    for (const f of FORMS) {
      const d = itemIconFor({ id: f.id, type: f.id, name: f.en, sprite: f.sprite, props: f.props ?? {}, tags: f.tags ?? [], statuses: [] })
      const arm = ARM_PICTURES[f.sprite]
      expect(d.img, f.id).toBe(arm ? 'lsw/Items/TrialWeapons.png' : atlas)
      if (arm) expect(d, f.id).toBe(arm)
      expect(itemPicture({ type: f.id, name: f.en, sprite: f.sprite }), f.id).toBe(d)
      if (f.base) {
        expect(d, f.id).toBe(arm ?? icons[f.base] ?? icons[f.sprite])
      } else {
        const cell = `${d.img}:${d.x},${d.y}`
        expect(cells.has(cell), f.id).toBe(false)
        cells.add(cell)
      }
    }
  })

  it('uses the same frame for a forged piece in recipes, the bag and a ground snapshot', () => {
    for (const r of SET_RECIPES) {
      const { type, props, name } = r.make
      const f = FORM_BY_ID[type]
      const expected = ARM_PICTURES[r.sprite] ?? icons[r.id]
      const item = { type, name: name!, sprite: r.sprite, props: { ...f.props, ...props }, tags: [], statuses: [] }
      expect(itemIconFor({ ...item, id: `recipe:${r.id}` }), r.id).toBe(expected)
      expect(itemIconFor({ ...item, id: 'carried' }), r.id).toBe(expected)
      expect(itemPicture({ type, name: name!, sprite: f.sprite }), r.id).toBe(expected)
      expect(CATALOG.items[f.sprite].img).not.toBe(atlas)
    }
  })

  it('shares a native 16px icon between the waterwheel recipe and the packed wheel', () => {
    const recipe = RECIPES.find((r) => r.id === 'fixture/machine/waterwheel')!
    const icon = icons[recipe.sprite]
    const packed = { type: 'item/misc/bundle/loose', sprite: recipe.sprite, name: 'Waterwheel', loose: true }
    expect(itemPicture(packed)).toBe(icon)
    expect(icon).toMatchObject({ x: 0, y: 0, w: 16, h: 16 })
    const { w, h, rgba } = readPng(icon.img.slice('lsw/'.length))
    expect([w, h]).toEqual([16, 16])
    expect(new Set(rgba.filter((_, i) => i % 4 === 3))).toEqual(new Set([0, 255]))
  })

  it('draws the contents of loose furniture instead of its wrapper', () => {
    const loose = { type: 'item/misc/bundle/loose', sprite: 'fixture:bed', name: 'Loose Thing', loose: true }
    expect(itemPicture(loose)).toBe(icons['fixture:bed'])
  })
})
