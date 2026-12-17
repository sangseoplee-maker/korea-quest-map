"""
1차 랜드마크: 서울 궁궐·문 12곳 (Blender bpy) → public/models/lm/<id>.glb (장소마다 파일 하나)

실행: blender -b -P scripts/blender/seoul_palaces.py   (또는 bpy 모듈이 있는 python3 로 바로)
각 모형은 원래 three.js 모형(dioramaModels.ts·dioramaModels2.ts·dioramaModels9.ts)과 같은 원점·방향(정면 +z)으로 지어
걷는 길·현판·조명 자리를 그대로 씀. 블렌더로 더한 것: 기와 끝 서까래, 기둥 위 다포, 홍예 굴(천장·홍예석·이맛돌)과
정 박은 판문, 총안 뚫린 여장, 기와 얹은 담, 석탑 층급받침, 해치, 드므, 석등.
현판 높이 등 three 쪽이 쓰는 값은 끝에 표로 찍음 (landmarkGlb.ts 상수와 맞출 것).
"""
import json
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from palace_kit import (  # noqa: E402
    Part, balustrade, big_tree, centered, corridor, dapo, dume, eave_y, ellipsoid, export_nodes, gate_base, hall, lathe,
    parapet, pavilion, platform, rect_pts, roof, steps, stone_lantern, stone_pagoda, temple_hall, tiled_wall,
)

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "public", "models", "lm")
INFO = {}


def gate_parapets(P, hx, H, D, sides=True, h=1.1):
    zf, zb = D / 2 - 0.4, -D / 2 + 0.4
    parapet(P, (-hx, H, zf), (hx, H, zf), h, out=(0, 0, 1))
    parapet(P, (hx, H, zb), (-hx, H, zb), h, out=(0, 0, -1))
    if sides:
        parapet(P, (-hx, H, zb), (-hx, H, zf), h, out=(-1, 0, 0))
        parapet(P, (hx, H, zf), (hx, H, zb), h, out=(1, 0, 0))


# ───────────────── 숭례문 ─────────────────
def sungnyemun():
    P = Part("sungnyemun")
    H, D = 7.4, 11.5
    gate_base(P, 33, 24.5, H, D, [(0, 5.3, 5.9)])
    gate_parapets(P, 12, H, D)
    for sx in (-1, 1):
        for i in range(4):
            h = 5.6 - i * 0.6
            x = sx * (16.5 + i * 3.6 + 1.8)
            P.box(3.6, h, 9, "GB_ashlar", x, 0, -0.5, 0, (0.72, h / 5))
            parapet(P, (x - 1.8, h, 3.6), (x + 1.8, h, 3.6), 1.0, 0.5, 3.6, out=(0, 0, 1))
    xs = centered([3.7, 4.3, 4.7, 4.3, 3.7])
    p = pavilion(P, xs, [-3.5, 0, 3.5], H, 3.7, 4.2, 0.86, 0.7, 3.1, 3.6, 5.0, 6.6, 1.1, 7, "open")
    P.box(6, 0.06, 40, "GB_paving", 0, 0, 0, 0, (6 / 8, 40 / 8))
    P.finish()
    INFO["sungnyemun"] = dict(signY=p["sign_y"], signZ=p["sign_z"], top=p["top"])


# ───────────────── 흥인지문 (옹성) ─────────────────
def heunginjimun():
    P = Part("heunginjimun")
    H, D = 6.6, 11
    gate_base(P, 30, 24.5, H, D, [(0, 5.1, 5.8)])
    gate_parapets(P, 12, H, D, sides=False)
    R0, th, oh, n = 15, 3.2, 5.6, 22
    for i in range(n):
        a0, a1 = math.pi * i / n, math.pi * (i + 1) / n
        if a0 < 0.42:
            continue
        am = (a0 + a1) / 2
        cx, cz = math.cos(am) * R0, -D / 2 - math.sin(am) * R0 * 0.85
        ln = R0 * (a1 - a0) * 1.04
        ry = math.atan2(math.sin(am) * 0.85, math.cos(am)) - math.pi / 2
        P.box(ln, oh, th, "GB_ashlar", cx, 0, cz, ry, (ln / 5, oh / 5))
        rr = R0 + th * 0.35
        pa = (math.cos(a0) * rr, oh, -D / 2 - math.sin(a0) * rr * 0.85)
        pb = (math.cos(a1) * rr, oh, -D / 2 - math.sin(a1) * rr * 0.85)
        parapet(P, pa, pb, 1.0, 0.5, 3.2, out=(math.cos(am), 0, -math.sin(am)))
    # 옹성 안쪽 바닥 (박석)
    P.box(26, 0.05, 12, "GB_paving", 0, 0, -D / 2 - 6, 0, (4, 2))
    for sx in (-1, 1):
        P.box(8, 5, 9, "GB_ashlar", sx * 18.5, 0, 0, 0, (1.6, 1))
        parapet(P, (sx * 14.5, 5, 4.1), (sx * 22.5, 5, 4.1), 1.0, 0.5, out=(0, 0, 1))
    xs = centered([3.6, 4.2, 4.6, 4.2, 3.6])
    p = pavilion(P, xs, [-3.4, 0, 3.4], H, 3.5, 4.1, 0.86, 0.7, 3.1, 3.5, 4.8, 6.2, 1.1, 7, "open")
    P.box(6, 0.06, 34, "GB_paving", 0, 0, 6, 0, (0.75, 4))
    P.finish()
    INFO["heunginjimun"] = dict(signY=p["sign_y"], signZ=p["sign_z"], top=p["top"])


def haetae(P, x, z):
    """해치: 돌 받침 위 앉은 모습 (몸·가슴·머리·갈기·앞다리)"""
    P.box(1.8, 1.5, 3.0, "GB_stoneLight", x, 0, z)
    P.box(2.0, 0.18, 3.2, "GB_stoneLight", x, 1.5, z)
    ellipsoid(P, x, 2.4, z - 0.35, 0.8, 0.95, 1.05, "GB_stoneLight")  # 엉덩이·몸
    ellipsoid(P, x, 2.85, z + 0.35, 0.7, 0.85, 0.65, "GB_stoneLight")  # 가슴
    for sx in (-1, 1):
        P.cyl(0.2, 0.17, 1.2, 8, "GB_stoneLight", x + sx * 0.38, 1.68, z + 0.75)  # 앞다리
    ellipsoid(P, x, 3.75, z + 0.65, 0.62, 0.55, 0.6, "GB_stoneLight")  # 머리
    ellipsoid(P, x, 3.6, z + 1.15, 0.36, 0.28, 0.3, "GB_stoneLight")  # 주둥이
    P.cyl(0.12, 0.03, 0.5, 6, "GB_stoneLight", x, 4.2, z + 0.55)  # 뿔
    for k in range(5):
        a = -0.9 + k * 0.45
        ellipsoid(P, x + math.sin(a) * 0.55, 3.6 - k * 0.04, z + 0.25 - math.cos(a) * 0.2, 0.22, 0.34, 0.22, "GB_stoneLight", 6, 4)  # 갈기


# ───────────────── 광화문 (월대 포함) ─────────────────
def gwanghwamun():
    P = Part("gwanghwamun")
    H, D = 8.4, 15
    gate_base(P, 35, 31, H, D, [(-8.3, 4.6, 5.9), (0, 5.4, 6.7), (8.3, 4.6, 5.9)], doors=True)
    gate_parapets(P, 15, H, D, sides=False, h=1.0)
    for sx in (-1, 1):
        tiled_wall(P, (sx * 17.2, 0, -2), (sx * 30, 0, -2), 5.2, 2.2, "GB_ashlar")
    p = pavilion(P, [-12.2, -4.3, 4.3, 12.2], [-4.6, 0, 4.6], H, 3.8, 4.4, 0.88, 0.7, 3.4, 4.0, 5.4, 8, 1.2, 7, "open")
    wz0, wl, ww, wh = D / 2, 46, 29.7, 0.75
    P.box(ww, wh, wl, "GB_granite", 0, 0, wz0 + wl / 2, 0, (ww / 3, wl / 3))
    P.box(ww + 0.16, 0.12, wl, "GB_stoneLight", 0, wh - 0.1, wz0 + wl / 2)
    P.box(29.3, 0.03, wl - 0.4, "GB_paving", 0, wh, wz0 + wl / 2, 0, (29.3 / 4, wl / 4))
    P.box(7, 0.12, wl, "GB_stoneLight", 0, wh, wz0 + wl / 2)
    balustrade(P, [(-ww / 2, wh, wz0 + 0.5), (-ww / 2, wh, wz0 + wl), (-4, wh, wz0 + wl)], 0.75)
    balustrade(P, [(ww / 2, wh, wz0 + 0.5), (ww / 2, wh, wz0 + wl), (4, wh, wz0 + wl)], 0.75)
    steps(P, 0, 0, wz0 + wl, wh, 7.6, 1)
    for sx in (-1, 1):
        haetae(P, sx * 8.5, wz0 + wl + 3)
    P.finish()
    INFO["gwanghwamun"] = dict(signY=p["sign_y"] + 0.3, signZ=p["sign_z"] + 0.95, top=p["top"])


# ───────────────── 경복궁 근정전 일곽 ─────────────────
def gyeongbokgung():
    P = Part("gyeongbokgung")
    HX, ZB, ZF, cz = 45, -50, 50, -10
    P.box(HX * 2, 0.1, ZF - ZB, "GB_paving", 0, 0, (ZB + ZF) / 2, 0, (HX * 2 / 7, (ZF - ZB) / 7))
    P.box(6.5, 0.12, ZF - 6 - (cz + 22), "GB_stoneLight", 0, 0.1, (ZF - 6 + cz + 22) / 2)
    for sx in (-2.6, 2.6):
        P.box(0.3, 0.16, ZF - 6 - (cz + 22), "GB_granite", sx, 0.1, (ZF - 6 + cz + 22) / 2)
    for i in range(12):
        for sx in (-1, 1):
            P.box(0.45, 0.85, 0.3, "GB_stoneLight", sx * 6.5, 0.1, cz + 26 + i * 1.8)
            P.box(0.5, 0.12, 0.35, "GB_stoneLight", sx * 6.5, 0.95, cz + 26 + i * 1.8)
    lo, up, h1, h2 = (26, 20), (20.5, 15.5), 1.5, 1.4
    P.box(lo[0] * 2, h1, lo[1] * 2, "GB_granite", 0, 0, cz, 0, (lo[0] / 1.5, h1))
    P.box(up[0] * 2, h2, up[1] * 2, "GB_granite", 0, h1, cz, 0, (up[0] / 1.5, h2))

    def gap(w):
        return lambda p: abs(p[0]) < w and p[2] > cz

    balustrade(P, rect_pts(lo[0] - 0.2, lo[1] - 0.2, h1, cz), 0.85, 2.2, gap(3.6), octa=True)
    balustrade(P, rect_pts(up[0] - 0.2, up[1] - 0.2, h1 + h2, cz), 0.85, 2.2, gap(3.6), octa=True)
    # 월대 귀퉁이 서수 (작은 돌짐승)
    for sx in (-1, 1):
        for sz in (-1, 1):
            ellipsoid(P, sx * (lo[0] - 0.2), h1 + 1.2, cz + sz * (lo[1] - 0.2), 0.35, 0.4, 0.45, "GB_stoneLight", 8, 5)
            ellipsoid(P, sx * (up[0] - 0.2), h1 + h2 + 1.2, cz + sz * (up[1] - 0.2), 0.35, 0.4, 0.45, "GB_stoneLight", 8, 5)
    steps(P, 0, 0, cz + lo[1], h1, 6.5, 1)
    steps(P, 0, h1, cz + up[1], h2, 6.5, 1)
    P.box(2.4, h1 + 0.05, 2.0, "GB_stoneLight", 0, 0, cz + lo[1] + 1.0)  # 답도
    P.box(2.4, h2 + 0.05, 2.0, "GB_stoneLight", 0, h1, cz + up[1] + 1.0)
    for sx in (-1, 1):
        steps(P, sx * 15, 0, cz + lo[1], h1, 3, 1)
        steps(P, sx * 11, h1, cz + up[1], h2, 3, 1)
        dume(P, sx * 13.5, h1 + h2, cz + 12.5)
    y0 = h1 + h2
    platform(P, 32.5, 23.5, 0.55, y0, cz, (0,), 4)
    xs = centered([5.2, 6.0, 6.8, 6.0, 5.2])
    zs = [z + cz for z in centered([3.6, 4.2, 4.6, 4.2, 3.6])]
    yb = y0 + 0.55
    for x in xs:
        for z in (zs[0], zs[-1]):
            P.box(0.95, 0.14, 0.95, "GB_stoneLight", x, yb, z)
    low_top = hall(P, xs, zs, yb, 6.4, 0.42, "door", "door", "door", 0.0)
    low_top = dapo(P, xs, zs, low_top, 1.3, between=2, out=0.6)
    P.box(xs[-1] - xs[0] - 0.8, 6.4, zs[-1] - zs[0] - 0.8, "GB_dark", 0, yb, cz)
    wx, wz = xs[-1], (zs[-1] - zs[0]) / 2
    over = 3.8
    uxs = [x * 0.78 for x in xs]
    uzs = [(z - cz) * 0.66 + cz for z in zs]
    uwx, uwz = uxs[-1], wz * 0.66
    low_r = dict(A=wx + over, B=wz + over, L=0, H=4.2, type="hip", lift=1.0, flare=1.0, t=0.6, rafters=True)
    low_r["vMax"] = 1 - (uwz - 0.2) / low_r["B"]
    low_r["L"] = low_r["A"] + (uwx - 0.2 - low_r["A"]) / low_r["vMax"]
    ly = eave_y(low_r, wz, low_top)
    roof(P, low_r, (0, ly, cz))
    up_top = hall(P, uxs, uzs, ly + 0.6, 4.6, 0.4, "door", "door", "door", 0.0)
    up_top = dapo(P, uxs, uzs, up_top, 1.4, between=2, out=0.6)
    up_r = dict(A=uwx + over * 0.92, B=uwz + over * 0.92, L=uwx * 0.82, H=6.6, type="hipgable", vg=0.5, lift=1.3, flare=1.1, t=0.65, rw=0.62, japsang=7, rafters=True)
    uy = eave_y(up_r, uwz, up_top)
    roof(P, up_r, (0, uy, cz))
    cw = 3.2
    corridor(P, -HX, ZB, HX, ZB, cw, outer_sign=-1)
    corridor(P, -HX, ZB + cw, -HX, ZF - cw, cw, outer_sign=-1)
    corridor(P, HX, ZB + cw, HX, ZF - cw, cw, outer_sign=1)
    corridor(P, -HX, ZF, -9, ZF, cw, outer_sign=1)
    corridor(P, 9, ZF, HX, ZF, cw, outer_sign=1)
    # 근정문
    P.push(0, 0, 0, ZF)
    platform(P, 19, 10, 0.6, 0, 0, (), 4)
    steps(P, 0, 0, 5, 0.6, 5, 1)
    steps(P, 0, 0, -5, 0.6, 5, -1)
    pavilion(P, [-7.2, -2.4, 2.4, 7.2], [-3.1, 0, 3.1], 0.6, 4.2, 2.6, 0.92, 0.75, 2.6, 3.2, 4.2, 4.6, 0.8, 5, "plank")
    P.pop()
    P.finish()
    INFO["gyeongbokgung"] = dict(signY=ly + 0.6 + 3.2, signZ=cz + uwz + 0.85, top=uy + 6.6)


# ───────────────── 종묘 정전 ─────────────────
def jongmyo():
    P = Part("jongmyo")
    WX, Z0, Z1, h = 50, -30, 34, 1.3
    P.box(WX * 2, h, Z1 - Z0, "GB_granite", 0, 0, (Z0 + Z1) / 2, 0, (WX / 1.5, h))
    P.box(WX * 2 - 0.4, 0.08, Z1 - Z0 - 0.4, "GB_paving", 0, h, (Z0 + Z1) / 2, 0, (WX * 2 / 7, (Z1 - Z0) / 7))
    P.box(3, 0.16, Z1 + 10, "GB_shin", 0, h, (Z1 - 10) / 2, 0, (1, (Z1 + 10) / 3))
    P.box(3, 0.1, 30, "GB_shin", 0, 0, Z1 + 15, 0, (1, 10))
    for sx in (-1.75, 1.75):
        P.box(0.4, 0.14, 30, "GB_granite", sx, 0, Z1 + 15)
    steps(P, 0, 0, Z1, h, 7, 1)
    xs = centered([4.3] * 19)
    zb, zw, zp = -24, -15, -12
    platform(P, xs[19] * 2 + 4, zp - zb + 3, 0.9, h, (zb + zp) / 2, (0, -20, 20), 4)
    y0 = h + 0.9
    hall(P, xs, [zb, zw], y0, 4.4, 0.36, "plank", "wall", "wall", 0.0)
    dapo(P, xs, [zb, zw], y0 + 4.4, 0.55, between=0, out=0.4)
    for x in xs:
        P.cyl(0.37, 0.34, 4.4, 10, "GB_column", x, y0, zp, top=False)
        P.box(0.75, 0.12, 0.75, "GB_stoneLight", x, y0 - 0.02, zp)
    P.box(xs[19] * 2 + 0.8, 0.5, 0.5, "GB_band", 0, y0 + 3.9, zp, 0, (20, 1))
    P.box(xs[19] * 2 + 0.8, 0.55, 3.4, "GB_bracket", 0, y0 + 4.4, (zw + zp) / 2, 0, (20, 1))
    zc, hz = (zb + zp) / 2, (zp - zb) / 2
    R = dict(A=xs[19] + 1.4, B=hz + 2.3, L=0, H=6.2, type="gable", t=0.45, rw=0.55, rafters=True)
    roof(P, R, (0, eave_y(R, hz, y0 + 4.95), zc))
    for sx in (-1, 1):
        wx = sx * (xs[19] + 4.8)
        P.push(0, wx, 0, 0)
        platform(P, 9.5, 30, 0.9, h, -10, (), 3)
        P.pop()
        wzs = [-24 + 4 * i for i in range(8)]
        hall(P, [wx - 3.6, wx + 3.6], wzs, y0, 3.8, 0.32, "wall", "wall", "open" if sx < 0 else "wall", 0.45)
        wr = dict(A=14 + 1.2, B=3.6 + 2, L=0, H=4.6, type="gable", t=0.4, rw=0.45, rafters=True)
        P.push(math.pi / 2, wx, eave_y(wr, 3.6, y0 + 4.25), -10)
        roof(P, wr, (0, 0, 0))
        P.pop()
    # 신로 옆 판위대 (제사 때 쓰는 네모 돌단)
    P.box(4.2, 0.35, 4.2, "GB_granite", 0, h, Z1 - 7)
    P.finish()
    INFO["jongmyo"] = dict()


# ───────────────── 청와대 본관 ─────────────────
def cheongwadae():
    P = Part("cheongwadae")
    W, D, zc, base, h = 24, 11, -14, 1.6, 12
    platform(P, W * 2 + 8, D * 2 + 8, base, 0, zc, (0,), 14)
    P.box(W * 2, h, D * 2, "GB_cwWall", 0, base, zc, 0, (W / 4, 1))
    for i in range(11):
        x = -W + i * 2 * W / 10
        P.box(0.9, h, 0.9, "GB_cwStone", x, base, zc + D + 1.4)
        P.box(1.3, 0.4, 1.3, "GB_cwStone", x, base, zc + D + 1.4)
        P.box(1.2, 0.5, 1.2, "GB_cwStone", x, base + h - 1.6, zc + D + 1.4)
    P.box(W * 2 + 1.2, 1.1, 2.8, "GB_band", 0, base + h - 1.1, zc + D + 1.1, 0, (12, 1))
    xs_b = [-W + i * 2 * W / 10 for i in range(11)]
    dapo(P, xs_b, [zc - D + 0.2, zc + D + 1.4], base + h, 1.2, between=1, out=0.6)
    r = dict(A=W + 4.4, B=D + 1.4 + 4.4, L=W * 0.72, H=8.5, type="hipgable", vg=0.5, lift=1.4, flare=1.2, t=0.6, rw=0.62, tile="GB_tileBlue", japsang=0, gable="GB_cwGable", rafters=True)
    roof(P, r, (0, eave_y(r, D + 1.4, base + h + 1.2), zc + 1.2))
    for sx in (-1, 1):
        wx = sx * 40
        P.push(0, wx, 0, 0)
        platform(P, 18, 26, base, 0, zc + 2, (), 4)
        P.pop()
        P.box(14, 9.5, 22, "GB_cwWall", wx, base, zc + 2, 0, (3.5, 0.8))
        P.box(15, 1, 23, "GB_bracket", wx, base + 9.5, zc + 2, 0, (8, 1))
        wr = dict(A=11 + 3, B=7 + 3.4, L=0, H=6.8, type="gable", t=0.5, rw=0.55, tile="GB_tileBlue", gable="GB_cwGable", rafters=True)
        P.push(math.pi / 2, wx, eave_y(wr, 7, base + 10.5), zc + 2)
        roof(P, wr, (0, 0, 0))
        P.pop()
        P.box(10, 6, 6, "GB_cwWall", sx * 28.5, base, zc + 4, 0, (2, 0.5))
        cr = dict(A=5.4, B=4.6, L=0, H=2.6, type="gable", t=0.35, rw=0.4, tile="GB_tileBlue")
        roof(P, cr, (sx * 28.5, base + 6 - 0.2, zc + 4))
    P.box(96, 0.1, 44, "GB_lawn", 0, 0, zc + D + 30, 0, (12, 6))
    P.box(14, 0.12, 44, "GB_sand", 0, 0, zc + D + 30)
    # 앞뜰 소나무 몇 그루
    from hanok_kit import pine
    for i, (x, z) in enumerate([(-30, 22), (30, 22), (-40, 34), (40, 34), (-20, 40), (20, 40)]):
        pine(P, x, 0.1, z, 7 + (i % 3), seed=i)
    P.finish()
    INFO["cheongwadae"] = dict()


# ───────────────── 봉은사 ─────────────────
def bongeunsa():
    P = Part("bongeunsa")
    P.box(60, 0.08, 44, "GB_sand", -6, 0, 2, 0, (10, 7))
    platform(P, 19, 15, 1.2, 0, -8, (0,), 5)
    t = temple_hall(P, [3.9, 4.6, 3.9], [3.1, 3.5, 3.1], -8, 1.2, 4.3, 5.4, 2.9, "hipgable", bracket=1.1, sides="window", ridge=0.75, col_r=0.33)
    stone_pagoda(P, 0, 0, 6, 3.4, 3, 1.1)
    for sx in (-1, 1):
        stone_lantern(P, sx * 3.2, 1.2, -1.2, 2.2)
    bx, bz = 24, -6
    P.box(12, 1.6, 12, "GB_granite", bx, 0, bz, 0, (4, 0.6))
    steps(P, bx, 0, bz + 6, 1.6, 4, 1)
    lathe(P, [(0, 3.6), (0.8, 3.8), (1.6, 3.2), (2.2, 2.6), (2.25, 0.01)], bx, 1.6, bz, 28, "GB_granBuddha")
    # 연잎 대좌 꽃잎
    for k in range(16):
        a = 2 * math.pi * k / 16
        P.beam((bx + math.cos(a) * 2.4, 2.1, bz + math.sin(a) * 2.4), (bx + math.cos(a) * 3.9, 3.6, bz + math.sin(a) * 3.9), 1.2, 0.2, "GB_granBuddha")
    lathe(P, [(0, 2.7), (1.2, 2.45), (7, 2.2), (11.5, 2.5), (13.6, 2.85), (14.6, 2.6), (15.3, 1.5), (15.8, 0.85), (16.6, 0.8)], bx, 3.8, bz, 28, "GB_granBuddha")
    ellipsoid(P, bx, 3.8 + 18.0, bz, 1.5, 1.83, 1.5, "GB_granBuddha", 18, 12)
    P.cyl(0.9, 0.75, 0.9, 16, "GB_granBuddha", bx, 3.8 + 19.45, bz)
    P.cyl(3.7, 3.5, 0.4, 28, "GB_granBuddha", bx, 3.8 + 20.5, bz)
    P.cyl(0.7, 0.5, 0.9, 12, "GB_granBuddha", bx, 3.8 + 20.75, bz)
    for sx in (-1, 1):
        P.beam((bx + sx * 2.5, 3.8 + 7.2, bz + 0.6), (bx + sx * 2.5, 3.8 + 13.8, bz + 0.6), 1.5, 1.5, "GB_granBuddha")
        ellipsoid(P, bx + sx * 1.6, 3.8 + 18.0, bz, 0.3, 0.75, 0.25, "GB_granBuddha", 8, 5)  # 귀
    P.box(1.1, 1.4, 0.6, "GB_granBuddha", bx - 0.6, 3.8 + 10.8, bz + 2.5)
    P.box(1.0, 0.7, 0.9, "GB_granBuddha", bx + 0.7, 3.8 + 9.15, bz + 2.4)
    # 법의 주름 (몸통 앞 세로 띠)
    for k in range(-2, 3):
        P.beam((bx + k * 0.6, 3.8 + 1.0, bz + 2.45), (bx + k * 0.5, 3.8 + 12.5, bz + 2.3), 0.12, 0.12, "GB_granBuddha")
    P.finish()
    INFO["bongeunsa"] = dict(hall=t)


# ───────────────── 조계사 ─────────────────
def jogyesa():
    P = Part("jogyesa")
    P.box(70, 0.1, 56, "GB_paving", 0, 0, 0, 0, (10, 8))
    t = temple_hall(P, [4.0, 4.4, 4.6, 5.0, 4.6, 4.4, 4.0], [3.6, 4.0, 4.0, 3.6], -12, 0.1, 6.0, 7.4, 3.4, "hipgable", plat=1.6, bracket=1.3, sides="window", col_r=0.42)
    # 팔층석탑
    stone_pagoda(P, -9, 0.1, 9, 2.7, 8, 0.95)
    big_tree(P, 25, 6, 22, 9, 5, 0.1)
    P.box(5, 0.6, 5, "GB_granite", 25, 0.1, 6)
    for x in (-6, 6):
        stone_lantern(P, x, 0.1, -1.5, 2.4)
    P.finish()
    INFO["jogyesa"] = dict(hall=t)


# ───────────────── 보신각 ─────────────────
def bosingak():
    P = Part("bosingak")
    P.box(46, 0.1, 40, "GB_paving", 0, 0, 0, 0, (6, 6))
    P.box(25, 1.1, 21, "GB_granite", 0, 0, 0, 0, (8, 0.6))
    P.box(21, 1.1, 17, "GB_granite", 0, 1.1, 0, 0, (7, 0.6))
    balustrade(P, rect_pts(10.3, 8.3, 2.2), 0.8, 2, lambda p: abs(p[0]) < 2 and p[2] > 0)
    steps(P, 0, 0, 10.5, 1.1, 4, 1)
    steps(P, 0, 1.1, 8.5, 1.1, 3.6, 1)
    xs, zs = centered([3.0, 3.2, 3.6, 3.2, 3.0]), centered([2.9, 3.1, 3.1, 2.9])
    wx, wz = xs[-1], zs[-1]
    y0, LH = 2.2, 4.4
    UY, UH = y0 + LH + 0.35, 4.4
    for x in xs:
        for z in zs:
            if x in (xs[0], xs[-1]) or z in (zs[0], zs[-1]):
                P.box(0.8, 0.14, 0.8, "GB_stoneLight", x, y0, z)
    hall(P, xs, zs, y0, LH, 0.36, "open", "open", "open", 0.0)
    dapo(P, xs, zs, y0 + LH - 0.1, 0.45, between=0, out=0.3)
    P.box(wx * 2 + 2.6, 0.35, wz * 2 + 2.6, "GB_wood", 0, y0 + LH, 0)
    P.box(wx * 2 + 2.7, 0.3, wz * 2 + 2.7, "GB_band", 0, y0 + LH - 0.3, 0)
    RX, RZ = wx + 1.2, wz + 1.2
    for ax, az, bx, bz in ((-RX, RZ, RX, RZ), (-RX, -RZ, RX, -RZ), (-RX, -RZ, -RX, RZ), (RX, -RZ, RX, RZ)):
        ln = math.hypot(bx - ax, bz - az)
        ry = math.atan2(-(bz - az), bx - ax)
        cx, cz = (ax + bx) / 2, (az + bz) / 2
        P.box(ln, 0.14, 0.16, "GB_column", cx, UY + 0.95, cz, ry)
        P.box(ln, 0.1, 0.12, "GB_column", cx, UY + 0.35, cz, ry)
        n = round(ln / 0.5)
        for i in range(n + 1):
            P.box(0.08, 0.6, 0.08, "GB_column", ax + (bx - ax) * i / n, UY + 0.35, az + (bz - az) * i / n)
        for i in range(5):
            P.box(0.2, 1.2, 0.2, "GB_column", ax + (bx - ax) * i / 4, UY, az + (bz - az) * i / 4)
    top = hall(P, xs, zs, UY, UH, 0.34, "open", "open", "open", 0.0)
    top = dapo(P, xs, zs, top, 1.1, between=1, out=0.55)
    r = dict(A=wx + 3.2, B=wz + 3.2, L=wx * 0.58, H=5.4, type="hipgable", lift=1.15, flare=0.95, t=0.6, rw=0.6, japsang=5, rafters=True)
    roof(P, r, (0, eave_y(r, wz, top), 0))
    lathe(P, [(0, 1.0), (0.25, 1.04), (1.3, 0.88), (2.2, 0.72), (2.55, 0.55), (2.7, 0.15)], 0, UY + 0.6, 0, 28, "GB_bronze")
    for k in range(4):
        P.cyl(1.06 - k * 0.04, 1.06 - k * 0.04, 0.1, 28, "GB_bronze", 0, UY + 0.75 + k * 0.6 if k < 2 else UY + 2.4 + (k - 2) * 0.15, 0)
    P.box(0.3, 0.9, 0.3, "GB_bronze", 0, UY + 3.3, 0)
    P.beam((-wx, UY + UH - 0.4, 0), (wx, UY + UH - 0.4, 0), 0.4, 0.5, "GB_wood")  # 대들보
    P.beam((-3.2, UY + 1.6, 0.0), (-1.3, UY + 1.6, 0.0), 0.25, 0.25, "GB_wood")  # 당목
    P.finish()
    INFO["bosingak"] = dict(signY=UY + UH * 0.62, signZ=wz + 0.55)


# ───────────────── 창덕궁 인정전 · 창경궁 명정전 ─────────────────
def throne_hall(name, xw, zw, double, tiers, col_h, yard, gate_bays):
    P = Part(name)
    HX, HZ = yard
    cz = -HZ * 0.35
    P.box(HX * 2, 0.1, HZ * 2, "GB_paving", 0, 0, 0, 0, (HX * 2 / 7, HZ * 2 / 7))
    P.box(5.5, 0.12, HZ - 6, "GB_stoneLight", 0, 0.1, HZ / 2 + 3)
    for i in range(9):
        for sx in (-1, 1):
            P.box(0.45, 0.8, 0.3, "GB_stoneLight", sx * 5.5, 0.1, cz + tiers[0][1] + 5 + i * 2)
    y = 0.0
    for i, (hx, hz) in enumerate(tiers):
        h = 1.2
        P.box(hx * 2, h, hz * 2, "GB_granite", 0, y, cz, 0, (hx / 1.5, h))
        balustrade(P, rect_pts(hx - 0.2, hz - 0.2, y + h, cz), 0.8, 2.2, lambda p: abs(p[0]) < 3.4 and p[2] > cz, octa=True)
        steps(P, 0, y, cz + hz, h, 5.5, 1)
        P.box(2.0, h + 0.05, 1.6, "GB_stoneLight", 0, y, cz + hz + 0.8)
        if i == 0:
            for sx in (-1, 1):
                steps(P, sx * hx * 0.6, y, cz + hz, h, 2.6, 1)
        y += h
    for sx in (-1, 1):
        dume(P, sx * (tiers[-1][0] - 2.5), y, cz + tiers[-1][1] - 2.5)
    xs, zs = centered(xw), [z + cz for z in centered(zw)]
    P.box(xs[-1] * 2 + 4, 0.5, (zs[-1] - zs[0]) + 4, "GB_granite", 0, y, cz)
    y += 0.5
    wx, wz = xs[-1], (zs[-1] - zs[0]) / 2
    for x in xs:
        for z in (zs[0], zs[-1]):
            P.box(0.85, 0.12, 0.85, "GB_stoneLight", x, y, z)
    low_top = hall(P, xs, zs, y, col_h, 0.4, "door", "wall", "window", 0.0)
    low_top = dapo(P, xs, zs, low_top, 1.2, between=2, out=0.55)
    P.box(xs[-1] - xs[0] - 0.8, col_h, zs[-1] - zs[0] - 0.8, "GB_dark", 0, y, cz)
    over = 3.4
    if double:
        uxs, uzs = [x * 0.8 for x in xs], [(z - cz) * 0.66 + cz for z in zs]
        uwx, uwz = uxs[-1], wz * 0.66
        low_r = dict(A=wx + over, B=wz + over, L=0, H=3.8, type="hip", lift=0.9, flare=0.9, t=0.55, rafters=True)
        low_r["vMax"] = 1 - (uwz - 0.2) / low_r["B"]
        low_r["L"] = low_r["A"] + (uwx - 0.2 - low_r["A"]) / low_r["vMax"]
        ly = eave_y(low_r, wz, low_top)
        roof(P, low_r, (0, ly, cz))
        up_top = hall(P, uxs, uzs, ly + 0.6, 3.8, 0.38, "window", "wall", "window", 0.0)
        up_top = dapo(P, uxs, uzs, up_top, 1.3, between=2, out=0.55)
        up_r = dict(A=uwx + over * 0.92, B=uwz + over * 0.92, L=uwx * 0.8, H=6.0, type="hipgable", vg=0.5, lift=1.2, flare=1.0, t=0.62, rw=0.6, japsang=7, rafters=True)
        roof(P, up_r, (0, eave_y(up_r, uwz, up_top), cz))
        sign_y, sign_z = ly + 0.6 + 2.6, cz + uwz + 0.85
    else:
        r = dict(A=wx + over, B=wz + over, L=wx * 0.68, H=6.2, type="hipgable", vg=0.5, lift=1.1, flare=1.0, t=0.6, rw=0.6, japsang=5, rafters=True)
        roof(P, r, (0, eave_y(r, wz, low_top), cz))
        sign_y, sign_z = low_top - 0.9, cz + wz + 0.7
    gw = gate_bays * 2.2 + 2

    def wing(x0, z0, x1, z1):
        along_x = abs(x1 - x0) > abs(z1 - z0)
        ln = abs(x1 - x0) if along_x else abs(z1 - z0)
        mx, mz = (x0 + x1) / 2, (z0 + z1) / 2
        n = max(2, round(ln / 3.3))
        ry = (math.pi if mz > 0 else 0.0) if along_x else (-math.pi / 2 if mx > 0 else math.pi / 2)
        P.push(ry, mx, 0, mz)
        hall(P, centered([ln / n] * n), [-2.4, 2.4], 0.4, 3.0, 0.2, "open", "wall", "wall", 0.3)
        P.box(ln + 0.6, 0.4, 5.6, "GB_granite", 0, 0, 0)
        r = dict(A=ln / 2 + 0.6, B=3.6, L=0, H=2.4, type="gable", t=0.35, rw=0.38)
        roof(P, r, (0, eave_y(r, 2.4, 3.7), 0))
        P.pop()

    wing(-HX, -HZ, HX, -HZ)
    wing(-HX, -HZ + 3, -HX, HZ - 3)
    wing(HX, -HZ + 3, HX, HZ - 3)
    wing(-HX, HZ, -gw, HZ)
    wing(gw, HZ, HX, HZ)
    gx = centered([4.2] * gate_bays)
    P.box(gx[-1] * 2 + 3, 0.6, 9, "GB_granite", 0, 0, HZ)
    steps(P, 0, 0, HZ + 4.5, 0.6, 4, 1)
    steps(P, 0, 0, HZ - 4.5, 0.6, 4, -1)
    g_top = hall(P, gx, [HZ - 2.6, HZ + 2.6], 0.6, 4.2, 0.34, "plank", "plank", "wall", 0.0)
    g_top = dapo(P, gx, [HZ - 2.6, HZ + 2.6], g_top, 1.0, between=1, out=0.5)
    gr = dict(A=gx[-1] + 2.6, B=2.6 + 2.6, L=gx[-1] * 0.6, H=4.0, type="hipgable", vg=0.52, lift=0.8, flare=0.7, t=0.5, rw=0.5, japsang=3, rafters=True)
    roof(P, gr, (0, eave_y(gr, 2.6, g_top), HZ))
    P.finish()
    INFO[name] = dict(signY=sign_y, signZ=sign_z, gateSignY=g_top - 1.0, gateSignZ=HZ + 3.05)


# ───────────────── 덕수궁 중화전 일곽 · 중화문 ─────────────────
def deoksugung():
    P = Part("deoksugung-junghwajeon")
    P.box(62, 0.1, 50, "GB_paving", 0, 0, 38, 0, (62 / 6, 50 / 6))
    P.box(6.2, 0.13, 46, "GB_stoneLight", 0, 0.08, 39)
    for sx in (-3.1, -1.05, 1.05, 3.1):
        P.box(0.32, 0.18, 46, "GB_granite", sx, 0.08, 39)
    for i in range(12):
        for sx in (-1, 1):
            P.box(0.5, 0.9, 0.34, "GB_stoneLight", sx * 8.5, 0.1, 17 + i * 3.2)
    y = 0.0
    for hx, hz, h, cz in ((20.5, 14.5, 1.0, 2.2), (16.5, 11.5, 1.0, 1.0)):
        P.box(hx * 2, h, hz * 2, "GB_granite", 0, y, cz, 0, (hx / 1.5, h))
        P.box(hx * 2 + 0.16, 0.12, hz * 2 + 0.16, "GB_stoneLight", 0, y + h - 0.1, cz)
        steps(P, 0, y, cz + hz, h, 6.4, 1)
        P.box(2.2, h + 0.05, 2.6, "GB_stoneLight", 0, y, cz + hz + 1.3)
        y += h
    for sx in (-1, 1):
        steps(P, sx * 12.5, 0, 2.2 + 14.5, 1.0, 3.2, 1)
        dume(P, sx * 13.5, y, 10.5)
    t = temple_hall(P, [4.0, 4.5, 5.0, 4.5, 4.0], [3.2, 3.6, 3.6, 3.2], 0, y, 5.0, 6.2, 3.3, "hipgable", plat=0.55, bracket=1.25, sides="window", col_r=0.4, japsang=5)
    P.finish()
    INFO["deoksugung-junghwajeon"] = dict(hall=t)

    P = Part("deoksugung-junghwamun")
    xs = centered([4.2, 5.0, 4.2])
    wx, wz, base, col_h = xs[-1], 3.2, 0.7, 4.4
    P.box(wx * 2 + 3.2, base, 6.4 + 3.4, "GB_granite", 0, 0, 0, 0, (wx / 1.5, base))
    steps(P, 0, 0, wz + 1.7, base, xs[2] - xs[1] - 0.6, 1)
    steps(P, 0, 0, -wz - 1.7, base, xs[2] - xs[1] - 0.6, -1)
    top = hall(P, xs, [-wz, wz], base, col_h, 0.33, "open", "open", "wall", 0.0)
    top = dapo(P, xs, [-wz, wz], top, 0.95, between=1, out=0.5)
    for x in xs:
        P.cyl(0.33, 0.3, col_h, 12, "GB_column", x, base, 0, top=False)
    for i in range(len(xs) - 1):
        P.box(xs[i + 1] - xs[i] - 0.66, col_h * 0.86, 0.16, "GB_door", (xs[i] + xs[i + 1]) / 2, base, 0)
        for yy in (col_h * 0.2, col_h * 0.5, col_h * 0.78):
            P.box(xs[i + 1] - xs[i] - 0.8, 0.1, 0.2, "GB_dark", (xs[i] + xs[i + 1]) / 2, base + yy, 0)
    P.box(wx * 2, 0.5, 0.5, "GB_band", 0, base + col_h - 0.5, 0, 0, (wx / 2, 1))
    r = dict(A=wx + 2.7, B=wz + 2.7, L=wx * 0.62, H=4.2, type="hipgable", vg=0.52, lift=0.85, flare=0.75, t=0.5, rw=0.5, japsang=3, rafters=True)
    roof(P, r, (0, eave_y(r, wz, top), 0))
    P.finish()
    INFO["deoksugung-junghwamun"] = dict(signY=top - 0.75, signZ=wz + 0.55)


ALL = [sungnyemun, heunginjimun, gwanghwamun, gyeongbokgung, jongmyo, cheongwadae, bongeunsa, jogyesa, bosingak, deoksugung]

if __name__ == "__main__":
    only = [a for a in sys.argv[sys.argv.index("--") + 1:]] if "--" in sys.argv else []
    for f in ALL:
        if not only or f.__name__ in only:
            f()
    if not only or "changdeokgung" in only:
        throne_hall("changdeokgung", [4.6, 5.2, 5.8, 5.2, 4.6], [3.4, 4.0, 4.0, 3.4], True, [(19, 14), (15.5, 11)], 5.6, (36, 38), 3)
    if not only or "changgyeonggung" in only:
        throne_hall("changgyeonggung", [3.9, 4.4, 5.0, 4.4, 3.9], [3.4, 3.8, 3.4], False, [(16, 12), (13, 9.5)], 4.8, (30, 32), 3)
    export_nodes(OUT)
    print("INFO " + json.dumps(INFO, default=lambda o: round(o, 3)))
    for k, v in INFO.items():
        print(k, {kk: (round(vv, 3) if isinstance(vv, float) else {a: round(b, 3) for a, b in vv.items()}) for kk, vv in v.items()})
