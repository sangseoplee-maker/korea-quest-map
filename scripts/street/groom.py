"""머리 모양: 두피에 안내선을 몇백 가닥 심어 결 따라 흘리고(중력·머리통·어깨에 부딪힘), 그 둘레로 가는 타래를 모아 층층이 붙임."""
import numpy as np
from sdf import grad, length
from face import EYE_Y, hairline, sm

A = lambda *a: np.stack(np.broadcast_arrays(*a), -1).astype(float)
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)


class Roots:
    """두피 위 자리 묶음: P, 바깥 법선 n, 재어 둔 값들"""

    def __init__(self, H, P):
        self.P = P
        self.n = unit(grad(H.dist, P, 0.006))
        self.x, self.y, self.z = P[:, 0], P[:, 1] - EYE_Y, P[:, 2]
        self.hl = np.maximum(hairline(P), 0)
        self.th = np.degrees(np.arctan2(np.abs(self.x), self.z + 0.022))


class Groom:
    def __init__(self, H, V, quads):
        self.H = H
        self.dist = H.dist  # 귀를 덮는 머리는 dist_ear로 바꿈
        T = np.array([[q[0], q[1], q[2]] for q in quads] + [[q[0], q[2], q[3]] for q in quads if len(q) > 3])
        self.T, self.V = T, V
        X = V[T]
        self.ar = length(np.cross(X[:, 1] - X[:, 0], X[:, 2] - X[:, 0]))

    def sample(self, n, rng, weight=None, lo=0.001):
        c = self.V[self.T].mean(1)
        hl = hairline(c)
        w = self.ar * (hl > lo)
        if weight is not None:
            w = w * weight(np.abs(c[:, 0]), c[:, 1] - EYE_Y, c[:, 2], hl, c[:, 0])
        i = rng.choice(len(self.T), n, p=w / w.sum())
        a, b = rng.random(n), rng.random(n)
        f = a + b > 1
        a[f], b[f] = 1 - a[f], 1 - b[f]
        X = self.V[self.T][i]
        return Roots(self.H, X[:, 0] + a[:, None] * (X[:, 1] - X[:, 0]) + b[:, None] * (X[:, 2] - X[:, 0]))

    def trace(self, R, L, K, want, d0, clear, stiff=0.45, face=None, body=0.012, hold=None, smooth=2):
        """안내선: want(P, v) 쪽으로 조금씩 휘며 나아가고, 머리에서 clear(v)만큼은 떨어짐. hold(v): 머리에서 이보다 멀어지지 않음"""
        P, d = R.P + R.n * 0.0015, unit(d0)
        ds = L / (K - 1)
        C = [P]
        for s in range(1, K):
            v = s / (K - 1)
            d = unit(d * (1 - stiff) + unit(want(P, v)) * stiff)
            Q = P + d * ds[:, None]
            for _ in range(2):
                D = self.dist(Q)
                g = unit(grad(self.dist, Q, 0.005))
                c = clear(v)
                Q = Q + g * np.maximum(c - D, 0)[:, None]
                if hold is not None:
                    Q = Q - g * np.clip(D - hold(Q, v), 0, 0.02)[:, None] * 0.8
            if face is not None:
                Q = face(Q)
            if body:
                Q = self.off_body(Q, body)
            d = unit(Q - P) * 0.5 + d * 0.5
            Q = P + unit(Q - P) * ds[:, None]
            C.append(Q)
            P = Q
        return self.relax(np.stack(C, 1), smooth)

    @staticmethod
    def relax(C, n):
        """꺾인 데를 폄. 두 번 넘게는 귀 아래(어깨 둘레)만 — 정수리까지 펴면 머리통 속으로 꺼짐"""
        for i in range(n):
            k = 0.5 if i < 2 else 0.5 * sm(1.60, 1.55, C[:, 1:-1, 1])[..., None]
            C[:, 1:-1] = C[:, 1:-1] * (1 - k) + (C[:, :-2] + C[:, 2:]) * k / 2
        return C

    @staticmethod
    def straight(C, lim=0.55):
        """꺾인 가닥은 버림"""
        e = unit(np.diff(C, axis=1))
        return ((e[:, 1:] * e[:, :-1]).sum(-1) > lim).all(1)

    @staticmethod
    def ears(C):
        """귀를 지나는 가닥인가"""
        x, y, z = np.abs(C[..., 0]), C[..., 1] - EYE_Y, C[..., 2]
        return ((x > 0.066) & (y < 0.026 + 0.2 * (z + 0.01)) & (y > -0.050) & (z > -0.036) & (z < 0.014)).any(1)

    def off_body(self, P, m):
        P, m = P.copy(), np.broadcast_to(np.asarray(m, float), len(P))
        for _ in range(2):
            i = np.where(P[:, 1] < 1.54)[0]
            if not len(i):
                break
            d = self.H.torso(P[i]) - m[i]
            k = i[d < 0]
            if not len(k):
                break
            P[k] = P[k] + np.clip(-d[d < 0], 0, 0.03)[:, None] * unit(grad(self.H.torso, P[k], 0.006))
        return P

    def strands(self, G, GR, n, rng, clump=0.7, thick=0.008, weight=None, lenv=(0.8, 1.05), side=None, roots=None, fray=0.0015, near=3, cp=1.3):
        """안내선 G(m, K, 3) 둘레로 n가닥. side: 자리 → 편(가르마 양쪽이 섞이지 않게)"""
        R = roots or self.sample(n, rng, weight)
        n = len(R.P)
        m, K = G.shape[:2]
        D = np.linalg.norm(R.P[:, None] - G[None, :, 0], axis=-1)
        if side is not None:
            D = D + 9.0 * (side(R.P)[:, None] != side(GR.P)[None])
        o = np.argsort(D, 1)[:, :near]
        w = 1 / (np.take_along_axis(D, o, 1) + 0.004) ** 2
        w = w / w.sum(1, keepdims=True)
        v = np.linspace(0, 1, K)
        rel = G - G[:, :1]
        off = R.P - G[o[:, 0], 0]
        C = R.P[:, None] + (rel[o] * w[..., None, None]).sum(1)
        tight = G[o[:, 0]] + off[:, None] * (1 - 0.72 * v)[None, :, None]  # 끝으로 갈수록 한 타래로
        c = (clump * v**cp)[None, :, None] * rng.uniform(0.55, 1.25, n)[:, None, None].clip(0, 1.15)
        C = C * (1 - c) + tight * c
        # 길이 차이: 안내선의 앞쪽만 씀
        k = rng.uniform(*lenv, n)
        q = np.clip(k[:, None] * v[None], 0, 1) * (K - 1)
        i = np.minimum(q.astype(int), K - 2)
        f = (q - i)[..., None]
        r = np.arange(n)[:, None]
        C = C[r, i] * (1 - f) + C[r, i + 1] * f
        # 층: 겉(1)과 속(0)
        lay = rng.random(n) ** 0.8
        N = self.normals(C)
        C = C + N * (thick * lay[:, None] * sm(0.0, 0.35, v)[None] + 0.001)[..., None]
        C = C + rng.normal(0, 1, (n, 1, 3)) * fray * (v[None, :, None] ** 1.5)
        return C, lay, k

    def normals(self, C):
        """겉에서 본 부드러운 법선: 정수리는 공처럼, 귀 아래는 기둥처럼"""
        y = C[..., 1]
        c = A(0 * y, np.minimum(y, 1.655), -0.018 + 0 * y)
        d = C - c
        d[..., 0] *= 1.15
        return unit(d)

    def cards(self, C, w, lay, rng, cells=None, tip=0.45, tilt=0.25, tone=None, dark=0.34, root=0.26, v0=0.0):
        n, K = C.shape[:2]
        v = np.linspace(0, 1, K)
        T = unit(np.gradient(C, axis=1))
        N = self.normals(C)
        B = unit(np.cross(N, T))
        r = rng.normal(0, tilt, n)[:, None, None]
        B2 = B * np.cos(r) + N * np.sin(r)
        W = (np.broadcast_to(w, (n,))[:, None] * (1 - (1 - tip) * v**1.6))[..., None]
        P = np.stack([C - B2 * W / 2, C + B2 * W / 2], 2)
        Nn = unit(np.stack([N - B * 0.28, N + B * 0.28], 2))
        cell = rng.integers(0, 7, n) if cells is None else np.asarray(cells)[rng.integers(0, len(cells), n)]
        fl = rng.random(n) < 0.5
        u0, u1 = (cell + 0.02) / 8, (cell + 0.98) / 8
        U = np.stack([np.where(fl, u1, u0), np.where(fl, u0, u1)], 1)
        v0 = np.broadcast_to(v0, (n,))[:, None]
        UV = np.stack([np.broadcast_to(U[:, None], (n, K, 2)), np.repeat((v0 + (1 - v0) * v[None])[..., None], 2, 2)], -1)
        ao = np.clip(1 - dark * (1 - lay)[:, None] - root * (1 - sm(0, 0.35, v))[None], 0.15, 1)
        t = rng.uniform(0, 1, n) if tone is None else tone
        a = (np.arange(n)[:, None] * (K * 2) + np.arange(K - 1)[None] * 2).reshape(-1)
        idx = np.stack([np.stack([a, a + 1, a + 3], 1), np.stack([a, a + 3, a + 2], 1)], 1).reshape(-1, 3)
        r2 = lambda M: np.repeat(M[:, :, None], 2, 2).reshape((-1,) + M.shape[2:])
        return dict(pos=P.reshape(-1, 3), nor=Nn.reshape(-1, 3), tan=r2(T), uv=UV.reshape(-1, 2), tone=np.repeat(t, K * 2), ao=r2(ao), idx=idx, v=np.tile(np.repeat(v, 2), n))

    # ── 남자
    def make(self, st, sex):
        self.dist = self.H.dist
        rng = np.random.default_rng(sum(map(ord, st + sex)))
        return getattr(self, "st_" + st)(rng, sex)

    def st_part(self, rng, sex):
        """가르마펌: 앞머리를 가운데 조금 옆에서 갈라 볼륨 있게 넘김"""
        px = 0.010
        side = lambda P: np.where(P[:, 0] > px, 1.0, -1.0)
        W = lambda x, y, z, hl, sx: 0.8 + 1.3 * sm(0.03, 0.08, y) * sm(-0.06, 0.03, z) + 1.0 * np.exp(-((hl / 0.010) ** 2)) * (z > 0.02)
        R = self.sample(330, rng, W)
        s = side(R.P)
        top = sm(0.030, 0.070, R.y)
        fr = sm(-0.045, 0.030, R.z) * top
        L = 0.022 + 0.034 * top + 0.066 * fr
        L = np.minimum(L, 0.011 + R.hl * 0.75 + 0.10 * top) * rng.uniform(0.92, 1.08, len(s))
        w1 = lambda v: A(s * (0.75 + 0.35 * np.sin(np.pi * v) - 0.35 * v), 0.95 - 3.1 * min(v * 1.25, 1), 0.60 - 0.95 * v)
        w2 = lambda v: A(0 * s, -1.0 + 0 * s, -0.40 + 0 * s + 0.30 * sm(-0.03, 0.05, R.z))
        hold = lambda P, v: 0.0045 + top * (0.006 + 0.020 * fr * np.sin(np.pi * min(1, 0.12 + v * 0.80)) + 0.004 * fr)
        crown = lambda P: unit(P - np.array([0.012, EYE_Y + 0.112, -0.062])) + A(0 * s, -0.45 + 0 * s, 0 * s)
        def want(P, v):
            f = fr[:, None]
            m = (top * (1 - fr))[:, None]
            return w1(v) * f + crown(P) * m + w2(v) * (1 - f - m)
        d0 = R.n * 0.9 + A(s * 0.5, 0.15 + 0 * s, 0.35 * fr) * fr[:, None] + (1 - top)[:, None] * A(0 * s, -1.3 + 0 * s, -0.4 + 0 * s)
        G = self.trace(R, L, 12, want, d0, lambda v: 0.0015 + (0.004 + 0.013 * fr) * top * np.sin(np.pi * min(1, v * 0.95 + 0.06)) ** 0.8, stiff=0.42, body=0, hold=hold)
        G = self.wave(G, 0.0045 * (0.3 + fr), 0.062, rng, a=0.35)
        C, lay, k = self.strands(G, R, 1700, rng, clump=0.72, thick=0.0060, weight=W, side=side)
        return self.short_cards(C, lay, rng, 0.0046)

    def short_cards(self, C, lay, rng, a=0.0050, tip=0.38, var=0.3):
        k = ~self.ears(C) & self.straight(C, 0.2)
        C, lay = C[k], lay[k]
        L = np.linalg.norm(np.diff(C, axis=1), axis=-1).sum(1)
        return [self.cards(C, self.fine(C, a) * rng.uniform(1 - var, 1 + var, len(C)), lay, rng, tip=tip, tilt=0.15, v0=0.34 * sm(0.034, 0.016, L), root=0.20)]

    @staticmethod
    def fine(C, a=0.0056, b=0.0092):
        """짧은 타래일수록 가늘게 (넓으면 비늘처럼 보임)"""
        L = np.linalg.norm(np.diff(C, axis=1), axis=-1).sum(1)
        return a + (b - a) * sm(0.025, 0.065, L)

    def st_short(self, rng, sex):
        """남: 댄디컷 (가마에서 앞으로 흘러 이마를 살짝 덮음) / 여: 숏컷 (옆으로 흐르는 앞머리, 뒷목은 짧게)"""
        m = sex == "male"
        Wh = np.array([0.014, EYE_Y + 0.110, -0.066])
        W = lambda x, y, z, hl, sx: 0.8 + 1.0 * sm(0.03, 0.08, y) + 1.2 * np.exp(-((hl / 0.012) ** 2)) * (z > 0.02)
        R = self.sample(340, rng, W)
        top = sm(0.025, 0.070, R.y)
        fr = sm(-0.02, 0.045, R.z) * sm(0.02, 0.05, R.y)
        sd = sm(0.045, 0.070, np.abs(R.x)) * (1 - fr)
        s = np.sign(R.x)
        sweep = -0.55 if m else -0.95
        L = 0.030 + 0.028 * top + (0.018 if m else 0.034) * fr
        L = np.minimum(L, (0.012 if m else 0.018) + R.hl * (1.05 if m else 1.3) + 0.075 * top + 0.05 * fr) * rng.uniform(0.9, 1.1, len(s))
        dn = A(0 * s, -1 + 0 * s, 0 * s)
        def want(P, v):
            r = unit(P - Wh)
            f = fr[:, None]
            w = r * 0.9 + dn * (0.35 + 0.9 * (1 - top))[:, None]
            w = w * (1 - f) + f * A(sweep * (0.6 + 0.7 * v) + 0 * s, 0.10 - 1.7 * v + 0 * s, 1.0 - 0.9 * v + 0 * s)
            return w + sd[:, None] * A(0 * s, -0.5 + 0 * s, -0.40 + 0 * s)
        d0 = R.n * (0.75 + 0.3 * top)[:, None] + unit(R.P - Wh) * 0.7 + dn * (0.9 * (1 - top))[:, None]
        G = self.trace(R, L, 11, want, d0, lambda v: 0.0015 + (0.004 + 0.007 * top + 0.004 * fr) * np.sin(np.pi * min(1, v * 0.95 + 0.08)) ** 0.8, stiff=0.42, body=0, hold=lambda P, v: 0.005 + 0.010 * top + 0.007 * fr * np.sin(np.pi * v))
        G = self.wave(G, 0.0022 * (0.4 + fr), 0.055, rng, a=0.4)
        C, lay, k = self.strands(G, R, 1800, rng, clump=0.80, thick=0.0065, weight=W, lenv=(0.74, 1.05))
        return self.short_cards(C, lay, rng, 0.0048)

    def st_spiky(self, rng, sex):
        """리젠트: 옆은 짧게, 앞머리는 위로 세워 뒤로 넘김"""
        W = lambda x, y, z, hl, sx: 0.7 + 1.5 * sm(0.035, 0.07, y) + 1.6 * np.exp(-((hl / 0.010) ** 2)) * (z > 0.03)
        R = self.sample(330, rng, W)
        top = sm(0.040, 0.068, R.y) * sm(0.062, 0.045, np.abs(R.x) - 0.35 * np.maximum(R.y - 0.05, 0))
        fr = sm(-0.05, 0.05, R.z) * top
        s = R.x / 0.05
        L = 0.012 + 0.030 * top + 0.045 * fr
        L = np.minimum(L, 0.007 + R.hl * 0.42 + 0.09 * top) * rng.uniform(0.9, 1.1, len(s))
        def want(P, v):
            f = top[:, None]
            up = A(0.25 * s + 0.12, 0.95 - 1.5 * v + 0 * s, 0.35 - 2.2 * v + 0 * s)
            return up * f + (1 - f) * A(0.12 * s, -0.75 + 0 * s, -0.75 + 0 * s)
        d0 = R.n * 0.7 + A(0 * s, 0.7 * top - 0.5 * (1 - top), 0.35 * fr - 0.6 * (1 - top))
        G = self.trace(R, L, 11, want, d0, lambda v: 0.0012 + (0.006 + 0.016 * fr) * top * np.sin(np.pi * min(1, v * 0.85 + 0.05)) ** 0.7, stiff=0.38, body=0, hold=lambda P, v: 0.0035 + top * (0.009 + 0.018 * fr * np.sin(np.pi * min(1, v * 0.9 + 0.08))))
        G = self.wave(G, 0.0018 * top, 0.06, rng, a=0.3)
        C, lay, k = self.strands(G, R, 1900, rng, clump=0.62, thick=0.0055, weight=W, lenv=(0.80, 1.04))
        return self.short_cards(C, lay, rng, 0.0040)

    def st_buzz(self, rng, sex):
        R = self.sample(2400, rng, None, 0.002)
        n = len(R.P)
        L = np.minimum(0.0070, 0.003 + R.hl * 0.12) * rng.uniform(0.8, 1.2, n)
        d = unit(R.n * 0.75 + A(0.1 * R.x, -0.55 + 0 * R.x, 0.25 * sm(-0.02, 0.05, R.z) - 0.2))
        v = np.linspace(0, 1, 3)
        C = R.P[:, None] - R.n[:, None] * 0.001 + d[:, None] * (L[:, None] * v)[..., None]
        return [self.cards(C, 0.0065, np.full(n, 0.8), rng, tip=0.8, cells=[2, 3, 5], root=0.05, tilt=0.1)]

    def coil(self, R, L, rad, turns, rng, n_out=0.9, K=16, droop=0.0):
        """한 가닥씩 도르르 말린 곱슬"""
        n = len(L)
        t = np.linspace(0, 1, K)
        ax = unit(R.n * n_out + rng.normal(0, 0.28, (n, 3)) + A(0 * L, -droop + 0 * L, 0 * L))
        e = unit(np.cross(ax, rng.normal(0, 1, (n, 3))))
        f = np.cross(ax, e)
        ph = rng.uniform(0, 6.28, n)[:, None] + 6.2832 * (turns * rng.choice([-1, 1], n))[:, None] * t
        r = (rad * rng.uniform(0.7, 1.3, n))[:, None] * sm(0.0, 0.25, t)
        dr = A(0 * L, -1 + 0 * L, 0 * L)[:, None] * (droop * L[:, None] * t**2)[..., None]
        return R.P[:, None] + ax[:, None] * (L[:, None] * t)[..., None] + e[:, None] * (r * np.cos(ph))[..., None] + f[:, None] * (r * np.sin(ph))[..., None] + dr

    def st_curl(self, rng, sex):
        """짧은 곱슬: 옆은 짧게 깎고(페이드) 위는 도르르"""
        W = lambda x, y, z, hl, sx: 0.35 + 1.6 * sm(0.02, 0.06, y)
        R = self.sample(1500, rng, W, 0.002)
        top = sm(0.015, 0.060, R.y) * sm(0.0, 0.018, R.hl)
        L = 0.005 + 0.027 * top * rng.uniform(0.55, 1.15, len(top))
        C = self.coil(R, L, 0.0010 + 0.0036 * top, 0.6 + 1.7 * top, rng)
        lay = rng.random(len(L))
        lay = np.clip(0.25 + 0.75 * np.linalg.norm(C[:, -1] - R.P, axis=1) / 0.03, 0, 1)
        return [self.cards(C, 0.0052 * rng.uniform(0.8, 1.3, len(C)), lay, rng, tip=0.8, tilt=0.8, cells=[0, 1, 4, 6], dark=0.5, root=0.4)]

    # ── 여자
    def wave(self, C, amp, lam, rng, a=0.3, phase=None):
        """옆으로 물결: 이웃끼리 비슷한 박자"""
        n, K = C.shape[:2]
        T = unit(np.gradient(C, axis=1))
        N = self.normals(C)
        B = unit(np.cross(N, T))
        s = np.concatenate([np.zeros((n, 1)), np.cumsum(np.linalg.norm(np.diff(C, axis=1), axis=-1), 1)], 1)
        ph = (phase if phase is not None else 14 * C[:, 0, 0] + 9 * C[:, 0, 2]) + rng.normal(0, 0.45, n)
        u = s / np.maximum(s[:, -1:], 1e-6)
        k = np.broadcast_to(amp, (n,))[:, None] * sm(a, min(1, a + 0.4), u) * rng.uniform(0.7, 1.3, n)[:, None]
        q = 6.2832 * s / lam + ph[:, None]
        return C + B * (k * np.sin(q))[..., None] + N * (0.7 * k * np.cos(q))[..., None]

    @staticmethod
    def frame(P, lift=0.0):
        """얼굴 앞은 비켜 옆으로: 눈 높이에서 잰 y마다 최소 너비"""
        y, z = P[:, 1] - EYE_Y, P[:, 2]
        xf = np.interp(y, [-0.17, -0.125, -0.10, -0.06, -0.02, 0.02, 0.045, 0.060], [0.028, 0.045, 0.058, 0.0695, 0.0735, 0.0715, 0.058, 0.0]) + lift
        k = sm(0.0, 0.03, z)
        x = np.abs(P[:, 0])
        Q = P.copy()
        Q[:, 0] = np.where(P[:, 0] >= 0, 1, -1) * np.where((x < xf) & (k > 0), x + (xf - x) * k, x)
        return Q

    @staticmethod
    def fall(R, s, c=0.0):
        """가르마는 정수리까지만. 뒤통수는 좌우로 갈라지지 않고 제자리에서 곧게 떨어짐"""
        b = sm(-0.030, -0.070, R.P[:, 2])
        return s * (1 - b) + np.clip((R.P[:, 0] - c * 0.4) / 0.060, -0.8, 0.8) * b

    @staticmethod
    def side3(px):
        return lambda P: np.where(P[:, 2] < -0.055, 0.0, np.where(P[:, 0] > px, 1.0, -1.0))

    def st_long(self, rng, sex, wav=0.0, px=0.004, end=1.27, vol=0.0):
        self.dist = self.H.dist_ear
        side = lambda P: np.where(P[:, 0] > px, 1.0, -1.0)
        W = lambda x, y, z, hl, sx: 0.5 + 1.4 * np.exp(-(((sx - px) / 0.016) ** 2)) * (y > 0.05) + 1.1 * np.exp(-((hl / 0.012) ** 2)) * (z > -0.02) + 0.9 * np.exp(-((sx / 0.030) ** 2)) * (z < -0.045)
        R = self.sample(420, rng, W)
        s = side(R.P)
        q = self.fall(R, s, px)
        ft = sm(82, 58, R.th)  # 어깨 앞으로 내려올 것
        L = (R.P[:, 1] - end) + 0.055 + 0.03 * sm(0.05, 0.1, R.y)
        L = L * rng.uniform(0.94, 1.05, len(s)) - 0.035 * ft * rng.random(len(s))
        def want(P, v):
            y = P[:, 1] - EYE_Y
            on = sm(-0.02, 0.07, y)
            w = A(q * (1.25 * on), -0.35 - 1.2 * (1 - on), 0.10 * ft * on - 0.32 * (1 - ft) * on)
            low = sm(-0.05, -0.12, y)
            return w + A(-q * 0.05 * low, 0 * s, (0.30 * ft - 0.10 * (1 - ft)) * low)
        d0 = R.n * 0.55 + A(q * 0.9, 0.05 + 0 * s, 0.12 * ft)
        K = 25 if wav else 17
        vl = 0.0085 + vol
        hold = lambda P, v: np.where(P[:, 1] > EYE_Y - 0.03, 0.013 + vol * 1.3, np.where(P[:, 1] > EYE_Y - 0.10, 0.030 + vol * 2, 9.0))
        G = self.trace(R, L, K, want, d0, lambda v: 0.0015 + vl * sm(0.0, 0.14, v), stiff=0.50, face=lambda P: self.frame(P), body=0.014, hold=hold, smooth=14)
        if wav:
            G = self.wave(G, wav, 0.135, rng, a=0.28, phase=1.4 * s + 4 * R.z / 0.1)
            G = self.push(G, 0.005)
        C, lay, k = self.strands(G, R, 980 if wav else 1250, rng, clump=0.80 if wav else 0.45, thick=0.012, weight=W, side=self.side3(px), lenv=(0.80, 1.04), cp=1.1)
        C = self.relax(self.push(C, 0.006), 1 if wav else 3)
        k = self.straight(C)
        C, lay = C[k], lay[k]
        out = [self.cards(C, (0.0155 if wav else 0.0135) * rng.uniform(0.75, 1.25, len(C)), lay, rng, tip=0.55)]
        return out

    def push(self, C, m):
        """머리·어깨 속으로 들어간 데를 밖으로"""
        S = C.shape
        Q = C.reshape(-1, 3).copy()
        i = np.where(Q[:, 1] > 1.42)[0]
        D = self.dist(Q[i])
        k = i[D < 0.0015]
        if len(k):
            Q[k] = Q[k] + unit(grad(self.dist, Q[k], 0.005)) * np.maximum(0.002 - D[D < 0.0015], 0)[:, None]
        Q = self.off_body(Q, m)
        return Q.reshape(S)

    def st_wave(self, rng, sex):
        return self.st_long(rng, sex, wav=0.017, px=0.022, end=1.30, vol=0.005)

    def st_bob(self, rng, sex):
        """턱선 단발: 옆가르마, 끝은 안으로 말림"""
        self.dist = self.H.dist_ear
        px = 0.020
        side = lambda P: np.where(P[:, 0] > px, 1.0, -1.0)
        W = lambda x, y, z, hl, sx: 0.6 + 1.4 * np.exp(-(((sx - px) / 0.016) ** 2)) * (y > 0.05) + 1.1 * np.exp(-((hl / 0.012) ** 2)) * (z > -0.02) + 0.9 * np.exp(-((sx / 0.030) ** 2)) * (z < -0.045)
        R = self.sample(420, rng, W)
        s = side(R.P)
        q = self.fall(R, s, px)
        ft = sm(82, 58, R.th)
        end = 1.505 - 0.010 * ft
        L = np.maximum(R.P[:, 1] - end, 0.02) + 0.045 * sm(0.03, 0.1, R.y) + 0.014
        def want(P, v):
            y = P[:, 1] - EYE_Y
            on = sm(-0.02, 0.07, y)
            curl = sm(-0.075, -0.115, y)
            nx = unit(A(P[:, 0], 0 * s, P[:, 2] + 0.02))
            return A(q * 1.25 * on, -0.30 - 1.1 * (1 - on), 0.12 * ft * on - 0.32 * (1 - ft) * on) - nx * (0.95 * curl)[:, None]
        d0 = R.n * 0.6 + A(q * 0.9, 0.08 + 0 * s, 0.12 * ft)
        G = self.trace(R, L, 14, want, d0, lambda v: 0.0015 + 0.0115 * sm(0.0, 0.16, v) + 0.004 * sm(0.4, 0.8, v), stiff=0.50, face=lambda P: self.frame(P, 0.001), body=0.006, hold=lambda P, v: np.where(P[:, 1] > EYE_Y - 0.02, 0.018, 0.036), smooth=5)
        C, lay, k = self.strands(G, R, 1250, rng, clump=0.42, thick=0.011, weight=W, side=self.side3(px), lenv=(0.88, 1.03), cp=1.1)
        C = self.relax(self.push(C, 0.003), 2)
        k = self.straight(C)
        C, lay = C[k], lay[k]
        return [self.cards(C, 0.013 * rng.uniform(0.75, 1.25, len(C)), lay, rng, tip=0.65)]

    def bangs(self, rng, n=60, width=0.036, end=0.020, w=0.0085):
        """시스루 앞머리: 성기게 이마로"""
        R = self.sample(n, rng, lambda x, y, z, hl, sx: np.exp(-((x / width) ** 4)) * np.exp(-(((hl - 0.012) / 0.009) ** 2)) * (z > 0.03), 0.0005)
        L = np.maximum(R.y - end, 0.02) + 0.020 + rng.uniform(-0.005, 0.005, len(R.x)) + 0.22 * np.abs(R.x)
        want = lambda P, v: A(R.x * (3 + 9 * v), 0.10 - 1.9 * min(1, v * 1.6) + 0 * R.x, 0.55 - 0.75 * v + 0 * R.x)
        C = self.trace(R, L, 10, want, R.n * 0.7 + A(R.x * 3, 0.10 + 0 * R.x, 0.3 + 0 * R.x), lambda v: 0.0045 + 0.006 * np.sin(np.pi * v) ** 0.7, stiff=0.5, body=0, hold=lambda P, v: 0.0065 + 0.009 * np.sin(np.pi * min(1, v * 0.8 + 0.1)))
        return self.cards(C, w * rng.uniform(0.7, 1.2, len(C)), 0.5 + 0.5 * rng.random(len(C)), rng, cells=[2, 3, 5], tip=0.5, root=0.25)

    def framing(self, rng, L=0.115, n=26, x0=0.050):
        """옆머리 몇 가닥 (애교머리)"""
        R = self.sample(n, rng, lambda x, y, z, hl, sx: np.exp(-(((x - x0) / 0.006) ** 2)) * np.exp(-((hl / 0.006) ** 2)) * (z > 0.02), 0.0003)
        s = np.where(R.x > 0, 1.0, -1.0)
        want = lambda P, v: A(s * (0.35 - 0.55 * v), -0.75 - 0.5 * v + 0 * s, 0.22 - 0.30 * v + 0 * s)
        C = self.trace(R, L * rng.uniform(0.75, 1.1, len(s)), 13, want, R.n * 0.6 + A(s * 0.2, -0.3 + 0 * s, 0.3 + 0 * s), lambda v: 0.0025 + 0.005 * np.sin(np.pi * v), stiff=0.5, face=lambda P: self.frame(P, -0.010), body=0.004, hold=lambda P, v: 0.012 + 0.03 * v * v)
        C = self.wave(C, 0.0035, 0.075, rng, a=0.4, phase=0 * s)
        return self.cards(C, 0.0075 * rng.uniform(0.7, 1.2, len(C)), rng.random(len(C)), rng, cells=[2, 3, 5], tip=0.35)

    def gather(self, rng, tie, n=1000, lift=0.0045):
        """머리를 모아 묶는 데(tie)까지"""
        W = lambda x, y, z, hl, sx: 0.45 + 2.2 * np.exp(-((hl / 0.012) ** 2))
        R = self.sample(320, rng, W, 0.0005)
        tie = np.asarray(tie, float)
        far = np.linalg.norm(R.P - tie, axis=1)
        def want(P, v):
            t = unit(tie - P)
            f = (sm(0.0, 0.05, R.z) * (1 - v))[:, None]
            return t + f * A(0.15 * R.x / 0.05, 0.55 + 0 * R.x, 0 * R.x)
        G = self.trace(R, far * 1.16, 11, want, R.n * 0.55 + unit(tie - R.P) * 0.9, lambda v: 0.0015 + lift * np.sin(np.pi * min(1, v + 0.05)) ** 0.6, stiff=0.5, body=0)
        # 끝을 묶는 자리에 모음
        v = np.linspace(0, 1, 11)[None, :, None]
        G = G + (tie + (G[:, -1:] - tie) * 0.12 - G[:, -1:]) * v**3
        C, lay, k = self.strands(G, R, n, rng, clump=0.25, thick=0.0045, weight=W, lenv=(0.98, 1.0), fray=0.0004)
        k = ~self.ears(C)
        C, lay = C[k], lay[k]
        return self.cards(C, 0.0115 * rng.uniform(0.75, 1.25, len(C)), lay, rng, tip=0.5, dark=0.25)

    def tail(self, rng, tie, n=230, L=0.36, wav=0.010):
        s = np.linspace(0, 1, 16)
        tie = np.asarray(tie, float)
        c = tie + np.stack([0 * s, 0.022 * np.sin(np.minimum(s * 9, 3.14)) - L * np.maximum(s - 0.10, 0) ** 1.12, -0.002 - 0.074 * np.sin(np.minimum(s * 4.6, 1.57)) + 0.026 * s], 1)
        rad = 0.010 + 0.021 * np.sin(np.pi * np.minimum(s * 1.15 + 0.05, 1)) ** 0.8 + 0.004 * (1 - s)
        a, dep = rng.uniform(0, 6.2832, n), rng.random(n) ** 0.6
        t = unit(np.gradient(c, axis=0))
        x = np.array([1.0, 0, 0])
        b = unit(np.cross(t, x))
        o = np.cos(a)[:, None, None] * x + np.sin(a)[:, None, None] * b[None]
        C = c[None] + o * (rad[None] * (0.25 + 0.75 * dep[:, None]))[..., None]
        q = 6.2832 * s * L / 0.12
        C[..., 0] += wav * sm(0.15, 0.6, s) * np.sin(q + rng.normal(0, 0.35, n)[:, None])
        C[..., 2] += 0.6 * wav * sm(0.15, 0.6, s) * np.cos(q + rng.normal(0, 0.35, n)[:, None])
        C = C * 1.0
        C[:, :, 1] += rng.uniform(-0.02, 0.03, n)[:, None] * s
        m = self.cards(C, 0.0125 * rng.uniform(0.75, 1.25, n), dep, rng, tip=0.45, dark=0.45)
        N = np.repeat(unit(o), 2, 1).reshape(-1, 3)
        m["nor"] = unit(N * 0.8 + np.repeat(self.normals(C), 2, 1).reshape(-1, 3) * 0.4)
        return m

    def wrap(self, rng, c, ax, r=0.0135, w=0.010, n=46):
        """묶은 자리를 머리카락으로 한 바퀴 감아 끈을 가림"""
        ax = unit(np.asarray(ax, float))
        u = unit(np.cross(ax, [1.0, 0, 0]))
        x = np.cross(u, ax)
        a = rng.uniform(0, 6.2832, n)[:, None] + np.linspace(0, 2.4, 9)[None]
        o = np.cos(a)[..., None] * x + np.sin(a)[..., None] * u
        h = rng.uniform(-w, w, n)
        C = np.asarray(c, float) + o * (r * np.sqrt(1 - 0.35 * (h / w) ** 2))[:, None, None] + ax * h[:, None, None]
        m = self.cards(C, 0.0075, rng.random(n), rng, tip=0.9, dark=0.5)
        m["nor"] = np.repeat(unit(o), 2, 1).reshape(-1, 3)
        return m

    def st_pony(self, rng, sex):
        tie = (0, 1.722, -0.116)
        t = self.tail(rng, tie)
        t["sway"] = t["v"] * 1.0
        b = self.wrap(rng, (0, 1.729, -0.128), (0, 0.45, -1))
        b["sway"] = np.full(len(b["pos"]), 0.05)
        return [self.gather(rng, tie), t, b, self.bangs(rng), self.framing(rng)]

    def st_bun(self, rng, sex):
        tie = (0, 1.700, -0.122)
        n, K = 260, 14
        c = np.array([0, 1.703, -0.150])
        dep = rng.random(n) ** 0.7
        ph = rng.uniform(0, 6.2832, n)[:, None] + np.linspace(0, 2.6, K)[None]
        lat = np.arccos(rng.uniform(-0.95, 0.95, n))[:, None] + 0.35 * np.sin(np.linspace(0, 3, K) + rng.uniform(0, 6, (n, 1)))
        R = 0.037 * (0.72 + 0.28 * dep[:, None])
        ax = np.stack([np.sin(lat) * np.cos(ph), np.sin(lat) * np.sin(ph), -np.cos(lat) * 0.82], -1)
        C = c + ax * R[..., None]
        m = self.cards(C, 0.012, dep, rng, tip=0.9, dark=0.5)
        m["nor"] = np.repeat(unit(ax), 2, 1).reshape(-1, 3)
        m["sway"] = np.full(len(m["pos"]), 0.06)  # 0이 아니면 모자 뒤로 나와도 안 잘림 (human.ts)
        return [self.gather(rng, tie), m, self.framing(rng, 0.105, 16, 0.060)]  # 이마를 드러낸 올림머리

    def st_curly(self, rng, sex):
        """볼륨 곱슬: 어깨 위까지 풍성하게"""
        W = lambda x, y, z, hl, sx: 0.7 + 1.0 * np.exp(-((hl / 0.015) ** 2))
        R = self.sample(1500, rng, W, 0.0005)
        n = len(R.x)
        s = self.fall(R, np.where(R.x > 0.008, 1.0, -1.0))
        L = (0.072 + 0.040 * sm(0.03, -0.05, R.y) + 0.012 * sm(-0.02, -0.08, R.z)) * rng.uniform(0.55, 1.1, n)
        fr = sm(0.02, 0.06, R.z)
        want = lambda P, v: R.n * (0.9 - 0.8 * v) + A(s * (0.55 + 0.35 * fr), 0.35 - 1.7 * v + 0 * s, -0.55 * fr)
        G = self.trace(R, L, 20, want, R.n + A(s * 0.35, 0.3 + 0 * s, -0.3 * fr), lambda v: 0.002 + 0.02 * v, stiff=0.3, face=lambda P: self.frame(P, 0.002), body=0.004)
        T = unit(np.gradient(G, axis=1))
        e = unit(np.cross(T, rng.normal(0, 1, (n, 1, 3))))
        f = np.cross(T, e)
        t = np.linspace(0, 1, 20)
        ph = rng.uniform(0, 6.28, n)[:, None] + 6.2832 * (L / 0.042 * rng.choice([-1, 1], n))[:, None] * t
        r = (0.0072 * rng.uniform(0.7, 1.3, n))[:, None] * sm(0.0, 0.25, t)
        C = G + e * (r * np.cos(ph))[..., None] + f * (r * np.sin(ph))[..., None]
        k = C[..., 1].min(1) > 1.475
        C, L = C[k], L[k]
        n = len(C)
        d = self.H.dist(C[:, 10])
        return [self.cards(C, 0.0068 * rng.uniform(0.8, 1.3, n), np.clip(d / 0.05, 0, 1), rng, tip=0.8, tilt=0.8, cells=[0, 1, 4, 6], dark=0.6, root=0.35)]
