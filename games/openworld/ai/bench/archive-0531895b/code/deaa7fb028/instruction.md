# Tell the craftsperson what the player already makes; let a light be a variant's base

## What is wrong

When a player asks a craftsperson (the research conversation) for something the game already lets them craft as it is, such as a torch, a bucket or a lantern, the craftsperson has no knowledge of the player's existing crafts. It invents a new kind of thing instead of saying how to make the existing one.

Two related gaps:

1. The research catalogue sent to the craftsperson lists prototypes, materials, stations and crafted kinds, but not what the player can already make (what goes into it, and where). Nothing tells the craftsperson that "a torch" is already a craft of a stick and grass at the hands.
2. Lights are not a family a variant may be based on. A torch of cloth in place of grass is a sensible variant of the torch, but `item/light/...` kinds are not accepted as variant prototypes. Also, when a new kind is refused because its parent is a craft of the game, the refusal always says "make a variant of it", even when research may not build a variant on that craft (it is locked for the player, or made of more than plain goods). That sends the designer somewhere it cannot go.

## Expected behaviour

- The catalogue gains a `makes` list: every thing the player can make right now, as the crafting panel offers it, each with the kind it makes, what it needs (type and count) and the station (`hands` when none is named).
  - Only crafts open to the player now are listed: the skill is held and the story unlock, if any, is reached.
  - Only ordinary crafts are listed: no purchase paid in coin (a needed currency excludes the craft), and no named set piece with its own props, tags or bonus. For example, the plain robe is not listed just because the Starweave Robe exists as a set piece; nothing needing a `thornmark` is listed.
  - Duplicate entries are listed once. The list holds at most 160 entries.
  - A player carrying sticks and grass gets `{ type: 'item/light/torch', needs: [stick ×1, grass ×1], station: 'hands' }`.
- The request reader accepts `makes` and validates it. An entry with a bad type, an empty or oversized `needs`, a count that is not a whole number from 1 to 999, a missing station, or unknown keys is rejected as an invalid research catalogue. A valid catalogue round-trips unchanged.
- `item/light/torch` is offered among the catalogue prototypes, so a variant of it can be proposed and trialled. A torch made of a stick and cloth is the torch's variant: it keeps the `fire-source` tag and one is made in the player's bag.
- A new kind whose parent is a craft the game makes, but which research may not build a variant on (for example a locked candle), is refused with a message saying it is the game's own craft and only the game makes it, so no new kind joins it. The message "make a variant of …" is kept only when that parent is a prototype that research may build on.
- The craftsperson's prompt tells it to look first at `catalogue.makes`. When the player asks for one of those as it is made, it returns no design and tells them they can make it already, of what and where. When they ask for another make of it, it proposes a variant if the thing is a prototype, and otherwise says it is made only as the game makes it, and how.
- The research eval's cases move to match: torch, bucket and lantern become cases of a new `known` group that expect no design and say what to use, and a cloth torch expects a variant.

## Requirements

- `researchCatalogue` includes `makes` as described, computed from the recipes known to it and the player's current state.
- `makes` never includes crafts that cost coin or other currency, crafts the player lacks the skill or unlock for, or set pieces.
- `readResearchRequest` accepts and validates `makes` as described and keeps it in the returned catalogue.
- Light kinds (`item/light/...`) are valid variant prototypes when the craft is otherwise ordinary and open to the player.
- The refusal for a new kind under a game craft depends on whether that craft is a prototype research can build on.
- The modder pipeline's check of a new kind applies the same distinction, using the request catalogue's prototypes.
- The craftsperson's prompt is updated as described. Nothing else about the agent's prompts changes.

## Interface

- `ResearchCatalogue.makes?: { type: string; needs: { type: string; count: number }[]; station: string }[]` in `packages/engine/src/research.ts`. It is optional, set by `researchCatalogue`, and accepted by `readResearchRequest`.
- `newKindIn(onto, design, id, authored, crafted?, offered?)` in `packages/engine/src/researchCraft.ts` gains a sixth optional parameter `offered: (type: string) => boolean`, defaulting to always true. It tells whether a variant of a game-crafted parent is offered. When it is false, the refusal says the kind is the game's own craft and that only the game makes it.
- `ResearchCase.group` in the AI live eval gains the value `'known'` (`games/openworld/ai/src/live.ts`).

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
