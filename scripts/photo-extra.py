#!/usr/bin/env python3
"""자유 이용 사진(위키미디어 공용)을 앱에 넣기: 관광공사에 사진이 없는 곳에만 씀.
  python3 scripts/photo-extra.py <목록.json>
목록 = [{"key": "buyongji", "t": "부용지와 주합루.jpg", "by": "작가", "lic": "CC BY-SA 4.0", "ids": ["buyongji"], "of": {4개 언어, 그 장소가 아닌 것을 찍었을 때만}}]
- 사진을 960px로 받아 public/photos/<key>.webp로 줄이고, 작가·라이선스·쓰는 곳을 src/data/photoExtra.json에 적음
- ids에는 장소 id, area:<지역>, ev:<행사 id>. 넣은 뒤 node scripts/spot-photos.mjs를 돌려 짝을 정리할 것
- 라이선스는 CC0·퍼블릭 도메인·CC BY·CC BY-SA·공공누리 1유형만"""
import hashlib, io, json, os, re, sys, time, urllib.error, urllib.parse, urllib.request
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
DATA = os.path.join(ROOT, "src/data/photoExtra.json")
OK = re.compile(r"^(CC0|Public domain|CC BY(-SA)? [\d.]+( [a-z]{2})?|KOGL Type 1)$")
CACHE = os.environ.get("PHOTO_CACHE", "")


def fetch(title: str) -> bytes:
    name = title.replace(" ", "_")
    h = hashlib.md5(name.encode()).hexdigest()
    keep = os.path.join(CACHE, h + ".jpg") if CACHE else ""
    if keep and os.path.exists(keep):
        return open(keep, "rb").read()
    q = urllib.parse.quote(name)
    url = f"https://upload.wikimedia.org/wikipedia/commons/thumb/{h[0]}/{h[:2]}/{q}/960px-{q}"
    for _ in range(20):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "PhotoFinder/1.0 (one-off lookup script)"}), timeout=40).read()
        except urllib.error.HTTPError as e:
            if e.code != 429:
                raise
            time.sleep(int(e.headers.get("retry-after") or 5) + 1)
    raise SystemExit(f"받지 못함: {title}")


d = json.load(open(DATA, encoding="utf-8"))
os.makedirs(os.path.join(ROOT, "public/photos"), exist_ok=True)
for x in json.load(open(sys.argv[1], encoding="utf-8")):
    if not OK.match(x["lic"]):
        raise SystemExit(f"쓸 수 없는 라이선스: {x['t']} ({x['lic']})")
    im = Image.open(io.BytesIO(fetch(x["t"]))).convert("RGB")
    if "crop" in x:  # [왼쪽, 위, 오른쪽, 아래] 비율
        w, h = im.size
        im = im.crop(tuple(round(v * s) for v, s in zip(x["crop"], (w, h, w, h))))
    im.thumbnail((940, 940), Image.LANCZOS)
    im.save(os.path.join(ROOT, f"public/photos/{x['key']}.webp"), quality=74, method=6)
    d["files"][x["key"]] = {"t": x["t"], "by": x["by"], "lic": x["lic"]}
    for i in x["ids"]:
        d["spots"][i] = x["key"]
        d["of"].pop(i, None)
        if x.get("of"):
            d["of"][i] = x["of"]
    print(x["key"], im.size)
json.dump(d, open(DATA, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
open(DATA, "a").write("\n")
