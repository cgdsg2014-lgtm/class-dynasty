from PIL import Image, ImageDraw
import os
OUT = r"E:\班级王朝\public\icons"
def make_icon(size: int, maskable: bool) -> Image.Image:
    S = 512
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    bg = (31, 58, 46, 255)
    if maskable:
        d.rectangle([0, 0, S, S], fill=bg)
        # subtle concentric pattern
        for r, c in ((230, (36, 66, 52, 255)), (190, (40, 74, 58, 255))):
            d.ellipse([S//2-r, S//2-r, S//2+r, S//2+r], fill=c)
    else:
        d.rounded_rectangle([14, 14, S-14, S-14], radius=72, fill=bg)
        d.rounded_rectangle([28, 28, S-28, S-28], radius=60, outline=(217, 184, 119, 255), width=10)
        d.rounded_rectangle([46, 46, S-46, S-46], radius=46, outline=(165, 124, 61, 255), width=4)
    c = (247, 237, 216, 255); gold = (232, 178, 86, 255); red = (181, 83, 63, 255); green = (74, 138, 99, 255); dark = (36, 28, 26, 255)
    # crown
    crown = [(156, 156), (156, 104), (200, 138), (232, 84), (264, 138), (308, 104), (308, 156)]
    if maskable:
        crown = [(x, y + 8) for x, y in crown]
    d.polygon(crown, fill=gold, outline=dark)
    d.rectangle([154, 154 + (8 if maskable else 0), 310, 170 + (8 if maskable else 0)], fill=(165, 124, 61, 255))
    for cx, cy, cc in ((232, 100, red), (160, 118, green), (304, 118, green)):
        d.ellipse([cx-10, cy-10, cx+10, cy+10], fill=cc, outline=dark)
    # open book
    by = 228 + (8 if maskable else 0)
    d.polygon([(256, by + 10), (116, by - 16), (116, by + 104), (256, by + 136), (396, by + 104), (396, by - 16)], fill=c, outline=dark)
    d.line([(256, by + 10), (256, by + 136)], fill=(165, 124, 61, 255), width=8)
    for i in range(4):
        yy = by + 22 + i * 22
        d.line([(144, yy), (236, yy + 14)], fill=(165, 124, 61, 255), width=5)
        d.line([(276, yy + 14), (368, yy)], fill=(165, 124, 61, 255), width=5)
    # ribbon
    d.polygon([(220, by + 128), (200, by + 178), (230, by + 160), (256, by + 184), (256, by + 136)], fill=red)
    d.polygon([(292, by + 128), (312, by + 178), (282, by + 160), (256, by + 184), (256, by + 136)], fill=(151, 62, 52, 255))
    return img.resize((size, size), Image.LANCZOS)
for name, size, mask in (("icon-192.png", 192, False), ("icon-512.png", 512, False), ("icon-maskable-512.png", 512, True), ("apple-touch-icon.png", 180, True)):
    make_icon(size, mask).save(os.path.join(OUT, name))
print("PWA icons generated")
