"""사진 머리 위에 가닥을 심음: 앞 판·겉면(photowig.py)은 속을 메우는 바탕으로만 쓰고, 사진 속 머릿결을 따라 얇은 가닥 띠를 여러 겹 얹음.
  띠마다 사진에서 읽은 빛깔을 꼭짓점에 담아 햇빛 받은 가닥·그늘진 가닥이 사진 그대로 보이고, 윤곽은 가닥 끝이 만들어 어느 쪽에서 봐도 찢겨 보이지 않음."""
import numpy as np
from scipy import ndimage as ni
from photo import sm, lum
from photohair import unit

K = 6  # 띠 하나의 마디 수
CELL = 7  # 타래 그림 칸 수 (hair.py atlas)
g = ni.gaussian_filter


def flat(c, a, k, wide, amt, lift=1.0):
    """넓은 햇빛 얼룩을 amt 만큼 덜어 낸 빛깔 (선형)"""
    L = np.log(np.maximum(c, 1e-4))
    w = a**2 + 1e-6
    q = g(w, wide)
    lo = np.stack([g(L[..., j] * w, wide) / q for j in range(3)], -1)
    ref = np.median(L[a > 0.95], 0)
    return np.exp(L + (ref - lo) * amt + np.log(lift))


def flow(P, comb, crown=(0.0, -0.070)):
    """머릿결이 흐르는 쪽 (3차원). comb: 숫자 = 그 자리(x) 가르마에서 양옆으로, None = 정수리에서 사방으로, "back" = 이마에서 뒤로, (x, y, z) = 묶은 자리로 모임"""
    y = P[..., 1]
    n = outward(P)
    dn = np.array([0, -1.0, 0]) + n * n[..., 1:2]
    lay = lambda d: d - n * (d * n).sum(-1, keepdims=True)
    if isinstance(comb, tuple):
        return unit(lay(np.array(comb) - P))
    if comb == "back":
        side = np.stack([np.sign(P[..., 0]) * 0.35, 0 * y, 0 * y - 1.0], -1)
        t = sm(0.0, 0.10, np.maximum(-P[..., 2], 0) + np.maximum(1.70 - y, 0) * 0.8)[..., None]
        return unit(lay(side) * (1 - t) + dn * t)
    if comb is None:
        c = np.stack([0 * y + crown[0], y, 0 * y + crown[1]], -1)
    else:
        c = np.stack([0 * y + comb, y, np.clip(P[..., 2], crown[1], 0.09)], -1)
    d = P - c
    l = np.linalg.norm(d, axis=-1, keepdims=True)
    t = sm(0.02, 0.10, l[..., 0])[..., None]
    return unit(lay(d / np.maximum(l, 1e-4)) * (1 - t) + dn * t * 1.2 + dn * 0.12)


class Patch:
    """자리 격자 P(ny, nx, 3)와 그 위의 사진 (h, w). d3: 자리마다 머릿결이 흐를 만한 쪽, trust: 사진 속 결을 믿는 정도(격자)"""

    def __init__(self, P, st, off, col, al, d3, trust, skin=None, prior=0.05, blur=6.0):
        self.P, self.st, self.off, self.al = P, np.asarray(st, float), np.asarray(off, float), al
        self.h, self.w = al.shape
        self.skin = skin
        # 3차원 방향 → 그림 위 방향
        Ju, Jv = np.gradient(P, axis=1) / self.st[0], np.gradient(P, axis=0) / self.st[1]
        a_, b_, c_ = (Ju * Ju).sum(-1), (Ju * Jv).sum(-1), (Jv * Jv).sum(-1)
        ru, rv = (Ju * d3).sum(-1), (Jv * d3).sum(-1)
        det = a_ * c_ - b_ * b_ + 1e-14
        dg = np.stack([(c_ * ru - b_ * rv) / det, (a_ * rv - b_ * ru) / det], -1)
        dg = unit(dg)
        yy, xx = np.mgrid[: self.h, : self.w]
        q = [(yy - self.off[1]) / self.st[1], (xx - self.off[0]) / self.st[0]]
        up = lambda M: ni.map_coordinates(M, q, order=1, mode="nearest")
        down = unit(np.stack([up(dg[..., 0]), up(dg[..., 1])], -1))
        tr = up(trust)
        w = np.clip(al, 0, 1) + 1e-4
        self.col = np.stack([g(col[..., j] * w, 2.0) / g(w, 2.0) for j in range(3)], -1)
        # 결 방향: 밝기의 기울기에 수직
        L = np.log(np.maximum(lum(col), 1e-4))
        L = L - g(L * w, 12) / g(w, 12)
        m = al > 0.8
        gx, gy = g(L, 1.3, order=(0, 1)), g(L, 1.3, order=(1, 0))
        e = ni.binary_erosion(m, iterations=5)
        J = np.stack([gx * gx, gx * gy, gy * gy], -1) * e[..., None]
        n = np.quantile((J[..., 0] + J[..., 2])[e], 0.9)
        J = J / (J[..., :1] + J[..., 2:] + 0.25 * n)
        J = np.stack([g(J[..., k], blur) for k in range(3)], -1)
        co = np.sqrt((J[..., 0] - J[..., 2]) ** 2 + 4 * J[..., 1] ** 2) / (J[..., 0] + J[..., 2] + 1e-6)
        J = J * (co**1.5)[..., None]
        J2 = sum(np.stack([g(J[..., k], blur * s) for k in range(3)], -1) * t for s, t in ((1.0, 1.0), (3.0, 0.35), (8.0, 0.12)))
        # 결이 안 보이는 데는 아래로
        dx, dy = down[..., 0], down[..., 1]
        J2 = J2 * tr[..., None] + (prior + 0.5 * (1 - tr))[..., None] * np.stack([dy * dy, -dx * dy, dx * dx], -1)
        th = 0.5 * np.arctan2(2 * J2[..., 1], J2[..., 0] - J2[..., 2])  # 기울기의 방향
        d = np.stack([-np.sin(th), np.cos(th)], -1)
        s = np.sign((d * down).sum(-1))
        self.dir = d * np.where(s == 0, 1, s)[..., None]
        self.co = co

    def at(self, M, p, o=1):
        q = [np.clip(p[..., 1], 0, self.h - 1), np.clip(p[..., 0], 0, self.w - 1)]
        if M.ndim == 2:
            return ni.map_coordinates(M, q, order=o, mode="nearest")
        return np.stack([ni.map_coordinates(M[..., k], q, order=o, mode="nearest") for k in range(M.shape[-1])], -1)

    def pos(self, p):
        q = (p - self.off) / self.st
        return np.stack([ni.map_coordinates(self.P[..., k], [q[..., 1], q[..., 0]], order=1, mode="nearest") for k in range(3)], -1)

    def trace(self, p, length, step, out=0.006, cut=0.45):
        """씨 자리 p(n, 2)에서 위아래로 결을 따라감 → 마디 (n, K, 2)와 실제 길이"""
        n = len(p)
        half = []
        for sgn, part in ((-1, 0.45), (1, 0.55)):
            q, L, live, run = p.copy(), np.zeros(n), np.ones(n, bool), np.zeros(n)
            X, pts = self.pos(q), [q.copy()]
            d0 = self.at(self.dir, q, 0) * sgn
            for _ in range(90):
                d = self.at(self.dir, q, 0)
                d = d * np.sign((d * d0).sum(-1) + 1e-9)[:, None]
                d = unit(d0 * 0.5 + d * 0.5)
                q2 = q + d * step * live[:, None]
                X2 = self.pos(q2)
                l = np.linalg.norm(X2 - X, axis=-1)
                a = self.at(self.al, q2)
                run = np.where(a < cut, run + l, 0)
                if self.skin is not None:  # 이마·볼로는 삐져나오지 않게
                    run = run + (self.at(self.skin, q2) > 0.5) * l * 4
                ok = live & (L + l < length * part) & (run <= (out if sgn > 0 else 0.0015))
                q = np.where(ok[:, None], q2, q)
                X = np.where(ok[:, None], X2, X)
                L = np.where(ok, L + l, L)
                live, d0 = ok, d
                pts.append(q.copy())
                if not live.any():
                    break
            half.append((np.stack(pts, 1), L))
        A, B = half[0][0][:, ::-1], half[1][0][:, 1:]
        Q = np.concatenate([A, B], 1)
        X = self.pos(Q)
        s = np.concatenate([np.zeros((n, 1)), np.cumsum(np.linalg.norm(np.diff(X, axis=1), axis=-1), 1)], 1)
        T = s[:, -1]
        t = np.linspace(0, 1, K) * T[:, None]
        i = np.clip((s[:, None, :] <= t[..., None] + 1e-9).sum(-1) - 1, 0, s.shape[1] - 2)
        s0, s1 = np.take_along_axis(s, i, 1), np.take_along_axis(s, i + 1, 1)
        f = np.clip((t - s0) / np.maximum(s1 - s0, 1e-9), 0, 1)[..., None]
        k = np.arange(n)[:, None]
        return Q[k, i] * (1 - f) + Q[k, i + 1] * f, T


def cards(pt, w, n, rng, length, width, lift, nor, step=5.0, out=0.006, curl=0.0, hang=0.0, trim=None):
    """pt: Patch, w: 씨를 뿌릴 무게 (h, w), nor(P) → 겉으로 나가는 법선. → 띠 묶음(자리·법선·결·그림 자리·빛깔·끝 정도)"""
    s = 4
    W = np.maximum(w[::s, ::s], 0).astype(float)
    yy, xx = np.mgrid[: W.shape[0], : W.shape[1]] * s
    X = pt.pos(np.stack([xx, yy], -1).astype(float))
    area = np.linalg.norm(np.cross(np.gradient(X, axis=0), np.gradient(X, axis=1)), axis=-1)
    W = W * np.minimum(area, np.quantile(area[W > 0.1], 0.98))
    c = np.cumsum(W.ravel())
    k = np.searchsorted(c, (np.arange(n) + rng.random(n)) / n * c[-1])
    p = np.stack([xx.ravel()[k], yy.ravel()[k]], 1) + rng.random((n, 2)) * s
    L = rng.uniform(*length, n)
    cutk = trim(pt.pos(p)) if trim else 1.0  # 옆·뒤 아래쪽은 짧게
    L = L * cutk
    Q, T = pt.trace(p, L, step, out)
    keep = T > np.minimum(length[0] * 0.45, 0.03) * cutk
    Q, T = Q[keep], T[keep]
    n = len(Q)
    P = pt.pos(Q)
    P = ni.gaussian_filter1d(P, 0.7, axis=1, mode="nearest")
    L = L[keep]
    if hang:  # 사진이 끝나는 자리(어깨·사진 가장자리)에서 뚝 잘리지 않게 결을 이어 아래로
        ex = np.clip(L - T, 0, hang) * rng.uniform(0.3, 1.0, n) * sm(1.60, 1.55, P[:, -1, 1])
        e_ = unit(unit(P[:, -1] - P[:, -2]) * 0.5 + np.array([0, -1.0, 0]) + rng.normal(0, 0.10, (n, 3)))
        s_ = np.linspace(0, 1, K)
        go = s_[None] * (T + ex)[:, None]
        i = np.clip((go / np.maximum(T, 1e-6)[:, None] * (K - 1)), 0, K - 1)
        i0 = np.minimum(i.astype(int), K - 2)
        f_ = (i - i0)[..., None]
        kk = np.arange(n)[:, None]
        P = P[kk, i0] * (1 - f_) + P[kk, i0 + 1] * f_ + e_[:, None] * np.maximum(go - T[:, None], 0)[..., None]
        T = T + ex
    N = unit(nor(P))
    t = np.linspace(0, 1, K)
    tan = unit(np.gradient(P, axis=1))
    N = unit(N - tan * (N * tan).sum(-1, keepdims=True))
    h = lift[0] + (lift[1] - lift[0]) * rng.random(n) ** 1.6
    rise = np.interp(t, [0, 0.22, 0.7, 1], [0.25, 1, 1, 0.8])
    fl = rng.normal(0, 1, n)[:, None] * np.maximum(t - 0.6, 0) ** 1.5 * 0.010 * np.minimum(T / 0.08, 1)[:, None]
    side = np.cross(tan, N)
    sw = (rng.normal(0, 1, n)[:, None] * np.sin(t * 3.1 + rng.uniform(0, 6, n)[:, None]) * (0.0012 + curl))[..., None]
    P = P + N * (h[:, None] * rise + np.maximum(fl, -h[:, None] * 0.7))[..., None] + side * sw
    # 조금 기운 띠: 얇은 판으로 안 보이게
    a = rng.normal(0, 0.30, n)[:, None, None]
    B = side * np.cos(a) + N * np.sin(a)
    Nc = N * np.cos(a) - side * np.sin(a)
    wd = rng.uniform(*width, n)[:, None] * np.interp(t, [0, 0.15, 0.6, 1], [0.8, 1.0, 1.0, 0.7]) * (0.45 + 0.55 * (cutk[keep] if trim else 1.0) * np.ones(n))[:, None]
    cell = rng.integers(0, CELL, n)
    fp = rng.random(n) < 0.5
    e = np.array([-0.5, 0.5])
    X = P[:, :, None] + B[:, :, None] * (wd[..., None] * e)[..., None]
    # 가운데가 살짝 불룩한 법선
    Nn = unit(Nc[:, :, None] + B[:, :, None] * (e * 0.8)[None, None, :, None])
    u = np.where(fp[:, None], 0.96 - np.array([0, 1]) * 0.92, 0.04 + np.array([0, 1]) * 0.92)
    U = np.stack([np.broadcast_to(((cell[:, None] + u) / 8)[:, None], (n, K, 2)), np.broadcast_to((0.02 + t * 0.96)[None, :, None], (n, K, 2))], -1)
    dq = unit(np.gradient(Q, axis=1))
    dq = np.stack([-dq[..., 1], dq[..., 0]], -1)[:, :, None] * (e * 7.0)[None, None, :, None]
    C = pt.at(pt.col, Q[:, :, None] + dq)
    C = C * np.exp(rng.normal(0, 0.20, n))[:, None, None, None] * rng.uniform(0.96, 1.04, (n, 1, 1, 3))
    Tn = np.broadcast_to(tan[:, :, None], (n, K, 2, 3))
    dep = np.clip((h - lift[0]) / max(lift[1] - lift[0], 1e-6), 0, 1)
    D = np.broadcast_to(dep[:, None, None], (n, K, 2))
    R = np.broadcast_to(rng.random(n)[:, None, None], (n, K, 2))
    j = np.arange(n * K * 2).reshape(n, K, 2)
    a0, b0, c0, d0 = j[:, :-1, 0], j[:, 1:, 0], j[:, 1:, 1], j[:, :-1, 1]
    I = np.concatenate([np.stack([a0, b0, c0], -1).reshape(-1, 3), np.stack([a0, c0, d0], -1).reshape(-1, 3)])
    f = lambda x, m: np.ascontiguousarray(x).reshape(-1, m)
    return dict(pos=f(X, 3), nor=f(Nn, 3), tan=f(Tn, 3), uv=f(U, 2), rgb=f(C, 3), dep=D.reshape(-1).copy(), rnd=R.reshape(-1).copy(), idx=I)


def merge(L):
    r, b, I = {}, 0, []
    for l in L:
        I.append(l["idx"] + b)
        b += len(l["pos"])
    for k in L[0]:
        r[k] = np.concatenate(I) if k == "idx" else np.concatenate([l[k] for l in L])
    return r


EYE_Y = 1.632
AXIS = np.array([0, 1.632 + 0.040, -0.020])


def outward(P):
    """머리 가운데 축에서 바깥으로"""
    y = P[..., 1]
    c = np.stack([0 * y, np.minimum(y, AXIS[1]), 0 * y + AXIS[2]], -1)
    return unit(P - c)


def grid_of(uv, pos, w, h, st):
    """앞 판의 꼭짓점들 → 성긴 격자 (빈 칸은 가장 가까운 값)"""
    G = np.full(((h - 1) // st + 1, (w - 1) // st + 1, 3), np.nan)
    p = np.round((uv * [w, h] - 0.5) / st).astype(int)
    G[p[:, 1], p[:, 0]] = pos
    bad = np.isnan(G[..., 0])
    i = ni.distance_transform_edt(bad, return_distances=False, return_indices=True)
    G = G[tuple(i)]
    for _ in range(3):  # 빈 칸은 매끈하게
        s = np.stack([g(G[..., k], 1.5) for k in range(3)], -1)
        G = np.where(bad[..., None], s, G)
    return G


LOOK = {  # 띠 수(앞·겉면), 길이, 너비, 뜨는 높이, 햇빛 덜기, 밝기, 끝을 늘어뜨리는 길이
    "long": dict(n=(1500, 2300), length=(0.06, 0.16), width=(0.0030, 0.0068), lift=(0.0004, 0.0050), flat=0.40, gain=1.15, hang=0.05, out=0.006),
    "bob": dict(n=(1300, 2100), length=(0.05, 0.13), width=(0.0030, 0.0066), lift=(0.0004, 0.0050), flat=0.40, gain=1.15, hang=0.02, out=0.006),
    "tail": dict(n=(1200, 1700), length=(0.05, 0.12), width=(0.0026, 0.0054), lift=(0.0002, 0.0030), flat=0.65, gain=0.75, hang=0.0, out=0.004),
    "short": dict(n=(1100, 1900), length=(0.022, 0.060), width=(0.0024, 0.0052), lift=(0.0002, 0.0050), flat=0.40, gain=1.20, hang=0.0, out=0.0025),
}


def blend_in(cs, al, P, cf, a, D, wide=70):
    """겉면의 넓은 밝기·빛깔을, 앞 사진과 겹치는 데에서 앞 사진에 맞추고 멀어질수록 스르르 놓음"""
    H, W = al.shape
    ny, nx = P.shape[:2]
    X = (P - D["o"]) @ D["R"].T + D["t"]
    d, f = -X[..., 2], float(D["f"])
    uv = np.stack([(f * X[..., 0] / d + 257 - D["box"][0]) * 4 - 0.5, (-f * X[..., 1] / d + 333 - D["box"][1]) * 4 - 0.5], -1)
    e = unit(-D["R"].T @ D["t"] + D["o"] - P)
    ff = (outward(P) * e).sum(-1)
    gy, gx = np.meshgrid(np.linspace(0, ny - 1, H), np.linspace(0, nx - 1, W), indexing="ij")
    up = lambda M: ni.map_coordinates(M, [gy, gx], order=1)
    u, v, ff = up(uv[..., 0]), up(uv[..., 1]), up(ff)
    at = lambda M: ni.map_coordinates(M, [v, u], order=1, mode="constant")
    w = sm(0.10, 0.45, ff) * at(sm(0.7, 0.95, g(a, 6))) * al + 0.0
    lc, lf = np.log(np.maximum(cs, 1e-4)), np.log(np.maximum(cf, 1e-4))
    gw = lambda x, k: g(x, k, mode=("nearest", "wrap"))
    q = gw(w, wide)
    dl = np.stack([gw((at(lf[..., j]) - lc[..., j]) * w, wide) for j in range(3)], -1) / (q + 0.004)[..., None]
    return np.exp(lc + np.clip(dl, -1.0, 1.0))


def ribbon(P, N, rgb, dep, rng, width):
    """마디 자리 P(n, K, 3)·겉 법선 N → 띠 묶음 (cards와 같은 꼴)"""
    n = len(P)
    t = np.linspace(0, 1, K)
    tan = unit(np.gradient(P, axis=1))
    N = unit(N - tan * (N * tan).sum(-1, keepdims=True))
    side = np.cross(tan, N)
    a = rng.normal(0, 0.35, n)[:, None, None]
    B, Nc = side * np.cos(a) + N * np.sin(a), N * np.cos(a) - side * np.sin(a)
    wd = rng.uniform(*width, n)[:, None] * np.interp(t, [0, 0.15, 0.6, 1], [0.8, 1.0, 1.0, 0.6])
    e = np.array([-0.5, 0.5])
    X = P[:, :, None] + B[:, :, None] * (wd[..., None] * e)[..., None]
    Nn = unit(Nc[:, :, None] + B[:, :, None] * (e * 0.8)[None, None, :, None])
    u = 0.04 + np.array([0, 1]) * 0.92
    U = np.stack([np.broadcast_to(((rng.integers(0, CELL, n)[:, None] + u) / 8)[:, None], (n, K, 2)), np.broadcast_to((0.02 + t * 0.96)[None, :, None], (n, K, 2))], -1)
    C = np.broadcast_to((rgb * np.exp(rng.normal(0, 0.22, n))[:, None])[:, None, None], (n, K, 2, 3))
    j = np.arange(n * K * 2).reshape(n, K, 2)
    a0, b0, c0, d0 = j[:, :-1, 0], j[:, 1:, 0], j[:, 1:, 1], j[:, :-1, 1]
    I = np.concatenate([np.stack([a0, b0, c0], -1).reshape(-1, 3), np.stack([a0, c0, d0], -1).reshape(-1, 3)])
    f = lambda x, m: np.ascontiguousarray(x).reshape(-1, m)
    one = lambda v: np.ascontiguousarray(np.broadcast_to(v[:, None, None], (n, K, 2))).reshape(-1)
    return dict(pos=f(X, 3), nor=f(Nn, 3), tan=f(np.broadcast_to(tan[:, :, None], X.shape), 3), uv=f(U, 2), rgb=f(C, 3), dep=one(dep), rnd=one(rng.random(n)), idx=I)


def tail(tie, rng, rgb, n=950):
    """높이 묶은 머리: 묶은 자리에서 뒤로 솟았다가 등으로 떨어지는 다발 + 묶은 자리를 감은 가닥"""
    from scipy.interpolate import CubicSpline

    x, y, z = tie
    C = np.array([[x, y, z], [x, y + 0.020, z - 0.040], [x, y - 0.020, z - 0.082], [x + 0.004, y - 0.110, z - 0.092], [x + 0.008, y - 0.220, z - 0.078], [x + 0.006, y - 0.330, z - 0.060]])
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]
    s = s / s[-1]
    cs = CubicSpline(s, C)
    rad = lambda t: np.interp(t, [0, 0.08, 0.25, 0.5, 0.8, 1], [0.011, 0.020, 0.032, 0.036, 0.028, 0.010])
    t0 = np.where(rng.random(n) < 0.35, 0, rng.uniform(0, 0.62, n))
    t1 = np.minimum(t0 + rng.uniform(0.30, 0.55, n), rng.uniform(0.82, 1.06, n))
    t = t0[:, None] + (t1 - t0)[:, None] * np.linspace(0, 1, K)
    rho, ph = np.sqrt(rng.random(n)) ** 0.7, rng.uniform(0, 2 * np.pi, n)
    ph = ph[:, None] + (t - t0[:, None]) * rng.normal(0, 0.5, n)[:, None]
    c, d = cs(np.clip(t, 0, 1)), unit(cs(np.clip(t, 0, 1), 1))
    c = c + d * np.maximum(t - 1, 0)[..., None] * 0.35
    e1 = np.broadcast_to([1.0, 0, 0], c.shape)
    e2 = np.cross(d, e1)
    out = e1 * np.cos(ph)[..., None] * 1.15 + e2 * np.sin(ph)[..., None]
    wob = rng.normal(0, 0.0022, (n, K, 3)) * np.linspace(0, 1, K)[None, :, None]
    P = c + out * (rad(t) * rho[:, None])[..., None] + ni.gaussian_filter1d(wob, 1, axis=1)
    A = ribbon(P, out, rgb * (0.45 + 0.55 * rho[:, None] ** 2), rho, rng, (0.0035, 0.0075))
    m = 34  # 묶은 자리를 감은 가닥
    a = rng.uniform(0, 2 * np.pi, m)[:, None] + np.linspace(0, 1.5, K)
    ax = unit(cs(0.03, 1))
    f1 = np.array([1.0, 0, 0])
    f2 = np.cross(ax, f1)
    o_ = f1 * np.cos(a)[..., None] + f2 * np.sin(a)[..., None]
    Q = cs(0.03) + o_ * 0.0165 + ax * rng.uniform(-0.007, 0.007, m)[:, None, None]
    return merge([A, ribbon(Q, o_, np.tile(rgb * 0.5, (m, 1)), np.ones(m) * 0.8, rng, (0.004, 0.006))])


def fringe(D, rng, rgb, n=100, wide=0.040, tip=0.012):
    """살이 비치는 앞머리: 이마 머리선에서 눈썹께로 떨어지는 성긴 가닥 (사진에선 너무 가늘어 판으로 안 떠짐)"""
    from scipy.interpolate import LinearNDInterpolator, NearestNDInterpolator

    V = D["skull"]
    V = V[(V[:, 2] > 0.02) & (V[:, 1] > EYE_Y - 0.03)]
    V = np.unique(V.round(4), axis=0)
    f, f0 = LinearNDInterpolator(V[:, :2], V[:, 2]), NearestNDInterpolator(V[:, :2], V[:, 2])
    z = lambda x, y: np.where(np.isnan(f(x, y)), f0(x, y), f(x, y))
    # 가닥은 몇 올씩 모여 갈래를 이룸
    m = 13
    c = np.linspace(-1, 1, m) + rng.normal(0, 0.05, m)
    j = rng.integers(0, m, n)
    x0 = c[j] * 0.024 + rng.normal(0, 0.0030, n)
    x1 = c[j] * wide * (1 + 0.15 * np.abs(c[j])) + rng.normal(0, 0.0022, n) + 0.002
    y0 = EYE_Y + 0.071 - 6.0 * x0**2 + rng.uniform(-0.002, 0.006, n)
    y1 = EYE_Y + tip - 9.0 * x1**2 + rng.normal(0, 0.0045, n) + 0.006 * rng.random(m)[j]
    t = np.linspace(0, 1, K)[None]
    X = x0[:, None] + (x1 - x0)[:, None] * t**1.35
    Y = y0[:, None] + (y1 - y0)[:, None] * t
    off = np.interp(t[0], [0, 0.3, 0.75, 1], [0.0030, 0.0105, 0.0090, 0.0050])[None] + rng.uniform(0, 0.0035, n)[:, None]
    Z = z(X.ravel(), Y.ravel()).reshape(X.shape) + off
    P = np.stack([X, Y, Z], -1)
    N = unit(np.stack([X * 6, 0 * X + 0.15, 0 * X + 1], -1))
    return ribbon(P, N, np.tile(rgb, (n, 1)), rng.random(n) * 0.5 + 0.5, rng, (0.0010, 0.0026))


def wisps(rng, rgb, n=26):
    """묶고 남은 귀밑 잔머리"""
    s = np.where(np.arange(n) % 2, 1.0, -1.0)
    b = rng.random(n)
    r0 = np.stack([0.060 + 0.006 * b, EYE_Y + 0.052 - 0.030 * b, 0.050 - 0.034 * b], 1)
    r1 = np.stack([0.0775 + 0 * b, EYE_Y - 0.004 - 0.010 * b, 0.040 - 0.030 * b], 1)
    r2 = np.stack([0.0675 + rng.normal(0, 0.004, n), EYE_Y - 0.055 - 0.050 * rng.random(n), 0.042 - 0.034 * b + rng.normal(0, 0.005, n)], 1)
    t = np.linspace(0, 1, K)[None, :, None]
    P = r0[:, None] * (1 - t) ** 2 + 2 * r1[:, None] * t * (1 - t) + r2[:, None] * t**2
    P[..., 0] = P[..., 0] * s[:, None] + 0.0015 * np.sin(t[..., 0] * 5 + rng.uniform(0, 6, n)[:, None])
    N = unit(np.stack([s[:, None] * np.ones((n, K)), 0 * P[..., 1], 0 * P[..., 1] + 0.5], -1))
    return ribbon(P, N, np.tile(rgb, (n, 1)), rng.random(n), rng, (0.0010, 0.0022))


def build(D, lock, seed=3):
    """D: photowig가 만든 겉면과 앞 판, lock: faces.py에 적은 모양 → (띠, 바탕 판 둘, 바탕 그림(sRGB+투명도))"""
    from photo import tolin
    from photohair import tosrgb
    from PIL import Image

    k = {**LOOK[lock["look"]], **{a: b for a, b in lock.items() if a in LOOK["long"]}}
    comb = lock.get("comb")
    rng = np.random.default_rng(seed)
    a, al = D["a"], D["al"]
    h, w = a.shape
    H, W = al.shape
    s = int(D["st"])
    yy, xx = np.mgrid[:h, :w]
    # 앞 판
    G = grid_of(D["fuv"], D["fpos"], w, h, s)
    if lock.get("tuck"):  # 짧거나 묶은 머리: 옆·뒤 머리선으로 갈수록 살에 붙음 (모자처럼 뜨지 않게)
        from face import hairline

        from scipy.spatial import cKDTree

        tree = cKDTree(D["skull"])

        def tk(X, side):
            d, j = tree.query(X, k=6)
            far = ((X[..., None, :] - D["skull"][j]) * outward(X)[..., None, :]).sum(-1).mean(-1)  # 살에서 뜬 두께
            m = lock["tuck"] * (1 - sm(0.0, 0.050, hairline(X))) * side
            return X - outward(X) * np.clip(np.minimum(m, far - 0.0045), 0, None)[..., None]

        D = {**D, "P": tk(D["P"], sm(0.03, -0.01, D["P"][..., 2]))}
        G = tk(G, sm(0.050, 0.066, np.abs(G[..., 0])))
    cf = flat(tolin(D["fg"]), a, 0, 0.045 * w, k["flat"], k["gain"]) * np.array(lock.get("grade", (1, 1, 1)))
    op = ni.binary_opening(np.pad(a > 0.5, 20, mode="edge"), iterations=1, structure=np.hypot(*np.mgrid[-9:10, -9:10]) < 9.5)[20:-20, 20:-20]
    lb, n_ = ni.label(op)
    if n_ > 1:
        sz = np.bincount(lb.ravel())[1:]
        op = np.concatenate([[False], sz > sz.max() * 0.05])[lb]
    thin = g(ni.maximum_filter(op, 25).astype(float), 3)  # 따로 떨어진 가는 가닥
    if lock.get("tie"):  # 사진에서 옆으로 보이는 묶은 머리는 빼고 머리통에 붙은 것만 (다발은 뒤에 따로 지음)
        X = (D["P"].reshape(-1, 3) - D["o"]) @ D["R"].T + D["t"]
        px = np.stack([(float(D["f"]) * X[:, 0] / -X[:, 2] + 257 - D["box"][0]) * 4, (float(D["f"]) * X[:, 1] / X[:, 2] + 333 - D["box"][1]) * 4], -1).round().astype(int)
        px = px[(px >= 0).all(1) & (px[:, 0] < w) & (px[:, 1] < h) & (D["P"].reshape(-1, 3)[:, 1] > 1.60)]
        M = np.zeros((h, w))
        M[px[:, 1], px[:, 0]] = 1
        thin = thin * g(ni.minimum_filter(ni.maximum_filter(M, 61), 45), 4)
    a = a * thin
    skin = g(D["mask"][..., 1] * (a < 0.5), 2)
    trust = lambda X: (sm(1.500, 1.600, X[..., 1]) * 0.65 + 0.35) * lock.get("trust", 1.0)
    # 사진기를 비스듬히 비낀 자리: 결이 뭉개져 보이고 가장자리가 톱니처럼 늘어남
    nn = unit(np.cross(np.gradient(G, axis=0), np.gradient(G, axis=1)))
    look = np.abs((nn * unit(-D["R"].T @ D["t"] + D["o"] - G)).sum(-1))
    look = g(look, 1.5)
    F = Patch(G, (s, s), (0, 0), cf, a, flow(G, comb), trust(G) * (0.1 + 0.9 * sm(0.30, 0.65, look)), skin)
    # 겉면: 앞 사진에 얼굴·목으로 보이는 자리는 뺌
    P = D["P"]
    ny, nx = P.shape[:2]
    cut = D["face"]
    if lock.get("taper") and not D["back"] and not lock.get("side"):  # 옆 사진이 없는 짧은 머리: 앞 사진이 비스듬히 본 관자놀이·구레나룻은 머리선대로
        from face import hairline

        hh, ww = [np.linspace(0, m - 1, k_) for m, k_ in ((P.shape[0], H), (P.shape[1], W))]
        big_ = lambda M: ni.map_coordinates(M, np.meshgrid(hh, ww, indexing="ij"), order=1)
        th = big_(np.degrees(np.arctan2(np.abs(P[..., 0]), P[..., 2] + 0.022)))
        cut = cut * (1 - sm(46, 58, th))
        al = al * (1 - sm(46, 58, th)) + sm(46, 58, th) * sm(-0.002, 0.008, big_(hairline(P)))
    al = al * (1 - cut)
    med = np.median(cf[a > 0.95], 0)
    cs = D["col"] * np.clip(med / np.median(D["col"][al > 0.95], 0), 0.5, 2.5)
    # 거울로 채우고 부풀린 데서 번진 빛깔은 눅임
    cs = blend_in(cs, al, P, cf, a, D)
    ch = cs / np.maximum(lum(cs), 1e-5)[..., None]
    cs = lum(cs)[..., None] * (ch * 0.45 + med / lum(med[None])[0] * 0.55)
    seen = sm(60, 35, D["az"]) if not D["back"] and not lock.get("side") else sm(150, 120, D["az"]) if not D["back"] else np.ones(al.shape)
    B = Patch(P, ((W - 1) / (nx - 1), (H - 1) / (ny - 1)), (0, 0), cs, al, flow(P, comb), trust(P) * (1 - 0.9 * sm(1.735, 1.775, P[..., 1])) * (0.05 + 0.95 * seen[np.linspace(0, H - 1, ny).astype(int)[:, None], np.linspace(0, W - 1, nx).astype(int)[None]]), prior=0.12)
    big = lambda M, hh, ww: ni.map_coordinates(M, np.meshgrid(np.linspace(0, M.shape[0] - 1, hh), np.linspace(0, M.shape[1] - 1, ww), indexing="ij"), order=1)
    fade = np.zeros(G.shape[:2])
    p = np.round((D["fuv"] * [w, h] - 0.5) / s).astype(int)
    fade[p[:, 1], p[:, 0]] = D["fade"]
    fade = ni.map_coordinates(fade, [yy / s, xx / s], order=1, mode="nearest")
    wf = a * sm(0.15, 0.6, fade) * sm(0.10, 0.30, ni.map_coordinates(look, [yy / s, xx / s], order=1, mode="nearest"))
    ws = al * (1 - 0.8 * big(D["lead"], H, W))
    tr = None
    if lock.get("taper"):
        from face import hairline

        # 이마 앞은 길게, 옆·뒤는 머리선에 가까울수록 짧게
        tr = lambda X: 0.22 + 0.78 * np.maximum(sm(0.0, lock["taper"], hairline(X)), sm(0.066, 0.050, np.abs(X[..., 0])) * sm(0.02, 0.05, X[..., 2]))
    L = [cards(F, wf, k["n"][0], rng, k["length"], k["width"], k["lift"], outward, hang=k["hang"], trim=tr, out=k["out"]), cards(B, ws, k["n"][1], rng, k["length"], k["width"], k["lift"], outward, hang=k["hang"], trim=tr, out=k["out"])]
    if lock.get("tie"):
        x, y = lock["tie"]
        B_ = P[(np.abs(P[..., 0] - x) < 0.015) & (np.abs(P[..., 1] - y) < 0.007) & (P[..., 2] < 0)]
        L.append(tail((x, y, B_[:, 2].min() + 0.007), rng, med * 0.9))
        L.append(wisps(rng, med * 0.8))
    if lock.get("fringe"):
        L.append(fringe(D, rng, med * 0.9))
    crd = merge(L)
    # 바탕: 조금 안으로 줄이고(윤곽은 가닥이 맡음) 어둡게
    sk = D["mask"][..., 1:3].max(-1) > 0.35
    ef = ni.minimum_filter(np.where(sk, 1, a), 13)
    soft = sm(0.02, 0.2, g(ni.maximum_filter((D["mask"][..., 1] > 0.5) & (yy < np.nonzero(D["mask"][..., 1] > 0.5)[0].mean()), 31).astype(float), 6))
    steep = 1 - ni.map_coordinates(sm(0.30, 0.60, look), [yy / s, xx / s], order=1, mode="nearest")
    af = np.minimum(a, g(ef.astype(float), 3)) * sm(0.22, 0.45, fade) * thin
    af = np.minimum(af, 1 - steep * (1 - g(ni.minimum_filter(a, 31), 6)))
    af = af * soft + sm(0.45, 0.55, af) * (1 - soft)
    es = ni.minimum_filter(al, (21, 11))
    as_ = sm(0.42, 0.58, np.minimum(al, g(es, 3)))
    dark = 0.72
    fi = np.concatenate([tosrgb(np.clip(F.col * dark, 0, 1)), af[..., None]], -1)
    si = np.concatenate([tosrgb(np.clip(B.col * dark, 0, 1)), as_[..., None]], -1)
    im = lambda x, sz: np.asarray(Image.fromarray((np.clip(x, 0, 1) * 255 + 0.5).astype(np.uint8)).resize(sz, Image.LANCZOS), float) / 255
    q = min(1, 900 / max(h, w))
    fi, si = im(fi, (int(w * q), int(h * q))), im(si, (1024, int(H * 1024 / W)))
    Hh, Ww = fi.shape[0] + 8 + si.shape[0], max(fi.shape[1], si.shape[1])
    out = np.zeros((Hh, Ww, 4))
    out[: fi.shape[0], : fi.shape[1]] = fi
    out[fi.shape[0] + 8 :, : si.shape[1]] = si

    def sheet(X, A, u0, inset):
        """격자 → 투명하지 않은 칸만 삼각형으로"""
        ny, nx = X.shape[:2]
        gy, gx = np.linspace(0, A.shape[0] - 1, ny).astype(int), np.linspace(0, A.shape[1] - 1, nx).astype(int)
        on = ni.maximum_filter(A, (A.shape[0] // ny * 2 + 1, A.shape[1] // nx * 2 + 1))[gy[:, None], gx[None]] > 0.1
        j = np.arange(ny * nx).reshape(ny, nx)
        q = on[:-1, :-1] | on[1:, :-1] | on[:-1, 1:] | on[1:, 1:]
        q0, q1, q2, q3 = j[:-1, :-1][q], j[1:, :-1][q], j[1:, 1:][q], j[:-1, 1:][q]
        I = np.concatenate([np.stack([q0, q1, q2], 1), np.stack([q0, q2, q3], 1)])
        kk, inv = np.unique(I, return_inverse=True)
        n = outward(X)
        X = X - n * inset
        n = unit(n * 0.8 + np.array([0, 0.25, 0]))
        U = np.stack(np.meshgrid(u0[0] + np.linspace(0.5, u0[2] - 0.5, nx), u0[1] + np.linspace(0.5, u0[3] - 0.5, ny)), -1) / [Ww, Hh]
        return dict(pos=X.reshape(-1, 3)[kk], nor=n.reshape(-1, 3)[kk], uv=U.reshape(-1, 2)[kk], idx=inv.reshape(-1, 3))

    base = [sheet(G, af, (0, 0, fi.shape[1], fi.shape[0]), 0.0004), sheet(P, as_, (0, fi.shape[0] + 8, si.shape[1], si.shape[0]), 0.0012)]
    return crd, base, out


def atlas(path):
    """가닥 그림: 굵기가 저마다 다른 가닥 여남은 올 + 잔머리. 빨강 = 옅기, 초록 = 밝기 결"""
    from PIL import Image, ImageDraw

    rng = np.random.default_rng(11)
    S, H, cw = 3, 512, 128
    A = Image.new("L", (cw * 8 * S, H * S), 0)
    T = Image.new("L", A.size, 128)
    da, dt = ImageDraw.Draw(A), ImageDraw.Draw(T)
    for c in range(CELL):
        n = [22, 19, 26, 18, 21, 16, 27][c]
        lay = [(rng.uniform(0.10, 0.90), rng.uniform(5, 14)) for _ in range(n)] + [(np.clip(rng.normal(0.5, 0.26), 0.04, 0.96), rng.uniform(1.6, 3.6)) for _ in range(16)]
        for u, wd in lay:
            e = np.clip(rng.normal(0.93, 0.09), 0.55, 1.0) - 0.22 * abs(u - 0.5)
            a, f, p = rng.normal(0, 0.03), rng.uniform(2, 5), rng.uniform(0, 6)
            m = 40
            v = np.linspace(0, e, m)
            uu = u + a * np.sin(v * f + p) * (0.3 + v) - (u - 0.5) * 0.35 * v**2.2
            hw = wd * S / 2 * np.interp(v / e, [0, 0.1, 0.55, 1], [0.75, 1, 0.9, 0.05])
            x, y = (c + np.clip(uu, 0.03, 0.97)) * cw * S, v * H * S
            t0 = rng.uniform(55, 215)
            da.polygon([*zip(x - hw, y), *zip((x + hw)[::-1], y[::-1])], fill=255)
            for k in np.linspace(-1, 1, max(2, int(wd / 2.2))):  # 올마다 조금씩 다른 밝기
                x2 = x + hw * k
                dt.line([*zip(x2, y)], fill=int(np.clip(t0 + rng.normal(0, 30) - 26 * k * k, 25, 235)), width=int(S * 2.4))
    A, T = (M.resize((cw * 8, H), Image.LANCZOS) for M in (A, T))
    Image.merge("RGB", (A, T, A)).save(path, quality=86, method=6)


if __name__ == "__main__":
    import os, sys

    atlas(sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../public/street/me/strand.webp"))
