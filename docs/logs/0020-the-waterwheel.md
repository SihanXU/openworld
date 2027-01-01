# 0020 — D2: the waterwheel turns the millstone

- **Date:** 2026-11-26
- **Status:** done; results below
- **Related:** [0017](0017-round-two-plan-the-ground-runs-itself.md) item 3, [0018](0018-a-rule-condition-for-around-me.md)
  (the condition), [0019](0019-the-irrigation-ditch.md) (a ditch brings water to a mill), [0006](0006-processing.md) (the
  millstone and the cask), register 0007 D2 (now REDONE)

> **⚠ Placeholders (temporary — to be redone):** see [0007](0007-placeholders-register.md).
> - **A11: the waterwheel is drawn as the Millbrook mill's wheel** (`lsw/Fixtures/WaterWheel.png`, 48×48) on a one-cell
>   machine, so it overhangs the cells beside it. A wheel of its own is wanted, ideally turning while it drives a stone.

## Why

0006 left the millstone a hand-turned station: the player stands at it and grinds. Its waterwheel waited for a rule
that could ask what stands beside a thing (0005, 0006); 0018 gave that. With a wheel, the mill becomes a machine that
works by itself, the way the cask already does.

## How it plays

- **The waterwheel** (水车): 8 planks and an iron ingot, made by hand. The Workshop unlocks it, beside the well, the
  rain barrel and the millstone. It is set up like them.
- **A turned millstone** has a waterwheel right beside it (radius 1) and water within two steps of it (radius 2: any
  `water-source` ground, so a pond or a ditch). Typically: water, then the wheel, then the stone, in a line.
- **Loading.** Wheat used on a turned millstone goes into its hopper, at most 20. Wheat used on a hand-turned stone does
  what it did (nothing new): its panel still grinds by hand.
- **Grinding.** With five in the hopper it starts turning. An hour later five sheaves come out beside it as two of
  flour, the same ratio as by hand (`mill/flour`), and it goes on while five more are in it.
- **Loss of power.** At the end of the hour an unpowered stone stops with its wheat intact. Packing it stops it
  immediately. Setting up the wheel or stone again or digging a nearby ditch starts a fresh hour if power is back.
- A hand on a millstone still opens its panel, turned or not.

The machine saves work, not wheat: the ratio is the hand's, so the economy is unchanged (no new way for something
bought, made and sold again to pay).

## What changed

- **Content, `ontology.ts`:**
  - `fixture/machine/waterwheel` (水车, `['wooden', 'flammable', 'waterwheel']`, made of 8 planks and an iron ingot, by
    hand);
  - the millstone gains `batch: 0` and `holds: 20`;
  - the status `grinding` (正在磨).
- **Content, `haven.ts`:** the Workshop's recipes and its unlock text name the waterwheel.
- **Content, `processing.ts`:**
  - `turned(role)`: the two area counts (a wheel at radius 1, water at radius 2);
  - `mill/load-wheat` (host: wheat, `act/use`): into a turned stone with room, or else it inherits;
  - `mill/load` (the stone told): one more, and it starts at five;
  - `mill/ground` consumes five sheaves only while powered. The timer expires without polling when power is lost.
  - `mill/placed`, `mill/wheel-placed` and a new ditch let the stone restart, even when the hopper is full.
  - constants `MILLS_FOR` (600 ticks), `MILL_TAKES` 5, `MILL_MAKES` 2.
- **Client, `catalog.ts`:** `fixture:waterwheel` (A11).
- **Wiki:**
  - new 物品/设施/水车;
  - 物品/设施/石磨 (its summary, a use, history);
  - 地点/水车磨坊 loses the alias 水车 (now the machine's page; no page linked the place by it).

## Tests

`games/openworld/content/test/groundworks.test.ts`, new describe "the waterwheel turns the millstone":
- wheat put in one by one; at five it turns; after an hour two flour lie beside it and five remain; after another hour
  four flour, the hopper empty, the stone still;
- with no wheel, or with the wheel and stone moved away from the water, wheat is not taken (the stone is turned by hand);
- the wheel moved away mid-grind: no flour, the stone waits; the wheel back: it goes on.

## Results (run here, Node 22)

| Check | Result |
|---|---|
| `groundworks.test.ts` | 14 passed (3 new) |
| `npm run coverage` | 247,102 combinations; the waterwheel has a purpose (not in the list of fixtures without one); baseline refreshed |
| content + client tests + `ai/test/economy.test.ts` | 61 files, 719 passed |
| `npm run typecheck` | passes |
| `npm run wiki:check` | Chinese 0 errors, 0 warnings (after the 水车磨坊 alias was dropped); English 0 errors, the one older warning |
| The whole suite | at the round's end (0024) |
