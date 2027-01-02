"""The Reliquary on the Isle of Bones (boneisle.reliquary, chapter4.ts buildReliquary), from the user's sheet and mock-up
(2026-12-02): boneisle-reliquary/sheet.png, boneisle-reliquary/ref.png. The third map of the crypts' kit (crypt_kit.py),
in the cold grey of the Fens' stone where the abbey's is warm: its walls the kit's, the user's bricks turned grey; its
pictures the user's own taken as painted at four pixels to the game's one (crypt_cut.py); its tall candelabra and its
candles the Most Holy Hall's (holyhall-nave.py), its wall candles the Priors' Tomb's (abbey-tomb.py).

- The head (the `fenreliq_shell`'s face over the apse, Buildings/ReliquaryWalls.png): the kit's wall; at its middle the
  pointed niche with the cloth hung in it, over the Shroud's glass; either side a skull niche over a bone niche.
- The runs either side: the kit's wall in two bays between pilasters, the frieze of crosses across each, a skull niche
  low in each bay, a candle on the wall by the middle pilaster.
- The floors (Tiles/CryptSlate.png, `crypt_slate`, `crypt_marble`): the nave's cold slate flags, the apse's white
  marble, veined, whole cells laid with no edge as the kit's flags are.
- The runner (`fenreliq_runner`, drawn as ground): the reliquary's violet, a vine along each edge and a cross down its
  middle every cell, in a channel of three stone steps that opens under the apse and closes in the door's passage.
- The things on the floor (Fixtures/Reliquary.png, by the map's theme and by id): the Shroud under glass on its altar,
  the effigies on the four sarcophagi, skulls and bones in the corners, the keepers' chest and two keepers lying where
  they fell.

Run it whenever the shell is drawn again (tools/src/art/arch/main.ts fenreliq_shell):

    python3 games/openworld/tools/src/art/boneisle-reliquary.py
"""
from __future__ import annotations

import json

import numpy as np
from PIL import Image
from scipy import ndimage

from crypt_cut import ART, K, T, sheet, taken
from crypt_kit import GAME, LSW, Face, Shell, brick_bank, column, ground_block, hsh, paste, rgb, stone_tile

OWN = sheet(ART / 'boneisle-reliquary/sheet.png')
CRYPT = sheet(ART / 'abbey-crypt/sheet.png')
INDEX = GAME / 'client/src/boneisle-reliquary.json'
PIECES_OUT = 'Fixtures/Reliquary.png'
WALLS_OUT = 'Buildings/ReliquaryWalls.png'
FLOORS_OUT = 'Tiles/CryptSlate.png'
MAP = GAME / 'public/world/maps/boneisle.reliquary.json'
P = T * K


def pack(name: str) -> tuple[np.ndarray, dict]:
    """A pack of the game's own pictures (client/src/<name>.json) and its pieces."""
    j = json.loads((GAME / f'client/src/{name}.json').read_text())
    return np.array(Image.open(LSW.parent / j['img']).convert('RGBA')), j['pieces']


def piece_of(name: str, piece: str, width: float) -> np.ndarray:
    """A piece of one of the game's packs (drawn at K already) made `width` game pixels wide."""
    img, pieces = pack(name)
    p = pieces[piece]
    return taken(img, (p['x'], p['y'], p['x'] + p['w'], p['y'] + p['h']), width)


# ------------------------------------------------------------------------------------------------ the pictures
# (sized and set as the mock-up has them: it is the map itself at 57 of its pixels to the cell)
SHROUD_ARCH = taken(OWN, (507, 31, 744, 412), 37)
SKULL_NICHE = taken(OWN, (823, 133, 1018, 385), 14.5)
SKULL_NICHE_RUN = taken(OWN, (823, 133, 1018, 385), 16)
BONE_NICHE = taken(OWN, (118, 514, 325, 754), 14.5)
COFFIN = taken(OWN, (44, 154, 455, 391), 54)
EFFIGY = taken(OWN, (493, 454, 675, 817), 17.5)
SKULLS = taken(OWN, (806, 563, 1016, 714), 16)
KEEPER_N = taken(OWN, (48, 881, 414, 1049), 30)
KEEPER_S = taken(OWN, (48, 881, 414, 1049), 36)
CHEST = taken(OWN, (476, 871, 699, 1059), 19)
PILLAR = taken(OWN, (872, 1109, 952, 1414), 7)
PILLAR_HEAD = taken(OWN, (872, 1109, 952, 1414), 5)
FRIEZE = taken(OWN, (40, 1232, 386, 1314), 27, height=6.5)
# the Most Holy Hall's candelabrum and candles; on the walls the Priors' Tomb's candle (abbey-tomb.py: the undercroft's)
CANDELABRUM = piece_of('holyhall-nave', 'candelabrum_w', 10)
CANDLES = piece_of('holyhall-nave', 'candles_w', 11)
UNDER = sheet(ART / 'scourge-undercroft/sheet.png')
SCONCE = taken(UNDER, (529, 1052, 623, 1251), 8)

# the user's bricks (the abbey crypt's sample) turned to the reliquary's grey: each brick's lightness laid on the
# mock-up's wall, as it varies from brick to brick and within one
BRICKS_WARM, _ = brick_bank(CRYPT, (1181, 618, 1503, 942))
WALL_TONES = [rgb('#665d6f'), rgb('#6f667a'), rgb('#776d81'), rgb('#7e7488'), rgb('#887d91')]
MORTAR = rgb('#544c5e')
LONGER = 1.6    # the mock-up's ashlar: each brick half as long again as the sample's


def cold(bricks: list[np.ndarray]) -> list[np.ndarray]:
    lum = [b[..., :3].astype(float) @ np.array([0.299, 0.587, 0.114]) for b in bricks]
    lo, hi = np.percentile(np.concatenate([l.ravel() for l in lum]), [3, 97])
    stops = np.linspace(0, 1, len(WALL_TONES))
    out = []
    for b, l in zip(bricks, lum):
        t = ((l - lo) / (hi - lo)).clip(0, 1)
        c = np.stack([np.interp(t, stops, [w[i] for w in WALL_TONES]) for i in range(3)], -1)
        a = b.copy()
        a[..., :3] = c.clip(0, 255).astype(np.uint8)
        out.append(np.array(Image.fromarray(a).resize((round(a.shape[1] * LONGER), a.shape[0]), Image.LANCZOS)))
    return out


BRICKS = cold(BRICKS_WARM)


def frieze(length: float) -> np.ndarray:
    """The frieze of crosses made `length` game pixels long: its end crosses kept, the middle one repeated between, the
    cuts in the plain stone between crosses."""
    w = FRIEZE.shape[1]
    per = w / 5
    cut = lambda a, b: FRIEZE[:, round(a * per):round(b * per)]
    n = max(2, round(length * K / per))
    parts = [cut(0, 1)] + [cut(2, 3)] * (n - 2) + [cut(4, 5)]
    f = np.concatenate(parts, 1)
    img = Image.fromarray(f).resize((round(length * K), f.shape[0]), Image.NEAREST)
    return np.array(img)


# ------------------------------------------------------------------------------------------------ the walls
# the bare shell's colours (arch/materials.ts stone) → the Fens' grey: its face, shade, rims, the dark of its tops
GREY = {
    (211, 195, 162): '#7a6f82', (174, 156, 126): '#615869', (131, 114, 93): '#4a4356', (235, 223, 196): '#a39aa3',
    (251, 244, 228): '#c4bbc0', (42, 37, 48): '#2a2338', (30, 27, 35): '#211b2c', (20, 27, 27): '#0d0b13',
}
CEIL, CEIL_FAR = rgb('#342a42'), rgb('#2a2236')
LIT, DARK = rgb('#c6b8bc'), rgb('#3e3548')

shell = Shell('fenreliq_shell', GREY, tint=(0.92, 0.88, 1.0))
MID = 11.0                       # the reliquary's middle (cells): the runner, the Shroud, the niche
HEAD_L, HEAD_R = 128, 224        # the head's face over the apse (game pixels)
HEAD_FOOT, HEAD_TOP, HEAD_CEIL = 112, 29, 16
RUN_FOOT, RUN_TOP, RUN_CEIL = 144, 60, 48
WEST, EAST = (45, 128), (224, 307)

head = Face(shell, 6, HEAD_L, HEAD_R, HEAD_CEIL, HEAD_TOP, HEAD_FOOT, BRICKS, MORTAR, plinth=4, seed=7,
            ceiling=CEIL, ceiling_far=CEIL_FAR, lit=LIT, dark=DARK)
runs = [Face(shell, 8, a, b, RUN_CEIL, RUN_TOP, RUN_FOOT, BRICKS, MORTAR, plinth=5, seed=9 + i,
             ceiling=CEIL, ceiling_far=CEIL_FAR, lit=LIT, dark=DARK) for i, (a, b) in enumerate((WEST, EAST))]

# the head: a pilaster at each end, the pointed niche with its cloth at the middle, a skull niche over a bone niche
# either side
pil_head = column(PILLAR_HEAD, (HEAD_FOOT - HEAD_TOP + 2) * K, cap=6 * K, base=5 * K)
for m in (8.16, 2 * MID - 8.16):
    head.hang(pil_head, m, HEAD_FOOT)
head.hang(SHROUD_ARCH, MID, 97)
for m in (9.0, 2 * MID - 9.0):
    head.hang(SKULL_NICHE, m, 78)
    head.hang(BONE_NICHE, m, 96)

# the runs: a pilaster at each end and one between; the frieze across each bay; a skull niche low in each bay; a candle on
# the wall in the outer bay by the middle pilaster (mirrored east about the middle)
pil_run = column(PILLAR, (RUN_FOOT - RUN_TOP + 2) * K, cap=6 * K, base=5 * K)
FRIEZE_FOOT, NICHE_FOOT, SCONCE_FOOT = 108, 135, 127
sconces = []
for face, sign in ((runs[0], -1), (runs[1], 1)):
    mirror = (lambda c: c) if sign < 0 else (lambda c: 2 * MID - c)
    posts = [3.02, 5.93]
    for m in posts:
        face.hang(pil_run, mirror(m), RUN_FOOT)
    for a, b in ((3.24, 5.71), (6.15, 7.95)):
        face.hang(frieze((b - a) * T), mirror((a + b) / 2), FRIEZE_FOOT)
    for m in (4.0, 7.0):
        face.hang(SKULL_NICHE_RUN, mirror(m), NICHE_FOOT)
    face.hang(SCONCE, mirror(5.38), SCONCE_FOOT)
    sconces.append([round(mirror(5.38), 3), round((SCONCE_FOOT - SCONCE.shape[0] / K * 0.8) / T, 3)])
walls = shell.save(WALLS_OUT)

# ------------------------------------------------------------------------------------------------ the floors
# the nave's slate (the mock-up's: cold, blue-grey, each flag lit along its top and west) and the apse's marble
SLATE = [rgb(c) for c in ('#44455a', '#47485c', '#4a4b5f', '#4d4e62', '#505266')]
SLATE_JOINT = rgb('#302f3d')
MARBLE = [rgb(c) for c in ('#c7bdd0', '#cbc1d4', '#cfc5d8', '#d3c9db', '#c3b9cc')]
MARBLE_JOINT = rgb('#988ca3')
# (whole flags as the mock-up lays them, one in five split, so the grid is broken without being busied)
SLATE_TILES = [
    [(0, 0, 16, 16)],
    [(0, 0, 16, 16)],
    [(0, 0, 16, 16)],
    [(0, 0, 16, 16)],
    [(0, 0, 16, 9), (0, 9, 16, 16)],
]
MARBLE_TILES = [[(0, 0, 16, 16)]] * 5


def veins(tile: np.ndarray, seed: int, n: int = 2) -> np.ndarray:
    """Marble's veins: a hairline or two wandering across the cell, grey, fainter as they go."""
    t = tile.copy()
    for k in range(n):
        x, y = 1 + int(hsh(seed, k, 31) * 14), 1
        dx = 1 if hsh(seed, k, 32) < 0.5 else -1
        for i in range(18):
            if 1 <= x < T and 1 <= y < T:
                f = 0.22 * (1 - i / 22)
                t[y, x, :3] = (t[y, x, :3] * (1 - f) + MARBLE_JOINT * f).astype(np.uint8)
            y += 1
            if hsh(seed * 7 + k, i, 33) < 0.45:
                x += dx
            if hsh(seed * 7 + k, i, 34) < 0.12:
                dx = -dx
    return t


slate = [stone_tile(s, SLATE, SLATE_JOINT, 120 + i, crack=i == 2, lit=8, mottle=3.5) for i, s in enumerate(SLATE_TILES)]
marble = [veins(stone_tile(s, MARBLE, MARBLE_JOINT, 140 + i, lit=6, mottle=2.5), 150 + i) for i, s in enumerate(MARBLE_TILES)]
tiles = np.concatenate([ground_block(slate), ground_block(marble)], 1)
Image.fromarray(tiles).save(LSW / FLOORS_OUT, optimize=True)
print('→', LSW / FLOORS_OUT)

# ------------------------------------------------------------------------------------------------ the runner
# eight cells by eleven (x 7..14, rows 9..19): the runner two cells wide down the middle, from the apse's foot to the
# passage; round it a channel of three steps down, wide across the apse's foot, closed in the passage. Drawn at two
# pixels of K to its grain, as the tomb's runner is.
G = 2
U = P // G
RW, RH = 8 * U, 11 * U
yy, xx = np.mgrid[0:RH, 0:RW]
CX = 4 * U                                     # the middle (cell 11.0 on the map)
R0, R1 = CX - U, CX + U                        # the runner's edges
R_END = round(10.05 * U)                       # its foot, in the passage's first row
STEP = round(0.2 * U)                          # each step's width
# the channel: the runner's rect grown by three steps, and the band across the apse's foot
chan = ((xx >= R0 - 3 * STEP) & (xx < R1 + 3 * STEP) & (yy < R_END + 3 * STEP)) | \
       ((xx >= round(0.55 * U)) & (xx < RW - round(0.55 * U)) & (yy < round(0.58 * U)))
# each pixel's depth into it from its edge (its top, under the apse, open)
pad = np.concatenate([np.ones((4, RW), bool), chan], 0)
depth = ndimage.distance_transform_cdt(pad, metric='chessboard')[4:]
step = np.where(chan, np.minimum(depth // STEP, 3), -1)     # 0, 1, 2 the steps down; 3 under the runner
STEP_TONE = [rgb('#5e5f75'), rgb('#525368'), rgb('#46475b')]
col = np.zeros((RH, RW, 3))
for s, tone in enumerate(STEP_TONE):
    m = step == s
    k = (hsh(xx // 3, yy // 3, 200 + s) - 0.5) * 6
    col[m] = tone + k[m, None]
    # each step lit along its outer edge, a dark line where it drops to the next
    edge_in = m & (depth % STEP == STEP - 1)
    edge_out = m & (depth % STEP == 0)
    col[edge_out] = col[edge_out] * 0.55 + rgb('#8a8aa0') * 0.45
    col[edge_in] = rgb('#2c2c3b')
# the runner: the reliquary's violet, a vine in pale thread near each edge, a cross down its middle every cell, its foot
# and edges a darker hem
inside = (xx >= R0) & (xx < R1) & (yy < R_END)
VIOLET, HEM, THREAD = rgb('#5f5672'), rgb('#433b52'), rgb('#b9adbf')
n1 = ndimage.gaussian_filter(hsh(xx // 5, yy // 5, 211), 3)
weave = np.where(yy % 2 == 0, 0.97, 1.0)
rc = VIOLET[None, None] * (0.94 + 0.12 * n1[..., None]) * weave[..., None]
rc = rc * (1 + (hsh(xx, yy, 212) - 0.5)[..., None] * 0.05)
edge = np.minimum(xx - R0, R1 - 1 - xx)
rc = np.where((edge < 2)[..., None], HEM, rc)
rc = np.where(((edge >= 2) & (edge < 3))[..., None], rc * 1.12, rc)
# the vines: a stem waving down each side, a leaf off it every few grains
for x0, ph in ((R0 + round(0.22 * U), 0.0), (R1 - 1 - round(0.22 * U), 1.6)):
    cx = x0 + 1.4 * np.sin(yy / 5.0 + ph)
    stem = (np.abs(xx - cx) < 0.6) & (yy > 2)
    k = yy % 6
    side = np.where((yy // 6) % 2 == 0, 1, -1)
    leaf = (k < 2) & (np.abs(xx - (cx + side * (1.5 + k))) < 0.8) & (yy > 2)
    rc = np.where(((stem | leaf) & inside)[..., None], rc * 0.35 + THREAD * 0.65, rc)
    # a line of thread outside the vine, toward the hem
    line = np.abs(xx - (x0 - np.sign(CX - x0) * round(0.11 * U))) < 0.5
    rc = np.where((line & inside & (yy > 1))[..., None], rc * 0.5 + THREAD * 0.5, rc)
# the crosses: a cross with a dot in each angle, a cell apart down the middle
for c in range(10):
    py = round((c + 0.55) * U)
    d = np.maximum(np.abs(xx - CX + 0.5), np.abs(yy - py))
    arm = ((np.abs(xx - CX + 0.5) < 0.8) & (np.abs(yy - py) < 4.5)) | ((np.abs(yy - py) < 0.8) & (np.abs(xx - CX + 0.5) < 4.5))
    knob = (d < 1.3) | ((np.abs(np.abs(xx - CX + 0.5) - 2.5) < 0.7) & (np.abs(np.abs(yy - py) - 2.5) < 0.7))
    rc = np.where(((arm | knob) & inside)[..., None], rc * 0.3 + THREAD * 0.7, rc)
rc = np.where((yy >= R_END - 2)[..., None], HEM, rc)
col = np.where(inside[..., None], rc, col)
# the runner's shadow on the step under it, east and south
shadow = ~inside & np.roll(inside, 1, 1) | ~inside & np.roll(inside, 1, 0)
col = np.where((shadow & chan)[..., None], col * 0.7, col)
mask = chan
runner_g = np.zeros((RH, RW, 4), np.uint8)
runner_g[..., :3] = col.clip(0, 255).astype(np.uint8)
runner_g[..., 3] = mask * 255
runner = np.repeat(np.repeat(runner_g, G, 0), G, 1)

# ------------------------------------------------------------------------------------------------ the sheet
# the runner at its left; the pieces in a row beside it, each with its anchor (K pixels, at the bottom-centre of the cell
# its thing stands on) set as the mock-up has it
cell = lambda c: round(c * P)
PIECES = {
    # the Shroud under glass on its altar, standing on the Shroud's cell (11, 7) with its middle at the reliquary's
    'shroud': (COFFIN, COFFIN.shape[1] / 2 + cell(0.5), COFFIN.shape[0]),
    'candelabrum': (CANDELABRUM, CANDELABRUM.shape[1] / 2, CANDELABRUM.shape[0] - cell(0.1)),
    'candles': (CANDLES, CANDLES.shape[1] / 2 + cell(0.1), CANDLES.shape[0]),
    # an effigy on its sarcophagus (two cells deep, the cell named its foot's)
    'sarcophagus': (EFFIGY, EFFIGY.shape[1] / 2 - cell(0.1), EFFIGY.shape[0] - cell(0.3)),
    # (set up a little from its cell's foot, so the south wall's top leaves it whole in the corners by it)
    'skulls': (SKULLS, SKULLS.shape[1] / 2, SKULLS.shape[0] + cell(0.28)),
    'chest': (CHEST, CHEST.shape[1] / 2 - cell(0.15), CHEST.shape[0] - cell(0.2)),
    # the keepers, their skulls on their cells, their bodies lying east
    'keeper_n': (KEEPER_N, 0, KEEPER_N.shape[0] - cell(0.3)),
    'keeper_s': (KEEPER_S, cell(1.1), KEEPER_S.shape[0] - cell(0.1)),
    'nothing': (np.zeros((4, 4, 4), np.uint8), 2, 4),
}
width = runner.shape[1] + sum(p.shape[1] + 4 for p, _, _ in PIECES.values())
height = max(runner.shape[0], max(p.shape[0] for p, _, _ in PIECES.values()))
sheet_ = np.zeros((height, width, 4), np.uint8)
sheet_[:runner.shape[0], :runner.shape[1]] = runner
pieces, x = {}, runner.shape[1]
for name, (img, ax, ay) in PIECES.items():
    sheet_[:img.shape[0], x:x + img.shape[1]] = img
    pieces[name] = {'x': x, 'y': 0, 'w': img.shape[1], 'h': img.shape[0], 'ax': round(float(ax), 1), 'ay': round(float(ay), 1)}
    x += img.shape[1] + 4
Image.fromarray(sheet_).save(LSW / PIECES_OUT, optimize=True)
print('→', LSW / PIECES_OUT, sheet_.shape[1], 'x', sheet_.shape[0])

# the things drawn by their ids (their kind the same as the corners' bones and any chest): the keepers' bones by where
# chapter 4's sets lay them (demo/sets/ch4.ts), the keepers' chest
ents = json.loads(MAP.read_text())['entities']
at = lambda x, y, t: next(e['id'] for e in ents if e['type'] == t and e['place'].get('x') == x and e['place'].get('y') == y)
placed = {
    at(12, 10, 'fixture/remains/bones'): [12, 10, 'keeper_n'],
    at(16, 16, 'fixture/remains/bones'): [16, 16, 'keeper_s'],
    at(4, 16, 'fixture/container/chest'): [4, 16, 'chest'],
}

INDEX.write_text(json.dumps({
    'img': f'lsw/{PIECES_OUT}',
    'scale': 1 / K,
    'pieces': pieces,
    'walls': walls,
    'runner': {'img': f'lsw/{PIECES_OUT}', 'w': 8, 'd': 11, 'doors': [], 'ground': True, 'pixelsPerTile': P,
               'slices': [{'row': 10, 'col': 0, 'tw': 8, 'th': 11, 'x': 0, 'y': 0, 'grid': ['........'] * 11}]},
    'floors': {'img': f'lsw/{FLOORS_OUT}', 'crypt_slate': [0, 0], 'crypt_marble': [11, 0]},
    'placed': placed,
    # where the map's own lights answer the wall's candles (cells): their flames
    'sconces': sconces,
}, indent=1) + '\n')
print('→', INDEX)
