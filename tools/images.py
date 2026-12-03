"""Make responsive WebP sets for photo slots and record them in src/images.json.

    python3 tools/images.py <mapping.json> <source_dir> [<source_dir> ...]

mapping.json maps slot names to source files, optionally with a crop point:
    {"hero-1": "IMG_2041.jpg", "haldi-2": {"file": "haldi.jpg", "pos": "50% 30%", "alt": "..."}}
Slots that don't exist yet in src/images.json are created.
Outputs go to assets/img/<slot>-<width>.webp. Run `node build.mjs` afterwards.
"""
import json
import sys
from pathlib import Path

from PIL import Image, ImageOps

WIDTHS = (480, 960, 1600, 2400)
QUALITY = 78
ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "img"
MANIFEST = ROOT / "src" / "images.json"


def find(name, dirs):
    for d in dirs:
        p = Path(d) / name
        if p.exists():
            return p
    raise SystemExit(f"Source not found: {name}")


def main(mapping_path, dirs):
    mapping = json.loads(Path(mapping_path).read_text())
    images = json.loads(MANIFEST.read_text())
    OUT.mkdir(parents=True, exist_ok=True)
    for slot, spec in mapping.items():
        if isinstance(spec, str):
            spec = {"file": spec}
        entry = images.setdefault(slot, {})
        for old in OUT.glob(f"{slot}-*.webp"):
            old.unlink()
        im = ImageOps.exif_transpose(Image.open(find(spec["file"], dirs))).convert("RGB")
        w, h = im.size
        widths = sorted({x for x in WIDTHS if x < w} | {min(w, WIDTHS[-1])})
        srcset = {}
        for tw in widths:
            out = OUT / f"{slot}-{tw}.webp"
            im.resize((tw, round(h * tw / w)), Image.LANCZOS).save(out, "WEBP", quality=QUALITY, method=6)
            srcset[str(tw)] = f"assets/img/{out.name}"
        tone = im.resize((1, 1), Image.LANCZOS).getpixel((0, 0))
        entry.update({"w": w, "h": h, "tone": "#%02x%02x%02x" % tone, "src": srcset, "source": spec["file"]})
        for k in ("pos", "alt", "cat"):
            if k in spec:
                entry[k] = spec[k]
    MANIFEST.write_text(json.dumps(images, indent=2, ensure_ascii=False) + "\n")
    print(f"{len(mapping)} slots -> {OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2:])
