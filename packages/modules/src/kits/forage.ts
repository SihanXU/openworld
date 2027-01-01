// A quiet creature follows the scent of its kind's food. Reconsider each paced step: the food
// may have gone, changed hands or been eaten by another animal since the previous turn.
import { TICKS_PER_HOUR, type Engine, type Entity, type Scene } from '@openworld/engine'
import { drink } from './drink.ts'
import { mayStand, shortWays } from './tactics.ts'

const SCENT = 6
const KEPT = ['quest-item', 'essential', 'important', 'relic', 'bound', 'keepsake']

export function forageGoal(eng: Engine, e: Entity, sc: Scene): boolean {
  const w = eng.world, ai = e.ai, at = e.place
  if (!ai || e.boss || e.npc || at.on !== 'tile' || at.map !== sc.active || at.z) return false
  const prefs = w.onto.resolve(e.type).props
  const grazing = typeof prefs.grazePlant === 'string'
  const food = (ai.forageAfter ?? 0) <= w.state.tick ? (grazing ? prefs.grazePlant : prefs.forageFood) : undefined
  const water = (ai.drinkAfter ?? 0) <= w.state.tick && prefs.drinksAt === at.map ? prefs.drinksFrom : undefined
  if (typeof food !== 'string' && typeof water !== 'string') return false
  if (w.fighting(e) || w.leaderOf(e) || w.hasStatus({ e: e.id }, 'dozing') || w.hasStatus({ e: e.id }, 'enraged')) return false
  if (w.prop(e, 'dozes') === (sc.night ? 'night' : 'day')) return false

  // Check the tile index first. Most turns have no food close enough to warrant a path search.
  const edible = (i: Entity) => i.type === food && i.place.on === 'tile' && !i.frozenBy && !i.held && !i.contents?.length &&
    (grazing ? w.hasTag(i, 'plant') : w.isLoose(i) && w.hasTag(i, 'edible')) &&
    !w.prop(i, 'owner') && !eng.ownerOf(i) && !eng.isProtected(i) &&
    !KEPT.some(tag => w.hasTag(i, tag)) && !eng.quests.aliased(i.id)
  const meals = new Map<string, Entity>()
  if (food) for (let x = at.x - SCENT; x <= at.x + SCENT; x++) {
    const span = SCENT - Math.abs(x - at.x)
    for (let y = at.y - span; y <= at.y + span; y++) {
      const meal = w.entitiesAt(at.map, x, y).find(edible)
      if (meal) meals.set(`${x},${y}`, meal)
    }
  }
  if (!meals.size && typeof water !== 'string') return false
  const may = mayStand(eng, e, sc)
  // Stay on the ground. A portal can refuse a creature's step and stairs can change its storey.
  const portals = w.map(at.map)!.portals
  const ground = (x: number, y: number) => may(x, y) &&
    !portals.some(p => p.x === x && p.y === y && (!p.opensWhen || w.fact(p.opensWhen))) &&
    !w.entitiesAt(at.map, x, y).some(o => w.hasTag(o, 'stairs') || w.hasTag(o, 'door'))
  if (!ground(at.x, at.y) || !w.fits(e, at.map, at.x, at.y)) return false
  const walk = (x: number, y: number, ax: number, ay: number) => ground(x, y) && 'walk' in w.stepOver(e, at.map, ax, ay, x, y)
  if (meals.size) for (const cell of shortWays(eng, e, at, walk, { steps: SCENT })) {
    const meal = meals.get(`${cell.x},${cell.y}`)
    if (!meal) continue
    ai.state = 'idle'
    if (cell.distance > 1) {
      if (!cell.first || !eng.step(e, cell.first)) return false
      eng.setCooldown(e.id, eng.combat.delay(e, w.num(e, 'speed', 6), 'move'))
      return true
    }
    if (cell.first) e.facing = cell.first
    // The plant or food answers for itself. Only a real bite fills the animal.
    eng.queue({ kind: 'impulse/notify', host: { e: meal.id }, roles: { actor: { e: e.id } }, params: { what: grazing ? 'grazed' : 'eaten' }, cause: e.id, origin: 'world' })
    if (w.get(meal.id)) return false
    ai.forageAfter = w.state.tick + TICKS_PER_HOUR
    w.fx.push({ t: 'vfx', fx: 'leaves', map: at.map, x: cell.x, y: cell.y }, { t: 'emote', who: e.id, mood: 'happy' })
    eng.setCooldown(e.id, 10)
    return true
  }
  return typeof water === 'string' && drink(eng, e, water, walk)
}
