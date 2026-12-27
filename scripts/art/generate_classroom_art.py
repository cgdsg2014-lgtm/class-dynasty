#!/usr/bin/env python3
"""
《班级王朝》教室样板 — 原创程序化像素美术生成脚本。

用途：生成教室背景、课桌椅/讲台/柜子/书架/盆栽、4 名角色（玩家 + 同学A/B/C）的
四方向行走/待机 sprite sheet、对话头像、交互按键提示。
风格依据：docs/06_美术与UI.md（像素风、俯视角校园 RPG、统一色板与像素网格）。

这是「教室样板美术 v1（原创程序绘制）」，不是最终定稿美术；所有 PNG 可被后续
手工/外包美术整体替换，只需保持文件名与帧布局不变（见 docs/07_视觉样式规范.md）。
源文件与生成结果均在仓库内；无任何外部素材下载（字体除外，见 docs/ASSET_LICENSES.md）。

运行（需要 Pillow；使用 DSH 自带 Python 即可）：
  <dsh-python> scripts/art/generate_classroom_art.py
"""
from __future__ import annotations

import os
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.path.join(ROOT, "public", "assets", "art")
FONT_CHALK = "C:/Windows/Fonts/simhei.ttf"

# ---------------------------------------------------------------------------
# 调色板（与 docs/07_视觉样式规范.md 保持一致）
# ---------------------------------------------------------------------------
OUTLINE = (43, 38, 35, 255)
SHADOW = (55, 44, 34, 70)

WALL = (238, 224, 194, 255)
WALL_LIGHT = (245, 234, 209, 255)
WALL_SHADE = (210, 190, 158, 255)
WALL_DARK = (160, 130, 95, 255)
WOOD = (167, 116, 72, 255)
WOOD_LIGHT = (205, 160, 110, 255)
WOOD_DARK = (112, 74, 45, 255)
TRIM = (128, 86, 52, 255)
TRIM_LIGHT = (168, 121, 78, 255)
FLOOR_A = (232, 212, 172, 255)
FLOOR_B = (237, 218, 180, 255)
FLOOR_C = (226, 204, 162, 255)
FLOOR_SEAM = (202, 174, 128, 255)
CHALKBOARD = (43, 84, 62, 255)
CHALKBOARD_EDGE = (36, 69, 52, 255)
CHALK = (228, 238, 220, 235)
GLASS = (169, 211, 232, 255)
GLASS_DARK = (132, 181, 207, 255)
CREAM = (250, 245, 231, 255)
PAPER = (253, 249, 238, 255)
PAPER_SHADE = (226, 218, 200, 255)
GREEN = (47, 111, 79, 255)
GREEN_MID = (74, 130, 94, 255)
GREEN_LIGHT = (126, 170, 130, 255)
GREEN_DARK = (34, 82, 58, 255)
GOLD = (226, 184, 92, 255)
RED = (198, 84, 72, 255)
BLUE = (92, 134, 168, 255)
PENCIL = (229, 188, 74, 255)

# 角色色板
SKIN = (242, 201, 160, 255)
SKIN_SHADE = (214, 165, 126, 255)
HAIR_BLACK = (48, 43, 50, 255)
HAIR_BLACK_HI = (80, 72, 80, 255)
SHIRT = (250, 247, 240, 255)
SHIRT_SHADE = (224, 218, 204, 255)
PANTS = (54, 62, 84, 255)
PANTS_DARK = (40, 46, 64, 255)
SHOE = (62, 46, 38, 255)
EYE = (36, 32, 36, 255)

CHARACTERS = {
    "player": {
        "hair": HAIR_BLACK,
        "hair_hi": HAIR_BLACK_HI,
        "vest": (47, 111, 79, 255),
        "vest_dark": (34, 82, 58, 255),
        "pants": PANTS,
        "accent": (236, 220, 150, 255),
        "style": "short",
    },
    "npc-a": {
        "hair": (96, 68, 124, 255),
        "hair_hi": (134, 99, 162, 255),
        "vest": (150, 122, 184, 255),
        "vest_dark": (112, 88, 144, 255),
        "pants": (58, 50, 84, 255),
        "accent": (236, 156, 176, 255),
        "style": "long",
        "ribbon": True,
    },
    "npc-b": {
        "hair": (124, 82, 48, 255),
        "hair_hi": (166, 118, 76, 255),
        "vest": (196, 136, 64, 255),
        "vest_dark": (154, 100, 44, 255),
        "pants": (66, 56, 50, 255),
        "accent": (238, 220, 158, 255),
        "style": "short",
        "glasses": True,
    },
    "npc-c": {
        "hair": (38, 86, 88, 255),
        "hair_hi": (76, 130, 130, 255),
        "vest": (82, 146, 142, 255),
        "vest_dark": (55, 108, 106, 255),
        "pants": (48, 58, 72, 255),
        "accent": (240, 240, 226, 255),
        "style": "bob",
        "headband": True,
    },
}

# 角色在教室里的默认站位（像素坐标，人物脚底）。场景代码会按此摆位。
# 这些坐标只用于视觉表现，不影响规则。
CLASSROOM_STAND_SPOTS = {
    "npc-a": (166, 156),
    "npc-b": (334, 156),
    "npc-c": (300, 92),
}


def ensure_dirs() -> None:
    for sub in ("classroom", "props", "chars", "portraits", "ui"):
        os.makedirs(os.path.join(OUT, sub), exist_ok=True)


def pixel_text(text: str, size: int = 10, color=CHALK) -> Image.Image:
    """把系统字体渲染成 1-bit 像素文字（阈值化），用于黑板粉笔字。"""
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


# ---------------------------------------------------------------------------
# 教室背景（512 × 288，16px 网格）
# ---------------------------------------------------------------------------
def make_classroom_bg() -> Image.Image:
    W, H = 512, 288
    img = Image.new("RGBA", (W, H), (0, 0, 0, 255))
    d = ImageDraw.Draw(img)

    # 地板：横向木板 + 错缝
    d.rectangle([16, 48, 495, 271], fill=FLOOR_A)
    row = 0
    y = 48
    while y < 272:
        tone = (FLOOR_A, FLOOR_B, FLOOR_C)[row % 3]
        d.rectangle([16, y, 495, min(y + 15, 271)], fill=tone)
        # 木板接缝（横）
        d.line([16, y + 15, 495, y + 15], fill=FLOOR_SEAM)
        d.line([16, y + 14, 495, y + 14], fill=(240, 224, 190, 255))
        # 错缝竖线
        offset = 16 if row % 2 == 0 else 48
        for x in range(16 + offset, 496, 64):
            d.line([x, y, x, y + 14], fill=FLOOR_SEAM)
        # 少量木纹
        for gx in range(40 + (row % 3) * 22, 480, 96):
            d.line([gx, y + 6, gx + 10, y + 6], fill=(214, 190, 148, 255))
        y += 16
        row += 1

    # 墙脚阴影
    d.rectangle([16, 48, 495, 51], fill=(185, 160, 122, 90))
    d.rectangle([16, 48, 18, 271], fill=(185, 160, 122, 70))
    d.rectangle([493, 48, 495, 271], fill=(185, 160, 122, 70))

    # 顶部墙面
    d.rectangle([0, 0, 511, 47], fill=WALL)
    for x in range(0, 512, 32):
        d.line([x, 2, x, 43], fill=WALL_SHADE)
        d.line([x + 1, 2, x + 1, 43], fill=WALL_LIGHT)
    d.rectangle([0, 0, 511, 1], fill=(94, 70, 46, 255))
    d.rectangle([0, 44, 511, 47], fill=TRIM)
    d.rectangle([0, 44, 511, 44], fill=TRIM_LIGHT)
    d.rectangle([0, 47, 511, 47], fill=(84, 58, 36, 255))

    # 侧墙
    d.rectangle([0, 0, 15, 287], fill=WALL)
    d.rectangle([496, 0, 511, 287], fill=WALL)
    for yy in range(0, 288, 32):
        d.line([0, yy, 15, yy], fill=WALL_SHADE)
        d.line([496, yy, 511, yy], fill=WALL_SHADE)
    d.rectangle([14, 0, 15, 287], fill=TRIM)
    d.rectangle([496, 0, 497, 287], fill=TRIM)
    d.rectangle([0, 0, 1, 287], fill=(94, 70, 46, 255))
    d.rectangle([510, 0, 511, 287], fill=(94, 70, 46, 255))

    # 底部墙（留门）
    d.rectangle([0, 272, 239, 287], fill=WALL_SHADE)
    d.rectangle([273, 272, 511, 287], fill=WALL_SHADE)
    d.rectangle([0, 272, 239, 274], fill=TRIM_LIGHT)
    d.rectangle([273, 272, 511, 274], fill=TRIM_LIGHT)
    d.rectangle([0, 286, 511, 287], fill=(94, 70, 46, 255))
    # 门框
    d.rectangle([232, 254, 239, 287], fill=WOOD_DARK)
    d.rectangle([272, 254, 279, 287], fill=WOOD_DARK)
    d.rectangle([233, 254, 237, 287], fill=WOOD)
    d.rectangle([273, 254, 277, 287], fill=WOOD)
    d.rectangle([238, 256, 273, 287], fill=(54, 44, 36, 255))
    # 门口地垫
    d.rectangle([234, 252, 277, 272], fill=(72, 108, 78, 255))
    d.rectangle([234, 252, 277, 272], outline=(210, 190, 140, 255))
    for mx in range(240, 274, 8):
        d.line([mx, 256, mx, 268], fill=(96, 134, 100, 255))

    # 黑板
    d.rectangle([168, 2, 344, 46], fill=WOOD_DARK)
    d.rectangle([171, 5, 341, 42], fill=TRIM)
    d.rectangle([175, 8, 337, 39], fill=CHALKBOARD)
    d.rectangle([175, 8, 337, 10], fill=CHALKBOARD_EDGE)
    # 粉笔槽 + 粉笔
    d.rectangle([171, 39, 341, 43], fill=WOOD)
    d.rectangle([171, 39, 341, 40], fill=TRIM_LIGHT)
    d.rectangle([238, 40, 246, 42], fill=(244, 240, 230, 255))
    d.rectangle([250, 40, 256, 42], fill=(242, 222, 160, 255))
    # 粉笔字
    line1 = pixel_text("好好学习 天天向上", 11, CHALK)
    img.alpha_composite(line1, (256 - line1.width // 2, 12))
    # 粉笔涂鸦星
    for sx, sy in [(186, 14), (327, 14)]:
        d.point([(sx, sy)], fill=CHALK)
        d.point([(sx - 2, sy + 2)], fill=CHALK)
        d.point([(sx + 2, sy + 2)], fill=CHALK)
        d.point([(sx, sy + 4)], fill=CHALK)

    # 左窗
    _draw_window(d, 40, 8, 92, 34)
    # 右窗
    _draw_window(d, 380, 8, 92, 34)
    # 挂钟
    _draw_clock(d, 360, 22, 9)
    # 左侧墙上的值日表/海报
    d.rectangle([20, 10, 34, 38], fill=WOOD_DARK)
    d.rectangle([21, 11, 33, 37], fill=PAPER)
    d.rectangle([23, 14, 31, 16], fill=RED)
    for yy in range(19, 35, 4):
        d.line([23, yy, 31, yy], fill=PAPER_SHADE)
    d.rectangle([25, 10, 29, 12], fill=GOLD)

    # 右侧公告栏（可互动物件，背景绘制；场景中登记为 solid + object）
    d.rectangle([470, 62, 495, 112], fill=WOOD_DARK)
    d.rectangle([472, 64, 493, 110], fill=(196, 150, 100, 255))
    d.rectangle([472, 64, 493, 110], outline=(122, 82, 48, 255))
    notes = [
        (475, 68, 483, 79, (250, 244, 226, 255), RED),
        (485, 67, 492, 78, (245, 235, 172, 255), BLUE),
        (475, 84, 484, 95, (232, 242, 236, 255), GREEN),
        (486, 82, 492, 93, (250, 241, 228, 255), GOLD),
        (478, 99, 489, 107, (250, 244, 226, 255), RED),
    ]
    for x1, y1, x2, y2, fill, pin in notes:
        d.rectangle([x1, y1, x2, y2], fill=fill, outline=(160, 136, 104, 255))
        d.point((x1 + 2, y1 + 2), fill=pin)
        for ly in range(y1 + 4, y2 - 1, 3):
            d.line([x1 + 2, ly, x2 - 2, ly], fill=(150, 136, 112, 255))
    # 左墙的班级公约（装饰）
    d.rectangle([3, 70, 13, 112], fill=WOOD_DARK)
    d.rectangle([4, 72, 12, 110], fill=PAPER)
    for yy in range(78, 106, 5):
        d.line([5, yy, 11, yy], fill=PAPER_SHADE)

    # 窗光洒在地上的柔和光斑（半透明）
    overlay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    od = ImageDraw.Draw(overlay)
    od.polygon([(60, 52), (130, 52), (210, 130), (120, 130)], fill=(255, 246, 206, 28))
    od.polygon([(390, 52), (460, 52), (420, 130), (330, 130)], fill=(255, 246, 206, 24))
    img.alpha_composite(overlay)

    return img


def _draw_window(d: ImageDraw.ImageDraw, x: int, y: int, w: int, h: int) -> None:
    # 窗框
    d.rectangle([x - 3, y - 3, x + w + 2, y + h + 2], fill=WOOD_DARK)
    d.rectangle([x - 2, y - 2, x + w + 1, y + h + 1], fill=CREAM)
    # 玻璃
    d.rectangle([x, y, x + w - 1, y + h - 1], fill=GLASS)
    d.rectangle([x, y, x + w - 1, y + 8], fill=(190, 222, 238, 255))
    # 云
    d.rectangle([x + 12, y + 9, x + 26, y + 12], fill=(240, 248, 250, 255))
    d.rectangle([x + 18, y + 7, x + 22, y + 9], fill=(240, 248, 250, 255))
    # 远处树/草
    d.rectangle([x, y + h - 8, x + w - 1, y + h - 1], fill=(128, 170, 118, 255))
    d.rectangle([x + 60, y + h - 13, x + 74, y + h - 1], fill=(94, 140, 88, 255))
    d.rectangle([x + 64, y + h - 10, x + 70, y + h - 1], fill=(64, 110, 70, 255))
    # 十字窗格
    d.rectangle([x + w // 2 - 1, y, x + w // 2, y + h - 1], fill=CREAM)
    d.rectangle([x, y + h // 2 - 1, x + w - 1, y + h // 2], fill=CREAM)
    d.rectangle([x + w // 2 - 1, y, x + w // 2, y + h - 1], outline=WOOD_DARK)
    # 窗台
    d.rectangle([x - 4, y + h + 2, x + w + 3, y + h + 5], fill=WOOD_LIGHT)
    d.rectangle([x - 4, y + h + 5, x + w + 3, y + h + 6], fill=WOOD_DARK)
    # 窗帘（两侧）
    for cx in (x - 2, x + w - 8):
        d.rectangle([cx, y - 2, cx + 9, y + h + 1], fill=(228, 206, 166, 255))
        for fx in range(cx + 1, cx + 9, 3):
            d.line([fx, y, fx, y + h], fill=(206, 180, 136, 255))
    # 窗台盆栽（左窗）
    if x < 100:
        d.rectangle([x + 30, y + h + 6, x + 40, y + h + 12], fill=(176, 108, 76, 255))
        d.rectangle([x + 32, y + h + 2, x + 38, y + h + 6], fill=(90, 140, 92, 255))
        d.rectangle([x + 34, y + h, x + 36, y + h + 3], fill=(62, 110, 70, 255))


def _draw_clock(d: ImageDraw.ImageDraw, cx: int, cy: int, radius: int) -> None:
    d.ellipse([cx - radius - 2, cy - radius - 2, cx + radius + 2, cy + radius + 2], fill=WOOD_DARK)
    d.ellipse([cx - radius, cy - radius, cx + radius, cy + radius], fill=CREAM)
    d.ellipse([cx - radius + 2, cy - radius + 2, cx + radius - 2, cy + radius - 2], outline=(190, 170, 140, 255))
    d.line([cx, cy, cx, cy - 6], fill=OUTLINE)
    d.line([cx, cy, cx + 5, cy + 2], fill=OUTLINE)
    d.rectangle([cx - 1, cy - 1, cx + 1, cy + 1], fill=(120, 80, 50, 255))


# ---------------------------------------------------------------------------
# 道具
# ---------------------------------------------------------------------------
def make_desk() -> Image.Image:
    img = Image.new("RGBA", (48, 22), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    # 桌面
    d.rectangle([2, 1, 45, 13], fill=WOOD, outline=OUTLINE)
    d.rectangle([3, 2, 44, 3], fill=WOOD_LIGHT)
    d.rectangle([3, 4, 44, 12], fill=(190, 140, 92, 255))
    for gx in (8, 22, 36):
        d.line([gx, 8, gx + 8, 8], fill=(160, 110, 68, 255))
    # 书本与铅笔
    d.rectangle([31, 5, 40, 12], fill=(86, 128, 160, 255), outline=OUTLINE)
    d.rectangle([32, 6, 39, 6], fill=(130, 168, 196, 255))
    d.rectangle([8, 7, 18, 9], fill=(238, 220, 150, 255), outline=(140, 112, 66, 255))
    # 桌腿/前板
    d.rectangle([2, 13, 45, 17], fill=WOOD_DARK, outline=OUTLINE)
    d.rectangle([4, 14, 15, 16], fill=(150, 104, 64, 255))
    d.rectangle([32, 14, 43, 16], fill=(150, 104, 64, 255))
    d.rectangle([2, 18, 5, 21], fill=TRIM, outline=OUTLINE)
    d.rectangle([42, 18, 45, 21], fill=TRIM, outline=OUTLINE)
    return img


def make_chair() -> Image.Image:
    img = Image.new("RGBA", (14, 14), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    # 椅背（下方，朝南）
    d.rectangle([1, 10, 12, 13], fill=(70, 52, 38, 255), outline=OUTLINE)
    d.rectangle([2, 10, 11, 11], fill=WOOD, outline=None)
    # 椅面
    d.rectangle([2, 3, 11, 9], fill=(84, 124, 96, 255), outline=OUTLINE)
    d.rectangle([3, 4, 10, 5], fill=(112, 152, 120, 255))
    # 椅腿
    d.rectangle([1, 9, 2, 12], fill=WOOD_DARK)
    d.rectangle([11, 9, 12, 12], fill=WOOD_DARK)
    return img


def make_podium() -> Image.Image:
    img = Image.new("RGBA", (56, 28), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rectangle([1, 2, 54, 15], fill=(198, 148, 96, 255), outline=OUTLINE)
    d.rectangle([2, 3, 53, 4], fill=(224, 184, 132, 255))
    d.rectangle([2, 15, 53, 22], fill=WOOD_DARK, outline=OUTLINE)
    d.rectangle([4, 16, 25, 20], fill=(142, 98, 60, 255))
    d.rectangle([38, 16, 51, 20], fill=(142, 98, 60, 255))
    d.rectangle([1, 23, 6, 27], fill=TRIM, outline=OUTLINE)
    d.rectangle([49, 23, 54, 27], fill=TRIM, outline=OUTLINE)
    # 粉笔盒、书本、茶杯
    d.rectangle([30, 6, 41, 12], fill=(250, 244, 228, 255), outline=OUTLINE)
    d.rectangle([31, 7, 40, 7], fill=GREEN_LIGHT)
    d.rectangle([10, 8, 20, 13], fill=(94, 132, 160, 255), outline=OUTLINE)
    d.rectangle([11, 9, 19, 9], fill=(140, 174, 196, 255))
    d.rectangle([43, 7, 48, 13], fill=(236, 232, 218, 255), outline=OUTLINE)
    d.rectangle([44, 6, 47, 7], fill=(180, 134, 88, 255))
    return img


def make_cabinet() -> Image.Image:
    img = Image.new("RGBA", (30, 22), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rectangle([1, 1, 28, 20], fill=WOOD, outline=OUTLINE)
    d.rectangle([2, 2, 27, 3], fill=WOOD_LIGHT)
    d.rectangle([3, 5, 13, 18], fill=(186, 136, 88, 255), outline=WOOD_DARK)
    d.rectangle([16, 5, 26, 18], fill=(186, 136, 88, 255), outline=WOOD_DARK)
    d.rectangle([11, 10, 12, 12], fill=GOLD)
    d.rectangle([17, 10, 18, 12], fill=GOLD)
    d.rectangle([6, 15, 10, 17], fill=(150, 108, 70, 255))
    d.rectangle([19, 15, 23, 17], fill=(150, 108, 70, 255))
    return img


def make_bookshelf() -> Image.Image:
    img = Image.new("RGBA", (28, 46), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rectangle([1, 1, 26, 44], fill=WOOD_DARK, outline=OUTLINE)
    for sy in (3, 15, 27):
        d.rectangle([3, sy, 24, sy + 10], fill=(58, 42, 30, 255))
        colors = [RED, BLUE, GOLD, GREEN_LIGHT, (150, 122, 184, 255), (214, 150, 90, 255)]
        x = 4
        i = 0
        while x < 23:
            bw = 2 + (i % 2)
            c = colors[(i + sy) % len(colors)]
            d.rectangle([x, sy + 2, min(x + bw - 1, 23), sy + 10], fill=c)
            d.point((x, sy + 3), fill=(255, 250, 230, 255))
            x += bw + 1
            i += 1
        d.rectangle([3, sy + 10, 24, sy + 11], fill=WOOD)
    d.rectangle([1, 40, 26, 44], fill=WOOD, outline=OUTLINE)
    # 顶部一摞书
    d.rectangle([5, 0, 15, 2], fill=(94, 132, 160, 255), outline=OUTLINE)
    d.rectangle([8, -1, 18, 1], fill=(198, 84, 72, 255), outline=OUTLINE)
    return img


def make_plant() -> Image.Image:
    img = Image.new("RGBA", (20, 28), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    # 花盆
    d.polygon([(5, 18), (14, 18), (12, 27), (7, 27)], fill=(176, 108, 76, 255), outline=OUTLINE)
    d.rectangle([4, 16, 15, 18], fill=(198, 128, 92, 255), outline=OUTLINE)
    d.line([8, 20, 8, 25], fill=(140, 82, 56, 255))
    # 叶片
    for cx, cy in [(6, 9), (10, 6), (14, 9), (8, 13), (12, 13), (10, 15)]:
        d.ellipse([cx - 3, cy - 4, cx + 3, cy + 3], fill=(74, 124, 82, 255), outline=(38, 82, 58, 255))
        d.point((cx - 1, cy - 2), fill=(126, 170, 130, 255))
    d.line([10, 15, 10, 5], fill=(38, 82, 58, 255))
    return img


def make_prompt_e() -> Image.Image:
    img = Image.new("RGBA", (13, 13), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rectangle([0, 1, 12, 12], fill=(70, 50, 34, 255))
    d.rectangle([1, 2, 11, 11], fill=CREAM)
    d.rectangle([2, 3, 10, 3], fill=(255, 255, 255, 255))
    d.rectangle([1, 11, 11, 11], fill=(206, 196, 174, 255))
    glyph = ["11111", "10000", "10000", "11110", "10000", "10000", "11111"]
    for gy, row in enumerate(glyph):
        for gx, ch in enumerate(row):
            if ch == "1":
                d.point((4 + gx, 3 + gy), fill=OUTLINE)
    return img


# ---------------------------------------------------------------------------
# 角色
# ---------------------------------------------------------------------------
def box(d: ImageDraw.ImageDraw, x1: int, y1: int, x2: int, y2: int, fill, outline=OUTLINE) -> None:
    d.rectangle([x1, y1, x2, y2], fill=fill, outline=outline)


def hair_style(d: ImageDraw.ImageDraw, pal: dict, direction: str, frame: int) -> None:
    hair = pal["hair"]
    hi = pal["hair_hi"]
    style = pal["style"]
    if direction == "up":
        box(d, 4, 2, 11, 10, hair, OUTLINE)
        d.rectangle([5, 3, 9, 4], fill=hi)
        if style == "long":
            d.rectangle([3, 5, 4, 12], fill=hair, outline=OUTLINE)
            d.rectangle([11, 5, 12, 12], fill=hair, outline=OUTLINE)
        if pal.get("ribbon"):
            d.rectangle([11, 3, 14, 5], fill=pal["accent"], outline=OUTLINE)
        if pal.get("headband"):
            d.rectangle([4, 3, 11, 3], fill=pal["accent"])
        return

    if direction == "down":
        box(d, 4, 2, 11, 4, hair, OUTLINE)
        d.rectangle([5, 2, 7, 2], fill=hi)
        if style == "long":
            d.rectangle([3, 4, 4, 12], fill=hair, outline=OUTLINE)
            d.rectangle([11, 4, 12, 12], fill=hair, outline=OUTLINE)
        elif style == "bob":
            d.rectangle([3, 4, 4, 9], fill=hair, outline=OUTLINE)
            d.rectangle([11, 4, 12, 9], fill=hair, outline=OUTLINE)
            d.rectangle([5, 4, 6, 5], fill=hair)
            d.rectangle([9, 4, 10, 5], fill=hair)
        else:
            d.rectangle([4, 4, 4, 6], fill=hair)
            d.rectangle([11, 4, 11, 6], fill=hair)
        if pal.get("ribbon"):
            d.rectangle([12, 3, 14, 5], fill=pal["accent"], outline=OUTLINE)
            d.point((13, 4), fill=(255, 255, 255, 255))
        if pal.get("headband"):
            d.rectangle([4, 3, 11, 3], fill=pal["accent"])
            d.rectangle([12, 2, 13, 4], fill=pal["accent"], outline=OUTLINE)
        return

    # 侧面（右向）：后脑勺头发 + 头顶
    box(d, 5, 2, 11, 4, hair, OUTLINE)
    d.rectangle([5, 3, 7, 3], fill=hi)
    d.rectangle([4, 4, 6, 9], fill=hair)
    if style == "long":
        d.rectangle([3, 5, 5, 12], fill=hair, outline=OUTLINE)
    elif style == "bob":
        d.rectangle([3, 5, 5, 9], fill=hair, outline=OUTLINE)
    if pal.get("headband"):
        d.rectangle([4, 3, 11, 3], fill=pal["accent"])
        d.rectangle([12, 2, 13, 4], fill=pal["accent"], outline=OUTLINE)
    if pal.get("ribbon"):
        d.rectangle([11, 3, 14, 5], fill=pal["accent"], outline=OUTLINE)


def draw_character_frame(pal: dict, direction: str, frame: int) -> Image.Image:
    """返回单帧 16×24 RGBA。row 方向：down/left/right/up；frame：0 待机、1 左/前步、2 待机眨眼、3 右/后步。"""
    img = Image.new("RGBA", (16, 24), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    vest = pal["vest"]
    vest_dark = pal["vest_dark"]
    pants = pal["pants"]
    accent = pal["accent"]

    blink = frame == 2
    step = frame in (1, 3)
    # 走路时上半身轻微上移 1px（脚仍踩地）
    up = 1 if step else 0

    if direction in ("down", "up"):
        # 腿与鞋
        left_y = 21 if frame == 1 else 20
        right_y = 21 if frame == 3 else 20
        d.rectangle([4, left_y, 6, 22], fill=pants, outline=OUTLINE)
        d.rectangle([9, right_y, 11, 22], fill=pants, outline=OUTLINE)
        if frame == 1:
            d.rectangle([3, 23, 7, 23], fill=SHOE)
            d.rectangle([8, 22, 12, 23], fill=SHOE)
        elif frame == 3:
            d.rectangle([3, 22, 7, 23], fill=SHOE)
            d.rectangle([8, 23, 12, 23], fill=SHOE)
        else:
            d.rectangle([3, 22, 7, 23], fill=SHOE)
            d.rectangle([8, 22, 12, 23], fill=SHOE)
        # 手臂
        box(d, 2, 12 - up, 4, 16 - up, SHIRT, OUTLINE)
        box(d, 11, 12 - up, 13, 16 - up, SHIRT, OUTLINE)
        d.rectangle([2, 16 - up, 4, 17 - up], fill=SKIN, outline=OUTLINE)
        d.rectangle([11, 16 - up, 13, 17 - up], fill=SKIN, outline=OUTLINE)
        # 上衣/背心
        box(d, 4, 11 - up, 11, 19 - up, vest, OUTLINE)
        d.rectangle([5, 12 - up, 6, 18 - up], fill=vest_dark)
        d.rectangle([7, 11 - up, 8, 14 - up], fill=SHIRT)
        d.rectangle([7, 15 - up, 8, 17 - up], fill=accent)
        d.rectangle([4, 18 - up, 11, 19 - up], fill=vest_dark)
        # 脖子
        d.rectangle([7, 10 - up, 8, 11 - up], fill=SKIN_SHADE)
        # 头
        box(d, 5, 4 - up, 10, 9 - up, SKIN, OUTLINE)
        d.rectangle([4, 6 - up, 4, 7 - up], fill=SKIN, outline=OUTLINE)
        d.rectangle([11, 6 - up, 11, 7 - up], fill=SKIN, outline=OUTLINE)
        hair_style(d, pal, direction, frame)
        if direction == "down":
            if blink:
                d.point((6, 7 - up), fill=EYE)
                d.point((9, 7 - up), fill=EYE)
            else:
                # 地图 sprite 的 1×1 眼睛必须整体用深色；之前下面一行是纯白，显示时会变成"白眼"
                d.point((6, 6 - up), fill=EYE)
                d.point((9, 6 - up), fill=EYE)
                d.point((6, 7 - up), fill=EYE)
                d.point((9, 7 - up), fill=EYE)
            d.line([7, 8 - up, 8, 8 - up], fill=SKIN_SHADE)
            if pal.get("glasses"):
                for gx, gy in [(5, 5), (7, 5), (8, 5), (10, 5), (5, 7), (7, 7), (8, 7), (10, 7), (7, 6), (8, 6)]:
                    d.point((gx, gy - up), fill=OUTLINE)
            # 腮红
            d.point((5, 8 - up), fill=(236, 170, 150, 255))
            d.point((10, 8 - up), fill=(236, 170, 150, 255))
        else:
            # 背面：后脑勺头发（覆盖整个头）
            box(d, 4, 2 - up, 11, 9 - up, pal["hair"], OUTLINE)
            d.rectangle([5, 3 - up, 8, 4 - up], fill=pal["hair_hi"])
            if pal["style"] == "long":
                d.rectangle([3, 5 - up, 4, 12 - up], fill=pal["hair"], outline=OUTLINE)
                d.rectangle([11, 5 - up, 12, 12 - up], fill=pal["hair"], outline=OUTLINE)
            if pal.get("ribbon"):
                d.rectangle([11, 3 - up, 14, 5 - up], fill=accent, outline=OUTLINE)
            if pal.get("headband"):
                d.rectangle([4, 3 - up, 11, 3 - up], fill=accent)
                d.rectangle([12, 2 - up, 13, 4 - up], fill=accent, outline=OUTLINE)
        return img

    # 侧面（先画右向）
    # 腿与鞋：走路时前后腿交替
    if frame == 1:
        d.rectangle([4, 20, 6, 22], fill=pants, outline=OUTLINE)
        d.rectangle([8, 21, 10, 22], fill=pants, outline=OUTLINE)
        d.rectangle([3, 22, 6, 23], fill=SHOE)
        d.rectangle([8, 23, 12, 23], fill=SHOE)
    elif frame == 3:
        d.rectangle([5, 21, 7, 22], fill=pants, outline=OUTLINE)
        d.rectangle([9, 20, 11, 22], fill=pants, outline=OUTLINE)
        d.rectangle([4, 23, 8, 23], fill=SHOE)
        d.rectangle([9, 22, 12, 23], fill=SHOE)
    else:
        d.rectangle([5, 20, 7, 22], fill=pants, outline=OUTLINE)
        d.rectangle([8, 20, 10, 22], fill=pants, outline=OUTLINE)
        d.rectangle([4, 22, 8, 23], fill=SHOE)
        d.rectangle([8, 22, 12, 23], fill=SHOE)
    # 手臂（近侧）
    box(d, 8, 12 - up, 10, 16 - up, SHIRT, OUTLINE)
    d.rectangle([9, 16 - up, 11, 17 - up], fill=SKIN, outline=OUTLINE)
    # 身体
    box(d, 5, 11 - up, 10, 19 - up, vest, OUTLINE)
    d.rectangle([6, 12 - up, 7, 18 - up], fill=vest_dark)
    d.rectangle([8, 11 - up, 9, 14 - up], fill=SHIRT)
    d.rectangle([8, 15 - up, 9, 17 - up], fill=accent)
    d.rectangle([5, 18 - up, 10, 19 - up], fill=vest_dark)
    # 脖子
    d.rectangle([7, 10 - up, 8, 11 - up], fill=SKIN_SHADE)
    # 头（右向侧脸）
    box(d, 6, 4 - up, 11, 9 - up, SKIN, OUTLINE)
    d.rectangle([11, 6 - up, 11, 7 - up], fill=SKIN_SHADE)
    hair_style(d, pal, direction, frame)
    if blink:
        d.point((9, 7 - up), fill=EYE)
    else:
        # 侧面同样使用深色眼睛，避免纯白眼睛
        d.point((9, 6 - up), fill=EYE)
        d.point((9, 7 - up), fill=EYE)
    d.line([10, 8 - up, 11, 8 - up], fill=SKIN_SHADE)
    if pal.get("glasses"):
        for gx, gy in [(8, 5), (10, 5), (8, 7), (10, 7), (11, 6), (8, 6)]:
            d.point((gx, gy - up), fill=OUTLINE)

    if direction == "left":
        img = img.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    return img


def make_character_sheet(char_id: str) -> Image.Image:
    pal = CHARACTERS[char_id]
    sheet = Image.new("RGBA", (64, 96), (0, 0, 0, 0))
    for row, direction in enumerate(("down", "left", "right", "up")):
        for frame in range(4):
            cell = draw_character_frame(pal, direction, frame)
            sheet.alpha_composite(cell, (frame * 16, row * 24))
    return sheet


def make_portrait(char_id: str) -> Image.Image:
    """48×48 对话头像：先画 24×24，再 2× 最近邻放大。"""
    pal = CHARACTERS[char_id]
    hair = pal["hair"]
    vest = pal["vest"]
    accent = pal["accent"]
    img = Image.new("RGBA", (24, 24), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    # 肩膀与衣服
    box(d, 2, 18, 21, 23, vest, OUTLINE)
    d.rectangle([6, 18, 17, 23], fill=SHIRT)
    d.rectangle([10, 18, 13, 23], fill=accent)
    d.rectangle([6, 20, 6, 23], fill=vest, outline=OUTLINE)
    d.rectangle([17, 20, 17, 23], fill=vest, outline=OUTLINE)
    # 脖子
    d.rectangle([10, 16, 13, 18], fill=SKIN_SHADE, outline=OUTLINE)
    # 头
    box(d, 6, 4, 17, 16, SKIN, OUTLINE)
    d.rectangle([5, 8, 6, 11], fill=SKIN, outline=OUTLINE)
    d.rectangle([17, 8, 18, 11], fill=SKIN, outline=OUTLINE)
    # 头发
    box(d, 5, 2, 18, 5, hair, OUTLINE)
    d.rectangle([7, 2, 11, 3], fill=pal["hair_hi"])
    style = pal["style"]
    if style == "long":
        d.rectangle([3, 5, 6, 18], fill=hair, outline=OUTLINE)
        d.rectangle([17, 5, 20, 18], fill=hair, outline=OUTLINE)
    elif style == "bob":
        d.rectangle([4, 5, 6, 12], fill=hair, outline=OUTLINE)
        d.rectangle([17, 5, 19, 12], fill=hair, outline=OUTLINE)
    else:
        d.rectangle([5, 5, 6, 8], fill=hair)
        d.rectangle([17, 5, 18, 8], fill=hair)
    d.rectangle([8, 5, 9, 6], fill=hair)
    d.rectangle([12, 5, 13, 6], fill=hair)
    if pal.get("ribbon"):
        d.rectangle([18, 3, 22, 7], fill=accent, outline=OUTLINE)
        d.point((20, 5), fill=(255, 255, 255, 255))
    if pal.get("headband"):
        d.rectangle([5, 4, 18, 4], fill=accent)
        d.rectangle([19, 3, 21, 5], fill=accent, outline=OUTLINE)
    # 五官
    d.rectangle([9, 9, 10, 10], fill=EYE)
    d.rectangle([14, 9, 15, 10], fill=EYE)
    d.point((9, 9), fill=(255, 255, 255, 255))
    d.point((14, 9), fill=(255, 255, 255, 255))
    d.line([11, 13, 13, 13], fill=(166, 96, 84, 255))
    d.point((8, 12), fill=(236, 170, 150, 255))
    d.point((16, 12), fill=(236, 170, 150, 255))
    if pal.get("glasses"):
        d.rectangle([8, 8, 11, 11], outline=OUTLINE)
        d.rectangle([13, 8, 16, 11], outline=OUTLINE)
        d.line([11, 9, 13, 9], fill=OUTLINE)
    return img.resize((48, 48), Image.Resampling.NEAREST)


def make_preview() -> None:
    """生成一张临时预览拼图（不进入游戏资源目录）。"""
    preview = Image.new("RGBA", (512 + 8 + 96, 288 + 8 + 96), (30, 30, 30, 255))
    bg = Image.open(os.path.join(OUT, "classroom", "room-classroom.png"))
    preview.alpha_composite(bg, (0, 0))
    sheet = Image.open(os.path.join(OUT, "chars", "player.png"))
    preview.alpha_composite(sheet, (520, 0))
    for i, cid in enumerate(("npc-a", "npc-b", "npc-c")):
        preview.alpha_composite(
            Image.open(os.path.join(OUT, "portraits", f"{cid}.png")), (520 + i * 52, 100)
        )
    preview.save(os.path.join(OUT, "_preview.png"))


def main() -> None:
    # 已退役的 v1 生成器：不再写任何产物，避免把当前美术覆盖回旧版。
    # 当前生成器：
    #   教室背景 + 道具 → scripts/art/generate_classroom_art_v2.py
    #   角色/头像       → scripts/art/generate_characters_v3.py
    #   坐姿 sheet      → scripts/art/make_sit_sprites.py
    # 旧版 v1 全部产物已备份到 docs/experiments/procedural-v1/。
    print("legacy v1 art generator is retired; nothing was written.")
    print("use: generate_classroom_art_v2.py + generate_characters_v3.py + make_sit_sprites.py")


if __name__ == "__main__":
    main()
