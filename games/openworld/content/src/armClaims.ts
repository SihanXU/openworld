// Optional hand-offs use the same checks in the talk menu and when the person answers.
// The chapter quests and their rewards can finish without ever selecting a hand-off.
import type { Cond, TalkVerb, Tree } from '@openworld/engine'
import { FORM_BY_ID, LEGENDARY_ARMS, legendFact } from './items.ts'

export const CANNONS = [
  { who: 'npc.garrick', after: 'mq.dragon', fact: 'mq.handcannon', type: 'item/weapon/ranged/handcannon/bronze' },
  { who: 'npc.ottilie', after: 'ch3.end', fact: 'ch3.handcannon', type: 'item/weapon/ranged/handcannon/three_eye' },
]
export const LEGACY_PROFESSIONS = ['swordsman', 'cleric']
export const oldSeals = (profession: string) => `legend.oldSeals.${profession}`

const seen = (key: string, atLeast = 1): Cond => ({ prop: { role: 'story', key, cmp: { gte: atLeast }, default: 0 } })

function claim(who: string, profession: string, type: string, fact: string, ...progress: Cond[]) {
  const { en, zh } = FORM_BY_ID[type]
  const when: Cond = { all: [
    { is: { role: 'host', sel: { id: who } } },
    { is: { role: 'actor', sel: { id: 'player', props: { profession } } } },
    ...progress,
    { prop: { role: 'story', key: fact, cmp: 0, default: 0 } },
  ] }
  const verb: TalkVerb = { id: `collect-${fact}`, group: 'deal', when, label: { en: `Collect the ${en}`, zh: `领取${zh}` } }
  const answer: Tree = {
    if: when,
    then: {
      if: { bagRoom: 'actor' },
      then: { do: [
        { op: 'spawn', type, at: 'actor', into: 'contents' },
        { op: 'emit', impulse: 'notify', to: 'story', params: { what: fact } },
        { op: 'log', text: { en: `{host} gave you the ${en}.`, zh: `{host}将${zh}交给了你。` } },
        { op: 'vfx', fx: 'sparkle' },
      ] },
      else: { do: [{ op: 'say', text: { en: 'Free a space in your pack. I’ll keep it for you.', zh: '腾出一格背包再来吧，我给你留着。' } }] },
    },
    else: { do: [] },
  }
  return { verb, answer }
}

export const ARM_CLAIMS = [
  ...CANNONS.map(({ who, after, type, fact }) => claim(who, 'ranger', type, fact, seen(after))),
  ...LEGACY_PROFESSIONS.flatMap((profession) => LEGENDARY_ARMS[profession].map((type, i, arms) =>
    claim('npc.bram', profession, type, legendFact(type), seen(oldSeals(profession), i + 1), ...arms.slice(0, i).map((earlier) => seen(legendFact(earlier)))),
  )),
]
