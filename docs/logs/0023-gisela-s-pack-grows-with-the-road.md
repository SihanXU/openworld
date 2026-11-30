# 0023 — D3: Gisela's pack grows with the road

- **Date:** 2026-11-26
- **Status:** done; results below
- **Related:** [0017](0017-round-two-plan-the-ground-runs-itself.md) item 6, [0009](0009-the-pilgrim-pedlar.md) (Gisela), register
  0007 D3 (now REDONE)

> **⚠ Placeholders (temporary — to be redone):** none new.

## Why

Gisela walks the pilgrim roads of every region (0009), but her pack held only the north's goods and the Holy City's
(D3). The main line opens the regions one by one: each chapter's end sets the fact that opens the next region's road
(`world.ch2` … `world.ch5`). The pedlar who walks those roads should bring their goods.

## How it works

- **A stock entry may wait for a story fact.** A person's record lists `[type, count]`, and now optionally a third, the
  fact it waits for: `[type, count, fact]`. In the person's `stock` prop the entry reads `type*count@fact`.
- **Restock** (the society module's `restock`, every morning, also when trade opens) fills each entry back to its count
  as before, **skipping an entry whose fact is not set**. So once a chapter ends, its region's goods come into her pack
  the next morning, and come back each morning after.
- At the world's start, a gated entry is not carried (`tools/src/demo/world.ts`).
- This is generic: any merchant's record can gate an entry (it is the module's, not Gisela's).

Her new goods, three from each region's own line (`goods.ts`), the kinds she already carries (salt, honey, fleece) and
what the Held Ground can use:

| Opens with | Region | Goods (count) |
|---|---|---|
| `world.ch2` (Chapter 1 ends) | The Scarred March | red salt (2), thistle honey (1), fat-tail fleece (2) |
| `world.ch3` (Chapter 2 ends) | The Vale of Scales | rock salt (2), clover honey (1), dried apple rings (2) |
| `world.ch4` (Chapter 3 ends) | The Pale Fens | fen honey (1), bog myrtle (2), moth wax (2) |
| `world.ch5` (Chapter 4 ends) | The White Altar Heights | abbey honey (1), highland wool (2), hyssop (2) |

The prices are the world's standard, as for all her goods, so nothing new should pay to buy and sell again; the economy
test is run with the whole suite at the round's end (0024).

## Older saves

`migrateStock` merges each person's kept list with the world's (0009 era: `content.stock-v2`). Its layout fact is now
`content.stock-v3`, so a save already at v2 takes in the gated entries once. Its parse keys a gated entry by its type and
fact, so the gate survives the merge.

## What changed

- `games/openworld/tools/src/demo/person.ts`: `trade.stock` entries take an optional fact.
- `games/openworld/tools/src/demo/world.ts`: a gated entry is not carried at the start; the `stock` prop writes `@fact`.
- `packages/modules/src/society/effects.ts` (`restock`): reads `@fact` and skips an entry whose fact is not set.
- `games/openworld/content/src/migrateStock.ts`: `STOCK_LAYOUT` is `content.stock-v3`; the parse and format keep the gate.
- `games/openworld/tools/src/demo/people/gisela.ts`: the twelve gated entries.
- Wiki 人物/吉瑟拉: the goods by region, history.

## Not done

- **No lines for it.** A line keyed to a chapter fact would take over her talk from then on. Her existing line on the
  road to Emberfall (`topic:dragon_slain`) stays.

## Tests

`games/openworld/tools/test/migrations.test.ts`, "the merchants of an older save", new:
- her `stock` names the gated entries (`…*2@world.ch2`);
- at the start she carries the north's salt but none of the March's;
- an older save's list (no gated entries, layout unset) takes them in again, gate and all;
- a morning before `world.ch2`: no red salt; the fact set, the next morning: red salt 2 and fleece 2, and still no rock
  salt (that waits for `world.ch3`).

## Results (run here, Node 22)

| Check | Result |
|---|---|
| `migrations.test.ts` "the merchants of an older save" | 2 passed (1 new) |
| `npm run wiki:check` | Chinese 0 errors, 0 warnings, 0 red links |
| The whole suite, typecheck | at the round's end (0024) |
