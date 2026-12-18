# Discuss inventions with craftspeople

I can ask a guard or even a child to research a new recipe. Keep that conversation for people who actually make things, including when I use a number key.

## What is wrong

The talk panel of every NPC that has a talk panel offers "Discuss a new invention…" (NPC recipe research) whenever the AI research interface is available. Research is meant to be a conversation with people who make things. Today a guard, a child, a villager or a beggar offers it just as the smith does. The worker also accepts a research request for any NPC the player is talking to and in reach, so the restriction cannot be only a hidden button.

The content has no way to say which kinds of people are craftspeople, so the decision has nowhere to live except in code. It should be data in the content, which the engine reads.

## Expected behaviour

- The content marks the kinds of people who make things with the tag `craftsperson`: the smith, the innkeeper and the herbalist. No other person kind carries it (guard, child, villager, beggar and the rest do not).
- A craftsperson's talk panel shows the "Discuss a new invention…" choice, in the position and with the labels it has now, when research is available. It is also reachable by its number key.
- The talk panel of anyone else does not show the choice, and its number key does nothing. The numbering of the remaining choices (including Goodbye) stays consistent with what is shown.
- The talk view the client receives says whether the person being talked to is a craftsperson, so the client needs no knowledge of roles.
- The worker refuses to start or continue research with an NPC that lacks the tag, even if a client sends the request. Existing conditions still apply (the talk is open with that person, no arrest, in reach, the player not busy).
- An arrested talk (a guard has stopped the player) still offers no research, as now.

## Requirements

- The tag is on the type definitions of the smith, innkeeper and herbalist roles in the game content, and on no other `actor/person/*` role (including the player and the trainer).
- Resolving those types through the ontology yields the `craftsperson` tag; other roles resolve without it.
- The talk panel's research choice requires the research capability, no arrest, and the craftsperson flag on the talk view.
- The talk view carries an optional flag, set only when the person has the tag (checked on the live entity, so inheritance through the type tree counts).
- The worker's research gate includes the tag check.
- Nothing else about research (prompts, pricing, trial crafting, saves) changes.

## Interface

- `CRAFTSPERSON` — a string constant equal to `'craftsperson'`, exported from the engine package (defined in `packages/engine/src/researchCraft.ts`, re-exported from `@openworld/engine`).
- `TalkView.crafts?: boolean` — new optional field on `TalkView` in `packages/engine/src/snapshot.ts`; `true` when the person being talked to is a craftsperson, absent otherwise.

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
