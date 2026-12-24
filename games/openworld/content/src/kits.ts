// The creatures' own skills (docs/creatures.md): each kind's kit — what its behaviour takes up and how it is aimed and
// timed (the kits module) — and its rule, which says what lands. A skill is a creature's act (`use` with the param
// `kit`); its rule answers with `unleash`, so what a wolf's lunge or a spider's web does is data like any other answer.
// The skills come from the setting (docs/lore.md §2): the First Night seeping in — beasts gone strange, the dead that
// do not rest, things of the night that do not belong to the world. The late roads' three (docs/creatures.md §14) each ask
// an answer none before them did: the Hollow Clerk weighs a blow and gives it back (wait it out), the bog wisp draws one
// in to its corpse-light (step off its row), the Restless robe the dead and mend them (fell them first).

import type { CreatureSkill, Effect, Rule, StatusDef, TypeDef } from '@openworld/engine'
import { CALL, CLING, DO, ELEMENT, HARM, POWER, kitRule, skill, unleash } from './afflictions.ts'

// ------------------------------------------------------------------ the skills

const HOP = skill('hop', 'Hop', '弹跳', { shape: 'circle', aim: 'target', radius: 1, move: 'leap', range: [2, 3], windup: 8, cooldown: 40, chance: 0.6, color: HARM })
const LUNGE = skill('lunge', 'Lunge', '扑咬', { shape: 'line', aim: 'target', radius: 3, move: 'dash', aligned: true, range: [2, 3], windup: 7, cooldown: 50, chance: 0.7, color: HARM })
const HOWL = skill('howl', 'Howl', '狼嚎', { shape: 'circle', aim: 'self', radius: 0, range: [1, 8], windup: 10, cooldown: 600, below: 0.6, color: CALL })
const CHARGE = skill('charge', 'Charge', '冲撞', { shape: 'line', aim: 'target', radius: 5, move: 'dash', aligned: true, range: [2, 5], windup: 12, cooldown: 60, color: HARM })
const SWOOP = skill('swoop', 'Swoop', '俯冲', { shape: 'line', aim: 'target', radius: 3, move: 'dash', back: 2, aligned: true, range: [2, 3], windup: 6, cooldown: 40, chance: 0.7, color: HARM })
const GRAB = skill('grab', 'Grasp', '腐臂紧抓', { shape: 'cross', aim: 'self', radius: 1, range: [1, 1], windup: 10, cooldown: 50, chance: 0.6, color: CLING })
const BONE = skill('bone', 'Bone Toss', '掷骨', { shape: 'line', aim: 'target', radius: 5, aligned: true, range: [2, 5], windup: 8, cooldown: 40, color: HARM })
const WAIL = skill('wail', 'Wail', '哀嚎', { shape: 'circle', aim: 'self', radius: 2, range: [1, 2], windup: 12, cooldown: 70, color: CLING })
const SLAM = skill('slam', 'Ground Slam', '震地', { shape: 'circle', aim: 'self', radius: 2, range: [1, 2], windup: 16, cooldown: 60, color: HARM })
const FIREBALL = skill('fireball', 'Fireball', '火球', { shape: 'circle', aim: 'target', radius: 1, range: [2, 5], windup: 10, cooldown: 50, color: HARM })
const DISCHARGE = skill('discharge', 'Discharge', '放电', { shape: 'cross', aim: 'target', radius: 2, range: [2, 4], windup: 10, cooldown: 50, color: HARM })
const WEB = skill('web', 'Web Spit', '吐丝', { shape: 'circle', aim: 'target', radius: 1, range: [2, 4], windup: 8, cooldown: 60, color: CLING })
// a sporecap's breath: a disk of poison round it (docs/creatures.md §12)
const SPORES = skill('spores', 'Spore Cloud', '孢子云', { shape: 'circle', aim: 'self', radius: 2, range: [1, 2], windup: 12, cooldown: 60, color: CLING })
const BREATH = skill('breath', 'Ember Breath', '余烬吐息', { shape: 'cone', aim: 'self', radius: 3, aligned: true, range: [1, 3], windup: 10, cooldown: 50, color: HARM })
const SHELL = skill('shell', 'Shell Up', '缩壳', { shape: 'circle', aim: 'self', radius: 0, range: [1, 4], windup: 4, cooldown: 150, below: 0.5, color: CALL })
const WEIGH = skill('weigh', 'Weigh', '称量', { shape: 'circle', aim: 'self', radius: 0, range: [1, 2], windup: 6, cooldown: 70, color: CALL })
const TALLY = skill('tally', 'Strike the Account', '勾账', { shape: 'cone', aim: 'self', radius: 2, aligned: true, range: [1, 2], windup: 10, cooldown: 40, color: HARM })
const BECKON = skill('beckon', 'Beckon', '招引', { shape: 'line', aim: 'target', radius: 5, aligned: true, range: [2, 4], windup: 10, cooldown: 60, then: 'corpse_light', color: CLING })
const CORPSE_LIGHT = skill('corpse_light', 'Corpse Light', '尸火', { shape: 'circle', aim: 'self', radius: 1, range: [0, 0], windup: 6, cooldown: 0, color: HARM })
const HOW_LONG = skill('how_long', 'How Long?', '还要多久', { shape: 'circle', aim: 'self', radius: 5, range: [1, 8], windup: 14, cooldown: 90, chance: 0.5, color: CALL })
const PLEA = skill('plea', 'Plea', '哀求', { shape: 'line', aim: 'target', radius: 4, aligned: true, range: [2, 4], windup: 10, cooldown: 50, color: CLING })

const C = 'actor/creature'
const CLERK = `${C}/undead/clerk`
const BOG_WISP = `${C}/wisp/bog_wisp`
const RESTLESS = `${C}/undead/restless`
/** A spider's web left on the ground: it holds who wades in, a blow or a flame tears it, it sags away in twelve seconds. */
export const COBWEB = 'fixture/nature/web'
const L = (en: string, zh: string) => ({ en, zh })
const rule = (r: Omit<Rule, 'source'>): Rule => ({ ...r, source: { origin: 'base' } })

/** Each kind's kit, by type (a kind's is the nearest its type or an ancestor names). */
export const KITS: Record<string, CreatureSkill[]> = {
  [`${C}/slime`]: [HOP],
  [`${C}/beast/wolf`]: [HOWL, LUNGE],
  [`${C}/beast/frost_wolf`]: [HOWL, LUNGE],
  [`${C}/beast/boar`]: [CHARGE],
  [`${C}/beast/bat`]: [SWOOP],
  [`${C}/undead/zombie`]: [GRAB],
  [`${C}/undead/skeleton`]: [BONE],
  [`${C}/undead/ghost`]: [WAIL],
  [`${C}/golem`]: [SLAM],
  [`${C}/imp`]: [FIREBALL],
  [`${C}/wisp`]: [DISCHARGE],
  [`${C}/spider`]: [WEB],
  [`${C}/whelp`]: [BREATH],
  [`${C}/crab`]: [SHELL],
  [`${C}/fungus`]: [SPORES],
  [CLERK]: [WEIGH, TALLY],
  [BOG_WISP]: [BECKON, CORPSE_LIGHT],
  [RESTLESS]: [PLEA, HOW_LONG],
}

// ------------------------------------------------------------------ the rules

export const KIT_RULES: Rule[] = [
  ...kitRule('kit/slime', `${C}/slime`, 'A slime\'s Hop: it leaps onto the foe\'s cell and splashes the cells around it, in its own element.', [
    ['hop', DO(unleash({ power: POWER(1.5), element: ELEMENT, edge: 'blunt' }), { op: 'vfx', fx: 'splash' })],
  ]),
  ...kitRule('kit/wolf', [`${C}/beast/wolf`, `${C}/beast/frost_wolf`], 'A wolf\'s Lunge: it dashes along the row to the first foe and bites, opening a bleed; its Howl, hurt: every beast near is frenzied, itself too.', [
    ['lunge', DO(unleash({ power: POWER(1.5), element: ELEMENT, edge: 'cut', coat: 'bleeding' }))],
    ['howl', DO({ op: 'addStatus', status: 'frenzied' }, { op: 'emit', impulse: 'coat', to: { around: 6 }, params: { substance: 'frenzied' }, filter: { tags: ['beast'] } }, { op: 'vfx', fx: 'gust' })],
  ]),
  ...kitRule('kit/boar', `${C}/beast/boar`, 'A boar\'s Charge: it runs headlong down the row; the first foe it meets is struck hard, thrown back two cells and stunned; it runs into a wall or a tree and is stunned itself.', [
    ['charge', DO(unleash({ power: POWER(2), edge: 'blunt', coat: 'stunned', push: 2 }))],
  ]),
  ...kitRule('kit/bat', `${C}/beast/bat`, 'A bat\'s Swoop: it darts down the row to the first foe, bites, drinks a little of it and springs back.', [
    ['swoop', DO(unleash({ power: POWER(1.2), edge: 'pierce', heal: 1 }))],
  ]),
  ...kitRule('kit/zombie', `${C}/undead/zombie`, 'A zombie\'s Grasp: it reaches out on every side; what it catches is held, slowed as in a mire.', [
    ['grab', DO(unleash({ power: POWER(1), edge: 'blunt', coat: 'mired' }))],
  ]),
  ...kitRule('kit/skeleton', `${C}/undead/skeleton`, 'A skeleton\'s Bone Toss: a bone thrown down the row at the foe.', [
    ['bone', DO(unleash({ power: POWER(1), edge: 'blunt' }))],
  ]),
  ...kitRule('kit/ghost', `${C}/undead/ghost`, 'A ghost\'s Wail: those around it are struck senseless a moment, and touched by its cold.', [
    ['wail', DO(unleash({ power: POWER(0.8), element: ELEMENT, edge: 'magic', coat: 'stunned' }))],
  ]),
  ...kitRule('kit/golem', `${C}/golem`, 'A golem\'s Ground Slam: slow to rise, it brings both fists down; all around it are struck in its element and thrown back a cell.', [
    ['slam', DO(unleash({ power: POWER(1.6), element: ELEMENT, edge: 'blunt', push: 1 }), { op: 'vfx', fx: 'dust' })],
  ]),
  ...kitRule('kit/imp', `${C}/imp`, 'An imp\'s Fireball: it lobs fire onto the foe\'s cell and the cells around it.', [
    ['fireball', DO(unleash({ power: POWER(1.2), element: 'fire', edge: 'magic' }))],
  ]),
  ...kitRule('kit/wisp', `${C}/wisp`, 'A wisp\'s Discharge: lightning runs out from the foe\'s cell along the row and the column.', [
    ['discharge', DO(unleash({ power: POWER(1), element: 'lightning', edge: 'magic' }))],
  ]),
  // its plain bite poisons, a third of the time (the bite is the bare body's blow, core/use, with a coat beside it)
  ...kitRule('kit/spider', `${C}/spider`, 'A spider\'s Web Spit: what stands on the cells it spits on is webbed, wading at a third of the pace. Its bite is venomous: one bite in four poisons.', [
    // and the web stays: a cobweb on each cell it fell on that no one stands on (the trap, WEB_RULES)
    ['web', DO(unleash({ coat: 'webbed', leave: COBWEB }))],
  ], {
    if: { all: [{ none: 'instrument' }, { param: { key: 'attack', cmp: true } }] },
    then: DO(
      { op: 'emit', impulse: 'strike', to: 'target', params: { power: { param: 'power' }, element: ELEMENT, edge: 'pierce' } },
      { op: 'emit', impulse: 'coat', to: 'target', params: { substance: 'poisoned' }, chance: 0.25, filter: { type: 'actor' } },
    ),
    else: 'inherit',
  }),
  ...kitRule('kit/fungus', `${C}/fungus`, 'A sporecap\'s Spore Cloud: it puffs its spores out two cells round it; those in it are struck a little and poisoned.', [
    ['spores', DO(unleash({ power: POWER(0.8), edge: 'magic', coat: 'poisoned' }), { op: 'vfx', fx: 'smoke' })],
  ]),
  ...kitRule('kit/whelp', `${C}/whelp`, 'A whelp\'s Ember Breath: a cone of fire before it.', [
    ['breath', DO(unleash({ power: POWER(1.2), element: 'fire', edge: 'magic' }))],
  ]),
  ...kitRule('kit/crab', `${C}/crab`, 'A crab\'s Shell Up, hurt: it draws into its shell, hard to hurt and slow a while.', [
    ['shell', DO({ op: 'addStatus', status: 'shelled' }, { op: 'vfx', fx: 'dust' })],
  ]),
  ...kitRule('kit/clerk', CLERK, 'A Hollow Clerk\'s skills: it lifts its scale and Weighs, standing a second and a half, and every blow it takes meanwhile it turns back on the one who struck; then it Strikes the Account, a cut across the cone before it.', [
    ['weigh', DO({ op: 'addStatus', status: 'weighing' }, { op: 'vfx', fx: 'gust' })],
    ['tally', DO(unleash({ power: POWER(1.4), edge: 'cut' }))],
  ]),
  rule({
    id: 'clerk/weigh',
    doc: 'A Hollow Clerk weighing takes no hurt from a blow, and the one who struck is struck back with the weight of its own (its own attack).',
    host: { type: CLERK, status: ['weighing'] },
    on: 'impulse/strike',
    tree: DO({ op: 'emit', impulse: 'strike', to: 'actor', actor: 'host', params: { power: { prop: 'atk', of: 'host' }, edge: 'magic', thorn: true }, filter: { type: 'actor' } }, { op: 'vfx', fx: 'sparks' }),
  }),
  ...kitRule('kit/bog_wisp', BOG_WISP, 'A bog wisp\'s Beckon draws whoever stands in its row three cells toward it, and its Corpse Light burns the cells round it at once.', [
    ['beckon', DO(unleash({ edge: 'magic', pull: 3 }))],
    ['corpse_light', DO(unleash({ power: POWER(1.3), edge: 'magic' }), { op: 'vfx', fx: 'smoke' })],
  ]),
  ...kitRule('kit/restless', RESTLESS, 'The Restless cry How Long?: every one of the dead within five cells is robed and mends a while, itself too; their Plea reaches down the row and holds what it touches as in a mire.', [
    ['how_long', DO({ op: 'addStatus', status: 'robed' }, { op: 'emit', impulse: 'coat', to: { around: 5 }, params: { substance: 'robed' }, filter: { tags: ['undead'] } }, { op: 'vfx', fx: 'gust' })],
    ['plea', DO(unleash({ power: POWER(1), edge: 'magic', coat: 'mired' }))],
  ]),
]

// ------------------------------------------------------------------ the elites (docs/creatures.md §10)
// The gatekeepers of the minor monsters: the barrow warden, the cyclops, the Slime King. They take their skills up as any
// minor monster does (the kit goal: when a skill's conditions hold), never by a boss's director; what makes them a fight of
// their own is a kit of two to four, a chain (`then`) and a guard that waits out a hold (`steady`).

// the barrow warden: Tomas, the Order's sworn brother, who still holds his post before the altar (docs/chapter-1.md §11)
const VIGIL_SWEEP = skill('vigil_sweep', 'Vigil Sweep', '守夜横扫', { shape: 'cone', aim: 'self', radius: 2, range: [1, 2], windup: 10, cooldown: 40, color: HARM })
const SHIELD_CHARGE = skill('shield_charge', 'Shield Charge', '盾冲', { shape: 'line', aim: 'target', radius: 4, move: 'dash', aligned: true, range: [2, 4], windup: 12, cooldown: 70, then: 'vigil_sweep', color: HARM })
const HOLD_POST = skill('hold_post', 'Hold the Post', '坚守岗位', { shape: 'ring', aim: 'self', radius: 3, range: [1, 5], windup: 14, cooldown: 240, below: 0.5, steady: true, color: CLING })

// the cyclops of the old mine, on the ore it has hoarded
const BOULDER = skill('boulder', 'Boulder Toss', '掷石', { shape: 'circle', aim: 'target', radius: 1, range: [3, 6], windup: 14, cooldown: 50, color: HARM })
const STOMP = skill('stomp', 'Stomp', '跺地', { shape: 'circle', aim: 'self', radius: 2, range: [1, 2], windup: 16, cooldown: 50, then: 'aftershock', color: HARM })
// (only ever the stomp's chain: no foe stands on its own cell, so its range [0, 0] never holds for the kit goal)
const AFTERSHOCK = skill('aftershock', 'Aftershock', '余震', { shape: 'ring', aim: 'self', radius: 3, range: [0, 0], windup: 8, cooldown: 0, color: HARM })
const GLARE = skill('glare', 'Baleful Glare', '独眼凝视', { shape: 'line', aim: 'target', radius: 6, aligned: true, range: [2, 6], windup: 12, cooldown: 90, color: CLING })

// the Slime King: a heap of slime with a crown in it
const ROYAL_HOP = skill('royal_hop', 'Royal Bounce', '王之弹跳', { shape: 'circle', aim: 'target', radius: 2, move: 'leap', range: [2, 4], windup: 12, cooldown: 40, color: HARM })
const SPLIT = skill('split', 'Split', '分裂', { shape: 'circle', aim: 'self', radius: 0, range: [1, 8], windup: 10, cooldown: 600, below: 0.5, spent: 'split', color: CALL })

/** The elites' kits, by type: two to four skills, a chain, a guard (kit-contract.test.ts, the elite tier). */
export const ELITE_KITS: Record<string, CreatureSkill[]> = {
  [`${C}/undead/warden`]: [HOLD_POST, SHIELD_CHARGE, VIGIL_SWEEP],
  [`${C}/cyclops`]: [GLARE, BOULDER, STOMP, AFTERSHOCK],
  [`${C}/slime/king_slime`]: [SPLIT, ROYAL_HOP],
}

/** Its brood splits off once in a fight's life: the king keeps that it has (its own prop `split`). */
const SPLIT_OFF: Effect[] = [
  { op: 'spawn', type: `${C}/slime/green_slime`, at: 'host', count: 2 },
  { op: 'setProp', key: 'split', value: 1 },
  { op: 'vfx', fx: 'splash' },
]

export const ELITE_RULES: Rule[] = [
  ...kitRule('kit/warden', `${C}/undead/warden`, 'The barrow warden\'s skills: his Vigil Sweep cuts the cone before him and drives back a cell; his Shield Charge runs down the row to the first foe, stuns it and sweeps at once; hurt, he Holds the Post: the ring three cells out is struck and mired, and no hold breaks his wind-up.', [
    ['vigil_sweep', DO(unleash({ power: POWER(1.4), edge: 'cut', push: 1 }))],
    ['shield_charge', DO(unleash({ power: POWER(1.6), edge: 'blunt', coat: 'stunned' }))],
    ['hold_post', DO(unleash({ power: POWER(1), edge: 'cut', coat: 'mired' }))],
  ]),
  ...kitRule('kit/cyclops', `${C}/cyclops`, 'The cyclops\'s skills: it throws a boulder onto the foe\'s cell and those round it; it stomps, striking all round it and driving them back, and the aftershock runs out to the ring beyond; its Baleful Glare down the row stuns whoever meets its eye.', [
    ['boulder', DO(unleash({ power: POWER(1.6), element: 'earth', edge: 'blunt' }), { op: 'vfx', fx: 'dust' })],
    ['stomp', DO(unleash({ power: POWER(1.5), element: 'earth', edge: 'blunt', push: 1 }))],
    ['aftershock', DO(unleash({ power: POWER(1), element: 'earth', edge: 'blunt' }))],
    ['glare', DO(unleash({ power: POWER(0.8), edge: 'magic', coat: 'stunned' }))],
  ]),
  ...kitRule('kit/king_slime', `${C}/slime/king_slime`, 'The Slime King\'s skills: its Royal Bounce lands on the foe and splashes two cells round it; hurt, it Splits: two green slimes come off it, once.', [
    ['royal_hop', DO(unleash({ power: POWER(1.5), element: ELEMENT, edge: 'blunt' }), { op: 'vfx', fx: 'splash' })],
    ['split', { if: { prop: { role: 'host', key: 'split', cmp: 1 } }, then: DO(), else: DO(...SPLIT_OFF) }],
  ]),
]

// ------------------------------------------------------------------ tactics (docs/creatures.md §11)

/**
 * How each kind moves in a fight (the kits module's rout goal before its kit, tactics after): those that fight from afar keep back
 * (`keepAway` cells), the wolves run when badly hurt (`fleeBelow`) and go round as a pack (`pack`); the living sleep at
 * their hour (`dozes`, the doze goal, docs/creatures.md §25): the beasts, the slimes, the crab and the whelp at night, the
 * bat and the spider by day. The dead, the golems, the spirits, the imp and the sporecap never do.
 */
export const CREATURE_TACTICS: Record<string, { keepAway?: number; fleeBelow?: number; pack?: boolean; harry?: number; rally?: number; dozes?: 'night' | 'day' }> = {
  [`${C}/imp/fire_imp`]: { keepAway: 3 },
  [`${C}/wisp/storm_wisp`]: { keepAway: 3 },
  [`${C}/undead/ghost`]: { keepAway: 2 },
  [`${C}/beast/wolf`]: { fleeBelow: 0.2, pack: true, dozes: 'night' },
  [`${C}/beast/frost_wolf`]: { fleeBelow: 0.2, pack: true, dozes: 'night' },
  [`${C}/beast/boar`]: { dozes: 'night' },
  [`${C}/crab`]: { dozes: 'night' },
  [`${C}/whelp`]: { dozes: 'night' },
  ...Object.fromEntries(['green', 'fire', 'frost', 'spark', 'water'].map((k) => [`${C}/slime/${k}_slime`, { dozes: 'night' as const }])),
  [BOG_WISP]: { keepAway: 3 },
  [RESTLESS]: { keepAway: 3 },
  [`${C}/beast/bat`]: { harry: 2, dozes: 'day' },
  [`${C}/spider`]: { harry: 2, dozes: 'day' },
  [`${C}/undead/zombie`]: { rally: 8 },
  [`${C}/undead/skeleton`]: { rally: 8 },
}

// ------------------------------------------------------------------ what the kits leave, and the new kinds (docs/creatures.md §12)


export const KIT_TYPES: TypeDef[] = [
  { id: COBWEB, name: L('cobweb', '蛛网'), tags: ['web', 'sticky', 'flammable'], sprite: 'fixture:web', solid: false, props: { maxHp: 2, hp: 2 }, makeup: [], stage: { lasts: 120 } },
  // the First Night's mark on the woods: mushrooms grown into things that walk (docs/lore.md §2)
  { id: `${C}/fungus`, name: L('fungus', '菌怪'), tags: ['fungus', 'plant', 'flammable'], sprite: 'creature:fungus' },
  { id: `${C}/fungus/sporecap`, name: L('sporecap', '孢子菇'), props: { speed: 9 } },
  { id: CLERK, name: L('Hollow Clerk', '空心书记官'), tags: ['bone'], sprite: 'creature:clerk', props: { speed: 7 } },
  { id: BOG_WISP, name: L('bog wisp', '沼火'), sprite: 'creature:wisp:bog_wisp', props: { speed: 5, range: 4 } },
  { id: RESTLESS, name: L('Restless', '不安者'), tags: ['robed'], sprite: 'creature:restless', props: { speed: 6, range: 4 } },
]

export const WEB_RULES: Rule[] = [
  rule({
    id: 'web/snare',
    doc: 'A cobweb holds who wades into it: webbed, at a third of the pace (a spider walks its own; a flyer never touches it).',
    host: { type: COBWEB },
    on: 'contact/begin',
    tree: {
      if: { all: [{ param: { key: 'how', cmp: 'under' } }, { is: { role: 'other', sel: { type: 'actor', notTags: ['spider'] } } }] },
      then: DO({ op: 'emit', impulse: 'coat', to: 'other', params: { substance: 'webbed' } }),
      else: 'inherit',
    },
  }),
  rule({
    id: 'web/torn',
    doc: 'A cobweb torn by a blow or burnt through is gone.',
    host: { type: COBWEB },
    on: 'threshold/cross',
    tree: { if: { param: { key: 'name', cmp: 'broken' } }, then: DO({ op: 'vfx', fx: 'dust', at: 'tileOf:host' }, { op: 'destroy' }), else: 'inherit' },
  }),
  rule({
    id: 'web/sags',
    doc: 'A cobweb sags away when its while is out.',
    host: { type: COBWEB },
    on: 'time/timer',
    tree: { if: { param: { key: 'status', cmp: 'stage' } }, then: DO({ op: 'destroy' }), else: 'inherit' },
  }),
]

// ------------------------------------------------------------------ kin fallen (docs/creatures.md §26)

/**
 * What a kind makes of one of its kin felled within six cells of it (combat/defeat tells them): the beasts that hunt
 * together and the crab rage at it, as Monster Hunter's monsters do, quicker and harder for twenty seconds; the bat, the
 * imp and the whelp break and run, as Diablo's Fallen do when one of them drops. The wolf and the frost wolf are one kin.
 * The dead, the golems, the spirits and the slimes make nothing of it.
 */
export const KIN_FALL: { kin: string[]; then: 'rage' | 'rout' }[] = [
  { kin: [`${C}/beast/wolf`, `${C}/beast/frost_wolf`], then: 'rage' },
  { kin: [`${C}/beast/boar`], then: 'rage' },
  { kin: [`${C}/spider`], then: 'rage' },
  { kin: [`${C}/crab`], then: 'rage' },
  { kin: [`${C}/beast/bat`], then: 'rout' },
  { kin: [`${C}/imp/fire_imp`], then: 'rout' },
  { kin: [`${C}/whelp`], then: 'rout' },
]

export const KIN_STATUSES: StatusDef[] = [
  { id: 'enraged', name: L('enraged', '暴怒'), duration: 200, clears: ['dozing', 'routed'], props: { atk: 2, attackHaste: 0.3, moveHaste: 0.3 } },
  { id: 'routed', name: L('routed', '溃逃'), duration: 80, clears: ['dozing'] },
]

const KIN_THEN: Record<'rage' | 'rout', Effect[]> = {
  rage: [{ op: 'addStatus', status: 'enraged' }, { op: 'emote', mood: 'angry' }, { op: 'log', text: L('{host} rages at its fallen kin!', '{host}为倒下的同伴暴怒！') }],
  rout: [{ op: 'addStatus', status: 'routed' }, { op: 'emote', mood: 'sad' }, { op: 'log', text: L('{host} breaks and flees!', '{host}惊慌失措地逃走了！') }],
}

export const KIN_RULES: Rule[] = KIN_FALL.flatMap(({ kin, then }) =>
  kin.map((type) => ({
    id: `kin/${then}/${type.split('/').pop()}`,
    doc: `One of its kin felled near it (docs/creatures.md §26): it ${then === 'rage' ? 'rages, quicker and harder for a while' : 'breaks and runs for a while'}.`,
    host: { type },
    on: 'impulse/notify',
    tree: { if: { all: [{ param: { key: 'what', cmp: 'kin-fell' } }, { any: kin.map((k) => ({ param: { key: 'kind', cmp: k } })) }] }, then: DO(...KIN_THEN[then]), else: 'inherit' },
  })),
)
