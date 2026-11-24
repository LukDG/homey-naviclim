#!/usr/bin/env python3
"""Turns YOUR OWN photos into the store images Homey asks for.

  python3 scripts/prepare-images.py --app living-room.jpg --device naviclim.jpg

--app     a lively photo of your air conditioner in a room (any size, landscape works best).
          Written as 250x175, 500x350 and 1000x700 (centre-cropped, nothing is stretched).
--device  a photo of the Naviclim interface (or the indoor unit). A PNG that already has a transparent
          background is used as is; otherwise a plain (white/light) background is removed automatically.
          Written as 75x75, 500x500 and 1000x1000, transparent, with some margin around the device.
--root    app folder to write to (default: the folder above this script).

Needs Pillow and numpy:  pip install pillow numpy
Tip: for a clean cut-out of a busy photo, use "Remove background" in Windows Paint / Photos, or Photopea / remove.bg,
save as PNG and pass that file as --device.
"""
import argparse, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageOps

APP_SIZES = {'small': (250, 175), 'large': (500, 350), 'xlarge': (1000, 700)}
DRIVER_SIZES = {'small': 75, 'large': 500, 'xlarge': 1000}


def cover(img, size):
    """Scale so the image covers the target and crop the centre (no stretching)."""
    return ImageOps.fit(img.convert('RGB'), size, Image.LANCZOS, centering=(0.5, 0.5))


def remove_plain_background(img, tolerance=30):
    """Flood-fill from the four corners over pixels that look like the corner colour and make them transparent."""
    rgb = img.convert('RGB')
    marker = (255, 0, 255)
    work = rgb.copy()
    w, h = work.size
    for corner in [(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)]:
        ImageDraw.floodfill(work, corner, marker, thresh=tolerance)
    arr = np.array(work)
    is_bg = (arr[:, :, 0] == 255) & (arr[:, :, 1] == 0) & (arr[:, :, 2] == 255)
    alpha = Image.fromarray(np.where(is_bg, 0, 255).astype('uint8'), 'L')
    alpha = alpha.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.2))   # trim halo, soften edge
    out = rgb.convert('RGBA')
    out.putalpha(alpha)
    return out


def square_with_margin(img, size, margin=0.07):
    """Crop to the visible part, centre it on a transparent square with a margin, resize."""
    bbox = img.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox()
    if bbox:
        img = img.crop(bbox)
    side = int(max(img.size) / (1 - 2 * margin))
    canvas = Image.new('RGBA', (side, side), (0, 0, 0, 0))
    canvas.paste(img, ((side - img.width) // 2, (side - img.height) // 2), img)
    return canvas.resize((size, size), Image.LANCZOS)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--app'); ap.add_argument('--device')
    ap.add_argument('--root', default=os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
    a = ap.parse_args()
    if not a.app and not a.device:
        ap.print_help(); sys.exit(1)

    if a.app:
        photo = ImageOps.exif_transpose(Image.open(a.app))
        if photo.width < 1000 or photo.height < 700:
            print(f'WARNING: {a.app} is only {photo.width}x{photo.height}; the xlarge image (1000x700) will look soft.')
        for name, size in APP_SIZES.items():
            path = os.path.join(a.root, 'assets', 'images', name + '.png')
            os.makedirs(os.path.dirname(path), exist_ok=True)
            cover(photo, size).save(path, optimize=True)
        print('app images written (250x175, 500x350, 1000x700)')

    if a.device:
        photo = ImageOps.exif_transpose(Image.open(a.device))
        has_alpha = photo.mode in ('RGBA', 'LA') and photo.getchannel('A').getextrema()[0] < 250
        cut = photo.convert('RGBA') if has_alpha else remove_plain_background(photo)
        print('driver image: used the transparent background of your file' if has_alpha else
              'driver image: removed the plain background automatically - CHECK the result, use a manual cut-out if the edges look rough')
        for name, px in DRIVER_SIZES.items():
            path = os.path.join(a.root, 'drivers', 'naviclim-ac', 'assets', 'images', name + '.png')
            os.makedirs(os.path.dirname(path), exist_ok=True)
            square_with_margin(cut, px).save(path, optimize=True)
        print('driver images written (75x75, 500x500, 1000x1000, transparent)')


if __name__ == '__main__':
    main()
