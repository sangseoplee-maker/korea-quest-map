"""model.mjs가 그린 그림을 오려 public/looks/m·t에 넣고 models.json에 [가로÷세로, 바탕색, 글자색, (회전 1)]을 적음"""
import glob, json, os, sys

import numpy as np
from PIL import Image

tmp, id, hue, root = sys.argv[1:5]


def box(ims, th=60):
    bs = []
    for a in ims:
        m = np.asarray(a)[..., 3] > th
        ys, xs = np.where(m.any(1))[0], np.where(m.any(0))[0]
        bs.append((xs[0], ys[0], xs[-1] + 1, ys[-1] + 1))
    return min(b[0] for b in bs), min(b[1] for b in bs), max(b[2] for b in bs), max(b[3] for b in bs)


def soft(a):
    """잘린 가장자리에서 그림자가 네모로 끊기지 않게 서서히 사라지게"""
    m = np.asarray(a).copy()
    h, w = m.shape[:2]
    n = max(8, round(w * 0.09))
    y = np.minimum(np.arange(h), np.arange(h)[::-1])[:, None]
    x = np.minimum(np.arange(w), np.arange(w)[::-1])[None, :]
    k = np.clip(np.minimum(x, y) / n, 0, 1)
    k = k * k * (3 - 2 * k)
    al = m[..., 3].astype(float)
    part = np.clip((236 - al) / 40, 0, 1)
    m[..., 3] = (al * (1 - part) + al * k * part).astype("uint8")
    return Image.fromarray(m)


def lum(h):
    v = [int(h[i : i + 2], 16) / 255 for i in (1, 3, 5)]
    r, g, b = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in v]
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


F = [Image.open(p).convert("RGBA") for p in sorted(glob.glob(tmp + "/*.webp"))]
W, H = F[0].size
b, pad = box(F), round(W * 0.012) if len(F) > 1 else 0
b = (max(0, b[0] - pad), max(0, b[1] - pad), min(W, b[2] + pad), min(H, b[3] + pad * 3))
F = [soft(f.crop(b)) for f in F]
w, h = F[0].size
if len(F) == 24:
    tw, th = 520, round(h * 520 / w)
    if th > 620:
        tw, th = round(w * 620 / h), 620
    S = Image.new("RGBA", (tw * 6, th * 4))
    for n, f in enumerate(F):
        S.paste(f.resize((tw, th), Image.LANCZOS), ((n % 6) * tw, (n // 6) * th))
    S.save(f"{root}/public/looks/t/{id}.avif", quality=48, speed=6)
ow, oh = 440, round(h * 440 / w)
if oh > 440:
    ow, oh = round(w * 440 / h), 440
F[0].resize((ow, oh), Image.LANCZOS).save(f"{root}/public/looks/m/{id}.webp", quality=80, method=6, alpha_quality=80)
path = root + "/src/data/models.json"
M = json.load(open(path))
fg = "#fff" if 1.05 / (lum(hue) + 0.05) >= 4.5 else "#000"
M[id] = [round(w / h, 3), hue, fg] + ([1] if len(F) == 24 or os.path.exists(f"{root}/public/looks/t/{id}.avif") else [])
open(path, "w").write("{\n" + ",\n".join(f"  {json.dumps(k)}: {json.dumps(M[k])}" for k in sorted(M)) + "\n}\n")
print(id, M[id], os.path.getsize(f"{root}/public/looks/m/{id}.webp") // 1024, "KB")
