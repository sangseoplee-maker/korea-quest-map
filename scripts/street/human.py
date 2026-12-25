"""걸어보기 내 아바타(진짜 사람 비례의 얼굴·손·머리카락·옷, 뼈대 달림) → public/street/me/ (m-·f-*.pack, face-<얼굴>.pack·-c.webp·-d.webp, hair.webp)
  MH_DATA=<anny wheel을 푼 폴더>/anny/data python3 scripts/street/human.py      (1~2분)
얼굴·손 바탕은 CC0(mhbase.py), 옷은 people.py, 피부·머리카락은 여기서 만듦."""
import os, sys, time
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
OUT = os.path.join(HERE, "..", "..", "public", "street", "me")
from mhbase import *
import face
from face import Human, sm
from faces import FACES

SIZE = int(os.environ.get("ME_SIZE", 1536))


def masks():
    from PIL import Image

    return {n: np.asarray(Image.open(os.path.join(D, f"mpfb2/textures/mpfb_{n}.jpg")).convert("L"), np.float32) / 255 for n in ("lips", "eyelids", "ears", "fingernails")}


def look(img, uv):
    n = img.shape[0]
    i = np.clip((uv[..., 0] * n).astype(int), 0, n - 1)
    j = np.clip(((1 - uv[..., 1]) * n).astype(int), 0, n - 1)
    return img[j, i]


def pose_hand(h):
    """왼손을 거리 사람 손목 자리로: 팔 아래로, 손바닥은 허벅지 쪽, 손가락은 힘 빼고 조금 굽힘 → 자리만 바뀐 V"""
    import json

    W = json.load(open(os.path.join(D, "mpfb2/rigs/standard/weights.default.json")))["weights"]
    V = h.V.copy()
    J = lambda f, k: h.J(f"l-finger-{f}-{k}")
    w = h.J("l-hand")
    fwd = J(3, 1) - w
    fwd /= np.linalg.norm(fwd)
    side = J(2, 1) - J(5, 1)
    side -= fwd * (side @ fwd)
    side /= np.linalg.norm(side)  # 새끼→검지
    palm = np.cross(fwd, side)
    if palm @ np.array([0, -1, 0]) < 0:
        palm = -palm  # 팔 벌린 자세에선 손바닥이 아래

    def rot(P, o, ax, a):
        q = P - o
        c, s = np.cos(a), np.sin(a)
        return q * c + np.cross(ax, q) * s + np.outer(q @ ax, ax) * (1 - c) + o

    curl = {1: (0.42, 0.16, 0.24), 2: (0.20, 0.32, 0.18), 3: (0.27, 0.38, 0.22), 4: (0.33, 0.42, 0.24), 5: (0.36, 0.42, 0.24)}
    sgn = 1.0 if np.cross(side, fwd) @ palm > 0 else -1.0
    for f in (1, 2, 3, 4, 5):
        ax0 = side * sgn if f > 1 else None
        for k in (3, 2, 1):  # 끝마디부터
            o = J(f, k)
            ax = ax0
            if f == 1:
                d = J(1, 3) - J(1, 1)
                d /= np.linalg.norm(d)
                t = fwd * 1.0 + palm * (0.22 if k == 1 else 0.45)
                ax = np.cross(d, t)
                ax /= np.linalg.norm(ax)
            ww = np.zeros(len(V))
            for m in range(k, 4):
                for i, x in W.get(f"finger{f}-{m}.L", []):
                    ww[i] += x
            m = ww > 0.001
            V[m] = V[m] * (1 - ww[m][:, None]) + rot(V[m], o, ax, curl[f][k - 1]) * ww[m][:, None]
    return V, w, fwd, side, palm


def palmar(B, f):
    """손 그림 칸에 드는 면 (팔뚝은 살빛만)"""
    u = B.UV[B.quv[f]]
    return u[:, 1].max() < 0.21 and u[:, 0].min() > 0.56


def cached(tag, f, *a):
    """MH_CACHE 폴더가 있으면 오래 걸리는 셈을 적어 둠"""
    import hashlib, pickle

    d = os.environ.get("MH_CACHE")
    if not d:
        return f(*a)
    k = os.path.join(d, tag + hashlib.md5(pickle.dumps([np.asarray(x, dtype=object) if isinstance(x, list) else x for x in a])).hexdigest() + ".pkl")
    if os.path.exists(k):
        return pickle.load(open(k, "rb"))
    r = f(*a)
    pickle.dump(r, open(k, "wb"))
    return r


def build_skin(sex, face_id=None):
    """face_id가 없으면 머리통 바탕(머리카락·모자·옷을 재는 데 씀, 그림은 안 만듦)"""
    t0 = time.time()
    B = Base()
    h = Human(B, sex, FACES[face_id] if face_id else None)
    F = h.head()
    H = h.hand()
    M = masks()
    h.nose = h.V[sorted({a for f in h.f_isle for a in B.quads[f]})]
    h.nose = h.nose[h.nose[:, 2].argmax()]
    lip = [f for f in h.f_isle if look(M["lips"], B.UV[B.quv[f]].mean(0)) > 0.6]
    h.mouth = np.mean([h.V[B.quads[f]].mean(0) for f in lip], 0)
    print(sex, "eye", h.eye.round(4), h.eye_c.round(4), round(h.eye_r, 4), "nose", h.nose.round(4), "mouth", h.mouth.round(4), len(F), len(H))
    V, N = face.limit(h.V, [B.quads[f] for f in F])
    HV, w, fwd, side, palm = pose_hand(h)
    hv, hn = face.limit(HV, [B.quads[f] for f in H])
    # 그림자(그늘): 머리는 눈알까지 넣고 셈
    eyes = [B.quads[f] for g in ("helper-l-eye", "helper-r-eye") for f in B.groups[g]]
    idx = sorted({a for f in F for a in B.quads[f]})
    A = np.ones(len(V))
    ao = lambda *a: cached("ao", face.ao, *a)
    A[idx] = ao(V[idx], N[idx], [B.quads[f] for f in F] + eyes, np.where(N.any(1)[:, None], V, h.V))
    hi = sorted({a for f in H for a in B.quads[f]})
    HA = np.ones(len(V))
    HA[hi] = ao(hv[hi], hn[hi], [B.quads[f] for f in H], np.where(hn.any(1)[:, None], hv, HV), 0.05, 40)
    print("ao", round(time.time() - t0, 1), A[idx].min().round(2))
    if not face_id:
        return dict(h=h, B=B, F=F, H=H, V=V, N=N, A=A, HV=hv, HV0=HV, HN=hn, HA=HA, frame=(w, fwd, side, palm))
    # 손마디·손톱
    kn = np.array([h.J(f"l-finger-{f}-{k}") for f in (2, 3, 4, 5) for k in (1, 2, 3)] + [h.J("l-finger-1-2"), h.J("l-finger-1-3")])

    def knuck(P):
        r = 0
        for c in kn:
            r = np.maximum(r, np.exp(-((np.linalg.norm(P - c, axis=-1) / 0.0095) ** 2)))
        return r * h.back
    h.knuck = knuck
    h.nail = lambda P, N: h.nailm
    # 그림 칸 채우기
    T, U, At = [], [], []

    def add(faces, kind, vv, nn, aa, tag, rest):
        for f in faces:
            q, uv = B.quads[f], B.UV[B.quv[f]]
            r = face.remap(kind, uv)
            for t in ((0, 1, 2), (0, 2, 3)) if len(q) > 3 else ((0, 1, 2),):
                i = [q[k] for k in t]
                T.append(i)
                U.append(r[list(t)])
                At.append(np.concatenate([rest[i], nn[i], aa[i][:, None], uv[list(t)], np.full((3, 1), tag)], 1))

    add(h.f_isle, "isle", V, N, A, 0, V)
    add(h.f_ear, "ear", V, N, A, 1, V)
    add(h.f_neck, "neck", V, N, A, 2, V)
    add([f for f in H if palmar(B, f)], "hand", hv, hn, HA, 3, h.V)
    img, hit = cached("ras", face.raster, T, np.array(U), np.array(At), SIZE)
    uv0 = img[..., 7:9]
    tag = np.round(img[..., 9])
    hand = hit & (tag == 3)
    lipm = look(M["lips"], uv0) * (tag == 0)
    lid = look(M["eyelids"], uv0) * (tag == 0)
    ear = np.maximum(look(M["ears"], uv0) * (tag == 0), tag == 1) * hit
    h.nailm = look(M["fingernails"], uv0)
    h.back = sm(-0.2, 0.5, -(img[..., 3:6] @ palm))
    rng = np.random.default_rng(sum(map(ord, face_id)))
    h.decal = face.brow_decal(h, rng)
    c, d = face.paint(h, img[..., :3], img[..., 3:6], img[..., 6], lipm, lid, ear, hand, rng)
    c, d = face.bleed(c * hit[..., None], hit), face.bleed(d * hit[..., None], hit)
    mean = c[hit & (tag == 0) & (img[..., 2] > 0.03) & (d[..., 1] < 0.1)].mean(0)
    print("skin mean", mean.round(3), "sRGB", (face.srgb(mean) * 255).round(), round(time.time() - t0, 1))
    return dict(h=h, B=B, F=F, H=H, V=V, N=N, A=A, HV=hv, HV0=HV, HN=hn, HA=HA, frame=(w, fwd, side, palm), col=c, dat=d, hit=hit, mean=mean)


def uvs(s, f):
    h, B = s["h"], s["B"]
    k = s.setdefault("kind", {**{a: "isle" for a in h.f_isle}, **{a: "ear" for a in h.f_ear}, **{a: "neck" for a in h.f_neck}, **{a: "hand" for a in s["H"]}})
    return face.remap(k[f], B.UV[B.quv[f]])


# ── 뼈대 (자세는 앱 gait.ts가 셈). 쉬는 자세 = people.py 그대로
import people
from people import SHO, ELB, WRI, HIP, KNEE, ANK
from sdf import *
import hair as hairlib
import groom

BONES = ["hips", "spine", "chest", "neck", "head", "thighL", "shinL", "footL", "toeL", "thighR", "shinR", "footR", "toeR", "uarmL", "farmL", "handL", "uarmR", "farmR", "handR"]
BI = {n: i for i, n in enumerate(BONES)}


def rest(sex):
    sw = 0.93 if sex == "female" else 1.0
    SH, EL, WR = people.arm_rest(sw, True)
    r = {"hips": (0, 0.95, 0), "spine": (0, 1.07, -0.012), "chest": (0, 1.22, -0.018), "neck": (0, 1.475, -0.022), "head": (0, 1.565, -0.004),
         "thighL": HIP, "shinL": KNEE, "footL": ANK, "toeL": (0.108, 0.03, 0.082), "uarmL": SH, "farmL": EL, "handL": WR}
    for n in list(r):
        if n.endswith("L"):
            r[n[:-1] + "R"] = np.array(r[n]) * [-1, 1, 1]
    return {n: np.array(r[n], float) for n in BONES}


class W:
    """정점마다 뼈 무게 모으기 → 큰 것 4개"""

    def __init__(self, n):
        self.w = np.zeros((n, len(BONES)))

    def add(self, b, w, m=None):
        i = BI[b]
        self.w[:, i] += w if m is None else w * m

    def top(self):
        o = np.argsort(-self.w, 1)[:, :4]
        w = np.take_along_axis(self.w, o, 1)
        w = w / np.maximum(w.sum(1, keepdims=True), 1e-9)
        q = np.round(w * 255).astype(int)
        q[:, 0] += 255 - q.sum(1)
        return o, q


def trunk(w, P, m, neck=False):
    y = P[:, 1]
    a, b = sm(0.98, 1.12, y), sm(1.13, 1.30, y)
    c = sm(1.475, 1.55, y) * (0.6 if neck else 0)
    w.add("hips", 1 - a, m)
    w.add("spine", a * (1 - b), m)
    w.add("chest", b * (1 - c), m)
    w.add("neck", c, m)


def cloth_weights(P, tag, J):
    n = len(P)
    w = W(n)
    L = people.limbs(P, tag, J)
    S = np.where(P[:, 0] > 0, 1, 0)
    y = P[:, 1]
    aux = np.zeros((n, 2))  # 다리에 밀리는 치마, 흔들림
    if tag == "head":
        w.add("head", np.ones(n))
    elif tag in ("leg", "foot"):
        for s, k in (("L", S), ("R", 1 - S)):
            t, sh, f = L[:, 1], L[:, 2], L[:, 3]
            toe = sm(0.066, 0.10, P[:, 2]) * sm(0.11, 0.06, y) if tag == "foot" else 0 * y
            if tag == "foot":
                t = sh = f = np.ones(n)
            w.add("hips", 1 - t, k)
            w.add("thigh" + s, t * (1 - sh), k)
            w.add("shin" + s, t * sh * (1 - f), k)
            w.add("foot" + s, t * sh * f * (1 - toe), k)
            w.add("toe" + s, t * sh * f * toe, k)
    elif tag == "skirt":
        trunk(w, P, np.ones(n))
        aux[:, 0] = sm(1.02, 0.86, y)
        aux[:, 1] = sm(1.0, 0.1, y)
    else:
        arm = np.isin(L[:, 0], (3, 4)) & (tag == "top")
        a1, a2 = np.where(arm, L[:, 1], 0), np.where(arm, L[:, 2], 0)
        trunk(w, P, 1 - a1, neck=tag == "torso")
        for s, k in (("L", S), ("R", 1 - S)):
            w.add("uarm" + s, a1 * (1 - a2), k)
            w.add("farm" + s, a1 * a2, k)
        low = (~arm) & (y < 0.96) & (J["hem"] < 0.8)
        aux[:, 0] = np.where(low, sm(0.96, 0.86, y), 0)
        aux[:, 1] = np.where(low, sm(0.9, 0.2, y), 0)
    return w.top(), aux


OUTFITS = {
    "male": {
        "tee": dict(top="tee", short=True, leg=0.079, cuff=0.74, shoe="#e6e3dc", sole="#f4f3ef"),
        "hoodie": dict(top="hoodie", leg=0.082, cuff=0.78, shoe="#d9d7d2", sole="#f4f3ef"),
        "suit": dict(top="suit", leg=0.077, inner="#eceae6", shoe="#1c1a1a", sole="#111111"),
        "robe": dict(top="robe", leg=0.08, shoe="#2a2829", sole="#19181a"),
    },
    "female": {
        "tee": dict(top="tee", short=True, fem=True, leg=0.067, cuff=0.68, shoe="#ece9e3", sole="#f6f5f1"),
        "hoodie": dict(top="hoodie", fem=True, leg=0.068, cuff=0.68, shoe="#ece9e3", sole="#f6f5f1"),
        "suit": dict(top="suit", fem=True, leg=0.066, cuff=0.70, inner="#efede8", shoe="#2a2422", sole="#1c1a19"),
        "dress": dict(top="tee", short=True, fem=True, skirt="long", bare=1, leg=0.053, cuff=0.7, shoe="#e9e2d6", sole="#cfc6b6"),
        "hanbok": dict(top="jeogori", fem=True, skirt="hanbok", shoe="#f3f0ea", sole="#d8d4ca"),
    },
}
TRI = 13000


def clothes(kind, tri=TRI):
    parts, J = people.make({**kind, "me": True})
    parts = [p for p in parts if not (p[2] in (people.HAIR,) or p[5] == "head0" or (p[2] == people.SKIN and p[5] in ("head", "arm")) or p[5] == "head")]
    whole = lambda P: np.min([p[0](P) for p in parts], 0)
    tot = sum(p[4] for p in parts)
    out = []
    for f, c, tint, h, wt, tag in parts:
        lo, hi = [-0.55, 0, -0.42], [0.55, 1.95, 0.42]
        g = np.stack(np.meshgrid(np.arange(lo[0], hi[0], 0.025), np.arange(lo[1], hi[1], 0.025), np.arange(lo[2], hi[2], 0.025), indexing="ij"), -1)
        ins = np.argwhere(f(g) < 0.03)
        a, b = np.array(lo) + ins.min(0) * 0.025 - 0.03, np.array(lo) + ins.max(0) * 0.025 + 0.03
        v, t = nets(f, a, b, h * 0.82)
        v, t = decimate(v, t, int(tri * wt / tot))
        n = grad(f, v, 0.005)
        ao = occl(whole, v + n * 0.004, n)
        rgb = np.array([int(c[i : i + 2], 16) / 255 for i in (1, 3, 5)])
        (ji, jw), aux = cloth_weights(v, tag, J)
        mat = 2 if tag == "foot" else 1 if tag == "leg" else 0
        out.append(dict(pos=v, nor=n, col=np.concatenate([np.tile(rgb, (len(v), 1)), np.full((len(v), 1), tint / 255)], 1), ji=ji, jw=jw, aux=np.stack([aux[:, 0], aux[:, 1], ao, np.full(len(v), mat / 255)], 1), idx=t))
    return join(out), J


def join(L):
    r, b = {}, 0
    I = []
    for l in L:
        I.append(l["idx"] + b)
        b += len(l["pos"])
    for k in L[0]:
        r[k] = np.concatenate(I) if k == "idx" else np.concatenate([l[k] for l in L])
    return r


def weld(B, faces, uvf, get):
    """(정점, 그림 자리)마다 하나로 묶은 삼각형 묶음. get(번호) → 정점 값들"""
    m, order, I = {}, [], []
    for f in faces:
        q, u = B.quads[f], uvf(f)
        k = []
        for a, c in zip(q, u):
            key = (int(a), round(float(c[0]), 5), round(float(c[1]), 5))
            if key not in m:
                m[key] = len(order)
                order.append(key)
            k.append(m[key])
        I.append(k[:3])
        if len(k) > 3:
            I.append([k[0], k[2], k[3]])
    v = np.array([o[0] for o in order])
    d = get(v)
    d["uv"] = np.array([[o[1], 1 - o[2]] for o in order])
    d["idx"] = np.array(I)
    return d


def mh_weights():
    import json

    J = json.load(open(os.path.join(D, "mpfb2/rigs/standard/weights.default.json")))["weights"]
    out = np.zeros((19158, 3))  # 가슴, 목, 머리
    for b, l in J.items():
        k = 2 if b in ("head", "jaw", "neck03") or b.split(".")[0].rstrip("0123456789") in ("eye", "levator", "oculi", "orbicularis", "oris", "risorius", "special", "temporalis", "tongue") else 1 if b in ("neck01", "neck02") else 0
        for i, x in l:
            out[int(i), k] += x
    return out / np.maximum(out.sum(1, keepdims=True), 1e-9)


def arm_part():
    import json

    out = np.zeros(19158)
    for b, l in json.load(open(os.path.join(D, "mpfb2/rigs/standard/weights.default.json")))["weights"].items():
        if b.endswith(".L") and b.startswith(("upperarm", "lowerarm", "wrist", "finger", "metacarpal")):
            for i, x in l:
                out[int(i)] += x
    return out


def body(s, R, hidden):
    """얼굴·목 + 팔·손 + 눈 + 속눈썹"""
    h, B, V, N = s["h"], s["B"], s["V"], s["N"]
    mw = mh_weights()
    blink = h.blink

    nk = lambda P: cone(P, (0, 1.40, 0.006), (0, 1.62, 0.028), 0.060, 0.083)

    def get(v):
        w = W(len(v))
        for k, n in enumerate(("chest", "neck", "head")):
            w.add(n, mw[v, k])
        ji, jw = w.top()
        P, Nn = V[v], N[v]
        d, g = nk(P), grad(nk, P)
        a = sm(1.535, 1.485, P[:, 1]) * (d > 0.0)
        P = P - (np.maximum(d - 0.001, 0) * a)[:, None] * g
        Nn = Nn * (1 - a * sm(0, 0.012, d))[:, None] + g * (a * sm(0, 0.012, d))[:, None]
        Nn = Nn / length(Nn)[:, None]
        return dict(pos=P, nor=Nn, ji=ji, jw=jw, blk=blink[v], aux=np.stack([s["A"][v], *[np.zeros(len(v))] * 3], 1))

    faces = [f for f in s["F"] if not hidden(V[B.quads[f]].mean(0))]
    head = weld(B, faces, lambda f: uvs(s, f), get)
    out = {"head": head}
    # 팔·손: 팔꿈치 아래는 통째로 거리 사람 팔 방향으로, 위팔은 어깨~팔꿈치로
    HV, w0, fwd, side, palm = s["HV0"], *s["frame"]
    EL, WR, SH = R["farmL"], R["handL"], R["uarmL"]
    e0, s0 = h.J("l-elbow"), h.J("l-shoulder")

    def frame(a, up):
        a = a / np.linalg.norm(a)
        u = up - a * (up @ a)
        u = u / np.linalg.norm(u)
        return np.stack([a, u, np.cross(a, u)], 1)

    ax = w0 - e0
    F0 = frame(ax, side)
    F1 = frame(WR - EL, np.array([-0.16, 0, 1.0]))
    kl = np.linalg.norm(WR - EL) / np.linalg.norm(ax)
    U0 = frame(e0 - s0, side)
    U1 = frame(EL - SH, np.array([0.1, 0, 1.0]))
    ku = np.linalg.norm(EL - SH) / np.linalg.norm(e0 - s0)

    def lower(P):
        q = (P - e0) @ F0
        t = q[:, 0]
        L = np.linalg.norm(ax)
        q[:, 0] = np.where(t < L, t * kl, L * kl + (t - L))
        return EL + q @ F1.T

    def upper(P):
        q = (P - s0) @ U0
        q[:, 0] *= ku
        return SH + q @ U1.T

    ua = e0 - s0
    onarm = arm_part()
    Fs = [f for f in B.groups["body"] if onarm[B.quads[f]].min() > 0.6 and (c := h.V[B.quads[f]].mean(0))[0] > 0.1 and (c - s0) @ ua / (ua @ ua) > 0.35]
    v = np.unique(np.concatenate([B.quads[f] for f in Fs]))
    P = HV[v]
    el = sm(-0.03, 0.03, (P - e0) @ (ax / np.linalg.norm(ax)))[:, None]
    Q = np.full_like(HV, 0.0)
    Q[v] = upper(P) * (1 - el) + lower(P) * el
    Q2, Nq = face.limit(Q, [B.quads[f] for f in Fs])
    a = (EL - SH) / np.linalg.norm(EL - SH)  # 소매 속은 조금 가늘게
    t = (Q2 - SH) @ a
    q = Q2 - SH - t[:, None] * a
    Q2 = Q2 - q * (0.20 * sm(0.70, 0.58, t / np.linalg.norm(EL - SH)))[:, None]
    hs = set(s["H"])

    def geta(v):
        w = W(len(v))
        P = Q2[v]
        a = sm(-0.05, 0.05, (P - EL) @ ((WR - EL) / np.linalg.norm(WR - EL)))
        b = sm(-0.03, 0.015, (P - WR) @ ((WR - EL) / np.linalg.norm(WR - EL)))
        w.add("uarmL", 1 - a)
        w.add("farmL", a * (1 - b))
        w.add("handL", a * b)
        ji, jw = w.top()
        return dict(pos=P, nor=Nq[v], ji=ji, jw=jw, blk=np.zeros((len(v), 3)), aux=np.stack([s["HA"][v], *[np.zeros(len(v))] * 3], 1))

    onhand = lambda f: f in hs and palmar(B, f)
    uvh = lambda f: uvs(s, f) if onhand(f) else np.full((len(B.quads[f]), 2), 0.9995)
    out["hand"] = weld(B, [f for f in Fs if f in hs], uvh, geta)
    low = lambda f: (Q2[B.quads[f]].mean(0) - SH) @ (EL - SH) / ((EL - SH) @ (EL - SH)) > 0.53  # 소매 속은 뺌
    out["arm"] = weld(B, [f for f in Fs if f not in hs and low(f)], uvh, geta)
    # 눈알 앞쪽 반
    a, b = np.meshgrid(np.linspace(0, 1, 13), np.linspace(0, 1, 29))
    th, ph = a * 1.75, b * 2 * np.pi
    D_ = np.stack([np.sin(th) * np.cos(ph), np.sin(th) * np.sin(ph), np.cos(th)], -1)
    ir = h.eye_r * 0.5
    # 각막은 조금 볼록
    bul = 1 + 0.05 * sm(0.52, 0.30, th)
    E = []
    for sg in (1, -1):
        c = h.eye_c * [sg, 1, 1]
        P = c + D_ * (h.eye_r * bul)[..., None]
        i = np.arange(28)[:, None] * 13 + np.arange(12)[None]
        i = i.reshape(-1)
        t = np.concatenate([np.stack([i, i + 13, i + 14], 1), np.stack([i, i + 14, i + 1], 1)])
        t = t[length(np.cross(P.reshape(-1, 3)[t[:, 1]] - P.reshape(-1, 3)[t[:, 0]], P.reshape(-1, 3)[t[:, 2]] - P.reshape(-1, 3)[t[:, 0]])) > 1e-9]
        n = D_.reshape(-1, 3)
        E.append(dict(pos=P.reshape(-1, 3), nor=n, tan=n * [sg, 1, 1], ji=np.tile([BI["head"], 0, 0, 0], (len(n), 1)), jw=np.tile([255, 0, 0, 0], (len(n), 1)), idx=t))
    out["eye"] = join(E)
    # 속눈썹
    L = []
    for sg in ("l", "r"):
        for k in ("1", "2"):
            F = B.groups[f"helper-{sg}-eyelashes-{k}"]
            q = np.unique(np.concatenate([B.quads[f] for f in F]))
            d = np.linalg.norm((h.V[q] - h.eye_c * [1 if sg == "l" else -1, 1, 1]), axis=1)
            x = np.abs(h.V[q][:, 0])
            u = (x - x.min()) / (x.max() - x.min())
            r = np.zeros(len(h.V))
            # 뿌리(눈알 가까이) 0 → 끝 1: 눈 폭을 따라 구간마다 잼
            t = np.zeros(len(q))
            for i in range(len(q)):
                near = np.abs(u - u[i]) < 0.10
                t[i] = (d[i] - d[near].min()) / max(1e-6, d[near].max() - d[near].min())
            r[q] = t
            uu = np.zeros(len(h.V))
            uu[q] = u
            short = 0.75 if k == "1" else 1.0
            I = np.array([t for f in F for t in ([[*B.quads[f][:3]], [B.quads[f][0], *B.quads[f][2:]]] if len(B.quads[f]) > 3 else [B.quads[f][:3]])])
            m = np.full(len(h.V), -1)
            m[q] = np.arange(len(q))
            nn = h.V[q] - h.eye_c * [1 if sg == "l" else -1, 1, 1]
            nn = nn / length(nn)[:, None]
            L.append(dict(pos=h.V[q], nor=nn, tan=nn, uv=np.stack([(7.02 + 0.96 * uu[q]) / 8, r[q] / short], 1), blk=blink[q], idx=m[I], ji=np.tile([BI["head"], 0, 0, 0], (len(q), 1)), jw=np.tile([255, 0, 0, 0], (len(q), 1)),
                          aux=np.tile([0.0, 1.0 if k == "2" else 0.6, 0, 1 / 255], (len(q), 1))))
    out["lash"] = join(L)
    return out


def hairs(s, styles):
    h, B = s["h"], s["B"]
    q = [B.quads[f] for f in h.f_isle + h.f_ear + h.f_neck]
    H = hairlib.Hair(s["V"], s["N"], q)
    H.torso = people.make({**OUTFITS["female"]["suit"], "me": True})[1]["torso"]
    G = groom.Groom(H, s["V"], [B.quads[f] for f in h.f_isle])
    out = {}
    for st in styles:
        t0 = time.time()
        L = G.make(st, h.sex)
        for c in L:
            c.setdefault("sway", np.zeros(len(c["pos"])))
            c.pop("v", None)
        m = join(L)
        P = m["pos"]
        w = W(len(P))
        y = P[:, 1]
        c = sm(1.53, 1.40, y) * 0.88 if st in ("long", "wave") else sm(1.54, 1.46, y) * 0.25
        w.add("head", 1 - c)
        w.add("chest", c)
        ji, jw = w.top()
        sway = {"long": sm(1.56, 1.25, y) * 0.9, "wave": sm(1.56, 1.25, y) * 0.9, "bob": sm(1.60, 1.48, y) * 0.5, "curly": sm(1.60, 1.46, y) * 0.4}.get(st, m["sway"])
        out["hair_" + st] = dict(pos=P, nor=m["nor"], tan=m["tan"], uv=m["uv"], ji=ji, jw=jw, idx=m["idx"], aux=np.stack([sway, m["ao"], m["tone"], 0 * sway], 1), blk=np.zeros((len(P), 3)))
        print("  hair", st, len(P), len(m["idx"]), round(time.time() - t0, 1))
    return out, H


HATS = {"cap": (0.040, 0.19), "beanie": (0.024, 0.30), "gat": (0.066, 0.05)}


def extras(s, H):
    """모자·안경·가방·사진기"""
    ex = s["h"].eye[0]
    ez = s["h"].eye_c[2] + s["h"].eye_r
    def d(P):
        """머리까지 거리. 귀 모서리 너머 먼 데서 안팎이 뒤집히는 것을 막음"""
        v = H.dist(P)
        far = (np.abs(P[..., 0]) / 0.088) ** 2 + ((P[..., 1] - EYE_Y_ - 0.01) / 0.14) ** 2 + ((P[..., 2] + 0.005) / 0.118) ** 2 > 1
        return np.where(far, np.abs(v), v)

    Y = lambda P: P[..., 1] - EYE_Y_
    rim = lambda P, k: Y(P) - HATS[k][0] - HATS[k][1] * P[..., 2]
    K = {}
    dome = lambda P, a, b: d(P) - a - b * sm(0.05, 0.12, Y(P))
    K["cap"] = [
        (lambda P: smax(dome(P, 0.0180, 0.012) - 0.0006 * np.exp(-((np.sin(np.arctan2(P[..., 0], P[..., 2] + 0.012) * 3) / 0.10) ** 2)), -rim(P, "cap"), 0.003), "#ffffff", 0.0042, 1300, "head", 1),
        (lambda P: smax(smax(np.abs(P[..., 1] - (EYE_Y_ + 0.0565 - 2.6 * P[..., 0] ** 2 - 0.10 * (P[..., 2] - 0.09))) - 0.0026, ellipsoid(P, (0, EYE_Y_ + 0.05, 0.100), (0.082, 0.06, 0.082)), 0.002), 0.012 - d(P), 0.002), "#dddddd", 0.0036, 700, "head", 1),
        (lambda P: ellipsoid(P, (0, H_top(s) + 0.030, -0.012), (0.008, 0.004, 0.008)), "#eeeeee", 0.003, 60, "head", 1),
    ]
    rib = lambda P: 0.0007 * np.sin(np.arctan2(P[..., 0], P[..., 2] + 0.01) * 90)
    K["beanie"] = [
        (lambda P: smax(dome(P, 0.016, 0.016) - rib(P), -rim(P, "beanie"), 0.003), "#ffffff", 0.0045, 1500, "head", 1),
        (lambda P: smax(d(P) - 0.0240 - rib(P), np.abs(rim(P, "beanie") - 0.020) - 0.022, 0.004), "#e8e8e8", 0.004, 1300, "head", 1),
    ]
    ty = H_top(s)
    K["gat"] = [
        (lambda P: smax(np.abs(P[..., 1] - (EYE_Y_ + 0.078 - 0.35 * (np.hypot(P[..., 0], P[..., 2] + 0.01) - 0.1) ** 2)) - 0.0024, np.abs(np.hypot(P[..., 0], P[..., 2] + 0.01) - 0.155) - 0.078, 0.002), "#17161a", 0.0040, 1500, "head", 0),
        (lambda P: smax(np.hypot(P[..., 0], P[..., 2] + 0.01) - (0.080 - 0.10 * (P[..., 1] - EYE_Y_ - 0.078)), np.abs(P[..., 1] - EYE_Y_ - 0.140) - 0.062, 0.004), "#1c1b1f", 0.005, 700, "head", 0),
        (lambda P: smax(d(P) - 0.0055, np.abs(Y(P) - 0.058 - 0.03 * P[..., 2]) - 0.016, 0.001), "#121114", 0.0035, 900, "head", 0),
        (lambda P: both_(lambda Q: np.minimum(cone(Q, (0.077, EYE_Y_ + 0.07, 0.012), (0.066, EYE_Y_ - 0.075, 0.030), 0.0016, 0.0016), cone(Q, (0.066, EYE_Y_ - 0.075, 0.030), (0.004, EYE_Y_ - 0.135, 0.075), 0.0016, 0.0016)), P), "#1a191c", 0.0022, 420, "head", 0),
    ]
    K["glasses"] = [
        (lambda P: both_(lambda Q: ring(Q, ex + 0.001, EYE_Y_ - 0.002, ez + 0.0145 - 0.10 * np.abs(Q[..., 0] - 0.01)), P), "#1d1b1c", 0.0013, 1100, "head", 0),
        (lambda P: cone(P, (-0.0115, EYE_Y_ + 0.003, ez + 0.0145), (0.0115, EYE_Y_ + 0.003, ez + 0.0145), 0.0013, 0.0013), "#1d1b1c", 0.0012, 90, "head", 0),
        (lambda P: smax(smax(np.abs(d(P) - 0.0035) - 0.0011, np.abs(Y(P) - 0.004 - 0.02 * P[..., 2]) - 0.0024, 0.0006), np.maximum(-0.012 - P[..., 2], np.maximum(P[..., 2] - 0.088, 0.05 - np.abs(P[..., 0]))), 0.0006), "#1d1b1c", 0.0015, 700, "head", 0),
        (lambda P: both_(lambda Q: cone(Q, (ex + 0.0225, EYE_Y_ + 0.004, ez + 0.0145 - 0.10 * (ex + 0.0125)), (0.0755, EYE_Y_ + 0.0055, 0.082), 0.0013, 0.0013), P), "#1d1b1c", 0.0012, 160, "head", 0),
    ]
    # 꽃 화관·토끼 귀 머리띠·작은 왕관
    K["flower"] = wreath(d)
    band = lambda P: smax(d(P) - 0.0215, np.maximum(np.abs(P[..., 2] - 0.012) - 0.006, -0.0 - Y(P)), 0.002)
    ear = lambda P: both_(lambda Q: smax(ellipsoid(Q, (0.046, ty + 0.082, 0.004), (0.023, 0.088, 0.012)), -ellipsoid(Q, (0.046, ty + 0.080, 0.016), (0.013, 0.070, 0.009)), 0.004), P)
    K["bunny"] = [(band, "#f3efe9", 0.0035, 500, "head", 0), (ear, "#f6f2ec", 0.0055, 900, "head", 0)]
    cr = lambda P: smax(np.abs(np.hypot(P[..., 0], P[..., 2] + 0.010) - 0.068 - 0.1 * (P[..., 1] - ty)) - 0.0026, np.maximum(ty + 0.004 - P[..., 1], P[..., 1] - ty - 0.030 - 0.022 * np.abs(np.cos(np.arctan2(P[..., 0], P[..., 2] + 0.010) * 4)) ** 1.5), 0.0012)
    K["crown"] = [(cr, "#d8a93a", 0.0026, 1500, "head", 0)]
    tor = lambda P: smin(ellipsoid(P, (0, 1.30, -0.004), (0.172, 0.175, 0.122)), both_(lambda Q: cone(Q, (0.045, 1.47, -0.018), (0.158, 1.403, -0.012), 0.047, 0.060), P), 0.06)
    K["backpack"] = [
        (lambda P: smin(box(P, (0, 1.22, -0.215), (0.135, 0.205, 0.075), 0.055), box(P, (0, 1.13, -0.30), (0.1, 0.09, 0.03), 0.028), 0.012) + 0.0016 * np.sin(P[..., 1] * 60 + 3 * np.sin(P[..., 0] * 30)), "#ffffff", 0.0075, 1500, "torso", 1),
        (lambda P: smax(np.abs(smin(box(P, (0, 1.22, -0.215), (0.135, 0.205, 0.075), 0.055), box(P, (0, 1.13, -0.30), (0.1, 0.09, 0.03), 0.028), 0.012)) - 0.0028, np.maximum(np.abs(P[..., 1] - 1.318 - 0.5 * np.abs(P[..., 0]) ** 1.6) - 0.0035, P[..., 2] + 0.20), 0.001), "#101113", 0.0036, 420, "torso", 0),
        (lambda P: both_(lambda Q: smax(smax(np.abs(tor(P) - 0.011) - 0.004, np.abs(Q[..., 0] - 0.098 - 0.02 * sm(1.4, 1.15, P[..., 1])) - 0.021, 0.004), np.maximum(1.10 - P[..., 1], -0.19 - P[..., 2]), 0.01), P), "#e2e2e2", 0.0058, 900, "torso", 1),
    ]
    K["camera"] = [
        (lambda P: smin(box(P, (0, 1.205, 0.172), (0.062, 0.040, 0.022), 0.008), box(P, (0, 1.247, 0.170), (0.020, 0.012, 0.018), 0.005), 0.004), "#1b1c1e", 0.0042, 500, "torso", 0),
        (lambda P: np.minimum(smax(np.hypot(P[..., 0], P[..., 1] - 1.203) - 0.031, np.abs(P[..., 2] - 0.206) - 0.024, 0.003), smax(np.abs(np.hypot(P[..., 0], P[..., 1] - 1.203) - 0.031) - 0.0025, np.abs(P[..., 2] - 0.226) - 0.006, 0.001)), "#101113", 0.0036, 420, "torso", 0),
        (lambda P: smax(np.hypot(P[..., 0], P[..., 1] - 1.203) - 0.024, np.abs(P[..., 2] - 0.2305) - 0.001, 0.0005), "#0a1a2a", 0.0026, 120, "torso", 2),
        (lambda P: smax(smax(np.abs(tor(P) - 0.004) - 0.0068, np.abs(np.abs(P[..., 0]) - (0.060 + 0.05 * sm(1.22, 1.45, P[..., 1]))) - 0.0095, 0.001), 1.235 - P[..., 1], 0.002), "#26272a", 0.0036, 800, "torso", 0),
    ]
    # 쿠폰을 담는 작은 가방 (왼쪽 앞, 끈은 오른쪽 어깨로): 거리에 떨어진 쿠폰이 있을 때 멤
    sd = np.array([0.27, -0.44]) / np.hypot(0.27, 0.44)  # 끈이 가는 쪽 (오른쪽 어깨 → 왼쪽 옆구리)
    ca, sa = np.cos(0.42), np.sin(0.42)

    def bagP(P):  # 가방 좌표: 몸 둘레를 따라 조금 돌려 앉힘
        x, z = P[..., 0] - 0.085, P[..., 2] - SZ
        return np.stack([x * ca - z * sa, P[..., 1] - 1.035, x * sa + z * ca], -1)

    SZ = 0.158
    slope = lambda P: (P[..., 0] + 0.105) * -sd[1] - (P[..., 1] - 1.47) * -sd[0]
    K["sling"] = [
        (lambda P: smax(box(bagP(P), (0, 0, 0), (0.092, 0.062, 0.030), 0.022), -box(bagP(P), (0, 0.062, 0.002), (0.074, 0.020, 0.013), 0.006), 0.004) + 0.0010 * np.sin(P[..., 0] * 70 + 2.0 * np.sin(P[..., 1] * 40)), "#8a5a35", 0.0046, 1300, "torso", 3),
        (lambda P: smin(box(bagP(P), (0, -0.012, 0.031), (0.066, 0.036, 0.006), 0.006), box(bagP(P), (0, 0.020, 0.036), (0.066, 0.010, 0.004), 0.004), 0.004), "#7a4d2c", 0.0040, 500, "torso", 3),
        (lambda P: np.minimum(box(bagP(P), (0, 0.008, 0.041), (0.012, 0.008, 0.003), 0.002), smax(np.abs(np.hypot(bagP(P)[..., 0] - 0.088, bagP(P)[..., 1] - 0.05) - 0.012) - 0.0028, np.abs(bagP(P)[..., 2]) - 0.004, 0.001)), "#c9a55a", 0.0026, 260, "torso", 2),
        (lambda P: smax(smax(np.abs(tor(P) - 0.012) - 0.0038, np.abs(slope(P)) - 0.0165, 0.003), 1.03 - P[..., 1], 0.004), "#6f4527", 0.0052, 1100, "torso", 3),
    ]
    out = {}
    for n, L in K.items():
        R = []
        for f, c, hh, tri, tag, tint in L:
            lo, hi = np.array([-0.30, 0.98, -0.40]), np.array([0.30, 2.02, 0.30])
            if tag == "head":
                lo, hi = np.array([-0.26, 1.46, -0.26]), np.array([0.26, 2.0, 0.27])
            st = 0.02
            g = np.stack(np.meshgrid(*[np.arange(lo[i], hi[i], st) for i in range(3)], indexing="ij"), -1)
            ins = np.argwhere(f(g) < 0.022)
            a, b = lo + ins.min(0) * st - 0.022, lo + ins.max(0) * st + 0.022
            v, t = nets(f, a, b, hh)
            v, t = decimate(v, t, tri)
            nn = grad(f, v, hh * 0.5)
            bad = length(nn) < 0.5
            nn[bad] = [0, 1, 0]
            rgb = np.array([int(c[i : i + 2], 16) / 255 for i in (1, 3, 5)])
            (ji, jw), aux = cloth_weights(v, tag, None) if tag == "head" else (trunk4(v), np.zeros((len(v), 2)))
            R.append(dict(pos=v, nor=nn, col=np.concatenate([np.tile(rgb, (len(v), 1)), np.full((len(v), 1), (5 if tint == 1 else 0) / 255)], 1), ji=ji, jw=jw, aux=np.stack([aux[:, 0], aux[:, 1], np.ones(len(v)), np.full(len(v), (3 if (tint == 2 or n in ("glasses", "crown")) else 2 if tint == 3 else 0) / 255)], 1), idx=t))
        out["x_" + n] = join(R)
    return out


EYE_Y_ = face.EYE_Y


def wreath(d):
    """꽃 화관: 이마 위에서 뒤통수로 살짝 기운 덩굴 고리에 꽃 열일곱 송이와 잎"""
    n, rng = 17, np.random.default_rng(4)
    th = np.arange(n) / n * 2 * np.pi
    ray = np.stack([np.sin(th), 0 * th, np.cos(th)], 1)
    o = np.stack([0 * th, EYE_Y_ + 0.052 + 0.020 * np.cos(th), 0 * th - 0.012], 1)
    r = np.linspace(0.05, 0.16, 90)
    D = d(o[:, None] + ray[:, None] * r[None, :, None])
    c = o + ray * r[np.argmax(D > 0.017, 1)][:, None]
    N = grad(d, c, 0.004)
    N = N / np.linalg.norm(N, axis=1, keepdims=True) + np.stack([0 * th, 0.35 + 0 * th, 0 * th], 1)
    N /= np.linalg.norm(N, axis=1, keepdims=True)
    L = []
    for i in range(n):
        c0, c1 = c[i], c[(i + 1) % n]
        big = 1.0 if i % 2 == 0 else 0.72
        a = np.cross(N[i], rng.normal(0, 1, 3))
        a /= np.linalg.norm(a)
        b = np.cross(N[i], a)
        k = 5 if i % 3 else 6

        def petals(P, c0=c0, m=N[i], a=a, b=b, big=big, k=k):
            q = P - c0
            z, u, v = q @ m - 0.004, q @ a, q @ b
            rr, t = np.hypot(u, v), np.arctan2(v, u)
            R = 0.0195 * big * (0.62 + 0.38 * np.abs(np.cos(t * k / 2)) ** 0.7)
            return smax(rr - R, np.abs(z - 9 * rr**2) - 0.0015, 0.0018)

        col = ["#f3cfd8", "#fbf4ec", "#e79aae", "#f6e3b4", "#d9c6ea"][i % 5]
        L.append((petals, col, 0.0024, 230 if big == 1 else 150, "head", 0))
        L.append((lambda P, c0=c0 + N[i] * 0.0065, big=big: sphere(P, c0, 0.0048 * big), "#dfae3a", 0.0022, 40, "head", 0))
        mid = (c0 + c1) / 2 + N[i] * 0.001
        t = (c1 - c0) / np.linalg.norm(c1 - c0)

        def leaf(P, mid=mid, t=t, m=N[i], sg=1 if i % 2 else -1):
            q = P - mid
            w = np.cross(m, t) * sg
            e = t * 0.55 + w * 0.83
            f = np.cross(m, e)
            x, y, z = q @ e - 0.008, q @ f, q @ m
            return smax(np.sqrt((x / 0.0165) ** 2 + (y / (0.0068 * (1.15 - 0.5 * np.clip(x / 0.0165, -1, 1)))) ** 2) * 0.007 - 0.007, np.abs(z + 14 * y**2 * -1) - 0.0013, 0.0012)

        L.append((leaf, ["#6f8a4c", "#87a05e"][i % 2], 0.0022, 90, "head", 0))
        L.append((lambda P, c0=c0, c1=c1: cone(P, c0 - 0.002, c1 - 0.002, 0.0022, 0.0022), "#5c6f3c", 0.0024, 40, "head", 0))
    return L


def H_top(s):
    return float(s["V"][np.unique(np.concatenate([s["B"].quads[f] for f in s["h"].f_isle]))][:, 1].max())


def both_(fn, P):
    Q = P.copy()
    Q[..., 0] = np.abs(Q[..., 0])
    return fn(Q)


def ring(Q, cx, cy, z):
    """둥근 네모 안경테"""
    x, y = Q[..., 0] - cx, Q[..., 1] - cy
    r = (np.abs(x / 0.0225) ** 2.8 + np.abs(y / 0.0195) ** 2.8) ** (1 / 2.8)
    d = (r - 1) * 0.0205
    return np.hypot(d, (Q[..., 2] - z)) - 0.00115


def trunk4(v):
    w = W(len(v))
    w.add("chest", np.ones(len(v)))
    return w.top()


def pack(name, meshes, meta={}):
    f = os.path.join(OUT, name + ".pack")
    import gzip, json, struct

    blobs, off, head = [], 0, {}

    def put(a, t):
        nonlocal off
        b = a.astype(t).tobytes()
        b += b"\0" * (-len(b) % 4)
        o = off
        blobs.append(b)
        off += len(b)
        return o

    tv = tt = 0
    for n, m in meshes.items():
        P = m["pos"]
        T = m["idx"].copy()  # 면 방향을 법선 쪽으로
        g = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])
        k = (g * np.nan_to_num(m["nor"])[T].sum(1)).sum(1) < 0
        T[k] = T[k][:, [0, 2, 1]]
        m["idx"] = T
        lo, hi = P.min(0), P.max(0)
        sc = float(np.maximum(hi - lo, 1e-6).max()) / 65535
        assert len(P) < 65536
        h = dict(n=len(P), k=int(m["idx"].size), o=[round(float(x), 6) for x in lo], s=sc)
        h["pos"] = put(np.round((P - lo) / sc), "<u2")
        N = np.nan_to_num(m["nor"])
        l = length(N)
        N = np.where((l < 0.3)[:, None], [0, 1, 0], N / np.maximum(l, 1e-6)[:, None])
        i8 = lambda a: np.concatenate([np.clip(np.round(a * 127), -127, 127), np.zeros((len(a), 1))], 1)
        h["nor"] = put(i8(N), "i1")
        if "uv" in m:
            h["uv"] = put(np.round(np.clip(m["uv"], 0, 1) * 65535), "<u2")
        if "tan" in m:
            T = np.nan_to_num(m["tan"])
            l = length(T)
            T = np.where((l < 0.3)[:, None], [0, -1, 0], T / np.maximum(l, 1e-6)[:, None])
            h["tan"] = put(i8(T), "i1")
        for k in ("col", "aux"):
            if k in m:
                h[k] = put(np.clip(np.round(m[k] * 255), 0, 255), "u1")
        if "blk" in m:
            h["blk"] = put(np.clip(np.round(np.concatenate([m["blk"], np.zeros((len(P), 1))], 1) * 8000), -127, 127), "i1")
        h["ji"], h["jw"] = put(m["ji"], "u1"), put(m["jw"], "u1")
        h["idx"] = put(m["idx"], "<u2")
        head[n] = h
        tv += len(P)
        tt += m["idx"].size // 3
        print(f"   {n}: {len(P)} v {m['idx'].size // 3} t")
    j = json.dumps({"m": head, **meta}, separators=(",", ":")).encode()
    j += b" " * (-len(j) % 4)
    open(f, "wb").write(gzip.compress(struct.pack("<II", 0x4B51484D, len(j)) + j + b"".join(blobs), 9, mtime=0))
    print(os.path.basename(f), os.path.getsize(f), "verts", tv, "tris", tt)


STYLES = {"male": ["part", "short", "spiky", "curl", "buzz"], "female": ["long", "wave", "bob", "pony", "bun", "short", "curly"]}


FACE_PARTS = ("head", "eye", "lash")
neck = lambda c: c[1] < 1.50 and cone(np.array([c]), (0, 1.40, 0.006), (0, 1.62, 0.028), 0.060, 0.083)[0] > 0.034


def one_face(i):
    """한 사람의 얼굴: 머리·눈·속눈썹 + 피부 그림 (고른 얼굴만 받음)"""
    from PIL import Image

    t0 = time.time()
    f = FACES[i]
    s = build_skin(f["sex"], i)
    Image.fromarray((face.srgb(s["col"]) * 255 + 0.5).astype(np.uint8)).save(os.path.join(OUT, f"face-{i}-c.webp"), quality=86, method=6)
    Image.fromarray((s["dat"] * 255 + 0.5).astype(np.uint8)).resize((min(SIZE, 1024),) * 2, Image.LANCZOS).save(os.path.join(OUT, f"face-{i}-d.webp"), quality=80, method=6)
    M = body(s, rest(f["sex"]), neck)
    h = s["h"]
    pack(f"face-{i}", {n: M[n] for n in FACE_PARTS}, dict(skin=[round(float(x), 4) for x in s["mean"]], eye=[*[round(float(x), 5) for x in h.eye_c], round(float(h.eye_r), 5)], iris=f["iris"]))
    print(i, round(time.time() - t0, 1), "s")


def common(sex, what):
    """얼굴과 상관없는 것: 손·팔, 머리 모양, 모자·소품, 옷"""
    t0 = time.time()
    s = build_skin(sex)
    t, R, M = sex[0], rest(sex), {}
    if "body" in what:
        b = body(s, R, neck)
        pack(f"{t}-body", {n: b[n] for n in ("hand", "arm")}, dict(bones=[[n, *[round(float(x), 4) for x in R[n]]] for n in BONES], hats=HATS))
    st = [x for x in STYLES[sex] if "hair" in what or "hair_" + x in what]
    H = None
    if st or "extras" in what:
        hs, H = hairs(s, st)
        M.update(hs)
        print(" hair", round(time.time() - t0, 1))
    if "extras" in what:
        M.update(extras(s, H))
        print(" extras", round(time.time() - t0, 1))
    if "clothes" in what:
        for n, k in OUTFITS[sex].items():
            M["o_" + n], _ = clothes(k)
    for n in M:
        pack(f"{t}-{n}", {n: M[n]})
    print(sex, round(time.time() - t0, 1), "s")


if __name__ == "__main__":
    # human.py atlas | face km1 kf1 … | male body hair extras clothes hair_short …
    a = sys.argv[1:]
    if a[0] == "atlas":
        hairlib.atlas(os.path.join(OUT, "hair.webp"))
    elif a[0] == "face":
        for i in a[1:] or FACES:
            one_face(i)
    else:
        common(a[0], a[1:] or ["body", "hair", "extras", "clothes"])
