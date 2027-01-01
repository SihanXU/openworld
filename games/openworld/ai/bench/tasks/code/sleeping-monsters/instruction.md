# Let sleeping monsters be caught by surprise

I'd like to come across a sleeping monster at the right hour. A surprise hit should wake it and deal double damage.

## What is wanted

Today every monster is always awake, so the only way to approach one is head on. The living minor monsters should sleep at their kind's hour, curled up near the place they live. The beasts, slimes, crab and whelp sleep at night; the bat and the cave spider sleep by day. A foe that walks up to a sleeper wakes it, unless that foe is sneaking. The first blow on a sleeping monster is a "sneak strike" that does twice the harm.

Dead things (undead), golems, wisps, the imp, the sporecap, elites and bosses never sleep.

## Expected behaviour

- A kind that sleeps declares when: `night` or `day`. At least ten minor kinds declare it. The wolf and frost wolf sleep at night; the bat sleeps by day. None of the sleepers is an elite, undead, a golem or a wisp.
- A sleeper-kind monster, during its hour, within 2 cells of its home, with no foe in its sight, and not already chasing or fleeing, settles down into a new status `dozing`. While dozing it holds still. Dozing is a sitting posture and ends when the monster moves.
- A dozing monster wakes when any of these holds:
  - a hostile foe is within 3 cells and is not sneaking;
  - a foe has struck it;
  - another monster of its own kind is fighting (chasing) within 4 cells;
  - its hour ends.
- A foe that is sneaking, even right beside it (1 cell), does not wake it.
- Once awake, the monster carries on with its usual goals (it comes on at the foe, e.g. chases), and its first step gets it up.
- The first blow on a dozing monster does twice its power, removes `dozing`, and logs "{host} is struck in its sleep!" (zh: "{host}在睡梦中挨了一记偷袭！"). A blow's element still reaches the monster as it does for an ordinary blow. The next blow does normal harm. Example: a bat dozing and hit with power 3 loses 6 health, then a second blow of 3 loses 3 more.
- A monster of a sleeper kind outside its hour does not doze (e.g. a wolf by day).
- The game draws a small "z" rising over any monster that is dozing, and removes it when it wakes.
- Docs: add a section to `docs/creatures.md` (§25) and wiki mentions (the monster page and the status list, zh and en).

## Requirements

- Kinds that sleep: wolf, frost wolf, boar, crab, whelp and the five slimes (green, fire, frost, spark, water) at night; bat and cave spider by day.
- Bosses and NPCs never doze.
- Only a monster on a tile can doze.
- The goal list for creatures gains `doze`, placed after `danger` and before `rout`, so a waking monster falls through to the goals that follow.
- The goal behaves as an ordinary actor: it puts itself down by its own `settle` impulse (with pose `sit` and status `dozing`) rather than setting the status directly.
- Existing behaviour is unchanged for blows on non-dozing monsters, including the frozen/shatter case.
- Typecheck stays clean.

## Interface

- `packages/modules/src/kits/doze.ts` (exported from the kits module index):
  - `DOZING: 'dozing'` (the status id constant)
  - `dozeGoal(eng: Engine, e: Entity, sc: Scene): boolean`: the goal function.
- Kits module goal registered under the name `doze` (paced, urgent).
- Type prop `dozes` on creature types: `'night' | 'day'`, set from `CREATURE_TACTICS` entries in `games/openworld/content/src/kits.ts` (the `CREATURE_TACTICS` value type gains an optional `dozes?: 'night' | 'day'`).
- Status `dozing` in `games/openworld/content/src/ontology.ts`: name en "dozing", zh "打盹", `pose: 'sit'`, `untilMove: true`.
- Ontology `goals` list gains `'doze'` after `'danger'`.

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
