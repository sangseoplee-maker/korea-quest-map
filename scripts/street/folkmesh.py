"""거리 행인 모형(public/street/folk.pack + folk-c.webp)을 풀어 원하는 자세로 굽힌 점·삼각형을 돌려줌 (블렌더 장면용: interiors.py).
  body("f", 머리, 윗옷, 바지, 자세) → dict(pos, tri, uv, cell). cell = 그림 칸(사람 0~5). 앞 = +z, 위 = +y"""
import gzip, json, os, struct
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "..", "public", "street")
VT = np.dtype([("p", "<i2", 3), ("a", "u1", 2), ("n", "i1", 3), ("b", "u1"), ("l", "u1", 4), ("t", "<u2", 2), ("c", "u1", 4)])
HIP, KNEE, SHO, ELB, ARM = (np.array(a) for a in ([0.092, 0.93, 0], [0.1, 0.505, 0.018], [0.183, 1.415, -0.012], [0.243, 1.135, -0.034], 0.5))
STAND = dict(sh=(0.06, 0.1), el=(0.22, 0.3), inw=(0.05, 0.05), lean=0.0, nod=0.05)
WORK = dict(sh=(0.45, 0.35), el=(1.0, 1.1), inw=(0.3, 0.3), lean=0.08, nod=0.25)
READ = dict(sh=(0.5, 0.45), el=(1.35, 1.4), inw=(0.3, 0.32), lean=0.04, nod=0.35)
SIT = dict(sit=0.47, sh=(0.5, 0.7), el=(1.0, 1.4), inw=(0.22, 0.25), lean=0.14, nod=0.16)
_ = {}


def sm(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def load():
    if not _:
        b = gzip.decompress(open(os.path.join(OUT, "folk.pack"), "rb").read())
        hl = struct.unpack_from("<II", b)[1]
        _["h"] = h = json.loads(b[8 : 8 + hl])
        _["v"] = np.frombuffer(b, VT, h["v"], 8 + hl)
        _["i"] = np.frombuffer(b, "<u2", offset=8 + hl + h["v"] * VT.itemsize)
    return _["h"], _["v"], _["i"]


def spin(p, m, o, k, a):
    """점 p[m]을 o 둘레로 축 k(0 앞으로·1 돌림·2 옆으로)마다 a만큼 (market/keepers.ts와 같은 방향)"""
    a = np.broadcast_to(a, len(p))[m]
    c, s = np.cos(a), np.sin(a)
    i, j = ((2, 1), (0, 2), (1, 0))[k]
    q = p[m] - o
    u, w = q[:, i].copy(), q[:, j].copy()
    e = -1 if k == 0 else 1
    q[:, i], q[:, j] = u * c + e * w * s, w * c - e * u * s
    p[m] = q + o


def body(sex, head, top, bot, q, lod=0):
    h, V, I = load()
    v0, vn, rng = h["g"][sex][lod]
    v = V[v0 : v0 + vn]
    T = np.concatenate([I[s : s + n].reshape(-1, 3) for p, j, s, n in rng if (head, top, bot)[p] == j]).astype(int)
    u, T = np.unique(T, return_inverse=True)
    v, T = v[u], T.reshape(-1, 3)
    p = v["p"] * h["s"]
    y0, x0 = p[:, 1].copy(), p[:, 0].copy()
    ch, w1, w2 = v["l"][:, 0].astype(int), v["l"][:, 1] / 255.0, v["l"][:, 2] / 255.0
    sw = np.array([0.93 if sex == "f" else 1, 1, 1])
    for i, sd in enumerate((-1, 1)):
        m, J = ch == 3 + i, np.array([sd, 1, 1])
        spin(p, m, SHO * J * sw, 2, -w1 * sd * ARM)
        spin(p, m, ELB * J * sw, 0, w2 * q["el"][i])
        spin(p, m, SHO * J * sw, 0, w1 * q["sh"][i])
        spin(p, m, SHO * J * sw, 1, -w1 * sd * q["inw"][i])
        if "sit" in q:
            m = (ch == 1 + i) | ((ch == 0) & (y0 < 0.93) & (x0 * sd > 0))
            up = np.where(ch == 0, 1 - sm(0.80, 0.95, y0), 1 - sm(0.78, 0.99, y0))
            kn = np.where(ch == 0, 0, 1 - sm(KNEE[1] - 0.07, KNEE[1] + 0.07, y0))
            th = 1.45 + (0.47 - q["sit"]) * 1.3
            spin(p, m, KNEE * J, 0, -kn * th)
            spin(p, m, HIP * J, 0, up * th)
            spin(p, m, HIP * J, 1, up * sd * q.get("open", 0.05))
    every = np.ones(len(p), bool)
    spin(p, every, np.array([0, 0.98, 0]), 0, -np.where(ch > 2, 1, np.where(ch > 0, 0, sm(0.93, 1.12, y0))) * q["lean"])
    spin(p, every, np.array([0, 0.98 + 0.52 * np.cos(q["lean"]), 0.52 * np.sin(q["lean"])]), 0, -np.where(ch == 0, sm(1.47, 1.55, y0), 0) * q["nod"])
    if "sit" in q:
        p[:, 1] += q["sit"] - 0.93 + 0.055
    cell = np.where(v["c"][:, 1] == 1, head + (0 if sex == "f" else 3), v["a"][:, 0])
    return dict(pos=p, tri=T, uv=v["t"] / 65535.0, cell=cell[T[:, 0]])
