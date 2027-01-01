# The Most Holy Hall — the Nave

I want the nave to feel like a congregation could file in and take their seats. Give the rows of pews enough room for people to walk between them.

**The Most Holy Hall — the Nave** (map id `holyhall.nave`; kind `interior`, lit `indoor`, a `peaceful` zone, in the region The Holy City). The game connects it to The Most Holy Hall, The Confluence.

## Map file

Write `out/map.json` with two top-level fields.

- `map` contains `id`, `name`, `kind`, integer `width` and `height`, terrain `rows` and `portals: []`. Use one string per row, top to bottom, one character per tile. The game links exits automatically. Use a string or a bilingual object for the name. Optional fields are `zone` (peaceful or combat), `light` (outdoor, indoor or dark), `music` and `region`.
- `entities` is an array. Give each object a `type` from `objects.tsv` and a `place` with `on` set to `"tile"`, `map` set to this map's ID, and `x` and `y` counting from zero at the top left. You may include an ID and name but no custom state.

## What the map must have

- Size: 26 to 44 cells wide and 46 to 78 cells high, with at most 108 objects.
- At least 18 objects of type `fixture/furniture/pew` (pew): the type itself or any type under it.
- At least 6 objects of type `fixture/light/candles` (candles): the type itself or any type under it.
- At least 6 objects of type `fixture/sacred/rail` (altar rail): the type itself or any type under it.
- At least 4 objects of type `fixture/light/candelabrum` (candelabrum): the type itself or any type under it.
- At least 3 objects of type `fixture/container/chest` (chest): the type itself or any type under it.
- At least 176 cells of the terrain `lattice` (lattice tiles, the character `l`).
- At least 118 cells of the terrain `marble` (marble floor, the character `q`).
- At least 61 cells of the terrain `wall` (stone wall, the character `X`).

These are minimums (`brief.json` has the same numbers): the place should hold whatever else belongs in it.

## How it must be laid out

Each of the authors' 58 maps of this sort (`interior`) keeps these numbers, and so must yours.

- No single row and no single column of the map holds more than 68% of the objects.
- The largest square of open cells with no object on any of them has a side of at most 55% of the map's shorter side.
- Lay a grid of three columns and three rows of equal size over the whole map: objects stand in at least 3 of its 9 parts.
- The open cells are of at least 2 different terrains.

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
