"""
제주 랜드마크를 블렌더로 (scripts/blender/landmarks_jeju.py → public/models/lm/<id>.glb, 장소 하나 = 파일 하나)

성읍민속마을(초가·돌담·정낭·돌하르방) · 관덕정 · 용두암 · 이호테우 말등대 · 대포 주상절리 · 천지연폭포 · 정방폭포 ·
새연교 · 천제연 선임교 · 성산일출봉(줄인 모형) · 섭지코지 · 용머리해안·하멜상선 · 오설록 티뮤지엄 · 방주교회 ·
신창 풍차해안 · 쇠소깍 · 한라산 백록담(줄인 모형) · 동문시장
좌표 규칙은 hanok_kit.py와 같음 (three 좌표 x=동, y=위, z=남으로 짓고 Blender로 옮겨 내보냄), 재질 GB_<이름>은
three.js 쪽 landmarkGlb.ts(lmMaterials의 제주 묶음)가 바꿔 씀. 원점 = 장소 핀, 모형의 바다 쪽은 각 함수 주석.
모양은 관광공사 소개·공개 사진 설명으로 잡은 대략의 비례 (실측 도면 아님).
실행: python3 scripts/blender/landmarks_jeju.py [-- 함수이름…] [--preview]
"""
import json
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from l4_kit import *  # noqa: F401,F403,E402
from l4_kit import (Part, bevel_box, bevel_prism, extrude_outline, arch_loop, lathe_ring, disc, ring_band, dome, reg,  # noqa: E402
                    lite_tree, wall_prism, sub, add, mul, norm, dot)
from modern_kit import lathe, ellipsoid, torus, tube, export_nodes, preview  # noqa: E402
from palace_kit import big_tree  # noqa: E402
from hanok_kit import roof, hall, eave_y, centered, balustrade, pine, steps, gyeja, rect_pts, bays  # noqa: E402
from busan_gangwon import rockm, rock_row  # noqa: E402

import bpy  # noqa: E402
import bmesh  # noqa: E402
from mathutils import Vector, noise  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "..", "public", "models", "lm")
INFO = {}

reg({
    "GB_basalt": (0.21, 0.21, 0.22),  # 현무암 (구멍 숭숭, 무늬)
    "GB_basaltL": (0.36, 0.35, 0.34),  # 밝은 현무암 (돌하르방·바닷가 바위)
    "GB_thatch": (0.7, 0.6, 0.42),  # 새(띠) 지붕
    "GB_rope": (0.46, 0.37, 0.24),  # 집줄
    "GB_jjWood": (0.5, 0.36, 0.24),  # 초가 앞 널벽
    "GB_tuff": (0.62, 0.5, 0.36),  # 응회암 (성산·용머리 층)
    "GB_tuff2": (0.5, 0.39, 0.28),
    "GB_tea": (0.24, 0.47, 0.2),  # 녹차밭
    "GB_horseRed": (0.82, 0.16, 0.14),
    "GB_horseWhite": (0.96, 0.96, 0.95),
    "GB_fall": (0.93, 0.97, 1.0),  # 폭포 물줄기 (three: 반투명)
    "GB_sea": (0.15, 0.45, 0.55),  # 바다 (three: 물 재질)
    "GB_sea2": (0.35, 0.75, 0.72),  # 얕은 옥빛 물 (쇠소깍·함덕)
    "GB_arkRoof": (0.55, 0.58, 0.6),  # 방주교회 금속 지붕 (무늬)
    "GB_arkWood": (0.45, 0.33, 0.24),  # 방주교회 나무 벽
    "GB_osConc": (0.83, 0.81, 0.77),  # 오설록 노출 콘크리트
    "GB_shipHull": (0.36, 0.22, 0.13),  # 하멜상선 선체
    "GB_sail": (0.92, 0.9, 0.84),
    "GB_turbine": (0.95, 0.96, 0.96),
    "GB_marketRoof": (0.72, 0.78, 0.82),  # 동문시장 아케이드 지붕 (반투명 판)
    # 3·4차와 같은 이름 (three 쪽 lmMaterials 에 이미 있음)
    "GB_ymDoor": (0.35, 0.23, 0.16), "GB_ymWood": (0.54, 0.42, 0.29), "GB_camellia": (0.12, 0.35, 0.2), "GB_nrWhite": (0.93, 0.94, 0.93),
})


# ─────────────────────────── 제주 공용 도구 ───────────────────────────
def thatch_roof(P, cx, y, cz, W, D, H, ry=0.0, ropes=True):
    """제주 초가 지붕: 낮고 둥근 새 지붕 (긴 쪽 x) + 바둑판으로 얽어맨 집줄. W·D = 처마 끝 너비·깊이"""
    P.push(ry, cx, y, cz)
    S, Vn = 16, 10
    hw, hd = W / 2, D / 2

    def h(u, v):
        return H * max(0.0, 1 - abs(v) ** 2.2) ** 0.55 * max(0.0, 1 - abs(u) ** 7) ** 0.45

    def pt(i, j):
        u, v = -1 + 2 * i / S, -1 + 2 * j / Vn
        return (u * hw, h(u, v), v * hd)

    P.grid(S, Vn, pt, lambda i, j: (i / S * W / 2, j / Vn * D / 2), "GB_thatch", lambda n, p: n[1] > -0.05)
    P.face([(-hw, 0, -hd), (hw, 0, -hd), (hw, 0, hd), (-hw, 0, hd)], "GB_jjWood")  # 처마 밑면
    if ropes:
        for k in range(1, 9):  # 앞뒤로 넘어가는 줄
            u = -0.92 + 1.84 * k / 9
            prev = None
            for j in range(Vn + 1):
                v = -1 + 2 * j / Vn
                p = (u * hw, h(u, v) + 0.04, v * hd)
                if prev:
                    P.beam(prev, p, 0.07, 0.05, "GB_rope")
                prev = p
        for k in range(1, 5):  # 길게 도는 줄
            v = -0.85 + 1.7 * k / 5
            prev = None
            for i in range(S + 1):
                u = -1 + 2 * i / S
                p = (u * hw, h(u, v) + 0.05, v * hd)
                if prev:
                    P.beam(prev, p, 0.07, 0.05, "GB_rope")
                prev = p
    P.pop()


def chogajip(P, x, z, w, d, ry=0.0, wall_h=2.0, front_wood=True):
    """제주 초가 한 채: 현무암 돌벽(옆·뒤) + 앞 널벽·문 + 낮은 초가 지붕. 앞 = +z"""
    P.push(ry, x, 0, z)
    P.box(w + 0.6, 0.3, d + 0.6, "GB_basaltL", 0, 0, 0, 0, (w / 2, 0.3))  # 댓돌 기단
    hw, hd = w / 2, d / 2
    t = 0.55
    P.box(w, wall_h, t, "GB_basalt", 0, 0.3, -hd + t / 2, 0, (w / 1.5, wall_h / 1.5))  # 뒷벽
    for sx in (-1, 1):
        P.box(t, wall_h, d, "GB_basalt", sx * (hw - t / 2), 0.3, 0, 0, (d / 1.5, wall_h / 1.5))
    if front_wood:
        P.box(w - 2 * t, wall_h, 0.12, "GB_jjWood", 0, 0.3, hd - 0.4, 0, (w / 1.2, 1))
        n = max(2, int(w // 2.4))
        for i in range(n):
            xx = -hw + t + (i + 0.5) * (w - 2 * t) / n
            P.box(1.0, 1.6, 0.06, "GB_ymDoor", xx, 0.35, hd - 0.33)  # 판문
            P.box(0.12, wall_h, 0.16, "GB_wood", xx - (w - 2 * t) / n / 2, 0.3, hd - 0.36)
        P.box(w, 0.2, 0.3, "GB_wood", 0, 0.3 + wall_h - 0.2, hd - 0.4)
    else:
        P.box(w, wall_h, t, "GB_basalt", 0, 0.3, hd - t / 2, 0, (w / 1.5, wall_h / 1.5))
    P.box(w - 2 * t, 0.05, d - 2 * t, "GB_dark", 0, 0.32, 0)
    thatch_roof(P, 0, 0.3 + wall_h, 0, w + 1.0, d + 1.4, 1.5 + d * 0.08)
    P.pop()


def batdam(P, pts, h=1.4, t=0.6, gap=None, seed=1):
    """돌담 (현무암 막쌓기): 점들을 잇는 낮은 벽 + 윗돌 울퉁불퉁. gap = 비울 구간 번호(올레 입구)"""
    rr = random.Random(seed)
    for i in range(len(pts) - 1):
        if gap is not None and i in gap:
            continue
        a, b = pts[i], pts[i + 1]
        ln = math.hypot(b[0] - a[0], b[1] - a[1])
        ang = math.atan2(b[1] - a[1], b[0] - a[0])
        P.box(ln, h * (0.92 + rr.random() * 0.1), t, "GB_basalt", (a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, -ang, (ln / 1.2, h / 1.2))
        k = max(1, int(ln / 1.1))
        for j in range(k):  # 윗단 돌덩이
            tt = (j + 0.5) / k
            P.box(0.7 + rr.random() * 0.4, 0.28 + rr.random() * 0.15, t * 0.9, "GB_basalt", a[0] + (b[0] - a[0]) * tt, h * 0.95, a[1] + (b[1] - a[1]) * tt,
                  -ang + (rr.random() - 0.5) * 0.25, (0.5, 0.3))


def jeongnang(P, x, z, w=3.2, ry=0.0):
    """정낭: 올레 입구 양쪽 정주석(구멍 셋) + 가로 나무 셋"""
    P.push(ry, x, 0, z)
    for sx in (-1, 1):
        P.box(0.45, 1.3, 0.4, "GB_basaltL", sx * w / 2, 0, 0, 0, (0.4, 1))
    for yy in (0.45, 0.75, 1.05):
        P.beam((-w / 2 - 0.2, yy, 0), (w / 2 + 0.2, yy, 0), 0.12, 0.12, "GB_hWood")
    P.pop()


def dolhareubang(P, x, y, z, k=1.0, ry=0.0):
    """돌하르방 (키 약 1.8m × k): 둥근 몸, 배 위 두 손(한쪽 높게), 툭 튀어나온 눈, 큰 코, 벙거지 모자. 앞 = +z"""
    P.push(ry, x, y, z)
    P.box(0.9 * k, 0.25 * k, 0.8 * k, "GB_basaltL", 0, 0, 0, 0, (0.6, 0.3))
    lathe(P, [(0.25 * k, 0.33 * k), (0.6 * k, 0.4 * k), (0.95 * k, 0.37 * k), (1.15 * k, 0.28 * k), (1.22 * k, 0.2 * k)], 0, 0, 0, 14, "GB_basaltL")
    ellipsoid(P, 0, 1.47 * k, 0.02 * k, 0.3 * k, 0.36 * k, 0.3 * k, "GB_basaltL", 12, 8)  # 머리
    for sx in (-1, 1):
        ellipsoid(P, sx * 0.13 * k, 1.53 * k, 0.26 * k, 0.09 * k, 0.07 * k, 0.06 * k, "GB_basaltL", 8, 5)  # 툭 불거진 눈
    ellipsoid(P, 0, 1.38 * k, 0.29 * k, 0.07 * k, 0.12 * k, 0.07 * k, "GB_basaltL", 8, 5)  # 코
    lathe(P, [(1.66 * k, 0.36 * k), (1.7 * k, 0.33 * k), (1.75 * k, 0.27 * k), (1.86 * k, 0.24 * k), (1.95 * k, 0.15 * k), (1.99 * k, 0.001)], 0, 0, 0, 14, "GB_basaltL")  # 벙거지
    ellipsoid(P, 0.12 * k, 0.88 * k, 0.33 * k, 0.2 * k, 0.07 * k, 0.07 * k, "GB_basaltL", 8, 5)  # 위 손
    ellipsoid(P, -0.1 * k, 0.66 * k, 0.36 * k, 0.2 * k, 0.07 * k, 0.07 * k, "GB_basaltL", 8, 5)  # 아래 손
    P.pop()


def lava_shore(P, x0, x1, z, depth, seed, y=0.0, n=None, mat="GB_basalt"):
    """검은 현무암 갯바위 줄 (x0..x1, z 둘레)"""
    rr = random.Random(seed)
    n = n or max(4, int(abs(x1 - x0) / 3.2))
    for i in range(n):
        t = i / max(1, n - 1)
        rockm(P, x0 + (x1 - x0) * t + (rr.random() - 0.5) * 2, y + 0.2, z + (rr.random() - 0.5) * depth, 1.6 + rr.random() * 1.6, 0.8 + rr.random() * 1.1, 1.4 + rr.random() * 1.4,
              seed * 17 + i, mat, jag=0.3)


def sea(P, x0, z0, x1, z1, y=0.0, mat="GB_sea"):
    P.faceup([(x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1)], mat, [(x0 / 8, z0 / 8), (x1 / 8, z0 / 8), (x1 / 8, z1 / 8), (x0 / 8, z1 / 8)])


def hexcols(P, cx, cz, rx, rz, base_y, top_f, r=0.75, seed=3, mat="GB_basalt", cap="GB_basaltL"):
    """육각 기둥 다발 (주상절리): 타원 (rx, rz) 안을 육각 격자로 채우고 높이 = top_f(x, z)"""
    rr = random.Random(seed)
    dx = r * math.sqrt(3)
    j = 0
    zz = -rz
    while zz <= rz:
        off = dx / 2 if j % 2 else 0
        xx = -rx + off
        while xx <= rx:
            if (xx / rx) ** 2 + (zz / rz) ** 2 <= 1:
                top = top_f(cx + xx, cz + zz) + (rr.random() - 0.5) * 0.9
                if top > base_y + 0.2:
                    rr2 = r * (0.93 + rr.random() * 0.05)
                    P.cyl(rr2, rr2, top - base_y, 6, mat, cx + xx, base_y, cz + zz, phase=0, top=False, smooth=False, uvu=1.5)
                    P.cyl(rr2, rr2 * 0.97, 0.06, 6, cap, cx + xx, top, cz + zz, phase=0, smooth=False)
            xx += dx
        zz += r * 1.5
        j += 1


def fall_sheet(P, x, z, w, top, bot, lean=0.6, seg=8):
    """폭포 물줄기: 위에서 살짝 앞으로 휘며 떨어지는 반투명 판 두 겹 (+ 물보라)"""
    for k, (dz, ww) in enumerate(((0.0, w), (0.35, w * 0.8))):
        pts = []
        for i in range(seg + 1):
            t = i / seg
            yy = top - (top - bot) * t
            zz = z + dz + lean * (1 - (1 - t) ** 2) * 2
            pts.append((yy, zz))
        for i in range(seg):
            (y0, z0), (y1, z1) = pts[i], pts[i + 1]
            P.face2([(x - ww / 2, y0, z0), (x + ww / 2, y0, z0), (x + ww / 2, y1, z1), (x - ww / 2, y1, z1)], "GB_fall", [(0, i / seg * 4), (1, i / seg * 4), (1, (i + 1) / seg * 4), (0, (i + 1) / seg * 4)])
    rr = random.Random(int(x * 7 + z))
    for i in range(7):
        ellipsoid(P, x + (rr.random() - 0.5) * w, bot + 0.3, z + 1.8 + rr.random() * 1.5, 1.0 + rr.random(), 0.6, 1.0, "GB_fall", 8, 4)


def subtrop_tree(P, x, z, h, seed, y0=0.0):
    """난대림 (구실잣밤·담팔수 느낌): 둥근 짙은 잎 덩어리"""
    lite_tree(P, x, z, h, h * 0.42, seed, y0, "GB_camellia")


def palm(P, x, z, h, seed, y0=0.0):
    """워싱턴야자 (제주 길가): 곧은 줄기 + 꼭대기 잎 부채"""
    rr = random.Random(seed)
    P.cyl(0.28, 0.22, h, 7, "GB_bark", x, y0, z)
    for i in range(9):
        a = i / 9 * math.pi * 2 + rr.random() * 0.3
        tip = (x + math.cos(a) * 2.4, y0 + h - 0.6 - rr.random() * 0.6, z + math.sin(a) * 2.4)
        P.beam((x, y0 + h, z), tip, 0.9, 0.05, "GB_leaf")


# ═════════════════ 성읍민속마을 (원점 = 마을 안 큰길 가운데, 큰길은 남북 = z) ═════════════════
def seongeup():
    P = Part("seongeup-village")
    P.box(84, 0.06, 84, "GB_earth", 0, -0.06, 4, 0, (10, 10))
    P.box(4.2, 0.04, 84, "GB_sand2", 0, 0, 4, 0, (1, 10))  # 흙길
    # 집 네 채 묶음 (길 양쪽 둘씩): 돌담 마당 + 안거리(큰 집)·밖거리(작은 집, 마당 건너 마주 봄)·올레 입구 정낭
    for k, (sx, cz) in enumerate(((-1, -16), (-1, 16), (1, -16), (1, 15))):
        cx = sx * 21
        hw, hd = 15, 13
        x0, x1, z0, z1 = cx - hw, cx + hw, cz - hd, cz + hd
        door_x = cx - sx * hw  # 길 쪽 담
        pts = [(x0, z0), (x1, z0), (x1, z1), (x0, z1), (x0, z0)]
        # 길 쪽 담 가운데에 올레 입구 (담을 둘로 끊음)
        if sx < 0:
            pts = [(x1, cz + 2), (x1, z1), (x0, z1), (x0, z0), (x1, z0), (x1, cz - 2)]
        else:
            pts = [(x0, cz - 2), (x0, z0), (x1, z0), (x1, z1), (x0, z1), (x0, cz + 2)]
        batdam(P, pts, 1.5, 0.65, None, 11 + k)
        jeongnang(P, door_x, cz, 3.6, math.pi / 2)
        # 안거리: 마당 안쪽(길 반대쪽)에 길 쪽을 보고, 밖거리: 길 가까이
        chogajip(P, cx + sx * 7, cz, 11, 6.5, -sx * math.pi / 2)
        chogajip(P, cx - sx * 4.5, cz + (6 if k % 2 == 0 else -6), 7.5, 5.2, math.pi if k % 2 == 0 else 0)
        # 장독대·물허벅 (마당 구석)
        for j in range(4):
            lathe(P, [(0, 0.2), (0.35, 0.34), (0.7, 0.3), (0.85, 0.16), (0.9, 0.17)], cx + sx * 11, 0, cz - 9 + j * 0.9, 10, "GB_onggi")
        # 귤나무 몇 그루 (뒤뜰)
        for j in range(3):
            lite_tree(P, cx + sx * 12.5, cz + 7 - j * 3.2, 3.2, 1.6, 40 + k * 5 + j, 0, "GB_camellia")
    # 마을 팽나무 (큰길 옆 쉼터) + 정자 평상
    big_tree(P, -10, 38, 13, 9, 7)
    P.box(4, 0.45, 3, "GB_hWood", -6, 0, 37)
    # 마을 들머리(남쪽) 돌하르방 한 쌍
    for sx in (-1, 1):
        dolhareubang(P, sx * 3.4, 0, 41, 1.25, 0)
    P.finish()
    INFO["seongeup-village"] = [-42, -38, 42, 46, 16]


# ═════════════════ 관덕정 (원점 = 정자 가운데, 정면 = 남 +z, 앞마당 쪽) ═════════════════
def gwandeokjeong():
    P = Part("gwandeokjeong")
    P.box(44, 0.1, 40, "GB_paving", 0, -0.1, 4, 0, (11, 10))
    # 정면 5칸·옆 4칸 팔작지붕, 낮은 기단, 사방이 트인 큰 정자 (처마가 아주 깊음)
    W, D = 17.8, 12.0
    xs, zs = bays(W - 4.2, 5), bays(D - 4.2, 4, 1.0)
    P.box(xs[-1] * 2 + 3, 0.65, zs[-1] * 2 + 3, "GB_basaltL", 0, 0, 0, 0, (8, 0.6))
    steps(P, 0, 0, zs[-1] + 1.5, 0.65, 4.0, 1, 0, "GB_basaltL")
    yb = 0.65
    for x in xs:
        for z in zs:
            P.box(0.8, 0.16, 0.8, "GB_basaltL", x, yb, z)
    top = hall(P, xs, zs, yb + 0.16, 4.3, 0.33, "open", "open", "open", 0.0)
    for x in xs:  # 익공
        for z in (zs[0], zs[-1]):
            P.box(0.26, 0.5, 1.1, "GB_bracket", x, top, z + (0.32 if z > 0 else -0.32))
    for z in zs[1:-1]:
        for x in (xs[0], xs[-1]):
            P.box(1.1, 0.5, 0.26, "GB_bracket", x + (0.32 if x > 0 else -0.32), top, z)
    top += 0.6
    P.box(xs[-1] * 2 + 0.7, 0.16, zs[-1] * 2 + 0.7, "GB_band", 0, top - 0.16, 0)
    r = dict(A=xs[-1] + 2.6, B=zs[-1] + 2.6, L=xs[-1] * 0.62, H=4.6, type="hipgable", vg=0.55, lift=0.85, flare=1.0, t=0.5, rw=0.5, rafters=True, japsang=0)
    roof(P, r, (0, eave_y(r, zs[-1], top), 0))
    # 현판 자리 (처마 밑 가운데) — 글씨는 three 쪽
    P.box(2.6, 0.9, 0.12, "GB_door", 0, top - 1.1, zs[-1] + 0.35)
    # 앞마당 돌하르방 넷 (정자 앞 양옆)
    for sx in (-1, 1):
        for dz in (0, 3.2):
            dolhareubang(P, sx * 6.5, 0, zs[-1] + 5 + dz, 1.05, 0)
    # 뒤쪽 제주목 관아 담 (현무암)
    batdam(P, [(-22, -12), (22, -12)], 2.2, 0.8, None, 5)
    P.finish()
    INFO["gwandeokjeong"] = [-22, -13, 22, 24, 13]



def horse(P, x, y, z, k, mat, ry=0.0):
    """말 조형 (앞 = +x): 몸통·목·머리·네 다리·꼬리·갈기"""
    P.push(ry, x, y, z)
    leg = 2.3 * k
    for lx in (-1.4 * k, 1.5 * k):
        for lz in (-0.55 * k, 0.55 * k):
            P.cyl(0.32 * k, 0.24 * k, leg + 0.4 * k, 8, mat, lx, 0, lz)
    ellipsoid(P, 0, leg + 0.9 * k, 0, 2.3 * k, 1.05 * k, 0.95 * k, mat, 14, 8)
    P.beam((1.6 * k, leg + 1.2 * k, 0), (2.6 * k, leg + 3.0 * k, 0), 0.9 * k, 0.9 * k, mat)  # 목
    ellipsoid(P, 3.15 * k, leg + 3.15 * k, 0, 0.95 * k, 0.5 * k, 0.45 * k, mat, 10, 6)  # 머리
    for sz in (-1, 1):
        P.beam((2.85 * k, leg + 3.5 * k, sz * 0.18 * k), (2.75 * k, leg + 4.0 * k, sz * 0.2 * k), 0.12 * k, 0.12 * k, mat)  # 귀
    for i in range(6):  # 갈기
        t = i / 5
        P.box(0.5 * k, 0.6 * k, 0.16 * k, mat, (1.5 + 1.1 * t) * k, leg + (1.75 + 1.7 * t) * k, 0, 0.0)
    P.beam((-2.2 * k, leg + 1.3 * k, 0), (-3.0 * k, leg - 0.2 * k, 0), 0.35 * k, 0.35 * k, mat)  # 꼬리
    P.pop()


def breakwater(P, a, b, w, h, seed):
    """방파제: 콘크리트 둑 + 바깥 테트라포드 줄"""
    ln = math.hypot(b[0] - a[0], b[1] - a[1])
    ang = math.atan2(b[1] - a[1], b[0] - a[0])
    P.box(ln, h, w, "GB_conc", (a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, -ang, (ln / 4, h / 2))
    rr = random.Random(seed)
    nx, nz = -math.sin(ang), math.cos(ang)
    for i in range(int(ln / 2.4)):
        t = (i + 0.5) / int(ln / 2.4)
        for side in (-1, 1):
            px = a[0] + (b[0] - a[0]) * t + nx * side * (w / 2 + 1.2)
            pz = a[1] + (b[1] - a[1]) * t + nz * side * (w / 2 + 1.2)
            for leg in range(4):
                th = leg / 4 * math.pi * 2 + rr.random()
                P.beam((px, h * 0.55, pz), (px + math.cos(th) * 1.3, h * 0.55 + (1.0 if leg == 0 else -0.7), pz + math.sin(th) * 1.3), 0.5, 0.5, "GB_conc")


# ═════════════════ 이호테우 말등대 (원점 = 빨간 말 = 관광공사 핀, 흰 말은 북쪽 87m — OSM 등대 자리) ═════════════════
def iho_horses():
    P = Part("iho-horse-lighthouse")  # 바다·모래사장 판은 three 쪽 (지도에선 실제 바다·방파제를 씀)
    # 두 방파제 끝: 둥근 콘크리트 받침 + 짧은 둑 (방파제 몸은 지도 해안선 쪽, 방향은 동쪽으로 어림)
    for (x, z), mat in (((0.0, 0.0), "GB_horseRed"), ((8.8, -86.5), "GB_horseWhite")):
        breakwater(P, (x + 4, z), (x + 34, z + (6 if z else -6)), 7, 3.0, 3 if z else 5)
        P.cyl(4.0, 4.6, 4.0, 20, "GB_conc", x, -1.0, z)
        horse(P, x, 3.0, z, 1.55, mat, math.pi / 2)  # 말 머리는 바다(서쪽)를 봄
        P.cyl(0.35, 0.35, 0.8, 10, "GB_lamp", x - 3.2, 3.0 + 2.3 * 1.55 + 3.6 * 1.55, z)
    P.finish()
    INFO["iho-horse-lighthouse"] = [-12, -96, 40, 10, 14]


# ═════════════════ 용두암 (원점 = 바닷가 전망 핀, 바다 = 북 -z) ═════════════════
def yongduam():
    P = Part("yongduam")
    sea(P, -70, -90, 70, -2, -0.4)
    P.box(140, 3.2, 26, "GB_basalt", 0, -3.0, 11, 0, (30, 2))  # 해안 현무암 언덕 (산책길 높이 0)
    P.box(140, 0.12, 10, "GB_paving", 0, 0.2, 14, 0, (30, 2))
    lava_shore(P, -60, 60, -4, 6, 7, -1.0)
    # 용 머리 바위: 물속 몸통(동쪽)에서 활처럼 휜 목이 솟고, 머리는 하늘(북서)을 향해 입을 벌림 — 높이 약 10m, 길이 30m
    cx, cz = 0.0, -22.0
    spine = [(14, 0.2, 2, 6.0, 2.2, 4.0), (9, 1.0, 1, 4.6, 2.6, 3.6), (4.5, 2.4, 0, 3.6, 2.8, 3.0), (1.0, 4.4, -0.6, 2.9, 2.6, 2.6),
             (-1.6, 6.5, -1.2, 2.4, 2.3, 2.2), (-3.4, 8.2, -1.8, 2.1, 1.9, 1.9)]
    for i, (x, y, z, sx, sy, sz) in enumerate(spine):  # 몸통 → 목 (점점 가늘게 솟음)
        rockm(P, cx + x, y, cz + z, sx, sy, sz, 31 + i, "GB_basalt", 3, 0.3, 0.12)
    hx, hy, hz = cx - 5.6, 9.2, cz - 2.6
    rockm(P, hx, hy, hz, 2.0, 1.4, 1.6, 40, "GB_basalt", 3, 0.26)  # 머리
    rockm(P, hx - 2.3, hy + 1.2, hz - 0.8, 1.9, 0.55, 1.0, 41, "GB_basalt", 2, 0.22, 0.0, False)  # 위턱 (하늘로)
    rockm(P, hx - 2.2, hy - 0.4, hz - 0.7, 1.7, 0.5, 0.9, 42, "GB_basalt", 2, 0.22, 0.0, False)  # 아래턱
    rockm(P, hx + 0.4, hy + 1.6, hz + 0.3, 0.6, 0.9, 0.5, 43, "GB_basalt", 2, 0.3)  # 뿔
    rockm(P, hx + 0.2, hy + 1.5, hz - 0.9, 0.5, 0.8, 0.45, 44, "GB_basalt", 2, 0.3)
    rock_row(P, 8, -45, 40, -14, 10, -0.6, 2.2, 1.2, 1.8, 38, "GB_basalt")
    for i in range(6):
        palm(P, -50 + i * 20, 20, 7 + (i % 2), 50 + i, 0.2)
    P.finish()
    INFO["yongduam"] = [-60, -40, 60, 24, 12]


# ═════════════════ 대포 주상절리 (원점 = 전망 데크, 바다 = 남 +z, 절벽 위 땅 높이 0, 바다 -20) ═════════════════
def jusangjeolli():
    P = Part("jusangjeolli")
    SEA = -20.0
    sea(P, -110, 6, 110, 120, SEA)
    P.box(220, 22, 40, "GB_basalt", 0, SEA - 2, -24, 0, (40, 5))  # 절벽 위 땅 (속은 현무암)
    P.box(220, 0.2, 40, "GB_grass", 0, 0, -24, 0, (20, 4))

    def top(x, z):
        t = (z + 2) / 14  # 바다 쪽으로 계단처럼 낮아짐
        return -1.5 - 14 * max(0.0, min(1.0, t)) + 3.0 * math.sin(x * 0.07) + 2.0 * math.sin(x * 0.19 + 1)

    hexcols(P, 0, 5, 100, 9, SEA - 1.5, top, 0.85, 4)
    # 물가 쓰러진 기둥 조각
    rr = random.Random(5)
    for i in range(30):
        x = -95 + rr.random() * 190
        P.cyl(0.8, 0.8, 1.0 + rr.random(), 6, "GB_basalt", x, SEA - 0.3, 14 + rr.random() * 5, phase=0, smooth=False)
    # 전망 데크 (절벽 끝 따라 나무 길 + 난간) + 아래 전망대로 내려가는 계단
    P.box(90, 0.25, 3.2, "GB_floorWood", -10, 0.2, -2.5, 0, (30, 1))
    for i in range(46):
        x = -55 + i * 2
        P.box(0.12, 1.1, 0.12, "GB_ymWood", x, 0.45, -1.0)
    P.box(90, 0.1, 0.16, "GB_ymWood", -10, 1.5, -1.0)
    P.box(10, 0.25, 6, "GB_floorWood", 8, -4.0, 1.0, 0, (3, 2))
    for i in range(12):
        P.box(2.0, 0.2, 0.33, "GB_floorWood", 2.5, -0.33 * i, -1.0 + 0.0 + 0 * i)
    for i in range(10):
        palm(P, -90 + i * 18, -14 - (i % 3) * 5, 6.5 + (i % 3), 70 + i, 0.2)
    P.finish()
    INFO["jusangjeolli"] = [-110, -44, 110, 40, 12]



def gorge_wall(P, x0, x1, z0, z1, y0, y1, seed, side=1):
    """골짜기 벼랑: 겹겹이 쌓은 바위 덩어리 (side = 벼랑이 바라보는 쪽 +1 동 / -1 서)"""
    rr = random.Random(seed)
    n = int(abs(z1 - z0) / 5) + 1
    for i in range(n):
        z = z0 + (z1 - z0) * i / max(1, n - 1)
        for j, yy in enumerate((y0 + (y1 - y0) * 0.25, y0 + (y1 - y0) * 0.6, y0 + (y1 - y0) * 0.88)):
            x = x0 + (x1 - x0) * (j / 2) + (rr.random() - 0.5) * 1.5
            rockm(P, x, yy, z + (rr.random() - 0.5) * 2, 4 + rr.random() * 2, (y1 - y0) * 0.24, 3.4 + rr.random() * 1.5, seed * 13 + i * 3 + j, "GB_basalt" if (i + j) % 3 else "GB_basaltL", 2, 0.25)


# ═════════════════ 천지연폭포 (원점 = 폭포 앞 소(못) 가운데, 폭포 = 북 -z, 물은 남쪽으로 흐름, 못 높이 0) ═════════════════
def cheonjiyeon():
    P = Part("cheonjiyeon-falls")
    TOP = 22.0
    # 폭포 위 벼랑 (북쪽 높은 땅) + 양옆 골짜기 벼랑
    P.box(80, TOP, 30, "GB_basalt", 0, 0, -38, 0, (16, 5))
    P.box(80, 0.3, 30, "GB_camellia", 0, TOP, -38, 0, (10, 4))
    P.box(9, 1.0, 10, "GB_water", 0, TOP - 0.8, -27)  # 폭포 위 물길
    gorge_wall(P, -24, -16, -22, 50, 0, TOP, 3, 1)
    gorge_wall(P, 24, 16, -22, 50, 0, TOP, 4, -1)
    for sx in (-1, 1):
        P.box(20, TOP, 80, "GB_basalt", sx * 34, 0, 15, 0, (5, 5))
        P.box(20, 0.3, 80, "GB_camellia", sx * 34, TOP, 15, 0, (4, 10))
    rockm(P, 0, TOP * 0.45, -24, 8, TOP * 0.5, 2.5, 9, "GB_basalt", 3, 0.2)  # 폭포 뒤 바위벽
    fall_sheet(P, 0, -23, 8.5, TOP - 0.4, 0.1, 0.5)
    # 못(소)과 흘러가는 물
    disc(P, 0, 0.02, -10, 14, "GB_water", 32, 1.0, 1.0)
    P.box(14, 0.04, 60, "GB_water", 0, 0, 22, 0, (2, 8))
    lava_shore(P, -12, 12, -1, 3, 8, 0.0)
    # 탐방로 (동쪽 물가 나무 데크) + 난대림
    P.box(3.0, 0.25, 70, "GB_floorWood", 11.5, 0.3, 17, 0, (1, 20))
    for i in range(34):
        P.box(0.12, 1.0, 0.12, "GB_ymWood", 10.0, 0.55, -17 + i * 2)
    rr = random.Random(11)
    for i in range(26):
        sx = -1 if i % 2 else 1
        subtrop_tree(P, sx * (26 + rr.random() * 18), -50 + rr.random() * 100, 7 + rr.random() * 4, 80 + i, TOP)
    for i in range(10):
        subtrop_tree(P, (-1 if i % 2 else 1) * (14 + rr.random() * 3), -12 + i * 6, 6 + rr.random() * 2, 120 + i, 0)
    P.finish()
    INFO["cheonjiyeon-falls"] = [-44, -53, 44, 55, 30]


# ═════════════════ 정방폭포 (원점 = 폭포 아래 자갈 물가, 폭포 = 북 -z, 바다 = 남 +z) ═════════════════
def jeongbang():
    P = Part("jeongbang-falls")
    TOP = 23.0
    sea(P, -80, 12, 80, 90, -0.5)
    # 바닷가 절벽 (동서로 길게) + 위 숲
    P.box(160, TOP, 30, "GB_basalt", 0, -0.5, -27, 0, (30, 5))
    P.box(160, 0.3, 30, "GB_camellia", 0, TOP - 0.5, -27, 0, (16, 4))
    rr = random.Random(21)
    for i in range(24):
        rockm(P, -76 + i * 6.6, TOP * (0.3 + rr.random() * 0.4), -11 - rr.random() * 2, 4, TOP * 0.35, 2.6, 300 + i, "GB_basalt" if i % 3 else "GB_basaltL", 2, 0.25)
    P.box(10, 1.0, 8, "GB_water", 0, TOP - 1.2, -14)
    fall_sheet(P, 0, -11, 9, TOP - 1, -0.3, 0.9)  # 바다로 곧장 떨어짐 (동양 유일)
    # 둥근 현무암 자갈 물가
    for i in range(70):
        rockm(P, -50 + rr.random() * 100, -0.2, -6 + rr.random() * 16, 0.6 + rr.random() * 1.2, 0.5, 0.5 + rr.random(), 400 + i, "GB_basalt", 1, 0.2)
    lava_shore(P, -70, 70, 12, 4, 22, -0.4)
    for i in range(12):
        subtrop_tree(P, -70 + i * 12, -32 - rr.random() * 8, 7 + rr.random() * 3, 140 + i, TOP - 0.5)
    P.finish()
    INFO["jeongbang-falls"] = [-80, -42, 80, 40, 32]


# ═════════════════ 새연교 (원점 = 다리 가운데, 다리 = 북 -z(항구)에서 남 +z(새섬)로, 바다 높이 -1) ═════════════════
def saeyeongyo():
    P = Part("saeyeongyo")
    L = 170.0  # 바다 판은 three 쪽
    # 북쪽 항구 둑·남쪽 새섬
    P.box(90, 3.0, 30, "GB_conc", 0, -1.0, -L / 2 - 14, 0, (10, 2))
    rockm(P, 0, 0.5, L / 2 + 28, 45, 7, 28, 51, "GB_basaltL", 3, 0.2)
    for i in range(18):
        rr = random.Random(60 + i)
        pine(P, -30 + rr.random() * 60, 4.5, L / 2 + 12 + rr.random() * 30, 6 + rr.random() * 3, 60 + i, (rr.random() - 0.5) * 0.3)
    # 바닥: 살짝 굽은 다리 (동쪽으로 휜 활)
    pts = [(math.sin(t * math.pi) * 9, 6.0 + math.sin(t * math.pi) * 2.0, -L / 2 + L * t) for t in [k / 24 for k in range(25)]]
    for k in range(24):
        a, b = pts[k], pts[k + 1]
        P.beam(a, b, 6.4, 0.9, "GB_bridge")
        P.beam((a[0], a[1] + 0.9, a[2]), (b[0], b[1] + 0.9, b[2]), 5.6, 0.06, "GB_floorWood")
        for side in (-1, 1):
            P.beam((a[0] + side * 3.1, a[1] + 1.9, a[2]), (b[0] + side * 3.1, b[1] + 1.9, b[2]), 0.08, 1.0, "GB_railGlass")
            P.beam((a[0] + side * 3.1, a[1] + 2.4, a[2]), (b[0] + side * 3.1, b[1] + 2.4, b[2]), 0.1, 0.1, "GB_steelWhite")
    for k in (4, 10, 16, 21):
        x, y, z = pts[k]
        P.cyl(1.1, 1.3, y + 1.0, 12, "GB_pier", x, -1.0, z)
    # 돛 모양 주탑 (높이 약 45m, 테우 돛을 본뜸): 비스듬한 흰 기둥 둘 + 사이 돛 면, 케이블 부채꼴
    mx, mz = pts[12][0] + 4.5, pts[12][2]
    base = (mx, 8, mz)
    tipA, tipB = (mx - 2, 52, mz - 10), (mx + 1, 44, mz + 8)
    P.beam(base, tipA, 1.4, 1.4, "GB_steelWhite")
    P.beam(base, tipB, 1.0, 1.0, "GB_steelWhite")
    P.face2([base, tipA, tipB], "GB_sail")
    for k in range(2, 23, 2):
        x, y, z = pts[k]
        t = abs(k - 12) / 10
        top = tuple(tipA[i] * (1 - t * 0.3) + base[i] * (t * 0.3) for i in range(3)) if k < 12 else tuple(tipB[i] * (1 - t * 0.3) + base[i] * (t * 0.3) for i in range(3))
        P.beam((x + 3.0, y + 1.0, z), top, 0.08, 0.08, "GB_steel")
    P.finish()
    INFO["saeyeongyo"] = [-50, -105, 50, 115, 54]


# ═════════════════ 천제연 선임교 (원점 = 다리 가운데, 다리 = 동서 x, 아래 계곡 남북, 다리 높이 약 25m) ═════════════════
def seonimgyo():
    P = Part("seonimgyo")
    D = 26.0
    P.box(40, 0.04, 140, "GB_water", 0, -D, 0, 0, (4, 14))
    for sx in (-1, 1):
        gorge_wall(P, sx * 22, sx * 14, -60, 60, -D, 0, 7 + sx, -sx)
        P.box(60, D, 140, "GB_basalt", sx * 52, -D, 0, 0, (12, 5))
        P.box(60, 0.3, 140, "GB_camellia", sx * 52, 0, 0, 0, (8, 16))
    # 아치교 (길이 128m 가운데 아치): 붉은 아치 리브 두 줄 + 흰 바닥 + 칠선녀 조각 자리(난간 기둥 14) + 등불
    L = 64.0
    for sz in (-1, 1):
        prev = None
        for i in range(25):
            t = i / 24
            x = -L / 2 + L * t
            y = -14 + 13 * math.sin(t * math.pi)
            p = (x, y, sz * 2.6)
            if prev:
                P.beam(prev, p, 1.0, 1.4, "GB_column")
            prev = p
        for i in range(1, 12):
            x = -L / 2 + L * i / 12
            y = -14 + 13 * math.sin(i / 12 * math.pi)
            P.beam((x, y + 0.6, sz * 2.6), (x, 0, sz * 2.6), 0.3, 0.3, "GB_column")
    P.box(128, 0.8, 6.4, "GB_stoneLight", 0, -0.8, 0, 0, (30, 1))
    for sz in (-1, 1):
        P.box(128, 1.1, 0.25, "GB_column", 0, 0, sz * 3.1, 0, (30, 1))
        for i in range(8):
            x = -42 + i * 12
            P.box(0.7, 2.2, 0.7, "GB_stoneLight", x, 0, sz * 3.1)
            P.box(0.5, 0.5, 0.5, "GB_lamp", x, 2.2, sz * 3.1)
    rr = random.Random(31)
    for i in range(24):
        sx = -1 if i % 2 else 1
        subtrop_tree(P, sx * (30 + rr.random() * 20), -60 + rr.random() * 120, 7 + rr.random() * 4, 200 + i, 0)
    P.finish()
    INFO["seonimgyo"] = [-70, -60, 70, 60, 10]



def cone_lathe(P, prof, x, y, z, n, mats, seed=0, jag=0.0):
    """울퉁불퉁 돌림체: prof = [(높이, 반지름)…], mats = 층마다 재질 (응회암 층리)"""
    rr = random.Random(seed)
    jit = [1 + (rr.random() - 0.5) * jag for _ in range(n)]
    rings = [[(x + r * jit[k] * math.cos(2 * math.pi * k / n), y + yy, z + r * jit[k] * math.sin(2 * math.pi * k / n)) for k in range(n)] for yy, r in prof]
    for j in range(len(prof) - 1):
        m = mats[j % len(mats)]
        for k in range(n):
            k2 = (k + 1) % n
            P.face([rings[j][k2], rings[j][k], rings[j + 1][k], rings[j + 1][k2]], m, [((k + 1) / n * 8, j / 2), (k / n * 8, j / 2), (k / n * 8, (j + 1) / 2), ((k + 1) / n * 8, (j + 1) / 2)], False)


# ═════════════════ 성산일출봉 (줄인 모형 1/5, 원점 = 분화구 가운데, 뭍 = 서 -x, 바다 = 동·남·북) ═════════════════
def seongsan():
    P = Part("seongsan-ilchulbong")
    k = 0.2
    sea(P, -170, -170, 170, 170, 0.0)
    P.box(150, 1.2, 160, "GB_grass", -110, -1.0, 10, 0, (12, 12))  # 서쪽 뭍 (마을·주차장 쪽)
    # 바깥 벼랑: 바다 쪽은 수직에 가까운 층층 응회암, 꼭대기 테두리에 봉우리 99개
    R = 300 * k
    prof = [(0, R * 1.18), (2, R * 1.12), (6, R * 1.06), (12, R * 1.0), (18, R * 0.97), (24, R * 0.95), (30, R * 0.93), (34, R * 0.9), (36.4, R * 0.86)]
    cone_lathe(P, prof, 0, 0, 0, 48, ["GB_tuff", "GB_tuff2"], 5, 0.08)
    # 분화구 (안쪽 오목한 풀밭)
    cone_lathe(P, [(36.4, R * 0.86), (33, R * 0.78), (28, R * 0.55), (26, R * 0.2), (25.8, 0.01)], 0, 0, 0, 48, ["GB_grass"], 5, 0.08)
    rr = random.Random(9)
    for i in range(99 // 3):
        a = i / 33 * math.pi * 2
        rockm(P, math.cos(a) * R * 0.88, 36.5, math.sin(a) * R * 0.88, 2.2 + rr.random() * 1.2, 2.6 + rr.random() * 2.5, 2.0, 900 + i, "GB_tuff2", 2, 0.3)
    # 서쪽 완만한 풀 비탈 + 갈지자 돌계단
    # 비탈 쐐기 (바닥 서쪽 끝 → 분화구 테두리)
    x0, x1, zA, zB, top_y = -R * 1.05 - 42, -R * 0.82, 4, 32, 34.5
    P.face([(x0, 0, zB), (x1, top_y, zB), (x1, top_y, zA), (x0, 0, zA)], "GB_grass", [(0, 0), (4, 0), (4, 3), (0, 3)])
    P.face([(x0, 0, zA), (x1, top_y, zA), (x1, 0, zA)], "GB_tuff")
    P.face([(x1, 0, zB), (x1, top_y, zB), (x0, 0, zB)], "GB_tuff")
    for j in range(16):
        t = j / 15
        x = x0 + (x1 - x0) * t
        P.box(2.4, 0.3, 5.5, "GB_stoneLight", x, top_y * t + 0.05, 12 + (6 if j % 2 else 0))
    # 바닷가 너럭바위
    for i in range(30):
        a = -1.3 + i / 29 * 2.6
        rockm(P, math.cos(a) * R * 1.22, 0.2, math.sin(a) * R * 1.22, 3 + rr.random() * 3, 1.2, 2.5, 950 + i, "GB_basalt", 1, 0.3)
    P.finish()
    INFO["seongsan-ilchulbong"] = [-150, -75, 75, 75, 40]


# ═════════════════ 한라산 백록담 (줄인 모형 1/8, 원점 = 분화구 호수 가운데) ═════════════════
def baengnokdam():
    P = Part("baengnokdam")
    R = 300 / 8 * 1.6
    prof = [(0, R * 3.0), (6, R * 2.4), (14, R * 1.8), (22, R * 1.4), (28, R * 1.15), (31, R * 1.02)]
    cone_lathe(P, prof, 0, 0, 0, 56, ["GB_grass", "GB_tuff2", "GB_grass"], 3, 0.1)
    cone_lathe(P, [(31, R * 1.02), (29, R * 0.92), (22, R * 0.6), (19.5, R * 0.35), (19.3, 0.01)], 0, 0, 0, 56, ["GB_basaltL", "GB_tuff2"], 3, 0.1)
    disc(P, 0, 19.6, 0, R * 0.33, "GB_water", 32, 1.0, 1.0)
    rr = random.Random(4)
    for i in range(40):  # 서벽 거대한 조면암 벼랑 + 둘레 바위
        a = i / 40 * math.pi * 2
        big = math.cos(a) < -0.4
        rockm(P, math.cos(a) * R * 0.98, 31 + (4 if big else 1), math.sin(a) * R * 0.98, 3 + rr.random() * 2, (7 if big else 2) + rr.random() * 2, 2.6, 960 + i, "GB_basaltL", 2, 0.3)
    for i in range(70):  # 구상나무 (낮은 비탈)
        a, d = rr.random() * math.pi * 2, R * (1.9 + rr.random() * 1.0)
        pine(P, math.cos(a) * d, 4 + (3.0 - d / R) * 9, math.sin(a) * d, 2.2 + rr.random(), 970 + i, 0)
    # 동릉 정상 데크
    P.box(14, 0.3, 8, "GB_floorWood", R * 1.08, 31.3, 0)
    P.finish()
    INFO["baengnokdam"] = [-115, -115, 115, 115, 38]


# ═════════════════ 섭지코지 (원점 = 붉은오름 등대 언덕, 바다 = 동·남, 뭍 = 서북) ═════════════════
def seopjikoji():
    P = Part("seopjikoji")
    sea(P, -120, -120, 140, 120, -0.5)
    P.box(170, 2.5, 150, "GB_grass", -40, -2.5, -15, 0, (14, 12))  # 너른 풀밭 곶
    lava_shore(P, -110, 40, 62, 5, 41, -0.8)
    rock_row(P, 14, 44, 46, -80, 60, -0.8, 3, 2, 3, 42, "GB_basalt")
    # 붉은오름 (붉은 송이 언덕, 높이 약 15m) + 흰 등대(방두포 등대) + 나무 계단
    cone_lathe(P, [(0, 28), (5, 22), (10, 14), (14, 6), (15, 0.01)], 0, 0, 0, 28, ["GB_grass", "GB_redRoof", "GB_redRoof", "GB_grass"], 8, 0.15)
    P.box(4, 0.3, 4, "GB_conc", 0, 15, 0)
    lighthouse(P, 0, 15.3, 0, 6.5, 1.1)
    for j in range(30):
        t = j / 29
        P.box(2.0, 0.25, 1.0, "GB_floorWood", -26 + 24 * t, 15 * t ** 0.9, 6 - 6 * t)
    # 선돌바위 (바다에 우뚝 선 바위, 높이 약 30m → 여기선 20m)
    rockm(P, 70, 9, 50, 4, 11, 4, 43, "GB_basalt", 3, 0.22)
    rockm(P, 70, 1, 50, 7, 2, 6, 44, "GB_basalt", 2, 0.3)
    # 협자연대 (돌로 쌓은 봉수대, 네모 단)
    bevel_prism(P, [(-34, 26), (-24, 26), (-24, 36), (-34, 36)], 0, 4.5, "GB_basalt", 0.1)
    P.finish()
    INFO["seopjikoji"] = [-110, -90, 110, 80, 26]


def lighthouse(P, x, y, z, h, r, body="GB_white"):
    P.cyl(r, r * 0.75, h, 20, body, x, y, z)
    P.cyl(r * 1.25, r * 1.25, 0.3, 20, "GB_metalGray", x, y + h, z)
    for kk in range(10):
        a = kk / 10 * 2 * math.pi
        P.box(0.06, 0.7, 0.06, "GB_metalGray", x + math.cos(a) * r * 1.2, y + h + 0.3, z + math.sin(a) * r * 1.2)
    P.cyl(r * 0.6, r * 0.6, r * 0.9, 14, "GB_lamp", x, y + h + 0.3, z)
    P.cyl(r * 0.8, 0.05, r * 0.7, 14, "GB_red", x, y + h + 0.3 + r * 0.9, z)


def ship(P, x, y, z, L, B, H, ry=0.0):
    """17세기 네덜란드 상선 (스페르베르호 재현): 높은 고물 + 돛대 셋 + 접은 돛 + 활대. 이물 = +x"""
    P.push(ry, x, y, z)
    S, Vn = 20, 8

    def pt(i, j):
        u = -1 + 2 * i / S  # 고물 -1 → 이물 +1
        v = j / Vn  # 0 = 용골, 1 = 갑판 가장자리
        half = B / 2 * (1 - abs(u) ** 3.2) ** 0.5 * (0.55 + 0.45 * math.sin(v * math.pi / 2))
        return (u * L / 2, v * H + (0.9 * max(0, -u) ** 2 * H * 0.7 if v > 0.5 else 0), half)

    for side in (1, -1):
        P.grid(S, Vn, lambda i, j: (pt(i, j)[0], pt(i, j)[1], side * pt(i, j)[2]), lambda i, j: (i / 4, j / 2), "GB_shipHull", lambda n, p: n[2] * side > -0.05, False)
    P.box(L * 0.66, 0.3, B * 0.8, "GB_floorWood", 0.02 * L, H - 0.3, 0)
    P.box(L * 0.22, 3.2, B * 0.8, "GB_shipHull", -L * 0.36, H, 0)  # 고물 선실
    P.box(L * 0.24, 0.3, B * 0.84, "GB_gold", -L * 0.36, H + 3.2, 0)
    for mx, mh in ((L * 0.28, 20), (0.0, 24), (-L * 0.26, 16)):
        P.cyl(0.32, 0.22, mh, 8, "GB_hWood", mx, H, 0)
        for yy, w in ((mh * 0.45, B * 1.5), (mh * 0.78, B * 1.1)):
            P.beam((mx, H + yy, -w / 2), (mx, H + yy, w / 2), 0.25, 0.25, "GB_hWood")
            P.beam((mx + 0.2, H + yy - 0.6, -w / 2 * 0.9), (mx + 0.2, H + yy - 0.6, w / 2 * 0.9), 0.6, 1.0, "GB_sail")
    P.beam((L / 2, H + 0.5, 0), (L / 2 + 8, H + 4, 0), 0.3, 0.3, "GB_hWood")  # 이물 사장
    P.pop()


# ═════════════════ 용머리해안 · 하멜상선 (원점 = 하멜 상선, 바다 = 남 +z, 용머리 = 남서쪽 층층 벼랑) ═════════════════
def yongmeori():
    P = Part("yongmeori")
    sea(P, -140, 20, 140, 160, -1.0)
    P.box(280, 1.0, 120, "GB_grass", 0, -1.0, -40, 0, (20, 10))
    # 층층이 쌓인 사암 벼랑 (용이 바다로 들어가는 머리, 높이 약 20m): 결마다 조금씩 들고 나는 얇은 층 (물결 결)
    X0, X1, N = -135.0, 30.0, 56

    def hx(x):  # 벼랑 높이 (가운데가 용 머리처럼 높고 바다 쪽 끝은 낮게)
        t = (x - X0) / (X1 - X0)
        return 4 + 18 * math.sin(t * math.pi) ** 0.8

    def front(x, k):  # 층 k 의 바다 쪽 면 z (층마다 결이 다르게 굽이침)
        return 32 + 2.2 * math.sin(x * 0.06 + k * 0.9) + 1.2 * math.sin(x * 0.17 + k * 2.1) - k * 0.12

    LAY = 1.1
    for k in range(int(22 / LAY)):
        y0, y1 = k * LAY - 0.6, (k + 1) * LAY - 0.6
        mat = "GB_tuff" if k % 2 else "GB_tuff2"
        for i in range(N):
            xa, xb = X0 + (X1 - X0) * i / N, X0 + (X1 - X0) * (i + 1) / N
            ha, hb = hx(xa), hx(xb)
            if y1 > min(ha, hb):
                continue
            za, zb = front(xa, k), front(xb, k)
            P.face([(xa, y0, za), (xb, y0, zb), (xb, y1, zb), (xa, y1, za)][::-1], mat, [(xa / 3, y0 / 2), (xb / 3, y0 / 2), (xb / 3, y1 / 2), (xa / 3, y1 / 2)][::-1])
            za2, zb2 = front(xa, k + 1), front(xb, k + 1)
            P.faceup([(xa, y1, za), (xb, y1, zb), (xb, y1, zb2), (xa, y1, za2)], mat)  # 층 사이 턱
        # 층 꼭대기 (벼랑 윗면): 맨 윗층에서 뒤로 덮음
    for i in range(N):
        xa, xb = X0 + (X1 - X0) * i / N, X0 + (X1 - X0) * (i + 1) / N
        ha, hb = hx(xa), hx(xb)
        ka, kb = int((ha + 0.6) / LAY), int((hb + 0.6) / LAY)
        ya, yb = ka * LAY - 0.6, kb * LAY - 0.6
        P.faceup([(xa, ya, front(xa, ka)), (xb, yb, front(xb, kb)), (xb, yb, 6), (xa, ya, 6)], "GB_grass")
        P.face([(xa, -0.6, 6), (xb, -0.6, 6), (xb, yb, 6), (xa, ya, 6)], "GB_tuff2")
    # 바닷가 산책로 (벼랑 아래 나무·돌길)
    P.box(165, 0.5, 9, "GB_tuff2", -52, -0.8, 38, 0, (30, 2))  # 물가 너럭바위 (썰물 때 걷는 길)
    P.box(150, 0.3, 2.4, "GB_floorWood", -55, -0.3, 39, 0, (30, 1))
    # 하멜상선 전시관 (실물 크기 재현선, 길이 약 36m) + 받침 + 하멜 기념비
    P.box(44, 1.6, 14, "GB_conc", 0, 0, 0, 0, (8, 1))
    ship(P, 0, 1.6, 0, 36, 7.6, 5.2, 0.0)
    P.box(1.2, 4, 0.8, "GB_basaltL", 30, 0, -6)
    P.finish()
    INFO["yongmeori"] = [-140, -40, 140, 60, 30]



def tea_rows(P, x0, z0, x1, z1, gap=1.8, ry=0.0, cx=0.0, cz=0.0):
    """녹차밭: 둥글게 다듬은 차나무 줄 (x 방향 줄)"""
    P.push(ry, cx, 0, cz)
    z = z0
    while z <= z1:
        P.box(x1 - x0, 0.9, 1.1, "GB_tea", (x0 + x1) / 2, 0, z, 0, ((x1 - x0) / 3, 0.5))
        P.box(x1 - x0, 0.18, 0.7, "GB_tea", (x0 + x1) / 2, 0.9, z, 0, ((x1 - x0) / 3, 0.3))
        z += gap
    P.pop()


# ═════════════════ 오설록 티뮤지엄 (원점 = 건물 가운데, 정문 = 남 +z, 둘레 녹차밭) ═════════════════
def osulloc():
    P = Part("osulloc")
    P.box(120, 0.06, 120, "GB_earth", 0, -0.06, 0, 0, (12, 12))
    tea_rows(P, -58, -58, -30, 58)
    tea_rows(P, 30, -58, 58, 58)
    tea_rows(P, -28, -58, 28, -22)
    # 찻잔을 본뜬 낮은 건물: 노출 콘크리트 몸 + 유리 띠 + 둥근 '잔' 전시실 + 옥상 전망대
    bevel_box(P, 46, 6.5, 26, "GB_osConc", 0, 0, 0, 0, 0.15)
    P.box(44, 3.2, 0.2, "GB_glassDark", 0, 0.4, 13.05, 0, (11, 1))
    P.box(0.2, 3.2, 24, "GB_glassDark", 23.05, 0.4, 0, 0, (6, 1))
    lathe(P, [(0, 7.8), (2, 8.6), (5.5, 9.4), (8.5, 9.8), (8.8, 9.9)], -14, 0, -6, 32, "GB_osConc", top=False)  # 잔 몸
    lathe(P, [(8.5, 9.5), (6.5, 9.2), (6.2, 0.01)], -14, 0, -6, 32, "GB_osConc")  # 잔 안 (옥상 마당)
    ring_band(P, -14, 8.8, -6, 9.6, 10.1, 0.25, "GB_white", 32)
    P.box(10, 0.3, 4, "GB_floorWood", 12, 6.5, -4)  # 옥상 전망 데크
    for i in range(11):
        P.box(0.08, 1.0, 0.08, "GB_steelWhite", 7 + i, 6.8, -6)
    # 앞 연못·물길 + 돌길
    P.box(30, 0.08, 8, "GB_water", 0, 0, 20, 0, (4, 1))
    P.box(4, 0.1, 30, "GB_paving", 0, 0, 30, 0, (1, 6))
    for i in range(10):
        lite_tree(P, -22 + i * 5, 36, 5, 2.4, 300 + i, 0, "GB_camellia")
    P.finish()
    INFO["osulloc"] = [-60, -60, 60, 60, 12]


# ═════════════════ 방주교회 (원점 = 교회 가운데, 긴 쪽 = 동서 x, 둘레 얕은 물) ═════════════════
def bangju():
    P = Part("bangju-church")
    P.box(90, 0.06, 60, "GB_grass", 0, -0.06, 0, 0, (10, 6))
    P.box(64, 0.25, 30, "GB_basalt", 0, -0.2, 0, 0, (16, 8))
    P.box(62, 0.06, 28, "GB_water", 0, 0.0, 0, 0, (8, 4))  # 얕은 물 (배가 물 위에 뜬 듯)
    # 배 모양 몸: 나무 널벽, 이물·고물이 좁아지는 여섯모 바닥
    L, B, Hb = 42.0, 11.0, 5.0
    poly = [(-L / 2, 0), (-L / 2 + 4, -B / 2), (L / 2 - 4, -B / 2), (L / 2, 0), (L / 2 - 4, B / 2), (-L / 2 + 4, B / 2)]
    P.prism(poly, 0.2, Hb, "GB_arkWood", None, 2.0)
    for i in range(14):  # 세로 유리 틈창
        x = -L / 2 + 6 + i * 2.4
        for sz in (-1, 1):
            P.box(0.5, 3.2, 0.1, "GB_glassDark", x, 1.0, sz * (B / 2 + 0.02))
    # 지붕: 잘게 나뉜 금속판 (하늘이 비치는 빛 조각) — 가운데가 솟은 맞배, 끝이 길게 뻗음
    rp = 1.5
    for sz in (-1, 1):
        P.face([(-L / 2 - rp, Hb, sz * (B / 2 + 0.8)), (L / 2 + rp, Hb, sz * (B / 2 + 0.8)), (L / 2 + rp, Hb + 4.2, 0), (-L / 2 - rp, Hb + 4.2, 0)] if sz > 0 else
               [(L / 2 + rp, Hb, sz * (B / 2 + 0.8)), (-L / 2 - rp, Hb, sz * (B / 2 + 0.8)), (-L / 2 - rp, Hb + 4.2, 0), (L / 2 + rp, Hb + 4.2, 0)], "GB_arkRoof",
               [(0, 0), (L / 2.4, 0), (L / 2.4, 3), (0, 3)])
    for sx in (-1, 1):
        P.face([(sx * (L / 2 + rp), Hb, -(B / 2 + 0.8)), (sx * (L / 2 + rp), Hb, B / 2 + 0.8), (sx * (L / 2 + rp), Hb + 4.2, 0)][::sx], "GB_arkWood")
    # 물을 건너는 다리 둘
    P.box(3, 0.3, 8, "GB_conc", -8, 0.2, 16)
    P.box(3, 0.3, 8, "GB_conc", 8, 0.2, -16)
    P.finish()
    INFO["bangju-church"] = [-45, -30, 45, 30, 11]


def turbine_tower(P, x, z, h, base_y=0.0):
    P.cyl(3.2, 3.4, 2.5, 16, "GB_conc", x, base_y - 1.0, z)
    P.cyl(2.1, 1.3, h, 16, "GB_turbine", x, base_y + 1.5, z)
    P.box(3.2, 3.0, 9.0, "GB_turbine", x, base_y + 1.5 + h - 1.0, z + 1.5)  # 나셀 (바람 = 북 -z)


def rotor():
    """신창 풍차 날개 (따로 도는 노드, 원점 = 허브, 회전축 = z)"""
    P = Part("sinchang-rotor")
    ellipsoid(P, 0, 0, 0, 1.6, 1.6, 2.6, "GB_turbine", 12, 6)
    for k in range(3):
        a = k / 3 * math.pi * 2
        tip = (math.cos(a) * 38, math.sin(a) * 38, -0.4)
        P.beam((math.cos(a) * 1.2, math.sin(a) * 1.2, 0), tip, 0.6, 2.4, "GB_turbine")
    P.finish()
    INFO["sinchang-rotor"] = [-39, -39, 39, 39, 1]


# ═════════════════ 신창 풍차해안 · 싱계물공원 (원점 = 해안 핀, 바다 = 서 -x, 풍차 여섯 대 물가·물속) ═════════════════
def sinchang():
    P = Part("sinchang-windmills")  # 바다·뭍 판은 three 쪽
    rr = random.Random(12)
    for i in range(70):  # 검은 너럭바위 물가
        rockm(P, -rr.random() * 60, -0.4, -190 + rr.random() * 380, 2 + rr.random() * 3, 0.9, 2 + rr.random() * 2, 500 + i, "GB_basalt", 1, 0.3)
    # 바다 위 나무 다리 산책로 (싱계물공원 → 풍차 앞까지)
    pts = [(0, 40), (-30, 30), (-55, 0), (-60, -40), (-40, -70), (-10, -80)]
    for a, b in zip(pts, pts[1:]):
        P.beam((a[0], 0.9, a[1]), (b[0], 0.9, b[1]), 2.6, 0.3, "GB_floorWood")
        ln = math.hypot(b[0] - a[0], b[1] - a[1])
        for k in range(int(ln / 4)):
            t = k / int(ln / 4)
            P.cyl(0.18, 0.18, 1.6, 6, "GB_conc", a[0] + (b[0] - a[0]) * t, -0.7, a[1] + (b[1] - a[1]) * t)
    for x, z in ((-120, -160), (-100, -80), (-130, 0), (-95, 80), (-125, 160), (-40, 120)):
        turbine_tower(P, x, z, 66)
    # 싱계물 (물통 돌담 원형)
    batdam(P, [(20 + math.cos(a) * 6, 30 + math.sin(a) * 6) for a in [k / 12 * math.pi * 2 for k in range(13)]], 1.1, 0.5, None, 15)
    P.finish()
    INFO["sinchang-windmills"] = [-170, -200, 140, 200, 80]


# ═════════════════ 쇠소깍 (원점 = 계곡물 가운데 나루, 물 = 남북 z(남쪽이 바다), 양옆 현무암 벼랑 + 소나무) ═════════════════
def soesokkak():
    P = Part("soesokkak")
    for sx in (-1, 1):
        gorge_wall(P, sx * 16, sx * 10, -70, 40, -0.5, 14, 30 + sx, -sx)
        P.box(40, 14.5, 130, "GB_basalt", sx * 34, -0.5, -10, 0, (8, 4))
        P.box(40, 0.3, 130, "GB_camellia", sx * 34, 14, -10, 0, (6, 14))
    P.box(24, 0.05, 140, "GB_sea2", 0, 0, -10, 0, (3, 14))  # 옥빛 민물·바닷물
    sea(P, -60, 55, 60, 120, -0.1)
    P.box(60, 0.4, 20, "GB_basalt", 0, -0.3, 62, 0, (12, 4))  # 검은 모래 해변
    rr = random.Random(33)
    for i in range(28):
        sx = -1 if i % 2 else 1
        pine(P, sx * (20 + rr.random() * 20), 14, -70 + rr.random() * 110, 7 + rr.random() * 3, 600 + i, (rr.random() - 0.5) * 0.5)
    # 테우(통나무 뗏목) 셋 + 투명 카약 몇
    for j in range(3):
        for k in range(7):
            P.beam((-3 + j * 3.2 - 3, 0.2, -20 + j * 9 + (k - 3) * 0.52), (-3 + j * 3.2 + 3, 0.2, -20 + j * 9 + (k - 3) * 0.52), 0.48, 0.4, "GB_hWood")
    for j in range(5):
        ellipsoid(P, 5 - j * 2.2, 0.15, 4 + j * 6, 0.45, 0.25, 1.6, "GB_railGlass", 10, 4)
    P.box(8, 0.4, 3, "GB_floorWood", 7, 0.1, 30)  # 나루
    P.finish()
    INFO["soesokkak"] = [-54, -75, 54, 75, 22]


# ═════════════════ 동문재래시장 (원점 = 아케이드 가운데, 긴 통로 = 동서 x) ═════════════════
def dongmun():
    P = Part("dongmun-market")
    P.box(110, 0.06, 60, "GB_asphalt", 0, -0.06, 0, 0, (10, 6))
    # 아케이드 통로 두 줄 (반투명 둥근 지붕 + 철골) + 양옆 가게 줄
    for cz, L in ((-9, 96), (12, 80)):
        P.box(L, 0.05, 6, "GB_paving", 0, 0, cz, 0, (L / 4, 1))
        for i in range(int(L / 6) + 1):
            x = -L / 2 + i * 6
            for sz in (-1, 1):
                P.box(0.3, 6.5, 0.3, "GB_steel", x, 0, cz + sz * 3.4)
            prev = None
            for k in range(9):
                a = math.pi * k / 8
                p = (x, 6.5 + math.sin(a) * 2.2, cz - math.cos(a) * 3.4)
                if prev:
                    P.beam(prev, p, 0.18, 0.18, "GB_steel")
                prev = p
        for k in range(8):
            a0, a1 = math.pi * k / 8, math.pi * (k + 1) / 8
            P.face2([(-L / 2, 6.5 + math.sin(a0) * 2.2, cz - math.cos(a0) * 3.4), (L / 2, 6.5 + math.sin(a0) * 2.2, cz - math.cos(a0) * 3.4),
                     (L / 2, 6.5 + math.sin(a1) * 2.2, cz - math.cos(a1) * 3.4), (-L / 2, 6.5 + math.sin(a1) * 2.2, cz - math.cos(a1) * 3.4)], "GB_marketRoof",
                    [(0, 0), (L / 6, 0), (L / 6, 1), (0, 1)])
        for sz in (-1, 1):  # 가게 줄 (2층, 1층 트인 가게·차양)
            for i in range(int(L / 4)):
                x = -L / 2 + 2 + i * 4
                c = ["GB_stoneLight", "GB_conc", "GB_white", "GB_sand"][(i * 3 + (1 if sz > 0 else 0)) % 4]
                P.box(3.9, 7.0, 6, c, x, 0, cz + sz * 6.5)
                P.box(3.6, 2.6, 0.1, "GB_hdFloor", x, 0.2, cz + sz * 3.48)
                P.box(3.9, 0.12, 1.4, ["GB_red", "GB_orange", "GB_teal", "GB_jdBlue"][i % 4], x, 2.9, cz + sz * 4.1, 0)
                for j in range(3):  # 좌판 (귤 상자)
                    P.box(1.0, 0.8, 0.8, "GB_hWood", x - 1.2 + j * 1.2, 0, cz + sz * 2.6)
                    P.box(0.9, 0.12, 0.7, "GB_orange", x - 1.2 + j * 1.2, 0.8, cz + sz * 2.6)
    P.finish()
    INFO["dongmun-market"] = [-52, -20, 52, 24, 10]


VIEWS = {
    "seongeup-village": ((-60, 40, 70), (0, 2, 0)),
    "gwandeokjeong": ((-25, 15, 35), (0, 4, 0)),
    "iho-horse-lighthouse": ((-60, 25, 30), (4, 6, -43)),
    "yongduam": ((25, 12, 25), (-6, 4, -20)),
    "jusangjeolli": ((-40, 15, 70), (0, -10, 5)),
    "cheonjiyeon-falls": ((10, 12, 40), (0, 10, -15)),
    "jeongbang-falls": ((-30, 10, 60), (0, 10, -10)),
    "saeyeongyo": ((90, 40, 90), (0, 15, 0)),
    "seonimgyo": ((70, 25, 80), (0, -10, 0)),
    "seongsan-ilchulbong": ((-180, 90, 160), (0, 15, 0)),
    "baengnokdam": ((150, 90, 150), (0, 15, 0)),
    "seopjikoji": ((-70, 40, 90), (20, 5, 10)),
    "yongmeori": ((60, 30, -60), (-10, 5, 15)),
    "osulloc": ((-60, 30, 60), (-5, 3, 0)),
    "bangju-church": ((-40, 15, 35), (0, 3, 0)),
    "sinchang-windmills": ((140, 60, 160), (-80, 20, 0)),
    "sinchang-rotor": ((0, 0, 90), (0, 0, 0)),
    "soesokkak": ((30, 30, 80), (0, 2, -10)),
    "dongmun-market": ((-50, 20, 40), (0, 3, 0)),
}
ALL = [seongeup, gwandeokjeong, iho_horses, yongduam, jusangjeolli, cheonjiyeon, jeongbang, saeyeongyo, seonimgyo, seongsan, baengnokdam, seopjikoji, yongmeori,
       osulloc, bangju, rotor, sinchang, soesokkak, dongmun]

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
                preview(ob.name, f"/home/claude/prev/{ob.name}.png", eye, tgt)
    else:
        names = [ob.name for ob in bpy.data.objects if ob.type == "MESH" and ob.name in INFO]
        export_nodes(OUT, names)
        print("INFO " + json.dumps(INFO, default=lambda o: round(o, 3)))
