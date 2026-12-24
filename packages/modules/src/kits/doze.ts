// The doze goal (docs/creatures.md §25): a minor monster at rest sleeps at its kind's hour, as Breath of the Wild's camps
// sleep through the night and Monster Hunter's monsters curl up in their nests. Its kind's prop `dozes` says when: `night`
// or `day`. Back near where it lives, with no foe in its sight, it settles into the status `dozing` (a posture: it ends as
// it moves) and holds still while it lasts. It stirs for a foe come within WAKE cells unless that foe goes sneaking, for
// one that struck it, for one of its kind fighting within ROUSE cells, and as its hour ends; then the goals after this one
// take it up, and its first step gets it up. While it holds a status that clears `dozing` (riled: its kin fell, content
// kits.ts KIN_FALL) it does not lie down. The first blow on one asleep is the struck rule's to weigh (content rules.ts).
// As behaviour it only asks: its own settle impulse puts it down, and its own step gets it up (design.md §5.4).

import { homeNow, provokedBy, type Engine, type Entity, type Scene } from '@openworld/engine'

export const DOZING = 'dozing'
const WAKE = 3
const ROUSE = 4
const HOME_NEAR = 2
const LOOK = 3

export function dozeGoal(eng: Engine, e: Entity, sc: Scene): boolean {
  const w = eng.world, ai = e.ai, when = w.prop(e, 'dozes')
  if (!ai || e.boss || e.npc || e.place.on !== 'tile' || (when !== 'night' && when !== 'day') || !w.onto.status(DOZING)) return false
  const at = e.place
  const within = (o: Entity, r: number) => o.place.on === 'tile' && Math.abs(o.place.x - at.x) + Math.abs(o.place.y - at.y) <= r
  const foe = (o: Entity) => o.id !== e.id && eng.threatenedBy(e, o) && w.num(o, 'hp', 1) > 0
  const stirred = sc.actors.some((o) => (foe(o) && (provokedBy(eng, e, o) || (within(o, WAKE) && !w.hasStatus({ e: o.id }, 'sneaking')))) || (o.id !== e.id && o.type === e.type && o.ai?.state === 'chase' && within(o, ROUSE)))
  const hour = (when === 'night') === sc.night
  if (w.hasStatus({ e: e.id }, DOZING)) {
    if (!hour || stirred) return false
    ai.state = 'idle'
    eng.setCooldown(e.id, LOOK)
    return true
  }
  const riled = Object.keys(e.statuses ?? {}).some((s) => w.onto.status(s)?.clears?.includes(DOZING))
  if (!hour || stirred || riled || ai.state === 'chase' || ai.state === 'flee') return false
  const home = homeNow(e, sc)
  if (Math.abs(home.x - at.x) + Math.abs(home.y - at.y) > HOME_NEAR || sc.actors.some((o) => foe(o) && within(o, ai.sight))) return false
  eng.queue({ kind: 'impulse/settle', host: { e: e.id }, roles: { source: { e: e.id }, actor: { e: e.id } }, params: { pose: 'sit', status: DOZING }, cause: e.id, origin: 'world' })
  eng.setCooldown(e.id, LOOK)
  return true
}
