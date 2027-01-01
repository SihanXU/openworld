// The character sheet's background (docs/ui.md): which of the catalogue's pictures stands behind the figure in the bag.

import type { PropValue } from '@openworld/engine'
import type { SheetBackground } from '../assets/types.ts'

/**
 * The picture for the world as it is: the last of the list whose fact the world holds, so a list in the story's order
 * shows how far the story has come; one with no fact is there from the start. None fits, or no list: undefined (the
 * niche's plain ground).
 */
export function sheetBackground(list: readonly SheetBackground[] | undefined, facts: Record<string, PropValue>): string | undefined {
  let img: string | undefined
  for (const b of list ?? []) if (!b.when || facts[b.when]) img = b.img
  return img
}
