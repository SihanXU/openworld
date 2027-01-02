"""The Priors' Tomb (abbey.tomb), Prior Wendel's room, from the user's sheet and mock-up (2026-12-01): abbey-tomb/sheet.png,
abbey-tomb/ref.png. The second map of the crypts' kit (crypt_kit.py): its floor and walls the kit's, its pictures the
user's own taken as painted at four pixels to the game's one (crypt_cut.py); what the abbey's crypt has too (the
pilasters, the priors' niches, the arch of thorns, the torches) taken from the same sheets as abbey-crypt.py takes them.

- The head (the `abtomb_shell`'s face over the dais, Buildings/AbbeyTombWalls.png): the kit's wall, higher than the
  runs either side; at its middle the arch of thorns, closed — a dark recess of old boards behind it and in it the
  altar under its cloth where the Crown lay (gone east, as Wendel says); either side, between pilasters, the user's bone
  niches, skulls over bones.
- The runs either side: the kit's wall in two bays between pilasters, the Order's torn banner in the outer bay, a
  prior's niche in the inner, a torch on the pilaster between.
- The dais (`abtomb_dais`, drawn as ground): two steps of the kit's stone across the head's row.
- The runner (`abtomb_carpet`, drawn as ground): the Order's crimson, old — faded and dusty, worn paler down its middle
  where the priors' feet went, its thorns along each edge rubbed away in places, the thorns' ring in its middle, four
  tears to the floor's dark, its foot frayed into threads.
- The priors' sarcophagi (`abtomb_sarcophagus_*`): four, two either side of the runner, the effigy and the thorns, each
  also turned about.

Run it whenever the shell is drawn again (tools/src/art/arch/main.ts abtomb_shell):

    python3 games/openworld/tools/src/art/abbey-tomb.py
"""
from __future__ import annotations

import json

import numpy as np
from PIL import Image
from scipy import ndimage

from crypt_cut import ART, K, T, sheet, taken
from crypt_kit import GAME, LSW, Face, Shell, band, brick_bank, column, hsh, paste, rgb

OWN = sheet(ART / 'abbey-tomb/sheet.png')
CRYPT = sheet(ART / 'abbey-crypt/sheet.png')
UNDER = sheet(ART / 'scourge-undercroft/sheet.png')
INDEX = GAME / 'client/src/abbey-tomb.json'
PIECES_OUT = 'Fixtures/AbbeyTomb.png'
P = T * K

# ------------------------------------------------------------------------------------------------ the pictures
# (sized and set as the mock-up has them: its wall is about three and a half of its pixels to the game's one, its
# floor's edge the walls' foot; the bone niches and the arch a little taller than the sheet draws them, as it has them)
BANNER = taken(OWN, (141, 63, 418, 575), 30)
BONES = taken(OWN, (565, 103, 964, 538), 36, height=45)
ALTAR = taken(OWN, (1122, 303, 1371, 461), 24)
SARC_THORNS = taken(OWN, (879, 676, 1347, 947), 32)
SARC_EFFIGY = taken(OWN, (200, 677, 668, 947), 32)
NICHE = taken(CRYPT, (73, 153, 310, 513), 26)
ARCH = taken(CRYPT, (420, 39, 806, 525), 48, height=68)
COLUMN = taken(CRYPT, (1304, 157, 1398, 520), 8)
THORNS = taken(CRYPT, (43, 647, 344, 907), 30, specks=0.002)
TORCH = taken(UNDER, (529, 1052, 623, 1251), 8)
BRICKS, MORTAR = brick_bank(CRYPT, (1181, 618, 1503, 942))


def bone(box: tuple[int, int, int, int], length: float) -> np.ndarray:
    """One of the bones in the user's bone niches, lifted out of the niche's dark (what is light, with its ink about it),
    made `length` game pixels long."""
    x0, y0, x1, y1 = box
    p = OWN[y0:y1, x0:x1].copy()
    lum = p[..., :3].astype(float) @ np.array([0.299, 0.587, 0.114])
    light = lum > 95
    lab, n = ndimage.label(light)
    if n > 1:
        sizes = ndimage.sum(np.ones(lab.shape), lab, range(1, n + 1))
        light = lab == (np.argmax(sizes) + 1)
    keep = ndimage.binary_dilation(ndimage.binary_fill_holes(light), iterations=3)
    p[~keep] = 0
    a = np.zeros((p.shape[0] + 8, p.shape[1] + 8, 4), np.uint8)
    a[4:-4, 4:-4] = p
    return taken(a, (0, 0, a.shape[1], a.shape[0]), length)


# the bones lying loose on the floor: the niches' four, each one of a pair
LOOSE = [bone(b, 11) for b in ((627, 414, 728, 449), (627, 449, 728, 486), (805, 414, 902, 449), (805, 449, 902, 486))]


def opening(arch: np.ndarray) -> np.ndarray:
    """The arch's opening: the clear pixels reached from the middle of its foot, between its jambs."""
    clear = arch[..., 3] == 0
    lab, _ = ndimage.label(clear)
    w = clear.shape[1]
    foot = np.nonzero((~clear).any(1))[0].max()
    o = lab == lab[foot, w // 2]
    east = next(x for x in range(w // 2, w) if not clear[foot, x])
    west = next(x for x in range(w // 2, -1, -1) if not clear[foot, x])
    o[:, :west + 1] = False
    o[:, east:] = False
    return o


# ------------------------------------------------------------------------------------------------ the walls
shell = Shell('abtomb_shell')
MID = 12.0                        # the tomb's middle (cells): the runner, the dais, the arch
HEAD_L, HEAD_R = 128, 256         # the head's face over the dais (game pixels), standing on the dais's row
HEAD_FOOT, HEAD_TOP, HEAD_CEIL = 112, 21, 7
RUN_FOOT, RUN_TOP, RUN_CEIL = 128, 37, 24
RUN_PLINTH = 12                   # the runs' base, the priors' niches standing on it (the mock-up's)
WEST, EAST = (45, 128), (256, 336)
PIL_W = 8 / T / 2                 # half a pilaster (cells)

head = Face(shell, 6, HEAD_L, HEAD_R, HEAD_CEIL, HEAD_TOP, HEAD_FOOT, BRICKS, MORTAR, seed=3)
# (the row before the head, the dais's: its strip clear over the head's span, the dais drawn as ground)
s7, fore = shell.strip(7)
fx, _ = Shell.origin(s7)
fore[:, HEAD_L * K - fx:HEAD_R * K - fx] = 0
runs = [Face(shell, 7, a, b, RUN_CEIL, RUN_TOP, RUN_FOOT, BRICKS, MORTAR, plinth=RUN_PLINTH, seed=5 + i) for i, (a, b) in enumerate((WEST, EAST))]

# the head: pilasters at its ends and either side of the arch, the bone niches between, the arch at the middle with the
# recess and the altar in it
head_posts = [HEAD_L / T + 0.33, 10.43, 2 * MID - 10.43, HEAD_R / T - 0.33]
pil_head = column(COLUMN, (HEAD_FOOT - HEAD_TOP - 5) * K, cap=5 * K, base=4 * K)
for m in head_posts:
    head.hang(pil_head, m, HEAD_FOOT)
for m in ((head_posts[0] + head_posts[1]) / 2, (head_posts[2] + head_posts[3]) / 2):
    head.hang(BONES, m, HEAD_FOOT - 5)
ax, ay = head.hang(ARCH, MID, HEAD_FOOT - 8)
o = opening(ARCH)
# (the recess: old boards, dark, darker toward the top of the arch, and the altar standing in it)
h, w = ARCH.shape[:2]
yy, xx = np.mgrid[0:h, 0:w]
t = (yy / h)[..., None]
boards = rgb('#1f1719') * (1 - t) + rgb('#3b2d29') * t
seam = ((xx + ax) // K) % 5 == 0
boards = np.where(seam[..., None], boards * 0.7, boards * (1 + (hsh((xx + ax) // K, yy // (3 * K), 41) - 0.5)[..., None] * 0.08))
region = head.out[ay:ay + h, ax:ax + w]
region[o, :3] = boards[o].clip(0, 255).astype(np.uint8)
region[o, 3] = 255
head.hang(ALTAR, MID, HEAD_FOOT - 8)

# the runs: a pilaster at each end and one between, the banner in the outer bay, a prior's niche in the inner, a torch on
# the middle pilaster (mirrored east about the middle)
# (each run's end pilasters just inside its own ends, the middle one mirrored)
pil_run = column(COLUMN, (RUN_FOOT - RUN_TOP - 5) * K, cap=5 * K, base=4 * K)
BANNER_TOP, NICHE_FOOT, TORCH_FOOT = 64, RUN_FOOT - RUN_PLINTH + 1, 94
torches = []
for face, sign, (a, b) in ((runs[0], -1, WEST), (runs[1], 1, EAST)):
    posts = [a / T + PIL_W, 5.71, b / T - PIL_W] if sign < 0 else [a / T + PIL_W, 2 * MID - 5.71, b / T - PIL_W]
    for m in posts:
        face.hang(pil_run, m, RUN_FOOT)
    outer, inner = ((posts[0] + posts[1]) / 2, (posts[1] + posts[2]) / 2) if sign < 0 else ((posts[1] + posts[2]) / 2, (posts[0] + posts[1]) / 2)
    face.hang(BANNER if sign < 0 else BANNER[:, ::-1], outer, BANNER_TOP + BANNER.shape[0] / K)
    face.hang(NICHE, inner, NICHE_FOOT)
    face.hang(TORCH, posts[1], TORCH_FOOT)
    torches.append([round(posts[1], 3), round((TORCH_FOOT - TORCH.shape[0] / K * 0.8) / T, 3)])
walls = shell.save('Buildings/AbbeyTombWalls.png')

# ------------------------------------------------------------------------------------------------ the dais
# two steps of the kit's stone across the head's row (eight cells by one): the upper a band of long stones lit along its
# edge, its riser in shade; the lower the same, a little darker, its riser darker still where it meets the floor
DW, DH = 8 * P, P
dais = np.zeros((DH, DW, 4), np.uint8)
up = band(BRICKS, MORTAR, HEAD_L * K, HEAD_FOOT * K, DW, 6 * K, 11, 1.02)
low = band(BRICKS, MORTAR, HEAD_L * K + 37, HEAD_FOOT * K + 8 * K, DW, 6 * K, 12, 0.9)
dais[:6 * K, :, :3] = up.clip(0, 255).astype(np.uint8)
dais[6 * K:8 * K, :, :3] = (up[-1:] * 0.55).clip(0, 255).astype(np.uint8)
dais[8 * K:14 * K, :, :3] = low.clip(0, 255).astype(np.uint8)
dais[14 * K:, :, :3] = (low[-1:] * 0.45).clip(0, 255).astype(np.uint8)
dais[..., 3] = 255

# ------------------------------------------------------------------------------------------------ the runner
# four cells wide and ten long, from the dais's foot down into the door's passage; drawn at two pixels of K to its
# grain, so it is pixel art as the user's pictures are
G = 2
CW, CH = 4 * P // G, 10 * P // G
yy, xx = np.mgrid[0:CH, 0:CW]
U = P // G                                         # a cell, in grain
X0, X1 = round(0.25 * U), round(3.75 * U)          # its edges
END_Y = round(9.35 * U)                            # where its weave ends and its threads begin


def smooth(scale: float, seed: int) -> np.ndarray:
    """Value noise in [0, 1) at `scale` grains, smoothed."""
    n = hsh((xx / scale).astype(int), (yy / scale).astype(int), seed)
    return ndimage.gaussian_filter(n, scale * 0.6)


inside = (xx >= X0) & (xx < X1) & (yy < END_Y)
# (its long edges eaten a little, here and there)
for side, x in (('w', X0), ('e', X1 - 1)):
    bite = (hsh(yy // 3, 1 if side == 'w' else 2, 51) < 0.18) & (np.abs(xx - x) < 1 + (hsh(yy // 3, 3, 52) * 2).astype(int))
    inside &= ~bite
# the threads of its foot: each a grain wide, long or short, a few gone
threads = (yy >= END_Y) & (xx >= X0) & (xx < X1) & (yy < END_Y + 2 + (hsh(xx, 0, 53) * 9).astype(int)) & (hsh(xx, 1, 54) > 0.15)
mask = inside | threads

base = rgb('#632b26')
deep = rgb('#471d1b')
light = rgb('#76392f')
dust = rgb('#8c6452')
n1, n2 = smooth(10, 61), smooth(4, 62)
col = base + (light - base) * (n1[..., None] - 0.4).clip(0, 1) * 1.6 - (base - deep) * (0.45 - n1[..., None]).clip(0, 1) * 1.6
col = col * (1 + (hsh(xx, yy, 63) - 0.5)[..., None] * 0.07)
# worn paler down its middle, where the feet went, and dustier toward its foot
mid = (X0 + X1) / 2
worn = np.exp(-((xx - mid) / (0.75 * U)) ** 2) * (0.25 + 0.35 * n2) + (yy / CH) * 0.15
col = col + (dust - col) * worn[..., None].clip(0, 0.55)
# stains, dark, where something was spilt or the damp lay; threadbare patches, paler, the weave showing through them
stain = smooth(13, 64)
col = np.where((stain > 0.6)[..., None], col * (1 - (stain[..., None] - 0.6).clip(0, 0.1) * 3), col)
bare = smooth(7, 65)
patch = (bare > 0.58)[..., None]
col = np.where(patch, col + (dust - col) * 0.3, col)
weave = (yy % 2 == 0)[..., None]
col = np.where(weave, col * np.where(patch, 0.88, 0.96), col)
# its edges darker, and its head where it lies under the dais's step
edge = np.minimum(xx - X0, X1 - 1 - xx)
col = np.where((edge < 3)[..., None], col * 0.78, col)
col = np.where((yy < 3)[..., None], col * 0.72, col)

# the thorns along each edge, woven in gold gone brown, rubbed away in places
GOLD = rgb('#a46c3b')
for x_edge, sign, ph in ((X0, 1, 0.0), (X1 - 1, -1, 1.7)):
    cx = x_edge + sign * (0.33 * U) + 2.4 * np.sin(yy / 6.5 + ph)
    vine = (np.abs(xx - cx) < 1.0) & (yy > 4) & (yy < END_Y - 3)
    k = yy % 9
    out = sign * np.where((yy // 9) % 2 == 1, 1, -1)
    spike = (k < 3) & (np.abs(xx - (cx + out * (1 + k))) < 0.8) & (yy > 4) & (yy < END_Y - 3)
    worn_away = smooth(5, 70 + int(ph * 10)) < 0.36
    v = (vine | spike) & ~worn_away
    col = np.where(v[..., None], col * 0.25 + GOLD * 0.75, col)

# the thorns' ring in its middle, in the same faded gold
ring = np.array(Image.fromarray(THORNS).resize((THORNS.shape[1] // G, THORNS.shape[0] // G), Image.NEAREST))
rh, rw = ring.shape[:2]
ry, rx = round(4.75 * U - rh / 2), round(mid - rw / 2)
rm = ring[..., 3] > 0
rl = (ring[..., :3].astype(float) @ np.array([0.299, 0.587, 0.114])) / 160
sub = col[ry:ry + rh, rx:rx + rw]
sub[rm] = sub[rm] * 0.1 + (GOLD * 1.15 * rl[rm, None].clip(0.8, 1.3)) * 0.9

# holes worn through it to the floor, ragged, their lips frayed paler and the cloth about them darker
holes = np.zeros(mask.shape, bool)
for i, (cx_, cy_, r) in enumerate(((0.95, 3.2, 4.4), (2.6, 6.9, 5.0), (0.95, 7.7, 3.6), (3.05, 1.4, 3.4))):
    px_, py_ = cx_ * U, cy_ * U
    ragged = (smooth(1.5, 80 + i) - 0.5) * 2.4
    d = np.hypot((xx - px_) * 1.5, (yy - py_) * 0.75) + ragged
    holes |= d < r
    col = np.where(((d >= r) & (d < r + 1.3))[..., None], col * 0.4 + dust * 0.6, col)
    col = np.where(((d >= r + 1.3) & (d < r + 3))[..., None], col * 0.82, col)
mask &= ~holes
# its threads: the warp, a shade lighter or darker each
col = np.where(threads[..., None], (base * 0.8 + dust * 0.2) * (0.85 + 0.3 * hsh(xx, 2, 55))[..., None], col)
# dust lying on it
specks = hsh(xx, yy, 66) < 0.02
col = np.where(specks[..., None], col * 0.6 + dust * 0.4, col)

carpet_g = np.zeros((CH, CW, 4), np.uint8)
carpet_g[..., :3] = col.clip(0, 255).astype(np.uint8)
carpet_g[..., 3] = mask * 255
carpet = np.repeat(np.repeat(carpet_g, G, 0), G, 1)

# ------------------------------------------------------------------------------------------------ the sheet
SARCS = {'sarcophagus_effigy': SARC_EFFIGY, 'sarcophagus_effigy_e': SARC_EFFIGY[:, ::-1], 'sarcophagus_thorns': SARC_THORNS, 'sarcophagus_thorns_w': SARC_THORNS[:, ::-1]}
sheet_ = np.zeros((10 * P, 4 * P + 8 * P, 4), np.uint8)
sheet_[:, :4 * P] = carpet
sheet_[:P, 4 * P:12 * P] = dais
buildings = {
    'carpet': {'img': f'lsw/{PIECES_OUT}', 'w': 4, 'd': 10, 'doors': [], 'ground': True, 'pixelsPerTile': P, 'slices': [{'row': 9, 'col': 0, 'tw': 4, 'th': 10, 'x': 0, 'y': 0, 'grid': ['....'] * 10}]},
    'dais': {'img': f'lsw/{PIECES_OUT}', 'w': 8, 'd': 1, 'doors': [], 'ground': True, 'pixelsPerTile': P, 'slices': [{'row': 0, 'col': 0, 'tw': 8, 'th': 1, 'x': 4 * P, 'y': 0, 'grid': ['........']}]},
}
for i, (name, img) in enumerate(SARCS.items()):
    x, y = 4 * P + i * 2 * P, 2 * P
    cell = np.zeros((2 * P, 2 * P, 4), np.uint8)
    paste(cell, img, (2 * P - img.shape[1]) // 2, 2 * P - K - img.shape[0])
    sheet_[y:y + 2 * P, x:x + 2 * P] = cell
    buildings[name] = {'img': f'lsw/{PIECES_OUT}', 'w': 2, 'd': 1, 'doors': [], 'pixelsPerTile': P, 'slices': [{'row': 0, 'col': 0, 'tw': 2, 'th': 2, 'x': x, 'y': y, 'grid': ['  ', '##']}]}
# the loose bones: each on a canvas of two cells by two, turned and set off its middle by chance (its own seed), so the
# four lie as they fell, never in a row
for i, b in enumerate(LOOSE):
    img = Image.fromarray(b).rotate(float(hsh(i, 1, 91) * 360), resample=Image.NEAREST, expand=True)
    if hsh(i, 2, 92) < 0.5:
        img = img.transpose(Image.FLIP_LEFT_RIGHT)
    a = np.array(img)
    cell = np.zeros((2 * P, 2 * P, 4), np.uint8)
    dx, dy = (hsh(i, 3, 93) - 0.5) * P * 0.9, (hsh(i, 4, 94) - 0.5) * P * 0.9
    paste(cell, a, round(P - a.shape[1] / 2 + dx), round(P - a.shape[0] / 2 + dy))
    x, y = 4 * P + i * 2 * P, 4 * P
    sheet_[y:y + 2 * P, x:x + 2 * P] = cell
    buildings[f'bones_{i}'] = {'img': f'lsw/{PIECES_OUT}', 'w': 2, 'd': 2, 'doors': [], 'ground': True, 'pixelsPerTile': P, 'slices': [{'row': 1, 'col': 0, 'tw': 2, 'th': 2, 'x': x, 'y': y, 'grid': ['..', '..']}]}
Image.fromarray(sheet_).save(LSW / PIECES_OUT, optimize=True)
print('→', LSW / PIECES_OUT)

INDEX.write_text(json.dumps({
    'walls': walls,
    'buildings': buildings,
    # where the map's own lights answer the wall's pictures (cells): the torches' flames
    'torches': torches,
}, indent=1) + '\n')
print('→', INDEX)
