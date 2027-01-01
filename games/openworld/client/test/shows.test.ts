import { describe, expect, it, vi } from 'vitest'
import { ADVANCEMENT_TYPES, SKILLS, SKILL_PROFESSIONS, SUMMONS } from '@openworld-game/content'
import { CATALOG } from '../src/catalog.ts'
import { SKILL_SHOWS } from '../src/shows/index.ts'

vi.mock('phaser', () => ({ default: { Scene: class {}, BlendModes: {}, TintModes: {}, Math: {}, GameObjects: {} } }))

// docs/skill-shows.md §5, §7: a cast with no show of the game's is staged by its kind's own (a ring, a star, a glow in
// the skill's colours) — every active skill of this game has its own, and so has every ordinary blow.

/** The keys a skill's show may stand under: its id, or its parts (`<id>:<beat>`, `<id>:*`). */
const shown = (id: string): boolean => id in SKILL_SHOWS || Object.keys(SKILL_SHOWS).some((k) => k.startsWith(`${id}:`))

describe('the skills\' shows', () => {
  it('every active skill has a show of its own', () => {
    const bare = SKILLS.filter((s) => s.active && !shown(s.id)).map((s) => s.id)
    expect(bare).toEqual([])
  })

  it('a skill told in parts (a rain\'s volleys, a doom\'s fall) has a show for the part', () => {
    const parts = SKILLS.filter((s) => s.active && (s.active.kind === 'rain' || s.active.kind === 'doom'))
    const beat = (kind: string) => (kind === 'rain' ? 'volley' : 'fall')
    const bare = parts.filter((s) => !(`${s.id}:${beat(s.active!.kind)}` in SKILL_SHOWS) && !(`${s.id}:*` in SKILL_SHOWS)).map((s) => s.id)
    expect(bare).toEqual([])
  })

  it('every profession\'s ordinary blow has its own show, and every called creature\'s that strikes', () => {
    const keys = [
      ...SKILL_PROFESSIONS.map((p) => `attack:${p.id}`),
      // (a stand-in neither moves nor strikes: the skill that sets it down says `stays`)
      ...Object.values(SUMMONS)
        .filter((type) => !SKILLS.some((s) => s.active?.creature === type && s.active.stays))
        .map((type) => `attack:${type.split('/').pop()}`),
    ]
    expect(keys.filter((k) => !(k in SKILL_SHOWS))).toEqual([])
    // (each called kind is a type of the game's)
    for (const type of Object.values(SUMMONS)) expect(ADVANCEMENT_TYPES.some((t) => t.id === type), type).toBe(true)
  })

  it('no show stands under a key that is no skill\'s, no blow\'s', () => {
    const ids = new Set(SKILLS.map((s) => s.id))
    const stray = Object.keys(SKILL_SHOWS).filter((k) => !k.startsWith('attack:') && !ids.has(k.split(':')[0]))
    expect(stray).toEqual([])
  })

  it('what the skills lay and call has a picture of its own, never the fallback\'s', () => {
    const bare = ADVANCEMENT_TYPES.filter((t) => t.sprite && !(t.sprite in (t.sprite.startsWith('creature:') ? CATALOG.creatures : CATALOG.fixtures))).map((t) => t.id)
    expect(bare).toEqual([])
  })
})
