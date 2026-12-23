"""걸어보기 건물의 창·가게 앞 조각을 직접 그림 (PIL, 사진 안 씀).

  win-c / win-m.webp   : 위층 창 12가지 (256×256 칸, 세로 띠). m = (벽을 덮는 정도, 유리, 밤에 켜지는 정도)
  shop-c / shop-m.webp : 1층 가게 앞 12가지 (512×512 칸). m.g = 유리(안이 보임)
번호와 쓰임은 앱 street/facadeStyles.ts 표와 같아야 함.
"""
import os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "public", "street")
SS = 3
rnd = np.random.default_rng(77)


class Pane:
    """실제 크기 1칸(정규 좌표 0~1, y는 아래가 0)에 그리는 도화지"""

    def __init__(s, n, bg=(200, 200, 200)):
        s.n, s.k = n, n * SS
        s.c = Image.new("RGB", (s.k, s.k), bg)
        s.m = Image.new("RGB", (s.k, s.k), (0, 0, 0))
        s.d, s.dm = ImageDraw.Draw(s.c), ImageDraw.Draw(s.m)

    def b(s, x0, y0, x1, y1):
        k = s.k
        return [x0 * k, (1 - y1) * k, x1 * k - 1, (1 - y0) * k - 1]

    def rect(s, x0, y0, x1, y1, col, cover=255, glass=0, lit=0):
        if x1 <= x0 or y1 <= y0:
            return
        s.d.rectangle(s.b(x0, y0, x1, y1), fill=col)
        s.dm.rectangle(s.b(x0, y0, x1, y1), fill=(cover, glass, lit))

    def grad(s, x0, y0, x1, y1, top, bot, noise=0):
        k = s.k
        X0, Y0, X1, Y1 = [int(round(v)) for v in s.b(x0, y0, x1, y1)]
        w, h = X1 - X0 + 1, Y1 - Y0 + 1
        if w < 1 or h < 1:
            return
        t = np.linspace(0, 1, h)[:, None, None]
        a = np.array(top)[None, None] * (1 - t) + np.array(bot)[None, None] * t
        a = np.repeat(a, w, 1)
        if noise:
            a = a + rnd.normal(0, noise, (h, w, 1))
        s.c.paste(Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)), (X0, Y0))

    def shade(s, x0, y0, x1, y1, r, a):
        """창 구멍 안쪽 그늘: 위·왼쪽 가장자리가 어둡게 번짐"""
        k = s.k
        lay = Image.new("L", (k, k), 0)
        d = ImageDraw.Draw(lay)
        X0, Y0, X1, Y1 = s.b(x0, y0, x1, y1)
        d.rectangle([X0, Y0, X1, Y0 + r * k], fill=int(255 * a))
        d.rectangle([X0, Y0, X0 + r * k * 0.35, Y1], fill=int(170 * a))
        d.rectangle([X1 - r * k * 0.35, Y0, X1, Y1], fill=int(170 * a))
        lay = lay.filter(ImageFilter.GaussianBlur(r * k * 0.45))
        clip = Image.new("L", (k, k), 0)
        ImageDraw.Draw(clip).rectangle([X0, Y0, X1, Y1], fill=255)
        lay = Image.fromarray((np.asarray(lay).astype(int) * np.asarray(clip) // 255).astype(np.uint8))
        s.c.paste(Image.new("RGB", (k, k), (12, 13, 16)), (0, 0), lay)

    def done(s):
        return s.c.resize((s.n, s.n), Image.LANCZOS), s.m.resize((s.n, s.n), Image.LANCZOS)

    def frame(s, x0, y0, x1, y1, t, col, **kw):
        hi = tuple(min(255, int(v * 1.18 + 10)) for v in col)
        lo = tuple(int(v * 0.72) for v in col)
        s.rect(x0, y0, x1, y0 + t, hi, **kw)
        s.rect(x0, y1 - t, x1, y1, lo, **kw)
        s.rect(x0, y0, x0 + t, y1, col, **kw)
        s.rect(x1 - t, y0, x1, y1, col, **kw)


def curtain(p, x0, y0, x1, y1, base, folds, glass=150, lit=230):
    n = max(2, int(folds))
    for i in range(n * 4):
        u0, u1 = x0 + (x1 - x0) * i / (n * 4), x0 + (x1 - x0) * (i + 1) / (n * 4)
        f = 0.80 + 0.2 * np.cos(i / 4 * 2 * np.pi) + rnd.normal(0, 0.02)
        p.rect(u0, y0, u1, y1, tuple(int(np.clip(v * f, 0, 255)) for v in base), 255, glass, lit)


def blind(p, x0, y0, x1, y1, base, pitch=0.022, glass=150, lit=215):
    y = y1
    while y > y0:
        yy = max(y0, y - pitch)
        p.rect(x0, yy, x1, y, base, 255, glass, lit)
        p.rect(x0, yy, x1, yy + pitch * 0.28, tuple(int(v * 0.7) for v in base), 255, glass, lit)
        y -= pitch


def room(p, x0, y0, x1, y1, tone=(44, 50, 58), glass=255, lit=255):
    """유리 안 어두운 방: 천장 쪽이 조금 밝고 형광등 줄"""
    p.rect(x0, y0, x1, y1, tone, 255, glass, lit)
    p.grad(x0, y0, x1, y1, tuple(v * 1.35 for v in tone), tuple(v * 0.75 for v in tone), 1.0)


# ───────── 위층 창
def sliding(fc, cur=None, kind=None, wall=0.17, sill=(188, 186, 180), y0=0.27, y1=0.83, bars=False, mid=True):
    p = Pane(256)
    x0, x1 = wall, 1 - wall
    p.rect(x0 - 0.03, y0 - 0.045, x1 + 0.03, y0, sill)
    p.rect(x0 - 0.03, y0 - 0.05, x1 + 0.03, y0 - 0.04, tuple(int(v * 0.55) for v in sill))
    room(p, x0, y0, x1, y1)
    if kind == "curtain":
        curtain(p, x0, y0, x0 + (x1 - x0) * 0.33, y1, cur, 6)
        curtain(p, x1 - (x1 - x0) * 0.24, y0, x1, y1, cur, 4)
    elif kind == "sheer":
        curtain(p, x0, y0, x1, y1, cur, 14)
    elif kind == "blind":
        blind(p, x0, y0 + (y1 - y0) * 0.42, x1, y1, cur)
    p.shade(x0, y0, x1, y1, 0.06, 0.75)
    t = 0.018
    p.frame(x0, y0, x1, y1, t, fc)
    if mid:
        m = (x0 + x1) / 2
        p.rect(m - 0.012, y0, m + 0.012, y1, fc)
        p.rect(m + 0.012, y0, m + 0.017, y1, tuple(int(v * 0.5) for v in fc))
    if bars:
        for i in range(9):
            xx = x0 + (x1 - x0) * (i + 0.5) / 9
            p.rect(xx - 0.004, y0 + 0.02, xx + 0.004, y1 - 0.02, (216, 216, 214))
            p.rect(xx + 0.004, y0 + 0.02, xx + 0.007, y1 - 0.02, (80, 82, 84))
        for yy in (y0 + 0.07, y1 - 0.08):
            p.rect(x0, yy, x1, yy + 0.012, (216, 216, 214))
    return p.done()


def ribbon(kind=None):
    """사무실 가로 띠창"""
    p = Pane(256)
    y0, y1 = 0.24, 0.87
    room(p, 0, y0, 1, y1, (40, 48, 57))
    p.rect(0, y1 - 0.12, 1, y1 - 0.1, (120, 124, 120), 255, 200, 255)
    if kind == "blind":
        blind(p, 0, y0 + 0.36, 1, y1, (196, 196, 190))
    p.shade(0, y0, 1, y1, 0.05, 0.8)
    fc = (62, 66, 70)
    p.rect(0, y0, 1, y0 + 0.025, (96, 100, 104))
    p.rect(0, y1 - 0.02, 1, y1, (34, 36, 40))
    for x in (0, 0.5, 1):
        p.rect(max(0, x - 0.014), y0, min(1, x + 0.014), y1, fc)
    p.rect(0, y0 - 0.03, 1, y0, (170, 167, 160))
    return p.done()


def curtainwall(tone, spand, dark=False):
    """유리 외벽: 층 사이 판 + 유리 + 세로살"""
    p = Pane(256)
    p.rect(0, 0, 1, 1, spand, 255, 190, 0)
    p.grad(0, 0, 1, 0.22, tuple(v * 1.05 for v in spand), tuple(v * 0.9 for v in spand))
    room(p, 0, 0.22, 1, 1, tone)
    p.rect(0, 0.9, 1, 0.915, (110, 114, 112), 255, 220, 255)
    if not dark:
        blind(p, 0, 0.72, 1, 1, (150, 156, 158), 0.02, 200, 200)
    fc = (70, 74, 78)
    p.rect(0, 0.205, 1, 0.23, fc)
    p.rect(0, 0, 1, 0.02, fc)
    p.rect(0, 0, 0.02, 1, (98, 102, 106))
    p.rect(0.02, 0, 0.03, 1, (30, 33, 36), 255, 60)
    p.rect(0.985, 0, 1, 1, fc)
    return p.done()


def apartment():
    p = Pane(256)
    room(p, 0.06, 0.1, 0.94, 0.92, (52, 58, 64))
    curtain(p, 0.06, 0.1, 0.36, 0.92, (214, 206, 190), 6)
    p.shade(0.06, 0.1, 0.94, 0.92, 0.08, 0.8)
    p.frame(0.06, 0.1, 0.94, 0.92, 0.016, (222, 222, 218))
    p.rect(0.49, 0.1, 0.51, 0.92, (222, 222, 218))
    for i in range(22):
        x = 0.06 + 0.88 * (i + 0.5) / 22
        p.rect(x - 0.004, 0.04, x + 0.004, 0.36, (206, 208, 208))
    p.rect(0.04, 0.35, 0.96, 0.375, (222, 224, 224))
    p.rect(0.04, 0.03, 0.96, 0.05, (190, 190, 186))
    return p.done()


def tall():
    """갤러리 큰 통창"""
    p = Pane(256)
    room(p, 0.12, 0.08, 0.88, 0.92, (58, 58, 56))
    p.grad(0.12, 0.08, 0.88, 0.92, (108, 104, 96), (60, 57, 52), 1)
    p.dm.rectangle(p.b(0.12, 0.08, 0.88, 0.92), fill=(255, 255, 255))
    p.rect(0.3, 0.38, 0.52, 0.66, (150, 96, 70), 255, 210, 255)
    p.rect(0.6, 0.42, 0.72, 0.62, (76, 98, 116), 255, 210, 255)
    p.shade(0.12, 0.08, 0.88, 0.92, 0.09, 0.9)
    p.frame(0.12, 0.08, 0.88, 0.92, 0.014, (32, 33, 35))
    return p.done()


def lattice():
    """나무 창살 창 (인사동·한옥풍)"""
    p = Pane(256)
    x0, y0, x1, y1 = 0.16, 0.24, 0.84, 0.82
    p.rect(x0 - 0.04, y0 - 0.04, x1 + 0.04, y1 + 0.04, (88, 60, 40))
    p.rect(x0, y0, x1, y1, (226, 216, 192), 255, 0, 255)
    p.grad(x0, y0, x1, y1, (196, 184, 160), (232, 222, 200), 2)
    p.dm.rectangle(p.b(x0, y0, x1, y1), fill=(255, 0, 255))
    w = (98, 68, 46)
    for i in range(1, 12):
        x = x0 + (x1 - x0) * i / 12
        p.rect(x - 0.0045, y0, x + 0.0045, y1, w)
    for i in range(1, 10):
        y = y0 + (y1 - y0) * i / 10
        p.rect(x0, y - 0.0045, x1, y + 0.0045, w)
    for x in (0.5,):
        p.rect(x - 0.015, y0, x + 0.015, y1, (80, 54, 36))
    p.shade(x0, y0, x1, y1, 0.05, 0.7)
    return p.done()


WHITE, DARK, BRONZE = (228, 229, 226), (52, 55, 59), (104, 86, 66)
WIN = [
    lambda: sliding(WHITE, (222, 212, 192), "curtain", bars=False),
    lambda: sliding(WHITE, None, None, bars=True),
    lambda: sliding(DARK, (204, 204, 198), "blind", wall=0.08, y0=0.24, y1=0.85),
    lambda: sliding(BRONZE, (206, 200, 186), "sheer", wall=0.1, y0=0.25, y1=0.84),
    lambda: ribbon(None),
    lambda: ribbon("blind"),
    lambda: curtainwall((38, 50, 62), (58, 70, 82)),
    lambda: curtainwall((34, 42, 50), (46, 54, 62), True),
    apartment,
    tall,
    lattice,
    lambda: sliding(DARK, None, None, wall=0.12, y0=0.12, y1=0.86, mid=True),
]


# ───────── 1층 가게 앞 (간판 띠는 앱에서 따로 붙임, 위 끝 y=1이 간판 아래)
def doorhandle(p, x, y, h=0.12):
    p.rect(x - 0.006, y, x + 0.006, y + h, (196, 198, 198))
    p.rect(x + 0.006, y, x + 0.01, y + h, (70, 72, 74))


def paperish(p, x0, y0, x1, y1, bg, lines=5, pic=None):
    p.rect(x0, y0, x1, y1, bg)
    h = (y1 - y0)
    if pic:
        p.rect(x0 + 0.006, y0 + h * 0.45, x1 - 0.006, y1 - 0.008, pic)
    for i in range(lines):
        yy = y0 + h * (0.08 + 0.32 * i / max(1, lines))
        p.rect(x0 + 0.01, yy, x0 + 0.01 + (x1 - x0 - 0.02) * rnd.uniform(0.5, 1), yy + 0.005, tuple(int(v * 0.4) for v in bg))


def store(fc, door="right", base=0.12, basec=None, mull=2, transom=0.8, kick=True, dec=None, wood=False):
    p = Pane(512)
    p.rect(0, 0, 1, 1, fc)
    if wood:
        for i in range(40):
            v = rnd.uniform(0.85, 1.12)
            p.rect(i / 40, 0, (i + 1) / 40, 1, tuple(int(c * v) for c in fc))
    dw = 0.24
    dx = {"right": 0.72, "left": 0.04, "mid": 0.38, None: 2}[door]
    t = 0.014
    edges = []
    # 유리칸
    spans = [(0.03, 0.97)] if dx > 1 else [(0.03, dx - 0.01), (dx + dw + 0.01, 0.97)]
    for a, b in spans:
        if b - a < 0.08:
            continue
        n = max(1, int(round((b - a) / (0.94 / max(1, mull)))))
        for i in range(n):
            u0, u1 = a + (b - a) * i / n + t / 2, a + (b - a) * (i + 1) / n - t / 2
            p.rect(u0, base, u1, transom - t, (60, 64, 68), 255, 255, 255)
            p.rect(u0, transom, u1, 0.96, (70, 74, 78), 255, 255, 255)
            edges.append((u0, base, u1, transom - t))
        p.rect(a, 0.0, b, base - t, basec or tuple(int(c * 0.8) for c in fc))
        p.rect(a, base - t, b, base, tuple(min(255, int(c * 1.3 + 12)) for c in fc))
    if dx < 1:
        p.rect(dx, 0.0, dx + dw, 0.86, tuple(int(c * 0.86) for c in fc))
        p.rect(dx + 0.025, 0.1 if kick else 0.03, dx + dw - 0.025, 0.83, (62, 66, 70), 255, 255, 255)
        p.rect(dx, 0.875, dx + dw, 0.96, (70, 74, 78), 255, 255, 255)
        doorhandle(p, dx + 0.045, 0.33, 0.16)
        edges.append((dx + 0.025, 0.03, dx + dw - 0.025, 0.83))
    if dec:
        dec(p)
    p.rect(0, 0.965, 1, 1, tuple(int(c * 0.6) for c in fc))
    p.rect(0, 0, 1, 0.012, (70, 68, 64))
    return p.done()


def d_cafe(p):
    for i in range(3):
        p.rect(0.08, 0.60 - i * 0.05, 0.08 + 0.16 - i * 0.03, 0.62 - i * 0.05, (244, 244, 240))
    paperish(p, 0.55, 0.34, 0.65, 0.56, (30, 30, 30), 6)


def d_food(p):
    cols = [(176, 74, 44), (206, 150, 70), (150, 52, 40), (196, 120, 60)]
    for i in range(4):
        x = 0.05 + i * 0.075
        paperish(p, x, 0.16, x + 0.066, 0.42, (246, 240, 226), 3, cols[i])
    p.rect(0.05, 0.70, 0.66, 0.765, (186, 38, 34))
    for i in range(9):
        p.rect(0.07 + i * 0.064, 0.712, 0.07 + i * 0.064 + 0.044, 0.753, (250, 244, 226))


def d_conv(p):
    for i, c in enumerate([(24, 110, 90), (240, 240, 236), (232, 130, 40)]):
        p.rect(0.03, 0.73 - i * 0.022, 0.97, 0.752 - i * 0.022, c)
    for i in range(3):
        paperish(p, 0.06 + i * 0.2, 0.18, 0.22 + i * 0.2, 0.5, (250, 250, 246), 3, [(210, 60, 50), (60, 120, 190), (240, 190, 50)][i])


def d_craft(p):
    p.rect(0.06, 0.62, 0.1, 0.74, (150, 40, 36))
    paperish(p, 0.60, 0.3, 0.68, 0.6, (240, 232, 212), 6)


def shutter():
    p = Pane(512)
    p.rect(0, 0, 1, 1, (120, 122, 122))
    for i in range(46):
        y = i / 46 * 0.95
        p.grad(0.03, y, 0.97, y + 0.95 / 46, (196, 198, 196), (126, 128, 128), 1)
        p.dm.rectangle(p.b(0.03, y, 0.97, y + 0.95 / 46), fill=(255, 0, 0))
    paperish(p, 0.4, 0.42, 0.56, 0.58, (246, 244, 236), 5)
    p.rect(0, 0, 0.03, 1, (92, 94, 94))
    p.rect(0.97, 0, 1, 1, (92, 94, 94))
    p.rect(0, 0, 1, 0.012, (60, 60, 60))
    return p.done()


def oldwood():
    """인사동 찻집·공방: 나무 기둥 + 창살 문"""
    p = Pane(512)
    wd = (96, 66, 44)
    for i in range(60):
        v = rnd.uniform(0.86, 1.12)
        p.rect(i / 60, 0, (i + 1) / 60, 1, tuple(int(c * v) for c in wd))
    for k in range(4):
        x0, x1 = 0.04 + k * 0.235, 0.04 + k * 0.235 + 0.215
        p.rect(x0, 0.05, x1, 0.93, (74, 50, 34))
        p.rect(x0 + 0.015, 0.34, x1 - 0.015, 0.91, (228, 214, 184), 255, 110, 255)
        for i in range(1, 7):
            x = x0 + 0.015 + (x1 - x0 - 0.03) * i / 7
            p.rect(x - 0.0025, 0.34, x + 0.0025, 0.91, (84, 58, 40))
        for i in range(1, 13):
            y = 0.34 + 0.57 * i / 13
            if i in (1, 2, 6, 7, 11, 12):
                p.rect(x0 + 0.015, y - 0.002, x1 - 0.015, y + 0.002, (84, 58, 40))
        p.rect(x0 + 0.02, 0.09, x1 - 0.02, 0.31, (112, 78, 52))
        p.rect(x0 + 0.02, 0.09, x1 - 0.02, 0.1, (60, 40, 28))
    p.rect(0, 0, 1, 0.05, (128, 122, 112))
    return p.done()


def lobby():
    """큰 건물 유리 로비: 높은 유리, 가는 금속 살, 회전문 자리"""
    p = Pane(512)
    p.rect(0, 0, 1, 1, (88, 92, 96))
    for i in range(4):
        p.rect(i / 4 + 0.006, 0.03, (i + 1) / 4 - 0.006, 0.6, (60, 66, 72), 255, 255, 255)
        p.rect(i / 4 + 0.006, 0.615, (i + 1) / 4 - 0.006, 0.985, (66, 72, 78), 255, 255, 255)
    p.rect(0.25, 0.0, 0.252, 0.6, (200, 202, 204))
    doorhandle(p, 0.46, 0.2, 0.22)
    doorhandle(p, 0.54, 0.2, 0.22)
    return p.done()


def plainwall(kind):
    """가게가 없는 1층: 벽이 드러나고 문·창만 (덮개 없는 곳은 벽 재질)"""
    p = Pane(512)
    if kind == "door":
        p.rect(0.32, 0.0, 0.68, 0.74, (176, 176, 172))
        p.rect(0.345, 0.0, 0.655, 0.715, (58, 62, 66), 255, 235, 255)
        p.rect(0.49, 0.0, 0.51, 0.715, (150, 152, 152))
        p.rect(0.345, 0.32, 0.655, 0.35, (150, 152, 152))
        p.shade(0.345, 0.0, 0.655, 0.715, 0.05, 0.8)
        doorhandle(p, 0.47, 0.26, 0.13)
        p.rect(0.26, 0.76, 0.74, 0.79, (206, 204, 198))
        p.rect(0.26, 0.75, 0.74, 0.76, (96, 95, 92))
        p.rect(0.72, 0.36, 0.77, 0.45, (60, 62, 66))
        p.rect(0.725, 0.4, 0.765, 0.44, (28, 40, 60))
    else:
        for x in (0.16, 0.6):
            p.rect(x - 0.015, 0.31, x + 0.255, 0.33, (190, 188, 182))
            room(p, x, 0.33, x + 0.24, 0.72)
            curtain(p, x, 0.33, x + 0.09, 0.72, (206, 200, 186), 4)
            p.shade(x, 0.33, x + 0.24, 0.72, 0.04, 0.8)
            p.frame(x, 0.33, x + 0.24, 0.72, 0.01, WHITE)
            p.rect(x + 0.116, 0.33, x + 0.124, 0.72, WHITE)
            for i in range(8):
                xx = x + 0.24 * (i + 0.5) / 8
                p.rect(xx - 0.0025, 0.33, xx + 0.0025, 0.72, (212, 212, 210))
    return p.done()


def carport():
    """빌라 1층 필로티: 기둥 사이 어두운 주차장"""
    p = Pane(512)
    p.rect(0.09, 0, 0.91, 0.86, (38, 38, 40))
    p.grad(0.09, 0, 0.91, 0.86, (26, 26, 28), (74, 73, 70), 1.5)
    p.dm.rectangle(p.b(0.09, 0, 0.91, 0.86), fill=(255, 0, 0))
    p.rect(0.16, 0.02, 0.5, 0.3, (30, 32, 36))
    p.rect(0.2, 0.3, 0.46, 0.44, (22, 24, 28))
    p.rect(0.18, 0.2, 0.23, 0.225, (150, 30, 26))
    p.rect(0.43, 0.2, 0.48, 0.225, (150, 30, 26))
    p.shade(0.09, 0, 0.91, 0.86, 0.1, 0.9)
    return p.done()


SHOP = [
    lambda: store((46, 48, 51), "right", 0.10, dec=d_cafe),
    lambda: store((206, 207, 204), "left", 0.14, mull=3, dec=d_conv),
    lambda: store((102, 72, 48), "right", 0.22, wood=True, dec=d_craft),
    lambda: store((150, 152, 152), "mid", 0.16, dec=d_food),
    lambda: store((62, 84, 74), "left", 0.24, wood=True, mull=3),
    lambda: store((34, 35, 37), "mid", 0.05, mull=2, transom=0.86),
    oldwood,
    shutter,
    lobby,
    lambda: plainwall("door"),
    lambda: plainwall("win"),
    carport,
]


def strip(funcs, name, prev):
    A = [f() for f in funcs]
    n = A[0][0].width
    for k, tag, q in ((0, "c", 88), (1, "m", 90)):
        im = Image.new("RGB", (n, n * len(A)))
        for i, a in enumerate(A):
            im.paste(a[k], (0, i * n))
        im.save(os.path.join(OUT, f"{name}-{tag}.webp"), quality=q, method=6)
    if prev:
        w = Image.new("RGB", (n * 6, n * ((len(A) + 5) // 6)), (150, 90, 70))
        for i, (c, m) in enumerate(A):
            w.paste(c, ((i % 6) * n, (i // 6) * n), m.split()[0])
        w.resize((1536, int(1536 * w.height / w.width)), Image.LANCZOS).save(os.path.join(prev, f"{name}.png"))


if __name__ == "__main__":
    prev = sys.argv[1] if len(sys.argv) > 1 else None
    strip(WIN, "win", prev)
    strip(SHOP, "shop", prev)
    print({f: os.path.getsize(os.path.join(OUT, f)) for f in sorted(os.listdir(OUT))})
