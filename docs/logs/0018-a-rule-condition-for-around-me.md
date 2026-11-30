# 0018 — A rule condition for "around me" (`count … in: 'area'`)

- **Date:** 2026-11-26
- **Status:** done; results below
- **Related:** [0017](0017-round-two-plan-the-ground-runs-itself.md) item 1, [0005](0005-water-and-soil.md) §Deferred
  (the ditch and the waterwheel waited for this)

> **⚠ Placeholders (temporary — to be redone):** none.

## Why

No rule could ask what lies next to its host. `count` read a role's contents, its own cell, or its whole map. The ditch
(a crop beside water) and the waterwheel (a millstone beside a wheel, a wheel beside water) both need "beside". 0005
named the step: a `count … in: 'area'` condition. It is an engine change because it alters the `Cond` type, so it is
small, general, and usable by any rule, a learned one included.

## What changed (engine)

- `packages/engine/src/types.ts`: `count.in` takes `'area'`, with `radius?: number`.
- `packages/engine/src/rules.ts`: `countAt` gains an `area` branch, `aroundIds`. It visits the cells within `radius` steps
  along the grid (the diamond `|dx| + |dy| ≤ r`, its own cell left out). This is exactly the set an `{area}` emit reaches
  (`effects.ts` `receivers`), so a rule that asks and a rule that tells see the same cells. It takes every thing in each
  cell with `World.entitiesAt`, **the ground included**: terrain cells are things (`tile/<id>` with the terrain's
  tags), so `{ type: 'tile', tags: ['water'] }` finds water beside the host. The radius is clamped to 1–3
  (`AREA_RADIUS_MAX`, as the emit's), and cells off the map are skipped. The cost is at most 24 cells, each an index
  lookup, never a scan of the map.
- `packages/engine/src/mod.ts`:
  - the ModSpec line for `count` (what the modder reads) names `area` and `radius`, with the water example;
  - the validator accepts `in: 'area'`, requires a radius of 1–3 for it, and refuses a radius on any other `in`.
- `packages/format/schema/*.schema.json`: regenerated (`npm run schema`).

## Tests

`games/openworld/content/test/around.test.ts` (new), in a 5×5 sandbox with water in a corner:
- the ground beside a thing within its radius is found, and a diagonal counts as two steps;
- things around are counted without the host itself, and nothing beyond radius 3 is counted even when asked for more;
- the validator: an area needs a radius of 1–3, and only an area takes one.

## Results (run here, Node 22)

| Check | Result |
|---|---|
| `around.test.ts` (new) | 3 passed |
| `packages/format/test/schema.test.ts`, `packages/engine/test`, content `rules`, `storage`, `stacks` tests | 10 files, 144 passed (the schemas match the types) |
| `npm run typecheck` | passes |
| `npm run coverage` | not needed: no rule changed |
