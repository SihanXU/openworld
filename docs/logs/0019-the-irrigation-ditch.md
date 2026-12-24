# 0019 — W3: the irrigation ditch

- **Date:** 2026-11-26
- **Status:** done; results below
- **Related:** [0017](0017-round-two-plan-the-ground-runs-itself.md) item 2, [0018](0018-a-rule-condition-for-around-me.md)
  (the condition it uses), [0005](0005-water-and-soil.md) (the well, the rain barrel, the sprinkler), 0002 W3

> **⚠ Placeholders (temporary — to be redone):** see [0007](0007-placeholders-register.md).
> - **A10: the ditch is drawn as the pond's water** (`TilesetWater` block (0,6)). It joins the water it is dug from with
>   no bank, which reads as a channel, but it is as wide as a pond's cell. A narrow channel of its own is wanted.

## Why

Round one's water is carried: a bucket, ten draughts, one crop a pour, or a sprinkler that needs filling every
morning. W3 lets water reach the field by itself. The player does the work once: a ditch dug from the water out to the
crops. This is the first half of "the ground runs itself"; the waterwheel (0020) is the second.

## How it plays

- **Dig.** A shovel swung at diggable ground (grass, dirt, sand, snow, farmland, salt crust) digs a ditch **if water lies
  right beside it**, up, down, left or right: water, deep water, or a ditch already dug. "You dig a ditch, and the water
  runs into it." So a ditch starts at the water's edge and grows a cell at a time. Anywhere else: "No water would come
  here. A ditch starts at the water's edge, or at the end of another ditch."
- **Water.** A crop **right beside** a ditch (radius 1, not diagonal) has water at every stage, with no bucket. When its
  stage clock runs out it grows; the stage it grows into shows `watered` at once; the last stage spends it, as before.
- **A water source.** A ditch is tagged `water-source`, so a bucket fills there (`use/fill`), and so the next cell of
  ditch can be dug from it.
- **Walk.** A ditch is narrow: one steps across it (not solid, unlike water).
- **Fill in.** A shovel swung at a ditch fills it in: plain dirt.
- **On the Held Ground:** the fish pond lies a few cells from the farmland, so a short ditch reaches the field. Nothing
  is placed on the map; the player digs it.

Compared with the sprinkler (radius 2, one fill a morning, built): the ditch waters less ground (only the cells right
beside it), costs only work, and needs water nearby. Both stay worth having.

## What changed

- **Content, `ontology.ts`:** the terrain `ditch` (水渠, `['ditch', 'water-source']`, not solid); its map character `_`;
  the crops' stage `needs` read `HAS_WATER` (watered, or a ditch beside it) instead of `watered` alone.
- **Content, `farming.ts`:** `DITCH_BESIDE` (`count … in: 'area', radius: 1` of a `ditch` tile, from 0018) and
  `HAS_WATER`. `farm/growth` grows a crop that has water by either way. Beside a ditch, a stage that grows into another
  gets `watered` again, so the next stage shows its water.
- **Content, `rules.ts`:**
  - `farm/till` (the one rule for a struck diggable tile): a shovel's answer is added, labelled "Dig a ditch in
    {target}", with `WATER_BESIDE` (any `water-source` tile within radius 1).
  - New `farm/fill-ditch` (host `tile/ditch`): a shovel fills it in.
- **Client, `catalog.ts`:** the ditch's blob is the water's (A10).
- **Wiki:** 生活/农耕 (the rules, where water comes from, a 水渠 section, the shovel, history) and 生活/地形 (special
  ground, history).

## Known, accepted

- **The first stage looks dry.** A seed sown beside a ditch shows no `watered` in its first stage. It grows when its
  clock runs out all the same, and from the second stage it shows water. Nothing sets a status on a crop when it is
  sown beside a ditch, because the seed's rule writes only its host. Until then, residents (0010) and sprinklers may
  water it once, which wastes one draught and is otherwise harmless.
- **Rain still does not water crops.** This is unchanged, as before.

## Tests

`games/openworld/content/test/ditch.test.ts` (new), played through the player's keys:
- the ditch is dug from the water out, a cell at a time, and never where no water is beside it;
- a bucket fills at a ditch, and a shovel fills the ditch in again (dirt);
- a crop right beside a ditch ripens with no bucket; one only diagonal to it stays a sprout;
- the second stage shows its water at once; the ripe crop has spent it.

## Results (run here, Node 22)

| Check | Result |
|---|---|
| `ditch.test.ts` (new) | 4 passed |
| `games/openworld/content/test` + `games/openworld/client/test` | 60 files, 683 passed |
| `npm run typecheck` | passes |
| `npm run wiki:check` | Chinese 0 errors, 0 warnings; English 0 errors, the one older warning |
| `npm run coverage` (with 0020) | 247,102 combinations (was 245,692: the ditch is a new target, the waterwheel a new form); baseline refreshed |
| The whole suite | at the round's end (0024) |
