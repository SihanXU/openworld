// The skills' shows (docs/skill-shows.md §5): what each cast of this game's active skills looks like — a show a skill,
// by its id (a rain's volleys and a doom's fall by `<id>:<beat>`), made of the runtime's acts (render/fx/shows.ts) and
// its kit. The page loads them as its scene starts (ClientGame.skillShows); a skill with none here is staged by its
// kind's own.

import { inHand, type Show } from '@openworld/runtime/src/render/fx/shows.ts'
import { ASSASSIN } from './assassin.ts'
import { CLERIC } from './cleric.ts'
import { GENERAL } from './general.ts'
import { BOW, LIGHT, SHADE, SPELL, SWORD } from './hands.ts'
import { MAGE } from './mage.ts'
import { RANGER } from './ranger.ts'
import { SWORDSMAN } from './swordsman.ts'

// (each profession's shows staged in its own hand: hands.ts)
export const SKILL_SHOWS: Record<string, Show> = {
  ...GENERAL,
  ...inHand(BOW, RANGER),
  ...inHand(SHADE, ASSASSIN),
  ...inHand(SPELL, MAGE),
  ...inHand(SWORD, SWORDSMAN),
  ...inHand(LIGHT, CLERIC),
}
