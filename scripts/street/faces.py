"""아바타 얼굴 명부: 사람마다 뼈대(여러 사람 평균에서 나온 변형 자료의 섞음)와 피부·눈썹·입술·화장 값.
이름난 사람이나 특정 인물을 본뜨지 않음 — 매력적으로 여겨지는 얼굴의 비례(눈 사이·코·입·턱의 비율)를 값으로 적은 것."""


def lr(d):
    """왼쪽·오른쪽에 같이"""
    r = {}
    for k, v in d.items():
        if k.startswith(("eye-", "cheek-")):
            for s in "lr":
                r[f"{'eyes' if k[0] == 'e' else 'cheek'}/{s}-{k}"] = v
        elif k.startswith("eyebrows"):
            r["eyebrows/" + k] = v
        else:
            r[k.split("-")[0] + "/" + k] = v
    return r


# ── 뼈대: 공통으로 매력적인 비례 + 사람마다 다른 값 (변형 이름은 MakeHuman, 숫자는 세기)
def m(*L, **k):
    """여러 묶음을 더해 하나로"""
    r = {}
    for d in L:
        for a, b in d.items():
            r[a] = r.get(a, 0) + b
    return lr(r)


BASE_M = {"mouth-scale-horiz-decr": 0.10, "head-scale-horiz-decr": 0.25, "head-oval": 0.35, "head-fat-decr": 0.35, "chin-width-decr": 0.25, "chin-prominent-incr": 0.08, "cheek-bones-incr": 0.18, "cheek-volume-decr": 0.20, "eye-scale-incr": 0.60, "eye-height2-incr": 0.25, "eye-height3-incr": 0.15, "eye-corner2-up": 0.18, "eye-bag-decr": 0.25,
          "nose-width1-decr": 0.30, "nose-width2-decr": 0.35, "nose-width3-decr": 0.30, "nose-point-width-decr": 0.25, "nose-scale-depth-incr": 0.25, "nose-greek-incr": 0.18, "nose-nostrils-width-decr": 0.25, "nose-septumangle-incr": 0.10,
          "mouth-cupidsbow-incr": 0.30, "mouth-lowerlip-volume-incr": 0.02, "mouth-upperlip-volume-decr": 0.12, "mouth-trans-up": 0.12, "mouth-angles-up": 0.12}
BASE_F = {"head-scale-horiz-decr": 0.35, "head-oval": 0.50, "head-fat-decr": 0.20, "chin-width-decr": 0.45, "chin-triangle": 0.35, "chin-bones-decr": 0.30, "chin-height-decr": 0.25, "cheek-bones-incr": 0.15, "eye-scale-incr": 0.80, "eye-height2-incr": 0.10, "eye-corner2-up": 0.25, "eye-bag-decr": 0.15,
          "nose-width1-decr": 0.40, "nose-width2-decr": 0.45, "nose-width3-decr": 0.45, "nose-point-width-decr": 0.35, "nose-scale-horiz-decr": 0.25, "nose-scale-depth-incr": 0.15, "nose-point-up": 0.08, "nose-nostrils-width-decr": 0.35, "nose-scale-vert-decr": 0.10,
          "mouth-cupidsbow-incr": 0.40, "mouth-lowerlip-volume-incr": 0.35, "mouth-upperlip-volume-incr": 0.25, "mouth-scale-horiz-decr": 0.12, "mouth-trans-up": 0.15, "mouth-angles-up": 0.18}

# skin (갈색기, 붉은기) / tone 살색 번호 / brow: arch 휨·tilt 바깥 올림(mm)·w 굵기·len·d 짙기·y 높이 / lip (붉은기, 갈색기, 안쪽 물들임, 윤기)
# low: 코 아래 길이 비율, wide: 광대 아래 너비 비율
FACES = {
    "km1": dict(sex="male", eth=dict(asian=0.75, caucasian=0.25), ideal=0.7, smile=0.10, low=0.90, wide=0.95, mix=m(BASE_M, {"chin-triangle": 0.25, "chin-bones-decr": 0.2, "eye-epicanthus-out": 0.15}),
                skin=(0.29, 0.2), tone=0, brow=dict(arch=1.0, tilt=1.2, w=1.05, len=1.0, d=1.0, y=0), lip=(0.74, 0.36, 0.45, 0.3), crease=2.9, liner=0.42, aegyo=0.5, beard=0.10, iris=(0.04, 0.018, 0.009)),
    "km2": dict(sex="male", eth=dict(asian=0.85, caucasian=0.15), ideal=0.6, smile=0.05, low=0.93, wide=0.98, mix=m(BASE_M, {"eye-height2-incr": -0.2, "eye-scale-incr": 0.05, "eye-corner2-up": 0.15, "chin-bones-incr": 0.25, "nose-greek-incr": 0.15, "head-rectangular": 0.15}),
                skin=(0.37, 0.2), tone=1, brow=dict(arch=0.8, tilt=2.4, w=1.2, len=1.05, d=1.05, y=-0.5), lip=(0.72, 0.42, 0.3, 0.25), crease=0, liner=0.50, aegyo=0.35, beard=0.30, mole=((21, -26),), iris=(0.034, 0.015, 0.008)),
    "km3": dict(sex="male", eth=dict(asian=0.65, caucasian=0.35), ideal=0.8, smile=0.22, low=0.88, wide=0.94, mix=m(BASE_M, {"head-round": 0.2, "eye-scale-incr": 0.2, "eye-height2-incr": 0.15, "chin-triangle": 0.2, "mouth-lowerlip-volume-incr": 0.15, "cheek-volume-decr": -0.15}),
                skin=(0.27, 0.22), tone=0, brow=dict(arch=1.6, tilt=0.4, w=0.95, len=0.95, d=0.85, y=0.5), lip=(0.88, 0.32, 0.6, 0.45), crease=3.2, liner=0.38, aegyo=0.8, beard=0.0, iris=(0.06, 0.028, 0.013)),
    "kf1": dict(sex="female", eth=dict(asian=0.7, caucasian=0.3), ideal=0.8, smile=0.14, low=0.88, wide=0.93, mix=m(BASE_F),
                skin=(0.245, 0.2), tone=0, brow=dict(arch=1.2, tilt=0.6, w=0.95, len=1.0, d=0.8, y=0), lip=(1.25, 0.26, 0.7, 0.75), crease=3.3, liner=0.85, wing=0.8, shadow=0.45, aegyo=1.0, blush=0.45, iris=(0.055, 0.026, 0.013)),
    "kf2": dict(sex="female", eth=dict(asian=0.8, caucasian=0.2), ideal=0.7, smile=0.06, low=0.90, wide=0.95, mix=m(BASE_F, {"eye-corner2-up": 0.25, "eye-height2-incr": -0.15, "eye-scale-incr": 0.05, "cheek-bones-incr": 0.2, "nose-greek-incr": 0.15, "mouth-lowerlip-volume-incr": 0.15}),
                skin=(0.26, 0.18), tone=0, brow=dict(arch=1.8, tilt=1.8, w=0.85, len=1.05, d=0.95, y=0.3), lip=(1.75, 0.34, 0.35, 0.55), crease=2.6, liner=0.95, wing=1.15, shadow=0.65, aegyo=0.6, blush=0.15, mole=((-17, -29),), iris=(0.036, 0.016, 0.009)),
    "kf3": dict(sex="female", eth=dict(asian=0.6, caucasian=0.4), ideal=0.85, smile=0.28, low=0.86, wide=0.95, mix=m(BASE_F, {"head-round": 0.25, "eye-scale-incr": 0.2, "eye-height2-incr": 0.1, "cheek-volume-incr": 0.2, "nose-point-up": 0.12}),
                skin=(0.32, 0.24), tone=1, brow=dict(arch=1.0, tilt=0.0, w=1.0, len=0.92, d=0.7, y=0.8), lip=(1.1, 0.3, 0.8, 0.8), crease=3.6, liner=0.70, wing=0.45, shadow=0.35, aegyo=1.1, blush=0.70, iris=(0.075, 0.036, 0.017)),
    "wm1": dict(sex="male", eth=dict(caucasian=1.0), ideal=0.7, smile=0.10, low=0.96, wide=1.0, mix=m(BASE_M, {"chin-bones-incr": 0.35, "chin-prominent-incr": 0.2, "cheek-bones-incr": 0.2, "eyebrows-trans-down": 0.15, "eye-scale-incr": 0.15, "cheek-volume-decr": -0.25, "head-fat-decr": -0.2, "nose-scale-vert-decr": 0.15}),
                skin=(0.27, 0.27), tone=0, brow=dict(arch=1.0, tilt=1.6, w=1.15, len=1.05, d=0.9, y=-1.6), lip=(0.72, 0.36, 0.2, 0.25), crease=0, liner=0.30, aegyo=0.1, beard=0.55, iris=(0.06, 0.095, 0.135)),
    "wm2": dict(sex="male", eth=dict(caucasian=0.92, african=0.08), ideal=0.8, smile=0.18, low=0.93, wide=0.98, mix=m(BASE_M, {"chin-cleft-incr": 0.2, "chin-bones-incr": 0.15, "nose-greek-incr": 0.05, "eye-scale-incr": 0.15, "cheek-volume-decr": -0.15, "nose-scale-vert-decr": 0.15}),
                skin=(0.4, 0.26), tone=1, brow=dict(arch=1.4, tilt=1.2, w=1.25, len=1.05, d=1.05, y=-1.0), lip=(0.76, 0.44, 0.3, 0.3), crease=0, liner=0.45, aegyo=0.1, beard=1.15, iris=(0.06, 0.062, 0.028)),
    "wf1": dict(sex="female", eth=dict(caucasian=1.0), ideal=0.85, smile=0.16, low=0.92, wide=0.96, mix=m(BASE_F, {"cheek-bones-incr": 0.25, "eye-scale-incr": -0.05, "mouth-upperlip-volume-incr": 0.15, "nose-scale-depth-incr": 0.05, "eye-height2-incr": -0.30, "eye-corner2-up": 0.1}),
                skin=(0.23, 0.27), tone=0, brow=dict(arch=2.2, tilt=1.4, w=0.9, len=1.05, d=0.75, y=-0.6), lip=(1.05, 0.28, 0.3, 0.7), crease=0, liner=0.70, wing=0.5, shadow=0.35, aegyo=0.3, blush=0.40, freckle=0.7, iris=(0.07, 0.115, 0.155)),
    "wf2": dict(sex="female", eth=dict(caucasian=0.95, asian=0.05), ideal=0.75, smile=0.08, low=0.93, wide=0.97, mix=m(BASE_F, {"cheek-bones-incr": 0.35, "chin-bones-decr": -0.15, "eye-corner2-up": 0.15, "mouth-scale-horiz-decr": -0.15, "mouth-lowerlip-volume-incr": 0.2, "nose-greek-incr": 0.1, "eye-height2-incr": -0.42}),
                skin=(0.36, 0.24), tone=1, brow=dict(arch=2.6, tilt=1.8, w=1.05, len=1.08, d=1.0, y=-0.6), lip=(1.2, 0.42, 0.2, 0.6), crease=0, liner=0.90, wing=0.9, shadow=0.60, aegyo=0.2, blush=0.25, iris=(0.055, 0.075, 0.036)),
    "bm1": dict(sex="male", eth=dict(african=0.8, caucasian=0.2), ideal=0.8, smile=0.10, low=0.94, wide=0.98, mix=m(BASE_M, {"chin-bones-incr": 0.3, "cheek-bones-incr": 0.2, "nose-width3-decr": 0.15, "mouth-scale-vert-decr": 0.15}),
                skin=(1.18, 0.32), tone=3, brow=dict(arch=1.2, tilt=1.4, w=1.05, len=1.0, d=1.1, y=-0.6), lip=(0.55, 1.05, 0.4, 0.4), crease=0, liner=0.45, aegyo=0.1, beard=1.4, iris=(0.03, 0.013, 0.007)),
    "bm2": dict(sex="male", eth=dict(african=0.9, caucasian=0.1), ideal=0.75, smile=0.24, low=0.92, wide=0.98, mix=m(BASE_M, {"head-round": 0.1, "eye-scale-incr": 0.15, "nose-width3-decr": 0.1}),
                skin=(1.75, 0.32), tone=4, brow=dict(arch=1.4, tilt=0.8, w=1.0, len=0.98, d=1.1, y=0), lip=(0.70, 1.30, 0.5, 0.45), crease=0, liner=0.45, aegyo=0.2, beard=0.35, iris=(0.024, 0.011, 0.006)),
    "bf1": dict(sex="female", eth=dict(african=0.8, caucasian=0.2), ideal=0.85, smile=0.14, low=0.90, wide=0.95, mix=m(BASE_F, {"cheek-bones-incr": 0.35, "eye-corner2-up": 0.1, "mouth-upperlip-volume-incr": -0.1, "nose-width3-decr": 0.25, "eye-height2-incr": -0.34, "eye-scale-incr": -0.15}),
                skin=(1.02, 0.32), tone=3, brow=dict(arch=2.2, tilt=1.6, w=0.95, len=1.05, d=1.1, y=-0.2), lip=(1.15, 0.85, 0.4, 0.85), crease=0, liner=0.90, wing=0.8, shadow=0.50, aegyo=0.2, blush=0.35, iris=(0.05, 0.022, 0.01)),
    "bf2": dict(sex="female", eth=dict(african=0.95, caucasian=0.05), ideal=0.8, smile=0.10, low=0.90, wide=0.95, mix=m(BASE_F, {"cheek-bones-incr": 0.45, "eye-scale-incr": -0.1, "nose-width3-decr": 0.25, "chin-triangle": 0.1, "eye-height2-incr": -0.34}),
                skin=(1.85, 0.3), tone=4, brow=dict(arch=2.0, tilt=1.8, w=0.9, len=1.05, d=1.15, y=0), lip=(1.45, 1.15, 0.3, 0.8), crease=0, liner=0.95, wing=1.0, shadow=0.45, aegyo=0.1, blush=0.25, iris=(0.026, 0.012, 0.006)),
    # ── 사진에서 옮긴 얼굴 (photo.py). tint: 앱 조명에서 사진과 같은 살빛으로 보이게 곱하는 값. 칠하는 값은 사진이 안 닿는 귀·목·손에만 씀
    "kf4": dict(tint=(0.89, 0.80, 0.73), sex="female", photo="kf", own="sweep", lock=dict(look="long", comb=0.0, side=True), eth=dict(asian=1.0), ideal=0.7, mix={}, skin=(0.30, 0.26), tone=0, brow=dict(d=0.0), lip=(0.9, 0.3, 0.3, 0.4), liner=0.0, aegyo=0.0, iris=(0.045, 0.020, 0.010)),
    "km4": dict(relief=dict(lift=0.005, curve=20.0), sex="male", photo="km", own="side", lock=dict(look="short", comb=None, side=True, short=0.026, taper=0.07), bang=41, eth=dict(asian=1.0), ideal=0.7, mix={}, skin=(0.36, 0.24), tone=1, brow=dict(d=0.0), lip=(0.8, 0.35, 0.3, 0.3), liner=0.0, aegyo=0.0, iris=(0.038, 0.017, 0.009)),
    "wm3": dict(sex="male", photo="wm", own="swept", lock=dict(look="short", comb="back", side=True, short=0.030, taper=0.06, length=(0.03, 0.075)), eth=dict(caucasian=1.0), ideal=0.7, mix={}, skin=(0.30, 0.34), tone=1, brow=dict(d=0.0), lip=(0.8, 0.3, 0.3, 0.3), liner=0.0, aegyo=0.0, beard=0.75, iris=(0.062, 0.047, 0.030)),
    "wf3": dict(sex="female", photo="wf", own="mid", lock=dict(look="long", comb=0.0, side=True, hang=0.03, flat=0.8, grade=(1.12, 1.50, 2.0)), eth=dict(caucasian=1.0), ideal=0.7, mix={}, skin=(0.26, 0.30), tone=0, brow=dict(d=0.0), lip=(0.9, 0.3, 0.3, 0.3), liner=0.0, aegyo=0.0, iris=(0.080, 0.105, 0.110)),
    "bf3": dict(haze=0.045, hoop=0.0125, sex="female", photo="bf", own="coils", eth=dict(african=1.0), ideal=0.7, mix={}, skin=(1.20, 0.42), tone=3, brow=dict(d=0.0), lip=(0.9, 0.9, 0.2, 0.4), liner=0.0, aegyo=0.0, iris=(0.026, 0.011, 0.006)),
    "bm3": dict(sex="male", photo="bm", own="fade", eth=dict(african=1.0), ideal=0.7, mix={}, skin=(1.20, 0.40), tone=3, brow=dict(d=0.0), lip=(0.8, 0.9, 0.2, 0.3), liner=0.0, aegyo=0.0, beard=0.9, iris=(0.024, 0.010, 0.006)),
    # 거리 행인으로 쓰던 여섯 사람 (사진은 저장소 밖: FOLK 폴더)
    "kf5": dict(tint=(0.90, 0.79, 0.72), sex="female", photo="f1", own="bangs", lock=dict(look="long", comb=None, side=True, fringe=True, hem=1.27), bang=41, eth=dict(asian=1.0), ideal=0.7, mix={}, skin=(0.30, 0.26), tone=0, brow=dict(d=0.0), lip=(0.9, 0.3, 0.3, 0.4), liner=0.0, aegyo=0.0, iris=(0.045, 0.020, 0.010)),
    "kf6": dict(tint=(0.91, 0.78, 0.71), sex="female", photo="f2", own="lob", lock=dict(look="bob", comb=0.0, side=True, hem=1.50), eth=dict(asian=1.0), ideal=0.7, mix={}, skin=(0.30, 0.26), tone=0, brow=dict(d=0.0), lip=(0.9, 0.3, 0.3, 0.4), liner=0.0, aegyo=0.0, iris=(0.045, 0.020, 0.010)),
    "kf7": dict(tint=(0.90, 0.79, 0.72), sex="female", photo="f3", own="tail", lock=dict(look="tail", comb=(0.0, 1.738, -0.072), tie=(0.0, 1.742), gain=0.5, tuck=0.013, side=True, short=0.018, hem=1.55), eth=dict(asian=1.0), ideal=0.7, mix={}, skin=(0.32, 0.26), tone=0, brow=dict(d=0.0), lip=(0.9, 0.3, 0.3, 0.4), liner=0.0, aegyo=0.0, iris=(0.045, 0.020, 0.010)),
    "km5": dict(tint=(0.87, 0.73, 0.66), relief=dict(lift=0.005, curve=20.0), sex="male", photo="m1", own="curtain", lock=dict(look="short", comb=0.004, short=0.034, trust=0.12, tuck=0.015, taper=0.07, hem=1.56, length=(0.03, 0.075)), bang=25, eth=dict(asian=1.0), ideal=0.7, mix={}, skin=(0.36, 0.24), tone=1, brow=dict(d=0.0), lip=(0.8, 0.35, 0.3, 0.3), liner=0.0, aegyo=0.0, iris=(0.038, 0.017, 0.009)),
    "km6": dict(tint=(0.87, 0.73, 0.66), relief=dict(lift=0.005, curve=20.0), sex="male", photo="m2", own="parted", lock=dict(look="short", comb=-0.02, short=0.030, trust=0.12, tuck=0.015, taper=0.06, hem=1.56, length=(0.03, 0.07)), eth=dict(asian=1.0), ideal=0.7, mix={}, skin=(0.40, 0.26), tone=1, brow=dict(d=0.0), lip=(0.8, 0.35, 0.3, 0.3), liner=0.0, aegyo=0.0, iris=(0.038, 0.017, 0.009)),
    "km7": dict(tint=(0.87, 0.74, 0.67), relief=dict(lift=0.005, curve=20.0), sex="male", photo="m3", own="crop", lock=dict(look="short", comb=None, short=0.028, trust=0.12, tuck=0.015, taper=0.06, hem=1.56), bang=25, eth=dict(asian=1.0), ideal=0.7, mix={}, skin=(0.42, 0.26), tone=1, brow=dict(d=0.0), lip=(0.8, 0.35, 0.3, 0.3), liner=0.0, aegyo=0.0, iris=(0.038, 0.017, 0.009)),
}
