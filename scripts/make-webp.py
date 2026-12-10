"""Create responsive WebP copies of public artwork images.

Run: python3 scripts/make-webp.py  (requires Pillow). Existing copies are kept.
Output: assets/artworks/web/<name>-<width>.webp plus manifest.json, and <name>-thumb.webp
plus thumbs.json for the thumbnail strip; both JSON files are read by scripts/render.mjs.
"""
import json, pathlib
from PIL import Image, ImageOps

WIDTHS = (800, 1200, 1600)
THUMB_HEIGHT = 128  # thumbnail strip under each artwork (shown at 56px, sharp on 2x screens)
root = pathlib.Path(__file__).resolve().parent.parent
out = root / 'assets/artworks/web'
out.mkdir(parents=True, exist_ok=True)
manifest = {}
thumbs = {}
works = json.loads((root / 'src/works.json').read_text())
works.append(json.loads((root / 'src/home.json').read_text()))  # home page image
for work in works:
    image = work.get('image')
    if not image:
        continue
    source = root / image.removeprefix('./')
    with Image.open(source) as original:
        icc = original.info.get('icc_profile')
        picture = ImageOps.exif_transpose(original)
        if picture.mode not in ('RGB', 'RGBA'):
            picture = picture.convert('RGBA' if 'A' in picture.getbands() else 'RGB')
        widths = sorted({min(width, picture.width) for width in WIDTHS})
        manifest[image] = [[f'./{out.relative_to(root).as_posix()}/{source.stem}-{width}.webp', width] for width in widths]
        for width in widths:
            target = out / f'{source.stem}-{width}.webp'
            if target.exists():
                continue
            copy = picture if picture.width <= width else picture.resize((width, round(picture.height * width / picture.width)), Image.LANCZOS)
            copy.save(target, 'WEBP', quality=82, method=6, icc_profile=icc)
            print(target.relative_to(root))
        if work.get('category'):
            height = min(THUMB_HEIGHT, picture.height)
            size = (round(picture.width * height / picture.height), height)
            target = out / f'{source.stem}-thumb.webp'
            thumbs[image] = [f'./{out.relative_to(root).as_posix()}/{target.name}', *size]
            if not target.exists():
                picture.resize(size, Image.LANCZOS).save(target, 'WEBP', quality=80, method=6, icc_profile=icc)
                print(target.relative_to(root))
(out / 'manifest.json').write_text(json.dumps(manifest, indent=1) + '\n')
(out / 'thumbs.json').write_text(json.dumps(thumbs, indent=1) + '\n')
