import { describe, expect, it } from 'vitest'
import { shotPath, shotStep, shotVector, type ShotVector } from '../src/aim.ts'

describe('grid aim', () => {
  const origin = { x: 9, y: 8 }
  const open = () => false
  it('uses one cell per unit of reach, with symmetric rounding in all eight octants', () => {
    for (let x = -8; x <= 8; x++) for (let y = -8; y <= 8; y++) {
      const dest = { x: origin.x + x, y: origin.y + y }
      const dir = shotVector(origin, dest)
      if (!x && !y) { expect(dir).toBeUndefined(); continue }
      const range = Math.max(Math.abs(x), Math.abs(y))
      const cells = [...shotPath(origin, dir!, range, open)]
      expect(cells).toHaveLength(range)
      expect(cells.at(-1)).toEqual(dest)
      for (const [i, p] of cells.entries()) {
        const rx = p.x - origin.x, ry = p.y - origin.y
        expect(Math.max(Math.abs(rx), Math.abs(ry))).toBe(i + 1)
        expect(shotStep([-x, -y], i + 1)).toEqual([-rx || 0, -ry || 0])
        expect(Math.abs(ry * x - rx * y)).toBeLessThanOrEqual(range / 2)
      }
    }
  })

  it('never threads a closed corner or crosses a side wall on a shallow or steep slope', () => {
    const trace = (v: ShotVector, walls: string[]) => [...shotPath({ x: 0, y: 0 }, v, 5, (x, y) => walls.includes(x + ',' + y))]
    expect(trace([1, 1], ['1,0'])).toHaveLength(5)
    expect(trace([1, 1], ['1,0', '0,1'])).toHaveLength(0)
    expect(trace([3, -2], ['1,0'])).toHaveLength(0)
    expect(trace([-2, 3], ['0,1'])).toHaveLength(0)
    expect(trace([-3, 2], ['-2,2'])).toHaveLength(2)
    expect(trace([0, 2], [])).toEqual(Array.from({ length: 5 }, (_, n) => ({ x: 0, y: n + 1 })))
  })

  it('rejects malformed or empty pointers', () => {
    expect(shotVector(origin, { x: Infinity, y: 5 })).toBeUndefined()
    expect(shotVector(origin, { x: 1.5, y: 5 })).toBeUndefined()
    expect(shotVector(origin)).toBeUndefined()
  })
})
