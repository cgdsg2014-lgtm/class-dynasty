#!/usr/bin/env python3
"""《班级王朝》场景美术公共工具箱 —— 与教室 v2 同源的调色板、像素绘制原语。

所有场景（走廊/操场/办公室/家中/图书馆/天台）共用这里的：
  - 墨绿 + 暖木 + 米纸 + 暖金 的复古像素 RPG 色板
  - 1px 硬边描边、像素光斑、木纹/砖纹/瓷砖/草地纹理、窗景、标签牌等原语
不调用任何 AI/外部素材，全部 Pillow 逐像素绘制。
"""
from __future__ import annotations

import math
import os
import random
from PIL import Image, ImageDraw, ImageFont

# ---------------------------------------------------------------- palette (same family as classroom v2)
INK = (36, 28, 26, 255)
INK_SOFT = (58, 42, 34, 255)
OUTLINE = INK

PLASTER = (233, 213, 174, 255)
PLASTER_HI = (247, 231, 196, 255)
PLASTER_LO = (211, 184, 143, 255)
PLASTER_SH = (187, 158, 120, 255)

TEAL_DEEP = (26, 58, 52, 255)
TEAL_DARK = (24, 54, 49, 255)
TEAL_SHADE = (33, 72, 63, 255)
TEAL = (46, 98, 82, 255)
TEAL_MID = (64, 126, 104, 255)
TEAL_HI = (92, 158, 132, 255)
TEAL_LIGHT = (140, 193, 164, 255)

FLOOR_A = (206, 148, 92, 255)
FLOOR_B = (220, 164, 104, 255)
FLOOR_C = (196, 137, 84, 255)
FLOOR_D = (213, 155, 97, 255)
SEAM = (134, 84, 50, 255)
SEAM_DARK = (108, 65, 39, 255)
FLOOR_HI = (242, 194, 135, 255)
GRAIN = (176, 118, 71, 255)
GRAIN_DARK = (156, 100, 59, 255)
KNOT = (150, 96, 57, 255)

WOOD_DEEP = (69, 40, 28, 255)
WOOD_DARK = (96, 55, 36, 255)
WOOD = (135, 82, 48, 255)
WOOD_MID = (166, 104, 61, 255)
WOOD_LIGHT = (203, 139, 86, 255)
WOOD_HI = (234, 177, 113, 255)
WOOD_GLOW = (248, 205, 143, 255)

GOLD = (232, 178, 86, 255)
GOLD_HI = (250, 220, 144, 255)
GOLD_DARK = (160, 106, 48, 255)

CHALK_BOARD = (28, 67, 54, 255)
CHALK_BOARD_HI = (38, 86, 68, 255)
CHALK_BOARD_LO = (22, 55, 46, 255)
CHALK = (232, 238, 214, 240)
CHALK_SOFT = (170, 196, 172, 220)

PAPER = (250, 242, 220, 255)
PAPER_SH = (226, 211, 180, 255)
CREAM = (250, 244, 226, 255)
RED = (191, 75, 60, 255)
RED_HI = (230, 118, 92, 255)
RED_DARK = (132, 48, 42, 255)
BLUE = (76, 123, 161, 255)
BLUE_HI = (128, 174, 204, 255)
BLUE_DARK = (48, 82, 114, 255)
PURPLE = (133, 100, 160, 255)
ORANGE = (217, 139, 72, 255)
PINK = (232, 156, 166, 255)

HILL_FAR = (131, 172, 136, 255)
HILL_NEAR = (91, 141, 110, 255)
TREE_DARK = (47, 94, 74, 255)
TREE = (73, 128, 92, 255)
TREE_MID = (92, 151, 108, 255)
TREE_HI = (126, 174, 116, 255)

FONT_LABEL = "C:/Windows/Fonts/msyhbd.ttc"


def R(d, x1, y1, x2, y2, col):
    d.rectangle([int(x1), int(y1), int(x2), int(y2)], fill=col)


def P(d, x, y, col):
    d.point((int(x), int(y)), fill=col)


def line(d, x1, y1, x2, y2, col=None, width=1, fill=None):
    d.line([int(x1), int(y1), int(x2), int(y2)], fill=col if col is not None else fill, width=width)


def poly(d, pts, col=None, fill=None):
    d.polygon([(int(x), int(y)) for x, y in pts], fill=col if col is not None else fill)


def ellipse(d, x1, y1, x2, y2, fill=None, outline=None, width=1):
    d.ellipse([int(x1), int(y1), int(x2), int(y2)], fill=fill, outline=outline, width=width)


def mix(c1, c2, t):
    return tuple(int(c1[i] * (1 - t) + c2[i] * t) for i in range(3)) + (255,)


def shade(c, k):
    """k>0 lighten, k<0 darken (0..1)."""
    if k >= 0:
        return tuple(int(c[i] + (255 - c[i]) * k) for i in range(3)) + (255,)
    return tuple(int(c[i] * (1 + k)) for i in range(3)) + (255,)


def alpha(c, a):
    return (c[0], c[1], c[2], a)


def pixel_text(text: str, size: int, color=CHALK, threshold: int = 140) -> Image.Image:
    """微软雅黑粗体 → 1-bit 像素字（与教室黑板同一套阈值化；小字用 12px+ 保证笔画完整）。"""
    font = ImageFont.truetype(FONT_LABEL, size)
    bbox = font.getbbox(text)
    w = bbox[2] - bbox[0] + 4
    h = bbox[3] - bbox[1] + 4
    mask = Image.new("L", (w, h), 0)
    md = ImageDraw.Draw(mask)
    md.text((2 - bbox[0], 2 - bbox[1]), text, font=font, fill=255)
    out = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    src = mask.load()
    dst = out.load()
    for y in range(h):
        for x in range(w):
            if src[x, y] >= threshold:
                dst[x, y] = color
    return out


def plaque(img: Image.Image, text: str, cx: int, cy: int, size: int = 12, fg=CREAM, bg=TEAL_DEEP, border=GOLD, pad_x: int = 5, pad_y: int = 2, border_w: int = 1) -> tuple[int, int, int, int]:
    """在图上居中画一块带字的木/铜牌，返回矩形 (x1,y1,x2,y2)。"""
    t = pixel_text(text, size, fg)
    w, h = t.width + pad_x * 2, t.height + pad_y * 2
    x1, y1 = int(cx - w / 2), int(cy - h / 2)
    d = ImageDraw.Draw(img)
    d.rectangle([x1 - 1, y1 - 1, x1 + w, y1 + h], fill=alpha(INK, 120))
    R(d, x1, y1, x1 + w - 1, y1 + h - 1, bg)
    d.rectangle([x1, y1, x1 + w - 1, y1 + h - 1], outline=border, width=border_w)
    img.alpha_composite(t, (x1 + pad_x, y1 + pad_y))
    return (x1, y1, x1 + w - 1, y1 + h - 1)


def sign(img: Image.Image, text: str, cx: int, cy: int, size: int = 12, fg=INK, bg=CREAM, border=GOLD_DARK, **kw):
    """浅底深字的小标牌（用于墙上的指示/门牌）。"""
    return plaque(img, text, cx, cy, size=size, fg=fg, bg=bg, border=border, **kw)


# ---------------------------------------------------------------- textures
def wood_floor(img: Image.Image, x1: int, y1: int, x2: int, y2: int, row_h: int = 16, seed: int = 1, tone: int = 0) -> None:
    """蜂蜜橡木地板：错缝木板 + 木纹 + 节疤 + 高光/接缝（与教室 v2 同款语言）。"""
    rng = random.Random(seed)
    d = ImageDraw.Draw(img)
    palettes = [(FLOOR_A, FLOOR_B, FLOOR_C, FLOOR_D), ((190, 131, 82, 255), (204, 145, 92, 255), (180, 123, 76, 255), (198, 139, 87, 255)), ((219, 163, 106, 255), (230, 178, 121, 255), (208, 150, 96, 255), (224, 170, 113, 255))]
    tones = palettes[tone % len(palettes)]
    d.rectangle([x1, y1, x2, y2], fill=tones[0])
    row = 0
    for y in range(y1, y2 + 1, row_h):
        yb = min(y + row_h - 1, y2)
        col = tones[row % 4]
        R(d, x1, y, x2, yb, col)
        line(d, x1, y, x2, y, FLOOR_HI)
        line(d, x1, y + 1, x2, y + 1, shade(col, 0.06))
        if yb >= y + row_h - 1:
            line(d, x1, yb, x2, yb, SEAM)
            line(d, x1, yb - 1, x2, yb - 1, shade(col, -0.14))
        start = x1 + 8 + (row % 3) * 22
        xx = start
        while xx < x2:
            line(d, xx, y + 1, xx, yb - 1, SEAM)
            line(d, xx + 1, y + 2, xx + 1, yb - 2, FLOOR_HI)
            P(d, xx - 2, y + 4, SEAM_DARK)
            P(d, xx - 2, yb - 4, SEAM_DARK)
            xx += 62 + ((row * 7 + xx) % 28)
        for _ in range(max(2, (x2 - x1) // 96)):
            gx = rng.randint(x1 + 4, max(x1 + 5, x2 - 28))
            gy = rng.randint(y + 3, max(y + 3, yb - 3))
            gl = rng.randint(8, 26)
            line(d, gx, gy, min(gx + gl, x2 - 2), gy, GRAIN if rng.random() < 0.7 else GRAIN_DARK)
            if rng.random() < 0.45:
                line(d, gx + 4, gy + 1, min(gx + gl - 3, x2 - 2), gy + 1, FLOOR_HI)
        if row % 2 == 0:
            kx = rng.randint(x1 + 12, max(x1 + 13, x2 - 20))
            ky = rng.randint(y + 4, max(y + 4, yb - 5))
            ellipse(d, kx, ky, kx + 4, ky + 2, fill=KNOT)
            P(d, kx + 1, ky + 1, SEAM_DARK)
            P(d, kx + 2, ky + 1, SEAM_DARK)
        row += 1


def plaster_wall(img: Image.Image, x1: int, y1: int, x2: int, y2: int, seed: int = 2, base=PLASTER) -> None:
    rng = random.Random(seed)
    d = ImageDraw.Draw(img)
    R(d, x1, y1, x2, y2, base)
    for _ in range((x2 - x1) * (y2 - y1) // 90):
        px, py = rng.randint(x1, x2), rng.randint(y1, y2)
        P(d, px, py, shade(base, 0.1) if rng.random() < 0.55 else shade(base, -0.06))


def wainscot(img: Image.Image, x1: int, y1: int, x2: int, y2: int, top_rail: int = 3, bottom: int = 2) -> None:
    """墨绿护墙板：竖板 + 金色小钉 + 上下木线。"""
    d = ImageDraw.Draw(img)
    R(d, x1, y1, x2, y2, TEAL)
    if top_rail:
        R(d, x1, y1, x2, y1 + top_rail - 1, WOOD_DARK)
        line(d, x1, y1, x2, y1, WOOD_HI)
        line(d, x1, y1 + 1, x2, y1 + 1, WOOD_MID)
        line(d, x1, y1 + top_rail - 1, x2, y1 + top_rail - 1, WOOD_DEEP)
    y_top = y1 + top_rail
    for bx in range(x1, x2 + 1, 16):
        tone = TEAL_SHADE if ((bx - x1) // 16) % 2 == 0 else TEAL
        xb2 = min(bx + 14, x2)
        R(d, bx + 1, y_top + 1, xb2, y2, tone)
        line(d, bx + 1, y_top + 1, bx + 1, y2, TEAL_MID)
        line(d, xb2, y_top + 1, xb2, y2, TEAL_DEEP)
        line(d, bx, y1 + top_rail, bx, y2, TEAL_DEEP)
        if y2 - y_top > 8:
            line(d, bx + 4, y_top + 4, xb2 - 3, y_top + 4, TEAL_MID)
            line(d, bx + 4, y2 - 4, xb2 - 3, y2 - 4, TEAL_DEEP)
            P(d, (bx + xb2) // 2, (y_top + y2) // 2, GOLD_DARK)
    if bottom:
        R(d, x1, y2 - bottom + 1, x2, y2, WOOD_DARK)
        line(d, x1, y2 - bottom + 1, x2, y2 - bottom + 1, WOOD_HI)


def tile_floor(img: Image.Image, x1: int, y1: int, x2: int, y2: int, size: int = 32, base=(190, 182, 160, 255), alt=(176, 168, 146, 255), seam=(125, 116, 100, 255), seed: int = 3, speckle: int = 16) -> None:
    rng = random.Random(seed)
    d = ImageDraw.Draw(img)
    d.rectangle([x1, y1, x2, y2], fill=base)
    rows = (y2 - y1) // size + 1
    cols = (x2 - x1) // size + 1
    for r in range(rows):
        for c in range(cols):
            tx, ty = x1 + c * size, y1 + r * size
            R(d, tx, ty, min(tx + size - 1, x2), min(ty + size - 1, y2), alt if (r + c) % 2 else base)
            line(d, tx, ty, min(tx + size - 1, x2), ty, shade(base, 0.1))
            line(d, tx, ty, tx, min(ty + size - 1, y2), shade(base, 0.07))
            line(d, tx, min(ty + size - 1, y2), min(tx + size - 1, x2), min(ty + size - 1, y2), seam)
            line(d, min(tx + size - 1, x2), ty, min(tx + size - 1, x2), min(ty + size - 1, y2), seam)
            for _ in range(max(1, size * size // (speckle * 16))):
                px = rng.randint(tx + 2, max(tx + 2, min(tx + size - 3, x2)))
                py = rng.randint(ty + 2, max(ty + 2, min(ty + size - 3, y2)))
                P(d, px, py, shade(base, rng.choice((-0.06, -0.03, 0.04))))


def brick_field(img: Image.Image, x1: int, y1: int, x2: int, y2: int, bw: int = 20, bh: int = 9, base=(178, 112, 82, 255), mortar=(214, 186, 150, 255), seed: int = 5) -> None:
    rng = random.Random(seed)
    d = ImageDraw.Draw(img)
    d.rectangle([x1, y1, x2, y2], fill=mortar)
    row = 0
    for y in range(y1, y2 + 1, bh):
        off = 0 if row % 2 == 0 else bw // 2
        for x in range(x1 - off, x2 + 1, bw):
            bx1, bx2 = max(x, x1), min(x + bw - 2, x2)
            by1, by2 = y, min(y + bh - 2, y2)
            if bx2 > bx1 and by2 >= by1:
                col = shade(base, rng.choice((-0.08, -0.03, 0.0, 0.04, 0.07)))
                R(d, bx1, by1, bx2, by2, col)
                if by2 - by1 >= 2:
                    line(d, bx1, by1, bx2, by1, shade(col, 0.12))
                    line(d, bx1, by2, bx2, by2, shade(col, -0.15))
        row += 1


# ---------------------------------------------------------------- sky / nature
def sky_gradient(d: ImageDraw.ImageDraw, x1: int, y1: int, x2: int, y2: int, stops) -> None:
    """stops: [(t, (r,g,b)), ...] vertical gradient drawn as horizontal pixel rows."""
    n = max(1, y2 - y1)
    for yy in range(y1, y2 + 1):
        t = (yy - y1) / n
        # find interval
        a = stops[0]
        b = stops[-1]
        for i in range(len(stops) - 1):
            if stops[i][0] <= t <= stops[i + 1][0]:
                a, b = stops[i], stops[i + 1]
                break
        k = 0 if b[0] == a[0] else (t - a[0]) / (b[0] - a[0])
        k = max(0.0, min(1.0, k))
        col = tuple(int(a[1][j] * (1 - k) + b[1][j] * k) for j in range(3)) + (255,)
        line(d, x1, yy, x2, yy, col)


def cloud(d: ImageDraw.ImageDraw, cx: int, cy: int, w: int, h: int, body=(250, 247, 236, 255), shade_col=(206, 227, 231, 255)) -> None:
    """Layered pixel cumulus cloud."""
    for dx, dy, rx, ry in ((-0.28, 0.18, 0.25, 0.5), (0.0, 0.0, 0.3, 0.85), (0.26, 0.12, 0.26, 0.58), (0.46, 0.28, 0.18, 0.36)):
        x0 = cx + int(dx * w)
        y0 = cy + int(dy * h)
        rxw = max(4, int(rx * w))
        ryh = max(3, int(ry * h))
        ellipse(d, x0 - rxw, y0 - ryh, x0 + rxw, y0 + ryh, fill=shade_col)
    for dx, dy, rx, ry in ((-0.26, 0.02, 0.23, 0.44), (-0.02, -0.13, 0.28, 0.7), (0.24, 0.0, 0.23, 0.5), (0.4, 0.18, 0.16, 0.3)):
        x0 = cx + int(dx * w)
        y0 = cy + int(dy * h)
        rxw = max(4, int(rx * w))
        ryh = max(3, int(ry * h))
        ellipse(d, x0 - rxw, y0 - ryh, x0 + rxw, y0 + ryh, fill=body)


def tree(d: ImageDraw.ImageDraw, cx: int, ground_y: int, height: int = 46, spread: int = 18, seed: int = 0, trunk=(96, 62, 40, 255), leaf=(72, 128, 92, 255)) -> None:
    """Round layered pixel tree with trunk + canopy highlights + shadow."""
    rng = random.Random(seed + cx * 3 + ground_y)
    # trunk
    R(d, cx - 2, ground_y - int(height * 0.35), cx + 2, ground_y, trunk)
    R(d, cx - 3, ground_y, cx + 3, ground_y + 1, alpha(INK, 110))
    line(d, cx - 1, ground_y - int(height * 0.35), cx - 1, ground_y - 1, shade(trunk, 0.22))
    # canopy shadow + base
    cy = ground_y - int(height * 0.68)
    ellipse(d, cx - spread - 2, cy - int(spread * 0.55) + 6, cx + spread + 2, cy + int(spread * 0.6) + 8, fill=shade(leaf, -0.28))
    blobs = [(-0.55, 0.1, 0.62, 0.58), (0.52, 0.15, 0.6, 0.55), (0.0, -0.25, 0.72, 0.65), (-0.25, -0.45, 0.5, 0.48), (0.3, -0.4, 0.48, 0.48), (0.05, 0.25, 0.68, 0.45)]
    for dx, dy, rx, ry in blobs:
        ellipse(d, cx + dx * spread - rx * spread, cy + dy * spread - ry * spread * 1.1, cx + dx * spread + rx * spread, cy + dy * spread + ry * spread * 1.1, fill=leaf)
    for dx, dy, rx, ry in [(-0.3, -0.4, 0.35, 0.3), (0.15, -0.5, 0.3, 0.25), (-0.5, -0.05, 0.25, 0.22), (0.35, -0.1, 0.28, 0.25), (0.0, 0.05, 0.35, 0.22)]:
        ellipse(d, cx + dx * spread - rx * spread, cy + dy * spread - ry * spread, cx + dx * spread + rx * spread, cy + dy * spread + ry * spread, fill=shade(leaf, 0.16))
    for _ in range(14):
        px = cx + rng.randint(-spread + 3, spread - 3)
        py = cy + rng.randint(-spread, int(spread * 0.45))
        P(d, px, py, shade(leaf, 0.34))


def grass_tufts(d: ImageDraw.ImageDraw, x1: int, y1: int, x2: int, y2: int, count: int = 50, cols=((65, 108, 70, 255), (94, 146, 92, 255), (56, 95, 64, 255)), seed: int = 10) -> None:
    rng = random.Random(seed)
    for _ in range(count):
        x, y = rng.randint(x1, x2), rng.randint(y1, y2)
        col = rng.choice(cols)
        P(d, x, y, col); P(d, x - 1, y - 1, col); P(d, x + 1, y - 1, shade(col, 0.12))


def flower_patch(d: ImageDraw.ImageDraw, x: int, y: int, cols=((250, 232, 160, 255), (240, 170, 176, 255), (236, 236, 224, 255)), seed: int = 0) -> None:
    rng = random.Random(seed + x + y * 7)
    for _ in range(6):
        px, py = x + rng.randint(-7, 7), y + rng.randint(-3, 3)
        col = rng.choice(cols)
        P(d, px, py, col); P(d, px - 1, py, shade(col, 0.15)); P(d, px + 1, py, shade(col, -0.15))
        P(d, px, py + 1, (70, 120, 80, 255))


def bush(d: ImageDraw.ImageDraw, cx: int, ground_y: int, width: int = 34, height: int = 20, seed: int = 0, leaf=(73, 128, 92, 255)) -> None:
    rng = random.Random(seed + cx)
    for dx, rx, ry, col in ((-0.28, 0.3, 0.7, shade(leaf, -0.22)), (0.27, 0.32, 0.68, shade(leaf, -0.12)), (0.0, 0.42, 0.95, leaf), (-0.1, 0.27, 0.62, shade(leaf, 0.15)), (0.16, 0.22, 0.55, shade(leaf, 0.08))):
        x0 = cx + dx * width
        rxw, ryh = rx * width, ry * height
        ellipse(d, x0 - rxw, ground_y - ryh * 2, x0 + rxw, ground_y, fill=col)
    for _ in range(8):
        P(d, cx + rng.randint(-width // 2, width // 2), ground_y - rng.randint(4, height), shade(leaf, 0.28))


def potted_plant(d: ImageDraw.ImageDraw, cx: int, bottom_y: int, size: int = 18, seed: int = 0, pot=(181, 102, 68, 255)) -> None:
    rng = random.Random(seed + cx)
    top = bottom_y - size
    # leaves
    leaf = (70, 125, 88, 255)
    for dx, dy, rx, ry, col in ((-3, -0.55, 0.42, 0.35, leaf), (3, -0.62, 0.4, 0.34, shade(leaf, 0.14)), (0, -0.78, 0.4, 0.34, shade(leaf, 0.05)), (-5, -0.35, 0.3, 0.26, shade(leaf, -0.12)), (5, -0.34, 0.28, 0.26, shade(leaf, 0.1)), (0, -0.41, 0.36, 0.26, shade(leaf, 0.22))):
        x0, y0 = cx + int(dx * size / 10), top + int((dy + 1) * size)
        ellipse(d, x0 - rx * size, y0 - ry * size, x0 + rx * size, y0 + ry * size, fill=col)
    for _ in range(6):
        P(d, cx + rng.randint(-size // 3, size // 3), top + rng.randint(1, int(size * 0.5)), shade(leaf, 0.35))
    # pot
    d.rectangle([cx - int(size * 0.32), top + int(size * 0.58), cx + int(size * 0.32), bottom_y], fill=INK)
    R(d, cx - int(size * 0.27), top + int(size * 0.61), cx + int(size * 0.27), bottom_y - 1, pot)
    R(d, cx - int(size * 0.32), top + int(size * 0.55), cx + int(size * 0.32), top + int(size * 0.61), INK)
    R(d, cx - int(size * 0.27), top + int(size * 0.55), cx + int(size * 0.27), top + int(size * 0.6), shade(pot, 0.2))
    line(d, cx - int(size * 0.14), top + int(size * 0.68), cx - int(size * 0.14), bottom_y - 2, shade(pot, -0.22))
    line(d, cx + int(size * 0.13), top + int(size * 0.68), cx + int(size * 0.13), bottom_y - 3, shade(pot, 0.22))


def warm_glow(img: Image.Image, cx: int, cy: int, radius: int, color=(255, 205, 120), strength: int = 44) -> None:
    """Soft additive-ish pixel glow overlay, clipped to radius."""
    overlay = Image.new("RGBA", img.size, (0, 0, 0, 0))
    od = ImageDraw.Draw(overlay)
    for r in range(radius, 0, -2):
        a = int(strength * (1 - r / radius) ** 1.6)
        if a > 0:
            ellipse(od, cx - r, cy - r, cx + r, cy + r, fill=(color[0], color[1], color[2], a))
    img.alpha_composite(overlay)


def books_row(d: ImageDraw.ImageDraw, x1: int, x2: int, base_y: int, max_h: int, seed: int = 0, lean: bool = True) -> None:
    """A row of book spines (for shelves); draws on a shelf line at base_y."""
    rng = random.Random(seed)
    colors = [RED, BLUE, GOLD, TEAL_MID, PURPLE, ORANGE, TEAL_HI, (220, 205, 164, 255), (107, 148, 178, 255), (146, 88, 124, 255)]
    x = x1
    i = 0
    while x < x2 - 2:
        bw = rng.choice((3, 3, 4, 4, 5))
        bh = rng.randint(max(5, max_h - 12), max_h)
        col = rng.choice(colors)
        bx2 = min(x + bw - 1, x2)
        R(d, x, base_y - bh, bx2, base_y, col)
        line(d, x, base_y - bh, bx2, base_y - bh, shade(col, 0.28))
        line(d, x, base_y - bh + 1, x, base_y, shade(col, 0.22))
        line(d, bx2, base_y - bh + 1, bx2, base_y, shade(col, -0.28))
        if bw >= 4:
            line(d, x + 1, base_y - bh + 3, bx2 - 1, base_y - bh + 3, GOLD_HI if i % 3 == 0 else shade(col, -0.22))
            if i % 2 == 0:
                R(d, x + 1, base_y - bh + 5, bx2 - 1, base_y - bh + 6, shade(col, 0.25))
        x += bw + rng.choice((0, 1))
        i += 1


def hanging_lamp(img: Image.Image, cx: int, top: int, bottom: int, shade_w: int = 26, warm: bool = True) -> None:
    """Pendant lamp with cord, brass shade and glow."""
    d = ImageDraw.Draw(img)
    line(d, cx, top, cx, bottom - 7, WOOD_DEEP)
    poly(d, [(cx - 2, bottom - 6), (cx + 2, bottom - 6), (cx + shade_w // 2, bottom + 3), (cx - shade_w // 2, bottom + 3)], fill=INK)
    poly(d, [(cx - 1, bottom - 5), (cx + 2, bottom - 5), (cx + shade_w // 2 - 1, bottom + 1), (cx - shade_w // 2 + 1, bottom + 1)], fill=TEAL if not warm else GOLD_DARK)
    line(d, cx - shade_w // 2 + 2, bottom + 2, cx + shade_w // 2 - 2, bottom + 2, GOLD_HI if warm else TEAL_HI)
    R(d, cx - 3, bottom + 3, cx + 3, bottom + 5, (255, 236, 180, 255) if warm else (240, 240, 230, 255))
    warm_glow(img, cx, bottom + 7, 34 if warm else 18, (255, 208, 120) if warm else (220, 240, 230), 38 if warm else 16)


def shadow_rect(img: Image.Image, x1: int, y1: int, x2: int, y2: int, a: int = 60) -> None:
    ov = Image.new("RGBA", img.size, (0, 0, 0, 0))
    od = ImageDraw.Draw(ov)
    od.rectangle([int(x1), int(y1), int(x2), int(y2)], fill=(20, 16, 16, a))
    img.alpha_composite(ov)


def varnished_wood(img: Image.Image, x1: int, y1: int, x2: int, y2: int, base=WOOD_MID, seed: int = 0, horizontal: bool = True) -> None:
    """Small furniture wood surface with highlight, edge shading and grain streaks."""
    rng = random.Random(seed + x1 * 3 + y1)
    d = ImageDraw.Draw(img)
    R(d, x1, y1, x2, y2, base)
    line(d, x1 + 1, y1, x2 - 1, y1, shade(base, 0.3))
    line(d, x1 + 1, y1 + 1, x2 - 1, y1 + 1, shade(base, 0.15))
    line(d, x1, y1 + 1, x1, y2 - 1, shade(base, 0.18))
    line(d, x1, y2, x2, y2, shade(base, -0.3))
    line(d, x2, y1 + 1, x2, y2, shade(base, -0.24))
    if horizontal and x2 - x1 > 12:
        for _ in range(max(1, (x2 - x1) // 14)):
            gy = rng.randint(y1 + 3, max(y1 + 3, y2 - 2))
            gx = rng.randint(x1 + 3, max(x1 + 4, x2 - 12))
            gl = rng.randint(4, min(14, max(4, x2 - gx - 2)))
            line(d, gx, gy, gx + gl, gy, shade(base, rng.choice((-0.13, -0.08, 0.12))))
