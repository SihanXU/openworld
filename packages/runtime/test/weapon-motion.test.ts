import { describe, expect, it } from 'vitest'
import type { FxEvent } from '@openworld/engine'
import { fieldEvents, weaponSounds } from '../src/render/fx/weapon-sound.ts'
import { lead, basicActions, kick, motion, displacement } from '../src/render/fx/weapon-motion.ts'
import { launchPoint } from '../src/render/fx/weapon-pose.ts'
import { jets, strokeCentre } from '../src/render/fx/weapon-ink.ts'
import { WeaponLayer } from '../src/render/fx/weapon-layer.ts'

const cue = (fx: string): Extract<FxEvent, { t: 'vfx' }> => ({ t: 'vfx', fx, who: 'hero', map: 'yard', x: 2, y: 5, target: 'target' })
const hit: FxEvent = { t: 'vfx', fx: 'hit', map: 'yard', x: 6, y: 5 }
const harm: FxEvent = { t: 'damage', amount: 8, by: 'hero', who: 'target' }
const pellet = cue('bolt:none:right:4:pellet')
const arrow = cue('bolt:none:right:4:arrow')

describe('held weapons on the map', () => {
  it('keeps attack events immutable and associates one hit with the entire three-barrel report', () => {
    const events = [pellet, harm, hit]
    const before = structuredClone(events)
    const actions = basicActions(events, 'hero', 'recoil', 3)
    expect(actions).toHaveLength(1)
    expect(actions[0].damage).toBe(harm)
    expect(actions[0].mark).toBe(hit)
    expect(actions[0].timing.beats).toHaveLength(3)
    expect(events).toEqual(before)
    expect(basicActions(events, 'hero', 'shoot')).toHaveLength(0)
    expect(basicActions(events, 'other', 'recoil')).toHaveLength(0)
  })

  it('keeps the angled flight, hit stamp and true distance together', () => {
    const diag = { ...pellet, offset: [4, -3] as [number, number] }
    const mark = { ...hit, y: 2 }
    const [a] = basicActions([diag, harm, hit, mark], 'hero', 'recoil', 3)
    expect(displacement(a)).toEqual([4, -3])
    expect(a.mark).toBe(mark)
    expect(a.timing.contact).toBe(motion('recoil', 5).contact)
    for (const side of [1, -1]) {
      const [x, y] = launchPoint('man', 'right', 'recoil', [side * 4, -3])
      // The oblique grip is outside the hair, four pixels over and two down
      // from the horizontal shoulder. The muzzle lies 16 px along the ray.
      expect([x - side * 4, y + 13]).toEqual([side * 13, -10])
    }
  })

  it('plays one entire recorded discharge for three visual jets, hit or miss', () => {
    const m = motion('recoil', 4, 3)
    expect(m.beats).toHaveLength(3)
    const expected = [{ name: 'hand-cannon', at: m.release, gain: 1, rate: 1 }]
    expect(weaponSounds(m, true)).toEqual(expected)
    expect(weaponSounds(m, false)).toEqual(expected)
  })

  it('keeps the single barrel quieter without changing pitch or adding an impact', () => {
    const m = motion('recoil')
    const shot = weaponSounds(m, false)
    expect(shot).toEqual([{ name: 'hand-cannon', at: m.release, gain: 0.76, rate: 1 }])
    expect(weaponSounds(m, true)).toEqual(shot)
  })

  it('separates drawing, release and contact, including the short and long blades and elemental staves', () => {
    for (const k of ['blade', 'knife', 'shoot', 'point', 'seal'] as const) {
      const m = motion(k, 3)
      const dry = weaponSounds(m, false)
      expect(dry.at(-1)?.at).toBe(m.release)
      expect(weaponSounds(m, true)).toEqual([...dry, expect.objectContaining({ at: m.contact })])
    }
    expect(weaponSounds(motion('shoot'), true).map(c => c.name)).toEqual(['bow-draw', 'bow-string', 'shaft-strike'])
    expect(['ice', 'fire', 'none'].map(e => weaponSounds(motion('point'), false, e)[0].name)).toEqual(['frost', 'ember', 'focus'])
    expect(weaponSounds(motion('blade'), false)[0].name).not.toBe(weaponSounds(motion('knife'), false)[0].name)
  })

  it('keeps a catalogue weapon sound on its own blow and silences contacts on misses', () => {
    const voice = { release: 'thrust', impact: 'point-strike', after: 78 }
    const lance = cue('bolt:none:right:2')
    const mark = { ...hit, x: 4 }
    const other = { ...harm, by: 'someone else' }
    const landed = fieldEvents([lance, harm, mark, hit], 'hero', voice)
    expect(landed.get(lance)?.map(c => [c.name, c.at])).toEqual([['thrust', 0], ['point-strike', 130]])
    expect(landed.get(mark)).toEqual([])
    expect(landed.has(hit)).toBe(false)
    expect(fieldEvents([lance, other, mark], 'hero', voice).get(lance)?.map(c => c.name)).toEqual(['thrust'])
  })

  it('consumes only the hit at the anchor of a large body, even without damage', () => {
    const shot = { ...pellet, hitAt: [7, 5] as [number, number] }
    const anchor = { ...hit, x: 7 }
    const voice = { release: 'thrust', impact: 'point-strike', after: 78 }
    for (const extra of [[], [harm]]) {
      const events = [shot, ...extra, hit, anchor]
      const [action] = basicActions(events, 'hero', 'recoil')
      expect(action.mark).toBe(anchor)
      expect(displacement(action)).toEqual([4, 0])
      const sounds = fieldEvents(events, 'hero', voice)
      expect(sounds.has(hit)).toBe(false)
      expect(sounds.get(anchor)).toEqual([])
      expect(sounds.get(shot)).toHaveLength(1 + extra.length)
    }
  })

  it('never invents a contact for an empty lane or a blocked attack', () => {
    const miss = basicActions([pellet, { ...harm, cast: 4 }, { ...harm, by: 'other' }, { ...harm, amount: -2 }, hit], 'hero', 'recoil')
    expect(miss[0].damage).toBeUndefined()
    expect(miss[0].mark).toBe(hit) // Consume the plain hit cue without showing a seal or impact.
    const wall = basicActions([cue('swing:left')], 'hero', 'shoot')
    expect(wall[0]).toMatchObject({ dir: 'left', length: 0 })
    expect(basicActions([arrow], 'hero', 'seal')).toHaveLength(0)
    expect(basicActions([cue('swing:left')], 'hero', 'sweep')).toHaveLength(0)
  })

  it('claims a basic blow told as a cast of its own, and no skill', () => {
    const told = (kind: string, who = 'hero') => ({ t: 'cast', seq: 4, skill: 'attack:ranger', kind, look: 'wood', who, map: pellet.map, x: pellet.x, y: pellet.y, dir: 'right' }) as FxEvent
    const events = [{ ...pellet, cast: 4 }, { ...harm, cast: 4, hit: 0 }, { ...hit, cast: 4, hit: 0 }]
    const [shot] = basicActions([told('attack'), ...events], 'hero', 'recoil')
    expect(shot).toMatchObject({ cue: { cast: 4 }, damage: { cast: 4 }, mark: { cast: 4 } })
    expect(basicActions([told('shot'), ...events], 'hero', 'recoil')).toHaveLength(0)
    expect(basicActions([told('attack', 'other'), ...events], 'hero', 'recoil')).toHaveLength(0)
    for (const kind of ['shoot', 'point', 'seal', 'blade', 'knife', 'recoil'] as const) expect(lead(motion(kind))).toBeLessThanOrEqual(motion(kind).release)
  })

  it('stamps the adjacent tile without claiming a cast, another target or a heal', () => {
    const event = cue('swing:up')
    const contact = { ...hit, x: 2, y: 4 }
    const [seal] = basicActions([event, { ...harm, amount: -1 }, harm, hit, contact], 'hero', 'seal')
    expect(seal.damage).toBe(harm)
    expect(seal.mark).toBe(contact)
    expect(seal.length).toBe(1)
    expect(seal.timing.contact).toBe(112)
    expect(basicActions([event], 'hero', 'seal')[0].damage).toBeUndefined()
  })

  it('draws before release and travels farther before a more distant impact', () => {
    const bow = motion('shoot', 4)
    expect(bow.release).toBeGreaterThan(100)
    expect(bow.contact).toBeGreaterThan(bow.release)
    expect(bow.contact).toBeLessThan(motion('shoot', 6).contact)
    expect(bow.contact).toBeGreaterThan(motion('recoil', 4).contact)
    expect(motion('recoil', 4).contact).toEqual(motion('recoil', 4, 3).contact)
  })

  it('consumes an oblique miss marker without a second impact on a dodge', () => {
    const diagonal = { ...cue('swing:down'), offset: [1, 1] as [number, number] }
    const mark = { ...hit, x: 3, y: 6 }
    for (const carry of ['knife', 'blade', undefined]) {
      const [swing] = basicActions([diagonal, mark, harm], 'hero', carry ? 'sweep' : 'seal', 1, carry)
      expect(swing.mark).toBe(mark)
      expect(swing.damage).toBeUndefined()
      expect(weaponSounds(swing.timing, !!swing.damage)).toHaveLength(1)
    }
  })

  it('never transfers a dodged seal to the side of a sweep or a later damage tick', () => {
    const front = cue('swing:up')
    const contact = { ...hit, x: 2, y: 4 }
    const side = { ...harm, who: 'side' }
    const [miss] = basicActions([front, contact, side, { ...contact, x: 3 }, harm], 'hero', 'seal')
    expect(miss.damage).toBeUndefined()
    expect(miss.mark).toBe(contact)
    expect(basicActions([front, side], 'hero', 'seal')[0].damage).toBeUndefined()
    const empty: FxEvent = { t: 'vfx', fx: 'swing:up', map: 'yard', who: 'hero', x: 2, y: 5 }
    expect(basicActions([empty, harm, contact], 'hero', 'seal')[0].damage).toBeUndefined()
    expect(basicActions([front, harm], 'hero', 'seal')[0].damage).toBe(harm)
  })

  it('uses a fast kick with a longer recovery and never accumulates drift', () => {
    for (const n of [1, 3]) {
      const p = motion('recoil', 5, n)
      expect(kick(p.release - 1, p)).toBe(0)
      for (const beat of p.beats) {
        expect(kick(beat + 18, p)).toBeGreaterThan(kick(beat, p))
        expect(kick(beat + 18, p)).toBeGreaterThan(kick(beat + 48, p))
      }
      expect(kick(p.rest, p)).toBe(0)
      for (let t = 0; t < p.rest; t++) expect(kick(t, p)).toBeLessThanOrEqual(1)
    }
  })

  it('mirrors the grip for every body and keeps upward shots clear of the face', () => {
    for (const body of ['man', 'woman', 'boy', 'girl']) for (const which of ['recoil', 'shoot', 'seal'] as const) {
      const [x, y] = launchPoint(body, 'right', which)
      expect(launchPoint(body, 'left', which)).toEqual([-x, y])
      expect(launchPoint(body, 'up', which)[0]).toBeLessThanOrEqual(-6)
    }
  })

  it('clears a nearby short target’s bar without moving tall, distant or unarmed views', () => {
    const layer = new WeaponLayer({} as ConstructorParameters<typeof WeaponLayer>[0], () => {})
    const root = { x: 48, y: 32, visible: true }
    expect(layer.barLift(64, 32, 16)).toBe(0)
    Object.assign(layer, { body: { parentContainer: root } })
    for (const side of [-1, 1]) {
      const x = root.x + side * 16
      expect(layer.barLift(x, 32, 16)).toBe(10)
      expect(layer.barLift(x, 32, 32)).toBe(0)
      expect(layer.barLift(x, 40, 16)).toBe(5)
      expect(layer.barLift(x, 48, 16)).toBe(0)
      expect(layer.barLift(x + side * 8, 32, 16)).toBe(5)
      expect(layer.barLift(x + side * 16, 32, 16)).toBe(0)
    }
    root.visible = false
    expect(layer.barLift(64, 32, 16)).toBe(0)
    layer.unequip()
    root.visible = true
    expect(layer.barLift(64, 32, 16)).toBe(0)
  })

  it('keeps the missile texture and muzzle cloud bounded on a map-wide diagonal', () => {
    const allocations: number[] = [], released: string[] = []
    const image = { setVisible() { return this }, setDepth() { return this }, destroy() {} }
    const scene = {
      add: { image: () => image },
      textures: {
        createCanvas(key: string, w: number, h: number) { allocations.push(w * h); return { key } },
        remove(key: string) { released.push(key) },
      },
      tweens: { addCounter: () => ({ stop() {} }) },
    }
    const layer = new WeaponLayer(scene as unknown as ConstructorParameters<typeof WeaponLayer>[0], () => {})
    Object.assign(layer, { body: { active: true, parentContainer: {}, setVisible() {} } })
    for (const distance of [2, 200]) {
      const offset: [number, number] = [distance, -distance]
      const [shot] = basicActions([{ ...pellet, offset }], 'hero', 'recoil', 3)
      layer.strike(shot)
      const { release, contact } = shot.timing
      const end: [number, number] = [distance * 16, -distance * 16]
      expect(strokeCentre([0, 0], end, shot.timing, (release + contact) / 2)).toEqual([distance * 8, -distance * 8])
      expect(strokeCentre([0, 0], end, shot.timing, contact)).toEqual(end)
    }
    expect(allocations).toHaveLength(4)
    expect(allocations.slice(2)).toEqual(allocations.slice(0, 2))
    expect(Math.max(...allocations)).toBeLessThanOrEqual(128 * 128)
    layer.reset()
    expect(new Set(released).size).toBe(4)
  })

  it('gives the three jets a larger simultaneous footprint with three distinct bright cores', () => {
    const measure = (n: number, t: number) => {
      const pixels = new Map<string, string>()
      const g = {
        fillStyle: '', save() {}, restore() {}, rotate() {}, y: 0,
        translate(_x: number, y: number) { this.y = y },
        fillRect(x: number, y: number, w: number, h: number) {
          for (let i = x; i < x + w; i++) for (let j = y; j < y + h; j++) pixels.set(i + ':' + (j + this.y), this.fillStyle)
        },
      }
      jets(g as unknown as CanvasRenderingContext2D, [0, 0], 'right', motion('recoil', 4, n), t)
      return pixels
    }
    const single = measure(1, 100), triple = measure(3, 210)
    expect(triple.size).toBeGreaterThan(single.size)
    for (const y of [-4, 0, 4]) expect(triple.get('6:' + y)).toBe('#fffce3')
    expect(measure(3, 410).size).toBe(0)
  })
})
