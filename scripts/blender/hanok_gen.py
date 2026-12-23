"""
민가·궁가 한옥 생성기 (Blender 파이썬 bpy) — 칸 너비·칸마다 벽 종류·지붕 끝 모양·차양·담을 값으로 넣으면 지어 줌

궁궐용 hanok_kit.py(단청·공포·원기둥)와 달리 단청 없는 사대부집·궁가용:
 - body(): 채 하나. 네 면마다 [(칸 너비, 벽 종류), …] — 'door'·'open'·'win'·'plank'·'gate'·'plaster'·'street'·'brick' …
 - roof(): 용마루 한 줄 지붕. 두 끝을 따로 정함 — 'hipgable'(팔작)·'hip'(우진각)·'gable'(맞배)·'cut'(다른 지붕 속으로 들어감).
   ㄱ·ㄷ·ㅁ·T자 집은 지붕을 겹쳐 넣으면 회첨(골)이 저절로 생김. 처마 안허리곡·앙곡, 기와골은 물매 방향 그대로
 - awning()(함석 차양), base()(장대석 기단), stairs(), wall()(기와 얹은 담), chimney(), plaque()(현판), pillars_text()(주련)
좌표는 hanok_kit 과 같음(three.js: x 동, y 위, z 남, 미터). 재질 GB_h* 는 map/hanokMaterials.ts 가 바꿔 입힘.
벽·창호는 GB_hPanel 한 장(4×4 칸 그림)에서 칸을 골라 붙여 재질 수(그리기 횟수)를 줄임.
"""
import json
import math
import os
import struct

import hanok_kit as hk
from hanok_kit import Part, add, bpy, cross, down_f, lerp, mul, norm, sub, up_f, yv  # noqa: F401

NEW = {
    "GB_hTile": (0.3, 0.31, 0.33), "GB_hEave": (0.4, 0.4, 0.4), "GB_hSoffit": (0.35, 0.25, 0.17), "GB_hRidge": (0.32, 0.33, 0.35),
    "GB_hWood": (0.25, 0.16, 0.11), "GB_hPanel": (0.8, 0.76, 0.68), "GB_hStone": (0.72, 0.69, 0.63), "GB_hTop": (0.78, 0.73, 0.64),
    "GB_hWall": (0.6, 0.58, 0.54), "GB_hMetal": (0.62, 0.65, 0.66), "GB_hSand": (0.82, 0.74, 0.62), "GB_hLime": (0.84, 0.81, 0.75),
    "GB_hSlate": (0.35, 0.38, 0.38), "GB_hTrim": (0.23, 0.22, 0.22), "GB_hSlope": (0.54, 0.6, 0.36), "GB_hPine": (0.3, 0.44, 0.26),
}
for _n, _c in NEW.items():
    if _n not in hk.MI:
        hk.MI[_n] = len(hk.MATS)
        hk.MATS.append(_n)
        hk.COLORS[_n] = _c
        _m = bpy.data.materials.new(_n)
        _m.diffuse_color = (*_c, 1)

# GB_hPanel 그림 칸 (왼쪽 위부터 4×4). hanokMaterials.ts 의 순서와 같아야 함
CELL = {n: i for i, n in enumerate([
    "door", "door2", "win", "plank",
    "gate", "plaster", "street", "street0",
    "open", "brick", "gable", "aja",
    "plaque1", "plaque2", "scroll", "yang",
])}
PAD = 5 / 1024


def cell_uv(kind, u0=0.0, v0=0.0, u1=1.0, v1=1.0):
    """칸 안의 (0..1, 아래가 0) 네모 → 그림 좌표"""
    i = CELL[kind]
    c, r = i % 4, i // 4
    x0, y0 = c / 4 + PAD, 1 - (r + 1) / 4 + PAD
    k = 1 / 4 - 2 * PAD
    return [(x0 + u0 * k, y0 + v0 * k), (x0 + u1 * k, y0 + v0 * k), (x0 + u1 * k, y0 + v1 * k), (x0 + u0 * k, y0 + v1 * k)]


def quad(P, a, b, y0, y1, n, mat, uv):
    """a→b (x, z) 세로 네모. n = 바깥 방향 (x, z). uv는 밖에서 봐서 왼쪽 아래부터"""
    # 밖에서 봐서 왼쪽 = 바깥 방향을 오른쪽으로 90도 돌린 쪽의 반대
    rx, rz = n[1], -n[0]  # 밖에서 본 오른쪽
    if (b[0] - a[0]) * rx + (b[1] - a[1]) * rz < 0:
        a, b = b, a
    P.face([(a[0], y0, a[1]), (b[0], y0, b[1]), (b[0], y1, b[1]), (a[0], y1, a[1])], mat, uv)


def panel(P, a, b, y0, y1, n, kind, sub_=(0, 0, 1, 1)):
    quad(P, a, b, y0, y1, n, "GB_hPanel", cell_uv(kind, *sub_))


# ───────────────────────── 지붕 ─────────────────────────

def _steps(L, l0, l1):
    """처마를 따라 자를 자리(0..1): 추녀 쪽만 촘촘히"""
    ds = [0.0, 0.7, 1.5, 2.6, 4.2]
    out = {0.0, 1.0}
    for d in ds:
        if l0 and d < L * 0.45:
            out.add(d / L)
        if l1 and d < L * 0.45:
            out.add(1 - d / L)
    out.add(0.5)
    return sorted(out)


def roof(P, ax, a0, a1, c, b, ye, H, e0="hipgable", e1="hipgable", lift=0.35, flare=0.3, vg=0.52, rw=0.3, b2=None, n=7, over=1.25, soffit=True, ridge=0.42, t=0.17):
    """ax = 용마루 방향 'x'(동서)·'z'(남북). a0..a1 = 처마 끝에서 끝(용마루 방향), c = 용마루 자리, b = 처마 끝까지 반깊이
    (b2 = 다른 쪽 반깊이), ye = 처마 끝(기와 윗면) 높이, H = 처마에서 용마루까지, over = 처마 밑이 보이는 깊이"""
    b2 = b2 or b
    L = a1 - a0
    hipped = lambda e: e in ("hip", "hipgable")  # noqa: E731
    lifted = lambda e: e != "cut"  # noqa: E731
    lk = lambda e: 0.0 if e == "cut" else 0.55 if e == "gable" else 1.0  # noqa: E731
    bm = (b + b2) / 2

    def W(p, q, y):
        """용마루 방향 p, 가로 q → three 좌표"""
        return (p, y, c + q) if ax == "x" else (c + q, y, p)

    def kk(d, half):
        D = min(6.0, half)
        return max(0.0, 1 - d / D) ** 2.1 if D > 0 else 0.0

    def ins(e, v):
        return bm * min(v, vg if e == "hipgable" else 1.0) if hipped(e) else 0.0

    def long_(f, v, sg):
        B = b if sg > 0 else b2
        d0, d1 = f * L, (1 - f) * L
        k = max(kk(d0, L / 2) * lk(e0), kk(d1, L / 2) * lk(e1)) * (1 - v) ** 2
        l, r = a0 + ins(e0, v), a1 - ins(e1, v)
        p = l + (r - l) * f
        if hipped(e0) and f == 0:
            p -= flare * k
        if hipped(e1) and f == 1:
            p += flare * k
        return W(p, sg * (B * (1 - v) + flare * k), ye + H * yv(v) + lift * k)

    def short(f, v, end):
        """짧은 면(추녀 사이). end 0 = a0 쪽, 1 = a1 쪽"""
        w = b + b2
        d0, d1 = f * w, (1 - f) * w
        k = max(kk(d0, w / 2), kk(d1, w / 2)) * (1 - v) ** 2
        q0, q1 = -b2 * (1 - v), b * (1 - v)
        q = q0 + (q1 - q0) * f
        if f == 0:
            q -= flare * k
        if f == 1:
            q += flare * k
        i = bm * v - (0 if v > 0 else 0)
        p = a0 + i - flare * k if end == 0 else a1 - i + flare * k
        return W(p, q, ye + H * yv(v) + lift * k)

    TU = 2.4
    slope = math.hypot(bm, H)

    def surf(fn, fs, vs, along, mat="GB_hTile"):
        P.grid(len(fs) - 1, len(vs) - 1, lambda i, j: fn(fs[i], vs[j]), lambda i, j: (along(fn(fs[i], vs[j])) / TU, vs[j] * slope / TU), mat, up_f)

    def edge(fn, fs, along, out):
        """기와 끝(와구토) 띠 + 처마 밑(서까래)"""
        def ok(nn, p):
            return nn[0] * out[0] + nn[2] * out[1] > 0
        P.grid(len(fs) - 1, 1, lambda i, j: add(fn(fs[i], 0), (0, -t * 1.35 * j, 0)), lambda i, j: (along(fn(fs[i], 0)) / TU, 1 - j), "GB_hEave", ok, smooth=False)
        if soffit:
            v1 = min(0.7, over / bm)
            vs = (0.0, v1)

            def g(i, j):
                p = fn(fs[i], vs[j])
                return add(p, (0, -t * 1.35 + 0.02, 0)) if j == 0 else (p[0], p[1] - t * 1.35 - 0.1, p[2])
            P.grid(len(fs) - 1, 1, g, lambda i, j: (along(fn(fs[i], 0)) / TU, j), "GB_hSoffit", down_f, smooth=False)

    ip = 0 if ax == "x" else 2
    iq = 2 - ip
    vs = [i / n for i in range(n + 1)]
    fs = _steps(L, lifted(e0), lifted(e1))
    # 팔작이면 합각이 시작되는 높이에서 정확히 꺾이게
    if "hipgable" in (e0, e1):
        vs = sorted(set([v for v in vs if abs(v - vg) > 0.06] + [vg]))
    for sg in (1, -1):
        surf(lambda f, v, sg=sg: long_(f, v, sg), fs, vs, lambda p: p[ip])
        edge(lambda f, v, sg=sg: long_(f, v, sg), fs, lambda p: p[ip], (0, sg) if ax == "x" else (sg, 0))
    w = b + b2
    for end, e in ((0, e0), (1, e1)):
        if not hipped(e):
            continue
        fq = _steps(w, True, True)
        vtop = min(1.0, vg + 0.75 / bm) if e == "hipgable" else 1.0
        vq = [v for v in vs if v < vtop - 0.05] + [vtop]
        surf(lambda f, v, end=end: short(f, v, end), fq, vq, lambda p: p[iq])
        o = -1 if end == 0 else 1
        edge(lambda f, v, end=end: short(f, v, end), fq, lambda p: p[iq], (o, 0) if ax == "x" else (0, o))

    # ── 마루 ──
    def ridge_line(pts, w_, h_, lift_=0.0):
        s = 0.0
        for i in range(len(pts) - 1):
            p, q = pts[i], pts[i + 1]
            ln = math.dist(p, q)
            if ln < 0.02:
                continue
            P.beam(p, q, w_, h_, "GB_hRidge", lift=lift_, uvlen=1.2)
            s += ln

    def tip(p, q, s_):
        """망와·머거불: 마루 끝에 선 기와 한 장"""
        d = norm((p[0] - q[0], 0, p[2] - q[2]))
        P.beam(add(p, mul(d, -0.05)), add(add(p, mul(d, 0.08)), (0, 0.05, 0)), s_ * 0.86, s_ * 1.02, "GB_ridgeCap")

    vt = [i / 5 for i in range(6)]
    for f, e in ((0.0, e0), (1.0, e1)):
        if e == "cut":
            continue
        for sg in (1, -1):
            if hipped(e):
                top = vg if e == "hipgable" else 1.0
                pts = [long_(f, v * top, sg) for v in vt]
                ridge_line(pts, rw * 0.85, rw * 0.75)
                tip(pts[0], pts[1], rw * 0.95)
            if e == "hipgable":
                pts = [long_(f, vg + (1 - vg) * v * 0.97, sg) for v in (0, 0.5, 1)]
                ridge_line(pts, rw * 0.9, rw * 0.9)
                tip(pts[0], pts[1], rw)
            if e == "gable":
                pts = [long_(f, v * 0.97, sg) for v in vt]
                ridge_line(pts, rw * 0.8, rw * 0.6)
                tip(pts[0], pts[1], rw * 0.9)
    # 용마루: 양 끝이 살짝 들림
    r0, r1 = a0 + ins(e0, 1), a1 - ins(e1, 1)
    k_end = 0.22
    prof = [(0, 1.0), (0.12, 0.5), (0.3, 0.12), (0.5, 0.0), (0.7, 0.12), (0.88, 0.5), (1, 1.0)]
    pts = []
    for f, k in prof:
        k = k * (0 if (f < 0.5 and e0 == "cut") or (f > 0.5 and e1 == "cut") else 1)
        pts.append(W(r0 + (r1 - r0) * f, 0, ye + H - 0.08 + k_end * k))
    ridge_line(pts, rw * 1.05, ridge)
    for i in range(len(pts) - 1):
        P.beam(pts[i], pts[i + 1], rw * 0.75, 0.1, "GB_ridgeCap", lift=ridge)
    if e0 != "cut":
        tip(add(pts[0], (0, ridge * 0.35, 0)), pts[1], rw * 1.25)
    if e1 != "cut":
        tip(add(pts[-1], (0, ridge * 0.35, 0)), pts[-2], rw * 1.25)

    # ── 합각 벽 (팔작·맞배) ──
    for end, e in ((0, e0), (1, e1)):
        if e not in ("hipgable", "gable"):
            continue
        v0 = vg if e == "hipgable" else 0.0
        g = (bm * vg + 0.5) if e == "hipgable" else 0.55
        p = a0 + g if end == 0 else a1 - g
        m = 5
        pr = [(b * (1 - (v0 + (1 - v0) * i / m)), ye + H * yv(v0 + (1 - v0) * i / m) - 0.12) for i in range(m + 1)]
        pl = [(-b2 / b * q, y) for q, y in reversed(pr[:-1])]
        poly = pr + pl
        y0, y1 = poly[0][1], pr[-1][1]
        hw = pr[0][0]
        u = cell_uv("gable")
        (ux, uy), (vx, vy) = u[0], u[2]
        uvs = [(ux + (vx - ux) * (0.5 + q / hw * 0.5), uy + (vy - uy) * ((y - y0) / max(0.01, y1 - y0))) for q, y in poly]
        P.face2([W(p, q, y) for q, y in poly], "GB_hPanel", uvs)
        # 박공널
        for sg in (1, -1):
            rows = [W(a0 + (ins(e, 1) if e == "hipgable" else 0) + 0.06 if end == 0 else a1 - (ins(e, 1) if e == "hipgable" else 0) - 0.06, sg * q * (1 if sg > 0 else b2 / b), y - 0.2) for q, y in pr]
            for i in range(m):
                P.beam(rows[i], rows[i + 1], 0.06, 0.26, "GB_hWood")
    return ye + H + ridge


# ───────────────────────── 몸채 ─────────────────────────

def norm_spans(spec, total):
    """('door', 5) 또는 [(너비, 종류), …] → 너비를 total에 맞춤"""
    if isinstance(spec, tuple):
        kind, k = spec
        spec = [(1.0, kind)] * k
    s = sum(w for w, _ in spec)
    return [(w * total / s, k) for w, k in spec]


LOW = ("gate", "street", "street0", "brick")  # 땅(기단)부터 막힌 벽


def side(P, a, b, n, spec, y, h, post=0.22, sill=0.32, first=True, last=True, stone=True):
    """a→b (x, z) 한 면: 네모기둥·도리·하인방 + 칸마다 벽. n = 바깥 방향"""
    L = math.hypot(b[0] - a[0], b[1] - a[1])
    d = ((b[0] - a[0]) / L, (b[1] - a[1]) / L)
    ry = math.atan2(-d[1], d[0])
    spans = norm_spans(spec, L)
    s = 0.0
    at = lambda s_, o=0.0: (a[0] + d[0] * s_ + n[0] * o, a[1] + d[1] * s_ + n[1] * o)  # noqa: E731
    top = y + h
    k_n = len(spans)
    for i in range(k_n + 1):
        if (i > 0 or first) and (i < k_n or last):
            x, z = at(s)
            P.box(post, h, post, "GB_hWood", x, y, z, ry, top=False)
            if stone:
                P.box(post * 1.9, 0.16, post * 1.9, "GB_hStone", x, y - 0.02, z, ry, (0.3, 0.3))
        if i < k_n:
            w, kind = spans[i]
            if kind:
                p0, p1 = at(s + post / 2, 0.02), at(s + w - post / 2, 0.02)
                if kind in LOW:
                    panel(P, p0, p1, y, top - 0.26, n, kind)
                else:
                    quad(P, p0, p1, y, y + sill, n, "GB_hStone", [(0, 0), (w / 1.6, 0), (w / 1.6, 0.5), (0, 0.5)])
                    panel(P, p0, p1, y + sill, top - 0.26, n, kind)
                    m = at(s + w / 2, 0.05)
                    P.box(w - post, 0.14, 0.12, "GB_hWood", m[0], y + sill - 0.05, m[1], ry)
            s += w
    # 창방 + 도리
    c = at(L / 2)
    P.box(L + post, 0.28, post * 0.8, "GB_hWood", c[0], top - 0.28, c[1], ry, (L / 2, 1), top=False, bottom=True)


def body(P, x0, x1, z0, z1, y, h, s=None, n=None, e=None, w=None, **kw):
    """네모난 채. s·n은 서→동, e·w는 북→남 차례. None = 그 면은 다른 채와 붙어 비움"""
    if s:
        side(P, (x0, z1), (x1, z1), (0, 1), s, y, h, **kw)
    if n:
        side(P, (x0, z0), (x1, z0), (0, -1), n, y, h, **kw)
    if e:
        side(P, (x1, z0), (x1, z1), (1, 0), e, y, h, first=not n, last=not s, **kw)
    if w:
        side(P, (x0, z0), (x0, z1), (-1, 0), w, y, h, first=not n, last=not s, **kw)


def base(P, x0, x1, z0, z1, h, courses=3, top="GB_hTop", y=0.0):
    """장대석 기단"""
    w, d = x1 - x0, z1 - z0
    cx, cz = (x0 + x1) / 2, (z0 + z1) / 2
    for a, b, n, ln in (((x0, z1), (x1, z1), (0, 1), w), ((x1, z0), (x0, z0), (0, -1), w), ((x1, z1), (x1, z0), (1, 0), d), ((x0, z0), (x0, z1), (-1, 0), d)):
        quad(P, a, b, y, y + h, n, "GB_hStone", [(0, 0), (ln / 3.2, 0), (ln / 3.2, courses / 4), (0, courses / 4)])
    P.faceup([(x0, y + h, z1), (x1, y + h, z1), (x1, y + h, z0), (x0, y + h, z0)], top, [(x0 / 4, z1 / 4), (x1 / 4, z1 / 4), (x1 / 4, z0 / 4), (x0 / 4, z0 / 4)])
    return cx, cz


def stairs(P, x, z, h, w, n, k=3, y=0.0):
    """장대석 디딤돌 k단. n = 내려가는 방향"""
    ry = math.atan2(n[0], n[1])
    P.push(ry, x, 0, z)
    for i in range(k):
        hh = h * (k - i) / (k + 1)
        P.box(w, hh, 0.36, "GB_hStone", 0, y, 0.18 + 0.36 * i, 0, (w / 3.2, 0.25))
    P.pop()


def awning(P, a, b, y, out, n, drop=0.22, rod=2.46, ry0=None):
    """처마 끝에 단 함석 차양: a→b (x, z) 처마 선에서 n 쪽으로 out 만큼"""
    y0, y1 = y, y - drop
    q = [(a[0], y0, a[1]), (b[0], y0, b[1]), (b[0] + n[0] * out, y1, b[1] + n[1] * out), (a[0] + n[0] * out, y1, a[1] + n[1] * out)]
    L = math.hypot(b[0] - a[0], b[1] - a[1])
    uv = [(0, 0), (L / 1.0, 0), (L / 1.0, 1), (0, 1)]
    P.face2(q, "GB_hMetal", uv)
    P.beam((q[3][0], y1 - 0.05, q[3][2]), (q[2][0], y1 - 0.05, q[2][2]), 0.09, 0.09, "GB_hMetal")


def scrolls(P, xs, z, y, h, n=(0, 1), w=0.2):
    """주련: 기둥마다 흰 널"""
    for i, x in enumerate(xs):
        p = (x, z) if n[0] == 0 else (z, x)
        a = (p[0] - w / 2 * abs(n[1]) + n[0] * 0.14, p[1] - w / 2 * abs(n[0]) + n[1] * 0.14)
        b = (p[0] + w / 2 * abs(n[1]) + n[0] * 0.14, p[1] + w / 2 * abs(n[0]) + n[1] * 0.14)
        u = (i % 4) / 4
        quad(P, a, b, y, y + h, n, "GB_hPanel", cell_uv("scroll", u + 0.02, 0.0, u + 0.23, 1.0))


def plaque(P, x, z, y, w, h, n, cell, row, lean=0.16):
    """현판 (앞으로 조금 숙임). row 0 = 위 그림, 1 = 아래 그림"""
    v0 = 0.5 if row == 0 else 0.0
    rx, rz = n[1], -n[0]
    a = (x - rx * w / 2, z - rz * w / 2)
    b = (x + rx * w / 2, z + rz * w / 2)
    uv = cell_uv(cell, 0, v0, 1, v0 + 0.5)
    P.face([(a[0], y, a[1]), (b[0], y, b[1]), (b[0] + n[0] * lean, y + h, b[1] + n[1] * lean), (a[0] + n[0] * lean, y + h, a[1] + n[1] * lean)], "GB_hPanel", uv)
    m = lambda dy: (a[0] + n[0] * lean * dy - n[0] * 0.05, y + h * dy - 0.03, a[1] + n[1] * lean * dy - n[1] * 0.05)  # noqa: E731
    k = lambda dy: (b[0] + n[0] * lean * dy - n[0] * 0.05, y + h * dy - 0.03, b[1] + n[1] * lean * dy - n[1] * 0.05)  # noqa: E731
    P.beam(m(0), k(0), 0.08, 0.06, "GB_hWood")
    P.beam(m(1), k(1), 0.08, 0.06, "GB_hWood")


def rail(P, a, b, y, n, h=0.62):
    """평난간: 아자(亞字)살 난간 한 줄"""
    L = math.hypot(b[0] - a[0], b[1] - a[1])
    k = max(1, round(L / 1.2))
    for i in range(k):
        p, q = (a[0] + (b[0] - a[0]) * i / k, a[1] + (b[1] - a[1]) * i / k), (a[0] + (b[0] - a[0]) * (i + 1) / k, a[1] + (b[1] - a[1]) * (i + 1) / k)
        panel(P, p, q, y, y + h, n, "aja")
        panel(P, p, q, y, y + h, (-n[0], -n[1]), "aja")
    P.beam((a[0], y + h, a[1]), (b[0], y + h, b[1]), 0.1, 0.08, "GB_hWood")


# ───────────────────────── 담·굴뚝 ─────────────────────────

# GB_hWall 은 가로로 이어지는 띠 네 줄 (위부터): 사괴석+전벽돌 / 붉은 꽃담 / 화강석 옹벽 / 회벽 담
WALL_ROW = {"sago": 0, "red": 1, "retain": 2, "plain": 3}


def wall_quad(P, a, b, y0, y1, n, kind, u0=0.0, tw=2.4):
    r = WALL_ROW[kind]
    L = math.hypot(b[0] - a[0], b[1] - a[1])
    v0, v1 = 1 - (r + 1) / 4 + 0.006, 1 - r / 4 - 0.006
    quad(P, a, b, y0, y1, n, "GB_hWall", [(u0, v0), (u0 + L / tw, v0), (u0 + L / tw, v1), (u0, v1)])


def wall(P, a, b, h, kind="sago", th=0.5, y=0.0, cap=True, tw=2.4, ends=(True, True)):
    """기와 얹은 담 a→b (x, z). h = 담 몸 높이"""
    L = math.hypot(b[0] - a[0], b[1] - a[1])
    d = ((b[0] - a[0]) / L, (b[1] - a[1]) / L)
    n = (-d[1], d[0])
    o = th / 2
    for sg in (1, -1):
        nn = (n[0] * sg, n[1] * sg)
        wall_quad(P, (a[0] + nn[0] * o, a[1] + nn[1] * o), (b[0] + nn[0] * o, b[1] + nn[1] * o), y, y + h, nn, kind, tw=tw)
    for (p, sg, on) in ((a, -1, ends[0]), (b, 1, ends[1])):
        if on:
            wall_quad(P, (p[0] + n[0] * o, p[1] + n[1] * o), (p[0] - n[0] * o, p[1] - n[1] * o), y, y + h, (d[0] * sg, d[1] * sg), kind, tw=tw)
    if not cap:
        return
    ov, rh = 0.24, 0.3
    yt = y + h
    for sg in (1, -1):
        e = o + ov
        q = [(a[0] + n[0] * sg * e, yt, a[1] + n[1] * sg * e), (b[0] + n[0] * sg * e, yt, b[1] + n[1] * sg * e), (b[0], yt + rh, b[1]), (a[0], yt + rh, a[1])]
        P.faceup(q, "GB_hTile", [(0, 0), (L / 2.4, 0), (L / 2.4, 0.25), (0, 0.25)])
        quad(P, (q[0][0], q[0][2]), (q[1][0], q[1][2]), yt - 0.13, yt, (n[0] * sg, n[1] * sg), "GB_hEave", [(0, 0.35), (L / 2.4, 0.35), (L / 2.4, 1), (0, 1)])
        P.face2([(q[0][0], yt - 0.12, q[0][2]), (q[1][0], yt - 0.12, q[1][2]), (b[0], yt - 0.05, b[1]), (a[0], yt - 0.05, a[1])], "GB_hStone")
    P.beam((a[0], yt + rh - 0.04, a[1]), (b[0], yt + rh - 0.04, b[1]), 0.22, 0.16, "GB_hRidge", uvlen=1.2)


def chimney(P, x, z, h, w=0.9, d=0.7, red=False, pots=2, y=0.0):
    """전벽돌 굴뚝 + 기와 갓 + 연가"""
    P.box(w * 1.2, 0.35, d * 1.2, "GB_hStone", x, y, z, 0, (0.4, 0.25))
    k = "red" if red else "sago"
    hw, hd = w / 2, d / 2
    for a, b, n in (((x - hw, z + hd), (x + hw, z + hd), (0, 1)), ((x - hw, z - hd), (x + hw, z - hd), (0, -1)), ((x + hw, z - hd), (x + hw, z + hd), (1, 0)), ((x - hw, z - hd), (x - hw, z + hd), (-1, 0))):
        if red:
            wall_quad(P, a, b, y + 0.35, y + h, n, k)
        else:
            panel(P, a, b, y + 0.35, y + h, n, "brick", (0, 0.45, 0.4, 1))
    P.box(w * 1.35, 0.1, d * 1.35, "GB_hStone", x, y + h, z, 0, (0.4, 0.1), bottom=True)
    P.box(w * 1.2, 0.18, d * 1.2, "GB_ridgeCap", x, y + h + 0.1, z)
    for i in range(pots):
        P.cyl(0.14, 0.12, 0.38, 7, "GB_ridgeCap", x + (i - (pots - 1) / 2) * 0.36, y + h + 0.28, z)


# ───────────────────────── 소나무 ─────────────────────────

def _rand(seed):
    r = math.sin(seed * 12.9898 + 4.1) * 43758.5453
    return r - math.floor(r)


def puff(P, x, y, z, rx, ry, rz, seed, mat="GB_hPine", n=8):
    """울퉁불퉁한 납작 잎 덩어리"""
    rings = [(-0.55, 0.62), (0.05, 1.0), (0.6, 0.72)]
    pts = []
    for j, (h, r) in enumerate(rings):
        row = []
        for i in range(n):
            a = 2 * math.pi * (i + 0.5 * (j % 2)) / n
            k = r * (0.82 + 0.36 * _rand(seed + i * 7 + j * 31))
            row.append((x + math.cos(a) * rx * k, y + ry * (h + 0.3 * (_rand(seed + i * 3 + j * 17) - 0.5)), z + math.sin(a) * rz * k))
        pts.append(row)
    top, bot = (x, y + ry, z), (x, y - ry * 0.75, z)
    for i in range(n):
        j = (i + 1) % n
        P.face([bot, pts[0][i], pts[0][j]], mat)
        P.face([pts[2][j], pts[2][i], top], mat)
        for lo, hi in ((pts[0], pts[1]), (pts[1], pts[2])):
            P.face([lo[j], lo[i], hi[i], hi[j]], mat)


def pine(P, x, y, z, h, seed=0, lean=0.12):
    """조선 소나무: 휘어 오른 줄기, 위쪽 가지 끝마다 납작한 솔잎 덩어리"""
    a0 = _rand(seed) * 6.283
    prev, pts = (x, y - 0.2, z), []
    seg = 5
    for i in range(1, seg + 1):
        t = i / seg
        b = a0 + 1.6 * math.sin(t * 3 + seed)
        off = lean * h * t + 0.35 * math.sin(t * 5 + seed)
        p = (x + math.cos(b) * off, y + h * 0.8 * t, z + math.sin(b) * off)
        w = 0.4 * (1.12 - 0.75 * t) * h / 8.5
        P.beam(add(prev, (0, -w * 0.3, 0)), add(p, (0, w * 0.2, 0)), w, w, "GB_bark")
        prev = p
        pts.append(p)
    tx = pts[-1]
    puff(P, tx[0], tx[1] + h * 0.04, tx[2], h * 0.2, h * 0.09, h * 0.18, seed)
    for k in range(5):
        base_ = pts[2 + k % 3] if k < 4 else pts[-2]
        a = a0 + k * 2.4 + _rand(seed + k) * 0.8
        r = h * (0.17 + 0.1 * _rand(seed + k * 5))
        q = (base_[0] + math.cos(a) * r, base_[1] + h * (0.07 + 0.05 * _rand(seed + k * 9)), base_[2] + math.sin(a) * r)
        P.beam(base_, q, 0.12 * h / 8.5, 0.12 * h / 8.5, "GB_bark")
        s = h * (0.15 + 0.05 * _rand(seed + k * 11))
        puff(P, q[0], q[1] + 0.1, q[2], s, s * 0.42, s * 0.9, seed + k * 13 + 3, n=7)


def broadleaf(P, x, y, z, h, seed=0):
    """느티나무·회화나무: 갈라지는 줄기 + 둥근 잎 덩어리 여럿"""
    P.cyl(h * 0.035, h * 0.024, h * 0.34, 7, "GB_bark", x, y - 0.1, z, top=False)
    fork = (x, y + h * 0.3, z)
    for k in range(6):
        a = seed * 1.7 + k * 1.047 + _rand(seed + k) * 0.5
        r = h * (0.2 + 0.1 * _rand(seed + k * 3)) * (0.0 if k == 5 else 1)
        q = (x + math.cos(a) * r, y + h * (0.55 + 0.14 * _rand(seed + k * 7)) + (h * 0.12 if k == 5 else 0), z + math.sin(a) * r)
        P.beam(fork, q, h * 0.02, h * 0.02, "GB_bark")
        s = h * (0.18 + 0.05 * _rand(seed + k * 11))
        puff(P, q[0], q[1], q[2], s, s * 0.78, s, seed + k * 17, mat="GB_leaf", n=8)


# ───────────────────────── 파일 줄이기 ─────────────────────────

def pack(path):
    """glb 법선을 부호 있는 8비트(KHR_mesh_quantization)로 줄임 — 휴대폰이 받을 크기를 4분의 1쯤 덜어 냄.
    자리·UV는 그대로(three 쪽이 자리를 곧바로 옮겨 쓰므로)"""
    raw = open(path, "rb").read()
    n = struct.unpack_from("<I", raw, 12)[0]
    g = json.loads(raw[20:20 + n])
    blob = raw[20 + n + 8:]
    normals = {p["attributes"]["NORMAL"] for m in g["meshes"] for p in m["primitives"]}
    out = bytearray()
    views = []
    for i, a in enumerate(g["accessors"]):
        v = g["bufferViews"][a["bufferView"]]
        d = blob[v.get("byteOffset", 0) + a.get("byteOffset", 0):][:v["byteLength"]]
        nv = {"buffer": 0, "byteOffset": len(out)}
        if i in normals:
            f = struct.unpack_from(f"<{a['count'] * 3}f", d)
            d = b"".join(struct.pack("<4b", *(max(-127, min(127, round(q * 127))) for q in f[k:k + 3]), 0) for k in range(0, len(f), 3))
            a["componentType"], a["normalized"] = 5120, True
            a.pop("min", None)
            a.pop("max", None)
            nv["byteStride"] = 4
        if "target" in v:
            nv["target"] = v["target"]
        a["bufferView"] = len(views)
        a.pop("byteOffset", None)
        nv["byteLength"] = len(d)
        out += d + b"\0" * (-len(d) % 4)
        views.append(nv)
    g["bufferViews"] = views
    g["buffers"] = [{"byteLength": len(out)}]
    for k in ("extensionsUsed", "extensionsRequired"):
        g[k] = sorted(set(g.get(k, [])) | {"KHR_mesh_quantization"})
    j = json.dumps(g, separators=(",", ":")).encode()
    j += b" " * (-len(j) % 4)
    with open(path, "wb") as f:
        f.write(struct.pack("<4sII", b"glTF", 2, 28 + len(j) + len(out)) + struct.pack("<I4s", len(j), b"JSON") + j + struct.pack("<I4s", len(out), b"BIN\0") + out)
    print("packed", os.path.getsize(path))
