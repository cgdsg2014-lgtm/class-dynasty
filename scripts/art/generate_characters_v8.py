#!/usr/bin/env python3
"""《班级王朝》角色美术重制 v8（原创程序像素，无 AI 生图；GPT 图仅作造型/配色参考，未复制任何像素）。

以用户提供的第二张角色设定参考为方向：
- 玩家：黑色头发、绿色校服、白衬衫、金领带/金胸针、细灰蓝框眼镜（仅玩家与 B 戴眼镜，A/C 不戴）；
- A：紫色长发、粉色大蝴蝶结、紫色开衫/白领/粉领结、百褶裙、白袜；
- B：棕色蓬松短发、深色圆框眼镜、棕黄开衫、白衬衫、锈红领带、深棕长裤；
- C：青绿色平顶校园帽（帽顶/金帽带/帽檐/徽章/后调节带）、深青短发、青绿制服、白 V 领、青绿百褶裙、青白短袜。
四方向分别绘制（左/右不整图翻转；侧面单镜片+镜腿、帽子/蝴蝶结按真实侧别处理）；四列动画只改腿/臂/眨眼，不跳变。
输出规格保持现有游戏兼容：chars/{id}.png 64×128（4 方向 × 4 帧，16×32/帧）；portrait 96×96（48 logical ×2）。
"""
from __future__ import annotations

import os
import sys
from PIL import Image, ImageDraw

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import generate_characters_v6 as base
import generate_characters_v7 as v7

T = base.T
PAL = base.PAL
OUT = base.OUT
PREVIEW_DIR = base.PREVIEW_DIR
R, P = base.R, base.P
WHITE = base.WHITE
MOUTH, MOUTH_D = base.MOUTH, base.MOUTH_D

# ---- 角色设定微调（参考第二张图；不复制图内像素） ----
PAL["player"].update(dict(
    hair=(38, 36, 52, 255), hair_hi=(104, 100, 134, 255), hair_sh=(22, 20, 32, 255),
    outline=(32, 28, 42, 255),
    glasses=(126, 134, 158, 255), glasses_hi=(208, 214, 232, 255), glasses_dark=(76, 82, 104, 255),
    iris=(64, 152, 112, 255), iris_light=(148, 214, 164, 255), iris_dark=(34, 94, 74, 255),
    outfit=(44, 118, 84, 255), outfit_hi=(94, 170, 126, 255), outfit_dark=(24, 74, 54, 255),
    accent=(246, 198, 92, 255), accent_hi=(255, 234, 168, 255), accent_dark=(170, 120, 46, 255),
    pants=(46, 60, 94, 255), pants_hi=(78, 96, 138, 255), pants_dark=(28, 38, 64, 255),
    shoes=(88, 58, 42, 255), shoes_hi=(158, 106, 70, 255),
))
PAL["npc-a"].update(dict(
    hair=(108, 76, 158, 255), hair_hi=(176, 142, 222, 255), hair_sh=(70, 48, 112, 255),
    outline=(56, 36, 70, 255),
    glasses=(120, 88, 136, 255), glasses_hi=(190, 156, 200, 255), glasses_dark=(70, 46, 86, 255),
    iris=(146, 106, 218, 255), iris_light=(220, 190, 252, 255), iris_dark=(92, 60, 150, 255),
    outfit=(152, 126, 210, 255), outfit_hi=(206, 186, 244, 255), outfit_dark=(100, 78, 154, 255),
    accent=(244, 128, 168, 255), accent_hi=(255, 198, 218, 255), accent_dark=(180, 78, 118, 255),
    skirt=(84, 60, 124, 255), skirt_hi=(132, 102, 178, 255), skirt_dark=(50, 34, 84, 255),
    sock=(252, 246, 238, 255), sock_sh=(208, 192, 190, 255),
    shoes=(72, 48, 66, 255), shoes_hi=(126, 88, 112, 255), shoes_dark=(44, 26, 40, 255),
))
PAL["npc-b"].update(dict(
    hair=(130, 86, 48, 255), hair_hi=(204, 156, 102, 255), hair_sh=(84, 52, 28, 255),
    outline=(54, 34, 24, 255),
    glasses=(46, 32, 26, 255), glasses_hi=(198, 152, 92, 255), glasses_dark=(26, 18, 14, 255),
    iris=(206, 136, 52, 255), iris_light=(255, 206, 112, 255), iris_dark=(128, 76, 32, 255),
    outfit=(208, 152, 78, 255), outfit_hi=(250, 204, 136, 255), outfit_dark=(144, 92, 40, 255),
    pants=(72, 56, 46, 255), pants_hi=(108, 88, 72, 255), pants_dark=(42, 32, 26, 255),
    accent=(174, 96, 52, 255), accent_hi=(232, 150, 92, 255), accent_dark=(108, 56, 30, 255),
))
PAL["npc-c"].update(dict(
    bottom="skirt",
    hair=(34, 96, 104, 255), hair_hi=(86, 156, 156, 255), hair_sh=(18, 64, 74, 255),
    outline=(20, 48, 58, 255),
    iris=(42, 154, 164, 255), iris_light=(144, 228, 220, 255), iris_dark=(22, 88, 112, 255),
    outfit=(50, 132, 134, 255), outfit_hi=(112, 190, 182, 255), outfit_dark=(26, 82, 94, 255),
    shirt=(254, 250, 240, 255), shirt_sh=(214, 206, 188, 255),
    cap=(48, 136, 136, 255), cap_hi=(134, 208, 196, 255), cap_dark=(22, 82, 94, 255),
    band=(244, 196, 98, 255), band_hi=(255, 234, 158, 255), band_dark=(164, 112, 44, 255),
    skirt=(46, 116, 124, 255), skirt_hi=(88, 160, 162, 255), skirt_dark=(24, 72, 84, 255),
    sock=(110, 182, 172, 255), sock_sh=(50, 118, 122, 255),
    shoes=(44, 44, 50, 255), shoes_hi=(100, 96, 108, 255), shoes_dark=(22, 20, 28, 255),
    belt=(28, 70, 78, 255),
))
# 眼镜调色：仅玩家/B 使用
PAL["player"]["glasses"] = (126, 134, 158, 255); PAL["player"]["glasses_hi"] = (208, 214, 232, 255); PAL["player"]["glasses_dark"] = (76, 82, 104, 255)
PAL["npc-b"]["glasses"] = (46, 32, 26, 255); PAL["npc-b"]["glasses_hi"] = (198, 152, 92, 255); PAL["npc-b"]["glasses_dark"] = (24, 16, 12, 255)


# ------------------------------------------------------------------ eyes
def eyes_open(d, pal, char_id, blink=False):
    lash = pal["lash"]
    if blink:
        R(d, 5, 7, 6, 7, lash); R(d, 9, 7, 10, 7, lash)
        return
    P(d, 5, 6, lash); P(d, 6, 6, lash); P(d, 9, 6, lash); P(d, 10, 6, lash)
    P(d, 5, 7, WHITE); P(d, 6, 7, pal["iris_light"]); P(d, 9, 7, pal["iris_light"]); P(d, 10, 7, WHITE)
    P(d, 5, 8, pal["iris"]); P(d, 6, 8, pal["iris_dark"]); P(d, 9, 8, pal["iris_dark"]); P(d, 10, 8, pal["iris"])
    if char_id == "npc-a":
        # A 的外眼角睫毛（1px，增加柔和感但不夸张）
        P(d, 4, 6, lash); P(d, 11, 6, lash)


def eyes_glasses(d, pal, char_id, blink=False):
    g, gh, gd = pal["glasses"], pal["glasses_hi"], pal["glasses_dark"]
    lash = pal["lash"]
    thick = char_id == "npc-b"
    # 镜框：上沿（y5）、外侧、下沿（y9）；B 更粗更黑，玩家细而浅
    R(d, 5, 5, 6, 5, g); R(d, 9, 5, 10, 5, g)
    P(d, 5, 5, gh)
    if thick:
        R(d, 9, 6, 9, 6, g); R(d, 4, 6, 4, 8, g); R(d, 11, 6, 11, 8, gd); R(d, 5, 9, 6, 9, g); R(d, 9, 9, 10, 9, g); R(d, 7, 6, 8, 6, g)
        P(d, 4, 5, g); P(d, 11, 5, g)
    else:
        P(d, 4, 6, g); P(d, 4, 7, g); P(d, 4, 8, gd); P(d, 11, 6, g); P(d, 11, 7, g); P(d, 11, 8, gd)
        R(d, 5, 9, 6, 9, g); R(d, 9, 9, 10, 9, g); P(d, 7, 6, g); P(d, 8, 6, gd)
    # 镜腿 → 耳朵
    P(d, 3, 7, g); P(d, 2, 7, gh); P(d, 1, 7, gd)
    P(d, 12, 7, g); P(d, 13, 7, gd); P(d, 14, 7, gd)
    if blink:
        R(d, 5, 7, 6, 7, lash); R(d, 9, 7, 10, 7, lash)
        return
    P(d, 5, 6, lash); P(d, 6, 6, lash); P(d, 9, 6, lash); P(d, 10, 6, lash)
    P(d, 5, 7, WHITE); P(d, 6, 7, pal["iris_light"]); P(d, 9, 7, pal["iris_light"]); P(d, 10, 7, WHITE)
    P(d, 5, 8, pal["iris"]); P(d, 6, 8, pal["iris_dark"]); P(d, 9, 8, pal["iris_dark"]); P(d, 10, 8, pal["iris"])


def draw_face(d, pal):
    v7.face_front(d, pal)


# ------------------------------------------------------------------ hair front
def hair_front(d, pal, char_id):
    H, hi, sh = pal["hair"], pal["hair_hi"], pal["hair_sh"]
    out = pal["outline"]
    if char_id == "player":
        # 黑色短发：顶部微翘 + 侧分刘海（刘海发梢停在 y5，露出细框眼镜上沿）
        R(d, 5, 1, 6, 1, out); R(d, 6, 1, 6, 1, H); P(d, 6, 1, hi)
        R(d, 9, 1, 10, 1, out); P(d, 9, 1, H); P(d, 10, 1, hi)
        R(d, 4, 2, 11, 2, out); R(d, 5, 2, 10, 2, H); R(d, 5, 2, 8, 2, hi); P(d, 9, 2, hi)
        R(d, 3, 3, 12, 3, out); R(d, 4, 3, 11, 3, H); R(d, 4, 3, 8, 3, hi); R(d, 10, 3, 11, 3, sh)
        R(d, 2, 4, 13, 4, out); R(d, 3, 4, 12, 4, H); R(d, 3, 4, 6, 4, hi); R(d, 10, 4, 12, 4, sh)
        # 侧分碎刘海：左侧长、右侧短，留出镜框
        P(d, 2, 5, out); R(d, 3, 5, 4, 5, H); P(d, 5, 5, sh); P(d, 8, 5, H); P(d, 9, 5, sh); R(d, 11, 5, 12, 5, H); P(d, 13, 5, out)
        P(d, 2, 6, out); P(d, 3, 6, H); P(d, 12, 6, sh); P(d, 13, 6, out)
        # 发束高光/暗部
        P(d, 7, 2, hi); P(d, 8, 3, sh); P(d, 9, 4, sh); P(d, 5, 4, hi); P(d, 11, 5, sh); P(d, 3, 6, sh)
        # 耳上鬓角
        P(d, 2, 6, out); P(d, 3, 6, H); P(d, 12, 6, sh)
    elif char_id == "npc-a":
        # 厚刘海（y5 整行）+ 中分发束 + 两侧长鬓发；粉蝴蝶结固定在角色左侧（画面右）
        R(d, 4, 2, 11, 2, out); R(d, 5, 2, 10, 2, H); R(d, 5, 2, 8, 2, hi)
        R(d, 3, 3, 12, 3, out); R(d, 4, 3, 11, 3, H); R(d, 4, 3, 8, 3, hi); R(d, 10, 3, 11, 3, sh)
        R(d, 2, 4, 13, 4, out); R(d, 3, 4, 12, 4, H); R(d, 3, 4, 7, 4, hi); R(d, 10, 4, 12, 4, sh)
        R(d, 2, 5, 13, 5, out); R(d, 3, 5, 12, 5, H); R(d, 4, 5, 7, 5, hi); R(d, 10, 5, 12, 5, sh)
        # 刘海发梢（y6）：两侧 + 中间一小束
        P(d, 3, 6, H); P(d, 4, 6, H); P(d, 7, 6, H); P(d, 8, 6, sh); P(d, 11, 6, H); P(d, 12, 6, sh)
        # 发丝层次
        P(d, 8, 2, sh); P(d, 9, 3, sh); P(d, 6, 4, hi); P(d, 11, 4, sh); P(d, 5, 5, sh); P(d, 12, 5, sh)
        # 耳后长发 x1-2 / x13-14 垂到肩下 y16
        R(d, 1, 9, 2, 16, H); P(d, 1, 9, out); P(d, 1, 16, out); P(d, 2, 16, out); P(d, 2, 15, sh)
        P(d, 1, 11, hi); P(d, 1, 12, hi); P(d, 2, 13, sh); P(d, 1, 15, sh)
        R(d, 13, 9, 14, 16, H); P(d, 14, 9, out); P(d, 13, 16, out); P(d, 14, 16, out); P(d, 13, 15, sh)
        P(d, 14, 11, sh); P(d, 14, 14, hi); P(d, 13, 13, sh)
        # 粉色大蝴蝶结（不挡脸）：两个环 + 结心 + 飘带
        R(d, 10, 2, 11, 3, pal["accent"]); R(d, 11, 2, 12, 3, pal["accent_hi"]); P(d, 10, 2, pal["accent_hi"]); P(d, 11, 3, pal["accent_dark"])
        R(d, 13, 2, 14, 3, pal["accent"]); P(d, 13, 2, pal["accent_hi"]); P(d, 14, 2, pal["accent"]); P(d, 14, 3, pal["accent_dark"])
        R(d, 12, 3, 13, 4, pal["accent_dark"]); P(d, 12, 3, pal["accent_hi"]); P(d, 13, 3, pal["accent_hi"]); P(d, 12, 4, pal["accent"])
        P(d, 11, 4, pal["accent"]); P(d, 12, 5, pal["accent_dark"]); P(d, 13, 5, pal["accent"]); P(d, 14, 4, pal["accent_dark"])
        # 蝴蝶结下方压 1px 暗色，避免与头发混在一起
        P(d, 11, 4, pal["accent_dark"])
    elif char_id == "npc-b":
        # 棕色蓬松短发：两撮翘发 + 圆润顶部，深色圆框眼镜
        R(d, 4, 1, 6, 1, out); R(d, 5, 1, 6, 1, H); P(d, 5, 1, hi)
        R(d, 9, 1, 11, 1, out); R(d, 9, 1, 10, 1, H); P(d, 10, 1, hi)
        R(d, 4, 2, 11, 2, out); R(d, 5, 2, 10, 2, H); R(d, 5, 2, 7, 2, hi); P(d, 9, 2, hi)
        R(d, 3, 3, 12, 3, out); R(d, 4, 3, 11, 3, H); R(d, 4, 3, 6, 3, hi); R(d, 10, 3, 11, 3, sh)
        R(d, 2, 4, 13, 4, out); R(d, 3, 4, 12, 4, H); R(d, 3, 4, 5, 4, hi); R(d, 10, 4, 12, 4, sh)
        # 碎刘海（y5）：不规则两撮，眼镜上沿不受遮挡
        P(d, 2, 5, out); R(d, 3, 5, 5, 5, H); P(d, 6, 5, sh); P(d, 8, 5, H); P(d, 9, 5, H); P(d, 11, 5, H); P(d, 12, 5, H); P(d, 13, 5, out)
        P(d, 2, 6, out); P(d, 3, 6, H); P(d, 12, 6, sh); P(d, 13, 6, out)
        P(d, 7, 2, hi); P(d, 8, 2, sh); P(d, 8, 3, sh); P(d, 9, 4, sh); P(d, 6, 4, sh); P(d, 11, 4, sh); P(d, 4, 5, sh)
        P(d, 2, 6, out); P(d, 3, 6, H); P(d, 12, 6, sh)
    else:
        # C：青绿平顶帽 + 帽下深青发型（y5 刘海整行、y6 发梢；耳下波波头 y9-11）
        R(d, 4, 1, 11, 1, out); R(d, 5, 1, 10, 1, pal["cap"]); R(d, 5, 1, 8, 1, pal["cap_hi"]); R(d, 9, 1, 10, 1, pal["cap_dark"])
        R(d, 3, 2, 12, 2, out); R(d, 4, 2, 11, 2, pal["cap"]); R(d, 4, 2, 7, 2, pal["cap_hi"]); R(d, 9, 2, 11, 2, pal["cap_dark"])
        R(d, 2, 3, 13, 3, out); R(d, 3, 3, 12, 3, pal["band_dark"]); R(d, 4, 3, 11, 3, pal["band"]); R(d, 4, 3, 7, 3, pal["band_hi"]); R(d, 9, 3, 11, 3, pal["band_dark"])
        # 帽徽：正中小金/青徽章 + 帽顶扣
        R(d, 7, 1, 8, 1, pal["band"]); P(d, 7, 1, pal["band_hi"]); P(d, 8, 1, pal["band_dark"])
        R(d, 7, 2, 8, 2, pal["band_dark"]); P(d, 7, 2, pal["band_hi"]); P(d, 8, 2, pal["band"])
        # 帽檐：宽出头部 2px，下缘暗、上缘亮
        R(d, 1, 4, 14, 4, out); R(d, 2, 4, 13, 4, pal["cap_dark"]); R(d, 3, 4, 9, 4, pal["cap"]); R(d, 4, 4, 7, 4, pal["cap_hi"]); P(d, 11, 4, pal["cap_dark"]); P(d, 12, 4, pal["cap_dark"])
        P(d, 2, 4, pal["cap"]); P(d, 13, 4, pal["cap_dark"])
        # 帽下刘海（y5）+ 发梢（y6）
        R(d, 2, 5, 13, 5, out); R(d, 3, 5, 12, 5, H); R(d, 4, 5, 6, 5, hi); R(d, 10, 5, 12, 5, sh)
        P(d, 2, 5, pal["cap_dark"]); P(d, 3, 5, pal["cap_dark"])  # 帽檐投影
        P(d, 3, 6, H); P(d, 4, 6, H); P(d, 7, 6, H); P(d, 8, 6, sh); P(d, 11, 6, H); P(d, 12, 6, sh)
        P(d, 6, 6, sh); P(d, 9, 6, sh)
        # 耳下波波头
        R(d, 1, 9, 2, 11, out); R(d, 1, 9, 2, 10, H); P(d, 2, 11, sh); P(d, 1, 9, out); P(d, 1, 11, out); P(d, 2, 10, hi)
        R(d, 13, 9, 14, 11, out); R(d, 13, 9, 14, 10, H); P(d, 13, 11, sh); P(d, 14, 11, out); P(d, 13, 10, sh)


def draw_head_front(d, pal, char_id, frame):
    draw_face(d, pal)
    hair_front(d, pal, char_id)
    blink = frame == 2
    if char_id in ("player", "npc-b"):
        eyes_glasses(d, pal, char_id, blink)
    else:
        eyes_open(d, pal, char_id, blink)
    # 镜腿压住鬓发落到耳朵（仅玩家/B）
    if char_id in ("player", "npc-b"):
        P(d, 3, 7, pal["glasses"]); P(d, 2, 7, pal["glasses_hi"]); P(d, 1, 7, pal["glasses_dark"])
        P(d, 12, 7, pal["glasses"]); P(d, 13, 7, pal["glasses_dark"]); P(d, 14, 7, pal["glasses_dark"])


# ------------------------------------------------------------------ legs & torso (front)
def legs_front(d, pal, char_id, frame):
    base.legs_front(d, pal, char_id, frame)
    if char_id == "npc-c":
        # 青绿短袜：袜口白边（y25）+ 袜身青绿（y26-28）
        dl = -1 if frame == 1 else 0
        dr = 1 if frame == 3 else 0
        for bx in (4 + dl, 9 + dr):
            R(d, bx, 25, bx + 1, 25, pal["shirt"])
            R(d, bx, 26, bx + 1, 28, pal["sock"]); R(d, bx + 1, 26, bx + 1, 28, pal["sock_sh"])
            P(d, bx, 26, pal["sock_sh"])


def torso_b_front(d, pal, frame):
    out, outfit, od, oh = pal["outline"], pal["outfit"], pal["outfit_dark"], pal["outfit_hi"]
    shirt, shd = pal["shirt"], pal["shirt_sh"]
    accent, ad, ah = pal["accent"], pal["accent_dark"], pal["accent_hi"]
    # silhouette (same as v6 body)
    R(d, 3, 13, 12, 21, out); R(d, 4, 13, 11, 20, outfit)
    R(d, 1, 14, 3, 21, out); R(d, 12, 14, 14, 21, out)
    R(d, 2, 15, 3, 20, outfit); R(d, 12, 15, 13, 20, outfit); R(d, 2, 14, 3, 14, outfit); R(d, 12, 14, 13, 14, outfit)
    P(d, 4, 14, od); P(d, 4, 15, od); P(d, 4, 18, od); P(d, 4, 19, od); P(d, 11, 14, od); P(d, 11, 15, od); P(d, 11, 18, od); P(d, 11, 19, od)
    R(d, 5, 13, 8, 13, oh); P(d, 4, 14, oh); P(d, 9, 13, oh)
    P(d, 2, 15, oh); P(d, 2, 16, oh); P(d, 2, 19, od); P(d, 2, 20, od); P(d, 13, 15, od); P(d, 13, 16, od); P(d, 13, 19, od); P(d, 13, 20, od)
    # 白衬衫 + 锈红领带
    R(d, 6, 13, 9, 14, shirt); R(d, 6, 15, 9, 15, shirt); R(d, 7, 16, 8, 16, shirt)
    P(d, 6, 13, shd); P(d, 9, 14, shd); P(d, 8, 15, shd); P(d, 8, 16, shd)
    P(d, 7, 14, ad); P(d, 8, 14, ad)
    R(d, 7, 15, 7, 18, accent); R(d, 8, 15, 8, 17, ad); P(d, 7, 15, ah); P(d, 7, 16, ah); P(d, 8, 18, accent)
    # 翻领：牛皮纸色开衫，深色领缘
    P(d, 5, 14, oh); P(d, 5, 15, outfit); P(d, 5, 16, ad); P(d, 10, 14, oh); P(d, 10, 15, outfit); P(d, 10, 16, ad)
    P(d, 6, 13, ad); P(d, 9, 13, ad)
    # 纽扣/口袋/胸针
    P(d, 6, 17, ad); P(d, 6, 19, ah); P(d, 9, 17, ad); P(d, 9, 19, ad)
    R(d, 5, 17, 6, 18, od); P(d, 5, 17, accent); P(d, 6, 18, ah)
    # 肘部/袖褶
    P(d, 4, 16, od); P(d, 11, 16, od); P(d, 11, 17, od)
    # belt + hands/cuffs
    R(d, 4, 21, 11, 21, out); R(d, 5, 21, 10, 21, pal["belt"]); P(d, 7, 21, accent); P(d, 8, 21, ad)
    R(d, 1, 20, 3, 22, out); R(d, 2, 20, 3, 21, pal["skin"]); P(d, 2, 20, pal["skin_hi"]); P(d, 3, 21, pal["skin_sh"])
    R(d, 12, 20, 14, 22, out); R(d, 12, 20, 13, 21, pal["skin"]); P(d, 13, 20, pal["skin_hi"]); P(d, 13, 21, pal["skin_sh"])
    P(d, 3, 19, ad); P(d, 12, 19, ad)
    if frame == 1:
        P(d, 2, 20, pal["skin"]); P(d, 12, 19, ad)
    elif frame == 3:
        P(d, 13, 20, pal["skin"]); P(d, 3, 19, ad)


def torso_c_front(d, pal, frame):
    out, outfit, od, oh = pal["outline"], pal["outfit"], pal["outfit_dark"], pal["outfit_hi"]
    shirt, shd = pal["shirt"], pal["shirt_sh"]
    accent, ad, ah = pal["accent"], pal["accent_dark"], pal["accent_hi"]
    band, bh, bd = pal["band"], pal["band_hi"], pal["band_dark"]
    R(d, 3, 13, 12, 21, out); R(d, 4, 13, 11, 20, outfit)
    R(d, 1, 14, 3, 21, out); R(d, 12, 14, 14, 21, out)
    R(d, 2, 15, 3, 20, outfit); R(d, 12, 15, 13, 20, outfit); R(d, 2, 14, 3, 14, outfit); R(d, 12, 14, 13, 14, outfit)
    P(d, 4, 14, od); P(d, 4, 15, od); P(d, 4, 18, od); P(d, 4, 19, od); P(d, 11, 14, od); P(d, 11, 15, od); P(d, 11, 18, od); P(d, 11, 19, od)
    R(d, 5, 13, 8, 13, oh); P(d, 4, 14, oh); P(d, 9, 13, oh)
    P(d, 2, 15, oh); P(d, 2, 16, oh); P(d, 2, 19, od); P(d, 2, 20, od); P(d, 13, 15, od); P(d, 13, 16, od); P(d, 13, 19, od); P(d, 13, 20, od)
    # 白衬衫 V 领 + 小白领
    R(d, 6, 13, 9, 13, shirt); R(d, 6, 14, 9, 15, shirt); R(d, 7, 16, 8, 16, shirt); R(d, 7, 17, 8, 17, shirt)
    P(d, 6, 13, shd); P(d, 9, 14, shd); P(d, 6, 15, shd); P(d, 8, 16, shd); P(d, 8, 17, shd)
    # 开衫门襟：深青边 + 金扣
    P(d, 5, 14, oh); P(d, 5, 15, oh); P(d, 5, 16, od); P(d, 5, 17, od)
    P(d, 10, 14, oh); P(d, 10, 15, od); P(d, 10, 16, od); P(d, 10, 17, od)
    P(d, 4, 18, od); P(d, 4, 19, od)
    # 金扣 + 左胸金徽 + 白袖口
    P(d, 6, 18, band); P(d, 6, 20, bh); P(d, 9, 18, bd); P(d, 9, 20, bd) if False else P(d, 9, 19, bd)
    R(d, 5, 16, 6, 17, bd); P(d, 5, 16, bh); P(d, 6, 17, band)
    R(d, 2, 19, 3, 19, shirt); R(d, 12, 19, 13, 19, shirt); P(d, 2, 18, shd); P(d, 13, 18, shd)
    # 领口金色小别针
    P(d, 7, 14, bh); P(d, 8, 14, band)
    # 袖褶
    P(d, 4, 16, od); P(d, 11, 16, od); P(d, 11, 17, od)
    R(d, 4, 21, 11, 21, out); R(d, 5, 21, 10, 21, pal["belt"]); P(d, 7, 21, band); P(d, 8, 21, bd)
    R(d, 1, 20, 3, 22, out); R(d, 2, 20, 3, 21, pal["skin"]); P(d, 2, 20, pal["skin_hi"]); P(d, 3, 21, pal["skin_sh"])
    R(d, 12, 20, 14, 22, out); R(d, 12, 20, 13, 21, pal["skin"]); P(d, 13, 20, pal["skin_hi"]); P(d, 13, 21, pal["skin_sh"])
    if frame == 1:
        P(d, 2, 20, pal["skin"]); P(d, 12, 19, shd)
    elif frame == 3:
        P(d, 13, 20, pal["skin"]); P(d, 3, 19, shd)


def draw_torso_front(d, pal, char_id, frame):
    if char_id == "npc-b":
        torso_b_front(d, pal, frame)
    elif char_id == "npc-c":
        torso_c_front(d, pal, frame)
    else:
        base.draw_torso_front(d, pal, char_id, frame)


def draw_front(char_id, pal, frame):
    img = Image.new("RGBA", (16, 32), T); d = ImageDraw.Draw(img)
    legs_front(d, pal, char_id, frame)
    draw_torso_front(d, pal, char_id, frame)
    draw_head_front(d, pal, char_id, frame)
    return img


# ------------------------------------------------------------------ back view
def torso_b_back(d, pal, frame):
    out, outfit, od, oh = pal["outline"], pal["outfit"], pal["outfit_dark"], pal["outfit_hi"]
    shirt, shd = pal["shirt"], pal["shirt_sh"]
    accent, ad, ah = pal["accent"], pal["accent_dark"], pal["accent_hi"]
    R(d, 3, 13, 12, 21, out); R(d, 4, 13, 11, 20, outfit)
    R(d, 1, 14, 3, 21, out); R(d, 12, 14, 14, 21, out)
    R(d, 2, 15, 3, 20, outfit); R(d, 12, 15, 13, 20, outfit); R(d, 2, 14, 3, 14, outfit); R(d, 12, 14, 13, 14, outfit)
    P(d, 4, 14, od); P(d, 4, 15, od); P(d, 4, 18, od); P(d, 4, 19, od); P(d, 11, 14, od); P(d, 11, 15, od); P(d, 11, 18, od); P(d, 11, 19, od)
    R(d, 5, 13, 8, 13, oh); P(d, 2, 15, oh); P(d, 2, 16, oh); P(d, 13, 15, od); P(d, 13, 19, od)
    P(d, 8, 16, od); P(d, 8, 17, od); P(d, 8, 18, od); P(d, 8, 19, od)
    R(d, 6, 13, 9, 14, shirt); R(d, 8, 13, 9, 14, shd); P(d, 6, 14, od); P(d, 9, 14, od)
    P(d, 6, 17, ad); P(d, 5, 18, oh); P(d, 10, 17, ad); P(d, 4, 16, oh); P(d, 4, 18, oh); P(d, 11, 19, od)
    R(d, 4, 21, 11, 21, out); R(d, 5, 21, 10, 21, pal["belt"]); P(d, 7, 21, accent); P(d, 8, 21, ad)
    R(d, 1, 20, 3, 22, out); R(d, 2, 20, 3, 21, pal["skin"]); P(d, 2, 20, pal["skin_hi"]); P(d, 3, 21, pal["skin_sh"])
    R(d, 12, 20, 14, 22, out); R(d, 12, 20, 13, 21, pal["skin"]); P(d, 13, 20, pal["skin_hi"]); P(d, 13, 21, pal["skin_sh"])
    P(d, 3, 19, ad); P(d, 12, 19, ad)
    if frame == 1:
        P(d, 2, 20, pal["skin"]); P(d, 4, 19, oh)
    elif frame == 3:
        P(d, 13, 20, pal["skin"]); P(d, 11, 19, oh)


def torso_c_back(d, pal, frame):
    out, outfit, od, oh = pal["outline"], pal["outfit"], pal["outfit_dark"], pal["outfit_hi"]
    shirt, shd = pal["shirt"], pal["shirt_sh"]
    band, bh, bd = pal["band"], pal["band_hi"], pal["band_dark"]
    R(d, 3, 13, 12, 21, out); R(d, 4, 13, 11, 20, outfit)
    R(d, 1, 14, 3, 21, out); R(d, 12, 14, 14, 21, out)
    R(d, 2, 15, 3, 20, outfit); R(d, 12, 15, 13, 20, outfit); R(d, 2, 14, 3, 14, outfit); R(d, 12, 14, 13, 14, outfit)
    P(d, 4, 14, od); P(d, 4, 15, od); P(d, 4, 18, od); P(d, 4, 19, od); P(d, 11, 14, od); P(d, 11, 15, od); P(d, 11, 18, od); P(d, 11, 19, od)
    R(d, 5, 13, 8, 13, oh); P(d, 2, 15, oh); P(d, 2, 16, oh); P(d, 13, 15, od); P(d, 13, 19, od)
    P(d, 8, 16, od); P(d, 8, 17, od); P(d, 8, 18, od); P(d, 8, 19, od); P(d, 5, 16, od); P(d, 5, 18, od); P(d, 10, 16, od); P(d, 10, 18, od)
    # 白色后领 + 青绿开衫后片
    R(d, 6, 13, 9, 13, shirt); R(d, 6, 14, 9, 14, shirt); R(d, 8, 13, 9, 14, shd); P(d, 6, 14, od); P(d, 9, 14, od)
    P(d, 5, 15, oh); P(d, 10, 15, oh); P(d, 7, 16, band); P(d, 6, 17, bd); P(d, 6, 19, bh); P(d, 9, 17, bd)
    R(d, 2, 19, 3, 19, shirt); R(d, 12, 19, 13, 19, shirt); P(d, 2, 18, shd); P(d, 13, 18, shd)
    R(d, 4, 21, 11, 21, out); R(d, 5, 21, 10, 21, pal["belt"]); P(d, 7, 21, band); P(d, 8, 21, bd)
    R(d, 1, 20, 3, 22, out); R(d, 2, 20, 3, 21, pal["skin"]); P(d, 2, 20, pal["skin_hi"]); P(d, 3, 21, pal["skin_sh"])
    R(d, 12, 20, 14, 22, out); R(d, 12, 20, 13, 21, pal["skin"]); P(d, 13, 20, pal["skin_hi"]); P(d, 13, 21, pal["skin_sh"])
    if frame == 1:
        P(d, 2, 20, pal["skin"]); P(d, 4, 19, oh)
    elif frame == 3:
        P(d, 13, 20, pal["skin"]); P(d, 11, 19, oh)


def draw_torso_back(d, pal, char_id, frame):
    if char_id == "npc-b":
        torso_b_back(d, pal, frame)
    elif char_id == "npc-c":
        torso_c_back(d, pal, frame)
    else:
        base.draw_torso_back(d, pal, char_id, frame)


def draw_head_back(d, pal, char_id, frame):
    H, hi, sh = pal["hair"], pal["hair_hi"], pal["hair_sh"]
    out = pal["outline"]; skin = pal["skin"]; shd = pal["skin_sh"]
    # 后颈 + 耳朵（不画镜片；仅玩家/B 保留镜腿末端 1px）
    R(d, 7, 12, 8, 12, shd); P(d, 7, 12, skin)
    R(d, 1, 7, 2, 8, skin); P(d, 2, 8, shd); R(d, 13, 7, 14, 8, skin); P(d, 13, 8, shd)
    if char_id in ("player", "npc-b"):
        P(d, 1, 7, pal["glasses_dark"]); P(d, 14, 7, pal["glasses_dark"]); P(d, 2, 7, pal["glasses"]); P(d, 13, 7, pal["glasses"])
    if char_id == "player":
        R(d, 5, 1, 6, 1, out); R(d, 6, 1, 6, 1, H); P(d, 6, 1, hi)
        R(d, 9, 1, 10, 1, out); P(d, 9, 1, H); P(d, 10, 1, hi)
        R(d, 4, 2, 11, 2, out); R(d, 5, 2, 10, 2, H); R(d, 5, 2, 8, 2, hi); P(d, 9, 2, hi)
        R(d, 3, 3, 12, 3, out); R(d, 4, 3, 11, 3, H); R(d, 4, 3, 8, 3, hi); R(d, 10, 3, 11, 3, sh)
        R(d, 2, 4, 13, 4, out); R(d, 3, 4, 12, 4, H); R(d, 3, 4, 6, 4, hi); R(d, 10, 4, 12, 4, sh)
        R(d, 2, 5, 13, 5, out); R(d, 3, 5, 12, 5, H); R(d, 3, 5, 5, 5, hi); R(d, 10, 5, 12, 5, sh)
        R(d, 2, 6, 13, 6, out); R(d, 3, 6, 12, 6, H); R(d, 4, 6, 5, 6, hi); R(d, 11, 6, 12, 6, sh)
        R(d, 3, 7, 12, 7, H); R(d, 3, 7, 5, 8, H); R(d, 10, 7, 12, 8, H)
        P(d, 2, 7, out); P(d, 13, 7, out)
        P(d, 6, 7, sh); P(d, 8, 7, sh); P(d, 4, 8, sh); P(d, 11, 8, sh)
        R(d, 5, 9, 10, 9, H); P(d, 5, 9, out); P(d, 10, 9, out); P(d, 6, 9, sh); P(d, 9, 9, sh); P(d, 7, 10, sh); P(d, 8, 10, sh)
        R(d, 6, 2, 8, 2, hi); P(d, 7, 3, hi); P(d, 8, 4, sh); P(d, 9, 5, sh); P(d, 5, 6, sh); P(d, 10, 6, sh)
    elif char_id == "npc-a":
        R(d, 4, 2, 11, 2, out); R(d, 5, 2, 10, 2, H); R(d, 5, 2, 8, 2, hi)
        R(d, 3, 3, 12, 3, out); R(d, 4, 3, 11, 3, H); R(d, 4, 3, 8, 3, hi); R(d, 10, 3, 11, 3, sh)
        R(d, 2, 4, 13, 4, out); R(d, 3, 4, 12, 4, H); R(d, 3, 4, 6, 4, hi); R(d, 10, 4, 12, 4, sh)
        R(d, 2, 5, 13, 13, out); R(d, 3, 5, 12, 13, H)
        R(d, 3, 14, 12, 15, out); R(d, 4, 14, 11, 14, H); R(d, 5, 15, 10, 15, H); R(d, 6, 16, 9, 16, H); P(d, 7, 17, sh); P(d, 8, 17, sh)
        R(d, 4, 5, 6, 6, hi); P(d, 4, 7, hi); P(d, 5, 8, hi); P(d, 6, 9, sh); P(d, 4, 11, hi); P(d, 5, 13, hi); P(d, 4, 14, sh)
        P(d, 8, 6, sh); P(d, 9, 8, sh); P(d, 10, 10, sh); P(d, 9, 12, sh); P(d, 8, 14, sh); P(d, 11, 11, hi); P(d, 11, 13, sh); P(d, 6, 14, sh); P(d, 7, 16, sh)
        R(d, 1, 9, 2, 16, H); P(d, 1, 9, out); P(d, 1, 16, out); P(d, 2, 16, out); P(d, 2, 15, sh); P(d, 1, 11, sh); P(d, 1, 13, sh)
        R(d, 13, 9, 14, 16, H); P(d, 14, 9, out); P(d, 13, 16, out); P(d, 14, 16, out); P(d, 13, 15, sh); P(d, 14, 12, sh); P(d, 14, 14, hi); P(d, 13, 13, sh)
        # 粉色大蝴蝶结，固定在角色左侧（背面在画面左）
        R(d, 2, 2, 3, 3, pal["accent"]); R(d, 2, 2, 3, 3, pal["accent"]); P(d, 2, 2, pal["accent_hi"]); P(d, 3, 3, pal["accent_dark"])
        R(d, 5, 2, 6, 3, pal["accent"]); P(d, 5, 2, pal["accent_hi"]); P(d, 6, 2, pal["accent"]); P(d, 6, 3, pal["accent_dark"])
        R(d, 4, 3, 5, 4, pal["accent_dark"]); P(d, 4, 3, pal["accent_hi"]); P(d, 5, 3, pal["accent_hi"]); P(d, 4, 4, pal["accent"])
        P(d, 3, 4, pal["accent"]); P(d, 4, 5, pal["accent_dark"]); P(d, 5, 5, pal["accent"]); P(d, 6, 4, pal["accent_dark"])
    elif char_id == "npc-b":
        R(d, 4, 1, 6, 1, out); R(d, 5, 1, 6, 1, H); P(d, 5, 1, hi)
        R(d, 9, 1, 11, 1, out); R(d, 9, 1, 10, 1, H); P(d, 10, 1, hi)
        R(d, 4, 2, 11, 2, out); R(d, 5, 2, 10, 2, H); R(d, 5, 2, 7, 2, hi); P(d, 9, 2, hi)
        R(d, 3, 3, 12, 3, out); R(d, 4, 3, 11, 3, H); R(d, 4, 3, 6, 3, hi); R(d, 10, 3, 11, 3, sh)
        R(d, 2, 4, 13, 4, out); R(d, 3, 4, 12, 4, H); R(d, 3, 4, 5, 4, hi); R(d, 10, 4, 12, 4, sh)
        R(d, 2, 5, 13, 5, out); R(d, 3, 5, 12, 5, H); R(d, 3, 5, 5, 5, hi); R(d, 10, 5, 12, 5, sh)
        R(d, 2, 6, 13, 6, out); R(d, 3, 6, 12, 6, H); R(d, 3, 6, 4, 6, hi); R(d, 11, 6, 12, 6, sh)
        R(d, 3, 7, 12, 7, H); R(d, 3, 7, 5, 8, H); R(d, 10, 7, 12, 8, H); P(d, 2, 7, out); P(d, 13, 7, out)
        P(d, 6, 7, sh); P(d, 8, 7, sh); P(d, 4, 8, sh); P(d, 11, 8, sh)
        R(d, 5, 9, 10, 9, H); P(d, 5, 9, out); P(d, 10, 9, out); P(d, 6, 9, sh); P(d, 9, 9, sh); P(d, 7, 10, sh); P(d, 8, 10, sh)
        P(d, 7, 2, hi); P(d, 8, 3, sh); P(d, 9, 4, sh); P(d, 8, 5, sh); P(d, 5, 6, sh); P(d, 10, 6, sh); P(d, 6, 8, hi)
    else:
        # C：后脑深青短发 + 青绿平顶帽背面（帽顶/金帽带/后调节带/帽檐两角）
        R(d, 2, 5, 13, 5, out); R(d, 3, 5, 12, 5, H); R(d, 3, 5, 5, 5, hi); R(d, 10, 5, 12, 5, sh)
        R(d, 2, 6, 13, 6, out); R(d, 3, 6, 12, 6, H); R(d, 4, 6, 5, 6, hi); R(d, 11, 6, 12, 6, sh)
        R(d, 3, 7, 12, 7, H); R(d, 3, 7, 5, 8, H); R(d, 10, 7, 12, 8, H); P(d, 2, 7, out); P(d, 13, 7, out)
        P(d, 6, 7, sh); P(d, 8, 7, sh); P(d, 4, 8, sh); P(d, 11, 8, sh)
        R(d, 5, 9, 10, 9, H); P(d, 5, 9, out); P(d, 10, 9, out); P(d, 6, 9, sh); P(d, 9, 9, sh); P(d, 7, 10, sh); P(d, 8, 10, sh)
        R(d, 1, 9, 2, 11, out); R(d, 1, 9, 2, 10, H); P(d, 2, 11, sh); P(d, 1, 9, out); P(d, 1, 11, out)
        R(d, 13, 9, 14, 11, out); R(d, 13, 9, 14, 10, H); P(d, 13, 11, sh); P(d, 14, 11, out)
        # 帽子
        R(d, 4, 1, 11, 1, out); R(d, 5, 1, 10, 1, pal["cap"]); R(d, 5, 1, 8, 1, pal["cap_hi"]); R(d, 9, 1, 10, 1, pal["cap_dark"])
        R(d, 3, 2, 12, 2, out); R(d, 4, 2, 11, 2, pal["cap"]); R(d, 4, 2, 7, 2, pal["cap_hi"]); R(d, 9, 2, 11, 2, pal["cap_dark"])
        R(d, 2, 3, 13, 3, out); R(d, 3, 3, 12, 3, pal["band_dark"]); R(d, 4, 3, 11, 3, pal["band"]); R(d, 4, 3, 7, 3, pal["band_hi"]); R(d, 9, 3, 11, 3, pal["band_dark"])
        R(d, 7, 1, 8, 1, pal["band"]); P(d, 7, 1, pal["band_hi"]); P(d, 8, 1, pal["band_dark"])
        # 后调节带（y4）+ 两侧帽檐角
        R(d, 1, 4, 4, 4, out); R(d, 2, 4, 3, 4, pal["cap"]); P(d, 2, 4, pal["cap_hi"]); R(d, 3, 4, 4, 4, pal["cap_dark"])
        R(d, 11, 4, 14, 4, out); R(d, 11, 4, 12, 4, pal["cap_dark"]); R(d, 13, 4, 13, 4, pal["cap"])
        R(d, 4, 4, 11, 4, pal["cap_dark"]); R(d, 5, 4, 9, 4, pal["band_dark"]); P(d, 7, 4, pal["band"]); P(d, 8, 4, pal["band_hi"]); P(d, 10, 4, pal["band_dark"])
        P(d, 6, 2, pal["cap_dark"]); P(d, 9, 2, pal["cap_dark"])


def draw_back(char_id, pal, frame):
    img = Image.new("RGBA", (16, 32), T); d = ImageDraw.Draw(img)
    legs_front(d, pal, char_id, frame)
    draw_torso_back(d, pal, char_id, frame)
    draw_head_back(d, pal, char_id, frame)
    return img


# ------------------------------------------------------------------ sides (left & right drawn from separate geometry passes; no bitmap flip)
class Geo:
    """侧面几何坐标映射：facing='right' 直接用设计坐标；'left' 用 15-x 映射，但光影/配饰由调用方按朝向单独处理。"""
    def __init__(self, d, facing):
        self.d = d; self.facing = facing
    def x(self, x):
        return 15 - x if self.facing == "left" else x
    def r(self, x1, y1, x2, y2, c):
        a, b = self.x(x1), self.x(x2)
        base.R(self.d, min(a, b), y1, max(a, b), y2, c)
    def p(self, x, y, c):
        base.P(self.d, self.x(x), y, c)


def side_shoe(g, pal, x, y, facing):
    # 鞋头朝面向方向：先按设计（朝右）画，Geo 负责转左；鞋长 4-5px
    g.r(x - 1, y, x + 2, y + 1, pal["outline"])
    g.r(x, y, x + 2, y, pal["shoes"])
    g.r(x, y + 1, x + 2, y + 1, pal["shoes"])
    g.p(x, y, pal["shoes_hi"]); g.p(x + 1, y, pal["shoes_hi"])
    g.p(x, y + 1, pal["shoes"]); g.p(x + 1, y + 1, pal["shoes_dark"]); g.p(x + 2, y + 1, pal["shoes_dark"])
    g.r(x - 1, y + 2, x + 2, y + 2, pal["outline"])


def legs_side(g, pal, char_id, frame, facing):
    # 侧面步态：中性 后腿x=5 前腿x=8；frame1 前腿前伸；frame3 后腿后伸
    if frame == 1:
        back_x, front_x = 4, 9
    elif frame == 3:
        back_x, front_x = 6, 8
    else:
        back_x, front_x = 5, 8
    if pal["bottom"] == "skirt":
        g.r(4, 22, 12, 22, pal["outline"]); g.r(5, 22, 11, 22, pal["skirt_hi"])
        g.r(3, 23, 13, 24, pal["outline"]); g.r(4, 23, 12, 24, pal["skirt"]); g.r(4, 24, 12, 24, pal["skirt_dark"])
        g.p(5, 23, pal["skirt_hi"]); g.p(8, 23, pal["skirt_dark"]); g.p(10, 23, pal["skirt_hi"]); g.p(9, 24, pal["skirt"])
        # 两条小腿（侧面只露前后腿各一条）
        for bx in (back_x, front_x):
            g.r(bx - 1, 25, bx + 1, 28, pal["outline"])
            g.r(bx, 25, bx + 1, 28, pal["sock"]); g.p(bx + 1, 27, pal["sock_sh"])
            if char_id == "npc-c":
                g.r(bx, 25, bx + 1, 25, pal["shirt"])
            side_shoe(g, pal, bx - 1, 29, facing)
        return
    # 长裤：髋部 + 前后腿
    g.r(4, 22, 12, 23, pal["outline"]); g.r(5, 22, 11, 23, pal["pants"])
    g.p(7, 22, pal["pants_hi"]); g.p(8, 22, pal["pants_dark"])
    g.r(4, 23, 12, 23, pal["pants"]); g.r(4, 23, 12, 23, pal["pants"])
    g.p(4, 23, pal["pants_dark"]); g.p(12, 23, pal["pants_dark"])
    for bx in (back_x, front_x):
        g.r(bx - 1, 24, bx + 2, 28, pal["outline"]); g.r(bx, 24, bx + 2, 28, pal["pants"])
        g.r(bx + 2, 24, bx + 2, 28, pal["pants_dark"]); g.p(bx, 25, pal["pants_hi"])
        side_shoe(g, pal, bx - 1, 29, facing)


def head_side(g, pal, char_id, frame, facing):
    out = pal["outline"]; H, hi, sh = pal["hair"], pal["hair_hi"], pal["hair_sh"]
    skin, shd, skh = pal["skin"], pal["skin_sh"], pal["skin_hi"]
    lash = pal["lash"]
    # 后层长/短侧发（A 长发在肩后、C 波波头）
    if char_id == "npc-a":
        g.r(1, 9, 4, 16, out); g.r(2, 9, 3, 16, H); g.p(2, 11, hi); g.p(2, 14, sh); g.p(3, 16, sh)
        g.r(1, 16, 3, 17, out); g.r(2, 16, 2, 17, H) if False else None
    elif char_id == "npc-c":
        g.r(1, 9, 4, 11, out); g.r(2, 9, 3, 11, H); g.p(2, 10, hi); g.p(3, 11, sh)
    # 头部/脸（面朝右设计）：脸 x7..12, y5..10, 鼻尖 x13 y9, 下颌 y11
    g.r(7, 5, 12, 5, out); g.r(6, 6, 12, 10, out); g.r(7, 11, 11, 11, out)
    g.r(7, 5, 12, 5, skin); g.r(7, 6, 12, 10, skin); g.r(8, 11, 11, 11, skin)
    g.p(12, 10, shd); g.p(11, 11, shd); g.p(6, 10, shd); g.p(13, 9, skin); g.p(13, 10, shd); g.p(12, 8, skh) if False else None
    # 耳朵（近侧）
    g.r(6, 7, 7, 8, skin); g.p(7, 8, shd); g.p(6, 6, out); g.p(6, 9, out)
    # 眼睛：近侧单眼 x9..10；眼镜只在玩家/B
    g.r(9, 6, 10, 6, lash)
    if frame == 2:
        g.r(9, 7, 10, 7, lash)
    else:
        g.p(9, 7, WHITE); g.p(10, 7, pal["iris_light"]); g.p(9, 8, pal["iris"]); g.p(10, 8, pal["iris_dark"])
    if char_id in ("player", "npc-b"):
        gp, gh, gd = pal["glasses"], pal["glasses_hi"], pal["glasses_dark"]
        thickness = char_id == "npc-b"
        g.p(9, 5, gp); g.p(10, 5, gp); g.p(8, 5, gp)
        g.p(12, 6, gp); g.p(12, 7, gp); g.p(12, 8, gd)
        g.p(8, 6, gp); g.p(8, 7, gp); g.p(8, 8, gd)
        g.p(9, 9, gp); g.p(10, 9, gp); g.p(9, 6, lash); g.p(10, 6, lash) if False else None
        # 镜腿从镜框后缘到耳朵
        g.p(7, 6, gp); g.p(6, 6, gp) if False else None
        g.p(7, 6, gp); g.p(6, 7, gh)
        g.p(8, 5, gh)
    # 鼻子/嘴/腮红
    g.p(8, 9, shd) if False else None
    g.p(12, 11, out) if False else g.p(11, 10, MOUTH); g.p(12, 10, MOUTH_D)
    g.p(11, 8, pal["blush"])
    # 头发（顶部 y2-4 + 后脑 + 侧发；A 长、B 乱、C 帽下波波、玩家短）
    if char_id == "player":
        g.r(5, 1, 6, 1, out); g.p(6, 1, H); g.p(6, 1, hi)
        g.r(9, 1, 10, 1, out); g.p(9, 1, H); g.p(10, 1, hi)
        g.r(4, 2, 11, 2, out); g.r(5, 2, 10, 2, H); g.r(5, 2, 8, 2, hi)
        g.r(3, 3, 12, 3, out); g.r(4, 3, 11, 3, H); g.r(4, 3, 8, 3, hi)
        g.r(2, 4, 13, 4, out); g.r(3, 4, 9, 4, H); g.r(10, 4, 12, 4, sh)
        g.r(2, 5, 8, 5, out); g.r(3, 5, 7, 5, H); g.r(3, 5, 5, 5, hi)
        g.r(2, 5, 2, 8, out); g.r(3, 5, 8, 8, H); g.r(7, 5, 7, 5, H) if False else None
        g.r(4, 9, 7, 9, H); g.r(5, 10, 7, 10, H); g.p(6, 10, sh)
        # 刘海/鬓角（侧面少量）
        g.r(8, 5, 9, 5, H); g.p(8, 6, H); g.p(9, 5, sh)
        g.p(4, 6, hi); g.p(5, 7, hi); g.p(6, 8, sh); g.p(7, 9, sh)
    elif char_id == "npc-a":
        g.r(4, 2, 11, 2, out); g.r(5, 2, 10, 2, H); g.r(5, 2, 8, 2, hi)
        g.r(3, 3, 12, 3, out); g.r(4, 3, 11, 3, H); g.r(4, 3, 8, 3, hi); g.r(10, 3, 11, 3, sh)
        g.r(2, 4, 13, 4, out); g.r(3, 4, 9, 4, H); g.r(10, 4, 12, 4, sh)
        g.r(2, 5, 9, 5, out); g.r(3, 5, 8, 5, H); g.r(3, 5, 6, 5, hi); g.r(4, 6, 9, 8, H)
        g.r(4, 9, 8, 10, H); g.p(7, 10, sh); g.p(8, 8, sh); g.p(4, 7, hi)
        # 刘海斜向侧脸
        g.r(8, 5, 9, 5, H); g.p(9, 6, H); g.p(9, 7, H); g.p(10, 6, sh)
        # 长发后片（x1..4,y9..16）
        g.r(1, 9, 4, 16, out); g.r(2, 9, 3, 16, H); g.p(2, 11, hi); g.p(2, 14, sh); g.p(3, 16, sh)
        # 蝴蝶结：右侧面（角色右脸可见）在远侧，只露一点粉色；左侧面在近侧（由调用方补）
        if facing == "right":
            g.r(4, 3, 5, 4, pal["accent"]); g.p(4, 3, pal["accent_hi"]); g.p(5, 4, pal["accent_dark"])
        else:
            g.r(4, 2, 5, 2, pal["accent_hi"]); g.r(4, 3, 6, 4, pal["accent"]); g.r(6, 3, 7, 4, pal["accent_dark"]); g.p(5, 3, pal["accent_hi"]); g.p(5, 4, pal["accent_dark"]); g.p(5, 5, pal["accent"]); g.p(6, 5, pal["accent_dark"])
    elif char_id == "npc-b":
        g.r(4, 1, 6, 1, out); g.r(5, 1, 6, 1, H); g.p(5, 1, hi)
        g.r(9, 1, 11, 1, out); g.r(9, 1, 10, 1, H); g.p(10, 1, hi)
        g.r(4, 2, 11, 2, out); g.r(5, 2, 10, 2, H); g.r(5, 2, 7, 2, hi); g.p(9, 2, hi)
        g.r(3, 3, 12, 3, out); g.r(4, 3, 11, 3, H); g.r(4, 3, 6, 3, hi); g.r(10, 3, 11, 3, sh)
        g.r(2, 4, 13, 4, out); g.r(3, 4, 10, 4, H); g.r(10, 4, 12, 4, sh)
        g.r(2, 5, 8, 5, out); g.r(3, 5, 8, 5, H); g.r(3, 5, 5, 5, hi)
        g.r(2, 5, 2, 8, out); g.r(3, 5, 8, 8, H); g.p(8, 5, H); g.p(9, 5, H); g.p(9, 6, H); g.p(8, 7, sh)
        g.r(4, 9, 8, 9, H); g.r(5, 10, 8, 10, H); g.p(6, 10, sh); g.p(7, 10, sh)
        g.p(4, 6, hi); g.p(5, 7, hi); g.p(6, 8, sh); g.p(7, 9, sh); g.p(8, 8, sh)
    else:
        # C：帽下深青波波头（后脑）+ 青绿平顶帽（侧面：帽檐向前伸）
        g.r(2, 5, 8, 5, out); g.r(3, 5, 8, 5, H); g.r(3, 5, 5, 5, hi)
        g.r(2, 5, 2, 8, out); g.r(3, 5, 8, 8, H); g.p(8, 5, H); g.p(9, 5, H); g.p(9, 6, H); g.p(8, 7, sh)
        g.r(4, 9, 8, 10, H); g.r(5, 11, 8, 11, H); g.p(6, 11, sh); g.p(7, 10, sh)
        g.r(1, 9, 2, 11, H); g.r(1, 9, 2, 11, H); g.p(1, 11, out); g.p(2, 11, sh)
        g.p(4, 6, hi); g.p(5, 7, hi); g.p(6, 8, sh); g.p(7, 9, sh)
        # 帽子：平顶（y1-2）+ 金帽带（y3）+ 向前的帽檐（y4 前伸到 x=14）
        g.r(4, 1, 11, 1, out); g.r(5, 1, 10, 1, pal["cap"]); g.r(5, 1, 8, 1, pal["cap_hi"]); g.r(9, 1, 10, 1, pal["cap_dark"])
        g.r(3, 2, 12, 2, out); g.r(4, 2, 11, 2, pal["cap"]); g.r(4, 2, 7, 2, pal["cap_hi"]); g.r(9, 2, 11, 2, pal["cap_dark"])
        g.r(2, 3, 13, 3, out); g.r(3, 3, 12, 3, pal["band_dark"]); g.r(4, 3, 11, 3, pal["band"]); g.r(4, 3, 7, 3, pal["band_hi"]); g.r(9, 3, 11, 3, pal["band_dark"])
        g.r(1, 4, 14, 4, out); g.r(2, 4, 13, 4, pal["cap_dark"]); g.r(3, 4, 10, 4, pal["cap"]); g.r(4, 4, 7, 4, pal["cap_hi"]); g.r(11, 4, 13, 4, pal["cap_dark"])
        # 帽徽在侧面偏前
        g.r(10, 2, 11, 2, pal["band_dark"]); g.p(10, 2, pal["band_hi"]); g.p(11, 2, pal["band"]); g.p(10, 3, pal["band_hi"])
        # 帽檐/帽带下阴影
        g.p(3, 5, pal["cap_dark"]); g.p(4, 5, pal["cap_dark"]); g.p(2, 5, pal["cap_dark"])


def draw_side(char_id, pal, frame, facing):
    img = Image.new("RGBA", (16, 32), T); d = ImageDraw.Draw(img)
    g = Geo(d, facing)
    legs_side(g, pal, char_id, frame, facing)
    # 躯干（侧面）：x4..12，肩 y13，腰带 y21，白衬衫/开衫前襟
    out = pal["outline"]; outfit, od, oh = pal["outfit"], pal["outfit_dark"], pal["outfit_hi"]
    H, hi, sh = pal["hair"], pal["hair_hi"], pal["hair_sh"]
    shirt, shd = pal["shirt"], pal["shirt_sh"]
    accent, ad, ah = pal["accent"], pal["accent_dark"], pal["accent_hi"]
    band, bh, bd = (pal["band"], pal["band_hi"], pal["band_dark"]) if char_id == "npc-c" else (accent, ah, ad)
    g.r(4, 13, 12, 21, out); g.r(5, 13, 11, 13, out); g.r(5, 13, 11, 20, outfit); g.r(5, 13, 11, 13, outfit)
    g.r(4, 15, 4, 20, out); g.r(5, 15, 11, 20, outfit)
    g.p(5, 14, oh); g.p(6, 14, oh); g.p(5, 15, od); g.p(11, 14, od); g.p(11, 15, od); g.p(11, 18, od); g.p(11, 19, od)
    # 前襟白衬衫/领带/领结/开衫边（右缘 x10-12）
    if char_id == "player":
        g.r(10, 14, 11, 17, shirt); g.p(10, 14, shd); g.p(11, 14, shd)
        g.r(11, 15, 11, 18, accent); g.p(11, 15, ad); g.p(11, 16, ah); g.p(11, 19, ad)
        g.p(9, 14, oh); g.p(9, 15, accent); g.p(9, 16, ad)
        g.p(5, 18, accent); g.p(5, 20, ah)
    elif char_id == "npc-a":
        g.r(10, 14, 11, 16, shirt); g.p(11, 15, shd)
        g.r(9, 14, 10, 15, accent); g.p(9, 14, ah); g.p(10, 15, ad); g.p(10, 16, accent); g.p(10, 17, ad)
        g.p(8, 14, oh); g.p(8, 16, ah); g.p(8, 18, ah)
    elif char_id == "npc-b":
        g.r(10, 14, 11, 16, shirt); g.p(11, 15, shd)
        g.r(11, 15, 11, 18, accent); g.p(11, 15, ad); g.p(11, 16, ah); g.p(11, 19, ad)
        g.p(9, 14, oh); g.p(9, 15, accent); g.p(9, 16, ad); g.p(5, 18, ad); g.p(5, 20, ah)
    else:
        g.r(10, 14, 11, 16, shirt); g.p(11, 15, shd); g.p(10, 17, shirt)
        g.p(9, 14, oh); g.p(9, 15, od); g.p(9, 16, bd); g.p(5, 18, band); g.p(5, 20, bh)
        g.r(3, 20, 3, 20, shirt); g.p(11, 20, shirt) if False else None
    # 近侧手臂（袖子 + 白/深袖口 + 手掌）
    g.r(5, 15, 9, 21, out); g.r(6, 16, 8, 20, oh); g.r(6, 16, 8, 16, oh); g.r(6, 17, 8, 20, outfit)
    g.p(6, 17, oh); g.p(6, 18, od); g.p(8, 17, od) if False else None
    g.r(6, 20, 8, 21, shirt if char_id in ("player", "npc-c") else outfit_dark) if False else None
    # 袖口线
    g.r(6, 20, 8, 20, shirt if char_id in ("player", "npc-c") else od)
    # 手掌
    g.r(6, 20, 8, 22, out); g.r(7, 20, 8, 21, pal["skin"]); g.p(7, 20, pal["skin_hi"]); g.p(8, 21, pal["skin_sh"])
    # 腰带
    g.r(4, 21, 12, 21, out); g.r(5, 21, 11, 21, pal["belt"]); g.p(8, 21, accent); g.p(9, 21, ad)
    # 手臂摆动（只改手掌附近的 1px 关系，保持整体外观不跳）
    if frame == 1:
        g.p(7, 22, pal["skin"]); g.p(5, 19, od)
    elif frame == 3:
        g.p(8, 22, pal["skin"]); g.p(5, 19, oh)
    # 头部（含后层长发/帽/眼镜/蝴蝶结）
    head_side(g, pal, char_id, frame, facing)
    # ---- 朝向专属补光/遮挡（保证左右不是简单镜像） ----
    if facing == "right":
        # 光源在左上：后脑/帽顶高光，面部右缘暗
        base.P(d, 4, 2, hi); base.P(d, 5, 3, hi); base.P(d, 6, 4, hi)
        if char_id == "npc-a":
            # 右侧面（角色右脸可见）蝴蝶结在远侧，只露粉边（已在 head_side 画）
            base.P(d, 5, 6, sh); base.P(d, 5, 7, sh)
        if char_id == "npc-c":
            base.P(d, 4, 1, pal["cap_hi"]); base.P(d, 5, 1, pal["cap_hi"]); base.P(d, 4, 2, pal["cap_hi"])
        if char_id in ("player", "npc-b"):
            base.P(d, 9, 5, pal["glasses_hi"]); base.P(d, 7, 6, pal["glasses"])
        base.P(d, 12, 12, None) if False else None
    else:
        # 左朝向：面/前襟朝左，受光；在画面左侧补额/发/领口高光
        base.P(d, 11, 2, hi); base.P(d, 10, 3, hi); base.P(d, 9, 4, hi)
        if char_id == "npc-a":
            # 左侧面：蝴蝶结在近侧（已由 head_side 画出较大的结与飘带），近侧再点高光
            base.P(d, 10, 2, pal["accent_hi"])
        if char_id == "npc-c":
            base.P(d, 11, 1, pal["cap_hi"]); base.P(d, 10, 1, pal["cap_hi"]); base.P(d, 11, 2, pal["cap_hi"])
        if char_id in ("player", "npc-b"):
            base.P(d, 6, 5, pal["glasses_hi"]); base.P(d, 8, 6, pal["glasses_hi"])
    return img


# ------------------------------------------------------------------ sheets
def frames_fn(char_id, pal, direction, frame):
    if direction == "down":
        return draw_front(char_id, pal, frame)
    if direction == "up":
        return draw_back(char_id, pal, frame)
    if direction == "left":
        return draw_side(char_id, pal, frame, "left")
    return draw_side(char_id, pal, frame, "right")


def make_sheet(char_id):
    pal = PAL[char_id]
    sheet = Image.new("RGBA", (64, 128), T)
    for r, direction in enumerate(["down", "left", "right", "up"]):
        for frame in range(4):
            sheet.alpha_composite(frames_fn(char_id, pal, direction, frame), (frame * 16, r * 32))
    return sheet


def preview():
    os.makedirs(PREVIEW_DIR, exist_ok=True)
    ids = ["player", "npc-a", "npc-b", "npc-c"]
    # all frames large
    allimg = Image.new("RGBA", (4 * 280, 580), (247, 237, 216, 255))
    for i, cid in enumerate(ids):
        sheet = make_sheet(cid)
        allimg.alpha_composite(sheet.resize((256, 512), Image.NEAREST), (10 + i * 280, 30))
    allimg.save(os.path.join(PREVIEW_DIR, "v8-allframes.png"))
    # front/back at 5x
    sheet = Image.new("RGBA", (4 * 200, 380), (247, 237, 216, 255))
    for i, cid in enumerate(ids):
        chars = make_sheet(cid)
        front = chars.crop((0, 0, 16, 32)).resize((160, 320), Image.NEAREST)
        back = chars.crop((0, 96, 16, 128)).resize((80, 160), Image.NEAREST)
        sheet.alpha_composite(front, (16 + i * 200, 10))
        sheet.alpha_composite(back, (118 + i * 200, 10))
    sheet.save(os.path.join(PREVIEW_DIR, "v8-front-back.png"))
    print("v8 previews written")


if __name__ == "__main__":
    preview()
