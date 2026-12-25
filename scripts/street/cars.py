"""걸어보기 차: 특정 회사 모델이 아닌 지어낸 모양 (SDF). 색 물들임 번호: 1 차체, 0 그대로.
재질 번호(mat): 0 무광 1 도장 2 유리 3 금속 4 앞등 5 뒷등 6 타이어 7 전광판. limb[0] = 1 앞바퀴 2 뒷바퀴(굴러감)"""
import numpy as np
from sdf import *

MATTE, PAINT, GLASS, METAL, HEAD, TAIL, TIRE, LED = range(8)


def sm(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def lathe(prof, seg, cx, cy, cz, colr, mat, flip=1):
    """x축 둘레 회전체 (prof: [(x, r)])"""
    P, T = [], []
    n = len(prof)
    for i in range(seg):
        a = i / seg * 2 * np.pi
        for x, r in prof:
            P.append((cx + x * flip, cy + r * np.cos(a), cz + r * np.sin(a)))
    for i in range(seg):
        j = (i + 1) % seg
        for k in range(n - 1):
            a, b, c, d = i * n + k, j * n + k, j * n + k + 1, i * n + k + 1
            T += [(a, b, c), (a, c, d)] if flip > 0 else [(a, c, b), (a, d, c)]
    return np.array(P), np.array(T), colr, mat


def flat_normals(P, T):
    """면이 꺾인 곳은 나누고 부드러운 곳은 잇는 법선 (30°)"""
    fn = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])
    ar = np.linalg.norm(fn, axis=1, keepdims=True)
    fn = fn / np.maximum(ar, 1e-12)
    key = np.round(P / 1e-4).astype(np.int64)
    d = {}
    for f, t in enumerate(T):
        for v in t:
            d.setdefault(tuple(key[v]), []).append(f)
    V, N, I = [], [], []
    seen = {}
    for f, t in enumerate(T):
        row = []
        for v in t:
            fs = d[tuple(key[v])]
            g = [q for q in fs if fn[q] @ fn[f] > 0.82]
            n = (fn[g] * ar[g]).sum(0)
            n = n / max(np.linalg.norm(n), 1e-12)
            k = (tuple(key[v]), tuple(np.round(n * 50).astype(int)))
            if k not in seen:
                seen[k] = len(V)
                V.append(P[v])
                N.append(n)
            row.append(seen[k])
        I.append(row)
    return np.array(V), np.array(N), np.array(I)


def cube(c, s, colr, mat, taper=None):
    c, s = np.array(c, float), np.array(s, float) / 2
    P = np.array([(x, y, z) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)], float)
    if taper:
        top = P[:, 1] > 0
        P[top, 0] *= taper[0]
        P[top, 2] *= taper[1]
    P = c + P * s
    T = [(0, 1, 3), (0, 3, 2), (4, 6, 7), (4, 7, 5), (0, 4, 5), (0, 5, 1), (2, 3, 7), (2, 7, 6), (0, 2, 6), (0, 6, 4), (1, 5, 7), (1, 7, 3)]
    return P, np.array(T), colr, mat


SPEC = {
    "sedan": dict(
        prof=[(2.3, 0.24), (2.43, 0.36), (2.45, 0.6), (2.3, 0.76), (1.05, 0.97), (0.3, 1.385), (-0.3, 1.45), (-0.95, 1.40), (-1.78, 1.09), (-2.36, 1.02), (-2.45, 0.82), (-2.43, 0.45), (-2.28, 0.24)],
        w=0.925, belt=0.93, tum=0.4, wheels=(1.44, -1.42), r=0.338, L=(-2.5, 2.5), top=1.5,
        side=[(0.86, 0.985), (0.24, 1.335), (-0.92, 1.335), (-1.5, 1.09), (-1.36, 0.985)], bp=[-0.30, -1.16],
        ws=(0.34, 1.0, 0.985), rs=(-1.72, -0.98, 1.08), head=(0.61, 0.73, 2.02, 0.44), tail=(0.80, 0.93, -2.24, 0.34), grille=(0.38, 0.6, 0.46), doors=[0.98, -0.30, -1.22]),
    "suv": dict(
        prof=[(2.12, 0.28), (2.24, 0.42), (2.26, 0.78), (2.12, 0.93), (1.12, 1.07), (0.45, 1.56), (-0.2, 1.655), (-1.55, 1.61), (-2.06, 1.18), (-2.2, 1.0), (-2.24, 0.6), (-2.1, 0.28)],
        w=0.925, belt=1.03, tum=0.32, wheels=(1.36, -1.32), r=0.362, L=(-2.3, 2.32), top=1.72,
        side=[(0.96, 1.085), (0.38, 1.50), (-1.4, 1.50), (-1.74, 1.24), (-1.66, 1.085)], bp=[-0.28, -1.12],
        ws=(0.5, 1.07, 1.09), rs=(-2.02, -1.62, 1.2), head=(0.78, 0.88, 1.9, 0.5), tail=(0.86, 1.04, -2.02, 0.42), grille=(0.5, 0.78, 0.52), doors=[1.02, -0.28, -1.16]),
    "kei": dict(
        prof=[(1.7, 0.24), (1.79, 0.4), (1.78, 0.78), (1.66, 0.92), (1.28, 1.02), (0.78, 1.58), (0.2, 1.68), (-1.52, 1.66), (-1.74, 1.5), (-1.79, 0.9), (-1.78, 0.45), (-1.7, 0.24)],
        w=0.80, belt=1.0, tum=0.16, wheels=(1.24, -1.24), r=0.29, L=(-1.84, 1.84), top=1.72,
        side=[(1.1, 1.03), (0.7, 1.53), (-1.55, 1.53), (-1.6, 1.03)], bp=[0.05, -0.98],
        ws=(0.82, 1.25, 1.05), rs=(-1.85, -1.6, 1.08), head=(0.66, 0.84, 1.52, 0.44), tail=(0.66, 0.98, -1.62, 0.6), grille=(0.42, 0.56, 0.42), doors=[1.12, 0.05, -1.0]),
}


def car(name, targets):
    s = SPEC[name]
    zf, zr, R = s["wheels"][0], s["wheels"][1], s["r"]

    def half(z, y):
        e = np.clip((np.abs(z) - (s["L"][1] - 1.0)) / 1.0, 0, 1)
        w = s["w"] * (1 - 0.13 * e ** 2.2)
        w = w - np.maximum(0, y - s["belt"]) * s["tum"] - np.maximum(0, y - s["belt"] - 0.42) ** 2 * 1.4
        w = w - 0.05 * sm(0.45, 0.22, y)
        return w + 0.012 * np.exp(-(((y - s["belt"] + 0.1) / 0.07) ** 2)) - 0.012 * np.exp(-(((y - 0.55) / 0.1) ** 2))

    def body(P):
        d2 = polygon2(P[..., 2], P[..., 1], [(z * 0.985, y) for z, y in s["prof"]]) - 0.012
        # 지붕·보닛 가운데가 살짝 볼록
        d2 = d2 + 0.05 * (P[..., 0] / s["w"]) ** 2 * sm(0.6, 0.9, P[..., 1])
        return smax(d2, (np.abs(P[..., 0]) - half(P[..., 2], P[..., 1])) * 0.93, 0.085)

    def arch(P):
        d = np.minimum(np.hypot(P[..., 2] - zf, P[..., 1] - R), np.hypot(P[..., 2] - zr, P[..., 1] - R)) - R * 1.13
        return np.maximum(d, 0.52 - np.abs(P[..., 0]))

    def side(P, g=0.0):
        d = polygon2(P[..., 2], P[..., 1], s["side"]) - g
        for b in s["bp"]:
            d = np.maximum(d, 0.03 - np.abs(P[..., 2] - b))
        return np.maximum(d, 0.45 - np.abs(P[..., 0]))

    def screen(P, a, b, y0, g=0.0):
        z, y, x = P[..., 2], P[..., 1], np.abs(P[..., 0])
        lim = half(z, y) - 0.10
        return np.maximum(np.maximum(np.maximum(a - z, z - b), np.maximum(y0 - y, y - (s["top"] - 0.105))), x - lim) - g

    def glassR(P, g=0.0):
        return np.minimum(side(P, g), np.minimum(screen(P, *s["ws"], g), screen(P, *s["rs"], g)))

    def lampR(P, spec, front):
        y0, y1, z0, x0 = spec
        z, y, x = P[..., 2], P[..., 1], np.abs(P[..., 0])
        dz = z0 - z if front else z - z0
        slope = 0.09 * (x - 0.6)
        return np.maximum(np.maximum(y0 + slope - y, y - y1 - slope), np.maximum(dz, x0 - x))

    def grilR(P):
        y0, y1, x0 = s["grille"]
        return np.maximum(np.maximum(y0 - P[..., 1], P[..., 1] - y1), np.maximum(s["L"][1] - 0.45 - P[..., 2], np.abs(P[..., 0]) - x0 - 0.3 * (y1 - P[..., 1])))

    def cladR(P):
        return np.maximum(P[..., 1] - 0.30, -10)

    regs = [(glassR, 0.02, "#0d1114", GLASS), (lambda P: lampR(P, s["head"], True), 0.012, "#e8edf0", HEAD), (lambda P: lampR(P, s["tail"], False), 0.012, "#a01512", TAIL), (grilR, 0.03, "#141517", MATTE), (cladR, 0.006, "#202124", MATTE)]

    def cutAll(P):
        b = body(P)
        d = np.maximum(b, -arch(P))
        for r, t, *_ in regs:
            d = np.maximum(d, -np.maximum(r(P), -(b + t + 0.035)))
        return d

    lo, hi = (-s["w"] - 0.06, 0.16, s["L"][0] - 0.05), (s["w"] + 0.06, s["top"] + 0.06, s["L"][1] + 0.05)
    raw = [(cutAll, nets(cutAll, lo, hi, 0.0185), "#ffffff", 1, PAINT, 0.62)]
    for r, t, c, m in regs:
        f = lambda P, r=r, t=t: np.maximum(np.maximum(body(P) + t, r(P) - 0.02), -arch(P))
        raw.append((f, nets(f, lo, hi, 0.026), c, 0, m, 0.17 if m == GLASS else 0.045))
    # 속(실내·바퀴집)이 비쳐 보이지 않게 어두운 덩어리
    f = lambda P: body(P) + 0.05
    raw.append((f, nets(f, lo, hi, 0.06), "#0b0b0c", 0, MATTE, 0.06))
    # 가벼운 모형: 창·등을 파내지 않고 매끈한 차체 겉에 얇은 판으로 얹음 — 파낸 턱이 있으면 면을 줄일 때 차체가 무너짐
    shell = lambda P: np.maximum(body(P), -arch(P))
    light = [(shell, nets(shell, lo, hi, 0.0185), "#ffffff", 1, PAINT, 0.5)]
    for r, t, c, m in regs:
        up = 0.012 if m == GLASS else 0.008
        f = lambda P, r=r, up=up: np.maximum(np.maximum(body(P) - up, r(P)), -arch(P))
        v, t2 = nets(f, lo, hi, 0.026)
        t2 = t2[(body(v[t2]) > up - 0.012).all(1)]  # 겉으로 나온 면만
        i, inv = np.unique(t2, return_inverse=True)
        light.append((f, (v[i], inv.reshape(-1, 3)), c, 0, m, 0.17 if m == GLASS else 0.045))
    light.append((raw[-1][0], nets(raw[-1][0], lo, hi, 0.06), "#0b0b0c", 0, MATTE, 0.05))
    whole = lambda P: np.minimum(cutAll(P), P[..., 1])
    lods = []
    for tg in targets:
        parts = []
        for f, (v, t), c, tint, m, w in raw if tg > 3000 else light:
            v2, t2 = decimate(v, t, int(tg * w))
            n = grad(f if m != PAINT else body, v2, 0.012)
            if m == PAINT and tg > 3000:  # 파인 턱은 본래 모양 법선이 아니라 제 모양 법선
                far = np.abs(body(v2)) > 0.008
                n = np.where(far[:, None], grad(cutAll, v2, 0.012), n)
            ao = occl(whole, v2 + n * 0.01, n, (0.06, 0.15, 0.3, 0.5), 0.9)
            parts.append((v2, n, t2, c, tint, m, ao, 0))
        parts += extras(name, s, body, tg)
        lods.append(join(parts))
    return lods


def on_side(body, z, y, sgn):
    """옆면 위 점 (x를 이분법으로)"""
    a, b = np.zeros(len(z)), np.full(len(z), 1.4)
    for _ in range(26):
        m = (a + b) / 2
        d = body(np.stack([m * sgn, y, z], -1))
        a, b = np.where(d < 0, m, a), np.where(d < 0, b, m)
    return np.stack([a * sgn, y, z], -1)


def extras(name, s, body, tg):
    out = []
    zf, zr, R = s["wheels"][0], s["wheels"][1], s["r"]
    hi = tg > 1500
    prim = []
    # 바퀴
    seg = 20 if hi else 10
    for zi, z in ((1, zf), (2, zr)):
        for sg in (-1, 1):
            x = s["w"] - 0.115
            tire = [(-0.1, R * 0.62), (-0.1, R * 0.95), (-0.07, R), (0.07, R), (0.1, R * 0.95), (0.1, R * 0.68), (0.078, R * 0.64)]
            prim.append((*lathe(tire, seg, sg * x, R, z, "#17171a", TIRE, sg), zi))
            prim.append((*lathe([(0.03, R * 0.64), (0.02, 0.0)], seg, sg * x, R, z, "#26282b", METAL, sg), zi))
            if hi:
                for k in range(5):
                    a = k / 5 * 2 * np.pi
                    P, T, c, m = cube((0, 0, 0), (0.03, R * 0.62, 0.06), "#b9bdc1", METAL, (1, 0.72))
                    P = P + [0, R * 0.33, 0]
                    ca, sa = np.cos(a), np.sin(a)
                    P = np.stack([P[:, 0] + sg * (x + 0.055), P[:, 1] * ca - P[:, 2] * sa + R, P[:, 1] * sa + P[:, 2] * ca + z], -1)
                    prim.append((P, T, c, m, zi))
                prim.append((*lathe([(0.075, R * 0.65), (0.085, R * 0.6), (0.06, R * 0.57)], seg, sg * x, R, z, "#b9bdc1", METAL, sg), zi))
            else:
                prim.append((*lathe([(0.055, R * 0.6), (0.06, 0.0)], seg, sg * x, R, z, "#8f9397", METAL, sg), zi))
    if hi:
        # 거울·손잡이·번호판·문 틈
        for sg in (-1, 1):
            z0 = s["side"][0][0] - 0.1
            y0 = s["side"][0][1] + 0.07
            x0 = abs(on_side(body, np.array([z0]), np.array([y0]), 1)[0, 0])
            f = lambda P, sg=sg: smin(ellipsoid(P, (sg * (x0 + 0.13), y0 + 0.02, z0), (0.09, 0.065, 0.055)), cone(P, (sg * (x0 - 0.02), y0 - 0.03, z0), (sg * (x0 + 0.08), y0, z0), 0.02, 0.02), 0.02)
            v, t = nets(f, (sg * (x0 + 0.1) - 0.16, y0 - 0.12, z0 - 0.12), (sg * (x0 + 0.1) + 0.16, y0 + 0.14, z0 + 0.12), 0.016)
            v, t = decimate(v, t, 90)
            out.append((v, grad(f, v), t, "#ffffff", 1, PAINT, np.ones(len(v)), 0))
            for d in s["doors"][:2]:
                zz = np.array([d - 0.24, d - 0.06])
                p = on_side(body, zz, np.full(2, s["belt"] - 0.09), sg)
                prim.append((*cube((p[:, 0].mean() + sg * 0.012, s["belt"] - 0.09, zz.mean()), (0.028, 0.026, 0.19), "#c9cccf", METAL), 0))
            for d in s["doors"]:
                y = np.linspace(0.34, s["belt"] + 0.02, 9)
                z = np.full(9, d) + (0.10 * sm(0.75, 0.34, y) if d == s["doors"][0] else 0.0)
                p = on_side(body, z, y, sg) + [sg * 0.0025, 0, 0]
                a, b = p - [0, 0, 0.0045], p + [0, 0, 0.0045]
                P = np.concatenate([a, b])
                T = []
                for i in range(8):
                    q = [(i, i + 1, i + 10), (i, i + 10, i + 9)]
                    T += q if sg > 0 else [(c, b_, a_) for a_, b_, c in q]
                prim.append((P, np.array(T), "#08080a", MATTE, 0))
        prim.append((*cube((0, 0.46, s["L"][1] - 0.035), (0.52, 0.11, 0.02), "#eef0ee", MATTE), 0))
        prim.append((*cube((0, 0.62 if name != "sedan" else 0.64, s["L"][0] + 0.035), (0.52, 0.11, 0.02), "#eef0ee", MATTE), 0))
    for P, T, c, m, wh in prim:
        v, n, t = flat_normals(np.array(P, float), np.array(T))
        out.append((v, n, t, c, 0, m, np.clip(0.55 + v[:, 1] * 0.6, 0.4, 1) if m in (TIRE,) else np.ones(len(v)), wh))
    return out


def join(parts):
    V, N, C, L, T, base = [], [], [], [], [], 0
    for v, n, t, c, tint, m, ao, wh in parts:
        rgb = np.array([int(c[i : i + 2], 16) / 255 for i in (1, 3, 5)])
        V.append(v)
        N.append(n)
        C.append(np.concatenate([rgb[None] * (0.35 + 0.65 * ao)[:, None], np.full((len(v), 1), tint)], 1))
        L.append(np.stack([np.full(len(v), wh), np.full(len(v), m), ao, np.zeros(len(v))], 1))
        T.append(t + base)
        base += len(v)
    return dict(pos=np.concatenate(V), nor=np.concatenate(N), col=np.concatenate(C), limb=np.concatenate(L), idx=np.concatenate(T))


def boxy(name, targets):
    """버스·1톤 트럭"""
    lods = []
    for tg in targets:
        hi = tg > 1500
        parts, prim = [], []
        if name == "bus":
            W, H, L = 1.24, 3.12, 5.45
            R, wz = 0.48, (3.0, -2.75)
            f0 = lambda P: smax(box(P, (0, 1.76, 0), (W, 1.36, L), 0.16), (np.abs(P[..., 0]) - W + 0.05 * sm(2.2, 3.1, P[..., 1])) * 0.98, 0.03)
            win = lambda P: np.minimum(
                np.maximum(np.maximum(np.maximum(1.42 - P[..., 1], P[..., 1] - 2.55), np.abs(P[..., 2] + 0.25) - 4.75), np.maximum(0.9 - np.abs(P[..., 0]), 0.045 - np.abs(np.mod(P[..., 2] + 0.25 + 0.79, 1.58) - 0.79))),
                np.maximum(np.maximum(1.12 - P[..., 1], P[..., 1] - 2.62), np.maximum(np.abs(P[..., 0]) - 1.1, 5.1 - P[..., 2])))
            door = lambda P: np.maximum(np.maximum(0.42 - P[..., 1], P[..., 1] - 2.5), np.maximum(0.9 + P[..., 0] * -1 * -1 if False else 0.9 - P[..., 0], np.minimum(np.abs(np.abs(P[..., 2] - 4.35) - 0.31) - 0.28, np.abs(np.abs(P[..., 2] - 0.1) - 0.36) - 0.33)))
            led = lambda P: np.maximum(np.maximum(2.68 - P[..., 1], P[..., 1] - 2.95), np.maximum(np.abs(P[..., 0]) - 0.95, 5.1 - P[..., 2]))
            lamp = lambda P: np.maximum(np.maximum(0.72 - P[..., 1], P[..., 1] - 0.9), np.maximum(0.72 - np.abs(P[..., 0]), 5.0 - P[..., 2]))
            tail = lambda P: np.maximum(np.maximum(0.8 - P[..., 1], P[..., 1] - 1.25), np.maximum(0.95 - np.abs(P[..., 0]), P[..., 2] + 5.0))
            rear = lambda P: np.maximum(np.maximum(1.9 - P[..., 1], P[..., 1] - 2.6), np.maximum(np.abs(P[..., 0]) - 0.95, P[..., 2] + 5.1))
            regs = [(win, 0.02, "#0c1013", GLASS), (door, 0.03, "#11161a", GLASS), (rear, 0.02, "#0c1013", GLASS), (led, 0.012, "#e8862a", LED), (lamp, 0.01, "#e8edf0", HEAD), (tail, 0.01, "#a01512", TAIL)]
            lo, hi_ = (-W - 0.1, 0.3, -L - 0.1), (W + 0.1, H + 0.15, L + 0.1)
        else:
            W, H, L = 0.87, 1.92, 2.5
            R, wz = 0.33, (1.72, -1.05)
            f0 = lambda P: np.minimum(
                smax(polygon2(P[..., 2], P[..., 1], [(2.45, 0.42), (2.5, 0.95), (2.36, 1.2), (1.92, 1.86), (1.05, 1.94), (0.98, 0.42)]) - 0.02, (np.abs(P[..., 0]) - W + 0.1 * np.maximum(0, P[..., 1] - 1.1)) * 0.98, 0.07),
                np.minimum(box(P, (0, 0.72, -0.85), (0.84, 0.05, 1.68), 0.01), np.maximum(box(P, (0, 0.93, -0.85), (0.87, 0.18, 1.7), 0.01), -box(P, (0, 1.0, -0.85), (0.835, 0.22, 1.665)))))
            win = lambda P: np.minimum(
                np.maximum(np.maximum(1.2 - P[..., 1], P[..., 1] - 1.76), np.maximum(np.maximum(1.18 - P[..., 2], P[..., 2] - (2.28 - (P[..., 1] - 1.2) * 0.72)), 0.55 - np.abs(P[..., 0]))),
                np.maximum(np.maximum(1.22 - P[..., 1], P[..., 1] - 1.78), np.maximum(np.abs(P[..., 0]) - 0.72, 1.9 - P[..., 2])))
            lamp = lambda P: np.maximum(np.maximum(0.72 - P[..., 1], P[..., 1] - 0.9), np.maximum(0.5 - np.abs(P[..., 0]), 2.2 - P[..., 2]))
            regs = [(win, 0.02, "#0c1013", GLASS), (lamp, 0.012, "#e8edf0", HEAD), (lambda P: np.maximum(np.maximum(0.42 - P[..., 1], P[..., 1] - 0.62), 2.2 - P[..., 2]), 0.01, "#1b1c1e", MATTE)]
            lo, hi_ = (-W - 0.1, 0.35, -2.65), (W + 0.1, H + 0.12, 2.65)
            for sg in (-1, 1):
                prim.append((*cube((sg * 0.62, 0.62, -2.52), (0.3, 0.12, 0.04), "#a01512", TAIL), 0))
            prim.append((*cube((0, 0.52, -0.8), (0.7, 0.16, 3.3), "#1b1c1e", MATTE), 0))
        arch = lambda P: np.maximum(np.minimum(np.hypot(P[..., 2] - wz[0], P[..., 1] - R), np.hypot(P[..., 2] - wz[1], P[..., 1] - R)) - R * 1.15, W * 0.62 - np.abs(P[..., 0]))

        def body(P):
            b = f0(P)
            d = np.maximum(b, -arch(P))
            for r, t, *_ in regs:
                d = np.maximum(d, -np.maximum(r(P), -(b + t + 0.07)))
            return d

        g = 0.042 if name == "bus" else 0.024
        parts0 = [(body, "#ffffff", 1, PAINT, 0.55, g)] + [((lambda P, r=r, t=t: np.maximum(f0(P) + t, r(P) - 0.03)), c, 0, m, 0.12 if m == GLASS else 0.04, g * 1.25) for r, t, c, m in regs]
        whole = lambda P: np.minimum(body(P), P[..., 1])
        for f, c, tint, m, w, gg in parts0:
            v, t = nets(f, lo, hi_, gg)
            if not len(t):
                continue
            v, t = decimate(v, t, int(tg * w))
            n = grad(f, v, 0.014)
            parts.append((v, n, t, c, tint, m, occl(whole, v + n * 0.01, n, (0.08, 0.2, 0.4, 0.7), 0.9), 0))
        if name == "bus":
            f = lambda P: box(P, (0, 1.7, 0), (W - 0.1, 1.3, L - 0.1), 0.1)
            v, t = nets(f, lo, hi_, 0.2)
            parts.append((v, grad(f, v), t, "#0b0c0d", 0, MATTE, np.ones(len(v)), 0))
            prim.append((*cube((0, H + 0.08, -1.5), (1.7, 0.26, 2.6), "#e8eaea", MATTE, (0.94, 0.96)), 0))
        for zi, z in ((1, wz[0]), (2, wz[1])):
            for sg in (-1, 1):
                x = W - 0.16
                prim.append((*lathe([(-0.12, R * 0.6), (-0.12, R * 0.95), (-0.08, R), (0.09, R), (0.12, R * 0.94), (0.12, R * 0.66), (0.08, R * 0.6)], 20 if hi else 10, sg * x, R, z, "#17171a", TIRE, sg), zi))
                prim.append((*lathe([(0.07, R * 0.62), (0.03, R * 0.45), (0.09, R * 0.2), (0.09, 0)], 20 if hi else 10, sg * x, R, z, "#a9adb0", METAL, sg), zi))
        for sg in (-1, 1):
            zz, yy = (5.55, 2.35) if name == "bus" else (2.35, 1.42)
            prim.append((*cube((sg * (W + 0.12), yy, zz), (0.14, 0.34, 0.08), "#1a1b1d", MATTE), 0))
            prim.append((*cube((sg * (W + 0.04), yy + 0.17, zz - 0.06), (0.16, 0.03, 0.03), "#1a1b1d", MATTE), 0))
        prim.append((*cube((0, 0.56, L + 0.02), (0.52, 0.12, 0.02), "#eef0ee", MATTE), 0))
        for P, T, c, m, wh in prim:
            v, n, t = flat_normals(np.array(P, float), np.array(T))
            parts.append((v, n, t, c, 0, m, np.ones(len(v)), wh))
        lods.append(join(parts))
    return lods


def scooter(targets):
    """세워 둔 배달 스쿠터"""
    parts = []
    specs = [
        (lambda P: smin(smin(cone(P, (0, 0.62, -0.62), (0, 0.6, -0.1), 0.13, 0.12, 1, 1), cone(P, (0, 0.36, -0.1), (0, 0.34, 0.3), 0.11, 0.1, 1.2, 1), 0.08), cone(P, (0, 0.4, 0.4), (0, 0.92, 0.34), 0.13, 0.1, 1.1, 0.7), 0.1), "#ffffff", 1, PAINT, 900),
        (lambda P: smin(box(P, (0, 0.78, -0.42), (0.14, 0.045, 0.34), 0.04), box(P, (0, 0.8, -0.18), (0.12, 0.03, 0.14), 0.03), 0.03), "#1a1a1c", 0, MATTE, 160),
        (lambda P: box(P, (0, 1.1, -0.72), (0.22, 0.21, 0.21), 0.03), "#c8362c", 0, MATTE, 140),
        (lambda P: smin(cone(P, (-0.32, 1.02, 0.26), (0.32, 1.02, 0.26), 0.018, 0.018), cone(P, (0, 1.0, 0.3), (0, 0.3, 0.62), 0.03, 0.028), 0.02), "#2a2b2e", 0, METAL, 200),
        (lambda P: ellipsoid(P, (0, 0.93, 0.44), (0.08, 0.06, 0.04)), "#e8edf0", 0, HEAD, 60),
    ]
    for f, c, tint, m, n in specs:
        v, t = nets(f, (-0.45, 0.1, -1.05), (0.45, 1.4, 0.95), 0.022)
        v, t = decimate(v, t, n)
        parts.append((v, grad(f, v), t, c, tint, m, np.ones(len(v)), 0))
    for z in (0.64, -0.62):
        for sg in (-1, 1):
            P, T, c, m = lathe([(0.0, 0.24), (0.045, 0.23), (0.05, 0.17), (0.02, 0.15), (0.02, 0)], 18, 0, 0.24, z, "#19191b", TIRE, sg)
            v, n, t = flat_normals(P, T)
            parts.append((v, n, t, c, 0, m, np.ones(len(v)), 0))
    return [join(parts)]


def build(name):
    if name in SPEC:
        return car(name, [5200, 1500])
    if name == "scooter":
        return scooter([1600])
    return boxy(name, [5600 if name == "bus" else 4200, 1200])


ALL = ["sedan", "suv", "kei", "truck", "bus", "scooter"]
if __name__ == "__main__":
    import sys, time

    t0 = time.time()
    for n in sys.argv[1:] or ALL:
        L = build(n)
        print(n, [(len(l["pos"]), len(l["idx"])) for l in L], round(time.time() - t0, 1))
        np.savez(f"/tmp/c_{n}.npz", **{f"{k}{i}": v for i, l in enumerate(L) for k, v in l.items()})
