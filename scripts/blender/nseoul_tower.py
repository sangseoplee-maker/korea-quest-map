"""
N서울타워 모형 (Blender 파이썬 bpy) → public/models/nseoul-tower.glb

실행: pip install bpy && python3 scripts/blender/nseoul_tower.py
(Blender 5.x. 블렌더 앱에서는 Scripting 탭에 붙여 넣고 실행해도 됨)

좌표: 원점 = 타워 몸통 밑동 가운데, 미터. 여기서는 three.js 좌표(x=동, y=위, z=남)로 짓고
Blender (x, y=북, z=위)로 옮겨 내보냄 → glTF/three.js (x=동, y=위, z=남).

모양 근거 (관광공사 사진: 남산공원·팔각정 광장·전망대 입구에서 올려다본 것)
- 몸통: 곧은 흰 원기둥 (지름 약 9m, 거의 가늘어지지 않음), 밑동은 둥근 유리 원통이 감쌈
- 전망대 머리(113~153m): 몸통에서 둥글게 퍼지는 어두운 접시 밑면 → 짙은 유리·흰 층 띠·흰 세로살 3개 층(가장 넓음)
  → 흰 테라스 단 → 한 단 들어간 2개 층 → 둥근 흰 뚜껑 → 난간 두른 단
- 안테나(153~236.7m): 빨강·흰 사각 철골 격자탑이 위로 가늘어짐. 밑동에 사방으로 뻗은 가는 팔(안테나 소자),
  중간에 둥근 흰 작업대(사진에서 공처럼 보이는 것), 위 작업대, 빨강·흰 마디 침
- 서쪽 68m 옆 빨강·흰 철골 송신탑(OSM 건물 자리) — 이름이 Mast로 시작 (디오라마 창에선 뺌)
재질 이름(NST_*)은 three.js(map/nseoulTower.ts)가 받아 제 재질(유리 무늬·밤 색 조명·깜빡이는 장애등)로 바꿔 씀.
"""
import math
import os

import bpy  # noqa: E402  (bpy 먼저 — bmesh는 bpy가 실어 줌)
import bmesh  # noqa: E402
from mathutils import Matrix, Vector  # noqa: E402

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "public", "models", "nseoul-tower.glb")

H = 236.7  # 꼭대기 (몸통 밑동에서)
MAST = (-67.8, 2.6)  # 서쪽 송신탑 자리 (타워 기준 x=동, z=남)

MATS = ["NST_Shaft", "NST_Drum", "NST_White", "NST_Under", "NST_Glass", "NST_Glass2", "NST_Red", "NST_Steel", "NST_Beacon", "NST_Dark"]
COLORS = {
    "NST_Shaft": (0.9, 0.9, 0.9), "NST_Drum": (0.55, 0.65, 0.7), "NST_White": (0.88, 0.89, 0.89), "NST_Under": (0.2, 0.22, 0.24),
    "NST_Glass": (0.15, 0.2, 0.25), "NST_Glass2": (0.17, 0.22, 0.27), "NST_Red": (0.75, 0.12, 0.08), "NST_Steel": (0.9, 0.9, 0.88),
    "NST_Beacon": (1.0, 0.15, 0.1), "NST_Dark": (0.3, 0.32, 0.34),
}
MI = {n: i for i, n in enumerate(MATS)}

bpy.ops.wm.read_factory_settings(use_empty=True)
for n in MATS:
    m = bpy.data.materials.new(n)
    m.diffuse_color = (*COLORS[n], 1)


def V(x, y, z):
    """three.js 좌표 → Blender"""
    return (x, -z, y)


class Mesh:
    def __init__(self, name, uv=True):
        self.name = name
        self.bm = bmesh.new()
        self.uv = self.bm.loops.layers.uv.new("UVMap") if uv else None
        self.sharp = []

    def finish(self):
        bm = self.bm
        for a, b in self.sharp:
            e = bm.edges.get([a, b])
            if e:
                e.smooth = False
        me = bpy.data.meshes.new(self.name)
        bm.to_mesh(me)
        bm.free()
        for n in MATS:
            me.materials.append(bpy.data.materials[n])
        ob = bpy.data.objects.new(self.name, me)
        bpy.context.scene.collection.objects.link(ob)
        return ob

    # ── 회전체 (prof: 아래→위 [(y, r)]) ──
    def lathe(self, prof, segs, mat, tiles_u=None, v_of=None, cap_top=False, cap_bottom=False, sharp_deg=35, phase=0.0, cx=0.0, cz=0.0):
        bm = self.bm
        rings = []
        for y, r in prof:
            rings.append([bm.verts.new(V(cx + r * math.cos(2 * math.pi * j / segs + phase), y, cz + r * math.sin(2 * math.pi * j / segs + phase))) for j in range(segs)])
        # 꺾이는 줄은 날카롭게
        for i in range(1, len(prof) - 1):
            a = (prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1])
            b = (prof[i + 1][0] - prof[i][0], prof[i + 1][1] - prof[i][1])
            la, lb = math.hypot(*a), math.hypot(*b)
            if la > 0 and lb > 0:
                c = (a[0] * b[0] + a[1] * b[1]) / (la * lb)
                if math.degrees(math.acos(max(-1, min(1, c)))) > sharp_deg:
                    self.sharp += [(rings[i][j], rings[i][(j + 1) % segs]) for j in range(segs)]
        # 둘레 길이로 v (v_of 없을 때)
        cum = [0.0]
        for i in range(1, len(prof)):
            cum.append(cum[-1] + math.hypot(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1]))
        for i in range(len(prof) - 1):
            for j in range(segs):
                j2 = (j + 1) % segs
                f = bm.faces.new([rings[i][j], rings[i + 1][j], rings[i + 1][j2], rings[i][j2]])
                f.material_index = MI[mat]
                f.smooth = True
                if tiles_u and self.uv:
                    us = [j / segs * tiles_u, j / segs * tiles_u, (j + 1) / segs * tiles_u, (j + 1) / segs * tiles_u]
                    vs = [i, i + 1, i + 1, i]
                    for lp, uu, ii in zip(f.loops, us, vs):
                        vv = v_of(prof[ii][0]) if v_of else cum[ii] / max(cum[-1], 1e-6)
                        lp[self.uv].uv = (uu, vv)
        if cap_top:
            y, r = prof[-1]
            c = bm.verts.new(V(cx, y, cz))
            for j in range(segs):
                f = bm.faces.new([c, rings[-1][(j + 1) % segs], rings[-1][j]])
                f.material_index = MI[mat]
                f.smooth = False
            self.sharp += [(rings[-1][j], rings[-1][(j + 1) % segs]) for j in range(segs)]
        if cap_bottom:
            y, r = prof[0]
            c = bm.verts.new(V(cx, y, cz))
            for j in range(segs):
                f = bm.faces.new([c, rings[0][j], rings[0][(j + 1) % segs]])
                f.material_index = MI[mat]
                f.smooth = False
            self.sharp += [(rings[0][j], rings[0][(j + 1) % segs]) for j in range(segs)]
        return rings

    # ── 막대 (a→b, 단면 w×h 네모, 매끈 셰이딩 → 가는 철골은 둥글게 보임) ──
    def prism(self, a, b, w, mat, h=None, hint=(0.0, 1.0, 0.0), smooth=True, caps=False, tri=False):
        h = h or w
        A, B = Vector(a), Vector(b)
        d = (B - A)
        if d.length < 1e-6:
            return
        d.normalize()
        hv = Vector(hint)
        if abs(d.dot(hv)) > 0.95:
            hv = Vector((1.0, 0.0, 0.0)) if abs(d.x) < 0.9 else Vector((0.0, 0.0, 1.0))
        e1 = d.cross(hv).normalized()
        e2 = e1.cross(d).normalized()
        offs = [(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)]
        if tri:
            offs = [(w * 0.58 * math.cos(t), w * 0.58 * math.sin(t)) for t in (math.pi / 2, math.pi * 7 / 6, math.pi * 11 / 6)]
        nk = len(offs)
        bm = self.bm
        va = [bm.verts.new(V(*(A + e1 * p + e2 * q))) for p, q in offs]
        vb = [bm.verts.new(V(*(B + e1 * p + e2 * q))) for p, q in offs]
        mid = (A + B) / 2
        for k in range(nk):
            k2 = (k + 1) % nk
            quad = [va[k], va[k2], vb[k2], vb[k]]
            f = bm.faces.new(quad)
            f.normal_update()
            cen = Vector(V(*mid))
            if f.normal.dot(f.calc_center_median() - cen) < 0:
                f.normal_flip()
            f.material_index = MI[mat]
            f.smooth = smooth
        if caps:
            for ring, sgn in ((va, -1), (vb, 1)):
                f = bm.faces.new(ring)
                f.normal_update()
                if f.normal.dot(Vector(V(*d)) * sgn) < 0:
                    f.normal_flip()
                f.material_index = MI[mat]
                f.smooth = False
            self.sharp += [(va[k], va[(k + 1) % 4]) for k in range(4)] + [(vb[k], vb[(k + 1) % 4]) for k in range(4)]

    def sphere(self, x, y, z, r, mat, seg=10, rings=7):
        res = bmesh.ops.create_uvsphere(self.bm, u_segments=seg, v_segments=rings, radius=r, matrix=Matrix.Translation(V(x, y, z)))
        for f in {f for v in res["verts"] for f in v.link_faces}:
            f.material_index = MI[mat]
            f.smooth = True


def smooth_prof(pts, n):
    """점 몇 개를 캣멀-롬으로 이어 매끈한 단면"""
    out = []
    P = [pts[0]] + pts + [pts[-1]]
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = P[i - 1], P[i], P[i + 1], P[i + 2]
        for k in range(n):
            t = k / n
            out.append(tuple(0.5 * ((2 * p1[c]) + (-p0[c] + p2[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t * t + (-p0[c] + 3 * p1[c] - 3 * p2[c] + p3[c]) * t ** 3) for c in range(2)))
    out.append(pts[-1])
    return out


def band(y, r, half=0.45, out=0.3):
    """흰 층 띠: 유리면에서 살짝 나온 띠"""
    return [(y - half, r - 0.05), (y - half, r + out), (y + half, r + out), (y + half, r - 0.05)]


def lattice(m, cx, cz, y0, y1, w0, w1, panel, mat_at, leg, brace):
    """사각 철골 격자탑: 네 기둥 + 칸마다 가로재·X 가새, 색은 높이별"""
    n = max(1, round((y1 - y0) / panel))
    hw = lambda y: (w0 + (w1 - w0) * (y - y0) / (y1 - y0)) / 2  # noqa: E731
    C = [(-1, -1), (1, -1), (1, 1), (-1, 1)]
    for i in range(n):
        ya, yb = y0 + (y1 - y0) * i / n, y0 + (y1 - y0) * (i + 1) / n
        mat = mat_at((ya + yb) / 2)
        ha, hb = hw(ya), hw(yb)
        for k in range(4):
            (sx, sz), (tx, tz) = C[k], C[(k + 1) % 4]
            pa = lambda s, t, h, y: (cx + s * h, y, cz + t * h)  # noqa: E731
            m.prism(pa(sx, sz, ha, ya), pa(sx, sz, hb, yb), leg, mat)  # 기둥
            m.prism(pa(sx, sz, hb, yb), pa(tx, tz, hb, yb), brace, mat, tri=True)  # 가로재
            m.prism(pa(sx, sz, ha, ya), pa(tx, tz, hb, yb), brace, mat, tri=True)  # X 가새
            m.prism(pa(tx, tz, ha, ya), pa(sx, sz, hb, yb), brace, mat, tri=True)


# ───────── 타워 몸통·전망대 머리 ─────────
T = Mesh("Tower")
SEG = 48
# 몸통: 거의 곧은 흰 원기둥
T.lathe([(0, 4.5), (30, 4.4), (60, 4.3), (90, 4.22), (114, 4.15)], 40, "NST_Shaft")
# 밑동 둥근 유리 원통(전망대 입구 건물) — 유리 무늬 한 장 = 6칸 × 4층, 둘레 36칸
T.lathe([(0, 10.5), (19, 10.5)], SEG, "NST_Drum", tiles_u=6, v_of=lambda y: y / 19, cap_bottom=False)
T.lathe([(19, 10.6), (19, 11.1), (20.3, 11.1), (20.9, 9.2), (21.3, 6.5), (21.45, 4.5)], SEG, "NST_White")
# 전망대 밑면: 몸통에서 둥글게 퍼지는 어두운 접시 (패널 줄 24칸)
dish = smooth_prof([(113.0, 4.15), (114.6, 6.6), (117.2, 10.6), (120.3, 14.0), (123.0, 15.9), (124.0, 16.25)], 3)
T.lathe(dish, 48, "NST_Under", tiles_u=24)
# 넓은 3개 층 (짙은 유리, 무늬 한 장 = 8칸 × 3층, 둘레 48칸) + 흰 층 띠 + 흰 세로살
T.lathe([(124, 16.2), (139, 16.2)], 64, "NST_Glass", tiles_u=6, v_of=lambda y: (y - 124) / 15)
for y in (124, 129, 134):
    T.lathe(band(y, 16.2), 48, "NST_White")
T.lathe(band(139, 16.2, 0.5, 0.35), 48, "NST_White")
for j in range(48):
    a = 2 * math.pi * j / 48
    c, s = math.cos(a), math.sin(a)
    T.prism((16.3 * c, 124.4, 16.3 * s), (16.3 * c, 138.6, 16.3 * s), 0.12, "NST_White", h=0.26, hint=(c, 0, s))
# 테라스 단 (흰 바닥판, 가장자리 둥글게)
T.lathe([(139.4, 14.1), (139.4, 16.55), (139.9, 16.55), (139.9, 14.1)], 48, "NST_White")
# 한 단 들어간 2개 층 (무늬 한 장 = 8칸 × 2층, 둘레 40칸) + 층 띠
T.lathe([(139.9, 14.1), (146.5, 14.1)], 56, "NST_Glass2", tiles_u=5, v_of=lambda y: (y - 139.6) / 6.9)
T.lathe(band(143.1, 14.1, 0.38, 0.25), 48, "NST_White")
# 둥근 뚜껑 + 안테나 받침 단
cap = smooth_prof([(146.3, 14.1), (146.6, 14.45), (147.4, 14.2), (148.8, 12.6), (150.3, 9.6), (151.5, 6.6), (152.15, 5.3)], 2)
T.lathe(cap, 48, "NST_White", sharp_deg=50)
T.lathe([(152.15, 5.3), (152.15, 5.75), (152.65, 5.75), (152.65, 0.01)], 32, "NST_White")
# 받침 단 난간 (기둥 24 + 위 손잡이)
for j in range(24):
    a = 2 * math.pi * j / 24
    T.prism((5.55 * math.cos(a), 152.65, 5.55 * math.sin(a)), (5.55 * math.cos(a), 153.75, 5.55 * math.sin(a)), 0.1, "NST_Steel")
T.lathe([(153.68, 5.5), (153.68, 5.62), (153.8, 5.62), (153.8, 5.5)], 32, "NST_Steel", sharp_deg=60)
# 테라스 난간 (139.9 단 바깥 끝)
T.lathe([(140.9, 16.3), (140.9, 16.42), (141.0, 16.42), (141.0, 16.3)], 48, "NST_Steel", sharp_deg=60)
T.finish()

# ───────── 안테나 ─────────
A = Mesh("Antenna", uv=False)


def a_band(y):  # 사진대로 아래부터 빨강 → 흰 → 빨강 → 흰 → 빨강
    return "NST_Red" if y < 170 else "NST_Steel" if y < 178 else "NST_Red" if y < 192 else "NST_Steel" if y < 203 else "NST_Red"


lattice(A, 0, 0, 152.65, 214, 7.2, 2.6, 3.4, a_band, 0.42, 0.16)
# 밑동 안테나 소자: 사방으로 뻗은 가는 팔 + 끝의 세로 막대
hw156 = (7.2 + (2.6 - 7.2) * (156 - 152.65) / (214 - 152.65)) / 2
for j in range(12):
    a = 2 * math.pi * j / 12 + math.pi / 12
    c, s = math.cos(a), math.sin(a)
    r0 = hw156 / max(abs(c), abs(s))
    A.prism((r0 * c, 156, r0 * s), (9.0 * c, 156, 9.0 * s), 0.16, "NST_Steel")
    A.prism((9.0 * c, 154.4, 9.0 * s), (9.0 * c, 158.2, 9.0 * s), 0.12, "NST_Steel")
# 작업대: 170m (난간 고리), 192~198m 둥근 흰 작업대(공처럼 보임), 214m
A.lathe([(169.8, 2.0), (169.8, 5.2), (170.3, 5.2), (170.3, 2.0)], 24, "NST_Steel", sharp_deg=60)
A.lathe([(171.3, 5.1), (171.3, 5.22), (171.42, 5.22), (171.42, 5.1)], 24, "NST_Steel", sharp_deg=60)
ball = smooth_prof([(192.0, 1.9), (192.6, 3.3), (193.8, 4.15), (195.0, 4.35), (196.2, 4.15), (197.4, 3.3), (198.0, 1.7)], 3)
A.lathe(ball, 32, "NST_Steel", sharp_deg=60)
A.lathe([(213.8, 1.0), (213.8, 2.4), (214.3, 2.4), (214.3, 1.0)], 20, "NST_Steel", sharp_deg=60)
A.lathe([(215.3, 2.3), (215.3, 2.42), (215.42, 2.42), (215.42, 2.3)], 20, "NST_Steel", sharp_deg=60)
# 꼭대기 침: 빨강·흰 마디 6개 + 가는 흰 침
for i in range(6):
    y = 214.3 + i * 3.55
    r0, r1 = 0.8 - i * 0.08, 0.74 - i * 0.08
    A.lathe([(y, r0), (y + 3.55, r1)], 12, "NST_Steel" if i % 2 else "NST_Red", cap_top=True)
A.lathe([(235.6, 0.3), (H - 0.3, 0.16)], 8, "NST_Steel")
A.finish()

# 항공 장애등 (깜빡임은 three.js에서)
B = Mesh("Beacons", uv=False)
B.sphere(0, H, 0, 0.6, "NST_Beacon", 8, 6)
for y, hw in ((214.8, 1.45), (170.8, 2.75)):
    for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
        B.sphere(sx * hw, y, sz * hw, 0.42, "NST_Beacon", 6, 4)
B.finish()

# ───────── 서쪽 송신탑 (지도에서만 — 이름이 Mast로 시작) ─────────
mx, mz = MAST
Mt = Mesh("Mast", uv=False)
lattice(Mt, mx, mz, -8, 96, 11, 2.2, 5.2, lambda y: "NST_Steel" if math.floor(y / 11) % 2 else "NST_Red", 0.5, 0.2)
for y in (30, 60, 84):
    hw = (11 + (2.2 - 11) * (y + 8) / 104) / 2 + 0.9
    Mt.prism((mx - hw, y, mz), (mx + hw, y, mz), 2 * hw, "NST_Steel", h=0.35, hint=(0, 1, 0), smooth=False, caps=True)
    for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
        Mt.prism((mx + sx * hw, y + 0.2, mz + sz * hw), (mx + sx * hw, y + 1.3, mz + sz * hw), 0.08, "NST_Steel")
for i in range(4):
    Mt.lathe([(96 + i * 4, 0.5 - i * 0.07), (100 + i * 4, 0.45 - i * 0.07)], 10, "NST_Steel" if i % 2 else "NST_Red", cap_top=True, cx=mx, cz=mz)
Mt.finish()
MB = Mesh("MastBeacon", uv=False)
MB.sphere(mx, 112.4, mz, 0.5, "NST_Beacon")
MB.finish()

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
