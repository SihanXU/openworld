# Pickup messages report the wrong item and quantity for crafting, shop buying and selling

## What is wrong

When a crafting or shop recipe puts its output in the player's bag, the pickup event it emits does not describe what actually arrived:

- The event takes its name and sprite from the recipe, not from the item that was created. In a shop, a recipe is named after the offer. Selling a sunfish therefore announces the fish rather than the coins received.
- The event has no quantity. Buying a five-piece pack of bait, or a batch increased by a skill, still produces a single "+1" message.
- The HUD counts pickup events, not pieces. Even if an event carried a quantity, the on-screen message would add 1 per event.

## Expected behaviour

**Engine, crafting pickup event**
- When a recipe produces its output into the actor's bag and the actor has a position, one `pickup` event is emitted per craft. It describes the real output:
  - `item` is the id of a created output item.
  - `name` is the created item's own name if it has one (for example, a custom name set by the recipe), otherwise the name from its type's form, otherwise the last segment of the type id.
  - `sprite` is the form's sprite, falling back to the item's type.
  - `count` is the final number of pieces created, after any skill or bonus adjustments.
- Cases:
  - Buying the bait pack with 5 coins: bag holds 5 bait and 0 coins; one event for bait with count 5.
  - Selling one sunfish at the stall: bag holds 6 coins and no sunfish; one event naming the coin item (not the fish) with count 6. The sell recipe's own display name still names the fish.
  - Selling three sunfish in a batch: 18 coins, and three events, each for the coins with count 6. Coins are not announced twice.
  - Buying wheat seeds with the seed-merchant skill: 8 seeds in the bag; one event for seeds with count 8.
  - Ordinary crafting with a recipe that sets a custom output name: the event carries that custom name and the real quantity (e.g. 3 feed).

**HUD**
- A pickup event may carry an optional `count`. If absent, it means 1, so older single-piece events behave as before.
- One event with count 5 shows `+5 <name>` in a single message and creates only one flying icon, not five.
- Messages for the same name within the existing aggregation window (2.5 s) add quantities rather than counting events: counts 5 and 3 yield `+8 Name`. A legacy event without `count` followed by a count-5 event yields `+6 Name`.
- Once the window expires, a new message starts from the new quantity, leaving the old message in place (`+5 Bait`, then `+2 Bait`).
- Different items are aggregated separately, and names are shown in the current language (e.g. `+5 鱼饵` and `+6 晨辉币`).

## Requirements

- The crafting pickup event reports the real created item (id, name, sprite) and the final batch quantity, not the recipe's offer text.
- Custom names set on a recipe's output take priority over the type's name.
- Shop recipes keep their existing display name, which still describes the offer.
- The HUD sums quantities rather than counting events, defaults a missing count to 1, and keeps the 2.5 s aggregation window and per-name grouping.
- A multi-piece event produces a single flying icon.
- Nothing else about crafting, shop trade amounts, or inventory contents changes.

## Interface

- `FxEvent` of type `'pickup'` (in `packages/engine/src/types.ts`) gains an optional field `count?: number`. It is the number of pieces the event reports and is treated as 1 when omitted. The other fields are unchanged: `item: Id; sprite: string; name: Text; map: string; x: number; y: number`.
- No new functions, files or options.

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
