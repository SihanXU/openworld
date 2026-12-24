"""The candle library (2026-12-05): every candle, candlestick, candelabrum and wall light the game has, one number for each
drawing of the user's, so a new map takes its candles from here by number (the user's word: "以后我就只从这个蜡烛库里调用
蜡烛").

An entry is one original drawing, shown as it is on the user's sheet (cut from it, its background cleared), and under it
every way the game uses it: which pack cuts it, at what size in the game (game pixels; a cell is 16), on which map. One
drawing made several sizes for several rooms is one entry (the Rest's candelabrum serves six of them). The cold pictures
of #01–#04 are the lit ones with the flame taken out by their scripts, not drawings of their own; a pair turned west
and east is the one picture set either side.

    python3 games/openworld/tools/src/art/candle-library.py
      → tools/src/art/library/candles.png  (the sheet)
      → tools/src/art/library/candles.json (number → its drawing, and each use: pack, pieces, size, where)
"""
from __future__ import annotations

import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

from crypt_cut import sheet, peel

ART = Path(__file__).resolve().parent
GAME = ART.parents[2]
OUT = ART / 'library'
FONT = '/usr/share/fonts/google-noto-cjk/NotoSansCJK-Medium.ttc'

# number: (name, (the user's sheet, its box there), [(pack, [pieces], where) …]); a use with no pack is drawn into a
# wall's picture (its size given)
ENTRIES = [
    ('单支蜡烛·素', ('lights/sheet-a.png', (189, 640, 439, 878)), [
        ('lights', ['candles_plain_lit', 'candles_plain'], '普通房间的蜡烛（默认）')]),
    ('单支蜡烛·华丽', ('lights/sheet-a.png', (568, 595, 860, 922)), [
        ('lights', ['candles_rich_lit', 'candles_rich'], '富人房间；至圣所')]),
    ('小烛台', ('lights/sheet-a.png', (1021, 540, 1216, 931)), [
        ('lights', ['candelabrum_lit', 'candelabrum'], '富人房间；至圣所（与 #02 成套）')]),
    ('木座三烛', ('firstlight-chapel/sheet.png', (1221, 293, 1333, 394)), [
        ('firstlight-chapel', ['candles', 'candles_cold'], '初原村礼拜堂；修道院地下墓室；院长墓穴')]),
    ('初曙蜡烛 A', ('first-dawn-chapel/extras.png', (362, 206, 551, 701)), [
        ('first-dawn-chapel', ['candle_a'], '初曙礼拜堂')]),
    ('初曙蜡烛 B', ('first-dawn-chapel/extras.png', (713, 219, 902, 701)), [
        ('first-dawn-chapel', ['candle_b'], '初曙礼拜堂')]),
    ('三头金烛台', ('rest-chapel/sheet.png', (1193, 144, 1323, 402)), [
        ('rest-chapel', ['candelabrum'], '歇息礼拜堂'),
        ('nailgate-chapel', ['candelabrum'], '钉门村礼拜堂'),
        ('scourge-undercroft', ['candelabrum'], '鞭笞院地下室'),
        ('fairweight-chapel', ['candelabrum'], '公秤镇礼拜堂'),
        ('whiteveil-church', ['candelabrum_w', 'candelabrum_e'], '白纱修道院教堂'),
        ('whiteveil-church', ['candles'], '白纱修道院教堂小礼拜堂')]),
    ('鞭笞院高烛台', ('scourge-chapel/sheet.png', (1035, 118, 1111, 426)), [
        ('scourge-chapel', ['candle'], '鞭笞院礼拜堂')]),
    ('至圣大殿三头高烛台', ('holyhall-nave/rail.png', (937, 53, 1113, 525)), [
        ('holyhall-nave', ['candelabrum_w', 'candelabrum_e'], '至圣大殿祭坛两侧'),
        ('boneisle-reliquary', ['candelabrum'], '圣髑室'),
        ('beneath-altar', ['candelabrum'], '坛下')]),
    ('至圣大殿五头烛台', ('holyhall-nave/rail.png', (396, 22, 642, 525)), [
        ('holyhall-nave', ['candelabrum_aisle_w', 'candelabrum_aisle_e'], '至圣大殿侧廊'),
        ('holyhall-nave', ['candelabrum_tall'], '日泉修道院（主题）'),
        ('sunwell-nave', ['candelabrum'], '日泉修道院中殿侧廊')]),
    ('金盘三烛', ('holyhall-nave/windows.png', (78, 873, 216, 1027)), [
        ('holyhall-nave', ['candles_w', 'candles_e'], '至圣大殿'),
        ('boneisle-reliquary', ['candles'], '圣髑室地上')]),
    ('壁挂火把', ('scourge-undercroft/sheet.png', (529, 1052, 623, 1251)), [
        (None, ['8 × 17'], '鞭笞院地下室、修道院地下墓室、院长墓穴、圣髑室的墙上（画在各自的墙图里）')]),
]

COLS, CARD_W, PIC_H = 4, 470, 250
BG, CARD, INK, DIM, GOLD, LINE = (24, 23, 28), (44, 42, 50), (236, 232, 222), (150, 146, 156), (226, 190, 120), (70, 68, 78)
big, mid, small = (ImageFont.truetype(FONT, s, index=2) for s in (30, 18, 14))   # (index 2: the simplified Chinese face)


def pack(name: str) -> dict:
    return json.loads((GAME / f'client/src/{name}.json').read_text())


def original(path: str, box: tuple[int, int, int, int]) -> Image.Image:
    """The drawing as it is on the user's sheet: cut, its fringe peeled and faint background cleared, cropped to it."""
    x0, y0, x1, y1 = box
    a = peel(sheet(ART / path)[y0:y1, x0:x1])
    ys, xs = np.nonzero(a[..., 3])
    return Image.fromarray(a[ys.min():ys.max() + 1, xs.min():xs.max() + 1])


def uses_of(uses) -> list[tuple[str, str, dict]]:
    """Each use as words: where, its size in the game, its pack and pieces; and as the index has it."""
    out = []
    for pk, pieces, where in uses:
        if pk is None:
            out.append((where, f'游戏内 {pieces[0]} px', {'where': where, 'size_px': pieces[0], 'pack': None}))
            continue
        j = pack(pk)
        p = j['pieces'][pieces[0]]
        w, h = round(p['w'] * j['scale']), round(p['h'] * j['scale'])
        out.append((where, f'游戏内 {w}×{h} px · {pk} · {" / ".join(pieces)}',
                    {'where': where, 'size_px': f'{w}x{h}', 'pack': f'client/src/{pk}.json', 'img': j['img'], 'pieces': pieces}))
    return out


def wrap(d: ImageDraw.ImageDraw, words: str, font, width: int) -> list[str]:
    lines, line = [], ''
    for ch in words:
        if d.textlength(line + ch, font=font) > width:
            lines.append(line)
            line = ''
        line += ch
    return lines + [line]


# (each row's cards as tall as the most uses in that row need)
probe = ImageDraw.Draw(Image.new('RGB', (1, 1)))
def text_lines(uses) -> int:
    return sum(len(wrap(probe, f'· {w}', small, CARD_W - 40)) + len(wrap(probe, s, small, CARD_W - 52)) for w, s, _ in uses_of(uses))
rows = (len(ENTRIES) + COLS - 1) // COLS
ROW_H = [84 + PIC_H + 50 + max(text_lines(u) for _, _, u in ENTRIES[r * COLS:(r + 1) * COLS]) * 19 + 20 for r in range(rows)]
ROW_Y = [70 + sum(h + 16 for h in ROW_H[:r]) for r in range(rows)]
img = Image.new('RGBA', (COLS * (CARD_W + 16) + 24, ROW_Y[-1] + ROW_H[-1] + 30), BG)
d = ImageDraw.Draw(img)
d.text((24, 18), '蜡烛库', font=big, fill=INK)
d.text((150, 30), '一个编号 = 你的一张原画（从素材图上裁下，原样）；下面是游戏里每一处用它的地方和实际尺寸（游戏像素，1 格 = 16）', font=small, fill=DIM)
index = {}
for n, (name, (src, box), uses) in enumerate(ENTRIES, 1):
    r = (n - 1) // COLS
    cx, cy = 20 + ((n - 1) % COLS) * (CARD_W + 16), ROW_Y[r]
    d.rounded_rectangle((cx, cy, cx + CARD_W, cy + ROW_H[r]), 10, fill=CARD)
    d.text((cx + 14, cy + 6), f'#{n:02d}', font=big, fill=GOLD)
    d.text((cx + 90, cy + 16), name, font=mid, fill=INK)
    # the drawing, as large as the card allows, standing on its line
    o = original(src, box)
    k = min(PIC_H / o.height, (CARD_W - 60) / o.width, 1.0)
    pic = o.resize((max(1, round(o.width * k)), max(1, round(o.height * k))), Image.LANCZOS)
    foot = cy + 70 + PIC_H
    img.alpha_composite(pic, (cx + (CARD_W - pic.width) // 2, foot - pic.height))
    d.line((cx + 20, foot + 6, cx + CARD_W - 20, foot + 6), fill=LINE, width=1)
    d.text((cx + 14, foot + 14), f'原画：{src}  {box}', font=small, fill=DIM)
    ly = foot + 44
    rec = []
    for where, size, r in uses_of(uses):
        for line in wrap(d, f'· {where}', small, CARD_W - 40):
            d.text((cx + 14, ly), line, font=small, fill=INK)
            ly += 19
        for line in wrap(d, size, small, CARD_W - 52):
            d.text((cx + 26, ly), line, font=small, fill=DIM)
            ly += 19
        rec.append(r)
    index[f'{n:02d}'] = {'name': name, 'drawing': {'sheet': f'tools/src/art/{src}', 'box': list(box)}, 'uses': rec}

OUT.mkdir(exist_ok=True)
img.convert('RGB').save(OUT / 'candles.png', optimize=True)
(OUT / 'candles.json').write_text(json.dumps(index, ensure_ascii=False, indent=1) + '\n')
print('→', OUT / 'candles.png', img.size)
print('→', OUT / 'candles.json', len(index), 'entries')
