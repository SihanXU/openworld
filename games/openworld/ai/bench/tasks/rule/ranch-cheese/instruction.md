# you use Bucket of Milk on campfire

The repository in `/app` is a rule-based game world: every mechanic is a rule in `rules/` (JSON), `MODSPEC.md` documents the rule format, and `ontology/` lists the types, statuses, terrains and elements a rule may use. An event of this world reaches an outcome that no rule defines. `ISSUE.md` describes it, `request.json` holds the full request with the scene the event happened in, and `cases/` holds the scene and the event of each case below.

Write the rule that gives this outcome, as one or more JSON files under `rules/patch/` (and, only if the rule needs them, new types under `types/` or statuses under `statuses/`). Do not change any other file. `node validate.mjs` runs the world's validator on what you added.

## The outcome your rule must give

Your rule is held to the validator and then replayed in each case below. The world must change exactly as listed, and in no other way. What the rule says or shows (log lines, sounds, visual effects) is yours to choose and is not compared.

### Case 1 (`cases/1.json`, the scene of `request.json`)

you use Bucket of Milk on campfire

In the scene: host `held`: Bucket of Milk (item/vessel/bucket/milk); actor `actor`: you (actor/person/player); target `target`: campfire (fixture/light/campfire; lit).

One tick after the event:
- `instrument` (item/vessel/bucket/milk): becomes item/vessel/bucket/empty
- new: 2 x item/food/cheese

Twenty ticks after the event the world is the same as at one tick.

### Case 2 (`cases/2.json`)

you use Bucket of Milk on brazier

In the scene: host `held`: Bucket of Milk (item/vessel/bucket/milk); actor `actor`: you (actor/person/player); target `target`: brazier (fixture/light/brazier; lit).

One tick after the event:
- `instrument` (item/vessel/bucket/milk): becomes item/vessel/bucket/empty
- new: 2 x item/food/cheese

Twenty ticks after the event the world is the same as at one tick.

### Case 3 (`cases/3.json`)

you use Bucket of Milk on fireplace

In the scene: host `held`: Bucket of Milk (item/vessel/bucket/milk); actor `actor`: you (actor/person/player); target `target`: fireplace (fixture/light/fireplace; lit).

One tick after the event:
- `instrument` (item/vessel/bucket/milk): becomes item/vessel/bucket/empty
- new: 2 x item/food/cheese

Twenty ticks after the event the world is the same as at one tick.
