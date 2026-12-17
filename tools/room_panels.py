"""IN8과 IN1에서 창과 벽 장식을 잘라 내고 창호지에만 빛이 비치도록 마스크를 만든다."""
from pathlib import Path
from PIL import Image, ImageChops

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'assets/hd2d/preview'
SHEETS = {
    'IN8': ['lattice', 'blind', 'moon', 'doors', 'wide', 'awning'],
    'IN1': ['disc', 'plaque', 'landscape', 'ink', 'couplets', 'display'],
}

for key, names in SHEETS.items():
    with Image.open(ROOT / 'art-src/chatgpt' / (key + '.png')) as source:
        if source.size != (1344, 896):
            raise ValueError(key)
        sheet = source.convert('RGB').resize((336, 224), Image.Resampling.NEAREST)
    for i, name in enumerate(names):
        x, y = 112 * (i % 3), 112 * (i // 3)
        tile = sheet.crop((x, y, x+112, y+112))
        bg = Image.new('RGB', tile.size, '#0000ff')
        alpha = ImageChops.difference(tile, bg).convert('L').point(lambda v: 255 if v else 0)
        tile.putalpha(alpha)
        tile = tile.crop(alpha.getbbox())
        tile.save(OUT / f'in_{name}.webp', lossless=True)
        if key == 'IN8':
            mask = Image.new('L', tile.size)
            pixels = (tile.getpixel((x, y)) for y in range(tile.height) for x in range(tile.width))
            mask.putdata([255 if pixel == (245, 219, 156, 255) else 0 for pixel in pixels])
            if not mask.getbbox():
                raise ValueError(f'{name} 창호지 누락')
            mask.save(OUT / f'in_{name}_light.webp', lossless=True)
