"""
국립현대미술관 서울관 (종로구 삼청로 30) — 블렌더(bpy)로 지어 public/models/mmca-seoul.glb 로 내보냄.

옛 기무사 벽돌 본관, 테라코타 타일을 붙인 새 건물들(작업동·교육동·도서관), 반투명 유리 상자, 종친부 경근당·옥첩당 한옥과 여섯 마당.
치수: 건축가 도면(배치·입면·단면)의 비율을 OSM 건물 윤곽에 맞춤(어긋남 1m 안팎). 높이는 입면·단면에서,
한옥은 기둥 칸수(경근당 7칸, 옥첩당 5칸)와 바닥 넓이(63.45평·32.84평)에서. 사진은 재는 데만 쓰고 재질로 쓰지 않음.
좌표: 벽돌 본관 북서쪽 모서리 = 원점, x = 동(건물 축), z = 남, y 0 = 삼청로 쪽 앞마당. 종친부 마당은 4.2m 위.
노드: Brick·New(아랫마당 건물), UNew·UHan(윗마당에 선 것, y 0 = 윗마당), G*(땅·옹벽 — 지도에서는 높이를 눌러 씀), Things·UThings(소품),
      Tile*(기와 한 장)·Terra(테라코타 타일 한 장). three.js 쪽은 map/mmcaSeoul.ts, 타일 벽 값은 src/data/mmcaSeoul.json.
  python3 scripts/blender/mmca_seoul.py
"""
import json
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import hanok_gen as hg  # noqa: E402
import tiled_roof as tr  # noqa: E402
from hanok_kit import Part, down_f, export, up_f  # noqa: E402
from tiled_roof import Eave, Field, add, bar, cross, dot, lerp, mul, norm, ridge, rod, sub  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "../../public/models/mmca-seoul.glb")
SP = json.load(open(os.path.join(HERE, "../../src/data/mmcaSeoul.json"), encoding="utf8"))
UP = SP["up"]
G9 = (0.6, 0.6, 0.6)
NAMES = """MS_brick MS_brickD MS_band MS_stone MS_steel MS_win MS_white MS_sign MS_terra MS_zinc MS_glass MS_fog MS_milk MS_blind MS_lit MS_dark MS_frame MS_metal MS_roof
MS_sky MS_conc MS_rubble MS_banner MS_pylon MS_wood MS_pave MS_paveD MS_paveT MS_madang MS_lawn MS_masato MS_slab MS_step MS_jang MS_jeon MS_beamP MS_yellow MS_ashlar MS_court MS_rail
MS_col MS_colS MS_red MS_redP MS_green MS_beam MS_ikgong MS_fly MS_flyEnd MS_salmon MS_lat MS_door MS_paper MS_lime MS_board MS_soffit MS_black MS_plant MS_bark MS_rope
CW_wood CW_woodEnd CW_soffit CW_ridge CW_mortar CW_mak CW_tile""".split()
tr.mats({n: G9 for n in NAMES})
R = hg._rand


# ───────────────────────── 작은 도구 (무늬 좌표 = 미터 / s) ─────────────────────────

def quad(P, x0, y0, x1, y1, z, mat, s=1.0, uv=None, back=False):
    q = [(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)]
    sx, sy = s if isinstance(s, tuple) else (s, s)
    uv = uv or [(x0 / sx, y0 / sy), (x1 / sx, y0 / sy), (x1 / sx, y1 / sy), (x0 / sx, y1 / sy)]
    P.face(q[::-1] if back else q, mat, uv[::-1] if back else uv)


def cube(P, x0, x1, y0, y1, z0, z1, mat, s=1.0, top=None, bottom=False, sides="nsew"):
    sx, sy = s if isinstance(s, tuple) else (s, s)
    X0, X1, Y0, Y1, Z0, Z1 = x0 / sx, x1 / sx, y0 / sy, y1 / sy, z0 / sx, z1 / sx
    if "s" in sides:
        P.face([(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)], mat, [(X0, Y0), (X1, Y0), (X1, Y1), (X0, Y1)])
    if "n" in sides:
        P.face([(x1, y0, z0), (x0, y0, z0), (x0, y1, z0), (x1, y1, z0)], mat, [(-X1, Y0), (-X0, Y0), (-X0, Y1), (-X1, Y1)])
    if "e" in sides:
        P.face([(x1, y0, z1), (x1, y0, z0), (x1, y1, z0), (x1, y1, z1)], mat, [(-Z1, Y0), (-Z0, Y0), (-Z0, Y1), (-Z1, Y1)])
    if "w" in sides:
        P.face([(x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0)], mat, [(Z0, Y0), (Z1, Y0), (Z1, Y1), (Z0, Y1)])
    if top is not False:
        P.face([(x0, y1, z1), (x1, y1, z1), (x1, y1, z0), (x0, y1, z0)], top or mat, [(X0, -Z1), (X1, -Z1), (X1, -Z0), (X0, -Z0)])
    if bottom:
        P.face([(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)], mat, [(X0, Z0), (X1, Z0), (X1, Z1), (X0, Z1)])


def strip(P, x0, y0, x1, y1, z0, z1, mat, vert=True):
    """벽에 붙은 살: 앞면 + 두 옆면"""
    quad(P, x0, y0, x1, y1, z1, mat)
    if vert:
        P.face([(x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0)], mat)
        P.face([(x1, y0, z1), (x1, y0, z0), (x1, y1, z0), (x1, y1, z1)], mat)
    else:
        P.face([(x0, y1, z1), (x1, y1, z1), (x1, y1, z0), (x0, y1, z0)], mat)
        P.face([(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)], mat)


class Wall:
    """벽면 좌표로: x = 왼쪽에서 잰 거리, y = 위, z = 바깥. a·b = 밖에서 볼 때 왼·오른쪽 끝"""

    def __init__(self, P, a, b, y=0.0):
        self.P, self.w = P, math.hypot(b[0] - a[0], b[1] - a[1])
        self.args = (math.atan2(-(b[1] - a[1]), b[0] - a[0]), a[0], y, a[1])

    def __enter__(self):
        self.P.push(*self.args)
        return self.w

    def __exit__(self, *_):
        self.P.pop()


def pieces(w, y0, y1, holes):
    """구멍 뚫린 벽 → 네모 조각들 (세로로 이어 붙여 조각 수를 줄임)"""
    xs = sorted({0.0, w, *(max(0.0, min(w, h[k])) for h in holes for k in (0, 1))})
    out = []
    for a, b in zip(xs, xs[1:]):
        if b - a < 1e-4:
            continue
        cuts = sorted((max(y0, h[2]), min(y1, h[3])) for h in holes if h[0] < b - 1e-4 and h[1] > a + 1e-4)
        y = y0
        for c0, c1 in cuts:
            if c0 > y + 1e-4:
                out.append((a, b, y, c0))
            y = max(y, c1)
        if y < y1 - 1e-4:
            out.append((a, b, y, y1))
    return out


def holed(P, w, y0, y1, holes, mat, s=1.0, depth=0.0, jamb=None, z=0.0):
    for a, b, c, d in pieces(w, y0, y1, holes):
        quad(P, a, c, b, d, z, mat, s)
    if depth:
        sx, sy = s if isinstance(s, tuple) else (s, s)
        for x0, x1, h0, h1 in holes:
            q, m = z - depth, jamb or mat
            U = lambda a, b: (a / sx, b / sy)  # noqa: E731
            P.face([(x0, h0, z), (x0, h0, q), (x0, h1, q), (x0, h1, z)][::-1], m, [U(0, h0), U(depth, h0), U(depth, h1), U(0, h1)][::-1])
            P.face([(x1, h0, q), (x1, h0, z), (x1, h1, z), (x1, h1, q)][::-1], m, [U(0, h0), U(depth, h0), U(depth, h1), U(0, h1)][::-1])
            P.face([(x0, h0, z), (x1, h0, z), (x1, h0, q), (x0, h0, q)], m, [U(x0, 0), U(x1, 0), U(x1, depth), U(x0, depth)])
            P.face([(x0, h1, q), (x1, h1, q), (x1, h1, z), (x0, h1, z)], m, [U(x0, 0), U(x1, 0), U(x1, depth), U(x0, depth)])


def curtain(P, x0, x1, ys, n, z, glass, frame="MS_frame", fw=0.06, fd=0.09, seed=1, kinds=None):
    """유리 벽: 세로 n칸, 가로 띠 ys. 칸마다 무늬 자리를 달리해 유리 빛깔이 조금씩 다름"""
    for j, (y0, y1) in enumerate(zip(ys, ys[1:])):
        m = kinds[j] if kinds else glass
        for i in range(n):
            a, b = x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n
            u = math.floor(R(seed * 31 + i * 7 + j * 3) * 8) / 8
            quad(P, a, y0, b, y1, z, m, uv=[(u + 0.004, 0.01), (u + 0.121, 0.01), (u + 0.121, 0.99), (u + 0.004, 0.99)])
    for i in range(n + 1):
        x = x0 + (x1 - x0) * i / n
        strip(P, x - fw / 2, ys[0], x + fw / 2, ys[-1], z, z + fd, frame)
    for y in ys:
        strip(P, x0, y - fw / 2, x1, y + fw / 2, z, z + fd * 0.8, frame, False)


def slab_roof(P, x0, x1, z0, z1, y, mat="MS_roof", parapet=0.4, t=0.3, edge="MS_metal", rail=False):
    """평지붕 + 파라펫 안쪽 + 윗선 (y = 지붕 바닥)"""
    P.faceup([(x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1)], mat, [(x0 / 3, z0 / 3), (x1 / 3, z0 / 3), (x1 / 3, z1 / 3), (x0 / 3, z1 / 3)])
    if parapet:
        Y = y + parapet
        for a, b, c, d in ((x0, x1, z0, z0 + t), (x0, x1, z1 - t, z1), (x0, x0 + t, z0 + t, z1 - t), (x1 - t, x1, z0 + t, z1 - t)):
            cube(P, a, b, y, Y, c, d, "MS_conc", top=edge, sides="nsew")
    if rail:
        railing(P, [(x0 + 0.5, z0 + 0.5), (x1 - 0.5, z0 + 0.5), (x1 - 0.5, z1 - 0.5), (x0 + 0.5, z1 - 0.5), (x0 + 0.5, z0 + 0.5)], y + parapet - 0.1, 1.0, 2.0)


def railing(P, pts, y, h=1.0, gap=1.6, mat="MS_rail", r=0.022):
    for (x0, z0), (x1, z1) in zip(pts, pts[1:]):
        L = math.hypot(x1 - x0, z1 - z0)
        n = max(1, round(L / gap))
        y0 = y if not callable(y) else None
        Y = (lambda x, z: y0) if y0 is not None else y
        for i in range(n + 1):
            x, z = x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n
            bar(P, (x, Y(x, z), z), (x, Y(x, z) + h, z), r * 2, r * 2, mat, ends=False)
        for k in (0.5, 1.0):
            for i in range(n if callable(y) else 1):
                m = n if callable(y) else 1
                a, b = (x0 + (x1 - x0) * i / m, z0 + (z1 - z0) * i / m), (x0 + (x1 - x0) * (i + 1) / m, z0 + (z1 - z0) * (i + 1) / m)
                bar(P, (a[0], Y(*a) + h * k, a[1]), (b[0], Y(*b) + h * k, b[1]), r * 1.8, r * 1.8, mat, ends=False)


def unit(P, x, y, z, w, h, d, mat="MS_metal"):
    """옥상 설비"""
    cube(P, x - w / 2, x + w / 2, y + 0.15, y + h, z - d / 2, z + d / 2, mat, 1.5)
    n = max(2, round(w / 0.25))
    for i in range(n):
        a = x - w / 2 + w * (i + 0.3) / n
        cube(P, a, a + w / n * 0.4, y + 0.3, y + h - 0.15, z + d / 2, z + d / 2 + 0.03, "MS_dark", top=False)


# ───────────────────────── 테라코타 벽 (뒤판. 타일은 three.js 가 한 장씩) ─────────────────────────

def terra(P, id_, depth=0.4):
    w = next(k for k in SP["walls"] if k["id"] == id_)
    with Wall(P, w["a"], w["b"]) as L:
        holed(P, L, w["y"][0], w["y"][1], w.get("hole", []), "MS_terra", tuple(q * 8 for q in SP["tile"]))
        for x0, x1, y0, y1 in w.get("hole", []):
            if x1 - x0 > 7 or y0 <= 0.01:
                continue
            for a, b in (((x0, x0), (y0, y1)), ((x1, x1), (y0, y1))):
                s = 1 if a[0] == x0 else -1
                q = [(a[0], y0, 0.08), (a[0], y0, -depth), (a[0], y1, -depth), (a[0], y1, 0.08)]
                P.face(q[::-1] if s < 0 else q, "MS_frame")
            P.face([(x0, y0, 0.08), (x1, y0, 0.08), (x1, y0, -depth), (x0, y0, -depth)], "MS_frame")
            P.face([(x0, y1, -depth), (x1, y1, -depth), (x1, y1, 0.08), (x0, y1, 0.08)], "MS_frame")
        # 벽 꼭대기 얇은 금속 두겁
        cube(P, 0, L, w["y"][1], w["y"][1] + 0.05, -0.32, 0.09, "MS_metal", bottom=True)
    return w


def panes(P, id_, k, cols=1, rows=1, glass="MS_blind", z=-0.32):
    """테라코타 벽 구멍에 끼운 창"""
    w = next(q for q in SP["walls"] if q["id"] == id_)
    x0, x1, y0, y1 = w["hole"][k]
    with Wall(P, w["a"], w["b"]):
        curtain(P, x0, x1, [y0 + (y1 - y0) * j / rows for j in range(rows + 1)], cols, z, glass, seed=k + len(id_))


# ───────────────────────── 1. 옛 기무사 벽돌 본관 ─────────────────────────

BR = (1.7, 0.68)
LV = ((0.5, 2.8), (4.45, 6.85), (8.4, 10.8))


def steelwin(P, x0, x1, y0, y1, n=None, m=5, seed=0, d=0.2):
    """잘게 나뉜 철창: 바깥 틀, 굵은 선틀(두세 칸마다), 가는 살"""
    n = n or max(3, round((x1 - x0) / 0.52))
    u = R(seed * 13 + 5) * 0.6
    quad(P, x0, y0, x1, y1, -d, "MS_win", uv=[(u, 0), (u + (x1 - x0) / 10, 0), (u + (x1 - x0) / 10, 1), (u, 1)])
    f = 0.07
    for a, b in ((x0, x0 + f), (x1 - f, x1)):
        strip(P, a, y0, b, y1, -d, -d + 0.07, "MS_steel")
    for a, b in ((y0, y0 + f), (y1 - f, y1)):
        strip(P, x0, a, x1, b, -d, -d + 0.07, "MS_steel", False)
    big = max(2, round(n / 3))
    for i in range(1, n):
        x = x0 + (x1 - x0) * i / n
        g = 0.03 if i % big == 0 else 0.014
        strip(P, x - g, y0, x + g, y1, -d, -d + (0.06 if g > 0.02 else 0.035), "MS_steel")
    for j in range(1, m):
        y = y0 + (y1 - y0) * j / m
        g = 0.026 if j == m - 1 else 0.014
        strip(P, x0, y - g, x1, y + g, -d, -d + (0.055 if g > 0.02 else 0.035), "MS_steel", False)
    if seed % 5 == 2:  # 밖으로 밀어 연 창 한 짝
        a, b = x0 + (x1 - x0) * big / n, x0 + (x1 - x0) * min(n, 2 * big) / n
        h = (y1 - y0) * 0.36
        P.face2([(a, y0 + h, -d + 0.05), (a, y0 + 0.05, -d + 0.42), (b, y0 + 0.05, -d + 0.42), (b, y0 + h, -d + 0.05)], "MS_win", [(u, 0.4), (u, 0), (u + 0.1, 0), (u + 0.1, 0.4)])
        for x in (a, b, (a + b) / 2):
            bar(P, (x, y0 + h, -d + 0.05), (x, y0 + 0.05, -d + 0.42), 0.04, 0.04, "MS_steel", ends=False)
        bar(P, (a, y0 + 0.05, -d + 0.42), (b, y0 + 0.05, -d + 0.42), 0.04, 0.04, "MS_steel", ends=False)


def brick_face(P, w, top, wins, seed, bands=True, skip=()):
    """벽돌 면 하나: wins = [(x0, x1), …] 를 세 층에. 창 위아래로 흰 띠"""
    holes = []
    for k, (y0, y1) in enumerate(LV):
        for a, b in wins:
            if (k, round(a, 1)) not in skip:
                holes.append((a, b, y0, y1))
    low = [h for h in holes]
    holed(P, w, -0.3, 11.35, low, "MS_brick", BR, 0.2)
    quad(P, 0, 11.35, w, top, 0, "MS_brickD", BR)
    cube(P, -0.05, w + 0.05, top, top + 0.1, -0.34, 0.06, "MS_stone", bottom=True)
    for i, (a, b, y0, y1) in enumerate(holes):
        steelwin(P, a, b, y0, y1, seed=seed * 7 + i)
    if bands:
        for y0, y1 in LV:
            for y in (y0 - 0.17, y1 + 0.01):
                if y > 0:
                    cube(P, 0, w, y, y + 0.16, 0, 0.09, "MS_band", bottom=True, sides="sew")


def brick():
    P = Part("Brick")
    T0, T1 = 12.4, 13.05
    # 서쪽 앞면: 왼쪽 날개·가운데 튀어나온 채·오른쪽 날개
    with Wall(P, (0, 4.0), (0, 34.2)) as w:
        brick_face(P, w, T0, [(1.2, 4.6), (5.9, 10.0), (11.6, 15.5), (16.9, 21.0), (22.4, 26.5), (27.6, 29.8)], 1)
    with Wall(P, (0, 60.7), (0, 86.0)) as w:
        brick_face(P, w, T0, [(4.6, 8.9), (10.1, 14.4), (15.6, 19.8), (21.1, 24.0)], 2)
    c0 = 34.2
    with Wall(P, (-1.0, c0), (-1.0, 60.7)) as w:
        W3 = [(2.25, 7.3), (8.95, 13.05), (14.45, 18.7), (20.0, 25.6)]
        doors = [(5.7, 8.45), (9.8, 13.1), (13.95, 16.85)]
        holes = [(a, b, *LV[k]) for k in (1, 2) for a, b in W3] + [(a, b, 0.6, 3.45) for a, b in doors] + [(3.0, 3.9, 1.3, 2.9), (21.6, 25.6, *LV[0])]
        holed(P, w, -0.3, 11.95, holes, "MS_brick", BR, 0.24)
        quad(P, 0, 11.95, w, T1, 0, "MS_brickD", BR)
        cube(P, -0.05, w + 0.05, T1, T1 + 0.1, -0.34, 0.06, "MS_stone", bottom=True)
        for i, h in enumerate(holes):
            if i < 8 or i > 10:
                steelwin(P, *h, seed=40 + i)
        for y0, y1 in LV[1:]:
            for y in (y0 - 0.17, y1 + 0.01):
                cube(P, -0.12, w + 0.12, y, y + 0.17, 0, 0.12, "MS_band", bottom=True, sides="sew")
        cube(P, 0, doors[0][0], 1.1, 1.24, 0, 0.05, "MS_band", bottom=True)
        for a, b in ((doors[0][1], doors[1][0]), (doors[1][1], doors[2][0]), (doors[2][1], 21.2)):
            cube(P, a, b, 1.1, 1.24, 0, 0.05, "MS_band", bottom=True)
        for k, (a, b) in enumerate(doors):  # 문 세 칸: 짙은 초록 철틀, 가운데는 큰 자동문
            quad(P, a, 0.6, b, 3.45, -0.24, "MS_glass", 4)
            for x in (a + 0.04, b - 0.04, *((a + 0.6, (a + b) / 2, b - 0.6) if k != 1 else (a + 0.75, b - 0.75))):
                strip(P, x - 0.045, 0.6, x + 0.045, 3.45, -0.24, -0.14, "MS_steel")
            for y in (0.64, 2.9 if k != 1 else 2.7, 3.41):
                strip(P, a, y - 0.05, b, y + 0.05, -0.24, -0.14, "MS_steel", False)
            if k == 1:
                for i in range(1, 7):
                    x = a + (b - a) * i / 7
                    strip(P, x - 0.015, 2.7, x + 0.015, 3.45, -0.24, -0.19, "MS_steel")
                for x in (a + 0.38, b - 0.38):
                    for y in (1.2, 1.75, 2.25):
                        strip(P, x - 0.36, y - 0.014, x + 0.36, y + 0.014, -0.24, -0.2, "MS_steel", False)
            else:
                for x in ((a + b) / 2 - 0.12, (a + b) / 2 + 0.12):
                    strip(P, x - 0.02, 1.35, x + 0.02, 2.2, -0.14, -0.08, "MS_metal")
        # 배너 꽂이처럼 선 안내판
        cube(P, 18.6, 19.5, 0.6, 1.75, 0.35, 0.75, "MS_metal")
    for z in (c0, 60.7):  # 튀어나온 채 옆면
        s = -1 if z == c0 else 1
        with Wall(P, (0, z) if s < 0 else (-1.0, z), (-1.0, z) if s < 0 else (0, z)) as w:
            quad(P, 0, -0.3, w, T1, 0, "MS_brick", BR)
            for y0, y1 in LV[1:]:
                for y in (y0 - 0.17, y1 + 0.01):
                    cube(P, 0, w, y, y + 0.17, 0, 0.12, "MS_band", bottom=True, sides="s")
    # 북·남·동
    with Wall(P, (15.1, 0), (6.3, 0)) as w:
        brick_face(P, w, T0, [(1.4, 5.4)], 3)
    with Wall(P, (0, 86.0), (15.1, 86.0)) as w:
        brick_face(P, w, T0, [(1.6, 5.0), (6.2, 9.2), (10.4, 13.6)], 4)
    with Wall(P, (15.1, 18.0), (15.1, 0)) as w:
        brick_face(P, w, T0, [(1.2, 5.3), (6.6, 10.7), (12.1, 16.2)], 5)
    with Wall(P, (15.1, 86.0), (15.1, 18.0)) as w:  # 뒤 건물 위로 보이는 윗단
        quad(P, 0, 8.4, w, T0, 0, "MS_brickD", BR)
        cube(P, 0, w, T0, T0 + 0.1, -0.34, 0.06, "MS_stone", bottom=True)
    # 북서쪽 둥근 계단탑
    x0, x1, z0, z1, top, n = -1.7, 6.3, 0.0, 4.0, 14.4, 14
    arc = [(x0 - math.sin(math.pi * k / n) * 2.0, 2.0 - math.cos(math.pi * k / n) * 2.0) for k in range(n + 1)]
    path = [(x1, z0), *arc, (x1, z1)]
    bands = ((3.2, 5.0), (7.1, 9.0), (10.7, 12.6))
    dist = 0.0
    for (ax, az), (bx, bz) in zip(path, path[1:]):
        L = math.hypot(bx - ax, bz - az)
        if L < 1e-5:
            continue
        curve = L < 1.0
        with Wall(P, (ax, az), (bx, bz)):
            hs = [(0.0, L, a, b) for a, b in bands] if curve else [(L - 3.4 if az < 1 else 0.0, L if az < 1 else 1.7, a, b) for a, b in bands]
            for a, b, c, d in pieces(L, -0.3, top, hs):
                quad(P, a, c, b, d, 0, "MS_brick", uv=[((dist + a) / BR[0], c / BR[1]), ((dist + b) / BR[0], c / BR[1]), ((dist + b) / BR[0], d / BR[1]), ((dist + a) / BR[0], d / BR[1])])
            for a, b, c, d in hs:
                quad(P, a, c, b, d, -0.1, "MS_win", uv=[(dist / 12 % 0.7, 0), (dist / 12 % 0.7 + 0.04, 0), (dist / 12 % 0.7 + 0.04, 1), (dist / 12 % 0.7, 1)])
                for x in ((a, b) if curve else [a + (b - a) * i / 5 for i in range(6)]):
                    strip(P, x - 0.02, c, x + 0.02, d, -0.1, -0.03, "MS_steel")
                for j in range(5):
                    y = c + (d - c) * j / 4
                    strip(P, a, y - 0.02, b, y + 0.02, -0.1, -0.03, "MS_steel", False)
                for y in (c - 0.15, d):
                    cube(P, a if not curve else 0, b if not curve else L, y, y + 0.15, 0, 0.08, "MS_band", bottom=True, sides="s")
            cube(P, 0, L, top, top + 0.1, -0.3, 0.05, "MS_stone", sides="ns")
        dist += L
    P.faceup([(x, top - 0.25, z) for x, z in path], "MS_roof", [(x / 3, z / 3) for x, z in path])
    with Wall(P, (x1, z1), (x1, z0)) as w:
        quad(P, 0, T0 - 0.4, w, top, 0, "MS_brick", BR)
    # 지붕
    for a, b, z0, z1, y in ((0.0, 15.1, 4.0, 34.2, T0 - 0.45), (-1.0, 15.1, 34.2, 60.7, T1 - 0.45), (0.0, 15.1, 60.7, 86.0, T0 - 0.45), (6.3, 15.1, 0.0, 4.0, T0 - 0.45)):
        P.faceup([(a, y, z0), (b, y, z0), (b, y, z1), (a, y, z1)], "MS_roof", [(a / 3, z0 / 3), (b / 3, z0 / 3), (b / 3, z1 / 3), (a / 3, z1 / 3)])
    for a, b, c, d, y in ((0.0, 0.32, 4.0, 34.2, T0), (0.0, 0.32, 60.7, 86.0, T0), (-1.0, -0.68, 34.2, 60.7, T1), (14.78, 15.1, 0.0, 86.0, T0), (0.0, 15.1, 85.68, 86.0, T0), (6.3, 15.1, 0.0, 0.32, T0)):
        cube(P, a, b, y - 0.5, y, c, d, "MS_brickD", BR, top=False)
    for z in (34.2, 60.7):
        cube(P, -0.7, 14.8, T0 - 0.5, T1, z - 0.15, z + 0.15, "MS_brickD", BR, top="MS_stone")
    # 옥탑
    cube(P, 9.0, 14.9, 12.0, 16.1, 55.0, 60.7, "MS_brick", BR, top="MS_roof")
    cube(P, 8.9, 15.0, 16.1, 16.25, 54.9, 60.8, "MS_stone", bottom=True)
    for k, (x, z, w, h, d) in enumerate(((4, 12, 2.6, 1.5, 1.2), (4, 15, 2.6, 1.5, 1.2), (9, 22, 3.2, 1.7, 1.6), (5, 70, 2.6, 1.5, 1.2), (8.5, 70, 2.6, 1.5, 1.2), (10, 78, 3.4, 1.9, 1.8), (6, 42, 3, 1.4, 1.4))):
        unit(P, x, (T1 if 34 < z < 60 else T0) - 0.45, z, w, h, d)
    porch(P)
    P.finish()


def porch(P):
    """현관 캐노피: 흰 띠(이름 글씨), 남쪽 끝은 둥글고 굵은 둥근 기둥, 북쪽 끝은 기울어진 흰 벽"""
    Z0, Z1, X0, X1 = 35.3, 55.5, -6.1, -1.0
    y0, y1 = 3.6, 4.75
    r, n = 1.9, 10
    ring = [(X1, Z0), (X0, Z0), (X0, Z1 - r)] + [(X0 + r - math.cos(math.pi / 2 * k / n) * r, Z1 - r + math.sin(math.pi / 2 * k / n) * r) for k in range(1, n + 1)] + [(X1, Z1)]
    big = lambda q, o: [(x + (o if x == X1 else -o), z) for x, z in q]  # noqa: E731,F841
    for (ax, az), (bx, bz) in zip(ring, ring[1:]):
        with Wall(P, (ax, az), (bx, bz)) as w:
            quad(P, 0, y0, w, y1, 0, "MS_white", 3)
            cube(P, 0, w, y1, y1 + 0.14, -0.3, 0.07, "MS_stone", 1, top=False, bottom=True, sides="s")
    P.faceup([(x, y1 + 0.14, z) for x, z in ring], "MS_stone", [(x, z) for x, z in ring])
    top = [(x, y0, z) for x, z in ring]
    area = sum(ring[i][0] * ring[(i + 1) % len(ring)][1] - ring[(i + 1) % len(ring)][0] * ring[i][1] for i in range(len(ring)))
    P.face(top if area > 0 else top[::-1], "MS_dark")
    for i in range(14):  # 천장 널 줄
        z = Z0 + 0.8 + i * 1.32
        cube(P, X0 + 0.35, X1 - 0.05, y0 - 0.03, y0, z, z + 0.05, "MS_frame", top=False, bottom=True, sides="ns")
    for z in (39.5, 45.5, 51.0):
        cube(P, X0 + 2.2, X0 + 2.5, y0 - 0.05, y0 - 0.02, z, z + 0.5, "MS_lit", top=False, bottom=True)
    # 이름 글씨 (흰 띠 위 얇은 판)
    with Wall(P, (X0, Z0), (X0, Z1 - r)) as w:
        quad(P, 0.35, y0 + 0.12, w - 0.1, y1 - 0.1, 0.012, "MS_sign", uv=[(0, 0.5), (1, 0.5), (1, 1), (0, 1)])
    # 둥근 기둥
    cx, cz, m = X0 + 1.45, Z1 - 1.75, 20
    for k in range(m):
        a, b = 2 * math.pi * k / m, 2 * math.pi * (k + 1) / m
        P.face([(cx + math.cos(b) * 0.8, 0.6, cz + math.sin(b) * 0.8), (cx + math.cos(a) * 0.8, 0.6, cz + math.sin(a) * 0.8), (cx + math.cos(a) * 0.84, y0, cz + math.sin(a) * 0.84), (cx + math.cos(b) * 0.84, y0, cz + math.sin(b) * 0.84)], "MS_white", [(0, 0), (0.1, 0), (0.1, 1), (0, 1)], True)
    # 북쪽 기운 벽
    for x0, x1 in ((X0, X1 - 0.4),):
        a, b = Z0 + 0.02, Z0 + 1.35
        t = Z0 + 1.75
        q = [(x0, 0.6, a), (x0, 0.6, b), (x0, y0, t), (x0, y0, a)]
        P.face(q, "MS_white", [(0, 0), (0.3, 0), (0.5, 1), (0, 1)])
        P.face([(x0, 0.6, b), (x1, 0.6, b), (x1, y0, t), (x0, y0, t)], "MS_white", [(0, 0), (1.5, 0), (1.5, 1), (0, 1)])
        P.face([(x1, 0.6, a), (x0, 0.6, a), (x0, y0, a), (x1, y0, a)], "MS_white", [(0, 0), (1.5, 0), (1.5, 1), (0, 1)])
    # 기단과 넓은 계단 다섯
    cube(P, X0 - 0.5, X1, -0.2, 0.6, 33.6, 61.4, "MS_step", 1.2)
    for k in range(4):
        cube(P, X0 - 0.5 - 0.36 * (k + 1), X0 - 0.5, -0.2, 0.6 - 0.12 * (k + 1), 35.0, 61.4, "MS_step", 1.2, sides="nsw")
    cube(P, X0 - 0.42, X0 - 0.12, 0.602, 0.612, 45.0, 50.5, "MS_yellow", 0.3)
    cube(P, X0 - 2.75, X0 - 2.4, 0.03, 0.045, 37.0, 60.8, "MS_yellow", 0.3)
    for z in (35.05, 53.2, 61.2):  # 손잡이 난간
        for h in (0.55, 0.9):
            bar(P, (X0 - 0.6, 0.6 + h, z), (X0 - 2.2, 0.05 + h, z), 0.045, 0.045, "MS_rail", ends=False)
        for t in (0, 1):
            bar(P, (X0 - 0.6 - 1.6 * t, 0.6 - 0.55 * t, z), (X0 - 0.6 - 1.6 * t, 1.5 - 0.55 * t, z), 0.05, 0.05, "MS_rail", ends=False)
    # 북쪽 비탈길 (휠체어)
    P.face([(X0 - 0.5, 0.6, 33.6), (X0 + 1.3, 0.6, 33.6), (X0 + 1.3, 0.02, 26.0), (X0 - 0.5, 0.02, 26.0)][::-1], "MS_step", [(0, 0), (1.5, 0), (1.5, 6), (0, 6)])
    for x in (X0 - 0.45, X0 + 1.25):
        railing(P, [(x, 33.5), (x, 26.2)], lambda a, z: 0.6 * max(0, min(1, (z - 26.0) / 7.6)), 0.9, 1.5)


# ───────────────────────── 2. 새 건물 (아랫마당) ─────────────────────────

def ramp_y(x):
    """작업동 문을 지나 종친부 마당으로 오르는 길 (x = 동)"""
    t = max(0.0, min(1.0, (x - 15.0) / 41.0))
    return UP * t


def workshop(P):
    X0, X1, Z0, Z1, Y = 10.9, 35.7, -56.6, -20.4, 12.7
    for k in ("workS", "workW", "workN", "armS"):
        terra(P, k)
    panes(P, "workW", 2)
    panes(P, "workW", 3)
    # 앞쪽 1층: 물러난 유리벽·상점·출입구
    zi = X0 + 1.3
    with Wall(P, (zi, -52.0), (zi, -28.35)) as w:
        curtain(P, 0, 9.6, (0.05, 2.35, 3.35), 6, 0, "MS_glass", seed=3, kinds=("MS_glass", "MS_blind"))
        curtain(P, 14.4, w, (0.05, 2.5, 3.35), 5, 0, "MS_glass", seed=4, kinds=("MS_glass", "MS_blind"))
        quad(P, 9.6, 0, 14.4, 3.35, 0, "MS_glass", 4)
    # 회청색 철제 바람막이
    with Wall(P, (X0 - 0.5, -42.4), (X0 - 0.5, -37.6)) as w:
        cube(P, 0, 0.42, 0, 3.25, -1.6, 0, "MS_frame", 2)
        cube(P, w - 0.9, w, 0, 3.25, -1.6, 0, "MS_frame", 2)
        cube(P, 0, w, 2.95, 3.3, -1.6, 0.02, "MS_frame", 2, bottom=True)
        curtain(P, 0.42, w - 0.9, (0.02, 2.4, 2.95), 4, -0.25, "MS_glass", "MS_steel", 0.07, seed=9)
    # 처마 밑면과 떠받친 벽 두께
    P.face([(X0, 3.35, -52.0), (zi, 3.35, -52.0), (zi, 3.35, -28.35), (X0, 3.35, -28.35)], "MS_metal")
    # 문(골목): 흰 벽 두 장, 하늘이 트인 길, 끝의 짙은 금속 다리
    zn, zs = -28.35, -21.7
    with Wall(P, (X0, zn), (X1, zn)) as w:  # 북쪽 흰 벽 (남쪽을 봄)
        P.face([(0, 0, 0), (w, 0, 0), (w, Y - 0.4, 0), (0, Y - 0.4, 0)], "MS_white", [(0, 0), (w / 3, 0), (w / 3, 4), (0, 4)])
        cube(P, 1.6, 3.6, 0, 2.5, 0, 0.04, "MS_frame", 2)
        # 오르는 길을 따라 붙은 손잡이
        n = 12
        for i in range(n):
            a, b = 3.8 + (w - 4) * i / n, 3.8 + (w - 4) * (i + 1) / n
            bar(P, (a, ramp_y(X0 + a) + 0.9, 0.12), (b, ramp_y(X0 + b) + 0.9, 0.12), 0.05, 0.05, "MS_frame", ends=False)
    with Wall(P, (X1, zs), (X0, zs)) as w:  # 남쪽 벽 안쪽 (북쪽을 봄)
        holed(P, w, 0, Y - 0.05, [(X1 - 18.64, X1 - 12.19, 1.77, 7.2)], "MS_white", 3)
    for x0, x1, y0, y1 in ((12.19, 18.64, 1.77, 7.2),):  # 마당 쪽 큰 창의 두께
        P.face([(x0, y0, -20.4), (x1, y0, -20.4), (x1, y0, zs), (x0, y0, zs)], "MS_stone")
        P.face([(x0, y1, zs), (x1, y1, zs), (x1, y1, -20.4), (x0, y1, -20.4)], "MS_white")
        P.face([(x0, y0, -20.4), (x0, y0, zs), (x0, y1, zs), (x0, y1, -20.4)], "MS_white", [(0, 0), (0.4, 0), (0.4, 2), (0, 2)])
        P.face([(x1, y0, zs), (x1, y0, -20.4), (x1, y1, -20.4), (x1, y1, zs)], "MS_white", [(0, 0), (0.4, 0), (0.4, 2), (0, 2)])
    # 서쪽 문 위 인방 두께, 남쪽 기둥 안쪽
    P.face([(X0, 7.2, zn), (13.0, 7.2, zn), (13.0, 7.2, zs), (X0, 7.2, zs)], "MS_dark")
    P.face([(13.0, 7.2, zn), (13.0, Y - 0.4, zn), (13.0, Y - 0.4, zs), (13.0, 7.2, zs)], "MS_white", [(0, 0), (0, 2), (2, 2), (2, 0)])
    P.face([(X0, 0, zs), (X0 + 0.02, 0, -21.7), (X0 + 0.02, 7.2, -21.7), (X0, 7.2, zs)], "MS_terra")
    # 금속 다리: 살이 촘촘한 짙은 상자
    cube(P, 29.8, X1 - 0.02, 5.7, Y - 0.4, zn, zs, "MS_metal", 2, top=False, bottom=True, sides="w")
    for i in range(27):
        z = zn + 0.12 + (zs - zn - 0.24) * i / 26
        cube(P, 29.62, 29.8, 5.75, 8.5, z - 0.03, z + 0.03, "MS_frame", bottom=True, sides="nsw")
    cube(P, 29.55, 29.8, 5.6, 5.8, zn, zs, "MS_frame", bottom=True, sides="w")
    cube(P, 29.55, 29.8, 8.45, 8.75, zn, zs, "MS_metal", bottom=True, sides="w")
    # 동쪽 면: 짙은 아연판
    with Wall(P, (X1, Z1), (X1, Z0)) as w:
        h = [(1.3, 7.95, 0, 5.7), (14.0, 15.6, 7.2, 8.9), (25.6, 27.2, 7.2, 8.9)]
        holed(P, w, 0, Y, h, "MS_zinc", (3.0, 2.4))
        for a, b, c, d in h[1:]:
            curtain(P, a, b, (c, d), 1, -0.25, "MS_win")
            P.face([(a, c, 0), (b, c, 0), (b, c, -0.25), (a, c, -0.25)], "MS_frame")
        cube(P, 0, w, Y, Y + 0.05, -0.32, 0.05, "MS_metal", bottom=True)
    # 지붕
    for a, b, c, d in ((X0, X1, Z0, zn - 0.2), (29.8, X1, zn - 0.2, zs), (X0, 13.0, zn - 0.2, zs), (0.6, X0, Z0, -52.0)):
        P.faceup([(a, Y - 0.42, c), (b, Y - 0.42, c), (b, Y - 0.42, d), (a, Y - 0.42, d)], "MS_roof", [(a / 3, c / 3), (b / 3, c / 3), (b / 3, d / 3), (a / 3, d / 3)])
    cube(P, X0, X1, Y - 0.42, Y + 0.04, zs - 0.02, Z1 - 0.02, "MS_conc", top="MS_metal", sides="n")
    for a, b, c, d in ((13.0, 29.8, zn - 0.35, zn), (X0, X0 + 0.3, -52.0, zs), (X1 - 0.3, X1, Z0, zs), (0.6, X1, Z0, Z0 + 0.3), (0.6, X0, -52.3, -52.0)):
        cube(P, a, b, Y - 0.42, Y, c, d, "MS_conc", top="MS_metal")
    for k in range(5):  # 천창 띠
        cube(P, 21.0 + k * 1.7, 22.4 + k * 1.7, Y - 0.42, Y - 0.1, -39.0, -36.6, "MS_metal", top="MS_sky")
    unit(P, 15.5, Y - 0.42, -48, 3.4, 1.8, 1.8)
    unit(P, 19.8, Y - 0.42, -48, 3.4, 1.8, 1.8)
    railing(P, [(11.4, -56.0), (35.2, -56.0), (35.2, -29.0), (11.4, -29.0), (11.4, -51.4)], Y - 0.42, 1.25, 2.4)
    # 북서쪽 팔 끝의 높은 유리 상자 (검은 테)
    with Wall(P, (0.0, -56.85), (0.0, -51.75)) as w:
        f = 0.34
        cube(P, 0, f, 2.6, 12.6, -0.75, 0.05, "MS_steel", 2)
        cube(P, w - f, w, 2.6, 12.6, -0.75, 0.05, "MS_steel", 2)
        cube(P, 0, w, 12.3, 12.75, -0.75, 0.05, "MS_steel", 2, bottom=True)
        cube(P, 0, w, 2.5, 2.9, -0.75, 0.05, "MS_steel", 2, bottom=True)
        curtain(P, f, w - f, (2.9, 4.0, 6.6, 8.2, 10.8, 12.3), 3, -0.12, "MS_glass", "MS_steel", 0.08, seed=21)
    P.face([(0.0, 2.88, -56.6), (X0, 2.88, -56.6), (X0, 2.88, -52.0), (0.0, 2.88, -52.0)], "MS_metal")
    for x in (3.2, 7.4):  # 띄운 팔을 받치는 검은 기둥
        cube(P, x, x + 0.45, 0, 2.9, -53.4, -52.95, "MS_steel", top=False)


def education(P):
    # 받침 채: 떠 있는 테라코타 띠, 위는 '경복궁마당' 테라스
    for k in ("podW", "podN"):
        terra(P, k)
    for k in range(5):
        panes(P, "podN", k, glass="MS_win")
    X0, X1, Z0, Z1, Y = 0.4, 54.5, -78.7, -56.7, 7.9
    P.face([(X0, 2.9, Z0), (X1, 2.9, Z0), (X1, 2.9, Z1), (X0, 2.9, Z1)], "MS_metal", [(0, 0), (20, 0), (20, 8), (0, 8)])
    # 물러난 1층: 유리와 짙은 벽, 기둥
    with Wall(P, (4.2, -74.6), (4.2, -56.7)) as w:
        curtain(P, 0, w, (0, 2.9), 9, 0, "MS_glass", seed=31)
    with Wall(P, (46.0, -74.6), (4.2, -74.6)) as w:
        curtain(P, 14, w, (0, 2.9), 14, 0, "MS_glass", seed=32)
        quad(P, 0, 0, 14, 2.9, 0, "MS_conc", 3)
    for z in (-77.6, -71.0, -64.4, -57.9):
        cube(P, 1.2, 1.75, 0, 2.9, z - 0.27, z + 0.27, "MS_steel", top=False)
    for x in (9.0, 17.0, 25.0, 33.0, 41.0):
        cube(P, x, x + 0.5, 0, 2.9, -77.9, -77.4, "MS_steel", top=False)
    # 테라스 바닥
    P.faceup([(X0, Y - 0.5, Z0), (27.3, Y - 0.5, Z0), (27.3, Y - 0.5, Z1), (X0, Y - 0.5, Z1)], "MS_paveT", [(X0 / 4, Z0 / 4), (27.3 / 4, Z0 / 4), (27.3 / 4, Z1 / 4), (X0 / 4, Z1 / 4)])
    P.faceup([(27.3, Y - 0.5, Z0), (X1, Y - 0.5, Z0), (X1, Y - 0.5, -73.0), (27.3, Y - 0.5, -73.0)], "MS_roof", [(9, 0), (18, 0), (18, 2), (9, 2)])
    for a, b, c, d in ((X0, X0 + 0.3, Z0, Z1), (X0, X1, Z0, Z0 + 0.3), (X0, 10.9, Z1 - 0.3, Z1), (X1 - 0.3, X1, Z0, -73.0)):
        cube(P, a, b, Y - 0.5, Y, c, d, "MS_conc", top="MS_metal")
    railing(P, [(0.8, -57.1), (0.8, -78.3), (54.0, -78.3)], Y - 0.05, 0.75, 2.0)
    cube(P, 17.3, 27.3, Y - 0.5, Y + 2.7, -69.9, -61.6, "MS_zinc", (3.0, 2.4), top="MS_roof")
    with Wall(P, (17.28, -69.9), (17.28, -61.6)) as w:
        curtain(P, 0.6, w - 0.6, (7.45, 9.9), 5, 0.02, "MS_glass", seed=36)
    # 윗층: 북쪽은 테라코타, 서쪽·남쪽은 유리
    terra(P, "eduN")
    panes(P, "eduN", 0, 3, 2, "MS_win")
    panes(P, "eduN", 1, 2, 2, "MS_blind")
    T = 13.1
    with Wall(P, (27.3, -73.0), (27.3, -59.6)) as w:
        curtain(P, 0, w, (7.4, 8.4, 11.0, T), 9, 0, "MS_glass", seed=37, kinds=("MS_milk", "MS_glass", "MS_milk"))
    with Wall(P, (27.3, -59.6), (81.5, -59.6)) as w:
        curtain(P, 0, w, (4.3, 7.4, 8.2, 11.4, T), 36, 0, "MS_glass", seed=38, kinds=("MS_glass", "MS_milk", "MS_glass", "MS_milk"))
    with Wall(P, (81.5, -59.6), (81.5, -80.0)) as w:
        quad(P, 0, 3.6, w, 7.4, 0, "MS_conc", 3)
        curtain(P, 0, w, (7.4, 8.6, 11.6, T), 13, 0, "MS_glass", seed=39, kinds=("MS_milk", "MS_glass", "MS_milk"))
    with Wall(P, (81.5, -80.0), (67.0, -80.0)) as w:
        quad(P, 0, 2.6, w, 7.4, 0, "MS_conc", 3)
        curtain(P, 0, w, (7.4, 8.6, 11.6, T), 9, 0, "MS_glass", seed=40, kinds=("MS_milk", "MS_glass", "MS_milk"))
    with Wall(P, (67.0, -80.0), (67.0, -73.0)) as w:
        quad(P, 0, 2.6, w, T, 0, "MS_zinc", (3.0, 2.4))
    with Wall(P, (67.0, -73.0), (54.5, -73.0)) as w:
        quad(P, 0, 2.6, w, 7.6, 0, "MS_conc", 3)
    with Wall(P, (54.5, -73.0), (54.5, -78.7)) as w:
        quad(P, 0, 2.6, w, 7.9, 0, "MS_zinc", (3.0, 2.4))
    slab_roof(P, 27.3, 67.0, -73.0, -59.6, T - 0.4, rail=True)
    slab_roof(P, 67.0, 81.5, -80.0, -59.6, T - 0.4)
    for x in (36, 41, 46):
        unit(P, x, T - 0.4, -66, 3.2, 1.7, 1.8)
    cube(P, 52, 57, T - 0.4, T + 1.5, -69, -64, "MS_zinc", (3.0, 2.4), top="MS_roof")
    # 교육동·작업동을 잇는 유리 복도
    with Wall(P, (59.7, -56.62), (35.7, -56.62)) as w:
        pass
    cube(P, 27.3, 59.8, 4.2, 8.6, -59.6, -56.7, "MS_milk", 4, top="MS_roof", sides="s")


def lobby(P):
    # 로비: 열린 마당을 보는 긴 유리벽 + 흰 세로살, 처마
    X0, X1, Z0, Z1, T = 15.1, 59.3, 18.0, 35.2, 8.6
    with Wall(P, (X1, Z0), (X0, Z0)) as w:
        curtain(P, 0, w, (0.05, 2.6, 5.2, 7.9), 29, -0.6, "MS_glass", seed=51, kinds=("MS_glass", "MS_glass", "MS_milk"))
        for i in range(30):
            x = 0.06 + (w - 0.12) * i / 29
            cube(P, x - 0.06, x + 0.06, 0, 7.9, -0.5, 0.0, "MS_white", 3, top=False)
        cube(P, 0, w, 7.9, T, -1.0, 0.7, "MS_white", 3, bottom=True, top="MS_metal")
        cube(P, w - 6.4, w - 2.6, 0, 2.9, -0.6, 1.2, "MS_frame", 2)  # 출입 바람막이
        curtain(P, w - 6.2, w - 2.8, (0.02, 2.3, 2.75), 4, 1.21, "MS_glass", seed=52)
    P.faceup([(X0, T - 0.3, Z0 + 0.6), (X1, T - 0.3, Z0 + 0.6), (X1, T - 0.3, Z1), (X0, T - 0.3, Z1)], "MS_roof", [(0, 0), (14, 0), (14, 5), (0, 5)])
    cube(P, 32.0, 38.0, T - 0.3, T + 0.5, 25.0, 28.0, "MS_metal", top="MS_sky")
    cube(P, 44.0, 47.0, T - 0.3, T + 0.5, 22.6, 24.0, "MS_metal", top="MS_sky")
    for x in (20.5, 24.0):
        unit(P, x, T - 0.3, 30.5, 2.8, 1.5, 1.4)


def halls(P):
    # 전시·사무동 (벽돌 본관 뒤)
    X0, X1, Z0, Z1, T = 15.1, 53.7, 37.2, 85.5, 11.7
    with Wall(P, (X0, Z1), (X1, Z1)) as w:
        holed(P, w, -0.3, T, [(3, 8.5, 0, 4.0), (12, 22, 4.6, 6.4), (26, 30, 0, 3.2)], "MS_conc", 3, 0.3)
        curtain(P, 12, 22, (4.6, 6.4), 7, -0.3, "MS_win", seed=61)
        for a, b, h in ((3, 8.5, 4.0), (26, 30, 3.2)):  # 하역장 셔터
            quad(P, a, 0, b, h, -0.3, "MS_metal", (2, 0.4))
        cube(P, 2.6, 9.2, 4.0, 4.25, 0, 1.6, "MS_metal", bottom=True)
    with Wall(P, (X1, Z1), (X1, Z0)) as w:
        quad(P, 0, -0.3, w, T, 0, "MS_zinc", (3.0, 2.4))
    with Wall(P, (X1, Z0), (X0, Z0)) as w:
        quad(P, 0, 6.0, w, T, 0, "MS_zinc", (3.0, 2.4))
    with Wall(P, (X0, Z0), (X0, Z1)) as w:
        quad(P, 0, 11, w, T, 0, "MS_conc", 3)
    slab_roof(P, X0, X1, Z0, Z1, T - 0.4)
    cube(P, 29, 53, T - 0.4, T + 1.0, 69.7, 71.7, "MS_metal", 2, top="MS_sky")
    for x, z in ((20, 45), (25, 45), (30, 45), (20, 52), (25, 52), (44, 78), (49, 78), (38, 78)):
        unit(P, x, T - 0.4, z, 3.4, 1.9, 2.0)
    cube(P, 34, 40, T - 0.4, T + 2.2, 42, 48, "MS_conc", 3, top="MS_roof")
    P.faceup([(X0, 7.2, 35.2), (59.3, 7.2, 35.2), (59.3, 7.2, Z0), (X0, 7.2, Z0)], "MS_sky", [(0, 0), (15, 0), (15, 0.7), (0, 0.7)])
    for i in range(24):
        x = X0 + 1 + i * 1.8
        cube(P, x, x + 0.1, 7.15, 7.32, 35.2, Z0, "MS_frame")
    # 천창 전시실: 지붕 전체가 흰 살의 빛 천장
    X0, X1, Z0, Z1, T = 56.2, 83.1, 46.7, 89.5, 11.9
    for a, b, n in (((X0, Z1), (X1, Z1), 14), ((X1, Z1), (X1, Z0), 22), ((X1, Z0), (X0, Z0), 14), ((X0, Z0), (X0, Z1), 22)):
        with Wall(P, a, b) as w:
            quad(P, 0, 0, w, 8.6, 0, "MS_zinc", (3.0, 2.4))
            curtain(P, 0, w, (8.6, T), n, 0, "MS_milk", seed=n)
    y = T - 0.15
    P.faceup([(X0, y, Z0), (X1, y, Z0), (X1, y, Z1), (X0, y, Z1)], "MS_sky", [(0, 0), (9, 0), (9, 14.3), (0, 14.3)])
    for i in range(36):
        z = Z0 + 0.1 + (Z1 - Z0 - 0.3) * i / 35
        cube(P, X0, X1, y, T + 0.12, z, z + 0.1, "MS_white", 3)
    for i in range(9):
        x = X0 + (X1 - X0 - 0.16) * i / 8
        cube(P, x, x + 0.16, y, T + 0.2, Z0, Z1, "MS_metal", 3)
    # 이음 채
    cube(P, 53.7, 59.5, 0, 9.0, 35.2, 46.7, "MS_zinc", (3.0, 2.4), top="MS_roof")
    cube(P, 59.5, 62.5, 0, 7.6, 42.9, 46.7, "MS_zinc", (3.0, 2.4), top="MS_roof")
    cube(P, 84.0, 94.4, 0, 6.6, 47.0, 57.0, "MS_conc", 3, top="MS_roof")
    cube(P, 86.0, 92.0, 6.6, 7.4, 49.0, 55.0, "MS_metal", 3, top="MS_sky")


# ───────────────────────── 3. 윗마당에 선 새 건물 (y 0 = 종친부 마당) ─────────────────────────

def library(P):
    T = 8.4
    for k in ("libS", "libE", "wingS", "wingE"):
        terra(P, k)
    panes(P, "libE", 0, 2, 1, "MS_glass")
    panes(P, "libE", 1, glass="MS_win")
    panes(P, "libE", 2, glass="MS_win")
    panes(P, "wingS", 0, glass="MS_win")
    panes(P, "wingS", 1, glass="MS_win")
    # 남쪽 1층: 흰 블라인드가 비치는 긴 유리
    with Wall(P, (62.4, -32.75), (89.7, -32.75)) as w:
        curtain(P, 0, w, (0.02, 0.62, 3.4), 17, 0, "MS_blind", seed=71, kinds=("MS_blind", "MS_blind"))
        cube(P, 5.0, 6.9, 0, 3.0, -0.02, 0.12, "MS_frame", 2)
        quad(P, 5.12, 0.05, 6.78, 2.9, 0.125, "MS_metal", 2)
    P.face([(59.8, 3.4, -36.0), (89.7, 3.4, -36.0), (89.7, 3.4, -32.4), (59.8, 3.4, -32.4)], "MS_metal")
    with Wall(P, (62.4, -56.6), (62.4, -32.75)) as w:  # 서쪽 끝: 떠 있는 유리벽 밑의 그늘
        quad(P, 0, -4.4, w, 3.4, 0, "MS_dark", 3)
    with Wall(P, (59.8, -56.6), (59.8, -32.4)) as w:
        curtain(P, 0, w, (2.6, 4.3, 7.3, T), 20, 0, "MS_glass", seed=72, kinds=("MS_milk", "MS_milk", "MS_milk"))
        for i in range(3, 20, 3):
            x = w * (i + 0.18) / 20
            for y0, y1 in ((5.0, 5.7), (5.9, 6.6)):
                for q in ((x, y0, x + 0.8, y0 + 0.07), (x, y1 - 0.07, x + 0.8, y1), (x, y0, x + 0.07, y1), (x + 0.73, y0, x + 0.8, y1)):
                    strip(P, *q, 0, 0.05, "MS_frame")
    P.face([(59.8, 2.6, -56.6), (62.4, 2.6, -56.6), (62.4, 2.6, -32.4), (59.8, 2.6, -32.4)], "MS_metal")
    # 날개채 1층: 남쪽 짙은 유리, 북쪽 유리·회색 아연판
    with Wall(P, (89.7, -48.3), (118.0, -48.3)) as w:
        curtain(P, 0, w, (0.02, 0.6, 2.5, 3.4), 12, 0, "MS_glass", seed=73, kinds=("MS_glass", "MS_glass", "MS_blind"))
    P.face([(89.7, 3.4, -48.4), (118.7, 3.4, -48.4), (118.7, 3.4, -47.9), (89.7, 3.4, -47.9)], "MS_metal")
    with Wall(P, (118.7, -56.6), (81.5, -56.6)) as w:
        quad(P, 0, 3.4, w, T, 0, "MS_zinc", (3.0, 2.4))
        cube(P, 0, w, T, T + 0.05, -0.32, 0.05, "MS_metal", bottom=True)
        for a in (3.3, 5.7):
            cube(P, a, a + 1.5, 4.5, 6.1, 0, 0.05, "MS_frame")
            quad(P, a + 0.08, 4.58, a + 1.42, 6.02, 0.055, "MS_blind", uv=[(0.01, 0), (0.12, 0), (0.12, 1), (0.01, 1)])
        quad(P, 0, 0, 6.2, 3.4, 0, "MS_terra", tuple(q * 8 for q in SP["tile"]))
        quad(P, 6.2, 0, w, 3.4, -0.6, "MS_dark", 3)
        curtain(P, 6.4, 30, (0.02, 2.7, 3.35), 12, -0.35, "MS_glass", seed=74, kinds=("MS_glass", "MS_blind"))
        quad(P, 30, 0, w, 3.4, -0.02, "MS_conc", 3)
    with Wall(P, (81.5, -56.6), (59.8, -56.6)) as w:
        quad(P, 0, 4.0, w, T, 0, "MS_zinc", (3.0, 2.4))
    # 지붕: 천창 우물과 난간
    y = T - 0.42
    for a, b, c, d in ((59.8, 74.0, -56.6, -32.4), (74.0, 80.5, -56.6, -40.5), (80.5, 89.7, -56.6, -32.4), (89.7, 118.7, -56.6, -47.9)):
        P.faceup([(a, y, c), (b, y, c), (b, y, d), (a, y, d)], "MS_roof", [(a / 3, c / 3), (b / 3, c / 3), (b / 3, d / 3), (a / 3, d / 3)])
    P.faceup([(74, y - 2.6, -40.5), (80.5, y - 2.6, -40.5), (80.5, y - 2.6, -32.7), (74, y - 2.6, -32.7)], "MS_paveT", [(0, 0), (1.6, 0), (1.6, 2), (0, 2)])
    for a, b in (((74, -32.7), (74, -40.5)), ((74, -40.5), (80.5, -40.5)), ((80.5, -40.5), (80.5, -32.7))):
        with Wall(P, b, a) as w:
            curtain(P, 0, w, (y - 2.6, y), max(2, round(w / 1.3)), 0, "MS_glass", seed=75)
    P.face([(80.5, y - 2.6, -32.7), (74, y - 2.6, -32.7), (74, T, -32.7), (80.5, T, -32.7)], "MS_conc")
    for a, b, c, d in ((59.8, 89.7, -32.7, -32.42), (89.4, 89.68, -47.9, -32.7), (89.7, 118.7, -48.2, -47.92), (118.4, 118.68, -56.6, -48.2), (59.8, 118.7, -56.58, -56.3), (59.82, 60.1, -56.3, -32.7)):
        cube(P, a, b, y, T, c, d, "MS_conc", top="MS_metal")
    railing(P, [(60.4, -33.0), (89.1, -33.0), (89.1, -48.6), (118.0, -48.6), (118.0, -56.0), (60.4, -56.0), (60.4, -33.0)], y, 1.35, 2.4)
    for x, z in ((66, -50), (69.5, -50), (96, -52.4), (99.5, -52.4)):
        unit(P, x, y, z, 2.8, 1.5, 1.5)
    for x, z in ((61.2, -33.4), (88.6, -33.4), (117.4, -49)):  # 지붕 위 조명 기둥
        bar(P, (x, y, z), (x, y + 2.3, z), 0.07, 0.07, "MS_frame", ends=False)
        bar(P, (x - 0.5, y + 2.25, z), (x + 0.5, y + 2.25, z), 0.1, 0.16, "MS_frame")
    # 북쪽 작은 채
    cube(P, 110.7, 116.7, -1.0, 3.1, -80.9, -60.0, "MS_terra", tuple(q * 8 for q in SP["tile"]), top="MS_roof")
    cube(P, 110.6, 116.8, 3.1, 3.3, -81.0, -59.9, "MS_metal", bottom=True)


def info_box(P):
    """반투명 유리 상자: 짙은 철틀에 두 단의 유리널, 물러난 어두운 1층과 납작한 철기둥"""
    X0, X1, Z0, Z1, T = 59.3, 92.0, 9.9, 42.9, 8.55
    H = 3.3
    for a, b, n in (((X1, Z0), (X0, Z0), 24), ((X1, Z1), (X1, Z0), 24), ((X0, Z1), (X1, Z1), 24), ((X0, Z0), (X0, Z1), 24)):
        with Wall(P, a, b) as w:
            curtain(P, 0, w, (H, 5.85, 8.35), 28, 0, "MS_fog", "MS_frame", 0.065, 0.12, seed=n + int(a[0]))
            cube(P, 0, w, H - 0.14, H + 0.04, -0.6, 0.12, "MS_metal", bottom=True)
            cube(P, 0, w, 8.35, T, -0.5, 0.22, "MS_frame", bottom=True)
    P.faceup([(X0, T - 0.02, Z0), (X1, T - 0.02, Z0), (X1, T - 0.02, Z1), (X0, T - 0.02, Z1)], "MS_roof", [(X0 / 3, Z0 / 3), (X1 / 3, Z0 / 3), (X1 / 3, Z1 / 3), (X0 / 3, Z1 / 3)])
    P.face([(X0, H - 0.1, Z0), (X1, H - 0.1, Z0), (X1, H - 0.1, Z1), (X0, H - 0.1, Z1)], "MS_dark")
    r = 1.7
    for a, b in (((X1 - r, Z0 + r), (X0, Z0 + r)), ((X1 - r, Z1), (X1 - r, Z0 + r)), ((X0, Z1 - 0.4), (X1 - r, Z1 - 0.4))):
        with Wall(P, a, b) as w:
            curtain(P, 0, w, (0.02, H - 0.1), max(4, round(w / 2.7)), 0, "MS_glass", seed=81)
    n = 8
    for i in range(n + 1):
        z = Z0 + 0.35 + (Z1 - Z0 - 0.7) * i / n
        cube(P, X1 - 0.75, X1 - 0.1, 0, H - 0.1, z - 0.24, z + 0.24, "MS_frame", 2, top=False)
        x = X0 + 0.35 + (X1 - X0 - 0.7) * i / n
        cube(P, x - 0.24, x + 0.24, 0, H - 0.1, Z0 + 0.1, Z0 + 0.75, "MS_frame", 2, top=False)
    cube(P, 82.5, 88.5, T, T + 0.35, 33, 39, "MS_metal", top="MS_sky")
    unit(P, 66, T, 38, 3.4, 1.6, 1.8)
    unit(P, 70.5, T, 38, 3.4, 1.6, 1.8)


def east_box(P):
    for k in ("eastW", "eastN", "eastE", "eastS"):
        terra(P, k)
    panes(P, "eastW", 0, 3, 1, "MS_glass")
    panes(P, "eastN", 0, 3, 2, "MS_blind")
    slab_roof(P, 97.1, 128.1, 34.6, 53.7, 7.2, rail=True)
    for x in (104, 109, 114):
        unit(P, x, 7.2, 46, 3.4, 1.7, 1.8)
    cube(P, 119, 124, 7.2, 9.4, 40, 45, "MS_zinc", (3.0, 2.4), top="MS_roof")


# ───────────────────────── 4. 종친부 경근당·옥첩당 ─────────────────────────

def shape(P, pts, z0, z1, mat, uv=None):
    """옆모습(x, y)을 두께(z0~z1)로 뽑음"""
    n = len(pts)
    a = sum(pts[i][0] * pts[(i + 1) % n][1] - pts[(i + 1) % n][0] * pts[i][1] for i in range(n))
    q = pts if a > 0 else pts[::-1]
    bx, by = min(p[0] for p in q), min(p[1] for p in q)
    w, h = max(p[0] for p in q) - bx, max(p[1] for p in q) - by
    U = [((p[0] - bx) / w, (p[1] - by) / h) for p in q]
    P.face([(x, y, z1) for x, y in q], mat, U)
    P.face([(x, y, z0) for x, y in q[::-1]], mat, U[::-1])
    for i in range(n):
        (x0, y0), (x1, y1) = q[i], q[(i + 1) % n]
        P.face([(x0, y0, z0), (x1, y1, z0), (x1, y1, z1), (x0, y0, z1)][::-1], mat, [(0.02, 0.02)] * 4)


def beam_uv(P, x0, x1, y0, y1, z0, z1, mat):
    """머리초가 두 끝에 오게 무늬 한 장을 부재 하나에 맞춰 입힘"""
    P.face([(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)], mat, [(0, 0.34), (1, 0.34), (1, 1), (0, 1)])
    P.face([(x1, y0, z0), (x0, y0, z0), (x0, y1, z0), (x1, y1, z0)], mat, [(0, 0.34), (1, 0.34), (1, 1), (0, 1)])
    P.face([(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)], mat, [(0, 0), (1, 0), (1, 0.33), (0, 0.33)])


def column(P, x, z, y0, y1, r=0.2, n=14):
    P.grid(n, 1, lambda i, j: (x + math.cos(2 * math.pi * i / n) * r * (0.94 if j else 1), y1 if j else y0, z - math.sin(2 * math.pi * i / n) * r * (0.94 if j else 1)), lambda i, j: (2 * i / n, j), "MS_col",
           lambda nn, p: nn[0] * (p[0] - x) + nn[2] * (p[2] - z) > 0)


def stone_base(P, x, z, y, r=0.34, h=0.2, n=12):
    ring = lambda k, yy: [(x + math.cos(2 * math.pi * i / n) * k, yy, z - math.sin(2 * math.pi * i / n) * k) for i in range(n)]  # noqa: E731
    a, b = ring(r * 1.12, y), ring(r, y + h)
    for i in range(n):
        j = (i + 1) % n
        P.face([a[i], a[j], b[j], b[i]], "MS_jang", [(0, 0), (0.2, 0), (0.2, 0.2), (0, 0.2)], True)
    P.face(b, "MS_jang", [(0.5 + math.cos(2 * math.pi * i / n) * r, 0.5 + math.sin(2 * math.pi * i / n) * r) for i in range(n)])


def ikgong(P, x, z, y, d, two=True):
    """익공: 기둥머리에서 밖(d 방향)으로 뻗은 조각. 경근당은 새날개꼴 두 단, 옥첩당은 둥글게 부푼 한 단"""
    P.push({"s": -math.pi / 2, "n": math.pi / 2, "e": 0.0, "w": math.pi}[d], x, y, z)
    if two:
        low = [(-0.3, 0.0), (0.12, 0.0), (0.3, -0.06), (0.5, -0.03), (0.68, 0.09), (0.8, 0.24), (0.62, 0.2), (0.5, 0.2), (0.46, 0.27), (-0.3, 0.27)]
        shape(P, low, -0.08, 0.08, "MS_ikgong")
        shape(P, [(a * 1.12, b + 0.27) for a, b in low], -0.08, 0.08, "MS_ikgong")
        shape(P, [(-0.3, 0.54), (0.42, 0.54), (0.5, 0.6), (0.56, 0.72), (0.5, 0.82), (-0.3, 0.82)], -0.085, 0.085, "MS_ikgong")
    else:
        shape(P, [(-0.3, -0.16), (0.14, -0.2), (0.22, -0.1), (0.3, -0.08), (0.34, 0.04), (0.42, 0.1), (0.42, 0.22), (0.48, 0.3), (0.45, 0.42), (0.46, 0.5), (0.38, 0.6), (0.26, 0.64), (-0.3, 0.64)], -0.1, 0.1, "MS_ikgong")
        shape(P, [(0.2, 0.52), (0.52, 0.5), (0.72, 0.58), (0.84, 0.68), (0.66, 0.65), (0.5, 0.62), (0.2, 0.64)], -0.05, 0.05, "MS_green")
    P.pop()


def lattice_leaf(P, x0, x1, y0, y1, foot=0.45, z=0.0):
    """문짝: 청록 울거미, 띠살(세로살 촘촘 + 가로살 세 묶음), 아래 궁판"""
    f = 0.055
    quad(P, x0, y0, x1, y1, z, "MS_paper", 1)
    for a, b, c, d, v in ((x0, y0, x0 + f, y1, True), (x1 - f, y0, x1, y1, True), (x0, y0, x1, y0 + f, False), (x0, y1 - f, x1, y1, False)):
        strip(P, a, b, c, d, z, z + 0.045, "MS_door", v)
    yb = y0 + f
    if foot:
        quad(P, x0 + f, y0 + f, x1 - f, y0 + foot, z + 0.012, "MS_door", 1)
        strip(P, x0, y0 + foot, x1, y0 + foot + f, z, z + 0.045, "MS_door", False)
        yb = y0 + foot + f
    n = max(3, round((x1 - x0 - 2 * f) / 0.075))
    for i in range(1, n):
        x = x0 + f + (x1 - x0 - 2 * f) * i / n
        quad(P, x - 0.01, yb, x + 0.01, y1 - f, z + 0.02, "MS_door")
    H = y1 - f - yb
    for c in (0.1, 0.5, 0.9):
        for k in (-1.5, -0.5, 0.5, 1.5):
            y = yb + H * c + k * 0.055
            quad(P, x0 + f, y - 0.01, x1 - f, y + 0.01, z + 0.024, "MS_door")


def hall_bay(P, w, kind, y0, top):
    """기둥 사이 한 칸 (x 0..w, 바깥 +z). 아래 하인방, 문·창, 위 교살 광창이나 붉은 널"""
    c = 0.16
    a, b = c, w - c
    cube(P, a, b, y0, y0 + 0.24, -0.09, 0.09, "MS_red", 1.2)
    y = y0 + 0.24
    d = y0 + min(2.3, top - y0 - 0.62)
    if kind == "wall":  # 붉은 널벽 + 테두리 줄
        m = (y + top) / 2
        for p, q in ((y, m - 0.06), (m + 0.06, top)):
            quad(P, a, p, b, q, 0.0, "MS_redP", uv=[(0, 0), (1, 0), (1, 1), (0, 1)])
        cube(P, a, b, m - 0.06, m + 0.06, -0.06, 0.06, "MS_red", 1.2, bottom=True)
        return
    if kind == "win":  # 머름 위 두 짝 창, 양옆·위는 붉은 널
        mm = y0 + 0.78
        cube(P, a, b, mm, mm + 0.1, -0.08, 0.08, "MS_red", 1.2, bottom=True)
        quad(P, a, y, b, mm, 0.0, "MS_red", 1.2)
        k = 4
        for i in range(k):
            x0, x1 = a + 0.08 + (b - a - 0.16) * i / k + 0.04, a + 0.08 + (b - a - 0.16) * (i + 1) / k - 0.04
            quad(P, x0, y + 0.07, x1, mm - 0.06, 0.012, "MS_door", 1)
        s = (b - a) * 0.2
        for x0, x1 in ((a, a + s), (b - s, b)):
            quad(P, x0, mm + 0.1, x1, d, 0.0, "MS_red", 1.2)
        for i in range(2):
            x0 = a + s + (b - a - 2 * s) * i / 2
            lattice_leaf(P, x0, x0 + (b - a - 2 * s) / 2, mm + 0.1, d, 0.0, 0.0)
        cube(P, a, b, d, d + 0.12, -0.07, 0.07, "MS_red", 1.2, bottom=True)
        quad(P, a, d + 0.12, b, top, 0.0, "MS_redP", uv=[(0, 0), (1, 0), (1, 1), (0, 1)])
        return
    k = 4 if kind == "door" else 2
    for i in range(k):
        lattice_leaf(P, a + (b - a) * i / k + 0.004, a + (b - a) * (i + 1) / k - 0.004, y, d, 0.5)
    cube(P, a, b, d, d + 0.12, -0.07, 0.07, "MS_red", 1.2, bottom=True)
    if top - d > 0.3:
        m = 2 if w > 2.4 else 1
        for i in range(m):
            x0, x1 = a + (b - a) * i / m, a + (b - a) * (i + 1) / m
            quad(P, x0 + 0.04, d + 0.16, x1 - 0.04, top - 0.04, 0.0, "MS_lat", 0.5)
            for p, q, r, s_, v in ((x0, d + 0.12, x0 + 0.05, top, True), (x1 - 0.05, d + 0.12, x1, top, True), (x0, d + 0.12, x1, d + 0.17, False), (x0, top - 0.05, x1, top, False)):
                strip(P, p, q, r, s_, -0.01, 0.03, "MS_door", v)


class DanEave(Eave):
    """단청 처마: 둥근 서까래(끝에 꽃무늬), 네모 부연, 붉은 평고대"""

    def build(self, P, rafter=0.075, fly=0.085, deck="MS_soffit"):
        n = max(2, round(self.L / self.step))
        dI = self.wall + 0.3
        S = [0.16 + (self.L - 0.32) * i / n for i in range(n + 1)]
        for s in S:
            p0, p1 = self.at(self.fan(s, dI), dI, self.Y2(dI) - rafter), self.at(s, 0.62, self.Y2(0.62) - rafter)
            rod(P, p0, p1, rafter, 8, "MS_green", "CW_woodEnd")
            f0, f1 = self.at(self.fan(s, 1.25), 1.25, self.Y1(1.25) - fly / 2 - 0.005), self.at(s, 0.1, self.Y1(0.1) - fly / 2)
            bar(P, f0, f1, fly, fly * 1.05, "MS_fly", top=False, ends=False)
            d = norm(sub(f1, f0))
            sd = norm(cross(d, (0, 1, 0)))
            u = cross(sd, d)
            h = fly / 2 + 0.002
            P.face([add(add(add(f1, mul(d, 0.002)), mul(sd, i * h)), mul(u, j * h)) for i, j in ((1, -1), (-1, -1), (-1, 1), (1, 1))][::-1] if dot(cross(sd, u), d) > 0 else [add(add(add(f1, mul(d, 0.002)), mul(sd, i * h)), mul(u, j * h)) for i, j in ((1, -1), (-1, -1), (-1, 1), (1, 1))], "MS_flyEnd", [(1, 0), (0, 0), (0, 1), (1, 1)])
        m = max(4, int(self.L / 0.5))
        for f, d0, d1, deck in ((self.Y2, 0.62, dI, deck), (self.Y1, 0.06, 0.8, "MS_green")):
            k = 3

            def pt(i, j, f=f, d0=d0, d1=d1):
                d = d0 + (d1 - d0) * j / k
                s0, s1 = d * 0.98, self.L - d * 0.98
                return self.at(s0 + (s1 - s0) * i / m, d, f(d) + 0.004)

            P.grid(m, k, pt, lambda i, j: (self.L * i / m / 1.6, j / k * 1.2), deck, down_f)
        for d, y, w, h, mt in ((0.6, self.Y2(0.6) + 0.02, 0.08, 0.09, "MS_salmon"), (0.1, self.Y1(0.1) + 0.03, 0.08, 0.08, "MS_salmon")):
            q = [self.at(d * 0.9 + (self.L - 1.8 * d) * i / m, d, y) for i in range(m + 1)]
            for i in range(m):
                bar(P, q[i], q[i + 1], w, h, mt, ends=False, top=False)
        q = [self.at(0.66 + (self.L - 1.32) * i / m, 0.66, 0) for i in range(m + 1)]
        for i in range(m):
            a, b = q[i], q[i + 1]
            y0, y1 = self.Y2(0.66), self.Y1(0.66)
            P.face2([(a[0], a[1] + y0, a[2]), (b[0], b[1] + y0, b[2]), (b[0], b[1] + y1, b[2]), (a[0], a[1] + y1, a[2])], "MS_salmon")


def lime_ridge(P, path, h, w, cap=0.1, end0=False, end1=False):
    """양성바름 마루: 흰 회벽 몸 + 밑의 기와 줄 + 위를 덮은 수키와"""
    n = len(path) - 1
    side, dist = [], [0.0]
    for i in range(n + 1):
        a, b = path[max(0, i - 1)], path[min(n, i + 1)]
        d = (b[0] - a[0], b[2] - a[2])
        l = math.hypot(*d) or 1
        side.append((-d[1] / l, d[0] / l))
    for i in range(n):
        dist.append(dist[-1] + math.dist(path[i], path[i + 1]))

    def lay(y0, y1, w0, w1, mat, top=False):
        for sg in (1, -1):
            P.grid(n, 1, lambda i, j: (path[i][0] + side[i][0] * (w1 if j else w0) * sg, path[i][1] + (y1 if j else y0), path[i][2] + side[i][1] * (w1 if j else w0) * sg), lambda i, j: (dist[i] / 0.9, j), mat,
                   lambda nn, p, sg=sg: nn[0] * side[n // 2][0] * sg + nn[2] * side[n // 2][1] * sg > 0)
        if top:
            P.grid(n, 1, lambda i, j: (path[i][0] + side[i][0] * w1 * (1 if j else -1), path[i][1] + y1, path[i][2] + side[i][1] * w1 * (1 if j else -1)), lambda i, j: (dist[i] / 0.9, j), mat, up_f)

    lay(-0.14, 0.09, w * 0.62, w * 0.62, "CW_ridge", True)
    lay(0.09, h, w * 0.5, w * 0.42, "MS_lime", True)
    lay(h, h + 0.05, w * 0.56, w * 0.56, "CW_ridge", True)
    P.grid(n, 1, lambda i, j: (path[i][0] + side[i][0] * w * 0.56 * (1 if j else -1), path[i][1] + h, path[i][2] + side[i][1] * w * 0.56 * (1 if j else -1)), lambda i, j: (dist[i] / 0.9, j), "CW_ridge", down_f)
    m = 6
    P.grid(n, m, lambda i, j: (path[i][0] + side[i][0] * math.cos(math.pi * j / m) * cap, path[i][1] + h + 0.05 + math.sin(math.pi * j / m) * cap, path[i][2] + side[i][1] * math.cos(math.pi * j / m) * cap), lambda i, j: (dist[i] / 0.9, j / m), "CW_ridge", up_f)
    for on, i, k in ((end0, 0, 1), (end1, n, n - 1)):
        if not on:
            continue
        a, b = path[i], path[k]
        d = norm((a[0] - b[0], 0, a[2] - b[2]))
        s = side[i]
        q = [(a[0] + s[0] * o + d[0] * 0.02, a[1] + y, a[2] + s[1] * o + d[2] * 0.02) for o, y in ((-w * 0.5, -0.14), (w * 0.5, -0.14), (w * 0.42, h), (-w * 0.42, h))]
        P.face2(q, "MS_lime", [(0, 0), (0.4, 0), (0.4, 1), (0, 1)])
        q = [(a[0] + s[0] * math.cos(math.pi * t / 8) * cap * 1.1 + d[0] * 0.03, a[1] + h + 0.03 + math.sin(math.pi * t / 8) * cap * 1.15, a[2] + s[1] * math.cos(math.pi * t / 8) * cap * 1.1 + d[2] * 0.03) for t in range(9)]
        P.face2(q, "CW_mak", [(0.5 + 0.48 * math.cos(math.pi * t / 8), 0.4 + 0.5 * math.sin(math.pi * t / 8)) for t in range(9)])


def beast(P, p, d, s=1.0):
    """마루 끝의 용머리 (회색 기와). d = 바깥 방향 (x, z)"""
    P.push(math.atan2(-d[1], d[0]), *p)
    pr = [(-0.34, 0.0), (0.2, 0.0), (0.3, 0.12), (0.2, 0.2), (0.36, 0.3), (0.42, 0.46), (0.3, 0.44), (0.24, 0.56), (0.1, 0.62), (0.02, 0.8), (-0.08, 0.62), (-0.2, 0.68), (-0.26, 0.48), (-0.4, 0.42), (-0.3, 0.26)]
    shape(P, [(a * s, b * s) for a, b in pr], -0.13 * s, 0.13 * s, "CW_ridge")
    shape(P, [(a * s * 0.72, b * s * 0.8 + 0.04) for a, b in pr], -0.19 * s, 0.19 * s, "CW_ridge")
    P.pop()


def paths(F, b, dy=0.03):
    """마루 길들: (용마루, [내림마루 넷], [추녀마루 넷])"""
    i, g = b["b"], b["g"]

    def line(f, n):
        return [f(k / n) for k in range(n + 1)]

    def pt(p, q, t):
        x, z = F.xz(b, p, q)
        v = F.S(x, z, F.h(b, p, q, t))
        return (v[0], v[1] + dy, v[2])

    top = line(lambda u: pt(b["a0"] + g + 0.05 + (b["a1"] - b["a0"] - 2 * g - 0.1) * u, 0, 1.0), 16)
    rake, hip = [], []
    for end in (0, 1):
        sg = 1 if end == 0 else -1
        e = b["a0"] if end == 0 else b["a1"]
        for sd in (1, -1):
            t1 = g / i
            rake.append(line(lambda u: pt(e + sg * (g + 0.2), sd * i * (1 - (0.985 + (t1 * 0.98 - 0.985) * u)), 0.985 + (t1 * 0.98 - 0.985) * u), 9))
            hip.append(line(lambda u: pt(e + sg * i * (t1 + (0.05 - t1) * u), sd * i * (1 - (t1 + (0.05 - t1) * u)), t1 + (0.05 - t1) * u), 10))
    return top, rake, hip


def gable_wall(P, F, b, lime):
    """합각: 붉은 박공널 + 벽돌 무늬 벽"""
    i, g = b["b"], b["g"]
    for end in (0, 1):
        sg = 1 if end == 0 else -1
        e = b["a0"] if end == 0 else b["a1"]
        pe, pw = e + sg * (g + 0.02), e + sg * (g + 0.75)
        qm = i * (1 - g / i)
        n = 14

        def top(p, q, dy):
            x, z = F.xz(b, p, q)
            return (x, F.o["ye"] + F.h(b, p, q, 1 - abs(q) / i) + dy, z)

        yb = F.o["ye"] + F.h(b, pw, 0, (g + 0.75) / i) - 0.05
        Q = [-qm + 2 * qm * k / n for k in range(n + 1)]
        tri = [t for t in (top(pw, q, -0.15) for q in Q) if t[1] > yb]
        poly = [(tri[0][0], yb, tri[0][2])] + tri + [(tri[-1][0], yb, tri[-1][2])]
        hh = max(t[1] for t in tri) - yb
        uv = [(0.5 + (p[2] - b["c"]) / (2 * hh), (p[1] - yb) / hh) for p in poly]
        P.face2(poly, "MS_lime" if lime else "MS_brick", uv)
        pb = pe + sg * 0.12
        for q0, q1 in zip(Q, Q[1:]):
            A, B, C, D = top(pb, q0, -0.07), top(pb, q1, -0.07), top(pb, q1, -0.45), top(pb, q0, -0.45)
            P.face2([D, C, B, A], "MS_red", [(0, 0), (0.3, 0), (0.3, 0.3), (0, 0.3)])
            E_, G_ = top(pw, q0, -0.1), top(pw, q1, -0.1)
            P.face2([A, B, G_, E_], "MS_soffit", [(q0, 0), (q1, 0), (q1, 0.5), (q0, 0.5)])


def jongchinbu(P, name, xs, zs, front, sides, rear, gi, colh, two, lime, plate):
    """한옥 한 채. 모형 좌표: 가운데 = 원점, +z = 앞(서쪽 마당). xs·zs = 기둥 자리, zs[-1] 줄은 앞 퇴칸(트임)"""
    F = Field(name)
    b = F.B[0]
    y0 = gi + 0.2
    ct = y0 + colh
    L, B = b["a1"], b["b"]
    # 기단: 장대석 켜쌓기 + 전돌 바닥
    ox, oz = xs[-1] + 1.35, zs[-1] + 1.35
    zb = zs[0] - 1.35
    cube(P, -ox, ox, -1.0, gi - 0.14, zb, oz, "MS_ashlar", (3.0, 1.1), top=False)
    cube(P, -ox - 0.04, ox + 0.04, gi - 0.28, gi, zb - 0.04, oz + 0.04, "MS_jang", 1.3, bottom=True, top=False)
    P.faceup([(-ox - 0.04, gi, zb - 0.04), (ox + 0.04, gi, zb - 0.04), (ox + 0.04, gi, oz + 0.04), (-ox - 0.04, gi, oz + 0.04)], "MS_jeon", [(-ox, zb), (ox, zb), (ox, oz), (-ox, oz)])
    # 기둥: 앞줄(퇴)·둘레
    inner = zs[-2]
    pts = [(x, zs[-1]) for x in xs] + [(x, inner) for x in xs] + [(x, zs[0]) for x in xs] + [(s, z) for s in (xs[0], xs[-1]) for z in zs[1:-2]]
    for x, z in pts:
        stone_base(P, x, z, gi)
        column(P, x, z, y0, ct)
    # 벽
    for i, k in enumerate(front):
        with Wall(P, (xs[i], inner), (xs[i + 1], inner)) as w:
            hall_bay(P, w, k, y0 - 0.02, ct - 0.35)
    for i, k in enumerate(rear):
        with Wall(P, (xs[-1 - i], zs[0]), (xs[-2 - i], zs[0])) as w:
            hall_bay(P, w, k, y0 - 0.02, ct - 0.35)
    for i in range(len(zs) - 2):
        with Wall(P, (xs[0], zs[i]), (xs[0], zs[i + 1])) as w:
            hall_bay(P, w, sides[i], y0 - 0.02, ct - 0.35)
        with Wall(P, (xs[-1], zs[i + 1]), (xs[-1], zs[i])) as w:
            hall_bay(P, w, sides[i], y0 - 0.02, ct - 0.35)
    # 퇴칸 툇마루 귀틀(앞줄 기둥 사이 붉은 하인방), 안쪽 막음
    for i in range(len(xs) - 1):
        cube(P, xs[i] + 0.18, xs[i + 1] - 0.18, y0 - 0.14, y0 + 0.2, zs[-1] - 0.08, zs[-1] + 0.08, "MS_red", 1.2, bottom=True)
    cube(P, xs[0] + 0.15, xs[-1] - 0.15, gi, ct + 0.2, zs[0] + 0.2, inner - 0.2, "MS_dark", top="MS_dark")
    # 창방·장여·도리 + 소로 + 익공
    rows = [("s", [(x, zs[-1]) for x in xs]), ("n", [(x, zs[0]) for x in xs[::-1]]), ("e", [(xs[-1], z) for z in zs[::-1]]), ("w", [(xs[0], z) for z in zs])]
    h2 = 0.82 if two else 0.55
    bm = "MS_beam" if two else "MS_beamP"  # 옥첩당은 먹줄·분줄만 그은 긋기단청
    ob = {"s": (0, 1), "n": (0, -1), "e": (1, 0), "w": (-1, 0)}
    dr = ct + h2 + 0.16
    for d, q in rows:
        for p0, p1 in zip(q, q[1:]):
            with Wall(P, p0, p1) as w:
                beam_uv(P, 0.1, w - 0.1, ct - 0.33, ct + 0.02, -0.1, 0.1, bm)
                quad(P, 0, ct + 0.02, w, ct + h2 - 0.2, 0.0, "MS_redP", uv=[(0.1, 0.2), (0.9, 0.2), (0.9, 0.8), (0.1, 0.8)])
                beam_uv(P, 0, w, ct + h2 - 0.22, ct + h2, -0.07, 0.07, bm)
                m = 5
                for i in range(1, m):  # 소로와 화반
                    x = w * i / m
                    cube(P, x - 0.09, x + 0.09, ct + h2 - 0.34, ct + h2 - 0.22, -0.11, 0.11, "MS_green", 1, bottom=True)
                    if two and i in (2, 3):
                        continue
                if two:
                    x = w / 2
                    shape(P, [(x - 0.3, ct + 0.02), (x + 0.3, ct + 0.02), (x + 0.2, ct + 0.24), (x + 0.26, ct + 0.44), (x - 0.26, ct + 0.44), (x - 0.2, ct + 0.24)], -0.05, 0.05, "MS_ikgong")
                rod(P, (-0.1, dr, 0), (w + 0.1, dr, 0), 0.16, 10, "MS_green", "CW_woodEnd", cap1="CW_woodEnd")
        for x, z in q:
            corner = (x in (xs[0], xs[-1])) and z in (zs[0], zs[-1])
            ikgong(P, x, z, ct - 0.27 if two else ct - 0.27, d, two)
            if corner:
                continue
            cube(P, x - 0.2, x + 0.2, ct + 0.0, ct + 0.13, z - 0.2, z + 0.2, "MS_green", 1, bottom=True)
        del ob[d]
    # 퇴칸: 안벽 윗단(붉은 널 + 회벽)과 드러난 서까래 천장
    E0 = DanEave(F, (-L, B), (L, B), (0, -1), wall=B - zs[-1], step=0.31)
    slope = lambda z: F.o["ye"] + E0.Y2(B - z)  # noqa: E731
    with Wall(P, (xs[0], inner), (xs[-1], inner)) as w:
        cube(P, 0, w, ct - 0.35, ct - 0.02, -0.1, 0.1, "MS_green", 1.2, bottom=True, sides="s")
        quad(P, 0, ct - 0.02, w, ct + 0.42, 0.0, "MS_red", 1.2)
        quad(P, 0, ct + 0.42, w, slope(inner) - 0.02, 0.0, "MS_lime", 1.2)
    n = max(4, round((xs[-1] - xs[0]) / 0.31))
    for i in range(n + 1):
        x = xs[0] + (xs[-1] - xs[0]) * i / n
        rod(P, (x, slope(inner + 0.02) - 0.075, inner + 0.02), (x, slope(zs[-1] + 0.3) - 0.075, zs[-1] + 0.3), 0.075, 7, "MS_green", False)
    P.face2([(xs[0], slope(inner), inner), (xs[-1], slope(inner), inner), (xs[-1], slope(zs[-1] + 0.3), zs[-1] + 0.3), (xs[0], slope(zs[-1] + 0.3), zs[-1] + 0.3)], "MS_soffit", [(0, 0), (9, 0), (9, 1), (0, 1)])
    for x, a in ((xs[0], -1), (xs[-1], 1)):  # 퇴칸 옆 윗단
        P.face2([(x, ct + h2 - 0.2, inner), (x, ct + h2 - 0.2, zs[-1]), (x, slope(zs[-1]), zs[-1]), (x, slope(inner), inner)], "MS_lime", [(0, 0), (1, 0), (1, 0.4), (0, 1)])
    # 퇴보(앞줄과 안줄을 잇는 보)
    for x in xs:
        cube(P, x - 0.11, x + 0.11, ct - 0.1, ct + 0.32, inner, zs[-1], "MS_green", 1, bottom=True)
    # 처마
    for A, C, nn, wall in (((-L, B), (L, B), (0, -1), B - zs[-1]), ((L, -B), (-L, -B), (0, 1), B + zs[0]), ((L, B), (L, -B), (-1, 0), L - xs[-1]), ((-L, -B), (-L, B), (1, 0), L - xs[-1])):
        DanEave(F, A, C, nn, wall=wall, step=0.31).build(P)
    for cx, cz, sx, sz, lift in F.o["corners"]:  # 추녀·사래
        ye = F.o["ye"] + lift
        X, _, Z = F.corner(cx, cz)

        def at(d, y, cx=cx, cz=cz, sx=sx, sz=sz, ye=ye, X=X, Z=Z):
            q = max(0.0, 1 - d / 2.6) ** 2
            return (cx + sx * d + X * q, ye + y, cz + sz * d + Z * q)

        w = L - xs[-1]
        bar(P, at(w + 0.7, -0.22), at(1.0, -0.3), 0.24, 0.34, "MS_green", ends=False)
        bar(P, at(1.0, -0.3), at(0.42, -0.26), 0.24, 0.32, "MS_green")
        bar(P, at(1.4, -0.14), at(0.08, -0.12), 0.2, 0.2, "MS_green")
    # 마루
    top, rake, hip = paths(F, b)
    gable_wall(P, F, b, lime)
    if lime:
        lime_ridge(P, top, 0.62, 0.42, 0.11, True, True)
        for q in rake:
            lime_ridge(P, q, 0.4, 0.34, 0.09, False, True)
        for q in hip:
            lime_ridge(P, q, 0.34, 0.34, 0.09, False, True)
        for i, s in ((0, -1), (-1, 1)):
            beast(P, (top[i][0] - s * 0.22, top[i][1] + 0.62, top[i][2]), (s, 0), 0.85)
        for q in rake:
            d = norm((0, 0, q[-1][2] - q[0][2]))
            beast(P, (q[-1][0], q[-1][1] + 0.38, q[-1][2] - d[2] * 0.2), (0, d[2]), 0.72)
    else:
        ridge(P, top, 7, 0.32, 0.058, 0.09, end0=0.26, end1=0.26)
        for q in rake + hip:
            ridge(P, q, 4, 0.26, 0.052, 0.085, end1=0.2)
        for i, s in ((0, -1), (-1, 1)):
            beast(P, (top[i][0] - s * 0.3, top[i][1] + 0.5, top[i][2]), (s, 0), 0.62)
    # 현판: 처마 밑에 앞으로 기울여 닮
    w, h, v0 = plate
    y, z, lean = ct + (0.02 if two else 0.12), zs[-1] + (0.6 if two else 0.52), 0.42
    q = [(-w / 2, y - h / 2, z), (w / 2, y - h / 2, z), (w / 2, y + h / 2, z + lean), (-w / 2, y + h / 2, z + lean)]
    P.face(q, "MS_board", [(0, v0), (1, v0), (1, v0 + 0.5), (0, v0 + 0.5)])
    for a, c in zip(q, q[1:] + q[:1]):
        bar(P, a, c, 0.09, 0.09, "MS_black")
    P.face(q[::-1], "MS_black")
    return ct


def stairs(P, x0, x1, z, h, n=3, run=0.34):
    for k in range(n):
        cube(P, x0, x1, -0.3, h * (n - k) / (n + 1), z, z + run * (k + 1), "MS_jang", 1.3, sides="sew")


def centered(spans):
    x = [-sum(spans) / 2]
    for s in spans:
        x.append(x[-1] + s)
    return x


def hanok():
    P = Part("UHan")
    H1, H2 = SP["hanok"]
    # 경근당: 7칸 × 5칸, 이익공, 양성바름
    P.push(math.radians(H1["ry"]), H1["at"][0], 0, H1["at"][1])
    xs = centered([2.35, 3.15, 3.25, 3.4, 3.25, 3.15, 2.35])
    zs = [-5.2, -3.1, -1.0, 1.1, 3.2, 5.2]
    jongchinbu(P, "mmca-gyeonggeun", xs, zs, ["win2", "win", "door", "door", "door", "win", "win2"], ["wall", "win", "win", "wall"], ["wall", "win", "win", "door", "win", "win", "wall"], 1.08, 3.2, True, True, (2.5, 0.95, 0.5))
    # 월대
    cube(P, -7.9, 7.9, -1.0, 0.62, 6.55, 12.1, "MS_ashlar", (3.0, 1.1), top=False)
    cube(P, -7.95, 7.95, 0.56, 0.78, 6.5, 12.15, "MS_jang", 1.3, bottom=True, top="MS_slab")
    for a, c in ((-1.6, 1.6),):
        stairs(P, a, c, 6.6, 1.08 - 0.0, 2)
        cube(P, a, c, 0.78, 0.94, 6.55, 7.0, "MS_jang", 1.3)
    for a, c in ((-5.4, -3.2), (3.2, 5.4)):
        for k in range(3):
            cube(P, a, c, -0.2, 0.2 * (3 - k), 12.1 + 0.36 * k, 12.1 + 0.36 * (k + 1), "MS_jang", 1.3)
    # 이음 복도 (두 채 사이)
    F = Field("mmca-link")
    b = F.B[0]
    x0, x1, z0, z1 = 10.7, 19.0, -7.2, -4.0
    cube(P, x0, x1, -1.0, 0.62, z0 - 0.7, z1 + 0.7, "MS_ashlar", (3.0, 1.1), top="MS_jeon")
    cs = [x0 + 0.9, x0 + 3.5, x0 + 6.1, x1 - 0.4]
    for x in cs:
        for z in (z0, z1):
            column(P, x, z, 0.62, 2.95, 0.13, 10)
    for i in range(3):
        with Wall(P, (cs[i], z1), (cs[i + 1], z1)) as w:
            hall_bay(P, w, "win" if i != 1 else "door", 0.62, 2.95)
            beam_uv(P, 0, w, 2.7, 2.95, -0.08, 0.08, "MS_beamP")
        with Wall(P, (cs[i + 1], z0), (cs[i], z0)) as w:
            hall_bay(P, w, "wall", 0.62, 2.95)
            beam_uv(P, 0, w, 2.7, 2.95, -0.08, 0.08, "MS_beamP")
    for z, s in ((b["c"] + b["b"], -1), (b["c"] - b["b"], 1)):
        A, C = ((b["a0"], z), (b["a1"], z)) if s < 0 else ((b["a1"], z), (b["a0"], z))
        E_ = Eave(F, A, C, (0, s), False, False, wall=0.75, step=0.3)
        E_.build(P, deck="MS_soffit")
    ridge(P, [(x0 + (x1 - x0) * k / 6, F.o["ye"] + b["H"] + 0.02, b["c"]) for k in range(7)], 4, 0.26)
    P.pop()
    # 옥첩당: 5칸 × 3칸, 초익공
    P.push(math.radians(H2["ry"]), H2["at"][0], 0, H2["at"][1])
    xs = centered([3.0, 3.1, 3.4, 3.1, 3.0])
    zs = [-3.45, -0.8, 1.65, 3.45]
    jongchinbu(P, "mmca-okcheop", xs, zs, ["win", "door", "door", "door", "win"], ["win", "wall"], ["wall", "win", "door", "win", "wall"], 0.75, 2.9, False, False, (2.1, 0.92, 0.0))
    cube(P, -1.5, 1.5, -0.3, 0.95, 3.75, 4.2, "MS_jang", 1.3)
    for a in (-6.2, -1.3, 3.8):
        stairs(P, a, a + 2.4, 4.8, 0.75, 2)
    P.pop()
    P.finish()


# ───────────────────────── 5. 마당과 땅 ─────────────────────────

def plan(*pts):
    """배치도에서 읽은 자리(그림 좌표) → 모형 (x, z)"""
    return [((503.3 - y / 3) / 3.708, (x / 3 - 335) / 3.708) for x, y in pts]


def sm(a, b, v):
    t = max(0.0, min(1.0, (v - a) / (b - a)))
    return t * t * (3 - 2 * t)


def north_y(x, z=0):
    """북쪽 골목: 서쪽 0 → 동쪽 윗마당 높이"""
    return UP * sm(8, 66, x)


def clip_cell(poly, x0, x1, z0, z1):
    q = poly
    for ax, lim, sg in ((0, x0, 1), (0, x1, -1), (1, z0, 1), (1, z1, -1)):
        out = []
        for i in range(len(q)):
            a, b = q[i - 1], q[i]
            da, db = (a[ax] - lim) * sg, (b[ax] - lim) * sg
            if (da >= 0) != (db >= 0):
                t = da / (da - db)
                out.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
            if db >= 0:
                out.append(b)
        q = out
        if len(q) < 3:
            return []
    return q


def edge_d(poly, x, z):
    d = 1e9
    for i in range(len(poly)):
        (ax, az), (bx, bz) = poly[i - 1], poly[i]
        vx, vz = bx - ax, bz - az
        t = max(0.0, min(1.0, ((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz or 1)))
        d = min(d, math.hypot(ax + vx * t - x, az + vz * t - z))
    return d


def land(P, poly, hf, mat, s=4.0, step=4.0, smooth=False):
    """다각형 땅판: 격자로 잘라 높이 hf(x, z) 를 입힘"""
    x0, x1 = min(p[0] for p in poly), max(p[0] for p in poly)
    z0, z1 = min(p[1] for p in poly), max(p[1] for p in poly)
    i0, i1, j0, j1 = math.floor(x0 / step), math.ceil(x1 / step), math.floor(z0 / step), math.ceil(z1 / step)
    for i in range(i0, i1):
        for j in range(j0, j1):
            q = clip_cell(poly, i * step, (i + 1) * step, j * step, (j + 1) * step)
            r = []
            for p in q:  # 겹친 점 없애기
                if not r or math.dist(p, r[-1]) > 1e-3:
                    r.append(p)
            if len(r) > 1 and math.dist(r[0], r[-1]) < 1e-3:
                r.pop()
            a = abs(sum(r[k - 1][0] * r[k][1] - r[k][0] * r[k - 1][1] for k in range(len(r)))) / 2 if len(r) > 2 else 0
            if a < 1e-3:
                continue
            f = P.faceup([(x, hf(x, z), z) for x, z in r], mat, [(x / s, z / s) for x, z in r])
            if f and smooth:
                f.smooth = True


def smooth_curve(pts, n=5, closed=True):
    """꺾인 윤곽을 부드럽게 (캣멀롬)"""
    out, m = [], len(pts)
    for i in range(m if closed else m - 1):
        p = [pts[(i + k) % m] if closed else pts[max(0, min(m - 1, i + k))] for k in (-1, 0, 1, 2)]
        for k in range(n):
            t = k / n
            out.append(tuple(0.5 * (2 * p[1][c] + (p[2][c] - p[0][c]) * t + (2 * p[0][c] - 5 * p[1][c] + 4 * p[2][c] - p[3][c]) * t * t + (3 * p[1][c] - p[0][c] - 3 * p[2][c] + p[3][c]) * t ** 3) for c in (0, 1)))
    return out if closed else out + [pts[-1]]


def soft(pts, curved, n=3):
    """curved 번호의 꼭짓점만 깎아 둥글림 (나머지 모서리는 그대로)"""
    q = [(p, i in curved) for i, p in enumerate(pts)]
    for _ in range(n):
        out = []
        for i, (p, s) in enumerate(q):
            if not s:
                out.append((p, False))
                continue
            a, b = q[i - 1][0], q[(i + 1) % len(q)][0]
            out += [((p[0] * 0.75 + a[0] * 0.25, p[1] * 0.75 + a[1] * 0.25), True), ((p[0] * 0.75 + b[0] * 0.25, p[1] * 0.75 + b[1] * 0.25), True)]
        q = out
    return [p for p, _ in q]


def weld(P):
    hg.hk.bmesh.ops.remove_doubles(P.bm, verts=P.bm.verts, dist=0.002)


LAWNS_UP = {
    "jcb": soft(plan((762, 918), (762, 650), (790, 580), (860, 515), (985, 498), (1055, 405), (1110, 380), (1190, 376), (1290, 396), (1360, 450), (1360, 487), (1112, 487), (1112, 850), (1150, 850), (1150, 918)), {1, 2, 3, 4, 5, 6, 7, 8, 9}),
    "lib": soft(plan((474, 215), (560, 128), (655, 72), (690, 130), (700, 360), (742, 490), (706, 600), (690, 700), (690, 812), (650, 812), (650, 512), (474, 512)), {0, 1, 2, 3, 4, 5, 6, 7}),
    "ne": soft(plan((50, 108), (640, 74), (560, 122), (470, 200), (372, 188), (372, 205), (85, 205), (50, 275)), {2, 3}),
    "east": soft(plan((735, 62), (1262, 22), (1306, 70), (1306, 205), (1300, 205), (1296, 78), (1040, 84), (1033, 142), (735, 146)), {1, 2}),
    "box": plan((1405, 22), (1735, 4), (1680, 420), (1640, 430), (1640, 360), (1606, 360), (1606, 86), (1405, 86)),
    "tri": soft(plan((1262, 350), (1300, 310), (1380, 262), (1386, 428), (1330, 392)), {0, 1, 4}),
}


def grounds():
    up = lambda x, z: UP  # noqa: E731
    # ── 앞마당: 화강석 조각보 포장
    P = Part("GPave")
    front = [(-21.5, -92), (-24.5, -40), (-27, 0), (-24, 50), (-19.5, 92), (15.1, 92), (15.1, -20.4), (10.9, -20.4), (10.9, -56.7), (0.0, -56.7), (0.0, -92)]
    land(P, front, lambda x, z: 0.0, "MS_pave", 4.8, 12)
    land(P, [(0, -92), (66, -92), (66, -56.7), (0, -56.7)], north_y, "MS_pave", 4.8, 4)
    rng = 11
    for i in range(46):  # 짙은 돌·베이지 돌 조각
        x, z = -22 + R(rng + i * 3) * 32, -88 + R(rng + i * 7) * 176
        w, d = 1.6 + R(i * 5) * 3.8, 1.2 + R(i * 11) * 3.2
        if not all(-22.5 < a < (10 if -52 < b < -21 else -0.5 if b < 0 else -3) for a in (x - w / 2, x + w / 2) for b in (z - d / 2, z + d / 2)):
            continue
        if 28 < z < 64 and x > -10:
            continue
        P.faceup([(x - w / 2, 0.012 + i * 1e-4, z - d / 2), (x + w / 2, 0.012 + i * 1e-4, z - d / 2), (x + w / 2, 0.012 + i * 1e-4, z + d / 2), (x - w / 2, 0.012 + i * 1e-4, z + d / 2)], "MS_paveD" if R(i * 17) < 0.55 else "MS_paveT",
                 [(x / 3, z / 3), ((x + w) / 3, z / 3), ((x + w) / 3, (z + d) / 3), (x / 3, (z + d) / 3)])
    # ── 열린 마당: 큰 돌판과 사이 잔디
    land(P, [(15.1, -20.4), (53.2, -20.4), (53.2, 18.6), (15.1, 18.6)], lambda x, z: 0.01, "MS_madang", 5.4, 12)
    # ── 문 안쪽 오르막길
    land(P, [(10.9, -28.4), (35.7, -28.4), (35.7, -21.7), (10.9, -21.7)], lambda x, z: ramp_y(x) + 0.015, "MS_pave", 4.8, 2)
    land(P, [(35.7, -32.1), (59.8, -32.1), (59.8, -20.8), (35.7, -20.8)], lambda x, z: ramp_y(x) + 0.015, "MS_pave", 4.8, 2)
    # ── 도서관마당: 포장 위 나무 아홉 그루 자리
    land(P, [(66, -92), (110.6, -92), (110.6, -56.7), (81.5, -56.7), (81.5, -80), (66, -80)], up, "MS_pave", 4.8, 8)
    # ── 짐 싣는 마당
    land(P, [(15.1, 85.5), (62, 85.5), (62, 96), (15.1, 92)], lambda x, z: 3.7 * sm(10, 95, x) * 0.55, "MS_conc", 4, 6)
    P.finish()

    # ── 윗마당: 마사토
    P = Part("GYard")
    zone = [(53.2, -20.4), (59.8, -20.4), (59.8, -32.7), (89.7, -32.7), (89.7, -48.3), (118.7, -48.3), (118.7, -56.6), (110.6, -56.6), (110.6, -92), (127, -92), (128, -60), (130, -28), (132.6, 32), (134, 60), (92, 60), (92, 9.9), (59.3, 9.9), (59.3, 18.4), (53.2, 18.4)]
    yard = lambda x, z: UP - 0.02 + 0.05 * math.sin(x * 0.21 + z * 0.13) * math.cos(z * 0.17)  # noqa: E731
    land(P, zone, yard, "MS_masato", 6.0, 3, True)
    weld(P)
    P.finish()

    # ── 잔디: 가장자리에서 부드럽게 솟는 언덕
    P = Part("GLawn")

    def mound(poly, h, base, reach=6.0, n=4, curve=True):
        q = smooth_curve(poly, n) if curve else poly
        land(P, q, lambda x, z: base(x, z) + 0.05 + h * sm(0, reach, edge_d(q, x, z)) + 0.03 * math.sin(x * 0.9 + z * 0.5) * min(1, edge_d(q, x, z)), "MS_lawn", 5.0, 1.6, True)

    zero = lambda x, z: 0.0  # noqa: E731
    mound(LAWNS_UP["jcb"], 0.85, up, 7, 4, False)
    mound(LAWNS_UP["lib"], 0.6, up, 7, 4, False)
    for k in ("ne", "east", "box", "tri"):
        mound(LAWNS_UP[k], 0.35, up, 4, 4, False)
    mound(plan((330, 1640), (345, 1590), (420, 1520), (480, 1508), (600, 1540), (690, 1640), (728, 1718), (600, 1712), (470, 1700), (345, 1690)), 1.35, zero, 7.5)
    mound(plan((745, 1440), (778, 1390), (818, 1420), (870, 1520), (850, 1560), (800, 1575), (760, 1530)), 0.4, zero, 3)
    mound(soft(plan((932, 1728), (990, 1632), (1100, 1628), (1392, 1628), (1388, 1672), (1180, 1722), (1000, 1732)), {0, 1, 4, 5, 6}), 0.55, zero, 4, 4, False)
    mound(plan((2, 1530), (60, 1560), (130, 1565), (205, 1520), (200, 1640), (160, 1672), (2, 1672)), 0.5, zero, 4, 3)
    mound(plan((1700, 1555), (1700, 1512), (1962, 1512), (1962, 1360), (2020, 1360), (2020, 1555)), 0.2, zero, 2, 4, False)
    for a, b, c, d in ((8, 53, -88.5, -81.5),):
        mound([(a, c), (b, c), (b, d), (a, d)], 0.2, north_y, 2, 4, False)
    mound([(67, -90), (106, -90), (106, -83), (67, -83)], 0.25, up, 2, 4, False)
    for i in range(3):
        for j in range(3):
            x, z = plan((143 + 71 * i, 362 + 82 * j))[0]
            mound([(x + math.cos(k * 0.5236) * 2.9, z + math.sin(k * 0.5236) * 2.9) for k in range(12)], 0.18, up, 1.5, 4, False)
    # 가라앉은 마당 바닥
    land(P, [(35.7, -56.6), (62.4, -56.6), (62.4, -32.4), (35.7, -32.4)], lambda x, z: -3.6, "MS_court", 5, 6)
    land(P, [(40, -53), (57, -53), (57, -37), (40, -37)], lambda x, z: -3.55 + 0.35 * sm(0, 3, min(x - 40, 57 - x, z + 53, -37 - z)), "MS_lawn", 5, 2, True)
    weld(P)
    P.finish()

    # ── 돌길: 크기가 제각각인 화강석 널돌을 줄지어
    P = Part("GPath")
    line = smooth_curve(plan((724, 912), (722, 760), (738, 610), (795, 505), (890, 442), (1000, 418), (1066, 362), (1150, 336), (1260, 350), (1352, 402), (1392, 452)), 14, False)
    d = [0.0]
    for a, b in zip(line, line[1:]):
        d.append(d[-1] + math.dist(a, b))

    def along(s):
        for i in range(len(line) - 1):
            if s <= d[i + 1] or i == len(line) - 2:
                t = (s - d[i]) / max(1e-6, d[i + 1] - d[i])
                a, b = line[i], line[i + 1]
                l = math.dist(a, b) or 1
                return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t), ((b[0] - a[0]) / l, (b[1] - a[1]) / l)

    s, row = 0.2, 0
    while s < d[-1] - 0.4:
        L = 0.5 + R(row * 3 + 1) * 0.3
        half = 1.75 + 0.35 * math.sin(row * 0.31)
        v = -half - R(row * 7) * 0.7
        k = 0
        while v < half + R(row * 5 + 2) * 0.6:
            w = 0.42 + R(row * 13 + k * 5) * 0.8
            if not (abs(v) > half * 0.8 and R(row * 17 + k * 3) < 0.3):
                g = 0.045
                q = []
                for ss, vv in ((s + g, v + g), (s + L - g, v + g), (s + L - g, v + w - g), (s + g, v + w - g)):
                    c, u = along(min(d[-1], ss))
                    q.append((c[0] - u[1] * vv, c[1] + u[0] * vv))
                y = UP + 0.045 + 0.018 * R(row * 19 + k * 7)
                uv0 = (R(row + k * 9), R(row * 3 + k))
                P.faceup([(x, y, z) for x, z in q], "MS_slab", [(uv0[0] + a, uv0[1] + b) for a, b in ((0, 0), (L, 0), (L, w), (0, w))])
                for i in range(4):
                    a, b = q[i - 1], q[i]
                    P.face2([(a[0], y - 0.09, a[1]), (b[0], y - 0.09, b[1]), (b[0], y, b[1]), (a[0], y, a[1])], "MS_slab", [(0, 0), (0.5, 0), (0.5, 0.05), (0, 0.05)])
            v += w
            k += 1
        s += L
        row += 1
    P.finish()

    # ── 옹벽·난간·카페
    P = Part("GWall")
    with Wall(P, (35.7, -20.4), (53.2, -20.4)) as w:  # 막돌 벽
        holed(P, w, -0.2, 4.95, [(14.2, 16.9, 0.35, 1.2), (0.0, 1.9, 0.55, 0.85)], "MS_rubble", 2.4, 0.4, "MS_dark")
        for a, b, c, e in ((14.2, 16.9, 0.35, 1.2), (0.0, 1.9, 0.55, 0.85)):
            quad(P, a, c, b, e, -0.4, "MS_dark")
        cube(P, 0, w, 4.95, 5.03, -0.45, 0.02, "MS_metal", bottom=True)
        quad(P, 0, 0, w, 5.0, -0.42, "MS_rubble", 2.4, back=True)
        cube(P, 11.9, 12.7, 0, 1.0, 0.1, 0.3, "MS_white", 3)
    with Wall(P, (53.2, -20.4), (53.2, 18.0)) as w:  # 잔디 밑 카페: 흰 블라인드 유리
        curtain(P, 0.25, w - 0.2, (0.06, 0.85, 3.55), 30, -0.25, "MS_blind", "MS_frame", 0.075, 0.2, seed=91, kinds=("MS_glass", "MS_blind"))
        cube(P, 0, w, 3.55, 3.95, -0.3, 0.02, "MS_wood", (1.6, 0.4), bottom=True, sides="s")
        cube(P, 0, w, 3.95, UP + 0.12, -0.7, 0.45, "MS_stone", 1.4, bottom=True)
        for k in range(17):
            a, b = w * k / 17 + 0.03, w * (k + 1) / 17 - 0.03
            quad(P, a, UP + 0.16, b, UP + 1.15, 0.1, "MS_glass", uv=[(0.01, 0), (0.12, 0), (0.12, 1), (0.01, 1)])
            quad(P, a, UP + 0.16, b, UP + 1.15, 0.09, "MS_glass", uv=[(0.01, 0), (0.12, 0), (0.12, 1), (0.01, 1)], back=True)
        bar(P, (0, UP + 1.18, 0.1), (w, UP + 1.18, 0.1), 0.05, 0.05, "MS_rail", ends=False)
    # 오르막길 북쪽 흰 난간벽 (가라앉은 마당 쪽)
    n = 10
    for i in range(n):
        a, b = 35.7 + 24.1 * i / n, 35.7 + 24.1 * (i + 1) / n
        for z, sg in ((-32.1, 1), (-32.4, -1)):
            q = [(a, ramp_y(a) - 0.1, z), (b, ramp_y(b) - 0.1, z), (b, ramp_y(b) + 1.05, z), (a, ramp_y(a) + 1.05, z)]
            P.face(q if sg > 0 else q[::-1], "MS_white", [(0, 0), (0.8, 0), (0.8, 0.4), (0, 0.4)])
        P.faceup([(a, ramp_y(a) + 1.05, -32.4), (b, ramp_y(b) + 1.05, -32.4), (b, ramp_y(b) + 1.05, -32.1), (a, ramp_y(a) + 1.05, -32.1)], "MS_metal")
    # 가라앉은 마당 벽 (안쪽을 봄)
    for a, b, y1 in (((35.72, -32.4), (35.72, -56.6), 0.3), ((62.4, -32.42), (35.7, -32.42), UP - 0.1), ((35.7, -56.58), (62.4, -56.58), UP + 0.2)):
        with Wall(P, a, b) as w:
            quad(P, 0, -3.7, w, y1, 0, "MS_conc", 3)
    with Wall(P, (62.38, -56.6), (62.38, -32.4)) as w:
        curtain(P, 0, w, (-3.6, -0.4, UP + 2.5), 12, 0, "MS_glass", seed=95)
    # 윗마당 둘레 돌담 (동·북·남)
    edge = [(66, -92.05), (127, -92.05), (128.05, -60), (130.05, -28), (132.65, 32), (134.05, 60.05), (92, 60.05)]
    for a, b in zip(edge, edge[1:]):
        with Wall(P, b, a) as w:
            quad(P, 0, -1.2, w, UP + 0.02, 0, "MS_ashlar", (3.0, 1.1))
            cube(P, 0, w, UP - 0.1, UP + 0.32, -0.35, 0.03, "MS_stone", 1.3, bottom=True)
    with Wall(P, (92, 60.05), (92, 42.9)) as w:
        quad(P, 0, -1, w, UP, 0, "MS_conc", 3)
    # 앞마당 판 둘레 (지도 땅 위로 조금 뜬 턱을 가림)
    f = front
    for a, b in zip(f[:5], f[1:6]):
        with Wall(P, a, b) as w:
            quad(P, 0, -0.9, w, 0.0, 0, "MS_stone", 1.3)
    with Wall(P, (66, -92), (-21.5, -92)) as w:
        for i in range(24):
            a, b = w * i / 24, w * (i + 1) / 24
            P.face([(a, -0.9, 0), (b, -0.9, 0), (b, north_y(66 - b), 0), (a, north_y(66 - a), 0)], "MS_stone", [(a, 0), (b, 0), (b, 1), (a, 1)])
    P.finish()


# ───────────────────────── 6. 소품 ─────────────────────────

def bamboo(P, x, y, z, h, seed):
    for k in range(7):
        a, r = R(seed + k) * 6.28, 0.28 * R(seed + k * 3)
        px, pz = x + math.cos(a) * r, z + math.sin(a) * r
        hh = h * (0.7 + 0.3 * R(seed + k * 7))
        lean = 0.12
        tx, tz = px + math.cos(a) * lean * hh, pz + math.sin(a) * lean * hh
        bar(P, (px, y, pz), (tx, y + hh, tz), 0.022, 0.022, "MS_plant", ends=False)
        for i in range(9):
            t = 0.3 + 0.7 * i / 9
            c = (px + (tx - px) * t, y + hh * t, pz + (tz - pz) * t)
            b = R(seed * 3 + k * 11 + i * 5) * 6.28
            l = 0.3 + 0.16 * R(k + i)
            d, s = (math.cos(b), math.sin(b)), 0.05
            tip = (c[0] + d[0] * l, c[1] - 0.05 + 0.12 * R(i * 3 + k), c[2] + d[1] * l)
            m = lerp(c, tip, 0.45)
            P.face2([c, (m[0] - d[1] * s, m[1] + 0.03, m[2] + d[0] * s), tip, (m[0] + d[1] * s, m[1] + 0.03, m[2] - d[0] * s)], "MS_plant", [(0, 0), (0.5, 0), (1, 1), (0, 0.5)])


def lamp(P, x, y, z, h=3.9):
    cube(P, x - 0.12, x + 0.12, y - 0.2, y + 0.1, z - 0.12, z + 0.12, "MS_stone")
    bar(P, (x, y, z), (x, y + h, z), 0.09, 0.09, "MS_frame", ends=False)
    bar(P, (x, y + h, z - 0.55), (x, y + h, z + 0.55), 0.22, 0.08, "MS_frame")
    cube(P, x - 0.09, x + 0.09, y + h - 0.055, y + h - 0.045, z - 0.5, z + 0.5, "MS_lit", top=False, bottom=True)


def things():
    P = Part("Things")
    # 전시 걸개 석 장
    with Wall(P, (10.9, -52.0), (10.9, -20.4)):
        for k, (a, b) in enumerate(((0.5, 4.5), (4.8, 8.8), (9.1, 13.1))):
            quad(P, a, 3.75, b, 12.2, 0.17, "MS_banner", uv=[(k / 3 + 0.002, 0), ((k + 1) / 3 - 0.002, 0), ((k + 1) / 3 - 0.002, 1), (k / 3 + 0.002, 1)])
            for y in (3.72, 12.2):
                cube(P, a, b, y - 0.03, y + 0.03, 0.09, 0.2, "MS_frame", bottom=True)
    # 대나무 화분
    for i in range(12):
        z = -51.0 + i * 1.75 if i < 6 else -36.6 + (i - 6) * 1.5
        if z > -28.8:
            break
        cube(P, 9.9, 10.8, 0, 0.62, z - 0.42, z + 0.42, "MS_wood", (1.6, 0.4))
        P.faceup([(9.95, 0.625, z - 0.38), (10.75, 0.625, z - 0.38), (10.75, 0.625, z + 0.38), (9.95, 0.625, z + 0.38)], "MS_bark")
        bamboo(P, 10.35, 0.6, z, 2.1, i * 13 + 3)
    # 이름 기둥: 짙은 회색 네모 기둥에 세로 글씨
    P.push(math.radians(-62), -7.2, 0, -14.6)
    cube(P, -0.95, 0.95, 0, 5.3, -0.45, 0.45, "MS_frame", 3)
    quad(P, -0.95, 0, 0.95, 5.3, 0.456, "MS_pylon", uv=[(0, 0), (1, 0), (1, 1), (0, 1)])
    P.pop()
    # 벤치
    for x, z, a in ((7.2, -53.5, 0.2), (-14.5, -4, 1.4), (-14.8, 8, 1.5), (-16.5, 64, 1.5)):
        P.push(a, x, 0, z)
        cube(P, -1.1, 1.1, 0.36, 0.45, -0.24, 0.24, "MS_wood", (1.6, 0.4), bottom=True)
        for s in (-0.8, 0.72):
            cube(P, s, s + 0.08, 0, 0.36, -0.2, 0.2, "MS_frame", top=False)
        P.pop()
    # 잔디 언덕을 두른 낮은 말뚝과 줄
    for poly in (plan((345, 1590), (420, 1517), (480, 1504), (600, 1536), (694, 1636), (732, 1718)), plan((1000, 1624), (1100, 1620), (1250, 1620), (1390, 1620)), plan((775, 1384), (822, 1416), (876, 1520))):
        q = smooth_curve(poly, 4, False)
        for a, b in zip(q, q[1:]):
            bar(P, (a[0], 0, a[1]), (a[0], 0.62, a[1]), 0.03, 0.03, "MS_rail", ends=False)
            mid = ((a[0] + b[0]) / 2, 0.47, (a[1] + b[1]) / 2)
            bar(P, (a[0], 0.58, a[1]), mid, 0.018, 0.018, "MS_rope", ends=False)
            bar(P, mid, (b[0], 0.58, b[1]), 0.018, 0.018, "MS_rope", ends=False)
    # 회청색 화살 모양 길잡이
    P.push(0.9, 3.4, 0, -46.5)
    shape(P, [(-0.8, 0.95), (0.2, 0.95), (-0.12, 1.55), (0.12, 1.7), (0.75, 0.8), (0.12, 0.0), (-0.14, 0.12), (0.2, 0.62), (-0.8, 0.62)], -0.04, 0.04, "MS_frame")
    P.pop()
    # 열린 마당 가장자리 긴 돌 의자
    for x0 in (20.5, 26.5):
        cube(P, x0, x0 + 4.2, 0, 0.42, -20.2, -19.6, "MS_stone", 1.3)
    for x, z in ((-19.5, -47), (-15.2, 17), (-19.5, 38.5), (-17, 74), (3.2, -84), (24, -84.5)):
        lamp(P, x, north_y(x) if z < -80 else 0, z, 4.6)
    # 짐 싣는 마당 울·볼라드
    for i in range(9):
        cube(P, -8 - i * 1.6, -7.85 - i * 1.6, 0, 0.8, 90.6, 90.75, "MS_frame")
    P.finish()

    P = Part("UThings")
    for x, z in ((88, -26), (74, -27.5), (99, 8.5), (90, -30.5), (104, 31), (62, 6), (120, -44)):
        lamp(P, x, 0, z)
    # 문화재 안내판
    for x, z, w in ((102.6, -3.0, 0.7), (112.2, 30.5, 0.7), (72.5, -24.4, 0.9)):
        cube(P, x - 0.1, x + 0.1, 0, 1.25, z - w / 2, z + w / 2, "MS_pylon", 9)
        quad_x = [(x - 0.105, 0.35, z - w / 2 + 0.05), (x - 0.105, 0.35, z + w / 2 - 0.05), (x - 0.105, 1.15, z + w / 2 - 0.05), (x - 0.105, 1.15, z - w / 2 + 0.05)]
        P.face(quad_x, "MS_white", [(0, 0), (0.2, 0), (0.2, 0.3), (0, 0.3)])
    # 돌 의자
    for x, z in ((93.5, -44.5), (97.5, -44.5), (66, -26.5), (80, 7.2)):
        cube(P, x - 0.9, x + 0.9, 0, 0.44, z - 0.22, z + 0.22, "MS_stone", 1.3)
    # 옛 우물 (소격동 터에서 옮겨 온 돌우물)
    cx, cz = plan((668, 405))[0]
    for k in range(8):
        a, b = math.pi / 4 * k + 0.39, math.pi / 4 * (k + 1) + 0.39
        p, q = (math.cos(a), math.sin(a)), (math.cos(b), math.sin(b))
        for r0, r1, y0, y1 in ((0.95, 0.95, 0.4, 1.05), (0.62, 0.62, 1.05, 0.5)):
            P.face2([(cx + p[0] * r0, y0, cz + p[1] * r0), (cx + q[0] * r0, y0, cz + q[1] * r0), (cx + q[0] * r1, y1, cz + q[1] * r1), (cx + p[0] * r1, y1, cz + p[1] * r1)], "MS_stone", [(0, 0), (0.7, 0), (0.7, 0.6), (0, 0.6)])
        P.faceup([(cx + p[0] * 0.95, 1.05, cz + p[1] * 0.95), (cx + q[0] * 0.95, 1.05, cz + q[1] * 0.95), (cx + q[0] * 0.62, 1.05, cz + q[1] * 0.62), (cx + p[0] * 0.62, 1.05, cz + p[1] * 0.62)], "MS_stone", [(0, 0), (0.7, 0), (0.5, 0.3), (0.2, 0.3)])
    P.faceup([(cx + math.cos(math.pi / 4 * k) * 0.64, 0.62, cz + math.sin(math.pi / 4 * k) * 0.64) for k in range(8)], "MS_dark")
    P.finish()


def terra_tile():
    """테라코타 타일 한 장: 너비·높이 = 규격, 원점 = 밑 가운데(벽면), +z 밖. 한쪽이 부르게 휘어 옆 타일과 턱이 짐"""
    P = Part("Terra")
    w, h = SP["tile"]
    g = 0.006
    x0, x1, y0, y1 = -w / 2 + g, w / 2 - g, g, h - g * 1.5
    n = 4
    prof = [(x0 + (x1 - x0) * i / n, 0.03 + 0.045 * math.sin(math.pi * (0.06 + 0.72 * i / n))) for i in range(n + 1)]
    P.grid(n, 1, lambda i, j: (prof[i][0], y1 if j else y0, prof[i][1]), lambda i, j: (i / n, j), "MS_terra", lambda nn, p: nn[2] > 0)
    P.face([(x1, y0, prof[-1][1]), (x1, y0, 0), (x1, y1, 0), (x1, y1, prof[-1][1])], "MS_terra", [(0.9, 0), (1, 0), (1, 1), (0.9, 1)])
    P.face([(x0, y0, 0), (x0, y0, prof[0][1]), (x0, y1, prof[0][1]), (x0, y1, 0)], "MS_terra", [(0, 0), (0.1, 0), (0.1, 1), (0, 1)])
    P.face([(x0, y0, 0), (x1, y0, 0)] + [(a, y0, b) for a, b in prof[::-1]], "MS_terra", [(0.5, 0.02)] * (n + 3))
    P.finish()


def main():
    brick()
    P = Part("New")
    workshop(P)
    education(P)
    lobby(P)
    halls(P)
    P.finish()
    P = Part("UNew")
    library(P)
    info_box(P)
    east_box(P)
    P.finish()
    hanok()
    grounds()
    things()
    tr.tiles(Part)
    terra_tile()
    export(OUT)
    hg.pack(OUT)


main()
