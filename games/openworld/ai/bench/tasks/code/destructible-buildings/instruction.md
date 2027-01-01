# Show broken walls and treat a break-in as a crime

I can knock out part of a house and still see the whole building standing. Make the picture match the remaining walls, use the materials it shows and count a break-in as a crime.

## What is wrong

A house on the map is one stamped picture that the game state never reaches. When a wall of it is broken (with an axe, a pick), the world opens a way in but the house is still drawn whole. Several related things are also off:

- Buildings' walls are only stone or wood. Tents, straw huts and igloos have no wall material of their own, so they are stone or wood in the rules, whatever their picture shows.
- When a wall beside a house's door is broken, the ground under it can come out as a second door rather than the street.
- Breaking into a house is not a deed against the household that lives there. Nobody owns the shell of a house, only the rooms behind its door.
- A deed names a thing it destroyed only while that thing still exists; a broken wall is gone, so the witness cannot say what was broken.
- After a wall is broken, the owner comes asking for it back, though the wall cannot be handed over.
- Fire turns every burning wall into a black wooden wall, including canvas and thatch.

## Expected behaviour

**Walls of what buildings are made of**
- New wall terrains exist: `canvaswall` (canvas/cloth, flammable), `thatchwall` (thatch/plant, flammable), `snowwall` (packed snow/ice, not flammable). Each is solid, has durability, and breaks into its own makeup (half of each kind, as other walls do):
  - canvas wall: 2 cloth + 1 stick
  - thatch wall: 3 grass + 2 sticks
  - snow-block wall: 3 snowballs
- Tents and the smithy use canvas, the straw hut uses thatch, igloos use snow, and the timber buildings (wooden house, cabin, shop, store, teahouse, inn, longhouse) use wood. Plaster/stone buildings stay stone.
- Canvas and thatch walls break with an axe in a reasonable number of blows (fewer than ~20); snow needs a pickaxe; stone needs a pickaxe (an axe barely marks it); a wooden wall gives to an axe in fewer than ~12 blows.
- Fire: a burning wooden wall that burns out stands black (burnt wall); a burning canvas or thatch wall becomes ash instead.
- The terrain characters for the map files can name the three new walls.

**The ground under a broken wall**
- A broken wall leaves the ground of the street, never the door (or stairs) next to it. A cell tagged `door` or `stairs` is never taken as the ground under a filled cell.

**The picture as pieces**
- Each prefab is cut into one piece per cell. Each solid cell (`#`) of a non-ground prefab whose map-file terrain is solid is bound to that wall. The door, drawn-and-free cells, empty cells, and ground-laid pictures (like a pool) are not bound; they are always drawn whole.
- A bound piece shows its wall as the frame tells it:
  - whole when the wall is intact (or the frame says nothing about the cell);
  - cracked in three stages by thirds of durability (full → none; ≥2/3 left → 1; ≥1/3 → 2; less → 3);
  - darkened when the wall's terrain has become a burnt one;
  - gone (a hole, with the shade of the eave over the ground) when the cell's terrain is no longer solid.
- Whole, a building is drawn at its last solid row. Once any piece is gone it is drawn row by row, so someone standing in the hole is behind rows to the south and in front of rows to the north. Ground-laid pictures stay at the ground depth.
- Room frames and built walls bind and crack the same way.
- A damage sheet (four frames: three crack stages, then the eave's shade) is available to the catalogue.

**Ownership and crime**
- A stamped building whose door leads into an owned room has an owned shell: every run of solid cells in each row has a region owned by the same owner as the room. The door is never in it, nor cells drawn with nothing. Buildings with no owned room behind their door get nothing. This applies to the Ford's maps and to the backdrop's.
- Breaking a wall of an owned shell is vandalism against the household, judged by whoever saw it. A wall nobody owns is no one's business.
- A witness's memory of the deed names the destroyed thing (en/zh) from the destroyed thing's record, e.g. "wooden wall" / "木墙", even though it no longer exists.
- An owner only asks back for what the doer still carries (in hand, bag, or nested containers). A broken wall or smashed chest is reported but not demanded back.

## Requirements

- Breaking a wall through the normal use action produces a hole in both the world and the frame's view of it; the rest of the house stands.
- Each blow lowers durability visibly in the frame (hp below maxHp).
- Walls broken leave only items from their makeup, half of each kind (rounded either way), never anything else.
- The three new terrains are usable in map data and in prefab definitions.
- Pieces are pure to compute, without a renderer.
- Firstlight's houses (e.g. the elder's timber house) are owned shells; the neighbour who sees the break records vandalism against the household, and does not then come demanding the wall back.
- Existing behaviour for floor/ground-laid prefabs and unowned buildings is unchanged.

## Interface

In `packages/engine/src/cells.ts`:
- `export const WAY_TAGS: string[]` — `['door', 'stairs']`; exported from `@openworld/engine`.

In `packages/runtime/src/render/pieces.ts` (new):
- `interface CellNow { terrain: string; hp?: number; maxHp?: number }`
- `interface TerrainFacts { solid(terrain: string): boolean; burnt(terrain: string): boolean }`
- `type PieceState = { gone: true } | { gone: false; crack: 0 | 1 | 2 | 3; burnt: boolean }`
- `interface PieceDef { x: number; y: number; i: number; j: number; bound?: string }` — cell on the map (`x`,`y`), place in the prefab grid (`i`,`j`), and the wall terrain it is bound to.
- `crackStage(hp: number | undefined, maxHp: number | undefined): 0 | 1 | 2 | 3`
- `piecesOf(p: PrefabDef, at: { x: number; y: number }, original: (x: number, y: number) => string, facts: TerrainFacts): PieceDef[]` — one piece per grid cell.
- `pieceState(piece: PieceDef, now: CellNow | undefined, facts: TerrainFacts): PieceState`
- `pieceDepth(p: PrefabDef, at: { y: number }, j: number, open: boolean): number`

In `games/openworld/tools/src/demo/shells.ts` (new):
- `interface ShellMap { id: string; stamps?: { key: string; x: number; y: number }[]; portals: Portal[]; regions?: Record<string, [number, number, number, number]>; regionProps?: Record<string, Record<string, PropValue>> }`
- `ownShells(maps: ShellMap[], prefabs: Record<string, PrefabDef>): number` — adds regions named `shell.<x>.<y>.<row>.<col>` with `owner` props; returns the number of buildings given a shell.

Content (`games/openworld/content/src/ontology.ts`):
- terrains `canvaswall`, `thatchwall`, `snowwall`, with map characters `Y`, `Z`, `S` in `TERRAIN_CHARS`.

Client (`games/openworld/client/src/catalog.ts`):
- catalogue terrain art entries `canvaswall`, `thatchwall`, `snowwall`; UI asset `wallDamage` (4 frames, 16×16), produced by `games/openworld/tools/src/art/damage.ts` as `Structures/damage.png`.

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
