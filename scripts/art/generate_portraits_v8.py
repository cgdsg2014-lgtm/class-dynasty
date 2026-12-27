#!/usr/bin/env python3
"""《班级王朝》角色头像 v8：48×48 逻辑像素原创绘制，导出 96×96（2× 最近邻，匹配对话头像 96px 显示）。

造型参考用户提供的角色设定图（仅参考风格/身份特征，不复制像素）：
- 玩家：黑色短发、绿色校服、金领带/胸针、细灰蓝框眼镜；
- A：紫色长直发、粉色大蝴蝶结、紫色开衫/白领/粉领结；
- B：棕色蓬松短发、深色圆框眼镜、棕黄开衫/白衬衫/锈红领带；
- C：青绿色平顶校园帽（金帽带/帽檐/徽章）、深青短发、青绿制服/白领。
A、C 不戴眼镜；只有玩家与 B 戴眼镜。眼睛为带高光的大眼；服装/头发有分层高光与暗部。
输出：public/assets/art/portraits/{player,npc-a,npc-b,npc-c}.png 96×96。
"""
from __future__ import annotations

import os
import sys
from PIL import Image, ImageDraw

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import generate_characters_v8 as v8

PAL = v8.PAL
T = v8.T
R, P = v8.R, v8.P
WHITE = (255, 253, 246, 255)
MOUTH = (184, 104, 100, 255)
MOUTH_D = (142, 76, 80, 255)
PREVIEW = os.path.join(v8.PREVIEW_DIR, "v8-portraits.png")
OUT = os.path.join(v8.OUT, "portraits")


def mirror_x(x1, x2):
    return 47 - x2, 47 - x1


def mR(d, x1, y1, x2, y2, c):
    R(d, x1, y1, x2, y2, c)
    a, b = mirror_x(x1, x2)
    R(d, a, y1, b, y2, c)


def mP(d, x, y, c):
    P(d, x, y, c)
    P(d, 47 - x, y, c)


def clothing_base(d, pal):
    out = pal["outline"]; outfit = pal["outfit"]; od = pal["outfit_dark"]; oh = pal["outfit_hi"]
    # 肩部/上衣
    R(d, 12, 40, 35, 41, out)
    R(d, 8, 42, 39, 42, out)
    R(d, 6, 43, 41, 43, out)
    R(d, 5, 44, 42, 47, out)
    R(d, 13, 41, 34, 41, outfit)
    R(d, 9, 42, 38, 42, outfit)
    R(d, 7, 43, 40, 43, outfit)
    R(d, 6, 44, 41, 47, outfit)
    # 肩部高光/侧面暗部
    R(d, 8, 42, 11, 42, oh); R(d, 7, 43, 9, 43, oh); R(d, 11, 41, 16, 41, oh)
    R(d, 36, 42, 38, 42, od); R(d, 38, 43, 40, 43, od); R(d, 39, 44, 41, 47, od); R(d, 32, 41, 34, 41, od)
    # 左右外缘暗线/缝线
    R(d, 7, 44, 7, 47, od); R(d, 40, 44, 40, 47, od)
    # 肩缝
    R(d, 11, 44, 13, 47, od) if False else None
    P(d, 10, 44, od); P(d, 10, 46, od); P(d, 37, 44, od); P(d, 37, 46, od)


def lapels_player(d, pal):
    out = pal["outline"]
    outfit, od, oh = pal["outfit"], pal["outfit_dark"], pal["outfit_hi"]
    shirt, shd = pal["shirt"], pal["shirt_sh"]
    accent, ad, ah = pal["accent"], pal["accent_dark"], pal["accent_hi"]
    # 白衬衫 V 区域
    R(d, 17, 41, 30, 41, shirt); R(d, 18, 42, 29, 42, shirt); R(d, 19, 43, 28, 43, shirt)
    R(d, 20, 44, 27, 44, shirt); R(d, 21, 45, 26, 45, shirt); R(d, 22, 46, 25, 46, shirt)
    R(d, 28, 42, 29, 43, shd); R(d, 26, 44, 27, 44, shd); R(d, 25, 46, 26, 46, shd)
    # 白领翻边
    R(d, 16, 40, 19, 41, shirt); R(d, 28, 40, 31, 41, shirt); R(d, 16, 42, 18, 43, shirt); R(d, 29, 42, 31, 43, shirt)
    P(d, 16, 40, out); P(d, 31, 40, out); P(d, 18, 44, shd); P(d, 29, 44, shd)
    # 金领带（结 + 垂带）
    R(d, 22, 42, 25, 43, accent); P(d, 22, 42, ah); P(d, 23, 42, ah); P(d, 25, 43, ad); P(d, 24, 43, ad)
    R(d, 23, 44, 24, 46, accent); R(d, 24, 44, 24, 46, ad); P(d, 23, 45, ah); P(d, 23, 46, ad)
    # 金边翻领 + 金扣
    R(d, 14, 42, 15, 45, accent); R(d, 32, 42, 33, 45, accent); P(d, 15, 43, ah); P(d, 32, 43, ad)
    R(d, 13, 44, 14, 47, oh); P(d, 13, 44, accent); P(d, 33, 44, accent); P(d, 33, 46, ad)
    # 胸针
    R(d, 17, 45, 18, 46, pal["outfit_dark"]); P(d, 17, 45, accent); P(d, 18, 46, ad)
    P(d, 15, 47, accent); P(d, 31, 47, accent)


def lapels_a(d, pal):
    out = pal["outline"]
    outfit, od, oh = pal["outfit"], pal["outfit_dark"], pal["outfit_hi"]
    shirt, shd = pal["shirt"], pal["shirt_sh"]
    accent, ad, ah = pal["accent"], pal["accent_dark"], pal["accent_hi"]
    # 白衬衫 V 区域
    R(d, 17, 41, 30, 41, shirt); R(d, 18, 42, 29, 42, shirt); R(d, 19, 43, 28, 43, shirt)
    R(d, 20, 44, 27, 44, shirt); R(d, 21, 45, 26, 45, shirt)
    R(d, 28, 42, 29, 43, shd); R(d, 26, 44, 27, 44, shd)
    # 白色翻领
    R(d, 16, 40, 19, 42, shirt); R(d, 28, 40, 31, 42, shirt); P(d, 18, 43, shd); P(d, 29, 43, shd)
    # 粉色领结：两环 + 结心 + 两条飘带
    R(d, 17, 42, 19, 44, accent); R(d, 28, 42, 30, 44, accent)
    P(d, 17, 42, ah); P(d, 18, 42, ah); P(d, 19, 43, ad); P(d, 28, 42, ah); P(d, 30, 42, ah); P(d, 29, 43, ad)
    R(d, 22, 43, 25, 44, accent); P(d, 22, 43, ah); P(d, 23, 43, ah); P(d, 24, 44, ad); P(d, 25, 44, accent)
    R(d, 21, 45, 22, 46, accent); P(d, 21, 46, ad); R(d, 25, 45, 26, 46, accent); P(d, 26, 46, ad); P(d, 23, 45, accent); P(d, 24, 46, accent)
    # 开衫门襟弧线/橙色高光
    P(d, 15, 42, oh); P(d, 15, 43, accent); P(d, 15, 44, oh); P(d, 32, 42, oh); P(d, 32, 43, accent); P(d, 32, 44, oh)
    P(d, 14, 45, oh); P(d, 14, 47, accent); P(d, 33, 45, oh); P(d, 33, 47, accent)
    # 小珍珠扣
    P(d, 33, 46, pal["shirt"]); P(d, 14, 46, pal["shirt"])


def lapels_b(d, pal):
    out = pal["outline"]
    outfit, od, oh = pal["outfit"], pal["outfit_dark"], pal["outfit_hi"]
    shirt, shd = pal["shirt"], pal["shirt_sh"]
    accent, ad, ah = pal["accent"], pal["accent_dark"], pal["accent_hi"]
    R(d, 17, 41, 30, 41, shirt); R(d, 18, 42, 29, 42, shirt); R(d, 19, 43, 28, 43, shirt)
    R(d, 20, 44, 27, 44, shirt); R(d, 21, 45, 26, 45, shirt); R(d, 22, 46, 25, 46, shirt)
    R(d, 28, 42, 29, 43, shd); R(d, 26, 44, 27, 44, shd); R(d, 25, 46, 26, 46, shd)
    # 白领翻边
    R(d, 16, 40, 19, 41, shirt); R(d, 28, 40, 31, 41, shirt); R(d, 16, 42, 18, 43, shirt); R(d, 29, 42, 31, 43, shirt)
    P(d, 18, 44, shd); P(d, 29, 44, shd)
    # 锈红领带
    R(d, 22, 42, 25, 43, accent); P(d, 22, 42, ah); P(d, 23, 42, ah); P(d, 25, 43, ad); P(d, 24, 43, ad)
    R(d, 23, 44, 24, 46, accent); R(d, 24, 44, 24, 46, ad); P(d, 23, 45, ah); P(d, 23, 46, ad)
    # 棕黄开衫翻领：浅色边 + 深色领底线
    R(d, 13, 42, 15, 46, oh); R(d, 14, 43, 15, 44, outfit); P(d, 15, 44, ad); P(d, 14, 46, accent)
    R(d, 32, 42, 34, 46, oh); R(d, 32, 43, 33, 44, outfit); P(d, 32, 44, ad); P(d, 33, 46, accent)
    P(d, 15, 47, ad); P(d, 32, 47, ad)
    # 纽扣/胸袋
    P(d, 16, 45, ad); P(d, 16, 47, ah); P(d, 31, 45, ad)
    R(d, 17, 46, 19, 46, od); P(d, 17, 46, accent)


def lapels_c(d, pal):
    out = pal["outline"]
    outfit, od, oh = pal["outfit"], pal["outfit_dark"], pal["outfit_hi"]
    shirt, shd = pal["shirt"], pal["shirt_sh"]
    band, bh, bd = pal["band"], pal["band_hi"], pal["band_dark"]
    R(d, 17, 41, 30, 41, shirt); R(d, 18, 42, 29, 42, shirt); R(d, 19, 43, 28, 43, shirt)
    R(d, 20, 44, 27, 44, shirt); R(d, 21, 45, 26, 45, shirt); R(d, 22, 46, 25, 46, shirt)
    R(d, 28, 42, 29, 43, shd); R(d, 26, 44, 27, 44, shd); R(d, 25, 46, 26, 46, shd)
    # 白色小翻领/领口
    R(d, 16, 40, 19, 42, shirt); R(d, 28, 40, 31, 42, shirt); P(d, 18, 43, shd); P(d, 29, 43, shd)
    P(d, 16, 40, out); P(d, 31, 40, out); P(d, 19, 42, out); P(d, 28, 42, out)
    # 深青领口细边
    R(d, 20, 42, 21, 42, od); R(d, 26, 42, 27, 42, od); P(d, 21, 43, od); P(d, 26, 43, od)
    # 青绿开衫门襟 + 金扣 + 金徽
    R(d, 13, 42, 15, 46, oh); R(d, 14, 43, 15, 45, outfit); P(d, 15, 43, od); P(d, 15, 45, od); P(d, 14, 46, band)
    R(d, 32, 42, 34, 46, oh); R(d, 32, 43, 33, 45, outfit); P(d, 32, 43, od); P(d, 32, 45, od); P(d, 33, 46, bh)
    R(d, 16, 44, 17, 45, bd); P(d, 16, 44, bh); P(d, 17, 45, band); P(d, 16, 46, band)
    P(d, 31, 44, band); P(d, 31, 46, bh)
    # 领口小别针
    P(d, 22, 42, bh); P(d, 25, 42, band)


def hair_back(d, pal, char_id):
    H, hi, sh = pal["hair"], pal["hair_hi"], pal["hair_sh"]
    out = pal["outline"]
    if char_id == "npc-a":
        # 长发披肩后片（x=4..43，垂到 y=46）
        R(d, 5, 16, 42, 40, out); R(d, 6, 17, 41, 40, H)
        R(d, 4, 42, 43, 46, out); R(d, 5, 42, 42, 46, H)
        # 发束/高光/阴影
        R(d, 7, 19, 10, 39, H); R(d, 6, 23, 8, 30, hi); R(d, 6, 36, 8, 43, sh); R(d, 38, 20, 41, 38, sh)
        P(d, 39, 24, hi); P(d, 38, 27, hi); P(d, 37, 41, sh); P(d, 37, 45, sh)
        R(d, 9, 44, 38, 46, sh) if False else None
        P(d, 38, 17, out); P(d, 42, 22, out); P(d, 43, 41, out); P(d, 4, 41, out)
    elif char_id == "npc-c":
        # 波波头后片 + 帽下两鬓
        R(d, 5, 16, 42, 35, out); R(d, 6, 17, 41, 34, H)
        R(d, 4, 30, 10, 35, out); R(d, 5, 30, 9, 34, H); R(d, 37, 30, 43, 35, out); R(d, 38, 30, 42, 34, H)
        P(d, 7, 19, hi); P(d, 7, 24, hi); P(d, 39, 20, sh); P(d, 40, 24, sh); P(d, 6, 33, sh); P(d, 41, 33, sh)
    elif char_id == "npc-b":
        # 蓬松短发后侧
        R(d, 8, 14, 39, 26, out); R(d, 9, 15, 38, 25, H)
        P(d, 10, 17, hi); P(d, 11, 16, hi); P(d, 37, 18, sh); P(d, 38, 23, sh); P(d, 12, 24, sh)
    else:
        R(d, 8, 14, 39, 25, out); R(d, 9, 15, 38, 24, H)
        P(d, 10, 17, hi); P(d, 11, 16, hi); P(d, 37, 18, sh); P(d, 38, 23, sh); P(d, 13, 23, sh)


def draw_face(d, pal):
    out = pal["outline"]; skin = pal["skin"]; shd = pal["skin_sh"]; hi = pal["skin_hi"]
    # 耳朵
    mR(d, 7, 24, 10, 30, out); mR(d, 8, 25, 10, 29, skin); mR(d, 9, 27, 10, 29, shd); mP(d, 8, 25, hi)
    # 脖子
    R(d, 19, 35, 28, 41, out); R(d, 20, 36, 27, 40, shd); R(d, 21, 37, 26, 40, skin); R(d, 21, 37, 26, 38, shd)
    # 脸部轮廓
    R(d, 13, 16, 34, 16, out)
    R(d, 11, 17, 36, 17, out)
    R(d, 10, 18, 37, 33, out)
    R(d, 12, 34, 35, 34, out)
    R(d, 15, 35, 32, 35, out)
    R(d, 19, 36, 28, 36, out)
    # 皮肤
    R(d, 14, 17, 33, 17, skin); R(d, 12, 18, 35, 18, skin); R(d, 11, 19, 36, 33, skin)
    R(d, 13, 34, 34, 34, skin); R(d, 16, 35, 31, 35, skin); R(d, 20, 36, 27, 36, skin)
    # 脸部明暗
    R(d, 35, 20, 36, 32, shd); P(d, 34, 34, shd); P(d, 31, 35, shd); P(d, 27, 36, shd)
    R(d, 12, 21, 12, 24, hi); P(d, 13, 20, hi); P(d, 14, 19, hi); P(d, 13, 25, hi)
    # 腮红（低对比 2px 高）
    R(d, 12, 30, 14, 31, pal["blush"]); R(d, 33, 30, 35, 31, pal["blush"])
    # 人中/鼻影
    R(d, 23, 29, 23, 31, shd); P(d, 24, 31, shd); P(d, 22, 29, hi)
    # 嘴：柔和微笑（嘴角上翘，下唇高光）
    P(d, 21, 33, MOUTH_D); R(d, 22, 34, 25, 34, MOUTH); P(d, 26, 33, MOUTH_D)
    P(d, 23, 35, hi); P(d, 24, 35, hi)


def draw_eyes(d, pal, char_id):
    lash = pal["lash"]; shd = pal["skin_sh"]; hi = pal["skin_hi"]
    # 大虹膜（6×6，x15..20）+ 1px 眼白（外侧），上睫毛 2 行，外眼角上挑
    mR(d, 13, 20, 21, 20, lash)
    mR(d, 14, 21, 20, 21, lash); mP(d, 12, 20, lash); mP(d, 12, 21, lash); mP(d, 21, 21, lash)
    # 眼白（左右各 1px 宽，y22-27）
    mR(d, 14, 22, 14, 27, WHITE); mR(d, 21, 22, 21, 27, WHITE)
    # 虹膜 6×6：外圈深、左上 2×2 高光、中心瞳孔、下方反光
    mR(d, 15, 22, 20, 22, pal["iris_dark"])
    mR(d, 15, 23, 20, 23, pal["iris_dark"]); mR(d, 16, 23, 17, 23, WHITE); mR(d, 18, 23, 19, 23, pal["iris_light"])
    mR(d, 15, 24, 15, 24, pal["iris"]); mR(d, 16, 24, 17, 24, WHITE); mR(d, 18, 24, 19, 24, pal["iris_dark"]); mR(d, 20, 24, 20, 24, pal["iris_dark"])
    mR(d, 15, 25, 15, 25, pal["iris"]); mR(d, 16, 25, 16, 25, WHITE); mR(d, 17, 25, 18, 25, pal["iris_dark"]); mR(d, 19, 25, 19, 25, pal["iris"]); mR(d, 20, 25, 20, 25, pal["iris_dark"])
    mR(d, 15, 26, 15, 26, pal["iris_light"]); mR(d, 16, 26, 16, 26, pal["iris"]); mR(d, 17, 26, 17, 26, pal["iris"]); mR(d, 18, 26, 18, 26, pal["iris_light"]); mR(d, 19, 26, 19, 26, pal["iris_dark"]); mR(d, 20, 26, 20, 26, pal["iris_dark"])
    mR(d, 15, 27, 20, 27, pal["iris_dark"]); mR(d, 16, 27, 17, 27, pal["iris"]); mR(d, 18, 27, 18, 27, pal["iris_light"]); mR(d, 19, 27, 19, 27, pal["iris_dark"])
    # 小高光点（右下）
    mP(d, 19, 26, WHITE); mP(d, 18, 27, WHITE)
    # 下眼睑
    mR(d, 15, 28, 20, 28, shd); mP(d, 16, 28, lash); mP(d, 19, 28, lash); mP(d, 14, 28, shd); mP(d, 21, 28, shd)
    # 眼周柔化
    mP(d, 13, 23, shd); mP(d, 22, 23, shd); mP(d, 15, 19, shd) if False else None
    # 眉毛（1px，眼睛上方；刘海会部分盖住）
    brow = pal["hair_sh"]
    if char_id == "npc-b":
        mR(d, 14, 18, 20, 18, brow); mP(d, 13, 19, brow); mP(d, 21, 19, brow)
    else:
        mR(d, 15, 18, 20, 18, brow); mP(d, 14, 19, brow); mP(d, 21, 19, brow)


def glasses(d, pal, char_id):
    g, gh, gd = pal["glasses"], pal["glasses_hi"], pal["glasses_dark"]
    out = pal["outline"]
    if char_id == "player":
        # 细灰蓝框：上/下沿 + 外侧竖框 + 鼻梁 + 镜腿
        mR(d, 14, 19, 21, 19, g); mR(d, 15, 29, 20, 29, g)
        mR(d, 12, 21, 13, 27, g); mR(d, 14, 20, 14, 20, g); mP(d, 14, 28, gd)
        mR(d, 16, 30, 19, 30, gd) if False else None
        R(d, 21, 22, 26, 22, g); P(d, 21, 22, gh); P(d, 26, 22, gd)
        # 鼻梁/镜腿 → 耳
        R(d, 10, 23, 11, 23, g); P(d, 9, 23, gh); R(d, 36, 23, 37, 23, g); P(d, 38, 23, gd)
        # 高光（左上光源）
        mP(d, 15, 20, gh); mP(d, 13, 22, gh)
        mR(d, 15, 21, 20, 21, g) if False else None
    elif char_id == "npc-b":
        # 深色粗圆框：2px 上沿/下沿/外沿 + 鼻梁 + 镜腿
        mR(d, 12, 18, 21, 19, g); mR(d, 14, 18, 20, 18, g)
        mR(d, 11, 20, 12, 28, g); mR(d, 14, 29, 20, 30, g); mR(d, 21, 20, 22, 28, g); mR(d, 14, 29, 14, 29, g)
        # 边角小高光
        mP(d, 15, 20, gh); mP(d, 13, 22, gh); mP(d, 14, 29, gh)
        # 鼻梁（较粗）
        R(d, 21, 22, 26, 23, g); P(d, 21, 22, gh); P(d, 26, 23, gd)
        # 镜腿到耳
        R(d, 9, 23, 10, 23, g); P(d, 9, 24, gd); R(d, 37, 23, 38, 23, g); P(d, 38, 24, gd)
        # 镜片高光反光
        mP(d, 15, 23, (255, 250, 236, 210)); mR(d, 19, 28, 19, 28, gh) if False else None


def hair_front(d, pal, char_id):
    H, hi, sh = pal["hair"], pal["hair_hi"], pal["hair_sh"]
    out = pal["outline"]
    if char_id == "player":
        # 顶部轮廓（带微翘发束）
        R(d, 14, 2, 33, 2, out); R(d, 15, 2, 32, 2, H); R(d, 16, 2, 26, 2, hi)
        R(d, 10, 3, 37, 3, out); R(d, 11, 3, 36, 3, H); R(d, 12, 3, 28, 3, hi); R(d, 33, 3, 36, 3, sh)
        R(d, 8, 4, 39, 4, out); R(d, 9, 4, 38, 4, H); R(d, 10, 4, 24, 4, hi); R(d, 34, 4, 38, 4, sh)
        R(d, 7, 5, 40, 5, out); R(d, 8, 5, 39, 5, H); R(d, 9, 5, 25, 5, hi); R(d, 35, 5, 39, 5, sh)
        R(d, 7, 6, 40, 14, out); R(d, 8, 6, 39, 14, H)
        # 侧分刘海：从左上扫向右侧，发梢 y15-19，留出眼镜/眼睛
        R(d, 8, 15, 39, 17, out); R(d, 8, 15, 39, 16, H)
        # 左侧刘海束（覆盖左额）
        R(d, 8, 15, 17, 19, H); P(d, 8, 20, H); P(d, 9, 20, H); P(d, 10, 20, H)
        P(d, 17, 19, sh); P(d, 18, 18, sh)
        # 中间斜刘海
        R(d, 18, 15, 26, 18, H); P(d, 25, 19, H); P(d, 26, 19, sh); P(d, 26, 20, sh); P(d, 21, 18, sh)
        # 右侧刘海
        R(d, 27, 15, 38, 18, H); P(d, 36, 19, H); P(d, 37, 19, H); P(d, 38, 19, H); P(d, 38, 20, H)
        # 两侧鬓发（耳朵前上方）
        R(d, 8, 15, 11, 25, H); R(d, 9, 16, 11, 20, hi) if False else None; P(d, 8, 26, H); P(d, 39, 20, sh)
        R(d, 36, 15, 39, 24, H); P(d, 38, 25, sh); P(d, 39, 23, sh)
        # 发束高光/暗部
        R(d, 12, 5, 18, 6, hi); P(d, 11, 7, hi); R(d, 14, 8, 20, 8, hi); P(d, 9, 9, sh); P(d, 22, 9, sh)
        R(d, 26, 6, 31, 6, sh); P(d, 32, 7, sh); P(d, 24, 10, sh); P(d, 18, 12, sh); P(d, 30, 11, sh); P(d, 36, 10, sh)
        P(d, 13, 12, hi); P(d, 14, 14, hi); P(d, 31, 14, sh); P(d, 35, 14, sh)
        # 头顶翘发
        R(d, 14, 0, 17, 1, out); R(d, 15, 0, 16, 1, H); P(d, 15, 0, hi)
        R(d, 29, 1, 33, 1, out); P(d, 30, 1, H); P(d, 31, 1, hi)
    elif char_id == "npc-a":
        # 顶部圆润 + 齐刘海（y15-19）+ 两侧长发
        R(d, 14, 2, 33, 2, out); R(d, 15, 2, 32, 2, H); R(d, 16, 2, 25, 2, hi)
        R(d, 10, 3, 37, 3, out); R(d, 11, 3, 36, 3, H); R(d, 12, 3, 27, 3, hi); R(d, 33, 3, 36, 3, sh)
        R(d, 8, 4, 39, 4, out); R(d, 9, 4, 38, 4, H); R(d, 10, 4, 25, 4, hi); R(d, 34, 4, 38, 4, sh)
        R(d, 6, 5, 41, 5, out); R(d, 7, 5, 40, 5, H); R(d, 8, 5, 26, 5, hi); R(d, 35, 5, 40, 5, sh)
        R(d, 6, 6, 41, 15, out); R(d, 7, 6, 40, 15, H)
        # 齐刘海：整片压到 y19，中间略短、两侧略长，留出眼睛 y21+
        R(d, 6, 15, 41, 18, out); R(d, 7, 15, 40, 17, H)
        R(d, 7, 18, 40, 19, H)
        P(d, 14, 20, H); P(d, 15, 20, H); P(d, 16, 20, H); P(d, 17, 20, H)
        P(d, 31, 20, H); P(d, 32, 20, H); P(d, 33, 20, H); P(d, 34, 20, H)
        # 中间分缝/发束（薄）
        R(d, 14, 15, 21, 17, sh); P(d, 18, 18, sh); P(d, 20, 18, sh); R(d, 27, 15, 34, 17, sh) if False else None
        P(d, 29, 18, sh); P(d, 31, 18, sh)
        # 侧发（垂到肩下，覆盖耳朵外侧）
        R(d, 5, 15, 12, 45, out); R(d, 6, 15, 11, 45, H); R(d, 5, 30, 8, 45, H)
        R(d, 35, 15, 42, 45, out); R(d, 36, 15, 41, 45, H); R(d, 39, 30, 42, 45, H)
        # 侧发高光/暗部
        R(d, 7, 18, 10, 21, hi); P(d, 7, 23, hi); P(d, 8, 26, hi); P(d, 8, 33, hi); P(d, 8, 40, sh); P(d, 11, 28, sh); P(d, 11, 36, sh)
        R(d, 37, 18, 38, 21, sh) if False else None; P(d, 38, 19, sh); P(d, 40, 27, sh); P(d, 41, 32, hi); P(d, 39, 38, sh); P(d, 36, 31, sh)
        # 头顶/刘海高光
        R(d, 11, 5, 18, 6, hi); P(d, 10, 7, hi); R(d, 13, 8, 20, 8, hi); R(d, 25, 5, 31, 5, hi); P(d, 34, 8, sh); P(d, 22, 10, sh); P(d, 26, 12, sh)
        P(d, 12, 12, hi); P(d, 16, 13, hi); P(d, 30, 12, sh); P(d, 36, 13, sh); P(d, 12, 16, sh); P(d, 35, 17, sh)
        # 头顶粉色大蝴蝶结（画面右 = 角色左侧）；两个环 + 结心 + 垂带，不遮眼镜
        R(d, 33, 6, 38, 9, out); R(d, 34, 7, 37, 8, pal["accent"]); R(d, 35, 7, 36, 8, pal["accent_hi"]); P(d, 38, 7, pal["accent"]); P(d, 39, 8, pal["accent_dark"])
        R(d, 39, 5, 44, 9, out); R(d, 40, 6, 43, 8, pal["accent"]); R(d, 41, 6, 42, 7, pal["accent_hi"]); P(d, 44, 6, pal["accent"]); P(d, 43, 8, pal["accent_dark"])
        # 结心
        R(d, 37, 7, 40, 10, out); R(d, 38, 8, 39, 9, pal["accent_hi"]); P(d, 38, 9, pal["accent_dark"]); P(d, 39, 9, pal["accent"])
        # 飘带
        R(d, 37, 10, 39, 14, out); R(d, 38, 10, 38, 13, pal["accent"]); P(d, 38, 12, pal["accent_hi"]); P(d, 39, 14, pal["accent_dark"])
        R(d, 40, 10, 42, 13, out); R(d, 40, 10, 41, 12, pal["accent_dark"]); P(d, 41, 12, pal["accent"]); P(d, 42, 13, pal["accent_dark"])
        # 蝴蝶结下缘阴影
        P(d, 34, 9, pal["accent_dark"]); P(d, 40, 9, pal["accent_dark"]); P(d, 43, 9, pal["accent_dark"])
    elif char_id == "npc-b":
        # 蓬松棕发：顶部多处翘发/圆弧；碎刘海到 y19
        R(d, 13, 1, 16, 2, out); R(d, 14, 1, 15, 2, H); P(d, 14, 1, hi)
        R(d, 28, 1, 32, 2, out); R(d, 29, 1, 31, 2, H); P(d, 29, 1, hi)
        R(d, 9, 3, 38, 3, out); R(d, 10, 3, 37, 3, H); R(d, 11, 3, 26, 3, hi); R(d, 33, 3, 37, 3, sh)
        R(d, 7, 4, 40, 4, out); R(d, 8, 4, 39, 4, H); R(d, 9, 4, 25, 4, hi); R(d, 35, 4, 39, 4, sh)
        R(d, 6, 5, 41, 5, out); R(d, 7, 5, 40, 5, H); R(d, 8, 5, 24, 5, hi); R(d, 36, 5, 40, 5, sh)
        R(d, 6, 6, 41, 14, out); R(d, 7, 6, 40, 14, H)
        # 蓬松碎刘海（不规则：左长、中短、右短），y15-19
        R(d, 6, 15, 41, 17, out); R(d, 7, 15, 40, 16, H)
        R(d, 7, 17, 20, 19, H); R(d, 9, 20, 17, 20, H)
        P(d, 22, 18, H); P(d, 23, 19, H); P(d, 24, 20, H); P(d, 27, 18, H); P(d, 28, 19, H); P(d, 29, 20, H)
        R(d, 31, 17, 40, 19, H); P(d, 36, 20, H); P(d, 39, 20, H); P(d, 34, 19, sh); P(d, 38, 18, sh)
        # 侧发/鬓角（耳前）
        R(d, 6, 15, 11, 26, H); R(d, 36, 15, 41, 25, H); P(d, 7, 27, H); P(d, 40, 26, sh); P(d, 39, 23, sh)
        # 发束/高光/暗部
        R(d, 11, 5, 18, 6, hi); P(d, 10, 7, hi); R(d, 13, 8, 20, 8, hi); R(d, 25, 5, 31, 5, hi)
        P(d, 22, 9, sh); P(d, 26, 6, sh); P(d, 32, 8, sh); P(d, 24, 11, sh); P(d, 29, 12, sh); P(d, 35, 10, sh)
        P(d, 12, 11, hi); P(d, 14, 13, hi); P(d, 31, 14, sh); P(d, 36, 14, sh); P(d, 18, 15, sh); P(d, 27, 15, sh)
        # 顶部翘发/发旋
        P(d, 20, 2, hi); P(d, 21, 3, sh); P(d, 17, 4, sh); P(d, 24, 4, hi); P(d, 30, 2, hi); P(d, 35, 6, sh)
        R(d, 18, 0, 20, 1, out); R(d, 19, 0, 19, 1, H); P(d, 19, 0, hi)
    else:
        # C：青绿色平顶校园帽 + 帽下深青波波头
        # 顶部帽子：帽顶 y2-10、金帽带 y10-12、帽檐 y13-15
        R(d, 15, 2, 32, 2, out); R(d, 16, 2, 31, 2, pal["cap"]); R(d, 16, 2, 22, 2, pal["cap_hi"]); R(d, 27, 2, 31, 2, pal["cap_dark"])
        R(d, 11, 3, 36, 3, out); R(d, 12, 3, 35, 3, pal["cap"]); R(d, 12, 3, 22, 3, pal["cap_hi"]); R(d, 29, 3, 35, 3, pal["cap_dark"])
        R(d, 9, 4, 38, 4, out); R(d, 10, 4, 37, 4, pal["cap"]); R(d, 10, 4, 21, 4, pal["cap_hi"]); R(d, 31, 4, 37, 4, pal["cap_dark"])
        R(d, 8, 5, 39, 5, out); R(d, 9, 5, 38, 5, pal["cap"]); R(d, 9, 5, 20, 5, pal["cap_hi"]); R(d, 31, 5, 38, 5, pal["cap_dark"])
        R(d, 8, 6, 39, 10, out); R(d, 9, 6, 38, 10, pal["cap"]); R(d, 10, 6, 19, 10, pal["cap_hi"]) if False else None
        # 帽身竖向拼缝
        R(d, 23, 4, 24, 9, pal["cap_dark"]) if False else None
        P(d, 24, 4, pal["cap_dark"]); P(d, 24, 6, pal["cap_dark"]); P(d, 24, 8, pal["cap_dark"]); R(d, 29, 3, 29, 9, pal["cap_dark"]) if False else None
        # 帽顶亮面/暗部
        R(d, 11, 4, 18, 4, pal["cap_hi"]); P(d, 10, 5, pal["cap_hi"]); R(d, 31, 4, 36, 4, pal["cap_dark"]); P(d, 37, 5, pal["cap_dark"])
        # 帽徽（正中）：金边 + 青底小徽
        R(d, 22, 5, 25, 8, out); R(d, 23, 5, 24, 8, pal["band"]); P(d, 23, 6, pal["band_hi"]); P(d, 24, 8, pal["band_dark"]); P(d, 24, 5, pal["cap_hi"]) if False else None
        # 帽带 y10-12
        R(d, 8, 10, 39, 12, out); R(d, 8, 10, 39, 12, pal["cap_dark"]); R(d, 9, 10, 38, 11, pal["band"]); R(d, 10, 10, 22, 10, pal["band_hi"]); R(d, 31, 11, 38, 11, pal["band_dark"]); R(d, 9, 11, 38, 11, pal["band"])
        P(d, 12, 10, pal["band_hi"]); P(d, 20, 10, pal["band_hi"]); P(d, 30, 10, pal["band_dark"])
        # 帽带金属扣（侧边）
        R(d, 34, 10, 36, 12, out); R(d, 35, 10, 35, 11, pal["band_hi"]); P(d, 35, 12, pal["band_dark"])
        # 帽檐 y13-15（宽出帽身，下缘深色）
        R(d, 4, 13, 43, 15, out); R(d, 5, 13, 42, 14, pal["cap_dark"]); R(d, 6, 13, 39, 13, pal["cap"]); R(d, 6, 13, 22, 13, pal["cap_hi"]); R(d, 36, 13, 42, 13, pal["cap_dark"]); R(d, 5, 14, 42, 14, pal["cap_dark"])
        # 帽檐下阴影（刘海顶部）
        R(d, 8, 16, 39, 16, pal["cap_dark"])
        # 帽下刘海：整行 y16-19，发梢 y20（帽檐投影压在刘海上）
        R(d, 7, 16, 40, 17, H); R(d, 8, 17, 39, 19, H); R(d, 9, 20, 17, 20, H); P(d, 22, 19, H); P(d, 23, 20, H); P(d, 28, 19, H); P(d, 29, 20, H); R(d, 32, 20, 40, 20, H)
        # 刘海高光/暗部
        R(d, 11, 17, 18, 17, hi); P(d, 10, 18, hi); P(d, 22, 17, sh); P(d, 26, 18, sh); P(d, 32, 18, sh); P(d, 36, 17, sh); P(d, 14, 19, sh)
        # 两侧波波头（耳朵前）
        R(d, 6, 16, 11, 35, out); R(d, 7, 16, 10, 35, H); R(d, 36, 16, 41, 35, out); R(d, 37, 16, 40, 35, H)
        R(d, 5, 30, 11, 35, out); R(d, 6, 30, 10, 35, H); R(d, 36, 30, 42, 35, out); R(d, 37, 30, 41, 35, H)
        P(d, 10, 18, hi); P(d, 10, 22, hi); P(d, 9, 27, sh); P(d, 38, 19, sh); P(d, 39, 24, sh); P(d, 40, 30, hi); P(d, 37, 34, sh)
        # 帽檐下压住发根的小阴影
        P(d, 8, 17, pal["cap_dark"]); P(d, 9, 17, pal["cap_dark"]); P(d, 38, 17, pal["cap_dark"]); P(d, 39, 17, pal["cap_dark"])


def build_portrait(char_id):
    pal = PAL[char_id]
    img = Image.new("RGBA", (48, 48), T); d = ImageDraw.Draw(img)
    # 后层头发（长发/波波后片/短发后片）在衣服后
    hair_back(d, pal, char_id)
    clothing_base(d, pal)
    if char_id == "player":
        lapels_player(d, pal)
    elif char_id == "npc-a":
        lapels_a(d, pal)
    elif char_id == "npc-b":
        lapels_b(d, pal)
    else:
        lapels_c(d, pal)
    draw_face(d, pal)
    # 前层头发/帽子（会盖住额头、部分眉毛）
    hair_front(d, pal, char_id)
    draw_eyes(d, pal, char_id)
    if char_id in ("player", "npc-b"):
        glasses(d, pal, char_id)
    # A 的长发前侧发束盖在肩部外侧（与后片相连）
    if char_id == "npc-a":
        H, hi, sh, out = pal["hair"], pal["hair_hi"], pal["hair_sh"], pal["outline"]
        R(d, 5, 30, 12, 45, out); R(d, 6, 30, 11, 45, H); R(d, 6, 20, 11, 29, H)
        R(d, 35, 30, 42, 45, out); R(d, 36, 30, 41, 45, H); R(d, 36, 20, 41, 29, H)
        # 前侧发束再压住一点衣服肩线，保持连续
        P(d, 8, 33, hi); P(d, 8, 37, hi); P(d, 9, 42, sh); P(d, 39, 33, sh); P(d, 40, 38, hi); P(d, 38, 43, sh)
        P(d, 7, 30, out); P(d, 40, 30, out)
    # 面部再压一层极淡的额头/下巴高光（不遮五官）
    P(d, 23, 36, pal["skin_hi"]) if False else None
    # 2× 导出 96×96
    return img.resize((96, 96), Image.NEAREST), img


def preview():
    ids = ["player", "npc-a", "npc-b", "npc-c"]
    big = Image.new("RGBA", (4 * 220, 240), (247, 237, 216, 255))
    for i, cid in enumerate(ids):
        _, logical = build_portrait(cid)
        big.alpha_composite(logical.resize((192, 192), Image.NEAREST), (14 + i * 220, 16))
    os.makedirs(v8.PREVIEW_DIR, exist_ok=True)
    big.save(PREVIEW)
    print("portrait preview", PREVIEW)


def main():
    os.makedirs(OUT, exist_ok=True)
    for cid in ["player", "npc-a", "npc-b", "npc-c"]:
        out96, _ = build_portrait(cid)
        out96.save(os.path.join(OUT, f"{cid}.png"))
    print("portraits v8 written 96x96")
    preview()


if __name__ == "__main__":
    if "--preview" in sys.argv:
        preview()
    else:
        main()
