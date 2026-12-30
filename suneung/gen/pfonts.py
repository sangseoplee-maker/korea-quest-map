"""시험지 인쇄(app/js/print*.js)에 쓰는 글꼴 app/vendor/print/*.ttf를 만든다.

PDF에 글자를 심으려면 압축하지 않은 트루타입이 필요해서, 문항에 나오는 글자만 남긴 조각을 따로 둔다.
필요한 것: fonttools, shapely. 쓰는 법: 원본을 한 폴더에 두고 `python3 gen/pfonts.py <폴더>`. 문항에 새 글자가 생기면 다시 만든다(빠진 글자는 print.test.mjs가 잡는다).
원본: 나눔명조(nm.ttf 400, nmx.ttf 800), 나눔고딕(ng4.ttf, ng8.ttf), Noto Serif KR(nsk4.ttf), Hahmlet 600(ham6.ttf),
Gothic A1(ga5.ttf 500, ga8.ttf 800), 도현(dh.ttf), Tinos(tin·tinb·tini.ttf)는 모두 Google Fonts, KaTeX 0.16.21의 ttf는 폴더 안 kx/package/dist/fonts.
"""
import glob
import io
import os
import re
import sys

from fontTools import subset
from fontTools.pens.recordingPen import RecordingPen
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont
from shapely.geometry import Polygon
from shapely.ops import unary_union

HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.path.join(HERE, '..', 'app')
SRC, OUT = sys.argv[1], os.path.join(APP, 'vendor', 'print')
ASCII = {chr(i) for i in range(0x20, 0x7F)}
LATIN = ASCII | {chr(i) for i in range(0xA1, 0x100)} | set('–—―‘’“”•…′″×÷−±≤≥≠→←°²³ΩμπαβγθΔ⁺⁻ⁿ⁰¹⁴⁵⁶⁷⁸⁹₀₁₂₃₄₅₆₇₈₉✕')


def read(files):
    return set(''.join(open(f, encoding='utf-8').read() for f in files))


def cut(name, chars):
    f = TTFont(os.path.join(SRC, name + '.ttf'), recalcTimestamp=False)
    for t in ('GSUB', 'GPOS', 'GDEF', 'kern', 'vhea', 'vmtx', 'VORG', 'BASE', 'STAT', 'DSIG', 'gasp', 'fpgm', 'prep', 'cvt ', 'hdmx', 'VDMX', 'LTSH'):
        if t in f:
            del f[t]
    o = subset.Options()
    o.hinting, o.layout_features, o.name_IDs, o.notdef_outline, o.glyph_names = False, [], [0, 1, 2, 13, 14], True, False
    s = subset.Subsetter(o)
    s.populate(unicodes=[ord(c) for c in chars if ord(c) in f.getBestCmap()])
    s.subset(f)
    return f


def slim(gs, n, by):
    """글자의 획을 양쪽에서 by만큼 깎아 가늘게 한다(문제지 제목의 가는 네모꼴 글씨를 도현으로 흉내 낸다)"""
    rec, loops, cur = RecordingPen(), [], []
    gs[n].draw(rec)
    for op, a in rec.value:
        if op == 'moveTo':
            cur = [a[0]]
        elif op == 'lineTo':
            cur.append(a[0])
        elif op == 'qCurveTo':
            q = list(a)
            if q[-1] is None:  # 모두 굽은 점인 길
                q = q[:-1]
                st = ((q[-1][0] + q[0][0]) / 2, (q[-1][1] + q[0][1]) / 2)
                cur, q = [st], q + [st]
            for i in range(len(q) - 1):
                c, e = q[i], q[i + 1] if i == len(q) - 2 else ((q[i][0] + q[i + 1][0]) / 2, (q[i][1] + q[i + 1][1]) / 2)
                s = cur[-1]
                for k in range(1, 6):
                    t = k / 5
                    cur.append(tuple((1 - t) ** 2 * s[j] + 2 * t * (1 - t) * c[j] + t * t * e[j] for j in (0, 1)))
        elif op == 'closePath' and len(cur) > 2:
            loops.append(cur)
    area = lambda L: sum(x0 * y1 - x1 * y0 for (x0, y0), (x1, y1) in zip(L, L[1:] + L[:1])) / 2
    if not loops:
        return []
    way = area(max(loops, key=lambda L: abs(area(L)))) > 0
    fill = unary_union([Polygon(L).buffer(0) for L in loops if (area(L) > 0) == way])
    hole = unary_union([Polygon(L).buffer(0) for L in loops if (area(L) > 0) != way])
    g = fill.difference(hole).buffer(-by, join_style=2, mitre_limit=3)
    out = []
    for p in getattr(g, 'geoms', [g]):
        if p.is_empty or p.area < 60:
            continue
        for ring, cw in [(p.exterior, True)] + [(r, False) for r in p.interiors]:
            L = [(round(x), round(y)) for x, y in ring.simplify(.6).coords[:-1]]
            if len(L) > 2:
                out.append(L if (area(L) < 0) == cw else L[::-1])
    return out


def rebuild(base, name, chars, extra=(), wide=1.0, family='', thin=0, tall=1.0, swap=''):
    """base에서 chars만 남기고, 없는 글자는 extra 글꼴에서 옮겨 온다. wide는 장평, tall은 키, thin은 획을 깎는 두께, swap은 extra 글꼴의 것을 쓸 글자"""
    f = cut(base, chars - set(swap))
    upm, have = f['head'].unitsPerEm, f.getBestCmap()
    adds = []
    for e in extra:
        miss = {c for c in chars if ord(c) not in have and ord(c) not in {u for u, *_ in adds}}
        g = cut(e, miss)
        k, gs, cm = upm / g['head'].unitsPerEm, g.getGlyphSet(), g.getBestCmap() or {}
        for c in sorted(miss):
            if ord(c) in cm:
                adds.append((ord(c), gs, cm[ord(c)], k))
    order, glyf, hmtx = list(f.getGlyphOrder()), f['glyf'], f['hmtx']
    gs = f.getGlyphSet()
    digit = {have.get(48 + i) for i in range(10)}
    new, adv = {}, {}
    for n in order:
        pen = TTGlyphPen(None)
        kx = wide
        if thin:
            kx = wide * (.84 if n in digit else 1)  # 숫자는 더 홀쭉하다
            for L in slim(gs, n, thin):
                pen.moveTo((round(L[0][0] * kx), round(L[0][1] * tall)))
                for x, y in L[1:]:
                    pen.lineTo((round(x * kx), round(y * tall)))
                pen.closePath()
        else:
            rec = DecomposingRecordingPen(gs)
            gs[n].draw(rec)
            rec.replay(TransformPen(pen, (wide, 0, 0, 1, 0, 0)))
        new[n], adv[n] = pen.glyph(), round(hmtx[n][0] * kx)
    cmap = dict(have)
    for u, g, n, k in adds:
        pen, rec, nn = TTGlyphPen(None), DecomposingRecordingPen(g), f'x{u:04X}'
        g[n].draw(rec)
        rec.replay(TransformPen(pen, (k * wide, 0, 0, k, 0, 0)))
        new[nn], adv[nn] = pen.glyph(), round(g[n].width * k * wide)
        order.append(nn)
        cmap[u] = nn
    f.setGlyphOrder(order)
    glyf.glyphs, glyf.glyphOrder = new, order
    for n in order:
        new[n].recalcBounds(glyf)
        hmtx.metrics[n] = (adv[n], getattr(new[n], 'xMin', 0) if new[n].numberOfContours else 0)
    for t in f['cmap'].tables:
        t.cmap = {u: n for u, n in cmap.items() if t.isUnicode() and (u < 0x10000 or t.format == 12)}
    f['maxp'].numGlyphs = len(order)
    f['name'].names = [r for r in f['name'].names if r.nameID in (0, 13, 14)]
    for i, v in ((1, family), (2, 'Regular'), (4, family), (6, family.replace(' ', ''))):
        f['name'].setName(v, i, 3, 1, 0x409)
    f['post'].formatType = 3.0
    path = os.path.join(OUT, name + '.ttf')
    b = io.BytesIO()
    f.save(b)
    open(path, 'wb').write(b.getvalue())
    gone = sorted(c for c in chars if ord(c) not in cmap and ord(c) > 32 and c not in '\u2060\u00a0')
    print(name, len(order), os.path.getsize(path), '없는 글자:', ''.join(gone)[:60])


data = read(glob.glob(APP + '/data/*.json')) | LATIN
ui = read(glob.glob(APP + '/js/print*.js')) - {'∼'}  # 물결표는 수식 글꼴로 적는다
# 굵게 나오는 자리: <b>, 표의 머리, 표 제목, 지문 속 (가)·(나)
bold = set()
for t in glob.glob(APP + '/data/*.json'):
    for m in re.findall(r'<(?:b|th|p class=\\"cap\\")[^>]*>(.*?)</(?:b|th|p)>', open(t, encoding='utf-8').read()):
        bold |= set(m)
MARK = ',.:;\'"‘’“”()<>-~·•※→'
head = ui | ASCII | set('①②③④⑤〈〉「」·※←→○●')
# 정답표에 적는 유형·단원 이름
label = head | read(glob.glob(APP + '/data/m-*.json')) | set('기본쉬움보통어려움최고난도킬러')
os.makedirs(OUT, exist_ok=True)
rebuild('nm', 'pm', {c for c in data | ui if ord(c) >= 32}, ('nsk4', 'tin'), family='Sunung Paper')
rebuild('nmx', 'pb', {c for c in bold | ui | ASCII if ord(c) >= 32}, ('nsk4', 'tinb'), family='Sunung Paper Bold')
rebuild('ng4', 'pg', {c for c in label if ord(c) >= 32}, ('ga5',), family='Sunung Sheet')
rebuild('ng8', 'ph', {c for c in label if ord(c) >= 32}, ('ga8',), wide=.96, family='Sunung Sheet Bold')
rebuild('ham6', 'pt', {c for c in head if ord(c) >= 32}, ('nmx',), family='Sunung Title')
rebuild('dh', 'pd', {c for c in head if ord(c) >= 32}, ('ga5',), wide=1.09, family='Sunung Head', thin=17, tall=1.17, swap=MARK)
# 답안지의 글씨는 같은 모양이면서 더 넓다
rebuild('dh', 'po', {c for c in read(glob.glob(APP + '/js/print-omr.js')) | ASCII | set('모의고사미니테스트①②③④⑤') if ord(c) >= 32}, ('ng4', 'ga5'), wide=1.34, family='Sunung Answer', thin=16, tall=1.07, swap=MARK)
rebuild('ga8', 'px', {c for c in head if ord(c) >= 32}, (), wide=.84, family='Sunung Mark')
for a, b, n in (('tin', 'pr', 'Regular'), ('tinb', 'prb', 'Bold'), ('tini', 'pri', 'Italic')):
    rebuild(a, b, LATIN, (), family='Sunung Roman ' + n)
for k in ('Main-Regular', 'Main-Bold', 'Main-Italic', 'Math-Italic', 'Size1-Regular', 'Size2-Regular', 'Size3-Regular', 'Size4-Regular', 'AMS-Regular'):
    f = TTFont(os.path.join(SRC, 'kx/package/dist/fonts', f'KaTeX_{k}.ttf'), recalcTimestamp=False)
    for t in ('GSUB', 'GPOS', 'GDEF', 'kern', 'gasp', 'fpgm', 'prep', 'cvt ', 'FFTM', 'DSIG'):
        if t in f:
            del f[t]
    for n in f['glyf'].keys():
        f['glyf'][n].removeHinting()
    p = os.path.join(OUT, 'k-' + k.replace('-Regular', '').lower() + '.ttf')
    f.save(p)
    print(os.path.basename(p), os.path.getsize(p))
