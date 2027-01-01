# 0027 — A bucket out in the rain while one is away; the buckets' icons

- **Date:** 2026-11-26
- **Status:** done; targeted checks below (the full suite not run, by the user's choice)
- **Related:** [0026](0026-the-rain-barrel-goes-a-bucket-catches-the-rain.md) (the bucket catches the rain; its limit
  lifted here), [0025](0025-small-items.md) §4 (a caught-up clock reads the weather of its hour)

> **⚠ Placeholders (temporary — to be redone):** none new. The empty, water and oil buckets no longer use the pack's orange
> pot: they are the project's own, drawn like the bucket of milk.

## Why

The user, on 0026's limit (a bucket caught the rain only while its map was played): physically, rain falls whether one
is there or not. A bucket catches it when *it is raining* **and** *it lies on the open ground*, not while it is in a
bag. And a bucket of water should look like a wooden bucket with water in it. (The pack's tile was an orange pot with a
blue spot.)

## The catch-up, done right

0026 left the bucket's clock not kept, because a kept clock caught up from the last time it saw its host on the ground. It
could not tell a bucket left out while one was away from one carried for days and set down again; it would have counted
the rain that fell on the bag.

- **Engine (`World.place`):** a thing taken into a hand or a holder, or out of one, **begins its clocks again**. Its
  entries in `state.paces` are forgotten, so the next slot comes on the clock's own beat, as for a thing first seen. A
  kept clock therefore catches up only the time its host lay where the clock comes to it.
- **Not touched:** going off the map and back (`resident`, as Gisela between market days). Such a person keeps their
  clocks, so a merchant's morning and anyone's hunger are still had while away. (A first version restarted on any move
  on or off the ground. Reviewing it before the tests finished showed it would have reset those too, so it was narrowed
  to hands and holders.)
- **Content:** the bucket's `rain` clock is `kept` again. With 0025's `at`, each hour caught up reads that hour's weather.

So the rule is the user's: an hour counts if it rained in that hour **and** the bucket lay out under the sky all of it.

## The icons

`tools/src/art/homestead.ts` draws one wooden bucket (staves, a dark hoop, an iron handle) for all it holds, the mouth
showing what is in it:
- `Bucket.png` (empty: the dark wood inside);
- `BucketWater.png` (blue, a glint);
- `BucketOil.png` (dark amber, a sheen);
- `Milk.png` (white). This is the drawing that was already there; it is now the shared `bucket()` and comes out identical.

`client/src/catalog.ts`: `item:bucket`, `item:bucket_water` and `item:bucket_oil` use them.

Running the script also rewrites the other homestead icons. `Dawnscale.png` and `Perch.png` came out different from the
files in the repository, which must have been changed by hand or by a later script. They were put back as they were; only
the three new files were added.

## Tests

`groundworks.test.ts`, "a bucket left out in the rain":
- **away:** lying out, the clock jumps thirteen hours with rain only at 09–11; back, it holds two draughts;
- **carried, then set down:** out in a dry morning (its clock running), taken up before eight, four rainy hours in the bag,
  set down at noon. It catches nothing for those hours, then one draught in the next hour out. **Without the engine
  change this test fails** (checked by removing the line and running it). An earlier version of the test passed either
  way, because its bucket had never lain out before. It was rewritten so that it fails without the change;
- the tests of 0026 (an hour of rain, a draught; up to ten; a master's fifteen; milk nothing; carried nothing) still pass.

## Results (run here, Node 22)

| Check | Result |
|---|---|
| `groundworks.test.ts` "a bucket left out in the rain" | 5 passed; the carried test fails without the engine change |
| engine tests, content, client, `migrations`, `residence` (after narrowing the restart to hands and holders) | 69 files, 772 passed |
| `packages/format/test/schema.test.ts` (schemas regenerated for `kept`'s doc) | 3 passed |
| `npm run typecheck` | passes |
| `npm run check:world` | passes; the world would have asked: [] |
| `npm run wiki:check` | Chinese 0 errors, 0 warnings, 0 red links; English 0 errors, the one older warning |
| The whole `npm test` | not run (the user's choice) |

## Placement clock follow-up

The rain clock now records the tick when the bucket is set down. Its first slot comes one full hour later,
and the saved clock catches up if the player leaves in the same tick. `groundworks.test.ts` verifies both cases.
