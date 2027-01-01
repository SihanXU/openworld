# Finish the Necromancer path through Hell Sovereign

I'd like to take my Necromancer all the way to Hell Sovereign and recognize each skill by its own colors when it goes off.

## What is wanted

The assassin's Necromancer path is only half built, and its third advancement (Hell Sovereign) has no skills of its own. It currently uses the assassin's shared mastery. Three things are wanted:

1. **A full Necromancer second-advancement line.** The Necromancer stays out of the fight: the dead it raises and its poison do the killing. It needs twelve skills on two arms, summons and poison.
2. **A Hell Sovereign third advancement of the Necromancer's own.** Seven skills for summons and poison. The Shadowdancer (Phantom) and Demon Hunter (Ghostwail) keep the assassin's existing shared mastery. This needs a skill to be allowed on several paths, and path changes must handle that correctly.
3. **Skill effects with a per-skill colour scheme.** Each active skill carries a "look" name, and casting it emits effects tagged with that look so the renderer can draw them in the skill's colours.

## Expected behaviour

### Necromancer, second advancement (12 skills)

All are `profession: 'assassin'`, on path `necromancer`, and not mastery tier.

- Root: `grave-pact` (existing).
- Summon arm:
  - `raise-dead`, then `drive-the-dead`.
  - `grave-toxin` and `bone-ward`.
  - `raise-dead-plus` ("Raise Dead: Mastery", a modifier of `raise-dead`: +1 skeleton, −5 s cooldown).
- Poison arm:
  - `miasma`, then `corpse-burst`.
  - `toxic-burst` and `rot`.
  - `toxic-burst-plus` ("Toxic Burst: Mastery", a modifier of `toxic-burst`: +2 reach, +0.5 power).
- Ultimate: `army-of-the-dead`, a 2-point active, which now requires the two masteries `raise-dead-plus` and `rot`.

New skills:

- **Drive the Dead** (active, 12 s cooldown):
  - Up to four of the caster's raised companions (the nearest ones) leap onto the first foe within 6 cells ahead.
  - Each ends adjacent to the foe and strikes it for ×1.5 of its own attack.
  - The foe is poisoned.
- **Toxic Burst** (active, 14 s cooldown): the poison in every poisoned foe within 5 cells bursts for ×2.0 damage and the poison is removed from them.
- **Bone Ward** (passive): with a companion near, combat damage taken −15%.
- **Rot** (passive, party within 6 cells): damage +20% against poisoned targets.
- **Corpse Burst** (existing) now also triggers when the raised dead land the kill, not only the player. Grave Toxin and Corpse Burst also move to different prerequisite roots as described above.

### Hell Sovereign (the Necromancer's own third, 7 skills)

These are tier-3 `mastery`-branch skills, `profession: 'assassin'`, and learnable only on the `necromancer` path. They are listed in this order:

1. `hell-pact`: passive for party members within 6 cells, draining 1 health per hit. It also makes raised dead another +30% health and +30% damage, stacking on top of Grave Pact. A raised skeleton under both pacts has max HP `round(22 × 1.5 × 1.3)`.
2. `hell-guard`: active summon of one guard of hell, far stronger than a skeleton. Cooldown 60 s, lasts 40 s, and it is a companion of the caster.
3. `pestilence`: active rain "around" the caster on the 5×5, for 5 rounds at ×0.4 each, poisoning. A foe two cells away is hurt and poisoned once the rounds have fallen.
4. `soul-harvest`: when the dead the caster raised fell a foe, the caster mends 3 health and every skill's cooldown is shortened by 1 s (10 ticks).
5. `plague-lord`: party passive, critical chance +15% against poisoned targets.
6. `gate-of-the-styx`: 2-point ultimate summon. Every foe within 3 cells is struck (×1.0) and poisoned, and two guards of hell become companions.
7. `dominion-of-hell`: 2-point party passive, damage +25% and attack speed +15%.

The guard of hell is a new summon creature (`actor/summon/hell_guard`, 60 HP, atk 8, def 2, lasts 40 s), drawn as a red horned skeleton. Its sprite is `creature:skeleton_demon`.

The Necromancer's third advancement carries its own description, different from the assassin's shared mastery text. The shared assassin mastery (`lethality`, `death-mark`, `ghost`, `assassinate`, `shadow-lord`) is for Shadowdancer and Demon Hunter only, and the Necromancer must not be able to learn it. The assassin mastery's own description should say it is the Shadowdancer's and Demon Hunter's.

### Paths on several skills

- A skill may list several paths. Learning requires the player's path to be one of them, and a skill with no path is open to all.
- `skillsForProfession('assassin', path)` returns the skills one may learn on that path. For the third (tier-3) skills:
  - `necromancer` gets exactly the seven Hell Sovereign skills in the order above.
  - `shadowdancer` and `demonhunter` each get the five shared mastery skills in their existing order.
- Learning rules, with the player's profession `assassin`:
  - On `necromancer` at advancement 2, `hell-pact` is refused for `'tier'`.
  - On `necromancer`, `lethality` is refused for `'path'`.
  - At advancement 3 on `necromancer`, `hell-pact` is allowed.
  - On `shadowdancer`, `lethality` is allowed and `hell-pact` is refused for `'path'`.
- **Changing path.** Advancing to a different path (the second advancement again) gives back only the learned skills the new path cannot use, with their points refunded.
  - Necromancer → Shadowdancer drops `grave-pact` and `hell-pact`, keeps the shared `lethality`, and refunds 2 points in the tested scenario.
  - Shadowdancer ↔ Demon Hunter keeps the shared mastery.

### Skill tree / wiki

- A path's or mastery's hub that has no skills yet reads "二转后开放" (opens with the second advancement) instead of "技能待设计".
- The wiki skills table must cope with a skill with several paths, showing the path names joined with "、".

### Skill effects

Active skills get a look name, a string.

- **Which look a skill gets:**
  - Skills with their own colours (for example `miasma`, `toxic-burst` and `pestilence` use `poison`) take it over their path's.
  - Otherwise the look is by path: `necromancer` → `necro`, `shadowdancer` → `shadow`, `demonhunter` → `hex`, and likewise for the other paths.
  - A mastery tier gets its profession's look.
  - The Necromancer's third is `hell`.
  - Skills with none fall back to an element, kind or profession colour at draw time.
- **Look examples:** `raise-dead` is `necro`, `hell-guard` is `hell`, `miasma` is `poison`.
- **What a cast emits.** Effect names go out as visual-effect events on the world's effect list, in the form `kind:look` plus an optional argument:
  - Each cast emits one `cast:<look>` (a ring at the caster's feet).
  - Each summoned creature emits one `rise:<look>` (the ground opening). Raise Dead's two skeletons give two `rise:necro`.
  - A skill with a radius emits `burst:<look>:<radius>`.
  - A skill whose blow lands emits `impact:<look>`.
  - Army of the Dead with a foe in reach emits at least `cast:necro`, `burst:necro:2`, `impact:necro` and `rise:necro`.
  - Further effects belong to the runtime renderer. These are sigils on field cells, afterimages along dashes, marks, buff auras, a plague's falling drops, and a soul flying home for Soul Harvest.
- **Rains.** A rain with no element falls as drops in its own look. Arrow rains (`volley`, `thousand-arrows`) must be marked so they still fall as arrows.
- A rain's running state carries the look so the later volleys are drawn in it too.

### Assets and schema

Add the 13 icons for the new skills, in the content/tools art. Add the new client sprite entry for the guard of hell. Regenerate the JSON schema so `ActiveDef.look` and the multi-path `SkillDef.path` are valid.

## Requirements

- All twelve Necromancer skills and seven Hell Sovereign skills exist with the ids, prerequisites, kinds and numbers above, and with English and Chinese names and docs.
- Each path of every profession has at least three active and three passive non-mastery skills, and exactly one 2-point active ultimate among its non-mastery skills.
- Each path has a third of at least five skills (at least two active), all with branch `mastery`, whether shared or its own.
- Every prerequisite of a skill is of the same profession and is learnable on every path that skill is on.
- The `thirdOf` description for the necromancer differs from the shared assassin mastery's. The path list shows Hell Sovereign, Phantom and Ghostwail as the third names.
- Drive the Dead, Toxic Burst, Pestilence, Hell Guard, Gate of the Styx and the Hell Pact and Soul Harvest effects behave as specified above, with each skill's own power, count, radius, cooldown and affliction.
- Hell Guard and Gate of the Styx summon the new guard creature type as companions of the caster.
- A change of path refunds only skills the new path cannot use.
- Learn-refusal reasons are `'path'` and `'tier'` as above.
- Casting emits the look-tagged effects described, with exactly one cast ring per cast and one rise per summoned creature.
- Skills with a path list, and path data from older saves (a single string), keep working.
- The existing active-skill behaviour tests still hold, and the new skills cast successfully in the standard arena.

## Interface

- **`onPath(def: Pick<SkillDef, 'path'>, path: unknown): boolean`** in `packages/engine/src/progression.ts`, exported from `@openworld/engine`. It returns true when the skill has no path, or the path equals or is one of the skill's paths.
- **`SkillDef.path?: string | string[]`** in `packages/engine/src/types.ts`.
- **`ActiveDef.look?: string`** in `packages/engine/src/types.ts`. Valid names include `necro`, `poison`, `hell`, `shadow`, `hex`, `holy`, `fire`, `frost`, `storm`, `blood`, `steel`, `war`, `thorn`, `beast`, `wind`, `earth` and `arcane`.
- **`CombatState.rain.look?: string`**, the same look carried by a running rain.
- **Rain option `missile?: 'arrow'`** on an active rain definition, marking an arrow rain to be drawn as arrows. This lives wherever the active definition's rain fields are declared.
- **`SUMMONS.hellguard`** (`'actor/summon/hell_guard'`) in `@openworld-game/content` `advancement.ts`, plus the matching type definition. The client catalog entry is `'creature:skeleton_demon'`.
- **New skill ids** in `@openworld-game/content` (`SKILL_BY_ID`, `ADVANCEMENT_SKILLS`): `drive-the-dead`, `toxic-burst`, `bone-ward`, `raise-dead-plus`, `rot`, `toxic-burst-plus`, `hell-pact`, `hell-guard`, `pestilence`, `soul-harvest`, `plague-lord`, `gate-of-the-styx`, `dominion-of-hell`. Their icon ids equal their skill ids.
- **`skillsForProfession(profession, path?)`** in `@openworld-game/content` honours multi-path skills. This function already exists.
- **Visual-effect strings** in the world's effect list (`w.fx` entries with `t: 'vfx'`): `cast:<look>`, `rise:<look>`, `burst:<look>:<radius>` and `impact:<look>`.
- **`advance(world, entity, level, path, skills)`** from `@openworld/modules`, the path-changing advancement, must refund as specified. This function is already used; if it is not yet exported, export it.
- **`PathDef.third.doc`**, an optional description for a path's third. The necromancer's `third` carries its own doc, and `thirdOf(profession, path)` returns it.

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
