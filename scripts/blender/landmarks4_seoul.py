"""
4차: 서울 랜드마크 7곳(+부산 롯데월드)을 블렌더로 (scripts/blender/landmarks4_seoul.py → public/models/lm/<id>.glb)

서울시청(옛 청사·새 청사 물결 유리) · 서울중앙성원 · 선정릉 · 롯데월드 어드벤처(서울·부산) · 세종문화회관 · 신세계백화점 본점 · 더현대 서울
원점·방향·높이는 예전 three.js 모형(dioramaModels2·3·6·8·9.ts)과 같음 → 걷는 길·현판·조명·움직이는 것(회전목마·풍선·해적선·
코스터 열차·LED 화면·글자)은 three.js 쪽 그대로. 무늬 재질(창 그림·판석·창살)은 three 쪽 extra 재질로 바뀜.
실행: python3 scripts/blender/landmarks4_seoul.py [-- 함수이름…] [--preview]
"""
import json
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from l4_kit import *  # noqa: F401,F403,E402
from l4_kit import (Part, bevel_box, bevel_prism, facade, poly_facades, curtain, extrude_outline, arch_loop, arc_pts,  # noqa: E402
                    lathe_ring, disc, ring_band, dome, reg, sub, add, mul, norm, dot)
from modern_kit import lathe, ellipsoid, torus, tube, export_nodes, preview, steps, box_uv, merge_bm  # noqa: E402
from palace_kit import tiled_wall, dapo  # noqa: E402
from hanok_kit import roof, hall, eave_y, centered, balustrade, pine, tree  # noqa: E402
from palace_kit import big_tree  # noqa: E402
from seoul_modern import flare_box, castle_tower, oval_ring, oval_lathe  # noqa: E402

import bpy  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "..", "public", "models", "lm")
INFO = {}


# ═════════════════ 서울시청: 옛 청사(서울도서관, 1926 석조 4층 + 시계탑) · 새 청사(앞으로 굽어 넘어오는 유리 물결) ═════════════════
def seoul_plaza():
    P = Part("seoul-plaza")
    P.box(110, 0.1, 100, "GB_paving", 0, 0, 0, 0, (14, 12))
    disc(P, 0, 0.16, 26, 30, "GB_lawn", 64, 1, 17 / 30)
    ring_band(P, 0, 0.1, 26, 29.6, 30.4, 0.14, "GB_granite", 64, 1, 17 / 30)  # 잔디 돌 테두리
    # ── 옛 청사 바닥 윤곽: 가운데 몸채 + 앞으로 나온 양 날개 + 가운데 탑 몸 ──
    plan = [(-31, -12), (31, -12), (31, 10), (23, 10), (23, 4), (7, 4), (7, 5.2), (-7, 5.2), (-7, 4), (-23, 4), (-23, 10), (-31, 10)]
    bevel_prism(P, plan, 0, 0.9, "GB_granite", 0.06)  # 굽돌
    # 1층: 짙은 화강석, 아래 창 / 2~4층: 밝은 돌, 창 세로 줄
    poly_facades(P, plan, 0.9, 3.9, "GB_granite", [(1.5, 3.3)], 3.6, 1.5, depth=0.4, sill=None, keystone="GB_stoneLight")
    bevel_prism(P, [(x * 1.006 + (0.18 if x > 0 else -0.18), z + (0.18 if z > -3 else -0.18)) for x, z in plan], 3.8, 4.15, "GB_stoneLight", 0.05)
    poly_facades(P, plan, 4.15, 15, "GB_chStone", [(4.9, 6.9), (8.3, 10.3), (11.7, 13.5)], 3.6, 1.5, depth=0.35)
    # 처마 돌림띠 (내민 두 단 + 이 모양 장식) · 옥상 난간
    grow = lambda d: [(x + (d if x > 0 else -d), z + (d if z > -3 else -d)) for x, z in plan]  # noqa: E731
    bevel_prism(P, grow(0.25), 15, 15.35, "GB_stoneLight", 0.06)
    bevel_prism(P, grow(0.55), 15.35, 15.8, "GB_stoneLight", 0.08)
    for x in range(-30, 31, 2):
        P.box(0.35, 0.22, 0.3, "GB_stoneLight", x, 14.8, 10.25 if abs(x) > 23 else (5.45 if abs(x) < 7 else 4.25))
    bevel_prism(P, grow(0.1), 15.8, 16.7, "GB_chStone", 0.05)
    P.prism([(x * 0.97, z * 0.97 - 0.3) for x, z in plan], 15.8, 16.0, "GB_sgRoof", "GB_sgRoof")
    # 날개 앞면 기둥 장식 (2~4층을 잇는 큰 붙임기둥)
    for wx in (-27, 27):
        for dx in (-3.3, 3.3):
            bevel_box(P, 0.9, 10.6, 0.45, "GB_stoneLight", wx + dx, 4.15, 10.2, 0, 0.06)
    # ── 가운데 탑: 4층 위 2개 층 + 시계 단 + 둥근 지붕 ──
    tw = [(-7, -12), (7, -12), (7, 5.2), (-7, 5.2)]
    poly_facades(P, tw, 16.7, 20, "GB_chStone", [(17.4, 19.3)], 3.4, 1.3, depth=0.3)
    bevel_prism(P, [(-7.5, -12.5), (7.5, -12.5), (7.5, 5.7), (-7.5, 5.7)], 20, 20.8, "GB_stoneLight", 0.1)
    for sx in (-1, 1):
        for sz in (-12, 5.2):
            bevel_box(P, 1.1, 19.9, 1.1, "GB_stoneLight", sx * 6.75, 0.9, sz - (0.3 if sz < 0 else -0.3), 0, 0.08)  # 탑 모서리 기둥
    bevel_box(P, 7, 6, 7, "GB_chStone", 0, 20.8, -3.5, 0, 0.08)
    for f in range(4):
        a = f * math.pi / 2
        P.push(a, 0, 0, -3.5)
        bevel_box(P, 7.6, 0.5, 0.4, "GB_stoneLight", 0, 26.6, 3.4, 0, 0.06)
        P.pop()
    # 시계 (남쪽 면) — 테 + 판 + 바늘 (10시 10분)
    P.push(0, 0, 23.6, 0.06)
    pts = [(1.55 * math.cos(2 * math.pi * k / 32), 1.55 * math.sin(2 * math.pi * k / 32), 0.0) for k in range(32)]
    P.face(pts, "GB_clock")
    rim = [(1.8 * math.cos(2 * math.pi * k / 32), 1.8 * math.sin(2 * math.pi * k / 32), -0.02) for k in range(32)]
    P.face(rim, "GB_stoneLight")
    for k in range(12):
        a = 2 * math.pi * k / 12
        P.box(0.08, 0.28, 0.04, "GB_dark", 1.3 * math.cos(a), 1.3 * math.sin(a) - 0.14, 0.02, 0)
    P.beam((0, 0, 0.05), (-0.75, 0.55, 0.05), 0.09, 0.04, "GB_dark")
    P.beam((0, 0, 0.07), (1.05, 0.62, 0.07), 0.06, 0.04, "GB_dark")
    P.pop()
    lathe(P, [(0, 3.6), (0.6, 3.4), (1.6, 2.6), (2.4, 1.2), (2.8, 0.3), (3.0, 0.01)], 0, 27.1, -3.5, 24, "GB_copper")
    P.cyl(0.12, 0.08, 3.2, 8, "GB_ridgeCap", 0, 30.0, -3.5)
    # ── 정문 현관: 돌기둥 넷 + 위 발코니 난간 ──
    for x in (-4.2, -1.4, 1.4, 4.2):
        P.cyl(0.42, 0.42, 0.5, 12, "GB_stoneLight", x, 0.9, 7.4)
        P.cyl(0.34, 0.3, 6.6, 16, "GB_chStone", x, 1.4, 7.4)
        bevel_box(P, 0.85, 0.4, 0.85, "GB_stoneLight", x, 8.0, 7.4, 0, 0.05)
    bevel_box(P, 10.4, 0.9, 3.2, "GB_stoneLight", 0, 8.4, 6.6, 0, 0.08)
    for x in [i * 0.55 - 4.7 for i in range(18)]:
        P.cyl(0.11, 0.11, 0.7, 6, "GB_stoneLight", x, 9.3, 8.0)
    P.box(10.2, 0.16, 0.3, "GB_stoneLight", 0, 10.0, 8.0)
    P.box(4.2, 3.4, 0.2, "GB_door", 0, 0.9, 5.25)
    steps(P, 0, 0, 9.0, 0.9, 9, 1)
    # ── 새 청사: 뒤로 높아지며 앞으로 굽어 넘어오는 유리 물결 (13층), 세로 멀리언 3m·층마다 가로 ──
    Wd, N = 70.0, 34

    def prof(t):
        if t < 0.7:
            u = t / 0.7
            return -22 + 15 * u * u, 48 * u
        u = (t - 0.7) / 0.3
        return -7 - 45 * u, 48 + 4 * math.sin(u * math.pi) - 2 * u

    pr = [prof(i / N) for i in range(N + 1)]
    cols = 24
    for i in range(N):
        (za, ya), (zb, yb) = pr[i], pr[i + 1]
        for j in range(cols):
            x0, x1 = -Wd / 2 + Wd * j / cols, -Wd / 2 + Wd * (j + 1) / cols
            q = [(x0, ya, za), (x1, ya, za), (x1, yb, zb), (x0, yb, zb)]
            P.face2(q, "GB_chGlass", [(j / cols, i / N), ((j + 1) / cols, i / N), ((j + 1) / cols, (i + 1) / N), (j / cols, (i + 1) / N)])
    for j in range(cols + 1):
        x = -Wd / 2 + Wd * j / cols
        for i in range(N):
            (za, ya), (zb, yb) = pr[i], pr[i + 1]
            P.beam((x, ya, za + 0.12), (x, yb, zb + 0.12), 0.18, 0.3, "GB_mull")
    # 층 띠: 높이 3.7m 마다 (물결 면을 따라), 위 지붕 쪽은 6m 마다
    for i in range(N + 1):
        z, y = pr[i]
        if i % 2 == 0:
            P.beam((-Wd / 2, y, z + 0.12), (Wd / 2, y, z + 0.12), 0.22, 0.26, "GB_mull")
    # 몸채 (물결 뒤): 옆·뒤 커튼월 + 지붕, 옆면 물결 테두리를 막는 유리
    for a, b in [((-35, -23), (-35, -53)), ((35, -23), (35, -53)), ((-35, -53), (35, -53))]:
        curtain(P, a, b, 0, 44, 3.0, 3.4, "GB_chGlass", "GB_mull", c=(0, -38), uvw=6, uvh=6.8, spandrel="GB_mull")
    P.box(69.6, 0.6, 30, "GB_sgRoof", 0, 43.6, -38)
    for sx in (-1, 1):
        side = [(z, y) for z, y in pr] + [(-53, 46.0), (-53, 0)]
        extrude_outline(P, [side], 0.3, "GB_chGlass", lambda X, Y, Z, sx=sx: (sx * 35 + Z * sx, Y, X), uv=6)
        for i in range(0, N, 2):
            (za, ya), (zb, yb) = pr[i], pr[i + 2] if i + 2 <= N else pr[N]
            P.beam((sx * 35.25, ya, za), (sx * 35.25, yb, zb), 0.25, 0.25, "GB_mull")
    # 아래 1층 유리 로비 (물결 밑)
    curtain(P, (-34, -21.5), (34, -21.5), 0, 6, 3, 3, "GB_winDark", "GB_mull", c=(0, -38))
    P.finish()
    INFO["seoul-plaza"] = [-55, -53, 55, 50, 52]


# ═════════════════ 서울중앙성원 (이태원, 1976): 흰 벽 · 파란 타일 띠 · 깊은 아치 현관(이완) · 팔각 북 위 둥근 지붕 · 미나렛 둘 ═════════════════
def crescent(P, x, y, z, r, mat="GB_gold"):
    """꼭대기 초승달 (세운 고리의 3/4)"""
    torus(P, r, r * 0.16, mat, (x, y, z), "z", 20, 6, math.pi * 1.45, -math.pi * 0.22)


def pointed_frame(P, x, y, z, w, h, mat, th=0.5, out=0.12, glass="GB_winDark", face=1):
    """뾰족 아치 창: 파란 타일 테(구멍 뚫린 판) + 안쪽 유리 — z 면 앞(face 쪽)에 붙임"""
    outer = arch_loop(w + th * 2, h + th, 10, True)
    inner = arch_loop(w, h, 10, True)
    extrude_outline(P, [outer, inner], out, mat, lambda X, Y, Z: (x + X * face, y + Y, z + face * (Z + out / 2)))
    extrude_outline(P, [inner], 0.02, glass, lambda X, Y, Z: (x + X * face, y + Y, z + face * (Z + 0.01)))


def seoul_mosque():
    P = Part("seoul-mosque")
    W, B = "GB_mosque", "GB_mosqueBlue"
    P.box(60, 0.1, 50, "GB_paving", 0, 0, 0, 0, (8, 7))
    # 언덕 위 기단 + 넓은 계단 (양옆 낮은 담)
    bevel_box(P, 40, 3, 26, "GB_granite", 0, 0, -8, 0, 0.08, uv=3)
    steps(P, 0, 0, 5, 3, 14, 1)
    for sx in (-1, 1):
        P.box(0.6, 3.6, 5.2, "GB_granite", sx * 7.3, 0, 7.6)
        bevel_box(P, 0.9, 0.3, 5.4, "GB_stoneLight", sx * 7.3, 3.5, 7.6, 0, 0.05)
    # 앞마당 난간
    for sx in (-1, 1):
        balustrade(P, [(sx * 7.6, 3, 4.6), (sx * 19.6, 3, 4.6), (sx * 19.6, 3, -20.6)], 0.9, 1.6, None, "GB_mosque", 0.22)
    y = 3
    # 기도실 몸채 + 위 파란 타일 띠 + 흰 처마 + 톱니 장식
    bevel_box(P, 28, 12, 16, W, 0, y, -10, 0, 0.06, uv=4)
    P.box(28.3, 0.9, 16.3, B, 0, y + 10.4, -10)
    for i in range(28):
        xx = -13.5 + i
        for zz in (-1.84, -18.16):
            P.push(math.pi / 4, xx, y + 10.85, zz)
            P.box(0.36, 0.36, 0.05, "GB_white", 0, -0.18, 0)
            P.pop()
    bevel_box(P, 30, 0.8, 18, W, 0, y + 12, -10, 0, 0.12)
    for i in range(30):
        for zz in (-1.3, -18.7):
            P.box(0.5, 0.55, 0.4, W, -14.5 + i, y + 12.8, zz)
    for i in range(18):
        for xx in (-14.7, 14.7):
            P.box(0.4, 0.55, 0.5, W, xx, y + 12.8, -18.5 + i)
    # 옆·뒤 벽 뾰족 아치 창 (두 층)
    for xx in (-10.5, -6.5, 6.5, 10.5):
        for yy, hh in ((y + 1.4, 3.2), (y + 6.0, 3.0)):
            pointed_frame(P, xx, yy, -2.0, 1.6, hh, B, 0.35, 0.1)
    for zz in (-14.5, -10, -5.5):
        for sx in (-1, 1):
            for yy, hh in ((y + 1.4, 3.2), (y + 6.0, 3.0)):
                P.push(sx * math.pi / 2, sx * 14.0, 0, zz)
                pointed_frame(P, 0, yy, 0, 1.6, hh, B, 0.35, 0.1)
                P.pop()
    # 정면 현관(이완): 네모 틀 + 깊은 뾰족 아치 홈 + 파란 타일 테 + 안쪽 벽(문 셋·창)
    PW, PH, PD = 12.0, 16.0, 3.2
    hole = arch_loop(7.2, 12.0, 14, True)
    extrude_outline(P, [[(-PW / 2, 0), (PW / 2, 0), (PW / 2, PH), (-PW / 2, PH)], hole], PD, W, lambda X, Y, Z: (X, y + Y, -0.6 + Z))
    extrude_outline(P, [arch_loop(8.6, 12.8, 14, True), hole], 0.14, B, lambda X, Y, Z: (X, y + Y, -0.6 + PD / 2 + 0.07 + Z))
    P.box(PW + 0.4, 1.4, PD + 0.4, B, 0, y + PH - 2.6, -0.6)
    bevel_box(P, PW + 0.8, 0.7, PD + 0.8, W, 0, y + PH - 1.2, -0.6, 0, 0.1)
    for i in range(13):
        P.box(0.5, 0.6, PD + 0.6, W, -PW / 2 + 0.2 + i * (PW - 0.4) / 12, y + PH - 0.5, -0.6)
    # 홈 안쪽: 뒤 벽 + 무카르나스 닮은 층층 받침(아치 꼭대기)
    P.box(7.4, 12, 0.3, W, 0, y, -2.2)
    for k in range(5):
        w = 7.0 - k * 1.25
        P.box(w, 0.5, 0.9 - k * 0.12, B if k % 2 else W, 0, y + 8.4 + k * 0.62, -1.9 + 0.1 * k)
    for dx in (-2.2, 0, 2.2):
        P.box(1.6, 2.8 if dx else 3.4, 0.1, "GB_door", dx, y, -2.0)
    pointed_frame(P, 0, y + 4.6, -2.0, 2.4, 3.0, B, 0.3, 0.08)
    # 팔각 북(창) + 양파 닮은 둥근 지붕 + 꼭대기 초승달
    dz = -10
    lathe_ring(P, [(0, 6.2), (2.8, 6.2)], 0, y + 12.8, dz, 8, W, phase=math.pi / 8, smooth=False)
    ring_band(P, 0, y + 15.6, dz, 5.6, 6.6, 0.45, B, 8)
    for k in range(8):
        a = math.pi / 8 + 2 * math.pi * k / 8 + math.pi / 8
        P.push(-a + math.pi / 2, math.cos(a) * 5.74, 0, dz + math.sin(a) * 5.74)
        pointed_frame(P, 0, y + 13.3, 0, 0.9, 1.9, B, 0.22, 0.06)
        P.pop()
    dome(P, 0, y + 16.0, dz, 5.9, 6.9, "GB_dome", 32, 12, onion=0.12)
    lathe(P, [(0, 0.5), (0.4, 0.35), (0.9, 0.18), (2.0, 0.1), (2.2, 0.01)], 0, y + 22.7, dz, 12, "GB_gold")
    crescent(P, 0, y + 25.6, dz, 0.55)
    # 미나렛 둘: 네모 받침 → 팔각 몸 → 받침 고리(층층) 발코니·난간 → 위 몸 → 작은 정자 → 연필 지붕 → 초승달
    for sx in (-1, 1):
        mx, mz = sx * 11, -1.0
        bevel_box(P, 3.4, 4.0, 3.4, W, mx, y, mz, 0, 0.08)
        P.box(3.5, 0.5, 3.5, B, mx, y + 3.4, mz)
        P.cyl(1.4, 1.2, 17, 8, W, mx, y + 4.0, mz, math.pi / 8, smooth=False)
        for k in range(4):
            ring_band(P, mx, y + 19.8 + k * 0.32, mz, 0.6, 1.3 + k * 0.22, 0.32, B if k % 2 else W, 8)
        ring_band(P, mx, y + 21.1, mz, 0.6, 2.25, 0.25, W, 8)
        for k in range(16):
            a = 2 * math.pi * k / 16
            P.box(0.12, 0.9, 0.12, W, mx + math.cos(a) * 2.05, y + 21.35, mz + math.sin(a) * 2.05)
        ring_band(P, mx, y + 22.25, mz, 1.95, 2.15, 0.12, W, 16)
        P.cyl(1.0, 0.95, 4.2, 8, W, mx, y + 21.35, mz, math.pi / 8, smooth=False)
        ring_band(P, mx, y + 25.5, mz, 0.5, 1.5, 0.35, B, 8)
        for k in range(8):
            a = 2 * math.pi * k / 8
            P.cyl(0.1, 0.1, 1.8, 6, W, mx + math.cos(a) * 1.15, y + 25.85, mz + math.sin(a) * 1.15)
        ring_band(P, mx, y + 27.65, mz, 0.2, 1.45, 0.3, W, 8)
        lathe(P, [(0, 1.2), (1.4, 0.75), (3.0, 0.22), (3.6, 0.01)], mx, y + 27.95, mz, 8, "GB_dome")
        lathe(P, [(0, 0.12), (0.3, 0.2), (0.6, 0.08)], mx, y + 31.4, mz, 8, "GB_gold")
        crescent(P, mx, y + 32.5, mz, 0.4)
    P.finish()
    INFO["seoul-mosque"] = [-30, -25, 30, 25, 36]


# ═════════════════ 선정릉 (선릉): 홍살문 → 참도 → 정자각(丁) → 사초지 언덕 → 봉분(병풍석·난간석·석물) ═════════════════
def stone_official(P, x, y, z, h, mat, military=False, ry=0.0):
    """문인석·무인석: 네모난 돌기둥 몸 + 모은 소매 + 홀(문)·칼(무) + 큰 머리 + 복두·투구 (TS statue 와 같은 자리·크기)"""
    P.push(ry, x, y, z)
    bevel_box(P, h * 0.45, 1.2 if not military else 1.2, h * 0.45, "GB_granite", 0, 0, 0, 0, 0.05)
    by = 1.2
    # 몸: 아래가 넓은 둥근 네모 (8각 돌림, 앞뒤 납작)
    lathe_ring(P, [(0, h * 0.17), (h * 0.3, h * 0.16), (h * 0.55, h * 0.15), (h * 0.68, h * 0.14), (h * 0.72, h * 0.1)], 0, by, 0, 8, mat, 1, 0.78, False, math.pi / 8)
    # 옷 주름 (앞자락 세로 골)
    for dx in (-0.25, 0, 0.25):
        P.box(0.05, h * 0.4, 0.05, mat, dx * h * 0.25, by + 0.05, h * 0.135)
    # 소매 모은 두 팔 + 손
    bevel_box(P, h * 0.32, h * 0.13, h * 0.12, mat, 0, by + h * 0.41, h * 0.1, 0, 0.04)
    for sx in (-1, 1):
        bevel_box(P, h * 0.08, h * 0.22, h * 0.1, mat, sx * h * 0.15, by + h * 0.43, h * 0.02, 0, 0.03)
    if military:
        P.box(h * 0.05, h * 0.55, h * 0.04, mat, 0, by + h * 0.05, h * 0.18)  # 칼 (세워 짚음)
        P.box(h * 0.16, h * 0.03, h * 0.05, mat, 0, by + h * 0.5, h * 0.18)
        for k in range(3):
            ring_band(P, 0, by + h * (0.22 + k * 0.08), 0, h * 0.12, h * 0.162, h * 0.02, mat, 8, 1, 0.8)  # 갑옷 비늘 띠
    else:
        P.box(h * 0.06, h * 0.24, h * 0.045, mat, 0, by + h * 0.47, h * 0.17)  # 홀
    # 머리 (몸에 비해 큼) + 수염
    ellipsoid(P, 0, by + h * 0.81, h * 0.02, h * 0.1, h * 0.115, h * 0.095, mat, 12, 8)
    P.box(h * 0.08, h * 0.08, h * 0.04, mat, 0, by + h * 0.7, h * 0.08)
    if military:
        dome(P, 0, by + h * 0.86, 0, h * 0.12, h * 0.1, mat, 12, 5)
        P.cyl(h * 0.015, h * 0.005, h * 0.06, 6, mat, 0, by + h * 0.96, 0)
        P.box(h * 0.27, h * 0.02, h * 0.22, mat, 0, by + h * 0.86, 0)
    else:
        bevel_box(P, h * 0.21, h * 0.13, h * 0.19, mat, 0, by + h * 0.88, 0, 0, 0.03)  # 복두
        for sx in (-1, 1):
            P.box(h * 0.12, h * 0.03, h * 0.04, mat, sx * h * 0.15, by + h * 0.94, -h * 0.05)  # 복두 뒤 날개
    P.pop()


def stone_beast(P, x, y, z, ry, ln, tall=0.55, mat="GB_tombStone", kind="sheep"):
    """석양·석호·석마: 받침 판 위 웅크리거나 선 몸 + 머리 (TS stoneBeast 와 같은 자리·크기)"""
    P.push(ry, x, y, z)
    bevel_box(P, ln * 0.5, 0.18, ln * 1.05, mat, 0, 0, 0.05, 0, 0.04)
    if kind == "horse":
        for sx in (-1, 1):
            for sz in (-1, 1):
                bevel_box(P, ln * 0.11, ln * tall * 0.42, ln * 0.12, mat, sx * ln * 0.13, 0.18, sz * ln * 0.3, 0, 0.03)
        ellipsoid(P, 0, 0.18 + ln * tall * 0.58, 0, ln * 0.2, ln * tall * 0.22, ln * 0.45, mat, 12, 8)
        P.beam((0, 0.18 + ln * tall * 0.65, ln * 0.35), (0, 0.18 + ln * tall * 0.95, ln * 0.55), ln * 0.14, ln * 0.16, mat)
        ellipsoid(P, 0, 0.18 + ln * tall * 0.98, ln * 0.62, ln * 0.09, ln * 0.09, ln * 0.17, mat, 10, 6)
        P.box(ln * 0.06, ln * 0.12, ln * 0.06, mat, 0, 0.18 + ln * tall * 1.0, ln * 0.47)  # 갈기 끝
    else:
        ellipsoid(P, 0, 0.18 + ln * tall * 0.45, 0, ln * 0.3, ln * tall * 0.47, ln * 0.48, mat, 14, 8)
        ellipsoid(P, 0, 0.18 + ln * tall * 0.78, ln * 0.45, ln * 0.18, ln * 0.19, ln * 0.22, mat, 12, 8)
        if kind == "tiger":
            for sx in (-1, 1):
                ellipsoid(P, sx * ln * 0.1, 0.18 + ln * tall * 0.98, ln * 0.42, ln * 0.05, ln * 0.06, ln * 0.04, mat, 6, 4)
            for k in range(4):
                P.box(ln * 0.62, ln * 0.025, ln * 0.04, "GB_dark", 0, 0.18 + ln * tall * (0.5 + k * 0.1), -ln * 0.2 + k * ln * 0.12)
        else:
            for sx in (-1, 1):
                torus(P, ln * 0.07, ln * 0.025, mat, (sx * ln * 0.15, 0.18 + ln * tall * 0.86, ln * 0.4), "x", 10, 5)  # 둥근 뿔
        for sx in (-1, 1):
            ellipsoid(P, sx * ln * 0.2, 0.18 + ln * 0.1, ln * 0.32, ln * 0.07, ln * 0.09, ln * 0.13, mat, 8, 5)  # 앞발
    P.pop()


def seonjeongneung():
    P = Part("seonjeongneung")
    S = "GB_tombStone"
    HZ, HY = -26, 9
    prof = [(0, 30), (0.6, 29), (2, 27), (3.6, 24.5), (5.6, 20.5), (7.4, 16.5), (8.5, 13.5), (HY, 12), (HY, 0.01)]
    lathe_ring(P, prof, 0, 0, HZ, 64, "GB_grass", 1, 0.8, True)
    MZ, MR = HZ - 2, 6.2
    lathe_ring(P, [(0, MR + 0.34), (0.2, MR + 0.34)], 0, HY, MZ, 12, S, phase=math.pi / 12, smooth=False)
    disc(P, 0, HY + 0.2, MZ, MR + 0.34, S, 12)
    for i in range(12):
        a0 = 2 * math.pi * i / 12 + math.pi / 12
        a1 = a0 + 2 * math.pi / 12
        am = (a0 + a1) / 2
        p0 = (math.cos(a0) * MR, MZ + math.sin(a0) * MR)
        p1 = (math.cos(a1) * MR, MZ + math.sin(a1) * MR)
        facade(P, p0, p1, HY + 0.2, HY + 1.5, S, [], 3, 1, c=(0, MZ), uv=2)
        cx, cz = math.cos(am) * (MR * math.cos(math.pi / 12) + 0.02), MZ + math.sin(am) * (MR * math.cos(math.pi / 12) + 0.02)
        P.push(math.pi / 2 - am, cx, HY + 0.85, cz)
        P.box(2.6, 0.09, 0.08, S, 0, 0.5, 0.04)
        P.box(2.6, 0.09, 0.08, S, 0, -0.55, 0.04)
        ellipsoid(P, 0, 0, 0.02, 0.38, 0.48, 0.08, S, 12, 6)
        ellipsoid(P, 0, 0.1, 0.08, 0.14, 0.16, 0.06, S, 8, 5)
        ellipsoid(P, 0, -0.16, 0.07, 0.2, 0.24, 0.06, S, 8, 5)
        P.pop()
        P.push(math.pi / 2 - a0, math.cos(a0) * (MR + 0.05), 0, MZ + math.sin(a0) * (MR + 0.05))
        bevel_box(P, 0.34, 1.32, 0.24, S, 0, HY + 0.18, 0, 0, 0.03)
        P.pop()
    # 만석 (위 덮개돌) + 인석 (튀어나온 돌) + 봉분 (둥근 잔디 흙무덤)
    lathe_ring(P, [(0, MR + 0.3), (0.12, MR + 0.42), (0.35, MR + 0.36)], 0, HY + 1.5, MZ, 12, S, phase=math.pi / 12, smooth=False)
    for i in range(12):
        a = 2 * math.pi * i / 12 + math.pi / 12
        bevel_box(P, 0.7, 0.6, 0.9, S, math.cos(a) * (MR + 0.1), HY + 1.85, MZ + math.sin(a) * (MR + 0.1), -a, 0.08)
    dome(P, 0, HY + 1.75, MZ, MR + 0.15, 3.5, "GB_sod", 40, 10)
    # 난간석: 석주(연꽃·구슬 머리) 12 + 죽석(둥근 난간대) + 동자석
    BR = MR + 2.4
    for i in range(12):
        a, a1 = 2 * math.pi * i / 12, 2 * math.pi * (i + 1) / 12
        px, pz = math.cos(a) * BR, MZ + math.sin(a) * BR
        P.cyl(0.21, 0.23, 1.35, 8, S, px, HY, pz, smooth=False)
        lathe(P, [(0, 0.26), (0.18, 0.3), (0.3, 0.2), (0.42, 0.24), (0.62, 0.25), (0.8, 0.12), (0.86, 0.01)], px, HY + 1.3, pz, 10, S)
        mx, mz = math.cos((a + a1) / 2) * BR * 0.99, MZ + math.sin((a + a1) / 2) * BR * 0.99
        lathe(P, [(0, 0.3), (0.12, 0.14), (0.45, 0.12), (0.6, 0.3), (0.66, 0.01)], mx, HY, mz, 8, S)
        q0 = (px, HY + 0.85, pz)
        q1 = (math.cos(a1) * BR, HY + 0.85, MZ + math.sin(a1) * BR)
        tube(P, [q0, add(mul(add(q0, q1), 0.5), (math.cos((a + a1) / 2) * 0.12, 0, math.sin((a + a1) / 2) * 0.12)), q1], 0.14, S, 8)
    # 곡장 (뒤 세 면을 두른 기와 돌담)
    for i in range(8):
        a, a2 = math.pi + i / 8 * math.pi, math.pi + (i + 1) / 8 * math.pi
        tiled_wall(P, (math.cos(a) * 12, HY, MZ + math.sin(a) * 12), (math.cos(a2) * 12, HY, MZ + math.sin(a2) * 12), 1.7, 0.6, "GB_ashlar")
    # 혼유석 + 고석 넷 (귀면 둥근 북) · 망주석 한 쌍 · 장명등
    bevel_box(P, 2.8, 0.45, 1.7, S, 0, HY + 0.4, MZ + MR + 3.2, 0, 0.06)
    for sx in (-0.9, 0.9):
        for sz in (-0.45, 0.45):
            lathe(P, [(0, 0.24), (0.2, 0.3), (0.4, 0.24)], sx, HY, MZ + MR + 3.2 + sz, 12, S)
    for sx in (-1, 1):
        mx, mz = sx * 4.6, MZ + MR + 3.4
        bevel_box(P, 0.7, 0.6, 0.7, S, mx, HY, mz, 0, 0.05)
        P.cyl(0.24, 0.22, 2.4, 8, S, mx, HY + 0.6, mz, smooth=False)
        P.box(0.1, 0.24, 0.12, S, mx + 0.22 * sx, HY + 2.1, mz)  # 세호 (기어오르는 작은 짐승)
        lathe(P, [(0, 0.28), (0.2, 0.36), (0.42, 0.3), (0.62, 0.12), (0.7, 0.01)], mx, HY + 3.0, mz, 10, S)
    lz = MZ + MR + 6
    bevel_box(P, 1.1, 0.4, 1.1, S, 0, HY, lz, 0, 0.05)
    P.cyl(0.32, 0.36, 1.0, 8, S, 0, HY + 0.4, lz, smooth=False)
    P.cyl(0.62, 0.5, 0.25, 8, S, 0, HY + 1.4, lz, smooth=False)
    P.cyl(0.48, 0.48, 0.85, 8, S, 0, HY + 1.65, lz, smooth=False)
    for k in range(4):
        a = k * math.pi / 2
        P.box(0.32, 0.42, 0.05, "GB_dark", math.sin(a) * 0.47, HY + 1.85, lz + math.cos(a) * 0.47, a)  # 화창
    lathe(P, [(0, 1.0), (0.12, 0.95), (0.5, 0.14), (0.6, 0.12)], 0, HY + 2.5, lz, 8, S)
    lathe(P, [(0, 0.16), (0.15, 0.2), (0.35, 0.1), (0.5, 0.01)], 0, HY + 3.1, lz, 8, S)
    # 문인석·석마(안쪽 단) · 무인석·석마(아래 단) · 봉분 둘레 석양·석호
    for sx in (-1, 1):
        stone_official(P, sx * 3.6, HY, MZ + MR + 8.5, 2.7, S, False)
        stone_beast(P, sx * 5.6, HY, MZ + MR + 8.5, 0, 1.9, 0.75, S, "horse")
        stone_official(P, sx * 3.6, HY, MZ + MR + 11.5, 2.9, S, True)
        stone_beast(P, sx * 5.6, HY, MZ + MR + 11.5, 0, 1.9, 0.75, S, "horse")
        for j, deg in enumerate((62, 95, 128, 160)):
            th = deg * math.pi / 180
            R = BR + 1.5
            bx, bz = sx * math.sin(th) * R, MZ + math.cos(th) * R
            stone_beast(P, bx, HY, bz, math.atan2(bx, bz - MZ), 1.4, 0.6, S, "tiger" if j % 2 else "sheep")
    # 정자각: 정전(정면 3칸 맞배) + 배위청(2칸) = 丁자
    jz = 0
    bevel_box(P, 13, 1.0, 9, "GB_granite", 0, 0, jz - 1, 0, 0.06, uv=3)
    bevel_box(P, 7, 1.0, 8, "GB_granite", 0, 0, jz + 7, 0, 0.06, uv=3)
    steps(P, 0, 0, jz + 11, 1.0, 3.2, 1)
    for sx in (-1, 1):
        steps(P, sx * 6.5, 0, jz - 1, 1.0, 2.0, 1, sx * math.pi / 2)
    xs = centered([3.4, 3.8, 3.4])
    top = hall(P, xs, [jz - 4, jz + 2], 1.0, 3.6, 0.3, "plank", "wall", "wall", 0.0)
    top = dapo(P, xs, [jz - 4, jz + 2], top, 0.6, 1, 0.4)
    r = dict(A=5.3 + 1.4, B=3 + 1.8, L=0, H=3.6, type="gable", t=0.45, rw=0.45, rafters=True)
    roof(P, r, (0, eave_y(r, 3, top), jz - 1))
    P.push(math.pi / 2, 0, 0, jz + 7)
    t2 = hall(P, [-3.5, 0, 3.5], [-2.8, 2.8], 1.0, 3.4, 0.28, "open", "open", "open", 0.5)
    r2 = dict(A=3.5 + 1.4, B=2.8 + 1.3, L=0, H=2.8, type="gable", t=0.4, rw=0.4, rafters=True)
    roof(P, r2, (0, eave_y(r2, 2.8, t2), 0))
    P.pop()
    # 참도 (가운데 신도가 높음, 박석) · 홍살문
    P.box(1.6, 0.35, 40, "GB_stoneLight", -0.85, 0, jz + 31, 0, (0.5, 12))
    P.box(1.6, 0.22, 40, "GB_stoneLight", 0.85, 0, jz + 31, 0, (0.5, 12))
    for k in range(20):
        P.box(1.62, 0.02, 0.06, "GB_granite", -0.85, 0.35, jz + 11.5 + k * 2)
    hz = jz + 50
    for sx in (-1, 1):
        bevel_box(P, 0.9, 0.6, 0.9, "GB_granite", sx * 3.2, 0, hz, 0, 0.05)
        P.cyl(0.22, 0.25, 7, 12, "GB_hongsal", sx * 3.2, 0.6, hz)
        P.cyl(0.14, 0.01, 0.5, 8, "GB_hongsal", sx * 3.2, 7.6, hz)
    P.box(7.2, 0.35, 0.35, "GB_hongsal", 0, 5.6, hz)
    P.box(7.2, 0.35, 0.35, "GB_hongsal", 0, 6.4, hz)
    for i in range(13):
        P.cyl(0.05, 0.05, 1.5, 5, "GB_hongsal", -3 + i * 0.5, 6.75, hz)
        P.cyl(0.05, 0.005, 0.35, 5, "GB_hongsal", -3 + i * 0.5, 8.25, hz)
    P.push(0, 0, 6.9, hz + 0.22)
    pts = [(0.48 * math.cos(2 * math.pi * k / 24), 0.48 * math.sin(2 * math.pi * k / 24), 0) for k in range(24)]
    P.face(pts, "GB_hongsal")
    half = [(0.42 * math.cos(math.pi * k / 12), 0.42 * math.sin(math.pi * k / 12), 0.02) for k in range(13)]
    P.face(half, "GB_tileBlue")
    P.face([(-p[0], -p[1], 0.02) for p in half], "GB_gold")
    P.pop()
    # 둘레 소나무 (TS 와 같은 씨앗)
    rr = random.Random(5)
    for i in range(18):
        a, d = rr.random() * math.pi * 2, 22 + rr.random() * 10
        pine(P, math.cos(a) * d, 0, HZ + math.sin(a) * d * 0.8, 8 + rr.random() * 5, i, (rr.random() - 0.5) * 0.4)
    P.finish()
    INFO["seonjeongneung"] = [-32, -53, 32, 51, 14]


# ═════════════════ 롯데월드 어드벤처 (실내): 유리 볼트 지붕 · 유럽 거리 집 앞면 · 아이스링크 둘레 층층 발코니 · 풍차 ═════════════════
reg({"GB_lwF1": (0.95, 0.85, 0.71), "GB_lwF2": (0.93, 0.76, 0.64), "GB_lwF3": (0.86, 0.88, 0.8), "GB_lwF4": (0.97, 0.93, 0.83)})
LWF = ["GB_lwF1", "GB_lwF2", "GB_lwF3", "GB_lwF4"]


def house_front(P, a, b, h, mat, c, seed, gable=True, base=0.2):
    """유럽풍 집 앞면 하나: 창(3층) + 1층 가게 유리 + 처마 띠 + 박공 또는 난간"""
    rr = random.Random(seed)
    rows = [(4.6, 6.4), (8.0, 9.8)] + ([(11.4, 13.0)] if h > 14 else [])
    facade(P, a, b, base, h, mat, rows, 2.6, 1.2, c=c, depth=0.3, keystone="GB_lwTrim", uv=6)
    a2, b2, t, n, L = _orient2(a, b, c)
    mid = ((a2[0] + b2[0]) / 2, (a2[1] + b2[1]) / 2)
    ry = math.atan2(-t[1], t[0])
    # 1층 가게 유리 + 차양
    gx, gz = mid[0] + n[0] * 0.12, mid[1] + n[1] * 0.12
    P.box(L * 0.8, 2.6, 0.1, "GB_winDark", gx, base + 0.6, gz, ry)
    ax, az = mid[0] + n[0] * 0.9, mid[1] + n[1] * 0.9
    P.push(ry, ax, base + 3.6, az)
    P.beam((-L * 0.42, 0, -0.75), (L * 0.42, 0, -0.75), 0.1, 0.1, "GB_lwTrim")
    P.face([(-L * 0.42, 0.0, -0.8), (L * 0.42, 0.0, -0.8), (L * 0.42, -0.6, 0.8), (-L * 0.42, -0.6, 0.8)], "GB_lwTrim" if rr.random() < 0.5 else "GB_lwRoof")
    P.pop()
    # 처마 띠
    cx, cz = mid[0] + n[0] * 0.25, mid[1] + n[1] * 0.25
    bevel_box(P, L + 0.3, 0.45, 0.5, "GB_lwTrim", cx, h, cz, ry, 0.06)
    if gable:
        pk = 3.2 + rr.random() * 1.6
        P.push(ry, mid[0] + n[0] * 0.05, h + 0.45, mid[1] + n[1] * 0.05)
        tri = [(-L / 2, 0, 0), (L / 2, 0, 0), (0, pk, 0)]
        P.face(tri, mat)
        P.face(list(reversed([(p[0], p[1], -0.6) for p in tri])), mat)
        for s in (-1, 1):
            P.beam((s * (L / 2 + 0.2), -0.1, 0.1), (0, pk + 0.15, 0.1), 0.35, 0.3, "GB_lwRoof")
        P.pop()
    else:
        P.box(L, 0.9, 0.3, mat, cx, h + 0.45, cz, ry)


def _orient2(a, b, c):
    from l4_kit import _orient
    return _orient(a, b, c)


def lotte_world():
    P = Part("lotte-world")
    HX, HZ = 52, 30
    P.box(HX * 2, 0.2, HZ * 2, "GB_lwFloor", 0, 0, 0, 0, (12, 7))
    # 뒤·옆 벽 (20m, 볼트 받침) + 앞면 집들 (색·높이·박공 고루)
    P.box(HX * 2 + 1.6, 20, 0.8, "GB_plaster", 0, 0, -HZ - 0.4, 0, (10, 2))
    for sx in (-1, 1):
        P.box(0.8, 20, HZ * 2, "GB_plaster", sx * (HX + 0.4), 0, 0, 0, (6, 2))
    rr = random.Random(11)
    x = -HX + 1
    i = 0
    while x < HX - 6:
        w = 7 + rr.random() * 3
        h = 13 + rr.random() * 5
        house_front(P, (x, -HZ + 0.9), (x + w, -HZ + 0.9), h, LWF[i % 4], (0, -1000), 30 + i, rr.random() < 0.6)
        x += w
        i += 1
    for sx in (-1, 1):
        z = -HZ + 2
        while z < HZ - 10:
            w = 7 + rr.random() * 3
            h = 13 + rr.random() * 4
            house_front(P, (sx * (HX - 0.9), z), (sx * (HX - 0.9), z + w), h, LWF[i % 4], (sx * 1000, 0), 60 + i, rr.random() < 0.5)
            z += w
            i += 1
    # 유리 볼트: 타원 아치 갈비(6m 마다) + 도리 + 유리 (앞은 잘라 안이 보이게)
    R, K, Y0 = HX, 0.32, 20.0
    NA = 24
    arc = [(R * math.cos(math.pi * k / NA), Y0 + K * R * math.sin(math.pi * k / NA)) for k in range(NA + 1)]
    zs = list(range(-HZ, int(HZ * 0.2) + 1, 6))
    for z in zs:
        for k in range(NA):
            P.beam((arc[k][0], arc[k][1], z), (arc[k + 1][0], arc[k + 1][1], z), 0.5, 0.8, "GB_steelWhite")
            if k % 3 == 1 and k + 2 <= NA:
                P.beam((arc[k][0], arc[k][1] - 0.8, z), (arc[k + 2][0], arc[k + 2][1] - 0.8, z), 0.12, 0.12, "GB_steelWhite")
    for k in range(0, NA + 1, 2):
        P.beam((arc[k][0], arc[k][1] + 0.6, zs[0]), (arc[k][0], arc[k][1] + 0.6, zs[-1]), 0.25, 0.3, "GB_steelWhite")
    for k in range(NA):
        (x0, y0), (x1, y1) = arc[k], arc[k + 1]
        q = [(x0, y0 + 0.7, zs[-1]), (x1, y1 + 0.7, zs[-1]), (x1, y1 + 0.7, zs[0]), (x0, y0 + 0.7, zs[0])]
        P.face2(q, "GB_skylight", [(0, 0), (1, 0), (1, 6), (0, 6)])
    # 볼트 앞 끝 아치 (두꺼운 테)
    for k in range(NA):
        P.beam((arc[k][0], arc[k][1], zs[-1]), (arc[k + 1][0], arc[k + 1][1], zs[-1]), 0.9, 1.4, "GB_steelWhite")
    # 아이스링크 (아래층 타원) + 붉은 테 + 둘레 층층 발코니(가게 줄·유리 난간·기둥)
    RX, RZ, RCX, RCZ = 15, 8.5, -2, 17
    disc(P, RCX, 0.25, RCZ, RX, "GB_ice", 48, 1, RZ / RX)
    ring_band(P, RCX, 0.2, RCZ, RX, RX + 0.3, 0.9, "GB_white", 48, 1, RZ / RX)
    ring_band(P, RCX, 1.1, RCZ, RX - 0.05, RX + 0.35, 0.12, "GB_red", 48, 1, RZ / RX)
    for k in range(3):
        gx = RX + 2 + k * 3.2 + 3
        f = (RZ + 2 + k * 3.2 + 3) / gx
        y = 1.0 + k * 4.2
        ring_band(P, RCX, y - 0.45, RCZ, gx * 0.82, gx, 0.45, "GB_lwF4", 56, 1, f)
        lathe_ring(P, [(1.0, gx * 0.82), (0.0, gx * 0.82)], RCX, y, RCZ, 56, "GB_railGlass", 1, f, False)
        lathe_ring(P, [(0.0, gx * 0.82), (1.0, gx * 0.82)], RCX, y, RCZ, 56, "GB_railGlass", 1, f, False)
        ring_band(P, RCX, y + 1.0, RCZ, gx * 0.82 - 0.05, gx * 0.82 + 0.05, 0.08, "GB_gold", 56, 1, f)
        lathe_ring(P, [(3.4, gx + 0.05), (0.0, gx + 0.05)], RCX, y, RCZ, 56, "GB_lwShop", 1, f, False, uvu=max(4, round(gx * 2 * math.pi / 6)))
        for j in range(16):  # 아래층에서 받치는 흰 기둥
            a = 2 * math.pi * j / 16
            P.cyl(0.18, 0.18, y - 0.45, 8, "GB_white", RCX + math.cos(a) * gx * 0.9, 0.2, RCZ + math.sin(a) * gx * 0.9 * f)
    ellipsoid(P, RCX, 23, RCZ - 2, 3.2, 3.2, 3.2, "GB_steel", 24, 16)
    P.box(0.06, 6, 0.06, "GB_steelWhite", RCX, 26, RCZ - 2)
    # 해적선 A자 받침 (배는 three 쪽에서 흔들림)
    for sx in (-1, 1):
        for sz in (-1, 1):
            P.beam((36 + sx * 7, 0, 16 + sz * 3), (36, 16, 16 + sz), 0.5, 0.5, "GB_steelWhite")
        P.beam((36 + sx * 3.5, 8, 13), (36 + sx * 3.5, 8, 19), 0.3, 0.3, "GB_steelWhite")
    P.beam((36, 16, 12.7), (36, 16, 19.3), 0.6, 0.6, "GB_steel")
    # 풍선비행 받침 기둥 (원 레일은 three 쪽)
    for k in range(4):
        a = math.pi / 4 + k * math.pi / 2
        P.cyl(0.35, 0.4, 19, 8, "GB_steelWhite", 18 + math.cos(a) * 13.5, 0.2, -8 + math.sin(a) * 13.5)
    # 풍차 (꼬마전구 테 날개는 three 쪽) — 몸 + 창 + 회랑 + 지붕
    lathe(P, [(0, 3.3), (0.6, 3.2), (12, 2.2)], -40, 0, -20, 12, "GB_lwF4")
    for yy in (3, 7):
        for k in range(3):
            a = math.pi / 2 + (k - 1) * 0.7
            P.push(math.pi / 2 - a, -40 + math.cos(a) * (3.05 - yy * 0.08), 0, -20 + math.sin(a) * (3.05 - yy * 0.08))
            P.box(0.9, 1.4, 0.12, "GB_winDark", 0, yy, 0)
            P.box(1.2, 0.15, 0.3, "GB_lwTrim", 0, yy - 0.15, 0.05)
            P.pop()
    ring_band(P, -40, 9.6, -20, 2.4, 3.6, 0.3, "GB_wood", 16)
    for k in range(16):
        a = 2 * math.pi * k / 16
        P.box(0.1, 0.9, 0.1, "GB_wood", -40 + math.cos(a) * 3.45, 9.9, -20 + math.sin(a) * 3.45)
    lathe(P, [(0, 3.4), (1.2, 2.6), (3.0, 1.0), (4.0, 0.01)], -40, 12, -20, 12, "GB_lwTrim")
    P.cyl(0.35, 0.35, 1.2, 10, "GB_wood", -40, 12.4, -17.6)
    # 뾰족 지붕 집 셋 (꼬마전구 처마)
    for x0, z0, w, h in [(-28, -24, 8, 9), (26, -24, 9, 10), (42, -12, 7, 8)]:
        pts = [(x0 - w / 2, z0 - 3), (x0 + w / 2, z0 - 3), (x0 + w / 2, z0 + 3), (x0 - w / 2, z0 + 3)]
        for i in range(4):
            a, b = pts[i], pts[(i + 1) % 4]
            facade(P, a, b, 0, h, "GB_lwF2" if x0 < 0 else "GB_lwF3", [(1.0, 3.2), (4.6, 6.4)], 2.4, 1.1, c=(x0, z0), depth=0.25, uv=6)
        P.push(0, x0, h, z0)
        apex = (0, 6, 0)
        cs = [(-w / 2 - 0.4, 0, -3.4), (w / 2 + 0.4, 0, -3.4), (w / 2 + 0.4, 0, 3.4), (-w / 2 - 0.4, 0, 3.4)]
        for i in range(4):
            P.face([cs[(i + 1) % 4], cs[i], apex], "GB_lwRoof")
        P.pop()
        P.box(w + 0.2, 0.15, 0.15, "GB_lamp", x0, h + 0.1, z0 + 3.1)
        P.cyl(0.08, 0.02, 1.4, 6, "GB_gold", x0, h + 6, z0)
    P.finish()
    INFO["lotte-world"] = [-53, -31, 53, 30, 37]


def lotte_world_busan():
    """롯데월드 어드벤처 부산: 분홍 성 · 빨간 롤러코스터 궤도(받침) · 드롭타워 기둥 (열차·탑승 고리·회전목마는 three 쪽)"""
    P = Part("lotteworld-busan")
    W, CN, G = "GB_pinkWall", "GB_violet", "GB_gold"
    P.box(110, 0.12, 90, "GB_lwFloor", 0, 0, 0, 0, (14, 11))
    cz = -22

    def ptower(x, z, r, h, c):
        """원통 탑 + 창 띠 + 톱니 + 오목한 원뿔 지붕 + 금빛 끝 (TS castleTower 와 같은 자리)"""
        P.cyl(r * 1.1, r * 1.04, 1.0, 20, W, x, 0, z)
        P.cyl(r, r, h, 20, W, x, 0, z, uvu=max(1, r))
        for k in range(4):
            a = math.pi / 4 + k * math.pi / 2
            for yy in ([h * 0.35, h * 0.68] if h > 12 else [h * 0.55]):
                P.push(math.pi / 2 - a, x + math.cos(a) * r, 0, z + math.sin(a) * r)
                pointed_frame(P, 0, yy, 0, r * 0.28, r * 0.55, G, 0.08, 0.06, "GB_winBlue")
                P.pop()
        P.cyl(r * 1.18, r * 1.18, 0.5, 20, W, x, h - 0.5, z)
        n = max(8, int(r * 4))
        for k in range(n):
            a = 2 * math.pi * k / n
            P.box(r * 0.3, 0.6, 0.35, W, x + math.cos(a) * r * 1.13, h, z + math.sin(a) * r * 1.13, math.atan2(math.cos(a), math.sin(a)) + math.pi / 2)
        lathe(P, [(0, r * 1.25), (c * 0.25, r * 0.95), (c * 0.55, r * 0.55), (c * 0.85, r * 0.18), (c, 0.02)], x, h + 0.5, z, 24, CN)
        P.cyl(r * 1.27, r * 1.27, 0.25, 24, G, x, h + 0.4, z)
        P.cyl(0.06, 0.22, c * 0.22, 6, G, x, h + 0.5 + c, z)
        ellipsoid(P, x, h + 0.5 + c * 1.08, z, 0.25, 0.25, 0.25, G, 8, 6)

    # 성 몸채 (창 구멍이 파인 분홍 벽) + 가운데 높은 몸 + 탑들
    body = [(-13, cz - 6), (13, cz - 6), (13, cz + 6), (-13, cz + 6)]
    poly_facades(P, body, 0, 14, W, [(2.0, 4.6), (6.6, 9.0), (10.6, 12.6)], 2.6, 1.1, depth=0.3, sill=G, uv=5)
    bevel_prism(P, [(-13.4, cz - 6.4), (13.4, cz - 6.4), (13.4, cz + 6.4), (-13.4, cz + 6.4)], 14, 14.6, W, 0.08)
    for x in range(-13, 14, 2):
        for z in (cz - 6.2, cz + 6.2):
            P.box(0.8, 0.8, 0.4, W, x, 14.6, z)
    keep = [(-6, cz - 6.5), (6, cz - 6.5), (6, cz + 2.5), (-6, cz + 2.5)]
    poly_facades(P, keep, 14, 24, W, [(15.6, 18.0), (19.6, 22.0)], 2.4, 1.0, depth=0.3, sill=G, uv=5)
    for x, z, r, h, c in [(-13, cz + 5, 2.6, 18, 10), (13, cz + 5, 2.6, 18, 10), (-13, cz - 6, 2.2, 15, 9), (13, cz - 6, 2.2, 15, 9), (-6, cz + 6, 1.4, 20, 8), (6, cz + 6, 1.4, 20, 8)]:
        ptower(x, z, r, h, c)
    ptower(0, cz - 2, 3.4, 30, 15)
    # 성문: 아치 구멍 + 금빛 테 + 안쪽 문
    gate = arch_loop(5.4, 7.0, 12)
    extrude_outline(P, [[(-4, 0), (4, 0), (4, 9.5), (-4, 9.5)], gate], 1.2, W, lambda X, Y, Z: (X, Y, cz + 6.6 + Z))
    extrude_outline(P, [arch_loop(6.2, 7.5, 12), gate], 0.2, G, lambda X, Y, Z: (X, Y, cz + 7.3 + Z))
    P.box(5.4, 7.0, 0.2, "GB_dark", 0, 0, cz + 6.05)
    # 롤러코스터 궤도 (three 쪽 CatmullRom 곡선과 같은 선: closed, tension 0.4)
    ctrl = [(-44, 4, 30), (-20, 4, 36), (0, 6, 34), (20, 30, 34), (34, 32, 26), (42, 10, 14), (44, 6, 0), (36, 18, -10), (22, 6, 0), (10, 12, 14), (-6, 22, 18), (-24, 8, 14), (-40, 16, 20), (-48, 8, 26)]
    n = len(ctrl)
    pts = []
    for i in range(n):
        p0, p1, p2, p3 = ctrl[(i - 1) % n], ctrl[i], ctrl[(i + 1) % n], ctrl[(i + 2) % n]
        t0 = mul(sub(p2, p0), 0.4)
        t1 = mul(sub(p3, p1), 0.4)
        for k in range(14):
            t = k / 14
            h00, h10, h01, h11 = 2 * t ** 3 - 3 * t ** 2 + 1, t ** 3 - 2 * t ** 2 + t, -2 * t ** 3 + 3 * t ** 2, t ** 3 - t ** 2
            pts.append(add(add(mul(p1, h00), mul(t0, h10)), add(mul(p2, h01), mul(t1, h11))))
    pts.append(pts[0])
    rails = ([], [], [])
    ties = []
    acc = 0.0
    for i, p in enumerate(pts):
        q = pts[(i + 1) % (len(pts) - 1)]
        d = norm(sub(q, p))
        side = norm((-d[2], 0, d[0]))
        rails[0].append(add(p, add(mul(side, 0.62), (0, 0.25, 0))))
        rails[1].append(add(p, add(mul(side, -0.62), (0, 0.25, 0))))
        rails[2].append(add(p, (0, -0.25, 0)))
        if i:
            acc += math.dist(p, pts[i - 1])
        if i % 2 == 0:
            ties.append((add(p, add(mul(side, 0.75), (0, 0.15, 0))), add(p, add(mul(side, -0.75), (0, 0.15, 0)))))
    tube(P, rails[0], 0.16, "GB_coaster", 5)
    tube(P, rails[1], 0.16, "GB_coaster", 5)
    tube(P, rails[2], 0.32, "GB_coaster", 6)
    for a, b in ties:
        P.beam(a, b, 0.14, 0.18, "GB_coaster")
    # 받침 기둥 (길이 고르게 70개)
    cum = [0.0]
    for i in range(1, len(pts)):
        cum.append(cum[-1] + math.dist(pts[i], pts[i - 1]))
    Ltot = cum[-1]
    j = 0
    for i in range(70):
        s = Ltot * i / 70
        while cum[j + 1] < s:
            j += 1
        u = (s - cum[j]) / max(1e-6, cum[j + 1] - cum[j])
        p = add(pts[j], mul(sub(pts[j + 1], pts[j]), u))
        if p[1] > 2:
            P.cyl(0.24, 0.32, p[1] - 0.4, 8, "GB_steelWhite", p[0], 0, p[2])
            P.box(1.0, 0.25, 1.0, "GB_granite", p[0], 0, p[2])
            if p[1] > 12:
                P.beam((p[0] - 1.6, 0, p[2]), (p[0], p[1] * 0.55, p[2]), 0.14, 0.14, "GB_steelWhite")
    # 드롭타워 기둥 (고리는 three 쪽에서 오르내림): 마디진 기둥 + 위 기계실 + 금빛 끝 + 밑동 건물
    P.cyl(1.6, 1.6, 62, 16, "GB_steelWhite", -36, 0, -22)
    for k in range(1, 31):
        ring_band(P, -36, k * 2.0, -22, 1.6, 1.75, 0.18, "GB_steel", 16)
    P.cyl(2.6, 2.6, 3.2, 16, CN, -36, 60.5, -22)
    lathe(P, [(0, 2.6), (2.0, 1.4), (4.0, 0.01)], -36, 63.7, -22, 16, G)
    bevel_box(P, 12, 4, 12, W, -36, 0, -22, 0, 0.1)
    P.finish()
    INFO["lotteworld-busan"] = [-55, -45, 55, 45, 68]

# ═════════════════ 세종문화회관 (dioramaModels8 sejongCenter 과 같은 자리: 핀 기준 s 좌표 + (62, 31)) ═════════════════
def flare_solid(P, r, y0, y1, fx, fz, mat, T=3.2, bottom=True):
    """네모 r=[x0, x1, z0, z1] 를 y0~y1 로, 위 네 꼭짓점을 fx·fz 만큼 바깥(+)/안(-)으로 — 세계 크기 UV (T m 한 장)"""
    x0, x1, z0, z1 = r
    b = [(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)]
    t = [(x0 - fx, y1, z0 - fz), (x1 + fx, y1, z0 - fz), (x1 + fx, y1, z1 + fz), (x0 - fx, y1, z1 + fz)]
    for i in range(4):
        j = (i + 1) % 4
        L = math.dist((b[i][0], b[i][2]), (b[j][0], b[j][2])) / T
        H = (y1 - y0) / T
        P.face([b[j], b[i], t[i], t[j]], mat, [(L, 0), (0, 0), (0, H), (L, H)])
    P.face(list(reversed(t)), mat, [((p[0]) / T, (p[2]) / T) for p in reversed(t)])
    if bottom:
        P.face(b, mat, [((p[0]) / T, (p[2]) / T) for p in b])


def seg_clip(c, k, W, H):
    """u = c + k·v 를 [0,W]×[0,H] 안으로 자른 선분"""
    pts = []
    for v in (0.0, H):
        u = c + k * v
        if -1e-6 <= u <= W + 1e-6:
            pts.append((u, v))
    for u in (0.0, W):
        v = (u - c) / k
        if 0 < v < H:
            pts.append((u, v))
    pts = sorted(set((round(a, 5), round(b, 5)) for a, b in pts), key=lambda q: q[1])
    return (pts[0], pts[-1]) if len(pts) >= 2 and math.dist(pts[0], pts[-1]) > 0.05 else None


def lattice_wall(P, cx, y0, cz, ry, W, H, cols, rows, back="GB_sgLat", bar="GB_bronzeB"):
    """청동 빗살 창살 가림벽: 어두운 안쪽 판 + 판마다 테·가운데 가로살 + 빗살(1.05m 간격) — 로컬 +z 가 바깥"""
    P.push(ry, cx, y0, cz)
    P.box(W, H, 0.2, back, 0, 0, -0.25)
    pw, ph = W / cols, H / rows
    for i in range(cols + 1):
        P.box(0.32, H, 0.32, bar, -W / 2 + i * pw, 0, 0.02)
    for j in range(rows + 1):
        P.box(W, 0.36, 0.34, bar, 0, j * ph - (0.18 if j else 0) - (0.18 if j == rows else 0), 0.02)
    for i in range(cols):
        for j in range(rows):
            u0, v0 = -W / 2 + i * pw, j * ph
            P.box(pw, 0.18, 0.2, bar, u0 + pw / 2, v0 + ph / 2 - 0.09, 0.0)
            k = pw / ph
            c = -pw
            while c < pw + 1e-6:
                for kk, cc in ((k, c), (-k, c + pw)):
                    sgm = seg_clip(cc, kk, pw, ph) if abs(kk) > 0 else None
                    if sgm:
                        (ua, va), (ub, vb) = sgm
                        P.beam((u0 + ua, v0 + va, 0.04), (u0 + ub, v0 + vb, 0.04), 0.14, 0.12, bar)
                c += pw / 4
    P.pop()


def sejong_center():
    P = Part("sejong-center")
    OX, OZ = 62, 31
    P.push(0, OX, 0, OZ)
    ST, SD, UN = "GB_sgStoneT", "GB_stoneLight", "GB_sgUnder"
    P.box(134, 0.12, 142, "GB_paving", -59, 0, -31, 0, (18, 19))
    # 대극장 몸채
    core = [-121, -3.6, -97, -29.6]
    flare_solid(P, core, 0, 22.6, 0, 0, ST, bottom=False)
    flare_solid(P, [-121, -72, -29.6, -19.5], 0, 22.6, 0, 0, ST, bottom=False)
    # 동쪽 정면 창살 가림벽 (58m × 16.2m, 14×3 판) + 1층 유리문 + 문틀
    lattice_wall(P, -3.15, 0.8, -63.5, math.pi / 2, 58, 16.2, 14, 3)
    P.box(0.5, 3.0, 58, "GB_glassDark", -3.0, 0.12, -63.5)
    for i in range(15):
        P.box(0.25, 3.0, 0.18, "GB_bronzeB", -2.7, 0.12, -92.5 + i * 58 / 14)
    # 남쪽 테라스 정면 창살 + 유리문
    lattice_wall(P, -24.5, 4.2, -29.15, 0, 26, 11.2, 6, 2)
    P.box(26, 2.9, 0.5, "GB_glassDark", -24.5, 4.2, -29.0)
    # 모서리 돌탑 (굽돌 + 판석 + 위 띠)
    towers = [[-11.5, 0.6, -40.5, -26.4], [-11.5, 0.6, -99.6, -86]]
    for t in towers:
        flare_solid(P, t, 0, 17.6, 0, 0, ST, bottom=False)
        flare_solid(P, [t[0] - 0.35, t[1] + 0.35, t[2] - 0.35, t[3] + 0.35], 0, 0.9, 0, 0, SD, bottom=False)
        flare_solid(P, [t[0] - 0.15, t[1] + 0.15, t[2] - 0.15, t[3] + 0.15], 16.6, 17.0, 0, 0, SD)
    # 비천상 부조 틀 (그림은 three 쪽 판)
    t = towers[0]
    cxr = (t[0] + t[1]) / 2
    for dx, w, h, yy in ((-3.5, 0.4, 8.8, 5.2), (3.5, 0.4, 8.8, 5.2)):
        P.box(w, h, 0.25, SD, cxr + dx, yy, t[3] + 0.1)
    for yy in (5.2, 13.6):
        P.box(7.4, 0.4, 0.25, SD, cxr, yy, t[3] + 0.1)
    # 돌기둥 (주두가 벌어진 네모 기둥: 굽 + 몸 + 벌어진 주두 + 판)
    def col(x, z, y0):
        bevel_box(P, 2.0, 0.6, 2.0, SD, x, y0, z, 0, 0.08)
        bevel_box(P, 1.6, 15.6 - y0 - 0.6, 1.6, ST, x, y0 + 0.6, z, 0, 0.12, 1, 3.2)
        flare_solid(P, [x - 0.8, x + 0.8, z - 0.8, z + 0.8], 15.6, 17.4, 0.75, 0.75, ST)
        bevel_box(P, 3.3, 0.25, 3.3, SD, x, 17.35, z, 0, 0.05)
    for i in range(1, 7):
        col(-0.4, -86 + i * (45.5 / 7), 0.12)
    for x in (-16.5, -24.5, -32.5):
        col(x, -27.4, 4.2)
    # 아래 처마 띠 (아랫면 비스듬)
    e1 = [-123.5, 2.8, -101.5, -24.6]
    flare_solid(P, [e1[0] + 1.5, e1[1] - 1.5, e1[2] + 1.5, e1[3] - 1.5], 17.6, 19.0, 1.5, 1.5, ST)
    flare_solid(P, e1, 19.0, 21.0, 0, 0, ST)
    flare_solid(P, [-123.5, -70, -24.6, -17.5], 17.6, 21.0, 0, 0, ST)
    for yy in (19.0, 20.9):
        flare_solid(P, [e1[0] - 0.12, e1[1] + 0.12, e1[2] - 0.12, e1[3] + 0.12], yy, yy + 0.12, 0, 0, SD)
    # 들어간 층 + 공포처럼 줄지은 받침 (모서리 깎음)
    mid = [core[0] - 1.2, core[1] + 1.2, core[2] - 1.2, core[3] + 1.2]
    flare_solid(P, mid, 21.0, 23.2, 0, 0, UN, bottom=False)
    cxm, czm = (core[0] + core[1]) / 2, (core[2] + core[3]) / 2
    for ax, az, bx, bz in [(mid[0], mid[3], mid[1], mid[3]), (mid[1], mid[2], mid[1], mid[3]), (mid[0], mid[2], mid[1], mid[2]), (mid[0], mid[2], mid[0], mid[3])]:
        L = math.hypot(bx - ax, bz - az)
        n = round(L / 2.2)
        for i in range(n + 1):
            tt = i / n
            x, z = ax + (bx - ax) * tt, az + (bz - az) * tt
            ox = math.copysign(0.6, ax - cxm) if ax == bx else 0
            oz = math.copysign(0.6, az - czm) if az == bz else 0
            bevel_box(P, 1.2 if ax == bx else 0.7, 1.6, 0.7 if ax == bx else 1.2, SD, x + ox, 21.2, z + oz, 0, 0.06)
    # 위 처마: 밑면(안쪽 낮고 바깥 높게) + 서까래 + 바깥으로 기운 처마 끝 + 낮은 우진각 지붕
    e2 = [-129.5, 7.5, -106, -15]
    inn = [core[0] - 0.6, core[1] + 0.6, core[2] - 0.6, core[3] + 0.6]
    y0, y1 = 23.2, 25.6
    bi = [(inn[0], y0, inn[2]), (inn[1], y0, inn[2]), (inn[1], y0, inn[3]), (inn[0], y0, inn[3])]
    bo = [(e2[0], y1, e2[2]), (e2[1], y1, e2[2]), (e2[1], y1, e2[3]), (e2[0], y1, e2[3])]
    for i in range(4):
        j = (i + 1) % 4
        L = math.dist((bo[i][0], bo[i][2]), (bo[j][0], bo[j][2])) / 3
        P.face([bi[i], bi[j], bo[j], bo[i]], UN, [(0, 0), (L, 0), (L, 1), (0, 1)])
    for (x0, x1, zi, ex0, ex1, zo) in [(inn[0], inn[1], inn[3], e2[0], e2[1], e2[3]), (inn[0], inn[1], inn[2], e2[0], e2[1], e2[2])]:
        n = round((x1 - x0) / 1.9)
        for i in range(1, n):
            tt = i / n
            P.beam((x0 + (x1 - x0) * tt, y0 - 0.05, zi), (ex0 + (ex1 - ex0) * tt, y1 - 0.75, zo), 0.42, 0.65, SD)
    for (xi, z0, z1, xo, ez0, ez1) in [(inn[1], inn[2], inn[3], e2[1], e2[2], e2[3]), (inn[0], inn[2], inn[3], e2[0], e2[2], e2[3])]:
        n = round((z1 - z0) / 1.9)
        for i in range(1, n):
            tt = i / n
            P.beam((xi, y0 - 0.05, z0 + (z1 - z0) * tt), (xo, y1 - 0.75, ez0 + (ez1 - ez0) * tt), 0.42, 0.65, SD)
    # 처마 끝 테 (바깥으로 1.1 기움) + 위 갓 띠
    flare_solid(P, [e2[0] + 1.1, e2[1] - 1.1, e2[2] + 1.1, e2[3] - 1.1], 25.4, 29.0, 1.1, 1.1, ST)
    flare_solid(P, [e2[0] - 0.2, e2[1] + 0.2, e2[2] - 0.2, e2[3] + 0.2], 28.9, 29.2, 0, 0, SD)
    # 우진각 지붕면 (처마 끝 위에서 가운데로 낮게) + 용마루
    rx0, rx1, rz0, rz1 = e2[0] - 1.1, e2[1] + 1.1, e2[2] - 1.1, e2[3] + 1.1
    w2, d2 = (rx1 - rx0) / 2, (rz1 - rz0) / 2
    cx2, cz2 = (rx0 + rx1) / 2, (rz0 + rz1) / 2
    ins = min(w2, d2) - 0.6
    rb = [(rx0, 29.0, rz0), (rx1, 29.0, rz0), (rx1, 29.0, rz1), (rx0, 29.0, rz1)]
    rt = [(cx2 - w2 + ins, 32.6, cz2 - d2 + ins), (cx2 + w2 - ins, 32.6, cz2 - d2 + ins), (cx2 + w2 - ins, 32.6, cz2 + d2 - ins), (cx2 - w2 + ins, 32.6, cz2 + d2 - ins)]
    for i in range(4):
        j = (i + 1) % 4
        L = math.dist((rb[i][0], rb[i][2]), (rb[j][0], rb[j][2])) / 4
        P.face([rb[j], rb[i], rt[i], rt[j]], "GB_sgRoof", [(L, 0), (0, 0), (0, 3), (L, 3)])
    P.faceup(rt, "GB_sgRoof")
    for i in range(4):
        P.beam(rb[i], rt[i], 0.5, 0.3, SD)
    P.beam(rt[0], rt[1], 0.5, 0.3, SD)
    P.beam(rt[2], rt[3], 0.5, 0.3, SD)
    # 남쪽 너른 계단 28단 (디딤판 앞 모서리 깎음) + 가운데 화단·청동 조형물
    N, rise, tread = 28, 4.2 / 28, 1.05
    for i in range(N):
        xe = 4 - i * tread
        bevel_box(P, xe + 38, rise, 27.2, SD, (xe - 38) / 2, i * rise, -12.8, 0, 0.03, 1, 3.2)
    bevel_box(P, 7, 1.0, 3.2, ST, -6, 4.2 - 13 * rise, -12.8, 0, 0.1)
    P.cyl(0.9, 0.5, 4.5, 9, "GB_bronze", -6, 4.2 - 13 * rise + 1.0, -12.8)
    P.box(14, 0.9, 9, "GB_wood", 0, 0, 6, 0, (5, 3))
    # 남쪽 별관 (창 무늬 벽 + 판석 갓)
    P.box(74, 13, 37, "GB_annex", -36, 0.12, 19.5, 0, (9, 2))
    P.box(35, 9, 28, "GB_annex", -55.5, 4.2, -13, 0, (5, 1.5))
    bevel_box(P, 74.6, 0.6, 37.6, SD, -36, 13.1, 19.5, 0, 0.1)
    bevel_box(P, 35.6, 0.6, 28.6, SD, -55.5, 13.2, -13, 0, 0.1)
    # 세종대로 보도 은행나무
    rr = random.Random(40)
    for i in range(9):
        big_tree(P, 5.2, -100 + i * 15.5, 9, 4.6, 40 + i, 0.12)
    P.pop()
    P.finish()
    INFO["sejong-center"] = [-64, -71, 70, 71, 33]

# ═════════════════ 신세계백화점 본점 (dioramaModels9 shinsegaeMain: 모형 가운데 (CX, CZ) = (-10, -6) 기준) ═════════════════
SS_MAIN = [(-11, 10), (-9, -22), (24, -20), (27, -19), (29, -17), (44, 8), (42, 9), (42, 14)]
SS_ANNEX = [(-63, 4), (-57, -26), (-16, -23), (-18, 9), (-30, 8), (-29, 1), (-49, -1), (-50, 5)]


def grown(poly, d):
    return poly_offset(poly, -d)


def shinsegae():
    P = Part("shinsegae")
    P.push(0, 10, 0, 6)
    P.box(124, 0.12, 64, "GB_paving", -4, 0, -6, 0, (16, 8))
    P.box(7, 0.14, 40, "GB_asphalt", -13.5, 0, -6)
    ST, CO = "GB_ssStone", "GB_stoneLight"
    # 본관 1층: 큰 쇼윈도(돌 기둥 사이 유리) + 1층 위 띠
    poly_facades(P, SS_MAIN, 0, 6, ST, [(0.5, 5.0)], 6.0, 4.6, glass="GB_glassDark", depth=0.45, sill=None, mull=True, uv=3.2)
    bevel_prism(P, grown(SS_MAIN, 0.35), 5.6, 6.3, CO, 0.06)
    # 본관 2~5층: 석조 벽 + 창(3.6m 간격, 4개 층) + 층 띠
    rows = [(6.0 + f * 4.6 + 0.9, 6.0 + f * 4.6 + 3.75) for f in range(4)]
    poly_facades(P, SS_MAIN, 6.3, 24.4, ST, rows, 3.6, 1.55, depth=0.4, sill=CO, keystone=CO, uv=3.2)
    for f in (1, 2, 3):
        bevel_prism(P, grown(SS_MAIN, 0.12), 6.0 + f * 4.6 - 0.1, 6.0 + f * 4.6 + 0.2, CO, 0.04)
    # 처마 돌림띠(이빨 장식) + 옥상 난간 + 지붕
    bevel_prism(P, grown(SS_MAIN, 0.5), 24.4, 24.9, CO, 0.08)
    bevel_prism(P, grown(SS_MAIN, 0.9), 24.9, 25.6, CO, 0.12)
    n = len(SS_MAIN)
    for i in range(n):
        a, b = SS_MAIN[i], SS_MAIN[(i + 1) % n]
        a2, b2, t, nn, L = __import__("l4_kit")._orient(a, b, __import__("l4_kit").inner_pt(SS_MAIN, a, b))
        k = int(L / 1.2)
        for j in range(k):
            u = (j + 0.5) * L / k
            x, z = a2[0] + t[0] * u + nn[0] * 0.55, a2[1] + t[1] * u + nn[1] * 0.55
            P.box(0.5, 0.35, 0.4, CO, x, 24.05, z, math.atan2(-t[1], t[0]))
    wall_prism(P, SS_MAIN, 25.6, 27.2, CO, "GB_roofFlat", 3, 3, top=False)
    P.faceup([(p[0], 25.8, p[1]) for p in grown(SS_MAIN, -0.6)], "GB_roofFlat")
    bevel_prism(P, grown(SS_MAIN, 0.1), 27.2, 27.45, CO, 0.04, top_mat=CO)
    # 옥탑 (창 띠) + 둥근 지붕 단 (정면 쪽)
    pent = [(-2, 4), (-1, -14), (20, -13), (30, 2), (30, 6)]
    poly_facades(P, pent, 25.6, 31, "GB_ssStone", [(27.0, 29.6)], 3.0, 1.6, depth=0.25, sill=None, uv=3.2)
    P.faceup([(p[0], 31, p[1]) for p in pent], "GB_roofFlat")
    lathe_ring(P, [(0, 11), (3.2, 9)], 14, 31.0, -4, 40, "GB_metalGray", 1, 0.75, True)
    disc(P, 14, 34.2, -4, 9, "GB_metalGray", 40, 1, 0.75)
    ring_band(P, 14, 34.2, -4, 8.6, 9.1, 0.3, CO, 40, 1, 0.75)
    # 곡면 LED 뒤 짙은 판은 three 쪽 (띠 모양 그대로)
    # ── 신관: 짙은 화강석 판 60m + 세로 홈 줄 + 꼭대기 띠 + 기계실 ──
    H = 60
    wall_prism(P, SS_ANNEX, 0, H, "GB_ssGranite", "GB_roofFlat", 4.2, 4.2)
    m = len(SS_ANNEX)
    for i in range(m):
        a, b = SS_ANNEX[i], SS_ANNEX[(i + 1) % m]
        a2, b2, t, nn, L = __import__("l4_kit")._orient(a, b, __import__("l4_kit").inner_pt(SS_ANNEX, a, b))
        k = int(L / 8.4)
        for j in range(1, k + 1):
            u = j * L / (k + 1)
            x, z = a2[0] + t[0] * u + nn[0] * 0.12, a2[1] + t[1] * u + nn[1] * 0.12
            P.box(0.45, H - 0.2, 0.24, "GB_ssGranite", x, 0.1, z, math.atan2(-t[1], t[0]), (0.1, H / 4.2))
    bevel_prism(P, grown(SS_ANNEX, 0.4), H, H + 1.6, "GB_metalGray", 0.1)
    mech = [(-52, -18), (-22, -16), (-24, 0), (-50, -3)]
    wall_prism(P, mech, H + 1.6, H + 6, "GB_ssGranite", "GB_roofFlat", 4.2, 4.2)
    for k in range(6):
        P.box(3.2, 1.6, 2.2, "GB_metalGray", -48 + k * 4.5, H + 6, -10)
    # 북쪽 면: LED 판 틀 · 큰 유리 입구(멀리언 커튼월) · 차양
    ax_, az_, bx_, bz_ = -57, -26, -16, -23
    fl = math.hypot(bx_ - ax_, bz_ - az_)
    fux, fuz = (bx_ - ax_) / fl, (bz_ - az_) / fl
    fnx, fnz = fuz, -fux
    fry = math.atan2(-fuz, fux)

    def onN(sv, out):
        return (ax_ + fux * sv + fnx * out, az_ + fuz * sv + fnz * out)
    x, z = onN(fl * 0.52, 0.3)
    bevel_box(P, 13.2, 17.2, 0.6, "GB_ledBack", x, 37 - 8.6, z, fry, 0.06)
    for sgn in (-1, 1):
        q0 = onN(fl * 0.4 + sgn * 7.5, 0.35)
    g0, g1 = onN(fl * 0.4 - 7.5, 0.35), onN(fl * 0.4 + 7.5, 0.35)
    curtain(P, g0, g1, 0, 14, 3.75, 4.67, "GB_glassDark", "GB_steel", c=onN(fl * 0.4, -3), depth=0.3)
    for sgn in (-1, 1):
        q = onN(fl * 0.4 + sgn * 7.7, 0.4)
        P.box(0.5, 14.2, 0.9, "GB_ssGranite", q[0], 0, q[1], fry)
    cx2, cz2 = onN(fl * 0.4, 1.6)
    bevel_box(P, 17, 0.6, 3, "GB_steel", cx2, 14.0, cz2, fry, 0.08)
    # 동쪽 면(골목 쪽) 세로 창 띠: 커튼월 4.5m × 44m
    ex1, ez1, ex2, ez2 = -16, -23, -18, 9
    el = math.hypot(ex2 - ex1, ez2 - ez1)
    eux, euz = (ex2 - ex1) / el, (ez2 - ez1) / el
    enx, enz = euz, -eux
    if enx < 0:
        enx, enz = -enx, -enz
    sv = el * 0.18
    pa = (ex1 + eux * (sv - 2.25) + enx * 0.3, ez1 + euz * (sv - 2.25) + enz * 0.3)
    pb = (ex1 + eux * (sv + 2.25) + enx * 0.3, ez1 + euz * (sv + 2.25) + enz * 0.3)
    curtain(P, pa, pb, 10, 54, 1.5, 3.67, "GB_glassDark", "GB_metalGray", c=(-40, -8), depth=0.35)
    P.pop()
    P.finish()
    INFO["shinsegae"] = [-53 + 10, -32 + 6, 54 + 10, 20 + 6, 67]

# ═════════════════ 더현대 서울 (dioramaModels6 thehyundai 와 같은 좌표: 앞 = +z) ═════════════════
reg({"GB_iron": (0.36, 0.4, 0.44), "GB_fall": (0.93, 0.97, 1.0), "GB_hdShopIn": (0.95, 0.9, 0.8)})


def stadium(cx, cz, hl, r):
    pts = []
    for i in range(13):
        a = -math.pi / 2 + i / 12 * math.pi
        pts.append((cx + hl + math.cos(a) * r, cz + math.sin(a) * r))
    for i in range(13):
        a = math.pi / 2 + i / 12 * math.pi
        pts.append((cx - hl + math.cos(a) * r, cz + math.sin(a) * r))
    return pts


def band_loop(P, pts, y0, h, mat):
    """닫힌 점 줄을 따라 세운 띠 (양면)"""
    n = len(pts)
    for i in range(n):
        a, b = pts[i], pts[(i + 1) % n]
        P.face2([(a[0], y0, a[1]), (b[0], y0, b[1]), (b[0], y0 + h, b[1]), (a[0], y0 + h, a[1])], mat)


def grill_box(P, cx, y0, z, w, h, s, along_x=True):
    """네모 그릴 상자: 흰 테 + 들어간 어두운 안 + 가로 살 (s = 바깥 방향 부호)"""
    ry = 0 if along_x else math.pi / 2
    P.push(ry, cx, y0, z) if along_x else P.push(ry, z, y0, cx)
    sg = s if along_x else -s
    P.box(w, h, 0.5, "GB_hdGrill", 0, 0, 0)
    P.box(w - 0.7, h - 0.9, 0.3, "GB_ledBack", 0, 0.45, sg * 0.2)
    k = int((h - 1.2) / 0.5)
    for j in range(k):
        P.box(w - 0.7, 0.16, 0.14, "GB_hdPier", 0, 0.7 + j * 0.5, sg * 0.36)
    for sx in (-1, 1):
        P.box(0.35, h, 0.25, "GB_hdPier", sx * (w / 2 - 0.17), 0, sg * 0.3)
    P.box(w, 0.4, 0.25, "GB_hdPier", 0, h - 0.4, sg * 0.3)
    P.box(w, 0.4, 0.25, "GB_hdPier", 0, 0, sg * 0.3)
    P.pop()


def hd_side(P, x0, x1, zf, s, h_rib=16.5, cur=True):
    """긴 면 한 칸: 1층 유리 매장(멀리언) → 가로 루버 판(가운데 유리) → 유리 띠(세로 핀) → 불빛 띠 → 그릴 상자 줄"""
    bw, cx = x1 - x0, (x0 + x1) / 2
    fz = zf - s * 0.3
    c = (cx, zf - s * 20)
    curtain(P, (x0, fz), (x1, fz), 0.12, 6.5, 2.5, 3.2, "GB_hdShop", "GB_hdPier", c=c, depth=0.3, mw=0.18)
    P.box(bw, 0.5, 0.8, "GB_hdPier", cx, 6.2, fz + s * 0.1)
    # 루버 판: 뒤 판(가운데 1/3 유리) + 가로 날개 26개
    P.box(bw, h_rib, 0.3, "GB_hdRib", cx, 6.5, fz - s * 0.15, 0, (bw / 8, 1))
    P.box(bw, h_rib * 0.3, 0.1, "GB_hdCur", cx, 6.5 + h_rib * 0.34, fz + s * 0.02)
    for i in range(26):
        y = 6.5 + (i + 0.5) * h_rib / 26
        P.box(bw, 0.16, 0.42, "GB_hdPier", cx, y - 0.08, fz + s * 0.2)
    if cur:
        curtain(P, (x0, fz - s * 0.8), (x1, fz - s * 0.8), 23, 31, 2.0, 4.0, "GB_hdCur", "GB_hdPier", c=c, depth=0.2, mw=0.1)
        x = x0 + 1
        while x < x1:
            P.box(0.22, 8, 0.9, "GB_hdPier", x, 23, zf - s * 0.2)
            x += 2
        P.box(bw, 0.4, 2, "GB_hdPier", cx, 22.8, zf - s * 0.6)
    P.box(bw, 1.5, 0.6, "GB_hdStrip", cx, 31, fz - s * 0.6)
    k = max(1, round(bw / 5.6))
    gw = bw / k
    for j in range(k):
        grill_box(P, x0 + gw * (j + 0.5), 32.5, fz, gw - 0.15, 7.5, s)
    bevel_box(P, bw, 0.5, 1.2, "GB_hdPier", cx, 40, zf - s * 0.4, 0, 0.05)


def thehyundai():
    P = Part("thehyundai")
    HX, HZ, H = 82.5, 49, 40
    AX, AZ, SZ = 65, 15, 23
    PIERS = [-41, 0, 41]
    GY = 26
    P.box(HX * 2 + 30, 0.1, HZ * 2 + 34, "GB_paving", 0, 0, 0, 0, (16, 12))
    xs = [-HX] + PIERS + [HX]
    for s in (1, -1):
        zf = s * HZ
        for i in range(4):
            x0 = xs[i] + (3.75 if i else 3)
            x1 = xs[i + 1] - (3.75 if i < 3 else 3)
            hd_side(P, x0, x1, zf, s)
        if s == 1:
            bevel_box(P, 18, 0.5, 4.5, "GB_steel", 20.5, 6, zf + 2.2, 0, 0.08)
            P.box(10, 0.7, 0.15, "GB_lamp", 20.5, 5.2, zf + 0.25)
            for sx in (-1, 1):
                P.beam((20.5 + sx * 8, 6.4, zf + 4.2), (20.5 + sx * 8, 9.6, zf + 0.3), 0.12, 0.12, "GB_steel")
        for px in PIERS:
            bevel_box(P, 7.5, H + 0.5, 2.4, "GB_hdPier", px, 0, zf - s * 0.2, 0, 0.1)
            P.box(0.5, 24, 0.4, "GB_hdRed", px - 3.9, 0, zf + s * 0.9)
            # 청록 유리 코어 (멀리언) + 받침판
            cz = zf + s * 2.6
            for (ax, az, bx, bz) in ((px - 3, cz + s * 2.5, px + 3, cz + s * 2.5), (px - 3, cz - s * 2.5, px - 3, cz + s * 2.5), (px + 3, cz - s * 2.5, px + 3, cz + s * 2.5)):
                curtain(P, (ax, az), (bx, bz), 23, 37, 1.5, 3.5, "GB_hdCore", "GB_mull", c=(px, cz), depth=0.15, mw=0.1)
            P.faceup([(px - 3, 37, cz - 2.5), (px + 3, 37, cz - 2.5), (px + 3, 37, cz + 2.5), (px - 3, 37, cz + 2.5)], "GB_hdCore")
            bevel_box(P, 6.4, 0.6, 5.4, "GB_hdPier", px, 37, cz, 0, 0.06)
            top = (px, H + 11, cz + s * 1.0)
            legs = [(px - 2.8, 37.6, cz - s * 1.8), (px + 2.8, 37.6, cz - s * 1.8), (px, 37.6, cz + s * 2.2)]
            for l in legs:
                P.beam(l, top, 0.45, 0.45, "GB_hdRed")
            for k in range(5):
                t0, t1 = k / 5, (k + 1) / 5
                at = lambda l, t: (l[0] + (top[0] - l[0]) * t, l[1] + (top[1] - l[1]) * t, l[2] + (top[2] - l[2]) * t)
                for j in range(3):
                    a, n = legs[j], legs[(j + 1) % 3]
                    P.beam(at(a, t0), at(n, t0), 0.2, 0.2, "GB_hdRed")
                    P.beam(at(a, t0), at(n, t1), 0.16, 0.16, "GB_hdRed")
            P.cyl(0.08, 0.03, 3, 6, "GB_hdRed", top[0], top[1], top[2])
            for sx in (-1, 1):
                P.beam((px + sx * 2.6, 37, zf + s * 0.6), (px + sx * 3.4, 1, zf + s * 0.9), 0.12, 0.12, "GB_hdRed")
        for px in (-HX, HX):
            bevel_box(P, 6, H + 0.5, 2.4, "GB_hdPier", px - math.copysign(3, px), 0, zf - s * 0.2, 0, 0.1)
    # 짧은 면 둘 (돌려서 긴 면 도구로)
    for sx in (1, -1):
        d = HZ * 2 - 6
        P.push(-sx * math.pi / 2, 0, 0, 0)
        hd_side(P, -d / 2, d / 2, HX, 1, 26, False)
        P.pop()
    # 지붕 (천창 자리만 비움) + 설비 그릴 상자
    RT = 39.4
    P.box(HX * 2 - 2, 0.6, HZ - SZ - 1, "GB_hdRoof", 0, RT, (HZ + SZ) / 2 - 0.5, 0, (20, 3))
    P.box(HX * 2 - 2, 0.6, HZ - SZ - 1, "GB_hdRoof", 0, RT, -(HZ + SZ) / 2 + 0.5, 0, (20, 3))
    for sx in (1, -1):
        P.box(HX - AX - 1, 0.6, SZ * 2, "GB_hdRoof", sx * (HX + AX) / 2 - sx * 0.5, RT, 0, 0, (2, 5))
    for x, z, w, dd in [(-72, 34, 10, 8), (72, -34, 10, 8), (-30, 36, 14, 6), (34, -38, 14, 6), (70, 36, 8, 8), (-70, -36, 8, 8), (0, 40, 18, 5), (-50, -40, 12, 5)]:
        bevel_box(P, w, 3.2, dd, "GB_hdGrill", x, 40, z, 0, 0.08)
        for k in range(int(w / 1.2)):
            P.box(0.12, 2.4, dd + 0.05, "GB_metalGray", x - w / 2 + 0.6 + k * 1.2, 40.4, z)
    # 긴 유리 천창 (박공) + 흰 삼각 트러스
    RH = 5
    for sg in (1, -1):
        P.face2([(-AX, H, sg * AZ), (AX, H, sg * AZ), (AX, H + RH, 0), (-AX, H + RH, 0)], "GB_skylight")
        P.face2([(-AX, H + 2.5, sg * AZ), (AX, H + 2.5, sg * AZ), (AX, H, sg * SZ), (-AX, H, sg * SZ)], "GB_skylight")
    x = -AX
    while x <= AX + 0.1:
        for sg in (1, -1):
            P.beam((x, H, sg * AZ), (x, H + RH, 0), 0.35, 0.45, "GB_white")
            P.beam((x, H, sg * AZ), (x, H - 2.2, sg * AZ * 0.45), 0.18, 0.18, "GB_white")
            P.beam((x, H + RH * 0.5, sg * AZ * 0.5), (x, H - 2.2, sg * AZ * 0.45), 0.12, 0.12, "GB_white")
        P.beam((x, H - 2.2, -AZ * 0.45), (x, H - 2.2, AZ * 0.45), 0.2, 0.2, "GB_white")
        P.box(0.16, RH + 2.2, 0.16, "GB_white", x, H - 2.2, 0)
        x += 6.5
    for sg in (1, -1):
        x = -AX
        while x <= AX + 0.1:
            P.beam((x, H + 2.5, sg * AZ), (x, H, sg * SZ), 0.18, 0.25, "GB_white")
            if round(x / 3.25) % 2 == 0:
                P.beam((x, H + 2.5, sg * AZ), (x, H - 3, sg * (AZ + 3)), 0.14, 0.14, "GB_white")
            x += 3.25
        P.beam((-AX, H + 2.5, sg * AZ), (AX, H + 2.5, sg * AZ), 0.3, 0.3, "GB_white")
        P.beam((-AX, H, sg * SZ), (AX, H, sg * SZ), 0.4, 0.4, "GB_white")
    for z in (-AZ, 0, AZ):
        y = H if z else H + RH
        P.beam((-AX, y, z), (AX, y, z), 0.4, 0.5, "GB_white")
    # 빈 마당 안쪽 흰 벽 + 6층 회랑 바닥
    for sg in (1, -1):
        P.box(AX * 2, 14, 0.4, "GB_hdWall", 0, 26, sg * (SZ + 0.2), 0, (AX / 4, 1))
        P.box(AX * 2, 0.6, SZ - AZ, "GB_hdFloor", 0, GY - 0.6, sg * (AZ + SZ) / 2)
    P.box(0.4, 14, SZ * 2, "GB_hdWall", AX + 0.2, 26, 0, 0, (SZ / 4, 1))
    # 서쪽: 1층까지 뚫린 빈 마당 — 안쪽 매장 유리 + 층마다 어긋난 곡선 회랑
    for sg in (1, -1):
        curtain(P, (-AX, sg * (AZ + 0.2)), (0, sg * (AZ + 0.2)), 0, 26, 3.0, 6.5, "GB_hdShopIn", "GB_hdPier", c=(-30, 0), depth=0.3)
    P.box(0.4, 26, AZ * 2, "GB_hdWall", -AX - 0.2, 0, 0, 0, (AZ / 4, 2))
    P.box(0.4, 14, SZ * 2, "GB_hdWall", -AX - 0.2, 26, 0, 0, (SZ / 4, 1))
    curtain(P, (0.8, -AZ), (0.8, AZ), 0, 26, 3.0, 6.5, "GB_hdShopIn", "GB_hdPier", c=(10, 0), depth=0.3)
    P.box(AX, 0.4, AZ * 2, "GB_paving", -AX / 2, 0, 0, 0, (8, 4))
    for f in range(1, 6):
        y = f * 6.5
        off = [0, 2, -1.5, 1.5, -2, 1][f]
        hole = stadium(-33 + off, off * 0.5, 22 - (f % 2) * 2, 8.5 - (f % 2))
        outer = [(-AX, -AZ), (0.6, -AZ), (0.6, AZ), (-AX, AZ)]
        if f < 4:
            extrude_outline(P, [outer, hole], 0.5, "GB_hdFloor", lambda X, Y, Z, y=y: (X, y - 0.25 + Z, Y), res=4)
        band_loop(P, hole, y - 1.1, 1.1, "GB_white")
        band_loop(P, hole, y - 1.25, 0.15, "GB_hdUnder")
        band_loop(P, hole, y, 1.1, "GB_railGlass")
        n = len(hole)
        for i in range(n):  # 유리 난간 위 손잡이
            a, b = hole[i], hole[(i + 1) % n]
            P.beam((a[0], y + 1.1, a[1]), (b[0], y + 1.1, b[1]), 0.07, 0.07, "GB_steel")
    # 1층 폭포(12m) + 바위 + 연못 + 풀
    bevel_box(P, 1.5, 13, 16, "GB_rock", -AX + 1.5, 0, 0, 0, 0.4)
    for k in range(7):
        rr = random.Random(500 + k)
        bevel_box(P, 2 + rr.random() * 2, 1 + rr.random() * 2.5, 2 + rr.random() * 2, "GB_rock", -AX + 2.8 + rr.random() * 2, 0, -7 + k * 2.3, rr.random(), 0.35)
    P.box(0.4, 12.2, 12, "GB_fall", -AX + 2.5, 0.6, 0)
    P.box(8, 0.5, 18, "GB_water", -AX + 6.5, 0.4, 0)
    for i in range(8):
        lite_tree(P, -AX + 11 + (i % 2) * 2, -8 + i * 2.3, 2.2, 1.2, 70 + i, 0.4)
    for x, z in ((-40, 0), (-24, 2), (-12, -1)):
        bevel_box(P, 6, 0.6, 3, "GB_stoneLight", x, 0.4, z, 0, 0.1)
        lite_tree(P, x, z, 4.5, 2.4, 90 + x, 1)
    # 동쪽: 5층 사운즈 포레스트
    P.box(AX - 1.5, 0.6, AZ * 2, "GB_paving", (AX + 1.5) / 2, GY - 0.6, 0, 0, (8, 4))
    for sg in (1, -1):
        P.box(AX * 2, 0.6, SZ - AZ, "GB_hdFloor", 0, 32.4, sg * (AZ + SZ) / 2)
        P.box(AX * 2, 1.2, 0.3, "GB_white", 0, 31.8, sg * AZ)
        P.box(AX * 2, 0.2, SZ - AZ - 0.4, "GB_hdUnder", 0, 32.2, sg * (AZ + SZ) / 2)
        P.face2([(-AX, 33, sg * AZ), (AX, 33, sg * AZ), (AX, 34.1, sg * AZ), (-AX, 34.1, sg * AZ)], "GB_railGlass")
        x = -AX + 4
        while x < AX:
            P.box(5, 2.6, 0.3, "GB_hdShopIn", x, 33, sg * (SZ - 0.1))
            x += 9
    # 흰 천막 역피라미드 천장 (빨간 모서리)
    for cx in (24, 50):
        rb = [(cx + sx * 9.8 * 1.1 / math.sqrt(2) * 1.414, H - 0.4, sz * 9.8 * 1.35 / math.sqrt(2) * 1.414) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        rb = [(cx + sx * 7.6, H - 0.4, sz * 9.4) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        rt = [(cx + sx * 1.9, H - 4.8, sz * 2.3) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        for i in range(4):
            j = (i + 1) % 4
            P.face2([rb[i], rb[j], rt[j], rt[i]], "GB_tent")
            P.beam(rb[i], rt[i], 0.15, 0.15, "GB_hdRed")
        for i in range(4):
            P.beam(rt[i], rt[(i + 1) % 4], 0.12, 0.12, "GB_hdRed")
    # 가운데 큰 온실 (곧은 벽 4.5m + 둥근 지붕, 세로 갈비·가로 테)
    cageX, cw, cd, wallH = 38, 8, 6.5, 4.5

    def domeY(x, z):
        return GY + wallH + 5.2 * math.sqrt(max(0, 1 - (x / cw) ** 2 * 0.55 - (z / cd) ** 2))
    for i in range(-5, 6):
        x = i / 5 * cw
        prev = None
        for k in range(13):
            z = -cd + k / 12 * cd * 2
            p = (cageX + x, domeY(x, z), z)
            if prev:
                P.beam(prev, p, 0.07, 0.07, "GB_iron")
            prev = p
        for sz in (-1, 1):
            P.box(0.1, wallH, 0.1, "GB_iron", cageX + x, GY, sz * cd)
    for k in range(-4, 5):
        z = k / 4 * cd * 0.999
        prev = None
        for i in range(13):
            x = -cw + i / 12 * cw * 2
            p = (cageX + x, domeY(x, z), z)
            if prev:
                P.beam(prev, p, 0.07, 0.07, "GB_iron")
            prev = p
        for sx in (-1, 1):
            P.box(0.1, wallH, 0.1, "GB_iron", cageX + sx * cw, GY, z)
    for y in (1.2, wallH):
        for s2 in (-1, 1):
            P.beam((cageX - cw, GY + y, s2 * cd), (cageX + cw, GY + y, s2 * cd), 0.1, 0.1, "GB_iron")
            P.beam((cageX + s2 * cw, GY + y, -cd), (cageX + s2 * cw, GY + y, cd), 0.1, 0.1, "GB_iron")
    P.cyl(0.25, 0.05, 1.4, 8, "GB_iron", cageX, domeY(0, 0), 0)
    P.box(cw * 2, 0.3, cd * 2, "GB_sand", cageX, GY, 0)
    for x, z in ((-5, -3), (5, 3), (-5, 3), (5, -3)):
        lite_tree(P, cageX + x, z, 3.6, 1.6, 700 + x * 3 + z, GY + 0.3)
    P.box(7, 1.2, 2.5, "GB_lamp", cageX, GY + 2.8, 0)
    P.box(7.4, 0.25, 2.9, "GB_wood", cageX, GY + 4, 0)
    # 둥근 지붕 작은 정자 넷
    for x, z in ((14, -9), (14, 9), (60, -9), (60, 9)):
        P.box(4, 1, 3, "GB_slate", x, GY, z)
        for sx, sz in ((1, 1), (1, -1), (-1, 1), (-1, -1)):
            P.box(0.12, 2.6, 0.12, "GB_iron", x + sx * 1.9, GY + 1, z + sz * 1.4)
        for k in range(12):
            a0, a1 = math.pi * k / 12, math.pi * (k + 1) / 12
            P.face2([(x - 2, GY + 3.6 + 1.6 * math.sin(a0), z + 1.6 * math.cos(a0)), (x + 2, GY + 3.6 + 1.6 * math.sin(a0), z + 1.6 * math.cos(a0)),
                     (x + 2, GY + 3.6 + 1.6 * math.sin(a1), z + 1.6 * math.cos(a1)), (x - 2, GY + 3.6 + 1.6 * math.sin(a1), z + 1.6 * math.cos(a1))], "GB_slate")
        lite_tree(P, x, z, 2.4, 1.1, 300 + x + z, GY + 1)
    # 나무·화단·카페 탁자
    rr = random.Random(77)
    for i in range(22):
        x, z = 4 + rr.random() * (AX - 8), (-1 if rr.random() < 0.5 else 1) * (6 + rr.random() * 7)
        h, sp = 4 + rr.random() * 2.5, 1.8 + rr.random()
        if abs(x - cageX) < cw + 2 and abs(z) < cd + 1.5:
            continue
        lite_tree(P, x, z, h, sp, 400 + i, GY)
    x = 6
    while x < AX - 2:
        for sg in (1, -1):
            bevel_box(P, 5, 0.7, 1.6, "GB_metalGray", x, GY, sg * (AZ - 3.5), 0, 0.08)
        x += 7
    for i in range(26):
        x, z = 8 + rr.random() * (AX - 14), (rr.random() - 0.5) * 9
        if abs(x - cageX) < cw + 1:
            continue
        P.cyl(0.45, 0.45, 0.05, 10, "GB_iron", x, GY + 0.72, z)
        P.cyl(0.05, 0.05, 0.72, 5, "GB_iron", x, GY, z)
        for a in (0, 2.1, 4.2):
            P.box(0.4, 0.45, 0.4, "GB_iron", x + math.cos(a + i) * 0.8, GY, z + math.sin(a + i) * 0.8)
    # 앞 보도 가로수
    x = -HX + 4
    while x <= HX - 4:
        lite_tree(P, x, HZ + 9, 7, 2.8, 500 + int(x), 0)
        lite_tree(P, x + 5, -HZ - 9, 6, 2.5, 600 + int(x), 0)
        x += 11
    P.finish()
    INFO["thehyundai"] = [-98, -66, 98, 66, 52]


ALL = [seoul_plaza, seoul_mosque, seonjeongneung, lotte_world, lotte_world_busan, sejong_center, shinsegae, thehyundai]
VIEWS = {
    "seoul-plaza": ((-70, 50, 110), (0, 18, -15)),
    "seoul-mosque": ((-40, 28, 50), (0, 12, -6)),
    "seonjeongneung": ((-40, 34, 70), (0, 5, -10)),
    "lotte-world": ((-40, 45, 85), (0, 8, -5)),
    "lotteworld-busan": ((-70, 55, 95), (0, 12, -5)),
    "sejong-center": ((110, 40, 60), (20, 12, -30)),
    "shinsegae": ((70, 55, -70), (0, 20, 0)),
    "thehyundai": ((-150, 110, 160), (0, 15, 0)),
}
NODE = {"seoul_plaza": "seoul-plaza", "seoul_mosque": "seoul-mosque", "lotte_world": "lotte-world", "lotte_world_busan": "lotteworld-busan", "sejong_center": "sejong-center"}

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
        export_nodes(OUT, [NODE.get(fn.__name__, fn.__name__) for fn in ALL if not only or fn.__name__ in only])
        print("INFO " + json.dumps(INFO, default=lambda o: round(o, 3)))
