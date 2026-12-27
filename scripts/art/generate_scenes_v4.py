#!/usr/bin/env python3
"""《班级王朝》六场景美术 —— 与「教室 · 午后墨绿书院」同源的原创程序像素场景。

生成：
  public/assets/art/scenes/corridor.png    学校走廊
  public/assets/art/scenes/playground.png  操场
  public/assets/art/scenes/office.png      教师办公室
  public/assets/art/scenes/home.png        玩家家中
  public/assets/art/scenes/library.png     图书馆
  public/assets/art/scenes/rooftop.png     天台
全部 512×288、RGB/RGBA 本地 PNG；无 AI、无外部素材。可单场景运行：
  python scripts/art/generate_scenes_v4.py corridor
"""
from __future__ import annotations

import os
import random
import sys
import math
from PIL import Image, ImageDraw

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from scene_kit import *  # noqa: F401,F403

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.path.join(ROOT, "public", "assets", "art", "scenes")
PREVIEW_DIR = os.path.join(ROOT, ".tmp")


# ===========================================================================
# 1) 学校走廊
# ===========================================================================
def _top_door(img: Image.Image, cx: int, hint: str) -> None:
    """Top-wall classroom/office/library style door (outer x=cx±32, y=24..79)."""
    d = ImageDraw.Draw(img)
    x1, x2 = cx - 32, cx + 32
    # shadow on wall
    R(d, x1 - 2, 25, x2 + 3, 80, alpha(WOOD_DEEP, 90))
    R(d, x1, 24, x2, 79, WOOD_DEEP)
    R(d, x1 + 2, 26, x2 - 2, 78, WOOD_MID)
    R(d, x1 + 2, 26, x2 - 2, 27, WOOD_HI)
    R(d, x1 + 4, 29, x2 - 4, 78, WOOD_DARK)
    # door leaf
    R(d, x1 + 7, 31, x2 - 7, 78, (139, 86, 54, 255))
    R(d, x1 + 8, 31, x2 - 8, 31, WOOD_HI)
    R(d, x1 + 8, 31, x1 + 8, 78, WOOD_LIGHT)
    R(d, x2 - 8, 32, x2 - 8, 78, WOOD_DEEP)
    # glass upper panel with scene hint
    gx1, gx2, gy1, gy2 = x1 + 12, x2 - 12, 35, 52
    R(d, gx1 - 1, gy1 - 1, gx2 + 1, gy2 + 1, INK)
    if hint == "classroom":
        R(d, gx1, gy1, gx2, gy2, (35, 80, 64, 255))
        R(d, gx1 + 2, gy1 + 4, gx2 - 2, gy1 + 4, (228, 232, 208, 220))
        R(d, gx1 + 2, gy1 + 7, gx1 + 12, gy1 + 7, (228, 232, 208, 190))
        R(d, gx1 + 2, gy1 + 10, gx1 + 9, gy1 + 10, (228, 232, 208, 170))
        R(d, gx2 - 6, gy1 + 4, gx2 - 3, gy1 + 11, (232, 178, 86, 255))
    elif hint == "office":
        R(d, gx1, gy1, gx2, gy2, (92, 60, 42, 255))
        R(d, gx1 + 2, gy1 + 11, gx2 - 2, gy1 + 13, WOOD_MID)
        warm_glow(img, (gx1 + gx2) // 2, gy1 + 9, 9, (255, 206, 130), 90)
        R(d, gx1 + 3, gy1 + 6, gx1 + 5, gy1 + 10, PAPER)
        R(d, gx1 + 8, gy1 + 4, gx1 + 11, gy1 + 10, RED)
        R(d, gx1 + 14, gy1 + 5, gx1 + 17, gy1 + 10, TEAL_MID)
        R(d, gx1 + 20, gy1 + 7, gx1 + 23, gy1 + 10, GOLD)
        R(d, gx2 - 4, gy1 + 2, gx2 - 3, gy1 + 6, GOLD_HI)
    else:
        R(d, gx1, gy1, gx2, gy2, (58, 76, 64, 255))
        for sx in range(gx1 + 2, gx2 - 2, 4):
            bh = 5 + (sx % 3)
            col = (RED, BLUE, GOLD, TEAL_MID, PURPLE, ORANGE, CREAM)[(sx // 4) % 7]
            R(d, sx, gy2 - bh, sx + 2, gy2 - 1, col)
        R(d, gx1 + 2, gy1 + 2, gx2 - 2, gy1 + 2, WOOD_DARK)
    # glass sheen
    line(d, gx1 + 4, gy1 + 1, gx1 + 12, gy1 + 1, (255, 255, 255, 50))
    line(d, gx1 + 18, gy1 + 12, gx2 - 3, gy1 + 12, (255, 255, 255, 28))
    # lower panels
    for bx1, bx2 in ((x1 + 12, cx - 3), (cx + 3, x2 - 12)):
        d.rectangle([bx1, 57, bx2, 74], fill=WOOD_DARK, outline=INK_SOFT)
        R(d, bx1 + 2, 59, bx2 - 2, 62, WOOD_MID)
        d.rectangle([bx1 + 2, 64, bx2 - 2, 72], fill=(126, 78, 48, 255), outline=WOOD_DEEP)
    # kick plate, knob, hinges
    R(d, x1 + 8, 76, x2 - 8, 78, WOOD_DEEP)
    R(d, x2 - 13, 61, x2 - 11, 64, GOLD_DARK)
    R(d, x2 - 13, 61, x2 - 12, 62, GOLD_HI)
    P(d, x2 - 10, 63, GOLD_HI)
    R(d, x1 + 5, 39, x1 + 6, 42, GOLD_DARK)
    R(d, x1 + 5, 68, x1 + 6, 71, GOLD_DARK)


def _corridor_mat(img: Image.Image, x1: int, x2: int, y1: int, y2: int, color=(38, 86, 68, 255), gold=GOLD) -> None:
    d = ImageDraw.Draw(img)
    R(d, x1, y1, x2, y2, INK)
    R(d, x1 + 1, y1 + 1, x2 - 1, y2 - 1, color)
    d.rectangle([x1 + 2, y1 + 2, x2 - 2, y2 - 2], outline=gold)
    if x2 - x1 >= 40:
        for i, cx in enumerate(range(x1 + 10, x2 - 8, 8)):
            R(d, cx, y1 + 5, cx + 2, y1 + 6, gold)
            R(d, cx - 2, y1 + 8, cx, y1 + 9, alpha(gold, 170))
    else:
        R(d, (x1 + x2) // 2 - 2, y1 + 4, (x1 + x2) // 2 + 2, y1 + 6, gold)
    line(d, x1, y2 + 1, x2, y2 + 1, alpha(INK, 100))


def make_corridor() -> Image.Image:
    W, H = 512, 288
    rng = random.Random(4401)
    img = Image.new("RGBA", (W, H), INK)
    d = ImageDraw.Draw(img)

    # ---------- top wall: plaster, rail, wainscot
    plaster_wall(img, 0, 0, W - 1, 79, seed=31)
    R(d, 0, 0, W - 1, 1, WOOD_DEEP)
    line(d, 0, 1, W - 1, 1, GOLD_DARK)
    R(d, 0, 2, W - 1, 3, WOOD_LIGHT)
    line(d, 0, 4, W - 1, 4, WOOD_DEEP)
    wainscot(img, 0, 50, W - 1, 79, top_rail=3, bottom=0)
    R(d, 0, 77, W - 1, 78, WOOD_DEEP)
    line(d, 0, 79, W - 1, 79, INK)

    # ---------- floor: checker terracotta / cream tiles + runner rug
    tile_floor(img, 24, 80, 487, 237, size=32, base=(203, 176, 138, 255), alt=(186, 158, 122, 255), seam=(128, 101, 79, 255), seed=4, speckle=12)
    # warm/cool tile accents
    for ty in range(80, 238, 32):
        for tx in range(24, 488, 32):
            if ((tx // 32) + (ty // 32)) % 4 == 0:
                R(d, tx + 1, ty + 1, tx + 30, ty + 30, alpha((215, 188, 148, 255), 80))
            if ((tx // 32) * 3 + ty // 32) % 7 == 0:
                P(d, tx + 8, ty + 12, (150, 122, 96, 150)); P(d, tx + 22, ty + 25, (150, 122, 96, 130))
    # side walls/skirting strips
    for x0, x1, inner in ((0, 23, 23), (488, W - 1, 488)):
        wainscot(img, x0, 80, x1, 237, top_rail=0, bottom=0)
        line(d, inner, 80, inner, 237, WOOD_DEEP)
        line(d, inner + (1 if x0 == 0 else -1), 80, inner + (1 if x0 == 0 else -1), 237, WOOD_LIGHT)
    R(d, 24, 80, 487, 80, alpha(INK, 110))
    R(d, 24, 80, 24, 237, alpha(INK, 100))
    R(d, 487, 80, 487, 237, alpha(INK, 100))

    # soft light pools on floor
    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0)); od = ImageDraw.Draw(ov)
    od.polygon([(454, 80), (500, 80), (454, 237), (334, 237)], fill=(255, 214, 150, 22))
    od.polygon([(70, 80), (116, 80), (176, 237), (118, 237)], fill=(255, 214, 150, 16))
    od.polygon([(220, 80), (270, 80), (330, 237), (280, 237)], fill=(255, 214, 150, 12))
    img.alpha_composite(ov)

    # central runner rug (from y=104..220)
    rug = Image.new("RGBA", (W, H), (0, 0, 0, 0)); rd = ImageDraw.Draw(rug)
    R(rd, 206, 103, 305, 221, alpha(INK, 90))
    R(rd, 208, 102, 303, 218, (30, 67, 58, 255))
    R(rd, 214, 102, 297, 218, (46, 98, 82, 255))
    rd.rectangle([214, 102, 297, 218], outline=GOLD)
    rd.rectangle([220, 108, 291, 212], outline=(122, 160, 132, 255))
    # geometric diamonds down the rug
    for i, yy in enumerate(range(118, 206, 18)):
        col = GOLD if i % 2 == 0 else (196, 154, 84, 255)
        rd.polygon([(256, yy - 6), (262, yy), (256, yy + 6), (250, yy)], outline=col)
        rd.point((256, yy), fill=CREAM)
        if i % 2 == 0:
            for sx in (233, 279):
                rd.polygon([(sx, yy - 4), (sx + 4, yy), (sx, yy + 4), (sx - 4, yy)], fill=(92, 148, 122, 255))
        else:
            for sx in (238, 274):
                rd.rectangle([sx - 2, yy - 1, sx + 2, yy + 1], fill=(146, 104, 62, 255))
    # rug edge pattern
    for xx in range(222, 291, 6):
        rd.point((xx, 110), fill=GOLD_HI); rd.point((xx, 210), fill=GOLD_HI)
    # fringe
    for xx in range(212, 298, 4):
        line(rd, xx, 219, xx, 224, alpha(CREAM, 160))
    img.alpha_composite(rug)

    # ---------- top wall displays (behind door plaques? draw before plaques)
    # left school emblem / motto frame
    R(d, 7, 23, 54, 72, alpha(INK, 100))
    R(d, 8, 22, 53, 71, WOOD_DEEP)
    R(d, 10, 24, 51, 69, WOOD_MID)
    R(d, 10, 24, 51, 25, WOOD_HI)
    R(d, 13, 27, 48, 67, (36, 78, 64, 255))
    d.rectangle([13, 27, 48, 67], outline=GOLD_DARK)
    # open book + crown in emblem
    R(d, 21, 47, 40, 56, GOLD_DARK)
    R(d, 22, 47, 31, 55, CREAM); R(d, 32, 47, 40, 55, (228, 220, 192, 255))
    line(d, 31, 48, 31, 57, WOOD_DARK); line(d, 32, 48, 32, 57, WOOD_DARK)
    for (px, py) in ((22, 51), (25, 51), (28, 51), (34, 51), (37, 51), (23, 53), (27, 53), (35, 53), (38, 53)):
        P(d, px, py, (132, 110, 84, 255))
    poly(d, [(23, 42), (25, 33), (28, 38), (31, 30), (34, 38), (37, 33), (39, 42)], GOLD)
    line(d, 23, 43, 39, 43, GOLD_HI)
    P(d, 25, 34, GOLD_HI); P(d, 31, 31, GOLD_HI); P(d, 37, 34, GOLD_HI)
    P(d, 30, 40, RED); P(d, 32, 40, RED)
    # glass sheen
    line(d, 15, 29, 25, 29, (255, 255, 255, 44)); line(d, 16, 31, 21, 31, (255, 255, 255, 28))
    R(d, 4, 70, 57, 73, alpha(INK, 70))

    # honor roll trophy cabinet between classroom & office: x=130..206, y=24..76
    R(d, 128, 24, 208, 77, alpha(INK, 100))
    R(d, 129, 23, 207, 76, WOOD_DEEP)
    R(d, 131, 25, 205, 74, WOOD_MID)
    R(d, 131, 25, 205, 26, WOOD_HI)
    R(d, 134, 29, 202, 72, (34, 72, 63, 255))
    d.rectangle([134, 29, 202, 72], outline=GOLD_DARK)
    # shelves
    for sy in (47, 60):
        R(d, 135, sy, 201, sy + 1, WOOD_LIGHT)
        line(d, 135, sy + 2, 201, sy + 2, WOOD_DEEP)
    # trophies & books
    for tx, base, col, scale in ((143, 46, GOLD, 1.0), (158, 46, (214, 216, 210, 255), 0.8), (173, 46, (204, 140, 74, 255), 0.9), (190, 46, GOLD_HI, 0.7)):
        h = int(8 * scale) + 3
        R(d, tx, base - h, tx + 6, base, col)
        R(d, tx - 1, base - h + 1, tx - 1, base - h + 3, col); R(d, tx + 7, base - h + 1, tx + 7, base - h + 3, col)
        R(d, tx + 2, base - 1, tx + 4, base + 1, WOOD_DARK)
        P(d, tx + 2, base - h, GOLD_HI if col != GOLD_HI else CREAM)
    for tx in (140, 145, 169):
        R(d, tx, 52, tx + 2, 59, (RED, BLUE, GOLD)[tx % 3])
        R(d, tx - 1, 55, tx + 3, 56, GOLD_HI)
    R(d, 180, 52, 199, 59, (124, 78, 48, 255)); R(d, 182, 53, 197, 58, PAPER)
    line(d, 184, 55, 194, 55, (155, 130, 100, 255)); line(d, 184, 57, 191, 57, (155, 130, 100, 255))
    # glass shine
    line(d, 138, 31, 148, 31, (255, 255, 255, 44)); line(d, 190, 62, 199, 62, (255, 255, 255, 26))
    line(d, 198, 32, 198, 55, (255, 255, 255, 24))

    # notice board between office & library: x=284..368, y=24..76
    R(d, 282, 24, 370, 78, alpha(INK, 100))
    R(d, 283, 23, 369, 77, WOOD_DEEP)
    R(d, 285, 25, 367, 75, WOOD_MID)
    R(d, 285, 25, 367, 26, WOOD_HI)
    R(d, 288, 29, 364, 72, (181, 131, 86, 255))
    d.rectangle([288, 29, 364, 72], outline=GOLD_DARK)
    # cork texture
    for _ in range(40):
        P(d, rng.randint(290, 362), rng.randint(31, 70), rng.choice(((161, 114, 76, 255), (201, 151, 102, 255), (148, 102, 68, 255))))
    notes = [(292, 33, 305, 46, (247, 237, 210, 255), RED), (310, 32, 324, 45, (249, 226, 158, 255), BLUE), (332, 33, 343, 48, (214, 234, 224, 255), TEAL_MID), (347, 34, 360, 45, (248, 230, 224, 255), RED), (293, 51, 307, 67, (247, 232, 210, 255), GOLD_DARK), (313, 50, 323, 65, (225, 236, 218, 255), BLUE), (329, 52, 346, 67, (249, 238, 210, 255), RED_HI), (350, 50, 361, 66, (247, 224, 160, 255), TEAL_MID)]
    for x1, y1, x2, y2, fill, pin in notes:
        R(d, x1 + 1, y1 + 1, x2 + 1, y2 + 1, alpha(INK, 70))
        R(d, x1, y1, x2, y2, fill)
        R(d, x1, y1, x2, y1 + 1, shade(fill, 0.1))
        P(d, x1 + 2, y1 + 2, pin); P(d, x1 + 1, y1 + 2, GOLD_HI)
        for ly in range(y1 + 5, y2 - 1, 3):
            line(d, x1 + 2, ly, x2 - 2, ly, alpha((110, 92, 74, 170), 200))
    # red ribbon header strip
    poly(d, [(312, 29), (344, 29), (344, 33), (340, 36), (344, 39), (344, 41), (312, 41), (312, 37), (304, 37), (308, 35), (304, 33), (308, 33)], fill=RED)
    R(d, 314, 33, 342, 35, RED_HI if False else RED)
    line(d, 315, 33, 337, 33, GOLD_HI)

    # narrow right window x448..502,y22..68
    d.rectangle([446, 20, 504, 72], fill=alpha(INK, 100))
    R(d, 448, 22, 502, 70, WOOD_DEEP)
    R(d, 450, 24, 500, 68, WOOD_MID)
    R(d, 450, 24, 500, 25, WOOD_HI)
    R(d, 453, 27, 497, 64, (157, 214, 228, 255))
    for gy in range(27, 65):
        t = (gy - 27) / 37
        col = tuple(int((119 + t * 88)), ) if False else (int(119 + t * 90), int(186 + t * 44), int(218 + t * 8), 255)
        line(d, 453, gy, 497, gy, col)
    # clouds & trees & distant roof
    ellipse(d, 460, 33, 482, 39, fill=(247, 247, 236, 255)); ellipse(d, 466, 31, 475, 36, fill=(250, 250, 240, 255))
    R(d, 453, 54, 497, 64, (100, 148, 114, 255))
    for tx in (460, 472, 486):
        ellipse(d, tx - 5, 46, tx + 5, 57, fill=TREE_DARK); ellipse(d, tx - 3, 45, tx + 2, 52, fill=TREE); R(d, tx, 54, tx + 1, 63, WOOD_DARK)
    R(d, 478, 49, 491, 57, (228, 212, 177, 255)); poly(d, [(476, 50), (493, 50), (490, 46), (479, 46)], fill=RED)
    R(d, 455, 27, 495, 27, (24, 38, 42, 120))
    # mullions
    R(d, 474, 27, 476, 64, WOOD_DEEP); line(d, 475, 27, 475, 64, WOOD_HI)
    R(d, 453, 44, 497, 46, WOOD_DEEP); line(d, 453, 45, 497, 45, WOOD_LIGHT)
    # sill & curtains
    R(d, 445, 70, 505, 74, WOOD_MID); line(d, 445, 70, 505, 70, WOOD_HI); line(d, 445, 74, 505, 74, WOOD_DEEP)
    for px, flip in ((444, False), (498, True)):
        R(d, px, 18, px + 7, 72, (240, 232, 212, 255))
        for yy in range(19, 72, 4):
            line(d, px + (2 if not flip else 4), yy, px + (2 if not flip else 4), yy + 2, (208, 190, 158, 255))
        R(d, px - 1, 45, px + 8, 47, GOLD_DARK); line(d, px, 45, px + 7, 45, GOLD_HI)
        R(d, px, 18, px + 7, 20, WOOD_DARK); R(d, px + 1, 15, px + 6, 17, GOLD_DARK)

    # ---------- top doors + plaques + mats
    _top_door(img, 92, "classroom")
    _top_door(img, 244, "office")
    _top_door(img, 408, "library")
    plaque(img, "教室", 92, 12, size=12, fg=CREAM, bg=TEAL_DARK, border=GOLD, pad_x=5, pad_y=1)
    plaque(img, "办公室", 244, 12, size=12, fg=WOOD_GLOW, bg=(91, 58, 38, 255), border=GOLD, pad_x=5, pad_y=1)
    plaque(img, "图书馆", 408, 12, size=12, fg=CREAM, bg=(52, 74, 62, 255), border=GOLD, pad_x=5, pad_y=1)
    _corridor_mat(img, 66, 118, 82, 94, color=(38, 86, 68, 255), gold=GOLD)
    _corridor_mat(img, 218, 270, 82, 94, color=(110, 70, 44, 255), gold=GOLD_HI)
    _corridor_mat(img, 382, 434, 82, 94, color=(78, 54, 58, 255), gold=GOLD)

    # ---------- bottom wall + 3 exit portals
    R(d, 0, 238, W - 1, 287, TEAL_SHADE)
    # top rail
    R(d, 0, 238, W - 1, 241, WOOD_DARK); line(d, 0, 238, W - 1, 238, WOOD_HI); line(d, 0, 239, W - 1, 239, WOOD_MID); line(d, 0, 241, W - 1, 241, WOOD_DEEP)
    # wainscot panels
    for bx in range(0, W, 16):
        R(d, bx + 1, 242, bx + 14, 276, TEAL_SHADE if (bx // 16) % 2 else TEAL)
        line(d, bx + 1, 242, bx + 1, 276, TEAL_MID)
        line(d, bx + 14, 242, bx + 14, 276, TEAL_DEEP)
        line(d, bx, 242, bx, 276, TEAL_DEEP)
        if (bx // 16) % 2 == 0:
            line(d, bx + 4, 249, bx + 11, 249, TEAL_MID); P(d, bx + 8, 256, GOLD_DARK); line(d, bx + 4, 263, bx + 11, 263, TEAL_DEEP)
    R(d, 0, 276, W - 1, 279, WOOD_DARK); line(d, 0, 276, W - 1, 276, WOOD_MID); line(d, 0, 279, W - 1, 279, WOOD_DEEP)
    R(d, 0, 280, W - 1, 287, (28, 48, 42, 255))
    for i in range(8):
        R(d, 0, 280 + i, W - 1, 280 + i, (28 + i, 48 + i * 2, 42 + i))
    line(d, 0, 238, W - 1, 238, alpha(INK, 110))

    # -- playground portal (left bottom)
    px1, px2 = 58, 134
    R(d, px1 - 2, 234, px2 + 2, 288, alpha(INK, 100))
    R(d, px1, 232, px2, 288, WOOD_DEEP)
    R(d, px1 + 2, 234, px2 - 2, 250, WOOD_MID)
    R(d, px1 + 2, 234, px2 - 2, 235, WOOD_HI)
    R(d, px1 + 4, 252, px1 + 10, 288, WOOD_DARK); R(d, px2 - 10, 252, px2 - 4, 288, WOOD_DARK)
    line(d, px1 + 5, 253, px1 + 5, 287, WOOD_LIGHT); line(d, px2 - 5, 253, px2 - 5, 287, WOOD_LIGHT)
    # opening: bright outdoor glimpse
    ox1, ox2, oy1, oy2 = px1 + 10, px2 - 10, 252, 287
    for gy in range(oy1, oy2 + 1):
        t = (gy - oy1) / max(1, oy2 - oy1)
        if t < 0.45:
            k = t / 0.45
            col = (int(128 + k * 68), int(198 + k * 28), int(226 + k * 4), 255)
        else:
            k = (t - 0.45) / 0.55
            col = (int(116 - k * 22), int(166 - k * 22), int(105 - k * 16), 255)
        line(d, ox1, gy, ox2, gy, col)
    ellipse(d, ox1 + 8, oy1 + 10, ox1 + 22, oy1 + 20, fill=(250, 247, 236, 255))
    # trees, distant building, sunlit path
    for tx in (ox1 + 10, ox2 - 10):
        ellipse(d, tx - 8, oy1 + 12, tx + 8, oy1 + 27, fill=TREE_DARK); ellipse(d, tx - 5, oy1 + 9, tx + 4, oy1 + 21, fill=TREE); R(d, tx, oy1 + 24, tx + 1, oy1 + 30, WOOD_DARK)
    R(d, ox1 + 20, oy1 + 15, ox1 + 32, oy1 + 24, (226, 208, 170, 255)); poly(d, [(ox1 + 18, oy1 + 16), (ox1 + 34, oy1 + 16), (ox1 + 31, oy1 + 11), (ox1 + 21, oy1 + 11)], fill=RED)
    poly(d, [(ox1 + 17, oy2), (ox2 - 17, oy2), (ox2 - 7, oy1 + 23), (ox1 + 7, oy1 + 23)], fill=(224, 204, 154, 255))
    for sy in range(oy1 + 25, oy2, 3):
        line(d, ox1 + 18, sy, ox2 - 18, sy, (200, 174, 124, 200))
    # arch top wood corners & plaque
    plaque(img, "操场", 96, 242, size=12, fg=GOLD_HI, bg=(53, 92, 62, 255), border=GOLD, pad_x=7, pad_y=1)
    # playground mat
    _corridor_mat(img, 72, 120, 222, 233, color=(54, 102, 72, 255), gold=GOLD_HI)

    # -- cafeteria portal (bottom, between playground and home)
    cx1, cx2 = 146, 206
    R(d, cx1 - 2, 234, cx2 + 2, 288, alpha(INK, 100))
    R(d, cx1, 232, cx2, 288, WOOD_DEEP)
    R(d, cx1 + 2, 234, cx2 - 2, 250, WOOD_MID)
    R(d, cx1 + 2, 234, cx2 - 2, 235, WOOD_HI)
    R(d, cx1 + 4, 252, cx2 - 4, 287, (139, 86, 54, 255))
    d.rectangle([cx1 + 4, 252, cx2 - 4, 287], outline=INK_SOFT)
    # warm serving hatch with three lunch trays
    R(d, cx1 + 7, 254, cx2 - 7, 264, (255, 215, 140, 255))
    d.rectangle([cx1 + 7, 254, cx2 - 7, 264], outline=WOOD_DEEP)
    for tx, col in ((cx1 + 14, RED_HI), (cx1 + 28, GOLD_HI), (cx1 + 42, TEAL_MID)):
        R(d, tx, 259, tx + 8, 262, (248, 236, 210, 255))
        R(d, tx + 2, 257, tx + 6, 259, col)
    line(d, cx1 + 10, 256, cx1 + 20, 256, (255, 250, 225, 180))
    # lower panels + knob
    for bx1, bx2 in ((cx1 + 10, cx2 - 38), (cx1 + 32, cx2 - 10)):
        d.rectangle([bx1, 268, bx2, 282], fill=(116, 62, 46, 255), outline=WOOD_DARK)
        R(d, bx1 + 2, 270, bx2 - 2, 271, (182, 112, 80, 255))
    R(d, cx2 - 14, 269, cx2 - 12, 272, GOLD_HI)
    plaque(img, "食堂", (cx1 + cx2) // 2, 242, size=12, fg=GOLD_HI, bg=(102, 62, 38, 255), border=GOLD, pad_x=5, pad_y=1)
    # cafeteria mat: warm wood with tray motif
    _corridor_mat(img, cx1 + 8, cx2 - 8, 222, 233, color=(104, 66, 44, 255), gold=GOLD_HI)

    # -- home door (center bottom)
    hx = 246
    R(d, 214, 234, 278, 288, alpha(INK, 100))
    R(d, 216, 232, 276, 288, WOOD_DEEP)
    R(d, 218, 234, 274, 250, WOOD_MID); R(d, 218, 234, 274, 235, WOOD_HI)
    R(d, 222, 252, 270, 287, (138, 78, 54, 255)); R(d, 222, 252, 270, 252, WOOD_HI)
    d.rectangle([222, 252, 270, 287], outline=WOOD_DEEP)
    # panels
    for bx1, bx2 in ((227, 241), (251, 265)):
        d.rectangle([bx1, 257, bx2, 270], fill=(116, 62, 46, 255), outline=WOOD_DARK); R(d, bx1 + 2, 259, bx2 - 2, 260, (182, 112, 80, 255))
        d.rectangle([bx1, 273, bx2, 283], outline=WOOD_DARK)
    # glowing oval window
    ellipse(d, 238, 255, 254, 267, fill=INK); ellipse(d, 240, 257, 252, 265, fill=(255, 214, 132, 255)); ellipse(d, 243, 259, 249, 262, fill=(255, 242, 190, 255))
    line(d, 246, 257, 246, 265, GOLD_DARK); line(d, 240, 261, 252, 261, GOLD_DARK)
    R(d, 264, 270, 266, 273, GOLD_HI); P(d, 265, 271, GOLD_DARK)
    # small house-shaped plaque
    plaque(img, "家", hx, 242, size=12, fg=GOLD_HI, bg=(102, 58, 44, 255), border=GOLD, pad_x=8, pad_y=1)
    # home mat
    _corridor_mat(img, 222, 270, 222, 233, color=(108, 64, 50, 255), gold=GOLD_HI)

    # -- rooftop door (right bottom)
    rx = 406
    R(d, 372, 234, 440, 288, alpha(INK, 100))
    R(d, 374, 232, 438, 288, (56, 72, 78, 255)); R(d, 376, 234, 436, 250, (85, 108, 112, 255))
    R(d, 376, 234, 436, 235, (160, 184, 182, 255)); R(d, 374, 238, 438, 239, (40, 56, 62, 255))
    R(d, 382, 252, 430, 287, (78, 102, 108, 255)); d.rectangle([382, 252, 430, 287], outline=(36, 48, 54, 255)); R(d, 382, 252, 430, 253, (170, 194, 190, 255))
    # rivets
    for yy in (258, 273):
        for xx in (386, 394, 418, 426):
            P(d, xx, yy, (206, 216, 210, 220))
    # wired glass window with sky
    R(d, 390, 259, 421, 274, (32, 48, 54, 255)); R(d, 392, 261, 419, 272, (149, 202, 224, 255))
    ellipse(d, 399, 263, 414, 269, fill=(247, 247, 236, 255)); R(d, 392, 269, 419, 272, (102, 145, 124, 255))
    for gx in range(394, 420, 5):
        line(d, gx, 261, gx, 272, (66, 88, 94, 180))
    for gy in range(263, 273, 4):
        line(d, 392, gy, 419, gy, (66, 88, 94, 180))
    d.rectangle([390, 259, 421, 274], outline=(36, 48, 54, 255))
    R(d, 423, 269, 425, 273, GOLD_HI); P(d, 425, 270, GOLD_DARK)
    plaque(img, "天台", rx, 242, size=12, fg=(230, 244, 238, 255), bg=(48, 76, 86, 255), border=GOLD, pad_x=7, pad_y=1)
    # rooftop mat: steel blue with up chevrons
    _corridor_mat(img, 384, 428, 222, 233, color=(62, 86, 96, 255), gold=(190, 214, 210, 255))

    # ---------- potted plants on floor sides + contact shadows
    for cx, by, sz, sd in ((38, 232, 22, 12), (478, 232, 20, 17)):
        d = ImageDraw.Draw(img)
        R(d, cx - sz // 2, by - 2, cx + sz // 2, by + 2, alpha(INK, 70))
        potted_plant(d, cx, by, size=sz, seed=sd)

    # overall subtle pixel vignette corners
    ov2 = Image.new("RGBA", (W, H), (0, 0, 0, 0)); od2 = ImageDraw.Draw(ov2)
    for i in range(8):
        od2.line([i, 80 + i, 30 - i, 80 + i], fill=(30, 22, 22, 28))
        od2.line([W - 1 - i, 80 + i, W - 31 + i, 80 + i], fill=(30, 22, 22, 28))
    img.alpha_composite(ov2)
    return img


# ===========================================================================
# 2) 学校操场
# ===========================================================================
def make_playground() -> Image.Image:
    """操场（拆分版）：只保留跑道/足球场/教学楼/花园与通往独立篮球场的支路。

    构图保持：上方晚霞/教学楼、左侧跑道+足球场、中间步道与底部出口；右侧原篮球场位置改为草坪花园，支路通往独立篮球场场景；
    太阳在右上，所有投影统一落向左下。
    """
    W, H = 512, 288
    rng = random.Random(5502)
    img = Image.new("RGBA", (W, H), INK)
    d = ImageDraw.Draw(img)

    # ================= sky & far landscape（保持原构图/色彩） =================
    sky_gradient(d, 0, 0, W - 1, 108, [(0.0, (99, 166, 210)), (0.45, (148, 203, 224)), (0.78, (221, 229, 197)), (1.0, (243, 219, 169))])
    ellipse(d, 418, 10, 450, 42, fill=(255, 233, 164, 70)); ellipse(d, 422, 14, 446, 38, fill=(255, 222, 134, 110)); ellipse(d, 427, 19, 441, 33, fill=(255, 243, 190, 255))
    warm_glow(img, 434, 26, 58, (255, 218, 138), 34); d = ImageDraw.Draw(img)
    cloud(d, 64, 34, 76, 22, body=(249, 247, 236, 255), shade_col=(201, 226, 233, 255))
    cloud(d, 244, 20, 54, 15, body=(250, 248, 238, 255), shade_col=(205, 228, 232, 255))
    cloud(d, 158, 66, 46, 11, body=(247, 245, 232, 255), shade_col=(207, 226, 224, 255))
    cloud(d, 350, 54, 36, 9, body=(247, 246, 232, 255), shade_col=(208, 226, 222, 255))
    for bx, by in ((280, 48), (294, 43), (308, 50), (326, 38)):
        line(d, bx - 3, by, bx, by - 2, (62, 78, 92, 255)); line(d, bx, by - 2, bx + 3, by, (62, 78, 92, 255))
    for i in range(W):
        h = int(10 * math.sin(i / 42.0) + 6 * math.sin(i / 19.0 + 1.2))
        R(d, i, 90 + h, i, 108, HILL_FAR if i % 2 else (131, 172, 136, 255))
    R(d, 0, 98, W - 1, 110, HILL_NEAR)
    for i in range(0, W, 13):
        ellipse(d, i - 8, 91 + (i % 5), i + 12, 104, fill=TREE_DARK if i % 3 else TREE)

    # ================= lawn =================
    R(d, 0, 104, W - 1, H - 1, (112, 158, 104, 255))
    for band, yy in enumerate(range(104, H, 22)):
        col = (117, 164, 107, 255) if band % 2 == 0 else (102, 148, 96, 255)
        R(d, 0, yy, W - 1, min(yy + 21, H - 1), col)
    for _ in range(72):
        px, py = rng.randint(4, 506), rng.randint(108, 284)
        P(d, px, py, rng.choice(((80, 128, 84, 255), (132, 178, 118, 255), (72, 118, 80, 255))))
    grass_tufts(d, 8, 120, 504, 284, count=76, seed=5)
    for fx, fy in ((40, 170), (66, 250), (300, 132), (480, 266), (320, 100), (18, 122), (410, 132)):
        flower_patch(d, fx, fy, seed=fx)

    # ================= running track: closed stadium (parallel straights + symmetric bends) =================
    TCX, TCY, TR = 134, 200, 70
    LEFT_C, RIGHT_C = 94, 174          # centers of the two semicircular bends (symmetric about x=134)
    outer = 70
    bend = 70

    def fill_stadium(radius: int, color) -> None:
        d.rectangle([LEFT_C, TCY - radius, RIGHT_C, TCY + radius], fill=color)
        d.ellipse([LEFT_C - radius, TCY - radius, LEFT_C + radius, TCY + radius], fill=color)
        d.ellipse([RIGHT_C - radius, TCY - radius, RIGHT_C + radius, TCY + radius], fill=color)

    def stadium_line(radius: int, color, width: int = 1) -> None:
        # straights
        line(d, LEFT_C, TCY - radius, RIGHT_C, TCY - radius, color, width)
        line(d, LEFT_C, TCY + radius, RIGHT_C, TCY + radius, color, width)
        # symmetric bends: left 90..270, right -90..90
        d.arc([LEFT_C - radius, TCY - radius, LEFT_C + radius, TCY + radius], 90, 270, fill=color, width=width)
        d.arc([RIGHT_C - radius, TCY - radius, RIGHT_C + radius, TCY + radius], -90, 90, fill=color, width=width)

    # dark outer kerb + four equal lanes (6px each): radii 71/65/59/53/47
    fill_stadium(71, (78, 46, 40, 255))
    fill_stadium(70, (170, 94, 70, 255))
    fill_stadium(65, (188, 106, 78, 255))
    fill_stadium(60, (177, 97, 72, 255))
    fill_stadium(55, (194, 111, 81, 255))
    fill_stadium(50, (118, 166, 104, 255))
    # lane texture (subtle clay speckles; kept inside lanes only by sampling rings)
    for _ in range(160):
        ang = rng.random() * math.pi * 2
        rr = rng.randint(51, 69)
        px = rng.choice((LEFT_C, RIGHT_C)) + int(rr * math.cos(ang)) + rng.randint(-1, 1)
        py = TCY + int(rr * math.sin(ang)) + rng.randint(-1, 1)
        # only draw if inside band (not in infield or outside)
        if 0 <= px < W and 0 <= py < H:
            if (px < LEFT_C or px > RIGHT_C):
                dd = math.hypot(px - (LEFT_C if px < LEFT_C else RIGHT_C), py - TCY)
                if not (50 <= dd <= 70):
                    continue
            elif not (50 <= abs(py - TCY) <= 70):
                continue
            P(d, px, py, rng.choice(((166, 90, 68, 190), (204, 126, 92, 160), (154, 80, 62, 180))))
    # continuous lane lines (cream, equal spacing)
    for rr in (70, 65, 60, 55):
        stadium_line(rr, (246, 224, 180, 235))
    stadium_line(50, (246, 240, 208, 245))
    # finish line across all 4 lanes on the bottom straight (start/finish + lane numbers ticks)
    for lane_i in range(4):
        yc = TCY + 52 + lane_i * 5
        for seg in range(3):
            col = (250, 244, 220, 255) if (lane_i + seg) % 2 == 0 else (66, 52, 48, 235)
            R(d, 134 + seg * 2, yc - 2, 135 + seg * 2, yc + 2, col)
    # small start ticks on the straight (added facility, subtle)
    for i, yy in enumerate(range(TCY + 51, TCY + 71, 5)):
        P(d, 143 + (i % 2) * 2, yy, (250, 238, 200, 220))

    # ================= infield grass (inside oval) with mowing stripes =================
    for yy in range(TCY - 49, TCY + 50, 2):
        dy = yy - TCY
        inner = 50
        if abs(dy) <= inner:
            dx = math.sqrt(max(0.0, inner * inner - dy * dy))
            col = (125, 172, 108, 255) if ((yy - (TCY - 50)) // 10) % 2 == 0 else (113, 160, 102, 255)
            d.line([int(LEFT_C - dx), yy, int(RIGHT_C + dx), yy], fill=col)
    # infield grass tufts & tiny flowers outside pitch (margins)
    for _ in range(34):
        px = rng.randint(55, 218); py = rng.randint(156, 244)
        if 70 <= px <= 198 and 163 <= py <= 237:
            continue
        P(d, px, py, rng.choice(((82, 128, 86, 255), (142, 184, 122, 255), (94, 140, 92, 255))))
    for fx, fy in ((55, 181), (216, 180), (58, 240), (207, 224), (180, 155)):
        flower_patch(d, fx, fy, seed=fx + fy)

    # ================= football pitch (complete regulation markings, both ends) =================
    PX1, PY1, PX2, PY2 = 70, 163, 198, 237
    PCX, PCY = (PX1 + PX2) // 2, (PY1 + PY2) // 2   # 134, 200
    # pitch base with mowing stripes
    R(d, PX1, PY1, PX2, PY2, (126, 176, 108, 255))
    for i, yy in enumerate(range(PY1, PY2, 8)):
        R(d, PX1 + 1, yy, PX2 - 1, min(yy + 7, PY2 - 1), (131, 181, 113, 255) if i % 2 == 0 else (116, 164, 102, 255))
    line(d, PX1, PY2 + 1, PX2, PY2 + 1, (58, 84, 66, 140))
    # football markings in warm chalk white
    FC = (250, 244, 216, 250)
    d.rectangle([PX1, PY1, PX2, PY2], outline=FC, width=1)
    VLINE = PCX
    line(d, VLINE, PY1, VLINE, PY2, FC)
    ellipse(d, PCX - 11, PCY - 11, PCX + 11, PCY + 11, outline=FC)
    ellipse(d, PCX - 1, PCY - 1, PCX + 1, PCY + 1, fill=FC)
    # penalty areas (depth 22, width 44) & goal areas (depth 7, width 22), both ends
    PA_D, PA_W = 21, 42
    GA_D, GA_W = 7, 20
    d.rectangle([PX1, PCY - PA_W // 2, PX1 + PA_D, PCY + PA_W // 2], outline=FC)
    d.rectangle([PX2 - PA_D, PCY - PA_W // 2, PX2, PCY + PA_W // 2], outline=FC)
    d.rectangle([PX1, PCY - GA_W // 2, PX1 + GA_D, PCY + GA_W // 2], outline=FC)
    d.rectangle([PX2 - GA_D, PCY - GA_W // 2, PX2, PCY + GA_W // 2], outline=FC)
    # penalty spots + arcs (outside penalty area), both ends
    for sx, ang0, ang1 in ((PX1 + 13, -55, 55), (PX2 - 13, 125, 235)):
        ellipse(d, sx - 1, PCY - 1, sx + 1, PCY + 1, fill=FC)
        d.arc([sx - 10, PCY - 10, sx + 10, PCY + 10], ang0, ang1, fill=FC)
    # corner arcs
    for (cx0, cy0, a0, a1) in ((PX1, PY1, 0, 90), (PX2, PY1, 90, 180), (PX1, PY2, 270, 360), (PX2, PY2, 180, 270)):
        d.arc([cx0 - 4, cy0 - 4, cx0 + 4, cy0 + 4], a0, a1, fill=FC)

    # football goals at both ends (posts, crossbar, net; outside the goal line)
    GOAL_Y1, GOAL_Y2 = PCY - 7, PCY + 7   # 14px mouth (scaled for pixel pitch)
    for side in (-1, 1):
        # left goal box x=72..78 ; right x=214..220
        gx1, gx2 = (PX1 - 6, PX1) if side < 0 else (PX2, PX2 + 6)
        # ground shadow is in the cast-shadow overlay (light from upper-right -> lower-left)
        # net mesh interior (opaque soft green-grey so pixel art stays crisp)
        R(d, gx1, GOAL_Y1, gx2, GOAL_Y2, (100, 130, 100, 255))
        for nx in range(gx1 + 2, gx2, 2):
            line(d, nx, GOAL_Y1 + 1, nx, GOAL_Y2 - 1, (244, 246, 232, 130))
        for ny in range(GOAL_Y1 + 2, GOAL_Y2, 2):
            line(d, gx1 + 1, ny, gx2 - 1, ny, (244, 246, 232, 120))
        # frame (white posts/crossbar) + dark outline for crisp pixel look
        d.rectangle([gx1 - 1, GOAL_Y1 - 1, gx2 + 1, GOAL_Y2 + 1], outline=(34, 44, 38, 220))
        d.rectangle([gx1, GOAL_Y1, gx2, GOAL_Y2], outline=(252, 249, 235, 255))
        R(d, PX1 - 1 if side < 0 else PX2, GOAL_Y1 - 1, PX1 if side < 0 else PX2 + 1, GOAL_Y1 + 1, (252, 249, 235, 255))
        R(d, PX1 - 1 if side < 0 else PX2, GOAL_Y2 - 1, PX1 if side < 0 else PX2 + 1, GOAL_Y2 + 1, (252, 249, 235, 255))
        # little goal net back shading
        R(d, gx1, GOAL_Y2 - 1, gx2, GOAL_Y2, (128, 138, 122, 120))

    # ================= walkway: vertical path between track & court + plaza at entrance =================
    # plaza in front of door (keeps entrance unobstructed) + vertical path to bottom exit
    PATH_COL = (218, 191, 151, 255); SEAMC = (186, 156, 118, 255); EDGE = (128, 104, 82, 255)
    # dark under-edge / shading for path
    R(d, 244, 102, 366, 136, (92, 72, 56, 255))
    R(d, 246, 104, 362, 134, EDGE); R(d, 248, 106, 360, 132, PATH_COL)
    # vertical path（52px 宽，位于跑道右侧与球场左侧之间，不再被球场压窄）
    R(d, 246, 132, 302, 288, EDGE); R(d, 248, 132, 300, 288, PATH_COL)
    # brick/stone joints on plaza & path
    for yy in range(112, 132, 8):
        line(d, 250, yy, 358, yy, SEAMC)
        for xx in range(256 + ((yy // 8) % 2) * 14, 356, 28):
            line(d, xx, yy, xx, yy + 7, SEAMC)
    for yy in range(138, 288, 10):
        line(d, 250, yy, 298, yy, SEAMC)
        for xx in range(256 + ((yy // 10) % 2) * 10, 298, 20):
            line(d, xx, yy, xx, yy + 9, SEAMC)
        # 中央走道：浅色磨损高光，让道路更清晰
        line(d, 268, yy + 2, 282, yy + 2, (228, 202, 162, 255))
    # path edge highlight + scattered wear
    line(d, 248, 134, 248, 286, (242, 216, 174, 255)); line(d, 300, 134, 300, 286, (158, 130, 100, 255))
    for _ in range(30):
        px, py = rng.randint(252, 296), rng.randint(138, 284)
        P(d, px, py, rng.choice(((200, 174, 136, 200), (232, 207, 168, 180), (188, 160, 124, 160))))
    # small grass fringe at both edges of the 52px-wide path (no court/border overhang)
    for yy in range(136, 286, 7):
        P(d, 245, yy, (126, 172, 108, 255)); P(d, 246, yy + 2, (100, 148, 98, 255)); P(d, 302, yy + 1, (94, 140, 94, 255)); P(d, 303, yy + 3, (118, 164, 104, 255))
    # grass in plaza top border / corners
    for xx in (254, 266, 348, 358):
        P(d, xx, 104, (114, 160, 102, 255)); P(d, xx + 1, 104, (126, 172, 108, 255))

    # ================= branch path to the separate basketball-court scene + right garden =================
    # 篮球场已拆分为独立场景；原位置改为草坪花园，一条支路从主路右侧通向画面右缘的篮球场。
    R(d, 298, 182, 508, 202, (92, 72, 56, 255))
    R(d, 300, 184, 504, 199, PATH_COL)
    line(d, 300, 184, 504, 184, (242, 216, 174, 255)); line(d, 300, 199, 504, 199, (166, 138, 108, 255))
    for xx in range(306, 504, 22):
        line(d, xx, 186, xx, 198, SEAMC)
        line(d, xx + 3, 187, xx + 3, 197, (230, 205, 166, 255))
    for xx in range(302, 504, 7):
        P(d, xx, 181, (126, 172, 108, 255)); P(d, xx + 2, 202, (96, 142, 96, 255))
    # small stepping-stone arrow marks pointing right along branch path
    for xx in (468, 480, 492):
        poly(d, [(xx, 189), (xx + 4, 191), (xx, 194), (xx + 2, 191)], fill=(176, 148, 116, 220))

    # ================= ground cast shadows (light from upper-right -> lower-left) =================
    sh = Image.new("RGBA", (W, H), (0, 0, 0, 0)); od = ImageDraw.Draw(sh)
    # building cast shadow onto lawn/plaza (lower-left)
    od.polygon([(184, 102), (504, 102), (492, 114), (162, 110)], fill=(24, 34, 38, 70))
    od.polygon([(184, 102), (250, 102), (228, 116), (166, 112)], fill=(24, 34, 38, 45))
    # tree canopy shadows (offset lower-left)
    for tx0, ty0, rr0 in ((30, 148, 30), (84, 116, 21), (480, 124, 19), (338, 164, 22), (388, 250, 23)):
        od.ellipse([tx0 - rr0 - 8, ty0 - 5, tx0 + rr0 - 4, ty0 + 8], fill=(22, 38, 30, 82))
        od.ellipse([tx0 - rr0 // 2 - 8, ty0 - 1, tx0 + rr0 // 2 - 2, ty0 + 7], fill=(22, 38, 30, 60))
    # flagpole shadow (long, thin, lower-left across lawn/track edge)
    od.line([148, 124, 100, 160], fill=(24, 34, 34, 76), width=2)
    od.ellipse([140, 120, 156, 128], fill=(24, 30, 30, 70))
    # track goal shadows / bench & bin / garden direction sign
    od.rectangle([70, 196, 79, 211], fill=(20, 30, 28, 70)); od.rectangle([212, 196, 221, 211], fill=(20, 30, 28, 70))
    od.rectangle([370, 113, 420, 128], fill=(22, 30, 30, 76)); od.rectangle([426, 118, 442, 131], fill=(22, 30, 30, 70))
    od.rectangle([410, 170, 492, 182], fill=(22, 30, 30, 58)); od.rectangle([438, 171, 450, 187], fill=(22, 30, 30, 55))
    img.alpha_composite(sh); d = ImageDraw.Draw(img)

    # ================= school building（保留原位置/外观） =================
    BX1, BX2, BY1, BY2 = 184, 504, 44, 102
    R(d, BX1 - 3, BY1 - 4, BX2 + 1, BY2 + 3, alpha(INK, 100))
    brick_field(img, BX1, BY1, BX2, BY2 - 1, bw=18, bh=8, base=(170, 103, 78, 255), mortar=(211, 182, 148, 255), seed=8)
    d = ImageDraw.Draw(img)
    R(d, BX1, BY2 - 10, BX2, BY2, (206, 190, 164, 255)); line(d, BX1, BY2 - 10, BX2, BY2 - 10, CREAM); line(d, BX1, BY2, BX2, BY2, (116, 98, 82, 255))
    R(d, BX1, BY1, BX2, BY1 + 3, (227, 212, 180, 255)); line(d, BX1, BY1 + 3, BX2, BY1 + 3, WOOD_DARK)
    poly(d, [(BX1 - 8, BY1), (BX1 + 10, BY1 - 14), (BX2 - 8, BY1 - 14), (BX2 + 8, BY1)], fill=(38, 74, 64, 255))
    poly(d, [(BX1 - 5, BY1 - 2), (BX1 + 12, BY1 - 12), (BX2 - 10, BY1 - 12), (BX2 + 5, BY1 - 2)], fill=(52, 94, 80, 255))
    for rx in range(BX1 + 8, BX2 - 4, 10):
        line(d, rx, BY1 - 13, rx + 3, BY1 - 2, (34, 66, 58, 255)); P(d, rx + 1, BY1 - 10, (78, 118, 96, 255))
    line(d, BX1 - 8, BY1, BX2 + 8, BY1, GOLD_DARK)
    gx = 342
    poly(d, [(gx - 28, BY1 + 1), (gx - 22, BY1 - 16), (gx, BY1 - 26), (gx + 22, BY1 - 16), (gx + 28, BY1 + 1)], fill=(88, 50, 36, 255))
    poly(d, [(gx - 24, BY1), (gx - 19, BY1 - 15), (gx, BY1 - 23), (gx + 19, BY1 - 15), (gx + 24, BY1)], fill=(166, 101, 74, 255))
    line(d, gx - 22, BY1 - 14, gx, BY1 - 24, CREAM); line(d, gx, BY1 - 24, gx + 22, BY1 - 14, WOOD_DARK)
    ellipse(d, gx - 10, BY1 - 20, gx + 10, BY1, fill=CREAM, outline=GOLD_DARK, width=2)
    ellipse(d, gx - 7, BY1 - 17, gx + 7, BY1 - 3, fill=(250, 246, 224, 255))
    line(d, gx, BY1 - 10, gx, BY1 - 16, INK); line(d, gx, BY1 - 10, gx + 4, BY1 - 8, INK); P(d, gx, BY1 - 10, RED)
    for tx in range(gx - 6, gx + 7, 4):
        P(d, tx, BY1 - 18, WOOD_DARK)
    for row_y in (BY1 + 9, BY1 + 25):
        for wx in range(BX1 + 12, BX2 - 12, 24):
            if gx - 16 <= wx <= gx + 10 and row_y == BY1 + 9:
                continue
            R(d, wx - 1, row_y - 1, wx + 12, row_y + 14, (223, 205, 173, 255))
            R(d, wx, row_y, wx + 11, row_y + 13, (116, 172, 196, 255))
            for gy in range(row_y + 1, row_y + 13, 3):
                line(d, wx + 1, gy, wx + 10, gy, (167, 207, 215, 255) if gy % 2 else (90, 143, 172, 255))
            line(d, wx + 1, row_y + 1, wx + 5, row_y + 1, (236, 246, 236, 255))
            R(d, wx + 5, row_y, wx + 6, row_y + 13, (219, 201, 167, 255)); R(d, wx, row_y + 6, wx + 11, row_y + 7, (219, 201, 167, 255))
            R(d, wx - 2, row_y + 14, wx + 13, row_y + 16, (102, 72, 52, 255)); line(d, wx - 2, row_y + 14, wx + 13, row_y + 14, WOOD_LIGHT)
    ex1, ex2 = gx - 20, gx + 20
    R(d, ex1 - 4, BY2 - 26, ex2 + 4, BY2, (221, 203, 170, 255)); R(d, ex1 - 2, BY2 - 24, ex2 + 2, BY2, WOOD_DEEP)
    R(d, ex1 + 1, BY2 - 21, ex2 - 1, BY2, (112, 72, 46, 255)); line(d, ex1 + 1, BY2 - 21, ex2 - 1, BY2 - 21, WOOD_HI)
    R(d, ex1 + 2, BY2 - 19, gx - 1, BY2 - 11, (92, 58, 40, 255)); R(d, gx + 1, BY2 - 19, ex2 - 2, BY2 - 11, (92, 58, 40, 255))
    R(d, ex1 + 2, BY2 - 9, gx - 1, BY2 - 2, (98, 62, 42, 255)); R(d, gx + 1, BY2 - 9, ex2 - 2, BY2 - 2, (98, 62, 42, 255))
    P(d, gx - 3, BY2 - 14, GOLD_HI); P(d, gx + 3, BY2 - 14, GOLD_HI)
    R(d, gx - 32, BY2 - 34, gx + 32, BY2 - 24, WOOD_DEEP); R(d, gx - 30, BY2 - 33, gx + 30, BY2 - 25, GOLD_DARK)
    line(d, gx - 26, BY2 - 29, gx + 26, BY2 - 29, GOLD_HI); line(d, gx - 16, BY2 - 31, gx - 16, BY2 - 27, GOLD_HI); line(d, gx + 16, BY2 - 31, gx + 16, BY2 - 27, GOLD_HI)
    for _ in range(16):
        px, py = BX1 + rng.randint(0, 10), BY1 + rng.randint(20, 52)
        P(d, px, py, TREE); P(d, px + 1, py - 1, TREE_HI)
    line(d, BX1 + 10, BY1 - 13, BX2 - 8, BY1 - 13, (139, 178, 132, 255))

    # ================= trees (moved clear of track; cast shadows drawn above) =================
    tree(d, 30, 148, height=74, spread=28, seed=11)
    tree(d, 84, 116, height=54, spread=20, seed=13, leaf=(79, 136, 94, 255))
    tree(d, 480, 124, height=46, spread=18, seed=17, leaf=(65, 122, 88, 255))

    # ================= flagpole（已移出跑道，立在跑道上方草坪） =================
    fx, fy = 148, 124
    ellipse(d, fx - 13, fy - 4, fx + 13, fy + 6, fill=(78, 70, 58, 120)); ellipse(d, fx - 15, fy - 6, fx + 13, fy + 4, fill=(204, 194, 170, 255)); ellipse(d, fx - 12, fy - 5, fx + 10, fy + 2, fill=(232, 222, 198, 255))
    R(d, fx - 1, 22, fx + 1, fy, (176, 186, 184, 255)); line(d, fx - 1, 24, fx - 1, fy, (238, 242, 232, 255)); line(d, fx + 1, 24, fx + 1, fy, (94, 108, 108, 255))
    ellipse(d, fx - 3, 16, fx + 3, 22, fill=GOLD); P(d, fx, 16, GOLD_HI)
    for i in range(36):
        xx = fx + 2 + i; yy = 26 + int(3 * math.sin(i / 5.0)) - int(i * 0.12); hh = 21 - int(i * 0.12)
        R(d, xx, yy, xx, yy + hh, (196, 60, 52, 255) if i % 9 > 2 else (170, 48, 44, 255))
        if i % 9 == 0:
            P(d, xx, yy, (232, 112, 88, 255))
    cx0, cy0 = fx + 15, 32
    for dx, yy in ((0, 0), (4, -3), (8, 0), (12, -3), (16, 0)):
        P(d, cx0 + dx, cy0 + yy, GOLD_HI)
    R(d, cx0, cy0 + 1, cx0 + 16, cy0 + 3, GOLD); R(d, cx0 + 2, cy0 + 4, cx0 + 14, cy0 + 5, GOLD_DARK)

    # ================= right garden（原篮球场位置已改为草坪花园）=================
    tree(d, 338, 164, height=48, spread=20, seed=23, leaf=(76, 132, 94, 255))
    tree(d, 388, 250, height=52, spread=22, seed=29, leaf=(67, 124, 90, 255))
    for fx, fy, sd in ((392, 158, 4), (454, 166, 8), (326, 226, 12), (448, 244, 16), (482, 222, 18), (336, 248, 21)):
        flower_patch(d, fx, fy, seed=sd)
    bush(d, 478, 270, 36, 18, seed=14); bush(d, 330, 278, 26, 12, seed=16)
    # 通往独立篮球场的木制指示牌（位于右侧花园，紧邻支路；不是额外的球场）
    SGX = 453
    ellipse(d, 434, 181, 452, 186, fill=(24, 32, 32, 90))
    R(d, 443, 171, 446, 185, (36, 48, 46, 255)); R(d, 444, 171, 444, 184, (132, 96, 62, 255)); P(d, 444, 185, (30, 40, 40, 255))
    SB1, SB2, SY1, SY2 = 406, 492, 153, 171
    R(d, SB1 - 1, SY1 - 1, SB2 + 1, SY2 + 1, (32, 44, 42, 220))
    R(d, SB1, SY1, SB2, SY2, (74, 46, 32, 255)); R(d, SB1 + 1, SY1 + 1, SB2 - 1, SY2 - 1, (244, 228, 190, 255)); d.rectangle([SB1 + 2, SY1 + 2, SB2 - 2, SY2 - 2], outline=GOLD_DARK)
    t2 = pixel_text("篮球场", 12, (42, 58, 48, 255))
    img.alpha_composite(t2, (442 - t2.width // 2, SY1 + 2))
    ACOL = (52, 82, 68, 255)
    line(d, 476, 162, 484, 162, ACOL, 2)
    poly(d, [(487, 162), (482, 158), (482, 166)], fill=ACOL)

    # ================= sideline bench + trash bin moved OFF the road =================
    # bench on lawn strip right of plaza (x=372..420,y=112..124)
    bxx, byy = 372, 112
    # contact shadow already in overlay; draw bench backrest + seat + iron frame
    R(d, bxx, byy - 5, bxx + 46, byy - 2, (40, 48, 44, 255)); R(d, bxx + 1, byy - 4, bxx + 45, byy - 3, (160, 102, 62, 255)); line(d, bxx + 2, byy - 4, bxx + 44, byy - 4, (228, 170, 110, 255))
    R(d, bxx - 1, byy, bxx + 47, byy + 6, (36, 44, 44, 255)); R(d, bxx, byy + 1, bxx + 46, byy + 5, (178, 118, 72, 255)); line(d, bxx + 1, byy + 1, bxx + 45, byy + 1, (240, 186, 124, 255)); line(d, bxx + 1, byy + 4, bxx + 45, byy + 4, (120, 76, 48, 255))
    for lx in (bxx + 3, bxx + 41):
        R(d, lx, byy + 5, lx + 3, byy + 12, (42, 58, 56, 255)); R(d, lx + 1, byy + 6, lx + 1, byy + 11, (110, 138, 124, 255)); P(d, lx + 1, byy + 12, (30, 42, 42, 255))
    R(d, bxx + 1, byy - 1, bxx + 4, byy + 1, (44, 66, 62, 255)); R(d, bxx + 42, byy - 1, bxx + 45, byy + 1, (44, 66, 62, 255))
    # trash bin on lawn right of bench (x=428..438,y=114..126)
    tx1 = 428
    R(d, tx1, 116, tx1 + 10, 126, (44, 58, 54, 255)); R(d, tx1 + 1, 117, tx1 + 9, 125, (98, 118, 104, 255)); R(d, tx1, 114, tx1 + 10, 117, (56, 72, 68, 255)); R(d, tx1 + 1, 114, tx1 + 9, 115, (150, 166, 146, 255)); line(d, tx1 + 3, 118, tx1 + 3, 123, (154, 174, 152, 255)); R(d, tx1 + 4, 120, tx1 + 7, 122, GOLD_DARK); P(d, tx1 + 5, 120, GOLD_HI)
    # small sports-equipment basket near building right end (x=448..470,y=114..128), restrained
    exx = 448
    R(d, exx, 116, exx + 20, 125, (40, 50, 48, 255)); R(d, exx + 1, 117, exx + 19, 124, (158, 118, 76, 255)); line(d, exx + 1, 117, exx + 19, 117, (224, 180, 120, 255))
    for qx, col in ((exx + 4, (224, 122, 62, 255)), (exx + 10, (250, 238, 208, 255)), (exx + 16, (92, 136, 168, 255))):
        ellipse(d, qx - 3, 115, qx + 3, 121, fill=INK_SOFT); ellipse(d, qx - 2, 116, qx + 2, 120, fill=col); P(d, qx, 117, CREAM if col != (250, 238, 208, 255) else (224, 122, 62, 255))
    for lx in (exx + 2, exx + 17):
        R(d, lx, 124, lx + 2, 130, (48, 62, 58, 255))
    # two small training cones on lawn near left of plaza (non-blocking decoration)
    for cxx, cyy in ((220, 118), (228, 121)):
        poly(d, [(cxx - 3, cyy + 4), (cxx, cyy), (cxx + 3, cyy + 4)], fill=(230, 132, 70, 255)); line(d, cxx - 1, cyy + 2, cxx + 2, cyy + 2, CREAM); line(d, cxx - 3, cyy + 4, cxx + 3, cyy + 4, (128, 72, 42, 255))

    # ================= scene signpost at bottom（不是小建筑，只是木制指示牌） =================
    # wooden post + arrow-shaped sign reading 走廊 (leads back to corridor); exit zone in layouts covers it
    sx, sy = 332, 270
    # shadow of signpost (already partly in overlay; add small foot shadow)
    ellipse(d, sx - 13, 283, sx + 8, 288, fill=(24, 32, 32, 90))
    R(d, sx - 1, 275, sx + 2, 288, (34, 46, 44, 255)); R(d, sx, 276, sx, 287, (126, 92, 60, 255)); P(d, sx, 288, (30, 40, 40, 255))
    # direction arrow at left of sign
    ACOL = (52, 82, 68, 255)
    line(d, 317, 271, 310, 271, ACOL, 2)
    poly(d, [(309, 271), (314, 267), (314, 275)], fill=ACOL)
    # sign board
    bx1, bx2, by1, by2 = 306, 360, 262, 278
    R(d, bx1 - 1, by1 - 1, bx2 + 1, by2 + 1, (32, 44, 42, 220))
    R(d, bx1, by1, bx2, by2, (74, 46, 32, 255)); R(d, bx1 + 1, by1 + 1, bx2 - 1, by2 - 1, (244, 228, 190, 255)); d.rectangle([bx1 + 2, by1 + 2, bx2 - 2, by2 - 2], outline=GOLD_DARK)
    t = pixel_text("走廊", 12, (42, 58, 48, 255))
    img.alpha_composite(t, (sx + 2 - t.width // 2, by1 + 2))
    # down-left arrow icon to the left of text
    # little bush / grass at sign foot
    for gx, gy in ((314, 286), (344, 286), (352, 287)):
        P(d, gx, gy, (104, 150, 92, 255)); P(d, gx + 1, gy - 2, (128, 170, 110, 255)); P(d, gx - 1, gy - 1, (74, 118, 84, 255))
    # soft ground path to exit (stone mat at bottom of path)
    R(d, 250, 278, 298, 287, (186, 158, 124, 255)); R(d, 250, 278, 298, 278, (230, 204, 164, 255))
    for gx in range(254, 298, 6):
        line(d, gx, 280, gx + 2, 286, (150, 124, 96, 200))

    # soft warm/cool atmosphere overlay (kept subtle; consistent with original palette)
    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0)); od = ImageDraw.Draw(ov)
    od.polygon([(330, 122), (500, 122), (450, 270), (300, 270)], fill=(255, 214, 150, 12))
    od.polygon([(0, 104), (120, 104), (180, 160), (0, 160)], fill=(24, 52, 66, 12))
    img.alpha_composite(ov)
    return img


# ===========================================================================
# 2b) 篮球场（从操场拆分出来的独立场景）
# ===========================================================================
def make_basketball() -> Image.Image:
    """独立篮球场：专业球场标线、完整双篮架（支撑在底线外侧）、校园围栏与绿化。"""
    W, H = 512, 288
    rng = random.Random(6617)
    img = Image.new("RGBA", (W, H), INK)
    d = ImageDraw.Draw(img)

    # ---------------- sky / backdrop ----------------
    sky_gradient(d, 0, 0, W - 1, 86, [(0.0, (101, 169, 211)), (0.48, (150, 204, 224)), (0.82, (226, 230, 201)), (1.0, (245, 223, 176))])
    ellipse(d, 420, 8, 454, 42, fill=(255, 233, 164, 66)); ellipse(d, 424, 12, 450, 38, fill=(255, 222, 134, 100)); ellipse(d, 430, 18, 444, 32, fill=(255, 244, 192, 255))
    warm_glow(img, 437, 25, 56, (255, 218, 138), 32); d = ImageDraw.Draw(img)
    cloud(d, 74, 30, 72, 20, body=(249, 247, 236, 255), shade_col=(201, 226, 233, 255))
    cloud(d, 230, 18, 48, 13, body=(250, 248, 238, 255), shade_col=(205, 228, 232, 255))
    cloud(d, 318, 38, 36, 9, body=(247, 246, 232, 255), shade_col=(208, 226, 222, 255))
    for bx, by in ((282, 46), (295, 40), (308, 47), (330, 35)):
        line(d, bx - 3, by, bx, by - 2, (62, 78, 92, 255)); line(d, bx, by - 2, bx + 3, by, (62, 78, 92, 255))
    # far hills + distant tree line
    for i in range(W):
        h = int(8 * math.sin(i / 36.0 + 1.0) + 4 * math.sin(i / 15.0))
        R(d, i, 72 + h, i, 86, HILL_FAR if i % 2 else (135, 174, 139, 255))
    R(d, 0, 78, W - 1, 90, HILL_NEAR)
    for i in range(0, W, 14):
        ellipse(d, i - 8, 70 + (i % 4), i + 12, 83, fill=TREE_DARK if i % 3 else TREE)

    # ---------------- lawn ground ----------------
    R(d, 0, 82, W - 1, H - 1, (112, 158, 104, 255))
    for band, yy in enumerate(range(82, H, 20)):
        R(d, 0, yy, W - 1, min(yy + 19, H - 1), (117, 164, 107, 255) if band % 2 == 0 else (102, 148, 96, 255))
    for _ in range(86):
        px, py = rng.randint(3, 508), rng.randint(88, 284)
        P(d, px, py, rng.choice(((80, 128, 84, 255), (132, 178, 118, 255), (72, 118, 80, 255))))
    grass_tufts(d, 6, 100, 508, 284, count=72, seed=19)
    for fx, fy in ((24, 220), (54, 258), (476, 256), (494, 208), (162, 280), (390, 282)):
        flower_patch(d, fx, fy, seed=fx + fy)

    # ---------------- school building behind the court (kept within campus language) ----------------
    BX1, BX2, BY1, BY2 = 146, 498, 26, 76
    R(d, BX1 - 3, BY1 - 3, BX2 + 2, BY2 + 4, alpha(INK, 90))
    brick_field(img, BX1, BY1, BX2, BY2 - 8, bw=18, bh=8, base=(170, 103, 78, 255), mortar=(211, 182, 148, 255), seed=12)
    d = ImageDraw.Draw(img)
    R(d, BX1, BY2 - 16, BX2, BY2, (206, 190, 164, 255)); line(d, BX1, BY2 - 16, BX2, BY2 - 16, CREAM); line(d, BX1, BY2, BX2, BY2, (116, 98, 82, 255))
    R(d, BX1, BY1, BX2, BY1 + 3, (227, 212, 180, 255)); line(d, BX1, BY1 + 3, BX2, BY1 + 3, WOOD_DARK)
    # green roof
    poly(d, [(BX1 - 6, BY1), (BX1 + 8, BY1 - 11), (BX2 - 6, BY1 - 11), (BX2 + 6, BY1)], fill=(38, 74, 64, 255))
    poly(d, [(BX1 - 3, BY1 - 2), (BX1 + 10, BY1 - 9), (BX2 - 8, BY1 - 9), (BX2 + 3, BY1 - 2)], fill=(52, 94, 80, 255))
    for rx in range(BX1 + 8, BX2 - 4, 10):
        line(d, rx, BY1 - 10, rx + 3, BY1 - 2, (34, 66, 58, 255)); P(d, rx + 1, BY1 - 7, (78, 118, 96, 255))
    line(d, BX1 - 6, BY1, BX2 + 6, BY1, GOLD_DARK)
    # rows of windows
    for row_y in (BY1 + 9, BY1 + 23):
        for wx in range(BX1 + 12, BX2 - 12, 26):
            R(d, wx - 1, row_y - 1, wx + 13, row_y + 13, (223, 205, 173, 255))
            R(d, wx, row_y, wx + 12, row_y + 12, (116, 172, 196, 255))
            for gy in range(row_y + 1, row_y + 12, 3):
                line(d, wx + 1, gy, wx + 11, gy, (167, 207, 215, 255) if gy % 2 else (90, 143, 172, 255))
            line(d, wx + 1, row_y + 1, wx + 6, row_y + 1, (236, 246, 236, 255))
            R(d, wx + 6, row_y, wx + 7, row_y + 12, (219, 201, 167, 255))
            R(d, wx - 2, row_y + 13, wx + 14, row_y + 15, (102, 72, 52, 255)); line(d, wx - 2, row_y + 13, wx + 14, row_y + 13, WOOD_LIGHT)
    # central entrance & school plaque
    gx = 322
    R(d, gx - 22, BY2 - 26, gx + 22, BY2, (221, 203, 170, 255)); R(d, gx - 20, BY2 - 24, gx + 20, BY2, WOOD_DEEP)
    R(d, gx - 17, BY2 - 21, gx + 17, BY2, (112, 72, 46, 255)); line(d, gx - 17, BY2 - 21, gx + 17, BY2 - 21, WOOD_HI)
    R(d, gx - 16, BY2 - 19, gx - 1, BY2 - 11, (92, 58, 40, 255)); R(d, gx + 1, BY2 - 19, gx + 16, BY2 - 11, (92, 58, 40, 255))
    P(d, gx - 3, BY2 - 14, GOLD_HI); P(d, gx + 3, BY2 - 14, GOLD_HI)
    R(d, gx - 30, BY2 - 34, gx + 30, BY2 - 25, WOOD_DEEP); R(d, gx - 28, BY2 - 33, gx + 28, BY2 - 26, GOLD_DARK); line(d, gx - 24, BY2 - 29, gx + 24, BY2 - 29, GOLD_HI)

    # ---------------- trees / chain-link fence behind the sports ground ----------------
    tree(d, 36, 96, height=64, spread=26, seed=31)
    tree(d, 494, 98, height=50, spread=20, seed=33, leaf=(68, 124, 90, 255))
    # tree shadows (lower-left)
    sh0 = Image.new("RGBA", (W, H), (0, 0, 0, 0)); od0 = ImageDraw.Draw(sh0)
    od0.ellipse([4, 90, 60, 108], fill=(22, 38, 30, 80)); od0.ellipse([468, 93, 508, 108], fill=(22, 38, 30, 74))
    img.alpha_composite(sh0); d = ImageDraw.Draw(img)
    # fence mesh + posts across y=60..88 (behind court apron)
    mesh = Image.new("RGBA", (W, H), (0, 0, 0, 0)); md = ImageDraw.Draw(mesh)
    for off in range(-30, W + 30, 9):
        md.line([off, 64, off + 20, 86], fill=(198, 214, 208, 100)); md.line([off + 20, 64, off, 86], fill=(198, 214, 208, 82))
    img.alpha_composite(mesh); d = ImageDraw.Draw(img)
    for px in range(12, W + 1, 56):
        R(d, px - 3, 58, px + 3, 90, (46, 66, 66, 255)); R(d, px - 2, 59, px + 2, 89, (106, 128, 124, 255)); line(d, px - 1, 61, px - 1, 88, (170, 188, 174, 255))
        ellipse(d, px - 4, 55, px + 4, 62, fill=(46, 66, 66, 255)); ellipse(d, px - 3, 56, px + 2, 60, fill=GOLD); P(d, px, 58, GOLD_HI)
        R(d, px - 5, 86, px + 5, 92, (84, 86, 78, 255)); line(d, px - 5, 86, px + 5, 86, (174, 174, 160, 255))
    R(d, 0, 63, W - 1, 66, (52, 76, 76, 255)); line(d, 0, 63, W - 1, 63, (198, 216, 204, 255)); line(d, 0, 64, W - 1, 64, (108, 130, 124, 255))
    R(d, 0, 85, W - 1, 89, (48, 70, 70, 255)); line(d, 0, 85, W - 1, 85, (198, 216, 204, 255)); line(d, 0, 86, W - 1, 86, (112, 134, 128, 255))
    # colorful pennants on fence (restrained)
    for i, (fx1, fy1, col) in enumerate(((52, 68, TEAL_MID), (66, 70, GOLD), (122, 68, RED_HI), (136, 70, TEAL_HI), (196, 68, GOLD_HI), (356, 70, TEAL_MID), (370, 68, RED_HI), (430, 70, GOLD))):
        poly(d, [(fx1, fy1), (fx1 + 10, fy1 + 3), (fx1 + 2, fy1 + 9)], fill=col)

    # ---------------- sports ground apron + court ----------------
    AX1, AY1, AX2, AY2 = 82, 86, 430, 254
    CX1, CY1, CX2, CY2 = 106, 92, 406, 240
    CCX, CCY = 256, 166
    R(d, AX1 - 4, AY1 - 2, AX2 + 5, AY2 + 4, alpha(INK, 100))
    R(d, AX1 - 2, AY1 - 2, AX2 + 2, AY2 + 2, (66, 52, 44, 255))
    R(d, AX1, AY1, AX2, AY2, (37, 82, 73, 255))
    R(d, AX1 + 2, AY1 + 2, AX2 - 2, AY2 - 2, (48, 104, 91, 255))
    d.rectangle([AX1 + 5, AY1 + 5, AX2 - 5, AY2 - 5], outline=(112, 146, 124, 190))
    # painted court surface
    R(d, CX1, CY1, CX2, CY2, (55, 122, 104, 255))
    ovc = Image.new("RGBA", (W, H), (0, 0, 0, 0)); odc = ImageDraw.Draw(ovc)
    odc.rectangle([CX1 + 1, CY1 + 1, CCX, CY2 - 1], fill=(24, 52, 52, 24))
    odc.rectangle([CCX, CY1 + 1, CX2 - 1, CY2 - 1], fill=(255, 218, 150, 15))
    img.alpha_composite(ovc); d = ImageDraw.Draw(img)
    for _ in range(180):
        px, py = rng.randint(CX1 + 3, CX2 - 4), rng.randint(CY1 + 3, CY2 - 4)
        P(d, px, py, rng.choice(((63, 133, 113, 255), (48, 112, 96, 255), (72, 142, 118, 255), (52, 115, 99, 255), (48, 110, 95, 255))))
    LC = (248, 233, 198, 255)
    KEY_D, KEY_W = 60, 48
    FT_X_L, FT_X_R = CX1 + KEY_D, CX2 - KEY_D
    # keys tint + boundaries
    for kx1, kx2 in ((CX1, FT_X_L), (FT_X_R, CX2)):
        R(d, kx1 + 1, CCY - KEY_W // 2 + 1, kx2 - 1, CCY + KEY_W // 2 - 1, (72, 132, 113, 255))
        d.rectangle([kx1, CCY - KEY_W // 2, kx2, CCY + KEY_W // 2], outline=LC)
    # boundary, center line, center circle
    d.rectangle([CX1, CY1, CX2, CY2], outline=LC)
    line(d, CCX, CY1, CCX, CY2, LC)
    ellipse(d, CCX - 18, CCY - 18, CCX + 18, CCY + 18, outline=LC)
    ellipse(d, CCX - 3, CCY - 3, CCX + 3, CCY + 3, outline=LC)
    # center jump circle inner dot
    ellipse(d, CCX - 1, CCY - 1, CCX + 1, CCY + 1, fill=LC)
    # free-throw lines & arcs (outside the key) + lane hash marks
    for kx, a0, a1 in ((FT_X_L, 90, 270), (FT_X_R, -90, 90)):
        line(d, kx, CCY - KEY_W // 2, kx, CCY + KEY_W // 2, LC)
        d.arc([kx - 18, CCY - 18, kx + 18, CCY + 18], a0, a1, fill=LC)
        for yyy in (CCY - 13, CCY, CCY + 13):
            P(d, kx + (2 if kx < CCX else -2), yyy, LC)
    # lane hash marks along key sidelines
    for hy in (CCY - 12, CCY, CCY + 12):
        line(d, CX1 + 8, hy, CX1 + 12, hy, LC); line(d, CX2 - 12, hy, CX2 - 8, hy, LC)
    # three-point lines (straight corner + arc around rim, exact mirror about x=256)
    ARC_R = 68
    RIM_L = (129, CCY); RIM_R = (383, CCY)
    ANG = 72
    for rcx, rcy, a0, a1, side in ((RIM_L[0], RIM_L[1], -ANG, ANG, -1), (RIM_R[0], RIM_R[1], 180 - ANG, 180 + ANG, 1)):
        d.arc([rcx - ARC_R, rcy - ARC_R, rcx + ARC_R, rcy + ARC_R], a0, a1, fill=LC)
        end_y1 = int(round(rcy + ARC_R * math.sin(math.radians(ANG)))); end_y2 = rcy - (end_y1 - rcy)
        end_x = int(round(rcx + ARC_R * math.cos(math.radians(ANG)))) if side < 0 else int(round(rcx - ARC_R * math.cos(math.radians(ANG))))
        line(d, (CX1 if side < 0 else CX2), end_y1, end_x, end_y1, LC)
        line(d, (CX1 if side < 0 else CX2), end_y2, end_x, end_y2, LC)
    # corner arcs
    for (cx0, cy0, a0, a1) in ((CX1, CY1, 0, 90), (CX2, CY1, 90, 180), (CX1, CY2, 270, 360), (CX2, CY2, 180, 270)):
        d.arc([cx0 - 6, cy0 - 6, cx0 + 6, cy0 + 6], a0, a1, fill=LC)
    # subtle court perimeter shade inside apron
    line(d, CX1, CY2 + 4, CX2, CY2 + 4, (24, 40, 38, 100))

    # ---------------- cast shadows on apron (upper-right light -> lower-left shadow) ----------------
    sh = Image.new("RGBA", (W, H), (0, 0, 0, 0)); od = ImageDraw.Draw(sh)
    # hoop support bases / poles / arms / backboards shadows
    od.ellipse([72, 165, 102, 184], fill=(16, 28, 30, 100)); od.ellipse([400, 165, 430, 184], fill=(16, 28, 30, 100))
    od.polygon([(84, 160), (99, 160), (118, 180), (104, 184)], fill=(16, 28, 30, 60))
    od.polygon([(420, 160), (405, 160), (386, 180), (400, 184)], fill=(16, 28, 30, 56))
    od.ellipse([106, 194, 130, 207], fill=(16, 28, 30, 48)); od.ellipse([382, 194, 406, 207], fill=(16, 28, 30, 44))
    img.alpha_composite(sh); d = ImageDraw.Draw(img)

    # ---------------- two complete basketball hoops, supports OUTSIDE baselines ----------------
    def draw_hoop(left: bool) -> None:
        # local helper: mirror x about 256 for the right hoop
        def X(x: int) -> int:
            return x if left else 512 - x
        # base plate on apron (outside baseline x=106 / 406)
        bx = 92
        b1, b2 = sorted((X(bx - 10), X(bx + 10)))
        R(d, b1, 156, b2, 177, (36, 50, 50, 255)); R(d, b1 + 2, 158, b2 - 2, 175, (112, 132, 122, 255)); R(d, b1 + 2, 158, b2 - 2, 161, (184, 198, 182, 255))
        for ox in (-7, 7):
            for oy in (-5, 5):
                px = X(bx + ox); py = 166 + oy * 2
                P(d, px, py, (224, 226, 204, 230)); P(d, px + 1, py + 1, (54, 68, 66, 255))
        # steel post (outside the baseline)
        p1, p2 = sorted((X(bx - 4), X(bx + 4)))
        R(d, p1, 136, p2, 173, (32, 46, 46, 255)); R(d, p1 + 1, 138, p2 - 1, 172, (112, 134, 126, 255)); line(d, X(bx - 2), 140, X(bx - 2), 171, (196, 212, 196, 255)); line(d, X(bx + 3), 141, X(bx + 3), 171, (62, 82, 78, 255))
        # padded post guard (teal)
        G1, G2 = sorted((X(bx - 5), X(bx + 5)))
        R(d, G1, 148, G2, 164, (38, 64, 60, 255)); R(d, G1 + 1, 149, G2 - 1, 163, (68, 124, 108, 255)); line(d, X(bx - 3), 151, X(bx - 3), 161, (112, 168, 146, 255)); line(d, X(bx + 2), 151, X(bx + 2), 161, (42, 86, 76, 255))
        # overhead support arm from post to backboard (above baseline; no rod into the court)
        a1, a2 = (X(bx + 4), X(121)) if left else (X(121), X(bx - 4))
        R(d, a1, 160, a2, 172, (32, 46, 46, 255)); R(d, a1, 162, a2, 170, (118, 140, 132, 255)); line(d, a1 + 3, 162, a2 - 3, 162, (204, 218, 202, 255)); line(d, a1 + 3, 170, a2 - 3, 170, (62, 82, 78, 255))
        for rx in range(min(a1, a2) + 5, max(a1, a2) - 3, 6):
            P(d, rx, 166, (196, 208, 192, 255))
        # rectangular backboard with red target square (cream board, thickness)
        bbx1, bbx2 = sorted((X(118), X(124)))
        R(d, bbx1 - 2, 140, bbx2 + 2, 193, (30, 42, 44, 255))
        R(d, bbx1, 142, bbx2, 191, (238, 238, 220, 255)); R(d, bbx1, 142, bbx2, 146, (255, 255, 248, 255)); R(d, bbx2 - 1, 146, bbx2, 190, (168, 174, 158, 255)); R(d, bbx1, 187, bbx2, 191, (190, 196, 180, 255))
        # red target square (toward court side)
        t1, t2 = sorted((X(119), X(123)))
        d.rectangle([t1, 155, t2, 180], outline=(190, 76, 60, 255)); R(d, t1 + 1, 157, t2 - 1, 160, (222, 226, 208, 255))
        # net (behind the rim, tapering down) — hanging below the rim
        ncx = X(131)
        for ni, off in enumerate((-7, -4, -1, 2, 5, 8)):
            line(d, ncx + off, 174, ncx + off // 3 if off >= 0 else ncx - ((-off) // 3), 191, (245, 245, 228, 225))
        for ny, hw in ((179, 7), (184, 5), (189, 3)):
            line(d, ncx - hw, ny, ncx + hw, ny, (238, 240, 222, 200)); line(d, ncx - hw, ny + 1, ncx + hw, ny + 1, (160, 176, 158, 150))
        # orange rim: bold ring + inner hole + glossy highlight
        rc1, rc2 = sorted((X(122), X(140)))
        d.ellipse([rc1 - 1, 154, rc2 + 1, 177], outline=(38, 32, 30, 255), width=2)
        d.ellipse([rc1, 155, rc2, 176], outline=(244, 146, 68, 255), width=3)
        d.ellipse([rc1 + 3, 158, rc2 - 3, 173], outline=(166, 86, 42, 255), width=1)
        d.arc([rc1 + 1, 156, rc2 - 1, 175], 195, 265, fill=(255, 208, 140, 255), width=1)
        # bracket connecting rim/backboard
        br1, br2 = sorted((X(124), X(126)))
        R(d, br1, 162, br2, 170, (52, 66, 64, 255))

    draw_hoop(True)
    draw_hoop(False)

    # ---------------- surroundings: bleachers (left), rest area (right), basketballs, cones ----------------
    # left two-tier bleachers along the lawn (x=20..72,y=128..212)
    bx1, bx2, by1, by2 = 22, 70, 126, 208
    R(d, bx1 - 2, by1 + 2, bx2 + 4, by2 + 7, alpha(INK, 86))
    R(d, bx1, by1 + 8, bx2, by2, (42, 54, 52, 255)); R(d, bx1 + 1, by1 + 9, bx2 - 1, by2 - 1, (92, 112, 102, 255))
    for i in range(3):
        yy = by1 + 13 + i * 22
        R(d, bx1 + 4, yy, bx2 - 4, yy + 12, (164, 104, 62, 255)); R(d, bx1 + 5, yy + 1, bx2 - 5, yy + 3, (232, 174, 112, 255)); line(d, bx1 + 5, yy + 4, bx2 - 5, yy + 4, (112, 70, 44, 255)); line(d, bx1 + 5, yy + 9, bx2 - 5, yy + 9, (104, 64, 42, 255))
        R(d, bx1 + 1, yy + 13, bx2 - 1, yy + 17, (74, 96, 90, 255)); line(d, bx1 + 2, yy + 13, bx2 - 2, yy + 13, (154, 174, 158, 255))
    for lx in (bx1 + 2, bx2 - 8):
        R(d, lx, by1 + 5, lx + 5, by2 - 1, (44, 66, 64, 255)); line(d, lx + 1, by1 + 6, lx + 1, by2 - 2, (118, 146, 128, 255))
    R(d, bx1, by1 + 3, bx2 + 4, by1 + 9, (44, 66, 64, 255)); line(d, bx1 + 1, by1 + 4, bx2 + 3, by1 + 4, (140, 168, 148, 255)); line(d, bx1 + 1, by1 + 8, bx2 + 3, by1 + 8, (28, 44, 44, 255))
    for sx0 in (bx1 + 4, bx2 - 6):
        P(d, sx0, by1 + 6, GOLD_HI); P(d, sx0 + 2, by1 + 6, GOLD_DARK)
    # bleacher shadow already? add on lawn (lower-left)
    bl = Image.new("RGBA", (W, H), (0, 0, 0, 0)); bd = ImageDraw.Draw(bl); bd.rectangle([bx1 - 8, by2, bx2 + 2, by2 + 8], fill=(20, 34, 28, 76)); img.alpha_composite(bl); d = ImageDraw.Draw(img)

    # right rest area: bench, bin, plant, rack
    rx1, ry1 = 446, 164
    # shadow on lawn
    rr = Image.new("RGBA", (W, H), (0, 0, 0, 0)); rd = ImageDraw.Draw(rr); rd.rectangle([rx1 - 9, ry1 + 11, rx1 + 42, ry1 + 25], fill=(20, 34, 28, 74)); rd.rectangle([444, 126, 462, 143], fill=(20, 34, 28, 70)); img.alpha_composite(rr); d = ImageDraw.Draw(img)
    # bench (back view, facing court)
    R(d, rx1, ry1 - 10, rx1 + 42, ry1 - 6, (40, 48, 44, 255)); R(d, rx1 + 1, ry1 - 9, rx1 + 41, ry1 - 8, (160, 104, 62, 255)); line(d, rx1 + 2, ry1 - 9, rx1 + 40, ry1 - 9, (228, 170, 110, 255))
    R(d, rx1 + 1, ry1 - 5, rx1 + 41, ry1 - 2, (166, 108, 66, 255)); R(d, rx1 + 1, ry1 - 1, rx1 + 41, ry1 + 5, (44, 52, 48, 255)); R(d, rx1 + 2, ry1, rx1 + 40, ry1 + 4, (182, 122, 76, 255)); line(d, rx1 + 3, ry1, rx1 + 39, ry1, (242, 190, 128, 255)); line(d, rx1 + 3, ry1 + 4, rx1 + 39, ry1 + 4, (116, 74, 48, 255))
    for lx in (rx1 + 4, rx1 + 36):
        R(d, lx, ry1 + 4, lx + 3, ry1 + 12, (42, 58, 56, 255)); line(d, lx + 1, ry1 + 5, lx + 1, ry1 + 11, (112, 140, 126, 255))
    # trash bin at right (x=442..456,y=118..137)
    R(d, 444, 122, 456, 137, (44, 60, 56, 255)); R(d, 445, 123, 455, 136, (98, 120, 106, 255)); R(d, 443, 118, 457, 123, (56, 74, 68, 255)); R(d, 444, 118, 456, 120, (152, 170, 150, 255)); line(d, 447, 125, 447, 133, (154, 176, 152, 255)); R(d, 448, 127, 452, 130, GOLD_DARK); P(d, 450, 128, GOLD_HI)
    # potted plant right-lower (x=478,y=240)
    R(d, 466, 234, 492, 243, alpha(INK, 76)); potted_plant(d, 479, 242, size=24, seed=37)
    # small equipment rack with spare balls & cones near right
    ex = 446; ey = 208
    R(d, ex, ey, ex + 30, ey + 8, (40, 50, 48, 255)); R(d, ex + 1, ey + 1, ex + 29, ey + 7, (158, 118, 76, 255)); line(d, ex + 1, ey + 1, ex + 29, ey + 1, (224, 180, 120, 255))
    for qx, qcol in ((ex + 6, (224, 122, 62, 255)), (ex + 15, (250, 238, 208, 255)), (ex + 24, (92, 136, 168, 255))):
        ellipse(d, qx - 4, ey - 4, qx + 4, ey + 4, fill=INK_SOFT); ellipse(d, qx - 3, ey - 3, qx + 3, ey + 3, fill=qcol); P(d, qx - 1, ey - 2, CREAM)
    for lx in (ex + 2, ex + 26):
        R(d, lx, ey + 8, lx + 2, ey + 16, (48, 62, 58, 255))
    # loose basketballs on apron/court + training cones (restrained)
    for cx, cy in ((54, 242), (476, 188)):
        ellipse(d, cx - 7, cy - 7, cx + 7, cy + 7, fill=(224, 122, 62, 255), outline=INK); ellipse(d, cx - 5, cy - 6, cx + 3, cy - 3, fill=(246, 162, 94, 255)); line(d, cx - 7, cy, cx + 7, cy, INK); line(d, cx, cy - 7, cx, cy + 7, INK)
    for cxx, cyy in ((88, 234), (100, 242), (108, 232)):
        poly(d, [(cxx - 3, cyy + 5), (cxx, cyy), (cxx + 3, cyy + 5)], fill=(230, 132, 70, 255)); line(d, cxx - 1, cyy + 2, cxx + 2, cyy + 2, CREAM); line(d, cxx - 3, cyy + 5, cxx + 3, cyy + 5, (128, 72, 42, 255))

    # ---------------- bottom entrance path + signpost ← 操场（独立场景与操场互通） ----------------
    # stone path from bottom to apron
    R(d, 230, 254, 282, 288, (92, 72, 56, 255)); R(d, 232, 254, 280, 288, (218, 191, 151, 255))
    for yy in range(258, 288, 9):
        line(d, 234, yy, 278, yy, (186, 156, 118, 255))
        for xx in range(240 + ((yy // 9) % 2) * 10, 278, 20):
            line(d, xx, yy, xx, yy + 8, (186, 156, 118, 255))
    line(d, 232, 256, 232, 287, (242, 216, 174, 255)); line(d, 280, 256, 280, 287, (158, 130, 100, 255))
    for yy in range(258, 287, 7):
        P(d, 231, yy, (126, 172, 108, 255)); P(d, 282, yy + 2, (96, 142, 96, 255))
    # low fence/gate posts at bottom (not a building)
    R(d, 224, 256, 230, 288, (44, 66, 64, 255)); R(d, 225, 257, 228, 287, (112, 138, 124, 255)); R(d, 228, 258, 233, 264, (50, 74, 70, 255)); line(d, 229, 259, 232, 259, (146, 170, 150, 255))
    R(d, 282, 256, 288, 288, (44, 66, 64, 255)); R(d, 284, 257, 287, 287, (112, 138, 124, 255)); R(d, 279, 258, 284, 264, (50, 74, 70, 255))
    # signpost "← 操场" at right of path
    sx = 330
    ellipse(d, sx - 14, 281, sx + 8, 287, fill=(22, 30, 28, 82))
    R(d, sx - 1, 274, sx + 2, 286, (36, 48, 46, 255)); R(d, sx, 274, sx, 285, (132, 96, 62, 255)); P(d, sx, 287, (30, 40, 40, 255))
    bx1, bx2, by1, by2 = 300, 362, 260, 277
    R(d, bx1 - 1, by1 - 1, bx2 + 1, by2 + 1, (32, 44, 42, 220))
    R(d, bx1, by1, bx2, by2, (74, 46, 32, 255)); R(d, bx1 + 1, by1 + 1, bx2 - 1, by2 - 1, (244, 228, 190, 255)); d.rectangle([bx1 + 2, by1 + 2, bx2 - 2, by2 - 2], outline=GOLD_DARK)
    t = pixel_text("操场", 12, (42, 58, 48, 255))
    img.alpha_composite(t, (sx + 10 - t.width // 2, by1 + 2))
    ACOL = (52, 82, 68, 255)
    line(d, sx - 26, by1 + 9, sx - 17, by1 + 9, ACOL, 2)
    poly(d, [(sx - 24, by1 + 9), (sx - 19, by1 + 5), (sx - 19, by1 + 13)], fill=ACOL)
    for gx0, gy0 in ((306, 286), (340, 286), (350, 287)):
        P(d, gx0, gy0, (104, 150, 92, 255)); P(d, gx0 + 1, gy0 - 2, (128, 170, 110, 255)); P(d, gx0 - 1, gy0 - 1, (74, 118, 84, 255))

    # gentle sun/warm overlay across the grounds (right warmer, left cooler)
    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0)); od2 = ImageDraw.Draw(ov)
    od2.polygon([(280, 86), (512, 86), (512, 272), (220, 272)], fill=(255, 214, 150, 10))
    od2.polygon([(0, 86), (110, 86), (170, 272), (0, 272)], fill=(24, 52, 70, 14))
    img.alpha_composite(ov)
    return img


# ===========================================================================
# 3) 教师办公室
# ===========================================================================
def _office_window(img: Image.Image, x: int, y: int, w: int, h: int, variant: int = 0) -> None:
    d = ImageDraw.Draw(img)
    R(d, x - 4, y - 3, x + w + 4, y + h + 4, (48, 32, 24, 130))
    R(d, x - 3, y - 3, x + w + 3, y + h + 3, WOOD_DEEP)
    R(d, x - 2, y - 2, x + w + 2, y + h + 2, WOOD_MID)
    R(d, x - 2, y - 2, x + w + 2, y - 1, WOOD_HI)
    R(d, x - 1, y - 1, x + w, y + h, WOOD_DEEP)
    # glass sky gradient
    for gy in range(h):
        t = gy / max(1, h - 1)
        col = (int(116 + t * 88), int(183 + t * 44), int(216 + t * 10), 255)
        line(d, x, y + gy, x + w - 1, y + gy, col)
    # clouds + hills + school trees
    if variant == 0:
        ellipse(d, x + 10, y + 8, x + 32, y + 15, fill=(247, 247, 236, 255)); ellipse(d, x + 16, y + 5, x + 27, y + 11, fill=(250, 250, 240, 255))
        ellipse(d, x + 50, y + 11, x + 72, y + 17, fill=(215, 234, 235, 255))
    else:
        ellipse(d, x + 28, y + 7, x + 52, y + 14, fill=(247, 247, 236, 255)); ellipse(d, x + 34, y + 4, x + 45, y + 10, fill=(250, 250, 240, 255))
    R(d, x, y + h - 13, x + w - 1, y + h - 1, HILL_FAR)
    for i in range(w):
        line(d, x + i, y + h - 13 + int(3 * math.sin(i / 7.0 + variant)), x + i, y + h - 13, HILL_FAR)
    R(d, x, y + h - 8, x + w - 1, y + h - 1, HILL_NEAR)
    for tx in (x + 12, x + 28, x + w - 34, x + w - 14):
        R(d, tx, y + h - 18, tx + 1, y + h - 8, WOOD_DARK)
        ellipse(d, tx - 6, y + h - 25, tx + 7, y + h - 12, fill=TREE_DARK); ellipse(d, tx - 3, y + h - 23, tx + 4, y + h - 15, fill=TREE)
    if variant == 1:
        R(d, x + 38, y + h - 19, x + 56, y + h - 10, (230, 213, 180, 255)); poly(d, [(x + 36, y + h - 18), (x + 58, y + h - 18), (x + 54, y + h - 23), (x + 40, y + h - 23)], fill=RED)
    # mullions
    mx = x + w // 2; my = y + h // 2
    R(d, mx - 1, y, mx + 1, y + h - 1, WOOD_DEEP); line(d, mx, y, mx, y + h - 1, WOOD_LIGHT)
    R(d, x, my - 1, x + w - 1, my + 1, WOOD_DEEP); line(d, x, my, x + w - 1, my, WOOD_LIGHT)
    R(d, x, y, x + w - 1, y, (24, 38, 42, 120))
    # venetian blinds rolled down ~45% at top
    for gy in range(y + 1, y + int(h * 0.45), 3):
        line(d, x + 1, gy, x + w - 2, gy, (240, 228, 198, 225))
        line(d, x + 1, gy + 1, x + w - 2, gy + 1, (166, 142, 110, 180))
    R(d, x + w // 2, y + 1, x + w // 2, y + int(h * 0.45), (196, 164, 112, 255))
    R(d, x + 1, y + int(h * 0.45), x + w - 2, y + int(h * 0.45) + 1, (200, 172, 120, 255))
    P(d, x + w // 2, y + int(h * 0.45) + 4, GOLD_DARK)
    # sill
    R(d, x - 4, y + h + 2, x + w + 4, y + h + 5, WOOD_MID); line(d, x - 4, y + h + 2, x + w + 4, y + h + 2, WOOD_HI); line(d, x - 4, y + h + 5, x + w + 4, y + h + 5, WOOD_DEEP)
    R(d, x - 3, y + h + 6, x + w + 3, y + h + 7, (30, 22, 22, 100))
    # little sill plant
    potted_plant(d, x + w - 10, y + h + 2, size=10, seed=x + variant)


def _office_chair(d, cx: int, top_y: int, bottom_y: int, color=(121, 78, 54, 255)) -> None:
    """Brown leather chair behind a desk (back view)."""
    w = 30
    R(d, cx - w // 2, top_y + 3, cx + w // 2, bottom_y, alpha(INK, 80))
    d.rectangle([cx - w // 2, top_y, cx + w // 2, bottom_y], fill=INK)
    R(d, cx - w // 2 + 2, top_y + 2, cx + w // 2 - 2, bottom_y - 1, color)
    R(d, cx - w // 2 + 3, top_y + 2, cx + w // 2 - 3, top_y + 4, shade(color, 0.24))
    R(d, cx - w // 2 + 2, top_y + 5, cx - w // 2 + 4, bottom_y - 2, shade(color, 0.12))
    R(d, cx + w // 2 - 5, top_y + 5, cx + w // 2 - 3, bottom_y - 2, shade(color, -0.22))
    for sx in range(cx - w // 2 + 6, cx + w // 2 - 4, 6):
        P(d, sx, top_y + 3, GOLD_DARK)
    line(d, cx - w // 2 + 5, top_y + 8, cx + w // 2 - 5, top_y + 8, shade(color, -0.15))
    line(d, cx - w // 2 + 5, bottom_y - 4, cx + w // 2 - 5, bottom_y - 4, shade(color, 0.14))


def _office_desk(img: Image.Image, x: int, y: int, w: int, h: int, variant: int = 0) -> None:
    """Teacher desk: wood top, leather desk pad, drawers, monitor, papers, lamp, mug."""
    d = ImageDraw.Draw(img)
    cx = x + w // 2
    _office_chair(d, cx, y - 25, y + 2)
    # shadow on floor
    R(d, x - 2, y + h - 4, x + w + 3, y + h + 3, alpha(INK, 82))
    # legs
    for lx in (x + 4, x + w - 14):
        R(d, lx, y + h - 14, lx + 10, y + h + 1, WOOD_DEEP); R(d, lx + 1, y + h - 13, lx + 4, y + h, WOOD_MID); R(d, lx + 7, y + h - 13, lx + 9, y + h, WOOD_DARK)
        R(d, lx - 1, y + h, lx + 11, y + h + 2, GOLD_DARK); line(d, lx, y + h, lx + 10, y + h, GOLD_HI)
    # drawer pedestal right
    R(d, x + w - 46, y + 27, x + w - 12, y + h - 1, INK)
    R(d, x + w - 44, y + 29, x + w - 14, y + h - 2, WOOD_DARK)
    for i, dy in enumerate((31, 43, 55)):
        if y + dy + 9 > y + h - 2:
            continue
        R(d, x + w - 41, y + dy, x + w - 17, y + dy + 8, WOOD_MID); line(d, x + w - 41, y + dy, x + w - 17, y + dy, WOOD_HI)
        R(d, x + w - 32, y + dy + 3, x + w - 26, y + dy + 4, GOLD_HI); P(d, x + w - 29, y + dy + 2, GOLD_DARK)
    # top surface
    R(d, x - 2, y - 1, x + w + 2, y + 28, INK)
    R(d, x, y, x + w, y + 26, WOOD_MID)
    R(d, x + 1, y + 1, x + w - 1, y + 3, WOOD_GLOW)
    R(d, x + 1, y + 4, x + w - 1, y + 6, WOOD_HI)
    R(d, x + 2, y + 7, x + w - 2, y + 24, (188, 123, 74, 255))
    for gx, gy, gl, col in ((x + 8, y + 12, 22, GRAIN), (x + 46, y + 19, 26, GRAIN_DARK), (x + 82, y + 10, 18, GRAIN), (x + w - 36, y + 20, 20, GRAIN_DARK)):
        line(d, gx, gy, min(gx + gl, x + w - 4), gy, col)
    # leather desk pad
    pad_col = (46, 86, 72, 255) if variant == 0 else (94, 55, 44, 255)
    R(d, x + 34, y + 8, x + 96, y + 23, INK)
    R(d, x + 35, y + 9, x + 95, y + 22, pad_col)
    d.rectangle([x + 36, y + 10, x + 94, y + 21], outline=GOLD_DARK)
    line(d, x + 39, y + 11, x + 58, y + 11, shade(pad_col, 0.25))
    # front apron
    R(d, x - 2, y + 26, x + w + 2, y + 42, INK)
    R(d, x, y + 27, x + w, y + 40, WOOD_DARK)
    R(d, x, y + 27, x + w, y + 29, WOOD_MID); line(d, x + 1, y + 27, x + w - 1, y + 27, WOOD_HI)
    for px in (x + 8, x + 47, x + 86):
        d.rectangle([px, y + 31, px + 32, y + 38], fill=(114, 66, 44, 255), outline=WOOD_DEEP)
        line(d, px + 2, y + 31, px + 30, y + 31, WOOD_LIGHT)
        R(d, px + 13, y + 34, px + 19, y + 35, GOLD_HI); P(d, px + 15, y + 35, GOLD_DARK); P(d, px + 17, y + 35, GOLD_DARK)
    # ---------- desktop items
    if variant == 0:
        # monitor (teal screen with little class timetable)
        mx, my = x + 58, y - 10
        R(d, mx - 2, my - 2, mx + 40, my + 26, INK)
        R(d, mx, my, mx + 38, my + 23, (82, 90, 92, 255))
        R(d, mx + 3, my + 3, mx + 35, my + 19, (35, 92, 92, 255))
        R(d, mx + 5, my + 5, mx + 14, my + 6, (210, 232, 212, 255)); R(d, mx + 5, my + 8, mx + 26, my + 8, (126, 188, 172, 255))
        R(d, mx + 5, my + 10, mx + 20, my + 10, (126, 188, 172, 190)); R(d, mx + 5, my + 12, mx + 28, my + 12, (126, 188, 172, 150))
        R(d, mx + 24, my + 5, mx + 32, my + 8, GOLD_HI); R(d, mx + 24, my + 10, mx + 32, my + 14, (72, 146, 132, 255))
        line(d, mx + 6, my + 3, mx + 16, my + 3, (255, 255, 255, 60))
        R(d, mx + 15, my + 23, mx + 23, my + 27, (60, 66, 68, 255)); R(d, mx + 9, my + 27, mx + 29, my + 29, (44, 52, 54, 255))
        # keyboard & mouse
        d.rectangle([x + 51, y + 17, x + 88, y + 23], fill=(226, 218, 198, 255), outline=INK_SOFT)
        for kx in range(x + 53, x + 87, 4):
            P(d, kx, y + 19, (150, 140, 124, 255)); P(d, kx + 1, y + 21, (150, 140, 124, 255))
        ellipse(d, x + 92, y + 18, x + 97, y + 22, fill=(226, 218, 198, 255), outline=INK_SOFT)
    else:
        # stack of exercise books + open register
        R(d, x + 8, y + 9, x + 32, y + 22, INK); R(d, x + 9, y + 10, x + 31, y + 21, (72, 116, 140, 255)); R(d, x + 9, y + 10, x + 31, y + 11, BLUE_HI)
        R(d, x + 12, y + 6, x + 36, y + 18, INK); R(d, x + 13, y + 7, x + 35, y + 17, (186, 74, 62, 255)); R(d, x + 13, y + 7, x + 35, y + 8, RED_HI)
        R(d, x + 17, y + 10, x + 30, y + 12, CREAM); R(d, x + 17, y + 13, x + 27, y + 14, alpha(CREAM, 190))
        # open register book
        R(d, x + 53, y + 12, x + 80, y + 24, INK); R(d, x + 54, y + 13, x + 79, y + 22, CREAM); line(d, x + 66, y + 13, x + 66, y + 22, PAPER_SH)
        for ly in (16, 18, 20):
            line(d, x + 56, y + ly, x + 64, y + ly, (160, 142, 120, 255)); line(d, x + 68, y + ly, x + 77, y + ly, (160, 142, 120, 255))
        R(d, x + 82, y + 16, x + 90, y + 20, RED); line(d, x + 82, y + 16, x + 90, y + 16, RED_HI)
    # banker lamp (green shade, brass stem) at right
    lx, ly = x + w - 34, y + 3
    R(d, lx + 5, ly + 8, lx + 7, ly + 18, (68, 58, 44, 255)); R(d, lx - 3, ly + 17, lx + 15, ly + 19, GOLD_DARK); line(d, lx - 2, ly + 17, lx + 14, ly + 17, GOLD_HI)
    poly(d, [(lx - 9, ly + 8), (lx - 3, ly + 1), (lx + 13, ly + 1), (lx + 19, ly + 8)], fill=(28, 92, 70, 255))
    R(d, lx - 8, ly + 7, lx + 18, ly + 9, (58, 132, 100, 255)); line(d, lx - 5, ly + 2, lx + 11, ly + 2, (128, 190, 148, 255))
    R(d, lx - 4, ly + 9, lx + 14, ly + 10, (255, 232, 150, 220))
    warm_glow(img, lx + 5, ly + 10, 24, (255, 214, 130), 50)
    d = ImageDraw.Draw(img)
    # mug + steam, pen cup, nameplate
    mx, my = x + 20, y + 2
    R(d, mx - 1, my - 1, mx + 9, my + 8, INK); R(d, mx, my, mx + 8, my + 7, CREAM); R(d, mx + 9, my + 2, mx + 11, my + 5, CREAM); R(d, mx + 1, my + 1, mx + 7, my + 1, GOLD_DARK); R(d, mx + 2, my + 4, mx + 6, my + 5, RED)
    for sy in (my - 6, my - 9):
        P(d, mx + 3, sy, alpha(CREAM, 120)); P(d, mx + 5, sy - 2, alpha(CREAM, 90)); P(d, mx + 4, sy - 4, alpha(CREAM, 60))
    # scattered red pen
    line(d, x + 14, y + 23, x + 26, y + 21, RED); P(d, x + 26, y + 21, INK)
    # little nameplate / small photo
    if variant == 1:
        R(d, x + 98, y + 9, x + 118, y + 17, WOOD_DEEP); R(d, x + 99, y + 10, x + 117, y + 16, GOLD_DARK); line(d, x + 102, y + 13, x + 115, y + 13, GOLD_HI)


def make_office() -> Image.Image:
    W, H = 512, 288
    rng = random.Random(6603)
    img = Image.new("RGBA", (W, H), INK)
    d = ImageDraw.Draw(img)
    # ---------- top wall
    plaster_wall(img, 0, 0, W - 1, 63, seed=12)
    R(d, 0, 0, W - 1, 1, WOOD_DEEP); line(d, 0, 1, W - 1, 1, GOLD_DARK); R(d, 0, 2, W - 1, 3, WOOD_LIGHT); line(d, 0, 4, W - 1, 4, WOOD_DEEP)
    wainscot(img, 0, 40, W - 1, 63, top_rail=3, bottom=2)
    R(d, 0, 62, W - 1, 63, INK)
    # wall windows & corkboard & clock & certificate
    _office_window(img, 52, 8, 94, 33, 0)
    _office_window(img, 370, 8, 94, 33, 1)
    # center corkboard x=196..318 y=9..54
    R(d, 194, 8, 321, 56, alpha(INK, 100))
    R(d, 195, 9, 320, 54, WOOD_DEEP); R(d, 197, 11, 318, 52, WOOD_MID); R(d, 197, 11, 318, 12, WOOD_HI)
    R(d, 200, 14, 315, 49, (46, 92, 78, 255)); d.rectangle([200, 14, 315, 49], outline=GOLD_DARK)
    for _ in range(20):
        P(d, rng.randint(202, 313), rng.randint(16, 47), rng.choice(((56, 108, 90, 255), (36, 76, 64, 255))))
    # notes on board
    notes = [(204, 17, 228, 33, PAPER, RED), (232, 18, 250, 30, (247, 231, 185, 255), BLUE), (255, 17, 276, 31, (222, 236, 224, 255), TEAL_MID), (280, 18, 298, 31, (248, 228, 222, 255), RED), (302, 17, 312, 34, (248, 234, 206, 255), GOLD_DARK), (204, 36, 221, 47, (248, 234, 206, 255), BLUE), (225, 34, 247, 47, PAPER, GOLD_DARK), (252, 34, 269, 47, (226, 236, 218, 255), RED_HI), (273, 35, 291, 47, PAPER, TEAL_MID), (296, 37, 312, 47, (248, 222, 184, 255), RED)]
    for x1, y1, x2, y2, fill, pin in notes:
        R(d, x1 + 1, y1 + 1, x2 + 1, y2 + 1, alpha(INK, 70)); R(d, x1, y1, x2, y2, fill); P(d, x1 + 2, y1 + 2, pin); P(d, x1 + 1, y1 + 2, GOLD_HI)
        for ly in range(y1 + 5, y2 - 1, 3):
            line(d, x1 + 2, ly, x2 - 2, ly, (150, 128, 104, 170))
    # 墙顶不压牌匾（会顶到画布上沿）；办公室名称由 HUD 徽标展示，墙上保留 corkboard/时钟/证书。
    # wall clock between left window and board (x=170)
    for cx0, cy0, r in ((170, 27, 11),):
        ellipse(d, cx0 - r - 3, cy0 - r - 1, cx0 + r + 3, cy0 + r + 5, fill=alpha(INK, 80))
        ellipse(d, cx0 - r - 2, cy0 - r - 2, cx0 + r + 2, cy0 + r + 2, fill=WOOD_DEEP); ellipse(d, cx0 - r - 1, cy0 - r - 1, cx0 + r + 1, cy0 + r + 1, fill=GOLD); ellipse(d, cx0 - r, cy0 - r, cx0 + r, cy0 + r, fill=GOLD_DARK); ellipse(d, cx0 - r + 1, cy0 - r + 1, cx0 + r - 1, cy0 + r - 1, fill=CREAM)
        for tx, ty in ((cx0, cy0 - 8), (cx0, cy0 + 8), (cx0 - 8, cy0), (cx0 + 8, cy0)):
            P(d, tx, ty, WOOD_DARK)
        line(d, cx0, cy0, cx0, cy0 - 7, WOOD_DEEP); line(d, cx0, cy0, cx0 + 5, cy0 + 2, WOOD_DEEP); R(d, cx0 - 1, cy0 - 1, cx0 + 1, cy0 + 1, GOLD_DARK)
    # certificate frame far right & small motto left of window
    R(d, 474, 12, 502, 46, WOOD_DEEP); R(d, 475, 13, 501, 45, WOOD_MID); R(d, 477, 15, 499, 43, PAPER); R(d, 477, 15, 499, 16, GOLD_DARK)
    line(d, 481, 21, 495, 21, GOLD_DARK); line(d, 482, 25, 494, 25, (150, 130, 100, 255)); line(d, 483, 29, 493, 29, (150, 130, 100, 255)); ellipse(d, 485, 33, 491, 39, fill=RED); P(d, 488, 36, GOLD_HI)
    R(d, 14, 12, 36, 44, WOOD_DEEP); R(d, 15, 13, 35, 43, WOOD_MID); R(d, 17, 15, 33, 41, (45, 88, 72, 255)); d.rectangle([17, 15, 33, 41], outline=GOLD_DARK)
    for i, ch in enumerate(("校", "训")):
        t = pixel_text(ch, 12, GOLD_HI); img.alpha_composite(t, (25 - t.width // 2, 18 + i * 11))

    # ---------- floor: richer walnut-honey wood + border strips + central rug
    wood_floor(img, 24, 64, 487, 271, row_h=16, seed=18, tone=1)
    # edge strips
    for x0, x1 in ((0, 23), (488, 511)):
        wainscot(img, x0, 64, x1, 271, top_rail=0, bottom=0)
        line(d, 23 if x0 == 0 else 488, 64, 23 if x0 == 0 else 488, 271, WOOD_DEEP)
    R(d, 24, 64, 487, 65, alpha(INK, 120))
    # floor shadow strips along walls
    for i in range(8):
        R(d, 24, 64 + i, 487, 64 + i, (36, 24, 20, int(55 * (1 - i / 8))))
    # big burgundy/teal patterned rug center-lower (x=164..348,y=160..244)
    rx1, ry1, rx2, ry2 = 164, 160, 348, 244
    R(d, rx1 - 2, ry1, rx2 + 2, ry2 + 2, alpha(INK, 82))
    R(d, rx1, ry1, rx2, ry2, (70, 42, 44, 255)); R(d, rx1 + 4, ry1 + 4, rx2 - 4, ry2 - 4, (54, 48, 54, 255))
    d.rectangle([rx1 + 7, ry1 + 7, rx2 - 7, ry2 - 7], outline=GOLD_DARK); d.rectangle([rx1 + 10, ry1 + 10, rx2 - 10, ry2 - 10], outline=(116, 146, 122, 220))
    # rug pattern: diamonds and floral medallion
    mcx, mcy = (rx1 + rx2) // 2, (ry1 + ry2) // 2
    for dx, ry in ((-78, 6), (-52, 9), (52, 9), (78, 6)):
        ellipse(d, mcx + dx - ry, mcy - ry, mcx + dx + ry, mcy + ry, outline=(178, 126, 84, 230))
    for i, yy in enumerate(range(ry1 + 20, ry2 - 12, 14)):
        for sx in (rx1 + 18, rx2 - 18):
            poly(d, [(sx, yy - 4), (sx + 4, yy), (sx, yy + 4), (sx - 4, yy)], fill=(106, 140, 118, 255) if i % 2 else (166, 102, 76, 255))
    poly(d, [(mcx, mcy - 18), (mcx + 24, mcy), (mcx, mcy + 18), (mcx - 24, mcy)], fill=(40, 80, 68, 255))
    poly(d, [(mcx, mcy - 11), (mcx + 15, mcy), (mcx, mcy + 11), (mcx - 15, mcy)], fill=(118, 78, 58, 255))
    ellipse(d, mcx - 6, mcy - 5, mcx + 6, mcy + 5, fill=GOLD_DARK); P(d, mcx, mcy - 5, GOLD_HI); P(d, mcx, mcy + 5, GOLD_HI); P(d, mcx - 5, mcy, GOLD_HI); P(d, mcx + 5, mcy, GOLD_HI)
    for xx in range(rx1 + 16, rx2 - 12, 12):
        poly(d, [(xx, ry2 - 13), (xx + 3, ry2 - 10), (xx, ry2 - 7), (xx - 3, ry2 - 10)], fill=(190, 140, 86, 180))
    # rug fringe
    for xx in range(rx1 + 8, rx2 - 6, 4):
        line(d, xx, ry2 + 1, xx + 1, ry2 + 4, alpha(CREAM, 150))

    # ---------- wall-side equipment: water dispenser + filing cabinets left, bookshelf right
    # water dispenser x=30..58,y=112..160
    wx, wy = 32, 112
    R(d, wx - 2, wy, wx + 27, wy + 50, alpha(INK, 70))
    R(d, wx, wy + 20, wx + 24, wy + 48, INK); R(d, wx + 1, wy + 21, wx + 23, wy + 47, (198, 192, 174, 255)); R(d, wx + 1, wy + 21, wx + 23, wy + 22, CREAM)
    R(d, wx + 4, wy + 26, wx + 20, wy + 31, (66, 80, 82, 255)); P(d, wx + 6, wy + 29, RED); P(d, wx + 18, wy + 29, BLUE_HI)
    R(d, wx + 5, wy + 35, wx + 19, wy + 36, (120, 116, 106, 255)); R(d, wx + 10, wy + 40, wx + 14, wy + 44, (88, 98, 96, 255))
    # big blue bottle on top
    R(d, wx + 3, wy + 4, wx + 21, wy + 21, INK); R(d, wx + 4, wy + 5, wx + 20, wy + 20, (112, 170, 206, 255)); R(d, wx + 5, wy + 6, wx + 10, wy + 13, (180, 222, 238, 255)); R(d, wx + 10, wy, wx + 14, wy + 5, (196, 204, 196, 255)); line(d, wx + 8, wy + 4, wx + 16, wy + 4, GOLD_DARK)
    # two filing cabinets x=26..74,y=168..246 (each 24 wide) with steel sage bodies
    for i, (fx, fy, fw, fh) in enumerate(((26, 170, 24, 76), (50, 170, 24, 76))):
        R(d, fx + 1, fy + 1, fx + fw + 1, fy + fh + 1, alpha(INK, 82))
        R(d, fx, fy, fx + fw, fy + fh, INK); R(d, fx + 1, fy + 1, fx + fw - 1, fy + fh - 1, (116, 134, 124, 255))
        R(d, fx + 1, fy + 1, fx + fw - 1, fy + 2, (172, 188, 170, 255)); R(d, fx + 1, fy + 3, fx + 2, fy + fh - 1, (150, 166, 152, 255)); R(d, fx + fw - 2, fy + 3, fx + fw - 1, fy + fh - 1, (78, 94, 88, 255))
        # top items
        if i == 0:
            R(d, fx + 3, fy - 5, fx + fw - 3, fy, WOOD_DARK); R(d, fx + 4, fy - 6, fx + fw - 4, fy - 1, PAPER); R(d, fx + 4, fy - 6, fx + fw - 4, fy - 5, BLUE_HI)
            potted_plant(d, fx + 12, fy - 6, size=11, seed=7)
        else:
            R(d, fx + 2, fy - 4, fx + fw - 2, fy, INK); R(d, fx + 3, fy - 3, fx + fw - 3, fy - 1, TEAL); R(d, fx + 4, fy - 4, fx + 10, fy - 1, CREAM)
        for j in range(3):
            dy = fy + 5 + j * 23
            R(d, fx + 3, dy, fx + fw - 4, dy + 19, INK); R(d, fx + 4, dy + 1, fx + fw - 5, dy + 18, (136, 156, 142, 255))
            line(d, fx + 5, dy + 1, fx + fw - 6, dy + 1, (184, 198, 180, 255)); line(d, fx + 5, dy + 18, fx + fw - 6, dy + 18, (72, 90, 84, 255))
            R(d, fx + 6, dy + 4, fx + fw - 8, dy + 8, CREAM); line(d, fx + 8, dy + 6, fx + fw - 10, dy + 6, (136, 120, 100, 255))
            R(d, fx + fw // 2 - 3, dy + 12, fx + fw // 2 + 3, dy + 14, GOLD_DARK); line(d, fx + fw // 2 - 2, dy + 12, fx + fw // 2 + 2, dy + 12, GOLD_HI)
    # office bookshelf right x=456..496,y=150..248
    bx, by, bw, bh = 458, 152, 38, 96
    R(d, bx - 2, by, bx + bw + 2, by + bh + 2, alpha(INK, 86))
    R(d, bx, by, bx + bw, by + bh, INK); R(d, bx + 1, by + 1, bx + bw - 1, by + bh - 1, WOOD_DARK)
    R(d, bx, by, bx + bw, by + 2, WOOD_MID); line(d, bx, by, bx + bw, by, WOOD_HI); R(d, bx, by + 3, bx + bw, by + 5, WOOD_DEEP)
    for sh in range(4):
        sy = by + 8 + sh * 22
        R(d, bx + 3, sy, bx + bw - 3, sy + 17, (48, 42, 36, 255))
        books_row(d, bx + 4, bx + bw - 4, sy + 17, 16, seed=30 + sh)
        R(d, bx + 2, sy + 17, bx + bw - 2, sy + 19, WOOD_MID); line(d, bx + 2, sy + 17, bx + bw - 2, sy + 17, WOOD_HI); line(d, bx + 2, sy + 19, bx + bw - 2, sy + 19, WOOD_DEEP)
    R(d, bx, by + bh - 8, bx + bw, by + bh, WOOD_MID); line(d, bx, by + bh - 8, bx + bw, by + bh - 8, WOOD_HI); line(d, bx, by + bh, bx + bw, by + bh, WOOD_DEEP)

    # ---------- desks, chairs, floor items
    _office_desk(img, 42, 102, 136, 54, 0)
    _office_desk(img, 334, 98, 136, 54, 1)
    # small round visitor chair / side table near left front? keep floor open for walking
    # floor plant bottom-right corner near door/bookshelf? skip; add umbrella stand near door left
    R(d, 192, 250, 202, 268, (96, 104, 98, 255)); R(d, 191, 248, 203, 251, (146, 154, 144, 255)); line(d, 195, 250, 197, 236, (72, 62, 54, 255)); ellipse(d, 193, 232, 203, 244, fill=(46, 84, 74, 255)); P(d, 197, 236, (110, 148, 118, 255))
    # bottom wall & door (to corridor) at center
    R(d, 0, 272, W - 1, 287, TEAL_SHADE)
    for bx0 in range(0, W, 16):
        R(d, bx0 + 1, 273, bx0 + 14, 284, TEAL_SHADE if (bx0 // 16) % 2 else TEAL); line(d, bx0 + 1, 273, bx0 + 1, 284, TEAL_MID); line(d, bx0 + 14, 273, bx0 + 14, 284, TEAL_DEEP)
    R(d, 0, 272, W - 1, 273, WOOD_MID); line(d, 0, 272, W - 1, 272, GOLD_DARK); R(d, 0, 284, W - 1, 287, WOOD_DEEP); line(d, 0, 284, W - 1, 284, WOOD_MID)
    # door frame
    R(d, 230, 250, 282, 288, WOOD_DEEP); R(d, 232, 252, 280, 288, WOOD_MID); R(d, 232, 252, 280, 253, WOOD_HI); R(d, 234, 254, 278, 288, WOOD_DARK); R(d, 238, 256, 273, 288, (36, 46, 42, 255))
    for i in range(8):
        R(d, 240 + i, 258 + i * 2, 271 - i, 287, (40 + i * 2, 50 + i, 44, 255))
    R(d, 232, 270, 234, 273, GOLD_DARK); R(d, 277, 270, 279, 273, GOLD_DARK)
    # doormat
    _corridor_mat(img, 234, 278, 250, 266, color=(54, 86, 70, 255), gold=GOLD)
    # door name plaque over threshold
    plaque(img, "走廊", 256, 244, size=12, fg=CREAM, bg=(42, 78, 66, 255), border=GOLD, pad_x=6, pad_y=1)
    # soft ambient light overlay (window beams onto floor)
    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0)); od = ImageDraw.Draw(ov)
    od.polygon([(54, 64), (142, 64), (250, 190), (154, 190)], fill=(255, 210, 140, 16))
    od.polygon([(372, 64), (458, 64), (420, 190), (326, 190)], fill=(255, 210, 140, 14))
    img.alpha_composite(ov)
    return img


# ===========================================================================
# 4) 玩家家中（温馨卧室）
# ===========================================================================
def _home_window(img: Image.Image, x: int, y: int, w: int, h: int) -> None:
    """Sunset window above the bed."""
    d = ImageDraw.Draw(img)
    R(d, x - 4, y - 3, x + w + 4, y + h + 4, (48, 32, 24, 130))
    R(d, x - 3, y - 3, x + w + 3, y + h + 3, WOOD_DEEP); R(d, x - 2, y - 2, x + w + 2, y + h + 2, WOOD_MID); R(d, x - 2, y - 2, x + w + 2, y - 1, WOOD_HI)
    R(d, x - 1, y - 1, x + w, y + h, WOOD_DEEP)
    # sunset gradient: indigo top -> rose -> amber horizon
    for gy in range(h):
        t = gy / max(1, h - 1)
        if t < 0.42:
            k = t / 0.42
            col = (int(104 + k * 84), int(116 + k * 44), int(164 - k * 16), 255)
        elif t < 0.75:
            k = (t - 0.42) / 0.33
            col = (int(188 + k * 42), int(160 - k * 12), int(148 - k * 48), 255)
        else:
            k = (t - 0.75) / 0.25
            col = (int(230 + k * 16), int(148 - k * 18), int(100 - k * 34), 255)
        line(d, x, y + gy, x + w - 1, y + gy, col)
    # low sun
    ellipse(d, x + 30, y + 24, x + 48, y + 42, fill=(255, 218, 142, 90)); ellipse(d, x + 34, y + 28, x + 44, y + 38, fill=(255, 238, 178, 255))
    # clouds lit by sunset
    for cx, cy, cw, ch in ((x + 16, y + 12, 30, 10), (x + 60, y + 8, 34, 9), (x + w - 30, y + 17, 28, 8)):
        ellipse(d, cx - cw // 2, cy, cx + cw // 2, cy + ch, fill=(244, 188, 168, 235)); ellipse(d, cx - cw // 2 + 4, cy - 3, cx + cw // 2 - 6, cy + ch - 2, fill=(255, 222, 190, 240))
    # distant roofs/trees in dusk silhouette
    for i in range(w):
        hh = int(6 + 4 * math.sin(i / 9.0 + 1) + 2 * math.sin(i / 4.0))
        line(d, x + i, y + h - 10 - hh, x + i, y + h - 8, fill=(76, 84, 100, 255) if i % 2 else (92, 88, 102, 255))
    for i in range(w):
        R(d, x + i, y + h - 8, x + i, y + h - 1, (96, 118, 110, 255) if i % 2 else (110, 132, 120, 255))
    for rx in (x + 20, x + 46, x + 66):
        R(d, rx, y + h - 22, rx + 16, y + h - 10, (119, 86, 88, 255)); poly(d, [(rx - 2, y + h - 21), (rx + 18, y + h - 21), (rx + 14, y + h - 26), (rx + 2, y + h - 26)], fill=(82, 62, 76, 255))
        R(d, rx + 5, y + h - 18, rx + 8, y + h - 15, (255, 214, 142, 255)); R(d, rx + 10, y + h - 18, rx + 13, y + h - 15, (255, 214, 142, 255))
    for tx in (x + 4, x + w - 7):
        ellipse(d, tx - 8, y + h - 28, tx + 8, y + h - 10, fill=TREE_DARK); ellipse(d, tx - 5, y + h - 30, tx + 4, y + h - 17, fill=(48, 84, 72, 255))
    # mullions
    mx = x + w // 2; my = y + h // 2
    R(d, mx - 1, y, mx + 1, y + h - 1, WOOD_DEEP); line(d, mx, y, mx, y + h - 1, WOOD_LIGHT)
    R(d, x, my - 1, x + w - 1, my + 1, WOOD_DEEP); line(d, x, my, x + w - 1, my, WOOD_LIGHT)
    R(d, x, y, x + w - 1, y, (24, 30, 42, 120))
    # sheen
    line(d, x + 5, y + 3, x + 17, y + 3, alpha(CREAM, 90)); line(d, x + 4, y + 6, x + 10, y + 6, alpha(CREAM, 50))
    # sill
    R(d, x - 5, y + h + 2, x + w + 5, y + h + 5, WOOD_MID); line(d, x - 5, y + h + 2, x + w + 5, y + h + 2, WOOD_HI); line(d, x - 5, y + h + 5, x + w + 5, y + h + 5, WOOD_DEEP)
    R(d, x - 4, y + h + 6, x + w + 4, y + h + 7, alpha(INK, 90))
    # curtains rose-cream
    for px, flip in ((x - 8, False), (x + w - 4, True)):
        cw = 12
        R(d, px, y - 6, px + cw - 1, y - 4, GOLD_DARK); R(d, px + 2, y - 8, px + cw - 3, y - 5, GOLD); R(d, px + 3, y - 9, px + cw - 4, y - 7, GOLD_HI)
        for row in range(y - 4, y + h + 5):
            wave = int(round(1.4 * math.sin((row - y) / 3.4)))
            dx = wave if not flip else -wave
            line(d, px + dx, row, px + cw - 1 + dx, row, (236, 184, 166, 255))
            line(d, px + dx + 2, row, px + dx + 2, row, (208, 144, 140, 255))
            if (row - y) % 7 in (0, 1):
                line(d, px + dx + 1, row, px + dx + 4, row, (252, 214, 192, 255))
        ty = y + int(h * 0.58)
        R(d, px - 1 + (0 if not flip else -2), ty, px + cw + (1 if not flip else -1), ty + 2, GOLD_DARK); R(d, px, ty, px + cw - 1, ty, GOLD_HI); P(d, px + cw // 2, ty + 1, TEAL_DARK)
        line(d, px - 1, y + h + 5, px + cw, y + h + 5, alpha(WOOD_DEEP, 200))


def _home_bed(img: Image.Image, x: int, y: int, w: int, h: int) -> None:
    """Warm wooden bed with pillows, teal/gold quilt, plush bunny, blanket fold."""
    d = ImageDraw.Draw(img)
    # floor shadow
    R(d, x - 3, y + h - 2, x + w + 4, y + h + 5, alpha(INK, 86))
    # headboard
    R(d, x - 4, y - 11, x + w + 4, y + 8, INK); R(d, x - 2, y - 9, x + w + 2, y + 7, WOOD_DARK)
    R(d, x - 2, y - 9, x + w + 2, y - 7, WOOD_HI); R(d, x + 2, y - 5, x + w - 2, y - 5, WOOD_MID)
    for hx in range(x + 8, x + w - 4, 16):
        P(d, hx, y - 4, GOLD_DARK); P(d, hx + 3, y - 4, GOLD_DARK)
    # carved crest center
    poly(d, [(x + w // 2 - 16, y - 4), (x + w // 2, y - 13), (x + w // 2 + 16, y - 4)], fill=WOOD_MID)
    line(d, x + w // 2 - 15, y - 4, x + w // 2, y - 12, GOLD_HI); line(d, x + w // 2, y - 12, x + w // 2 + 15, y - 4, WOOD_DARK)
    ellipse(d, x + w // 2 - 4, y - 9, x + w // 2 + 4, y - 1, fill=GOLD_DARK); P(d, x + w // 2, y - 5, GOLD_HI)
    # bed frame and mattress
    R(d, x, y, x + w, y + h, INK)
    R(d, x + 2, y + 2, x + w - 2, y + h - 2, (234, 220, 190, 255))
    R(d, x + 2, y + 2, x + w - 2, y + 10, (246, 237, 214, 255))
    R(d, x + 2, y + h - 12, x + w - 2, y + h - 2, WOOD_MID); line(d, x + 2, y + h - 12, x + w - 2, y + h - 12, WOOD_HI)
    for lx in (x + 3, x + w - 12):
        R(d, lx, y + h, lx + 9, y + h + 4, WOOD_DEEP); R(d, lx + 1, y + h, lx + 3, y + h + 3, WOOD_MID)
    # pillows (two cream + one pastel)
    for px, pw, col in ((x + 8, 40, (250, 243, 222, 255)), (x + w - 48, 40, (246, 230, 208, 255))):
        R(d, px, y + 6, px + pw, y + 27, INK); R(d, px + 1, y + 7, px + pw - 1, y + 25, col)
        R(d, px + 4, y + 9, px + pw - 8, y + 12, (255, 250, 236, 255)); line(d, px + 3, y + 24, px + pw - 4, y + 24, (218, 198, 170, 255))
        line(d, px + pw // 2, y + 10, px + pw // 2, y + 24, (224, 208, 184, 180))
    # plush bunny sitting on left pillow
    bx, by = x + 22, y + 4
    ellipse(d, bx, by - 6, bx + 6, by + 6, fill=INK); ellipse(d, bx + 1, by - 5, bx + 5, by + 5, fill=(248, 236, 222, 255))
    R(d, bx, by - 14, bx + 2, by - 4, INK); R(d, bx + 4, by - 15, bx + 6, by - 4, INK); R(d, bx + 1, by - 13, bx + 2, by - 5, (244, 206, 204, 255)); R(d, bx + 4, by - 14, bx + 5, by - 5, (244, 206, 204, 255))
    P(d, bx + 2, by, INK); P(d, bx + 4, by, INK); P(d, bx + 3, by + 1, PINK); P(d, bx + 3, by + 4, RED)
    # teal quilt across lower 2/3, with folded top band and diamond pattern
    qy = y + 30
    R(d, x + 1, qy, x + w - 1, y + h - 6, INK)
    R(d, x + 3, qy + 1, x + w - 3, y + h - 8, (46, 104, 88, 255))
    R(d, x + 3, qy + 1, x + w - 3, qy + 4, (78, 138, 114, 255)); line(d, x + 4, qy + 1, x + w - 4, qy + 1, (140, 190, 160, 255))
    R(d, x + 3, qy + 13, x + w - 3, qy + 17, (232, 184, 92, 255)); line(d, x + 4, qy + 13, x + w - 4, qy + 13, GOLD_HI); line(d, x + 4, qy + 17, x + w - 4, qy + 17, GOLD_DARK)
    # quilt diamonds & shading
    for i, qx in enumerate(range(x + 12, x + w - 8, 18)):
        for j, qqy in enumerate(range(qy + 23, y + h - 12, 14)):
            col = (92, 152, 126, 255) if (i + j) % 2 == 0 else (70, 122, 104, 255)
            poly(d, [(qx, qqy - 4), (qx + 5, qqy), (qx, qqy + 4), (qx - 5, qqy)], fill=col)
            P(d, qx, qqy, GOLD_HI if (i + j) % 3 == 0 else (124, 174, 148, 255))
    # soft vertical folds on quilt
    for fx in range(x + 16, x + w - 8, 22):
        line(d, fx, qy + 6, fx + 2, y + h - 9, alpha((28, 66, 58, 200), 180)); line(d, fx + 3, qy + 7, fx + 4, y + h - 10, alpha((126, 180, 150, 180), 150))
    # turned-down corner fold + footboard edge
    poly(d, [(x + w - 40, qy + 1), (x + w - 3, qy + 1), (x + w - 3, qy + 20), (x + w - 26, qy + 15)], fill=(228, 220, 196, 255))
    line(d, x + w - 40, qy + 1, x + w - 26, qy + 15, (160, 142, 116, 255)); line(d, x + w - 26, qy + 15, x + w - 3, qy + 20, (160, 142, 116, 255))
    # bed skirt
    for sx in range(x + 4, x + w - 4, 10):
        line(d, sx, y + h - 8, sx, y + h - 3, (82, 52, 38, 255)); line(d, sx + 2, y + h - 8, sx + 2, y + h - 4, WOOD_DARK)


def make_home() -> Image.Image:
    W, H = 512, 288
    rng = random.Random(7704)
    img = Image.new("RGBA", (W, H), INK)
    d = ImageDraw.Draw(img)
    # ---------- walls
    plaster = (238, 214, 180, 255)
    plaster_wall(img, 0, 0, W - 1, 63, seed=24, base=plaster)
    R(d, 0, 0, W - 1, 1, WOOD_DEEP); line(d, 0, 1, W - 1, 1, GOLD_DARK); R(d, 0, 2, W - 1, 3, WOOD_LIGHT); line(d, 0, 4, W - 1, 4, WOOD_DEEP)
    wainscot(img, 0, 42, W - 1, 63, top_rail=3, bottom=2)
    R(d, 0, 62, W - 1, 63, INK)
    # window above bed
    _home_window(img, 58, 8, 128, 36)
    # photo cord / string lights across top right
    pts = [(200, 14), (250, 19), (300, 14), (350, 19), (404, 14), (440, 19)]
    for i in range(len(pts) - 1):
        line(d, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], (86, 68, 54, 255))
        x1, y1 = pts[i]; x2, y2 = pts[i + 1]
        for k in range(1, 5):
            bx = x1 + (x2 - x1) * k // 5; by = y1 + (y2 - y1) * k // 5 + 2
            ellipse(d, bx - 2, by - 1, bx + 2, by + 3, fill=(255, 226, 150, 180)); P(d, bx, by + 1, (255, 250, 214, 255)); P(d, bx, by + 2, (238, 188, 104, 255))
    # photo/corkboard x=212..282,y=11..48
    R(d, 210, 10, 284, 50, alpha(INK, 100)); R(d, 211, 11, 283, 49, WOOD_DEEP); R(d, 213, 13, 281, 47, WOOD_MID); R(d, 216, 16, 278, 44, (181, 131, 86, 255)); d.rectangle([216, 16, 278, 44], outline=GOLD_DARK)
    for rx, ry, rw, rh, col, pin in ((220, 19, 20, 16, (250, 240, 216, 255), RED), (245, 20, 17, 12, (219, 236, 224, 255), TEAL_MID), (265, 19, 11, 16, (247, 226, 164, 255), BLUE), (223, 35, 17, 8, (247, 228, 220, 255), GOLD_DARK), (244, 35, 18, 10, (248, 236, 206, 255), RED_HI)):
        R(d, rx + 1, ry + 1, rx + rw + 1, ry + rh + 1, alpha(INK, 70)); R(d, rx, ry, rx + rw, ry + rh, col); P(d, rx + rw // 2, ry + 1, pin); P(d, rx + rw // 2 - 1, ry + 1, GOLD_HI)
        if rw >= 18:
            ellipse(d, rx + 3, ry + 4, rx + rw - 5, ry + rh - 3, fill=(147, 173, 166, 255)); P(d, rx + rw // 2 - 2, ry + rh // 2 - 1, (226, 200, 160, 255))
        else:
            for ly in range(ry + 4, ry + rh - 1, 3):
                line(d, rx + 2, ly, rx + rw - 2, ly, (150, 128, 104, 170))
    # framed sunset poster x=300..344,y=11..48
    R(d, 299, 10, 345, 50, alpha(INK, 100)); R(d, 300, 11, 344, 49, WOOD_DEEP); R(d, 302, 13, 342, 47, WOOD_MID); R(d, 305, 16, 339, 44, (116, 148, 156, 255))
    for gy in range(16, 45):
        t = (gy - 16) / 28
        col = (int(112 + t * 120), int(126 + t * 60), int(164 - t * 40), 255)
        line(d, 305, gy, 339, gy, col)
    ellipse(d, 320, 22, 330, 32, fill=(255, 226, 164, 255)); poly(d, [(305, 45), (315, 32), (324, 39), (333, 30), (339, 36), (339, 45)], fill=(64, 92, 88, 255)); poly(d, [(305, 45), (314, 36), (323, 42), (331, 35), (339, 41), (339, 45)], fill=(40, 68, 68, 255))
    # small wall shelf x=356..436,y=34..42 with books + plush
    R(d, 354, 34, 438, 38, WOOD_DARK); line(d, 354, 34, 438, 34, WOOD_HI); line(d, 354, 38, 438, 38, WOOD_DEEP); R(d, 358, 39, 364, 44, WOOD_DEEP); R(d, 428, 39, 434, 44, WOOD_DEEP)
    for i, (bx, bh, col) in enumerate(((360, 12, RED), (364, 9, TEAL_MID), (368, 13, GOLD), (373, 10, BLUE), (378, 12, PURPLE))):
        R(d, bx, 34 - bh, bx + 3, 33, col); line(d, bx, 34 - bh, bx + 3, 34 - bh, shade(col, 0.24))
    # plush cat/bear on shelf
    ellipse(d, 402, 22, 418, 34, fill=INK); ellipse(d, 403, 23, 417, 33, fill=(208, 162, 116, 255)); ellipse(d, 402, 18, 406, 24, fill=INK); ellipse(d, 414, 18, 418, 24, fill=INK); ellipse(d, 403, 19, 405, 23, fill=(208, 162, 116, 255)); ellipse(d, 415, 19, 417, 23, fill=(208, 162, 116, 255)); P(d, 407, 27, INK); P(d, 413, 27, INK); P(d, 410, 29, (116, 78, 64, 255)); R(d, 405, 25, 406, 26, PINK); R(d, 414, 25, 415, 26, PINK)
    for bx in (422, 426):
        R(d, bx, 25, bx + 2, 33, (236, 184, 96, 255) if bx == 422 else (92, 134, 122, 255)); line(d, bx, 25, bx + 2, 25, CREAM)
    # small frames near window right
    R(d, 194, 12, 208, 28, WOOD_DARK); R(d, 196, 14, 206, 26, (232, 214, 186, 255)); line(d, 198, 18, 204, 18, (150, 120, 100, 255)); line(d, 198, 21, 203, 21, (150, 120, 100, 255))

    # ---------- floor
    wood_floor(img, 24, 64, 487, 271, row_h=16, seed=22, tone=0)
    for x0, x1 in ((0, 23), (488, 511)):
        wainscot(img, x0, 64, x1, 271, top_rail=0, bottom=0)
        line(d, 23 if x0 == 0 else 488, 64, 23 if x0 == 0 else 488, 271, WOOD_DEEP)
    R(d, 24, 64, 487, 65, alpha(INK, 120))
    for i in range(8):
        R(d, 24, 65 + i, 487, 65 + i, (36, 24, 20, int(52 * (1 - i / 8))))
    # warm sunset light patch spilling on floor from window
    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0)); od = ImageDraw.Draw(ov)
    od.polygon([(60, 66), (184, 66), (332, 196), (176, 196)], fill=(255, 190, 124, 26))
    od.polygon([(94, 66), (140, 66), (252, 196), (196, 196)], fill=(255, 214, 152, 20))
    img.alpha_composite(ov)
    # cozy rug x=176..328,y=184..250? keep center; but door threshold at y250; rug to y246
    rx1, ry1, rx2, ry2 = 174, 178, 326, 246
    R(d, rx1 - 2, ry1 + 1, rx2 + 2, ry2 + 3, alpha(INK, 76))
    ellipse(d, rx1, ry1, rx2, ry2, fill=(102, 66, 54, 255)); ellipse(d, rx1 + 3, ry1 + 3, rx2 - 3, ry2 - 3, fill=(54, 94, 86, 255)); ellipse(d, rx1 + 7, ry1 + 7, rx2 - 7, ry2 - 7, outline=GOLD_DARK, width=2)
    ellipse(d, rx1 + 12, ry1 + 12, rx2 - 12, ry2 - 12, outline=(142, 166, 142, 200))
    for i, yy in enumerate(range(ry1 + 24, ry2 - 18, 13)):
        for sx in (rx1 + 30, rx2 - 30, (rx1 + rx2) // 2):
            poly(d, [(sx, yy - 4), (sx + 4, yy), (sx, yy + 4), (sx - 4, yy)], fill=(208, 162, 92, 255) if i % 2 == 0 else (142, 166, 134, 255))
    for xx in range(rx1 + 16, rx2 - 8, 6):
        line(d, xx, ry2 - 3, xx + 1, ry2 + 1, alpha(CREAM, 140))

    # ---------- furniture: bed, nightstand, desk & chair, wardrobe, bookshelf, plant
    _home_bed(img, 34, 102, 118, 90)
    # nightstand x=160..198,y=116..152 with lamp, alarm clock, books
    nx, ny, nw, nh = 160, 118, 36, 36
    R(d, nx - 2, ny + 2, nx + nw + 3, ny + nh + 5, alpha(INK, 80))
    R(d, nx, ny, nx + nw, ny + nh, INK); R(d, nx + 1, ny + 1, nx + nw - 1, ny + nh - 1, WOOD_MID); R(d, nx + 1, ny + 1, nx + nw - 1, ny + 3, WOOD_GLOW); R(d, nx + 1, ny + 4, nx + nw - 1, ny + 5, WOOD_HI)
    R(d, nx + 1, ny + 8, nx + nw - 1, ny + nh - 1, WOOD_DARK); R(d, nx + 3, ny + 10, nx + nw - 3, ny + 23, WOOD); d.rectangle([nx + 3, ny + 10, nx + nw - 3, ny + 23], outline=WOOD_DEEP); line(d, nx + 4, ny + 11, nx + nw - 4, ny + 11, WOOD_LIGHT)
    R(d, nx + 15, ny + 16, nx + 21, ny + 18, GOLD_HI); P(d, nx + 17, ny + 17, GOLD_DARK); P(d, nx + 19, ny + 17, GOLD_DARK)
    R(d, nx + 2, ny + nh, nx + 6, ny + nh + 4, WOOD_DEEP); R(d, nx + nw - 6, ny + nh, nx + nw - 2, ny + nh + 4, WOOD_DEEP)
    # lamp on nightstand: warm glow, base, rose/cream shade
    lx, ly = nx + 22, ny - 2
    R(d, lx + 4, ly + 8, lx + 6, ly + 18, (92, 74, 52, 255)); R(d, lx, ly + 17, lx + 11, ly + 19, GOLD_DARK); line(d, lx + 1, ly + 17, lx + 10, ly + 17, GOLD_HI)
    poly(d, [(lx - 5, ly + 10), (lx, ly + 2), (lx + 10, ly + 2), (lx + 15, ly + 10)], fill=(238, 204, 158, 255)); R(d, lx - 4, ly + 8, lx + 14, ly + 10, (250, 224, 176, 255)); line(d, lx + 1, ly + 3, lx + 9, ly + 3, CREAM)
    warm_glow(img, lx + 5, ly + 12, 42, (255, 204, 122), 54); d = ImageDraw.Draw(img)
    # alarm clock + book stack
    R(d, nx + 5, ny - 4, nx + 14, ny + 3, INK); R(d, nx + 6, ny - 3, nx + 13, ny + 2, CREAM); P(d, nx + 8, ny - 1, INK); P(d, nx + 11, ny - 1, INK); line(d, nx + 8, ny, nx + 11, ny, (180, 70, 60, 255)); P(d, nx + 7, ny - 5, GOLD_DARK); P(d, nx + 12, ny - 5, GOLD_DARK)
    R(d, nx + 2, ny + 2, nx + 17, ny + 6, INK); R(d, nx + 3, ny + 3, nx + 16, ny + 5, TEAL); R(d, nx + 4, ny, nx + 16, ny + 3, INK); R(d, nx + 5, ny + 1, nx + 15, ny + 2, RED)

    # desk x=330..470,y=102..154; monitor, keyboard, lamp, books, mug; chair in front
    dx, dy, dw, dh = 330, 104, 138, 50
    R(d, dx - 2, dy + dh - 2, dx + dw + 3, dy + dh + 4, alpha(INK, 82))
    for lx0 in (dx + 5, dx + dw - 14):
        R(d, lx0, dy + dh - 12, lx0 + 9, dy + dh + 1, WOOD_DEEP); R(d, lx0 + 1, dy + dh - 11, lx0 + 3, dy + dh, WOOD_MID)
    R(d, dx - 2, dy - 1, dx + dw + 2, dy + 28, INK); R(d, dx, dy, dx + dw, dy + 26, WOOD_MID); R(d, dx + 1, dy + 1, dx + dw - 1, dy + 3, WOOD_GLOW); R(d, dx + 1, dy + 4, dx + dw - 1, dy + 6, WOOD_HI)
    R(d, dx + 2, dy + 7, dx + dw - 2, dy + 24, (190, 128, 80, 255)); R(d, dx + 36, dy + 20, dx + 104, dy + 25, WOOD_DARK); line(d, dx + 36, dy + 20, dx + 104, dy + 20, WOOD_LIGHT)
    for gx, gy, gl in ((dx + 8, dy + 11, 18), (dx + 112, dy + 16, 14), (dx + 58, dy + 12, 14)):
        line(d, gx, gy, gx + gl, gy, GRAIN)
    R(d, dx - 2, dy + 26, dx + dw + 2, dy + 42, INK); R(d, dx, dy + 27, dx + dw, dy + 40, WOOD_DARK); R(d, dx, dy + 27, dx + dw, dy + 29, WOOD_MID)
    for px in (dx + 9, dx + 49, dx + 90):
        d.rectangle([px, dy + 31, px + 30, dy + 38], fill=(114, 66, 44, 255), outline=WOOD_DEEP); R(d, px + 12, dy + 34, px + 18, dy + 35, GOLD_HI)
    # computer monitor
    mx, my = dx + 44, dy - 14
    R(d, mx - 2, my - 2, mx + 46, my + 30, INK); R(d, mx, my, mx + 44, my + 27, (64, 72, 76, 255)); R(d, mx + 3, my + 3, mx + 41, my + 23, (40, 76, 94, 255))
    R(d, mx + 5, my + 5, mx + 39, my + 7, (112, 178, 198, 255)); R(d, mx + 5, my + 10, mx + 20, my + 10, (242, 228, 188, 255)); R(d, mx + 24, my + 10, mx + 38, my + 10, (244, 202, 140, 255))
    R(d, mx + 6, my + 13, mx + 14, my + 15, GOLD_HI); R(d, mx + 16, my + 13, mx + 25, my + 15, (176, 220, 222, 255)); R(d, mx + 27, my + 13, mx + 37, my + 15, (238, 162, 144, 255))
    R(d, mx + 6, my + 18, mx + 24, my + 18, (168, 210, 216, 200)); R(d, mx + 6, my + 20, mx + 16, my + 20, (168, 210, 216, 160)); R(d, mx + 28, my + 18, mx + 38, my + 21, (238, 206, 130, 255))
    line(d, mx + 6, my + 3, mx + 17, my + 3, (255, 255, 255, 70))
    R(d, mx + 18, my + 27, mx + 26, my + 31, (56, 62, 64, 255)); R(d, mx + 12, my + 31, mx + 32, my + 33, (42, 50, 52, 255))
    # keyboard/mouse + desk mat
    R(d, dx + 44, dy + 20, dx + 96, dy + 25, (44, 58, 60, 255)); R(d, dx + 57, dy + 13, dx + 94, dy + 19, (224, 216, 198, 255)); d.rectangle([dx + 57, dy + 13, dx + 94, dy + 19], outline=INK_SOFT)
    for kx in range(dx + 59, dx + 92, 4):
        P(d, kx, dy + 15, (140, 130, 114, 255)); P(d, kx + 1, dy + 17, (140, 130, 114, 255))
    ellipse(d, dx + 98, dy + 14, dx + 103, dy + 18, fill=(228, 220, 202, 255), outline=INK_SOFT)
    # desk lamp right: warm gold shade
    lx, ly = dx + dw - 28, dy - 4
    R(d, lx + 4, ly + 8, lx + 6, ly + 19, GOLD_DARK); R(d, lx - 2, ly + 17, lx + 12, ly + 19, GOLD_DARK); line(d, lx - 1, ly + 17, lx + 11, ly + 17, GOLD_HI)
    poly(d, [(lx - 6, ly + 9), (lx, ly + 1), (lx + 10, ly + 1), (lx + 16, ly + 9)], fill=(232, 188, 112, 255)); R(d, lx - 5, ly + 8, lx + 15, ly + 9, GOLD_HI); line(d, lx + 2, ly + 2, lx + 8, ly + 2, CREAM)
    warm_glow(img, lx + 5, ly + 11, 28, (255, 214, 134), 46); d = ImageDraw.Draw(img)
    # books stack, mug, pencil cup, sticky notes
    R(d, dx + 6, dy + 6, dx + 28, dy + 21, INK); R(d, dx + 7, dy + 7, dx + 27, dy + 20, BLUE); R(d, dx + 7, dy + 7, dx + 27, dy + 8, BLUE_HI)
    R(d, dx + 10, dy + 3, dx + 30, dy + 16, INK); R(d, dx + 11, dy + 4, dx + 29, dy + 15, (190, 132, 78, 255)); R(d, dx + 11, dy + 4, dx + 29, dy + 5, GOLD_HI); R(d, dx + 13, dy + 9, dx + 23, dy + 10, CREAM)
    R(d, dx + 10, dy + 20, dx + 19, dy + 25, INK); R(d, dx + 11, dy + 21, dx + 18, dy + 24, CREAM)
    R(d, dx + 22, dy + 19, dx + 31, dy + 26, INK); R(d, dx + 23, dy + 20, dx + 30, dy + 25, RED_HI); P(d, dx + 24, dy + 21, CREAM); P(d, dx + 28, dy + 23, CREAM)
    # sticky notes on wall above desk (right side)
    for sx, sy, col in ((424, 42, (250, 232, 158, 255)), (438, 46, (236, 196, 198, 255)), (452, 41, (216, 234, 222, 255))):
        R(d, sx, sy, sx + 9, sy + 8, col); line(d, sx + 2, sy + 3, sx + 7, sy + 3, (150, 132, 110, 200)); P(d, sx + 4, sy, RED)
    # chair in front of desk (fabric teal) — draw as back view at bottom of desk
    chx, chy = dx + dw // 2, dy + dh - 4
    R(d, chx - 19, chy - 2, chx + 19, chy + 24, alpha(INK, 82))
    d.rectangle([chx - 18, chy, chx + 18, chy + 22], fill=INK); R(d, chx - 16, chy + 2, chx + 16, chy + 20, (70, 112, 102, 255)); R(d, chx - 15, chy + 2, chx + 15, chy + 4, (122, 164, 144, 255)); R(d, chx - 15, chy + 5, chx - 12, chy + 19, (44, 82, 76, 255)); R(d, chx + 12, chy + 5, chx + 15, chy + 19, (38, 70, 66, 255)); line(d, chx - 11, chy + 11, chx + 11, chy + 11, (128, 166, 146, 180)); R(d, chx - 15, chy + 22, chx - 11, chy + 26, WOOD_DEEP); R(d, chx + 11, chy + 22, chx + 15, chy + 26, WOOD_DEEP)

    # wardrobe right wall x=452..488,y=170..248
    wx, wy, ww, wh = 452, 168, 38, 82
    R(d, wx - 2, wy + 2, wx + ww + 3, wy + wh + 4, alpha(INK, 85))
    R(d, wx, wy, wx + ww, wy + wh, INK); R(d, wx + 1, wy + 1, wx + ww - 1, wy + wh - 1, WOOD_DARK); R(d, wx, wy, wx + ww, wy + 3, WOOD_MID); line(d, wx, wy, wx + ww, wy, WOOD_HI)
    # double doors
    for dx1, dx2 in ((wx + 3, wx + 17), (wx + 20, wx + ww - 3)):
        R(d, dx1, wy + 6, dx2, wy + wh - 8, WOOD); d.rectangle([dx1, wy + 6, dx2, wy + wh - 8], outline=WOOD_DEEP); d.rectangle([dx1 + 2, wy + 9, dx2 - 2, wy + 33], outline=WOOD_LIGHT); d.rectangle([dx1 + 2, wy + 37, dx2 - 2, wy + wh - 11], outline=WOOD_LIGHT)
        P(d, dx1 + 2, wy + 11, WOOD_HI); P(d, dx2 - 2, wy + 11, WOOD_DARK)
    R(d, wx + 17, wy + 37, wx + 18, wy + 43, GOLD_HI); R(d, wx + 20, wy + 37, wx + 21, wy + 43, GOLD_HI); P(d, wx + 18, wy + 39, GOLD_DARK); P(d, wx + 20, wy + 39, GOLD_DARK)
    R(d, wx + 1, wy + wh - 7, wx + ww - 1, wy + wh - 1, WOOD_DARK); line(d, wx + 1, wy + wh - 7, wx + ww - 1, wy + wh - 7, WOOD_MID)
    # cardboard box / basket on top? skip; slippers on floor near bed
    for sx, sy in ((90, 198), (104, 201)):
        ellipse(d, sx, sy, sx + 13, sy + 6, fill=(232, 218, 196, 255), outline=INK_SOFT); ellipse(d, sx + 3, sy + 1, sx + 9, sy + 4, fill=(188, 156, 130, 255)); line(d, sx + 4, sy - 1, sx + 8, sy - 1, (238, 204, 190, 255))
    # bookshelf bottom-left x=24..72,y=204..264
    bx, by, bw, bh = 24, 204, 48, 62
    R(d, bx - 1, by + 1, bx + bw + 2, by + bh + 2, alpha(INK, 85))
    R(d, bx, by, bx + bw, by + bh, INK); R(d, bx + 1, by + 1, bx + bw - 1, by + bh - 1, WOOD_MID); R(d, bx, by, bx + bw, by + 4, WOOD_DARK); line(d, bx, by, bx + bw, by, WOOD_HI)
    for sh in range(2):
        sy = by + 8 + sh * 26
        R(d, bx + 3, sy, bx + bw - 3, sy + 20, (48, 38, 32, 255)); books_row(d, bx + 4, bx + bw - 4, sy + 20, 18, seed=40 + sh)
        R(d, bx + 2, sy + 20, bx + bw - 2, sy + 22, WOOD_MID); line(d, bx + 2, sy + 20, bx + bw - 2, sy + 20, WOOD_HI)
    # tiny potted plant on bookshelf top
    d = ImageDraw.Draw(img); potted_plant(d, bx + 12, by - 1, size=14, seed=21)
    # floor plant near right center-lower x=300..316,y=220..250
    px, py = 302, 250
    R(d, px - 12, py - 3, px + 12, py + 2, alpha(INK, 74)); potted_plant(d, px, py, size=26, seed=33)

    # ---------- bottom wall + door
    R(d, 0, 272, W - 1, 287, TEAL_SHADE)
    for bx0 in range(0, W, 16):
        R(d, bx0 + 1, 273, bx0 + 14, 284, TEAL_SHADE if (bx0 // 16) % 2 else TEAL); line(d, bx0 + 1, 273, bx0 + 1, 284, TEAL_MID); line(d, bx0 + 14, 273, bx0 + 14, 284, TEAL_DEEP)
    R(d, 0, 272, W - 1, 273, WOOD_MID); line(d, 0, 272, W - 1, 272, GOLD_DARK); R(d, 0, 284, W - 1, 287, WOOD_DEEP); line(d, 0, 284, W - 1, 284, WOOD_MID)
    R(d, 230, 250, 282, 288, WOOD_DEEP); R(d, 232, 252, 280, 288, WOOD_MID); R(d, 232, 252, 280, 253, WOOD_HI); R(d, 234, 254, 278, 288, WOOD_DARK); R(d, 238, 256, 273, 288, (52, 42, 38, 255))
    for i in range(8):
        R(d, 240 + i, 258 + i * 2, 271 - i, 287, (62 + i * 2, 46 + i, 40 + i, 255))
    R(d, 232, 270, 234, 273, GOLD_DARK); R(d, 277, 270, 279, 273, GOLD_DARK)
    _corridor_mat(img, 234, 278, 250, 266, color=(96, 62, 48, 255), gold=GOLD_HI)
    plaque(img, "走廊", 256, 244, size=12, fg=CREAM, bg=(70, 88, 70, 255), border=GOLD, pad_x=6, pad_y=1)
    # warm ambient vignette (cozy evening)
    ov2 = Image.new("RGBA", (W, H), (0, 0, 0, 0)); od2 = ImageDraw.Draw(ov2)
    for i in range(10):
        od2.line([0, i, W - 1, i], fill=(36, 24, 26, int(56 * (1 - i / 10))))
        od2.line([0, 64 + i, 26, 64 + i], fill=(36, 24, 26, 26))
    img.alpha_composite(ov2)
    return img


# ===========================================================================
# 5) 学校图书馆
# ===========================================================================
def _library_window(img: Image.Image, cx: int, y: int, w: int, h: int, variant: int = 0) -> None:
    """Arched walnut-framed library window with warm late-afternoon light."""
    d = ImageDraw.Draw(img)
    x1, x2 = cx - w // 2, cx + w // 2
    # shadow & outer arch frame
    R(d, x1 - 5, y - 2, x2 + 5, y + h + 5, alpha(INK, 110))
    R(d, x1 - 4, y + 6, x2 + 4, y + h + 3, WOOD_DEEP)
    ellipse(d, x1 - 4, y - 2, x2 + 4, y + 20, fill=WOOD_DEEP)
    R(d, x1 - 2, y + 6, x2 + 2, y + h + 1, WOOD_MID)
    ellipse(d, x1 - 2, y, x2 + 2, y + 18, fill=WOOD_MID)
    line(d, x1 - 1, y + 8, x1 - 1, y + h, WOOD_HI); P(d, cx, y - 2, GOLD_DARK)
    # glass interior (arched)
    R(d, x1 + 3, y + 8, x2 - 3, y + h - 2, (215, 203, 178, 255))
    ellipse(d, x1 + 3, y + 2, x2 - 3, y + 20, fill=(215, 203, 178, 255))
    # golden sky inside glass, clipped manually to arched shape
    top = y + 3
    for gy in range(top, y + h - 1):
        t = (gy - top) / max(1, (y + h - 4) - top)
        if t < 0.45:
            k = t / 0.45
            col = (int(120 + k * 104), int(164 + k * 48), int(198 - k * 36), 255)
        else:
            k = (t - 0.45) / 0.55
            col = (int(224 + k * 22), int(212 - k * 40), int(162 - k * 70), 255)
        # arched top boundary: row width shrinks near top
        if gy < y + 20:
            dy = (y + 12 - gy) / 10.0
            half = int((w // 2 - 5) * math.sqrt(max(0.0, 1 - dy * dy))) if abs(dy) < 1 else 0
            if half > 0:
                line(d, cx - half, gy, cx + half, gy, col)
        else:
            line(d, x1 + 4, gy, x2 - 4, gy, col)
    # low sun + clouds + distant trees/buildings (clipped to simple areas inside)
    ellipse(d, cx + 8, y + 22, cx + 22, y + 36, fill=(255, 232, 164, 110)); ellipse(d, cx + 11, y + 25, cx + 19, y + 33, fill=(255, 244, 190, 255))
    ellipse(d, cx - 22, y + 16, cx - 6, y + 21, fill=(250, 235, 214, 235)); ellipse(d, cx - 16, y + 14, cx - 7, y + 18, fill=(255, 244, 222, 240))
    # hills + trees + small school silhouette
    for i in range(w - 8):
        hh = int(5 + 3 * math.sin(i / 6.0 + variant))
        line(d, x1 + 4 + i, y + h - 11 - hh, x1 + 4 + i, y + h - 8, (124, 156, 118, 255))
    R(d, x1 + 4, y + h - 11, x2 - 4, y + h - 2, (92, 132, 102, 255))
    for tx in (x1 + 12, x1 + 24, x2 - 20, x2 - 9):
        R(d, tx, y + h - 19, tx + 1, y + h - 9, WOOD_DARK); ellipse(d, tx - 6, y + h - 26, tx + 7, y + h - 13, fill=(62, 104, 84, 255)); ellipse(d, tx - 3, y + h - 24, tx + 4, y + h - 17, fill=(94, 142, 104, 255))
    if variant != 1:
        R(d, cx - 14, y + h - 20, cx + 2, y + h - 11, (226, 206, 170, 255)); poly(d, [(cx - 16, y + h - 19), (cx + 4, y + h - 19), (cx + 1, y + h - 24), (cx - 13, y + h - 24)], fill=(132, 70, 58, 255))
        R(d, cx - 10, y + h - 17, cx - 8, y + h - 14, (248, 222, 160, 255)); R(d, cx - 5, y + h - 17, cx - 3, y + h - 14, (248, 222, 160, 255))
    # glass sheen
    line(d, cx - w // 2 + 10, y + 14, cx - w // 2 + 20, y + 14, alpha((255, 255, 255, 64), 255)); line(d, cx - w // 2 + 8, y + 18, cx - w // 2 + 15, y + 18, (255, 255, 255, 32))
    # mullions clipped to rectangular part + upper arch roughly
    R(d, cx - 1, y + 2, cx + 1, y + h - 2, WOOD_DEEP); line(d, cx, y + 3, cx, y + h - 2, WOOD_LIGHT)
    R(d, x1 + 4, y + 26, x2 - 4, y + 28, WOOD_DEEP); line(d, x1 + 4, y + 26, x2 - 4, y + 26, WOOD_LIGHT)
    # drapes deep teal with gold tie
    for px, flip in ((x1 - 8, False), (x2 - 4, True)):
        cw = 13
        R(d, px - 1, y - 1, px + cw, y + 1, GOLD_DARK); R(d, px + 2, y - 4, px + cw - 3, y, GOLD)
        for row in range(y + 1, y + h + 5):
            wave = int(round(1.5 * math.sin((row - y) / 3.8)))
            dx = wave if not flip else -wave
            line(d, px + dx, row, px + cw - 1 + dx, row, (43, 88, 78, 255))
            line(d, px + dx + 2, row, px + dx + 2, row, (27, 60, 54, 255))
            if (row - y) % 8 in (0, 1):
                line(d, px + dx + 1, row, px + dx + 5, row, (80, 136, 114, 255))
        ty = y + int(h * 0.56)
        R(d, px - 1, ty, px + cw, ty + 2, GOLD_DARK); R(d, px, ty, px + cw - 1, ty, GOLD_HI); P(d, px + cw // 2, ty + 1, (26, 58, 52, 255))
    # sill
    R(d, x1 - 6, y + h + 2, x2 + 6, y + h + 5, WOOD_MID); line(d, x1 - 6, y + h + 2, x2 + 6, y + h + 2, WOOD_HI); line(d, x1 - 6, y + h + 5, x2 + 6, y + h + 5, WOOD_DEEP)
    R(d, x1 - 5, y + h + 6, x2 + 5, y + h + 7, alpha(INK, 86))


def _library_side_stack(img: Image.Image, x: int, w: int, top: int, bottom: int, seed: int) -> None:
    """Built-in wall bookshelf (x..x+w, top..bottom) with 6 shelf rows, books, ornaments, rolling ladder."""
    d = ImageDraw.Draw(img)
    R(d, x, top, x + w, bottom, INK)
    R(d, x + 1, top + 1, x + w - 1, bottom - 1, WOOD_DEEP)
    R(d, x + 3, top + 2, x + w - 3, bottom - 2, (42, 32, 30, 255))
    R(d, x, top, x + w, top + 4, WOOD_MID); line(d, x, top, x + w, top, WOOD_HI); line(d, x, top + 4, x + w, top + 4, WOOD_DEEP)
    rows = 6
    rh = (bottom - top - 12) // rows
    for r in range(rows):
        sy = top + 7 + r * rh
        # books on shelf r
        books_row(d, x + 4, x + w - 4, sy + rh - 7, rh - 9, seed=seed + r * 7)
        # occasional non-book decor
        if r == 1:
            # small globe
            gx = x + w - 13
            ellipse(d, gx - 5, sy + 1, gx + 5, sy + 11, fill=INK); ellipse(d, gx - 4, sy + 2, gx + 4, sy + 10, fill=(88, 136, 156, 255)); P(d, gx - 2, sy + 4, (154, 190, 130, 255)); P(d, gx + 1, sy + 7, (154, 190, 130, 255)); R(d, gx - 1, sy + 11, gx + 1, sy + rh - 9, GOLD_DARK); R(d, gx - 4, sy + rh - 9, gx + 4, sy + rh - 8, GOLD_DARK)
        if r == 3:
            # reading lamp with warm glow
            lx = x + w // 2
            R(d, lx - 4, sy + rh - 11, lx + 4, sy + rh - 9, GOLD_DARK); R(d, lx - 1, sy + 5, lx + 1, sy + rh - 10, GOLD_DARK); poly(d, [(lx - 7, sy + 6), (lx - 2, sy + 1), (lx + 4, sy + 1), (lx + 9, sy + 6)], fill=(232, 184, 98, 255)); R(d, lx - 6, sy + 5, lx + 8, sy + 6, GOLD_HI)
            warm_glow(img, lx, sy + 9, 16, (255, 214, 130), 24); d = ImageDraw.Draw(img)
        # shelf board
        R(d, x + 2, sy + rh - 8, x + w - 2, sy + rh - 5, WOOD_MID); line(d, x + 2, sy + rh - 8, x + w - 2, sy + rh - 8, WOOD_HI); line(d, x + 2, sy + rh - 5, x + w - 2, sy + rh - 5, WOOD_DEEP)
    # crown & bottom
    R(d, x, top - 2, x + w, top + 1, WOOD_DARK); line(d, x, top - 2, x + w, top - 2, WOOD_HI)
    R(d, x, bottom - 5, x + w, bottom, WOOD_DARK); line(d, x, bottom - 5, x + w, bottom - 5, WOOD_MID); line(d, x, bottom, x + w, bottom, WOOD_DEEP)
    # rolling ladder on side stack (right side gets diagonal slats)
    if x == 0:
        lx = x + w - 13
        line(d, lx, top + 10, lx - 5, bottom - 10, WOOD_LIGHT); line(d, lx + 7, top + 10, lx + 2, bottom - 10, WOOD_LIGHT)
        for ly in range(top + 22, bottom - 10, 13):
            t = (ly - (top + 10)) / max(1, (bottom - 20) - (top + 10))
            xa = int(lx + (-5) * t); xb = int(lx + 7 + (-5) * t)
            line(d, xa, ly, xb, ly, WOOD_MID); line(d, xa, ly + 1, xb, ly + 1, WOOD_DEEP)


def _reading_lamp(d, lx: int, ly: int) -> None:
    R(d, lx - 5, ly + 13, lx + 11, ly + 16, GOLD_DARK); line(d, lx - 4, ly + 13, lx + 10, ly + 13, GOLD_HI)
    R(d, lx + 2, ly + 5, lx + 4, ly + 14, (70, 56, 42, 255)); P(d, lx + 1, ly + 6, GOLD_HI)
    poly(d, [(lx - 9, ly + 10), (lx - 4, ly + 1), (lx + 10, ly + 1), (lx + 17, ly + 10)], fill=INK)
    poly(d, [(lx - 8, ly + 9), (lx - 3, ly + 2), (lx + 9, ly + 2), (lx + 15, ly + 9)], fill=(28, 94, 72, 255))
    R(d, lx - 7, ly + 8, lx + 15, ly + 10, (58, 132, 100, 255)); line(d, lx - 3, ly + 3, lx + 7, ly + 3, (128, 190, 148, 255)); R(d, lx - 3, ly + 10, lx + 11, ly + 11, (255, 230, 146, 225))


def _reading_table(img: Image.Image, x: int, y: int, w: int, h: int, seed: int, books_style: int = 0) -> None:
    """Long oak reading table with two chairs, banker lamps, open books, stacked volumes, magnifier."""
    d = ImageDraw.Draw(img)
    cx = x + w // 2
    # chair behind (top side) and its shadow
    _office_chair(d, x + w // 4, y - 27, y + 2, color=(110, 70, 54, 255))
    _office_chair(d, x + w * 3 // 4, y - 27, y + 2, color=(110, 70, 54, 255))
    # floor shadow
    R(d, x - 4, y + h - 3, x + w + 4, y + h + 6, alpha(INK, 84))
    # legs
    for lx in (x + 5, x + w // 2 - 6, x + w - 16):
        R(d, lx, y + h - 10, lx + 10, y + h + 2, WOOD_DEEP); R(d, lx + 1, y + h - 9, lx + 3, y + h + 1, WOOD_MID); R(d, lx + 7, y + h - 9, lx + 9, y + h + 1, WOOD_DARK)
        R(d, lx - 2, y + h + 1, lx + 12, y + h + 3, GOLD_DARK); line(d, lx - 1, y + h + 1, lx + 11, y + h + 1, GOLD_HI)
    # tabletop
    R(d, x - 3, y - 2, x + w + 3, y + 28, INK)
    R(d, x, y, x + w, y + 25, WOOD_MID); R(d, x + 1, y + 1, x + w - 1, y + 3, WOOD_GLOW); R(d, x + 1, y + 4, x + w - 1, y + 6, WOOD_HI)
    R(d, x + 2, y + 7, x + w - 2, y + 24, (190, 128, 80, 255))
    for gx, gy, gl, col in ((x + 8, y + 12, 20, GRAIN), (x + w - 38, y + 20, 24, GRAIN_DARK), (cx - 8, y + 10, 18, GRAIN), (x + w // 2 + 24, y + 15, 20, GRAIN_DARK)):
        line(d, gx, gy, min(gx + gl, x + w - 4), gy, col)
    # green leather inlay runner
    R(d, x + 10, y + 8, x + w - 10, y + 23, INK); R(d, x + 11, y + 9, x + w - 11, y + 22, (38, 82, 66, 255)); d.rectangle([x + 12, y + 10, x + w - 12, y + 21], outline=GOLD_DARK); line(d, x + 14, y + 11, x + 36, y + 11, (90, 144, 118, 255))
    # front apron & drawers
    R(d, x - 2, y + 25, x + w + 2, y + 39, INK); R(d, x, y + 26, x + w, y + 37, WOOD_DARK); R(d, x, y + 26, x + w, y + 28, WOOD_MID); line(d, x + 1, y + 26, x + w - 1, y + 26, WOOD_HI)
    for px in range(x + 12, x + w - 34, 38):
        d.rectangle([px, y + 30, px + 28, y + 35], fill=(114, 66, 44, 255), outline=WOOD_DEEP); R(d, px + 11, y + 32, px + 17, y + 33, GOLD_HI)
    # banker lamps on both ends
    _reading_lamp(d, x + 18, y - 2); _reading_lamp(d, x + w - 36, y - 2)
    warm_glow(img, x + 26, y + 6, 28, (255, 220, 140), 36); warm_glow(img, x + w - 24, y + 6, 28, (255, 220, 140), 36); d = ImageDraw.Draw(img)
    # open book center + stacked books
    bx, by = cx - 18, y + 10
    R(d, bx - 2, by - 1, bx + 40, by + 12, INK); R(d, bx - 1, by, bx + 39, by + 10, CREAM); line(d, bx + 19, by, bx + 19, by + 10, (196, 176, 148, 255))
    R(d, bx, by, bx + 18, by + 9, (250, 246, 230, 255)); R(d, bx + 20, by, bx + 38, by + 9, (246, 240, 222, 255)); line(d, bx + 19, by, bx + 19, by + 10, (158, 132, 110, 255))
    for ly in (by + 3, by + 5, by + 7):
        line(d, bx + 3, ly, bx + 15, ly, (154, 132, 108, 210)); line(d, bx + 23, ly, bx + 35, ly, (154, 132, 108, 210))
    R(d, bx + 23, by + 1, bx + 26, by + 4, RED)
    # stack of volumes
    for i, (ox, oy, col) in enumerate(((x + 54, y + 6, (72, 116, 140, 255)), (x + 58, y + 2, (186, 78, 66, 255)), (x + 55, y - 2, (218, 174, 92, 255)))):
        R(d, ox - 1, oy - 1, ox + 24, oy + 6, INK); R(d, ox, oy, ox + 23, oy + 5, col); line(d, ox, oy, ox + 23, oy, shade(col, 0.26)); R(d, ox + 2, oy + 2, ox + 8, oy + 3, CREAM)
    # small card / bookmark slips + magnifying glass
    R(d, x + w - 62, y + 15, x + w - 47, y + 21, PAPER); line(d, x + w - 60, y + 17, x + w - 49, y + 17, (150, 128, 104, 220)); line(d, x + w - 60, y + 19, x + w - 52, y + 19, (150, 128, 104, 220)); P(d, x + w - 51, y + 15, RED)
    ellipse(d, x + w // 2 + 8, y + 12, x + w // 2 + 19, y + 21, outline=GOLD_HI, width=1); line(d, x + w // 2 + 17, y + 19, x + w // 2 + 23, y + 24, WOOD_DEEP)
    # front chairs (backs toward viewer)
    for cxx in (x + w // 4, x + w * 3 // 4):
        _office_chair(d, cxx, y + h - 4, y + h + 18, color=(94, 62, 48, 255))
        d = ImageDraw.Draw(img)


def make_library() -> Image.Image:
    W, H = 512, 288
    rng = random.Random(8805)
    img = Image.new("RGBA", (W, H), INK)
    d = ImageDraw.Draw(img)
    # ---------- top wall: deep walnut wood paneling + gold line, three arched windows
    R(d, 0, 0, W - 1, 63, WOOD_DARK)
    # upper crown moulding
    R(d, 0, 0, W - 1, 1, WOOD_DEEP); line(d, 0, 1, W - 1, 1, GOLD_DARK); R(d, 0, 2, W - 1, 4, WOOD_MID); line(d, 0, 4, W - 1, 4, WOOD_DEEP)
    # vertical wood panel texture & raised panels between windows
    for px in range(0, W, 24):
        line(d, px, 5, px, 50, WOOD_DARK if (px // 24) % 2 else (86, 50, 34, 255)); line(d, px + 1, 5, px + 1, 50, WOOD)
    for px in (0, 160, 312, 464):
        R(d, px + 6, 10, px + 24, 48, (112, 66, 42, 255)); d.rectangle([px + 6, 10, px + 24, 48], outline=WOOD_DEEP); line(d, px + 7, 11, px + 23, 11, WOOD_MID); line(d, px + 7, 47, px + 23, 47, WOOD_DEEP)
        ellipse(d, px + 15, 24, px + 17, 32, outline=GOLD_DARK); P(d, px + 17, 25, GOLD_DARK); P(d, px + 17, 30, GOLD_DARK)
    # base rail / wainscot
    wainscot(img, 0, 48, W - 1, 63, top_rail=3, bottom=2)
    R(d, 0, 62, W - 1, 63, INK)
    # windows
    _library_window(img, 110, 8, 66, 40, 0)
    _library_window(img, 256, 5, 78, 43, 1)
    _library_window(img, 402, 8, 66, 40, 2)
    # small framed medallion / clock between left & center windows
    ellipse(d, 181, 17, 201, 37, fill=WOOD_DEEP, outline=GOLD_DARK); ellipse(d, 183, 19, 199, 35, fill=(238, 224, 192, 255)); R(d, 190, 20, 192, 27, WOOD_DEEP); R(d, 190, 26, 195, 28, WOOD_DEEP); P(d, 190, 27, GOLD_DARK)
    # tiny brass wall sconces between center/right windows
    for sx in (322, 188):
        R(d, sx, 26, sx + 2, 33, GOLD_DARK); R(d, sx - 3, 24, sx + 5, 27, GOLD); R(d, sx - 1, 20, sx + 3, 25, (255, 236, 176, 255)); warm_glow(img, sx + 1, 22, 12, (255, 216, 140), 36); d = ImageDraw.Draw(img)

    # ---------- floor
    wood_floor(img, 36, 64, 475, 271, row_h=16, seed=27, tone=1)
    for i in range(9):
        R(d, 36, 64 + i, 475, 64 + i, (32, 20, 20, int(76 * (1 - i / 9))))
        R(d, 36, 271 - i, 475, 271 - i, (32, 20, 20, int(60 * (1 - i / 9))))
    for i in range(10):
        R(d, 36 + i, 64, 36 + i, 271, (32, 20, 20, int(60 * (1 - i / 10)))); R(d, 475 - i, 64, 475 - i, 271, (32, 20, 20, int(60 * (1 - i / 10))))
    # built-in side stacks replace side walls
    _library_side_stack(img, 0, 36, 64, 272, seed=51)
    _library_side_stack(img, 476, 36, 64, 272, seed=73)
    d = ImageDraw.Draw(img)
    # top shadow of stacks onto floor
    R(d, 36, 64, 49, 271, alpha(INK, 70)); R(d, 463, 64, 475, 271, alpha(INK, 70))
    # ---------- grand reading rug (burgundy + forest green + gold)
    rx1, ry1, rx2, ry2 = 70, 112, 442, 238
    R(d, rx1 - 3, ry1 - 1, rx2 + 3, ry2 + 4, alpha(INK, 86))
    R(d, rx1, ry1, rx2, ry2, (80, 44, 48, 255)); R(d, rx1 + 5, ry1 + 5, rx2 - 5, ry2 - 5, (40, 72, 62, 255)); R(d, rx1 + 9, ry1 + 9, rx2 - 9, ry2 - 9, (52, 86, 72, 255))
    d.rectangle([rx1 + 9, ry1 + 9, rx2 - 9, ry2 - 9], outline=GOLD_DARK); d.rectangle([rx1 + 13, ry1 + 13, rx2 - 13, ry2 - 13], outline=(160, 142, 100, 220))
    for yy in range(ry1 + 26, ry2 - 18, 20):
        for sx in (rx1 + 26, rx2 - 26):
            poly(d, [(sx, yy - 6), (sx + 6, yy), (sx, yy + 6), (sx - 6, yy)], fill=(138, 96, 66, 255)); P(d, sx, yy, GOLD_HI)
    # central medallion (mostly hidden by tables)
    ellipse(d, 238, 132, 274, 172, fill=(80, 44, 48, 255)); ellipse(d, 242, 136, 270, 168, outline=GOLD_DARK, width=2); ellipse(d, 250, 144, 262, 160, fill=(48, 86, 74, 255)); P(d, 256, 146, GOLD_HI); P(d, 256, 158, GOLD_HI); P(d, 251, 152, GOLD_HI); P(d, 261, 152, GOLD_HI)
    # rug border tassels
    for xx in range(rx1 + 8, rx2 - 6, 5):
        line(d, xx, ry2 + 1, xx + 1, ry2 + 4, alpha(CREAM, 140)); line(d, xx, ry1 - 4, xx + 1, ry1 - 1, alpha(CREAM, 140))

    # ---------- low bookcases under windows (left/right)
    for bx, bw, sd in ((46, 122, 60), (344, 122, 71)):
        by, bh = 72, 40
        R(d, bx - 2, by + 1, bx + bw + 3, by + bh + 5, alpha(INK, 86))
        R(d, bx, by, bx + bw, by + bh, INK); R(d, bx + 1, by + 1, bx + bw - 1, by + bh - 1, WOOD_DARK)
        R(d, bx, by, bx + bw, by + 3, WOOD_MID); line(d, bx, by, bx + bw, by, WOOD_HI); R(d, bx, by + 4, bx + bw, by + 6, WOOD_DEEP)
        # two shelves
        R(d, bx + 4, by + 9, bx + bw - 4, by + 25, (42, 32, 28, 255)); books_row(d, bx + 5, bx + bw - 5, by + 25, 16, seed=sd)
        R(d, bx + 3, by + 25, bx + bw - 3, by + 28, WOOD_MID); line(d, bx + 3, by + 25, bx + bw - 3, by + 25, WOOD_HI); line(d, bx + 3, by + 28, bx + bw - 3, by + 28, WOOD_DEEP)
        R(d, bx + 4, by + 29, bx + bw - 4, by + 39, WOOD_DARK); d.rectangle([bx + 4, by + 29, bx + bw - 4, by + 39], outline=WOOD_DEEP)
        for px in range(bx + 8, bx + bw - 26, 36):
            d.rectangle([px, by + 31, px + 28, by + 37], fill=WOOD, outline=WOOD_DEEP); R(d, px + 11, by + 33, px + 17, by + 34, GOLD_HI); P(d, px + 15, by + 35, GOLD_DARK)
        # items on top of low shelf
        R(d, bx + 7, by - 6, bx + 25, by, INK); R(d, bx + 8, by - 5, bx + 24, by - 1, (72, 112, 138, 255)); R(d, bx + 10, by - 9, bx + 28, by - 4, INK); R(d, bx + 11, by - 8, bx + 27, by - 5, RED)
        if bx < 200:
            potted_plant(d, bx + bw - 16, by - 1, size=16, seed=13)
        else:
            # small vintage radio/lantern
            lx = bx + bw - 18
            R(d, lx - 2, by - 13, lx + 13, by - 1, INK); R(d, lx - 1, by - 12, lx + 12, by - 2, (92, 72, 50, 255)); ellipse(d, lx + 1, by - 10, lx + 9, by - 3, fill=(240, 204, 130, 255)); R(d, lx + 10, by - 10, lx + 11, by - 3, GOLD_HI); warm_glow(img, lx + 5, by - 7, 16, (255, 214, 140), 36); d = ImageDraw.Draw(img)

    # ---------- central catalog/globe alcove x=226..286,y=74..116
    gx, gy, gw, gh = 226, 76, 60, 44
    R(d, gx - 2, gy + 1, gx + gw + 3, gy + gh + 5, alpha(INK, 86))
    # wooden cabinet with card catalog drawers
    R(d, gx, gy + 14, gx + gw, gy + gh, INK); R(d, gx + 1, gy + 15, gx + gw - 1, gy + gh - 1, WOOD_MID); R(d, gx + 1, gy + 15, gx + gw - 1, gy + 17, WOOD_GLOW)
    for r in range(2):
        for c in range(4):
            dx0, dy0 = gx + 5 + c * 13, gy + 21 + r * 10
            R(d, dx0, dy0, dx0 + 10, dy0 + 7, WOOD_DARK); d.rectangle([dx0, dy0, dx0 + 10, dy0 + 7], outline=INK_SOFT); R(d, dx0 + 3, dy0 + 2, dx0 + 7, dy0 + 3, GOLD_HI); P(d, dx0 + 4, dy0 + 5, GOLD_DARK)
    # globe on top
    cx0, cy0 = gx + gw // 2, gy + 8
    ellipse(d, cx0 - 14, cy0 - 13, cx0 + 14, cy0 + 15, fill=INK); ellipse(d, cx0 - 12, cy0 - 12, cx0 + 12, cy0 + 12, fill=(80, 132, 156, 255))
    for dx, dy, rx, ry in ((-5, -4, 4, 3), (4, -6, 3, 2), (3, 3, 5, 3), (-6, 5, 3, 2), (8, 0, 2, 4)):
        ellipse(d, cx0 + dx - rx, cy0 + dy - ry, cx0 + dx + rx, cy0 + dy + ry, fill=(144, 180, 124, 255))
    ellipse(d, cx0 - 12, cy0 - 12, cx0 + 5, cy0 + 3, outline=(190, 216, 214, 100))
    line(d, cx0 - 13, cy0 - 9, cx0 - 5, cy0 - 13, (236, 244, 232, 150)); P(d, cx0 - 6, cy0 - 7, (220, 238, 214, 230))
    # brass meridian arc + stand
    d.arc([cx0 - 15, cy0 - 15, cx0 + 15, cy0 + 16], 200, 340, fill=GOLD_DARK); d.arc([cx0 - 15, cy0 - 15, cx0 + 15, cy0 + 16], 20, 160, fill=GOLD_HI)
    R(d, cx0 - 2, cy0 + 12, cx0 + 2, gy + 22, GOLD_DARK); R(d, cx0 - 8, gy + 21, cx0 + 8, gy + 24, GOLD_DARK); line(d, cx0 - 7, gy + 21, cx0 + 7, gy + 21, GOLD_HI)
    # tiny label plaque on cabinet
    R(d, gx + 19, gy + gh - 7, gx + 41, gy + gh - 1, WOOD_DEEP); R(d, gx + 20, gy + gh - 6, gx + 40, gy + gh - 2, GOLD_DARK); line(d, gx + 24, gy + gh - 4, gx + 36, gy + gh - 4, GOLD_HI)

    # ---------- reading tables A/B on rug
    _reading_table(img, 78, 144, 132, 40, 81, 0)
    _reading_table(img, 302, 144, 132, 40, 93, 1)

    # ---------- floor plants / small details
    for px, py, sz, sd in ((58, 260, 24, 5), (456, 260, 22, 9)):
        R(d, px - 13, py - 3, px + 13, py + 3, alpha(INK, 74)); potted_plant(d, px, py, size=sz, seed=sd)
    # fallen bookmark / tiny paper near center aisle
    R(d, 262, 214, 276, 222, CREAM); line(d, 264, 216, 274, 216, (170, 146, 120, 255)); line(d, 264, 219, 271, 219, (170, 146, 120, 255)); P(d, 270, 214, RED)
    # warm light beams from center window & side windows onto floor
    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0)); od = ImageDraw.Draw(ov)
    od.polygon([(220, 64), (292, 64), (342, 250), (166, 250)], fill=(255, 212, 138, 16))
    od.polygon([(82, 64), (140, 64), (220, 230), (132, 230)], fill=(255, 212, 138, 12))
    od.polygon([(372, 64), (430, 64), (386, 230), (300, 230)], fill=(255, 212, 138, 12))
    img.alpha_composite(ov)

    # ---------- bottom wall + corridor door
    R(d, 0, 272, W - 1, 287, TEAL_SHADE)
    for bx0 in range(0, W, 16):
        R(d, bx0 + 1, 273, bx0 + 14, 284, TEAL_SHADE if (bx0 // 16) % 2 else TEAL); line(d, bx0 + 1, 273, bx0 + 1, 284, TEAL_MID); line(d, bx0 + 14, 273, bx0 + 14, 284, TEAL_DEEP)
    R(d, 0, 272, W - 1, 273, WOOD_MID); line(d, 0, 272, W - 1, 272, GOLD_DARK); R(d, 0, 284, W - 1, 287, WOOD_DEEP); line(d, 0, 284, W - 1, 284, WOOD_MID)
    R(d, 230, 250, 282, 288, WOOD_DEEP); R(d, 232, 252, 280, 288, WOOD_MID); R(d, 232, 252, 280, 253, WOOD_HI); R(d, 234, 254, 278, 288, WOOD_DARK); R(d, 238, 256, 273, 288, (38, 42, 38, 255))
    for i in range(8):
        R(d, 240 + i, 258 + i * 2, 271 - i, 287, (44 + i * 2, 48 + i, 42 + i, 255))
    R(d, 232, 270, 234, 273, GOLD_DARK); R(d, 277, 270, 279, 273, GOLD_DARK)
    _corridor_mat(img, 234, 278, 250, 266, color=(74, 52, 58, 255), gold=GOLD)
    plaque(img, "走廊", 256, 244, size=12, fg=CREAM, bg=(50, 76, 66, 255), border=GOLD, pad_x=6, pad_y=1)
    return img


# ===========================================================================
# 6) 学校天台
# ===========================================================================
def make_rooftop() -> Image.Image:
    W, H = 512, 288
    rng = random.Random(9906)
    img = Image.new("RGBA", (W, H), INK)
    d = ImageDraw.Draw(img)
    # ---------- big sunset sky
    sky_gradient(d, 0, 0, W - 1, 144, [(0.0, (48, 89, 122)), (0.32, (88, 139, 165)), (0.58, (169, 180, 173)), (0.78, (241, 191, 142)), (1.0, (250, 219, 164))])
    d = ImageDraw.Draw(img)
    # high thin clouds
    for cx, cy, cw, ch in ((78, 36, 76, 15), (250, 26, 52, 10), (366, 44, 82, 13), (172, 68, 48, 8), (442, 62, 42, 8)):
        ellipse(d, cx - cw // 2, cy, cx + cw // 2, cy + ch, fill=(241, 222, 208, 150)); ellipse(d, cx - cw // 2 + 6, cy - 2, cx + cw // 2 - 8, cy + ch - 3, fill=(250, 239, 220, 175)); ellipse(d, cx - cw // 4, cy - 4, cx + cw // 6, cy + ch - 2, fill=(252, 244, 228, 185))
    # sun low near horizon
    sunx, suny = 394, 88
    ellipse(d, sunx - 34, suny - 30, sunx + 30, suny + 30, fill=(255, 228, 160, 40)); ellipse(d, sunx - 24, suny - 22, sunx + 22, suny + 24, fill=(255, 221, 142, 65)); ellipse(d, sunx - 15, suny - 15, sunx + 15, suny + 15, fill=(255, 243, 188, 255)); ellipse(d, sunx - 11, suny - 12, sunx + 8, suny + 5, fill=(255, 250, 222, 255))
    warm_glow(img, sunx, suny + 6, 100, (255, 214, 142), 32); d = ImageDraw.Draw(img)
    # birds
    for bx, by in ((300, 54), (312, 47), (326, 55), (346, 42), (280, 36)):
        line(d, bx - 3, by, bx, by - 2, (58, 72, 88, 255)); line(d, bx, by - 2, bx + 3, by, (58, 72, 88, 255)); P(d, bx, by - 1, (58, 72, 88, 255))
    # distant hills & city/campus skyline behind railing
    for i in range(W):
        hh = int(8 + 5 * math.sin(i / 31.0 + 0.8) + 3 * math.sin(i / 11.0))
        R(d, i, 110 - hh, i, 128, (117, 137, 143, 255) if i % 2 else (105, 125, 133, 255))
    R(d, 0, 122, W - 1, 146, (86, 116, 124, 255))
    # distant campus silhouettes & roofs
    for bx, by, bw, bh, roof_col, wall_col in ((18, 120, 32, 18, (90, 80, 88, 255), (173, 150, 130, 255)), (56, 124, 26, 14, (128, 78, 66, 255), (200, 170, 140, 255)), (112, 117, 34, 20, (78, 108, 106, 255), (170, 170, 150, 255)), (166, 124, 24, 14, (138, 82, 68, 255), (206, 182, 150, 255)), (220, 118, 42, 19, (74, 100, 102, 255), (168, 164, 148, 255)), (282, 124, 30, 15, (132, 86, 72, 255), (207, 184, 152, 255)), (322, 121, 26, 18, (80, 104, 104, 255), (174, 168, 150, 255)), (446, 122, 36, 16, (132, 84, 70, 255), (196, 170, 142, 255)), (482, 125, 24, 14, (86, 100, 104, 255), (170, 158, 142, 255))):
        R(d, bx, by, bx + bw, by + bh, INK_SOFT); R(d, bx + 1, by + 1, bx + bw - 1, by + bh, wall_col)
        poly(d, [(bx - 3, by + 1), (bx + 4, by - 5), (bx + bw - 4, by - 5), (bx + bw + 3, by + 1)], fill=roof_col); line(d, bx - 3, by + 1, bx + bw + 3, by + 1, shade(roof_col, 0.2))
        for wx in range(bx + 4, bx + bw - 5, 7):
            R(d, wx, by + 5, wx + 3, by + 8, (250, 214, 144, 230)); R(d, wx, by + 11, wx + 3, by + 14, (110, 146, 156, 230))
    # distant trees
    for tx in (6, 104, 152, 264, 318, 364, 428, 506):
        ellipse(d, tx - 9, 112, tx + 9, 128, fill=(47, 88, 78, 255)); ellipse(d, tx - 5, 110, tx + 5, 123, fill=(68, 112, 92, 255)); ellipse(d, tx - 2, 109, tx + 3, 115, fill=(94, 138, 106, 255))
    # low haze band at horizon
    ovh = Image.new("RGBA", (W, H), (0, 0, 0, 0)); odh = ImageDraw.Draw(ovh)
    for i in range(20):
        odh.line([0, 104 + i, W - 1, 104 + i], fill=(255, 226, 186, int(28 * (1 - i / 20))))
    img.alpha_composite(ovh)

    # ---------- rooftop concrete floor (y=142..271)
    tile_floor(img, 0, 142, W - 1, 271, size=42, base=(142, 146, 142, 255), alt=(131, 136, 134, 255), seam=(84, 92, 92, 255), seed=17, speckle=18)
    d = ImageDraw.Draw(img)
    # concrete wear: scuffs, cracks, stains, moss in seams
    for _ in range(90):
        px, py = rng.randint(4, 506), rng.randint(148, 268)
        col = rng.choice(((122, 128, 126, 255), (160, 163, 155, 255), (112, 119, 118, 255), (150, 151, 140, 255)))
        R(d, px, py, px + rng.choice((1, 2, 3)), py, col)
    # cracks
    crack_col = (78, 86, 86, 255)
    for (sx, sy, segs) in ((116, 170, [(10, 4), (8, 7), (12, 3), (7, 8), (11, 5)]), (292, 154, [(7, 6), (10, 4), (6, 8), (9, 5)]), (332, 236, [(9, 3), (12, 5), (8, 2), (12, 6)]), (186, 246, [(12, 3), (5, 7), (10, 3)]), (434, 206, [(7, 7), (9, 4), (8, 7)])):
        x, y = sx, sy
        for dx, dy in segs:
            line(d, x, y, x + dx, y + dy, crack_col); line(d, x + 1, y, x + dx + 1, y + dy, (160, 162, 154, 140)); x += dx; y += dy
            if rng.random() < 0.6:
                line(d, x, y, x + rng.randint(-4, 4), y + rng.randint(3, 6), crack_col)
    # moss / weeds at floor seams and edges
    for _ in range(34):
        px = rng.choice((rng.randint(4, 24), rng.randint(488, 507), rng.randint(6, 506), rng.randint(6, 506)))
        py = rng.randint(146, 270)
        if py < 200 and 20 < px < 490:
            px = rng.choice((rng.randint(4, 22), rng.randint(490, 507)))
        P(d, px, py, (72, 112, 82, 255)); P(d, px + 1, py - 1, (100, 138, 96, 255)); P(d, px - 1, py - 1, (58, 92, 72, 255)); P(d, px, py - 2, (114, 148, 100, 255))
    # puddles reflecting sky (paint irregular ellipses with sky/pink reflections)
    for (px, py, rw, rh) in ((194, 230, 22, 7), (283, 204, 15, 5), (366, 244, 18, 5), (124, 250, 12, 4)):
        ellipse(d, px - rw, py - rh, px + rw, py + rh, fill=(82, 104, 108, 210)); ellipse(d, px - rw + 2, py - rh + 1, px + rw - 2, py + rh - 1, fill=(145, 178, 184, 255)); ellipse(d, px - rw + 4, py - rh + 1, px + 1, py - 1, fill=(232, 214, 184, 255)); ellipse(d, px + 2, py, px + rw - 4, py + rh - 2, fill=(186, 206, 204, 255)); line(d, px - rw + 3, py + 1, px + rw - 5, py + 1, (248, 236, 208, 210)); P(d, px - 6, py - 2, (255, 250, 226, 255))
    # sunset warmth on right side / cool shade on left
    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0)); od = ImageDraw.Draw(ov)
    od.polygon([(330, 142), (511, 142), (511, 271), (280, 271)], fill=(255, 192, 128, 28))
    od.polygon([(0, 142), (120, 142), (180, 271), (0, 271)], fill=(28, 54, 70, 26))
    img.alpha_composite(ov); d = ImageDraw.Draw(img)

    # ---------- safety fence / railing (y=112..146) OVER the sky/city, floor starts 142
    # mesh overlay
    mesh = Image.new("RGBA", (W, H), (0, 0, 0, 0)); md = ImageDraw.Draw(mesh)
    for off in range(-40, W + 40, 10):
        md.line([off, 118, off + 24, 142], fill=(198, 214, 208, 105))
        md.line([off + 24, 118, off, 142], fill=(198, 214, 208, 88))
    img.alpha_composite(mesh); d = ImageDraw.Draw(img)
    # posts + rails
    for px in range(8, W + 1, 64):
        R(d, px - 3, 108, px + 3, 148, (48, 72, 72, 255)); R(d, px - 2, 109, px + 2, 147, (104, 128, 124, 255)); line(d, px - 1, 111, px - 1, 146, (162, 184, 172, 255))
        ellipse(d, px - 4, 105, px + 4, 112, fill=(48, 72, 72, 255)); ellipse(d, px - 3, 106, px + 2, 110, fill=GOLD); R(d, px - 1, 109, px + 1, 111, GOLD_HI)
        R(d, px - 5, 142, px + 5, 148, (82, 86, 82, 255)); line(d, px - 5, 142, px + 5, 142, (170, 174, 164, 255))
    R(d, 0, 114, W - 1, 117, (52, 76, 76, 255)); line(d, 0, 114, W - 1, 114, (198, 216, 204, 255)); line(d, 0, 115, W - 1, 115, (108, 130, 124, 255)); R(d, 0, 117, W - 1, 118, (34, 52, 54, 255))
    R(d, 0, 138, W - 1, 143, (48, 70, 70, 255)); line(d, 0, 138, W - 1, 138, (198, 216, 204, 255)); line(d, 0, 139, W - 1, 139, (112, 134, 128, 255)); R(d, 0, 142, W - 1, 147, (92, 96, 90, 255)); line(d, 0, 142, W - 1, 142, (170, 174, 162, 255)); R(d, 0, 147, W - 1, 150, (48, 58, 58, 150))
    # string of warm bulbs along the fence
    for i, bx in enumerate(range(24, W, 32)):
        by = 122 + (i % 2) * 3
        line(d, bx - 16 if bx > 24 else 8, 120 + ((i - 1) % 2) * 3, bx, by, (74, 66, 58, 255))
        ellipse(d, bx - 2, by, bx + 2, by + 4, fill=(255, 226, 146, 170)); P(d, bx, by + 1, (255, 246, 200, 255)); P(d, bx, by + 3, GOLD_DARK)
    # small pennant flags on far right/left (teal/gold, wind-blown)
    for i, (fx1, fy1, fx2, fy2, col) in enumerate(((40, 107, 52, 112, TEAL_MID), (56, 109, 68, 114, GOLD), (88, 111, 100, 116, RED_HI), (436, 109, 448, 114, TEAL_HI), (456, 111, 468, 116, GOLD_HI))):
        poly(d, [(fx1, fy1), (fx2, fy2), (fx2, fy2 + 8), (fx1, fy1 + 4)], fill=col); line(d, fx1, fy1, fx2, fy2, shade(col, 0.24))

    # ---------- water tank (upper-left) — big cylindrical wooden/iron tank on steel legs
    tx, ty, tw, th = 34, 152, 86, 70
    R(d, tx + 4, ty + th - 6, tx + tw + 8, ty + th + 5, alpha(INK, 84))
    # legs & braces
    for lx in (tx + 8, tx + tw - 18, tx + tw // 2 - 6):
        R(d, lx, ty + th - 18, lx + 8, ty + th + 4, (44, 62, 60, 255)); R(d, lx + 1, ty + th - 17, lx + 3, ty + th + 3, (102, 124, 114, 255)); R(d, lx - 2, ty + th + 3, lx + 10, ty + th + 6, (56, 68, 66, 255))
    line(d, tx + 12, ty + th - 4, tx + tw // 2, ty + th + 2, (62, 82, 78, 255)); line(d, tx + tw - 18, ty + th - 4, tx + tw // 2 + 4, ty + th + 2, (62, 82, 78, 255)); line(d, tx + 12, ty + th - 2, tx + tw // 2, ty + th + 4, (142, 160, 146, 255))
    # tank body (rounded wooden-stave water tank with iron hoops + rust)
    R(d, tx, ty, tx + tw, ty + th - 10, INK); ellipse(d, tx, ty - 6, tx + tw, ty + 14, fill=(64, 70, 62, 255)); ellipse(d, tx + 2, ty - 4, tx + tw - 2, ty + 12, fill=(86, 96, 86, 255)); ellipse(d, tx + 5, ty - 1, tx + tw - 5, ty + 8, fill=(46, 58, 56, 255))
    R(d, tx + 2, ty + 6, tx + tw - 2, ty + th - 12, (116, 102, 84, 255))
    # wood staves & shading
    for sx in range(tx + 2, tx + tw - 2, 7):
        line(d, sx, ty + 7, sx, ty + th - 12, (92, 80, 68, 255)); line(d, sx + 1, ty + 8, sx + 1, ty + th - 13, (138, 122, 96, 255)); P(d, sx + 2, ty + 10, (80, 70, 62, 255))
    R(d, tx + 2, ty + 8, tx + 12, ty + th - 12, (152, 136, 108, 255)); R(d, tx + tw - 15, ty + 8, tx + tw - 2, ty + th - 12, (84, 72, 64, 255)); R(d, tx + 2, ty + 7, tx + tw - 2, ty + 10, (164, 148, 120, 255))
    for hy0 in (ty + 16, ty + 37, ty + 55):
        R(d, tx, hy0, tx + tw, hy0 + 4, (44, 58, 56, 255)); line(d, tx, hy0, tx + tw, hy0, (132, 148, 134, 255)); line(d, tx, hy0 + 4, tx + tw, hy0 + 4, (28, 40, 40, 255))
        for rx in range(tx + 6, tx + tw - 4, 12):
            P(d, rx, hy0 + 2, (190, 196, 176, 255)); P(d, rx + 1, hy0 + 2, (112, 120, 104, 255))
    # rust streaks & patches
    for rx, ry, rw, rh in ((tx + 18, ty + 23, 4, 11), (tx + 55, ty + 28, 3, 8), (tx + 68, ty + 43, 4, 9), (tx + 32, ty + 47, 2, 7)):
        R(d, rx, ry, rx + rw, ry + rh, (148, 86, 58, 200)); P(d, rx + 1, ry + rh - 1, (188, 112, 68, 200))
    # top hatch & ladder
    ellipse(d, tx + 28, ty - 6, tx + 54, ty + 3, fill=(34, 42, 42, 255)); ellipse(d, tx + 30, ty - 5, tx + 52, ty + 1, fill=(98, 112, 102, 255)); line(d, tx + 32, ty - 4, tx + 47, ty - 4, (170, 184, 166, 255)); R(d, tx + 52, ty - 2, tx + 56, ty + 1, GOLD_DARK)
    # side ladder
    for lad_x in (tx + tw - 13, tx + tw - 5):
        R(d, lad_x, ty + 5, lad_x + 2, ty + th + 4, (44, 60, 58, 255)); line(d, lad_x, ty + 6, lad_x, ty + th + 3, (132, 150, 138, 255))
    for ly in range(ty + 14, ty + th, 9):
        R(d, tx + tw - 13, ly, tx + tw - 3, ly + 1, (112, 134, 122, 255))
    # outlet pipe to the right + valve
    R(d, tx + tw - 2, ty + 45, tx + tw + 14, ty + 50, INK); R(d, tx + tw - 1, ty + 46, tx + tw + 13, ty + 49, (112, 128, 120, 255)); line(d, tx + tw, ty + 46, tx + tw + 12, ty + 46, (186, 200, 182, 255)); R(d, tx + tw + 7, ty + 42, tx + tw + 11, ty + 45, RED); P(d, tx + tw + 9, ty + 42, RED_HI)
    R(d, tx + tw + 11, ty + 46, tx + tw + 24, ty + 49, (120, 134, 126, 255)); line(d, tx + tw + 12, ty + 46, tx + tw + 23, ty + 46, (182, 194, 176, 255)); R(d, tx + tw + 23, ty + 49, tx + tw + 27, ty + 56, (76, 92, 86, 255))

    # ---------- HVAC / ventilation equipment (upper-right)
    hx, hy = 340, 152
    R(d, hx - 2, hy + 3, hx + 122, hy + 52, alpha(INK, 88))
    # connecting duct
    R(d, hx, hy - 7, hx + 114, hy + 3, INK); R(d, hx + 1, hy - 6, hx + 113, hy + 1, (116, 132, 126, 255)); line(d, hx + 1, hy - 6, hx + 113, hy - 6, (188, 198, 180, 255)); line(d, hx + 1, hy + 1, hx + 113, hy + 1, (64, 80, 78, 255))
    for bx in range(hx + 7, hx + 112, 12):
        line(d, bx, hy - 5, bx, hy, (72, 92, 88, 255)); P(d, bx, hy - 5, (176, 190, 174, 255))
    # main unit x=340..406,y=152..194
    R(d, hx, hy + 2, hx + 62, hy + 45, INK); R(d, hx + 1, hy + 3, hx + 60, hy + 43, (110, 130, 122, 255)); R(d, hx + 1, hy + 3, hx + 60, hy + 5, (170, 184, 168, 255)); R(d, hx + 1, hy + 41, hx + 60, hy + 43, (58, 76, 74, 255)); R(d, hx + 1, hy + 6, hx + 3, hy + 41, (140, 158, 144, 255)); R(d, hx + 58, hy + 6, hx + 60, hy + 41, (68, 86, 84, 255))
    # vent louvres left half
    for ly in range(hy + 11, hy + 36, 4):
        line(d, hx + 7, ly, hx + 25, ly, (50, 64, 62, 255)); line(d, hx + 7, ly + 1, hx + 25, ly + 1, (156, 170, 156, 255)); P(d, hx + 8, ly, (184, 194, 178, 255))
    # big fan grille right half
    cfx, cfy = hx + 43, hy + 23
    ellipse(d, cfx - 13, cfy - 13, cfx + 13, cfy + 13, fill=(38, 52, 52, 255)); ellipse(d, cfx - 12, cfy - 12, cfx + 12, cfy + 12, fill=(168, 182, 168, 255)); ellipse(d, cfx - 10, cfy - 10, cfx + 10, cfy + 10, fill=(48, 64, 62, 255))
    for ang in range(0, 360, 45):
        rad = math.radians(ang)
        line(d, cfx, cfy, cfx + int(9 * math.cos(rad)), cfy + int(9 * math.sin(rad)), (118, 138, 128, 255))
    for rr in (5, 8, 11):
        ellipse(d, cfx - rr, cfy - rr, cfx + rr, cfy + rr, outline=(64, 82, 78, 255))
    ellipse(d, cfx - 3, cfy - 3, cfx + 3, cfy + 3, fill=GOLD_DARK); P(d, cfx - 1, cfy - 1, GOLD_HI)
    # rivets & warning plate on main unit
    for rx in (hx + 5, hx + 57):
        for ry in (hy + 8, hy + 38):
            P(d, rx, ry, (214, 220, 200, 230)); P(d, rx + 1, ry + 1, (66, 82, 78, 255))
    R(d, hx + 28, hy + 8, hx + 38, hy + 15, GOLD_HI); R(d, hx + 31, hy + 10, hx + 35, hy + 13, INK_SOFT); P(d, hx + 33, hy + 11, GOLD_HI)
    # second smaller unit x=410..456,y=160..198
    sx, sy = 410, 160
    R(d, sx, sy, sx + 48, sy + 38, INK); R(d, sx + 1, sy + 1, sx + 46, sy + 36, (100, 120, 114, 255)); R(d, sx + 1, sy + 1, sx + 46, sy + 3, (164, 178, 162, 255)); R(d, sx + 1, sy + 34, sx + 46, sy + 36, (58, 76, 74, 255))
    for ly in range(sy + 8, sy + 30, 4):
        line(d, sx + 6, ly, sx + 40, ly, (46, 62, 60, 255)); line(d, sx + 6, ly + 1, sx + 40, ly + 1, (148, 162, 148, 255))
    R(d, sx + 6, sy + 6, sx + 42, sy + 7, (152, 166, 150, 255)); R(d, sx + 30, sy + 16, sx + 40, sy + 22, RED); line(d, sx + 32, sy + 19, sx + 38, sy + 19, CREAM)
    # side conduits / pipes
    R(d, hx + 60, hy + 36, hx + 122, hy + 41, INK); R(d, hx + 61, hy + 37, hx + 121, hy + 40, (104, 126, 118, 255)); line(d, hx + 62, hy + 37, hx + 120, hy + 37, (178, 192, 174, 255)); R(d, hx + 80, hy + 34, hx + 85, hy + 37, GOLD_DARK); R(d, hx + 102, hy + 34, hx + 107, hy + 37, RED)
    line(d, hx + 14, hy + 43, hx + 14, 211, (66, 86, 82, 255)); line(d, hx + 16, hy + 43, hx + 16, 211, (136, 154, 140, 255)); R(d, hx + 11, 210, hx + 22, 215, (58, 76, 74, 255)); line(d, hx + 11, 210, hx + 22, 210, (164, 176, 160, 255))
    # rooftop antenna mast near right
    ax = 472
    R(d, ax - 4, 208, ax + 4, 213, (58, 72, 70, 255)); R(d, ax - 1, 144, ax + 1, 209, (76, 94, 92, 255)); line(d, ax - 1, 144, ax - 1, 208, (174, 190, 176, 255))
    for yy0, ww in ((155, 12), (164, 9), (176, 14), (186, 8)):
        R(d, ax - ww, yy0, ax + ww, yy0 + 1, (74, 92, 90, 255)); line(d, ax - ww, yy0, ax + ww, yy0, (172, 186, 172, 255)); P(d, ax - ww, yy0, RED_HI if yy0 == 155 else GOLD_HI)
    ellipse(d, ax - 2, 141, ax + 2, 145, fill=(210, 92, 72, 255)); P(d, ax, 142, (255, 180, 140, 255))

    # ---------- bench + planters + small details
    # bench x=408..484,y=218..240 (teal iron frame + warm wood slats)
    bx, by, bw, bh = 408, 220, 76, 22
    R(d, bx - 2, by + bh - 2, bx + bw + 4, by + bh + 5, alpha(INK, 82))
    for sx0 in (bx + 5, bx + bw - 13):
        R(d, sx0, by + 7, sx0 + 8, by + bh + 2, (38, 62, 62, 255)); R(d, sx0 + 1, by + 8, sx0 + 3, by + bh + 1, (104, 138, 128, 255)); R(d, sx0 - 1, by + bh + 1, sx0 + 9, by + bh + 4, (32, 46, 48, 255))
    # back rest slats
    for i in range(4):
        sy0 = by - 9 + i * 5
        R(d, bx + 2, sy0, bx + bw - 2, sy0 + 3, INK); R(d, bx + 3, sy0 + 1, bx + bw - 3, sy0 + 2, (162, 104, 62, 255)); line(d, bx + 4, sy0 + 1, bx + bw - 5, sy0 + 1, (224, 168, 108, 255)); P(d, bx + 7, sy0 + 1, GOLD_HI); P(d, bx + bw - 8, sy0 + 1, GOLD_HI)
    # seat slats
    for i in range(4):
        sy0 = by + 7 + i * 4
        R(d, bx + 1, sy0, bx + bw - 1, sy0 + 3, INK); R(d, bx + 2, sy0 + 1, bx + bw - 2, sy0 + 2, (176, 116, 70, 255)); line(d, bx + 3, sy0 + 1, bx + bw - 4, sy0 + 1, (232, 178, 116, 255))
    # armrests
    for ax0 in (bx + 1, bx + bw - 12):
        R(d, ax0, by + 4, ax0 + 11, by + 7, (44, 70, 68, 255)); line(d, ax0 + 1, by + 4, ax0 + 10, by + 4, (128, 160, 146, 255))
    # potted plants / planter boxes along bottom left/center-right
    for px, py, sz, sd in ((48, 262, 26, 7), (316, 262, 24, 13)):
        R(d, px - 15, py - 3, px + 15, py + 3, alpha(INK, 74)); potted_plant(d, px, py, size=sz, seed=sd)
    # crate/planter box near bottom-left fence? small watering can and coiled hose on right upper floor near tank? skip
    # small chalk sun-faded floor marking circle near center (painted line)
    ellipse(d, 156, 196, 216, 240, outline=(198, 196, 170, 150)); ellipse(d, 166, 203, 206, 233, outline=(198, 196, 170, 110))
    # terrace drain grate near center right
    R(d, 286, 246, 304, 254, INK); R(d, 287, 247, 303, 253, (108, 118, 112, 255));
    for gx in range(289, 303, 4):
        line(d, gx, 248, gx, 252, (48, 60, 60, 255)); P(d, gx + 1, 249, (172, 182, 166, 255))

    # ---------- bottom parapet & stair door (exit)
    R(d, 0, 272, W - 1, 287, (128, 134, 128, 255)); R(d, 0, 272, W - 1, 274, (190, 192, 178, 255)); line(d, 0, 274, W - 1, 274, (74, 84, 84, 255)); R(d, 0, 279, W - 1, 287, (88, 98, 98, 255)); line(d, 0, 279, W - 1, 279, (54, 66, 68, 255))
    for bx0 in range(0, W, 64):
        if 228 < bx0 + 10 < 286:
            continue
        R(d, bx0 + 3, 277, bx0 + 6, 287, (68, 78, 80, 255)); R(d, bx0 + 57, 277, bx0 + 60, 287, (68, 78, 80, 255)); R(d, bx0 + 5, 282, bx0 + 58, 285, (118, 128, 124, 255))
    # stairwell door frame + steel door
    R(d, 230, 250, 282, 288, (48, 62, 64, 255)); R(d, 232, 252, 280, 288, (92, 110, 110, 255)); R(d, 232, 252, 280, 253, (172, 188, 178, 255)); R(d, 234, 254, 278, 288, (56, 72, 76, 255)); R(d, 238, 256, 273, 288, (74, 98, 102, 255)); d.rectangle([238, 256, 273, 288], outline=(38, 52, 58, 255)); R(d, 238, 256, 273, 257, (152, 174, 170, 255))
    for rx, ry in ((242, 261), (269, 261), (242, 278), (269, 278)):
        R(d, rx, ry, rx + 2, ry + 2, (178, 196, 184, 255)); P(d, rx + 2, ry + 2, (40, 54, 58, 255))
    R(d, 244, 264, 267, 274, (54, 74, 78, 255)); line(d, 245, 264, 266, 264, (132, 154, 150, 255)); R(d, 265, 270, 267, 273, GOLD_HI); P(d, 266, 271, GOLD_DARK)
    _corridor_mat(img, 234, 278, 250, 265, color=(66, 88, 96, 255), gold=(188, 208, 200, 255))
    plaque(img, "楼梯间", 256, 244, size=12, fg=(236, 244, 236, 255), bg=(48, 70, 78, 255), border=GOLD, pad_x=6, pad_y=1)
    return img


# ===========================================================================
SCENES = {
    "corridor": make_corridor,
    "playground": make_playground,
    "basketball": make_basketball,
    "office": make_office,
    "home": make_home,
    "library": make_library,
    "rooftop": make_rooftop,
}


def main() -> None:
    os.makedirs(OUT, exist_ok=True)
    os.makedirs(PREVIEW_DIR, exist_ok=True)
    names = sys.argv[1:] or list(SCENES.keys())
    for name in names:
        fn = SCENES.get(name)
        if fn is None:
            print("unknown scene", name)
            continue
        img = fn().convert("RGB")
        path = os.path.join(OUT, f"{name}.png")
        img.save(path)
        print("scene", name, "->", path, img.size)


if __name__ == "__main__":
    main()
