import numpy as np, numba as nb
@nb.njit(cache=True)
def raster(P, T, W, H):
    """P: 화면 자리 (x, y, 깊이 — 작을수록 앞) → 삼각형 번호, 무게중심 좌표, 깊이"""
    Z = np.full((H, W), 1e9); I = np.full((H, W), -1, np.int32); B = np.zeros((H, W, 3), np.float32)
    for t in range(len(T)):
        a, b, c = P[T[t, 0]], P[T[t, 1]], P[T[t, 2]]
        d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
        if abs(d) < 1e-9: continue
        x0, x1 = max(0, int(np.floor(min(a[0], b[0], c[0])))), min(W - 1, int(np.ceil(max(a[0], b[0], c[0]))))
        y0, y1 = max(0, int(np.floor(min(a[1], b[1], c[1])))), min(H - 1, int(np.ceil(max(a[1], b[1], c[1]))))
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                w1 = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / d
                w2 = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / d
                w0 = 1 - w1 - w2
                if w0 < -1e-6 or w1 < -1e-6 or w2 < -1e-6: continue
                z = w0 * a[2] + w1 * b[2] + w2 * c[2]
                if z < Z[y, x]:
                    Z[y, x] = z; I[y, x] = t; B[y, x, 0] = w0; B[y, x, 1] = w1; B[y, x, 2] = w2
    return I, B, Z
def shade(P, N, UV, T, tex, W, H, light=(0.25, 0.35, 0.9), amb=0.45, flat=None):
    """화면 자리 P, 꼭짓점 법선 N, 그림 자리 UV(삼각형마다) → 그림"""
    I, B, Z = raster(P.astype(np.float64), T.astype(np.int64), W, H)
    m = I >= 0; t = I[m]; b = B[m][..., None]
    uv = (UV[t] * b).sum(1); n = (N[T[t]] * b).sum(1); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9
    h, w = tex.shape[:2]; c = tex[np.clip(((1 - uv[:, 1]) * h).astype(int), 0, h - 1), np.clip((uv[:, 0] * w).astype(int), 0, w - 1)].astype(np.float32)
    if flat is not None: k = flat[t]; c = np.where(k[:, :1] >= 0, k, c)
    L = np.array(light) / np.linalg.norm(light); s = amb + (1 - amb) * np.clip(n @ L * .85 + .15, 0, 1)
    img = np.full((H, W, 3), 0.62, np.float32); img[m] = c * s[:, None]
    return img, I, B
