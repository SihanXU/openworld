# A new kind of a thing the game crafts must be refused: it is a variant of that craft

## What is wrong

Research can propose a "new kind" of thing: a design placed under an existing family of the ontology. At present such a design is accepted even when its parent is a kind that the game's recipes already make from goods, for example a new kind placed under the dagger. The dagger is made at the anvil, with a hammer, a skill and an unlock. A new kind under it is made "by hand", with none of those. Proposing a new kind under a crafted thing is therefore a way around the craft.

The same gap exists in the AI service. When it checks a new-kind design before answering, it does not know which parents are crafted. A craftsperson can therefore offer a design the game then refuses at confirmation.

## Expected behaviour

- A new-kind design whose parent is a kind that some recipe makes from goods is refused. The refusal is a research problem with the code `refused`. Its message says the thing is made at its own craft and tells the player to make a variant of the parent. It must contain the text `made at its own craft`.
  - Example: a new kind with id `<dagger>/hand_dirk`, made of 2 steel bars, with station `hands`, is refused when the dagger is made at the anvil.
- Only a recipe made of goods counts. A recipe counts when it has at least one input and every input is a good (material, food or gem). A kind made only by a recipe that needs something else (for instance thornmark, the bought currency) does not count. A new kind under it stays allowed.
- The recipes considered are those the game offers, including any extra known recipes passed in, as research already uses them for variants.
- The existing refusals stay as they are: a parent that is not authored, a legendary or relic parent, and the other family bounds.
- A variant of the same parent, such as a steel dirk made as a variant of the dagger, still works as before.
- The AI service applies the same rule while it designs a new kind. The check uses the prototypes the service offers the craftsperson: a parent among them is refused. A craftsperson then does not offer a design that the game refuses.
- Callers that give no knowledge of crafted kinds behave as before: nothing is treated as crafted.

## Requirements

- Confirmation and trial crafting of a new-kind design refuse a parent that a goods-only recipe makes, with a `refused` research problem whose message contains `made at its own craft`.
- Kinds made only by recipes with non-goods inputs, or by no recipe, are not affected.
- The extra recipes passed to research are included when deciding what is crafted.
- The AI service's design check applies the same refusal, using the catalogue's offered prototypes as the crafted set, and reports the problem as it does for other design refusals.
- The new-kind check works without the new knowledge when none is supplied, with the same results as before.

## Interface

- `newKindIn` in `packages/engine/src/researchCraft.ts` gains an optional fifth parameter: `crafted: (type: string) => boolean`. It returns true for a kind the game's recipes make. It defaults to a function that returns false. The existing signature is otherwise unchanged:
  `newKindIn(onto: OntologyIndex, design: NewDesign, id: string, authored: (type: string) => boolean, crafted?: (type: string) => boolean): TypeDef`
- No other new names.

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
