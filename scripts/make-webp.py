"""Create responsive WebP copies of public artwork images.

Run: python3 scripts/make-webp.py  (requires Pillow). GitHub runs it on every publish, so the copies
are not tracked; it keeps them between publishes in its cache. An original's copies are remade only when
its content (or the settings below) changed; copies of images no longer used are deleted.
Output: assets/artworks/web/<name>-<width>.webp plus manifest.json and sizes.json, read by scripts/render.mjs.
"""
import hashlib, json, pathlib
from PIL import Image, ImageOps

WIDTHS = (800, 1200, 1600)
root = pathlib.Path(__file__).resolve().parent.parent
out = root / 'assets/artworks/web'
out.mkdir(parents=True, exist_ok=True)
manifest = {}
sizes = {}  # original pixel size of each image, for the proportional boxes under artworks
# What each original's copies were made from: its content and these settings.
RECIPE = f'{WIDTHS} webp q82 m6'
made_from = out / 'sources.json'
known = json.loads(made_from.read_text()) if made_from.exists() else {}
sources = {}
works = json.loads((root / 'src/works.json').read_text())
works.append(json.loads((root / 'src/home.json').read_text()))  # home page image
images = [image for work in works for image in [work.get('image'), *work.get('more', [])] if image]  # "more": further photos of a work
for image in images:
    source = root / image.removeprefix('./')
    stamp = hashlib.sha256(RECIPE.encode() + source.read_bytes()).hexdigest()
    entry = known.get(image)
    if entry and entry['stamp'] == stamp and all((root / file.removeprefix('./')).exists() for file, _ in entry['copies']):
        manifest[image], sizes[image], sources[image] = entry['copies'], entry['size'], entry
        continue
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
            copy = picture if picture.width <= width else picture.resize((width, round(picture.height * width / picture.width)), Image.LANCZOS)
            copy.save(target, 'WEBP', quality=82, method=6, icc_profile=icc)
            print(target.relative_to(root))
        sources[image] = {'stamp': stamp, 'size': sizes[image], 'copies': manifest[image]}
used = {pathlib.PurePosixPath(file).name for copies in manifest.values() for file, _ in copies}
for stale in out.glob('*.webp'):
    if stale.name not in used:
        stale.unlink()
made_from.write_text(json.dumps(sources, indent=1) + '\n')
(out / 'manifest.json').write_text(json.dumps(manifest, indent=1) + '\n')
(out / 'sizes.json').write_text(json.dumps(sizes, indent=1) + '\n')
