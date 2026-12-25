"""사진 속 여섯 사람의 머리 모양 (groom.py의 도구로). 타래를 가늘고 촘촘하게, 잔머리를 몇 올 띄움."""
import numpy as np
from sdf import grad
from face import EYE_Y, sm, fbm
from groom import A, Groom, unit


def thin(C, K):
    """마디 수를 K로 줄임 (길이를 따라 고르게)"""
    q = np.linspace(0, C.shape[1] - 1, K)
    i = np.minimum(q.astype(int), C.shape[1] - 2)
    f = (q - i)[None, :, None]
    return C[:, i] * (1 - f) + C[:, i + 1] * f


class Coif(Groom):
    mold = None  # 사진 윤곽에 맞추는 함수 (photohair.py)

    def cards(self, C, w, lay, rng, **k):
        if self.mold:
            n = len(C)
            C, keep = self.mold(C)
            pick = lambda x: x[keep] if isinstance(x, np.ndarray) and x.shape[:1] == (n,) else x
            C, w, lay = C[keep], pick(w), pick(lay)
            k = {a: pick(b) for a, b in k.items()}
        return super().cards(C, w, lay, rng, **k)

    def wisps(self, G, GR, n, rng, w=0.0016, off=0.004, **k):
        """겉으로 뜬 잔머리 몇 올"""
        C, lay, _ = self.strands(G, GR, n, rng, clump=0.1, thick=0.007, fray=off, **k)
        v = np.linspace(0, 1, C.shape[1])
        C = C + self.normals(C) * (rng.uniform(0.0, 1.0, len(C))[:, None] ** 2 * off * 1.6 * v[None])[..., None]
        C = thin(C[self.straight(C, 0.2)], 8 if C.shape[1] < 20 else 14)
        return self.cards(C, w * rng.uniform(0.7, 1.6, len(C)), np.full(len(C), 1.0), rng, cells=[5], tip=0.5, root=0.1)

    # ── 남자
    def st_side(self, rng, sex):
        """옆가르마 앞머리: 오른쪽 이마 위에서 갈라, 넓은 쪽 앞머리가 이마를 가로질러 눈썹까지"""
        px = -0.020
        side = lambda P: np.where(P[:, 0] > px + 0.10 * np.maximum(0, -0.01 - P[:, 2]), 1.0, -1.0)
        W = lambda x, y, z, hl, sx: 0.8 + 1.3 * sm(0.03, 0.08, y) * sm(-0.06, 0.03, z) + 1.2 * np.exp(-((hl / 0.010) ** 2)) * (z > 0.02) + 1.3 * np.exp(-(((sx - px) / 0.010) ** 2)) * (z > 0) * (y > 0.05)
        R = self.sample(460, rng, W)
        s = side(R.P)
        big = s > 0
        t = np.abs(R.x - px)
        top = sm(0.026, 0.066, R.y)
        fr = sm(-0.050, 0.030, R.z) * top
        L = 0.026 + 0.036 * top + fr * np.where(big, 0.066 - 0.45 * np.maximum(R.x - 0.02, 0), 0.050)
        L = np.minimum(L, 0.013 + R.hl * 0.85 + 0.11 * top) * rng.uniform(0.90, 1.08, len(s))
        near = 1 - sm(0.004, 0.026, t) * 0.75  # 가르마 옆은 낮게
        w1 = lambda v: A(s * (np.where(big, 0.62, 0.70) + 0.35 * np.sin(np.pi * v) - 0.30 * v), 0.62 - 2.7 * min(v * 1.2, 1) + 0 * s, np.where(big, 0.85, 0.60) - 1.0 * v)
        crown = lambda P: unit(P - np.array([0.006, EYE_Y + 0.112, -0.062])) + A(0 * s, -0.45 + 0 * s, 0 * s)
        w2 = lambda v: A(0 * s, -1.0 + 0 * s, -0.34 + 0.34 * sm(-0.03, 0.05, R.z))

        def want(P, v):
            f, m = fr[:, None], (top * (1 - fr))[:, None]
            return w1(v) * f + crown(P) * m + w2(v) * (1 - f - m)

        d0 = R.n * (0.85 - 0.25 * near)[:, None] + A(s * (0.25 + 0.5 * near), 0.10 + 0 * s, 0.40 * fr) * fr[:, None] + (1 - top)[:, None] * A(0 * s, -1.3 + 0 * s, -0.35 + 0 * s)
        up = 0.0045 + top * (0.007 + 0.0125 * fr) * (1 - 0.45 * near)
        G = self.trace(R, L, 13, want, d0, lambda v: 0.0015 + up * np.sin(np.pi * min(1, v * 0.92 + 0.07)) ** 0.75, stiff=0.40, body=0, hold=lambda P, v: 0.0045 + up * (0.35 + 1.1 * np.sin(np.pi * min(1, v * 0.85 + 0.10))))
        G = self.wave(G, 0.0024 * (0.3 + fr), 0.075, rng, a=0.35)
        C, lay, _ = self.strands(G, R, 2700, rng, clump=0.74, thick=0.0058, weight=W, side=side, lenv=(0.80, 1.05), cp=1.7)
        return self.short_cards(C, lay, rng, 0.0036, tip=0.30, b=0.0062) + [self.wisps(G, R, 70, rng, side=side, weight=W)]

    def st_swept(self, rng, sex):
        """쓸어 올린 머리: 앞머리를 들어 한쪽 뒤로 넘김. 옆은 귀 위까지 자연스럽게"""
        W = lambda x, y, z, hl, sx: 0.8 + 1.3 * sm(0.035, 0.07, y) + 1.6 * np.exp(-((hl / 0.010) ** 2)) * (z > 0.02)
        R = self.sample(460, rng, W)
        n = len(R.x)
        top = sm(0.034, 0.066, R.y) * sm(0.074, 0.050, np.abs(R.x) - 0.35 * np.maximum(R.y - 0.05, 0))
        fr = sm(-0.05, 0.045, R.z) * top
        sd = np.sign(R.x)
        L = 0.028 + 0.030 * top + 0.030 * fr
        L = np.minimum(L, 0.010 + R.hl * 0.8 + 0.10 * top) * rng.uniform(0.85, 1.12, n)
        q = 0.5 + 0.5 * np.sin(R.x * 95 + 1.2)  # 갈래마다 조금씩 다른 쪽

        def want(P, v):
            f = top[:, None]
            up = A(0.55 + 0.45 * v + 0.35 * (q - 0.5), 1.05 - 1.9 * v, 0.30 - 1.9 * v - 0.3 * (1 - fr))
            dn = A(0.10 * sd, -0.95 + 0 * sd, -0.55 + 0.25 * sm(0.0, 0.05, R.z))
            return up * f + (1 - f) * dn

        d0 = R.n * 0.75 + A(0.25 * top, 0.75 * top - 0.6 * (1 - top), 0.30 * fr - 0.4 * (1 - top))
        up = 0.004 + (0.007 + 0.016 * fr + 0.004 * (q - 0.5)) * top
        G = self.trace(R, L, 12, want, d0, lambda v: 0.0015 + up * np.sin(np.pi * min(1, v * 0.85 + 0.05)) ** 0.7, stiff=0.36, body=0, hold=lambda P, v: 0.0050 + up * (0.4 + 1.0 * np.sin(np.pi * min(1, v * 0.9 + 0.08))))
        G = self.wave(G, 0.0030 * (0.35 + top), 0.052, rng, a=0.3)
        C, lay, _ = self.strands(G, R, 2700, rng, clump=0.78, thick=0.0065, weight=W, lenv=(0.72, 1.06), cp=1.5, fray=0.0022)
        return self.short_cards(C, lay, rng, 0.0037, tip=0.30, b=0.0060) + [self.wisps(G, R, 110, rng, off=0.007, weight=W)]

    def st_fade(self, rng, sex):
        """짧은 페이드: 위는 1cm 남짓 곱슬, 옆·뒤는 살이 비치게 깎음"""
        W = lambda x, y, z, hl, sx: 0.25 + 1.8 * sm(0.022, 0.055, y)
        R = self.sample(3600, rng, W, 0.0012)
        top = sm(0.020, 0.062, R.y)
        e = sm(0.0, 0.010, R.hl)
        L = (0.0028 + 0.0125 * top * rng.uniform(0.6, 1.15, len(top))) * (0.45 + 0.55 * e)
        C = self.coil(R, L, 0.0006 + 0.0019 * top * e, 0.5 + 1.5 * top, rng, K=8)
        lay = np.clip(0.30 + 0.70 * np.linalg.norm(C[:, -1] - R.P, axis=1) / 0.014, 0, 1)
        return [self.cards(C, (0.0030 + 0.0010 * top) * rng.uniform(0.8, 1.3, len(C)), lay, rng, tip=0.8, tilt=0.8, cells=[0, 1, 4, 6], dark=0.45, root=0.35, v0=0.12)]

    def short_cards(self, C, lay, rng, a=0.0050, tip=0.38, var=0.3, b=0.0092):
        k = ~self.ears(C) & self.straight(C, 0.2)
        C, lay = thin(C[k], 8), lay[k]
        L = np.linalg.norm(np.diff(C, axis=1), axis=-1).sum(1)
        return [self.cards(C, self.fine(C, a, b) * rng.uniform(1 - var, 1 + var, len(C)), lay, rng, tip=tip, tilt=0.15, v0=0.34 * sm(0.034, 0.016, L), root=0.20)]

    # ── 여자
    def flow(self, rng, px, end, front, amp, lam, vol, n=1650, width=0.0092, lenv=(0.72, 1.04), a=0.30, clump=0.82, jag=0.05):
        """긴 머리: 가르마에서 갈라 흘러내리는 굵은 물결. end(편) 끝 높이, front(편, 각도) 어깨 앞으로 올 정도"""
        self.dist = self.H.dist_ear
        side = lambda P: np.where(P[:, 0] > px, 1.0, -1.0)
        W = lambda x, y, z, hl, sx: 0.5 + 1.8 * np.exp(-(((sx - px) / 0.013) ** 2)) * (y > 0.05) + 1.2 * np.exp(-((hl / 0.012) ** 2)) * (z > -0.02) + 0.9 * np.exp(-((sx / 0.030) ** 2)) * (z < -0.045)
        R = self.sample(520, rng, W)
        s = side(R.P)
        q = self.fall(R, s, px)
        ft = front(s, R.th)
        L = (R.P[:, 1] - end(s)) + 0.055 + 0.03 * sm(0.05, 0.1, R.y)
        L = L * rng.uniform(1 - jag, 1.03, len(s))
        t = np.abs(R.x - px)

        def want(P, v):
            y = P[:, 1] - EYE_Y
            on = sm(-0.02, 0.07, y)
            w = A(q * (1.20 * on), -0.35 - 1.2 * (1 - on), 0.12 * ft * on - 0.32 * (1 - ft) * on)
            low = sm(-0.05, -0.12, y)
            return w + A(-q * 0.05 * low, 0 * s, (0.30 * ft - 0.12 * (1 - ft)) * low)

        d0 = R.n * (0.35 + 0.35 * sm(0.0, 0.02, t))[:, None] + A(q * 0.9, 0.05 + 0 * s, 0.12 * ft)
        vl = 0.0085 + vol * sm(0.0, 0.03, t)
        G = self.trace(R, L, 27, want, d0, lambda v: 0.0015 + vl * sm(0.0, 0.14, v), stiff=0.50, face=lambda P: self.frame(P), body=0.014,
                       hold=lambda P, v: np.where(P[:, 1] > EYE_Y - 0.03, 0.013 + vol * 1.3, np.where(P[:, 1] > EYE_Y - 0.10, 0.030 + vol * 2, 9.0)), smooth=14)
        G = self.wave(G, amp, lam, rng, a=a, phase=1.4 * s + 5.5 * R.z / 0.1 + 2.0 * np.sin(R.x * 60))
        G = self.push(G, 0.005)
        k = dict(weight=W, side=self.side3(px), cp=1.1)
        C, lay, _ = self.strands(G, R, n, rng, clump=clump, thick=0.012, lenv=lenv, **k)
        C = self.relax(self.push(C, 0.006), 1)
        ok = self.straight(C)
        C, lay = thin(C[ok], 16), lay[ok]
        return [self.cards(C, width * rng.uniform(0.6, 1.4, len(C)), lay, rng, tip=0.40), self.wisps(G, R, 150, rng, w=0.0020, off=0.008, **k)]

    def st_sweep(self, rng, sex):
        """긴 웨이브: 한쪽은 어깨 앞으로 길게, 다른 쪽은 어깨 뒤로"""
        return self.flow(rng, 0.004, lambda s: np.where(s > 0, 1.245, 1.33), lambda s, th: np.where(s > 0, sm(112, 84, th), sm(66, 48, th) * 0.8), 0.014, 0.150, 0.006, jag=0.10)

    def st_mid(self, rng, sex):
        """가운데 가르마 중간 길이 웨이브: 양쪽 다 쇄골 아래까지"""
        return self.flow(rng, 0.003, lambda s: 1.375 + 0 * s, lambda s, th: sm(100, 74, th), 0.0165, 0.098, 0.009, n=1700, a=0.22, jag=0.16, clump=0.86)

    def st_coils(self, rng, sex):
        """굵은 곱슬: 옆가르마에서 부풀어 어깨까지 돌돌"""
        px = 0.022
        W = lambda x, y, z, hl, sx: 0.7 + 1.0 * np.exp(-((hl / 0.015) ** 2))
        R = self.sample(1250, rng, W, 0.0005)
        n = len(R.x)
        s = self.fall(R, np.where(R.x > px, 1.0, -1.0), px)
        t = sm(0.0, 0.03, np.abs(R.x - px))
        L = (0.088 + 0.050 * sm(0.03, -0.05, R.y) + 0.014 * sm(-0.02, -0.08, R.z)) * rng.uniform(0.62, 1.08, n)
        fr = sm(0.02, 0.06, R.z)
        want = lambda P, v: R.n * (0.75 - 0.75 * v) + A(s * (0.60 + 0.35 * fr), 0.30 - 1.75 * v + 0 * s, -0.55 * fr)
        G = self.trace(R, L, 24, want, R.n * (0.4 + 0.6 * t)[:, None] + A(s * 0.55, 0.25 + 0 * s, -0.3 * fr), lambda v: 0.002 + (0.008 + 0.016 * t) * min(1, v * 2.2), stiff=0.3, face=lambda P: self.frame(P, 0.002), body=0.004)
        T = unit(np.gradient(G, axis=1))
        # 가까운 뿌리끼리 같은 고리로 (타래져 보이게)
        k = 420
        c = R.P[rng.choice(n, k, replace=False)]
        g = np.argmin(np.linalg.norm(R.P[:, None] - c[None], axis=-1), 1)
        sg, p0, rr = rng.choice([-1, 1], k)[g], rng.uniform(0, 6.28, k)[g], rng.uniform(0.75, 1.25, k)[g]
        e = unit(np.cross(T, unit(rng.normal(0, 1, (k, 1, 3)))[g]))
        f = np.cross(T, e)
        v = np.linspace(0, 1, 24)
        ph = (p0 + rng.normal(0, 0.35, n))[:, None] + 6.2832 * (L / 0.034 * sg)[:, None] * v
        r = (0.0062 * rr * rng.uniform(0.8, 1.2, n))[:, None] * sm(0.02, 0.22, v)
        C = G + e * (r * np.cos(ph))[..., None] + f * (r * np.sin(ph))[..., None]
        ok = C[..., 1].min(1) > 1.44
        C = C[ok]
        d = self.H.dist(C[:, 12])
        return [self.cards(C, 0.0058 * rng.uniform(0.7, 1.35, len(C)), np.clip(d / 0.05, 0, 1), rng, tip=0.75, tilt=0.8, cells=[0, 1, 2, 4, 6], dark=0.62, root=0.35)]
