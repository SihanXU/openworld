// A creature can drink from the bank without ever stepping onto the water.
// A sip takes consecutive quiet turns at the same spot. Only a finished drink travels in a save.
import { DIRS, TICKS_PER_HOUR, type Dir, type Engine, type Entity } from '@openworld/engine'
import { kitsOf } from './cast.ts'
import { shortWays } from './tactics.ts'

const SIP = 6
const directions = Object.keys(DIRS) as Dir[]

export function drink(eng: Engine, e: Entity, source: string, walk: (x: number, y: number, ax: number, ay: number) => boolean): boolean {
  const w = eng.world, at = e.place, ai = e.ai, now = w.state.tick
  const { sipping, lookAgain } = kitsOf(eng)
  if (!ai || at.on !== 'tile' || (lookAgain.get(e) ?? 0) > now) return false
  const { map } = at
  const clear = (x: number, y: number) => {
    const tile = w.cellTop(map, x, y)
    return tile && !tile.frozenBy && !eng.ownerOf(tile) && !eng.isProtected(tile) && !w.covered(map, x, y)
  }
  const bank = (x: number, y: number) => {
    const floor = w.cellTop(map, x, y)
    return floor && w.hasTag(floor, 'ground') && !w.hasTag(floor, 'frozen-water') && !w.hasTag(floor, 'road') && clear(x, y)
  }
  // No search on dry land. When already drinking, only the adjacent cells can matter.
  const sip = sipping.get(e)
  const paused = sip && sip.at === at && sip.face === e.facing && sip.last === now - 1
  if (!paused) {
    let found = false
    for (let dx = -6; dx <= 6 && !found; dx++) {
      const span = 6 - Math.abs(dx)
      for (let dy = -span; dy <= span; dy++) {
        if (w.terrainAt(map, at.x + dx, at.y + dy) === source) { found = true; break }
      }
    }
    if (!found) {
      lookAgain.set(e, now + 30)
      return false
    }
  }
  for (const c of shortWays(eng, e, at, walk, { steps: paused ? 0 : 5 })) {
    for (const d of directions) {
      const [dx, dy] = DIRS[d], x = c.x + dx, y = c.y + dy
      if (w.terrainAt(map, x, y) !== source || !bank(c.x, c.y) || !clear(x, y) ||
        w.placedAt(map, x, y).length || !walk(x, y, c.x, c.y)) continue
      ai.state = 'idle'
      if (c.first) {
        if (!eng.step(e, c.first)) return false
        eng.setCooldown(e.id, eng.combat.delay(e, w.num(e, 'speed', 6), 'move'))
        return true
      }
      const began = paused && sip.face === d ? sip.began : now
      e.facing = d
      if (now - began < SIP) {
        sipping.set(e, { at, face: d, last: now, began })
        return true
      }
      sipping.delete(e)
      ai.drinkAfter = now + 2 * TICKS_PER_HOUR
      w.fx.push({ t: 'vfx', fx: 'splash', map, x, y })
      eng.setCooldown(e.id, 5)
      return true
    }
  }
  lookAgain.set(e, now + 30)
  return false
}
