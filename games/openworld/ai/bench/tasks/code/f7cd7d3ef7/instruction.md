# Research: a craftsperson may propose a new kind of thing, and a variant is drawn as itself

## What is wanted

Today a research conversation with a craftsperson can only end in a **variant**: another make of a craft the game already has, with a prototype and the player's own materials. Two things are missing.

1. **A new kind.** When no prototype fits (a jam, a straw hat, a lantern), the craftsperson should be able to propose a new kind of thing, described in words. The service designs it as an author's new thing is designed (family, numbers, makeup, station, a 16x16 picture) from what the player carries and the stations within reach. The engine must hold such a design to what its family already has, so the game never offers something it then refuses.
2. **A variant's icon.** A variant should get its own picture, not just its prototype's. The page sends the prototypes' icons as pixel grids, and the variant's icon is its prototype's icon edited (an iron axe is the axe in iron's colours). If no prototype icon is available, it is drawn anew.

Two smaller faults need fixing in the same area:

- A variant whose first ingredient gives no material (berries in an axe) should be refused with a clear reason before anything is tried.
- A thing crafted when the bag has no room is set down at the player's feet. The trial and the real craft currently count that as "not made" and wrongly undo it.

## Expected behaviour

**A design is one of two shapes.**
- Variant: `{ name, prototype, ingredients }`, with an optional `kind: 'variant'` and an optional `art`. A design with no `kind` is a variant, as before.
- New kind: `{ kind: 'new', name, idea, type? }`. `idea` is one sentence. `type` is the designed kind, filled in by the service. It carries an id, a name, tags, props, makeup, a station and optionally an art.

**Reading a reply.**
- A new kind with a missing or empty `idea` is refused. A `type` is optional; when present it is checked for shape (an `item/…` id with at least two segments, scalar props, makeup from the player's materials, a station that is `hands` or one on offer, a name).
- Any `art` (on a variant, a new kind's type, or an icon) must be a valid 16x16 grid with a palette. A bad picture is refused with an error that mentions "picture".
- An unknown `kind` is refused.

**Reading a request.** The catalogue may also carry `stations` (a list of strings) and `icons` (a map from prototype id to pixel art). Icons for ids that are not among the offered prototypes are dropped silently; an invalid icon is refused ("picture"). `researchCatalogue` lists `hands` plus the stations near the player.

**The service.**
- For a new kind, it designs the thing from the idea, using the player's materials and the stations on offer other than hands. It returns the design with `type` filled in. If no usable design comes out, it fails with the diagnostics.
- For a variant, it asks for the prototype's icon edited (when the page supplied one for that prototype) toward the new material. Failing to draw leaves the variant with no art of its own and is not an error.
- The craftsperson's instructions let it decide between the two and say that a new kind must sit among its sort and promise no powers. A variant's first ingredient must be a material, never a food.
- The page answers a request from the worker for the icons of named kinds, and the wait for a reply is longer (240 s), since a new kind is designed and drawn before the reply.

**A new kind is held to its family** (`trialResearch` / `researchPatch`):
- Its parent must be a family a craftsperson makes: tool, weapon, armor, clothing, food, potion, vessel, light or misc, and an existing type. A key, relic, document or valuable family is refused with code `refused`.
- Its kin are the family's ordinary things made by the content: not legendary (`quality:legendary`), no relic prop, and not earlier researched additions.
- Its worth is the sum of its makeup's prices. If no kin is worth no more than that, it is refused with code `cheap`.
- Each prop it names that kin do not have is refused (`refused`) (e.g. flight on a food). `material` is exempt. A numeric prop is capped at the highest value of that prop among kin worth no more than its cost. Two sticks then give no dragon-slaying blade, and a legend's numbers are out of reach however much goes in.
- Tags it names that no kin has are dropped. A relic prop (`relic`) counts as a prop kin lack and is refused (the message mentions "relic"). A new thing may have no more `tool:` tags than the most any one kin has.
- Its `value` is at most its cost: `min(stated value or cost, cost)`. A stated value of 999 yields the cost of its makeup.
- Its art, makeup, station (default hands), name and `researched: true` are kept.
- The invention id is `<parent>/invention_<token>` with `-` in the token turned into `_` (jam family `item/food`, token `jam-1` gives `item/food/invention_jam_1`). For a variant it is `<prototype>/invention_<token>` as before.

**A variant** now needs a material: the first ingredient's `material` prop, or the prototype's. If neither has one it is refused with code `material`, before any trial. A variant keeps its own `art`, if any.

**Made at one's feet.** A crafted result counts as made if the bag holds one, or an entity of that type exists in the world, in both the trial on the copy and the real craft.

## Requirements

- `ResearchDesign` is the union of variant and new-kind designs; a design without `kind` reads as a variant.
- New refusal code `material` in `ResearchProblemCode`.
- The new-kind bounds above are enforced by the engine regardless of what the service produced.
- A refused new kind leaves no learned type in the library.
- Reading a research request accepts `stations` and `icons`; unknown icon prototypes are dropped; invalid icons are refused.
- A variant's own art survives the trial and ends on its type.
- A thing found at the feet after a craft with a full bag counts as made.
- Research requests carry stations and prototype icons from the page, and wait up to 240 s.

## Interface

In `@openworld/engine`:

- `inventionId(design: ResearchDesign, token: string): string`. The id a proposal's kind takes: `<parent>/invention_<token with - as _>`. Parent is the prototype for a variant, or the new kind's type id minus its last segment for a new kind (`item/misc/x` when it has no type yet).
- `type VariantDesign = { kind?: 'variant'; name: Text; prototype: string; ingredients: Ingredient[]; art?: PixelArt }`
- `type NewDesign = { kind: 'new'; name: Text; idea: string; type?: TypeDef }`
- `type Ingredient = { type: string; count: number }`
- `type ResearchDesign = VariantDesign | NewDesign`
- `ResearchCatalogue` gains optional `stations?: string[]` and `icons?: Record<string, PixelArt>`.
- `ResearchProblemCode` gains `'material'`.

`readResearchRequest` and `readResearchReply` keep their signatures; they accept and validate the new fields as described above. `trialResearch` and `researchCatalogue` also keep their signatures.

Elsewhere (the prompt, the service, the page, the protocol), the supporting pieces are an `artEditUser` prompt for editing an icon, a `researchIcons` message pair between page and worker, and a `pixelArtOf` helper in the research panel. The behaviour above is what matters; none of them is needed to exercise it.

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
