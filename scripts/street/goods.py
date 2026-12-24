"""재래시장 물건 그림: 좌판·바구니·진열대에 쌓인 먹거리·과일·생선·옷감 등을 하나씩 높이로 쌓아 그림 (사진 재질 아님, 모두 셈으로 지음).
  python3 scripts/street/goods.py                 → public/street/goods-c1·2.webp(색), goods-n1·2.webp(법선 xy·높이·윤기) + src/components/map/street/goodsList.ts
  python3 scripts/street/goods.py --sheet 파일.png [이름…]   눈으로 보는 견본
칸마다 실제 크기 S(m)와 가장 높은 곳 H(m)를 함께 적어 앱이 쟁반 크기만큼 잘라 쓰고 올록볼록하게 밀어 올림."""
import os, sys, zlib
from multiprocessing import Pool
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "..", "public", "street")
N, SS = 256, 2
M = N * SS

_r = np.random.default_rng(7)


def _noise(cells, seed):
    g = np.random.default_rng(seed).random((cells, cells))
    x = np.arange(1024) * cells / 1024
    i = x.astype(int)
    f = x - i
    f = f * f * (3 - 2 * f)
    a, b = g[i % cells], g[(i + 1) % cells]
    A = a * (1 - f[:, None]) + b * f[:, None]
    return A[:, i % cells] * (1 - f) + A[:, (i + 1) % cells] * f


NZ = {c: _noise(c, c + 3) for c in (4, 8, 16, 32, 64, 128, 256)}


def nz(u, v, c, s=0):
    """u,v 는 0..1 단위 = 무늬 한 바퀴"""
    a = NZ[c]
    return a[(np.asarray(v) * 1024 + s * 377).astype(int) % 1024, (np.asarray(u) * 1024 + s * 211).astype(int) % 1024]


def fb(u, v, c, s=0):
    return nz(u, v, c, s) * 0.55 + nz(u, v, min(256, c * 2), s + 1) * 0.3 + nz(u, v, min(256, c * 4), s + 2) * 0.15


def hx(h):
    return np.array([int(h[i : i + 2], 16) / 255 for i in (1, 3, 5)]) ** 2.2


def mix(a, b, t):
    t = np.asarray(t)[..., None] if np.ndim(t) else t
    return a * (1 - t) + b * t


def sm(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


class T:
    """그림 한 칸: 길이 단위는 m, 가로세로 S"""

    def __init__(s, name, S, bg="#8a8d90", gloss=0.25):
        s.S, s.name = S, name
        s.top = 0.13  # 쌓인 높이 한도
        s.g = np.random.default_rng(zlib.crc32(name.encode()))
        s.Y, s.X = np.mgrid[0:M, 0:M] * S / M
        s.C = np.ones((M, M, 3)) * hx(bg)
        s.Hh = np.zeros((M, M))
        s.G = np.full((M, M), gloss)

    def r(s, a=0.0, b=1.0):
        return float(s.g.uniform(a, b))

    def pick(s, l):
        return l[int(s.g.integers(len(l)))]

    def put(s, x, y, a, rx, ry, shape, col, th, z=None, gl=0.3, sink=0.75, reach=1.05):
        """가운데 (x,y), 각도 a, 반지름 rx·ry 의 물건 하나. shape(u,v)=0..1 높이(밖은 음수), th=두께(m)"""
        R = max(rx, ry) * reach * (1.42 if min(rx, ry) / max(rx, ry) > 0.55 else 1.05)
        k = M / s.S
        x0, x1, y0, y1 = [int(np.clip(q, 0, M)) for q in ((x - R) * k, (x + R) * k + 1, (y - R) * k, (y + R) * k + 1)]
        if x1 <= x0 or y1 <= y0:
            return
        X, Y = s.X[y0:y1, x0:x1] - x, s.Y[y0:y1, x0:x1] - y
        c, q = np.cos(a), np.sin(a)
        u, v = (X * c + Y * q) / rx, (Y * c - X * q) / ry
        h = shape(u, v)
        m = h > 0
        if not m.any():
            return
        H = s.Hh[y0:y1, x0:x1]
        if z is None:
            z = np.quantile(H[m], sink)
        hh = z + h * th
        m &= hh > H
        if not m.any():
            return
        s.Hh[y0:y1, x0:x1][m] = hh[m]
        rgb = col(u, v, h) if callable(col) else np.broadcast_to(hx(col) if isinstance(col, str) else col, h.shape + (3,))
        s.C[y0:y1, x0:x1][m] = np.clip(rgb[m], 0, 1)
        s.G[y0:y1, x0:x1][m] = (gl(u, v, h)[m] if callable(gl) else gl)

    def grid(s, dx, dy, j=0.2, odd=True, pad=0.0):
        """벌집 자리 (줄마다 어긋남)"""
        ny, nx = int(s.S / dy) + 2, int(s.S / dx) + 2
        L = []
        for i in range(ny):
            for k in range(nx):
                L.append(((k + (0.5 if odd and i % 2 else 0)) * dx + s.r(-j, j) * dx, i * dy + s.r(-j, j) * dy))
        return L

    def heap(s, n, fn):
        """아무 데나 n개"""
        for _ in range(n):
            fn(s.r(0, s.S), s.r(0, s.S), s.r(0, 6.283))

    def done(s, ao=1.0):
        s.Hh *= min(1, s.top / max(1e-6, s.Hh.max()))
        H = s.Hh
        a = np.ones_like(H)
        for sg, k in ((3, 0.9), (9, 0.75), (24, 0.5)):
            B = blur(H, sg)
            a *= 1 / (1 + ao * k * np.maximum(0, B - H) / (sg * s.S / M * 0.9))
        C = s.C * (0.18 + 0.82 * a[..., None])
        d = s.S / M
        gy, gx = np.gradient(blur(H, 0.8), d)
        gx, gy = np.clip(gx, -3, 3), np.clip(gy, -3, 3)
        l = np.sqrt(1 + gx * gx + gy * gy)
        nx, ny = down(-gx / l), down(-gy / l)
        hm = max(1e-4, float(H.max()))
        rgb = np.clip(down(C), 0, 1) ** (1 / 2.2)
        nn = np.stack([nx * 0.5 + 0.5, 0.5 - ny * 0.5, down(H) / hm, down(s.G)], -1)  # y는 위(v)쪽
        return (rgb * 255 + 0.5).astype(np.uint8), (np.clip(nn, 0, 1) * 255 + 0.5).astype(np.uint8), s.S, hm


def down(a):
    return a.reshape(N, SS, N, SS, -1).mean((1, 3)).squeeze()


def blur(a, sg):
    r = int(sg * 2.5) + 1
    k = np.exp(-0.5 * (np.arange(-r, r + 1) / sg) ** 2)
    k /= k.sum()
    p = np.pad(a, r, mode="edge")
    p = np.apply_along_axis(lambda q: np.convolve(q, k, "valid"), 0, p) if r < 4 else _fft(p, k, 0)
    return np.apply_along_axis(lambda q: np.convolve(q, k, "valid"), 1, p) if r < 4 else _fft(p, k, 1)


def _fft(p, k, ax):
    n = p.shape[ax] + len(k) - 1
    F = np.fft.irfft(np.fft.rfft(p, n, axis=ax) * np.fft.rfft(k, n).reshape((-1, 1) if ax == 0 else (1, -1)), n, axis=ax)
    sl = [slice(None)] * 2
    sl[ax] = slice(len(k) - 1, p.shape[ax])
    return F[tuple(sl)]


# ── 모양 (u,v: -1..1)
def ball(u, v):
    return np.sqrt(np.maximum(0, 1 - u * u - v * v)) - 1e-6 * (u * u + v * v > 1) - (u * u + v * v > 1)


def disc(e=0.25, p=0.5):
    def f(u, v):
        r = np.hypot(u, v)
        return np.where(r < 1, np.clip((1 - r) / e, 0, 1) ** p, -1)

    return f


def cap(k):
    """길쭉한 막대 (k = 반지름/반길이), u 방향"""

    def f(u, v):
        d = np.maximum(0, np.abs(u) - (1 - k)) / k
        q = d * d + v * v
        return np.where(q < 1, np.sqrt(np.maximum(0, 1 - q)), -1)

    return f


def rbox(e=0.12, p=0.5, rr=0.2):
    """모 둥근 네모"""

    def f(u, v):
        a, b = np.maximum(0, np.abs(u) - 1 + rr), np.maximum(0, np.abs(v) - 1 + rr)
        d = 1 - np.where((a > 0) & (b > 0), 1 - rr + np.hypot(a, b), np.maximum(np.abs(u), np.abs(v)))
        return np.where(d > 0, np.clip(d / e, 0, 1) ** p, -1)

    return f


def spindle(p=0.8, blunt=0.0):
    """양 끝이 가는 것 (고추·멸치·생선)"""

    def f(u, v):
        w = np.maximum(0, 1 - np.abs(u) ** 2) ** p * (1 - blunt * u)
        return np.where((np.abs(u) < 1) & (np.abs(v) < w), np.sqrt(np.maximum(0, 1 - (v / np.maximum(w, 1e-3)) ** 2)) * np.minimum(1, w + 0.05), -1)

    return f


def fishy(deep=1.0, tail=0.32):
    """머리는 -u, 꼬리는 +u"""

    def f(u, v):
        t = (u + 1) / 2
        w = np.where(t < 0.8, np.sin(np.clip(t / 0.8, 0, 1) * np.pi) ** 0.62 * (1 - 0.45 * t) * 1.15 + 0.10 * (t > 0.4), 0.10 + (t - 0.8) / 0.2 * 0.75) * deep
        notch = (t > 0.86) & (np.abs(v) < (t - 0.86) / 0.14 * 0.35 * deep)
        ok = (t > 0.0) & (t < 1) & (np.abs(v) < w) & ~notch
        h = np.sqrt(np.maximum(0, 1 - (v / np.maximum(w, 1e-3)) ** 2)) * np.where(t < 0.8, np.minimum(1, w * 1.2), 0.12)
        return np.where(ok, h + 0.04, -1)

    return f


def leafy(u, v):
    w = (1 - np.abs(u) ** 1.6) * (0.75 + 0.25 * np.sin(u * 17))
    ok = (np.abs(u) < 1) & (np.abs(v) < w)
    return np.where(ok, 0.5 + 0.35 * np.cos(v / np.maximum(w, 1e-3) * 1.6) - 0.35 * np.exp(-((v / 0.07) ** 2)) + 0.1 * np.sin(np.abs(v) * 9 - u * 14), -1)


# ── 색
def tone(c, s, k=0.25, cell=32, seed=0):
    """물건마다 조금씩 다른 색 + 잔무늬"""
    base = hx(c) if isinstance(c, str) else np.array(c)
    f = 1 + s.r(-k, k)
    o1, o2 = s.r(), s.r()

    def g(u, v, h):
        return base * f * (0.78 + 0.44 * fb(u * 0.25 + o1, v * 0.25 + o2, cell, seed))[..., None]

    return g


def two(c1, c2, s, fn, k=0.15):
    a, b = hx(c1), hx(c2)
    f = 1 + s.r(-k, k)
    o1, o2 = s.r(), s.r()
    return lambda u, v, h: mix(a, b, np.clip(fn(u, v, h, o1, o2), 0, 1)) * f


L = {}


def tile(S, bg="#8a8d90", gl=0.25, ao=1.0):
    def d(fn):
        n = fn.__name__

        def run():
            s = T(n, S, bg, gl)
            fn(s)
            return s.done(ao)

        L[n] = run
        return fn

    return d


# ═════════ 먹거리
@tile(0.62, "#3a3028", 0.5)
def bindaetteok(s):  # 두툼한 녹두전을 겹쳐 쌓음
    for l in range(3):
        for x, y in s.grid(0.19, 0.17, 0.14):
            R = s.r(0.078, 0.095)
            ph = s.r(0, 6)
            sh = lambda u, v, ph=ph: disc(0.22, 0.5)(u * (1 + 0.05 * np.sin(3 * np.arctan2(v, u) + ph)), v * (1 + 0.04 * np.sin(5 * np.arctan2(v, u) + ph))) * (0.9 + 0.1 * nz(u * 0.3 + ph, v * 0.3, 64))
            c = two("#d99a34", "#8a4a12", s, lambda u, v, h, a, b: 0.95 * sm(0.42, 0.68, fb(u * 0.35 + a, v * 0.35 + b, 16)) + 0.55 * sm(0.72, 1.0, np.hypot(u, v)))
            s.put(x, y, 0, R, R, sh, lambda u, v, h, c=c, o=s.r(): mix(c(u, v, h), hx("#5f7a35"), 0.75 * (nz(u * 0.4 + o, v * 0.4, 64, 5) > 0.83)), 0.02, gl=0.55, sink=0.6)


@tile(0.6, "#c9c6bd", 0.4)
def jeon(s):  # 모둠전: 동그랑땡·호박전·동태전·깻잎전을 비스듬히 겹쳐
    s.top = 0.05
    rows = [("d", 0.030), ("h", 0.034), ("f", 0.046), ("p", 0.05), ("d", 0.031), ("h", 0.034), ("r", 0.036), ("f", 0.046)]
    y = 0.02
    for k, R in rows * 2:
        x = -0.01 + s.r(0, 0.02)
        while x < s.S + 0.03:
            egg = lambda u, v, h, a, b: 0.6 * sm(0.5, 0.75, fb(u * 0.3 + a, v * 0.3 + b, 16)) + 0.25 * sm(0.8, 1, np.hypot(u, v))
            c = two("#f0c24a", "#c07a1c", s, egg)
            if k == "h":
                c = lambda u, v, h, c=c: np.where((np.hypot(u, v) < 0.78)[..., None], mix(hx("#c5d47a"), hx("#8fb045"), sm(0.55, 0.78, np.hypot(u, v))) * (0.9 + 0.2 * (np.hypot(u, v * 1.4) < 0.3))[..., None], c(u, v, h))
            if k == "d":
                c = two("#c98a3a", "#6e3b14", s, lambda u, v, h, a, b: 0.9 * sm(0.4, 0.62, fb(u * 0.4 + a, v * 0.4 + b, 32)))
            if k == "p":
                c = lambda u, v, h, c=c: mix(hx("#4b6a2a"), c(u, v, h), sm(0.45, 0.8, np.hypot(u, v) + 0.2 * nz(u * 0.2, v * 0.2, 16)))
            if k == "r":
                c = lambda u, v, h, c=c, a=s.r(): mix(c(u, v, h), hx("#c23a1c"), 0.8 * ((np.abs(((u * 2.2 + a) % 1) - 0.5) < 0.2) & (np.abs(v) < 0.75)))
            s.put(x, y + s.r(-0.006, 0.006), s.r(-0.3, 0.3), R, R * (0.78 if k == "f" else 1), disc(0.3), c, 0.011, gl=0.6, sink=0.85)
            x += R * 0.95
        y += R * 1.75


@tile(0.5, "#5b5f63", 0.5)
def gimbap(s):  # 꼬마김밥: 참기름 바른 작은 김밥을 켜켜이
    def one(x, y, a):
        n = s.r()
        c = lambda u, v, h: hx("#15170f") * (0.7 + 0.9 * nz(u * 0.5 + n, v * 0.12, 64))[..., None] + hx("#c8b98c") * 0.75 * (nz(u * 0.9 + n, v * 0.25 + n, 128, 2) > 0.9)[..., None]
        s.put(x, y, a, 0.048, 0.0125, lambda u, v: np.where(np.abs(u) < 1, np.sqrt(np.maximum(0, 1 - v * v)), -1) * np.where(np.abs(v) < 1, 1, -1), c, 0.024, gl=0.82, sink=0.35)

    for l in range(3):
        for i in range(6):
            for k in range(22):
                one(0.045 + i * 0.094 + s.r(-0.004, 0.004), k * 0.0245 + (l % 2) * 0.012, s.r(-0.07, 0.07))
    for i in range(6):  # 잘린 면이 보이는 줄
        for k in range(9):
            x, y = 0.045 + i * 0.094 + s.r(-0.02, 0.02), 0.03 + k * 0.055
            if s.r() < 0.8:
                w = lambda u, v, h: np.select([(np.hypot(u + 0.3, v) < 0.3)[..., None], (np.hypot(u - 0.3, v + 0.15) < 0.27)[..., None], (np.hypot(u - 0.05, v - 0.4) < 0.24)[..., None], (np.hypot(u, v) < 0.84)[..., None]], [hx("#e07a1c") * np.ones(u.shape + (3,)), hx("#e9c42c") * np.ones(u.shape + (3,)), hx("#3f7a28") * np.ones(u.shape + (3,)), hx("#efece0") * (0.8 + 0.3 * nz(u * 0.3, v * 0.3, 64))[..., None]], hx("#12140d"))
                s.put(x, y, s.r(0, 6), 0.0145, 0.0145, disc(0.2), w, 0.012, gl=0.55, sink=0.8)


@tile(0.5, "#a02712", 0.8)
def tteokbokki(s):
    s.C[:] = hx("#a8260d") * (0.75 + 0.5 * fb(s.X * 0.9, s.Y * 0.9, 16))[..., None]
    s.Hh[:] = 0.006 * fb(s.X * 0.7, s.Y * 0.7, 16)
    for i in range(150):
        c = two("#e2461a", "#b3280c", s, lambda u, v, h, a, b: fb(u * 0.2 + a, v * 0.2 + b, 8) + 0.3 * (1 - h))
        s.put(s.r(0, s.S), s.r(0, s.S), s.r(0, 6.3), s.r(0.03, 0.042), 0.0095, cap(0.24), c, 0.017, gl=0.93, sink=0.4)
    for i in range(16):
        s.put(s.r(0, s.S), s.r(0, s.S), s.r(0, 6.3), 0.032, 0.026, rbox(0.3, 0.5), tone("#d98a3c", s), 0.006, gl=0.8)
    s.heap(60, lambda x, y, a: s.put(x, y, a, 0.011, 0.004, cap(0.4), tone(s.pick(["#6f9a3a", "#cfd8a4"]), s), 0.004, gl=0.7))


@tile(0.5, "#77797a", 0.5)
def sundae(s):  # 순대: 통으로 말아 둔 것과 썬 것
    for l in range(2):
        for k in range(13):
            y = k * 0.041 + l * 0.02
            f = s.r(0, 6)
            sh = lambda u, v, f=f: np.where(np.abs(v + 0.35 * np.sin(u * 5 + f)) < 1, np.sqrt(np.maximum(0, 1 - (v + 0.35 * np.sin(u * 5 + f)) ** 2)), -1)
            s.put(0.25, y, 0, 0.3, 0.019, sh, two("#4a2a22", "#2a1512", s, lambda u, v, h, a, b: 1.1 * fb(u * 1.5 + a, v * 0.12 + b, 32) - 0.35 * (1 - h)), 0.034, gl=0.85, sink=0.4, reach=1.3)
    for k in range(34):
        c = lambda u, v, h, a=s.r(): np.where((np.hypot(u, v) < 0.84)[..., None], hx("#2c1713") + (hx("#b9a184") - hx("#2c1713")) * (nz(u * 0.4 + a, v * 0.4, 32) > 0.62)[..., None], hx("#6a4334"))
        s.put(s.r(0.02, 0.48), s.r(0.3, 0.5), s.r(0, 6), 0.021, 0.018, disc(0.15), c, 0.012, gl=0.7, sink=0.8)


@tile(0.6, "#6b6e70", 0.5)
def jokbal(s):
    s.C[:] = hx("#3a1408")
    s.heap(110, lambda x, y, a: s.put(x, y, a, s.r(0.06, 0.1), s.r(0.032, 0.045), lambda u, v: ball(u, v * (1 + 0.25 * u)), two("#9a4a1c", "#5a2009", s, lambda u, v, h, p, q: fb(u * 0.2 + p, v * 0.2 + q, 8) * 1.1 - 0.2 * h), 0.05, gl=0.95, sink=0.35))
    s.heap(30, lambda x, y, a: s.put(x, y, a, 0.034, 0.024, disc(0.2), two("#e9d2b0", "#a45a34", s, lambda u, v, h, p, q: sm(0.25, 0.8, np.hypot(u - 0.2, v)) * 0.9), 0.006, gl=0.8))


@tile(0.5, "#b9a47c", 0.3)
def mandu(s):  # 왕만두
    for x, y in s.grid(0.083, 0.076, 0.06):
        f = s.r(0, 6)
        sh = lambda u, v, f=f: np.where(np.hypot(u, v) < 1, np.sqrt(np.maximum(0, 1 - np.hypot(u, v) ** 2.4)) * (1 - 0.07 * (0.5 + 0.5 * np.sin(np.arctan2(v, u) * 16 + f + 3 * np.hypot(u, v))) * sm(0.9, 0.2, np.hypot(u, v))) - 0.16 * np.exp(-((np.hypot(u, v) / 0.16) ** 2)), -1)
        s.put(x, y, 0, 0.041, 0.041, sh, two("#f1ebdd", "#d8c7a6", s, lambda u, v, h, a, b: 0.5 * fb(u * 0.2 + a, v * 0.2 + b, 8) + 0.3 * (1 - h)), 0.04, gl=0.5)


@tile(0.5, "#6a4a20", 0.75)
def eomuk(s):  # 꼬치 어묵
    s.C[:] = hx("#8a6a35") * (0.8 + 0.4 * fb(s.X, s.Y, 16))[..., None]
    for k in range(17):
        x = 0.015 + k * 0.03
        for q in range(2):
            y = 0.12 + q * 0.27 + s.r(-0.02, 0.02)
            sh = lambda u, v: np.where((np.abs(u) < 1) & (np.abs(v) < 1), (1 - np.abs(v) ** 3) * (0.6 + 0.4 * np.abs(np.sin(u * 9.4))) * (1 - np.abs(u) ** 10), -1)
            s.put(x, y, 1.5708, 0.095, 0.0165, sh, two("#d9a35c", "#a8682a", s, lambda u, v, h, a, b: 0.9 * (1 - np.abs(np.sin(u * 9.4))) + 0.4 * fb(u * 0.2 + a, v * 0.2 + b, 8)), 0.018, gl=0.85)
            s.put(x, y - 0.12, 1.5708, 0.05, 0.0024, cap(0.1), "#d9c08a", 0.004, z=0.008, gl=0.3)


@tile(0.5, "#c9b48a", 0.3)
def twigim(s):  # 튀김: 오징어·고추·김말이·새우
    s.C[:] = hx("#7a4a14")
    for i in range(230):
        k = s.pick([0, 0, 1, 2, 2, 3])
        rx, ry = [(0.045, 0.012), (0.055, 0.02), (0.036, 0.017), (0.052, 0.014)][k]
        o = s.r()
        sh = lambda u, v, k=k, o=o, rx=rx, ry=ry: cap(min(0.9, ry / rx))(u + 0.05 * np.sin(v * 6 + o * 9), v + 0.18 * np.sin(u * 7 + o * 9)) * (0.72 + 0.5 * nz(u * 0.35 + o, v * 0.2, 64))
        c = two("#e0a03a", "#a9641a", s, lambda u, v, h, a, b: 1.2 * fb(u * 0.35 + a, v * 0.2 + b, 32) - 0.2)
        cc = (lambda u, v, h, c=c: mix(c(u, v, h), hx("#2d3a1c"), 0.8 * (np.abs(u) < 0.55) * (nz(u * 0.3, v * 0.2, 32) > 0.45))) if k == 2 else c
        s.put(s.r(0, s.S), s.r(0, s.S), s.r(-0.5, 0.5) + (1.57 if s.r() < 0.4 else 0), rx, ry, sh, cc, 0.024, gl=0.5, sink=0.5, reach=1.25)


@tile(0.5, "#8c2a12", 0.6)
def dakgangjeong(s):  # 닭강정
    def one(x, y, a):
        o = s.r()
        R = s.r(0.018, 0.03)
        s.put(x, y, a, R, R * s.r(0.7, 0.95), lambda u, v: ball(u * (1 + 0.12 * np.sin(v * 5 + o * 9)), v * (1 + 0.12 * np.sin(u * 6 + o * 7))) * (0.75 + 0.4 * nz(u * 0.3 + o, v * 0.3, 32)), two("#d0561a", "#7d1f08", s, lambda u, v, h, p, q: 1.1 * fb(u * 0.25 + p, v * 0.25 + q, 16) - 0.15), 0.034, gl=0.95, sink=0.45)

    s.heap(420, one)
    s.heap(300, lambda x, y, a: s.put(x, y, a, 0.0032, 0.0018, ball, "#f0dcae", 0.002, gl=0.4))
    s.heap(40, lambda x, y, a: s.put(x, y, a, 0.009, 0.005, ball, tone("#c08a4a", s), 0.007, gl=0.5))


@tile(0.55, "#4a3a2c", 0.6)
def hotteok(s):
    for l in range(2):
        for x, y in s.grid(0.125, 0.115, 0.1):
            c = two("#d8983e", "#8c4a14", s, lambda u, v, h, a, b: 0.95 * sm(0.38, 0.62, fb(u * 0.3 + a, v * 0.3 + b, 8)) + 0.2 * sm(0.8, 1, np.hypot(u, v)))
            s.put(x, y, 0, 0.058, 0.058, disc(0.35), c, 0.02, gl=0.75, sink=0.6)


@tile(0.5, "#6d7072", 0.45)
def kimchi(s):  # 배추김치
    def one(x, y, a):
        o = s.r()
        st = lambda u: sm(0.2, -0.5, u)
        c = lambda u, v, h: mix(mix(hx("#c0341a"), hx("#7a1408"), fb(u * 0.3 + o, v * 0.3, 32)), mix(hx("#efc9a0"), hx("#d8542c"), sm(0.35, 0.6, fb(u * 0.3 + o, v * 0.4, 16))), st(u) * 0.85)
        s.put(x, y, a, s.r(0.07, 0.12), s.r(0.025, 0.04), lambda u, v: leafy(u, v + 0.12 * np.sin(u * 5 + o * 9)), c, 0.022, gl=0.9, sink=0.4, reach=1.2)

    s.heap(190, one)
    s.heap(260, lambda x, y, a: s.put(x, y, a, 0.002, 0.0014, ball, "#a01608", 0.001, gl=0.6))


@tile(0.4, "#7a1a0a", 0.6)
def muchim(s):  # 빨간 무침 (오징어채·깍두기 섞음)
    for i in range(1100):
        if s.r() < 0.12:
            s.put(s.r(0, s.S), s.r(0, s.S), s.r(0, 6), 0.013, 0.011, rbox(0.3, 0.5), two("#e0602c", "#b02a10", s, lambda u, v, h, a, b: fb(u * 0.2 + a, v * 0.2 + b, 16)), 0.014, gl=0.9, sink=0.5)
        else:
            o = s.r(0, 6)
            s.put(s.r(0, s.S), s.r(0, s.S), s.r(0, 6), s.r(0.018, 0.034), 0.003, lambda u, v: cap(0.1)(u, v + 1.8 * np.sin(u * 2.4 + o)), tone(s.pick(["#c03a16", "#a82410", "#d4541f"]), s), 0.005, gl=0.85, sink=0.55, reach=1.5)
    s.heap(160, lambda x, y, a: s.put(x, y, a, 0.0024, 0.0014, ball, "#eed8a8", 0.0015, gl=0.4))


@tile(0.4, "#2e4418", 0.5)
def namul(s):  # 나물
    for i in range(1500):
        o = s.r(0, 6)
        s.put(s.r(0, s.S), s.r(0, s.S), s.r(0, 6), s.r(0.018, 0.036), s.r(0.0022, 0.005), lambda u, v: cap(0.12)(u, v + 1.5 * np.sin(u * 2.6 + o)), tone(s.pick(["#3d6420", "#2c4c16", "#56782c", "#8fa858"]), s), 0.005, gl=0.75, sink=0.5, reach=1.5)
    s.heap(120, lambda x, y, a: s.put(x, y, a, 0.0024, 0.0014, ball, "#eed8a8", 0.0015, gl=0.4))


@tile(0.4, "#2a1408", 0.7)
def jorim(s):  # 콩자반·연근조림·메추리알
    s.heap(900, lambda x, y, a: s.put(x, y, a, 0.0068, 0.005, ball, tone("#2a130a", s, 0.4), 0.008, gl=0.98, sink=0.5))
    for i in range(26):
        ho = lambda u, v: np.min([np.hypot(u - 0.58 * np.cos(k * 0.785), v - 0.58 * np.sin(k * 0.785)) for k in range(8)], 0)
        s.put(s.r(0, 0.24), s.r(0, 0.4), s.r(0, 6), 0.026, 0.026, lambda u, v: np.where(ho(u, v) > 0.16, disc(0.12)(u, v), -1), two("#a8652c", "#6a3210", s, lambda u, v, h, a, b: fb(u * 0.3 + a, v * 0.3 + b, 16)), 0.007, gl=0.95, sink=0.7)
    for i in range(60):
        s.put(s.r(0.27, 0.4), s.r(0, 0.4), s.r(0, 6), 0.0135, 0.011, ball, tone("#8a4a20", s), 0.021, gl=0.95, sink=0.4)


@tile(0.4, "#5a200c", 0.6)
def jeotgal(s):  # 젓갈
    s.C[:] = hx("#a82a12") * (0.7 + 0.6 * fb(s.X * 1.5, s.Y * 1.5, 32))[..., None]
    for i in range(900):
        o = s.r(0, 6)
        s.put(s.r(0, s.S), s.r(0, s.S), s.r(0, 6), s.r(0.008, 0.02), s.r(0.003, 0.006), lambda u, v: cap(0.3)(u, v + 0.8 * np.sin(u * 3 + o)), tone(s.pick(["#d4694a", "#c2341c", "#e6a58a", "#a01d0c"]), s), 0.006, gl=0.98, sink=0.5, reach=1.3)


@tile(0.5, "#d8d2c6", 0.35)
def songpyeon(s):
    cs = ["#f2eee4", "#e6a7b4", "#7d9a4e", "#e8cf77", "#a988b8"]
    for i in range(330):
        c = cs[int(s.g.integers(5))]
        s.put(s.r(0, s.S), s.r(0, s.S), s.r(0, 6), 0.026, 0.015, lambda u, v: np.where(v > -0.35 - 0.25 * (1 - u * u), ball(u, v * 0.92) - 0.1 * np.exp(-(((v + 0.3) / 0.12) ** 2)), -1), tone(c, s, 0.08), 0.022, gl=0.8, sink=0.45)


@tile(0.5, "#cdbb97", 0.3)
def injeolmi(s):  # 인절미·시루떡 켜켜이
    for i in range(12):
        for k in range(9):
            t = (i // 4) % 3
            c = [two("#d9b77a", "#c09a55", s, lambda u, v, h, a, b: fb(u * 0.6 + a, v * 0.6 + b, 128)), two("#efe9dc", "#8a3a34", s, lambda u, v, h, a, b: (np.abs(v) > 0.55) * 0.9 + 0.3 * nz(u * 0.6 + a, v * 0.6, 128)), two("#6f8a45", "#d9c58a", s, lambda u, v, h, a, b: 0.8 * (nz(u * 0.6 + a, v * 0.6 + b, 64) > 0.72))][t]
            s.put(0.022 + i * 0.042 + s.r(-0.002, 0.002), 0.03 + k * 0.057 + s.r(-0.003, 0.003), s.r(-0.06, 0.06), 0.019, 0.026, rbox(0.25, 0.5, 0.25), c, 0.024 + 0.01 * s.r(), gl=0.2)


@tile(0.5, "#3c3c3e", 0.7)
def yukhoe(s):  # 육회 접시 (붉은 고기채 + 노른자)
    s.C[:] = hx("#e8e6e0")
    for i in range(1300):
        o = s.r(0, 6)
        a, R = s.r(0, 6.28), 0.2 * np.sqrt(s.r())
        s.put(0.25 + R * np.cos(a), 0.25 + R * np.sin(a), s.r(0, 6), s.r(0.016, 0.03), 0.0032, lambda u, v: cap(0.12)(u, v + 1.4 * np.sin(u * 2.4 + o)), tone(s.pick(["#a81c1c", "#8c1214", "#c23a34"]), s), 0.005, gl=0.9, sink=0.6, reach=1.5)
    s.put(0.25, 0.25, 0, 0.026, 0.026, ball, "#eb9a14", 0.018, gl=1.0)
    s.heap(200, lambda x, y, a: s.put(x, y, a, 0.0024, 0.0014, ball, "#f0dcae", 0.0015, gl=0.4))


# ═════════ 생선·해물
def ice(s, n=900):
    s.C[:] = hx("#c9d3d8")
    s.G[:] = 0.8
    for i in range(n):
        s.put(s.r(0, s.S), s.r(0, s.S), s.r(0, 6), s.r(0.006, 0.014), s.r(0.005, 0.011), rbox(0.4, 0.6), tone(s.pick(["#dfe8ec", "#c2d0d8", "#f0f5f7"]), s, 0.12), 0.008, gl=0.95, sink=0.6)


def fish(s, x, y, a, l, d, back, belly, spots=None, th=0.05, gl=0.92, stripe=0):
    o = s.r()
    B, W = hx(back), hx(belly)

    def c(u, v, h):
        t = (u + 1) / 2
        q = sm(-0.15, 0.35, v + 0.08 * np.sin(u * 5))
        r = mix(B, W, q) * (0.85 + 0.3 * nz(u * 0.5 + o, v * 0.25, 128))[..., None]
        if stripe:
            r = mix(r, B * 0.35, (np.sin(u * 40 + 5 * np.sin(v * 5 + u * 7)) > 0.2) * (v < 0.05) * (t > 0.2) * (t < 0.85) * 0.8)
        if spots:
            r = mix(r, hx(spots), (nz(u * 0.4 + o, v * 0.3, 32) > 0.72) * 0.7)
        r = mix(r, B * 0.4, 0.6 * np.exp(-(((t - 0.2 + 0.05 * v * v) / 0.012) ** 2)))
        e = np.hypot((t - 0.085) * 2 * l, (v + 0.1) * d)
        r = np.where((e < 0.0085)[..., None], hx("#e6e2c8"), r)
        r = np.where((e < 0.0055)[..., None], hx("#0a0a0c"), r)
        return np.where((t > 0.82)[..., None], r * 0.55, r)

    s.put(x, y, a, l, d, fishy(), c, th, gl=gl, sink=0.3)


@tile(0.7)
def godeungeo(s):  # 고등어·삼치
    ice(s)
    for r in range(3):
        for k in range(11):
            fish(s, 0.12 + r * 0.24 + s.r(-0.012, 0.012), k * 0.068 + s.r(-0.004, 0.004), s.r(-0.08, 0.08), 0.15, 0.036, "#2f4a58", "#dfe4e4", th=0.05, stripe=1)


@tile(0.7)
def galchi(s):  # 은갈치
    ice(s, 700)
    for k in range(17):
        y = 0.02 + k * 0.042
        o = s.r(0, 6)
        c = lambda u, v, h, o=o: np.array([0.62, 0.66, 0.7]) * (0.75 + 0.6 * nz(u * 0.7 + o, v * 0.1, 64) + 0.35 * np.exp(-(((v - 0.1) / 0.3) ** 2)))[..., None] * (1 - 0.5 * np.exp(-(((v + 0.86) / 0.1) ** 2)))[..., None]
        s.put(0.35 + s.r(-0.08, 0.08), y, s.r(-0.03, 0.03), 0.4, 0.026, lambda u, v, o=o: np.where((np.abs(u) < 1) & (np.abs(v + 0.4 * np.sin(u * 3 + o)) < 1), np.sqrt(np.maximum(0, 1 - (v + 0.4 * np.sin(u * 3 + o)) ** 2)), -1), c, 0.018, gl=1.0, sink=0.4, reach=1.2)


@tile(0.7)
def gwangeo(s):  # 가자미·광어
    ice(s, 700)
    for x, y in s.grid(0.2, 0.15, 0.08):
        fish(s, x, y, s.r(-0.35, 0.35), s.r(0.12, 0.15), 0.075, s.pick(["#6b5a3e", "#7a6846", "#54492f"]), "#8f8060", spots="#e8dcc0", th=0.022)


@tile(0.7)
def ureok(s):  # 우럭·도미
    ice(s, 700)
    for r in range(3):
        for k in range(7):
            red = (r + k) % 3 == 0
            fish(s, 0.12 + r * 0.235 + s.r(-0.01, 0.01), 0.03 + k * 0.105, s.r(-0.12, 0.12), 0.14, 0.062, "#d46a5c" if red else "#3a3f3d", "#f0cfc4" if red else "#8d9088", th=0.055)


@tile(0.7)
def ojingeo(s):  # 오징어
    ice(s, 700)
    for r in range(2):
        for k in range(8):
            x, y = 0.2 + r * 0.33 + s.r(-0.01, 0.01), 0.04 + k * 0.088
            o = s.r()
            c = lambda u, v, h, o=o: mix(hx("#e9dcd6"), hx("#8a3f3a"), 0.75 * sm(0.45, 0.75, nz(u * 0.6 + o, v * 0.5, 128) * 0.6 + 0.5 * h * nz(u * 0.2 + o, v * 0.2, 8)))
            for t in range(9):
                f = s.r(0, 6)
                s.put(x + 0.115, y + (t - 4) * 0.005, (t - 4) * 0.05, 0.06, 0.0052, lambda u, v, f=f: cap(0.1)(u, v + 1.2 * np.sin(u * 3 + f)), c, 0.008, gl=0.98, reach=1.4)
            s.put(x, y, 0, 0.11, 0.034, lambda u, v: np.where((u > -0.98) & (u < 0.62), np.where(np.abs(v) < np.where(u < -0.35, (u + 1) * 1.55, 0.62), np.sqrt(np.maximum(0, 1 - (v / np.where(u < -0.35, (u + 1) * 1.55 + 1e-3, 0.62)) ** 2)) * np.where(u < -0.35, 0.55, 1), -1), -1), c, 0.03, gl=0.98)
            s.put(x + 0.078, y, 0, 0.022, 0.017, ball, c, 0.022, gl=0.98)
            s.put(x + 0.082, y + 0.011, 0, 0.0055, 0.0055, ball, "#15161a", 0.007, gl=1)


@tile(0.6, "#a33a2c", 0.9)
def muneo(s):  # 삶은 문어
    for x, y in s.grid(0.15, 0.13, 0.12):
        for t in range(8):
            a = t * 0.785 + s.r(-0.2, 0.2)
            for k in range(26):
                q = k / 25
                b = a + 1.7 * q * q * (1 if t % 2 else -1)
                R = 0.02 + 0.13 * q
                s.put(x + R * np.cos(b), y + R * np.sin(b), b, 0.017 * (1 - 0.72 * q), 0.017 * (1 - 0.72 * q), ball, two("#a8352a", "#5e1418", s, lambda u, v, h, p, w: fb(u * 0.3 + p, v * 0.3 + w, 16)), 0.026 * (1 - 0.6 * q), gl=0.98, sink=0.3)
        s.put(x, y, 0, 0.045, 0.04, ball, two("#9a2c28", "#54101a", s, lambda u, v, h, p, w: fb(u * 0.3 + p, v * 0.3 + w, 16)), 0.05, gl=0.98)


@tile(0.6, "#9fb0b8", 0.8)
def crab(s):  # 대게·꽃게
    ice(s, 500)
    for i in range(30):
        x, y, a = s.r(0, 0.6), s.r(0, 0.6), s.r(0, 6.28)
        col = s.pick(["#c85a24", "#b8481c", "#a85a34"])
        c = lambda: two(col, "#e8b48a", s, lambda u, v, h, p, w: 0.7 * sm(0.55, 0.8, fb(u * 0.3 + p, v * 0.3 + w, 16)))
        for sd in (1, -1):
            for t in range(4):
                b = a + sd * (0.55 + t * 0.42)
                p = np.array([x + 0.035 * np.cos(b), y + 0.035 * np.sin(b)])
                for k, (ln, w) in enumerate(((0.032, 0.0075), (0.026, 0.006), (0.02, 0.004))):
                    q = p + 2 * ln * np.array([np.cos(b), np.sin(b)]) * 0.92
                    s.put((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, b, ln, w, cap(w / ln), c(), 0.013, gl=0.75, sink=0.4)
                    p = q
                    b += sd * 0.75
        s.put(x, y, a, 0.05, 0.056, lambda u, v: np.where(np.hypot(u, v) < 1, np.sqrt(np.maximum(0, 1 - np.hypot(u, v) ** 3)) * (0.85 + 0.2 * nz(u * 0.3, v * 0.3, 32)), -1), c(), 0.035, gl=0.75, sink=0.6)


@tile(0.4, "#6a7074", 0.8)
def jogae(s):  # 조개·바지락
    s.heap(520, lambda x, y, a: s.put(x, y, a, s.r(0.016, 0.024), s.r(0.013, 0.018), lambda u, v: ball(u, v) * (0.93 + 0.07 * np.sin(np.hypot(u, v + 0.9) * 34)), (lambda q: lambda u, v, h: q(u, v, h) * (0.72 + 0.5 * (0.5 + 0.5 * np.sin(np.hypot(u, v + 0.9) * 24 + 2 * nz(u * 0.2, v * 0.2, 8))))[..., None])(tone(s.pick(["#b9a98a", "#8d8272", "#d6cbb2", "#5e5a54"]), s, 0.2)), 0.02, gl=0.85, sink=0.4))


@tile(0.4, "#7a5648", 0.8)
def saeu(s):  # 새우
    def one(x, y, a):
        c = two("#e9b79a", "#c8765a", s, lambda u, v, h, p, q: 0.5 + 0.5 * np.sin(np.arctan2(v, u) * 13))
        sh = lambda u, v: np.where((np.hypot(u, v) < 1) & (np.hypot(u, v) > 0.42) & (np.arctan2(v, u) > -1.9), np.sqrt(np.maximum(0, 1 - ((np.hypot(u, v) - 0.71) / 0.29) ** 2)), -1)
        s.put(x, y, a, 0.026, 0.026, sh, c, 0.014, gl=0.95, sink=0.4)

    s.heap(420, one)


@tile(0.4, "#8a3a14", 0.9)
def meongge(s):  # 멍게
    def one(x, y, a):
        o = s.r()
        R = s.r(0.028, 0.038)
        s.put(x, y, a, R, R * 0.8, lambda u, v: ball(u, v) * (0.7 + 0.55 * nz(u * 0.12 + o, v * 0.12, 32)), two("#d8481a", "#e8932c", s, lambda u, v, h, p, q: sm(0.5, 0.8, nz(u * 0.12 + o, v * 0.12, 32))), 0.055, gl=0.97, sink=0.4)

    s.heap(130, one)


@tile(0.5, "#b8a88a", 0.3)
def myeolchi(s):  # 마른 멸치
    s.heap(2600, lambda x, y, a: s.put(x, y, a, s.r(0.016, 0.024), 0.0032, spindle(0.7, -0.15), two("#c9cdd0", "#77746e", s, lambda u, v, h, p, q: sm(0.0, -0.5, v) * 0.8 + 0.5 * (u < -0.8)), 0.005, gl=0.75, sink=0.55))


@tile(0.6, "#c9a878", 0.3)
def dried_squid(s):  # 마른오징어 겹쳐 놓음
    for l in range(3):
        for r in range(2):
            for k in range(6):
                x, y = 0.17 + r * 0.3 + s.r(-0.02, 0.02), 0.05 + k * 0.105 + l * 0.03
                o = s.r()
                c = two("#dcae72", "#a8683a", s, lambda u, v, h, p, q: 1.1 * fb(u * 0.4 + p, v * 0.4 + q, 32) - 0.1)
                for t in range(7):
                    f = s.r(0, 6)
                    s.put(x + 0.115, y + (t - 3) * 0.008, (t - 3) * 0.1, 0.045, 0.004, lambda u, v, f=f: cap(0.1)(u, v + 1.4 * np.sin(u * 3 + f)), c, 0.004, reach=1.4, gl=0.35)
                s.put(x, y, s.r(-0.08, 0.08), 0.1, 0.055, lambda u, v: np.where((u > -1) & (u < 0.9) & (np.abs(v) < np.where(u < -0.35, (u + 1) * 1.5, 0.82 - 0.06 * np.sin(u * 9))), 0.7 + 0.3 * nz(u * 0.2, v * 0.2, 8), -1), c, 0.006, gl=0.4, sink=0.85)


@tile(0.6, "#b89a6a", 0.3)
def bugeo(s):  # 황태·북어
    for l in range(3):
        for r in range(2):
            for k in range(9):
                fish(s, 0.15 + r * 0.3 + s.r(-0.02, 0.02), k * 0.07 + l * 0.024, s.r(-0.1, 0.1) + 3.14 * (k % 2), 0.17, 0.032, "#a5793e", "#d9b678", th=0.028, gl=0.25)


@tile(0.5, "#16201a", 0.4)
def gim(s):  # 김·미역 묶음
    for r in range(3):
        for k in range(3):
            z = 0.0
            for l in range(7):
                s.put(0.085 + r * 0.17 + s.r(-0.004, 0.004), 0.085 + k * 0.17 + s.r(-0.004, 0.004), s.r(-0.03, 0.03), 0.078, 0.078, rbox(0.02, 0.3, 0.02), two("#1c2a20", "#0c1210", s, lambda u, v, h, a, b: fb(u * 0.6 + a, v * 0.6 + b, 64)), 0.005, z=z, gl=0.6)
                z += 0.005
            s.put(0.085 + r * 0.17, 0.085 + k * 0.17, 0, 0.08, 0.012, rbox(0.2, 0.3, 0.05), "#c23a2a" if (r + k) % 2 else "#e8d9a0", 0.002, gl=0.4)


# ═════════ 곡물·가루
def grain(s, cols, rx, ry, n, th, gl=0.4, bump=0.03):
    s.Hh[:] = bump * fb(s.X * 0.5, s.Y * 0.5, 4)
    s.C[:] = hx(cols[0]) * 0.5
    for i in range(n):
        s.put(s.r(0, s.S), s.r(0, s.S), s.r(0, 6), rx * s.r(0.85, 1.15), ry * s.r(0.85, 1.15), ball, tone(s.pick(cols), s, 0.12, 8), th, gl=gl, sink=0.6)


@tile(0.3)
def rice(s):
    grain(s, ["#efe9da", "#e4dcc6", "#f6f2e8"], 0.0042, 0.0021, 9000, 0.0035, 0.5)


@tile(0.3)
def beans(s):  # 서리태·팥
    grain(s, ["#141214", "#1d1a1c", "#0c0b0d"], 0.0062, 0.0048, 3600, 0.008, 0.75)


@tile(0.3)
def redbean(s):
    grain(s, ["#6e1c1a", "#5a1414", "#842a24"], 0.0052, 0.0038, 4600, 0.007, 0.7)


@tile(0.3)
def mixgrain(s):
    grain(s, ["#d9c48c", "#b98a4a", "#8a5a34", "#e8dcb8", "#6e7a3a", "#2a1a1c", "#c97a3a"], 0.0044, 0.0030, 7200, 0.005, 0.45)


@tile(0.4)
def gochu(s):  # 마른 고추
    s.C[:] = hx("#4a0a06")
    s.heap(620, lambda x, y, a: s.put(x, y, a, s.r(0.035, 0.05), s.r(0.0085, 0.012), (lambda o: lambda u, v: spindle(0.45, 0.35)(u, v + 0.5 * np.sin(u * 2 + o)) * (0.75 + 0.45 * nz(u * 0.3 + o, v * 0.08, 32)))(s.r(0, 6)), (lambda c: lambda u, v, h: np.where((u < -0.86)[..., None], hx("#8a8a4a"), c(u, v, h)))(two("#a81410", "#5e0806", s, lambda u, v, h, p, q: fb(u * 0.3 + p, v * 0.1 + q, 32))), 0.016, gl=0.9, sink=0.4, reach=1.2))


@tile(0.4, "#a81a0c", 0.05)
def gochugaru(s):  # 고춧가루 무더기
    r = np.hypot(s.X - 0.2, s.Y - 0.2)
    s.Hh[:] = 0.13 * np.maximum(0, 1 - r / 0.27) + 0.004 * fb(s.X * 2, s.Y * 2, 64) + 0.012 * fb(s.X, s.Y, 8)
    s.C[:] = mix(hx("#b8200e"), hx("#7a0e08"), nz(s.X * 2.5, s.Y * 2.5, 256))
    s.C[nz(s.X * 2.5, s.Y * 2.5, 256, 9) > 0.93] = hx("#e8a04a")


@tile(0.4)
def garlic(s):  # 마늘
    s.C[:] = hx("#8a7a62")
    s.heap(150, lambda x, y, a: s.put(x, y, a, 0.026, 0.0245, lambda u, v: ball(u, v) * (0.88 + 0.12 * np.cos(np.arctan2(v, u) * 8)) + 0.12 * np.exp(-((np.hypot(u, v) / 0.12) ** 2)) * (np.hypot(u, v) < 1), two("#efe6d8", "#b08a9a", s, lambda u, v, h, p, q: 0.6 * (0.5 + 0.5 * np.cos(np.arctan2(v, u) * 22 + 3 * p)) * sm(0.2, 0.9, np.hypot(u, v))), 0.042, gl=0.35, sink=0.4))


@tile(0.3)
def daechu(s):  # 대추·견과
    s.C[:] = hx("#2a0a06")
    s.heap(760, lambda x, y, a: s.put(x, y, a, 0.0135, 0.0095, (lambda o: lambda u, v: ball(u, v) * (0.72 + 0.5 * nz(u * 0.2 + o, v * 0.2, 32)))(s.r()), tone(s.pick(["#6e1a10", "#54100c", "#84281a"]), s), 0.017, gl=0.8, sink=0.4))


@tile(0.3)
def nuts(s):  # 밤·호두·땅콩
    s.C[:] = hx("#3a2412")
    for i in range(520):
        k = s.r()
        if k < 0.45:
            s.put(s.r(0, 0.3), s.r(0, 0.3), s.r(0, 6), 0.0155, 0.014, ball, two("#5a2a12", "#c79a68", s, lambda u, v, h, p, q: sm(0.45, 0.6, v)), 0.02, gl=0.9, sink=0.4)
        elif k < 0.75:
            s.put(s.r(0, 0.3), s.r(0, 0.3), s.r(0, 6), 0.0165, 0.015, (lambda o: lambda u, v: ball(u, v) * (0.75 + 0.4 * nz(u * 0.3 + o, v * 0.3, 32)))(s.r()), tone("#b98a54", s), 0.027, gl=0.35, sink=0.4)
        else:
            s.put(s.r(0, 0.3), s.r(0, 0.3), s.r(0, 6), 0.016, 0.0065, lambda u, v: cap(0.45)(u, v * (1.12 - 0.25 * np.cos(u * 5))), tone("#d3b07a", s), 0.012, gl=0.3, sink=0.4)


# ═════════ 과일·채소
def fruit(s, R, cols, rows=2, jit=0.06, gl=0.6, th=None, pat=None, stem="#5a4a2a", tilt=0.5):
    for l in range(rows):
        for x, y in s.grid(R * 2.02, R * 1.78, jit):
            o = s.r()
            c0 = s.pick(cols)
            c = two(c0[0], c0[1], s, pat or (lambda u, v, h, p, q: sm(0.35, 0.8, fb(u * 0.22 + p, v * 0.22 + q, 8))))
            a = s.r(0, 6.28)
            q = s.r(0.0, tilt)
            cc = (lambda u, v, h, c=c, q=q: mix(c(u, v, h), hx(stem) * 0.6, np.exp(-(((np.hypot(u - q, v)) / 0.11) ** 2)))) if stem else c
            s.put(x + l * R, y + l * R * 0.9, a, R, R, lambda u, v, q=q: ball(u, v) - 0.13 * np.exp(-((np.hypot(u - q, v) / 0.17) ** 2)) * (np.hypot(u, v) < 1) * (1 if stem else 0), cc, th or R * 1.7, gl=gl, sink=0.25)


@tile(0.6)
def apple(s):
    fruit(s, 0.041, [("#b3161c", "#d8983e"), ("#a01018", "#c8502c"), ("#b8201c", "#e0b04a")], gl=0.85)


@tile(0.6)
def pear(s):
    fruit(s, 0.05, [("#c79a4a", "#a87830"), ("#d0a658", "#b28338")], gl=0.4, tilt=0.15, pat=lambda u, v, h, p, q: 0.6 * (nz(u * 0.5 + p, v * 0.5 + q, 128) > 0.7) + 0.3 * fb(u * 0.2 + p, v * 0.2, 8))


@tile(0.5)
def tangerine(s):
    fruit(s, 0.031, [("#ec7a10", "#e8960f"), ("#e86c0c", "#f09418"), ("#ee8a14", "#c9a21c")], rows=3, gl=0.75, stem="#5a7a2a")


@tile(0.6)
def hallabong(s):  # 한라봉: 꼭지가 볼록
    for l in range(2):
        for x, y in s.grid(0.096, 0.086, 0.06):
            q = s.r(0.1, 0.5)
            s.put(x + l * 0.045, y + l * 0.04, s.r(0, 6.28), 0.046, 0.044, lambda u, v, q=q: ball(u, v) + 0.24 * np.exp(-((np.hypot(u - q, v) / 0.24) ** 2)) * (np.hypot(u, v) < 1), (lambda c, q: lambda u, v, h: mix(c(u, v, h), hx("#4a6a24"), np.exp(-(((np.hypot(u - q, v)) / 0.09) ** 2))))(two("#ea7a0e", "#f0a01c", s, lambda u, v, h, p, w: fb(u * 0.5 + p, v * 0.5 + w, 64)), q), 0.075, gl=0.7, sink=0.25)


@tile(0.6)
def persimmon(s):
    fruit(s, 0.039, [("#e0601a", "#e88a2a"), ("#d8501a", "#e6742a")], gl=0.85, stem="#6a6a34")


@tile(0.4)
def strawberry(s):
    s.C[:] = hx("#5a0c10")
    s.heap(560, lambda x, y, a: s.put(x, y, a, 0.021, 0.0155, lambda u, v: np.where((np.abs(u) < 1) & (np.abs(v) < np.sqrt(np.maximum(0, 1 - u * u)) * (1 - 0.28 * u)), np.sqrt(np.maximum(0, 1 - u * u - (v / (1 - 0.28 * np.clip(u, -1, 1))) ** 2)), -1), (lambda c: lambda u, v, h: np.where((u < -0.68)[..., None], hx("#4a8a2a") * (0.7 + 0.6 * nz(u * 0.5, v * 0.5, 64))[..., None], mix(c(u, v, h), hx("#e8c05a"), 0.8 * (np.abs(np.sin(u * 13) * np.sin(v * 11 + (np.floor(u * 4.14) % 2) * 1.57)) > 0.93))))(two("#c8141a", "#e2483a", s, lambda u, v, h, p, q: fb(u * 0.2 + p, v * 0.2 + q, 8))), 0.029, gl=0.95, sink=0.35))


@tile(0.5)
def grape(s):
    s.C[:] = hx("#1c1426")
    for i in range(34):
        x, y = s.r(0.02, 0.48), s.r(0.02, 0.48)
        col = s.pick([("#2a1838", "#4a2a5a"), ("#1c1428", "#3a2450"), ("#7a9a34", "#a4bc54")])
        for k in range(46):
            a, R = s.r(0, 6.28), 0.07 * np.sqrt(s.r())
            s.put(x + R * np.cos(a), y + 1.25 * R * np.sin(a), 0, 0.0125, 0.0125, ball, two(col[0], col[1], s, lambda u, v, h, p, q: fb(u * 0.3 + p, v * 0.3 + q, 16)), 0.02 + 0.012 * (1 - R / 0.07), gl=0.8, sink=0.3)


@tile(0.6)
def banana(s):
    s.C[:] = hx("#b89a3a")
    for i in range(26):
        x, y, a = s.r(0, 0.6), s.r(0, 0.6), s.pick([0.2, -0.2, 3.3, 2.9]) + s.r(-0.2, 0.2)
        for k in range(6):
            q = (k - 2.5) * 0.022
            s.put(x - q * np.sin(a), y + q * np.cos(a), a, 0.085, 0.017, lambda u, v: cap(0.2)(u, v + 1.5 * (u * u - 0.35)), two("#e8c22c", "#8a7a1c", s, lambda u, v, h, p, w: 0.8 * sm(0.86, 0.97, np.abs(u)) + 0.25 * fb(u * 0.3 + p, v * 0.1 + w, 16)), 0.032, gl=0.6, sink=0.3, reach=1.35)


@tile(0.8)
def cabbage(s):  # 배추
    for r in range(3):
        for k in range(5):
            x, y = 0.13 + r * 0.27 + s.r(-0.01, 0.01), 0.07 + k * 0.165 + (r % 2) * 0.05
            o = s.r()
            c = lambda u, v, h, o=o: mix(mix(hx("#5a8a2c"), hx("#a8c45a"), sm(0.3, 0.8, nz(u * 0.25 + o, v * 0.35, 32))), hx("#eef0dc"), np.clip(sm(0.0, 0.9, u) * 0.95 + 0.35 * (np.abs(np.sin(v * 7 + 2 * np.sin(u * 3))) < 0.16), 0, 1))
            s.put(x, y, s.r(-0.12, 0.12), 0.145, 0.082, lambda u, v, o=o: np.where((np.abs(u) < 1) & (np.abs(v) < np.sqrt(np.maximum(0, 1 - np.abs(u) ** 3)) * (0.86 + 0.1 * np.sin(u * 14 + o * 9))), np.sqrt(np.maximum(0, 1 - np.minimum(1, u * u * 0.8 + v * v))) * (0.85 + 0.25 * nz(u * 0.2 + o, v * 0.35, 32)) + 0.05, -1), c, 0.13, gl=0.6, sink=0.2)


@tile(0.8)
def radish(s):  # 무
    for r in range(2):
        for k in range(9):
            x, y = 0.24 + r * 0.38 + s.r(-0.02, 0.02), 0.04 + k * 0.092
            c = two("#eeece0", "#8fae55", s, lambda u, v, h, p, q: sm(-0.1, -0.75, u + 0.1 * nz(p, v * 0.2, 8)) + 0.12 * nz(u * 0.6 + p, v * 0.05, 64))
            for t in range(7):
                s.put(x - 0.17 - s.r(0, 0.04), y + s.r(-0.03, 0.03), 3.14 + s.r(-0.5, 0.5), 0.07, 0.012, leafy, tone(s.pick(["#4a7a28", "#5f9034", "#3a6420"]), s), 0.012, gl=0.5)
            s.put(x, y, s.r(-0.05, 0.05), 0.14, 0.041, lambda u, v: np.where((np.abs(u) < 1) & (np.abs(v) < np.maximum(0, 1 - np.abs(u) ** 5) ** 0.5 * (1 - 0.18 * u)), np.sqrt(np.maximum(0, 1 - (v / (np.maximum(1e-3, np.maximum(0, 1 - np.abs(u) ** 5) ** 0.5 * (1 - 0.18 * u)))) ** 2)), -1), c, 0.078, gl=0.65, sink=0.2)


@tile(0.5, "#2a4a18")
def greens(s):  # 시금치·상추
    def one(x, y, a):
        c0 = s.pick(["#3d7a24", "#2c5e1a", "#569634", "#6fae44", "#7a3440"] if s.r() < 0.25 else ["#3d7a24", "#2c5e1a", "#569634"])
        c = two(c0, "#c4d890", s, lambda u, v, h, p, q: 0.75 * np.exp(-((v / 0.05) ** 2)) + 0.4 * (np.abs(np.sin(np.abs(v) * 10 - u * 9)) > 0.96))
        s.put(x, y, a, s.r(0.04, 0.07), s.r(0.022, 0.038), leafy, c, 0.018, gl=0.6, sink=0.45)

    s.heap(520, one)


@tile(0.8)
def daepa(s):  # 대파 단
    s.C[:] = hx("#3a5a24")
    for b in range(5):
        y0 = 0.08 + b * 0.165
        for k in range(34):
            o = s.r(0, 6)
            c = lambda u, v, h, o=o: mix(hx("#efeedd"), mix(hx("#6a9a3c"), hx("#2f5e24"), sm(0.0, 0.9, u)), sm(-0.62, -0.18, u)) * (0.75 + 0.5 * nz(u * 0.2 + o, v * 0.2, 16))[..., None]
            s.put(0.4 + s.r(-0.03, 0.03), y0 + s.r(-0.055, 0.055), s.r(-0.05, 0.05), 0.4, 0.0098, lambda u, v, o=o: cap(0.03)(u, v + 0.9 * np.sin(u * 2.4 + o) * sm(-0.3, 1, u)), c, 0.02, gl=0.6, sink=0.4, reach=1.1)
        for x in (0.17, 0.5):
            s.put(x, y0, 1.5708, 0.066, 0.006, rbox(0.4), "#c42a20", 0.004, gl=0.5)


@tile(0.6)
def onion(s):
    fruit(s, 0.04, [("#b8641e", "#d89a4a"), ("#a8561a", "#cf8c3c")], gl=0.7, tilt=0.2, stem="#8a6a3a", pat=lambda u, v, h, p, q: 0.75 * (0.5 + 0.5 * np.sin(np.arctan2(v, u - 0.25) * 18 + 6 * p)) * nz(u * 0.2 + p, v * 0.2, 16))


@tile(0.6)
def potato(s):  # 감자·고구마
    for i in range(210):
        sw = i % 21 > 11
        R = s.r(0.03, 0.045)
        c = tone("#8a3440" if sw else "#b99258", s, 0.18, 64)
        s.put(s.r(0.3, 0.6) if sw else s.r(0, 0.32), s.r(0, 0.6), s.r(0, 6), R * (1.55 if sw else 1.15), R * 0.8, (lambda o: lambda u, v: (spindle(0.55)(u, v) if sw else ball(u, v)) * (0.88 + 0.2 * nz(u * 0.1 + o, v * 0.1, 16)))(s.r()), c, 0.055, gl=0.25, sink=0.3)


@tile(0.6)
def carrot(s):
    s.C[:] = hx("#8a4a1c")
    s.heap(120, lambda x, y, a: s.put(x, y, s.r(-0.35, 0.35) + (3.14 if s.r() < 0.3 else 0), 0.09, 0.021, spindle(0.35, 0.45), two("#d8601a", "#a8420e", s, lambda u, v, h, p, q: 0.8 * (np.abs(np.sin(u * 30 + 5 * p)) > 0.93) + 0.3 * fb(u * 0.3 + p, v * 0.1, 16)), 0.038, gl=0.5, sink=0.35, reach=1.15))


@tile(0.6)
def cucumber(s):  # 오이·애호박
    for r in range(2):
        for k in range(20):
            z = k % 10 > 5
            c = two("#2f5e22" if not z else "#7fae4a", "#8fb85a" if not z else "#c0d488", s, lambda u, v, h, p, q: 0.7 * sm(0.4, 0.8, 0.5 + 0.5 * np.sin(v * 9 + 4 * p)) * nz(u * 0.8 + p, v * 0.3 + q, 128))
            s.put(0.15 + r * 0.3 + s.r(-0.01, 0.01), 0.014 + k * 0.031, s.r(-0.05, 0.05), 0.135, 0.0185 if not z else 0.027, lambda u, v: cap(0.16)(u, v + 0.25 * (u * u - 0.3)), c, 0.034, gl=0.75, sink=0.3, reach=1.1)


@tile(0.4)
def chili(s):  # 풋고추·홍고추
    s.C[:] = hx("#26441a")
    s.heap(430, lambda x, y, a: s.put(x, y, a, s.r(0.034, 0.05), 0.0085, (lambda o: lambda u, v: spindle(0.4, 0.4)(u, v + 0.6 * np.sin(u * 2 + o)))(s.r(0, 6)), tone(s.pick(["#3f7a22", "#2f6418", "#4f8c2c"]) if x < 0.24 else s.pick(["#c0181a", "#a81014"]), s, 0.15), 0.015, gl=0.95, sink=0.4, reach=1.25))


@tile(0.5)
def mushroom(s):  # 표고·느타리
    s.C[:] = hx("#3a2c1e")
    s.heap(300, lambda x, y, a: s.put(x, y, a, s.r(0.022, 0.036), s.r(0.02, 0.032), ball, two("#7a5230", "#d9c09a", s, lambda u, v, h, p, q: 0.85 * (nz(u * 0.12 + p, v * 0.12 + q, 32) > 0.6) * (np.hypot(u, v) < 0.9) + 0.3 * sm(0.7, 1, np.hypot(u, v))), 0.026, gl=0.3, sink=0.45))


@tile(0.5)
def tofu(s):  # 두부·메밀묵 판
    for r in range(5):
        for k in range(4):
            m = r >= 3
            s.put(0.05 + r * 0.1, 0.064 + k * 0.125, 0, 0.0475, 0.0595, rbox(0.06, 0.5, 0.08), two("#f0ead6" if not m else "#8a7a6a", "#ddd0b0" if not m else "#6a5c50", s, lambda u, v, h, p, q: fb(u * 0.5 + p, v * 0.5 + q, 64) + 0.5 * (np.abs(np.sin(u * 3.1)) < 0.05)), 0.045, gl=0.75, z=0)


@tile(0.5)
def eggs(s):
    s.C[:] = hx("#8d8f92")
    for x, y in s.grid(0.05, 0.05, 0.02, odd=False):
        s.put(x + 0.025, y + 0.025, s.r(0, 6), 0.0225, 0.0215, ball, tone(s.pick(["#d9a074", "#c98c60", "#e4b48c"]), s, 0.08, 128), 0.05, z=0.0, gl=0.4)


@tile(0.6, "#2a4a1c")
def flowers(s):  # 꽃다발
    for i in range(420):
        s.put(s.r(0, 0.6), s.r(0, 0.6), s.r(0, 6), 0.04, 0.012, leafy, tone(s.pick(["#3a6a28", "#2a5020", "#5a8a3a"]), s), 0.012, gl=0.4)
    for i in range(130):
        x, y = s.r(0, 0.6), s.r(0, 0.6)
        c = s.pick(["#d8324a", "#f0e8e4", "#e8a0b8", "#e8c02c", "#b45ac0", "#f07a2c", "#c01830"])
        R = s.r(0.018, 0.032)
        for l in range(3):
            n = 6 - l
            for k in range(n):
                a = k * 6.283 / n + l * 0.5
                q = R * (0.62 - l * 0.2)
                s.put(x + q * np.cos(a), y + q * np.sin(a), a, R * 0.5, R * 0.42, ball, tone(c, s, 0.12), 0.01, z=0.02 + l * 0.009, gl=0.35)


# ═════════ 봉지·병·생활용품 (쌓아 놓은 모습)
PACK = ["#c42a2a", "#e8b02c", "#2a5aa8", "#2f8a4a", "#e8e4da", "#e0702c", "#7a3a8a", "#d8487a", "#1c1e22", "#8ab8d8"]


def label(s, a, b):
    """지어낸 봉지 그림: 큰 색 띠와 글자처럼 보이는 줄"""
    A, B, D = hx(a), hx(b), hx(s.pick(["#ffffff", "#1c1a18", "#f0d060"]))
    p, q = s.r(-0.4, 0.3), s.r(0.2, 0.45)
    o = s.r()

    def c(u, v, h):
        r = np.where((np.abs(v - p) < q)[..., None], B, A) * np.ones(u.shape + (3,))
        t = (np.abs(v - p) < q * 0.42) & (np.abs(u) < 0.7) & (nz(u * 0.55 + o, v * 0.06, 32) > 0.45)
        r = np.where(t[..., None], D, r)
        t = (np.abs(v - 0.72) < 0.08) & (np.abs(u) < 0.6) & (nz(u * 0.8 + o, v * 0.1, 64) > 0.45)
        r = np.where(t[..., None], D * 0.8, r)
        return r * (0.8 + 0.4 * nz(u * 0.3 + o, v * 0.3, 16))[..., None]

    return c


@tile(0.8, "#2a2622", 0.3)
def snacks(s):  # 과자·건어물 봉지 진열 (앞에서 본 모습)
    for r in range(5):
        for l in range(2):
            x = -0.02
            while x < 0.84:
                w, hh = s.r(0.048, 0.066), s.r(0.066, 0.078)
                s.put(x + w, 0.085 + r * 0.16 + l * 0.012, s.r(-0.08, 0.08), w, hh, lambda u, v: np.where((np.abs(u) < 1) & (np.abs(v) < 1), (1 - np.abs(u) ** 4) * (1 - np.abs(v) ** 6) * (0.85 + 0.25 * nz(u * 0.2, v * 0.2, 16)) + 0.02, -1), label(s, s.pick(PACK), s.pick(PACK)), 0.05, gl=0.85, z=0.02 + l * 0.02)
                x += w * 1.86
        s.put(0.4, 0.165 + r * 0.16, 0, 0.42, 0.006, rbox(0.3), "#c9ccd0", 0.075, z=0, gl=0.7)


@tile(0.8, "#2c2824", 0.3)
def jars(s):  # 병·항아리·통 선반
    for r in range(4):
        x = 0.0
        while x < 0.82:
            w = s.r(0.03, 0.044)
            hh = s.r(0.058, 0.078)
            k = s.pick(["#8a2a14", "#c98a2c", "#5a3a1c", "#d8cfae", "#3a5a2a", "#a81c14", "#2a1a14"])
            cy = 0.175 + r * 0.2 - hh
            s.put(x + w, cy, 0, w, hh, lambda u, v: np.where((np.abs(u) < 1) & (np.abs(v) < 1), np.sqrt(np.maximum(0, 1 - u * u)), -1), (lambda c, lb: lambda u, v, h: np.where((np.abs(v - 0.15) < 0.4)[..., None], lb(u, v * 2, h), c(u, v, h)))(tone(k, s), label(s, "#efe8d4", s.pick(PACK))), w, gl=0.95, z=0.0)
            s.put(x + w, cy - hh, 0, w * 0.86, 0.012, rbox(0.3), tone(s.pick(["#c42a2a", "#e8b02c", "#d8d8d8", "#2f8a4a"]), s), w * 0.9, z=0, gl=0.6)
            x += w * 2.06
        s.put(0.4, 0.185 + r * 0.2, 0, 0.42, 0.009, rbox(0.3), "#8a6a44", 0.09, z=0, gl=0.35)


@tile(0.6, "#b9b2a4", 0.2)
def socks(s):  # 양말 묶음
    for r in range(5):
        for k in range(9):
            c1, c2 = s.pick(PACK + ["#e8e4da", "#9aa0a8", "#1c1e22", "#d8b8c0"]), s.pick(PACK + ["#ffffff"])
            c = two(c1, c2, s, lambda u, v, h, p, q: 0.85 * ((np.sin(u * 14 + 4 * p) > 0.55) if p > 0.5 else (nz(u * 0.12 + p, v * 0.1 + q, 32) > 0.78)) + 0.2 * nz(u * 0.8, v * 0.3, 256))
            s.put(0.06 + r * 0.12 + s.r(-0.003, 0.003), 0.03 + k * 0.066, s.r(-0.05, 0.05), 0.055, 0.029, rbox(0.35, 0.5, 0.3), c, 0.024, gl=0.1)
            s.put(0.06 + r * 0.12, 0.03 + k * 0.066, 0, 0.012, 0.031, rbox(0.3), "#f4f1ea", 0.003, gl=0.4)


@tile(0.8, "#8a857c", 0.2)
def clothes(s):  # 개어 쌓은 옷
    for r in range(3):
        for k in range(4):
            z = 0
            x, y = 0.135 + r * 0.265, 0.1 + k * 0.2
            for l in range(4):
                c = s.pick(PACK + ["#3a4458", "#5a5148", "#c9b89a", "#7a8a6a", "#a8a4a0", "#54202a", "#2a3a34"])
                kk = s.pick([0, 0, 1, 2])
                pt = {0: lambda u, v, h, p, q: 0.25 * nz(u * 0.8 + p, v * 0.8, 256), 1: lambda u, v, h, p, q: 0.7 * (np.sin(v * 22) > 0.4), 2: lambda u, v, h, p, q: 0.8 * ((np.sin(u * 12) > 0.5) ^ (np.sin(v * 9) > 0.5))}[kk]
                s.put(x + s.r(-0.008, 0.008), y + s.r(-0.008, 0.008), s.r(-0.05, 0.05), 0.12, 0.088, lambda u, v: np.where((np.abs(u) < 1) & (np.abs(v) < 1), np.clip((1 - np.maximum(np.abs(u), np.abs(v))) / 0.12, 0, 1) ** 0.5 * (0.88 + 0.16 * nz(u * 0.12, v * 0.12, 16)), -1), two(c, "#e8e4da", s, pt), 0.022, z=z, gl=0.08)
                z += 0.02


@tile(0.9, "#4a4038", 0.15)
def bolts(s):  # 원단·비단 두루마리를 켜켜이 (앞에서 본 모습)
    y = 0.0
    COL = ["#b8323c", "#2a4a8a", "#d8a02c", "#3a7a5a", "#e8dcc8", "#7a3a7a", "#d87a9a", "#1c2438", "#8ab0c8", "#c8542c", "#e8c8d0", "#5a6a3a", "#f0ece0", "#54202a"]
    while y < 0.92:
        t = s.r(0.02, 0.034)
        x = s.r(-0.3, 0)
        while x < 0.95:
            w = s.r(0.2, 0.32)
            a, b = s.pick(COL), s.pick(COL)
            k = s.pick([0, 0, 0, 1, 2, 3])
            pt = [lambda u, v, h, p, q: 0.12 * nz(u * 0.9 + p, v * 0.2, 256), lambda u, v, h, p, q: 0.85 * (nz(u * 0.5 + p, v * 0.07 + q, 64) > 0.68), lambda u, v, h, p, q: 0.8 * (np.sin(u * 46) > 0.3), lambda u, v, h, p, q: 0.7 * (np.hypot(((u * 8) % 1) - 0.5, v) < 0.35)][k]
            s.put(x + w, y + t, 0, w, t, lambda u, v: np.where((np.abs(u) < 1) & (np.abs(v) < 1), np.sqrt(np.maximum(0, 1 - v * v)) * (1 - 0.14 * (np.abs(((v * 3) % 1) - 0.5) < 0.12)) * np.clip((1 - np.abs(u)) * 30, 0.3, 1), -1), two(a, b, s, pt), 0.05, z=s.r(0, 0.03), gl=s.pick([0.1, 0.1, 0.6]))
            x += w * 2.02
        y += t * 1.92


@tile(1.0, "#3a342e", 0.15)
def blankets(s):  # 이불·담요 개어 쌓은 더미
    COL = ["#c84a5a", "#e8dcd0", "#4a6a9a", "#e0b04a", "#7a9a7a", "#8a4a6a", "#d8d8e0", "#b8785a", "#f0e8e0", "#3a3a5a"]
    for c_ in range(2):
        y = 1.0
        while y > 0:
            t = s.r(0.036, 0.055)
            k = s.pick([0, 1, 2])
            a, b = s.pick(COL), s.pick(COL)
            pt = [lambda u, v, h, p, q: 0.7 * (np.hypot(((u * 5 + p) % 1) - 0.5, (((v * 0.6 + 0.5) * 1.0) % 1) - 0.5) < 0.24), lambda u, v, h, p, q: 0.8 * (np.sin(u * 20) > 0.3), lambda u, v, h, p, q: 0.7 * (nz(u * 0.25 + p, v * 0.06 + q, 32) > 0.62)][k]
            s.put(0.255 + c_ * 0.5, y - t, s.r(-0.02, 0.02), 0.24, t, lambda u, v: np.where((np.abs(u) < 1) & (np.abs(v) < 1), np.sqrt(np.maximum(0, 1 - np.abs(v) ** 2.6)) * (1 - 0.3 * np.exp(-((v / 0.08) ** 2))) * (0.86 + 0.2 * nz(u * 0.12, v * 0.05, 16)) * np.clip((1 - np.abs(u)) * 10, 0.3, 1), -1), two(a, b, s, pt), 0.11, z=0.0, gl=0.08)
            y -= t * 1.9


def garment(s, x, y, w, l, c, sleeve=0.6, z=0.0, th=0.05):
    o = s.r(0, 6)
    fo = lambda u, v: 0.72 + 0.28 * np.sin(u * 7 + o + 1.2 * np.sin(v * 2 + o))
    if sleeve:
        for sd in (-1, 1):
            s.put(x + sd * w * 0.92, y - l * 0.36, 1.5708 - sd * 0.16, l * 0.5 * sleeve, w * 0.3, lambda u, v: cap(0.2)(u, v) * 0.8, c, th * 0.7, z=z, gl=0.1)
    s.put(x, y, 0, w, l * 0.62, lambda u, v: np.where((np.abs(u) < np.where(v < -0.8, 0.45 + (v + 1) * 2.6, 0.92 + 0.08 * v)) & (np.abs(v) < 1) & ~((np.abs(u) < 0.24) & (v < -0.86 + 0.2 * (0.24 - np.abs(u)))), fo(u, v), -1), c, th, z=z, gl=0.1)


@tile(1.1, "#2a2724", 0.15)
def hanging(s):  # 걸어 놓은 옷 (앞에서 본 모습)
    COL = PACK + ["#3a4458", "#5a5148", "#c9b89a", "#7a8a6a", "#54202a", "#2a3a34", "#d8c8b8", "#8a5a6a"]
    for r in range(2):
        s.put(0.55, 0.03 + r * 0.55, 0, 0.58, 0.007, cap(0.02), "#b8bcc0", 0.06, z=0, gl=0.8)
        for k in range(8):
            kk = s.pick([0, 0, 1, 2])
            a, b = s.pick(COL), s.pick(COL)
            pt = {0: lambda u, v, h, p, q: 0.15 * nz(u * 0.8 + p, v * 0.8, 256), 1: lambda u, v, h, p, q: 0.75 * (nz(u * 0.4 + p, v * 0.5 + q, 32) > 0.66), 2: lambda u, v, h, p, q: 0.7 * ((np.sin(u * 14) > 0.5) | (np.sin(v * 18) > 0.5))}[kk]
            garment(s, 0.08 + k * 0.135 + s.r(-0.01, 0.01), 0.3 + r * 0.55, 0.095, 0.38, two(a, b, s, pt), z=0.01 + (k % 2) * 0.03)


@tile(1.2, "#4a3a34", 0.15)
def hanbok(s):  # 한복 진열
    P = [("#e8a0b0", "#b8324a"), ("#f0e8d0", "#2a4a8a"), ("#a8c8a0", "#c84a6a"), ("#f0d080", "#7a3a7a"), ("#d8e0e8", "#d8702c"), ("#c8303c", "#1c2a4a")]
    for k, (t, b) in enumerate(P):
        x = 0.1 + k * 0.2
        s.put(x, 0.72, 0, 0.11, 0.42, lambda u, v: np.where((np.abs(u) < 0.42 + 0.58 * sm(-1, 0.6, v)) & (np.abs(v) < 1), 0.75 + 0.25 * np.sin(u * 16 + 1.2 * np.sin(v * 2)), -1), two(b, "#f0d8a0", s, lambda u, v, h, p, q: 0.8 * (np.abs(v - 0.88) < 0.05) + 0.1 * nz(u, v, 256)), 0.07, z=0.0, gl=0.45)
        for sd in (-1, 1):
            s.put(x + sd * 0.085, 0.27, sd * 0.5 + 1.5708 * (1 - 1), 0.07, 0.045, lambda u, v: cap(0.6)(u, v + 0.3 * u * u), two(t, "#f4f0e8", s, lambda u, v, h, p, q: 0.9 * (u * sd > 0.72)), 0.05, z=0.03, gl=0.45)
        s.put(x, 0.26, 0, 0.06, 0.085, rbox(0.3), two(t, "#ffffff", s, lambda u, v, h, p, q: 0.95 * (np.abs(np.abs(u) - 0.4 * (v + 1) * 0.6) < 0.09) * (v < 0.4)), 0.06, z=0.03, gl=0.45)
        s.put(x + 0.012, 0.42, 1.5, 0.12, 0.011, rbox(0.3), b, 0.012, z=0.085, gl=0.5)


@tile(0.8, "#54483c", 0.2)
def shoes(s):  # 신발 진열
    for r in range(4):
        for k in range(4):
            a, b = s.pick(PACK + ["#e8e4da", "#3a3a3e", "#8a5a34"]), s.pick(["#f4f1ea", "#e8e4da", "#1c1c1e"])
            for q in (-1, 1):
                x, y = 0.1 + k * 0.2 + q * 0.04, 0.1 + r * 0.2
                s.put(x, y, 1.5708, 0.088, 0.034, lambda u, v: cap(0.45)(u, v * (1.12 - 0.12 * u)), b, 0.022, z=0, gl=0.4)
                s.put(x, y, 1.5708, 0.082, 0.03, lambda u, v: np.where(np.hypot((u + 0.45) / 0.42, v / 0.62) > 1, cap(0.45)(u, v * (1.1 - 0.1 * u)), -1), tone(a, s, 0.1), 0.05, z=0.012, gl=0.45)
                for t in range(4):
                    s.put(x, y + 0.012 + t * 0.011, 0, 0.016, 0.0022, cap(0.15), "#f8f6f0", 0.004, gl=0.3)


@tile(1.0, "#3a3632", 0.3)
def bags(s):  # 가방·모자 걸이
    for r in range(3):
        for k in range(4):
            x, y = 0.13 + k * 0.25, 0.2 + r * 0.33
            c = s.pick(["#1c1c20", "#8a4a2a", "#c42a3a", "#3a4a6a", "#c9b89a", "#5a6a4a", "#d8a0a8", "#54301c"])
            ring = lambda u, v: np.where(np.abs(np.hypot(u, v) - 0.86) < 0.12, 0.6, -1)
            s.put(x, y - 0.075, 0, 0.055, 0.085, ring, tone(c, s), 0.02, z=0.01, gl=0.4)
            s.put(x, y, 0, 0.1, 0.08, lambda u, v: np.where((np.abs(v) < 1) & (np.abs(u) < 0.82 + 0.16 * v), np.clip((1 - np.maximum(np.abs(u) / 0.98, np.abs(v))) / 0.3, 0, 1) ** 0.5 + 0.02, -1), two(c, "#d8b86a", s, lambda u, v, h, p, q: 0.8 * ((np.hypot(u, (v + 0.35) * 0.8) < 0.09) | (np.abs(v + 0.62) < 0.03)) + 0.2 * nz(u * 0.4 + p, v * 0.4, 128)), 0.09, z=0.0, gl=0.55)


@tile(0.8, "#8a8d90", 0.6)
def pots(s):  # 냄비·그릇·바가지 (위에서)
    s.C[:] = hx("#3a3c3e")
    for i in range(60):
        x, y, R = s.r(0, 0.8), s.r(0, 0.8), s.r(0.06, 0.12)
        c = s.pick(["#c8ccd0", "#d8dce0", "#d8b03a", "#b8bcc0", "#c42a2a", "#2a6ab0", "#e8e4da"])
        s.put(x, y, 0, R, R, lambda u, v: np.where(np.hypot(u, v) < 1, np.where(np.hypot(u, v) > 0.88, 1, 0.12 + 0.75 * np.hypot(u, v) ** 5), -1), lambda u, v, h, c=hx(c): c * (0.55 + 0.6 * nz(np.hypot(u, v) * 0.25, np.arctan2(v, u) * 0.02, 64) + 0.3 * np.cos(np.arctan2(v, u) * 2 + 1) ** 8)[..., None] * (0.5 + 0.5 * h)[..., None], 0.07, gl=0.95, sink=0.4)


@tile(0.6, "#7a1c1c", 0.7)
def meat(s):  # 정육 진열
    for r in range(3):
        for k in range(7):
            o = s.r()
            c = lambda u, v, h, o=o: mix(hx("#a81c20"), hx("#f0d8d0"), np.clip(sm(0.62, 0.72, fb(u * 0.3 + o, v * 0.12 + o, 32)) + sm(0.72, 0.86, np.abs(v) + 0.1 * np.sin(u * 5 + o * 6)) * (v < 0), 0, 1))
            s.put(0.1 + r * 0.2 + s.r(-0.008, 0.008), 0.04 + k * 0.086, s.r(-0.08, 0.08), 0.092, 0.048, lambda u, v, o=o: disc(0.25)(u * (1 + 0.06 * np.sin(v * 4 + o * 6)), v), c, 0.024, gl=0.85, sink=0.8)


@tile(0.5, "#d9b27a", 0.2)
def bread(s):  # 꽈배기·도넛·찐빵
    for i in range(110):
        x, y = s.r(0, 0.5), s.r(0, 0.5)
        if s.r() < 0.6:
            c = two("#c07a2c", "#f4ead8", s, lambda u, v, h, p, q: 0.75 * (nz(u * 0.6 + p, v * 0.2 + q, 128) > 0.6))
            s.put(x, y, s.r(-0.4, 0.4), 0.07, 0.021, lambda u, v: np.where((np.abs(u) < 1) & (np.abs(v) < 0.9), (0.55 + 0.45 * np.abs(np.sin(u * 7.5 + v * 1.6))) * np.sqrt(np.maximum(0, 1 - (v / 0.9) ** 2)) * np.clip((1 - np.abs(u)) * 5, 0, 1), -1), c, 0.034, gl=0.25, sink=0.4)
        else:
            s.put(x, y, 0, 0.036, 0.036, lambda u, v: np.where((np.hypot(u, v) < 1) & (np.hypot(u, v) > 0.3), np.sqrt(np.maximum(0, 1 - ((np.hypot(u, v) - 0.65) / 0.35) ** 2)), -1), two("#b86a24", "#f4ead8", s, lambda u, v, h, p, q: 0.7 * (nz(u * 0.4 + p, v * 0.4 + q, 128) > 0.62)), 0.026, gl=0.25, sink=0.4)


@tile(0.9, "#1a1614", 0.2)
def dryfish_row(s):  # 줄에 엮어 매단 굴비·황태 (앞에서)
    for k in range(9):
        x = 0.05 + k * 0.1
        s.put(x, 0.45, 1.5708, 0.46, 0.006, cap(0.02), "#c9a86a", 0.02, z=0.0, gl=0.2)
        for r in range(8):
            fish(s, x + (0.024 if r % 2 else -0.024), 0.07 + r * 0.115, 1.5708 + (0.35 if r % 2 else -0.35), 0.085, 0.026, "#8a7440" if k % 3 else "#a5793e", "#d9c58a", th=0.032, gl=0.5)


@tile(0.8, "#e8ecee", 0.6)
def packs(s):  # 랩 씌운 반찬·떡 팩
    top = ["#f2eee4", "#e6a7b4", "#7d9a4e", "#c23a1c", "#d9b77a", "#8a2a14", "#3d6420", "#e8c05a", "#5a2a12"]
    for r in range(4):
        for k in range(5):
            x, y = 0.083 + r * 0.205, 0.075 + k * 0.163
            s.put(x, y, 0, 0.092, 0.07, rbox(0.1, 0.5, 0.15), "#f4f4f2", 0.018, z=0, gl=0.6)
            c = s.pick(top)
            for i in range(26):
                s.put(x + s.r(-0.068, 0.068), y + s.r(-0.046, 0.046), s.r(0, 6), 0.02, 0.013, ball, tone(c, s, 0.18), 0.018, z=0.012, gl=0.95)
            s.put(x + 0.05, y + 0.045, 0, 0.026, 0.014, rbox(0.1), "#f8f4e8", 0.002, gl=0.4)


def one(n):
    return n, L[n]()


def main():
    names = list(L)
    if "--sheet" in sys.argv:
        i = sys.argv.index("--sheet")
        f, want = sys.argv[i + 1], sys.argv[i + 2 :] or names
        with Pool(4) as p:
            R = p.map(one, want, chunksize=1)
        c = min(10, len(R))
        im = Image.new("RGB", (c * 200, -(-len(R) // c) * 200))
        for k, (n, (a, b, S, H)) in enumerate(R):
            nn = b[..., :3].astype(float) / 255 * 2 - 1
            z = np.sqrt(np.maximum(0, 1 - nn[..., 0] ** 2 - nn[..., 1] ** 2))
            li = np.clip(nn[..., 0] * -0.45 + nn[..., 1] * 0.45 + z * 0.77, 0, 1)
            sp = np.clip(nn[..., 0] * -0.25 + nn[..., 1] * 0.25 + z * 0.93, 0, 1) ** 40 * (b[..., 3] / 255) ** 2
            v = (a / 255.0) ** 2.2 * (0.35 + 0.9 * li)[..., None] + sp[..., None] * 0.35
            im.paste(Image.fromarray((np.clip(v, 0, 1) ** (1 / 2.2) * 255).astype(np.uint8)).resize((200, 200)), (k % c * 200, k // c * 200))
        im.save(f)
        print([(n, round(r[3], 3)) for n, r in R])
        return
    with Pool(4) as p:
        R = p.map(one, names, chunksize=1)
    # webp는 한 변 16383까지라 두 장으로 나눔. 윤기는 투명도 자리에 반만 써서(0.5~1) 화면으로 옮길 때 법선이 뭉개지지 않게
    for k in (0, 1):
        P = [r for _, r in R][k * 40 : k * 40 + 40]
        Image.fromarray(np.concatenate([r[0] for r in P])).save(os.path.join(OUT, f"goods-c{k + 1}.webp"), quality=78, method=6)
        n = np.concatenate([r[1] for r in P]).astype(int)
        n[..., 3] = 128 + n[..., 3] // 2
        Image.fromarray(n.astype(np.uint8), "RGBA").save(os.path.join(OUT, f"goods-n{k + 1}.webp"), quality=70, method=6, exact=True, alpha_quality=50)
    ts = os.path.join(HERE, "..", "..", "src", "components", "map", "street", "goodsList.ts")
    with open(ts, "w") as f:
        f.write("/** scripts/street/goods.py가 만듦 (손으로 고치지 말 것): 이름 → [칸 번호, 실제 크기 m, 가장 높은 곳 m, 멀리서 볼 때 색] */\nexport const GOODS = {\n")
        for i, (n, r) in enumerate(R):
            c = "%02x%02x%02x" % tuple(int(v) for v in r[0].reshape(-1, r[0].shape[-1])[:, :3].mean(0))
            f.write(f'  {n}: [{i}, {r[2]:g}, {r[3]:.3f}, "#{c}"],\n')
        f.write("} as const;\nexport type Good = keyof typeof GOODS;\n")
    print(len(R), [os.path.getsize(os.path.join(OUT, f)) for f in ("goods-c1.webp", "goods-c2.webp", "goods-n1.webp", "goods-n2.webp")])


if __name__ == "__main__":
    main()
