// Both the live hand and a slow-motion preview use the same cue sheet.
// Levels here are linear gains; the host still owns master gain and mute.
import type { FxEvent } from '@openworld/engine'
import type { ItemSpriteDef } from '../../assets/types.ts'
import { facing, toldBlows, type Motion } from './weapon-motion.ts'

export const weaponSamples = [
  'hand-cannon',
  'bow-draw', 'bow-string', 'shaft-strike', 'long-blade', 'short-blade', 'edge-strike', 'knife-strike',
  'consecrate', 'seal-strike', 'focus', 'frost', 'ember', 'spell-strike',
  'heavy-swing', 'iron-strike', 'wood-strike', 'axe-strike', 'thrust', 'point-strike', 'holy-thrust',
] as const

type Sample = typeof weaponSamples[number]
export interface SoundCue {
  at: number
  name: string
  gain: number
  rate: number
}

export function weaponSounds(m: Motion, hit: boolean, element?: string): SoundCue[] {
  const cues: SoundCue[] = []
  const cue = (name: Sample, at: number, gain: number, rate = 1) => cues.push({ name, at, gain, rate })
  const { kind, release, beats, contact } = m
  if (kind === 'recoil') {
    // The field recording is a complete discharge. Barrel flashes and
    // contact are visual only. Keep the full stereo take at native speed.
    cue('hand-cannon', release, beats.length === 3 ? 1 : 0.76)
  } else if (kind === 'shoot') {
    cue('bow-draw', 0, 0.28)
    cue('bow-string', release, 0.59)
    if (hit) cue('shaft-strike', contact, 0.36)
  } else if (kind === 'seal') {
    cue('consecrate', release, 0.48)
    if (hit) cue('seal-strike', contact, 0.37)
  } else if (kind === 'point') {
    cue(element === 'fire' ? 'ember' : element === 'ice' ? 'frost' : 'focus', release, 0.49)
    if (hit) cue('spell-strike', contact, 0.31)
  } else {
    const knife = kind === 'knife'
    cue(knife ? 'short-blade' : 'long-blade', release, 0.58)
    if (hit) cue(knife ? 'knife-strike' : 'edge-strike', contact, knife ? 0.34 : 0.36, knife ? 1 : 0.97)
  }
  return cues.sort((a, b) => a.at - b.at)
}

type Voice = NonNullable<ItemSpriteDef['voice']>

export function fieldSounds(voice: Voice, hit: boolean, flight = 0): SoundCue[] {
  const rate = voice.rate ?? 1
  const cues = [{ at: 0, name: voice.release, gain: 0.53, rate }]
  if (hit) cues.push({ at: Math.max(flight, voice.after), name: voice.impact, gain: 0.41, rate })
  return cues
}

/** Plain catalogue animations keep their original sprites and timing. Only
 * replace the sounds of this actor's basic swing and its own contact marker. */
export function fieldEvents(events: FxEvent[], actor: string, voice: Voice): Map<FxEvent, SoundCue[]> {
  const sounds = new Map<FxEvent, SoundCue[]>()
  const told = toldBlows(events, actor)
  let attack: Extract<FxEvent, { t: 'vfx' }> | undefined
  let mark: [number, number] | undefined
  for (const e of events) {
    if ((e.t !== 'vfx' && e.t !== 'damage') || (e.cast !== undefined && !told.has(e.cast))) continue
    if (e.t === 'damage') {
      if (attack && e.by === actor && e.who === attack.target && e.amount > 0) {
        const length = attack.offset ? Math.hypot(...attack.offset) : Number(attack.fx.split(':')[3]) || 0
        sounds.set(attack, fieldSounds(voice, true, length ? 45 * length + 40 : 0))
      }
      continue
    }
    if (e.fx.startsWith('swing:') || e.fx.startsWith('bolt:')) {
      attack = e.who === actor ? e : undefined
      mark = undefined
      if (attack) {
        sounds.set(attack, fieldSounds(voice, false))
        const [kind, dir, flight, length] = attack.fx.split(':')
        const [x, y] = facing(kind === 'swing' ? dir : flight)
        const n = Number(length) || 1
        const [dx, dy] = attack.offset ?? [x * n, y * n]
        mark = attack.hitAt ?? [attack.x + dx, attack.y + dy]
      }
    } else if (e.fx === 'hit' && attack?.target && attack.map === e.map && mark && e.x === mark[0] && e.y === mark[1]) {
      sounds.set(e, [])
      attack = undefined
    }
  }
  return sounds
}
