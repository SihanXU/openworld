import { MapBuilder } from './builder.ts'
import { TRIAL } from '@openworld-game/content'
import { L } from './kit.ts'

/**
 * The trial grounds (docs/trial.md): a paved field in a ring of pines, with a camp at its south end where one stands at
 * the start. It lies on no cell of the overworld and nothing leads in or out: a run of its own from the title, where
 * whatever the trial's panel calls is set down on the field. Peaceful, so the night sends nothing of its own.
 */
export function buildTrial(): MapBuilder {
  const [w, h] = TRIAL.size
  const [fx, fy, fw, fh] = TRIAL.field
  const [sx, sy] = TRIAL.spawn
  const m = new MapBuilder(TRIAL.map, L('The Trial Grounds', '体验场'), 'wild', w, h, 'grass', 'forest', 'outdoor', 'frostfang')
  m.zone = 'peaceful'
  // a ring of pines all round: nothing walks out
  m.border('pine', 3)
  // the field, paved in pale stone (what is set down on it stands out), in a kerb of cobbles; the camp's trodden ground south of it, a path between
  m.rect(fx - 1, fy - 1, fw + 2, fh + 2, 'cobble')
  m.rect(fx, fy, fw, fh, 'paving')
  m.rect(sx - 8, sy - 3, 17, 6, 'dirt')
  m.road(sx, fy + fh, sx, sy - 3, 'path', 3)
  // braziers at the field's corners and halfway along its sides, for the night
  for (const [x, y] of [[fx, fy], [fx + fw - 1, fy], [fx, fy + fh - 1], [fx + fw - 1, fy + fh - 1], [fx, fy + fh / 2], [fx + fw - 1, fy + fh / 2]]) m.fixture('fixture/light/brazier', x, y)
  // the camp: a fire, logs to sit on, a sign, and dummies to strike
  m.fixture('fixture/light/campfire', sx - 4, sy + 1)
  m.fixture('fixture/furniture/bench/log', sx - 6, sy + 1)
  m.fixture('fixture/furniture/bench/log', sx - 4, sy + 2)
  m.fixture('fixture/sign', sx + 2, sy - 2, { props: { text: 'The Trial Grounds. Choose a profession and what to face on the trial panel.', text_zh: '体验场。在体验面板里选择职业和对手。' } })
  for (let i = 0; i < 3; i++) m.fixture('fixture/dummy', sx + 4 + i * 2, sy + 1)
  m.anchors.spawn = [sx, sy]
  m.appear = []
  return m
}
