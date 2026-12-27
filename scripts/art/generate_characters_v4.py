#!/usr/bin/env python3
"""《班级王朝》角色美术重制 v4 —— 原创程序像素绘制（无 AI、无外部素材）。

改进重点：
- 16×32 行走图：头身比例更协调；头发有分层轮廓/高光/阴影；眼睛改为 1px 眼白高光 + 2 行虹膜，
  去掉浮肿眼白；嘴巴缩小为柔和 2px 微笑；上色更干净、增加衣服褶皱/领口/纽扣/鞋子细节；
  四个方向（下/左/右/上）与行走帧重新绘制，不再是粗糙复制。
- 48×48 头像：由 v4 头部/肩部像素美术重采样为 3× 并补画眼睛高光、发丝高光、配饰（花/眼镜/发箍）、
  腮红与衣领细节，保持与行走图完全一致的角色形象。
输出路径/规格与 v3 完全一致：chars/<id>.png 64×128（4 方向 × 4 帧，每帧 16×32）；portraits/<id>.png 48×48。
用法：python scripts/art/generate_characters_v4.py
"""
from __future__ import annotations

import os
import sys
from PIL import Image, ImageDraw

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.path.join(ROOT, "public", "assets", "art")
PREVIEW_DIR = os.path.join(ROOT, ".tmp", "char-review")

T = (0, 0, 0, 0)
OUTLINE = (42, 31, 37, 255)
EYE_DARK = (44, 32, 42, 255)
EYE_WHITE = (255, 251, 240, 255)
MOUTH = (178, 98, 96, 255)
MOUTH_D = (132, 68, 74, 255)

PAL = {
    "player": dict(
        style="short", bottom="pants",
        hair=(48, 46, 64, 255), hair_hi=(102, 100, 136, 255), hair_sh=(31, 30, 46, 255), hair_out=(27, 24, 36, 255),
        skin=(248, 214, 184, 255), skin_sh=(219, 168, 138, 255), skin_hi=(255, 236, 210, 255), blush=(244, 180, 162, 255),
        iris=(88, 150, 112, 255), iris_light=(156, 208, 158, 255), iris_dark=(42, 90, 72, 255),
        outfit=(48, 114, 84, 255), outfit_dark=(28, 74, 56, 255), outfit_hi=(92, 162, 122, 255),
        shirt=(251, 247, 236, 255), shirt_sh=(207, 196, 176, 255),
        accent=(238, 196, 98, 255), accent_dark=(168, 122, 50, 255), accent_hi=(255, 228, 154, 255),
        pants=(50, 62, 90, 255), pants_dark=(32, 42, 64, 255), pants_hi=(76, 92, 126, 255),
        shoes=(84, 56, 40, 255), shoes_hi=(146, 98, 66, 255), shoes_dark=(52, 34, 28, 255), socks=T,
        lash=(38, 28, 36, 255),
    ),
    "npc-a": dict(
        style="long", bottom="skirt",
        hair=(118, 86, 158, 255), hair_hi=(172, 138, 214, 255), hair_sh=(80, 56, 116, 255), hair_out=(53, 36, 80, 255),
        skin=(252, 219, 196, 255), skin_sh=(225, 174, 154, 255), skin_hi=(255, 238, 220, 255), blush=(247, 178, 178, 255),
        iris=(158, 112, 208, 255), iris_light=(218, 180, 246, 255), iris_dark=(102, 68, 148, 255),
        outfit=(166, 136, 208, 255), outfit_dark=(112, 86, 158, 255), outfit_hi=(210, 186, 240, 255),
        shirt=(253, 248, 238, 255), shirt_sh=(216, 202, 188, 255),
        accent=(238, 122, 160, 255), accent_dark=(176, 78, 114, 255), accent_hi=(255, 190, 208, 255),
        skirt=(86, 62, 118, 255), skirt_dark=(54, 38, 82, 255), skirt_hi=(126, 96, 162, 255),
        shoes=(88, 56, 74, 255), shoes_hi=(144, 96, 116, 255), shoes_dark=(54, 32, 46, 255),
        socks=(250, 242, 230, 255), socks_sh=(206, 190, 186, 255),
        lash=(44, 30, 44, 255),
    ),
    "npc-b": dict(
        style="messy", bottom="pants",
        hair=(132, 88, 52, 255), hair_hi=(196, 146, 98, 255), hair_sh=(88, 56, 34, 255), hair_out=(68, 44, 30, 255),
        skin=(244, 204, 166, 255), skin_sh=(208, 156, 118, 255), skin_hi=(255, 230, 200, 255), blush=(236, 168, 140, 255),
        iris=(196, 130, 58, 255), iris_light=(248, 194, 108, 255), iris_dark=(124, 76, 36, 255),
        outfit=(202, 144, 76, 255), outfit_dark=(146, 94, 44, 255), outfit_hi=(244, 190, 118, 255),
        shirt=(252, 245, 230, 255), shirt_sh=(214, 198, 170, 255),
        accent=(166, 92, 52, 255), accent_dark=(110, 58, 34, 255), accent_hi=(222, 140, 86, 255),
        pants=(76, 62, 56, 255), pants_dark=(48, 38, 36, 255), pants_hi=(108, 90, 80, 255),
        shoes=(82, 54, 38, 255), shoes_hi=(138, 94, 62, 255), shoes_dark=(52, 34, 28, 255), socks=T,
        glasses=(232, 186, 104, 255), glasses_dark=(128, 88, 44, 255), lash=(46, 30, 24, 255),
    ),
    "npc-c": dict(
        style="bob", bottom="pants",
        hair=(46, 116, 128, 255), hair_hi=(112, 180, 178, 255), hair_sh=(28, 76, 90, 255), hair_out=(22, 52, 66, 255),
        skin=(250, 217, 192, 255), skin_sh=(218, 172, 146, 255), skin_hi=(255, 236, 218, 255), blush=(244, 176, 164, 255),
        iris=(58, 152, 160, 255), iris_light=(134, 216, 210, 255), iris_dark=(28, 92, 112, 255),
        outfit=(74, 148, 148, 255), outfit_dark=(42, 102, 110, 255), outfit_hi=(130, 194, 186, 255),
        shirt=(252, 246, 232, 255), shirt_sh=(214, 204, 182, 255),
        accent=(246, 236, 206, 255), accent_dark=(182, 164, 128, 255), accent_hi=(255, 250, 230, 255),
        band=(240, 194, 100, 255), band_hi=(255, 228, 148, 255), band_dark=(164, 116, 50, 255),
        pants=(48, 64, 88, 255), pants_dark=(30, 44, 64, 255), pants_hi=(74, 94, 120, 255),
        shoes=(74, 54, 46, 255), shoes_hi=(126, 90, 72, 255), shoes_dark=(46, 32, 28, 255), socks=T,
        lash=(30, 34, 44, 255),
    ),
}


def R(d, x1, y1, x2, y2, c):
    if x2 < x1: x1, x2 = x2, x1
    if y2 < y1: y1, y2 = y2, y1
    d.rectangle([x1, y1, x2, y2], fill=c)


def P(d, x, y, c):
    if 0 <= x < 64 and 0 <= y < 128:
        d.point((x, y), fill=c)


def eye_front(d, pal, xL, blink=False, frame=0):
    """柔和像素眼：1 行上睫毛 + 2×2 虹膜/高光（白高光只占 1px，不再整排眼白）。"""
    lash = pal["lash"]
    white = EYE_WHITE
    if blink:
        R(d, xL, 9, xL + 1, 9, lash)
        P(d, xL + 2, 10, pal["skin_sh"])
        return
    # left eye (outer-left) at xL..xL+1 ; right eye at xL+4..xL+5 (mirrored)
    R(d, xL, 8, xL + 1, 8, lash)
    P(d, xL, 9, white); P(d, xL + 1, 9, pal["iris_light"])
    P(d, xL, 10, pal["iris"]); P(d, xL + 1, 10, pal["iris_dark"])
    # sparkle (frame 2 adds a second tiny highlight for idle charm)
    if frame == 2:
        P(d, xL + 1, 9, (255, 255, 250, 255))
    xr = xL + 4
    R(d, xr, 8, xr + 1, 8, lash)
    P(d, xr, 9, pal["iris_light"]); P(d, xr + 1, 9, white)
    P(d, xr, 10, pal["iris_dark"]); P(d, xr + 1, 10, pal["iris"])
    if frame == 2:
        P(d, xr, 9, (255, 255, 250, 255))


def draw_brows(d, pal, style):
    # 细眉毛：只画在外侧 1-2px，颜色比头发略深，避免凶相
    if style == "messy":
        P(d, 5, 7, pal["hair_sh"]); P(d, 10, 7, pal["hair_sh"])
    elif style == "long":
        P(d, 5, 7, pal["hair_sh"]); P(d, 10, 7, pal["hair_sh"])


def draw_shoe(d, pal, x, y=29):
    # 4x3 小皮鞋/乐福鞋：深色轮廓 + 亮面鞋头 + 鞋底
    R(d, x - 1, y, x + 2, y + 2, pal["shoes_dark"])
    R(d, x, y, x + 2, y + 1, pal["shoes"])
    P(d, x, y, pal["shoes_hi"]); P(d, x + 1, y, pal["shoes_hi"])
    R(d, x, y + 2, x + 2, y + 2, pal["shoes_dark"])


def draw_legs_front(d, pal, char_id, frame):
    step_l = -1 if frame == 1 else 0
    step_r = 1 if frame == 3 else 0
    bottom = pal["bottom"]
    if bottom == "skirt":
        # 裙子（A-line 百褶裙）
        R(d, 4, 23, 11, 23, pal["skirt_dark"])
        R(d, 3, 24, 12, 25, pal["skirt_dark"])
        R(d, 4, 24, 11, 24, pal["skirt"])
        R(d, 4, 25, 11, 25, pal["skirt_dark"])
        R(d, 5, 23, 10, 23, pal["skirt"])
        R(d, 5, 24, 10, 25, pal["skirt"])
        # 褶皱与高光
        P(d, 5, 24, pal["skirt_hi"]); P(d, 5, 25, pal["skirt_hi"])
        P(d, 6, 25, pal["skirt_dark"]); P(d, 9, 25, pal["skirt_dark"]); P(d, 10, 24, pal["skirt_dark"])
        # 白色短袜
        for x in (4 + step_l, 9 + step_r):
            R(d, x - 1, 26, x + 2, 28, pal["shoes_dark"])
            R(d, x, 26, x + 2, 28, pal["socks"])
            R(d, x + 2, 26, x + 2, 28, pal["socks_sh"])
            P(d, x, 26, pal["shoes_hi"] if False else pal["socks"])
        draw_shoe(d, pal, 4 + step_l, 29)
        draw_shoe(d, pal, 9 + step_r, 29)
        return
    # 长裤：腰带 + 左右裤腿（有轮廓/高光/裤缝），行走帧错步
    R(d, 3, 23, 12, 23, OUTLINE)
    R(d, 4, 23, 11, 23, pal["pants_dark"])
    P(d, 7, 23, pal["accent"]); P(d, 8, 23, pal["accent_dark"])
    for x, dx in ((4, step_l), (9, step_r)):
        bx = x + dx
        R(d, bx - 1, 24, bx + 3, 28, OUTLINE)
        R(d, bx, 24, bx + 2, 28, pal["pants"])
        R(d, bx, 24, bx + 1, 27, pal["pants"])
        R(d, bx + 2, 24, bx + 2, 28, pal["pants_dark"])
        P(d, bx, 25, pal["pants_hi"]); P(d, bx, 26, pal["pants_hi"])
        draw_shoe(d, pal, bx, 29)
    # 双腿之间的裤缝暗线
    R(d, 7, 24, 8, 28, OUTLINE)


def draw_torso_front(d, pal, char_id, frame):
    style = pal["style"]
    accent = pal["accent"]; ad = pal["accent_dark"]; ah = pal["accent_hi"]
    # 轮廓（略圆肩：顶部收 1px）
    R(d, 2, 15, 13, 22, OUTLINE)
    R(d, 3, 14, 12, 14, OUTLINE)
    R(d, 3, 15, 12, 21, pal["outfit"])
    R(d, 3, 14, 12, 14, pal["outfit"])
    # 肩部/侧面明暗
    R(d, 3, 15, 4, 21, pal["outfit_dark"]); R(d, 4, 15, 5, 16, pal["outfit_dark"])
    R(d, 11, 15, 12, 21, pal["outfit_dark"])
    R(d, 5, 15, 8, 15, pal["outfit_hi"]); P(d, 6, 16, pal["outfit_hi"]); P(d, 9, 16, pal["outfit_hi"])
    # 衬衫 V 领
    R(d, 6, 15, 9, 16, pal["shirt"])
    R(d, 7, 17, 8, 18, pal["shirt"])
    P(d, 9, 15, pal["shirt_sh"]); P(d, 9, 16, pal["shirt_sh"]); P(d, 8, 17, pal["shirt_sh"])
    # 翻领：亮边勾出西装/开衫的层次
    R(d, 6, 14, 6, 15, pal["outfit_hi"]); R(d, 9, 14, 9, 15, pal["outfit_hi"])
    P(d, 5, 16, pal["outfit_hi"]); P(d, 10, 16, pal["outfit_hi"])
    P(d, 5, 17, pal["outfit_dark"]); P(d, 10, 17, pal["outfit_dark"])
    # 领带/领结
    if char_id == "npc-a":
        # 粉色蝴蝶结 + 两条飘带
        R(d, 6, 15, 7, 16, accent); R(d, 8, 15, 9, 16, accent)
        P(d, 6, 15, ah); P(d, 9, 15, ah); P(d, 7, 16, ad); P(d, 8, 16, ad)
        R(d, 7, 17, 7, 19, accent); R(d, 8, 17, 8, 18, ad); P(d, 8, 19, accent)
        P(d, 7, 16, ah); P(d, 8, 16, accent)
        # 开衫金扣
        P(d, 5, 19, pal["accent_hi"] if False else pal["band"] if "band" in pal else pal["outfit_hi"])
        P(d, 10, 19, "outfit_hi") if False else None
    else:
        # 领带（玩家金 / B 锈红 / C 米金）
        R(d, 7, 15, 8, 18, accent)
        P(d, 7, 15, ad); P(d, 8, 15, ad)
        P(d, 7, 16, ah); P(d, 7, 17, accent)
        P(d, 7, 19, ad); P(d, 8, 19, accent)
        if char_id == "npc-c":
            P(d, 9, 15, pal["band_dark"]); P(d, 6, 16, pal["band"])  # 领口一点金饰
    # 纽扣/口袋等细节
    if char_id == "player":
        P(d, 6, 18, accent); P(d, 6, 20, accent)
        P(d, 9, 18, ad); P(d, 9, 20, ad)
        P(d, 5, 19, pal["outfit_hi"]); P(d, 10, 19, pal["outfit_hi"])
        # 胸袋金边
        R(d, 9, 17, 10, 17, pal["accent_dark"]); P(d, 9, 17, accent)
    elif char_id == "npc-b":
        # 开衫纽扣 + 针织纹理
        P(d, 5, 18, ad); P(d, 5, 20, ad); P(d, 10, 18, ah); P(d, 10, 20, pal["outfit_hi"])
        P(d, 4, 19, pal["outfit_hi"]); P(d, 11, 19, pal["outfit_dark"])
    elif char_id == "npc-c":
        P(d, 5, 18, accent); P(d, 5, 20, ad); P(d, 10, 18, pal["outfit_hi"]); P(d, 10, 20, pal["outfit_dark"])
        # 胸牌/校徽
        R(d, 9, 17, 10, 18, pal["band_dark"]); P(d, 9, 17, pal["band_hi"]); P(d, 10, 18, pal["band"])
    # 袖口 + 手（不再是一团纯黑）
    R(d, 2, 21, 4, 23, OUTLINE); R(d, 3, 21, 4, 22, pal["skin"]); P(d, 4, 22, pal["skin_sh"]); P(d, 3, 22, pal["skin_hi"])
    P(d, 4, 20, pal["outfit_dark"]); P(d, 3, 20, pal["outfit_hi"])
    R(d, 11, 21, 13, 23, OUTLINE); R(d, 11, 21, 12, 22, pal["skin"]); P(d, 11, 22, pal["skin_sh"]); P(d, 12, 21, pal["skin_hi"])
    P(d, 11, 20, pal["outfit_dark"]); P(d, 12, 20, pal["outfit_hi"])
    # 身体整体暗部/腰带
    R(d, 3, 22, 12, 22, pal["outfit_dark"])
    if frame in (1, 3):
        # 行走时一侧手臂微摆（用高光/暗部像素暗示）
        if frame == 1:
            P(d, 3, 21, pal["skin"]); P(d, 12, 20, pal["outfit_hi"])
        else:
            P(d, 4, 20, pal["outfit_hi"]); P(d, 12, 21, pal["skin"])


# ------------------------------------------------------------------ hair (front)
def hair_front_player(d, pal):
    H, hi, sh, out = pal["hair"], pal["hair_hi"], pal["hair_sh"], pal["hair_out"]
    # 顶部/后脑轮廓
    R(d, 4, 1, 11, 1, out); R(d, 3, 2, 12, 2, out)
    R(d, 2, 3, 13, 3, out); R(d, 2, 4, 13, 5, out)
    # 发块
    R(d, 4, 2, 11, 2, H); R(d, 3, 3, 12, 4, H); R(d, 3, 5, 12, 5, H)
    R(d, 2, 4, 2, 8, H); R(d, 13, 4, 13, 7, H)
    # 高光（左上光源）
    R(d, 4, 2, 6, 2, hi); R(d, 4, 3, 7, 3, hi); P(d, 5, 4, hi); P(d, 6, 4, hi); P(d, 9, 2, hi)
    # 侧发
    R(d, 3, 6, 3, 8, H); R(d, 12, 6, 12, 8, sh)
    P(d, 3, 9, H); P(d, 12, 9, sh)
    # 侧分刘海：左厚右薄，露出右额
    R(d, 4, 6, 7, 6, H); P(d, 8, 6, sh); P(d, 9, 6, H)
    R(d, 4, 7, 5, 7, H); P(d, 6, 7, H); P(d, 7, 7, sh); P(d, 9, 7, H)
    P(d, 3, 7, H); P(d, 10, 7, sh) if False else None
    # 发丝暗线
    P(d, 8, 4, sh); P(d, 9, 5, sh); P(d, 10, 5, sh); P(d, 11, 4, sh); P(d, 12, 5, sh)
    P(d, 5, 5, sh); P(d, 4, 6, sh)


def hair_front_a(d, pal):
    H, hi, sh, out = pal["hair"], pal["hair_hi"], pal["hair_sh"], pal["hair_out"]
    accent, ad, ah = pal["accent"], pal["accent_dark"], pal["accent_hi"]
    # 顶部蓬松轮廓
    R(d, 4, 1, 11, 1, out); R(d, 3, 2, 12, 2, out); R(d, 2, 3, 13, 3, out); R(d, 2, 4, 13, 5, out)
    R(d, 4, 2, 11, 2, H); R(d, 3, 3, 12, 4, H); R(d, 3, 5, 12, 5, H)
    # 两侧长发（垂到肩/胸前，先画后层再画脸旁）
    R(d, 2, 4, 3, 15, H); R(d, 1, 6, 1, 14, out); R(d, 2, 15, 3, 16, sh); P(d, 2, 16, out); P(d, 3, 17, out)
    R(d, 12, 4, 13, 15, H); R(d, 14, 6, 14, 14, out); R(d, 12, 16, 13, 16, sh); P(d, 12, 17, out); P(d, 13, 16, out)
    R(d, 3, 5, 3, 15, H); R(d, 12, 5, 12, 15, H)
    # 发丝高光/阴影
    R(d, 4, 2, 7, 2, hi); R(d, 4, 3, 8, 3, hi); P(d, 5, 4, hi); P(d, 6, 4, hi); P(d, 9, 3, hi); P(d, 10, 2, hi)
    R(d, 4, 8, 4, 13, hi) if False else None
    P(d, 3, 7, hi); P(d, 3, 8, hi); P(d, 3, 12, sh); P(d, 2, 11, sh); P(d, 2, 14, sh)
    P(d, 12, 7, sh); P(d, 13, 9, sh); P(d, 13, 12, hi); P(d, 12, 13, hi); P(d, 12, 15, sh)
    # 齐刘海（微弧）
    R(d, 4, 6, 10, 6, H); P(d, 11, 6, sh)
    R(d, 4, 7, 5, 7, sh); P(d, 6, 7, H); P(d, 7, 7, H); P(d, 8, 7, sh) if False else P(d, 8, 7, H); P(d, 9, 7, H); P(d, 10, 7, sh)
    P(d, 11, 7, sh)
    # 右侧（观看者右）粉色花饰：花瓣 + 花心 + 叶片
    R(d, 11, 4, 12, 4, ah); R(d, 11, 5, 12, 5, accent); R(d, 12, 4, 12, 5, accent)
    R(d, 13, 5, 13, 6, accent); P(d, 13, 4, ah); P(d, 11, 4, ah)
    R(d, 10, 5, 10, 6, accent); P(d, 10, 4, ah); P(d, 11, 3, accent)
    P(d, 12, 5, ad); P(d, 13, 6, ad); P(d, 12, 6, ah); P(d, 11, 5, ah)
    P(d, 13, 7, pal["shoes_dark"]); P(d, 14, 8, pal["outfit_dark"])  # 小花茎/叶


def hair_front_b(d, pal):
    H, hi, sh, out = pal["hair"], pal["hair_hi"], pal["hair_sh"], pal["hair_out"]
    gl, gd = pal["glasses"], pal["glasses_dark"]
    # 蓬乱短发轮廓（顶部有两撮翘发）
    R(d, 5, 0, 6, 0, out); P(d, 5, 0, H); P(d, 6, 0, hi)
    R(d, 9, 1, 10, 1, out); P(d, 9, 1, H); P(d, 10, 1, hi)
    R(d, 4, 1, 11, 1, out); R(d, 3, 2, 12, 2, out); R(d, 2, 3, 13, 3, out); R(d, 2, 4, 13, 5, out)
    R(d, 4, 2, 11, 2, H); R(d, 3, 3, 12, 4, H); R(d, 3, 5, 12, 5, H)
    R(d, 2, 4, 2, 8, H); R(d, 13, 4, 13, 7, H)
    # 高光/暗部：随性分块
    R(d, 4, 2, 6, 2, hi); P(d, 7, 2, hi); R(d, 4, 3, 6, 3, hi); P(d, 10, 2, hi); P(d, 10, 3, hi)
    P(d, 3, 6, H); P(d, 2, 8, sh); P(d, 3, 8, H); P(d, 13, 8, sh); P(d, 12, 7, H); P(d, 12, 8, H)
    # 不规则碎刘海
    R(d, 4, 6, 5, 6, H); P(d, 6, 6, sh); P(d, 7, 6, H); R(d, 8, 6, 9, 6, H); P(d, 10, 6, sh); P(d, 11, 6, H)
    P(d, 4, 7, sh); P(d, 6, 7, H); P(d, 7, 7, sh); P(d, 9, 7, sh); P(d, 11, 7, H)
    P(d, 5, 4, sh); P(d, 8, 3, sh); P(d, 9, 4, sh); P(d, 12, 5, sh); P(d, 11, 3, sh)
    # 细金边圆框眼镜：先画镜框上沿/外侧/下沿，再画镜片内高光（保留眼睛）
    for x0 in (4, 8):
        P(d, x0 + 1, 7, gl); P(d, x0 + 2, 7, gl)
        P(d, x0, 8, gl); P(d, x0 + 3, 8, gd)
        P(d, x0, 9, gd); P(d, x0 + 3, 9, gl)
        P(d, x0 + 1, 11, gl); P(d, x0 + 2, 11, gd)
    P(d, 7, 8, gl); P(d, 8, 8, gl)  # 鼻梁连接
    P(d, 4, 7, gd); P(d, 11, 7, gd)
    # 镜片高光像素
    P(d, 5, 9, (255, 250, 232, 220)); P(d, 9, 9, (255, 250, 232, 220))


def hair_front_c(d, pal):
    H, hi, sh, out = pal["hair"], pal["hair_hi"], pal["hair_sh"], pal["hair_out"]
    band, bh, bd = pal["band"], pal["band_hi"], pal["band_dark"]
    # 圆润波波头外轮廓
    R(d, 4, 1, 11, 1, out); R(d, 3, 2, 12, 2, out); R(d, 2, 3, 13, 4, out); R(d, 2, 5, 13, 11, out)
    R(d, 3, 12, 4, 13, out); R(d, 11, 12, 12, 13, out)
    R(d, 4, 2, 11, 2, H); R(d, 3, 3, 12, 4, H); R(d, 3, 5, 12, 5, H)
    R(d, 2, 4, 3, 12, H); R(d, 12, 4, 13, 12, H)
    # 发尾向内收
    R(d, 3, 11, 4, 12, H); R(d, 11, 11, 12, 12, H); P(d, 3, 13, sh); P(d, 12, 13, sh); P(d, 4, 13, sh); P(d, 11, 13, sh)
    # 高光
    R(d, 4, 2, 7, 2, hi); R(d, 4, 3, 8, 3, hi); P(d, 5, 4, hi); P(d, 6, 4, hi); P(d, 10, 2, hi)
    P(d, 3, 5, hi); P(d, 3, 6, hi); P(d, 3, 12, sh); P(d, 2, 11, sh); P(d, 12, 7, sh); P(d, 13, 9, sh); P(d, 13, 11, hi); P(d, 12, 12, sh); P(d, 11, 13, sh)
    # 金色发箍（斜跨前额上方，带高光与暗边）
    R(d, 4, 3, 11, 3, bd); R(d, 5, 4, 11, 4, band); P(d, 6, 4, bh); P(d, 7, 4, bh); P(d, 8, 4, bh); P(d, 9, 4, bh); P(d, 10, 4, bd) if False else None
    R(d, 5, 2, 10, 2, H) if False else None
    # 发箍亮点
    P(d, 5, 3, bh); P(d, 6, 3, bh); P(d, 7, 3, band); P(d, 8, 3, band); P(d, 9, 3, band); P(d, 10, 3, band); P(d, 11, 3, bd)
    # 齐刘海
    R(d, 4, 6, 11, 6, H); R(d, 4, 7, 5, 7, H); P(d, 6, 7, H); P(d, 7, 7, sh); P(d, 8, 7, H); P(d, 9, 7, H); P(d, 10, 7, H); P(d, 11, 7, sh)
    P(d, 6, 6, sh); P(d, 9, 6, sh); P(d, 11, 6, sh) if False else None
    P(d, 4, 8, H); P(d, 11, 8, sh); P(d, 4, 9, sh); P(d, 11, 9, sh)


def draw_head_front(d, pal, char_id, frame):
    style = pal["style"]
    blink = frame == 2
    # 耳朵
    P(d, 2, 8, OUTLINE); P(d, 13, 8, OUTLINE); P(d, 2, 9, pal["skin"]); P(d, 13, 9, pal["skin"]); P(d, 2, 10, pal["skin_sh"]); P(d, 13, 10, pal["skin_sh"])
    # 脸部基础轮廓
    R(d, 4, 5, 11, 5, OUTLINE)
    R(d, 3, 6, 12, 11, OUTLINE)
    R(d, 4, 12, 11, 12, OUTLINE)
    R(d, 4, 6, 11, 11, pal["skin"])
    R(d, 5, 12, 10, 12, pal["skin"])
    P(d, 3, 12, T); P(d, 12, 12, T); P(d, 4, 11, pal["skin"]); P(d, 11, 11, pal["skin_sh"])
    # 下巴/侧脸柔光与阴影
    P(d, 10, 12, pal["skin_sh"]); P(d, 11, 10, pal["skin_sh"]); P(d, 11, 9, pal["skin_sh"]); P(d, 4, 10, pal["skin_hi"])
    # 脸颊淡淡腮红（1px，不夸张）
    P(d, 4, 10, pal["blush"]); P(d, 11, 10, pal["blush"])
    # 眼睛
    eye_front(d, pal, 5, blink=blink, frame=frame)
    draw_brows(d, pal, style)
    # 鼻子与微笑
    P(d, 7, 10, pal["skin_sh"])
    P(d, 7, 11, MOUTH); P(d, 8, 11, MOUTH); P(d, 8, 12, MOUTH_D) if False else None
    # 颈与下巴阴影
    R(d, 7, 12, 8, 13, pal["skin_sh"])
    # 头发覆盖
    if char_id == "player":
        hair_front_player(d, pal)
    elif char_id == "npc-a":
        hair_front_a(d, pal)
    elif char_id == "npc-b":
        hair_front_b(d, pal)
    else:
        hair_front_c(d, pal)
    # B 的眼镜后高光/镜腿（保住眼睛颜色）
    if char_id == "npc-b" and not blink:
        P(d, 5, 10, pal["iris_dark"]); P(d, 6, 10, pal["iris"]); P(d, 9, 10, pal["iris"]); P(d, 10, 10, pal["iris"])


def draw_front(char_id, pal, frame):
    img = Image.new("RGBA", (16, 32), T); d = ImageDraw.Draw(img)
    draw_legs_front(d, pal, char_id, frame)
    draw_torso_front(d, pal, char_id, frame)
    draw_head_front(d, pal, char_id, frame)
    return img


# ------------------------------------------------------------------ back view
def draw_torso_back(d, pal, char_id, frame):
    R(d, 2, 15, 13, 22, OUTLINE); R(d, 3, 14, 12, 14, OUTLINE); R(d, 3, 15, 12, 21, pal["outfit"]); R(d, 3, 14, 12, 14, pal["outfit"])
    # 背部光影 + 中缝
    R(d, 3, 15, 4, 21, pal["outfit_dark"]); R(d, 5, 15, 9, 15, pal["outfit_hi"])
    R(d, 11, 15, 12, 21, pal["outfit_dark"]); R(d, 7, 17, 7, 21, pal["outfit_dark"]); P(d, 8, 20, pal["outfit_hi"]) if False else None
    # 后领
    R(d, 6, 14, 9, 15, pal["shirt"]); R(d, 8, 14, 9, 15, pal["shirt_sh"]); P(d, 7, 15, pal["outfit_dark"])
    if char_id == "npc-a":
        R(d, 6, 16, 9, 16, pal["accent"]); P(d, 7, 16, pal["accent_hi"]); P(d, 8, 16, pal["accent_dark"])
    # 腰带
    R(d, 3, 22, 12, 22, pal["outfit_dark"])
    # 手
    R(d, 2, 21, 4, 23, OUTLINE); R(d, 3, 21, 4, 22, pal["skin"]); P(d, 4, 22, pal["skin_sh"])
    R(d, 11, 21, 13, 23, OUTLINE); R(d, 11, 21, 12, 22, pal["skin"]); P(d, 11, 22, pal["skin_sh"])


def hair_back(d, pal, char_id):
    H, hi, sh, out = pal["hair"], pal["hair_hi"], pal["hair_sh"], pal["hair_out"]
    style = pal["style"]
    if style == "long":
        # 长发披在背后：轮廓到 y=19，发尾弧线
        R(d, 4, 1, 11, 1, out); R(d, 3, 2, 12, 2, out); R(d, 2, 3, 13, 3, out); R(d, 2, 4, 13, 16, out)
        R(d, 3, 17, 12, 18, out); R(d, 4, 19, 11, 19, out); R(d, 5, 20, 10, 20, out)
        R(d, 4, 2, 11, 2, H); R(d, 3, 3, 12, 3, H); R(d, 3, 4, 12, 17, H)
        R(d, 4, 18, 11, 18, H); R(d, 5, 19, 10, 19, H); R(d, 6, 20, 9, 20, sh)
        R(d, 4, 2, 6, 2, hi); R(d, 4, 3, 7, 3, hi); P(d, 4, 4, hi); P(d, 5, 4, hi); P(d, 9, 2, hi)
        R(d, 3, 5, 3, 15, hi) if False else None
        P(d, 3, 6, hi); P(d, 3, 12, hi); P(d, 4, 15, hi); P(d, 11, 6, sh) if False else P(d, 11, 6, sh)
        R(d, 4, 16, 4, 18, sh); P(d, 12, 10, sh); P(d, 11, 15, sh); P(d, 7, 10, sh); P(d, 8, 13, sh); P(d, 7, 17, sh)
        # 背后的蝴蝶结/花饰（偏右）
        R(d, 10, 4, 12, 5, pal["accent"]); P(d, 11, 4, pal["accent_hi"]); P(d, 12, 5, pal["accent_dark"]); P(d, 13, 5, pal["accent"]); P(d, 9, 5, pal["accent_hi"])
        return
    if style == "bob":
        R(d, 4, 1, 11, 1, out); R(d, 3, 2, 12, 2, out); R(d, 2, 3, 13, 3, out); R(d, 2, 4, 13, 11, out)
        R(d, 3, 12, 12, 12, out); R(d, 4, 13, 11, 13, out)
        R(d, 4, 2, 11, 2, H); R(d, 3, 3, 12, 3, H); R(d, 3, 4, 12, 11, H); R(d, 4, 12, 11, 12, H)
        R(d, 3, 5, 4, 11, H) if False else None
        R(d, 4, 2, 7, 2, hi); R(d, 4, 3, 8, 3, hi); P(d, 4, 4, hi); P(d, 5, 4, hi)
        R(d, 3, 6, 3, 11, sh) if False else None
        P(d, 3, 7, hi); P(d, 3, 10, sh); P(d, 12, 6, sh); P(d, 12, 9, hi); P(d, 11, 12, sh); P(d, 6, 12, sh); P(d, 9, 9, sh); P(d, 7, 11, sh) if False else None
        # 发箍从后脑横过
        R(d, 4, 3, 11, 3, pal["band_dark"]); R(d, 4, 4, 11, 4, pal["band"]); P(d, 6, 4, pal["band_hi"]); P(d, 7, 4, pal["band_hi"]); P(d, 8, 4, pal["band_hi"]); P(d, 9, 4, pal["band_dark"])
        # 后颈一小截头发
        R(d, 6, 13, 9, 13, sh); P(d, 7, 14, H); P(d, 8, 14, H)
        return
    # short / messy
    R(d, 4, 1, 11, 1, out); R(d, 3, 2, 12, 2, out); R(d, 2, 3, 13, 3, out); R(d, 2, 4, 13, 8, out)
    R(d, 3, 9, 12, 9, out); R(d, 4, 10, 11, 10, out); R(d, 5, 11, 10, 11, out)
    R(d, 4, 2, 11, 2, H); R(d, 3, 3, 12, 3, H); R(d, 3, 4, 12, 8, H); R(d, 4, 9, 11, 9, H); R(d, 5, 10, 10, 10, H)
    if style == "messy":
        P(d, 5, 1, H); P(d, 6, 1, hi); P(d, 9, 0, H); P(d, 10, 0, hi); P(d, 7, 1, H); P(d, 8, 1, sh)
    R(d, 4, 2, 6, 2, hi); R(d, 4, 3, 7, 3, hi); P(d, 4, 4, hi); P(d, 5, 4, hi); P(d, 9, 2, hi); P(d, 10, 2, hi)
    P(d, 3, 6, hi); P(d, 3, 7, sh); P(d, 12, 6, sh); P(d, 12, 8, sh); P(d, 4, 8, sh); P(d, 11, 8, sh)
    P(d, 7, 6, sh); P(d, 8, 8, sh); P(d, 9, 9, hi); P(d, 6, 9, sh)
    # 后颈
    R(d, 6, 11, 9, 13, pal["skin_sh"]); R(d, 7, 11, 8, 12, pal["skin"]); P(d, 9, 12, pal["skin_sh"]) if False else None
    if style == "messy":
        P(d, 6, 0, out); P(d, 7, 0, out); P(d, 9, 0, out); P(d, 10, 0, T) if False else None
        # 后脑翘发
        P(d, 4, 0, out); P(d, 5, 0, H); P(d, 6, 0, H)


def draw_back(char_id, pal, frame):
    img = Image.new("RGBA", (16, 32), T); d = ImageDraw.Draw(img)
    draw_legs_front(d, pal, char_id, frame)
    draw_torso_back(d, pal, char_id, frame)
    hair_back(d, pal, char_id)
    return img


# ------------------------------------------------------------------ side view (facing right)
def draw_legs_side(d, pal, char_id, frame):
    # 行走错步：frame1 前腿向前、后腿向后；frame3 相反
    if frame == 1:
        offs = [(5, 0), (9, 1)]
    elif frame == 3:
        offs = [(5, -1), (9, 0)]
    else:
        offs = [(6, 0), (8, 0)]
    bottom = pal["bottom"]
    if bottom == "skirt":
        R(d, 4, 23, 11, 23, pal["skirt_dark"]); R(d, 3, 24, 12, 25, pal["skirt_dark"])
        R(d, 4, 24, 11, 24, pal["skirt"]); R(d, 5, 23, 10, 23, pal["skirt"]); R(d, 4, 25, 11, 25, pal["skirt"])
        P(d, 5, 24, pal["skirt_hi"]); P(d, 6, 25, pal["skirt_dark"]); P(d, 9, 25, pal["skirt_dark"]); P(d, 10, 24, pal["skirt_dark"])
        for x, dx in offs:
            X = x + dx
            R(d, X - 1, 26, X + 2, 28, pal["shoes_dark"]); R(d, X, 26, X + 1, 28, pal["socks"]); P(d, X + 1, 26, pal["socks_sh"])
            draw_shoe(d, pal, X, 29)
        return
    R(d, 4, 23, 11, 23, OUTLINE); R(d, 5, 23, 11, 23, pal["pants_dark"]); P(d, 9, 23, pal["accent"])
    for x, dx in offs:
        X = x + dx
        R(d, X - 1, 24, X + 2, 28, OUTLINE); R(d, X, 24, X + 2, 28, pal["pants"])
        R(d, X + 2, 24, X + 2, 28, pal["pants_dark"]); P(d, X, 25, pal["pants_hi"])
        draw_shoe(d, pal, X, 29)


def draw_torso_side(d, pal, char_id, frame):
    R(d, 4, 15, 12, 22, OUTLINE); R(d, 5, 14, 11, 14, OUTLINE); R(d, 5, 15, 11, 21, pal["outfit"]); R(d, 5, 14, 11, 14, pal["outfit"])
    # 前襟/衬衫/领带在右缘
    R(d, 10, 15, 11, 19, pal["shirt"]); P(d, 11, 16, pal["shirt_sh"])
    if char_id == "npc-a":
        R(d, 10, 16, 11, 17, pal["accent"]); P(d, 11, 17, pal["accent_dark"]); P(d, 10, 16, pal["accent_hi"])
    else:
        R(d, 11, 16, 11, 19, pal["accent"]); P(d, 11, 19, pal["accent_dark"])
    # 背部轮廓阴影/肩高光
    R(d, 5, 15, 5, 21, pal["outfit_dark"]); R(d, 6, 15, 8, 15, pal["outfit_hi"]); P(d, 7, 16, pal["outfit_hi"])
    # 可见手臂（自然下垂，随行走微摆）
    swing = 1 if frame == 1 else 0
    ay = 0
    R(d, 6, 16, 9, 21, OUTLINE); R(d, 7, 16, 8, 21, pal["outfit_hi"]); R(d, 7, 17, 8, 20, pal["outfit"]); P(d, 8, 16, pal["outfit_hi"])
    if swing:
        P(d, 8, 21, pal["outfit_dark"]); P(d, 7, 21, pal["outfit_dark"])
    # 手掌
    R(d, 6, 22, 9, 23, OUTLINE); R(d, 7, 22, 8, 22, pal["skin"]); P(d, 8, 22, pal["skin_sh"])
    # 后摆/腰带
    R(d, 5, 22, 11, 22, pal["outfit_dark"])


def draw_head_side(d, pal, char_id, frame):
    style = pal["style"]
    blink = frame == 2
    H, hi, sh, out = pal["hair"], pal["hair_hi"], pal["hair_sh"], pal["hair_out"]
    accent, ad, ah = pal["accent"], pal["accent_dark"], pal["accent_hi"]
    # 脸部轮廓（朝右）：额头/鼻尖/下巴在右侧
    R(d, 6, 5, 12, 5, OUTLINE); R(d, 5, 6, 12, 6, OUTLINE); R(d, 5, 7, 13, 10, OUTLINE); R(d, 6, 11, 12, 11, OUTLINE); R(d, 7, 12, 11, 12, OUTLINE)
    R(d, 7, 6, 12, 6, pal["skin"]); R(d, 7, 7, 12, 10, pal["skin"]); R(d, 7, 11, 11, 11, pal["skin"]); R(d, 8, 12, 10, 12, pal["skin"])
    P(d, 13, 9, pal["skin"]); P(d, 13, 10, pal["skin_sh"]); P(d, 12, 9, pal["skin_hi"]); P(d, 11, 11, pal["skin_sh"])
    # 腮红/鼻影/嘴
    P(d, 11, 10, pal["blush"])
    P(d, 12, 11, OUTLINE) if False else None
    if blink:
        R(d, 10, 9, 11, 9, pal["lash"])
    else:
        R(d, 10, 8, 11, 8, pal["lash"])
        P(d, 10, 9, pal["iris_light"]); P(d, 11, 9, EYE_WHITE); P(d, 10, 10, pal["iris_dark"]); P(d, 11, 10, pal["iris"])
    P(d, 11, 11, MOUTH); P(d, 12, 11, MOUTH_D) if False else P(d, 11, 11, OUTLINE) if False else None
    # 耳朵（位于脸侧头发间）
    P(d, 8, 9, pal["skin_sh"]); P(d, 8, 10, pal["skin"])
    # 后颈
    R(d, 7, 12, 8, 13, pal["skin_sh"])
    # 头发：侧面造型
    if style == "long":
        R(d, 4, 1, 10, 1, out); R(d, 3, 2, 11, 2, out); R(d, 2, 3, 11, 3, out); R(d, 2, 4, 10, 14, out); R(d, 3, 15, 8, 16, out); R(d, 4, 17, 7, 17, out)
        R(d, 5, 2, 10, 2, H); R(d, 4, 3, 10, 3, H); R(d, 3, 4, 9, 14, H); R(d, 4, 15, 7, 16, H); R(d, 5, 17, 6, 17, H)
        R(d, 5, 2, 8, 2, hi); R(d, 5, 3, 8, 3, hi); P(d, 4, 4, hi); P(d, 4, 5, hi); P(d, 3, 8, hi); P(d, 3, 12, hi); P(d, 4, 15, hi)
        P(d, 9, 4, hi); P(d, 9, 5, sh) if False else None
        R(d, 8, 5, 10, 5, H); P(d, 10, 6, H); P(d, 10, 7, H); P(d, 9, 7, sh); P(d, 3, 10, sh); P(d, 3, 14, sh); P(d, 5, 15, sh)
        # 花饰在耳后上方
        R(d, 8, 3, 10, 4, accent); P(d, 9, 3, ah); P(d, 10, 4, ad); P(d, 11, 4, ah); P(d, 8, 5, accent)
    elif style == "bob":
        R(d, 4, 1, 10, 1, out); R(d, 3, 2, 11, 2, out); R(d, 2, 3, 11, 3, out); R(d, 2, 4, 10, 11, out); R(d, 3, 12, 9, 13, out)
        R(d, 5, 2, 10, 2, H); R(d, 4, 3, 10, 3, H); R(d, 3, 4, 9, 11, H); R(d, 4, 12, 8, 12, H); R(d, 7, 13, 8, 13, sh)
        R(d, 5, 2, 8, 2, hi); R(d, 5, 3, 8, 3, hi); P(d, 4, 4, hi); P(d, 4, 5, hi); P(d, 3, 7, hi); P(d, 3, 11, sh); P(d, 9, 6, sh); P(d, 9, 9, sh); P(d, 8, 12, sh)
        # 刘海/鬓角
        R(d, 9, 4, 11, 4, H); P(d, 11, 5, H); P(d, 10, 5, H); P(d, 10, 6, H); P(d, 9, 6, sh); P(d, 12, 6, sh) if False else None
        P(d, 9, 7, sh); P(d, 8, 8, sh)
        # 金发箍横跨
        R(d, 5, 3, 10, 3, pal["band_dark"]); R(d, 5, 4, 10, 4, pal["band"]); P(d, 6, 4, pal["band_hi"]); P(d, 7, 4, pal["band_hi"]); P(d, 8, 4, pal["band_hi"]); P(d, 9, 4, pal["band_dark"])
    else:
        # short / messy
        R(d, 4, 1, 10, 1, out); R(d, 3, 2, 11, 2, out); R(d, 2, 3, 11, 3, out); R(d, 2, 4, 10, 8, out); R(d, 3, 9, 9, 10, out)
        R(d, 5, 2, 10, 2, H); R(d, 4, 3, 10, 3, H); R(d, 3, 4, 9, 8, H); R(d, 4, 9, 8, 9, H); R(d, 5, 10, 7, 10, H)
        R(d, 5, 2, 8, 2, hi); R(d, 5, 3, 8, 3, hi); P(d, 4, 4, hi); P(d, 4, 5, hi); P(d, 9, 2, hi)
        if style == "messy":
            P(d, 6, 0, out); P(d, 7, 0, H); P(d, 8, 0, hi); P(d, 4, 0, out); P(d, 5, 0, H); P(d, 10, 1, hi)
            P(d, 3, 6, H); P(d, 2, 7, sh); P(d, 3, 7, sh); P(d, 9, 6, sh); P(d, 10, 6, H); P(d, 10, 7, H); P(d, 9, 7, H); P(d, 8, 8, sh)
            # 侧脸细框眼镜
            R(d, 9, 7, 12, 7, pal["glasses"]); P(d, 9, 8, pal["glasses"]); P(d, 12, 8, pal["glasses_dark"]); P(d, 9, 11, pal["glasses"]); P(d, 10, 11, pal["glasses_dark"]); P(d, 12, 10, pal["glasses"])
            P(d, 9, 10, pal["glasses_dark"]); P(d, 8, 8, pal["glasses_dark"])  # 镜腿
        else:
            P(d, 3, 6, H); P(d, 2, 7, sh); P(d, 3, 7, sh); P(d, 9, 6, sh); P(d, 10, 6, H); P(d, 9, 7, H)
            P(d, 10, 8, sh) if False else None
        P(d, 5, 4, sh); P(d, 8, 3, sh); P(d, 3, 8, sh); P(d, 4, 9, sh); P(d, 6, 9, hi); P(d, 9, 9, hi)
        R(d, 6, 11, 8, 13, pal["skin_sh"]); P(d, 7, 12, pal["skin"])


def draw_side(char_id, pal, frame, facing_left=False):
    img = Image.new("RGBA", (16, 32), T); d = ImageDraw.Draw(img)
    draw_legs_side(d, pal, char_id, frame)
    draw_torso_side(d, pal, char_id, frame)
    draw_head_side(d, pal, char_id, frame)
    return img.transpose(Image.Transpose.FLIP_LEFT_RIGHT) if facing_left else img


def make_sheet(char_id):
    pal = PAL[char_id]
    sheet = Image.new("RGBA", (64, 128), T)
    for r, direction in enumerate(["down", "left", "right", "up"]):
        for frame in range(4):
            if direction == "down":
                cell = draw_front(char_id, pal, frame)
            elif direction == "up":
                cell = draw_back(char_id, pal, frame)
            else:
                cell = draw_side(char_id, pal, frame, facing_left=(direction == "left"))
            sheet.alpha_composite(cell, (frame * 16, r * 32))
    return sheet


# ------------------------------------------------------------------ portraits 48x48 (v4)
def draw_portrait(char_id, pal):
    """48×48 原生像素头像：以 v4 正面头部为基底重采样 3×，再叠加原生像素补画细节。"""
    base = draw_front(char_id, pal, 0)
    # 取头部+肩部 12x15 区域 (x2..13, y1..15) 放大 3× → 36x45；放在 (6,1..46)
    head = base.crop((2, 1, 14, 14))  # 12x13 → 36x39
    img = Image.new("RGBA", (48, 48), T)
    big = head.resize((36, 39), Image.NEAREST)
    img.alpha_composite(big, (6, 2))
    d = ImageDraw.Draw(img)
    # 肩部/衣领用 3× 像素延伸补满底部 8px：简化成干净的颈+衣领
    # big 底部是一个 3× 的 neck 行，直接扩展衣领色带
    for y in range(41, 48):
        R(d, 8, y, 39, y, pal["outfit"])
    R(d, 8, 41, 39, 41, T)
    # 圆肩
    R(d, 5, 44, 42, 47, pal["outfit"]); R(d, 8, 42, 39, 43, pal["outfit"])
    R(d, 4, 45, 43, 47, pal["outfit_dark"]); R(d, 6, 44, 8, 47, pal["outfit_hi"])
    # 衬衫 V + 领带/蝴蝶结
    R(d, 20, 41, 27, 47, pal["shirt"]); R(d, 22, 44, 25, 47, pal["shirt"])
    R(d, 26, 42, 27, 47, pal["shirt_sh"])
    if char_id == "npc-a":
        R(d, 19, 41, 28, 43, pal["accent"]); R(d, 16, 43, 19, 46, pal["accent"]); R(d, 28, 43, 31, 46, pal["accent"])
        P(d, 20, 42, pal["accent_hi"]); P(d, 27, 42, pal["accent_hi"]); P(d, 23, 42, pal["accent_dark"]); P(d, 24, 42, pal["accent_dark"])
        R(d, 22, 44, 25, 47, pal["accent"]); P(d, 25, 46, pal["accent_dark"])
    else:
        R(d, 22, 41, 25, 47, pal["accent"]); P(d, 22, 41, pal["accent_dark"]); P(d, 25, 41, pal["accent_dark"]); P(d, 23, 43, pal["accent_hi"]); P(d, 24, 46, pal["accent_dark"])
    # 领口翻边
    P(d, 17, 43, pal["outfit_hi"]); P(d, 18, 44, pal["outfit_hi"]); P(d, 28, 43, pal["outfit_hi"]); P(d, 29, 44, pal["outfit_hi"])
    # 透明处理：裁掉旧 neck 底部重复区域并保留 alpha
    # 叠加原生像素级修饰（在 3× 网格上以 1px 提亮眼睛/发丝）
    # 眼睛坐标：base x=5..6/9..10,y=8..10 -> (6+(x-2)*3, 2+(y-1)*3)
    for ex in (15, 27):
        # 第二行上方 1px 额外眼白/虹膜高光
        P(d, ex + 1, 23, (255, 255, 252, 235)); P(d, ex + 4, 23, (255, 255, 252, 235))
        # 下眼睑柔光
        P(d, ex, 32, pal["skin_sh"]); P(d, ex + 5, 32, pal["skin_sh"])
    # 腮红柔化（覆盖 2×1 像素，粉色带透明度）
    blush = Image.new("RGBA", (48, 48), T); bd = ImageDraw.Draw(blush)
    bd.ellipse([7, 30, 13, 33], fill=(pal["blush"][0], pal["blush"][1], pal["blush"][2], 90))
    bd.ellipse([34, 30, 40, 33], fill=(pal["blush"][0], pal["blush"][1], pal["blush"][2], 90))
    img = Image.alpha_composite(img, blush); d = ImageDraw.Draw(img)
    # 高光点缀
    if char_id == "npc-b":
        # 金丝眼镜明显提亮
        for ex in (10, 28):
            R(d, ex, 21, ex + 9, 21, pal["glasses"]); R(d, ex, 34, ex + 9, 34, pal["glasses_dark"]); R(d, ex, 22, ex, 33, pal["glasses"]); R(d, ex + 9, 22, ex + 9, 33, pal["glasses_dark"])
            P(d, ex + 2, 23, (255, 250, 230, 255)); P(d, ex + 3, 24, (255, 250, 230, 200))
    # 发丝高光（左上光源）
    hi = pal["hair_hi"]
    for (x, y) in ((14, 7), (15, 7), (16, 7), (17, 7), (14, 8), (15, 8), (16, 8), (18, 10), (19, 10)):
        if img.getpixel((x, y))[3] > 0:
            P(d, x, y, hi)
    return img


def make_preview(preview: bool = False) -> None:
    os.makedirs(PREVIEW_DIR, exist_ok=True)
    ids = ["player", "npc-a", "npc-b", "npc-c"]
    chars_dir = os.path.join(PREVIEW_DIR, "preview-chars") if preview else os.path.join(OUT, "chars")
    port_dir = os.path.join(PREVIEW_DIR, "preview-portraits") if preview else os.path.join(OUT, "portraits")
    # 大图：四方向 × 四帧
    allimg = Image.new("RGBA", (4 * 280, 560), (247, 237, 216, 255))
    for i, cid in enumerate(ids):
        sheet = Image.open(os.path.join(chars_dir, f"{cid}.png")).convert("RGBA")
        allimg.alpha_composite(sheet.resize((256, 512), Image.NEAREST), (10 + i * 280, 24))
    allimg.save(os.path.join(PREVIEW_DIR, "v4-allframes.png"))
    # 头像 + 正面大图
    sheet = Image.new("RGBA", (4 * 220, 560), (247, 237, 216, 255))
    for i, cid in enumerate(ids):
        chars = Image.open(os.path.join(chars_dir, f"{cid}.png")).convert("RGBA")
        front = chars.crop((0, 0, 16, 32)).resize((160, 320), Image.NEAREST)
        sheet.alpha_composite(front, (30 + i * 220, 10))
        p = Image.open(os.path.join(port_dir, f"{cid}.png")).convert("RGBA").resize((192, 192), Image.NEAREST)
        sheet.alpha_composite(p, (14 + i * 220, 348))
    sheet.save(os.path.join(PREVIEW_DIR, "v4-preview.png"))
    print("preview written to", PREVIEW_DIR)


def main():
    write_public = "--preview" not in sys.argv
    os.makedirs(os.path.join(OUT, "chars"), exist_ok=True)
    os.makedirs(os.path.join(OUT, "portraits"), exist_ok=True)
    for cid, pal in PAL.items():
        sheet = make_sheet(cid)
        portrait = draw_portrait(cid, pal)
        if write_public:
            sheet.save(os.path.join(OUT, "chars", f"{cid}.png"))
            portrait.save(os.path.join(OUT, "portraits", f"{cid}.png"))
        else:
            # 预览模式写到 .tmp，不覆盖正式素材
            prev_chars = os.path.join(PREVIEW_DIR, "preview-chars"); prev_ports = os.path.join(PREVIEW_DIR, "preview-portraits")
            os.makedirs(prev_chars, exist_ok=True); os.makedirs(prev_ports, exist_ok=True)
            sheet.save(os.path.join(prev_chars, f"{cid}.png")); portrait.save(os.path.join(prev_ports, f"{cid}.png"))
    if write_public:
        # 生成坐姿 sheets
        for cid in PAL:
            src = Image.open(os.path.join(OUT, "chars", f"{cid}.png")).convert("RGBA")
            out = Image.new("RGBA", (64, 4 * 22), T)
            for row in range(4):
                for col in range(4):
                    out.paste(src.crop((col * 16, row * 32, col * 16 + 16, row * 32 + 22)), (col * 16, row * 22))
            out.save(os.path.join(OUT, "chars", f"sit-{cid}.png"))
        print("characters v4 written")
    make_preview(preview=not write_public)


if __name__ == "__main__":
    main()
