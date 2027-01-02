"""The Holiest (holiest, finale.ts buildHoliest), Astra's crypt under the Most Holy Hall, from the user's sheets and mock-up
(2026-12-04): holiest/sheet.png (the arcade's panels and pillar, the bier, the medallion of the Five, the spandrel, the
diamond, the rock, the ledge), holiest/channels.png (the five channels, straight and turning), holiest/ref.png. In the
crypts' series' manner (beneath-altar.py): the user's pictures taken as painted at four pixels to the game's one
(crypt_cut.py); the floor the map's own marble.

- The crypt (`holiest_crypt`, Buildings/Holiest.png, drawn as ground over the whole map), read from the map's own cells
  (public/world/maps/holiest.json: its holy marble is the floor, its walls the wall): black beyond the walls; the walls round the floor white stone, their ledge with its gold line along the floor and a square block at
  each step of their outer edge; along the north the arcade in three tiers — panels of the quatrefoil and of the
  instruments' niches between pillars, the frieze of small arches at its foot; the niches of the west and east walls;
  the five channels running into the bier, the thorns through it; the step down from the bier's floor; the medallion of
  the Five in the middle of the floor, the spandrels in its corners, the diamonds.
- The bier (Fixtures/Holiest.png, the theme `holiest`): the user's white bier, its top worn hollow; the niches and the
  channels drawn by the crypt's picture (their own looks nothing).

    python3 games/openworld/tools/src/art/holiest.py      (after the map is made: gen:world)
"""
from __future__ import annotations

import json

import numpy as np
from PIL import Image

from crypt_cut import ART, K, T, sheet, taken
from crypt_kit import GAME, LSW, column, ground_block, hsh, paste, rgb, stone_tile

OWN = sheet(ART / 'holiest/sheet.png')
CH = sheet(ART / 'holiest/channels.png')
MAP = GAME / 'public/world/maps/holiest.json'
INDEX = GAME / 'client/src/holiest.json'
CRYPT_OUT = 'Buildings/Holiest.png'
FLOORS_OUT = 'Tiles/HolyMarble.png'
PIECES_OUT = 'Fixtures/Holiest.png'
P = T * K
W = H = 30
MID = 15.0


def raw(src: np.ndarray, box: tuple[int, int, int, int]) -> np.ndarray:
    """A piece of a sheet as painted, cropped to what is seen (not yet sized)."""
    x0, y0, x1, y1 = box
    p = src[y0:y1, x0:x1].copy()
    ys, xs = np.nonzero(p[..., 3])
    return p[ys.min():ys.max() + 1, xs.min():xs.max() + 1]


def size(a: np.ndarray, w: float, h: float) -> np.ndarray:
    """A picture made w by h game pixels (at K), its edge hard."""
    img = Image.fromarray(a).convert('RGBa').resize((max(1, round(w * K)), max(1, round(h * K))), Image.LANCZOS).convert('RGBA')
    out = np.array(img)
    out[..., 3] = np.where(out[..., 3] >= 128, 255, 0)
    return out


def at(img: np.ndarray, cx: float, foot: float) -> tuple[int, int]:
    """Where a picture goes (its top-left, K pixels) for its middle at `cx` and its foot at `foot` (cells)."""
    return round(cx * P - img.shape[1] / 2), round(foot * P) - img.shape[0]


# ------------------------------------------------------------------------------------------------ the pieces
PANEL_Q = raw(OWN, (458, 12, 624, 292))
PANEL_N = raw(OWN, (710, 12, 877, 292))
PILLAR = raw(OWN, (954, 12, 1034, 292))
# (the bier as the mock-up stands it: four cells across, its lid deeper than the sheet draws it; Astra lying on it)
BIER = size(raw(OWN, (268, 308, 728, 506)), 4.1 * T, 2.15 * T)
BODY = taken(OWN, (838, 366, 1212, 463), 62)
MEDAL = taken(OWN, (132, 511, 520, 888), 109)
MARBLE = raw(OWN, (973, 610, 1147, 782))
SPANDREL = taken(OWN, (597, 615, 775, 778), 30)
DIAMOND = taken(OWN, (821, 646, 915, 739), 9)
LEDGE = raw(OWN, (91, 897, 754, 994))
# (the ledge's white stone below its gold line: the walls' edge along the floor; the gold is cut in the floor itself)
LEDGE_PLAIN = raw(OWN, (166, 945, 679, 994))
FRIEZE = raw(OWN, (1129, 901, 1425, 978))
# the channels: each colour straight across, straight down and turning (from the west, up); the thorns straight down
CHANNEL_ROWS = {'red': 36, 'white': 308, 'dust': 581, 'black': 854}
def channel(colour: str, kind: str) -> np.ndarray:
    y = CHANNEL_ROWS[colour]
    box = {'across': (118, y + 95, 432, y + 200), 'down': (513, y, 611, y + 236), 'turn': (743, y, 969, y + 200)}[kind]
    return raw(CH, box)
THORNS = raw(CH, (513, 1128, 611, 1364))
CW = 0.56                         # a channel's width with its kerbs (cells)

# ------------------------------------------------------------------------------------------------ the map's cells
rows = json.loads(MAP.read_text())['map']['rows']
floor = np.array([[c == '^' for c in r] for r in rows])
wall = np.array([[c == 'X' for c in r] for r in rows])
# (the niches' cells are drawn as wall: they stand in it)
for x, y in ((8, 3), (21, 3), (14, 3), (3, 11), (26, 11)):
    floor[y, x], wall[y, x] = False, True

C = np.zeros((H * P, W * P, 4), np.uint8)

# beyond the walls, black
C[..., 3] = 255
C[np.repeat(np.repeat(floor, P, 0), P, 1)] = 0

# the walls: a band of white masonry a cell and a half deep round the floor, following its steps (the arcade's cells
# its own picture's): the user's marble coursed in blocks, inked along its edge on the rock, its shadow thrown there; a
# square block, its flower in it, at each of its outer corners
from scipy import ndimage
floor_px = np.repeat(np.repeat(floor, P, 0), P, 1)
BAND = round(1.5 * P)
band = ndimage.maximum_filter(floor_px, size=2 * BAND + 1) & ~floor_px
yy, xx = np.mgrid[0:H * P, 0:W * P]
band &= ~((yy < 4 * P) & (xx >= 6 * P) & (xx < 24 * P))
# (the user's marble without its ink round the edge, laid mirrored as the rock is)
mtr = round(MARBLE.shape[0] * 0.08)
mt = size(MARBLE[mtr:-mtr, mtr:-mtr], 1.5 * T, 1.5 * T)[..., :3].astype(float)
mt2 = np.concatenate([np.concatenate([mt, mt[:, ::-1]], 1), np.concatenate([mt[::-1], mt[::-1, ::-1]], 1)], 0)
tex = np.tile(mt2, (H * P // mt2.shape[0] + 1, W * P // mt2.shape[1] + 1, 1))[:H * P, :W * P]
tex = tex.mean((0, 1)) + (tex - tex.mean((0, 1))) * 0.45     # (its veins soft, as the mock-up's walls)
course = round(0.5 * P)
joint = (yy % course < K // 2 + 1) | (((xx + (yy // course) * round(0.37 * P)) % round(0.75 * P)) < K // 2 + 1)
stone = tex * 0.96 * np.where(joint, 0.86, 1.0)[..., None]
C[band, :3] = stone[band].clip(0, 255).astype(np.uint8)
C[band, 3] = 255
rockish = ~band & ~floor_px
edge = band & ndimage.binary_dilation(rockish, iterations=K)
C[edge, :3] = np.array([62, 60, 70], np.uint8)
lit = band & ~edge & ndimage.binary_dilation(edge, iterations=K)
C[lit, :3] = np.minimum(C[lit, :3].astype(int) + 22, 255).astype(np.uint8)
BLOCK = size(raw(LEDGE, (0, 0, 70, LEDGE.shape[0])), 7, 7 * LEDGE.shape[0] / 70)
# (an outer corner: a vertex of the floor's cells with floor in just one of the four cells about it; the band's corner
# a cell and a half out from it)
for vy in range(1, H):
    for vx in range(1, W):
        quad = [floor[vy - 1, vx - 1], floor[vy - 1, vx], floor[vy, vx - 1], floor[vy, vx]]
        if sum(quad) != 1:
            continue
        k = quad.index(True)
        # (away from the floor cell: east if it lies west of the vertex, south if it lies north)
        ax, ay = (1 if k in (0, 2) else -1), (1 if k in (0, 1) else -1)
        cx, cy = vx * P + ax * BAND, vy * P + ay * BAND
        if cy < 4 * P and 6 * P <= cx < 24 * P:
            continue
        paste(C, BLOCK, cx - BLOCK.shape[1] if ax > 0 else cx, cy - BLOCK.shape[0] if ay > 0 else cy)

# the ledge along the floor: the user's ledge, its gold line to the floor, on every wall cell's edge that meets the floor
mid = raw(LEDGE, (75, 0, LEDGE.shape[1] - 75, LEDGE.shape[0]))
LT = 0.3                          # its width (cells)
ledge_s = size(LEDGE_PLAIN, T, LT * T)[::-1].copy()   # one cell's length, its lit edge at the top (toward the floor above it)
for y in range(H):
    for x in range(W):
        if not wall[y, x]:
            continue
        for dx, dy in ((0, 1), (0, -1), (1, 0), (-1, 0)):
            nx, ny = x + dx, y + dy
            if not (0 <= nx < W and 0 <= ny < H and floor[ny, nx]):
                continue
            x0, y0 = x * P, y * P
            if dy == 1:      # the floor south: the ledge along the cell's foot, its gold line down
                paste(C, ledge_s[::-1].copy(), x0, y0 + P - ledge_s.shape[0])
            elif dy == -1:   # the floor north
                paste(C, ledge_s, x0, y0)
            elif dx == 1:    # the floor east
                paste(C, np.ascontiguousarray(np.rot90(ledge_s, -1)), x0 + P - ledge_s.shape[0], y0)
            else:            # the floor west
                paste(C, np.ascontiguousarray(np.rot90(ledge_s, 1)), x0, y0)

# the gold line cut in the floor a little inside its edge, following its steps (not into the door's way), and a fainter
# grey line inside it
inner = ndimage.minimum_filter(floor_px, size=2 * round(0.42 * P) + 1)
gold = inner & ~ndimage.minimum_filter(inner, size=2 * K + 1)
inner2 = ndimage.minimum_filter(floor_px, size=2 * round(0.6 * P) + 1)
grey = inner2 & ~ndimage.minimum_filter(inner2, size=K + 1)
door = (yy > 25.6 * P) & (xx > 12.5 * P) & (xx < 17.5 * P)
C[gold & ~door] = np.array([212, 180, 124, 255], np.uint8)
C[grey & ~door] = np.array([205, 200, 194, 255], np.uint8)

# the north arcade: the middle tier of five panels between six pillars, the instruments' niche in the middle; a tier
# lower either side with a niche; a tier lower again with a quatrefoil; the frieze of small arches at their foot, a
# ledge over them
def tier(left: float, right: float, foot: float, top: float, panels: list[np.ndarray], back: tuple[float, float] | None = None) -> None:
    n = len(panels)
    step = (right - left) / n
    # (first its wall, the walls' own coursed stone from a little beyond its pillars to its foot, so nothing shows
    # between its panels and pillars, nor between it and the tier or the wall beside it)
    b0, b1 = back or (left - 0.25, right + 0.25)
    ys, xs = slice(round((top + 0.1) * P), round(foot * P)), slice(round(b0 * P), round(b1 * P))
    C[ys, xs, :3] = stone[ys, xs].clip(0, 255).astype(np.uint8)
    C[ys, xs, 3] = 255
    ph = foot - 0.45 - top - 0.35
    for i, p in enumerate(panels):
        pw = min(step - 0.42, ph * p.shape[1] / p.shape[0] * 1.1)
        img = size(p, pw * T, ph * T)
        paste(C, img, *at(img, left + (i + 0.5) * step, foot - 0.45))
    fr = size(FRIEZE, FRIEZE.shape[1] * 0.45 * T / FRIEZE.shape[0], 0.45 * T)
    x = left
    while x < right:
        w = min(fr.shape[1], round((right - x) * P))
        paste(C, fr[:, :w].copy(), round(x * P), round((foot - 0.45) * P))
        x += fr.shape[1] / P
    cope = size(mid, (right - left) * T, 0.38 * T)
    paste(C, cope, round(left * P), round((top - 0.05) * P))
    pil = column(size(PILLAR, 0.45 * T, 0.45 * T * PILLAR.shape[0] / PILLAR.shape[1]), round((foot - top + 0.25) * P), cap=round(0.22 * 0.45 * P * PILLAR.shape[0] / PILLAR.shape[1]), base=round(0.2 * 0.45 * P * PILLAR.shape[0] / PILLAR.shape[1]))
    for i in range(n + 1):
        paste(C, pil, *at(pil, left + i * step, foot))


for s in (-1, 1):
    m = (lambda c: c) if s < 0 else (lambda c: 2 * MID - c)
    lo, hi = sorted((m(6.2), m(7.7)))
    tier(lo, hi, 4.6, 2.5, [PANEL_Q], back=tuple(sorted((m(5.9), m(7.95)))))
    lo, hi = sorted((m(7.7), m(9.9)))
    tier(lo, hi, 4.15, 1.15, [PANEL_N])
tier(9.9, 20.1, 4.1, 0.4, [PANEL_Q, PANEL_Q, PANEL_N, PANEL_Q, PANEL_Q])
# the west and east walls: a pillar along each, and the instruments' niches in them, as large as the mock-up's
for cx, px_ in ((3.15, 2.78), (26.85, 27.22)):
    pil = column(size(PILLAR, 0.45 * T, 0.45 * T * PILLAR.shape[0] / PILLAR.shape[1]), round(5.4 * P), cap=round(0.22 * 0.45 * P * PILLAR.shape[0] / PILLAR.shape[1]), base=round(0.2 * 0.45 * P * PILLAR.shape[0] / PILLAR.shape[1]))
    paste(C, pil, *at(pil, px_, 14.7))
    img = size(PANEL_N, 1.45 * T, 1.45 * T * PANEL_N.shape[0] / PANEL_N.shape[1])
    paste(C, img, *at(img, cx, 13.3))

# the channels, from their lands into the bier's sides: the red and the dust along the floor's upper row (6), turning
# down into the bier; the white and the black along its lower row (8), turning up into it; the thorns straight down
# through it from the north
def path(colour: str, pts: list[tuple[float, float]]) -> None:
    """A channel along the line through `pts` (cells, each turn a right angle): its straight lengths the user's, its
    turns the bend of the user's turning piece, turned as each needs."""
    across = channel(colour, 'across')
    a = size(across, across.shape[1] * CW * T / across.shape[0], CW * T)
    down = channel(colour, 'down')
    d = size(down, CW * T, down.shape[0] * CW * T / down.shape[1])
    t = channel(colour, 'turn')
    s_ = CW / 0.49
    bend = size(t, t.shape[1] / t.shape[0] * s_ * T, s_ * T)
    bh = round(CW * P)
    elbow = bend[-bh:, -bh:]            # (it joins the west and the north)
    half = CW / 2
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        if y0 == y1:
            lo, hi = sorted((x0, x1))
            x = lo
            while x < hi:
                w = min(a.shape[1], round((hi - x) * P) + 1)
                paste(C, a[:, :w].copy(), round(x * P), round((y0 - half) * P))
                x += a.shape[1] / P - 0.02
        else:
            lo, hi = sorted((y0, y1))
            y = lo
            while y < hi:
                h = min(d.shape[0], round((hi - y) * P) + 1)
                paste(C, d[:h].copy(), round((x0 - half) * P), round(y * P))
                y += d.shape[0] / P - 0.02
    for k in range(1, len(pts) - 1):
        (xa, ya), (x, y), (xb, yb) = pts[k - 1], pts[k], pts[k + 1]
        dirs = {('w' if xa < x or xb < x else 'e') if (xa != x or xb != x) else None, ('n' if ya < y or yb < y else 's') if (ya != y or yb != y) else None}
        e = elbow
        if 'e' in dirs:
            e = e[:, ::-1]
        if 's' in dirs:
            e = e[::-1]
        paste(C, np.ascontiguousarray(e), round((x - half) * P), round((y - half) * P))


# the five run into the bier's sides, each stepping toward it as it comes: the red and the dust down, the white and the
# black up; each runs on under the bier, so they meet there
path('red', [(5.15, 6.28), (12.2, 6.28), (12.2, 6.78), (14.0, 6.78)])
path('white', [(3.95, 8.25), (12.2, 8.25), (12.2, 7.38), (14.0, 7.38)])
path('dust', [(24.85, 6.28), (17.8, 6.28), (17.8, 6.78), (16.0, 6.78)])
path('black', [(26.05, 8.25), (17.8, 8.25), (17.8, 7.38), (16.0, 7.38)])
th = size(THORNS, CW * T, CW * T * THORNS.shape[0] / THORNS.shape[1])
# (one run from the arcade's foot under the bier and on a cell past its foot, to row 11; the piece laid end to end)
y = 4.0
while y < 11.0:
    h = min(th.shape[0], round((11.0 - y) * P))
    paste(C, np.ascontiguousarray(th[:h]), round((MID - CW / 2) * P), round(y * P))
    y += th.shape[0] / P - 0.02

# the step down from the bier's floor, either side of the bier, its gold line down to the floor below
for x0, x1 in ((4.0, 13.0), (17.0, 26.0)):
    step = size(mid, (x1 - x0) * T, LT * T)[::-1]
    paste(C, np.ascontiguousarray(step), round(x0 * P), round(8.62 * P))

# the medallion of the Five in the middle of the floor; the spandrels in its corners; the diamonds on the walls and at
# the floor's foot
paste(C, MEDAL, *at(MEDAL, MID, 18.15 + MEDAL.shape[0] / P / 2))
for img, x, y in ((SPANDREL, 5.0, 9.15), (SPANDREL[:, ::-1], 25.0 - SPANDREL.shape[1] / P, 9.15),
                  (SPANDREL[::-1], 6.3, 22.9 - SPANDREL.shape[0] / P), (SPANDREL[::-1, ::-1], 23.7 - SPANDREL.shape[1] / P, 22.9 - SPANDREL.shape[0] / P)):
    paste(C, np.ascontiguousarray(img), round(x * P), round(y * P))
for cx, cy in ((3.25, 15.3), (26.75, 15.3), (MID, 25.85)):
    paste(C, DIAMOND, round(cx * P - DIAMOND.shape[1] / 2), round(cy * P - DIAMOND.shape[0] / 2))

# the wall over the floor's foot either side of the door, its frieze of small arches; the door's way between two pillars
for x0, x1 in ((10.0, 13.0), (17.0, 20.0)):
    fr = size(FRIEZE, (x1 - x0) * T, 0.5 * T)
    paste(C, fr, round(x0 * P), round(26.0 * P))
for cx in (13.25, 16.75):
    pil = column(size(PILLAR, 0.5 * T, 0.5 * T * PILLAR.shape[0] / PILLAR.shape[1]), round(4.2 * P), cap=round(0.22 * 0.5 * P * PILLAR.shape[0] / PILLAR.shape[1]), base=round(0.2 * 0.5 * P * PILLAR.shape[0] / PILLAR.shape[1]))
    paste(C, pil, *at(pil, cx, 30.0))

Image.fromarray(C).save(LSW / CRYPT_OUT, optimize=True)
print('→', LSW / CRYPT_OUT)

# ------------------------------------------------------------------------------------------------ the floor
# (Tiles/HolyMarble.png, `holy_marble`): white marble a tile a cell, faintly veined, a dark joint along its top and west
# with a light line inside it, as the mock-up's
WHITE = [rgb(c) for c in ('#eeecea', '#efedeb', '#f0eeec', '#edebe9', '#f1efed')]
JOINT = rgb('#8f8f96')
VEIN = rgb('#dad8d8')


def white_tile(seed: int) -> np.ndarray:
    t = stone_tile([(0, 0, 16, 16)], WHITE, JOINT, 500 + seed, lit=0, mottle=1.2).astype(float)
    t[1, 1:, :3] = t[1, 1:, :3] * 0.4 + 255 * 0.6
    t[1:, 1, :3] = t[1:, 1, :3] * 0.4 + 255 * 0.6
    t[0, 0, :3] = JOINT * 0.8
    x = 2 + hsh(seed, 1, 60) * 12
    slope = (hsh(seed, 2, 61) - 0.5) * 1.4
    for y in range(2, T):
        x += slope + (hsh(seed, y, 62) - 0.5) * 0.9
        xi = int(round(x))
        if 2 <= xi < T:
            t[y, xi, :3] = t[y, xi, :3] * 0.55 + VEIN * 0.45
    return t.clip(0, 255).astype(np.uint8)


Image.fromarray(ground_block([white_tile(i) for i in range(5)])).save(LSW / FLOORS_OUT, optimize=True)
print('→', LSW / FLOORS_OUT)

# ------------------------------------------------------------------------------------------------ the things
cell = lambda c: round(c * P)
# the bier with Astra lying on its lid, his feet to the east (the mock-up's)
bier = np.zeros((BIER.shape[0] + cell(0.6), BIER.shape[1], 4), np.uint8)
paste(bier, BIER, 0, bier.shape[0] - BIER.shape[0])
paste(bier, BODY, (BIER.shape[1] - BODY.shape[1]) // 2, bier.shape[0] - BIER.shape[0] + cell(0.4) - BODY.shape[0])
PIECES = {
    # the bier (three cells wide, its cell the middle one): its middle the crypt's, its foot at its row's foot
    'bier': (bier, bier.shape[1] / 2 - cell(0.5), bier.shape[0]),
    'nothing': (np.zeros((4, 4, 4), np.uint8), 2, 4),
}
width = sum(p.shape[1] + 4 for p, _, _ in PIECES.values())
height = max(p.shape[0] for p, _, _ in PIECES.values())
sheet_ = np.zeros((height, width, 4), np.uint8)
pieces, x = {}, 0
for name, (img, ax, ay) in PIECES.items():
    sheet_[:img.shape[0], x:x + img.shape[1]] = img
    pieces[name] = {'x': x, 'y': 0, 'w': img.shape[1], 'h': img.shape[0], 'ax': round(float(ax), 1), 'ay': round(float(ay), 1)}
    x += img.shape[1] + 4
Image.fromarray(sheet_).save(LSW / PIECES_OUT, optimize=True)
print('→', LSW / PIECES_OUT)

INDEX.write_text(json.dumps({
    'img': f'lsw/{PIECES_OUT}',
    'scale': 1 / K,
    'pieces': pieces,
    'crypt': {'img': f'lsw/{CRYPT_OUT}', 'w': W, 'd': H, 'doors': [], 'ground': True, 'pixelsPerTile': P,
              'slices': [{'row': H - 1, 'col': 0, 'tw': W, 'th': H, 'x': 0, 'y': 0, 'grid': ['.' * W] * H}]},
    'floors': {'img': f'lsw/{FLOORS_OUT}', 'holy_marble': [0, 0]},
}, indent=1) + '\n')
print('→', INDEX)
