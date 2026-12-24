"""걸어보기 가로수·정원수: 가지를 갈라 자라게 해 직접 지음.
  ginkgo(은행나무) · zelkova(느티나무) · pine(소나무) — 줄기·가지 메시 + 잔가지/잎 판(카드) + 멀리서 쓸 그림(임포스터는 앱이 판 두 장으로)
카드 그림(leaf.webp 세로 칸 512): 0 은행잎 가지 1 느티잎 가지 2 솔잎 가지 3 겨울 잔가지. 앱이 계절로 색·쓸 칸을 고름."""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter


def norm(v):
    return v / max(np.linalg.norm(v), 1e-9)


class Tree:
    def __init__(s, seed):
        s.r = np.random.default_rng(seed)
        s.V, s.N, s.C, s.T = [], [], [], []
        s.n = 0
        s.cards = []  # (자리, 바깥 방향, 크기)

    def tube(s, pts, rad, sides, col):
        pts = np.array(pts)
        k = len(pts)
        up = np.array([0.31, 0.2, 0.93])
        base = s.n
        for i in range(k):
            d = norm(pts[min(i + 1, k - 1)] - pts[max(i - 1, 0)])
            a = norm(np.cross(d, up))
            b = np.cross(d, a)
            for j in range(sides):
                t = j / sides * 2 * np.pi
                n = a * np.cos(t) + b * np.sin(t)
                s.V.append(pts[i] + n * rad[i])
                s.N.append(n)
                s.C.append(col)
        for i in range(k - 1):
            for j in range(sides):
                p, q = base + i * sides + j, base + i * sides + (j + 1) % sides
                s.T += [(p, q, q + sides), (p, q + sides, p + sides)]
        s.n += k * sides

    def grow(s, p, d, L, r, lev, P):
        """p에서 d로 길이 L, 굵기 r인 가지"""
        nseg = 5 if lev == 0 else (3 if lev == 1 else 2)
        pts, rad = [p], [r * (1.35 if lev == 0 else 1.0)]
        q, dd = np.array(p, float), np.array(d, float)
        for i in range(nseg):
            dd = norm(dd + s.r.normal(0, P["wob"][min(lev, 2)], 3) + np.array([0, P["up"][min(lev, 2)], 0]))
            q = q + dd * L / nseg
            pts.append(q.copy())
            rad.append(r * (1 - (i + 1) / nseg * P["taper"][min(lev, 2)]))
        sides = [9, 6, 4, 3][min(lev, 3)]
        c = P["bark"] if lev < 2 else P["twig"]
        s.tube(pts, rad, sides, c)
        pts = np.array(pts)
        if lev >= P["levels"]:
            s.cards.append((pts[-1], dd, P["card"] * s.r.uniform(0.8, 1.2)))
            s.cards.append((pts[-2], norm(dd + s.r.normal(0, 0.5, 3)), P["card"] * s.r.uniform(0.7, 1.0)))
            return
        nb = P["kids"][lev]
        t0 = P["start"][lev]
        for b in range(nb):
            t = t0 + (1 - t0) * (b + s.r.uniform(0.2, 0.8)) / nb
            f = t * nseg
            i = min(int(f), nseg - 1)
            at = pts[i] + (pts[i + 1] - pts[i]) * (f - i)
            ax = norm(pts[i + 1] - pts[i])
            az = b * 2.399 + s.r.uniform(-0.5, 0.5)
            u = norm(np.cross(ax, [0.2, 0.1, 0.97] if abs(ax[1]) > 0.8 else [0, 1, 0]))
            w = np.cross(ax, u)
            side = u * np.cos(az) + w * np.sin(az)
            an = np.radians(P["angle"][lev] + s.r.normal(0, 7))
            nd = norm(ax * np.cos(an) + side * np.sin(an))
            ln = L * P["len"][lev] * (P["shape"](t) if lev == 0 else (1.05 - 0.45 * t)) * s.r.uniform(0.85, 1.15)
            rr = max(0.007, (rad[i] * 0.62 if lev == 0 else rad[i] * 0.66))
            s.grow(at, nd, ln, rr, lev + 1, P)
        if lev > 0:
            s.cards.append((pts[-1], dd, P["card"] * 0.9))

    def out(s):
        V, N, C, T = np.array(s.V), np.array(s.N), np.array(s.C), np.array(s.T)
        y = np.clip(V[:, 1] / 1.2, 0, 1)
        C = np.concatenate([C * (0.62 + 0.38 * y)[:, None], np.zeros((len(V), 1))], 1)
        L = np.zeros((len(V), 4))
        L[:, 0] = np.clip(V[:, 1] / 12, 0, 1)  # 바람에 흔들리는 정도
        # 카드: 두 장 엇갈린 판. uv 는 col 대신 limb(y,z)에, col.w = 1 이면 잎
        cv, cn, cc, cl, ct = [], [], [], [], []
        ctr = V[V[:, 1] > 2].mean(0) if (V[:, 1] > 2).any() else V.mean(0)
        k = 0
        for p, d, z in s.cards:
            out_ = norm(p - ctr + np.array([0, 0.6, 0]))
            ax = norm(d + 0.35 * out_)
            for e in range(2):
                a = s.r.uniform(0, 6.28) if e == 0 else a + 1.57
                u = norm(np.cross(ax, [0.13, 0.05, 0.99]))
                w = np.cross(ax, u)
                sd = u * np.cos(a) + w * np.sin(a)
                n = norm(out_ * 0.8 + np.cross(sd, ax) * 0.25)
                for (x, yy) in ((-0.5, 0), (0.5, 0), (0.5, 1), (-0.5, 1)):
                    cv.append(p + sd * x * z + ax * (yy - 0.12) * z)
                    cn.append(n)
                    sh = np.clip(np.linalg.norm((p - ctr) / np.array([3.2, 4.2, 3.2])), 0.35, 1)
                    cc.append([sh, sh, sh, 1])
                    cl.append([np.clip(p[1] / 12, 0, 1), x + 0.5, yy, s.r.random()])
                ct += [(k, k + 1, k + 2), (k, k + 2, k + 3)]
                k += 4
        ct = np.array(ct) + len(V)
        return dict(pos=np.concatenate([V, cv]), nor=np.concatenate([N, cn]), col=np.concatenate([C, cc]), limb=np.concatenate([L, cl]), idx=np.concatenate([T, ct]), bark=len(T))


SPEC = {
    # 은행나무: 곧은 줄기, 위로 비스듬히 뻗는 가지, 원뿔~타원
    "ginkgo": dict(h=9.0, r=0.17, levels=2, kids=[17, 5], start=[0.27, 0.25], angle=[52, 44], len=[0.36, 0.42], wob=[0.03, 0.1, 0.16], up=[0.05, 0.10, 0.05], taper=[0.85, 0.75, 0.7], card=1.15, bark=(0.47, 0.42, 0.36), twig=(0.42, 0.37, 0.31), shape=lambda t: 1.12 - 0.85 * max(0, t - 0.3)),
    # 느티나무: 낮게 갈라져 넓게 퍼짐
    "zelkova": dict(h=5.2, r=0.21, levels=3, kids=[7, 5, 3], start=[0.42, 0.3, 0.3], angle=[38, 36, 40], len=[0.92, 0.52, 0.5], wob=[0.04, 0.1, 0.16], up=[0.05, 0.05, 0.03], taper=[0.5, 0.75, 0.7], card=1.25, bark=(0.44, 0.41, 0.38), twig=(0.38, 0.33, 0.29), shape=lambda t: 1.0),
    # 소나무: 붉은 줄기가 굽고 층진 구름 같은 잎
    "pine": dict(h=7.6, r=0.2, levels=2, kids=[10, 5], start=[0.5, 0.35], angle=[74, 40], len=[0.36, 0.42], wob=[0.17, 0.16, 0.2], up=[0.02, 0.02, 0.10], taper=[0.65, 0.7, 0.7], card=1.0, bark=(0.50, 0.32, 0.23), twig=(0.40, 0.28, 0.21), shape=lambda t: 1.1 - 0.4 * t),
}


def build(name, seed):
    P = SPEC[name]
    t = Tree(seed)
    t.grow(np.array([0, -0.15, 0.0]), np.array([0, 1.0, 0]), P["h"], P["r"], 0, P)
    return t.out()


def bleed(im):
    """투명한 곳 색이 번지지 않게 둘레 색으로 채움"""
    a = np.asarray(im).astype(float)
    al = a[..., 3:] / 255
    bl = Image.fromarray((a[..., :3] * al).astype(np.uint8)).filter(ImageFilter.GaussianBlur(14))
    bw = Image.fromarray((al[..., 0] * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(14))
    fill = np.asarray(bl).astype(float) / np.maximum(np.asarray(bw).astype(float)[..., None] / 255, 0.02)
    rgb = a[..., :3] * al + np.clip(fill, 0, 255) * (1 - al)
    rgb = np.where(np.asarray(bw)[..., None] < 6, np.array([[[120, 118, 108]]]), rgb)
    return np.concatenate([rgb, a[..., 3:]], -1).astype(np.uint8)


def cards(out):
    """잎·잔가지 카드 그림"""
    S = 1024
    r = np.random.default_rng(5)
    sheets = []
    for k in range(4):
        im = Image.new("RGBA", (S, S), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        tw = (108, 92, 76, 255) if k != 2 else (112, 84, 62, 255)
        tips = []

        def twig(x, y, a, L, w, lev):
            n = 6
            for i in range(n):
                a += r.normal(0, 0.10)
                nx, ny = x + np.cos(a) * L / n, y - np.sin(a) * L / n
                f = r.uniform(0.75, 1.15)
                d.line([x, y, nx, ny], fill=tuple(int(min(255, c * f)) for c in tw[:3]) + (255,), width=max(2, int(round(w * (1 - 0.6 * i / n)))))
                x, y = nx, ny
                tips.append((x, y, a, lev))
                if lev < (3 if k == 3 else 2) and i >= 0:
                    for sg in (-1, 1):
                        if r.random() < 0.8:
                            twig(x, y, a + sg * r.uniform(0.5, 0.95), L * r.uniform(0.36, 0.55) * (1 - 0.4 * i / n), max(2, w * 0.55), lev + 1)

        twig(S / 2, S * 0.99, np.pi / 2, S * 0.63, 13 if k != 3 else 12, 0)
        if k == 0 or k == 1:
            order = [tips[i] for i in r.permutation(len(tips))]
            for x, y, a, lev in order:
                for _ in range(5 if k == 0 else 6):
                    cx, cy = float(np.clip(x + r.normal(0, 20), 34, S - 34)), float(np.clip(y + r.normal(0, 20), 34, S - 10))
                    g = r.uniform(0.62, 1.12)
                    col = tuple(int(np.clip(v * g, 0, 255)) for v in ((206, 206, 200) if k == 0 else (196, 200, 192))) + (255,)
                    q = r.uniform(0, 6.28)
                    if k == 0:  # 부채꼴 은행잎
                        R = r.uniform(17, 27)
                        pts = [(cx, cy)] + [(cx + np.cos(q + t) * R * (1 - 0.16 * (abs(t) < 0.09)), cy + np.sin(q + t) * R * (1 - 0.16 * (abs(t) < 0.09))) for t in np.linspace(-0.95, 0.95, 11)]
                    else:
                        R = r.uniform(15, 25)
                        pts = [(cx + np.cos(q) * R * np.cos(t) - np.sin(q) * R * 0.42 * np.sin(t), cy + np.sin(q) * R * np.cos(t) + np.cos(q) * R * 0.42 * np.sin(t)) for t in np.linspace(0, 6.28, 11)]
                    d.polygon(pts, fill=col)
        if k == 2:
            for x, y, a, lev in tips:
                for _ in range(46):
                    q = a + r.normal(0, 0.95)
                    R = r.uniform(24, 52)
                    g = r.uniform(0.55, 1.15)
                    d.line([x, y, x + np.cos(q) * R, y - np.sin(q) * R], fill=tuple(int(min(255, v * g)) for v in (190, 200, 186)) + (255,), width=2)
        sheets.append(bleed(im))
    im = Image.new("RGBA", (512, 512 * 4))
    for i, a in enumerate(sheets):
        rgb = Image.fromarray(a[..., :3]).resize((512, 512), Image.LANCZOS)
        al = Image.fromarray(a[..., 3]).resize((512, 512), Image.LANCZOS)
        im.paste(Image.merge("RGBA", (*rgb.split(), al)), (0, 512 * i))
    im.save(out, quality=86, method=6, exact=True)
    return im


if __name__ == "__main__":
    for n in SPEC:
        t = build(n, 3)
        print(n, len(t["pos"]), len(t["idx"]), "bark tris", t["bark"], "top", t["pos"][:, 1].max().round(1), "wide", np.abs(t["pos"][:, 0]).max().round(1))
        np.savez(f"/tmp/t_{n}.npz", **{k + "0": v for k, v in t.items() if k != "bark"})
    im = cards("/tmp/leaf.webp")
    print(os.path.getsize("/tmp/leaf.webp"))
    w = Image.new("RGB", (2048, 512), (150, 190, 230))
    for i in range(4):
        c = im.crop((0, 512 * i, 512, 512 * i + 512))
        w.paste(c.convert("RGB"), (512 * i, 0), c.split()[3])
    w.save("/tmp/leaf.png")
