# 0017 — Round two: the ground runs itself (plan)

- **Date:** 2026-11-26
- **Status:** plan agreed with the user; items built one log each (0018 onward)
- **Related:** [0002](0002-held-ground-expansion-plan.md) (W3, R1b, D2), [0003](0003-expansion-decisions-round-2.md),
  [0005](0005-water-and-soil.md) (the ditch and the waterwheel deferred), [0010](0010-residents-tend-the-garden.md),
  [0011](0011-the-held-grounds-table.md), [0007](0007-placeholders-register.md) (D2, D3, A9), [0013](0013-design-a-ground-for-each-seal.md) (O3)

> **⚠ Placeholders:** none in this plan. Each item's log lists its own.

## 1. Decisions (the user, 2026-11-26)

- **Round two's direction: "the ground runs itself"** (领地自己转起来). Water that reaches the fields without a bucket, a
  mill that grinds without a hand, residents who tend the beasts, the table they eat at, and a pedlar whose pack grows
  with the road. All of it within decisions already made (0003: residents first, simple machines welcome, fed by the
  ground's water, never free). Nothing needs the team.
- **O3: the new grounds are tied to the chapters.** Each opens after its chapter's Seal-bearer falls (0013's design).
  Recorded in 0003 and 0013. E and F are not in this round.
- Not in this round: the parcel favour (its own small PR, 0015 §5); the five other barefoot people (0016); D1, D4, D5,
  D6, D7.

## 2. What the code already has (found 2026-11-26)

- **Residents already feed the beasts** (the `feed` order) and **carry the harvest into the storehouse** (`deposit`).
  R1b's real gap is **milking, shearing and gathering eggs**: the selectors `milkable` and `egg` are configured in
  `content/src/social.ts` but nothing reads them except the overview's counts.
- **A crop's water** is the `watered` status on the crop, set by a bucket (`farm/water`) or a sprinkler's morning notice
  (`water.ts`). `farm/growth` grows a watered crop when its stage clock runs out. Rain does not water crops.
- **No rule condition looks at the cells around its host.** `count` reads `contents`, `tile` or `map`. Terrain cells are
  things (`tile/<id>`, with their terrain's tags) but are never a clock's host, so a ditch made of terrain cannot run a
  morning rule. The crops can ask for it instead.
- **The millstone** is a crafting station: a hand opens its panel and the player makes flour. **The cask** already works
  by itself (fruit put in, sealed, two days, wine beside it), which is the pattern for a mill that turns on its own.
- **Gisela's stock is fixed.** `restock` reads a static `stock` prop. No merchant's stock depends on the story yet.
  Chapter facts `world.ch2` … `world.fin` are set by each chapter's ending scene.
- **The Held Ground's pond** is a cell or nine from the farmland's corner, so a ditch can reach the fields.

## 3. The items, in order

| # | Item | What it is | Engine? | Log |
|---|---|---|---|---|
| 1 | **A rule condition for "around me"** | `count … in: 'area', radius` (1–3, the diamond the `{area}` emit already uses, terrain included): every rule can ask what lies around its host. | yes: `Cond`, the validator, the ModSpec line, the schemas | 0018 |
| 2 | **W3 The irrigation ditch** | A shovel struck on diggable ground next to water (or another ditch) digs a ditch: a terrain that is a water source (a bucket fills there) and can be walked across. A crop with a ditch beside it is watered at every stage, by `farm/growth` asking item 1. A shovel struck on a ditch fills it in again. | no | 0019 |
| 3 | **D2 The waterwheel** | A buildable waterwheel set beside water. A millstone with a waterwheel beside it grinds by itself: wheat put into it, five to two flour, as the cask works. Without one it stays the hand-turned station. | no | 0020 |
| 4 | **R1b Residents tend the beasts** | The feed order becomes "tend the beasts": feed, then milk the fed cows (an empty bucket from the storehouse), shear the fed sheep (a sickle from the storehouse), gather the eggs that lie about, and carry it all into the storehouse. Reasons when a tool is missing (`no-bucket`, `no-sickle`). | a `shearable` selector on `ResidenceWorkDef`; schemas | 0021 |
| 5 | **A9 The table** | The catalogue's table and benches set by the residents' meal places on the Held Ground's map, with a requirement in the demo's test. | no | 0022 |
| 6 | **D3 Gisela's pack grows with the road** | Stock entries gated by a story fact, kept by `restock`: as each chapter ends, the goods of the region it opened come into her pack (from `goods.ts`, a few each). | the society module's `restock` (generic: any merchant can use it) | 0023 |

Order: 1 before 2 and 3 (both need it). 4, 5 and 6 are independent.

## 4. References (reference-first, CLAUDE.md)

- **Irrigation:** in Minecraft, farmland within four blocks of water is hydrated and crops grow faster on it; in Stardew
  Valley, water reaches crops only by can or sprinkler. Ours sits between them: the ditch must be dug from water, block by
  block, and waters only what is right beside it (radius 1). The sprinkler (radius 2, one fill a morning) stays the
  stronger, costlier tool.
- **The waterwheel:** a mill turned by water is the old way (Tam's mill in Firstlight, the watermill on the world map).
  Its machine follows our own cask rather than another game's.
- **Residents tending beasts:** Elin's and RimWorld's colonists take work by kind (handling, growing, hauling). Our
  residents keep one order each, set by the player, as 0010 decided.

## 5. What every item carries

As round one: rules as data, classes not instances, no moral dilemmas (P1), the demo's requirements, wiki pages for new
things, `npm run coverage` after rule changes, typecheck and the tests run here (Node 22), and a ⚠ Placeholders block.

## 6. Outcome (2026-11-26)

All six items were built (0018–0023), with one cut: item 4 milks and gathers eggs, and **shearing is deferred**
(a resident's sickle swing would go through the combat path: blows, witnesses; 0021). Item 4 also needed no
`shearable` selector; it added `milkPail` instead. The round's closing checks are in 0024.
