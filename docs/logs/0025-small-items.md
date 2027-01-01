# 0025 — Small items: shoes, the Held Ground's board, Gisela's gift, rain while away

- **Date:** 2026-11-26
- **Status:** done; targeted checks below (the full suite not run, by the user's choice)
- **Related:** [0016](0016-gisela-boots-and-the-art-brief.md) (the barefoot people), [0007](0007-placeholders-register.md)
  (D1, D4, D7 now REDONE), [0008](0008-commissions-and-the-held-grounds-board.md), [0009](0009-the-pilgrim-pedlar.md),
  [0005](0005-water-and-soil.md)

> **⚠ Placeholders (temporary — to be redone):** none new.

The user chose "small items" after round two (0024).

## 1. The other barefoot people (0016 "found, not changed")

Five people had no shoes because the look generator gives an adult shoes with a chance of 0.96. By who they are:

| Person | Who | Now |
|---|---|---|
| `npc.cass` | Firstlight's weaver, 47 | `shoes.shoes` (pinned; she had no look pins before) |
| `npc.wynn` | Maud's daughter, 8 | `shoes.shoes` |
| `npc.lucan` | Prior of the Red Order, a priest | `shoes.sandals` (a priest's, as the generator's roles have it) |
| `npc.roderick` | a sergeant | `shoes.tall` (riding boots, a soldier's) |
| `npc.ezra` | a penitent on the Pilgrim's Road who scourges himself | **barefoot on purpose:** `shoes: null` pinned, so it is the record's choice, not chance |

Pinning a slot can move the look's colour stream (Gisela's stockings changed in 0016). The five looks were compared
before and after: only the shoes changed. Roderick's leg wraps had moved from umber to slate, so `legs.1: 'umber'` is
pinned to keep them.

## 2. D7: the Held Ground's board lists only the commissions

Every notice board showed every favour in the world. Now a board can list only some quests, and the Held Ground's lists
only the three commissions of 0008: bread, wool, apples. Firstlight's board lists everything, as before.

- **Engine:**
  - the `panel` effect takes `only?: string[]` (the quests' definition ids), which its fx carries to the client (`types.ts`,
    `effects.ts`; the ModSpec line says so);
  - `QuestOffer` carries `quest`, its definition's id (`quests.ts`);
  - `boardOffers(offers, only)`, a pure function in the engine, filters them.
- **Runtime:** the board panel (`ui/questlog.ts`, `menu.ts`, `main.ts`) shows `boardOffers(board, only)`.
- **Content:**
  - a kind of its own, `fixture/sign/questboard/commissions` (领地委托板, tagged `board:commissions`, drawn as the board).
    A tag on the one map fixture was refused by the base library's check: a rule's tag must be one some kind carries;
  - `board/read` opens the panel with `only` = the commissions' ids for a board of that kind;
  - the Held Ground's board is of that kind (`tools/src/demo/quest/haven.ts`), and H7 witnesses it.
- Taking a quest from a board is unchanged. The filter is what the board shows, not what may be taken.
- Wiki: 物品/设施/委托板, and a new page 物品/设施/领地委托板.

## 3. D4: Gisela's first-meeting gift

Lines cannot give things. A story scene can (`{ give }`, as Alberic's welcome gives the ground's coin).

- New step `gisela_first` (`tools/src/demo/quest/chapter1.ts`, HAVEN_STORY):
  - **when:** on the Held Ground, a peddler within three cells, after `haven_first` (the knight's welcome comes first);
  - **what:** she says her first words (moved here from her `greeting:first` line, so they are not said twice), then
    "Here. The first seedling is the road's, not mine to sell. Plant it where nobody walks.", and gives an apple seedling
    (`item/seed/apple`).
- Her record no longer has `greeting:first`.
- Wiki 人物/吉瑟拉.

## 4. D1: the rain barrel catches the rain while one is away

> **Superseded the same day by [0026](0026-the-rain-barrel-goes-a-bucket-catches-the-rain.md):** the rain barrel was
> taken out. The engine change below stays (its test moved to `content/test/clock-weather.test.ts`).

The barrel's hourly clock (`rain`) ran only while its map was active. Away, it caught nothing. A `kept` clock catches
up when its host is seen again: one event a tick for each slot missed (engine `periodTick`). But each event read the
weather *now*, so it was wrong either way.

- **Engine:**
  - a period event caught up after an absence carries `at`, the tick its slot was due (`engine.ts`);
  - the `weather` condition reads the weather at that tick for a period event that has it (`rules.ts`; `World.calendar`
    takes a tick; the ModSpec line says so). Every other use of `weather` is unchanged.
- **Content:** the `rain` period is `kept: true` (`ontology.ts`).
- So, back on the Held Ground after a day away, the barrel catches a bucketful for each hour it rained while one was gone,
  up to three.
- Wiki 物品/设施/雨水桶.

## Tests

| Item | Test |
|---|---|
| 1 | `tools/test/looks.test.ts` 24 passed; the five looks diffed before and after (shoes only) |
| 2 | `demo.test.ts` H7: the Held Ground's board's panel names the commissions, its offers are only those, and there are some; R1: Firstlight's board's panel has no `only` |
| 3 | `demo.test.ts` H8: near her after the welcome, the scene plays and the player has one more apple seedling |
| 4 | `groundworks.test.ts`, new: a 13-hour jump with rain at 09–11 only and sun at the return gives the barrel 2. **Without the weather change it gives 0** (checked by reverting the line and running the test) |
| map | `names.test.ts`, `cells.test.ts` 8 passed; `demo.test.ts` H7, H8, H9, the witness check passed |

## Results (run here, Node 22)

| Check | Result |
|---|---|
| engine, runtime, format schema, content, client tests, economy, `migrations`, `residence` | 104 files, 1,084 tests: 1,082 passed and 2 failed at first. Both failures were the board's tag on a map fixture (`rules.test.ts` base library; `bake.test.ts` compile). Fixed with the kind of its own; both rerun: 50 passed |
| `demo.test.ts` R1, H7, H8, H9, the witness check | 7 passed (after the fix) |
| `npm run coverage` | 247,102 combinations; nothing lost; baseline refreshed |
| `npm run schema` | regenerated (the `panel` effect's `only`) |
| `npm run typecheck` | passes |
| `npm run wiki:check` | Chinese 0 errors, 0 warnings, 0 red links (after adding {{来源}} to the new page); English 0 errors, the one older warning |
| The whole `npm test` | not run (the user's choice: targeted checks while building) |
