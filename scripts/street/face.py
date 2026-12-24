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


LOOK = {
    "male": {"macrodetails/proportions/male-young-averagemuscle-averageweight-idealproportions": 0.4, "head/head-oval": 0.25, "chin/chin-width-decr": 0.12, "nose/nose-width2-decr": 0.25, "nose/nose-point-width-decr": 0.15, "nose/nose-scale-depth-incr": 0.12,
             "mouth/mouth-scale-horiz-incr": 0.12, "mouth/mouth-scale-vert-decr": 0.22, "eyes/l-eye-scale-incr": 0.12, "eyes/r-eye-scale-incr": 0.12, "neck/neck-scale-horiz-decr": 0.15,
             "expression/units/asian/mouth-corner-puller": 0.12, "expression/units/asian/mouth-compression": 0.2},
    "female": {"macrodetails/proportions/female-young-averagemuscle-averageweight-idealproportions": 0.4, "head/head-oval": 0.3, "eyes/l-eye-scale-incr": 0.22, "eyes/r-eye-scale-incr": 0.22, "nose/nose-width2-decr": 0.25, "nose/nose-point-width-decr": 0.2,
               "chin/chin-width-decr": 0.15, "mouth/mouth-scale-vert-decr": 0.12, "mouth/mouth-scale-horiz-incr": 0.1, "expression/units/asian/mouth-corner-puller": 0.16, "expression/units/asian/mouth-compression": 0.12},
}


class Human:
    def __init__(self, B, sex):
        self.B, self.sex = B, sex
        mix = {f"macrodetails/asian-{sex}-young": 1.0, **LOOK[sex]}
        V = B.shape(mix)
        body = sorted({a for f in B.groups["body"] for a in B.quads[f]})
        e = (B.joint(V, "l-eye") + B.joint(V, "r-eye")) / 2
        neck = V[body]
        crown = neck[neck[:, 1] > e[1]][:, 1].max()
        ground = V[body][:, 1].min()
        self.k = TOP_H[sex] / (crown - ground)
        self.e = e
        self.V = self.place(V)
        for n, t in (("blink", ("expression/units/asian/eye-left-closure", "expression/units/asian/eye-right-closure")), ("smile", ("expression/units/asian/mouth-corner-puller",))):
            m = dict(mix)
            for a in t:
                m[a] = m.get(a, 0) + 1.0
            setattr(self, n, self.place(B.shape(m)) - self.V)
        self.J = lambda n: self.B.joint(self.V, n)
        self.eye = np.abs(self.J("l-eye"))
        q = sorted({a for f in B.groups["helper-l-eye"] for a in B.quads[f]})
        P = self.V[q]
        self.eye_c, self.eye_r = (P.min(0) + P.max(0)) / 2, (P.max(0) - P.min(0))[1] / 2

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


# ── 그림 자리: 머리 조각은 왼쪽(0~0.53), 손·목·귓속은 오른쪽
def remap(kind, uv):
    u, v = uv[..., 0], uv[..., 1]
    if kind == "isle":
        return np.stack([(u - 0.636) / 0.362 * 0.53 + 0.003, (v - 0.145) / 0.677 * 0.99 + 0.005], -1)
    if kind == "ear":  # 귓속: 두 귀 나란히
        return np.stack([(u - 0.008) / 0.146 * 0.2 + 0.545, (v - 0.545) / 0.092 * 0.13 + 0.86], -1)
    if kind == "neck":
        return np.stack([(u - 0.2) / 0.36 * 0.44 + 0.545, (v - 0.82) / 0.16 * 0.22 + 0.62], -1)
    if kind == "hand":
        return np.stack([(u - 0.562) / 0.206 * 0.44 + 0.545, (v - 0.008) / 0.196 * 0.58 + 0.01], -1)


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


def brow_decal(h, rng, size=2048, span=0.16):
    """앞에서 본 그림 (x, y 16cm): 눈썹 털 / 점·잔털"""
    from PIL import Image, ImageDraw

    s = 2
    im = Image.new("L", (size * s, size * s), 0)
    d = ImageDraw.Draw(im)
    ex, male = h.eye[0], h.sex == "male"
    px = lambda x, y: ((x / span + 0.5) * size * s, (0.5 - (y - EYE_Y) / span) * size * s)
    # 눈썹 가운데 줄 (눈에서 잰 mm)
    K = np.array([[-15.5, 13.2], [-8, 15.0], [2, 16.5], [11, 16.9], [18, 15.4], [24.5, 11.8]]) if male else np.array([[-14.5, 14.2], [-7, 15.6], [2, 16.8], [10, 17.0], [17, 15.4], [24, 11.8]])
    W = np.array([4.0, 5.2, 5.0, 4.2, 3.0, 1.2]) if male else np.array([3.0, 4.0, 3.8, 3.2, 2.3, 0.9])
    t0 = np.linspace(0, 1, len(K))
    for side in (-1, 1):
        for i in range(1150 if male else 900):
            t = rng.random() ** 0.9
            c = np.array([np.interp(t, t0, K[:, 0]), np.interp(t, t0, K[:, 1])])
            t2 = min(1, t + 0.02)
            tan = np.array([np.interp(t2, t0, K[:, 0]), np.interp(t2, t0, K[:, 1])]) - np.array([np.interp(t2 - 0.03, t0, K[:, 0]), np.interp(t2 - 0.03, t0, K[:, 1])])
            tan /= np.linalg.norm(tan) + 1e-9
            w = np.interp(t, t0, W)
            o = np.clip(rng.normal(0, 0.44), -1, 1)
            p = c + np.array([-tan[1], tan[0]]) * w * o
            up = (1.25 - 1.2 * t) * (1 if o < 0.2 else 0.5) - max(0, o) * 0.6
            a = np.arctan2(tan[1], tan[0]) + up * 0.8 + rng.normal(0, 0.13)
            L = rng.uniform(4.2, 7.0) * (0.8 if t > 0.75 else 1) * (0.7 if t < 0.08 else 1)
            pts = []
            for k in range(6):
                pts.append(px(side * (ex + p[0] / 1000), EYE_Y + p[1] / 1000))
                p = p + np.array([np.cos(a), np.sin(a)]) * L / 5
                a -= up * 0.16
            g = int(rng.uniform(135, 235) * min(1, 0.35 + t * 5))
            d.line(pts[:4], fill=g, width=3 if male else 2)
            d.line(pts[3:], fill=int(g * 0.65), width=2)
    # 살짝 받쳐 주는 밑색
    im = im.resize((size, size), Image.LANCZOS)
    from PIL import ImageFilter

    a = np.asarray(im, np.float32) / 255
    soft = np.asarray(im.filter(ImageFilter.GaussianBlur(7)), np.float32) / 255
    return np.clip(a * 1.0 + soft * 0.75, 0, 1)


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
    y = np.interp(th, [0, 18, 32, 44, 54, 64, 73, 82, 92, 104, 118, 135, 180], [0.061, 0.0605, 0.055, 0.041, 0.020, -0.008, -0.026, -0.010, 0.012, -0.012, -0.042, -0.062, -0.076])
    return P[..., 1] - EYE_Y - y


def paint(h, P, N, A, Lm, Ym, Em, hand, rng):
    """칸마다 자리 P, 법선 N, 그늘 A, 입술·눈꺼풀·귀 자리 → (색 선형 rgb), (요철, 털, 매끈함)"""
    male = h.sex == "male"
    ex = h.eye[0]
    x, y, z = np.abs(P[..., 0]), P[..., 1] - EYE_Y, P[..., 2]
    face = ~hand
    g = lambda cx, cy, rx, ry: np.exp(-(((x - cx) / rx) ** 2) - ((y - cy) / ry) ** 2) * sm(0.0, 0.03, z)
    nose = h.nose - [0, EYE_Y, 0]
    mouth = h.mouth - [0, EYE_Y, 0]
    n1, n2, n3 = fbm(P, 55, 4, 1) - 0.5, fbm(P, 210, 3, 5) - 0.5, vnoise(P, 900, 9) - 0.5
    # 멜라닌(갈색)·헤모글로빈(붉은색) 양
    mel = 0.31 + 0.10 * n1 + 0.10 * n2 + 0.05 * n3
    hem = 0.27 + 0.14 * n1 + 0.12 * n2
    hem = hem + face * (0.26 * g(ex * 1.42, nose[1] - 0.004, 0.021, 0.018) + 0.24 * g(0, nose[1] + 0.001, 0.012, 0.010) + 0.24 * g(0.015, nose[1] - 0.002, 0.007, 0.008) + 0.16 * g(0, mouth[1] - 0.03, 0.02, 0.012) + 0.12 * g(0, 0.05, 0.03, 0.02))
    hem = hem + 0.16 * Em * sm(0.95, 0.5, A) + 0.08 * Em + 0.16 * Ym
    under = g(ex * 0.92, -0.0165, 0.017, 0.0065) + 0.7 * g(ex * 0.46, -0.006, 0.006, 0.008)
    mel = mel + face * (0.17 * under + 0.16 * Ym + 0.10 * sm(0.03, 0.075, y)) + 0.10 * sm(0.8, 0.4, A)
    hem = hem + 0.22 * under * face
    # 주근깨·점
    fr = vnoise(P, 480, 31)
    mel = mel + face * 0.5 * sm(0.86, 0.97, fr) * g(ex * 1.2, nose[1] + 0.006, 0.026, 0.014)
    for i in range(7):
        c = np.array([rng.uniform(-0.055, 0.055), EYE_Y + rng.uniform(-0.09, 0.05), 0])
        d = np.hypot(P[..., 0] - c[0], P[..., 1] - c[1])
        mel = mel + face * (z > 0.03) * (1 - Lm) * rng.uniform(0.5, 1.3) * sm(0.0011, 0.0005, d * rng.uniform(0.9, 1.6))
    if hand.any():
        kn = h.knuck(P)  # 손마디
        hem = hem + hand * 0.42 * kn
        mel = mel + hand * (0.10 + 0.16 * kn)
    # 수염 자국 (푸르스름)
    beard = 0
    if male:
        lip = g(0, mouth[1] + 0.0125, 0.024, 0.006)
        jaw = sm(-0.045, -0.075, y) * sm(0.075, 0.05, x) * sm(-0.005, 0.04, z) * sm(-0.135, -0.105, y)
        beard = face * np.clip(lip * 0.9 + jaw * 0.75 + 0.8 * g(0, mouth[1] - 0.026, 0.022, 0.012), 0, 1) * (1 - Lm)
        mel = mel + beard * 0.10
    # 입술
    crease = 0.5 + 0.5 * np.sin(P[..., 0] * 5200 + 9 * vnoise(P, 260, 3) + 3 * np.sin(P[..., 0] * 900))
    L = sm(0.35, 1.0, Lm)
    hem = hem * (1 - L) + L * ((0.82 if male else 1.20) + 0.25 * n1 - 0.16 * crease)
    mel = mel * (1 - L) + L * (0.46 if male else 0.30)
    base = np.array([0.80, 0.70, 0.60])
    M, H = np.array([0.42, 0.95, 1.45]), np.array([0.13, 0.78, 0.62])
    col = base * np.exp(-mel[..., None] * M - hem[..., None] * H)
    if male:
        stub = sm(0.60, 0.9, vnoise(P, 1500, 77))
        col = col * (1 - (0.10 * beard + 0.30 * beard * stub)[..., None] * np.array([1.0, 0.92, 0.82]))
    # 손톱
    if hand.any():
        nl = h.nail(P, N) * hand
        col = col * (1 - nl[..., None]) + nl[..., None] * np.array([0.68, 0.42, 0.36])
    # 깊은 곳(콧구멍·귓속·입술 사이)은 살빛 그늘로
    a = np.clip(A, 0, 1)
    col = col * (np.array([0.42, 0.20, 0.16]) + (1 - np.array([0.42, 0.20, 0.16])) * sm(0.12, 0.72, a)[..., None])
    # 털: 눈썹 + 머리 밑
    hl = hairline(P) + 0.010 * (fbm(P * [1.6, 0.5, 1.6], 420, 3, 40) - 0.5) + 0.006 * (vnoise(P, 160, 21) - 0.5)
    brow = sample(h.decal, P[..., 0], P[..., 1]) * (z > 0.03)
    hair = np.clip(sm(-0.003, 0.010, hl) * 0.95 * (1 - Em), 0, 1)
    fuzz = 0.22 * sm(-0.02, 0.0, hl) * sm(0.55, 0.8, vnoise(P * [1, 0.25, 1], 1100, 61)) * (1 - Em)
    hair = face * np.clip(np.maximum(hair, fuzz) + brow * 0.92, 0, 1)
    # 요철: 모공 + 잔주름 + 입술 주름
    pore = vnoise(P, 1250, 13) * 0.55 + vnoise(P, 2300, 14) * 0.45
    ht = 0.5 + 0.30 * (pore - 0.5) * (0.6 + 0.9 * (g(0, nose[1] + 0.004, 0.02, 0.016) + g(ex * 1.2, nose[1] + 0.004, 0.02, 0.014))) * (1 - L) + 0.10 * n2
    ht = ht + L * (0.24 * (crease - 0.5)) + 0.25 * brow
    if hand.any():
        ht = ht + hand * 0.35 * (vnoise(P * [1, 1.0, 1], 700, 15) - 0.5)
    tz = g(0, 0.045, 0.035, 0.03) + g(0, nose[1] + 0.012, 0.014, 0.028) + 0.5 * g(ex * 1.3, -0.012, 0.018, 0.012) + 0.6 * g(0, mouth[1] - 0.03, 0.016, 0.01)
    gloss = np.clip(0.34 + 0.34 * tz * face + 0.42 * L + 0.10 * n2, 0, 1)
    return col, np.stack([np.clip(ht, 0, 1), hair, gloss], -1)
