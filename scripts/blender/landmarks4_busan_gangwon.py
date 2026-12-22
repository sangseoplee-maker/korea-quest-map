"""
4차: 부산·강원 랜드마크 8곳을 블렌더로 (scripts/blender/landmarks4_busan_gangwon.py → public/models/lm/<id>.glb)

광안대교 주탑·앵커리지(다리 좌표: x = 다리 축, z = 가로, gwangan.glb 노드 GwTower·GwAnchor) · 누리마루(동백섬) · 자갈치시장 ·
감천문화마을 · 화진포의 성 · 선교장 · 임영관 삼문 · 속초아이 대관람차(받침 + 따로 도는 바퀴 노드)
원점·방향·높이는 예전 three.js 모형(dioramaModels2·3.ts, gwanganBridge.ts)과 같음. 바다판·넓은 받침(400m)·움직이는 것(관람차 칸·차)·
현판은 three.js 쪽 그대로.
실행: python3 scripts/blender/landmarks4_busan_gangwon.py [-- 함수이름…] [--preview]
"""
import json
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from l4_kit import *  # noqa: F401,F403,E402
from l4_kit import (Part, bevel_box, bevel_prism, facade, poly_facades, curtain, extrude_outline, arch_loop, arc_pts,  # noqa: E402
                    lathe_ring, disc, ring_band, dome, reg, lite_tree, wall_prism, sub, add, mul, norm, dot)
from modern_kit import lathe, ellipsoid, torus, tube, export_nodes, preview, steps  # noqa: E402
from palace_kit import tiled_wall, temple_hall  # noqa: E402
from hanok_kit import roof, hall, eave_y, centered, balustrade, pine  # noqa: E402
from busan_gangwon import rockm, rect_pav, house, jars, lighthouse  # noqa: E402

import bpy  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "..", "public", "models", "lm")
INFO = {}

reg({
    "GB_gwTower": (0.94, 0.95, 0.96), "GB_gwSteel": (0.93, 0.94, 0.95), "GB_gwConc": (0.86, 0.85, 0.82), "GB_gwBase": (0.81, 0.79, 0.75),
    "GB_gwBand": (0.44, 0.43, 0.4), "GB_gwDeck": (0.84, 0.85, 0.87), "GB_gwAsphalt": (0.33, 0.35, 0.37),
    "GB_nrGlass": (0.31, 0.44, 0.53), "GB_nrWhite": (0.93, 0.94, 0.93), "GB_nrRoof": (0.77, 0.8, 0.81), "GB_camellia": (0.12, 0.35, 0.2),
    "GB_jgGlass": (0.35, 0.47, 0.56), "GB_wing": (0.97, 0.97, 0.96), "GB_basin": (0.84, 0.19, 0.17), "GB_tray": (0.6, 0.65, 0.69),
    "GB_hull1": (0.18, 0.44, 0.84), "GB_hull2": (0.91, 0.31, 0.36), "GB_hull3": (0.12, 0.62, 0.42), "GB_hull4": (0.95, 0.65, 0.1),
    "GB_retain": (0.67, 0.65, 0.61), "GB_fishWall": (0.99, 0.98, 0.95), "GB_tank": (0.24, 0.55, 0.87),
    "GB_hjStone": (0.56, 0.53, 0.47), "GB_hjRoof": (0.35, 0.29, 0.23), "GB_lotus": (0.31, 0.54, 0.24), "GB_lotusF": (1.0, 0.62, 0.77),
    "GB_ymWood": (0.54, 0.42, 0.29), "GB_ymDoor": (0.35, 0.23, 0.16), "GB_ymBeam": (0.48, 0.35, 0.23),
    "GB_eyeFrame": (0.96, 0.96, 0.97), "GB_eyeRim": (0.96, 0.96, 0.97), "GB_eyeBase": (0.85, 0.87, 0.88),
})
GAM = ["#3fb8b0", "#4fa3d9", "#5cbf7a", "#f2c94c", "#ec7fa9", "#f08a5d", "#9b8fd6", "#f2f2ee", "#7fd6c2", "#2f6fb5", "#c8553d", "#e6d3b3", "#58c4dd", "#f4f1e6", "#a0452e", "#d9c7a5", "#b5533c"]


def _hex(c):
    return tuple(int(c[i:i + 2], 16) / 255 for i in (1, 3, 5))


reg({f"GB_gc{i}": _hex(c) for i, c in enumerate(GAM)})
GROOF = ["#2f7fc1", "#3e9e6b", "#c0453a", "#9aa0a6"]
reg({f"GB_gr{i}": _hex(c) for i, c in enumerate(GROOF)})


# ═════════════════ 광안대교 주탑 · 앵커리지 (gwanganBridge.ts tower·anchorage 와 같은 치수) ═════════════════
TX, AX, TOP, BASE, HW, CZ = 250, 455, 108, 3.5, 12.5, 14
LEG_IN, LEG_OUT, LEG_D = 12.25, 16.75, 5.5
TRUSS_END = 815


def upperY(s):
    a = abs(s)
    if a <= AX:
        return 41 + 2 * (1 - (s / AX) ** 2)
    if a <= TRUSS_END:
        return 41 - 0.012 * (a - AX)
    return max(16, 41 - 0.012 * (TRUSS_END - AX) - 0.03 * (a - TRUSS_END))


def lowerY(s):
    return upperY(s) - 11


def stadium_pts(w, d, n=10):
    """가로 w(z)·세로 d(x)… 둥근 끝 네모 (끝 반원 반지름 = 짧은 쪽 반)"""
    r = min(w, d) / 2
    pts = []
    if d >= w:
        for k in range(n + 1):
            a = math.pi + k / n * math.pi
            pts.append((r * math.cos(a), -(d / 2 - r) + r * math.sin(a)))
        for k in range(n + 1):
            a = k / n * math.pi
            pts.append((r * math.cos(a), (d / 2 - r) + r * math.sin(a)))
    return pts


def gw_tower():
    """주탑 하나 (원점 = 주탑 가운데, 다리 축 x, 가로 z). 앞에서 본 판(구멍 셋)을 두께 LEG_D 로 + 모서리 깎음"""
    P = Part("GwTower")
    strutTop = lowerY(TX) - 1.6 - 0.3
    archD = strutTop - 3
    archC = 71.5
    R = LEG_IN
    yA = 91 + R
    outer = [(-LEG_OUT, BASE), (LEG_OUT, BASE), (LEG_OUT, TOP), (R, TOP)]
    outer += [(R * math.cos(a), yA + R * math.sin(a)) for a in [-k / 24 * math.pi for k in range(25)]]
    outer += [(-R, TOP), (-LEG_OUT, TOP)]
    hc = [(-R, strutTop), (R, strutTop), (R, archC - R)] + [(R * math.cos(a), archC - R + R * math.sin(a)) for a in [k / 24 * math.pi for k in range(1, 24)]] + [(-R, archC - R)]
    hb = [(8.5 * math.cos(a), 80.25 + 3.75 * math.sin(a)) for a in [k / 32 * 2 * math.pi for k in range(32)]]
    hd = [(-R, BASE + 2), (R, BASE + 2), (R, archD - R)] + [(R * math.cos(a), archD - R + R * math.sin(a)) for a in [k / 24 * math.pi for k in range(1, 24)]] + [(-R, archD - R)]
    extrude_outline(P, [outer, hc, hb, hd], LEG_D, "GB_gwTower", lambda X, Y, Z: (Z, Y, -X), uv=6.0)
    # 다리 둘레 이음 띠 (강재 블록 이음) — 상판 지나는 곳은 비움
    for y in (16, 52, 62, 72, 86, 98):
        for sz in (-1, 1):
            P.box(LEG_D + 0.16, 0.3, LEG_OUT - LEG_IN + 0.16, "GB_gwSteel", 0, y, sz * (LEG_IN + LEG_OUT) / 2)
    # 다리 바깥 면 세로 홈 (빛을 받아 줄이 보이게)
    for sz in (-1, 1):
        for sx in (-1, 1):
            P.box(0.12, TOP - BASE - 2, 0.35, "GB_gwBand", sx * (LEG_D / 2 + 0.03), BASE + 1, sz * (LEG_IN + LEG_OUT) / 2)
    # 꼭대기 케이블 새들 덮개 (둥근 뚜껑) + 항공 장애등
    for z in (-CZ - 0.5, CZ + 0.5):
        bevel_box(P, LEG_D + 1.4, 2.2, 5.2, "GB_gwSteel", 0, TOP, z, 0, 0.12)
        for k in range(10):
            a0, a1 = math.pi * k / 10, math.pi * (k + 1) / 10
            P.face([(-(LEG_D + 1.4) / 2, TOP + 2.2 + 1.2 * math.sin(a0), z + 2.6 * math.cos(a0)), (-(LEG_D + 1.4) / 2, TOP + 2.2 + 1.2 * math.sin(a1), z + 2.6 * math.cos(a1)),
                    ((LEG_D + 1.4) / 2, TOP + 2.2 + 1.2 * math.sin(a1), z + 2.6 * math.cos(a1)), ((LEG_D + 1.4) / 2, TOP + 2.2 + 1.2 * math.sin(a0), z + 2.6 * math.cos(a0))], "GB_gwSteel")
        for sx in (-1, 1):
            P.face([(sx * (LEG_D + 1.4) / 2, TOP + 2.2, z + 2.6 * math.cos(math.pi * k / 10)) for k in range(11)][::sx], "GB_gwSteel")
        P.cyl(0.25, 0.25, 0.5, 8, "GB_red", 0, TOP + 3.4, z)
    # 들보 위 점검 난간
    for y in (strutTop, 84.0):
        for sx in (-1, 1):
            P.beam((sx * (LEG_D / 2 - 0.3), y + 1.1, -R), (sx * (LEG_D / 2 - 0.3), y + 1.1, R), 0.06, 0.06, "GB_gwSteel")
            for k in range(9):
                zz = -R + k * R / 4
                P.box(0.06, 1.1, 0.06, "GB_gwSteel", sx * (LEG_D / 2 - 0.3), y, zz)
    # 기초: 둥근 끝 콘크리트 판 + 물때 띠 + 다리 밑동 굽
    st = stadium_pts(46, 70, 12)
    extrude_outline(P, [st], BASE + 4, "GB_gwBase", lambda X, Y, Z: (X, (BASE + 4) / 2 - 4 + Z, Y), uv=4.0)
    st2 = stadium_pts(46.3, 70.3, 12)
    extrude_outline(P, [st2], 1.2, "GB_gwBand", lambda X, Y, Z: (X, 0.4 + Z, Y), uv=4.0)
    for sz in (-1, 1):
        bevel_box(P, LEG_D + 2.4, 2.0, LEG_OUT - LEG_IN + 2.4, "GB_gwBase", 0, BASE, sz * (LEG_IN + LEG_OUT) / 2, 0, 0.3)
    P.finish()
    INFO["GwTower"] = [-35, -24, 35, 24, TOP + 4]


def gw_anchor():
    """앵커리지 (북동 쪽, sign +1 — 남서는 three 쪽에서 x 거울): 층층이 물러나는 경사면 + 주탑 쪽 수직면 + 꼭대기 위층 도로"""
    P = Part("GwAnchor")
    inner, ridge, foot = AX - 17, AX - 6, AX + 19
    top = upperY(inner) - 0.9
    step = 1.5
    y = BASE
    while y < top - 0.01:
        h = min(step, top - y)
        t = (y + h - BASE) / (top - BASE)
        outer = foot + (ridge - foot) * t
        L = outer - inner
        bevel_box(P, L, h, 32, "GB_gwConc", inner + L / 2, y, 0, 0, 0.12, 1, 4.0)
        P.box(0.4, 0.22, 32.2, "GB_gwBand", outer - 0.2, y + h - 0.22, 0)
        y += step
    # 양옆 옹벽 띠 + 세로 기둥 무늬
    for sz in (-1, 1):
        for k in range(6):
            x = inner + 2 + k * (foot - inner - 6) / 5
            hh = top - BASE - (x - inner) / (foot - inner) * (top - BASE) * 0.9 if x > ridge else top - BASE
            P.box(1.0, max(1.0, hh), 0.4, "GB_gwBase", x, BASE, sz * 16.1)
    # 주탑 쪽 수직면: 케이블 들어가는 덮개 둘 + 아래층 도로 굴 입구
    for z in (-CZ, CZ):
        bevel_box(P, 5, 4.2, 5, "GB_gwSteel", inner + 2.5, top - 1.5, z, 0, 0.2)
        P.cyl(1.2, 1.4, 0.8, 12, "GB_gwBand", inner - 0.2, top + 0.4, z)
    yl = lowerY(inner)
    P.box(0.4, 8, HW * 2 - 3, "GB_gwBand", inner - 0.1, yl - 0.8, 0)
    tl = (yl + 7.2 - BASE) / (top - BASE)
    P.box(0.4, 8, HW * 2 - 3, "GB_gwBand", foot + (ridge - foot) * tl + 0.1, yl - 0.8, 0)
    # 꼭대기 위층 도로 + 난간 + 가로등
    P.box(ridge - inner + 1, 0.9, HW * 2, "GB_gwDeck", (inner + ridge) / 2, top, 0)
    P.box(ridge - inner + 1, 0.06, HW * 2 - 1.6, "GB_gwAsphalt", (inner + ridge) / 2, top + 0.9, 0)
    for z in (-HW + 0.2, HW - 0.2):
        P.box(ridge - inner + 1, 0.25, 0.25, "GB_gwSteel", (inner + ridge) / 2, top + 1.9, z)
        P.box(ridge - inner + 1, 0.9, 0.35, "GB_gwConc", (inner + ridge) / 2, top + 0.9, z)
        P.cyl(0.12, 0.1, 9, 6, "GB_gwSteel", (inner + ridge) / 2, top + 0.9, z)
        P.box(1.6, 0.2, 0.4, "GB_lamp", (inner + ridge) / 2, top + 9.7, z - math.copysign(0.7, z))
    # 기초 (둥근 끝) + 물때 띠
    st = stadium_pts(78, 88, 12)
    extrude_outline(P, [st], BASE + 4, "GB_gwBase", lambda X, Y, Z: (AX + Y, (BASE + 4) / 2 - 4 + Z, X), uv=4.0)
    st2 = stadium_pts(78.3, 88.3, 12)
    extrude_outline(P, [st2], 1.2, "GB_gwBand", lambda X, Y, Z: (AX + Y, 0.4 + Z, X), uv=4.0)
    P.finish()
    INFO["GwAnchor"] = [AX - 44, -39, AX + 44, 39, top + 11]


# ═════════════════ 누리마루 APEC하우스 (dioramaModels3 dongbaekseom: 땅 높이 H = 9) ═════════════════
def nurimaru():
    P = Part("dongbaekseom")
    H = 9
    nx, nz = -12, -21
    # 바닥 단 (돌 테) + 계단
    ring_band(P, nx, H, nz, 0, 23, 0.8, "GB_granite", 64)
    disc(P, nx, H + 0.8, nz, 23, "GB_stoneLight", 64)
    # 안쪽 몸 (유리 뒤 어두운 안 + 2층 바닥)
    P.cyl(16.5, 16.5, 12.4, 40, "GB_winDark", nx, H + 0.8, nz)
    disc(P, nx, H + 7.0, nz, 18.6, "GB_hdFloor", 48)
    # 1층·2층 둥근 유리 커튼월 (멀리언 48줄 + 가로 띠)
    for r, y0, h in ((19, H + 0.8, 6.0), (18.5, H + 8.0, 5.4)):
        lathe_ring(P, [(h, r), (0, r)], nx, y0, nz, 48, "GB_nrGlass", 1, 1, False, uvu=12)
        for k in range(48):
            a = 2 * math.pi * k / 48
            P.beam((nx + math.cos(a) * (r + 0.08), y0, nz + math.sin(a) * (r + 0.08)), (nx + math.cos(a) * (r + 0.08), y0 + h, nz + math.sin(a) * (r + 0.08)), 0.12, 0.16, "GB_nrWhite")
        for yy in (y0 + 0.9, y0 + h * 0.62):
            ring_band(P, nx, yy, nz, r, r + 0.14, 0.1, "GB_nrWhite", 48)
    # 층마다 넓은 흰 테 (아랫면 비스듬한 처마) + 지붕 처마
    lathe_ring(P, [(0.0, 22.5), (1.2, 23.5), (1.2, 23.5)], nx, H + 7.0, nz, 64, "GB_nrWhite", 1, 1, True)
    disc(P, nx, H + 8.2, nz, 23.5, "GB_nrWhite", 64)
    lathe_ring(P, [(0, 22.5), (0, 18.4)], nx, H + 7.0, nz, 64, "GB_nrWhite", 1, 1, False)
    lathe_ring(P, [(0.0, 23.2), (1.0, 24.5)], nx, H + 13.4, nz, 64, "GB_nrWhite", 1, 1, True)
    lathe_ring(P, [(0, 23.2), (0, 18.0)], nx, H + 13.4, nz, 64, "GB_nrWhite", 1, 1, False)
    # 둘레 흰 기둥 (1층 36개, 2층 18개) — 기둥 머리 넓힘
    for i in range(36):
        a = 2 * math.pi * i / 36
        x, z = nx + math.cos(a) * 22, nz + math.sin(a) * 22
        P.cyl(0.32, 0.28, 6.2, 10, "GB_nrWhite", x, H + 0.8, z)
        P.cyl(0.28, 0.45, 0.4, 10, "GB_nrWhite", x, H + 6.6, z)
        if i % 2 == 0:
            x2, z2 = nx + math.cos(a) * 21.5, nz + math.sin(a) * 21.5
            P.cyl(0.25, 0.22, 5.0, 10, "GB_nrWhite", x2, H + 8.2, z2)
            P.cyl(0.22, 0.38, 0.4, 10, "GB_nrWhite", x2, H + 13.0, z2)
    # 2층 테라스 유리 난간
    lathe_ring(P, [(1.0, 23.0), (0.0, 23.0)], nx, H + 8.2, nz, 64, "GB_railGlass", 1, 1, False)
    lathe_ring(P, [(0.0, 23.0), (1.0, 23.0)], nx, H + 8.2, nz, 64, "GB_railGlass", 1, 1, False)
    ring_band(P, nx, H + 9.2, nz, 22.95, 23.1, 0.08, "GB_steel", 64)
    # 낮은 은빛 돔 (정자 지붕 곡선) + 방사형 골 24줄 + 꼭대기 원
    prof = [(math.sin(t) * 5.2, math.cos(t) * 23.4) for t in [k / 14 * math.pi / 2 * 0.97 for k in range(15)]]
    lathe_ring(P, prof, nx, H + 14.4, nz, 72, "GB_nrRoof", 1, 1, True)
    for i in range(24):
        a = 2 * math.pi * i / 24
        pts = []
        for k in range(13):
            t = k / 12 * math.pi / 2 * 0.92
            pts.append((nx + math.cos(a) * math.cos(t) * 23.65, H + 14.4 + math.sin(t) * 5.35, nz + math.sin(a) * math.cos(t) * 23.65))
        tube(P, pts, 0.2, "GB_nrWhite", 6)
    ring_band(P, nx, H + 19.0, nz, 2.9, 3.6, 0.8, "GB_nrWhite", 32)
    disc(P, nx, H + 19.8, nz, 3.6, "GB_nrWhite", 32)
    ring_band(P, nx, H + 14.2, nz, 23.3, 24.6, 0.25, "GB_nrWhite", 72)
    # 앞 계단 (바다 쪽 남)
    for k in range(4):
        P.box(8, 0.2, 1.0, "GB_stoneLight", nx, H + k * 0.2, nz + 23.6 - k * 0.5)
    # 등대 (흰 몸 + 붉은 지붕)
    lighthouse(P, 18, H, -4, 9, 1.4, "GB_white")
    # 바위 (인어상 받침 — 동상은 three 쪽)
    rockm(P, 26, 0.3, 10, 3, 3.2, 3, 15)
    # 해안 데크 산책로 (물결처럼 오르내림) + 난간
    x = -40
    while x < 40:
        y = 3.8 + math.sin(x * 0.12) * 0.6
        y2 = 3.8 + math.sin((x + 4) * 0.12) * 0.6
        P.face([(x, y + 0.25, 7.7), (x + 4, y2 + 0.25, 7.7), (x + 4, y2 + 0.25, 5.3), (x, y + 0.25, 5.3)], "GB_wood", [(0, 0), (2, 0), (2, 1), (0, 1)])
        P.box(0.2, y, 0.2, "GB_wood", x, 0, 7.6)
        P.box(0.2, y, 0.2, "GB_wood", x, 0, 5.4)
        P.beam((x, y + 1.25, 7.7), (x + 4, y2 + 1.25, 7.7), 0.08, 0.1, "GB_wood")
        P.box(0.1, 1.0, 0.1, "GB_wood", x, y + 0.25, 7.7)
        x += 4
    # 동백나무 (짙은 잎 + 붉은 꽃)
    rr = random.Random(7)
    for i in range(14):
        x, z = -40 + rr.random() * 80, -30 + rr.random() * 22
        h = 5 + rr.random() * 2
        if math.hypot(x - nx, z - nz) < 27:
            continue
        lite_tree(P, x, z, h, 2.6, 60 + i, H, "GB_camellia")
        for k in range(6):
            ellipsoid(P, x + (rr.random() - 0.5) * 3, H + h * 0.7 + rr.random() * 1.5, z + (rr.random() - 0.5) * 3, 0.25, 0.25, 0.25, "GB_red", 6, 4)
    P.finish()
    INFO["dongbaekseom"] = [-40, -46, 40, 12, 30]


# ═════════════════ 자갈치시장 (dioramaModels3 jagalchi: 부두 높이 Y = 2.3) ═════════════════
def jagalchi():
    P = Part("jagalchi")
    Y = 2.3
    x0, x1, z0, z1 = -35, 35, -27, -1
    c = (0, -14)
    # 7층 유리 커튼월 (4m 층, 멀리언 2.5m) + 층 띠 + 1층 시장 입구
    for a, b in (((x0, z1), (x1, z1)), ((x1, z0), (x1, z1)), ((x0, z0), (x1, z0)), ((x0, z0), (x0, z1))):
        curtain(P, a, b, Y + 4, Y + 28, 2.5, 4.0, "GB_jgGlass", "GB_mull", c=c, depth=0.3, mw=0.14, spandrel="GB_nrWhite")
        curtain(P, a, b, Y, Y + 4, 5.0, 4.0, "GB_glassDark", "GB_steel", c=c, depth=0.3)
    P.faceup([(x0, Y + 28, z0), (x1, Y + 28, z0), (x1, Y + 28, z1), (x0, Y + 28, z1)], "GB_roofFlat")
    bevel_box(P, 71, 0.6, 27, "GB_nrWhite", 0, Y + 27.6, -14, 0, 0.1)
    # 1층 앞 차양 + 기둥
    bevel_box(P, 70, 0.5, 4, "GB_steel", 0, Y + 4.2, 1.0, 0, 0.08)
    for k in range(8):
        P.cyl(0.18, 0.18, 4.2, 8, "GB_steel", -31.5 + k * 9, Y, 2.8)
    # 지붕 위 흰 갈매기 날개 셋 (곡선 껍질 + 끝 갈비)
    def wing_loop():
        pts = []
        for t in [k / 12 for k in range(13)]:  # 바깥 위 곡선 (-12,0)→(0,3.5) 조절점 (-6,9)
            pts.append(((1 - t) ** 2 * -12 + 2 * (1 - t) * t * -6, 2 * (1 - t) * t * 9 + t * t * 3.5))
        for t in [k / 12 for k in range(1, 13)]:
            pts.append((2 * (1 - t) * t * 6 + t * t * 12, (1 - t) ** 2 * 3.5 + 2 * (1 - t) * t * 9))
        for t in [k / 12 for k in range(1, 13)]:  # 안쪽 아래 곡선 (12,0)→(0,1.6) 조절점 (6,6)
            pts.append(((1 - t) ** 2 * 12 + 2 * (1 - t) * t * 6, 2 * (1 - t) * t * 6 + t * t * 1.6))
        for t in [k / 12 for k in range(1, 12)]:
            pts.append((2 * (1 - t) * t * -6 + t * t * -12, (1 - t) ** 2 * 1.6 + 2 * (1 - t) * t * 6))
        return pts
    wl = wing_loop()
    for i in range(3):
        cx = -22 + i * 22
        extrude_outline(P, [wl], 24, "GB_wing", lambda X, Y_, Z, cx=cx: (cx + X, Y + 28 + Y_, -14 + Z), smooth=True)
        for k in range(5):
            zz = -24 + k * 5
            P.cyl(0.18, 0.18, 2.0, 6, "GB_steel", cx - 6, Y + 28, zz)
            P.cyl(0.18, 0.18, 2.0, 6, "GB_steel", cx + 6, Y + 28, zz)
            P.cyl(0.25, 0.25, 1.6, 6, "GB_steel", cx, Y + 28, zz)
    # 바깥 좌판 줄 (빨간 고무 대야 · 파라솔)
    rr = random.Random(6)
    for i in range(18):
        x = -60 + i * 7
        bevel_box(P, 4, 0.9, 2.2, "GB_tray", x, Y, 6, 0, 0.06)
        for k in range(3):
            lathe(P, [(0, 0.35), (0.3, 0.45), (0.3, 0.01)], x - 1.2 + k * 1.2, Y + 0.9, 6, 12, "GB_basin")
        lathe(P, [(0, 2.4), (0.8, 0.01)], x, Y + 2.6, 6, 8, "GB_white" if rr.random() < 0.5 else "GB_tank")
        P.cyl(0.05, 0.05, 2.6, 5, "GB_steel", x, Y, 6)
    # 어선 (항구에 나란히): 배 몸 + 갑판 + 조타실 + 돛대
    for i in range(7):
        x, z = -54 + i * 17, 22
        hull = f"GB_hull{i % 4 + 1}"
        sec = [(-1.3, 2.2), (1.3, 2.2), (1.0, 0.4), (-1.0, 0.4)]
        lofts = [(z - 6.5, 0.35), (z - 5, 0.85), (z + 3, 1.0), (z + 6.5, 0.9)]
        for j in range(len(lofts) - 1):
            (za, ka), (zb, kb) = lofts[j], lofts[j + 1]
            for m in range(4):
                (ax_, ay_), (bx_, by_) = sec[m], sec[(m + 1) % 4]
                if m == 0:
                    continue
                P.face([(x + ax_ * ka, ay_ - 0.3, za), (x + bx_ * ka, by_ - 0.3, za), (x + bx_ * kb, by_ - 0.3, zb), (x + ax_ * kb, ay_ - 0.3, zb)][::-1], hull)
        P.face([(x - 1.3 * 0.35, 1.9, z - 6.5), (x + 1.3 * 0.35, 1.9, z - 6.5), (x + 1.0 * 0.35, 0.1, z - 6.5), (x - 1.0 * 0.35, 0.1, z - 6.5)], hull)
        P.face([(x - 1.3 * 0.9, 1.9, z + 6.5), (x - 1.0 * 0.9, 0.1, z + 6.5), (x + 1.0 * 0.9, 0.1, z + 6.5), (x + 1.3 * 0.9, 1.9, z + 6.5)], hull)
        P.box(2.4, 0.1, 12.4, "GB_white", x, 1.85, z)
        bevel_box(P, 2.4, 2.2, 3.0, "GB_white", x, 1.95, z + 1.5, 0, 0.1)
        P.box(2.42, 0.7, 2.9, "GB_winDark", x, 3.1, z + 1.5)
        P.cyl(0.08, 0.06, 6, 5, "GB_steel", x, 1.9, z - 2)
        P.beam((x, 7.5, z - 2), (x, 2.2, z - 6), 0.03, 0.03, "GB_steel")
    P.finish()
    INFO["jagalchi"] = [-62, -27, 62, 29, 40]


# ═════════════════ 감천문화마을 (dioramaModels2 gamcheon: 9단 비탈) ═════════════════
def gamcheon():
    P = Part("gamcheon")
    TD, TH, NT = 7, 3.4, 9
    z0 = 18
    W = 46
    # 비탈 단 (콘크리트 옹벽, 앞면에 줄눈)
    for i in range(1, NT + 1):
        zf = z0 - (i - 1) * TD
        d = 40 if i == NT else TD
        bevel_box(P, W * 2, i * TH, d, "GB_retain", 0, 0, zf - d / 2, 0, 0.05, 1, 3.0)
    pal = [f"GB_gc{k}" for k in range(len(GAM))]
    rr = random.Random(26)
    alleys = [-30, -8, 14, 34]
    houses = []
    for i in range(NT):
        y, zf = (i + 1) * TH, z0 - i * TD
        x = -W + 0.8 + rr.random() * 1.0
        while x < W - 3:
            w = 3.0 + rr.random() * 2.4
            if any(abs(x + w / 2 - a + (i % 2) * 2) < w / 2 + 0.9 for a in alleys):
                x += 1.8
                continue
            d = TD - 0.6 - rr.random() * 0.5
            fl = 1 + int(rr.random() * 2.6)
            h = 0.2 + fl * 2.7 + rr.random() * 0.4
            houses.append((x + w / 2, y, zf - 0.45 - d / 2, w, d, h, fl, pal[int(rr.random() * len(pal))]))
            x += w + 0.05 + rr.random() * 0.2
    for k, (hx, y, hz, w, d, h, fl, col) in enumerate(houses):
        hr = random.Random(900 + k)
        # 앞면: 층마다 창 1~2개 (실제로 파임) + 1층 문
        rows = [(y + 0.9 + f * 2.7, y + 2.2 + f * 2.7) for f in range(fl)]
        a, b = (hx - w / 2, hz + d / 2), (hx + w / 2, hz + d / 2)
        facade(P, a, b, y, y + h, col, rows, 1.9 if w > 4 else 2.4, 0.9, c=(hx, hz), depth=0.18, sill="GB_white", margin=0.8, uv=3.0)
        for a2, b2 in (((hx + w / 2, hz - d / 2), (hx + w / 2, hz + d / 2)), ((hx - w / 2, hz - d / 2), (hx - w / 2, hz + d / 2)), ((hx - w / 2, hz - d / 2), (hx + w / 2, hz - d / 2))):
            facade(P, a2, b2, y, y + h, col, [], 3, 1, c=(hx, hz), uv=3.0)
        if hr.random() < 0.55:
            P.box(0.9, 1.9, 0.08, "GB_ymDoor", hx + w * 0.3, y, hz + d / 2 + 0.03)
        roof_t = hr.random()
        if roof_t < 0.22:
            # 낮은 박공 기와지붕
            gc = f"GB_gr{k % 3 if k % 4 != 3 else 0}"
            P.push(0, hx, y + h, hz)
            hw, hd, rh = w / 2 + 0.25, d / 2 + 0.2, 0.95
            P.face([(-hw, 0, hd), (hw, 0, hd), (hw, rh, 0), (-hw, rh, 0)], gc)
            P.face([(hw, 0, -hd), (-hw, 0, -hd), (-hw, rh, 0), (hw, rh, 0)], gc)
            for sx in (-1, 1):
                P.face([(sx * (hw - 0.25), 0, -hd + 0.2), (sx * (hw - 0.25), 0, hd - 0.2), (sx * (hw - 0.25), rh * 0.95, 0)][::sx], col)
            P.pop()
        else:
            # 납작 옥상 (짙은 방수 칠) + 낮은 난간 + 물탱크·빨래 줄
            rc = f"GB_gr{0 if roof_t < 0.5 else 1 if roof_t < 0.7 else 2 if roof_t < 0.8 else 3}"
            P.faceup([(hx - w / 2, y + h + 0.02, hz - d / 2), (hx + w / 2, y + h + 0.02, hz - d / 2), (hx + w / 2, y + h + 0.02, hz + d / 2), (hx - w / 2, y + h + 0.02, hz + d / 2)], rc)
            for (px, pz, pw, pd) in ((hx, hz + d / 2 - 0.08, w, 0.16), (hx, hz - d / 2 + 0.08, w, 0.16), (hx - w / 2 + 0.08, hz, 0.16, d), (hx + w / 2 - 0.08, hz, 0.16, d)):
                P.box(pw, 0.6, pd, col, px, y + h, pz)
            if hr.random() < 0.5:
                P.cyl(0.55, 0.55, 1.1, 10, "GB_tank", hx + w * 0.25, y + h + 0.05, hz - d * 0.2)
            elif hr.random() < 0.4:
                P.beam((hx - w / 2 + 0.3, y + h + 1.4, hz), (hx + w / 2 - 0.3, y + h + 1.4, hz), 0.03, 0.03, "GB_steel")
                for sx in (-1, 1):
                    P.box(0.06, 1.4, 0.06, "GB_steel", hx + sx * (w / 2 - 0.3), y + h, hz)
    # 골목 계단 (단과 단을 잇는 좁은 계단) + 길
    for i in range(NT - 1):
        for a in alleys:
            ax_ = a - (i % 2) * 2
            steps(P, ax_, i * TH, z0 - (i + 1) * TD + 0.01, TH, 1.6, 1)
            P.box(1.8, 0.05, TD - 1.2, "GB_paving", ax_, (i + 1) * TH, z0 - (i + 1) * TD - TD / 2 + 0.6)
    # 단 앞 골목 담 (물고기 그림 담·회벽)
    for i in range(1, NT):
        P.box(W * 2, 0.9, 0.18, "GB_fishWall" if i % 3 == 1 else "GB_plaster", 0, i * TH, z0 - i * TD + 0.15, 0, (W / 4, 1))
    # 맨 아래 큰길 + 보도
    P.box(W * 2, 0.08, 8, "GB_asphalt", 0, 0, z0 + 4)
    P.box(W * 2, 0.15, 3, "GB_paving", 0, 0, z0 + 9.5)
    # 전망대 데크 + 난간
    P.box(10, 0.4, 5, "GB_wood", 34, 2 * TH, z0 - 2 * TD + 1.5)
    balustrade(P, [(29, 2 * TH + 0.4, z0 - 2 * TD + 4), (39, 2 * TH + 0.4, z0 - 2 * TD + 4)], 1.0, 1.2, None, "GB_wood", 0.12)
    P.finish()
    INFO["gamcheon"] = [-46, -45, 46, 30, 42]


# ═════════════════ 화진포의 성 (dioramaModels3 hwajinpoCastle: 언덕 H = 16) ═════════════════
def hwajinpo():
    P = Part("hwajinpo-castle")
    H = 16
    ST = "GB_hjStone"
    # 1층·2층 돌집 (창이 파인 벽) + 처마 돌림띠
    body = [(-9, -14.5), (5, -14.5), (5, -5.5), (-9, -5.5)]
    poly_facades(P, body, H, H + 7, ST, [(H + 1.2, H + 3.0), (H + 4.4, H + 6.2)], 2.6, 1.1, depth=0.35, sill="GB_stoneLight", keystone="GB_stoneLight", uv=2.0)
    bevel_prism(P, [(-9.3, -14.8), (5.3, -14.8), (5.3, -5.2), (-9.3, -5.2)], H + 7, H + 7.4, "GB_stoneLight", 0.06)
    up = [(-9, -14), (-1, -14), (-1, -6), (-9, -6)]
    poly_facades(P, up, H + 7.4, H + 10.4, ST, [(H + 8.2, H + 9.8)], 2.4, 1.0, depth=0.3, sill="GB_stoneLight", uv=2.0)
    P.faceup([(p[0], H + 10.4, p[1]) for p in up], "GB_roofFlat")
    # 톱니 성가퀴 (아래 지붕 앞 + 위층 둘레)
    for i in range(7):
        P.box(1.0, 0.8, 0.8, ST, -8 + i * 2.2, H + 7.4, -5.6, 0, (0.5, 0.4))
    for i in range(4):
        for z in (-14.2, -5.8):
            P.box(0.9, 0.7, 0.5, ST, -8.5 + i * 2.4, H + 10.4, z, 0, (0.5, 0.4))
    P.faceup([(-1, H + 7.4, -14.5), (5, H + 7.4, -14.5), (5, H + 7.4, -5.5), (-1, H + 7.4, -5.5)], "GB_roofFlat")
    # 둥근 탑 (창 둘·꼭대기 처마 + 원뿔 지붕)
    P.cyl(3.0, 3.2, 12, 24, ST, 6, H, -8, uvu=6)
    ring_band(P, 6, H + 11.6, -8, 3.0, 3.35, 0.4, "GB_stoneLight", 24)
    for yy in (H + 3, H + 7.5):
        for a in (math.pi / 2 - 0.4, 0.4):
            x, z = 6 + math.cos(a) * 3.05, -8 + math.sin(a) * 3.05
            P.push(math.pi / 2 - a, x, 0, z)
            P.box(0.8, 1.5, 0.15, "GB_winDark", 0, yy, 0)
            P.box(1.1, 0.15, 0.3, "GB_stoneLight", 0, yy - 0.15, 0.08)
            P.pop()
    lathe(P, [(0, 3.7), (1.4, 2.5), (3.0, 0.9), (3.6, 0.02)], 6, H + 12, -8, 24, "GB_hjRoof")
    P.cyl(0.06, 0.04, 1.4, 5, "GB_steel", 6, H + 15.5, -8)
    # 아치 문 + 계단 (바다 쪽 아래로)
    extrude_outline(P, [arch_loop(2.4, 3.0, 10), arch_loop(1.8, 2.6, 10)], 0.3, "GB_stoneLight", lambda X, Y, Z: (-2 + X, H + Y, -5.4 + Z))
    extrude_outline(P, [arch_loop(1.8, 2.6, 10)], 0.1, "GB_ymDoor", lambda X, Y, Z: (-2 + X, H + Y, -5.5 + Z))
    steps(P, -2, 0, 8, H, 2.4, 1)  # 벼랑 끝(z 8)에서 바닷가로 내려가는 돌계단
    # 앞 테라스 난간
    balustrade(P, [(-12, H, -3.5), (8, H, -3.5)], 0.9, 1.6, None, "GB_stoneLight", 0.2)
    # 소나무 (언덕 위)
    rr = random.Random(6)
    for i in range(16):
        h = 8 + rr.random() * 5
        lean = (rr.random() - 0.5) * 0.4
        x, z = -40 + rr.random() * 80, -16 - rr.random() * 24
        pine(P, x, H, z, h, i, lean)
    P.finish()
    INFO["hwajinpo-castle"] = [-42, -42, 42, 9, 32]


# ═════════════════ 선교장 (dioramaModels2 seongyojang) ═════════════════
def seongyojang():
    P = Part("seongyojang")
    P.box(70, 0.08, 56, "GB_sand", 0, 0, 0, 0, (10, 8))
    px, pz, pw, pd = -14, 12, 30, 18
    # 네모 연못: 장대석 호안 + 물 + 연잎·연꽃
    for (x, z, w, d) in ((px, pz - pd / 2 - 0.3, pw + 1.2, 0.6), (px, pz + pd / 2 + 0.3, pw + 1.2, 0.6), (px - pw / 2 - 0.3, pz, 0.6, pd), (px + pw / 2 + 0.3, pz, 0.6, pd)):
        bevel_box(P, w, 0.55, d, "GB_granite", x, -0.25, z, 0, 0.06)
    P.faceup([(px - pw / 2, 0.3, pz - pd / 2), (px + pw / 2, 0.3, pz - pd / 2), (px + pw / 2, 0.3, pz + pd / 2), (px - pw / 2, 0.3, pz + pd / 2)], "GB_water")
    rr = random.Random(5)
    for i in range(140):
        x, z = px - pw / 2 + 1 + rr.random() * (pw - 2), pz - pd / 2 + 1 + rr.random() * (pd - 2)
        s = 0.6 + rr.random() * 0.8
        disc(P, x, 0.34 + (i % 3) * 0.01, z, 0.7 * s, "GB_lotus", 9)
        if i < 30:
            P.cyl(0.02, 0.02, 0.4, 4, "GB_lotus", x + 0.2, 0.34, z)
            lathe(P, [(0, 0.12), (0.18, 0.3), (0.34, 0.2), (0.36, 0.01)], x + 0.2, 0.7, z, 8, "GB_lotusF")
    # 활래정 (ㄱ자, 일부가 연못에 돌기둥으로 섬)
    rect_pav(P, [2.6, 2.6, 2.6], [2.5, 2.5], 1.4, 2.7, 3.0, 1.4, x=px + 6, z=pz - pd / 2 + 1.5)
    rect_pav(P, [2.5, 2.5], [2.5], 1.4, 2.7, 2.6, 1.2, x=px + 12.5, z=pz - pd / 2 + 4.5, ry=math.pi / 2)
    # 열화당 (사랑채) · 행랑채
    house(P, 14, 6, 3.0, "hipgable", 14, -6)
    house(P, 44, 4.2, 2.5, "gable", 0, -20)
    jars(P, 26, 6, 9)
    pine(P, px + 18, 0, pz + 6, 9, 3, 0.2)
    for i in range(6):
        pine(P, -30 + i * 9 + rr.random() * 3, 0, -26 - rr.random() * 2, 8 + rr.random() * 3, 20 + i, (rr.random() - 0.5) * 0.3)
    P.finish()
    INFO["seongyojang"] = [-35, -28, 35, 28, 12]


# ═════════════════ 임영관 삼문 (dioramaModels3 imyeonggwan) ═════════════════
def imyeonggwan():
    P = Part("imyeonggwan")
    P.box(70, 0.1, 60, "GB_paving", 0, 0, 0, 0, (9, 8))
    # 삼문: 정면 3칸·측면 2칸, 단청 없는 나무색, 맞배지붕 (주심포)
    bevel_box(P, 14, 0.6, 8, "GB_granite", 0, 0, 10, 0, 0.06)
    steps(P, 0, 0, 14.0, 0.6, 3.6, 1)
    steps(P, 0, 0, 6.0, 0.6, 3.6, -1)
    xs = centered([3.6, 4.0, 3.6])
    for x in xs:
        for z in (7.4, 10, 12.6):
            P.cyl(0.45, 0.4, 0.25, 10, "GB_stoneLight", x, 0.6, z)
            lathe(P, [(0, 0.27), (1.2, 0.31), (2.4, 0.29), (3.6, 0.24)], x, 0.6, z, 14, "GB_ymWood", top=True)
    # 판문 셋 (띠장·문고리)
    for i in range(3):
        w = 3.6 if i == 1 else 3.2
        cx = (xs[i] + xs[i + 1]) / 2
        P.box(w, 3.4, 0.18, "GB_ymDoor", cx, 0.6, 10)
        for yy in (1.2, 2.3, 3.4):
            P.box(w, 0.12, 0.26, "GB_ymBeam", cx, 0.6 + yy - 0.06, 10)
        P.box(0.08, 3.4, 0.24, "GB_ymBeam", cx, 0.6, 10)
        for sx in (-1, 1):
            torus(P, 0.12, 0.025, "GB_bronze", (cx + sx * 0.25, 2.2, 10.15), "z", 10, 4)
    # 창방·평방·주심포 공포 + 들보 머리
    P.box(xs[3] * 2 + 0.6, 0.45, 5.8, "GB_ymBeam", 0, 4.2, 10)
    for x in xs:
        P.box(0.9, 0.6, 6.2, "GB_ymBeam", x, 4.65, 10)
        for z in (7.0, 13.0):
            P.box(0.5, 0.35, 0.5, "GB_ymWood", x, 4.65, z)
            P.box(0.35, 0.3, 1.1, "GB_ymWood", x, 5.0, z)
            P.box(0.6, 0.25, 0.6, "GB_ymWood", x, 5.3, z)
    r = dict(A=xs[3] + 1.6, B=2.6 + 2.0, L=0, H=3.4, type="gable", t=0.45, rw=0.45, lift=0.3, rafters=True)
    roof(P, r, (0, eave_y(r, 2.6, 5.25), 10))
    # 뒤 객사 전대청 (정면 3칸 맞배) + 좌우 동대청·서헌 (팔작)
    temple_hall(P, [4, 4.4, 4], [3.4, 3.4], -14, 0, 4.4, 4.6, 2.4, "gable", plat=1.2, bracket=0.8, front="open")
    for sx in (-1, 1):
        temple_hall(P, [3.4, 3.4, 3.4, 3.4], [3, 3], -14, 0, 3.4, 3.4, 1.8, "hipgable", x=sx * 19, plat=0.8, bracket=0.5, front="window")
    tiled_wall(P, (-30, 0, 14), (-6.4, 0, 14), 2.2, 0.6)
    tiled_wall(P, (6.4, 0, 14), (30, 0, 14), 2.2, 0.6)
    # 마당 나무
    rr = random.Random(3)
    for i in range(5):
        lite_tree(P, -28 + i * 14 + rr.random() * 3, -26 + rr.random() * 2, 9, 4, 30 + i, 0.1)
    P.finish()
    INFO["imyeonggwan"] = [-35, -30, 35, 30, 13]


# ═════════════════ 속초아이 대관람차 (dioramaModels3 sokchoBeach: 바퀴 가운데 x -10, z -26, R 30) ═════════════════
EYE_X, EYE_Z, EYE_R = -10, -26, 30


def sokcho_eye():
    """받침(움직이지 않는 것): A자 트러스 다리 둘 · 바닥 · 매표 건물 · 파라솔"""
    P = Part("sokcho-eye")
    x, z, R = EYE_X, EYE_Z, EYE_R
    hub = R + 5
    for sz in (-1, 1):
        top = (x, hub, z + sz * 1.0)
        for sx in (-1, 1):
            foot = (x + sx * R * 0.42, 0, z + sz * 4)
            for o in (-0.7, 0.7):
                P.beam((foot[0] + o, 0.6, foot[2]), (top[0] + o * 0.3, top[1], top[2]), 0.45, 0.45, "GB_eyeFrame")
            for k in range(1, 8):
                t0, t1 = k / 8, (k + 0.5) / 8
                p0 = (foot[0] + (top[0] - foot[0]) * t0, foot[1] + (top[1] - foot[1]) * t0, foot[2] + (top[2] - foot[2]) * t0)
                p1 = (foot[0] + (top[0] - foot[0]) * t1, foot[1] + (top[1] - foot[1]) * t1, foot[2] + (top[2] - foot[2]) * t1)
                P.beam((p0[0] - 0.7 * (1 - t0 * 0.7), p0[1], p0[2]), (p1[0] + 0.7 * (1 - t1 * 0.7), p1[1], p1[2]), 0.15, 0.15, "GB_eyeFrame")
                P.beam((p0[0] - 0.7 * (1 - t0 * 0.7), p0[1], p0[2]), (p0[0] + 0.7 * (1 - t0 * 0.7), p0[1], p0[2]), 0.12, 0.12, "GB_eyeFrame")
            bevel_box(P, 2.6, 1.0, 2.6, "GB_eyeBase", foot[0], 0.6, foot[2], 0, 0.1)
        P.beam((x - R * 0.42 * 0.45, hub * 0.45, z + sz * 2.6), (x + R * 0.42 * 0.45, hub * 0.45, z + sz * 2.6), 0.4, 0.4, "GB_eyeFrame")
    # 축 받침 상자
    for sz in (-1, 1):
        bevel_box(P, 2.2, 2.2, 1.0, "GB_eyeFrame", x, hub - 1.1, z + sz * 2.4, 0, 0.1)
    bevel_box(P, R * 0.9, 1.2, 9, "GB_eyeBase", x, 0.6, z, 0, 0.1)
    # 탑승장 (바퀴 밑) + 매표 건물 (유리 커튼월)
    bevel_box(P, 8, 2.6, 6, "GB_eyeBase", x, 1.8, z + 0, 0, 0.1)
    for a, b in (((x - 10, -37), (x + 10, -37)), ((x - 10, -47), (x + 10, -47)), ((x - 10, -47), (x - 10, -37)), ((x + 10, -47), (x + 10, -37))):
        curtain(P, a, b, 0.6, 5.6, 2.5, 5.0, "GB_glassDark", "GB_mull", c=(x, -42), depth=0.2)
    bevel_box(P, 21, 0.4, 11, "GB_white", x, 5.6, -42, 0, 0.06)
    # 파라솔 30
    rr = random.Random(3)
    cols = ["GB_red", "GB_tank", "GB_orange"]
    for i in range(30):
        px, pz = 20 + (i % 10) * 7, -4 + (i // 10) * 7
        P.cyl(0.05, 0.05, 2.4, 5, "GB_steel", px, 0.6, pz)
        lathe(P, [(0, 1.4), (0.6, 0.01)], px, 2.75, pz, 10, cols[int(rr.random() * 3)])
        P.box(1.8, 0.1, 0.7, "GB_white", px + 0.6, 0.65, pz + 0.8)
    P.finish()
    INFO["sokcho-eye"] = [-30, -48, 90, 14, 66]


def sokcho_eye_wheel():
    """도는 바퀴 (원점 = 바퀴 축 가운데, xy 면): 이중 고리 트러스 테 + 지그재그 + 가로대 + 케이블 살 + 축"""
    P = Part("sokcho-eye-wheel")
    R, n = EYE_R, 36
    R2 = R - 1.8
    for sz in (-1.0, 1.0):
        torus(P, R, 0.22, "GB_eyeRim", (0, 0, sz), "z", 96, 6)
        torus(P, R2, 0.18, "GB_eyeRim", (0, 0, sz), "z", 96, 6)
    m = n * 3
    for i in range(m):
        a, a1 = i / m * 2 * math.pi, (i + 0.5) / m * 2 * math.pi
        a2 = a + 2 * math.pi / m
        for sz in (-1.0, 1.0):
            P.beam((math.cos(a) * R, math.sin(a) * R, sz), (math.cos(a1) * R2, math.sin(a1) * R2, sz), 0.1, 0.1, "GB_eyeRim")
            P.beam((math.cos(a1) * R2, math.sin(a1) * R2, sz), (math.cos(a2) * R, math.sin(a2) * R, sz), 0.1, 0.1, "GB_eyeRim")
        if i % 3 == 0:
            P.beam((math.cos(a) * R, math.sin(a) * R, -1), (math.cos(a) * R, math.sin(a) * R, 1), 0.12, 0.12, "GB_eyeRim")
            P.beam((math.cos(a) * (R + 0.2), math.sin(a) * (R + 0.2), 0), (math.cos(a) * (R + 1.0), math.sin(a) * (R + 1.0), 0), 0.12, 0.12, "GB_eyeRim")  # 칸 매다는 팔
    for i in range(n * 2):
        a = i / (n * 2) * 2 * math.pi
        for sz in (-1, 1):
            P.beam((0, 0, sz * 1.6), (math.cos(a) * R2, math.sin(a) * R2, -sz * 1.0), 0.05, 0.05, "GB_eyeRim")
    # 축 (z 방향 원통) + 테
    P.push(0, 0, 0, 0)
    for k in range(16):
        a0, a1 = 2 * math.pi * k / 16, 2 * math.pi * (k + 1) / 16
        P.face([(math.cos(a0) * 1.0, math.sin(a0) * 1.0, -2), (math.cos(a1) * 1.0, math.sin(a1) * 1.0, -2), (math.cos(a1) * 1.0, math.sin(a1) * 1.0, 2), (math.cos(a0) * 1.0, math.sin(a0) * 1.0, 2)][::-1], "GB_eyeFrame")
    for sz in (-2, 2):
        pts = [(math.cos(2 * math.pi * k / 16) * 1.0, math.sin(2 * math.pi * k / 16) * 1.0, sz) for k in range(16)]
        P.face(pts if sz > 0 else pts[::-1], "GB_eyeFrame")
    P.pop()
    P.finish()
    INFO["sokcho-eye-wheel"] = [-31, -3, 31, 3, 31]


ALL = [gw_tower, gw_anchor, nurimaru, jagalchi, gamcheon, hwajinpo, seongyojang, imyeonggwan, sokcho_eye, sokcho_eye_wheel]
NODE = {"gw_tower": "GwTower", "gw_anchor": "GwAnchor", "nurimaru": "dongbaekseom", "hwajinpo": "hwajinpo-castle", "sokcho_eye": "sokcho-eye", "sokcho_eye_wheel": "sokcho-eye-wheel"}
VIEWS = {
    "GwTower": ((-80, 60, 90), (0, 55, 0)),
    "GwAnchor": ((AX - 90, 40, 80), (AX, 20, 0)),
    "dongbaekseom": ((30, 40, 60), (-12, 14, -20)),
    "jagalchi": ((-60, 45, 80), (0, 18, -10)),
    "gamcheon": ((-50, 45, 75), (0, 14, -5)),
    "hwajinpo-castle": ((-25, 35, 30), (0, 20, -10)),
    "seongyojang": ((-40, 30, 50), (0, 2, 0)),
    "imyeonggwan": ((-30, 20, 45), (0, 4, 0)),
    "sokcho-eye": ((40, 40, 70), (0, 15, -20)),
    "sokcho-eye-wheel": ((30, 10, 60), (0, 0, 0)),
}

if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    prev = "--preview" in args
    only = [a for a in args if not a.startswith("--")]
    for fn in ALL:
        if not only or fn.__name__ in only:
            fn()
    if prev:
        for ob in list(bpy.data.objects):
            if ob.type == "MESH" and ob.name in VIEWS:
                eye, tgt = VIEWS[ob.name]
                preview(ob.name, f"/tmp/claude-0/s/660410581082/scratchpad/prev/{ob.name}.png", eye, tgt)
    else:
        names = [NODE.get(fn.__name__, fn.__name__) for fn in ALL if not only or fn.__name__ in only]
        gw = [n for n in names if n.startswith("Gw")]
        rest = [n for n in names if not n.startswith("Gw")]
        export_nodes(OUT, rest)
        if gw:
            # 광안대교 조각 둘은 한 파일 (gwangan.glb) 에 노드로
            bpy.ops.object.select_all(action="DESELECT")
            for ob in bpy.data.objects:
                if ob.name in gw:
                    ob.select_set(True)
            out = os.path.abspath(os.path.join(OUT, "gwangan.glb"))
            bpy.ops.export_scene.gltf(filepath=out, export_format="GLB", use_selection=True, export_yup=True, export_apply=True, export_normals=True,
                                      export_texcoords=True, export_materials="EXPORT", export_animations=False, export_cameras=False, export_lights=False)
            print(f"saved gwangan.glb {os.path.getsize(out)} B")
        print("INFO " + json.dumps(INFO, default=lambda o: round(o, 3)))
