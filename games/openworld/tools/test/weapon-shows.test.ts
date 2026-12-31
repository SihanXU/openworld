import { describe, expect, it, vi } from 'vitest'
import type { CastFx } from '@openworld/engine'
import type { FxKit } from '@openworld/runtime/src/render/fx/kit.ts'
import { Stage } from '@openworld/runtime/src/render/fx/shows.ts'
import { CLERIC } from '../../client/src/shows/cleric.ts'
import { RANGER } from '../../client/src/shows/ranger.ts'
import { TRIAL_WEAPONS } from '../../client/src/trial-weapons.ts'

vi.mock('phaser', () => ({ default: {} }))

const burstSprite = TRIAL_WEAPONS.ranger.find(w => w.picture.burst === 3)!.sprite
const target = { x: 3, y: 2, id: 'dummy' }
const lane = { x: 2, y: 2, dir: 'right' as const, len: 4 }

// Run the game's shows with a recording kit. The Stage itself owns the timing of each hit.
function perform(skill: string, overrides: Partial<CastFx> = {}, weapon?: string) {
  const events: { kind: string; args: unknown[] }[] = []
  const kit = new Proxy({} as FxKit, {
    get: (_, kind: string) => (...args: unknown[]) => {
      if (kind === 'after') return (args[1] as () => void)()
      if (kind === 'chest' || kind === 'feet') return { x: Number(args[1]) * 16 + 8, y: Number(args[2]) * 16 + 5 }
      events.push({ kind, args })
    },
  })
  const s = new Stage(kit, { t: 'cast', seq: 1, skill, who: 'hero', map: 'yard', x: 2, y: 2, dir: 'right',
    kind: 'shot', look: 'steel', lines: [lane], hits: [target], at: target, ...overrides }, weapon)
  const show = RANGER[skill] ?? CLERIC[skill]
  show(s)
  const calls = (kind: string) => events.filter(e => e.kind === kind).map(e => e.args)
  const projectiles = calls('shot').map(a => (a[2] as { art: string }).art)
  return { calls, projectiles, sounds: calls('sfx').map(a => a[0]), times: [...s.lands.values()] }
}

describe('weapon cues in profession skills', () => {
  it('never fires a carried weapon to whistle, throw a net or set traps', () => {
    for (const id of ['call-the-hound', 'snare-trap', 'hunting-net', 'killing-field', 'falling-feathers']) {
      const c = perform(id, { made: [target], hits: [] })
      expect(c.calls('swing'), id).toEqual([])
      expect(c.sounds, id).not.toContain('launch')
    }
  })

  it('lets the hand cannon handle its own kick and report without bow sounds or arrows left behind', () => {
    for (const id of ['multishot', 'one-shot', 'sunpiercer', 'pinning-shot', 'ricochet', 'arrow-rain', 'volley', 'flying-feathers']) {
      const c = perform(id, { missile: 'pellet' })
      expect(c.calls('swing'), id).toHaveLength(1)
      expect(c.calls('recoil').filter(a => a[0] === 'hero'), id).toEqual([])
      expect(c.sounds, id).not.toContain('launch')
      expect(c.sounds, id).not.toContain('bow-string')
      expect(c.projectiles, id).toContain(id === 'flying-feathers' ? 'plume' : 'pellet')
      expect(c.calls('show').filter(a => /spear|arrow|shaft|bow/.test(String(a[0]))), id).toEqual([])
    }
    const bow = perform('pinning-shot', { missile: 'arrow' })
    expect(bow.projectiles).toContain('rg-shaft')
    expect(bow.sounds).toContain('bow-string')
  })

  it('raises the barrel to fire a rain and keeps its pellets on the return trip', () => {
    for (const id of ['arrow-rain', 'volley']) {
      expect(perform(id, { missile: 'pellet' }).calls('swing')).toEqual([['hero', 'up']])
      const c = perform(id + ':volley', { missile: 'pellet', cells: [target] })
      expect(c.projectiles.length).toBeGreaterThan(0)
      expect(new Set(c.projectiles)).toEqual(new Set(['pellet']))
      expect(c.calls('show').some(a => a[0] === 'arrow')).toBe(false)
    }
  })

  it('plays only the given number of missiles for a flurry', () => {
    for (const n of [4, 6]) {
      const rows = Array.from({ length: n }, (_, i) => i)
      const c = perform('arrow-flurry', { missile: 'pellet', lines: rows.map(n => ({ ...lane, n })), hits: rows.map(n => ({ ...target, n })) })
      expect(c.projectiles).toEqual(Array(n).fill('pellet'))
      expect(c.times).toHaveLength(n)
      expect(c.times.at(-1)! - c.times[0]).toBe(62 * (n - 1))
    }
  })

  it('ends an angled skill at its actual cell and keeps that bearing through the wind-up', () => {
    for (const id of ['one-shot', 'sunpiercer', 'multishot', 'ricochet']) {
      const offset: [number, number] = [4, -3]
      const c = perform(id, { missile: 'pellet', lines: [{ ...lane, offset }], hits: [{ ...target, x: 6, y: -1 }] }, burstSprite)
      expect(c.calls('swing')).toEqual([['hero', 'right', burstSprite, offset]])
      const pellet = c.calls('shot').find(a => (a[2] as { art: string }).art === 'pellet')
      expect(pellet?.[1], id).toEqual({ x: 104, y: -11 })
    }
  })

  it('remembers which weapon began a delayed shot', () => {
    for (const id of ['one-shot', 'sunpiercer', 'multishot']) {
      const c = perform(id, { missile: 'pellet' }, burstSprite)
      expect(c.calls('swing')).toEqual([['hero', 'right', burstSprite]])
      expect(c.projectiles).toContain('pellet')
    }
  })

  it('leaves the single recorded discharge to the held cannon during One Shot', () => {
    const cannon = perform('one-shot', { missile: 'pellet' })
    expect(cannon.sounds).not.toContain('blast')
    expect(cannon.sounds).not.toContain('hand-cannon')
    expect(cannon.sounds).not.toContain('launch')
    expect(cannon.calls('swing')).toHaveLength(1)
    const bow = perform('one-shot', { missile: 'arrow' })
    expect(bow.sounds).toContain('bow-string')
    expect(bow.sounds).not.toContain('blast')
  })

  it('reserves the seal and the pillar for landed cleric blows in every direction', () => {
    for (const dir of ['left', 'up', 'right', 'down'] as const) for (const hit of [true, false]) {
      for (const id of ['smite', 'radiant-blow']) {
        const c = perform(id, { dir, hits: hit ? [target] : [] })
        expect(c.calls('swing')).toEqual([['hero', dir]])
        expect(c.calls('slash')).toEqual([])
        expect(c.calls('lunge')).toEqual([])
        expect(c.calls('show').some(a => a[0] === 'cleric-flare2')).toBe(hit)
        expect(c.calls('shaft').length > 0).toBe(hit && id === 'radiant-blow')
        expect(c.times).toEqual(hit ? [id === 'smite' ? 112 : 200] : [])
      }
    }
  })

  it('casts two lashes from a single raised seal', () => {
    const c = perform('scourge', { count: 2, hits: [target, { ...target, n: 1 }] })
    expect(c.calls('swing')).toHaveLength(1)
    expect(c.calls('slash')).toEqual([])
    expect(c.calls('lunge')).toEqual([])
    expect(c.times).toEqual([112, 262])
    expect(c.calls('glow')).toHaveLength(2)
  })

  it('keeps the north-facing seal, flash and lashes clear of the caster’s face', () => {
    const hits = [{ ...target, x: 2, y: 1 }]
    const overhead = { x: 2 * 16 + 8, y: 1 * 16 + 5 - 12 }
    for (const id of ['smite', 'radiant-blow', 'scourge']) {
      const c = perform(id, { dir: 'up', hits })
      expect(c.calls('spark')[0].slice(0, 2)).toEqual([overhead.x, overhead.y])
      if (id === 'scourge') expect(c.calls('beam')[0][0]).toEqual({ x: 33, y: 24 })
    }
  })
})
