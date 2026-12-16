# 블렌더 모형에 입히는 무늬(pm_*.webp)를 만든다. 모형에는 재질 이름만 있고, 게임(js/hd2d/palette.js)이 그 이름에 이 무늬를 입힌다.
# WL1은 벽, WL2는 아랫단과 들보, WL3는 목재와 창호지다. 파란 칸막이를 빼고 4픽셀을 한 점으로 읽는다.
# pm_plank와 pm_bark는 기존 널 지붕 그림에서 얻는다.
# 도트 굵기는 다른 그림과 같다(평면도 한 점에 3.2점. 방 안에서는 게임이 2.2점으로 굵게 입힌다).
#   fl_scale, fl_dark, fl_pine, fl_brick, fl_mat, fl_slab : 방 바닥 여섯(받은 그림 FL1.png. 맨 아래 대목)
# 쓰는 법: python3 tools/wall_in.py
import os
import numpy as np
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'art-src', 'chatgpt'); PV = os.path.join(ROOT, 'assets', 'hd2d', 'preview')
DOT = 48 / 15

def load(n): return np.asarray(Image.open(os.path.join(PV, n + '.webp')).convert('RGB')).astype(np.float32)
def tone(a, mul=(1, 1, 1), sat=1.0):
    l = (a * (.299, .587, .114)).sum(axis=2, keepdims=True); return (l + (a - l) * sat) * np.array(mul, dtype=np.float32)
def save(arr, name):
    a8 = np.clip(arr, 0, 255).astype(np.uint8); p = os.path.join(PV, name + '.webp'); Image.fromarray(a8).save(p, lossless=True)
    print(os.path.relpath(p, ROOT), a8.shape[1], 'x', a8.shape[0], '→ 평면도', round(a8.shape[1] / DOT, 1), 'x', round(a8.shape[0] / DOT, 1))

wd = load('r_plank')
save(tone(wd, (.95, .76, .55), .5), 'pm_plank')
save(tone(wd, (.52, .44, .38), .5), 'pm_bark')

def import_sheet(code, columns, width, height, names):
    with Image.open(os.path.join(SRC, code + '.png')) as im:
        rows = len(names) // columns
        size = ((columns * (width + 1) - 1) * 4, (rows * (height + 1) - 1) * 4)
        if im.size != size:
            raise ValueError(f'{code}: expected {size}, got {im.size}')
        pixels = np.asarray(im.convert('RGB'))[2::4, 2::4]
    for i, name in enumerate(names):
        x = (i % columns) * (width + 1)
        y = (i // columns) * (height + 1)
        tile = pixels[y:y+height, x:x+width]
        if np.any(np.all(tile == (0, 0, 255), axis=2)):
            raise ValueError(f'{code}: blue separator in {name}')
        save(tile, 'pm_' + name)

import_sheet('WL1', 3, 64, 64, ['plaster', 'plaster_white', 'wallplank', 'brick', 'earth', 'stone_dark'])
import_sheet('WL2', 1, 128, 16, ['base_rough', 'stone', 'base_plank', 'beam_dark', 'beam_red', 'beam_paint'])
import_sheet('WL3', 3, 64, 64, ['wood_dark', 'wood_red', 'wood_pine', 'wood_black', 'bamboo', 'paper'])

# FL1.png(방 바닥 여섯, 2026-11-20에 받음): 비늘 돌바닥, 짙은 마루, 빛바랜 소나무 마루, 잿빛 전돌, 돗자리, 짙은 판석 → fl_scale, fl_dark, fl_pine, fl_brick, fl_mat, fl_slab
# 그림은 도트 한 점이 4px이고 한 칸이 128×128점이다(512px. 칸 둘레의 반 점은 파란 줄에 덮여 있다). 점마다 파랗지 않은 픽셀 하나를 골라 128×128로 줄인다.
# 게임은 이 바닥을 평면도 한 점에 3.2점으로 깐다(js/hd2d.js FLDOT): 비늘 하나가 사람 키의 4분의 1쯤, 널 하나의 폭이 5분의 1쯤이 된다(기준 그림과 ChatGPT가 보낸 배치 그림의 굵기)
fl = os.path.join(SRC, 'FL1.png')
if os.path.exists(fl):
    a = np.asarray(Image.open(fl).convert('RGB')).astype(np.float32)
    for i, name in enumerate(('fl_scale', 'fl_dark', 'fl_pine', 'fl_brick', 'fl_mat', 'fl_slab')):
        cx, cy = (i % 3) * 512, (i // 3) * 512; out = np.zeros((128, 128, 3), np.float32)
        for y in range(128):
            for x in range(128): out[y, x] = a[cy + y * 4 + (2 if y < 127 else 1), cx + x * 4 + (2 if x < 127 else 1)]
        save(out, name)
