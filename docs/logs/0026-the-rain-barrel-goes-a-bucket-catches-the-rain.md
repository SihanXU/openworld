# 0026 — The rain barrel goes; a bucket left out catches the rain

- **Date:** 2026-11-26
- **Status:** done; targeted checks below (the full suite not run, by the user's choice)
- **Related:** [0005](0005-water-and-soil.md) (where the barrel came in), [0025](0025-small-items.md) §4 (D1, done just
  before), register [0007](0007-placeholders-register.md) (A2 REMOVED, D1 noted)

> **⚠ Placeholders (temporary — to be redone):** none new. A2 (the barrel's borrowed tub) is gone with it.

## Why

The user questioned the rain barrel's worth. Looked at as it stood:

- **The dug well outdid it.** Both come with the Workshop. The well (12 stone, 2 planks, a bucket) gives water without end,
  rain or shine. The barrel (4 planks, 2 sticks) held three bucketfuls, caught only in hours of rain, and emptied as it
  was used.
- **The Held Ground lacks no water.** It has the pond, and since 0019 ditches dug from it.
- Its one niche, water where there is none, is the well's too.

So it was taken out (the user's decision). The user then asked for the bucket itself to catch the rain when it is set down
outside, which keeps rain as something that matters on the ground, on the thing the player already carries.

## How a bucket catches the rain

- **What:** an empty bucket, or a bucket of water not full.
- **Where:** lying on the ground (set down with G) and under the sky.
- **How much:** one draught for each hour of rain or storm, up to what it holds. A common bucket holds ten, a master's
  fifteen.
- **An empty bucket** becomes a bucket of water with one draught in it.
- **Catches nothing:** a bucket carried in the hand or the bag, one in a chest, a bucket of milk, or one under a roof.
- **(Lifted the same day by [0027](0027-a-bucket-out-in-the-rain-while-one-is-away-and-its-icons.md): it now catches the rain while one is away too.)** Only while its map is the one played. The hours away are **not** caught up. A kept clock catches up from the last
  time it saw its host on the ground. It cannot tell a bucket left out while one was away from a bucket that was carried
  for days and then set down, and would count rain that fell on the bag. Doing it right needs the engine to know when a
  thing was set down (not done; for later if wanted).

At a draught an hour a common bucket fills in ten hours of rain. A rainy day is rainy all day, so a bucket left out
overnight is full by morning. This is a convenience, not a source to plan around: the pond, the well and the ditch stay
the ground's water.

## What changed

- **Content, `water.ts`:**
  - the barrel's three rules (`water/rain-barrel`, `water/barrel-draw`, `water/barrel-look`) and `RAIN_BARREL` are gone;
  - new `water/rain-bucket-empty` (host: the empty bucket; `time/period` `rain`: it becomes water with `fill` 1);
  - new `water/rain-bucket` (host: the bucket of water; `fill` +1 up to its `draughts`).
- **Content, `ontology.ts`:**
  - the type `fixture/farm/rain_barrel` is gone;
  - the `rain` clock now comes to the empty bucket and the bucket of water, once an hour. It is **not** kept (see above).
    It was kept in 0025 for the barrel.
- **Content, `rules.ts`:** `use/fill` and `use/water` no longer treat a barrel with rain in it as a water source
  (`RAIN_WATER`, `DRAWN`, the `cistern` branch gone).
- **Content, `haven.ts`:** the Workshop no longer makes it; its unlock text names the well, the millstone and the
  waterwheel.
- **Client, `catalog.ts`:** `fixture:rain_barrel` gone.
- **Older saves:** new `content/src/migrateRainBarrels.ts`. A barrel a save built comes apart where it stands into four
  planks and two sticks, what it was made of. Its fact is `content.rain-barrels-gone`; it runs on loading
  (`client/src/game.ts`) and is set for a new game. (A barrel on a map a save has put away is not reached; the engine
  resolves an unknown type to its nearest kind, so it would only stand there, doing nothing.)
- **The engine change of 0025 stays:** a caught-up clock's event carries `at`, and `weather` reads that hour's weather.
  It is correct and general. Its test moved to `content/test/clock-weather.test.ts`, which uses a test clock on a stone.
- **Wiki:**
  - 物品/设施/雨水桶 deleted (no page linked it);
  - 物品/条目/木桶 gets **接雨** and history.
- **Docs:** `docs/homestead.md` (the bucket in the rain instead of the barrel); register A2 REMOVED, D1 noted.

## Tests

- `groundworks.test.ts`, "a bucket left out in the rain":
  - dry, nothing; an hour of rain, an empty bucket is water with one draught; twelve hours, ten (full);
  - a master's bucket fills to fifteen; a bucket of milk catches nothing;
  - with the real clock: one lying out fills, one carried in the bag stays empty.
- `clock-weather.test.ts`: a test clock on a stone, the clock jumped thirteen hours with rain at 09–11 only and sun at
  the return: two hours of rain counted.
- `migrations.test.ts`, "the rain barrel of an older save": four planks and two sticks where it stood; it is gone; a
  second run adds nothing.

## Results (run here, Node 22)

| Check | Result |
|---|---|
| engine tests, content, client, `ai/test/economy.test.ts`, `tools/test/migrations.test.ts` | 69 files, 794 passed |
| `groundworks.test.ts` (after an unused import was dropped) | 15 passed |
| `npm run coverage` | 246,397 combinations (was 247,102: one target fewer, the barrel); nothing else lost; baseline refreshed |
| `npm run typecheck` | passes (the first run found the unused `tickAt` import; fixed) |
| `npm run wiki:check` | Chinese 0 errors, 0 warnings, 0 red links; English 0 errors, the one older warning |
| The whole `npm test` | not run (the user's choice) |

## Save compatibility follow-up

The load migration now also runs as a map's entities are restored from a save. It converts any remaining barrels,
including saves already marked `content.rain-barrels-gone`. The migration tests verify the four planks and two
sticks after returning and reloading, and the material ownership of a packed barrel.
