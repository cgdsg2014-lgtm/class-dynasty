"""从站立角色 sheet（当前为 v9 角色）生成「坐姿」sheet（只保留头+躯干，隐藏腿）。

输入：public/assets/art/chars/<id>.png（384×512：4 方向 × 4 帧，单帧 96×128）
输出：public/assets/art/chars/sit-<id>.png（384×352：4 方向 × 4 帧，单帧 96×88）

坐姿帧 = 站立帧顶部 88px（头+躯干）。游戏里把它放在椅子处，
下缘对齐椅面，depth 高于椅子，因此角色画在椅子之上；不需要额外的桌面遮挡层。
方向行/帧列含义与原 sheet 完全相同（行：下/左/右/上）。
"""
from PIL import Image
import os

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
CHARS = os.path.join(ROOT, 'public', 'assets', 'art', 'chars')
IDS = ['player', 'npc-a', 'npc-b', 'npc-c']
SRC_W, SRC_H = 384, 512
FRAME_W, FRAME_H = 96, 128
SIT_H = 88


def main() -> None:
    for char_id in IDS:
        src_path = os.path.join(CHARS, f'{char_id}.png')
        src = Image.open(src_path).convert('RGBA')
        if src.size != (SRC_W, SRC_H):
            raise SystemExit(f'{char_id}: unexpected sheet size {src.size}')
        out = Image.new('RGBA', (384, 4 * SIT_H), (0, 0, 0, 0))
        for row in range(4):
            for col in range(4):
                frame = src.crop((col * FRAME_W, row * FRAME_H, col * FRAME_W + FRAME_W, row * FRAME_H + SIT_H))
                out.paste(frame, (col * FRAME_W, row * SIT_H))
        out_path = os.path.join(CHARS, f'sit-{char_id}.png')
        out.save(out_path)
        print('sit sheet', out_path, out.size)


if __name__ == '__main__':
    main()
