# Give the occasional monster a fierce variant

After a few encounters I know exactly what to expect from every wolf. I'd like the occasional one to be noticeably fiercer.

## What is wanted

Every wolf of a kind is currently the same wolf. About one in twelve minor monsters should instead be *fierce*, in the manner of Diablo's champions, Ark's alphas and Monster Hunter's tempered monsters. A fierce monster has:

- three times the health, and so three times the experience for felling it;
- half again the attack (×1.5);
- three times the chance of dropping its own piece of gear;
- a name of its own, "fierce wolf" / 凶悍的狼, built from the kind's name;
- a `fierce` status, which the runtime draws tinted red and 1.3 times larger.

It keeps its kind's kit, temper and materials. Elites and bosses are never fierce.

This applies in two ways:

1. **Monsters that come by themselves** (appearances, including the night walkers) may arrive fierce, by a chance the appearance carries.
2. **Minor monsters placed by the demo world's map builders** are made fierce at build time, at about the same rate.

## Expected behaviour

**Engine, a monster that comes by itself.** An appearance may carry a `rare` definition: a chance, an optional name with `{name}` standing for the kind's name in each language, optional multipliers on numeric props, and optional extra statuses.
- At chance 1, a wolf appears named "fierce wolf" (en) / "凶悍的狼" (zh), with the `fierce` status. Its `maxHp`, `hp`, `atk` and `trophyChance` are the base values × 3, × 3, × 1.5 and × 3. Base values are the kind's own props, or the map's levelled props for that kind where the map has them. Integer props stay integers (rounded); non-integer props are multiplied exactly.
- At chance 0, the wolf is plain: no `fierce` status, no name of its own, unmodified stats.
- The rarity roll is drawn only for an appearance that has `rare`. Every other appearance must draw exactly the same random numbers as before, so existing seeded behaviour does not shift.
- Props that are absent or non-numeric in the base are not multiplied.

**Content.** A `FIERCE` definition exists: chance 1/12; multipliers hp ×3, maxHp ×3, atk ×1.5, trophyChance ×3; name `fierce {name}` / `凶悍的{name}`; statuses `['fierce']`. A `fierce` status is registered in the ontology. The night walkers' appearance in the ontology carries `FIERCE`.

**Demo world (tools).** After the maps are built and their kept ids applied, a step run over every map builder:
- gives `FIERCE` to every appearance whose kinds are all minor monsters (a minor monster is one with a creature role that is not `elite`). Appearances with any other kind, such as non-creatures, get no `rare`;
- makes about one in twelve placed minor monsters (on a tile) fierce, chosen deterministically by a hash of map id, kind and cell, so that no other random draw in map-making moves. The chosen entity gets the multiplied props, the fierce name in both languages, and the `fierce` status (permanent);
- never touches an entity whose id an older save knows (`quest/kept-ids.json`), so such a save sees it unchanged.

Across the whole built world, the fraction of placed minor monsters that are fierce is between 4% and 14%. Each fierce one has its level's health × 3, attack × 1.5 and trophy chance × 3, and a name starting "fierce " (en) and "凶悍的" (zh).

**Runtime.** A creature with the `fierce` status is tinted reddish and its view scaled to 1.3.

**Docs and schemas.** Add a section to `docs/creatures.md` (§23) and update the monster and status wiki pages in zh and en; regenerate the JSON schemas so `AppearDef` has `rare` and `RareDef` is defined.

## Requirements

- `AppearDef` accepts an optional `rare`; the shape of a rare definition is exported as a type.
- A rare appearance rolls its chance only if `rare` is defined; appearances without it consume no extra random numbers.
- Multipliers apply over the map's levelled numbers where the map has them for that kind, otherwise over the kind's own.
- The resulting name is a bilingual text with `{name}` replaced by the kind's name per language; if the kind has no name, a name derived from its type id is used.
- The status list applied on appearance includes the appearance's own statuses plus the rare's.
- `FIERCE` and the fierce status are exported from the content package, and the status is included in the built ontology's statuses.
- The demo step skips anything in the kept-ids list for its map, never makes elites or bosses fierce, and never uses the shared random generator for its choice.
- Every minor-monster appearance in the demo maps carries exactly `FIERCE`; no appearance of non-creature kinds does.
- The world build runs the step over all builders after kept ids are applied.
- Schemas are regenerated; the docs and wiki are updated.

## Interface

- `rarify(rare: RareDef, kind: Text, props: Record<string, PropValue | undefined>): { name?: Text; props: Record<string, number> }` — in `packages/engine/src/appear.ts`, exported from `@openworld/engine`. Builds the rare's name (with `{name}` filled from `kind`, per language) and the multiplied numeric props (only those the rare's `mul` names and which are numbers in `props`).
- `appear(eng, def)` — already exists in the engine and is used directly with an `AppearDef` carrying `rare`; it must honour it as described.
- `interface RareDef { chance: number; name?: Text; mul?: Record<string, number>; statuses?: string[] }` — in `packages/engine/src/types.ts`, exported from `@openworld/engine`.
- `AppearDef.rare?: RareDef` — new optional field in `packages/engine/src/types.ts`.
- `FIERCE: RareDef` — in `games/openworld/content/src/levels.ts`, exported from `@openworld-game/content`.
- `FIERCE_STATUS: StatusDef` (id `fierce`, name `{ en: 'fierce', zh: '凶悍' }`) — in the same file, exported likewise.
- `fierce(m: MapBuilder, kept?: [string, string, string][]): void` — in `games/openworld/tools/src/demo/kit.ts`; `kept` defaults to `[]` and holds `[id, …, …]` entries whose ids are skipped.
- `ONTO` — `OntologyIndex` of the content's ontology, newly exported from `games/openworld/tools/src/demo/builder.ts`.
- Built ontology: the `appear` entry tagged `nightborn` has `rare: FIERCE`, and `statuses` has a `fierce` entry.

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
