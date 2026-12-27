"""걸어보기 사람: 실제 비례의 어른 8가지 (SDF로 직접 지음, 특정 인물 아님).
부위(살·머리·윗옷·아래옷·신발)를 따로 뽑아 겹쳐 입히고, 색은 앱이 사람마다 물들임.
정점마다 팔다리 무게(limb)를 넣어 앱 셰이더가 걷게 함: [가지 0몸 1왼다리 2오른다리 3왼팔 4오른팔, 윗관절, 가운데관절, 끝관절]"""
import numpy as np
from sdf import *

FIX, TOP, BOT, HAIR, SKIN = 0, 1, 2, 3, 4  # 색 물들이는 자리
HIP, KNEE, ANK = np.array([0.092, 0.93, 0.0]), np.array([0.1, 0.505, 0.018]), np.array([0.104, 0.085, -0.012])
SHO, ELB, WRI = np.array([0.183, 1.415, -0.012]), np.array([0.243, 1.135, -0.034]), np.array([0.262, 0.885, 0.03])
FL = np.array([-1.0, 1, 1])


def noise(P, f, s=0.0):
    x, y, z = P[..., 0] * f + s, P[..., 1] * f + s * 1.7, P[..., 2] * f - s
    return (np.sin(x * 1.0 + 1.3 * np.sin(y * 0.9 + z)) + np.sin(y * 1.3 + 1.1 * np.sin(z * 1.1 - x)) + np.sin(z * 1.2 + 0.9 * np.sin(x * 1.4 + y))) / 3


def sm(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def both(fn, P):
    """왼쪽·오른쪽 대칭"""
    Q = P.copy()
    Q[..., 0] = np.abs(Q[..., 0])
    return fn(Q)


ARM = 0.5
MY_HEM = {"knit": 0.885, "sweater": 0.895, "shirt": 0.862, "cardigan": 0.852, "overshirt": 0.850, "sweat": 0.890}  # 내 아바타 옷 (my_top)
VN = 1.352  # 셔츠를 여민 높이
vneck = lambda y: 0.004 + 0.29 * np.maximum(0, y - VN)
# 내 아바타 윗옷의 목둘레: 목을 감싸는 관(neck_in = 안쪽 면)과 테 높이(rim: 앞이 낮고 옆·뒤가 높음)
NECKED = ("tee", "knit", "sweater", "shirt", "suit", "cardigan", "overshirt", "sweat")
# 여자는 목이 가늘고 어깨가 낮아 목둘레도 그만큼 좁고 낮게 (make가 정함)
NECK = {"fem": False}
neck_in = lambda P: cone(P, (0, 1.34, -0.006), (0, 1.60, -0.010), 0.0745, 0.0560, 1.0, 0.92) if NECK["fem"] else cone(P, (0, 1.34, -0.004), (0, 1.60, -0.009), 0.0745, 0.0600, 1.0, 0.95)
rim = lambda P: (1.493 if NECK["fem"] else 1.510) - 0.92 * np.maximum(P[..., 2] - 0.004, 0) ** 1.0 - 0.10 * np.maximum(-P[..., 2], 0)


def neck_skin(P):
    """내 아바타 목 살갗까지 거리 (지은 얼굴의 목 둘레를 재어 맞춤): 목폴라·세운 깃이 목에 붙게"""
    y, f = P[..., 1], NECK["fem"]
    ys = [1.445, 1.475, 1.490, 1.505, 1.520, 1.545]
    rx = np.interp(y, ys, [0.0665, 0.0634, 0.0560, 0.0490, 0.0450, 0.0435] if f else [0.0670, 0.0645, 0.0630, 0.0590, 0.0545, 0.0530])
    rz = np.interp(y, ys, [0.0415, 0.0428, 0.0448, 0.0468, 0.0480, 0.0480] if f else [0.0420, 0.0430, 0.0440, 0.0495, 0.0555, 0.0580])
    zc = np.interp(y, ys, [-0.0135, -0.0125, -0.0108, -0.0095, -0.0060, -0.0060] if f else [-0.0130, -0.0122, -0.0100, -0.0097, -0.0100, -0.0100])
    x, z = P[..., 0], P[..., 2] - zc
    q = np.hypot(x / rx, z / rz)
    return (q - 1) * np.hypot(x, z) / np.maximum(q, 1e-3)


# 테에서 옷 겉을 따라 잰 거리
from_rim = lambda P, up=0.0: np.hypot(np.maximum(rim(P) + up - P[..., 1], 0), np.maximum(neck_in(P) - 0.011, 0))
# 앞을 풀어 헤친 겉옷: 앞섶이 벌어진 반폭
ajar = lambda y: 0.052 + 0.016 * sm(1.05, 0.86, y) + 0.012 * sm(1.30, 1.45, y)


def arm_rest(sw, me=False):
    """어깨·팔꿈치·손목 (me: 내 아바타는 어깨를 조금 낮고 좁게)"""
    if me:
        S, E, W = (SHO + [-0.012, -0.022, 0]) * [sw, 1, 1], (ELB + [-0.016, -0.008, 0]) * [sw * 0.98, 1, 1], (WRI + [-0.022, -0.004, 0]) * [sw * 0.97, 1, 1]
        # 옷은 팔을 벌린 채 지음 (소매가 몸통에 눌어붙지 않게). 걷는 자세는 gait.ts가 ARM만큼 되돌려 놓고 시작
        c, s = np.cos(ARM), np.sin(ARM)
        R = np.array([[c, -s, 0], [s, c, 0], [0, 0, 1.0]])
        return S, S + R @ (E - S), S + R @ (W - S)
    return SHO * [sw, 1, 1], ELB * [sw * 0.98, 1, 1], WRI * [sw * 0.97, 1, 1]


def make(kind):
    k = dict(kind)
    fem = k.get("fem", False)
    sw = 0.93 if fem else 1.0  # 어깨 너비
    me = k.get("me", False)
    NECK["fem"] = fem and me
    SH, EL, WR = arm_rest(sw, me)
    W0, E0 = WR, EL  # 손·토시 자리
    if k.get("spread"):  # 굽힐 팔: 소매가 몸통에 붙지 않게 벌려 지음 (market_people.py가 되돌림)
        c, q = np.cos(ARM), np.sin(ARM)
        R = np.array([[c, -q, 0], [q, c, 0], [0, 0, 1.0]])
        EL, WR = SH + R @ (EL - SH), SH + R @ (WR - SH)
    parts = []  # (함수, 색, 물들임, 격자, 비중, 이름)

    # ── 살: 머리·목·손
    def head(P):
        d = ellipsoid(P, (0, 1.632, -0.004), (0.074, 0.098, 0.092))
        d = smin(d, ellipsoid(P, (0, 1.578, 0.022), (0.054, 0.066, 0.062)), 0.045)  # 턱
        d = smin(d, cone(P, (0, 1.612, 0.083), (0, 1.583, 0.099), 0.007, 0.011), 0.014)  # 코
        d = smin(d, both(lambda Q: ellipsoid(Q, (0.076, 1.612, -0.008), (0.011, 0.028, 0.018)), P), 0.008)  # 귀
        d = smax(d, -both(lambda Q: ellipsoid(Q, (0.031, 1.62, 0.094), (0.02, 0.011, 0.012)), P), 0.012)  # 눈 자리
        d = smin(d, cone(P, (0, 1.44, -0.022), (0, 1.56, -0.006), 0.056 if not fem else 0.048, 0.05 if not fem else 0.043), 0.03)
        return d

    def hands(P):
        def one(Q):
            w = W0
            d = cone(Q, w + [0, 0.02, 0], w + [0.004, -0.06, 0.012], 0.026, 0.034, 0.62, 1.0)
            d = smin(d, cone(Q, w + [0.004, -0.06, 0.012], w + [0.0, -0.135, 0.03], 0.032, 0.02, 0.55, 1.0), 0.02)
            return smin(d, cone(Q, w + [-0.004, -0.03, 0.03], w + [-0.012, -0.085, 0.055], 0.012, 0.009), 0.012)

        return both(one, P)

    parts.append((head, "#ffffff", SKIN, 0.0062, 1.3, "head"))
    if k.get("glove"):  # 고무장갑 (손목 위까지)
        cuff = lambda P: both(lambda Q: cone(Q, W0 + [0, 0.02, 0], W0 + (E0 - W0) * 0.42, 0.038, 0.05), P)
        parts.append((lambda P: np.minimum(hands(P) - 0.004, cuff(P)), k["glove"], FIX, 0.0085, 0.7, "arm"))
    else:
        parts.append((hands, "#ffffff", SKIN, 0.0075, 0.55, "arm"))
    # 눈·눈썹·입술
    parts.append((lambda P: both(lambda Q: ellipsoid(Q, (0.031, 1.6195, 0.0785), (0.0135, 0.0058, 0.0085)), P), "#1b1614", FIX, 0.0035, 0.12, "head0"))
    hc = "#ffffff"
    parts.append((lambda P: both(lambda Q: cone(Q, (0.016, 1.6425, 0.0885), (0.047, 1.6445, 0.0745), 0.0034, 0.0026), P), "#2a211d", FIX, 0.003, 0.1, "head0"))
    parts.append((lambda P: ellipsoid(P, (0, 1.5535, 0.0805), (0.021, 0.0062, 0.0085)), "#b4635a" if fem else "#a56a5c", FIX, 0.0035, 0.1, "head0"))

    # ── 머리카락
    style = k.get("hair", "short")

    def hair(P):
        if style == "perm":  # 뽀글뽀글 파마
            q = np.minimum(ellipsoid(P, (0, 1.662, -0.022), (0.098, 0.10, 0.108)), ellipsoid(P, (0, 1.61, -0.04), (0.097, 0.085, 0.088)))
            q = smax(q, -ellipsoid(P, (0, 1.585, 0.10), (0.066, 0.088, 0.082)), 0.012)
            return q + 0.0065 * noise(P, 120) - 0.002
        cap = ellipsoid(P, (0, 1.652, -0.014), (0.085, 0.096, 0.1))
        front = P[..., 1] - 1.655 + (P[..., 2] - 0.07) * -0.35  # 앞머리 선
        cut = np.where(P[..., 2] > 0.02, -(P[..., 1] - 1.662 + 0.12 * np.abs(P[..., 0])), -(P[..., 1] - 1.575))
        d = smax(cap, cut, 0.012)
        if style in ("bob", "long", "pony", "bun"):
            side = ellipsoid(P, (0, 1.60, -0.018), (0.091, 0.14, 0.092))
            face = ellipsoid(P, (0, 1.575, 0.095), (0.064, 0.115, 0.075))
            low = {"bob": 1.495, "long": 1.30, "pony": 1.60, "bun": 1.60}[style]
            if style == "long":
                side = smin(side, cone(P, (0, 1.56, -0.07), (0, 1.32, -0.115), 0.078, 0.066, 1.25, 0.62), 0.05)
            d = smin(d, smax(smax(side, -face, 0.012), low - P[..., 1], 0.02), 0.02)
        if style == "pony":
            d = smin(d, cone(P, (0, 1.69, -0.115), (0, 1.47, -0.16), 0.03, 0.022), 0.02)
        if style == "bun":
            d = smin(d, sphere(P, (0, 1.655, -0.125), 0.042), 0.012)
        return d + 0.0022 * np.sin(P[..., 0] * 190 + 5 * np.sin(P[..., 1] * 22)) - 0.001

    parts.append((hair, hc, HAIR, 0.0068, 1.0, "head"))

    t_ = k["top"]
    # ── 다리
    bw = k.get("leg", 0.075)
    hem_ = {"suit": 0.83, "hoodie": 0.89, "tee": 0.92, **MY_HEM}.get(k["top"], 9)

    def legs(P):
        def one(Q):
            if me:  # 무릎이 불룩하지 않게 + 넓적다리·종아리 살
                d = np.minimum(cone(Q, HIP + [0, 0.0, -0.004], KNEE, bw + 0.013, bw * 0.79, 1, 1.05), cone(Q, KNEE, ANK + [0, 0.02, 0], bw * 0.79, bw * k.get("cuff", 0.66), 1, 1.05))
                y = Q[..., 1]
                return d - 0.007 * np.exp(-(((y - 0.70) / 0.12) ** 2)) - 0.006 * np.exp(-(((y - 0.36) / 0.09) ** 2)) * sm(0.03, -0.03, Q[..., 2])
            d = cone(Q, HIP + [0, 0.0, -0.004], KNEE, bw + 0.012, bw * 0.78, 1, 1.05)
            d = smin(d, cone(Q, KNEE, ANK + [0, 0.02, 0], bw * 0.76, bw * k.get("cuff", 0.66), 1, 1.05), 0.04)
            return d

        d = smin(both(one, P), ellipsoid(P, (0, 0.97, -0.012), (0.158 if fem else 0.152, 0.125, 0.112)), 0.03)
        y = P[..., 1]
        fold = 0.0045 * noise(P * [1, 2.2, 1], 34) * (sm(0.62, 0.5, y) * sm(0.38, 0.5, y) + sm(0.24, 0.12, y) + 0.35)
        d = d + fold
        if me:  # 윗옷 밑으로 들어간 허리춤 + 바짓단이 신발 위에 꺾이는 주름
            d = d + 0.026 * sm(hem_ - 0.07, hem_ + 0.01, y) + 0.0035 * np.sin(y * 190 + 3 * np.sin(np.arctan2(P[..., 0], P[..., 2] + 0.02) * 2)) * sm(0.20, 0.11, y)
        return smax(d, 0.075 - y, 0.01)

    if k.get("skirt") != "hanbok":
        if k.get("bare"):
            parts.append((legs, "#ffffff", SKIN if k["bare"] == 1 else FIX, 0.0095, 0.9, "leg"))
        else:
            parts.append((legs, "#ffffff", BOT, 0.0095, 1.1, "leg"))

    def shoes(P):
        def one(Q):
            d = cone(Q, (0.104, 0.05, -0.035), (0.112, 0.042, 0.12), 0.043, 0.036, 0.95, 1)
            d = smin(d, cone(Q, (0.104, 0.06, -0.03), (0.104, 0.10, -0.02), 0.045, 0.043), 0.02)
            return smax(d, 0.018 - Q[..., 1], 0.006)

        return both(one, P)

    def sole(P):
        return both(lambda Q: smax(cone(Q, (0.104, 0.02, -0.035), (0.112, 0.02, 0.125), 0.047, 0.04, 0.95, 1), np.abs(Q[..., 1] - 0.013) - 0.013, 0.004), P)

    if me:  # 운동화·구두: 코가 낮고 발목이 좁은 모양 + 끈·밑창 줄
        def shoes(P):
            def one(Q):
                d = cone(Q, (0.104, 0.050, -0.040), (0.109, 0.046, 0.055), 0.037, 0.038, 0.95, 1)
                d = smin(d, cone(Q, (0.109, 0.044, 0.055), (0.114, 0.036, 0.128), 0.037, 0.030, 1.05, 1), 0.02)
                d = smin(d, cone(Q, (0.104, 0.06, -0.030), (0.104, 0.105, -0.022), 0.041, 0.040, 0.9, 1), 0.025)
                d = smax(d, 0.016 - Q[..., 1], 0.006)
                return smax(d, -ellipsoid(Q, (0.104, 0.118, -0.016), (0.034, 0.02, 0.042)), 0.006)

            return both(one, P)

        def sole(P):
            def one(Q):
                d = cone(Q, (0.104, 0.02, -0.040), (0.109, 0.02, 0.055), 0.042, 0.045, 0.95, 1)
                d = np.minimum(d, cone(Q, (0.109, 0.02, 0.055), (0.114, 0.02, 0.128), 0.045, 0.036, 1.02, 1))
                lift = 0.010 * sm(0.09, 0.17, Q[..., 2])
                return smax(d, np.abs(Q[..., 1] - 0.0125 - lift) - 0.0125, 0.004)

            return both(one, P)

        def laces(P):
            def one(Q):
                d = np.full(Q.shape[:-1], 9.0)
                for i in range(5):
                    z, y = 0.030 + i * 0.0145, 0.0935 - i * 0.0052
                    d = np.minimum(d, cone(Q, (0.086, y - 0.006, z), (0.106, y, z + 0.003), 0.0028, 0.0030))
                    d = np.minimum(d, cone(Q, (0.106, y, z + 0.003), (0.128, y - 0.006, z), 0.0030, 0.0028))
                return d

            return both(one, P)

        if t_ != "robe" and k.get("skirt") != "hanbok":
            parts.append((laces, "#f3f1ec" if t_ != "suit" else "#0e0d0d", FIX, 0.0030, 0.35, "foot"))
    parts.append((shoes, k.get("shoe", "#2b2a2c"), FIX, 0.0062 if me else 0.008, 0.6 if me else 0.45, "foot"))
    parts.append((sole, k.get("sole", "#dcdad4"), FIX, 0.0062 if me else 0.008, 0.3 if me else 0.25, "foot"))

    # ── 윗옷
    t = k["top"]
    th = {"puffer": 0.034, "coat": 0.02, "suit": 0.014, "hoodie": 0.018, "tee": 0.004, "jeogori": 0.012, "robe": 0.02, "knit": 0.017, "sweater": 0.010, "shirt": 0.008, "cardigan": 0.017, "overshirt": 0.018, "sweat": 0.016}[t]
    necked = me and t in NECKED
    hem = {"puffer": k.get("hem", 0.87), "coat": 0.47, "suit": 0.83, "hoodie": 0.89, "tee": 0.92, "jeogori": 1.2, "robe": 0.16, **MY_HEM}[t]
    chest, waist, hipw = (0.142, 0.112, 0.152) if fem else (0.158, 0.138, 0.146)

    def torso(P):
        d = ellipsoid(P, (0, 1.30, -0.004), (chest + th, 0.175, 0.108 + th * 0.9))
        lo = max(0.9, hem - 0.02)  # 짧은 옷은 밑단 아래까지 곧게 내려 잘라야 밑단이 반듯함
        d = smin(d, cone(P, (0, 1.12, 0), (0, min(0.98, lo), -0.006), waist + th, hipw + th, 1.0, 0.74), 0.09)
        if hem >= 0.85:
            d = smin(d, cone(P, (0, 0.99, -0.004), (0, hem - 0.2, -0.004), hipw + th, hipw + th * 0.8, 1.0, 0.76), 0.05)
        if NECK["fem"]:  # 목에서 어깨로 내려가는 선이 완만하게
            d = smin(d, both(lambda Q: cone(Q, (0.040, 1.428, -0.018), SH + [-0.022, -0.012, 0], 0.036, 0.050 + th * 0.5), P), 0.05)
        else:
            d = smin(d, both(lambda Q: cone(Q, (0.045, 1.47, -0.018), SH + [-0.022, -0.012, 0], 0.045, 0.052 + th * 0.5), P), 0.06)
        if necked:  # 목 밑동 (뒷목이 V로 파이지 않게)
            d = smin(d, smax(neck_in(P) - (0.0065 if NECK["fem"] else 0.0090), P[..., 1] - 1.53, 0.004), 0.016 if NECK["fem"] else 0.022)
        if fem and t != "puffer":
            d = smin(d, both(lambda Q: ellipsoid(Q, (0.062, 1.285, 0.082), (0.06, 0.06, 0.045 + th)), P), 0.04)
        if hem < 0.85:  # 긴 옷자락
            r = {"coat": 0.215, "robe": 0.27, "suit": 0.158 if me else 0.175}[t] + (0.0 if not fem else 0.005)
            d = smin(d, cone(P, (0, 0.98, -0.004), (0, hem - 0.12, 0.0), hipw + th * 0.9, r, 1.0, 0.78), 0.06)
        return d

    def sleeve(P):
        r0, r1, r2 = {
            "puffer": (0.062, 0.058, 0.049), "coat": (0.058, 0.052, 0.05), "suit": (0.056, 0.049, 0.043), "hoodie": (0.056, 0.051, 0.042),
            "tee": (0.05, 0.045, 0.04), "jeogori": (0.056, 0.074, 0.052), "robe": (0.062, 0.095, 0.12), "knit": (0.057, 0.053, 0.045), "sweater": (0.053, 0.047, 0.040), "shirt": (0.054, 0.049, 0.045),
            "cardigan": (0.059, 0.054, 0.046), "overshirt": (0.060, 0.056, 0.047), "sweat": (0.058, 0.053, 0.044),
        }[t]
        if fem:
            r0, r1, r2 = r0 * 0.92, r1 * 0.93, r2 * 0.95

        def one(Q):
            d = cone(Q, SH, EL, r0, r1)
            e = WR + [0, 0.028, 0] if t not in ("tee", "shirt") else EL + (WR - EL) * 0.30 if t == "shirt" else EL + [0, 0.02, 0]
            if k.get("short"):  # 반팔 (human.py)
                return smax(cone(Q, SH, SH + (EL - SH) * 0.8, r0, r1 * 1.22), (Q - (SH + (EL - SH) * 0.62)) @ ((EL - SH) / np.linalg.norm(EL - SH)), 0.005)
            d = smin(d, cone(Q, EL, e, r1, r2, 0.75 if t == "robe" else 1, 1), 0.012 if me else 0.035)
            ax = (WR - EL) / np.linalg.norm(WR - EL)
            return smax(d, (Q - (e + ax * 0.018)) @ ax, 0.008)

        return both(one, P)

    def top(P):
        y = P[..., 1]
        d = smin(smax(torso(P), hem - y, 0.012), sleeve(P), 0.010 if me and k.get("short") else 0.028)
        if me and t in ("hoodie", "tee", "knit", "sweater", "sweat"):  # 밑단은 살짝 오므림
            d = d + (0.012 if t in ("hoodie", "knit", "sweat") else 0.004) * sm(hem + 0.09, hem, y) * sm(0.24, 0.20, np.abs(P[..., 0]))
        # 목둘레
        if necked:
            out = t in ("cardigan", "overshirt") or (t == "suit")
            o_ = 0.0 if t == "shirt" else 0.003 if out else 0.0015  # 거친 테는 목둘레 골지·깃 밑에 숨김
            d = smax(d, np.maximum(y - rim(P) + o_, o_ - neck_in(P)), 0.005)
        else:
            d = smax(d, -cone(P, (0, 1.45, 0.012), (0, 1.62, 0.03), 0.062, 0.085), 0.012)
        if t in ("cardigan", "overshirt"):
            d = smax(d, -np.maximum(np.abs(P[..., 0]) - ajar(y), -0.01 - P[..., 2]), 0.004)
        if t == "suit" and k.get("crew"):  # 앞섶 사이로 겉옷이 안에 입은 옷을 뚫고 나오지 않게
            v0 = 1.15 if fem else 1.13
            d = smax(d, -np.maximum(np.maximum(np.abs(P[..., 0]) + 0.003 - np.minimum(0.004 + 0.27 * np.maximum(0, y - v0), np.maximum(0.034, 0.070 - 0.75 * np.maximum(0, y - 1.405))), v0 + 0.03 - y), 0.02 - P[..., 2]), 0.003)
        if t == "shirt":  # 단추를 푼 앞섶
            d = smax(d, -np.maximum(np.abs(P[..., 0]) - vneck(y), 0.02 - P[..., 2]), 0.003)
        if t == "puffer":
            d = d + 0.0085 * (np.abs(np.sin((y + 0.10 * np.abs(P[..., 0])) * np.pi / 0.082)) ** 0.6 - 0.8) * -1 + 0.003 * noise(P, 60)
        elif t == "robe":
            a = np.arctan2(P[..., 0], P[..., 2])
            d = d + 0.007 * np.sin(a * 11 + 2 * np.sin(y * 5)) * sm(1.15, 0.6, y) + 0.004 * noise(P, 22)
        elif t == "coat":
            a = np.arctan2(P[..., 0], P[..., 2])
            d = d + 0.005 * np.sin(a * 7 + 1.0) * sm(1.0, 0.55, y) + 0.003 * noise(P * [1, 1.8, 1], 24)
        else:
            d = d + 0.0042 * noise(P * [1, 1.9, 1], 30) * (0.5 + sm(1.1, 0.95, y))
        return d

    top.mat = {"knit": 4, "shirt": 6, "cardigan": 5, "overshirt": 7, "sweat": 8}.get(t, 5 if k.get("rib") else None)
    parts.append((top, "#ffffff", TOP, 0.0095, 2.4, "top"))
    if t in ("puffer", "coat"):  # 옷깃
        def collar(P):
            d = np.abs(cone(P, (0, 1.455, -0.006), (0, 1.535, 0.002), 0.079, 0.075, 1.0, 1.05)) - 0.013
            d = smax(d, np.abs(P[..., 1] - 1.503) - 0.037, 0.012)
            return smax(d, -box(P, (0, 1.52, 0.1), (0.016 + 0.018, 0.06, 0.06)), 0.01) if t == "coat" else d

        parts.append((collar, "#f0f0f0", TOP, 0.008, 0.45, "torso"))
    if k.get("me"):
        parts += my_top(t, torso, sleeve, hem, th, fem, k, SH, EL, WR)
    if t in ("puffer", "hoodie") and k.get("hood", True) and not k.get("me"):  # 등 뒤 모자
        parts.append((lambda P: smin(ellipsoid(P, (0, 1.455, -0.125), (0.105, 0.075, 0.05)), both(lambda Q: cone(Q, (0.08, 1.465, -0.09), (0.045, 1.44, 0.075), 0.026, 0.018), P), 0.03), "#f4f4f4", TOP, 0.0085, 0.6, "torso"))
    if t in ("puffer", "suit", "coat") and not k.get("me"):  # 앞 여밈
        parts.append((lambda P: smax(smax(torso(P) - 0.0045, np.abs(P[..., 0] - 0.004) - 0.006, 0.002), np.maximum(-P[..., 2], np.maximum(hem + 0.01 - P[..., 1], P[..., 1] - 1.4)), 0.004), "#6a6a6c", TOP, 0.0065, 0.25, "torso"))
    if (t == "suit" or t == "coat") and not k.get("me"):  # 셔츠·목도리
        c = k.get("inner", "#eeece6")
        parts.append((lambda P: smax(ellipsoid(P, (0, 1.40, 0.02), (0.075, 0.12, 0.098 + th)), np.abs(P[..., 0]) * 2.2 + (1.27 - P[..., 1]) * 1.0, 0.01), c, FIX, 0.008, 0.35, "torso"))
    if k.get("scarf"):
        parts.append((lambda P: smin(np.abs(cone(P, (0, 1.47, 0.0), (0, 1.515, 0.004), 0.083, 0.08)) - 0.022 + 0.004 * noise(P, 60), cone(P, (0.03, 1.45, 0.1), (0.045, 1.25, 0.125), 0.028, 0.032, 1, 0.6), 0.02) + np.maximum(0, np.abs(P[..., 1] - 1.39) - 0.17) * 3, k["scarf"], FIX, 0.0085, 0.6, "torso"))

    # ── 한복 치마·저고리 고름
    if k.get("skirt") == "hanbok":
        def chima(P):
            y = P[..., 1]
            u = np.clip((1.27 - y) / 1.2, 0, 1)
            r = 0.12 + 0.275 * np.sin(u * 1.45) ** 0.85
            a = np.arctan2(P[..., 0], P[..., 2])
            r = r + (0.012 * np.sin(a * 26) * (0.35 + 0.65 * u) + 0.018 * np.sin(a * 5 + 0.6) * u)
            q = np.hypot(P[..., 0], P[..., 2] * 1.08)
            return smax((q - r) * 0.75, np.maximum(0.045 - y, y - 1.285), 0.012)

        parts.append((chima, "#ffffff", BOT, 0.012, 2.4, "skirt"))
        parts.append((lambda P: smin(cone(P, (0.03, 1.27, 0.145), (0.05, 0.92, 0.235), 0.012, 0.017, 1, 0.45), cone(P, (0.03, 1.27, 0.145), (0.01, 1.0, 0.215), 0.012, 0.016, 1, 0.45), 0.006), k.get("ribbon", "#8d2f45"), FIX, 0.006, 0.4, "torso"))
        parts.append((lambda P: smax(torso(P) - 0.006, np.maximum(np.abs(np.abs(P[..., 0]) * 1.0 - (P[..., 1] - 1.27) * 0.32) - 0.012, np.maximum(1.27 - P[..., 1], -P[..., 2])), 0.003), "#f7f4ec", FIX, 0.006, 0.35, "torso"))
    if t == "robe":
        parts.append((lambda P: smax(np.abs(cone(P, (0, 1.2, 0), (0, 1.14, 0), chest + 0.012, chest + 0.012, 1, 0.78)) - 0.006, np.abs(P[..., 1] - 1.17) - 0.012, 0.003), "#7a2f3a", FIX, 0.0065, 0.35, "torso"))
        parts.append((lambda P: smin(smax(np.hypot(P[..., 0], P[..., 2]) - 0.235, np.abs(P[..., 1] - 1.705 + 0.05 * (P[..., 0] ** 2 + P[..., 2] ** 2)) - 0.0055, 0.003), cone(P, (0, 1.71, 0), (0, 1.83, 0), 0.085, 0.066), 0.006), "#17161a", FIX, 0.0075, 0.8, "head"))
    if k.get("skirt") == "short":
        parts.append((lambda P: smax(cone(P, (0, 1.0, -0.004), (0, 0.55, 0), 0.15, 0.225, 1, 0.8) + 0.006 * np.sin(np.arctan2(P[..., 0], P[..., 2]) * 14), 0.60 - P[..., 1], 0.01), "#ffffff", BOT, 0.0095, 0.8, "skirt"))
    if k.get("skirt") == "long":
        parts.append((lambda P: smax(cone(P, (0, 1.0, -0.004), (0, 0.25, 0), 0.15, 0.25, 1, 0.82) + 0.009 * np.sin(np.arctan2(P[..., 0], P[..., 2]) * 12), 0.32 - P[..., 1], 0.01), "#ffffff", BOT, 0.0095, 0.9, "skirt"))

    # ── 시장 상인 (market_people.py)
    if k.get("vest"):
        def vest(P):
            y = P[..., 1]
            d = smax(torso(P) - 0.02, 0.90 - y, 0.012)
            d = smax(d, both(lambda Q: Q[..., 0] - 0.165 - 0.12 * (1.42 - y) * (y > 1.2), P), 0.012)
            d = smax(d, -cone(P, (0, 1.45, 0.012), (0, 1.62, 0.03), 0.07, 0.10), 0.012)
            return d + 0.006 * (0.8 - np.abs(np.sin((y + 0.3 * P[..., 0]) * np.pi / 0.07)) ** 0.6) + 0.006 * (0.8 - np.abs(np.sin((y - 0.3 * P[..., 0]) * np.pi / 0.07)) ** 0.6)

        parts.append((vest, k["vest"], FIX, 0.0085, 1.5, "torso"))
    if k.get("cuffs"):  # 토시
        parts.append((lambda P: both(lambda Q: smax(cone(Q, E0 + (W0 - E0) * 0.1, W0 + [0, 0.03, 0], 0.062, 0.05) + 0.003 * np.sin(((Q - E0) @ (W0 - E0)) * 300), -((Q - E0) @ (W0 - E0)) / 0.25 + 0.02, 0.01), P), k["cuffs"], FIX, 0.0085, 0.8, "sleeve"))
    if k.get("apron"):
        lo_ = k.get("apron_len", 0.52)

        def apron(P):
            y = P[..., 1]
            hull = smin(torso(P) - 0.026, cone(P, (0, 1.05, 0.0), (0, 0.45, 0.02), 0.19, 0.215, 1.0, 0.86), 0.05)
            w = np.where(y > 1.08, 0.105 + 0.35 * np.maximum(0, 1.18 - y), 0.185)
            fold = 0.006 * np.sin(P[..., 0] * 34 + 2 * np.sin(y * 6)) * sm(0.95, 0.6, y)
            d = smax(np.abs(hull + fold - 0.004) - 0.0055, np.maximum(np.maximum(np.abs(P[..., 0]) - w, 0.005 - P[..., 2]), np.maximum(lo_ - y, y - 1.31)), 0.004)
            strap = both(lambda Q: smax(np.abs(torso(P) - 0.028) - 0.005, np.maximum(np.abs(Q[..., 0] - 0.085) - 0.012, np.maximum(1.28 - y, y - 1.5)), 0.003), P)
            belt = smax(np.abs(hull - 0.003) - 0.005, np.abs(y - 1.06) - 0.014, 0.003)
            return np.minimum(d, np.minimum(strap, belt))

        parts.append((apron, k["apron"], FIX, 0.0085, 1.6, "torso"))
    if k.get("kerchief"):  # 머릿수건
        parts.append((lambda P: smin(smax(ellipsoid(P, (0, 1.662, -0.018), (0.102, 0.103, 0.112)) + 0.003 * noise(P, 50), np.maximum(1.655 - P[..., 1] + 0.35 * P[..., 2], -9), 0.006), ellipsoid(P, (0, 1.63, -0.135), (0.035, 0.022, 0.03)), 0.01), k["kerchief"], FIX, 0.0078, 0.8, "head"))
    if k.get("sunhat"):  # 챙 넓은 모자
        parts.append((lambda P: smin(smax(ellipsoid(P, (0, 1.668, -0.012), (0.114, 0.116, 0.126)), 1.675 - P[..., 1], 0.006), smax(np.abs(P[..., 1] - 1.675 + 0.9 * (P[..., 0] ** 2 + (P[..., 2] - 0.02) ** 2)) - 0.0055, np.hypot(P[..., 0], P[..., 2] - 0.02) - 0.185, 0.004), 0.012), k["sunhat"], FIX, 0.0082, 0.9, "head"))
    if k.get("boots"):
        parts.append((lambda P: both(lambda Q: smax(np.minimum(cone(Q, ANK + [0, 0.02, 0], KNEE + [0, -0.06, 0], 0.074, 0.098), cone(Q, (0.104, 0.055, -0.035), (0.112, 0.048, 0.125), 0.054, 0.046)), 0.012 - Q[..., 1], 0.006), P), k["boots"], FIX, 0.0095, 0.9, "leg"))

    # ── 소지품
    if k.get("pack"):
        parts.append((lambda P: smin(box(P, (0, 1.22, -0.225), (0.135, 0.205, 0.075), 0.055), box(P, (0, 1.13, -0.31), (0.1, 0.09, 0.03), 0.028), 0.012), k["pack"], FIX, 0.009, 0.8, "torso"))
        parts.append((lambda P: both(lambda Q: smax(smax(torso(P) - 0.012, np.abs(Q[..., 0] - 0.102) - 0.017, 0.004), 1.12 - P[..., 1], 0.01), P), "#2a2b2e", FIX, 0.0075, 0.5, "torso"))
    if k.get("tote"):
        parts.append((lambda P: smin(box(P, (0.30, 0.93, -0.02), (0.045, 0.13, 0.15), 0.02), np.abs(cone(P, (0.245, 1.1, -0.01), (0.215, 1.42, -0.01), 0.05, 0.03, 0.4, 1.5)) - 0.005, 0.006), k["tote"], FIX, 0.0085, 0.6, "torso"))
    if k.get("cap"):
        parts.append((lambda P: smin(smax(ellipsoid(P, (0, 1.665, -0.01), (0.09, 0.092, 0.104)), 1.668 - P[..., 1], 0.004), smax(ellipsoid(P, (0, 1.672, 0.115), (0.075, 0.012, 0.07)), 0.04 - P[..., 2], 0.004), 0.006), k["cap"], FIX, 0.007, 0.5, "head"))
    if k.get("beanie"):
        parts.append((lambda P: smin(smax(ellipsoid(P, (0, 1.668, -0.012), (0.09, 0.105, 0.105)), 1.668 - P[..., 1], 0.006), smax(np.abs(ellipsoid(P, (0, 1.66, -0.012), (0.091, 0.1, 0.106))) - 0.007, np.abs(P[..., 1] - 1.675) - 0.02, 0.005), 0.005), k["beanie"], FIX, 0.007, 0.5, "head"))
    return parts, dict(SH=SH, EL=EL, WR=WR, sleeve=sleeve, torso=torso, hem=hem, fem=fem)


def my_top(t, torso, sleeve, hem, th, fem, k, SH, EL, WR):
    """내 아바타 옷의 잔손질: 모자·끈·주머니·시보리, 깃·셔츠·넥타이 (human.py)"""
    L = []
    A = lambda f, c, tint, h, w, tag="torso": L.append((f, c, tint, h, w, tag))
    # 목둘레 골지: 너비 w, 두께 a
    # 테를 따라 도는 둥근 단 (얇은 판의 모서리는 톱니처럼 거칠어서)
    bead = lambda P, c, r, dy=0.0: np.hypot(neck_in(P) - c, P[..., 1] - rim(P) - dy) - r
    crewband = lambda P, w, a, off=0.0015: smin(smax(np.abs(torso(P) - off) - a, np.maximum(np.maximum(from_rim(P) - w, P[..., 1] - rim(P) + 0.002), 0.002 - neck_in(P)), 0.004), bead(P, a + 0.0014, a + 0.0020, -0.0025), 0.007)
    # 몸통 겉에 붙은 얇은 판: 두께 a, 앞면만
    skin_ = lambda P, off, a: np.abs(torso(P) - off) - a
    front = lambda P: 0.01 - P[..., 2]
    ax = (WR - EL) / np.linalg.norm(WR - EL)
    if t == "hoodie":
        pts = [(0, 1.408, 0.110, 0.011), (0.040, 1.432, 0.098, 0.015), (0.074, 1.468, 0.052, 0.019), (0.084, 1.492, -0.015, 0.022), (0.066, 1.500, -0.078, 0.025), (0.0, 1.500, -0.108, 0.027)]

        def hood(P):
            def one(Q):
                d = np.full(Q.shape[:-1], 9.0)
                for a, b in zip(pts, pts[1:]):
                    d = smin(d, cone(Q, a[:3], b[:3], a[3], b[3]), 0.010)
                return d

            d = both(one, P)
            bag = ellipsoid(P, (0, 1.405, -0.128), (0.118, 0.112, 0.040))
            d = smin(d, bag, 0.05)
            d = smax(d, -ellipsoid(P, (0, 1.520, -0.096), (0.062, 0.052, 0.022)), 0.012)
            return d + 0.0022 * noise(P, 46)

        A(hood, "#f6f6f6", TOP, 0.0062, 1.5)
        A(lambda P: both(lambda Q: np.minimum(smax(np.hypot(torso(P) - 0.006, Q[..., 0] - 0.030 - 0.02 * (1.40 - P[..., 1])) - 0.0032, np.maximum(1.255 - P[..., 1], np.maximum(P[..., 1] - 1.405, front(P))), 0.001),
            smax(np.hypot(torso(P) - 0.006, Q[..., 0] - 0.033) - 0.0046, np.maximum(1.238 - P[..., 1], np.maximum(P[..., 1] - 1.258, front(P))), 0.001)), P), "#e9e7e2", FIX, 0.0034, 0.45)

        def pocket(P):
            y = P[..., 1]
            w = 0.142 - 0.055 * sm(1.0, 1.10, y)
            return smax(skin_(P, 0.004, 0.0045), np.maximum(np.abs(P[..., 0]) - w, np.maximum(0.955 - y, np.maximum(y - 1.108, front(P)))), 0.004)

        A(pocket, "#fafafa", TOP, 0.006, 0.6)
        rib = lambda P: 0.0016 * np.sin(np.arctan2(P[..., 0], P[..., 2]) * 90)
        A(lambda P: smax(skin_(P, 0.001, 0.0055) + rib(P), np.abs(P[..., 1] - hem - 0.022) - 0.030, 0.004), "#ededed", TOP, 0.0062, 0.9)

        def cuff(P):
            def one(Q):
                s = (Q - WR) @ ax
                a = np.arctan2(Q[..., 0] - WR[0], Q[..., 2] - WR[2])
                q = Q - WR - s[..., None] * ax
                return smax(length(q) - 0.036 * (0.94 if fem else 1) + 0.0010 * np.sin(a * 26), np.abs(s + 0.026) - 0.030, 0.006)

            return both(one, P)

        A(cuff, "#ededed", TOP, 0.0058, 0.5, "top")
    if t == "tee":
        def neckrib(P):
            return crewband(P, 0.015, 0.0034, 0.0012)

        A(neckrib, "#f0f0f0", TOP, 0.0042, 1.3)
    # 목을 두르는 깃: 세운 띠 + 밖으로 접힌 깃. up: 테 위로 솟은 높이, wb·wf: 접힌 너비(뒤·앞), cut(P): 앞이 벌어진 반폭
    def collar(up, wb, wf, cut, off=0.004, th=0.0031, inn=0.0):
        def f(P):
            y, z, n = P[..., 1], P[..., 2], neck_in(P) - inn
            yt, back = rim(P) + up, 9 * (z < 0)
            ct = cut(P) - np.abs(P[..., 0]) - back
            stand = smax(np.abs(n - 0.0056) - 0.0056, np.maximum(np.maximum(y - yt, yt - up - 0.018 - y), ct), 0.002)
            B = smin(n - 0.0100, torso(P) - off, 0.010)
            w = wb + (wf - wb) * sm(-0.02, 0.055, z)
            leaf = smax(np.abs(B) - th, np.maximum(np.maximum(from_rim(P, up) - w, y - yt - 0.001), ct), 0.002)
            return np.minimum(stand, leaf)

        return f

    if t in ("knit", "sweater", "sweat", "cardigan"):
        crew_ = lambda P: crewband(P, 0.026 if t == "knit" else 0.021, 0.0062 if t == "knit" else 0.0044)
        def hemr(P):
            d = smax(skin_(P, 0.001, 0.0055), np.abs(P[..., 1] - hem - 0.024) - 0.032, 0.004)
            return smax(d, -np.maximum(np.abs(P[..., 0]) - ajar(P[..., 1]), -0.01 - P[..., 2]), 0.003) if t == "cardigan" else d

        def cuffr(P):
            def one(Q):
                s = (Q - WR) @ ax
                q = Q - WR - s[..., None] * ax
                return smax(length(q) - {"knit": 0.039, "cardigan": 0.041, "sweat": 0.038}.get(t, 0.0355) * (0.94 if fem else 1), np.abs(s + 0.026) - 0.032, 0.006)

            return both(one, P)

        for f, h, wt, tag in (*([] if t == "cardigan" else [(crew_, 0.0036, 2.4, "torso")]), (hemr, 0.0062, 0.9, "torso"), (cuffr, 0.0058, 0.5, "top")):
            f.mat = 5
            A(f, "#f4f4f4", TOP, h, wt, tag)
        if t == "sweater":
            def shirt_neck(P):  # 스웨터 목 안에서 올라온 셔츠 깃: 세운 띠 + 접힌 잎의 끝은 스웨터 속으로
                y, n = P[..., 1], neck_skin(P)
                yt = rim(P) + 0.021 + 0.10 * np.maximum(P[..., 2], 0)
                ct = 0.0035 + 0.62 * np.maximum(y - rim(P) - 0.002, 0) - np.abs(P[..., 0]) - 9 * (P[..., 2] < 0)
                o = 0.0112 + 0.16 * (yt - y)  # 접힌 겹까지 한 덩이로 (얇은 겹 둘은 성긴 격자에서 찢어짐)
                leaf = smax(np.maximum(n - o, 0.0012 - n), np.maximum(np.maximum(y - yt, yt - 0.038 - y), ct), 0.003)
                w = sm(rim(P) + 0.006, rim(P) - 0.012, y)  # 깃 밑 셔츠 몸판 (스웨터와 목 사이로 살이 안 보이게)
                body = smax(np.abs(neck_skin(P) * (1 - w) + (neck_in(P) + 0.0005) * w - 0.0045) - 0.0036, np.maximum(y - rim(P) - 0.004 - 0.02 * sm(0.0, 0.02, np.abs(P[..., 0])), rim(P) - 0.016 - y), 0.002)
                return smin(leaf, body, 0.002)

            A(shirt_neck, k.get("inner", "#f1f0ec"), FIX, 0.0030, 2.6)
        if t == "sweat":  # 목 안쪽으로 살짝 보이는 흰 티셔츠
            A(lambda P: smin(smax(np.abs(neck_in(P) - 0.0016) - 0.0030, np.abs(P[..., 1] - rim(P) - 0.001) - 0.0085, 0.002), bead(P, 0.0014, 0.0036, 0.0085), 0.002), k.get("inner", "#f3f2ee"), FIX, 0.0030, 1.9)
    if t in ("cardigan", "overshirt"):  # 앞을 풀어 헤침: 안에 흰 티셔츠
        y0 = hem + 0.032
        A(lambda P: smax(torso(P) + 0.0045, np.maximum(np.maximum(np.abs(P[..., 0]) - ajar(P[..., 1]) - 0.028, -0.02 - P[..., 2]), np.maximum(np.maximum(y0 - P[..., 1], P[..., 1] - rim(P) + 0.004), 0.0005 - neck_in(P))), 0.003), k.get("inner", "#f1f0ed"), FIX, 0.0062, 1.3)
        A(lambda P: smin(smax(np.abs(neck_in(P) - 0.0042) - 0.0042, np.maximum(P[..., 1] - rim(P) - 0.001, rim(P) - 0.013 - P[..., 1]), 0.002), bead(P, 0.0036, 0.0046, 0.001), 0.003), k.get("inner", "#f1f0ed"), FIX, 0.0032, 1.9)
        edge = lambda P, w: np.abs(np.abs(P[..., 0]) - ajar(P[..., 1]) - w / 2) - w / 2
        bw = 0.030 if t == "cardigan" else 0.027

        def fband(P):  # 앞단: 목 뒤를 돌아 이어짐 (카디건)
            y = P[..., 1]
            a = smax(skin_(P, 0.0035 if t == "cardigan" else 0.0022, 0.0052 if t == "cardigan" else 0.0036), np.maximum(edge(P, bw), np.maximum(np.maximum(hem - 0.004 - y, y - 1.462), -P[..., 2])), 0.003)
            if t == "cardigan":
                a = np.minimum(a, smax(np.abs(torso(P) - 0.0035) - 0.0052, np.maximum(np.maximum(from_rim(P) - 0.031, y - rim(P) + 0.003), np.maximum(0.0045 - neck_in(P), ajar(y) - np.abs(P[..., 0]) - 9 * (P[..., 2] < 0))), 0.004))
            return a

        fband.mat = 5 if t == "cardigan" else 7
        A(fband, "#f0f0f0", TOP, 0.0040, 2.0)
        n = 5 if t == "cardigan" else 6
        top_ = 1.235 if t == "cardigan" else 1.36
        ys = top_ - (top_ - hem - 0.05) / (n - 1) * np.arange(n)
        btn = lambda P: np.min([np.maximum(np.hypot(P[..., 0] - ajar(y) - bw / 2, P[..., 1] - y) - (0.0095 if t == "cardigan" else 0.0062), np.abs(torso(P) - (0.0105 if t == "cardigan" else 0.0072)) - 0.0020) + 9 * (P[..., 2] < 0) for y in ys], 0)
        btn.mat = 3
        A(btn, k.get("button", "#1d1c1e" if t == "cardigan" else "#4a4a40"), FIX, 0.0030, 0.35)
        # 붙임 주머니: 카디건은 허리 아래 양쪽, 셔츠 재킷은 가슴
        px, py, pw, ph_ = (0.118, 0.985, 0.050, 0.062) if t == "cardigan" else (0.116, 1.268, 0.033, 0.044)
        pok = lambda P: both(lambda Q: np.minimum(smax(skin_(P, 0.0032, 0.0034), np.maximum(np.maximum(np.abs(Q[..., 0] - px) - pw, np.abs(P[..., 1] - py) - ph_), front(P)), 0.004), smax(skin_(P, 0.0052, 0.0040), np.maximum(np.maximum(np.abs(Q[..., 0] - px) - pw - 0.001, np.abs(P[..., 1] - py - ph_ + 0.008) - 0.010), front(P)), 0.003)), P)
        pok.mat = 5 if t == "cardigan" else 7
        A(pok, "#f3f3f3", TOP, 0.0050, 0.9)
    if t == "overshirt":
        col = collar(0.010, 0.044, 0.070, lambda P: ajar(P[..., 1]) - 0.010 + 0.12 * np.maximum(from_rim(P) - 0.03, 0), 0.0055, 0.0034, 0.004)
        col.mat = 7
        A(col, "#f6f6f6", TOP, 0.0034, 2.6)

        def cuffs(P):
            def one(Q):
                s = (Q - WR) @ ax
                q = Q - WR - s[..., None] * ax
                return smax(length(q) - 0.0425 * (0.94 if fem else 1), np.abs(s + 0.020) - 0.030, 0.004)

            return both(one, P)

        cuffs.mat = 7
        A(cuffs, "#f0f0f0", TOP, 0.0055, 0.6, "top")
    if t == "shirt":
        col = collar(0.008, 0.040, 0.066, lambda P: np.maximum(vneck(P[..., 1]) + 0.002, 0.026) + 0.35 * np.maximum(from_rim(P) - 0.03, 0), 0.0048)
        col.mat = 6
        A(col, "#fafafa", TOP, 0.0030, 3.0)
        # 앞섶 속살, 앞단, 단추, 걷어 올린 소매
        A(lambda P: smax(smax(torso(P) + 0.0045 + 0.055 * sm(1.412, 1.462, P[..., 1]), np.abs(P[..., 0]) - vneck(P[..., 1]) - 0.018, 0.002), np.maximum(front(P), np.maximum(VN - 0.03 - P[..., 1], P[..., 1] - 1.462)), 0.003), "#ffffff", SKIN, 0.0055, 0.7)

        def placket(P):
            y = P[..., 1]
            low = smax(skin_(P, 0.0030, 0.0036), np.maximum(np.abs(P[..., 0] - 0.004) - 0.0165, np.maximum(hem + 0.004 - y, np.maximum(y - VN - 0.004, front(P)))), 0.002)
            up = both(lambda Q: smax(skin_(P, 0.0022, 0.0046), np.maximum(np.abs(Q[..., 0] - vneck(y) - 0.0085) - 0.0125, np.maximum(VN - 0.004 - y, np.maximum(y - 1.462, front(P)))), 0.003), P)
            return np.minimum(low, up)

        placket.mat = 6
        A(placket, "#f6f6f6", TOP, 0.0032, 2.2)
        btn = lambda P: np.min([np.maximum(np.hypot(P[..., 0] - 0.004, P[..., 1] - y) - 0.0056, np.abs(torso(P) - 0.0072) - 0.0018) + 9 * (P[..., 2] < 0) for y in VN - 0.012 - 0.088 * np.arange(6)], 0)
        btn.mat = 3
        A(btn, k.get("button", "#e9e4d8"), FIX, 0.0026, 0.35)

        def roll(P):
            def one(Q):
                c = EL + (WR - EL) * 0.30
                s = (Q - c) @ ax
                q = length(Q - c - s[..., None] * ax)
                return np.minimum(smax(np.abs(q - 0.0475 * (0.94 if fem else 1)) - 0.0042, np.abs(s - 0.004) - 0.026, 0.004), smax(np.abs(q - 0.0505 * (0.94 if fem else 1)) - 0.0036, np.abs(s + 0.012) - 0.016, 0.004))

            return both(one, P)

        roll.mat = 6
        A(roll, "#f4f4f4", TOP, 0.0052, 0.9, "top")
    if t == "suit":
        V0 = 1.13 if not fem else 1.15  # 단추 높이
        vx = lambda y: np.minimum(0.004 + 0.27 * np.maximum(0, y - V0), np.maximum(0.034, 0.070 - 0.75 * np.maximum(0, y - 1.405)))  # 앞섶이 벌어진 반폭
        crew = k.get("crew")
        hole = lambda P: neck_in(P) - (0.0005 if crew else -0.004)
        A(lambda P: smax(smax(torso(P) - 0.0035, np.abs(P[..., 0]) - vx(P[..., 1]) - 0.012, 0.002), np.maximum(front(P), np.maximum(V0 - P[..., 1], np.maximum(P[..., 1] - (rim(P) - 0.004 if crew else 1.462), -hole(P)))), 0.003), k.get("inner", "#eeece6"), FIX, 0.0055, 0.9)
        if k.get("turtle"):  # 접어 내린 목폴라
            up = lambda P: 0.040 + 0.25 * np.maximum(P[..., 2], 0)
            rb = lambda P: 0.0004 * np.sin(np.arctan2(P[..., 0], P[..., 2] + 0.01) * 72)
            # 목에 붙은 관 + 한 번 접은 겹 + 어깨로 퍼지는 밑동
            def pol(P):  # 목에 붙은 관(밑동은 어깨 쪽으로 퍼짐) + 한 번 접은 겹
                y, R_ = P[..., 1], rim(P)
                w = sm(R_ + 0.016, R_ - 0.010, y)
                n = neck_skin(P) * (1 - w) + (neck_in(P) + 0.0010) * w
                return smin(smax(np.abs(n - 0.0045) - 0.0040, np.maximum(y - R_ - up(P), R_ - 0.018 - y), 0.004), smax(np.abs(neck_skin(P) - 0.0088) - 0.0036 + rb(P), np.maximum(y - R_ - up(P) + 0.002, R_ + 0.010 - y), 0.004), 0.004)

            A(pol, k["inner"], FIX, 0.0032, 2.2)
        elif crew:
            A(lambda P: smin(smax(np.abs(neck_in(P) - 0.0042) - 0.0042, np.maximum(P[..., 1] - rim(P) - 0.001, rim(P) - 0.013 - P[..., 1]), 0.002), bead(P, 0.0036, 0.0046, 0.001), 0.003), k.get("inner", "#eeece6"), FIX, 0.0036, 1.1)
        gap = 0.030 if fem else 0.006
        scol = collar(0.016, 0.022, 0.066, lambda P: gap + 0.50 * np.maximum(rim(P) + 0.016 - P[..., 1], 0), 0.0030)
        if not crew:
            A(scol, k.get("inner", "#eeece6"), FIX, 0.0033, 2.2)
        if not fem and not crew:  # 넥타이
            A(lambda P: np.minimum(smax(np.abs(torso(P) - 0.007) - 0.0035, np.maximum(np.abs(P[..., 0]) - 0.017 - 0.045 * np.maximum(0, 1.42 - P[..., 1]), np.maximum(V0 - 0.02 - P[..., 1], np.maximum(P[..., 1] - 1.425, front(P)))), 0.003),
                smax(ellipsoid(P, (0, 1.432, 0.098), (0.019, 0.020, 0.016)), P[..., 1] - 1.448, 0.004)), "#3a2230", FIX, 0.0045, 0.5)

        def lapel(P):
            y = P[..., 1]

            def one(Q):
                x = Q[..., 0]
                inn = vx(y)
                w = 0.012 + 0.052 * sm(V0 - 0.01, 1.33, y) - 0.030 * sm(1.345, 1.35, y) + 0.012 * sm(1.36, 1.375, y)
                return smax(np.abs(torso(P) - 0.0055) - 0.0042, np.maximum(np.abs(x - inn - w / 2) - w / 2, np.maximum(V0 - y, np.maximum(y - 1.455, front(P)))), 0.003)

            return both(one, P)

        A(lapel, "#f4f4f4", TOP, 0.0040, 1.8)
        jc = collar(0.002, 0.046, 0.052, lambda P: vx(P[..., 1]) + 0.004, 0.0085, 0.0036, 0.004)
        jcol = lambda P: smax(jc(P), np.maximum(P[..., 2] - 0.085, 1.40 - P[..., 1]), 0.004)  # 겉깃: 목을 돌아 앞깃으로 이어짐
        A(jcol, "#f4f4f4", TOP, 0.0036, 2.2)
        A(lambda P: smax(smax(torso(P) - 0.003, np.abs(P[..., 0] - 0.010) - 0.0025, 0.001), np.maximum(front(P), np.maximum(hem + 0.01 - P[..., 1], P[..., 1] - V0)), 0.002), "#8d8d90", TOP, 0.0045, 0.25)
        A(lambda P: np.minimum(*[np.maximum(np.hypot(P[..., 0] - 0.0, P[..., 1] - y) - 0.0085, np.abs(torso(P) - 0.004) - 0.003) + 9 * (P[..., 2] < 0) for y in (V0 - 0.012, V0 - 0.105)]), "#1c1a1a", FIX, 0.0034, 0.12)
        A(lambda P: both(lambda Q: smax(np.abs(torso(P) - 0.0035) - 0.0028, np.maximum(np.abs(Q[..., 0] - 0.098) - 0.052, np.maximum(np.abs(P[..., 1] - 0.985 + 0.1 * (Q[..., 0] - 0.098)) - 0.019, front(P))), 0.003), P), "#efefef", TOP, 0.0052, 0.5)
    return L


def limbs(P, tag, J):
    """정점마다 [가지, 윗관절, 가운데관절, 끝관절] 0..1"""
    n = len(P)
    out = np.zeros((n, 4))
    right = P[:, 0] > 0
    y = P[:, 1]
    if tag in ("leg", "foot", "skirt"):
        out[:, 0] = np.where(right, 2, 1)
        w1 = sm(0.99, 0.80, y)
        if tag == "leg":
            w1 = w1 * np.where(y > 0.86, sm(0.0, 0.05, np.abs(P[:, 0])), 1)
        if tag == "skirt":
            w1 = 0.5 * sm(0.98, 0.3, y) * np.clip(np.abs(P[:, 0]) / 0.12, 0, 1)
            out[:, 1] = w1
            return out
        out[:, 1] = w1
        out[:, 2] = sm(KNEE[1] + 0.07, KNEE[1] - 0.07, y)
        out[:, 3] = sm(0.13, 0.07, y)
    elif tag == "arm":
        out[:, 0] = np.where(right, 4, 3)
        out[:, 1:4] = 1
    elif tag == "sleeve":
        out[:, 0] = np.where(right, 4, 3)
        out[:, 1:4] = 1
    elif tag == "top":
        Q = P.copy()
        Q[:, 0] = np.abs(Q[:, 0])
        da, dt = J["sleeve"](P), J["torso"](P)
        arm = sm(0.022, -0.022, da - dt)
        ax = (J["EL"] - J["SH"]) / np.linalg.norm(J["EL"] - J["SH"])
        s = (Q - J["SH"]) @ ax
        w1 = arm * sm(-0.05, 0.07, s)
        ax2 = J["WR"] - J["EL"]
        L = np.linalg.norm(ax2)
        w2 = arm * sm(-0.05, 0.05, (Q - J["EL"]) @ (ax2 / L))
        isarm = w1 > 0.02
        out[:, 0] = np.where(isarm, np.where(right, 4, 3), 0)
        out[:, 1], out[:, 2] = w1, w2
        # 긴 옷자락은 다리를 조금 따라감
        low = (~isarm) & (y < 0.95)
        w = 0.5 * sm(0.95, 0.35, y) * np.clip(np.abs(P[:, 0]) / 0.12, 0, 1)
        out[low, 0] = np.where(right[low], 2, 1)
        out[low, 1] = w[low]
        out[low, 2] = 0
    return out


KINDS = {
    "puffer_m": dict(top="puffer", leg=0.078, hair="short", shoe="#e9e7e2", sole="#f4f3ef"),
    "coat_f": dict(top="coat", fem=True, leg=0.062, cuff=0.6, hair="long", scarf="#c9b79a", tote="#4a3a2e", shoe="#2a2422", sole="#1c1a19"),
    "suit_m": dict(top="suit", leg=0.076, hair="short", inner="#f0efec", shoe="#1c1a1a", sole="#111111", tote="#2a2726"),
    "puffer_f": dict(top="puffer", fem=True, hem=0.96, leg=0.082, cuff=0.85, hair="pony", shoe="#f1efea", sole="#ffffff"),
    "hoodie_m": dict(top="hoodie", leg=0.084, cuff=0.8, hair="short", pack="#33383f", shoe="#d9d7d2", sole="#f4f3ef"),
    "hanbok_f": dict(top="jeogori", fem=True, skirt="hanbok", hair="bun", shoe="#f3f0ea", sole="#d8d4ca"),
    "robe_m": dict(top="robe", leg=0.08, hair="short", shoe="#2a2829", sole="#19181a"),
    "dress_f": dict(top="hoodie", fem=True, skirt="long", bare=2, leg=0.052, cuff=0.7, hair="bob", hood=False, shoe="#5a4334", sole="#2f2620"),
    "tourist_m": dict(top="puffer", leg=0.08, hair="short", cap="#3b4a5e", pack="#6e5a3f", shoe="#8a8378", sole="#dcd8ce"),
}
for _k in KINDS.values():  # 팔을 벌린 채 지어 소매가 몸통에 눌어붙지 않게 (walk.mjs의 ARM과 같음)
    _k["spread"] = "all"


def build(name, targets, seed=0):
    """targets: LOD마다 삼각형 수 → [정점·법선·색·무게·번호]"""
    parts, J = make(KINDS[name])
    cut = {"hanbok": 0.24, "long": 0.5}.get(KINDS[name].get("skirt"), {"robe": 0.3, "coat": 0.64}.get(KINDS[name]["top"], 0)) if KINDS[name].get("spread") == "all" else 0
    whole = lambda P: np.min([f(P) for f, *_ in parts if _[3] != "head0"], 0)
    raw = []
    tot = sum(p[4] for p in parts)
    for f, c, tint, h, w, tag in parts:
        lo, hi = [-0.55, 0, -0.42], [0.55, 1.95, 0.42]
        # 성긴 격자로 범위 좁히기
        g = np.stack(np.meshgrid(np.arange(lo[0], hi[0], 0.025), np.arange(lo[1], hi[1], 0.025), np.arange(lo[2], hi[2], 0.025), indexing="ij"), -1)
        ins = np.argwhere(f(g) < 0.03)
        if not len(ins):
            continue
        a = np.array(lo) + ins.min(0) * 0.025 - 0.03
        b = np.array(lo) + ins.max(0) * 0.025 + 0.03
        v, t = nets(f, a, b, h)
        raw.append((f, c, tint, w, tag, v, t))
    lods = []
    for tg in targets:
        V, Nn, C, L, T = [], [], [], [], []
        base = 0
        for f, c, tint, w, tag, v, t in raw:
            if tg < 900 and tag == "head0":
                continue
            v2, t2 = decimate(v, t, max(14, int(tg * w / tot)))
            if cut and tag == "leg":  # 긴 치마·외투 속 다리는 빼 둠 (걸을 때 천 밖으로 비치지 않게)
                t2 = t2[v2[t2, 1].min(1) < cut]
                u_, i_ = np.unique(t2, return_inverse=True)
                v2, t2 = v2[u_], i_.reshape(t2.shape)
            n = grad(f, v2, 0.006)
            ao = occl(whole, v2 + n * 0.004, n) if tag != "head0" else np.ones(len(v2))
            rgb = np.array([int(c[i : i + 2], 16) / 255 for i in (1, 3, 5)])
            # 살: 볼은 조금 붉게, 윗옷 등은 그늘만
            col = np.repeat(rgb[None], len(v2), 0) * (0.35 + 0.65 * ao)[:, None]
            V.append(v2)
            Nn.append(n)
            C.append(np.concatenate([col, np.full((len(v2), 1), tint)], 1))
            w2 = limbs(v2, {"head0": "head"}.get(tag, tag), J)
            if KINDS[name].get("spread") == "all" and tag in ("arm", "sleeve"):  # 손도 벌린 소매 끝으로 (걷는 사람: 걸음 표가 되돌림)
                sd = np.sign(v2[:, :1])
                c_, s_ = np.cos(ARM), np.sin(ARM)
                p_, n_ = v2 * np.concatenate([sd, np.ones((len(v2), 2))], 1) - J["SH"], n * np.concatenate([sd, np.ones((len(v2), 2))], 1)
                f_ = lambda a: np.stack([(a[:, 0] * c_ - a[:, 1] * s_) * sd[:, 0], a[:, 1] * c_ + a[:, 0] * s_, a[:, 2]], 1)
                V[-1], Nn[-1] = f_(p_) + J["SH"] * np.concatenate([sd, np.ones((len(v2), 2))], 1), f_(n_)
            L.append(w2)
            T.append(t2 + base)
            base += len(v2)
        lods.append(dict(pos=np.concatenate(V), nor=np.concatenate(Nn), col=np.concatenate(C), limb=np.concatenate(L), idx=np.concatenate(T)))
    return lods


if __name__ == "__main__":
    import sys, time

    t0 = time.time()
    for n in sys.argv[1:] or KINDS:
        L = build(n, [6000, 1500, 420])
        print(n, [(len(l["pos"]), len(l["idx"])) for l in L], round(time.time() - t0, 1))
        np.savez(f"/tmp/p_{n}.npz", **{f"{k}{i}": v for i, l in enumerate(L) for k, v in l.items()})
