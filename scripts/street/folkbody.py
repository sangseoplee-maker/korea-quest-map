"""걸어보기 행인의 몸: 참고 사진 여섯 장(온몸)에서 잰 옷 윤곽으로 윗옷·바지·신발을 짓고, 그 사진을 그대로 옷감으로 입힘.
  앞은 사진 그대로, 뒤는 앞을 뒤집어 단추·주머니·속옷을 지우고 같은 옷감으로 채운 것. 소매·바지통은 앞 그림이 뒤로 접혀 돌아감.
  자리는 걸음 표(walk.pack)의 쉬는 자세(팔은 people.py처럼 ARM만큼 벌림). 사진 화소 y → 높이는 사람마다 `ys`로 잇댐."""
import os, sys
import numpy as np
from scipy import ndimage as ni
from PIL import Image, ImageDraw
import people
from people import ARM, SHO, ELB, WRI, KNEE, ANK, sm

KX = 0.00283  # 사진 한 화소(514×666 칸)의 윗몸 너비
KL = 0.00272  # 바지
REF = os.environ.get("FOLK", "") + "/../ref"

lin = lambda c: np.where(c <= 0.04045, c / 12.92, ((np.maximum(c, 0) + 0.055) / 1.055) ** 2.4)
srgb = lambda c: np.where(c <= 0.0031308, c * 12.92, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - 0.055)
lum = lambda c: c @ np.array([0.2126, 0.7152, 0.0722])

# ───────── 사진에서 잰 값 (514×666 칸의 화소. 왼쪽 = 보는 사람 쪽 왼쪽 = 모형 −x)
F = lambda *a: list(a)
WHO = {
    "f1": dict(fem=True, box=(155, 50), ys=[(150, 1.575), (171, 1.512), (181, 1.455), (302, 1.03), (362, 0.880), (392, 0.80), (510, 0.50), (612, 0.085), (652, 0.0)], cx=256.5,
        L=[(170, 200), (200, 197), (300, 198), (345, 197), (364, 196)], R=[(170, 313), (200, 316), (300, 315), (345, 316), (364, 317)],
        neck=[(229, 170), (234, 174.5), (243, 180), (257, 183), (270, 180), (279, 174.5), (284, 170)], rim=1.516, mirror=True,
        openL=[(168, 226), (200, 231), (220, 235.5), (237, 240.5), (300, 241), (337, 240.5), (366, 237)], openR=[(168, 287), (200, 282), (220, 277.5), (237, 272.5), (300, 272), (337, 272.5), (366, 276)], lift=0.011,
        inner=301, hem=[(196, 363), (237, 364.5), (276, 364.5), (317, 363)],
        arm=[(182, 183, 203), (190, 181, 200), (210, 174, 197), (240, 169, 200), (270, 166, 197.5), (300, 165, 199.5), (330, 167.5, 197.5), (350, 169, 196), (370, 173, 200), (384, 177, 202)],
        legL=[(300, 197, 256), (370, 196, 256), (400, 195.5, 255), (420, 196, 253), (460, 198, 251), (500, 200, 251), (540, 201, 250), (580, 204, 251), (615, 208.5, 252)],
        legR=[(300, 257, 317), (370, 257, 317), (400, 257, 316), (420, 258, 314.5), (460, 259, 311), (500, 259, 308.5), (540, 257, 306), (580, 257, 302), (615, 260, 299)],
        shoe=(259, 300, 612, 652), wear="card", tone=(262, 300, 480, 40)),
    "f2": dict(fem=True, box=(160, 60), ys=[(160, 1.560), (172, 1.512), (187, 1.452), (315, 1.025), (382, 0.862), (402, 0.80), (510, 0.50), (603, 0.095), (656, 0.0)], cx=258,
        L=[(170, 200), (220, 199), (250, 203), (300, 201.5), (340, 197.5), (392, 198)], R=[(170, 316), (220, 316), (250, 315), (300, 314), (340, 317), (372, 319)],
        neck=[(236, 160), (241, 166), (250, 169.5), (259, 170), (268, 168.5), (275, 164), (279, 158)], rim=1.552,
        openL=[(160, 239.5), (190, 239.5), (270, 238.5), (290, 239), (325, 237.5), (355, 234.5), (372, 231.5), (396, 224)], openR=[(160, 277), (190, 277), (245, 274), (275, 271.5), (310, 272), (340, 276), (362, 284), (376, 292)], lift=0.013,
        inner=318, hem=[(197, 391), (214, 391.5), (222, 389), (228, 380), (232, 368), (284, 362), (292, 376), (301, 380), (312, 374), (319, 366)],
        arm=[(188, 191, 206), (200, 189.5, 206), (220, 186.5, 200), (240, 181, 201), (270, 177.5, 203.5), (300, 174.5, 202), (330, 173, 199), (360, 173, 196), (376, 172.5, 196)],
        legL=[(300, 198, 257), (385, 198, 258), (400, 200, 258.5), (420, 204, 257.5), (450, 209.5, 256), (480, 214.5, 256.5), (510, 218, 255.5), (550, 221, 257.5), (597, 226, 259)],
        legR=[(300, 258, 318), (385, 258.5, 318), (400, 259.5, 318.5), (430, 264, 318.5), (450, 269, 318.5), (480, 274, 317), (510, 279.5, 320), (540, 284, 323), (570, 289, 325), (603, 295, 326.5)],
        shoe=(298, 338, 604, 657), wear="blazer", patch=(204, 216, 335, 375)),
    "f3": dict(fem=True, box=(160, 60), ys=[(160, 1.570), (177, 1.515), (195, 1.452), (315, 1.03), (371, 0.886), (403, 0.80), (510, 0.50), (600, 0.092), (652, 0.0)], cx=252.5,
        L=[(170, 199), (230, 198), (260, 201), (290, 202), (310, 196), (345, 194.5), (372, 194.5)], R=[(170, 307), (230, 307), (300, 308), (345, 311), (372, 311)],
        neck=[(231, 170), (235, 183), (240, 194), (246, 200), (253, 202), (260, 199.5), (267, 191), (273, 180), (277, 168)], rim=1.545, rimb=1.536, half=(214, 272), legs=True,
        hem=[(194, 370.5), (230, 373), (270, 372), (311, 370)],
        arm=[(196, 194, 208), (205, 191, 203), (220, 186, 199), (250, 180, 200), (280, 176, 201.5), (310, 173, 196), (340, 171, 194), (365, 169, 193.5), (386, 174, 194)],
        legL=[(300, 195, 252), (375, 194, 252), (400, 195.5, 252.5), (420, 199.5, 252), (450, 205, 252.5), (480, 209.5, 252), (510, 213, 251), (530, 214, 252), (560, 219.5, 254), (597, 225, 254.5)],
        legR=[(300, 253, 314), (375, 253, 314), (400, 253.5, 314.5), (430, 257, 311.5), (460, 261, 310.5), (490, 266, 310.5), (520, 271, 313.5), (560, 276, 315.5), (602, 279.5, 314.5)],
        shoe=(283, 317, 604, 652), wear="zip", hip=True),
    "m1": dict(box=(155, 50), ys=[(146, 1.575), (160, 1.514), (181, 1.455), (300, 1.04), (364, 0.872), (415, 0.79), (510, 0.50), (607, 0.085), (652, 0.0)], cx=257,
        L=[(160, 200), (210, 200.5), (275, 204), (320, 199.5), (364, 201)], R=[(160, 316), (230, 315.5), (290, 315), (330, 312), (364, 309)],
        neck=[(233, 146), (237, 153), (242, 165), (254, 177), (267, 165), (277, 152), (280, 144)], rim=1.560, rimb=1.537, base=(230, 285),
        hem=[(201, 361), (225, 364), (260, 364.5), (290, 361), (309, 355)],
        arm=[(182, 188, 204), (200, 181, 198), (220, 176, 200), (250, 170, 205), (275, 168, 202), (300, 167, 199), (330, 168, 197.5), (350, 171, 196.5), (369, 175.5, 197.5)],
        legL=[(300, 201, 256), (370, 201, 256), (410, 200.5, 255.5), (430, 202, 253.5), (450, 203.5, 251), (480, 207.5, 248), (510, 209.5, 248), (550, 210.5, 249), (580, 214, 249.5), (603, 217, 251)],
        legR=[(300, 257, 315), (370, 257, 315), (410, 257, 315), (430, 261, 314), (450, 264.5, 312.5), (480, 269, 311), (505, 272, 311), (550, 273, 311), (580, 273.5, 309), (606, 277, 307.5)],
        shoe=(274, 317, 607, 655), wear="knit"),
    "m2": dict(box=(155, 60), ys=[(150, 1.575), (171, 1.514), (199, 1.452), (315, 1.03), (388, 0.852), (430, 0.79), (515, 0.50), (606, 0.085), (652, 0.0)], cx=256,
        L=[(170, 197), (220, 196), (270, 198.5), (310, 199.5), (350, 196), (396, 198)], R=[(170, 317), (220, 317), (280, 317), (320, 316), (350, 312), (390, 310.5)],
        neck=[(233, 168), (234, 180), (238, 191), (246, 197.5), (255, 199), (264, 197), (272, 190), (277, 180), (278, 166)], rim=1.545, rimb=1.536,
        openL=[(160, 230.5), (185, 232), (212, 235), (250, 235), (280, 232.5), (320, 231), (362, 227.5), (398, 226)], openR=[(160, 280), (182, 280), (201, 280.5), (215, 268), (232, 262.5), (270, 263.5), (300, 266.5), (337, 272.5), (367, 278.5), (392, 286)], lift=0.012,
        inner=383, hem=[(198, 389.5), (212, 394), (226, 396.5), (286, 390), (298, 384), (311, 371)],
        arm=[(202, 193, 209), (210, 187, 200), (220, 182, 196), (250, 176, 198), (280, 172, 198.5), (310, 168.5, 198.5), (340, 167.5, 195.5), (360, 168, 194), (387, 174, 197)],
        legL=[(300, 199, 256), (385, 198.5, 256), (420, 199, 256.5), (440, 201, 255), (460, 203, 251.5), (480, 205.5, 249.5), (500, 206, 246), (525, 206, 246), (550, 209, 246), (580, 211, 247.5), (606, 214.5, 246)],
        legR=[(300, 257, 316), (385, 257, 316.5), (420, 257, 316), (450, 261, 314), (480, 267.5, 309.5), (505, 271.5, 309.5), (540, 272.5, 310), (570, 272.5, 310), (607, 276.5, 306.5)],
        shoe=(275, 314, 609, 652), wear="shirt", patch=(243, 262, 205, 214)),
    "m3": dict(box=(155, 60), ys=[(150, 1.570), (170, 1.514), (193, 1.452), (315, 1.03), (376, 0.882), (420, 0.79), (515, 0.50), (607, 0.085), (651, 0.0)], cx=256,
        L=[(165, 198), (220, 198), (270, 203), (300, 203), (330, 199), (378, 199)], R=[(165, 311), (220, 310.5), (270, 310.5), (320, 312.5), (350, 313), (378, 312)],
        neck=[(231, 167), (234, 175), (241, 184), (250, 188.5), (257, 189), (266, 187.5), (276, 181), (283, 171), (285, 166)], rim=1.516,
        hem=[(199, 372), (228, 377), (260, 378), (290, 376), (312, 372)], half=(180, 262), legs=True,
        arm=[(194, 188, 206), (200, 184, 199), (220, 177.5, 198.5), (250, 172, 201.5), (280, 169.5, 202), (310, 167.5, 200.5), (340, 167.5, 198), (360, 170, 197), (386, 175, 196)],
        legL=[(300, 199, 256), (380, 198.5, 256), (420, 198, 256), (440, 198.5, 253.5), (470, 202.5, 248.5), (500, 204, 243.5), (525, 202, 243), (560, 204.5, 244), (590, 206.5, 245), (606, 209, 240)],
        legR=[(300, 257, 315), (380, 257, 315), (420, 257, 315), (440, 261, 315), (470, 266.5, 314), (500, 272.5, 311.5), (530, 275, 313), (560, 274, 313), (590, 274, 310), (607, 277.5, 309)],
        shoe=(277, 319, 608, 652), wear="sweat"),
}

# 그림 한 장(1024×1152)의 칸: 머리 0~624 · 긴 머리 624~1024 (위 512) / 앞판 · 뒤판 · 소매 · 바지·신발
AW, AH = 1024, 1152
CELL = dict(front=(0, 512, 384, 640), back=(384, 512, 256, 640), sleeve=(640, 512, 128, 640), legs=(768, 512, 256, 512), shoe=(768, 1024, 144, 128), sw=(912, 1024, 112, 128))
SW = {k: i for i, k in enumerate(("hand", "sole", "dark", "sock"))}  # 한 빛깔 칸 (28 화소씩)


def at(tab, y, k=1):
    t = np.array(tab, float)
    return np.interp(y, t[:, 0], t[:, k])


def smooth_at(tab, y, k=1):
    """꺾임이 안 보이게 살짝 둥글린 잇기"""
    d = np.linspace(-9, 9, 7)
    return np.mean([at(tab, np.asarray(y) + e, k) for e in d], 0)


class Body:
    def __init__(s, i):
        s.i, s.d = i, WHO[i]
        d = s.d
        im = np.asarray(Image.open(os.path.join(REF, i + "b4.png")).convert("RGB"), np.float32) / 255
        s.im = lin(im)
        s.box = d["box"]
        s.H, s.W = s.im.shape[:2]
        m = np.load(os.path.join(REF, "..", "npz", f"seg-{i}b.npz"))["m"].astype(np.float32) / 255
        if m.shape[:2] != (s.H, s.W):
            m = np.stack([ni.zoom(m[..., k], (s.H / m.shape[0], s.W / m.shape[1]), order=1) for k in range(m.shape[2])], -1)
        s.seg = m
        s.fem = d.get("fem", False)
        s.sw = 0.93 if s.fem else 1.0
        s.X = (np.arange(s.W) + 0.5) / 4 + s.box[0]
        s.Y = (np.arange(s.H) + 0.5) / 4 + s.box[1]
        y = np.array(d["ys"], float)
        s.y2h = lambda q: np.interp(q, y[:, 0], y[:, 1])
        s.h2y = lambda h: np.interp(-np.asarray(h, float), -y[:, 1], y[:, 0])

    # ───────── 그림
    def garment(s):
        """옷별로 가림판을 만들고 남은 자리를 채운 앞판·뒤판·소매·바지"""
        d, im = s.d, s.im
        XX, YY = np.meshgrid(s.X, s.Y)
        L, R = at(d["L"], YY), at(d["R"], YY)
        nk = np.interp(XX, *np.array(d["neck"], float).T)
        inn = lambda a, b, e=1.2: (XX > a + e) & (XX < b - e)
        hair = ni.maximum_filter(s.seg[..., 1], 9) > 0.25
        skin = ni.maximum_filter(np.maximum(s.seg[..., 2], s.seg[..., 3]), 5) > 0.4
        shoulder = np.interp(XX, [d["neck"][0][0], d["neck"][0][0] + 0.1, d["neck"][-1][0], d["neck"][-1][0] + 0.1], [0, 0, 0, 0])
        arm = np.array(d["arm"], float)
        tipL = (arm[0, 1], arm[0, 0])
        # 어깨선 위는 배경
        nl, nr = d["neck"][0], d["neck"][-1]
        mirx = 2 * d["cx"] - XX
        top_ = np.interp(XX, [tipL[0], nl[0], nr[0], 2 * d["cx"] - tipL[0]], [tipL[1] + 1, nl[1] + 1.5, nr[1] + 1.5, tipL[1] + 1])
        hem = np.interp(XX, *np.array(d["hem"], float).T)
        good = inn(L, R) & (YY > np.maximum(top_, nk + 1.0)) & (YY < hem - 1.5) & (s.seg[..., 0] < 0.5)
        if "openL" in d:
            ol, or_ = at(d["openL"], YY), at(d["openR"], YY)
            mid = (XX > ol) & (XX < or_)
            good &= ~(mid & (YY > d["inner"] - 1.5))
        else:
            mid = np.zeros_like(good)
        if s.i == "f3":
            good &= ~(skin & (YY > 330))
        if s.i == "m1":
            good &= ~((XX > 276.5 + (YY - 149) * 0.9) & (YY < 160)) & ~((XX < 235.5 - (YY - 150) * 0.55) & (YY < 162))
        if d.get("wear") != "blazer":
            good &= ~(hair & (YY < 245))
        else:
            good &= ~(hair & (YY < 182) & ~mid)
        c = im.copy()
        if d.get("mirror"):  # f1: 머리카락·손이 가린 오른쪽은 왼쪽을 뒤집어
            ml = ni.map_coordinates
            Jx = (mirx - s.box[0]) * 4 - 0.5
            Jy = (YY - s.box[1]) * 4 - 0.5
            flip = np.stack([ml(im[..., k], [Jy, Jx], order=1, mode="nearest") for k in range(3)], -1)
            gf = ml(good.astype(np.float32), [Jy, Jx], order=1, mode="constant") > 0.6
            keep = mid & (YY > 238) & (XX < 270) & (YY < d["inner"])
            t = np.where(keep, 0, sm(d["cx"] - 1.5, d["cx"] + 1.5, XX))[..., None]
            t2 = ni.gaussian_filter(np.where(keep | (XX < d["cx"]), 0.0, 1.0), 5)[..., None]
            c = c * (1 - t2) + flip * t2
            good = np.where(t2[..., 0] > 0.5, gf, good)
            # 단추는 사진의 것을 옮겨 닮
            for by in (246, 283, 320, 352):
                sx, sy = (287.0, 352.5) if by > 300 else (288.0, 248.5)
                X1, Y1 = float(at(d["openR"], by)) + 6.5, by
                r = np.hypot(XX - X1, YY - Y1)
                src = np.stack([ml(im[..., k], [(YY - Y1 + sy - s.box[1]) * 4 - 0.5, (XX - X1 + sx - s.box[0]) * 4 - 0.5], order=1, mode="nearest") for k in range(3)], -1)
                w = sm(4.6, 3.8, r)[..., None]
                c = c * (1 - w) + src * w
        if "mirrorBelow" in d:  # f3: 주머니에 건 손
            y0, x0 = d["mirrorBelow"]
            Jx, Jy = (mirx - s.box[0]) * 4 - 0.5, (YY - s.box[1]) * 4 - 0.5
            flip = np.stack([ni.map_coordinates(im[..., k], [Jy, Jx], order=1, mode="nearest") for k in range(3)], -1)
            t = (sm(y0 - 4, y0 + 4, YY + (XX - x0) * 0.35) * sm(x0 - 3, x0 + 3, XX))[..., None]
            c = c * (1 - t) + flip * t
            pass
        if "half" in d:  # 햇빛이 센 오른쪽은 왼쪽을 뒤집어
            y0, x0 = d["half"]
            Jx, Jy = (mirx - s.box[0]) * 4 - 0.5, (YY - s.box[1]) * 4 - 0.5
            flip = np.stack([ni.map_coordinates(im[..., k], [Jy, Jx], order=1, mode="nearest") for k in range(3)], -1)
            t = (sm(y0 - 6, y0 + 10, YY) * sm(x0 - 4, x0 + 4, XX))[..., None]
            c = c * (1 - t) + flip * t
            gf = ni.map_coordinates(good.astype(np.float32), [Jy, Jx], order=1, mode="constant") > 0.6
            good = np.where(t[..., 0] > 0.5, gf, good)
        # 빛 얼룩 고르기
        main = good & ~mid
        c = s.even(c, main, 26 if not d.get("sun") else 9, 0.62 if not d.get("sun") else 0.8)
        if mid.any():
            c = s.even(c, good & mid, 26, 0.5)
        s.main_med = np.median(c[main], 0)
        # 물들일 수 있는 자리: 겉옷 빛깔과 가까운 화소
        q = np.log(np.maximum(c, 1e-4)) - np.log(np.maximum(s.main_med, 1e-4))
        chroma = np.abs(q - q.mean(-1, keepdims=True)).max(-1)
        lo = lum(c) / lum(s.main_med)
        tint = np.ones_like(XX, dtype=bool)
        if d["wear"] == "knit":
            tint = lo < 6
        if d["wear"] == "sweat":
            tint = ~((lo > 1.55) & (YY < nk + 5))
        if d["wear"] == "zip":
            tint = (chroma < 0.65) & (lo < 3.2)
            tint = ni.median_filter(tint, 9)
        tint = tint & ~mid
        if mid.any():
            good_l, good_r = good & ~(mid | (XX > d["cx"])), good & ~(mid | (XX < d["cx"]))
        s.front = s.fill(c, good, mid)
        s.tint = np.where(mid, 0.0, tint.astype(np.float32))
        s.mid = mid
        s.back_(c, good, main, XX, YY, L, R)
        # 소매
        a = lambda k: at(d["arm"], YY, k)
        cuff = d["arm"][-1][0]
        g = inn(a(1), a(2), 1.4) & (YY > arm[0, 0] + 1) & (YY < cuff - 1) & (s.seg[..., 0] < 0.5)
        g &= ~(hair & (YY < 240)) if s.i == "f1" else True
        g &= XX < a(2) - 1.4 - 2.2 * sm(arm[0, 0] + 52, arm[0, 0] + 30, YY)
        sl = s.even(im.copy(), g, 12, 0.9, lum(s.main_med))
        k = s.main_med / np.maximum(np.median(sl[g], 0), 1e-4)
        k = lum(s.main_med) / lum(np.median(sl[g], 0)) * (k / lum(k)) ** 0.6
        s.sleeve = s.fill(sl * k, g)
        # 바지
        ll, lr = [lambda k, t=d[n]: at(t, YY, k) for n in ("legL", "legR")]
        hy = max(d["legL"][-1][0], d["legR"][-1][0])
        gl = inn(ll(1), ll(2), 1.3) & (YY < d["legL"][-1][0] - 1.5)
        gr = inn(lr(1), lr(2), 1.3) & (YY < d["legR"][-1][0] - 1.5)
        vis = YY > hem + 2.5
        im_ = im.copy()
        if "inner" in d:
            vis |= (XX > at(d["openL"], YY) + 1.5) & (XX < at(d["openR"], YY) - 1.5) & (YY > d["inner"] + 2.5)
        if s.i == "f1":
            vis &= ~((XX > 266) & (YY < 366) & (YY > 285)) & ~((XX < 206) & (YY < 416))
        if s.i == "f3":
            vis &= ~((XX > 262) & (YY < 398))
        if s.i == "m3":
            vis &= ~((XX > 298) & (YY < 428))
        hy_ = d["legL"][0][0]
        g = (gl | gr | ((YY < 412) & inn(ll(1), lr(2), 1.5))) & vis & ~skin & (s.seg[..., 0] < 0.6)
        if d.get("legs"):  # 햇빛이 센 오른 다리는 왼 다리를 뒤집어
            m = lambda a, o: ni.map_coordinates(a, [(YY - s.box[1]) * 4 - 0.5, (tx - s.box[0]) * 4 - 0.5], order=1, mode=o)
            w = np.clip((XX - lr(1)) / np.maximum(lr(2) - lr(1), 1), -0.1, 1.1)
            cr = d["ys"][5][0]
            tx = np.where(YY > cr - 4, ll(2) - w * (ll(2) - ll(1)), 2 * d["cx"] - XX)
            t = sm(d["cx"] - 1, d["cx"] + 1, XX)[..., None]
            flip = np.stack([m(im[..., k], "nearest") for k in range(3)], -1)
            gf = m(g.astype(np.float32), "constant") > 0.6
            im_ = im * (1 - t) + flip * t
            g = np.where(t[..., 0] > 0.5, gf, g)
        lg = s.even(im_, g, 34 if s.i != "m3" else 12, 0.5 if s.i != "m3" else 0.75)
        s.leg_med = np.median(lg[g], 0)
        s.legs = s.fill(lg, g)
        # 신발: 배경을 지움
        x0, x1, y0, y1 = d["shoe"]
        g = (XX > x0) & (XX < x1) & (YY > y0 + 1) & (YY < y1) & (ni.minimum_filter(1 - s.seg[..., 0], 7) > 0.5)
        s.shoe = s.fill(im.copy(), g)
        s.sole = np.array([0.02, 0.018, 0.017]) if s.i in ("f2", "m1") else np.array([0.78, 0.77, 0.74])
        # 손 빛깔
        return s

    def even(s, c, g, sig, k, to=None, keep=True):
        """옷 한 벌 안의 큰 밝기 얼룩을 k만큼 펴기 (sig: 화소). 흰 깃처럼 훨씬 밝은 자리는 빼고"""
        if g.sum() < 50:
            return c
        bright = ni.binary_dilation((lum(c) > 3.2 * np.median(lum(c)[g])) & g, iterations=2)
        if not keep:
            bright[:] = False
        g = g & ~bright
        l = np.log(np.maximum(lum(c), 2e-4))
        S = 4  # 줄여서 흐리기
        gl = lambda a: ni.zoom(ni.gaussian_filter(a[::S, ::S], sig), (a.shape[0] / a[::S, ::S].shape[0], a.shape[1] / a[::S, ::S].shape[1]), order=1)
        w = gl(g.astype(np.float64))
        b = gl(np.where(g, l, 0.0)) / np.maximum(w, 1e-3)
        m = np.median(l[g]) if to is None else np.log(to)
        f = np.exp(np.clip(m - b, -1.2, 1.2) * k * np.clip(w * 12, 0, 1))
        return np.where((ni.binary_dilation(g, iterations=6) & ~bright)[..., None], c * f[..., None], c)

    def fill(s, c, g, mid=None):
        """못 본 자리는 가장 가까운 옷 화소로 (앞섶 안·밖은 따로)"""
        parts = [(np.ones_like(g), g)] if mid is None or not mid.any() else [(mid, g & mid), (~mid & (s.X[None] < s.d["cx"]), g & ~mid & (s.X[None] < s.d["cx"])), (~mid & (s.X[None] >= s.d["cx"]), g & ~mid & (s.X[None] >= s.d["cx"]))]
        out = c.copy()
        for where, gg in parts:
            gg = ni.binary_erosion(gg, iterations=2)
            if gg.sum() < 20:
                continue
            _, (iy, ix) = ni.distance_transform_edt(~gg, sampling=(1.0, 0.45), return_indices=True)
            f = c[iy, ix]
            w = ni.gaussian_filter(gg.astype(float), 7)
            soft = np.stack([ni.gaussian_filter(f[..., k], 7) for k in range(3)], -1)
            far = np.clip(ni.distance_transform_edt(~gg) / 26, 0, 1)[..., None]
            f = f * (1 - far) + soft * far
            out = np.where((where & ~gg)[..., None], f, out)
        return out

    def back_(s, c, good, main, XX, YY, L, R):
        """뒤판: 앞을 뒤집은 뒤 앞섶·주머니를 옷감으로"""
        d = s.d
        rng = np.random.default_rng(3)
        w = d["wear"]
        if w in ("knit", "sweat"):
            b = s.fill(c, main & (YY > d["neck"][len(d["neck"]) // 2][1] + 8 + 12 * np.exp(-(((XX - d["cx"]) / 26) ** 2))))
            if w == "knit":  # 흰 깃은 뒤에서도 보임
                pass
        elif w == "zip":
            # 지퍼 둘레를 옆 천으로
            u = XX - 245.5 + (YY - 240) * 0.035
            m = main & ~((np.abs(u) < 9) & (YY > 225)) & (YY > 212) & ~((YY > 288) & (YY < 352) & (np.abs(XX - 245) < 48) & ((np.abs(YY - 297) < 5) | (np.abs(np.abs(XX - 245) - 42) < 7)))
            m &= ~((np.abs(XX - 250) < 36) & (YY < 246))
            b = s.fill(c, m & s.tint_blue(c))
        else:
            # 앞섶이 열린 옷: 옆판을 되풀이해 등을 채움
            half = 30.0 if w == "card" else None
            if w == "card":
                # 골지가 이어지게 옆판(197~226)을 접어 되풀이
                a0, a1 = 209.0, 229.0
                q = np.abs(XX - d["cx"])  # 0 = 등 가운데
                wd = a1 - a0
                e = (d["cx"] - a0) - q  # 옆선에서 잰 거리
                f = np.mod(np.maximum(e, 0), 2 * wd)
                f = np.where(f > wd, 2 * wd - f, f)
                yy = np.clip(YY, 197, 361)
                b = np.stack([ni.map_coordinates(c[..., k], [(yy - s.box[1]) * 4 - 0.5, (a0 + f - s.box[0]) * 4 - 0.5], order=1, mode="nearest") for k in range(3)], -1)
            else:
                n = ni.gaussian_filter(rng.standard_normal((s.H, s.W)), 1.3)
                b = s.main_med * np.exp((0.05 if w == "blazer" else 0.09) * n / n.std())[..., None]
                n = ni.gaussian_filter(rng.standard_normal((s.H, s.W)), (7, 30))
                b = b * np.exp((0.03 if w == "blazer" else 0.07) * n / n.std())[..., None]
                # 느슨한 주름
                n = ni.gaussian_filter(rng.standard_normal((s.H, s.W)), (60, 13))
                n = n / n.std()
                b = b * np.exp(0.10 * n)[..., None]
                if w == "blazer":
                    seam = np.exp(-(((XX - d["cx"]) / 0.45) ** 2)) * (YY > 178)
                    seam += 0.7 * np.exp(-(((np.abs(XX - d["cx"]) - 33 + 0.04 * (YY - 180)) / 0.45) ** 2)) * (YY > 214)
                    vent = np.exp(-(((XX - d["cx"]) / 0.8) ** 2)) * (YY > 352)
                    b = b * np.exp(-0.45 * np.clip(seam, 0, 1) - 0.8 * vent)[..., None]
                else:
                    yoke = np.exp(-(((YY - 218) / 0.6) ** 2)) + 0.6 * np.exp(-(((YY - 216.3) / 0.35) ** 2)) + np.exp(-(((YY - 383) / 0.5) ** 2))
                    pl = np.exp(-(((np.abs(XX - d["cx"]) - 5) / 0.6) ** 2)) * (YY > 219) * sm(330, 230, YY)
                    b = b * np.exp(-0.4 * np.clip(yoke, 0, 1) - 0.35 * pl)[..., None]
        if w in ("zip", "sweat", "knit"):
            b = s.even(b, np.ones(b.shape[:2], bool), 7, 0.9, keep=False)
        # 옆선에서는 앞판과 같은 화소로 이어지게
        if w == "card":
            b = s.even(b, np.ones(b.shape[:2], bool), 5, 0.9, keep=False)
        k = np.minimum(XX - L, R - XX)
        t = sm(4.0, 13.0, k)[..., None]
        s.back = s.front * (1 - t) + b * t
        # 뒷목 깃·밑단 그늘
        s.back = np.maximum(s.back, 1e-4)

    def tint_blue(s, c):
        q = np.log(np.maximum(c, 1e-4)) - np.log(np.maximum(s.main_med, 1e-4))
        return np.abs(q - q.mean(-1, keepdims=True)).max(-1) < 0.5

    # ───────── 칸에 담기
    RECT = dict(front=(None, None), back=(None, None))

    def rects(s):
        """칸마다 사진의 어느 네모를 담는가 (x0, y0, x1, y1)"""
        d = s.d
        L, R = min(a[1] for a in d["L"]) - 3, max(a[1] for a in d["R"]) + 3
        t, b = min(a[1] for a in d["neck"]) - 2, max(a[1] for a in d["hem"]) + 3
        A = np.array(d["arm"], float)
        lg = np.array(d["legL"] + d["legR"], float)
        x0, x1, y0, y1 = d["shoe"]
        return dict(front=(L, t, R, b), back=(L, t, R, b), sleeve=(A[:, 1].min() - 2, A[0, 0] - 2, A[:, 2].max() + 2, A[-1, 0] + 2), legs=(lg[:, 1].min() - 2, 298, lg[:, 2].max() + 2, max(d["legL"][-1][0], d["legR"][-1][0]) + 2), shoe=(x0 - 1, y0 - 1, x1 + 1, y1 + 1))

    def uv(s, cell, X, Y):
        x0, y0, x1, y1 = s.rects()[cell]
        cx, cy, w, h = CELL[cell]
        return np.stack([(cx + np.clip((X - x0) / (x1 - x0), 0.004, 0.996) * w) / AW, (cy + np.clip((Y - y0) / (y1 - y0), 0.003, 0.997) * h) / AH], -1)

    def swatch(s, k, n):
        cx, cy, w, h = CELL["sw"]
        return np.repeat(np.array([[(cx + 14 + 28 * SW[k]) / AW, (cy + h / 2) / AH]]), n, 0)

    def atlas(s, hand):
        """→ (아래 640줄 × 1024, 선형 rgb, 옅기). 옅기 = 0 그대로 / 0.25~1 물들일 옷감의 밝기 결"""
        out = np.zeros((AH - 512, AW, 3))
        A = np.zeros((AH - 512, AW))
        S = 2
        for k, img, t, med in (("front", s.front, s.tint, s.main_med), ("back", s.back, np.ones_like(s.tint), s.main_med), ("sleeve", s.sleeve, np.ones_like(s.tint), s.main_med), ("legs", s.legs, np.ones_like(s.tint), s.leg_med), ("shoe", s.shoe, np.zeros_like(s.tint), s.leg_med)):
            x0, y0, x1, y1 = s.rects()[k]
            cx, cy, w, h = CELL[k]
            u = x0 + (np.arange(w * S) + 0.5) / (w * S) * (x1 - x0)
            v = y0 + (np.arange(h * S) + 0.5) / (h * S) * (y1 - y0)
            V, U = np.meshgrid(v, u, indexing="ij")
            q = [(V - s.box[1]) * 4 - 0.5, (U - s.box[0]) * 4 - 0.5]
            f = lambda a: ni.map_coordinates(a, q, order=1, mode="nearest").reshape(h, S, w, S).mean((1, 3))
            c = np.stack([f(img[..., j]) for j in range(3)], -1)
            l = np.clip(lum(c) / lum(med) / 2.5, 0, 1)
            cy -= 512
            out[cy : cy + h, cx : cx + w] = c
            A[cy : cy + h, cx : cx + w] = f(t) * (0.25 + 0.75 * l)
        cx, cy, w, h = CELL["sw"]
        for k, i in SW.items():
            out[cy - 512 : cy - 512 + h, cx + 28 * i : cx + 28 * (i + 1)] = dict(hand=hand, sole=s.sole, dark=s.main_med * 0.12, sock=np.array([0.55, 0.54, 0.52]) if s.i not in ("f2", "m1") else np.array([0.012, 0.012, 0.014]))[k]
        return out, A

    # ───────── 모양
    def torso(s, nf, nb, nr, ns, nc):
        """앞판·뒤판 그물. nf·nb: 칸 수, nr: 밑단~가슴 줄 수, ns: 어깨 줄 수, nc: 깃 줄 수"""
        d, fem = s.d, s.fem
        yc = 1.36
        prof = lambda y, t: np.interp(y, *np.array(t).T)
        ease = {"card": 0.012, "blazer": 0.010, "zip": 0.020, "knit": 0.010, "shirt": 0.014, "sweat": 0.016}[d["wear"]]
        if fem:
            zf = lambda y: prof(y, [(0.84, 0.098), (0.95, 0.098), (1.08, 0.090), (1.18, 0.104), (1.27, 0.120), (1.36, 0.104)]) + ease
            zb = lambda y: prof(y, [(0.84, 0.112), (0.95, 0.108), (1.08, 0.078), (1.18, 0.082), (1.27, 0.092), (1.36, 0.092)]) + ease * 0.8
        else:
            zf = lambda y: prof(y, [(0.84, 0.102), (0.95, 0.104), (1.08, 0.104), (1.18, 0.108), (1.27, 0.116), (1.36, 0.108)]) + ease
            zb = lambda y: prof(y, [(0.84, 0.110), (0.95, 0.106), (1.08, 0.088), (1.18, 0.092), (1.27, 0.102), (1.36, 0.102)]) + ease * 0.8
        G = np.linspace(-90, 90, 721)
        gs = 0.5 * np.sin(np.radians(G)) + 0.5 * G / 90
        th_of = lambda q: np.interp(q, gs, G)
        out = []
        cx = d["cx"]
        neck = np.array(d["neck"], float)
        base = d.get("base", (neck[0, 0], neck[-1, 0]))
        nrx = lambda y: 0.0745 + (y - 1.34) / 0.26 * -0.0105 + 0.004  # 목 관의 반지름
        shy = np.array(d["ys"], float)[2, 1]
        nky = np.array(d["ys"], float)[1]  # (목 옆 화소, 높이)
        for side in ("front", "back"):
            n = nf if side == "front" else nb
            q = np.linspace(-1, 1, n + 1)
            lift = np.zeros((1, n + 1))
            has = side == "front" and "openL" in d
            swap = 0
            rows = []
            hem = lambda X: np.interp(X, *np.array(d["hem"], float).T)
            cols = None
            if has:
                # 앞섶 자리에 칸 줄을 겹쳐 세워 겉옷이 속옷 위로 또렷이 뜨게
                k = max(2, round(n * 0.34))
                m = max(2, n - 2 * k)
                cols = (k, m)
                n = 2 * k + m + 2
            Yb = None
            U = np.r_[np.linspace(0, 1, nr + 1), 1 + np.linspace(0, 1, ns + 1)[1:], 2 + np.linspace(0, 1, nc + 1)[1:]]
            P = np.zeros((len(U), n + 1, 3))
            UV = np.zeros((len(U), n + 1, 2))
            for r, u in enumerate(U):
                # 화소 줄 (가운데 기준)
                def row(Xs, Yp):
                    """화소 자리 → 가슴 아래에서 [자리]"""
                    l, rr = smooth_at(d["L"], Yp), smooth_at(d["R"], Yp)
                    sgn = (Xs - (l + rr) / 2) / ((rr - l) / 2)
                    return sgn, (rr - l) / 2

                yp_c = float(s.h2y(yc))
                # 칸 줄의 화소 x (밑단~가슴): 줄마다 앞섶을 따라감
                def cols_at(Yp):
                    l, rr = smooth_at(d["L"], Yp) + 1.6, smooth_at(d["R"], Yp) - 1.6
                    if not cols:
                        return (l + rr) / 2 + q * (rr - l) / 2
                    a, b = at(d["openL"], Yp), at(d["openR"], Yp)
                    a, b = max(a, l + 4), min(b, rr - 4)
                    return np.r_[np.linspace(l, a - 0.25, cols[0] + 1), np.linspace(a + 0.25, b - 0.25, cols[1] + 1), np.linspace(b + 0.25, rr, cols[0] + 1)]

                part = np.zeros(n + 1)
                if cols:
                    part[: cols[0] + 1] = part[cols[0] + cols[1] + 2 :] = 1
                if u <= 1:
                    Y1 = np.zeros(n + 1) + np.nan
                    # 밑단은 칸마다 다름: 두 번 되풀이해 맞춤
                    Yp = np.full(n + 1, yp_c)
                    X = cols_at(yp_c)
                    for _ in range(4):
                        h = hem(X) - 1.6
                        if cols:
                            h = np.where(part > 0, h, d["inner"] - 1.6)
                        Yp = h + (yp_c - h) * u
                        X = np.array([cols_at(y)[j] for j, y in enumerate(Yp)])
                    H = s.y2h(Yp)
                    l, rr = smooth_at(d["L"], Yp), smooth_at(d["R"], Yp)
                    sg = np.clip((X - (l + rr) / 2) / ((rr - l) / 2 - 1.6), -1, 1)
                    th = np.radians(th_of(sg))
                    hw = (rr - l) / 2 * KX
                    dz = zf(H) if side == "front" else zb(H)
                    e = 0.86
                    px = hw * np.sign(np.sin(th)) * np.abs(np.sin(th)) ** e
                    pz = dz * np.abs(np.cos(th)) ** e
                    if cols:
                        pz = pz + d["lift"] * part * np.abs(np.cos(th)) ** 0.5 - (0.004 * (1 - part))
                    P[r] = np.stack([px, H, pz if side == "front" else -pz], -1)
                    UV[r] = np.stack([X, Yp], -1)
                    if u == 1:
                        P0, X0, th0, S0, pt = P[r].copy(), X.copy(), th.copy(), sg.copy(), part
                    continue
                # 어깨: 가슴 고리 → 목둘레 고리
                sn, cs = np.sin(th0), np.cos(th0)
                bx = (base[1] - base[0]) / 2 * KX * 1.02
                # 목둘레의 화소 x·높이
                xr = cx + (base[1] - base[0]) / 2 * sn * 1.0
                if side == "front":
                    yr = np.interp(xr, neck[:, 0], neck[:, 1]) + 1.6
                    hr = s.y2h(yr)
                    if nc:  # 옆에서 뒷깃과 같은 높이로 만남
                        w_ = sm(0.72, 1.0, np.abs(sn))
                        hr = hr * (1 - w_) + d.get("rimb", d["rim"]) * w_
                    if nc:  # 깃이 서는 옷: 목 밑동 고리는 어깨선 높이까지만
                        hb = np.minimum(hr, nky[1])
                    else:
                        hb = np.minimum(hr, d["rim"])
                else:
                    hb = np.full(n + 1, nky[1] + 0.008 * cs)
                    hr = np.full(n + 1, d.get("rimb", d["rim"]) + 0.004 * cs)
                rz = 0.062 if side == "front" else 0.074
                P3 = np.stack([bx * sn, hb, (rz + 0.18 * np.maximum(1.50 - hb, 0)) * cs * (1 if side == "front" else -1) - 0.006], -1)
                a = np.abs(sn)
                sg_ = 1 if side == "front" else -1
                C1 = np.stack([P0[:, 0] * (1.0 - 0.02 * a**3), 1.36 + (0.050 + 0.066 * a**2) * np.clip((hb - 1.36) / 0.15, 0.3, 1), P0[:, 2] * (1.0 - 0.14 * a)], -1)
                C2 = np.stack([P0[:, 0] * (0.70 + 0.12 * a**2), hb - 0.045 + 0.017 * a, P0[:, 2] * (0.74 if side == "front" else 0.88)], -1)
                if u <= 2:
                    t = u - 1
                    B = lambda a0, a1, a2, a3: (1 - t) ** 3 * a0 + 3 * (1 - t) ** 2 * t * a1 + 3 * (1 - t) * t * t * a2 + t**3 * a3
                    p = B(P0, C1, C2, P3)
                    if cols:
                        p[:, 2] += 0
                    P[r] = p
                    Yp = s.h2y(p[:, 1])
                    k = sm(0, 0.6, t)
                    # 어깨선에서는 사진의 어깨선을 따라
                    X = X0 * (1 - k) + (cx + p[:, 0] / KX) * k
                    Y3 = np.interp(xr, neck[:, 0], neck[:, 1]) + 1.6
                    UV[r] = np.stack([X, Yp], -1)
                    if u == 2:
                        PB, UB = P[r].copy(), UV[r].copy()
                    continue
                t = u - 2
                rr_ = nrx(hr) * (1.02 if side == "front" else 1.03)
                Q = np.stack([rr_ * sn, np.maximum(hr, PB[:, 1] + 0.001), (rr_ * 1.0 if side == "back" else rr_ * 0.93) * cs * sg_ - 0.006], -1)
                p = PB * (1 - t) + Q * t
                P[r] = p
                X = cx + p[:, 0] / KX
                UV[r] = np.stack([X, np.maximum(s.h2y(p[:, 1]), np.interp(X, neck[:, 0], neck[:, 1]) + 1.2 if side == "front" else 0)], -1)
            if side == "back":  # 뒤판 그림: 목 위로는 어깨선 아래 옷감
                UV[..., 1] = np.maximum(UV[..., 1], np.interp(UV[..., 0], [cx - 60, cx - 26, cx + 26, cx + 60], [nky[0] + 12, nky[0] + 3, nky[0] + 3, nky[0] + 12]))
            if side == "back" and nc and d["wear"] in ("blazer", "knit"):
                k = nr + ns
                P = np.concatenate([P[: k + 1], P[k:]])
                e = UV[k:].copy()
                e[..., 0], e[..., 1] = (258 + 6 * q, 178) if d["wear"] == "blazer" else (236.5 + 1.2 * q, 163)
                UV = np.concatenate([UV[: k + 1], e])
                U = np.r_[U[: k + 1], U[k:]]
                swap = k + 2
            # 밑단 안쪽으로 접기
            In = P[:1] * [0.86, 1, 0.80] + [0, 0.014, 0]
            P = np.concatenate([In, P])
            UV = np.concatenate([UV[:1], UV])
            uv = s.uv(side, UV[..., 0], UV[..., 1])
            if swap:
                uv[swap:] = s.uv("front", UV[swap:, :, 0], UV[swap:, :, 1])
            out.append((side, P, uv, np.r_[1.0, np.zeros(len(U))]))
        return out

    def arm_axis(s):
        S, E, W = people.arm_rest(s.sw)
        c, q = np.cos(ARM), np.sin(ARM)
        R = np.array([[c, -q, 0], [q, c, 0], [0, 0, 1.0]])
        return S, S + R @ (E - S), S + R @ (W - S)

    def sleeves(s, nh, nr):
        S, E, W = s.arm_axis()
        d = s.d
        A = np.array(d["arm"], float)
        L1, L2 = np.linalg.norm(E - S), np.linalg.norm(W - E)
        a1, a2 = (E - S) / L1, (W - E) / L2
        cuff = L1 + L2 - 0.012
        T = np.r_[[-0.062, -0.048, -0.024], np.linspace(0.006, cuff, nr)] if nr > 6 else np.r_[[-0.058, -0.020], np.linspace(0.03, cuff, nr)]
        q = np.linspace(-1, 1, nh + 1)
        th = np.radians(np.interp(q, 0.5 * np.sin(np.radians(np.linspace(-90, 90, 361))) + 0.5 * np.linspace(-1, 1, 361), np.linspace(-90, 90, 361)))
        y0, y1 = A[0, 0], A[-1, 0]
        big = {"zip": 1.06, "card": 1.04, "sweat": 1.0}.get(d["wear"], 1.0)
        P, Q, UV = [], [], []
        for t in T:
            k = np.clip(t / cuff, 0, 1)
            k2 = 0.075 + abs(t / cuff - 0.075) * (1.0 if t / cuff > 0.075 else 0.6)  # 어깨 끝 그림은 되접어 줄무늬를 막음
            Yp = y0 + (y1 - y0) * (0.03 + 0.965 * min(k2, 1))
            l, r = at(A, Yp, 1), at(A, Yp, 2)
            w = np.interp(k, [0, 0.10, 0.22, 1], [0, 0, 1, 1])
            hw = (0.053 if not s.fem else 0.049) * (1 - w) + (r - l) / 2 * KX * w * big
            slim = sm(0.13, -0.01, t)  # 어깨 끝은 좁고 안쪽으로
            hw *= 1 - 0.24 * slim
            if t < 0:
                hw *= np.sqrt(max(0.05, 1 - (t / 0.066) ** 2))
            f = sm(L1 - 0.09, L1 + 0.05, t)
            C = np.where(t < L1, S + a1 * t, E + a2 * (t - L1)) - np.array([0.006, 0.006, 0]) * sm(0.12, 0.0, t)
            ax = a1 * (1 - f) + a2 * f
            ax /= np.linalg.norm(ax)
            C = C - np.array([0.010, 0.002, 0]) * slim
            z = np.array([0, 0, 1.0]) - ax * ax[2]
            z /= np.linalg.norm(z)
            n = np.cross(z, ax)  # 몸 바깥쪽
            n = n if n[0] > 0 else -n
            dz = hw * (1.06 if s.fem else 1.10)
            # 왼쪽 사진 팔은 바깥이 화소 왼쪽 → q=-1 이 바깥
            o = lambda sg: C + hw * -np.sin(th)[:, None] * n + sg * dz * np.cos(th)[:, None] * z
            P.append(o(1))
            Q.append(o(-1))
            UV.append(np.stack([(l + r) / 2 + q * ((r - l) / 2 - 1.8), np.full(nh + 1, Yp)], -1))
        P, Q, UV = np.array(P), np.array(Q), np.array(UV)
        # 소매 끝 접기
        c = P[-1].mean(0) * 0.5 + Q[-1].mean(0) * 0.5
        P, Q = [np.concatenate([a, (c + (a[-1:] - c) * 0.72) - a2 * 0.016]) for a in (P, Q)]
        UV = np.concatenate([UV, UV[-1:]])
        uv = s.uv("sleeve", UV[..., 0], UV[..., 1])
        dk = np.r_[np.zeros(len(T)), 1.0]
        out = []
        for sg in (1, -1):  # +x, −x
            for G, back in ((P, False), (Q, True)):
                out.append(("sleeve" + ("b" if back else "f") + ("+" if sg > 0 else "-"), G * [sg, 1, 1], uv, dk))
        return out

    def legs_(s, nh, nr):
        d = s.d
        LL, LR = np.array(d["legL"], float), np.array(d["legR"], float)
        hemY = min(LL[-1, 0], LR[-1, 0])
        yh = 0.092 if s.i != "f1" else 0.060
        Hs = np.r_[1.045, 0.98, 0.92, 0.87, 0.825, 0.79, np.linspace(0.74, 0.58, 3), np.linspace(0.53, 0.42, 4), np.linspace(0.34, yh, max(3, nr - 13))] if nr > 9 else np.r_[1.045, 0.93, 0.83, 0.76, 0.60, 0.49, 0.30, yh]
        y = np.array(d["ys"], float)
        crotch = y[5, 1] if len(y) > 5 else 0.79
        q = np.linspace(-1, 1, nh + 1)
        G = np.linspace(-90, 90, 361)
        th = np.radians(np.interp(q, 0.5 * np.sin(np.radians(G)) + 0.5 * G / 90, G))
        fem = s.fem
        out = []
        for sg, T in ((-1, LL), (1, LR)):
            P, Q, UV = [], [], []
            for h in Hs:
                Yp = float(np.interp(-h, [-1.045, -crotch, -0.5, -yh], [302, y[5, 0], 511, T[-1, 0] - 1.6]))
                o_, i_ = (at(T, Yp, 1), at(T, Yp, 2)) if sg < 0 else (at(T, Yp, 2), at(T, Yp, 1))
                w2 = (at(LL, Yp, 2) - at(LL, Yp, 1) + at(LR, Yp, 2) - at(LR, Yp, 1)) / 4 * KL
                k = sm(crotch + 0.045, crotch - 0.05, h)  # 0 골반 ~ 1 다리통
                cx_ = np.interp(h, [ANK[1], KNEE[1], crotch], [0.1035, 0.100, 0.0815])
                full = np.interp(h, [crotch, 0.92, 1.045], [0.163, 0.158, 0.138]) * (0.98 if fem else 1.0)
                # 골반: 반쪽 타원 (안쪽은 몸 가운데에서 만남)
                zf = np.interp(h, [0.5, crotch, 0.92, 1.045], [0.09, 0.098, 0.096, 0.088])
                zb = np.interp(h, [0.5, crotch, 0.90, 1.045], [0.09, 0.118, 0.116, 0.088])
                sx = (np.sin(th) + 1) / 2
                Ax, Af = full * sx, np.maximum(1 - sx**2.4, 0) ** 0.5
                B_ = cx_ + w2 * np.sin(th)
                dep = w2 * np.interp(h, [yh, 0.3, 0.5, crotch], [1.18 if s.i != "f1" else 1.0, 1.10, 1.04, 1.12])
                zc = np.interp(h, [yh, 0.3, 0.5, crotch], [-0.012, -0.010, 0.006, -0.006])
                Bz = np.cos(th) * dep
                x = Ax * (1 - k) + B_ * k
                P.append(np.stack([x, np.full(nh + 1, h), (zf * Af) * (1 - k) + (Bz + zc) * k], -1))
                Q.append(np.stack([x, np.full(nh + 1, h), -(zb * Af) * (1 - k) + (-Bz * (1 + 0.05) + zc) * k], -1))
                m, hf = (o_ + i_) / 2, abs(i_ - o_) / 2 - 1.6
                UV.append(np.stack([m + (-sg) * -1 * q * hf * 1.0, np.full(nh + 1, Yp)], -1))
            P, Q, UV = np.array(P), np.array(Q), np.array(UV)
            c = (P[-1].mean(0) + Q[-1].mean(0)) / 2
            P, Q = [np.concatenate([a, c + (a[-1:] - c) * 0.74 + [0, 0.02, 0]]) for a in (P, Q)]
            UV = np.concatenate([UV, UV[-1:]])
            uv = s.uv("legs", UV[..., 0], UV[..., 1])
            dk = np.r_[np.zeros(len(Hs)), 1.0]
            for A, b in ((P, "f"), (Q, "b")):
                out.append(("leg" + b + ("+" if sg > 0 else "-"), A * [sg, 1, 1], uv, dk))
        return out

    def shoe_uv(s, P):
        """앞에서 조금 내려다본 사진을 비스듬히 비춤 (오른발 = +x)"""
        x0, x1, y0, y1 = s.d["shoe"]
        x = np.abs(P[:, 0])
        X = (x0 + x1) / 2 + (x - 0.109 - 0.010 * (P[:, 2] / 0.15)) / 0.088 * (x1 - x0) * 0.96
        k = 0.24
        v = P[:, 1] + k * (0.160 - P[:, 2])
        Y = y1 - 1.5 - v / (0.105 + k * 0.155) * (y1 - y0)
        Y = np.maximum(Y, y0 + 3)
        return s.uv("shoe", np.clip(X, x0 + 1.5, x1 - 1.5), Y)


def grid_tris(nr, nc, flip):
    a = np.arange(nr)[:, None] * (nc + 1) + np.arange(nc)[None]
    a = a.ravel()
    b, c, e = a + 1, a + nc + 1, a + nc + 2
    t = np.concatenate([np.stack([a, b, e], 1), np.stack([a, e, c], 1)])
    return t[:, ::-1] if flip else t


_hand = {}


def hand_mesh(sex, n):
    """왼손(+x): 손목에서 앞으로 잰 좌표로 → 거리 사람 손목 자리에 붙임"""
    if sex not in _hand:
        import human

        s = human.build_skin(sex)
        B, h, HV = s["B"], s["h"], s["HV0"]
        w0, fwd, side, palm = s["frame"]
        F_ = [f for f in s["H"] if np.linalg.norm(HV[B.quads[f]].mean(0) - w0) < 0.24]
        e0 = h.J("l-elbow")
        _hand[sex] = (HV, [B.quads[f] for f in F_], w0, e0, side)
    HV, quads, w0, e0, side = _hand[sex]
    from sdf import decimate

    t = np.array([[a[0], a[k], a[k + 1]] for q in quads for a in [list(dict.fromkeys(q))] for k in range(1, len(a) - 1)])
    u, i = np.unique(t, return_inverse=True)
    v, m = decimate(HV[u], i.reshape(-1, 3), n)
    return v, m, w0, e0, side


def frame(a, up):
    a = a / np.linalg.norm(a)
    u = up - a * (up @ a)
    u = u / np.linalg.norm(u)
    return np.stack([a, u, np.cross(a, u)], 1)


_foot = {}


def foot_mesh(fem, n, ns):
    """구두·운동화 (오른발 +x), 밑창 따로"""
    if fem not in _foot:
        from sdf import nets

        k = dict(top="sweat", fem=fem, me=True, leg=0.078)
        parts, _ = people.make(k)
        f = [p for p in parts if p[5] == "foot"]
        r = []
        for p in f[-2:]:
            r.append(nets(lambda P, g=p[0]: g(P), [0.04, -0.005, -0.12], [0.18, 0.14, 0.20], 0.005))
        _foot[fem] = r
    from sdf import decimate

    if n < 30:  # 멀리: 네 마디짜리 통
        Z = [(-0.075, 0.034, 0.090), (0.015, 0.038, 0.105), (0.095, 0.042, 0.062), (0.165, 0.030, 0.036)]
        v = np.array([[0.104 + x * w, y * h, z] for z, w, h in Z for x, y in ((-1, 0), (-0.8, 1), (0.8, 1), (1, 0))])
        t = [[k * 4 + a, k * 4 + a + 1, k * 4 + a + 5] for k in range(3) for a in range(3)] + [[k * 4 + a, k * 4 + a + 5, k * 4 + a + 4] for k in range(3) for a in range(3)] + [[12, 13, 14], [12, 14, 15]]
        t = np.array(t)
        g = v[t]
        c = np.cross(g[:, 1] - g[:, 0], g[:, 2] - g[:, 0])
        if (c * (g.mean(1) - v.mean(0))).sum() < 0:
            t = t[:, ::-1]
        return [(v, t), (v[:0], t[:0])]
    return [decimate(v, t, m) for (v, t), m in zip(_foot[fem], (n, ns))]


def build(i, lod):
    """→ {"top": 그물, "bot": 그물}: 자리·법선·uv·그늘·무게·번호"""
    from folkhead import vnormal

    s = Body(i) if i not in _bodies else _bodies[i]
    _bodies[i] = s
    N = [dict(nf=16, nb=10, nr=9, ns=8, nc=2, sh=7, sr=13, hand=260, lh=7, lr=17, foot=230, sole=70), dict(nf=9, nb=6, nr=4, ns=4, nc=1, sh=4, sr=6, hand=60, lh=4, lr=8, foot=70, sole=24), dict(nf=4, nb=3, nr=2, ns=2, nc=0, sh=2, sr=3, hand=10, lh=2, lr=6, foot=14, sole=0)][lod]
    top, bot = [], []
    collar = s.d["wear"] in ("knit", "blazer", "zip", "shirt")
    for side, P, uv, dk in s.torso(N["nf"], N["nb"], N["nr"], N["ns"], N["nc"] if collar else 0):
        nr, nc = P.shape[0] - 1, P.shape[1] - 1
        top.append(("torso", P.reshape(-1, 3), uv.reshape(-1, 2), grid_tris(nr, nc, side == "back"), np.repeat(dk, nc + 1), 0))
    for name, P, uv, dk in s.sleeves(N["sh"], N["sr"]):
        nr, nc = P.shape[0] - 1, P.shape[1] - 1
        # 안팎 뒤집힘은 바깥 방향으로 맞춤 (앞 반쪽은 +z, 뒤 반쪽은 −z를 봄)
        t = grid_tris(nr, nc, False)
        g = P.reshape(-1, 3)[t]
        if np.cross(g[:, 1] - g[:, 0], g[:, 2] - g[:, 0])[:, 2].sum() * (1 if name[6] == "f" else -1) < 0:
            t = t[:, ::-1]
        top.append(("sleeve", P.reshape(-1, 3), uv.reshape(-1, 2), t, np.repeat(dk, nc + 1), 0))
    for name, P, uv, dk in s.legs_(N["lh"], N["lr"]):
        nr, nc = P.shape[0] - 1, P.shape[1] - 1
        bot.append(("leg", P.reshape(-1, 3), uv.reshape(-1, 2), grid_tris(nr, nc, False), np.repeat(dk, nc + 1), 0))
    # 손
    v, m, w0, e0, side = hand_mesh("female" if s.fem else "male", N["hand"])
    S, E, W = s.arm_axis()
    c, q = np.cos(ARM), np.sin(ARM)
    F0, F1 = frame(w0 - e0, side), frame(W - E, np.array([-0.16, 0, 1.0]))
    p = W + ((v - w0) @ F0) @ F1.T
    for sg in (1, -1):
        top.append(("hand", p * [sg, 1, 1], s.swatch("hand", len(p)), m if sg > 0 else m[:, ::-1], np.zeros(len(p)), 1))
    k = 0.93 if s.fem else 1.0
    for (v, t), what in zip(foot_mesh(s.fem, N["foot"], max(N["sole"], 8)), ("shoe", "sole")):
        if what == "sole" and not N["sole"]:
            continue
        p = (v - [0.104, 0, -0.02]) * [k, k, k] + [0.104, 0, -0.02]
        for sg in (1, -1):
            bot.append(("foot", p * [sg, 1, 1], s.shoe_uv(p) if what == "shoe" else s.swatch("sole", len(p)), t if sg > 0 else t[:, ::-1], np.zeros(len(p)), 2))
    out = {}
    J = dict(SH=S, EL=E, WR=W)
    allP, allT, n = [], [], 0
    for g in (top, bot):
        for _, P, _, t, _, _ in g:
            allP.append(P)
            allT.append(t + n)
            n += len(P)
    allP, allT = np.concatenate(allP), np.concatenate(allT)
    for name, g in (("top", top), ("bot", bot)):
        P = np.concatenate([a[1] for a in g])
        UV = np.concatenate([a[2] for a in g])
        dk = np.concatenate([a[4] for a in g])
        cls = np.concatenate([np.full(len(a[1]), a[5]) for a in g])
        lim = np.concatenate([limb(a[0], a[1], J) for a in g])
        T, Nn, o = [], [], 0
        for tag in ("torso", "sleeve", "leg", "hand", "foot"):
            pass
        # 옷감 조각은 같은 자리 꼭짓점의 법선을 모음 (앞·뒤판, 좌우 바지통의 이음매가 안 보이게)
        for a in g:
            t = orient(a[1], a[3], a[0])
            T.append(t + o)
            o += len(a[1])
        T = np.concatenate(T)
        tag = np.concatenate([np.full(len(a[1]), ("torso", "sleeve", "leg", "hand", "foot").index(a[0])) for a in g])
        a_ = np.linalg.norm(np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]), axis=1)
        T = T[a_ > 1e-9]
        key = np.unique(np.c_[np.round(P / 0.0006).astype(int), tag], axis=0, return_inverse=True)[1].ravel()
        W_ = np.zeros((key.max() + 1, 3))
        W_[key] = P
        nn = vnormal(W_, key[T])[key]
        out[name] = dict(pos=P, uv=UV, nor=nn, dark=dk, cls=cls, limb=lim, idx=T)
    # 그늘
    ap = np.concatenate([out[k]["pos"] for k in out])
    an = np.concatenate([out[k]["nor"] for k in out])
    at_ = np.concatenate([out["top"]["idx"], out["bot"]["idx"] + len(out["top"]["pos"])])
    ao = shade_ao(ap, an, at_)
    n = len(out["top"]["pos"])
    for k, a in (("top", ao[:n]), ("bot", ao[n:])):
        out[k]["ao"] = np.clip(a, 0.15, 1) * (1 - 0.75 * out[k]["dark"])
    return out


_bodies = {}


def orient(P, t, tag):
    """삼각형 앞뒤를 바깥쪽으로 (조각마다 한 방향이라 다수결)"""
    if tag in ("hand", "foot", "sleeve"):
        return t
    g = P[t]
    n = np.cross(g[:, 1] - g[:, 0], g[:, 2] - g[:, 0])
    c = g.mean(1)
    if tag == "torso":
        o = c * [1, 0, 1]
    else:
        o = (c - np.stack([np.sign(c[:, 0]) * 0.09, c[:, 1], np.zeros(len(c))], 1)) * [0.2, 0, 1]
    return t if (n * o).sum() > 0 else t[:, ::-1]


def limb(tag, P, J):
    n = len(P)
    if tag in ("leg", "foot"):
        return people.limbs(P, tag, J)
    out = np.zeros((n, 4))
    right = P[:, 0] > 0
    if tag == "hand":
        out[:, 0] = np.where(right, 4, 3)
        out[:, 1:] = 1
        return out
    if tag == "sleeve":
        Q = P * np.where(right, 1, -1)[:, None] ** np.array([1, 0, 0])
        Q = np.abs(P * [1, 0, 0]) + P * [0, 1, 1]
        a1 = (J["EL"] - J["SH"]) / np.linalg.norm(J["EL"] - J["SH"])
        a2 = (J["WR"] - J["EL"]) / np.linalg.norm(J["WR"] - J["EL"])
        out[:, 0] = np.where(right, 4, 3)
        out[:, 1] = sm(-0.05, 0.07, (Q - J["SH"]) @ a1)
        out[:, 2] = sm(-0.05, 0.05, (Q - J["EL"]) @ a2)
        return out
    y = P[:, 1]
    low = y < 0.95
    w = 0.5 * sm(0.95, 0.35, y) * np.clip(np.abs(P[:, 0]) / 0.12, 0, 1)
    out[low, 0] = np.where(right[low], 2, 1)
    out[low, 1] = w[low]
    return out


def shade_ao(P, N, T, dist=0.30, rays=48):
    import bpy  # noqa: F401
    from mathutils import Vector
    from mathutils.bvhtree import BVHTree

    t = BVHTree.FromPolygons([Vector(a) for a in P.tolist()], T.tolist())
    g = np.arange(rays) + 0.5
    z = np.sqrt(1 - g / rays)
    a = g * 2.399963
    D = np.stack([np.sqrt(1 - z * z) * np.cos(a), np.sqrt(1 - z * z) * np.sin(a), z], -1)
    out = np.ones(len(P))
    for i, (p, n) in enumerate(zip(P, N)):
        if n @ n < 0.5:
            continue
        up = np.array([0, 1, 0]) if abs(n[1]) < 0.9 else np.array([1, 0, 0])
        x = np.cross(up, n)
        x /= np.linalg.norm(x)
        y = np.cross(n, x)
        R = D[:, :1] * x + D[:, 1:2] * y + D[:, 2:] * n
        o = Vector(p + n * 0.006)
        s = 0.0
        for d in R:
            h = t.ray_cast(o, Vector(d), dist)[3]
            if h is not None:
                s += 1 - (h / dist) ** 0.5
        out[i] = 1 - 0.85 * s / rays
    return out
