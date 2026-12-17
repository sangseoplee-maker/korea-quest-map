"""
2차: 서울 현대 건축·동상 10곳을 블렌더로 (scripts/blender/seoul_modern.py → public/models/lm/<id>.glb)

DDP · 63빌딩 · 명동성당 · 평화의 문 · 롯데월드 마법의 성 · 세빛섬 · 별마당도서관 · 세종대왕 동상 · 이순신 동상 · 세종문화회관
원점·방향은 예전 three.js 모형(dioramaModels*.ts)과 같음 → 걷는 길·조명·간판 자리는 three.js 쪽 그대로.
실행: python3 scripts/blender/seoul_modern.py [-- 함수이름…] [--preview]
"""
import json
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from modern_kit import *  # noqa: F401,F403,E402
from modern_kit import Part, MI, lathe, ellipsoid, torus, tube, merge_bm, merge_object, box_uv, gothic_arch, poly_offset, export_nodes, preview, steps, sub, add, mul, norm, dot  # noqa: E402

import bpy  # noqa: E402
import bmesh  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "..", "public", "models", "lm")
INFO = {}


def inside(x, z, poly):
    c = False
    n = len(poly)
    for i in range(n):
        a, b = poly[i], poly[(i + 1) % n]
        if (a[1] > z) != (b[1] > z) and x < a[0] + (z - a[1]) * (b[0] - a[0]) / (b[1] - a[1]):
            c = not c
    return c


# ═════════════════ DDP (OSM 윤곽 → 둥글게 깎은 은빛 덩어리, 지붕 잔디 언덕) ═════════════════
DDP = [[-50.8, 21.5], [-50.8, 26.0], [-48.8, 36.0], [-43.3, 44.0], [-32.8, 55.0], [-20.3, 64.5], [-11.8, 69.5], [-2.8, 72.5], [1.7, 73.5], [11.2, 74.0], [23.7, 72.5], [31.2, 70.5], [45.7, 65.0], [114.7, 34.5], [129.7, 25.0], [133.7, 20.5], [134.2, 15.5], [132.7, 11.5], [127.7, 4.5], [123.2, 2.5], [17.7, 12.0], [15.7, 12.0], [14.7, 10.5], [14.7, 9.0], [16.2, 7.5], [68.2, -20.0], [74.7, -26.0], [80.7, -33.5], [85.2, -42.0], [88.2, -51.0], [89.7, -60.0], [90.7, -69.5], [90.7, -152.0], [79.7, -190.0], [77.7, -194.0], [74.7, -197.5], [70.2, -199.5], [65.7, -199.5], [61.2, -198.0], [57.2, -195.5], [54.2, -191.5], [47.7, -181.5], [42.2, -170.0], [19.2, -85.0], [19.2, -80.5], [20.7, -76.5], [23.7, -73.0], [32.7, -65.5], [33.7, -64.0], [33.2, -63.0], [32.2, -62.0], [28.7, -61.0], [10.7, -56.5], [2.2, -53.0], [-5.3, -48.5], [-12.8, -42.0], [-19.8, -35.0], [-35.8, -13.0], [-42.3, -3.5], [-49.3, 11.5]]

DDP_LAWN = [(66, -150), (84, -150), (84, -78), (72, -58), (58, -66), (52, -110)]


def ddp_k(x, z):
    d = math.hypot(x - 45, (z + 20) * 0.8)
    return 1.12 - 0.0028 * d + 0.04 * math.sin(x / 23 + z / 31)


def ddp():
    P = Part("ddp")
    bm = bmesh.new()
    top = 20.6
    vs = [bm.verts.new((x, -1.0, z)) for x, z in DDP]
    f = bm.faces.new(vs)
    bm.normal_update()
    if f.normal.y < 0:
        f.normal_flip()
    ex = bmesh.ops.extrude_face_region(bm, geom=[f])
    nv = [e for e in ex["geom"] if isinstance(e, bmesh.types.BMVert)]
    for v in nv:
        v.co.y = top
    bm.normal_update()
    topf = [g for g in ex["geom"] if isinstance(g, bmesh.types.BMFace)][0]
    bmesh.ops.bevel(bm, geom=list(topf.edges), offset=9.5, segments=8, profile=0.5, affect="EDGES", clamp_overlap=True)
    # 지붕을 격자로 나눠 물결·잔디가 고르게
    for x in range(-60, 140, 6):
        bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(x, 0, 0), plane_no=(1, 0, 0))
    for z in range(-204, 80, 6):
        bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, z), plane_no=(0, 0, 1))
    for v in bm.verts:
        if v.co.y > 3:
            v.co.y = 3 + (v.co.y - 3) * ddp_k(v.co.x, v.co.z)
    bm.normal_update()

    def mat(face):
        if face.normal.y < -0.5:
            return None
        c = face.calc_center_median()
        if face.normal.y > 0.93 and inside(c.x, c.z, DDP_LAWN):
            return "GB_lawn"
        return "GB_alu"

    for face in bm.faces:
        # bmesh 면 법선은 three 좌표 기준 그대로 (Part.face가 V로 옮김)
        pass
    merge_bm(P, bm, mat, True, box_uv(7))
    bm.free()
    # 1층 유리 입구 (안쪽 오목한 면 두 곳) + 벤치 줄
    P.box(16, 4.2, 0.6, "GB_glassDark", 2, 0, -50.5, 0.55)
    P.box(14, 4.2, 0.6, "GB_glassDark", 30, 0, 11.5, -0.1)
    for x, z, ry in ((2, -46, 0.55), (30, 16, -0.1)):
        P.box(18, 0.35, 2.2, "GB_conc", x, 4.2, z, ry)  # 입구 위 차양
    P.finish()


# ═════════════════ 63빌딩 (금빛 유리 커튼월 + 세로 금빛 핀, 위로 좁아지는 육각 평면) ═════════════════
def hexp(hx, hz, cut):
    return [(-hx + cut, -hz), (hx - cut, -hz), (hx, 0), (hx - cut, hz), (-hx + cut, hz), (-hx, 0)]


def fins(P, poly, y0, y1, step=3.2, w=0.32, d=0.55, mat="GB_fin"):
    n = len(poly)
    for i in range(n):
        a, b = poly[i], poly[(i + 1) % n]
        ln = math.hypot(b[0] - a[0], b[1] - a[1])
        ex, ez = (b[0] - a[0]) / ln, (b[1] - a[1]) / ln
        # 바깥 법선 (다각형 가운데 0,0 반대쪽)
        nx, nz = ez, -ex
        mx, mz = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
        if nx * mx + nz * mz < 0:
            nx, nz = -nx, -nz
        ry = math.atan2(-ez, ex)
        k = max(1, int(ln / step))
        for j in range(1, k):
            t = j / k
            P.box(w, y1 - y0, d, mat, a[0] + (b[0] - a[0]) * t + nx * d / 2, y0, a[1] + (b[1] - a[1]) * t + nz * d / 2, ry)


def sixtythree():
    P = Part("sixtythree")
    tiers = [(31, 15, 10, 0, 196), (28, 13.5, 9, 196, 214), (24, 12, 8, 214, 230), (18, 10, 6, 230, 244)]
    for hx, hz, cut, y0, y1 in tiers:
        poly = hexp(hx, hz, cut)
        P.prism(poly, y0, y1, "GB_g63", None, 22)
        fins(P, poly, y0 + 0.2, y1 - 0.6)
        # 층 머리 띠 (금속 갓)
        P.prism(poly_offset(poly, -0.35), y1 - 0.6, y1, "GB_fin", "GB_conc", 4)
    # 옥상 기계실 + 안테나
    P.prism(hexp(12, 6.5, 4), 244, 247.5, "GB_fin", "GB_conc", 4)
    P.cyl(0.9, 0.6, 6, 10, "GB_steel", 0, 247.5, 0)
    P.cyl(0.4, 0.12, 10, 8, "GB_steel", 0, 253.5, 0)
    for s in (-1, 1):
        P.beam((s * 6, 247.5, 0), (0, 252, 0), 0.25, 0.25, "GB_steel")
    # 아래층 63스퀘어 (어두운 유리, 금빛 테) + 입구 차양·기둥
    P.box(92, 14, 46, "GB_g63low", 6, 0, 34, 0, (5, 1))
    # 옥상: 금빛 테 + 회색 지붕 + 유리 천창 두 줄
    for zz in (34 - 23.25, 34 + 23.25):
        P.box(93, 0.9, 0.6, "GB_fin", 6, 13.6, zz)
    for xx in (6 - 46.25, 6 + 46.25):
        P.box(0.6, 0.9, 46, "GB_fin", xx, 13.6, 34)
    P.box(91.6, 0.3, 45.6, "GB_conc", 6, 14.0, 34, 0, (8, 4))
    for zz in (26, 42):
        P.box(80, 0.9, 5, "GB_g63low", 6, 14.3, zz, 0, (5, 0.3))
        P.box(80, 0.15, 5.4, "GB_fin", 6, 15.2, zz)
    P.box(30, 0.6, 9, "GB_conc", 0, 6.5, 61.5)
    for x in (-13, -4.5, 4.5, 13):
        P.cyl(0.35, 0.35, 6.5, 10, "GB_steelWhite", x, 0, 65)
    P.box(130, 0.2, 110, "GB_paving", 0, 0, 20, 0, (16, 14))
    P.finish()



# ═════════════════ 명동성당 (붉은 벽돌 고딕: 뾰족 아치 창·버팀벽·종탑 첨탑) ═════════════════
def gable(P, w, h, ln, y, mat, over=0.5, ends=True, end_mat=None):
    """z 방향으로 놓인 맞배 지붕 (가운데 원점, y = 처마 높이). 박공 끝면도"""
    hw = w / 2 + over
    hl = ln / 2
    a, b, c = (-hw, y, 0), (0, y + h, 0), (hw, y, 0)
    for s0, s1 in ((a, b), (b, c)):
        P.face([(s0[0], s0[1], hl), (s1[0], s1[1], hl), (s1[0], s1[1], -hl), (s0[0], s0[1], -hl)], mat, [(0, 0), (1, 0), (1, ln / 3), (0, ln / 3)])
    P.face([(-hw, y - 0.3, hl), (hw, y - 0.3, hl), (hw, y - 0.3, -hl), (-hw, y - 0.3, -hl)], mat)
    for s in (-1, 1):
        P.beam((-hw, y, s * hl), (0, y + h, s * hl), 0.35, 0.35, "GB_stoneLight")
        P.beam((0, y + h, s * hl), (hw, y, s * hl), 0.35, 0.35, "GB_stoneLight")
        if ends:
            tri = [(-w / 2, y, s * (hl - 0.4)), (w / 2, y, s * (hl - 0.4)), (0, y + h * (w / 2) / hw, s * (hl - 0.4))]
            P.face(tri if s > 0 else list(reversed(tri)), end_mat or "GB_redBrick")
    P.beam((0, y + h, -hl), (0, y + h, hl), 0.3, 0.45, "GB_ridgeCap")


def pinnacle(P, x, y, z, r, h, mat="GB_stoneLight", top="GB_copper"):
    P.cyl(r, r, h * 0.45, 8, mat, x, y, z)
    P.cyl(r * 1.15, 0.03, h * 0.55, 8, top, x, y + h * 0.45, z)


def cathedral():
    P = Part("cathedral")
    T = 2.4
    P.box(54, T, 78, "GB_granite", 0, 0, -8, 0, (12, 1))
    steps(P, 0, 0, 31, T, 10, 1)
    nz0, nz1 = -38.0, 18.0
    L, zc = nz1 - nz0, (nz0 + nz1) / 2
    # 신랑 (가운데 높은 몸채) + 측랑
    P.box(14, 16, L, "GB_redBrick", 0, T, zc, 0, (L / 4, 4))
    for sx in (-1, 1):
        P.box(7, 9, L, "GB_redBrick", sx * 10.5, T, zc, 0, (L / 4, 2))
    P.push(0, 0, 0, zc)
    gable(P, 14, 8.5, L + 0.8, T + 16, "GB_slate", 0.6)
    P.pop()
    for sx in (-1, 1):
        # 측랑 외쪽 지붕
        P.face([(sx * 7, T + 13, nz1), (sx * 14.8, T + 9, nz1), (sx * 14.8, T + 9, nz0), (sx * 7, T + 13, nz0)][:: (1 if sx > 0 else -1)], "GB_slate")
        # 높은창 (신랑 윗벽, 측랑 지붕 위) + 측랑 창 + 버팀벽
        n = 8
        for i in range(n):
            zz = nz0 + 4 + i * (L - 8) / (n - 1)
            if -29 < zz < -19:
                continue
            gothic_arch(P, sx * 7.0, T + 13.6, zz, 1.5, 2.2, "GB_stained", 1, sx * math.pi / 2, mullion=False)
            gothic_arch(P, sx * 14.0, T + 2.2, zz, 1.8, 4.6, "GB_stained", 1, sx * math.pi / 2)
            bx = sx * 14.6
            P.box(1.2, 7.6, 1.3, "GB_redBrick", bx, T, zz + 2.4)
            P.beam((bx, T + 7.6, zz + 2.4), (sx * 13.9, T + 9.6, zz + 2.4), 1.25, 0.5, "GB_stoneLight")
            # 날개 버팀벽 (측랑 지붕 위로 신랑 벽에)
            P.beam((bx, T + 9.2, zz + 2.4), (sx * 7.2, T + 13.6, zz + 2.4), 0.6, 0.7, "GB_redBrick")
            pinnacle(P, bx, T + 7.6, zz + 2.4, 0.4, 2.2)
        # 처마 아래 돌림띠
        P.box(0.5, 0.4, L, "GB_stoneLight", sx * 7.1, T + 15.6, zc)
        P.box(0.5, 0.35, L, "GB_stoneLight", sx * 14.1, T + 8.65, zc)
    # 수랑 (십자 팔) + 박공 끝 장미창
    P.box(38, 16, 10, "GB_redBrick", 0, T, -24, 0, (10, 4))
    P.push(math.pi / 2, 0, 0, -24)
    gable(P, 10, 7, 38.8, T + 16, "GB_slate", 0.5)
    P.pop()
    for sx in (-1, 1):
        rose(P, sx * 19.05, T + 11.5, -24, 2.3, 1, sx * math.pi / 2)
        gothic_arch(P, sx * 19.05, T + 2, -24, 2.4, 5.5, "GB_stained", 1, sx * math.pi / 2)
        for sz in (-1, 1):
            P.box(1.2, 17, 1.2, "GB_redBrick", sx * 19.3, T, -24 + sz * 5.4)
            pinnacle(P, sx * 19.3, T + 17, -24 + sz * 5.4, 0.45, 3.2)
    # 제단부 (다각 반원 + 뾰족 창 + 원뿔 지붕)
    n = 7
    R = 7.0
    pts = [(R * math.cos(math.pi + math.pi * k / (n - 1)), nz0 + R * math.sin(math.pi + math.pi * k / (n - 1))) for k in range(n)]
    for k in range(n - 1):
        a, b = pts[k], pts[k + 1]
        P.face([(a[0], T, a[1]), (b[0], T, b[1]), (b[0], T + 16, b[1]), (a[0], T + 16, a[1])][::-1], "GB_redBrick", [(0, 0), (1, 0), (1, 4), (0, 4)])
        mx, mz = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
        ang = math.atan2(mx, mz - nz0)
        gothic_arch(P, mx, T + 6, mz, 1.4, 6.5, "GB_stained", 1, ang)
        P.box(0.9, 12, 1.2, "GB_redBrick", a[0] * 1.06, T, nz0 + (a[1] - nz0) * 1.06, ang)
    P.cyl(7.8, 0.4, 7, 12, "GB_slate", 0, T + 16, nz0, top=False)
    # 앞 종탑 (네모 벽돌탑 + 모서리 버팀벽 + 종루 창 + 팔각 첨탑·작은 첨탑)
    tz = nz1 + 4
    P.box(9, 29, 8, "GB_redBrick", 0, T, tz, 0, (3, 8))
    for y in (T + 12, T + 20.5, T + 29):
        P.box(9.6, 0.7, 8.6, "GB_stoneLight", 0, y, tz)
    for sx in (-1, 1):
        for sz in (-1, 1):
            P.box(1.4, 28, 1.4, "GB_redBrick", sx * 4.6, T, tz + sz * 4.1)
            pinnacle(P, sx * 4.6, T + 29.7, tz + sz * 4.1, 0.55, 4.0)
    for fx, fz, ry in ((0, tz + 4.0, 0), (0, tz - 4.0, math.pi), (4.5, tz, math.pi / 2), (-4.5, tz, -math.pi / 2)):
        for o in (-1.5, 1.5):
            ox, oz = (o, 0) if abs(ry) < 0.1 or abs(ry - math.pi) < 0.1 else (0, o)
            gothic_arch(P, fx + ox, T + 21.8, fz + oz, 1.3, 5.6, "GB_dark", 1, ry)
    gothic_arch(P, 0, T + 13, tz + 4.0, 2.2, 5.2, "GB_stained", 1, 0)
    # 팔각 첨탑 (구리) + 갈빗대 + 작은 지붕창 + 십자가
    sy = T + 29.7
    P.cyl(4.0, 0.15, 15.5, 8, "GB_copper", 0, sy, tz, phase=math.pi / 8)
    for k in range(8):
        a = math.pi / 8 + 2 * math.pi * k / 8
        P.beam((4.0 * math.cos(a), sy, tz + 4.0 * math.sin(a)), (0.15 * math.cos(a), sy + 15.5, tz + 0.15 * math.sin(a)), 0.18, 0.18, "GB_copper")
    for k in range(4):
        a = math.pi / 2 * k
        P.push(-a + math.pi / 2, 0, 0, tz)
        P.box(1.0, 1.6, 1.2, "GB_copper", 0, sy + 3, 3.2)
        P.pop()
    P.box(0.25, 2.4, 0.25, "GB_ridgeCap", 0, sy + 15.3, tz)
    P.box(1.3, 0.25, 0.25, "GB_ridgeCap", 0, sy + 16.6, tz)
    # 정면 박공벽 (종탑 양옆) + 정문 (겹 아치)
    for sx in (-1, 1):
        P.box(7, 11, 1, "GB_redBrick", sx * 10.5, T, nz1 + 0.5)
        gothic_arch(P, sx * 10.5, T + 2, nz1 + 1.0, 2.0, 5.5, "GB_stained", 1, 0)
    for k, (ww, hh) in enumerate(((5.4, 7.2), (4.6, 6.6), (3.8, 6.0))):
        gothic_arch(P, 0, T, tz + 4.0 + 0.06 * (3 - k), ww, hh, "GB_door" if k == 2 else "GB_redBrick", 1, 0, rim="GB_stoneLight", rim_w=0.3, mullion=False)
    P.finish()
    INFO["cathedral"] = dict(clockY=T + 22, clockZ=tz + 4.2)



# ═════════════════ 평화의 문 (올림픽공원): 위로 휘어 오르는 두 날개 + 네 기둥 + 오륜 ═════════════════
def peace_gate():
    P = Part("peace-gate")
    P.box(110, 0.15, 90, "GB_paving", 0, 0, 8, 0, (14, 11))
    # 네 기둥 (2개씩): 굽·몸·머리, 세로 홈
    for sx in (-1, 1):
        for sz in (-1, 1):
            x, z = sx * 6.4, sz * 6
            P.box(5.0, 0.8, 6.3, "GB_conc", x, 0.15, z)
            P.box(4.2, 15.4, 5.5, "GB_conc", x, 0.95, z, 0, (1, 3))
            P.box(4.8, 0.8, 6.1, "GB_conc", x, 16.2, z)
            for k in (-1, 0, 1):
                P.box(0.25, 13, 0.12, "GB_metalGray", x + k * 1.2, 2.2, z + sz * 2.78)
    # 두 날개: 매끈한 판 (위 회색 금속, 아래 오방색 그림), 끝이 위로 들리고 앞뒤 끝도 살짝 들림
    S, Vn = 24, 10
    for sx in (-1, 1):
        def surf(i, j, top):
            t = i / S
            s = j / Vn * 2 - 1
            x = sx * (2 + t * 31)
            w = 11 + t * 4.5
            y = 17 + t * t * 9 + 0.9 * s * s * (0.3 + t) + (2.0 * (1 - 0.35 * t) if top else 0.0)
            return (x, y, s * w)

        P.grid(S, Vn, lambda i, j: surf(i, j, True), lambda i, j: (i / S * 6, j / Vn * 3), "GB_metalGray", lambda n, p: n[1] > 0)
        P.grid(S, Vn, lambda i, j: surf(i, j, False), lambda i, j: (i / S * 2.2, j / Vn), "GB_paint", lambda n, p: n[1] < 0)
        for j in (0, Vn):  # 앞뒤 옆면
            for i in range(S):
                a, b = surf(i, j, False), surf(i + 1, j, False)
                c, d = surf(i + 1, j, True), surf(i, j, True)
                P.face2([a, b, c, d], "GB_metalGray")
        for j in range(Vn):  # 끝면
            a, b = surf(S, j, False), surf(S, j + 1, False)
            P.face2([a, b, surf(S, j + 1, True), surf(S, j, True)], "GB_metalGray")
        # 날개 아래 갈빗대 (판을 받치는 보)
        for k in range(1, 6):
            t = k / 6
            x = sx * (2 + t * 31)
            y = 17 + t * t * 9
            w = 11 + t * 4.5
            P.beam((x, y - 0.25, -w * 0.95), (x, y - 0.25, w * 0.95), 0.35, 0.45, "GB_metalGray")
    # 가운데 보 + 오륜
    P.box(16, 2.4, 6, "GB_conc", 0, 14.6, 0)
    for i, m in enumerate(["GB_ring1", "GB_ring2", "GB_ring3", "GB_ring4", "GB_ring5"]):
        torus(P, 0.9, 0.14, m, (-2.2 + (i % 3) * 2.2 + (1.1 if i >= 3 else 0), 12.8 + 0.0 if i >= 3 else 13.6, 3.1 + 0.05 * i), "z", 28, 6)
    # '꺼지지 않는 불' 받침 (불꽃은 three.js 쪽, 일렁임)
    lathe(P, [(0, 1.65), (0.9, 1.6), (1.3, 1.2), (1.6, 0.6), (1.62, 0.0)], 0, 0, 24, 24, "GB_conc")
    P.box(4.6, 0.3, 4.6, "GB_granite", 0, 0, 24)
    P.finish()


# ═════════════════ 롯데월드 매직아일랜드 · 마법의 성 ═════════════════
def castle_tower(P, x, z, r, h, cone, y0=2.3, win=True, merlon=True):
    P.cyl(r * 1.08, r, 1.0, 20, "GB_castle", x, y0, z)
    P.cyl(r, r, h, 20, "GB_castle", x, y0, z, uvu=max(1, r))
    if win:
        for k in range(4):
            a = math.pi / 4 + k * math.pi / 2
            for yy in ([h * 0.35, h * 0.68] if h > 12 else [h * 0.55]):
                gothic_arch(P, x + math.cos(a) * r, y0 + yy, z + math.sin(a) * r, r * 0.28, r * 0.55, "GB_winBlue", 1, math.atan2(math.cos(a), math.sin(a)), rim="GB_castle", rim_w=0.12, mullion=False)
    top = y0 + h
    if merlon:
        P.cyl(r * 1.18, r * 1.18, 0.5, 20, "GB_castle", x, top - 0.5, z)
        n = max(8, int(r * 4))
        for k in range(n):
            a = 2 * math.pi * k / n
            P.box(r * 0.32, 0.6, 0.35, "GB_castle", x + math.cos(a) * r * 1.13, top, z + math.sin(a) * r * 1.13, math.atan2(math.cos(a), math.sin(a)) + math.pi / 2)
    # 비늘 지붕 (살짝 오목한 원뿔) + 금빛 끝
    prof = [(0, r * 1.25), (cone * 0.25, r * 0.95), (cone * 0.55, r * 0.55), (cone * 0.85, r * 0.18), (cone, 0.02)]
    n = 24
    rings = [[(x + rr * math.cos(2 * math.pi * k / n), top + 0.5 + yy, z + rr * math.sin(2 * math.pi * k / n)) for k in range(n + 1)] for yy, rr in prof]
    for j in range(len(prof) - 1):
        for k in range(n):
            P.face([rings[j][k + 1], rings[j][k], rings[j + 1][k], rings[j + 1][k + 1]], "GB_scale",
                   [((k + 1) / n * max(2, r * 2), j / 4 * cone / 3), (k / n * max(2, r * 2), j / 4 * cone / 3), (k / n * max(2, r * 2), (j + 1) / 4 * cone / 3), ((k + 1) / n * max(2, r * 2), (j + 1) / 4 * cone / 3)], True)
    P.cyl(r * 1.27, r * 1.27, 0.25, 24, "GB_gold", x, top + 0.4, z)
    P.cyl(0.06, 0.22, cone * 0.22, 6, "GB_gold", x, top + 0.5 + cone, z)
    ellipsoid(P, x, top + 0.5 + cone + cone * 0.08, z, 0.25, 0.25, 0.25, "GB_gold", 8, 6)
    return top


def magic_island():
    P = Part("magic-island")
    P.cyl(30, 31, 2.2, 48, "GB_granite", 0, 0, -10, uvu=12)
    P.cyl(29.6, 29.6, 0.08, 48, "GB_sand", 0, 2.2, -10)
    # 몸채 + 높은 가운데 집 (뾰족 창, 박공 지붕)
    P.box(22, 12, 14, "GB_castle", 0, 2.3, -14, 0, (3, 1.5))
    P.box(12, 20, 9, "GB_castle", 0, 2.3, -15, 0, (2, 2.5))
    for x in (-8, -4, 4, 8):
        for yy in (4.5, 9.0):
            gothic_arch(P, x, 2.3 + yy - 2.2, -7.0, 1.3, 2.4, "GB_winBlue", 1, 0, rim="GB_castle", rim_w=0.18, mullion=False)
    for x in (-3, 0, 3):
        gothic_arch(P, x, 2.3 + 14, -10.5, 1.4, 3.2, "GB_winBlue", 1, 0, rim="GB_castle", rim_w=0.18, mullion=False)
    rose(P, 0, 2.3 + 8.5, -6.95, 1.6, 1, 0, "GB_winBlue", "GB_gold", 20)
    P.push(math.pi / 2, 0, 0, -14)
    gable(P, 14, 5, 22, 2.3 + 12, "GB_scale", 0.4, True, "GB_castle")
    P.pop()
    castle_tower(P, 0, -15, 3.6, 26, 16, merlon=False)
    for x, z, r, h, c in [(-11, -8, 2.6, 15, 10), (11, -8, 2.6, 15, 10), (-11, -21, 2.2, 13, 9), (11, -21, 2.2, 13, 9), (-6, -6, 1.5, 18, 8), (6, -6, 1.5, 18, 8), (-4, -22, 1.4, 22, 9), (4, -22, 1.4, 22, 9)]:
        castle_tower(P, x, z, r, h, c, merlon=r > 2)
    # 앞 성문 (두 탑 + 아치 문)
    castle_tower(P, -6, 14, 2.6, 9, 11)
    castle_tower(P, 6, 14, 2.6, 9, 11)
    P.box(8, 6, 3, "GB_castle", 0, 2.3, 14)
    gothic_arch(P, 0, 2.3, 15.5, 3.2, 4.6, "GB_dark", 1, 0, rim="GB_castle", rim_w=0.3, mullion=False)
    for k in range(5):
        P.box(1.0, 0.8, 3.2, "GB_castle", -3.2 + k * 1.6, 8.3, 14)
    # 자이로드롭
    P.cyl(1.4, 1.8, 66, 12, "GB_steelWhite", 20, 2.3, 0)
    P.cyl(4, 4, 3, 16, "GB_red", 20, 42.3, 0)
    P.cyl(2.4, 2.4, 1.2, 12, "GB_steelWhite", 20, 68.3, 0)
    # 다리 (청록 아치 난간)
    P.box(9, 0.8, 38, "GB_conc", 0, 2.6, 36)
    for sx in (-1, 1):
        for i in range(4):
            z0 = 19 + i * 9.5
            pts = [(sx * 4.6, 3.4 + math.sin(k / 12 * math.pi) * 4.5, z0 + k / 12 * 9.5) for k in range(13)]
            tube(P, pts, 0.2, "GB_teal", 8)
            for k in range(1, 12, 2):
                P.beam((sx * 4.6, 3.4, pts[k][2]), pts[k], 0.08, 0.08, "GB_teal")
        P.beam((sx * 4.6, 3.4, 17), (sx * 4.6, 3.4, 55), 0.25, 0.2, "GB_teal")
    P.finish()


# ═════════════════ 세빛섬 + 반포대교·잠수교 (dioramaModels4.ts sebitseom 과 같은 자리) ═════════════════
def oval_lathe(P, prof, ox, fl, mat, n=48, top=False, uvu=None):
    """push 된 좌표계 안에서 (ox, 0) 중심, z 로 fl 배 납작한 돌림체. prof = [(높이, 반지름)…]"""
    rings = [[(ox + r * math.cos(2 * math.pi * k / n), yy, r * fl * math.sin(2 * math.pi * k / n)) for k in range(n)] for yy, r in prof]
    for j in range(len(prof) - 1):
        for k in range(n):
            k2 = (k + 1) % n
            u0, u1 = (k / n, (k + 1) / n) if uvu is None else (uvu * k / n, uvu * (k + 1) / n)
            P.face([rings[j][k2], rings[j][k], rings[j + 1][k], rings[j + 1][k2]], mat, [(u1, 0), (u0, 0), (u0, 1), (u1, 1)], True)
    if top:
        P.face(list(reversed(rings[-1])), mat)


def oval_ring(P, ox, fl, y, r0, r1, h, mat, n=48):
    """납작한 고리 판 (층 슬래브 끝·난간 띠): 안 반지름 r0, 바깥 r1, 두께 h"""
    def pt(r, k, yy):
        a = 2 * math.pi * k / n
        return (ox + r * math.cos(a), yy, r * fl * math.sin(a))
    for k in range(n):
        k2 = (k + 1) % n
        P.face([pt(r1, k2, y), pt(r1, k, y), pt(r1, k, y + h), pt(r1, k2, y + h)], mat)
        P.face([pt(r0, k, y), pt(r0, k2, y), pt(r0, k2, y + h), pt(r0, k, y + h)], mat)
        P.face([pt(r0, k, y + h), pt(r0, k2, y + h), pt(r1, k2, y + h), pt(r1, k, y + h)], mat)
        P.face([pt(r1, k, y), pt(r1, k2, y), pt(r0, k2, y), pt(r0, k, y)], mat)


def rail(P, a, c, h=1.1, gap=1.6, mat="GB_steelWhite", post=0.08):
    """난간: 기둥 + 위 손잡이"""
    d = sub(c, a)
    ln = math.sqrt(dot(d, d))
    n = max(1, int(ln / gap))
    for i in range(n + 1):
        p = add(a, mul(d, i / n))
        P.box(post, h, post, mat, p[0], p[1], p[2])
    P.beam(add(a, (0, h, 0)), add(c, (0, h, 0)), 0.1, 0.1, mat)


def sebitseom():
    P = Part("sebitseom")
    isl = [
        (-38, -4, 24, 0.46, 0.12, [(0.96, 5.6, 0), (1.0, 5.4, 2.5), (0.88, 5.2, 5), (0.62, 4.6, 7.5)]),
        (14, -16, 15, 0.6, -0.2, [(0.95, 5.0, 0), (0.98, 4.6, -1.2), (0.7, 4.0, -2.4)]),
        (50, 14, 11, 0.8, 0.5, [(0.9, 5.0, 0)]),
    ]
    for i, (x, z, R, fl, ry, lv) in enumerate(isl):
        gm = f"GB_isl{i + 1}"
        P.push(ry, x, 0, z)
        # 부유체 (흰 뜬 바닥 + 아래 짙은 물 닿는 띠)
        oval_lathe(P, [(0.0, R * 1.02), (0.6, R * 1.05), (2.2, R * 1.08)], 0, fl, "GB_pont", top=True)
        oval_ring(P, 0, fl, 2.2, R * 1.0, R * 1.08, 0.12, "GB_steelWhite")
        y = 2.2
        for j, (k, h, ox) in enumerate(lv):
            r0 = R * k
            r1 = R * (lv[j + 1][0] if j + 1 < len(lv) else k * 0.8)
            circ = 2 * math.pi * r0 * (1 + fl) / 2
            # 아래가 살짝 좁고 위로 부푼 둥근 유리 띠 (가로 4m 마다 무늬 한 칸)
            oval_lathe(P, [(y, r0 * 0.94), (y + h * 0.5, r0), (y + h, r0 * 0.97)], ox, fl, gm, uvu=round(circ / 4))
            # 세로 멀리언 (유리 띠 바깥에 얇게 튀어나온 흰 살)
            nm = max(12, int(circ / 4))
            for m in range(nm):
                a = 2 * math.pi * m / nm
                c0 = (ox + r0 * 0.95 * math.cos(a), y, r0 * 0.95 * fl * math.sin(a))
                c1 = (ox + r0 * 1.01 * math.cos(a), y + h * 0.5, r0 * 1.01 * fl * math.sin(a))
                c2 = (ox + r0 * 0.98 * math.cos(a), y + h, r0 * 0.98 * fl * math.sin(a))
                P.beam(c0, c1, 0.18, 0.18, "GB_steelWhite")
                P.beam(c1, c2, 0.18, 0.18, "GB_steelWhite")
            # 층 사이 흰 슬래브 끝 (위층이 조금 나오거나 들어감) + 슬래브 아래 짙은 그늘 띠
            rs = max(r0, r1) * 1.03
            oval_ring(P, ox, fl, y + h, 0.2, rs, 0.45, "GB_pont")
            oval_ring(P, ox, fl, y + h - 0.12, rs * 0.97, rs * 0.99, 0.12, "GB_metalGray")
            y += h + 0.45
        # 옥상: 테라스 난간 기둥 + 손잡이
        k, h, ox = lv[-1]
        rr = R * k * 0.9
        nposts = 36
        pts = [(ox + rr * math.cos(2 * math.pi * m / nposts), y, rr * fl * math.sin(2 * math.pi * m / nposts)) for m in range(nposts)]
        for m in range(nposts):
            rail(P, pts[m], pts[(m + 1) % nposts], 1.0, 10, "GB_steelWhite", 0.1)
        # 옥상 기계실 작은 둥근 덩어리
        oval_lathe(P, [(y, R * k * 0.3), (y + 2.2, R * k * 0.3)], ox, fl, "GB_steelWhite", n=24, top=True)
        if i == 2:
            # 솔빛: 흰 강철 그물 껍질 (위도·경도 관)
            rx, rz, H = R * 1.05, R * 1.05 * fl, 15

            def S(u, v):
                return (rx * math.cos(v) * math.cos(u), 2.2 + math.sin(v) * H, rz * math.cos(v) * math.sin(u))
            for kk in range(14):
                u = kk / 14 * math.pi * 2
                tube(P, [S(u, j / 10 * 1.35) for j in range(11)], 0.22, "GB_steelWhite", 6)
                for v in (0.35, 0.7, 1.05):
                    tube(P, [S(u + t / 4 * math.pi / 7, v) for t in range(5)], 0.17, "GB_steelWhite", 6)
                tube(P, [S(u, 0.35), S(u + math.pi / 7, 0.7)], 0.13, "GB_steelWhite", 5)
                tube(P, [S(u + math.pi / 7, 0.35), S(u, 0.7)], 0.13, "GB_steelWhite", 5)
            for v in (0.35, 0.7, 1.05):
                pass
        P.pop()
    # 예빛섬 (작은 둥근 섬 + 반구 지붕 무대)
    P.cyl(8, 8, 2, 32, "GB_pont", -4, 0, 34)
    lathe(P, [(math.sin(a / 8 * math.pi / 2) * 6, math.cos(a / 8 * math.pi / 2) * 6) for a in range(9)], -4, 2, 34, 32, "GB_railGlass", False)
    for kk in range(8):
        a = kk / 8 * math.pi * 2
        tube(P, [(-4 + math.cos(a) * 6.05 * math.cos(v / 6 * math.pi / 2), 2 + 6.05 * math.sin(v / 6 * math.pi / 2), 34 + math.sin(a) * 6.05 * math.cos(v / 6 * math.pi / 2)) for v in range(7)], 0.12, "GB_steelWhite", 5)
    # 섬 잇는 다리 (바닥판 + 양쪽 난간)
    for a, c in [((-38, 2, -4), (14, 2, -16)), ((14, 2, -16), (50, 2, 14)), ((-38, 2, -4), (-4, 2, 34)), ((-4, 2, 34), (-4, 2, 64)), ((50, 2, 14), (50, 2, 64))]:
        P.beam(a, c, 3, 0.5, "GB_bridge")
        d = norm(sub(c, a))
        sd = (d[2] * 1.4, 0, -d[0] * 1.4)
        for sgn in (-1, 1):
            rail(P, add(add(a, mul(sd, sgn)), (0, 0.5, 0)), add(add(c, mul(sd, sgn)), (0, 0.5, 0)), 1.0, 2.0, "GB_steelWhite", 0.08)
    # ── 반포대교(위) + 잠수교(아래): x -200..200, 중심 z = -88 ──
    Z = -88
    P.box(400, 1.6, 22, "GB_bridge", 0, 16.6, Z)  # 위 바닥판
    P.box(400, 1.4, 1.0, "GB_bridge", 0, 15.6, Z - 10.4)  # 바닥판 아래 가장자리 보
    P.box(400, 1.4, 1.0, "GB_bridge", 0, 15.6, Z + 10.4)
    for zz in (-7, -2.5, 2.5, 7):
        P.box(400, 1.6, 1.6, "GB_pier", 0, 14.4, Z + zz)  # 상자형 거더
    for sgn in (-1, 1):
        P.box(400, 0.9, 0.5, "GB_conc", 0, 18.2, Z + sgn * 10.8)  # 방호벽
        P.box(400, 0.12, 0.12, "GB_steel", 0, 19.4, Z + sgn * 10.8)
        for x in range(-198, 200, 4):
            P.box(0.1, 0.4, 0.1, "GB_steel", x, 19.1, Z + sgn * 10.8)
        # 달빛무지개분수 노즐 줄 (다리 옆구리)
        P.box(400, 0.35, 0.5, "GB_metalGray", 0, 16.2, Z + sgn * 11.3)
        for x in range(-198, 200, 3):
            P.box(0.25, 0.25, 0.6, "GB_steel", x, 16.25, Z + sgn * 11.5)
    for x in range(-180, 181, 45):
        for sgn in (-1, 1):
            P.cyl(1.6, 1.6, 12.8, 16, "GB_pier", x, 0, Z + sgn * 5.5, smooth=True)  # 둥근 교각 둘
        P.box(5, 1.8, 21, "GB_pier", x, 12.8, Z)  # 교각 머리
        P.box(5.6, 1.0, 14, "GB_conc", x, 0, Z)  # 교각 받침
    # 잠수교: 낮은 바닥 + 낮은 교각 + 난간
    P.box(400, 0.9, 16, "GB_conc", 0, 3.4, Z)
    P.box(400, 0.12, 9, "GB_metalGray", 0, 4.3, Z)  # 차로
    for sgn in (-1, 1):
        P.box(400, 0.12, 2.6, "GB_sand", 0, 4.3, Z + sgn * 6.4)  # 보행로
        rail(P, (-200, 4.3, Z + sgn * 7.9), (200, 4.3, Z + sgn * 7.9), 1.0, 2.5, "GB_steelWhite", 0.08)
    for x in range(-195, 200, 15):
        P.box(1.6, 3.4, 12, "GB_pier", x, 0, Z)
    P.finish()


# ═════════════════ 별마당도서관 (dioramaModels3.ts coex 와 같은 자리) ═════════════════
def shelf_wall(P, a, c, h, depth, face_sign):
    """a→c 를 따라 선 책장 벽: 책 무늬 뒤판 + 1.7m 마다 앞으로 나온 나무 칸살"""
    d = sub(c, a)
    ln = math.sqrt(dot(d, d))
    dn = mul(d, 1 / ln)
    nrm = (dn[2] * face_sign, 0, -dn[0] * face_sign)  # 책장이 보는 쪽
    y0 = a[1]
    q = [a, c, add(c, (0, h, 0)), add(a, (0, h, 0))]
    uv = [(0, 0), (ln / 1.7, 0), (ln / 1.7, h / 1.7), (0, h / 1.7)]
    if face_sign < 0:
        q.reverse()
        uv.reverse()
    P.face(q, "GB_shelf", uv)
    off = mul(nrm, depth)
    nv = int(round(ln / 1.7))
    for i in range(nv + 1):
        p = add(add(a, mul(d, i / nv)), mul(off, 0.5))
        P.beam(p, add(p, (0, h, 0)), 0.14, depth, "GB_woodLight")
    nh = int(round(h / 1.7))
    for j in range(nh + 1):
        yy = min(h - 0.07, j * 1.7)
        p0 = add(add(a, (0, yy, 0)), mul(off, 0.5))
        P.beam(p0, add(p0, d), depth, 0.14, "GB_woodLight")


def coex():
    P = Part("coex")
    HX, HZ, H, SH = 34, 26, 16, 13
    # 나무 바닥
    P.box(HX * 2, 0.3, HZ * 2, "GB_floorWood", 0, 0, 0, uv=(HX / 6, HZ / 6))
    # 둘레 벽 서가 (뒤·양옆, 11m)
    P.box(HX * 2 - 4, 11, 1.0, "GB_woodLight", 0, 0.3, -HZ + 1.0)
    shelf_wall(P, (-HX + 2, 0.3, -HZ + 1.55), (HX - 2, 0.3, -HZ + 1.55), 11, 0.45, 1)
    for sx in (-1, 1):
        P.box(1.0, 11, HZ * 2 - 6, "GB_woodLight", sx * (HX - 1.0), 0.3, 1)
        a, c = (sx * (HX - 1.55), 0.3, -HZ + 4), (sx * (HX - 1.55), 0.3, HZ - 2)
        shelf_wall(P, a, c, 11, 0.45, -sx)
    # 둥근 네모 서가 탑 둘 (13m) — 칸살이 사방으로
    for tx, tz, rx, rz in [(-13, -6, 7.5, 5.2), (13, -2, 6.5, 6.5)]:
        n = 64
        circ = math.pi * (rx + rz)
        oval = [(rx * math.cos(2 * math.pi * k / n), rz * math.sin(2 * math.pi * k / n)) for k in range(n)]
        P.push(0, tx, 0, tz)
        for k in range(n):
            k2 = (k + 1) % n
            a, c = oval[k], oval[k2]
            P.face([(c[0], 0.3, c[1]), (a[0], 0.3, a[1]), (a[0], 0.3 + SH, a[1]), (c[0], 0.3 + SH, c[1])], "GB_shelf",
                   [(circ / 1.7 * (k + 1) / n, 0), (circ / 1.7 * k / n, 0), (circ / 1.7 * k / n, SH / 1.7), (circ / 1.7 * (k + 1) / n, SH / 1.7)])
        nv = int(round(circ / 1.7))
        for i in range(nv):
            a = 2 * math.pi * i / nv
            p = (rx * 1.03 * math.cos(a), 0.3, rz * 1.03 * math.sin(a))
            P.beam(p, add(p, (0, SH, 0)), 0.14, 0.45, "GB_woodLight")
        for j in range(int(SH / 1.7) + 1):
            yy = 0.3 + min(SH - 0.1, j * 1.7)
            oval_ring(P, 0, rz / rx, yy, rx * 0.99, rx * 1.07, 0.14, "GB_woodLight", n)
        oval_ring(P, 0, rz / rx, 0.3 + SH, 0.1, rx + 0.25, 0.5, "GB_woodLight", n)
        oval_ring(P, 0, rz / rx, 0.3, rx, rx + 0.3, 0.12, "GB_woodLight", n)
        P.pop()
    # 2층 회랑 (흰 띠 + 유리 난간) · 에스컬레이터
    for sx in (-1, 1):
        P.box(9, 0.9, HZ * 2 - 6, "GB_conc", sx * (HX - 6.2), 5.6, 1)
        P.face([(sx * (HX - 10.7), 6.5, -HZ + 4), (sx * (HX - 10.7), 6.5, HZ - 2), (sx * (HX - 10.7), 7.6, HZ - 2), (sx * (HX - 10.7), 7.6, -HZ + 4)], "GB_railGlass")
        P.face([(sx * (HX - 10.7), 6.5, HZ - 2), (sx * (HX - 10.7), 6.5, -HZ + 4), (sx * (HX - 10.7), 7.6, -HZ + 4), (sx * (HX - 10.7), 7.6, HZ - 2)], "GB_railGlass")
        P.box(0.12, 0.1, HZ * 2 - 6, "GB_steel", sx * (HX - 10.7), 7.6, 1)
        for zz in range(-HZ + 6, HZ - 2, 6):
            P.cyl(0.35, 0.35, 5.6, 12, "GB_steelWhite", sx * (HX - 9.5), 0.3, zz)
        ex = sx * (HX - 14)
        a, c = (ex, 0.3, 16), (ex, 6.5, 6)
        P.beam(a, c, 1.6, 0.9, "GB_metalGray")
        # 계단 판 (톱니)
        for s in range(16):
            t0, t1 = s / 16, (s + 1) / 16
            p0 = add(a, mul(sub(c, a), t0))
            p1 = add(a, mul(sub(c, a), t1))
            P.box(1.2, 0.18, abs(p1[2] - p0[2]), "GB_steel", ex, p1[1] + 0.45, (p0[2] + p1[2]) / 2)
        for e in (-0.85, 0.85):
            P.beam(add(a, (e, 0.9, 0)), add(c, (e, 0.9, 0)), 0.1, 1.0, "GB_railGlass")
            P.beam(add(a, (e, 1.95, 0)), add(c, (e, 1.95, 0)), 0.14, 0.1, "GB_metalGray")
    # 뒤 유리벽 (2층 위로 창 격자)
    P.box(HX * 2 - 4, H - 11.3, 0.3, "GB_glassDark", 0, 11.3, -HZ + 1.2)
    for x in range(-HX + 2, HX - 1, 4):
        P.box(0.2, H - 11.3, 0.4, "GB_steelWhite", x, 11.3, -HZ + 1.4)
    P.box(HX * 2 - 4, 0.25, 0.4, "GB_steelWhite", 0, 11.3 + (H - 11.3) / 2, -HZ + 1.4)
    # 긴 탁자·의자 · 계단식 좌석
    for i in range(6):
        tx, tz = -14 + (i % 3) * 14, 9 + (i // 3) * 7
        P.box(5, 0.12, 1.8, "GB_woodLight", tx, 0.95, tz)
        for lx in (-2.2, 2.2):
            P.box(0.15, 0.65, 1.5, "GB_metalGray", tx + lx, 0.3, tz)
        for k in range(4):
            for sz in (-1, 1):
                P.box(0.6, 0.45, 0.6, "GB_steelWhite", tx - 1.8 + k * 1.2, 0.3, tz + sz * 1.35)
    for k in range(4):
        P.box(12, 0.45, 1.6, "GB_woodLight", 0, 0.3 + k * 0.45, -16 - k * 1.6)
    # 천장: 양옆 큰 보 + 삼각 격자 강철 천창 살 (유리는 three 쪽 반투명 판)
    for sx in (-1, 1):
        P.box(0.6, 0.9, HZ * 2, "GB_steelWhite", sx * HX, H - 0.4, 0)
    for x in range(-HX, HX + 1, 8):
        P.beam((x, H, -HZ), (x, H, HZ), 0.2, 0.3, "GB_steelWhite")
    for x in range(-HX, HX, 8):
        for zz in range(-HZ, HZ, 8):
            P.beam((x, H + 0.1, zz), (x + 8, H + 0.1, min(HZ, zz + 8)), 0.09, 0.12, "GB_steelWhite")
            P.beam((x + 8, H + 0.1, zz), (x, H + 0.1, min(HZ, zz + 8)), 0.09, 0.12, "GB_steelWhite")
    P.finish()


# ═════════════════ 동상 둘 (dioramaModels8.ts 와 같은 자리·크기). 몸은 메타볼로 매끈하게 한 덩어리 ═════════════════
def flare_box(P, w, h, d, fx, fz, x, y, z, mat):
    """위가 fx·fz 만큼 넓어지거나(+) 좁아지는(-) 상자"""
    b = [(-w / 2, 0, -d / 2), (w / 2, 0, -d / 2), (w / 2, 0, d / 2), (-w / 2, 0, d / 2)]
    t = [(-w / 2 - fx, h, -d / 2 - fz), (w / 2 + fx, h, -d / 2 - fz), (w / 2 + fx, h, d / 2 + fz), (-w / 2 - fx, h, d / 2 + fz)]
    b = [(p[0] + x, p[1] + y, p[2] + z) for p in b]
    t = [(p[0] + x, p[1] + y, p[2] + z) for p in t]
    for i in range(4):
        j = (i + 1) % 4
        P.face([b[j], b[i], t[i], t[j]], mat)
    P.faceup(t, mat)


class Fig:
    """사람 크기(m)로 만든 동상 몸 → k배, x 좌우 뒤집어 (X, Y, Z) 에 (Figure.put 과 같음).
    덩어리(공·마디)는 메타볼로 녹여 붙이고, 얇은 것(손가락·책·칼)은 그냥 면으로."""

    def __init__(self, k, X, Y, Z):
        self.k, self.o = k, (X, Y, Z)
        self.mb = bpy.data.metaballs.new("fig")
        self.mb.resolution = 0.1
        self.mb.render_resolution = 0.1
        self.mb.threshold = 0.52
        self.ob = bpy.data.objects.new("fig", self.mb)
        bpy.context.scene.collection.objects.link(self.ob)
        self.meshes = []  # (점 목록 목록, 재질)

    def w(self, p):
        x, y, z = p
        return (-x * self.k + self.o[0], y * self.k + self.o[1], z * self.k + self.o[2])

    def ell(self, rx, ry, rz, x, y, z):
        e = self.mb.elements.new(type="ELLIPSOID")
        e.co = V(*self.w((x, y, z)))
        e.radius = 1 / 0.6
        e.stiffness = 2.0
        # Blender 축: x = x, y = -z, z = y
        e.size_x, e.size_y, e.size_z = rx * self.k, rz * self.k, ry * self.k

    def seg(self, a, c, r1, r2):
        d = math.dist(a, c)
        n = max(2, int(d / (min(r1, r2) * 0.8)) + 1)
        for i in range(n):
            t = i / (n - 1)
            r = r1 + (r2 - r1) * t
            self.ell(r, r, r, *[a[j] + (c[j] - a[j]) * t for j in range(3)])

    def lathe(self, prof, sx, sz, oz=0.0, oy=0.0):
        for (y0, r0), (y1, r1) in zip(prof, prof[1:]):
            n = max(1, int((y1 - y0) / 0.04))
            for i in range(n):
                t = (i + 0.5) / n
                r = r0 + (r1 - r0) * t
                self.ell(r * sx, (y1 - y0) / n * 1.5, r * sz, 0, oy + y0 + (y1 - y0) * t, oz)

    def box(self, w, h, d, x, y, z, rx=0.0, rz=0.0):
        """가운데가 (x, y, z) 인 상자, x축으로 rx 돌린 뒤 z축으로 rz 돌림"""
        pts = []
        for sx_, sy_, sz_ in [(-1, -1, 1), (1, -1, 1), (1, 1, 1), (-1, 1, 1), (-1, -1, -1), (1, -1, -1), (1, 1, -1), (-1, 1, -1)]:
            px, py, pz = sx_ * w / 2, sy_ * h / 2, sz_ * d / 2
            py, pz = py * math.cos(rx) - pz * math.sin(rx), py * math.sin(rx) + pz * math.cos(rx)
            px, py = px * math.cos(rz) - py * math.sin(rz), px * math.sin(rz) + py * math.cos(rz)
            pts.append(self.w((px + x, py + y, pz + z)))
        f = [(0, 1, 2, 3), (5, 4, 7, 6), (1, 5, 6, 2), (4, 0, 3, 7), (3, 2, 6, 7), (4, 5, 1, 0)]
        # x 뒤집기로 감김이 바뀌므로 거꾸로
        self.meshes.append([[pts[i] for i in reversed(q)] for q in f])

    def ring(self, R, r, y, z, sx=1.0, sz=1.0, tilt=0.0, n=28):
        """허리띠·깃 같은 둥근 고리 (가는 관)"""
        pts = []
        for i in range(n + 1):
            a = 2 * math.pi * i / n
            px, pz = R * sx * math.cos(a), R * sz * math.sin(a)
            pts.append(self.w((px, y + pz * math.sin(tilt), z + pz * math.cos(tilt))))
        self.meshes.append(("tube", pts, r * self.k))

    def finish(self, P, mat):
        for m in self.meshes:
            if m[0] == "tube":
                tube(P, m[1], m[2], mat, 6)
            else:
                for q in m:
                    P.face(q, mat)
        merge_object(P, self.ob, mat, True)


def sejong_statue():
    P = Part("sejong-statue")
    # 기단: 사다리꼴 아래 덩어리 (앞뒤·옆이 비스듬) + 위 받침돌 + 테
    flare_box(P, 13.6, 3.3, 10.2, -2.0, -1.5, 0, 0, 0, "GB_granite")
    flare_box(P, 9.9, 0.9, 7.4, 0, 0, 0, 3.3, 0, "GB_stoneLight")
    flare_box(P, 10.2, 0.14, 7.7, 0, 0, 0, 4.08, 0, "GB_granite")
    flare_box(P, 14.2, 0.12, 10.8, 0, 0, 0, 0, 0, "GB_stoneLight")  # 아래 굽
    for sx in (-1, 1):
        P.beam((sx * 4.8, 3.25, 3.6), (sx * 6.7, 0.05, 5.1), 0.08, 0.05, "GB_stoneLight")
    # 어좌 (금빛): 받침·자리·등판·팔걸이 — 모서리를 둥글린 판
    y0 = 4.2
    G, D = "GB_statue", "GB_statueD"
    P.box(4.6, 0.32, 3.3, D, 0, y0, 0.15)
    P.box(3.8, 0.68, 2.5, G, 0, y0 + 0.32, -0.05)
    P.box(3.0, 0.4, 0.06, D, 0, y0 + 0.45, 1.22)
    for sx in (-1, 1):
        P.box(0.32, 2.4, 0.34, G, sx * 1.98, y0 + 0.32, -1.15)
        P.box(0.26, 1.0, 2.3, G, sx * 1.98, y0 + 1.0, -0.05)
        ellipsoid(P, sx * 1.98, y0 + 2.08, 1.05, 0.2, 0.2, 0.2, G)
        P.push(0, sx * 2.15, y0 + 2.85, -1.15)
        tube(P, [(-0.25, 0, 0), (0.25, 0, 0)], 0.22, G, 12, True)
        P.pop()
        # 팔걸이 위 구름무늬 말림
        torus(P, 0.16, 0.05, D, (sx * 1.98, y0 + 1.75, 0.7), "x", 16, 6)
    P.box(3.7, 2.05, 0.24, G, 0, y0 + 0.72, -1.25)
    P.box(2.9, 1.4, 0.06, D, 0, y0 + 1.05, -1.11)
    P.box(4.4, 0.32, 0.42, G, 0, y0 + 2.7, -1.18)
    # 왕 (사람 크기 → 3.9배)
    f = Fig(3.9, 0, y0 + 1.0, -0.15)
    f.ell(0.33, 0.11, 0.3, 0, 0.1, 0.12)
    for sx in (-1, 1):
        f.ell(0.13, 0.1, 0.12, sx * 0.19, 0.1, 0.36)
    # 곤룡포 아랫자락: 무릎에서 발까지 넓게 퍼지며 내려옴
    for t in range(6):
        u = t / 5
        f.ell(0.34 + 0.06 * u, 0.09, 0.15, 0, 0.05 - 0.3 * u, 0.36 + 0.03 * u)
    for sx in (-1, 1):
        f.ell(0.055, 0.045, 0.12, sx * 0.13, -0.25, 0.56)
    f.lathe([(0.02, 0.2), (0.18, 0.19), (0.36, 0.205), (0.5, 0.215), (0.6, 0.19), (0.65, 0.09)], 1.3, 0.78, -0.05)
    f.ring(0.21, 0.018, 0.27, -0.03, 1.3, 0.85, 0.25)
    f.ell(0.065, 0.065, 0.02, 0, 0.42, 0.13)
    f.ring(0.075, 0.016, 0.635, -0.02, 1, 1, 0.2, 18)
    for sx in (-1, 1):
        f.ell(0.085, 0.07, 0.08, sx * 0.24, 0.57, -0.04)
    # 왼팔 + 책 받친 손 + 늘어진 소매
    f.seg((-0.25, 0.57, -0.04), (-0.29, 0.3, 0.04), 0.07, 0.075)
    f.seg((-0.29, 0.3, 0.04), (-0.17, 0.2, 0.3), 0.08, 0.11)
    f.ell(0.1, 0.17, 0.16, -0.26, 0.14, 0.15)
    f.ell(0.045, 0.03, 0.06, -0.15, 0.2, 0.36)
    f.box(0.17, 0.012, 0.22, -0.2, 0.235, 0.34, rz=0.22)
    f.box(0.17, 0.012, 0.22, -0.04, 0.235, 0.34, rz=-0.22)
    # 오른팔: 들어 올려 손바닥을 앞으로
    f.seg((0.25, 0.57, -0.04), (0.34, 0.36, 0.06), 0.07, 0.075)
    f.seg((0.34, 0.36, 0.06), (0.33, 0.6, 0.2), 0.08, 0.1)
    f.ell(0.1, 0.2, 0.12, 0.37, 0.3, 0.1)
    f.box(0.09, 0.1, 0.035, 0.33, 0.67, 0.22)
    for i in range(4):
        f.box(0.019, 0.075, 0.025, 0.298 + i * 0.022, 0.75, 0.22)
    f.box(0.016, 0.06, 0.02, 0.27, 0.675, 0.225, rz=0.6)
    # 목·얼굴·수염
    f.seg((0, 0.62, -0.03), (0, 0.7, -0.02), 0.055, 0.052)
    f.ell(0.095, 0.115, 0.1, 0, 0.78, 0)
    f.ell(0.018, 0.026, 0.02, 0, 0.775, 0.1)
    for sx in (-1, 1):
        f.ell(0.018, 0.03, 0.015, sx * 0.097, 0.78, -0.005)
    f.seg((0, 0.7, 0.07), (0, 0.6, 0.075), 0.035, 0.012)
    # 익선관 + 뒤 두 날개
    f.ell(0.105, 0.07, 0.108, 0, 0.865, 0.005)
    f.ell(0.105, 0.03, 0.106, 0, 0.845, 0)
    f.ell(0.09, 0.075, 0.06, 0, 0.9, -0.05)
    for sx in (-1, 1):
        f.box(0.075, 0.1, 0.01, sx * 0.055, 0.98, -0.085, rx=-0.35, rz=sx * 0.18)
    f.finish(P, G)
    # 앞 광장: 혼천의 · 측우기 · 앙부일구
    def armil(x, z):
        P.box(1.4, 0.9, 1.4, "GB_granite", x, 0.1, z)
        P.cyl(0.2, 0.12, 0.7, 10, D, x, 1.0, z)
        torus(P, 0.75, 0.04, D, (x, 2.25, z), "z", 28, 6)
        torus(P, 0.75, 0.04, D, (x, 2.25, z), "x", 28, 6)
        torus(P, 0.75, 0.04, D, (x, 2.25, z), "y", 28, 6)
        torus(P, 0.55, 0.03, D, (x, 2.25, z), "z", 24, 6, rot=0.4)
        P.beam((x - 0.6, 1.8, z), (x + 0.6, 2.7, z), 0.04, 0.04, D)
    armil(-5.5, 13)
    P.box(1.0, 1.0, 1.0, "GB_granite", 0, 0.1, 13.5)
    P.cyl(0.22, 0.22, 0.75, 16, D, 0, 1.1, 13.5)
    torus(P, 0.23, 0.025, D, (0, 1.35, 13.5), "y", 16, 5)
    torus(P, 0.23, 0.025, D, (0, 1.6, 13.5), "y", 16, 5)
    P.box(1.2, 1.0, 1.2, "GB_granite", 5.5, 0.1, 13)
    lathe(P, [(math.sin(a / 8 * math.pi / 2) * -0.7 + 0.7, math.cos(a / 8 * math.pi / 2) * 0.7) for a in range(8, -1, -1)], 5.5, 1.15, 13, 24, D, False)
    torus(P, 0.7, 0.04, D, (5.5, 1.85, 13), "y", 24, 6)
    for a in range(4):
        aa = a * math.pi / 2 + math.pi / 4
        P.cyl(0.08, 0.06, 0.55, 6, D, 5.5 + math.cos(aa) * 0.55, 1.1, 13 + math.sin(aa) * 0.55)
    P.finish()


def yi_statue():
    P = Part("yi-statue")
    B, BL = "GB_bronzeG", "GB_bronze"
    P.box(7.0, 0.55, 7.0, "GB_stoneLight", 0, 0.1, 0)
    P.box(5.6, 0.55, 5.6, "GB_granite", 0, 0.65, 0)
    P.box(4.2, 0.5, 4.2, "GB_stoneLight", 0, 1.2, 0)
    flare_box(P, 3.3, 8.3, 3.3, -0.22, -0.22, 0, 1.7, 0, "GB_granite")
    P.box(3.6, 0.35, 3.6, "GB_stoneLight", 0, 10.0, 0)
    P.box(3.3, 0.15, 3.3, "GB_granite", 0, 10.35, 0)
    # 기단 모서리 홈 + 허리 띠
    P.box(3.5, 0.2, 3.5, "GB_stoneLight", 0, 3.0, 0)
    # 둘레 낮은 울타리 (검정 판 + 금빛 띠 + 기둥)
    for i in range(28):
        a = i / 28 * math.pi * 2
        P.box(1.45, 1.0, 0.08, "GB_dark", math.cos(a) * 6.6, 0.1, math.sin(a) * 6.6, ry=-a + math.pi / 2)
        P.box(1.45, 0.1, 0.12, "GB_gold", math.cos(a) * 6.6, 0.95, math.sin(a) * 6.6, ry=-a + math.pi / 2)
        a2 = (i + 0.5) / 28 * math.pi * 2
        P.cyl(0.07, 0.07, 1.15, 8, "GB_dark", math.cos(a2) * 6.62, 0.1, math.sin(a2) * 6.62)
        ellipsoid(P, math.cos(a2) * 6.62, 1.28, math.sin(a2) * 6.62, 0.1, 0.1, 0.1, "GB_gold", 8, 6)
    # 장군 (사람 크기 → 3.5배), 발 = 기단 위
    f = Fig(3.5, 0, 10.5, 0.1)
    for sx in (-1, 1):
        f.ell(0.065, 0.05, 0.14, sx * 0.13, 0.05, 0.04)
        f.seg((sx * 0.13, 0.05, 0), (sx * 0.12, 0.3, 0), 0.08, 0.085)
    f.lathe([(0.2, 0.31), (0.4, 0.28), (0.6, 0.245), (0.8, 0.21), (0.95, 0.18), (1.0, 0.17)], 1.12, 0.82)
    for i in range(5):
        f.ring(0.305 - i * 0.03, 0.014, 0.24 + i * 0.15, 0, 1.12, 0.82)
    f.box(0.12, 0.62, 0.02, 0, 0.52, 0.245)
    f.lathe([(0.95, 0.17), (1.1, 0.185), (1.28, 0.21), (1.4, 0.2), (1.46, 0.1)], 1.28, 0.82)
    f.ring(0.18, 0.025, 0.98, 0, 1.28, 0.85)
    f.ell(0.09, 0.09, 0.02, 0, 1.22, 0.165)
    # 뒤로 늘어진 전포 자락: 어깨에서 무릎까지 뒤쪽으로 퍼지는 얇은 덩어리
    for t in range(8):
        u = t / 7
        f.ell(0.25 + 0.1 * u, 0.16, 0.05, 0, 1.38 - 1.1 * u, -0.15 - 0.07 * u)
    for sx in (-1, 1):
        f.ell(0.14, 0.1, 0.13, sx * 0.25, 1.36, 0)
    f.seg((-0.26, 1.36, 0), (-0.31, 1.06, 0.02), 0.07, 0.065)
    f.seg((-0.31, 1.06, 0.02), (-0.27, 0.84, 0.08), 0.065, 0.055)
    f.ell(0.045, 0.06, 0.04, -0.26, 0.79, 0.09)
    f.seg((0.26, 1.36, 0), (0.33, 1.08, 0.06), 0.07, 0.065)
    f.seg((0.33, 1.08, 0.06), (0.33, 1.2, 0.2), 0.065, 0.055)
    f.ell(0.05, 0.055, 0.05, 0.33, 1.22, 0.22)
    # 긴 칼 (칼집·코등이·자루) — 가늘어서 면으로
    f.meshes.append(("tube", [f.w((0.33, 0.02, 0.24)), f.w((0.33, 1.15, 0.23))], 0.033 * 3.5))
    f.box(0.16, 0.025, 0.07, 0.33, 1.17, 0.23)
    f.meshes.append(("tube", [f.w((0.33, 1.18, 0.23)), f.w((0.33, 1.6, 0.22))], 0.022 * 3.5))
    f.ell(0.03, 0.03, 0.03, 0.33, 1.62, 0.22)
    # 목·얼굴·수염
    f.seg((0, 1.44, 0), (0, 1.52, 0.005), 0.055, 0.052)
    f.ell(0.092, 0.112, 0.098, 0, 1.6, 0.01)
    f.ell(0.017, 0.025, 0.02, 0, 1.595, 0.108)
    f.seg((0, 1.53, 0.075), (0, 1.43, 0.08), 0.03, 0.01)
    # 투구: 둥근 몸 + 챙 + 목가리개 + 뾰족한 꼭지·술
    f.ell(0.118, 0.135, 0.118, 0, 1.66, 0)
    f.ell(0.135, 0.015, 0.135, 0, 1.645, 0.01)
    for t in range(5):
        a = math.pi * (0.25 + 0.125 * t) + math.pi / 2
        f.ell(0.06, 0.09, 0.03, math.cos(a) * 0.14, 1.56, -math.sin(a) * 0.14 * -1)
    f.meshes.append(("tube", [f.w((0, 1.78, 0)), f.w((0, 2.02, 0))], 0.02 * 3.5))
    f.ell(0.035, 0.03, 0.035, 0, 1.8, 0)
    f.ell(0.05, 0.04, 0.05, 0, 1.73, 0)
    f.finish(P, B)
    # 거북선 (작은 청동, 앞 받침 위)
    tz = 5.2
    P.box(3.4, 0.6, 1.8, "GB_stoneLight", 0, 0.1, tz)
    ellipsoid(P, 0, 1.15, tz, 1.5, 0.45, 0.75, BL, 20, 10)
    ellipsoid(P, 0, 1.2, tz, 1.4, 0.42, 0.66, B, 20, 10)
    for i in range(16):
        P.cyl(0.035, 0.0, 0.14, 5, BL, -1.1 + (i % 8) * 0.31, 1.55 + (0 if i < 8 else -0.06), tz + (0.15 if i < 8 else -0.25))
    tube(P, [(1.3, 1.25, tz), (1.75, 1.6, tz)], 0.1, B, 8)
    ellipsoid(P, 1.82, 1.65, tz, 0.16, 0.12, 0.12, B, 10, 8)
    P.box(0.04, 0.5, 0.04, B, 0, 1.55, tz)
    for i in range(5):
        for sz in (-1, 1):
            P.beam((-0.9 + i * 0.4, 1.05, tz + sz * 0.72), (-1.0 + i * 0.4, 0.75, tz + sz * 0.95), 0.04, 0.04, BL)  # 노
    P.finish()


ALL = [ddp, sixtythree, cathedral, peace_gate, magic_island, sebitseom, coex, sejong_statue, yi_statue]
VIEWS = {
    "ddp": ((-170, 120, 170), (40, 5, -60)),
    "cathedral": ((-70, 55, 90), (0, 14, -5)),
    "peace-gate": ((-55, 40, 70), (0, 14, 0)),
    "magic-island": ((-60, 50, 80), (0, 14, -5)),
    "sixtythree": ((-260, 200, 330), (0, 110, 0)),
    "sebitseom": ((-90, 60, 110), (0, 6, -20)),
    "coex": ((-30, 40, 70), (0, 6, -8)),
    "sejong-statue": ((-9, 9, 15), (0, 6.5, 0)),
    "yi-statue": ((-8, 13, 16), (0, 12, 0)),
}
NODE = {"peace_gate": "peace-gate", "magic_island": "magic-island", "sejong_statue": "sejong-statue", "yi_statue": "yi-statue"}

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
