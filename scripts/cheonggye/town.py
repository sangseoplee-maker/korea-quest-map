"""디오라마 창(청계광장·청계천) 둘레의 건물·길을 public/areas(OpenStreetMap)에서 네모로 오려 src/data/cheonggyeTown.json 으로.
실행: python3 scripts/cheonggye/town.py   (좌표는 창 가운데에서 잰 미터, x 동쪽·z 남쪽)"""
import json, math, os

R = os.path.join(os.path.dirname(__file__), "..", "..")
LAT = 110574.0
src = open(os.path.join(R, "src/lib/areas.ts"), encoding="utf8").read()
import re
def const(n):
    return float(re.search(n + r"\s*=\s*([\d_.]+)", src).group(1).replace("_", ""))
LAT, LON = const("M_PER_DEG_LAT"), const("M_PER_DEG_LON_EQ")
CG = json.load(open(os.path.join(R, "src/data/cheonggye.json")))
O = CG["o"]
AREAS = {a["id"]: a for a in json.load(open(os.path.join(R, "src/data/areas.json")))}


def origin(a):
    s, w, n, e = a["bbox"]
    return (s + n) / 2, (w + e) / 2


def axis_z(g):
    A = CG["axis"]
    d = A[1][0] - A[0][0]
    f = max(0, min(len(A) - 1.001, (g - A[0][0]) / d))
    i = int(f)
    return A[i][1] + (A[i + 1][1] - A[i][1]) * (f - i)


def clip(poly, lim):
    for ax, sg in ((0, 1), (0, -1), (1, 1), (1, -1)):
        H = lim[ax]
        out = []
        for i in range(len(poly)):
            a, b = poly[i], poly[(i + 1) % len(poly)]
            fa, fb = H - sg * a[ax], H - sg * b[ax]
            if fa >= 0:
                out.append(a)
            if (fa >= 0) != (fb >= 0):
                t = fa / (fa - fb)
                out.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
        poly = out
        if not poly:
            return []
    return poly


def seg(a, b, lim):
    t0, t1 = 0.0, 1.0
    for ax in (0, 1):
        d = b[ax] - a[ax]
        for s in (1, -1):
            p, q = s * d, lim[ax] - s * a[ax]
            if abs(p) < 1e-9:
                if q < 0:
                    return None
            elif p > 0:
                t1 = min(t1, q / p)
            else:
                t0 = max(t0, q / p)
    if t0 >= t1:
        return None
    L = lambda t: (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
    return L(t0), L(t1)


def town(area, g, H, W):
    """물길을 따라 ±H, 가로로 ±W 미터"""
    a = AREAS[area]
    la, lo = origin(a)
    k = math.cos(math.radians(O[0]))
    dx = (lo - O[1]) * LON * k - g
    zc = axis_z(g)
    dz = -(la - O[0]) * LAT - zc
    j = json.load(open(os.path.join(R, f"public/areas/{area}.json")))
    P = lambda v: [(v[i] + dx, v[i + 1] + dz) for i in range(0, len(v), 2)]
    b, r = [], []
    for v in j["b"]:
        p = P(v[2:])
        if any(abs(z - (axis_z(x + g) - zc)) < 13 for x, z in p):
            continue  # 물길·다리에 걸친 윤곽
        p = clip(p, (H - 3, W - 2))
        ar = abs(sum(p[i][0] * p[(i + 1) % len(p)][1] - p[(i + 1) % len(p)][0] * p[i][1] for i in range(len(p)))) / 2 if p else 0
        if ar < 30:
            continue
        b.append([v[0], v[1], *[round(c, 1) for q in p for c in q]])
    for v in j["r"]:
        p = P(v[1:])
        for i in range(len(p) - 1):
            s = seg(p[i], p[i + 1], (H, W))
            if s:
                r.append([v[0], *[round(c, 1) for q in s for c in q]])
    print(area, g, H, W, "건물", len(b), "길", len(r), "높이", sorted(x[0] for x in b)[-6:])
    return {"g": g, "z": round(zc, 2), "h": H, "w": W, "b": b, "r": r}


out = {"plaza": town("jongno", -770, 168, 62), "stream": town("dongdaemun", 1553, 126, 62)}
json.dump(out, open(os.path.join(R, "src/data/cheonggyeTown.json"), "w"), separators=(",", ":"))
