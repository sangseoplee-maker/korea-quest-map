"""재래시장 사람(상인·앉아서 먹는 손님) → public/street/market.pack
  python3 scripts/street/market_people.py        (1분 안팎)
people.py의 어른 몸에 앞치마·조끼·토시·고무장갑을 입히고, 일하는 자세·앉은 자세로 미리 굽혀 둠 (걷지 않음).
무게 칸: [가지, 세기…]. 가지 5 = 일하는 손(오르내림), 6 = 고개(천천히 둘러봄), 나머지 0 (kitmat.ts GAIT)."""
import os, sys, time
from multiprocessing import Pool
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import kit, people
from people import sm, HIP, KNEE, ELB, SHO

K = {
    # 이름: (옷, 자세)
    "v_aunt": (dict(top="hoodie", fem=True, hood=False, leg=0.075, cuff=0.8, hair="perm", vest="#7d2f55", apron="#c23238", cuffs="#2f4a7a", glove="#d8485a", shoe="#3a3a40", sole="#1c1c1e"), dict(sh=(0.42, 0.28), el=(0.92, 1.12), inw=(0.30, 0.34), lean=0.12, nod=0.32)),
    "v_uncle": (dict(top="hoodie", hood=False, leg=0.082, cuff=0.85, hair="short", cap="#2c3a52", vest="#3b4148", apron="#23415e", apron_len=0.38, boots="#1d1f22", shoe="#1d1f22", sole="#101012"), dict(sh=(0.30, 0.55), el=(1.05, 0.72), inw=(0.25, 0.2), lean=0.13, nod=0.25)),
    "v_cook": (dict(top="hoodie", fem=True, hood=False, leg=0.07, cuff=0.75, hair="short", kerchief="#e9e4da", apron="#e7c54a", apron_len=0.6, cuffs="#b8323c", shoe="#e8e4dc", sole="#d8d4ca"), dict(sh=(0.52, 0.30), el=(0.72, 1.1), inw=(0.22, 0.32), lean=0.16, nod=0.38)),
    "v_granny": (dict(top="hoodie", fem=True, hood=False, leg=0.088, cuff=0.9, hair="perm", sunhat="#c9a86a", vest="#8a3a4a", cuffs="#5a7a4a", shoe="#6a4a6a", sole="#3a2c3a"), dict(sit=0.30, sh=(0.7, 0.62), el=(0.75, 0.9), inw=(0.12, 0.2), lean=0.34, nod=0.18, open=0.22)),
    "c_sit_f": (dict(top="puffer", fem=True, hem=0.95, leg=0.08, cuff=0.8, hair="long", shoe="#f1efea", sole="#ffffff"), dict(sit=0.47, sh=(0.45, 0.80), el=(1.05, 1.55), inw=(0.22, 0.25), lean=0.20, nod=0.34)),
    "c_sit_m": (dict(top="puffer", leg=0.084, cuff=0.78, hair="short", shoe="#d9d7d2", sole="#f4f3ef"), dict(sit=0.47, sh=(0.42, 0.62), el=(1.1, 1.0), inw=(0.2, 0.25), lean=0.24, nod=0.30, open=0.12)),
    "c_sit_o": (dict(top="hoodie", hood=False, hem=0.95, leg=0.082, cuff=0.8, hair="short", cap="#54483c", vest="#4a4a3e", shoe="#2b2a2c", sole="#1c1a19"), dict(sit=0.47, sh=(0.55, 0.75), el=(0.95, 1.7), inw=(0.2, 0.3), lean=0.22, nod=0.22, open=0.14)),
}


def rx(p, n, o, a):
    c, s = np.cos(a), np.sin(a)
    q = p - o
    f = lambda v: np.stack([v[:, 0], v[:, 1] * c + v[:, 2] * s, v[:, 2] * c - v[:, 1] * s], 1)
    return f(q) + o, f(n)


def ry(p, n, o, a):
    c, s = np.cos(a), np.sin(a)
    q = p - o
    f = lambda v: np.stack([v[:, 0] * c + v[:, 2] * s, v[:, 1], v[:, 2] * c - v[:, 0] * s], 1)
    return f(q) + o, f(n)


def rz(p, n, o, a):
    c, s = np.cos(a), np.sin(a)
    q = p - o
    f = lambda v: np.stack([v[:, 0] * c - v[:, 1] * s, v[:, 1] * c + v[:, 0] * s, v[:, 2]], 1)
    return f(q) + o, f(n)


def pose(l, q, fem):
    P, N, L = l["pos"].copy(), l["nor"].copy(), l["limb"]
    ch, w = np.round(L[:, 0]), L[:, 1:]
    y0 = P[:, 1].copy()
    out = np.zeros_like(L)
    sw = 0.93 if fem else 1
    for i, sd in enumerate((-1, 1)):  # 왼팔(3, -x)·오른팔(4, +x)
        m = ch == 3 + i
        J = np.array([sd, 1, 1])
        p, n = P[m], N[m]
        p, n = rz(p, n, SHO * J * [sw, 1, 1], -w[m, 0] * sd * people.ARM * (w[m, 2] < 0.5))
        p, n = rx(p, n, ELB * J * [sw, 1, 1], w[m, 1] * q["el"][i])
        p, n = rx(p, n, SHO * J * [sw, 1, 1], w[m, 0] * q["sh"][i])
        p, n = ry(p, n, SHO * J * [sw, 1, 1], -w[m, 0] * sd * q["inw"][i])
        P[m], N[m] = p, n
        out[m, 0] = 5
        out[m, 1] = w[m, 1] * (1 if i else 0.35)
    if "sit" in q:  # 앉기: 넓적다리 앞으로, 무릎 아래는 곧게
        for i, sd in enumerate((-1, 1)):
            m = (ch == 1 + i) | ((ch == 0) & (y0 < 0.93) & (P[:, 0] * sd > 0))
            J = np.array([sd, 1, 1])
            up = np.clip(np.where(ch[m] == 0, sm(0.95, 0.80, y0[m]), sm(0.99, 0.78, y0[m])), 0, 1)
            kn = sm(KNEE[1] + 0.07, KNEE[1] - 0.07, y0[m]) * (ch[m] != 0)
            thigh = 1.45 + (0.47 - q["sit"]) * 1.3
            p, n = P[m], N[m]
            p, n = rx(p, n, KNEE * J, -kn * thigh)
            p, n = rx(p, n, HIP * J, up * thigh)
            p, n = ry(p, n, HIP * J, up * sd * q.get("open", 0.05))
            P[m], N[m] = p, n
    # 허리 숙이기 (골반 위)
    up = sm(0.93, 1.12, y0) * np.where((ch == 1) | (ch == 2), 0, 1)
    a = np.where((ch == 3) | (ch == 4), 1, up)
    P, N = rx(P, N, np.array([0, 0.98, 0.0]), -a * q["lean"])
    # 고개
    hd = sm(1.47, 1.55, y0) * (ch == 0)
    c, s = np.cos(q["lean"]), np.sin(q["lean"])
    neck = np.array([0, 0.98 + (1.50 - 0.98) * c, (1.50 - 0.98) * s])
    P, N = rx(P, N, neck, -hd * q["nod"])
    out[hd > 0.01, 0] = 6
    out[hd > 0.01, 1] = hd[hd > 0.01]
    if "sit" in q:
        P[:, 1] += q["sit"] - 0.93 + 0.055
    return dict(l, pos=P, nor=N, limb=out)


def build(name):
    k, q = K[name]
    people.KINDS[name] = dict(k, spread=True)
    return name, [pose(l, q, k.get("fem", False)) for l in people.build(name, [5400, 1400, 400])]


if __name__ == "__main__":
    t0 = time.time()
    with Pool(4) as p:
        R = dict(p.map(build, list(K), chunksize=1))
    kit.pack({"p_" + n: l for n, l in R.items()}, os.path.join(kit.OUT, "market.pack"))
    if len(sys.argv) > 1:
        np.savez(sys.argv[1], **{f"{n}_{k}": v for n, l in R.items() for k, v in l[0].items()})
    print(round(time.time() - t0, 1), "s")
