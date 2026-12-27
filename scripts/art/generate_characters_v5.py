#!/usr/bin/env python3
"""《班级王朝》角色美术重制 v5 —— 原创程序像素绘制（无 AI、无外部素材）。

v5 针对美术审查意见重做：
- 统一四角色头身比例（头 12px 高、颈 1px、躯干 8px、腰 1px、腿 6px、鞋 3px，全身 31px）；
- 五官分区明确：刘海只占第 5 行（少量发梢到第 6 行），眉毛/眼镜第 6 行、眼睛 7-9 行、鼻 10 行、嘴 11 行、下巴 12 行；
- 四人均佩戴结构统一、左右对称的细框眼镜（正面双镜框同高同宽、鼻梁/镜腿连接耳朵；侧面单镜片+镜腿；背面不画镜片）；
- 头发由"大矩形"改为顶部弧线+侧发+分束刘海+高光/暗部，角色各有辨识度；
- 脖子/肩膀/手臂/袖口/手掌/腰带/裤腿/鞋重新分件，手不再吃进躯干；
- C 角色改为青绿色校园帽（帽顶/帽带/帽檐/徽章/后调节带），头发在帽下露出，与制服区分；
- A 角色粉色蝴蝶结固定在角色左侧发侧（正面画面右、背面画面左），侧面按左右视角正确处理；
- 左/右侧面分别绘制（不使用整图水平翻转）；光照统一为左上光源，各朝向另画高光/暗部。

输出：chars/{id}.png 64×128（下/左/右/上 × 4 帧，16×32/帧）；portraits/{id}.png 48×48。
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
MOUTH = (178, 98, 96, 255)
MOUTH_D = (132, 68, 74, 255)

# ------------------------------------------------------------------ palettes
PAL = {
    "player": dict(
        name="绿色校服男生", style="short", bottom="pants",
        outline=(34, 30, 42, 255),
        hair=(26, 26, 36, 255), hair_hi=(76, 80, 104, 255), hair_sh=(14, 14, 22, 255),
        skin=(249, 214, 182, 255), skin_sh=(219, 166, 136, 255), skin_hi=(255, 238, 214, 255), blush=(244, 178, 160, 255),
        lash=(32, 24, 34, 255),
        iris=(86, 152, 112, 255), iris_light=(158, 212, 160, 255), iris_dark=(40, 88, 70, 255),
        glasses=(236, 192, 102, 255), glasses_hi=(255, 238, 176, 255), glasses_dark=(158, 110, 46, 255),
        outfit=(46, 116, 84, 255), outfit_dark=(26, 74, 56, 255), outfit_hi=(92, 166, 124, 255),
        shirt=(252, 248, 238, 255), shirt_sh=(208, 197, 176, 255),
        accent=(240, 198, 100, 255), accent_dark=(168, 120, 48, 255), accent_hi=(255, 230, 160, 255),
        belt=(40, 54, 42, 255),
        pants=(48, 60, 88, 255), pants_dark=(30, 40, 62, 255), pants_hi=(78, 94, 128, 255),
        shoes=(84, 56, 40, 255), shoes_hi=(150, 100, 66, 255), shoes_dark=(50, 32, 26, 255),
        sock=T,
    ),
    "npc-a": dict(
        name="紫衣女生", style="long", bottom="skirt",
        outline=(58, 38, 68, 255),
        hair=(112, 80, 154, 255), hair_hi=(172, 138, 214, 255), hair_sh=(74, 52, 110, 255),
        skin=(252, 218, 196, 255), skin_sh=(224, 172, 154, 255), skin_hi=(255, 240, 224, 255), blush=(247, 180, 180, 255),
        lash=(46, 30, 44, 255),
        iris=(158, 112, 210, 255), iris_light=(222, 186, 248, 255), iris_dark=(100, 66, 148, 255),
        glasses=(246, 194, 184, 255), glasses_hi=(255, 230, 216, 255), glasses_dark=(172, 110, 112, 255),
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
        hair=(104, 64, 38, 255), hair_hi=(176, 120, 68, 255), hair_sh=(68, 40, 24, 255),
        skin=(244, 202, 162, 255), skin_sh=(206, 152, 112, 255), skin_hi=(255, 232, 204, 255), blush=(238, 168, 136, 255),
        lash=(42, 26, 20, 255),
        iris=(198, 132, 56, 255), iris_light=(250, 200, 114, 255), iris_dark=(122, 74, 34, 255),
        glasses=(228, 176, 92, 255), glasses_hi=(255, 228, 156, 255), glasses_dark=(132, 86, 40, 255),
        outfit=(210, 152, 78, 255), outfit_dark=(146, 94, 42, 255), outfit_hi=(250, 202, 132, 255),
        shirt=(253, 246, 230, 255), shirt_sh=(214, 198, 168, 255),
        accent=(176, 96, 52, 255), accent_dark=(112, 58, 32, 255), accent_hi=(230, 146, 88, 255),
        belt=(84, 58, 40, 255),
        pants=(78, 60, 52, 255), pants_dark=(46, 34, 30, 255), pants_hi=(114, 92, 80, 255),
        shoes=(82, 54, 38, 255), shoes_hi=(142, 96, 62, 255), shoes_dark=(48, 32, 24, 255),
        sock=T,
    ),
    "npc-c": dict(
        name="青绿制服学生", style="cap", bottom="pants",
        outline=(22, 50, 60, 255),
        hair=(30, 86, 100, 255), hair_hi=(76, 146, 152, 255), hair_sh=(18, 56, 68, 255),
        skin=(250, 216, 190, 255), skin_sh=(216, 168, 142, 255), skin_hi=(255, 238, 220, 255), blush=(244, 176, 164, 255),
        lash=(26, 30, 40, 255),
        iris=(54, 152, 164, 255), iris_light=(134, 220, 214, 255), iris_dark=(24, 90, 110, 255),
        glasses=(230, 232, 218, 255), glasses_hi=(255, 255, 246, 255), glasses_dark=(134, 148, 146, 255),
        outfit=(58, 132, 136, 255), outfit_dark=(28, 84, 96, 255), outfit_hi=(110, 184, 178, 255),
        shirt=(253, 249, 236, 255), shirt_sh=(214, 206, 186, 255),
        accent=(246, 236, 208, 255), accent_dark=(180, 164, 132, 255), accent_hi=(255, 251, 234, 255),
        belt=(32, 70, 78, 255),
        pants=(46, 62, 86, 255), pants_dark=(28, 42, 62, 255), pants_hi=(74, 94, 120, 255),
        shoes=(72, 52, 44, 255), shoes_hi=(128, 90, 70, 255), shoes_dark=(44, 30, 24, 255),
        sock=T,
        cap=(58, 142, 144, 255), cap_hi=(126, 202, 194, 255), cap_dark=(26, 86, 98, 255),
        brim=(200, 150, 74, 255), brim_hi=(255, 226, 150, 255), brim_dark=(122, 84, 36, 255),
        band=(240, 192, 98, 255), band_hi=(255, 230, 152, 255), band_dark=(160, 112, 46, 255),
    ),
}


# ------------------------------------------------------------------ primitives
def R(d, x1, y1, x2, y2, c):
    if x2 < x1: x1, x2 = x2, x1
    if y2 < y1: y1, y2 = y2, y1
    d.rectangle([x1, y1, x2, y2], fill=c)


def P(d, x, y, c):
    d.point((x, y), fill=c)


# ------------------------------------------------------------------ shoes / legs
def shoe(d, pal, x, y=29):
    """鞋：5×3 轮廓，鞋面高光在左上，鞋底深色。"""
    R(d, x - 1, y, x + 3, y + 1, pal["outline"])
    R(d, x, y, x + 2, y, pal["shoes"])
    P(d, x, y, pal["shoes_hi"]); P(d, x + 1, y, pal["shoes_hi"]); P(d, x + 2, y, pal["shoes"])
    P(d, x, y + 1, pal["shoes"]); P(d, x + 1, y + 1, pal["shoes_dark"]); P(d, x + 2, y + 1, pal["shoes_dark"])
    R(d, x - 1, y + 2, x + 3, y + 2, pal["outline"])


def legs_front(d, pal, char_id, frame):
    dl = -1 if frame == 1 else 0
    dr = 1 if frame == 3 else 0
    if pal["bottom"] == "skirt":
        # A 字百褶裙（腰带下 3 行）+ 白袜 + 皮鞋
        R(d, 4, 23, 11, 25, pal["outline"])
        R(d, 5, 23, 10, 23, pal["skirt_dark"])
        R(d, 4, 24, 11, 24, pal["skirt"]); R(d, 3, 25, 12, 25, pal["skirt_dark"]); R(d, 4, 25, 11, 25, pal["skirt"])
        # 褶皱与高光
        P(d, 5, 24, pal["skirt_hi"]); P(d, 6, 24, pal["skirt_dark"]); P(d, 9, 24, pal["skirt_dark"]); P(d, 10, 24, pal["skirt_hi"]); P(d, 7, 25, pal["skirt_dark"]); P(d, 8, 25, pal["skirt_dark"])
        for x, dx in ((4, dl), (9, dr)):
            bx = x + dx
            R(d, bx - 1, 26, bx + 2, 28, pal["outline"])
            R(d, bx, 26, bx + 1, 28, pal["sock"]); P(d, bx + 1, 26, pal["sock_sh"]); P(d, bx + 1, 28, pal["sock_sh"])
            shoe(d, pal, bx - 1, 29)
        return
    # 长裤：两条 4px 宽裤腿 + 中缝 + 裤线高光
    for x, dx in ((4, dl), (9, dr)):
        bx = x + dx
        R(d, bx - 1, 23, bx + 2, 28, pal["outline"])
        R(d, bx, 23, bx + 2, 28, pal["pants"])
        R(d, bx + 2, 24, bx + 2, 28, pal["pants_dark"])
        R(d, bx, 23, bx + 2, 23, pal["pants_hi"])
        P(d, bx, 25, pal["pants_hi"]); P(d, bx, 26, pal["pants_hi"]); P(d, bx + 1, 27, pal["pants_dark"])
        shoe(d, pal, bx, 29)


# ------------------------------------------------------------------ torso front
def draw_torso_front(d, pal, char_id, frame):
    out = pal["outline"]; outfit = pal["outfit"]; od = pal["outfit_dark"]; oh = pal["outfit_hi"]
    shirt = pal["shirt"]; shd = pal["shirt_sh"]; accent = pal["accent"]; ad = pal["accent_dark"]; ah = pal["accent_hi"]
    # 轮廓：圆肩 + 躯干 + 两侧袖子
    R(d, 2, 15, 13, 22, out)
    R(d, 3, 14, 12, 14, out)
    R(d, 3, 14, 12, 14, outfit)
    R(d, 3, 15, 12, 21, outfit)
    # 侧面暗部 / 肩部高光
    R(d, 3, 15, 3, 21, od); R(d, 4, 15, 4, 16, od)
    R(d, 12, 15, 12, 21, od); R(d, 11, 15, 11, 16, od)
    R(d, 5, 15, 8, 15, oh); P(d, 4, 16, oh); P(d, 5, 16, oh); P(d, 9, 15, oh)
    # 袖缝（区分袖子与躯干，避免"一块板"）
    P(d, 4, 17, od); P(d, 4, 18, od); P(d, 4, 19, od)
    P(d, 11, 17, od); P(d, 11, 18, od); P(d, 11, 19, od)
    # -------- 胸口设计（各角色不同） --------
    if char_id == "player":
        # 白衬衫 + 金色领带 + 金色翻领/门襟 + 校徽
        R(d, 6, 14, 9, 15, shirt); R(d, 6, 16, 9, 16, shirt); R(d, 7, 17, 8, 17, shirt)
        P(d, 6, 14, shd); P(d, 9, 16, shd); P(d, 8, 17, shd)
        # 金领带（窄而清晰）
        P(d, 7, 15, ad); P(d, 8, 15, ad)
        R(d, 7, 16, 7, 19, accent); R(d, 8, 16, 8, 18, ad); P(d, 7, 16, ah); P(d, 7, 17, ah); P(d, 8, 19, accent)
        # 翻领金边
        P(d, 5, 15, accent); P(d, 5, 16, ad); P(d, 10, 15, accent); P(d, 10, 16, ad)
        # 金扣与胸徽
        P(d, 6, 18, accent); P(d, 6, 20, ah); P(d, 9, 18, ad); P(d, 9, 20, ad)
        R(d, 5, 18, 6, 19, od); P(d, 5, 18, accent_hi := pal["accent_hi"]); P(d, 6, 19, accent)
    elif char_id == "npc-a":
        # 白衬衫 + 粉色小领结 + 淡紫开衫（圆弧门襟、珍珠扣）
        R(d, 6, 14, 9, 16, shirt); R(d, 7, 17, 8, 17, shirt)
        P(d, 6, 14, shd); P(d, 9, 15, shd); P(d, 8, 17, shd)
        # 领结（比头发上的蝴蝶结小，位置固定在下巴下方）
        R(d, 6, 15, 7, 16, accent); R(d, 8, 15, 9, 16, accent)
        P(d, 6, 15, ah); P(d, 9, 15, ah); P(d, 7, 15, ad); P(d, 8, 15, ad); P(d, 7, 16, ah); P(d, 8, 16, accent)
        R(d, 7, 17, 7, 19, accent); P(d, 8, 18, ad); P(d, 8, 19, accent)
        # 开衫门襟弧线与扣子
        P(d, 5, 15, oh); P(d, 5, 16, ah); P(d, 5, 17, oh)
        P(d, 10, 15, oh); P(d, 10, 16, ah); P(d, 10, 17, oh)
        P(d, 4, 18, ah); P(d, 4, 19, od) if False else None
        P(d, 5, 19, ah); P(d, 5, 21, ah)
    elif char_id == "npc-b":
        # 白衬衫竖条 + 锈红 V 领针织背心 + 扣子 + 针织纹理
        R(d, 6, 14, 9, 16, shirt); R(d, 6, 17, 9, 17, shirt)
        R(d, 7, 18, 8, 20, shirt)
        P(d, 9, 15, shd); P(d, 9, 16, shd); P(d, 8, 17, shd); P(d, 8, 18, shd); P(d, 8, 19, shd); P(d, 8, 20, shd)
        # V 领锈红边
        P(d, 6, 15, accent); P(d, 6, 16, ad); P(d, 6, 17, accent); P(d, 9, 15, accent); P(d, 9, 16, ad); P(d, 9, 17, accent)
        R(d, 6, 18, 6, 20, accent); R(d, 9, 18, 9, 18, ad); P(d, 9, 19, accent); P(d, 9, 20, ad)
        # 背心纽扣 + 口袋
        P(d, 5, 18, ad); P(d, 5, 20, ah); R(d, 10, 18, 11, 18, od); P(d, 10, 18, accent)
        # 针织纹理
        P(d, 4, 18, oh); P(d, 4, 20, oh); P(d, 11, 19, od); P(d, 11, 21, od); P(d, 5, 16, ah)
    else:  # npc-c
        # 白色水手领/胸挡 + 深青领巾 + 金徽 + 金扣 + 白袖口 + 肩章
        R(d, 6, 14, 9, 14, shirt); R(d, 5, 15, 10, 15, shirt); R(d, 5, 16, 10, 16, shirt); R(d, 6, 17, 9, 17, shirt); R(d, 7, 18, 8, 18, shirt)
        P(d, 6, 14, shd); P(d, 10, 15, shd); P(d, 9, 17, shd); P(d, 8, 18, shd)
        # 深青领巾
        R(d, 7, 16, 8, 18, od); P(d, 7, 16, cap_hi if False else pal["outfit_hi"]); P(d, 8, 18, out)
        # 金徽（左胸）
        R(d, 5, 17, 6, 18, pal["band_dark"]); P(d, 5, 17, pal["band_hi"]); P(d, 6, 18, pal["band"])
        # 金扣
        P(d, 6, 19, pal["band"]); P(d, 6, 21, pal["band_hi"]); P(d, 9, 19, pal["band_dark"])
        # 肩章 & 白袖口
        P(d, 4, 14, pal["band"]); P(d, 5, 14, pal["band_hi"]); P(d, 10, 14, pal["band_dark"]); P(d, 11, 14, pal["band"])
        P(d, 3, 20, shirt); P(d, 12, 20, shirt)
    # 翻领/衣缘亮边（统一细节）
    if char_id != "npc-c":
        P(d, 5, 14, oh); P(d, 10, 14, oh)
    # 腰线/腰带 + 带扣（腰在 y22）
    R(d, 3, 22, 12, 22, out)
    R(d, 4, 22, 11, 22, pal["belt"])
    P(d, 7, 22, accent); P(d, 8, 22, ad)
    # 袖口与手掌（分件）
    R(d, 2, 21, 4, 23, out); R(d, 3, 21, 4, 22, pal["skin"]); P(d, 3, 21, pal["skin_hi"]); P(d, 4, 22, pal["skin_sh"]); P(d, 4, 21, pal["skin"])
    R(d, 11, 21, 13, 23, out); R(d, 11, 21, 12, 22, pal["skin"]); P(d, 12, 21, pal["skin_hi"]); P(d, 11, 22, pal["skin_sh"]); P(d, 11, 21, pal["skin"])
    # 袖口线
    P(d, 3, 20, oh) if char_id != "npc-c" else P(d, 3, 20, shirt)
    P(d, 12, 20, od) if char_id != "npc-c" else P(d, 12, 20, shd)
    if frame == 1:
        P(d, 2, 21, pal["skin"]); P(d, 12, 20, od)
    elif frame == 3:
        P(d, 13, 21, pal["skin"]); P(d, 3, 20, od)


# ------------------------------------------------------------------ head / hair
def hair_back_side_locks(d, pal, char_id):
    """脸/耳朵后层的头发（长发、波波头、耳后发尾）。"""
    H, hi, sh = pal["hair"], pal["hair_hi"], pal["hair_sh"]
    out = pal["outline"]
    if char_id == "npc-a":
        # 长发从耳后垂到肩下（右侧同）
        R(d, 0, 10, 2, 16, out); R(d, 1, 11, 2, 16, H); R(d, 1, 12, 1, 14, hi); P(d, 2, 15, sh); P(d, 1, 16, sh)
        R(d, 13, 10, 15, 16, out); R(d, 13, 11, 14, 16, H); P(d, 14, 12, sh); P(d, 14, 14, hi); P(d, 13, 16, sh)
    elif char_id == "npc-c":
        # 波波头两侧在耳下收拢
        R(d, 1, 10, 3, 12, out); R(d, 2, 10, 3, 11, H); P(d, 2, 12, sh); P(d, 3, 11, sh)
        R(d, 12, 10, 14, 12, out); R(d, 12, 10, 13, 11, H); P(d, 13, 12, sh); P(d, 12, 11, sh)
    else:
        # 短发耳后小发尾
        P(d, 2, 10, H); P(d, 13, 10, sh)


def face_base(d, pal):
    """耳朵、脸、下颌、脖子（所有角色共用同一尺寸与五官分区）。"""
    out = pal["outline"]; skin = pal["skin"]; shd = pal["skin_sh"]; hi = pal["skin_hi"]
    # 脸轮廓（8px 宽 + 1px 轮廓）
    R(d, 4, 5, 11, 5, out)
    R(d, 3, 6, 12, 11, out)
    R(d, 4, 12, 11, 12, out)
    R(d, 4, 6, 11, 11, skin)
    R(d, 5, 12, 10, 12, skin)
    P(d, 4, 12, T); P(d, 11, 12, T)
    # 脸部体积：左上亮、右下暗
    P(d, 4, 7, hi); P(d, 5, 7, hi); P(d, 6, 7, hi); P(d, 4, 8, hi)
    R(d, 11, 8, 11, 11, shd); P(d, 10, 12, shd); P(d, 10, 11, shd); P(d, 4, 11, shd)
    # 耳朵（2×2，位于眼镜腿终点）
    R(d, 2, 8, 3, 9, skin); P(d, 3, 9, shd); P(d, 2, 10, out) if False else None
    R(d, 12, 8, 13, 9, skin); P(d, 12, 9, shd)
    P(d, 2, 7, out); P(d, 2, 10, out); P(d, 13, 7, out); P(d, 13, 10, out)
    # 脖子（1px 高 + 下巴投影）
    R(d, 7, 13, 8, 13, skin)
    P(d, 7, 13, pal["skin_sh"]); P(d, 8, 13, pal["skin_sh"])
    # 腮红（淡）
    P(d, 4, 10, pal["blush"]); P(d, 11, 10, pal["blush"])
    # 鼻影
    P(d, 7, 10, shd)
    # 嘴（2px 微笑）
    P(d, 7, 11, MOUTH); P(d, 8, 11, MOUTH_D)


def glasses_and_eyes_front(d, pal, frame):
    """对称细框眼镜 + 眼睛。第 6 行镜框上沿、7-9 行眼睛、第 10 行镜框下沿；鼻梁/镜腿对称。"""
    g, gh, gd = pal["glasses"], pal["glasses_hi"], pal["glasses_dark"]
    lash = pal["lash"]
    blink = frame == 2
    # 上沿
    R(d, 5, 6, 6, 6, g); R(d, 9, 6, 10, 6, g); P(d, 5, 6, gh); P(d, 10, 6, gd)
    # 外侧镜框
    P(d, 4, 7, g); P(d, 4, 8, g); P(d, 4, 9, gd)
    P(d, 11, 7, g); P(d, 11, 8, g); P(d, 11, 9, gd)
    # 下沿
    R(d, 5, 10, 6, 10, g); R(d, 9, 10, 10, 10, g); P(d, 6, 10, gd); P(d, 9, 10, gd)
    # 鼻梁（第 7 行）+ 镜腿到耳朵（第 8 行）
    P(d, 7, 7, g); P(d, 8, 7, gd)
    P(d, 3, 8, g); P(d, 12, 8, g); P(d, 2, 8, gd); P(d, 13, 8, gd)
    # 眼睛
    if blink:
        R(d, 5, 8, 6, 8, lash); R(d, 9, 8, 10, 8, lash)
        return
    # 左眼（画面左）：外眼角白/虹膜高光，内眼角深色
    P(d, 5, 7, lash); P(d, 6, 7, lash)
    P(d, 5, 8, WHITE); P(d, 6, 8, pal["iris_light"])
    P(d, 5, 9, pal["iris"]); P(d, 6, 9, pal["iris_dark"])
    # 右眼（镜像）
    P(d, 9, 7, lash); P(d, 10, 7, lash)
    P(d, 9, 8, pal["iris_light"]); P(d, 10, 8, WHITE)
    P(d, 9, 9, pal["iris_dark"]); P(d, 10, 9, pal["iris"])


def hair_front(d, pal, char_id, frame):
    H, hi, sh = pal["hair"], pal["hair_hi"], pal["hair_sh"]
    out = pal["outline"]
    if char_id == "player":
        # 顶部弧线 + 侧分刘海（发梢只到第 6 行，不遮眼镜）
        R(d, 5, 1, 10, 1, out)
        R(d, 4, 2, 11, 2, out); R(d, 5, 2, 10, 2, H); R(d, 5, 2, 8, 2, hi)
        R(d, 3, 3, 12, 3, out); R(d, 4, 3, 11, 3, H); R(d, 4, 3, 8, 3, hi); P(d, 10, 3, sh); P(d, 11, 3, sh)
        R(d, 2, 4, 13, 4, out); R(d, 3, 4, 12, 4, H); R(d, 4, 4, 6, 4, hi); R(d, 10, 4, 12, 4, sh)
        R(d, 2, 5, 13, 5, out); R(d, 3, 5, 12, 5, H); R(d, 4, 5, 7, 5, hi); R(d, 11, 5, 12, 5, sh)
        # 发梢：左厚右薄侧分
        R(d, 3, 6, 5, 6, H); P(d, 6, 6, sh); P(d, 10, 6, H); P(d, 11, 6, H); P(d, 2, 6, out); P(d, 13, 6, out)
        # 第 7 行两侧鬓发（镜腿上方）
        R(d, 2, 7, 3, 7, H); R(d, 12, 13, 12, 7, sh); P(d, 13, 7, out); P(d, 2, 7, H)
        # 高光发束/暗部分束
        P(d, 8, 2, hi); P(d, 8, 3, hi); P(d, 8, 4, sh); P(d, 9, 5, sh); P(d, 7, 4, hi); P(d, 9, 4, hi) if False else None
        P(d, 6, 5, sh); P(d, 10, 5, sh); P(d, 12, 6, sh)
        # 侧发（耳下小发尾）
        R(d, 2, 10, 3, 10, H); P(d, 3, 10, sh); P(d, 12, 10, sh); R(d, 12, 10, 13, 10, H)
    elif char_id == "npc-a":
        # 蓬松顶部 + 中分刘海 + 侧发层次；不遮眼镜
        R(d, 5, 0, 10, 0, out)
        R(d, 4, 1, 11, 1, out); R(d, 5, 1, 10, 1, H); R(d, 5, 1, 7, 1, hi)
        R(d, 3, 2, 12, 2, out); R(d, 4, 2, 11, 2, H); R(d, 4, 2, 8, 2, hi); P(d, 10, 2, sh)
        R(d, 2, 3, 13, 3, out); R(d, 3, 3, 12, 3, H); R(d, 3, 3, 7, 3, hi); R(d, 11, 3, 12, 3, sh)
        R(d, 2, 4, 13, 4, out); R(d, 3, 4, 12, 4, H); R(d, 4, 4, 6, 4, hi); R(d, 10, 4, 12, 4, sh)
        R(d, 2, 5, 13, 5, out); R(d, 3, 5, 12, 5, H); R(d, 4, 5, 7, 5, hi); P(d, 11, 5, sh); P(d, 12, 5, sh)
        # 中分刘海发梢：中间一小束 + 两侧
        R(d, 3, 6, 4, 6, H); R(d, 11, 6, 12, 6, H); P(d, 7, 6, H); P(d, 8, 6, sh); P(d, 2, 6, out); P(d, 13, 6, out)
        R(d, 2, 7, 3, 7, H); R(d, 12, 7, 13, 7, sh)
        # 侧发（耳上/耳后）
        R(d, 2, 10, 2, 10, H); P(d, 13, 10, sh)
        # 发丝层次
        P(d, 8, 1, hi); P(d, 8, 3, sh); P(d, 9, 4, sh); P(d, 6, 5, sh); P(d, 10, 5, sh)
        P(d, 12, 4, sh); P(d, 3, 5, sh) if False else None
    elif char_id == "npc-b":
        # 蓬乱短发：顶部更高、有翘发，刘海不规则，露出额头
        R(d, 4, 0, 6, 0, out); R(d, 5, 0, 6, 0, H); P(d, 5, 0, hi); P(d, 6, 0, H)
        R(d, 9, 0, 11, 0, out); R(d, 9, 0, 10, 0, H); P(d, 10, 0, hi)
        R(d, 3, 1, 12, 1, out); R(d, 4, 1, 11, 1, H); R(d, 4, 1, 6, 1, hi); P(d, 9, 1, hi)
        R(d, 2, 2, 13, 2, out); R(d, 3, 2, 12, 2, H); R(d, 4, 2, 7, 2, hi); P(d, 10, 2, sh); P(d, 11, 2, sh)
        R(d, 2, 3, 13, 3, out); R(d, 3, 3, 12, 3, H); R(d, 4, 3, 6, 3, hi); R(d, 11, 3, 12, 3, sh)
        R(d, 2, 4, 13, 4, out); R(d, 3, 4, 12, 4, H); R(d, 4, 4, 5, 4, hi); R(d, 11, 4, 12, 4, sh)
        R(d, 2, 5, 13, 5, out); R(d, 3, 5, 12, 5, H); R(d, 4, 5, 6, 5, hi); R(d, 11, 5, 12, 5, sh)
        # 不规则碎刘海
        R(d, 3, 6, 4, 6, H); P(d, 5, 6, sh); P(d, 8, 6, H); P(d, 9, 6, H); R(d, 11, 6, 12, 6, H); P(d, 2, 6, out); P(d, 13, 6, out)
        R(d, 2, 7, 3, 7, H); R(d, 12, 7, 13, 7, sh)
        # 顶部翘发/发旋
        P(d, 7, 1, hi); P(d, 8, 2, sh); P(d, 7, 3, sh); P(d, 9, 4, sh); P(d, 10, 5, sh); P(d, 6, 5, sh)
        # 耳下小发尾
        R(d, 2, 10, 3, 10, H); P(d, 3, 10, sh); R(d, 12, 10, 13, 10, H); P(d, 12, 10, sh)
    else:  # npc-c: 帽 + 帽下深青短发
        # 帽下两鬓与刘海（先画头发，再画帽子压在上面）
        R(d, 3, 5, 12, 5, H); R(d, 4, 5, 7, 5, hi); R(d, 10, 5, 12, 5, sh)
        R(d, 3, 6, 4, 6, H); P(d, 5, 6, sh); P(d, 9, 6, H); P(d, 10, 6, H); R(d, 11, 6, 12, 6, H); P(d, 2, 6, out); P(d, 13, 6, out)
        R(d, 2, 7, 3, 7, H); R(d, 12, 7, 13, 7, sh)
        # 帽子：帽顶（y0-2）+ 金帽带（y3）+ 帽檐（y4）
        R(d, 4, 0, 11, 0, out); R(d, 5, 0, 10, 0, pal["cap_dark"])
        P(d, 7, 0, pal["band_hi"]); P(d, 8, 0, pal["band"])
        R(d, 3, 1, 12, 1, out); R(d, 4, 1, 11, 1, pal["cap"]); R(d, 5, 1, 8, 1, pal["cap_hi"]); P(d, 7, 1, pal["cap_dark"]); P(d, 8, 1, pal["cap_dark"])
        R(d, 2, 2, 13, 2, out); R(d, 3, 2, 12, 2, pal["cap"]); R(d, 4, 2, 6, 2, pal["cap_hi"]); R(d, 10, 2, 12, 2, pal["cap_dark"]); P(d, 7, 2, pal["cap_dark"]); P(d, 8, 2, pal["cap_dark"])
        R(d, 2, 3, 13, 3, out); R(d, 3, 3, 12, 3, pal["band_dark"]); R(d, 4, 3, 11, 3, pal["band"]); R(d, 5, 3, 8, 3, pal["band_hi"]); P(d, 11, 3, pal["band_dark"]); P(d, 12, 3, pal["band_dark"])
        # 帽徽（正中金/青小徽）
        R(d, 7, 2, 8, 2, pal["band_dark"]); P(d, 7, 2, pal["band_hi"]); P(d, 8, 2, pal["band"])
        # 帽檐：比头部略宽，前伸 1px；下缘深色
        R(d, 1, 4, 14, 4, out); R(d, 2, 4, 13, 4, pal["cap_dark"]); R(d, 3, 4, 9, 4, pal["cap"]); R(d, 4, 4, 7, 4, pal["cap_hi"]); P(d, 11, 4, pal["cap_dark"]); P(d, 12, 4, pal["cap_dark"])
        # 帽檐下阴影（刘海顶部）
        P(d, 3, 5, pal["cap_dark"]); P(d, 4, 5, pal["cap_dark"]); P(d, 5, 5, pal["cap_dark"])
        # 耳下短发包住脸颊两侧（y10-12）
        R(d, 2, 10, 3, 12, H); P(d, 2, 12, sh); P(d, 3, 12, sh); P(d, 3, 10, pal["hair_hi"])
        R(d, 12, 10, 13, 12, H); P(d, 13, 12, sh); P(d, 12, 12, sh); P(d, 12, 10, pal["hair_sh"])


def draw_head_front(d, pal, char_id, frame):
    # 后层头发（长发/波波头/耳后发尾）
    hair_back_side_locks(d, pal, char_id)
    # 脸与耳朵
    face_base(d, pal)
    # 前层头发/帽子
    hair_front(d, pal, char_id, frame)
    # 眼镜与眼睛（最后画，保证压在头发/脸之上、结构清晰）
    glasses_and_eyes_front(d, pal, frame)
    # 二次修正：人物头发后层如覆盖耳朵/脸边缘，重画耳朵保证镜腿落点
    R(d, 2, 8, 3, 9, pal["skin"]); P(d, 3, 9, pal["skin_sh"])
    R(d, 12, 8, 13, 9, pal["skin"]); P(d, 12, 9, pal["skin_sh"])
    # 镜腿重新压到耳朵上
    P(d, 3, 8, pal["glasses"]); P(d, 12, 8, pal["glasses"]); P(d, 2, 8, pal["glasses_dark"]); P(d, 13, 8, pal["glasses_dark"])


def draw_front(char_id, pal, frame):
    img = Image.new("RGBA", (16, 32), T); d = ImageDraw.Draw(img)
    legs_front(d, pal, char_id, frame)
    draw_torso_front(d, pal, char_id, frame)
    draw_head_front(d, pal, char_id, frame)
    return img


# ------------------------------------------------------------------ back view
def draw_torso_back(d, pal, char_id, frame):
    out = pal["outline"]; outfit = pal["outfit"]; od = pal["outfit_dark"]; oh = pal["outfit_hi"]
    shirt = pal["shirt"]; shd = pal["shirt_sh"]; accent = pal["accent"]; ad = pal["accent_dark"]; ah = pal["accent_hi"]
    R(d, 2, 15, 13, 22, out); R(d, 3, 14, 12, 14, out)
    R(d, 3, 14, 12, 14, outfit); R(d, 3, 15, 12, 21, outfit)
    # 背部明暗与中缝/侧缝
    R(d, 3, 15, 3, 21, od); R(d, 12, 15, 12, 21, od); R(d, 5, 15, 9, 15, oh); P(d, 4, 16, oh)
    P(d, 8, 17, od); P(d, 8, 18, od); P(d, 8, 19, od); P(d, 8, 20, od); P(d, 7, 21, shd) if False else None
    P(d, 4, 17, od); P(d, 4, 19, od); P(d, 11, 17, od); P(d, 11, 19, od)
    # 后领
    R(d, 6, 14, 9, 15, shirt); R(d, 8, 14, 9, 15, shd); P(d, 6, 15, od); P(d, 9, 15, od)
    if char_id == "player":
        # 背缝 + 后腰带扣 + 金色小扣
        P(d, 6, 18, accent); P(d, 6, 20, ah); P(d, 9, 18, ad)
        R(d, 9, 18, 10, 19, od); P(d, 9, 18, accent)
    elif char_id == "npc-a":
        # 开衫后背浅色滚边 + 细腰带
        R(d, 6, 16, 9, 16, oh); P(d, 7, 17, od); P(d, 8, 18, od); P(d, 7, 19, od)
    elif char_id == "npc-b":
        # 背心 V 形针织纹 + 锈红边
        R(d, 7, 16, 8, 16, accent); P(d, 7, 17, ad); P(d, 8, 17, ad); P(d, 6, 18, od); P(d, 9, 18, ad); P(d, 5, 19, ah); P(d, 10, 19, ad)
    else:
        # C：白色方形水手后领 + 深青边 + 金扣
        R(d, 3, 15, 12, 16, shirt); P(d, 3, 15, shd); P(d, 12, 15, shd); R(d, 4, 17, 11, 17, shd) if False else None
        P(d, 4, 17, shirt); P(d, 11, 17, shirt); R(d, 7, 17, 8, 20, od); P(d, 7, 17, pal["outfit_hi"]); P(d, 8, 20, out) if False else P(d, 8, 20, pal["outfit_dark"])
        P(d, 6, 18, pal["band"]); P(d, 6, 20, pal["band_hi"]); P(d, 3, 20, shirt); P(d, 12, 20, shirt)
    R(d, 3, 22, 12, 22, out); R(d, 4, 22, 11, 22, pal["belt"]); P(d, 7, 22, accent); P(d, 8, 22, ad)
    # 手
    R(d, 2, 21, 4, 23, out); R(d, 3, 21, 4, 22, pal["skin"]); P(d, 3, 21, pal["skin_hi"]); P(d, 4, 22, pal["skin_sh"])
    R(d, 11, 21, 13, 23, out); R(d, 11, 21, 12, 22, pal["skin"]); P(d, 12, 21, pal["skin_hi"]); P(d, 11, 22, pal["skin_sh"])
    if frame == 1:
        P(d, 2, 21, pal["skin"]); P(d, 4, 20, oh)
    elif frame == 3:
        P(d, 13, 21, pal["skin"]); P(d, 11, 20, oh)


def draw_head_back(d, pal, char_id, frame):
    H, hi, sh = pal["hair"], pal["hair_hi"], pal["hair_sh"]
    out = pal["outline"]
    skin = pal["skin"]; shd = pal["skin_sh"]
    # 脖子/后颈
    R(d, 7, 12, 8, 13, skin); R(d, 6, 12, 6, 12, shd) if False else None; P(d, 7, 13, shd); P(d, 8, 13, shd)
    if char_id == "player":
        # 黑色短发后脑（顶部弧线、发旋、后颈发尾）
        R(d, 5, 1, 10, 1, out)
        R(d, 4, 2, 11, 2, out); R(d, 5, 2, 10, 2, H); R(d, 6, 2, 8, 2, hi)
        R(d, 3, 3, 12, 3, out); R(d, 4, 3, 11, 3, H); R(d, 5, 3, 8, 3, hi); P(d, 10, 3, sh)
        R(d, 2, 4, 13, 4, out); R(d, 3, 4, 12, 4, H); R(d, 4, 4, 6, 4, hi); R(d, 10, 4, 12, 4, sh)
        R(d, 2, 5, 13, 5, out); R(d, 3, 5, 12, 5, H); R(d, 4, 5, 5, 5, hi); R(d, 10, 5, 12, 5, sh)
        R(d, 2, 6, 13, 6, out); R(d, 3, 6, 12, 6, H); R(d, 4, 6, 5, 6, hi); R(d, 11, 6, 12, 6, sh)
        R(d, 3, 7, 3, 7, out); R(d, 12, 7, 12, 7, out); R(d, 3, 7, 4, 7, H) if False else None
        # 后脑发束（不画一脸直线）
        P(d, 6, 4, sh); P(d, 7, 5, sh); P(d, 9, 6, sh); P(d, 5, 7, sh); P(d, 10, 7, sh)
        # 后颈发尾（锯齿）
        R(d, 4, 8, 11, 8, H); P(d, 3, 8, H); P(d, 12, 8, sh); R(d, 4, 8, 4, 9, H); P(d, 7, 9, H); P(d, 8, 9, H); P(d, 9, 9, H); P(d, 11, 9, sh)
        # 耳朵/镜腿末端
        R(d, 2, 9, 3, 10, skin); P(d, 3, 10, shd); P(d, 12, 9, skin) if False else None
        R(d, 12, 9, 13, 10, skin); P(d, 12, 10, shd)
        P(d, 3, 10, pal["glasses"]); P(d, 12, 10, pal["glasses"]) if False else None
    elif char_id == "npc-a":
        # 长紫发：顶部 + 后脑到底部 + 发尾弧 + 高光/发束；左侧（画面左）粉蝴蝶结
        R(d, 5, 0, 10, 0, out)
        R(d, 4, 1, 11, 1, out); R(d, 5, 1, 10, 1, H); R(d, 5, 1, 7, 1, hi)
        R(d, 3, 2, 12, 2, out); R(d, 4, 2, 11, 2, H); R(d, 4, 2, 7, 2, hi); P(d, 10, 2, sh)
        R(d, 2, 3, 13, 3, out); R(d, 3, 3, 12, 3, H); R(d, 3, 3, 6, 3, hi); R(d, 11, 3, 12, 3, sh)
        R(d, 2, 4, 13, 4, out); R(d, 3, 4, 12, 4, H); R(d, 4, 4, 5, 4, hi); R(d, 10, 4, 12, 4, sh)
        R(d, 2, 5, 13, 14, out); R(d, 3, 5, 12, 14, H)
        R(d, 3, 15, 12, 16, out); R(d, 4, 15, 11, 15, H); R(d, 5, 16, 10, 16, H); R(d, 6, 17, 9, 17, H); P(d, 7, 18, sh); P(d, 8, 18, sh)
        # 发束高光/暗部
        R(d, 4, 5, 6, 6, hi); P(d, 4, 7, hi); P(d, 5, 8, hi); P(d, 6, 9, sh); P(d, 4, 12, hi); P(d, 5, 14, hi)
        P(d, 8, 6, sh); P(d, 9, 8, sh); P(d, 10, 10, sh); P(d, 9, 13, sh); P(d, 8, 15, sh); P(d, 11, 12, sh); P(d, 11, 15, hi)
        P(d, 6, 15, sh); P(d, 7, 17, sh)
        # 耳朵（被头发遮住大半，只露一点）
        P(d, 2, 9, skin); P(d, 13, 9, skin); P(d, 3, 10, shd) if False else None
        # 粉蝴蝶结在画面左侧（角色左侧）——大蝴蝶结 + 结心 + 飘带
        R(d, 3, 3, 5, 4, pal["accent_dark"]); R(d, 3, 4, 5, 5, pal["accent"]); R(d, 5, 3, 7, 4, pal["accent_dark"]); R(d, 5, 4, 7, 5, pal["accent"])
        R(d, 4, 3, 6, 4, pal["accent"]); P(d, 4, 3, pal["accent_hi"]); P(d, 5, 4, pal["accent_hi"]); P(d, 6, 4, pal["accent_hi"]); P(d, 5, 5, pal["accent_dark"]); P(d, 4, 5, pal["accent"])
        P(d, 4, 6, pal["accent"]); P(d, 3, 6, pal["accent_dark"])
    elif char_id == "npc-b":
        # 棕色蓬松后脑（比 v3 更高、更有层次）
        R(d, 4, 0, 6, 0, out); R(d, 5, 0, 6, 0, H); P(d, 5, 0, hi)
        R(d, 9, 0, 11, 0, out); R(d, 9, 0, 10, 0, H); P(d, 10, 0, hi)
        R(d, 3, 1, 12, 1, out); R(d, 4, 1, 11, 1, H); R(d, 4, 1, 6, 1, hi); P(d, 9, 1, hi)
        R(d, 2, 2, 13, 2, out); R(d, 3, 2, 12, 2, H); R(d, 4, 2, 6, 2, hi); P(d, 11, 2, sh)
        R(d, 2, 3, 13, 3, out); R(d, 3, 3, 12, 3, H); R(d, 4, 3, 5, 3, hi); R(d, 11, 3, 12, 3, sh)
        R(d, 2, 4, 13, 4, out); R(d, 3, 4, 12, 4, H); R(d, 4, 4, 5, 4, hi); R(d, 10, 4, 12, 4, sh)
        R(d, 2, 5, 13, 5, out); R(d, 3, 5, 12, 5, H); R(d, 4, 5, 5, 5, hi); R(d, 11, 5, 12, 5, sh)
        R(d, 2, 6, 13, 6, out); R(d, 3, 6, 12, 6, H); R(d, 4, 6, 5, 6, hi); R(d, 11, 6, 12, 6, sh)
        # 后脑发尾 + 后颈
        R(d, 3, 7, 12, 7, H); P(d, 3, 7, out); P(d, 12, 7, out); R(d, 4, 8, 11, 8, H); P(d, 4, 8, out); P(d, 11, 8, out); R(d, 5, 9, 10, 9, H); P(d, 5, 9, out); P(d, 10, 9, out); R(d, 6, 10, 9, 10, sh)
        P(d, 6, 4, sh); P(d, 7, 5, sh); P(d, 9, 6, sh); P(d, 10, 7, sh); P(d, 5, 6, sh); P(d, 8, 8, sh)
        # 耳朵/镜腿末端
        R(d, 2, 9, 3, 10, skin); P(d, 3, 10, shd); R(d, 12, 9, 13, 10, skin); P(d, 12, 10, shd)
        P(d, 3, 9, pal["glasses"]); P(d, 12, 9, pal["glasses"]) if False else None
    else:
        # C：帽子背面（帽顶/帽带/后调节带/帽檐侧角）+ 深青短发后脑
        R(d, 3, 5, 12, 5, H) if False else None
        # 帽下头发后脑
        R(d, 2, 5, 13, 5, out); R(d, 3, 5, 12, 5, H); R(d, 4, 5, 6, 5, hi); R(d, 10, 5, 12, 5, sh)
        R(d, 2, 6, 13, 6, out); R(d, 3, 6, 12, 6, H); R(d, 4, 6, 5, 6, hi); R(d, 11, 6, 12, 6, sh)
        R(d, 2, 7, 13, 7, out); R(d, 3, 7, 12, 7, H); R(d, 4, 7, 5, 7, hi); R(d, 11, 7, 12, 7, sh)
        R(d, 2, 8, 13, 8, out) if False else None
        R(d, 3, 8, 12, 8, H); P(d, 3, 8, out); P(d, 12, 8, out); R(d, 4, 9, 11, 9, H); P(d, 4, 9, out); P(d, 11, 9, out); R(d, 5, 10, 10, 10, H); P(d, 5, 10, out); P(d, 10, 10, out); R(d, 6, 11, 9, 11, sh)
        R(d, 4, 12, 11, 12, out) if False else None
        P(d, 6, 7, sh); P(d, 8, 8, sh); P(d, 9, 9, sh); P(d, 7, 10, sh); P(d, 5, 8, hi)
        # 耳朵
        R(d, 2, 9, 3, 10, skin); P(d, 3, 10, shd); R(d, 12, 9, 13, 10, skin); P(d, 12, 10, shd)
        # 帽子背面
        R(d, 4, 0, 11, 0, out); R(d, 5, 0, 10, 0, pal["cap_dark"]); P(d, 7, 0, pal["band"]); P(d, 8, 0, pal["band_hi"])
        R(d, 3, 1, 12, 1, out); R(d, 4, 1, 11, 1, pal["cap"]); R(d, 5, 1, 8, 1, pal["cap_hi"]); P(d, 7, 1, pal["cap_dark"]); P(d, 8, 1, pal["cap_dark"])
        R(d, 2, 2, 13, 2, out); R(d, 3, 2, 12, 2, pal["cap"]); R(d, 4, 2, 6, 2, pal["cap_hi"]); R(d, 10, 2, 12, 2, pal["cap_dark"]); P(d, 7, 2, pal["cap_dark"]); P(d, 8, 2, pal["cap_dark"])
        R(d, 2, 3, 13, 3, out); R(d, 3, 3, 12, 3, pal["band_dark"]); R(d, 4, 3, 11, 3, pal["band"]); R(d, 5, 3, 8, 3, pal["band_hi"]); P(d, 11, 3, pal["band_dark"]); P(d, 12, 3, pal["band_dark"])
        # 后帽檐（从后看只能看到两侧伸出的帽檐角 + 后调节带）
        R(d, 1, 4, 3, 4, out); R(d, 2, 4, 3, 4, pal["cap"]); R(d, 2, 4, 2, 4, pal["cap_hi"])
        R(d, 12, 4, 14, 4, out); R(d, 12, 4, 13, 4, pal["cap_dark"])
        R(d, 4, 4, 11, 4, pal["cap_dark"]); R(d, 5, 4, 9, 4, pal["band_dark"]); P(d, 7, 4, pal["band"]); P(d, 8, 4, pal["band_hi"]); P(d, 10, 4, pal["band_dark"])
        # 调节带扣/后缝
        R(d, 6, 2, 6, 3, pal["cap_dark"]); R(d, 9, 2, 9, 3, pal["cap_dark"])


def draw_back(char_id, pal, frame):
    img = Image.new("RGBA", (16, 32), T); d = ImageDraw.Draw(img)
    legs_front(d, pal, char_id, frame)
    draw_torso_back(d, pal, char_id, frame)
    draw_head_back(d, pal, char_id, frame)
    return img


# ------------------------------------------------------------------ sheets / preview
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
    # side/portrait 将在下一步补全；此处临时返回正面用于检查
    return draw_front(char_id, pal, frame)


def make_preview(use_preview_dir: bool = True) -> None:
    os.makedirs(PREVIEW_DIR, exist_ok=True)
    ids = ["player", "npc-a", "npc-b", "npc-c"]
    # 正面 + 背面 大图
    sheet = Image.new("RGBA", (4 * 220, 400), (247, 237, 216, 255))
    for i, cid in enumerate(ids):
        chars = make_sheet(cid, frames_partial) if use_preview_dir else Image.open(os.path.join(OUT, "chars", f"{cid}.png")).convert("RGBA")
        front = chars.crop((0, 0, 16, 32)).resize((160, 320), Image.NEAREST)
        back = chars.crop((0, 96, 16, 128)).resize((80, 160), Image.NEAREST)
        sheet.alpha_composite(front, (22 + i * 220, 8))
        sheet.alpha_composite(back, (130 + i * 220, 8))
    sheet.save(os.path.join(PREVIEW_DIR, "v5-front-back.png"))
    print("preview", os.path.join(PREVIEW_DIR, "v5-front-back.png"))


def main():
    write_public = "--preview" not in sys.argv
    if not write_public:
        make_preview(True)
        return
    # 正式写出（待补全 side/portrait 后启用）
    make_preview(False)


if __name__ == "__main__":
    main()
