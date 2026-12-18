"""The Abbey Crypt (abbey.crypt) from the user's sheet and mock-up (2026-12-01): abbey-crypt/sheet.png, abbey-crypt/ref.png.
The first map of the crypts' kit (crypt_kit.py): its floor and walls are the kit's, laid by rule; its pictures are the
user's own, taken as painted at four pixels to the game's one (crypt_cut.py), as the chapels' were, and set where the
mock-up has them.

- The floor (catalog.ts `crypt_floor`, `crypt_aisle`; pilgrimage.ts lays them): the dark flags over the vault, the pale
  aisle four cells wide from the arch down to the stair, the thorns' ring set into it (`abcrypt_thorns`, a building
  drawn as ground); a rusted flag here and there (`abcrypt_rust`).
- The north wall (Buildings/AbbeyCryptWalls.png, the `abcrypt_shell`'s strips dressed): the user's bricks under a
  coping and over a plinth, each run either side of the arch in three bays between the user's pilasters, a prior's
  niche in each bay, a torch (the Scourging House's undercroft's, scourge-undercroft.py) on the first and third
  pilasters of the west run and the second and fourth of the east, as the mock-up hangs its lights; at its head the arch
  of thorns, its opening the dark of the way down to the priors' tomb (the row behind's strip).
- The pedestals (`abcrypt_pedestal`): four, standing on the vault's floor where the mock-up has them.
- The candles on the floor (catalog.ts the theme `abcrypt`): Firstlight's chapel's (firstlight-chapel.py).
- The keeper's fog in the arch (catalog.ts placedSprites): the fog's own picture, drawn taller, filling the opening.

Run it whenever the shell is drawn again (tools/src/art/arch/main.ts abcrypt_shell):

    python3 games/openworld/tools/src/art/abbey-crypt.py
"""
from __future__ import annotations

import json

import numpy as np
from PIL import Image
from scipy import ndimage

from crypt_cut import ART, K, T, sheet, taken
from crypt_kit import CEILING_FAR, GAME, LSW, Face, Shell, bays, brick_bank, column, floors, paste, rgb, rust_stone

SHEET = sheet(ART / 'abbey-crypt/sheet.png')
UNDER = sheet(ART / 'scourge-undercroft/sheet.png')
INDEX = GAME / 'client/src/abbey-crypt.json'
PIECES_OUT = 'Fixtures/AbbeyCrypt.png'

# ------------------------------------------------------------------------------------------------ the pictures
NICHE = taken(SHEET, (73, 153, 310, 513), 28)
ARCH = taken(SHEET, (420, 39, 806, 525), 62)
PEDESTAL = taken(SHEET, (967, 164, 1114, 520), 16)
COLUMN = taken(SHEET, (1304, 157, 1398, 520), 14)
THORNS = taken(SHEET, (43, 647, 344, 907), 32, specks=0.002)
TORCH = taken(UNDER, (529, 1052, 623, 1251), 8)
BRICKS, MORTAR = brick_bank(SHEET, (1181, 618, 1503, 942))


def opening(arch: np.ndarray) -> np.ndarray:
    """The arch's opening: the clear pixels reached from the middle of its foot, between its jambs."""
    clear = arch[..., 3] == 0
    lab, _ = ndimage.label(clear)
    w = clear.shape[1]
    foot = np.nonzero((~clear).any(1))[0].max()
    seed = lab[foot, w // 2]
    assert seed, 'the arch has no opening at its foot'
    o = lab == seed
    east = next(x for x in range(w // 2, w) if not clear[foot, x])
    west = next(x for x in range(w // 2, -1, -1) if not clear[foot, x])
    o[:, :west + 1] = False
    o[:, east:] = False
    return o


# ------------------------------------------------------------------------------------------------ the walls
shell = Shell('abcrypt_shell')
FOOT = 12 * T              # the floor's first row: the north face stands on it (game pixels)
FACE_L, FACE_R = 45, 400   # the face's span on the map, as the shell draws it
CEIL_TOP, FACE_TOP = 103, 117
COPE, PLINTH_H = 5, 6
MID = 14.0                 # the arch's middle (cells): the way down between its two cells (13, 14)

face = Face(shell, 11, FACE_L, FACE_R, CEIL_TOP, FACE_TOP, FOOT, BRICKS, MORTAR, COPE, PLINTH_H)
out, ox, oy, hang = face.out, face.ox, face.oy, face.hang

# (the end pilasters just inside the face's shorter end — it runs a little further west of the arch than east — and
# the runs mirrored about the arch)
END = min(MID - FACE_L / T, FACE_R / T - MID) - 0.45
west_posts, west_bays = bays(MID - END, 11.75, 3)
east_posts, east_bays = [2 * MID - p for p in west_posts][::-1], [2 * MID - b for b in west_bays][::-1]
pilaster = column(COLUMN, (FOOT - FACE_TOP - COPE) * K, cap=7 * K, base=6 * K)
for mid in west_posts + east_posts:
    hang(pilaster, mid, FOOT)
for mid in west_bays + east_bays:
    hang(NICHE, mid, FOOT - 3)
TORCHES = [west_posts[0], west_posts[2], east_posts[1], east_posts[3]]
TORCH_FOOT = FACE_TOP + 38
for mid in TORCHES:
    hang(TORCH, mid, TORCH_FOOT)
ax, ay = hang(ARCH, MID, FOOT)
o = opening(ARCH)
region = out[max(0, ay):ay + ARCH.shape[0], ax:ax + ARCH.shape[1]]
region[o[ARCH.shape[0] - region.shape[0]:]] = 0

# the keeper's fog in the arch (its two cells, 13 and 14 on row 11, catalog.ts placedSprites by their ids): the fog's
# own picture (Fixtures/Fog.png, a frame a cell) drawn twice as tall and kept to the arch's opening, which it fills — a
# little thicker than the fog elsewhere, so the dark behind does not show through
FOG = np.array(Image.open(LSW / 'Fixtures/Fog.png').convert('RGBA'))
MIST = np.array([255, 246, 222])
fogs = {}
for name, cell, frame in (('fog_w', 13, 0), ('fog_e', 14, 2)):
    f = FOG[:, frame * T:(frame + 1) * T]
    tall = np.array(Image.fromarray(f).resize((T * K, 2 * f.shape[0] * K), Image.NEAREST))
    h = tall.shape[0]
    # (the opening at this cell's pixels: the sprite's x, y on the map at K → the arch's own)
    yy, xx = np.mgrid[0:h, 0:T * K]
    my, mx = FOOT * K - h + yy, cell * T * K + xx
    py, px_ = my - (ay + oy), mx - (ax + ox)
    ok = (py >= 0) & (py < o.shape[0]) & (px_ >= 0) & (px_ < o.shape[1])
    m = np.zeros_like(ok)
    m[ok] = o[py[ok], px_[ok]]
    thin = m & (tall[..., 3] < 150)
    tall[thin, :3] = MIST
    tall[thin, 3] = 150
    tall[~m] = 0
    fogs[name] = tall

# the way down behind the arch (the row behind's strip): dark, a little lighter toward its foot
_, back = shell.strip(10)
t = np.linspace(0, 1, back.shape[0])[:, None, None]
back[..., :3] = (CEILING_FAR * (1 - t) + rgb('#3a3036') * t).round().astype(np.uint8)
back[..., 3] = 255
walls = shell.save('Buildings/AbbeyCryptWalls.png')

# ------------------------------------------------------------------------------------------------ the pieces' sheet
P = T * K
ped = np.zeros((3 * P, P, 4), np.uint8)
paste(ped, PEDESTAL, (P - PEDESTAL.shape[1]) // 2, 3 * P - 2 * K - PEDESTAL.shape[0])
thorns = np.zeros((2 * P, 2 * P, 4), np.uint8)
paste(thorns, THORNS, (2 * P - THORNS.shape[1]) // 2, (2 * P - THORNS.shape[0]) // 2)
rust = np.repeat(np.repeat(rust_stone(), K, 0), K, 1)
fh = fogs['fog_w'].shape[0]
sheet_ = np.zeros((max(3 * P, fh), 5 * P + 1, 4), np.uint8)
sheet_[:3 * P, :P] = ped
sheet_[:2 * P, P:3 * P] = thorns
sheet_[2 * P:3 * P, P:2 * P] = rust
sheet_[:fh, 3 * P:4 * P] = fogs['fog_w']
sheet_[:fh, 4 * P:5 * P] = fogs['fog_e']
Image.fromarray(sheet_).save(LSW / PIECES_OUT, optimize=True)
print('→', LSW / PIECES_OUT)

INDEX.write_text(json.dumps({
    'img': f'lsw/{PIECES_OUT}',
    'scale': 1 / K,
    # the keeper's fog in the arch's two cells (its foot its cell's); nothing (the priors' niches: their pictures the
    # wall's)
    'pieces': {
        'fog_w': {'x': 3 * P, 'y': 0, 'w': P, 'h': fh, 'ax': P / 2, 'ay': fh},
        'fog_e': {'x': 4 * P, 'y': 0, 'w': P, 'h': fh, 'ax': P / 2, 'ay': fh},
        'nothing': {'x': 5 * P, 'y': 0, 'w': 1, 'h': 1, 'ax': 0, 'ay': 1},
    },
    'fogs': {'fog_w': [13, 11], 'fog_e': [14, 11]},
    'floors': floors(),
    'walls': walls,
    'pedestal': {'img': f'lsw/{PIECES_OUT}', 'w': 1, 'd': 1, 'doors': [], 'pixelsPerTile': P, 'slices': [{'row': 0, 'col': 0, 'tw': 1, 'th': 3, 'x': 0, 'y': 0, 'grid': [' ', ' ', '#']}]},
    'thorns': {'img': f'lsw/{PIECES_OUT}', 'w': 2, 'd': 2, 'doors': [], 'ground': True, 'pixelsPerTile': P, 'slices': [{'row': 1, 'col': 0, 'tw': 2, 'th': 2, 'x': P, 'y': 0, 'grid': ['..', '..']}]},
    'rust': {'img': f'lsw/{PIECES_OUT}', 'w': 1, 'd': 1, 'doors': [], 'ground': True, 'pixelsPerTile': P, 'slices': [{'row': 0, 'col': 0, 'tw': 1, 'th': 1, 'x': P, 'y': 2 * P, 'grid': ['.']}]},
    # where the map's own things answer the wall's pictures (cells): the niches' wall cells, the torches' flames
    'niches': [[int(m), 11] for m in west_bays + east_bays],
    'torches': [[round(m, 3), round((TORCH_FOOT - TORCH.shape[0] / K * 0.8) / T, 3)] for m in TORCHES],
}, indent=1) + '\n')
print('→', INDEX)
