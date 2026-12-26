"""재래시장 상인이 두른 것(조끼·앞치마·토시·장갑 목·모자·장화) → public/street/market.pack
  python3 scripts/street/market_people.py        (1분 안쪽)
몸은 거리 행인(folk.pack)을 앱이 그대로 굽혀 씀(market/keepers.ts). 여기서는 그 옷 겉면까지의 거리를 재서 꼭 맞는 덧옷만 지음 (쉬는 자세 = 팔을 벌린 채).
정점은 folk.pack과 같은 24바이트. 재질: 5 정점 빛깔 · 6 꽃무늬 누비(uv = 앞 가운데에서 잰 둘레·높이 m) · 7 앞치마(uv = 가로·높이 m), 6·7의 빛깔은 셰이더가 사람마다 고름.
머리말 {"s": 자리 배율, "v": 정점 수, "g": {이름: [LOD마다 [정점 시작, 정점 수, 번호 시작, 번호 수]]}}"""
import gzip, json, os, struct, sys, time
from multiprocessing import Pool
import numpy as np
from scipy.ndimage import distance_transform_edt, gaussian_filter, map_coordinates, maximum_filter, minimum_filter
from scipy.spatial import cKDTree

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
OUT = os.path.join(HERE, "..", "..", "public", "street")
from sdf import nets, decimate, grad, smax, smin
from people import ARM, ELB, SHO, WRI, sm

VT = np.dtype([("p", "<i2", 3), ("a", "u1", 2), ("n", "i1", 3), ("b", "u1"), ("l", "u1", 4), ("t", "<u2", 2), ("c", "u1", 4)])
b = gzip.decompress(open(os.path.join(OUT, "folk.pack"), "rb").read())
hl = struct.unpack_from("<II", b)[1]
FH = json.loads(b[8 : 8 + hl])
FV = np.frombuffer(b, VT, FH["v"], 8 + hl)
FI = np.frombuffer(b, "<u2", offset=8 + hl + FH["v"] * VT.itemsize)
H = 0.008
LO, HI = np.array([-0.40, 0.0, -0.32]), np.array([0.40, 1.92, 0.36])

# 이름: (성별, 윗옷 번호, 두른 것)
K = {
    "v_aunt": ("f", 2, dict(vest=6, apron=0.52, cuffs="#2f4a7a", glove="#d8485a")),
    "v_uncle": ("m", 2, dict(vest="#3b4148", apron=0.42, cap="#2c3a52", boots="#1d1f22")),
    "v_cook": ("f", 2, dict(apron=0.58, cuffs="#b8323c", kerchief="#e9e4da")),
    "v_granny": ("f", 2, dict(vest=6, cuffs="#5a7a4a", sunhat="#c9a86a")),
}


def surf(sex, parts, keep=None):
    """(부위, 사람) 조각들의 겉면을 촘촘히 찍은 점·법선·무게"""
    v0, vn, rng = FH["g"][sex][0]
    v = FV[v0 : v0 + vn]
    T = np.concatenate([FI[s : s + n].reshape(-1, 3) for p, j, s, n in rng if (p, j) in parts]).astype(int)
    if keep is not None:
        T = T[keep(v, v["p"] * FH["s"])[T].all(1)]
    P, N, L = v["p"] * FH["s"], v["n"] / 127.0, v["l"].astype(float)
    a, q, c = P[T[:, 0]], P[T[:, 1]], P[T[:, 2]]
    m = np.ceil(np.linalg.norm(np.cross(q - a, c - a), axis=1) / 2 / 2.2e-5).astype(int).clip(1, 40)
    i = np.repeat(np.arange(len(T)), m)
    r = np.random.default_rng(1).random((len(i), 2))
    r = np.where(r.sum(1, keepdims=True) > 1, 1 - r, r)
    w = np.c_[1 - r.sum(1), r]
    S = (P[T[i]] * w[..., None]).sum(1)
    M = (N[T[i]] * w[..., None]).sum(1)
    return S, M / (np.linalg.norm(M, axis=1, keepdims=True) + 1e-9), L[T[i, 0]]


class Field:
    """겉면까지의 거리(안쪽 음수)를 격자에 담음. shut: 이만큼 좁은 틈(다리 사이·앞섶)을 메움"""

    def __init__(s, S, shut=0.0, blur=1.0, lo=LO, hi=HI):
        pad = shut + 0.05
        s.lo = np.maximum(lo, S[0].min(0) - pad)
        n = np.ceil((np.minimum(hi, S[0].max(0) + pad) - s.lo) / H).astype(int) + 1
        G = np.stack(np.meshgrid(*[s.lo[i] + np.arange(n[i]) * H for i in range(3)], indexing="ij"), -1).reshape(-1, 3)
        d, i = cKDTree(S[0]).query(G, k=6)
        near = ((G[:, None] - S[0][i]) * S[1][i]).sum(-1)
        inside = (near < 0).mean(1) > 0.5
        # 벌어진 앞섶·목둘레 가장자리 너머 먼 곳이 안쪽으로 읽히지 않게: 앞뒤 겉면 사이만 안쪽
        g = [np.floor((S[0][:, a] - s.lo[a]) / H + 0.5).astype(int).clip(0, n[a] - 1) for a in (0, 1)]
        z0, z1 = np.full(n[:2], 9.0), np.full(n[:2], -9.0)
        np.minimum.at(z0, (g[0], g[1]), S[0][:, 2])
        np.maximum.at(z1, (g[0], g[1]), S[0][:, 2])
        z0, z1 = minimum_filter(z0, 3).repeat(n[2]), maximum_filter(z1, 3).repeat(n[2])
        inside &= (G[:, 2] > z0 - H) & (G[:, 2] < z1 + H)
        d = np.where(inside, -d[:, 0], d[:, 0]).reshape(n)
        if shut:
            r = shut / H
            grown = distance_transform_edt(d > 0) <= r
            body = distance_transform_edt(grown) > r
            e = np.where(body, -distance_transform_edt(body) + 0.5, distance_transform_edt(~body) - 0.5) * H
            d = np.minimum(d, e)
        s.d = gaussian_filter(d, blur) if blur else d

    def __call__(s, P):
        q = np.moveaxis((np.asarray(P, float) - s.lo) / H, -1, 0)
        return map_coordinates(s.d, q.reshape(3, -1), order=1, mode="nearest").reshape(q.shape[1:])


both = lambda fn, P: fn(np.concatenate([np.abs(P[..., :1]), P[..., 1:]], -1))
cs, sn = np.cos(ARM), np.sin(ARM)
R = np.array([[cs, -sn, 0], [sn, cs, 0], [0, 0, 1.0]])


def make(name):
    sex, top, k = K[name]
    sw = 0.93 if sex == "f" else 1.0
    S0 = SHO * [sw, 1, 1]
    E0, W0 = S0 + R @ (ELB * [sw * 0.98, 1, 1] - S0), S0 + R @ (WRI * [sw * 0.97, 1, 1] - S0)
    trunk = surf(sex, {(1, top)}, lambda v, P: (v["l"][:, 0] < 2.5) | (v["l"][:, 1] < 60))
    T = Field(trunk, 0.035, 1.6)
    parts = []  # (거리 함수, 재질·빛깔, 격자, 삼각형 몫, 무게를 읽을 겉면)
    y_ = lambda P: P[..., 1]
    if k.get("vest"):
        # 겉면에서 1.6cm 부푼 누비 조끼: 진동둘레·목둘레를 도려냄
        hole = lambda Q: Q[..., 0] - 0.172 * sw - 0.10 * np.maximum(1.40 - y_(Q), 0)
        puff = lambda P: 0.004 * np.abs(np.sin((y_(P) - 0.02) * np.pi / 0.075)) ** 0.7
        neck = lambda P: 0.100 - np.hypot(P[..., 0], (P[..., 2] - 0.010) * 0.95) - (0.75 - 0.35 * (P[..., 2] > 0)) * np.maximum(1.50 - y_(P), 0)
        vest = lambda P: smax(smax(smax(T(P) - 0.013 - puff(P), 0.895 - y_(P), 0.010), both(hole, P), 0.012), neck(P), 0.010)
        parts.append((vest, k["vest"], 0.0085, 760, trunk))
    if k.get("apron"):
        legs = surf(sex, {(2, 0), (2, 1), (2, 2)}, lambda v, P: P[:, 1] > 0.30)
        A = Field(tuple(np.concatenate(q) for q in zip(trunk, legs)), 0.075, 2.0)
        up = 0.022 if k.get("vest") else 0.011
        low = k["apron"]
        fold = lambda P: 0.007 * np.sin(P[..., 0] * 36 + 2 * np.sin(y_(P) * 6)) * sm(0.98, 0.55, y_(P)) + 0.02 * sm(0.95, 0.5, y_(P))
        shell = lambda P: A(P) - up - fold(P)
        w = lambda y: np.where(y > 1.07, 0.100 + 0.30 * np.maximum(0, 1.17 - y), 0.19)
        slab = lambda d: np.maximum(d - 0.008, -0.022 - d)  # 속은 몸 안으로 (얇은 판은 격자에 걸려 찢어짐)
        bib = lambda P: smax(slab(shell(P)), np.maximum(np.maximum(np.abs(P[..., 0]) - w(y_(P)), 0.012 - P[..., 2]), np.maximum(low - y_(P), y_(P) - 1.305)), 0.004)
        strap = lambda P: both(lambda Q: smax(slab(T(P) - up), np.maximum(np.abs(Q[..., 0] - 0.088 - 0.10 * np.maximum(y_(P) - 1.30, 0) - 0.05 * (P[..., 2] < 0) * np.maximum(1.45 - y_(P), 0)) - 0.012, np.maximum(1.27 - y_(P) - 0.22 * (P[..., 2] < 0.0), y_(P) - 1.56)), 0.003), P)
        belt = lambda P: smax(slab(T(P) - up + 0.001), np.abs(y_(P) - 1.06) - 0.015, 0.003)
        parts.append((lambda P: np.minimum(bib(P), np.minimum(strap(P), belt(P))), 7, 0.0085, 1000, tuple(np.concatenate(q) for q in zip(trunk, legs))))
    arm = surf(sex, {(1, top)}, lambda v, P: (v["l"][:, 0] > 2.5) & (v["l"][:, 1] > 120))
    if k.get("cuffs") or k.get("glove"):
        F = Field(arm, 0, 1.0, np.array([-0.85, 0.4, -0.3]), np.array([0.85, 1.6, 0.36]))
        ax, L = (W0 - E0) / np.linalg.norm(W0 - E0), np.linalg.norm(W0 - E0)
        along = lambda Q: ((Q - E0) @ ax) / L
        if k.get("cuffs"):  # 토시: 양 끝에 고무줄 주름
            band = lambda u: 0.006 * np.minimum(sm(0.16, 0.24, u), sm(0.93, 0.86, u))
            parts.append((lambda P: both(lambda Q: smax(F(P) - 0.004 - band(along(Q)) - 0.0018 * np.sin(np.arctan2(Q[..., 2] - E0[2], Q[..., 0] - E0[0] - (along(Q) * L) * ax[0]) * 9), np.maximum(0.14 - along(Q), along(Q) - 0.95) * L, 0.006), P), k["cuffs"], 0.0080, 500, arm))
        if k.get("glove"):  # 고무장갑 목
            parts.append((lambda P: both(lambda Q: smax(F(P) - 0.012 - 0.004 * sm(1.0, 0.72, along(Q)), np.maximum(0.70 - along(Q), along(Q) - 1.02) * L, 0.004), P), k["glove"], 0.0075, 260, arm))
    head = surf(sex, {(0, 0), (0, 1), (0, 2)}, lambda v, P: P[:, 1] > 1.56)
    if any(k.get(q) for q in ("cap", "kerchief", "sunhat")):
        D = Field(head, 0.03, 1.6)
        # 머리 꼭대기에서 재어 이마 위까지만 덮음
        ty = head[0][:, 1].max()
        if k.get("kerchief"):  # 이마에서 뒷목으로 묶은 머릿수건
            line = lambda P: ty - 0.088 - y_(P) + 0.55 * P[..., 2]
            wr = lambda P: 0.0022 * np.sin(P[..., 0] * 90 + P[..., 2] * 40)
            knot = lambda P: np.linalg.norm((P - [0, ty - 0.150, head[0][:, 2].min() * 0.92]) / [1.5, 0.9, 1.0], axis=-1) - 0.026
            parts.append((lambda P: smin(smax(D(P) - 0.007 - wr(P), np.maximum(line(P), -P[..., 2] - 0.125), 0.006), knot(P), 0.012), k["kerchief"], 0.0075, 420, None))
        if k.get("sunhat"):  # 챙 넓은 모자
            by = ty - 0.075
            crown = lambda P: smax(D(P) - 0.017, by - y_(P), 0.006)
            rad = lambda P: np.hypot(P[..., 0], P[..., 2] - 0.005)
            brim = lambda P: smax(np.abs(y_(P) - by + 1.1 * np.maximum(rad(P) - 0.10, 0) ** 1.6) - 0.0065, rad(P) - 0.205, 0.004)
            parts.append((lambda P: smin(crown(P), brim(P), 0.014), k["sunhat"], 0.0075, 760, None))
            parts.append((lambda P: smax(np.maximum(D(P) - 0.021, 0.0 - D(P)), np.abs(y_(P) - by - 0.022) - 0.013, 0.003), "#6a4a3a", 0.0075, 160, None))
        if k.get("cap"):
            by = ty - 0.080
            crown = lambda P: smax(D(P) - 0.008, by - y_(P) - 0.10 * np.maximum(-P[..., 2], 0), 0.006)
            fr = head[0][(np.abs(head[0][:, 1] - by) < 0.02) & (np.abs(head[0][:, 0]) < 0.03), 2].max()
            bill = lambda P: smax(np.abs(y_(P) - by - 0.006 + 1.6 * P[..., 0] ** 2 + 0.22 * np.maximum(P[..., 2] - fr, 0)) - 0.004, np.maximum(np.hypot(P[..., 0] * 1.0, P[..., 2] - fr + 0.015) - 0.083, fr - 0.02 - P[..., 2]), 0.004)
            parts.append((lambda P: smin(crown(P), bill(P), 0.006), k["cap"], 0.0075, 460, None))
    if k.get("boots"):
        shin = surf(sex, {(2, 0), (2, 1), (2, 2)}, lambda v, P: P[:, 1] < 0.42)
        B = Field(shin, 0.012, 1.4)
        parts.append((lambda P: smax(smax(B(P) - 0.007 - 0.004 * sm(0.28, 0.33, y_(P)), y_(P) - 0.335, 0.005), 0.004 - y_(P), 0.004), k["boots"], 0.0085, 700, shin))
    raw = []
    for f, mat, h, tri, src in parts:
        lo, hi = np.array([-0.80, 0.0, -0.40]), np.array([0.80, 1.98, 0.42])
        g = np.stack(np.meshgrid(*[np.arange(lo[i], hi[i], 0.02) for i in range(3)], indexing="ij"), -1)
        ins = np.argwhere(f(g) < 0.022)
        a, c = lo + ins.min(0) * 0.02 - 0.03, lo + ins.max(0) * 0.02 + 0.03
        a[1] = max(a[1], -0.02)
        raw.append((f, mat, tri, src, *nets(f, a, c, h)))
    lods = []
    for q in (1.0, 0.32, 0.15):
        o = 0
        V, I = [], []
        for f, mat, tri, src, v, t in raw:
            v2, t2 = decimate(v, t, max(24, int(tri * q)))
            n = grad(f, v2, 0.005)
            r = np.zeros(len(v2), VT)
            r["p"] = np.round(v2 / FH["s"])
            r["n"] = np.clip(np.round(np.nan_to_num(n) * 127), -127, 127)
            r["b"] = 1
            ao = np.ones(len(v2))
            if src is None:
                r["l"][:, 0] = 0
            else:
                _, i = cKDTree(src[0]).query(v2)
                r["l"] = src[2][i]
            if mat == 7:  # 앞치마는 두 다리를 따로 따라가지 않게
                r["l"] = 0
            if isinstance(mat, int):
                r["c"][:, 1] = mat
                th = np.abs(np.arctan2(v2[:, 0], v2[:, 2]))  # 등 뒤에서 이어지게 좌우 대칭
                r["t"][:, 0] = np.clip(np.round(((v2[:, 0] if mat == 7 else th * 0.16) + 1) / 2 * 65535), 0, 65535)
                r["t"][:, 1] = np.clip(np.round(v2[:, 1] / 2 * 65535), 0, 65535)
            else:
                c = [int(mat[i : i + 2], 16) for i in (1, 3, 5)]
                r["c"][:, 1] = 5
                r["t"][:, 0], r["t"][:, 1] = c[0] | (c[1] << 8), c[2]
            r["a"][:, 0] = 0 if sex == "f" else 3
            r["a"][:, 1] = np.round(ao * 245)
            r["c"][:, 0] = top
            V.append(r)
            I.append(t2 + o)
            o += len(v2)
        lods.append((np.concatenate(V), np.concatenate(I)))
    return name, lods


if __name__ == "__main__":
    t0 = time.time()
    with Pool(4) as p:
        res = p.map(make, list(K), chunksize=1)
    vb, ib, g, nv, ni = [], [], {}, 0, 0
    for name, lods in res:
        g[name] = []
        for v, t in lods:
            g[name].append([nv, len(v), ni, t.size])
            vb.append(v.tobytes())
            ib.append(t.astype("<u2").tobytes())
            nv, ni = nv + len(v), ni + t.size
    head = json.dumps({"s": FH["s"], "v": nv, "g": g}, separators=(",", ":")).encode()
    head += b" " * (-len(head) % 4)
    f = os.path.join(OUT, "market.pack")
    open(f, "wb").write(gzip.compress(struct.pack("<II", 0x4B52414D, len(head)) + head + b"".join(vb) + b"".join(ib), 9, mtime=0))
    print("market.pack", os.path.getsize(f), {n: [r[3] // 3 for r in l] for n, l in g.items()}, round(time.time() - t0, 1), "s")
