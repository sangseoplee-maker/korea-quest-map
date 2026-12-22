"""
4차 랜드마크 공용 도구 (Blender bpy) — modern_kit.py 위에 얹음

landmarks4_seoul.py · landmarks4_busan_gangwon.py 가 씀. 좌표·재질 규칙은 hanok_kit.py와 같음(three 좌표로 짓고 GB_<키> 재질).
three.js 코드로는 번거로웠던 것을 블렌더로:
 - bevel_box: 모서리를 깎은 상자 (돌 기둥·처마 테가 빛을 받아 또렷하게)
 - facade: 창 구멍이 실제로 파인 벽 (창틀 옆면·안쪽 유리·창턱) — 무늬 그림 대신 진짜 깊이
 - curtain: 유리 커튼월 + 세로 멀리언·가로 트랜섬 (실제 두께로 튀어나옴)
 - extrude_outline: 구멍 뚫린 윤곽(아치·렌즈 구멍)을 곡선(Curve)으로 채워 뽑음
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from modern_kit import *  # noqa: F401,F403,E402
from modern_kit import Part, MI, MATS, merge_bm, box_uv, sub, add, mul, norm, dot  # noqa: E402

import bpy  # noqa: E402
import bmesh  # noqa: E402
from mathutils import Vector  # noqa: E402

# 4차 새 재질 (three 쪽 landmarkGlb.lmMaterials 에도 같은 이름 — 무늬가 있는 것은 장소마다 extra)
NEW4 = {
    "GB_chStone": (0.82, 0.78, 0.69),  # 옛 서울시청 화강석
    "GB_chGlass": (0.45, 0.6, 0.7),  # 새 청사 물결 유리
    "GB_mull": (0.9, 0.92, 0.93),  # 흰 멀리언
    "GB_winDark": (0.16, 0.19, 0.22),  # 창 안쪽 유리 (밤 불빛)
    "GB_clock": (0.95, 0.94, 0.9),
    "GB_mosque": (0.96, 0.95, 0.92),  # 중앙성원 흰 벽
    "GB_mosqueBlue": (0.18, 0.42, 0.66),
    "GB_dome": (0.9, 0.93, 0.94),
    "GB_sod": (0.48, 0.53, 0.28),  # 봉분 잔디
    "GB_tombStone": (0.67, 0.65, 0.6),
    "GB_hongsal": (0.66, 0.2, 0.17),  # 홍살문 붉은 칠
    "GB_lwFloor": (0.85, 0.79, 0.66),
    "GB_lwFacade": (0.95, 0.85, 0.71),  # (무늬: 롯데월드 유럽풍 벽)
    "GB_lwTrim": (0.69, 0.35, 0.29),
    "GB_lwRoof": (0.24, 0.31, 0.48),
    "GB_lwShop": (0.94, 0.89, 0.8),  # (무늬: 발코니 가게 줄)
    "GB_ice": (0.93, 0.96, 0.98),
    "GB_pinkWall": (0.96, 0.84, 0.89),  # (무늬: 부산 성 벽)
    "GB_violet": (0.42, 0.37, 0.82),
    "GB_coaster": (0.84, 0.23, 0.23),
    "GB_sgStoneT": (0.85, 0.82, 0.76),  # (무늬: 세종문화회관 판석)
    "GB_sgUnder": (0.56, 0.53, 0.49),
    "GB_sgRoof": (0.66, 0.64, 0.6),
    "GB_sgLat": (0.3, 0.25, 0.2),  # (무늬: 청동 창살)
    "GB_relief": (0.85, 0.82, 0.76),  # (무늬: 비천상)
    "GB_annex": (0.84, 0.81, 0.75),  # (무늬: 별관 창)
    "GB_ssStone": (0.81, 0.78, 0.71),  # 신세계 본관 돌
    "GB_ssShop": (0.76, 0.72, 0.65),  # (무늬: 1층 가게)
    "GB_ssGranite": (0.33, 0.34, 0.36),  # (무늬: 신관 화강석 판)
    "GB_ssGlass": (0.11, 0.15, 0.18),  # (무늬: 신관 유리 입구)
    "GB_ssStrip": (0.16, 0.18, 0.2),  # (무늬: 세로 창 띠)
    "GB_ledBack": (0.11, 0.12, 0.13),
    "GB_hdRib": (0.8, 0.78, 0.83),  # (무늬: 더현대 가로 줄눈 판)
    "GB_hdGrill": (0.85, 0.83, 0.87),  # (무늬: 그릴 상자)
    "GB_hdShop": (0.89, 0.81, 0.64),  # (무늬: 1층 유리 매장)
    "GB_hdCur": (0.34, 0.44, 0.49),  # (무늬: 유리 띠)
    "GB_hdCore": (0.5, 0.76, 0.78),  # (무늬: 청록 유리 코어)
    "GB_hdPier": (0.9, 0.89, 0.92),
    "GB_hdRed": (0.85, 0.2, 0.17),
    "GB_hdStrip": (1.0, 0.95, 0.85),
    "GB_hdRoof": (0.7, 0.71, 0.72),  # (무늬: 지붕 판)
    "GB_hdWall": (0.95, 0.95, 0.94),  # (무늬: 안쪽 흰 줄눈 벽)
    "GB_hdUnder": (1.0, 0.96, 0.86),  # 회랑 밑면 (밤 불빛)
    "GB_hdFloor": (0.89, 0.85, 0.77),
    "GB_tent": (0.97, 0.97, 0.96),
    # 3차(busan_gangwon.py)와 같은 이름 — three 쪽 lmMaterials 에 이미 있음
    "GB_lamp": (1.0, 0.93, 0.75), "GB_rock": (0.7, 0.65, 0.59), "GB_rockDark": (0.45, 0.42, 0.38), "GB_needle": (0.18, 0.35, 0.21),
    "GB_sand2": (0.87, 0.82, 0.74), "GB_rail": (0.42, 0.4, 0.38), "GB_sleeper": (0.45, 0.33, 0.24), "GB_redRoof": (0.62, 0.22, 0.18),
    "GB_orange": (0.93, 0.47, 0.18), "GB_hWood": (0.47, 0.32, 0.18), "GB_onggi": (0.29, 0.17, 0.11),
    "GB_bronzeB": (0.49, 0.38, 0.21), "GB_bronze": (0.37, 0.35, 0.24), "GB_glassDark": (0.17, 0.23, 0.27), "GB_steel": (0.74, 0.74, 0.74),
    "GB_steelWhite": (0.93, 0.94, 0.94), "GB_skylight": (0.92, 0.94, 0.96), "GB_railGlass": (0.84, 0.92, 0.96), "GB_winBlue": (0.35, 0.42, 0.52),
    "GB_red": (0.89, 0.33, 0.23), "GB_white": (0.97, 0.97, 0.96), "GB_gold": (0.85, 0.68, 0.3), "GB_metalGray": (0.56, 0.6, 0.64),
    "GB_asphalt": (0.42, 0.43, 0.45),  # 골목 아스팔트 (새)
    "GB_roofFlat": (0.56, 0.54, 0.5),  # 평지붕 (새)
}
for _n, _c in NEW4.items():
    if _n not in MI:
        MI[_n] = len(MATS)
        MATS.append(_n)
        _m = bpy.data.materials.new(_n)
        _m.diffuse_color = (*_c, 1)


def reg(names):
    """장소 스크립트가 쓰는 재질을 더 등록: {이름: (r, g, b)}"""
    for n, c in names.items():
        if n not in MI:
            MI[n] = len(MATS)
            MATS.append(n)
            m = bpy.data.materials.new(n)
            m.diffuse_color = (*c, 1)


# ═════════════════ 모서리 깎은 상자 ═════════════════
def bevel_box(P, w, h, d, mat, x, y, z, ry=0.0, r=0.08, seg=1, uv=4.0, top_mat=None):
    """바닥 가운데 (x, y, z), 크기 w·h·d, y축 ry 회전. 모든 모서리를 r 만큼 깎음 (seg 단계)"""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co = Vector((v.co.x * w, (v.co.y + 0.5) * h, v.co.z * d))
    r = min(r, w * 0.45, h * 0.45, d * 0.45)
    if r > 0.001:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=r, segments=seg, affect="EDGES", profile=0.5, clamp_overlap=True)
    bm.normal_update()
    P.push(ry, x, y, z)
    tm = top_mat or mat
    merge_bm(P, bm, lambda f: tm if f.normal.y > 0.9 else mat, seg > 1, box_uv(uv))
    P.pop()
    bm.free()


def bevel_prism(P, poly, y0, y1, mat, r=0.1, seg=1, top_mat=None, uv=4.0):
    """평면 다각형 [(x, z)…]을 y0~y1로 뽑고 모서리를 깎음"""
    bm = bmesh.new()
    n = len(poly)
    area = sum(poly[i][0] * poly[(i + 1) % n][1] - poly[(i + 1) % n][0] * poly[i][1] for i in range(n))
    pp = poly if area < 0 else list(reversed(poly))
    bot = [bm.verts.new(Vector((p[0], y0, p[1]))) for p in pp]
    top = [bm.verts.new(Vector((p[0], y1, p[1]))) for p in pp]
    bm.faces.new(bot)
    bm.faces.new(list(reversed(top)))
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new([bot[i], bot[j], top[j], top[i]])
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    # three 좌표(x, y, z)를 bmesh 에 그대로 쓰므로 법선 방향은 recalc 가 바깥으로 맞춤 (y↑ 오른손 좌표 — 뒤집힘 없음)
    if r > 0.001:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=r, segments=seg, affect="EDGES", profile=0.5, clamp_overlap=True)
    bm.normal_update()
    tm = top_mat or mat
    merge_bm(P, bm, lambda f: tm if f.normal.y > 0.9 else mat, seg > 1, box_uv(uv))
    bm.free()


# ═════════════════ 벽: 창 구멍이 파인 면 ═════════════════
def _orient(a, b, c):
    """a→b 벽의 바깥이 c(건물 가운데) 반대쪽이 되게 점 순서를 맞춤. 돌려줌: a, b, 접선 t, 바깥 법선 n, 길이"""
    if c is not None:
        tx, tz = b[0] - a[0], b[1] - a[1]
        n = (-tz, tx)
        mx, mz = (a[0] + b[0]) / 2 - c[0], (a[1] + b[1]) / 2 - c[1]
        if n[0] * mx + n[1] * mz < 0:
            a, b = b, a
    tx, tz = b[0] - a[0], b[1] - a[1]
    L = math.hypot(tx, tz) or 1
    t = (tx / L, tz / L)
    n = (-t[1], t[0])
    return a, b, t, n, L


def facade(P, a, b, y0, y1, wall, rows, bay, ww, c=None, glass="GB_winDark", depth=0.35, sill="GB_stoneLight", frame=None,
           margin=None, uv=4.0, mull=True, keystone=None):
    """a, b = 바닥 두 점 (x, z). rows = [(창 아래 y, 창 위 y), …] (층마다). bay = 창 간격, ww = 창 너비.
    c = 건물 가운데 (바깥 쪽 판정). 벽면은 창 사이 기둥·창 위아래 띠로 나눈 사각형들, 창은 depth 만큼 들어간 유리 + 옆·위·아래 면 + 창턱."""
    a, b, t, n, L = _orient(a, b, c)
    m = margin if margin is not None else bay / 2
    k = max(1, int((L - 2 * m + 0.01) // bay) + 1) if L > 2 * m else 0
    if k > 0:
        span = (k - 1) * bay
        u0 = (L - span) / 2
        cols = [u0 + i * bay for i in range(k)]
    else:
        cols = []
    ops = [(cu - ww / 2, cu + ww / 2, v0, v1) for cu in cols for v0, v1 in rows if v1 <= y1 and v0 >= y0]

    def W(u, v, w=0.0):
        return (a[0] + t[0] * u + n[0] * w, v, a[1] + t[1] * u + n[1] * w)

    def quad(u0_, v0_, u1_, v1_, mat_, w=0.0):
        if u1_ - u0_ < 1e-4 or v1_ - v0_ < 1e-4:
            return
        P.face([W(u0_, v0_, w), W(u1_, v0_, w), W(u1_, v1_, w), W(u0_, v1_, w)], mat_,
               [(u0_ / uv, v0_ / uv), (u1_ / uv, v0_ / uv), (u1_ / uv, v1_ / uv), (u0_ / uv, v1_ / uv)])

    # 벽면: u 경계로 세로 띠를 나누고, 띠마다 창이 없는 높이만 채움
    us = sorted({0.0, L} | {o[0] for o in ops} | {o[1] for o in ops})
    for i in range(len(us) - 1):
        ua, ub = us[i], us[i + 1]
        mid = (ua + ub) / 2
        holes = sorted([(o[2], o[3]) for o in ops if o[0] < mid < o[1]])
        v = y0
        for h0, h1 in holes:
            quad(ua, v, ub, h0, wall)
            v = h1
        quad(ua, v, ub, y1, wall)
    fr = frame or wall
    for u0_, u1_, v0_, v1_ in ops:
        # 안쪽 면 (옆·위·아래) — 바깥에서 보이는 쪽으로
        P.face([W(u0_, v1_, 0), W(u0_, v0_, 0), W(u0_, v0_, -depth), W(u0_, v1_, -depth)], fr)  # 왼쪽 옆 (+t 를 봄)
        P.face([W(u1_, v0_, 0), W(u1_, v1_, 0), W(u1_, v1_, -depth), W(u1_, v0_, -depth)], fr)  # 오른쪽 옆
        P.face([W(u1_, v1_, 0), W(u0_, v1_, 0), W(u0_, v1_, -depth), W(u1_, v1_, -depth)], fr)  # 위 (아래를 봄)
        P.face([W(u0_, v0_, 0), W(u1_, v0_, 0), W(u1_, v0_, -depth), W(u0_, v0_, -depth)], fr)  # 아래 (위를 봄)
        quad(u0_, v0_, u1_, v1_, glass, -depth)
        if mull and u1_ - u0_ > 0.9:
            cu = (u0_ + u1_) / 2
            _bar(P, W(cu, v0_, -depth + 0.04), W(cu, v1_, -depth + 0.04), 0.08, 0.08, fr)
            if v1_ - v0_ > 1.4:
                vm = v0_ + (v1_ - v0_) * 0.68
                _bar(P, W(u0_, vm, -depth + 0.04), W(u1_, vm, -depth + 0.04), 0.07, 0.07, fr)
        if sill:
            cu, cz = (u0_ + u1_) / 2, 0.0
            p = W(cu, v0_ - 0.14, 0.06)
            P.box(u1_ - u0_ + 0.3, 0.14, 0.28, sill, p[0], p[1], p[2], math.atan2(-t[1], t[0]))
        if keystone:
            cu = (u0_ + u1_) / 2
            p = W(cu, v1_, 0.05)
            P.box(u1_ - u0_ + 0.24, 0.22, 0.14, keystone, p[0], p[1], p[2], math.atan2(-t[1], t[0]))
    return cols


def _bar(P, p1, p2, w, h, mat):
    P.beam(p1, p2, w, h, mat)


def poly_facades(P, poly, y0, y1, wall, rows, bay, ww, **kw):
    """다각형 둘레 모든 변에 facade (너무 짧은 변은 민 벽)"""
    n = len(poly)
    for i in range(n):
        a, b = poly[i], poly[(i + 1) % n]
        c = inner_pt(poly, a, b)
        if math.hypot(b[0] - a[0], b[1] - a[1]) < bay * 0.9:
            facade(P, a, b, y0, y1, wall, [], bay, ww, c=c, **kw)
        else:
            facade(P, a, b, y0, y1, wall, rows, bay, ww, c=c, **kw)


def inside(poly, x, z):
    r = False
    n = len(poly)
    for i in range(n):
        (x1, z1), (x2, z2) = poly[i], poly[(i + 1) % n]
        if (z1 > z) != (z2 > z) and x < x1 + (z - z1) * (x2 - x1) / (z2 - z1):
            r = not r
    return r


def inner_pt(poly, a, b):
    """변 a→b 의 안쪽(건물 쪽) 한 점 — 오목한 다각형에서도 바깥 판정이 맞게"""
    mx, mz = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
    tx, tz = b[0] - a[0], b[1] - a[1]
    L = math.hypot(tx, tz) or 1
    nx, nz = -tz / L, tx / L
    return (mx + nx * 0.5, mz + nz * 0.5) if inside(poly, mx + nx * 0.05, mz + nz * 0.05) else (mx - nx * 0.5, mz - nz * 0.5)


def wall_prism(P, poly, y0, y1, mat, top_mat=None, tw=4.0, th=4.0, top=True):
    """다각형을 y0~y1 로 세운 벽 (바깥 법선은 안팎 판정으로) — 벽 UV: 둘레 길이/tw · 높이/th (창 무늬 한 장 = tw×th m)"""
    n = len(poly)
    u = 0.0
    for i in range(n):
        a, b = poly[i], poly[(i + 1) % n]
        c = inner_pt(poly, a, b)
        a2, b2, t, nn, L = _orient(a, b, c)
        P.face([(a2[0], y0, a2[1]), (b2[0], y0, b2[1]), (b2[0], y1, b2[1]), (a2[0], y1, a2[1])], mat,
               [(u / tw, y0 / th), ((u + L) / tw, y0 / th), ((u + L) / tw, y1 / th), (u / tw, y1 / th)])
        u += L
    if top:
        P.faceup([(p[0], y1, p[1]) for p in poly], top_mat or mat)


def curtain(P, a, b, y0, y1, bay, floor_h, glass, mull="GB_mull", c=None, depth=0.25, mw=0.14, uvw=None, uvh=None, spandrel=None):
    """유리 커튼월: 유리 면 + 세로 멀리언(bay 마다) + 가로 트랜섬(floor_h 마다). uvw·uvh: 유리 무늬 한 장 크기(m)"""
    a, b, t, n, L = _orient(a, b, c)

    def W(u, v, w=0.0):
        return (a[0] + t[0] * u + n[0] * w, v, a[1] + t[1] * u + n[1] * w)

    su = L / uvw if uvw else 1
    sv = (y1 - y0) / uvh if uvh else 1
    P.face([W(0, y0), W(L, y0), W(L, y1), W(0, y1)], glass, [(0, 0), (su, 0), (su, sv), (0, sv)])
    k = max(1, int(round(L / bay)))
    for i in range(k + 1):
        u = L * i / k
        P.beam(W(u, y0, depth / 2), W(u, y1, depth / 2), mw, depth, mull)
    v = y0
    while v <= y1 + 0.01:
        P.beam(W(0, v, depth / 2), W(L, v, depth / 2), mw * 0.8, depth * 0.8, mull)
        if spandrel and y0 < v < y1 - 0.5:
            P.face([W(0, v - 0.45, 0.02), W(L, v - 0.45, 0.02), W(L, v + 0.35, 0.02), W(0, v + 0.35, 0.02)], spandrel)
        v += floor_h


# ═════════════════ 구멍 뚫린 윤곽 뽑기 (Curve 채우기) ═════════════════
def extrude_outline(P, loops, depth, mat, f, smooth=False, uv=None, res=12, bevel=0.0, side_mat=None):
    """loops = [바깥 [(X, Y)…], 구멍…] (평면 좌표). depth 두께(가운데 0 기준 ±depth/2).
    f(X, Y, Z) → three 좌표 (Z = 두께 방향). 곡선 채우기는 블렌더가 구멍까지 알아서 삼각형으로."""
    cu = bpy.data.curves.new("o", "CURVE")
    cu.dimensions = "2D"
    cu.fill_mode = "BOTH"
    cu.extrude = depth / 2
    cu.resolution_u = res
    if bevel:
        cu.bevel_depth = bevel
        cu.bevel_resolution = 1
    for lp in loops:
        sp = cu.splines.new("POLY")
        sp.points.add(len(lp) - 1)
        for i, (X, Y) in enumerate(lp):
            sp.points[i].co = (X, Y, 0, 1)
        sp.use_cyclic_u = True
    ob = bpy.data.objects.new("o", cu)
    bpy.context.scene.collection.objects.link(ob)
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    sm = side_mat or mat
    # f 가 거울 뒤집기(행렬식 < 0)면 면 순서를 뒤집어 바깥 법선을 지킴
    o0, ex, ey, ez = f(0, 0, 0), f(1, 0, 0), f(0, 1, 0), f(0, 0, 1)
    jx, jy, jz = sub(ex, o0), sub(ey, o0), sub(ez, o0)
    flip = dot(jx, (jy[1] * jz[2] - jy[2] * jz[1], jy[2] * jz[0] - jy[0] * jz[2], jy[0] * jz[1] - jy[1] * jz[0])) < 0
    for poly in me.polygons:
        vs = [me.vertices[i].co for i in poly.vertices]
        if flip:
            vs = list(reversed(vs))
        pts = [f(v.x, v.y, v.z) for v in vs]
        m_ = mat if abs(poly.normal.z) > 0.7 else sm
        uvs = [(v.x / uv, v.y / uv) if abs(poly.normal.z) > 0.7 else ((v.x + v.y) / uv, v.z / uv) for v in vs] if uv else None
        P.face(pts, m_, uvs, smooth)
    bpy.data.meshes.remove(me)
    bpy.data.objects.remove(ob)
    bpy.data.curves.remove(cu)


def arc_pts(cx, cy, r, a0, a1, n):
    return [(cx + r * math.cos(a0 + (a1 - a0) * i / n), cy + r * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n + 1)]


def arch_loop(w, h, seg=10, pointed=False):
    """바닥 가운데 원점 아치 윤곽 (반원 또는 뾰족)"""
    hw = w / 2
    if pointed:
        R = w * 0.75
        spring = h - math.sqrt(R * R - (R - hw) ** 2)
        left = [(-hw, 0.0), (-hw, spring)]
        ang = math.acos((R - hw) / R)
        left += [((-hw + R) - R * math.cos(ang * i / seg), spring + R * math.sin(ang * i / seg)) for i in range(1, seg + 1)]
        return left + [(-px, py) for px, py in reversed(left[:-1])]
    spring = h - hw
    return [(-hw, 0.0)] + arc_pts(0, spring, hw, math.pi, 0, seg) + [(hw, 0.0)]


# ═════════════════ 돌림체·타원 ═════════════════
def lathe_ring(P, prof, x, y, z, n=32, mat="GB_stoneLight", sx=1.0, sz=1.0, smooth=True, phase=0.0, uvu=1.0):
    """prof = [(높이, 반지름)…], 타원(sx, sz) 돌림 — 뚜껑 없음"""
    rings = [[(x + r * sx * math.cos(phase + 2 * math.pi * k / n), y + yy, z + r * sz * math.sin(phase + 2 * math.pi * k / n)) for k in range(n)] for yy, r in prof]
    for j in range(len(prof) - 1):
        for k in range(n):
            k2 = (k + 1) % n
            P.face([rings[j][k2], rings[j][k], rings[j + 1][k], rings[j + 1][k2]], mat,
                   [(uvu * (k + 1) / n, j / 4), (uvu * k / n, j / 4), (uvu * k / n, (j + 1) / 4), (uvu * (k + 1) / n, (j + 1) / 4)], smooth)


def disc(P, x, y, z, r, mat, n=24, sx=1.0, sz=1.0, up=True):
    pts = [(x + r * sx * math.cos(2 * math.pi * k / n), y, z + r * sz * math.sin(2 * math.pi * k / n)) for k in range(n)]
    P.face(list(reversed(pts)) if up else pts, mat, [((p[0] - x) / 4, (p[2] - z) / 4) for p in (reversed(pts) if up else pts)])


def ring_band(P, x, y, z, r0, r1, h, mat, n=32, sx=1.0, sz=1.0):
    """두께 있는 고리 (바깥 r1·안 r0, 높이 h)"""
    lathe_ring(P, [(0, r1), (h, r1)], x, y, z, n, mat, sx, sz, False)
    lathe_ring(P, [(h, r0), (0, r0)], x, y, z, n, mat, sx, sz, False)
    for yy, up in ((y + h, True), (y, False)):
        for k in range(n):
            k2 = (k + 1) % n
            a0, a1 = 2 * math.pi * k / n, 2 * math.pi * k2 / n
            q = [(x + r1 * sx * math.cos(a0), yy, z + r1 * sz * math.sin(a0)), (x + r1 * sx * math.cos(a1), yy, z + r1 * sz * math.sin(a1)),
                 (x + r0 * sx * math.cos(a1), yy, z + r0 * sz * math.sin(a1)), (x + r0 * sx * math.cos(a0), yy, z + r0 * sz * math.sin(a0))]
            P.face(q if not up else list(reversed(q)), mat)


def dome(P, x, y, z, r, h, mat, n=32, v=10, sx=1.0, sz=1.0, onion=0.0):
    """반구(높이 h). onion > 0 이면 양파 모양으로 허리가 부풂"""
    prof = []
    for j in range(v + 1):
        t = j / v
        a = t * math.pi / 2
        rr = r * math.cos(a) * (1 + onion * math.sin(a * 2) * 0.5)
        prof.append((h * math.sin(a), max(0.001, rr)))
    lathe_ring(P, prof, x, y, z, n, mat, sx, sz, True)


def rnd(seed):
    return random.Random(seed)


def lite_tree(P, x, z, h, spread, seed=0, y0=0.0, leaf="GB_leaf"):
    """가벼운 활엽수 (지도용으로 면 수를 줄임): 줄기 + 가지 셋 + 잎 덩어리 다섯"""
    rr = random.Random(seed)
    P.cyl(h * 0.08, h * 0.05, h * 0.6, 6, "GB_bark", x, y0, z)
    for i in range(3):
        a = i / 3 * math.pi * 2 + rr.random()
        P.beam((x, y0 + h * 0.45, z), (x + math.cos(a) * spread * 0.5, y0 + h * 0.7, z + math.sin(a) * spread * 0.5), h * 0.04, h * 0.04, "GB_bark")
    from palace_kit import ellipsoid
    for i in range(5):
        a, d = rr.random() * math.pi * 2, (0 if i == 0 else spread * (0.35 + rr.random() * 0.3))
        sc = spread * (0.5 + rr.random() * 0.2) if i == 0 else spread * (0.38 + rr.random() * 0.2)
        ellipsoid(P, x + math.cos(a) * d, y0 + h * (0.74 + rr.random() * 0.18), z + math.sin(a) * d, sc, sc * 0.66, sc, leaf, 7, 4)
