# 0022 — A9: the Held Ground's table, on the map

- **Date:** 2026-11-26
- **Status:** done; results below
- **Related:** [0017](0017-round-two-plan-the-ground-runs-itself.md) item 5, [0011](0011-the-held-grounds-table.md) (the
  meals), register 0007 A9 (now REDONE)

> **⚠ Placeholders (temporary — to be redone):** none new. The tables are the catalogue's own (`fixture:table`).

## Why

0011 gave the residents two meals a day at "the table", but no table stood on the map (A9). Placing the table showed a
slip of 0011: lodge 1's two day places, (20,23) and (21,23), were cells of the tilled field (the farmland runs x 17–21,
y 21–23). So the residents of the first tent spent their days, and ate, standing in the crops.

## What changed

- `tools/src/demo/quest/haven.ts`:
  - the six day places move two cells east, a row at x 22–27, y 23. They are off the field, still round the kitchen
    hearth and the storehouse plots, and still two steps from the storehouse, as before;
  - three tables (`fixture/furniture/table`, "The residents' table", 居民的餐桌, ids `haven.table.1–3`) stand before
    them at (23,22), (25,22) and (27,22). The way in from the thorn, (24,22), stays open between them, and the
    commission board stands at (26,22) among them.
- `tools/test/demo.test.ts` requirement **H9**:
  - the six day places are off the farmland, and each is beside a table (within one cell);
  - the tables are on the Held Ground;
  - the way in at (24,22) holds nothing solid.

  It witnesses `fixture/furniture/table` (the minimality check keys placed things by type).
- Wiki 生活/领地居民: the tables, and the move, in 饭桌 and its history.

No stools: the residents stand at the tables, as everyone does at the pack's tables. A bench under each place would
look like standing on a crate (the pack's bench is a crate-like block).

## Results (run here, Node 22)

| Check | Result |
|---|---|
| `demo.test.ts` H6, H9, the witness check; `residence.test.ts` | 11 passed |
| `npm run wiki:check` | Chinese 0 errors, 0 warnings, 0 red links |
| `check:world`, the whole suite | at the round's end (0024) |
