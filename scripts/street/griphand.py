"""막대를 감아쥔 손 (팻말·우산): 내 아바타의 펴진 손(me/{m,f}-body.pack `hand`)을 마디마다 굽혀 지음.
    python griphand.py            (numpy·scipy·bpy. 저장소에 있는 파일만 씀, 여러 번 돌려도 같음)
  - public/street/folk.pack          소품 7번(벌 번호 16) = 행인의 쥔 오른손. 우산·팻말을 든 걸음일 때만 보임 (folks.ts `mine`)
  - public/street/me/{m,f}-body.pack `grip` = 내 아바타의 쥔 손 (왼손으로 담고 앱이 뒤집음) + 머리글 `grip`(손목에서 쥔 자리 c, 손 방향 q, 아래팔 방향 arm)
  - scripts/street/grip.json         walk.mjs가 읽는 값: 남·여 쥔 자리 m·f, 막대가 똑바로 서는 아래팔 방향 q (모두 왼손 기준)
  folk.py·human.py를 다시 돌리면 이것도 다시 돌리고, 이어서 walk.mjs"""
import gzip, json, math, os, struct
import numpy as np
from scipy.optimize import least_squares
from scipy.sparse import coo_matrix, diags
from scipy.sparse.csgraph import dijkstra
from scipy.spatial import cKDTree
from scipy.spatial.transform import Rotation as Ro

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "..", "public", "street")
RHO = 0.0125  # 막대 반지름
TILT = 0.24  # 막대가 손바닥을 비스듬히 지나는 각 (검지 쪽이 손끝 쪽으로)
RISE = math.radians(33)  # 막대가 똑바로 설 때 아래팔이 들린 각
EXT = math.radians(10)  # 손목을 손등 쪽으로 젖힌 각
YAW = math.radians(4)  # 아래팔이 몸 안쪽을 보는 각
# 손끝에서 잰 마디 자리 m (끝마디, 가운데마디, 뿌리): 검지·중지·약지·소지·엄지
JT = [(0.024, 0.047, 0.089), (0.025, 0.052, 0.096), (0.024, 0.050, 0.091), (0.019, 0.037, 0.069), (0.029, 0.060, 0.100)]
# 손가락 뿌리 (손목에서 손끝 쪽·검지 쪽·손바닥 쪽)
ROOT = dict(m=[(0.104, 0.024, 0.004), (0.107, 0.001, 0.004), (0.100, -0.020, 0.002), (0.086, -0.036, 0)], f=[(0.082, 0.018, 0.003), (0.083, -0.002, 0.003), (0.078, -0.0175, 0.002), (0.067, -0.0295, 0)])
TRIS = (760, 150, 28)  # 행인 가까이·중간·멀리

un = lambda v: v / np.linalg.norm(v)


def R(ax, a):
    return Ro.from_rotvec(un(np.asarray(ax, float)) * a).as_matrix()


# ───────── 묶음 읽기
def unzip(f):
    b = open(f, "rb").read()
    return gzip.decompress(b) if b[:2] == b"\x1f\x8b" else b


class Me:
    """내 아바타 조각 묶음 (human.py pack)"""

    def __init__(s, sex):
        s.f = os.path.join(OUT, "me", f"{sex}-body.pack")
        b = unzip(s.f)
        hl = struct.unpack_from("<II", b)[1]
        s.J, s.raw = json.loads(b[8 : 8 + hl]), b[8 + hl :]
        old = s.J["m"].pop("grip", None)  # 예전에 붙인 것은 떼고
        s.J.pop("grip", None)
        if old:
            s.raw = s.raw[: old["pos"]]

    def mesh(s, n):
        h = s.J["m"][n]
        g = lambda k, t, d: np.frombuffer(s.raw, t, h["n"] * d, h[k]).reshape(-1, d)
        return np.array(h["o"]) + g("pos", "<u2", 3) * h["s"], np.frombuffer(s.raw, "<u2", h["k"], h["idx"]).reshape(-1, 3).astype(int), g("aux", "u1", 4)

    def bone(s, n):
        return next(np.array(b[1:]) for b in s.J["bones"] if b[0] == n)

    def add(s, src, P, N, ao, meta):
        """src와 자리·법선·그늘만 다른 조각을 붙임"""
        h = dict(s.J["m"][src])
        o, raw = P.min(0), s.raw + b"\0" * (-len(s.raw) % 4)
        sc = float((P.max(0) - o).max() / 65535)
        aux = np.frombuffer(s.raw, "u1", h["n"] * 4, h["aux"]).reshape(-1, 4).copy()
        aux[:, 0] = np.round(np.minimum(aux[:, 0] / 255, ao) * 255)
        h["o"], h["s"] = [round(float(x), 6) for x in o], sc
        for k, a in (("pos", np.round((P - o) / sc).astype("<u2")), ("nor", np.concatenate([np.round(N * 127), np.zeros((len(N), 1))], 1).astype("i1")), ("aux", aux)):
            h[k] = len(raw)
            raw += a.tobytes()
            raw += b"\0" * (-len(raw) % 4)
        s.J["m"]["grip"], s.J["grip"] = h, meta
        js = json.dumps(s.J, separators=(",", ":")).encode()
        js += b" " * (-len(js) % 4)
        with open(s.f, "wb") as f:
            f.write(gzip.compress(struct.pack("<II", 0x4B51484D, len(js)) + js + raw, 9, mtime=0))
        print(os.path.basename(s.f), os.path.getsize(s.f))


VT = np.dtype([("p", "<i2", 3), ("a", "u1", 2), ("n", "i1", 3), ("b", "u1"), ("l", "u1", 4), ("t", "<u2", 2), ("c", "u1", 4)])


class Folk:
    """행인 모형 묶음 (folk.py pack)"""

    def __init__(s):
        s.f = os.path.join(OUT, "folk.pack")
        b = unzip(s.f)
        hl = struct.unpack_from("<II", b)[1]
        s.h = json.loads(b[8 : 8 + hl])
        s.V = np.frombuffer(b, VT, s.h["v"], 8 + hl)
        s.I = np.frombuffer(b, "<u2", offset=8 + hl + s.h["v"] * VT.itemsize)

    def hand(s, sex):
        """가까운 모형의 왼손 (자리, 그림 자리)"""
        a, n, runs = s.h["g"][sex][0]
        v = s.V[a : a + n]
        r = next(q for q in runs if q[0] == 1 and q[1] == 0)
        u = np.unique(s.I[r[2] : r[2] + r[3]])
        v = v[u]
        v = v[(v["c"][:, 1] == 1) & (v["l"][:, 0] == 4)]
        return v["p"] * s.h["s"], v

    def save(s, grip):
        """grip[성별 f·m][멀기] = (자리, 삼각형, 법선, 그늘) — 왼손. 오른손으로 뒤집어 소품 7번으로"""
        vb, ib, g, nv, ni = [], [], {}, 0, 0
        for sex, rows in s.h["g"].items():
            g[sex] = []
            for k, (a, n, runs) in enumerate(rows):
                V, rng, o = s.V[a : a + n], [], 0
                runs = [q for q in runs if not (q[0] == 3 and q[1] == 7)]
                ids = [s.I[q[2] : q[2] + q[3]] for q in runs]
                if len(runs) < len(rows[k][2]):  # 예전에 붙인 것은 떼고
                    V = V[: max(int(i.max()) for i in ids) + 1]
                P, T, N, ao = grip[sex[-1]][k]
                v = np.zeros(len(P), dtype=VT)
                v["p"] = np.round(P * [-1, 1, 1] / s.h["s"])
                v["n"] = np.clip(np.round(N * [-1, 1, 1] * 127), -127, 127)
                v["a"][:, 0] = 0 if sex in ("f", "hf") else 3  # 살빛 칸 (남자는 뒤 셋)
                v["a"][:, 1] = np.round(ao * 255)
                v["b"], v["c"][:, 0], v["c"][:, 1] = 3, 7, 1
                v["l"] = (3, 255, 255, 255)
                v["t"] = s.skin
                assert len(V) + len(v) < 65536
                for q, i in zip(runs, ids):
                    rng.append([q[0], q[1], ni, len(i)])
                    ib.append(i.astype("<u2").tobytes())
                    ni += len(i)
                i = (T[:, ::-1] + len(V)).astype("<u2").ravel()
                rng.append([3, 7, ni, len(i)])
                ib.append(i.tobytes())
                ni += len(i)
                vb += [V.tobytes(), v.tobytes()]
                g[sex].append([nv, len(V) + len(v), rng])
                nv += len(V) + len(v)
        js = json.dumps({"s": s.h["s"], "v": nv, "g": g}, separators=(",", ":")).encode()
        js += b" " * (-len(js) % 4)
        with open(s.f, "wb") as f:
            f.write(gzip.compress(struct.pack("<II", 0x4B4C4F46, len(js)) + js + b"".join(vb) + b"".join(ib), 9, mtime=0))
        print("folk.pack", os.path.getsize(s.f), "verts", nv, "tris", ni // 3)


# ───────── 쥐기
class Hand:
    """손 좌표: x 손끝 쪽, y 검지 쪽, z 손바닥 쪽 (손목이 0)"""

    def __init__(h, me, sex):
        P, T, aux = me.mesh("hand")
        _, ix, inv = np.unique(np.round(P * 2e4).astype(int), axis=0, return_index=True, return_inverse=True)
        h.sex, h.inv, h.T, h.V, h.W, h.E = sex, inv.ravel(), T, P[ix], me.bone("handL"), me.bone("farmL")
        h.t = h.inv[T]
        V, t = h.V, h.t
        e = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]])
        e = np.unique(np.sort(e[e[:, 0] != e[:, 1]], 1), axis=0)
        w, n = np.linalg.norm(V[e[:, 0]] - V[e[:, 1]], axis=1) + 1e-9, len(V)
        h.G = coo_matrix((np.r_[w, w], (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), shape=(n, n)).tocsr()
        A = (h.G > 0).astype(float)
        h.A = diags(1 / np.asarray(A.sum(1)).ravel()) @ A
        # 손끝 다섯: 팔 쪽 끝에서 살갗을 따라 가장 먼 자리들
        ax = un(h.W - h.E)
        d = (V - h.W) @ ax
        far = dijkstra(h.G, indices=np.where(d < d.min() + 0.012)[0], min_only=True)
        tips = []
        for i in np.argsort(-far):
            if all(np.linalg.norm(V[i] - V[j]) > 0.018 for j in tips):
                q = dijkstra(h.G, indices=i, limit=0.02)
                if far[i] >= far[np.isfinite(q)].max() - 1e-9:
                    tips.append(i)
            if len(tips) == 5:
                break
        mid, idx, ring, a, b = tips  # 중지·검지·약지가 길고, 나머지 둘 가운데 앞(+z)이 엄지
        thumb, pinky = (a, b) if V[a, 2] > V[b, 2] else (b, a)
        tips = [idx, mid, ring, pinky, thumb]
        h.D = np.stack([dijkstra(h.G, indices=i) for i in tips])
        h.own = h.D.argmin(0)
        k = h.k = 1.0 if sex == "m" else 0.95

        def at(f, a, w=0.004):
            m = (np.abs(h.D[f] - a) < w) & (h.own == f)
            c = V[m].mean(0)
            return c, np.linalg.norm(V[m] - c, axis=1).mean()

        J, rad = [], []
        for f in range(5):
            a, b, c = np.array(JT[f]) * k
            (p3, r3), (p2, r2) = at(f, a), at(f, b)
            p1 = p2 + un(at(f, b + 0.016 * k)[0] - p2) * (c - b)
            J.append([p1, p2, p3, V[tips[f]]])
            rad.append((r2 * 0.95, r3 * 0.95, r3 * 0.8))
        fw = un(J[1][0] - h.W)
        sd = J[0][0] - J[3][0]
        sd = un(sd - fw * (sd @ fw))
        nn = np.cross(fw, sd)
        nn = nn if nn @ (J[1][3] - J[1][0]) > 0 else -nn
        h.F = np.stack([fw, sd, nn], 1)
        J[4][0] = h.W + h.F @ (np.array([0.022, 0.020, 0.012]) * k)
        L = lambda p: (np.asarray(p) - h.W) @ h.F
        h.X, h.K, h.rad = L(V), [[L(p) for p in j] for j in J], rad
        for f in range(4):
            h.K[f][0] = np.array(ROOT[sex][f])
        h.axis = np.array([np.sin(TILT), np.cos(TILT), 0.0])
        h.c = np.array([0.089, 0, 0.0185 + RHO - 0.002]) if sex == "m" else np.array([0.077, 0, 0.0175 + RHO - 0.001])
        h.solve()
        h.skin()

    def dist(h, p):
        q = p - h.c
        return np.linalg.norm(q - (q @ h.axis) * h.axis)

    def solve(h):
        """마디마다 막대 겉에 닿게 굽힘. 손가락끼리는 나란히 붙고, 엄지는 검지·중지 위로"""
        ben = []
        for p in h.K[:4]:
            ben.append(un(np.cross(un(p[1] - p[0]), un(p[3] - p[2]))))

        def chain(p, M1, a, b, c):
            q2 = p[0] + M1 @ (p[1] - p[0])
            M2 = M1 @ R(a, b)
            q3 = q2 + M2 @ (p[2] - p[1])
            M3 = M2 @ R(a, c)
            return [p[0], q2, q3, q3 + M3 @ (p[3] - p[2])], [M1, M2, M3]

        def finger(f, x):  # 벌림, 비틂, 뿌리, 가운데, 끝
            p, a = h.K[f], ben[f]
            return chain(p, R([0, 0, 1], x[0]) @ R(p[1] - p[0], x[1]) @ R(a, x[2]), a, x[3], x[4])

        def cost(v):
            r, Q = [], []
            for f in range(4):
                x, ra = v[f * 5 : f * 5 + 5], h.rad[f]
                q, _ = finger(f, x)
                Q.append(q)
                for i, (t0, t1) in enumerate(((0.45, 1), (0.15, 1), (0.15, 0.85))):
                    for t in np.linspace(t0, t1, 4):
                        e = h.dist(q[i] * (1 - t) + q[i + 1] * t) - (RHO + ra[i] * (1 - t) + ra[min(i + 1, 2)] * t)
                        r.append(e * (900 if e < 0 else 420))
                r += [x[0] * 2.0, x[1] * 2.5, (x[2] - 0.5) * 0.15, (x[3] - 0.7) * 0.1, (x[4] - 0.55 * x[3] - 0.1) * 0.7]
            for f in range(3):
                for i, w in ((1, 300), (2, 300), (3, 150)):
                    k = min(i - 1, 2)
                    e = (Q[f][i] - Q[f + 1][i]) @ h.axis - (h.rad[f][k] + h.rad[f + 1][k])
                    r.append(e * w * (1.6 if e < 0 else 1))
            return np.array(r)

        s = least_squares(cost, np.tile([0, 0, 0.5, 0.7, 0.4], 4), bounds=(np.tile([-0.35, -0.3, -0.2, 0, 0.1], 4), np.tile([0.45, 0.35, 1.5, 1.7, 1.1], 4)))
        h.Q = [finger(f, s.x[f * 5 : f * 5 + 5]) for f in range(4)]
        p, q, q2, rt = h.K[4], h.Q[0][0], h.Q[1][0], h.rad[4]
        out = lambda p: un((p - h.c) - ((p - h.c) @ h.axis) * h.axis)
        t1 = q[2] * 0.45 + q2[2] * 0.55
        t1 = t1 + out(t1) * (h.rad[0][1] * 0.95 + rt[2])
        t2 = q[2] * 0.8 + q[1] * 0.2
        t2 = t2 + out(t2) * (h.rad[0][1] + rt[1] * 0.9) + h.axis * 0.006
        a = un(np.cross(p[2] - p[1], h.c + h.axis * 0.02 - p[2]))
        thumb = lambda x: chain(p, R([1, 0, 0], x[0]) @ R([0, 1, 0], x[1]) @ R([0, 0, 1], x[2]), a, x[3], x[4])

        def ct(x):
            b, _ = thumb(x)
            e = [*((b[3] - t1) * 400), *((b[2] - t2) * 160)]
            for t in (0.3, 0.7, 1):
                e.append(min(0, h.dist(b[1] * (1 - t) + b[2] * t) - (RHO + rt[0] * 0.9)) * 900)
            for t in (0.2, 0.6, 1):  # 손가락을 뚫지 않게
                z = b[2] * (1 - t) + b[3] * t
                for f in (0, 1):
                    for i in (1, 2):
                        w = np.linspace(0, 1, 7)[:, None]
                        e.append(min(0, np.linalg.norm(h.Q[f][0][i] * (1 - w) + h.Q[f][0][i + 1] * w - z, axis=1).min() - (h.rad[f][1] + rt[2]) * 0.9) * 700)
            return np.array(e + [x[0] * 0.5, x[1] * 0.5, x[2] * 0.5, (x[3] - 0.3) * 1.2, (x[4] - 0.5) * 1.2])

        s = min((least_squares(ct, x0, bounds=([-1, -1, -1, -0.1, 0.05], [1, 0.35, 1, 0.9, 0.95])) for x0 in ([0, 0, 0, 0.3, 0.3], [-0.4, -0.15, -0.6, 0.1, 0.6], [-0.3, -0.4, -0.4, 0.3, 0.5], [-0.6, -0.2, -0.3, 0.4, 0.4])), key=lambda s: s.cost)
        h.Q.append(thumb(s.x))

    def skin(h):
        X, n, lab = h.X, len(h.X), np.zeros(len(h.X), int)
        for f in range(5):
            K, (a, b, c), D = h.K[f], np.array(JT[f]) * h.k, h.D[f]
            d1, d2, d3 = un(K[1] - K[0]), un(K[2] - K[1]), un(K[3] - K[2])
            on = (h.own == f) & (D < c * (0.98 if f < 4 else 0.8)) & ((X - K[0]) @ d1 > (0.006 if f < 4 else 0.012))
            lab[on] = 1 + f * 3
            lab[on & ((X - K[1]) @ un(d1 + d2) > 0) & (D < b * 1.35)] = 2 + f * 3
            lab[on & ((X - K[2]) @ un(d2 + d3) > 0) & (D < a * 1.5)] = 3 + f * 3
        W = np.zeros((n, 16))
        W[np.arange(n), lab] = 1
        for _ in range(6):
            W = 0.4 * W + 0.6 * (h.A @ W)
        # 마디마다 각을 무게만큼 (굽은 데가 꺼지지 않게): 바깥 마디부터
        Y = X.copy()
        for f in range(5):
            K, M = h.K[f], h.Q[f][1]
            for j, m in ((2, M[1].T @ M[2]), (1, M[0].T @ M[1]), (0, M[0])):
                w = W[:, 1 + f * 3 + j : 4 + f * 3].sum(1)
                on = w > 1e-4
                Y[on] = Ro.from_rotvec(w[on][:, None] * Ro.from_matrix(m).as_rotvec()).apply(Y[on] - K[j]) + K[j]
        # 막대에 눌린 살: 겉으로 밀어내고 둘레도 부드럽게 따라감
        e = RHO + 0.0006
        # 손바닥·엄지 아귀는 늘 손바닥 쪽으로 (살이 막대 앞뒤로 갈라져 비어져 나오지 않게)
        deep = np.array([-0.45, 0, -1.0])
        deep = un(deep - (deep @ h.axis) * h.axis)
        q = Y - h.c
        v = q - np.outer(q @ h.axis, h.axis)
        s = v @ deep
        u = np.linalg.norm(v - np.outer(s, deep), axis=1)
        web = np.isin(lab, (0, 1, 13)) & ~((h.own == 4) & (h.D[4] < 0.056 * h.k))
        k = np.where((u < e) & web, np.maximum(0, np.sqrt(np.maximum(0, e * e - u * u)) - s), 0)
        k0 = k.copy()
        for _ in range(6):
            k = np.maximum(k0, h.A @ k)
        Y = Y + k[:, None] * deep * (W[:, 0] + W[:, 1] + W[:, 13])[:, None].clip(0, 1)
        for k in range(8):
            q = Y - h.c
            al = q @ h.axis
            v = q - np.outer(al, h.axis)
            r = np.linalg.norm(v, axis=1)
            d = np.where(r < e, e - r, 0)[:, None] * v / np.maximum(r, 1e-6)[:, None]
            if k < 7:
                s = d
                for _ in range(3):
                    s = np.where(np.abs(d).sum(1)[:, None] > 0, d, h.A @ s)
                d = s
            Y = Y + d
        h.Y = Y


def normals(P, T):
    g = P[T]
    c = np.cross(g[:, 1] - g[:, 0], g[:, 2] - g[:, 0])
    n = np.zeros_like(P)
    for k in range(3):
        np.add.at(n, T[:, k], c)
    return n / np.maximum(np.linalg.norm(n, axis=1), 1e-12)[:, None]


def shade(P, N, T, dist=0.05):
    """손가락 사이·손바닥 안쪽 그늘 (손과 막대만)"""
    from folkbody import shade_ao

    return shade_ao(P, N, T, dist, 40)


def rod(c, a, n=12, l=0.12):
    u = un(np.cross(a, [0.3, 0.1, 1.0]))
    v = np.cross(a, u)
    t = np.arange(n) / n * 2 * np.pi
    q = RHO * (np.outer(np.cos(t), u) + np.outer(np.sin(t), v))
    i = np.arange(n)
    j = (i + 1) % n
    return np.r_[c + q - a * l, c + q + a * l], np.r_[np.stack([i, j, n + i], 1), np.stack([j, n + j, n + i], 1)]


def shaded(P, T, c, a):
    N = normals(P, T)
    r, t = rod(c, a)
    ao = shade(np.r_[P, r], np.r_[N, np.zeros_like(r)], np.r_[T, t + len(P)])[: len(P)]
    return N, ao


def main():
    from sdf import decimate

    fk, grips, js, arm = Folk(), {}, {}, None
    fk.skin = fk.hand("f")[1]["t"][0]
    for sex in ("m", "f"):
        me = Me(sex)
        h = Hand(me, sex)
        # 손목: 손등 쪽으로 조금 젖히고, 막대가 서면서 아래팔이 RISE만큼 들리게 새끼손가락 쪽으로 꺾음
        dF = h.F.T @ un(h.W - h.E)
        turn = lambda d: R([0, 1, 0], EXT) @ R([0, 0, 1], -d)
        lo, hi = -0.4, 1.2
        for _ in range(50):
            d = (lo + hi) / 2
            lo, hi = (d, hi) if dF @ turn(d) @ h.axis < math.sin(RISE) else (lo, d)
        Rw = turn(d)
        a, c = Rw @ h.axis, Rw @ h.c
        # 손 좌표 → 몸 (왼손): 막대 = 위, 아래팔은 앞으로·조금 안쪽
        e2 = un(dF - a * (dF @ a))
        g2 = np.array([-math.sin(YAW), 0, math.cos(YAW)])
        up = np.array([0, 1.0, 0])
        B = np.stack([up, g2, np.cross(up, g2)], 1) @ np.stack([a, e2, np.cross(a, e2)], 1).T
        print(sex, "손목 꺾음 %.0f°" % math.degrees(d), "손가락 쪽", (B @ Rw @ [1, 0, 0]).round(2), "손바닥 쪽", (B @ Rw @ [0, 0, 1]).round(2), "아래팔", (B @ dF).round(2))
        # 행인 손에 겹쳐 놓을 자리
        to, _ = fk.hand(sex)
        A, t = np.eye(3), to.mean(0) - h.V.mean(0)
        for _ in range(80):
            Q = h.V @ A.T + t
            X = h.V[cKDTree(Q).query(to)[1]]
            U, _, Vt = np.linalg.svd((to - to.mean(0)).T @ (X - X.mean(0)))
            A = U @ np.diag([1, 1, np.sign(np.linalg.det(U @ Vt))]) @ Vt
            t = to.mean(0) - A @ X.mean(0)
        err = cKDTree(h.V @ A.T + t).query(to)[0]
        print("  겹침 %.1f mm" % (1000 * np.sqrt((err**2).mean())))
        M = A @ h.F
        o = A @ h.W + t
        if arm is None:
            arm = B @ M.T
        else:  # 서 있는 표는 남녀가 같이 쓰므로 아래팔 방향은 하나로 하고 손목에서 맞춤
            B = arm @ M
            Rw = Ro.align_vectors((B.T @ up)[None], a[None])[0].as_matrix() @ Rw
            a, c = Rw @ h.axis, Rw @ h.c
        # ── 내 아바타: 손목은 뼈가 돌림
        fore = Ro.from_matrix(arm @ A).as_quat()
        A = h.F @ h.Y.T
        P = (A.T + h.W)[h.inv]
        N0, ao = shaded(h.W + h.Y @ h.F.T, h.t, h.W + h.F @ h.c, h.F @ h.axis)
        q = Ro.from_matrix(B @ Rw @ h.F.T).as_quat()
        me.add("hand", P, N0[h.inv], ao[h.inv], dict(c=(h.F @ h.c).round(4).tolist(), q=q.round(5).tolist(), arm=fore.round(5).tolist()))
        # ── 행인: 손목까지 굽혀 아래팔에 붙임
        w = np.clip((h.Y @ dF + 0.022) / 0.04, 0, 1)
        w = w * w * (3 - 2 * w)
        Z = Ro.from_rotvec(w[:, None] * Ro.from_matrix(Rw).as_rotvec()).apply(h.Y)
        S = Z @ M.T + o
        grips[sex] = []
        for n in TRIS:
            v, m = decimate(S, h.t, n)
            grips[sex].append((v, m, *shaded(v, m, o + M @ c, M @ a)))
        js[sex] = (o + M @ c).round(4).tolist()
        print("  그늘 지금 손 %.2f · 쥔 손 %.2f" % (fk.hand(sex)[1]["a"][:, 1].mean() / 255, grips[sex][0][3].mean()), "삼각형", [len(g[1]) for g in grips[sex]])
    js["q"] = Ro.from_matrix(arm).as_quat().round(5).tolist()
    fk.save(grips)
    with open(os.path.join(HERE, "grip.json"), "w") as f:
        f.write(json.dumps(js) + "\n")


if __name__ == "__main__":
    main()
