# 0021 — R1b: residents tend the herd (milk and eggs)

- **Date:** 2026-11-26
- **Status:** done for milking and eggs; **shearing deferred** (below); results below
- **Related:** [0017](0017-round-two-plan-the-ground-runs-itself.md) item 4, [0010](0010-residents-tend-the-garden.md)
  (the harvest order's watering, the pattern reused), 0002 R1

> **⚠ Placeholders (temporary — to be redone):** none new. Register D5's note (the society module names game vocabulary)
> does not grow: the milk pail is a selector the game configures (`milkPail`), as the feed already was.

## Why

A resident given the feed order already fed the authorized beasts from the warehouse. Then they stopped: the cow they
had fed stood unmilked, and the hens' eggs lay where they fell. The game already had the selectors for both
(`milkable`, `egg` in `content/src/social.ts`), but only the overview counted them. With round two's "the ground runs
itself", the one who keeps the herd should also take what it gives.

## How it plays

The feed order, in the panel now **饲养员 / Herd keeper** (was 喂养员 / Feeder):

1. **Feeding first**, as before: while an authorized animal is hungry and there is feed in the warehouse.
2. **Milking.** An authorized cow that is fed and not milked today (the game's `milkable`): the keeper takes an empty
   bucket from the warehouse (`milkPail`), milks the cow with it (the ordinary `home/milk` rule: the bucket becomes a
   bucket of milk, the cow is `milked`), and carries it back. No empty bucket: the order says so ("…no empty bucket in
   the selected warehouse") and takes nothing.
3. **Eggs.** Eggs lying loose on the ground (the game's `egg`), not another's: the keeper picks them up one by one (up to
   six things in the arms), then carries them to the warehouse. A failed pickup is reported and the egg is skipped
   briefly so that the keeper can deliver earlier cargo before trying again.

Nothing is sold. Every take goes through the order's permit, as the harvest's and the bucket's do, so it is not a theft.
Everything carried is recorded as the player's (the internal `record`). The warehouse's capacity holds as before
(`deposit`).

## Deferred: shearing

Shearing is a sickle **swung** at a sheep (`home/shear` answers `impulse/strike`). For a resident that is the combat
path (`Engine.attack`): a blow, which others may witness, and which wounds a sheep that is not ready. Feeding, milking
and gathering are a use and takes, which the order already guards. A resident's swing needs its own look (a permitted
blow, like the permitted take), so it is left for a later topic. The wiki says the keeper does not shear yet.

## What changed

- **Engine, `types.ts`:** `ResidenceWorkDef.milkPail?: Selector` (the empty vessel a feed order takes to milk). The
  schemas were regenerated (`npm run schema`).
- **Content, `social.ts`:** `milkPail: { type: 'item/vessel/bucket/empty' }`.
- **Module, `packages/modules/src/society/resident-work.ts`:**
  - `tendHerd`, run first in `runFeed`; it returns undefined when there is no herd work, so the feeding goes on as
    before;
  - helpers `milkableAnimals` (the order's own, matching `milkable`), `pailInWarehouse`, `eggsOnGround` (from the type
    index, `World.ofType`, on the order's map), `takeForPlayer` (a permitted take, then `record`);
  - the reason `no-pail`;
  - `HERD_LOAD` 6.
- **Client, `ui/homestead.ts`:** the job's name and its note.
- **Wiki 生活/领地居民:** the herd keeper's milking and eggs, no shearing yet; history.

## Tests

`games/openworld/content/test/resident-feed.test.ts`:
- the 18 tests before are unchanged and pass. Among them, the hen's egg and breeding chain still holds with a feed order
  running;
- new describe "a feed order tends the herd":
  - a fed cow, an empty bucket in the warehouse: a bucket of milk comes back, the cow is milked, the feed is untouched,
    no cargo is left;
  - a hungry cow: fed first (the feed is gone), then milked;
  - no empty bucket: the order says so and takes nothing;
  - three eggs on the ground come into the warehouse; a fourth, the steward's, stays where it lies.

## Results (run here, Node 22)

| Check | Result |
|---|---|
| `resident-feed.test.ts` | 22 passed (4 new) |
| `npm run schema` | regenerated |
| `npm run wiki:check` | Chinese 0 errors, 0 warnings, 0 red links |
| typecheck, the whole suite | at the round's end (0024) |
