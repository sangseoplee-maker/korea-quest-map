"""
3차: 부산·강원 랜드마크 14곳을 블렌더로 (scripts/blender/busan_gangwon.py → public/models/lm/<id>.glb)

부산: 부산타워 · 해동용궁사 · 범어사 · 영화의전당 · 오륙도 스카이워크 · 송도 케이블카
강원: 낙산사 · 신흥사 · 오죽헌 · 경포대 · 청간정 · 정동진역 · 영금정 · 하조대
원점·방향·높이는 예전 three.js 모형(dioramaModels2·3·4.ts)과 같음 → 걷는 길·바닥 높이·현판·조명·물판·연등·움직이는 것은 three.js 쪽 그대로.
실행: python3 scripts/blender/busan_gangwon.py [-- 함수이름…] [--preview]
"""
import json
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from modern_kit import *  # noqa: F401,F403,E402
from modern_kit import Part, MI, MATS, lathe, ellipsoid, torus, tube, merge_bm, merge_object, box_uv, export_nodes, preview, steps, sub, add, mul, norm, dot  # noqa: E402
from palace_kit import temple_hall, tiled_wall, stone_lantern  # noqa: E402
from hanok_kit import roof, roof_poly, hall, eave_y, centered, balustrade, rect_pts, gyeja, pine, tree  # noqa: E402
from seoul_modern import Fig  # noqa: E402

import bpy  # noqa: E402
import bmesh  # noqa: E402
from mathutils import Vector, noise  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "..", "public", "models", "lm")
INFO = {}

# 이 묶음 새 재질 (three 쪽 landmarkGlb.lmMaterials 에도 같은 이름)
NEW = {
    "GB_rock": (0.7, 0.65, 0.59),  # 바닷가·산 바위 (화강 무늬, 각진 면)
    "GB_rockDark": (0.45, 0.42, 0.38),  # 물에 젖은 아래 바위
    "GB_needle": (0.18, 0.35, 0.21),  # 소나무 잎 (짙은)
    "GB_bronzeB": (0.49, 0.38, 0.21),  # 통일대불 청동
    "GB_blossom": (0.96, 0.71, 0.78),  # 율곡매 분홍
    "GB_blossom2": (0.84, 0.35, 0.55),  # 배롱나무
    "GB_bamboo": (0.15, 0.13, 0.12),  # 오죽 줄기
    "GB_bambooLeaf": (0.25, 0.42, 0.2),
    "GB_lamp": (1.0, 0.93, 0.75),  # 등·조명 (밤에 빛남)
    "GB_btShaft": (0.93, 0.93, 0.92),  # 부산타워 몸통 (밤 색바뀜은 three 쪽)
    "GB_screen": (0.12, 0.14, 0.18),  # 영화의전당 지붕 밑 LED (무늬는 three 쪽)
    "GB_sand2": (0.87, 0.82, 0.74),
    "GB_rail": (0.42, 0.4, 0.38),  # 철길
    "GB_sleeper": (0.45, 0.33, 0.24),
    "GB_redRoof": (0.62, 0.22, 0.18),  # 정동진역 붉은 지붕
    "GB_orange": (0.93, 0.47, 0.18),  # 케이블카 철탑
    "GB_hWall": (0.94, 0.91, 0.85),  # 한옥 벽 (창 무늬는 three 쪽)
    "GB_hWood": (0.47, 0.32, 0.18),
    "GB_onggi": (0.29, 0.17, 0.11),  # 장독
    "GB_flowerWall": (0.6, 0.35, 0.28),  # 꽃담 (무늬는 three 쪽)
    "GB_btGlass": (0.4, 0.52, 0.62),  # 유리 (무늬는 장소마다 three 쪽 extra)
    "GB_cineDark": (0.2, 0.25, 0.3),
    "GB_cineCone": (0.45, 0.56, 0.66),
    "GB_sdGlass": (0.4, 0.52, 0.62),
    "GB_jdWall": (0.95, 0.94, 0.92),
    "GB_jdBlue": (0.25, 0.45, 0.72),
}
for _n, _c in NEW.items():
    if _n not in MI:
        MI[_n] = len(MATS)
        MATS.append(_n)
        _m = bpy.data.materials.new(_n)
        _m.diffuse_color = (*_c, 1)


# ═════════════════ 공용 ═════════════════
def rockm(P, x, y, z, sx, sy, sz, seed=1, mat="GB_rock", sub_=2, jag=0.2, strata=0.06, flat_bottom=True):
    """찌그러진 공 바위 (TS rock 과 같은 자리·크기) + 잡음 울퉁불퉁 + 가로 결(층리), 각진 면"""
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=sub_, radius=1.0)
    rnd = random.Random(seed)
    off = Vector((rnd.random() * 40, rnd.random() * 40, rnd.random() * 40))
    ph = rnd.random() * 6.28
    for v in bm.verts:
        n = v.co.normalized()
        d = noise.noise(n * 1.4 + off) * jag + noise.noise(n * 3.3 + off) * jag * 0.45
        d += strata * math.sin(n.y * sy * 1.7 + ph)
        r = 1 + d
        px, py, pz = n.x * r * sx, n.y * r * sy, n.z * r * sz
        if flat_bottom and py < -sy * 0.75:
            py = -sy * 0.75 - (py + sy * 0.75) * 0.25
        v.co = Vector((x + px, y + py, z + pz))
    bm.normal_update()
    merge_bm(P, bm, lambda f: mat, False, box_uv(3.5))
    bm.free()


def rock_row(P, n, x0, x1, z, zj, y, w, h, d, seed, mat="GB_rock", hj=1.0):
    rr = random.Random(seed)
    for i in range(n):
        t = i / max(1, n - 1)
        rockm(P, x0 + (x1 - x0) * t + (rr.random() - 0.5) * 2, y + rr.random() * hj, z + (rr.random() - 0.5) * zj, w * (0.8 + rr.random() * 0.5), h * (0.8 + rr.random() * 0.5), d * (0.8 + rr.random() * 0.5), seed * 31 + i, mat)


def slab(P, x, z, w, d, h, top="GB_grass", side="GB_rock", y=0.0, uv=4.0):
    """흙·바위 덩어리 (TS b.box + 윗면 잔디)"""
    P.box(w, h, d, side, x, y, z, 0, (w / uv, h / uv))
    P.box(w, 0.2, d, top, x, y + h, z, 0, (w / 8, d / 8))


def pagoda(P, x, z, floors, w0, y0=0.0, mat="GB_stoneLight"):
    """TS stonePagoda 와 같은 치수 + 층급받침·우주·처마 반전"""
    P.box(w0 * 1.7, w0 * 0.5, w0 * 1.7, mat, x, y0, z)
    P.box(w0 * 1.3, w0 * 0.65, w0 * 1.3, mat, x, y0 + w0 * 0.5, z)
    for sx in (-1, 0, 1):  # 기단 면석의 탱주
        for f in (-1, 1):
            P.box(0.12, w0 * 0.6, 0.06, mat, x + sx * w0 * 0.4, y0 + w0 * 0.52, z + f * w0 * 0.66)
            P.box(0.06, w0 * 0.6, 0.12, mat, x + f * w0 * 0.66, y0 + w0 * 0.52, z + sx * w0 * 0.4)
    y = y0 + w0 * 1.15
    for i in range(floors):
        w = w0 * (1 - i * 0.5 / floors)
        h = w0 * (0.55 - i * 0.25 / floors)
        P.box(w, h, w, mat, x, y, z)
        for f in (-1, 1):  # 우주 (모서리 기둥 무늬)
            for g in (-1, 1):
                P.box(0.08, h * 0.96, 0.08, mat, x + f * (w / 2 + 0.01), y, z + g * (w / 2 + 0.01))
        y += h
        for k in range(3):
            P.box(w * (1.05 + k * 0.1), w0 * 0.05, w * (1.05 + k * 0.1), mat, x, y + k * w0 * 0.05, z)
        y += w0 * 0.15
        # 옥개석: 처마 끝이 살짝 들린 네모뿔
        R = w * 0.98 * 0.72
        P.cyl(R * 1.42, R * 0.55, w0 * 0.2, 4, mat, x, y, z, phase=math.pi / 4)
        for f in (-1, 1):
            for g in (-1, 1):
                P.beam((x + f * R * 0.9, y + 0.02, z + g * R * 0.9), (x + f * R * 1.08, y + w0 * 0.08, z + g * R * 1.08), 0.1, 0.06, mat)
        y += w0 * 0.2
    P.cyl(w0 * 0.08, w0 * 0.06, w0 * 0.25, 6, mat, x, y, z)
    for k in range(4):
        P.cyl(w0 * (0.1 - k * 0.015), w0 * (0.1 - k * 0.015), w0 * 0.07, 8, mat, x, y + w0 * (0.3 + k * 0.14), z)
    P.cyl(w0 * 0.03, 0.0, w0 * 0.3, 6, mat, x, y + w0 * 0.86, z)
    return y + w0 * 0.9


def iljumun(P, x, z, w, stone, y=0.0):
    """TS iljumun 과 같은 자리: 기둥 넷 한 줄 (stone 이면 아래 돌기둥) + 다포 + 맞배"""
    xs = [v + x for v in (-w * 1.45, -w / 2, w / 2, w * 1.45)]
    sh = 2.0 if stone else 0.0
    ch = 3.4
    P.box(xs[3] - xs[0] + 2.4, 0.35, 2.6, "GB_granite", x, y, z, 0, (3, 0.3))
    for cx in xs:
        if stone:
            P.cyl(0.58, 0.5, sh, 14, "GB_stoneLight", cx, y + 0.35, z)
            P.cyl(0.62, 0.62, 0.12, 14, "GB_stoneLight", cx, y + 0.35 + sh - 0.12, z)
        P.cyl(0.34, 0.32, ch - sh, 12, "GB_column", cx, y + 0.35 + sh, z)
        # 기둥 앞뒤를 받치는 보조 기둥 (일주문의 버팀)
        if not stone:
            for f in (-1, 1):
                P.beam((cx, y + 0.35, z + f * 0.9), (cx, y + 0.35 + 1.4, z + f * 0.3), 0.18, 0.18, "GB_column")
    top = y + 0.35 + ch
    L = xs[3] - xs[0] + 1.2
    P.box(L, 0.5, 0.7, "GB_band", x, top - 0.5, z, 0, (L / 4, 1))
    # 다포: 기둥 사이마다 공포 덩어리 (앞뒤로 3단 내밂)
    P.box(L + 0.4, 0.3, 0.9, "GB_bracket", x, top, z)
    n = 11
    for i in range(n):
        px = x - L / 2 + 0.4 + i * (L - 0.8) / (n - 1)
        for k in range(3):
            P.box(0.34, 0.34, 0.9 + k * 0.55, "GB_bracket", px, top + 0.3 + k * 0.34, z)
            P.box(0.6 + k * 0.25, 0.22, 0.3, "GB_bracket", px, top + 0.42 + k * 0.34, z + (0.45 + k * 0.27))
            P.box(0.6 + k * 0.25, 0.22, 0.3, "GB_bracket", px, top + 0.42 + k * 0.34, z - (0.45 + k * 0.27))
    P.box(L + 0.8, 0.22, 2.2, "GB_band", x, top + 1.3, z)
    r = dict(A=L / 2 + 1.8, B=3.4, L=0, H=3.4, type="gable", t=0.55, rw=0.55, lift=0.3, vg=0.52, flare=0.6, rafters=True)
    roof(P, r, (x, eave_y(r, 1.1, top + 1.5), z))
    return dict(signY=top - 1.3, top=top + 1.5 + 3.4)


def rect_pav(P, xw, zw, floor_y, col_h, roof_h, over, ridge=0.62, x=0.0, y=0.0, z=0.0, ry=0.0):
    """TS rectPavilion 과 같은 꼴: 기단 + 돌 초석 기둥 + 마루 + 계자난간 + 트인 몸 + 팔작"""
    P.push(ry, x, y, z)
    xs, zs = centered(xw), centered(zw)
    W, D = xs[-1], zs[-1]
    P.box(W * 2 + 2.4, 0.5, D * 2 + 2.4, "GB_ashlar", 0, -0.5, 0, 0, (W, 1))
    if floor_y > 0.3:
        for xx in xs:
            for zz in zs:
                P.cyl(0.3, 0.26, floor_y, 8, "GB_stoneLight", xx, 0, zz)
    P.box(W * 2 + 1.0, 0.3, D * 2 + 1.0, "GB_wood", 0, floor_y - 0.3, 0, 0, (W, D))
    # 마루 귀틀 (테두리)
    P.box(W * 2 + 1.1, 0.18, 0.2, "GB_column", 0, floor_y - 0.32, D + 0.5)
    P.box(W * 2 + 1.1, 0.18, 0.2, "GB_column", 0, floor_y - 0.32, -D - 0.5)
    rp = [(p[0], p[2]) for p in rect_pts(W + 0.4, D + 0.4, floor_y)]
    gyeja(P, rp, floor_y, 0.75)
    top = hall(P, xs, zs, floor_y, col_h, 0.24, "open", "open", "open", 0.0)
    # 익공 (기둥 머리 위 새 날개 모양 받침) + 창방
    for xx in xs:
        for zz in (zs[0], zs[-1]):
            P.box(0.24, 0.42, 1.0, "GB_bracket", xx, top, zz + (0.3 if zz > 0 else -0.3))
    for zz in zs[1:-1]:
        for xx in (xs[0], xs[-1]):
            P.box(1.0, 0.42, 0.24, "GB_bracket", xx + (0.3 if xx > 0 else -0.3), top, zz)
    top += 0.55
    P.box(W * 2 + 0.6, 0.13, D * 2 + 0.6, "GB_bracket", 0, top - 0.13, 0)
    r = dict(A=W + over, B=D + over, L=W * ridge, H=roof_h, type="hipgable", vg=0.55, lift=0.7, flare=over * 0.35, t=0.4, rw=0.4, rafters=True, japsang=0)
    roof(P, r, (0, eave_y(r, D, top), 0))
    P.pop()
    return top + roof_h + 0.5


def hex_pav(P, R, floor_y, col_h, roof_h, over=1.3, x=0.0, y=0.0, z=0.0):
    """TS hexPavilion 과 같은 자리: 육각 돌 받침 + 마루 + 기둥 여섯 + 계자난간(앞 한 칸 비움) + 육모지붕"""
    P.push(0, x, y, z)
    P.cyl(R + 1.0, R + 0.8, floor_y + 3, 6, "GB_ashlar", 0, -3, 0, phase=math.pi / 2, uvu=4)
    P.cyl(R + 0.45, R + 0.45, 0.25, 6, "GB_wood", 0, floor_y, 0, phase=math.pi / 2)
    y0 = floor_y + 0.25

    def pt(i, r=R):
        return (r * math.sin(i * math.pi / 3), r * math.cos(i * math.pi / 3))

    for i in range(6):
        cx, cz = pt(i)
        P.cyl(0.2, 0.17, col_h, 10, "GB_column", cx, y0, cz, top=False)
        x2, z2 = pt(i + 1)
        P.beam((cx, y0 + col_h - 0.32, cz), (x2, y0 + col_h - 0.32, z2), 0.22, 0.32, "GB_band")
        P.beam((cx, y0 + col_h - 0.5, cz), (x2, y0 + col_h - 0.5, z2), 0.14, 0.1, "GB_bracket")
    pts = [pt(i, R + 0.1) for i in range(1, 7)]
    gyeja(P, pts, y0, 0.7)
    top = y0 + col_h
    # 익공
    for i in range(6):
        cx, cz = pt(i)
        P.beam((cx * 0.85, top, cz * 0.85), (cx * 1.25, top + 0.1, cz * 1.25), 0.22, 0.4, "GB_bracket")
    t = roof_poly(P, 6, R + over, roof_h, (0, top + 0.25, 0), lift=0.55, flare=over * 0.4, t=0.35, rw=0.28, phase=math.pi / 2)
    # 서까래 (처마 밑, 바퀴살)
    for k in range(36):
        a = 2 * math.pi * k / 36
        P.beam((math.cos(a) * R * 0.6, top + 0.15, math.sin(a) * R * 0.6), (math.cos(a) * (R + over * 0.85), top + 0.12, math.sin(a) * (R + over * 0.85)), 0.09, 0.09, "GB_rim")
    P.pop()
    return t


def guanyin(P, x, y, z, k=1.0, mat="GB_granBuddha", base="GB_granite"):
    """서 있는 해수관음 (TS standingGuanyin 과 같은 키: 대좌 3 + 몸 15). k 배"""
    P.cyl(5.4 * k, 4.8 * k, 1.2 * k, 8, base, x, y, z, phase=math.pi / 8)
    lathe(P, [(0, 3.0 * k), (0.3 * k, 3.2 * k), (0.7 * k, 3.6 * k), (1.2 * k, 3.4 * k), (1.8 * k, 3.7 * k), (2.6 * k, 3.3 * k), (3.0 * k, 2.4 * k), (3.0 * k, 0)], x, y + 1.2 * k, z, 24, mat)
    # 연잎 꽃잎 (대좌 둘레)
    for i in range(16):
        a = 2 * math.pi * i / 16
        ellipsoid(P, x + math.cos(a) * 3.1 * k, y + 2.2 * k, z + math.sin(a) * 3.1 * k, 0.75 * k, 0.9 * k, 0.75 * k, mat, 8, 6)
    # 몸: 메타볼 (사람 1.0 → 몸 높이 15 m 가 되게)
    s = 15.0 / 1.0
    f = Fig(k * s / 10.0, x, y + 4.2 * k, z)
    f.mb.resolution = 0.2 * k * s / 10.0
    f.mb.render_resolution = f.mb.resolution
    # 단위: 10 = 몸 높이 (발 0 → 보관 끝 10)
    f.lathe([(0, 1.25), (0.8, 1.1), (3.5, 0.98), (5.5, 1.0), (6.8, 1.15), (7.2, 0.8), (7.5, 0.42)], 1.0, 0.85)
    f.ell(0.6, 0.75, 0.62, 0, 8.25, 0)  # 머리
    f.ell(0.5, 0.35, 0.5, 0, 8.95, -0.05)  # 보관 아래
    f.ell(0.32, 0.45, 0.32, 0, 9.45, -0.05)  # 보관
    for sx in (-1, 1):
        f.seg((sx * 0.95, 6.7, 0.1), (sx * 1.0, 5.3, 0.55), 0.3, 0.27)  # 위팔
        f.seg((sx * 1.0, 5.3, 0.55), (sx * 0.45, 4.9, 1.0), 0.27, 0.22)  # 아래팔 (앞으로 모음)
        f.seg((sx * 0.7, 6.9, -0.3), (sx * 1.4, 1.0, -0.7), 0.25, 0.4)  # 천의 자락
    f.seg((0, 0.3, -0.6), (0, 6.2, -0.75), 0.6, 0.45)  # 등 뒤 옷자락
    f.ell(0.25, 0.5, 0.25, 0.45, 5.3, 1.15)  # 감로병
    f.ell(0.12, 0.25, 0.12, 0.45, 5.95, 1.15)
    f.finish(P, mat)
    return y + 18 * k


def seated_buddha(P, x, y, z, mat="GB_bronzeB", base="GB_granite"):
    """좌불 (TS seatedBuddha 와 같은 크기: 기단 1.4 + 연꽃 대좌 + 몸, 꼭대기 약 19.3)"""
    P.cyl(10, 9, 1.4, 8, base, x, y, z, phase=math.pi / 8, uvu=6)
    P.cyl(9.2, 9.2, 0.15, 8, "GB_stoneLight", x, y + 1.4, z, phase=math.pi / 8)
    lathe(P, [(0, 4.6), (1.0, 4.6), (1.4, 4.2), (2.4, 4.8), (3.2, 5.4), (3.6, 6.2), (4.3, 7.0), (4.5, 6.4), (4.5, 0)], x, y + 1.5, z, 40, mat)
    for row, (rr, yy, n) in enumerate([(5.3, 3.4, 20), (6.4, 4.6, 24)]):
        for i in range(n):
            a = 2 * math.pi * (i + 0.5 * row) / n
            ellipsoid(P, x + math.cos(a) * rr, y + yy, z + math.sin(a) * rr, 1.05, 1.3, 0.75, mat, 8, 6)
    f = Fig(6.0, x, y + 6.0, z)
    f.mb.resolution = 0.5
    f.mb.render_resolution = 0.5
    # 단위: 사람 앉은키 1 ≈ 6 m
    f.ell(1.0, 0.33, 0.55, 0, 0.25, 0.25)  # 결가부좌 다리
    for sx in (-1, 1):
        f.ell(0.35, 0.22, 0.3, sx * 0.55, 0.3, 0.45)  # 무릎
    f.lathe([(0.2, 0.7), (0.6, 0.65), (1.0, 0.6), (1.3, 0.66), (1.45, 0.5), (1.55, 0.2)], 1.0, 0.7, oz=-0.08)
    f.ell(0.33, 0.4, 0.34, 0, 1.85, -0.03)  # 머리
    f.ell(0.18, 0.18, 0.18, 0, 2.27, -0.05)  # 육계
    for sx in (-1, 1):
        f.ell(0.06, 0.2, 0.06, sx * 0.33, 1.77, -0.03)  # 귀
        f.seg((sx * 0.62, 1.3, -0.05), (sx * 0.72, 0.85, 0.12), 0.17, 0.16)
        f.seg((sx * 0.72, 0.85, 0.12), (sx * 0.2, 0.55, 0.45), 0.16, 0.14)
    f.ell(0.3, 0.1, 0.2, 0, 0.55, 0.5)  # 모은 손
    f.finish(P, mat)
    # 머리 나발 (작은 돌기 줄)
    for j in range(4):
        rr = 0.3 * 6 * (1 - j * 0.18)
        for i in range(20):
            a = 2 * math.pi * (i + j * 0.5) / 20
            ellipsoid(P, x + math.cos(a) * rr * 0.98, y + 6 + 1.95 * 6 + j * 0.45, z - 0.2 + math.sin(a) * rr, 0.22, 0.22, 0.22, mat, 6, 4)
    return y + 19.3


def pine_ring(P, cx, cz, rx, rz, n, y, h0, seed):
    rr = random.Random(seed)
    for i in range(n):
        a = i / n * 2 * math.pi + rr.random() * 0.5
        pine(P, cx + math.cos(a) * rx, y, cz + math.sin(a) * rz, h0 + rr.random() * 3, seed + i, (rr.random() - 0.5) * 0.5)


# ═════════════════ 범어사 ═════════════════
def beomeosa():
    P = Part("beomeosa")
    T1, T2 = 3.2, 6.4
    P.box(60, 0.1, 24, "GB_sand", 0, 0, 14, 0, (8, 3))
    # 축대: 다듬은 큰 돌 쌓기 + 위 갓돌
    P.box(60, T1, 20, "GB_ashlar", 0, 0, -8, 0, (12, 1))
    P.box(60.3, 0.25, 0.5, "GB_stoneLight", 0, T1 - 0.25, 2.0)
    P.box(60, 0.1, 20, "GB_sand", 0, T1, -8, 0, (8, 3))
    P.box(60, T2, 22, "GB_ashlar", 0, 0, -29, 0, (12, 1.5))
    P.box(60.3, 0.25, 0.5, "GB_stoneLight", 0, T2 - 0.25, -18.0)
    P.box(60, 0.1, 22, "GB_sand", 0, T2, -29, 0, (8, 3))
    steps(P, 0, 0, 2, T1, 4, 1)
    steps(P, 0, T1, -18, T2 - T1, 4, 1)
    for sx in (-1, 1):  # 계단 옆 소맷돌
        P.box(0.5, T1, 2.0, "GB_stoneLight", sx * 2.25, 0, 2.9)
        P.box(0.5, T2 - T1, 1.6, "GB_stoneLight", sx * 2.25, T1, -17.2)
    # 일주문 (조계문): 높은 돌기둥 위 짧은 나무 기둥
    il = iljumun(P, 0, 16, 3.4, True)
    # 천왕문: 정면 3칸 맞배 (앞이 트임)
    temple_hall(P, [3.2, 3.6, 3.2], [2.8, 2.8], -5, T1, 3.6, 3.4, 2.0, "gable", plat=0.5, front="open", bracket=0.7)
    # 대웅전 (보물): 정면 3칸·측면 3칸 맞배, 화려한 다포
    h = temple_hall(P, [3.6, 4.2, 3.6], [3.0, 3.2, 3.0], -31, T2, 4.4, 4.8, 2.6, "gable", plat=1.0, bracket=1.3)
    pagoda(P, 9, -24, 3, 1.3, T2)
    stone_lantern(P, 0, T2 + 1.0, -23.2, 2.4)
    # 뒤 금정산 숲 + 양옆 나무
    for i, xx in enumerate((-26, -20, 20, 26)):
        tree(P, xx, T2, -36 + (i % 2) * 6, 9 + i, i * 3)
    for i, xx in enumerate((-24, -16, 16, 24)):
        pine(P, xx, T1, -12 + (i % 2) * 4, 7 + i % 2 * 2, 40 + i, 0.2)
    for i, xx in enumerate((-12, -7, 7, 12)):
        pine(P, xx, 0, 8 + (i % 2) * 6, 8 + i % 3, 50 + i, 0.25)
    P.finish()
    INFO["beomeosa"] = dict(signY=il["signY"], colTop=h["colTop"], front=h["front"])


# ═════════════════ 해동용궁사 ═════════════════
def yonggungsa():
    P = Part("yonggungsa")
    S, PH = 5, 15
    rr = random.Random(4)
    # 뒤 언덕 (소나무 숲)
    slab(P, 0, -58, 220, 70, PH)
    for i in range(30):
        rockm(P, -60 + i * 4 + rr.random() * 2, PH * 0.5, -23 + rr.random() * 1.5, 3 + rr.random() * 2, PH * 0.55, 2.5, 500 + i)
    slab(P, 30, -12, 24, 24, PH)
    for i in range(8):
        rockm(P, 18.5 + rr.random() * 1.5, PH * 0.5, -22 + i * 3, 2.4, PH * 0.52, 2.6, 520 + i)
    for i in range(8):
        rockm(P, 20 + i * 3, PH * 0.45, 0.2 + rr.random(), 2.6, PH * 0.5, 2.4, 540 + i)
    # 바위 마당
    P.box(48, S, 22, "GB_rock", 0, 0, -11, 0, (6, 1))
    P.box(48, 0.15, 22, "GB_paving", 0, S, -11, 0, (6, 3))
    for i in range(28):
        t = i / 27
        rockm(P, -26 + t * 56 + rr.random() * 2, rr.random() * 2.5, 0.5 + rr.random() * 5, 3 + rr.random() * 2.5, 2.5 + rr.random() * 3, 3 + rr.random() * 2, 50 + i, "GB_rock" if i % 3 else "GB_rockDark")
    rockm(P, 18, 2.2, 9, 7, 3.4, 4.5, 90, sub_=3)  # 해돋이 바위
    # 108계단
    sx = -30
    rockm(P, sx - 4.5, PH + 2, -24, 3, 5, 3, 91)
    rockm(P, sx + 4.5, PH + 2, -24, 3, 5, 3, 92)
    steps(P, sx, S, -24, PH - S, 3.2, 1)
    for k in range(5):
        for s2 in (-1, 1):
            zz = -23 + k * 2.2
            yy = PH - (k * 2.2 * (PH - S)) / 10.6
            stone_lantern(P, sx + s2 * 2.3, yy, zz, 1.7)
    P.box(10, S, 8, "GB_rock", sx, 0, -9, 0, (2, 1))
    P.box(10, 0.15, 8, "GB_paving", sx, S, -9)
    # 용문교 (무지개 다리)
    bp = [(sx + 5 + k * 0.6, S - 0.3 + math.sin(k / 8 * math.pi) * 1.4, -9) for k in range(9)]
    for k in range(8):
        P.beam(bp[k], bp[k + 1], 2.6, 0.45, "GB_stoneLight")
        for s2 in (-1, 1):
            P.box(0.22, 0.8, 0.22, "GB_stoneLight", bp[k][0], bp[k][1] + 0.2, -9 + s2 * 1.2)
            P.beam((bp[k][0], bp[k][1] + 0.95, -9 + s2 * 1.2), (bp[k + 1][0], bp[k + 1][1] + 0.95, -9 + s2 * 1.2), 0.14, 0.14, "GB_stoneLight")
    # 황금 포대화상
    P.box(2, 1, 2, "GB_granite", -19, S, -4)
    ellipsoid(P, -19, S + 1.9, -4, 1.15, 1.05, 1.1, "GB_statue", 16, 12)
    ellipsoid(P, -19, S + 3.2, -4.1, 0.55, 0.55, 0.55, "GB_statue", 14, 10)
    for s2 in (-1, 1):
        ellipsoid(P, -19 + s2 * 0.95, S + 2.5, -3.7, 0.3, 0.55, 0.3, "GB_statue", 8, 6)
    # 대웅전 (정면 3칸 팔작, 바다를 봄)
    h = temple_hall(P, [3.4, 4.0, 3.4], [3.0, 3.0], -16, S, 3.9, 4.4, 2.5, "hipgable", plat=1.0, bracket=1.1, japsang=0)
    # 사사자 삼층석탑
    x, z = 0, -5
    P.box(4, 0.6, 4, "GB_stoneLight", x, S, z)
    for dx, dz in ((-1, -1), (1, -1), (-1, 1), (1, 1)):
        ellipsoid(P, x + dx * 1.1, S + 1.15, z + dz * 1.1, 0.5, 0.6, 0.65, "GB_white", 10, 8)
        ellipsoid(P, x + dx * 1.1, S + 1.65, z + dz * 1.1 + 0.35, 0.3, 0.32, 0.3, "GB_white", 8, 6)
    P.box(3.3, 0.35, 3.3, "GB_stoneLight", x, S + 1.9, z)
    pagoda(P, x, z, 3, 1.5, S + 2.25 - 1.5 * 1.15)
    # 굴법당
    rockm(P, -16, S + 4, -18, 6, 6, 5, 93, sub_=3)
    P.box(2.4, 2.6, 1.2, "GB_dark", -16, S, -13.6)
    temple_hall(P, [2.4], [2.0], -12.2, S, 2.6, 2.2, 1.2, "hipgable", x=-16, front="open", bracket=0.4)
    # 범종각 (네모 정자 + 종)
    rect_pav(P, [3.0], [3.0], 0.6, 3.0, 2.6, 1.3, x=12, y=S, z=-16)
    lathe(P, [(0, 1.7), (0.4, 1.68), (0.9, 1.4), (1.3, 1.0), (1.6, 0.9), (2.0, 0.6), (2.2, 0.3), (2.25, 0)], 12, S + 1.4, -16, 24, "GB_bronze", top=True)
    # 용왕당
    rockm(P, -24, 2.6, 3, 4.5, 4, 4, 94, sub_=3)
    temple_hall(P, [2.2], [1.8], 2.6, 5.6, 2.2, 1.9, 1.0, "hipgable", x=-24, bracket=0.3)
    # 해수관음대불 (오른쪽 언덕, 0.62배)
    guanyin(P, 30, PH, -12, 0.62)
    steps(P, 20, S, -6, PH - S, 2.4, 1, -math.pi / 2)
    # 12지신상 (짐승 머리 석상)
    for i in range(12):
        xx = -62 + i * 3.4
        P.box(1.1, 0.9, 1.1, "GB_granite", xx, PH, -30)
        f = Fig(1.0, xx, PH + 0.9, -30)
        f.mb.resolution = f.mb.render_resolution = 0.22
        f.lathe([(0, 0.42), (0.5, 0.42), (1.1, 0.36), (1.4, 0.3)], 1.0, 0.85)
        f.ell(0.4, 0.38, 0.42, 0, 1.75, 0.05)
        f.ell(0.18, 0.15, 0.25, 0, 1.68, 0.38)  # 주둥이
        for s2 in (-1, 1):
            f.ell(0.1, 0.2, 0.08, s2 * 0.28, 2.1, 0)  # 귀
        f.finish(P, "GB_stoneLight")
    for i in range(12):
        pine(P, -60 + rr.random() * 110, PH, -30 - rr.random() * 30, 6 + rr.random() * 4, 70 + i, (rr.random() - 0.5) * 0.4)
    for i in range(4):
        pine(P, 22 + rr.random() * 14, PH, -20 + rr.random() * 16, 5 + rr.random() * 2, 90 + i, -0.3)
    P.finish()
    INFO["yonggungsa"] = dict(colTop=h["colTop"], front=h["front"])


# ═════════════════ 낙산사 ═════════════════
def naksansa():
    P = Part("naksansa")
    C, edge = 14, 6
    slab(P, 0, edge - 50, 200, 100, C - 0.3)
    rr = random.Random(21)
    for i in range(40):
        rockm(P, -60 + i * 3.2 + rr.random() * 2, rr.random() * 8, edge + 1 + rr.random() * 4, 3 + rr.random() * 2, 4 + rr.random() * 5, 2.5 + rr.random() * 2, 100 + i, "GB_rock" if i % 4 else "GB_rockDark")
    # 절벽 아래 물가 작은 바위
    rock_row(P, 22, -66, 66, edge + 7, 3, 0, 1.6, 1.4, 1.4, 7, "GB_rockDark", 0.3)
    # 해수관음상 (16m, 바다를 봄) + 앞마당
    P.box(20, 0.15, 16, "GB_paving", -12, C, -14, 0, (3, 2))
    guanyin(P, -12, C, -14, 1.0)
    for sx in (-1, 1):
        stone_lantern(P, -12 + sx * 7, C + 0.15, -7.5, 2.6)
    # 의상대 (절벽 끝 육각정) + 곁 소나무
    hex_pav(P, 2.0, 0.6, 2.6, 2.4, 1.3, 16, C, 2)
    pine(P, 16, C, 2, 7, 3, -0.35)
    pine(P, 21, C, -1, 6, 8, 0.3)
    # 홍련암: 바다 바위 위 작은 법당 (바위 틈 받침 기둥)
    rockm(P, -34, 2, 12, 7, 6, 6, 200, sub_=3)
    rockm(P, -39, 1, 15, 3.5, 3, 3, 201)
    P.box(9.6, 1.2, 6.4, "GB_granite", -34, 5.9, 11)
    temple_hall(P, [2.6, 3.0, 2.6], [2.4, 2.4], 11, 7, 2.8, 3.0, 1.8, "hipgable", x=-34, bracket=0.6)
    # 원통보전 담장 일부 (꽃무늬 돌담)
    tiled_wall(P, (-30, C, -30), (4, C, -30), 2.2, 0.6, "GB_ashlar")
    # 언덕 소나무 숲
    for i in range(10):
        pine(P, -55 + rr.random() * 110, C, -24 - rr.random() * 30, 7 + rr.random() * 4, 120 + i, (rr.random() - 0.5) * 0.4)
    for i in range(5):
        pine(P, 28 + rr.random() * 25, C, -2 - rr.random() * 10, 6 + rr.random() * 3, 140 + i, 0.3)
    P.finish()


# ═════════════════ 신흥사 ═════════════════
def sinheungsa():
    P = Part("sinheungsa")
    P.box(70, 0.1, 80, "GB_paving", 0, 0, 0, 0, (10, 12))
    seated_buddha(P, 0, 0, -20)
    il = iljumun(P, 0, 28, 3.2, False)
    # 극락보전 (오른쪽 뒤, 마당을 봄)
    P.push(-math.pi / 2, 26, 0, -6)
    temple_hall(P, [3.4, 3.8, 3.4], [2.8, 3.0, 2.8], 0, 0, 3.8, 4.2, 2.4, "hipgable", plat=1.0, bracket=1.0)
    P.pop()
    # 뒤 설악 화강암 봉우리 (울산바위 결: 세로로 갈라진 큰 바위)
    for i in range(7):
        rockm(P, -36 + i * 12, 6, -46 - (i % 2) * 6, 7, 14 + (i % 3) * 6, 6, 300 + i, sub_=3, jag=0.28, strata=0.0)
    for i in range(6):
        rockm(P, -30 + i * 12, 3, -40, 5, 6, 4, 320 + i, "GB_rockDark")
    # 양옆 소나무·석등
    for i in range(6):
        pine(P, (-1) ** i * (20 + (i // 2) * 4), 0, 14 - i * 6, 8 + i % 3, 330 + i, 0.2)
    for sx in (-1, 1):
        stone_lantern(P, sx * 6, 0.1, 2, 2.6)
    P.finish()
    INFO["sinheungsa"] = dict(signY=il["signY"])


# ═════════════════ 오죽헌 ═════════════════
def house(P, w, d, h=2.7, typ="hipgable", x=0.0, z=0.0, y=0.0, ry=0.0):
    """TS hanokHouse 와 같은 꼴: 기단 + 창 무늬 벽 + 기둥 + 툇마루 + 지붕"""
    P.push(ry, x, y, z)
    P.box(w + 1.2, 0.55, d + 1.2, "GB_granite", 0, 0, 0, 0, (w / 3, 0.4))
    P.box(w, h, d, "GB_hWall", 0, 0.55, 0, 0, (max(1, round(w / 2.6)), 1))
    n = max(2, round(w / 2.4))
    for i in range(n + 1):
        P.cyl(0.13, 0.12, h, 8, "GB_hWood", -w / 2 + i * w / n, 0.55, d / 2 + 0.05, top=False)
    P.box(w, 0.14, 0.9, "GB_hWood", 0, 0.95, d / 2 + 0.5)
    r = dict(A=w / 2 + 1.25, B=d / 2 + 1.25, L=w / 2 * 0.66, H=2.3 + d * 0.14, type=typ, vg=0.55, lift=0.5, flare=0.3, t=0.28, rw=0.3, rafters=True)
    roof(P, r, (0, eave_y(r, d / 2, 0.55 + h), 0))
    P.pop()


def jars(P, x, z, n, y=0.0):
    rr = random.Random(round(x * 13 + z * 7))
    P.box(math.sqrt(n) * 1.3 + 0.8, 0.45, math.sqrt(n) * 1.3 + 0.8, "GB_granite", x, y, z)
    for i in range(n):
        s = 0.7 + rr.random() * 0.5
        lathe(P, [(0, 0.25 * s), (0.2 * s, 0.4 * s), (0.45 * s, 0.5 * s), (0.7 * s, 0.42 * s), (0.85 * s, 0.32 * s), (0.95 * s, 0.33 * s), (1.0 * s, 0.3 * s), (1.0 * s, 0.01)], x + (i % 3 - 1) * 1.1, y + 0.45, z + (i // 3 - 1) * 1.1, 14, "GB_onggi")


def blossom_tree(P, x, z, h, spread, seed, mat):
    rr = random.Random(seed)
    P.cyl(h * 0.08, h * 0.05, h * 0.5, 8, "GB_bark", x, 0, z)
    for i in range(4):
        a = i / 4 * 2 * math.pi + rr.random()
        P.beam((x, h * 0.42, z), (x + math.cos(a) * spread * 0.55, h * 0.72, z + math.sin(a) * spread * 0.55), h * 0.04, h * 0.04, "GB_bark")
    for i in range(11):
        a, d = rr.random() * 2 * math.pi, rr.random() * spread * 0.7
        s = spread * (0.35 + rr.random() * 0.2)
        rockm(P, x + math.cos(a) * d, h * (0.72 + rr.random() * 0.22), z + math.sin(a) * d, s, s * 0.62, s, seed * 7 + i, mat, sub_=1, jag=0.15, strata=0, flat_bottom=False)


def ojukheon():
    P = Part("ojukheon")
    P.box(60, 0.08, 44, "GB_sand", 0, 0, 0, 0, (8, 6))
    # 오죽헌 (보물): 높은 기단 위 정면 3칸·측면 2칸 팔작
    P.box(13, 1.1, 8, "GB_granite", 0, 0, -6, 0, (4, 0.6))
    P.box(13.2, 0.12, 8.2, "GB_stoneLight", 0, 1.0, -6)
    steps(P, 0, 0, -2, 1.1, 3, 1)
    xs, zs = centered([3.0, 3.0, 3.0]), [-8.6, -6, -3.4]
    for xx in xs:
        for zz in (zs[0], zs[-1]):
            P.box(0.55, 0.12, 0.55, "GB_stoneLight", xx, 1.1, zz)
    top = hall(P, xs, zs, 1.1, 3.0, 0.24, "door", "wall", "window", 0.0)
    P.box(9.0 - 0.6, 3.0, 5.2 - 0.6, "GB_dark", 0, 1.1, -6)
    # 익공 + 창방
    for xx in xs:
        for zz in (zs[0], zs[-1]):
            P.box(0.24, 0.45, 0.9, "GB_bracket", xx, top, zz + (0.25 if zz > -6 else -0.25))
    top += 0.45
    # 툇마루
    P.box(9.4, 0.14, 1.1, "GB_floor", 0, 1.55, -2.8)
    r = dict(A=4.5 + 1.6, B=2.6 + 1.6, L=2.8, H=3.2, type="hipgable", vg=0.55, lift=0.6, flare=0.4, t=0.32, rw=0.34, rafters=True)
    roof(P, r, (0, eave_y(r, 2.6, top), -6))
    # 문성사 (뒤 사당, 맞배) · 사랑채 · 안채
    temple_hall(P, [2.8, 3.0, 2.8], [2.4, 2.4], -16, 0, 3.0, 3.0, 1.6, "gable", x=-14, plat=1.0, bracket=0.6)
    house(P, 12, 5, 2.7, "hipgable", 16, -4, ry=-math.pi / 2)
    # 안채 (ㄱ자): TS hanokL(10, 0, -18, ry 0, 10, 5)
    house(P, 10, 5, 2.7, "hipgable", 10, -18)
    house(P, 7, 5, 2.6, "gable", 10 + 2.5, -18 + 5.6, ry=math.pi / 2)
    jars(P, 20, -16, 9)
    # 꽃담 (돌 + 붉은 벽돌 무늬)
    for a, c in (((-26, 0, -24), (26, 0, -24)), ((-26, 0, -24), (-26, 0, 16)), ((26, 0, -24), (26, 0, 16)), ((-26, 0, 16), (-4, 0, 16)), ((4, 0, 16), (26, 0, 16))):
        tiled_wall(P, a, c, 1.8, 0.5, "GB_flowerWall")
    # 대문 (솟을대문 자리: 담 틈)
    for sx in (-1, 1):
        P.box(0.5, 2.6, 0.6, "GB_hWood", sx * 4, 0, 16)
    # 율곡매 · 배롱나무
    blossom_tree(P, -6, 2, 6, 3.4, 12, "GB_blossom")
    blossom_tree(P, 6, 4, 5, 2.8, 13, "GB_blossom2")
    P.finish()
    INFO["ojukheon"] = dict(top=top)


# ═════════════════ 경포대 · 청간정 (언덕 위 정자) ═════════════════
def pav_hill(name, xw, zw, floor_y, col_h, roof_h, over, ridge=0.62):
    P = Part(name)
    xs, zs = centered(xw), centered(zw)
    W, D = xs[-1], zs[-1]
    rect_pav(P, xw, zw, floor_y, col_h, roof_h, over, ridge)
    steps(P, 0, -0.2, D + 1.2, floor_y, 2.6, 1)
    for i in range(5):
        a = i / 5 * 2 * math.pi + 0.4
        pine(P, math.cos(a) * (W + 5), 0, math.sin(a) * (D + 5) - (0 if math.sin(a) > 0 else 2), 7 + i, i, (1 if i % 2 else -1) * 0.25)
    # 둘레 자연석
    rr = random.Random(len(name))
    for i in range(10):
        a = i / 10 * 2 * math.pi + rr.random() * 0.4
        rockm(P, math.cos(a) * (W + 2.6), 0, math.sin(a) * (D + 2.6), 0.7 + rr.random() * 0.5, 0.45, 0.6, 600 + i)
    P.finish()


def gyeongpodae():
    pav_hill("gyeongpodae", [2.5, 2.5, 2.7, 2.7, 2.5, 2.5], [2.4] * 5, 1.5, 3.3, 4.6, 1.8, 0.7)


def cheonggan():
    pav_hill("cheonggan-jeong", [2.6, 2.9, 2.6], [2.4, 2.4], 2.3, 2.9, 3.4, 1.5)


# ═════════════════ 하조대 · 영금정 (바다 바위 위 육각정) ═════════════════
def sea_pav(name, R, H, islet=False, bridge=False):
    P = Part(name)
    rr = random.Random(len(name) * 7)
    for i in range(9):
        a = i / 9 * 2 * math.pi
        rockm(P, math.cos(a) * 6, H * 0.45, math.sin(a) * 6, 5 + rr.random() * 2, H * 0.6, 5 + rr.random() * 2, 400 + i, sub_=3)
    rockm(P, 0, H * 0.5, 0, 8, H * 0.55, 8, 410, sub_=3)
    # 물가 젖은 바위
    for i in range(12):
        a = i / 12 * 2 * math.pi + rr.random() * 0.3
        rockm(P, math.cos(a) * 11, 0.3, math.sin(a) * 11, 1.8 + rr.random(), 1.2, 1.6, 440 + i, "GB_rockDark")
    hex_pav(P, R, 0.8, 2.6, 2.4, 1.3, 0, H, 0)
    if islet:
        rockm(P, 26, 3, 12, 8, 8, 6, 420, sub_=3)
        rockm(P, 31, 1, 15, 4, 4, 4, 421)
        pine(P, 26, 9.5, 12, 7, 2, 0.3)
        pine(P, 23, 8.5, 10, 5, 5, -0.3)
    # 뭍 (뒤)
    slab(P, 0, -50, 200, 60, H - 1)
    if bridge:
        P.box(2.8, 0.45, 14, "GB_white", 0, H - 0.7, -14)
        for sx in (-1, 1):
            z = -21.0
            while z <= -7:
                P.box(0.22, 1.0, 0.22, "GB_white", sx * 1.3, H - 0.25, z)
                z += 1.4
            tube(P, [(sx * 1.3, H + 0.8, -21), (sx * 1.3, H + 0.8, -7)], 0.11, "GB_white", 8)
            tube(P, [(sx * 1.3, H + 0.3, -21), (sx * 1.3, H + 0.3, -7)], 0.07, "GB_white", 6)
        for z in (-17.5, -10.5):
            P.box(1.4, H - 0.7, 1.4, "GB_white", 0, 0, z)
    for i in range(26):
        rockm(P, -70 + i * 5.5 + rr.random() * 2, 1, -19 + rr.random() * 2, 3, 3 + rr.random() * 3, 2.5, 430 + i)
    for i in range(8):
        pine(P, -60 + i * 15 + rr.random() * 5, H - 1, -26 - rr.random() * 12, 6 + rr.random() * 3, 460 + i, (rr.random() - 0.5) * 0.5)
    P.finish()


def hajodae():
    sea_pav("hajodae", 1.9, 9, islet=True)


def yeonggeumjeong():
    sea_pav("yeonggeumjeong", 2.2, 6, bridge=True)


# ═════════════════ 부산타워 (용두산공원) ═════════════════
def busan_tower():
    P = Part("busan-tower")
    P.box(54, 0.12, 50, "GB_paving", 0, 0, 0, 0, (8, 7))
    tz = -4
    # 아래 건물 (매표·전시층): 유리 원통 + 테
    P.cyl(9.5, 9, 7, 40, "GB_btGlass", 0, 0, tz, uvu=1)
    P.cyl(10, 10, 0.6, 40, "GB_steelWhite", 0, 7.0, tz)
    P.cyl(9.6, 9.6, 0.4, 40, "GB_steelWhite", 0, 3.4, tz, top=False)
    # 몸통 (밤엔 색이 바뀜 — three 쪽 GB_btShaft)
    P.cyl(3.4, 2.8, 92, 20, "GB_btShaft", 0, 7, tz)
    # 바깥 격자: 등대·다보탑 모양 대각 격자 (두 방향으로 감김)
    for i in range(12):
        a = i / 12 * 2 * math.pi
        for sgn in (1, -1):
            pts = []
            for k in range(13):
                t = k / 12
                y = 7.6 + t * 84.4
                r = 5.2 - t * 1.2
                aa = a + sgn * t * 0.9
                pts.append((math.cos(aa) * r, y, tz + math.sin(aa) * r))
            for k in range(12):
                P.beam(pts[k], pts[k + 1], 0.24, 0.24, "GB_steelWhite")
    y = 14.0
    while y < 92:
        r = 5.2 - (y - 7.6) / 84.4 * 1.2
        torus(P, r, 0.16, "GB_steelWhite", (0, y, tz), "y", 32, 5)
        y += 7
    # 전망대: 받침 깔때기 + 두 층 유리 + 테
    P.cyl(5.5, 7.2, 3, 32, "GB_steelWhite", 0, 90, tz)
    P.cyl(7.6, 7.6, 8, 40, "GB_btGlass", 0, 93, tz)
    P.cyl(7.9, 7.9, 0.35, 40, "GB_steelWhite", 0, 96.8, tz, top=False)
    P.cyl(8.4, 8.4, 0.6, 40, "GB_steelWhite", 0, 101, tz)
    # 꼭대기: 다보탑 상륜을 닮은 팔각 지붕 + 고리 + 첨탑
    P.cyl(7.0, 1.6, 4.5, 8, "GB_metalGray", 0, 101.6, tz, phase=math.pi / 8)
    for i in range(4):
        P.cyl(1.4 - i * 0.2, 1.4 - i * 0.2, 0.5, 16, "GB_steelWhite", 0, 106.35 + i * 1.1, tz)
        P.cyl(0.55, 0.55, 0.6, 10, "GB_metalGray", 0, 106.85 + i * 1.1, tz, top=False)
    P.cyl(0.35, 0.12, 9, 8, "GB_steelWhite", 0, 110.5, tz)
    # 꽃시계 받침 (시계판·바늘은 three 쪽)
    P.box(9.6, 0.8, 4, "GB_granite", 15, 0, 11.5)
    # 팔각정 (용두산 팔각정 자리: 육각 정자)
    hex_pav(P, 3.2, 1.0, 3.4, 3.4, 1.6, -17, 0, -16)
    # 이순신 장군 동상 (받침 + 칼 짚은 입상)
    P.box(3.4, 5, 3.4, "GB_granite", -16, 0, 12)
    P.box(3.8, 0.3, 3.8, "GB_stoneLight", -16, 4.9, 12)
    f = Fig(3.0, -16, 5.2, 12)
    f.mb.resolution = 0.2
    f.mb.render_resolution = 0.2
    f.lathe([(0, 0.36), (0.6, 0.34), (1.0, 0.27), (1.35, 0.3), (1.5, 0.22), (1.58, 0.1)], 1.0, 0.75)
    f.ell(0.13, 0.15, 0.14, 0, 1.68, 0)
    f.ell(0.15, 0.08, 0.16, 0, 1.82, 0)  # 투구
    for sx in (-1, 1):
        f.seg((sx * 0.28, 1.4, 0), (sx * 0.24, 1.05, 0.12), 0.08, 0.07)
        f.seg((sx * 0.24, 1.05, 0.12), (sx * 0.05, 0.95, 0.24), 0.07, 0.06)
    f.box(0.05, 1.0, 0.03, 0, 0.5, 0.3)  # 칼
    f.finish(P, "GB_bronzeG")
    for i in range(6):
        tree(P, -24 + (i % 3) * 22, 0, -22 if i < 3 else 22, 9, 30 + i)
    P.finish()


# ═════════════════ 영화의전당 ═════════════════
def cinema():
    P = Part("busan-cinema-center")
    P.box(200, 0.12, 160, "GB_paving", 0, 0, 0, 0, (14, 12))
    # 시네마운틴 (왼쪽 높은 상영관) · 비프힐 (뒤 낮은 건물)
    P.box(48, 60, 40, "GB_cineDark", -62, 0, -38, 0, (6, 8))
    P.box(40, 8, 34, "GB_steelWhite", -62, 60, -40, 0.06)
    P.box(80, 16, 34, "GB_conc", 18, 0, -52, 0, (8, 2))
    for k in range(4):  # 비프힐 가로 창 띠
        P.box(80.2, 1.4, 34.2, "GB_glassDark", 18, 2.5 + k * 3.4, -52)
    P.box(46, 1.4, 40, "GB_steelWhite", 30, 22, -50)
    for x, z in ((14, -40), (46, -40), (14, -62), (46, -62)):
        P.cyl(0.4, 0.4, 6, 10, "GB_steelWhite", x, 16, z)
    # 빅루프: 휘어진 넓은 판 (오른쪽 끝이 들림) — 위는 은빛 판, 가장자리 두꺼운 테
    RX, RZ, RY, CZ = 82, 31, 36, 6

    def lift(x, z):
        return RY + 6 * (x / RX) + 2.4 * ((z - CZ) / RZ) ** 2

    def at(u, v, dy=0.0):
        x, z = u * RX, CZ + v * RZ
        k = 1 - 0.25 * max(0, x / RX) * abs(v)
        return (x, lift(x, z) + dy, CZ + (z - CZ) * k)

    NU, NV = 48, 20
    P.grid(NU, NV, lambda i, j: at(i / NU * 2 - 1, j / NV * 2 - 1, 1.5), lambda i, j: (i / NU * RX / 6, j / NV * RZ / 6), "GB_alu", lambda n, p: n[1] > 0)
    for side in (-1, 1):
        P.grid(NU, 1, lambda i, j, side=side: at(i / NU * 2 - 1, side, 1.5 - j * 3.0), lambda i, j: (i / NU * 20, j), "GB_steelWhite", lambda n, p, side=side: n[2] * side > 0)
        P.grid(NV, 1, lambda i, j, side=side: at(side, i / NV * 2 - 1, 1.5 - j * 3.0), lambda i, j: (i / NV * 8, j), "GB_steelWhite", lambda n, p, side=side: n[0] * side > 0)
    # 지붕 밑 구조 보 (LED 천장 위로 보이는 결)
    for i in range(1, 12):
        u = i / 12 * 2 - 1
        P.beam(at(u, -0.95, -1.3), at(u, 0.95, -1.3), 0.5, 0.5, "GB_steelWhite")
    # 더블콘 (아래·위가 넓고 가운데가 잘록한 유리 기둥) + 테
    DX = 8
    prof = [(0, 13), (4.5, 10.0), (9, 7.5), (13, 5.8), (17, 5), (21.5, 5.9), (26, 7.8), (30.5, 10.6), (RY - 1.5, 14)]
    lathe(P, prof, DX, 0, CZ, 40, "GB_cineCone", top=False)
    for yy, rr in prof[1:-1]:
        torus(P, rr + 0.05, 0.12, "GB_steelWhite", (DX, yy, CZ), "y", 40, 4)
    # 야외극장: 큰 화면 + 계단 좌석
    P.box(30, 14, 1.2, "GB_screen", -36, 4, -16, 0.25)
    P.box(31, 0.6, 1.6, "GB_steelWhite", -36, 18, -16, 0.25)
    for i in range(6):
        P.box(34 - i * 0.5, 0.45 * (i + 1), 2.2, "GB_conc", -26 + i * 0.8, 0, -6 + i * 2.6, 0.25)
    for x, z, sd in ((70, 60, 1), (-80, 60, 2), (86, -10, 3), (90, 30, 4)):
        tree(P, x, 0, z, 9, sd)
    P.finish()


# ═════════════════ 오륙도 스카이워크 ═════════════════
def sea_land(P, H, edge, seed):
    slab(P, 0, edge - 100, 400, 200, H - 0.3)
    rr = random.Random(seed)
    for i in range(60):
        rockm(P, -130 + i * 4.4 + rr.random() * 2, H * 0.4, edge + 0.5 + rr.random() * 2.5, 2.6 + rr.random() * 2, H * (0.45 + rr.random() * 0.25), 2.2 + rr.random() * 1.5, 700 + i, "GB_rock" if i % 3 else "GB_rockDark")


def lighthouse(P, x, y, z, h, r, body="GB_white"):
    P.cyl(r, r * 0.75, h, 20, body, x, y, z)
    P.cyl(r * 1.25, r * 1.25, 0.3, 20, "GB_metalGray", x, y + h, z)
    for k in range(10):
        a = k / 10 * 2 * math.pi
        P.box(0.06, 0.7, 0.06, "GB_metalGray", x + math.cos(a) * r * 1.2, y + h + 0.3, z + math.sin(a) * r * 1.2)
    torus(P, r * 1.2, 0.04, "GB_metalGray", (x, y + h + 1.0, z), "y", 20, 4)
    P.cyl(r * 0.6, r * 0.6, r * 0.9, 14, "GB_lamp", x, y + h + 0.3, z)
    P.cyl(r * 0.8, 0.05, r * 0.7, 14, "GB_red", x, y + h + 0.3 + r * 0.9, z)
    return y + h + r * 2


def oryukdo():
    P = Part("oryukdo-skywalk")
    H = 26
    sea_land(P, H, -10, 21)
    # U자 스카이워크 (끝 15m가 바다 위로): 강철 바닥틀 + 유리 바닥 + 유리 난간 + 위 손잡이
    pts = [(-math.cos(i / 16 * math.pi) * 5, H, -10 + math.sin(i / 16 * math.pi) * 13) for i in range(17)]
    for i in range(16):
        a, c = pts[i], pts[i + 1]
        P.beam(a, c, 2.6, 0.25, "GB_steelWhite")
        P.beam((a[0], H + 0.26, a[2]), (c[0], H + 0.26, c[2]), 1.8, 0.04, "GB_railGlass")
        # 바깥·안 난간 (유리판 + 손잡이)
        for off in (-1.25, 1.25):
            d = norm((c[0] - a[0], 0, c[2] - a[2]))
            nx, nz = -d[2] * off, d[0] * off
            a2, c2 = (a[0] + nx, H + 0.25, a[2] + nz), (c[0] + nx, H + 0.25, c[2] + nz)
            P.beam((a2[0], H + 0.8, a2[2]), (c2[0], H + 0.8, c2[2]), 0.04, 1.1, "GB_railGlass")
            P.beam((a2[0], H + 1.38, a2[2]), (c2[0], H + 1.38, c2[2]), 0.1, 0.1, "GB_steelWhite")
            P.box(0.1, 1.15, 0.1, "GB_steelWhite", a2[0], H + 0.25, a2[2])
        # 아래 받침보 (절벽에서 내민 캔틸레버)
        P.beam((a[0] * 0.9, H - 1.2, -10 + (a[2] + 10) * 0.6), (a[0], H - 0.15, a[2]), 0.3, 0.3, "GB_steelWhite")
    # 오륙도 (방패섬·솔섬·수리섬·송곳섬·굴섬·등대섬)
    isl = [(-26, 14, 4, 6), (-16, 20, 3, 8), (-6, 26, 3.5, 6), (4, 30, 2, 9), (14, 33, 4.5, 7), (26, 36, 5, 7)]
    for i, (x, z, r, h) in enumerate(isl):
        rockm(P, x, h * 0.4, z, r, h, r * 0.9, 200 + i, sub_=3, jag=0.24)
        rockm(P, x + r * 0.7, 0.4, z + r * 0.4, r * 0.45, 1.0, r * 0.4, 230 + i, "GB_rockDark")
    pine(P, -16, 20 + 0.4 * 8 - 0.4, 20, 4, 2, 0.2)  # 솔섬 소나무
    pine(P, -17, 7.6, 19, 3.2, 5, -0.3)
    lighthouse(P, 26, 5.8, 36, 5, 0.9)
    P.box(3.0, 0.4, 3.0, "GB_conc", 26, 5.6, 36)
    # 위 전망 광장
    P.box(30, 0.3, 14, "GB_paving", 0, H, -20, 0, (4, 2))
    for sx in (-1, 1):
        P.box(0.4, 1.0, 14, "GB_stoneLight", sx * 15, H, -20)
    for i in range(6):
        pine(P, -30 + i * 12, H - 0.3, -34 - (i % 2) * 6, 6 + i % 3, 250 + i, 0.2)
    P.finish()


# ═════════════════ 송도 해상케이블카 ═════════════════
def truss_leg(P, a, c, w, mat):
    """사각 트러스 다리 (a → c, 굵기 w)"""
    corners = [(-1, -1), (1, -1), (1, 1), (-1, 1)]
    n = max(3, int(math.dist(a, c) / 4))
    for sx, sz in corners:
        P.beam((a[0] + sx * w, a[1], a[2] + sz * w), (c[0] + sx * w * 0.6, c[1], c[2] + sz * w * 0.6), 0.28, 0.28, mat)
    for k in range(n):
        t0, t1 = k / n, (k + 1) / n
        p0 = [a[j] + (c[j] - a[j]) * t0 for j in range(3)]
        p1 = [a[j] + (c[j] - a[j]) * t1 for j in range(3)]
        w0, w1 = w * (1 - 0.4 * t0), w * (1 - 0.4 * t1)
        for i in range(4):
            s0, s1 = corners[i], corners[(i + 1) % 4]
            P.beam((p0[0] + s0[0] * w0, p0[1], p0[2] + s0[1] * w0), (p1[0] + s1[0] * w1, p1[1], p1[2] + s1[1] * w1), 0.14, 0.14, mat)
            P.beam((p0[0] + s0[0] * w0, p0[1], p0[2] + s0[1] * w0), (p0[0] + s1[0] * w0, p0[1], p0[2] + s1[1] * w0), 0.14, 0.14, mat)


def songdo():
    P = Part("songdo-cablecar")
    P.box(400, 0.6, 30, "GB_sand", 0, 0, -30, 0, (40, 3))
    P.box(400, 0.8, 8, "GB_conc", 0, 0, -49, 0, (40, 1))
    # 양 끝 정거장 (왼쪽 송림 · 오른쪽 암남공원 언덕): 유리 몸 + 흰 지붕 + 줄 받는 입
    for x, y, z in ((-80, 0, -30), (78, 30, 10)):
        P.box(14, 10, 12, "GB_sdGlass", x, y, z, 0, (1, 1))
        P.box(15, 0.8, 13, "GB_steelWhite", x, y + 10, z)
        P.box(5, 4, 6, "GB_steelWhite", x + (6 if x < 0 else -6), y + 6, z + (30 if x < 0 else -10) * 0)
    slab(P, 100, 10, 60, 60, 30)
    for i in range(14):
        rockm(P, 71 + (i % 2), 15, -18 + i * 4.2, 2.5, 15, 2.6, 800 + i)
    for i in range(6):
        pine(P, 88 + (i % 3) * 9, 30, -10 + (i // 3) * 30, 7 + i % 2 * 2, 810 + i, 0.2)
    # 주탑 (바다 위): A자 트러스 다리 둘 + 위 가로대
    for x, h in ((-20, 60), (40, 70)):
        P.box(8, 2.5, 14, "GB_conc", x, -1, 0)
        for sz in (-1, 1):
            truss_leg(P, (x, 1.5, sz * 4.5), (x, h, sz * 1.5), 1.1, "GB_orange")
        P.box(2.4, 1.8, 10, "GB_orange", x, h, 0)
        for sz in (-1.6, 1.6):
            P.cyl(0.6, 0.6, 0.5, 12, "GB_metalGray", x, h + 1.8, sz)
    # 줄 (정거장 → 주탑 → 정거장)
    path = [(-80, 9, 0), (-20, 60, 0), (40, 70, 0), (78, 39, 10)]
    for sz in (-1.6, 1.6):
        for i in range(3):
            a, c = path[i], path[i + 1]
            pts = []
            for k in range(13):
                t = k / 12
                sag = math.sin(t * math.pi) * math.dist(a, c) * 0.025
                pts.append((a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t - sag, a[2] + sz + (c[2] - a[2]) * t))
            tube(P, pts, 0.08, "GB_metalGray", 5)
    # 구름산책로 (바다 위 굽은 데크): 데크 + 기둥 + 난간
    cp = [(-40 + i / 20 * 70, 6, -14 + math.sin(i / 20 * math.pi) * 40) for i in range(21)]
    for i in range(20):
        a, c = cp[i], cp[i + 1]
        P.beam(a, c, 3, 0.4, "GB_conc")
        P.cyl(0.35, 0.35, 6, 8, "GB_conc", a[0], 0, a[2])
        d = norm((c[0] - a[0], 0, c[2] - a[2]))
        for off in (-1.45, 1.45):
            nx, nz = -d[2] * off, d[0] * off
            P.beam((a[0] + nx, 7.15, a[2] + nz), (c[0] + nx, 7.15, c[2] + nz), 0.08, 0.08, "GB_steelWhite")
            P.beam((a[0] + nx, 6.6, a[2] + nz), (c[0] + nx, 6.6, c[2] + nz), 0.05, 0.9, "GB_railGlass")
            P.box(0.08, 1.0, 0.08, "GB_steelWhite", a[0] + nx, 6.2, a[2] + nz)
    P.finish()


# ═════════════════ 정동진역 ═════════════════
def jeongdongjin():
    P = Part("jeongdongjin-station")
    P.box(400, 0.6, 26, "GB_sand", 0, 0, 0, 0, (40, 3))
    P.box(400, 1.0, 40, "GB_grass", 0, 0, -32, 0, (40, 4))
    # 선로: 자갈 + 침목 + 레일 (레일은 I 단면)
    P.box(400, 0.3, 4, "GB_sand2", 0, 1.0, -14, 0, (80, 1))
    x = -190.0
    while x < 190:
        P.box(0.25, 0.12, 2.6, "GB_sleeper", x, 1.25, -14)
        x += 1.2
    for sz in (-0.72, 0.72):
        P.box(400, 0.06, 0.16, "GB_rail", 0, 1.37, -14 + sz)
        P.box(400, 0.1, 0.06, "GB_rail", 0, 1.43, -14 + sz)
        P.box(400, 0.05, 0.1, "GB_steel", 0, 1.53, -14 + sz)
    # 역사: 흰 벽(창 무늬) + 아래 파란 띠 + 붉은 우진각 지붕
    sx0, sz0 = -20, -24
    P.box(30, 3.8, 8.5, "GB_jdWall", sx0, 1.0, sz0, 0, (7, 1))
    P.box(30.1, 0.9, 8.6, "GB_jdBlue", sx0, 1.0, sz0)
    P.box(4.5, 2.6, 0.3, "GB_glassDark", sx0 - 3, 1.0, sz0 - 4.3)
    P.box(6, 0.2, 2.2, "GB_steelWhite", sx0 - 3, 3.9, sz0 - 5.2)  # 출입구 차양
    r = dict(A=16.2, B=5.3, L=16.2 * 0.72, H=2.0, type="hip", vg=0.4, lift=0.2, flare=0.2, t=0.25, rw=0.3, tile="GB_redRoof")
    roof(P, r, (sx0, 4.8, sz0))
    P.box(32.6, 0.25, 10.8, "GB_stoneLight", sx0, 4.7, sz0)
    P.box(3.4, 2.2, 3, "GB_jdWall", sx0 + 8, 4.8, sz0 + 1)
    r2 = dict(A=1.9, B=1.7, L=1.0, H=0.8, type="hip", vg=0.4, t=0.2, rw=0.2, tile="GB_redRoof")
    roof(P, r2, (sx0 + 8, 7.0, sz0 + 1))
    for fx in (-9, -6):
        P.cyl(0.09, 0.07, 9, 8, "GB_steel", sx0 + fx, 1.0, sz0 - 7.5)
    P.box(40, 0.3, 14, "GB_conc", sx0, 1.0, sz0 - 13, 0, (6, 2))
    # 승강장 + 기둥 + 지붕
    P.box(60, 0.5, 3.2, "GB_conc", sx0 + 10, 1.0, -17.2, 0, (8, 1))
    P.box(60, 0.05, 0.3, "GB_red", sx0 + 10, 1.5, -15.75)  # 노란·붉은 안전선 자리
    xx = -14
    while xx <= 34:
        P.cyl(0.1, 0.1, 2.6, 8, "GB_metalGray", sx0 + xx, 1.5, -17.6)
        xx += 6
    P.box(50, 0.15, 2.2, "GB_metalGray", sx0 + 10, 4.1, -17.4)
    # 모래시계 공원: 받침 + 둥근 테 (유리 원판·모래는 three 쪽)
    sx = 30
    P.box(10, 1, 4, "GB_granite", sx, 0.6, 4)
    torus(P, 4.2, 0.45, "GB_steel", (sx, 5.8, 4), "x", 48, 10)
    for k in (-1, 1):
        P.beam((sx, 1.6, 4 + k * 1.5), (sx, 5.8 - 4.2 * 0.92, 4 + k * 1.5), 0.3, 0.3, "GB_steel")
    for i in range(8):
        pine(P, -60 + i * 15, 1.0, -40 - (i % 2) * 5, 7 + i % 3, 900 + i, 0.3)
    P.finish()


ALL = [busan_tower, cinema, oryukdo, songdo, jeongdongjin, beomeosa, yonggungsa, naksansa, sinheungsa, ojukheon, gyeongpodae, cheonggan, hajodae, yeonggeumjeong]
VIEWS = {
    "beomeosa": ((-45, 35, 60), (0, 5, -10)),
    "yonggungsa": ((-60, 45, 70), (0, 6, -12)),
    "naksansa": ((-50, 45, 70), (-8, 12, -8)),
    "sinheungsa": ((-45, 35, 65), (0, 8, -12)),
    "ojukheon": ((-35, 30, 45), (0, 2, -6)),
    "gyeongpodae": ((-22, 14, 28), (0, 4, 0)),
    "cheonggan-jeong": ((-16, 11, 20), (0, 4, 0)),
    "hajodae": ((-35, 25, 40), (6, 8, 2)),
    "yeonggeumjeong": ((-30, 22, 32), (0, 6, -6)),
    "busan-tower": ((-60, 70, 90), (0, 50, -4)),
    "busan-cinema-center": ((-120, 90, 160), (0, 20, -10)),
    "oryukdo-skywalk": ((-50, 45, 70), (0, 12, 10)),
    "songdo-cablecar": ((-60, 70, 150), (10, 25, 0)),
    "jeongdongjin-station": ((-40, 25, 50), (0, 3, -14)),
}
NODE = {"busan_tower": "busan-tower", "cinema": "busan-cinema-center", "oryukdo": "oryukdo-skywalk", "songdo": "songdo-cablecar", "jeongdongjin": "jeongdongjin-station", "cheonggan": "cheonggan-jeong"}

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
                preview(ob.name, f"/tmp/prev/{ob.name}.png", eye, tgt)
    else:
        export_nodes(OUT, [NODE.get(fn.__name__, fn.__name__) for fn in ALL if not only or fn.__name__ in only])
    print("INFO " + json.dumps(INFO, default=lambda o: round(o, 3)))
