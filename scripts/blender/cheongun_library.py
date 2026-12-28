"""
청운문학도서관 (종로구 자하문로36길 40) — 블렌더(bpy)로 지어 public/models/cheongun-library.glb 로 내보냄.

관광공사 사진 다섯 장과 OSM 윤곽으로 치수를 맞춤(사진은 재는 데만 쓰고 재질로 쓰지 않음):
 - 벽돌 줄눈의 소실점으로 눈높이를, 기둥 간격(2.74m)으로 배율을 풀어 처마 3.45m·용마루 6.7m·날개채 앞 내밈 3.9m
 - ㄱ자 팔작 본채(5칸 + 누마루 날개채), 서쪽 연못 위 정자와 계단 폭포, 꽃담, 마당 4.1m 아래 전벽돌 도서관
좌표: 본채 남서쪽 처마 끝 = 원점, x = 본채 길이 방향(동), z = 앞(남), y = 마당 0. three.js 쪽은 map/cheongunLibrary.ts.
노드: Hall·Pavilion(집), Site(마당·담·전벽돌 도서관·계단), Room(지하 열람실 안), Fall(폭포 바위)·FallWater·PondWater, Tile*(기와 한 장)
  python3 scripts/blender/cheongun_library.py [--preview]
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import hanok_gen as hg  # noqa: E402
import tiled_roof as tr  # noqa: E402
from hanok_kit import Part, down_f, export, up_f  # noqa: E402
from tiled_roof import Eave, Field, bar, chunyeo, mangwa, post, ridge, rod  # noqa: E402,F401

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../public/models/cheongun-library.glb")
tr.mats({
    "CW_wood": (0.72, 0.45, 0.24), "CW_woodOld": (0.55, 0.4, 0.27), "CW_woodEnd": (0.7, 0.46, 0.28), "CW_soffit": (0.8, 0.52, 0.3), "CW_orange": (0.82, 0.45, 0.16),
    "CW_paper": (0.96, 0.95, 0.92), "CW_plaster": (0.95, 0.93, 0.88), "CW_lat": (0.6, 0.45, 0.3), "CW_gable": (0.85, 0.7, 0.62), "CW_ridge": (0.5, 0.49, 0.47), "CW_mortar": (0.86, 0.84, 0.79),
    "CW_mak": (0.62, 0.61, 0.58), "CW_tile": (0.55, 0.55, 0.54), "CW_brick": (0.24, 0.25, 0.27), "CW_soldier": (0.24, 0.25, 0.27), "CW_flower": (0.35, 0.37, 0.4), "CW_granite": (0.8, 0.79, 0.76),
    "CW_slab": (0.62, 0.62, 0.6), "CW_rub": (0.62, 0.6, 0.55), "CW_rock": (0.56, 0.54, 0.5), "CW_glass": (0.1, 0.12, 0.13), "CW_alu": (0.5, 0.52, 0.54), "CW_sign": (0.9, 0.9, 0.88),
    "CW_books": (0.6, 0.45, 0.3), "CW_lamp": (1, 0.98, 0.92), "CW_floor": (0.8, 0.66, 0.42), "CW_carpet": (0.33, 0.33, 0.34), "CW_table": (0.27, 0.14, 0.1), "CW_dark": (0.09, 0.08, 0.08),
    "CW_water": (0.3, 0.5, 0.5), "CW_fall": (0.9, 0.95, 1), "CW_sedge": (0.5, 0.68, 0.24), "CW_sand": (0.86, 0.78, 0.68),
})
W, OLD = "CW_wood", "CW_woodOld"
R = hg._rand


# ───────────────────────── 작은 도구 ─────────────────────────

def stick(P, x0, y0, x1, y1, w, z0=0.0, z1=0.03, mat=W):
    """벽면(+z)에 붙은 살·테: 앞면과 두 옆면만"""
    dx, dy = x1 - x0, y1 - y0
    ln = math.hypot(dx, dy)
    if ln < 1e-4:
        return
    nx, ny = -dy / ln * w / 2, dx / ln * w / 2
    a, b, c, d = (x0 - nx, y0 - ny), (x1 - nx, y1 - ny), (x1 + nx, y1 + ny), (x0 + nx, y0 + ny)
    u, v = tr._r(), tr._r()
    U, V = ln / 1.6, w / 0.4
    P.face([(*a, z1), (*b, z1), (*c, z1), (*d, z1)], mat, [(u, v), (u + U, v), (u + U, v + V), (u, v + V)])
    for p, q in ((b, a), (d, c)):
        P.face([(*q, z0), (*p, z0), (*p, z1), (*q, z1)][::-1], mat, [(u, v), (u + U, v), (u + U, v + 0.05), (u, v + 0.05)])


def quad(P, x0, y0, x1, y1, z, mat, uv=None, back=False, s=1.0):
    q = [(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)]
    uv = uv or [(x0 / s, y0 / s), (x1 / s, y0 / s), (x1 / s, y1 / s), (x0 / s, y1 / s)]
    if back:
        P.face(q[::-1], mat, uv[::-1])
    else:
        P.face(q, mat, uv)


def cube(P, x0, x1, y0, y1, z0, z1, mat, s=1.0, sy=None, top=None, bottom=False, sides="nsew", v0=0.0):
    """상자, 무늬 좌표 = 미터/s"""
    sy = sy or s
    H = lambda y: (y - v0) / sy  # noqa: E731
    if "s" in sides:
        P.face([(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)], mat, [(x0 / s, H(y0)), (x1 / s, H(y0)), (x1 / s, H(y1)), (x0 / s, H(y1))])
    if "n" in sides:
        P.face([(x1, y0, z0), (x0, y0, z0), (x0, y1, z0), (x1, y1, z0)], mat, [(-x1 / s, H(y0)), (-x0 / s, H(y0)), (-x0 / s, H(y1)), (-x1 / s, H(y1))])
    if "e" in sides:
        P.face([(x1, y0, z1), (x1, y0, z0), (x1, y1, z0), (x1, y1, z1)], mat, [(-z1 / s, H(y0)), (-z0 / s, H(y0)), (-z0 / s, H(y1)), (-z1 / s, H(y1))])
    if "w" in sides:
        P.face([(x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0)], mat, [(z0 / s, H(y0)), (z1 / s, H(y0)), (z1 / s, H(y1)), (z0 / s, H(y1))])
    if top is not False:
        P.face([(x0, y1, z1), (x1, y1, z1), (x1, y1, z0), (x0, y1, z0)], top or mat, [(x0 / s, -z1 / s), (x1 / s, -z1 / s), (x1 / s, -z0 / s), (x0 / s, -z0 / s)])
    if bottom:
        P.face([(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)], mat, [(x0 / s, z0 / s), (x1 / s, z0 / s), (x1 / s, z1 / s), (x0 / s, z1 / s)])


def frus(P, x, z, y0, y1, w0, w1, mat="CW_granite"):
    """사다리꼴 돌기둥 (주춧돌·돌다리)"""
    b = [(x - w0, y0, z + w0), (x + w0, y0, z + w0), (x + w0, y0, z - w0), (x - w0, y0, z - w0)]
    t = [(x - w1, y1, z + w1), (x + w1, y1, z + w1), (x + w1, y1, z - w1), (x - w1, y1, z - w1)]
    u = R(x * 7 + z)
    for i in range(4):
        j = (i + 1) % 4
        P.face([b[i], b[j], t[j], t[i]], mat, [(u, 0), (u + 2 * w0, 0), (u + 2 * w0, y1 - y0), (u, y1 - y0)])
    P.face(t, mat, [(u, 0), (u + 0.4, 0), (u + 0.4, 0.4), (u, 0.4)])


# ───────────────────────── 창호 ─────────────────────────

def lattice(P, x0, y0, x1, y1, z, kind="tisal", gap=0.062, w=0.013, mat=W, paper=True):
    """살: tisal 띠살(세로살 + 가로살 세 묶음), se 세로살만 촘촘, wan 완자 비슷한 큰 칸"""
    if paper:
        quad(P, x0, y0, x1, y1, z, "CW_paper")
    n = max(2, round((x1 - x0) / gap))
    for i in range(1, n):
        x = x0 + (x1 - x0) * i / n
        stick(P, x, y0, x, y1, w, z, z + 0.016, mat)
    H = y1 - y0
    if kind == "tisal":
        for c in (0.09, 0.5, 0.91):
            for k in (-1.5, -0.5, 0.5, 1.5):
                y = y0 + H * c + k * 0.05
                stick(P, x0, y, x1, y, w, z, z + 0.018, mat)
    elif kind == "wan":
        for c in (0.16, 0.5, 0.84):
            y = y0 + H * c
            stick(P, x0, y, x1, y, w, z, z + 0.018, mat)


def leaf(P, w, h, foot=0.34, flip=False, kind="tisal", gap=0.062, plain=False, mat=W):
    """문짝 하나: 경첩 쪽 아래 = 원점, x 로 뻗음. 살은 +z 쪽, 흰 종이는 -z 쪽 (flip 이면 반대). 두께 4cm"""
    T, f = 0.036, 0.05
    s = -1 if flip else 1
    P.push(math.pi if flip else 0.0, w if flip else 0.0, 0, 0)  # flip: 앞뒤를 돌려 살이 -z 로
    for a, b, c, d in ((f / 2, 0, f / 2, h), (w - f / 2, 0, w - f / 2, h), (f, f / 2, w - f, f / 2), (f, h - f / 2, w - f, h - f / 2)):
        stick(P, a, b, c, d, f, -T / 2, T / 2, mat)
    y = f
    if foot:
        quad(P, f, f, w - f, foot, 0.004, "CW_orange", s=1.2)
        stick(P, f, foot, w - f, foot, f * 0.8, 0, T / 2, mat)
        y = foot + f * 0.4
    if not plain:
        lattice(P, f, y, w - f, h - f, 0.0, kind, gap, mat=mat)
    # 뒤(종이 바른 쪽)
    if foot:
        quad(P, 0.0, 0.0, w, foot - 0.03, -T / 2 - 0.001, "CW_orange", back=True, s=1.2)
        quad(P, 0.0, foot - 0.03, w, h, -T / 2 - 0.001, "CW_paper", back=True)
    else:
        quad(P, 0.0, 0.0, w, h, -T / 2 - 0.001, "CW_paper", back=True)
    hy = h * 0.52
    P.push(0, w - 0.07, hy, -T / 2 - 0.004)  # 문고리
    quad(P, -0.012, -0.05, 0.012, 0.05, 0, "CW_dark", back=True)
    P.pop()
    P.pop()
    return s


def swing(P, x, y, w, h, ang, right=False, z=0.05, **k):
    """바깥으로 연 문짝. ang = 연 각(도). 흰 면이 바깥으로"""
    a = math.radians(ang)
    P.push(-(math.pi - a) if right else -a, x, y, z)
    leaf(P, w, h, flip=right, **k)
    P.pop()


def transom(P, x0, x1, y0, y1, n=3, z=0.0):
    """문 위 교살 광창"""
    w = (x1 - x0) / n
    for i in range(n):
        a, b = x0 + w * i, x0 + w * (i + 1)
        quad(P, a + 0.03, y0 + 0.03, b - 0.03, y1 - 0.03, z + 0.006, "CW_lat", [((a + 0.03) / 0.42, 0), ((b - 0.03) / 0.42, 0), ((b - 0.03) / 0.42, (y1 - y0 - 0.06) / 0.42), ((a + 0.03) / 0.42, (y1 - y0 - 0.06) / 0.42)])
        for q in ((a + 0.02, y0, a + 0.02, y1), (b - 0.02, y0, b - 0.02, y1), (a, y0 + 0.018, b, y0 + 0.018), (a, y1 - 0.018, b, y1 - 0.018)):
            stick(P, *q, 0.04, z - 0.02, z + 0.03)


def hbeam(P, x0, x1, y0, y1, t=0.13, z=0.0, mat=W):
    bar(P, (x0, (y0 + y1) / 2, z), (x1, (y0 + y1) / 2, z), t, y1 - y0, mat, ends=False)


def panels(P, x0, x1, y0, y1, n, z=0.0):
    """머름: 짧은 동자기둥 사이 널"""
    quad(P, x0, y0, x1, y1, z, W, s=1.2)
    for i in range(n + 1):
        x = x0 + (x1 - x0) * i / n
        stick(P, x, y0, x, y1, 0.06, z, z + 0.03)
    stick(P, x0, y0 + 0.02, x1, y0 + 0.02, 0.045, z, z + 0.035)
    stick(P, x0, y1 - 0.02, x1, y1 - 0.02, 0.045, z, z + 0.035)


class Lv:
    """벽 높이들: y0 하인방 밑, sill 문턱, d 문 위, t 광창 위, cb 창방 밑, ct 창방 위, dr 도리 가운데"""

    def __init__(self, y0, sill, d, t, cb, ct, dr):
        self.y0, self.sill, self.d, self.t, self.cb, self.ct, self.dr = y0, sill, d, t, cb, ct, dr


def bay(P, L, w, kind, base=True):
    """기둥 사이 한 칸 (기둥 가운데에서 가운데까지 x 0..w, 바깥 +z)"""
    c = 0.105
    a, b = c, w - c
    if base:  # 고막이: 검은 벽돌 + 흰 줄눈
        quad(P, a, L.y0 - 0.3, b, L.y0, -0.005, "CW_brick", [(a / 1.76, 0), (b / 1.76, 0), (b / 1.76, 0.3 / 0.68), (a / 1.76, 0.3 / 0.68)])
    if kind != "none":
        hbeam(P, a, b, L.y0, L.sill, 0.14)
    if kind == "plaster":
        m = (L.sill + L.cb) / 2 - 0.08
        for y0, y1 in ((L.sill, m - 0.06), (m + 0.06, L.cb - 0.1)):
            quad(P, a, y0, b, y1, 0.0, "CW_plaster", s=2.4)
        hbeam(P, a, b, m - 0.06, m + 0.06, 0.12)
        hbeam(P, a, b, L.cb - 0.1, L.cb, 0.12)
        for x in (a + 0.03, b - 0.03):
            stick(P, x, L.sill, x, L.cb - 0.1, 0.06, 0, 0.035)
    elif kind != "none":
        hbeam(P, a, b, L.d, L.d + 0.09, 0.13)
        hbeam(P, a, b, L.t, L.t + 0.09, 0.13)
        transom(P, a, b, L.d + 0.09, L.t, max(1, round((b - a) / 0.95)))
        quad(P, a, L.t + 0.09, b, L.cb, 0.0, W, s=1.6)
    H = L.d - L.sill
    if kind == "open":
        q = 0.66
        m = w / 2
        for sg in (-1, 1):
            j = m + sg * (q + 0.04)
            stick(P, j, L.sill, j, L.d, 0.08, -0.06, 0.05)
            x0, x1 = (a, j - 0.04) if sg < 0 else (j + 0.04, b)
            P.push(0, x0, L.sill, 0.0)
            leaf(P, x1 - x0, H, gap=0.055)
            P.pop()
        swing(P, m - q, L.sill + 0.01, q - 0.02, H - 0.02, 152)
        swing(P, m + q, L.sill + 0.01, q - 0.02, H - 0.02, 146, True)
    elif kind in ("closed", "door2"):
        n = 4 if kind == "closed" else 2
        for i in range(n):
            P.push(0, a + (b - a) * i / n + 0.004, L.sill, 0.0)
            leaf(P, (b - a) / n - 0.008, H, gap=0.055)
            P.pop()


def columns(P, pts, L, base_y, w=0.2, tall=None):
    for x, z in pts:
        yb = L.y0 - 0.02
        frus(P, x, z, base_y if tall is None else tall, yb, 0.185, 0.135)
        post(P, x, z, yb, L.ct, w)
        # 모접기 그늘 대신 얇은 모서리 살
        # 보아지: 기둥머리에서 처마 쪽·옆으로 뻗은 휜 받침
    return


def boaji(P, x, z, y, dx, dz, r=0.5, t=0.08):
    """기둥머리의 초익공: 바깥으로 뻗어 위로 휜 받침 (옆에서 본 꼴을 두께 t 로)"""
    pr = [(0.0, -0.3), (0.14, -0.28), (0.26, -0.2), (0.36, -0.08), (r, 0.02), (r, 0.1), (0.0, 0.1)]
    s = (-dz, dx)
    f = lambda a, b, k: (x + dx * a + s[0] * k * t / 2, y + b, z + dz * a + s[1] * k * t / 2)  # noqa: E731
    for k in (1, -1):
        q = [f(a, b, k) for a, b in pr]
        uv = [(a / 1.6, b / 0.4) for a, b in pr]
        n = tr.cross(tr.sub(q[1], q[0]), tr.sub(q[-1], q[0]))
        if n[0] * s[0] * k + n[2] * s[1] * k < 0:
            q.reverse()
            uv.reverse()
        P.face(q, W, uv)
    for i in range(len(pr) - 1):
        a, b = pr[i], pr[i + 1]
        P.face2([f(*a, -1), f(*b, -1), f(*b, 1), f(*a, 1)], W, [(0, 0), (0.1, 0), (0.1, 0.2), (0, 0.2)])


def ring_beam(P, seq, L):
    """창방·장여·도리: 기둥 줄을 따라"""
    for (x0, z0), (x1, z1) in zip(seq, seq[1:]):
        d = math.hypot(x1 - x0, z1 - z0)
        ux, uz = (x1 - x0) / d, (z1 - z0) / d
        bar(P, (x0, (L.cb + L.ct) / 2, z0), (x1, (L.cb + L.ct) / 2, z1), 0.12, L.ct - L.cb, W, ends=False)
        rod(P, (x0 - ux * 0.12, L.dr, z0 - uz * 0.12), (x1 + ux * 0.12, L.dr, z1 + uz * 0.12), 0.115, 9, cap="CW_woodEnd", cap1="CW_woodEnd")
        n = max(2, round(d / 0.55))
        for i in range(1, n):  # 소로
            x, z = x0 + ux * d * i / n, z0 + uz * d * i / n
            P.box(0.1, 0.05, 0.15, W, x, L.ct - 0.005, z, ry=math.atan2(-uz, ux), uv=(0.06, 0.1), top=False)


def face(P, x, z, d):
    """벽면 좌표로: d = 바깥 방향"""
    P.push({"s": 0.0, "w": -math.pi / 2, "e": math.pi / 2, "n": math.pi}[d], x, 0, z)


def gable(P, F, bi, end, wall_in, tex="CW_gable"):
    """합각: 박공널 + 무늬벽돌 벽 + 살창 + 목기연 밑면"""
    b = F.B[bi]
    e = b["a0"] if end == 0 else b["a1"]
    sg = 1 if end == 0 else -1
    pe, pw = e + sg * b["g"], e + sg * (b["g"] + wall_in)
    i = b.get("i0" if end == 0 else "i1", b["b"])
    tw = (b["g"] + wall_in) / i  # 합각벽 밑이 놓이는 짧은 면의 높이
    n = 14

    def top(p, q, dy):
        x, z = F.xz(b, p, q)
        X, y, Z = F.corner(x, z)
        return (x, F.o["ye"] + F.h(b, p, q, 1 - abs(q) / b["b"]) + y + dy, z)

    yb = F.o["ye"] + F.h(b, pw, 0, tw) + 0.02
    qm = b["b"] * (1 - b["g"] / i) - 0.02
    Q = [-qm + 2 * qm * k / n for k in range(n + 1)]
    out = (0, 0, 0)
    # 벽
    tri = [top(pw, q, -0.2) for q in Q]
    tri = [t for t in tri if t[1] > yb]
    a0, a1 = tri[0], tri[-1]
    poly = [(a0[0], yb, a0[2])] + tri + [(a1[0], yb, a1[2])]
    ax = 2 if b["ax"] == "x" else 0
    c, hw, hh = b["c"], abs(a0[ax] - b["c"]), max(t[1] for t in tri) - yb
    uv = [(0.5 + (p[ax] - c) / (2 * hh), (p[1] - yb) / hh) for p in poly]
    nn = tr.cross(tr.sub(poly[2], poly[0]), tr.sub(poly[-1], poly[0]))
    want = (-sg if b["ax"] == "x" else 0, 0, -sg if b["ax"] == "z" else 0)
    if nn[0] * want[0] + nn[2] * want[2] < 0:
        poly.reverse()
        uv.reverse()
    P.face(poly, tex, uv)
    # 박공널 (앞뒤 두 면 + 밑면), 지붕 곡선 따라 휘고 아래로 갈수록 넓어짐
    pb = pe + sg * 0.1
    for half in (Q[: n // 2 + 1], Q[n // 2:]):
        for q0, q1 in zip(half, half[1:]):
            w0, w1 = 0.3 + 0.05 * abs(q0) / qm, 0.3 + 0.05 * abs(q1) / qm
            A, B, C, D = top(pb, q0, -0.09), top(pb, q1, -0.09), top(pb, q1, -0.09 - w1), top(pb, q0, -0.09 - w0)
            P.face2([D, C, B, A], W, [(q0 / 1.6, 0), (q1 / 1.6, 0), (q1 / 1.6, 0.8), (q0 / 1.6, 0.8)])
            # 박공 안쪽 천장 (집우사 밑)
            E, G = top(pw, q0, -0.12), top(pw, q1, -0.12)
            P.face2([A, B, G, E], "CW_soffit", [(q0, 0), (q1, 0), (q1, 0.5), (q0, 0.5)])
    # 도리 뺄목 셋
    for q in (0.0, -b["b"] * 0.34, b["b"] * 0.34):
        t = top(pw, q, -0.36)
        x, z = F.xz(b, pb + sg * 0.02, q)
        rod(P, t, (x, t[1], z), 0.1, 8)
    # 목기연: 짧은 네모 서까래가 박공 위로
    for k in range(13):
        q = -qm + 2 * qm * (k + 0.5) / 13
        t0, t1 = top(pw, q, -0.075), top(pe - sg * 0.02, q, -0.075)
        bar(P, t0, t1, 0.06, 0.06, W)
    return out


def hip_path(F, b, end, side, t0=0.045, t1=None, n=9, dy=0.03):
    """추녀마루 길: 모서리에서 합각 밑(또는 용마루 끝)까지"""
    i = b.get("i0" if end == 0 else "i1", b["b"])
    t1 = t1 if t1 is not None else (b["g"] / i if b["e0" if end == 0 else "e1"] == "hipgable" else 1.0)
    out = []
    for k in range(n + 1):
        t = t1 + (t0 - t1) * k / n
        p = b["a0"] + i * t if end == 0 else b["a1"] - i * t
        x, z = F.xz(b, p, side * b["b"] * (1 - t))
        q = F.S(x, z, F.h(b, p, side * b["b"] * (1 - t), t))
        out.append((q[0], q[1] + dy, q[2]))
    return out


def rake_path(F, b, end, side, dp=0.17, n=8, dy=0.03):
    """내림마루 길: 용마루 끝에서 합각 밑까지"""
    i = b.get("i0" if end == 0 else "i1", b["b"])
    sg = 1 if end == 0 else -1
    p = (b["a0"] if end == 0 else b["a1"]) + sg * (b["g"] + dp)
    t1 = b["g"] / i
    out = []
    for k in range(n + 1):
        t = 0.99 + (t1 * 0.94 - 0.99) * k / n
        x, z = F.xz(b, p, side * b["b"] * (1 - t))
        q = F.S(x, z, F.h(b, p, side * b["b"] * (1 - t), t))
        out.append((q[0], q[1] + dy, q[2]))
    return out


def top_path(F, b, p0, p1, n=12, dy=0.02):
    out = []
    for k in range(n + 1):
        p = p0 + (p1 - p0) * k / n
        x, z = F.xz(b, p, 0)
        q = F.S(x, z, F.h(b, p, 0, 1.0))
        out.append((q[0], q[1] + dy, q[2]))
    return out


# ───────────────────────── 본채 ─────────────────────────

L0 = Lv(0.7, 0.88, 2.56, 2.93, 3.09, 3.27, 3.385)
XS = [1.5 + 2.78 * i for i in range(6)]  # 앞 다섯 칸
ZS = [-7.7, -5.3, -3.1, -1.5]
WX = [15.4, 18.5, 21.6]
WZ = [-1.5, 0.45, 2.4]


def hall():
    P = Part("Hall")
    F = Field("cheongun-hall")
    # 기단: 장대석 한 단 + 박석
    for x0, x1, z0, z1 in ((0.55, 22.55, -8.65, -0.55), (14.45, 22.55, -0.55, 0.95)):
        cube(P, x0, x1, -0.4, 0.45, z0, z1, "CW_granite", 1.0, top="CW_slab")
    cube(P, 14.3, 22.7, -0.4, 0.12, 0.95, 3.5, "CW_granite", 1.0, top="CW_slab")
    for x0, x1 in ((3.9, 5.9), (9.46, 11.46)):  # 디딤돌 계단
        for k in range(3):
            cube(P, x0, x1, 0, 0.15 * (k + 1), -0.55, -0.55 + 0.32 * (3 - k), "CW_granite")
    for x0, x1 in ((XS[0] + 0.55, XS[1] - 0.55), (XS[1] + 0.55, XS[2] - 0.55), (XS[3] + 0.55, XS[4] - 0.55)):  # 댓돌
        cube(P, x0, x1, 0.45, 0.66, -1.32, -0.88, "CW_granite")
    # 벽
    for i, k in enumerate(("open", "open", "closed", "open", "closed")):
        face(P, XS[i], -1.5, "s")
        bay(P, L0, 2.78, k)
        P.pop()
    for z0, z1, k in ((ZS[0], ZS[1], "plaster"), (ZS[1], ZS[2], "plaster"), (ZS[2], ZS[3], "door2")):
        face(P, 1.5, z0, "w")
        bay(P, L0, z1 - z0, k)
        P.pop()
    nx = XS[:5] + WX
    for x0, x1 in zip(nx, nx[1:]):
        face(P, x1, -7.7, "n")
        bay(P, L0, x1 - x0, "plaster")
        P.pop()
    for z0, z1 in ((-7.7, -5.3), (-5.3, -3.1), (-3.1, -1.5), (-1.5, 0.45)):
        face(P, 21.6, z1, "e")
        bay(P, L0, z1 - z0, "plaster")
        P.pop()
    # 날개채 서쪽 첫 칸: 머름 위 창 (흰 덧문을 열어 둠)
    LW = Lv(0.7, 0.88, 2.62, 2.93, 3.09, 3.27, 3.385)
    face(P, 15.4, -1.5, "w")
    bay(P, LW, 1.95, "sash")
    panels(P, 0.105, 1.845, 0.88, 1.34, 3)
    hbeam(P, 0.1, 1.85, 1.34, 1.42, 0.14)
    for x in (0.42, 0.975, 1.53):
        stick(P, x, 1.42, x, 2.62, 0.05, -0.05, 0.03, "CW_orange")
    for x0, x1 in ((0.42, 0.975), (0.975, 1.53)):
        quad(P, x0, 1.42, x1, 2.62, -0.02, "CW_glass", s=1)
        for y in (1.72, 2.02, 2.32):
            stick(P, x0, y, x1, y, 0.014, -0.02, 0.0, "CW_orange")
    for x0, x1 in ((0.105, 0.4), (1.55, 1.845)):
        quad(P, x0, 1.42, x1, 2.62, 0.0, "CW_plaster", s=2.4)
    swing(P, 0.42, 1.43, 0.5, 1.17, 168, foot=0, gap=0.055)
    swing(P, 1.53, 1.43, 0.5, 1.17, 168, True, foot=0, gap=0.055)
    P.pop()
    # 누마루 (날개채 앞 두 칸): 돌다리 위 높은 마루, 네 짝 완자창
    fl = 1.36
    LN = Lv(1.2, 1.36, 2.98, 2.98, 3.09, 3.27, 3.385)

    def loft(w, n):
        hbeam(P, 0.1, w - 0.1, 1.16, 1.4, 0.15)
        panels(P, 0.105, w - 0.105, 1.4, 1.62, max(2, round(w / 0.6)))
        hbeam(P, 0.1, w - 0.1, 1.62, 1.7, 0.14)
        hbeam(P, 0.1, w - 0.1, 2.97, 3.09, 0.13)
        for i in range(n):
            a = 0.105 + (w - 0.21) * i / n
            P.push(0, a + 0.004, 1.7, 0)
            leaf(P, (w - 0.21) / n - 0.008, 1.27, foot=0, kind="wan", gap=0.085)
            P.pop()

    face(P, 15.4, 0.45, "w")
    loft(1.95, 3)
    P.pop()
    for x in (15.4, 18.5):
        face(P, x, 2.4, "s")
        loft(3.1, 4)
        P.pop()
    face(P, 21.6, 2.4, "e")
    loft(1.95, 3)
    P.pop()
    # 기둥·주춧돌
    outer = [(x, -1.5) for x in XS[:5]] + [(15.4, -1.5)] + [(1.5, z) for z in ZS[:3]] + [(x, -7.7) for x in nx[1:]] + [(21.6, z) for z in (-5.3, -3.1, -1.5, 0.45)] + [(15.4, 0.45)]
    columns(P, outer, L0, 0.45)
    lf = [(15.4, 2.4), (18.5, 2.4), (21.6, 2.4)]
    columns(P, lf, LN, 0.12, 0.22)
    ring_beam(P, [(15.4, 2.4), (15.4, 0.45), (15.4, -1.5)] + [(x, -1.5) for x in reversed(XS[:5])] + [(1.5, -3.1), (1.5, -5.3), (1.5, -7.7)] + [(x, -7.7) for x in nx[1:]] + [(21.6, z) for z in (-5.3, -3.1, -1.5, 0.45, 2.4)] + [(18.5, 2.4), (15.4, 2.4)], L0)
    for x in XS[1:5]:
        boaji(P, x, -1.4, L0.ct - 0.02, 0, 1)
    for z in ZS[1:3]:
        boaji(P, 1.4, z, L0.ct - 0.02, -1, 0)
    boaji(P, 15.3, 0.45, L0.ct - 0.02, -1, 0)
    boaji(P, 18.5, 2.5, L0.ct - 0.02, 0, 1)
    for x, z, a, b in ((1.5, -1.5, -1, 1), (1.5, -7.7, -1, -1), (15.4, 2.4, -1, 1), (21.6, 2.4, 1, 1), (21.6, -7.7, 1, -1)):
        boaji(P, x, z, L0.ct - 0.02, a, 0)
        boaji(P, x, z, L0.ct - 0.02, 0, b)
    # 현판
    P.push(0, 11.2, 2.98, -0.78)
    P.push(0, 0, 0, 0)
    q = [(-0.66, 0, 0.0), (0.66, 0, 0.0), (0.66, 0.3, 0.13), (-0.66, 0.3, 0.13)]
    P.face(q, "CW_sign", [(0.01, 0.51), (0.99, 0.51), (0.99, 0.99), (0.01, 0.99)])
    P.face([(a, b, c - 0.03) for a, b, c in reversed(q)], OLD, [(0, 0), (1, 0), (1, 0.6), (0, 0.6)])
    P.pop()
    P.pop()
    # 난간 두른 툇마루 (서쪽 반 칸·남쪽)
    balcony(P, [(15.4, 0.55), (14.72, 0.55), (14.72, 3.08), (21.9, 3.08), (21.9, 2.4)], fl - 0.03)
    P.faceup([(14.72, fl - 0.03, 0.55), (15.4, fl - 0.03, 0.55), (15.4, fl - 0.03, 3.08), (14.72, fl - 0.03, 3.08)], OLD, [(0, 0), (0.4, 0), (0.4, 1.6), (0, 1.6)])
    P.faceup([(15.4, fl - 0.03, 2.4), (21.9, fl - 0.03, 2.4), (21.9, fl - 0.03, 3.08), (15.4, fl - 0.03, 3.08)], OLD, [(0, 0), (4, 0), (4, 1.6), (0, 1.6)])
    P.face([(14.72, fl - 0.14, 0.55), (21.9, fl - 0.14, 0.55), (21.9, fl - 0.14, 3.08), (14.72, fl - 0.14, 3.08)], OLD, [(0, 0), (4, 0), (4, 1.6), (0, 1.6)])
    for x in (15.4, 17.0, 18.5, 20.0, 21.6):
        bar(P, (x, fl - 0.22, 0.45), (x, fl - 0.22, 3.0), 0.14, 0.16, OLD)
    for z in (0.7, 1.5, 2.4):
        bar(P, (14.78, fl - 0.23, z), (15.4, fl - 0.23, z), 0.13, 0.15, OLD)
    # 처마
    for a, b, n, c0, c1 in (((0, 0), (13.9, 0), (0, -1), True, False), ((13.9, 0), (13.9, 3.9), (1, 0), False, True), ((13.9, 3.9), (23.1, 3.9), (0, -1), True, True), ((23.1, 3.9), (23.1, -9.2), (-1, 0), True, True), ((23.1, -9.2), (0, -9.2), (0, 1), True, True), ((0, -9.2), (0, 0), (1, 0), True, True)):
        Eave(F, a, b, n, c0, c1, 1.5).build(P)
    for k in range(5):
        chunyeo(P, F, k, 1.5)
    # 회첨 안쪽 모서리 천장·회첨추녀
    ye = F.o["ye"]
    bar(P, (13.98, ye - 0.24, -0.08), (15.9, ye + 0.32, -2.0), 0.18, 0.22, W)
    P.face2([(13.9, ye - 0.12, 0), (13.9, ye + 0.33, -1.95), (15.85, ye + 0.36, -1.95), (15.85, ye + 0.33, 0)], "CW_soffit", [(0, 0), (1.2, 0), (1.2, 1.2), (0, 1.2)])
    # 합각
    gable(P, F, 0, 0, 0.55)
    gable(P, F, 1, 1, 0.55)
    # 마루
    M, N = F.B
    ridge(P, top_path(F, M, M["a0"] + M["g"] - 0.02, 18.5), 6, 0.27, end0=0.23)
    ridge(P, top_path(F, N, -4.6, N["a1"] - N["g"] + 0.02), 6, 0.27, end1=0.23)
    for b, e in ((M, 0), (N, 1)):
        for s in (-1, 1):
            ridge(P, rake_path(F, b, e, s), 4, 0.23, end1=0.16)
            ridge(P, hip_path(F, b, e, s), 3, 0.21, end1=0.17)
    ridge(P, hip_path(F, M, 1, -1), 4, 0.22, end1=0.17)
    # 안: 장판 바닥·흰 벽·들보·앉은뱅이책상
    y = L0.sill - 0.02
    P.faceup([(1.55, y, -7.6), (15.4, y, -7.6), (15.4, y, -1.55), (1.55, y, -1.55)], "CW_floor", [(0, 0), (5, 0), (5, 2.5), (0, 2.5)])
    P.faceup([(15.4, y, -7.6), (21.5, y, -7.6), (21.5, y, 0.45), (15.4, y, 0.45)], "CW_floor", [(0, 0), (2.5, 0), (2.5, 3), (0, 3)])
    P.faceup([(15.4, fl, 0.45), (21.6, fl, 0.45), (21.6, fl, 2.4), (15.4, fl, 2.4)], "CW_floor", [(0, 0), (2.5, 0), (2.5, 1), (0, 1)])
    P.face([(15.4, y, 0.45), (15.4, fl, 0.45), (21.6, fl, 0.45), (21.6, y, 0.45)], W, [(0, 0), (0, 0.5), (3, 0.5), (3, 0)])
    for q in ([(1.6, y, -7.62), (21.5, y, -7.62), (21.5, 3.4, -7.62), (1.6, 3.4, -7.62)], [(1.58, y, -1.6), (1.58, y, -7.6), (1.58, 3.4, -7.6), (1.58, 3.4, -1.6)], [(21.52, y, -7.6), (21.52, y, 2.3), (21.52, 3.4, 2.3), (21.52, 3.4, -7.6)]):
        P.face(q, "CW_plaster", [(0, 0), (4, 0), (4, 1), (0, 1)])
    P.face([(1.5, 3.62, -7.7), (21.6, 3.62, -7.7), (21.6, 3.62, -1.5), (1.5, 3.62, -1.5)], "CW_soffit", [(0, 0), (8, 0), (8, 2.5), (0, 2.5)])
    P.face([(15.4, 3.62, -1.5), (21.6, 3.62, -1.5), (21.6, 3.62, 2.4), (15.4, 3.62, 2.4)], "CW_soffit", [(0, 0), (2.5, 0), (2.5, 1.6), (0, 1.6)])
    for x in XS[1:]:
        rod(P, (x, 3.14, -7.6), (x, 3.14, -1.6), 0.17, 9, cap=None)
        post(P, x, -7.55, y, 3.1, 0.16)
        for z0, z1 in ((-7.6, -5.4), (-5.4, -3.2)):  # 벽 위쪽 흰 창
            pass
    for k in range(6):
        x = 1.75 + k * 2.26
        for z in (-6.2, -4.1):
            table(P, x + 0.55 + 0.25 * (k % 2), y, z)
    P.finish()


def table(P, x, y, z):
    """앉은뱅이책상 둘 + 등받이 방석"""
    cube(P, x - 0.55, x + 0.55, y + 0.3, y + 0.34, z - 0.3, z + 0.3, "CW_table", bottom=True)
    for a in (-0.5, 0.46):
        for b in (-0.26, 0.22):
            cube(P, x + a, x + a + 0.04, y, y + 0.3, z + b, z + b + 0.04, "CW_table", top=False)
    for a in (-0.28, 0.28):
        for s in (-1, 1):
            cube(P, x + a - 0.2, x + a + 0.2, y, y + 0.04, z + s * 0.55 - 0.2, z + s * 0.55 + 0.2, "CW_carpet")
            q = z + s * 0.76
            P.face2([(x + a - 0.19, y + 0.04, q), (x + a + 0.19, y + 0.04, q), (x + a + 0.17, y + 0.4, q + s * 0.09), (x + a - 0.17, y + 0.4, q + s * 0.09)], "CW_table", [(0, 0), (0.3, 0), (0.3, 0.3), (0, 0.3)])


def balcony(P, path, y, h=0.74):
    """계자난간: 바깥으로 휜 계자각, 궁판, 둥근 돌란대"""
    for i in range(len(path) - 1):
        (x0, z0), (x1, z1) = path[i], path[i + 1]
        d = math.hypot(x1 - x0, z1 - z0)
        ux, uz = (x1 - x0) / d, (z1 - z0) / d
        nx, nz = (-uz, ux)  # 바깥
        if (nx, nz) == (0, -1) or (i == 1 and nx > 0):
            nx, nz = -nx, -nz
        if i == 0:
            nx, nz = 0, -1
        if i == 1:
            nx, nz = -1, 0
        if i == 2:
            nx, nz = 0, 1
        if i == 3:
            nx, nz = 1, 0
        o = lambda s, a, b: (x0 + ux * s + nx * a, y + b, z0 + uz * s + nz * a)  # noqa: E731
        bar(P, o(-0.06 if i else 0, 0, -0.06), o(d + 0.06, 0, -0.06), 0.1, 0.17, OLD)
        # 궁판 + 풍혈 자리
        q = [o(0, 0.02, 0.05), o(d, 0.02, 0.05), o(d, 0.06, 0.3), o(0, 0.06, 0.3)]
        P.face2(q, OLD, [(0, 0), (d / 1.6, 0), (d / 1.6, 0.6), (0, 0.6)])
        bar(P, o(0, 0.07, 0.33), o(d, 0.07, 0.33), 0.06, 0.05, OLD)
        rod(P, o(-0.18 if i in (2,) else 0.0, 0.17, h), o(d + (0.18 if i == 2 else 0.12), 0.17, h), 0.036, 8, OLD, OLD, cap1=OLD)
        n = max(1, round(d / 0.46))
        for k in range(n + 1):
            s = d * k / n
            if i and k == 0:
                continue
            pr = [(0.0, -0.1), (0.07, -0.1), (0.13, 0.12), (0.15, 0.3), (0.19, 0.5), (0.22, h - 0.03), (0.13, h - 0.03), (0.1, 0.5), (0.06, 0.3), (0.03, 0.1)]
            for sd in (1, -1):
                f = [(lambda p: (p[0] + ux * 0.028 * sd, p[1], p[2] + uz * 0.028 * sd))(o(s, a, b)) for a, b in pr]
                nn = tr.cross(tr.sub(f[1], f[0]), tr.sub(f[3], f[0]))
                if (nn[0] * ux + nn[2] * uz) * sd < 0:
                    f.reverse()
                P.face(f, OLD, [(b / 1.6, a / 0.4) for a, b in pr])
            for (a, b), (c, e) in zip(pr, pr[1:]):
                A, B = o(s, a, b), o(s, c, e)
                P.face2([(A[0] - ux * 0.028, A[1], A[2] - uz * 0.028), (A[0] + ux * 0.028, A[1], A[2] + uz * 0.028), (B[0] + ux * 0.028, B[1], B[2] + uz * 0.028), (B[0] - ux * 0.028, B[1], B[2] - uz * 0.028)], OLD, [(0, 0), (0, 0.1), (0.1, 0.1), (0.1, 0)])


# ───────────────────────── 샛문·뒤채 ─────────────────────────

def link():
    P = Part("Link")
    F = Field("cheongun-link")
    b = F.B[0]
    L = Lv(0.35, 0.45, 2.0, 2.0, 2.1, 2.24, 2.34)
    for x in (-3.7, -2.35, -0.85, 0.5):
        for z in (-7.85, -6.15):
            frus(P, x, z, 0, 0.3, 0.16, 0.12)
            post(P, x, z, 0.3, 2.24, 0.16, OLD)
    for z in (-7.85, -6.15):
        bar(P, (-4.1, 2.17, z), (0.8, 2.17, z), 0.1, 0.14, OLD)
        rod(P, (-4.15, 2.33, z), (0.8, 2.33, z), 0.085, 8, OLD, cap1="CW_woodEnd")
    bar(P, (-4.15, 2.8, -7.0), (0.8, 2.8, -7.0), 0.12, 0.14, OLD)
    for x0, x1 in ((-3.62, -2.43), (-0.77, 0.42)):  # 널문
        P.push(0, x0, 0.12, -6.15)
        w = x1 - x0
        for i in range(5):
            stick(P, w * (i + 0.5) / 5, 0, w * (i + 0.5) / 5, 1.9, w / 5 - 0.006, -0.02, 0.012 + 0.004 * (i % 2), OLD)
        for y in (0.3, 1.55):
            stick(P, 0, y, w, y, 0.07, 0, 0.04, OLD)
        P.pop()
    # 처마 밑 서까래
    for z0, z1 in ((-7.0, -5.86), (-7.0, -8.14)):
        n = 18
        for i in range(n):
            x = -4.05 + 4.8 * i / (n - 1)
            s = 1 if z1 > z0 else -1
            rod(P, (x, 2.93, z0), (x, 2.37, z1 + s * 0.0), 0.045, 6, OLD)
        P.face2([(-4.2, 2.99, z0), (0.85, 2.99, z0), (0.85, 2.42, z1), (-4.2, 2.42, z1)], "CW_soffit", [(0, 0), (3, 0), (3, 1), (0, 1)])
    ridge(P, top_path(F, b, b["a0"] + 0.02, b["a1"]), 3, 0.2, end0=0.14)
    for s in (-1, 1):  # 맞배 박공널
        q0, q1 = F.S(b["a0"] + 0.05, -7.0), F.S(b["a0"] + 0.05, -7.0 + s * 1.2)
        P.face2([(q0[0], q0[1] - 0.04, q0[2]), (q1[0], q1[1] - 0.04, q1[2]), (q1[0], q1[1] - 0.24, q1[2]), (q0[0], q0[1] - 0.26, q0[2])], OLD, [(0, 0), (0.8, 0), (0.8, 0.5), (0, 0.5)])
    # 뒤채 (흰 벽 한옥)
    G = Field("cheongun-back")
    x0, x1, z0, z1 = -5.1, -1.7, -17.0, -10.9
    cube(P, x0 - 0.4, x1 + 0.4, -0.4, 0.3, z0 - 0.4, z1 + 0.4, "CW_granite", top="CW_slab")
    cube(P, x0, x1, 0.3, 0.75, z0, z1, "CW_brick", 1.76, 0.68, top=False)
    cube(P, x0, x1, 0.75, 3.1, z0, z1, "CW_plaster", 2.4, top=False)
    for x in (x0, (x0 + x1) / 2, x1):
        for z in (z0, z1):
            post(P, x, z, 0.3, 3.1, 0.2)
    for z in (z0 + 2.03, z0 + 4.06):
        for x in (x0, x1):
            post(P, x, z, 0.3, 3.1, 0.2)
    for y in (0.78, 1.9, 2.98):
        for z in (z0, z1):
            bar(P, (x0, y, z), (x1, y, z), 0.14, 0.13, ends=False)
        for x in (x0, x1):
            bar(P, (x, y, z0), (x, y, z1), 0.14, 0.13, ends=False)
    for a, b_, n, c0, c1 in (((-5.9, -9.8), (-0.9, -9.8), (0, -1), True, True), ((-0.9, -9.8), (-0.9, -17.5), (-1, 0), True, False), ((-5.9, -17.5), (-5.9, -9.8), (1, 0), False, True)):
        Eave(G, a, b_, n, c0, c1, 0.8, 0.36).build(P)
    g = G.B[0]
    gable(P, G, 0, 1, 0.4)
    ridge(P, top_path(G, g, g["a0"] + 0.02, g["a1"] - g["g"] + 0.02), 5, 0.25, end0=0.2, end1=0.2)
    for s in (-1, 1):
        ridge(P, rake_path(G, g, 1, s), 3, 0.2, end1=0.14)
        ridge(P, hip_path(G, g, 1, s), 3, 0.19, end1=0.15)
    P.finish()


# ───────────────────────── 연못 위 정자 ─────────────────────────

def pavilion():
    P = Part("Pavilion")
    F = Field("cheongun-pavilion")
    x0, x1, z0, z1 = -11.8, -8.2, -4.0, -0.4
    L = Lv(0.78, 1.0, 2.78, 3.06, 3.17, 3.34, 3.45)
    S = [0, 1.08, 2.52, 3.6]
    # 돌: 동쪽은 기단 위, 서쪽은 물에 선 돌다리
    cube(P, -9.2, -7.55, -0.4, 0.3, -4.55, 0.15, "CW_granite", top="CW_slab")
    for k, (a, h) in enumerate(((-7.55, 0.3), (-7.55, 0.15))):
        cube(P, a, a + 0.36 * (2 - k) if k == 0 else a + 0.72, -0.1, h if k == 0 else 0.15, -3.05, -1.35, "CW_granite")
    cube(P, -8.1, -7.4, 0.3, 0.6, -3.0, -1.4, "CW_granite")
    pts = [(x0 + a, z0 + b) for a in S for b in S if a in (0, 3.6) or b in (0, 3.6)]
    for x, z in pts:
        wet = x < -9.2
        frus(P, x, z, -0.45 if wet else 0.3, 0.78, 0.23 if wet else 0.2, 0.14)
        post(P, x, z, 0.76, L.ct, 0.2 if (x in (x0, x1) and z in (z0, z1)) else 0.15)
    for a, b in ((-9.0, -8.2),):  # 고막이
        for z, d in ((z1, "s"), (z0, "n")):
            quadw(P, a, b, z, 0.3, 0.78, d)
    face(P, x1, z1, "e")
    quad(P, 0.1, 0.3, 3.5, 0.78, -0.02, "CW_brick", [(0, 0), (3.4 / 1.76, 0), (3.4 / 1.76, 0.48 / 0.68), (0, 0.48 / 0.68)])
    P.pop()

    def side(low):
        """한 면: 양옆 살창 + 가운데 연 문(low) 또는 창"""
        hbeam(P, 0.1, 3.5, L.y0, L.sill, 0.15)
        sill = L.sill if low else 1.38
        if not low:
            panels(P, 0.1, 3.5, L.sill, 1.3, 6)
            hbeam(P, 0.1, 3.5, 1.3, 1.38, 0.14)
        for a, b in ((S[0] + 0.1, S[1] - 0.075), (S[2] + 0.075, S[3] - 0.1)):
            f = 0.0
            if low:
                panels(P, a, b, L.sill, 1.3, 2)
                hbeam(P, a, b, 1.3, 1.37, 0.12)
            y = 1.38
            P.push(0, a, y, 0)
            leaf(P, b - a, L.d - y, foot=f, kind="tisal", gap=0.06)
            P.pop()
        for a, b in zip(S, S[1:]):
            transom(P, a + 0.09, b - 0.09, L.d + 0.09, L.t, 1 if b - a < 1.2 else 2)
        hbeam(P, 0.1, 3.5, L.d, L.d + 0.09, 0.13)
        hbeam(P, 0.1, 3.5, L.t, L.t + 0.11, 0.13)
        w = (S[2] - S[1]) / 2 - 0.08
        for s, r in ((S[1] + 0.09, False), (S[2] - 0.09, True)):
            stick(P, s - (0.03 if r is False else -0.03), sill, s - (0.03 if r is False else -0.03), L.d, 0.06, -0.05, 0.05)
            swing(P, s, sill - (0.12 if low else 0.0) + 0.01, w, L.d - sill + (0.1 if low else -0.02), 118 if not low else (150 if not r else 152), r, foot=0.4 if low else 0, gap=0.055)

    for x, z, d, low in ((x1, z1, "e", True), (x0, z1, "s", False), (x0, z0, "w", False), (x1, z0, "n", False)):
        face(P, x, z, d)
        side(low)
        P.pop()
    ring_beam(P, [(x0, z0), (x1, z0), (x1, z1), (x0, z1), (x0, z0)], L)
    for x, z in pts:
        if x in (x0, x1):
            boaji(P, x, z, L.ct - 0.02, -1 if x == x0 else 1, 0, 0.42, 0.07)
        if z in (z0, z1):
            boaji(P, x, z, L.ct - 0.02, 0, -1 if z == z0 else 1, 0.42, 0.07)
    # 마루·안쪽 (들보와 반자)
    P.faceup([(x0, L.sill - 0.02, z0), (x1, L.sill - 0.02, z0), (x1, L.sill - 0.02, z1), (x0, L.sill - 0.02, z1)], OLD, [(0, 0), (2.2, 0), (2.2, 9), (0, 9)])
    P.face([(x0, 0.8, z0), (x1, 0.8, z0), (x1, 0.8, z1), (x0, 0.8, z1)], OLD, [(0, 0), (2.2, 0), (2.2, 9), (0, 9)])
    P.face([(x0, 3.72, z0), (x1, 3.72, z0), (x1, 3.72, z1), (x0, 3.72, z1)], "CW_soffit", [(0, 0), (2, 0), (2, 2), (0, 2)])
    for a in (S[1], S[2]):
        bar(P, (x0, 3.42, z0 + a), (x1, 3.42, z0 + a), 0.2, 0.24, ends=False)
    cube(P, -11.2, -10.3, 1.28, 1.33, -3.6, -2.7, "CW_table", bottom=True)
    cube(P, -9.7, -8.8, 1.28, 1.33, -1.6, -0.8, "CW_table", bottom=True)
    # 처마
    a0, a1, b0, b1 = -13.15, -6.85, -5.35, 0.95
    for a, b, n in (((a0, b1), (a1, b1), (0, -1)), ((a1, b1), (a1, b0), (-1, 0)), ((a1, b0), (a0, b0), (0, 1)), ((a0, b0), (a0, b1), (1, 0))):
        Eave(F, a, b, n, True, True, 1.35, 0.27).build(P, 0.058, 0.066)
    for k in range(4):
        chunyeo(P, F, k, 1.35, 0.17, 0.23)
    gable(P, F, 0, 0, 0.42)
    gable(P, F, 0, 1, 0.42)
    b = F.B[0]
    ridge(P, top_path(F, b, b["a0"] + b["g"] - 0.02, b["a1"] - b["g"] + 0.02, 10), 5, 0.24, end0=0.2, end1=0.2)
    for e in (0, 1):
        for s in (-1, 1):
            ridge(P, rake_path(F, b, e, s), 3, 0.2, end1=0.15)
            ridge(P, hip_path(F, b, e, s), 3, 0.19, end1=0.15)
    P.finish()


def quadw(P, x0, x1, z, y0, y1, d):
    face(P, x0 if d == "s" else x1, z, d)
    w = x1 - x0
    quad(P, 0, y0, w, y1, -0.02, "CW_brick", [(0, 0), (w / 1.76, 0), (w / 1.76, (y1 - y0) / 0.68), (0, (y1 - y0) / 0.68)])
    P.pop()


# ───────────────────────── 마당·담·전벽돌 도서관 ─────────────────────────

BK = (1.76, 0.68)
GY = -4.1  # 앞마당 (문 앞)


def brick(P, x0, x1, y0, y1, z0, z1, **k):
    cube(P, x0, x1, y0, y1, z0, z1, "CW_brick", *BK, **k)


def site():
    P = Part("Site")
    # 마당 (마사토)
    P.faceup([(-16.2, 0.0, -9.9), (24.2, 0.0, -9.9), (24.2, 0.0, 8.5), (-16.2, 0.0, 8.5)], "CW_sand", [(0, 0), (10, 0), (10, 4.6), (0, 4.6)])
    # 꽃담 셋: 몸 + 무늬띠 (기와는 three.js, 마루만 여기서)
    F = Field("cheongun-walls")
    for (x0, x1, z, y0, y1), b in zip(((-3.5, 18.5, 8.6, -0.2, 0.86), (-6.8, -4.3, -6.1, -0.2, 1.1), (9.5, 16.9, 11.7, -4.4, -3.2)), F.B):
        d = 0.16
        for s, zz in ((1, z + d), (-1, z - d)):
            a, c = (x0, x1) if s > 0 else (x1, x0)
            P.face([(a, y0, zz), (c, y0, zz), (c, y1, zz), (a, y1, zz)], "CW_flower", [(a * s / 4.6, (y0 - y1) / 1.15 + 1), (c * s / 4.6, (y0 - y1) / 1.15 + 1), (c * s / 4.6, 1), (a * s / 4.6, 1)])
        cube(P, x0, x1, y0, y1, z - d, z + d, "CW_brick", *BK, sides="ew")
        cube(P, x0 - 0.05, x1 + 0.05, y1 - 0.1, y1 + 0.02, z - 0.24, z + 0.24, "CW_ridge", 0.9, bottom=True)
        ridge(P, top_path(F, b, b["a0"], b["a1"], 6, 0.03), 2, 0.15, 0.035, 0.055, 0.03, end0=0.1, end1=0.1)
    # 지붕턱: 앞으로 내민 전벽돌 띠 (아래는 세워 쌓기) + 그 위 풀
    fx0, fx1, fz = 5.4, 18.72, 9.8
    brick(P, fx0, fx1, -0.9, 0.0, 8.76, fz, top="CW_granite")
    cube(P, fx0, fx1, -1.06, -0.9, 8.76, fz, "CW_soldier", 0.72, 0.16, top=False, bottom=True, v0=-1.06)
    sedge(P, fx0 + 0.1, fx1 - 0.05, 8.86, fz - 0.12)
    # 아래벽: 문 | 이름판 기둥 | 창 여섯 | 기둥 | 창 셋
    wz = 9.5
    brick(P, fx0, fx1, -1.42, -1.06, 8.9, wz, top=False)
    cube(P, fx0, fx1, -1.58, -1.42, 8.9, wz, "CW_soldier", 0.72, 0.16, top=False, bottom=True, v0=-1.58)
    for a, b in ((9.0, 10.6), (15.85, 16.85)):
        brick(P, a, b, GY - 0.5, -1.58, 8.9, wz, top=False)
    for a, b, n in ((10.6, 15.85, 7), (16.85, fx1, 3)):
        brick(P, a, b, GY - 0.5, -3.35, 8.9, wz, top="CW_granite")
        glazing(P, a, b, -3.35, -1.58, wz - 0.18, n)
    # 이름판
    quad(P, 9.35, -2.36, 10.25, -1.98, wz + 0.03, "CW_sign", [(0.01, 0.01), (0.99, 0.01), (0.99, 0.49), (0.01, 0.49)])
    cube(P, 9.33, 10.27, -2.38, -1.96, wz, wz + 0.028, "CW_dark", top="CW_dark")
    # 움푹 들어간 현관: 왼쪽 벽 아래는 검은 돌, 자동문
    dz = 8.2
    brick(P, fx0, fx0 + 0.05, -2.85, -1.42, dz, wz + 0.4, sides="e", top=False)
    cube(P, fx0, fx0 + 0.06, GY - 0.3, -2.85, dz, wz + 0.4, "CW_carpet", sides="e")
    brick(P, 8.95, 9.0, GY - 0.3, -1.42, dz, wz, sides="w", top=False)
    brick(P, 8.1, 9.0, GY - 0.3, -1.42, dz - 0.1, dz, sides="s", top=False)
    P.face([(fx0, -1.44, dz), (9.0, -1.44, dz), (9.0, -1.44, wz), (fx0, -1.44, wz)], "CW_plaster", [(0, 0), (1.5, 0), (1.5, 0.6), (0, 0.6)])
    glazing(P, fx0 + 0.05, 8.1, -1.95, -1.44, dz, 3, (0.27, 0.5, 0.23))
    glazing(P, fx0 + 0.05, 8.1, GY, -1.95, dz, 4, (0.27, 0.22, 0.32, 0.19))
    P.faceup([(fx0, GY + 0.005, dz), (9.0, GY + 0.005, dz), (9.0, GY + 0.005, wz + 0.6), (fx0, GY + 0.005, wz + 0.6)], "CW_slab", [(0, 0), (3.6, 0), (3.6, 2), (0, 2)])
    # 왼쪽 옹벽 (앞으로 나오며 낮아짐) · 오른쪽 계단 난간벽
    for a, b, t in ((9.4, 11.4, -1.35), (11.4, 13.2, -1.9), (13.2, 15.0, -2.5)):
        brick(P, 4.95, fx0, GY - 1.5, t, a, b, sides="nsew", top=False)
        cube(P, 4.9, fx0 + 0.05, t, t + 0.07, a - 0.03, b + 0.03, "CW_granite", bottom=True)
    brick(P, -0.6, 5.4, -6, 0.0, 8.5, 8.9, top="CW_granite")
    for i, (a, b, t) in enumerate(((8.7, 13.6, 0.32), (13.6, 14.8, -0.45), (14.8, 16.0, -1.2), (16.0, 17.2, -1.95), (17.2, 18.4, -2.7))):
        brick(P, 18.72, 19.06, GY - 2, t, a, b, top=False)
        cube(P, 18.68, 19.1, t, t + 0.07, a - (0.03 if i else 0), b + 0.03, "CW_granite", bottom=True)
    n = 25
    for k in range(n):  # 화강석 계단
        y = -0.02 - (k + 1) * 0.152
        cube(P, 19.06, 21.0, y - 0.35, y + 0.152 - 0.002, 9.2 + k * 0.38, 9.2 + (k + 1) * 0.38, "CW_granite", sides="se")
    P.faceup([(18.6, -0.01, 8.4), (21.2, -0.01, 8.4), (21.2, -0.01, 9.22), (18.6, -0.01, 9.22)], "CW_slab", [(0, 0), (2.6, 0), (2.6, 0.8), (0, 0.8)])
    rubble(P, [(21.0, 9.0), (21.0, 18.6)], lambda t: -6.0, lambda t: 0.75 - 3.4 * t, 0.5)
    # 화분: 창 앞 화단 턱, 오른쪽 두 단
    cube(P, 9.2, 17.0, GY - 0.4, -3.62, 12.75, 12.98, "CW_granite")
    P.faceup([(9.2, -3.68, 11.8), (17.0, -3.68, 11.8), (17.0, -3.68, 12.8), (9.2, -3.68, 12.8)], "CW_dark", [(0, 0), (4, 0), (4, 0.5), (0, 0.5)])
    cube(P, 16.7, 18.72, GY - 0.4, -3.4, 12.6, 14.9, "CW_granite")
    cube(P, 17.4, 18.72, -3.4, -2.75, 9.9, 14.2, "CW_granite", top="CW_dark")
    # 전봇대
    rod(P, (20.6, -5, 19.2), (20.4, 5.6, 19.1), 0.17, 10, "CW_dark", "CW_dark", r2=0.12)
    bar(P, (19.7, 5.0, 19.1), (21.1, 5.0, 19.1), 0.08, 0.08, "CW_alu")
    # 마당 둘레 돌 옹벽 (허튼층)
    rubble(P, [(24.2, 8.8), (24.2, -9.9)], lambda t: -7.0, lambda t: 1.3, 0.45, W_=True)
    rubble(P, [(-0.6, 8.9), (-9.0, 8.9), (-16.4, 7.6)], lambda t: -7.0, lambda t: 0.12, 0.4)
    rubble(P, [(-16.4, 7.6), (-16.4, 0.4)], lambda t: -5.0, lambda t: 0.12, 0.4)
    # 연못: 화강석 갓돌
    for a, b, c, d in ((-15.4, -9.0, 1.02, 1.3), (-15.4, -9.0, -5.75, -5.47), (-15.4, -15.12, -0.35, 1.02), (-15.4, -15.12, -5.47, -4.05), (-9.28, -9.0, 0.15, 1.02), (-9.28, -9.0, -5.47, -4.55)):
        cube(P, a, b, -0.3, 0.3, c, d, "CW_granite")
    P.faceup([(-15.2, -0.32, -5.6), (-9.1, -0.32, -5.6), (-9.1, -0.32, 1.2), (-15.2, -0.32, 1.2)], "CW_rub", [(0, 0), (3, 0), (3, 3), (0, 3)])
    # 마당 등
    for x, z in ((-6.6, -4.9), (-1.6, 7.6), (12.6, 7.6), (22.6, 6.8)):
        rod(P, (x, 0, z), (x, 0.85, z), 0.05, 8, "CW_dark", "CW_dark")
        cube(P, x - 0.09, x + 0.09, 0.85, 1.06, z - 0.09, z + 0.09, "CW_lamp", top="CW_dark")
    P.finish()
    W2 = Part("PondWater")
    W2.faceup([(-15.15, 0.12, -5.5), (-9.2, 0.12, -5.5), (-9.2, 0.12, 1.05), (-15.15, 0.12, 1.05)], "CW_water", [(0, 0), (1, 0), (1, 1), (0, 1)])
    W2.finish()


def glazing(P, x0, x1, y0, y1, z, n, ws=None):
    """알루미늄 창틀 + 유리"""
    ws = ws or [1 / n] * n
    x = x0
    for i, w in enumerate(ws):
        a, b = x, x + (x1 - x0) * w
        quad(P, a, y0, b, y1, z, "CW_glass", s=1)
        stick(P, a + 0.025, y0, a + 0.025, y1, 0.05, z - 0.03, z + 0.05, "CW_alu")
        stick(P, b - 0.025, y0, b - 0.025, y1, 0.05, z - 0.03, z + 0.05, "CW_alu")
        x = b
    for y in (y0 + 0.03, y1 - 0.03):
        stick(P, x0, y, x1, y, 0.06, z - 0.03, z + 0.055, "CW_alu")


def rubble(P, line, lo, hi, th, W_=False):
    """허튼층 돌 옹벽: 앞면(+왼쪽 = 가는 쪽 오른쪽) + 갓돌"""
    tot = sum(math.dist(a, b) for a, b in zip(line, line[1:]))
    s = 0.0
    for a, b in zip(line, line[1:]):
        d = math.dist(a, b)
        n = max(1, round(d / 2.5))
        nx, nz = -(b[1] - a[1]) / d, (b[0] - a[0]) / d
        for k in range(n):
            t0, t1 = (s + d * k / n) / tot, (s + d * (k + 1) / n) / tot
            p, q = [(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f) for f in (k / n, (k + 1) / n)]
            for sg in (1, -1):
                A, B = [(m[0] + nx * th / 2 * sg, m[1] + nz * th / 2 * sg) for m in (p, q)]
                if sg < 0:
                    A, B, ta, tb = B, A, t1, t0
                else:
                    ta, tb = t0, t1
                f = [(A[0], lo(ta), A[1]), (B[0], lo(tb), B[1]), (B[0], hi(tb), B[1]), (A[0], hi(ta), A[1])]
                P.face(f if False else f[::-1], "CW_rub", [(tb * tot / 2.4, lo(tb) / 2.4), (ta * tot / 2.4, lo(ta) / 2.4), (ta * tot / 2.4, hi(ta) / 2.4), (tb * tot / 2.4, hi(tb) / 2.4)][::-1][2:] + [(tb * tot / 2.4, lo(tb) / 2.4), (ta * tot / 2.4, lo(ta) / 2.4)][::1] if False else [(ta * tot / 2.4, hi(ta) / 2.4), (tb * tot / 2.4, hi(tb) / 2.4), (tb * tot / 2.4, lo(tb) / 2.4), (ta * tot / 2.4, lo(ta) / 2.4)])
            P.faceup([(p[0] + nx * th / 2, hi(t0), p[1] + nz * th / 2), (q[0] + nx * th / 2, hi(t1), q[1] + nz * th / 2), (q[0] - nx * th / 2, hi(t1), q[1] - nz * th / 2), (p[0] - nx * th / 2, hi(t0), p[1] - nz * th / 2)], "CW_rub", [(t0 * tot / 2.4, 0), (t1 * tot / 2.4, 0), (t1 * tot / 2.4, 0.2), (t0 * tot / 2.4, 0.2)])
        s += d


def sedge(P, x0, x1, z0, z1):
    """턱 위 풀 (맥문동): 뾰족한 잎 다발"""
    n = int((x1 - x0) / 0.13)
    for i in range(n):
        for j in range(4):
            x, z = x0 + (x1 - x0) * (i + R(i * 3 + j)) / n, z0 + (z1 - z0) * (j + R(i + j * 7)) / 4
            h, a = 0.12 + 0.12 * R(i * 5 + j * 11), R(i * 9 + j) * 6.283
            dx, dz = math.cos(a) * 0.085, math.sin(a) * 0.085
            P.face2([(x - dx, 0.0, z - dz), (x + dx, 0.0, z + dz), (x + dx * 1.4 + dz * 0.6, h, z + dz * 1.4 - dx * 0.6), (x - dx * 1.4 + dz * 0.6, h * 0.94, z - dz * 1.4 - dx * 0.6)], "CW_sedge", [(0, 0), (1, 0), (1, 1), (0, 1)])


# ───────────────────────── 지하 열람실 안 ─────────────────────────

def room():
    P = Part("Room")
    x0, x1, z0, z1, y0, y1 = 5.45, 18.7, 1.6, 9.0, GY, -1.46
    P.faceup([(x0, y0, z0), (x1, y0, z0), (x1, y0, 9.3), (x0, y0, 9.3)], "CW_carpet", [(0, 0), (5, 0), (5, 3), (0, 3)])
    P.face([(x0, y1, z0), (x1, y1, z0), (x1, y1, 9.3), (x0, y1, 9.3)], "CW_plaster", [(0, 0), (5, 0), (5, 3), (0, 3)])
    P.face([(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0)], "CW_books", [(0, 0), (4, 0), (4, 1), (0, 1)])
    P.face([(x1, y0, z0), (x1, y0, 9.3), (x1, y1, 9.3), (x1, y1, z0)], "CW_books", [(0, 0), (2.2, 0), (2.2, 1), (0, 1)])
    P.face([(x0, y0, 9.3), (x0, y0, z0), (x0, y1, z0), (x0, y1, 9.3)], "CW_books", [(0, 0), (2.2, 0), (2.2, 1), (0, 1)])
    for i in range(6):
        for j in range(3):
            x, z = x0 + 1.2 + i * 2.15, z0 + 1.4 + j * 2.3
            P.face([(x - 0.3, y1 - 0.01, z - 0.3), (x + 0.3, y1 - 0.01, z - 0.3), (x + 0.3, y1 - 0.01, z + 0.3), (x - 0.3, y1 - 0.01, z + 0.3)], "CW_lamp")
    for x in (8.9, 14.4):  # 흰 기둥 + 둥근 빛
        rod(P, (x, y0, 5.2), (x, y1, 5.2), 0.26, 14, "CW_plaster", None)
        P.face([(x + math.cos(a * math.pi / 10) * 0.9, y1 - 0.05, 5.2 + math.sin(a * math.pi / 10) * 0.9) for a in range(20)], "CW_lamp")
    for i in range(4):  # 책상과 걸상
        x = 10.9 + i * 1.75 + (0.6 if i > 2 else 0)
        for z in (7.9, 5.9):
            cube(P, x - 0.6, x + 0.6, y0 + 0.7, y0 + 0.74, z - 0.4, z + 0.4, "CW_orange", bottom=True)
            for a, b in ((-0.52, -0.32), (0.52, -0.32), (-0.52, 0.32), (0.52, 0.32)):
                cube(P, x + a - 0.025, x + a + 0.025, y0, y0 + 0.7, z + b - 0.025, z + b + 0.025, "CW_orange", top=False)
            for a, s in ((-0.3, 1), (0.3, 1), (-0.3, -1), (0.3, -1)):
                cx, cz = x + a, z + s * 0.72
                cube(P, cx - 0.2, cx + 0.2, y0 + 0.42, y0 + 0.46, cz - 0.2, cz + 0.2, W, bottom=True)
                for u in (-0.17, 0.17):
                    for v in (-0.17, 0.17):
                        cube(P, cx + u - 0.015, cx + u + 0.015, y0, y0 + (0.8 if v * s > 0 else 0.42), cz + v - 0.015, cz + v + 0.015, W, top=False)
                cube(P, cx - 0.19, cx + 0.19, y0 + 0.62, y0 + 0.82, cz + s * 0.16, cz + s * 0.19, W)
    P.finish()


# ───────────────────────── 계단 폭포 ─────────────────────────

def rock(P, x, y, z, w, h, d, seed, ry=0.0, n=4, mat="CW_rock", rough=0.16):
    """모난 바윗덩이: 둥글린 상자를 자잘하게 일그러뜨림"""
    def nz(a, b, c, k):
        return (R(math.floor(a * 1.7 + 50) * 3.1 + math.floor(b * 1.7 + 50) * 7.7 + math.floor(c * 1.7 + 50) * 13.3 + seed * 5.1 + k) - 0.5)

    def f(a, b, c):
        # 상자(-1..1) → 모서리를 둥글린 덩이
        q = 0.62
        l = (abs(a) ** 6 + abs(b) ** 6 + abs(c) ** 6) ** (1 / 6) or 1
        s = (abs(a) ** 2 + abs(b) ** 2 + abs(c) ** 2) ** 0.5
        k = q + (1 - q) * l / s * 1.25
        a, b, c = a * k, b * k, c * k
        e = rough * (math.sin(a * 2.7 + seed) * math.cos(b * 3.1 + seed * 2) + math.sin(c * 3.3 + seed * 3 + a) * 0.8 + math.sin(b * 6 + seed + c * 5) * 0.35)
        return (a * w / 2 * (1 + e), b * h / 2 * (1 + e * 0.7), c * d / 2 * (1 + e))

    P.push(ry, x, y, z)
    for ax in range(3):
        for sg in (1, -1):
            def Q(i, j, ax=ax, sg=sg):
                u, v = -1 + 2 * i / n, -1 + 2 * j / n
                p = [0, 0, 0]
                p[ax], p[(ax + 1) % 3], p[(ax + 2) % 3] = sg, u, v
                return f(*p)
            P.grid(n, n, Q, lambda i, j: (i / n * 0.5 + R(seed) , j / n * 0.5), mat, lambda nn, p, ax=ax, sg=sg: nn[ax] * sg > 0)
    P.pop()


STEPS = 10
SX0, SX1 = -15.35, -18.3


def fall():
    P = Part("Fall")
    W2 = Part("FallWater")
    zc = -2.2
    prof = [(SX0 + 0.55, 0.1)]
    for k in range(STEPS):
        t = k / (STEPS - 1)
        x = SX0 + (SX1 - SX0) * k / STEPS
        y = 0.12 + 2.3 * (k + 1) / STEPS
        hw = 1.62 - 0.52 * t
        n = 5 if k % 2 else 4
        for i in range(n):  # 디딤 바위들
            w = 2 * hw / n
            zz = zc - hw + w * (i + 0.5) + 0.06 * (R(k * 7 + i) - 0.5)
            h = 0.52
            rock(P, x - 0.26 + 0.1 * (R(k * 3 + i * 5) - 0.5), y - h / 2 + 0.05 * (R(k + i * 9) - 0.5), zz, 0.78, h, w * 1.14, k * 17 + i * 3 + 1, 0.12 * (R(k * 11 + i) - 0.5), 3, rough=0.1)
        for s in (-1, 1):  # 양옆 큰 바위
            for m in range(2):
                q = 0.5 + 0.28 * R(k * 13 + m * 5 + s)
                rock(P, x - 0.2 - 0.2 * m, y + 0.02 + 0.13 * m - 0.1, zc + s * (hw + 0.3 + 0.5 * m), q * 1.15, q * 1.1 + 0.3, q, k * 31 + m * 7 + s + 40, R(k + m) * 1.5, 4, rough=0.15)
        prof += [(x + 0.17, y + 0.045), (x - 0.12, y + 0.05)]
    prof.append((SX1 - 0.5, prof[-1][1] + 0.01))
    # 물막: 계단을 타고 흐르는 띠 (u = 가로 미터, v = 흘러내린 길이)
    d = [0.0]
    for a, b in zip(prof, prof[1:]):
        d.append(d[-1] + math.dist(a, b))
    m, n = len(prof) - 1, 16

    def Q(i, j):
        x, y = prof[j]
        t = max(0.0, min(1.0, (SX0 - x) / (SX0 - SX1)))
        hw = (1.5 - 0.5 * t) * (0.97 + 0.05 * math.sin(j * 1.7))
        u = -1 + 2 * i / n
        z = zc + u * hw
        return (x + 0.05 * math.sin(z * 9 + j * 2.1) + 0.03 * math.sin(z * 23 + j), y + 0.018 * math.sin(z * 13 + j * 4), z)

    W2.grid(n, m, Q, lambda i, j: (3.0 * i / n, d[j]), "CW_fall", lambda nn, p: nn[0] + nn[1] > 0)
    # 폭포 머리 갓돌·둘레 바위
    for i in range(7):
        rock(P, SX1 - 0.75 + 0.1 * R(i), 2.45, zc - 1.6 + i * 0.53, 0.8, 0.5, 0.62, 300 + i, R(i) * 0.6, 4)
    for i, (x, z, s) in enumerate(((-15.5, 0.2, 0.9), (-15.7, -4.7, 1.0), (-16.4, 0.75, 1.1), (-16.6, -5.2, 1.2), (-17.5, 0.5, 1.0), (-17.8, -4.9, 1.1), (-15.0, 0.0, 0.5), (-14.9, -4.3, 0.55))):
        rock(P, x, 0.1 + 0.18 * s + (0.5 if x < -16 else 0) + (0.5 if x < -17 else 0), z, s * 1.2, s * 0.9, s, 400 + i * 9, i * 1.3, 4)
    P.finish()
    W2.finish()


def main():
    hall()
    link()
    pavilion()
    site()
    room()
    fall()
    tr.tiles(Part)
    export(OUT)
    hg.pack(OUT)


main()
