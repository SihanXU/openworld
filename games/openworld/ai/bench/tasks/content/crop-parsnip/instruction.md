# Add the crop: Parsnip

The game needs a new crop, **Parsnip** (防风草): a plant that is sown from a seed on farmland, grows when watered, and bears a food. Write its types to `out/crop.json`.

Read `CROP.md` for the file, how the world is given to you (`world.json`: every type and rule of the world, its other crops among them), and how a crop is farmed in the check. `examples/` holds two of the world's other crops in the form of your file. You write types only: the farming rules are the world's.

## What the crop must be

- Its seed is the type `item/seed/parsnip`, what it bears is the type `item/food/parsnip`, and the plant is the type `fixture/crop/parsnip` with its stages under it. Every type of your file is one of these or sits under one of them, and has a name in English and in Chinese.
- Sown: the seed, used on farmland, leaves a growing plant of the crop there and is used up.
- Grown: unwatered, the plant waits. Watered at each stage as soon as it can be, it is ripe after exactly 2 waterings and 1.5 to 2.5 game hours in all.
- Harvested: a sickle on the ripe plant gives exactly 2 of `item/food/parsnip` and exactly 2 of `item/seed/parsnip`.
- It bears once: after a harvest nothing of the plant is left on the farmland.
- Eaten: one of `item/food/parsnip` restores 1 to 3 hunger and is used up.
- Priced as the world's crops are: the `value` of `item/food/parsnip` divided by the game hours the crop takes to ripen is 0.75 to 5.5, and the `value` of `item/seed/parsnip` is 0.8 to 6.4 (the ranges over 11 of the authors' food crops).

`brief.json` has the same numbers.

## How it is checked

A program lays your types into the world and farms the crop with the game's engine and the world's rules, step by step as `CROP.md` describes. There is no reviewer: the program's checks are the whole grade, and you can run them yourself: `cd /opt/openworld-bench && npx tsx games/openworld/ai/src/bench/tracks/content.ts /app`.
