// Aiming is independent of the four walk frames. Each step costs one cell of
// Chebyshev reach, just like World.distance. Rounding is symmetric in all octants.
import type { Dir, Entity } from './types.ts'
import type { World } from './world.ts'

type Cell = { x: number; y: number }
export type ShotVector = [number, number]

export function canAim(w: World, weapon?: Entity): boolean {
  return !!weapon && (w.hasTag(weapon, 'ranged') || w.hasTag(weapon, 'focus'))
}

export function shotFacing([x, y]: ShotVector): Dir {
  return Math.abs(x) > Math.abs(y) ? (x > 0 ? 'right' : 'left') : y > 0 ? 'down' : 'up'
}

export function shotVector(from: Cell, at?: Cell): ShotVector | undefined {
  if (!at || !Number.isSafeInteger(at.x) || !Number.isSafeInteger(at.y)) return undefined
  const dx = at.x - from.x, dy = at.y - from.y
  return dx || dy ? [dx, dy] : undefined
}

export function shotStep([dx, dy]: ShotVector, step: number): ShotVector {
  const length = Math.max(Math.abs(dx), Math.abs(dy)) || 1
  const scale = (v: number) => Math.sign(v) * Math.round(Math.abs(v) * step / length) || 0
  return [scale(dx), scale(dy)]
}

/** Trace one lane of bodies. On a diagonal step, also check the side cell the
 * continuous ray crosses. An exact vertex is open unless both sides are solid.
 * A wall in the lane itself is returned so a hit can stop on its face. */
export function* shotPath(from: Cell, vector: ShotVector, range: number, solid: (x: number, y: number) => boolean): Generator<Cell> {
  const [vx, vy] = vector
  let x = from.x, y = from.y
  for (let i = 1; i <= range; i++) {
    const [dx, dy] = shotStep(vector, i)
    const nx = from.x + dx, ny = from.y + dy
    if (nx !== x && ny !== y) {
      // Compare the times at which the ray crosses the two half-cell edges.
      const order = (2 * Math.abs(dx) - 1) * Math.abs(vy) - (2 * Math.abs(dy) - 1) * Math.abs(vx)
      if (order < 0 ? solid(nx, y) : order > 0 ? solid(x, ny) : solid(nx, y) && solid(x, ny)) break
    }
    x = nx
    y = ny
    yield { x, y }
  }
}
