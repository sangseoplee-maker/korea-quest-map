"""걸어보기 행인의 머리(얼굴+머리카락): 참고 사진에 맞춘 얼굴 형태 위에 머리숱을 얹어 한 겹 껍질로 만들고, 앞·옆 사진을 그대로 입힘.
  머리 = 가운데 점 C에서 본 방향(θ 옆으로 도는 각, φ 올려보는 각)마다 가장 바깥 거리 r(θ, φ). 살과 머리털이 한 그림 안에 있음.
  긴 머리·묶은 머리는 따로 만든 발(curtain)·꼬리(tail).
사진과 맞춘 값은 저장소에 없음 — FOLK 환경 변수로 폴더를 알려 줌: <id>.npz(형태·카메라), <id>.webp, <id>-mask.webp, 여자는 <id>s.* (옆), head-<id>.npz(머리 뼈대)."""
import os
import numpy as np
from scipy import ndimage as ni
from PIL import Image
import photo
from photo import W, H, tolin, lum, sm, grab
from photo_rast import raster
from face import hairline, EYE_Y, EYE_Z

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.environ.get("FOLK", "")
O = np.array([0, EYE_Y, EYE_Z])
C = np.array([0, EYE_Y - 0.035, 0.0])
WARP = 0.14
LO, HI = -83.0, 90.0  # φ 범위(도)


def th2u(th):
    s = th / 180.0
    return 0.5 + 0.5 * (s + WARP * np.sin(np.pi * s))


_t = np.linspace(-200, 200, 4001)
_u = th2u(_t)


def u2th(u):
    return np.interp(u, _u, _t)


def dirs(th, ph):
    t, p = np.radians(th), np.radians(ph)
    return np.stack([np.sin(t) * np.cos(p), np.sin(p), np.cos(t) * np.cos(p)], -1)


def ang(P):
    Q = P - C
    r = np.linalg.norm(Q, axis=-1)
    return np.degrees(np.arctan2(Q[..., 0], Q[..., 2])), np.degrees(np.arcsin(np.clip(Q[..., 1] / np.maximum(r, 1e-9), -1, 1))), r


class Shot:
    """사진 한 장: 자리 → 화소, 색·가림판"""

    def __init__(self, folder, name, flip=False):
        z = np.load(os.path.join(folder, name + ".npz"))
        self.R, self.t, self.f, self.box = z["R"], z["t"], float(z["f"]), z["box"]
        self.im = tolin(np.asarray(Image.open(os.path.join(folder, name + ".webp")).convert("RGB"), np.float32) / 255)
        m = np.asarray(Image.open(os.path.join(folder, name + "-mask.webp")).convert("RGBA"), np.float32) / 255
        self.hair = m[..., 0]
        self.skin = np.clip(ni.minimum_filter(np.clip(m[..., 1] + m[..., 3], 0, 1), 11) * 1.1, 0, 1)
        self.fg = np.clip(m.sum(-1), 0, 1)
        self.hin = ni.minimum_filter(self.hair, 9)
        self.k = np.array([-1.0 if flip else 1.0, 1, 1])
        self.eye = (-self.R.T @ self.t + O) * self.k
        self.z = z

    def uv(self, P):
        X = (P * self.k - O) @ self.R.T + self.t
        d = -X[..., 2]
        return np.stack([(self.f * X[..., 0] / d + W / 2 - self.box[0]) * 4 - 0.5, (-self.f * X[..., 1] / d + H / 2 - self.box[1]) * 4 - 0.5], -1), d


def cast(V, F, D, far=0.45):
    """바깥에서 안쪽으로 쏴서 가장 바깥 면까지 거리 r"""
    import bpy  # noqa: F401  (mathutils가 여기 들어 있음)
    from mathutils.bvhtree import BVHTree
    from mathutils import Vector

    b = BVHTree.FromPolygons([tuple(a) for a in (V - C).tolist()], [tuple(int(k) for k in dict.fromkeys(f)) for f in F])
    out = np.zeros(len(D))
    for i, d in enumerate(D):
        v = Vector(d)
        q = b.ray_cast(v * far, -v, far)
        if q[0] is not None:
            out[i] = far - q[3]
    return out


def interp_nan(a, bad, s=2.0):
    """빈 칸을 이웃에서 부드럽게"""
    j = ni.distance_transform_edt(bad, return_distances=False, return_indices=True)
    b = a[tuple(j)]
    for _ in range(3):
        b = np.where(bad, ni.gaussian_filter(b, s, mode=("nearest", "wrap")), a)
    return b


class Head:
    def __init__(self, i, st):
        """i: f1 …, st: 머리 모양 값"""
        self.i, self.st, self.fem = i, st, i[0] == "f"
        z = np.load(os.path.join(SRC, "..", "npz", f"head-{i}.npz"))
        self.V, self.R, self.quads = z["V"], z["R"], z["quads"]
        self.ear = np.load(os.path.join(SRC, "ear.npy"))
        self.front = Shot(SRC, i)
        self.eyes = self.front.z["eyes"]
        if self.fem:
            s = Shot(SRC, i + "s"), Shot(SRC, i + "s", True)
            self.side = s
        else:
            d = os.path.join(HERE, "photo")
            self.side = Shot(d, "kms"), Shot(d, "kms", True)
        self.back = Shot(os.path.join(HERE, "photo"), "kfb" if self.fem else "kmb")
        self.skull()

    # ── 형태
    def skull(self):
        nt, np_ = 241, 168
        self.th = np.linspace(-180, 180, nt)[:-1]
        self.ph = np.linspace(LO, HI, np_)
        T, F = np.meshgrid(self.th, self.ph)
        D = dirs(T, F)
        E = set(self.ear.tolist())
        q = [f for f in self.quads if not any(a in E for a in f)]
        k = self.st.get("nose", 0.0)
        if k:  # 앞 사진만으로는 코 높이를 알 수 없어 조금 낮춤
            U = self.V - O
            self.V = self.V - np.outer(k * np.exp(-((U[:, 0] / 0.017) ** 2) - ((U[:, 1] + 0.040) / 0.024) ** 2) * sm(0.0, 0.02, U[:, 2]), [0, 0, 1])
        # 눈알
        V = [self.V]
        n = len(self.V)
        for e in self.eyes:
            a, b = np.meshgrid(np.linspace(-80, 80, 21), np.linspace(-60, 60, 15))
            S = dirs(a, b) * e[3] + e[:3] + O
            V.append(S.reshape(-1, 3))
            for y in range(14):
                for x in range(20):
                    k = n + y * 21 + x
                    q.append([k, k + 1, k + 22, k + 21])
            n += S.size // 3
        r = cast(np.concatenate(V), q, D.reshape(-1, 3)).reshape(T.shape)
        med = ni.median_filter(np.concatenate([r[:, -9:], r, r[:, :9]], 1), 9, mode="nearest")[:, 9:-9]
        bad = (r < 0.03) | (r < med - 0.009)
        from photo import LIP_IN
        L = self.front.z["L"][LIP_IN, :2]
        c = L.mean(0)
        L = c + (L - c) * [1.12, 1.35]
        m = Image.new("L", self.front.hair.shape[::-1], 0)
        from PIL import ImageDraw
        ImageDraw.Draw(m).polygon([tuple(a) for a in L], fill=255)
        uv, _ = self.front.uv(C + D * med[..., None])
        lip = (grab((np.asarray(m, np.float32) / 255)[..., None], uv)[..., 0] > 0.3) & (np.abs(T) < 60)
        if (self.front.z["L"][14, 1] - self.front.z["L"][13, 1]) / np.linalg.norm(self.front.z["L"][61, :2] - self.front.z["L"][291, :2]) > 0.02:  # 벌린 입: 이를 한 장으로
            bad = bad | ni.binary_dilation(lip, iterations=1)
        # 얼굴 안의 구멍(입)은 둘레에서 바로 메움
        fc = bad & (np.abs(T) < 62) & (F > -46)
        r = np.where(fc, interp_nan(np.where(fc, 0, r), fc, 1.2), r)
        r = np.where(fc, r - 0.0015, r)
        bad = bad & ~fc
        # 목: 타원 기둥
        c = np.array([0, 0, -0.018 if self.fem else -0.014])
        a, b = (0.0505, 0.053) if self.fem else (0.0590, 0.060)
        d = D
        A = (d[..., 0] / a) ** 2 + (d[..., 2] / b) ** 2
        B = -2 * d[..., 2] * c[2] / b**2
        Cc = (c[2] / b) ** 2 - 1
        rn = (-B + np.sqrt(np.maximum(B * B - 4 * A * Cc, 0))) / (2 * np.maximum(A, 1e-9))
        yn = rn * d[..., 1]
        rn = np.where((F < -12) & (rn < 0.35), rn * (1 + 0.10 * sm(-0.14, -0.22, yn)), 0)
        low = F < -16
        r = np.where(bad & ~low, 0, r)
        r = interp_nan(r, bad & ~(low & (rn > 0)), 1.5)
        k = 0.010
        r = np.where(low & (rn > 0) & bad, rn, np.where(low & (rn > 0), np.log(np.exp(r / k) + np.exp(np.minimum(rn, r + 0.05) / k)) * k - 0.0 * r, r))
        a = ni.gaussian_filter(r, (2.2, 2.5), mode=("nearest", "wrap"))
        w = sm(-16, -24, F) * np.maximum(sm(70, 95, np.abs(T)), sm(-46, -54, F))
        r = r * (1 - w) + a * w
        self.r0, self.T, self.F, self.D = r, T, F, D
        P = C + D * r[..., None]
        self.hl = hairline(P)
        self.r = r + self.hair(P)
        # 매끈하게(머리털 자리만)
        s = ni.gaussian_filter(self.r, 1.6, mode=("nearest", "wrap"))
        w = sm(0.004, 0.012, self.r - r)
        self.r = self.r * (1 - w) + s * w
        # 목은 옷깃 안 1.40m에서 납작하게 끝냄
        self.r = np.where(D[..., 1] < -0.05, np.minimum(self.r, (C[1] - 1.40) / np.maximum(-D[..., 1], 0.05)), self.r)
        self.P = C + D * self.r[..., None]

    def outline(self, shot, phi, sgn):
        """사진 속 머리 윤곽: 머리 가운데에서 φ 쪽으로 잰 거리(m). sgn 화면 오른쪽 +1"""
        a = (shot.hair > 0.5).astype(np.float32)
        c, d = shot.uv(C[None])
        c, d = c[0], d[0]
        s = 4 * shot.f / d
        out = np.zeros(len(phi))
        R = np.arange(0.05, 0.22, 0.0006)
        for j, p in enumerate(np.radians(phi)):
            x = c[0] + sgn * np.cos(p) * R * s
            y = c[1] - np.sin(p) * R * s
            v = ni.map_coordinates(a, [y, x], order=1, mode="constant")
            on = np.flatnonzero(v > 0.5)
            out[j] = R[on[-1]] if len(on) else np.nan
        return out

    def hair(self, P):
        """머리숱 두께(m)"""
        st, F, T = self.st, self.F, self.T
        ph = self.ph
        up = np.clip(ph, st.get("low", 8), 90)
        # 앞 사진 윤곽 → 양옆(±90도)·정수리, 옆 사진 → 비스듬한 앞뒤
        def ring(shot, sgn, az):
            o = self.outline(shot, up, sgn)
            o = np.where(np.isnan(o), np.nanmedian(o), o)
            o = ni.median_filter(o, 7)
            r0 = np.array([np.interp(az % 360, np.r_[self.th % 360, 360][np.argsort(np.r_[self.th % 360, 360])], np.r_[self.r0[k], self.r0[k][120]][np.argsort(np.r_[self.th % 360, 360])]) for k in range(len(ph))])
            return ni.gaussian_filter(np.clip(o - r0, 0.004, st.get("max", 0.05)), 3)
        k = {}
        sl, sr = ring(self.front, 1, 90), ring(self.front, -1, -90)
        k[90], k[-90] = sl, sr
        if self.fem:
            z = self.side[0]
            yaw = np.degrees(np.arctan2(z.eye[0], z.eye[2]))
            a, b = yaw + 90, yaw - 90
            ta, tb = ring(z, 1, a), ring(z, -1, b)
            bk, fr = (tb, ta) if abs(((b + 180) % 360) - 180) > 90 else (ta, tb)
            k[144], k[-144], k[180] = bk, bk, bk
            k[36], k[-36], k[0] = fr, fr, fr
        else:
            m = (sl + sr) / 2
            f, b = st.get("fwd", 0.030), st.get("bk", 0.024)
            k[0] = k[40] = k[-40] = f * sm(72, 48, ph) + m * sm(48, 72, ph)
            k[180] = k[140] = k[-140] = b * sm(75, 35, ph) + m * sm(35, 75, ph)
        A = sorted(k)
        Z = np.array([k[a] for a in A])
        t = np.zeros_like(T)
        for j in range(len(ph)):
            x = np.r_[A[-1] - 360, A, A[0] + 360] if A[0] > -180 else np.r_[A, A[0] + 360]
            y = np.r_[Z[-1, j], Z[:, j], Z[0, j]] if A[0] > -180 else np.r_[Z[:, j], Z[0, j]]
            t[j] = np.interp(self.th, x, y)
        t = ni.gaussian_filter(t, (1.5, 6), mode=("nearest", "wrap"))
        # 정수리에서는 한 값으로
        top = t[-12:].mean()
        t = t * (1 - sm(72, 88, F)) + top * sm(72, 88, F)
        if not st.get("long"):
            t = np.minimum(t, 0.013 + 0.035 * sm(14, 42, F))
        hl = self.hl
        grow = sm(-0.002, st.get("ramp", 0.030), hl) ** 0.75
        t = t * grow
        # 목덜미·귀 언저리로 갈수록 얇게
        y = P[..., 1] - EYE_Y
        if not st.get("long"):
            t = t * (0.12 + 0.88 * sm(st.get("nape", -0.065), 0.02, y + 0.0 * T))
        # 앞머리: 사진에서 이마를 덮은 자리
        uv, d = self.front.uv(P)
        h = grab(ni.gaussian_filter(self.front.hair, 6)[..., None], uv)[..., 0]
        fh = sm(0.03, 0.06, P[..., 2]) * sm(0.012, 0.030, y) * sm(0.25, 0.7, h)
        t = np.maximum(t, fh * st.get("bang", 0.007))
        return np.maximum(t, 0)

    # ── 그림
    def at(self, th, ph, f):
        x = ((th + 180) % 360) / 360 * len(self.th)
        y = (ph - LO) / (HI - LO) * (len(self.ph) - 1)
        g = np.concatenate([f, f[:, :1]], 1)
        return ni.map_coordinates(g, [np.clip(y, 0, g.shape[0] - 1), x], order=1, mode="nearest")

    def bake(self, w, h, pad):
        u = (np.arange(w) + 0.5 - pad) / (w - 2 * pad)
        th = u2th(u)
        ph = HI - (np.arange(h) + 0.5 - 2) / (h - 4) * (HI - LO)
        T, F = np.meshgrid(th, np.clip(ph, LO, HI))
        r = self.at(T, F, self.r)
        P = C + dirs(T, F) * r[..., None]
        e = 0.8
        dt = C + dirs(T + e, F) * self.at(T + e, F, self.r)[..., None] - (C + dirs(T - e, F) * self.at(T - e, F, self.r)[..., None])
        dp = C + dirs(T, np.minimum(F + e, HI)) * self.at(T, np.minimum(F + e, HI), self.r)[..., None] - (C + dirs(T, F - e) * self.at(T, F - e, self.r)[..., None])
        N = np.cross(dt, dp)
        N /= np.linalg.norm(N, axis=-1, keepdims=True) + 1e-9
        D = dirs(T, F)
        N = np.where((N * D).sum(-1, keepdims=True) < 0, -N, N)
        N = np.where(F[..., None] > 86, [0, 1, 0], N)
        hl = self.at(T, F, self.hl)
        thick = r - self.at(T, F, self.r0)
        # 가림: 껍질 자체
        nt = len(self.th)
        G = self.P.reshape(-1, 3)
        tri = []
        for y in range(len(self.ph) - 1):
            a = y * nt + np.arange(nt)
            b = y * nt + (np.arange(nt) + 1) % nt
            tri += [np.stack([a, b, b + nt], 1), np.stack([a, b + nt, a + nt], 1)]
        tri = np.concatenate(tri)
        A = np.abs(T)
        ys = P[..., 1] - EYE_Y
        self.tones = None
        sg = np.sign(self.side[0].eye[0])
        shots = [("front", self.front, sm(78, 52, A) if self.fem else sm(74, 48, A))]
        shots += [("side", self.side[0], sm(15, 55, T * sg)), ("flip", self.side[1], sm(15, 55, -T * sg)), ("back", self.back, sm(100, 140, A))]
        k = self.front.hair > 0.8
        hue = self.front.im[k].mean(0)
        self.hue = (hue / lum(hue)) ** 0.75
        self.hue = self.hue / lum(self.hue)
        L = []
        for nm, s, lim in shots:
            uvT, dT = s.uv(G)
            hh, ww = s.hair.shape
            Z = raster(np.concatenate([uvT, dT[:, None]], 1).astype(np.float64), tri, ww, hh)[2]
            uv, d = s.uv(P)
            v = s.eye - P
            f = (N * v).sum(-1) / np.linalg.norm(v, axis=-1)
            q = grab(np.concatenate([s.im, s.hair[..., None], s.skin[..., None], s.fg[..., None]], -1), uv)
            see = (grab(np.minimum(Z, 9)[..., None], uv)[..., 0] > d - 0.006) & (uv[..., 0] > 2) & (uv[..., 1] > 2) & (uv[..., 0] < ww - 3) & (uv[..., 1] < hh - 3)
            hr, sk = q[..., 3], q[..., 4]
            hi = grab(s.hin[..., None], uv)[..., 0]
            wgt = sm(0.06, 0.40, f) * see * lim * sm(0.5, 0.9, hr + sk) * np.where((hr > sk) & (thick > 0.012), sm(0.3, 0.8, hi), 1)
            if nm == "back":  # 뒤 사진의 귀가 껍질에 비치지 않게
                wgt = wgt * np.where(ys > -0.075, sm(0.5, 0.9, hr), 1)
                l = lum(q[..., :3])[..., None]
                k = (hr > 0.7) & (wgt > 0.2)
                g = ni.gaussian_filter(np.log(np.maximum(l[..., 0], 1e-3)) * k, 40) / np.maximum(ni.gaussian_filter(k.astype(float), 40), 1e-3)
                l = l * np.exp(-(g - np.median(g[k])) * 0.85)[..., None]
                q[..., :3] = q[..., :3] * (1 - hr[..., None]) + l * self.hue * hr[..., None]
            L.append([nm, q[..., :3].copy(), wgt, hr, sk])
        # 옆 사진의 머리털 결을 뒤로 접어 씀 (묶은 머리)
        if self.st.get("fold"):
            t2 = np.where(A > 118, 236 - A, A) * sg
            lo = 40 * sm(100, 118, A)
            f2 = np.where((F < lo) & (A > 100), lo + (F - lo) * 0.12, F)
            P2 = C + dirs(t2, f2) * self.at(t2, f2, self.r)[..., None]
            s = self.side[0]
            uv, d = s.uv(P2)
            q = grab(np.concatenate([s.im, s.hair[..., None]], -1), uv)
            L[-1] = ["fold", q[..., :3], sm(100, 118, A) * sm(-0.09, -0.07, ys), np.ones_like(A), np.zeros_like(A)]
        pr = dict(front=3.0, side=1.4, flip=1.4, back=1.0, fold=0.6)
        hw = sum(l[2] * l[3] * pr[l[0]] for l in L) + 0.02 * sm(-0.004, 0.012, hl)
        sw = sum(l[2] * l[4] * pr[l[0]] for l in L) + 0.02 * sm(0.004, -0.012, hl)
        hm = sm(0.3, 0.7, hw / (hw + sw))
        nk = sm(-0.095, -0.115, ys) * (sm(0.02, -0.01, thick) if not self.st.get("long") else 1)
        hm = hm * (1 - nk * (A < (100 if not self.st.get("long") else 125)))
        # 귀 뒤는 머리털선대로
        if not self.st.get("long"):
            hm = hm * (1 - sm(98, 112, A)) + sm(-0.010, 0.004, hl) * sm(98, 112, A)
        self.hairness = hm
        soft = lambda x, k: ni.gaussian_filter(x, (k, k), mode=("nearest", "wrap"))
        lg = lambda c: np.log(np.maximum(c, 1.5e-3))
        # 앞 사진의 빛을 먼저 고르게 (좌우 밝기 차이)
        c0, w0, h0, s0 = L[0][1:]
        for m, cl in ((w0 * s0 * (s0 > 0.8), s0), (w0 * h0 * (h0 > 0.8), h0)):
            if (m > 0.5).sum() < 200:
                continue
            g = np.stack([soft(lg(c0)[..., k] * m, 34) for k in range(3)], -1) / np.maximum(soft(m, 34), 2e-3)[..., None]
            med = np.median(lg(c0)[m > 0.5], 0)
            c0 = c0 * np.exp(-np.clip(g - med, -0.9, 0.9) * 0.85 * (np.clip(cl * 1.5, 0, 1) * (w0 > 1e-3))[..., None])
        L[0][1] = c0
        # 나머지는 이미 칠한 것과 겹친 자리의 빛깔 차이만큼
        acc, den = c0 * (w0**1.5 * 3)[..., None], w0**1.5 * 3 + 1e-6
        cls = [w0 * s0, w0 * h0]
        kinds = lambda hr, sk: (sk * (1 - hm), hr * hm)
        for l in L[1:]:
            nm, c, wg, hr, sk = l
            cur = acc / den[..., None]
            have = np.clip(den * 2, 0, 1)
            out = 0
            for m, x in zip(kinds(hr, sk), (1 - hm, hm)):
                ov = (m * wg > 0.06) * (have > 0.2) * np.sqrt(np.clip(m * wg, 0, 1)) * have
                D = np.clip(lg(cur) - lg(c), -1.8, 1.8)
                if ov.sum() < 60:
                    a = m * wg > 0.4
                    b = (x > 0.6) & (have > 0.5)
                    g = np.median(lg(cur)[b], 0) - np.median(lg(c)[a], 0) if a.sum() > 50 and b.sum() > 50 else np.zeros(3)
                    D = np.broadcast_to(g, c.shape)
                else:
                    g = (D * ov[..., None]).sum((0, 1)) / ov.sum()
                    sv = soft(ov, 26)
                    D = (np.stack([soft(D[..., k] * ov, 26) for k in range(3)], -1) + g * 0.004) / (sv + 0.004)[..., None]
                out = out + c * np.exp(D) * x[..., None]
            ok = np.where(hm > 0.5, hr, sk)
            wt = wg**1.5 * pr[nm] * (0.02 + ok) * (1 - 0.75 * np.clip(w0 * 1.2, 0, 1))
            acc, den = acc + out * wt[..., None], den + wt
        c = acc / den[..., None]
        bad = den < 0.03
        # 정수리: 보이는 데까지의 결을 접어 올림
        lim = np.full(w, 60.0)
        for x in range(w):
            g = np.flatnonzero(~bad[:, x] & (F[:, x] > 20))
            lim[x] = F[g[0], x] - 2 if len(g) else 45
        lim = ni.gaussian_filter1d(ni.minimum_filter1d(lim, 9, mode="wrap"), 6, mode="wrap")
        for y in range(h):
            f = F[y, 0]
            m = f > lim
            if m.any():
                f2 = lim - (f - lim) * 0.6
                yy = (HI - f2) / (HI - LO) * (h - 4) + 1.5
                v = np.stack([ni.map_coordinates(c[..., k], [yy, np.arange(w)], order=1) for k in range(3)], -1)
                c[y][m] = v[m]
                bad[y][m] = False
        # 앞쪽(정수리 가까이)은 이웃 θ와 섞어 바퀴살 무늬를 누그러뜨림
        for y in np.flatnonzero(F[:, 0] > 74):
            k = float(sm(74, 90, F[y, 0])) * 40 + 0.5
            c[y] = np.stack([ni.gaussian_filter1d(c[y, :, j], k, mode="wrap") for j in range(3)], -1)
        if bad.any():
            # 살 자리는 살에서, 털 자리는 털에서 메움
            for cl in (hm > 0.5, hm <= 0.5):
                b = bad & cl
                src = ~bad & cl
                if b.any() and src.any():
                    j = ni.distance_transform_edt(~src, return_distances=False, return_indices=True)
                    f = c[tuple(j)]
                    f = np.stack([ni.gaussian_filter(f[..., k], 5) for k in range(3)], -1)
                    c = np.where(b[..., None], f, c)
        L = L
        # 이음매: 무게 경계의 낮은 빛깔 차이를 고르게
        l = np.log(np.maximum(lum(c), 2e-3))
        for m, tgt, s, amt in ((1 - hm, None, 60, 0.45), (hm, None, 50, 0.45)):
            g = ni.gaussian_filter(l * m, s) / np.maximum(ni.gaussian_filter(m, s), 1e-3)
            med = np.median(l[m > 0.7]) if (m > 0.7).any() else 0
            c = c * np.exp(-np.clip(g - med, -1.2, 1.2) * amt * m)[..., None]
            l = np.log(np.maximum(lum(c), 2e-3))
        c = self.calm(c, hm)
        # 목덜미·목은 한 빛깔로
        m = (1 - hm) * (hm < 0.3)
        g = np.stack([soft(lg(c)[..., k] * m, 30) for k in range(3)], -1) / np.maximum(soft(m, 30), 2e-3)[..., None]
        med = np.median(lg(c)[(m > 0.7) & (np.abs(ys + 0.02) < 0.05) & (A < 60)], 0) - 0.12
        c = c * np.exp(-np.clip(g - med, -1, 1) * 0.8 * (sm(-0.09, -0.125, ys) * m)[..., None])
        # 살빛: 여섯 사람을 비슷한 밝기로
        med = np.exp(np.median(lg(c)[(m > 0.7) & (np.abs(ys + 0.02) < 0.06) & (A < 55)], 0))
        k = (np.array(self.st["skin"]) / med) ** 0.85
        c = c * (1 - (1 - hm)[..., None] + (1 - hm)[..., None] * k)
        self.tex = c
        self.tones = np.median(c[(hm < 0.2) & (ys > -0.1)], 0), np.median(c[hm > 0.8], 0)
        return c, hm

    def calm(self, c, m, med=None):
        """머리털 자리: 빛깔은 사진 머리빛으로 모으고 지나치게 밝은 가닥을 누름"""
        l = lum(c)
        if med is None:
            med = np.median(l[m > 0.7])
        self.hl_med = med
        x = np.log(np.maximum(l, 1e-4) / med)
        x = np.where(x > 0, np.tanh(x / 1.5) * 1.15, x * 0.85)
        h = (med * np.exp(x))[..., None] * (0.25 * c / np.maximum(l, 1e-4)[..., None] + 0.75 * self.hue)
        return c * (1 - m[..., None]) + h * m[..., None]

    # ── 그물
    def mesh(self, n, ears=260):
        """→ 자리, 법선, 삼각형, uv(삼각형 모서리마다 0..1)"""
        from sdf import decimate

        nt = len(self.th)
        keep = self.ph > LO + 0.1
        G = self.P.reshape(-1, 3)
        tri = []
        for y in range(len(self.ph) - 1):
            a = y * nt + np.arange(nt)
            b = y * nt + (np.arange(nt) + 1) % nt
            tri += [np.stack([a, b, b + nt], 1), np.stack([a, b + nt, a + nt], 1)]
        tri = np.concatenate(tri)
        g = G[tri]
        tri = tri[np.linalg.norm(np.cross(g[:, 1] - g[:, 0], g[:, 2] - g[:, 0]), axis=1) > 1e-10]
        # 얼굴 앞쪽은 덜 줄게: 잠깐 부풀린 좌표에서 줄임
        th, ph, r = ang(G)
        q = G.copy()
        V, Tm = decimate(q, tri, n)
        V, Tm = clean(V, Tm)
        th, ph, r = ang(V)
        r2 = self.at(th, ph, self.r)
        V = C + dirs(th, ph) * r2[:, None]
        N = self.normal(th, ph)
        uv = corner_uv(V, Tm)
        out = [(V, N, Tm, uv)]
        if ears:
            E = set(self.ear.tolist())
            f = [list(dict.fromkeys(q)) for q in self.quads if all(a in E for a in q)]
            t = np.array([[a[0], a[k], a[k + 1]] for a in f for k in range(1, len(a) - 1)])
            tt = t[(self.V[t][:, :, 0] < 0).all(1)]
            a, inv = np.unique(tt, return_inverse=True)
            v0, m0 = decimate(self.V[a], inv.reshape(-1, 3), ears)
            v0, m0 = clean(v0, m0)
            for s in (-1, 1):
                v, m = v0 * [-s, 1, 1], m0 if s < 0 else m0[:, ::-1]
                # 머리털이 귀를 덮은 자리는 안으로
                nn = vnormal(v, m)
                out.append((v, nn, m, corner_uv(v, m)))
        return out

    def normal(self, th, ph, e=1.0):
        a = lambda t, p: C + dirs(t, p) * self.at(t, p, self.r)[..., None]
        p1, p0 = np.minimum(ph + e, 89.9), np.maximum(ph - e, LO)
        N = np.cross(a(th + e, ph) - a(th - e, ph), a(th, p1) - a(th, p0))
        N /= np.linalg.norm(N, axis=-1, keepdims=True) + 1e-12
        N = np.where((N * dirs(th, ph)).sum(-1, keepdims=True) < 0, -N, N)
        return np.where((ph > 84)[..., None], [0, 1.0, 0], N)


class Drape:
    """어깨로 내려온 머리(발): 목 둘레를 도는 각 ψ(뒤 = 180)와 높이 y의 판. 위쪽은 머리 껍질 속으로 들어감"""

    AX = np.array([0, 0, -0.02])

    def __init__(self, head, top, bot, edge, rad, tip=0.02, seed=1):
        """edge: [(y, ψ오른쪽(+x) 시작, ψ왼쪽(-x) 시작)], rad: (높이들, {각: 반지름들}), bot: ψ→아래 끝 높이 [(ψ, y)] (0..360, +x에서 뒤로)"""
        self.flare = 0.11
        self.h, self.top, self.bot, self.edge, self.rad, self.tip, self.seed = head, top, bot, np.array(edge, float), rad, tip, seed

    def girth(self, ps, y=1.655):
        """높이 y에서 껍질 둘레 반지름 (AX 기준)"""
        if not hasattr(self, "_g"):
            h = self.h
            i = np.array([np.argmin(np.abs(np.where(h.ph > 0, h.P[:, k, 1], 9) - y)) for k in range(len(h.th))])
            Q = h.P[i, np.arange(len(h.th))] - self.AX
            a, r = np.degrees(np.arctan2(Q[:, 0], Q[:, 2])) % 360, np.hypot(Q[:, 0], Q[:, 2])
            o = np.argsort(a)
            self._g = np.r_[a[o][-9:] - 360, a[o], a[o][:9] + 360], ni.gaussian_filter1d(r[o], 3, mode="wrap")[np.r_[-9:0, 0 : len(o), 0:9]]
        return np.interp(ps % 360, *self._g)

    def shape(self, u, v):
        """u 0..1 (오른쪽 앞 → 뒤 → 왼쪽 앞), v 0(위)..1(아래) → 자리"""
        rng = np.random.default_rng(self.seed)
        # 먼저 어림 높이로 가장자리를
        e = self.edge[np.argsort(self.edge[:, 0])]
        b = np.array(self.bot, float)
        yb0 = b[:, 1].mean()
        y = self.top + (yb0 - self.top) * v
        for _ in range(3):
            a0 = np.interp(y, e[:, 0], e[:, 1])
            a1 = 360 + np.interp(y, e[:, 0], e[:, 2])
            ps = a0 + (a1 - a0) * u
            yb = np.interp(ps, b[:, 0], b[:, 1])
            k = rng.random(4) * 6
            yb = yb + self.tip * (np.sin(ps * 0.21 + 1.3) * 0.5 + np.sin(ps * 0.47 + 4.1) * 0.5)
            y = self.top + (yb - self.top) * v
        ys, tab = self.rad
        ks = sorted(tab)
        Z = np.stack([np.interp(-y, -np.array(ys), tab[k]) for k in ks])
        r = np.zeros_like(ps)
        for i in range(len(ks) - 1):
            m = (ps >= ks[i]) & (ps <= ks[i + 1])
            t = np.clip((ps - ks[i]) / (ks[i + 1] - ks[i]), 0, 1)
            t = t * t * (3 - 2 * t)
            r = np.where(m, Z[i] * (1 - t) + Z[i + 1] * t, r)
        r = np.where(ps < ks[0], Z[0], np.where(ps > ks[-1], Z[-1], r))
        if self.h is not None:
            r = np.minimum(r, self.girth(ps) + 0.003 + self.flare * np.maximum(1.655 - y, 0))
        r = r + 0.0022 * np.sin(ps * 0.33 + y * 9) + 0.0015 * np.sin(ps * 0.71 - y * 21)
        a = np.radians(ps)
        P = np.stack([np.sin(a) * r, y, np.cos(a) * r - 0.02], -1)
        # 위쪽은 껍질 안쪽 면에 붙임
        k = sm(1.650, 1.685, y)[..., None]
        if self.h is not None:
            th, ph, rr = ang(P)
            Q = C + dirs(th, ph) * (self.h.at(th, ph, self.h.r) - 0.005)[..., None]
            P = P * (1 - k) + Q * k
        return P

    def bake(self, w, h):
        U, V = np.meshgrid((np.arange(w) + 0.5) / w, (np.arange(h) + 0.5) / h)
        P = self.shape(U, V)
        N = np.cross(np.gradient(P, axis=0), np.gradient(P, axis=1))
        N /= np.linalg.norm(N, axis=-1, keepdims=True) + 1e-12
        D = P - self.AX - np.array([0, 1, 0]) * P[..., 1:2]
        N = np.where((N * D).sum(-1, keepdims=True) < 0, -N, N)
        H_ = self.h
        lg = lambda c: np.log(np.maximum(c, 1.5e-3))
        acc, den = 0, 1e-6
        ref = None
        for nm, s, pr in (("front", H_.front, 2.0), ("side", H_.side[0], 1.5), ("flip", H_.side[1], 1.0), ("back", H_.back, 1.2)):
            uv, d = s.uv(P)
            v = s.eye - P
            f = (N * v).sum(-1) / np.linalg.norm(v, axis=-1)
            hh, ww = s.hair.shape
            q = grab(np.concatenate([s.im, ni.minimum_filter(s.hair, 25)[..., None]], -1), uv)
            ins = (uv[..., 0] > 3) & (uv[..., 1] > 3) & (uv[..., 0] < ww - 4) & (uv[..., 1] < hh - 4)
            wt = sm(0.12, 0.5, f) * ins * sm(0.5, 0.9, q[..., 3])
            c = q[..., :3]
            if nm == "back":
                c = lum(c)[..., None] * H_.hue
            m = wt > 0.3
            if m.sum() < 80:
                continue
            l = np.log(np.maximum(lum(c), 1e-3))
            g = ni.gaussian_filter(l * m, 30) / np.maximum(ni.gaussian_filter(m.astype(float), 30), 1e-3)
            c = c * np.exp(-(g - np.median(l[m])) * 0.8)[..., None]
            md = np.median(lg(c)[m], 0)
            if ref is None:
                ref = np.log(np.maximum(H_.tones[1], 1e-3))
            c = c * np.exp(ref - md)
            wt = wt**1.5 * pr
            acc, den = acc + c * wt[..., None], den + wt
        c = acc / den[..., None]
        bad = den < 0.05
        j = ni.distance_transform_edt(bad, return_distances=False, return_indices=True)
        f = c[tuple(j)]
        f = np.stack([ni.gaussian_filter(f[..., k], (14, 6)) for k in range(3)], -1)
        # 못 본 자리는 가닥 무늬로
        rng = np.random.default_rng(5)
        n = ni.gaussian_filter(rng.standard_normal((h, w)), (40, 0.9), mode="wrap")
        n2 = ni.gaussian_filter(rng.standard_normal((h, w)), (60, 5), mode="wrap")
        y, x = np.mgrid[0:h, 0:w]
        n = ni.map_coordinates(n / n.std() + 0.8 * n2 / n2.std(), [y, x + 5 * np.sin(y / 46 + x / 60)], order=1, mode="wrap")
        f = f * np.exp(0.34 * n)[..., None]
        b = ni.gaussian_filter(bad.astype(float), 5)[..., None]
        b = np.where(bad[..., None], np.maximum(b, 0.5) * 0 + 1, np.clip(b * 1.6, 0, 1))
        c = c * (1 - b) + f * b
        l = np.log(np.maximum(lum(c), 1e-4))
        g = ni.gaussian_filter(l, 34)
        c = c * np.exp(-(g - np.log(H_.hl_med)) * 0.7)[..., None]
        return H_.calm(c, np.ones(c.shape[:2]), H_.hl_med)

    def mesh(self, nu, nv, thick=0.011):
        U, V = np.meshgrid(np.linspace(0, 1, nu + 1), np.linspace(0, 1, nv + 1))
        P = self.shape(U, V)
        # 끝이 들쭉날쭉
        z = np.where(np.arange(nu + 1) % 2, 1.0, -1.0) * self.tip * 0.28
        P[-1, :, 1] += z
        N = np.cross(np.gradient(P, axis=0), np.gradient(P, axis=1))
        N /= np.linalg.norm(N, axis=-1, keepdims=True) + 1e-12
        D = P - [0, 0, -0.02]
        D[..., 1] = 0
        N = np.where((N * D).sum(-1, keepdims=True) < 0, -N, N)
        t = thick * np.minimum(1, np.minimum(U, 1 - U) * nu * 0.9)[..., None] * np.minimum(1, (1 - V) * nv * 0.9)[..., None]
        I = P - N * np.maximum(t, 0.0015)
        g = lambda a, b: a * (nu + 1) + b
        y, x = [a.ravel() for a in np.meshgrid(np.arange(nv), np.arange(nu), indexing="ij")]
        A, B, C_, D_ = g(y, x), g(y, x + 1), g(y + 1, x + 1), g(y + 1, x)
        T = np.concatenate([np.stack([A, D_, C_], 1), np.stack([A, C_, B], 1)])
        n = (nu + 1) * (nv + 1)
        V3 = np.concatenate([P.reshape(-1, 3), I.reshape(-1, 3)])
        N3 = np.concatenate([N.reshape(-1, 3), -N.reshape(-1, 3)])
        T3 = np.concatenate([T, T[:, ::-1] + n])
        uv = np.stack([U, V], -1).reshape(-1, 2)
        uv = np.concatenate([uv, uv])
        ao = np.concatenate([np.ones(n), np.full(n, 0.42)])
        k = T3[0]
        s = np.cross(V3[k[1]] - V3[k[0]], V3[k[2]] - V3[k[0]]) @ N3[k[0]]
        if s < 0:
            T3 = T3[:, ::-1]
        return V3, N3, T3, uv[T3], ao


class Tail:
    """묶은 머리: 옆 사진의 가운데 줄(화소 x, y, 반너비)을 몸 한가운데 면에 놓은 굵기 있는 줄"""

    def __init__(self, head, line, off):
        self.h, self.line = head, np.array(line, float)
        s = head.side[0]
        e = s.eye
        L = self.line
        d = np.stack([(L[:, 0] + 0.5) / 4 + s.box[0] - W / 2, -((L[:, 1] + 0.5) / 4 + s.box[1] - H / 2), np.full(len(L), -s.f)], -1) @ s.R
        k = -e[0] / d[:, 0]
        self.P = e + d * k[:, None]
        self.P[:, 1] = np.where(self.P[:, 1] > 1.70, 1.70 + (self.P[:, 1] - 1.70) * 0.55, self.P[:, 1])
        dist = np.linalg.norm(self.P - e, axis=1)
        self.w = L[:, 2] / 4 / s.f * dist * 1.2
        self.P[:, 0] += np.interp(np.arange(len(L)), [0, len(L) - 1], [0, off])
        for k, p in enumerate(self.P):
            if k < 2:
                continue
            th, ph, _ = ang(p[None] * [0, 1, 1])
            b = np.interp(p[1], [1.42, 1.50, 1.56, 1.62], [0.125, 0.108, 0.118, 0.128])
            if p[1] > 1.60:
                Q = C + dirs(np.full(60, 180.0), np.linspace(0, 80, 60)) * head.at(np.full(60, 180.0), np.linspace(0, 80, 60), head.r)[:, None]
                b = np.interp(p[1], Q[:, 1], -Q[:, 2])
            p[2] = max(p[2], -(b + self.w[k] * 0.85))
        self.s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(self.P, axis=0), axis=1))]

    def at(self, t):
        from scipy.interpolate import CubicSpline

        t = np.asarray(t) * self.s[-1]
        return CubicSpline(self.s, self.P)(t), np.interp(t, self.s, self.w)

    def bake(self, w, h):
        """세로 v = 줄을 따라, 가로 u = 반너비 -1..1"""
        from scipy.interpolate import CubicSpline

        s = self.h.side[0]
        v = (np.arange(h) + 0.5) / h * self.s[-1]
        c = CubicSpline(self.s, self.line[:, :2])
        p, t = c(v), c(v, 1)
        t /= np.linalg.norm(t, axis=1, keepdims=True)
        n = np.stack([-t[:, 1], t[:, 0]], 1)
        u = ((np.arange(w) + 0.5) / w * 2 - 1) * 0.86
        hw = np.interp(v, self.s, self.line[:, 2])
        uv = p[:, None] + n[:, None] * (u[None, :, None] * hw[:, None, None])
        q = grab(np.concatenate([s.im, ni.minimum_filter(s.hair, 5)[..., None]], -1), uv)
        c, m = q[..., :3], q[..., 3] > 0.75
        m[-int(h * 0.06):] = False
        l = np.log(np.maximum(lum(c), 1e-3))
        g = ni.gaussian_filter(l * m, 26) / np.maximum(ni.gaussian_filter(m.astype(float), 26), 1e-3)
        c = c * np.exp(-(g - np.median(l[m])) * 0.7)[..., None]
        j = ni.distance_transform_edt(~m, return_distances=False, return_indices=True)
        f = c[tuple(j)]
        f = np.stack([ni.gaussian_filter(f[..., k], (7, 1)) for k in range(3)], -1)
        c = np.where(m[..., None], c, f)
        return self.h.calm(c * self.h.hl_med / np.median(lum(c)), np.ones(c.shape[:2]), self.h.hl_med)

    def mesh(self, nu, nv):
        t = np.linspace(0, 1, nv + 1)
        P, w = self.at(t)
        T = np.gradient(P, axis=0)
        T /= np.linalg.norm(T, axis=1, keepdims=True)
        X = np.array([1.0, 0, 0])
        B = np.cross(T, X)
        B /= np.linalg.norm(B, axis=1, keepdims=True)
        a = np.arange(nu) / nu * 2 * np.pi
        k = 1 + 0.10 * np.sin(a[None] * 5 + t[:, None] * 7) * np.clip(t[:, None] * 4, 0, 1)
        V = P[:, None] + (np.cos(a)[None, :, None] * B[:, None] * 0.92 + np.sin(a)[None, :, None] * X * 1.35) * (w[:, None] * k)[..., None]
        V[-1] = P[-1] + (V[-1] - P[-1]) * 0.15
        N = V - P[:, None]
        N /= np.linalg.norm(N, axis=-1, keepdims=True) + 1e-9
        y, x = [q.ravel() for q in np.meshgrid(np.arange(nv), np.arange(nu), indexing="ij")]
        g = lambda i, j: i * nu + j % nu
        A, B_, C_, D_ = g(y, x), g(y, x + 1), g(y + 1, x + 1), g(y + 1, x)
        F = np.concatenate([np.stack([A, B_, C_], 1), np.stack([A, C_, D_], 1)])
        V, N = V.reshape(-1, 3), N.reshape(-1, 3)
        n = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
        if (n * N[F[:, 0]]).sum() < 0:
            F = F[:, ::-1]
        uv = np.stack([np.broadcast_to(0.5 + 0.5 * np.cos(a) , (nv + 1, nu)), np.broadcast_to(t[:, None], (nv + 1, nu))], -1).reshape(-1, 2)
        return V, N, F, uv[F], np.ones(len(V))


def extra(h):
    """긴 머리·묶은 머리"""
    if h.i == "f1":
        ys = (1.68, 1.60, 1.52, 1.45, 1.38, 1.28)
        return Drape(h, 1.69, [(0, 1.345), (70, 1.325), (120, 1.30), (180, 1.27), (240, 1.29), (300, 1.32), (360, 1.35)],
                     [(1.70, 52, -86), (1.62, 50, -94), (1.53, 40, -104), (1.45, 22, -112), (1.30, 26, -118)],
                     (ys, {25: (.118, .120, .124, .150, .170, .172), 60: (.112, .115, .116, .132, .142, .140), 90: (.106, .110, .114, .118, .120, .118), 135: (.118, .126, .128, .128, .135, .140), 180: (.116, .122, .118, .122, .138, .142), 225: (.118, .128, .132, .134, .140, .142), 270: (.108, .118, .126, .130, .125, .120)}), 0.022)
    if h.i == "f2":
        ys = (1.68, 1.60, 1.54, 1.50, 1.47)
        return Drape(h, 1.69, [(0, 1.482), (180, 1.474), (360, 1.478)],
                     [(1.70, 78, -70), (1.62, 92, -58), (1.57, 78, -52), (1.52, 60, -46), (1.47, 54, -44)],
                     (ys, {50: (.110, .112, .112, .106, .094), 90: (.106, .110, .114, .111, .100), 135: (.118, .128, .128, .122, .108), 180: (.116, .124, .120, .112, .098), 225: (.118, .128, .130, .124, .110), 270: (.108, .114, .117, .113, .100), 315: (.106, .110, .110, .104, .092)}), 0.008, 3)
    if h.i == "f3":
        return Tail(h, [(500, 150, 26), (400, 95, 52), (290, 125, 78), (225, 260, 88), (210, 430, 86), (195, 620, 86), (155, 820, 95), (140, 1000, 85), (140, 1180, 62), (150, 1300, 22)], 0.018)
    return None


def vnormal(V, T):
    n = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]])
    N = np.zeros_like(V)
    for k in range(3):
        np.add.at(N, T[:, k], n)
    return N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-12)


def clean(V, T):
    g = V[T]
    a = np.linalg.norm(np.cross(g[:, 1] - g[:, 0], g[:, 2] - g[:, 0]), axis=1)
    T = T[a > 2e-9]
    u, i = np.unique(T, return_inverse=True)
    return V[u], i.reshape(-1, 3)


def corner_uv(V, T):
    th, ph, _ = ang(V)
    t = th[T]
    p = ph[T]
    # 정수리 꼭짓점은 이웃 θ를 따름
    pole = p > 89
    m = np.where(pole, np.nan, t)
    big = np.nanmax(m, 1) - np.nanmin(m, 1) > 180
    t = np.where(big[:, None] & (t < 0), t + 360, t)
    mean = np.nanmean(np.where(pole, np.nan, t), 1)
    t = np.where(pole, mean[:, None], t)
    t = np.where((mean > 180)[:, None], t - 360, t)
    return np.stack([th2u(t), (HI - p) / (HI - LO)], -1)


STY = dict(  # skin: 살빛(선형 rgb)
    f1=dict(skin=(0.6, 0.37, 0.26), long=True, low=20, bang=0.008, ramp=0.03),
    f2=dict(skin=(0.61, 0.375, 0.27), long=True, low=14, ramp=0.028),
    f3=dict(skin=(0.58, 0.345, 0.235), fold=True, low=22, ramp=0.045, max=0.026, nape=-0.09),
    m1=dict(skin=(0.52, 0.3, 0.2), nose=0.009, fwd=0.024, bk=0.026, ramp=0.022, bang=0.012, low=2),
    m2=dict(skin=(0.5, 0.28, 0.18), nose=0.009, fwd=0.026, bk=0.026, ramp=0.026, bang=0.010, low=2),
    m3=dict(skin=(0.51, 0.285, 0.185), nose=0.009, fwd=0.024, bk=0.024, ramp=0.024, bang=0.012, low=2),
)
