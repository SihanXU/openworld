# Help me find all five First Seal shrines

I reached the Pilgrim's Road with First Seal active. None of the shrines has a marker and Lumi isn't pointing me toward them.

## What is wrong

In the main quest "First Seal" (第一印), the five shrine objectives ("Light the … shrine") all target the whole `pilgrimway` map. When the player is standing on that map, a whole-map target yields neither a marker nor a lead. So on the Pilgrim's Road, nothing shows where the dark shrines are, and Lumi, the fairy guide, leads nowhere. The separate guide quest for the shrines does show markers, but that is a different quest from the one being followed.

A second problem sits underneath. The wayside shrines' map is seldom loaded when the quest begins (the quest starts in Firstlight), so any alias naming a shrine would be left unfilled for an optional alias. Today, an alias that was never filled resolves to nothing for a quest already under way, even when the quest definition says the alias names one fixed thing. A quest not yet begun already reads such aliases as that fixed thing. As a result, saves made before this change, with a First Seal quest already under way, would not benefit from a fix to the quest content alone.

## Expected behaviour

Following First Seal while on the Pilgrim's Road (`pilgrimway`), with a save in which the shrine aliases were never filled (empty):

- Each of the five unlit shrines has a marker on its own shrine, at that shrine's position on `pilgrimway`.
- Lumi's lead points to the first unlit shrine, as a `thing` lead on `pilgrimway` at that shrine's position.
- After the first shrine is lit (its shrine fact set), only four shrine markers remain, and the lead moves on to the next shrine.
- When the player is on another map, such as the Pilgrims' Rest (`waystation`), the shrine objectives still give a way marker (arrow) leading onto the road.

Each shrine objective should therefore point at its own shrine first, and at the road as a whole second. The second target is what gives the way onto the road from elsewhere.

For alias resolution generally: an alias that was never filled in the quest's saved state (missing or empty) but whose definition names a single fixed thing (by id) resolves to that thing. An alias that was filled keeps its filled value. Aliases that name a place, or are not defined, are unchanged. The special `player` alias is unchanged.

## Requirements

- Each of the five First Seal shrine objectives targets its own shrine first (the shrine entity with id `way.shrine.<id>` for each wayside shrine), then the `pilgrimway` map as the fallback.
- The shrine aliases are optional, since their map is often not loaded when the quest begins.
- Alias resolution in the quest engine falls back to the quest definition's single fixed thing id when the stored alias is missing or empty. A stored non-empty value still takes priority.
- This works for a First Seal quest already under way in an existing save, whose shrine aliases were never filled or do not exist, with no migration step.
- Only the shrine objectives' markers and lead change. The other objectives of the quest keep their current targets.
- The existing guide quests, including the shrines' guide, keep working as before.

## Interface

None. The change adds no new names. It uses the existing quest definition, its shrine aliases named `shrine_<id>`, and the existing alias resolution in the quest engine.

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
