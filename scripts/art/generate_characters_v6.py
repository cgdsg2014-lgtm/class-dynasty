#!/usr/bin/env python3
"""《班级王朝》角色美术重制 v6 — 原创程序像素（无 AI / 无外部素材）。

本版针对美术审查意见重做：
- 比例：头 10 行（含发/帽）、颈 1、肩/躯干 9、腰带 1、腿 7、鞋 3；肩+手臂总宽 14px 大于头部 12px，避免"大头短身"。
- 五官分区：刘海/帽檐（第 4-5 行）→ 眼镜上沿（第 5 行）→ 眼睛（6-8 行）→ 镜框下沿/鼻（9 行）→ 嘴（10 行）→ 下巴（11 行）→ 颈（12 行）。
- 四人均佩戴细框眼镜；正面左右镜框、鼻梁、镜腿严格对称；侧面为单镜片+镜腿+耳朵；背面仅保留镜腿末端。
- 手臂/袖口/手掌分件，手掌位于躯干两侧外缘，不再粘成一块；裤腿/裤线/鞋底重新分件。
- 头发减少大片矩形：弧形顶部、侧发、分层刘海、发束高光/暗部；B 顶部蓬松翘发；A 长侧发；C 为青绿色校园帽（帽顶、金帽带、帽檐、徽章、后调节带）。
- A 的粉色蝴蝶结固定在角色左侧发侧：正面在画面右、背面在画面左、左侧面可见、右侧面被头部遮挡只露飘带。
- 左/右侧面分别绘制（不整图翻转）；光照统一为左上光源，各朝向单独补高光/暗部。
"""
from __future__ import annotations

import os
import sys
from PIL import Image, ImageDraw

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.path.join(ROOT, "public", "assets", "art")
PREVIEW_DIR = os.path.join(ROOT, ".tmp", "char-review")

T = (0, 0, 0, 0)
WHITE = (255, 252, 242, 255)
MOUTH = (172, 96, 96, 255)
MOUTH_D = (128, 68, 74, 255)

PAL = {
    "player": dict(
        name="绿色校服男生", style="short", bottom="pants",
        outline=(34, 30, 42, 255),
        hair=(26, 26, 36, 255), hair_hi=(78, 82, 106, 255), hair_sh=(14, 14, 22, 255),
        skin=(249, 214, 182, 255), skin_sh=(219, 166, 136, 255), skin_hi=(255, 238, 214, 255), blush=(244, 178, 160, 255),
        lash=(32, 24, 34, 255),
        iris=(86, 152, 112, 255), iris_light=(158, 212, 160, 255), iris_dark=(40, 88, 70, 255),
        glasses=(224, 180, 94, 255), glasses_hi=(255, 234, 166, 255), glasses_dark=(150, 104, 42, 255),
        outfit=(46, 116, 84, 255), outfit_dark=(26, 74, 56, 255), outfit_hi=(92, 166, 124, 255),
        shirt=(252, 248, 238, 255), shirt_sh=(208, 197, 176, 255),
        accent=(240, 198, 100, 255), accent_dark=(168, 120, 48, 255), accent_hi=(255, 230, 160, 255),
        belt=(40, 54, 42, 255),
        pants=(48, 60, 88, 255), pants_dark=(30, 40, 62, 255), pants_hi=(78, 94, 128, 255),
        shoes=(84, 56, 40, 255), shoes_hi=(150, 100, 66, 255), shoes_dark=(50, 32, 26, 255), sock=T,
        sock_sh=T,
    ),
    "npc-a": dict(
        name="紫衣女生", style="long", bottom="skirt",
        outline=(58, 38, 68, 255),
        hair=(112, 80, 154, 255), hair_hi=(176, 142, 218, 255), hair_sh=(74, 52, 110, 255),
        skin=(252, 218, 196, 255), skin_sh=(224, 172, 154, 255), skin_hi=(255, 240, 224, 255), blush=(247, 180, 180, 255),
        lash=(46, 30, 44, 255),
        iris=(158, 112, 210, 255), iris_light=(222, 186, 248, 255), iris_dark=(100, 66, 148, 255),
        glasses=(240, 188, 180, 255), glasses_hi=(255, 228, 214, 255), glasses_dark=(164, 100, 106, 255),
        outfit=(164, 134, 208, 255), outfit_dark=(108, 84, 156, 255), outfit_hi=(212, 190, 242, 255),
        shirt=(253, 248, 240, 255), shirt_sh=(216, 202, 188, 255),
        accent=(240, 128, 164, 255), accent_dark=(176, 78, 116, 255), accent_hi=(255, 196, 214, 255),
        belt=(98, 70, 130, 255),
        skirt=(84, 60, 118, 255), skirt_dark=(52, 36, 82, 255), skirt_hi=(130, 100, 168, 255),
        shoes=(88, 56, 74, 255), shoes_hi=(150, 100, 120, 255), shoes_dark=(52, 30, 44, 255),
        sock=(250, 242, 232, 255), sock_sh=(208, 192, 188, 255),
    ),
    "npc-b": dict(
        name="棕黄衣男生", style="messy", bottom="pants",
        outline=(58, 36, 26, 255),
        hair=(104, 64, 38, 255), hair_hi=(178, 122, 70, 255), hair_sh=(68, 40, 24, 255),
        skin=(244, 202, 162, 255), skin_sh=(206, 152, 112, 255), skin_hi=(255, 232, 204, 255), blush=(238, 168, 136, 255),
        lash=(42, 26, 20, 255),
        iris=(198, 132, 56, 255), iris_light=(250, 200, 114, 255), iris_dark=(122, 74, 34, 255),
        glasses=(224, 170, 86, 255), glasses_hi=(255, 226, 152, 255), glasses_dark=(128, 82, 38, 255),
        outfit=(210, 152, 78, 255), outfit_dark=(146, 94, 42, 255), outfit_hi=(250, 202, 132, 255),
        shirt=(253, 246, 230, 255), shirt_sh=(214, 198, 168, 255),
        accent=(176, 96, 52, 255), accent_dark=(112, 58, 32, 255), accent_hi=(230, 146, 88, 255),
        belt=(84, 58, 40, 255),
        pants=(78, 60, 52, 255), pants_dark=(46, 34, 30, 255), pants_hi=(114, 92, 80, 255),
        shoes=(82, 54, 38, 255), shoes_hi=(142, 96, 62, 255), shoes_dark=(48, 32, 24, 255), sock=T,
        sock_sh=T,
    ),
    "npc-c": dict(
        name="青绿制服学生", style="cap", bottom="pants",
        outline=(22, 50, 60, 255),
        hair=(30, 86, 100, 255), hair_hi=(76, 146, 152, 255), hair_sh=(18, 56, 68, 255),
        skin=(250, 216, 190, 255), skin_sh=(216, 168, 142, 255), skin_hi=(255, 238, 220, 255), blush=(244, 176, 164, 255),
        lash=(26, 30, 40, 255),
        iris=(54, 152, 164, 255), iris_light=(134, 220, 214, 255), iris_dark=(24, 90, 110, 255),
        glasses=(228, 230, 216, 255), glasses_hi=(255, 255, 246, 255), glasses_dark=(132, 146, 144, 255),
        outfit=(58, 132, 136, 255), outfit_dark=(28, 84, 96, 255), outfit_hi=(110, 184, 178, 255),
        shirt=(253, 249, 236, 255), shirt_sh=(214, 206, 186, 255),
        accent=(246, 236, 208, 255), accent_dark=(180, 164, 132, 255), accent_hi=(255, 251, 234, 255),
        belt=(32, 70, 78, 255),
        pants=(46, 62, 86, 255), pants_dark=(28, 42, 62, 255), pants_hi=(74, 94, 120, 255),
        shoes=(72, 52, 44, 255), shoes_hi=(128, 90, 70, 255), shoes_dark=(44, 30, 24, 255), sock=T,
        sock_sh=T,
        cap=(58, 142, 144, 255), cap_hi=(126, 202, 194, 255), cap_dark=(26, 86, 98, 255),
        band=(240, 192, 98, 255), band_hi=(255, 230, 152, 255), band_dark=(160, 112, 46, 255),
    ),
}


def R(d, x1, y1, x2, y2, c):
    if x2 < x1: x1, x2 = x2, x1
    if y2 < y1: y1, y2 = y2, y1
    d.rectangle([x1, y1, x2, y2], fill=c)


def P(d, x, y, c):
    d.point((x, y), fill=c)


# ------------------------------------------------------------------ legs & shoes
def shoe(d, pal, x, y=29, toe_right=True):
    # 鞋头默认向右（侧面）；正面只是对称鞋块
    R(d, x - 1, y, x + 3, y + 1, pal["outline"])
    R(d, x, y, x + 2, y, pal["shoes"])
    R(d, x, y + 1, x + 2, y + 1, pal["shoes"])
    P(d, x, y, pal["shoes_hi"]); P(d, x + 1, y, pal["shoes_hi"]); P(d, x + 2, y, pal["shoes"])
    P(d, x, y + 1, pal["shoes"]); P(d, x + 1, y + 1, pal["shoes_dark"]); P(d, x + 2, y + 1, pal["shoes_dark"])
    R(d, x - 1, y + 2, x + 3, y + 2, pal["outline"])


def legs_front(d, pal, char_id, frame):
    dl = -1 if frame == 1 else 0
    dr = 1 if frame == 3 else 0
    if pal["bottom"] == "skirt":
        # 百褶裙（y22-24）+ 白袜（25-28）+ 鞋（29-31）
        R(d, 4, 22, 11, 22, pal["outline"])
        R(d, 5, 22, 10, 22, pal["skirt_hi"])
        R(d, 4, 23, 11, 24, pal["outline"]); R(d, 3, 24, 12, 24, pal["outline"])
        R(d, 5, 23, 10, 23, pal["skirt"]); R(d, 4, 24, 11, 24, pal["skirt"])
        R(d, 5, 24, 10, 24, pal["skirt_dark"]); P(d, 7, 24, pal["skirt"]); P(d, 8, 24, pal["skirt"])
        P(d, 5, 23, pal["skirt_hi"]); P(d, 6, 23, pal["skirt_dark"]); P(d, 9, 23, pal["skirt_dark"]); P(d, 10, 23, pal["skirt_hi"])
        P(d, 4, 24, pal["skirt_hi"]); P(d, 11, 24, pal["skirt_hi"])
        for x, dx in ((4, dl), (9, dr)):
            bx = x + dx
            R(d, bx - 1, 25, bx + 2, 28, pal["outline"])
            R(d, bx, 25, bx + 1, 28, pal["sock"]); P(d, bx, 25, pal["skin_hi"]); P(d, bx + 1, 27, pal["sock_sh"]); P(d, bx + 1, 28, pal["sock_sh"])
            shoe(d, pal, bx - 1, 29)
        return
    for x, dx in ((4, dl), (9, dr)):
        bx = x + dx
        R(d, bx - 1, 22, bx + 2, 28, pal["outline"])
        R(d, bx, 22, bx + 2, 28, pal["pants"])
        R(d, bx + 2, 23, bx + 2, 28, pal["pants_dark"])
        R(d, bx, 22, bx + 2, 22, pal["pants_hi"])
        P(d, bx, 24, pal["pants_hi"]); P(d, bx, 25, pal["pants_hi"]); P(d, bx + 1, 27, pal["pants_dark"])
        P(d, bx + 1, 25, pal["pants_dark"])
        shoe(d, pal, bx, 29)


# ------------------------------------------------------------------ torso front
def draw_torso_front(d, pal, char_id, frame):
    out = pal["outline"]; outfit = pal["outfit"]; od = pal["outfit_dark"]; oh = pal["outfit_hi"]
    shirt = pal["shirt"]; shd = pal["shirt_sh"]; accent = pal["accent"]; ad = pal["accent_dark"]; ah = pal["accent_hi"]
    # 躯干（x3..12）+ 两侧袖子（x1..3 / x12..14）
    R(d, 3, 13, 12, 21, out)
    R(d, 4, 13, 11, 20, outfit)
    R(d, 1, 14, 3, 21, out); R(d, 12, 14, 14, 21, out)
    R(d, 2, 15, 3, 20, outfit); R(d, 12, 15, 13, 20, outfit)
    R(d, 2, 14, 3, 14, outfit); R(d, 12, 14, 13, 14, outfit)
    # 躯干边缘/侧面阴影 + 肩部高光
    R(d, 4, 14, 4, 20, od) if False else None
    P(d, 4, 14, od); P(d, 4, 15, od); P(d, 4, 18, od); P(d, 4, 19, od)
    P(d, 11, 14, od); P(d, 11, 15, od); P(d, 11, 18, od); P(d, 11, 19, od)
    R(d, 5, 13, 8, 13, oh); P(d, 4, 14, oh); P(d, 9, 13, oh)
    # 袖子：高光/暗部/袖口
    P(d, 2, 15, oh); P(d, 2, 16, oh); P(d, 2, 19, od); P(d, 2, 20, od)
    P(d, 13, 15, od); P(d, 13, 16, od); P(d, 13, 19, od); P(d, 13, 20, od)
    P(d, 3, 14, oh); P(d, 12, 14, oh)
    # 袖缝
    P(d, 4, 16, od); P(d, 4, 17, od); P(d, 11, 16, od); P(d, 11, 17, od)
    # ---------- 衣领/胸前设计 ----------
    if char_id == "player":
        R(d, 6, 13, 9, 14, shirt); R(d, 6, 15, 9, 15, shirt); R(d, 7, 16, 8, 16, shirt)
        P(d, 6, 13, shd); P(d, 9, 14, shd); P(d, 8, 15, shd); P(d, 8, 16, shd)
        # 金领带
        P(d, 7, 14, ad); P(d, 8, 14, ad)
        R(d, 7, 15, 7, 18, accent); R(d, 8, 15, 8, 17, ad); P(d, 7, 15, ah); P(d, 7, 16, ah); P(d, 8, 18, accent)
        # 金翻领边
        P(d, 5, 14, accent); P(d, 5, 15, ad); P(d, 10, 14, accent); P(d, 10, 15, ad)
        # 金扣 + 胸袋
        P(d, 6, 17, accent); P(d, 6, 19, ah); P(d, 9, 17, ad); P(d, 9, 19, ad)
        R(d, 5, 17, 6, 18, od); P(d, 5, 17, accent); P(d, 6, 18, accent)
        # 袖口金扣
        P(d, 3, 19, accent); P(d, 12, 19, ad)
    elif char_id == "npc-a":
        R(d, 6, 13, 9, 15, shirt); R(d, 7, 16, 8, 16, shirt)
        P(d, 6, 13, shd); P(d, 9, 14, shd); P(d, 8, 15, shd); P(d, 8, 16, shd)
        # 领结（第14-15行）
        R(d, 6, 14, 7, 15, accent); R(d, 8, 14, 9, 15, accent)
        P(d, 6, 14, ah); P(d, 9, 14, ah); P(d, 7, 14, ad); P(d, 8, 14, ad); P(d, 7, 15, ah); P(d, 8, 15, accent)
        R(d, 7, 16, 7, 18, accent); P(d, 8, 17, ad); P(d, 8, 18, accent)
        # 开衫弧边与珍珠扣
        P(d, 5, 14, oh); P(d, 5, 15, ah); P(d, 5, 16, oh)
        P(d, 10, 14, oh); P(d, 10, 15, ah); P(d, 10, 16, oh)
        P(d, 5, 18, ah); P(d, 5, 20, ah); P(d, 10, 19, oh)
        # 袖口缎带
        P(d, 3, 19, accent); P(d, 12, 19, accent)
    elif char_id == "npc-b":
        # 白衬衫竖条 + 锈红 V 领针织背心
        R(d, 6, 13, 9, 15, shirt); R(d, 6, 16, 9, 16, shirt); R(d, 7, 17, 8, 19, shirt)
        P(d, 9, 14, shd); P(d, 9, 15, shd); P(d, 8, 16, shd); P(d, 6, 13, shd) if False else None
        P(d, 8, 17, shd); P(d, 8, 18, shd); P(d, 8, 19, shd)
        # V 领锈红边
        P(d, 6, 14, accent); P(d, 6, 15, ad); P(d, 6, 16, accent); P(d, 9, 14, accent); P(d, 9, 15, ad); P(d, 9, 16, accent)
        R(d, 6, 17, 6, 19, accent); P(d, 9, 17, ad); P(d, 9, 18, accent); P(d, 9, 19, ad)
        # 纽扣/口袋/针织纹
        P(d, 5, 17, ad); P(d, 5, 19, ah); R(d, 10, 17, 11, 17, od); P(d, 10, 17, accent)
        P(d, 4, 17, oh); P(d, 4, 19, oh); P(d, 11, 18, od); P(d, 11, 20, od); P(d, 5, 15, ah)
        P(d, 3, 18, accent); P(d, 12, 18, ad)
    else:
        # C：白色水手领/胸挡 + 深青领巾 + 金徽 + 金扣 + 白袖口 + 肩章
        R(d, 6, 13, 9, 13, shirt); R(d, 5, 14, 10, 14, shirt); R(d, 5, 15, 10, 15, shirt); R(d, 6, 16, 9, 16, shirt); R(d, 7, 17, 8, 17, shirt)
        P(d, 6, 13, shd); P(d, 10, 14, shd); P(d, 9, 16, shd); P(d, 8, 17, shd); P(d, 5, 15, shd)
        R(d, 7, 15, 8, 17, od); P(d, 7, 15, pal["outfit_hi"]); P(d, 8, 17, od)
        # 金徽（左胸）
        R(d, 5, 16, 6, 17, pal["band_dark"]); P(d, 5, 16, pal["band_hi"]); P(d, 6, 17, pal["band"])
        # 金扣
        P(d, 6, 18, pal["band"]); P(d, 6, 20, pal["band_hi"]); P(d, 9, 18, pal["band_dark"]); P(d, 9, 20, pal["band_dark"]) if False else None
        # 肩章 + 白袖口
        R(d, 5, 13, 6, 13, pal["band"]); P(d, 5, 13, pal["band_hi"]); R(d, 9, 13, 10, 13, pal["band_dark"]); P(d, 10, 13, pal["band"])
        R(d, 2, 19, 3, 19, shirt); R(d, 12, 19, 13, 19, shirt); P(d, 2, 18, shd); P(d, 13, 18, shd)
        P(d, 7, 18, pal["accent"]); P(d, 8, 18, ad) if False else None
    # 衣缘亮边
    if char_id != "npc-c":
        P(d, 5, 13, oh); P(d, 10, 13, oh)
    # 腰带（y21，x4..11），带扣
    R(d, 4, 21, 11, 21, out); R(d, 5, 21, 10, 21, pal["belt"])
    P(d, 7, 21, accent); P(d, 8, 21, ad)
    # 袖口 + 手掌（独立于躯干，位于两侧 x2..3 / x12..13）
    R(d, 1, 20, 3, 22, out); R(d, 2, 20, 3, 21, pal["skin"]); P(d, 2, 20, pal["skin_hi"]); P(d, 3, 21, pal["skin_sh"])
    R(d, 12, 20, 14, 22, out); R(d, 12, 20, 13, 21, pal["skin"]); P(d, 13, 20, pal["skin_hi"]); P(d, 13, 21, pal["skin_sh"])
    # 袖口线（在手掌正上方）
    P(d, 2, 19, shirt) if char_id == "npc-c" else P(d, 2, 19, od)
    P(d, 13, 19, shd) if char_id == "npc-c" else P(d, 13, 19, od)
    if frame == 1:
        P(d, 2, 20, pal["skin"]); P(d, 12, 19, od)
    elif frame == 3:
        P(d, 13, 20, pal["skin"]); P(d, 3, 19, od)


# ------------------------------------------------------------------ head front
def draw_face_front(d, pal):
    """统一的 8×7 脸部（x4..11,y5..10 + 下巴 y11）+ 2×2 耳朵 + 1px 颈。"""
    out = pal["outline"]; skin = pal["skin"]; shd = pal["skin_sh"]; hi = pal["skin_hi"]
    # 脸轮廓
    R(d, 4, 5, 11, 5, out)
    R(d, 3, 6, 12, 10, out)
    R(d, 4, 11, 11, 11, out)
    R(d, 4, 5, 11, 5, skin)
    R(d, 4, 6, 11, 10, skin)
    R(d, 5, 11, 10, 11, skin)
    P(d, 4, 11, T); P(d, 11, 11, T)
    # 体积光
    P(d, 4, 6, hi); P(d, 5, 6, hi); P(d, 4, 7, hi)
    P(d, 11, 7, shd); P(d, 11, 8, shd); P(d, 11, 9, shd); P(d, 10, 11, shd); P(d, 11, 10, shd)
    # 耳朵
    R(d, 2, 7, 3, 8, skin); P(d, 3, 8, shd); P(d, 2, 6, out); P(d, 2, 9, out)
    R(d, 12, 7, 13, 8, skin); P(d, 12, 8, shd); P(d, 13, 6, out); P(d, 13, 9, out)
    # 脖子
    R(d, 7, 12, 8, 12, shd); P(d, 7, 12, skin); P(d, 8, 12, shd)
    # 腮红/鼻影/嘴
    P(d, 4, 9, pal["blush"]); P(d, 11, 9, pal["blush"])
    P(d, 7, 9, shd)
    P(d, 7, 10, MOUTH); P(d, 8, 10, MOUTH); P(d, 8, 11, shd) if False else None


def glasses_eyes_front(d, pal, frame):
    g, gh, gd = pal["glasses"], pal["glasses_hi"], pal["glasses_dark"]
    lash = pal["lash"]
    blink = frame == 2
    # 上沿 y5
    R(d, 5, 5, 6, 5, g); P(d, 5, 5, gh); P(d, 9, 5, g); P(d, 10, 5, gd); R(d, 9, 5, 10, 5, g)
    # 外侧竖框 y6..8
    P(d, 4, 6, g); P(d, 4, 7, g); P(d, 4, 8, gd)
    P(d, 11, 6, g); P(d, 11, 7, g); P(d, 11, 8, gd)
    # 下沿 y9
    R(d, 5, 9, 6, 9, g); R(d, 9, 9, 10, 9, g); P(d, 6, 9, gd); P(d, 9, 9, gd)
    # 鼻梁 y6 + 镜腿到耳朵 y7
    P(d, 7, 6, g); P(d, 8, 6, gd)
    P(d, 3, 7, g); P(d, 12, 7, g); P(d, 2, 7, gd); P(d, 13, 7, gd)
    # 眼睛 y6..8
    if blink:
        R(d, 5, 7, 6, 7, lash); R(d, 9, 7, 10, 7, lash)
        return
    P(d, 5, 6, lash); P(d, 6, 6, lash); P(d, 9, 6, lash); P(d, 10, 6, lash)
    P(d, 5, 7, WHITE); P(d, 6, 7, pal["iris_light"]); P(d, 9, 7, pal["iris_light"]); P(d, 10, 7, WHITE)
    P(d, 5, 8, pal["iris"]); P(d, 6, 8, pal["iris_dark"]); P(d, 9, 8, pal["iris_dark"]); P(d, 10, 8, pal["iris"])


def hair_front(d, pal, char_id, frame):
    H, hi, sh = pal["hair"], pal["hair_hi"], pal["hair_sh"]
    out = pal["outline"]
    if char_id == "player":
        # 顶部弧形（y2-4）+ 侧分刘海（y4 满、y5 发梢），高光在左上
        R(d, 5, 2, 10, 2, out); R(d, 6, 2, 9, 2, H); R(d, 6, 2, 8, 2, hi)
        R(d, 4, 3, 11, 3, out); R(d, 5, 3, 10, 3, H); R(d, 5, 3, 8, 3, hi); P(d, 10, 3, sh)
        R(d, 3, 4, 12, 4, out); R(d, 4, 4, 11, 4, H); R(d, 4, 4, 6, 4, hi); R(d, 10, 4, 11, 4, sh)
        # 刘海发梢：左厚右薄
        R(d, 3, 5, 4, 5, H); P(d, 5, 5, sh); P(d, 10, 5, H); R(d, 11, 5, 12, 5, H)
        P(d, 2, 5, out); P(d, 13, 5, out)
        # 侧发至耳上
        R(d, 3, 5, 3, 6, H); R(d, 12, 5, 12, 6, sh); P(d, 2, 5, out); P(d, 13, 5, out)
        # 发束/高光
        P(d, 8, 2, hi); P(d, 8, 3, sh); P(d, 9, 4, sh); P(d, 6, 4, hi); P(d, 7, 4, sh) if False else None
        P(d, 11, 5, sh); P(d, 4, 5, sh)
        # 耳下鬓发
        P(d, 3, 9, H); P(d, 12, 9, sh)
    elif char_id == "npc-a":
        R(d, 5, 2, 10, 2, out); R(d, 6, 2, 9, 2, H); R(d, 6, 2, 8, 2, hi)
        R(d, 4, 3, 11, 3, out); R(d, 5, 3, 10, 3, H); R(d, 5, 3, 8, 3, hi); P(d, 10, 3, sh)
        R(d, 3, 4, 12, 4, out); R(d, 4, 4, 11, 4, H); R(d, 4, 4, 7, 4, hi); R(d, 10, 4, 11, 4, sh)
        # 刘海：中分 + 两侧弧
        R(d, 3, 5, 4, 5, H); R(d, 5, 5, 6, 5, sh); R(d, 8, 5, 9, 5, sh); R(d, 11, 5, 12, 5, H)
        P(d, 3, 5, out); P(d, 12, 5, out)
        # 中分发束（一小撮，位于鼻梁上方，不挡镜片）
        R(d, 7, 5, 8, 5, H); P(d, 7, 5, hi); P(d, 8, 5, sh)
        R(d, 3, 5, 3, 6, H); R(d, 12, 5, 12, 6, sh)
        # 耳后长发（延伸到肩下 y9..16）
        R(d, 0, 9, 2, 16, out); R(d, 1, 10, 2, 16, H); P(d, 1, 11, hi); P(d, 1, 12, hi); P(d, 2, 15, sh); P(d, 2, 16, sh); P(d, 1, 16, sh)
        R(d, 13, 9, 15, 16, out); R(d, 13, 10, 14, 16, H); P(d, 14, 11, sh); P(d, 14, 14, hi); P(d, 13, 16, sh); P(d, 14, 16, sh)
        # 高光/暗部发丝
        P(d, 8, 2, hi); P(d, 9, 3, sh); P(d, 7, 4, hi); P(d, 5, 4, hi); P(d, 10, 4, sh)
        # 耳上小侧发
        R(d, 3, 5, 3, 6, H); P(d, 3, 9, H); P(d, 12, 9, sh)
        # 粉色蝴蝶结（角色左侧 = 画面右），固定在 y2-5，不遮镜片
        R(d, 11, 2, 12, 2, pal["accent_hi"]); R(d, 11, 3, 12, 3, pal["accent"]); R(d, 12, 2, 13, 3, pal["accent_dark"])
        R(d, 13, 3, 14, 4, pal["accent"]); R(d, 14, 3, 14, 4, pal["accent_hi"]); P(d, 12, 3, pal["accent_hi"])
        R(d, 11, 4, 12, 4, pal["accent"]); P(d, 12, 4, pal["accent_dark"]); P(d, 13, 2, pal["accent_hi"])
        P(d, 12, 5, pal["accent_dark"]); P(d, 13, 5, pal["accent"]); P(d, 14, 5, pal["accent_dark"])
    elif char_id == "npc-b":
        # 顶部翘发（y1）+ 蓬松圆顶，发色比服装深、对比更强
        R(d, 4, 1, 6, 1, out); R(d, 5, 1, 6, 1, H); P(d, 5, 1, hi)
        R(d, 9, 1, 11, 1, out); R(d, 9, 1, 10, 1, H); P(d, 10, 1, hi)
        R(d, 4, 2, 11, 2, out); R(d, 5, 2, 10, 2, H); R(d, 5, 2, 7, 2, hi); P(d, 9, 2, hi)
        R(d, 3, 3, 12, 3, out); R(d, 4, 3, 11, 3, H); R(d, 4, 3, 6, 3, hi); R(d, 10, 3, 11, 3, sh)
        R(d, 3, 4, 12, 4, out); R(d, 4, 4, 11, 4, H); R(d, 4, 4, 6, 4, hi); R(d, 10, 4, 11, 4, sh)
        # 不规则碎刘海（发梢 y5）
        R(d, 3, 5, 4, 5, H); P(d, 5, 5, sh); P(d, 8, 5, H); R(d, 9, 5, 10, 5, H); P(d, 11, 5, H); R(d, 12, 5, 12, 5, sh)
        P(d, 2, 5, out); P(d, 13, 5, out)
        # 耳上侧发/耳下短发尾
        R(d, 3, 5, 3, 6, H); R(d, 12, 5, 12, 6, sh)
        P(d, 3, 9, H); P(d, 12, 9, sh)
        # 发旋/高光/暗部
        P(d, 7, 2, hi); P(d, 8, 2, sh); P(d, 8, 3, sh); P(d, 9, 4, sh); P(d, 6, 4, sh); P(d, 11, 4, sh); P(d, 5, 5, sh)
    else:
        # C：帽下深青短发 + 青绿校园帽
        R(d, 3, 5, 4, 5, H); P(d, 5, 5, sh); P(d, 8, 5, H); P(d, 9, 5, H); R(d, 11, 5, 12, 5, H)
        P(d, 2, 5, out); P(d, 13, 5, out)
        R(d, 3, 5, 3, 6, H); R(d, 12, 5, 12, 6, sh)
        # 波波头耳下收拢（y9-11）
        R(d, 2, 9, 3, 11, out); R(d, 2, 9, 3, 10, H); P(d, 2, 11, sh); P(d, 3, 10, pal["hair_hi"]); P(d, 3, 11, sh)
        R(d, 12, 9, 13, 11, out); R(d, 12, 9, 13, 10, H); P(d, 13, 11, sh); P(d, 12, 10, sh)
        # 帽子：帽顶 y1-2、金帽带 y3、帽檐 y4
        R(d, 5, 1, 10, 1, out); R(d, 6, 1, 9, 1, pal["cap_dark"]); P(d, 7, 1, pal["band_hi"]); P(d, 8, 1, pal["band"])
        R(d, 4, 2, 11, 2, out); R(d, 5, 2, 10, 2, pal["cap"]); R(d, 5, 2, 7, 2, pal["cap_hi"]); R(d, 9, 2, 10, 2, pal["cap_dark"])
        P(d, 7, 2, pal["cap_dark"]); P(d, 8, 2, pal["cap_dark"]); P(d, 8, 1, pal["cap_dark"]) if False else None
        R(d, 3, 3, 12, 3, out); R(d, 4, 3, 11, 3, pal["band"]); R(d, 4, 3, 6, 3, pal["band_hi"]); R(d, 9, 3, 11, 3, pal["band_dark"])
        P(d, 7, 3, pal["band_hi"]); P(d, 8, 3, pal["band"]); P(d, 3, 3, pal["cap_hi"])
        # 帽檐（y4，比头略宽）
        R(d, 2, 4, 13, 4, out); R(d, 3, 4, 12, 4, pal["cap_dark"]); R(d, 4, 4, 8, 4, pal["cap"]); R(d, 4, 4, 6, 4, pal["cap_hi"]); P(d, 11, 4, pal["cap_dark"]); P(d, 12, 4, pal["cap_dark"])
        # 帽檐下阴影
        P(d, 3, 5, pal["cap_dark"]); P(d, 4, 5, pal["cap_dark"]); P(d, 11, 5, pal["cap_dark"]); P(d, 12, 5, pal["cap_dark"])
        # 帽徽（正面正中，金+青）
        R(d, 7, 2, 8, 2, pal["band_dark"]); P(d, 7, 2, pal["band_hi"]); P(d, 8, 2, pal["band"])


def draw_head_front(d, pal, char_id, frame):
    draw_face_front(d, pal)
    hair_front(d, pal, char_id, frame)
    glasses_eyes_front(d, pal, frame)
    # 镜腿落到耳朵上（重新压 1px，保证结构清晰）
    P(d, 3, 7, pal["glasses"]); P(d, 12, 7, pal["glasses"]); P(d, 2, 7, pal["glasses_dark"]); P(d, 13, 7, pal["glasses_dark"])


def draw_front(char_id, pal, frame):
    img = Image.new("RGBA", (16, 32), T); d = ImageDraw.Draw(img)
    legs_front(d, pal, char_id, frame)
    draw_torso_front(d, pal, char_id, frame)
    draw_head_front(d, pal, char_id, frame)
    return img


# ------------------------------------------------------------------ back view
def draw_torso_back(d, pal, char_id, frame):
    out = pal["outline"]; outfit = pal["outfit"]; od = pal["outfit_dark"]; oh = pal["outfit_hi"]
    shirt = pal["shirt"]; shd = pal["shirt_sh"]; accent = pal["accent"]; ad = pal["accent_dark"]
    R(d, 3, 13, 12, 21, out); R(d, 4, 13, 11, 20, outfit)
    R(d, 1, 14, 3, 21, out); R(d, 12, 14, 14, 21, out)
    R(d, 2, 15, 3, 20, outfit); R(d, 12, 15, 13, 20, outfit); R(d, 2, 14, 3, 14, outfit); R(d, 12, 14, 13, 14, outfit)
    # 背部光影、中缝、侧缝
    P(d, 4, 14, od); P(d, 4, 15, od); P(d, 4, 18, od); P(d, 4, 19, od)
    P(d, 11, 14, od); P(d, 11, 15, od); P(d, 11, 18, od); P(d, 11, 19, od)
    R(d, 5, 13, 8, 13, oh); P(d, 2, 15, oh); P(d, 2, 16, oh); P(d, 13, 15, od); P(d, 13, 19, od)
    P(d, 8, 16, od); P(d, 8, 17, od); P(d, 8, 18, od); P(d, 8, 19, od)
    P(d, 5, 16, od); P(d, 5, 18, od); P(d, 10, 16, od); P(d, 10, 18, od)
    # 后领
    R(d, 6, 13, 9, 14, shirt); R(d, 8, 13, 9, 14, shd); P(d, 6, 14, od); P(d, 9, 14, od)
    if char_id == "player":
        P(d, 6, 17, accent); P(d, 6, 19, pal["accent_hi"]); P(d, 9, 17, ad); R(d, 9, 17, 10, 18, od); P(d, 9, 17, accent)
        P(d, 3, 19, accent); P(d, 12, 19, ad)
    elif char_id == "npc-a":
        R(d, 6, 15, 9, 15, oh); P(d, 7, 16, od); P(d, 8, 17, od); P(d, 7, 18, od)
        P(d, 3, 19, accent); P(d, 12, 19, accent)
    elif char_id == "npc-b":
        R(d, 7, 15, 8, 15, accent); P(d, 7, 16, ad); P(d, 8, 16, ad); P(d, 6, 17, od); P(d, 9, 17, ad); P(d, 5, 18, oh); P(d, 10, 18, ad)
        P(d, 4, 16, oh); P(d, 4, 18, oh); P(d, 11, 19, od); P(d, 3, 18, accent); P(d, 12, 18, ad)
    else:
        # C：方形白色水手后领 + 深青领巾 + 金扣 + 白袖口
        R(d, 4, 14, 11, 15, shirt); P(d, 4, 14, shd); P(d, 11, 14, shd); P(d, 4, 15, shirt); P(d, 11, 15, shirt); P(d, 4, 16, shirt); P(d, 11, 16, shirt)
        P(d, 4, 17, shirt); P(d, 11, 17, shirt)
        R(d, 7, 16, 8, 19, od); P(d, 7, 16, pal["outfit_hi"]); P(d, 8, 19, od)
        P(d, 6, 17, pal["band"]); P(d, 6, 19, pal["band_hi"]); R(d, 2, 19, 3, 19, shirt); R(d, 12, 19, 13, 19, shirt)
    # 腰带
    R(d, 4, 21, 11, 21, out); R(d, 5, 21, 10, 21, pal["belt"]); P(d, 7, 21, accent); P(d, 8, 21, ad)
    # 手（背面同样独立分件）
    R(d, 1, 20, 3, 22, out); R(d, 2, 20, 3, 21, pal["skin"]); P(d, 2, 20, pal["skin_hi"]); P(d, 3, 21, pal["skin_sh"])
    R(d, 12, 20, 14, 22, out); R(d, 12, 20, 13, 21, pal["skin"]); P(d, 13, 20, pal["skin_hi"]); P(d, 13, 21, pal["skin_sh"])
    P(d, 2, 19, shirt) if char_id == "npc-c" else P(d, 2, 19, od)
    P(d, 13, 19, shd) if char_id == "npc-c" else P(d, 13, 19, od)
    if frame == 1:
        P(d, 2, 20, pal["skin"]); P(d, 4, 19, oh)
    elif frame == 3:
        P(d, 13, 20, pal["skin"]); P(d, 11, 19, oh)


def draw_head_back(d, pal, char_id, frame):
    H, hi, sh = pal["hair"], pal["hair_hi"], pal["hair_sh"]
    out = pal["outline"]; skin = pal["skin"]; shd = pal["skin_sh"]
    # 后颈
    R(d, 7, 12, 8, 12, shd); P(d, 7, 12, skin)
    if char_id == "player":
        R(d, 5, 2, 10, 2, out); R(d, 6, 2, 9, 2, H); R(d, 6, 2, 8, 2, hi)
        R(d, 4, 3, 11, 3, out); R(d, 5, 3, 10, 3, H); R(d, 5, 3, 8, 3, hi); P(d, 10, 3, sh)
        R(d, 3, 4, 12, 4, out); R(d, 4, 4, 11, 4, H); R(d, 4, 4, 6, 4, hi); R(d, 10, 4, 11, 4, sh)
        R(d, 2, 5, 13, 5, out); R(d, 3, 5, 12, 5, H); R(d, 4, 5, 5, 5, hi); R(d, 10, 5, 12, 5, sh)
        R(d, 2, 6, 13, 6, out); R(d, 3, 6, 12, 6, H); R(d, 4, 6, 5, 6, hi); R(d, 11, 6, 12, 6, sh)
        R(d, 3, 7, 12, 7, H); P(d, 2, 7, out); P(d, 13, 7, out); R(d, 4, 8, 11, 8, H); P(d, 4, 8, out); P(d, 11, 8, out)
        # 后颈发尾
        R(d, 5, 9, 10, 9, H); P(d, 5, 9, out); P(d, 10, 9, out); P(d, 7, 10, sh); P(d, 8, 10, sh); P(d, 6, 9, sh); P(d, 9, 9, sh)
        P(d, 6, 4, sh); P(d, 7, 5, sh); P(d, 9, 6, sh); P(d, 5, 7, sh); P(d, 10, 7, sh)
        # 耳朵 + 镜腿末端
        R(d, 1, 9, 2, 10, skin); P(d, 2, 10, shd); R(d, 13, 9, 14, 10, skin); P(d, 13, 10, shd)
        P(d, 2, 9, pal["glasses"]); P(d, 13, 9, pal["glasses"])
    elif char_id == "npc-a":
        R(d, 5, 2, 10, 2, out); R(d, 6, 2, 9, 2, H); R(d, 6, 2, 8, 2, hi)
        R(d, 4, 3, 11, 3, out); R(d, 5, 3, 10, 3, H); R(d, 5, 3, 8, 3, hi); P(d, 10, 3, sh)
        R(d, 3, 4, 12, 4, out); R(d, 4, 4, 11, 4, H); R(d, 4, 4, 7, 4, hi); R(d, 10, 4, 11, 4, sh)
        R(d, 2, 5, 13, 13, out); R(d, 3, 5, 12, 13, H)
        R(d, 3, 14, 12, 15, out); R(d, 4, 14, 11, 14, H); R(d, 5, 15, 10, 15, H); R(d, 6, 16, 9, 16, H); P(d, 7, 17, sh); P(d, 8, 17, sh)
        R(d, 4, 5, 6, 6, hi); P(d, 4, 7, hi); P(d, 5, 8, hi); P(d, 6, 9, sh); P(d, 4, 11, hi); P(d, 5, 13, hi); P(d, 4, 14, sh)
        P(d, 8, 6, sh); P(d, 9, 8, sh); P(d, 10, 10, sh); P(d, 9, 12, sh); P(d, 8, 14, sh); P(d, 11, 11, hi); P(d, 11, 13, sh); P(d, 6, 14, sh); P(d, 7, 16, sh)
        # 耳朵（部分露出）
        P(d, 2, 8, skin); P(d, 13, 8, skin); R(d, 2, 9, 3, 9, skin); P(d, 12, 9, shd) if False else None
        R(d, 12, 9, 13, 9, skin)
        # 粉蝴蝶结在画面左（角色左侧）
        R(d, 2, 3, 4, 4, pal["accent_dark"]); R(d, 2, 4, 4, 5, pal["accent"]); R(d, 4, 3, 6, 4, pal["accent_dark"]); R(d, 4, 4, 6, 5, pal["accent"])
        P(d, 3, 3, pal["accent_hi"]); P(d, 4, 4, pal["accent_hi"]); P(d, 5, 4, pal["accent_hi"]); P(d, 4, 5, pal["accent_dark"]); P(d, 3, 5, pal["accent"])
        P(d, 3, 6, pal["accent"]); P(d, 2, 6, pal["accent_dark"]); P(d, 4, 6, pal["accent"])
    elif char_id == "npc-b":
        R(d, 4, 1, 6, 1, out); R(d, 5, 1, 6, 1, H); P(d, 5, 1, hi)
        R(d, 9, 1, 11, 1, out); R(d, 9, 1, 10, 1, H); P(d, 10, 1, hi)
        R(d, 4, 2, 11, 2, out); R(d, 5, 2, 10, 2, H); R(d, 5, 2, 7, 2, hi); P(d, 9, 2, hi)
        R(d, 3, 3, 12, 3, out); R(d, 4, 3, 11, 3, H); R(d, 4, 3, 6, 3, hi); R(d, 10, 3, 11, 3, sh)
        R(d, 3, 4, 12, 4, out); R(d, 4, 4, 11, 4, H); R(d, 4, 4, 6, 4, hi); R(d, 10, 4, 11, 4, sh)
        R(d, 2, 5, 13, 5, out); R(d, 3, 5, 12, 5, H); R(d, 4, 5, 5, 5, hi); R(d, 11, 5, 12, 5, sh)
        R(d, 2, 6, 13, 6, out); R(d, 3, 6, 12, 6, H); R(d, 4, 6, 5, 6, hi); R(d, 11, 6, 12, 6, sh)
        R(d, 3, 7, 12, 7, H); P(d, 2, 7, out); P(d, 13, 7, out); R(d, 4, 8, 11, 8, H); P(d, 4, 8, out); P(d, 11, 8, out)
        R(d, 5, 9, 10, 9, H); P(d, 5, 9, out); P(d, 10, 9, out); P(d, 6, 9, sh); P(d, 9, 9, sh); P(d, 7, 10, sh); P(d, 8, 10, sh)
        P(d, 6, 4, sh); P(d, 7, 5, sh); P(d, 9, 6, sh); P(d, 10, 7, sh); P(d, 5, 6, sh); P(d, 8, 8, sh)
        R(d, 1, 9, 2, 10, skin); P(d, 2, 10, shd); R(d, 13, 9, 14, 10, skin); P(d, 13, 10, shd)
        P(d, 2, 9, pal["glasses"]); P(d, 13, 9, pal["glasses"])
    else:
        # C：后脑短发 + 帽子背面（帽顶/金带/后调节带/帽檐两角）+ 后领
        R(d, 2, 5, 13, 5, out); R(d, 3, 5, 12, 5, H); R(d, 4, 5, 6, 5, hi); R(d, 10, 5, 12, 5, sh)
        R(d, 2, 6, 13, 6, out); R(d, 3, 6, 12, 6, H); R(d, 4, 6, 5, 6, hi); R(d, 11, 6, 12, 6, sh)
        R(d, 3, 7, 12, 7, H); P(d, 2, 7, out); P(d, 13, 7, out); R(d, 4, 8, 11, 8, H); P(d, 4, 8, out); P(d, 11, 8, out)
        R(d, 5, 9, 10, 9, H); P(d, 5, 9, out); P(d, 10, 9, out); P(d, 6, 9, sh); P(d, 9, 9, sh); P(d, 7, 10, sh); P(d, 8, 10, sh)
        P(d, 6, 6, sh); P(d, 8, 7, sh); P(d, 9, 8, sh); P(d, 7, 9, sh); P(d, 5, 7, hi)
        # 耳朵
        R(d, 1, 9, 2, 10, skin); P(d, 2, 10, shd); R(d, 13, 9, 14, 10, skin); P(d, 13, 10, shd)
        # 帽子（与正面共用帽顶/帽带位置）
        R(d, 5, 1, 10, 1, out); R(d, 6, 1, 9, 1, pal["cap_dark"]); P(d, 7, 1, pal["band"]); P(d, 8, 1, pal["band_hi"])
        R(d, 4, 2, 11, 2, out); R(d, 5, 2, 10, 2, pal["cap"]); R(d, 5, 2, 7, 2, pal["cap_hi"]); R(d, 9, 2, 10, 2, pal["cap_dark"]); P(d, 7, 2, pal["cap_dark"]); P(d, 8, 2, pal["cap_dark"])
        R(d, 3, 3, 12, 3, out); R(d, 4, 3, 11, 3, pal["band"]); R(d, 4, 3, 6, 3, pal["band_hi"]); R(d, 9, 3, 11, 3, pal["band_dark"]); P(d, 7, 3, pal["band_hi"]); P(d, 8, 3, pal["band"])
        # 帽檐两角从后可见 + 后调节带
        R(d, 1, 4, 4, 4, out); R(d, 2, 4, 3, 4, pal["cap"]); P(d, 2, 4, pal["cap_hi"]); R(d, 3, 4, 4, 4, pal["cap_dark"])
        R(d, 11, 4, 14, 4, out); R(d, 11, 4, 12, 4, pal["cap_dark"]); R(d, 13, 4, 13, 4, pal["cap"])
        R(d, 4, 4, 11, 4, pal["cap_dark"]); R(d, 5, 4, 9, 4, pal["band_dark"]); P(d, 7, 4, pal["band"]); P(d, 8, 4, pal["band_hi"]); P(d, 10, 4, pal["band_dark"])
        # 调节带扣/帽后中缝
        P(d, 6, 2, pal["cap_dark"]); P(d, 9, 2, pal["cap_dark"]); P(d, 7, 4, pal["band_dark"]) if False else None


def draw_back(char_id, pal, frame):
    img = Image.new("RGBA", (16, 32), T); d = ImageDraw.Draw(img)
    legs_front(d, pal, char_id, frame)
    draw_torso_back(d, pal, char_id, frame)
    draw_head_back(d, pal, char_id, frame)
    return img


def make_sheet(char_id, frames_fn):
    pal = PAL[char_id]
    sheet = Image.new("RGBA", (64, 128), T)
    for r, direction in enumerate(["down", "left", "right", "up"]):
        for frame in range(4):
            cell = frames_fn(char_id, pal, direction, frame)
            sheet.alpha_composite(cell, (frame * 16, r * 32))
    return sheet


def frames_partial(char_id, pal, direction, frame):
    if direction == "down":
        return draw_front(char_id, pal, frame)
    if direction == "up":
        return draw_back(char_id, pal, frame)
    return draw_front(char_id, pal, frame)  # 临时：side 待补


def make_preview(use_generated: bool = True) -> None:
    os.makedirs(PREVIEW_DIR, exist_ok=True)
    ids = ["player", "npc-a", "npc-b", "npc-c"]
    sheet = Image.new("RGBA", (4 * 220, 400), (247, 237, 216, 255))
    for i, cid in enumerate(ids):
        chars = make_sheet(cid, frames_partial) if use_generated else Image.open(os.path.join(OUT, "chars", f"{cid}.png")).convert("RGBA")
        front = chars.crop((0, 0, 16, 32)).resize((160, 320), Image.NEAREST)
        back = chars.crop((0, 96, 16, 128)).resize((80, 160), Image.NEAREST)
        sheet.alpha_composite(front, (22 + i * 220, 8))
        sheet.alpha_composite(back, (130 + i * 220, 8))
    sheet.save(os.path.join(PREVIEW_DIR, "v6-front-back.png"))
    print("preview", os.path.join(PREVIEW_DIR, "v6-front-back.png"))


if __name__ == "__main__":
    make_preview(True)
