# Let Lumi lead the way to the shrines

While I'm lighting the five shrines, I want Lumi to show me which way to go for the next one.

## What is wanted

In the quest 第一印 (`first_seal`), the player lights five wayside shrines on the Pilgrim's Road. The step guides the player badly:

- Its objectives point at the road as a whole, so no marker stands on any shrine.
- Lumi (the fairy companion, id `pip`) has no guide for it, and nothing tells the player how an offering is laid.

Add a guide of Lumi's own, in the shape of her other guides (skill, profession, fish, farm). Its id is `guide_shrines` and its title is 路边的供品 ("Offerings on the Road"). It lives alongside the other guides and is part of the guide quests the content exports.

## Expected behaviour

**Start.** The guide starts by itself when the player is on the map `pilgrimway`, `first_seal` has reached stage 50 (the oath is sworn), and the road is not yet fully lit (the shrines fact is still 0). It also respects the same "in the game, not in the tutorial" condition the other guides use.
- Standing on the road before the oath: the guide does not exist (no state at all).
- Once `first_seal` is put at stage 50 while the player is on the road: the guide becomes active within a few ticks.

**Objectives.** One per shrine, one for each entry of `WAYSHRINES`. Each has its marker on that shrine's world entity (`way.shrine.<id>`). An objective counts once that shrine's fact (`shrineFact(id)`) is set to 1.
- With the guide active and tracked, there are exactly five markers, one on each shrine's position on `pilgrimway`, in the order of `WAYSHRINES`.
- Once one shrine is lit, its marker goes: four remain.

**Stage 10 (on start).** Lumi speaks, in her own voice. Her first line says:
- what the shrines are (the dark stones; the line mentions 圣龛 in Chinese),
- that the carving (the "read" key, E) says what each one wants,
- how to lay an offering: hold it, face the shrine, press the put key (G).

Her hint says what each shrine asks:
- Crown: something worn on the head.
- Pillar: a rope or a cord.
- Scales: something to eat.
- Nails: something metal.
- Lance: a torch or a candle.

It also says where on the road one of each is to be found: the hat, the plaited cord, the loaf in the cart, the helm, the candle.

**Stage 20.** When the first shrine is lit (any one), the guide moves to stage 20 and Lumi says a word. Her line contains 亮了. Her hint says the markers show those still dark.

**Stage 100.** When all five are lit, the guide is complete (state `done`) and gives 15 xp. The objectives are all marked done.

**Worked example.** With the player holding iron ore and standing next to the Nails shrine, putting the ore on it lights it (the `lit` status). The guide goes to stage 20, Lumi says 亮了, and four markers remain. Setting all five shrine facts then finishes the guide.

## Requirements

- The guide is of kind `guide`, with an English and a Chinese title, summary, objective text, stage lines, hints and log entries (the usual localised text).
- The Lumi alias resolves to her id, and one alias per shrine resolves to `way.shrine.<id>`, so objectives can mark them.
- Stage lines are spoken by Lumi, as in the other guides.
- The start condition is exactly as described above; the guide never starts before the oath, nor outside the road, nor in the tutorial.
- The guide adds to the existing guides and does not change them.
- The text uses the key placeholders the other guides use (`{key:put}`, `{key:hands}`) instead of hard-coded letters.
- Documentation is updated: the wiki page for the guide (both editions, the English one stamped like others), a row for it on the pages for Lumi, the quests, the beginner's guide, 第一印 and 朝圣者之路, and a row in `docs/quests.md`. Wiki checks must report no errors and no red links.
- Existing quest, pilgrimage and demo tests keep passing, and the content and tools packages type-check.

## Interface

- `WAYSHRINES` (array of shrine definitions, each with at least `id`, `name`, `asks`) and `shrineFact(id: string)` (returns the fact key for a shrine) must be importable from `@openworld-game/content`. They already exist in the content's `pilgrimage.ts`; if they are not re-exported from the package's entry point, make them so.
- A new quest with id `guide_shrines`, in `games/openworld/content/src/quests/guides.ts`, included in `GUIDE_QUESTS` (and so in `QUESTS`).
- No other new names.

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
