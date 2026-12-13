# you use Wheat Seeds on farmland

The repository in `/app` is a rule-based game world: every mechanic is a rule in `rules/` (JSON), `MODSPEC.md` documents the rule format, and `ontology/` lists the types, statuses, terrains and elements a rule may use. An event of this world reaches an outcome that no rule defines. `ISSUE.md` describes it, `request.json` holds the full request with the scene the event happened in, and `cases/` holds the scene and the event of each case below.

Write the rule that gives this outcome, as one or more JSON files under `rules/patch/` (and, only if the rule needs them, new types under `types/` or statuses under `statuses/`). Do not change any other file. `node validate.mjs` runs the world's validator on what you added.

## The outcome your rule must give

Your rule is held to the validator and then replayed in each case below. The world must change exactly as listed, and in no other way. What the rule says or shows (log lines, sounds, visual effects) is yours to choose and is not compared.

### Case 1 (`cases/1.json`, the scene of `request.json`)

you use Wheat Seeds on farmland

In the scene: host `held`: Wheat Seeds (item/seed/wheat); actor `actor`: you (actor/person/player); target `sandbox:4,4,0:floor`: farmland (tile/farmland).

One tick after the event:
- `instrument` (item/seed/wheat): becomes fixture/crop/wheat/sprout
- `instrument` (item/seed/wheat): gains status stage
- `instrument` (item/seed/wheat): moves from hand:actor to tile
- `instrument` (item/seed/wheat): owner = "actor"

Twenty ticks after the event the world is the same as at one tick.
