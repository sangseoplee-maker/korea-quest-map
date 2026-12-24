"""
창덕궁 후원 부용지 일곽 · 창경궁 대온실 모형 (Blender 파이썬 bpy) → public/models/changdeok-garden.glb

실행: pip install bpy && python3 scripts/blender/changdeok_garden.py
공용 도구(지붕·몸채·난간·나무·연못·전각)는 hanok_kit.py. 좌표·재질 규칙은 gyeongbok_pavilions.py와 같음
(three 좌표 x=동, y=위, z=남, 미터 / 재질 GB_<이름> → map/gyeongbokHalls.ts gbMaterials).

노드 (원점 = 지도 OSM 윤곽 가운데, 노드 안 좌표는 그 일곽의 축에 맞춰 돌린 것 — 지도에서 ry만큼 돌려 놓음):
 - Buyongji: 부용지 연못 호안·둥근 섬 + 부용정 + 영화당 + 어수문·취병 + 화계(꽃 계단) + 주합루 + 서향각 + 나무
   원점 = 부용지 물 윤곽 가운데 (경복궁 지역 x≈916.1, z≈-491.1), x축 = 연못 긴 변(동쪽이 22° 북쪽으로 돈 쪽), z = 남
 - BuyongjiWater·BuyongjiGround: 디오라마 창에서만 (지도엔 지도 물·땅이 있음)
 - Daeonsil: 창경궁 대온실 (원점 = OSM 본채 네모 가운데 x≈1018.4, z≈-633.6, x축 = 긴 변) + 앞뜰 정원
 - DaeonsilGround: 디오라마 창에서만

모양 근거 (한국민족문화대백과·위키백과 글 설명과 지도 OSM 윤곽 — 이 작업 공간에서는 사진 서버 접속이 막혀 글과 윤곽으로 맞춤)
- 부용지: 동서 34.5m·남북 29.4m 방형 연못(지도 윤곽 41.8×28m를 따름), 가운데 지름 9m 둥근 섬(소나무), 장대석 호안.
- 부용정: 연못 남쪽 가, 十자 평면(정면 5칸·측면 4칸·배면 3칸), 북쪽 칸이 연못 안 팔각 돌기둥 2개 위로 나옴(바닥 한 단 높음),
  가는 원기둥·2익공, 사분합 창호, 쪽마루 + 계자난간(연못 쪽은 한 단 높게), 겹처마 팔작이 十자로 겹침.
- 주합루: 연못 북쪽 언덕 위 2층 누각(아래층 규장각), 정면 5칸·측면 4칸 팔작(OSM 18×14m). 앞에 3단 화계, 어수문(가운데 큰 문)과
  양옆 작은 문, 문 좌우로 대나무를 엮은 취병(생울타리). 서향각은 주합루 왼쪽(서쪽)에서 동쪽을 봄. 영화당은 연못 동쪽에서 서쪽을 봄.
- 대온실: 1909년, 정면 33m·측면 14.65m·높이 10.5m, 주철·목재 뼈대에 유리, 흰색 가는 부재, 외벽 아래 화강석.
  관광공사 사진 대조: 우진각 유리지붕 두 겹(사이에 채광창 층), 용마루 꽃 장식, 칸마다 엇갈린 창살·별꼴 교창·빗살띠,
  남쪽 가운데와 동쪽 끝 박공 현관, 뒤(북) 흰 널벽 덧칸(OSM 윤곽 그대로). 앞뜰은 서양식 화단과 둥근 분수대.
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hanok_kit import *  # noqa: E402,F403

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "public", "models", "changdeok-garden.glb")


def rail(P, pts, y, h=0.85, closed=False, skip=(), mat="GB_column", top="GB_wood"):
    """계자난간을 점들(x, z)을 따라 — 바깥은 다각형 감김으로 (pts는 반시계/시계 상관없이 단순 다각형 둘레)"""
    n = len(pts)
    area = sum(pts[i][0] * pts[(i + 1) % n][1] - pts[(i + 1) % n][0] * pts[i][1] for i in range(n))
    sg = 1 if area > 0 else -1
    for i in range(n if closed else n - 1):
        if i in skip:
            continue
        a, c = pts[i], pts[(i + 1) % n]
        yy = y(a, c) if callable(y) else y
        ln = math.hypot(c[0] - a[0], c[1] - a[1])
        dx, dz = (c[0] - a[0]) / ln, (c[1] - a[1]) / ln
        ox, oz = -dz * sg, dx * sg  # 바깥쪽
        hh = h(a, c) if callable(h) else h
        k = max(1, round(ln / 1.2))
        for j in range(k + 1):
            px, pz = a[0] + (c[0] - a[0]) * j / k, a[1] + (c[1] - a[1]) * j / k
            P.beam((px, yy, pz), (px + ox * 0.16, yy + hh, pz + oz * 0.16), 0.08, 0.08, mat)
        P.beam((a[0] + ox * 0.16, yy + hh, a[1] + oz * 0.16), (c[0] + ox * 0.16, yy + hh, c[1] + oz * 0.16), 0.12, 0.1, top)
        P.beam((a[0], yy + 0.1, a[1]), (c[0], yy + 0.1, c[1]), 0.1, 0.16, mat)
        P.beam((a[0] + ox * 0.07, yy + hh * 0.5, a[1] + oz * 0.07), (c[0] + ox * 0.07, yy + hh * 0.5, c[1] + oz * 0.07), 0.05, 0.2, "GB_lattice")


def shrub(P, x, y, z, r, mat="GB_leaf", seed=0.0):
    P.cyl(r, r * 0.8, r * 0.9, 7, mat, x, y, z, phase=seed)
    P.cyl(r * 0.8, r * 0.2, r * 0.6, 7, mat, x, y + r * 0.9, z, phase=seed, top=False)


def ground_rect(G, x0, x1, z0, z1, y=-0.02, mat="GB_earth", edge=()):
    """디오라마 창 바닥 조각 (edge: 받침 가장자리로 흙 옆면을 내릴 변 n·s·w·e)"""
    G.faceup([(x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1)], mat, [(x0 / 6, z0 / 6), (x1 / 6, z0 / 6), (x1 / 6, z1 / 6), (x0 / 6, z1 / 6)])
    sides = {"n": ((x0, z0), (x1, z0)), "s": ((x1, z1), (x0, z1)), "w": ((x0, z1), (x0, z0)), "e": ((x1, z0), (x1, z1))}
    for e in edge:
        a, b = sides[e]
        G.face2([(a[0], y, a[1]), (b[0], y, b[1]), (b[0], -1.0, b[1]), (a[0], -1.0, a[1])], mat, [(0, 0), (1, 0), (1, 0.2), (0, 0.2)])


# ═════════════════════════ 부용지 일곽 ═════════════════════════
B = Part("Buyongji")
BW = Part("BuyongjiWater")
BG = Part("BuyongjiGround")

# 연못 (지도 물 윤곽, 노드 좌표)
POND = [(-20.39, -13.97), (-19.21, 13.98), (21.37, 13.55), (18.23, -13.56)]
pond(B, BW, BG, POND, margin=10)
# 둘레 땅 고리(연못 네모 + 10m) 바깥을 디오라마 받침까지 채움 — 고리 바깥 네모: x -30.4..31.4, z -24..24
RX0, RX1, RZ0, RZ1 = -30.39, 31.37, -23.97, 23.98
ground_rect(BG, -50, 52, -74, RZ0, edge="nwe")
ground_rect(BG, -50, 52, RZ1, 30, edge="swe")
ground_rect(BG, -50, RX0, RZ0, RZ1, edge="w")
ground_rect(BG, RX1, 52, RZ0, RZ1, edge="e")

# 둥근 섬 (지름 9m) + 소나무
ISLE = [(4.5 * math.cos(2 * math.pi * k / 20), 4.5 * math.sin(2 * math.pi * k / 20)) for k in range(20)]
B.prism(ISLE, -1.3, 0.25, "GB_ashlar", "GB_grass", 1.4)
for k in range(20):
    a, b = ISLE[k], ISLE[(k + 1) % 20]
    B.beam((a[0], 0.25, a[1]), (b[0], 0.25, b[1]), 0.5, 0.12, "GB_granite")
pine(B, 0.3, 0.25, -0.4, 7.5, seed=3, lean=0.25)
shrub(B, -2.2, 0.25, 1.6, 0.8)
shrub(B, 2.4, 0.25, 1.2, 0.7, seed=1.3)

# ───── 부용정 (十자 정자, 북쪽 칸이 연못 안으로) ─────
BX, BZ = 0.5, 16.4  # 정자 가운데 (연못 남쪽 가: 노드 z≈13.7)
B.push(0.0, BX, 0.0, BZ)
EDGE = 13.7 - BZ  # 정자 좌표로 연못 가 (≈ -2.7)
FL, FLN = 1.1, 1.5  # 마루 높이 (연못 쪽 칸은 한 단 높게)
# 기단 (뭍 쪽 十자)
for x0, x1, z0, z1 in [(-4.4, 4.4, EDGE, 3.2), (-6.6, 6.6, -2.4, 2.4), (-2.5, 2.5, 3.0, 5.5)]:
    B.box(x1 - x0, 0.6, z1 - z0, "GB_granite", (x0 + x1) / 2, 0, (z0 + z1) / 2, 0, ((x1 - x0) / 1.6, 0.6 / 0.45))
# 연못 안 팔각 돌기둥 둘 + 뭍 가 돌기둥 받침
for sx in (-1, 1):
    B.cyl(0.42, 0.38, 2.4, 8, "GB_granite", sx * 2.4, -1.3, -4.5, phase=math.pi / 8)
    B.cyl(0.42, 0.38, 2.4, 8, "GB_granite", sx * 2.4, -1.3, EDGE - 0.4, phase=math.pi / 8)
B.cyl(0.42, 0.38, 2.4, 8, "GB_granite", 0, -1.3, -4.5, phase=math.pi / 8)
# 쪽마루 (기둥 밖 0.7m) — 연못 쪽 칸은 한 단 높게
E = 0.7
B.box(8.6, 0.3, 3.3 + E, "GB_floor", 0, FLN - 0.3, -5.0 - E + (3.3 + E) / 2, 0, (4, 2))
B.box(7.2 + 2 * E, 0.3, 4.8 + E + 0.6, "GB_floor", 0, FL - 0.3, (-2.4 + 2.4 + E + 0.6) / 2 - 0.3, 0, (4, 2))
B.box(11.6 + 2 * E, 0.3, 3.2 + 2 * E, "GB_floor", 0, FL - 0.3, 0, 0, (5, 2))
B.box(3.2 + 2 * E, 0.3, 2.2 + E, "GB_floor", 0, FL - 0.3, 2.4 + (2.2 + E) / 2, 0, (2, 1))
B.box(8.4, FL - 0.3 - 0.6, 7.0, "GB_dark", 0, 0.6, 0.4)  # 마루 밑 그늘
# 몸채: 가운데 3×2칸, 동·서 날개 1칸, 남쪽 1칸, 북쪽(연못) 3칸
CT = 3.8  # 기둥 머리
hall(B, [-3.6, -1.2, 1.2, 3.6], [-2.4, 0.0, 2.4], FL, CT - FL, 0.17, "door", "door", "door", 0.3)
for sx in (-1, 1):
    hall(B, sorted([sx * 3.6, sx * 5.8]), [-1.6, 1.6], FL, CT - FL, 0.17, "door", "door", "door", 0.3)
hall(B, [-1.6, 1.6], [2.4, 4.6], FL, CT - FL, 0.17, "door", "door", "door", 0.3)
hall(B, [-3.6, -1.2, 1.2, 3.6], [-5.0, -2.4], FLN, CT - FLN, 0.17, "window", "window", "window", 0.3)
B.box(7.0, CT - FL - 0.3, 4.4, "GB_dark", 0, FL, 0)
# 계자난간 (十자 쪽마루 둘레, 남쪽 들머리는 비움)
OUTL = [(-4.3, -5.7), (4.3, -5.7), (4.3, -2.3), (6.5, -2.3), (6.5, 2.3), (4.3, 2.3), (4.3, 3.1), (2.3, 3.1), (2.3, 5.3), (-2.3, 5.3),
        (-2.3, 3.1), (-4.3, 3.1), (-4.3, 2.3), (-6.5, 2.3), (-6.5, -2.3), (-4.3, -2.3)]
rail(B, OUTL, lambda a, c: FLN if max(a[1], c[1]) <= -2.3 else FL, h=lambda a, c: 1.0 if max(a[1], c[1]) <= -2.3 else 0.75, closed=True, skip={8})
steps(B, 0, 0.6, 5.5, FL - 0.6, 2.4, 1)
# 지붕: 동서 팔작 + 남북 팔작이 十자로 겹치고, 연못 쪽 칸 위에 낮은 팔작 하나 더
ro1 = dict(A=7.0, B=3.5, L=4.4, H=2.3, type="hipgable", vg=0.55, lift=0.5, flare=0.45, t=0.36, rw=0.26)
roof(B, ro1, (0, eave_y(ro1, 2.4, CT + 0.3), 0))
ro2 = dict(A=6.2, B=2.8, L=3.8, H=2.3, type="hipgable", vg=0.55, lift=0.5, flare=0.45, t=0.36, rw=0.26)
B.push(math.pi / 2, 0, 0, -0.2)
roof(B, ro2, (0, eave_y(ro1, 2.4, CT + 0.3), 0))
B.pop()
ro3 = dict(A=4.8, B=2.2, L=3.2, H=1.7, type="hipgable", vg=0.55, lift=0.45, flare=0.4, t=0.34, rw=0.24)
roof(B, ro3, (0, eave_y(ro3, 1.3, CT + 0.3) - 0.35, -3.8))
B.pop()

# ───── 영화당 (연못 동쪽, 서쪽을 봄) 정면 5칸·측면 3칸 팔작 ─────
jeongak("Yeonghwadang", 13.0, 10.0, 5, 3, 3.6, 1.0, 0.5, 4.4, 0, over=1.6, back="window", P=B, at=(31.2, 0.0, -12.3), ry=-math.pi / 2)

# ───── 화계 언덕 (3단 꽃 계단 + 주합루·서향각 마당) ─────
AX = 1.5  # 어수문·주합루 축
TOPY = 4.2
TX0, TX1 = -31.0, 17.0  # 마당 동서
TZ0, TZF = -62.0, -36.5  # 마당 북쪽 끝 · 남쪽 끝(화계 맨 위 단)
TER = [(-26.0, 1.4), (-29.5, 2.8), (-33.0, 4.2)]  # (단 앞면 z, 단 높이)
# 화계 단 (장대석 옹벽 + 잔디·꽃밭 윗면)
zs_ = [t[0] for t in TER] + [TZF]
for i, (zf, h) in enumerate(TER):
    zb = TZ0
    h0 = TER[i - 1][1] if i else 0.0
    B.box(TX1 - TX0, h - h0, zf - zb, "GB_ashlar", (TX0 + TX1) / 2, h0, (zf + zb) / 2, 0, ((TX1 - TX0) / 1.6, (h - h0) / 0.45))
    B.box(TX1 - TX0 - 0.2, 0.06, abs(zs_[i + 1] - zf) - 0.4, "GB_grass", (TX0 + TX1) / 2, h, (zf + zs_[i + 1]) / 2 - 0.2, 0, (8, 1))
    # 단 앞 갓돌
    B.box(TX1 - TX0, 0.14, 0.5, "GB_granite", (TX0 + TX1) / 2, h - 0.1, zf - 0.2, 0, ((TX1 - TX0) / 2, 0.3))
    # 꽃나무·화초 (가운데 계단은 비움)
    x = TX0 + 1.4
    k = 0
    while x < TX1 - 1.0:
        if abs(x - AX) > 2.6:
            if k % 3 == 1:
                shrub(B, x, h, zf - 1.4, 0.55, "GB_flower", seed=k * 0.7)
            else:
                shrub(B, x, h, zf - 1.3, 0.65 if k % 2 else 0.5, "GB_leaf", seed=k * 0.9)
        x += 1.7
        k += 1
    # 가운데 돌계단
    steps(B, AX, h0, zf, h - h0, 3.0, 1)
# 마당 (주합루·서향각) 윗면
B.box(TX1 - TX0 - 0.2, 0.06, TZF - TZ0 - 0.2, "GB_earth", (TX0 + TX1) / 2, TOPY, (TZF + TZ0) / 2, 0, (10, 6))
# 언덕 옆·뒤 잔디 비탈 (마당 끝에서 땅까지)
top = [(TX0, TOPY, TZF), (TX0, TOPY, TZ0), (TX1, TOPY, TZ0), (TX1, TOPY, TZF)]
bot = [(TX0 - 6.0, 0.0, TZF), (TX0 - 6.0, 0.0, TZ0 - 8.0), (TX1 + 6.0, 0.0, TZ0 - 8.0), (TX1 + 6.0, 0.0, TZF)]
for i in range(3):  # 서·북·동 비탈 (남쪽은 화계 — 화계 양 끝은 장대석 옆면 그대로)
    a, b = top[i], top[i + 1]
    c, d = bot[i + 1], bot[i]
    B.face2([a, b, c, d], "GB_grass", [(0, 0), (4, 0), (4, 1), (0, 1)])
for sx, x0 in ((-1, TX0), (1, TX1)):  # 비탈 앞 끝 세모
    B.face2([(x0, TOPY, TZF), (x0 + sx * 6.0, 0.0, TZF), (x0, 0.0, TZF)], "GB_grass", [(0, 1), (1, 0), (0, 0)])

# ───── 어수문·작은 문 둘·취병 ─────
GZ = -22.4
B.box(5.0, 0.35, 2.6, "GB_granite", AX, 0, GZ, 0, (3, 0.5))


def gate(P, x, w, h, big):
    for sx in (-1, 1):
        for sz in (-1, 1) if big else (0,):
            P.cyl(0.2, 0.18, h, 8, "GB_column", x + sx * w / 2, 0.35, GZ + sz * 0.55, top=False)
    P.box(w - 0.3, h - 0.9, 0.12, "GB_door", x, 0.35, GZ)  # 붉은 판문
    P.box(w + 0.4, 0.45, 1.5 if big else 0.6, "GB_band", x, 0.35 + h - 0.45, GZ, 0, (2, 1))
    if big:
        P.box(w + 0.6, 0.45, 1.7, "GB_bracket", x, 0.35 + h, GZ, 0, (2, 1))
        ro = dict(A=w / 2 + 1.3, B=1.9, L=w / 2 * 0.6, H=1.7, type="hipgable", vg=0.55, lift=0.6, flare=0.55, t=0.35, rw=0.26)
        roof(P, ro, (x, 0.35 + h + 0.45 + 0.1, GZ))
    else:
        ro = dict(A=w / 2 + 0.8, B=1.2, L=w / 2 + 0.8, H=1.0, type="gable", lift=0.2, flare=0.2, t=0.3, rw=0.22)
        roof(P, ro, (x, 0.35 + h + 0.4, GZ))


gate(B, AX, 3.4, 3.1, True)
gate(B, AX - 4.8, 1.8, 2.3, False)
gate(B, AX + 4.8, 1.8, 2.3, False)
for x0, x1 in [(-17.5, AX - 5.9), (AX - 3.7, AX - 2.0), (AX + 2.0, AX + 3.7), (AX + 5.9, 20.0)]:
    B.box(x1 - x0, 1.9, 0.8, "GB_hedge", (x0 + x1) / 2, 0, GZ, 0, ((x1 - x0) / 1.5, 1))
    B.beam((x0, 1.95, GZ), (x1, 1.95, GZ), 0.9, 0.1, "GB_wood")

# ───── 주합루 (2층 누각, 아래층 규장각) ─────
JX, JZ = 2.1, -44.4
B.push(0.0, JX, TOPY, JZ)
jxs = bays(14.6, 5)
jzs = bays(10.2, 4, 1.0)
bw, bd = 14.6 + 2.4, 10.2 + 2.4
B.box(bw, 0.8, bd, "GB_granite", 0, 0, 0, 0, (bw / 1.6, 0.8 / 0.45))
B.box(bw + 0.2, 0.14, bd + 0.2, "GB_stoneLight", 0, 0.7, 0)
steps(B, 0, 0, bd / 2, 0.8, 4.0, 1)
for x in jxs:
    for z in jzs:
        if x in (jxs[0], jxs[-1]) or z in (jzs[0], jzs[-1]):
            B.box(0.8, 0.14, 0.8, "GB_stoneLight", x, 0.8, z)
Y1 = 0.94
H1 = 3.3
hall(B, jxs, jzs, Y1, H1, 0.33, "door", "window", "window", 0.0)
B.box(jxs[-1] - jxs[0] - 0.6, H1, jzs[-1] - jzs[0] - 0.6, "GB_dark", 0, Y1, 0)
Y2 = Y1 + H1
# 2층 마루 (기둥 밖으로 내민 툇마루) + 계자난간
B.box(14.6 + 2.0, 0.45, 10.2 + 2.0, "GB_floor", 0, Y2, 0, 0, (6, 4))
B.box(14.6 + 2.1, 0.25, 10.2 + 2.1, "GB_rim", 0, Y2 - 0.25, 0, 0, (6, 1))
rail(B, [(-8.3, -6.1), (8.3, -6.1), (8.3, 6.1), (-8.3, 6.1)], Y2 + 0.45, h=0.9, closed=True)
top2 = hall(B, jxs, jzs, Y2 + 0.45, 3.0, 0.3, "door", "door", "door", 0.85)
B.box(jxs[-1] - jxs[0] - 0.6, 3.0, jzs[-1] - jzs[0] - 0.6, "GB_dark", 0, Y2 + 0.45, 0)
ro = dict(A=jxs[-1] + 2.0, B=jzs[-1] + 2.0, L=jxs[-1] * 0.72, H=4.4, type="hipgable", vg=0.55, lift=0.95, flare=0.9, t=0.55, rw=0.45, japsang=3)
roof(B, ro, (0, eave_y(ro, jzs[-1], top2), 0))
B.pop()

# ───── 서향각 (주합루 서쪽, 동쪽을 봄) 정면 8칸·측면 3칸 ─────
jeongak("Seohyanggak", 22.0, 8.8, 8, 3, 3.3, 0.6, 0.45, 4.0, 0, over=1.5, P=B, at=(-22.5, TOPY, -47.4), ry=math.pi / 2)

# ───── 나무 (연못 둘레·언덕) ─────
TREES = [
    (-27.0, -8.0, 9, "p"), (-30.0, 6.0, 10, "t"), (-26.0, 18.0, 8, "t"), (-34.0, -16.0, 9, "p"), (-14.0, 24.0, 7, "t"),
    (14.0, 24.0, 8, "t"), (26.0, 16.0, 9, "p"), (40.0, -2.0, 10, "t"), (41.0, -22.0, 9, "p"), (24.0, -26.0, 8, "t"),
    (-36.0, -30.0, 8, "t"), (-38.0, -48.0, 10, "p"), (-40.0, -62.0, 9, "t"), (-20.0, -68.0, 11, "p"), (2.0, -70.0, 10, "t"),
    (22.0, -66.0, 9, "p"), (24.0, -46.0, 10, "t"), (26.0, -36.0, 7, "p"), (-12.0, -64.0, 8, "t"), (32.0, -56.0, 8, "t"),
]
for i, (x, z, h, kind) in enumerate(TREES):
    # 언덕 비탈 위면 그 높이에
    yy = 0.0
    if TX0 - 6 < x < TX1 + 6 and TZ0 - 8 < z < TZF:
        dx = max(0.0, TX0 - x, x - TX1) / 6.0
        dz = max(0.0, TZ0 - z) / 8.0
        yy = TOPY * max(0.0, 1 - max(dx, dz)) if z < TER[0][0] else 0.0
    if kind == "p":
        pine(B, x, yy, z, h, seed=i * 1.7, lean=0.2)
    else:
        tree(B, x, yy, z, h, seed=i * 1.7)

B.finish()
BW.finish()
BG.finish()


# ═════════════════════════ 창경궁 대온실 ═════════════════════════
D = Part("Daeonsil")
DG = Part("DaeonsilGround")
X, Z = 16.5, 7.3  # 본채 반너비·반깊이 (33 × 14.65)
BASE = 1.15  # 화강석 밑벽 윗면
WY = 5.35  # 벽 위 (아래 지붕 처마)
IN = 2.9  # 채광창 층이 안으로 물러난 만큼
C0, C1 = 6.95, 8.1  # 채광창 층 아래·위
RY = 10.4  # 용마루
UX, UZ = X - IN, Z - IN
PX, PZ = 4.0, 3.6  # 남쪽 가운데 현관 반너비·깊이 (OSM)
EZ, EX = 1.75, 2.7  # 동쪽 끝 작은 현관 반너비·깊이
AX_, AZ = 4.9, 7.6  # 뒤 덧칸 반너비·깊이


def panel(P, a, b, y0, y1, mat, bay, top=None):
    """무늬 벽 한 줄 (a→b, 칸 너비 bay): 칸마다 흰 기둥. 무늬 가로 1 = 한 칸"""
    ax, az = a
    bx, bz = b
    ln = math.hypot(bx - ax, bz - az)
    n = max(1, round(ln / bay))
    P.face([(ax, y0, az), (bx, y0, bz), (bx, y1, bz), (ax, y1, az)], mat, [(0, 0), (n, 0), (n, 1), (0, 1)])
    for k in range(n + 1):
        t = k / n
        P.box(0.15, y1 - y0, 0.15, "GB_white", ax + (bx - ax) * t, y0, az + (bz - az) * t)
    for yy, w in ((y0, 0.22), (y1 - 0.1, 0.2)):
        P.beam((ax, yy, az), (bx, yy, bz), w, 0.14, "GB_white")


def slope(P, e0, e1, t0, t1, ribs=4.6, w=0.17):
    """유리지붕 한 면 (처마 e0→e1, 위 t0→t1): 살은 처마에 직각, 굵은 서까래는 ribs 간격"""
    ln = math.hypot(e1[0] - e0[0], e1[2] - e0[2])
    ux, uz = (e1[0] - e0[0]) / ln, (e1[2] - e0[2]) / ln
    U = lambda p: (((p[0] - e0[0]) * ux + (p[2] - e0[2]) * uz) / 1.2, (p[1] - e0[1]) / (max(t0[1], t1[1]) - e0[1]))
    pts = [e0, e1, t1, t0] if t0 != t1 else [e0, e1, t0]
    P.face(pts, "GB_dsRoof", [U(p) for p in pts])
    for a, b in ((e0, t0), (e1, t1)):
        P.beam(a, b, 0.24, 0.2, "GB_white")
    P.beam(e0, e1, 0.34, 0.2, "GB_white")
    n = max(1, round(ln / ribs))
    for k in range(1, n):
        d = ln * k / n
        x, z = e0[0] + ux * d, e0[2] + uz * d
        # 위 변이나 추녀와 만나는 곳까지
        a0, a1 = (t0[0] - e0[0]) * ux + (t0[2] - e0[2]) * uz, (t1[0] - e0[0]) * ux + (t1[2] - e0[2]) * uz
        f = min(1.0, d / a0 if a0 > 0.01 else 1.0, (ln - d) / (ln - a1) if ln - a1 > 0.01 else 1.0)
        nx, nz = t0[0] - e0[0] - ux * a0, t0[2] - e0[2] - uz * a0
        P.beam((x, e0[1], z), (x + nx * f, e0[1] + (t0[1] - e0[1]) * f, z + nz * f), w, 0.14, "GB_white")


def crest(P, a, b, step=0.62):
    """용마루 위 작은 꽃 장식 줄"""
    ln = math.hypot(b[0] - a[0], b[2] - a[2])
    n = max(1, round(ln / step))
    P.beam((a[0], a[1] + 0.12, a[2]), (b[0], b[1] + 0.12, b[2]), 0.05, 0.05, "GB_white")
    for k in range(n + 1):
        t = k / n
        x, z = a[0] + (b[0] - a[0]) * t, a[2] + (b[2] - a[2]) * t
        P.cyl(0.035, 0.03, 0.34, 4, "GB_white", x, a[1], z)
        P.cyl(0.02, 0.1, 0.1, 6, "GB_white", x, a[1] + 0.3, z)


# 화강석 밑벽 세 켜 + 바닥
for (x0, x1, z0, z1) in [(-X, X, -Z, Z), (-PX, PX, Z, Z + PZ), (X, X + EX, -EZ, EZ)]:
    w, d = x1 - x0, z1 - z0
    D.box(w + 0.36, 0.42, d + 0.36, "GB_granite", (x0 + x1) / 2, 0, (z0 + z1) / 2, 0, (w / 1.6, 0.6))
    D.box(w + 0.12, BASE - 0.42 - 0.14, d + 0.12, "GB_granite", (x0 + x1) / 2, 0.42, (z0 + z1) / 2, 0, (w / 1.6, 1.0))
    D.box(w + 0.34, 0.14, d + 0.34, "GB_stoneLight", (x0 + x1) / 2, BASE - 0.14, (z0 + z1) / 2, 0, (w / 1.6, 0.2))
    D.box(w - 0.4, 0.04, d - 0.4, "GB_tileFloor", (x0 + x1) / 2, BASE, (z0 + z1) / 2, 0, (w / 2, d / 2))
steps(D, 0, 0, Z + PZ, BASE, 3.2, 1)
D.box(2.6, 0.5, 3.4, "GB_granite", X + EX + 1.3, 0, 0, 0, (1.6, 0.4))
D.box(1.2, 0.25, 3.4, "GB_granite", X + EX + 3.2, 0, 0, 0, (1, 0.2))
# 본채 벽 (현관·뒤 덧칸 자리는 비움)
BAY = 1.5
panel(D, (-X, Z), (-PX, Z), BASE, WY, "GB_dsWall", BAY)
panel(D, (PX, Z), (X, Z), BASE, WY, "GB_dsWall", BAY)
panel(D, (X, Z), (X, EZ), BASE, WY, "GB_dsWall", BAY)
panel(D, (X, -EZ), (X, -Z), BASE, WY, "GB_dsWall", BAY)
panel(D, (X, -Z), (AX_, -Z), BASE, WY, "GB_dsWall", BAY)
panel(D, (-AX_, -Z), (-X, -Z), BASE, WY, "GB_dsWall", BAY)
panel(D, (-X, -Z), (-X, Z), BASE, WY, "GB_dsWall", BAY)
for sx in (-1, 1):
    for sz in (-1, 1):
        D.box(0.34, WY - BASE, 0.34, "GB_white", sx * X, BASE, sz * Z)
# 아래 우진각 유리지붕 (채광창 층까지)
o = 0.36
def ring4(hx, hz, y):
    return [(-hx, y, hz), (hx, y, hz), (hx, y, -hz), (-hx, y, -hz)]
E, T = ring4(X + o, Z + o, WY), ring4(UX, UZ, C0)
for k in range(4):
    slope(D, E[k], E[(k + 1) % 4], T[k], T[(k + 1) % 4])
# 채광창 층
Q = [(-UX, UZ), (UX, UZ), (UX, -UZ), (-UX, -UZ)]
for k in range(4):
    panel(D, Q[k], Q[(k + 1) % 4], C0 - 0.05, C1, "GB_dsTop", 1.36)
# 위 우진각 지붕 + 용마루 꽃 장식
E = ring4(UX + o, UZ + o, C1)
RX = UX - UZ + 0.6
S0, S1 = (-RX, RY, 0.0), (RX, RY, 0.0)
slope(D, E[0], E[1], S0, S1)
slope(D, E[1], E[2], S1, S1)
slope(D, E[2], E[3], S1, S0)
slope(D, E[3], E[0], S0, S0)
D.beam(S0, S1, 0.3, 0.22, "GB_white")
crest(D, (-RX, RY + 0.2, 0), (RX, RY + 0.2, 0))


def porch(P, hw, dep, eave, ridge, back, door, ry, tx, tz):
    """박공 현관 (남쪽을 봄, 뒤로 back 만큼 지붕이 이어짐)"""
    P.push(ry, tx, 0, tz)
    panel(P, (-hw, 0), (-hw, dep), BASE, eave, "GB_dsWall", 1.2)
    panel(P, (hw, dep), (hw, 0), BASE, eave, "GB_dsWall", 1.2)
    panel(P, (-hw, dep), (-door, dep), BASE, eave, "GB_dsWall", 1.2)
    panel(P, (door, dep), (hw, dep), BASE, eave, "GB_dsWall", 1.2)
    P.face([(-door, BASE, dep), (door, BASE, dep), (door, eave, dep), (-door, eave, dep)], "GB_dsWall", [(0, 0), (2, 0), (2, 1), (0, 1)])
    for x in (-door, 0, door):
        P.box(0.13, eave - BASE, 0.17, "GB_white", x, BASE, dep)
    P.face([(-hw, eave, dep), (hw, eave, dep), (0, ridge, dep)], "GB_dsTop", [(0, 0), (4, 0), (2, 1)])
    for r in (0.45, 0.8):  # 박공 부챗살
        k = 10
        for i in range(k):
            a0, a1 = math.pi * i / k, math.pi * (i + 1) / k
            q = (ridge - eave) * r
            P.beam((math.cos(a0) * q * 1.3, eave + math.sin(a0) * q * 0.86, dep + 0.03), (math.cos(a1) * q * 1.3, eave + math.sin(a1) * q * 0.86, dep + 0.03), 0.07, 0.07, "GB_white")
    e = 0.3
    slope(P, (-hw - e, eave, -back), (-hw - e, eave, dep + e), (0, ridge, -back), (0, ridge, dep + e), 1.6, 0.12)
    slope(P, (hw + e, eave, dep + e), (hw + e, eave, -back), (0, ridge, dep + e), (0, ridge, -back), 1.6, 0.12)
    P.beam((0, ridge, -back), (0, ridge, dep + e), 0.2, 0.2, "GB_white")
    crest(P, (0, ridge + 0.18, 0.2), (0, ridge + 0.18, dep + e), 0.5)
    P.pop()


porch(D, PX, PZ, WY, 7.35, 3.3, 1.25, 0.0, 0.0, Z)
porch(D, EZ, EX, 4.3, 5.35, 0.9, 0.85, math.pi / 2, X, 0.0)
# 뒤 덧칸: 흰 널벽에 작은 창, 흰 맞배지붕
D.box(2 * AX_, 4.2, AZ, "GB_white", 0, 0, -Z - AZ / 2)
for k in range(14):
    D.box(2 * AX_ + 0.05, 0.03, AZ + 0.05, "GB_stoneLight", 0, 0.3 + k * 0.28, -Z - AZ / 2)
for sx in (-1, 1):
    for zz in (-Z - 2.2, -Z - 5.2):
        D.box(0.12, 1.3, 1.1, "GB_glass", sx * (AX_ + 0.02), 1.7, zz)
        D.box(0.16, 0.12, 1.3, "GB_white", sx * (AX_ + 0.04), 3.0, zz)
    D.face2([(sx * (AX_ + 0.4), 4.15, -Z - AZ - 0.3), (sx * (AX_ + 0.4), 4.15, -Z + 0.2), (0, 5.95, -Z + 0.2), (0, 5.95, -Z - AZ - 0.3)], "GB_stoneLight")
D.face2([(-AX_, 4.2, -Z - AZ), (AX_, 4.2, -Z - AZ), (0, 5.9, -Z - AZ)], "GB_white")
D.box(1.1, 2.2, 0.12, "GB_glass", 1.6, 0.3, -Z - AZ - 0.04)
# 안 식물 (유리 너머로 보이는 초록)
for i, (x, z, h) in enumerate([(-11.0, -3.0, 3.6), (-8.0, 3.5, 3.0), (-13.5, 2.0, 2.6), (10.5, -2.5, 3.4), (8.0, 3.0, 3.0), (13.0, 1.5, 2.4),
                               (-2.5, -3.0, 4.2), (2.8, 2.0, 3.8)]):
    tree(D, x, BASE, z, h, seed=i * 2.3)
# 가운데 야자 (줄기 + 늘어진 잎)
D.cyl(0.22, 0.16, 6.2, 7, "GB_bark", 0, BASE, -0.5)
for k in range(8):
    a = k * math.pi / 4
    tip = (math.cos(a) * 2.6, BASE + 5.6, -0.5 + math.sin(a) * 2.6)
    D.beam((0, BASE + 6.9, -0.5), (tip[0] * 0.6, BASE + 7.3, -0.5 + (tip[2] + 0.5) * 0.6), 0.5, 0.08, "GB_leaf")
    D.beam((tip[0] * 0.6, BASE + 7.3, -0.5 + (tip[2] + 0.5) * 0.6), tip, 0.4, 0.08, "GB_leaf")
for x in (-14.0, -10.0, -6.5, 6.5, 10.0, 14.0):
    for z in (-6.2, 6.2):
        shrub(D, x, BASE, z, 0.6, "GB_leaf" if (x + z) % 3 else "GB_flower", seed=x)

# ───── 앞뜰 서양식 화단 + 둥근 분수대 ─────
GZ0, GZ1 = Z + PZ + 2.6, 27.0
D.box(3.2, 0.04, GZ1 - (Z + PZ), "GB_paving", 0, 0.0, (Z + PZ + GZ1) / 2, 0, (1, 6))
D.box(26.0, 0.04, 2.4, "GB_paving", 0, 0.0, (GZ0 + GZ1) / 2, 0, (8, 1))
FZ = (GZ0 + GZ1) / 2
FR = [(2.6 * math.cos(2 * math.pi * k / 16), FZ + 2.6 * math.sin(2 * math.pi * k / 16)) for k in range(16)]
D.prism(FR, 0.0, 0.5, "GB_granite", None, 1.0)
D.faceup([(p[0], 0.35, p[1]) for p in FR], "GB_water")
D.cyl(0.35, 0.25, 1.4, 10, "GB_granite", 0, 0.35, FZ)
D.cyl(0.9, 0.2, 0.3, 12, "GB_granite", 0, 1.6, FZ)
for sx in (-1, 1):
    for z0, z1 in ((GZ0, FZ - 1.4), (FZ + 1.4, GZ1)):
        x0, x1 = sorted((sx * 2.4, sx * 13.0))
        D.box(x1 - x0, 0.08, z1 - z0, "GB_grass", (x0 + x1) / 2, 0.0, (z0 + z1) / 2, 0, (3, 2))
        for (a, b) in [((x0, z0), (x1, z0)), ((x1, z0), (x1, z1)), ((x1, z1), (x0, z1)), ((x0, z1), (x0, z0))]:
            D.beam((a[0], 0.0, a[1]), (b[0], 0.0, b[1]), 0.45, 0.5, "GB_hedge")
        cx, cz = (x0 + x1) / 2, (z0 + z1) / 2
        D.box(x1 - x0 - 3.0, 0.3, 0.9, "GB_flower", cx, 0.0, cz, 0, (3, 1))
        shrub(D, cx - (x1 - x0) / 2 + 1.4, 0.0, cz, 0.55, "GB_hedge")
        shrub(D, cx + (x1 - x0) / 2 - 1.4, 0.0, cz, 0.55, "GB_hedge")
# 건물 앞 둥글게 다듬은 향나무 줄
for i, x in enumerate((-15.2, -12.6, -10.1, -7.4, 6.6, 9.3, 12.0, 14.8)):
    r = 1.15 + 0.22 * math.sin(i * 2.1)
    for h0, h1, r0, r1 in ((0.0, 0.5, 0.82, 1.0), (0.5, 1.0, 1.0, 0.86), (1.0, 1.35, 0.86, 0.5), (1.35, 1.5, 0.5, 0.05)):
        D.cyl(r * r0, r * r1, (h1 - h0) * r, 12, "GB_hedge", x, h0 * r, Z + 2.3 + 0.3 * math.sin(i), phase=i, top=h1 > 1.4)
# 디오라마 창 바닥 (마사토 마당)
ground_rect(DG, -24, 24, -19, 29, mat="GB_earth", edge="nswe")
pine(DG, 20.0, 0.0, 12.5, 6.4, seed=2.1, lean=0.35)
pine(DG, -19.5, 0.0, 15.0, 5.2, seed=0.7, lean=-0.4)
pine(DG, 21.0, 0.0, -12.0, 7.5, seed=1.3, lean=0.2)
D.finish()
DG.finish()

export(OUT)
