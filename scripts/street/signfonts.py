#!/usr/bin/env python3
"""길거리 간판 글꼴: 구글 폰트의 공개 글꼴(SIL OFL 1.1)에서 간판에 실제로 쓰는 글자만 남겨 public/street/fonts/*.woff2로.

  pip install fonttools brotli
  python3 scripts/street/signfonts.py <받아 둘 폴더>

글꼴을 더하면 src/components/map/street/signStyle.ts의 표에도 더할 것. 새 가게 이름에 없는 글자가 있으면 기기 글꼴로 나옴 — 가끔 다시 돌리면 됨.
글꼴을 더하거나 빼면 public/street/fonts/OFL.txt의 목록도 고칠 것.
"""
import json, re, subprocess, sys, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SRC = "https://raw.githubusercontent.com/google/fonts/main/ofl/"
# 이름: (파일, 말)
FONTS = {
    "blackhan": ("blackhansans/BlackHanSans-Regular.ttf", "ko"), "dohyeon": ("dohyeon/DoHyeon-Regular.ttf", "ko"),
    "jua": ("jua/Jua-Regular.ttf", "ko"), "bagel": ("bagelfatone/BagelFatOne-Regular.ttf", "ko"),
    "gasoek": ("gasoekone/GasoekOne-Regular.ttf", "ko"), "songmyung": ("songmyung/SongMyung-Regular.ttf", "ko"),
    "gowun": ("gowunbatang/GowunBatang-Bold.ttf", "ko"), "pen": ("nanumpenscript/NanumPenScript-Regular.ttf", "ko"),
    "brush": ("nanumbrushscript/NanumBrushScript-Regular.ttf", "ko"), "dokdo": ("eastseadokdo/EastSeaDokdo-Regular.ttf", "ko"),
    "yeonsung": ("yeonsung/YeonSung-Regular.ttf", "ko"), "gugi": ("gugi/Gugi-Regular.ttf", "ko"),
    "lobster": ("lobster/Lobster-Regular.ttf", "la"), "bebas": ("bebasneue/BebasNeue-Regular.ttf", "la"),
    "abril": ("abrilfatface/AbrilFatface-Regular.ttf", "la"), "pacifico": ("pacifico/Pacifico-Regular.ttf", "la"),
    "righteous": ("righteous/Righteous-Regular.ttf", "la"), "poppins": ("poppins/Poppins-Bold.ttf", "la"),
    "playfair": ("playfairdisplaysc/PlayfairDisplaySC-Bold.ttf", "la"),
    "dela": ("delagothicone/DelaGothicOne-Regular.ttf", "ja"), "yusei": ("yuseimagic/YuseiMagic-Regular.ttf", "ja"),
    "kaisei": ("kaiseidecol/KaiseiDecol-Bold.ttf", "ja"), "reggae": ("reggaeone/ReggaeOne-Regular.ttf", "ja"),
    "kuaile": ("zcoolkuaile/ZCOOLKuaiLe-Regular.ttf", "zh"), "huangyou": ("zcoolqingkehuangyou/ZCOOLQingKeHuangYou-Regular.ttf", "zh"),
    "mashan": ("mashanzheng/MaShanZheng-Regular.ttf", "zh"), "xiaowei": ("zcoolxiaowei/ZCOOLXiaoWei-Regular.ttf", "zh"),
}


def main():
    keep = Path(sys.argv[1]); keep.mkdir(parents=True, exist_ok=True)
    ascii_ = {chr(c) for c in range(0x20, 0x7F)} | set("·&’é°ñöüáà")
    use = {k: {} for k in ("ko", "zh", "ja")}
    for f in (ROOT / "public/signs").glob("*.json"):
        for r in json.loads(f.read_text())["s"]:
            for k, i in (("ko", 0), ("zh", 2), ("ja", 3)):
                for c in r[i]: use[k][c] = use[k].get(c, 0) + 1
    ts = (ROOT / "src/components/map/street/signs.ts").read_text()
    for l in re.findall(r"^(?:  `)?([^|\n`]+)\|([^|\n]+)\|([^|\n]+)\|([^|\n`]+)", ts, re.M):
        for k, i in (("ko", 0), ("zh", 2), ("ja", 3)):
            for c in l[i]: use[k][c] = use[k].get(c, 0) + 9
    rng = {"ko": lambda c: "가" <= c <= "힣", "zh": lambda c: "\u4e00" <= c <= "\u9fff", "ja": lambda c: "\u3040" <= c <= "\u30ff" or "\u4e00" <= c <= "\u9fff"}
    text = {"la": ascii_}
    for k in use:
        text[k] = ascii_ | {c for c, n in use[k].items() if rng[k](c) and n > 1}
        print(k, len(text[k]))
    out = ROOT / "public/street/fonts"; out.mkdir(parents=True, exist_ok=True)
    jobs = []
    for name, (path, lang) in FONTS.items():
        src = keep / Path(path).name
        if not src.exists(): urllib.request.urlretrieve(SRC + path, src)
        jobs.append((name, subprocess.Popen(["pyftsubset", str(src), "--text=" + "".join(sorted(text[lang])), "--flavor=woff2", "--layout-features=", "--no-hinting", "--desubroutinize", f"--output-file={out / (name + '.woff2')}"], stderr=subprocess.DEVNULL)))
        if len(jobs) % 4 == 0:
            for _, p in jobs[-4:]: p.wait()
    for n, p in jobs:
        if p.wait(): print("X", n)
    # OFL의 '예약된 글꼴 이름' 조건: 줄인 파일에는 원래 이름을 쓰지 않음 (만든 사람·저작권 줄은 그대로)
    from fontTools.ttLib import TTFont
    for name in FONTS:
        f = TTFont(out / f"{name}.woff2")
        f["name"].names = [r for r in f["name"].names if r.nameID in (0, 13, 14)]
        for i, v in ((1, f"KQM Sign {name}"), (2, "Regular"), (4, f"KQM Sign {name}"), (6, f"KQMSign-{name}")): f["name"].setName(v, i, 3, 1, 0x409)
        f.save(out / f"{name}.woff2")
    for f in sorted(out.glob("*.woff2")): print(f.stem, f.stat().st_size // 1024, "KB")


main()
