# Research: a prototype's icon is never stretched, and a craft's tools are told to the craftsperson and named when a trial lacks them

## What is wrong

Two faults showed up in the research feature (talking a new craftable item over with a craftsperson).

1. **A variant's icon comes back distorted.** The prototype's sprite is squeezed into a 16x16 grid before the icon artist sees it, whatever its proportions. A fishing spear (7x21) comes back looking like a hammer. The artist keeps the shape it is given, so the stretching has to stop.

2. **A trial fails with a vague message when a tool is missing.** A craft at the anvil needs a hammer to be carried. The craftsperson knows nothing about tools: not what each craft wants, not what the player carries. So they propose a recipe the player has the materials for but cannot make. The trial then fails with "short of materials, tools or the skill", which does not say what is missing.

## Expected behaviour

**Icon placement.** A function gives the placement of a sprite of width `w` and height `h` inside the 16x16 grid:
- A sprite that fits is centred as it is: `fitIcon(16, 16)` → `{x:0, y:0, w:16, h:16}`. `fitIcon(7, 14)` → `{x:4, y:1, w:7, h:14}`.
- A sprite larger than 16 on either side is scaled down whole, keeping its proportions, and then centred. `fitIcon(7, 21)` → `{x:5, y:0, w:5, h:16}`. `fitIcon(32, 16)` → `{x:0, y:4, w:16, h:8}`.
- A sprite with no usable size (zero or negative) falls back to the whole grid.
- The grid conversion of an icon uses this placement and never stretches.

**Tools in the catalogue.** The research catalogue gets two additions.
- A list of the tools the player carries, by tag (`tool:hammer` → `hammer`). Items held or in the bag count; frozen items do not. With no tool carried, the list is empty.
- The tools each craft wants, by tag, on the crafts the player can already make and on the prototypes' guidance. A craft with no tools has no such field.

For an anvil craft such as a steel dagger (station `anvil`, tool `hammer`), a player with no hammer gets `tools: []`, and the dagger's entries list `['hammer']`. A player carrying a smith's hammer gets `hammer` in the carried tools.

The request reader accepts and validates these fields. A tool tag is plain lowercase words (letters, digits, `_`, `-`, starting with a letter), at most 40 tags, de-duplicated. Anything else is an invalid catalogue.

**The craftsperson is told.** The game's description in the craftsperson's system prompt now:
- gives a line `Tools the player carries: <tags, or none>`, only when the catalogue carries the tools field;
- shows each prototype's and each make's station together with its tools, as `anvil, with hammer`, or `anvil, with hammer and tongs` for several;
- adds an instruction to the variant section: a craft that names a tool is made only with that tool carried. When the player carries none, the craftsperson tells them to bring one, and how to make one when they can.

**A trial names what it lacks.** When a trial fails because the player cannot craft it, the `needs` refusal also carries what is missing: goods (how many more of each), tools to carry (by tag), and a skill. A recipe's unlock by the story is not a lack. Nothing is consumed by a failed trial. With the player carrying a hammer, the same trial succeeds and makes one item. The missing record travels to the panel with the refusal.

**The panel says it.** For a `needs` refusal that carries something missing, the panel shows:
`You still need: 1 iron ingot, a hammer to carry. Once you have everything, we try again.`
and the Chinese equivalent. Goods come first, then tools, then the skill. A tool is named by the plainest item that carries its tag, preferring `item/tool/` kinds and the shortest id (a smith's hammer, not a warhammer), else the tag itself. When nothing is known to be missing (an empty record or none), no such line is shown and the general refusal line is used.

## Requirements

- A sprite is never stretched when it is turned into the 16x16 grid. Placement follows the rules above.
- The catalogue lists the tools the player carries and the tools each craft and prototype wants. These fields are optional and are omitted when empty for a craft.
- The request reader validates and keeps the new fields, and rejects malformed tags.
- The craftsperson's prompt carries the carried-tools line, tools beside stations, and the instruction to tell the player to bring a missing tool.
- A trial refused as `needs` carries the missing goods, tools and skill. It consumes nothing, and the same trial succeeds once the tool is carried.
- The refusal reaches the panel with its missing record, and the panel words it in English and Chinese.
- Existing behaviour is unchanged where no tools are involved.

## Interface

- `fitIcon(w: number, h: number): { x: number; y: number; w: number; h: number }`, exported from `packages/runtime/src/ui/research.ts`.
- `missingLine(m: ResearchMissing | undefined): string | undefined`, exported from `packages/runtime/src/ui/research.ts`. It returns `undefined` when nothing is missing.
- `interface ResearchMissing { needs?: { type: string; count: number }[]; tools?: string[]; skill?: string }`, in `packages/engine/src/researchCraft.ts`, exported from `@openworld/engine`.
- `ResearchProblem` gets a third constructor parameter and a field: `readonly missing?: ResearchMissing`.
- `ResearchCatalogue.tools?: string[]` (tags of the tools carried), in `packages/engine/src/research.ts`.
- `tools?: string[]` on each `ResearchCatalogue.makes` entry and on each `guidance.prototypes` entry.
- The `research` message from worker to page (`FromWorker`, in `packages/runtime/src/protocol.ts`) gets an optional `missing?: ResearchMissing`.

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
