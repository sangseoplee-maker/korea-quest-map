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


def make(kind):
    k = dict(kind)
    fem = k.get("fem", False)
    sw = 0.93 if fem else 1.0  # 어깨 너비
    SH, EL, WR = SHO * [sw, 1, 1], ELB * [sw * 0.98, 1, 1], WRI * [sw * 0.97, 1, 1]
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
            w = WR
            d = cone(Q, w + [0, 0.02, 0], w + [0.004, -0.06, 0.012], 0.026, 0.034, 0.62, 1.0)
            d = smin(d, cone(Q, w + [0.004, -0.06, 0.012], w + [0.0, -0.135, 0.03], 0.032, 0.02, 0.55, 1.0), 0.02)
            return smin(d, cone(Q, w + [-0.004, -0.03, 0.03], w + [-0.012, -0.085, 0.055], 0.012, 0.009), 0.012)

        return both(one, P)

    parts.append((head, "#ffffff", SKIN, 0.0062, 1.3, "head"))
    parts.append((hands, "#ffffff", SKIN, 0.0075, 0.55, "arm"))
    # 눈·눈썹·입술
    parts.append((lambda P: both(lambda Q: ellipsoid(Q, (0.031, 1.6195, 0.0785), (0.0135, 0.0058, 0.0085)), P), "#1b1614", FIX, 0.0035, 0.12, "head0"))
    hc = "#ffffff"
    parts.append((lambda P: both(lambda Q: cone(Q, (0.016, 1.6425, 0.0885), (0.047, 1.6445, 0.0745), 0.0034, 0.0026), P), "#2a211d", FIX, 0.003, 0.1, "head0"))
    parts.append((lambda P: ellipsoid(P, (0, 1.5535, 0.0805), (0.021, 0.0062, 0.0085)), "#b4635a" if fem else "#a56a5c", FIX, 0.0035, 0.1, "head0"))

    # ── 머리카락
    style = k.get("hair", "short")

    def hair(P):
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

    # ── 다리
    bw = k.get("leg", 0.075)

    def legs(P):
        def one(Q):
            d = cone(Q, HIP + [0, 0.0, -0.004], KNEE, bw + 0.012, bw * 0.78, 1, 1.05)
            d = smin(d, cone(Q, KNEE, ANK + [0, 0.02, 0], bw * 0.76, bw * k.get("cuff", 0.66), 1, 1.05), 0.04)
            return d

        d = smin(both(one, P), ellipsoid(P, (0, 0.97, -0.012), (0.158 if fem else 0.152, 0.125, 0.112)), 0.03)
        y = P[..., 1]
        fold = 0.0045 * noise(P * [1, 2.2, 1], 34) * (sm(0.62, 0.5, y) * sm(0.38, 0.5, y) + sm(0.24, 0.12, y) + 0.35)
        d = d + fold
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

    parts.append((shoes, k.get("shoe", "#2b2a2c"), FIX, 0.008, 0.45, "foot"))
    parts.append((sole, k.get("sole", "#dcdad4"), FIX, 0.008, 0.25, "foot"))

    # ── 윗옷
    t = k["top"]
    th = {"puffer": 0.034, "coat": 0.02, "suit": 0.014, "hoodie": 0.018, "tee": 0.004, "jeogori": 0.012, "robe": 0.02}[t]
    hem = {"puffer": k.get("hem", 0.87), "coat": 0.47, "suit": 0.83, "hoodie": 0.89, "tee": 0.92, "jeogori": 1.2, "robe": 0.16}[t]
    chest, waist, hipw = (0.142, 0.112, 0.152) if fem else (0.158, 0.138, 0.146)

    def torso(P):
        d = ellipsoid(P, (0, 1.30, -0.004), (chest + th, 0.175, 0.108 + th * 0.9))
        lo = max(0.9, hem - 0.02)  # 짧은 옷은 밑단 아래까지 곧게 내려 잘라야 밑단이 반듯함
        d = smin(d, cone(P, (0, 1.12, 0), (0, min(0.98, lo), -0.006), waist + th, hipw + th, 1.0, 0.74), 0.09)
        if hem >= 0.85:
            d = smin(d, cone(P, (0, 0.99, -0.004), (0, hem - 0.2, -0.004), hipw + th, hipw + th * 0.8, 1.0, 0.76), 0.05)
        d = smin(d, both(lambda Q: cone(Q, (0.045, 1.47, -0.018), SH + [-0.022, -0.012, 0], 0.045, 0.052 + th * 0.5), P), 0.06)
        if fem and t != "puffer":
            d = smin(d, both(lambda Q: ellipsoid(Q, (0.062, 1.285, 0.082), (0.06, 0.06, 0.045 + th)), P), 0.04)
        if hem < 0.85:  # 긴 옷자락
            r = {"coat": 0.215, "robe": 0.27, "suit": 0.175}[t] + (0.0 if not fem else 0.005)
            d = smin(d, cone(P, (0, 0.98, -0.004), (0, hem - 0.12, 0.0), hipw + th * 0.9, r, 1.0, 0.78), 0.06)
        return d

    def sleeve(P):
        r0, r1, r2 = {
            "puffer": (0.062, 0.058, 0.049), "coat": (0.058, 0.052, 0.05), "suit": (0.056, 0.049, 0.043), "hoodie": (0.056, 0.051, 0.042),
            "tee": (0.05, 0.045, 0.04), "jeogori": (0.056, 0.074, 0.052), "robe": (0.062, 0.095, 0.12),
        }[t]
        if fem:
            r0, r1, r2 = r0 * 0.92, r1 * 0.93, r2 * 0.95

        def one(Q):
            d = cone(Q, SH, EL, r0, r1)
            e = WR + [0, 0.028, 0] if t != "tee" else EL + [0, 0.02, 0]
            d = smin(d, cone(Q, EL, e, r1, r2, 0.75 if t == "robe" else 1, 1), 0.035)
            ax = (WR - EL) / np.linalg.norm(WR - EL)
            return smax(d, (Q - (e + ax * 0.018)) @ ax, 0.008)

        return both(one, P)

    def top(P):
        y = P[..., 1]
        d = smin(smax(torso(P), hem - y, 0.012), sleeve(P), 0.028)
        # 목둘레
        d = smax(d, -cone(P, (0, 1.45, 0.012), (0, 1.62, 0.03), 0.062, 0.085), 0.012)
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

    parts.append((top, "#ffffff", TOP, 0.0095, 2.4, "top"))
    if t in ("puffer", "coat"):  # 옷깃
        def collar(P):
            d = np.abs(cone(P, (0, 1.455, -0.006), (0, 1.535, 0.002), 0.079, 0.075, 1.0, 1.05)) - 0.013
            d = smax(d, np.abs(P[..., 1] - 1.503) - 0.037, 0.012)
            return smax(d, -box(P, (0, 1.52, 0.1), (0.016 + 0.018, 0.06, 0.06)), 0.01) if t == "coat" else d

        parts.append((collar, "#f0f0f0", TOP, 0.008, 0.45, "torso"))
    if t in ("puffer", "hoodie") and k.get("hood", True):  # 등 뒤 모자
        parts.append((lambda P: smin(ellipsoid(P, (0, 1.455, -0.125), (0.105, 0.075, 0.05)), both(lambda Q: cone(Q, (0.08, 1.465, -0.09), (0.045, 1.44, 0.075), 0.026, 0.018), P), 0.03), "#f4f4f4", TOP, 0.0085, 0.6, "torso"))
    if t in ("puffer", "suit", "coat"):  # 앞 여밈
        parts.append((lambda P: smax(smax(torso(P) - 0.0045, np.abs(P[..., 0] - 0.004) - 0.006, 0.002), np.maximum(-P[..., 2], np.maximum(hem + 0.01 - P[..., 1], P[..., 1] - 1.4)), 0.004), "#6a6a6c", TOP, 0.0065, 0.25, "torso"))
    if t == "suit" or t == "coat":  # 셔츠·목도리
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
    return parts, dict(SH=SH, EL=EL, WR=WR, sleeve=sleeve, torso=torso, hem=hem)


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


def build(name, targets, seed=0):
    """targets: LOD마다 삼각형 수 → [정점·법선·색·무게·번호]"""
    parts, J = make(KINDS[name])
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
            n = grad(f, v2, 0.006)
            ao = occl(whole, v2 + n * 0.004, n) if tag != "head0" else np.ones(len(v2))
            rgb = np.array([int(c[i : i + 2], 16) / 255 for i in (1, 3, 5)])
            # 살: 볼은 조금 붉게, 윗옷 등은 그늘만
            col = np.repeat(rgb[None], len(v2), 0) * (0.35 + 0.65 * ao)[:, None]
            V.append(v2)
            Nn.append(n)
            C.append(np.concatenate([col, np.full((len(v2), 1), tint)], 1))
            L.append(limbs(v2, {"head0": "head"}.get(tag, tag), J))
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
