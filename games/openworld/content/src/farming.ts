// A plant's growth clock and its water are separate: Irrigation keeps water for the next stage,
// never lengthens the stage. The same watering tree serves a bucket and a sprinkler's neighbours.
import type { Cond, Effect, Rule, Tree } from '@openworld/engine'

const growing = { type: 'fixture', tags: ['crop', 'growing'] }

/** A ditch dug right beside the crop (docs/logs/0019): water runs to it, every stage, with no bucket. */
export const DITCH_BESIDE: Cond = { count: { role: 'host', in: 'area', radius: 1, match: { type: 'tile', tags: ['ditch'] }, cmp: { gte: 1 } } }
/** A crop has its water: watered (a bucket, a sprinkler, kept by Irrigation), or a ditch beside it. */
export const HAS_WATER: Cond = { any: [{ has: { role: 'host', status: 'watered' } }, DITCH_BESIDE] }

export function waterCrop(spread = false): Tree {
  const watered = (hours: number, retained: boolean): Tree => ({ do: [
    { op: 'addStatus', status: 'watered' },
    { op: 'addStatus', status: 'stage', duration: hours * 600 },
    retained ? { op: 'addStatus', status: 'irrigated' } : { op: 'removeStatus', status: 'irrigated' },
    ...(spread ? [{ op: 'emit', impulse: 'notify', to: { area: { radius: 1 } }, params: { what: 'water' }, filter: { ...growing, notStatus: ['watered'] } } as Effect] : []),
    { op: 'vfx', fx: 'splash' },
    { op: 'log', text: { en: 'You water {host}.', zh: '你给{host}浇了水。' } },
  ] })
  const duration = (retained: boolean): Tree => ({
    if: { prop: { role: 'host', key: 'growHours', cmp: 1 } }, then: watered(1, retained),
    else: { if: { prop: { role: 'host', key: 'growHours', cmp: 4 } }, then: watered(4, retained), else: watered(2, retained) },
  })
  return { if: { has: { role: 'actor', tag: 'skill:irrigation' } }, then: duration(true), else: duration(false) }
}

export const CROP_GROWTH_RULE: Rule = {
  id: 'farm/growth', source: { origin: 'base' }, host: growing, on: 'time/timer',
  doc: 'A watered crop grows on its own stage clock. Retained water carries a sprout through the next stage; the final stage spends all water, including before a perennial grows back. A crop with a ditch beside it has water at every stage, and shows it.',
  tree: {
    if: { all: [{ param: { key: 'status', cmp: 'stage' } }, HAS_WATER, { outdoors: true }] },
    then: {
      // beside a ditch, a stage that grows into another shows its water at once (the last stage, ripening, spends it)
      if: { all: [DITCH_BESIDE, { not: { has: { role: 'host', tag: 'ripening' } } }] },
      then: { do: [{ op: 'grow' }, { op: 'addStatus', status: 'watered' }, { op: 'removeStatus', status: 'irrigated' }] },
      else: {
        if: { all: [{ has: { role: 'host', status: 'irrigated' } }, { not: { has: { role: 'host', tag: 'ripening' } } }] },
        then: { do: [{ op: 'removeStatus', status: 'irrigated' }, { op: 'grow' }] },
        else: { do: [{ op: 'grow' }, { op: 'removeStatus', status: 'watered' }, { op: 'removeStatus', status: 'irrigated' }] },
      },
    },
    else: 'inherit',
  },
}
