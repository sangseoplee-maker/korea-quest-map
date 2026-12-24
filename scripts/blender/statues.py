"""광화문광장 두 동상 (사진 대조 — 관광공사 사진을 보며 자세·옷·비례를 맞춤. 사진은 무늬로 쓰지 않음) → public/models/lm/sejong-statue.glb · yi-statue.glb
  MH_DATA=<anny wheel을 푼 폴더>/anny/data python3 scripts/blender/statues.py [sejong|yi]     (하나에 1~2분)
몸·옷은 부호 거리 함수로 조각(scripts/street/sdf.py), 얼굴은 CC0 바탕 머리(mhbase.py), 기단은 면을 직접 이음.
좌표: 동상은 사람 크기(m)로 지어 키움. +z = 정면(남쪽), 동상의 오른손 = −x. 꼭짓점 색 = 구석 그늘 × 얼룩."""
import json, os, struct, sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "street"))
from sdf import *

OUT = os.path.join(HERE, "..", "..", "public", "models", "lm")
A = lambda *a: np.array(a, float)
unit = lambda v: np.array(v, float) / np.linalg.norm(v)


def sm(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def noise(P, f, s=0.0):
    x, y, z = P[..., 0] * f + s, P[..., 1] * f + s * 1.7, P[..., 2] * f - s
    return (np.sin(x + 1.3 * np.sin(y * 0.9 + z)) + np.sin(y * 1.3 + 1.1 * np.sin(z * 1.1 - x)) + np.sin(z * 1.2 + 0.9 * np.sin(x * 1.4 + y))) / 3


def crease(t):
    """옷주름 옆모습: 둥근 등과 좁은 골 (−1~1)"""
    return 1 - 2 * np.abs(np.sin(t * 0.5)) ** 0.7


def ob(P, c, h, X, Y, r=0.0):
    """돌려 놓은 상자 (X·Y 축)"""
    X, Y = unit(X), unit(Y)
    Z = np.cross(X, Y)
    Q = P - np.array(c)
    return box(np.stack([Q @ X, Q @ Y, Q @ Z], -1), (0, 0, 0), h, r)


def disc(P, c, n, r, h, e=0.004):
    n = unit(n)
    Q = P - np.array(c)
    y = Q @ n
    q = length(Q - y[..., None] * n)
    return smax(q - r, np.abs(y) - h, e)


def hand(P, w, f, n, curl, k=1.0, thumb=0.5, spread=0.0, flip=1):
    """손: w 손목, f 손가락 쪽, n 손바닥 쪽. curl = 네 손가락 굽힘(라디안, 마디마다), flip = 엄지 쪽"""
    f = unit(f)
    n = unit(np.array(n, float) - f * (np.array(n, float) @ f))
    s = np.cross(f, n) * flip
    Q = (P - np.array(w, float)) / k
    L = np.stack([Q @ s, Q @ f, Q @ n], -1)
    d = smin(box(L, (0.0, 0.05, 0.0), (0.04, 0.045, 0.014), 0.013), ellipsoid(L, (0.026, 0.035, 0.012), (0.017, 0.03, 0.014)), 0.012)
    d = smin(d, cone(L, (0, -0.05, 0), (0, 0.02, 0), 0.03, 0.03, 1, 0.75), 0.02)
    for i, (x, l) in enumerate(((0.030, 0.92), (0.0105, 1.0), (-0.0095, 0.95), (-0.028, 0.76))):
        a, p, sp = 0.12, A(x, 0.092, 0), spread * (1.5 - i) * 0.5
        for j, g in enumerate((0.043, 0.027, 0.022)):
            a += curl[i] if j else curl[i] * 0.8
            q = p + A(np.sin(sp), np.cos(a) * np.cos(sp), np.sin(a)) * g * l
            r = (0.0098, 0.0088, 0.0076)[j]
            d = smin(d, cone(L, p, q, r + 0.0008, r), 0.004)
            p = q
    t0, t1 = A(0.03, 0.022, 0.006), A(0.03 + 0.036 * np.cos(thumb), 0.052, 0.006 + 0.036 * np.sin(thumb))
    d = smin(d, cone(L, t0, t1, 0.0145, 0.0115), 0.008)
    d = smin(d, cone(L, t1, t1 + A(0.012 * np.cos(thumb), 0.03, 0.02 * np.sin(thumb)), 0.011, 0.0085), 0.004)
    return d * k


# ── 얼굴: CC0 바탕 머리를 나이 든 남자로 빚어 제자리에
def head(mix, chin, tilt=0.0, turn=0.0):
    """→ (자리, 면, 법선). chin = 턱 끝 자리"""
    from mhbase import Base, tri

    B = Base()
    V = B.shape(mix)
    e = (B.joint(V, "l-eye") + B.joint(V, "r-eye")) / 2
    c = {}
    keep = []
    for f in B.groups["body"]:
        q = B.quads[f]
        m = V[q].mean(0) - e
        if m[1] > -0.2 and np.hypot(m[0], m[2] + 0.07) < 0.135:
            keep.append(q)
    for g in ("helper-l-eye", "helper-r-eye"):
        keep += [B.quads[f] for f in B.groups[g]]
    T = tri(keep)
    u, inv = np.unique(T, return_inverse=True)
    P, T = V[u] - e, inv.reshape(-1, 3)
    front = P[(np.abs(P[:, 0]) < 0.01) & (P[:, 2] > -0.05)]
    ch = front[(front[:, 1] < -0.06) & (front[:, 1] > -0.16)]
    y0 = ch[np.argmax(ch[:, 2] - 0.35 * ch[:, 1])]  # 턱 끝
    P = P - y0
    for ax, a in ((0, tilt), (1, turn)):
        i, j = (1, 2) if ax == 0 else (2, 0)
        q = P.copy()
        P[:, i], P[:, j] = q[:, i] * np.cos(a) - q[:, j] * np.sin(a), q[:, i] * np.sin(a) + q[:, j] * np.cos(a)
    P = P + np.array(chin)
    P, T = decimate(P, T, 4200)
    N = np.zeros_like(P)
    a, b, c_ = P[T[:, 0]], P[T[:, 1]], P[T[:, 2]]
    n = np.cross(b - a, c_ - a)
    for k in range(3):
        np.add.at(N, T[:, k], n)
    return P, T, N / np.maximum(length(N)[:, None], 1e-12)


def carve(f, lo, hi, h, tris, shade=None, uv=None, e=None):
    """SDF → 조각 (자리·법선·그늘·uv)"""
    v, t = nets(f, lo, hi, h)
    v, t = decimate(v, t, tris)
    N = grad(f, v, e or h * 0.6)
    a, b, c = v[t[:, 0]], v[t[:, 1]], v[t[:, 2]]
    fn = np.cross(b - a, c - a)
    ok = length(fn) > 1e-10
    t, fn = t[ok], fn[ok]
    if ((fn * N[t].mean(1)).sum(-1) < 0).mean() > 0.5:
        t = t[:, ::-1]
    s = shade or f
    ao = occl(s, v, N, (0.012, 0.03, 0.07, 0.15), 1.1)
    return dict(p=v, n=N, i=t, c=ao, uv=uv(v) if uv else np.zeros((len(v), 2)))


def wrap(P, T, N, s):
    return dict(p=P, n=N, i=T, c=occl(s, P, N, (0.012, 0.03, 0.07, 0.15), 0.9), uv=np.zeros((len(P), 2)))


# ── 판·관으로 잇는 조각 (기단·의기)
class Faces:
    def __init__(self):
        self.p, self.n, self.u, self.i, self.c = [], [], [], [], []

    def poly(self, pts, c=1.0, o=(0, 0)):
        pts = np.array(pts, float)
        n = np.cross(pts[1] - pts[0], pts[2] - pts[0])
        n /= np.linalg.norm(n)
        t = np.cross([0, 1, 0], n)
        t = A(1, 0, 0) if np.linalg.norm(t) < 0.1 else t / np.linalg.norm(t)
        b = np.cross(n, t)
        k = len(self.p)
        for q in pts:
            self.p.append(q)
            self.n.append(n)
            self.u.append([q @ t + o[0], q @ b + o[1]])
            self.c.append(c)
        self.i += [[k, k + j, k + j + 1] for j in range(1, len(pts) - 1)]

    def frustum(self, B, T, y0, y1, c0=0.8, c1=1.0, top=True):
        """아래 B·위 T 다각형 (같은 점 수, 위에서 볼 때 시계 반대 = +y 법선)"""
        n = len(B)
        for i in range(n):
            j = (i + 1) % n
            q = [(B[j][0], y0, B[j][1]), (B[i][0], y0, B[i][1]), (T[i][0], y1, T[i][1]), (T[j][0], y1, T[j][1])]
            r = [q[0]]
            for a in q[1:]:
                if np.linalg.norm(np.subtract(a, r[-1])) > 1e-6:
                    r.append(a)
            if np.linalg.norm(np.subtract(r[0], r[-1])) < 1e-6:
                r.pop()
            k = len(self.p)
            self.poly(r)
            for m in range(k, len(self.p)):
                self.c[m] = c0 if self.p[m][1] < y0 + 1e-6 else c1
        if top:
            self.poly([(x, y1, z) for x, z in T][::-1])

    def boxy(self, x0, x1, y0, y1, z0, z1, **k):
        R = [(x0, z0), (x1, z0), (x1, z1), (x0, z1)][::-1]
        self.frustum(R[::-1], R[::-1], y0, y1, **k)

    def tube(self, pts, r, closed=False, m=8, c=1.0):
        pts = np.array(pts, float)
        n = len(pts)
        k = len(self.p)
        for i in range(n):
            d = unit(pts[(i + 1) % n if closed else min(n - 1, i + 1)] - pts[(i - 1) % n if closed else max(0, i - 1)])
            a = np.cross(d, [0, 1, 0]) if abs(d[1]) < 0.9 else np.cross(d, [1, 0, 0])
            a /= np.linalg.norm(a)
            b = np.cross(d, a)
            rr = r[i] if isinstance(r, (list, tuple, np.ndarray)) else r
            for j in range(m):
                q = 2 * np.pi * j / m
                v = a * np.cos(q) + b * np.sin(q)
                self.p.append(pts[i] + v * rr)
                self.n.append(v)
                self.u.append([i / n, j / m])
                self.c.append(c)
        for i in range(n if closed else n - 1):
            for j in range(m):
                a, b = k + i * m + j, k + ((i + 1) % n) * m + j
                a2, b2 = k + i * m + (j + 1) % m, k + ((i + 1) % n) * m + (j + 1) % m
                self.i += [[a, b, a2], [a2, b, b2]]
        if not closed:
            for i, s in ((0, -1), (n - 1, 1)):
                d = unit(pts[1] - pts[0]) if i == 0 else unit(pts[-1] - pts[-2])
                k2 = len(self.p)
                for j in range(m):
                    self.p.append(self.p[k + i * m + j])
                    self.n.append(d * s)
                    self.u.append([0, 0])
                    self.c.append(c)
                self.i += [[k2, k2 + j, k2 + j + 1][:: 1 if s > 0 else -1] for j in range(1, m - 1)]

    def out(self):
        p, n, i = np.array(self.p, float), np.array(self.n, float), np.array(self.i, int)
        fn = np.cross(p[i[:, 1]] - p[i[:, 0]], p[i[:, 2]] - p[i[:, 0]])
        flip = (fn * n[i].mean(1)).sum(-1) < 0
        i[flip] = i[flip][:, ::-1]
        ok = length(fn) > 1e-9
        return dict(p=p, n=n, i=i[ok], c=np.array(self.c, float), uv=np.array(self.u, float))


def glb(name, parts):
    """parts: {재질 이름: [조각, …]} → 노드 하나짜리 glb (자리 float32, 법선·색 8비트)"""
    bufs, views, acc, prims, mats = [], [], [], [], []
    off = 0

    def add(a, target, ct, ty, norm=False, mm=False):
        nonlocal off
        b = a.tobytes()
        b += b"\0" * (-len(b) % 4)
        views.append({"buffer": 0, "byteOffset": off, "byteLength": len(b), "target": target, **({"byteStride": a.shape[1] * a.itemsize} if a.ndim > 1 and target == 34962 else {})})
        off += len(b)
        bufs.append(b)
        x = {"bufferView": len(views) - 1, "componentType": ct, "count": len(a), "type": ty}
        if norm:
            x["normalized"] = True
        if mm:
            x["min"], x["max"] = a.min(0).tolist(), a.max(0).tolist()
        acc.append(x)
        return len(acc) - 1

    tot = 0
    for m, L in parts.items():
        k, P, N, C, U, I = 0, [], [], [], [], []
        for q in L:
            P.append(q["p"]), N.append(q["n"]), C.append(q["c"]), U.append(q["uv"]), I.append(q["i"] + k)
            k += len(q["p"])
        P, N, C, U, I = np.concatenate(P), np.nan_to_num(np.concatenate(N)), np.concatenate(C), np.concatenate(U), np.concatenate(I)
        bad = length(N) < 0.5
        N[bad] = [0, 1, 0]
        n8 = np.zeros((len(N), 4), np.int8)
        n8[:, :3] = np.round(N / length(N)[:, None] * 127)
        c8 = np.full((len(C), 4), 255, np.uint8)
        c8[:, :3] = np.clip(np.round(C * 255), 0, 255)[:, None]
        a = {"POSITION": add(P.astype("<f4"), 34962, 5126, "VEC3", mm=True), "NORMAL": add(n8, 34962, 5120, "VEC3", True), "COLOR_0": add(c8, 34962, 5121, "VEC4", True), "TEXCOORD_0": add(U.astype("<f4"), 34962, 5126, "VEC2")}
        ix = add(I.astype("<u2" if k < 65536 else "<u4").reshape(-1), 34963, 5123 if k < 65536 else 5125, "SCALAR")
        mats.append({"name": m})
        prims.append({"attributes": a, "indices": ix, "material": len(mats) - 1})
        tot += len(I)
        print(m, len(P), len(I), P.min(0).round(2), P.max(0).round(2))
    # 재질마다 메시 하나 (한 메시에 묶으면 로더가 이름을 나눠 붙임)
    j = {"asset": {"version": "2.0"}, "scene": 0, "scenes": [{"nodes": [0]}], "nodes": [{"name": name, "children": list(range(1, len(prims) + 1))}] + [{"mesh": i} for i in range(len(prims))],
         "meshes": [{"primitives": [p]} for p in prims], "materials": mats, "accessors": acc, "bufferViews": views, "buffers": [{"byteLength": off}]}
    h = json.dumps(j, separators=(",", ":")).encode()
    h += b" " * (-len(h) % 4)
    b = b"".join(bufs)
    f = os.path.join(OUT, name + ".glb")
    with open(f, "wb") as o:
        o.write(struct.pack("<4sII", b"glTF", 2, 28 + len(h) + len(b)) + struct.pack("<I4s", len(h), b"JSON") + h + struct.pack("<I4s", len(b), b"BIN\0") + b)
    print(name, tot, "tris", os.path.getsize(f))


def grow(q, k, at):
    q = dict(q)
    q["p"] = q["p"] * k + np.array(at)
    return q


OLD = "macrodetails/asian-male-old"
YOUNG = "macrodetails/asian-male-young"


# ═════════ 세종대왕 (2009, 좌상 6.2m)
def sejong():
    HIP, CH = 0.6, A(0, 1.165, 0.075)
    mix = {YOUNG: 0.6, OLD: 0.4, "head/head-round": 0.5, "cheek/l-cheek-volume-incr": 0.5, "cheek/r-cheek-volume-incr": 0.5, "expression/units/asian/mouth-corner-puller": 0.45, "eyes/l-eye-scale-decr": 0.15, "eyes/r-eye-scale-decr": 0.15}
    S1, E1, W1 = A(-0.2, 1.045, -0.05), A(-0.43, 0.87, 0.07), A(-0.52, 1.05, 0.2)
    S2, E2, W2 = A(0.2, 1.045, -0.05), A(0.37, 0.8, 0.02), A(0.27, 0.81, 0.27)

    def torso(P):
        d = cone(P, (0, 0.64, -0.08), (0, 1.0, -0.055), 0.17, 0.175, 1.15, 0.95)
        d = smin(d, ellipsoid(P, (0, 0.76, 0.0), (0.205, 0.17, 0.165)), 0.08)
        d = smin(d, cone(P, S1 + [0.03, 0.0, 0], S2 - [0.03, 0.0, 0], 0.088, 0.088), 0.07)
        d = smin(d, cone(P, (0, 1.05, -0.04), (0, 1.17, -0.005), 0.085, 0.06), 0.045)
        return d

    def legs(P):
        X = np.abs(P[..., 0])
        Q = np.stack([X, P[..., 1], P[..., 2]], -1)
        d = cone(Q, (0.1, 0.62, -0.05), (0.175, 0.635, 0.36), 0.115, 0.098)
        d = smin(d, cone(Q, (0.175, 0.62, 0.35), (0.205, 0.22, 0.40), 0.1, 0.125), 0.09)
        # 두 무릎 사이로 늘어진 자락
        d = smin(d, box(P, (0, 0.43, 0.31), (0.2, 0.225, 0.09), 0.07), 0.12)
        d = smin(d, box(P, (0, 0.24, 0.36), (0.265, 0.075, 0.13), 0.06), 0.1)
        return d

    def sleeve(P, S, E, W, drop, r=0.105):
        d = smin(cone(P, S, E, 0.092, r), cone(P, E, W, r, r * 1.06), 0.05)
        # 넓은 소매 끝이 아래로 늘어짐
        d = smin(d, cone(P, E * 0.45 + W * 0.55 - [0, drop * 0.35, 0], W - [0, drop, 0], r * 0.72, r * 0.8, 0.8, 0.8), 0.07)
        return d

    def cloth(P):
        x, y, z = P[..., 0], P[..., 1], P[..., 2]
        t = torso(P)
        l = legs(P)
        # 무릎에서 바닥으로 곧게 떨어지는 주름, 두 무릎 사이의 처진 주름
        low = sm(0.62, 0.3, y) * sm(0.05, 0.25, z)
        fold = crease(x * 46 + 1.2 * np.sin(x * 9) + 2.2 * (0.6 - y) * np.sign(x)) * (0.009 + 0.019 * sm(0.55, 0.2, y)) * low
        sag = crease((y - 1.6 * x * x) * 60) * 0.011 * sm(0.17, 0.05, np.abs(x)) * sm(0.36, 0.5, y) * sm(0.66, 0.6, y) * sm(0.15, 0.3, z)
        lap = crease(z * 34 + 3 * np.abs(x) * 6) * 0.006 * sm(0.62, 0.68, y) * sm(0.0, 0.15, z) * sm(0.26, 0.08, np.abs(x))
        l = l - fold - sag - lap
        d = smin(t - crease(y * 42 + 9 * np.abs(x)) * 0.0045 * sm(0.86, 0.74, y) * sm(-0.02, 0.06, z), l, 0.045)
        a = smin(sleeve(P, S1, E1, W1, 0.14), 1e3, 0)
        a = a - crease((P - E1) @ unit(W1 - S1) * 62 + 14 * y) * 0.012 * sm(0.3, 0.1, length(P - E1)) - noise(P, 26, 2) * 0.004
        b = sleeve(P, S2, E2, W2, 0.2, 0.108)
        b = b - crease((P - E2) @ unit(W2 - S2) * 58 - 16 * y) * 0.013 * sm(0.3, 0.1, length(P - E2)) - noise(P, 24, 5) * 0.004
        # 소매 속을 파냄
        for E, W, dr in ((E1, W1, 0.1), (E2, W2, 0.12)):
            u = unit(W - E)
            hole = cone(P, W - u * 0.05 - [0, dr * 0.4, 0], W + u * 0.16 - [0, dr * 0.6, 0], 0.072, 0.1)
            if E is E1:
                a = smax(smax(a, (P - W) @ u - 0.045, 0.01), -hole, 0.012)
            else:
                b = smax(smax(b, (P - W) @ u - 0.05, 0.01), -hole, 0.012)
        d = smin(smin(d, a, 0.03), b, 0.03)
        # 깃, 허리띠, 가슴의 둥근 보(용 무늬 자리)
        col = np.abs(cone(P, (0, 1.05, -0.035), (0, 1.15, -0.008), 0.099, 0.074)) - 0.007
        d = smin(d, smax(col, np.abs(y - 1.1 + 0.35 * (z - 0.02)) - 0.02, 0.006), 0.008)
        belt = smax(torso(P) - 0.017, np.abs(y - 0.8 + 0.1 * z) - 0.018, 0.005)
        d = smin(d, belt, 0.004)
        q = np.hypot(x, (y - 0.945) * 1.05)
        rel = sm(0.112, 0.104, q) * (0.006 + 0.006 * np.sin(np.arctan2(y - 0.945, x) * 5 + q * 90) * sm(0.01, 0.04, q)) + 0.006 * sm(0.007, 0.0, np.abs(q - 0.106))
        return d - rel * sm(0.0, 0.05, z)

    def skin(P):
        d = hand(P, W1 + unit(W1 - E1) * 0.0 + A(-0.005, 0.03, 0.02), (-0.34, 0.86, 0.3), (0.62, 0.15, 0.75), (0.1, 0.14, 0.22, 0.32), 1.16, 0.2, 0.22, -1)
        d = np.minimum(d, cone(P, E1, W1 + A(-0.005, 0.03, 0.02), 0.04, 0.034))
        d = np.minimum(d, hand(P, W2 + A(-0.01, 0.0, 0.0), (-0.45, 0.1, 0.85), (0, 1, 0.1), (0.35, 0.35, 0.4, 0.45), 1.12, 0.5, 0.1, 1))
        return np.minimum(d, cone(P, E2, W2, 0.04, 0.034))

    def book(P):
        c, d = A(0.235, 0.895, 0.37), None
        for s in (-1, 1):
            X = unit((s * 0.96, 0.2, 0.0))
            Y = unit(np.cross(unit((0.0, -0.45, 0.9)), X) * -s)
            q = ob(P, c + X * 0.092 + A(0, 0.004, 0), (0.092, 0.125, 0.012), X, (0, 0.42, -0.9), 0.004)
            q = q - 0.0025 * np.sin(P[..., 1] * 0 + ((P - c) @ X) * 28)
            d = q if d is None else np.minimum(d, q)
        return d

    def hat(P):
        # 익선관: 이마를 두른 둥근 앞턱 + 높은 뒤턱 + 뒤에 솟은 두 뿔
        d = smax(ellipsoid(P, (0, 1.36, -0.022), (0.098, 0.115, 0.122)), 1.335 - P[..., 1] + 0.1 * (P[..., 2] - 0.05), 0.006)
        d = smin(d, smax(ellipsoid(P, (0, 1.42, -0.045), (0.079, 0.105, 0.085)), 1.35 - P[..., 1], 0.01), 0.012)
        Q = np.stack([np.abs(P[..., 0]), P[..., 1], P[..., 2]], -1)
        d = smin(d, ellipsoid(Q, (0.036, 1.525, -0.1), (0.027, 0.062, 0.009)), 0.01)
        return d - 0.004 * sm(0.007, 0.0, np.abs(P[..., 1] - 1.352 + 0.1 * (P[..., 2] - 0.05)))

    def beard(P):
        x, y, z = P[..., 0], P[..., 1], P[..., 2]
        c = CH
        d = cone(P, c + [0, 0.012, -0.008], c + [0, -0.085, 0.022], 0.03, 0.006, 1.0, 0.7)
        Q = np.stack([np.abs(x), y, z], -1)
        d = smin(d, cone(Q, c + [0.004, 0.066, 0.018], c + [0.042, 0.034, -0.004], 0.0075, 0.0035), 0.006)
        return d - 0.0022 * np.sin(x * 420 + 5 * np.sin(y * 50))

    def body(P):
        return np.minimum(np.minimum(cloth(P), skin(P)), np.minimum(book(P), np.minimum(hat(P), beard(P))))

    # ── 어좌: 옆판·팔걸이·뒤 기둥, 앞 발판
    def throne(P):
        x, y, z = np.abs(P[..., 0]), P[..., 1], P[..., 2]
        Q = np.stack([x, y, z], -1)
        side = box(Q, (0.465, 0.36, -0.03), (0.055, 0.36, 0.42), 0.01)
        side = smin(side, box(Q, (0.465, 0.745, -0.03), (0.068, 0.028, 0.44), 0.012), 0.004)
        side = smin(side, box(Q, (0.465, 0.44, -0.03), (0.066, 0.016, 0.43), 0.006), 0.004)
        seat = box(P, (0, 0.27, -0.12), (0.42, 0.27, 0.34), 0.01)
        back = smin(box(P, (0, 0.55, -0.44), (0.47, 0.44, 0.035), 0.012), box(P, (0, 1.0, -0.44), (0.3, 0.05, 0.04), 0.02), 0.03)
        foot = box(P, (0, 0.075, 0.33), (0.42, 0.075, 0.21), 0.008)
        d = np.minimum(np.minimum(side, seat), np.minimum(back, foot))
        # 옆판·발판의 네모 테 안을 한 단 낮춤
        fx = np.abs(((P[..., 0] + 0.42) % 0.21) - 0.105)
        d = np.maximum(d, -box(np.stack([fx, y, z], -1), (0, 0.075, 0.55), (0.078, 0.05, 0.022), 0.0))
        pz = np.abs(((z + 0.45) % 0.28) - 0.14)
        for yc, hh in ((0.215, 0.17), (0.6, 0.11)):
            d = np.maximum(d, -box(np.stack([x, y, pz], -1), (0.53, yc, 0), (0.02, hh, 0.112), 0.0))
        d = np.maximum(d, -box(Q, (0.465, 0.6, 0.4), (0.036, 0.11, 0.02), 0.0))
        d = np.maximum(d, -box(Q, (0.465, 0.215, 0.4), (0.036, 0.17, 0.02), 0.0))
        # 팔걸이 앞뒤 끝의 용머리 (위로 치켜든 덩굴 꼴)
        for z0, sg in ((0.4, 1), (-0.46, -1)):
            h = cone(Q, (0.465, 0.76, z0 - sg * 0.08), (0.485, 0.815, z0 + sg * 0.05), 0.032, 0.036)
            h = smin(h, cone(Q, (0.485, 0.815, z0 + sg * 0.05), (0.5, 0.8, z0 + sg * 0.115), 0.034, 0.02), 0.02)
            h = smin(h, cone(Q, (0.48, 0.84, z0 + sg * 0.02), (0.47, 0.9, z0 - sg * 0.04), 0.012, 0.005), 0.01)
            h = smin(h, cone(Q, (0.5, 0.83, z0 + sg * 0.03), (0.53, 0.875, z0 - sg * 0.02), 0.01, 0.004), 0.01)
            d = smin(d, h - 0.004 * noise(P, 70, 1), 0.012)
        return d

    whole = lambda P: np.minimum(body(P), throne(P))

    def panel(v):
        # 옆판·발판·뒤판: 면을 따라 편 그림 자리 (0.28m = 한 칸)
        N = np.abs(grad(throne, v, 0.01))
        return np.where((N[:, 0] > 0.6)[:, None], np.stack([v[:, 2] + 0.45, v[:, 1] + 0.05], 1), np.stack([v[:, 0] + 0.42, v[:, 1] + 0.05], 1)) / 0.28

    K, Y0 = 6.2 / 1.585, 4.1
    at = (0, Y0, -0.1)
    H = head(mix, CH, tilt=0.05)
    B = [carve(cloth, (-0.75, 0.1, -0.35), (0.62, 1.22, 0.62), 0.0085, 17000, whole)]
    B.append(carve(skin, (-0.72, 0.7, 0.0), (0.45, 1.36, 0.5), 0.0055, 3800, whole))
    B.append(carve(book, (0.0, 0.7, 0.15), (0.5, 1.1, 0.6), 0.006, 1400, whole))
    B.append(carve(hat, (-0.14, 1.27, -0.2), (0.14, 1.62, 0.14), 0.005, 2200, whole))
    B.append(carve(beard, (-0.08, 1.03, 0.0), (0.08, 1.27, 0.16), 0.0035, 1000, whole))
    B.append(wrap(*H, lambda P: np.minimum(cloth(P), hat(P))))
    T = [carve(throne, (-0.6, -0.02, -0.65), (0.6, 1.08, 0.6), 0.0085, 9000, whole, panel)]

    # ── 기단: 아래는 모서리마다 세모로 접힌 비스듬한 덩어리, 위는 곧은 한 단
    g = Faces()
    b, t, c = 5.75, 3.85, 1.7
    Bo = [(-b + c, b), (b - c, b), (b, b - c), (b, -b + c), (b - c, -b), (-b + c, -b), (-b, -b + c), (-b, b - c)]
    To = [(-t, t), (t, t), (t, t), (t, -t), (t, -t), (-t, -t), (-t, -t), (-t, t)]
    g.frustum(Bo[::-1], To[::-1], 0.0, 3.05, 0.78, 1.0, top=False)
    g.poly([(-t, 3.05, t), (t, 3.05, t), (t, 3.05, -t), (-t, 3.05, -t)])
    u = 3.25
    d = Faces()
    d.frustum([(-u, u), (u, u), (u, -u), (-u, -u)][::-1], [(-u + 0.05, u - 0.05), (u - 0.05, u - 0.05), (u - 0.05, -u + 0.05), (-u + 0.05, -u + 0.05)][::-1], 3.05, Y0, 0.74, 1.0)
    # ── 앞의 앙부일구·측우기·혼천의 (어두운 받침돌 위)
    k, m = Faces(), Faces()
    for x, w in ((-3.4, 0.95), (0, 0.8), (3.4, 1.25)):
        k.boxy(x - w, x + w, 0, 0.32, 9.6 - w * 0.8, 9.6 + w * 0.8)
    # 앙부일구: 솥 같은 해시계
    q = [(np.cos(a), np.sin(a)) for a in np.linspace(0, 2 * np.pi, 29)[:-1]]
    pr = [(0.05, 0.62), (0.26, 0.66), (0.44, 0.78), (0.53, 0.98), (0.62, 1.0), (0.62, 1.04), (0.5, 1.04), (0.4, 0.86), (0.2, 0.76), (0.02, 0.74)]
    for (r0, y0), (r1, y1) in zip(pr, pr[1:]):
        for i in range(28):
            a, e = q[i], q[(i + 1) % 28]
            F = [(-3.4 + a[0] * r0, y0, 9.6 + a[1] * r0), (-3.4 + e[0] * r0, y0, 9.6 + e[1] * r0), (-3.4 + e[0] * r1, y1, 9.6 + e[1] * r1), (-3.4 + a[0] * r1, y1, 9.6 + a[1] * r1)]
            m.poly(F, 0.9), m.poly(F[::-1], 0.9)
    for a in (0.8, 2.36, 3.93, 5.5):
        C, S = np.cos(a), np.sin(a)
        m.tube([(-3.4 + C * 0.5, 0.96, 9.6 + S * 0.5), (-3.4 + C * 0.62, 0.7, 9.6 + S * 0.62), (-3.4 + C * 0.48, 0.45, 9.6 + S * 0.48), (-3.4 + C * 0.58, 0.33, 9.6 + S * 0.58)], [0.05, 0.06, 0.05, 0.06], m=6)
    # 측우기: 돌받침 위 원통
    g.boxy(-0.42, 0.42, 0.32, 1.3, 9.2, 10.0)
    ring = [(a[0] * 0.2, 9.6 + a[1] * 0.2) for a in q[::2]]
    m.frustum(ring, ring, 1.3, 1.95)
    # 혼천의: 겹친 고리와 용 네 마리 다리
    c0 = A(3.4, 1.62, 9.6)

    def hoop(n, r, w):
        n = unit(n)
        a = unit(np.cross(n, [0.3, 1, 0.2]))
        e = np.cross(n, a)
        for s in (-0.035, 0.035):
            m.tube([c0 + n * s + (a * np.cos(i / 40 * 2 * np.pi) + e * np.sin(i / 40 * 2 * np.pi)) * r for i in range(40)], w, True, 6)

    hoop((0, 1, 0), 1.0, 0.045), hoop((1, 0, 0), 0.98, 0.04), hoop((0, 0, 1), 0.94, 0.035), hoop((0.5, 0.72, 0.48), 0.86, 0.035), hoop((-0.6, 0.6, 0.5), 0.72, 0.03), hoop((1, 0.3, 0.6), 0.6, 0.028)
    m.tube([c0 + A(0, -0.98, 0), A(3.4, 0.32, 9.6)], 0.07, m=8)
    for a in (0.785, 2.356, 3.927, 5.498):
        C, S = np.cos(a), np.sin(a)
        m.tube([c0 + A(C * r, y, S * r) for r, y in ((0.99, 0.0), (1.1, -0.18), (1.02, -0.45), (0.9, -0.75), (0.98, -1.05), (1.12, -1.28))], [0.07, 0.11, 0.1, 0.09, 0.075, 0.1], m=8)
    glb("sejong-statue", {"GB_sjGold": [grow(q, K, at) for q in B], "GB_sjCarve": [grow(q, K, at) for q in T], "GB_stStone": [g.out()], "GB_stStoneD": [d.out()], "GB_stDark": [k.out()], "GB_sjGoldD": [m.out()]})


# ═════════ 이순신 (1968, 입상 6.5m + 기단 10.5m)
def yi():
    CH = A(0, 1.475, 0.085)
    mix = {YOUNG: 0.35, OLD: 0.65, "head/head-rectangular": 0.4, "cheek/l-cheek-bones-incr": 0.5, "cheek/r-cheek-bones-incr": 0.5}
    S1, E1, W1 = A(-0.215, 1.385, -0.03), A(-0.40, 1.12, 0.0), A(-0.52, 1.13, 0.175)
    S2, E2, W2 = A(0.215, 1.385, -0.03), A(0.505, 1.17, -0.07), A(0.29, 0.98, 0.075)
    TOP, END = A(-0.615, 1.6, 0.235), A(-0.42, 0.07, 0.27)
    ang = lambda P: np.arctan2(P[..., 0], P[..., 2] + 0.02)

    def shell(P, a=0.0):
        """허리 아래 옷자락 (위 0.17 → 아래로 벌어짐)"""
        y = P[..., 1]
        t = np.clip((0.98 - y) / 0.93, 0, 1)
        rx, rz = 0.172 + 0.165 * t ** 1.15 + a, 0.135 + 0.135 * t ** 1.1 + a
        Q = P - np.stack([0.02 * t, y * 0, -0.02 + 0.01 * t], -1)
        q = np.sqrt((Q[..., 0] / rx) ** 2 + (Q[..., 2] / rz) ** 2)
        return (q - 1) * np.minimum(rx, rz) * 0.93

    def robe(P):
        y, th = P[..., 1], ang(P)
        t = sm(0.95, 0.1, y)
        w = crease(th * 13 + 1.4 * np.sin(th * 3 + 1) + 1.6 * np.sin(y * 4 + th * 2)) * (0.004 + 0.024 * t) + crease(th * 5 - 2.4 * y + 0.7) * 0.016 * t
        d = smax(shell(P) - w, np.abs(y - 0.52) - 0.46 - 0.012 * np.sin(th * 13), 0.012)
        d = np.maximum(d, -smax(shell(P, -0.03), y - 0.12, 0.01))
        up = cone(P, (0, 0.96, -0.02), (0, 1.32, -0.02), 0.155, 0.19, 1.12, 0.86)
        d = smin(d, smin(up, cone(P, S1 + [0.03, 0, 0], S2 - [0.03, 0, 0], 0.085, 0.085), 0.06), 0.03)
        # 갑옷 아래로 나온 소매
        for S, E, W, s in ((S1, E1, W1, 1), (S2, E2, W2, 4)):
            a = smin(cone(P, S, E, 0.092, 0.085), cone(P, E, W, 0.085, 0.056), 0.03)
            a = a - crease((P - E) @ unit(W - S) * 75 + 12 * y) * 0.009 * sm(0.24, 0.06, length(P - E)) - noise(P, 30, s) * 0.004
            d = smin(d, a, 0.02)
            u = unit(W - E)
            cuff = smax(cone(P, E, W, 0.09, 0.064), np.abs((P - W) @ u + 0.035) - 0.024, 0.005)
            d = smin(d, cuff, 0.004)
        return d

    def coat(P):
        """비늘 갑옷: 몸통·어깨에서 팔꿈치까지·앞이 갈라져 벌어지는 자락"""
        x, y, th = P[..., 0], P[..., 1], ang(P)
        low = 0.36 + 0.1 * np.abs(np.sin(th * 0.5)) - 0.06 * np.cos(th * 2)
        s = np.abs(shell(P, 0.03) - 0.008 * sm(0.9, 0.4, y) * np.sin(th * 5 + 1)) - 0.012
        s = smax(s, np.abs(y - (0.95 + low) / 2) - (0.95 - low) / 2, 0.008)
        op = 0.05 + 0.62 * sm(0.9, 0.36, y) ** 1.1  # 앞이 벌어진 각
        s = smax(s, (op - np.abs(th - 0.03)) * 0.22, 0.008)
        body = cone(P, (0, 0.97, -0.02), (0, 1.32, -0.02), 0.166, 0.2, 1.12, 0.87)
        body = smin(body, cone(P, S1 + [0.03, 0, 0], S2 - [0.03, 0, 0], 0.096, 0.096), 0.06)
        body = smax(body, y - 1.44, 0.01)
        d = smin(s, body, 0.012)
        for S, E in ((S1, E1), (S2, E2)):
            u = unit(E - S)
            q = (P - S) @ u
            L = np.linalg.norm(E - S)
            a = smax(cone(P, S, S + (E - S) * 1.0, 0.105, 0.112), q - L * 0.86, 0.008)
            d = smin(d, a, 0.02)
        return d

    def trim(P):
        """테두리·허리띠·매듭·앞 늘인 자락·목 드림·어깨 망토"""
        x, y, z, th = P[..., 0], P[..., 1], P[..., 2], ang(P)
        low = 0.36 + 0.1 * np.abs(np.sin(th * 0.5)) - 0.06 * np.cos(th * 2)
        op = 0.05 + 0.62 * sm(0.9, 0.36, y) ** 1.1
        e = np.abs(shell(P, 0.034) - 0.008 * sm(0.9, 0.4, y) * np.sin(th * 5 + 1)) - 0.015
        edge = np.minimum(np.abs((np.abs(th - 0.03) - op) * 0.22), np.abs(y - low) * 0.9) - 0.0115
        inside = np.maximum((op - np.abs(th - 0.03)) * 0.22 - 0.012, low - 0.012 - y)
        d = smax(smax(e, edge, 0.005), np.maximum(inside, y - 0.93), 0.004)
        belt = smax(cone(P, (0, 0.9, -0.02), (0, 1.06, -0.02), 0.19, 0.18, 1.1, 0.86), np.abs(y - 0.985 + 0.06 * np.sin(th * 1.0 + 0.5)) - 0.036, 0.008)
        belt = belt - crease(y * 190 + th * 2) * 0.004
        d = smin(d, belt, 0.006)
        b2 = smax(cone(P, (0, 0.8, -0.02), (0, 0.98, -0.02), 0.212, 0.188, 1.1, 0.86), np.abs(y - 0.905 - 0.04 * np.cos(th * 2)) - 0.012, 0.004)
        d = smin(d, b2, 0.004)
        d = smin(d, ellipsoid(P, (0.03, 0.965, 0.175), (0.05, 0.032, 0.026)) - 0.003 * noise(P, 60), 0.012)
        for x0, x1 in ((-0.14, -0.16), (0.15, 0.18)):  # 허리 아래 둥근 드림
            q = smax(np.abs(shell(P, 0.052)) - 0.009, box(P, (x1, 0.82, 0.15), (0.085, 0.085, 0.3), 0.06), 0.006)
            d = smin(d, q, 0.004)
        # 목 드림에서 어깨까지 덮은 망토
        ax = A(0, 1.3, -0.035)
        r = np.hypot(x * 0.86, z + 0.045)
        prof = 0.105 + 0.2 * sm(1.6, 1.36, y) + 0.02 * sm(1.42, 1.36, y)
        lo = 1.345 + 0.03 * np.cos(th * 2) - 0.035 * sm(0.9, 0.0, np.abs(th))
        cape = smax(np.abs(r - prof) * 0.72 - 0.011, np.maximum(y - 1.665, lo - y), 0.008)
        face = 0.62 + 0.25 * sm(1.6, 1.5, y) - 0.6 * sm(1.47, 1.42, y)
        cape = smax(cape, (face - np.abs(th)) * 0.12 * sm(1.4, 1.46, y) - 0.2 * sm(1.46, 1.4, y), 0.01)
        cape = cape - crease(th * 9 + 1) * 0.004 * sm(1.6, 1.4, y) - 0.005 * sm(0.012, 0.004, np.abs(y - lo - 0.018))
        return smin(d, cape, 0.01)

    def helmet(P):
        x, y, z, th = P[..., 0], P[..., 1], P[..., 2], ang(P)
        c = A(0, 1.655, -0.012)
        d = smax(ellipsoid(P, c, (0.118, 0.152, 0.132)), 1.643 - y - 0.12 * (z - 0.05), 0.006)
        d = d - 0.004 * sm(0.09, 0.03, np.abs(np.sin(th * 2))) * sm(1.8, 1.76, y)
        band = smax(ellipsoid(P, c, (0.126, 0.16, 0.14)), np.abs(y - 1.672 - 0.12 * (z - 0.05)) - 0.016, 0.004)
        d = smin(d, band, 0.004)
        vis = smax(ellipsoid(P, (0, 1.65, 0.105), (0.098, 0.028, 0.075)), 0.05 - z, 0.005)  # 챙
        d = smin(d, vis, 0.008)
        d = smin(d, cone(P, (0, 1.795, -0.012), (0, 1.86, -0.012), 0.026, 0.009), 0.012)
        d = smin(d, sphere(P, (0, 1.873, -0.012), 0.017), 0.004)
        d = smin(d, cone(P, (0, 1.88, -0.012), (0, 1.955, -0.012), 0.007, 0.006), 0.004)
        for s in (-1, 0, 1):  # 삼지창
            d = smin(d, cone(P, (s * 0.02, 1.925, -0.012), (s * 0.034, 1.985, -0.012), 0.008, 0.003), 0.004)
        return d

    def sword(P):
        u = unit(END - TOP)
        g = TOP + u * 0.41
        d = cone(P, g, END, 0.036, 0.031)
        q = (P - TOP) @ u
        h = cone(P, TOP + u * 0.02, g, 0.029, 0.03) - 0.0025 * crease(q * 150)
        d = np.minimum(d, h)
        d = np.minimum(d, disc(P, g, u, 0.066, 0.011))
        d = np.minimum(d, disc(P, TOP + u * 0.012, u, 0.037, 0.016))
        for s in (0.09, 0.62, 1.0):
            d = np.minimum(d, disc(P, g + u * s, u, 0.041, 0.009))
        # 칼집에서 늘어진 끈
        p = [g + u * 0.09 + A(0.035, 0, 0.02), A(-0.44, 0.94, 0.29), A(-0.395, 0.74, 0.3), A(-0.375, 0.52, 0.29), g + u * 0.64 + A(0.03, 0, 0.02)]
        for a, b in zip(p, p[1:]):
            d = np.minimum(d, cone(P, a, b, 0.009, 0.009))
        return d

    def flesh(P):
        u = unit(END - TOP)
        g = TOP + u * 0.41
        # 칼집을 감싸 쥔 오른손
        w = g + u * 0.1 + A(0.045, 0.0, -0.075)
        d = hand(P, w, (-0.55, 0.0, 0.83), (-0.75, -0.1, -0.5), (1.0, 1.05, 1.05, 1.05), 1.2, 1.15, 0, 1)
        d = np.minimum(d, cone(P, E1, w, 0.045, 0.036))
        d = np.minimum(d, hand(P, W2 + A(-0.01, 0.0, 0.0), (-0.75, -0.35, 0.45), (-0.5, 0.2, -0.7), (0.25, 0.3, 0.3, 0.35), 1.12, 0.3, 0.05, -1))
        # 신
        for s, z0, r in ((-0.2, 0.12, -0.35), (0.22, 0.1, 0.5)):
            f = A(np.sin(r), 0, np.cos(r))
            a = A(s, 0.055, z0 - 0.04)
            b = smax(smin(cone(P, a, a + f * 0.19 + [0, -0.012, 0], 0.055, 0.042), sphere(P, a + f * 0.215 + [0, 0.012, 0], 0.03), 0.03), 0.012 - P[..., 1], 0.006)
            d = np.minimum(d, b)
        return d

    def beard(P):
        x, y, z = P[..., 0], P[..., 1], P[..., 2]
        d = cone(P, CH + [0, 0.014, -0.012], CH + [0, -0.12, 0.022], 0.036, 0.007, 1.0, 0.72)
        Q = np.stack([np.abs(x), y, z], -1)
        d = smin(d, cone(Q, CH + [0.004, 0.067, 0.018], CH + [0.05, 0.022, -0.006], 0.009, 0.0035), 0.006)
        return d - 0.0026 * np.sin(x * 400 + 5 * np.sin(y * 45))

    base = lambda P: box(P, (0.02, -0.035, 0.0), (0.49, 0.045, 0.4), 0.01)
    whole = lambda P: np.minimum(np.minimum(np.minimum(robe(P), coat(P)), np.minimum(trim(P), helmet(P))), np.minimum(np.minimum(sword(P), flesh(P)), np.minimum(beard(P), base(P))))

    def scales(v):
        # 비늘 무늬 자리: 몸 둘레(각)·높이, 팔은 팔 둘레·길이. 한 칸 = 비늘 네 줄(0.13m)
        n = len(v)
        U = np.stack([ang(v) * 0.24, v[:, 1]], 1)
        for S, E, s in ((S1, E1, -1), (S2, E2, 1)):
            u = unit(E - S)
            q = (v - S) @ u
            m = (q > 0.06) & (np.abs(v[:, 0]) > 0.24) & (v[:, 1] > 1.02)
            a = unit(np.cross(u, [0, 0, 1]))
            b = np.cross(u, a)
            U[m] = np.stack([np.arctan2((v - S) @ a, (v - S) @ b) * 0.11, -q], 1)[m]
        return U / 0.13

    K, Y0 = 6.5 / 2.07, 10.5
    at = (0, Y0 + 0.08 * K, -0.1)
    H = head(mix, CH, tilt=0.06)
    lo, hi = (-0.72, -0.1, -0.42), (0.66, 1.72, 0.42)
    B = [carve(robe, lo, (0.66, 1.5, 0.42), 0.0085, 14000, whole)]
    B.append(carve(trim, (-0.42, 0.25, -0.42), (0.42, 1.72, 0.42), 0.0065, 10500, whole))
    B.append(carve(helmet, (-0.16, 1.58, -0.18), (0.16, 2.02, 0.22), 0.0045, 2800, whole))
    B.append(carve(sword, (-0.72, 0.0, 0.1), (-0.3, 1.66, 0.36), 0.006, 2000, whole))
    B.append(carve(flesh, (-0.68, -0.01, -0.1), (0.5, 1.4, 0.45), 0.006, 4600, whole))
    B.append(carve(beard, (-0.09, 1.32, 0.0), (0.09, 1.58, 0.17), 0.0035, 1000, whole))
    B.append(carve(base, (-0.52, -0.1, -0.44), (0.56, 0.03, 0.44), 0.012, 300, whole))
    B.append(wrap(*H, lambda P: np.minimum(trim(P), helmet(P))))
    T = [carve(coat, (-0.62, 0.22, -0.42), (0.62, 1.5, 0.42), 0.0085, 11000, whole, scales)]

    # ── 기단: 앞면 아래가 완만하게 휘어 나와 둥근 단(거북선 자리)으로 이어짐
    g = Faces()
    hx, back = 2.0, -2.0
    prof = []  # (y, 앞 z)
    for y in np.linspace(2.75, 5.6, 9):
        t = 1 - (y - 2.75) / 2.85
        prof.append((y, 1.7 + 1.15 * t ** 2.2))
    prof.append((Y0, 1.6))
    for (y0, z0), (y1, z1) in zip(prof, prof[1:]):
        w0, w1 = hx + 0.05 * (1 - y0 / Y0), hx + 0.05 * (1 - y1 / Y0)
        g.poly([(-w0, y0, z0), (w0, y0, z0), (w1, y1, z1), (-w1, y1, z1)])
        for s in (-1, 1):
            g.poly([(s * w0, y0, z0), (s * w0, y0, back), (s * w1, y1, back), (s * w1, y1, z1)][:: 1 if s > 0 else -1])
        g.poly([(w0, y0, back), (-w0, y0, back), (-w1, y1, back), (w1, y1, back)])
    g.poly([(-hx, Y0, 1.6), (hx, Y0, 1.6), (hx, Y0, back), (-hx, Y0, back)])
    R = [(2.1, back - 0.05), (-2.1, back - 0.05)] + [(-2.1 * np.cos(a), 2.3 + 1.7 * np.sin(a)) for a in np.linspace(0, np.pi, 19)]
    g.frustum(R[::-1], R[::-1], 0.35, 2.75, 0.8, 1.0)
    st = [(x * 1.35, (z + 0.2) * 1.3 - 0.2) for x, z in R]
    g.frustum(st[::-1], st[::-1], 0.0, 0.35, 0.8, 1.0)
    # 거북선: 둥근 등딱지·뱃전·용머리·노
    TK = 1.0
    c = A(0, 3.35, 2.75)

    def ship(P):
        Q = P - c
        x, y, z = Q[..., 0], Q[..., 1], Q[..., 2]
        d = smax(ellipsoid(Q, (0, 0.05, 0), (0.56, 0.52, 0.86)), 0.02 - y, 0.02)
        d = d - 0.014 * crease(z * 34) * sm(0.02, 0.1, y) - 0.03 * sm(0.035, 0.0, np.abs(x)) * sm(0.2, 0.4, y)
        hull = smax(ellipsoid(Q, (0, 0.06, 0), (0.6, 0.46, 0.98)), y - 0.06, 0.02)
        hull = smax(hull, -0.3 - y, 0.02)
        d = smin(d, hull, 0.015)
        d = smin(d, box(Q, (0, 0.03, 0), (0.62, 0.035, 0.8), 0.02), 0.01)
        n = cone(Q, (0, 0.12, 0.8), (0, 0.42, 1.0), 0.08, 0.09)
        n = smin(n, cone(Q, (0, 0.42, 0.99), (0, 0.38, 1.2), 0.095, 0.06), 0.04)
        n = smin(n, cone(np.stack([np.abs(x), y, z], -1), (0.04, 0.48, 0.96), (0.08, 0.62, 0.84), 0.022, 0.008), 0.02)
        d = smin(d, n, 0.03)
        oz = np.abs(((z + 0.7) % 0.28) - 0.14)
        o = cone(np.stack([np.abs(x), y, oz], -1), (0.55, 0.0, 0), (0.98, -0.5, 0), 0.02, 0.032)
        return np.minimum(d, np.maximum(o, np.abs(z) - 0.7))

    sh = carve(ship, (-1.1, 2.75, 1.4), (1.1, 4.15, 4.1), 0.02, 4600)
    k = Faces()
    k.boxy(-0.75, 0.75, 2.75, 2.95, 1.95, 3.6)
    glb("yi-statue", {"GB_yiBronze": [grow(q, K, at) for q in B] + [sh], "GB_yiMail": [grow(q, K, at) for q in T], "GB_stStone": [g.out()], "GB_stDark": [k.out()]})


if __name__ == "__main__":
    a = sys.argv[1:] or ["sejong", "yi"]
    for n in a:
        {"sejong": sejong, "yi": yi}[n]()
