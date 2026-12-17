"""
경복궁 경회루·향원정·주변 전각 모형 (Blender 파이썬 bpy) → public/models/gyeongbok-pavilions.glb

실행: pip install bpy && python3 scripts/blender/gyeongbok_pavilions.py
(Blender 5.x. 블렌더 앱에서는 Scripting 탭에 붙여 넣고 실행해도 됨)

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
import math
import os

import bpy  # noqa: E402  (bpy 먼저 — bmesh는 bpy가 실어 줌)
import bmesh  # noqa: E402

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "public", "models", "gyeongbok-pavilions.glb")

# 키트 재질 + 이 모형만 쓰는 재질
MATS = [
    "GB_tile", "GB_ridge", "GB_ridgeCap", "GB_soffit", "GB_rim", "GB_band", "GB_bracket", "GB_column", "GB_lattice", "GB_plaster",
    "GB_gable", "GB_ashlar", "GB_paving", "GB_granite", "GB_dark", "GB_door", "GB_wood", "GB_stoneLight",
    "GB_floor", "GB_water", "GB_grass", "GB_earth", "GB_pine", "GB_bark", "GB_leaf", "GB_white", "GB_gold",
]
COLORS = {
    "GB_tile": (0.42, 0.42, 0.42), "GB_ridge": (0.92, 0.92, 0.9), "GB_ridgeCap": (0.23, 0.24, 0.26), "GB_soffit": (0.25, 0.5, 0.4),
    "GB_rim": (0.6, 0.3, 0.2), "GB_band": (0.35, 0.55, 0.42), "GB_bracket": (0.33, 0.5, 0.4), "GB_column": (0.54, 0.18, 0.13),
    "GB_lattice": (0.8, 0.7, 0.55), "GB_plaster": (0.92, 0.9, 0.85), "GB_gable": (0.48, 0.17, 0.13), "GB_ashlar": (0.78, 0.76, 0.7),
    "GB_paving": (0.75, 0.72, 0.66), "GB_granite": (0.8, 0.78, 0.73), "GB_dark": (0.08, 0.08, 0.08), "GB_door": (0.56, 0.18, 0.13),
    "GB_wood": (0.42, 0.29, 0.2), "GB_stoneLight": (0.85, 0.83, 0.78), "GB_floor": (0.55, 0.4, 0.27), "GB_water": (0.25, 0.6, 0.75),
    "GB_grass": (0.35, 0.55, 0.3), "GB_earth": (0.7, 0.62, 0.5), "GB_pine": (0.18, 0.35, 0.2), "GB_bark": (0.35, 0.22, 0.15),
    "GB_leaf": (0.45, 0.55, 0.3), "GB_white": (0.93, 0.92, 0.88), "GB_gold": (0.75, 0.6, 0.25),
}
MI = {n: i for i, n in enumerate(MATS)}

bpy.ops.wm.read_factory_settings(use_empty=True)
for n in MATS:
    m = bpy.data.materials.new(n)
    m.diffuse_color = (*COLORS[n], 1)


def V(x, y, z):
    """three.js 좌표 → Blender"""
    return (x, -z, y)


def sub(a, b):
    return (a[0] - b[0], a[1] - b[1], a[2] - b[2])


def add(a, b):
    return (a[0] + b[0], a[1] + b[1], a[2] + b[2])


def mul(a, k):
    return (a[0] * k, a[1] * k, a[2] * k)


def cross(a, b):
    return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])


def dot(a, b):
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]


def norm(a):
    l = math.sqrt(dot(a, a)) or 1.0
    return (a[0] / l, a[1] / l, a[2] / l)


def lerp(a, b, t):
    return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t)


def centered(spans):
    """칸 너비들 → 가운데가 0인 기둥 자리"""
    tot = sum(spans)
    xs = [-tot / 2]
    for s in spans:
        xs.append(xs[-1] + s)
    return xs


class Part:
    """glb 노드 하나 (여러 재질). 점은 three 좌표, push()로 회전(y)·이동을 겹쳐 씀"""

    def __init__(self, name):
        self.name = name
        self.bm = bmesh.new()
        self.uv = self.bm.loops.layers.uv.new("UVMap")
        self.stack = []

    def push(self, ry=0.0, tx=0.0, ty=0.0, tz=0.0):
        self.stack.append((math.cos(ry), math.sin(ry), tx, ty, tz))

    def pop(self):
        self.stack.pop()

    def tp(self, p):
        x, y, z = p
        for c, s, tx, ty, tz in reversed(self.stack):
            x, z = x * c + z * s, -x * s + z * c
            x, y, z = x + tx, y + ty, z + tz
        return (x, y, z)

    def face(self, pts, mat, uvs=None, smooth=False):
        vs = [self.bm.verts.new(V(*self.tp(p))) for p in pts]
        try:
            f = self.bm.faces.new(vs)
        except ValueError:
            return None
        f.material_index = MI[mat]
        f.smooth = smooth
        if uvs:
            for lp, (u, v) in zip(f.loops, uvs):
                lp[self.uv].uv = (u, -v)
        return f

    def faceup(self, pts, mat, uvs=None):
        """위를 보는 면 (점 순서와 상관없이)"""
        ny = sum((pts[i][2] - pts[(i + 1) % len(pts)][2]) * (pts[i][0] + pts[(i + 1) % len(pts)][0]) for i in range(len(pts)))
        if ny < 0:
            pts = list(reversed(pts))
            uvs = list(reversed(uvs)) if uvs else None
        return self.face(pts, mat, uvs)

    def face2(self, pts, mat, uvs=None):
        """양면"""
        self.face(pts, mat, uvs)
        self.face(list(reversed(pts)), mat, list(reversed(uvs)) if uvs else None)

    def grid(self, S, Vn, P, UV, mat, want, smooth=True):
        """가로 S·세로 Vn 격자 면. want(법선, 점) 이 거짓이면 뒤집음"""
        pts = [[P(i, j) for i in range(S + 1)] for j in range(Vn + 1)]
        i0, j0 = S // 2, Vn // 2
        a, b, d = pts[j0][i0], pts[j0][i0 + 1], pts[j0 + 1][i0]
        n = norm(cross(sub(b, a), sub(d, a)))
        flip = not want(n, a)
        vv = [[self.bm.verts.new(V(*self.tp(p))) for p in row] for row in pts]
        for j in range(Vn):
            for i in range(S):
                q = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]
                if flip:
                    q.reverse()
                try:
                    f = self.bm.faces.new([vv[jj][ii] for ii, jj in q])
                except ValueError:
                    continue
                f.material_index = MI[mat]
                f.smooth = smooth
                for lp, (ii, jj) in zip(f.loops, q):
                    u, v = UV(ii, jj)
                    lp[self.uv].uv = (u, -v)

    # ── 상자 (y = 바닥, three BoxGeometry처럼 면마다 0..su × 0..sv) ──
    def box(self, w, h, d, mat, x, y, z, ry=0.0, uv=(1, 1), top=True, bottom=False):
        self.push(ry, x, y, z)
        hw, hd = w / 2, d / 2
        su, sv = uv
        q = [(0, 0), (su, 0), (su, sv), (0, sv)]
        self.face([(-hw, 0, hd), (hw, 0, hd), (hw, h, hd), (-hw, h, hd)], mat, q)  # 남(+z)
        self.face([(hw, 0, -hd), (-hw, 0, -hd), (-hw, h, -hd), (hw, h, -hd)], mat, q)  # 북
        self.face([(hw, 0, hd), (hw, 0, -hd), (hw, h, -hd), (hw, h, hd)], mat, q)  # 동
        self.face([(-hw, 0, -hd), (-hw, 0, hd), (-hw, h, hd), (-hw, h, -hd)], mat, q)  # 서
        if top:
            self.face([(-hw, h, hd), (hw, h, hd), (hw, h, -hd), (-hw, h, -hd)], mat, q)
        if bottom:
            self.face([(-hw, 0, -hd), (hw, 0, -hd), (hw, 0, hd), (-hw, 0, hd)], mat, q)
        self.pop()

    # ── 기둥 (n각, 아래 반지름 r0·위 r1) ──
    def cyl(self, r0, r1, h, n, mat, x, y, z, phase=None, top=True, smooth=True, uvu=1.0):
        ph = math.pi / n if phase is None else phase
        bot = [(x + r0 * math.cos(ph + 2 * math.pi * k / n), y, z + r0 * math.sin(ph + 2 * math.pi * k / n)) for k in range(n)]
        tp = [(x + r1 * math.cos(ph + 2 * math.pi * k / n), y + h, z + r1 * math.sin(ph + 2 * math.pi * k / n)) for k in range(n)]
        for k in range(n):
            k2 = (k + 1) % n
            self.face([bot[k2], bot[k], tp[k], tp[k2]], mat, [(uvu * (k + 1) / n, 0), (uvu * k / n, 0), (uvu * k / n, 1), (uvu * (k + 1) / n, 1)], smooth)
        if top:
            self.face(list(reversed(tp)), mat)

    # ── 두 점을 잇는 각진 부재 (위쪽 벡터는 수직에 가깝게) ──
    def beam(self, p1, p2, w, h, mat, lift=0.0, uvlen=None):
        d = sub(p2, p1)
        ln = math.sqrt(dot(d, d))
        if ln < 1e-4:
            return
        d = mul(d, 1 / ln)
        up = norm(sub((0, 1, 0), mul(d, d[1])))
        if abs(d[1]) > 0.999:
            up = (1, 0, 0)
        side = cross(d, up)
        c = add(lerp(p1, p2, 0.5), mul(up, h / 2 + lift))
        hl, hh, hw = ln / 2, h / 2, w / 2

        def P(a, b, e):
            return add(add(add(c, mul(d, a * hl)), mul(up, b * hh)), mul(side, e * hw))

        su = ln / uvlen if uvlen else 1
        q = [(0, 0), (su, 0), (su, 1), (0, 1)]
        self.face([P(-1, -1, 1), P(1, -1, 1), P(1, 1, 1), P(-1, 1, 1)], mat, q)
        self.face([P(1, -1, -1), P(-1, -1, -1), P(-1, 1, -1), P(1, 1, -1)], mat, q)
        self.face([P(-1, 1, 1), P(1, 1, 1), P(1, 1, -1), P(-1, 1, -1)], mat, q)
        self.face([P(-1, -1, -1), P(1, -1, -1), P(1, -1, 1), P(-1, -1, 1)], mat, q)
        self.face([P(1, -1, 1), P(1, -1, -1), P(1, 1, -1), P(1, 1, 1)], mat)
        self.face([P(-1, -1, -1), P(-1, -1, 1), P(-1, 1, 1), P(-1, 1, -1)], mat)

    # ── 평면 다각형을 위로 뽑음 (y0..y1, 옆면 + 윗면) ──
    def prism(self, poly, y0, y1, mat, top_mat=None, side_uv=3.0, inward=False):
        n = len(poly)
        area = sum(poly[i][0] * poly[(i + 1) % n][1] - poly[(i + 1) % n][0] * poly[i][1] for i in range(n))
        pp = poly if area > 0 else list(reversed(poly))  # x-z 평면에서 반시계 (위에서 보면 → three에선 z가 남쪽이라 시계)
        u = 0.0
        for i in range(n):
            a, b = pp[i], pp[(i + 1) % n]
            ln = math.hypot(b[0] - a[0], b[1] - a[1])
            q = [(a[0], y0, a[1]), (b[0], y0, b[1]), (b[0], y1, b[1]), (a[0], y1, a[1])]
            uv = [(u / side_uv, 0), ((u + ln) / side_uv, 0), ((u + ln) / side_uv, (y1 - y0) / side_uv), (u / side_uv, (y1 - y0) / side_uv)]
            if inward:
                self.face(q, mat, uv)
            else:
                self.face(list(reversed(q)), mat, list(reversed(uv)))
            u += ln
        if top_mat:
            self.faceup([(p[0], y1, p[1]) for p in pp], top_mat, [(p[0] / 4, p[1] / 4) for p in pp])

    def finish(self):
        me = bpy.data.meshes.new(self.name)
        self.bm.normal_update()
        self.bm.to_mesh(me)
        self.bm.free()
        for n in MATS:
            me.materials.append(bpy.data.materials[n])
        ob = bpy.data.objects.new(self.name, me)
        bpy.context.scene.collection.objects.link(ob)
        return ob


# ───────────────────────── 지붕 (dioramaKit.roof 와 같은 곡선) ─────────────────────────

def yv(v):
    return 0.33 * v + 0.67 * v * v  # 오목한 지붕 물매


def kc(s):
    return 0.28 * s * s + 0.72 * abs(s) ** 6  # 가운데 낮고 추녀로 갈수록 솟음


def wv(v):
    return (1 - v) * (1 - v)


def eave_y(o, wz, top):
    t = o.get("t", 0.5)
    return top + t - o["H"] * yv(min(0.9, (o["B"] - wz) / o["B"])) + 0.05


def up_f(n, p):
    return n[1] > 0


def down_f(n, p):
    return n[1] < 0


def roof(P, o, at):
    """A·B = 처마 끝 반너비(x)·반깊이(z), L = 용마루 반길이, H = 높이, type hip/hipgable/gable.
    noRidge = 무량각(용마루 없이 둥근 등), japsang = 추녀마루 잡상 수"""
    A, B, L, H, typ = o["A"], o["B"], o["L"], o["H"], o["type"]
    vg = o.get("vg", 0.55)
    lift = o.get("lift", 0.0)
    fl = o.get("flare", 0.0)
    vmax = o.get("vMax", 1.0)
    t = o.get("t", 0.5)
    rw = o.get("rw", 0.55)
    no_ridge = o.get("noRidge", False)
    ox, oy, oz = at

    def ry(v):
        """처마에서 잰 지붕면 높이 (무량각은 꼭대기를 둥글게 — 곡와)"""
        return H * yv(v) - ((v - 0.8) ** 2 * 6 if no_ridge and v > 0.8 else 0)

    def aL(v):
        if typ == "gable":
            return A
        if typ == "hip":
            return A + (L - A) * v
        return A + (L - A) * (v / vg) if v <= vg else L

    def bv(v):
        return B * (1 - v)

    def sg(s):
        return 1 if s > 0 else -1 if s < 0 else 0

    def long_(s, v, back):
        k = kc(s) * wv(v)
        x = s * aL(v) + sg(s) * fl * k
        z = bv(v) + fl * k
        y = oy + ry(v) + lift * k
        return (ox + (-x if back else x), y, oz + (-z if back else z))

    def short(s, v, left):
        k = kc(s) * wv(v)
        x = aL(v) + fl * k
        z = s * bv(v) + sg(s) * fl * k
        return (ox + (-x if left else x), oy + ry(v) + lift * k, oz + (z if left else -z))

    S, Vn = 28, 14
    slope_l = math.hypot(B, H)
    slope_s = math.hypot(A - L, H)

    def out_f(n, p):
        return n[0] * (p[0] - ox) + n[2] * (p[2] - oz) > 0

    s_top = min(vg, vmax) if typ == "hipgable" else vmax
    faces = [(lambda s, v: long_(s, v, False), vmax, A, slope_l), (lambda s, v: long_(s, v, True), vmax, A, slope_l)]
    if typ != "gable":
        faces.append((lambda s, v: short(s, v, False), s_top, B, slope_s))
        faces.append((lambda s, v: short(s, v, True), s_top, B, slope_s))
    TU = 2.7
    for f, v1, uL, sl in faces:
        def vs(j, v1=v1):
            return j / Vn * v1

        def ss(i):
            return i / S * 2 - 1

        P.grid(S, Vn, lambda i, j, f=f, vs=vs: f(ss(i), vs(j)), lambda i, j, vs=vs, uL=uL, sl=sl: (ss(i) * uL / TU, vs(j) * sl / TU), "GB_tile", up_f)
        vsS = lambda j, v1=v1: j / 4 * min(0.4, v1)  # noqa: E731
        P.grid(S, 4, lambda i, j, f=f, vsS=vsS: (lambda p: (p[0], p[1] - t, p[2]))(f(ss(i), vsS(j))), lambda i, j, vsS=vsS, uL=uL: (ss(i) * uL / 1.2, vsS(j) * 3), o.get("soffit", "GB_soffit"), down_f)
        P.grid(S, 1, lambda i, j, f=f: (lambda p: (p[0], p[1] - t * j, p[2]))(f(ss(i), 0)), lambda i, j, uL=uL: (ss(i) * uL / 2, 1 - j), o.get("rim", "GB_rim"), out_f)
    # 추녀마루 + 잡상
    hip_top = vg if typ == "hipgable" else vmax if typ == "hip" else 0
    if typ != "gable":
        for back in (False, True):
            for s in (-1, 1):
                n = 6
                for i in range(n):
                    v0, v1 = hip_top * i / n, hip_top * (i + 1) / n
                    p0, p1 = long_(s, v0, back), long_(s, v1, back)
                    P.beam(p0, p1, rw, rw * 0.9, "GB_ridge")
                    P.beam(p0, p1, rw * 1.15, rw * 0.3, "GB_ridgeCap", lift=rw * 0.9)
                # 용두처럼 들린 추녀 끝
                e0, e1 = long_(s, 0, back), long_(s, 0.04, back)
                dd = sub(e0, e1)
                dd = norm((dd[0], 0, dd[2]))
                tip = add(add(e0, mul(dd, rw * 1.6)), (0, rw * 0.9, 0))
                P.beam(e0, tip, rw * 0.9, rw * 0.8, "GB_ridgeCap")
                js = o.get("japsang", 0)
                for k in range(js):
                    v = hip_top * (0.1 + k / max(1, js) * 0.32)
                    p = long_(s, v, back)
                    # 잡상: 앉은 짐승 (몸 + 머리)
                    P.box(rw * 0.55, rw * 0.7, rw * 0.6, "GB_ridgeCap", p[0], p[1] + rw * 1.2, p[2])
                    P.box(rw * 0.4, rw * 0.35, rw * 0.4, "GB_ridgeCap", p[0], p[1] + rw * 1.9, p[2])
    # 용마루 + 취두 (무량각은 없음)
    if vmax >= 1 and typ != "hip" and not no_ridge or (typ == "hip" and vmax >= 1):
        yT = oy + H
        ridge_l = L if typ in ("hip", "hipgable") else A
        P.box(ridge_l * 2 + rw, rw * 1.5, rw * 1.1, "GB_ridge", ox, yT - 0.15, oz)
        P.box(ridge_l * 2 + rw * 1.4, rw * 0.4, rw * 1.3, "GB_ridgeCap", ox, yT + rw * 1.5 - 0.15, oz)
        for sx in (-1, 1):
            # 취두: 위가 안으로 굽은 덩어리
            P.box(rw * 1.4, rw * 1.6, rw * 1.3, "GB_ridgeCap", ox + sx * (ridge_l + rw * 0.4), yT - 0.1, oz)
            P.box(rw * 1.1, rw * 1.2, rw * 1.1, "GB_ridgeCap", ox + sx * (ridge_l + rw * 0.2), yT + rw * 1.5, oz)
    # 팔작·맞배: 합각 벽 + 내림마루
    if typ != "hip" and vmax >= 1:
        v0 = vg if typ == "hipgable" else 0
        gx = L - 0.6 if typ == "hipgable" else A - 0.7
        n = 10
        top_v = 1.0
        prof = [(-bv(v0 + (top_v - v0) * i / n), ry(v0 + (top_v - v0) * i / n) - t * 0.6) for i in range(n + 1)]
        prof += [(-z, y) for z, y in reversed(prof[:-1])]
        for sx in (-1, 1):
            pts = [(ox + sx * gx, oy + y, oz + z) for z, y in prof]
            P.face2(pts, o.get("gable", "GB_gable"), [(z / 3, y / 3) for z, y in prof])
            nb = 6
            for sz in (-1, 1):
                for i in range(nb):
                    va = v0 + (top_v - v0) * i / nb
                    vb = v0 + (top_v - v0) * (i + 1) / nb
                    p0 = (ox + sx * (gx + 0.35), oy + ry(va), oz + sz * bv(va))
                    p1 = (ox + sx * (gx + 0.35), oy + ry(vb), oz + sz * bv(vb))
                    P.beam(p0, p1, rw * 0.8, rw * 0.7, "GB_ridge")
                    P.beam(p0, p1, rw, rw * 0.25, "GB_ridgeCap", lift=rw * 0.7)
        if typ == "hipgable":
            w = A + (L - A) - gx + fl * kc(1) * wv(vg) + 0.4
            for sx in (-1, 1):
                P.box(w, 0.2, bv(vg) * 2, "GB_tile", ox + sx * (gx + w / 2 - 0.2), oy + H * yv(vg) - 0.12, oz)


def roof_poly(P, n, R, H, at, lift=0.8, flare=0.6, t=0.45, rw=0.32, phase=0.0, finial=True):
    """정다각형 모임지붕 (육모지붕 등): 꼭짓점 반지름 R(처마 끝), 꼭짓점이 추녀"""
    ox, oy, oz = at
    cs = [(math.cos(phase + 2 * math.pi * k / n), math.sin(phase + 2 * math.pi * k / n)) for k in range(n)]

    def pt(k, s, v):
        a, b = cs[k], cs[(k + 1) % n]
        u = (s + 1) / 2
        ex, ez = a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u
        r = R * (1 - v)
        kk = kc(s) * wv(v)
        ln = math.hypot(ex, ez) or 1
        return (ox + ex * r + ex / ln * flare * kk, oy + H * yv(v) + lift * kk, oz + ez * r + ez / ln * flare * kk)

    S, Vn = 14, 12
    side = 2 * R * math.sin(math.pi / n)
    sl = math.hypot(R, H)

    def out_f(nn, p):
        return nn[0] * (p[0] - ox) + nn[2] * (p[2] - oz) > 0

    for k in range(n):
        P.grid(S, Vn, lambda i, j, k=k: pt(k, i / S * 2 - 1, j / Vn * 0.97), lambda i, j: ((i / S - 0.5) * side / 2.7, j / Vn * sl / 2.7), "GB_tile", up_f)
        P.grid(S, 3, lambda i, j, k=k: (lambda p: (p[0], p[1] - t, p[2]))(pt(k, i / S * 2 - 1, j / 3 * 0.4)), lambda i, j: ((i / S) * side / 1.2, j / 3 * 1.2), "GB_soffit", down_f)
        P.grid(S, 1, lambda i, j, k=k: (lambda p: (p[0], p[1] - t * j, p[2]))(pt(k, i / S * 2 - 1, 0)), lambda i, j: ((i / S) * side / 2, 1 - j), "GB_rim", out_f)
        # 추녀마루
        m = 5
        for i in range(m):
            v0, v1 = 0.97 * i / m, 0.97 * (i + 1) / m
            p0, p1 = pt(k, -1, v0), pt(k, -1, v1)
            P.beam(p0, p1, rw, rw * 0.9, "GB_ridge")
            P.beam(p0, p1, rw * 1.15, rw * 0.3, "GB_ridgeCap", lift=rw * 0.9)
        e0, e1 = pt(k, -1, 0), pt(k, -1, 0.05)
        dd = norm((e0[0] - e1[0], 0, e0[2] - e1[2]))
        P.beam(e0, add(add(e0, mul(dd, rw * 1.6)), (0, rw * 0.9, 0)), rw * 0.9, rw * 0.8, "GB_ridgeCap")
    top = oy + H * yv(0.97)
    if finial:
        # 절병통: 받침 + 병 두 개를 쌓은 꼭지 (회색 기와빛)
        prof = [(0, 0.45), (0.25, 0.5), (0.45, 0.32), (0.75, 0.42), (1.05, 0.28), (1.25, 0.3), (1.5, 0.22), (1.75, 0.12), (1.95, 0.0)]
        for i in range(len(prof) - 1):
            P.cyl(prof[i][1] + 0.001, prof[i + 1][1] + 0.001, prof[i + 1][0] - prof[i][0], 10, "GB_ridgeCap", ox, top + prof[i][0] - 0.1, oz, top=False)
    return top


# ───────────────────────── 몸채 (dioramaKit.hall 과 같은 꼴) ─────────────────────────

def hall(P, xs, zs, y, col_h, col_r=0.32, front="door", back=None, sides="wall", bracket_h=0.0, cols=True):
    x0, x1, z0, z1 = xs[0], xs[-1], zs[0], zs[-1]
    if cols:
        pts = [(x, z0) for x in xs] + [(x, z1) for x in xs] + [(x0, z) for z in zs[1:-1]] + [(x1, z) for z in zs[1:-1]]
        for x, z in pts:
            P.cyl(col_r, col_r * 0.9, col_h, 8, "GB_column", x, y, z, top=False)
    band_h = min(0.7, col_h * 0.12)
    fill_h = col_h - band_h

    def panel(ax, az, bx, bz, kind, mat_inset=0.0):
        if kind == "open":
            return
        ln = math.hypot(bx - ax, bz - az) - col_r * 1.6
        ry = math.atan2(-(bz - az), bx - ax)
        cx, cz = (ax + bx) / 2, (az + bz) / 2
        if kind == "window":
            low = fill_h * 0.42
            P.box(ln, low, 0.2, "GB_plaster", cx, y, cz, ry, (1, 0.5))
            P.box(ln, fill_h - low, 0.16, "GB_lattice", cx, y + low, cz, ry, (max(1, round(ln / 1.4)), 0.7))
        elif kind == "door":
            P.box(ln, fill_h, 0.16, "GB_lattice", cx, y, cz, ry, (max(1, round(ln / 1.3)), 1))
        elif kind == "plank":
            P.box(ln, fill_h, 0.16, "GB_door", cx, y, cz, ry)
        else:
            P.box(ln, fill_h, 0.24, "GB_plaster", cx, y, cz, ry, (max(1, round(ln / 2.5)), 1))

    for i in range(len(xs) - 1):
        panel(xs[i], z1, xs[i + 1], z1, front)
        panel(xs[i], z0, xs[i + 1], z0, back or front)
    for i in range(len(zs) - 1):
        panel(x1, zs[i], x1, zs[i + 1], sides)
        panel(x0, zs[i], x0, zs[i + 1], sides)

    def ring(h, th, out, mat, yy, uvlen):
        W, D = x1 - x0 + 2 * out, z1 - z0 + 2 * out
        cx, cz = (x0 + x1) / 2, (z0 + z1) / 2
        P.box(W + th, h, th, mat, cx, yy, z1 + out, 0, (W / uvlen, 1))
        P.box(W + th, h, th, mat, cx, yy, z0 - out, 0, (W / uvlen, 1))
        P.box(D, h, th, mat, x1 + out, yy, cz, math.pi / 2, (D / uvlen, 1))
        P.box(D, h, th, mat, x0 - out, yy, cz, math.pi / 2, (D / uvlen, 1))

    ring(band_h, col_r * 1.2, 0, "GB_band", y + col_h - band_h, 4)
    if bracket_h > 0:
        ring(bracket_h, 0.7, 0.1, "GB_bracket", y + col_h, bracket_h * 2)
    return y + col_h + bracket_h


def steps(P, x, y, z, h, w, dirn, ry=0.0, mat="GB_stoneLight"):
    """계단: (x, 아래 높이 y, 시작 z)에서 dirn 쪽(+z/-z)으로 내려감, ry로 돌림"""
    n = max(2, round(h / 0.18))
    run = 0.32
    P.push(ry, x, 0, z)
    for i in range(n):
        hh = h - i * h / n
        P.box(w, hh, run, mat, 0, y, dirn * (i + 0.5) * run)
    P.pop()


def balustrade(P, pts, h=0.9, gap=2.2, skip=None, mat="GB_stoneLight", post=0.24, octa=False):
    """돌난간: 점들을 따라 동자 기둥 + 두 줄 난간대 (octa = 팔각 돌란대)"""
    for i in range(len(pts) - 1):
        a, c = pts[i], pts[i + 1]
        ln = math.sqrt(dot(sub(c, a), sub(c, a)))
        n = max(1, round(ln / gap))
        for k in range(n + 1):
            p = lerp(a, c, k / n)
            if skip and skip(p):
                continue
            P.box(post, h + 0.1, post, mat, p[0], p[1], p[2])
        for k in range(n):
            p0, p1 = lerp(a, c, k / n), lerp(a, c, (k + 1) / n)
            mid = lerp(p0, p1, 0.5)
            if skip and skip(mid):
                continue
            if octa:
                # 하엽(연잎 받침) 위 굵은 돌란대
                P.beam((p0[0], p0[1] + h * 0.78, p0[2]), (p1[0], p1[1] + h * 0.78, p1[2]), 0.16, 0.16, mat)
            else:
                P.beam((p0[0], p0[1] + h * 0.82, p0[2]), (p1[0], p1[1] + h * 0.82, p1[2]), 0.14, 0.12, mat)
            P.beam((p0[0], p0[1] + h * 0.3, p0[2]), (p1[0], p1[1] + h * 0.3, p1[2]), 0.1, 0.22, mat)


def rect_pts(hx, hz, y, cx=0.0, cz=0.0):
    return [(cx - hx, y, cz + hz), (cx + hx, y, cz + hz), (cx + hx, y, cz - hz), (cx - hx, y, cz - hz), (cx - hx, y, cz + hz)]


def gyeja(P, pts, y, h=0.85, mat="GB_column", rail="GB_wood"):
    """계자난간: 바깥으로 굽은 계자다리 + 둥근 난간대 (나무, 붉은 칠)"""
    mx = sum(p[0] for p in pts[:-1]) / (len(pts) - 1)
    mz = sum(p[1] for p in pts[:-1]) / (len(pts) - 1)
    for i in range(len(pts) - 1):
        a, c = pts[i], pts[i + 1]
        ln = math.hypot(c[0] - a[0], c[1] - a[1])
        n = max(1, round(ln / 1.25))
        dx, dz = (c[0] - a[0]) / ln, (c[1] - a[1]) / ln
        ox, oz = -dz, dx  # 바깥쪽
        if ox * ((a[0] + c[0]) / 2 - mx) + oz * ((a[1] + c[1]) / 2 - mz) < 0:
            ox, oz = -ox, -oz
        for k in range(n + 1):
            px, pz = a[0] + (c[0] - a[0]) * k / n, a[1] + (c[1] - a[1]) * k / n
            P.beam((px, y, pz), (px + ox * 0.18, y + h, pz + oz * 0.18), 0.09, 0.09, mat)
        P.beam((a[0] + ox * 0.18, y + h, a[1] + oz * 0.18), (c[0] + ox * 0.18, y + h, c[1] + oz * 0.18), 0.13, 0.11, rail)
        P.beam((a[0], y + 0.12, a[1]), (c[0], y + 0.12, c[1]), 0.12, 0.18, mat)
        P.beam((a[0] + ox * 0.08, y + h * 0.5, a[1] + oz * 0.08), (c[0] + ox * 0.08, y + h * 0.5, c[1] + oz * 0.08), 0.05, 0.22, "GB_lattice")


def pine(P, x, y, z, h, seed=0, lean=0.0):
    """소나무: 굽은 줄기 + 납작한 잎 덩어리 몇 층"""
    r = math.sin(seed * 12.9898) * 43758.5453
    r = r - math.floor(r)
    ang = r * math.pi * 2
    lx, lz = math.cos(ang) * lean, math.sin(ang) * lean
    segs = 4
    prev = (x, y, z)
    for i in range(1, segs + 1):
        t = i / segs
        p = (x + lx * h * t * t + math.sin(seed + t * 4) * 0.4, y + h * 0.78 * t, z + lz * h * t * t + math.cos(seed + t * 3) * 0.4)
        P.beam(prev, p, 0.32 * (1.15 - t * 0.6), 0.32 * (1.15 - t * 0.6), "GB_bark")
        prev = p
    tx, ty, tz = prev
    for k in range(4):
        a2 = ang + k * 1.9
        rr = h * (0.28 - k * 0.04)
        cx, cz = tx + math.cos(a2) * h * 0.12 * (k % 2), tz + math.sin(a2) * h * 0.12 * (k % 2)
        cy = ty - h * 0.22 + k * h * 0.11
        P.cyl(rr, rr * 0.75, h * 0.09, 9, "GB_pine", cx, cy, cz, phase=a2)
        P.cyl(rr * 0.75, 0.05, h * 0.05, 9, "GB_pine", cx, cy + h * 0.09, cz, phase=a2, top=False)


def tree(P, x, y, z, h, seed=0):
    """잎 넓은 나무 (버드나무·느티 느낌의 둥근 덩어리)"""
    P.cyl(0.22, 0.16, h * 0.5, 7, "GB_bark", x, y, z)
    for k in range(3):
        a = seed + k * 2.1
        cx, cz = x + math.cos(a) * h * 0.12, z + math.sin(a) * h * 0.12
        cy = y + h * (0.42 + 0.12 * k)
        r = h * (0.32 - 0.05 * k)
        P.cyl(r * 0.6, r, r * 0.6, 9, "GB_leaf", cx, cy, cz, phase=a, top=False)
        P.cyl(r, r * 0.45, r * 0.7, 9, "GB_leaf", cx, cy + r * 0.6, cz, phase=a)


# ───────────────────────── 연못 (물·호안·둘레 땅) ─────────────────────────

def star_ring(poly, margin):
    """다각형 가운데에서 뻗는 선이 둘레 사각형(여유 margin)에 닿는 점들 (둘레 땅 고리용)"""
    cx = sum(p[0] for p in poly) / len(poly)
    cz = sum(p[1] for p in poly) / len(poly)
    x0, x1 = min(p[0] for p in poly) - margin, max(p[0] for p in poly) + margin
    z0, z1 = min(p[1] for p in poly) - margin, max(p[1] for p in poly) + margin
    out = []
    for px, pz in poly:
        dx, dz = px - cx, pz - cz
        ts = []
        if dx > 1e-6:
            ts.append((x1 - cx) / dx)
        if dx < -1e-6:
            ts.append((x0 - cx) / dx)
        if dz > 1e-6:
            ts.append((z1 - cz) / dz)
        if dz < -1e-6:
            ts.append((z0 - cz) / dz)
        t = min(ts)
        out.append((cx + dx * t, cz + dz * t))
    return out


def pond(P, Wt, G, poly, water_y=-0.65, bank_top=0.0, margin=14.0):
    """P = 지도에도 남는 것(호안 돌·갓돌), Wt = 물(지도엔 뺌), G = 둘레 땅(지도엔 뺌)"""
    n = len(poly)
    area = sum(poly[i][0] * poly[(i + 1) % n][1] - poly[(i + 1) % n][0] * poly[i][1] for i in range(n))
    pp = poly if area > 0 else list(reversed(poly))
    # 물
    Wt.faceup([(p[0], water_y, p[1]) for p in pp], "GB_water", [(p[0] / 8, p[1] / 8) for p in pp])
    # 장대석 호안 (안쪽을 봄) + 갓돌
    P.prism(pp, water_y - 1.2, bank_top, "GB_ashlar", None, 1.4, inward=True)
    for i in range(n):
        a, b = pp[i], pp[(i + 1) % n]
        P.beam((a[0], bank_top, a[1]), (b[0], bank_top, b[1]), 0.7, 0.14, "GB_granite", uvlen=2)
    # 둘레 땅 (흙 마당 + 잔디 띠)
    ring = star_ring(pp, margin)
    for i in range(n):
        j = (i + 1) % n
        a, b, c, d = pp[i], pp[j], ring[j], ring[i]
        G.faceup([(a[0], bank_top - 0.02, a[1]), (d[0], bank_top - 0.02, d[1]), (c[0], bank_top - 0.02, c[1]), (b[0], bank_top - 0.02, b[1])], "GB_earth",
               [(a[0] / 6, a[1] / 6), (d[0] / 6, d[1] / 6), (c[0] / 6, c[1] / 6), (b[0] / 6, b[1] / 6)])
        # 바깥 둘레 흙 옆면 (디오라마 창: 모형을 받침 위로 올려 물을 받침 윗면보다 높게 두니, 땅 고리 가장자리가 뜨지 않게)
        G.face2([(d[0], bank_top - 0.02, d[1]), (c[0], bank_top - 0.02, c[1]), (c[0], -1.0, c[1]), (d[0], -1.0, d[1])], "GB_earth",
                [(0, 0), (1, 0), (1, 0.2), (0, 0.2)])
    return pp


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

def bays(total, n, mid=1.12):
    """n칸을 total에 — 가운데 칸이 조금 넓음"""
    w = [1.0] * n
    w[n // 2] = mid
    if n % 2 == 0:
        w[n // 2 - 1] = mid
    k = total / sum(w)
    return centered([x * k for x in w])


def jeongak(name, W, D, nx, nz, col_h, base_h, brk, H, japsang, no_ridge=False, woldae=None, over=2.3, back="window"):
    """W·D = 처마 끝(OSM 윤곽) 너비·깊이, nx·nz = 정면·측면 칸 수, woldae = (너비, 깊이, 높이) 앞 월대"""
    P = Part(name)
    cw, cd = W - over * 2, D - over * 2
    xs = bays(cw, nx)
    zs = bays(cd, nz, 1.0)
    bw, bd = cw + 2.6, cd + 2.6
    P.box(bw, base_h, bd, "GB_granite", 0, 0, 0, 0, (bw / 1.6, base_h / 0.45))
    P.box(bw + 0.2, 0.14, bd + 0.2, "GB_stoneLight", 0, base_h - 0.1, 0)
    zf = bd / 2
    if woldae:
        ww, wd, wh = woldae
        P.box(ww, wh, wd, "GB_granite", 0, 0, zf + wd / 2, 0, (ww / 1.6, wh / 0.45))
        P.box(ww - 0.3, 0.04, wd - 0.3, "GB_paving", 0, wh, zf + wd / 2, 0, (ww / 4, wd / 4))
        steps(P, 0, 0, zf + wd, wh, 3.0, 1)
        for sx in (-1, 1):
            steps(P, sx * (ww / 2), 0, zf + wd / 2, wh, 2.0, 1, sx * math.pi / 2)
        if base_h > wh + 0.05:
            steps(P, 0, wh, zf, base_h - wh, 3.0, 1)
    else:
        steps(P, 0, 0, zf, base_h, 3.0, 1)
        for sx in (-1, 1):
            steps(P, sx * xs[-1] * 0.6, 0, zf, base_h, 2.0, 1)
    # 초석
    for x in xs:
        for z in (zs[0], zs[-1]):
            P.box(0.8, 0.14, 0.8, "GB_stoneLight", x, base_h, z)
    for z in zs[1:-1]:
        for x in (xs[0], xs[-1]):
            P.box(0.8, 0.14, 0.8, "GB_stoneLight", x, base_h, z)
    yb = base_h + 0.14
    top = hall(P, xs, zs, yb, col_h, 0.34, "door", back, "wall", brk)
    P.box(xs[-1] - xs[0] - 0.6, col_h, zs[-1] - zs[0] - 0.6, "GB_dark", 0, yb, 0)  # 안쪽 그늘
    wx, wz = xs[-1], zs[-1]
    ro = dict(A=wx + over, B=wz + over, L=wx * 0.72, H=H, type="hipgable", vg=0.55, lift=0.95, flare=0.9, t=0.55, rw=0.5, japsang=japsang, noRidge=no_ridge)
    roof(P, ro, (0, eave_y(ro, wz, top), 0))
    P.finish()


# 수정전 (OSM 27×13.5): 정면 10칸·측면 4칸 팔작 익공, 앞 넓은 월대
jeongak("Sujeongjeon", 27.0, 13.5, 10, 4, 3.9, 0.75, 0.55, 4.6, 5, woldae=(18.0, 7.5, 0.75), over=1.9)
# 사정전 (20.5×14): 5×3 팔작 다포
jeongak("Sajeongjeon", 20.5, 14.0, 5, 3, 4.4, 0.9, 1.0, 5.0, 7, over=2.2)
# 강녕전 (33×18): 11×5 무량각, 앞 월대
jeongak("Gangnyeongjeon", 33.0, 18.0, 11, 5, 4.2, 0.95, 0.7, 5.6, 5, no_ridge=True, woldae=(22.0, 8.0, 0.8), over=2.3)
# 교태전 (28×17): 9×4 무량각
jeongak("Gyotaejeon", 28.0, 17.0, 9, 4, 4.0, 0.85, 0.7, 5.3, 5, no_ridge=True, over=2.3)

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
    print(ob.name, len(ob.data.vertices), len(ob.data.polygons))
