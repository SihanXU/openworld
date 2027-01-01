# Growing Sunchoke

Give me a crop I can plant early and come back to later in the day. I'd like to harvest the sunchokes in one go and keep the seeds.

## Crop data

Save `out/crop.json` with one `artifacts` array of at most 12 entries. Each entry must be `{"kind":"type","type":{...}}`. The game supplies the farming rules. Define only new types under the three IDs below, including the IDs themselves. Give each a slash-separated lowercase snake_case `id` and a bilingual `name` such as `{"en":"Seeds","zh":"种子"}`. A parent must already exist or be in your file. Children inherit tags and properties.

## From seed to harvest

- Its seed is the type `item/seed/sunchoke`, what it bears is the type `item/food/sunchoke`, and the plant is the type `fixture/crop/sunchoke` with its stages under it. Every type of your file is one of these or sits under one of them, and has a name in English and in Chinese.
- Sown: the seed, used on farmland, leaves a growing plant of the crop there and is used up.
- Grown: unwatered, the plant waits. Watered at each stage as soon as it can be, it is ripe after exactly 2 waterings and 7 to 9 game hours in all.
- Harvested: a sickle on the ripe plant gives exactly 2 of `item/food/sunchoke` and exactly 2 of `item/seed/sunchoke`.
- It bears once: after a harvest nothing of the plant is left on the farmland.
- Eaten: one of `item/food/sunchoke` restores 6 to 8 hunger and is used up.
- Priced as the world's crops are: the `value` of `item/food/sunchoke` divided by the game hours the crop takes to ripen is 0.75 to 5.5, and the `value` of `item/seed/sunchoke` is 0.8 to 6.4 (the ranges over 11 of the authors' food crops).

## How the game uses your types

- The player stands below farmland with a seed tagged `plantable`. The seed's `props.cropType` names the first plant stage. Use `props.value` for prices and `props.food` on the edible food type for hunger restored.
- Plant stages use the tags `growing` and eventually `ripe`. A stage can specify `stage.into` (the next type), `lasts` (ticks), `needs` (a condition such as `{"has":{"role":"host","status":"watered"}}`) and `wait` (ticks before checking again). One game hour is 600 ticks.
- The plant's `props` can include `yieldType`, `seedType`, `growHours` and `regrowType`. See the two sample crops in `examples/` for working data. The existing type catalogue and farming rules are in `world.json`. A sprite is optional.
- The engine tries 12 hours without water, then starts fresh and waters each growing stage with a bucket, allowing up to 12 hours per transition. It cuts the ripe crop with a sickle, counts the food and seeds wherever they land, and tests the next harvest for repeat crops. A player starting at 1 hunger eats one serving.

The engine checks above determine the entire score.
