"""걸어보기 내 아바타의 얼굴·손: 사람 바탕 몸(CC0, mhbase.py)에서 머리와 손을 떼어 자세를 맞추고, 피부 그림은 모두 여기서 셈해 칠함
(사진·스캔은 쓰지 않음. 바탕은 여러 사람의 평균 모양이라 특정 인물이 아님)."""
import numpy as np
from mhbase import *

EYE_Y, EYE_Z = 1.632, 0.082  # 거리 사람(people.py)의 눈 자리에 맞춤
TOP_H = {"male": 1.73, "female": 1.69}


def sm(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def vnoise(P, f, seed=0):
    """3차원 값 잡음 0..1"""
    q = P * f + seed * 17.3
    i = np.floor(q).astype(np.int64)
    u = q - i
    u = u * u * (3 - 2 * u)

    def h(a, b, c):
        n = (a * 73856093) ^ (b * 19349663) ^ (c * 83492791) ^ (seed * 2654435)
        n = (n ^ (n >> 13)) * 1274126177 & 0x7FFFFFFF
        return ((n ^ (n >> 16)) & 0xFFFF) / 65535.0

    r = 0
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                w = (u[..., 0] if dx else 1 - u[..., 0]) * (u[..., 1] if dy else 1 - u[..., 1]) * (u[..., 2] if dz else 1 - u[..., 2])
                r = r + w * h(i[..., 0] + dx, i[..., 1] + dy, i[..., 2] + dz)
    return r


def fbm(P, f, n=4, seed=0):
    r, a, t = 0, 0.5, 0
    for k in range(n):
        r = r + a * vnoise(P, f * 2.03**k, seed + k)
        t += a
        a *= 0.5
    return r / t


REF = {  # 머리통·귀·목의 바탕 (머리카락·모자·안경이 누구에게나 그대로 맞게 남녀마다 하나)
    "male": {"macrodetails/asian-male-young": 0.6, "macrodetails/caucasian-male-young": 0.4, "macrodetails/proportions/male-young-averagemuscle-averageweight-idealproportions": 0.5, "head/head-oval": 0.35, "head/head-scale-horiz-decr": 0.32, "neck/neck-scale-horiz-decr": 0.15, "ears/l-ear-scale-decr": 0.25, "ears/r-ear-scale-decr": 0.25, "ears/l-ear-wing-decr": 0.3, "ears/r-ear-wing-decr": 0.3},
    "female": {"macrodetails/asian-female-young": 0.6, "macrodetails/caucasian-female-young": 0.4, "macrodetails/proportions/female-young-averagemuscle-averageweight-idealproportions": 0.5, "head/head-oval": 0.4, "head/head-scale-horiz-decr": 0.42, "neck/neck-scale-horiz-decr": 0.2, "ears/l-ear-scale-decr": 0.3, "ears/r-ear-scale-decr": 0.3, "ears/l-ear-wing-decr": 0.3, "ears/r-ear-wing-decr": 0.3},
}


def bump(P, c, r, d):
    """작은 자리를 둥글게 밀기: 가운데 c, 반지름 r(세 축), 옮김 d (모두 m, 눈 높이 기준). 좌우 같이"""
    q = np.stack([np.abs(P[:, 0]), P[:, 1] - EYE_Y, P[:, 2]], 1)
    w = np.exp(-(((q - c) / r) ** 2).sum(1))[:, None]
    s = np.where(P[:, :1] < 0, -1.0, 1.0)
    return w * np.concatenate([s * d[0], np.full((len(P), 1), d[1]), np.full((len(P), 1), d[2])], 1)


class Human:
    """spec: faces.py의 한 사람 (없으면 머리통 바탕 그대로)"""

    def __init__(self, B, sex, spec=None):
        self.B, self.sex, self.spec = B, sex, spec or {}
        V = B.shape(REF[sex])
        body = sorted({a for f in B.groups["body"] for a in B.quads[f]})
        e = (B.joint(V, "l-eye") + B.joint(V, "r-eye")) / 2
        self.k = TOP_H[sex] / (V[body][V[body][:, 1] > e[1]][:, 1].max() - V[body][:, 1].min())
        self.e = e
        self.R = self.place(V)
        mix = dict(REF[sex])
        if spec:
            eth = spec["eth"]
            top = max(eth, key=eth.get)
            mix = {f"macrodetails/{a}-{sex}-young": w for a, w in eth.items()}
            mix[f"macrodetails/proportions/{sex}-young-averagemuscle-averageweight-idealproportions"] = spec["ideal"]
            mix.update(spec["mix"])
            mix[f"expression/units/{top}/mouth-corner-puller"] = spec.get("smile", 0.1)
        F = B.shape(mix)
        self.e = (B.joint(F, "l-eye") + B.joint(F, "r-eye")) / 2
        F = self.place(F)
        for c, r, d in self.spec.get("sculpt", ()):
            F = F + bump(F, np.array(c), np.array(r), np.array(d))
        self.photo = None
        if self.spec.get("photo"):  # 사진에 맞춘 얼굴 (photo.py)
            from photo import Photo

            self.photo = Photo(self.spec["photo"])
            F = self.photo.F + [0, EYE_Y, EYE_Z]
            self.F = F
        else:
            F = self.fit(F)
        # 얼굴 앞쪽만 그 사람 것, 머리통·귀·목은 바탕
        R = self.R
        y = R[:, 1] - EYE_Y
        self.m = (sm(-0.004, 0.030, R[:, 2]) * sm(0.030, -0.012, hairline(R)) * sm(-0.165, -0.118, y))[:, None]
        self.V = R + (F - R) * self.m
        ax = "asian"
        for n, t in (("blink", (f"expression/units/{ax}/eye-left-closure", f"expression/units/{ax}/eye-right-closure")),):
            m = dict(mix)
            for a in t:
                m[a] = m.get(a, 0) + 1.0
            G = self.place(B.shape(m))
            for c, r, d in self.spec.get("sculpt", ()):
                G = G + bump(F, np.array(c), np.array(r), np.array(d))
            setattr(self, n, (self.photo.blk if self.photo else self.fit(G) - F) * self.m)
        self.e = e
        self.J = lambda n: self.B.joint(self.V, n)
        self.eye = np.abs(self.J("l-eye"))
        q = sorted({a for f in B.groups["helper-l-eye"] for a in B.quads[f]})
        P = self.V[q]
        self.eye_c, self.eye_r = (P.min(0) + P.max(0)) / 2, (P.max(0) - P.min(0))[1] / 2
        self.eye_lr = [self.eye_c, self.eye_c * [-1, 1, 1]]
        if self.photo:
            self.eye_lr = [e[:3] + [0, EYE_Y, EYE_Z] for e in self.photo.eyes]
            self.eye_c, self.eye_r = self.eye_lr[0], self.photo.eyes[:, 3].mean()

    def lids(self):
        """눈꺼풀 가장자리 줄(앞에서 본 것, 눈 가운데에서 잰 mm): 위 (x, y), 아래 (x, y)"""
        q = np.unique(np.concatenate([self.B.quads[f] for f in self.f_isle]))
        X = self.V[q] - self.eye_c
        d = np.linalg.norm(X, axis=1) - self.eye_r
        k = (d > 0.0006) & (d < 0.0027) & (X[:, 2] > 0.006)
        X = X[k] * 1000
        a = np.arctan2(X[:, 1] + 0.6, X[:, 0])
        best = {}
        for i in np.argsort(X[:, 2]):
            best[int(np.floor(a[i] / 0.28))] = i
        P = X[sorted(best.values(), key=lambda i: a[i])]
        l, r = P[P[:, 0].argmin()], P[P[:, 0].argmax()]
        m = lambda x: l[1] + (r[1] - l[1]) * (x - l[0]) / (r[0] - l[0])
        U, D_ = P[P[:, 1] >= m(P[:, 0]) - 1e-6], P[P[:, 1] <= m(P[:, 0]) + 1e-6]
        out = []
        for Q in (U, D_):
            Q = Q[Q[:, 0].argsort()]
            c = np.polyfit(Q[:, 0], Q[:, 1], min(4, len(Q) - 1), w=np.where((Q[:, 0] == l[0]) | (Q[:, 0] == r[0]), 4, 1))
            out.append(lambda x, c=c: np.polyval(c, np.clip(x, l[0], r[0])))
        return out[0], out[1], l[:2], r[:2]

    def fit(self, F):
        """코 아래 길이·광대 아래 너비 비율 (작은 얼굴, 갸름한 턱)"""
        lo, wd = self.spec.get("low", 1), self.spec.get("wide", 1)
        y = F[:, 1] - EYE_Y
        a = -0.038  # 코밑 언저리부터
        t = np.minimum(y - a, 0)
        k = 0.012
        t = np.where(y < a, -(np.sqrt(t * t + k * k) - k), 0)  # 부드럽게 꺾임
        F = F.copy()
        F[:, 1] += t * (lo - 1)
        F[:, 0] *= 1 + (wd - 1) * sm(0.02, -0.055, y)
        return F

    def place(self, V):
        return (V - self.e) * self.k + [0, EYE_Y, EYE_Z]

    # ── 머리·목
    def head(self):
        B, V = self.B, self.V
        F = [f for f in B.groups["body"]]
        c = np.array([V[B.quads[f]].mean(0) for f in F])
        uc = np.array([B.UV[B.quv[f]].mean(0) for f in F])
        # 머리 조각 + 귓속 (그림의 오른쪽 큰 조각), 입안은 뺌 / 목은 옷깃 아래까지
        isle = (uc[:, 0] > 0.64) & (uc[:, 1] > 0.14) & (uc[:, 1] < 0.83) & (np.abs(c[:, 0]) < 0.13) & (c[:, 1] > 1.3)
        ear = (uc[:, 0] < 0.16) & (uc[:, 1] > 0.53) & (uc[:, 1] < 0.65)
        neck = (c[:, 1] > EYE_Y - 0.245) & ~isle & ~ear & (uc[:, 1] > 0.8) & (uc[:, 0] < 0.6) & (np.hypot(c[:, 0], c[:, 2] + 0.02) < 0.125)
        self.f_isle = [f for f, a in zip(F, isle) if a]
        self.f_ear = [f for f, a in zip(F, ear) if a]
        self.f_neck = [f for f, a in zip(F, neck) if a]
        return self.f_isle + self.f_ear + self.f_neck

    def hand(self):
        """왼손(x>0) 면: 손목 조금 위부터"""
        B, V = self.B, self.V
        w, el = self.J("l-hand"), self.J("l-elbow")
        ax = (w - el) / np.linalg.norm(w - el)
        return [f for f in B.groups["body"] if V[B.quads[f]].mean(0)[0] > 0 and (V[B.quads[f]].mean(0) - w) @ ax > -0.035]


# ── 그림 자리: 머리 조각은 왼쪽(0~0.72, 얼굴 앞쪽을 넓게), 손·목·귓속은 오른쪽
def widen(t, c, k, w):
    """0~1을 0~1로, c 둘레(너비 w)를 k배 촘촘하게"""
    F = lambda x: x + (k - 1) * w * 0.8862 * _erf((x - c) / w)
    return (F(t) - F(0.0)) / (F(1.0) - F(0.0))


def _erf(x):
    x = np.asarray(x, float)
    t = 1 / (1 + 0.47047 * np.abs(x))
    return np.sign(x) * (1 - (0.3480242 * t - 0.0958798 * t**2 + 0.7478556 * t**3) * np.exp(-x * x))


SPLIT = 0.72
FACE_UV = (0.66, 0.50)  # 머리 조각 안에서 얼굴 가운데 (그림에서 얼굴은 옆으로 누워 있음)


def remap(kind, uv):
    u, v = uv[..., 0], uv[..., 1]
    R = lambda a: SPLIT + 0.008 + a * (1 - SPLIT - 0.011)
    if kind == "isle":
        a, b = np.clip((u - 0.636) / 0.362, 0, 1), np.clip((v - 0.145) / 0.677, 0, 1)
        return np.stack([widen(a, FACE_UV[0], 1.7, 0.20) * (SPLIT - 0.006) + 0.003, widen(b, FACE_UV[1], 2.6, 0.13) * 0.99 + 0.005], -1)
    if kind == "ear":  # 귓속: 두 귀 나란히
        return np.stack([R((u - 0.008) / 0.146 * 0.48), (v - 0.545) / 0.092 * 0.12 + 0.87], -1)
    if kind == "teeth":  # 웃을 때 보이는 이 (귓속 옆)
        return np.stack([R(0.52 + 0.48 * u), 0.935 + 0.055 * v], -1)
    if kind in ("eyeL", "eyeR"):  # 눈 사진 조각
        return np.stack([R((0.52 if kind == "eyeL" else 0.765) + 0.235 * u), 0.875 + 0.055 * v], -1)
    if kind == "neck":
        return np.stack([R((u - 0.2) / 0.36), (v - 0.82) / 0.16 * 0.24 + 0.61], -1)
    if kind == "hand":
        return np.stack([R((u - 0.562) / 0.206), (v - 0.008) / 0.196 * 0.58 + 0.01], -1)


def limit(V, quads):
    """매끈한 곡면(캣멀-클라크 한계면) 위로 옮긴 자리와 법선"""
    import bpy

    idx = sorted({a for q in quads for a in q})
    m = {a: i for i, a in enumerate(idx)}
    me = bpy.data.meshes.new("h")
    me.from_pydata(V[idx].tolist(), [], [[m[a] for a in q] for q in quads])
    ob = bpy.data.objects.new("h", me)
    bpy.context.scene.collection.objects.link(ob)
    s = ob.modifiers.new("s", "SUBSURF")
    s.levels = s.render_levels = 2
    s.boundary_smooth = "PRESERVE_CORNERS"
    ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    n = len(idx)
    co = np.empty(len(ev.vertices) * 3)
    ev.vertices.foreach_get("co", co)
    no = np.empty(len(ev.vertices) * 3)
    ev.vertex_normals.foreach_get("vector", no)
    P, N = co.reshape(-1, 3)[:n].copy(), no.reshape(-1, 3)[:n].copy()
    bpy.data.objects.remove(ob)
    bpy.data.meshes.remove(me)
    out, nor = V.copy(), np.zeros_like(V)
    out[idx], nor[idx] = P, N
    return out, nor


def ao(P, N, quads, V, dist=0.09, rays=72):
    from mathutils import Vector
    from mathutils.bvhtree import BVHTree

    t = BVHTree.FromPolygons([Vector(a) for a in V], [list(map(int, q)) for q in quads])
    g = np.arange(rays) + 0.5
    z = np.sqrt(1 - g / rays)
    a = g * 2.399963
    D = np.stack([np.sqrt(1 - z * z) * np.cos(a), np.sqrt(1 - z * z) * np.sin(a), z], -1)
    out = np.ones(len(P))
    for i, (p, n) in enumerate(zip(P, N)):
        if n @ n < 0.5:
            continue
        up = np.array([0, 1, 0]) if abs(n[1]) < 0.9 else np.array([1, 0, 0])
        x = np.cross(up, n)
        x /= np.linalg.norm(x)
        y = np.cross(n, x)
        R = D[:, :1] * x + D[:, 1:2] * y + D[:, 2:] * n
        o = Vector(p + n * 0.0012)
        s = 0.0
        for d in R:
            h = t.ray_cast(o, Vector(d), dist)[3]
            if h is not None:
                s += 1 - (h / dist) ** 0.6
        out[i] = 1 - s / rays
    return out


def raster(tris, uv, attrs, size):
    """삼각형마다 그림 칸에 자리·법선 등을 채움 → (size, size, 값), 채운 칸"""
    k = attrs.shape[-1]
    img = np.zeros((size, size, k), np.float32)
    hit = np.zeros((size, size), bool)
    P = np.stack([uv[..., 0] * size - 0.5, (1 - uv[..., 1]) * size - 0.5], -1)
    for t in range(len(tris)):
        a, b, c = P[t]
        x0, y0 = np.maximum(0, np.floor(P[t].min(0)).astype(int) - 1)
        x1, y1 = np.minimum(size - 1, np.ceil(P[t].max(0)).astype(int) + 1)
        if x1 < x0 or y1 < y0:
            continue
        X, Y = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1))
        d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
        if abs(d) < 1e-9:
            continue
        w1 = ((X - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (Y - a[1])) / d
        w2 = ((b[0] - a[0]) * (Y - a[1]) - (X - a[0]) * (b[1] - a[1])) / d
        w0 = 1 - w1 - w2
        e = -0.02 - 0.7 / max(2.0, np.sqrt(abs(d)))
        m = (w0 >= e) & (w1 >= e) & (w2 >= e)
        inside = (w0 >= 0) & (w1 >= 0) & (w2 >= 0)
        m &= inside | ~hit[y0 : y1 + 1, x0 : x1 + 1]
        v = w0[..., None] * attrs[t, 0] + w1[..., None] * attrs[t, 1] + w2[..., None] * attrs[t, 2]
        img[y0 : y1 + 1, x0 : x1 + 1][m] = v[m]
        hit[y0 : y1 + 1, x0 : x1 + 1] |= m
    return img, hit


def bleed(img, hit, n=6):
    """빈 칸을 이웃 색으로 번져 채움 (작게 줄였을 때 테두리가 새지 않게)"""
    for _ in range(n):
        s, c = np.zeros_like(img), np.zeros(hit.shape)
        for dy, dx in ((0, 1), (1, 0), (0, -1), (-1, 0)):
            h = np.roll(hit, (dy, dx), (0, 1))
            s += np.roll(img, (dy, dx), (0, 1)) * h[..., None]
            c += h
        m = ~hit & (c > 0)
        img[m] = s[m] / c[m][:, None]
        hit = hit | m
    return img


def lin(h):
    c = np.array([int(h[i : i + 2], 16) / 255 for i in (1, 3, 5)])
    return np.where(c < 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def srgb(c):
    c = np.clip(c, 0, 1)
    return np.where(c < 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055)


def brow_line(h):
    """눈썹 가운데 줄 [눈에서 바깥 mm, 높이 mm]과 너비 mm"""
    male, b = h.sex == "male", {**dict(arch=1.0, tilt=1.0, w=1.0, len=1.0, d=1.0, y=0.0), **h.spec.get("brow", {})}
    x = np.array([-15.0, -9.0, 0.0, 9.5, 18.5, 26.5])
    u = (x + 15.0) / 41.5
    y = (15.0 if male else 16.2) + b["y"] + b["tilt"] * 2.2 * u + b["arch"] * 2.1 * np.sin(np.pi * np.clip(u * 0.92, 0, 1) ** 1.35) - 2.4 * np.maximum(u - 0.72, 0) / 0.28
    W = (np.array([4.0, 5.6, 5.5, 4.7, 3.2, 0.9]) if male else np.array([3.4, 4.9, 4.8, 4.0, 2.6, 0.8])) * b["w"]
    x = -15.0 + (x + 15.0) * b["len"]
    return np.stack([x, y], 1), W, b["d"]


def brow_decal(h, rng, size=2560, span=0.16):
    """앞에서 본 눈썹 털 그림 (x, y 16cm)"""
    from PIL import Image, ImageDraw, ImageFilter

    s = 2
    im = Image.new("L", (size * s, size * s), 0)
    d = ImageDraw.Draw(im)
    ex, male = h.eye[0], h.sex == "male"
    px = lambda x, y: ((x / span + 0.5) * size * s, (0.5 - (y - EYE_Y) / span) * size * s)
    K, W, D0 = brow_line(h)
    t0 = np.linspace(0, 1, len(K))
    lineat = lambda t: np.array([np.interp(t, t0, K[:, 0]), np.interp(t, t0, K[:, 1])])
    n = int((1050 if male else 900) * min(1.15, 0.50 + 0.5 * D0))
    for side in (-1, 1):
        for i in range(n):
            t = rng.random() ** 0.95
            c, c2 = lineat(max(0, t - 0.03)), lineat(min(1, t + 0.03))
            tan = (c2 - c) / (np.linalg.norm(c2 - c) + 1e-9)
            c = (c + c2) / 2
            nor = np.array([-tan[1], tan[0]])
            w = np.interp(t, t0, W)
            o = np.clip(rng.normal(-0.04, 0.42), -0.95, 0.95)  # 아래 가장자리가 더 또렷
            p = c + nor * w * 0.5 * o
            # 앞머리는 위로, 가운데부터는 눈썹을 따라 눕고, 위쪽 털은 아래로 모임
            up = 1.15 * np.exp(-t * 5.5) + 0.30 * (1 - t) - 0.55 * max(0, o) * sm(0.15, 0.5, t) + 0.30 * max(0, -o)
            ang = np.arctan2(tan[1], tan[0]) + up + rng.normal(0, 0.10)
            L = rng.uniform(4.2, 7.2) * (0.72 if t > 0.8 else 1) * (0.75 if t < 0.10 else 1) * (1 if male else 0.86)
            p = p - np.array([np.cos(ang), np.sin(ang)]) * L * 0.4
            pts = []
            for k in range(7):
                pts.append(px(side * (ex + p[0] / 1000), EYE_Y + p[1] / 1000))
                p = p + np.array([np.cos(ang), np.sin(ang)]) * L / 6
                ang -= up * 0.10
            g = int(min(255, rng.uniform(120, 245) * min(1, 0.34 + t * 3.6) * min(1.1, 0.30 + 0.65 * D0)))
            d.line(pts[:5], fill=g, width=4 if male and rng.random() < 0.5 else 3)
            d.line(pts[4:], fill=int(g * 0.62), width=2)
    im = im.resize((size, size), Image.LANCZOS)
    a = np.asarray(im, np.float32) / 255
    soft = np.asarray(im.filter(ImageFilter.GaussianBlur(9)), np.float32) / 255
    return np.clip(a * 0.90 + soft * (0.40 if male else 0.62) * D0, 0, 1)


def sample(img, x, y, span=0.16):
    n = img.shape[0]
    u, v = (x / span + 0.5) * n - 0.5, (0.5 - (y - EYE_Y) / span) * n - 0.5
    i, j = np.floor(u).astype(int), np.floor(v).astype(int)
    ok = (i >= 0) & (j >= 0) & (i < n - 1) & (j < n - 1)
    i, j = np.clip(i, 0, n - 2), np.clip(j, 0, n - 2)
    fu, fv = u - i, v - j
    r = (img[j, i] * (1 - fu) + img[j, i + 1] * fu) * (1 - fv) + (img[j + 1, i] * (1 - fu) + img[j + 1, i + 1] * fu) * fv
    return np.where(ok, r, 0)


def hairline(P):
    """머리털이 시작되는 높이(눈에서 m)보다 얼마나 위인가"""
    th = np.degrees(np.arctan2(np.abs(P[..., 0]), P[..., 2] + 0.022))
    y = np.interp(th, [0, 18, 32, 44, 54, 64, 73, 82, 92, 104, 118, 135, 180], [0.061, 0.0605, 0.055, 0.041, 0.020, -0.008, -0.026, -0.010, 0.009, -0.024, -0.055, -0.071, -0.078])
    return P[..., 1] - EYE_Y - y


def paint(h, P, N, A, Lm, Ym, Em, hand, rng):
    """칸마다 자리 P, 법선 N, 그늘 A, 입술·눈꺼풀·귀 자리 → (색 선형 rgb), (요철, 털, 매끈함)"""
    S = dict(skin=(0.24, 0.22), lip=(1.0, 0.25, 0.4, 0.4), beard=0.0, blush=0.0, liner=0.35, wing=0.0, shadow=0.0, aegyo=0.4, crease=0.0, freckle=0.0, mole=())
    S.update(h.spec)
    male = h.sex == "male"
    dark = sm(0.6, 1.5, S["skin"][0])
    ex = h.eye[0]
    x, y, z = np.abs(P[..., 0]), P[..., 1] - EYE_Y, P[..., 2]
    face = ~hand
    front = sm(0.0, 0.03, z) * face
    g = lambda cx, cy, rx, ry: np.exp(-(((x - cx) / rx) ** 2) - ((y - cy) / ry) ** 2) * front
    nose = h.nose - [0, EYE_Y, 0]
    mouth = h.mouth - [0, EYE_Y, 0]
    n1, n2, n3, n4 = fbm(P, 45, 4, 1) - 0.5, fbm(P, 190, 3, 5) - 0.5, vnoise(P, 760, 9) - 0.5, fbm(P * [1, 0.7, 1], 95, 3, 17) - 0.5
    # 멜라닌(갈색)·헤모글로빈(붉은색): 이마는 노르스름, 볼·코끝·귀·턱 끝은 발그레, 턱선은 차분
    m0, h0 = S["skin"]
    q = 0.4 + 0.6 * min(1.6, m0 / 0.3 if m0 < 0.5 else 1.6)
    mel = m0 + q * (0.045 * n1 + 0.050 * n2 + 0.030 * n3 + 0.05 * n4)
    hem = h0 + 0.10 * n1 + 0.11 * n2 + 0.05 * n3
    hem = hem + 0.15 * g(ex * 1.45, nose[1] + 0.001, 0.021, 0.017) + 0.14 * g(0, nose[1] + 0.001, 0.011, 0.009) + 0.16 * g(0.014, nose[1] - 0.003, 0.006, 0.007) + 0.08 * g(0, mouth[1] - 0.030, 0.017, 0.010) - 0.05 * g(0, 0.045, 0.045, 0.02)
    hem = hem + S["blush"] * (0.62 * g(ex * 1.52, nose[1] + 0.006, 0.019, 0.013) + 0.16 * g(0, nose[1] + 0.002, 0.012, 0.008))
    hem = hem + 0.10 * Em * sm(0.95, 0.5, A) + 0.06 * Em
    mel = mel + 0.05 * (q * 0.5 + dark) * (sm(0.03, 0.06, y) * front + sm(-0.075, -0.11, y) * face) + 0.05 * sm(0.8, 0.4, A)
    # 윤곽: 광대 아래·콧등 옆은 살짝 짙게
    mel = mel + 0.045 * g(ex * 1.75, mouth[1] + 0.012, 0.012, 0.018) + 0.03 * (g(0.0125, -0.014, 0.0035, 0.018))
    # ── 눈가: 눈꺼풀 가장자리 줄에서 잰 거리 (mm)
    up, lo, ci, co = h.lids()
    X, Y = (x - h.eye_c[0]) * 1000, y * 1000
    yu, yl = up(X), lo(X)
    inx = sm(ci[0] - 1.5, ci[0] + 2.5, X) * sm(co[0] + 2.5, co[0] - 1.5, X)
    near = front * sm(0.05, 0.065, z)
    du, dl = Y - yu, yl - Y
    lashu = np.exp(-(np.maximum(np.abs(du - 0.15), 0) / 0.75) ** 2) * inx
    lashl = np.exp(-((dl - 0.2) / 0.55) ** 2) * inx * sm(-6, 6, X)
    t = np.clip((X - ci[0]) / (co[0] - ci[0]), 0, 1)
    liner = lashu * (0.35 + 0.65 * sm(0.15, 0.75, t)) * S["liner"] + 0.45 * lashl * S["liner"]
    if S["wing"]:  # 눈꼬리를 살짝 뺌
        w = np.array([4.2, 1.7]) * S["wing"]
        q0 = np.stack([X - co[0] + 1.2, Y - co[1] - 0.5], -1)
        k = np.clip((q0 @ w) / (w @ w), 0, 1)
        liner = np.maximum(liner, 0.85 * S["liner"] * sm(1.0, 0.35, np.linalg.norm(q0 - k[..., None] * w, axis=-1) / (0.95 * (1 - 0.75 * k))))
    # 쌍꺼풀 줄과 그 아래 음영
    ch = S["crease"]
    if ch:
        hh = ch * (0.45 + 0.75 * sm(0.0, 0.45, t) - 0.10 * sm(0.7, 1.0, t))
        cr = np.exp(-(((du - hh) / 0.42) ** 2)) * inx * (0.55 + 0.45 * sm(0.0, 0.3, t))
        mel, hem = mel + 0.30 * cr, hem + 0.28 * cr
    sh = S["shadow"] * np.exp(-((np.maximum(du, 0) / 5.5) ** 2)) * sm(-0.5, 0.5, du) * inx * (0.55 + 0.45 * t)
    mel, hem = mel + 0.24 * sh, hem + 0.34 * sh
    mel, hem = mel + 0.06 * Ym, hem + 0.10 * Ym
    # 애교살: 아래 속눈썹 밑 볼록한 띠는 밝게, 그 아래는 옅은 그늘
    ag = S["aegyo"]
    band, under = np.exp(-(((dl - 3.0) / 1.7) ** 2)) * inx, np.exp(-(((dl - 6.4) / 1.5) ** 2)) * inx
    mel, hem = mel - 0.055 * ag * band + 0.055 * ag * under, hem - 0.05 * ag * band + 0.09 * ag * under
    bag = np.exp(-(((dl - 7) / 5) ** 2)) * sm(ci[0] - 3, ci[0] + 6, X) * sm(co[0] + 4, co[0] - 6, X) * near
    mel, hem = mel + 0.05 * bag * (1 + dark), hem + 0.07 * bag
    # 주근깨·점
    if S["freckle"]:
        fr = sm(0.72, 0.92, vnoise(P, 430, 31)) + 0.7 * sm(0.80, 0.95, vnoise(P, 640, 33))
        mel = mel + 0.42 * S["freckle"] * fr * (g(ex * 1.15, nose[1] + 0.008, 0.026, 0.014) + 0.8 * g(0, nose[1] + 0.012, 0.014, 0.012) + 0.15 * g(0, 0.04, 0.05, 0.03))
    for mx, my in S["mole"]:
        d = np.hypot(P[..., 0] * 1000 - mx, Y - my)
        mel = mel + 1.1 * sm(0.95, 0.55, d) * front
    if hand.any():
        kn = h.knuck(P)  # 손마디
        hem = hem + hand * 0.30 * kn
        mel = mel + hand * (0.06 + 0.12 * kn) * (1 + dark)
        back = hand * dark * (1 - h.back)
        mel = mel * (1 - 0.55 * back)  # 손바닥은 밝음
    # 수염: 면도 자국(푸르스름)부터 짧은 수염까지
    B_, beard, stub = S["beard"], 0, 0
    if B_:
        lip = np.clip(1.5 * g(0.0, mouth[1] + 0.0135, 0.027, 0.0055) * sm(0.002, 0.006, x + 0.003), 0, 1)
        side = 0.75 * sm(-0.016, -0.050, y - 0.55 * (x - 0.05)) * sm(0.030, 0.062, x)  # 구레나룻에서 턱으로 이어지는 선
        jaw = np.clip(sm(-0.050, -0.066, y + 0.0 * x) * sm(0.050, 0.030, x) * sm(0.012, 0.022, np.hypot(x * 0.55, y - mouth[1])) + side * sm(0.095, 0.080, x), 0, 1) * sm(-0.030, 0.010, z) * sm(-0.132, -0.104, y - 0.35 * (z - 0.06))
        soul = g(0, mouth[1] - 0.0145, 0.007, 0.005)
        beard = face * np.clip(np.maximum(np.maximum(lip, jaw), soul), 0, 1) * (1 - Lm)
        dens = np.clip(0.55 + 0.9 * (fbm(P, 130, 3, 71) - 0.4), 0.2, 1)
        mel = mel + beard * 0.10 * min(1, B_)
        stub = beard * dens * sm(0.80 - 0.28 * min(1.6, B_), 0.98 - 0.20 * min(1.6, B_), np.maximum(vnoise(P * [1, 0.62, 1], 1500, 77), vnoise(P * [1, 0.62, 1], 1750, 78)))
    # 입술: 가장자리는 부드럽게, 안쪽으로 갈수록 짙은 물들임, 세로 결
    lr, lb, tint, lg = S["lip"]
    crease = 0.5 + 0.5 * np.sin(P[..., 0] * 5200 + 9 * vnoise(P, 260, 3) + 3 * np.sin(P[..., 0] * 900))
    L = sm(0.30, 0.85, Lm)
    deep = sm(0.92, 0.45, A)
    hem = hem * (1 - L) + L * (lr * (0.80 + 0.55 * tint * deep) + 0.20 * n1 - 0.13 * crease)
    mel = mel * (1 - L) + L * (lb + 0.10 * tint * deep + 0.05 * n2)
    hem = hem + 0.05 * front * np.exp(-(((Lm - 0.22) / 0.16) ** 2))  # 입술 테두리의 옅은 붉은 기
    base = np.array([0.83, 0.725, 0.605])
    M, H = np.array([0.80, 1.20, 1.52]), np.array([0.13, 0.78, 0.62])
    # 짙은 피부는 갈색 색소가 붉은빛도 막아 덜 붉음
    M = M + dark * np.array([0.17, 0.02, -0.10])
    H = H * (1 - 0.35 * dark)
    col = base * np.exp(-mel[..., None] * M - hem[..., None] * H)
    if B_:
        ink = np.array([0.045, 0.036, 0.032])
        a = np.clip((0.10 * min(1, B_) * beard + 0.62 * min(1.3, B_) * stub), 0, 0.9)[..., None]
        col = col * (1 - a) + ink * a
    # 손톱
    if hand.any():
        nl = h.nail(P, N) * hand
        nc = np.array([0.68, 0.42, 0.36]) * (1 - 0.35 * dark)
        col = col * (1 - nl[..., None]) + nl[..., None] * nc
    # 깊은 곳(콧구멍·귓속·입술 사이)은 살빛 그늘로
    a = np.clip(A, 0, 1)
    deepc = np.array([0.40, 0.19, 0.15])
    col = col * (deepc + (1 - deepc) * sm(0.12, 0.70, a)[..., None])
    # 아이라인·속눈썹 뿌리
    k = np.clip(liner * near, 0, 0.94)[..., None]
    col = col * (1 - k) + np.array([0.020, 0.013, 0.011]) * k
    # 털: 눈썹 + 머리 밑
    hl = hairline(P) + 0.010 * (fbm(P * [1.6, 0.5, 1.6], 420, 3, 40) - 0.5) + 0.006 * (vnoise(P, 160, 21) - 0.5)
    brow = sample(h.decal, P[..., 0], P[..., 1]) * (z > 0.03)
    hair = np.clip(sm(-0.003, 0.010, hl) * 0.95 * (1 - Em), 0, 1)
    fuzz = 0.20 * sm(-0.016, 0.0, hl) * sm(0.55, 0.8, vnoise(P * [1, 0.25, 1], 1100, 61)) * (1 - Em)
    hair = face * np.clip(np.maximum(hair, fuzz) + brow * 0.90, 0, 1)
    # 요철: 모공 + 잔주름 + 입술 주름
    pore = vnoise(P, 1250, 13) * 0.55 + vnoise(P, 2300, 14) * 0.45
    zone = 0.45 + 0.75 * (g(0, nose[1] + 0.004, 0.02, 0.016) + g(ex * 1.2, nose[1] + 0.004, 0.02, 0.014)) * (1.0 if male else 0.6)
    ht = 0.5 + 0.26 * (pore - 0.5) * zone * (1 - L) + 0.05 * n2
    ht = ht + L * (0.20 * (crease - 0.5)) + 0.22 * brow + 0.16 * stub + 0.20 * ag * band * near - 0.10 * (0 if not ch else cr)
    if hand.any():
        ht = ht + hand * 0.35 * (vnoise(P * [1, 1.0, 1], 700, 15) - 0.5)
    tz = g(0, 0.045, 0.035, 0.03) + 1.1 * g(0, nose[1] + 0.012, 0.008, 0.026) + 0.6 * g(ex * 1.35, -0.013, 0.016, 0.010) + 0.6 * g(0, mouth[1] - 0.03, 0.013, 0.009) + 0.4 * g(0, mouth[1] + 0.010, 0.006, 0.005)
    gloss = np.clip(0.34 + (0.26 if male else 0.32) * tz + L * (0.10 + 0.5 * lg) + 0.08 * n2 + 0.10 * dark, 0, 1)
    return np.clip(col, 0, 1), np.stack([np.clip(ht, 0, 1), hair, gloss], -1)
