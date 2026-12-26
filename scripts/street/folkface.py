"""행인 얼굴 여섯의 눈·코·입 자리와 살빛을 남녀끼리 맞춤 → 앱 셰이더가 눈매·코입을 다른 얼굴에서 가져와 섞을 수 있게 함 (folks.ts folkGLSL).
머리 칸 그림(θ, φ 펼친 그림)에서 얼굴 특징점을 세 사람의 가운데(좌우 대칭)로 옮기고, 그물의 uv도 같은 만큼 옮겨 겉모습은 그대로."""
import numpy as np
from scipy import ndimage as ni
from scipy.interpolate import RBFInterpolator, griddata
from scipy.optimize import linear_sum_assignment

# mediapipe 얼굴 점: 눈·눈썹·코·입술 바깥·볼
EYE = [33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246, 263, 249, 390, 373, 374, 380, 381, 382, 362, 398, 384, 385, 386, 387, 388, 466]
BROW = [70, 63, 105, 66, 107, 55, 65, 52, 53, 46, 300, 293, 334, 296, 336, 285, 295, 282, 283, 276]
NOSE = [168, 6, 197, 195, 5, 4, 1, 2, 98, 97, 326, 327, 64, 294, 48, 278, 129, 358]
LIPS = [61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291, 375, 321, 405, 314, 17, 84, 181, 91, 146]
MORE = [200, 50, 280, 205, 425, 36, 266, 151, 9]  # 턱 밑 점은 앞 사진에서 안 보여 뺌
MARK = EYE + BROW + NOSE + LIPS + MORE
GROUP = [EYE[:16] + BROW[:10], EYE[16:] + BROW[10:], [5, 4, 1, 2, 98, 97, 326, 327, 64, 294, 48, 278], [185, 40, 39, 37, 0, 267, 269, 270, 409]]


def marks(h):
    """특징점 → 머리 칸 uv (0..1)"""
    import folkhead as fh

    ok = (np.abs(h.T) < 78) & (h.F > -62) & (h.F < 62)
    uv, _ = h.front.uv(h.P[ok])
    q = griddata(uv, np.stack([h.T[ok], h.F[ok]], -1), h.front.z["L"][MARK, :2], "linear")
    return np.stack([fh.th2u(q[:, 0]), (fh.HI - q[:, 1]) / (fh.HI - fh.LO)], -1)


def align(cells, M, hw, hh, pad):
    """cells: 세 사람의 (hh, hw, 4) 머리 칸, M: 특징점 → 새 칸, uv 옮김 함수, 가운데 특징점(화소)"""
    px = lambda m: m * [hw - 2 * pad, hh] + [pad, 0]
    P = [px(m) for m in M]
    good = np.all([np.isfinite(p).all(1) for p in P], 0) & np.isin(MARK, sum(GROUP, []))
    m = np.mean(P, 0)
    cx = hw / 2
    # 좌우 대칭: 거울에 비친 점과 짝 지어 평균
    mir = m * [-1, 1] + [2 * cx, 0]
    q = np.hypot(*np.moveaxis(m[:, None] - mir[None], -1, 0))
    j = linear_sum_assignment(np.where(np.isfinite(q), np.minimum(q, 200) ** 2, 1e6))[1]
    m = (m + mir[j]) / 2
    a = np.linspace(0, 2 * np.pi, 28, endpoint=False)
    c = m[good].mean(0)
    ring = np.concatenate([c + np.stack([np.cos(a) * r * 1.05, np.sin(a) * r], -1) for r in (190, 235)])
    yy, xx = np.mgrid[0:hh, 0:hw]
    g = np.stack([xx.ravel()[::1], yy.ravel()[::1]], -1).astype(float)
    out, back = [], []
    for k in range(3):
        d = P[k] - m
        for G in GROUP:  # 눈·코·입은 저마다 통째로 옮김: 크기·생김새는 그 사람 그대로
            I = [MARK.index(i) for i in G if good[MARK.index(i)]]
            d[I] = d[I].mean(0)
        d = np.concatenate([d[good], np.zeros_like(ring)])
        f = RBFInterpolator(np.concatenate([m[good], ring]), d, smoothing=60, kernel="thin_plate_spline", degree=1)
        w = lambda p: (np.clip((200 - np.hypot(*((p - c) / [1.05, 1]).T)) / 50, 0, 1) ** 2 * (3 - 2 * np.clip((200 - np.hypot(*((p - c) / [1.05, 1]).T)) / 50, 0, 1)))[:, None]
        s = g[::4 * 1]
        lo = np.stack(np.meshgrid(np.arange(0, hw, 6.0), np.arange(0, hh, 6.0)), -1)
        D = (f(lo.reshape(-1, 2)) * w(lo.reshape(-1, 2))).reshape(lo.shape)
        at = lambda p, D=D: np.stack([ni.map_coordinates(D[..., e], [p[..., 1] / 6, p[..., 0] / 6], order=1, mode="nearest") for e in (0, 1)], -1)
        S = g + at(g)
        im = np.stack([ni.map_coordinates(cells[k][..., e], [S[:, 1], S[:, 0]], order=1, mode="nearest").reshape(hh, hw) for e in range(4)], -1)
        out.append(im)

        def move(uv, at=at):  # 옛 자리 → 새 자리 (uv: 화소)
            q = uv.copy()
            for _ in range(8):
                q = uv - at(q)
            return q

        back.append(move)
        print("  옮김 최대 %.1f 화소" % np.abs(D).max())
    # 살빛: 눈·눈썹·입술을 뺀 살의 낮은 빛깔을 셋의 가운데로
    hide = np.zeros((hh, hw))
    for I in (EYE, BROW, LIPS):
        for i in I:
            q = m[MARK.index(i)]
            if np.isfinite(q).all():
                hide[int(np.clip(q[1], 0, hh - 1)), int(np.clip(q[0], 0, hw - 1))] = 1
    hide = ni.gaussian_filter(hide, 7)
    hide = 1 - np.clip(hide / 0.0009, 0, 1)
    lg = [np.log(np.maximum(o[..., :3], 2e-3)) for o in out]
    soft = lambda a, s: ni.gaussian_filter(a, s, mode=("nearest", "wrap"))
    S = [np.clip(1 - o[..., 3] * 1.6, 0, 1) * hide for o in out]
    face = np.exp(-(((xx - c[0]) / 125) ** 4) - (((yy - c[1]) / 135) ** 4))
    for s in (30, 12):
        L = [np.stack([soft(l[..., e] * k, s) for e in range(3)], -1) / np.maximum(soft(k, s), 1e-3)[..., None] for l, k in zip(lg, S)]
        W = [np.clip(soft(k, s) * 6, 0, 1)[..., None] + 1e-4 for k in S]
        mean = sum(a * b for a, b in zip(L, W)) / sum(W)
        mean = (mean + mean[:, ::-1]) / 2
        for k in range(3):
            w = (1 - out[k][..., 3])[..., None] * W[k] * (1 if s == 30 else face[..., None])
            w = w * (0.45 + 0.55 * hide[..., None])  # 눈·입술 자체는 덜 바꿈
            lg[k] = lg[k] + (mean - L[k]) * w
    for k in range(3):
        out[k][..., :3] = np.exp(lg[k])
    return out, back, dict(eye=[m[[MARK.index(i) for i in EYE[:16]]].mean(0), m[[MARK.index(i) for i in EYE[16:]]].mean(0)], brow=m[[MARK.index(i) for i in BROW]].min(0), nose=m[MARK.index(1)], base=m[MARK.index(2)], lip=[m[MARK.index(61)], m[MARK.index(291)], m[MARK.index(0)], m[MARK.index(17)]], chin=m[MARK.index(200)])
