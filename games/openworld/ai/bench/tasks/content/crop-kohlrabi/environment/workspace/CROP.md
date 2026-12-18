# Crop rules

A crop of this game is data: a few types of the world's ontology that the world's own farming rules act on. You add one by writing those types to `out/crop.json`. You write no rule: sowing, watering, growing, harvesting and eating are the world's, and they read what your types say.

## The file

```json
{
 "artifacts": [
  {"kind": "type", "type": {"id": "item/seed/example", "name": {"en": "Example Seeds", "zh": "..."}, "tags": ["..."], "props": {"...": "..."}}},
  {"kind": "type", "type": {"id": "fixture/crop/example", "name": {"en": "example", "zh": "..."}}}
 ]
}
```

- Every artifact is `{"kind": "type", "type": {...}}`. Any other kind (a rule, a status) is refused. At most 12 artifacts.
- A type has an `id` (lowercase snake_case segments joined by `/`) and a `name` in both languages, `{"en": "...", "zh": "..."}`. It may have `tags` (a list of strings), `props` (an object), a `stage` (what it turns into, when, and what that waits for) and a `sprite` (a render key; nothing checks it).
- A type inherits the tags and props of the type its id sits under (`fixture/crop/example/ripe` inherits from `fixture/crop/example`, which inherits from `fixture/crop`). Its parent must be a type of the world or another type of your file.
- Your instruction names three ids: the seed, what the plant bears, and the plant. Every type of your file is one of those or sits under one of them. You may not redefine a type the world has.

## The world

`world.json` is the world as data: `ontology` (every type, terrain and status, with all their properties; `ontology.types` is keyed by type id) and `rules` (the world's rules, each with an `id`, a `doc` in words, the `host` it answers for and what it answers `on`). The farming rules have ids beginning `farm/`, and eating is `use/eat`. The world's other crops are in `ontology.types` (the types under `fixture/crop`, `item/seed` and what they bear), and `examples/` holds two of them written out in the form of your file. The crop you are asked for is not in the world.

## How a crop is checked

A program lays your types into the world and farms the crop as a player would, with the game's engine and the world's rules. A game hour is 600 ticks of the clock.

- `file`: `out/crop.json` is JSON of the shape above.
- `loads`: every type is new to the world, is one of the crop's, sits under a type that exists, has both names, and every type it names (a prop whose key ends in `Type`, a stage's `into`) exists in the world or in your file.
- `sows`: the seed is tagged `plantable`. A player standing below a cell of farmland and facing it, with the seed in hand, presses the use key: a growing plant of the crop (a type at or under the plant id, tagged `growing`) stands on the farmland, and the seed is used up.
- `grows`: left unwatered for 12 game hours, the plant stays as it is. Then, in a fresh field: the player uses `item/vessel/bucket/water` on the plant and the clock runs until the plant is another type (at most 12 game hours), and again, until the plant is no longer tagged `growing`. It must then be tagged `ripe`, after the number of waterings and within the game hours your instruction states.
- `harvest`: the player uses `item/tool/sickle` on the ripe plant. What it bears and its seeds are counted wherever they lie: both counts are as your instruction states.
- `habit`: after the harvest the plant is gone, or it stands again as a growing plant that one more watering ripens and a second cut harvests, whichever your instruction states.
- `food`: a player whose hunger is 1 eats one of what the crop bears (the key that uses what is held on oneself): it is used up, and hunger rises by the amount your instruction states.
- `economy`: the `value` of what the crop bears, divided by the game hours the crop took to ripen, and the `value` of the seed, are within the ranges your instruction states.

You can run these checks on your crop at any time (they are the whole grade: no reviewer follows):

```sh
cd /opt/openworld-bench && npx tsx games/openworld/ai/src/bench/tracks/content.ts /app
```
