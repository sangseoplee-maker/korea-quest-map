"""배낭·사진기·작은 가방의 끈: 옷 겉면을 따라가는 띠. 옷 묶음마다 하나씩 만들어 옷과 같은 뼈 무게로 움직임
   (예전엔 어림한 몸통에 두른 껍질이라 두꺼운 옷에 파묻히고 가슴·등 한가운데서 끊겼음)"""
import numpy as np
from scipy.ndimage import gaussian_filter1d, maximum_filter1d

NB = 19
ARM = (13, 14, 15, 16, 17, 18)  # human.py BONES 의 팔·손
CHEST = 2
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)

# 지나는 자리 (왼쪽 +x, 위 y, 앞 +z). 네 번째 값 1 = 몸에서 떨어져 있어도 됨 (가방·사진기 고리)
BACK = [(0.078, 1.395, -0.165, 1), (0.086, 1.450, -0.095, 0), (0.094, 1.475, -0.025, 0), (0.099, 1.440, 0.050, 0), (0.104, 1.360, 0.100, 0), (0.112, 1.270, 0.120, 0),
        (0.130, 1.190, 0.108, 0), (0.150, 1.135, 0.065, 0), (0.158, 1.100, 0.005, 0), (0.148, 1.075, -0.065, 0), (0.118, 1.060, -0.165, 1)]
CAM = [(0.060, 1.236, 0.172, 1), (0.064, 1.290, 0.140, 0), (0.076, 1.380, 0.100, 0), (0.088, 1.450, 0.040, 0), (0.082, 1.478, -0.030, 0), (0.048, 1.474, -0.085, 0)]
CAM = CAM + [(0.0, 1.468, -0.100, 0)] + [(-a, b, c, d) for a, b, c, d in CAM[::-1]]
SLING = [(0.006, 1.086, 0.192, 1), (-0.008, 1.150, 0.140, 0), (-0.040, 1.270, 0.125, 0), (-0.078, 1.380, 0.095, 0), (-0.102, 1.455, 0.035, 0), (-0.104, 1.475, -0.025, 0), (-0.088, 1.430, -0.085, 0),
         (-0.040, 1.320, -0.125, 0), (0.035, 1.205, -0.130, 0), (0.105, 1.115, -0.095, 0), (0.150, 1.080, -0.020, 0), (0.166, 1.078, 0.060, 0), (0.165, 1.086, 0.122, 1)]


def curve(C, step):
    """지나는 자리를 잇는 매끈한 선 (Catmull-Rom)"""
    C = np.array(C, float)
    P = np.vstack([2 * C[0] - C[1], C, 2 * C[-1] - C[-2]])
    out = []
    for i in range(1, len(P) - 2):
        a, b, c, d = P[i - 1 : i + 3]
        n = max(2, int(round(np.linalg.norm((c - b)[:3]) / step)))
        for t in np.arange(n) / n:
            out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t**2 + (3 * b - 3 * c + d - a) * t**3))
    out.append(C[-1])
    return np.array(out)


def hits(O, D, L, A, E1, E2, w):
    """안에서 밖으로 쏜 빛살이 옷 겉면과 만나는 가장 먼 자리 (예상 길이 L 의 0.55~1.45배 안) → 거리, 뼈 무게"""
    d = np.full(len(O), np.nan)
    W = np.zeros((len(O), NB))
    for i in range(len(O)):
        h = np.cross(D[i], E2)
        det = (E1 * h).sum(1)
        ok = np.abs(det) > 1e-12
        f = np.where(ok, 1 / np.where(ok, det, 1), 0)
        s = O[i] - A
        u = f * (s * h).sum(1)
        q = np.cross(s, E1)
        v = f * (q @ D[i])
        t = f * (E2 * q).sum(1)
        k = np.flatnonzero(ok & (u >= -1e-6) & (v >= -1e-6) & (u + v <= 1 + 1e-6) & (t > 0.55 * L[i]) & (t < 1.45 * L[i] + 0.01))
        if len(k):
            j = k[np.argmax(t[k])]
            d[i] = t[j]
            W[i] = (1 - u[j] - v[j]) * w[j, 0] + u[j] * w[j, 1] + v[j] * w[j, 2]
    return d, W


def fill(d, L):
    """빈 자리는 이웃 값으로"""
    x = np.arange(len(d))
    ok = ~np.isnan(d)
    return np.interp(x, x[ok], d[ok]) if ok.any() else L.copy()


def ribbon(C, m, tri, width, thick, gap=0.0025, step=0.011):
    """C 를 따라 옷 위에 얹힌 띠. width·thick 은 0~1(처음~끝) 함수"""
    S = curve(C, step)
    T, free, n = S[:, :3], np.clip(S[:, 3], 0, 1), len(S)
    y = T[:, 1]
    ox = T[:, 0] * (0.35 + 0.55 * sm(1.32, 1.45, y))
    O = np.stack([ox, np.clip(y, 1.03, 1.345), np.full(n, -0.015)], 1)
    D = unit(T - O)
    L = np.linalg.norm(T - O, axis=1)
    tan = unit(np.gradient(T, axis=0))
    side = unit(np.cross(tan, D))
    s = np.linspace(0, 1, n)
    hw = np.array([width(x) for x in s]) / 2
    th = np.array([thick(x) for x in s])
    J = np.array([-1, -0.5, 0, 0.5, 1.0])
    G, W = [], []
    for j in J:  # 띠 너비를 다섯으로 나눠 저마다 옷에 붙임
        Q = O + side * (hw * j)[:, None]
        d, w = hits(Q, D, L, *tri)
        d = fill(d, L)
        d = d * (1 - free) + np.maximum(d, L) * free
        e = gaussian_filter1d(maximum_filter1d(d, 5), 2.0)  # 주름·주머니 단은 건너뛰고 팽팽하게
        G.append(np.maximum(e, d - 0.001))
        W.append(w)
    G = np.array(G)
    mid = np.maximum(G, 0.6 * G + 0.4 * gaussian_filter1d(G, 1.2, axis=0))
    G = gaussian_filter1d(mid, 1.0, axis=1)
    w = np.sum(W, 0)
    has = w.sum(1) > 0
    for b in range(NB):
        w[:, b] = np.interp(np.arange(n), np.flatnonzero(has), w[has, b])
    w = gaussian_filter1d(w / w.sum(1, keepdims=True), 2.0, axis=0)
    e = np.maximum(free, 0)[:, None]  # 가방·사진기에 닿는 끝은 가방과 같이(가슴 뼈)
    c = np.zeros(NB)
    c[CHEST] = 1
    w = w * (1 - e) + c * e
    base = [O + side * (hw * j)[:, None] + D * (G[k] + gap)[:, None] for k, j in enumerate(J)]
    prof = [0.55, 1, 1, 1, 0.55]
    ring = [base[0] - D * 0.004] + [base[k] + D * (th * prof[k])[:, None] for k in range(5)] + [base[4] - D * 0.004]
    V = np.stack(ring, 1)  # (n, 7, 3)
    R = V.shape[1]
    I = np.arange(n * R).reshape(n, R)
    q = [np.stack([I[:-1, k], I[1:, k], I[1:, k + 1], I[:-1, k + 1]], -1).reshape(-1, 4) for k in range(R - 1)]
    q = np.concatenate(q)
    F = np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]])
    P = V.reshape(-1, 3)
    fn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])
    N = np.zeros_like(P)
    for k in range(3):
        np.add.at(N, F[:, k], fn)
    N = unit(N)
    out = np.repeat(D, R, 0)
    if (N * out).sum() < 0:
        N, F = -N, F[:, [0, 2, 1]]
    F = F[np.linalg.norm(np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]), axis=1) > 1e-10]
    wv = np.repeat(w, R, 0)
    o = np.argsort(-wv, 1)[:, :4]
    k = np.take_along_axis(wv, o, 1)
    k = np.round(k / k.sum(1, keepdims=True) * 255).astype(int)
    k[:, 0] += 255 - k.sum(1)
    ao = np.tile([0.45, 0.85, 1, 1, 1, 0.85, 0.45], n)
    return dict(pos=P, nor=N, idx=F, ji=o, jw=k, ao=ao, s=np.repeat(s, R))


def dress(r, col, tint, mat):
    """빛깔·천 종류 입히기. col: 띠를 따라간 자리(0~1) → #색"""
    n = len(r["pos"])
    c = np.array([[int(col(x)[i : i + 2], 16) / 255 for i in (1, 3, 5)] for x in r["s"]])
    a = np.array([tint(x) for x in r["s"]]) / 255
    return {**{k: r[k] for k in ("pos", "nor", "ji", "jw", "idx")}, "col": np.concatenate([c, a[:, None]], 1), "aux": np.stack([np.zeros(n), np.zeros(n), r["ao"], np.full(n, mat / 255)], 1)}


def fit(m):
    """옷 조각 m(pos·idx·ji·jw)에 맞춘 끈 셋"""
    P, I = m["pos"], m["idx"]
    w = np.zeros((len(P), NB))
    for k in range(4):
        np.add.at(w, (np.arange(len(P)), np.asarray(m["ji"])[:, k].astype(int)), np.asarray(m["jw"])[:, k] / 255)
    keep = (w[I][:, :, ARM].sum(2).max(1) < 0.6) & (P[I][:, :, 1].min(1) > 0.9)  # 소매·바지는 빼고
    I = I[keep]
    tri = (P[I[:, 0]], P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]], w[I])
    pad = lambda s: 1 - sm(0.50, 0.58, s)  # 배낭: 어깨 받침은 넓고 두툼, 아래는 가는 줄
    bw, bt = (lambda s: 0.021 + 0.025 * pad(s)), (lambda s: 0.0025 + 0.0065 * pad(s))
    L = []
    for sg in (1, -1):
        L.append(dress(ribbon([(sg * a, b, c, d) for a, b, c, d in BACK], m, tri, bw, bt), lambda s: "#e2e2e2" if s < 0.56 else "#15161a", lambda s: 5 if s < 0.56 else 0, 0))
    b = 0
    J = {k: [] for k in L[0]}
    for l in L:
        for k in l:
            J[k].append(l[k] + b if k == "idx" else l[k])
        b += len(l["pos"])
    return {
        "s_backpack": {k: np.concatenate(v) for k, v in J.items()},
        "s_camera": dress(ribbon(CAM, m, tri, lambda s: 0.019, lambda s: 0.0022, 0.002), lambda s: "#26272a", lambda s: 0, 0),
        "s_sling": dress(ribbon(SLING, m, tri, lambda s: 0.030, lambda s: 0.0035, 0.002), lambda s: "#6f4527", lambda s: 0, 2),
    }
