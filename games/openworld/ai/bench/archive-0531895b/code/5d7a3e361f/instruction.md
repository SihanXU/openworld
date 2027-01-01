# A bare hand on a thing is judged by what the thing affords: postures, provisional words, and an honest default

## What is wrong (for a fix) or What is wanted (for a feature)

A bare hand (the `handle` impulse) on a chair with no rule of its own says "It is a chair." over and over. With no model connected, the hole's default reads like a label, while the HUD's "?" promises the world will learn something. With a model connected, sitting has no channel in the engine. The modder therefore answers with some other effect, such as a heal, instead of seating the player.

Wanted (design.md §5.17):

1. **The modder judges what the host affords for the act before it designs.** The judgment is one of use, words or none. A *use* must change the scene that asked. A use whose rule only speaks is sent back once, then kept as words. The verdict is stored on the rule. The prompt must no longer push "prefer outcomes that change something".
2. **The request says whose the thing is** (owner and their relation to the doer, where it stands, who is near), so a stranger's wall isn't treated like a cliff.
3. **Postures.** A status may declare a pose it draws its bearer in, and may end when the bearer moves on. Every actor answers a new "settle" impulse by going to the asking thing and holding a posture status until it moves off. The standard library gets seated, lying, kneeling and leaning statuses. The client draws the poses. The statuses `down`, `asleep`, `out_cold` and `jailed` declare their lying pose as data.
4. **Words are provisional.** If the player keeps trying a thing whose learned answer only gave words (the third try within two minutes), the question is asked again. It is held like a hole while pending. The answer replaces the words rule in place and is final.
5. **No model connected:** the label carries no "?", and the default for a bare hand reads "You run a hand over the chair." (zh: 你伸手摸了摸…).
6. **An evaluation set** for affordance judgment, with an `npm run eval:affordance` runner. Also: tests, docs, the wiki status table (show pose and "ends as one moves on"), the schemas, and the editor's status fields.

## Expected behaviour

**Posture**
- A learned rule on a chair for `impulse/handle` emits a `settle` impulse to the actor with `params: { pose: 'sit' }`. The actor who used the chair then moves onto the chair's cell and gains `seated`. Its snapshot entity has `pose: 'sit'`.
- A step off the chair removes `seated`, and the snapshot entity then has no `pose`.
- Any actor answers the settle, not only the player. If the chair already holds a body, a second user sits where they stand, beside it, and faces it.
- Poses are `sit`, `lie`, `kneel` and `lean`. Sit, lie and kneel go onto the thing's cell. Lean stays beside it.
- A `settle` on a host that is not an actor stays undefined (the root rule leaves it open).
- A learned status may carry `pose` and `untilMove`. A settle may name it with `params.status`. The validator accepts a pose the world can draw. It refuses an unknown one with an error that contains `pose "handstand"`.

**Judgment**
- The model's answer may state `affords` (`use`, `words` or `none`), at the top level or inside the patch. Case is ignored.
- A stated `use` whose rule changes nothing (it only logs) is a mismatch. The mismatch message says it "changes nothing". The modder sends it back once, with a message beginning "You judged this a use". If the second answer still only speaks, it is accepted and kept as `affords: 'words'`.
- A real use ships with `affords: 'use'` on the stored rule.
- Stated words whose rule changes the world are judged `use`.
- With nothing stated, a rule that only speaks is `words`, and an empty one is `none`.
- The prompt asks for the `"affords": "use" | "words" | "none"` judgment and tells the modder to `emit settle to the actor` for postures.

**Asking again**
- With a provisional words rule on a chair, a third `hands` act on it within two minutes (`AGAIN_AFTER` tries) does not run the words. It raises a request with `again: { rule, said, times }` and the same `hole` as the original. The first two tries run the words normally.
- Tries spread beyond the two-minute window do not count.
- If the answer is accepted, the words rule is removed. The answer stands in its place with `reasked: true` and its `affords`. The act that was asked for then happens (the actor ends up `seated`).
- If the answer is refused, the words rule stays and the refused rule is not added.
- Through the modder service, the prompt has an "# Asked again" section that includes the line the words gave. The outcome is accepted, and the old rule is gone. A fresh question about the chair is then `covered` by the new rule.

**Whose**
- `context.whose` for an unowned chair mentions "nobody's". With an owner prop that is another entity, it contains "someone else's".

**Affordance set**
- At least 6 cases expect a use (chair, bench, stump, haystack, well, fountain, someone's chair, and so on). At least 6 expect words only (boulder, fence, statue, lamppost, mist, table, and so on). Each case asked on the base library is still a hole, so the one raised question is an `impulse/handle`. The owned case puts the owner beside the player.

## Requirements

- Add the `settle` impulse and a root rule `core/settle`. For an actor it runs a new `posture` primitive. For anything else it is an open hole. `settle` is accepted as an `emit` impulse by the validator and appears in the primitive and impulse docs.
- Add `pose` and `untilMove` to the status definition, to the schema and to the editor's status fields. Declare `seated`, `lying`, `kneeling` and `leaning`. Give `down`, `out_cold`, `asleep` and `jailed` `pose: 'lie'`.
- Any primitive that can carry the host away from its place (a step, a move, and similar) ends the host's `untilMove` statuses when the place changed.
- Taking a posture replaces any other posture status the host holds.
- The posture snapshot field `pose` is exposed to the client, which draws it.
- A learned answer that only gave words is held, and the question asked again, only on the third try within two minutes. A learned rule's `affords` and `reasked` are kept, and the episode records `affords`.
- The default of `core/handle` becomes "You run a hand over {host}." and the "?" is dropped from the label when no model is connected.
- The prompt no longer says "prefer outcomes that change something".
- The wiki status table lists the pose and "ends as one moves on". Docs and the wiki are updated.
- The existing suite still passes and typecheck is clean.

## Interface

- **`@openworld/engine`**
  - `AGAIN_AFTER: number` (3, the number of tries that triggers asking again), exported from the package index.
  - `Rule.affords?: 'use' | 'words' | 'none'`
  - `Rule.reasked?: boolean`
  - `ModRequest.again?: { rule: string; said?: string; times: number }`
  - `ModRequest.context.whose?: string`
  - `UndefinedSink.again?(ev: GameEvent, res: Resolution): boolean`, which returns true when a words answer is held while the question is asked again.
  - `StatusDef.pose?: 'sit' | 'lie' | 'kneel' | 'lean'`
  - `StatusDef.untilMove?: boolean`
  - Effect op `posture` with params `pose` and optional `status`.
  - Impulse `settle`.
  - Snapshot entity field `pose?: string`.
- **`packages/modder/src/affordance.ts`** (new)
  - `statedAffordance(answer: { affords?: string; patch?: { affords?: string } }): 'use' | 'words' | 'none' | undefined`
  - `judge(patch: Patch, req: ModRequest, stated: 'use' | 'words' | 'none' | undefined, lib: RuleLibrary, onto: Ontology): { patch: Patch; affords: 'use' | 'words' | 'none'; mismatch?: string }`. The returned patch has `affords` set on its rule artifact(s).
- **Rules**
  - `core/settle`, with host an actor. The default of `core/handle` is changed as above.
- **Content**
  - Statuses `seated` (pose sit), `lying` (pose lie), `kneeling` (pose kneel) and `leaning` (pose lean), all with `untilMove: true`.
- **`games/openworld/tools/src/eval/affordanceSet.ts`** (new)
  - `interface AffordanceCase { name: string; target: string; expect: 'use' | 'words'; use?: string; owned?: boolean }`
  - `AFFORDANCE_CASES: AffordanceCase[]`
  - `caseScene(c: AffordanceCase): Scenario`
  - `askCase(c: AffordanceCase, lib?: RuleLibrary): { eng: Engine; port: ModPort }`, which performs a bare `hands` act by the player on the case's thing.
- **`games/openworld/tools/src/eval-affordance.ts`** (new), with `package.json` script `"eval:affordance"` running it. An optional argument filters cases by name.

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
