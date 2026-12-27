#!/usr/bin/env python3
"""《班级王朝》教室美术重制 v2 —— 「午后 · 墨绿书院」原创程序像素场景。

只生成教室背景与家具道具（不碰角色/头像，不调用任何 AI 生图）：
  public/assets/art/classroom/room-classroom.png
  public/assets/art/props/{desk,chair,podium,cabinet,bookshelf,plant}.png
尺寸与摆放锚点与 v1 完全一致，因此现有碰撞、入座、坐标和存档无需改动。
风格：深墨绿护墙板 + 蜂蜜色木地板 + 暖金午光；更细的木纹、窗景、粉笔板与道具刻画。

运行：<python-with-pillow> scripts/art/generate_classroom_art_v2.py
"""
from __future__ import annotations

import math
import os
import random
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.path.join(ROOT, "public", "assets", "art")
FONT_CHALK = "C:/Windows/Fonts/msyhbd.ttc"  # 微软雅黑粗体：16px 1-bit 阈值化后笔画完整（simhei 11px 会丢横画）
PREVIEW = os.path.join(ROOT, ".tmp", "classroom_v2_preview.png")

# ---------------------------------------------------------------- palette
INK = (36, 28, 26, 255)
INK_SOFT = (58, 42, 34, 255)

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

SKY_TOP = (116, 185, 218, 240)
SKY_MID = (158, 215, 230, 240)
SKY_LOW = (211, 236, 227, 245)
CLOUD = (249, 248, 236, 245)
CLOUD_SH = (213, 232, 233, 245)
HILL_FAR = (131, 174, 136, 255)
HILL_NEAR = (91, 141, 110, 255)
TREE_DARK = (47, 94, 74, 255)
TREE = (73, 128, 92, 255)
TREE_MID = (92, 151, 108, 255)
TREE_HI = (113, 164, 112, 255)

CREAM = (250, 242, 216, 255)
PAPER = (250, 242, 220, 255)
PAPER_SH = (226, 211, 180, 255)
RED = (191, 75, 60, 255)
RED_HI = (230, 118, 92, 255)
BLUE = (76, 123, 161, 255)
BLUE_HI = (128, 174, 204, 255)
PURPLE = (133, 100, 160, 255)
ORANGE = (217, 139, 72, 255)


def pixel_text(text: str, size: int, color=CHALK) -> Image.Image:
    """系统字体 → 1-bit 像素文字（粉笔字）。"""
    font = ImageFont.truetype(FONT_CHALK, size)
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
            if src[x, y] >= 140:
                dst[x, y] = color
    return out


def rrect_mask(w: int, h: int, corners: int = 2) -> Image.Image:
    """Return L mask with pixel-rounded corners."""
    mask = Image.new("L", (w, h), 0)
    md = ImageDraw.Draw(mask)
    md.rectangle([corners, 0, w - 1 - corners, h - 1], fill=255)
    md.rectangle([0, corners, w - 1, h - 1 - corners], fill=255)
    return mask


def paste_rgba(dst: Image.Image, layer: Image.Image) -> None:
    dst.alpha_composite(layer)


# ---------------------------------------------------------------- windows
def draw_window(img: Image.Image, x: int, y: int, w: int, h: int, variant: str = "left") -> None:
    d = ImageDraw.Draw(img)
    # frame drop shadow on the wall
    d.rectangle([x - 5, y - 4, x + w + 4, y + h + 5], fill=(66, 41, 29, 120))
    # frame
    d.rectangle([x - 4, y - 4, x + w + 3, y + h + 3], fill=WOOD_DEEP)
    d.rectangle([x - 3, y - 3, x + w + 2, y + h + 2], fill=WOOD_MID)
    d.rectangle([x - 3, y - 3, x + w + 2, y - 2], fill=WOOD_HI)
    d.rectangle([x - 2, y - 2, x + w + 1, y - 1], fill=WOOD_LIGHT)
    d.rectangle([x - 1, y - 1, x + w, y + h], fill=WOOD_DEEP)

    # glass: vertical sky gradient
    for gy in range(h):
        t = gy / max(1, h - 1)
        if t < 0.55:
            k = t / 0.55
            c = tuple(int(SKY_TOP[i] * (1 - k) + SKY_MID[i] * k) for i in range(3)) + (255,)
        else:
            k = (t - 0.55) / 0.45
            c = tuple(int(SKY_MID[i] * (1 - k) + SKY_LOW[i] * k) for i in range(3)) + (255,)
        d.line([x, y + gy, x + w - 1, y + gy], fill=c)

    # clouds
    clouds = [(10, 7, 24, 11), (44, 10, 58, 13), (62, 5, 74, 8)] if variant == "left" else [(8, 5, 20, 8), (30, 9, 48, 13), (60, 6, 72, 10)]
    for cx1, cy1, cx2, cy2 in clouds:
        d.rectangle([x + cx1, y + cy1 + 1, x + cx2, y + cy2], fill=CLOUD_SH)
        d.rectangle([x + cx1 + 2, y + cy1, x + cx2 - 4, y + cy2 - 1], fill=CLOUD)
        d.rectangle([x + cx1 + 5, y + cy1 - 1, x + cx1 + 11, y + cy1 + 1], fill=CLOUD)

    # distant hills + school roof / trees
    base = h - 1
    d.rectangle([x, y + base - 9, x + w - 1, y + base], fill=HILL_FAR)
    for i in range(w):
        yy = int(4 * math.sin((i + (0 if variant == "left" else 22)) / 7.0))
        d.line([x + i, y + base - 9 + yy, x + i, y + base - 9], fill=HILL_FAR)
    d.rectangle([x, y + base - 6, x + w - 1, y + base], fill=HILL_NEAR)
    # little school building in right window, trees in left
    if variant == "right":
        bx, by = x + 20, y + base - 17
        d.rectangle([bx, by + 4, bx + 24, by + 13], fill=(228, 212, 177, 255))
        d.polygon([(bx - 2, by + 4), (bx + 26, by + 4), (bx + 22, by), (bx + 2, by)], fill=RED)
        d.rectangle([bx + 3, by + 7, bx + 6, by + 10], fill=BLUE_HI)
        d.rectangle([bx + 9, by + 7, bx + 12, by + 10], fill=BLUE_HI)
        d.rectangle([bx + 15, by + 7, bx + 18, by + 10], fill=BLUE_HI)
        d.rectangle([bx + 11, by + 11, bx + 14, by + 13], fill=WOOD)
        # flag pole
        d.line([bx + 23, by - 5, bx + 23, by + 4], fill=WOOD_DARK)
        d.rectangle([bx + 24, by - 5, bx + 29, by - 2], fill=GOLD)
    for tx, ty in ([(6, base - 10), (13, base - 8), (70, base - 9), (78, base - 10), (81, base - 7)] if variant == "left" else [(6, base - 8), (12, base - 10), (62, base - 9), (69, base - 8), (75, base - 10)]):
        d.rectangle([x + tx, y + base - 15, x + tx + 1, y + base - 8], fill=WOOD_DARK)
        d.ellipse([x + tx - 4, y + base - 22, x + tx + 5, y + base - 12], fill=TREE_DARK)
        d.ellipse([x + tx - 3, y + base - 21, x + tx + 3, y + base - 15], fill=TREE)
        d.point((x + tx - 1, y + base - 19), fill=TREE_HI)

    # glass sheen (diagonal)
    sheen = Image.new("RGBA", img.size, (0, 0, 0, 0))
    sd = ImageDraw.Draw(sheen)
    for off in (0, 16, 32):
        sd.polygon([(x + 6 + off, y + 2), (x + 12 + off, y + 2), (x + 2 + off, y + h - 3), (x - 4 + off, y + h - 3)], fill=(255, 255, 255, 18))
    # clip sheen to glass rect (rough) by pasting only within; easier: draw lines clipped manually
    for i in range(w):
        if x + i > x + w - 1:
            break
    # apply restricted sheen using crop
    glass_mask = Image.new("L", img.size, 0)
    gd = ImageDraw.Draw(glass_mask)
    gd.rectangle([x, y, x + w - 1, y + h - 1], fill=255)
    img.paste(sheen, (0, 0), Image.composite(sheen.getchannel("A"), Image.new("L", img.size, 0), glass_mask))

    # mullions (wood bars)
    mx = x + w // 2
    my = y + int(h * 0.52)
    d.rectangle([mx - 1, y, mx + 1, y + h - 1], fill=WOOD_DEEP)
    d.line([mx, y, mx, y + h - 1], fill=WOOD_LIGHT)
    d.rectangle([x, my - 1, x + w - 1, my + 1], fill=WOOD_DEEP)
    d.line([x, my, x + w - 1, my], fill=WOOD_LIGHT)
    # inner glass shadow beneath top frame
    d.rectangle([x, y, x + w - 1, y], fill=(24, 38, 42, 120))

    # sill
    d.rectangle([x - 5, y + h + 2, x + w + 4, y + h + 5], fill=WOOD_MID)
    d.rectangle([x - 5, y + h + 2, x + w + 4, y + h + 2], fill=WOOD_HI)
    d.line([x - 5, y + h + 5, x + w + 4, y + h + 5], fill=WOOD_DEEP)
    d.rectangle([x - 4, y + h + 6, x + w + 3, y + h + 7], fill=(40, 28, 24, 110))

    # curtains: two panels, warm cream with gold tie-back
    def curtain(px: int, flip: bool) -> None:
        col = CREAM
        col_sh = (216, 194, 158, 255)
        col_hi = (255, 249, 229, 255)
        cw = 10
        # rod rings
        d.rectangle([px, y - 6, px + cw - 1, y - 5], fill=GOLD_DARK)
        d.rectangle([px + 2, y - 7, px + cw - 3, y - 6], fill=GOLD)
        # body with slight wave
        for row in range(y - 4, y + h + 3):
            wave = int(round(1.2 * math.sin((row - y) / 3.0)))
            dx = wave if not flip else -wave
            d.line([px + dx, row, px + cw - 1 + dx, row], fill=col)
            d.line([px + dx + 2, row, px + dx + 2, row], fill=col_sh)
            if (row - y) % 8 in (0, 1):
                d.line([px + dx + 1, row, px + dx + 4, row], fill=col_hi)
        # tie-back
        ty = y + int(h * 0.58)
        d.rectangle([px - 1, ty, px + cw, ty + 2], fill=GOLD_DARK)
        d.rectangle([px, ty, px + cw - 1, ty], fill=GOLD_HI)
        d.point((px + cw // 2, ty + 1), fill=TEAL_DARK)
        # bottom edge dark
        d.line([px - 1, y + h + 3, px + cw, y + h + 3], fill=(90, 64, 44, 200))

    curtain(x - 6, False)
    curtain(x + w - 4, True)


# ---------------------------------------------------------------- background
def make_classroom_bg() -> Image.Image:
    W, H = 512, 288
    img = Image.new("RGBA", (W, H), (0, 0, 0, 255))
    d = ImageDraw.Draw(img)
    rng = random.Random(20261226)

    # ---------- floor planks (honey oak, staggered, with grain)
    d.rectangle([16, 48, 495, 271], fill=FLOOR_A)
    rows = list(range(48, 272, 16))
    for row, y in enumerate(rows):
        y2 = min(y + 15, 271)
        tone = (FLOOR_A, FLOOR_B, FLOOR_C, FLOOR_D)[row % 4]
        d.rectangle([16, y, 495, y2], fill=tone)
        # top bevel highlight + bottom seam
        d.line([16, y, 495, y], fill=FLOOR_HI)
        d.line([16, y + 1, 495, y + 1], fill=tuple(min(255, v + 6) for v in tone[:3]) + (255,))
        if y2 >= y + 15:
            d.line([16, y + 15, 495, y + 15], fill=SEAM)
            d.line([16, y + 14, 495, y + 14], fill=tuple(max(0, v - 14) for v in tone[:3]) + (255,))
        # staggered vertical joints
        start = 24 + (row % 3) * 22
        x = start
        while x < 480:
            d.line([x, y + 1, x, y + 14], fill=SEAM)
            d.line([x + 1, y + 2, x + 1, y + 13], fill=FLOOR_HI)
            d.point((x - 2, y + 4), fill=SEAM_DARK)
            d.point((x - 2, y + 11), fill=SEAM_DARK)
            x += 62 + ((row * 7 + x) % 28)
        # wood grain: short curved / dashes
        for _ in range(5):
            gx = rng.randint(22, 470)
            gy = rng.randint(y + 3, y + 11)
            glen = rng.randint(8, 26)
            d.line([gx, gy, min(gx + glen, 492), gy], fill=GRAIN if rng.random() < 0.7 else GRAIN_DARK)
            if rng.random() < 0.5:
                d.line([gx + 4, gy + 1, min(gx + glen - 3, 492), gy + 1], fill=FLOOR_HI)
        # occasional knots
        for _ in range(1 if row % 2 else 2):
            kx = rng.randint(30, 478)
            ky = rng.randint(y + 4, y + 10)
            d.ellipse([kx, ky, kx + 4, ky + 2], fill=KNOT)
            d.point((kx + 1, ky + 1), fill=SEAM_DARK)
            d.point((kx + 2, ky + 1), fill=SEAM_DARK)

    # ambient shading on floor: near walls & heavy bottom corners
    ao = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ad = ImageDraw.Draw(ao)
    for i in range(10):
        ad.rectangle([16, 48 + i, 495, 48 + i], fill=(46, 28, 22, int(70 * (1 - i / 10))))
        ad.rectangle([16, 271 - i, 495, 271 - i], fill=(40, 24, 20, int(60 * (1 - i / 10))))
    for i in range(8):
        ad.rectangle([16 + i, 48, 16 + i, 271], fill=(40, 25, 20, int(46 * (1 - i / 8))))
        ad.rectangle([495 - i, 48, 495 - i, 271], fill=(40, 25, 20, int(46 * (1 - i / 8))))
    img.alpha_composite(ao)

    # ---------- sunlight beams from the two windows
    beams = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    bd = ImageDraw.Draw(beams)
    bd.polygon([(62, 48), (140, 48), (286, 272), (150, 272)], fill=(255, 196, 108, 22))
    bd.polygon([(392, 48), (466, 48), (420, 272), (294, 272)], fill=(255, 196, 108, 20))
    # brighter thin pane-shaped rays
    bd.polygon([(86, 48), (104, 48), (228, 272), (202, 272)], fill=(255, 228, 166, 20))
    bd.polygon([(118, 48), (132, 48), (262, 272), (242, 272)], fill=(255, 228, 166, 14))
    bd.polygon([(418, 48), (434, 48), (380, 272), (358, 272)], fill=(255, 228, 166, 16))
    bd.polygon([(446, 48), (460, 48), (408, 272), (388, 272)], fill=(255, 228, 166, 12))
    img.alpha_composite(beams)
    # dust motes in light
    for _ in range(34):
        mx = rng.randint(100, 420)
        my = rng.randint(60, 250)
        # only inside rough beam areas
        if (mx < 290 and my > 60 + (mx - 140) * 0.5) or (mx > 294 and my > 60 + (466 - mx) * 0.35):
            d.point((mx, my), fill=(255, 242, 200, rng.choice((40, 60, 80, 100))))

    # ---------- top wall: warm plaster, crown moulding, teal wainscot
    d.rectangle([0, 0, 511, 47], fill=PLASTER)
    # subtle plaster texture: tiny brightness stipple / horizontal strokes
    for _ in range(240):
        px, py = rng.randint(0, 511), rng.randint(4, 30)
        d.point((px, py), fill=PLASTER_HI if rng.random() < 0.55 else PLASTER_LO)
    for yy in range(7, 30, 9):
        for xx in range((yy * 13) % 23, 512, 47):
            d.line([xx, yy, min(xx + 9, 511), yy], fill=PLASTER_LO)
    # crown moulding
    d.rectangle([0, 0, 511, 2], fill=WOOD_DEEP)
    d.line([0, 1, 511, 1], fill=GOLD_DARK)
    d.rectangle([0, 3, 511, 4], fill=WOOD_LIGHT)
    d.line([0, 5, 511, 5], fill=WOOD_DEEP)
    # chair rail
    d.rectangle([0, 29, 511, 32], fill=WOOD_DARK)
    d.line([0, 29, 511, 29], fill=WOOD_HI)
    d.line([0, 30, 511, 30], fill=WOOD_MID)
    d.line([0, 32, 511, 32], fill=WOOD_DEEP)
    # wainscot boards
    d.rectangle([0, 33, 511, 47], fill=TEAL)
    for bx in range(0, 512, 16):
        tone = TEAL_SHADE if (bx // 16) % 2 == 0 else TEAL
        d.rectangle([bx + 1, 34, bx + 14, 46], fill=tone)
        d.line([bx + 1, 34, bx + 1, 46], fill=TEAL_MID)
        d.line([bx + 13, 34, bx + 13, 46], fill=TEAL_DEEP)
        d.line([bx, 33, bx, 47], fill=TEAL_DEEP)
        # decorative inset line
        d.line([bx + 4, 37, bx + 11, 37], fill=TEAL_MID)
        d.line([bx + 4, 43, bx + 11, 43], fill=TEAL_DEEP)
        d.point((bx + 8, 40), fill=GOLD_DARK)
    # baseboard
    d.rectangle([0, 46, 511, 49], fill=WOOD_DARK)
    d.line([0, 46, 511, 46], fill=WOOD_HI)
    d.line([0, 47, 511, 47], fill=WOOD_MID)
    d.line([0, 49, 511, 49], fill=(30, 20, 18, 255))
    # side walls: top plaster strips + teal lower + edge lines
    for x0, x1, inner in ((0, 15, 14), (496, 511, 496)):
        d.rectangle([x0, 0, x1, 47], fill=PLASTER_LO)
        for yy in range(8, 44, 12):
            d.line([x0, yy, x1, yy], fill=PLASTER_SH)
        # wainscot on side walls from y33
        d.rectangle([x0, 33, x1, 271], fill=TEAL_SHADE)
        for yy in range(36, 268, 14):
            d.line([x0, yy, x1, yy], fill=TEAL_DEEP)
            d.line([x0 + 2, yy + 2, x1 - 2, yy + 2], fill=TEAL_MID)
            d.point(((x0 + x1) // 2, yy + 6), fill=GOLD_DARK)
        d.rectangle([inner - 1, 0, inner, 271], fill=WOOD_DARK)
        d.line([inner, 30, inner, 271], fill=WOOD_LIGHT)
        d.rectangle([x0, 46, x1, 49], fill=WOOD_DARK)
        d.line([x0, 46, x1, 46], fill=WOOD_HI)
    # outer border
    d.rectangle([0, 0, 1, 287], fill=WOOD_DEEP)
    d.rectangle([510, 0, 511, 287], fill=WOOD_DEEP)

    # ---------- windows
    draw_window(img, 42, 6, 90, 36, "left")
    draw_window(img, 380, 6, 90, 36, "right")

    # ---------- chalkboard
    d.rectangle([164, 0, 348, 48], fill=(24, 16, 14, 110))  # shadow
    d.rectangle([166, 1, 346, 46], fill=WOOD_DEEP)
    d.rectangle([168, 2, 344, 45], fill=WOOD_DARK)
    d.rectangle([168, 2, 344, 3], fill=WOOD_HI)
    d.rectangle([169, 4, 343, 43], fill=WOOD)
    d.rectangle([171, 5, 341, 42], fill=GOLD_DARK)
    d.rectangle([172, 6, 340, 41], fill=GOLD)
    d.rectangle([172, 6, 340, 6], fill=GOLD_HI)
    d.rectangle([174, 8, 338, 39], fill=CHALK_BOARD)
    # board slate depth: top & left dark, inner smudges
    d.rectangle([174, 8, 338, 9], fill=CHALK_BOARD_LO)
    d.rectangle([174, 8, 175, 39], fill=CHALK_BOARD_LO)
    for _ in range(9):
        sx = rng.randint(180, 322)
        sy = rng.randint(12, 35)
        sw = rng.randint(10, 34)
        d.line([sx, sy, min(sx + sw, 336), sy], fill=CHALK_BOARD_HI)
    # 粉笔标语：微软雅黑粗体 16px → 1-bit 阈值化，保证「好好学习 天天向上」八个字笔画完整；
    # 居中放在黑板内（text 137×22，板面 x174..338 / y8..39），下方只留手绘粉笔下划线，不再放会压住字的小涂鸦。
    line1 = pixel_text("好好学习 天天向上", 16, CHALK)
    img.alpha_composite(line1, (256 - line1.width // 2, 9))
    # 两侧小粉笔星（避开文字）
    for sx, sy in [(181, 13), (331, 13)]:
        d.point((sx, sy), fill=CHALK)
        d.point((sx - 2, sy + 1), fill=CHALK)
        d.point((sx + 2, sy + 1), fill=CHALK)
        d.point((sx - 1, sy + 3), fill=CHALK)
        d.point((sx + 1, sy + 3), fill=CHALK)
        d.point((sx, sy + 4), fill=CHALK)
    # 手绘粉笔下划线（位于文字下方 y34..35，不碰字）
    d.line([226, 35, 244, 35], fill=CHALK_SOFT)
    d.line([244, 35, 260, 34], fill=CHALK_SOFT)
    d.line([264, 34, 280, 35], fill=CHALK_SOFT)
    d.line([280, 35, 286, 34], fill=CHALK_SOFT)
    # 零星粉笔灰点
    for px, py in ((192, 33), (205, 36), (221, 33), (289, 34), (301, 36), (317, 33)):
        d.point((px, py), fill=(170, 196, 172, 160))
    # chalk tray
    d.rectangle([168, 39, 344, 45], fill=WOOD_MID)
    d.rectangle([168, 39, 344, 39], fill=WOOD_HI)
    d.rectangle([168, 40, 344, 41], fill=WOOD_LIGHT)
    d.line([168, 45, 344, 45], fill=WOOD_DEEP)
    d.rectangle([170, 42, 180, 44], fill=WOOD_DARK)
    # chalk sticks
    for cx, cw, col in ((236, 8, CREAM), (249, 6, GOLD_HI), (258, 7, (248, 196, 190, 255)), (324, 7, CHALK_SOFT)):
        d.rectangle([cx, 42, cx + cw, 43], fill=col, outline=INK_SOFT)
    # eraser
    d.rectangle([286, 41, 300, 44], fill=BLUE, outline=INK)
    d.rectangle([287, 41, 299, 42], fill=BLUE_HI)
    d.rectangle([289, 44, 298, 45], fill=(215, 206, 186, 255))

    # ---------- wall clock
    cx, cy, r = 361, 21, 10
    d.ellipse([cx - r - 3, cy - r - 3, cx + r + 3, cy + r + 3], fill=(35, 24, 20, 120))
    d.ellipse([cx - r - 2, cy - r - 2, cx + r + 2, cy + r + 2], fill=WOOD_DEEP)
    d.ellipse([cx - r - 1, cy - r - 1, cx + r + 1, cy + r + 1], fill=GOLD)
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=GOLD_DARK)
    d.ellipse([cx - r + 1, cy - r + 1, cx + r - 1, cy + r - 1], fill=CREAM)
    d.arc([cx - r + 1, cy - r + 1, cx + r - 1, cy + r - 1], 200, 260, fill=(190, 160, 120, 255))
    for tx, ty in ((cx, cy - 7), (cx, cy + 7), (cx - 7, cy), (cx + 7, cy)):
        d.point((tx, ty), fill=WOOD_DARK)
    d.line([cx, cy, cx, cy - 6], fill=WOOD_DEEP)
    d.line([cx, cy, cx + 5, cy + 2], fill=WOOD_DEEP)
    d.rectangle([cx - 1, cy - 1, cx + 1, cy + 1], fill=GOLD_DARK)
    d.point((cx - 5, cy - 5), fill=(255, 255, 255, 180))
    # small top knob/hanger
    d.rectangle([cx - 2, cy - r - 5, cx + 2, cy - r - 2], fill=GOLD_DARK)

    # ---------- left framed duty roster / poster
    d.rectangle([18, 8, 38, 43], fill=WOOD_DEEP)
    d.rectangle([19, 9, 37, 42], fill=WOOD_MID)
    d.rectangle([19, 9, 37, 10], fill=WOOD_HI)
    d.rectangle([21, 11, 35, 41], fill=PAPER)
    d.rectangle([21, 11, 35, 16], fill=RED)
    d.line([23, 13, 33, 13], fill=GOLD_HI)
    d.point((28, 10), fill=GOLD)
    d.point((28, 9), fill=GOLD_HI)
    for i, col in enumerate((TEAL_MID, GOLD_DARK, RED, BLUE, TEAL_MID, GOLD_DARK, BLUE)):
        yy = 19 + i * 3
        d.line([23, yy, 33, yy], fill=PAPER_SH)
        d.point((33, yy), fill=col)
    d.rectangle([23, 38, 29, 39], fill=GOLD_DARK)

    # framed picture on right of right window
    d.rectangle([476, 8, 493, 31], fill=WOOD_DEEP)
    d.rectangle([477, 9, 492, 30], fill=GOLD_DARK)
    d.rectangle([478, 10, 491, 29], fill=(183, 212, 204, 255))
    d.polygon([(479, 26), (485, 17), (491, 23), (491, 29), (479, 29)], fill=HILL_NEAR)
    d.rectangle([486, 12, 490, 16], fill=(245, 223, 160, 255))
    d.line([479, 28, 491, 28], fill=TEAL_DEEP)

    # ---------- notice board (clickable area x470..495, y62..112)
    d.rectangle([468, 60, 497, 114], fill=(30, 20, 18, 120))
    d.rectangle([469, 61, 495, 112], fill=WOOD_DEEP)
    d.rectangle([470, 62, 495, 112], fill=WOOD_MID)
    d.rectangle([470, 62, 495, 63], fill=WOOD_HI)
    d.rectangle([472, 65, 493, 109], fill=(44, 82, 68, 255))
    d.rectangle([472, 65, 493, 109], outline=GOLD_DARK)
    # pins & notes
    notes = [
        (474, 68, 482, 80, (248, 236, 204, 255), RED, 0),
        (484, 67, 492, 78, (246, 224, 152, 255), BLUE, 0),
        (474, 84, 484, 95, (218, 236, 226, 255), TEAL_MID, 0),
        (486, 82, 493, 94, (250, 235, 214, 255), RED, 0),
        (477, 98, 490, 107, (249, 239, 209, 255), GOLD, 0),
    ]
    for x1, y1, x2, y2, fill, pin, _ in notes:
        d.rectangle([x1 + 1, y1 + 1, x2 + 1, y2 + 1], fill=(20, 34, 30, 120))
        d.rectangle([x1, y1, x2, y2], fill=fill)
        d.rectangle([x1, y1, x2, y1], fill=(255, 250, 230, 140))
        d.point((x1 + 2, y1 + 2), fill=pin)
        for ly in range(y1 + 4, y2 - 1, 3):
            d.line([x1 + 2, ly, x2 - 2, ly], fill=(150, 132, 108, 190))
    # gold pin in center bottom "star student" ribbon
    d.polygon([(480, 105), (485, 109), (490, 105), (488, 108), (482, 108)], fill=RED_HI)

    # ---------- left wall class charter
    d.rectangle([3, 70, 14, 112], fill=(30, 20, 18, 100))
    d.rectangle([3, 70, 13, 110], fill=WOOD_DEEP)
    d.rectangle([4, 71, 12, 109], fill=WOOD_MID)
    d.rectangle([5, 73, 11, 107], fill=PAPER)
    d.rectangle([5, 73, 11, 77], fill=TEAL)
    for yy in range(81, 104, 4):
        d.line([6, yy, 10, yy], fill=PAPER_SH)
    d.point((8, 106), fill=RED)

    # ---------- bottom wall + door + mat
    d.rectangle([0, 272, 511, 287], fill=PLASTER_LO)
    # wainscot bottom wall
    for bx in range(0, 512, 16):
        d.rectangle([bx + 1, 272, bx + 14, 284], fill=TEAL_SHADE if (bx // 16) % 2 else TEAL)
        d.line([bx + 1, 272, bx + 1, 284], fill=TEAL_MID)
        d.line([bx + 14, 272, bx + 14, 284], fill=TEAL_DEEP)
    d.rectangle([0, 272, 511, 273], fill=WOOD_MID)
    d.line([0, 272, 511, 272], fill=GOLD_DARK)
    d.rectangle([0, 284, 511, 287], fill=WOOD_DEEP)
    d.line([0, 284, 511, 284], fill=WOOD)
    # door frame & recessed doorway
    d.rectangle([230, 250, 281, 287], fill=WOOD_DEEP)
    d.rectangle([232, 252, 279, 287], fill=WOOD_MID)
    d.rectangle([232, 252, 279, 253], fill=WOOD_HI)
    d.rectangle([234, 254, 277, 287], fill=WOOD_DARK)
    d.rectangle([238, 256, 273, 287], fill=(34, 44, 38, 255))
    # warm light glimpse in doorway
    for i in range(8):
        d.rectangle([240 + i, 258 + i * 2, 271 - i, 287], fill=(44 + i * 2, 52 + i, 44, 255))
    d.rectangle([238, 256, 273, 256], fill=WOOD_DEEP)
    # door knob / hinges
    d.rectangle([233, 270, 235, 273], fill=GOLD_DARK)
    d.rectangle([276, 270, 278, 273], fill=GOLD_DARK)
    # mat (exit) with chevrons
    d.rectangle([233, 251, 279, 273], fill=(24, 58, 48, 255))
    d.rectangle([234, 252, 277, 272], fill=(38, 86, 68, 255))
    d.rectangle([234, 252, 277, 272], outline=GOLD)
    d.rectangle([237, 255, 274, 269], outline=TEAL_MID)
    for i, cx0 in enumerate(range(240, 274, 7)):
        yy = 258 + (i % 2) * 2
        d.line([cx0, yy, cx0 + 3, yy + 3], fill=GOLD_HI)
        d.line([cx0 + 3, yy + 3, cx0 + 6, yy], fill=GOLD_HI)
    # bottom shadow under mat
    d.line([234, 273, 277, 273], fill=(22, 22, 20, 160))

    # subtle overall warm vignette at top corners (pixel dither)
    for i in range(14):
        d.line([i, i, i + 6, i], fill=(72, 46, 32, int(90 * (1 - i / 14))))
        d.line([511 - i, i, 511 - i - 6, i], fill=(72, 46, 32, int(90 * (1 - i / 14))))

    return img


# ---------------------------------------------------------------- props
def make_desk() -> Image.Image:
    img = Image.new("RGBA", (48, 22), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    # soft contact shadow
    d.rectangle([4, 20, 43, 21], fill=(28, 20, 18, 70))
    # legs
    d.rectangle([3, 17, 7, 21], fill=WOOD_DEEP, outline=INK)
    d.rectangle([40, 17, 44, 21], fill=WOOD_DEEP, outline=INK)
    d.point((4, 20), fill=WOOD_MID)
    d.point((41, 20), fill=WOOD_MID)
    # tabletop: layered wood
    d.rectangle([1, 1, 46, 14], fill=WOOD_DEEP)
    d.rectangle([2, 2, 45, 13], fill=WOOD_MID)
    d.rectangle([2, 2, 45, 3], fill=WOOD_GLOW)
    d.rectangle([2, 4, 45, 4], fill=WOOD_HI)
    d.rectangle([2, 5, 45, 12], fill=(193, 128, 76, 255))
    d.rectangle([3, 5, 12, 12], fill=(206, 143, 88, 255))
    d.rectangle([43, 3, 45, 13], fill=WOOD, outline=None)
    d.line([3, 5, 3, 12], fill=(226, 167, 104, 255))
    # wood grain streaks
    for gx, gy, gl, col in ((6, 7, 9, (164, 104, 62, 255)), (20, 6, 12, (176, 114, 68, 255)), (27, 10, 13, (164, 104, 62, 255)), (9, 11, 7, (218, 158, 99, 255)), (34, 8, 6, (218, 158, 99, 255))):
        d.line([gx, gy, min(gx + gl, 42), gy], fill=col)
    # notebook / slate on the left
    d.rectangle([6, 4, 18, 10], fill=INK)
    d.rectangle([7, 5, 17, 9], fill=TEAL_DARK)
    d.rectangle([7, 5, 17, 5], fill=TEAL_MID)
    d.line([11, 5, 11, 9], fill=GOLD_DARK)
    d.point((14, 7), fill=CREAM)
    # pencil
    d.line([21, 9, 31, 9], fill=GOLD_HI)
    d.point((21, 9), fill=(228, 192, 148, 255))
    d.point((31, 9), fill=INK)
    d.point((31, 8), fill=RED)
    # front apron
    d.rectangle([1, 14, 46, 19], fill=INK)
    d.rectangle([2, 15, 45, 18], fill=WOOD_DARK)
    d.rectangle([2, 15, 45, 15], fill=WOOD_MID)
    d.rectangle([4, 16, 21, 17], fill=WOOD_DARK, outline=INK_SOFT)
    d.rectangle([26, 16, 43, 17], fill=WOOD_DARK, outline=INK_SOFT)
    d.point((23, 16), fill=GOLD_HI)
    d.point((24, 16), fill=GOLD_DARK)
    d.point((23, 17), fill=GOLD_DARK)
    d.rectangle([2, 19, 4, 19], fill=WOOD_DEEP)
    d.rectangle([43, 19, 45, 19], fill=WOOD_DEEP)
    return img


def make_chair() -> Image.Image:
    img = Image.new("RGBA", (14, 14), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rectangle([2, 13, 11, 13], fill=(28, 20, 18, 70))
    # back posts
    d.rectangle([1, 1, 3, 10], fill=WOOD_DARK, outline=INK)
    d.rectangle([10, 1, 12, 10], fill=WOOD_DARK, outline=INK)
    # backrest cushion (teal)
    d.rectangle([3, 1, 10, 8], fill=INK)
    d.rectangle([4, 2, 9, 8], fill=TEAL)
    d.rectangle([4, 2, 9, 2], fill=TEAL_HI)
    d.rectangle([4, 3, 5, 7], fill=TEAL_MID)
    d.point((8, 7), fill=TEAL_DARK)
    d.point((3, 1), fill=GOLD)
    d.point((10, 1), fill=GOLD)
    # seat front / apron
    d.rectangle([0, 8, 13, 11], fill=INK)
    d.rectangle([1, 8, 12, 10], fill=WOOD_MID)
    d.rectangle([1, 8, 12, 8], fill=WOOD_HI)
    d.rectangle([2, 9, 11, 9], fill=WOOD_LIGHT)
    d.rectangle([2, 10, 11, 10], fill=WOOD_DARK)
    # legs
    d.rectangle([1, 11, 3, 13], fill=WOOD_DEEP, outline=INK)
    d.rectangle([10, 11, 12, 13], fill=WOOD_DEEP, outline=INK)
    d.point((2, 12), fill=WOOD_MID)
    d.point((11, 12), fill=WOOD_MID)
    return img


def make_podium() -> Image.Image:
    img = Image.new("RGBA", (56, 28), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    # shadow
    d.rectangle([4, 26, 51, 27], fill=(28, 20, 18, 80))
    # legs
    d.rectangle([3, 21, 8, 27], fill=WOOD_DEEP, outline=INK)
    d.rectangle([47, 21, 52, 27], fill=WOOD_DEEP, outline=INK)
    # tabletop
    d.rectangle([1, 2, 54, 15], fill=INK)
    d.rectangle([2, 3, 53, 14], fill=WOOD_MID)
    d.rectangle([2, 3, 53, 4], fill=WOOD_GLOW)
    d.rectangle([2, 5, 53, 5], fill=WOOD_HI)
    d.rectangle([2, 6, 53, 13], fill=(190, 126, 76, 255))
    d.rectangle([4, 6, 16, 13], fill=(204, 140, 86, 255))
    for gx, gy, gl, col in ((6, 8, 13, (158, 98, 58, 255)), (26, 7, 14, (170, 108, 64, 255)), (34, 11, 12, (158, 98, 58, 255)), (12, 11, 9, (216, 156, 98, 255))):
        d.line([gx, gy, min(gx + gl, 52), gy], fill=col)
    # carved front apron
    d.rectangle([1, 15, 54, 22], fill=INK)
    d.rectangle([2, 15, 53, 21], fill=WOOD_DARK)
    d.rectangle([2, 15, 53, 15], fill=WOOD_MID)
    d.rectangle([5, 17, 24, 20], fill=WOOD, outline=INK_SOFT)
    d.rectangle([31, 17, 50, 20], fill=WOOD, outline=INK_SOFT)
    d.line([7, 18, 22, 18], fill=WOOD_HI)
    d.line([33, 18, 48, 18], fill=WOOD_HI)
    d.rectangle([26, 17, 29, 20], fill=GOLD_DARK)
    d.point((27, 18), fill=GOLD_HI)
    d.point((28, 19), fill=GOLD_HI)
    # items on top: stack of books left
    d.rectangle([7, 8, 23, 13], fill=INK)
    d.rectangle([8, 9, 22, 12], fill=BLUE)
    d.rectangle([8, 9, 22, 9], fill=BLUE_HI)
    d.rectangle([10, 6, 24, 9], fill=INK)
    d.rectangle([11, 6, 23, 8], fill=RED)
    d.rectangle([11, 6, 23, 6], fill=RED_HI)
    d.line([12, 8, 21, 8], fill=GOLD_HI)
    # chalk box + eraser
    d.rectangle([27, 5, 37, 10], fill=INK)
    d.rectangle([28, 6, 36, 9], fill=CREAM)
    d.rectangle([28, 6, 36, 6], fill=GOLD_HI)
    d.rectangle([28, 5, 33, 5], fill=TEAL_MID)
    # pen cup at right with pencils
    d.rectangle([42, 3, 44, 9], fill=GOLD_HI)
    d.point((42, 2), fill=RED)
    d.rectangle([46, 4, 48, 9], fill=TEAL_HI)
    d.point((46, 3), fill=GOLD_HI)
    d.rectangle([40, 9, 50, 12], fill=INK)
    d.rectangle([41, 9, 49, 11], fill=TEAL)
    d.rectangle([41, 9, 49, 9], fill=TEAL_HI)
    d.point((45, 10), fill=GOLD_HI)
    return img


def make_cabinet() -> Image.Image:
    img = Image.new("RGBA", (30, 22), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rectangle([3, 20, 27, 21], fill=(28, 20, 18, 75))
    # body
    d.rectangle([1, 2, 28, 20], fill=INK)
    d.rectangle([2, 3, 27, 19], fill=WOOD_MID)
    d.rectangle([2, 3, 27, 4], fill=WOOD_GLOW)
    d.rectangle([2, 5, 27, 5], fill=WOOD_HI)
    # left/right doors
    for x1, x2 in ((3, 13), (16, 26)):
        d.rectangle([x1, 7, x2, 18], fill=WOOD, outline=INK)
        d.rectangle([x1 + 2, 9, x2 - 2, 16], fill=WOOD_LIGHT, outline=None)
        d.line([x1 + 2, 9, x2 - 2, 9], fill=WOOD_HI)
        d.line([x1 + 2, 16, x2 - 2, 16], fill=WOOD_DARK)
        d.point((x1 + 3, 12), fill=WOOD)
    d.point((13, 12), fill=GOLD_HI)
    d.point((13, 13), fill=GOLD_DARK)
    d.point((16, 12), fill=GOLD_HI)
    d.point((16, 13), fill=GOLD_DARK)
    # feet
    d.rectangle([2, 19, 6, 21], fill=WOOD_DEEP, outline=INK)
    d.rectangle([23, 19, 27, 21], fill=WOOD_DEEP, outline=INK)
    # a small stack of books & a cup on top
    d.rectangle([5, 0, 17, 2], fill=INK)
    d.rectangle([6, 0, 16, 1], fill=TEAL)
    d.rectangle([7, -1, 15, 0], fill=GOLD) if False else None
    d.rectangle([18, 0, 25, 2], fill=INK)
    d.rectangle([19, 0, 24, 1], fill=RED)
    d.point((22, 0), fill=GOLD_HI)
    return img


def make_bookshelf() -> Image.Image:
    img = Image.new("RGBA", (28, 46), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    rng = random.Random(77)
    # shadow & body
    d.rectangle([3, 44, 27, 45], fill=(28, 20, 18, 80))
    d.rectangle([1, 2, 26, 44], fill=INK)
    d.rectangle([2, 3, 25, 43], fill=WOOD_DARK)
    d.rectangle([2, 3, 25, 4], fill=WOOD_HI)
    d.rectangle([2, 5, 25, 36], fill=(52, 34, 27, 255))
    # crown molding
    d.rectangle([0, 2, 27, 3], fill=WOOD_MID)
    d.line([0, 2, 27, 2], fill=GOLD_HI)
    d.line([1, 4, 26, 4], fill=WOOD_DEEP)
    colors = [RED, BLUE, GOLD, TEAL_MID, PURPLE, ORANGE, TEAL_HI, (220, 205, 164, 255), (107, 148, 178, 255)]
    for shelf, sy in enumerate((6, 17, 28)):
        # books
        x = 4
        i = 0
        while x < 23:
            bw = rng.choice((2, 2, 3, 3, 4))
            bh = rng.randint(7, 10)
            col = colors[(i + shelf * 2) % len(colors)]
            d.rectangle([x, sy + 10 - bh, min(x + bw - 1, 23), sy + 10], fill=col)
            d.line([x, sy + 10 - bh, min(x + bw - 1, 23), sy + 10 - bh], fill=INK_SOFT)
            d.line([x, sy + 10 - bh + 1, x, sy + 10], fill=tuple(min(255, v + 26) for v in col[:3]) + (255,))
            if bw >= 3:
                d.line([x + 1, sy + 10 - bh + 2, x + 1, sy + 10 - 2], fill=tuple(max(0, v - 24) for v in col[:3]) + (255,))
                if rng.random() < 0.6:
                    d.rectangle([x + bw - 2, sy + 10 - bh + 2, x + bw - 2, sy + 10 - bh + 3], fill=GOLD_HI)
            x += bw + rng.choice((0, 1))
            i += 1
        # shelf board
        d.rectangle([2, sy + 10, 25, sy + 11], fill=WOOD_MID)
        d.line([2, sy + 10, 25, sy + 10], fill=WOOD_HI)
        d.line([2, sy + 11, 25, sy + 11], fill=WOOD_DEEP)
    # bottom plinth & feet
    d.rectangle([1, 40, 26, 44], fill=WOOD_MID)
    d.line([2, 40, 25, 40], fill=WOOD_HI)
    d.line([2, 43, 25, 43], fill=WOOD_DEEP)
    # top ornament: a small globe
    d.ellipse([13, -1, 21, 2], fill=INK)
    d.ellipse([14, -1, 20, 1], fill=BLUE)
    d.point((16, -1), fill=TEAL_HI)
    d.point((18, 0), fill=GOLD_HI)
    return img


def make_plant() -> Image.Image:
    img = Image.new("RGBA", (20, 28), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    rng = random.Random(123)
    # shadow
    d.ellipse([4, 25, 16, 28], fill=(26, 22, 20, 80))
    # foliage back layer
    for cx, cy, rx, ry, col in ((9, 6, 5, 4, TREE_DARK), (5, 9, 4, 4, TREE_DARK), (14, 9, 4, 4, TREE_DARK), (8, 12, 4, 4, TREE_DARK), (13, 13, 4, 4, TREE_DARK)):
        d.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=col)
    # stems
    for x0, y0, x1, y1 in ((10, 20, 7, 7), (10, 20, 13, 6), (10, 20, 10, 4), (10, 20, 5, 13), (10, 20, 15, 12)):
        d.line([x0, y0, x1, y1], fill=(36, 74, 54, 255))
    # front leaves with highlights
    for cx, cy, rx, ry, col in ((9, 6, 4, 3, TREE), (5, 10, 3, 3, TREE), (14, 9, 3, 3, TREE), (8, 13, 3, 3, TREE_MID), (13, 14, 3, 2, TREE), (10, 3, 3, 3, TREE_HI), (3, 14, 2, 2, TREE_MID), (17, 12, 2, 2, TREE)):
        d.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=col)
        d.point((cx - 1, cy - 1), fill=TREE_HI)
        d.point((cx, cy - 2), fill=TREE_HI)
    # terracotta pot
    d.polygon([(4, 18), (15, 18), (13, 26), (6, 26)], fill=INK)
    d.polygon([(5, 19), (14, 19), (12, 25), (7, 25)], fill=(181, 102, 68, 255))
    d.rectangle([4, 17, 15, 19], fill=INK)
    d.rectangle([5, 17, 14, 18], fill=(219, 135, 92, 255))
    d.line([5, 17, 14, 17], fill=(247, 186, 130, 255))
    d.line([7, 21, 7, 25], fill=(142, 77, 54, 255))
    d.line([12, 21, 12, 24], fill=(220, 143, 98, 255))
    d.rectangle([8, 22, 11, 23], fill=GOLD_DARK)
    d.point((9, 22), fill=GOLD_HI)
    return img


# ---------------------------------------------------------------- preview
def make_preview() -> None:
    os.makedirs(os.path.dirname(PREVIEW), exist_ok=True)
    bg = Image.open(os.path.join(OUT, "classroom", "room-classroom.png")).convert("RGBA")
    preview = Image.new("RGBA", (512, 288), (0, 0, 0, 255))
    preview.alpha_composite(bg, (0, 0))
    # v1 props placement
    for dx in (52, 116, 348, 412):
        for dy in (112, 194):
            preview.alpha_composite(Image.open(os.path.join(OUT, "props", "chair.png")).convert("RGBA"), (dx + 17, dy + 24))
            preview.alpha_composite(Image.open(os.path.join(OUT, "props", "desk.png")).convert("RGBA"), (dx, dy))
    for name, x, y in (("podium.png", 228, 52), ("cabinet.png", 22, 52), ("bookshelf.png", 462, 224), ("plant.png", 24, 238)):
        preview.alpha_composite(Image.open(os.path.join(OUT, "props", name)).convert("RGBA"), (x, y))
    preview.resize((1024, 576), Image.NEAREST).save(PREVIEW)
    print("preview", PREVIEW)


def main() -> None:
    os.makedirs(os.path.join(OUT, "classroom"), exist_ok=True)
    os.makedirs(os.path.join(OUT, "props"), exist_ok=True)
    bg = make_classroom_bg()
    bg.save(os.path.join(OUT, "classroom", "room-classroom.png"))
    for name, fn in (("desk", make_desk), ("chair", make_chair), ("podium", make_podium), ("cabinet", make_cabinet), ("bookshelf", make_bookshelf), ("plant", make_plant)):
        fn().save(os.path.join(OUT, "props", f"{name}.png"))
    print("generated classroom v2 art")
    make_preview()


if __name__ == "__main__":
    main()
