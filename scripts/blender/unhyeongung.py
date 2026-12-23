"""
운현궁 (사적 제257호) 경내 + 양관 → public/models/unhyeongung.glb

  python3 scripts/blender/unhyeongung.py            # glb 내보내기
  python3 scripts/blender/unhyeongung.py --parts    # 채 이름마다 면 수도 찍기

노드 Unhyeongung 하나. 원점 = 경내 가운데쯤(위도 37.576155, 경도 126.987193), x = 경내 축 동쪽, z = 남쪽(축은 정남북에서 약 15.6도 돎).
칸수·칸 너비·기단·지붕 꼴은 운현궁 누리집 '건축 소개'의 치수, 채들의 자리·높이는 국가유산청 항공사진에서 카메라를 되풀어 잰 값
(OSM 윤곽·건물 세로선으로 맞춤, 오차 1m 안팎). 북쪽 두 채는 OSM 윤곽 자리. 양관은 OSM 윤곽 + 공개 사진의 비례(높이는 어림).
이름을 자료에서 확인한 것만 적음: 노안당·노락당·이로당·수직사·대문·양관. 나머지는 자리로 부름.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import hanok_kit as hk  # noqa: E402
from hanok_gen import (Part, awning, base, body, broadleaf, cell_uv, chimney, pack, panel, pine, plaque, puff, quad, rail, roof, scrolls, side, stairs, wall, wall_quad)  # noqa: E402

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "public", "models", "unhyeongung.glb")
P = Part("Unhyeongung")
LOG = []


def mark(name):
    LOG.append((name, len(P.bm.faces)))


# ───────────────────────── 노락당 (정면 10칸, 측면 3칸 + 남쪽 두 익사 + 북동쪽 돌출) ─────────────────────────
def norakdang():
    y, h = 0.85, 4.0
    x0, x1, z0, z1 = -1.8, 22.5, 1.4, 9.42
    w1, e0 = x0 + 3.08, x1 - 3.99  # 서익(1칸)·동익(1칸+반칸) 안쪽 기둥 줄
    zs = 14.36  # 익사 남쪽 끝 (2칸)
    zn, xn = -2.6, 16.0  # 북동쪽 돌출
    base(P, x0 - 1.1, x1 + 0.9, z0 - 0.9, z1 + 1.3, y, 3)
    base(P, x0 - 1.1, w1 + 0.9, z1, zs + 1.0, y, 3)
    base(P, e0 - 0.9, x1 + 0.9, z1, zs + 1.0, y, 3)
    base(P, xn - 0.8, x1 + 0.9, zn - 0.9, z0, y, 3)
    k = dict(y=y, h=h, sill=0.45)
    # 몸채 남면 7칸 (익사 사이): 들어열개 문을 연 대청
    side(P, (w1, z1), (e0, z1), (0, 1), [(1, "door"), (1, "open"), (1, "open"), (1, "open"), (1, "open"), (1, "open"), (1, "door")], first=False, last=False, **k)
    side(P, (x0, z0), (x0, z1), (-1, 0), [(2.78, "brick"), (2.47, "brick"), (2.78, "brick")], **k)  # 서쪽 화방벽
    side(P, (x0, z0), (xn, z0), (0, -1), [(3.08, "win"), (2.46, "door"), (2.46, "plank"), (2.46, "plank"), (2.46, "plank"), (2.46, "door"), (2.46, "win")], last=False, **k)
    side(P, (x1, z0), (x1, z1), (1, 0), [(2.78, "win"), (2.47, "plaster"), (2.78, "win")], **k)
    # 익사
    side(P, (x0, z1), (x0, zs), (-1, 0), [(1, "brick"), (1, "win")], first=False, **k)
    side(P, (x0, zs), (w1, zs), (0, 1), [(1, "win")], first=False, last=False, **k)
    side(P, (w1, z1), (w1, zs), (1, 0), [(1, "door"), (1, "win")], **k)
    side(P, (e0, z1), (e0, zs), (-1, 0), [(1, "win"), (1, "door")], **k)
    side(P, (e0, zs), (x1, zs), (0, 1), [(2.46, "win"), (1.53, "plaster")], first=False, last=False, **k)
    side(P, (x1, z1), (x1, zs), (1, 0), [(1, "win"), (1, "plaster")], first=False, **k)
    # 북동쪽 돌출
    side(P, (xn, zn), (xn, z0), (-1, 0), [(1.55, "plaster"), (2.48, "door")], **k)
    side(P, (xn, zn), (x1, zn), (0, -1), [(1, "win"), (1, "door"), (1, "win")], first=False, last=False, **k)
    side(P, (x1, zn), (x1, z0), (1, 0), [(1.55, "plaster"), (2.48, "win")], last=False, **k)
    ye = 4.72
    roof(P, "x", x0 - 1.5, x1 + 1.5, (z0 + z1) / 2, (z1 - z0) / 2 + 1.55, ye, 3.75, lift=0.45, vg=0.5, rw=0.34, ridge=0.5, n=8)
    roof(P, "z", 5.4, zs + 1.15, (x0 + w1) / 2, 1.54 + 1.25, ye + 0.02, 2.05, "cut", "gable", rw=0.28)
    roof(P, "z", 5.4, zs + 1.15, (e0 + x1) / 2 + 0.1, 2.0 + 1.25, ye + 0.02, 2.35, "cut", "gable", rw=0.28)
    roof(P, "z", zn - 1.45, 5.4, (xn + x1) / 2, 3.25 + 1.4, ye + 0.02, 3.2, "hipgable", "cut", rw=0.3)
    # 앞 처마 함석 차양 (익사 사이)
    zc = z1 + 1.55
    awning(P, (w1 + 1.2, zc - 0.05), (e0 - 1.1, zc - 0.05), ye - 0.24, 0.8, (0, 1), 0.16)
    awning(P, (w1 + 1.2, zc), (w1 + 1.2, zs + 1.0), ye - 0.22, 0.6, (1, 0), 0.12)
    awning(P, (e0 - 1.1, zc), (e0 - 1.1, zs + 1.0), ye - 0.22, 0.6, (-1, 0), 0.12)
    bw = (e0 - w1) / 7
    for i in (2, 3, 4):
        stairs(P, w1 + bw * (i + 0.5), z1 + 1.3, y, 1.7, (0, 1), 2)
    scrolls(P, [w1 + bw * i for i in range(1, 7)], z1, y + 1.5, 1.55)
    plaque(P, (w1 + e0) / 2, z1 + 0.6, y + h - 0.85, 1.95, 0.66, (0, 1), "plaque1", 0)
    # 뒤쪽 툇마루 난간 + 굴뚝 둘
    P.box(9.6, 0.14, 0.95, "GB_hWood", 7.6, y + 0.42, z0 - 0.45, 0, (4, 0.5), bottom=True)
    rail(P, (2.8, z0 - 0.9), (12.4, z0 - 0.9), y + 0.56, (0, -1))
    chimney(P, 14.4, z0 - 2.2, 2.9, pots=2)
    chimney(P, -0.2, z0 - 2.0, 2.7, red=True, pots=1)
    mark("노락당")


# ───────────────────────── 노안당 (T자: 몸채 + 북동 온돌방 + 남동 영화루) ─────────────────────────
def noandang():
    y, h = 0.95, 3.35
    x0, x1, z0, z1 = 6.8, 24.0, 32.1, 40.0
    xe = 20.55  # 영화루 서쪽 기둥 줄
    zs = 46.1
    xn, zn = 18.2, 25.6
    base(P, x0 - 1.0, x1 + 0.7, z0 - 0.8, z1 + 1.15, y, 3)
    base(P, xe - 0.6, x1 + 0.7, z1, zs + 0.7, 0.62, 2)
    base(P, xn - 0.7, x1 + 0.7, zn - 0.7, z0, y, 3)
    k = dict(y=y, h=h, sill=0.4)
    side(P, (x0, z1), (xe, z1), (0, 1), [(1, "open"), (1, "open"), (1, "door"), (1, "open"), (1, "open"), (1, "door")], last=False, **k)
    side(P, (x0, z0), (x0, z1), (-1, 0), [(2.6, "open"), (2.7, "open"), (2.6, "open")], last=False, **k)
    side(P, (x0, z0), (xn, z0), (0, -1), [(1, "win"), (1, "plank"), (1, "plank"), (1, "door"), (1, "win")], first=False, last=False, **k)
    side(P, (x1, zn), (x1, z1), (1, 0), [(1, "win"), (1, "plaster"), (1, "win"), (1, "plaster"), (1, "win"), (1, "door")], **k)
    side(P, (xn, zn), (xn, z0), (-1, 0), [(1, "win"), (1, "door"), (1, "win")], **k)
    side(P, (xn, zn), (x1, zn), (0, -1), [(1, "plaster"), (1, "win"), (1, "plaster")], first=False, last=False, **k)
    rail(P, (x0 - 0.3, z0 + 0.2), (x0 - 0.3, z1 + 0.3), y + 0.42, (-1, 0), 0.5)
    rail(P, (x0 - 0.3, z1 + 0.3), (x0 + 2.5, z1 + 0.3), y + 0.42, (0, 1), 0.5)
    # 영화루: 꽃무늬 고막이 위로 높인 누마루
    hy, hh = 0.62, 3.68
    for a, b, n, sp in (((xe, z1), (xe, zs), (-1, 0), 4), ((x1, z1), (x1, zs), (1, 0), 4), ((xe, zs), (x1, zs), (0, 1), 2)):
        L = math.dist(a, b)
        quad(P, a, b, hy, hy + 0.95, n, "GB_hPanel", cell_uv("gable", 0.14, 0.12, 0.86, 0.66))
        side(P, a, b, n, [(1, "door" if i % 2 == 0 else "open") for i in range(sp)], hy + 0.95, hh - 0.95, sill=0.12, stone=False, first=n != (0, 1), last=n != (0, 1))
        for i in range(sp + 1):
            t = i / sp
            P.box(0.34, 0.95, 0.34, "GB_hStone", a[0] + (b[0] - a[0]) * t, hy, a[1] + (b[1] - a[1]) * t, 0, (0.12, 0.3))
        o = 0.42
        rail(P, (a[0] + n[0] * o, a[1] + n[1] * o), (b[0] + n[0] * o, b[1] + n[1] * o), hy + 1.0, n, 0.55)
    ye = 4.18
    roof(P, "x", x0 - 1.4, x1 + 1.3, (z0 + z1) / 2, (z1 - z0) / 2 + 1.4, ye, 3.2, lift=0.45, vg=0.46, rw=0.32, ridge=0.45, n=8)
    roof(P, "z", zn - 1.3, 36.0, (xn + x1) / 2, 2.9 + 1.25, ye + 0.02, 2.5, "hipgable", "cut", rw=0.28)
    roof(P, "z", 36.0, zs + 1.35, (xe + x1) / 2, 1.72 + 1.3, ye + 0.02, 2.2, "cut", "hipgable", vg=0.45, rw=0.28)
    zc = z1 + 1.36
    awning(P, (x0 - 0.2, zc), (xe - 1.2, zc), ye - 0.22, 0.75, (0, 1), 0.16)
    awning(P, (x0 - 1.38, 35.5), (x0 - 1.38, z1 + 0.6), ye - 0.22, 0.75, (-1, 0), 0.16)
    bw = (xe - x0) / 6
    for i in (2, 3, 4):
        stairs(P, x0 + bw * (i + 0.5), z1 + 1.15, y, 1.6, (0, 1), 3)
    scrolls(P, [x0 + bw * i for i in range(0, 6)], z1, y + 1.3, 1.4)
    scrolls(P, [32.1 + 5.3, z1], x0, y + 1.3, 1.4, (-1, 0))
    plaque(P, x0 + bw * 3.5, z1 + 0.55, y + h - 0.78, 1.7, 0.6, (0, 1), "plaque1", 1)
    mark("노안당")


# ───────────────────────── 이로당 (ㅁ자, 정면 7칸·측면 7칸 + 서쪽 퇴) ─────────────────────────
def irodang():
    y, h = 0.7, 3.6
    X0, X1, Z0, Z1 = -5.4, 13.0, -40.75, -23.2
    cx0, cx1, cz0, cz1 = -0.8, 8.2, -38.3, -28.42  # 안마당
    base(P, X0 - 0.9, X1 + 0.9, Z0 - 0.8, Z1 + 1.1, y, 2)
    k = dict(y=y, h=h, sill=0.4)
    side(P, (X0, Z1), (X1, Z1), (0, 1), [(1.5, "win"), (3.07, "win"), (2.46, "open"), (2.46, "door"), (2.46, "open"), (2.46, "door"), (2.46, "door"), (1.54, "win")], **k)
    side(P, (X1, Z0), (X1, Z1), (1, 0), [(1, "win"), (1, "door"), (1, "plaster"), (1, "door"), (1, "win"), (1, "door"), (1.13, "plaster")], last=False, **k)
    side(P, (X0, Z0), (X1, Z0), (0, -1), [(1.5, "plaster"), (3.07, "plank"), (2.46, "win"), (2.46, "plank"), (2.46, "win"), (2.46, "plank"), (2.46, "win"), (1.54, "plaster")], last=False, **k)
    side(P, (X0, Z0), (X0, Z1), (-1, 0), [(1, "win"), (1, "plaster"), (1, "door2"), (1, "win"), (1, "plaster"), (1, "door2"), (1, "win"), (1, "plaster")], first=False, last=False, **k)
    # 안마당 쪽
    P.faceup([(cx0, 0.72, cz1), (cx1, 0.72, cz1), (cx1, 0.72, cz0), (cx0, 0.72, cz0)], "GB_hSand", [(0, 0), (2, 0), (2, 2), (0, 2)])
    side(P, (cx0, cz1), (cx1, cz1), (0, -1), [(1, "door"), (1, "open"), (1, "open"), (1, "door")], **k)
    side(P, (cx0, cz0), (cx1, cz0), (0, 1), [(1, "door2"), (1, "plank"), (1, "plank"), (1, "door2")], **k)
    side(P, (cx0, cz0), (cx0, cz1), (1, 0), [(1, "door"), (1, "win"), (1, "plank"), (1, "door")], first=False, last=False, **k)
    side(P, (cx1, cz0), (cx1, cz1), (-1, 0), [(1, "door"), (1, "win"), (1, "win"), (1, "door")], first=False, last=False, **k)
    ye = 4.15
    zf = (cz1 + Z1) / 2
    roof(P, "x", X0 - 1.35, X1 + 1.35, zf, 2.61 + 1.35, ye, 2.85, lift=0.4, vg=0.48, rw=0.32, ridge=0.45)
    roof(P, "z", Z0 - 1.3, zf, (cx1 + X1) / 2, 2.4 + 1.3, ye + 0.02, 2.65, "hipgable", "cut", rw=0.28)
    roof(P, "z", Z0 - 1.3, zf, (X0 + cx0) / 2, 2.3 + 1.25, ye + 0.02, 2.45, "hip", "cut", rw=0.28)
    roof(P, "x", (X0 + cx0) / 2, (cx1 + X1) / 2, (Z0 + cz0) / 2, 1.22 + 1.28, ye + 0.02, 1.75, "cut", "cut", rw=0.28)
    zc = Z1 + 1.32
    awning(P, (X0 - 0.4, zc), (X1 - 1.6, zc), ye - 0.22, 0.7, (0, 1), 0.15)
    awning(P, (X0 - 1.32, Z0 + 0.5), (X0 - 1.32, Z1), ye - 0.22, 0.6, (-1, 0), 0.13)
    awning(P, (X1 + 1.32, Z0 + 0.5), (X1 + 1.32, Z1 - 1), ye - 0.22, 0.6, (1, 0), 0.13)
    for x in (2.7, 5.1, 7.6):
        stairs(P, x, Z1 + 1.1, y, 1.6, (0, 1), 3)
    xs = [X0 + 1.5, X0 + 4.57] + [X0 + 4.57 + 2.46 * i for i in range(1, 6)]
    scrolls(P, xs, Z1, y + 1.35, 1.5)
    plaque(P, X0 + 4.57 + 2.46 * 2, Z1 + 0.55, y + h - 0.78, 1.7, 0.6, (0, 1), "plaque2", 0)
    chimney(P, 1.8, -31.5, 4.6, 0.8, 0.8, pots=2, y=0.7)
    chimney(P, X0 - 2.3, -35.5, 3.0)
    chimney(P, X1 + 2.4, -33.5, 3.0)
    chimney(P, 3.0, Z0 - 2.3, 2.8)
    # 앞마당: 이름 새긴 돌 물확
    P.box(2.3, 1.0, 1.25, "GB_hStone", -2.6, 0, -20.4, 0, (0.7, 0.3), top=False)
    P.faceup([(-3.75, 0.95, -19.8), (-1.45, 0.95, -19.8), (-1.45, 0.95, -21.0), (-3.75, 0.95, -21.0)], "GB_dark")
    for dx, dz, w, d in ((0, 0.55, 2.3, 0.15), (0, -0.55, 2.3, 0.15), (1.07, 0, 0.16, 0.95), (-1.07, 0, 0.16, 0.95)):
        P.box(w, 0.1, d, "GB_hStone", -2.6 + dx, 0.95, -20.4 + dz, 0, (0.4, 0.05))
    mark("이로당")


# ───────────────────────── 복도각 + 북행각 (이로당 ↔ 노락당) ─────────────────────────
def raised_corridor():
    # 복도각: 돌기둥 위로 올린 복도, 밑은 검은 벽돌, 가운데 아치문
    x0, x1 = 11.5, 13.9
    fy = 1.15
    segs = [(-23.6, -17.4, 0.0), (-17.4, -14.4, 0.5), (-14.4, -10.2, 0.0)]
    for z0, z1, up in segs:
        n = max(1, round((z1 - z0) / 2.1))
        for x, nx in ((x0, -1), (x1, 1)):
            gate = up > 0
            for i in range(n):
                a, b = z0 + (z1 - z0) * i / n, z0 + (z1 - z0) * (i + 1) / n
                if not gate:
                    panel(P, (x, a), (x, b), 0, fy, (nx, 0), "brick", (0, 0.45, 1, 0.95))
            if gate:
                for a, b in ((z0, z0 + 0.75), (z1 - 0.75, z1)):
                    panel(P, (x, a), (x, b), 0, fy + up, (nx, 0), "brick", (0, 0.45, 0.4, 1))
                panel(P, (x, z0 + 0.75), (x, z1 - 0.75), 0, fy + up, (nx * -1, 0), "gate", (0, 0, 1, 0.8))
            side(P, (x, z0), (x, z1), (nx, 0), [(1, ("open", "door")[(i + (up > 0)) % 2]) for i in range(n)], fy + up, 2.25, post=0.18, sill=0.1, stone=False)
            for i in range(n + 1):
                P.box(0.3, fy + up, 0.3, "GB_hStone", x, 0, z0 + (z1 - z0) * i / n, 0, (0.1, 0.35))
        roof(P, "z", z0 - (0.35 if up else 0), z1 + (0.35 if up else 0), (x0 + x1) / 2, 1.2 + 0.85, fy + up + 2.2, 1.15, "gable", "gable", lift=0.12, flare=0.08, rw=0.24, over=0.8, n=5, ridge=0.3)
    mark("복도각")


def north_corridor():
    bx0, bx1, bz0, bz1 = 2.2, 20.5, -10.0, -6.55
    y, h = 0.35, 3.0
    base(P, bx0 - 0.5, bx1 + 0.4, bz0 - 0.5, bz1 + 0.6, y, 1)
    body(P, bx0, bx1, bz0, bz1, y, h, sill=0.3,
         s=[(1, "plaster"), (1, "door2"), (1, "plank"), (1, "door2"), (1, "plank"), (1, "door2"), (1, "plaster"), (1, "door2")],
         n=[(1, "plaster"), (1, "win"), (1, "plaster"), (1, "win"), (1, "plaster"), (1, "win"), (1, "plaster"), (1, "win")],
         w=[(1, "plaster"), (1, "win")], e=[(1, "win"), (1, "plaster")])
    roof(P, "x", bx0 - 0.9, bx1 + 0.8, (bz0 + bz1) / 2, 1.72 + 1.0, 3.3, 1.6, "gable", "gable", lift=0.2, flare=0.12, rw=0.28, over=1.0)
    # 북행각 ↔ 노락당 북동 돌출을 잇는 채
    body(P, 17.4, 20.4, bz1, -2.0, 0.35, 3.1, sill=0.3, w=[(1, "door"), (1, "door")], e=[(1, "win"), (1, "win")])
    roof(P, "z", bz1 - 1.6, -0.6, 18.9, 1.5 + 0.9, 3.45, 1.35, "cut", "cut", rw=0.26, over=0.9)
    mark("북행각")


# ───────────────────────── 남행각 + 노락당과 잇는 채 + 서쪽 문간채 ─────────────────────────
def south_row():
    x0, x1, z0, z1 = -9.4, 21.6, 20.5, 23.9
    y, h = 0.35, 2.85
    base(P, x0 - 0.3, x1 + 0.5, z0 - 0.6, z1 + 0.6, y, 1)
    yard = [(1, k) for k in ("door2", "plank", "door", "plank", "door2", "door", "plank", "door", "door2", "plank", "door", "door2", "plank")]
    south = [(1, k) for k in ("plaster", "gate", "plaster", "win", "plaster", "plaster", "win", "plaster", "plaster", "win", "plaster", "plaster", "win")]
    side(P, (x0, z1), (x1, z1), (0, 1), south, y, h, sill=0.3)
    side(P, (x0, z0), (x1, z0), (0, -1), yard, y, h, sill=0.3)
    side(P, (x1, z0), (x1, z1), (1, 0), [(1, "plaster"), (1, "win")], y, h, sill=0.3, first=False, last=False)
    ye = 3.12
    roof(P, "x", x0 - 0.8, x1 + 0.9, (z0 + z1) / 2, 1.7 + 1.1, ye, 1.6, "gable", "gable", lift=0.2, flare=0.12, rw=0.28, over=1.05)
    # 서쪽 끝 낮은 문간채 (우진각)
    wx, wz0, wz1 = -15.3, 22.2, 25.0
    side(P, (wx, wz0), (wx, wz1), (-1, 0), [(1, "plaster")], 0.2, 2.6, sill=0.35)
    side(P, (wx, wz1), (x0, wz1), (0, 1), [(1, "win"), (1, "plaster"), (1, "plaster")], 0.2, 2.6, sill=0.35, first=False)
    side(P, (wx, wz0), (x0, wz0), (0, -1), [(1, "plaster"), (1, "door2"), (1, "plaster")], 0.2, 2.6, sill=0.35, first=False, last=False)
    side(P, (x0, z1), (x0, wz1), (1, 0), [(1, "plaster")], 0.2, 2.6, sill=0.35, first=False, last=False)
    base(P, wx - 0.4, x0, wz0 - 0.4, wz1 + 0.4, 0.2, 1)
    roof(P, "x", wx - 0.8, x0 + 0.8, 23.6, 1.4 + 0.75, 2.78, 1.3, "hip", "cut", lift=0.28, flare=0.15, rw=0.26, over=0.75, n=6)
    # 서쪽 잇는 채 (중문): 노락당 서익 ↔ 남행각
    zn = 14.0
    c = -1.05
    side(P, (c - 1.05, zn), (c - 1.05, z0), (-1, 0), [(1, "plaster"), (1.2, "gate"), (1, "plaster")], y, h, sill=0.3)
    side(P, (c + 1.05, zn), (c + 1.05, z0), (1, 0), [(1, "door"), (1.2, "gate"), (1, "door")], y, h, sill=0.3)
    base(P, c - 1.5, c + 1.5, 15.0, z0, y, 1)
    roof(P, "z", zn - 0.1, 22.2, c, 1.05 + 0.9, ye + 0.02, 1.15, "gable", "cut", lift=0.12, flare=0.05, rw=0.26, over=0.85, n=5)
    # 동쪽 잇는 채
    e0, e1 = 16.9, 21.3
    side(P, (e0, zn), (e0, z0), (-1, 0), [(1, "door"), (1, "door2"), (1, "door")], y, h, sill=0.3)
    side(P, (e1, zn), (e1, z0), (1, 0), [(1, "win"), (1, "plaster"), (1, "win")], y, h, sill=0.3)
    base(P, e0 - 0.6, e1 + 0.5, 15.0, z0, y, 1)
    roof(P, "z", zn - 0.1, 22.2, (e0 + e1) / 2, 2.2 + 1.05, ye + 0.02, 1.55, "gable", "cut", lift=0.12, flare=0.05, rw=0.26, over=1.0, n=6)
    mark("남행각")


# ───────────────────────── 노안당 서쪽 행각 ─────────────────────────
def noan_west_row():
    x0, x1, z0, z1 = -3.55, -0.55, 31.2, 42.6
    y, h = 0.3, 2.8
    base(P, x0 - 0.4, x1 + 0.4, z0 - 0.4, z1 + 0.4, y, 1)
    side(P, (x0, z0), (x0, z1), (-1, 0), [(1, "gate"), (1, "plaster"), (1, "win"), (1, "plaster"), (1, "win")], y, h, sill=0.3)
    side(P, (x1, z0), (x1, z1), (1, 0), [(1, "gate"), (1, "door2"), (1, "plank"), (1, "door2"), (1, "plank")], y, h, sill=0.3)
    side(P, (x0, z0), (x1, z0), (0, -1), [(1, "plaster")], y, h, sill=0.3, first=False, last=False)
    roof(P, "z", z0 - 0.8, z1 + 0.7, (x0 + x1) / 2, 1.5 + 0.95, 3.0, 1.45, "gable", "gable", lift=0.2, flare=0.1, rw=0.26, over=0.9)
    side(P, (x0 + 0.2, z1), (x0 + 0.2, 48.0), (-1, 0), [(1, "plaster"), (1, "win"), (1, "plaster")], 0.2, 2.4, sill=0.3)
    side(P, (x1 - 0.2, z1), (x1 - 0.2, 48.0), (1, 0), [(1, "door2"), (1, "plaster"), (1, "door2")], 0.2, 2.4, sill=0.3)
    side(P, (x0 + 0.2, 48.0), (x1 - 0.2, 48.0), (0, 1), [(1, "plaster")], 0.2, 2.4, sill=0.3, first=False, last=False)
    roof(P, "z", z1 - 0.6, 48.8, (x0 + x1) / 2, 1.3 + 0.8, 2.5, 1.2, "cut", "gable", lift=0.18, flare=0.1, rw=0.24, over=0.8, n=5)
    wall(P, (-3.2, 23.9), (-3.2, 30.8), 1.75, "sago")
    mark("노안당 서쪽 행각")


# ───────────────────────── 길가 행각과 대문 ─────────────────────────
def street_row():
    x0, x1 = -50.0, -43.7
    cx = (x0 + x1) / 2
    zg0, zg1 = 31.8, 35.2  # 대문 칸
    parts = [(-27.5, 3.3, 2.75, 1.85), (3.3, zg0, 3.1, 2.0), (zg1, 37.8, 3.1, 2.0)]
    for z0, z1, h, H in parts:
        n = max(1, round((z1 - z0) / 2.65))
        base(P, x0 - 0.35, x1 + 0.35, z0, z1, 0.3, 1)
        side(P, (x0, z0), (x0, z1), (-1, 0), [(1, "street" if i % 2 == 0 else "street0") for i in range(n)], 0.3, h, stone=False)
        side(P, (x1, z0), (x1, z1), (1, 0), [(1, ("plank", "door2", "plaster", "door2")[i % 4]) for i in range(n)], 0.3, h, sill=0.3)
        roof(P, "z", z0 - (0.9 if z0 < -20 else 0.15), z1 + (0.9 if z1 > 36 else 0.0), cx, 3.15 + 1.15, 0.3 + h - 0.1, H, "gable", "gable" if z1 > 36 or z1 < 5 else "cut", lift=0.22, flare=0.12, rw=0.28, over=1.1)
    for z, nz, kinds in ((-27.5, -1, ("street0", "street", "street0")), (37.8, 1, ("street0", "street", "street0"))):
        side(P, (x0, z), (x1, z), (0, nz), [(1, k) for k in kinds], 0.3, 2.75, stone=False, first=False, last=False)
    # 마당 쪽으로 내민 작은 가로채
    side(P, (x1, 16.0), (-41.9, 16.0), (0, -1), [(1, "plaster")], 0.3, 3.1, sill=0.3, first=False)
    side(P, (x1, 19.8), (-41.9, 19.8), (0, 1), [(1, "plaster")], 0.3, 3.1, sill=0.3, first=False)
    side(P, (-41.9, 16.0), (-41.9, 19.8), (1, 0), [(1, "door2"), (1, "plank")], 0.3, 3.1, sill=0.3, first=False, last=False)
    roof(P, "x", cx, -40.8, 17.9, 1.9 + 1.0, 3.32, 1.75, "cut", "gable", lift=0.2, flare=0.12, rw=0.26, over=1.0)
    # 대문: 옆채보다 높은 지붕, 열어 둔 두 짝 널문
    gh = 4.35
    for x in (x0, x1):
        for z in (zg0, zg1):
            P.box(0.34, gh, 0.34, "GB_hWood", x, 0.05, z)
            P.box(0.7, 0.35, 0.7, "GB_hStone", x, 0, z, 0, (0.2, 0.12))
        P.box(0.3, 0.4, zg1 - zg0, "GB_hWood", x, gh - 0.35, (zg0 + zg1) / 2)
        P.box(0.22, 0.24, zg1 - zg0, "GB_hWood", x, gh - 1.25, (zg0 + zg1) / 2)
        quad(P, (x, zg0), (x, zg1), gh - 1.01, gh - 0.35, (-1 if x == x0 else 1, 0), "GB_hPanel", cell_uv("plank"))
    for z, nz in ((zg0, 1), (zg1, -1)):
        quad(P, (x0, z + nz * 0.05), (x1, z + nz * 0.05), 0.1, gh - 0.4, (0, nz), "GB_hPanel", cell_uv("plaster"))
        # 안쪽으로 연 문짝
        quad(P, (x0 + 1.2, z + nz * 0.2), (x0 + 2.85, z + nz * 0.2), 0.15, 3.05, (0, nz), "GB_hPanel", cell_uv("gate", 0, 0, 0.5, 1))
    P.box(x1 - x0 + 0.7, 0.1, zg1 - zg0, "GB_hTop", cx, 0, (zg0 + zg1) / 2)
    for z in (zg0, zg1):  # 옆채 위로 솟은 벽
        P.box(x1 - x0, 1.3, 0.12, "GB_hWood", cx, 3.2, z)
    roof(P, "z", zg0 - 1.05, zg1 + 1.05, cx, 3.15 + 1.25, gh - 0.02, 1.95, "hipgable", "hipgable", lift=0.32, flare=0.2, vg=0.3, rw=0.3, over=1.15, ridge=0.45)
    plaque(P, x0 - 0.32, (zg0 + zg1) / 2, gh - 1.05, 2.1, 0.78, (-1, 0), "plaque2", 1, 0.2)
    wall(P, (-49.6, 38.0), (-49.6, 45.4), 2.0, "sago")
    mark("길가 행각·대문")


# ───────────────────────── 수직사 + 남쪽 담 ─────────────────────────
def sujiksa():
    x0, x1, z0, z1 = -48.6, -28.0, 45.6, 50.2
    y, h = 0.45, 3.0
    base(P, x0 - 0.7, x1 + 0.6, z0 - 1.0, z1 + 0.4, y, 1)
    side(P, (x0, z0), (x1, z0), (0, -1), [(1, k) for k in ("door", "door", "plank", "door", "open", "door", "plank", "door")], y, h, sill=0.42)
    side(P, (x0, z1), (x1, z1), (0, 1), [(1, k) for k in ("street0", "street", "street0", "street", "street0", "street", "street0", "street")], y, h, stone=False)
    side(P, (x0, z0), (x0, z1), (-1, 0), [(1, "street"), (1, "street0")], y, h, first=False, last=False, stone=False)
    side(P, (x1, z0), (x1, z1), (1, 0), [(1, "door2"), (1, "plaster")], y, h, first=False, last=False)
    P.box(x1 - x0 - 0.4, 0.1, 0.75, "GB_hWood", (x0 + x1) / 2, y + 0.36, z0 - 0.42, 0, (8, 0.4), bottom=True)
    roof(P, "x", x0 - 1.1, x1 + 1.1, (z0 + z1) / 2, 2.35 + 1.2, y + h - 0.1, 2.25, lift=0.35, vg=0.45, rw=0.28, over=1.15)
    # 동쪽 끝에 남북으로 붙은 작은 채
    ax0, ax1, az0, az1 = -27.2, -22.6, 46.4, 51.0
    side(P, (ax0, az0), (ax1, az0), (0, -1), [(1, "door2"), (1, "plaster")], 0.2, 2.7, sill=0.3)
    side(P, (ax1, az0), (ax1, az1), (1, 0), [(1, "plaster"), (1, "win")], 0.2, 2.7, sill=0.3, first=False)
    side(P, (ax0, az1), (ax1, az1), (0, 1), [(1, "plaster"), (1, "win")], 0.2, 2.7, sill=0.3, last=False)
    side(P, (ax0, z1), (ax0, az1), (-1, 0), [(1, "plaster")], 0.2, 2.7, sill=0.3, first=False, last=False)
    roof(P, "z", az0 - 0.9, az1 + 0.7, (ax0 + ax1) / 2, 2.3 + 0.85, 2.82, 1.55, "gable", "gable", lift=0.2, flare=0.1, rw=0.26, over=0.85, n=5)
    wall(P, (ax1, 50.8), (WU, 50.8), 1.9, "sago")
    mark("수직사·남쪽 담")


# ───────────────────────── 북서쪽 ㄱ자 전시관, 북쪽 두 채 (윤곽은 OSM) ─────────────────────────
def north_houses():
    # 전시관
    x0, x1, z0, z1 = -33.6, -17.5, -35.2, -30.0
    xw, zs = -30.4, -26.0
    y, h = 0.45, 3.3
    base(P, x0 - 0.7, x1 + 0.7, z0 - 0.7, z1 + 0.7, y, 1)
    base(P, x0 - 0.7, xw + 0.6, z1, zs + 0.6, y, 1)
    side(P, (xw, z1), (x1, z1), (0, 1), [(1, k) for k in ("plank", "door2", "plank", "door2", "plank")], y, h)
    side(P, (x0, z0), (x1, z0), (0, -1), [(1, k) for k in ("plaster", "win", "plaster", "win", "plaster", "win", "plaster")], y, h)
    side(P, (x1, z0), (x1, z1), (1, 0), [(1, "plaster"), (1, "win")], y, h, first=False, last=False)
    side(P, (x0, z0), (x0, zs), (-1, 0), [(1, "plaster"), (1, "win"), (1, "plaster"), (1, "win")], y, h, first=False)
    side(P, (xw, z1), (xw, zs), (1, 0), [(1, "door2"), (1, "win")], y, h, first=False)
    side(P, (x0, zs), (xw, zs), (0, 1), [(1, "win"), (1, "win")], y, h, first=False, last=False)
    roof(P, "x", x0 - 1.1, x1 + 1.2, (z0 + z1) / 2, 2.6 + 1.2, 3.65, 2.35, lift=0.35, vg=0.5, rw=0.3, over=1.15)
    roof(P, "z", (z0 + z1) / 2, zs + 1.0, (x0 + xw) / 2, 1.6 + 0.95, 3.5, 1.55, "cut", "hipgable", lift=0.25, vg=0.5, rw=0.26, over=0.9)
    # ㄷ자 채
    k = dict(y=0.5, h=3.2, sill=0.35)
    X0, X1, Z0 = -8.7, 11.9, -59.9
    xw, xe, zm, zs = -4.7, 6.5, -56.4, -50.8
    base(P, X0 - 0.6, X1 + 0.6, Z0 - 0.6, zm + 0.6, 0.5, 1)
    base(P, X0 - 0.6, xw + 0.6, zm, zs + 0.6, 0.5, 1)
    base(P, xe - 0.6, X1 + 0.6, zm, zs + 0.6, 0.5, 1)
    side(P, (X0, Z0), (X1, Z0), (0, -1), [(1, q) for q in ("plaster", "win", "plank", "win", "plank", "win", "plank", "plaster")], **k)
    side(P, (xw, zm), (xe, zm), (0, 1), [(1, q) for q in ("door", "open", "open", "door")], **k)
    side(P, (X0, Z0), (X0, zs), (-1, 0), [(1, q) for q in ("plaster", "win", "plaster", "win")], first=False, **k)
    side(P, (X1, Z0), (X1, zs), (1, 0), [(1, q) for q in ("plaster", "win", "plaster", "win")], first=False, **k)
    side(P, (xw, zm), (xw, zs), (1, 0), [(1, "door"), (1, "door2")], first=False, **k)
    side(P, (xe, zm), (xe, zs), (-1, 0), [(1, "door"), (1, "door2")], first=False, **k)
    side(P, (X0, zs), (xw, zs), (0, 1), [(1, "win")], first=False, last=False, **k)
    side(P, (xe, zs), (X1, zs), (0, 1), [(1, "win"), (1, "win")], first=False, last=False, **k)
    roof(P, "x", X0 - 1.0, X1 + 1.0, (Z0 + zm) / 2, 1.75 + 1.1, 3.6, 1.95, rw=0.28, over=1.05)
    roof(P, "z", (Z0 + zm) / 2, zs + 1.0, (X0 + xw) / 2, 2.0 + 1.0, 3.62, 1.95, "cut", "hipgable", rw=0.26, over=0.95)
    roof(P, "z", (Z0 + zm) / 2, zs + 1.0, (xe + X1) / 2, 2.7 + 1.0, 3.62, 1.95, "cut", "hipgable", rw=0.26, over=0.95)
    # ㅡ자 채
    base(P, -7.2, 12.6, -71.4, -65.8, 0.5, 1)
    body(P, -6.6, 12.0, -70.7, -66.5, 0.5, 3.1,
         s=[(1, q) for q in ("door", "door2", "door", "open", "door", "door2", "door")], n=[(1, q) for q in ("plaster", "win", "plaster", "win", "plaster", "win", "plaster")],
         e=[(1, "win"), (1, "plaster")], w=[(1, "plaster"), (1, "win")], sill=0.35)
    roof(P, "x", -7.7, 13.1, -68.6, 2.1 + 1.05, 3.5, 2.1, rw=0.28, over=1.05)
    mark("전시관·북쪽 채")


# ───────────────────────── 담·일각문·우물·정자 ─────────────────────────
def walls_and_yard():
    u = -15.6
    # 앞마당과 안채 사이 긴 담: 북쪽은 사괴석, 남쪽은 붉은 꽃담
    wall(P, (u, -30.0), (u, -16.2), 1.85, "sago")
    wall(P, (u, -13.4), (u, -5.3), 1.85, "sago")
    wall(P, (u, -5.3), (u, 22.6), 1.85, "red", tw=3.2)
    # 일각문
    for z in (-16.0, -13.6):
        P.box(0.24, 2.9, 0.24, "GB_hWood", u, 0, z)
        P.box(0.5, 0.25, 0.5, "GB_hStone", u, 0, z, 0, (0.15, 0.1))
    P.box(0.2, 0.22, 2.6, "GB_hWood", u, 2.5, -14.8)
    for sg in (1, -1):
        quad(P, (u + sg * 0.03, -15.9), (u + sg * 0.03, -13.7), 0.1, 2.5, (sg, 0), "GB_hPanel", cell_uv("gate"))
    roof(P, "z", -16.8, -12.8, u, 1.15, 2.85, 0.75, "gable", "gable", lift=0.15, flare=0.05, rw=0.22, over=0.6, n=4, ridge=0.28)
    # 우물 (앞마당 북쪽 둥근 돌, 이로당 동쪽 네모 돌)
    P.cyl(1.0, 1.0, 0.65, 14, "GB_hStone", -37.8, 0, -30.4, top=False)
    P.cyl(0.72, 0.72, 0.66, 14, "GB_dark", -37.8, 0, -30.4)
    P.box(1.7, 0.6, 1.7, "GB_hStone", 20.6, 0, -30.0, 0, (0.5, 0.2))
    P.box(1.5, 0.08, 1.5, "GB_hWood", 20.6, 0.6, -30.0)
    # 대문 안쪽 작은 정자 (모임지붕)
    px, pz = -40.4, 39.4
    for dx in (-1, 1):
        for dz in (-1, 1):
            P.box(0.18, 2.4, 0.18, "GB_hWood", px + dx * 1.15, 0.1, pz + dz * 1.15)
    P.box(2.8, 0.45, 2.8, "GB_hWood", px, 0.05, pz, 0, (1, 0.2))
    roof(P, "x", px - 1.95, px + 1.95, pz, 1.95, 2.45, 1.25, "hip", "hip", lift=0.2, flare=0.12, rw=0.2, over=0.7, n=5, ridge=0.25)
    # 노락당 뒤뜰 석함 모양 받침돌, 앞마당 나무 둘레 돌
    for x, z in ((-38.6, 7.7), (-36.3, 16.1), (-38.7, 23.2), (-12.9, 33.5), (-18.6, 5.6)):
        P.cyl(1.5, 1.5, 0.22, 6, "GB_hStone", x, 0, z, smooth=False)
        P.cyl(1.25, 1.25, 0.24, 6, "GB_earth", x, 0, z)
    mark("담·마당")


def trees():
    for i, (x, z, h) in enumerate(((-10.1, -2.1, 8.5), (-8.8, 7.5, 9.0), (-6.2, 12.6, 8.0), (-9.3, -11.1, 9.5), (-8.9, -18.4, 8.5), (-12.6, 2.6, 9.0), (-12.8, 10.6, 8.6), (-11.8, 17.2, 7.6),
                                    (-12.6, -6.0, 8.8), (-17.9, 43.0, 6.6), (-13.6, 45.0, 7.2), (-20.0, 46.6, 6.0), (-8.6, 46.8, 6.8), (-11.8, -25.0, 8.4), (-12.4, -34.0, 8.6), (-10.6, -47.0, 8.0),
                                    (-1.5, -47.0, 7.6), (7.5, -47.2, 7.8), (18.5, -44.0, 8.0), (22.5, -34.0, 7.6), (24.4, -14.0, 7.0))):
        pine(P, x, 0, z, h, seed=i * 3 + 1, lean=0.12 + 0.05 * (i % 3))
    for i, (x, z, h) in enumerate(((-38.6, 7.7, 10.5), (-36.3, 16.1, 10.0), (-38.7, 23.2, 10.0), (-12.9, 33.5, 11.5), (-18.6, 5.6, 8.0), (-19.6, -24.6, 7.0))):
        broadleaf(P, x, 0, z, h, seed=i * 2 + 1)
    # 양관 둘레
    for i, (x, z, h) in enumerate(((31.6, 20.0, 7.5), (32.0, 6.0, 7.0), (31.8, -6.0, 8.0), (37.5, 31.0, 7.0), (57.0, 32.0, 7.0), (32.4, 33.0, 7.5), (44.0, -12.0, 7.0), (56.0, -10.0, 7.5))):
        pine(P, x, mound_y(x, z) - 0.2, z, h, seed=i * 5 + 2, lean=0.1)
    for i, (x, z, r) in enumerate(((30.0, 14.0, 1.1), (31.0, 25.0, 1.3), (30.4, -1.0, 1.0), (34.6, 37.5, 1.5), (40.5, 36.5, 1.2), (45.0, 41.0, 1.7), (51.5, 37.0, 1.3), (57.5, 41.0, 1.6), (62.0, 36.0, 1.3),
                                    (31.0, 41.0, 1.5), (31.5, -15.0, 1.4), (38.0, -16.0, 1.3), (48.0, -17.0, 1.6), (59.0, -13.0, 1.2), (42.0, 32.0, 0.9), (53.6, 32.0, 0.9), (37.0, 45.0, 1.3), (52.0, 45.5, 1.4))):
        puff(P, x, mound_y(x, z) + r * 0.55, z, r * 1.2, r * 0.85, r, i * 7 + 5, "GB_hPine" if i % 3 else "GB_leaf", n=7)
    mark("나무")


# ───────────────────────── 양관 언덕 + 옹벽 ─────────────────────────
TOP = 3.1
WU = 27.8  # 옹벽 줄


def wall_h(z):
    pts = ((-37, 0.6), (-24, 2.4), (-18, 2.9), (0, 2.8), (6, 1.8), (40, 1.6), (50.8, 1.2))
    if z <= pts[0][0]:
        return pts[0][1]
    for (a, ha), (b, hb) in zip(pts, pts[1:]):
        if z <= b:
            return ha + (hb - ha) * (z - a) / (b - a)
    return pts[-1][1]


def smooth(t):
    t = max(0.0, min(1.0, t))
    return t * t * (3 - 2 * t)


def mound_y(x, z):
    k = smooth((x - WU) / 5.0)
    y = wall_h(z) + (TOP - wall_h(z)) * k
    y *= 1 - smooth((x - 62.5) / 6.5)
    y *= 1 - smooth((z - 33.5) / 14.0)
    y *= smooth((z + 34.0) / 24.0)
    return y


def mound():
    xs = [WU, 30.2, 31.8, 33.6, 40, 48, 56, 62.5, 64.6, 66.8, 69]
    zs = [-36, -31, -26, -21, -16, -10, -4, 0, 3, 6, 12, 18, 24, 30, 33.5, 37, 41, 45, 50.6]
    for i in range(len(xs) - 1):
        for j in range(len(zs) - 1):
            q = [(xs[i], zs[j]), (xs[i + 1], zs[j]), (xs[i + 1], zs[j + 1]), (xs[i], zs[j + 1])]
            flat = xs[i] >= 33.5 and xs[i + 1] <= 62.6 and zs[j] >= -4.1 and zs[j + 1] <= 33.6
            pts = [(x, mound_y(x, z) - (0.0 if mound_y(x, z) > 0.03 else 0.3), z) for x, z in q]
            if flat:
                pts = [(x, TOP, z) for x, z in q]
            P.faceup(pts, "GB_hSand" if flat else "GB_hSlope", [(x / 6, z / 6) for x, z in q])
    # 옹벽: 화강석
    zz = [-37, -30, -24, -18, -9, 0, 3, 6, 14, 22, 30, 40, 50.8]
    s = 0.0
    for a, b in zip(zz, zz[1:]):
        ha, hb = wall_h(a) + 0.12, wall_h(b) + 0.12
        v0, v1 = 1 - 3 / 4 + 0.006, 1 - 2 / 4 - 0.006
        P.face([(WU, 0, a), (WU, 0, b), (WU, hb, b), (WU, ha, a)], "GB_hWall",
               [(s / 3.2, v0), ((s + b - a) / 3.2, v0), ((s + b - a) / 3.2, v0 + (v1 - v0) * min(1, hb / 3.6)), (s / 3.2, v0 + (v1 - v0) * min(1, ha / 3.6))])
        P.beam((WU + 0.12, ha - 0.02, a), (WU + 0.12, hb - 0.02, b), 0.42, 0.16, "GB_hStone", uvlen=3.2)
        s += b - a
    mark("언덕·옹벽")


# ───────────────────────── 양관 (2층 석조, 프랑스 르네상스풍) ─────────────────────────
def lime(a, b, y0, y1, n, uvh=2.4):
    L = math.dist(a, b)
    quad(P, a, b, y0, y1, n, "GB_hLime", [(0, y0 / uvh), (L / uvh, y0 / uvh), (L / uvh, y1 / uvh), (0, y1 / uvh)])


def lbox(w, h, d, x, y, z, ry=0.0):
    P.box(w, h, d, "GB_hLime", x, y, z, ry, (max(0.2, w / 2.4), max(0.05, h / 2.4)), bottom=True)


def cornice(x0, x1, z0, z1, y, h, out, sides="snew"):
    if "s" in sides:
        lbox(x1 - x0 + 2 * out, h, out + 0.05, (x0 + x1) / 2, y, z1 + out / 2)
    if "n" in sides:
        lbox(x1 - x0 + 2 * out, h, out + 0.05, (x0 + x1) / 2, y, z0 - out / 2)
    if "e" in sides:
        lbox(out + 0.05, h, z1 - z0, x1 + out / 2, y, (z0 + z1) / 2)
    if "w" in sides:
        lbox(out + 0.05, h, z1 - z0, x0 - out / 2, y, (z0 + z1) / 2)


def arcade(a, b, y0, y1, spring, n, k, pier, depth, rail_kind):
    """a→b 벽 한 층에 아치 k개 뚫린 로지아: 앞면·홍예 안쪽 면·뒤 벽(문)·바닥 난간"""
    rx, rz = n[1], -n[0]
    if (b[0] - a[0]) * rx + (b[1] - a[1]) * rz < 0:
        a, b = b, a
    L = math.dist(a, b)
    d = ((b[0] - a[0]) / L, (b[1] - a[1]) / L)
    at = lambda s, o=0.0: (a[0] + d[0] * s + n[0] * o, a[1] + d[1] * s + n[1] * o)  # noqa: E731
    w = (L - pier * (k + 1)) / k
    seg = 8

    def f(s0, y0_, s1, y0b, s1t, y1b, s0t, y1a, o=0.0):
        q = [(s0, y0_), (s1, y0b), (s1t, y1b), (s0t, y1a)]
        P.face([(*(lambda p: (p[0], y, p[1]))(at(s, o)),) for s, y in q], "GB_hLime", [(s / 2.4, y / 2.4) for s, y in q])

    for i in range(k + 1):
        s = i * (w + pier)
        f(s, y0, s + pier, y0, s + pier, y1, s, y1)
        for ss, sg in ((s, -1), (s + pier, 1)):
            p, q = at(ss), at(ss, -depth)
            if 0 < i < k or (i == 0 and sg > 0) or (i == k and sg < 0):
                P.face2([(p[0], y0, p[1]), (q[0], y0, q[1]), (q[0], y1, q[1]), (p[0], y1, p[1])], "GB_hLime", [(0, 0), (0.4, 0), (0.4, 1), (0, 1)])
        lb = at(s + pier / 2, 0.05)
        lbox(pier + 0.16, 0.16, 0.3, lb[0], spring - 0.16, lb[1], math.atan2(-d[1], d[0]))
    r = w / 2
    for i in range(k):
        s0 = pier + i * (w + pier)
        c = s0 + r
        pts = [(c - r * math.cos(math.pi * j / seg), spring + r * math.sin(math.pi * j / seg)) for j in range(seg + 1)]
        for (sa, ya), (sb, yb) in zip(pts, pts[1:]):
            f(sa, ya, sb, yb, sb, y1, sa, y1)
            p0, p1, q0, q1 = at(sa), at(sb), at(sa, -0.5), at(sb, -0.5)
            P.face2([(p0[0], ya, p0[1]), (p1[0], yb, p1[1]), (q1[0], yb, q1[1]), (q0[0], ya, q0[1])], "GB_hLime", [(0, 0), (0.2, 0), (0.2, 0.2), (0, 0.2)])
        # 난간
        p, q = at(s0, -0.12), at(s0 + w, -0.12)
        if rail_kind == "stone":
            P.beam((p[0], y0 + 0.72, p[1]), (q[0], y0 + 0.72, q[1]), 0.24, 0.14, "GB_hLime")
            P.beam((p[0], y0, p[1]), (q[0], y0, q[1]), 0.24, 0.12, "GB_hLime")
            m = max(3, round(w / 0.42))
            for j in range(m):
                t = (j + 0.5) / m
                P.cyl(0.075, 0.05, 0.6, 5, "GB_hLime", p[0] + (q[0] - p[0]) * t, y0 + 0.12, p[1] + (q[1] - p[1]) * t, top=False)
        elif rail_kind:
            P.beam((p[0], y0 + 0.7, p[1]), (q[0], y0 + 0.7, q[1]), 0.07, 0.06, "GB_hTrim")
            m = max(4, round(w / 0.3))
            for j in range(m):
                t = (j + 0.5) / m
                P.beam((p[0] + (q[0] - p[0]) * t, y0, p[1] + (q[1] - p[1]) * t), (p[0] + (q[0] - p[0]) * t, y0 + 0.7, p[1] + (q[1] - p[1]) * t), 0.035, 0.035, "GB_hTrim")
        # 안쪽 문
        m = at(c, -depth + 0.04)
        dd = w * 0.32
        quad(P, (m[0] - d[0] * dd, m[1] - d[1] * dd), (m[0] + d[0] * dd, m[1] + d[1] * dd), y0, spring + r * 0.45, n, "GB_hPanel", cell_uv("yang", 0.0, 0.0, 0.5, 1.0))
    q0, q1 = at(0, -depth), at(L, -depth)
    quad(P, q0, q1, y0, y1, n, "GB_white", None)
    P.faceup([(*(lambda p: (p[0], y0, p[1]))(at(0, 0)),), (*(lambda p: (p[0], y0, p[1]))(at(L, 0)),), (*(lambda p: (p[0], y0, p[1]))(at(L, -depth)),), (*(lambda p: (p[0], y0, p[1]))(at(0, -depth)),)], "GB_hLime")
    t = [at(0), at(L), at(L, -depth), at(0, -depth)]
    P.face2([(p[0], y1 - 0.02, p[1]) for p in t], "GB_white")


def window(x, z, y, w, h, n, arched=False):
    ry = math.atan2(n[0], n[1])
    P.push(ry, x, 0, z)
    lbox(w + 0.5, 0.16, 0.2, 0, y - 0.16, 0.06)
    lbox(w + 0.6, 0.2, 0.24, 0, y + h, 0.08)
    for sx in (-1, 1):
        lbox(0.2, h, 0.14, sx * (w / 2 + 0.1), y, 0.05)
    if not arched:  # 작은 세모 박공
        P.face([(-w / 2 - 0.35, y + h + 0.2, 0.2), (w / 2 + 0.35, y + h + 0.2, 0.2), (0, y + h + 0.62, 0.2)], "GB_hLime", [(0, 0), (0.6, 0), (0.3, 0.2)])
    P.face([(-w / 2, y, 0.04), (w / 2, y, 0.04), (w / 2, y + h, 0.04), (-w / 2, y + h, 0.04)], "GB_hPanel", cell_uv("yang", 0.5, 0, 1, 1))
    P.pop()


def mansard(x0, x1, z0, z1, y, h, ins, crown=0.5, ov=0.35):
    """가파른 지붕 + 납작한 꼭대기 + 쇠 장식"""
    a = [(x0 - ov, z1 + ov), (x1 + ov, z1 + ov), (x1 + ov, z0 - ov), (x0 - ov, z0 - ov)]
    b = [(x0 + ins, z1 - ins), (x1 - ins, z1 - ins), (x1 - ins, z0 + ins), (x0 + ins, z0 + ins)]
    P.box(x1 - x0 + 2 * ov, 0.34, z1 - z0 + 2 * ov, "GB_hTrim", (x0 + x1) / 2, y - 0.34, (z0 + z1) / 2, bottom=True)
    m = 4
    ring = []
    for i in range(m + 1):
        t = i / m
        q = 1 - (1 - t) ** 1.35  # 살짝 오목
        ring.append([(p[0] + (r[0] - p[0]) * t, y + h * (0.72 * q + 0.28 * t), p[1] + (r[1] - p[1]) * t) for p, r in zip(a, b)])
    for lo, hi in zip(ring, ring[1:]):
        for i in range(4):
            j = (i + 1) % 4
            ln = math.dist(lo[i], lo[j])
            P.face([lo[i], lo[j], hi[j], hi[i]], "GB_hSlate", [(0, lo[i][1] / 2.4), (ln / 2.4, lo[j][1] / 2.4), (ln / 2.4, hi[j][1] / 2.4), (0, hi[i][1] / 2.4)])
    for i in range(4):
        for lo, hi in zip(ring, ring[1:]):
            P.beam(lo[i], hi[i], 0.16, 0.08, "GB_hTrim")
    w, d = b[1][0] - b[0][0], b[0][1] - b[2][1]
    cx, cz = (x0 + x1) / 2, (z0 + z1) / 2
    P.box(w + 0.3, crown * 0.6, d + 0.3, "GB_hTrim", cx, y + h, cz)
    P.box(w + 0.7, 0.12, d + 0.7, "GB_hTrim", cx, y + h + crown * 0.6, cz, bottom=True)
    P.push(0, cx, y + h + crown * 0.6 + 0.12, cz)
    q = [(-w / 2, 0, d / 2), (w / 2, 0, d / 2), (w / 2, 0, -d / 2), (-w / 2, 0, -d / 2)]
    k = 0.45 if min(w, d) < 5 else 0.75
    t = [(p[0] * (1 - k), min(w, d) * 0.16, p[2] * (1 - k)) for p in q]
    for i in range(4):
        j = (i + 1) % 4
        P.face([q[i], q[j], t[j], t[i]], "GB_hSlate", [(0, 0), (1, 0), (0.8, 0.5), (0.2, 0.5)])
    P.faceup(t, "GB_hTrim")
    tw, td = t[1][0] - t[0][0], t[0][2] - t[2][2]
    ty = t[0][1]
    for sx in range(5):  # 쇠 장식 울
        for sz in (-1, 1):
            P.beam((-tw / 2 + tw * sx / 4, ty, sz * td / 2), (-tw / 2 + tw * sx / 4, ty + 0.55, sz * td / 2), 0.05, 0.05, "GB_hTrim")
    for sz in (-1, 1):
        P.beam((-tw / 2, ty + 0.32, sz * td / 2), (tw / 2, ty + 0.32, sz * td / 2), 0.05, 0.05, "GB_hTrim")
    P.pop()


def oculus(x, y, z, n, s=1.0):
    """지붕의 둥근 창"""
    ry = math.atan2(n[0], n[1])
    P.push(ry, x, y, z)
    P.box(1.5 * s, 0.3 * s, 1.2 * s, "GB_hTrim", 0, 0, -0.35 * s)
    m = 10
    ring = [(0.62 * s * math.cos(math.pi * i / m), 0.3 * s + 0.85 * s * math.sin(math.pi * i / m)) for i in range(m + 1)]
    P.face([(px, py, 0.2 * s) for px, py in ring], "GB_hTrim")
    P.face([(0.36 * s * math.cos(2 * math.pi * i / 12), 0.62 * s + 0.36 * s * math.sin(2 * math.pi * i / 12), 0.23 * s) for i in range(12)], "GB_hSlate", [(0.5, 0.5)] * 12)
    for (ax_, ay), (bx, by) in zip(ring, ring[1:]):
        P.face2([(ax_, ay, 0.2 * s), (bx, by, 0.2 * s), (bx, by, -1.0 * s), (ax_, ay, -1.0 * s)], "GB_hTrim")
    P.pop()


def yanggwan():
    P.push(math.radians(-3.1), 47.65, TOP, 11.9)
    X, ZN, ZS = 11.6, -11.6, 9.4
    pv, zp = 5.1, 11.6  # 앞 두 모서리 채: |x| pv..X+0.2, 앞면 zp
    g0, f1, ev, pe = 1.15, 5.75, 10.2, 10.9
    seg = 0.0
    # 바닥 허리(지하층) + 벽
    for a, b, n in (((-X, ZN), (X, ZN), (0, -1)), ((X, ZN), (X, zp), (1, 0)), ((-X, ZN), (-X, zp), (-1, 0)), ((-pv, ZS), (pv, ZS), (0, 1))):
        lime(a, b, 0, ev, n)
        L = math.dist(a, b)
    for sx in (-1, 1):
        o, i_ = sx * X, sx * pv
        lime((i_, ZS - 0.1), (i_, zp), 0, pe, (-sx, 0))
        lime((i_, zp), (o, zp), 0, g0, (0, 1))
        arcade((i_, zp), (o, zp), g0, f1 - 0.35, 3.3, (0, 1), 2, 0.5, 2.0, "stone")
        lime((i_, zp), (o, zp), f1 - 0.35, f1 + 0.15, (0, 1))
        arcade((i_, zp), (o, zp), f1 + 0.15, ev - 0.5, 7.95, (0, 1), 2, 0.5, 2.0, "iron")
        lime((i_, zp), (o, zp), ev - 0.5, pe, (0, 1))
        lime((o, 4.6), (o, zp), ev, pe, (sx, 0))
        x0, x1 = min(i_, o), max(i_, o)
        cornice(x0, x1, 4.6, zp, f1 - 0.2, 0.28, 0.18, "s" + ("e" if sx > 0 else "w"))
        cornice(x0, x1, 4.6, zp, pe - 0.55, 0.2, 0.16, "s" + ("e" if sx > 0 else "w"))
        cornice(x0, x1, 4.6, zp, g0 - 0.12, 0.16, 0.1, "s" + ("e" if sx > 0 else "w"))
        mansard(x0, x1, 4.6, zp, pe + 0.3, 3.0, 2.0, 0.6)
        oculus((x0 + x1) / 2, pe + 1.1, zp - 0.35, (0, 1))
        oculus(o - sx * 0.35, pe + 1.1, (4.6 + zp) / 2, (sx, 0))
    cornice(-X, X, ZN, 4.6, f1 - 0.2, 0.28, 0.16, "new")
    cornice(-X, X, ZN, 4.6, ev - 0.45, 0.2, 0.14, "new")
    cornice(-X, X, ZN, 4.6, g0 - 0.12, 0.16, 0.1, "new")
    # 창
    for sx in (-1, 1):
        n = (sx, 0)
        for z in (-9.6, -6.6, -2.4, 0.0, 2.4):
            window(sx * X, z, 2.0, 1.05, 2.0, n)
            window(sx * X, z, 6.6, 1.05, 2.0, n)
        for z in (6.9, 9.4):
            window(sx * X, z, 2.0, 1.0, 2.0, n)
            window(sx * X, z, 6.6, 1.0, 2.0, n)
    for x in (-9.4, -6.6, -3.0, 0.0, 3.0, 6.6, 9.4):
        window(x, ZN, 2.0, 1.05, 2.0, (0, -1))
        window(x, ZN, 6.6, 1.05, 2.0, (0, -1))
    for sx in (-1, 1):
        window(sx * 4.2, ZS, 6.5, 0.95, 2.0, (0, 1))
        window(sx * 4.2, ZS, 1.9, 0.95, 1.9, (0, 1))
    # 북서쪽 굽은 박공 벽
    for sx, z0, z1 in ((-1, ZN, -4.6),):
        c = (z0 + z1) / 2
        hw = (z1 - z0) / 2
        prof = [(-hw, 0), (hw, 0), (hw, 1.0), (hw * 0.72, 1.15), (hw * 0.55, 1.9), (hw * 0.2, 2.35), (-hw * 0.2, 2.35), (-hw * 0.55, 1.9), (-hw * 0.72, 1.15), (-hw, 1.0)]
        for off in (0.12, -0.35):
            P.face2([(sx * (X + off), ev + q, c + p) for p, q in prof], "GB_hLime", [(p / 2.4, q / 2.4) for p, q in prof])
        for (p0, q0), (p1, q1) in zip(prof[2:], prof[3:]):
            P.beam((sx * (X - 0.1), ev + q0 - 0.05, c + p0), (sx * (X - 0.1), ev + q1 - 0.05, c + p1), 0.62, 0.18, "GB_hLime")
    # 큰 지붕: 가파른 동판 지붕, 꼭대기에 낮은 지붕
    mansard(-X, X, ZN, 6.2, ev + 0.3, 3.7, 5.2, 0.5)
    oculus(-X + 1.2, ev + 1.4, -1.0, (-1, 0), 0.9)
    oculus(X - 1.2, ev + 1.4, -1.0, (1, 0), 0.9)
    # 가운데 정면: 쌍기둥(이오니아) + 둥근 지붕창
    P.box(2 * pv, 0.34, 3.6, "GB_hTrim", 0, ev - 0.04, ZS - 1.4, bottom=True)
    P.face([(-pv, ev + 0.3, ZS + 0.35), (pv, ev + 0.3, ZS + 0.35), (pv, ev + 3.6, ZS - 3.0), (-pv, ev + 3.6, ZS - 3.0)], "GB_hSlate", [(0, 0), (4, 0), (4, 2), (0, 2)])
    for x in (-2.75, -2.15, 2.15, 2.75):
        P.cyl(0.27, 0.23, 3.3, 10, "GB_hLime", x, f1 + 0.45, ZS + 0.42, top=False)
        lbox(0.68, 0.26, 0.6, x, f1 + 3.75, ZS + 0.42)
        lbox(0.7, 0.3, 0.6, x, f1 + 0.15, ZS + 0.42)
    lbox(6.9, 0.55, 0.85, 0, f1 + 4.0, ZS + 0.4)
    P.box(7.3, 0.2, 1.3, "GB_hTrim", 0, ev + 0.32, ZS + 0.3, bottom=True)
    quad(P, (-0.95, ZS + 0.06), (0.95, ZS + 0.06), f1 + 0.2, f1 + 3.4, (0, 1), "GB_hPanel", cell_uv("yang", 0, 0, 0.5, 1))
    # 지붕창
    zf = ZS + 0.35
    yb = ev + 0.5
    P.box(1.5, 2.1, 2.6, "GB_hTrim", 0, yb, zf - 1.35)
    quad(P, (-0.55, zf + 0.0), (0.55, zf + 0.0), yb + 0.25, yb + 1.85, (0, 1), "GB_hPanel", cell_uv("yang", 0.5, 0, 1, 1))
    m = 8
    dome = [(0.95 * math.cos(math.pi * i / m), yb + 2.1 + 0.95 * math.sin(math.pi * i / m)) for i in range(m + 1)]
    P.face([(px, py, zf) for px, py in dome], "GB_hTrim")
    for (ax_, ay), (bx, by) in zip(dome, dome[1:]):
        P.face2([(ax_, ay, zf), (bx, by, zf), (bx, by, zf - 2.6), (ax_, ay, zf - 2.6)], "GB_hTrim")
    P.cyl(0.14, 0.02, 0.7, 6, "GB_hTrim", 0, yb + 3.0, zf - 0.3)
    for sx in (-1, 1):  # 양옆 부채꼴 장식
        fan = [(sx * 0.75, yb)] + [(sx * (0.75 + 1.75 * math.cos(t)), yb + 1.35 * math.sin(t)) for t in [math.pi / 2 * i / 6 for i in range(7)]]
        P.face2([(px, py, zf - 0.05) for px, py in fan], "GB_hTrim")
        for (ax_, ay), (bx, by) in zip(fan[1:], fan[2:]):
            P.face2([(ax_, ay, zf - 0.05), (bx, by, zf - 0.05), (bx, by, zf - 1.2), (ax_, ay, zf - 1.2)], "GB_hTrim")
    for sx in (-1, 1):  # 흰 굴뚝
        P.box(1.0, 1.8, 0.7, "GB_white", sx * 3.9, ev + 0.9, ZS - 1.2)
    # 앞 현관(포치): 큰 아치 셋 + 위 발코니
    px, pz0, pz1, ph = 3.3, ZS, 14.9, 5.55
    arcade((-px, pz1), (px, pz1), 0.35, ph - 0.7, 3.05, (0, 1), 1, 1.65, 5.3, None)
    for sx in (-1, 1):
        arcade((sx * px, pz0), (sx * px, pz1), 0.35, ph - 0.7, 3.05, (sx, 0), 1, 1.35, 0.7, None)
    for a, b, n in (((-px, pz1), (px, pz1), (0, 1)), ((px, pz0), (px, pz1), (1, 0)), ((-px, pz0), (-px, pz1), (-1, 0))):
        lime(a, b, ph - 0.7, ph + 0.2, n)
        lime(a, b, 0, 0.35, n)
    cornice(-px, px, pz0, pz1, ph - 0.1, 0.24, 0.26, "sew")
    P.faceup([(-px, ph + 0.2, pz1), (px, ph + 0.2, pz1), (px, ph + 0.2, pz0), (-px, ph + 0.2, pz0)], "GB_hLime")
    hk.balustrade(P, [(-px, ph + 0.2, pz0 + 0.2), (-px, ph + 0.2, pz1), (px, ph + 0.2, pz1), (px, ph + 0.2, pz0 + 0.2)], 0.95, 1.65, mat="GB_hLime", post=0.45)
    P.box(5.2, 0.17, 1.4, "GB_hLime", 0, 0, pz1 + 0.6)
    P.pop()
    mark("양관")


def ground():
    """마당: 마사토. 가장자리는 1m 내려 지도 땅과 이어지게"""
    poly = [(-50.0, -44.4), (-13.6, -45.4), (-13.8, -75.3), (22.4, -75.0), (24.0, -45.0), (WU, -37.0), (WU, 50.6), (-50.0, 51.4)]
    P.prism(poly, -1.0, 0.03, "GB_hStone", None, 3.0)
    n = len(poly)
    # 오목한 꼴이라 세 덩어리로
    for q in ([(-50.0, -44.4), (-13.6, -45.4), (24.0, -45.0), (WU, -37.0), (WU, 50.6), (-50.0, 51.4)], [(-13.6, -45.4), (-13.8, -75.3), (22.4, -75.0), (24.0, -45.0)]):
        P.faceup([(x, 0.03, z) for x, z in q], "GB_hSand", [(x / 6, z / 6) for x, z in q])
    mark("마당")


ground()
# 채마다 제 치수로 지은 뒤 항공사진에서 잰 자리로 옮김 (동, 남)
for build, dx, dz in ((norakdang, -0.8, 0.6), (noandang, -1.3, 1.2), (irodang, -0.9, -0.8), (raised_corridor, -1.2, -0.3), (north_corridor, -1.1, 0.0), (south_row, 0.0, 1.0), (noan_west_row, -0.95, 1.5)):
    P.push(0, dx, 0, dz)
    build()
    P.pop()
street_row()
sujiksa()
north_houses()
walls_and_yard()
mound()
yanggwan()
trees()

if "--parts" in sys.argv:
    last = 0
    for nm, c in LOG:
        print(f"{nm}: {c - last}면")
        last = c
P.finish()
hk.export(OUT)
pack(OUT)
