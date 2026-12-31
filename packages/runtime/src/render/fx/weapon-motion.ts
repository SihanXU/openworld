// Presentation only. Times are milliseconds from the worker's accepted action.
// The body and the hand use one clock. No position, aim or cooldown is written back.
import type { FxEvent } from '@openworld/engine'
import type { Swing } from '../../assets/types.ts'

export type Stroke = 'shoot' | 'recoil' | 'seal' | 'point' | 'blade' | 'knife'
export interface Motion {
  kind: Stroke
  /** Displacement in tiles, independent of the cardinal walk frame. */
  offset?: [number, number]
  release: number
  beats: number[]
  contact: number
  rest: number
}

export function motion(kind: Stroke, length = 1, burst = 1): Motion {
  if (kind === 'knife') return { kind, release: 28, beats: [28], contact: 61, rest: 200 }
  if (kind === 'blade') return { kind, release: 42, beats: [42], contact: 96, rest: 266 }
  if (kind === 'point') return { kind, release: 112, beats: [112], contact: 112 + Math.max(28, Math.min(230, (length - 1) * 34)), rest: 312 }
  if (kind === 'seal') return { kind, release: 82, beats: [82], contact: 112, rest: 290 }
  if (kind === 'shoot') return { kind, release: 144, beats: [144], contact: 144 + Math.max(24, Math.min(180, (length - 1) * 23)), rest: 300 }
  const beats = burst === 3 ? [80, 136, 192] : [80]
  return { kind, release: 80, beats, contact: 80 + Math.max(12, Math.min(80, (length - 1) * 10)), rest: beats.at(-1)! + 172 }
}

type Fx = Extract<FxEvent, {t: 'vfx'}>
export interface BasicAction {
  cue: Fx
  dir: string
  length: number
  timing: Motion
  damage?: Extract<FxEvent, {t: 'damage'}>
  mark?: Fx
}

/** The casts among these that are this actor's basic blows: the worker tells one so that a game may stage it. */
export function toldBlows(events: FxEvent[], actor: string): Set<number> {
  return new Set(events.flatMap((e) => (e.t === 'cast' && e.kind === 'attack' && e.who === actor ? [e.seq] : [])))
}

/** A basic blow's short sequence is separate from the numbered hits of a skill.
 * A missed shot has no target mark. Never claim an unrelated status tick or a cast,
 * except a basic blow told as a cast of its own (`toldBlows`). */
export function basicActions(events: FxEvent[], actor: string, swing?: Swing, burst?: number, carry?: string): BasicAction[] {
  const cut = carry === 'knife' || carry === 'blade' ? carry : undefined
  const stroke = swing === 'sweep' ? cut : swing
  if (!stroke) return []
  const result: BasicAction[] = []
  const told = toldBlows(events, actor)
  let pending: BasicAction | undefined
  for (const e of events) {
    if ((e.t !== 'vfx' && e.t !== 'damage') || (e.cast !== undefined && !told.has(e.cast))) continue
    if (e.t === 'damage') {
      if (pending && e.by === actor && e.who === pending.cue.target && e.amount > 0 && !pending.damage && pending.length > 0) pending.damage = e
      continue
    }
    // The front target can dodge while the sweep's side targets still take
    // damage. Close the front cue at its mark even when no damage preceded it.
    if (e.fx === 'hit' && pending?.cue.target) {
      const [dx, dy] = displacement(pending)
      const [x, y] = pending.cue.hitAt ?? [pending.cue.x + dx, pending.cue.y + dy]
      if (e.map === pending.cue.map && e.x === x && e.y === y) {
        pending.mark = e
        pending = undefined
      }
      continue
    }
    const [kind, a, b, c, missile] = e.fx.split(':')
    if (kind !== 'swing' && kind !== 'bolt') continue
    pending = undefined
    if (e.who !== actor) continue
    // At a solid wall the worker can emit a swing with no travelling bolt.
    const near = swing === 'seal' || swing === 'sweep'
    const expected = swing === 'shoot' ? 'arrow' : swing === 'recoil' ? 'pellet' : undefined
    if (kind === 'bolt' && (near || missile !== expected)) continue
    const length = kind === 'swing' ? (near ? 1 : 0) : Number(c) || 1
    const timing = motion(stroke, e.offset && length ? Math.hypot(...e.offset) : length, burst)
    if (e.offset) timing.offset = e.offset
    pending = { cue: e, length, dir: kind === 'swing' ? a : b, timing }
    result.push(pending)
  }
  return result
}

export function displacement(a: BasicAction): [number, number] {
  if (a.length && a.cue.offset) return a.cue.offset
  const [dx, dy] = facing(a.dir)
  return [dx * a.length, dy * a.length]
}

export function facing(dir: string, offset?: [number, number]): [number, number] {
  if (offset && (offset[0] || offset[1])) {
    const len = Math.hypot(...offset)
    return [offset[0] / len, offset[1] / len]
  }
  return dir === 'up' ? [0, -1] : dir === 'down' ? [0, 1] : dir === 'left' ? [-1, 0] : [1, 0]
}

/** How long into the motion a staged blow's show begins: its own short draw ends as the weapon releases. */
export function lead({ kind, release }: Motion): number {
  return Math.max(0, release - (kind === 'shoot' || kind === 'recoil' ? 60 : kind === 'point' || kind === 'seal' ? 45 : 0))
}

/** Fast recoil, slower damped recovery. A subsequent barrel can fire during recovery. */
export function kick(t: number, timing: Motion): number {
  let sum = 0
  for (const beat of timing.beats) {
    const age = t - beat
    if (age < 0 || age > 145) continue
    const u = Math.max(0, age - 18) / 127
    sum += (age < 18 ? age / 18 : (1 - u) ** 2) * (timing.beats.length > 1 ? 0.83 : 1)
  }
  return Math.min(1, sum)
}
