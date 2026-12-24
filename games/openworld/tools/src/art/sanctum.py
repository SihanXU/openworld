"""The Warden's Sanctum (sanctum, hollow.ts buildSanctum), the barrow's bottom, from the user's sheet and mock-up
(2026-12-05): sanctum/sheet.png (the knight in stone, his niche, the column, the vow's tomb, the wall's run and its
corner, the kerbs, the candles, the garland and the branch of thorns, the ring of thorns), sanctum/ref.png. In the
crypts' series' manner (holiest.py): the user's pictures taken as painted at four pixels to the game's one
(crypt_cut.py), on their own transparent ground; the flagstones, walls and pieces shared with the ossuary
(thorn_crypt.py).

- The crypt (`sanctum_crypt`, Buildings/Sanctum.png, drawn as ground over the whole map), read from the map's own cells
  (public/world/maps/sanctum.json): black beyond the walls; the floor great flagstones; the walls the user's run —
  where the floor lies south of them their face of coursed stone two cells high on its plinth, the thorns carved in it,
  and everywhere round the floor the row of capstones; the floor's kerb along them; the knights in their niches in the
  side bays, the two columns by the way in, the arch of the stair, the ring of thorns cut in the floor's middle.
- The things (Fixtures/Sanctum.png, the theme `sanctum`): the vow's tomb (the altar's look). The candles are the
  library's #02 and the braziers the map's own, larger (client/src/catalog.ts).

    python3 games/openworld/tools/src/art/sanctum.py      (after the map is made: gen:world)
"""
from __future__ import annotations

import json

import numpy as np
from PIL import Image

from crypt_cut import K
from crypt_kit import GAME, LSW
from thorn_crypt import BRANCH, GARLAND, KNIGHT, NICHE, P, PILLAR, PL, RING, TOMB, Crypt, at, pack, size

MAP = GAME / 'public/world/maps/sanctum.json'
INDEX = GAME / 'client/src/sanctum.json'
CRYPT_OUT = 'Buildings/Sanctum.png'
PIECES_OUT = 'Fixtures/Sanctum.png'
W, H = 24, 18
MID = 12.0

# ------------------------------------------------------------------------------------------------ the map's cells
rows = json.loads(MAP.read_text())['map']['rows']
floor = np.array([[c in 'F<' for c in r] for r in rows])
# (the columns stand on the floor; the knights' bays are stone, their niches in it)
for x in (9, 15):
    floor[5, x] = True
for x in (2, 3, 20, 21):
    for y in (8, 9, 10):
        floor[y, x] = False

cr = Crypt(W, H)
floor_px = cr.up(floor)
cr.flagstones(floor_px, floor_px)
cr.walls(floor_px)

# the thorns carved in the north faces either side of the stair, mirrored about the stair's middle (12.5, not the
# hall's): a garland over a panel, a branch on the face either side of the way in, in its cell and above its plinth
WAY = 12.5
for s in (-1, 1):
    mx = (lambda c: c) if s < 0 else (lambda c: 2 * WAY - c)
    g = size(GARLAND, 1.15 * P)
    g = g if s < 0 else g[:, ::-1]
    cr.paste(np.ascontiguousarray(g), *at(g, mx(8.0), 3.75))
    b = size(BRANCH, 0.55 * P)
    b = b if s < 0 else b[:, ::-1]
    cr.paste(np.ascontiguousarray(b), *at(b, mx(10.5), 5.0 - (PL.shape[0] + 4) / P))

# ------------------------------------------------------------------------------------------------ what stands in it
# the ring of thorns cut in the middle of the floor, its corners marked
ring = size(RING, 4.6 * P)
ring[..., 3] = (ring[..., 3] * 0.9).astype(np.uint8)
cr.decal(ring, MID, 8.85, 1.0)

# the columns by the way in
pil = size(PILLAR, 0.95 * P)
for cx in (9.5, 15.5):
    cr.paste(pil, *at(pil, cx, 5.92))

# the knights in their niches in the side bays, his shield on his left in both
niche = size(NICHE, 2.3 * P)
knight = size(KNIGHT, 2.6 * P * KNIGHT.shape[1] / KNIGHT.shape[0], 2.6 * P)
for cx in (3.0, 21.0):
    cr.paste(niche, *at(niche, cx + (0.1 if cx < MID else -0.1), 11.02))
    cr.paste(knight, *at(knight, cx + (0.12 if cx < MID else -0.08), 10.9))

# the arch over the stair up, the day's light in it from the ossuary above
cr.lit_arch(12.5, 2.02, 1.75)

Image.fromarray(cr.C).save(LSW / CRYPT_OUT, optimize=True)
print('→', LSW / CRYPT_OUT)

# ------------------------------------------------------------------------------------------------ the things
tomb = size(TOMB, 3.0 * P)
sheet_, pieces = pack({
    # the vow's tomb, three cells across, its cell the middle one; its foot a little below its row's
    'tomb': (tomb, tomb.shape[1] / 2, tomb.shape[0] - round(0.3 * P)),
})
Image.fromarray(sheet_).save(LSW / PIECES_OUT, optimize=True)
print('→', LSW / PIECES_OUT)

INDEX.write_text(json.dumps({
    'img': f'lsw/{PIECES_OUT}',
    'scale': 1 / K,
    'pieces': pieces,
    'crypt': {'img': f'lsw/{CRYPT_OUT}', 'w': W, 'd': H, 'doors': [], 'ground': True, 'pixelsPerTile': P,
              'slices': [{'row': H - 1, 'col': 0, 'tw': W, 'th': H, 'x': 0, 'y': 0, 'grid': ['.' * W] * H}]},
}, indent=1) + '\n')
print('→', INDEX)
