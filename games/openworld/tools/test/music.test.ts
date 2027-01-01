// The music (docs/music.md): every map plays a cue the client has, at every hour and in every weather; every cue the
// runtime and the scenes ask for is there; every cue's `like` and versions name cues there are; every file is in the
// game's assets and its loudness measured (npm run loudness), so every piece plays as loud as the rest.

// the game handed to the runtime first, as its pages do (client/src/register.ts)
import '../../client/src/register.ts'
import { VALLEY, wildChunk } from '@openworld-game/content'
import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { MusicCue } from '@openworld/runtime/src/assets/types.ts'
import { resolveCue, type Moment } from '@openworld/runtime/src/audio/cues.ts'
import { CATALOG } from '../../client/src/catalog.ts'
import { fileOf, musicFiles } from '../src/audio/loudness.ts'
import { buildFord } from '../src/demo/world.ts'

const cues = CATALOG.music
/** A moment of each kind: every hour of the day in clear weather, and noon in every weather. */
const MOMENTS: Moment[] = [
  ...[5, 6.5, 12, 17.8, 19.5, 23].map((hour) => ({ hour, dusk: 19, dawn: 6, weather: 'sun' })),
  ...['rain', 'storm', 'snow', 'fog'].map((weather) => ({ hour: 12, dusk: 19, dawn: 6, weather })),
]

describe('music', () => {
  it('plays Firstlight’s own daytime theme in all weather and keeps its evening cue', () => {
    const { chunks } = buildFord()
    const village = chunks.find((c) => c.map.id === 'meadow')!.map
    const day = { hour: 12, dusk: 19, dawn: 6, weather: 'sun' }
    const theme = ['lsw/Audio/Musics/che-shui-ma-long.ogg']
    for (const weather of ['sun', 'cloud', 'rain', 'storm', 'fog']) {
      expect(resolveCue(cues, village.music!, { ...day, hour: 6.17, weather })?.cue.tracks).toEqual(theme)
      expect(resolveCue(cues, village.music!, { ...day, weather })?.cue.tracks).toEqual(theme)
      expect(resolveCue(cues, village.music!, { ...day, hour: 18, weather })?.name).toBe('village_dusk')
    }
    const store = chunks.find((c) => c.map.id === 'meadow.store')!.map
    // The same mood keeps the playing strand (or its rest) when entering and leaving the shop.
    expect(store.music).toBe(village.music)
    for (const moment of MOMENTS) expect(resolveCue(cues, store.music!, moment)).toEqual(resolveCue(cues, village.music!, moment))
    for (const id of ['waystation', 'emberfall', 'mill', 'meadow.church']) {
      const map = chunks.find((c) => c.map.id === id)!.map
      expect(resolveCue(cues, map.music!, day)?.name).not.toBe('firstlight')
    }
    const haven = chunks.find((c) => c.map.id === 'haven')!.map
    for (const moment of [day, { ...day, weather: 'rain' }]) {
      const cue = resolveCue(cues, haven.music!, moment)?.cue
      expect(cue?.tracks).toEqual(['lsw/Audio/Musics/che-shui-ma-long.ogg'])
      expect(cue?.rest).toEqual([5, 5])
    }
    for (const weather of ['sun', 'rain', 'storm']) {
      expect(resolveCue(cues, haven.music!, { ...day, hour: 23, weather })?.cue).toMatchObject({
        tracks: ['own/Audio/Musics/depersonalization-22.ogg'], rest: [120, 120], volume: 0.28, enterImmediately: true,
      })
    }
  })

  it('plays only the soft pieces on the title and in every place, the pack’s 8-bit ones left to fights, bosses and scenes', () => {
    const { chunks } = buildFord()
    const loud: string[] = []
    for (const mood of [...new Set(['title', 'outdoor', 'indoor', 'dark', ...chunks.map((c) => c.map.music ?? c.map.light ?? 'outdoor')])]) {
      for (const m of MOMENTS) {
        const r = resolveCue(cues, mood, m)
        for (const t of r?.cue.tracks ?? []) if (!t.startsWith('own/') && t !== 'lsw/Audio/Musics/che-shui-ma-long.ogg') loud.push(`${mood} (${r?.name}) at ${m.hour}h ${m.weather}: ${t}`)
      }
    }
    expect(loud).toEqual([])
  })

  it('keeps the descent quiet by day and selects the shared night themes in every weather', () => {
    const { chunks } = buildFord()
    const themes = [
      {
        maps: { ford: 39, meadow: 'firstlight', 'meadow.store': 'firstlight', dawnhill: 'village_afterglow', foot: 37, summit: 43 },
        track: 'own/Audio/Musics/depersonalization-22.ogg',
      },
      { maps: { pasture: 18, forest: 'forest', hollow: 'hollow' }, track: 'own/Audio/Musics/depersonalization-23.ogg' },
    ]
    for (const { maps, track } of themes) {
      for (const [id, originalCue] of Object.entries(maps)) {
        const map = chunks.find((c) => c.map.id === id)!.map
        for (const weather of ['sun', 'cloud', 'rain', 'storm', 'snow', 'fog']) {
          const moment = { dusk: 19, dawn: 6, weather }
          for (const hour of [19, 23, 0, 5.99]) {
            const cue = resolveCue(cues, map.music!, { ...moment, hour })?.cue
            expect(cue?.tracks, id).toEqual([track])
            expect(cue?.volume, id).toBe(track.endsWith('22.ogg') ? 0.4 : 0.38)
            expect(cue?.rest, id).toBeUndefined()
            expect(cue?.enterImmediately, id).toBe(true)
          }
          for (const hour of [6, 12, 18.99]) {
            const current = resolveCue(cues, map.music!, { ...moment, hour })
            if (typeof originalCue === 'number') {
              expect(current?.cue.tracks, id).toEqual([`own/Audio/Musics/depersonalization-${originalCue}.m4a`])
              expect(current?.cue.volume, id).toBeLessThanOrEqual(0.4)
              expect(current?.cue.rest, id).toEqual([60, 120])
            } else expect(current, id).toEqual(resolveCue(cues, originalCue, { ...moment, hour, weather: 'sun' }))
          }
        }
      }
    }
  })

  it('plays Village Afterglow on the Wayside and Dawn Hill, leaving the field fallback intact', () => {
    const wayside = wildChunk(1517, 5, 6, 'ow_plain', undefined).map
    const hill = buildFord().chunks.find((c) => c.map.id === 'dawnhill')!.map
    const day = { hour: 12, dawn: 6, dusk: 19, weather: 'sun' }
    for (const hour of [6, 12, 18.5]) {
      for (const map of [wayside, hill]) {
        expect(resolveCue(cues, map.music!, { ...day, hour })?.cue).toMatchObject({
          tracks: ['own/Audio/Musics/village-afterglow.ogg'], volume: 0.45, rest: [45, 90],
        })
      }
    }
    expect(resolveCue(cues, wayside.music!, { ...day, hour: 23 })?.name).toBe('field_night')
    expect(resolveCue(cues, 'outdoor', day)?.name).toBe('field')
  })

  it('keeps rain low at the Reed Bend, with the river themes in dry weather', () => {
    const { chunks } = buildFord()
    const bend = chunks.find((c) => c.map.id === 'reedbend')!.map.music!
    for (const hour of [6, 12, 18, 23]) {
      const clear = { hour, dawn: 6, dusk: 19, weather: 'sun' }
      expect(resolveCue(cues, bend, clear)).toEqual(resolveCue(cues, 'river', clear))
      for (const weather of ['rain', 'storm']) {
        expect(resolveCue(cues, bend, { ...clear, weather })?.cue).toMatchObject({
          tracks: ['own/Audio/Musics/depersonalization-05.m4a'], volume: 0.18, rest: [90, 150], enterImmediately: true,
        })
      }
    }
  })

  it('opens Fennick’s recollection with the music box', () => {
    const memory = buildFord().index.steps?.find((s) => s.id === 'fennick_memory')
    expect(memory?.script?.[0]).toEqual({ music: 'fennick_memory' })
    expect(resolveCue(cues, 'fennick_memory')?.cue.tracks).toEqual(['own/Audio/Musics/depersonalization-17.m4a'])
  })

  it('links the fields and west woods to their nearby daytime themes without changing their nights', () => {
    const { chunks } = buildFord()
    const dell = chunks.find((c) => c.map.id === 'charcoal')!.map.music!
    const dusk = { hour: 18, dawn: 6, dusk: 19, weather: 'sun' }
    const night = { ...dusk, hour: 23 }
    for (const [x, y] of [[4, 5], [4, 6], [4, 7], [4, 8], [5, 8], [5, 9]]) {
      const mood = wildChunk(1517, x, y, 'ow_plain', undefined).map.music!
      const other = y === 5 ? 'dusklea' : dell
      expect(resolveCue(cues, mood, dusk)).toEqual(resolveCue(cues, other, dusk))
      expect(resolveCue(cues, mood, dusk)?.cue.tracks).toEqual([`own/Audio/Musics/depersonalization-${y === 5 ? 18 : 38}.m4a`])
      expect(resolveCue(cues, mood, night)?.name).toBe('field_night')
    }
    expect(resolveCue(cues, dell, night)?.name).toBe('dark_forest')
  })

  it('plays the same soft rain across exposed towns, roads and woodland in rain and storms', () => {
    const { chunks } = buildFord()
    const mill = chunks.find((c) => c.map.id === 'mill')!.map
    for (const mood of [mill.music!, 'village', 'field', 'forest', 'river', 'outdoor']) {
      for (const hour of [12, 23]) for (const weather of ['rain', 'storm']) {
        const rain = resolveCue(cues, mood, { hour, dusk: 19, dawn: 6, weather })
        expect(rain?.name, mood).toBe('soft_rain')
        expect(rain?.cue.volume, mood).toBe(0.18)
      }
    }
  })

  it('uses separate tracks for travel and combat without bringing back the old night battle playlist', () => {
    const { index, chunks } = buildFord()
    const world = chunks.find((c) => c.map.id === 'overworld')!.map
    for (const moment of MOMENTS) {
      expect(resolveCue(cues, world.music!, moment)?.cue).toMatchObject({
        tracks: ['own/Audio/Musics/the-long-road.ogg'], volume: 0.56, rest: [25, 50],
      })
      const fight = resolveCue(cues, 'battle', moment)?.cue
      expect(fight?.tracks).toEqual(['own/Audio/Musics/crossed-blades.ogg'])
      expect(fight?.volume).toBe(0.75)
      expect(fight?.rest).toBeUndefined()
    }
    expect(index.steps?.find((s) => s.id === 'dusk_battle')?.script?.[0]).toEqual({ music: 'lashmarks_battle' })
    for (const weather of ['sun', 'rain', 'storm', 'fog', 'snow']) {
      const night = { hour: 23, dawn: 6, dusk: 19, weather }
      const wet = weather === 'rain' || weather === 'storm'
      const battle = resolveCue(cues, 'battle', night)?.cue
      expect(battle?.volume).toBe(wet ? 0.44 : 0.75)
      expect(battle?.fightFade ?? 0.6).toBe(wet ? 1.6 : 0.6)
      expect(battle?.tracks).toEqual(['own/Audio/Musics/crossed-blades.ogg'])
      expect(resolveCue(cues, 'lashmarks_battle', night)?.cue.tracks).toEqual([
        'Audio/Musics/28 - Tension.ogg', 'own/Audio/Musics/depersonalization-46.m4a',
      ])
    }
    expect(resolveCue(cues, 'lashmarks_battle')?.cue).toMatchObject({
      tracks: ['Audio/Musics/17 - Fight.ogg', 'own/Audio/Musics/depersonalization-46.m4a'], volume: 0.6,
    })
  })

  it('shares a looping track 26 across all three barrow floors', () => {
    const { chunks } = buildFord()
    const floor = (id: string) => chunks.find((c) => c.map.id === id)!.map
    const entrance = floor('barrow')
    const ossuary = floor('ossuary')
    const sanctum = floor('sanctum')
    expect(entrance.music).toBe(ossuary.music)
    for (const moment of MOMENTS) {
      const resolved = resolveCue(cues, entrance.music!, moment)
      expect(resolved?.cue.tracks).toEqual(['own/Audio/Musics/depersonalization-26.ogg'])
      expect(resolved?.cue.rest).toBeUndefined()
      expect(resolved?.cue.volume).toBe(0.36)
      expect(resolveCue(cues, ossuary.music!, moment)?.name).toBe(resolved?.name)
      expect(resolveCue(cues, sanctum.music!, moment)?.name).toBe(resolved?.name)
    }
  })

  it('suppresses crickets only on the three maps with track 23', () => {
    expect(CATALOG.noCrickets).toEqual(['pasture', 'forest', 'hollow'])
  })

  it('keeps exploration music in ordinary fights on the valley paths and their generated clearings', () => {
    const clearings = Object.keys(VALLEY).map((cell) => {
      const [x, y] = cell.split(',').map(Number)
      return wildChunk(1517, x, y, 'ow_plain', undefined).map.id
    })
    expect(new Set(CATALOG.noBattleMusic)).toEqual(new Set([
      'ford', 'meadow', 'meadow.store', 'dawnhill', 'foot', 'summit', 'pasture', 'forest', 'hollow', 'barrow', 'ossuary',
      'mill', 'charcoal', 'reedbend', ...clearings,
    ]))
    for (const id of ['hillmine', 'chapel', 'sanctum', 'wild.40.40']) expect(CATALOG.noBattleMusic).not.toContain(id)
  })

  it('keeps Battle Thrill and the White Knight’s phase changes separate from ordinary fights', () => {
    expect(resolveCue(cues, 'boss:dragon')?.cue.tracks).toEqual(['lsw/Audio/Musics/battle-thrill.ogg'])
    expect(resolveCue(cues, 'boss:alberic')?.cue.tracks).toEqual(['Audio/Musics/24 - Final Area.ogg'])
    expect(resolveCue(cues, 'boss:alberic:2')?.cue.tracks).toEqual(['Audio/Musics/10 - Dark Castle.ogg'])
  })

  it('gives landmarks and matching terrain the same daytime music and preserves field changes', () => {
    const { chunks, backdrop } = buildFord()
    const day = { hour: 12, dawn: 6, dusk: 19, weather: 'sun' }
    const check = (mood: string, track: string, volume: number, base = 'field') => {
      expect(resolveCue(cues, mood, day)?.cue).toMatchObject({
        tracks: ['own/Audio/Musics/depersonalization-' + track], volume, rest: [60, 120],
      })
      for (const moment of [{ ...day, hour: 18 }, { ...day, hour: 23 }, { ...day, weather: 'storm' }]) {
        expect(resolveCue(cues, mood, moment)).toEqual(resolveCue(cues, base, moment))
      }
    }
    for (const [region, terrain, id, track, volume] of [
      ['frostfang', 'ow_snow', '', '20.m4a', 0.24],
      ['palefen', 'ow_marsh', 'drowned', '08.m4a', 0.29],
      ['palefen', 'ow_deadwood', 'drowned', '08.m4a', 0.29],
      ['redmarch', 'ow_badlands', 'lashmarks', '45.m4a', 0.32],
      ['tithe', 'ow_salt', 'saltpans', '34.m4a', 0.31],
      ['altar', 'ow_highland', 'whitestair', '23.ogg', 0.31],
    ] as const) {
      const wild = wildChunk(1517, 40, 40, terrain, undefined, region).map
      check(wild.music!, track, volume)
      if (id) expect(chunks.find(c => c.map.id === id)?.map.music).toBe(wild.music)
      expect(wildChunk(1517, 40, 40, 'ow_road', undefined, region).map.music).toBeUndefined()
    }
    for (const id of ['haven.lake', 'haven.springs']) check(chunks.find(c => c.map.id === id)!.map.music!, '43.m4a', 0.29)
    for (let i = 1; i <= 8; i++) {
      const quarter = backdrop.find(c => c.map.id === `holy.quarter-${i}`)!.map
      check(quarter.music!, '13.m4a', 0.35, i <= 5 ? 'village' : 'field')
      expect(resolveCue(cues, quarter.music!, day)?.name).toBe('holy_streets')
    }
    expect(resolveCue(cues, 'kneelfield', day)?.cue.volume).toBe(0.39)
  })

  it('keeps alternate scene tracks and later boss phases independent of the new pieces', () => {
    expect(resolveCue(cues, 'sorrow')?.cue).toMatchObject({
      tracks: ['own/Audio/Musics/depersonalization-36.m4a', 'Audio/Musics/29 - Lament.ogg'], volume: 0.43,
    })
    expect(resolveCue(cues, 'ending')?.cue).toMatchObject({
      tracks: ['own/Audio/Musics/depersonalization-02.m4a', 'Audio/Musics/25 - End Theme 2.ogg'], volume: 0.45,
    })
    expect(resolveCue(cues, 'boss:dragon')?.cue.volume).toBe(0.72)
    expect(resolveCue(cues, 'boss:witnesses')?.cue).toMatchObject({
      tracks: ['own/Audio/Musics/depersonalization-04.m4a'], volume: 0.59,
    })
    expect(resolveCue(cues, 'boss:witnesses:2')?.cue.tracks).toEqual(['Audio/Musics/19 - Ascension.ogg'])
  })

  it('every map plays a cue the client has, whatever the hour and the weather', () => {
    const { chunks } = buildFord()
    const bad: string[] = []
    for (const c of chunks) {
      const mood = c.map.music ?? c.map.light ?? 'outdoor'
      for (const m of MOMENTS) if (!resolveCue(cues, mood, m)) bad.push(`${c.map.id}: ${mood} at ${m.hour}h ${m.weather}`)
    }
    expect(bad).toEqual([])
  })

  it('has every cue the runtime and the scenes ask for', () => {
    const { steps } = buildFord().index
    const asked = new Set(['title', 'battle', 'boss', 'outdoor', 'indoor', 'dark'])
    for (const s of steps ?? []) for (const c of s.script ?? []) if ('music' in c && c.music) asked.add(c.music)
    expect([...asked].filter((n) => !resolveCue(cues, n, MOMENTS[2]))).toEqual([])
    // (the scenes do ask for some)
    expect(asked.size).toBeGreaterThan(6)
  })

  it("names only cues there are in its likes and versions, and every cue has pieces", () => {
    const bad: string[] = []
    for (const [name, raw] of Object.entries(cues)) {
      if (typeof raw === 'string') continue
      const cue = raw as MusicCue
      if (cue.like && cues[cue.like] === undefined) bad.push(`${name}: like ${cue.like}`)
      for (const [m, v] of Object.entries(cue.at ?? {})) if (cues[v!] === undefined) bad.push(`${name}: at ${m} ${v}`)
      if (!cue.like && !cue.tracks?.length) bad.push(`${name}: no pieces`)
      if (cue.rest && !(cue.rest[0] >= 0 && cue.rest[1] >= cue.rest[0])) bad.push(`${name}: rest ${cue.rest}`)
      for (const m of MOMENTS) if (!resolveCue(cues, name, m)) bad.push(`${name}: nothing at ${m.hour}h ${m.weather}`)
    }
    expect(bad).toEqual([])
  })

  it('has every file in the assets, its loudness measured', () => {
    const files = musicFiles()
    expect(files.filter((f) => !existsSync(fileOf(f)))).toEqual([])
    expect(files.filter((f) => typeof CATALOG.loudness?.[f] !== 'number')).toEqual([])
  })
})
