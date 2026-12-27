"""사진 한 장에서 옮긴 얼굴: 형태는 photo_fit.py가 표식점에 맞춰 둔 것(photo/<id>.npz)을 쓰고, 여기서는 사진의 살결을 피부 그림으로 옮김.
  1) 얼굴 면마다 사진의 어느 점인지 셈 → 2) 빛(그늘)을 걷어 냄 → 3) 머리카락·눈·입 안은 이웃 살결로 메움 → 4) 안 보이는 쪽은 반대쪽을 거울로, 나머지는 셈해 칠한 살결(face.paint)을 사진 빛깔에 맞춰 이음
사진(photo/<id>.webp)은 사용자가 준 것을 키운 것, 마스크(photo/<id>-mask.webp)는 R 머리카락 · G 얼굴 · B 목·몸."""
import os
import numpy as np
from scipy import ndimage as ni
from scipy.spatial import cKDTree
from PIL import Image, ImageDraw

DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "photo")


def find(n):
    """사진 묶음의 파일: 저장소(photo/)에 없으면 FOLK 폴더에서 (행인용으로 받은 사진은 저장소에 넣지 않음)"""
    a = os.path.join(DIR, n)
    return a if os.path.exists(a) or not os.environ.get("FOLK") else os.path.join(os.environ["FOLK"], n)


W, H = 514, 666  # 원본 사진 크기 (가운데가 렌즈 가운데)
EYE_L = [263, 249, 390, 373, 374, 380, 381, 382, 362, 398, 384, 385, 386, 387, 388, 466]
EYE_R = [33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246]
LIP_IN = [78, 191, 80, 81, 82, 13, 312, 311, 310, 415, 308, 324, 318, 402, 317, 14, 87, 178, 88, 95]
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
lum = lambda c: c @ np.array([0.2126, 0.7152, 0.0722])


def tolin(c):
    return np.where(c < 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def mask_of(n, neck=False):
    """마스크 (R 머리카락 · G 얼굴 · B 목·몸). 네 칸짜리는 넷째 칸이 목 살 — neck이면 B에 목 살만"""
    m = np.asarray(Image.open(find(n + "-mask.webp")), np.float32) / 255
    if m.shape[-1] == 4:
        a = (m[..., 3:] - 0.02) / 0.88
        m = np.concatenate([m[..., :2], np.clip(a if neck else np.maximum(m[..., 2:3], a), 0, 1)], -1)
    return m


class Photo:
    def __init__(self, i):
        z = np.load(find(i + ".npz"))
        self.F, self.R, self.t, self.f, self.box, self.L, self.eyes = z["F"].astype(float), z["R"], z["t"], float(z["f"]), z["box"], z["L"], z["eyes"]
        self.blk = z["blk"].astype(float)
        self.lipd = z["lipd"]  # 입 안쪽 고리의 깊이 [가운데, 입꼬리]
        self.im = tolin(np.asarray(Image.open(find(i + ".webp")).convert("RGB"), np.float32) / 255)
        self.mask = mask_of(i, neck=True)

    def cam(self, P, o):
        """얼굴 좌표(o = 두 눈 가운데) → 사진 자리 (x, y), 깊이"""
        X = (P - o) @ self.R.T + self.t
        d = -X[..., 2]
        return np.stack([(self.f * X[..., 0] / d + W / 2 - self.box[0]) * 4 - 0.5, (-self.f * X[..., 1] / d + H / 2 - self.box[1]) * 4 - 0.5], -1), d

    def poly(self, ids, grow=0.0):
        """표식점 고리 안쪽 마스크"""
        p = self.L[ids, :2]
        c = p.mean(0)
        q = p + (p - c) / (np.linalg.norm(p - c, axis=1, keepdims=True) + 1e-6) * grow
        m = Image.new("L", (self.im.shape[1], self.im.shape[0]), 0)
        ImageDraw.Draw(m).polygon([tuple(a) for a in q], fill=255)
        return np.asarray(m) > 0


def grab(im, uv):
    """겹선형으로 읽기 (h, w, c)"""
    return np.stack([ni.map_coordinates(im[..., k], [uv[..., 1], uv[..., 0]], order=1, mode="nearest") for k in range(im.shape[-1])], -1)


def fill(im, hole, blur=2.0):
    """구멍을 가장 가까운 바깥 색으로 메우고 부드럽게"""
    j = ni.distance_transform_edt(hole, return_distances=False, return_indices=True)
    out = im[tuple(j)]
    s = np.stack([ni.gaussian_filter(out[..., k], blur) for k in range(3)], -1)
    return np.where(hole[..., None], s, im)


def sh(n):
    x, y, z = n[..., 0], n[..., 1], n[..., 2]
    return np.stack([np.ones_like(x), x, y, z, x * y, y * z, x * z, x * x - y * y, 3 * z * z - 1], -1)


def mirror_map(V0):
    """좌우 짝 꼭짓점"""
    return cKDTree(V0).query(V0 * [-1, 1, 1])[1]


def bake(ph, o, P, N, Pm, Nm, isle, ear, lipm, tri, base, bang=0, log=print):
    """칸마다 사진에 맞춘 자리 P·법선 N(거울 짝 Pm·Nm) → (사진 살결 선형 rgb, 섞는 무게, 잔결)
    tri: 가림을 보는 삼각형들(자리), base: 셈해 칠한 살결"""
    from photo_rast import raster

    h, w = ph.im.shape[:2]
    # 사진 쪽 준비: 눈알·입 안·머리카락은 살결로 메움
    eye = ph.poly(EYE_L, 1.0) | ph.poly(EYE_R, 1.0)
    mouth = ph.poly(LIP_IN, 0.6)
    im = fill(ph.im, eye | mouth, 1.2)
    hair = ni.maximum_filter(ph.mask[..., 0], 9)
    if bang:  # 이마로 내려온 앞머리: 그늘까지 넉넉히 빼고 이웃 살결로 이음
        yy = np.arange(h)[:, None]
        hair = np.where(yy < ph.L[[105, 334], 1].min() - 6, ni.maximum_filter(ph.mask[..., 0], bang), hair)
    hair = ni.gaussian_filter(hair, 3)
    skin = ni.gaussian_filter(ni.minimum_filter(np.maximum(ph.mask[..., 1], 0.0), 7), 3)
    body = ni.gaussian_filter(ph.mask[..., 2], 3)
    uvT, dT = ph.cam(tri.reshape(-1, 3), o)
    Z = raster(np.concatenate([uvT, dT[:, None]], 1).astype(np.float64), np.arange(len(uvT)).reshape(-1, 3), w, h)[2]
    eyeC = -ph.R.T @ ph.t + o  # 사진기 자리

    def side(P, N):
        uv, d = ph.cam(P, o)
        v = eyeC - P
        f = (N * v).sum(-1) / (np.linalg.norm(v, axis=-1) + 1e-9)
        see = (grab(Z[..., None], uv)[..., 0] > d - 0.004) & (uv[..., 0] > 2) & (uv[..., 1] > 2) & (uv[..., 0] < w - 3) & (uv[..., 1] < h - 3)
        q = grab(np.concatenate([im, hair[..., None], skin[..., None], body[..., None]], -1), uv)
        a = sm(0.18, 0.50, f) * see * np.clip(1 - 1.6 * q[..., 3], 0, 1) * np.clip(q[..., 4] * 1.15, 0, 1)
        return q[..., :3], a * isle * (1 - ear), f

    c1, w1, f1 = side(P, N)
    c2, w2, f2 = side(Pm, Nm)
    # ── 빛 걷어 내기: 살결(눈썹·입술·수염 빼고)의 밝기를 법선의 매끈한 함수로 보고 나눔
    y = P[..., 1] - o[1]
    ok = (w1 > 0.7) & (lipm < 0.05) & isle
    l1 = np.log(np.maximum(c1, 1e-3))
    g = np.median(lum(c1)[ok])
    ok &= (lum(c1) > g * 0.45) & (lum(c1) < g * 2.6)
    idx = np.flatnonzero(ok.ravel())
    idx = idx[:: max(1, len(idx) // 40000)]
    A, Y = sh(N.reshape(-1, 3)[idx]), l1.reshape(-1, 3)[idx]
    wt = np.ones(len(idx))
    for _ in range(8):
        co = np.linalg.solve((A * wt[:, None]).T @ A + np.diag([0] + [len(idx) * 0.004] * 8), (A * wt[:, None]).T @ Y)
        r = lum(Y - A @ co)
        wt = 1 / (1 + (r / 0.10) ** 2)
    A0 = sh(np.array([0.0, 0.05, 1.0]))
    lit = lambda N: np.exp(0.88 * ((sh(N) - 0) @ co - A0 @ co))
    k1, k2 = lit(N), lit(Nm)
    c1, c2 = c1 / np.clip(k1, 0.35, 2.2), c2 / np.clip(k2, 0.35, 2.2)
    # 반짝임 누르기: 살빛 가운데값보다 훨씬 밝은 곳은 낮춤
    med = np.median(c1[ok], 0)
    for c in (c1, c2):
        L = lum(c) / lum(med)
        c *= (np.where(L > 1.06, 1.06 + (L - 1.06) * 0.25, L) / np.maximum(L, 1e-3))[..., None]
        t = (sm(1.02, 1.35, L) * 0.7)[..., None]  # 허옇게 뜬 데는 살빛으로
        c[:] = c * (1 - t) + med / lum(med) * lum(c)[..., None] * t
    a = np.clip(w1 + (1 - w1) * w2 * 0.98, 0, 1)
    # 가장자리는 넓게 스며들게 (눈·입 구멍 둘레는 빼고)
    hole = ~ni.binary_closing(isle, iterations=2)
    dist = ni.distance_transform_edt((a > 0.45) | hole)
    a = a * np.where(lipm > 0.3, 1, sm(0.0, 46.0 * base.shape[0] / 1536, dist))
    c = (c1 * w1[..., None] + c2 * ((1 - w1) * w2)[..., None]) / np.maximum(w1 + (1 - w1) * w2, 1e-3)[..., None]
    log("photo med sRGB", (np.where(med < 0.0031308, med * 12.92, 1.055 * med ** (1 / 2.4) - 0.055) * 255).round(), "cover", round(float(a[isle].mean()), 3))
    # ── 이음매: 사진 가장자리에서 칠한 살결과의 빛깔 차이를 가까운 자리로 번지게 해 칠한 쪽을 사진에 맞춤
    edge = (a > 0.5) & (a < 0.97) & (lipm < 0.05) & isle & (lum(c) > lum(med) * 0.4)
    core = (a > 0.9) & (lipm < 0.05) & isle & (lum(c) > lum(med) * 0.55)
    lr = np.log(np.maximum(c, 2e-3)) - np.log(np.maximum(base, 2e-3))
    g0 = np.median(lr[core], 0)
    pick = np.flatnonzero(edge.ravel())
    pick = pick[:: max(1, len(pick) // 6000)]
    tr = cKDTree(P.reshape(-1, 3)[pick])
    out = np.tile(g0, base.shape[:2] + (1,)).reshape(-1, 3)
    need = np.flatnonzero((a < 0.97).ravel() & isle.ravel())
    dd, ii = tr.query(P.reshape(-1, 3)[need], k=48)
    ww = np.exp(-((dd / 0.012) ** 2)) + 1e-9
    loc = (np.clip(lr.reshape(-1, 3)[pick][ii] - g0, -0.5, 0.5) * ww[..., None]).sum(1) / ww.sum(1)[:, None]
    out[need] += loc * np.exp(-((dd[:, :1] / 0.045) ** 2))
    base2 = base * np.exp(out.reshape(base.shape))
    # 잔결(모공·주름·눈썹 올): 밝기의 잔물결
    Ls = np.log(np.maximum(lum(c), 2e-3))
    m = (a > 0.3).astype(float)
    sg = 5 * base.shape[0] / 1536
    lo = ni.gaussian_filter(Ls * m, sg) / np.maximum(ni.gaussian_filter(m, sg), 1e-3)
    fine = np.clip((Ls - lo) * 0.55, -0.28, 0.28) * m
    return c, a, base2, fine, np.exp(g0), med


def under_hair(ph, o, P, N):
    """머리카락에 깊이 덮인 정도, 사진에서 그렇게 볼 수 있는 정도"""
    uv, _ = ph.cam(P, o)
    v = -ph.R.T @ ph.t + o - P
    f = (N * v).sum(-1) / (np.linalg.norm(v, axis=-1) + 1e-9)
    h, w = ph.im.shape[:2]
    deep = ni.gaussian_filter(ni.minimum_filter(ph.mask[..., 0], 25), 7)
    on = (uv[..., 0] > 0) & (uv[..., 1] > 0) & (uv[..., 0] < w - 1) & (uv[..., 1] < h - 1)
    return sm(0.35, 0.85, grab(deep[..., None], uv)[..., 0]), sm(0.10, 0.40, f) * on


def put(c, d, hit, box, im, at, gloss):
    """그림 한구석 box(0~1, 왼쪽 아래·오른쪽 위)에 사진의 at(u, v) 자리를 옮김"""
    n = c.shape[0]
    (a0, a1), (b0, b1) = box
    x0, x1, y0, y1 = int(a0 * n), int(np.ceil(b0 * n)), int((1 - b1) * n), int(np.ceil((1 - a1) * n))
    X, Y = np.meshgrid((np.arange(x0, x1) + 0.5) / n, 1 - (np.arange(y0, y1) + 0.5) / n)
    c[y0:y1, x0:x1] = np.clip(grab(im, at((X - a0) / (b0 - a0), (Y - a1) / (b1 - a1))), 0, 1)
    d[y0:y1, x0:x1] = [0.5, 0, gloss]
    hit[y0:y1, x0:x1] = True


def eyes(ph, o, remap, im, c, d, hit):
    """눈알에 입힐 눈 사진 조각 둘(왼눈·오른눈)을 그림에 담음 → 자리 P를 그림 자리로 옮기는 함수 둘. im: 빛을 맞춘 사진"""
    out = []
    for k, ids in (("eyeL", EYE_L), ("eyeR", EYE_R)):
        q = ph.L[ids, :2]
        lo, hi = q.min(0), q.max(0)
        m = (hi - lo)[0] * 0.16
        lo, hi = lo - [m, m * 1.1], hi + [m, m * 1.1]
        box = remap(k, np.array([[0.0, 0.0], [1.0, 1.0]]))
        put(c, d, hit, box, im, lambda u, v, lo=lo, hi=hi: np.stack([lo[0] + u * (hi[0] - lo[0]), hi[1] + v * (lo[1] - hi[1])], -1), 0.7)

        def uv(P, lo=lo, hi=hi, k=k):
            p = ph.cam(P, o)[0]
            u = np.clip(np.stack([(p[:, 0] - lo[0]) / (hi[0] - lo[0]), (hi[1] - p[:, 1]) / (hi[1] - lo[1])], -1), 0.02, 0.98)
            r = remap(k, u)
            r[:, 1] = 1 - r[:, 1]
            return r

        out.append(uv)
    return out


def teeth(ph, o, remap, im, c, d, hit):
    """웃을 때 보이는 이: 입술 안쪽 고리 뒤에 둥근 판을 두고 사진을 그대로 옮김(판 둘레의 입술까지 사진이라 틈이 안 보임) → (자리, 법선, 그림 자리, 면) 또는 None"""
    q = ph.L[LIP_IN, :2]
    shut = np.linalg.norm(ph.L[13, :2] - ph.L[14, :2]) < 7  # 다문 입: 입술 틈으로 뒤가 비치지 않게 어두운 판만
    lo, hi = q.min(0) - [8, 14], q.max(0) + [8, 14]
    nu, nv = 25, 9
    u, v = np.meshgrid(np.linspace(0, 1, nu), np.linspace(0, 1, nv))
    at = lambda u, v: np.stack([lo[0] + u * (hi[0] - lo[0]), hi[1] + v * (lo[1] - hi[1])], -1)
    px = at(u, v)
    # 깊이: 입꼬리는 뒤로 물러난 활 모양. 고개를 돌린 만큼 양쪽 입꼬리 깊이가 다름
    dep = ph.lipd
    x = (px[..., 0] - q[:, 0].mean()) / (np.ptp(q[:, 0]) / 2)
    a, b = dep[1] - dep[0], dep[2] - dep[0]
    dc = dep[0] + ((a + b) / 2 * x**2 + (b - a) / 2 * x) * 0.9 + 0.0035 + 0.0045 * np.abs(x) ** 5
    X = np.stack([((px[..., 0] + 0.5) / 4 + ph.box[0] - W / 2) * dc / ph.f, -((px[..., 1] + 0.5) / 4 + ph.box[1] - H / 2) * dc / ph.f, -dc], -1)
    P = (X - ph.t) @ ph.R + o
    N = np.stack([x * 0.30, 0 * x, np.ones_like(x)], -1)
    N = (N / np.linalg.norm(N, axis=-1, keepdims=True)) @ ph.R
    uv = remap("teeth", np.stack([u, v], -1))
    i = (np.arange(nv - 1)[:, None] * nu + np.arange(nu - 1)[None]).ravel()
    I = np.concatenate([np.stack([i, i + 1, i + nu + 1], 1), np.stack([i, i + nu + 1, i + nu], 1)])
    put(c, d, hit, remap("teeth", np.array([[0.0, 0.0], [1.0, 1.0]])), im * 0 + [0.045, 0.012, 0.010] if shut else im, at, 0.6)
    uv[..., 1] = 1 - uv[..., 1]
    return P.reshape(-1, 3), N.reshape(-1, 3), uv.reshape(-1, 2), I


def warp(v, z, o):
    """옆 사진: 셈한 자리와 사진 속 표식점(눈·코·귀)의 어긋남을 매끈하게 당기는 함수"""
    if "wp" not in z:
        return lambda uv: uv
    from scipy.interpolate import RBFInterpolator

    a, _ = v.cam(z["wp"] + o, o)
    e = z["wq"] - a
    ear = z["wk"] >= 1000
    keep = (np.linalg.norm(e, axis=1) < np.quantile(np.linalg.norm(e, axis=1), 0.93)) | ear
    s = np.where(ear, 4.0, 60.0)[keep]
    _, k = np.unique(a[keep].round(1), axis=0, return_index=True)
    g = RBFInterpolator(a[keep][k], e[keep][k], kernel="linear", smoothing=s[k], neighbors=None)
    w, h = v.im.shape[1], v.im.shape[0]
    X, Y = np.meshgrid(np.linspace(0, w - 1, 48), np.linspace(0, h - 1, 48))
    G = g(np.stack([X, Y], -1).reshape(-1, 2)).reshape(48, 48, 2)
    # 표식점에서 먼 데(뒤통수·목)는 옅게
    lo, hi = a[keep].min(0), a[keep].max(0)
    d = np.maximum(np.maximum(lo - np.stack([X, Y], -1), np.stack([X, Y], -1) - hi), 0).max(-1)
    G = G * np.exp(-((d / 160.0) ** 2))[..., None]
    print("   warp px", np.abs(G).max().round(1), "after", np.linalg.norm(e[keep] - grab(G, a[keep] / [w - 1, h - 1] * 47), axis=1).mean().round(1), "before", np.linalg.norm(e[keep], axis=1).mean().round(1))
    return lambda uv: uv + grab(G, uv / [w - 1, h - 1] * 47)


def around(i, o, P, N, tri, on, ear, c, al, sc, fine, front, fade=False):
    """옆·뒤 사진으로 옆얼굴·귀·목덜미를 덧입힘. c: 지금까지의 살결, al: 앞 사진이 덮은 정도, sc: 머리털인 정도, front: 앞 사진기 쪽을 보는 정도
    → (살결, 머리털인 정도, 잔결, 덮은 정도)"""
    from photohair import Relief  # noqa: F401  (View가 씀)
    from photowig import View, Flip, eye_of
    from photo_rast import raster

    done = np.zeros(c.shape[:2])
    pts = tri.reshape(-1, 3)
    s, b = View(i, "s"), View(i, "b")
    ws = warp(s, s.z, o)
    c0 = c
    blur = lambda x, k: ni.gaussian_filter(x * on, k) / np.maximum(ni.gaussian_filter(on.astype(float), k), 1e-3) * on
    hold = al * sm(0.50, 0.80, front)  # 앞 사진이 똑똑히 본 데
    for v, kind in ((s, "s"), (Flip(s), "s"), (b, "b")):
        h, w = v.a.shape
        im = tolin(v.im)
        m4 = np.asarray(Image.open(os.path.join(DIR, i + kind + "-mask.webp")), np.float32) / 255
        hair = m4[..., 0]
        sk = np.clip(m4[..., 1] + m4[..., 3], 0, 1)
        sk = ni.gaussian_filter(ni.minimum_filter(np.clip(sk + (hair if fade else 0), 0, 1), 9), 3)
        hr = ni.gaussian_filter(hair, 4)
        uvT, dT = v.cam(pts, o)
        Z = raster(np.concatenate([uvT, dT[:, None]], 1).astype(np.float64), np.arange(len(uvT)).reshape(-1, 3), w, h)[2]
        uv, d = v.cam(P, o)
        e = eye_of(v, o) - P
        f = (N * e).sum(-1) / (np.linalg.norm(e, axis=-1) + 1e-9)
        ins = (uv[..., 0] > 3) & (uv[..., 1] > 3) & (uv[..., 0] < w - 4) & (uv[..., 1] < h - 4) & on
        see = ins * sm(0.0075, 0.0025, d - grab(Z[..., None], uv)[..., 0])
        q = grab(np.concatenate([im, sk[..., None], hr[..., None]], -1), ws(uv) if kind == "s" else uv)
        cs = q[..., :3]
        a = sm(0.16, 0.50, f) * see
        ap = a * np.clip(q[..., 3] * 1.3 - 0.2, 0, 1)
        # 빛 맞추기: 이미 칠한 살결과의 빛깔 차이를 법선의 매끈한 함수로
        have = np.maximum(al, done)
        ok = (ap > 0.6) & (have > 0.75) & (sc < 0.05) & (lum(cs) > 1e-3)
        L = np.log(np.maximum(cs, 2e-3)) - np.log(np.maximum(c, 2e-3))
        if ok.sum() < 800:  # 겹쳐 보인 살결이 거의 없으면(긴 머리에 덮인 뒷모습) 빛을 맞출 수 없어 안 씀
            if not fade:
                t = a * (1 - hold) * (1 - 0.9 * done)
                hs = sm(0.35, 0.75, q[..., 4])
                sc = sc * (1 - t) + hs * t
            continue
        k = np.flatnonzero(ok.ravel())
        k = k[:: max(1, len(k) // 20000)]
        A, Y = sh(N.reshape(-1, 3)[k])[:, :4], L.reshape(-1, 3)[k]
        wt = np.ones(len(k))
        for _ in range(8):
            co = np.linalg.solve((A * wt[:, None]).T @ A + np.diag([0.0] + [len(k) * 0.03] * 3), (A * wt[:, None]).T @ Y)
            r = lum(Y - A @ co)
            wt = 1 / (1 + (r / 0.12) ** 2)
        if abs(lum(co[0])) > 1.25:  # 엉뚱한 것(머리카락 그늘)과 견준 것
            continue
        lit = np.clip(sh(N)[..., :4] @ co, -1.6, 1.6)
        cs = cs / np.exp(lit)
        # 반짝임 누르기
        med = np.median(cs[ok], 0)
        l = lum(cs) / lum(med)
        cs = cs * (np.where(l > 1.12, 1.12 + (l - 1.12) * 0.35, l) / np.maximum(l, 1e-3))[..., None]
        # 앞 사진과 맞닿는 데는 그 자리 빛깔에 맞춰 이음매를 없앰
        ov = ((ap > 0.5) & (have > 0.55) & (sc < 0.1)).astype(float) * np.minimum(ap, have)
        k = 26 * c.shape[0] / 1536
        wv = ni.gaussian_filter(ov, k)
        dl = np.log(np.maximum(cs, 2e-3)) - np.log(np.maximum(c, 2e-3))
        dl = np.stack([ni.gaussian_filter(np.clip(dl[..., j], -0.8, 0.8) * ov, k) for j in range(3)], -1) / np.maximum(wv, 1e-4)[..., None]
        cs = cs * np.exp(-dl * sm(0.004, 0.10, wv)[..., None])
        # 머리털인 자리
        t = a * (1 - hold) * (1 - 0.9 * done)
        if not fade:
            hs = sm(0.35, 0.75, q[..., 4])
            sc = sc * (1 - t) + hs * t
        else:
            sc = sc * (1 - ap * (1 - hold) * (1 - 0.9 * done))
        t = ap * (1 - hold) * (1 - 0.9 * done)
        # 이음매가 보이지 않게 조금 퍼뜨림
        t = np.minimum(t, blur(t, 5) * 1.25)
        c = c * (1 - t[..., None]) + cs * t[..., None]
        Ls = np.log(np.maximum(lum(cs), 2e-3))
        g = 5 * c.shape[0] / 1536
        lo = ni.gaussian_filter(Ls * see, g) / np.maximum(ni.gaussian_filter(np.asarray(see, float), g), 1e-3)
        fine = fine * (1 - t) + np.clip((Ls - lo) * 0.5, -0.25, 0.25) * t
        done = np.maximum(done, t)
        print("   around", kind, "ok", int(ok.sum()), "lit", np.exp(co[0]).round(2), "cover", float(t[on].mean().round(3)))
    # 사진이 안 닿은 데(목 밑동·귀 뒤): 가까운 사진 살결과의 빛깔 차이만큼 칠한 살결을 옮김
    got = (done > 0.6) & on & (sc < 0.1)
    D = np.log(np.maximum(c, 2e-3)) - np.log(np.maximum(c0, 2e-3))
    pick = np.flatnonzero(got.ravel())
    pick = pick[:: max(1, len(pick) // 8000)]
    need = np.flatnonzero((on & (np.maximum(done, hold) < 0.97)).ravel())
    dd, ii = cKDTree(P.reshape(-1, 3)[pick]).query(P.reshape(-1, 3)[need], k=40)
    ww = np.exp(-((dd / 0.016) ** 2)) + 1e-9
    loc = (np.clip(D.reshape(-1, 3)[pick][ii], -0.9, 0.9) * ww[..., None]).sum(1) / ww.sum(1)[:, None]
    far = np.exp(-((dd[:, :1] / 0.09) ** 2)) * (1 - np.maximum(done, hold).ravel()[need])[:, None]
    c = c.reshape(-1, 3).copy()
    c[need] *= np.exp(loc * far)
    return c.reshape(c0.shape), sc, fine, done


def skin_tone(i):
    """앞·옆 사진에서 살빛: 가운데값과 밝은 쪽의 중간 (선형)"""
    out = []
    for t in ("", "s"):
        if not os.path.exists(find(i + t + ".webp")):
            continue
        m = np.asarray(Image.open(find(i + t + "-mask.webp")), np.float32)
        c = tolin(np.asarray(Image.open(find(i + t + ".webp")).convert("RGB"), np.float32) / 255)[m[..., 1] > 200]
        out += [np.quantile(c, 0.5, 0), np.quantile(c, 0.8, 0)]
    return np.mean(out, 0)
