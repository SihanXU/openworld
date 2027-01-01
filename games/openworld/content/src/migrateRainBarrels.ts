// The rain barrel was taken out (docs/logs/0026): the well one builds outdid it, and a bucket left out catches the rain
// itself. A barrel an older save built comes apart where it stands, into what it was made of (four planks, two sticks).
// The loader runs this on save load and when a map's entities are restored.

import { LOOSE, type Place, type World } from '@openworld/engine'

const BARREL = 'fixture/farm/rain_barrel'
const MADE_OF: [string, number][] = [['item/material/plank', 4], ['item/material/stick', 2]]

export function migrateRainBarrels(w: World): void {
  for (const barrel of w.ofType(BARREL)) {
    if (barrel.type !== BARREL) continue
    const holder = barrel.place.on === 'inside' ? w.get(barrel.place.holder) : undefined
    const bundle = holder?.type === LOOSE && holder.contents?.length === 1 ? holder : undefined
    const from = bundle?.place ?? barrel.place
    // A hand holds one entity. Return all the materials to the holder's inventory.
    const place: Place = from.on === 'hand' ? { on: 'inside', holder: from.holder } : { ...from }
    const owner = w.prop(barrel, 'owner') ?? (bundle && w.prop(bundle, 'owner'))
    w.destroy(bundle ?? barrel)
    for (const [type, n] of MADE_OF)
      for (let i = 0; i < n; i++) w.create(type, place, owner === undefined ? {} : { props: { owner } })
  }
}
