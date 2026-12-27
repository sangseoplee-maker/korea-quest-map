"""사진 살결을 피부 그림으로 (두 번째 판): 사진의 색·그늘을 되도록 그대로 두고, 앞·옆 사진을 이음매 없이 이음.
  1) 앞 사진 → 2) 거울 짝 → 3) 옆 사진(양쪽) 차례로, 넓은 밝기는 넓게·가는 결은 좁게 섞음 → 4) 어느 사진에도 없는 데는 가까운 살빛을 번지게 하고 셈해 칠한 살결(face.paint)의 잔결을 얹음
  눈알·이도 사진 그대로: 앱의 눈알·이 판이 읽을 조각을 그림 구석에 따로 담음 (patches)."""
import os
import numpy as np
from scipy import ndimage as ni
from scipy.spatial import cKDTree
import photo
from photo import EYE_L, EYE_R, LIP_IN, sm, lum, tolin, grab, fill, sh
from photo_rast import raster

EV, EC = 0.42, 0.60  # 사진 속 빛을 덜어 내는 정도: 밝기, 빛깔
LOG = lambda c: np.log(np.maximum(c, 2e-3))


def smooth(x, w, k):
    """무게 w로 흐림 (h, w[, c])"""
    q = ni.gaussian_filter(w, k) + 1e-6
    if x.ndim == 2:
        return ni.gaussian_filter(x * w, k) / q
    return np.stack([ni.gaussian_filter(x[..., j] * w, k) for j in range(x.shape[-1])], -1) / q[..., None]


def light(N, L, ok, n=9, reg=0.004, wid=0.10):
    """살결 밝기를 법선의 매끈한 함수로 (주근깨·눈썹 같은 튀는 값은 덜 믿음)"""
    k = np.flatnonzero(ok.ravel())
    k = k[:: max(1, len(k) // 40000)]
    A, Y = sh(N.reshape(-1, 3)[k])[:, :n], L.reshape(-1, 3)[k]
    w = np.ones(len(k))
    for _ in range(8):
        co = np.linalg.solve((A * w[:, None]).T @ A + np.diag([0.0] + [len(k) * reg] * (n - 1)), (A * w[:, None]).T @ Y)
        w = 1 / (1 + (lum(Y - A @ co) / wid) ** 2)
    return co


class Skin:
    def __init__(self, h, o, img, V, FV, tri, isle, ear, lipm, neck, base, fade=False):
        """img: 칸마다 [자리 3, 법선 3, 그늘, uv, 표, 사진 자리 3, 법선 3, 거울 자리 3, 법선 3], V·FV: 모형·사진에 맞춘 꼭짓점, tri: 삼각형 번호"""
        self.h, self.ph, self.o, self.fade = h, h.photo, o, fade
        self.P, self.N = img[..., :3], img[..., 3:6]
        self.on = isle | neck | (ear > 0.5)
        self.isle, self.ear, self.lipm, self.neck, self.base = isle, ear, lipm, neck, base
        self.k = img.shape[0] / 1536
        self.id = h.spec["photo"]
        # ── 앞 사진
        ph = self.ph
        eye = ph.poly(EYE_L, 1.0) | ph.poly(EYE_R, 1.0)
        im = fill(ph.im, eye | ph.poly(LIP_IN, 0.6), 1.2)
        hair = ni.maximum_filter(ph.mask[..., 0], 11)
        bang = h.spec.get("bang", 0)
        if bang:
            yy = np.arange(ph.im.shape[0])[:, None]
            hair = np.where(yy < ph.L[[105, 334], 1].min() - 6, ni.maximum_filter(ph.mask[..., 0], bang), hair)
        if fade:
            hair = hair * 0
        hair = ni.gaussian_filter(hair, 4)
        m = np.clip(ph.mask[..., 1] + (ph.mask[..., 0] if fade else 0), 0, 1)
        skin = ni.gaussian_filter(ni.minimum_filter(m, 9), 3)
        body = ni.gaussian_filter(ni.minimum_filter(ph.mask[..., 2], 9), 3)
        F = img[..., 10:22]
        T = np.concatenate([FV[tri]], 0)
        c1, a1, f1 = self.shot(ph, im, hair, skin, body, T, F[..., :3], F[..., 3:6], (0.24, 0.52))
        c2, a2, _ = self.shot(ph, im, hair, skin, body, T, F[..., 6:9], F[..., 9:12], (0.24, 0.52))
        self.f1 = f1
        ok = (a1 > 0.8) & (lipm < 0.05) & isle
        g = np.median(lum(c1)[ok])
        ok &= (lum(c1) > g * 0.45) & (lum(c1) < g * 2.6)
        co = light(self.N, LOG(c1), ok)
        self.co = co
        A0 = sh(np.array([0.0, 0.05, 1.0])) @ co

        def lit(N):
            d = np.clip(sh(N) @ co - A0, -1.6, 1.2)
            l = lum(d)[..., None]
            return l * EV + (d - l) * EC

        self.lit = lit
        L1, L2 = LOG(c1) - lit(F[..., 3:6]), LOG(c2) - lit(F[..., 9:12])
        self.med = np.median(L1[ok], 0)
        L, a = L1, a1 * (1 - ear)
        L, a = self.join(L, a, L2, a2 * (1 - ear) * 0.98, 26, 5)
        # ── 옆 사진
        self.done = np.zeros(a.shape)
        self.hs = np.zeros(a.shape)  # 옆 사진에서 머리털로 보인 정도
        self.hw = np.zeros(a.shape)
        if os.path.exists(photo.find(self.id + "s.npz")):
            L, a = self.sides(L, a, V[tri])
        self.a = a
        self.L = self.rest(L, a)

    def shot(self, ph, im, hair, skin, body, T, P, N, lim):
        """앞 사진에서 읽기 → 색, 믿는 정도, 마주 보는 정도"""
        h, w = im.shape[:2]
        uvT, dT = ph.cam(T.reshape(-1, 3), self.o)
        Z = raster(np.concatenate([uvT, dT[:, None]], 1).astype(np.float64), np.arange(len(uvT)).reshape(-1, 3), w, h)[2]
        uv, d = ph.cam(P, self.o)
        e = -ph.R.T @ ph.t + self.o - P
        f = (N * e).sum(-1) / (np.linalg.norm(e, axis=-1) + 1e-9)
        ins = (uv[..., 0] > 2) & (uv[..., 1] > 2) & (uv[..., 0] < w - 3) & (uv[..., 1] < h - 3)
        see = ins * sm(0.006, 0.003, d - grab(Z[..., None], uv)[..., 0])
        q = grab(np.concatenate([im, hair[..., None], skin[..., None], body[..., None]], -1), uv)
        s = np.where(self.neck, q[..., 5], q[..., 4])
        a = sm(*lim, f) * see * np.clip(1 - 1.8 * q[..., 3], 0, 1) * np.clip(s * 1.2 - 0.1, 0, 1) * self.on
        return q[..., :3], a, f

    def join(self, L, a, L2, a2, wide, fine):
        """이미 있는 그림(L, a)에 새 그림을 이음: 겹친 데서 빛깔 차이를 재어 맞춘 뒤 큰 밝기는 넓게, 결은 좁게"""
        k = self.k
        ov = np.minimum(a, a2) ** 2 * (self.lipm < 0.2)
        if ov.sum() > 200:
            D = L - L2
            g0 = (D * ov[..., None]).reshape(-1, 3).sum(0) / ov.sum()
            loc, w = smooth(np.clip(D - g0, -0.7, 0.7), ov, 40 * k), ni.gaussian_filter(ov, 40 * k)
            L2 = L2 + g0 + loc * sm(0.0005, 0.02, w)[..., None]
        has = np.maximum(a, a2)
        t = a2 * (1 - a)
        lo1, lo2 = smooth(L, a + 1e-5, 9 * k), smooth(L2, a2 + 1e-5, 9 * k)
        # 새 그림이 차지할 자리의 안쪽일수록 새 것
        core = sm(0.35, 0.65, t / np.maximum(a * a + t, 1e-4))
        tw = np.clip(ni.gaussian_filter(core, wide * k), 0, 1)
        tw = np.where(a < 0.02, 1, np.where(a2 < 0.02, 0, tw))
        tn = np.clip(ni.gaussian_filter(core, fine * k), 0, 1)
        tn = np.where(a < 0.02, 1, np.where(a2 < 0.02, 0, tn))
        lo = lo1 * (1 - tw[..., None]) + lo2 * tw[..., None]
        hi = (L - lo1) * (1 - tn[..., None]) + (L2 - lo2) * tn[..., None]
        return np.where((has > 0.02)[..., None], lo + hi, L), has

    def sides(self, L, a, T):
        from photowig import View, Flip, eye_of
        from PIL import Image

        s = View(self.id, "s")
        ws = photo.warp(s, s.z, self.o)
        front = a.copy()
        for v in (s, Flip(s)):
            h, w = v.a.shape
            m4 = np.asarray(Image.open(photo.find(self.id + "s-mask.webp")).convert("RGBA" if Image.open(photo.find(self.id + "s-mask.webp")).mode == "RGBA" else "RGB"), np.float32) / 255
            hair = m4[..., 0]
            sk = np.clip(m4[..., 1] + (m4[..., 3] if m4.shape[-1] > 3 else m4[..., 2] * 0) + (hair if self.fade else 0), 0, 1)
            sk = ni.gaussian_filter(ni.minimum_filter(sk, 9), 3)
            hr = ni.gaussian_filter(hair, 4)
            uvT, dT = v.cam(T.reshape(-1, 3), self.o)
            Z = raster(np.concatenate([uvT, dT[:, None]], 1).astype(np.float64), np.arange(len(uvT)).reshape(-1, 3), w, h)[2]
            uv, d = v.cam(self.P, self.o)
            e = eye_of(v, self.o) - self.P
            f = (self.N * e).sum(-1) / (np.linalg.norm(e, axis=-1) + 1e-9)
            ins = (uv[..., 0] > 3) & (uv[..., 1] > 3) & (uv[..., 0] < w - 4) & (uv[..., 1] < h - 4) & self.on
            see = ins * sm(0.0075, 0.0025, d - grab(Z[..., None], uv)[..., 0])
            q = grab(np.concatenate([tolin(v.im), sk[..., None], hr[..., None]], -1), ws(uv))
            w0 = sm(0.20, 0.55, f) * see
            t = w0 * (1 - self.hw)
            self.hs, self.hw = self.hs * (1 - t) + sm(0.35, 0.75, q[..., 4]) * t, np.maximum(self.hw, w0)
            ap = w0 * np.clip(q[..., 3] * 1.3 - 0.2, 0, 1)
            Ls = LOG(q[..., :3])
            ok = (ap > 0.6) & (a > 0.6) & (self.lipm < 0.05)
            print("   side ok", int(ok.sum()))
            if ok.sum() < 800:
                continue
            co = light(self.N, Ls - L, ok, 4, 0.03, 0.12)
            if abs(lum(co[0])) > 1.4:
                continue
            Ls = Ls - np.clip(sh(self.N)[..., :4] @ co, -1.6, 1.6)
            # 반짝이는 광대·코끝 누르기
            md = np.median(Ls[ok], 0)
            l = lum(Ls) - lum(md)
            Ls = Ls - (np.maximum(l - 0.10, 0) * 0.6)[..., None]
            L, a = self.join(L, a, Ls, ap * 0.98, 30, 6)
        self.done = np.clip(a - front, 0, 1)
        return L, a

    def rest(self, L, a):
        """사진에 없는 데: 가까운 살빛 + 칠한 살결의 잔결"""
        k, on = self.k, self.on
        B = LOG(self.base)
        w = on.astype(float)
        bf = B - smooth(B, w, 14 * k)
        good = (a > 0.9) & on & (self.lipm < 0.05) & (lum(L) > lum(self.med) - 0.75)
        lo = smooth(L, np.where(good, a, 0) + 1e-6, 8 * k)
        pick = np.flatnonzero(good.ravel())
        pick = pick[:: max(1, len(pick) // 14000)]
        need = np.flatnonzero(((a < 0.985) & on).ravel())
        P = self.P.reshape(-1, 3)
        d, i = cKDTree(P[pick]).query(P[need], k=64)
        s = 0.006 + 0.55 * d[:, :1]
        ww = np.exp(-((d / s) ** 2)) + 1e-12
        v = (lo.reshape(-1, 3)[pick][i] * ww[..., None]).sum(1) / ww.sum(1)[:, None]
        # 멀수록 얼굴 가운데값으로
        far = sm(0.02, 0.09, d[:, 0])[:, None] * 0.6
        v = v * (1 - far) + self.med * far
        R = np.zeros_like(L).reshape(-1, 3)
        R[need] = v
        R = R.reshape(L.shape)
        miss = (need_ := np.zeros(a.size, bool))
        need_[need] = True
        miss = miss.reshape(a.shape).astype(float)
        R = smooth(R, miss, 10 * k) + bf
        t = sm(0.15, 0.95, a)[..., None]
        t = np.where((a > 0.985)[..., None], 1, t)
        return np.where(on[..., None], L * t + R * (1 - t), B)

    def finish(self, hair):
        """이마·목의 남은 얼룩을 눅임. hair: 머리털인 정도 → (선형 rgb, 잔결)"""
        k, L = self.k, self.L
        y, z = self.P[..., 1] - self.o[1], self.P[..., 2]
        sk = (self.on * (1 - np.clip(hair * 2, 0, 1)) * (self.lipm < 0.2)).astype(float) + 1e-6
        # 이마에 진 머리카락 그늘
        fh = self.isle * sm(0.026, 0.040, y) * sm(0.02, 0.05, z) * sk
        if (fh > 0.8).any():
            ref = np.quantile(L[fh > 0.8], 0.6, axis=0)
            lo = smooth(L, fh + 1e-6, 14 * k)
            L = L + np.clip((ref - lo) * 0.75, -0.12, 0.8) * fh[..., None]
        # 목: 턱 그늘은 앱의 빛이 다시 만드니 반만 남김
        fr = self.isle & (z > 0.045) & (y < 0.0) & (self.lipm < 0.05)
        ref = np.median(L[fr], 0)
        lo = smooth(L, sk, 40 * k)
        nk = (np.where(self.neck, 1.0, sm(-0.085, -0.12, y)) * self.on)[..., None]
        L = L + np.clip((ref - 0.10 - lo) * 0.6, -0.3, 0.8) * nk
        c = np.exp(L)
        l = LOG(lum(c)[..., None])[..., 0]
        fine = np.clip((l - smooth(l, self.on.astype(float), 5 * k)) * 0.5, -0.25, 0.25)
        return np.clip(c, 0, 1), fine
