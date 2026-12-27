#!/usr/bin/env python3
"""《班级王朝》角色美术重制 v3 —— 16×32 行走图 + 48×48 对话头像（原创程序像素绘制，无 AI）。

参考方向（只参考像素表现原则，不复制任何素材）：
  - 16×32 站位角色：头身比更接近经典农场 RPG；眼睛 = 深色上睫毛/轮廓 + 眼白 + 有颜色的虹膜（亮/暗两层），
    不再是「全黑」或「全白」的单色眼睛。
  - 对话头像是 48×48 原生像素：白色巩膜 + 有色虹膜 + 深色瞳孔 + 白色高光 + 深色睫毛线 + 眉毛。
输出：
  public/assets/art/chars/{player,npc-a,npc-b,npc-c}.png  64×128（4 方向 × 4 帧，16×32/帧）
  public/assets/art/portraits/{player,npc-a,npc-b,npc-c}.png  48×48
运行：<python> scripts/art/generate_characters_v3.py
"""
from __future__ import annotations

import math
import os
from PIL import Image, ImageDraw

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.path.join(ROOT, "public", "assets", "art")
PREVIEW = os.path.join(ROOT, ".tmp", "characters_v3_preview.png")

OUTLINE = (38, 29, 32, 255)
SHADOW = (30, 22, 24, 120)
WHITE = (252, 248, 238, 255)

# character palettes -------------------------------------------------------
CHARS = {
    "player": dict(
        style="short", bottom="pants",
        hair=(48, 43, 54, 255), hair_hi=(88, 78, 96, 255), hair_sh=(31, 28, 38, 255),
        skin=(245, 207, 172, 255), skin_sh=(211, 160, 126, 255), blush=(238, 168, 148, 255),
        iris_light=(150, 186, 124, 255), iris=(104, 148, 92, 255), iris_dark=(56, 92, 66, 255),
        lash=(35, 28, 32, 255), sclera=WHITE,
        vest=(48, 112, 80, 255), vest_dark=(30, 74, 55, 255), vest_hi=(86, 154, 110, 255),
        shirt=(248, 245, 234, 255), shirt_sh=(212, 208, 194, 255),
        tie=(232, 194, 102, 255), tie_dark=(166, 124, 54, 255),
        pants=(50, 60, 84, 255), pants_dark=(33, 41, 62, 255),
        shoes=(76, 52, 38, 255), shoes_hi=(116, 80, 56, 255),
    ),
    "npc-a": dict(
        style="long", bottom="skirt",
        hair=(96, 68, 128, 255), hair_hi=(142, 106, 174, 255), hair_sh=(64, 44, 94, 255),
        skin=(247, 210, 178, 255), skin_sh=(215, 168, 138, 255), blush=(242, 168, 162, 255),
        iris_light=(186, 146, 224, 255), iris=(140, 100, 184, 255), iris_dark=(86, 58, 130, 255),
        lash=(38, 28, 38, 255), sclera=WHITE,
        vest=(156, 128, 196, 255), vest_dark=(106, 82, 146, 255), vest_hi=(192, 168, 226, 255),
        shirt=(250, 245, 236, 255), shirt_sh=(216, 206, 192, 255),
        tie=(236, 142, 168, 255), tie_dark=(178, 92, 122, 255),
        ribbon=(228, 112, 146, 255), ribbon_dark=(168, 68, 100, 255), ribbon_hi=(252, 170, 190, 255),
        pants=(78, 58, 98, 255), pants_dark=(52, 38, 70, 255),
        shoes=(74, 48, 64, 255), shoes_hi=(116, 82, 98, 255),
        socks=(244, 236, 226, 255), socks_sh=(204, 190, 180, 255),
    ),
    "npc-b": dict(
        style="brown", bottom="pants",
        hair=(120, 78, 46, 255), hair_hi=(172, 122, 78, 255), hair_sh=(80, 50, 30, 255),
        skin=(238, 198, 156, 255), skin_sh=(202, 154, 116, 255), blush=(230, 154, 126, 255),
        iris_light=(228, 170, 92, 255), iris=(186, 124, 58, 255), iris_dark=(118, 72, 34, 255),
        lash=(40, 28, 24, 255), sclera=WHITE, glasses=(64, 46, 38, 255),
        vest=(198, 138, 72, 255), vest_dark=(148, 96, 44, 255), vest_hi=(232, 178, 110, 255),
        shirt=(250, 244, 230, 255), shirt_sh=(216, 204, 184, 255),
        tie=(178, 106, 58, 255), tie_dark=(120, 68, 36, 255),
        pants=(72, 58, 52, 255), pants_dark=(48, 38, 36, 255),
        shoes=(72, 48, 36, 255), shoes_hi=(116, 78, 54, 255),
    ),
    "npc-c": dict(
        style="bob", bottom="pants",
        hair=(38, 96, 100, 255), hair_hi=(84, 148, 146, 255), hair_sh=(24, 62, 68, 255),
        skin=(245, 208, 176, 255), skin_sh=(211, 164, 132, 255), blush=(238, 166, 146, 255),
        iris_light=(126, 198, 190, 255), iris=(64, 146, 146, 255), iris_dark=(30, 88, 96, 255),
        lash=(30, 30, 34, 255), sclera=WHITE,
        vest=(76, 148, 142, 255), vest_dark=(44, 104, 104, 255), vest_hi=(124, 184, 174, 255),
        shirt=(250, 246, 234, 255), shirt_sh=(214, 208, 192, 255),
        tie=(244, 240, 222, 255), tie_dark=(186, 180, 158, 255),
        band=(234, 188, 98, 255), band_dark=(158, 112, 52, 255), band_hi=(252, 222, 140, 255),
        pants=(46, 62, 80, 255), pants_dark=(30, 44, 58, 255),
        shoes=(62, 48, 44, 255), shoes_hi=(104, 78, 66, 255),
    ),
}


def R(d, x1, y1, x2, y2, col):
    d.rectangle([x1, y1, x2, y2], fill=col)


def P(d, x, y, col):
    d.point((x, y), fill=col)


def outline_rect(d, x1, y1, x2, y2, col=OUTLINE):
    d.rectangle([x1, y1, x2, y2], outline=col)


# ------------------------------------------------------------------ eyes
def eye_front(d, x0, y0, pal, eye_right=False, blink=False, wide=False):
    """2×3 或 2×2 的眼睛：深色上睫毛 + 眼白 + 亮/暗虹膜。"""
    lash = pal["lash"]
    if blink:
        R(d, x0, y0 + 1, x0 + 1, y0 + 1, lash)
        return
    R(d, x0, y0, x0 + 1, y0, lash)                       # 上睫毛/上眼线
    if eye_right:                                         # 右眼：虹膜靠内，眼白靠外
        P(d, x0, y0 + 1, pal["iris_light"]); P(d, x0 + 1, y0 + 1, pal["sclera"])
        P(d, x0, y0 + 2, pal["iris_dark"]); P(d, x0 + 1, y0 + 2, pal["sclera"])
    else:                                                 # 左眼：眼白靠外，虹膜靠内
        P(d, x0, y0 + 1, pal["sclera"]); P(d, x0 + 1, y0 + 1, pal["iris_light"])
        P(d, x0, y0 + 2, pal["sclera"]); P(d, x0 + 1, y0 + 2, pal["iris_dark"])
    if wide:
        P(d, x0, y0 + 3, pal["sclera"])


def eye_side(d, x0, y0, pal, blink=False):
    lash = pal["lash"]
    if blink:
        R(d, x0, y0 + 1, x0 + 1, y0 + 1, lash)
        return
    R(d, x0, y0, x0 + 1, y0, lash)
    P(d, x0, y0 + 1, pal["iris_light"]); P(d, x0 + 1, y0 + 1, pal["sclera"])
    P(d, x0, y0 + 2, pal["iris_dark"]); P(d, x0 + 1, y0 + 2, pal["sclera"])


# ------------------------------------------------------------------ front hair / accessories
def hair_front(d, pal, top, blink=False):
    style = pal["style"]
    h, hi, hs = pal["hair"], pal["hair_hi"], pal["hair_sh"]
    if style == "short":
        R(d, 4, 2 - top, 11, 3 - top, hs)
        R(d, 3, 3 - top, 12, 5 - top, h)
        R(d, 4, 3 - top, 9, 3 - top, hi)
        R(d, 5, 4 - top, 8, 4 - top, hi)
        # 刘海（斜分）
        R(d, 3, 6 - top, 5, 7 - top, h); P(d, 3, 8 - top, h); P(d, 4, 8 - top, hs)
        R(d, 6, 6 - top, 8, 6 - top, h); P(d, 7, 7 - top, h)
        R(d, 9, 6 - top, 11, 8 - top, h); P(d, 11, 9 - top, hs)
        P(d, 6, 5 - top, hi); P(d, 10, 5 - top, hi)
        # 鬓角
        R(d, 3, 8 - top, 4, 10 - top, h); R(d, 11, 8 - top, 12, 10 - top, h)
        P(d, 4, 9 - top, hs); P(d, 12, 9 - top, hs)
    elif style == "long":
        R(d, 3, 1 - top, 12, 3 - top, hs)
        R(d, 3, 2 - top, 12, 5 - top, h)
        R(d, 4, 2 - top, 8, 2 - top, hi); R(d, 5, 3 - top, 7, 3 - top, hi)
        # 刘海（中分偏左）
        R(d, 3, 6 - top, 4, 11 - top, h)
        R(d, 5, 6 - top, 6, 8 - top, h); P(d, 5, 8 - top, hs); P(d, 6, 9 - top, h)
        R(d, 7, 5 - top, 8, 7 - top, h); P(d, 8, 8 - top, hs)
        R(d, 9, 6 - top, 11, 7 - top, h); R(d, 11, 8 - top, 12, 11 - top, h)
        P(d, 6, 5 - top, hi); P(d, 10, 5 - top, hi)
        # 两侧长鬓发
        R(d, 2, 8 - top, 3, 17 - top, h); R(d, 12, 8 - top, 13, 17 - top, h)
        R(d, 2, 12 - top, 2, 17 - top, hs); P(d, 13, 12 - top, hs); P(d, 13, 15 - top, hs)
        P(d, 3, 10 - top, hi); P(d, 12, 10 - top, hi)
        # 发尾
        P(d, 3, 18 - top, h); P(d, 2, 18 - top, hs); P(d, 12, 18 - top, h); P(d, 13, 18 - top, hs)
    elif style == "bob":
        R(d, 3, 1 - top, 12, 2 - top, hs)
        R(d, 2, 2 - top, 13, 5 - top, h)
        R(d, 4, 2 - top, 9, 2 - top, hi); R(d, 5, 3 - top, 8, 3 - top, hi)
        R(d, 3, 6 - top, 4, 13 - top, h); R(d, 11, 6 - top, 12, 13 - top, h)
        R(d, 5, 6 - top, 10, 7 - top, h)                 # 齐刘海
        P(d, 6, 7 - top, hs); P(d, 9, 7 - top, hs)
        R(d, 2, 13 - top, 4, 14 - top, h); R(d, 11, 13 - top, 13, 14 - top, h)
        P(d, 2, 14 - top, hs); P(d, 13, 14 - top, hs)
        P(d, 5, 6 - top, hi); P(d, 10, 6 - top, hi)
        # 内侧发丝
        P(d, 4, 8 - top, hs); P(d, 11, 8 - top, hs)
    elif style == "brown":
        R(d, 4, 2 - top, 12, 3 - top, hs)
        R(d, 3, 3 - top, 12, 5 - top, h)
        R(d, 4, 3 - top, 9, 3 - top, hi); R(d, 5, 4 - top, 7, 4 - top, hi)
        # 偏分刘海
        R(d, 3, 6 - top, 4, 8 - top, h); P(d, 3, 9 - top, hs)
        R(d, 5, 5 - top, 8, 7 - top, h); P(d, 8, 8 - top, hs); P(d, 6, 5 - top, hi)
        R(d, 9, 5 - top, 11, 7 - top, h); R(d, 11, 8 - top, 12, 10 - top, h)
        P(d, 4, 9 - top, hs); P(d, 9, 6 - top, hi)
        # 小呆毛
        P(d, 9, 1 - top, h); P(d, 10, 1 - top, h); P(d, 10, 2 - top, hi); P(d, 11, 2 - top, h)


def accessories_front(d, pal, top, char_id):
    if char_id == "npc-b":
        # 细框暖棕眼镜（1px 镜框，不遮住眼睛本身）
        g = (104, 72, 50, 255)
        for (x1, x2) in ((4, 7), (8, 11)):
            R(d, x1, 9 - top, x2, 9 - top, g)             # 上框
            R(d, x1, 13 - top, x2, 13 - top, g)           # 下框
            R(d, x1, 10 - top, x1, 12 - top, g)           # 外侧
            R(d, x2, 10 - top, x2, 12 - top, g)           # 内侧
        P(d, 7, 13 - top, g); P(d, 8, 13 - top, g)        # 鼻梁
        R(d, 2, 10 - top, 3, 10 - top, g); R(d, 12, 10 - top, 13, 10 - top, g)  # 镜腿
    elif char_id == "npc-a":
        # 侧边蝴蝶结
        r, rd, rh = pal["ribbon"], pal["ribbon_dark"], pal["ribbon_hi"]
        R(d, 11, 5 - top, 14, 6 - top, r); R(d, 11, 5 - top, 12, 5 - top, rh)
        R(d, 11, 7 - top, 14, 8 - top, r); P(d, 12, 7 - top, rd); P(d, 13, 8 - top, rd)
        R(d, 12, 6 - top, 13, 6 - top, rh); P(d, 11, 7 - top, rd)
        P(d, 15, 6 - top, rd); P(d, 15, 7 - top, rd)
    elif char_id == "npc-c":
        # 金色头箍
        b, bd, bh = pal["band"], pal["band_dark"], pal["band_hi"]
        R(d, 3, 4 - top, 12, 4 - top, b); R(d, 2, 5 - top, 13, 5 - top, b)
        R(d, 4, 4 - top, 8, 4 - top, bh); P(d, 11, 4 - top, bh)
        P(d, 2, 5 - top, bd); P(d, 13, 5 - top, bd); P(d, 10, 5 - top, bh)
        # 小发结
        R(d, 12, 6 - top, 13, 7 - top, b); P(d, 13, 6 - top, bh); P(d, 12, 8 - top, bd)


# ------------------------------------------------------------------ front / back body
def draw_legs_front(d, pal, frame, top, shoes_front=True):
    up = top
    h, hs = pal["hair"], pal["hair_sh"]
    if pal["bottom"] == "skirt":
        # 袜子腿（白袜 + 深色鞋）
        lb = 30 - (1 if frame == 3 else 0)
        rb = 30 - (1 if frame == 1 else 0)
        for (x1, x2, bottom) in ((5, 7, lb), (10, 12, rb)):
            pass
        # 两条腿在裙摆下露出
        for (x1, x2, bottom) in ((4, 6, lb), (9, 11, rb)):
            R(d, x1, 27 - up, x2, bottom - 1, pal["socks"])
            R(d, x1, 27 - up, x1, bottom - 1, pal["socks_sh"])
            d.rectangle([x1 - 1, bottom, x2 + 1, bottom + 1], fill=pal["shoes"], outline=OUTLINE)
            P(d, x1, bottom, pal["shoes_hi"])
        return
    lb = 30 - (1 if frame == 3 else 0)
    rb = 30 - (1 if frame == 1 else 0)
    for (x1, x2, bottom) in ((4, 6, lb), (9, 11, rb)):
        leg_top = 23 - up
        d.rectangle([x1 - 1, leg_top, x2 + 1, bottom], fill=OUTLINE)
        R(d, x1, leg_top, x2, bottom, pal["pants"])
        R(d, x1, leg_top + 3, x2, leg_top + 4, pal["pants_dark"])
        R(d, x1, leg_top, x1, bottom, pal["pants_dark"])
        # 鞋
        R(d, x1 - 1, bottom, x2 + 1, bottom + 1, pal["shoes"])
        outline_rect(d, x1 - 1, bottom, x2 + 1, bottom + 1)
        P(d, x1, bottom, pal["shoes_hi"]); P(d, x1 + 1, bottom, pal["shoes_hi"])
        P(d, x2 + 1, bottom + 1, pal["shoes_hi"])


def draw_torso_front(d, pal, frame, top, char_id):
    up = top
    vest, vd, vh = pal["vest"], pal["vest_dark"], pal["vest_hi"]
    shirt, shirt_sh = pal["shirt"], pal["shirt_sh"]
    # 手臂（袖子 + 手）
    swing = -1 if frame == 1 else (1 if frame == 3 else 0)
    for side, ax in ((0, 1), (1, 12)):
        dy = swing if side == 0 else -swing
        R(d, ax, 18 - up, ax + 2, 22 - up, vest)
        R(d, ax, 18 - up, ax, 22 - up, vd)
        P(d, ax + 1, 18 - up, vh)
        # 袖口与手
        R(d, ax, 23 - up + dy, ax + 2, 24 - up + dy, shirt)
        R(d, ax, 25 - up + dy, ax + 2, 26 - up + dy, pal["skin"])
        outline_rect(d, ax, 23 - up + dy, ax + 2, 26 - up + dy)
        P(d, ax + 1, 25 - up + dy, pal["skin_sh"])
    # 躯干外轮廓
    R(d, 3, 16 - up, 12, 24 - up, OUTLINE)
    R(d, 4, 16 - up, 11, 23 - up, vest)
    # 明暗
    R(d, 4, 17 - up, 4, 23 - up, vd)
    R(d, 6, 20 - up, 6, 23 - up, vh)
    R(d, 9, 21 - up, 9, 23 - up, vh)
    R(d, 4, 23 - up, 11, 23 - up, vd)
    R(d, 5, 22 - up, 7, 23 - up, vh)
    # 衬衫 / 领口 / 领带
    R(d, 6, 16 - up, 9, 17 - up, shirt)
    R(d, 7, 17 - up, 8, 20 - up, shirt)
    R(d, 6, 17 - up, 6, 18 - up, shirt_sh); R(d, 9, 17 - up, 9, 18 - up, shirt_sh)
    R(d, 7, 18 - up, 8, 20 - up, pal["tie"])
    P(d, 7, 18 - up, pal["tie_dark"]); P(d, 8, 20 - up, pal["tie_dark"])
    # 领子
    P(d, 6, 16 - up, pal["shirt_sh"]); P(d, 9, 16 - up, pal["shirt_sh"])
    # 纽扣
    P(d, 9, 21 - up, pal["tie"]); P(d, 9, 23 - up, pal["tie"])
    if char_id == "npc-a":
        # 领口粉色蝴蝶结
        r, rd, rh = pal["ribbon"], pal["ribbon_dark"], pal["ribbon_hi"]
        R(d, 6, 18 - up, 7, 19 - up, r); R(d, 8, 18 - up, 9, 19 - up, r)
        P(d, 7, 19 - up, rh); P(d, 8, 19 - up, rh); P(d, 8, 20 - up, rd); P(d, 7, 20 - up, rd)
        P(d, 8, 19 - up, rd)
    if char_id == "npc-c":
        # 领口的白/金小领结
        R(d, 6, 18 - up, 6, 19 - up, pal["tie"]); R(d, 9, 18 - up, 9, 19 - up, pal["tie"])
        P(d, 7, 19 - up, pal["tie_dark"]); P(d, 8, 19 - up, pal["tie_dark"])
    # 裙摆（A）
    if char_id == "npc-a":
        # 覆盖到 y=28
        R(d, 3, 24 - up, 12, 28 - up, OUTLINE)
        R(d, 3, 24 - up, 12, 27 - up, pal["pants"])
        R(d, 2, 26 - up, 13, 28 - up, pal["pants"])
        P(d, 2, 28 - up, OUTLINE); P(d, 13, 28 - up, OUTLINE)
        R(d, 5, 25 - up, 5, 27 - up, pal["pants_dark"])
        R(d, 8, 25 - up, 8, 27 - up, pal["pants_dark"])
        R(d, 11, 25 - up, 11, 27 - up, pal["pants_dark"])
        R(d, 6, 24 - up, 6, 27 - up, pal["vest_hi"]); P(d, 10, 24 - up, pal["pants_dark"])


def draw_head_front(d, pal, frame, top, char_id):
    up = top
    blink = frame == 2
    skin, sh = pal["skin"], pal["skin_sh"]
    # 耳朵
    R(d, 2, 10 - up, 3, 11 - up, skin); P(d, 2, 11 - up, sh)
    R(d, 12, 10 - up, 13, 11 - up, skin); P(d, 13, 11 - up, sh)
    # 脖子
    R(d, 7, 15 - up, 8, 16 - up, sh)
    # 头轮廓与脸
    R(d, 3, 4 - up, 12, 15 - up, OUTLINE)
    R(d, 4, 5 - up, 11, 14 - up, skin)
    R(d, 5, 15 - up, 10, 15 - up, skin)
    # 下巴
    P(d, 4, 15 - up, OUTLINE); P(d, 11, 15 - up, OUTLINE)
    R(d, 6, 15 - up, 9, 15 - up, skin)
    # 腮红
    P(d, 4, 12 - up, pal["blush"]); P(d, 11, 12 - up, pal["blush"])
    P(d, 4, 13 - up, pal["blush"]); P(d, 11, 13 - up, pal["blush"])
    # 眼睛
    if blink:
        eye_front(d, 5, 10 - up, pal, False, True)
        eye_front(d, 9, 10 - up, pal, True, True)
    else:
        eye_front(d, 5, 10 - up, pal, False, False)
        eye_front(d, 9, 10 - up, pal, True, False)
    # 眉毛（柔和细眉）
    P(d, 5, 8 - up, pal["hair_sh"]); P(d, 6, 8 - up, pal["hair_sh"])
    P(d, 9, 8 - up, pal["hair_sh"]); P(d, 10, 8 - up, pal["hair_sh"])
    # 鼻子与嘴
    P(d, 8, 13 - up, sh)
    R(d, 7, 14 - up, 8, 14 - up, (178, 104, 104, 255) if char_id != "npc-c" else (166, 100, 106, 255))
    P(d, 6, 14 - up, pal["blush"]); P(d, 9, 14 - up, pal["blush"])
    # 头发与饰品
    hair_front(d, pal, up, blink)
    accessories_front(d, pal, up, char_id)


def draw_front(pal, frame, char_id):
    img = Image.new("RGBA", (16, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    up = 1 if frame in (1, 3) else 0
    # 长发的后层（在身体后面）
    if pal["style"] == "long":
        R(d, 1, 8 - up, 3, 19 - up, pal["hair_sh"]); R(d, 12, 8 - up, 14, 19 - up, pal["hair_sh"])
        R(d, 2, 18 - up, 13, 20 - up, pal["hair_sh"])
        P(d, 1, 19 - up, pal["hair"]); P(d, 14, 19 - up, pal["hair"])
    draw_legs_front(d, pal, frame, up)
    draw_torso_front(d, pal, frame, up, char_id)
    draw_head_front(d, pal, frame, up, char_id)
    return img


# ------------------------------------------------------------------ back view
def draw_back(pal, frame, char_id):
    img = Image.new("RGBA", (16, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    up = 1 if frame in (1, 3) else 0
    h, hi, hs = pal["hair"], pal["hair_hi"], pal["hair_sh"]
    # legs/shoes from back (same mechanics)
    draw_legs_back(d, pal, frame, up)
    # arms
    swing = -1 if frame == 1 else (1 if frame == 3 else 0)
    for side, ax in ((0, 1), (1, 12)):
        dy = swing if side == 0 else -swing
        R(d, ax, 18 - up, ax + 2, 22 - up, pal["vest"])
        R(d, ax + 1, 18 - up, ax + 2, 22 - up, pal["vest_dark"])
        R(d, ax, 23 - up + dy, ax + 2, 24 - up + dy, pal["shirt"])
        R(d, ax, 25 - up + dy, ax + 2, 26 - up + dy, pal["skin"])
        outline_rect(d, ax, 23 - up + dy, ax + 2, 26 - up + dy)
    # torso back
    R(d, 3, 16 - up, 12, 24 - up, OUTLINE)
    R(d, 4, 16 - up, 11, 23 - up, pal["vest"])
    R(d, 4, 17 - up, 4, 23 - up, pal["vest_dark"])
    R(d, 11, 17 - up, 11, 23 - up, pal["vest_dark"])
    R(d, 7, 18 - up, 8, 23 - up, pal["vest_hi"])
    R(d, 6, 16 - up, 9, 17 - up, pal["shirt"])
    R(d, 4, 23 - up, 11, 23 - up, pal["vest_dark"])
    if char_id == "npc-a":
        R(d, 3, 24 - up, 12, 28 - up, pal["pants"])
        R(d, 2, 26 - up, 13, 28 - up, pal["pants"])
        R(d, 5, 25 - up, 5, 27 - up, pal["pants_dark"]); R(d, 8, 25 - up, 8, 27 - up, pal["pants_dark"]); R(d, 11, 25 - up, 11, 27 - up, pal["pants_dark"])
        R(d, 3, 24 - up, 3, 28 - up, OUTLINE); R(d, 12, 24 - up, 12, 28 - up, OUTLINE)
    # neck
    R(d, 7, 15 - up, 8, 17 - up, pal["skin_sh"])
    # ears
    R(d, 2, 10 - up, 3, 11 - up, pal["skin"]); R(d, 12, 10 - up, 13, 11 - up, pal["skin"])
    # head back: hair covers everything
    R(d, 3, 3 - up, 12, 15 - up, h)
    outline_rect(d, 3, 3 - up, 12, 15 - up)
    R(d, 5, 4 - up, 10, 5 - up, hi)
    R(d, 4, 5 - up, 6, 5 - up, hi)
    # nape shading
    R(d, 6, 14 - up, 9, 15 - up, hs)
    if pal["style"] == "short":
        P(d, 5, 2 - up, h); P(d, 10, 2 - up, h)
        R(d, 4, 12 - up, 11, 14 - up, h)
        P(d, 6, 15 - up, hs); P(d, 9, 15 - up, hs)
    elif pal["style"] == "long":
        R(d, 2, 6 - up, 13, 18 - up, h)
        R(d, 1, 9 - up, 3, 19 - up, h); R(d, 12, 9 - up, 14, 19 - up, h)
        R(d, 2, 15 - up, 4, 20 - up, hs); R(d, 11, 15 - up, 13, 20 - up, hs)
        R(d, 6, 6 - up, 8, 16 - up, hi)
        P(d, 4, 8 - up, hi); P(d, 11, 8 - up, hi); P(d, 13, 13 - up, hi)
        P(d, 2, 20 - up, h); P(d, 13, 20 - up, h)
        # 背后的蝴蝶结
        r, rd, rh = pal["ribbon"], pal["ribbon_dark"], pal["ribbon_hi"]
        R(d, 10, 6 - up, 14, 7 - up, r); R(d, 10, 8 - up, 14, 9 - up, r)
        R(d, 11, 7 - up, 13, 8 - up, rh); P(d, 13, 9 - up, rd); P(d, 10, 7 - up, rd)
        P(d, 15, 7 - up, rd); P(d, 15, 8 - up, rd)
    elif pal["style"] == "bob":
        R(d, 2, 6 - up, 13, 13 - up, h)
        R(d, 1, 11 - up, 3, 14 - up, h); R(d, 12, 11 - up, 14, 14 - up, h)
        R(d, 4, 6 - up, 6, 6 - up, hi); R(d, 9, 8 - up, 11, 9 - up, hi)
        R(d, 5, 13 - up, 10, 14 - up, hs)
        P(d, 1, 14 - up, hi); P(d, 14, 14 - up, hs)
        # 头箍在背面也可见
        b, bd, bh = pal["band"], pal["band_dark"], pal["band_hi"]
        R(d, 2, 4 - up, 13, 5 - up, b)
        R(d, 3, 4 - up, 8, 4 - up, bh); P(d, 11, 5 - up, bd)
        R(d, 12, 6 - up, 13, 7 - up, b); P(d, 13, 6 - up, bh)
    elif pal["style"] == "brown":
        R(d, 3, 6 - up, 12, 12 - up, h)
        R(d, 4, 12 - up, 5, 13 - up, hs); R(d, 10, 12 - up, 11, 13 - up, hs)
        R(d, 7, 7 - up, 9, 8 - up, hi)
        P(d, 9, 1 - up, h); P(d, 10, 1 - up, h); P(d, 10, 2 - up, hi); P(d, 11, 2 - up, h)
        P(d, 4, 4 - up, hi)
    return img


def draw_legs_back(d, pal, frame, top):
    up = top
    if pal["bottom"] == "skirt":
        lb = 30 - (1 if frame == 3 else 0); rb = 30 - (1 if frame == 1 else 0)
        for (x1, x2, bottom) in ((4, 6, lb), (9, 11, rb)):
            R(d, x1, 27 - up, x2, bottom - 1, pal["socks"]); R(d, x1, 27 - up, x1, bottom - 1, pal["socks_sh"])
            d.rectangle([x1 - 1, bottom, x2 + 1, bottom + 1], fill=pal["shoes"], outline=OUTLINE)
            P(d, x1 + 1, bottom, pal["shoes_hi"])
        return
    lb = 30 - (1 if frame == 3 else 0); rb = 30 - (1 if frame == 1 else 0)
    for (x1, x2, bottom) in ((4, 6, lb), (9, 11, rb)):
        leg_top = 23 - up
        d.rectangle([x1 - 1, leg_top, x2 + 1, bottom], fill=OUTLINE)
        R(d, x1, leg_top, x2, bottom, pal["pants"])
        R(d, x1, leg_top + 3, x2, leg_top + 4, pal["pants_dark"])
        R(d, x2, leg_top, x2, bottom, pal["pants_dark"])
        R(d, x1 - 1, bottom, x2 + 1, bottom + 1, pal["shoes"])
        outline_rect(d, x1 - 1, bottom, x2 + 1, bottom + 1)
        P(d, x1 + 1, bottom, pal["shoes_hi"])


# ------------------------------------------------------------------ side view (draw facing right, mirror for left)
def draw_side(pal, frame, char_id):
    img = Image.new("RGBA", (16, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    up = 1 if frame in (1, 3) else 0
    blink = frame == 2
    h, hi, hs = pal["hair"], pal["hair_hi"], pal["hair_sh"]
    skin, sh = pal["skin"], pal["skin_sh"]
    # long hair behind
    if pal["style"] == "long":
        R(d, 2, 8 - up, 5, 19 - up, hs); R(d, 1, 11 - up, 3, 19 - up, h)
        P(d, 1, 20 - up, h)
    # legs (side)
    if pal["bottom"] == "skirt":
        # socks below skirt; front/back legs
        for x1, x2, bottom in ((5, 7, 30 - (1 if frame == 3 else 0)), (8, 10, 30 - (1 if frame == 1 else 0))):
            R(d, x1, 27 - up, x2, bottom - 1, pal["socks"]); R(d, x1, 27 - up, x1, bottom - 1, pal["socks_sh"])
            R(d, x1, bottom, x2 + 1, bottom + 1, pal["shoes"]); outline_rect(d, x1, bottom, x2 + 1, bottom + 1)
            P(d, x2, bottom, pal["shoes_hi"])
    else:
        for x1, x2, bottom in ((5, 7, 30 - (1 if frame == 3 else 0)), (8, 10, 30 - (1 if frame == 1 else 0))):
            leg_top = 23 - up
            d.rectangle([x1 - 1, leg_top, x2 + 1, bottom], fill=OUTLINE)
            R(d, x1, leg_top, x2, bottom, pal["pants"])
            R(d, x1, leg_top + 3, x2, leg_top + 4, pal["pants_dark"])
            R(d, x1, leg_top, x1, bottom, pal["pants_dark"])
            R(d, x1 - 1, bottom, x2 + 2, bottom + 1, pal["shoes"]); outline_rect(d, x1 - 1, bottom, x2 + 2, bottom + 1)
            P(d, x1 + 1, bottom, pal["shoes_hi"]); P(d, x2, bottom, pal["shoes_hi"])
    # back arm (far side, mostly hidden)
    # torso
    R(d, 4, 16 - up, 12, 24 - up, OUTLINE)
    R(d, 5, 16 - up, 11, 23 - up, pal["vest"])
    R(d, 5, 17 - up, 5, 23 - up, pal["vest_dark"])
    R(d, 9, 19 - up, 10, 22 - up, pal["vest_hi"])
    R(d, 5, 23 - up, 11, 23 - up, pal["vest_dark"])
    # shirt/tie front strip on the right
    R(d, 10, 16 - up, 11, 20 - up, pal["shirt"])
    R(d, 11, 18 - up, 11, 20 - up, pal["tie"])
    P(d, 10, 16 - up, pal["shirt_sh"]); P(d, 11, 21 - up, pal["tie_dark"])
    if char_id == "npc-a":
        # skirt side
        R(d, 4, 24 - up, 12, 28 - up, OUTLINE); R(d, 4, 24 - up, 11, 27 - up, pal["pants"])
        R(d, 3, 26 - up, 12, 28 - up, pal["pants"]); P(d, 3, 28 - up, OUTLINE); P(d, 12, 28 - up, OUTLINE)
        R(d, 7, 25 - up, 7, 27 - up, pal["pants_dark"]); R(d, 10, 25 - up, 10, 27 - up, pal["pants_dark"])
    # neck
    R(d, 8, 15 - up, 9, 17 - up, sh)
    # near arm (visible)
    swing = -1 if frame == 1 else (1 if frame == 3 else 0)
    ax = 8
    R(d, ax, 18 - up, ax + 3, 22 - up, pal["vest"])
    R(d, ax + 3, 18 - up, ax + 3, 22 - up, pal["vest_dark"])
    P(d, ax + 1, 18 - up, pal["vest_hi"])
    R(d, ax + 1, 23 - up + swing, ax + 3, 24 - up + swing, pal["shirt"])
    R(d, ax + 1, 25 - up + swing, ax + 3, 26 - up + swing, skin)
    outline_rect(d, ax + 1, 23 - up + swing, ax + 3, 26 - up + swing)
    P(d, ax + 2, 25 - up + swing, sh)
    # head (profile)
    R(d, 4, 4 - up, 12, 15 - up, OUTLINE)
    R(d, 5, 5 - up, 11, 14 - up, skin)
    R(d, 12, 11 - up, 13, 12 - up, skin); P(d, 13, 12 - up, sh)      # nose
    P(d, 4, 15 - up, OUTLINE); P(d, 11, 15 - up, OUTLINE)
    R(d, 6, 15 - up, 10, 15 - up, skin)
    # ear
    R(d, 6, 11 - up, 7, 12 - up, skin); P(d, 6, 12 - up, sh)
    # eye (one visible, right eye pattern)
    eye_side(d, 9, 10 - up, pal, blink)
    # brow
    P(d, 9, 8 - up, hs); P(d, 10, 8 - up, hs)
    # blush / mouth
    P(d, 8, 13 - up, pal["blush"]); P(d, 11, 14 - up, (178, 104, 104, 255))
    # hair side
    if pal["style"] == "short":
        R(d, 4, 2 - up, 12, 3 - up, hs); R(d, 3, 3 - up, 12, 6 - up, h)
        R(d, 5, 3 - up, 9, 3 - up, hi); R(d, 3, 6 - up, 8, 9 - up, h)
        P(d, 3, 9 - up, hs); P(d, 4, 10 - up, h)
        R(d, 9, 5 - up, 12, 7 - up, h); P(d, 12, 8 - up, h); P(d, 8, 6 - up, hi)
    elif pal["style"] == "long":
        R(d, 3, 1 - up, 12, 3 - up, hs); R(d, 2, 2 - up, 12, 6 - up, h)
        R(d, 4, 2 - up, 8, 2 - up, hi); R(d, 2, 6 - up, 6, 12 - up, h)
        R(d, 1, 10 - up, 4, 18 - up, h); R(d, 2, 15 - up, 4, 19 - up, hs)
        R(d, 8, 5 - up, 12, 7 - up, h); P(d, 12, 8 - up, h); P(d, 10, 4 - up, hi)
        # ribbon near back
        r, rd, rh = pal["ribbon"], pal["ribbon_dark"], pal["ribbon_hi"]
        R(d, 3, 7 - up, 6, 8 - up, r); R(d, 4, 9 - up, 7, 10 - up, r)
        R(d, 4, 8 - up, 6, 9 - up, rh); P(d, 6, 10 - up, rd); P(d, 2, 8 - up, rd); P(d, 2, 9 - up, rd)
    elif pal["style"] == "bob":
        R(d, 3, 1 - up, 12, 2 - up, hs); R(d, 2, 2 - up, 12, 6 - up, h)
        R(d, 4, 2 - up, 8, 2 - up, hi); R(d, 2, 6 - up, 6, 13 - up, h)
        R(d, 8, 5 - up, 12, 8 - up, h); P(d, 12, 9 - up, hs); P(d, 9, 4 - up, hi)
        R(d, 2, 13 - up, 6, 14 - up, h); P(d, 2, 14 - up, hi); P(d, 6, 14 - up, hs)
        b, bd, bh = pal["band"], pal["band_dark"], pal["band_hi"]
        R(d, 3, 4 - up, 12, 4 - up, b); P(d, 4, 4 - up, bh); P(d, 8, 4 - up, bh); P(d, 12, 5 - up, bd)
    elif pal["style"] == "brown":
        R(d, 4, 2 - up, 12, 3 - up, hs); R(d, 3, 3 - up, 12, 6 - up, h)
        R(d, 4, 3 - up, 8, 3 - up, hi); R(d, 3, 6 - up, 8, 9 - up, h)
        R(d, 9, 5 - up, 12, 7 - up, h); P(d, 9, 4 - up, hi); P(d, 3, 9 - up, hs)
        P(d, 9, 1 - up, h); P(d, 10, 1 - up, h); P(d, 10, 2 - up, hi); P(d, 11, 2 - up, h)
    if char_id == "npc-b":
        # 侧面细框眼镜：上/下框 + 镜腿，不遮住眼睛
        g = (104, 72, 50, 255)
        R(d, 8, 9 - up, 11, 9 - up, g)
        R(d, 8, 13 - up, 11, 13 - up, g)
        P(d, 8, 10 - up, g); P(d, 8, 11 - up, g); P(d, 8, 12 - up, g)
        P(d, 11, 10 - up, g); P(d, 11, 11 - up, g); P(d, 11, 12 - up, g)
        R(d, 5, 10 - up, 7, 10 - up, g)
    if char_id == "npc-c":
        b, bd, bh = pal["band"], pal["band_dark"], pal["band_hi"]
        R(d, 3, 4 - up, 12, 4 - up, b); P(d, 4, 4 - up, bh); P(d, 8, 4 - up, bh); P(d, 12, 5 - up, bd)
    return img


# ------------------------------------------------------------------ sitting sheets helper
def make_sheet(char_id):
    pal = CHARS[char_id]
    sheet = Image.new("RGBA", (64, 128), (0, 0, 0, 0))
    rows = ["down", "left", "right", "up"]
    for r, direction in enumerate(rows):
        for frame in range(4):
            if direction == "down":
                cell = draw_front(pal, frame, char_id)
            elif direction == "up":
                cell = draw_back(pal, frame, char_id)
            else:
                cell = draw_side(pal, frame, char_id)
                if direction == "left":
                    cell = cell.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
            sheet.alpha_composite(cell, (frame * 16, r * 32))
    return sheet


# ------------------------------------------------------------------ portraits 48×48
def draw_portrait(char_id, pal):
    """48×48 原生像素质感头像：大眼 = 眼白 + 彩色虹膜 + 深瞳孔 + 高光 + 睫毛。"""
    img = Image.new("RGBA", (48, 48), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    h, hi, hs = pal["hair"], pal["hair_hi"], pal["hair_sh"]
    skin, sh, blush = pal["skin"], pal["skin_sh"], pal["blush"]

    # shoulders / clothing silhouette (behind face)
    cloth = pal["vest"]; cloth_d = pal["vest_dark"]; cloth_h = pal["vest_hi"]
    # hair back for long/bob
    if pal["style"] in ("long", "bob"):
        R(d, 8, 8, 39, 38 if pal["style"] == "long" else 32, hs)
        if pal["style"] == "long":
            R(d, 4, 16, 11, 44, hs); R(d, 36, 16, 43, 44, hs)
        else:
            R(d, 5, 18, 11, 36, hs); R(d, 36, 18, 42, 36, hs)

    # body: neck + shoulders + shirt collar + vest
    R(d, 17, 34, 30, 41, sh)
    R(d, 12, 39, 35, 47, OUTLINE)
    R(d, 13, 40, 34, 47, cloth)
    # shoulders highlight/shadow
    R(d, 13, 40, 16, 46, cloth_d); R(d, 31, 40, 34, 46, cloth_d)
    R(d, 14, 40, 18, 41, cloth_h); P(d, 30, 40, cloth_h); P(d, 27, 43, cloth_h)
    # white shirt V & tie
    d.polygon([(19, 39), (28, 39), (24, 47), (23, 47)], fill=pal["shirt"])
    R(d, 22, 41, 25, 47, pal["tie"]); P(d, 23, 41, pal["tie_dark"]); P(d, 24, 46, pal["tie_dark"])
    R(d, 18, 39, 20, 42, pal["shirt_sh"]); R(d, 27, 39, 29, 42, pal["shirt_sh"])
    if char_id == "npc-a":
        # ribbon at collar
        r, rd, rh = pal["ribbon"], pal["ribbon_dark"], pal["ribbon_hi"]
        d.polygon([(20, 40), (24, 42), (20, 44)], fill=r); d.polygon([(27, 40), (23, 42), (27, 44)], fill=r)
        R(d, 23, 41, 24, 43, rh); P(d, 20, 44, rd); P(d, 27, 44, rd)

    # face (rounded rectangle silhouette)
    R(d, 12, 12, 35, 36, OUTLINE)
    R(d, 13, 11, 34, 35, skin)
    R(d, 14, 8, 33, 11, skin)              # forehead
    # soften corners (remove outline corners)
    for (x, y) in ((12, 12), (35, 12), (12, 36), (35, 36)):
        img.putpixel((x, y), (0, 0, 0, 0))
    R(d, 15, 36, 32, 37, skin)
    R(d, 18, 37, 29, 38, skin)
    R(d, 18, 38, 29, 38, sh)
    # ears
    R(d, 10, 22, 12, 28, skin); R(d, 35, 22, 37, 28, skin)
    P(d, 11, 24, sh); P(d, 36, 24, sh); P(d, 11, 26, blush); P(d, 36, 26, blush)
    # cheeks blush
    R(d, 14, 28, 17, 29, blush); R(d, 30, 28, 33, 29, blush)
    P(d, 15, 27, blush); P(d, 32, 27, blush)
    # small nose
    R(d, 23, 28, 24, 30, sh); P(d, 25, 30, sh)
    # mouth
    R(d, 21, 32, 27, 32, (176, 102, 106, 255))
    P(d, 21, 31, (214, 140, 132, 255)); P(d, 27, 31, (214, 140, 132, 255))
    R(d, 22, 33, 26, 33, (218, 144, 134, 255))

    # --- big eyes (sclera, iris, pupil, highlight, lashes)
    lash = pal["lash"]
    scl = pal["sclera"]
    ir_l, ir, ir_d = pal["iris_light"], pal["iris"], pal["iris_dark"]
    # left eye (viewer left): sclera oval x14..22, y21..29
    d.ellipse([14, 21, 22, 29], fill=scl)
    d.ellipse([15, 22, 21, 28], fill=(246, 241, 230, 255))
    # iris: colored, slightly toward center
    R(d, 17, 22, 20, 22, ir_l)
    R(d, 16, 23, 21, 24, ir_l)
    R(d, 16, 25, 21, 27, ir)
    R(d, 17, 28, 20, 28, ir_d)
    R(d, 17, 23, 20, 26, ir)
    # pupil
    R(d, 18, 23, 19, 27, lash)
    P(d, 18, 25, (110, 76, 76, 255)); P(d, 19, 25, (110, 76, 76, 255))
    # highlight (top-left) and tiny lower-right reflection
    R(d, 17, 23, 17, 24, WHITE); P(d, 18, 23, WHITE)
    P(d, 20, 27, (238, 230, 210, 255))
    # upper lash + outer corner
    R(d, 14, 20, 22, 21, lash); P(d, 13, 21, lash); P(d, 14, 22, lash); P(d, 21, 21, lash)
    P(d, 23, 20, lash)
    # lower lid subtle
    P(d, 15, 29, (148, 108, 92, 255)); P(d, 16, 30, (148, 108, 92, 255)); P(d, 21, 30, (148, 108, 92, 255)); P(d, 22, 29, (148, 108, 92, 255))
    # right eye: mirror around x=24 (x' = 48 - x)
    d.ellipse([26, 21, 34, 29], fill=scl)
    d.ellipse([27, 22, 33, 28], fill=(246, 241, 230, 255))
    R(d, 28, 22, 31, 22, ir_l)
    R(d, 27, 23, 32, 24, ir_l)
    R(d, 27, 25, 32, 27, ir)
    R(d, 28, 28, 31, 28, ir_d)
    R(d, 28, 23, 31, 26, ir)
    R(d, 29, 23, 30, 27, lash)
    P(d, 29, 25, (110, 76, 76, 255)); P(d, 30, 25, (110, 76, 76, 255))
    # highlight on viewer-left side of right eye (top-left of iris)
    R(d, 28, 23, 28, 24, WHITE); P(d, 29, 23, WHITE)
    P(d, 31, 27, (238, 230, 210, 255))
    # upper lash right
    R(d, 26, 20, 34, 21, lash); P(d, 35, 21, lash); P(d, 34, 22, lash); P(d, 27, 21, lash)
    P(d, 25, 20, lash)
    P(d, 27, 29, (148, 108, 92, 255)); P(d, 28, 30, (148, 108, 92, 255)); P(d, 32, 30, (148, 108, 92, 255)); P(d, 33, 29, (148, 108, 92, 255))

    # eyebrows
    brow = pal["hair_sh"]
    for x in range(15, 22):
        y = 17 if 16 <= x <= 20 else 18
        P(d, x, y, brow)
    for x in range(27, 34):
        y = 17 if 28 <= x <= 32 else 18
        P(d, x, y, brow)

    # hair front
    if pal["style"] == "short":
        # top volume + side part
        R(d, 11, 9, 36, 12, h); R(d, 9, 12, 38, 18, h)
        R(d, 11, 7, 30, 9, h); R(d, 13, 6, 27, 8, hs)
        d.polygon([(12, 9), (27, 6), (30, 9), (26, 13), (22, 15), (18, 13), (15, 14), (12, 19)], fill=h)
        R(d, 13, 10, 24, 11, hi); R(d, 15, 8, 22, 8, hi)
        # fringe strands
        d.polygon([(17, 12), (20, 12), (19, 19), (16, 20)], fill=h)
        d.polygon([(22, 12), (25, 12), (27, 18), (24, 19)], fill=h)
        d.polygon([(28, 11), (33, 11), (33, 22), (29, 20)], fill=h)
        R(d, 11, 19, 12, 24, h); R(d, 35, 19, 36, 24, h)
        P(d, 16, 15, hs); P(d, 26, 15, hs); P(d, 33, 18, hi); P(d, 19, 10, hi)
    elif pal["style"] == "long":
        R(d, 10, 8, 37, 12, h); R(d, 8, 12, 39, 20, h)
        R(d, 11, 6, 33, 9, h); R(d, 14, 5, 28, 7, hi)
        # side locks framing face (long)
        R(d, 7, 14, 12, 40, h); R(d, 36, 14, 41, 40, h)
        R(d, 8, 20, 11, 40, hs); R(d, 37, 20, 40, 40, hs)
        R(d, 9, 16, 11, 27, h); R(d, 37, 16, 39, 27, h)
        # parted fringe
        d.polygon([(12, 9), (24, 8), (23, 13), (18, 17), (15, 22), (12, 24)], fill=h)
        d.polygon([(25, 8), (36, 9), (36, 23), (32, 19), (27, 15)], fill=h)
        P(d, 19, 12, hs); P(d, 29, 13, hs); P(d, 14, 16, hi); P(d, 31, 17, hi)
        # ribbon at right side
        r, rd, rh = pal["ribbon"], pal["ribbon_dark"], pal["ribbon_hi"]
        d.polygon([(37, 11), (45, 7), (46, 11), (40, 15)], fill=r)
        d.polygon([(37, 15), (45, 21), (43, 24), (36, 18)], fill=r)
        R(d, 36, 13, 39, 17, rh); P(d, 43, 9, rh); P(d, 44, 22, rd); P(d, 44, 15, rd)
    elif pal["style"] == "bob":
        R(d, 9, 9, 38, 13, h); R(d, 8, 13, 39, 21, h)
        R(d, 11, 7, 34, 9, h); R(d, 14, 6, 28, 8, hi)
        # blunt fringe with strands
        R(d, 12, 9, 35, 18, h)
        R(d, 14, 18, 17, 22, h); R(d, 19, 18, 22, 21, h); R(d, 24, 18, 27, 22, h); R(d, 30, 18, 33, 21, h)
        R(d, 7, 18, 12, 35, h); R(d, 35, 18, 41, 35, h)
        R(d, 8, 24, 11, 35, hs); R(d, 37, 24, 40, 35, hs)
        P(d, 14, 11, hi); P(d, 22, 10, hi); P(d, 30, 12, hi); P(d, 10, 22, hi); P(d, 39, 25, hi)
        # headband gold
        b, bd, bh = pal["band"], pal["band_dark"], pal["band_hi"]
        R(d, 9, 8, 38, 10, b); R(d, 10, 7, 37, 8, bh)
        P(d, 10, 10, bd); P(d, 37, 10, bd); P(d, 17, 8, bh); P(d, 30, 8, bh)
        R(d, 36, 10, 40, 12, b); P(d, 40, 12, bd)
    elif pal["style"] == "brown":
        R(d, 10, 9, 37, 12, h); R(d, 9, 12, 38, 19, h)
        R(d, 12, 7, 32, 9, h); R(d, 15, 6, 26, 8, hi)
        # side-parted fringe swept right
        d.polygon([(11, 10), (23, 8), (33, 10), (38, 15), (36, 23), (31, 18), (26, 14), (19, 13), (14, 16), (11, 22)], fill=h)
        R(d, 10, 19, 12, 25, h); R(d, 35, 19, 37, 24, h)
        P(d, 20, 11, hs); P(d, 28, 12, hs); P(d, 14, 14, hi); P(d, 32, 13, hi)
        # ahoge
        P(d, 26, 5, h); P(d, 27, 5, h); P(d, 28, 5, h); P(d, 28, 6, hi)
        # 细框暖棕眼镜：1px 上/下框 + 两侧镜腿（不遮住眼白/虹膜/瞳孔）
        g = (102, 70, 50, 255)
        d.line([13, 19, 23, 19], fill=g); d.line([25, 19, 35, 19], fill=g)
        d.line([14, 30, 22, 30], fill=g); d.line([26, 30, 34, 30], fill=g)
        d.line([13, 20, 13, 29], fill=g); d.line([23, 20, 23, 29], fill=g)
        d.line([25, 20, 25, 29], fill=g); d.line([35, 20, 35, 29], fill=g)
        d.line([23, 21, 25, 21], fill=g)
        d.line([9, 22, 13, 22], fill=g); d.line([35, 22, 39, 22], fill=g)
        # subtle lens glint (top-left corner only)
        P(d, 15, 23, (255, 255, 255, 80)); P(d, 27, 23, (255, 255, 255, 80))
    return img


def make_preview() -> None:
    os.makedirs(os.path.dirname(PREVIEW), exist_ok=True)
    bg = Image.open(os.path.join(OUT, "classroom", "room-classroom.png")).convert("RGBA")
    sheet_bg = bg.copy()
    # overlay props quickly for context
    for dx in (52, 116, 348, 412):
        for dy in (112, 194):
            sheet_bg.alpha_composite(Image.open(os.path.join(OUT, "props", "chair.png")).convert("RGBA"), (dx + 17, dy + 24))
            sheet_bg.alpha_composite(Image.open(os.path.join(OUT, "props", "desk.png")).convert("RGBA"), (dx, dy))
    for name, x, y in (("podium.png", 228, 52), ("cabinet.png", 22, 52), ("bookshelf.png", 462, 224), ("plant.png", 24, 238)):
        sheet_bg.alpha_composite(Image.open(os.path.join(OUT, "props", name)).convert("RGBA"), (x, y))
    # place characters in the room: idle down at spots, plus seated versions
    def char_sprite(cid, kind="char"):
        return Image.open(os.path.join(OUT, "chars", f"{cid}.png" if kind == "char" else f"sit-{cid}.png")).convert("RGBA")
    # player standing at center bottom
    p = char_sprite("player").crop((0, 0, 16, 32))
    sheet_bg.alpha_composite(p, (256 - 8, 238 - 32))
    # NPC A/B seated using sit sheets
    for cid, sx, sy in (("npc-a", 140, 146), ("npc-b", 372, 146)):
        s = Image.open(os.path.join(OUT, "chars", f"sit-{cid}.png")).convert("RGBA").crop((0, 0, 16, 22))
        sheet_bg.alpha_composite(s, (sx - 8, sy - 22))
    big = sheet_bg.resize((1024, 576), Image.NEAREST)
    # separate character showcase 4x: idle front for each + portrait
    show = Image.new("RGBA", (620, 300), (28, 36, 33, 255))
    x = 12
    for cid in ("player", "npc-a", "npc-b", "npc-c"):
        fr = char_sprite(cid).crop((0, 0, 16, 32)).resize((64, 128), Image.NEAREST)
        show.alpha_composite(fr, (x, 12))
        side = char_sprite(cid).crop((0, 32, 16, 64)).resize((64, 128), Image.NEAREST)
        show.alpha_composite(side, (x + 68, 12))
        back = char_sprite(cid).crop((0, 96, 16, 128)).resize((64, 128), Image.NEAREST)
        show.alpha_composite(back, (x, 148))
        pt = Image.open(os.path.join(OUT, "portraits", f"{cid}.png")).convert("RGBA").resize((96, 96), Image.NEAREST)
        show.alpha_composite(pt, (x + 74, 150))
        x += 152
    preview = Image.new("RGBA", (1024, 576 + 300 + 12), (22, 30, 26, 255))
    preview.alpha_composite(big, (0, 0)); preview.alpha_composite(show, (0, 588))
    preview.save(PREVIEW)


def main():
    os.makedirs(os.path.join(OUT, "chars"), exist_ok=True)
    os.makedirs(os.path.join(OUT, "portraits"), exist_ok=True)
    for cid, pal in CHARS.items():
        make_sheet(cid).save(os.path.join(OUT, "chars", f"{cid}.png"))
        draw_portrait(cid, pal).save(os.path.join(OUT, "portraits", f"{cid}.png"))
    print("characters v3 generated")
    make_preview()


if __name__ == "__main__":
    main()
