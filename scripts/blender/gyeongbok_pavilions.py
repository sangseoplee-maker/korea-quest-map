"""
경복궁 경회루·향원정·주변 전각 모형 (Blender 파이썬 bpy) → public/models/gyeongbok-pavilions.glb

실행: pip install bpy && python3 scripts/blender/gyeongbok_pavilions.py
(Blender 5.x. 블렌더 앱에서는 Scripting 탭에 붙여 넣고 실행해도 됨)

공용 도구(지붕·몸채·난간·나무·연못·전각)는 hanok_kit.py.

좌표: three.js 좌표(x=동, y=위, z=남, 미터)로 짓고 Blender(x, y=북, z=위)로 옮겨 내보냄 → glTF/three.js 그대로.
건물마다 맨 위 오브젝트(노드) 하나, 원점 = 그 건물 가운데(지도 OSM 윤곽 가운데), 땅 높이 y=0.
지도에서는 map/gyeongbokHalls.ts가 노드를 실제 자리(OSM 윤곽)에 놓고, 디오라마 창은 노드 하나씩 꺼내 씀.
노드 이름이 …Water·…Ground로 끝나면 연못 물·둘레 땅 (지도엔 지도 물·땅이 이미 있어 뺌).

재질 이름 GB_<이름>: three.js 쪽이 근정전과 같은 디오라마 재질(dioramaKit makeKit의 m.<이름>)로 바꿔 씀
— 기와골·단청 서까래·창호 무늬가 근정전과 똑같이 보이게. 키트에 없는 것(물·잔디·흙·소나무·흰 다리)은 gyeongbokHalls.ts가 만듦.
UV는 키트 무늬 기준(기와 한 장 2.7m, 상자 면은 0..1 × 반복 수). glTF는 v를 뒤집어(v' = 1 - v) 내보내므로
여기서는 v에 -를 붙여 넣음(반복 무늬라 1 - (-v) = 1 + v ≡ v).

모양 근거 (한국민족문화대백과·문화재청 설명, 공개 보도 사진 설명 — 이 작업 공간에서는 사진 서버에 직접 접속이 막혀 글 설명과 OSM 윤곽으로 맞춤)
- 경회루: 방형 연못(약 128×113m) 안 장대석 기단(OSM 36×38m). 정면 7칸(남북 34.4m, 동쪽이 정면)·측면 5칸(28.5m) 2층 팔작, 익공.
  아래층 돌기둥 48개 = 바깥 둘레 네모기둥 24 + 안쪽 둥근기둥 24(민흘림), 바닥 방전. 위층 나무기둥, 우물마루(안쪽이 한 단 높음),
  둘레 계자난간. 기단 둘레 돌난간. 지붕 잡상 11개(궁궐 건물 중 가장 많음), 용두·취두.
  동쪽 돌다리 3개(남쪽 다리가 가장 넓고 가운데 어도가 높음), 서쪽 배 타는 계단, 서쪽 연못 안 소나무 섬 2개.
- 향원정: 연못 가운데 둥근 섬 위 정육각형 2층 정자(OSM 지붕 윤곽 지름 약 11m). 낮은 장대석 기단·육각 초석,
  두 층을 꿰는 육각 통주, 1층 평난간·2층 계자난간 툇마루, 사방 완자살 창호, 육모지붕 겹처마 + 꼭대기 절병통.
  취향교: 2021년 복원 — 섬 북쪽에서 건청궁 쪽 북쪽 기슭으로 건너는, 흰 칠을 한 무지개(아치)형 나무다리.
- 주변 전각(OSM 윤곽 = 처마 끝): 수정전 정면 10칸·측면 4칸 팔작 익공 + 앞 월대, 사정전 5×3 팔작 다포,
  강녕전 11×5 무량각(용마루 없는 팔작) + 앞 월대, 교태전 9×4 무량각. 근정전은 기존 모형 그대로라 여기 없음.
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hanok_kit import *  # noqa: E402,F403

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "public", "models", "gyeongbok-pavilions.glb")


# ═════════════════════════ 경회루 ═════════════════════════
# 원점 = OSM 기단 윤곽 가운데 (지도 x≈-576.4, z≈-276.4 · 경복궁 지역 원점 기준), 정면 = 동쪽(+x)
GHR_POND = [(-98.6, 54.4), (26.9, 59.4), (30.9, -51.1), (-94.6, -57.1)]
GHR = Part("Gyeonghoeru")
GHRW = Part("GyeonghoeruWater")
GHRG = Part("GyeonghoeruGround")
pond(GHR, GHRW, GHRG, GHR_POND, margin=16)

PT = 1.15  # 기단 윗면 (땅 0, 물 -0.65)
PX, PZ = 18.0, 19.0  # 기단 반너비(동서)·반깊이(남북)
GHR.box(PX * 2, PT + 1.9, PZ * 2, "GB_ashlar", 0, -1.9, 0, 0, (PX * 2 / 1.6, (PT + 1.9) / 0.45 / 2))
GHR.box(PX * 2 + 0.3, 0.2, PZ * 2 + 0.3, "GB_granite", 0, PT - 0.12, 0, 0, (PX * 2 / 2, 0.3))  # 갓돌
CX = -1.2  # 누각은 기단 가운데에서 서쪽으로 조금 (동쪽 마당이 넓음)
# 바닥 방전 (네모 벽돌)
GHR.box(PX * 2 - 0.4, 0.04, PZ * 2 - 0.4, "GB_paving", 0, PT, 0, 0, ((PX * 2) / 4, (PZ * 2) / 4))
# 기단 둘레 돌난간 (동쪽 다리 셋·서쪽 계단 자리는 틈)
BRIDGES = [(-11.5, 3.6, False), (0.0, 3.6, False), (11.5, 5.4, True)]  # (z, 너비, 어도)
WEST_STEPS = [-9.0, 9.0]


def ghr_gap(p):
    if p[0] > PX - 0.6:
        return any(abs(p[2] - bz) < bw / 2 + 0.3 for bz, bw, _ in BRIDGES)
    if p[0] < -PX + 0.6:
        return any(abs(p[2] - sz) < 1.6 for sz in WEST_STEPS)
    return False


balustrade(GHR, rect_pts(PX - 0.25, PZ - 0.25, PT), 0.85, 2.0, ghr_gap, octa=True)
# 엄지기둥 (네 모서리·다리 머리: 십이지 동물상 자리 → 위에 앉은 짐승 덩어리)
for sx in (-1, 1):
    for sz in (-1, 1):
        GHR.box(0.5, 1.25, 0.5, "GB_stoneLight", sx * (PX - 0.25), PT, sz * (PZ - 0.25))
        GHR.box(0.36, 0.42, 0.44, "GB_stoneLight", sx * (PX - 0.25), PT + 1.25, sz * (PZ - 0.25))
for bz, bw, _ in BRIDGES:
    for s in (-1, 1):
        GHR.box(0.5, 1.25, 0.5, "GB_stoneLight", PX - 0.25, PT, bz + s * (bw / 2 + 0.3))
        GHR.box(0.36, 0.42, 0.44, "GB_stoneLight", PX - 0.25, PT + 1.25, bz + s * (bw / 2 + 0.3))

# 돌다리 셋: 기단 동쪽 끝(x=PX) → 동쪽 기슭(x≈29)
for bz, bw, eodo in BRIDGES:
    x0, x1 = PX, 29.4
    y0, y1 = PT, 0.05
    ln = x1 - x0
    # 다리 받침 돌기둥 (물속)
    for k in range(1, 4):
        xx = x0 + ln * k / 4
        for s in (-1, 1):
            GHR.box(0.7, (y0 + (y1 - y0) * k / 4) + 1.15, 0.7, "GB_granite", xx, -1.4, bz + s * (bw / 2 - 0.45))
        GHR.box(0.8, 0.25, bw, "GB_granite", xx, (y0 + (y1 - y0) * k / 4) - 0.5, bz)
    # 다리 판 (경사)
    GHR.beam((x0, y0 - 0.3, bz), (x1, y1 - 0.3, bz), bw, 0.3, "GB_granite", uvlen=2)
    if eodo:
        GHR.beam((x0, y0, bz), (x1, y1, bz), 1.8, 0.12, "GB_stoneLight")
    # 다리 난간
    for s in (-1, 1):
        balustrade(GHR, [(x0 + 0.3, y0 - 0.02, bz + s * (bw / 2 - 0.15)), (x1, y1 - 0.02, bz + s * (bw / 2 - 0.15))], 0.75, 2.2, None, octa=True, post=0.2)
# 서쪽 배 타는 계단 (기단에서 물로)
for sz in WEST_STEPS:
    steps(GHR, -PX, -0.6, sz, PT + 0.6, 2.4, 1, -math.pi / 2)

# 연못 섬 둘 (서쪽, 소나무)
ISLES = [(-56.0, -20.0, 17.0, 10.0, 1), (-56.0, 21.0, 15.0, 10.0, 2)]
for ix, iz, iw, idp, seed in ISLES:
    poly = [(ix - iw / 2, iz - idp / 2), (ix + iw / 2, iz - idp / 2), (ix + iw / 2, iz + idp / 2), (ix - iw / 2, iz + idp / 2)]
    GHR.prism(poly, -1.6, 0.35, "GB_ashlar", None, 1.4)
    GHR.box(iw - 0.6, 0.12, idp - 0.6, "GB_grass", ix, 0.35, iz)
    for k in range(3):
        a = seed * 2.3 + k * 2.2
        pine(GHR, ix + math.cos(a) * iw * 0.26, 0.4, iz + math.sin(a) * idp * 0.22, 6.5 + 1.5 * ((k + seed) % 2), seed * 7 + k, lean=0.25)

# 누각: 정면(동쪽) 7칸 = 남북(z), 측면 5칸 = 동서(x)
ZS = centered([4.4, 4.9, 5.2, 5.4, 5.2, 4.9, 4.4])  # 34.4
XS = [x + CX for x in centered([5.2, 5.9, 6.3, 5.9, 5.2])]  # 28.5
SH = 4.9  # 아래층 돌기둥
for i, x in enumerate(XS):
    for j, z in enumerate(ZS):
        outer = i in (0, len(XS) - 1) or j in (0, len(ZS) - 1)
        if outer:  # 바깥 둘레 네모기둥 (민흘림)
            GHR.cyl(0.62, 0.52, SH, 4, "GB_granite", x, PT, z, phase=math.pi / 4, smooth=False, uvu=2)
            GHR.box(1.05, 0.3, 1.05, "GB_granite", x, PT, z)  # 초석
        else:  # 안쪽 둥근기둥
            GHR.cyl(0.5, 0.43, SH, 14, "GB_granite", x, PT, z, uvu=2)
# 아래층 그늘 (위층 마루 밑이 하늘로 보이지 않게)
YF = PT + SH  # 아래층 기둥 머리
GHR.box(XS[-1] - XS[0] + 1.6, 0.85, ZS[-1] - ZS[0] + 1.6, "GB_wood", CX, YF, 0)  # 마루 귀틀·장선
GHR.box(XS[-1] - XS[0] + 1.0, 0.04, ZS[-1] - ZS[0] + 1.0, "GB_dark", CX, YF - 0.04, 0, bottom=True)
# 돌기둥 위 창방 (단청 띠)
for z in (ZS[0], ZS[-1]):
    GHR.box(XS[-1] - XS[0] + 0.8, 0.55, 0.5, "GB_band", CX, YF - 0.5, z, 0, ((XS[-1] - XS[0]) / 4, 1))
for x in (XS[0], XS[-1]):
    GHR.box(ZS[-1] - ZS[0] + 0.8, 0.55, 0.5, "GB_band", x, YF - 0.5, 0, math.pi / 2, ((ZS[-1] - ZS[0]) / 4, 1))
# 위층 마루 (바깥 퇴 + 안쪽 한 단 높은 우물마루)
UY = YF + 0.85
OVH = 1.0  # 마루가 바깥 기둥보다 나온 만큼
GHR.box(XS[-1] - XS[0] + OVH * 2, 0.2, ZS[-1] - ZS[0] + OVH * 2, "GB_floor", CX, UY - 0.2, 0, 0, ((XS[-1] - XS[0]) / 2, (ZS[-1] - ZS[0]) / 2))
GHR.box(XS[-1] - XS[0] + OVH * 2 + 0.2, 0.32, ZS[-1] - ZS[0] + OVH * 2 + 0.2, "GB_band", CX, UY - 0.52, 0, 0, ((XS[-1] - XS[0]) / 3, 1), top=False)
GHR.box(XS[-2] - XS[1], 0.3, ZS[-2] - ZS[1], "GB_floor", CX, UY, 0, 0, ((XS[-2] - XS[1]) / 2, (ZS[-2] - ZS[1]) / 2))
# 계자난간 (위층 둘레)
ex0, ex1, ez0, ez1 = XS[0] - OVH + 0.1, XS[-1] + OVH - 0.1, ZS[0] - OVH + 0.1, ZS[-1] + OVH - 0.1
gyeja(GHR, [(ex0, ez1), (ex1, ez1), (ex1, ez0), (ex0, ez0), (ex0, ez1)], UY)
# 위층 기둥 (바깥 둘레 + 안 둘레), 분합문은 들어 올려 활짝 연 모습 → 열린 칸
UH = 4.5
top = hall(GHR, XS, ZS, UY, UH, 0.4, "open", "open", "open", 0.85)
hall(GHR, XS[1:-1], ZS[1:-1], UY + 0.3, UH - 0.3, 0.38, "open", "open", "open", 0.0)
# 안 둘레 위 들어 올린 분합문 (처마 밑에 매단 창호)
for z in (ZS[0], ZS[-1]):
    GHR.box(XS[-1] - XS[0] - 0.8, 0.7, 0.12, "GB_lattice", CX, top - 1.1, z + (0.25 if z > 0 else -0.25), 0, (round((XS[-1] - XS[0]) / 1.3), 0.4))
for x in (XS[0], XS[-1]):
    GHR.box(ZS[-1] - ZS[0] - 0.8, 0.7, 0.12, "GB_lattice", x + (0.25 if x > CX else -0.25), top - 1.1, 0, math.pi / 2, (round((ZS[-1] - ZS[0]) / 1.3), 0.4))
# 천장 (우물반자, 단청)
GHR.box(XS[-1] - XS[0] + 0.6, 0.1, ZS[-1] - ZS[0] + 0.6, "GB_soffit", CX, top + 0.2, 0, 0, ((XS[-1] - XS[0]) / 1.2, (ZS[-1] - ZS[0]) / 1.2), bottom=True)
# 팔작지붕: 용마루가 남북 → 지붕 틀을 90° 돌려 지음 (A = 남북 반길이)
wz_half = (XS[-1] - XS[0]) / 2
over = 3.3
ro = dict(A=ZS[-1] + over, B=wz_half + over, L=ZS[-1] * 0.7, H=8.6, type="hipgable", vg=0.52, lift=1.5, flare=1.3, t=0.72, rw=0.72, japsang=11)
ry_ = eave_y(ro, wz_half, top)
GHR.push(math.pi / 2, CX, 0, 0)
roof(GHR, ro, (0, ry_, 0))
GHR.pop()
GHR_TOP = ry_ + ro["H"]
print("경회루 높이", round(GHR_TOP, 1))
GHR.finish()
GHRW.finish()
GHRG.finish()


# ═════════════════════════ 향원정 ═════════════════════════
# 원점 = OSM 육각 지붕 윤곽 가운데 (지도 x≈-480.8, z≈-567.2). 꼭짓점이 동·서를 향함
HWJ_POND = [(-40.7, -32.8), (-37.2, 37.7), (-35.2, 43.7), (-31.2, 47.2), (2.3, 42.7), (36.8, 35.7), (42.8, 31.7), (32.8, -9.8), (22.8, -24.8),
            (14.3, -28.3), (-22.7, -33.8), (-24.2, -35.8), (-38.7, -36.3)]
HWJ_ISLE = [(-13.2, 3.2), (-12.2, 8.2), (-8.7, 13.2), (-2.7, 15.7), (2.8, 15.2), (10.8, 11.7), (13.8, 5.2), (13.8, -0.3), (11.3, -6.8), (6.3, -11.3),
            (-0.2, -12.3), (-7.7, -10.3), (-10.2, -7.3)]
HWJ = Part("Hyangwonjeong")
HWJW = Part("HyangwonjeongWater")
HWJG = Part("HyangwonjeongGround")
pond(HWJ, HWJW, HWJG, HWJ_POND, margin=12)
# 섬: 돌로 두른 둔덕 + 잔디
HWJ.prism(HWJ_ISLE, -1.6, 0.4, "GB_ashlar", None, 1.4)
cxs = sum(p[0] for p in HWJ_ISLE) / len(HWJ_ISLE)
czs = sum(p[1] for p in HWJ_ISLE) / len(HWJ_ISLE)
inner = [(cxs + (p[0] - cxs) * 0.985, czs + (p[1] - czs) * 0.985) for p in HWJ_ISLE]
mound = [(cxs + (p[0] - cxs) * 0.6, czs + (p[1] - czs) * 0.6) for p in HWJ_ISLE]
n_ = len(inner)
for i in range(n_):  # 가장자리에서 가운데로 살짝 솟는 잔디 둔덕
    j = (i + 1) % n_
    HWJ.faceup([(inner[i][0], 0.42, inner[i][1]), (inner[j][0], 0.42, inner[j][1]), (mound[j][0], 0.9, mound[j][1]), (mound[i][0], 0.9, mound[i][1])], "GB_grass",
               [(inner[i][0] / 4, inner[i][1] / 4), (inner[j][0] / 4, inner[j][1] / 4), (mound[j][0] / 4, mound[j][1] / 4), (mound[i][0] / 4, mound[i][1] / 4)])
HWJ.faceup([(p[0], 0.9, p[1]) for p in mound], "GB_grass", [(p[0] / 4, p[1] / 4) for p in mound])
# 섬 나무 (가장자리)
for k, (a, h) in enumerate([(0.9, 6.5), (2.6, 7.5), (4.0, 6.0), (5.4, 7.0)]):
    rr = 10.5
    tree(HWJ, cxs + math.cos(a) * rr, 0.5, czs + math.sin(a) * rr * 1.05, h, k * 1.7)

# 정자: 육각, 꼭짓점 방향 각도 0 (동·서)
G0 = 0.9  # 장대석 기단 아래
GB = 0.55  # 기단 높이
RC = 3.25  # 기둥 꼭짓점 반지름
hexa = lambda r, y: [(r * math.cos(k * math.pi / 3), y, r * math.sin(k * math.pi / 3)) for k in range(6)]  # noqa: E731
base = hexa(RC + 1.0, 0)
HWJ.prism([(p[0], p[2]) for p in base], G0 - 0.5, G0 + GB, "GB_granite", "GB_stoneLight", 1.2)
steps(HWJ, 0, G0 - 0.1, -(RC + 1.0) * math.sin(math.pi / 3), GB + 0.1, 1.6, -1)  # 북쪽 계단 (다리 쪽)
F1 = G0 + GB + 0.75  # 1층 마루
F2 = F1 + 2.55  # 2층 마루
CT = F2 + 2.2  # 기둥 머리
for p in hexa(RC, 0):
    HWJ.box(0.75, 0.3, 0.75, "GB_stoneLight", p[0], G0 + GB, p[2])  # 육각 초석
    HWJ.cyl(0.24, 0.22, CT - (G0 + GB + 0.3), 6, "GB_column", p[0], G0 + GB + 0.3, p[2], smooth=False)
# 1층 마루 + 툇마루 (밖으로 나옴) + 평난간
HWJ.prism([(p[0], p[2]) for p in hexa(RC + 0.85, 0)], F1 - 0.25, F1, "GB_wood", "GB_floor", 1)
# 마루 밑 동바리
for p in hexa(RC + 0.65, 0):
    HWJ.cyl(0.12, 0.12, F1 - (G0 + GB), 6, "GB_wood", p[0], G0 + GB, p[2])
low = [(p[0], p[2]) for p in hexa(RC + 0.75, 0)]
for i in range(6):
    a, b = low[i], low[(i + 1) % 6]
    if i == 4:  # 북쪽 면(다리 쪽)은 난간 틈
        continue
    balustrade(HWJ, [(a[0], F1, a[1]), (b[0], F1, b[1])], 0.6, 1.0, None, mat="GB_column", post=0.1)
# 1층·2층 사방 완자살 창호 (기둥 사이)
cols = hexa(RC, 0)
for i in range(6):
    a, b = cols[i], cols[(i + 1) % 6]
    ln = math.hypot(b[0] - a[0], b[2] - a[2]) - 0.4
    ry = math.atan2(-(b[2] - a[2]), b[0] - a[0])
    cx, cz = (a[0] + b[0]) / 2, (a[2] + b[2]) / 2
    HWJ.box(ln, F2 - F1 - 0.55, 0.12, "GB_lattice", cx, F1, cz, ry, (3, 1))
    HWJ.box(ln, 0.42, 0.14, "GB_band", cx, F2 - 0.55, cz, ry, (1, 1))
    HWJ.box(ln, CT - F2 - 0.95, 0.12, "GB_lattice", cx, F2 + 0.45, cz, ry, (3, 0.8))
    HWJ.box(ln, 0.45, 0.14, "GB_band", cx, CT - 0.45, cz, ry, (1, 1))
HWJ.cyl(RC - 0.2, RC - 0.2, CT - F1 - 0.05, 6, "GB_dark", 0, F1, 0, phase=0, smooth=False)  # 안쪽 그늘
# 2층 툇마루 (내민 마루) + 계자난간
HWJ.prism([(p[0], p[2]) for p in hexa(RC + 0.95, 0)], F2 - 0.22, F2, "GB_wood", "GB_floor", 1)
HWJ.prism([(p[0], p[2]) for p in hexa(RC + 1.0, 0)], F2 - 0.5, F2 - 0.22, "GB_band", None, 1)
# 까치발 (2층 마루 받침)
for p in hexa(RC, 0):
    d = norm((p[0], 0, p[2]))
    HWJ.beam((p[0], F2 - 1.1, p[2]), (p[0] + d[0] * 0.85, F2 - 0.45, p[2] + d[2] * 0.85), 0.14, 0.14, "GB_wood")
up = [(p[0], p[2]) for p in hexa(RC + 0.85, 0)]
gyeja(HWJ, [up[i % 6] for i in range(7)], F2, 0.7)
# 공포 (몰익공) 띠
HWJ.prism([(p[0], p[2]) for p in hexa(RC + 0.15, 0)], CT, CT + 0.5, "GB_bracket", None, 1.0)
# 육모지붕 (꼭짓점 = 기둥 방향), 꼭대기 절병통
HTOP = roof_poly(HWJ, 6, 5.6, 3.2, (0, CT + 0.55, 0), lift=0.75, flare=0.55, t=0.42, rw=0.3, phase=0)
print("향원정 높이", round(HTOP + 1.9, 1))

# 취향교: 섬 북쪽 끝(z≈-12) → 북쪽 기슭(z≈-31), 흰 칠 무지개 나무다리
BZ0, BZ1, BW = -11.0, -31.6, 1.9
BX = 0.2
NB = 16
RISE = 1.25


def arch_y(t):
    return 0.45 + (0.05 - 0.45) * t + RISE * math.sin(math.pi * t)


prev = None
for k in range(NB + 1):
    t = k / NB
    z = BZ0 + (BZ1 - BZ0) * t
    y = arch_y(t)
    p = (BX, y, z)
    if prev:
        HWJ.beam(prev, p, BW, 0.14, "GB_floor", uvlen=1)  # 마루 널
        HWJ.beam((prev[0], prev[1] - 0.4, prev[2]), (p[0], p[1] - 0.4, p[2]), BW + 0.1, 0.26, "GB_white")  # 흰 옆판(귀틀)
        for s in (-1, 1):
            HWJ.beam((prev[0] + s * (BW / 2 - 0.06), prev[1] + 0.85, prev[2]), (p[0] + s * (BW / 2 - 0.06), p[1] + 0.85, p[2]), 0.1, 0.1, "GB_white")
            HWJ.beam((prev[0] + s * (BW / 2 - 0.06), prev[1] + 0.4, prev[2]), (p[0] + s * (BW / 2 - 0.06), p[1] + 0.4, p[2]), 0.06, 0.06, "GB_white")
    for s in (-1, 1):
        if k % 2 == 0:
            HWJ.box(0.11, 0.9, 0.11, "GB_white", BX + s * (BW / 2 - 0.06), y, z)
    if 0 < k < NB and k % 3 == 0:  # 물속 다리 기둥
        HWJ.box(0.26, y + 1.6 - 0.45, 0.26, "GB_white", BX - BW / 2 + 0.25, -1.6, z)
        HWJ.box(0.26, y + 1.6 - 0.45, 0.26, "GB_white", BX + BW / 2 - 0.25, -1.6, z)
        HWJ.box(BW + 0.2, 0.2, 0.3, "GB_white", BX, y - 0.62, z)
    prev = p
HWJ.finish()
HWJW.finish()
HWJG.finish()


# ═════════════════════════ 주변 전각 ═════════════════════════
# 원점 = OSM 윤곽(처마 끝) 가운데, 정면 = 남(+z). 지도에서 OSM 윤곽 방향만큼 돌려 놓음.


# 수정전 (OSM 27×13.5): 정면 10칸·측면 4칸 팔작 익공, 앞 넓은 월대
jeongak("Sujeongjeon", 27.0, 13.5, 10, 4, 3.9, 0.75, 0.55, 4.6, 5, woldae=(18.0, 7.5, 0.75), over=1.9)
# 사정전 (20.5×14): 5×3 팔작 다포
jeongak("Sajeongjeon", 20.5, 14.0, 5, 3, 4.4, 0.9, 1.0, 5.0, 7, over=2.2)
# 강녕전 (33×18): 11×5 무량각, 앞 월대
jeongak("Gangnyeongjeon", 33.0, 18.0, 11, 5, 4.2, 0.95, 0.7, 5.6, 5, no_ridge=True, woldae=(22.0, 8.0, 0.8), over=2.3)
# 교태전 (28×17): 9×4 무량각
jeongak("Gyotaejeon", 28.0, 17.0, 9, 4, 4.0, 0.85, 0.7, 5.3, 5, no_ridge=True, over=2.3)


export(OUT)
