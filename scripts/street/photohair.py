"""사진 속 머리카락을 그대로 입체로: 앞쪽은 사진에서 오려 낸 머리(relief)를 머리통에 맞춰 부풀리고, 옆·뒤는 coif.py의 타래를 사진 윤곽 안으로 다듬어 이음.
  1) 오려 내기(matte): 머리카락 마스크 둘레 띠에서 앞색·뒷색으로 투명도를 풂 → 2) 깊이: 살과 닿는 선·바깥 윤곽을 묶고 둥글게 부풀림(머리통보다는 바깥) → 3) 삼각형 판 + 그림"""
import os
import numpy as np
from scipy import ndimage as ni
from PIL import Image
from photo import DIR, W, H, tolin, sm, lum, grab
from photo_rast import raster
from face import EYE_Y, hairline

DBG = os.environ.get("DBG")
BOX_H = {"kf": (110, 90, 410, 510)}  # 머리카락이 얼굴 사진 밖까지 길면 따로 오린 것 (<id>-h.webp)
g = ni.gaussian_filter
tosrgb = lambda c: np.where(c <= 0.0031308, c * 12.92, 1.055 * np.maximum(c, 1e-6) ** (1 / 2.4) - 0.055)
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)


def spread(c, m, s):
    """m인 자리의 색을 번지게 해 어디서나 (s 픽셀)"""
    out, w = np.zeros_like(c), np.zeros(c.shape[:2])
    for k in (s, s * 2.5, s * 6):
        wk = g(m.astype(float), k)
        ck = np.stack([g(c[..., i] * m, k) for i in range(3)], -1)
        t = np.clip(1 - w, 0, 1) * np.clip(wk * 12, 0, 1)
        out += ck / np.maximum(wk, 1e-6)[..., None] * t[..., None]
        w += t
    return out / np.maximum(w, 1e-6)[..., None]


def matte(im, mask, band=22):
    """사진(sRGB 0~1)·마스크 → 투명도, 배경을 걷어 낸 머리 빛깔"""
    h = mask[..., 0]
    inn = ni.binary_erosion(h > 0.6, iterations=band // 2)
    out = ~ni.binary_dilation(h > 0.4, iterations=band)
    core = (h > 0.75) & ~ni.binary_dilation(h < 0.35, iterations=4)
    far = ni.binary_dilation(h > 0.4, iterations=band * 3) & (h < 0.05) & ~ni.binary_dilation(h > 0.4, iterations=band // 2)
    F, B = spread(im, core, 5), spread(im, far, 5)
    d = F - B
    n = (d * d).sum(-1)
    a = np.clip(((im - B) * d).sum(-1) / np.maximum(n, 1e-4), 0, 1)
    # 앞뒤 빛깔이 비슷한 데는 마스크를 믿음. 살과 닿는 쪽도 마스크 쪽으로
    skin = np.clip(g(mask[..., 1], 6) * 2.5, 0, 1)
    c = sm(0.010, 0.07, n) * (1 - 0.35 * skin)
    soft = np.clip((g(h, 2.0) - 0.30) / 0.45, 0, 1)
    a = a * c + soft * (1 - c)
    # 마스크에서 멀수록 줄임
    a = a * sm(0.0, 0.22, g(h, 9)) 
    a = np.where(inn, np.maximum(a, 0.92 + 0.08 * h), np.where(out, 0, a))
    a = sm(0.06, 0.88, a)
    near = im - B * (1 - a[..., None])
    fg = np.where(a[..., None] > 0.25, near / np.maximum(a, 0.25)[..., None], F)
    fg = fg * (a[..., None]) + F * (1 - a[..., None])
    # 둘레 띠에 남은 배경빛: 안쪽 머리 빛깔보다 많이 밝으면 낮춤
    L, L0 = lum(fg), lum(spread(im, ni.binary_erosion(h > 0.75, iterations=9), 14))
    k = np.where(ni.binary_erosion(h > 0.75, iterations=9), 1, np.minimum(1, (L0 * 1.35 + 0.025) / np.maximum(L, 1e-3)))
    fg = fg * g(k, 1.0)[..., None]
    # 배경과 닿는 바깥 몇 픽셀은 안쪽 머리 빛깔로 (옆에서 보면 그 몇 픽셀이 넓게 늘어나 보임)
    bg = ni.binary_erosion(mask.sum(-1) < 0.3, iterations=2)
    ds = ni.distance_transform_edt(~bg)
    t = (1 - sm(8, 30, ds)) * 0.75
    F2 = spread(im, ni.binary_erosion(h > 0.75, iterations=18) & (ds > 24), 9)
    fg = fg * (1 - t[..., None]) + (F2 * (0.75 + 0.25 * lum(fg) / np.maximum(lum(F2), 1e-3))[..., None]) * t[..., None]
    return a, np.clip(fg, 0, 1)


def cached(src, make):
    """오려 내기는 오래 걸리니 사진이 그대로면 지난 결과를 (MH_CACHE)"""
    d = os.environ.get("MH_CACHE")
    if not d:
        return make()
    st = [os.stat(p) for p in (src, src[:-5] + "-mask.webp", __file__)]
    f = os.path.join(d, "matte-%s-%d.npz" % (os.path.basename(src)[:-5], hash(tuple((int(a.st_mtime), a.st_size) for a in st[:2])) & 0xFFFFFFFF))
    if not os.path.exists(f):
        a, c = make()
        np.savez(f, a=a.astype(np.float32), c=c.astype(np.float32))
    z = np.load(f)
    return z["a"].astype(float), z["c"].astype(float)


class Relief:
    def __init__(self, ph, i):
        """ph: photo.Photo"""
        self.ph, self.i = ph, i
        self.lim = (0.04, 0.17)
        n = i + "-h" if i in BOX_H else i
        self.box = np.array(BOX_H.get(i, ph.box))
        im = np.asarray(Image.open(os.path.join(DIR, n + ".webp")).convert("RGB"), np.float32) / 255
        m = np.asarray(Image.open(os.path.join(DIR, n + "-mask.webp")), np.float32)[..., :3] / 255
        self.im, self.mask = im, m
        self.a, self.fg = cached(os.path.join(DIR, n + ".webp"), lambda: matte(im, m))
        # 작은 조각은 버림
        lb, k = ni.label(self.a > 0.35)
        if k > 1:
            sz = ni.sum(self.a > 0.35, lb, range(1, k + 1))
            bad = np.isin(lb, 1 + np.flatnonzero(sz < sz.max() * 0.02))
            self.a = np.where(ni.binary_dilation(bad, iterations=6), 0, self.a)

    def cam(self, P, o):
        ph = self.ph
        X = (P - o) @ ph.R.T + ph.t
        d = -X[..., 2]
        return np.stack([(ph.f * X[..., 0] / d + W / 2 - self.box[0]) * 4 - 0.5, (-ph.f * X[..., 1] / d + H / 2 - self.box[1]) * 4 - 0.5], -1), d

    def uncam(self, uv, d, o):
        ph = self.ph
        X = np.stack([((uv[..., 0] + 0.5) / 4 + self.box[0] - W / 2) * d / ph.f, -((uv[..., 1] + 0.5) / 4 + self.box[1] - H / 2) * d / ph.f, -d], -1)
        return (X - ph.t) @ ph.R + o

    def depth(self, o, tris, lift=0.010, back=-0.016, st=8, curve=26.0):
        """머리카락 판의 깊이 (성긴 격자 st 픽셀마다). tris: 머리통·얼굴·목 삼각형(자리)"""
        h, w = self.a.shape
        gx, gy = np.arange(0, w, st), np.arange(0, h, st)
        uv, d = self.cam(tris.reshape(-1, 3), o)
        Z = raster(np.concatenate([uv / st, d[:, None]], 1).astype(np.float64), np.arange(len(uv)).reshape(-1, 3), len(gx), len(gy))[2]
        A = g(self.a, st / 3)[np.ix_(gy, gx)]
        # 머리숱: 사진 윤곽까지 부풀린 머리통 (이마 선에서 0 → 3cm 위부터 제 두께)
        V = tris.reshape(-1, 3)
        hl, cc = hairline(V), np.array([0, EYE_Y + 0.040, -0.020])
        c0 = self.cam(cc[None], o)[0][0]
        rs, _ = self.radial(uv - c0, hl > 0, 1.0)
        yy, xx = np.nonzero(self.a > 0.6)
        rp, ip = self.radial(np.stack([xx, yy], 1) - c0, np.ones(len(xx), bool), 0.995)
        mid = np.sin(self.tb)
        T = np.where((rs > 0) & (rp > 0), np.clip(rp - rs, 0, 220), 0) / 4 / self.ph.f * d.mean()
        T = ni.gaussian_filter1d(np.where(mid < 0.2, T, 0), 2.0, mode="wrap") * sm(0.35, -0.15, mid)
        q = uv - c0
        up = V - cc
        V2 = V + unit(up) * (ip(T, q) * sm(0.0, 0.034, hl) * 0.96)[:, None]
        print("   thick", T.max().round(3))
        uv2, d2 = self.cam(V2, o)
        Zi = raster(np.concatenate([uv2 / st, d2[:, None]], 1).astype(np.float64), np.arange(len(uv)).reshape(-1, 3), len(gx), len(gy))[2]
        self.cc, self.T, self.rs = cc, T, rs
        m = ni.binary_dilation(A > 0.10, iterations=1)
        cls = np.stack([g(self.mask[..., k], 4)[np.ix_(gy, gx)] for k in (1, 2)], -1)
        far = Z > 1e8
        uvg = np.stack(np.meshgrid(gx, gy), -1).astype(float)
        # 바깥 윤곽의 깊이: 머리 가운데를 지나 얼굴과 나란한 면
        ph = self.ph
        ray = np.stack([((uvg[..., 0] + 0.5) / 4 + self.box[0] - W / 2) / ph.f, -((uvg[..., 1] + 0.5) / 4 + self.box[1] - H / 2) / ph.f, -np.ones_like(uvg[..., 0])], -1)
        n = ph.R @ np.array([0, 0, 1.0])
        c = ph.R @ np.array([0, 0, back - o[2]]) + ph.t
        zs = (c @ n) / (ray @ n)
        self.zs = zs
        rim = ~m & ni.binary_dilation(m, iterations=1)
        skin = (cls[..., 0] > 0.3) & ~far
        neck = (cls[..., 1] > 0.3) & ~far & ~skin
        D = np.where(skin, Z - 0.0025, np.where(neck, np.minimum(Z - 0.010, zs), zs))
        # 얼굴 살과 만나는 데만 살 높이에 묶음
        x = np.where(m, np.where(far, zs, np.minimum(Z - 0.002, zs)), D)
        step = st / 4 / ph.f * x.mean()
        # 머리통에서 뜨는 두께: 살 경계에서 0 → lift
        ds = ni.distance_transform_edt(~(skin & ~m)) * step
        t = 0.0018 + lift * sm(0.0, 0.035, ds)
        top = np.where(far, 1e9, ni.minimum_filter(np.where(far, 1e9, Z), 3) - t)  # 둘레 칸까지 보고 머리통이 비집고 나오지 않게
        top = np.minimum(top, np.where((Zi < 1e8) & (cls[..., 0] < 0.5), Zi, 1e9))
        k = curve * step * step / 4
        fix = ~m
        x = np.where(fix, D, x)
        ker = np.array([[0, 1, 0], [1, 0, 1], [0, 1, 0]]) / 4.0
        # 성긴 격자에서 먼저 풀지 않아도 될 만큼 작음
        for it in range(2600):
            y = ni.convolve(x, ker, mode="nearest") - k
            y = np.minimum(y, top)
            x = np.where(fix, x, y)
        x = np.where(m, np.minimum(g(x, 0.8), top), x)
        self.Z = Z
        self.gx, self.gy, self.uvg, self.D, self.m, self.st = gx, gy, uvg, x, m, st
        return x

    tb = (np.arange(72) + 0.5) / 72 * 2 * np.pi - np.pi

    def radial(self, q, k, p):
        """머리 가운데에서 본 각도(72칸)마다 가장 먼 자리 (픽셀), 칸 사이를 잇는 함수"""
        b = np.clip(((np.arctan2(q[..., 1], q[..., 0]) + np.pi) / (2 * np.pi) * 72).astype(int), 0, 71)
        r = np.hypot(q[..., 0], q[..., 1])
        M = np.array([np.quantile(r[(b == i) & k], p) if ((b == i) & k).sum() > 3 else 0 for i in range(72)])
        return M, lambda M, q: np.interp(np.arctan2(q[..., 1], q[..., 0]), self.tb, M, period=2 * np.pi)

    def core(self, V, F, o, N, sc):
        """속머리: 타래 사이로 바탕이 비치지 않게 머리숱 바로 밑을 메우는 껍질 (sc: 머리털 자리인 정도)"""
        uv, _ = self.cam(V, o)
        c0 = self.cam(self.cc[None], o)[0][0]
        q = uv - c0
        ip = lambda M: np.interp(np.arctan2(q[:, 1], q[:, 0]), self.tb, M, period=2 * np.pi)
        rs = ip(np.where(self.rs > 0, self.rs, 1e9))
        t = ip(self.T) * sm(0.20, 0.88, np.hypot(q[:, 0], q[:, 1]) / rs) * 0.74 * sm(0.0, 0.034, hairline(V)) + 0.0035
        P = V + unit(V - self.cc) * (t * sm(0.5, 0.95, sc))[:, None]
        F = F[(sc[F] > 0.5).all(1)]
        u, inv = np.unique(F, return_inverse=True)
        n = unit(V[u] - self.cc) * 0.7 + N[u] * 0.3
        d = np.array([0, -1.0, -0.35])
        tan = unit(d - n * (n @ d)[:, None])
        return P[u], unit(n), tan, inv.reshape(-1, 3)

    def mesh(self, o):
        """→ 자리, 법선, 그림 자리(0~1), 면"""
        h, w = self.a.shape
        P = self.uncam(self.uvg, self.D, o)
        P = P + self.lean(P[..., 1])
        N = unit(np.cross(np.gradient(P, axis=1), np.gradient(P, axis=0)))
        N = np.where((N @ self.ph.R.T)[..., 2:] < 0, -N, N)
        near = ni.binary_dilation(self.m, iterations=1)
        # 판이 급히 꺾인 끝(바깥 윤곽)은 한 칸만 더
        ny, nx = near.shape
        i = np.arange(ny * nx).reshape(ny, nx)
        q = near[:-1, :-1] & near[1:, :-1] & near[:-1, 1:] & near[1:, 1:]
        a, b, c, d = i[:-1, :-1][q], i[:-1, 1:][q], i[1:, 1:][q], i[1:, :-1][q]
        I = np.concatenate([np.stack([a, d, c], 1), np.stack([a, c, b], 1)])
        u = np.unique(I)
        r = np.zeros(ny * nx, int)
        r[u] = np.arange(len(u))
        uv = (self.uvg.reshape(-1, 2)[u] + 0.5) / [w, h]
        return P.reshape(-1, 3)[u], N.reshape(-1, 3)[u], np.clip(uv, 0, 1), r[I], self.show(o).reshape(-1)[u]

    def show(self, o):
        """카메라를 비스듬히 비껴 난 자리일수록 옅게 (사진이 늘어나 보이는 옆쪽은 타래가 이어받음)"""
        P = self.uncam(self.uvg, self.D, o)
        N = unit(np.cross(np.gradient(P, axis=1), np.gradient(P, axis=0)))
        v = unit(self.ph.R.T @ -self.ph.t + o - P)
        f = np.abs((N * v).sum(-1))
        m = ni.binary_erosion(self.m, iterations=1).astype(float)
        f = np.where(m > 0, f, 0)
        f = g(f, 1.0) / np.maximum(g(m, 1.0), 0.35)  # 가장자리 칸은 안쪽을 따라
        return sm(*self.lim, f)

    # ── 사진은 고개를 조금 숙이거나 갸웃함 → 턱 아래로 늘어진 머리는 곧게 아래로 (x·z만 옮겨 되돌리기 쉬움)
    def lean(self, y, y0=1.585):
        d = self.ph.R.T @ np.array([0, -1.0, 0])
        d = np.array([0, -1.0, 0]) - d / -d[1]
        t = np.maximum(y0 - y, 0)
        return (t * t / (t + 0.03))[..., None] * d

    def mold(self, o, rng, skin_z, far=26, bend=0.008):
        """타래(n, K, 3)를 사진 윤곽 안으로, 앞에서 보이는 데는 판 뒤로 → (타래, 남길 것)"""
        h, w = self.a.shape
        fig = np.clip(self.mask.sum(-1) + self.a, 0, 1) > 0.45
        fig = ni.binary_fill_holes(fig)
        ed, idx = ni.distance_transform_edt(~fig, return_indices=True)
        idx = idx[::-1].astype(float)  # x, y
        nz = unit(np.cross(np.gradient(self.uncam(self.uvg, self.D, o), axis=1), np.gradient(self.uncam(self.uvg, self.D, o), axis=0)))
        face = self.show(o)
        c0 = self.cam(self.cc[None], o)[0][0]
        yy, xx = np.nonzero(self.a > 0.6)
        rp, ip = self.radial(np.stack([xx, yy], 1) - c0, np.ones(len(xx), bool), 0.995)
        up = sm(0.15, -0.30, np.sin(self.tb))  # 위쪽만 (그림은 y가 아래로)
        self.puff = None
        near = lambda M, uv: ni.map_coordinates(M, [uv[..., 1], uv[..., 0]], order=1, mode="nearest")

        def f(C):
            n = len(C)
            Q = C - self.lean(C[..., 1])
            uv, d = self.cam(Q, o)
            # 사진 윤곽이 타래보다 바깥이면 겉 타래를 그만큼 부풀림: 판이 끝나는 자리의 타래가 판 끝 높이까지 오게
            q = uv - c0
            rr = np.hypot(q[..., 0], q[..., 1])
            if self.puff is None:
                rc, _ = self.radial(q, (Q[..., 2] > -0.070) & (Q[..., 2] < -0.004), 0.96)
                s = np.where((rc > 0) & (rp > 0), np.clip(rp / np.maximum(rc, 1), 0.92, 1.40), 1)
                s = ni.gaussian_filter1d(1 + (s - 1) * up, 1.6, mode="wrap")
                self.puff = (s, np.where(rc > 0, rc, 1e9))
                print("   puff", s.min().round(2), s.max().round(2))
            s, rc = self.puff
            uv = uv + q * ((ip(s, q) - 1) * sm(0.20, 0.88, rr / ip(rc, q)) * sm(0.035, -0.010, Q[..., 2]))[..., None]
            Q = self.uncam(uv, d, o)
            inside = (uv[..., 0] > 1) & (uv[..., 1] > 1) & (uv[..., 0] < w - 2) & (uv[..., 1] < h - 2)
            e = near(ed, uv) * inside
            to = np.stack([near(idx[k], uv) for k in (0, 1)], -1)
            v = to - uv
            l = np.linalg.norm(v, axis=-1, keepdims=True)
            pull = np.where((e > 1)[..., None], v * (1 + rng.uniform(1, 16, n)[:, None, None] / np.maximum(l, 1)), 0)
            pull = ni.gaussian_filter1d(pull, 0.8, axis=1, mode="nearest")
            uv = uv + pull
            a = near(self.a, uv) * inside
            dr, fc = near(self.D, uv / self.st), near(face, uv / self.st)
            cov = (a > 0.45)
            lim = dr + 0.0035 + rng.uniform(0, 0.010, n)[:, None]
            push = np.where(cov, np.maximum(lim - d, 0), 0)
            hid = cov & (d < dr + 0.030) & (fc > 0.6)
            push = np.maximum(push, ni.gaussian_filter1d(push, 0.7, axis=1, mode="nearest"))
            d2 = d + push
            sk = np.clip(near(self.mask[..., 1], uv) + near(self.mask[..., 2], uv), 0, 1) * inside
            over = (sk > 0.5) & (a < 0.35) & (d2 < near(skin_z, uv / self.st) + 0.001)
            keep = (over.sum(1) < 2) & (e.max(1) < far)
            keep &= ~((hid | (a > 0.7) & (fc > 0.6)).all(1) & (rng.random(n) < 0.75))
            P = self.uncam(uv, d2, o)
            keep &= np.linalg.norm(P - Q, axis=-1).max(1) < bend  # 많이 일그러진 가닥은 버림
            if DBG:
                z = (C[:, 0, 2] > 0.015) & (np.abs(C[:, 0, 0]) < 0.04)
                print('   dbg', z.sum(), 'over', (over.sum(1) >= 2)[z].sum(), 'far', (e.max(1) >= far)[z].sum(), 'hid', ((hid | (a > 0.7) & (fc > 0.6)).all(1))[z].sum(), 'bend', (np.linalg.norm(P - Q, axis=-1).max(1) >= bend)[z].sum(), 'keep', keep[z].sum(), 'push', push[z].max(1).mean())
            return P + self.lean(P[..., 1]), keep

        return f

    def colors(self):
        """옆·뒤 타래의 빛깔: 위쪽과 끝쪽 (선형)"""
        m = self.a > 0.95
        y = np.nonzero(m)[0]
        c = tolin(self.texture()[m][..., :3])
        lo, hi = np.quantile(y, 0.35), np.quantile(y, 0.70)
        q = lambda k: np.quantile(c[k], 0.55, axis=0)
        return q(y < lo), q(y > hi)

    def texture(self):
        """사진의 햇빛·그늘을 덜어 낸 빛깔 (앱이 다시 빛을 비추므로)"""
        c = tolin(self.fg)
        L = lum(c)
        med = np.median(L[self.a > 0.95])
        k = L / med
        k2 = np.where(k > 1, 1 + 2.6 * (1 - np.exp(-(k - 1) ** 0.9 * 0.62 / 2.6)), np.maximum(k, 1e-4) ** 0.72)
        c = c * (med * k2 / np.maximum(L, 1e-5))[..., None]
        c = c + (lum(c)[..., None] - c) * 0.14
        return np.concatenate([tosrgb(np.clip(c, 0, 1)), self.a[..., None]], -1)


if __name__ == "__main__":
    import sys
    from photo import Photo

    for i in sys.argv[2:]:
        r = Relief(Photo(i), i)
        t = r.texture()
        bg = np.array([0.75, 0.80, 0.86])
        c = t[..., :3] * t[..., 3:] + bg * (1 - t[..., 3:])
        Image.fromarray((c * 255).astype(np.uint8)).save(os.path.join(sys.argv[1], f"matte-{i}.png"))
