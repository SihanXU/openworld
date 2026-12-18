# Warn me before I gain evil

Some actions raise my evil score without warning. Give me a chance to back out before any of them go through.

## What is wanted

Today the controls only ask a question before some acts (a blow on a friendly person, a use or gift flagged for confirmation). Acts that weigh on the player's conscience — theft, pickpocketing, assault, murder, arson, vandalism, lockpicking — mostly go ahead without a word. A blow with the blade drawn never asks at all, and taking things out of someone else's chest from the chest panel is never asked.

Wanted: every act of the player that would lower their karma through their own conscience is foreseen and asked before it is made. The question names the deed and how much evil it would cost, shown in a red line under the question (for example: "This would be theft: evil +4." / 「这是偷窃：恶 +4。」). A "no" leaves the world exactly as it was; a "yes" makes the act.

## Expected behaviour

**What asks**
- A key press or a click on something (`Controls.run`) whose act would be a sin: taking another's bread (theft), and likewise lockpicking, arson, vandalism, assault, murder.
- The attack key along the facing (`Controls.strike`), including the sides of a sweep. This asks whenever the blow would be a sin, even with the blade drawn (it used to skip the question). A sweep that would harm several people asks once, with the deeds named once and the tolls added.
- The pockets panel's taking from a person (pickpocketing): `Controls.pocket(who, item, take)` asks first, and on yes makes the taking.
- The chest panel's taking from another's chest (theft): asked once per stack/transfer, with the tolls of each item added (e.g. three loaves at toll 4 each → toll 12, deed "theft" listed once). Putting into a chest is never asked.

**What doesn't ask**
- Things no one owns (a stone on the ground), creatures, and similar acts that are not deeds.
- A blow on someone who has made the player a foe (self-defence, not a sin).
- Acts that would not be made anyway: out of reach, a child's things.
- A held button: it never asks, and stops before the next swing that would be a sin. After the player answers a question, any key or button that was held when it came must not count as a fresh press (so it does not immediately ask again).
- Anything where the doer's own rules don't answer with a `conscience` effect.

**The toll**
- The toll is how far karma would actually fall, using the society's weighting (a quarter of the deed's weight, at least 1), clamped so karma never goes below −100; if karma is already at the floor there's no toll and no question.
- A blow, or a chain whose preview hurts, destroys or breaks the target, counts as harming the target by the act's power; a blow that would leave a person at no health counts as a kill.

**Example outcomes**
- Taking another's bread: a question with deed "theft", toll 4. No → bread stays, karma 0. Yes → bread taken, karma −4.
- Taking a no-one's stone: no question, stone taken.
- Drawn blade on a non-hostile person: question with deed "assault", toll > 0. No → their health and karma unchanged. Yes → health drops, karma drops. A repeat blow is again an assault and asks again. Once the target has the player as a foe, the blow is not a sin and is not asked.
- Pocket picked via the panel: question "pickpocketing"; item stays until yes.
- Chest of three of another's loaves, taken as a whole stack: one question, deed "theft", toll 12; on yes the supplied continuation runs.

## Requirements

- Add a foresight in the engine that, for a verb, actor, target and optional instrument/params, returns what the act would weigh (deeds and toll) or nothing, writing nothing and rolling nothing. It builds the doer's own "seen" event the same way the real act does (sharing that logic rather than duplicating it), asks the society for the deed and toll, and counts only when the doer's own rule answers with `conscience`.
- The society slot (module interface) gets a matching `guilt` hook; the default no-society returns nothing; the society module implements it with the same sin definition its `conscience` uses (so a violent deed against someone who is the doer's foe is none).
- Out-of-reach acts, and acts on protected things or protected holders' things (unless the actor is the protector), yield nothing.
- The blow's aiming logic is shared between the actual attack and the foresight.
- The player's question may carry a sin through the frame snapshot to the HUD, and a question may have no plan (a panel's act); on yes, the controls run what they kept for it.
- The HUD shows the deed(s) and toll under the question in the current language, and the question re-renders when the toll changes.
- The pending panel acts (pockets, chest) must resolve correctly through `answer(true)` / `answer(false)`; a no discards what was kept.
- Update the docs (npc-sandbox §2.2) and the wiki's 善恶与信念 page.

## Interface

- `Sin` (type, `packages/engine/src/types.ts`): `{ deeds: Text[]; toll: number }`.
- `WorldState.question` (`packages/engine/src/types.ts`): becomes `{ text: Text; plan?: Plan; sin?: Sin }`.
- `Frame.question` (`packages/engine/src/snapshot.ts`): becomes `{ text: Text; sin?: Sin }`.
- `Engine.guilt(verb: Verb, actorId: Id, target: Ref, opts?: { instrument?: Ref | null; params?: Record<string, PropValue> }): Sin | undefined` (`packages/engine/src/engine.ts`).
- `Engine.blowGuilt(a: Entity, chosen?: Ref): (Sin & { target: Ref }) | undefined` (`packages/engine/src/engine.ts`): what a blow along the facing, with its sweep's sides, would weigh; `target` is what the blow lands on.
- `Engine.preview(...)` result gains `harms: Id[]`.
- `Society.guilt(seen: GameEvent): { deed: Text; toll: number } | undefined` (`packages/engine/src/module.ts`).
- `Controls.pocket(who: Id, item: Id, take: boolean, confirmed?: boolean): void` (`packages/engine/src/controls.ts`): `confirmed` defaults to false.
- `Controls.asksBeforeTransfer(container: Id, from: 'chest' | 'bag', item: Id, all: boolean, go: () => void): boolean` (`packages/engine/src/controls.ts`): returns true when a question was asked (and `go` runs on a yes), false when nothing is asked (always false for `'bag'`).
- `joinSins(sins: (Sin | undefined)[]): Sin | undefined` (exported from `packages/engine/src/controls.ts`): deeds each once (by English text), tolls added; nothing when the total toll is 0.
- UI string `sinWarn` (`packages/runtime/src/ui/common.ts`): `['This would be {deed}: evil +{n}.', '这是{deed}：恶 +{n}。']`.

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
