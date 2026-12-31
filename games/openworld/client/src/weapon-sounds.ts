import type { ItemSpriteDef } from '@openworld/runtime/src/assets/types.ts'

// The story sword uses the same ItemSpriteDef as a plain sword. A long point
// lands later than a short edge, and an iron head has its own metallic tail.
type Voice = NonNullable<ItemSpriteDef['voice']>
const voice = (release: string, impact: string, after: number, rate = 1): Voice => ({ release, impact, after, rate })
export const fieldVoices = {
  sword: voice('long-blade', 'edge-strike', 77, 0.94),
  axe: voice('heavy-swing', 'axe-strike', 95),
  club: voice('heavy-swing', 'wood-strike', 96, 1.08),
  mace: voice('heavy-swing', 'iron-strike', 105, 1.02),
  warhammer: voice('heavy-swing', 'iron-strike', 119, 0.9),
  spear: voice('thrust', 'point-strike', 78),
  holy_lance: voice('holy-thrust', 'point-strike', 84),
  wand: voice('focus', 'spell-strike', 126, 1.06),
} satisfies Record<string, Voice>
