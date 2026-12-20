"""
한옥 도구 (Blender 파이썬 bpy) — hanok_roofs.py가 씀 (경복궁·창덕궁 스크립트의 hanok_kit.py와는 따로)

좌표: three.js 좌표(x=동, y=위, z=남)로 짓고 Blender (x, y=북, z=위)로 옮김 → glTF/three.js에서 다시 (x, y, z).
지붕 곡선은 앱의 dioramaKit.ts roof()와 같은 식: 오목한 물매 yv, 추녀로 갈수록 솟는 kc, 처마에서 줄어드는 wv.
재질 이름(HK_*)은 three.js(map/hanokKit.ts)가 dioramaKit 재질(기와골·단청·창호 무늬)로 바꿔 씀.
UV는 dioramaKit과 같은 단위(기와골 한 장 2.7m 등), v는 위가 1 — 앱이 glb를 받을 때 v를 뒤집음.
"""
import math

import bpy  # noqa: F401  (bpy 먼저 — bmesh는 bpy가 실어 줌)
import bmesh
from mathutils import Matrix, Vector

MATS = [
    "HK_Tile", "HK_Ridge", "HK_RidgeCap", "HK_Soffit", "HK_Rim", "HK_Gable", "HK_Band", "HK_Bracket", "HK_Column",
    "HK_Lattice", "HK_LatticeTeal", "HK_Plaster", "HK_Granite", "HK_Ashlar", "HK_Paving", "HK_Stone", "HK_Wood", "HK_Floor",
    "HK_Grass", "HK_Pine", "HK_Bark", "HK_White", "HK_Bronze", "HK_Dark",
]
COLORS = {
    "HK_Tile": (0.3, 0.31, 0.33), "HK_Ridge": (0.92, 0.92, 0.9), "HK_RidgeCap": (0.22, 0.23, 0.25), "HK_Soffit": (0.15, 0.4, 0.33),
    "HK_Rim": (0.17, 0.2, 0.2), "HK_Gable": (0.48, 0.17, 0.12), "HK_Band": (0.2, 0.48, 0.38), "HK_Bracket": (0.12, 0.3, 0.25),
    "HK_Column": (0.54, 0.18, 0.12), "HK_Lattice": (0.6, 0.3, 0.2), "HK_LatticeTeal": (0.2, 0.5, 0.45), "HK_Plaster": (0.93, 0.9, 0.85),
    "HK_Granite": (0.8, 0.78, 0.72), "HK_Ashlar": (0.6, 0.57, 0.52), "HK_Paving": (0.72, 0.7, 0.65), "HK_Stone": (0.85, 0.83, 0.78),
    "HK_Wood": (0.42, 0.29, 0.2), "HK_Floor": (0.5, 0.36, 0.24), "HK_Grass": (0.3, 0.5, 0.22), "HK_Pine": (0.15, 0.3, 0.16),
    "HK_Bark": (0.35, 0.25, 0.18), "HK_White": (0.95, 0.95, 0.93), "HK_Bronze": (0.35, 0.3, 0.22), "HK_Dark": (0.08, 0.08, 0.08),
}
MI = {n: i for i, n in enumerate(MATS)}


def setup():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for n in MATS:
        m = bpy.data.materials.new(n)
        m.diffuse_color = (*COLORS[n], 1)


def yv(v):  # 오목한 지붕 물매
    return 0.33 * v + 0.67 * v * v


def kc(s):  # 가운데 낮고 추녀로 갈수록 솟음
    s = abs(s)
    return 0.28 * s * s + 0.72 * s ** 6


def wv(v):
    return (1 - v) * (1 - v)


def sgn(x):
    return 1.0 if x > 0 else -1.0 if x < 0 else 0.0


def UP(n, c):
    return n[1] > 0


def DOWN(n, c):
    return n[1] < 0


def OUT_FROM(cx, cz):
    return lambda n, c: n[0] * (c[0] - cx) + n[2] * (c[2] - cz) > 0


class Mesh:
    """three.js 좌표로 꼭짓점을 받는 bmesh. xf: 지을 때 옮기기(돌리기·뒤집기)"""

    def __init__(self, name, uv=True):
        self.name = name
        self.bm = bmesh.new()
        self.uv = self.bm.loops.layers.uv.new("UVMap") if uv else None
        self.sharp = []
        self.xf = lambda x, y, z: (x, y, z)

    def frame(self, cx=0.0, cy=0.0, cz=0.0, ry=0.0, mirror_x=False):
        """지역 좌표 → 모형 좌표: x 뒤집기 → y축으로 ry(라디안, 위에서 보아 시계 반대 = three.js rotation.y) 돌림 → 옮김"""
        c, s = math.cos(ry), math.sin(ry)

        def f(x, y, z):
            if mirror_x:
                x = -x
            return (cx + x * c + z * s, cy + y, cz - x * s + z * c)

        self.xf = f

    def away(self, p):
        """면이 지역 좌표 점 p에서 멀어지는 쪽을 보게"""
        X, Y, Z = self.xf(*p)
        return lambda n, c: n[0] * (c[0] - X) + n[1] * (c[1] - Y) + n[2] * (c[2] - Z) > 0

    def vert(self, p):
        x, y, z = self.xf(*p)
        return self.bm.verts.new((x, -z, y))

    @staticmethod
    def n3(f):
        n = f.normal
        return (n.x, n.z, -n.y)

    @staticmethod
    def c3(f):
        c = f.calc_center_median()
        return (c.x, c.z, -c.y)

    def face(self, vs, mat, uvs=None, want=None, smooth=False):
        f = self.bm.faces.new(vs)
        f.normal_update()
        if want and not want(self.n3(f), self.c3(f)):
            f.normal_flip()
        f.material_index = MI[mat]
        f.smooth = smooth
        if uvs and self.uv:
            d = dict(zip(vs, uvs))
            for lp in f.loops:
                lp[self.uv].uv = d[lp.vert]
        return f

    def grid(self, U, Vn, P, UV, mat, want, smooth=True):
        """P(i, j) → (x, y, z), UV(i, j) → (u, v); want로 면 방향을 한 번 정해 모두 같게"""
        vs = [[self.vert(P(i, j)) for j in range(Vn + 1)] for i in range(U + 1)]
        uvs = [[UV(i, j) for j in range(Vn + 1)] for i in range(U + 1)]
        flip = None
        for i in range(U):
            for j in range(Vn):
                q = [vs[i][j], vs[i + 1][j], vs[i + 1][j + 1], vs[i][j + 1]]
                qu = [uvs[i][j], uvs[i + 1][j], uvs[i + 1][j + 1], uvs[i][j + 1]]
                if flip is None:
                    f = self.bm.faces.new(q)
                    f.normal_update()
                    flip = not want(self.n3(f), self.c3(f))
                    self.bm.faces.remove(f)
                if flip:
                    q.reverse()
                    qu.reverse()
                f = self.bm.faces.new(q)
                f.material_index = MI[mat]
                f.smooth = smooth
                if self.uv:
                    for lp, uu in zip(f.loops, qu):
                        lp[self.uv].uv = uu
        return vs

    def prism(self, a, b, w, mat, h=None, hint=(0.0, 1.0, 0.0), smooth=True, caps=False, n=4):
        """a→b 막대 (단면 w×h, n=3이면 세모). 매끈 셰이딩이면 둥글게 보임"""
        h = h or w
        A, B = Vector(a), Vector(b)
        d = B - A
        if d.length < 1e-6:
            return
        d.normalize()
        hv = Vector(hint)
        if abs(d.dot(hv)) > 0.95:
            hv = Vector((1.0, 0.0, 0.0)) if abs(d.x) < 0.9 else Vector((0.0, 0.0, 1.0))
        e1 = d.cross(hv).normalized()
        e2 = e1.cross(d).normalized()
        if n == 3:
            offs = [(w * 0.58 * math.cos(t), h * 0.58 * math.sin(t)) for t in (math.pi / 2, math.pi * 7 / 6, math.pi * 11 / 6)]
        else:
            offs = [(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)]
        va = [self.vert(tuple(A + e1 * p + e2 * q)) for p, q in offs]
        vb = [self.vert(tuple(B + e1 * p + e2 * q)) for p, q in offs]
        mid = (A + B) / 2
        mx, my, mz = self.xf(*mid)
        k = len(offs)
        for i in range(k):
            i2 = (i + 1) % k
            f = self.bm.faces.new([va[i], va[i2], vb[i2], vb[i]])
            f.normal_update()
            c = self.c3(f)
            nn = self.n3(f)
            if nn[0] * (c[0] - mx) + nn[1] * (c[1] - my) + nn[2] * (c[2] - mz) < 0:
                f.normal_flip()
            f.material_index = MI[mat]
            f.smooth = smooth
        if caps:
            for ring, end in ((va, A), (vb, B)):
                f = self.bm.faces.new(ring)
                f.normal_update()
                c = self.c3(f)
                nn = self.n3(f)
                if nn[0] * (c[0] - mx) + nn[1] * (c[1] - my) + nn[2] * (c[2] - mz) < 0:
                    f.normal_flip()
                f.material_index = MI[mat]
                f.smooth = False
            self.sharp += [(va[i], va[(i + 1) % k]) for i in range(k)] + [(vb[i], vb[(i + 1) % k]) for i in range(k)]

    def box(self, x0, y0, z0, x1, y1, z1, mat, uvs=1.0, sides=(1, 1, 1, 1, 1, 1)):
        """지역 좌표 상자 (UV = 미터 / uvs). sides: (+x, -x, +y, -y, +z, -z) 면 그릴지"""
        P = [[[self.vert((x, y, z)) for z in (z0, z1)] for y in (y0, y1)] for x in (x0, x1)]
        cx, cy, cz = self.xf((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
        out = lambda n, c: n[0] * (c[0] - cx) + n[1] * (c[1] - cy) + n[2] * (c[2] - cz) > 0  # noqa: E731
        su = lambda a: a / uvs  # noqa: E731
        W, Hh, D = x1 - x0, y1 - y0, z1 - z0
        quads = [
            ([P[1][0][0], P[1][1][0], P[1][1][1], P[1][0][1]], [(0, 0), (0, su(Hh)), (su(D), su(Hh)), (su(D), 0)]),
            ([P[0][0][0], P[0][1][0], P[0][1][1], P[0][0][1]], [(0, 0), (0, su(Hh)), (su(D), su(Hh)), (su(D), 0)]),
            ([P[0][1][0], P[1][1][0], P[1][1][1], P[0][1][1]], [(0, 0), (su(W), 0), (su(W), su(D)), (0, su(D))]),
            ([P[0][0][0], P[1][0][0], P[1][0][1], P[0][0][1]], [(0, 0), (su(W), 0), (su(W), su(D)), (0, su(D))]),
            ([P[0][0][1], P[1][0][1], P[1][1][1], P[0][1][1]], [(0, 0), (su(W), 0), (su(W), su(Hh)), (0, su(Hh))]),
            ([P[0][0][0], P[1][0][0], P[1][1][0], P[0][1][0]], [(0, 0), (su(W), 0), (su(W), su(Hh)), (0, su(Hh))]),
        ]
        for on, (q, qu) in zip(sides, quads):
            if on:
                self.face(q, mat, qu, out)
        used = set()
        for on, (q, _) in zip(sides, quads):
            if on:
                for i in range(4):
                    e = (q[i], q[(i + 1) % 4])
                    if e not in used:
                        self.sharp.append(e)
                        used.add(e)

    def lathe(self, prof, segs, mat, cx=0.0, cz=0.0, phase=0.0, uv_u=None, sharp_deg=40, cap_top=False, smooth=True, uv_v=None):
        """회전체 prof [(y, r)] 아래→위, 바깥 면. uv_u: 한 바퀴 u, uv_v: 주면 v = 높이(m)/uv_v"""
        rings = []
        for y, r in prof:
            rings.append([self.vert((cx + r * math.cos(2 * math.pi * j / segs + phase), y, cz + r * math.sin(2 * math.pi * j / segs + phase))) for j in range(segs)])
        for i in range(1, len(prof) - 1):
            a = (prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1])
            b = (prof[i + 1][0] - prof[i][0], prof[i + 1][1] - prof[i][1])
            la, lb = math.hypot(*a), math.hypot(*b)
            if la > 0 and lb > 0:
                c = (a[0] * b[0] + a[1] * b[1]) / (la * lb)
                if math.degrees(math.acos(max(-1, min(1, c)))) > sharp_deg:
                    self.sharp += [(rings[i][j], rings[i][(j + 1) % segs]) for j in range(segs)]
        X, Y, Z = self.xf(cx, 0, cz)
        for i in range(len(prof) - 1):
            for j in range(segs):
                j2 = (j + 1) % segs
                q = [rings[i][j], rings[i][j2], rings[i + 1][j2], rings[i + 1][j]]
                uvs = None
                if uv_u:
                    v0, v1 = (prof[i][0] / uv_v, prof[i + 1][0] / uv_v) if uv_v else (i, i + 1)
                    uvs = [(j / segs * uv_u, v0), ((j + 1) / segs * uv_u, v0), ((j + 1) / segs * uv_u, v1), (j / segs * uv_u, v1)]
                f = self.bm.faces.new(q)
                f.normal_update()
                c = self.c3(f)
                nn = self.n3(f)
                rad = nn[0] * (c[0] - X) + nn[2] * (c[2] - Z)
                if abs(rad) > 1e-6:
                    bad = rad < 0
                else:
                    bad = nn[1] * (prof[i + 1][1] - prof[i][1]) > 0  # 수평 고리: 안쪽으로 가면 위, 바깥으로 가면 아래를 봄
                if bad:
                    f.normal_flip()
                f.material_index = MI[mat]
                f.smooth = smooth
                if uvs and self.uv:
                    d = dict(zip(q, uvs))
                    for lp in f.loops:
                        lp[self.uv].uv = d[lp.vert]
        if cap_top:
            y, r = prof[-1]
            c = self.vert((cx, y, cz))
            for j in range(segs):
                self.face([c, rings[-1][j], rings[-1][(j + 1) % segs]], mat, want=UP)
        return rings

    def sphere(self, x, y, z, r, mat, seg=8, rings=6, sy=1.0):
        X, Y, Z = self.xf(x, y, z)
        res = bmesh.ops.create_uvsphere(self.bm, u_segments=seg, v_segments=rings, radius=r, matrix=Matrix.Translation((X, -Z, Y)) @ Matrix.Diagonal((1, 1, sy, 1)))
        for f in {f for v in res["verts"] for f in v.link_faces}:
            f.material_index = MI[mat]
            f.smooth = True

    def finish(self):
        for a, b in self.sharp:
            try:
                e = self.bm.edges.get([a, b])
            except ValueError:
                e = None
            if e:
                e.smooth = False
        me = bpy.data.meshes.new(self.name)
        self.bm.to_mesh(me)
        self.bm.free()
        for n in MATS:
            me.materials.append(bpy.data.materials[n])
        ob = bpy.data.objects.new(self.name, me)
        bpy.context.scene.collection.objects.link(ob)
        return ob


# ───────────────────────── 지붕 ─────────────────────────
# 지붕 틀: X = 용마루 방향, Z = 앞뒤(깊이), Y = 위. B = 처마 반깊이, H = 처마에서 용마루까지 높이,
# oy = 처마 끝(가운데) 높이, t = 처마 두께, lift = 추녀 끝 솟음, fl = 안허리(추녀 쪽으로 내밂), vg = 팔작 합각이 시작되는 높이 비율.
TU = 2.7  # 기와골 무늬 한 장 (m)


class Roof:
    def __init__(self, B, H, oy, t=0.42, lift=0.95, fl=0.55, vg=0.5, rw=0.5, japsang=0, ridge_cap=True):
        self.B, self.H, self.oy, self.t, self.lift, self.fl, self.vg, self.rw, self.js = B, H, oy, t, lift, fl, vg, rw, japsang
        self.slopeL = math.hypot(B, H)
        self.ridge_cap = ridge_cap

    def y(self, v, k=0.0):
        return self.oy + self.H * yv(v) + self.lift * k


def ridge_beam(m, p0, p1, rw, cap=True):
    """지붕마루: 흰 양성 + 검은 망와 띠"""
    m.prism(p0, p1, rw, "HK_Ridge", h=rw * 0.9)
    if cap:
        a = (p0[0], p0[1] + rw * 0.5, p0[2])
        b = (p1[0], p1[1] + rw * 0.5, p1[2])
        m.prism(a, b, rw * 1.1, "HK_RidgeCap", h=rw * 0.28)


def roof_mid(m, R, x0, x1, U=1, V=7, uv_len=None):
    """가운데 토막: X x0~x1, 앞뒤 물매 + 처마 밑 + 처마 끝 + 용마루"""
    B = R.B
    L = x1 - x0
    for sz in (1, -1):
        m.grid(U, V, lambda i, j: (x0 + L * i / U, R.y(j / V), sz * B * (1 - j / V)), lambda i, j: ((x0 + L * i / U) / TU, (j / V) * R.slopeL / TU), "HK_Tile", UP)
        vm = 0.4
        m.grid(U, 2, lambda i, j: (x0 + L * i / U, R.y(vm * j / 2) - R.t, sz * B * (1 - vm * j / 2)), lambda i, j: ((x0 + L * i / U) / 1.2, j * 0.6), "HK_Soffit", DOWN)
        m.grid(U, 1, lambda i, j: (x0 + L * i / U, R.y(0) - R.t * j, sz * B), lambda i, j: ((x0 + L * i / U) / 2.0, 1 - j), "HK_Rim", m.away(((x0 + x1) / 2, R.oy, 0)))
    yT = R.oy + R.H
    ridge_beam(m, (x0, yT + R.rw * 0.35, 0), (x1, yT + R.rw * 0.35, 0), R.rw * 1.5, R.ridge_cap)


def roof_end(m, R, side=1, x0=0.0, U=8, V=7, S=10, Vs=4, japsang=True, chwidu=True, hipn=6, gn=8):
    """팔작 끝 토막: 가운데 토막과 X=x0에서 만나 바깥(side 쪽)으로 B만큼. 긴 면 끝으로 갈수록 추녀가 솟고 내밂,
    옆면은 vg까지 우진각 → 위는 합각 벽 + 내림마루, 추녀마루(+잡상), 용마루 끝 취두"""
    B, H, fl, vg = R.B, R.H, R.fl, R.vg
    X = lambda x: x0 + side * x  # noqa: E731
    Xe = lambda v: B * (1 - min(v, vg))  # noqa: E731
    outX = m.away((x0, R.oy + R.H * 0.5, 0))

    def long_p(u, v, sz, dy=0.0):
        k = kc(u) * wv(v)
        return (X(u * Xe(v) + fl * k), R.y(v, k) + dy, sz * (B * (1 - v) + fl * k))

    def short_p(s, v, dy=0.0):
        k = kc(s) * wv(v)
        return (X(B * (1 - v) + fl * k), R.y(v, k) + dy, s * B * (1 - v) + sgn(s) * fl * k)

    for sz in (1, -1):
        m.grid(U, V, lambda i, j: long_p(i / U, j / V, sz), lambda i, j: (side * (i / U) * Xe(j / V) / TU, (j / V) * R.slopeL / TU), "HK_Tile", UP)
        m.grid(U, 2, lambda i, j: long_p(i / U, 0.4 * j / 2, sz, -R.t), lambda i, j: (side * (i / U) * Xe(0.2 * j) / 1.2, j * 0.6), "HK_Soffit", DOWN)
        m.grid(U, 1, lambda i, j: long_p(i / U, 0, sz, -R.t * j), lambda i, j: (side * (i / U) * B / 2.0, 1 - j), "HK_Rim", outX)
    slopeS = math.hypot(B, H)
    m.grid(S, Vs, lambda i, j: short_p(-1 + 2 * i / S, vg * j / Vs), lambda i, j: ((-1 + 2 * i / S) * B / TU, (vg * j / Vs) * slopeS / TU), "HK_Tile", UP)
    m.grid(S, 2, lambda i, j: short_p(-1 + 2 * i / S, min(0.4, vg) * j / 2, -R.t), lambda i, j: ((-1 + 2 * i / S) * B / 1.2, j * 0.6), "HK_Soffit", DOWN)
    m.grid(S, 1, lambda i, j: short_p(-1 + 2 * i / S, 0, -R.t * j), lambda i, j: ((-1 + 2 * i / S) * B / 2.0, 1 - j), "HK_Rim", outX)
    rw = R.rw
    # 추녀마루 (+ 끝이 들린 추녀, 잡상)
    for sz in (1, -1):
        n = hipn
        pts = [long_p(1, vg * i / n, sz) for i in range(n + 1)]
        for i in range(n):
            ridge_beam(m, (pts[i][0], pts[i][1] + rw * 0.35, pts[i][2]), (pts[i + 1][0], pts[i + 1][1] + rw * 0.35, pts[i + 1][2]), rw, R.ridge_cap)
        e0, e1 = Vector(pts[0]), Vector(pts[1])
        dirv = e0 - e1
        dirv.y = 0
        dirv.normalize()
        tip = e0 + dirv * rw * 1.8 + Vector((0, rw * 1.1, 0))
        m.prism(tuple(e0 + Vector((0, rw * 0.35, 0))), tuple(tip), rw * 0.8, "HK_RidgeCap", h=rw * 0.7)
        if japsang and R.js:
            for k in range(R.js):
                v = vg * (0.12 + 0.6 * k / max(1, R.js))
                p = long_p(1, v, sz)
                m.prism((p[0], p[1] + rw * 0.8, p[2]), (p[0], p[1] + rw * 1.75, p[2]), rw * 0.5, "HK_RidgeCap", h=rw * 0.5)
    # 합각 벽 + 내림마루 + 합각 앞 턱
    gx = Xe(vg) - 0.08 * B
    nn = gn
    prof = [(B * (1 - (vg + (1 - vg) * i / nn)), R.y(vg + (1 - vg) * i / nn) - R.t * 0.6) for i in range(nn + 1)]
    left = [m.vert((X(gx), y, -z)) for z, y in prof]
    right = [m.vert((X(gx), y, z)) for z, y in prof[:-1]]
    poly = left + right[::-1]
    m.face(poly, "HK_Gable", [((v.co.y) / 1.5, v.co.z / 1.5) for v in poly], outX)
    for sz in (1, -1):
        for i in range(nn):
            va_, vb_ = vg + (1 - vg) * i / nn, vg + (1 - vg) * (i + 1) / nn
            p0 = (X(gx + 0.35 * B / 7.5), R.y(va_) + rw * 0.2, sz * B * (1 - va_))
            p1 = (X(gx + 0.35 * B / 7.5), R.y(vb_) + rw * 0.2, sz * B * (1 - vb_))
            ridge_beam(m, p0, p1, rw * 0.8, R.ridge_cap)
    yl = R.y(vg) - 0.1
    w0, w1 = gx, Xe(vg) + R.fl * 0.2
    zl = B * (1 - vg)
    m.box(min(X(w0), X(w1)), yl - 0.15, -zl, max(X(w0), X(w1)), yl, zl, "HK_Tile", TU)
    # 용마루 끝 + 취두
    yT = R.oy + R.H
    ridge_beam(m, (X(0), yT + rw * 0.35, 0), (X(gx + 0.3 * B / 7.5), yT + rw * 0.35, 0), rw * 1.5, R.ridge_cap)
    if chwidu:
        xe = X(gx + 0.3 * B / 7.5)
        m.prism((xe, yT + rw * 0.3, 0), (xe - side * rw * 0.5, yT + rw * 2.9, 0), rw * 1.3, "HK_RidgeCap", h=rw * 1.2)


def gable_end(m, R, side=1, x0=0.0, e=1.0, U=2, V=7, wall_c=None):
    """맞배 끝 토막: X=x0(끝 벽)에서 바깥으로 e만큼 내민 지붕 + 박공널 + 끝 벽 세모(회벽)"""
    B = R.B
    X = lambda x: x0 + side * x  # noqa: E731
    for sz in (1, -1):
        m.grid(U, V, lambda i, j: (X(e * i / U), R.y(j / V), sz * B * (1 - j / V)), lambda i, j: (side * e * i / U / TU, (j / V) * R.slopeL / TU), "HK_Tile", UP)
        m.grid(U, 2, lambda i, j: (X(e * i / U), R.y(0.2 * j) - R.t, sz * B * (1 - 0.2 * j)), lambda i, j: (side * e * i / U / 1.2, j * 0.6), "HK_Soffit", DOWN)
        m.grid(U, 1, lambda i, j: (X(e * i / U), R.y(0) - R.t * j, sz * B), lambda i, j: (side * e * i / U / 2.0, 1 - j), "HK_Rim", m.away((x0, R.oy, 0)))
        # 박공널 (지붕 끝을 따라 내려오는 널)
        n = 7
        for i in range(n):
            va_, vb_ = i / n, (i + 1) / n
            p0 = (X(e + 0.06), R.y(va_) - R.t * 0.5, sz * B * (1 - va_))
            p1 = (X(e + 0.06), R.y(vb_) - R.t * 0.5, sz * B * (1 - vb_))
            m.prism(p0, p1, 0.16 * B / 7.5 + 0.08, "HK_Wood", h=0.55 * B / 7.5 + 0.15, hint=(side, 0, 0))
    # 박공 끝 막음 (처마 두께 면)
    nn = 8
    yT = R.oy + R.H
    ridge_beam(m, (X(0), yT + R.rw * 0.35, 0), (X(e + 0.1), yT + R.rw * 0.35, 0), R.rw * 1.5, R.ridge_cap)
    # 끝 벽 세모: 벽 위(y=0)부터 지붕 밑까지
    c = wall_c if wall_c is not None else B * 0.7
    vc = (B - c) / B
    pts = [(-c, 0.0)] + [(-(B * (1 - v)), R.y(v) - R.t) for v in [vc + (1 - vc) * i / nn for i in range(nn + 1)]]
    pts += [((B * (1 - v)), R.y(v) - R.t) for v in [vc + (1 - vc) * i / nn for i in range(nn - 1, -1, -1)]] + [(c, 0.0)]
    vs = [m.vert((X(0.02), y, z)) for z, y in pts]
    m.face(vs, "HK_Plaster", [(z / 2.0, y / 2.0) for z, y in pts], m.away((x0 - side * 2.0, R.oy + R.H * 0.4, 0)))


def hex_roof(m, Re, R, n=6, rot=0.0, S=8, V=7, cx=0.0, cz=0.0):
    """모임지붕(육모 등): 처마 꼭짓점 반지름 Re, 꼭짓점이 rot 방향부터. 추녀마루 n줄, 꼭대기 모임"""
    C = [(cx + Re * math.cos(rot + 2 * math.pi * i / n), cz + Re * math.sin(rot + 2 * math.pi * i / n)) for i in range(n)]

    def P(i, s, v, dy=0.0):
        a, b = C[i], C[(i + 1) % n]
        t = (s + 1) / 2
        ex, ez = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t
        k = kc(s) * wv(v)
        rx, rz = ex - cx, ez - cz
        rl = math.hypot(rx, rz) or 1
        return (cx + rx * (1 - v) + rx / rl * R.fl * k, R.y(v, k) + dy, cz + rz * (1 - v) + rz / rl * R.fl * k)

    side = 2 * Re * math.sin(math.pi / n)
    apo = Re * math.cos(math.pi / n)
    sl = math.hypot(apo, R.H)
    out = m.away((cx, R.oy, cz))
    for i in range(n):
        m.grid(S, V, lambda a, b, i=i: P(i, -1 + 2 * a / S, b / V * 0.985), lambda a, b: ((-1 + 2 * a / S) * side / 2 / TU, (b / V) * sl / TU), "HK_Tile", UP)
        m.grid(S, 2, lambda a, b, i=i: P(i, -1 + 2 * a / S, 0.4 * b / 2, -R.t), lambda a, b: ((-1 + 2 * a / S) * side / 2 / 1.2, b * 0.6), "HK_Soffit", DOWN)
        m.grid(S, 1, lambda a, b, i=i: P(i, -1 + 2 * a / S, 0, -R.t * b), lambda a, b: ((-1 + 2 * a / S) * side / 2 / 2.0, 1 - b), "HK_Rim", out)
    rw = R.rw
    for i in range(n):
        k = 6
        pts = [P(i, -1, 0.985 * j / k) for j in range(k + 1)]
        for j in range(k):
            ridge_beam(m, (pts[j][0], pts[j][1] + rw * 0.3, pts[j][2]), (pts[j + 1][0], pts[j + 1][1] + rw * 0.3, pts[j + 1][2]), rw, R.ridge_cap)
        e0, e1 = Vector(pts[0]), Vector(pts[1])
        d = e0 - e1
        d.y = 0
        d.normalize()
        m.prism(tuple(e0 + Vector((0, rw * 0.3, 0))), tuple(e0 + d * rw * 1.6 + Vector((0, rw, 0))), rw * 0.8, "HK_RidgeCap", h=rw * 0.7)
    return R.oy + R.H


# ───────────────────────── 몸채 도구 ─────────────────────────

def column(m, x, z, y0, h, r, mat="HK_Column", seg=10):
    m.lathe([(y0, r), (y0 + h, r * 0.9)], seg, mat, cx=x, cz=z)


def pine(m, x, z, y0, h, lean=0.0, seed=0):
    """소나무: 굽은 줄기 + 납작한 잎 덩어리 층"""
    import random
    rnd = random.Random(seed)
    top = (x + lean * h * 0.3, y0 + h * 0.72, z + lean * h * 0.12)
    mid = (x + lean * h * 0.12, y0 + h * 0.4, z)
    m.prism((x, y0, z), mid, 0.32 * h / 8, "HK_Bark", n=4)
    m.prism(mid, top, 0.26 * h / 8, "HK_Bark", n=4)
    for i in range(4):
        a = rnd.random() * math.pi * 2
        rr = h * (0.18 + 0.1 * rnd.random())
        px = top[0] + math.cos(a) * h * 0.18 * (i > 0)
        pz = top[2] + math.sin(a) * h * 0.18 * (i > 0)
        py = top[1] - h * 0.12 * i + h * 0.1
        m.sphere(px, py, pz, rr, "HK_Pine", 7, 4, sy=0.42)
