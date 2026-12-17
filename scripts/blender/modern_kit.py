"""
현대 건축·동상 랜드마크 공용 도구 (Blender bpy) — palace_kit.py(=hanok_kit.py) 위에 얹음

seoul_modern.py(2차: 서울 현대 건축·동상 10곳)가 씀. 좌표·재질 규칙은 hanok_kit.py와 같음.
새 재질 GB_<키>는 three.js 쪽 landmarkGlb.ts(lmMaterials) 또는 각 모형의 extra 재질로 바뀜
(유리 커튼월·알루미늄 판처럼 캔버스 무늬가 있는 재질은 예전 three.js 모형과 같은 무늬를 씀 → UV는 미터 ÷ 무늬 크기).
"""
import math

from palace_kit import *  # noqa: F401,F403
from palace_kit import MATS, MI, Part, lathe, ellipsoid, export_nodes, sub, add, mul, norm, dot  # noqa: F401
from hanok_kit import cross, V  # noqa: F401

import bpy  # noqa: E402
import bmesh  # noqa: E402

MODERN = {
    "GB_alu": (0.82, 0.83, 0.85),  # DDP 알루미늄 판 (무늬: 7m)
    "GB_glassDark": (0.17, 0.23, 0.27),
    "GB_g63": (0.86, 0.72, 0.4),  # 63빌딩 금빛 유리 (무늬: 22m)
    "GB_g63low": (0.33, 0.32, 0.3),
    "GB_fin": (0.62, 0.48, 0.25),
    "GB_steel": (0.74, 0.74, 0.74),
    "GB_steelWhite": (0.93, 0.94, 0.94),
    "GB_conc": (0.85, 0.82, 0.77),
    "GB_redBrick": (0.6, 0.29, 0.21),
    "GB_slate": (0.37, 0.43, 0.41),
    "GB_copper": (0.37, 0.56, 0.5),
    "GB_stained": (0.2, 0.22, 0.4),
    "GB_paint": (0.2, 0.3, 0.5),  # 평화의 문 날개 아래 그림
    "GB_metalGray": (0.56, 0.6, 0.64),
    "GB_castle": (0.95, 0.94, 0.9),
    "GB_scale": (0.3, 0.55, 0.85),  # 마법의 성 비늘 지붕 (무늬)
    "GB_winBlue": (0.35, 0.42, 0.52),
    "GB_teal": (0.25, 0.7, 0.65),
    "GB_ring1": (0.16, 0.44, 0.84), "GB_ring2": (0.95, 0.76, 0.19), "GB_ring3": (0.11, 0.11, 0.11), "GB_ring4": (0.18, 0.62, 0.35), "GB_ring5": (0.89, 0.21, 0.18),
    "GB_flame": (1.0, 0.55, 0.15),
    "GB_red": (0.85, 0.3, 0.23),
    "GB_isl1": (0.31, 0.61, 0.58), "GB_isl2": (0.35, 0.65, 0.63), "GB_isl3": (0.44, 0.69, 0.68),  # 세빛섬 유리 (무늬)
    "GB_pont": (0.96, 0.96, 0.96),
    "GB_shelf": (0.73, 0.52, 0.32),  # 별마당 책장 (무늬 1.7m)
    "GB_woodLight": (0.73, 0.52, 0.32),
    "GB_floorWood": (0.78, 0.6, 0.41),
    "GB_railGlass": (0.84, 0.92, 0.96),
    "GB_skylight": (0.9, 0.93, 0.95),
    "GB_statue": (0.79, 0.63, 0.29),  # 세종대왕 금빛
    "GB_statueD": (0.65, 0.51, 0.18),
    "GB_bronzeG": (0.33, 0.36, 0.3),  # 이순신 청동(푸른 녹)
    "GB_sgStone": (0.85, 0.82, 0.76),  # 세종문화회관 판석 (무늬 4m)
    "GB_sgLattice": (0.3, 0.25, 0.2),  # 세종문화회관 창살 (무늬)
    "GB_bridge": (0.84, 0.85, 0.87),
    "GB_pier": (0.75, 0.76, 0.78),
}
for _n, _c in MODERN.items():
    if _n not in MI:
        MI[_n] = len(MATS)
        MATS.append(_n)
        _m = bpy.data.materials.new(_n)
        _m.diffuse_color = (*_c, 1)


def from_blender(v):
    """Blender 좌표 → three"""
    return (v[0], v[2], -v[1])


def merge_bm(P, bm, mat_of, smooth=True, uv_of=None):
    """three 좌표로 만든 bmesh(bm)를 Part에 옮겨 담음. mat_of(면) → 재질 이름, uv_of(점, 법선) → (u, v)"""
    for f in bm.faces:
        pts = [tuple(v.co) for v in f.verts]
        n = tuple(f.normal)
        m = mat_of(f)
        if m is None:
            continue
        uvs = [uv_of(p, n) for p in pts] if uv_of else None
        P.face(pts, m, uvs, smooth)


def merge_object(P, ob, mat, smooth=True, uv_scale=None):
    """Blender 오브젝트(메타볼·모디파이어 적용 후)를 Part에 옮기고 지움"""
    dg = bpy.context.evaluated_depsgraph_get()
    ev = ob.evaluated_get(dg)
    me = bpy.data.meshes.new_from_object(ev)
    for poly in me.polygons:
        pts = [from_blender(ob.matrix_world @ me.vertices[i].co) for i in poly.vertices]
        uvs = [(p[0] / uv_scale, p[1] / uv_scale) for p in pts] if uv_scale else None
        P.face(pts, mat, uvs, smooth)
    bpy.data.meshes.remove(me)
    bpy.data.objects.remove(ob)


def box_uv(scale):
    """면 방향에 따라 평면 투영 UV (미터 ÷ scale)"""
    def f(p, n):
        ax, ay, az = abs(n[0]), abs(n[1]), abs(n[2])
        if ay > 0.75:
            return (p[0] / scale, p[2] / scale)
        if ax > az:
            return (p[2] / scale, p[1] / scale)
        return (p[0] / scale, p[1] / scale)
    return f


def torus(P, R, r, mat, at=(0, 0, 0), axis="y", n=32, m=8, arc=2 * math.pi, rot=0.0):
    """도넛: axis = 고리 면에 수직인 축 ('y' 눕힘, 'z' 세움(정면), 'x' 세움(옆))"""
    x0, y0, z0 = at

    def pt(i, j):
        a = arc * i / n + rot
        b = 2 * math.pi * j / m
        cx, cy = math.cos(a) * (R + r * math.cos(b)), math.sin(a) * (R + r * math.cos(b))
        cz = r * math.sin(b)
        if axis == "y":
            return (x0 + cx, y0 + cz, z0 + cy)
        if axis == "z":
            return (x0 + cx, y0 + cy, z0 + cz)
        return (x0 + cz, y0 + cy, z0 + cx)

    def want(nn, p):
        a = math.atan2(*((p[2] - z0, p[0] - x0) if axis == "y" else (p[1] - y0, p[0] - x0) if axis == "z" else (p[1] - y0, p[2] - z0)))
        c = (math.cos(a) * R, math.sin(a) * R)
        if axis == "y":
            q = (x0 + c[0], y0, z0 + c[1])
        elif axis == "z":
            q = (x0 + c[0], y0 + c[1], z0)
        else:
            q = (x0, y0 + c[1], z0 + c[0])
        return dot(nn, sub(p, q)) > 0

    P.grid(n, m, pt, lambda i, j: (i / n * 4, j / m), mat, want)


def tube(P, pts, r, mat, n=8, cap=False):
    """점들을 잇는 둥근 관 (강철 껍질·난간)"""
    rings = []
    for k, p in enumerate(pts):
        a = pts[max(0, k - 1)]
        b = pts[min(len(pts) - 1, k + 1)]
        d = norm(sub(b, a))
        up = (0, 1, 0) if abs(d[1]) < 0.9 else (1, 0, 0)
        s1 = norm(cross(d, up))
        s2 = cross(s1, d)
        rings.append([add(p, add(mul(s1, r * math.cos(2 * math.pi * i / n)), mul(s2, r * math.sin(2 * math.pi * i / n)))) for i in range(n)])
    for k in range(len(pts) - 1):
        for i in range(n):
            i2 = (i + 1) % n
            P.face([rings[k][i], rings[k][i2], rings[k + 1][i2], rings[k + 1][i]], mat, None, True)
    if cap:
        P.face(list(reversed(rings[0])), mat)
        P.face(rings[-1], mat)


def poly_offset(poly, d):
    """닫힌 다각형(반시계/시계 무관)을 안쪽(+d)으로 민 점들 (모서리 이등분선)"""
    n = len(poly)
    area = sum(poly[i][0] * poly[(i + 1) % n][1] - poly[(i + 1) % n][0] * poly[i][1] for i in range(n))
    s = 1 if area > 0 else -1
    out = []
    for i in range(n):
        a, b, c = poly[i - 1], poly[i], poly[(i + 1) % n]
        e1 = norm((b[0] - a[0], 0, b[1] - a[1]))
        e2 = norm((c[0] - b[0], 0, c[1] - b[1]))
        n1 = (-e1[2] * s, e1[0] * s)
        n2 = (-e2[2] * s, e2[0] * s)
        bx, bz = n1[0] + n2[0], n1[1] + n2[1]
        ln = math.hypot(bx, bz) or 1
        bx, bz = bx / ln, bz / ln
        k = 1 / max(0.35, bx * n1[0] + bz * n1[1])
        out.append((b[0] - bx * d * k, b[1] - bz * d * k))
    return out


def arch_outline(w, h, seg=6):
    """뾰족 아치 윤곽 (바닥 가운데 원점, 아래 왼쪽부터 시계 반대가 아니라 위로 돌아 오른쪽 아래까지)"""
    hw = w / 2
    R = w * 0.8
    ang = math.acos((R - hw) / R)
    spring = max(0.0, h - R * math.sin(ang))
    left = [(-hw, 0.0), (-hw, spring)] + [((-hw + R) - R * math.cos(ang * i / seg), spring + R * math.sin(ang * i / seg)) for i in range(1, seg + 1)]
    return left + [(-px, py) for px, py in reversed(left[:-1])]


def gothic_arch(P, x, y, z, w, h, mat, face=1, ry=0.0, rim="GB_stoneLight", rim_w=0.35, mullion=True):
    """뾰족 아치 창: 돌 테두리 판 + 유리 판 (+ 가운데 세로살) — 벽면(z=0) 바로 앞에 겹쳐 붙임. face=+1 이면 +z 를 봄"""
    P.push(ry, x, y, z)

    def flat(outline, off, m):
        pts = [(px, py, face * off) for px, py in outline]
        P.face(list(reversed(pts)) if face > 0 else pts, m)

    flat([(px * (w + 2 * rim_w) / w, py * (h + rim_w) / h - rim_w * 0.3) for px, py in arch_outline(w, h)], 0.04, rim)
    flat(arch_outline(w, h), 0.09, mat)
    if mullion:
        P.box(0.12, h * 0.8, 0.06, rim, 0, 0, face * 0.12)
    P.pop()


def rose(P, x, y, z, r, face=1, ry=0.0, mat="GB_stained", rim="GB_stoneLight", n=24):
    """장미창 (둥근 창 + 돌 바퀴살)"""
    P.push(ry, x, y, z)
    ring = [(r * 1.18 * math.cos(2 * math.pi * k / n), r * 1.18 * math.sin(2 * math.pi * k / n)) for k in range(n)]
    inner = [(r * math.cos(2 * math.pi * k / n), r * math.sin(2 * math.pi * k / n)) for k in range(n)]
    for o, off, m in ((ring, 0.04, rim), (inner, 0.09, mat)):
        pts = [(px, py, face * off) for px, py in o]
        P.face(pts if face > 0 else list(reversed(pts)), m)
    for k in range(8):
        a = math.pi * k / 8
        P.beam((-math.cos(a) * r, -math.sin(a) * r, face * 0.13), (math.cos(a) * r, math.sin(a) * r, face * 0.13), 0.1, 0.08, rim)
    P.pop()


def preview(name, out, eye, target, lens=35, size=(900, 700)):
    """작업 확인용 그림 (workbench) — 내보내기와는 상관없음"""
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = 12
    sc.cycles.use_denoising = False
    if not bpy.data.objects.get("_sun"):
        sun = bpy.data.objects.new("_sun", bpy.data.lights.new("_sun", "SUN"))
        sun.data.energy = 3.5
        sun.rotation_euler = (math.radians(50), math.radians(10), math.radians(-35))
        sc.collection.objects.link(sun)
        w = bpy.data.worlds.new("_w")
        w.color = (0.55, 0.6, 0.68)
        sc.world = w
        for m in bpy.data.materials:
            m.use_nodes = True
            bsdf = m.node_tree.nodes.get("Principled BSDF")
            if bsdf:
                bsdf.inputs["Base Color"].default_value = m.diffuse_color
    sc.render.resolution_x, sc.render.resolution_y = size
    sc.render.film_transparent = False
    for ob in bpy.data.objects:
        if ob.type == "MESH":
            ob.hide_render = ob.name != name and not ob.name.startswith("_")
    cam = bpy.data.objects.get("_cam")
    if not cam:
        cam = bpy.data.objects.new("_cam", bpy.data.cameras.new("_cam"))
        sc.collection.objects.link(cam)
    cam.data.lens = lens
    cam.data.clip_end = 5000
    from mathutils import Vector
    e, t = Vector(V(*eye)), Vector(V(*target))
    cam.location = e
    cam.rotation_euler = (t - e).to_track_quat("-Z", "Y").to_euler()
    sc.camera = cam
    sc.render.filepath = out
    bpy.ops.render.render(write_still=True)
