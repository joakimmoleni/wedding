"""Assemble the static site from the project and its published photo release."""

import hashlib
import io
import json
from pathlib import Path
import re
import shutil
import sys
from urllib.request import urlopen
from zipfile import ZipFile


ROOT = Path(__file__).resolve().parent
SITE = ROOT / "_site"
PHOTOS = (
    "https://github.com/joakimmoleni/wedding/releases/download/"
    "webbilder-2026-12-01/moleni-webbilder-2026-12-01.zip"
)
PHOTOS_SHA256 = "1737e8fc2a487d7be410fbfeabe73396dc7f0551272e4dd889d4de9813ac188b"
SITE_FILES = (
    "CNAME", "favicon.svg", "index.html", "inbjudan/index.html", "mosaic.css",
    "skicka/index.html", "skicka/send.css", "skicka/send.js",
    "mosaic.js", "photos.js", "sara-joakim.png", "site.js", "style.css",
)
PHOTO_PATH = re.compile(r"photos/[a-z0-9-]+\.jpg")


def build(archive):
    if hashlib.sha256(archive).hexdigest() != PHOTOS_SHA256:
        raise ValueError("The photo archive does not match the SHA-256 for this revision")

    manifest_source = (ROOT / "photos.js").read_text(encoding="utf-8").strip()
    manifest = json.loads(manifest_source.removeprefix("window.weddingPhotos = ").removesuffix(";"))
    photos = [photo["src"] for photo in manifest]
    if not photos or len(photos) != len(set(photos)) or any(
        not PHOTO_PATH.fullmatch(path) for path in photos
    ):
        raise ValueError("Invalid paths in the photo manifest")

    with ZipFile(io.BytesIO(archive)) as bundle:
        if sorted(bundle.namelist()) != sorted(photos):
            raise ValueError("The photo archive does not match the mosaic manifest")
        expected = set(SITE_FILES).union(photos)
        if SITE.is_symlink():
            raise ValueError(f"{SITE.name} must be a regular directory")
        for existing in SITE.rglob("*"):
            relative = existing.relative_to(SITE).as_posix()
            if existing.is_symlink():
                raise ValueError(f"Unexpected link in {SITE.name}: {relative}")
            if existing.is_file() and relative not in expected:
                if not PHOTO_PATH.fullmatch(relative):
                    raise ValueError(f"Unexpected file in {SITE.name}: {relative}")
                existing.unlink()
        for path in SITE_FILES:
            target = SITE / path
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(ROOT / path, target)
        (SITE / "photos").mkdir(exist_ok=True)
        for path in photos:
            (SITE / path).write_bytes(bundle.read(path))
    print(f"Built {SITE.name} with {len(photos)} photos")


if __name__ == "__main__":
    if len(sys.argv) > 2:
        raise SystemExit("Usage: python3 build.py [photo-archive.zip]")
    if len(sys.argv) == 2:
        build(Path(sys.argv[1]).read_bytes())
    else:
        with urlopen(PHOTOS, timeout=30) as response:
            build(response.read())
