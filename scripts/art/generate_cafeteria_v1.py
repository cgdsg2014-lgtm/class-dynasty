#!/usr/bin/env python3
"""《班级王朝》第 8 场景「食堂」——Stage 10.x 原创程序像素场景（512×288）。

生成：
  public/assets/art/scenes/cafeteria.png

这是食堂的最小程序像素占位场景：不重绘既有 7 场景，不使用 AI/外部图片；
后续如需正式美术，可在保持本图布局与交互区域的前提下替换。
"""
from __future__ import annotations

import os
import sys
import math
from PIL import Image, ImageDraw, ImageFont

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from scene_kit import *  # noqa: F401,F403

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.path.join(ROOT, "public", "assets", "art", "scenes", "cafeteria.png")


def text(d, x, y, value, fill, size=12):
    try:
        font = ImageFont.truetype(FONT_LABEL, size)
    except Exception:
        font = ImageFont.load_default()
    d.text((x, y), value, font=font, fill=fill)


def draw_cafeteria() -> Image.Image:
    img = Image.new("RGBA", (512, 288), PLASTER)
    d = ImageDraw.Draw(img)

    # ---------------- 墙面 ----------------
    R(d, 0, 0, 511, 112, (237, 218, 180, 255))
    for x in range(0, 512, 32):
        R(d, x, 0, x + 1, 112, (226, 204, 166, 255))
    R(d, 0, 0, 511, 8, (202, 162, 108, 255))
    R(d, 0, 10, 511, 12, (247, 230, 196, 255))
    # 护墙板
    R(d, 0, 86, 511, 112, (41, 83, 71, 255))
    R(d, 0, 86, 511, 89, (91, 142, 118, 255))
    R(d, 0, 108, 511, 112, (26, 54, 49, 255))
    for x in range(12, 512, 46):
        R(d, x, 92, x + 26, 106, (49, 96, 81, 255))
        R(d, x + 2, 94, x + 24, 104, (60, 113, 94, 255))
        R(d, x + 20, 96, x + 21, 101, (218, 176, 98, 255))

    # ---------------- 左窗 ----------------
    for wx, ww in ((34, 112), (366, 112)):
        R(d, wx - 4, 16, wx + ww + 4, 82, WOOD_DEEP)
        R(d, wx, 20, wx + ww, 78, WOOD_MID)
        R(d, wx + 4, 24, wx + ww - 4, 74, (194, 224, 233, 255))
        # 天空渐变
        for yy in range(24, 75):
            k = (yy - 24) / 50
            col = (int(160 + 54 * k), int(205 + 20 * k), int(226 - 26 * k), 255)
            line(d, wx + 4, yy, wx + ww - 4, yy, col)
        # 云
        ellipse(d, wx + 16, 33, wx + 46, 46, fill=(244, 246, 232, 235))
        ellipse(d, wx + 36, 30, wx + 64, 45, fill=(248, 249, 238, 235))
        ellipse(d, wx + 58, 35, wx + 86, 47, fill=(235, 242, 232, 230))
        # 远处树木与屋顶
        ellipse(d, wx + 6, 50, wx + 42, 70, fill=TREE)
        ellipse(d, wx + 30, 46, wx + 68, 68, fill=TREE_DARK)
        R(d, wx + 72, 54, wx + 100, 75, (232, 210, 176, 255))
        poly(d, [(wx + 68, 55), (wx + 104, 55), (wx + 96, 44), (wx + 76, 44)], fill=(146, 77, 63, 255))
        R(d, wx + 80, 62, wx + 86, 69, (250, 220, 150, 255))
        R(d, wx + 92, 62, wx + 98, 69, (250, 220, 150, 255))
        # 窗棂
        R(d, wx + ww // 2 - 2, 24, wx + ww // 2 + 2, 75, WOOD_DEEP)
        R(d, wx + 4, 48, wx + ww - 4, 51, WOOD_DEEP)
        R(d, wx - 7, 81, wx + ww + 7, 86, WOOD_MID)
        R(d, wx - 7, 81, wx + ww + 7, 83, WOOD_HI)
        R(d, wx - 5, 86, wx + ww + 5, 88, alpha(INK, 80))
        # 窗帘
        for px, flip in ((wx - 12, False), (wx + ww - 4, True)):
            for row in range(16, 84):
                wave = int(round(1.5 * math.sin(row / 4.5)))
                dx = wave if not flip else -wave
                line(d, px + dx, row, px + 12 + dx, row, (44, 92, 80, 255))
                line(d, px + 3 + dx, row, px + 3 + dx, row, (25, 58, 52, 255))
                if row % 9 in (0, 1):
                    line(d, px + 1 + dx, row, px + 7 + dx, row, (83, 139, 116, 255))
            R(d, px - 1, 48, px + 13, 51, GOLD_DARK)
            R(d, px, 48, px + 12, 49, GOLD_HI)

    # ---------------- 菜单黑板 ----------------
    R(d, 184, 12, 328, 78, WOOD_DEEP)
    R(d, 180, 8, 332, 74, WOOD_MID)
    R(d, 186, 14, 326, 70, WOOD_DEEP)
    R(d, 190, 18, 322, 66, CHALK_BOARD)
    R(d, 190, 18, 322, 22, CHALK_BOARD_HI)
    line(d, 190, 64, 322, 64, CHALK_BOARD_LO)
    text(d, 210, 23, "今日午餐", CHALK, 17)
    # 小黑板上的菜谱：饭、青菜、汤
    R(d, 204, 47, 224, 52, (245, 240, 218, 255))          # 米饭碗
    R(d, 206, 53, 222, 56, (198, 148, 92, 255))
    ellipse(d, 233, 46, 251, 53, fill=(116, 164, 96, 255))  # 青菜
    ellipse(d, 236, 44, 249, 51, fill=(150, 190, 112, 255))
    ellipse(d, 262, 46, 282, 55, fill=(236, 196, 110, 255)) # 汤
    ellipse(d, 264, 44, 280, 52, fill=(248, 217, 142, 255))
    for tx, label in ((205, "米饭"), (229, "青菜"), (259, "热汤")):
        pass
    text(d, 203, 58, "饭", CHALK_SOFT, 11)
    text(d, 232, 58, "菜", CHALK_SOFT, 11)
    text(d, 262, 58, "汤", CHALK_SOFT, 11)
    # 粉笔槽
    R(d, 183, 74, 329, 79, WOOD_MID)
    R(d, 183, 74, 329, 76, WOOD_HI)
    R(d, 222, 75, 240, 78, (248, 244, 224, 255))
    R(d, 250, 75, 260, 78, (245, 188, 170, 255))

    # 墙上的小钟
    ellipse(d, 350, 20, 378, 48, fill=WOOD_DEEP)
    ellipse(d, 353, 23, 375, 45, fill=(250, 244, 222, 255))
    line(d, 364, 34, 364, 26, (68, 50, 38, 255), width=2)
    line(d, 364, 34, 371, 37, (68, 50, 38, 255), width=2)
    P(d, 364, 34, RED_DARK)

    # ---------------- 地板 ----------------
    R(d, 0, 112, 511, 287, (198, 195, 160, 255))
    tile = 40
    for row, y in enumerate(range(112, 288, 24)):
        for i, x in enumerate(range(-20, 512, tile)):
            xx = x + (tile // 2 if row % 2 else 0)
            col = (205, 201, 168, 255) if (row + i) % 2 == 0 else (192, 191, 157, 255)
            R(d, xx, y, xx + tile - 1, y + 23, col)
            R(d, xx, y, xx + tile - 1, y, (220, 216, 185, 255))
            R(d, xx + tile - 2, y, xx + tile - 1, y + 23, (174, 171, 137, 255))
    R(d, 0, 112, 511, 116, (146, 126, 90, 255))

    # ---------------- 取餐台 ----------------
    # 台体
    R(d, 144, 94, 372, 136, alpha(INK, 85))
    R(d, 146, 92, 370, 132, WOOD_DEEP)
    R(d, 150, 96, 366, 130, (238, 225, 193, 255))  # 不锈钢台面
    R(d, 150, 96, 366, 99, (255, 248, 218, 255))
    R(d, 150, 120, 366, 132, (42, 85, 72, 255))
    R(d, 150, 120, 366, 122, (91, 142, 118, 255))
    # 台前装饰牌
    R(d, 196, 122, 318, 131, (63, 112, 94, 255))
    text(d, 218, 116, "有序取餐 · 不浪费", (250, 238, 198, 255), 12)
    # 菜盆 + 食物
    for i, (bx, food, top) in enumerate(((162, (247, 235, 202, 255), (255, 249, 226, 255)),
                                          (222, (118, 165, 96, 255), (155, 195, 118, 255)),
                                          (282, (230, 177, 92, 255), (247, 209, 125, 255)),
                                          (336, (190, 150, 102, 255), (224, 187, 137, 255)))):
        R(d, bx, 100, bx + 34, 110, (36, 40, 36, 255))
        R(d, bx + 2, 101, bx + 32, 108, food)
        ellipse(d, bx + 4, 99, bx + 28, 106, fill=top)
        R(d, bx + 6, 110, bx + 28, 112, (56, 70, 60, 255))
    # 防飞沫挡板
    R(d, 160, 86, 356, 90, alpha(WOOD_DARK, 185))
    R(d, 164, 90, 352, 95, (202, 225, 214, 90))
    for px in (168, 246, 328):
        R(d, px, 86, px + 2, 96, (214, 236, 226, 180))
    # 餐具/托盘在台边
    R(d, 156, 112, 202, 116, (206, 214, 202, 255))
    R(d, 164, 109, 184, 112, (250, 244, 218, 255))
    R(d, 188, 109, 200, 112, (250, 244, 218, 255))
    # 地脚阴影
    R(d, 146, 132, 370, 135, alpha(INK, 90))

    # ---------------- 两张餐桌 ----------------
    def table(x1: int, x2: int, y: int, label: str) -> None:
        # 桌面影子
        R(d, x1 - 4, y + 34, x2 + 4, y + 40, alpha(INK, 80))
        # 桌腿
        for lx in (x1 + 10, x2 - 22):
            R(d, lx, y + 22, lx + 10, y + 38, WOOD_DARK)
            R(d, lx + 2, y + 22, lx + 8, y + 38, WOOD_MID)
        # 桌面
        R(d, x1, y, x2, y + 26, WOOD_DEEP)
        R(d, x1 + 2, y + 2, x2 - 2, y + 23, WOOD_LIGHT)
        R(d, x1 + 2, y + 2, x2 - 2, y + 5, WOOD_HI)
        R(d, x1 + 2, y + 21, x2 - 2, y + 24, WOOD_MID)
        # 桌布条纹
        for sx in range(x1 + 12, x2 - 8, 38):
            R(d, sx, y + 5, sx + 14, y + 21, (240, 229, 198, 255))
            R(d, sx, y + 5, sx + 14, y + 7, (255, 247, 224, 255))
            R(d, sx + 16, y + 5, sx + 18, y + 21, (176, 81, 65, 255))
        # 餐盘与饭菜
        for px in (x1 + 22, x2 - 60):
            ellipse(d, px, y + 6, px + 36, y + 18, fill=(201, 207, 192, 255))
            ellipse(d, px + 2, y + 5, px + 34, y + 15, fill=(246, 241, 216, 255))
            ellipse(d, px + 5, y + 7, px + 17, y + 13, fill=(240, 204, 128, 255))
            ellipse(d, px + 18, y + 7, px + 31, y + 14, fill=(125, 171, 100, 255))
        # 小牌
        R(d, (x1 + x2) // 2 - 26, y + 15, (x1 + x2) // 2 + 26, y + 23, (43, 80, 68, 255))
        text(d, (x1 + x2) // 2 - 22, y + 14, label, (242, 232, 198, 255), 10)
        # 凳子
        for sx in (x1 + 18, x1 + 62, x2 - 70, x2 - 26):
            R(d, sx, y + 40, sx + 20, y + 46, WOOD_DEEP)
            R(d, sx + 2, y + 40, sx + 18, y + 43, WOOD_MID)

    table(58, 162, 170, "1 号桌")
    table(350, 454, 170, "2 号桌")

    # 桌间小盆栽
    R(d, 246, 186, 266, 204, (187, 102, 72, 255))
    R(d, 248, 184, 264, 188, (222, 144, 88, 255))
    ellipse(d, 238, 166, 274, 194, fill=TREE)
    ellipse(d, 246, 158, 270, 184, fill=TREE_HI)
    ellipse(d, 242, 172, 266, 192, fill=TREE_MID)

    # 墙角盆栽
    for px in (24, 466):
        R(d, px + 4, 236, px + 26, 256, (177, 100, 70, 255))
        R(d, px + 6, 232, px + 24, 238, (223, 146, 88, 255))
        R(d, px + 12, 214, px + 18, 238, (94, 67, 42, 255))
        ellipse(d, px - 2, 196, px + 34, 236, fill=TREE_DARK)
        ellipse(d, px + 4, 188, px + 30, 222, fill=TREE_MID)
        ellipse(d, px + 10, 198, px + 26, 226, fill=TREE_HI)

    # ---------------- 出口门（下中） ----------------
    R(d, 218, 246, 290, 287, alpha(INK, 85))
    R(d, 220, 242, 288, 287, WOOD_DEEP)
    R(d, 224, 246, 284, 287, WOOD_MID)
    R(d, 226, 248, 282, 279, WOOD_DARK)
    R(d, 230, 252, 278, 280, (139, 86, 54, 255))
    R(d, 230, 252, 230, 280, WOOD_LIGHT)
    R(d, 254, 252, 256, 280, WOOD_DEEP)
    R(d, 260, 264, 267, 267, GOLD_HI)
    R(d, 260, 264, 261, 267, GOLD_DARK)
    # 门头牌
    R(d, 232, 232, 276, 246, (35, 75, 63, 255))
    R(d, 234, 234, 274, 244, (48, 94, 78, 255))
    text(d, 242, 231, "走廊", (250, 238, 200, 255), 12)

    # 墙边提示牌
    R(d, 22, 118, 118, 142, WOOD_DEEP)
    R(d, 24, 120, 116, 140, (243, 232, 206, 255))
    text(d, 30, 121, "午餐时间", (88, 63, 43, 255), 13)
    text(d, 34, 132, "排队 · 不浪费", (134, 93, 54, 255), 9)

    return img.convert("RGB")


if __name__ == "__main__":
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    draw_cafeteria().save(OUT)
    print(f"wrote {OUT}")
