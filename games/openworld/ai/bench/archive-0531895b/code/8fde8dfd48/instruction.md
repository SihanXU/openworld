# Trade and pocket panels merge independent equipment into one row

## What is wrong

The trade panel (goods for sale and the player's offers to sell) and the pockets panel (what is in another person's pockets) group items that "look alike" into a single row. Alikeness is judged by item type, display name, price and the stolen flag. Two separate weapons, tools, armour pieces or valuables with the same name and price therefore collapse into one row such as "Sword ×2". The player can only act on the first of them and cannot choose which individual piece to buy, sell or take. This also affects a worn piece versus a spare piece of the same kind, and same-named items whose individual state differs (for example two letters with different text).

The engine already gives each item a stack identity that says which items are truly interchangeable (identical materials share one; individual pieces and items with distinct state do not). The panels ignore it.

## Expected behaviour

Rows in these panels are grouped by the item's engine stack identity, together with price and the stolen flag, instead of by type and name.

- Several pieces of equipment (weapon, tool, armour, valuable) with the same name and price but different stack identities each get their own row, each with its own buy / sell / take control, in the order given. No "×2" is shown for them.
- Applies to goods being bought, offers being sold, and pocket contents. In pockets, a worn piece and a spare piece of the same kind stay as two rows.
- Same-named items with different stack identities (e.g. two letters with different text) are not merged.
- Items sharing a stack identity, price and stolen flag (e.g. stone) are still combined into one row. The row's control refers to the first of them, and its count is the sum of the counts already carried by the merged entries (e.g. 999 + 2001 shows "×3000"; a missing count counts as 1).
- The same material with different prices, or with and without the stolen flag, stays in separate rows, and the "not yours" warning is still shown for the stolen one.

## Requirements

- Group by stack identity + price + stolen flag; do not use type or name for grouping.
- Do not merge items whose stack identities differ, even if type, name and price match.
- Keep the existing count summing and the "×N" display for combined rows.
- Keep prices and the "not yours" warning rendering as before.
- The panels must work on a page that has no World of its own, using only the stack identity carried on the item data from the worker, and treat it as an opaque value.
- Row order follows the order of first appearance.

## Interface

- `stackKey(item: ItemInfo)`: a function exported from `@openworld/engine`, returning the item's stack identity (a string). The panels in `packages/runtime/src/ui/people.ts` use it, so it must work on plain item info alone.
- `ItemInfo.stackKey: string`: field on the item info type carrying the worker-supplied stack identity. `stackKey(item)` returns this value.

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
