"""Create responsive WebP copies of public artwork images.

Run: python3 scripts/make-webp.py  (requires Pillow). GitHub runs it on every publish, so the copies
are not tracked; locally a copy is remade when its original is newer.
Output: assets/artworks/web/<name>-<width>.webp plus manifest.json and sizes.json, read by scripts/render.mjs.
"""
import json, pathlib
from PIL import Image, ImageOps

WIDTHS = (800, 1200, 1600)
root = pathlib.Path(__file__).resolve().parent.parent
out = root / 'assets/artworks/web'
out.mkdir(parents=True, exist_ok=True)
manifest = {}
sizes = {}  # original pixel size of each image, for the proportional boxes under artworks
works = json.loads((root / 'src/works.json').read_text())
works.append(json.loads((root / 'src/home.json').read_text()))  # home page image
images = [image for work in works for image in [work.get('image'), *work.get('more', [])] if image]  # "more": further photos of a work
for image in images:
    source = root / image.removeprefix('./')
    with Image.open(source) as original:
        icc = original.info.get('icc_profile')
        picture = ImageOps.exif_transpose(original)
        if picture.mode not in ('RGB', 'RGBA'):
            picture = picture.convert('RGBA' if 'A' in picture.getbands() else 'RGB')
        sizes[image] = [picture.width, picture.height]
        widths = sorted({min(width, picture.width) for width in WIDTHS})
        manifest[image] = [[f'./{out.relative_to(root).as_posix()}/{source.stem}-{width}.webp', width] for width in widths]
        for width in widths:
            target = out / f'{source.stem}-{width}.webp'
            if target.exists() and target.stat().st_mtime >= source.stat().st_mtime:
                continue
            copy = picture if picture.width <= width else picture.resize((width, round(picture.height * width / picture.width)), Image.LANCZOS)
            copy.save(target, 'WEBP', quality=82, method=6, icc_profile=icc)
            print(target.relative_to(root))
(out / 'manifest.json').write_text(json.dumps(manifest, indent=1) + '\n')
(out / 'sizes.json').write_text(json.dumps(sizes, indent=1) + '\n')
