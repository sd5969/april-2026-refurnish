"""Fetch hero images for every couch in src/data/couches.ts.

Strategy:
1. For each couch, query Bing Images for "crateandbarrel <name> <sku>" — Bing's
   indexed result pages include cb.scene7.com asset URLs (Akamai blocks direct
   CB scraping, but Bing's cached index is unrestricted).
2. Pick the best candidate, preferring `_3D` hero renders, then color variants,
   then `_Dim` dimensional shots.
3. Upgrade to a high-res render (?wid=600) and download to
   public/couch-images/{id}.jpg.
4. Rewrite src/data/couches.ts so each entry's `imageUrl` points at the
   local file (`/couch-images/{id}.jpg`).

Run:
    /Users/sdutta406/Library/CloudStorage/OneDrive-PwC/Agentspace/.venv/bin/python \
        scripts/fetch_couch_images.py

Re-runnable: skips images already on disk unless --force is given.
"""

from __future__ import annotations

import argparse
import re
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA_FILE = ROOT / "src" / "data" / "couches.ts"
IMAGES_DIR = ROOT / "public" / "couch-images"
USER_AGENT = (
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 "
    "(KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"
)

ENTRY_RE = re.compile(
    r"\{\s*id:\s*'(?P<id>[^']+)'.*?name:\s*'(?P<name>[^']+)'.*?productUrl:\s*'(?P<url>[^']+)'.*?\},",
    re.DOTALL,
)
SCENE7_RE = re.compile(r"cb\.scene7\.com/is/image/Crate/([A-Za-z0-9_-]+)")
SKIP_PATTERNS = re.compile(r"^(cb_d|item_\d|hp_|plp_|categ)", re.IGNORECASE)


def parse_entries(src: str) -> list[tuple[str, str, str]]:
    return [
        (m.group("id"), m.group("name"), m.group("url"))
        for m in ENTRY_RE.finditer(src)
    ]


def rank(asset: str) -> int:
    """Lower is better."""
    a = asset.lower()
    if SKIP_PATTERNS.match(a):
        return 100
    score = 50
    if "_3d" in a:
        score -= 30
    if any(k in a for k in ("sossf24", "sosss24", "sosss25", "sosss26", "sof24", "sos24")):
        score -= 15
    if "_dim" in a:
        score -= 5
    if "3qss" in a or "bkss" in a:
        score += 5
    if "swatch" in a or "fbrc" in a:
        score += 30
    return score


def find_image(name: str, sku: str) -> str | None:
    clean = re.sub(r"['\"]", "", name)
    clean = re.sub(
        r"\b(2-Piece|Sectional|Sofa|Lounge|with|Sleeper|Chaise|Storage|Reversible)\b",
        " ",
        clean,
        flags=re.I,
    )
    clean = re.sub(r"\s+", " ", clean).strip()
    queries = [
        f"crateandbarrel {name} {sku}",
        f"site:crateandbarrel.com {sku}",
        f"crateandbarrel {clean} {sku}",
    ]
    for q in queries:
        url = f"https://www.bing.com/images/search?q={urllib.parse.quote(q)}&form=HDRSC2"
        try:
            req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
            html = urllib.request.urlopen(req, timeout=15).read().decode("utf-8", "ignore")
        except Exception as e:  # noqa: BLE001
            print(f"  bing fetch failed: {e}")
            continue
        assets = list(dict.fromkeys(SCENE7_RE.findall(html)))
        ranked = sorted(assets, key=rank)
        ranked = [a for a in ranked if rank(a) < 100]
        if ranked:
            return f"https://cb.scene7.com/is/image/Crate/{ranked[0]}"
    return None


def download(url: str, dest: Path) -> bool:
    try:
        req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
        with urllib.request.urlopen(req, timeout=20) as r:
            data = r.read()
        if len(data) < 5_000:
            print(f"  small ({len(data)}b) → likely placeholder, skipped")
            return False
        dest.write_bytes(data)
        print(f"  saved {dest.name} ({len(data) // 1024}kb)")
        return True
    except Exception as e:  # noqa: BLE001
        print(f"  download failed: {e}")
        return False


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--force", action="store_true")
    ap.add_argument("--limit", type=int, default=0)
    ap.add_argument("--no-rewrite", action="store_true")
    ap.add_argument("--only", help="comma-separated SKUs to process")
    args = ap.parse_args()

    src = DATA_FILE.read_text()
    entries = parse_entries(src)
    if args.only:
        wanted = set(args.only.split(","))
        entries = [e for e in entries if e[0] in wanted]
    if args.limit:
        entries = entries[: args.limit]
    print(f"Processing {len(entries)} entries.")

    IMAGES_DIR.mkdir(parents=True, exist_ok=True)
    results: dict[str, str] = {}

    for i, (sku, name, _url) in enumerate(entries, 1):
        dest = IMAGES_DIR / f"{sku}.jpg"
        print(f"[{i}/{len(entries)}] {sku} — {name[:60]}")
        if dest.exists() and not args.force:
            print("  exists, skip")
            results[sku] = f"/couch-images/{sku}.jpg"
            continue
        asset = find_image(name, sku)
        if not asset:
            print("  no candidate image found")
            continue
        hires = f"{asset}?wid=600&fmt=jpeg&qlt=85"
        print(f"  -> {asset.rsplit('/', 1)[-1]}")
        if download(hires, dest):
            results[sku] = f"/couch-images/{sku}.jpg"
        time.sleep(0.6)

    if args.no_rewrite or not results:
        print(f"\nDone. {len(results)} downloaded. couches.ts not modified.")
        return 0

    new_src = src
    patched = 0
    for sku, local in results.items():
        pattern = re.compile(
            r"(\{\s*id:\s*'" + re.escape(sku) + r"'.*?imageUrl:\s*')[^']*(',)",
            re.DOTALL,
        )
        new_src, n = pattern.subn(rf"\g<1>{local}\g<2>", new_src, count=1)
        patched += n
    DATA_FILE.write_text(new_src)
    print(f"\nDone. {len(results)} downloaded, {patched} patched in {DATA_FILE.name}.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
