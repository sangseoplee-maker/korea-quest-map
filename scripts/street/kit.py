"""걸어보기 모형 묶음 만들기: 사람·차·나무·소품을 한 파일로 → public/street/kit.pack (머리 JSON + 이진)
  python3 scripts/street/kit.py            (전부, 1~2분)
  python3 scripts/street/kit.py c_sedan …  (그것만 다시 만들어 묶음에 바꿔 넣음)
정점 20바이트: 자리 int16×3(+빈칸) · 법선 int8×3(+빈칸) · 색 uint8×4(rgb는 sRGB, a는 물들임 번호) · 무게 uint8×4
머리: {"m": {이름: [[정점 시작, 정점 수, 번호 시작, 번호 수, 자리 배율], …LOD]}, "v": 정점 수}. 번호는 uint16(LOD 안 기준)."""
import gzip, json, os, struct, sys, time
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
OUT = os.path.join(HERE, "..", "..", "public", "street")
import people, cars, trees, props


def pack(items, f):
    vb, ib, meta = [], [], {}
    nv = ni = 0
    for name, lods in items.items():
        rows = []
        for l in lods:
            if isinstance(l, tuple):  # 풀어 둔 그대로
                vb.append(l[1].tobytes())
                ib.append(l[2].tobytes())
                rows.append([nv, len(l[1]), ni, l[2].size, l[3], *l[4]])
                nv += len(l[1])
                ni += l[2].size
                continue
            P, N, C, L, T = l["pos"], l["nor"], l["col"], l["limb"], l["idx"]
            N = np.nan_to_num(N)
            sc = float(np.abs(P).max()) / 32000
            v = np.zeros(len(P), dtype=[("p", "<i2", 4), ("n", "i1", 4), ("c", "u1", 4), ("l", "u1", 4)])
            v["p"][:, :3] = np.round(P / sc)
            v["n"][:, :3] = np.clip(np.round(N * 127), -127, 127)
            v["c"][:, :3] = np.clip(np.round(C[:, :3] * 255), 0, 255)
            v["c"][:, 3] = np.round(C[:, 3]).astype(int)
            w = L.copy()
            if name.startswith("p_"):
                w[:, 1:] = np.round(np.clip(w[:, 1:], 0, 1) * 255)
            elif name.startswith("t_"):
                w = np.round(np.clip(w, 0, 1) * 255)
            else:  # 차·소품: [바퀴, 재질, 그늘, 0]
                w[:, 2] = np.round(np.clip(w[:, 2], 0, 1) * 255)
            v["l"] = np.clip(w, 0, 255).astype(np.uint8)
            assert len(P) < 65536
            vb.append(v.tobytes())
            ib.append(T.astype("<u2").tobytes())
            rows.append([nv, len(P), ni, T.size, sc] + ([l["bark"] * 3] if "bark" in l else []))
            nv += len(P)
            ni += T.size
        meta[name] = rows
    head = json.dumps({"m": meta, "v": nv}, separators=(",", ":")).encode()
    head += b" " * (-len(head) % 4)
    os.makedirs(OUT, exist_ok=True)
    with open(f, "wb") as o:
        o.write(gzip.compress(struct.pack("<II", 0x4B515354, len(head)) + head + b"".join(vb) + b"".join(ib), 9, mtime=0))
    print(os.path.basename(f), os.path.getsize(f), "verts", nv, "tris", ni // 3)


def _person(n):
    return people.build(n, [6000, 1500, 420])


def unpack(f):
    """묶음을 풀어 pack()에 다시 넣을 수 있는 꼴로"""
    b = gzip.decompress(open(f, "rb").read())
    hl = struct.unpack_from("<II", b)[1]
    h = json.loads(b[8 : 8 + hl])
    v = np.frombuffer(b, np.uint8, h["v"] * 20, 8 + hl).reshape(-1, 20)
    ix = np.frombuffer(b, "<u2", offset=8 + hl + h["v"] * 20)
    return {n: [("raw", v[r[0] : r[0] + r[1]], ix[r[2] : r[2] + r[3]], r[4], r[5:]) for r in rows] for n, rows in h["m"].items()}


def some(names):
    f = os.path.join(OUT, "kit.pack")
    items = unpack(f)
    for n in names:
        items[n] = cars.build(n[2:]) if n[0] == "c" else _person(n[2:]) if n[0] == "p" else props.ALL[n[2:]]()
    pack(items, f)


def main():
    t0 = time.time()
    items = {}
    from multiprocessing import Pool

    with Pool(4) as p:
        for n, l in zip(people.KINDS, p.map(_person, list(people.KINDS), chunksize=1)):
            items["p_" + n] = l
    for n in cars.ALL:
        items["c_" + n] = cars.build(n)
    for n, sd in (("ginkgo", (3, 8)), ("zelkova", (3,)), ("pine", (3, 6))):
        for i, s in enumerate(sd):
            items[f"t_{n}{i}"] = [trees.build(n, s)]
    for n, f in props.ALL.items():
        items["s_" + n] = f()
    pack(items, os.path.join(OUT, "kit.pack"))
    trees.cards(os.path.join(OUT, "leaf.webp"))
    print("leaf", os.path.getsize(os.path.join(OUT, "leaf.webp")), round(time.time() - t0), "s")


if __name__ == "__main__":
    some(sys.argv[1:]) if sys.argv[1:] else main()
