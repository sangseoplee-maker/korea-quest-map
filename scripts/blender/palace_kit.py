"""
성문·궁궐 랜드마크 공용 도구 (Blender bpy) — hanok_kit.py 위에 성문 석축·여장·담장·중층 문루·다포·노드별 내보내기

seoul_palaces.py(1차: 서울 궁궐·문 12곳)가 씀. 좌표·재질 규칙은 hanok_kit.py와 같음
(three 좌표로 짓고, 재질 GB_<키>는 three.js 쪽 gbMaterials가 디오라마 키트 재질로 바꿈).
각 랜드마크는 노드 하나 = glb 파일 하나 (public/models/lm/<id>.glb) — 지도에서 그 장소를 열 때만 받음.
원점·방향은 원래 three.js 디오라마 모형(dioramaModels*.ts)과 같게 지어서 걷는 길·현판·조명 자리를 그대로 씀.
"""
import math
import os

from hanok_kit import *  # noqa: F401,F403
from hanok_kit import MATS, MI, Part, centered, hall, roof, eave_y, steps, balustrade, rect_pts, norm, sub, add, mul, lerp, dot  # noqa: F401

import bpy  # noqa: E402

# 이 묶음만 쓰는 재질 (three.js 쪽 landmarkGlb.ts 가 제 재질로 바꿈)
EXTRA = {
    "GB_cwWall": (0.92, 0.9, 0.85),  # 청와대 벽 (창 무늬)
    "GB_cwStone": (0.9, 0.88, 0.83),
    "GB_cwGable": (0.78, 0.56, 0.46),
    "GB_granBuddha": (0.89, 0.88, 0.84),
}
for _n, _c in EXTRA.items():
    if _n not in MI:
        MI[_n] = len(MATS)
        MATS.append(_n)
        _m = bpy.data.materials.new(_n)
        _m.diffuse_color = (*_c, 1)


def lathe(P, prof, x, y, z, n=24, mat="GB_stoneLight", top=True):
    """돌림체: prof = [(높이, 반지름)…] 아래에서 위로 (three lathe 와 같은 순서)"""
    rings = [[(x + max(0.001, r) * math.cos(2 * math.pi * k / n), y + yy, z + max(0.001, r) * math.sin(2 * math.pi * k / n)) for k in range(n)] for yy, r in prof]
    for j in range(len(prof) - 1):
        for k in range(n):
            k2 = (k + 1) % n
            P.face([rings[j][k2], rings[j][k], rings[j + 1][k], rings[j + 1][k2]], mat, [((k + 1) / n, j / 4), (k / n, j / 4), (k / n, (j + 1) / 4), ((k + 1) / n, (j + 1) / 4)], True)
    if top and prof[-1][1] > 0.01:
        P.face(list(reversed(rings[-1])), mat)


def ellipsoid(P, x, y, z, rx, ry, rz, mat, s=12, v=8):
    """타원체 (해치·머리 같은 둥근 덩어리)"""
    def pt(i, j):
        a = 2 * math.pi * i / s
        b = math.pi * j / v - math.pi / 2
        return (x + rx * math.cos(b) * math.cos(a), y + ry * math.sin(b), z + rz * math.cos(b) * math.sin(a))

    P.grid(s, v, pt, lambda i, j: (i / s, j / v), mat, lambda n, p: dot(n, sub(p, (x, y, z))) > 0)


def big_tree(P, x, z, h, spread, seed=0, y0=0.0):
    """큰 활엽수 (회화나무·느티나무): 굵은 줄기 + 가지 넷 + 잎 덩어리"""
    import random
    rr = random.Random(seed)
    P.cyl(h * 0.09, h * 0.05, h * 0.55, 8, "GB_bark", x, y0, z)
    for i in range(4):
        a = i / 4 * math.pi * 2 + rr.random()
        P.beam((x, y0 + h * 0.45, z), (x + math.cos(a) * spread * 0.55, y0 + h * 0.72, z + math.sin(a) * spread * 0.55), h * 0.045, h * 0.045, "GB_bark")
    for i in range(11):
        a, d = rr.random() * math.pi * 2, rr.random() * spread * 0.7
        sc = spread * (0.38 + rr.random() * 0.22)
        ellipsoid(P, x + math.cos(a) * d, y0 + h * (0.72 + rr.random() * 0.22), z + math.sin(a) * d, sc, sc * 0.62, sc, "GB_leaf", 7, 5)


def platform(P, w, d, h, y, z=0.0, stairs=(0.0,), stair_w=3.0):
    P.box(w, h, d, "GB_granite", 0, y, z, 0, (w / 3, h / 1.2))
    P.box(w + 0.16, 0.14, d + 0.16, "GB_stoneLight", 0, y + h - 0.12, z)  # 갑석
    for sx in stairs:
        steps(P, sx, y, z + d / 2, h, stair_w, 1)


def temple_hall(P, xw, zw, z, y, col_h, roof_h, over, typ, x=0.0, plat=0.0, bracket=0.9, front="door", sides="wall", ridge=0.6, col_r=0.3, japsang=0, tile="GB_tile"):
    """dioramaModels2.templeHall 과 같은 꼴 (+ 다포·서까래)"""
    xs = [v + x for v in centered(xw)]
    zs = [v + z for v in centered(zw)]
    W, D = (xs[-1] - xs[0]) / 2, (zs[-1] - zs[0]) / 2
    if plat:
        P.box(W * 2 + 3.4, plat, D * 2 + 3.4, "GB_granite", x, y, z, 0, (W / 1.5, max(0.4, plat)))
        P.box(W * 2 + 3.56, 0.12, D * 2 + 3.56, "GB_stoneLight", x, y + plat - 0.1, z)
        steps(P, x, y, z + D + 1.7, plat, min(4, W), 1)
        y += plat
    for xx in xs:
        for zz in (zs[0], zs[-1]):
            P.box(0.75, 0.12, 0.75, "GB_stoneLight", xx, y, zz)
    top = hall(P, xs, zs, y, col_h, col_r, front, "wall", sides, 0.0)
    P.box(xs[-1] - xs[0] - 0.6, col_h, zs[-1] - zs[0] - 0.6, "GB_dark", x, y, z)
    col_top = top
    if bracket:
        top = dapo(P, xs, zs, top, bracket, between=1 if bracket < 1 else 2, out=0.5)
    gable = typ == "gable"
    r = dict(A=W + (1.3 if gable else over), B=D + over, L=0 if gable else W * ridge, H=roof_h, type=typ, vg=0.52, lift=0.25 if gable else 0.9, flare=over * 0.28, t=0.48, rw=0.48, rafters=True, japsang=japsang, tile=tile)
    ey = eave_y(r, D, top)
    roof(P, r, (x, ey, z))
    return dict(top=ey + roof_h, eave=ey, front=z + D, y=y, colTop=top, colTop0=col_top)


# ───────────────────────── 다포: 기둥 위·사이 공포 덩어리 ─────────────────────────
def dapo(P, xs, zs, y, h, between=2, out=0.55, mat="GB_bracket"):
    """둘레 기둥 머리 위 y에 높이 h 공포: 기둥 위(주심포)와 칸마다 between개(주간포), 바깥으로 3단 내민 첨차·살미"""
    x0, x1, z0, z1 = xs[0], xs[-1], zs[0], zs[-1]
    P.box(x1 - x0 + 0.6, h * 0.22, z1 - z0 + 0.6, mat, (x0 + x1) / 2, y, (z0 + z1) / 2, 0, ((x1 - x0) / 2, 1))  # 평방

    def cluster(px, pz, nx, nz):
        # 바깥 방향 (nx, nz)으로 3단 내밂
        for k in range(3):
            yy = y + h * 0.22 + k * h * 0.26
            reach = out * (k + 1) / 3
            w = 0.5 + k * 0.28
            cx, cz = px + nx * reach * 0.5, pz + nz * reach * 0.5
            if nx:
                P.box(reach + 0.35, h * 0.24, 0.32, mat, cx, yy, cz)
                P.box(0.32, h * 0.18, w, mat, px + nx * reach, yy + h * 0.06, pz)
            else:
                P.box(0.32, h * 0.24, reach + 0.35, mat, cx, yy, cz)
                P.box(w, h * 0.18, 0.32, mat, px, yy + h * 0.06, pz + nz * reach)

    def run(a, b, fixed, along_x, sgn):
        cs = list(a)
        for i in range(len(cs)):
            pts = [cs[i]]
            if i + 1 < len(cs):
                pts += [cs[i] + (cs[i + 1] - cs[i]) * (k + 1) / (between + 1) for k in range(between)]
            for q in pts:
                if along_x:
                    cluster(q, fixed, 0, sgn)
                else:
                    cluster(fixed, q, sgn, 0)

    run(xs, None, z1, True, 1)
    run(xs, None, z0, True, -1)
    run(zs[1:-1], None, x1, False, 1)
    run(zs[1:-1], None, x0, False, -1)
    return y + h


# ───────────────────────── 중층 문루 (dioramaModels.pavilion 과 같은 꼴 + 다포·서까래) ─────────────────────────
def pavilion(P, xs, zs, y, low_h, up_h, up, upz, over, low_roof_h, up_roof_h, ridge, lift, japsang, low_fill="plank", typ="hip", tile="GB_tile"):
    wx, wz = xs[-1], zs[-1]
    P.box(wx * 2 + 0.6, 0.35, wz * 2 + 0.6, "GB_wood", 0, y - 0.35, 0)
    low_top = hall(P, xs, zs, y, low_h, 0.36, low_fill, None, low_fill, 0.0)
    low_top = dapo(P, xs, zs, low_top, 0.9, between=1, out=0.5)
    P.box(wx * 2 - 1.2, low_h, wz * 2 - 1.2, "GB_dark", 0, y, 0)
    uxs, uzs = [x * up for x in xs], [z * upz for z in zs]
    low_r = dict(A=wx + over, B=wz + over, L=0, H=low_roof_h, type="hip", lift=lift * 0.8, flare=over * 0.25, t=0.55, japsang=0, rafters=True, tile=tile)
    vmax = 1 - (uzs[-1] - 0.2) / low_r["B"]
    low_r["vMax"] = vmax
    low_r["L"] = low_r["A"] + (uxs[-1] - 0.2 - low_r["A"]) / vmax
    ly = eave_y(low_r, wz, low_top)
    roof(P, low_r, (0, ly, 0))
    up_base = ly + 0.5
    # 위층 둘레 마루 난간 (계자난간 느낌의 낮은 판)
    up_top = hall(P, uxs, uzs, up_base, up_h, 0.34, "plank", None, "plank", 0.0)
    up_top = dapo(P, uxs, uzs, up_top, 1.0, between=2, out=0.55)
    up_r = dict(A=uxs[-1] + over, B=uzs[-1] + over, L=ridge, H=up_roof_h, type=typ, lift=lift, flare=over * 0.28, t=0.6, rw=0.6, japsang=japsang, rafters=True, tile=tile)
    uy = eave_y(up_r, uzs[-1], up_top)
    roof(P, up_r, (0, uy, 0))
    return dict(top=uy + up_roof_h, sign_y=up_base + up_h * 0.62, sign_z=uzs[-1] + 0.3)


# ───────────────────────── 성문 석축 (홍예 굴 + 홍예석 + 문짝) ─────────────────────────
def gate_base(P, wb, wt, h, d, arches, doors=False, z=0.0, mat="GB_ashlar"):
    """앞에서 본 사다리꼴(아래 wb·위 wt·높이 h)을 깊이 d로, arches = [(가운데 x, 너비, 높이)] 홍예 굴.
    three gateBase와 달리 굴 천장(반원 볼트)·양쪽 홍예석 띠·이맛돌·두 짝 판문(정 박은 띠쇠)까지"""
    zf, zb = z + d / 2, z - d / 2
    slope = (wb - wt) / 2

    def top_at(x):
        """x에서 석축 윗선 (옆이 기울어 가장자리는 낮음)"""
        ax = abs(x)
        if ax <= wt / 2 or slope <= 1e-6:
            return h
        return max(0.0, h * (wb / 2 - ax) / slope)

    def bottom(x):
        """x에서 석축 아래 높이 (굴 안이면 홍예 천장 높이, 아니면 0)"""
        for cx, w, ah in arches:
            r = w / 2
            if cx - r - 1e-6 <= x <= cx + r + 1e-6:
                dx = min(r, abs(x - cx))
                return ah - r + math.sqrt(max(0.0, r * r - dx * dx))
        return 0.0

    def in_arch(x):
        return any(cx - w / 2 < x < cx + w / 2 for cx, w, ah in arches)

    marks = {-wb / 2, wb / 2, -wt / 2, wt / 2}
    for cx, w, ah in arches:
        for k in range(17):
            marks.add(cx - w / 2 + w * k / 16)
    xx = sorted(marks)
    fill = []
    for i in range(len(xx) - 1):
        a, b = xx[i], xx[i + 1]
        n = max(1, int((b - a) / 1.5))
        fill += [a + (b - a) * k / n for k in range(n)]
    fill.append(xx[-1])
    xx = fill

    for i in range(len(xx) - 1):
        a, b = xx[i], xx[i + 1]
        if b - a < 1e-4:
            continue
        m = (a + b) / 2
        ina = in_arch(m)
        ya, yb = (bottom(a), bottom(b)) if ina else (0.0, 0.0)
        ta, tb = top_at(a), top_at(b)
        q = [(a, ya), (b, yb), (b, tb), (a, ta)]
        if tb - yb < 1e-4 and ta - ya < 1e-4:
            continue
        if tb - yb < 1e-4:
            q = [(a, ya), (b, yb), (a, ta)]
        elif ta - ya < 1e-4:
            q = [(a, ya), (b, yb), (b, tb)]
        P.face([(px, py, zf) for px, py in q], mat, [(px / 5, py / 5) for px, py in q])
        P.face([(px, py, zb) for px, py in reversed(q)], mat, [(px / 5, py / 5) for px, py in reversed(q)])
        if ina:
            P.face([(a, ya, zb), (b, yb, zb), (b, yb, zf), (a, ya, zf)], mat, [(0, 0), (0.3, 0), (0.3, d / 5), (0, d / 5)])
    for sx in (-1, 1):
        e0, e1 = sx * wb / 2, sx * wt / 2
        pts = [(e0, 0, zf), (e0, 0, zb), (e1, h, zb), (e1, h, zf)]
        if sx < 0:
            pts = list(reversed(pts))
        P.face(pts, mat, [(0, 0), (d / 5, 0), (d / 5, h / 5), (0, h / 5)])
    P.face([(-wt / 2, h, zf), (wt / 2, h, zf), (wt / 2, h, zb), (-wt / 2, h, zb)], "GB_granite", [(0, 0), (wt / 3, 0), (wt / 3, d / 3), (0, d / 3)])
    # 장대석 띠 (석축 아래 두 단 + 위 갑석)
    for zz, sg in ((zf, 1), (zb, -1)):
        P.box(wt + 0.3, 0.32, 0.12, "GB_stoneLight", 0, h - 0.32, zz + sg * 0.06)
    for cx, w, ah in arches:
        r = w / 2
        for sx in (-1, 1):
            x = cx + sx * r
            pts = [(x, 0, zf), (x, 0, zb), (x, ah - r, zb), (x, ah - r, zf)]
            if sx > 0:
                pts = list(reversed(pts))
            P.face(pts, mat, [(0, 0), (d / 5, 0), (d / 5, (ah - r) / 5), (0, (ah - r) / 5)])
            P.box(0.36, 1.1, d + 0.08, "GB_stoneLight", x - sx * 0.12, 0, z)  # 설주 아래 지대석
        # 홍예석: 앞·뒤 쐐기돌 15개 + 이맛돌
        for zz in (zf + 0.07, zb - 0.07):
            n = 15
            for k in range(n):
                a0, a1 = math.pi * k / n, math.pi * (k + 1) / n
                rr = r + 0.38
                p0 = (cx + math.cos(a0) * rr, ah - r + math.sin(a0) * rr, zz)
                p1 = (cx + math.cos(a1) * rr, ah - r + math.sin(a1) * rr, zz)
                P.beam(lerp(p0, p1, 0.05), lerp(p1, p0, 0.05), 0.16, 0.72, "GB_stoneLight", lift=-0.36)
            P.box(0.9, 0.95, 0.3, "GB_stoneLight", cx, ah + 0.1, zz)
        if doors:
            zd = z + d * 0.2
            arc = [(cx + math.cos(math.pi * i / 16) * r, ah - r + math.sin(math.pi * i / 16) * r) for i in range(17)]
            poly = [(cx - r, 0.0), (cx + r, 0.0)] + arc
            P.face([(px, py, zd + 0.12) for px, py in poly], "GB_door", [(px / 2, py / 2) for px, py in poly])
            P.face([(px, py, zd - 0.12) for px, py in reversed(poly)], "GB_door", [(px / 2, py / 2) for px, py in reversed(poly)])
            P.box(0.08, ah, 0.05, "GB_dark", cx, 0, zd + 0.14)  # 두 짝 사이
            for yy in (0.9, ah * 0.38, ah * 0.64):
                ww = 2 * math.sqrt(max(0.0, r * r - max(0.0, yy - (ah - r)) ** 2)) - 0.3 if yy > ah - r else w - 0.3
                P.box(ww, 0.16, 0.05, "GB_dark", cx, yy, zd + 0.15)
                for q in range(-3, 4):
                    if q:
                        P.box(0.13, 0.13, 0.06, "GB_gold", cx + q * ww / 8, yy + 0.3, zd + 0.15)


# ───────────────────────── 여장 (성가퀴: 벽돌 + 총안 + 덮개돌) ─────────────────────────
def parapet(P, a, c, h=1.1, th=0.55, seg=3.2, out=None):
    """a→c 선을 따라 타(垛) 하나씩: 벽돌 몸, 가운데 근총안 하나·좌우 원총안, 위 덮개돌. out = 바깥 방향 단위벡터 (총안 그늘 면)"""
    ln = math.sqrt(dot(sub(c, a), sub(c, a)))
    n = max(1, round(ln / seg))
    dx, dz = (c[0] - a[0]) / ln, (c[2] - a[2]) / ln
    ry = math.atan2(-(c[2] - a[2]), c[0] - a[0])
    ox, oz = (out[0], out[2]) if out else (-dz, dx)
    for i in range(n):
        p = lerp(a, c, (i + 0.5) / n)
        w = ln / n - 0.35
        P.box(w, h, th, "GB_brick", p[0], p[1], p[2], ry, (w / 3, h / 1.5))
        P.box(w + 0.1, 0.12, th + 0.12, "GB_stoneLight", p[0], p[1] + h, p[2], ry)
        P.box(w + 0.16, 0.1, th + 0.18, "GB_dark", p[0], p[1] + h + 0.12, p[2], ry)  # 덮개 기와 줄
        for k, yy in ((0.0, 0.32), (-0.3, 0.62), (0.3, 0.62)):
            if not ((k == 0.0) or w > 2.0):
                continue
            hx = p[0] + dx * k * w + ox * (th / 2 + 0.005)
            hz = p[2] + dz * k * w + oz * (th / 2 + 0.005)
            P.box(0.2, 0.24, 0.02, "GB_dark", hx, p[1] + yy, hz, ry)


def tiled_wall(P, a, c, h, th, mat="GB_plaster", cap=0.55):
    """기와 얹은 담: 몸 + 양쪽으로 흐르는 기와 덮개 + 용마루"""
    ln = math.sqrt(dot(sub(c, a), sub(c, a)))
    ry = math.atan2(-(c[2] - a[2]), c[0] - a[0])
    p = lerp(a, c, 0.5)
    P.box(ln, h, th, mat, p[0], p[1], p[2], ry, (ln / 3, 1))
    P.push(ry, p[0], p[1] + h, p[2])
    hw, hd = ln / 2 + 0.3, th / 2 + 0.45
    for sz in (-1, 1):
        P.face([(-hw, 0, sz * hd), (hw, 0, sz * hd), (hw, cap, 0), (-hw, cap, 0)][:: (1 if sz > 0 else -1)], "GB_tile", [(0, 0), (ln / 2.7, 0), (ln / 2.7, 0.3), (0, 0.3)][:: (1 if sz > 0 else -1)])
    P.box(ln + 0.5, 0.22, 0.34, "GB_ridge", 0, cap - 0.08, 0)
    P.box(ln + 0.6, 0.1, 0.4, "GB_ridgeCap", 0, cap + 0.14, 0)
    P.pop()


def stone_lantern(P, x, y, z, h=2.4):
    """석등: 받침·간주·화사석·옥개·보주"""
    P.cyl(0.55, 0.5, h * 0.12, 8, "GB_stoneLight", x, y, z)
    P.cyl(0.18, 0.18, h * 0.35, 8, "GB_stoneLight", x, y + h * 0.12, z)
    P.cyl(0.45, 0.4, h * 0.08, 8, "GB_stoneLight", x, y + h * 0.47, z)
    P.box(0.62, h * 0.22, 0.62, "GB_stoneLight", x, y + h * 0.55, z)
    P.box(0.3, h * 0.12, 0.66, "GB_dark", x, y + h * 0.6, z)
    P.cyl(0.65, 0.12, h * 0.14, 8, "GB_stoneLight", x, y + h * 0.77, z)
    P.cyl(0.1, 0.02, h * 0.1, 6, "GB_stoneLight", x, y + h * 0.91, z)


def stone_pagoda(P, x, y, z, base=3.4, storeys=3, h1=1.1):
    """석탑: 2층 기단 + 층마다 탑신·옥개(층급받침) + 상륜"""
    P.box(base, 1.0, base, "GB_stoneLight", x, y, z, 0, (1, 0.4))
    P.box(base * 0.78, 1.3, base * 0.78, "GB_stoneLight", x, y + 1.0, z, 0, (1, 0.5))
    yy = y + 2.3
    for i in range(storeys):
        w = base * 0.6 * (1 - 0.5 * i / storeys)
        hh = h1 * (1 - 0.45 * i / storeys)
        P.box(w, hh, w, "GB_stoneLight", x, yy, z)
        yy += hh
        for k in range(3):
            P.box(w * (1.05 + k * 0.12), 0.08, w * (1.05 + k * 0.12), "GB_stoneLight", x, yy + k * 0.08, z)
        yy += 0.24
        rw = w * 1.55
        P.cyl(rw * 0.72, rw * 0.36, 0.34, 4, "GB_stoneLight", x, yy, z, phase=math.pi / 4)
        yy += 0.34
    P.cyl(0.08, 0.06, 1.6, 6, "GB_stoneLight", x, yy, z)
    for k in range(4):
        P.cyl(0.2 - k * 0.03, 0.2 - k * 0.03, 0.12, 8, "GB_stoneLight", x, yy + 0.4 + k * 0.3, z)
    return yy + 1.6


def dume(P, x, y, z):
    """드므: 방화수 담는 넓은 무쇠 독 + 돌 받침"""
    P.box(1.1, 0.3, 1.1, "GB_stoneLight", x, y, z)
    P.cyl(0.55, 0.7, 0.75, 14, "GB_bronze", x, y + 0.3, z)


def corridor(P, ax, az, bx, bz, cw=3.2, h=3.3, base=0.45, outer_sign=None):
    """행각(회랑): a→b (x나 z 방향 곧은 줄), 기둥 두 줄, 바깥쪽은 벽, 맞배지붕"""
    along_x = abs(bx - ax) > abs(bz - az)
    ln = abs(bx - ax) if along_x else abs(bz - az)
    cxm, czm = (ax + bx) / 2, (az + bz) / 2
    ry = 0.0 if along_x else math.pi / 2
    P.push(ry, cxm, 0, czm)
    n = max(1, round(ln / 3.4))
    xs = [-ln / 2 + i * ln / n for i in range(n + 1)]
    P.box(ln, base, cw * 2, "GB_granite", 0, 0, 0, 0, (ln / 1.6, base / 0.45))
    for x in xs:
        for s in (-1, 1):
            P.box(0.6, 0.12, 0.6, "GB_stoneLight", x, base, s * cw * 0.85)
    top = hall(P, xs, [-cw * 0.85, cw * 0.85], base + 0.12, h, 0.2, "open", None, "open", 0.0)
    # outer_sign: 바깥 벽이 어느 쪽 (1 = +z, -1 = -z, 노드 좌표 기준이 아니라 지역 좌표 기준)
    if outer_sign is not None:
        P.box(ln, h, 0.26, "GB_plaster", 0, base + 0.12, outer_sign * cw * 0.85, 0, (ln / 3, 1))
    P.box(ln, 0.45, cw * 1.8, "GB_bracket", 0, top - 0.05, 0, 0, (ln / 2, 1))
    r = dict(A=ln / 2 + 0.6, B=cw + 1.1, L=0, H=2.4, type="gable", t=0.35, rw=0.38)
    roof(P, r, (0, top + 0.1, 0))
    P.pop()


# ───────────────────────── 노드별 내보내기 ─────────────────────────
def export_nodes(outdir, names=None):
    """맨 위 오브젝트마다 glb 하나 (파일 이름 = 노드 이름.glb)"""
    os.makedirs(outdir, exist_ok=True)
    for ob in list(bpy.data.objects):
        if names and ob.name not in names:
            continue
        bpy.ops.object.select_all(action="DESELECT")
        ob.select_set(True)
        bpy.context.view_layer.objects.active = ob
        out = os.path.abspath(os.path.join(outdir, f"{ob.name}.glb"))
        bpy.ops.export_scene.gltf(
            filepath=out,
            export_format="GLB",
            use_selection=True,
            export_yup=True,
            export_apply=True,
            export_normals=True,
            export_texcoords=True,
            export_materials="EXPORT",
            export_animations=False,
            export_cameras=False,
            export_lights=False,
        )
        bb = [ob.matrix_world @ v.co for v in ob.data.vertices]
        xs_ = [p.x for p in bb]
        ys_ = [p.y for p in bb]
        zs_ = [p.z for p in bb]
        # three 좌표로: x = x, y = blender z, z = -blender y
        print(f"saved {ob.name}.glb {os.path.getsize(out)} B · verts {len(ob.data.vertices)} · x [{min(xs_):.1f}, {max(xs_):.1f}] y [{min(zs_):.1f}, {max(zs_):.1f}] z [{-max(ys_):.1f}, {-min(ys_):.1f}]")
