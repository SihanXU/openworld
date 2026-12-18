# Growing Parsnip

Can we add a quick root crop? I'd like to plant parsnips, water them twice and have the plot free for another seed as soon as I harvest.

## Crop data

Write `out/crop.json` with an `artifacts` array of at most 12 entries. Each entry is `{"kind":"type","type":{...}}`. Give each type an `id` and a `name` with both `en` and `zh`. Use the existing farming rules. See `CROP.md` for the format and growing cycle, `world.json` for existing types and rules, and `examples/` for two working crops.

## From seed to harvest

- Its seed is the type `item/seed/parsnip`, what it bears is the type `item/food/parsnip`, and the plant is the type `fixture/crop/parsnip` with its stages under it. Every type of your file is one of these or sits under one of them, and has a name in English and in Chinese.
- Sown: the seed, used on farmland, leaves a growing plant of the crop there and is used up.
- Grown: unwatered, the plant waits. Watered at each stage as soon as it can be, it is ripe after exactly 2 waterings and 1.5 to 2.5 game hours in all.
- Harvested: a sickle on the ripe plant gives exactly 2 of `item/food/parsnip` and exactly 2 of `item/seed/parsnip`.
- It bears once: after a harvest nothing of the plant is left on the farmland.
- Eaten: one of `item/food/parsnip` restores 1 to 3 hunger and is used up.
- Priced as the world's crops are: the `value` of `item/food/parsnip` divided by the game hours the crop takes to ripen is 0.75 to 5.5, and the `value` of `item/seed/parsnip` is 0.8 to 6.4 (the ranges over 11 of the authors' food crops).

The numbers are also in `brief.json`. The engine grows and harvests your crop using the steps in `CROP.md`. These checks determine the full score. Run `cd /opt/openworld-bench && npx tsx games/openworld/ai/src/bench/tracks/content.ts /app` to try it yourself.
