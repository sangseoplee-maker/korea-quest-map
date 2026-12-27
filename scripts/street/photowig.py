"""옆·뒤에서 본 머리도 사진 그대로: 앞·옆·뒤 세 사진의 머리 윤곽을 모두 채우는 둥근 겉면(머리통 + 숱)을 세우고, 그 위에 옆·뒤 사진의 머릿결과 투명도를 펴 바름.
  photo/<id>s.*(옆)·<id>b.*(뒤): 사진·마스크·사진기 자리(npz: R, t, f, box). 옆 사진은 한쪽만 있어 반대쪽은 거울로."""
import os
import numpy as np
from scipy import ndimage as ni
from PIL import Image
from photo import find, tolin, sm, lum, grab
from photohair import Relief, matte, tosrgb, unit
from face import EYE_Y, hairline

CC = np.array([0, EYE_Y + 0.040, -0.020])


class Cam:
    pass


class View(Relief):
    """옆(s)·뒤(b) 사진 한 장"""

    def __init__(self, i, t):
        z = np.load(find(i + t + ".npz"))
        c = Cam()
        c.R, c.t, c.f, c.box = z["R"], z["t"], float(z["f"]), z["box"]
        self.z = z
        super().__init__(c, i + t)


class Flip:
    """좌우를 뒤집은 사진"""

    def __init__(self, v):
        self.v, self.a = v, v.a
        self.k = np.array([-1, 1, 1])

    def cam(self, P, o):
        return self.v.cam(P * self.k, o)

    def uncam(self, uv, d, o):
        return self.v.uncam(uv, d, o) * self.k

    def __getattr__(self, n):
        return getattr(self.v, n)


def eye_of(v, o):
    c = -v.ph.R.T @ v.ph.t + o
    return c * (v.k if isinstance(v, Flip) else 1)


def cast(O, D, T, far=False):
    """O에서 D로 쏜 줄이 삼각형 T(n, 3, 3)와 만나는 (가장 먼) 거리, 없으면 0"""
    out = np.zeros(len(D))
    e1, e2 = T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]
    for k in range(0, len(D), 400):
        d, s = D[k : k + 400, None], O[k : k + 400, None] - T[None, :, 0]
        p = np.cross(d, e2[None])
        det = (e1[None] * p).sum(-1)
        det = np.where(np.abs(det) < 1e-12, 1e-12, det)
        u = (s * p).sum(-1) / det
        q = np.cross(s, e1[None])
        v = (d * q).sum(-1) / det
        t = (e2[None] * q).sum(-1) / det
        t = np.where((u >= -1e-4) & (v >= -1e-4) & (u + v <= 1.0001) & (t > 0), t, 0)
        out[k : k + 400] = t.max(1)
    return out


class Wig:
    def __init__(self, front, side, back, o, skull, bottom, short=None, th0=0.0, step=0.0085, fill=0):
        """front: Relief, side·back: View, skull: 귀 뺀 머리·목 삼각형, bottom: 머리카락 맨 아래 높이, short: 짧은 머리의 두께 한도"""
        self.o, self.short, self.fill = o, short, fill
        self.vs, self.kind = [front], ["f"]
        if side:
            self.vs += [side, Flip(side)]
            self.kind += ["s", "s"]
        if back:
            self.vs.append(back)
            self.kind.append("b")
            if not short:  # 비스듬히 찍힌 뒷모습은 안 보이는 쪽을 거울로 채움
                self.vs.append(Flip(back))
                self.kind.append("m")
        self.T = skull
        self.pts = skull.reshape(-1, 3)
        self.hull(bottom, th0, step)

    # ── 윤곽 → 접하는 평면 → 겉면
    def planes(self):
        """머리 위쪽: 사진마다 윤곽에 닿는 평면 (법선, 머리 가운데에서 거리)"""
        N, Hh, w = [], [], []
        for v, k in zip(self.vs, self.kind):
            C = eye_of(v, self.o)
            c0, d = v.cam(CC[None], self.o)
            c0, d = c0[0], d[0]
            a = v.a[: int(np.clip(c0[1] + 60, 10, v.a.shape[0]))]
            yy, xx = np.nonzero(a[::3, ::3] > 0.6)
            q = np.stack([xx, yy], 1) * 3.0 - c0
            m = v.mask[: len(a)]
            fy, fx = np.nonzero(m[::3, ::3, 1] > 0.5)
            qf = np.stack([fx, fy], 1) * 3.0 - c0
            for t in np.radians(np.arange(0, 181, 7.5)):
                e = np.array([np.cos(t), -np.sin(t)])
                r = np.quantile(q @ e, 0.9965)
                if len(qf) and (qf @ e).max() > r:  # 얼굴이 더 바깥이면 머리 윤곽이 아님
                    continue
                p = c0 + e * r
                X = v.uncam(np.stack([p, p + np.array([-e[1], e[0]]) * 100]), np.array([d, d]), self.o)
                if p[0] < 4 or p[0] > v.a.shape[1] - 5:
                    continue
                n = unit(np.cross(X[0] - C, X[1] - C))
                n = n * np.sign(n @ (X[0] - CC))
                N.append(n)
                Hh.append(n @ (C - CC))
                w.append(0.22 if k == "s" else 0.5 if k == "m" else 1.0)  # 옆은 한쪽 사진뿐이라 양쪽 다 덜 믿음
        return np.array(N), np.array(Hh), np.array(w)

    def rows(self, y):
        """아래쪽: 높이 y마다 사진 속 머리 양 끝 → (법선 각 psi, 축에서 거리)"""
        out = []
        for v, k in zip(self.vs, self.kind):
            C = eye_of(v, self.o)
            A = np.array([0, y, CC[2]])
            c, d = v.cam(A[None], self.o)
            r = int(round(c[0, 1]))
            if r < 3 or r > v.a.shape[0] - 4:
                continue
            on = np.flatnonzero((v.a[max(0, r - 8) : r + 9] > 0.55).mean(0) > 0.35)
            if len(on) < 6:
                continue
            for u, s in ((on[0], -1), (on[-1], 1)):
                if u < 4 or u > v.a.shape[1] - 5:
                    continue
                X = v.uncam(np.array([u, r], float), d[0], self.o)
                g = (X - C)[[0, 2]]
                g = g / np.linalg.norm(g)
                n = np.array([g[1], -g[0]])
                h = n @ (C - A)[[0, 2]]
                side = (np.array([X[0], X[2]]) - A[[0, 2]]) @ n
                if side < 0:
                    n, h = -n, -h
                if k == "s" and n[1] > 0.25:
                    continue
                out.append((np.arctan2(n[0], n[1]), h, k))
        return out

    def hull(self, bottom, th0, step):
        # 머리통의 받침 함수
        ph = np.radians(np.arange(0, 91, 6.0))
        G = np.concatenate([np.stack([np.cos(p) * np.sin(t), np.full_like(t, np.sin(p)), np.cos(p) * np.cos(t)], 1) for p in ph for t in [np.radians(np.arange(0, 360, max(6.0, 6.0 / max(np.cos(p), 0.05))))]])
        S = self.pts[self.pts[:, 1] > EYE_Y - 0.03] - CC
        sup = lambda n: np.max(n @ S.T, axis=1)
        N, Hh, Wp = self.planes()
        e = np.clip(Hh - sup(N), 0.0015, 0.10)
        dot = G @ N.T
        k = lambda a: np.exp((dot - 1) / (1 - np.cos(np.radians(a))))
        w = (k(13) + 1e-3 * k(40) + 1e-7) * Wp
        eg = (w @ e) / w.sum(1)
        hg = sup(G) + eg
        print("   hull thick mm", (np.quantile(e, [0, 0.25, 0.5, 0.75, 1]) * 1000).round(1))
        # 도는 각: 뒤가 가운데, 앞은 th0까지
        nth = 97 if step > 0.008 else 129
        th = np.radians(np.linspace(th0, 360 - th0, nth))
        self.th = th
        nu = int(round(0.17 / step))
        fu = np.radians(np.linspace(89.0, 0, nu, endpoint=False))
        Du = np.stack([np.cos(fu)[:, None] * np.sin(th), np.sin(fu)[:, None] * np.ones(nth), np.cos(fu)[:, None] * np.cos(th)], -1)
        dd = Du.reshape(-1, 3) @ G.T
        ru = np.where(dd > 0.08, hg / np.maximum(dd, 0.08), 9).min(1)
        rsu = cast(np.tile(CC, (len(dd), 1)), Du.reshape(-1, 3), self.T)
        # 아래쪽
        yl = np.arange(CC[1], bottom, -step)
        psi = np.radians(np.arange(0, 360, 3.0))
        Np = np.stack([np.sin(psi), 0 * psi, np.cos(psi)], 1)
        dot = Np @ N.T
        w = (np.exp((dot - 1) / (1 - np.cos(np.radians(13)))) + 1e-3 * np.exp((dot - 1) / (1 - np.cos(np.radians(40)))) + 1e-7) * Wp
        heq = sup(Np)
        e0 = (w @ e) / w.sum(1)
        E = []
        for y in yl:
            q = self.rows(y)
            if not q:
                E.append(E[-1] if E else e0)
                continue
            a, h, kd = np.array([x[0] for x in q]), np.array([x[1] for x in q]), [x[2] for x in q]
            ei = h - np.interp(a, psi, heq, period=2 * np.pi)
            if not self.short:  # 같은 쪽을 본 사진끼리 다르면 넓은 쪽으로 (목에서 잘록해지지 않게)
                ei = ei + 0.7 * (np.where(np.cos(a[:, None] - a[None]) > 0.92, ei[None], -9).max(1) - ei)
            c = np.cos(psi[:, None] - a[None])
            w = np.array([0.35 if x == "s" else 0.5 if x == "m" else 1.0 for x in kd]) * np.exp((c - 1) / (1 - np.cos(np.radians(24)))) + 1e-3 * np.exp((c - 1) / (1 - np.cos(np.radians(60)))) + 1e-7
            E.append((w @ ei) / w.sum(1))
        E = np.array(E)
        t = sm(0.0, 0.035, CC[1] - yl)[:, None]
        E = ni.gaussian_filter1d(e0 * (1 - t) + E * t, 1.6, axis=0, mode="nearest")
        hl = np.maximum(heq + E, 0.03)
        cs = np.cos(psi[None] - th[:, None])
        rl = np.where(cs[None] > 0.12, hl[:, None] / np.maximum(cs, 0.12)[None], 9).min(-1)
        Dl = np.stack([np.sin(th), 0 * th, np.cos(th)], 1)
        A = np.stack([0 * yl, yl, 0 * yl + CC[2]], 1)
        rsl = cast(np.repeat(A, nth, 0), np.tile(Dl, (len(yl), 1)), self.T).reshape(len(yl), nth)
        r = np.concatenate([ru.reshape(nu, nth), rl])
        rs = np.concatenate([rsu.reshape(nu, nth), rsl])
        # 귀 구멍처럼 빗맞은 칸은 이웃 값으로 (안 그러면 그 자리만 머리가 불쑥 나옴)
        v = (rs > 0).astype(float)
        g = lambda x: ni.gaussian_filter(x, 2.5, mode=("nearest", "wrap"))
        q = g(v)
        print("   miss", int((v == 0).sum()), "of", v.size)
        rs = np.where((v == 0) & (q > 0.15), g(rs * v) / np.maximum(q, 1e-6), rs)
        O = np.concatenate([np.tile(CC, (nu, nth, 1)), np.repeat(A[:, None], nth, 1)])
        D = np.concatenate([Du, np.tile(Dl, (len(yl), 1, 1))])
        # 옆 사진에서 살과 만나는 앞쪽은 머리통에 붙임
        az = np.pi - np.abs(th - np.pi)
        low = np.concatenate([sm(np.radians(60), np.radians(25), fu), np.ones(len(yl))])[:, None]
        near = (1 - sm(np.radians(62), np.radians(100), az))[None] * low * (rs > 0)
        P0 = O + D * rs[..., None]
        t0 = 0.0025 + 0.004 * sm(0, 0.03, hairline(P0))
        sv = self.vs[1] if "s" in self.kind else None
        if sv:
            hm = ni.gaussian_filter(ni.minimum_filter(sv.a, 15), 14)
        q = np.full(rs.shape, 0.35) if not sv else np.maximum(*[sm(0.35, 0.8, grab(hm[..., None], v.cam(P0.reshape(-1, 3), self.o)[0])[..., 0]) * sm(-0.1, 0.25, np.sign(k_) * P0.reshape(-1, 3)[:, 0] / 0.05 + 0.2) for v, k_ in ((sv, -np.sign(eye_of(sv, self.o)[0]) * -1), (self.vs[2], -np.sign(eye_of(sv, self.o)[0])))]).reshape(rs.shape)
        room = ni.gaussian_filter(q, 1.2, mode="nearest") * 0.024 * sm(-0.004, 0.02, P0[..., 1] - EYE_Y - 0.015)  # 옆 사진에 앞머리가 보이는 데는 숱만큼 띄움
        r = r * (1 - near) + np.minimum(r, rs + t0 + 0.004 + room) * near
        if self.short:
            r = np.where(rs > 0, np.minimum(r, rs + 0.002 + self.short * sm(-0.004, 0.055, hairline(P0) + 0.012)), r)
        r = np.maximum(r, np.where(rs > 0, rs + t0, 0))
        r = ni.gaussian_filter(r, (0.8, 0.9), mode="nearest")
        r = np.maximum(r, np.where(rs > 0, rs + t0 * 0.8, 0))
        self.P = O + D * r[..., None]
        self.nu, self.yl = nu, yl

    def tuck(self, P, cam):
        """앞 판을 겉면 밖으로 부풀지 않게: 앞 사진기 눈길을 따라 뒤로 밀어 겉면에 맞춤 (앞에서 본 모습은 그대로)"""
        R = np.linalg.norm(self.P[: self.nu] - CC, axis=-1)
        ph = np.linspace(89.0, 0, self.nu, endpoint=False)

        def out(X):
            d = X - CC
            r = np.linalg.norm(d, axis=1)
            el = np.degrees(np.arcsin(np.clip(d[:, 1] / r, -1, 1)))
            t = np.mod(np.arctan2(d[:, 0], d[:, 2]), 2 * np.pi)
            i = np.interp(-el, -ph, np.arange(self.nu))
            j = np.interp(t, self.th, np.arange(len(self.th)))
            return r - ni.map_coordinates(R, [i, j], order=1, mode="nearest") - 0.0015

        D = unit(P - cam)
        T = np.arange(0, 0.0601, 0.0015)
        E = np.stack([out(P + D * t) for t in T])
        i = np.where((E <= 0).any(0), (E <= 0).argmax(0), E.argmin(0))  # 겉면을 비껴가는 눈길은 가장 가까이 스치는 데로
        s = T[i]
        s = s * sm(-0.004, 0.022, P[:, 1] - CC[1])
        print("   tuck mm", (np.quantile(s, [0.5, 0.9, 1]) * 1000).round(1))
        P = P + D * s[:, None]
        if self.short:  # 짧은 머리: 사진 속 윤곽이 머리통보다 조금 넓어 옆이 들뜨는 것을 붙임
            d = P - CC
            r = np.linalg.norm(d, axis=1)
            over = np.clip(out(P) - 0.001, 0, 0.02) * sm(-0.012, 0.01, P[:, 1] - CC[1])
            P = CC + d * ((r - over) / r)[:, None]
        return P

    def normals(self):
        P = self.P
        N = unit(np.cross(np.gradient(P, axis=0), np.gradient(P, axis=1)))
        c = np.stack([0 * P[..., 1], np.minimum(P[..., 1], CC[1]), 0 * P[..., 1] + CC[2]], -1)
        N = np.where(((P - c) * N).sum(-1, keepdims=True) < 0, -N, N)
        N[0] = [0, 1, 0]
        return N

    # ── 사진 입히기
    def strands(self, hi, W_, P):
        """사진에 비스듬히 걸려 결이 뭉개진 데에 같은 높이의 또렷한 가닥 결을 옮겨 옴"""
        L = lum(hi)
        w = hi.shape[1]
        g = lambda x, k: ni.gaussian_filter(x, k, mode=("nearest", "wrap"))
        E = np.sqrt(g((L - g(L, 9)) ** 2, 26))  # 결의 세기
        full = np.quantile(E[(P[..., 1] < 1.70) & (sum(W_) > 1e-6)], 0.80)
        need = sm(0.80, 0.42, E / full)
        out, tot = np.zeros_like(hi), np.full(L.shape, 1e-9)
        for s in (0.09, -0.09, 0.17, -0.17, 0.26, -0.26, 0.37):
            k = int(w * s)
            q = g(np.minimum(np.roll(E, k, 1) / full, 1.0) ** 10, 18)
            out += np.roll(hi, k, 1) * q[..., None]
            tot += q
        return hi + (out / tot[..., None] - hi * 0.3) * (need * sm(1.735, 1.69, P[..., 1]))[..., None]

    def bake(self, px, tgt):
        """→ 그림 (선형 rgb, 투명도). px: 1m에 몇 픽셀, tgt: 맞출 머리 빛깔(앞 사진의 가운데값)"""
        ny, nx = self.P.shape[:2]
        arc = np.linalg.norm(np.diff(self.P, axis=0), axis=-1).mean(1)
        Lh = arc.sum()
        w, h = 1280, int(round(Lh * px / 64) * 64)
        # 세로는 고른 줄 간격
        gy, gx = np.meshgrid(np.linspace(0, ny - 1, h), np.linspace(0, nx - 1, w), indexing="ij")
        at = lambda M: np.stack([ni.map_coordinates(M[..., k], [gy, gx], order=1, mode="nearest") for k in range(3)], -1)
        P, N = at(self.P), unit(at(self.normals()))
        col, al, ws, wcs = np.zeros((h, w, 3)), np.zeros((h, w)), np.full((h, w), 1e-6), np.full((h, w), 1e-12)
        az = np.abs(np.arctan2(N[..., 0], N[..., 2]))
        low = sm(CC[1], CC[1] - 0.05, P[..., 1])
        C_, W_ = [], []
        for v, k in zip(self.vs, self.kind):
            c = tolin(v.texture()[..., :3])
            c = c * np.clip(tgt / np.median(c[v.a > 0.95], 0), 0.5, 1.8)
            uv, d = v.cam(P, self.o)
            e = unit(eye_of(v, self.o) - P)
            f = (N * e).sum(-1)
            H, Wd = v.a.shape
            ins = sm(2, 26, uv[..., 0]) * sm(2, 26, Wd - 3 - uv[..., 0]) * sm(2, 26, H - 3 - uv[..., 1]) * (uv[..., 1] > 1)
            wt = sm(0.05, 0.62, f) ** 2 * ins + 1e-5 * (f > 0.02) * ins
            if k == "s":
                wt = wt * (1 - 0.75 * sm(1.75, 2.3, az)) * (1 - (0.999 * sm(1.36, 1.62, az) if self.short else 0.97 * sm(1.62, 2.0, az)) * low)
            if k == "m":
                wt = wt * 0.05
            if k == "f":
                ff = f
                if getattr(self, "lost", None) is not None:  # 햇빛에 날아간 데는 앞 사진을 안 씀
                    wt = wt * (1 - 0.9999 * np.clip(grab(self.lost[..., None], uv)[..., 0] * 1.6, 0, 1))
            # 정수리처럼 비스듬히 보인 데는 윤곽 끝의 바랜 몇 픽셀 대신 조금 안쪽을 읽음
            dt = ni.distance_transform_edt(v.a > 0.7)
            ds = ni.gaussian_filter(np.minimum(dt, 40), 3)
            gv, gu = np.gradient(ds)
            g2 = grab(np.stack([gu, gv, dt], -1), uv)
            up = sm(0.012, 0.035, hairline(P))
            mv = np.maximum(16 - g2[..., 2], 0) * up
            uvc = uv + unit(g2[..., :2]) * mv[..., None]
            s = np.concatenate([grab(c, uvc), grab(v.a[..., None], uv)], -1)
            wt = wt ** 1.6
            wc = wt * (s[..., 3] ** 2 + 1e-4)
            C_.append(s[..., :3])
            W_.append(wc)
            al += s[..., 3] * wt
            ws += wt
        al = np.clip((al / ws - 0.30) / 0.42, 0, 1)
        # 빛깔 잇기: 큰 밝기 얼룩은 넓게 섞고(사진마다 다른 햇빛), 가는 결은 좁게 섞음
        lp, cv = [], []
        for c, wc in zip(C_, W_):
            m = (wc > 1e-7) * np.minimum(wc * 50, 1) + 1e-9
            q = ni.gaussian_filter(m, 42, mode=("nearest", "wrap"))
            L = np.stack([ni.gaussian_filter(np.log(np.maximum(c[..., j], 1e-4)) * m, 42, mode=("nearest", "wrap")) / np.maximum(q, 1e-9) for j in range(3)], -1)
            lp.append(L)
            cv.append(q)
        # 겹친 데에서 옆 → 뒤 차례로 밝기를 앞 사진에 맞춤
        g = [np.zeros(3)] * len(self.vs)
        nb = self.kind.index("b") if "b" in self.kind else -1
        for a_, b_ in ((0, 1), (0, 2), (1, 3)) if len(self.vs) > 3 else ((0, 1), (0, 2))[: len(self.vs) - 1]:
            t = np.minimum(cv[a_], cv[b_])
            if b_ == nb:
                t2 = np.minimum(cv[2], cv[3])
                d = ((lp[1] + g[1] - lp[3]) * t[..., None] + (lp[2] + g[2] - lp[3]) * t2[..., None]).reshape(-1, 3).sum(0) / max((t + t2).sum(), 1e-9)
            else:
                d = ((lp[a_] - lp[b_]) * t[..., None]).reshape(-1, 3).sum(0) / max(t.sum(), 1e-9)
            g[b_] = np.clip(d, -0.9, 0.9)
        if len(g) > 4:
            g[4] = g[3]
        if len(g) < 4:
            g = g + [np.zeros(3)] * (4 - len(g))
        print("   gain", [np.exp(x).round(2).tolist() for x in g[1:]])
        # 앞 사진만 유난히 어둡거나 밝으면 앞 판도 절반쯤 따라옴
        self.shift = np.clip(-0.5 * (g[1] + g[3]) / 2, -0.35, 0.45)
        g = [x + self.shift for x in g]
        wide = [ni.gaussian_filter(wc ** 0.6, 60, mode=("nearest", "wrap")) + 1e-9 for wc in W_]
        ref = np.log(np.maximum(tgt, 1e-4)) + self.shift
        low = sum((ref + (l + x - ref) * 0.75) * w_[..., None] for l, x, w_ in zip(lp, g, wide)) / sum(wide)[..., None]
        if self.short and self.short < 0.015:  # 바짝 깎은 머리: 햇빛 얼룩은 줄이고 짧은 곱슬 결을 더함
            low = ref + (low - ref) * 0.30
        hi = sum(np.clip(np.log(np.maximum(c, 1e-4)) - l, -2, 1.6) * w_[..., None] for c, l, w_ in zip(C_, lp, W_)) / (sum(W_) + 1e-12)[..., None]
        if not self.short:
            hi = self.strands(hi, W_, P)
        self.hi = hi
        col = np.exp(low + hi * (1.55 if self.short else 1.75))
        md = float(lum(np.maximum(tgt, 1e-4)[None])[0])
        if md < 0.06:  # 검은 머리: 가장자리에 묻은 하늘·건물 빛은 머리 빛깔로 누름
            q = lum(col) / md
            col = col * (np.minimum(q, 2.6 + 0.8 * np.tanh(np.maximum(q - 2.6, 0) / 2)) / np.maximum(q, 1e-6))[..., None]
        print("   dark", round(md, 4))
        al = np.where(ws < 3e-6, 0, al)
        hl = hairline(P)
        al = np.maximum(al, sm(0.032, 0.050, hl))
        if self.short:  # 귀 바로 뒤·아래는 살
            al = al * np.maximum(np.maximum(sm(-0.020, -0.006, hl), sm(np.radians(106), np.radians(122), az)), sm(np.radians(86), np.radians(78), az))
        if self.short and self.short < 0.015:  # 옆·뒤로 갈수록 살이 비치게 깎은 머리: 아래쪽은 살갗 그림이 맡음
            rng = np.random.default_rng(5)
            n_ = lambda k: (lambda x: x / x.std())(ni.gaussian_filter(rng.standard_normal((h, w)), k, mode=("nearest", "wrap")))
            curl = n_(1.4) * 0.65 + n_(2.8) * 0.75
            col = col * np.minimum(1, 0.030 / np.maximum(lum(col), 1e-5))[..., None]  # 해에 바랜 데
            col = col * np.exp(np.clip(curl, -2, 2.2) * 0.34)[..., None] + np.array([0.012, 0.0088, 0.0066]) * sm(0.5, 1.8, curl)[..., None]
            al = al * sm(0.40, 0.60, sm(0.002, 0.056, hl) + 0.17 * curl * sm(0.075, 0.045, hl))
        if self.fill:  # 뒷모습 사진이 없는 사람: 머리털 자리 전체를 채우고 끝은 가닥이 만듦
            azp = np.degrees(np.pi - np.abs(np.interp(gx, np.arange(nx), self.th) - np.pi))
            y = P[..., 1]
            hang = sm(self.fill - 0.004, self.fill + 0.010, y) if self.fill > 1 else 0 * y
            seen = np.clip(sum(W_) * 40, 0, 1) if "s" in self.kind else 0 * y
            q = np.maximum(sm(0.001, 0.010, hl) * sm(60, 72, azp), hang * sm(92, 104, azp))
            al = np.maximum(al * np.where(azp > 60, np.maximum(seen, sm(0.0, 0.006, hl)), 1), q * (1 - 0.0 * seen))
        al0 = al
        if not self.short and not self.fill:  # 옆·뒤 가운데 뚫린 작은 틈을 메움
            m = (al > 0.5).astype(np.float32)
            m = np.concatenate([m[:, -80:], m, m[:, :80]], 1)
            m = ni.gaussian_filter(ni.minimum_filter(ni.maximum_filter(m, 75), 75), 4)[:, 80:-80]
            t = np.arctan2(P[..., 0], P[..., 2])
            yb = self.yl[-1] + 0.150 + 0.030 * np.sin(t * 23) + 0.022 * np.sin(t * 57 + 1) + 0.014 * np.sin(t * 131 + 2)
            m = m * sm(1.55, 1.85, az) * sm(0.0, 0.014, P[..., 1] - yb)  # 끝은 가닥가닥
            al = np.maximum(al, m)
            # 뒤 사진에 안 보여 거울로 채운 쪽의 머리 끝: 뭉툭하지 않게 가닥가닥
            wm = sm(0.5, 0.95, W_[self.kind.index("m")] / (sum(W_) + 1e-12)) if "m" in self.kind else 0 * al
            t = np.arctan2(P[..., 0], P[..., 2])
            yb = self.yl[-1] + 0.075 + 0.020 * np.sin(t * 23) + 0.016 * np.sin(t * 57 + 1) + 0.010 * np.sin(t * 131 + 2)
            al = al * (1 - wm * (1 - sm(0.0, 0.022, P[..., 1] - yb)))
            # 비스듬히 스쳐 가로로 번진 얼룩과 떨어져 떠 있는 조각은 지움 (머리 결은 세로)
            k = lambda x: ni.maximum_filter1d(ni.minimum_filter1d(x, 31, axis=0, mode="nearest"), 31, axis=0, mode="nearest")
            al = np.where(P[..., 1] < 1.60, np.minimum(al, k(al) + 0.12), al)
            lab, n_ = ni.label(np.concatenate([al, al], 1) > 0.35)
            big = np.bincount(lab.ravel())[1:]
            ok = np.concatenate([[False], big > big.max() * 0.04])[lab]
            ok = ok[:, :w] | ok[:, w:]
            al = al * ni.gaussian_filter(ni.maximum_filter(ok.astype(np.float32), 9), 2)
            # 귀 바로 뒤에서 목 옆까지: 옆 사진과 뒤 사진 사이로 목이 비치던 데
            azp = np.degrees(np.pi - np.abs(np.interp(gx, np.arange(nx), self.th) - np.pi))
            hz_ = 3.0 * np.sin(P[..., 1] * 420) + 2.0 * np.sin(P[..., 1] * 1130)
            al = np.maximum(al, sm(0, 8, azp + hz_ - 74 - 11 * sm(1.575, 1.592, P[..., 1])) * sm(140, 125, azp) * sm(1.505, 1.535, P[..., 1]) * sm(1.66, 1.63, P[..., 1]))
            # 귀 밑: 양옆이 다 머리면 그 사이 틈도 머리
            k = lambda x: ni.minimum_filter1d(ni.maximum_filter1d(x, 141, axis=1, mode="wrap"), 141, axis=1, mode="wrap")
            al = np.maximum(al, ni.gaussian_filter(k((al > 0.5).astype(np.float32)), 3) * sm(62, 70, azp) * sm(1.588, 1.576, P[..., 1]) * sm(0, 0.02, P[..., 1] - max(1.45, self.yl[-1] + 0.05 + 0 * w)))
            if self.yl[-1] < 1.45:  # 긴 머리: 옆 사진 아래 끝에서 뚝 잘리지 않게 등으로 이어 내림
                t = np.arctan2(P[..., 0], P[..., 2])
                y0 = self.yl[-1] + 0.120
                yb = y0 + (1.485 - y0) * sm(140, 92, azp) + 0.030 * np.sin(t * 19 + 0.6) + 0.024 * np.sin(t * 47 + 1) + 0.018 * np.sin(t * 113 + 2)
                al = np.maximum(al, sm(-0.004, 0.012, P[..., 1] - yb) * sm(84, 92, azp + hz_))
            # 앞머리선의 구멍은 메우고, 귀 둘레 부스러기는 매끈하게 정리
            m = np.concatenate([al, al, al], 1) > 0.5
            fill = ni.binary_fill_holes(np.concatenate([np.ones((1, m.shape[1]), bool), m]))[1:, w : 2 * w]
            al = np.maximum(al, ni.gaussian_filter(fill.astype(np.float32), 2) * sm(1.690, 1.700, P[..., 1]))
            e = sm(1.585, 1.60, P[..., 1]) * sm(1.725, 1.71, P[..., 1]) * sm(112, 104, azp)
            m = ni.gaussian_filter((al > 0.5).astype(np.float32), 9, mode=("nearest", "wrap"))
            al = al * (1 - e) + sm(0.42, 0.58, m) * e
            if self.yl[-1] > 1.45:  # 곱슬 앞머리선에 남은 살 조각
                m = ni.minimum_filter(ni.maximum_filter((al > 0.5).astype(np.float32), 61), 61)
                al = np.maximum(al, ni.gaussian_filter(m, 3) * sm(1.700, 1.712, P[..., 1]))
            # 반쯤 비치는 번짐은 가닥 모양으로 또렷하게
            al = np.where((P[..., 1] < 1.64) | (azp > 72), sm(0.40, 0.62, al + np.clip(lum(self.hi), -0.6, 0.6) * 0.45 * np.maximum(sm(1.64, 1.60, P[..., 1]), sm(72, 80, azp))), al)
            lab, n_ = ni.label(np.concatenate([al, al], 1) > 0.35)
            big = np.bincount(lab.ravel())[1:]
            ok = np.concatenate([[False], big > big.max() * 0.02])[lab]
            ok = ok[:, :w] | ok[:, w:]
            al = al * ni.gaussian_filter(ni.maximum_filter(ok.astype(np.float32), 5), 1)
        # 투명하던 칸의 빛깔은 배경 대신 이웃 머리 빛깔로 (가장자리에 허연 테가 안 남게)
        fine_ = sm(0.25, 0.7, al0)[..., None]
        v0 = fine_[..., 0] + 1e-5
        Lc = np.log(np.maximum(col, 1e-4))
        v0 = np.where(al0 > 0.6, v0, 0)
        g = lambda x, k: ni.gaussian_filter(x, k, mode=("nearest", "wrap"))
        near_ = sum(np.stack([g(Lc[..., j] * v0, k) for j in range(3)] + [g(v0, k)], -1) * q_ for k, q_ in ((10, 1.0), (30, 0.02), (90, 0.0004)))
        near_ = (near_[..., :3] + 1e-7 * np.log(np.maximum(tgt, 1e-4))) / (near_[..., 3:] + 1e-7)
        near_ = near_ + np.clip(self.hi, -0.7, 0.4)  # 메운 데도 결이 있게
        col = np.exp(Lc * fine_ + near_ * (1 - fine_))
        if not self.short:  # 앞가슴·목 앞으로 늘어진 머리는 앞 판이 맡음
            cut = 58 + 14 * sm(1.52, 1.47, P[..., 1]) + 2.5 * np.sin(P[..., 1] * 310) + 1.5 * np.sin(P[..., 1] * 870)
            al = al * (1 - sm(cut, cut - 4, azp) * sm(1.605, 1.595, P[..., 1]))
        self.az = np.degrees(az)
        # 앞 판이 덮는 데: 앞에서 볼 때는 앞 판이, 옆에서 볼 때는 이 겉면이 맡음 (human.ts가 보는 쪽에 따라 바꿈)
        fv = self.vs[0]
        cov = ni.gaussian_filter(ni.minimum_filter(ni.maximum_filter(fv.a, 9), 21), 6)
        body = ni.gaussian_filter(np.clip(fv.mask[..., 1] + fv.mask[..., 2], 0, 1), 6)
        uv, _ = fv.cam(P, self.o)
        q = grab(np.stack([cov, body], -1), uv)
        self.face = sm(0.3, 0.7, q[..., 1]) * sm(0.28, 0.50, ff)
        self.lead = sm(0.30, 0.60, ff) * np.maximum(sm(0.5, 0.9, q[..., 0]) * sm(0.85, 0.6, N[..., 1]), sm(0.3, 0.7, q[..., 1]))
        # 굽이진 결: 밝은 데는 나오고 어두운 데는 들어가게
        L = np.log(np.maximum(lum(col), 1e-4))
        m = ni.gaussian_filter(L, 13, mode=("nearest", "wrap")) - ni.gaussian_filter(L, 46, mode=("nearest", "wrap"))
        self.bump = np.clip(m / max(m[al > 0.6].std(), 1e-3), -1.6, 1.6)
        return col, al, (P, N)
