"""앱에 넣는 글꼴(app/vendor/fonts)과 css/fonts.css를 만든다.

쓰는 법: fonttools와 brotli를 설치하고, 원본 가변 글꼴 suit.ttf·wanted.ttf·pretendard.ttf(npm의 @sun-typeface/suit, wanted-sans, pretendard)를
한 폴더에 둔 다음 `python3 gen/fonts.py <폴더>`. 조각 1은 화면 글, 조각 2는 나머지 한글(문항, 사용자가 적는 이름)이라 필요할 때만 받는다.
화면 글이 바뀌어도 새 글자는 조각 2에서 나오므로 꼭 다시 만들 필요는 없다.
"""
import glob
import io
import os
import sys

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

APP = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'app')
SRC, OUT = sys.argv[1], os.path.join(APP, 'vendor', 'fonts')
MARKS = '–—‘’“”…·•〈〉《》「」『』【】、。′″×÷−±≤≥≠∞√∠△□○●◇◆■▲▼←→↑↓⇒①②③④⑤㉠㉡㉢㉣㉤ㄱㄴㄷㄹㅁⓐⓑⓒⓓⓔℓ㎏㎝％／\u2060'


def read(files):
    return set(''.join(open(f, encoding='utf-8').read() for f in files))


def hangul(chars):
    return {c for c in chars if '\uac00' <= c <= '\ud7a3'}


def ksx1001():
    out = set()
    for a in range(0xB0, 0xC9):
        for b in range(0xA1, 0xFF):
            try:
                out.add(bytes([a, b]).decode('euc-kr'))
            except UnicodeDecodeError:
                pass
    return out


def ranges(chars):
    runs = []
    for c in sorted(map(ord, chars)):
        if runs and c == runs[-1][1] + 1:
            runs[-1][1] = c
        else:
            runs.append([c, c])
    return ','.join(f'U+{a:X}' if a == b else f'U+{a:X}-{b:X}' for a, b in runs)


def cut(src, name, chars, path):
    font = TTFont(src)
    have = {c for c in chars if ord(c) in font.getBestCmap()}
    font = instancer.instantiateVariableFont(font, {'wght': (400, 900)})
    buf = io.BytesIO()
    font.save(buf)
    buf.seek(0)
    font = TTFont(buf)
    opt = subset.Options()
    opt.layout_features = ['kern', 'liga', 'calt', 'tnum', 'ccmp', 'locl', 'mark']
    opt.flavor, opt.name_IDs, opt.hinting, opt.notdef_outline = 'woff2', [0, 1, 2, 13, 14], False, True
    sub = subset.Subsetter(opt)
    sub.populate(unicodes=[ord(c) for c in have])
    sub.subset(font)
    # 예약된 글꼴 이름(SUIT, Pretendard)은 고친 글꼴에 쓸 수 없어 새 이름을 붙인다
    for r in list(font['name'].names):
        if r.nameID in (1, 2):
            r.string = name if r.nameID == 1 else 'Regular'
    subset.save_font(font, path, opt)
    print(os.path.basename(path), len(have), os.path.getsize(path))
    return have


ui = read(glob.glob(APP + '/js/**/*.js', recursive=True) + [APP + '/index.html'])
data = read(glob.glob(APP + '/data/**/*.json', recursive=True))
first = {chr(i) for i in [*range(0x20, 0x7F), *range(0xA0, 0x100)]} | set(MARKS) | hangul(ui)
rest = (hangul(ksx1001()) | hangul(data)) - first
css = ['/* gen/fonts.py가 만든다. 나중에 적은 조각을 먼저 본다 */']
for key, name, file in (('s', 'Sunung S', 'suit.ttf'), ('w', 'Sunung W', 'wanted.ttf'), ('p', 'Sunung P', 'pretendard.ttf')):
    for part, chars in ((2, rest), (1, first)):
        have = cut(os.path.join(SRC, file), name, chars - set('←↑→↓') if key == 's' else chars,  # SUIT의 화살표는 줄기가 없어 꺾쇠로 보인다
                   f'{OUT}/{key}-{part}.woff2')
        css.append(f'@font-face{{font-family:"{name}";src:url(../vendor/fonts/{key}-{part}.woff2) format("woff2");font-weight:400 900;font-display:swap;unicode-range:{ranges(have) if part == 1 else "U+AC00-D7A3"}}}')
open(APP + '/css/fonts.css', 'w', encoding='utf-8').write('\n'.join(css) + '\n')
