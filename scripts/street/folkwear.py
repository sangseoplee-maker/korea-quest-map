"""행인 소품(남녀 한 벌씩, 세 사람 머리 어디에나 맞게): 야구 모자·비니·벙거지, 둥근 안경·뿔테·선글라스, 마스크.
모자는 정해 둔 둥근 꼴(CROWN)로 짓고 쓴 사람의 머리털은 앱이 그 안으로 눌러 넣음(folks.ts warp), 안경·마스크는 세 얼굴 겉면 가운데 가장 큰 것에 맞춤 → folk.py가 folk.pack의 넷째 부위(번호 9~15)로 담음.
재질 번호: 8 모자 천(uv = 둘레, 높이) · 9 안경테 · 10 선글라스 알 · 11 마스크"""
import numpy as np
from scipy import ndimage as ni
from face import EYE_Y

C = np.array([0, EYE_Y - 0.035, 0.0])
CROWN = np.array([0, 1.672, 0.002]), np.array([0.088, 0.100, 0.104])  # 모자 속 (가운데, 반지름) — folks.ts와 같게
NAMES = ("cap", "beanie", "bucket", "round", "horn", "sun", "mask")


def sm(a, b, x):
    t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


class Skull:
    def __init__(self, heads):
        import bpy  # noqa: F401
        from mathutils.bvhtree import BVHTree

        self.b = []
        for h in heads:
            f = h["idx"][(h["cls"][h["idx"]] == 3).all(1)]
            self.b.append(BVHTree.FromPolygons(h["pos"].tolist(), f.tolist()))

    def hit(self, o, d, far=0.4):
        """o에서 d 쪽으로 가장 바깥 겉면까지 거리 (세 머리 중 가장 먼 것)"""
        from mathutils import Vector

        out = np.zeros(o.shape[:-1])
        for i in np.ndindex(out.shape):
            a, v = Vector(o[i]), Vector(d[i])
            for b in self.b:
                q = b.ray_cast(a + v * far, -v, far)
                if q[0] is not None:
                    out[i] = max(out[i], far - q[3])
        return out


def grid(P, close, uv, flip=False):
    """(줄, 칸, 3) → 자리·법선·삼각형·uv. close: 칸이 한 바퀴"""
    nr, nc = P.shape[:2]
    if close:
        P = np.concatenate([P, P[:, :1]], 1)
        nc += 1
    dv, du = np.gradient(P, axis=0), np.gradient(P, axis=1)
    if close:
        du[:, 0] = du[:, -1] = (P[:, 1] - P[:, -2]) / 2
    N = np.cross(du, dv)
    y, x = [a.ravel() for a in np.meshgrid(np.arange(nr - 1), np.arange(nc - 1), indexing="ij")]
    a = y * nc + x
    T = np.concatenate([np.stack([a, a + nc, a + nc + 1], 1), np.stack([a, a + nc + 1, a + 1], 1)])
    if flip:
        N, T = -N, T[:, ::-1]
    N /= np.linalg.norm(N, axis=-1, keepdims=True) + 1e-12
    p, n = P.reshape(-1, 3), N.reshape(-1, 3)
    f = np.cross(p[T[:, 1]] - p[T[:, 0]], p[T[:, 2]] - p[T[:, 0]])
    if (f * n[T[:, 0]]).sum() < 0:
        T = T[:, ::-1]
    return p, n, T, uv.reshape(-1, 2)


def tube(L, r, n, cls, flat=1.0):
    """점 줄을 따라 가는 관"""
    L = np.array(L, float)
    t = np.gradient(L, axis=0)
    t /= np.linalg.norm(t, axis=1, keepdims=True)
    u = np.cross(t, [0.0, 0.0, 1.0])
    u /= np.linalg.norm(u, axis=1, keepdims=True) + 1e-9
    w = np.cross(t, u)
    a = np.arange(n) / n * 2 * np.pi
    N = np.cos(a)[None, :, None] * u[:, None] + np.sin(a)[None, :, None] * w[:, None]
    P = L[:, None] + (np.cos(a)[None, :, None] * u[:, None] * flat + np.sin(a)[None, :, None] * w[:, None]) * r
    k = len(L)
    y, x = [q.ravel() for q in np.meshgrid(np.arange(k - 1), np.arange(n), indexing="ij")]
    g = lambda i, j: i * n + j % n
    T = np.concatenate([np.stack([g(y, x), g(y, x + 1), g(y + 1, x + 1)], 1), np.stack([g(y, x), g(y + 1, x + 1), g(y + 1, x)], 1)])
    p, n_ = P.reshape(-1, 3), N.reshape(-1, 3)
    f = np.cross(p[T[:, 1]] - p[T[:, 0]], p[T[:, 2]] - p[T[:, 0]])
    if (f * n_[T[:, 0]]).sum() < 0:
        T = T[:, ::-1]
    return p, n_, T, np.zeros((len(p), 2)), cls


def join(parts):
    o, out = 0, {k: [] for k in ("pos", "nor", "uv", "ao", "cls", "idx")}
    for p, n, T, uv, cls, *ao in parts:
        out["pos"].append(p)
        out["nor"].append(n)
        out["uv"].append(uv)
        out["ao"].append(ao[0] if ao else np.ones(len(p)))
        out["cls"].append(np.full(len(p), cls))
        out["idx"].append(T + o)
        o += len(p)
    r = {k: np.concatenate(v) for k, v in out.items()}
    r["limb"] = np.zeros((o, 4))
    return r


class Wear:
    def __init__(self, heads):
        S = self.s = Skull(heads)
        # 얼굴 아래쪽: 높이마다 수평으로
        self.hy = np.linspace(1.47, 1.66, 24)
        self.ha = np.radians(np.linspace(-95, 95, 39))
        A, Y = np.meshgrid(self.ha, self.hy)
        D = np.stack([np.sin(A), 0 * A, np.cos(A)], -1)
        self.f = S.hit(np.stack([0 * A, Y, 0 * A], -1), D)

    def R(self, t, p):
        """머리 가운데 C에서 모자 속 겉면까지"""
        d = np.stack([np.sin(t) * np.cos(p), np.sin(p), np.cos(t) * np.cos(p)], -1)
        lo, hi = np.zeros(len(d)), np.full(len(d), 0.4)
        for _ in range(30):
            m = (lo + hi) / 2
            e = (C + d * m[:, None] - CROWN[0]) / CROWN[1]
            e[:, 1] = np.maximum(e[:, 1], 0)
            out = (e**2).sum(1) > 1
            lo, hi = np.where(out, lo, m), np.where(out, m, hi)
        return lo

    def FR(self, a, y, s=0):
        f = ni.gaussian_filter(self.f, s) if s else self.f
        return ni.map_coordinates(f, [(y - 1.47) / 0.19 * 23, (np.degrees(a) + 95) / 5], order=1, mode="nearest")

    def dome(self, edge, n, m, gap, top=0.0, back=0.0, shape=None):
        """edge(각) = 아래 끝 높이 → 정수리까지 덮는 껍질 (줄 0 = 아래)"""
        t = np.arange(n) / n * 2 * np.pi
        P = np.zeros((m + 1, n, 3))
        for j, a in enumerate(t):
            y = edge(a)
            # 아래 끝의 올려본 각
            p = 0.3
            for _ in range(12):
                p = np.arcsin(np.clip((y - C[1]) / self.R(np.array([a]), np.array([p]))[0], -0.2, 0.99))
            q = p + (np.pi / 2 - p) * (np.arange(m + 1) / m)
            r = self.R(np.full(m + 1, a), q) + gap
            k = sm(0.2, 1.0, (q - p) / (np.pi / 2 - p))
            r = r + top * k
            if shape:
                r = r + shape(a, (q - p) / (np.pi / 2 - p))
            P[:, j] = C + np.stack([np.sin(a) * np.cos(q), np.sin(q), np.cos(a) * np.cos(q)], -1) * r[:, None]
            P[:, j, 2] -= back * k
        P[-1] = P[-1].mean(0)
        U, V = np.meshgrid(np.arange(n + 1) / n, np.arange(m + 1) / m)
        return P, np.stack([U, V], -1)

    def cap(self, k):
        n, m = [(32, 9), (16, 6), (10, 4)][k]
        e = lambda a: 1.683 + 0.006 * np.cos(a) - 0.030 * sm(0.2, -1, np.cos(a))
        P, uv = self.dome(e, n, m, 0.006, 0.004, 0.004, lambda a, v: 0.007 * sm(0.5, 0.95, np.cos(a)) * np.sin(np.pi * np.clip(v * 1.25, 0, 1)))
        out = [(*grid(P, True, uv), 8)]
        # 안쪽 띠 (속이 비쳐 보이지 않게)
        Q = np.stack([P[0], P[0] * [0.9, 1, 0.9] + [0, 0.02, 0]])
        out.append((*grid(Q, True, np.stack([uv[:2, :, 0], uv[:2, :, 1] * 0], -1), True), 8, np.full(2 * (n + 1), 0.35)))
        # 챙
        c, w = [(14, 4), (8, 3), (5, 2)][k]
        a = np.linspace(-1, 1, c + 1) * 0.98
        E = np.stack([np.interp(a % (2 * np.pi), np.r_[np.arange(n) / n * 2 * np.pi, 2 * np.pi], np.r_[P[0, :, i], P[0, 0, i]]) for i in range(3)], -1)
        s = np.linspace(0, 1, w + 1)[:, None]
        ln = 0.072 * np.sqrt(np.clip(1 - np.abs(a / 1.0) ** 2.5, 0, 1))
        X = E[None, :, 0] * (1 + 0.05 * s - 0.12 * s**2)
        B = np.stack([X, E[None, :, 1] - 0.020 * s - 0.026 * (np.abs(X) / 0.075) ** 2 * s, E[None, :, 2] + ln * s], -1)
        UV = np.stack(np.meshgrid(np.linspace(0.3, 0.7, c + 1), -np.linspace(0.02, 1, w + 1)), -1)
        UV[..., 1] = 0.001  # 챙 표시
        t = np.array([0, 0.0028, 0])
        out.append((*grid(B, False, UV), 8))
        out.append((*grid(B - t, False, UV, True), 8, np.full(B.shape[0] * B.shape[1], 0.45)))
        out.append((*grid(np.stack([B[-1], B[-1] - t]), False, UV[:2]), 8))
        if k == 0:
            b = P[-1, 0] + [0, 0.0005, 0]
            q = np.stack([[b + [np.sin(x) * r, h, np.cos(x) * r] for x in np.arange(8) / 8 * 2 * np.pi] for r, h in ((0.008, 0), (0.006, 0.0035), (0.0, 0.0045))])
            out.append((*grid(q, True, np.zeros((3, 9, 2)) + [0.5, 0.95]), 8))
        return out

    def beanie(self, k):
        n, m = [(32, 10), (16, 6), (10, 4)][k]
        e = lambda a: 1.672 - 0.004 * np.cos(a) - 0.042 * sm(0.5, -0.8, np.cos(a))
        P, uv = self.dome(e, n, m, 0.006, 0.012, 0.016)
        out = [(*grid(P, True, uv), 8)]
        # 접은 단
        o = P - C
        o = o / np.linalg.norm(o, axis=-1, keepdims=True) * [1, 0, 1]
        lo = P[0] + o[0] * 0.0045
        i = max(1, round(m * 0.27))
        hi = P[i] + o[i] * 0.0055
        g = np.stack([P[0] + [0, 0.004, 0] - o[0] * 0.004, lo + [0, -0.002, 0], (lo + hi) / 2 + o[0] * 0.003, hi, P[i] - o[i] * 0.002])
        U = np.stack(np.meshgrid(np.arange(n + 1) / n, [0.0, 0.0, 0.12, 0.24, 0.24]), -1)
        out.append((*grid(g, True, U), 8, np.repeat([0.4, 0.8, 1, 0.95, 0.6], n + 1)))
        return out

    def bucket(self, k):
        n, m = [(32, 8), (16, 5), (10, 3)][k]
        e = lambda a: 1.690 - 0.012 * sm(0.4, -1, np.cos(a))
        P, uv = self.dome(e, n, m, 0.008, 0.003, 0.0, lambda a, v: 0.012 * np.exp(-(((v - 0.55) / 0.22) ** 2)))
        P[..., 1] = np.where(P[..., 1] > 1.757, 1.757 + (P[..., 1] - 1.757) * 0.35, P[..., 1])
        out = [(*grid(P, True, uv), 8)]
        o = (P[0] - C) * [1, 0, 1]
        o /= np.linalg.norm(o, axis=-1, keepdims=True)
        w = [5, 3, 2][k]
        t = np.arange(n) / n * 2 * np.pi
        dr = 0.050 + 0.004 * np.sin(3 * t + 1)
        B = np.stack([P[0] + o * (dr * s)[:, None] - np.array([0, 1, 0]) * ((0.036 + 0.005 * np.sin(2 * t + 0.6)) * s**1.15)[:, None] for s in np.linspace(0, 1, w + 1)])
        UV = np.stack(np.meshgrid(np.arange(n + 1) / n, -np.linspace(0, 1, w + 1)), -1)
        UV[..., 1] = 0.001
        out.append((*grid(B, True, UV), 8))
        out.append((*grid(B - [0, 0.002, 0], True, UV, True), 8, np.full((w + 1) * (n + 1), 0.42)))
        return out

    # ── 안경
    def glasses(self, k, kind):
        if k == 2:
            return []
        n, s = [(20, 4), (12, 3), (8, 3)][k]
        sq = kind != "round"
        a = np.arange(n + 1) / n * 2 * np.pi
        if sq:
            q = lambda v, e: np.sign(v) * np.abs(v) ** e
            w, h = (0.0255, 0.0185) if kind == "horn" else (0.0275, 0.0210)
            ex, ey = q(np.cos(a), 0.62) * w, q(np.sin(a), 0.62) * h
            ey = ey - 0.0015 + 0.10 * ex * np.sign(ey) * 0
        else:
            ex, ey = np.cos(a) * 0.0232, np.sin(a) * 0.0222
        tube_r = dict(round=0.0009, horn=0.0021, sun=0.0019)[kind]
        y0 = 1.6295
        # 앞면이 살갗보다 조금 앞에 오게
        def z(x, y):
            return zf - 0.55 * np.maximum(np.abs(x) - 0.012, 0) ** 1.35 * 1.0

        zf = 0.0
        X, Y = np.meshgrid(np.linspace(-0.055, 0.055, 23), np.linspace(y0 - 0.020, y0 + 0.018, 9))
        D = np.broadcast_to([0.0, 0.0, 1.0], X.shape + (3,))
        S = self.s.hit(np.stack([X, Y, 0 * X], -1), D)
        skip = (np.abs(X) < 0.010) | ((np.abs(X) > 0.047) & (Y > y0 + 0.012))
        zf = np.max(np.where(skip, -9, S + 0.55 * np.maximum(np.abs(X) - 0.012, 0) ** 1.35)) + 0.0035 + tube_r
        out = []
        for sd in (-1, 1):
            cx = sd * 0.0305
            P = np.stack([cx + ex, y0 + ey, z(cx + ex, 0)], -1)
            out.append(tube(P, tube_r, s, 9, 1.0))
            if kind == "sun":
                V = np.concatenate([[[cx, y0, z(np.array(cx), 0) + 0.0012]], P[:-1]])
                T = np.stack([np.zeros(n, int), np.arange(n) + 1, (np.arange(n) + 1) % n + 1], 1)
                f = np.cross(V[1] - V[0], V[2] - V[0])
                if f[2] < 0:
                    T = T[:, ::-1]
                N = np.stack([(V[:, 0] - cx) * 9 + sd * 0.25, (V[:, 1] - y0) * 9, np.ones(len(V))], -1)
                N /= np.linalg.norm(N, axis=1, keepdims=True)
                out.append((V, N, T, np.zeros((len(V), 2)), 10))
            # 다리: 테 바깥 → 귀 위
            x1 = cx + sd * np.abs(ex).max()
            ys = y0 + (0.006 if sq else 0.003)
            zz = np.array([z(np.array(x1), 0), 0.070, 0.045, 0.020, -0.004, -0.018])
            side = self.s_side(np.array([0.070, 0.045, 0.020, -0.004]), 1.637)
            xs = np.r_[abs(x1), side + 0.0012, side[-1] + 0.001]
            xs[1:3] = np.maximum(xs[1:3], [abs(x1) + (side[2] - abs(x1)) * t for t in (0.25, 0.7)])
            yy = np.array([ys, ys + 0.002, 1.636, 1.637, 1.635, 1.620])
            out.append(tube(np.stack([sd * xs, yy, zz], -1)[: 6 if k == 0 else 5], tube_r * 0.95, s, 9))
        b = np.linspace(-1, 1, 5)
        bx = 0.0305 - np.abs(ex).max()
        bz = max(zf + 0.001, self.s.hit(np.array([[0, y0 + 0.003, 0.0]]), np.array([[0, 0, 1.0]]))[0] + 0.0015 + tube_r)
        out.append(tube(np.stack([b * bx, y0 + 0.004 + 0.003 * (1 - b**2), z(b * bx, 0) * np.abs(b) + (1 - np.abs(b)) * bz], -1), tube_r, s, 9))
        return out

    def s_side(self, zs, y):
        """관자놀이 옆 살갗까지 (세 머리 중 가장 안쪽 = 머리털 속으로 들어가도 되게)"""
        from mathutils import Vector

        out = []
        for z in zs:
            v = []
            for b in self.s.b:
                q = b.ray_cast(Vector((0.3, y, z)), Vector((-1, 0, 0)), 0.3)
                if q[0] is not None:
                    v.append(q[0][0])
            out.append(min(v) if v else 0.07)
        return np.array(out)

    # ── 마스크
    def mask(self, k):
        n, m = [(18, 10), (10, 6), (6, 3)][k]
        u = np.linspace(-1, 1, n + 1)
        a = u * np.radians(68)
        top = 1.604 - 0.022 * np.abs(u) ** 1.6
        bot = 1.507 + 0.044 * np.abs(u) ** 1.8
        v = np.linspace(0, 1, m + 1)[:, None]
        Y = top + (bot - top) * v
        A = np.broadcast_to(a, Y.shape)
        r = np.maximum(self.FR(A, Y, 1.4), self.FR(A, Y)) + 0.004
        # 코에서 턱까지 팽팽하게 (입 앞이 뜸)
        mid = np.sin(np.pi * np.clip(v, 0, 1)) * (1 - np.abs(u) ** 2)
        r = np.maximum(r, r[:1] * (1 - v) + r[-1:] * v + 0.010 * mid)
        r = ni.gaussian_filter(r, (0.4, 0.8), mode="nearest") + 0.001
        P = np.stack([np.sin(A) * r, Y, np.cos(A) * r], -1)
        UV = np.stack(np.broadcast_arrays((u + 1) / 2, v), -1)
        out = [(*grid(P, False, UV), 11), (*grid(P - np.stack([np.sin(A), 0 * A, np.cos(A)], -1) * 0.0015, False, UV, True), 11, np.full((n + 1) * (m + 1), 0.4))]
        if k < 2:
            side = self.s_side(np.array([0.045, 0.020, 0.0]), 1.60)
            for sd in (0, -1):
                g = 1 if sd else -1
                for q, ye in ((P[0, sd], 1.633), (P[-1, sd], 1.598)):
                    out.append(tube([q, [g * (side[1] + 0.003), (q[1] + ye) / 2 + 0.002, 0.022], [g * (side[2] + 0.004), ye, -0.004]], 0.0009, 3, 11))
        return out

    def build(self, k):
        r = [join(p) for p in (self.cap(k), self.beanie(k), self.bucket(k))]
        for g in ("round", "horn", "sun"):
            p = self.glasses(k, g)
            r.append(join(p) if p else None)
        r.append(join(self.mask(k)))
        return r
