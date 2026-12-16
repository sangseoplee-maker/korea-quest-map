"""
롯데월드타워 모형 (Blender 파이썬 bpy) → public/models/lotte-tower.glb

실행: pip install bpy && python3 scripts/blender/lotte_tower.py
(Blender 5.x. 블렌더 앱에서는 Scripting 탭에 붙여 넣고 실행해도 됨)

좌표: 원점 = 장소 핀(37.51255, 127.10266), 미터. 여기서는 (x=동, z=남) 평면에 짓고
Blender (x, y=북, z=위)로 옮겨 내보냄 → glTF/three.js (x=동, y=위, z=남).

모양 근거
- 바닥 윤곽: OpenStreetMap 롯데월드타워 건물 윤곽(way 914963586). 북북동·남남서 모서리는 둥글고,
  서북서·동남동 모서리(옛 도심 쪽을 가리키는 대각선)에 땅에서 꼭대기까지 홈(이음선)이 이어짐.
- 꼭대기: OSM 3D 부분(554.5m 두 쪽 + 520m 가운데)처럼 520m부터 이음선 대각선을 따라 두 쪽으로 갈라짐
  (서·동에서 보면 V자로 벌어진 두 끝, 남·북에서 보면 평평).
- 높이별로 좁아지는 정도: 관광공사 사진(서울스카이 3092766·3092402, 4126299·4126305)의 실루엣을 잼.
  이음선 쪽(서-동 폭)이 둥근 모서리 쪽(남-북 폭)보다 빨리 좁아져 붓끝처럼 모임.
- 맨 위 약 50m(505m~)는 크림빛 격자 왕관(겉은 격자 무늬 재질 + 층마다 가로 띠 + 속 심), 피난·설비층(22·40·60·83·102층)은 면 가운데 어두운 루버 띠.
재질 이름은 three.js(map/lotteTower.ts)가 받아 제 재질(유리 무늬·밤 창문)로 바꿔 씀.
"""
import math
import os

import bpy  # noqa: E402  (bpy 먼저 — bmesh는 bpy가 실어 줌)
import bmesh  # noqa: E402

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "public", "models", "lotte-tower.glb")

# OSM 바닥 윤곽 (x=동, z=남, 핀 기준 m)
BASE = [(-43.6, -16.4), (-42.0, -15.6), (-41.6, -16.6), (-43.3, -17.2), (-42.8, -17.5), (-42.6, -17.6), (-42.1, -17.8), (-41.6, -17.7), (-41.1, -17.9), (-40.6, -18.2), (-40.4, -18.3), (-38.9, -19.1), (-36.3, -20.7), (-33.7, -22.3), (-32.5, -23.0), (-30.9, -23.9), (-28.3, -25.3), (-25.3, -26.9), (-22.7, -28.2), (-19.7, -29.5), (-17.0, -30.7), (-14.0, -31.9), (-11.2, -33.1), (-8.1, -34.3), (-5.4, -35.3), (-2.3, -36.3), (0.7, -37.1), (3.7, -38.0), (6.7, -38.6), (9.8, -38.6), (12.8, -38.0), (15.7, -37.3), (18.5, -35.7), (19.8, -34.9), (20.9, -34.0), (23.0, -31.7), (24.7, -29.2), (26.3, -26.5), (27.8, -23.9), (29.1, -21.1), (30.6, -18.2), (31.9, -15.4), (33.0, -12.5), (34.3, -9.6), (35.4, -6.7), (36.4, -3.9), (37.4, -0.9), (38.3, 2.0), (39.3, 5.1), (39.5, 5.5), (40.2, 8.0), (40.9, 11.1), (41.5, 14.1), (41.9, 15.7), (42.1, 16.4), (42.3, 16.9), (42.4, 17.2), (43.4, 17.7), (43.5, 18.0), (43.5, 18.3), (42.1, 17.7), (41.7, 18.8), (43.2, 19.3), (42.8, 19.7), (42.5, 19.9), (41.1, 19.3), (41.0, 19.5), (40.4, 19.9), (39.6, 20.3), (38.8, 20.9), (36.1, 22.6), (33.3, 24.2), (30.7, 25.6), (28.0, 27.2), (25.2, 28.6), (22.4, 29.8), (19.4, 31.3), (16.6, 32.5), (13.8, 33.7), (10.9, 34.9), (7.9, 36.0), (5.0, 37.0), (2.0, 38.0), (-1.0, 39.0), (-4.0, 39.9), (-7.0, 40.5), (-10.1, 40.6), (-13.0, 40.1), (-16.0, 39.2), (-18.8, 37.8), (-21.2, 36.0), (-23.6, 33.7), (-25.2, 31.2), (-26.7, 28.4), (-28.2, 25.8), (-29.6, 23.0), (-30.8, 20.0), (-32.1, 17.2), (-33.3, 14.3), (-34.4, 11.5), (-35.5, 8.5), (-36.6, 5.9), (-37.7, 2.7), (-38.6, -0.2), (-39.5, -3.3), (-40.3, -6.2), (-41.1, -9.3), (-41.8, -12.3), (-42.2, -13.6), (-42.4, -14.3), (-42.5, -14.7), (-42.6, -15.1), (-43.5, -15.7), (-43.5, -15.9)]

H = 554.5  # 꼭대기
SPLIT = 520.0  # 두 쪽으로 갈라지기 시작하는 높이 (가운데 바닥)
CROWN = 505.0  # 격자 왕관 시작
FLOOR = 4.2  # 층 높이 (텍스처 v)
TILE_U, TILE_V = 6.0, 2 * FLOOR  # 유리 무늬 한 장 = 가로 6m(세로살 4칸) × 2층
LOUVERS = [22, 40, 60, 83, 102]  # 피난·설비층 (루버 띠, 2개 층)

CX, CZ = -0.1, 0.9  # 평면 가운데 (서-동 끝점 가운데)
DIAG = math.atan2(18.0 - CZ, 43.5 - CX)  # 이음선 대각선(동남동 쪽) 각도
DX, DZ = math.cos(DIAG), math.sin(DIAG)
NX, NZ = math.sin(DIAG), -math.cos(DIAG)  # 대각선에 수직, 북쪽 편


# ───── 바닥 윤곽을 가운데에서 본 반지름 r(φ) (홈 자국은 지우고 살짝 다듬음) ─────
def ray_hit(phi):
    dx, dz = math.cos(phi), math.sin(phi)
    best = 0.0
    n = len(BASE)
    for i in range(n):
        ax, az = BASE[i][0] - CX, BASE[i][1] - CZ
        bx, bz = BASE[(i + 1) % n][0] - CX, BASE[(i + 1) % n][1] - CZ
        ex, ez = bx - ax, bz - az
        den = dx * ez - dz * ex
        if abs(den) < 1e-9:
            continue
        t = (ax * ez - az * ex) / den
        u = (ax * dz - az * dx) / den
        if t > 0 and 0 <= u <= 1:
            best = max(best, t)
    return best


NPHI = 720
RB = [ray_hit(2 * math.pi * i / NPHI) for i in range(NPHI)]
# 끝(서·동) 근처 홈 자국: 주변 최댓값으로 메움
RB = [max(RB[(i + k) % NPHI] for k in range(-6, 7)) if min(abs(math.remainder(2 * math.pi * i / NPHI - DIAG, math.pi)), 9) < math.radians(5) else RB[i] for i in range(NPHI)]
for _ in range(2):
    RB = [(RB[i - 1] + 2 * RB[i] + RB[(i + 1) % NPHI]) / 4 for i in range(NPHI)]


def rbase(phi):
    f = (phi % (2 * math.pi)) / (2 * math.pi) * NPHI
    i = int(f)
    a = f - i
    return RB[i % NPHI] * (1 - a) + RB[(i + 1) % NPHI] * a


def s_ns(t):  # 둥근 모서리 쪽(남-북) 좁아짐: 꼭대기 0.39
    return 1 - 0.61 * t ** 2.0


def s_we(t):  # 이음선 쪽(서-동) 좁아짐: 꼭대기 0.17 (사진 실루엣)
    return 1 - 0.83 * t ** 2.2


def radius(phi, y):
    t = min(1.0, y / H)
    w = math.cos(phi - DIAG) ** 2
    return rbase(phi) * (w * s_we(t) + (1 - w) * s_ns(t))


def pt(phi, y):
    r = radius(phi, y)
    return (CX + r * math.cos(phi), CZ + r * math.sin(phi))


def q_of(p):  # 대각선에서 북쪽으로 떨어진 거리
    return (p[0] - CX) * NX + (p[1] - CZ) * NZ


def proj(p):  # 대각선 위 위치 (동남동 +)
    return (p[0] - CX) * DX + (p[1] - CZ) * DZ


def cross_phi(y, target, near, side):
    """끝(near = 대각선 각도 또는 +π) 근처에서 q(φ) = target 이 되는 φ (side: +1 북쪽으로 / -1 남쪽으로 찾음)"""
    lo, hi = near, near + side * math.radians(80)
    flo = q_of(pt(lo, y)) - target
    for _ in range(60):
        mid = (lo + hi) / 2
        fm = q_of(pt(mid, y)) - target
        if (fm > 0) == (flo > 0):
            lo, flo = mid, fm
        else:
            hi = mid
    return (lo + hi) / 2


M = 42  # 한쪽 호의 점 수


def arcs(y, half):
    """대각선에서 half 만큼 떨어진 곳부터: 북쪽 호(서→북→동), 남쪽 호(동→남→서)"""
    e, wv = DIAG, DIAG + math.pi
    # 북쪽 호: 서쪽 끝에서 북쪽으로 돌아 동쪽 끝까지 (φ가 줄어드는 방향: 서(201°)→북(283°=-77°)→동(21°))
    a0 = cross_phi(y, half, wv, +1)  # 서쪽 끝에서 φ 늘리며 q=+half
    a1 = cross_phi(y, half, e + 2 * math.pi, -1)  # 동쪽 끝에서 φ 줄이며
    b0 = cross_phi(y, -half, e, +1)
    b1 = cross_phi(y, -half, wv, -1)
    A = [pt(a0 + (a1 - a0) * i / (M - 1), y) for i in range(M)]
    B = [pt(b0 + (b1 - b0) * i / (M - 1), y) for i in range(M)]
    return A, B


def seam_w(y):  # 이음선 홈 폭 (꼭대기로 갈수록 살짝 넓어짐)
    return 3.0 + 2.5 * max(0.0, (y - 470) / (SPLIT - 470)) ** 2


def seam_d(y):  # 홈 깊이
    return 3.0 + 5.0 * max(0.0, (y - 480) / (SPLIT - 480)) ** 2


def full_ring(y):
    w, d = seam_w(y), seam_d(y)
    A, B = arcs(y, w / 2)
    pe = (proj(A[-1]) + proj(B[0])) / 2 - d
    pw = (proj(B[-1]) + proj(A[0])) / 2 + d
    eA = (CX + pe * DX + w / 2 * NX, CZ + pe * DZ + w / 2 * NZ)
    eB = (CX + pe * DX - w / 2 * NX, CZ + pe * DZ - w / 2 * NZ)
    wB = (CX + pw * DX - w / 2 * NX, CZ + pw * DZ - w / 2 * NZ)
    wA = (CX + pw * DX + w / 2 * NX, CZ + pw * DZ + w / 2 * NZ)
    # 점마다 종류: 0 유리 호, 1 홈 옆벽 시작, 2 홈 안벽
    pts = A + [eA, eB] + B + [wB, wA]
    kind = ["A"] * M + ["n", "n"] + ["B"] * M + ["n", "n"]
    return pts, kind


GAP = 6.0  # 꼭대기 두 쪽 사이 (OSM 가운데 부분 폭 약 5.5m)


# ───── 메시 만들기 ─────
bpy.ops.wm.read_factory_settings(use_empty=True)
MATS = ["LWT_Glass", "LWT_Louver", "LWT_SeamFin", "LWT_SeamBack", "LWT_Crown", "LWT_Roof", "LWT_Frame", "LWT_Core"]
COLORS = {"LWT_Glass": (0.62, 0.72, 0.8), "LWT_Louver": (0.25, 0.28, 0.3), "LWT_SeamFin": (0.92, 0.93, 0.94), "LWT_SeamBack": (0.2, 0.24, 0.3), "LWT_Crown": (0.88, 0.85, 0.78), "LWT_Roof": (0.5, 0.52, 0.55), "LWT_Frame": (0.95, 0.93, 0.88), "LWT_Core": (0.55, 0.62, 0.68)}
mats = {}
for n in MATS:
    m = bpy.data.materials.new(n)
    m.diffuse_color = (*COLORS[n], 1)
    mats[n] = m


def to_bl(p, y):
    return (p[0], -p[1], y)


def louver_y():
    out = []
    for f in LOUVERS:
        out += [(f - 1) * FLOOR, (f + 1) * FLOOR]
    return out


def body_levels():
    ys = set()
    y = 0.0
    while y < SPLIT:
        ys.add(round(y, 2))
        y += 20.0 if y < 380 else 9.0
    ys.update([2.0, 9.0, CROWN, 512.5, SPLIT])
    ys.update(round(v, 2) for v in louver_y())
    return sorted(v for v in ys if v <= SPLIT)


def perim_u(pts, closed=True):
    us = [0.0]
    for i in range(1, len(pts)):
        us.append(us[-1] + math.dist(pts[i - 1], pts[i]))
    total = us[-1] + (math.dist(pts[-1], pts[0]) if closed else 0)
    return us, total


def face_center_fracs():
    """루버가 붙는 면 가운데 (북쪽 호·남쪽 호에서 끝과 둥근 모서리 사이 가운데 = 호의 1/4, 3/4 근처)"""
    return [0.22, 0.72]


def build_loft(name, rings, kinds, closed, mat_of, cap_top=None, cap_bottom=False, u_ref=None):
    """rings: [(y, [ (x,z) ... ])], 같은 점 수. mat_of(i, j, y0, y1) → 재질 이름"""
    me = bpy.data.meshes.new(name)
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    for n in MATS:
        ob.data.materials.append(mats[n])
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    vs = [[bm.verts.new(to_bl(p, y)) for p in ring] for (y, ring) in rings]
    n = len(rings[0][1])
    if u_ref is None:
        u_ref = perim_u(rings[0][1], closed)
    us, total = u_ref
    seg = n if closed else n - 1
    for i in range(len(rings) - 1):
        y0, y1 = rings[i][0], rings[i + 1][0]
        for j in range(seg):
            j2 = (j + 1) % n
            f = bm.faces.new((vs[i][j], vs[i][j2], vs[i + 1][j2], vs[i + 1][j]))
            f.material_index = MATS.index(mat_of(j, kinds, y0, y1))
            u0 = us[j] / TILE_U
            u1 = (us[j2] if j2 != 0 else total) / TILE_U
            for loop, (uu, yy) in zip(f.loops, ((u0, y0), (u1, y0), (u1, y1), (u0, y1))):
                loop[uv].uv = (uu, yy / TILE_V)
    if cap_top:
        f = bm.faces.new(vs[-1])
        f.material_index = MATS.index(cap_top)
    if cap_bottom:
        f = bm.faces.new(list(reversed(vs[0])))
        f.material_index = MATS.index("LWT_Roof")
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    for f in bm.faces:
        f.smooth = True
    for e in bm.edges:
        if len(e.link_faces) == 2:
            a, b = e.link_faces
            hard = {"LWT_SeamFin", "LWT_SeamBack", "LWT_Roof"}
            ma, mb = MATS[a.material_index], MATS[b.material_index]
            if a.normal.angle(b.normal, 0) > math.radians(38) or (ma != mb and (ma in hard or mb in hard)):
                e.smooth = False
    bm.to_mesh(me)
    bm.free()
    return ob


# 몸통 (0 ~ 520m): 이음선 홈이 있는 한 덩어리
levels = body_levels()
rings = [(y, full_ring(y)[0]) for y in levels]
kinds = full_ring(0)[1]
LV = louver_y()


def body_mat(j, kinds, y0, y1):
    n = len(kinds)
    k0, k1 = kinds[j], kinds[(j + 1) % n]
    if k0 == "n" and k1 == "n":
        return "LWT_SeamBack"
    if k0 == "n" or k1 == "n":
        return "LWT_SeamFin"
    if y0 >= CROWN - 0.01:
        return "LWT_Crown"
    # 루버: 면 가운데 (호의 1/4·3/4) 폭 ±9%
    idx = j if j < M else j - M - 2
    fr = (idx + 0.5) / (M - 1)
    for lo, hi in zip(LV[0::2], LV[1::2]):
        if y0 >= lo - 0.01 and y1 <= hi + 0.01 and any(abs(fr - c) < 0.09 for c in face_center_fracs()):
            return "LWT_Louver"
    return "LWT_Glass"


u_body = perim_u(rings[0][1])
build_loft("LWT_Body", rings, kinds, True, body_mat, cap_top="LWT_SeamBack", u_ref=u_body)

# 꼭대기 두 쪽 (520 ~ 554.5m): 대각선에서 GAP/2 떨어진 북쪽·남쪽 반쪽. 겉은 격자 왕관(위가 트임)
crown_levels = [SPLIT, 526, 532, 538, 544, 549.5, H]


def half_rings(side, levels, half, scale=1.0):
    out = []
    for y in levels:
        A, B = arcs(y, half)
        ring = A if side == 0 else B
        if scale != 1.0:
            ring = [(CX + (p[0] - CX) * scale, CZ + (p[1] - CZ) * scale) for p in ring]
        out.append((y, ring))
    return out


for side, nm in ((0, "LWT_CrownN"), (1, "LWT_CrownS")):
    rs = half_rings(side, crown_levels, GAP / 2)
    # u: 몸통 같은 자리의 호 길이와 이어지게 (북쪽 호는 0부터, 남쪽 호는 M+2번째부터)
    off = 0 if side == 0 else u_body[0][M + 2]
    us = [off + u for u in perim_u(rs[0][1], False)[0]]
    build_loft(nm, rs, ["A"] * M, True, lambda *a: "LWT_Crown", u_ref=(us, us[-1] + math.dist(rs[0][1][-1], rs[0][1][0])))


def offset_ring(ring, d):
    out = []
    for p in ring:
        vx, vz = p[0] - CX, p[1] - CZ
        L = math.hypot(vx, vz) or 1
        out.append((p[0] + vx / L * d, p[1] + vz / L * d))
    return out


# 왕관 가로 띠: 층마다 바깥으로 0.45m 나온 크림빛 띠 (두께는 Solidify 모디파이어)
def ribbons(name, rows):
    me = bpy.data.meshes.new(name)
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    ob.data.materials.append(mats["LWT_Frame"])
    bm = bmesh.new()
    for y, ring in rows:
        lo = [bm.verts.new(to_bl(p, y)) for p in ring]
        hi = [bm.verts.new(to_bl(p, y + 0.8)) for p in ring]
        n = len(ring)
        for j in range(n):
            j2 = (j + 1) % n
            bm.faces.new((lo[j], lo[j2], hi[j2], hi[j]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    for f in bm.faces:
        f.smooth = True
    bm.to_mesh(me)
    bm.free()
    mod = ob.modifiers.new("thick", "SOLIDIFY")
    mod.thickness = 0.35
    mod.offset = 0
    return ob


rows = [(y, offset_ring(full_ring(y)[0], 0.45)) for y in (CROWN, CROWN + 4.2, CROWN + 8.4, CROWN + 12.6)]
ribbons("LWT_BandsLow", rows)
for side, nm in ((0, "LWT_BandsN"), (1, "LWT_BandsS")):
    ys = [SPLIT + 1.0 + 4.2 * k for k in range(9) if SPLIT + 1.0 + 4.2 * k <= H - 0.8]
    ribbons(nm, [(y, offset_ring(r, 0.45)) for y, r in half_rings(side, ys, GAP / 2)])

# 왕관 속 심(설비 공간): 격자 사이로 보이는 밝은 유리
core = []
for y in (CROWN - 2, 515, SPLIT):
    ring = [(CX + (p[0] - CX) * 0.8, CZ + (p[1] - CZ) * 0.8) for p in full_ring(y)[0]]
    core.append((y, ring))
build_loft("LWT_CoreLow", core, ["A"] * len(core[0][1]), True, lambda *a: "LWT_Core", cap_top="LWT_Core", cap_bottom=True)
for side, nm in ((0, "LWT_CoreN"), (1, "LWT_CoreS")):
    rs = half_rings(side, [SPLIT, 532, 541, 546], GAP / 2 + 1.2, 0.8)
    build_loft(nm, rs, ["A"] * M, True, lambda *a: "LWT_Core", cap_top="LWT_Core", cap_bottom=True)

# ───── 내보내기 ─────
os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.export_scene.gltf(
    filepath=os.path.abspath(OUT),
    export_format="GLB",
    export_yup=True,
    export_apply=True,
    export_normals=True,
    export_texcoords=True,
    export_materials="EXPORT",
    export_animations=False,
    export_cameras=False,
    export_lights=False,
)
print("saved", os.path.abspath(OUT), os.path.getsize(OUT))
for ob in bpy.data.objects:
    print(ob.name, len(ob.data.vertices))
