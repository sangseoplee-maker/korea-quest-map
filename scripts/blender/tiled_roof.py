"""
진짜 한옥 지붕 도구 (Blender 파이썬 bpy) — 서까래·부연·추녀·평고대, 용마루·내림마루·추녀마루, 박공을 실제 조각으로.

기와는 여기서 놓지 않고 three.js(map/tiledRoof.ts)가 같은 식(src/data/tiledRoofs.json)으로 한 장씩 얹음 —
기와 한 장의 모양(암키와·수키와·막새·망와)만 tiles() 로 만들어 glb 에 같이 넣음.
좌표는 hanok_kit 과 같음(x 동, y 위, z 남, 미터).
"""
import json
import math
import os

from hanok_gen import add, cross, down_f, hk, lerp, mul, norm, sub, up_f  # noqa: F401
from hanok_kit import dot

SPEC = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../src/data/tiledRoofs.json"), encoding="utf8"))


def yv(t):
    """물매 곡선 (처마 0 → 용마루 1) — tiledRoof.ts 와 같은 식"""
    return 0.54 * t + 0.46 * t * t


def mats(d):
    """재질 이름 더하기 {이름: 미리보기 색}"""
    for n, c in d.items():
        if n in hk.MI:
            continue
        hk.MI[n] = len(hk.MATS)
        hk.MATS.append(n)
        hk.COLORS[n] = c
        m = hk.bpy.data.materials.new(n)
        m.diffuse_color = (*c, 1)


# ───────────────────────── 나무 부재 (결 무늬: 그림 한 장 = 길이 1.6m × 너비 0.4m) ─────────────────────────

_k = [0]


def _r():
    _k[0] += 1
    a = math.sin(_k[0] * 12.9898 + 4.1) * 43758.5453
    return a - math.floor(a)


def bar(P, p1, p2, w, h, mat="CW_wood", up=None, ends=True, bottom=True, top=True):
    """네모 부재 (p1·p2 = 단면 가운데)"""
    d = sub(p2, p1)
    ln = math.sqrt(dot(d, d))
    if ln < 1e-4:
        return
    d = mul(d, 1 / ln)
    u = up or ((1, 0, 0) if abs(d[1]) > 0.95 else (0, 1, 0))
    u = norm(sub(u, mul(d, dot(u, d))))
    s = cross(d, u)
    u0, v0 = _r(), _r()

    def C(p, a, b):
        return add(add(p, mul(u, a * h / 2)), mul(s, b * w / 2))

    U = ln / 1.6
    for (a0, b0), (a1, b1), size, on in (((-1, 1), (1, 1), h, True), ((1, 1), (1, -1), w, top), ((1, -1), (-1, -1), h, True), ((-1, -1), (-1, 1), w, bottom)):
        if not on:
            v0 += size / 0.4
            continue
        V = size / 0.4
        P.face([C(p1, a0, b0), C(p2, a0, b0), C(p2, a1, b1), C(p1, a1, b1)], mat, [(u0, v0), (u0 + U, v0), (u0 + U, v0 + V), (u0, v0 + V)])
        v0 += V
    if ends:
        e = [(0.02, 0.02), (0.1, 0.02), (0.1, 0.1), (0.02, 0.1)]
        P.face([C(p2, -1, 1), C(p2, -1, -1), C(p2, 1, -1), C(p2, 1, 1)], mat, e)
        P.face([C(p1, -1, -1), C(p1, -1, 1), C(p1, 1, 1), C(p1, 1, -1)], mat, e)


def post(P, x, z, y0, y1, w=0.21, mat="CW_wood", d=None):
    bar(P, (x, y0, z), (x, y1, z), d or w, w, mat, up=(1, 0, 0), ends=False)


def rod(P, p1, p2, r, n=8, mat="CW_wood", cap="CW_woodEnd", r2=None, cap1=False):
    """둥근 부재 (매끈한 법선) + 앞 끝 마구리"""
    d = norm(sub(p2, p1))
    u = norm(cross(d, (1, 0, 0) if abs(d[1]) > 0.9 else (0, 1, 0)))
    s = cross(d, u)
    ln = math.sqrt(dot(sub(p2, p1), sub(p2, p1)))
    r2 = r if r2 is None else r2
    u0, v0 = _r(), _r()

    def Q(p, rr, i):
        a = 2 * math.pi * i / n
        return add(p, add(mul(u, math.cos(a) * rr), mul(s, math.sin(a) * rr)))

    P.grid(n, 1, lambda i, j: Q(p2 if j else p1, r2 if j else r, i), lambda i, j: (u0 + (ln / 1.6 if j else 0), v0 + 2 * math.pi * r / 0.4 * i / n), mat,
           lambda nn, p: dot(nn, sub(p, add(p1, mul(d, dot(sub(p, p1), d))))) > 0)
    for on, p, rr, o in ((cap, p2, r2, d), (cap1, p1, r, mul(d, -1))):
        if not on:
            continue
        ring = [Q(p, rr, i) for i in range(n)]
        if dot(cross(sub(ring[1], ring[0]), sub(ring[2], ring[0])), o) < 0:
            ring.reverse()
        P.face(ring, cap if on is cap else on, [(0.5 + 0.48 * math.cos(2 * math.pi * i / n), 0.5 + 0.48 * math.sin(2 * math.pi * i / n)) for i in range(n)])


# ───────────────────────── 지붕 면 (tiledRoof.ts 와 같은 식) ─────────────────────────

class Field:
    def __init__(self, name):
        self.o = SPEC[name]
        self.B = self.o["blocks"]

    @staticmethod
    def pq(b, x, z):
        return (x, z - b["c"]) if b["ax"] == "x" else (z, x - b["c"])

    @staticmethod
    def xz(b, p, q):
        return (p, b["c"] + q) if b["ax"] == "x" else (b["c"] + q, p)

    def t(self, b, p, q):
        v = 1 - abs(q) / b["b"]
        for e, d, i in ((b["e0"], p - b["a0"], b.get("i0", b["b"])), (b["e1"], b["a1"] - p, b.get("i1", b["b"]))):
            if e == "hip" or (e == "hipgable" and d < b["g"]):
                v = min(v, d / i)
        return v

    def h(self, b, p, q, t=None):
        t = self.t(b, p, q) if t is None else t
        t = max(0.0, min(1.0, t))
        m, hf, R = b["sag"]
        s = max(-1.0, min(1.0, (p - m) / hf))
        return b["H"] * yv(t) + R * s * s * t * t + b.get("y", 0)

    def corner(self, x, z):
        """추녀 솟음·안허리: (dx, dy, dz)"""
        D, F = self.o["D"], self.o["flare"]
        X = Y = Z = 0.0
        for cx, cz, sx, sz, L in self.o["corners"]:
            dx, dz = max(0.0, (x - cx) * sx), max(0.0, (z - cz) * sz)
            g1, g2 = max(0.0, 1 - dx / D) ** 2.2, max(0.0, 1 - dz / D) ** 2.2
            Y += L * g1 * g2
            X -= sx * F * g2 * max(0.0, 1 - dx / 2.6) ** 2
            Z -= sz * F * g1 * max(0.0, 1 - dz / 2.6) ** 2
        return X, Y, Z

    def S(self, x, z, h=None, b=None):
        """평면 자리 → 기와 바탕 면의 점"""
        if h is None:
            h = max((self.h(k, *self.pq(k, x, z)) for k in ([b] if b else self.B) if self.inside(k, x, z)), default=0.0)
        a, y, c = self.corner(x, z)
        return (x + a, self.o["ye"] + h + y, z + c)

    def inside(self, b, x, z):
        p, q = self.pq(b, x, z)
        return b["a0"] - 1e-6 <= p <= b["a1"] + 1e-6 and abs(q) <= b["b"] + 1e-6


# ───────────────────────── 처마 밑: 서까래·부연·평고대 ─────────────────────────

class Eave:
    """처마 한 변: A → B (처마 끝 선), n = 안쪽 방향, c0·c1 = 끝이 추녀(바깥 모서리)인지"""

    def __init__(self, F, A, B, n, c0=True, c1=True, wall=1.25, step=0.3):
        self.F, self.A, self.B, self.n, self.c0, self.c1, self.wall, self.step = F, A, B, n, c0, c1, wall, step
        self.L = math.hypot(B[0] - A[0], B[1] - A[1])
        self.u = ((B[0] - A[0]) / self.L, (B[1] - A[1]) / self.L)

    def edge(self, s):
        x, z = self.A[0] + self.u[0] * s, self.A[1] + self.u[1] * s
        X, Y, Z = self.F.corner(x, z)
        return x, z, X, Y, Z

    def at(self, s, d, y):
        """처마 끝에서 안으로 d, 처마 높이에서 y"""
        x, z, X, Y, Z = self.edge(s)
        k = max(0.0, 1 - d / 2.6) ** 2
        return (x + self.n[0] * d + X * k, self.F.o["ye"] + Y * max(0.0, 1 - d / 3.2) + y, z + self.n[1] * d + Z * k)

    # 부연 윗선·서까래 윗선 (처마 끝 높이 기준)
    Y1 = staticmethod(lambda d: -0.1 + 0.17 * d)
    Y2 = staticmethod(lambda d: -0.18 + 0.36 * (d - 0.5))

    def fan(self, s, d):
        """추녀 쪽 부채살: 안으로 갈수록 모서리 기둥 쪽에서 벗어나게 모음 → 안쪽 자리 s'"""
        r, c = self.wall + 1.5, d - 0.1
        o = s
        if self.c0 and s < r:
            o = s + (r - s) * c / (r - 0.1) if c < r else r
        if self.c1 and self.L - s < r:
            o = self.L - ((self.L - s) + (r - (self.L - s)) * c / (r - 0.1))
        return o

    def build(self, P, rafter=0.066, fly=0.075, deck="CW_soffit"):
        n = max(2, round(self.L / self.step))
        dI = self.wall + 0.45
        a0, a1 = (0.16 if self.c0 else -0.02), (0.16 if self.c1 else -0.02)
        S = [a0 + (self.L - a0 - a1) * i / n for i in range(n + 1)]
        for s in S:
            if (self.c0 and s < 0.12) or (self.c1 and self.L - s < 0.12):
                continue
            p0, p1 = self.at(self.fan(s, dI), dI, self.Y2(dI) - rafter), self.at(s, 0.46, self.Y2(0.46) - rafter)
            rod(P, p0, p1, rafter, 7)
            f0, f1 = self.at(self.fan(s, 1.0), 1.0, self.Y1(1.0) - fly / 2 - 0.005), self.at(s, 0.09, self.Y1(0.09) - fly / 2)
            bar(P, f0, f1, fly * 0.95, fly, "CW_wood", top=False)
        # 개판: 서까래 위·부연 위 널
        m = max(4, int(self.L / 0.5))
        lo, hi = 0.0, self.L
        for f, d0, d1 in ((self.Y2, 0.5, dI), (self.Y1, 0.06, 0.62)):
            k = 3

            def pt(i, j, f=f, d0=d0, d1=d1):
                d = d0 + (d1 - d0) * j / k
                s0 = lo + (d if self.c0 else 0) * 0.98
                s1 = hi - (d if self.c1 else 0) * 0.98
                return self.at(s0 + (s1 - s0) * i / m, d, f(d) + 0.004)

            P.grid(m, k, pt, lambda i, j: (self.L * i / m / 1.6, j / k * 1.2), deck, down_f)
        # 평고대 둘 (초매기·이매기) — 처마 곡선을 따라
        for d, y, w, h in ((0.5, self.Y2(0.5) + 0.02, 0.07, 0.075), (0.1, self.Y1(0.1) + 0.028, 0.07, 0.07)):
            q = [self.at((d if self.c0 else 0) * 0.9 + (self.L - ((d if self.c0 else 0) + (d if self.c1 else 0)) * 0.9) * i / m, d, y) for i in range(m + 1)]
            for i in range(m):
                bar(P, q[i], q[i + 1], w, h, "CW_wood", ends=False, top=False)
        # 부연 사이 막음널 (착고)
        q = [self.at((0.56 if self.c0 else 0) + (self.L - (0.56 if self.c0 else 0) - (0.56 if self.c1 else 0)) * i / m, 0.56, 0) for i in range(m + 1)]
        for i in range(m):
            a, b = q[i], q[i + 1]
            y0, y1 = self.Y2(0.56), self.Y1(0.56)
            P.face2([(a[0], a[1] + y0, a[2]), (b[0], b[1] + y0, b[2]), (b[0], b[1] + y1, b[2]), (a[0], a[1] + y1, a[2])], "CW_wood", [(0, 0), (0.3, 0), (0.3, 0.3), (0, 0.3)])


def chunyeo(P, F, k, wall=1.25, w=0.2, h=0.27):
    """추녀 + 사래: 모서리 k 의 큰 부재"""
    cx, cz, sx, sz, L = F.o["corners"][k]
    ye = F.o["ye"] + L
    X, _, Z = F.corner(cx, cz)

    def at(d, y):
        q = max(0.0, 1 - d / 2.6) ** 2
        return (cx + sx * d + X * q, ye + y, cz + sz * d + Z * q)

    a, m, b = at(wall + 0.9, -0.16 - 0.2), at(1.0, -0.2), at(0.36, -0.2)
    bar(P, a, m, w, h, ends=False)
    bar(P, m, b, w, h * 0.92)
    bar(P, at(1.15, -0.1), at(0.06, -0.09), w * 0.86, h * 0.62)  # 사래


# ───────────────────────── 마루 ─────────────────────────

def ridge(P, path, layers=5, w=0.25, th=0.052, cap=0.085, seat=0.06, end0=False, end1=False):
    """마루: 부고 + 적새 여러 겹(사이 흰 줄눈) + 위 수키와. path = 아래 가운데 점들"""
    n = len(path) - 1
    side = []
    for i in range(n + 1):
        a, b = path[max(0, i - 1)], path[min(n, i + 1)]
        d = (b[0] - a[0], b[2] - a[2])
        l = math.hypot(*d) or 1
        side.append((-d[1] / l, d[0] / l))
    dist = [0.0]
    for i in range(n):
        dist.append(dist[-1] + math.dist(path[i], path[i + 1]))

    def strip(y0, y1, hw, mat, top=True, vv=(0, 1)):
        for sg in (1, -1):
            P.grid(n, 1, lambda i, j: (path[i][0] + side[i][0] * hw * sg, path[i][1] + (y1 if j else y0), path[i][2] + side[i][1] * hw * sg), lambda i, j: (dist[i] / 0.9, vv[j]), mat,
                   lambda nn, p, sg=sg: nn[0] * side[n // 2][0] * sg + nn[2] * side[n // 2][1] * sg > 0)
        if top:
            P.grid(n, 1, lambda i, j: (path[i][0] + side[i][0] * hw * (1 if j else -1), path[i][1] + y1, path[i][2] + side[i][1] * hw * (1 if j else -1)), lambda i, j: (dist[i] / 0.9, vv[j]), mat, up_f)

    y = -0.12
    strip(y, seat, w * 0.42, "CW_mortar", False)
    y = seat
    for k in range(layers):
        hw = w / 2 * (1 - 0.035 * k)
        strip(y, y + th * 0.74, hw, "CW_ridge")
        strip(y + th * 0.74, y + th, hw * 0.88, "CW_mortar", False)
        y += th
    # 위 수키와 (한 장 0.32m 마다 살짝 턱)
    m = 6
    total = dist[-1]
    cnt = max(1, round(total / 0.32))

    def along(s):
        for i in range(n):
            if s <= dist[i + 1] or i == n - 1:
                f = (s - dist[i]) / max(1e-6, dist[i + 1] - dist[i])
                return lerp(path[i], path[i + 1], f), lerp((side[i][0], 0, side[i][1]), (side[i + 1][0], 0, side[i + 1][1]), f)

    for c in range(cnt):
        a, b = total * c / cnt, total * (c + 1) / cnt
        tone = (c * 7 % 16) / 16

        def Q(i, j, a=a, b=b):
            p, sd = along(b if j else a)
            an = math.pi * i / m
            r = cap * (1.0 if j else 0.93)
            return (p[0] + sd[0] * math.cos(an) * r, p[1] + y + math.sin(an) * r * 0.95, p[2] + sd[2] * math.cos(an) * r)

        P.grid(m, 1, Q, lambda i, j, tone=tone: (tone + 0.02 + 0.02 * j, i / m), "CW_ridge", lambda nn, p: nn[1] > 0)
    for on, i, sg in ((end0, 0, -1), (end1, n, 1)):
        if on:
            a, b = path[i], path[min(n, i + 1) if sg < 0 else i - 1]
            d = norm((a[0] - b[0], 0, a[2] - b[2]))
            mangwa(P, a, d, y, on if isinstance(on, float) else 0.2)


def mangwa(P, p, d, y, r):
    """마루 끝: 흰 회반죽 + 세워 붙인 망와"""
    s = (-d[2], 0, d[0])

    def at(a, b, c):
        return (p[0] + d[0] * a + s[0] * b, p[1] + c, p[2] + d[2] * a + s[2] * b)

    # 회반죽 덩이
    P.face([at(0.015, -r * 0.72, -0.12), at(0.015, r * 0.72, -0.12), at(0.05, r * 0.62, y), at(0.05, -r * 0.62, y)], "CW_mortar")
    # 망와 판: 위가 둥근 방패꼴, 앞으로 기욺 (마루 꼭대기 위로 조금만 솟음)
    m = 10
    c0 = y - r * 0.35
    out = [(-r * 0.8, c0 - r * 0.8)] + [(-math.cos(math.pi * k / m) * r * 0.95, c0 + math.sin(math.pi * k / m) * r * 1.25) for k in range(m + 1)] + [(r * 0.8, c0 - r * 0.8)]
    lean = lambda c: 0.06 + (c - c0) * 0.3  # noqa: E731
    f = [at(lean(c) + 0.03, b, c) for b, c in out]
    b_ = [at(lean(c) - 0.02, b, c) for b, c in out]
    uv = [(0.5 + b / r * 0.42, 0.45 + (c - c0) / r * 0.36) for b, c in out]
    nn = cross(sub(f[1], f[0]), sub(f[2], f[0]))
    rev = dot(nn, d) < 0
    P.face(list(reversed(f)) if rev else f, "CW_mak", list(reversed(uv)) if rev else uv)
    P.face(b_ if rev else list(reversed(b_)), "CW_ridge")
    for i in range(len(f) - 1):
        q = [f[i], f[i + 1], b_[i + 1], b_[i]]
        P.face(q if rev else list(reversed(q)), "CW_ridge")


# ───────────────────────── 기와 한 장 ─────────────────────────

def tiles(make):
    """기와 모양 노드들: 원점 = 아래 끝 가운데, +z = 물매 아래쪽, y = 면 밖. 길이는 1(놓을 때 늘임)"""
    # 수키와: 반원통, 아래 끝이 조금 굵고 두께가 보임
    P = make("TileSu")
    m, r0, r1 = 6, 0.066, 0.076
    ring = lambda r, z: [(math.cos(math.pi * i / m) * r, math.sin(math.pi * i / m) * r + 0.012, z) for i in range(m + 1)]  # noqa: E731
    A, B = ring(r0, -1.04), ring(r1, 0)
    P.grid(m, 1, lambda i, j: (B if j else A)[i], lambda i, j: (i / m, j), "CW_tile", lambda n, p: n[1] > 0)
    C = ring(r1 - 0.018, 0)
    for i in range(m):
        P.face([B[i], C[i], C[i + 1], B[i + 1]], "CW_tile", [(0.1, 0.02)] * 4)
    P.finish()
    # 암키와: 오목하게 처진 판, 아래 끝 두께
    P = make("TileAm")
    k, hw = 4, 0.135
    row = lambda z, y: [(-hw + 2 * hw * i / k, y + 0.05 * (2 * i / k - 1) ** 2, z) for i in range(k + 1)]  # noqa: E731
    A, B, C = row(-1.12, 0.0), row(0, 0.022), row(0, 0.0)
    P.grid(k, 1, lambda i, j: (B if j else A)[i], lambda i, j: (i / k, j), "CW_tile", lambda n, p: n[1] > 0)
    for i in range(k):
        P.face([C[i], C[i + 1], B[i + 1], B[i]], "CW_tile", [(0.1, 0.02)] * 4)
    P.finish()
    # 수막새: 처마 끝의 둥근 무늬판
    P = make("TileSuMak")
    n, r = 14, 0.088
    f = [(math.cos(2 * math.pi * i / n) * r, math.sin(2 * math.pi * i / n) * r + 0.0, 0.03) for i in range(n)]
    P.face(f, "CW_mak", [(0.5 + 0.49 * math.cos(2 * math.pi * i / n), 0.5 + 0.49 * math.sin(2 * math.pi * i / n)) for i in range(n)])
    for i in range(n):
        a, b = f[i], f[(i + 1) % n]
        P.face([a, (a[0], a[1], -0.03), (b[0], b[1], -0.03), b], "CW_tile", [(0.1, 0.02)] * 4)
    P.finish()
    # 암막새: 처진 초승달 판
    P = make("TileAmMak")
    k = 6
    up = [(-hw + 2 * hw * i / k, 0.05 * (2 * i / k - 1) ** 2 + 0.024, 0.02) for i in range(k + 1)]
    dn = [(p[0] * 0.98, p[1] - 0.05 - 0.035 * (1 - (2 * i / k - 1) ** 2), 0.03) for i, p in enumerate(up)]
    for i in range(k):
        P.face([dn[i], dn[i + 1], up[i + 1], up[i]], "CW_mak", [(0.5 + dn[i][0] / hw * 0.4, 0.4), (0.5 + dn[i + 1][0] / hw * 0.4, 0.4), (0.5 + up[i + 1][0] / hw * 0.4, 0.6), (0.5 + up[i][0] / hw * 0.4, 0.6)])
        P.face([(dn[i + 1][0], dn[i + 1][1], -0.02), (dn[i][0], dn[i][1], -0.02), (up[i][0], up[i][1], -0.02), (up[i + 1][0], up[i + 1][1], -0.02)], "CW_tile", [(0.1, 0.02)] * 4)
    P.finish()
