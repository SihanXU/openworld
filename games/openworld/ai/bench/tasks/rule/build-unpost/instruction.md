# sign post is sent strike (cut) from Axe

The repository in `/app` is a rule-based game world: every mechanic is a rule in `rules/` (JSON), `MODSPEC.md` documents the rule format, and `ontology/` lists the types, statuses, terrains and elements a rule may use. An event of this world reaches an outcome that no rule defines. `ISSUE.md` describes it, `request.json` holds the full request with the scene the event happened in, and `cases/` holds the scene and the event of each case below.

Write the rule that gives this outcome, as one or more JSON files under `rules/patch/` (and, only if the rule needs them, new types under `types/` or statuses under `statuses/`). Do not change any other file. `node validate.mjs` runs the world's validator on what you added.

## The outcome your rule must give

Your rule is held to the validator and then replayed in each case below. The world must change exactly as listed, and in no other way. What the rule says or shows (log lines, sounds, visual effects) is yours to choose and is not compared.

### Case 1 (`cases/1.json`, the scene of `request.json`)

sign post is sent strike (cut) from Axe

In the scene: host `target`: sign post (fixture/build/post); source `held`: Axe (item/weapon/blade/axe); actor `actor`: you (actor/person/player).

One tick after the event:
- `host` (fixture/build/post): is gone (was fixture/build/post)
- new: 1 x item/material/plank
- new: 1 x item/material/stick

Twenty ticks after the event the world is the same as at one tick.

### Case 2 (`cases/2.json`)

sign post is sent strike (cut) from Bearded Axe

In the scene: host `target`: sign post (fixture/build/post); source `held`: Bearded Axe (item/weapon/blade/axe/frostfang_bearded_axe); actor `actor`: you (actor/person/player).

One tick after the event:
- `host` (fixture/build/post): is gone (was fixture/build/post)
- new: 1 x item/material/plank
- new: 1 x item/material/stick

Twenty ticks after the event the world is the same as at one tick.
