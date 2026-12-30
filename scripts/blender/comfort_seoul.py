"""
콤포트 서울 (용산구 두텁바위로60길 45) — 블렌더(bpy)로 지어 public/models/comfort-seoul.glb 로 내보냄.

두텁바위로와 15m 위 소월로를 건물 바깥 계단 하나로 이은 집: 골진(반원 세로골) 콘크리트 계단, 얇은 처마가 겹친 유리 상자, 쪼아 낸 옹벽, 옥상 테라스.
치수: 건축가(경계없는작업실) 평면·단면·입면 도면의 비율에서 잼(축척 막대 기준, 어긋남 0.1m 안팎). 사진은 재는 데와 재질 빛깔을 보는 데만 쓰고 재질로 쓰지 않음.
어림한 곳: 남쪽 면의 재질과 튀어나온 상자, 실내 가구, 소월로로 올라가는 마지막 계단, 둘레 집(Nbr*).
좌표: 대지 북서쪽 모서리 = 원점, x = 동(건물 축, 정동에서 13.5도 북쪽), z = 남, y 0 = 두텁바위로 쪽 길.
노드: Bldg(건물·계단·옹벽), In(실내), Yard(마당 바닥·옥상 돌), Road·NbrN·NbrS(창에서만 쓰는 골목과 옆집). three.js 쪽은 map/comfortSeoul.ts, 땅은 map/comfortLand.ts
  python3 scripts/blender/comfort_seoul.py
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import hanok_gen as hg  # noqa: E402
import tiled_roof as tr  # noqa: E402
from hanok_kit import Part, cross, dot, export, norm, sub  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "../../public/models/comfort-seoul.glb")
NAMES = """CF_conc CF_fascia CF_top CF_rib CF_soffit CF_chisel CF_bush CF_glow CF_pole CF_stripe CF_granite CF_deck CF_riser CF_gravel CF_pave CF_glass CF_glassUp CF_frost CF_rail CF_mull CF_gasket CF_steel CF_black
CF_white CF_inw CF_floor CF_ceil CF_core CF_shelf CF_cloth CF_led CF_lamp CF_num CF_block CF_wood CF_soil
CF_asphalt CF_line CF_curb CF_rubble CF_brick CF_brickB CF_wallN CF_panel CF_cwall CF_shutter CF_roofG CF_roofN CF_stone""".split()
tr.mats({n: (0.7, 0.7, 0.7) for n in NAMES})
R = hg._rand
PI = math.pi


# ───────────────────────── 도구 (무늬 좌표는 모두 미터) ─────────────────────────

def F(P, pts, mat, want, uv=None, smooth=False):
    """면 하나: want = 바깥쪽 방향. 무늬 좌표는 벽이면 (가로, 높이), 바닥이면 (x, z)"""
    n = (0.0, 0.0, 0.0)
    for i in range(1, len(pts) - 1):
        n = tuple(a + b for a, b in zip(n, cross(sub(pts[i], pts[0]), sub(pts[i + 1], pts[0]))))
    if dot(n, want) < 0:
        pts = pts[::-1]
        uv = uv[::-1] if uv else None
        n = tuple(-a for a in n)
    if uv is None:
        n = norm(n)
        if abs(n[1]) > 0.75:
            uv = [(p[0], p[2]) for p in pts]
        else:
            h = math.hypot(n[0], n[2])
            tx, tz = -n[2] / h, n[0] / h
            uv = [(p[0] * -tx + p[2] * -tz, p[1]) for p in pts]
    return P.face(pts, mat, uv, smooth)


def cube(P, x0, x1, y0, y1, z0, z1, mat, sides="nsewt", top=None, bot=None):
    if "s" in sides:
        F(P, [(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)], mat, (0, 0, 1))
    if "n" in sides:
        F(P, [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0)], mat, (0, 0, -1))
    if "e" in sides:
        F(P, [(x1, y0, z0), (x1, y0, z1), (x1, y1, z1), (x1, y1, z0)], mat, (1, 0, 0))
    if "w" in sides:
        F(P, [(x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0)], mat, (-1, 0, 0))
    if "t" in sides:
        F(P, [(x0, y1, z0), (x1, y1, z0), (x1, y1, z1), (x0, y1, z1)], top or mat, (0, 1, 0))
    if "b" in sides:
        F(P, [(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)], bot or mat, (0, -1, 0))


def slab(P, poly, y0, y1, mat, top=None, bot=None, skip=(), t=True, b=True):
    """네모꼴 다각형 판: skip = 옆면을 빼는 변 번호"""
    a = sum(poly[i][0] * poly[(i + 1) % len(poly)][1] - poly[(i + 1) % len(poly)][0] * poly[i][1] for i in range(len(poly)))
    for i, (ax, az) in enumerate(poly):
        if i in skip:
            continue
        bx, bz = poly[(i + 1) % len(poly)]
        w = (bz - az, 0, ax - bx) if a > 0 else (az - bz, 0, bx - ax)
        F(P, [(ax, y0, az), (bx, y0, bz), (bx, y1, bz), (ax, y1, az)], mat, w)
    if t:
        F(P, [(x, y1, z) for x, z in poly], top or mat, (0, 1, 0))
    if b:
        F(P, [(x, y0, z) for x, z in poly], bot or mat, (0, -1, 0))


def eave(P, poly, y0, y1, skip=()):
    """얇은 처마: 앞은 가는 물끊기 줄, 밑은 노출콘크리트"""
    slab(P, poly, y0, y1, "CF_conc", bot="CF_soffit", skip=skip)
    a = sum(poly[i][0] * poly[(i + 1) % len(poly)][1] - poly[(i + 1) % len(poly)][0] * poly[i][1] for i in range(len(poly)))
    for i, (ax, az) in enumerate(poly):
        if i in skip:
            continue
        bx, bz = poly[(i + 1) % len(poly)]
        L = math.hypot(bx - ax, bz - az)
        nx, nz = ((bz - az) / L, (ax - bx) / L) if a > 0 else ((az - bz) / L, (bx - ax) / L)
        e = 0.012
        ym = y0 + (y1 - y0) * 0.42  # 앞면 위쪽은 푸른 잿빛 쇠 띠
        F(P, [(ax + nx * e, ym, az + nz * e), (bx + nx * e, ym, bz + nz * e), (bx + nx * e, y1, bz + nz * e), (ax + nx * e, y1, az + nz * e)], "CF_fascia", (nx, 0, nz))
        e = 0.02
        q = [(ax + nx * e, y1 - 0.028, az + nz * e), (bx + nx * e, y1 - 0.028, bz + nz * e), (bx + nx * e, y1 + 0.006, bz + nz * e), (ax + nx * e, y1 + 0.006, az + nz * e)]
        F(P, q, "CF_gasket", (nx, 0, nz))
        F(P, [q[3], q[2], (bx - nx * 0.05, y1 + 0.006, bz - nz * 0.05), (ax - nx * 0.05, y1 + 0.006, az - nz * 0.05)], "CF_steel", (0, 1, 0))


def pw(pts):
    """꺾은선 함수"""
    def f(v):
        if v <= pts[0][0]:
            return pts[0][1]
        for (a, p), (b, q) in zip(pts, pts[1:]):
            if v <= b:
                return p + (q - p) * (v - a) / (b - a)
        return pts[-1][1]
    return f


class Path:
    """벽 바깥 선: ('L', p0, p1, 법선) · ('A', 가운데, 반지름, a0, a1). at(s) → (x, z, 법선x, 법선z)"""

    def __init__(self, segs):
        self.s = []
        t = 0.0
        for g in segs:
            L = math.hypot(g[2][0] - g[1][0], g[2][1] - g[1][1]) if g[0] == "L" else g[2] * abs(g[4] - g[3])
            self.s.append((t, L, g))
            t += L
        self.L = t

    def at(self, s):
        for t, L, g in self.s:
            if s <= t + L + 1e-6:
                k = min(1.0, max(0.0, (s - t) / L))
                if g[0] == "L":
                    (x0, z0), (x1, z1), (nx, nz) = g[1], g[2], g[3]
                    return x0 + (x1 - x0) * k, z0 + (z1 - z0) * k, nx, nz
                a = g[3] + (g[4] - g[3]) * k
                return g[1][0] + g[2] * math.cos(a), g[1][1] + g[2] * math.sin(a), math.cos(a), math.sin(a)
        return self.at(self.L)


RIB, LOBE, TH = 0.107, 0.034, 0.19


def ribwall(P, path, top, bot, th=TH, caps=(True, True), under=True, s0=0.0, s1=None, inner="CF_conc"):
    """반원 세로골 벽: 골마다 바깥으로 부르게, 윗면은 골 모양대로 물결짐. top·bot = 선을 따라 잰 거리 → 높이"""
    s1 = path.L if s1 is None else s1
    n, m = max(1, round((s1 - s0) / RIB)), 4
    for k in range(n):
        a, b = s0 + (s1 - s0) * k / n, s0 + (s1 - s0) * (k + 1) / n
        o = []
        for j in range(m + 1):
            s = a + (b - a) * j / m
            x, z, nx, nz = path.at(s)
            e = LOBE * math.sin(PI * j / m) ** 0.72
            o.append((x + nx * e, z + nz * e, top(s), bot(s), nx, nz, s))
        ins = [(q[0], q[1]) for q in (path.at(a), path.at(b))]
        nn = [(q[2], q[3]) for q in (path.at(a), path.at(b))]
        i0, i1 = [(p[0] - w[0] * th, p[1] - w[1] * th) for p, w in zip(ins, nn)]
        mx, mz = o[m // 2][4], o[m // 2][5]
        P.grid(m, 1, lambda i, j: (o[i][0], o[i][2] if j else o[i][3], o[i][1]), lambda i, j, k=k: ((k % 16 + i / m) / 16, o[i][2] if j else o[i][3]), "CF_rib", lambda q, p: q[0] * mx + q[2] * mz > 0)
        F(P, [(q[0], q[2], q[1]) for q in o] + [(i1[0], top(b), i1[1]), (i0[0], top(a), i0[1])], "CF_top", (0, 1, 0))
        F(P, [(i0[0], bot(a), i0[1]), (i1[0], bot(b), i1[1]), (i1[0], top(b), i1[1]), (i0[0], top(a), i0[1])], inner, (-mx, 0, -mz), [(a, bot(a)), (b, bot(b)), (b, top(b)), (a, top(a))])
        if under:
            F(P, [(q[0], q[3], q[1]) for q in o] + [(i1[0], bot(b), i1[1]), (i0[0], bot(a), i0[1])], "CF_soffit", (0, -1, 0))
    for s, on, sg in ((s0, caps[0], -1), (s1, caps[1], 1)):
        if on:
            x, z, nx, nz = path.at(s)
            F(P, [(x, bot(s), z), (x - nx * th, bot(s), z - nz * th), (x - nx * th, top(s), z - nz * th), (x, top(s), z)], "CF_conc", tangent(path, s, sg))


def tangent(path, s, sg):
    a, b = path.at(max(0, s - 0.01)), path.at(min(path.L, s + 0.01))
    return ((b[0] - a[0]) * sg, 0, (b[1] - a[1]) * sg)


def slopewall(P, x0, x1, z0, z1, top, bot, axis, n=1, mat="CF_conc", capmat="CF_top"):
    """매끈한 벽 (위아래 비스듬): axis 'x' 또는 'z' 를 따라 top·bot 이 바뀜"""
    a0, a1 = (x0, x1) if axis == "x" else (z0, z1)
    cuts = [a0 + (a1 - a0) * i / n for i in range(n + 1)]
    pt = (lambda a, y, o: (a, y, o)) if axis == "x" else (lambda a, y, o: (o, y, a))
    o0, o1 = (z0, z1) if axis == "x" else (x0, x1)
    d = (lambda s: (0, 0, s)) if axis == "x" else (lambda s: (s, 0, 0))
    e = (lambda s: (s, 0, 0)) if axis == "x" else (lambda s: (0, 0, s))
    for a, b in zip(cuts, cuts[1:]):
        for o, s in ((o0, -1), (o1, 1)):
            F(P, [pt(a, bot(a), o), pt(b, bot(b), o), pt(b, top(b), o), pt(a, top(a), o)], mat, d(s))
        F(P, [pt(a, top(a), o0), pt(b, top(b), o0), pt(b, top(b), o1), pt(a, top(a), o1)], capmat, (0, 1, 0))
        F(P, [pt(a, bot(a), o0), pt(b, bot(b), o0), pt(b, bot(b), o1), pt(a, bot(a), o1)], "CF_soffit", (0, -1, 0))
    for a, s in ((a0, -1), (a1, 1)):
        F(P, [pt(a, bot(a), o0), pt(a, bot(a), o1), pt(a, top(a), o1), pt(a, top(a), o0)], mat, e(s))


def flight(P, axis, a0, a1, o0, o1, y0, y1, risers):
    """화강석 계단: a0에서 a1로 오르며 y0 → y1. 디딤판 코가 1.5cm 나옴"""
    n, h, sg = risers, (y1 - y0) / risers, 1 if a1 > a0 else -1
    g = abs(a1 - a0) / (risers - 1)
    pt = (lambda a, y, o: (a, y, o)) if axis == "x" else (lambda a, y, o: (o, y, a))
    e = (lambda s: (s, 0, 0)) if axis == "x" else (lambda s: (0, 0, s))
    for i in range(n):
        a, y = a0 + sg * g * i, y0 + h * i
        F(P, [pt(a, y, o0), pt(a, y, o1), pt(a, y + h - 0.035, o1), pt(a, y + h - 0.035, o0)], "CF_riser", e(-sg))
        q = a - sg * 0.016
        F(P, [pt(q, y + h - 0.035, o0), pt(q, y + h - 0.035, o1), pt(q, y + h, o1), pt(q, y + h, o0)], "CF_granite", e(-sg))
        if i < n - 1:
            b = a + sg * g
            F(P, [pt(q, y + h, o0), pt(q, y + h, o1), pt(b, y + h, o1), pt(b, y + h, o0)], "CF_granite", (0, 1, 0))
        F(P, [pt(q, y + h - 0.035, o0), pt(q, y + h - 0.035, o1), pt(a, y + h - 0.035, o1), pt(a, y + h - 0.035, o0)], "CF_riser", (0, -1, 0))


def under(P, axis, cuts, o0, o1, bot):
    """계단 밑면: 매끈한 콘크리트"""
    pt = (lambda a, y, o: (a, y, o)) if axis == "x" else (lambda a, y, o: (o, y, a))
    for a, b in zip(cuts, cuts[1:]):
        F(P, [pt(a, bot(a), o0), pt(b, bot(b), o0), pt(b, bot(b), o1), pt(a, bot(a), o1)], "CF_soffit", (0, -1, 0))


def glaze(P, axis, o, out, xs, ys, mat="CF_glass", fr=0.042, dep=0.1, ends=True, frame="CF_mull", skip=()):
    """유리벽: 면은 o 자리, out = 바깥쪽 부호. xs·ys = 선틀·가로틀 자리"""
    pt = (lambda a, y, d: (a, y, o + d)) if axis == "x" else (lambda a, y, d: (o + d, y, a))
    w = (0, 0, out) if axis == "x" else (out, 0, 0)
    for i, (a, b) in enumerate(zip(xs, xs[1:])):
        for j, (c, d) in enumerate(zip(ys, ys[1:])):
            if (i, j) not in skip:
                F(P, [pt(a, c, 0), pt(b, c, 0), pt(b, d, 0), pt(a, d, 0)], mat, w)
    def rect(a0, a1, y0, y1, m, d0, d1):
        lo, hi = min(d0, d1), max(d0, d1)
        if axis == "x":
            cube(P, a0, a1, y0, y1, o + lo, o + hi, m, "nsewtb")
        else:
            cube(P, o + lo, o + hi, y0, y1, a0, a1, m, "nsewtb")
    for i, a in enumerate(xs):
        if not ends and i in (0, len(xs) - 1):
            continue
        rect(a - fr / 2, a + fr / 2, ys[0], ys[-1], frame, -out * dep * 0.6, out * 0.028)
    for y in ys:
        c, d = max(ys[0], y - fr / 2), min(ys[-1], y + fr / 2)
        rect(xs[0], xs[-1], c, d, frame, -out * dep * 0.6, out * 0.022)


def leaf(P, axis, o, out, a0, a1, y0, y1):
    """여닫는 창·문 한 짝의 굵은 틀 + 손잡이"""
    for a in (a0 + 0.03, a1 - 0.03):
        (cube(P, a - 0.025, a + 0.025, y0, y1, o - 0.02, o + 0.02 + out * 0.03, "CF_mull", "nsewtb") if axis == "x" else cube(P, o - 0.02, o + 0.02 + out * 0.03, y0, y1, a - 0.025, a + 0.025, "CF_mull", "nsewtb"))
    for y in (y0 + 0.03, y1 - 0.03):
        (cube(P, a0, a1, y - 0.025, y + 0.025, o - 0.02, o + 0.02 + out * 0.03, "CF_mull", "nsewtb") if axis == "x" else cube(P, o - 0.02, o + 0.02 + out * 0.03, y - 0.025, y + 0.025, a0, a1, "CF_mull", "nsewtb"))
    h = a1 - 0.1
    (cube(P, h - 0.012, h + 0.012, y0 + 0.9, y0 + 1.25, o + out * 0.05, o + out * 0.075, "CF_steel", "nsewtb") if axis == "x" else cube(P, min(o + out * 0.05, o + out * 0.075), max(o + out * 0.05, o + out * 0.075), y0 + 0.9, y0 + 1.25, h - 0.012, h + 0.012, "CF_steel", "nsewtb"))


def glassrail(P, pts, y, h=1.2, gap=1.3, mat="CF_rail"):
    """유리 난간: 이음마다 틈, 윗변은 밝은 모서리"""
    for (x0, z0), (x1, z1) in zip(pts, pts[1:]):
        L = math.hypot(x1 - x0, z1 - z0)
        n = max(1, round(L / gap))
        ux, uz = (x1 - x0) / L, (z1 - z0) / L
        for i in range(n):
            a, b = L * i / n + 0.012, L * (i + 1) / n - 0.012
            A, B = (x0 + ux * a, z0 + uz * a), (x0 + ux * b, z0 + uz * b)
            F(P, [(A[0], y, A[1]), (B[0], y, B[1]), (B[0], y + h, B[1]), (A[0], y + h, A[1])], mat, (uz, 0, -ux), [(0, 0), (1, 0), (1, 1), (0, 1)])
            e = 0.008
            F(P, [(A[0] - uz * e, y + h, A[1] + ux * e), (B[0] - uz * e, y + h, B[1] + ux * e), (B[0] + uz * e, y + h, B[1] - ux * e), (A[0] + uz * e, y + h, A[1] - ux * e)], "CF_steel", (0, 1, 0))
        # 밑 끼움쇠
        e = 0.03
        F(P, [(x0 + uz * e, y, z0 - ux * e), (x1 + uz * e, y, z1 - ux * e), (x1 + uz * e, y + 0.05, z1 - ux * e), (x0 + uz * e, y + 0.05, z0 - ux * e)], "CF_steel", (uz, 0, -ux))
        F(P, [(x0 - uz * e, y, z0 + ux * e), (x1 - uz * e, y, z1 + ux * e), (x1 - uz * e, y + 0.05, z1 + ux * e), (x0 - uz * e, y + 0.05, z0 + ux * e)], "CF_steel", (-uz, 0, ux))


def bar(P, a, b, w, mat):
    """네모 막대"""
    d = norm(sub(b, a))
    s = norm(cross(d, (0, 1, 0))) if abs(d[1]) < 0.98 else (1, 0, 0)
    u = cross(s, d)
    q = [tuple(p + sx * w / 2 * i + ux * w / 2 * j for p, sx, ux in zip((0, 0, 0), s, u)) for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    for k in range(4):
        o0, o1 = q[k], q[(k + 1) % 4]
        F(P, [tuple(x + y for x, y in zip(a, o0)), tuple(x + y for x, y in zip(b, o0)), tuple(x + y for x, y in zip(b, o1)), tuple(x + y for x, y in zip(a, o1))], mat, tuple(x + y for x, y in zip(o0, o1)))
    F(P, [tuple(x + y for x, y in zip(b, o)) for o in q], mat, d)


def steelrail(P, pts, h=1.05, gap=1.55):
    """옥상 철 난간: 납작한 기둥 + 두 줄"""
    for a, b in zip(pts, pts[1:]):
        L = math.dist(a, b)
        n = max(1, round(L / gap))
        for i in range(n + 1):
            p = tuple(x + (y - x) * i / n for x, y in zip(a, b))
            bar(P, p, (p[0], p[1] + h, p[2]), 0.045, "CF_steel")
        for k in (0.55, 1.0):
            bar(P, (a[0], a[1] + h * k, a[2]), (b[0], b[1] + h * k, b[2]), 0.04, "CF_steel")


def chisel(P, pts2, z0, z1, axis="x", step=0.13, amp=0.038, seed=1, faces="snt", smooth=()):
    """쪼아 낸 옹벽: 앞뒤 면과 윗면을 잘게 나눠 울퉁불퉁하게. pts2 = [(가로, 아래, 위), …]"""
    a0, a1 = pts2[0][0], pts2[-1][0]
    lo, hi = pw([(p[0], p[1]) for p in pts2]), pw([(p[0], p[2]) for p in pts2])
    n = max(2, round((a1 - a0) / step))
    H = max(p[2] - p[1] for p in pts2)
    m = max(2, round(H / step))
    pt = (lambda a, y, o: (a, y, o)) if axis == "x" else (lambda a, y, o: (o, y, a))

    def nz(i, j, k):
        return (R(i * 131 + j * 17 + k * 977 + seed * 53) - 0.35) * amp

    for o, s, f in ((z0, -1, "n"), (z1, 1, "s")):
        if f not in faces:
            continue
        if f in smooth:  # 곱게 쪼아 낸 면
            for i in range(n):
                a, b = a0 + (a1 - a0) * i / n, a0 + (a1 - a0) * (i + 1) / n
                F(P, [pt(a, lo(a), o), pt(b, lo(b), o), pt(b, hi(b), o), pt(a, hi(a), o)], "CF_bush", (0, 0, s) if axis == "x" else (s, 0, 0))
            continue

        def Q(i, j):
            a = a0 + (a1 - a0) * i / n
            y = lo(a) + (hi(a) - lo(a)) * j / m
            e = 0 if i in (0, n) else (R(i * 7 + j * 3 + seed) - 0.5) * 0.4 * (a1 - a0) / n
            return pt(a + e, y, o + s * nz(i, j, s))
        P.grid(n, m, Q, lambda i, j: (a0 + (a1 - a0) * i / n, lo(a0 + (a1 - a0) * i / n) + (hi(a0 + (a1 - a0) * i / n) - lo(a0 + (a1 - a0) * i / n)) * j / m), "CF_chisel", (lambda q, p, s=s: q[2] * s > 0) if axis == "x" else (lambda q, p, s=s: q[0] * s > 0), False)
    for i in range(n):  # 윗면
        a, b = a0 + (a1 - a0) * i / n, a0 + (a1 - a0) * (i + 1) / n
        F(P, [pt(a, hi(a), z0 - (0 if "n" in smooth else nz(i, m, -1))), pt(b, hi(b), z0 - (0 if "n" in smooth else nz(i + 1, m, -1))), pt(b, hi(b), z1 + (0 if "s" in smooth else nz(i + 1, m, 1))), pt(a, hi(a), z1 + (0 if "s" in smooth else nz(i, m, 1)))], "CF_chisel", (0, 1, 0))
    for a, s in ((a0, -1), (a1, 1)):
        F(P, [pt(a, lo(a), z0), pt(a, lo(a), z1), pt(a, hi(a), z1), pt(a, hi(a), z0)], "CF_chisel", (s, 0, 0) if axis == "x" else (0, 0, s))


def column(P, x, z, r, y0, y1, mat="CF_conc", n=18):
    P.cyl(r, r, y1 - y0, n, mat, x, y0, z, top=False)


# ───────────────────────── 높이 ─────────────────────────
F1, F2, F3, RF, TOP = 3.03, 5.85, 8.98, 12.1, 13.3
LOW = 4.4   # 1층에서 오르다 도는 둥근 참
MID = 7.62  # 3층 바로 밑 둥근 모서리 참
DRM = 10.36  # 옥상 밑 둥근 참 (맨 위 원통)


def stairs(P):
    """길에서 옥상까지 이어지는 바깥 계단 A → B → C → D"""
    # A: 길 → 1층. 두 벽 모두 바깥쪽이 골진 벽
    topA, botA = pw([(0, 1.01), (5.0, 4.26), (6, 4.26)]), pw([(0, -0.1), (1.1, -0.1), (1.101, 0.0), (4.8, 2.41), (6, 2.41)])
    ribwall(P, Path([("L", (0.0, 7.54), (5.8, 7.54), (0, 1))]), topA, botA)
    topN = lambda x: min(1.01 + 0.65 * x, 3.27)  # noqa: E731  북쪽 벽은 처마 밑에서 평평해짐
    ribwall(P, Path([("L", (0.0, 5.96), (3.477, 5.96), (0, -1)), ("L", (3.477, 5.96), (9.3, 5.96), (0, -1))]), topN, botA)
    flight(P, "x", 0.53, 5.0, 6.15, 7.35, 0.0, F1, 17)
    under(P, "x", [1.1, 2.4, 3.6, 4.8, 5.0], 6.14, 7.36, botA)
    cube(P, 0.53, 1.2, -0.1, 0.01, 6.15, 7.35, "CF_conc", "w")
    F(P, [(5.0, F1, 5.94), (9.35, F1, 5.94), (9.35, F1, 8.05), (7.3, F1, 8.05), (7.3, F1, 9.6), (5.7, F1, 9.6), (5.7, F1, 7.4), (5.0, F1, 7.4)], "CF_granite", (0, 1, 0))

    # B·C 바깥 벽: 1층 참 → 둥근 참 → 2층 참 → 3층 밑 둥근 모서리 → 3층
    A = [("L", (7.30, 8.02), (7.30, 11.44), (1, 0)), ("A", (5.71, 11.44), 1.59, 0, PI), ("L", (4.12, 11.44), (4.12, 4.97), (-1, 0)), ("A", (5.59, 4.97), 1.47, PI, PI * 1.5), ("L", (5.59, 3.50), (8.53, 3.50), (0, -1))]
    path = Path(A)
    sW = path.s[2][0]  # 서쪽 곧은 벽이 시작하는 곳
    sN = path.s[4][0]
    z2s = lambda z: sW + (11.44 - z)  # noqa: E731
    x2s = lambda x: sN + (x - 5.59)  # noqa: E731
    top = pw([(0, 4.31), (1.4, 4.31), (3.42, 5.68), (z2s(11.6), 5.68), (z2s(9.68), 7.13), (z2s(8.72), 7.13), (z2s(6.23), 8.9), (x2s(6.49), 8.98), (x2s(8.53), 10.14)])
    bot = pw([(0, 2.9), (1.5, 2.84), (3.24, 4.21), (z2s(11.3), 4.21), (z2s(9.2), 5.66), (z2s(8.24), 5.66), (z2s(5.62), 7.43), (x2s(6.2), 7.43), (x2s(8.53), 8.8)])
    ribwall(P, path, top, bot)
    b1 = lambda z: pw([(9.4, 2.84), (11.34, 4.21)])(z)  # noqa: E731
    b2 = lambda z: bot(z2s(z))  # noqa: E731
    # B1 남쪽으로 오르고, 둥근 참에서 돌아 B2 북쪽으로
    flight(P, "z", 9.55, 11.44, 5.79, 7.12, F1, LOW, 8)
    under(P, "z", [9.55, 10.5, 11.34, 11.44], 5.78, 7.12, b1)
    n = 14
    arc = [(5.71 + 1.41 * math.cos(PI * k / n), 11.44 + 1.41 * math.sin(PI * k / n)) for k in range(n + 1)]
    F(P, [(x, LOW, z) for x, z in arc], "CF_granite", (0, 1, 0))
    F(P, [(x, 4.21, z) for x, z in arc], "CF_soffit", (0, -1, 0))
    flight(P, "z", 11.44, 9.55, 4.30, 5.60, LOW, F2, 8)
    under(P, "z", [11.44, 11.3, 10.2, 9.2, 8.24, 7.2, 6.2, 5.62, 4.9], 4.30, 5.62, b2)
    # 두 계단 사이 벽, 2층 참 난간벽(남쪽 면이 골짐)
    # 아래 난간벽(B1, 서쪽 면이 골짐)은 A 벽에서 꺾여 이어지고, B2 밑면과 만나기 전까지는 사이가 세모로 뚫림
    low = lambda z: min(4.26 + 0.725 * max(0.0, z - 9.39), b2(z))  # noqa: E731
    ribwall(P, Path([("L", (5.59, 7.35), (5.59, 11.55), (-1, 0))]), lambda s: low(7.35 + s), lambda s: min(b1(7.35 + s), F1 - 0.1))
    slopewall(P, 5.59, 5.80, 9.55, 11.62, pw([(9.55, 7.13), (9.7, 7.13), (11.44, 5.72)]), b2, "z", 8)
    ribwall(P, Path([("L", (5.59, 9.74), (7.46, 9.74), (0, 1))]), lambda s: 7.13, lambda s: 5.66)
    # 2층 참
    cube(P, 4.30, 7.46, F2 - 0.19, F2, 8.32, 9.56, "CF_conc", "tb", top="CF_granite", bot="CF_soffit")
    # C1
    flight(P, "z", 8.32, 6.15, 4.30, 5.60, F2, MID, 10)
    ribwall(P, Path([("L", (5.80, 8.32), (5.80, 4.95), (1, 0))]), pw([(0, 7.13), (1.62, 8.27), (4, 8.27)]), pw([(0, 5.66), (2.62, 7.43), (4, 7.43)]))
    # 둥근 모서리 참
    c = [(5.59 + 1.29 * math.cos(PI + PI / 2 * k / 8), 4.97 + 1.29 * math.sin(PI + PI / 2 * k / 8)) for k in range(9)]
    F(P, [(x, MID, z) for x, z in c] + [(6.12, MID, 3.68), (6.12, MID, 4.95), (5.6, MID, 4.95), (5.6, MID, 6.15), (4.30, MID, 6.15)], "CF_granite", (0, 1, 0))
    # C2 동쪽으로 3층까지
    flight(P, "x", 6.12, 8.42, 3.69, 4.92, MID, F3, 8)
    slopewall(P, 5.59, 8.53, 4.92, 5.11, pw([(5.59, 8.95), (6.49, 8.98), (8.53, 10.14)]), pw([(5.59, 7.43), (6.2, 7.43), (8.53, 8.8)]), "x", 6)
    under(P, "x", [5.6, 6.2, 7.3, 8.5], 3.6, 5.0, lambda x: bot(x2s(x)))

    # D: 3층 → 옥상. 맨 위 원통
    cx, cz, r = 6.76, 3.57, 1.54
    D = Path([("L", (10.05, 2.03), (cx, 2.03), (0, -1)), ("A", (cx, cz), r, PI * 1.5, PI / 2), ("L", (cx, 5.11), (13.5, 5.11), (0, 1))])
    d1 = lambda x: 10.05 - x  # noqa: E731
    d2 = lambda x: D.s[2][0] + (x - cx)  # noqa: E731
    topD = pw([(0, 10.48), (d1(8.8), 10.48), (d1(6.84), 11.63), (d2(6.84), 11.63), (d2(9.98), 13.5), (d2(13.5), 13.5)])
    botD = pw([(0, 8.9), (d1(8.36), 8.98), (d1(6.5), 10.16), (d2(6.95), 10.16), (d2(10.06), 12.03), (d2(13.5), 12.05)])
    ribwall(P, D, topD, botD)
    flight(P, "x", 8.53, 6.76, 2.22, 3.52, F3, DRM, 8)
    under(P, "x", [8.6, 8.36, 7.4, 6.7], 2.2, 3.55, lambda x: botD(d1(x)))
    arc = [(cx + 1.36 * math.cos(PI * 1.5 - PI * k / n), cz + 1.36 * math.sin(PI * 1.5 - PI * k / n)) for k in range(n + 1)]
    F(P, [(x, DRM, z) for x, z in arc], "CF_granite", (0, 1, 0))
    F(P, [(x, 10.16, z) for x, z in arc], "CF_soffit", (0, -1, 0))
    flight(P, "x", 6.76, 9.47, 3.72, 4.93, DRM, RF, 10)
    under(P, "x", [6.7, 6.95, 8.0, 9.0, 10.06], 3.6, 4.95, lambda x: botD(d2(x)))
    slopewall(P, 6.76, 13.4, 3.50, 3.72, pw([(6.76, 11.63), (6.9, 11.63), (9.98, 13.5), (13.4, 13.5)]), pw([(6.76, 10.0), (6.95, 10.0), (8.4, 9.2), (8.45, F3), (10.05, F3), (10.06, 11.9), (13.4, 12.05)]), "x", 14)
    F(P, [(9.47, RF, 3.72), (11.84, RF, 3.72), (11.84, RF, 4.93), (9.47, RF, 4.93)], "CF_granite", (0, 1, 0))
    flight(P, "x", 11.84, 13.26, 3.72, 4.93, RF, TOP, 7)
    # 3층 문 앞 참
    F(P, [(8.42, F3, 2.2), (10.03, F3, 2.2), (10.03, F3, 5.12), (8.42, F3, 5.12)], "CF_granite", (0, 1, 0))
    # 손잡이 밑 불빛 띠 (밤에 켜짐)
    for a, b, o in ((0.12, 3.477, 6.155), (3.477, 9.3, 6.155)):
        F(P, [(a, topN(a) - 0.2, o), (b, topN(b) - 0.2, o), (b, topN(b) - 0.15, o), (a, topN(a) - 0.15, o)], "CF_led", (0, 0, 1))
        F(P, [(a, topN(a) - 0.85, o + 0.002), (b, topN(b) - 0.85, o + 0.002), (b, topN(b) - 0.17, o + 0.002), (a, topN(a) - 0.17, o + 0.002)], "CF_glow", (0, 0, 1), [(0, 0), (1, 0), (1, 1), (0, 1)])
    for k in range(18):
        s, t = path.s[1][0] + path.s[1][1] * k / 18, path.s[1][0] + path.s[1][1] * (k + 1) / 18
        p, q = path.at(s), path.at(t)
        e = TH + 0.006
        F(P, [(p[0] - p[2] * e, 5.5, p[1] - p[3] * e), (q[0] - q[2] * e, 5.5, q[1] - q[3] * e), (q[0] - q[2] * e, 5.55, q[1] - q[3] * e), (p[0] - p[2] * e, 5.55, p[1] - p[3] * e)], "CF_led", (-p[2], 0, -p[3]))
    # 불빛이 벽을 타고 내리는 자국 (밤에만)
    for k in range(18):
        s, t = path.s[1][0] + path.s[1][1] * k / 18, path.s[1][0] + path.s[1][1] * (k + 1) / 18
        p, q = path.at(s), path.at(t)
        e = TH + 0.008
        F(P, [(p[0] - p[2] * e, 4.7, p[1] - p[3] * e), (q[0] - q[2] * e, 4.7, q[1] - q[3] * e), (q[0] - q[2] * e, 5.52, q[1] - q[3] * e), (p[0] - p[2] * e, 5.52, p[1] - p[3] * e)], "CF_glow", (-p[2], 0, -p[3]), [(0, 0), (1, 0), (1, 1), (0, 1)])


def shell(P):
    """바닥판·처마·유리벽·콘크리트 벽"""
    E, S, N = 26.6, 12.25, 1.82
    # ── 1층 바닥판 (남쪽 마당 밑이 필로티)
    eave(P, [(2.43, 7.80), (2.43, 13.69), (10.9, 13.69), (10.9, 7.80)], 2.41, 2.63, skip=(2,))
    slab(P, [(2.94, 8.10), (2.94, 13.69), (10.9, 13.69), (10.9, 8.10)], 2.63, F1, "CF_conc", skip=(2,), b=False)
    cube(P, 5.0, 10.9, 2.41, F1 - 0.005, 5.7, 7.9, "CF_conc", "wn", bot="CF_soffit")
    F(P, [(5.0, 2.41, 5.62), (10.9, 2.41, 5.62), (10.9, 2.41, 7.85), (5.0, 2.41, 7.85)], "CF_soffit", (0, -1, 0))
    slab(P, [(9.3, 5.7), (9.3, S), (E, S), (E, 5.7)], 2.55, F1 - 0.01, "CF_conc", "CF_floor", "CF_ceil")
    slab(P, [(7.46, 8.0), (7.46, S), (9.32, S), (9.32, 8.0)], 2.65, F1 - 0.01, "CF_conc", "CF_floor", b=False)
    # ── 북쪽 상자 (2층 앞쪽 방): 밑 처마 · 바닥판 · 지붕 처마
    B0 = 1.07
    eave(P, [(3.61, B0), (3.61, 6.23), (9.8, 6.23), (9.8, B0)], 3.49, 3.67, skip=(2, 3))
    slab(P, [(4.05, B0), (4.05, 5.94), (26.6, 5.94), (26.6, B0)], 3.67, 4.13, "CF_conc", "CF_floor", skip=(2,), b=False)
    F(P, [(9.8, 3.49, B0), (26, 3.49, B0), (26, 3.49, 5.9), (9.8, 3.49, 5.9)], "CF_ceil", (0, -1, 0))
    eave(P, [(3.61, 1.52), (3.61, 6.23), (9.06, 6.23), (9.06, 1.52)], 6.65, 6.84, skip=(2,))
    slab(P, [(4.0, 1.9), (4.0, 5.94), (9.06, 5.94), (9.06, 1.9)], 6.84, 7.10, "CF_conc", "CF_gravel", b=False)
    for q in ([(4.0, 1.9), (4.0, 5.94), (4.14, 5.94), (4.14, 1.9)], [(4.14, 1.9), (9.06, 1.9), (9.06, 2.04), (4.14, 2.04)]):
        slab(P, q, 6.84, 7.5, "CF_conc", "CF_top", b=False)
    glaze(P, "z", 4.12, -1, [1.9, 3.36, 5.86], [4.13, 6.65], "CF_frost")
    glaze(P, "x", 5.86, 1, [4.12, 5.75], [4.13, 6.65], "CF_frost")
    glaze(P, "x", 1.9, -1, [4.12, 6.68, 9.06], [4.13, 6.65], "CF_frost")
    cube(P, 5.75, 9.35, F1, 6.66, 5.55, 5.86, "CF_conc", "nsew")  # 계단 옆 콘크리트 벽
    cube(P, 5.8, 9.35, 2.4, F1, 5.55, 5.86, "CF_conc", "nswb")
    # 상자 지붕 물받이 부리와 쇠사슬
    cube(P, 6.34, 6.74, 6.98, 7.28, 1.15, 1.95, "CF_conc", "newtb")
    F(P, [(6.42, 7.06, 1.145), (6.66, 7.06, 1.145), (6.66, 7.2, 1.145), (6.42, 7.2, 1.145)], "CF_gasket", (0, 0, -1))
    for k in range(27):
        y = 6.96 - k * 0.1
        cube(P, 6.52, 6.56, y - 0.085, y, 1.28, 1.32, "CF_steel", "nsewtb")
    # ── 2층 바닥판 (서쪽 끝이 띠로 보임)
    slab(P, [(7.46, 5.94), (7.46, 9.75), (14.6, 9.75), (16.2, 12.2), (E, 12.2), (E, 5.94)], 5.23, F2 - 0.01, "CF_conc", "CF_floor", "CF_ceil")
    slab(P, [(14.32, 1.92), (14.32, 5.94), (E, 5.94), (E, 1.92)], 5.5, F2 - 0.02, "CF_conc", "CF_floor", "CF_ceil")
    # ── 3층 바닥판과 처마
    eave(P, [(5.59, 5.11), (5.59, 12.57), (22.4, 12.57), (22.4, 12.2), (E, 12.2), (E, 1.52), (7.94, 1.52), (7.94, 3.6), (8.45, 3.6), (8.45, 5.11)], 8.26, 8.45, skip=(3, 4))
    slab(P, [(6.10, 5.11), (6.10, S), (E, S), (E, N), (8.45, N), (8.45, 5.11)], 8.45, F3 - 0.01, "CF_conc", "CF_floor", skip=(2,), b=False)
    F(P, [(7.5, 8.255, 2.0), (26, 8.255, 2.0), (26, 8.255, 12.0), (7.5, 8.255, 12.0)], "CF_ceil", (0, -1, 0))
    F(P, [(5.59, F3 - 0.4, 5.11), (6.1, F3 - 0.4, 5.11), (6.1, F3 - 0.4, 12.4), (5.59, F3 - 0.4, 12.4)], "CF_conc", (0, 1, 0))
    # ── 지붕판과 처마
    eave(P, [(5.59, 5.37), (5.59, 12.57), (22.4, 12.57), (22.4, 12.2), (E, 12.2), (E, 1.52), (9.55, 1.52), (9.55, 5.37)], 11.42, 11.64, skip=(3, 4))
    RP = [(6.10, 5.67), (6.10, S), (E, S), (E, N), (10.03, N), (10.03, 5.67)]
    slab(P, RP, 11.64, 11.98, "CF_conc", "CF_gravel", skip=(2,), b=False)
    F(P, [(6.2, 11.415, 5.75), (26, 11.415, 5.75), (26, 11.415, 12.2), (6.2, 11.415, 12.2)], "CF_ceil", (0, -1, 0))
    F(P, [(10.1, 11.415, 1.9), (26, 11.415, 1.9), (26, 11.415, 5.75), (10.1, 11.415, 5.75)], "CF_ceil", (0, -1, 0))
    t = 0.26
    for q in ([(6.10, 5.67), (6.10, S), (6.10 + t, S), (6.10 + t, 5.67)], [(6.10, S - t), (6.10, S), (E, S), (E, S - t)], [(6.1, 5.67), (10.03 + t, 5.67), (10.03 + t, 5.67 + t), (6.1, 5.67 + t)], [(10.03, N), (10.03, 3.5), (10.03 + t, 3.5), (10.03 + t, N)], [(10.03, 5.1), (10.03, 5.67 + t), (10.03 + t, 5.67 + t), (10.03 + t, 5.1)], [(10.03, N), (E, N), (E, N + t), (10.03, N + t)]):
        slab(P, q, 11.64, 12.22, "CF_conc", "CF_top", b=False)
    # ── 유리벽
    glaze(P, "z", 6.05, -1, [1.12, 2.30, 3.34, 4.47, 5.53], [0.05, 2.41, 3.49])
    leaf(P, "z", 6.05, -1, 4.5, 5.5, 0.06, 2.4)
    glaze(P, "x", 5.6, 1, [6.05, 7.3, 8.55, 9.8], [0.05, 2.41], "CF_glass")
    glaze(P, "z", 8.15, -1, [5.65, 7.2], [0.05, 2.41], "CF_glass")
    leaf(P, "z", 8.15, -1, 5.7, 6.75, 0.06, 2.38)
    cube(P, 10.93, 11.0, 0.05, 2.14, 7.55, 8.6, "CF_steel", "w")
    glaze(P, "z", 10.95, -1, [8.6, 10.35, 12.1], [0.05, 2.14], "CF_glass")
    for k in range(5):  # 유리 위 가로 살
        cube(P, 10.9, 10.96, 2.17 + k * 0.05, 2.195 + k * 0.05, 7.55, 12.2, "CF_gasket", "wtb")
    glaze(P, "z", 9.35, -1, [5.9, 6.32, 7.36, 8.0], [F1, 5.23], "CF_glass")
    leaf(P, "z", 9.35, -1, 6.35, 7.33, F1 + 0.02, 5.2)
    glaze(P, "z", 7.46, -1, [8.02, 9.8, 11.0, S - 0.1], [F1, 5.23], "CF_glass")
    glaze(P, "z", 7.46, -1, [9.8, 11.0, S - 0.1], [5.23, 8.26], "CF_glass")
    glaze(P, "z", 7.46, -1, [5.94, 7.1, 8.34, 9.5, 9.8], [F2, 8.26], "CF_glass")
    leaf(P, "z", 7.46, -1, 8.38, 9.46, F2 + 0.02, 8.22)
    cube(P, 7.40, 7.62, F1, 5.23, 7.95, 8.05, "CF_conc", "nsew")
    glaze(P, "x", S - 0.1, 1, [7.46, 8.47, 9.49, 10.54, 11.58, 12.63, 13.65, 14.69, 15.76, 16.89, 17.99, 18.4], [F1, 5.23], "CF_glass")
    glaze(P, "x", S - 0.1, 1, [7.46, 8.47, 9.49, 10.54, 11.58, 12.63, 13.65, 14.69, 15.76, 16.89, 17.99, 19.25, 20.5], [5.23, 8.26], "CF_glass")
    for a, b in ((10.54, 11.58), (13.65, 14.69), (16.89, 17.99)):
        leaf(P, "x", S - 0.1, 1, a + 0.03, b - 0.03, F1 + 0.03, 5.2)
    cube(P, 15.76, 17.99, 5.23, 7.13, S - 0.1, S + 0.32, "CF_gasket", "sewtb", top="CF_steel")  # 남쪽에 튀어나온 상자 (빛깔은 어림)
    for k in range(22):
        cube(P, 15.76 + 0.02 + k * 0.1, 15.76 + 0.05 + k * 0.1, 5.25, 7.11, S + 0.32, S + 0.345, "CF_steel", "sew")
    nx = [9.06, 11.15, 13.24, 14.32]
    glaze(P, "x", 1.92, -1, nx, [4.13, 6.65, 8.26], "CF_glass")
    leaf(P, "x", 1.92, -1, 13.27, 14.29, 4.15, 6.62)
    leaf(P, "x", 1.92, -1, 11.2, 12.2, 4.15, 6.62)
    glaze(P, "x", 1.92, -1, [14.32, 16.9, 17.99, 20.56, 21.66, 24.0], [F2, 8.26], "CF_glass")
    cube(P, 14.32, 24.0, 4.1, F2, 1.85, 2.1, "CF_conc", "nt")
    cube(P, 8.9, 9.15, 4.13, 8.26, 1.86, 2.1, "CF_conc", "nsew")
    cube(P, 7.95, 9.0, 6.84, 8.27, 1.86, 2.1, "CF_conc", "nsw")  # 상자 지붕 위 벽
    U = "CF_glassUp"
    glaze(P, "z", 6.10, -1, [5.72, 7.9, 10.0, S - 0.1], [F3, 11.42], U)
    glaze(P, "x", 5.72, -1, [6.10, 8.13, 10.03], [F3, 11.42], U)
    glaze(P, "z", 10.03, -1, [1.92, 3.7, 4.86, 5.72], [F3, 11.42], U)
    leaf(P, "z", 10.03, -1, 3.73, 4.83, F3 + 0.02, 11.38)
    glaze(P, "x", S - 0.1, 1, [6.10, 8.36, 9.46, 11.72, 12.79, 16.5], [F3, 11.42], U)
    glaze(P, "x", S - 0.1, 1, [18.0, 18.7, 19.8, 22.2], [F3, 11.42], U)
    glaze(P, "x", S - 2.1, 1, [16.5, 18.0], [F3, 11.42], U)
    for x, w in ((16.5, 1), (18.0, -1)):  # 남쪽 오목 발코니
        F(P, [(x, F3, S - 2.1), (x, F3, S - 0.1), (x, 11.42, S - 0.1), (x, 11.42, S - 2.1)], "CF_white", (w, 0, 0))
    glassrail(P, [(16.5, S - 0.1), (18.0, S - 0.1)], F3, 1.2, 1.5)
    for a, b in ((8.36, 9.46), (11.72, 12.79), (18.7, 19.8)):
        leaf(P, "x", S - 0.1, 1, a + 0.03, b - 0.03, F3 + 0.03, 11.38)
    glaze(P, "x", 1.92, -1, [10.03, 11.8, 13.24, 14.32, 16.9, 17.99, 20.56, 21.66, 24.2, 25.4, 26.5], [F3, 11.42], U)
    for a, b in ((13.24, 14.32), (16.9, 17.99), (20.56, 21.66), (24.2, 25.4)):
        leaf(P, "x", 1.92, -1, a + 0.03, b - 0.03, F3 + 0.03, 11.38)
    # ── 콘크리트 벽
    cube(P, 26.5, 27.1, -0.2, 13.4, 0.5, 12.6, "CF_conc", "nswet")
    cube(P, 22.2, 26.6, F3 - 0.8, 12.2, 12.1, 12.58, "CF_conc", "swe")
    cube(P, 20.5, 26.6, F2 - 0.6, 8.5, 12.1, 12.58, "CF_conc", "swe")
    cube(P, 18.3, 26.6, -0.2, F2 - 0.6, 11.95, 12.58, "CF_conc", "swe")
    cube(P, 25.4, 26.6, 7.8, 12.2, 0.5, 1.1, "CF_conc", "nsw")
    cube(P, 9.35, 26.6, -0.2, F1, 5.55, 5.64, "CF_inw", "ns")
    cube(P, 24.0, 26.6, 4.1, F3, 1.8, 2.1, "CF_conc", "nw")
    # ── 필로티 기둥
    column(P, 5.35, 7.3, 0.26, 0, 2.42)
    for x in (6.55, 12.5, 18.9):
        column(P, x, 2.33, 0.26, 0, 3.5)
        column(P, x, 2.33, 0.26, 4.1, 6.66 if x < 9 else 8.27)
    cube(P, 8.15, 11.1, 0, 2.42, 7.2, 7.54, "CF_conc", "nsew")
    # 필로티 천장 레일 조명
    for z in (8.75, 11.2):
        cube(P, 3.4, 10.6, 2.355, 2.385, z - 0.02, z + 0.02, "CF_gasket", "nsewtb")
        for k in range(5):
            x = 4.0 + k * 1.5
            P.cyl(0.045, 0.045, 0.16, 8, "CF_gasket", x, 2.17, z + 0.02)
            F(P, [(x - 0.035, 2.168, z - 0.015), (x + 0.035, 2.168, z - 0.015), (x + 0.035, 2.168, z + 0.055), (x - 0.035, 2.168, z + 0.055)], "CF_lamp", (0, -1, 0))


def walls(P):
    """쪼아 낸 옹벽 둘, 매끈한 옹벽, 마당 담"""
    chisel(P, [(0.27, -0.1, 1.47), (6.25, -0.1, 5.3), (9.06, -0.1, 5.3)], 0.56, 1.07, seed=3, smooth="s")
    cube(P, 9.06, 26.0, -0.1, 4.12, 0.6, 1.1, "CF_conc", "nst")
    # 남쪽: 길가 굵은 벽 (번지판) + 필로티 안쪽 벽
    chisel(P, [(0.0, -0.1, 2.65), (2.43, -0.1, 2.65)], 12.55, 13.69, seed=8, faces="snt", smooth="n")
    n, m = 10, 22  # 길 쪽 면도 쪼아 냄
    P.grid(n, m, lambda i, j: (-0.0 - (0 if i in (0, n) else (R(i * 31 + j * 77) - 0.35) * 0.045), -0.1 + 2.75 * j / m, 12.55 + 1.14 * i / n), lambda i, j: (12.55 + 1.14 * i / n, 3.08 * j / m), "CF_chisel", lambda q, p: q[0] < 0, False)
    chisel(P, [(2.43, -0.1, 2.42), (10.95, -0.1, 2.42)], 12.55, 13.0, seed=12, faces="n", smooth="n")
    cube(P, -0.07, -0.02, 0.0, 2.65, 13.20, 13.42, "CF_steel", "wnst")  # 세로 쇠판
    cube(P, -0.09, -0.04, 2.02, 2.34, 12.82, 13.07, "CF_gasket", "wnstb")
    F(P, [(-0.092, 2.02, 12.82), (-0.092, 2.02, 13.07), (-0.092, 2.34, 13.07), (-0.092, 2.34, 12.82)], "CF_num", (-1, 0, 0), [(0, 0), (1, 0), (1, 1), (0, 1)])
    for k in range(5):  # 벽 밑 작은 불
        x = 1.1 + k * 1.75
        cube(P, x, x + 0.13, 0.42, 0.55, 12.46, 12.5, "CF_steel", "nsewtb")
        F(P, [(x + 0.02, 0.44, 12.455), (x + 0.11, 0.44, 12.455), (x + 0.11, 0.53, 12.455), (x + 0.02, 0.53, 12.455)], "CF_lamp", (0, 0, -1))
    F(P, [(2.6, 2.36, 12.53), (10.8, 2.36, 12.53), (10.8, 2.4, 12.53), (2.6, 2.4, 12.53)], "CF_led", (0, 0, -1))
    F(P, [(2.6, 0.5, 12.54), (10.8, 0.5, 12.54), (10.8, 2.37, 12.54), (2.6, 2.37, 12.54)], "CF_glow", (0, 0, -1), [(0, 0), (1, 0), (1, 1), (0, 1)])
    # 1층 마당 남쪽 콘크리트 담: 앞은 높고(사진) 뒤는 낮음
    cube(P, 2.94, 7.4, F1, 4.98, 13.52, 13.69, "CF_conc", "nsewt", top="CF_top")
    cube(P, 7.4, 18.6, 2.4, 4.15, 13.55, 13.69, "CF_conc", "nsewt", top="CF_top")
    slab(P, [(10.9, S0), (10.9, 13.69), (18.6, 13.69), (18.6, S0)], 2.4, F1 - 0.02, "CF_conc", b=False)
    cube(P, 0.6, 2.94, 2.0, 3.5, 13.56, 14.3, "CF_conc", "nswet", top="CF_top")  # 앞 화단
    # 난간 유리
    glassrail(P, [(5.55, 8.36), (3.2, 8.36), (3.2, 13.5)], F1, 1.2, 1.28)
    glassrail(P, [(6.42, 5.95), (6.42, 11.95), (26.4, 11.95)], 12.22, 1.04, 1.5)
    glassrail(P, [(10.3, 5.95), (6.42, 5.95)], 12.22, 1.04, 1.5)
    glassrail(P, [(26.4, 2.05), (10.3, 2.05), (10.3, 3.4)], 12.22, 1.04, 1.6)


S0 = 12.25


def rooftop(P):
    """옥상: 자갈 마당, 앉는 큰 계단, 화강석 윗마당, 소월로로 가는 계단"""
    X0, Z0, Z1 = 12.4, 3.72, 10.31
    cube(P, X0, 26.6, 11.9, TOP, Z0, Z1, "CF_conc", "w")
    F(P, [(X0, TOP, 4.95), (13.3, TOP, 4.95), (13.3, TOP, Z0), (28.0, TOP, Z0), (28.0, TOP, Z1), (X0, TOP, Z1)], "CF_deck", (0, 1, 0))
    for k, (a, y) in enumerate(((11.28, RF + 0.4), (11.84, RF + 0.8), (12.4, TOP))):  # 앉는 단 셋
        cube(P, a, a + 0.6, y - 0.42, y, 6.33, Z1, "CF_riser", "wnst", top="CF_granite")
    for k in range(7):  # 곁의 작은 계단
        y = RF + (TOP - RF) * (k + 1) / 7
        a = 11.28 + k * 0.187
        cube(P, a, a + 0.25 if k < 6 else 12.7, y - 0.2, y, 5.12, 6.33, "CF_riser", "ws", top="CF_granite")
    # 윗마당 옆벽과 철 난간
    cube(P, 13.4, 27.1, 11.9, TOP + 0.12, 3.50, 3.72, "CF_conc", "nst", top="CF_top")
    cube(P, 11.28, 27.1, 11.9, TOP + 0.12, 10.31, 10.52, "CF_conc", "nsewt", top="CF_top")
    steelrail(P, [(12.0, TOP + 0.12, 10.42), (27.0, TOP + 0.12, 10.42)])
    steelrail(P, [(10.4, 13.4, 3.61), (27.0, TOP + 0.12, 3.61)])
    # 까만 살 벤치 (S자로 굽음)
    for cx, cz, a0, a1, r in ((8.55, 8.2, PI * 0.95, PI * 2.05, 0.95), (10.45, 8.2, PI * 0.95, -PI * 0.05, 0.95)):
        bench(P, cx, cz, a0, a1, r, RF - 0.1, "CF_black")
    for x in (16.0, 18.0, 20.0):
        cube(P, x, x + 1.7, TOP + 0.40, TOP + 0.44, 5.3, 5.8, "CF_black", "nsewtb")
        for q in (x + 0.12, x + 1.55):
            cube(P, q, q + 0.04, TOP, TOP + 0.40, 5.34, 5.76, "CF_black", "nsew")
    # 실외기
    cube(P, 24.6, 25.6, 11.98, 13.1, 2.4, 3.1, "CF_white", "nsewt")
    cube(P, 23.3, 24.3, 11.98, 13.1, 2.4, 3.1, "CF_white", "nsewt")
    # 소월로로 올라가는 계단과 벽돌 담 (사진에서 어림)
    flight(P, "x", 28.0, 30.3, 5.6, 8.6, TOP, 14.9, 9)
    F(P, [(30.3, 14.9, 5.6), (33.2, 14.9, 5.6), (33.2, 14.9, 8.6), (30.3, 14.9, 8.6)], "CF_granite", (0, 1, 0))
    cube(P, 27.1, 31.6, 13.0, 16.6, 8.6, 8.85, "CF_brickB", "nsewt")
    cube(P, 28.6, 31.6, 13.0, 15.5, 5.35, 5.6, "CF_conc", "nsewt")
    cube(P, 27.0, 28.2, 11.0, TOP, 3.5, 10.52, "CF_conc", "nse")
    glassrail(P, [(31.6, 5.6), (31.6, 6.5)], 14.9, 1.5, 0.9)
    glassrail(P, [(31.6, 7.7), (31.6, 8.6)], 14.9, 1.5, 0.9)


def bench(P, cx, cz, a0, a1, r, y, mat, w=0.48, h=0.44):
    n = max(8, round(abs(a1 - a0) * r / 0.07))
    for k in range(n):
        a = a0 + (a1 - a0) * (k + 0.5) / n
        c, s = math.cos(a), math.sin(a)
        d = 0.018
        q = [(cx + c * (r + i * w / 2) - s * j * d, y + h, cz + s * (r + i * w / 2) + c * j * d) for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        F(P, q, mat, (0, 1, 0))
        F(P, [(p[0], p[1] - 0.05, p[2]) for p in q], mat, (0, -1, 0))
        for i in range(4):
            u, v = q[i], q[(i + 1) % 4]
            F(P, [u, v, (v[0], v[1] - 0.05, v[2]), (u[0], u[1] - 0.05, u[2])], mat, ((u[0] + v[0]) / 2 - sum(p[0] for p in q) / 4, 0, (u[2] + v[2]) / 2 - sum(p[2] for p in q) / 4))
    for f in (0.03, 0.35, 0.66, 0.97):
        a = a0 + (a1 - a0) * f
        c, s = math.cos(a), math.sin(a)
        for i in (-1, 1):
            x, z = cx + c * (r + i * w * 0.42), cz + s * (r + i * w * 0.42)
            bar(P, (x, y, z), (x, y + h - 0.04, z), 0.03, mat)


def yard(P):
    """길 높이 마당과 1층 마당 바닥"""
    F(P, [(0.0, 0.03, 1.05), (11.0, 0.03, 1.05), (11.0, 0.03, 12.7), (0.0, 0.03, 12.7)], "CF_pave", (0, 1, 0))
    F(P, [(6.0, 0.05, 1.05), (26.4, 0.05, 1.05), (26.4, 0.05, 5.6), (6.0, 0.05, 5.6)], "CF_floor", (0, 1, 0))
    F(P, [(10.9, 0.05, 5.6), (26.4, 0.05, 5.6), (26.4, 0.05, 12.7), (10.9, 0.05, 12.7)], "CF_floor", (0, 1, 0))
    for z0, z1 in ((1.2, 5.6), (7.9, 12.5)):  # 마당 물길 쇠살
        F(P, [(0.62, 0.034, z0), (0.74, 0.034, z0), (0.74, 0.034, z1), (0.62, 0.034, z1)], "CF_steel", (0, 1, 0))
    F(P, [(2.96, F1 + 0.01, 8.12), (7.44, F1 + 0.01, 8.12), (7.44, F1 + 0.01, 13.52), (2.96, F1 + 0.01, 13.52)], "CF_gravel", (0, 1, 0))
    F(P, [(7.4, F1 - 0.01, 12.2), (18.6, F1 - 0.01, 12.2), (18.6, F1 - 0.01, 13.55), (7.4, F1 - 0.01, 13.55)], "CF_gravel", (0, 1, 0))
    # 북쪽 뒷마당 (2층 앞쪽 방 높이)
    F(P, [(5.4, 4.13, 1.05), (22.0, 4.13, 1.05), (22.0, 4.13, 1.95), (5.4, 4.13, 1.95)], "CF_granite", (0, 1, 0))
    # 필로티의 흰 물결 벤치
    for cx, cz, a0, a1, r in ((5.2, 10.9, PI, PI * 1.75, 1.35), (7.05, 9.05, PI * 0.75, 0.05, 1.27)):
        bench(P, cx, cz, a0, a1, r, 0.03, "CF_white", 0.42, 0.45)


def inside(P):
    """유리 너머로 보이는 것 (배치는 도면, 가구는 어림)"""
    cube(P, 13.1, 15.4, 0.05, 11.4, 4.52, 8.37, "CF_core", "nsew")
    cube(P, 15.4, 16.8, F3, 11.4, 4.52, 8.37, "CF_core", "nsew")
    # 지하 1층 북쪽 가게: 뒷벽 거울빛, 옷걸이, 진열대
    F(P, [(6.1, 0.05, 1.12), (26, 0.05, 1.12), (26, 3.49, 1.12), (6.1, 3.49, 1.12)], "CF_inw", (0, 0, 1))
    F(P, [(19.5, 0.05, 1.1), (19.5, 0.05, 5.6), (19.5, 3.49, 5.6), (19.5, 3.49, 1.1)], "CF_inw", (-1, 0, 0))
    for x in (7.6, 9.6):
        rack(P, x, 1.75, 1.5, 0.05, int(x * 10))
    cube(P, 8.2, 9.6, 0.05, 0.85, 3.3, 4.0, "CF_inw", "nsewt")
    for x in (8.4, 8.8, 9.2):
        cube(P, x, x + 0.28, 0.85, 0.93, 3.45, 3.8, "CF_cloth", "nsewt")
    # 남쪽 가게
    F(P, [(18.0, 0.05, 5.6), (18.0, 0.05, 12.5), (18.0, 2.55, 12.5), (18.0, 2.55, 5.6)], "CF_inw", (-1, 0, 0))
    F(P, [(11, 0.05, 12.5), (18, 0.05, 12.5), (18, 2.55, 12.5), (11, 2.55, 12.5)], "CF_inw", (0, 0, -1))
    rack(P, 12.0, 11.6, 1.5, 0.05, 7)
    cube(P, 12.6, 13.4, 0.05, 1.9, 8.9, 9.3, "CF_shelf", "nsewt")
    cube(P, 14.2, 15.8, 0.05, 0.8, 9.9, 10.6, "CF_shelf", "nsewt")
    # 1·2층 열린 전시장: 골진 난간벽이 둥글게, 남쪽에 띄운 유리블록 벽
    # 둥근 벽은 열린 쪽(남서)이 골짐
    q = Path([("L", (7.6, 9.75), (14.6, 9.75), (0, 1)), ("L", (14.6, 9.75), (15.72, 10.18), (-0.36, 0.93)), ("L", (15.72, 10.18), (16.18, 11.3), (-0.93, 0.37)), ("L", (16.18, 11.3), (16.18, 12.1), (-1, 0))])
    ribwall(P, q, lambda s: 7.13, lambda s: 5.23, 0.15)
    F(P, [(8.4, 4.3, 11.75), (15.6, 4.3, 11.75), (15.6, 7.9, 11.75), (8.4, 7.9, 11.75)], "CF_block", (0, 0, 1))
    F(P, [(8.4, 4.3, 11.72), (15.6, 4.3, 11.72), (15.6, 7.9, 11.72), (8.4, 7.9, 11.72)], "CF_block", (0, 0, -1))
    for k in range(8):
        x = 8.4 + k * 1.028
        cube(P, x - 0.03, x + 0.03, F1, 8.26, 11.6, 11.66, "CF_steel", "nsew")
    F(P, [(18.3, F1, 5.7), (18.3, F1, 12.0), (18.3, 5.23, 12.0), (18.3, 5.23, 5.7)], "CF_core", (-1, 0, 0))
    cube(P, 9.35, 18.3, F1, 8.26, 5.65, 5.93, "CF_inw", "s")
    cube(P, 7.6, 9.6, F2, 8.26, 5.95, 8.2, "CF_core", "se")
    # 북쪽 방 뒷벽
    F(P, [(5.75, 4.13, 5.55), (13.1, 4.13, 5.55), (13.1, 8.26, 5.55), (5.75, 8.26, 5.55)], "CF_inw", (0, 0, -1))
    # 3층 카페: 서쪽 창가 높은 바, 까만 기둥, 걸상, 둥근 탁자
    cube(P, 7.0, 7.45, F3 + 1.02, F3 + 1.08, 6.2, 11.7, "CF_black", "nsewtb")
    for z in (6.3, 8.2, 11.55):
        cube(P, 7.05, 7.4, F3, F3 + 1.02, z, z + 0.06, "CF_black", "nsew")
    for x, z in ((8.4, 6.05), (8.4, 8.2), (8.4, 11.85)):
        cube(P, x - 0.11, x + 0.11, F3, 11.42, z - 0.11, z + 0.11, "CF_black", "nsew")
    for k in range(7):
        z = 6.7 + k * 0.75
        P.cyl(0.18, 0.18, 0.05, 12, "CF_inw", 7.95, F3 + 0.7, z)
        for dx, dz in ((-0.14, -0.14), (0.14, -0.14), (0.14, 0.14), (-0.14, 0.14)):
            bar(P, (7.95 + dx * 0.7, F3 + 0.7, z + dz * 0.7), (7.95 + dx * 1.2, F3, z + dz * 1.2), 0.022, "CF_black")
    for x, z in ((10.6, 10.9), (12.8, 11.0), (11.2, 2.9), (14.8, 11.2), (15.6, 2.9), (19.4, 2.9)):
        P.cyl(0.38, 0.38, 0.03, 18, "CF_black", x, F3 + 0.72, z)
        P.cyl(0.03, 0.03, 0.72, 6, "CF_steel", x, F3, z)
        for d in (-0.62, 0.62):
            P.cyl(0.2, 0.2, 0.05, 12, "CF_wood", x + d, F3 + 0.43, z)
            P.cyl(0.16, 0.2, 0.43, 8, "CF_black", x + d, F3, z)
    cube(P, 17.6, 20.8, F3, F3 + 1.05, 6.4, 7.1, "CF_core", "nsewt", top="CF_steel")
    column(P, 12.5, 2.33, 0.26, F3, 11.42)
    column(P, 18.9, 2.33, 0.26, F3, 11.42)
    column(P, 18.9, 11.7, 0.28, F1, 11.42)
    for x in (8.0, 10.4, 12.8, 16.0, 19.0):  # 천장등
        for z in (3.2, 7.2, 10.6):
            if x < 10.2 and z < 6:
                continue
            F(P, [(x - 0.09, 11.405, z - 0.09), (x + 0.09, 11.405, z - 0.09), (x + 0.09, 11.405, z + 0.09), (x - 0.09, 11.405, z + 0.09)], "CF_lamp", (0, -1, 0))
    for x in (8.6, 11.0, 13.4, 16.8):
        for y, zs in ((8.245, (3.4, 7.0, 10.9)), (5.225, (7.2,)), (3.48, (2.6, 4.4))):
            for z in zs:
                F(P, [(x - 0.09, y, z - 0.09), (x + 0.09, y, z - 0.09), (x + 0.09, y, z + 0.09), (x - 0.09, y, z + 0.09)], "CF_lamp", (0, -1, 0))


def rack(P, x, z, w, y, seed):
    bar(P, (x, y, z), (x, y + 1.6, z), 0.03, "CF_steel")
    bar(P, (x + w, y, z), (x + w, y + 1.6, z), 0.03, "CF_steel")
    bar(P, (x, y + 1.6, z), (x + w, y + 1.6, z), 0.03, "CF_steel")
    n = 9
    for k in range(n):
        a = x + 0.12 + (w - 0.24) * k / (n - 1)
        h = 0.62 + R(seed + k) * 0.3
        cube(P, a - 0.03, a + 0.03, y + 1.52 - h, y + 1.52, z - 0.24, z + 0.24, "CF_cloth" if k % 3 else "CF_white", "nsewt")


# ───────────────────────── 둘레 (창에서만): 골목, 옆집 ─────────────────────────

def road():
    """두텁바위로60길: 아스팔트, 노란 점선, 경계석"""
    P = Part("Road")
    Z = [-46 + 4 * k for k in range(26)]
    h = lambda z: -0.02 - max(0.0, z - 14) * 0.028 + max(0.0, -2 - z) * 0.02  # noqa: E731
    for a, b in zip(Z, Z[1:]):
        F(P, [(-5.9, h(a), a), (-0.45, h(a), a), (-0.45, h(b), b), (-5.9, h(b), b)], "CF_asphalt", (0, 1, 0))
        F(P, [(-0.45, h(a) + 0.02, a), (0.02, h(a) + 0.04, a), (0.02, h(b) + 0.04, b), (-0.45, h(b) + 0.02, b)], "CF_curb", (0, 1, 0))
        F(P, [(-7.6, h(a) + 0.06, a), (-5.9, h(a) + 0.03, a), (-5.9, h(b) + 0.03, b), (-7.6, h(b) + 0.06, b)], "CF_curb", (0, 1, 0))
        for x in (-0.85, -5.45):
            z0, z1 = a + 0.2, a + 2.9
            F(P, [(x, h(z0) + 0.012, z0), (x + 0.13, h(z0) + 0.012, z0), (x + 0.13, h(z1) + 0.012, z1), (x, h(z1) + 0.012, z1)], "CF_line", (0, 1, 0))
    P.cyl(0.36, 0.36, 0.012, 24, "CF_steel", -3.6, h(17) + 0.004, 17)
    for z in (14.75, -24.0):  # 전봇대
        P.cyl(0.19, 0.14, 12.0, 14, "CF_pole", -0.75, h(z), z)
        P.cyl(0.2, 0.197, 1.35, 14, "CF_stripe", -0.75, h(z) + 0.65, z)
        cube(P, -1.6, 0.1, h(z) + 10.9, h(z) + 11.0, z - 0.05, z + 0.05, "CF_steel", "nsewtb")
        cube(P, -0.62, -0.18, h(z) + 8.6, h(z) + 9.4, z - 0.2, z + 0.2, "CF_panel", "nsewtb")
    P.finish()


def neighbors():
    """옆집: 사진에 보이는 만큼만 단순하게 (크기는 어림)"""
    P = Part("NbrN")
    # 북쪽: 잔디 비탈(길가 바윗돌은 comfortSeoul.ts) → 붉은 벽돌 담 → 흰 단독주택
    chisel(P, [(-9.9, -0.4, 3.3), (-4.6, -0.4, 3.0)], 0.0, 0.45, "z", 0.3, 0.09, 21)
    cube(P, 0.05, 0.4, 3.0, 4.2, -9.9, -4.6, "CF_curb", "nsewt")
    for x0, x1, y0, y1 in ((0.4, 7.2, 3.0, 5.8), (7.2, 12.6, 4.2, 6.1)):
        cube(P, x0, x1, y0 - 1.2, y1, -4.85, -4.6, "CF_brick", "nsew")
        cube(P, x0 - 0.02, x1 + 0.02, y1, y1 + 0.08, -4.9, -4.55, "CF_brickB", "nsewt")
    cube(P, 0.1, 0.38, 4.2, 5.8, -9.9, -4.6, "CF_brick", "nsewt")
    # 흰 발코니가 길 쪽(서쪽)을 보는 2층집, 남쪽은 짙은 벽돌 (front 사진의 자리에서 잼)
    x0, x1, z0, z1 = 10.6, 17.0, -16.0, -5.5
    cube(P, x0, x1, 3.4, 9.0, z0, z1, "CF_wallN", "nsew")
    cube(P, x0 - 1.3, x1, 8.75, 9.0, z0 - 0.3, z1 + 0.05, "CF_wallN", "nsewtb")
    cube(P, x0 - 1.3, x0 - 1.18, 9.0, 9.75, z0 - 0.3, z1 + 0.05, "CF_wallN", "nsewt")
    cube(P, x0 - 1.3, x1, 9.0, 9.4, z1 - 0.07, z1 + 0.05, "CF_wallN", "nsewt")
    cube(P, x0 - 1.3, x1, 5.9, 6.15, z0 - 0.3, z1 + 0.05, "CF_wallN", "nsewtb")
    cube(P, x0 - 0.1, x1 + 0.05, 3.4, 9.5, z1 + 0.05, z1 + 0.3, "CF_brickB", "nsewt")
    for a, b in ((-15.2, -13.4), (-12.6, -10.2), (-9.4, -7.4)):
        for y in (4.1, 6.7):
            cube(P, x0 - 0.05, x0 + 0.02, y, y + 1.6, a, b, "CF_cwall", "wnst")
    cube(P, 12.6, 14.2, 6.5, 8.1, z1 + 0.28, z1 + 0.33, "CF_cwall", "snewt")
    F(P, [(x0 - 1.2, 9.02, z0), (x1, 9.02, z0), (x1, 9.02, z1), (x0 - 1.2, 9.02, z1)], "CF_roofN", (0, 1, 0))
    # 옹벽 곁의 좁은 돌계단
    for k in range(19):
        cube(P, 0.5 + k * 0.29, 0.5 + k * 0.29 + 0.31, 0.0 + k * 0.17, 0.17 + k * 0.17 + 0.03, -0.25, 0.5, "CF_stone", "wnst")
    P.finish()

    P = Part("NbrS")
    # 남쪽: 은빛 틀의 유리 건물 (3층) — 축대 위
    x0, x1, z0, z1, y0, H = 1.5, 16.4, 16.2, 32.0, 2.9, 10.7
    cube(P, 0.05, 0.4, -0.4, 3.3, 14.3, 34.0, "CF_curb", "nsewt")
    chisel(P, [(13.69, -0.2, 2.62), (14.3, -0.2, 2.62)], 0.0, 0.6, "z", seed=31, faces="n")
    for k in range(3):
        cube(P, 0.0, 0.06, 0.05, 2.3, 16.0 + k * 5.4, 19.4 + k * 5.4, "CF_shutter", "wnst")
    cube(P, x0, x1, y0 - 3, H, z0, z1, "CF_cwall", "nsew")
    F(P, [(x0, H, z0), (x1, H, z0), (x1, H, z1), (x0, H, z1)], "CF_roofN", (0, 1, 0))
    for y in (y0, 5.4, 7.9):
        cube(P, x0 - 0.06, x1 + 0.06, y - 0.16, y + 0.16, z0 - 0.06, z1 + 0.06, "CF_panel", "nsewtb")
    cube(P, x0 - 0.1, x1 + 0.1, H - 0.7, H + 0.35, z0 - 0.1, z0 + 0.25, "CF_panel", "nsewt")
    cube(P, x0 - 0.1, x1 + 0.1, H - 0.7, H + 0.35, z1 - 0.25, z1 + 0.1, "CF_panel", "nsewt")
    cube(P, x0 - 0.1, x0 + 0.25, H - 0.7, H + 0.35, z0, z1, "CF_panel", "nsewt")
    cube(P, x1 - 0.25, x1 + 0.1, H - 0.7, H + 0.35, z0, z1, "CF_panel", "nsewt")
    for k in range(12):
        x = x0 + (x1 - x0) * k / 11
        cube(P, x - 0.06, x + 0.06, y0, H - 0.6, z0 - 0.08, z0, "CF_panel", "new")
    for k in range(11):
        z = z0 + (z1 - z0) * k / 10
        cube(P, x0 - 0.08, x0, y0, H - 0.6, z - 0.06, z + 0.06, "CF_panel", "wns")
    steelrail(P, [(x0 + 0.05, H + 0.35, z1), (x0 + 0.05, H + 0.35, z0 + 0.05), (x1, H + 0.35, z0 + 0.05)], 0.8, 1.6)
    P.finish()


def west():
    """골목 건너 후암동 집들: 비탈 아래 낮은 벽돌집 (자리·크기는 어림, 건물을 가리지 않게 가운데는 낮게)"""
    P = Part("NbrW")
    for x0, x1, z0, z1, H, m, k in ((-16.2, -9.2, -20.0, -12.4, 6.2, "CF_brick", 0), (-18.4, -9.0, -10.8, -3.2, 4.0, "CF_wallN", 1), (-17.6, -9.4, -1.6, 7.0, 2.7, "CF_brick", 1),
                                    (-18.8, -9.0, 8.4, 16.8, 2.4, "CF_brickB", 0), (-17.8, -9.2, 18.4, 27.6, 4.6, "CF_brick", 1)):
        y0 = -4.4
        cube(P, x0, x1, y0, H, z0, z1, m, "nsew")
        for y in [H - 2.9 * i for i in range(1, 3)]:
            cube(P, x0 - 0.05, x1 + 0.05, y, y + 0.16, z0 - 0.05, z1 + 0.05, "CF_curb", "nsewtb")
        cube(P, x0 - 0.08, x1 + 0.08, H - 0.02, H + 0.14, z0 - 0.08, z1 + 0.08, "CF_curb", "nsewb")
        F(P, [(x0, H + 0.02, z0), (x1, H + 0.02, z0), (x1, H + 0.02, z1), (x0, H + 0.02, z1)], "CF_roofG" if k else "CF_roofN", (0, 1, 0))
        for a, b, c, d in ((x0, x1, z0, z0 + 0.16), (x0, x1, z1 - 0.16, z1), (x0, x0 + 0.16, z0 + 0.16, z1 - 0.16), (x1 - 0.16, x1, z0 + 0.16, z1 - 0.16)):
            cube(P, a, b, H, H + 0.75, c, d, m, "nsew")
            F(P, [(a, H + 0.75, c), (b, H + 0.75, c), (b, H + 0.75, d), (a, H + 0.75, d)], "CF_curb", (0, 1, 0))
        for j in range(3):  # 골목 쪽 창과 문
            w = (z1 - z0) / 3
            z = z0 + w * (j + 0.5)
            if H > 1.9:
                cube(P, x1 - 0.02, x1 + 0.05, H - 1.95, H - 0.75, z - 0.75, z + 0.75, "CF_cwall", "ensbt")
            if j == 1 and H > 3:
                cube(P, x1 - 0.02, x1 + 0.04, -0.3, min(H - 2.3, 1.8), z - 0.5, z + 0.5, "CF_gasket", "enst")
        for j in range(3):
            x = x0 + (x1 - x0) * (j + 0.5) / 3
            for y in (H - 1.95, H - 4.85):
                cube(P, x - 0.7, x + 0.7, y, y + 1.2, z1 - 0.02, z1 + 0.05, "CF_cwall", "sewbt")
        sx, sz = x0 + 1.6, z0 + 1.8  # 옥탑과 물탱크
        cube(P, sx - 1.0, sx + 1.2, H, H + 2.1, sz - 1.1, sz + 1.1, m, "nsewt", top="CF_roofN")
        P.cyl(0.62, 0.62, 1.25, 16, "CF_panel", x1 - 1.6, H, z1 - 1.7)
    P.finish()


def bank():
    """지도·걸어보기에서만: 옹벽 바깥 흙 (comfortLand.ts 의 NORTH·SOUTH 와 같은 땅선, 땅 격자가 성겨 비워 둔 틈을 메움)"""
    P = Part("Bank")
    north = pw([(0.35, 0.05), (0.5, 0.0), (2.6, 2.25), (5.6, 3.9), (20.7, 4.1), (21, 4.8), (22.4, 5.9), (23.8, 7.9), (25.3, 9.8), (27.3, 12.4)])
    south = pw([(0.35, 2.8), (19.5, 2.95), (21.1, 5.5), (22.1, 8.5), (23.8, 10.9), (24.8, 12.4), (27.3, 13.4)])
    X = [0.35, 0.5, 1.2, 2.0, 2.6, 3.6, 4.6, 5.6, 8, 11, 14, 17, 19.5, 20.7, 21.1, 21.6, 22.1, 22.8, 23.8, 24.8, 26, 27.2]
    for f, za, zb, zc in ((north, 0.62, -2.6, -3.8), (south, 13.64, 16.8, 18.0)):
        for a, b in zip(X, X[1:]):
            for z0, z1, d0, d1 in ((za, zb, 0.12, 0.12), (zb, zc, 0.12, -0.7)):
                F(P, [(a, f(a) + d0, z0), (b, f(b) + d0, z0), (b, f(b) + d1, z1), (a, f(a) + d1, z1)], "CF_soil", (0, 1, 0))
        if f is south:  # 길 쪽 축대
            F(P, [(0.35, -0.4, za), (0.35, -0.4, zc), (0.35, f(0.35) - 0.6, zc), (0.35, f(0.35) + 0.14, zb), (0.35, f(0.35) + 0.14, za)], "CF_curb", (-1, 0, 0))
    P.finish()


def main():
    P = Part("Bldg")
    stairs(P)
    shell(P)
    walls(P)
    rooftop(P)
    P.finish()
    P = Part("Yard")
    yard(P)
    P.finish()
    P = Part("In")
    inside(P)
    P.finish()
    road()
    neighbors()
    west()
    bank()
    export(OUT)
    hg.pack(OUT)


main()
