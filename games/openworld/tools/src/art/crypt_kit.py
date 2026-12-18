"""The crypts' kit (2026-12-01): what every crypt and ossuary of the series is built of, made once and laid by rule, as a
tileset is, rather than painted again for each map.

- The floors (Tiles/Crypt.png, catalog.ts `crypt_floor`, `crypt_aisle`): ground tiles on the game's own grid, sixteen
  pixels to the cell, each a whole cell of flagstones whose joints run along its top and west edges (so any tile lies
  against any other, the next one's joints closing it east and south). Each ground a block in the blob layout of the
  renderer (ground.ts BLOB47) whose every place holds a whole tile, and whose fifth row's first four hold four more:
  laid with no edge against anything (catalog `edgeOn: []`), a cell takes one of five, each as often as the rest.
- The walls: a crypt's north face dressed from its bare shell (tools/src/art/arch draws the plan's walls) at four pixels
  to the game's one, as the chapels' walls are: courses of the user's own bricks (cut from their brick sample along its
  mortar, `brick_bank`, and laid again course by course, `masonry`, so a wall of any length is theirs without a seam),
  under a coping and over a plinth of the same bricks made long; the shell's other faces (its sides, its foot) coloured
  as the kit's stone; on it, pilasters between bays, by rule (`bays`), and what each map hangs in them, as painted.

The floors' palettes are the user's own (abbey-crypt/sheet.png: its dark flags, its pale flags), the stones drawn here to
the ground's grid.
"""
from __future__ import annotations

import json
from pathlib import Path

import numpy as np
from PIL import Image

from crypt_cut import ART, K

GAME = ART.parents[2]
LSW = GAME / 'public/assets/lsw'
T = 16

BLOB47 = {
    0: (3, 3), 1: (3, 2), 4: (0, 3), 5: (4, 3), 7: (0, 2), 16: (3, 0), 17: (3, 1), 20: (4, 0), 21: (4, 4),
    23: (4, 1), 28: (0, 0), 29: (4, 2), 31: (0, 1), 64: (2, 3), 65: (7, 3), 68: (1, 3), 69: (8, 3), 71: (6, 3),
    80: (7, 0), 81: (7, 4), 84: (8, 0), 85: (8, 4), 87: (9, 3), 92: (6, 0), 93: (9, 2), 95: (6, 4), 112: (2, 0),
    113: (7, 2), 116: (5, 0), 117: (10, 2), 119: (9, 1), 124: (1, 0), 125: (8, 2), 127: (6, 2), 193: (2, 2),
    197: (5, 3), 199: (1, 2), 209: (7, 1), 213: (10, 3), 215: (8, 1), 221: (9, 0), 223: (6, 1), 241: (2, 1),
    245: (5, 4), 247: (5, 1), 253: (5, 2), 255: (1, 1),
}
FILLS = [(0, 4), (1, 4), (2, 4), (3, 4)]


def rgb(h: str) -> np.ndarray:
    return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)


def hsh(x, y, s: int):
    """A number in [0, 1) for integer arrays (or ints) x, y and a seed."""
    x = np.asarray(x, np.int64)
    y = np.asarray(y, np.int64)
    h = (x * 374761393 + y * 668265263 + s * 2147483647) & 0xFFFFFFFF
    h = ((h ^ (h >> 13)) * 1274126177) & 0xFFFFFFFF
    return ((h ^ (h >> 16)) & 0xFFFFFF) / float(1 << 24)


# ------------------------------------------------------------------------------------------------ flagstones
# the user's dark flags (darkest to lightest) and their joint; a rusted stone among them; the pale flags of the aisle
DARK = [rgb(c) for c in ('#564843', '#5a4b46', '#5e4e47', '#625149', '#68554b')]
DARK_JOINT = rgb('#3a302e')
RUST = [rgb('#674a40'), rgb('#6c4b3f')]
PALE = [rgb(c) for c in ('#977a65', '#9d7f68', '#a3836c', '#a98870', '#af8e73')]
PALE_JOINT = rgb('#5f4b40')

# each tile's stones (x0, y0, x1, y1 in the cell), its joints along each stone's top and west edges
# (most cells one stone, as the mock-up's floor is: the split ones break the grid without busying it)
DARK_TILES = [
    [(0, 0, 16, 16)],
    [(0, 0, 16, 16)],
    [(0, 0, 16, 16)],
    [(0, 0, 16, 10), (0, 10, 16, 16)],
    [(0, 0, 10, 16), (10, 0, 16, 16)],
]
PALE_TILES = [
    [(0, 0, 16, 16)],
    [(0, 0, 16, 16)],
    [(0, 0, 16, 16)],
    [(0, 0, 16, 16)],
    [(0, 0, 16, 11), (0, 11, 16, 16)],
]


def stone_tile(stones, tones, joint, seed: int, rust: int = -1, crack: bool = False, lit: float = 9, mottle: float = 5) -> np.ndarray:
    """One cell of flagstones: each stone a tone of its own, lit along its top and west, shaded along its foot and east,
    its corners rounded into the joints, a mottle through it; `rust` the stone that is rusted; `crack` a hairline across
    the first."""
    a = np.zeros((T, T, 4), np.uint8)
    out = np.zeros((T, T, 3))
    out[:] = joint
    yy, xx = np.mgrid[0:T, 0:T]
    for i, (x0, y0, x1, y1) in enumerate(stones):
        pal = RUST if i == rust else tones
        base = pal[int(hsh(i, seed, 3) * len(pal))]
        m = (xx >= x0 + 1) & (xx < x1) & (yy >= y0 + 1) & (yy < y1)
        k = np.zeros((T, T))
        k += (hsh(xx, yy, seed * 7 + i) - 0.5) * mottle * 2
        k += (hsh(xx // 2, yy // 2, seed * 11 + i) - 0.5) * mottle * 1.6
        k = np.where(yy == y0 + 1, k + lit, k)
        k = np.where((xx == x0 + 1) & (yy > y0 + 1), k + lit * 0.5, k)
        k = np.where(yy == y1 - 1, k - lit * 0.8, k)
        k = np.where((xx == x1 - 1) & (yy < y1 - 1), k - lit * 0.5, k)
        col = base[None, None, :] + k[..., None]
        out = np.where(m[..., None], col, out)
        # the corners rounded: the stone's corner pixels half into the joint
        for cx, cy in ((x0 + 1, y0 + 1), (x1 - 1, y0 + 1), (x0 + 1, y1 - 1), (x1 - 1, y1 - 1)):
            if 0 <= cx < T and 0 <= cy < T:
                out[cy, cx] = (out[cy, cx] + joint) / 2
        # a pore or two
        pores = m & (hsh(xx, yy, seed * 13 + i) < 0.025)
        out = np.where(pores[..., None], base * 0.86, out)
    if crack:
        x0, y0, x1, y1 = stones[0]
        x, y = x0 + 3 + int(hsh(seed, 1, 5) * 4), y0 + 2
        for _ in range(9):
            if x0 < x < x1 - 1 and y0 < y < y1 - 1:
                out[y, x] = (out[y, x] * 0.55 + joint * 0.45)
            y += 1
            x += (1 if hsh(seed, y, 6) < 0.5 else 0)
    a[..., :3] = out.clip(0, 255).round().astype(np.uint8)
    a[..., 3] = 255
    return a


def ground_block(tiles: list[np.ndarray]) -> np.ndarray:
    """A block of the blob layout (11 by 5 cells) every place of which is a whole tile: the first tile in the blob's
    places, the other four in the fifth row's first four (the renderer's `fills`)."""
    blk = np.zeros((5 * T, 11 * T, 4), np.uint8)
    for c, r in BLOB47.values():
        blk[r * T:(r + 1) * T, c * T:(c + 1) * T] = tiles[0]
    for (c, r), t in zip(FILLS, tiles[1:]):
        blk[r * T:(r + 1) * T, c * T:(c + 1) * T] = t
    return blk


def floors() -> dict:
    """Tiles/Crypt.png: the dark flags (block at column 0) and the pale aisle (block at column 11)."""
    dark = [stone_tile(s, DARK, DARK_JOINT, 40 + i, mottle=4) for i, s in enumerate(DARK_TILES)]
    pale = [stone_tile(s, PALE, PALE_JOINT, 60 + i, crack=i == 2, lit=10, mottle=3.5) for i, s in enumerate(PALE_TILES)]
    img = np.concatenate([ground_block(dark), ground_block(pale)], 1)
    Image.fromarray(img).save(LSW / 'Tiles/Crypt.png', optimize=True)
    print('→', LSW / 'Tiles/Crypt.png', img.shape[1], 'x', img.shape[0])
    return {'img': 'lsw/Tiles/Crypt.png', 'crypt_floor': [0, 0], 'crypt_aisle': [11, 0]}


def rust_stone() -> np.ndarray:
    """A rusted flag, a whole cell, laid over the dark floor here and there (a decal: the floor's tiles stay plain)."""
    return stone_tile([(0, 0, 16, 16)], DARK, DARK_JOINT, 90, rust=0, mottle=4)


# ------------------------------------------------------------------------------------------------ the walls
# (at K pixels to the game's one, as the chapels' walls are, so what hangs on them is the user's own picture as painted)
COPING_DARK = rgb('#4e3f39')
CEILING = rgb('#2a2127')
CEILING_FAR = rgb('#1d171b')
COURSE = 6 * K   # a course of brick, its mortar counted in
MORTAR_W = 3     # (pixels at K)


def brick_bank(src: np.ndarray, box: tuple[int, int, int, int]) -> tuple[list[np.ndarray], np.ndarray]:
    """The user's bricks: their brick sample cut along its mortar (the rows, then each course's columns, darker than the
    bricks), each whole brick of an ordinary length kept as painted; and the mortar's own colour."""
    x0, y0, x1, y1 = box
    p = src[y0:y1, x0:x1]
    lum = p[..., :3].astype(float) @ np.array([0.299, 0.587, 0.114])

    def runs(mask: np.ndarray) -> list[tuple[int, int]]:
        out, i = [], 0
        while i < len(mask):
            if mask[i]:
                j = i
                while j < len(mask) and mask[j]:
                    j += 1
                out.append((i, j))
                i = j
            else:
                i += 1
        return out

    bank = []
    for a, b in runs(lum.mean(1) >= 85):
        if b - a < 20:
            continue
        cols = lum[a:b].mean(0)
        for c, d in runs(cols >= 85):
            if 40 <= d - c <= 100 and c > 0 and d < len(cols):
                bank.append(p[a:b, c:d])
    mortar = np.median(p[lum < 75][:, :3], axis=0)
    return bank, mortar


def masonry(bank: list[np.ndarray], mortar: np.ndarray, x0: int, y0: int, w: int, h: int, seed: int, course: int = COURSE,
            stretch: float = 1.0, tone: float = 1.0) -> np.ndarray:
    """A face of the user's bricks laid in courses `course` high (K pixels), each course set over by its own amount, each
    brick one of the bank (made the course's height, its length kept in proportion, `stretch` longer); (x0, y0) where the
    face lies on the map at K, so faces laid apart meet as one wall. RGB, w by h."""
    out = np.zeros((h, w, 3))
    out[:] = mortar
    bh = course - MORTAR_W
    sized = [np.array(Image.fromarray(b).convert('RGB').resize((max(8, round(b.shape[1] * bh / b.shape[0] * stretch)), bh), Image.LANCZOS)).astype(float) for b in bank]
    first = (y0 // course) * course
    for cy in range(first, y0 + h, course):
        c = cy // course
        x = -int(hsh(c, seed, 91) * 60) - 60
        n = 0
        while x < x0 + w:
            b = sized[int(hsh(c * 131 + n, seed, 92) * len(sized))]
            bw = b.shape[1]
            # (laid on the map: the part of it within the face)
            X0, X1 = max(x, x0), min(x + bw, x0 + w)
            Y0, Y1 = max(cy, y0), min(cy + bh, y0 + h)
            if X1 > X0 and Y1 > Y0:
                out[Y0 - y0:Y1 - y0, X0 - x0:X1 - x0] = b[Y0 - cy:Y1 - cy, X0 - x:X1 - x] * tone
            x += bw + MORTAR_W
            n += 1
    return out


COPING_LIT = rgb('#d6b696')


def band(bank: list[np.ndarray], mortar: np.ndarray, x0: int, y0: int, w: int, h: int, seed: int, tone: float,
         lit: np.ndarray = COPING_LIT, dark: np.ndarray = COPING_DARK) -> np.ndarray:
    """A band of long dressed stones `h` high (a coping, a plinth): the user's bricks made long, lit along the top (`lit`),
    a dark line under them (`dark`)."""
    out = masonry(bank, mortar, x0, y0 - (y0 % (h + 1)), w, h + (y0 % (h + 1)), seed, course=h + 1, stretch=2.2, tone=tone)
    out = out[-h:] if out.shape[0] > h else out
    out = out.copy()
    out[:2] = out[:2] * 0.55 + lit * 0.45
    out[-MORTAR_W:] = dark
    return out


# the bare shell's colours (arch/materials.ts) → the kit's: its stone, its rims and its dark
SHELL_TO_KIT = {
    (162, 168, 170): '#8a6e5a', (125, 131, 135): '#6a5549', (198, 203, 201): '#a6876d', (230, 233, 230): '#b8977a',
    (88, 94, 100): '#4b3d38', (244, 242, 238): '#c3a183', (42, 37, 48): '#2a2127', (30, 27, 35): '#211a1f',
    (20, 27, 27): '#171214',
}


def recolour(a: np.ndarray, table: dict | None = None, tint: tuple[float, float, float] = (1.0, 0.82, 0.7)) -> np.ndarray:
    """The bare shell's flat colours turned to the kit's, or to `table`'s (any it does not know made grey of `tint` by
    their lightness)."""
    out = a.copy()
    known = np.zeros(a.shape[:2], bool)
    for src, dst in (table or SHELL_TO_KIT).items():
        m = (a[..., 0] == src[0]) & (a[..., 1] == src[1]) & (a[..., 2] == src[2]) & (a[..., 3] > 0)
        out[m, :3] = rgb(dst).astype(np.uint8)
        known |= m
    rest = (a[..., 3] > 0) & ~known
    lum = a[..., :3].astype(float) @ np.array([0.299, 0.587, 0.114])
    out[rest, :3] = (lum[rest, None] * np.array(tint)).clip(0, 255).astype(np.uint8)
    return out


class Shell:
    """A hall's bare shell (client/src/buildings.json, its picture by tools/src/art/arch) to be dressed at K: its strips,
    each K times as large; its colours the kit's, or `table`'s (`recolour`)."""

    def __init__(self, key: str, table: dict | None = None, tint: tuple[float, float, float] = (1.0, 0.82, 0.7)):
        self.key = key
        self.spec = json.loads((GAME / 'client/src/buildings.json').read_text())['buildings'][key]
        bare = Image.open(LSW / f'Buildings/{key}.png').convert('RGBA')
        self.out = recolour(np.array(bare.resize((bare.width * K, bare.height * K), Image.NEAREST)), table, tint)
        self.by_row = {s['row']: s for s in self.spec['slices']}

    def strip(self, row: int) -> tuple[dict, np.ndarray]:
        """The strip of `row`: its spec and its dressed pixels at K (a view to write into)."""
        s = self.by_row[row]
        y0, x0, h, w = s['y'] * K, s['x'] * K, s['th'] * T * K, s['tw'] * T * K
        return s, self.out[y0:y0 + h, x0:x0 + w]

    @staticmethod
    def origin(s: dict) -> tuple[int, int]:
        """Where the strip's top-left lies on the map, in pixels at K."""
        return s['col'] * T * K, (s['row'] - s['th'] + 1) * T * K

    def save(self, out: str) -> dict:
        Image.fromarray(self.out).save(LSW / out, optimize=True)
        print('→', LSW / out, self.out.shape[1], 'x', self.out.shape[0])
        return {'img': f'lsw/{out}', 'pixelsPerTile': T * K, 'slices': [{**s, 'x': s['x'] * K, 'y': s['y'] * K} for s in self.spec['slices']]}


def paste(dst: np.ndarray, img: np.ndarray, x: int, y: int) -> None:
    """`img` laid over `dst` with its top-left at (x, y) (clipped), its alpha hard."""
    h, w = img.shape[:2]
    X0, Y0 = max(0, x), max(0, y)
    X1, Y1 = min(dst.shape[1], x + w), min(dst.shape[0], y + h)
    if X1 <= X0 or Y1 <= Y0:
        return
    src = img[Y0 - y:Y1 - y, X0 - x:X1 - x]
    m = src[..., 3] > 0
    dst[Y0:Y1, X0:X1][m] = src[m]


def column(piece: np.ndarray, height: int, cap: int, base: int) -> np.ndarray:
    """A column piece made `height` tall: its capital (`cap` rows) and base (`base` rows) as drawn, its shaft between
    stretched."""
    h = piece.shape[0]
    shaft = piece[cap:h - base]
    need = height - cap - base
    idx = (np.arange(need) * shaft.shape[0] / need).astype(int)
    return np.concatenate([piece[:cap], shaft[idx], piece[h - base:]], 0)


def bays(left: float, right: float, n: int) -> tuple[list[float], list[float]]:
    """A run of wall from `left` to `right` (cells) in `n` bays: the pilasters' middles (n + 1, at both ends) and the
    bays' middles between them."""
    step = (right - left) / n
    posts = [left + i * step for i in range(n + 1)]
    return posts, [left + (i + 0.5) * step for i in range(n)]


class Face:
    """A north face of a shell's strip dressed in the kit, from `left` to `right` (game pixels on the map): the dark of
    the vault over it from `ceil` (its first rows darker), a coping from `top`, the user's bricks, a plinth down to its
    `foot`; and what is hung on it. Whatever the shell's next strip draws over the face (its pilasters and ledges stand a
    row forward) is cleared from it, the kit's own pilasters being in this one."""

    def __init__(self, shell: Shell, row: int, left: int, right: int, ceil: int, top: int, foot: int,
                 bricks: list[np.ndarray], mortar: np.ndarray, cope: int = 5, plinth: int = 6, seed: int = 0,
                 ceiling: np.ndarray = CEILING, ceiling_far: np.ndarray = CEILING_FAR, lit: np.ndarray = COPING_LIT,
                 dark: np.ndarray = COPING_DARK):
        self.s, self.out = shell.strip(row)
        self.ox, self.oy = Shell.origin(self.s)
        self.left, self.right, self.top, self.foot = left, right, top, foot
        ox, oy, out = self.ox, self.oy, self.out
        L, R = left * K - ox, right * K - ox
        t, ce = top * K - oy, (top + cope) * K - oy
        pt, f, c = (foot - plinth) * K - oy, foot * K - oy, ceil * K - oy
        u8 = lambda a: a.clip(0, 255).astype(np.uint8)
        out[c:t, L:R, :3] = ceiling.astype(np.uint8)
        out[c:c + 3 * K, L:R, :3] = ceiling_far.astype(np.uint8)
        out[t:ce, L:R, :3] = u8(band(bricks, mortar, L + ox, t + oy, R - L, ce - t, 1 + seed, 1.08, lit, dark))
        out[ce:pt, L:R, :3] = u8(masonry(bricks, mortar, L + ox, ce + oy, R - L, pt - ce, seed))
        out[pt:f, L:R, :3] = u8(band(bricks, mortar, L + ox, pt + oy, R - L, f - pt, 2 + seed, 0.92, lit, dark))
        out[c:f, L:R, 3] = 255
        if row + 1 in shell.by_row:
            s2, fore = shell.strip(row + 1)
            fx, fy = Shell.origin(s2)
            gy, gx = np.mgrid[0:fore.shape[0], 0:fore.shape[1]]
            fore[(gx + fx >= left * K) & (gx + fx < right * K) & (gy + fy < foot * K)] = 0

    def hang(self, img: np.ndarray, mid: float, at: float) -> tuple[int, int]:
        """`img` hung on the face, its middle at `mid` (cells), its foot at row `at` (game pixels); where it went, in
        the strip's pixels."""
        x, y = round(mid * T * K - img.shape[1] / 2) - self.ox, round(at * K) - img.shape[0] - self.oy
        paste(self.out, img, x, y)
        return x, y
