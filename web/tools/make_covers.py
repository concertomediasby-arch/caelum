"""Build the link-preview covers (Open Graph images) shown when a page is shared.

One 1200x630 JPEG per page in web/img/og/. The copper words, emblem and logo are
the brand PNG/WebP files pasted as they are (never redrawn); only the small
captions are set in Jost. Stars are seeded so re-runs give the same images.

    python3 web/tools/make_covers.py
"""
import os
import random

from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
WEB = os.path.dirname(HERE)
IMG = os.path.join(WEB, 'img')
OUT = os.path.join(IMG, 'og')
FONT = os.path.join(WEB, '..', 'motion', 'assets', 'fonts', 'Jost-VariableFont_wght.ttf')
W, H = 1200, 630

COPPER = (247, 199, 162)
INK = (236, 242, 252)
MUTE = (176, 192, 220)

# sky per series: top and bottom colour, whether stars show, and an optional dawn glow
SERIES = {
    'astrum': dict(name='Astrum', mean='Star', n=1, sky=((13, 34, 68), (43, 104, 173)), stars=70),
    'aurora': dict(name='Aurora', mean='Dawn, morning light', n=2, sky=((29, 63, 117), (122, 116, 145)), stars=0, dawn=True),
    'nox': dict(name='Nox', mean='Night', n=3, sky=((29, 63, 117), (8, 26, 58)), stars=160),
    'umbra': dict(name='Umbra', mean='The core shadow', n=4, sky=((8, 26, 58), (0, 0, 0)), stars=200),
}
BRAND = {
    'index': 'The sky, in four amplifier series',
    'about': 'The sky, in four amplifier series',
    'distribution': 'Official distributors',
    'contact': 'Contact CAELUM',
}


def font(size, weight=300):
    f = ImageFont.truetype(FONT, size)
    try:
        f.set_variation_by_axes([weight])
    except Exception:
        pass
    return f


def gradient(top, bottom):
    im = Image.new('RGB', (W, H))
    px = im.load()
    for y in range(H):
        t = y / (H - 1)
        c = tuple(round(top[i] + (bottom[i] - top[i]) * t) for i in range(3))
        for x in range(W):
            px[x, y] = c
    return im


def stars(im, count, seed):
    rnd = random.Random(seed)
    layer = Image.new('RGBA', im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    for _ in range(count):
        x, y = rnd.uniform(0, W), rnd.uniform(0, H * 0.85)
        r = rnd.choice([0.6, 0.8, 1, 1, 1.3, 1.7])
        a = rnd.randint(90, 230)
        d.ellipse((x - r, y - r, x + r, y + r), fill=(255, 255, 255, a))
    im.paste(layer, (0, 0), layer)


def glow(im, box, color, blur):
    layer = Image.new('RGBA', im.size, (0, 0, 0, 0))
    ImageDraw.Draw(layer).ellipse(box, fill=color)
    layer = layer.filter(ImageFilter.GaussianBlur(blur))
    im.paste(layer, (0, 0), layer)


def paste_fit(im, path, width, xy, shadow=False):
    src = Image.open(path).convert('RGBA')
    src = src.resize((width, round(src.height * width / src.width)), Image.LANCZOS)
    if shadow:
        sh = Image.new('RGBA', src.size, (0, 0, 0, 0))
        sh.putalpha(src.getchannel('A').point(lambda a: a * 0.6))
        sh = sh.filter(ImageFilter.GaussianBlur(18))
        im.paste(sh, (xy[0], xy[1] + 26), sh)
    im.paste(src, xy, src)
    return src.size


def save(im, name):
    os.makedirs(OUT, exist_ok=True)
    im.save(os.path.join(OUT, name + '.jpg'), 'JPEG', quality=86, optimize=True, progressive=True)


def series_cover(k, s):
    im = gradient(*s['sky'])
    if s.get('dawn'):
        glow(im, (200, 520, 1000, 760), (255, 205, 150, 200), 60)
    if s['stars']:
        stars(im, s['stars'], seed=k)
    d = ImageDraw.Draw(im)
    if k == 'astrum':
        glow(im, (1090, 46, 1122, 78), (255, 255, 255, 235), 6)
        w, h = paste_fit(im, os.path.join(IMG, 'word-astrum.webp'), 540, (52, 180))
        d.text((92, 300), s['mean'], font=font(64), fill=INK)
        d.text((94, 390), '4-channel Class AB amplifier', font=font(30), fill=MUTE)
        d.text((94, 432), '100 W × 4 at 4 Ω', font=font(30), fill=MUTE)
        paste_fit(im, os.path.join(IMG, 'astrum-side-left.webp'), 500, (670, 170), shadow=True)
    else:
        paste_fit(im, os.path.join(IMG, f'word-{k}.webp'), 760, ((W - 760) // 2, 170))
        mean = s['mean']
        f = font(56)
        tw = d.textlength(mean, font=f)
        d.text(((W - tw) / 2, 330), mean, font=f, fill=INK)
    cap = f'CAELUM · Series {s["n"]} of 4'
    f = font(26, 400)
    x = 94 if k == 'astrum' else (W - d.textlength(cap, font=f)) / 2
    d.text((x, 540), cap, font=f, fill=COPPER)
    save(im, k)


def brand_cover(name, line):
    im = gradient((3, 10, 28), (18, 52, 100))
    stars(im, 150, seed=name)
    glow(im, (360, 60, 840, 460), (247, 199, 162, 40), 90)
    paste_fit(im, os.path.join(IMG, 'logo.webp'), 700, (250, 120))
    d = ImageDraw.Draw(im)
    f = font(40)
    tw = d.textlength(line, font=f)
    d.text(((W - tw) / 2, 500), line, font=f, fill=INK)
    save(im, name)


if __name__ == '__main__':
    for k, s in SERIES.items():
        series_cover(k, s)
    for name, line in BRAND.items():
        brand_cover(name, line)
    for f in sorted(os.listdir(OUT)):
        print(f, os.path.getsize(os.path.join(OUT, f)) // 1024, 'KB')
