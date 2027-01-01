# Let monsters react when one of their own falls

When one wolf goes down in front of the pack, the others carry on as if nothing happened. Give nearby kin a reason to react.

## What is wrong (for a fix) or What is wanted (for a feature)

Right now a creature's defeat is of no concern to the creatures around it. Killing one wolf in a pack changes nothing for the others, so the order in which you fell a pack does not matter.

Wanted: when a creature is felled, other creatures of the same kind close by react to it.

- The hunting kinds (wolves, boars, spiders, crabs) become **enraged**: hit harder and quicker for a short while.
- The timid kinds (bats, fire imps, whelps) become **routed**: for a short while they break and run from their foe.
- Either reaction rouses a monster that is dozing, and a monster that has just been roused must not lie back down while the reaction lasts.

Other kinds (the dead, golems, spirits, slimes, and so on) make nothing of it.

## Expected behaviour

**Who hears.** When a creature is felled, every creature within 6 cells of it is told what kind fell. Bosses are never told. A creature 9 cells away hears nothing and is unchanged.

**Who reacts, and how.** A creature reacts only if the felled creature was of its own kin:
- Rage kins: wolf and frost wolf (these two count as one kin: a felled wolf enrages a nearby frost wolf and vice versa), boar, cave spider, crab.
- Rout kins: bat, fire imp, whelp.
- A felled wolf leaves a nearby boar unchanged. A creature whose kind is in neither list is unchanged. Anything else such a creature hears is handled exactly as before.

**Enraged.** Lasts 20 seconds. While it lasts the creature has attack +2, and its movement and attack haste are +0.3. It shows an angry emote and a log line saying it rages at its fallen kin (English and Chinese). Enraged ends a routed status and clears dozing.

**Routed.** Lasts 8 seconds. It shows a sad emote and a log line saying it breaks and flees (English and Chinese). While routed, a monster that has a foe in view runs from it the same way a monster below its flee-health threshold does (stepping to maximise distance from the foe, staying within its leash). Three seconds after a nearby bat is felled, the other bat should be measurably farther from the player than when it was felled. A routed monster that is cornered fights. Routed clears dozing.

**Dozing.** A creature that is dozing when its kin falls wakes up (as enraged or routed). The doze behaviour must not put it back to sleep while it holds any status that clears `dozing`; this must be determined from the status definitions in the data, not from a hard-coded list of status names. A spider dozing by day, whose kin is felled nearby, is enraged and still awake 40 ticks later.

## Requirements

- Felling any creature sends a "kin fell" notification, carrying the felled creature's kind, to every non-boss creature within 6 cells.
- A kind-to-reaction table covers the seven kin groups above, with wolf and frost wolf sharing one entry. One rule per kind reacts to the notification only when the kind carried matches one of its kin; otherwise it falls through to existing rules.
- Two new statuses, `enraged` (20 s, +2 attack, +0.3 move haste, +0.3 attack haste, clears `dozing` and `routed`) and `routed` (8 s, clears `dozing`), are registered in the game's ontology.
- The new rules are registered in the base rule set.
- The rout behaviour is part of the existing tactics goal and treats a `routed` status like being below the flee-health line.
- The doze goal does not lie down a creature that holds any status clearing `dozing`.
- A creature felled beyond 6 cells leaves others unchanged.
- Existing behaviour for tests in the content, modules, engine, and creature/boss/doze suites is unchanged.

## Interface

New names, all in the openworld content package (`games/openworld/content/src/kits.ts`), alongside existing exports:

- `KIN_FALL: { kin: string[]; then: 'rage' | 'rout' }[]`: the kin table.
- `KIN_STATUSES: StatusDef[]`: the `enraged` and `routed` status definitions.
- `KIN_RULES: Rule[]`: one rule per kind, ids of the form `kin/<rage|rout>/<kind>` (e.g. `kin/rage/wolf`, `kin/rout/bat`), hosted on that kind for `impulse/notify`.

Status ids: `enraged`, `routed`. Notification marker: `what: 'kin-fell'` with a `kind` param holding the felled creature's type id.

`KIN_RULES` is added to `BASE_RULES` and `KIN_STATUSES` to the ontology's statuses. No other new names.

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
