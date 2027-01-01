# Abbey of the Thorn

I'd like to walk off the Pilgrim's Road into the old abbey grounds, wind past the gravestones and still have a way through the pines when the undead appear.

**Abbey of the Thorn** (map id `abbey`; kind `wild`, lit `outdoor`, a `combat` zone, in the region Frostfang Coast). The game connects it to The Chapter Hall, The Abbey Crypt, The Pilgrim's Road.

## Map file

Write `out/map.json` with two top-level fields.

- `map` contains `id`, `name`, `kind`, integer `width` and `height`, terrain `rows` and `portals: []`. Use one string per row, top to bottom, one character per tile. The game links exits automatically. Use a string or a bilingual object for the name. Optional fields are `zone` (peaceful or combat), `light` (outdoor, indoor or dark), `music` and `region`.
- `entities` is an array. Give each object a `type` from `objects.tsv` and a `place` with `on` set to `"tile"`, `map` set to this map's ID, and `x` and `y` counting from zero at the top left. You may include an ID and name but no custom state.

## What the map must have

- Size: 30 to 50 cells wide and 22 to 38 cells high, with at most 64 objects.
- At least 2 objects of type `fixture/sacred/gravestone` (gravestone): the type itself or any type under it.
- At least 1 object of type `fixture/nature/briar` (briar): the type itself or any type under it.
- At least 1 object of type `fixture/nature/tuft` (grass tuft): the type itself or any type under it.
- At least 1 object of type `actor/creature/undead` (undead): the type itself or any type under it.
- At least 1 object of type `fixture/remains/bones` (bones): the type itself or any type under it.
- At least 99 cells of the terrain `grass` (grass, the character `.`).
- At least 87 cells of the terrain `pine` (pine tree, the character `P`).
- At least 68 cells of the terrain `drygrass` (dry grass, the character `,`).

These are minimums (`brief.json` has the same numbers): the place should hold whatever else belongs in it.

## How it must be laid out

Each of the authors' 21 maps of this sort (`wild`) keeps these numbers, and so must yours.

- No single row and no single column of the map holds more than 35% of the objects.
- The largest square of open cells with no object on any of them has a side of at most 51% of the map's shorter side.
- Lay a grid of three columns and three rows of equal size over the whole map: objects stand in at least 6 of its 9 parts.

## Terrain and placement

Use one of these characters per tile. A terrain counts as open for layout even if an object blocks movement there.

```text
Open: 1=ow_plain, 2=ow_forest, 3=ow_hills, 5=ow_snow, 6=ow_road, 8=ow_steppe, 9=ow_badlands, .=grass, ,=drygrass, *=flowers, :=dirt, ==path, #=cobble, s=sand, n=snow, i=ice, b=bush, f=floor_wood, F=floor_stone, c=carpet, D=door, >=stairs_down, <=stairs_up, o=cave_floor, a=ash, A=ow_fields, C=ow_dust, E=ow_salt, G=ow_marsh, I=ow_deadwood, J=ow_highland, N=ow_city, Q=ow_bridge, u=stump, g=gravel, B=bridge, m=farmland, M=mud, h=spring, p=paving, w=flagstone, U=rampart, z=plaza, k=flags, l=lattice, q=marble, d=parquet, y=carpet_royal, j=runner, v=salt
Closed: 0=ow_sea, 4=ow_mountain, 7=ow_river, ~=water, W=deepwater, T=tree, P=pine, %=thornhedge, R=rock, X=wall, H=woodwall, r=roof, O=cave_wall, L=lava, t=charred_tree, K=burnt_wall, Y=canvaswall, Z=thatchwall, S=snowwall, V=void, e=flowerbed
```

Use `objects.tsv` for type IDs, blocking, footprints and reach. A footprint extends across the anchor cell (centred) and upwards. A reach of 1 includes diagonals and is the default. A reach of 0 requires standing on the object. For layout, cells outside the map count as closed. A doorway is open with closed cells on opposite sides. Count every entity when calculating shares. For the nine regions, use column `floor(3*x/width)` and row `floor(3*y/height)`.

## Play check

The player enters on the first walkable cell in reading order inside the outer ring. Walking up, down, left or right must reach a second cell and come within reach of every object. Solid terrain, blocking objects, creatures and people obstruct movement. If the map contains a bridge, the player must also reach every open interior cell and every bridge cell.

You can inspect the two maps in `examples/`. A same-size map fails as a copy if at least 90% of its terrain matches an example and at least half of that example's objects stay in the same cells. After the checks, a reviewer compares the plan with the hidden original. Give it a recognisable purpose, deliberate paths and clusters, sensible object placement and finished edges. Avoid stray cells and unused space.
