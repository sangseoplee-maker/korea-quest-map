"""강원 동해안·제주 걸어보기에서만 더 받는 모형: 야자·귤나무·늘푸른나무·억새·유채·풀포기, 갯바위·테트라포드·돌하르방·고깃배
  python3 scripts/street/coast.py   → public/street/coast.pack, leaf-coast.webp
잎 그림 번호는 leaf.webp(0~3) 뒤로 이어짐: 4 야자 잎 5 늘푸른 넓은잎 6 억새 7 유채 8 풀포기"""
import os, sys
import numpy as np
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from trees import Tree, norm, bleed
from props import K, LAMP
from cars import join, MATTE, PAINT, GLASS, METAL
from kit import pack, OUT

ROCK = 12


def fix(t, ctr, rad):
    """잎 그늘을 나무마다의 가운데·크기로"""
    o = t.out()
    leaf = o["col"][:, 3] > 0.5
    p = o["pos"][leaf]
    sh = np.clip(np.linalg.norm((p - np.array(ctr)) / np.array(rad), axis=1), 0.32, 1)
    o["col"][leaf, :3] = sh[:, None]
    return o


def palm(seed):
    """워싱턴야자: 곧고 가는 줄기, 꼭대기에 부채 잎 다발, 그 아래 마른 잎 치마"""
    t = Tree(seed)
    r = t.r
    h = 9.4
    bend = r.uniform(-0.35, 0.35, 2)
    pts = [np.array([bend[0] * (y / h) ** 2, y, bend[1] * (y / h) ** 2]) for y in np.linspace(-0.1, h, 14)]
    rad = [0.30, 0.235] + [0.20 - 0.055 * i / 11 for i in range(12)]
    t.tube(pts, rad, 10, (0.50, 0.44, 0.38))
    top = pts[-1]
    # 마른 잎 치마: 아래로 늘어진 갈색 조각들
    for k in range(46):
        a = k * 2.399 + r.uniform(-0.2, 0.2)
        y = top[1] - r.uniform(0.05, 1.15)
        d = np.array([np.cos(a), 0, np.sin(a)])
        p0 = np.array([top[0], y, top[2]]) + d * 0.14
        p1 = p0 + d * r.uniform(0.28, 0.46) + np.array([0, -0.35, 0])
        p2 = p1 + d * 0.05 + np.array([0, -r.uniform(0.5, 0.8), 0])
        t.tube([p0, p1, p2], [0.02, 0.11, 0.03], 3, (0.52, 0.42, 0.29) if k % 3 else (0.44, 0.35, 0.25))
    for k in range(34):
        a = k * 2.399
        e = np.radians(82 - 112 * (k / 33) ** 0.9 + r.normal(0, 5))
        d = np.array([np.cos(a) * np.cos(e), np.sin(e), np.sin(a) * np.cos(e)])
        t.cards.append((top + d * 0.12, d, 2.05 * r.uniform(0.9, 1.1)))
    return fix(t, top, (1.9, 1.7, 1.9))


def ball(t, c, R, col):
    s = [(0, 1, 0), (1, 0, 0), (0, 0, 1), (-1, 0, 0), (0, 0, -1), (0, -1, 0)]
    b = t.n
    for v in s:
        t.V.append(np.array(c) + np.array(v) * R)
        t.N.append(np.array(v, float))
        t.C.append(col)
    for i in range(4):
        j = i % 4 + 1
        k = (i + 1) % 4 + 1
        t.T += [(b, b + k, b + j), (b + 5, b + j, b + k)]
    t.n += 6


BROAD = dict(taper=[0.6, 0.75, 0.7], bark=(0.45, 0.41, 0.36), twig=(0.34, 0.33, 0.24), shape=lambda t: 1.0)
SPEC = {
    # 귤나무: 사람 키만 한 둥근 덤불
    "citrus": dict(BROAD, h=1.35, r=0.07, levels=2, kids=[8, 5], start=[0.28, 0.25], angle=[58, 46], len=[0.92, 0.5], wob=[0.08, 0.14, 0.2], up=[0.05, 0.06, 0.02], card=0.62),
    # 늘푸른나무(후박·녹나무·먼나무): 둥근 우산꼴
    "ever": dict(BROAD, h=4.6, r=0.17, levels=3, kids=[7, 5, 3], start=[0.44, 0.3, 0.3], angle=[46, 42, 42], len=[0.62, 0.52, 0.5], wob=[0.05, 0.1, 0.16], up=[0.05, 0.05, 0.02], card=1.05),
}


def broad(name, seed):
    P = SPEC[name]
    t = Tree(seed)
    t.grow(np.array([0, -0.1, 0.0]), np.array([0, 1.0, 0]), P["h"], P["r"], 0, P)
    V = np.array([c[0] for c in t.cards])
    ctr, rad = V.mean(0), np.abs(V - V.mean(0)).max(0) + 0.15
    if name == "citrus":
        n = 0
        while n < 64:
            d = norm(t.r.normal(0, 1, 3))
            if d[1] < -0.55:
                continue
            ball(t, ctr + d * rad * t.r.uniform(0.86, 1.06), t.r.uniform(0.034, 0.046), (0.98, 0.62, 0.12))
            n += 1
    return fix(t, ctr, rad)


def tuft(planes, h, w, seed):
    """판 몇 장을 엇갈린 포기 (억새·유채·풀)"""
    r = np.random.default_rng(seed)
    P, N, C, L, T = [], [], [], [], []
    # 줄기 자리에 아주 작은 세모 하나 (줄기 조각이 하나는 있어야 함)
    P += [(0, 0, 0), (0.01, 0, 0), (0, 0.02, 0)]
    N += [(0, 1, 0)] * 3
    C += [(0.3, 0.3, 0.2, 0)] * 3
    L += [(0, 0, 0, 0)] * 3
    T.append((0, 1, 2))
    for i in range(planes):
        a = i / planes * np.pi + r.uniform(-0.2, 0.2)
        c, s = np.cos(a), np.sin(a)
        o = r.uniform(-0.12, 0.12, 2) * w
        k = len(P)
        lean = r.uniform(-0.1, 0.1) * h
        for x, y in ((-0.5, 0), (0.5, 0), (0.5, 1), (-0.5, 1)):
            P.append((o[0] + c * x * w + lean * y * s, y * h - 0.04, o[1] + s * x * w - lean * y * c))
            N.append((-s * 0.3, 0.95, c * 0.3))
            C.append([0.5 + 0.5 * y] * 3 + [1])
            L.append((0.55 * y, x + 0.5, y, r.random()))
        T += [(k, k + 1, k + 2), (k, k + 2, k + 3)]
    return dict(pos=np.array(P, float), nor=np.array(N, float), col=np.array(C, float), limb=np.array(L, float), idx=np.array(T), bark=1)


def cards(out):
    S = 1024
    r = np.random.default_rng(11)
    im = []

    def new():
        i = Image.new("RGBA", (S, S), (0, 0, 0, 0))
        im.append(i)
        return ImageDraw.Draw(i)

    c = lambda b, g: tuple(int(np.clip(v * g, 0, 255)) for v in b) + (255,)
    # 4 부채 야자 잎: 잎자루 + 갈라진 부챗살
    d = new()
    d.line([S / 2, S, S / 2, S * 0.47], fill=(120, 128, 70, 255), width=20)
    ox, oy = S / 2, S * 0.5
    for i in range(46):
        a = np.pi / 2 + (i - 22.5) / 22.5 * 2.05
        R = S * (0.47 - 0.10 * abs(i - 22.5) / 22.5) * r.uniform(0.92, 1.0)
        w = 0.040
        g = 0.72 + 0.36 * (i % 2) + r.uniform(-0.06, 0.06)
        P = lambda q, t: (ox + np.cos(a + q) * R * t, oy - np.sin(a + q) * R * t)
        d.polygon([(ox, oy), P(-w, 0.62), P(-w * 0.35, 0.9), P(r.uniform(-0.03, 0.03), 1.0), P(w * 0.35, 0.9), P(w, 0.62)], fill=c((150, 172, 104), g))
        d.line([(ox, oy), P(0, 0.95)], fill=c((176, 190, 126), g), width=3)
    # 5 늘푸른 넓은잎 가지
    d = new()
    tips = []

    def twig(x, y, a, L, w, lev):
        for i in range(6):
            a += r.normal(0, 0.1)
            nx, ny = x + np.cos(a) * L / 6, y - np.sin(a) * L / 6
            d.line([x, y, nx, ny], fill=(86, 80, 58, 255), width=max(2, int(w * (1 - 0.1 * i))))
            x, y = nx, ny
            tips.append((x, y, a))
            if lev < 2:
                for sg in (-1, 1):
                    if r.random() < 0.85:
                        twig(x, y, a + sg * r.uniform(0.5, 1.0), L * r.uniform(0.4, 0.58) * (1 - 0.06 * i), w * 0.5, lev + 1)

    twig(S / 2, S * 0.99, np.pi / 2, S * 0.6, 13, 0)
    for i in r.permutation(len(tips)):
        x, y, a = tips[i]
        for _ in range(4):
            q = a + r.normal(0, 0.8)
            R = r.uniform(30, 48)
            cx, cy = float(np.clip(x + np.cos(q) * R * 0.8 + r.normal(0, 10), 50, S - 50)), float(np.clip(y - np.sin(q) * R * 0.8 + r.normal(0, 10), 50, S - 30))
            g = r.uniform(0.5, 1.18)
            u, v = np.array([np.cos(q), -np.sin(q)]), np.array([np.sin(q), np.cos(q)])
            pts = [tuple(np.array([cx, cy]) + u * R * np.cos(t) + v * R * 0.40 * np.sin(t) * (1 - 0.25 * np.cos(t))) for t in np.linspace(0, 6.28, 13)]
            d.polygon(pts, fill=c((104, 138, 74), g))
            d.line([tuple(np.array([cx, cy]) - u * R), tuple(np.array([cx, cy]) + u * R)], fill=c((150, 176, 108), g), width=2)
            if g > 0.95:
                d.line([tuple(np.array([cx, cy]) - u * R * 0.5 + v * R * 0.16), tuple(np.array([cx, cy]) + u * R * 0.5 + v * R * 0.16)], fill=c((190, 206, 170), 1), width=4)

    def blades(n, h0, h1, col, spread, wid):
        out_ = []
        for _ in range(n):
            x = S / 2 + r.normal(0, S * 0.07)
            a = r.normal(0, spread)
            h = r.uniform(h0, h1) * S
            cur = r.uniform(0.1, 0.55) * np.sign(a + 1e-6)
            p = [(x + np.sin(a) * h * t + cur * h * 0.4 * t * t, S - h * t * (1 - 0.12 * abs(cur) * t)) for t in np.linspace(0, 1, 9)]
            g = r.uniform(0.6, 1.2)
            for i in range(8):
                d.line([p[i], p[i + 1]], fill=c(col, g * (0.62 + 0.45 * i / 8)), width=max(2, int(wid * (1 - i / 9))))
            out_.append(p)
        return out_

    # 6 억새: 마른 잎 + 은빛 이삭
    d = new()
    blades(120, 0.3, 0.72, (176, 152, 96), 0.26, 9)
    for _ in range(30):
        x = S / 2 + r.normal(0, S * 0.06)
        a = r.normal(0, 0.2)
        h = r.uniform(0.66, 0.84) * S
        p = [(x + np.sin(a) * h * t + a * h * 0.3 * t * t, S - h * t) for t in np.linspace(0, 1, 10)]
        d.line(p, fill=(168, 142, 92, 255), width=5)
        x, y = p[-1]
        for k in range(120):
            t = r.random()
            bx, by = x + np.sin(a) * t * 120 - 6, y - t * 120 + 14
            q = a + r.normal(0, 0.5) + 0.3 * np.sign(a)
            L = r.uniform(26, 62) * (1 - 0.5 * t)
            d.line([bx, by, bx + np.sin(q) * L, by - np.cos(q) * L * 0.8], fill=c((226, 214, 190), r.uniform(0.78, 1.1)), width=3)
    # 7 유채
    d = new()
    blades(70, 0.25, 0.6, (112, 146, 62), 0.3, 11)
    for _ in range(44):
        x = S / 2 + r.normal(0, S * 0.12)
        a = r.normal(0, 0.22)
        h = r.uniform(0.6, 0.9) * S
        p = [(float(np.clip(x + np.sin(a) * h * t, 30, S - 30)), S - h * t) for t in np.linspace(0, 1, 6)]
        d.line(p, fill=(104, 140, 60, 255), width=6)
        for k in range(26):
            q, R = r.uniform(0, 6.28), abs(r.normal(0, 34))
            cx, cy = float(np.clip(p[-1][0] + np.cos(q) * R, 14, S - 14)), max(14.0, p[-1][1] + np.sin(q) * R * 0.8 + 20)
            g = r.uniform(0.82, 1.08)
            for e in range(4):
                z = q + e * 1.57
                d.ellipse([cx + np.cos(z) * 7 - 6, cy + np.sin(z) * 7 - 6, cx + np.cos(z) * 7 + 6, cy + np.sin(z) * 7 + 6], fill=c((250, 214, 34), g))
            d.ellipse([cx - 3, cy - 3, cx + 3, cy + 3], fill=(196, 150, 20, 255))
    # 8 풀포기 (색은 앱이 계절로)
    d = new()
    blades(190, 0.3, 0.92, (190, 196, 160), 0.42, 8)
    w = Image.new("RGBA", (512, 512 * len(im)))
    for i, k in enumerate(im):
        a = bleed(k)
        rgb = Image.fromarray(a[..., :3]).resize((512, 512), Image.LANCZOS)
        al = Image.fromarray(a[..., 3]).resize((512, 512), Image.LANCZOS)
        w.paste(Image.merge("RGBA", (*rgb.split(), al)), (0, 512 * i))
    w.save(out, quality=86, method=6, exact=True)
    return w


def crag(seed, sz):
    """갯바위 (색은 앱이 물들임: 제주 검은 현무암, 강원 화강암)"""
    from sdf import ellipsoid, nets, decimate, grad, smin

    r = np.random.default_rng(seed)
    e = [((r.uniform(-0.3, 0.3) * sz[0], r.uniform(0.05, 0.4) * sz[1], r.uniform(-0.3, 0.3) * sz[2]), tuple(np.array(sz) * r.uniform(0.45, 0.8, 3))) for _ in range(5)]
    ph = r.uniform(0, 9, 6)

    def f(P):
        d = None
        for c, R in e:
            q = ellipsoid(P, c, R)
            d = q if d is None else smin(d, q, 0.08)
        x, y, z = P[..., 0], P[..., 1], P[..., 2]
        return d + 0.07 * np.abs(np.sin(x * 3.1 + ph[0] + 1.3 * np.sin(z * 2.3 + ph[1]))) + 0.05 * np.abs(np.sin(z * 4.7 + ph[2] + y * 2.2)) + 0.035 * np.sin(y * 8 + x * 3 + ph[3])

    b = np.array(sz) * 1.35
    v, t = nets(f, (-b[0], -0.35, -b[2]), (b[0], b[1] + 0.3, b[2]), 0.085)
    v, t = decimate(v, t, 300)
    n = grad(f, v)
    return [join([(v, n, t, "#ffffff", 1, ROCK, np.clip(0.55 + v[:, 1] * 0.7, 0.5, 1), 0)])]


def tetra():
    """테트라포드"""
    k = K()
    d = [np.array(v, float) / np.linalg.norm(v) for v in ((0, 1, 0), (0.943, -0.333, 0), (-0.471, -0.333, 0.816), (-0.471, -0.333, -0.816))]
    for q in d:
        k.tube([q * -0.05, q * 0.3, q * 1.05, q * 1.16], 0.44, "#a8a59c", ROCK, 10, 0.27)
        k.tube([q * 1.155, q * 1.165], 0.27, "#a8a59c", ROCK, 10, 0.02)
    for i, p in enumerate(k.p):
        k.p[i] = (p[0] + [0, 0.5, 0], *p[1:])
    return k.out()


def harubang():
    """돌하르방: 벙거지, 왕방울 눈, 큰 코, 배 위에 모은 두 손"""
    from sdf import ellipsoid, nets, decimate, grad, smin

    f0 = [((0, 0.42, 0), (0.30, 0.52, 0.25)), ((0, 0.85, 0), (0.27, 0.36, 0.23)), ((0, 1.22, 0.01), (0.215, 0.27, 0.205))]
    hat = [((0, 1.42, 0), (0.275, 0.055, 0.265)), ((0, 1.53, 0), (0.185, 0.17, 0.18))]
    face = [((-0.085, 1.27, 0.185), (0.062, 0.05, 0.045)), ((0.085, 1.27, 0.185), (0.062, 0.05, 0.045)), ((0, 1.19, 0.215), (0.042, 0.085, 0.05)), ((0, 1.065, 0.185), (0.095, 0.022, 0.035)),
            ((-0.235, 1.2, 0), (0.04, 0.12, 0.06)), ((0.235, 1.2, 0), (0.04, 0.12, 0.06)), ((-0.12, 0.80, 0.2), (0.15, 0.052, 0.055)), ((0.13, 0.64, 0.225), (0.15, 0.052, 0.055)), ((-0.27, 0.86, 0.04), (0.07, 0.2, 0.1)), ((0.27, 0.80, 0.04), (0.07, 0.24, 0.1))]

    def f(P):
        d = None
        for c, R in f0:
            q = ellipsoid(P, c, R)
            d = q if d is None else smin(d, q, 0.09)
        for c, R in hat:
            d = smin(d, ellipsoid(P, c, R), 0.03)
        for c, R in face:
            d = smin(d, ellipsoid(P, c, R), 0.022)
        return d + 0.006 * np.sin(P[..., 0] * 40) * np.sin(P[..., 1] * 37) * np.sin(P[..., 2] * 43)

    v, t = nets(f, (-0.42, -0.02, -0.36), (0.42, 1.78, 0.36), 0.026)
    v, t = decimate(v, t, 1500)
    n = grad(f, v)
    k = K()
    k.box((0, 0.02, 0), (0.86, 0.16, 0.8), "#5d5a56", ROCK, (0.94, 0.94))
    return [join([(v, n, t, "#565350", 0, ROCK, np.clip(0.6 + v[:, 1] * 0.5, 0.6, 1), 0), *k.p])]


def boat(squid):
    """연안 고깃배 (흰 배에 파란 띠, 조타실, 돛대; 강원은 집어등 줄). +z = 뱃머리, y 0 = 물"""
    k = K()
    Z = np.linspace(-4.3, 4.6, 15)
    hw = lambda z: 1.42 * (1 - max(0, (z - 0.2) / 4.5) ** 2.1) * (1 - 0.13 * max(0, (-z - 1.5) / 2.8))
    top = lambda z: 0.86 + 0.62 * max(0, z / 4.6) ** 1.8 + 0.08 * max(0, -z / 4.3)
    P, T = [], []
    for z in Z:
        w, y = max(hw(z), 0.03), top(z)
        P += [(-w, y, z), (-w * 0.93, 0.32, z), (-w * 0.55, -0.45, z), (w * 0.55, -0.45, z), (w * 0.93, 0.32, z), (w, y, z)]
    for i in range(len(Z) - 1):
        for j in range(5):
            a, b = i * 6 + j, i * 6 + j + 1
            T += [(a, b, b + 6), (a, b + 6, a + 6)]
    T += [(0, 5, 1), (1, 5, 4), (1, 4, 2), (2, 4, 3)]
    k.add(P, [(a, c, b) for a, b, c in T], "#e9ecec", PAINT)
    # 파란 띠, 뱃전, 갑판
    for sg in (-1, 1):
        q, t = [], []
        for z in Z:
            w, y = max(hw(z), 0.03) + 0.012, top(z)
            q += [(sg * w, y - 0.12, z), (sg * (w - 0.02), y - 0.34, z)]
        for i in range(len(Z) - 1):
            a = i * 2
            t += [(a, a + 2, a + 3), (a, a + 3, a + 1)] if sg > 0 else [(a, a + 3, a + 2), (a, a + 1, a + 3)]
        k.add(q, t, "#1f5a9c", PAINT)
        k.tube([(sg * max(hw(z), 0.02), top(z), z) for z in Z], 0.045, "#d8d4c6", MATTE, 6)
    q, t = [], []
    for z in Z:
        w = max(hw(z) - 0.03, 0.02)
        q += [(-w, top(z) - 0.3, z), (w, top(z) - 0.3, z)]
    for i in range(len(Z) - 1):
        a = i * 2
        t += [(a, a + 2, a + 3), (a, a + 3, a + 1)]
    k.add(q, t, "#3f7f6a", MATTE)
    k.box((0, 1.62, -1.6), (1.55, 2.1, 1.9), "#eef0ee", PAINT, (0.96, 0.92))
    k.box((0, 2.12, -1.6), (1.62, 0.52, 1.76), "#101417", GLASS, (0.98, 0.97))
    k.box((0, 2.72, -1.6), (1.8, 0.1, 2.2), "#1f5a9c", PAINT)
    k.tube([(0, 2.7, -1.6), (0, 5.0, -1.6)], 0.045, "#c9ccd0", METAL, 6)
    k.tube([(0, 1.0, 2.9), (0, 3.6, 2.8)], 0.045, "#c9ccd0", METAL, 6)
    k.tube([(0, 4.8, -1.6), (0, 3.5, 2.8), (0, 1.45, 4.5)], 0.012, "#50555a", METAL, 3)
    k.box((0, 3.25, -1.5), (0.9, 0.12, 0.16), "#eef0ee", PAINT)
    k.box((0, 0.85, 1.2), (1.1, 0.34, 0.9), "#d8dad6", MATTE)
    for x, z, h in ((-0.6, 2.2, "#e2662a"), (0.5, 2.5, "#e2662a"), (-0.7, -3.4, "#2e6fb0"), (0.6, -3.5, "#3b3f42")):
        k.rev([(0.2, 0), (0.26, 0.24), (0.1, 0.36), (0, 0.38)], h, MATTE, 10, (x, 0.64, z))
    for sg in (-1, 1):
        for z in (-3, -1, 1):
            k.tube([(sg * (hw(z) + 0.14), 0.9, z), (sg * (hw(z) + 0.14), 0.32, z)], 0.13, "#17181a", MATTE, 8)
    if squid:
        for sg in (-0.55, 0.55):
            k.tube([(sg, 3.35, -1.6), (sg, 3.05, 2.8)], 0.02, "#50555a", METAL, 4)
            for i in range(9):
                z = -1.2 + i * 0.46
                y = 3.35 - 0.3 * (z + 1.6) / 4.4
                k.rev([(0, -0.34), (0.085, -0.28), (0.1, -0.16), (0.05, -0.04), (0.03, 0)], "#fff4dc", LAMP, 8, (sg, y, z))
    return k.out()


if __name__ == "__main__":
    items = {
        "t_palm0": [palm(2)], "t_palm1": [palm(7)],
        "t_citrus0": [broad("citrus", 4)],
        "t_ever0": [broad("ever", 3)], "t_ever1": [broad("ever", 9)],
        "t_reed0": [tuft(3, 1.75, 1.5, 1)],
        "t_canola0": [tuft(3, 0.95, 1.1, 2)],
        "t_tuft0": [tuft(3, 0.34, 0.55, 3)],
        "s_crag0": crag(1, (1.0, 0.75, 0.85)), "s_crag1": crag(5, (1.5, 0.6, 1.0)), "s_crag2": crag(8, (0.8, 1.25, 0.8)),
        "s_tetra": tetra(), "s_haru": harubang(), "s_boat": boat(False), "s_boatl": boat(True),
    }
    for k, v in items.items():
        print(k, len(v[0]["pos"]), len(v[0]["idx"]))
    pack(items, os.path.join(OUT, "coast.pack"))
    w = cards(os.path.join(OUT, "leaf-coast.webp"))
    print("leaf-coast", os.path.getsize(os.path.join(OUT, "leaf-coast.webp")))
    p = Image.new("RGB", (512 * 5, 512), (150, 190, 230))
    for i in range(5):
        c = w.crop((0, 512 * i, 512, 512 * i + 512))
        p.paste(c.convert("RGB"), (512 * i, 0), c.split()[3])
    p.save("/tmp/claude-0/s/660410581082/look/leaf-coast.png")
