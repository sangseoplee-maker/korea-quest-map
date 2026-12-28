"""영어 로고 글자 다시 만들기 (이름이 바뀌었을 때).

    npm pack @fontsource/quicksand && tar xzf fontsource-quicksand-*.tgz   # 저장소 밖 폴더에서 (글꼴 Quicksand, OFL)
    python3 -m pip install fonttools brotli
    python3 scripts/logo-word.py "Live Tourist Map" <폴더>/package/files/quicksand-latin-700-normal.woff2

글자를 윤곽선으로 바꿔 세 곳을 고침: resources/logo/logo-en.svg, src/components/app/Logo.tsx, scripts/ad/brand.js(광고).
그림(마크)과 한국어 글자는 그대로.
"""
import pathlib
import re
import sys

from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

ROOT = pathlib.Path(__file__).resolve().parent.parent
SIZE, TRACK, X, Y = 192, -2, 386.9, 199.1  # 마크 오른쪽 60 띄우고, 높이 260의 가운데

word, file = sys.argv[1:3]
font = TTFont(file)
cmap, glyphs, k = font.getBestCmap(), font.getGlyphSet(), SIZE / font["head"].unitsPerEm
num = lambda v: ("%.1f" % v).rstrip("0").rstrip(".")
d, x = "", X
for ch in word:
    pen, g = SVGPathPen(glyphs, ntos=num), glyphs[cmap[ord(ch)]]
    g.draw(TransformPen(pen, (k, 0, 0, -k, x, Y)))
    d += pen.getCommands()
    x += g.width * k + TRACK
w = f"{x - TRACK:.1f}"


def swap(path, *pairs):
    p = ROOT / path
    s = p.read_text()
    for pat, new in pairs:
        s, n = re.subn(pat, lambda m: new(m) if callable(new) else new, s, count=1, flags=re.S)
        assert n == 1, (path, pat)
    p.write_text(s)


swap("resources/logo/logo-en.svg", (r'viewBox="0 0 [\d.]+ 260\.0"', f'viewBox="0 0 {w} 260.0"'), (r'(</g><path d=")[^"]+', lambda m: m[1] + d))
swap("src/components/app/Logo.tsx", (r'(\ben: \{\s*vb: ")[^"]+(",\s*d:\s*")[^"]+', lambda m: f"{m[1]}0 0 {w} 260.0{m[2]}{d}"))
swap("scripts/ad/brand.js", (r'("en": \[")[^"]+(", ")[^"]+', lambda m: f"{m[1]}{w}{m[2]}{d}"))
print(word, "너비", w)
