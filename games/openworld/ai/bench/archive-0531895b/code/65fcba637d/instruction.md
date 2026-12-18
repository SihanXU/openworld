# Research: new kinds inherit nothing unbought, variants build on the game's own crafts, and the conversation drops the prototypes' icons

## What is wrong

Three problems in the "discuss a new invention" research feature.

1. **A new kind inherits its parent's numbers unchecked.** A new kind is placed under a parent type and inherits that parent's props. The design's own numbers are capped to what its makeup buys, but the inherited ones are not. Twenty logs offered as a child of the legendary sword Dragonsbane produce an item with Dragonsbane's power, level, relic and legend tag. Even under an ordinary parent such as a sword, a few cheap inputs yield the sword's full inherited power.

2. **Variants build on whatever the engine happens to hold.** The engine's recipe table holds a game recipe only after it has been crafted. A craftsperson's list of prototypes therefore depends on what the player has already made. An anvil's dagger is not offered until someone has crafted one. Recipes a shop sells for coin also count as crafts to build on, though they are not crafts from goods.

3. **The conversation model is sent the prototypes' icons.** The catalogue sent to the craftsperson's model includes the prototypes' pixel icons. That is kilobytes of data the conversation has no use for. Icons belong to the artist step that edits a variant's icon.

Also, the evaluation's world does not match a real smithy, and its cases record nothing of the model calls.

## Expected behaviour

**New kind parents.**
- A new kind whose parent is a legend (tagged `quality:legendary`), a relic (has a `relic` prop), or is not ordinary authored content, such as another invention, is refused with a `ResearchProblem` whose code is `refused`. The message says a new thing joins an ordinary family. For example, 20 logs as a child of `item/weapon/blade/dragonsbane` is refused, and nothing is consumed.
- A numeric prop the new kind inherits from its parent (other than `value`) is held to the highest value of that prop among its ordinary kin whose worth the makeup buys. This is the same bound the model's own numbers get. For example, a sword of 4 logs has a resolved power no higher than the best power among weapons worth no more than 4 logs, and strictly lower than the plain sword's power. Its resolved value stays no more than its inputs' cost.
- Numbers the design itself gives are capped as before.

**Game crafts.**
- The research catalogue and everything that prepares or trial-crafts a research recipe can be given the game's own recipes. Where none are given, behaviour is as before.
- When given, those recipes plus the engine's own are the ones a variant may build on. With the game's recipes, a dagger recipe at an anvil is offered as a prototype even if no dagger was ever crafted. Without them, it is not.
- A base recipe qualifies only if every one of its inputs is a good (a material, food or gem). A recipe paid for in coin, such as the shop's offers priced in thornmark, is not offered unless the same item is also made of goods.
- A variant of a game recipe trial-crafts to a real item. For example, a steel dirk from the dagger with 2 steel bars and 1 plank has material steel, and one is in the bag afterwards.
- The game worker passes its own recipes (the crafting panel's) at every point it calls these: the catalogue, the draft check and the confirmation.

**Conversation prompt.** The request body sent to the model for the conversation carries the catalogue without its `icons`. The reply is still checked against the full catalogue the caller gave.

**Evaluation.**
- The research eval's world is a smithy. It has a forge and anvil within reach, a smith's hammer and an axe in the bag, and the game's recipes passed through. Skills and unlocks are set from the game's recipes as well as the engine's.
- Each case records every model call: purpose, reasoning, duration, size sent, start of the system prompt, last message asked, and answer.
- The world builder is exported so it can be reused.

## Requirements

- A new kind under a legend, a relic or a non-authored parent is refused with code `refused` and the text "ordinary family", and the world is left unchanged.
- Inherited numeric props, other than `value`, are capped to the best among ordinary kin the makeup can buy, as the design's own are.
- `researchCatalogue`, `researchPatch` and `trialResearch` each take an optional collection of the game's recipes. With none given, their results are unchanged.
- A prototype is offered only from a recipe whose inputs are all materials, food or gems, drawn from the game's recipes together with the engine's.
- The worker passes the game's recipes (from `recipeById`) at the catalogue, the draft check and the confirmation.
- The conversation request to the model omits `icons` from the catalogue and still validates the reply against the full catalogue.
- The research eval uses the smithy world and records every model call per case.

## Interface

- `researchCatalogue(eng: Engine, known?: Iterable<Recipe>): ResearchCatalogue`, in `packages/engine/src/researchCraft.ts`. The second parameter is new.
- `researchPatch(eng: Engine, proposed: unknown, id: string, known?: Iterable<Recipe>): { patch: Patch; design: ResearchDesign }`, in the same file. The fourth parameter is new.
- `trialResearch(eng: Engine, port: ModPort, proposed: unknown, id: string, known?: Iterable<Recipe>): TypeDef`, in the same file. The fifth parameter is new.
- `researchWorld(): { eng: Engine; port: ModPort }`, now exported from `games/openworld/ai/src/live.ts`.
- `RECIPES` (the game's recipe list), used from `@openworld-game/content`. The tests import it from the content package's index.

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
