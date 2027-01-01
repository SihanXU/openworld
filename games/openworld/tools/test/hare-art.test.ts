import '../../client/src/register.ts'
import { describe, expect, it } from 'vitest'
import { buildOntology } from '@openworld-game/content'
import { CATALOG } from '../../client/src/catalog.ts'
import { readPng } from '../src/art/png.ts'

describe('the woodland hare sprite', () => {
  it('ships four distinct steps in each direction at the native tile size', () => {
    const key = buildOntology().types['actor/creature/animal/hare'].sprite!
    const sheet = CATALOG.creatures[key]
    expect(sheet).toMatchObject({ dir: 'lsw/Animal/Hare', cols: 4, rows: 4 })
    const { w, h, rgba } = readPng('Animal/Hare/' + sheet.sheet)
    expect([w, h]).toEqual([64, 64])
    for (let col = 0; col < 4; col++) {
      const frames = new Set<string>()
      for (let row = 0; row < 4; row++) {
        const pixels = []
        for (let line = 0; line < 16; line++) {
          const i = ((row * 16 + line) * w + col * 16) * 4
          pixels.push(...rgba.subarray(i, i + 16 * 4))
        }
        const alpha = pixels.filter((_, i) => i % 4 === 3)
        expect(alpha).toContain(255)
        expect(alpha).toContain(0)
        // The top of each ear retains its outline even at the apex of the hop.
        const top = alpha.findIndex(a => a > 0)
        const start = top - (top % 16)
        expect(alpha.slice(start, start + 16).filter(Boolean)).toHaveLength(4)
        frames.add(pixels.join(','))
      }
      expect(frames.size).toBe(4)
    }
  })
})
