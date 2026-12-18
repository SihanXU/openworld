# Count stacks correctly and fix equipment and guard reactions

A stack should take one storage slot. I also need to equip what I've drawn and see guards and residents respond properly when trouble starts.

## What is wrong

Several related problems in the engine and the openworld game content:

1. **Container capacity counts things, not slots.** A chest with capacity 12 refuses a thirteenth item even when all twelve already inside are the same kind (e.g. twelve identical stones). The bag already groups items into stacks by identity (type, name, tags, statuses), but containers do not use that grouping. Chest panel cells, the "n / capacity" readout, and the click-to-transfer of a displayed slot do not agree with what the capacity rule considers full. Stacks should be limited to 999 items per slot, so the 1000th item of a kind takes a second slot.

2. **Equipping a drawn weapon strikes the wearer.** While a character is in the drawn (fighting) stance, wearing or taking off a weapon from the bag (use of the weapon on oneself without an explicit attack) is treated as a blow on oneself instead of equipment handling. This applies to blades, polearms, blunt weapons and wands/staves.

3. **Guards do not resume arrests after combat.** After a player assaults a villager, a guard who stops fighting (the player puts their weapon away) is pulled away by witnesses' fear and never resumes the arrest. Also, the guard's "resist" option during an arrest does not put the player into a fighting stance, so choosing to resist does not actually start a fight when no weapon is drawn.

4. **NPC retaliation is treated as a new assault.** When an NPC strikes back at an attacker (because it was struck or called for help), that response is itself reported as a fresh violent deed. Witnesses then recruit everyone against the defenders, producing village infighting and bounties against the wrong people (e.g. Bram, who answers a cry for help, ends up hostile to Fennick, the victim).

## Expected behaviour

**Containers**
- A container's capacity is measured in slots. Things of one kind (same type, name, tags, statuses) share a slot, up to 999 per slot. Props such as durability do not split stacks.
- A chest of capacity 12 holding twelve stones of one kind still accepts another stone, and also accepts any other item kind (it takes only one slot).
- A chest holding twelve different kinds refuses a thirteenth, different kind ("It is full."); the item stays in hand. It still accepts one more of a kind it already holds.
- Same type under a different name (e.g. a herb named "Dawnbloom" vs. a plain herb) is a different kind/slot.
- 999 of one kind is one slot; 1000 is two. A chest of capacity 1 holding 999 of a kind refuses one more of it.
- Instance tags count towards stack identity as they do in the bag, even when the same tag is also inherited from the type.
- The chest panel's header shows slots used (not things) over capacity, and its cells are one per slot, using the same grouping. Its refresh must also notice capacity changes and the stack identity of its contents.
- Clicking a displayed chest slot with "all" moves only the items in that slot (e.g. with 1000 identical stones, clicking the second slot moves exactly one; clicking the first moves 999 and leaves one). Without "all", it moves one item from that slot. If the clicked item has just been moved, fall back to the first remaining slot of its kind.
- The frame's item info carries the entity's real bag stack identity, so it matches the bag's key even when a custom name equals the default display name.

**Weapons**
- With a weapon drawn, using a weapon on oneself without `attack: true` goes through equipment handling (wear / take off) for swords, staves/wands, spears and maces: HP unchanged, the `wear:weapon` prop set then cleared, and no strike event. An explicit attack still strikes.

**Village combat**
- After assaulting an NPC (victim Fennick or Holt), when the player puts the weapon away, Holt eventually arrests them and offers pay / jail / resist. A player who keeps the weapon drawn is continued to be fought, not arrested.
- Choosing "resist" puts the player into the fighting stance, and Holt then strikes them.
- Paying or going to jail clears the assault bounty; jail sets the jailed status; Holt is then no longer hostile.
- A cry for help makes Bram hostile to the attacker only; Bram never targets Fennick, and no bounty accrues to Fennick, Holt or Bram; the player's bounty is positive.
- An NPC attacking another without provocation (not yet its foe) is still charged: Bram striking Fennick gets a bounty of 40, and the player none.

## Requirements

- Add a `count` condition option to count slots rather than things, and an option to count as if one more of a given role's thing were included, so the receive rule can ask "does this one still fit". The "adding" option is only valid together with the slots option; patch validation reports an error otherwise, and it must name a valid role.
- Containers' receive-store rule uses that slot count against the container's capacity: refuses with "It is full." when the count with the new item would exceed capacity; otherwise stores it.
- One shared definition of stack identity (type, name, tags, statuses; not props) used by the bag, the rules, item snapshots, and the chest panel.
- A shared slot limit constant of 999 items per slot, exported from the engine.
- Weapon-use rules for blade, polearm, generic weapon and spell treat a non-attack use on oneself as equipment handling while drawn.
- Guard "resist" sends the player a notification that makes them take the drawn stance, in addition to making the guard a foe.
- A guard that has stopped fighting pursues the arrest before fear-driven avoidance; a guard that keeps watch calms down without waiting out the calm timer.
- A violent deed by an NPC against someone already among its explicit foes is not recorded as a new deed.
- Regenerate the format JSON schemas for the new `count` fields.
- Existing storage behaviours stay intact (a chest of twelve distinct kinds still refuses a thirteenth; taking any chosen item still works).

## Interface

All exported from the engine package (`@openworld/engine`) via `packages/engine/src/stacks.ts`, re-exported from the package index:

- `STACK_MAX: number` — `999`; how many of one kind fit one container slot.
- `interface StackShape` — what a stack key is read from: `{ type: string; stackKey?: string; name?: unknown; entity?: { name?: unknown }; tags?: readonly string[] | ReadonlySet<string> | Record<string, unknown>; statuses?: readonly string[] | ReadonlySet<string> | Record<string, unknown> }`. If `stackKey` is present it is returned as the key.
- `stackKey(e: StackShape): string` — the shared stack identity of an entity, a view of one, or a frame's item info (type, name, sorted tags, sorted statuses).
- `splitStacks<T extends StackShape>(items: Iterable<T>): T[][]` — groups items by stack key, in first-seen order, splitting any group larger than `STACK_MAX` into consecutive chunks of at most `STACK_MAX`; one chunk per slot.
- `slotsOf(keys: Iterable<string>): number` — the slots a list of stack keys occupies: one per distinct key, plus one more for each additional `STACK_MAX` of the same key.

Other new names:

- `ItemInfo.stackKey?: string` (in `packages/engine/src/snapshot.ts`) — the entity's bag stack identity as given by `Controls.key`, filled in by `itemInfo`.
- `Cond` `count` form gains `stacks?: boolean` (count slots instead of things) and `adding?: RoleName` (count as if one more of that role's thing were among them; requires `stacks`) — in `packages/engine/src/types.ts`; documented in the mod spec and validated by `validatePatch`.
- `countAt(v, where, match, world, opts?: { stacks?: boolean; adding?: View })` — new optional fifth parameter in `packages/engine/src/rules.ts`.
- A new `notify` message `what: 'resist'` sent to the player by the guard, which puts them in the drawn stance (handled in the person-news tree in `games/openworld/content/src/social.ts`).

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
