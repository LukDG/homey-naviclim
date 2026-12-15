"""Draws the widget previews (1024x1024, transparent, simple shapes, no text, no screenshot)."""
import sys
from PIL import Image, ImageDraw, ImageFilter

S = 2  # supersampling
W = 1024 * S

THEMES = {
    'light': dict(card=(255, 255, 255), soft=(222, 227, 234), mid=(176, 184, 196), accent=(47, 128, 237), shadow=(16, 24, 40, 70)),
    'dark':  dict(card=(44, 49, 58), soft=(70, 77, 90), mid=(112, 121, 136), accent=(77, 163, 238), shadow=(0, 0, 0, 150)),
}

def rr(d, box, r, fill):
    x0, y0, x1, y1 = [v * S for v in box]
    d.rounded_rectangle((x0, y0, x1, y1), radius=r * S, fill=fill)

def circle(d, cx, cy, r, fill):
    d.ellipse(((cx - r) * S, (cy - r) * S, (cx + r) * S, (cy + r) * S), fill=fill)

def draw(theme, out):
    c = THEMES[theme]
    img = Image.new('RGBA', (W, W), (0, 0, 0, 0))

    card = (112, 262, 912, 762)
    # soft shadow
    sh = Image.new('RGBA', (W, W), (0, 0, 0, 0))
    sd = ImageDraw.Draw(sh)
    rr(sd, (card[0], card[1] + 18, card[2], card[3] + 18), 56, c['shadow'])
    sh = sh.filter(ImageFilter.GaussianBlur(26 * S))
    img = Image.alpha_composite(img, sh)

    d = ImageDraw.Draw(img)
    rr(d, card, 56, c['card'] + (255,))

    accent, soft, mid = c['accent'] + (255,), c['soft'] + (255,), c['mid'] + (255,)
    # top row: status dot, name bar, status pill
    circle(d, 172, 336, 15, accent)
    rr(d, (208, 322, 508, 350), 14, soft)
    rr(d, (728, 318, 856, 354), 18, accent)
    # middle row: temperature block and stepper
    rr(d, (152, 410, 372, 490), 26, mid)
    circle(d, 652, 450, 34, soft)
    rr(d, (712, 438, 790, 462), 12, mid)
    circle(d, 840, 450, 34, soft)
    # mode chips
    x = 152
    for i in range(5):
        rr(d, (x, 548, x + 114, 596), 24, accent if i == 1 else soft)
        x += 114 + 20
    # fan dots
    for i in range(5):
        circle(d, 175 + i * 66, 672, 22, mid if i == 2 else soft)

    img = img.resize((1024, 1024), Image.LANCZOS)
    img.save(out)

if __name__ == '__main__':
    target = sys.argv[1]
    for t in ('light', 'dark'):
        draw(t, f'{target}/preview-{t}.png')
