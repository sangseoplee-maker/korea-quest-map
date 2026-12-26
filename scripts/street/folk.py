"""걸어보기 행인 묶음: 참고 사진 여섯 사람(여 f1~f3·남 m1~m3)의 머리(folkhead.py)·윗옷·바지(folkbody.py) → public/street/folk.pack + folk-c.webp
  FOLK=<사진 맞춘 값 폴더> MH_DATA=… python3 scripts/street/folk.py          (여섯 명, 1분 안쪽. FOLK_OUT이 있으면 사람마다 셈을 적어 둠)
  python3 scripts/street/folk.py f1 m2                                        (그 사람만 다시 짓고 나머지는 적어 둔 것으로)
그림: 사람마다 1024×1152 한 칸을 세로로 여섯 (rgb는 sRGB, 옅기: 머리 칸 = 머리털 정도, 옷 칸 = 0 그대로·0.12 속 티셔츠·0.25~1 물들일 옷감의 밝기 결).
정점 24바이트: 자리 int16×3 + [칸 번호, 그늘] · 법선 int8×3 + 부위 · 무게 uint8×4 · uv uint16×2 · [사람 번호, 재질, 0, 0]
머리말: {"s": 자리 배율, "v": 정점 수, "g": {"f"|"m"|"hf"|"hm": [LOD마다 [정점 시작, 정점 수, [[부위(0 머리·1 윗옷·2 바지·3 소품 folkwear.py), 사람(0~2, 소품은 0~6), 번호 시작, 번호 수], …]]]}}. 번호는 uint16(LOD 안 기준)."""
import gzip, json, os, pickle, struct, sys, time
from multiprocessing import Pool
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
OUT = os.path.join(HERE, "..", "..", "public", "street")
IDS = ("f1", "f2", "f3", "m1", "m2", "m3")
HW, HH = 624, 512  # 머리 칸
PAD = 8
HEAD = [(1700, 170), (430, 40), (64, 0)]  # LOD마다 (머리, 귀 하나) 삼각형
HAIR = [(26, 11), (13, 6), (6, 3)]


def person(i):
    import folkhead as fh, folkbody as fb, folkface as ff
    from people import sm

    t0 = time.time()
    h = fh.Head(i, fh.STY[i])
    c, hm = h.bake(HW, HH, PAD)
    A = np.zeros((fb.AH, fb.AW, 4))
    A[:HH, :HW, :3], A[:HH, :HW, 3] = c, hm
    ex = fh.extra(h)
    drape = ex is not None and hasattr(ex, "edge")
    A[:HH, HW:, 3] = 1
    if ex:
        A[:HH, HW:, :3] = ex.bake(fb.AW - HW, HH)
    b = fb._bodies.setdefault(i, fb.Body(i)).garment()
    # 손 빛깔: 볼보다 조금 붉고 어둡게
    hand = np.array(fh.STY[i]["skin"]) * [0.86, 0.81, 0.80]
    A[HH:, :, :3], A[HH:, :, 3] = b.atlas(hand)
    lods = []
    for k in range(3):
        parts = {}
        P = []
        n, ears = HEAD[k]
        for V, N, T, uv in h.mesh(n, ears):
            u = uv.copy()
            u[..., 0] = (u[..., 0] * (HW - 2 * PAD) + PAD) / fb.AW
            u[..., 1] = u[..., 1] * HH / fb.AH
            P.append((V, N, T, u, np.ones(len(V)), 3))
        if ex:
            if drape:
                V, N, T, uv, ao = ex.mesh(*HAIR[k])[:5]
            else:
                V, N, T, uv, ao = ex.mesh(*[(12, 12), (7, 7), (4, 4)][k])[:5]
            u = uv.copy()
            u[..., 0] = (HW + np.clip(u[..., 0], 0.003, 0.997) * (fb.AW - HW)) / fb.AW
            u[..., 1] = np.clip(u[..., 1], 0.002, 0.998) * HH / fb.AH
            P.append((V, N, T, u, ao, 4))
        parts["head"] = weld(P)
        g = fb.build(i, k)
        # 목·머리가 옷깃에 드리우는 그늘은 옷 쪽에 이미 있음. 목은 옷깃 안으로 들어가며 어두워짐
        d = parts["head"]
        k_ = np.where(d["cls"] == 3, 0.30 * sm(1.46, 1.40, d["pos"][:, 1]), 0)[:, None]
        d["pos"] = d["pos"] * (1 - k_ * [1, 0, 1]) - [0, 0, 0.012] * k_
        d["ao"] = d["ao"] * np.where(d["cls"] == 3, 0.45 + 0.55 * sm(1.47, 1.555, d["pos"][:, 1]), 1)
        for a, t in (("top", 0), ("bot", 0)):
            parts[a] = g[a]
        lods.append(parts)
    print(i, round(time.time() - t0, 1), [{a: len(p["idx"]) for a, p in l.items()} for l in lods], flush=True)
    return A, lods, ff.marks(h)


def weld(parts):
    """삼각형 모서리마다의 uv를 꼭짓점으로 (이음매만 둘로)"""
    out = {k: [] for k in ("pos", "nor", "uv", "ao", "cls", "idx")}
    o = 0
    for V, N, T, uv, ao, cls in parts:
        key = np.c_[T.ravel(), np.round(uv.reshape(-1, 2) * 8192).astype(int)]
        u, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
        v = u[:, 0]
        out["pos"].append(V[v])
        out["nor"].append(N[v])
        out["uv"].append(uv.reshape(-1, 2)[first])
        out["ao"].append(ao[v])
        out["cls"].append(np.full(len(v), cls))
        out["idx"].append(inv.reshape(-1, 3) + o)
        o += len(v)
    r = {k: np.concatenate(v) for k, v in out.items()}
    r["limb"] = np.zeros((o, 4))
    return r


def srgb8(c):
    c = np.clip(c, 0, 1)
    return np.clip(np.round(np.where(c <= 0.0031308, c * 12.92, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - 0.055) * 255), 0, 255).astype(np.uint8)


VT = [("p", "<i2", 3), ("a", "u1", 2), ("n", "i1", 3), ("b", "u1"), ("l", "u1", 4), ("t", "<u2", 2), ("c", "u1", 4)]


def hanbok(name, sc):
    """robes.pack(people.py로 지은 한복 두 벌)에서 머리·목을 뺀 몸. 재질 5 = 정점 빛깔(uv 자리에 rgb + 물들임 번호), 손은 1"""
    import folkbody as fb

    b = gzip.decompress(open(os.path.join(HERE, "robes.pack"), "rb").read())
    hl = struct.unpack_from("<II", b)[1]
    h = json.loads(b[8 : 8 + hl])
    dt = np.dtype([("p", "<i2", 4), ("n", "i1", 4), ("c", "u1", 4), ("l", "u1", 4)])
    V = np.frombuffer(b, dt, h["v"], 8 + hl)
    I = np.frombuffer(b, "<u2", offset=8 + hl + h["v"] * 20)
    hand = fb.CELL["sw"]
    out = []
    for r in h["m"][name]:
        v, T = V[r[0] : r[0] + r[1]], I[r[2] : r[2] + r[3]].reshape(-1, 3).astype(int)
        y, ti, ch = v["p"][:, 1] * r[4], v["c"][:, 3], v["l"][:, 0]
        top = (ch == 0) & (((ti >= 3) & (y > 1.30)) | (y > 1.56))
        T = T[~top[T].all(1)]
        u, i = np.unique(T, return_inverse=True)
        v, T = v[u], i.reshape(-1, 3)
        o = np.zeros(len(v), dtype=VT)
        o["p"] = np.round(v["p"][:, :3] * r[4] / sc)
        o["a"][:, 0] = 0 if name.endswith("_f") else 3
        o["a"][:, 1] = 235
        o["n"], o["b"], o["l"] = v["n"][:, :3], 1, v["l"]
        skin = v["c"][:, 3] == 4
        c = v["c"].astype(np.uint16)
        o["t"][:, 0] = np.where(skin, round((hand[0] + 14) / fb.AW * 65535), c[:, 0] | (c[:, 1] << 8))
        o["t"][:, 1] = np.where(skin, round((hand[1] + hand[3] / 2) / fb.AH * 65535), c[:, 2] | (c[:, 3] << 8))
        o["c"][:, 1] = np.where(skin, 1, 5)
        out.append((o, T))
    return out


def faces(res):
    """남녀 셋씩 눈·코·입 자리와 살빛을 맞춤 (folkface.py) — 앱이 눈매와 코입을 섞어 새 얼굴을 만들 수 있게"""
    import folkface as ff, folkbody as fb

    for sex in "fm":
        ids = [f"{sex}{k}" for k in (1, 2, 3)]
        new, move, info = ff.align([res[i][0][:HH, :HW] for i in ids], [res[i][2] for i in ids], HW, HH, PAD)
        print(sex, {k: np.round(v).astype(int).tolist() for k, v in info.items()})
        for i, c, mv in zip(ids, new, move):
            A = res[i][0].copy()
            A[:HH, :HW] = c
            lods = []
            for l in res[i][1]:
                h = dict(l["head"])
                on = h["cls"] == 3
                q = h["uv"] * [fb.AW, fb.AH]
                q[on] = mv(q[on])
                h["uv"] = q / [fb.AW, fb.AH]
                lods.append({**l, "head": h})
            res[i] = (A, lods, res[i][2])


# 앞판 칸(384×640)에서 깃 안쪽: 이 안만 물들이지 않음
OPEN = {
    "f3": [(131, 0), (159, 8), (135, 67), (135, 88), (152, 140), (162, 173), (175, 200), (192, 173), (219, 140), (252, 100), (285, 40), (297, 0)],
    "m1": [(100, 0), (107, 50), (111, 66), (127, 87), (142, 95), (160, 99), (200, 97), (233, 83), (255, 66), (267, 53), (276, 38), (278, 0)],
    "m3": [(112, 0), (115, 23), (125, 47), (145, 65), (165, 73), (185, 75), (210, 74), (232, 68), (265, 43), (287, 13), (290, 0)],
}
INNER = 0.12  # 속에 받쳐 입은 티셔츠 (앱이 다른 빛깔로 물들임)


def mend(i, A):
    """옷 그림 손질: 물들일 자리를 옷깃 안쪽만 빼고 빈틈없이(빠진 얼룩은 옆 옷감으로 메움), 속 티셔츠 표시, 짙은 옷의 센 얼룩 누그러뜨림"""
    from PIL import Image, ImageDraw
    from scipy import ndimage as ni
    import folkbody as fb

    A = A.copy()
    cx, cy, w, h = fb.CELL["front"]
    F = A[cy : cy + h, cx : cx + w]
    a, rgb = F[..., 3], F[..., :3]
    if i in OPEN:
        m = Image.new("L", (w, h), 0)
        ImageDraw.Draw(m).polygon(OPEN[i], fill=1)
        op = np.array(m) > 0
        ok = (a > 0.24) & ~op
        if i == "m1":
            ok &= a < 0.985
        ok = ni.binary_erosion(ni.binary_opening(ok, iterations=1), iterations=2)
        miss = ~ok & ~op
        q = ni.distance_transform_edt(~ok, return_distances=False, return_indices=True)
        fa, fc = a[tuple(q)], rgb[tuple(q)]
        fa, fc = ni.gaussian_filter(fa, 2.0), np.stack([ni.gaussian_filter(fc[..., k], 2.0) for k in range(3)], -1)
        a[miss], rgb[miss], a[op] = fa[miss], fc[miss], 0
    else:
        op = a < 0.02
    if i in ("f1", "f3", "m2"):  # 위쪽은 살빛을 빼고
        c = ni.gaussian_filter(rgb, (2, 2, 0))
        tee = ni.median_filter(((c.max(-1) - c.min(-1)) / (c.max(-1) + 1e-4) < 0.42).astype(np.uint8), 7) > 0
        tee[110:] = True
        a[op & tee] = INNER
    p = dict(m1=0.55, m2=0.8, f2=0.75).get(i)
    if p:
        for k in ("front", "back", "sleeve") + (("legs",) if i == "m1" else ()):
            cx, cy, w, h = fb.CELL[k]
            b = A[cy : cy + h, cx : cx + w, 3]
            on = b > 0.24
            b[on] = 0.25 + 0.75 * np.clip(((b[on] - 0.25) / 0.75 * 2.5).clip(0) ** p / 2.5, 0, 1)
    return A


def pack(res):
    from PIL import Image

    faces(res)
    im = []
    for i in IDS:
        A = mend(i, res[i][0])
        a = A[..., 3:].copy()
        im.append(np.concatenate([srgb8(A[..., :3]), np.clip(np.round(a * 255), 0, 255).astype(np.uint8)], -1))
    im = np.concatenate(im)
    f = os.path.join(OUT, "folk-c.webp")
    im[..., 3] = np.round(102 + im[..., 3] * 0.6)  # 0이면 브라우저가 캔버스에 옮길 때 빛깔을 버림 → 0.4~1로
    Image.fromarray(im, "RGBA").save(f, quality=82, method=6, exact=True, alpha_quality=75)
    sc = max(np.abs(p["pos"]).max() for i in IDS for l in res[i][1] for p in l.values()) / 32000
    vb, ib, g, nv, ni_ = [], [], {}, 0, 0
    import folkwear as fw

    for sex in ("f", "m"):
        rows = []
        wear = fw.Wear([res[f"{sex}{j + 1}"][1][0]["head"] for j in range(3)])
        for k in range(3):
            v0, rng, o = nv, [], 0
            acc = wear.build(k)
            print(sex, k, {n: len(p["idx"]) for n, p in zip(fw.NAMES, acc) if p})
            for pi, part in enumerate(("head", "top", "bot", "acc")):
                for j in range(7 if pi == 3 else 3):
                    i = f"{sex}{j % 3 + 1}"
                    p = acc[j] if pi == 3 else res[i][1][k][part]
                    if p is None:
                        continue
                    n = len(p["pos"])
                    v = np.zeros(n, dtype=VT)
                    v["p"] = np.round(p["pos"] / sc)
                    v["a"][:, 0] = IDS.index(i)
                    v["a"][:, 1] = np.clip(np.round(p["ao"] * 255), 0, 255)
                    v["n"] = np.clip(np.round(np.nan_to_num(p["nor"]) * 127), -127, 127)
                    v["b"] = pi
                    w = p["limb"].copy()
                    w[:, 1:] = np.round(np.clip(w[:, 1:], 0, 1) * 255)
                    v["l"] = w.astype(np.uint8)
                    v["t"] = np.clip(np.round(p["uv"] * 65535), 0, 65535)
                    v["c"][:, 0] = j
                    v["c"][:, 1] = p["cls"]
                    T = (p["idx"] + o).astype("<u2")
                    assert p["idx"].max() + o < 65536
                    vb.append(v.tobytes())
                    ib.append(T.tobytes())
                    rng.append([pi, j, ni_, T.size])
                    ni_ += T.size
                    o += n
            nv += o
            rows.append([v0, o, rng])
        g[sex] = rows
    for sex, name in (("hf", "p_hanbok_f"), ("hm", "p_robe_m")):  # 한복: 예전 몸에서 머리만 떼고 (머리는 앱이 붙임)
        rows = []
        for v, T in hanbok(name, sc):
            vb.append(v.tobytes())
            ib.append(T.astype("<u2").tobytes())
            rows.append([nv, len(v), [[1, 0, ni_, T.size]]])
            nv += len(v)
            ni_ += T.size
        g[sex] = rows
    head = json.dumps({"s": sc, "v": nv, "g": g}, separators=(",", ":")).encode()
    head += b" " * (-len(head) % 4)
    f2 = os.path.join(OUT, "folk.pack")
    with open(f2, "wb") as o:
        o.write(gzip.compress(struct.pack("<II", 0x4B4C4F46, len(head)) + head + b"".join(vb) + b"".join(ib), 9, mtime=0))
    print("folk.pack", os.path.getsize(f2), "folk-c.webp", os.path.getsize(f), "verts", nv, "tris", ni_ // 3)


def job(i):
    d = os.environ.get("FOLK_OUT")
    r = person(i)
    if d:
        pickle.dump(r, open(os.path.join(d, i + ".pkl"), "wb"))
    return r


if __name__ == "__main__":
    d = os.environ.get("FOLK_OUT")
    todo = [a for a in sys.argv[1:]] or list(IDS)
    keep = [i for i in IDS if i not in todo]
    with Pool(min(4, len(todo)), maxtasksperchild=1) as p:
        res = dict(zip(todo, p.map(job, todo, chunksize=1)))
    for i in keep:
        res[i] = pickle.load(open(os.path.join(d, i + ".pkl"), "rb"))
    pack(res)
