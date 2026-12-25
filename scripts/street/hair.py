"""걸어보기 내 아바타의 머리카락: 머리 모양에서 잰 '머리숱 겉면' 위를 따라 가는 머리 타래(띠)를 심고, 그 아래 빽빽한 속머리를 깖. 속눈썹도 여기."""
import numpy as np
from sdf import *
from face import EYE_Y, hairline, sm, vnoise, fbm

CELLS = 8  # 그림 칸: 0~6 타래, 7 속눈썹


class Hair:
    def __init__(self, V, N, quads):
        from mathutils import Vector
        from mathutils.bvhtree import BVHTree

        self.Vec = Vector
        self.full = BVHTree.FromPolygons([Vector(a) for a in V], [list(map(int, q)) for q in quads])  # 귀까지 그대로
        V = V.copy()
        x, y, z = np.abs(V[:, 0]), V[:, 1] - EYE_Y, V[:, 2]
        near = sm(-0.075, -0.05, y) * sm(0.045, 0.03, y) * sm(-0.06, -0.04, z) * sm(0.045, 0.03, z)
        lim = 0.0755 + 0.004 * sm(0.0, 0.03, y) - 0.012 * sm(-0.02, -0.07, y)
        V[:, 0] = np.sign(V[:, 0]) * np.where(near > 0, np.minimum(x, lim * near + x * (1 - near)), x)
        self.t = BVHTree.FromPolygons([Vector(a) for a in V], [list(map(int, q)) for q in quads])
        self.N = N
        self.torso = None  # 옷 겉 (긴 머리가 어깨에 박히지 않게)
        self.memo = {}

    def dist_ear(self, P):
        return self.dist(P, self.full)

    def dist(self, P, tree=None):
        S = P.shape[:-1]
        Q = P.reshape(-1, 3)
        out = np.empty(len(Q))
        f, W = (tree or self.t).find_nearest, self.Vec
        for i, p in enumerate(Q):
            q = W(p)
            l, n, _, d = f(q)
            out[i] = d if (q - l).dot(n) >= 0 else -d
        return out.reshape(S)

    # ── 스타일마다 머리숱 두께 (두피에서 m)
    def thick(self, st, P):
        y = P[..., 1] - EYE_Y
        hl = hairline(P)
        if st == "short":
            t = 0.010 + 0.022 * sm(0.03, 0.095, y) + 0.004 * sm(0.0, 0.08, P[..., 2]) * sm(0.04, 0.08, y)
            t = np.minimum(t, 0.0035 + np.maximum(hl, 0) * 0.34)
        elif st == "spiky":
            t = 0.008 + 0.026 * sm(0.04, 0.10, y)
            t = np.minimum(t, 0.003 + np.maximum(hl, 0) * 0.30)
        elif st in ("bob", "long"):
            t = 0.017 + 0.006 * sm(0.05, 0.1, y)
            t = np.minimum(t, 0.007 + np.maximum(hl, 0) * 0.55)
        else:
            t = np.minimum(0.0115 + 0.003 * sm(0.06, 0.1, y), 0.004 + np.maximum(hl, 0) * 0.5)
        return t

    def hang(self, st, P):
        """아래로 늘어진 머리의 겉모양"""
        x = np.abs(P[..., 0])
        if st == "bob":
            d = ellipsoid(P, (0, 1.597, -0.022), (0.105, 0.166, 0.114))
            f = ellipsoid(P, (0, 1.565, 0.115), (0.088, 0.17, 0.112))
            return smax(smax(d, -f, 0.02), 1.488 + 0.012 * sm(0.0, 0.08, P[..., 2]) - P[..., 1], 0.012)
        if st == "long":
            d = ellipsoid(P, (0, 1.592, -0.022), (0.103, 0.172, 0.114))
            f = ellipsoid(P, (0, 1.55, 0.125), (0.086, 0.20, 0.122))
            d = smax(d, -f, 0.02)
            d = smin(d, cone(P, (0, 1.56, -0.066), (0, 1.27, -0.158), 0.084, 0.082, 1.28, 0.5), 0.06)
            return smax(d, 1.235 - P[..., 1], 0.02)
        return np.full(P.shape[:-1], 9.0)

    def hull(self, st, P, off=0.0, scalp=False):
        d = self.dist(P)
        t = self.thick(st, P)
        if not scalp:
            t = np.maximum(t, 0.0045)
        a = d - t
        h = self.hang(st, P)
        return (smin(a, h, 0.018) if st in ("bob", "long") else a) - off

    def shell(self, st, h=0.006):
        """속머리: 겉면보다 조금 안쪽의 막힌 덩어리"""
        inset = {"short": 0.0065, "spiky": 0.011, "bob": 0.007, "long": 0.008}.get(st, 0.0045)

        def f(P):
            d = self.dist(P)
            hl = hairline(P) + 0.006 * (vnoise(P, 130, 5) - 0.5)
            m = 0.004 if st not in ("short", "spiky") else 0.006
            t = np.minimum(np.maximum(self.thick(st, P) - inset, 0.0012), (hl - m) * 0.28)  # 이마 쪽은 두피에서 비스듬히 솟음
            a = smax(d - t, m - hl, 0.003)
            if st in ("bob", "long"):
                a = smin(a, smax(smax(self.hang(st, P) + inset, -(d - 0.002), 0.004), 0.006 - self.torso(P), 0.01), 0.012)
            return a

        lo = [-0.14, 1.22 if st == "long" else 1.47, -0.20]
        v, t = nets(f, lo, [0.14, 1.80, 0.12], h)
        # 머릿속에 묻힌 면은 뺌
        keep = (self.dist(v) > -0.002)[t].any(1)
        t = t[keep]
        v, t = decimate(v, t, 2600 if st in ("bob", "long") else 1900)
        u = np.unique(t)
        m = np.full(len(v), -1)
        m[u] = np.arange(len(u))
        v, t = v[u], m[t]
        n = grad(f, v, 0.005)
        T = self.flow(st, v, n)
        return v, n, T, t

    # ── 결 방향
    def flow(self, st, P, n, prev=None):
        x, y, z = P[..., 0], P[..., 1] - EYE_Y, P[..., 2]
        dn = np.array([0, -1.0, 0])
        if st in ("short", "spiky"):
            W = np.array([0.012, 1.742, -0.062])  # 가마
            r = P - W
            r = r - (r * n).sum(-1, keepdims=True) * n
            r = r / (length(r)[..., None] + 0.004)
            front = sm(-0.02, 0.05, z) * sm(0.02, 0.06, y)
            d = r + dn * (0.55 + 0.8 * (1 - front))[..., None] + front[..., None] * np.array([-0.55, 0, 0.25])
            side = sm(0.05, 0.075, np.abs(x)) * sm(0.09, 0.05, y)
            d = d + side[..., None] * np.array([0, -0.8, -0.35])
        elif st in ("bob", "long"):
            px = 0.020  # 옆가르마
            s = np.where(x > px, 1.0, -1.0)
            top = sm(0.045, 0.105, y)
            d = np.stack([s * (1.0 * top + 0.02), -0.25 - 1.2 * (1 - top), -0.55 * top * sm(-0.09, 0.06, z) - 0.25 * sm(0.02, 0.07, z) * (1 - top)], -1)
            if st == "long":  # 이마 위는 옆·뒤로 넘김
                a = (sm(0.01, 0.06, z) * sm(0.015, 0.05, y))[..., None]
                d = d * (1 - a) + a * np.stack([s * 1.25, -0.30 + 0 * x, -0.95 + 0 * x], -1)
                b = (sm(0.03, -0.06, y) * sm(-0.10, -0.05, z))[..., None]  # 귀 뒤로 넘겨 등으로
                d = d * (1 - b) + b * np.stack([-0.35 * s, -0.75 + 0 * x, -1.0 + 0 * x], -1)
        else:
            T = np.array([0, 1.69 if st == "pony" else 1.665, -0.118])
            d = T - P + np.array([0, 0.02, -0.03])
            a = sm(-0.03, 0.05, z)[..., None]  # 이마 쪽은 위로 넘겨 뒤로
            d = d * (1 - a) + a * np.stack([-0.25 * x, 0.14 + 0 * x, -0.12 + 0 * x], -1)
        d = d - (d * n).sum(-1, keepdims=True) * n
        d = d / np.maximum(length(d)[..., None], 1e-6)
        if prev is not None:
            d = prev * 0.55 + d * 0.45
            d = d / np.maximum(length(d)[..., None], 1e-6)
        return d

    def roots(self, st, n, rng, V, N, quads):
        """두피에 고르게 뿌린 자리"""
        T = np.array([[q[0], q[1], q[2]] for q in quads] + [[q[0], q[2], q[3]] for q in quads if len(q) > 3])
        A = V[T]
        ar = length(np.cross(A[:, 1] - A[:, 0], A[:, 2] - A[:, 0]))
        c = A.mean(1)
        hl = hairline(c)
        w = ar * (hl > 0.001)
        if st in ("pony", "bun"):
            w = w * (0.35 + 2.2 * np.exp(-((hl / 0.012) ** 2)))
        elif st in ("bob", "long"):
            w = w * (0.35 + 1.6 * np.exp(-(((c[:, 0] - 0.02) / 0.02) ** 2)) * (c[:, 1] > EYE_Y + 0.05) + 0.9 * np.exp(-((hl / 0.01) ** 2)) * (c[:, 2] > 0))
        else:
            w = w * (0.7 + 0.9 * sm(0.03, 0.09, c[:, 1] - EYE_Y) + 0.8 * (np.exp(-((hl / 0.012) ** 2)) * (c[:, 2] > 0.02)))
        i = rng.choice(len(T), n, p=w / w.sum())
        a, b = rng.random(n), rng.random(n)
        f = a + b > 1
        a[f], b[f] = 1 - a[f], 1 - b[f]
        return A[i, 0] + a[:, None] * (A[i, 1] - A[i, 0]) + b[:, None] * (A[i, 2] - A[i, 0])

    def cards(self, st, V, N, quads, seed=3):
        rng = np.random.default_rng(seed)
        n, seg, w0 = {"short": (820, 7, 0.0125), "spiky": (780, 6, 0.0115), "bob": (760, 12, 0.017), "long": (760, 14, 0.018), "pony": (560, 9, 0.013), "bun": (560, 9, 0.013)}[st]
        P = self.roots(st, n, rng, V, N, quads)
        x, y, z = P[:, 0], P[:, 1] - EYE_Y, P[:, 2]
        hl = hairline(P)
        if st == "short":
            top = sm(0.035, 0.085, y)
            L = 0.026 + 0.047 * top + 0.004 * sm(0.03, 0.07, z) * top
            L = np.minimum(L, 0.010 + np.maximum(hl, 0) * 1.6 + 0.055 * top)
        elif st == "spiky":
            top = sm(0.04, 0.09, y)
            L = np.minimum(0.022 + 0.030 * top, 0.009 + np.maximum(hl, 0) * 1.4 + 0.03 * top)
        elif st == "bob":
            L = np.maximum(P[:, 1] - 1.49, 0.05) + 0.055 * sm(0.04, 0.1, y) + 0.012
        elif st == "long":
            L = np.maximum(P[:, 1] - 1.27, 0.05) + 0.05 * sm(0.04, 0.1, y) + 0.05
        else:
            T = np.array([0, 1.69 if st == "pony" else 1.665, -0.112])
            L = length(P - T) * 1.18
        L = L * rng.uniform(0.86, 1.1, n)
        bang = np.zeros(n, bool)
        if st == "bob":  # 앞머리
            bang = (np.abs(x) < 0.047) & (z > 0.04) & (hl < 0.03)
            L = np.where(bang, y - 0.016 + rng.uniform(-0.004, 0.006, n), L)
        ds = L / seg
        depth = rng.random(n) ** 1.6  # 0 겉 ~ 1 속
        lay = {"short": 0.007, "spiky": 0.009, "bob": 0.004, "long": 0.0045}.get(st, 0.002) * depth
        wob = rng.normal(0, 1, (n, 2))
        jit = rng.normal(0, {"short": 0.20, "spiky": 0.35}.get(st, 0.07), n)
        C, NN, TT = [], [], []
        prev = None
        F = lambda Q: self.hull(st, Q)
        for s in range(seg + 1):
            v = s / seg
            for _ in range(2):
                d = F(P)
                g = grad(F, P, 0.004)
                want = -(lay + 0.006 * (1 - sm(0, 0.3, np.full(n, v)))) * np.clip(self.thick(st, P) / 0.013, 0.12, 1)
                if st == "spiky":
                    want = want + 0.016 * sm(0.03, 0.09, y) * v**1.3 * (0.4 + depth)
                elif st == "short":
                    want = want + (0.004 * v**2) * rng.uniform(0.2, 1, 1)
                elif st in ("bob", "long"):
                    want = want + 0.004 * v * (depth < 0.15)
                P = P - np.clip(d - want, -0.02, 0.02)[:, None] * g
            t = self.flow(st, P, g, prev)
            b = np.cross(g, t)
            ang = jit * (1 - 0.4 * v) + (0.10 * np.sin(v * 7 + wob[:, 0] * 3) if st in ("bob", "long") else 0)
            t = t * np.cos(ang)[:, None] + b * np.sin(ang)[:, None]
            if st == "bob":  # 끝이 안으로 말림
                t = t - g * 0.22 * sm(0.75, 1.0, v)
            if st in ("bob", "long"):  # 얼굴 앞은 비켜서 옆으로
                P = self.part(P, keep=bang)
                P = self.off_body(P, 0.012 + 0.010 * (1 - depth))
            C.append(P.copy())
            NN.append(g)
            TT.append(t)
            prev = t
            P = P + t * ds[:, None]
        C, NN = np.stack(C, 1), np.stack(NN, 1)
        # 튀어 나간 타래는 뺌
        ok = (length(np.diff(C, axis=1)) < 2.3 * ds[:, None] + 0.004).all(1)
        C, NN, L, depth, wob, n = C[ok], NN[ok], L[ok], depth[ok], wob[ok], int(ok.sum())
        for _ in range({"bob": 5, "long": 9}.get(st, 2)):  # 꺾인 데를 폄
            C[:, 1:-1] = C[:, 1:-1] * 0.4 + (C[:, :-2] + C[:, 2:]) * 0.3
        if st in ("bob", "long"):
            for k in range(3, seg + 1):
                C[:, k] = self.off_body(C[:, k], 0.010 + 0.010 * (1 - depth))
        TT = np.gradient(C, axis=1)
        e = np.diff(C, axis=1)
        e = e / np.maximum(length(e)[..., None], 1e-6)
        far = F(C[:, 2:]).max(1)
        ok = ((e[:, 1:] * e[:, :-1]).sum(-1) > 0.72).all(1) & (far < {"spiky": 0.024, "long": 0.026}.get(st, 0.010))
        print("   타래", n, "→", int(ok.sum()))
        C, NN, TT, L, depth, n = C[ok], NN[ok], TT[ok], L[ok], depth[ok], int(ok.sum())
        FL = np.stack([self.flow(st, C[:, k], NN[:, k]) for k in range(seg + 1)], 1)
        self.shade = FL * 0.65 + TT / np.maximum(length(TT)[..., None], 1e-6) * 0.35
        out = [self.ribbon(C, NN, TT, w0 * rng.uniform(0.75, 1.25, n), depth, rng, st)]
        if st == "pony":
            out.append(self.tail(rng))
        if st == "bun":
            out.append(self.bun(rng))
        return out

    def off_body(self, P, m):
        for _ in range(3):
            d = self.torso(P) - m
            i = (d < 0) & (P[:, 1] < 1.53)
            if not i.any():
                break
            P = P.copy()
            P[i] = P[i] - np.clip(d[i], -0.03, 0)[:, None] * grad(self.torso, P[i], 0.006)
        return P

    def part(self, P, keep):
        x, y, z = P[:, 0], P[:, 1] - EYE_Y, P[:, 2] + 0.022
        R, th = np.hypot(x, z), np.degrees(np.arctan2(np.abs(x), z))
        lim = 66 * sm(0.062, 0.014, y) - 8 * sm(-0.07, -0.16, y)
        t = np.where((th < lim) & ~keep, lim + (th - lim) * 0.12, th)
        s = np.where(x > 0.012, 1.0, -1.0)
        a = np.radians(t)
        out = np.stack([s * np.sin(a) * R, P[:, 1], np.cos(a) * R - 0.022], 1)
        return np.where((t != th)[:, None], out, P)

    def ribbon(self, C, N, T, w, depth, rng, st=""):
        n, k = C.shape[:2]
        v = np.linspace(0, 1, k)
        prof = {"short": 1 - 0.55 * v**2, "spiky": 1 - 0.8 * v**1.4}.get(st, 0.8 + 0.4 * np.sin(v * 3.1) - 0.25 * v**3)
        B = np.cross(N, T)
        B = B / np.maximum(length(B)[..., None], 1e-6)
        roll = rng.normal(0, 0.16, n)[:, None, None]
        B2 = B * np.cos(roll) + N * np.sin(roll)
        W = (w[:, None] * prof)[..., None]
        P = np.stack([C - B2 * W / 2, C + B2 * W / 2], 2)
        # 빛은 한 덩어리로 받게: 머리 한가운데서 퍼지는 둥근 법선에 가깝게
        if st:
            q = C - np.array([0, 1.625, -0.02])
            q[..., 1] = np.where(C[..., 1] < 1.60, q[..., 1] * 0.1, q[..., 1])
            q = q / np.maximum(length(q)[..., None], 1e-6)
            Ns = q * 0.75 + N * 0.35
        else:
            Ns = N
        Nn = np.stack([Ns - B * 0.22, Ns + B * 0.22], 2)
        Nn = Nn / length(Nn)[..., None]
        cell = rng.integers(0, 7, n)
        flip = rng.random(n) < 0.5
        u0, u1 = (cell + 0.02) / CELLS, (cell + 0.98) / CELLS
        U = np.stack([np.where(flip, u1, u0), np.where(flip, u0, u1)], 1)
        UV = np.stack([np.broadcast_to(U[:, None, :], (n, k, 2)), np.broadcast_to(v[None, :, None], (n, k, 2))], -1)
        tone = rng.uniform(0, 1, n)
        ao = np.clip(1 - 0.34 * depth[:, None] - 0.26 * (1 - sm(0, 0.35, v))[None], 0.15, 1)
        Tn = T if not st else self.shade
        Tn = Tn / np.maximum(length(Tn)[..., None], 1e-6)
        idx = []
        base = np.arange(n)[:, None] * (k * 2) + np.arange(k - 1)[None] * 2
        a = base.reshape(-1)
        idx = np.stack([np.stack([a, a + 1, a + 3], 1), np.stack([a, a + 3, a + 2], 1)], 1).reshape(-1, 3)
        r2 = lambda M: np.repeat(M[:, :, None], 2, 2).reshape((-1,) + M.shape[2:])
        return dict(pos=P.reshape(-1, 3), nor=Nn.reshape(-1, 3), tan=r2(Tn), uv=UV.reshape(-1, 2), tone=np.repeat(tone, k * 2), ao=r2(ao), idx=idx)

    def strand_tube(self, curve, rad, n, w, rng, lo=0.0, hi=1.0):
        """굽은 줄 둘레에 타래를 둘러 심음 (꽁지머리)"""
        K = len(curve)
        t = np.gradient(curve, axis=0)
        t = t / length(t)[:, None]
        a = rng.uniform(0, 6.2832, n)
        dep = rng.random(n) ** 1.4
        x = np.array([1.0, 0, 0])
        b = np.cross(t, x)
        b = b / length(b)[:, None]
        nn = np.cos(a)[:, None, None] * x + np.sin(a)[:, None, None] * b[None]
        r = rad[None] * (1 - 0.55 * dep[:, None])
        C = curve[None] + nn * r[..., None] * [1.0, 1.0, 0.8]
        C = C + 0.004 * np.sin(np.linspace(0, 6, K)[None, :, None] + rng.uniform(0, 6, (n, 1, 3))) * np.linspace(0, 1, K)[None, :, None]
        T = np.gradient(C, axis=1)
        T = T / length(T)[..., None]
        return self.ribbon(C, nn, T, np.full(n, w) * rng.uniform(0.8, 1.2, n), dep, rng)

    def tail(self, rng):
        s = np.linspace(0, 1, 13)
        c = np.stack([0 * s, 1.692 + 0.028 * np.sin(s * 3.0) - 0.30 * s**1.5, -0.086 - 0.090 * np.sin(np.minimum(s * 2.2, 1.6)) + 0.012 * s], 1)
        r = 0.012 + 0.020 * np.sin(np.minimum(s * 2.4, 1.9)) - 0.012 * s**3
        return self.strand_tube(c, r, 170, 0.012, rng)

    def bun(self, rng):
        n, k = 190, 12
        c = np.array([0, 1.668, -0.137])
        dep = rng.random(n) ** 1.4
        ph = rng.uniform(0, 6.2832, n)[:, None] + np.linspace(0, 2.4, k)[None]
        lat = np.arccos(rng.uniform(-0.92, 0.92, n))[:, None] + 0.25 * np.sin(np.linspace(0, 3, k))[None]
        R = 0.040 * (1 - 0.18 * dep[:, None])
        ax = np.stack([np.sin(lat) * np.cos(ph), np.sin(lat) * np.sin(ph), -np.cos(lat) * 0.8], -1)
        C = c + ax * R[..., None]
        N = ax / length(ax)[..., None]
        T = np.gradient(C, axis=1)
        T = T / length(T)[..., None]
        return self.ribbon(C, N, T, np.full(n, 0.013), dep, rng)

    def bun_core(self):
        f = lambda P: sphere(P, (0, 1.668, -0.137), 0.036)
        v, t = nets(f, [-0.05, 1.62, -0.19], [0.05, 1.72, -0.09], 0.009)
        n = grad(f, v)
        return v, n, np.cross(n, [0, 0, 1.0]) + 1e-3, t

    def tail_core(self):
        s = np.linspace(0, 1, 13)
        c = np.stack([0 * s, 1.692 + 0.028 * np.sin(s * 3.0) - 0.30 * s**1.5, -0.086 - 0.090 * np.sin(np.minimum(s * 2.2, 1.6)) + 0.012 * s], 1)
        r = np.maximum(0.6 * (0.012 + 0.020 * np.sin(np.minimum(s * 2.4, 1.9)) - 0.016 * s**2), 0.002)

        def f(P):
            d = np.full(P.shape[:-1], 9.0)
            for i in range(12):
                d = np.minimum(d, cone(P, c[i], c[i + 1], r[i], r[i + 1]))
            return d

        v, t = nets(f, [-0.05, 1.37, -0.24], [0.05, 1.75, -0.08], 0.007)
        v, t = decimate(v, t, 500)
        n = grad(f, v)
        return v, n, np.tile([0, -1.0, 0.0], (len(v), 1)) + 1e-3, t


def atlas(path):
    """타래 7가지 + 속눈썹: 빨강 = 옅기, 초록 = 밝기 결, 파랑 = 뿌리~끝 올마다 어긋남"""
    from PIL import Image, ImageDraw, ImageFilter

    rng = np.random.default_rng(5)
    S, H, cw = 2, 512, 128
    A = Image.new("L", (cw * CELLS * S, H * S), 0)
    G = Image.new("L", A.size, 128)
    da, dg = ImageDraw.Draw(A), ImageDraw.Draw(G)
    for c in range(7):
        n = [95, 80, 64, 50, 88, 40, 72][c]
        for i in range(n):
            u = np.clip(rng.normal(0.5, 0.21), 0.05, 0.95)
            e = np.clip(rng.normal([1.0, 0.92, 0.85, 0.95, 0.8, 0.9, 1.0][c], 0.13), 0.4, 1.04) - 0.25 * abs(u - 0.5)
            a, f, p = rng.normal(0, 0.045), rng.uniform(2, 5), rng.uniform(0, 6)
            pin = 0.5 + (u - 0.5) * 1.0
            pts = []
            for k in range(26):
                v = k / 25 * e
                uu = pin + a * np.sin(v * f + p) * (0.3 + v) - (u - 0.5) * 0.45 * v**2.2
                pts.append(((c + np.clip(uu, 0.02, 0.98)) * cw * S, v * H * S))
            g = int(rng.uniform(60, 215))
            w = int(rng.integers(3, 7))
            for q, (w1, al) in enumerate(((w, 255), (max(2, w - 1), 255), (max(1, w - 2), 235))):
                a0, a1 = [(0, 14), (13, 21), (20, 26)][q]
                da.line(pts[a0:a1], fill=al, width=w1)
                dg.line(pts[a0:a1], fill=g, width=w1 + 1)
    for i in range(52):  # 속눈썹
        u = (i + rng.uniform(0.1, 0.9)) / 52
        L = rng.uniform(0.6, 1.0)
        b = (u - 0.45) * 0.10 + rng.normal(0, 0.008)
        pts = [((7 + np.clip(u + b * (k / 8) ** 1.5, 0.0, 1.0)) * cw * S, k / 8 * L * H * S) for k in range(9)]
        da.line(pts[:5], fill=255, width=4)
        da.line(pts[4:], fill=230, width=2)
    da.rectangle([7 * cw * S, 0, 8 * cw * S, int(H * S * 0.07)], fill=255)
    A = A.resize((cw * CELLS, H), Image.LANCZOS)
    G = G.resize(A.size, Image.LANCZOS)
    im = Image.merge("RGB", (A, G, A.filter(ImageFilter.GaussianBlur(6))))
    im.save(path, quality=82, method=6)
