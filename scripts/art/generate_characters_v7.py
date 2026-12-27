#!/usr/bin/env python3
"""《班级王朝》角色美术重制 v7 — 在 v6 身体比例之上重做头部/五官/眼镜/发型（原创程序像素，无 AI）。

v7 的关键改动（针对"人物难看"的审查）：
- 脸部由 8px 加宽到 10px（x3..12），留出脸颊与眼距；头部含耳朵 14px = 肩+双臂 14px，头不再宽于身体；
- 眼镜改为深色细框（1px），正面是严格对称的两个方圆形镜框 + 鼻梁 + 镜腿 → 耳朵；镜框不再像一条金色横带；
- 刘海只占第 4 行 + 第 5 行少量发梢；眼睛/鼻/嘴垂直间距 1px；腮红落在脸颊；
- 眼镜高光、发顶高光、脸颊高光统一左上光源；下缘/右缘用暗部；
- 帽子 C 重新做帽顶/帽带/帽檐/徽章/后调节带；A 的粉色蝴蝶结固定在角色左侧（正面画面右、背面画面左），侧面按视角处理；
- 背景/背面/耳朵/颈/肩结构独立绘制；左、右侧面后续各自单独绘制（非整图翻转）。
"""
from __future__ import annotations

import os
import sys
from PIL import Image, ImageDraw

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import generate_characters_v6 as base  # 复用已校准的身体/腿/鞋与基础调色

# 更自然的深色细框眼镜（保留每角色色相：玩家黑框带金铰链，A 玫瑰棕，B 棕框金铰链，C 深青银高光）
GLASSES = {
    "player": dict(glasses=(48, 50, 70, 255), glasses_hi=(146, 152, 180, 255), glasses_dark=(26, 26, 38, 255)),
    "npc-a": dict(glasses=(92, 62, 94, 255), glasses_hi=(190, 150, 184, 255), glasses_dark=(56, 36, 60, 255)),
    "npc-b": dict(glasses=(82, 50, 30, 255), glasses_hi=(190, 144, 82, 255), glasses_dark=(52, 30, 18, 255)),
    "npc-c": dict(glasses=(30, 76, 86, 255), glasses_hi=(156, 178, 170, 255), glasses_dark=(18, 46, 56, 255)),
}
for _k, _v in GLASSES.items():
    base.PAL[_k].update(_v)

T = base.T
PAL = base.PAL
OUT = base.OUT
PREVIEW_DIR = base.PREVIEW_DIR
R, P = base.R, base.P
WHITE = base.WHITE
MOUTH, MOUTH_D = base.MOUTH, base.MOUTH_D


# ------------------------------------------------------------------ 头部正面
def face_front(d, pal):
    out = pal["outline"]; skin = pal["skin"]; shd = pal["skin_sh"]; hi = pal["skin_hi"]
    # 脸 10px 宽：x3..12，y5..10；下颌 y11 x4..11
    R(d, 4, 5, 11, 5, out)
    R(d, 2, 6, 13, 10, out)
    R(d, 4, 11, 11, 11, out)
    R(d, 3, 5, 12, 5, skin)
    R(d, 3, 6, 12, 10, skin)
    R(d, 5, 11, 10, 11, skin)
    P(d, 4, 11, T); P(d, 11, 11, T)
    # 面部体积：左上亮、右下暗
    P(d, 3, 6, hi); P(d, 4, 6, hi); P(d, 3, 7, hi); P(d, 5, 6, hi)
    R(d, 12, 7, 12, 9, shd); P(d, 11, 10, shd); P(d, 10, 11, shd); P(d, 3, 10, shd)
    # 耳朵（2px 宽，镜腿最终落到这里）
    R(d, 1, 7, 2, 8, skin); P(d, 2, 8, shd); P(d, 1, 6, out); P(d, 1, 9, out)
    R(d, 13, 7, 14, 8, skin); P(d, 13, 8, shd); P(d, 14, 6, out); P(d, 14, 9, out)
    # 脖子
    R(d, 7, 12, 8, 12, shd); P(d, 7, 12, skin)
    # 腮红/鼻影/嘴
    P(d, 4, 9, pal["blush"]); P(d, 11, 9, pal["blush"])
    P(d, 7, 9, shd); P(d, 8, 9, hi)
    P(d, 7, 10, MOUTH); P(d, 8, 10, MOUTH)


def eyes_glasses_front(d, pal):
    g, gh, gd = pal["glasses"], pal["glasses_hi"], pal["glasses_dark"]
    lash = pal["lash"]
    # 细框：上沿（y5）/外侧（x4,x11，y6-8）/下沿（y9）+ 鼻梁（y6）
    R(d, 5, 5, 6, 5, g); R(d, 9, 5, 10, 5, g)
    P(d, 5, 5, gh); P(d, 9, 5, gh) if False else None
    P(d, 4, 6, g); P(d, 4, 7, g); P(d, 4, 8, gd)
    P(d, 11, 6, g); P(d, 11, 7, g); P(d, 11, 8, gd)
    R(d, 5, 9, 6, 9, g); R(d, 9, 9, 10, 9, g)
    P(d, 7, 6, g); P(d, 8, 6, gd)
    # 镜腿到耳朵（3px → 2px → 耳朵）
    P(d, 3, 7, g); P(d, 2, 7, gh); P(d, 1, 7, gd)
    P(d, 12, 7, g); P(d, 13, 7, gd); P(d, 14, 7, gd)
    # 高光（左上光源）
    P(d, 4, 6, gh); P(d, 11, 6, gh) if False else None
    # 眼睛：6-8 行
    P(d, 5, 6, lash); P(d, 6, 6, lash); P(d, 9, 6, lash); P(d, 10, 6, lash)
    P(d, 5, 7, WHITE); P(d, 6, 7, pal["iris_light"]); P(d, 9, 7, pal["iris_light"]); P(d, 10, 7, WHITE)
    P(d, 5, 8, pal["iris"]); P(d, 6, 8, pal["iris_dark"]); P(d, 9, 8, pal["iris_dark"]); P(d, 10, 8, pal["iris"])
    # 眼下/镜片反光
    P(d, 4, 8, gh); P(d, 11, 8, gd)


def eyes_glasses_front_blink(d, pal):
    g, gh, gd = pal["glasses"], pal["glasses_hi"], pal["glasses_dark"]
    lash = pal["lash"]
    R(d, 5, 5, 6, 5, g); R(d, 9, 5, 10, 5, g); P(d, 5, 5, gh)
    P(d, 4, 6, g); P(d, 4, 7, g); P(d, 4, 8, gd); P(d, 11, 6, g); P(d, 11, 7, g); P(d, 11, 8, gd)
    R(d, 5, 9, 6, 9, g); R(d, 9, 9, 10, 9, g)
    P(d, 7, 6, g); P(d, 8, 6, gd); P(d, 3, 7, g); P(d, 2, 7, gh); P(d, 1, 7, gd); P(d, 12, 7, g); P(d, 13, 7, gd); P(d, 14, 7, gd)
    R(d, 5, 7, 6, 7, lash); R(d, 9, 7, 10, 7, lash)


def hair_front_v7(d, pal, char_id):
    H, hi, sh = pal["hair"], pal["hair_hi"], pal["hair_sh"]
    out = pal["outline"]
    # 顶部弧形（y2..4）+ 额头/镜框（y5+）
    if char_id == "player":
        R(d, 4, 2, 11, 2, out); R(d, 5, 2, 10, 2, H); R(d, 5, 2, 8, 2, hi)
        R(d, 3, 3, 12, 3, out); R(d, 4, 3, 11, 3, H); R(d, 4, 3, 8, 3, hi); R(d, 10, 3, 11, 3, sh)
        R(d, 2, 4, 13, 4, out); R(d, 3, 4, 12, 4, H); R(d, 3, 4, 6, 4, hi); R(d, 10, 4, 12, 4, sh)
        # 侧分发梢（发梢在第 5 行两侧，不挡镜片/镜框上沿）
        P(d, 2, 5, out); R(d, 3, 5, 4, 5, H); P(d, 5, 5, sh); P(d, 10, 5, H); R(d, 11, 5, 12, 5, H); P(d, 13, 5, out)
        # 两侧鬓发压到耳上
        P(d, 2, 6, out); P(d, 3, 6, H); P(d, 12, 6, sh); P(d, 13, 6, out)
        # 发束层次与暗部
        P(d, 7, 2, hi); P(d, 8, 2, sh); P(d, 8, 3, sh); P(d, 9, 4, sh); P(d, 5, 4, hi) if False else None
        P(d, 11, 5, sh); P(d, 4, 5, sh); P(d, 4, 6, sh) if False else None
        # 耳后小发尾
        P(d, 2, 9, H); P(d, 3, 9, sh) if False else None; P(d, 13, 8, sh)
    elif char_id == "npc-a":
        R(d, 4, 2, 11, 2, out); R(d, 5, 2, 10, 2, H); R(d, 5, 2, 8, 2, hi)
        R(d, 3, 3, 12, 3, out); R(d, 4, 3, 11, 3, H); R(d, 4, 3, 8, 3, hi); R(d, 10, 3, 11, 3, sh)
        R(d, 2, 4, 13, 4, out); R(d, 3, 4, 12, 4, H); R(d, 3, 4, 6, 4, hi); R(d, 10, 4, 12, 4, sh)
        # 中分刘海：两侧 + 中间一小束
        P(d, 2, 5, out); R(d, 3, 5, 4, 5, H); P(d, 5, 5, sh); R(d, 7, 5, 8, 5, H); P(d, 7, 5, hi); P(d, 8, 5, sh); R(d, 11, 5, 12, 5, H); P(d, 13, 5, out)
        P(d, 2, 6, out); P(d, 3, 6, H); P(d, 12, 6, sh); P(d, 13, 6, out)
        # 发丝高光/暗部
        P(d, 7, 2, hi); P(d, 8, 2, sh); P(d, 9, 3, sh); P(d, 5, 4, hi); P(d, 10, 4, sh); P(d, 11, 5, sh)
        # 耳后长发（x1-2 与 x13-14，y9-16；x1 在耳下开始）
        R(d, 1, 9, 2, 16, H); P(d, 1, 9, out); P(d, 1, 16, out); P(d, 2, 16, out); P(d, 2, 15, sh)
        P(d, 1, 11, hi); P(d, 1, 12, hi); P(d, 2, 13, sh); P(d, 1, 15, sh)
        R(d, 13, 9, 14, 16, H); P(d, 14, 9, out); P(d, 13, 16, out); P(d, 14, 16, out); P(d, 13, 15, sh)
        P(d, 14, 11, sh); P(d, 14, 14, hi); P(d, 13, 13, sh)
        # 粉色蝴蝶结：角色左侧（画面右），y2-5，不挡镜片
        R(d, 11, 2, 12, 2, pal["accent_hi"]); R(d, 11, 3, 12, 3, pal["accent"]); R(d, 12, 2, 13, 3, pal["accent_dark"])
        R(d, 13, 3, 14, 4, pal["accent"]); P(d, 14, 3, pal["accent_hi"]); P(d, 12, 3, pal["accent_hi"]); P(d, 13, 2, pal["accent_hi"])
        R(d, 11, 4, 12, 4, pal["accent"]); P(d, 12, 4, pal["accent_dark"]); P(d, 11, 4, pal["accent_hi"])
        P(d, 12, 5, pal["accent_dark"]); P(d, 13, 5, pal["accent"]); P(d, 14, 5, pal["accent_dark"])
    elif char_id == "npc-b":
        # 顶部两撮翘发 + 蓬松层次
        R(d, 4, 1, 6, 1, out); R(d, 5, 1, 6, 1, H); P(d, 5, 1, hi)
        R(d, 9, 1, 11, 1, out); R(d, 9, 1, 10, 1, H); P(d, 10, 1, hi)
        R(d, 4, 2, 11, 2, out); R(d, 5, 2, 10, 2, H); R(d, 5, 2, 7, 2, hi); P(d, 9, 2, hi)
        R(d, 3, 3, 12, 3, out); R(d, 4, 3, 11, 3, H); R(d, 4, 3, 6, 3, hi); R(d, 10, 3, 11, 3, sh)
        R(d, 2, 4, 13, 4, out); R(d, 3, 4, 12, 4, H); R(d, 3, 4, 5, 4, hi); R(d, 10, 4, 12, 4, sh)
        # 碎刘海：左右 + 中间一小撮
        P(d, 2, 5, out); R(d, 3, 5, 4, 5, H); P(d, 5, 5, sh); P(d, 8, 5, H); P(d, 9, 5, H); R(d, 11, 5, 12, 5, H); P(d, 13, 5, out)
        P(d, 2, 6, out); P(d, 3, 6, H); P(d, 12, 6, sh); P(d, 13, 6, out)
        # 层次与发旋
        P(d, 7, 2, hi); P(d, 8, 2, sh); P(d, 8, 3, sh); P(d, 9, 4, sh); P(d, 6, 4, sh); P(d, 11, 4, sh); P(d, 4, 5, sh); P(d, 5, 3, hi)
        P(d, 2, 9, H); P(d, 3, 9, sh) if False else None; P(d, 13, 8, sh)
    else:
        # C：帽下深青短发；帽子 y1-4
        P(d, 2, 5, out); R(d, 3, 5, 4, 5, H); P(d, 5, 5, sh); P(d, 8, 5, H); P(d, 9, 5, H); R(d, 11, 5, 12, 5, H); P(d, 13, 5, out)
        P(d, 2, 6, out); P(d, 3, 6, H); P(d, 12, 6, sh); P(d, 13, 6, out)
        # 耳下波波头（y9-11）
        R(d, 1, 9, 2, 11, out); R(d, 1, 9, 2, 10, H); P(d, 2, 11, sh); P(d, 1, 9, out); P(d, 1, 11, out); P(d, 2, 10, pal["hair_hi"]); P(d, 2, 9, sh)
        R(d, 13, 9, 14, 11, out); R(d, 13, 9, 14, 10, H); P(d, 13, 11, sh); P(d, 14, 11, out); P(d, 13, 10, sh)
        # 帽顶 y1-2、金帽带 y3、帽檐 y4
        R(d, 5, 1, 10, 1, out); R(d, 6, 1, 9, 1, pal["cap_dark"]); P(d, 7, 1, pal["band_hi"]); P(d, 8, 1, pal["band"])
        R(d, 4, 2, 11, 2, out); R(d, 5, 2, 10, 2, pal["cap"]); R(d, 5, 2, 7, 2, pal["cap_hi"]); R(d, 9, 2, 10, 2, pal["cap_dark"]); P(d, 7, 2, pal["cap_dark"]); P(d, 8, 2, pal["cap_dark"])
        R(d, 3, 3, 12, 3, out); R(d, 4, 3, 11, 3, pal["band"]); R(d, 4, 3, 6, 3, pal["band_hi"]); R(d, 9, 3, 11, 3, pal["band_dark"]); P(d, 7, 3, pal["band_hi"]); P(d, 8, 3, pal["band"])
        # 帽徽（正中，金+青）
        R(d, 7, 2, 8, 2, pal["band_dark"]); P(d, 7, 2, pal["band_hi"]); P(d, 8, 2, pal["band"])
        # 帽檐：比头宽 2px，前伸；高光在左
        R(d, 1, 4, 14, 4, out); R(d, 2, 4, 13, 4, pal["cap_dark"]); R(d, 3, 4, 8, 4, pal["cap"]); R(d, 4, 4, 6, 4, pal["cap_hi"]); P(d, 10, 4, pal["cap"]); P(d, 11, 4, pal["cap_dark"]); P(d, 12, 4, pal["cap_dark"])
        # 帽檐下阴影
        P(d, 3, 5, pal["cap_dark"]); P(d, 4, 5, pal["cap_dark"]); P(d, 11, 5, pal["cap"]); P(d, 12, 5, pal["cap_dark"]); P(d, 2, 5, pal["cap_dark"]); P(d, 13, 5, pal["cap_dark"]) if False else None
        # 帽侧发束高光/暗部
        P(d, 5, 5, pal["cap_dark"]); P(d, 8, 5, pal["hair_hi"]); P(d, 9, 5, pal["hair_sh"])


def draw_head_front_v7(d, pal, char_id, frame):
    face_front(d, pal)
    hair_front_v7(d, pal, char_id)
    if frame == 2:
        eyes_glasses_front_blink(d, pal)
    else:
        eyes_glasses_front(d, pal)
    # 镜腿准确落到耳朵（3px→2px→耳）；最后再压一遍保证穿过鬓发
    P(d, 3, 7, pal["glasses"]); P(d, 2, 7, pal["glasses_hi"]); P(d, 1, 7, pal["glasses_dark"])
    P(d, 12, 7, pal["glasses"]); P(d, 13, 7, pal["glasses_dark"]); P(d, 14, 7, pal["glasses_dark"])


def draw_front_v7(char_id, pal, frame):
    img = Image.new("RGBA", (16, 32), T); d = ImageDraw.Draw(img)
    base.legs_front(d, pal, char_id, frame)
    base.draw_torso_front(d, pal, char_id, frame)
    draw_head_front_v7(d, pal, char_id, frame)
    return img


# ------------------------------------------------------------------ 头部背面 v7
def draw_head_back_v7(d, pal, char_id, frame):
    H, hi, sh = pal["hair"], pal["hair_hi"], pal["hair_sh"]
    out = pal["outline"]; skin = pal["skin"]; shd = pal["skin_sh"]
    # 后颈
    R(d, 7, 12, 8, 12, shd); P(d, 7, 12, skin)
    # 耳朵与镜腿末端（与正面同高 y7-8）
    R(d, 1, 7, 2, 8, skin); P(d, 2, 8, shd); R(d, 13, 7, 14, 8, skin); P(d, 13, 8, shd)
    P(d, 2, 7, pal["glasses_hi"]); P(d, 13, 7, pal["glasses_dark"])
    if char_id == "player":
        R(d, 4, 2, 11, 2, out); R(d, 5, 2, 10, 2, H); R(d, 5, 2, 8, 2, hi)
        R(d, 3, 3, 12, 3, out); R(d, 4, 3, 11, 3, H); R(d, 4, 3, 8, 3, hi); R(d, 10, 3, 11, 3, sh)
        R(d, 2, 4, 13, 4, out); R(d, 3, 4, 12, 4, H); R(d, 3, 4, 6, 4, hi); R(d, 10, 4, 12, 4, sh)
        R(d, 2, 5, 13, 5, out); R(d, 3, 5, 12, 5, H); R(d, 3, 5, 5, 5, hi); R(d, 10, 5, 12, 5, sh)
        R(d, 2, 6, 13, 6, out); R(d, 3, 6, 12, 6, H); R(d, 4, 6, 5, 6, hi); R(d, 11, 6, 12, 6, sh)
        R(d, 3, 7, 12, 7, H); P(d, 2, 7, out); P(d, 13, 7, out); R(d, 3, 7, 5, 8, H); R(d, 10, 7, 12, 8, H)
        P(d, 6, 7, sh); P(d, 8, 7, sh); P(d, 4, 8, sh); P(d, 11, 8, sh)
        # 后颈发尾（中间短、两侧收）
        R(d, 5, 9, 10, 9, H); P(d, 5, 9, out); P(d, 10, 9, out); P(d, 6, 9, sh); P(d, 9, 9, sh); P(d, 7, 10, sh); P(d, 8, 10, sh)
        # 发旋高光
        R(d, 6, 2, 8, 2, hi); P(d, 7, 3, hi); P(d, 8, 4, sh); P(d, 9, 5, sh); P(d, 5, 6, sh); P(d, 10, 6, sh)
    elif char_id == "npc-a":
        R(d, 4, 2, 11, 2, out); R(d, 5, 2, 10, 2, H); R(d, 5, 2, 8, 2, hi)
        R(d, 3, 3, 12, 3, out); R(d, 4, 3, 11, 3, H); R(d, 4, 3, 8, 3, hi); R(d, 10, 3, 11, 3, sh)
        R(d, 2, 4, 13, 4, out); R(d, 3, 4, 12, 4, H); R(d, 3, 4, 6, 4, hi); R(d, 10, 4, 12, 4, sh)
        R(d, 2, 5, 13, 13, out); R(d, 3, 5, 12, 13, H)
        R(d, 3, 14, 12, 15, out); R(d, 4, 14, 11, 14, H); R(d, 5, 15, 10, 15, H); R(d, 6, 16, 9, 16, H); P(d, 7, 17, sh); P(d, 8, 17, sh)
        # 发束
        R(d, 4, 5, 6, 6, hi); P(d, 4, 7, hi); P(d, 5, 8, hi); P(d, 6, 9, sh); P(d, 4, 11, hi); P(d, 5, 13, hi); P(d, 4, 14, sh)
        P(d, 8, 6, sh); P(d, 9, 8, sh); P(d, 10, 10, sh); P(d, 9, 12, sh); P(d, 8, 14, sh); P(d, 11, 11, hi); P(d, 11, 13, sh); P(d, 6, 14, sh); P(d, 7, 16, sh)
        # 两侧长发（耳下）
        R(d, 1, 9, 2, 16, H); P(d, 1, 9, out); P(d, 1, 16, out); P(d, 2, 16, out); P(d, 2, 15, sh)
        P(d, 1, 11, sh); P(d, 1, 13, sh); P(d, 2, 12, hi) if False else None
        R(d, 13, 9, 14, 16, H); P(d, 14, 9, out); P(d, 13, 16, out); P(d, 14, 16, out); P(d, 13, 15, sh)
        P(d, 14, 12, sh); P(d, 14, 14, hi); P(d, 13, 13, sh)
        # 蝴蝶结（画面左 = 角色左侧）
        R(d, 2, 3, 4, 4, pal["accent_dark"]); R(d, 2, 4, 4, 5, pal["accent"]); R(d, 4, 3, 6, 4, pal["accent_dark"]); R(d, 4, 4, 6, 5, pal["accent"])
        P(d, 3, 3, pal["accent_hi"]); P(d, 4, 4, pal["accent_hi"]); P(d, 5, 4, pal["accent_hi"]); P(d, 4, 5, pal["accent_dark"]); P(d, 3, 5, pal["accent"])
        P(d, 3, 6, pal["accent"]); P(d, 2, 6, pal["accent_dark"]); P(d, 4, 6, pal["accent"])
    elif char_id == "npc-b":
        R(d, 4, 1, 6, 1, out); R(d, 5, 1, 6, 1, H); P(d, 5, 1, hi)
        R(d, 9, 1, 11, 1, out); R(d, 9, 1, 10, 1, H); P(d, 10, 1, hi)
        R(d, 4, 2, 11, 2, out); R(d, 5, 2, 10, 2, H); R(d, 5, 2, 7, 2, hi); P(d, 9, 2, hi)
        R(d, 3, 3, 12, 3, out); R(d, 4, 3, 11, 3, H); R(d, 4, 3, 6, 3, hi); R(d, 10, 3, 11, 3, sh)
        R(d, 2, 4, 13, 4, out); R(d, 3, 4, 12, 4, H); R(d, 3, 4, 5, 4, hi); R(d, 10, 4, 12, 4, sh)
        R(d, 2, 5, 13, 5, out); R(d, 3, 5, 12, 5, H); R(d, 3, 5, 5, 5, hi); R(d, 10, 5, 12, 5, sh)
        R(d, 2, 6, 13, 6, out); R(d, 3, 6, 12, 6, H); R(d, 3, 6, 4, 6, hi); R(d, 11, 6, 12, 6, sh)
        R(d, 3, 7, 12, 7, H); P(d, 2, 7, out); P(d, 13, 7, out); R(d, 3, 7, 5, 8, H); R(d, 10, 7, 12, 8, H)
        P(d, 6, 7, sh); P(d, 8, 7, sh); P(d, 4, 8, sh); P(d, 11, 8, sh)
        R(d, 5, 9, 10, 9, H); P(d, 5, 9, out); P(d, 10, 9, out); P(d, 6, 9, sh); P(d, 9, 9, sh); P(d, 7, 10, sh); P(d, 8, 10, sh)
        P(d, 7, 2, hi); P(d, 8, 3, sh); P(d, 9, 4, sh); P(d, 8, 5, sh); P(d, 5, 6, sh); P(d, 10, 6, sh); P(d, 6, 8, hi)
    else:
        # C：后脑短发 + 帽子背面（帽顶/帽带/后调节带/帽檐两角）
        R(d, 2, 5, 13, 5, out); R(d, 3, 5, 12, 5, H); R(d, 3, 5, 5, 5, hi); R(d, 10, 5, 12, 5, sh)
        R(d, 2, 6, 13, 6, out); R(d, 3, 6, 12, 6, H); R(d, 4, 6, 5, 6, hi); R(d, 11, 6, 12, 6, sh)
        R(d, 3, 7, 12, 7, H); P(d, 2, 7, out); P(d, 13, 7, out); R(d, 3, 7, 5, 8, H); R(d, 10, 7, 12, 8, H)
        P(d, 6, 7, sh); P(d, 8, 7, sh); P(d, 4, 8, sh); P(d, 11, 8, sh)
        R(d, 5, 9, 10, 9, H); P(d, 5, 9, out); P(d, 10, 9, out); P(d, 6, 9, sh); P(d, 9, 9, sh); P(d, 7, 10, sh); P(d, 8, 10, sh)
        # 两侧波波头
        R(d, 1, 9, 2, 11, out); R(d, 1, 9, 2, 10, H); P(d, 2, 11, sh); P(d, 1, 9, out); P(d, 1, 11, out)
        R(d, 13, 9, 14, 11, out); R(d, 13, 9, 14, 10, H); P(d, 13, 11, sh); P(d, 14, 11, out)
        # 帽子背面
        R(d, 5, 1, 10, 1, out); R(d, 6, 1, 9, 1, pal["cap_dark"]); P(d, 7, 1, pal["band"]); P(d, 8, 1, pal["band_hi"])
        R(d, 4, 2, 11, 2, out); R(d, 5, 2, 10, 2, pal["cap"]); R(d, 5, 2, 7, 2, pal["cap_hi"]); R(d, 9, 2, 10, 2, pal["cap_dark"]); P(d, 7, 2, pal["cap_dark"]); P(d, 8, 2, pal["cap_dark"])
        R(d, 3, 3, 12, 3, out); R(d, 4, 3, 11, 3, pal["band"]); R(d, 4, 3, 6, 3, pal["band_hi"]); R(d, 9, 3, 11, 3, pal["band_dark"]); P(d, 7, 3, pal["band_hi"]); P(d, 8, 3, pal["band"])
        # 后调节带 + 两侧帽檐角
        R(d, 1, 4, 4, 4, out); R(d, 2, 4, 3, 4, pal["cap"]); P(d, 2, 4, pal["cap_hi"]); R(d, 3, 4, 4, 4, pal["cap_dark"])
        R(d, 11, 4, 14, 4, out); R(d, 11, 4, 12, 4, pal["cap_dark"]); R(d, 13, 4, 13, 4, pal["cap"])
        R(d, 4, 4, 11, 4, pal["cap_dark"]); R(d, 5, 4, 9, 4, pal["band_dark"]); P(d, 7, 4, pal["band"]); P(d, 8, 4, pal["band_hi"]); P(d, 10, 4, pal["band_dark"])
        P(d, 6, 2, pal["cap_dark"]); P(d, 9, 2, pal["cap_dark"])


def draw_back_v7(char_id, pal, frame):
    img = Image.new("RGBA", (16, 32), T); d = ImageDraw.Draw(img)
    base.legs_front(d, pal, char_id, frame)
    base.draw_torso_back(d, pal, char_id, frame)
    draw_head_back_v7(d, pal, char_id, frame)
    return img


def frames_fn(char_id, pal, direction, frame):
    if direction == "down":
        return draw_front_v7(char_id, pal, frame)
    if direction == "up":
        return draw_back_v7(char_id, pal, frame)
    return draw_front_v7(char_id, pal, frame)  # 临时：侧面下一步补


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
    sheet = Image.new("RGBA", (4 * 230, 420), (247, 237, 216, 255))
    for i, cid in enumerate(ids):
        chars = make_sheet(cid)
        front = chars.crop((0, 0, 16, 32)).resize((160, 320), Image.NEAREST)
        back = chars.crop((0, 96, 16, 128)).resize((80, 160), Image.NEAREST)
        sheet.alpha_composite(front, (22 + i * 230, 8))
        sheet.alpha_composite(back, (136 + i * 230, 8))
    sheet.save(os.path.join(PREVIEW_DIR, "v7-front-back.png"))
    print("preview", os.path.join(PREVIEW_DIR, "v7-front-back.png"))


if __name__ == "__main__":
    preview()
