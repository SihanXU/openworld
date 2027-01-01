# Avoid repeated inventory scans when assembling quest snapshots

## What is wrong

Building a read-only quest snapshot is very slow when the player carries a large inventory (tens of thousands of items, such as coins). Each "carry" objective and condition re-reads the carried item list and builds a full item view for every carried item, even for items whose type can never match the objective. The same item is viewed repeatedly across objectives and quests within one snapshot, and identical carry counts are recomputed. This stalls movement and dialogue in large-inventory scenes.

## Expected behaviour

Within one read-only quest reading (the scope opened by `withReading`, including when nested), the quest system shares work across all quests and objectives:

- **Carried items** for a given holder are computed once per reading. Frozen items are still excluded, and the held item is still included.
- **Item views** are built at most once per item per reading, and reused by selector matching, whether a carry count or another selector check asks for them.
- **Type pre-filter**: when a carry selector names a `type`, items whose type is not that type or a subtype of it are rejected without building a view. Such items (e.g. coins when counting raw meat) must never have a view built. Selectors without a `type` still check every carried item.
- **Counts** are memoized per holder within a reading:
  - for selector-based carries, by selector object identity (the same selector object asked twice reads and evaluates once, including a result of zero);
  - for alias-based carries, by the resolved alias target id, so two quests whose alias names resolve to different things do not share a count, and different holders do not share a count.
- Results remain exactly as correct as without caching: counts reflect the world state at the time of each separate snapshot or reading. A change between two snapshots (status cleared, property changed, item transformed, moved to another holder, destroyed, added) must show up in the second one, with the changed item viewed again and unchanged items not necessarily re-viewed beyond the rules above.
- **Cache lifetime**: all cached data (quest list, carried lists, views, counts) is discarded when the outermost reading ends, whether normally or by an exception. A nested reading shares the outer reading's caches and does not clear them when it ends. After a throw, the next reading must see the current world.
- Outside any reading, behaviour is unchanged and nothing is cached.

Concrete case: with a holder carrying 1,024 coins, extra coins, and a few raw meats and eggs (one frozen of each), snapshotting the real "rescue" and "stew" quests plus a test quest with several carry objectives (a type-plus-tags/status/props selector, a plain type selector, and an alias) gives correct have/need figures, builds each eligible meat and egg view exactly once per snapshot, and builds no view for any coin or frozen item.

## Requirements

- Carry counting (selector and alias forms) returns the same numbers as before, including 0 when no holder is given.
- Carried list, item views, and counts are reused within a single reading as described above, and keyed so that different holders, different selector objects, and different resolved alias targets never share a result.
- Items whose type cannot satisfy a selector's `type` are skipped before any view is built; subtype matching is respected.
- Caches are per outermost reading, are shared by nested readings, and are cleared on normal exit and on throw.
- Frozen items are never counted.
- No caching occurs outside a reading.

## Interface

None. (The existing `Quests.withReading` and `Quests.holds` are used as they are; no new public names.)

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
