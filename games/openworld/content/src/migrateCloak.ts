// Authored-content migration for the watchman's cloak on Cloudtop, which now hangs on its own wall hooks: an older save
// is brought up to the world as it is now. It is the author's, run on loading (upgradeSave, the caller holds the
// author's hand), never game code.
import type { Engine } from '@openworld/engine'
import { WATCH_SHELTER } from './chapter1.ts'

/**
 * The cloak of a save from before the hooks. One the player carries keeps its entity and takes the cloak's colour. One
 * moved on the floor of a map the save put away was kept as the changed coordinates alone: its patch is made a whole
 * tile place again (from the old floor at 8,5), so the chunk loader does not lay it over the new place on the hooks.
 */
export function migrateCloak(eng: Engine): void {
  const w = eng.world
  const { cloak, map } = WATCH_SHELTER
  const carried = w.get(cloak.id)
  if (carried?.type === 'item/clothing/cloak' && w.prop(carried, 'lookColor') === undefined) w.setProp(carried, 'lookColor', cloak.lookColor)
  const saved = w.state.chunks?.[map]?.changed?.[cloak.id]
  const place = saved?.place
  if (saved && place && typeof place === 'object' && !('on' in place) && ('x' in place || 'y' in place || 'z' in place || 'map' in place)) {
    saved.place = { on: 'tile', map, x: 8, y: 5, ...place, holder: null }
  }
}
