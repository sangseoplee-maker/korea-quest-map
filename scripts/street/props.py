"""걸어보기 거리 소품: 가로등·신호등·전봇대·볼라드·벤치 … (상자·회전체·관을 이어 붙임, 치수는 흔한 서울 거리 기준)
재질 번호는 cars.py와 같고 8 = 불 켜지는 등갓, 9 = 신호등 빨강, 10 = 신호등 초록, 11 = 잎(초록 물들임)"""
import numpy as np
from cars import cube, flat_normals, join, MATTE, PAINT, GLASS, METAL

LAMP, RED, GREEN, LEAF = 8, 9, 10, 11


class K:
    def __init__(s):
        s.p = []

    def add(s, P, T, c, m, tint=0):
        v, n, t = flat_normals(np.array(P, float), np.array(T))
        s.p.append((v, n, t, c, tint, m, np.clip(0.62 + v[:, 1] * 0.8, 0.62, 1), 0))
        return s

    def box(s, c, sz, col, m=MATTE, taper=None, tint=0, ry=0.0, rx=0.0):
        P, T, *_ = cube((0, 0, 0), sz, col, m, taper)
        if rx:
            y, z = P[:, 1].copy(), P[:, 2].copy()
            P[:, 1], P[:, 2] = y * np.cos(rx) - z * np.sin(rx), y * np.sin(rx) + z * np.cos(rx)
        if ry:
            x, z = P[:, 0].copy(), P[:, 2].copy()
            P[:, 0], P[:, 2] = x * np.cos(ry) + z * np.sin(ry), -x * np.sin(ry) + z * np.cos(ry)
        return s.add(P + np.array(c), T, col, m, tint)

    def rev(s, prof, col, m=MATTE, seg=12, c=(0, 0, 0), tint=0):
        """y축 둘레 회전체 prof: [(r, y)] 아래→위"""
        P, T = [], []
        n = len(prof)
        for i in range(seg):
            a = i / seg * 2 * np.pi
            P += [(c[0] + r * np.sin(a), c[1] + y, c[2] + r * np.cos(a)) for r, y in prof]
        for i in range(seg):
            j = (i + 1) % seg
            for k in range(n - 1):
                a, b, c_, d = i * n + k, j * n + k, j * n + k + 1, i * n + k + 1
                T += [(a, b, c_), (a, c_, d)]
        return s.add(P, T, col, m, tint)

    def tube(s, pts, r, col, m=METAL, seg=8, r2=None):
        pts = np.array(pts, float)
        P, T = [], []
        n = len(pts)
        for i, p in enumerate(pts):
            d = pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)]
            d /= np.linalg.norm(d)
            u = np.cross(d, [0.02, 0.1, 0.99] if abs(d[2]) < 0.9 else [0.99, 0.1, 0.02])
            u /= np.linalg.norm(u)
            w = np.cross(d, u)
            rr = r + ((r2 if r2 is not None else r) - r) * i / (n - 1)
            for k in range(seg):
                a = k / seg * 2 * np.pi
                P.append(p + (u * np.cos(a) + w * np.sin(a)) * rr)
        for i in range(n - 1):
            for k in range(seg):
                a, b = i * seg + k, i * seg + (k + 1) % seg
                T += [(a, b, b + seg), (a, b + seg, a + seg)]
        return s.add(P, T, col, m)

    def out(s):
        return [join(s.p)]


def arc(p0, p1, p2, n=7):
    p0, p1, p2 = map(np.array, (p0, p1, p2))
    return [(1 - t) ** 2 * p0 + 2 * t * (1 - t) * p1 + t * t * p2 for t in np.linspace(0, 1, n)]


def lamp():
    """차도 가로등 9m (세종대로 등 큰길): 짙은 회색 기둥, 차도 쪽 긴 팔 + 보도 쪽 낮은 등. +z = 차도 쪽"""
    k = K()
    k.rev([(0.19, 0), (0.19, 0.5), (0.13, 0.56), (0.115, 1.2), (0.075, 9.0), (0, 9.05)], "#3b3e42", METAL, 12)
    k.tube(arc((0, 8.7, 0.05), (0, 9.25, 0.5), (0, 9.35, 2.0)), 0.05, "#3b3e42", METAL, 8, 0.035)
    k.box((0, 9.33, 2.35), (0.3, 0.09, 0.8), "#3b3e42", METAL, (0.8, 0.95))
    k.box((0, 9.275, 2.38), (0.24, 0.02, 0.6), "#fff6e0", LAMP)
    k.tube(arc((0, 4.6, -0.05), (0, 4.95, -0.3), (0, 5.0, -0.9), 5), 0.035, "#3b3e42", METAL, 6)
    k.box((0, 4.98, -1.1), (0.22, 0.07, 0.5), "#3b3e42", METAL, (0.8, 0.95))
    k.box((0, 4.935, -1.1), (0.17, 0.02, 0.38), "#fff6e0", LAMP)
    return k.out()


def lantern():
    """보행등 4m (인사동·북촌·돌담길): 검은 기둥 + 청사초롱을 닮은 네모 등"""
    k = K()
    k.rev([(0.16, 0), (0.16, 0.12), (0.1, 0.18), (0.09, 0.7), (0.06, 0.78), (0.05, 3.3), (0.08, 3.36), (0.05, 3.42)], "#26282b", METAL, 10)
    k.box((0, 3.68, 0), (0.3, 0.44, 0.3), "#fff0d2", LAMP, (1.12, 1.12))
    for x in (-1, 1):
        for z in (-1, 1):
            k.box((x * 0.158, 3.68, z * 0.158), (0.025, 0.48, 0.025), "#26282b", METAL)
    k.box((0, 3.44, 0), (0.36, 0.04, 0.36), "#26282b", METAL)
    k.box((0, 3.95, 0), (0.46, 0.05, 0.46), "#26282b", METAL)
    k.box((0, 4.04, 0), (0.4, 0.14, 0.4), "#26282b", METAL, (0.25, 0.25))
    return k.out()


def signal():
    """차량 신호등: 기둥에서 차도 위로 뻗은 팔 + 가로 4색 등 (+z = 팔 뻗는 쪽, 등은 -x를 봄)"""
    k = K()
    k.rev([(0.17, 0), (0.17, 0.1), (0.125, 0.14), (0.1, 6.6), (0, 6.65)], "#4a4e53", METAL, 12)
    k.tube([(0, 5.9, 0), (0, 6.05, 2.5), (0, 6.12, 5.4)], 0.075, "#4a4e53", METAL, 8, 0.045)
    for z in (4.6,):
        k.box((-0.12, 5.72, z), (0.22, 0.4, 1.5), "#15171a", MATTE)
        for i, (c, m) in enumerate((("#d42a22", RED), ("#e8a21c", MATTE), ("#1d5b3a", MATTE), ("#1fa35c", GREEN))):
            zz = z - 0.54 + i * 0.36
            k.rev([(0.13, 0), (0.0, 0.02)], c if m != MATTE else {"#e8a21c": "#4a3a16", "#1d5b3a": "#14301f"}[c], m, 14)
            v, n, t, *r = k.p[-1]
            rot = lambda a: np.stack([-a[:, 1], a[:, 0], a[:, 2]], -1)
            k.p[-1] = (rot(v) + [-0.235, 5.72, zz], rot(n), t, *r)
            k.box((-0.3, 5.87, zz), (0.16, 0.02, 0.28), "#15171a", MATTE)
    k.box((-0.02, 5.72, 4.6), (0.1, 0.5, 0.06), "#4a4e53", METAL)
    # 보행 신호등
    k.box((0, 2.75, 0.3), (0.3, 0.68, 0.22), "#15171a", MATTE)
    k.box((-0.156, 2.92, 0.3), (0.01, 0.25, 0.17), "#b5281f", RED)
    k.box((-0.156, 2.6, 0.3), (0.01, 0.25, 0.17), "#1fa35c", GREEN)
    k.box((0, 1.05, 0.14), (0.14, 0.24, 0.1), "#d9a514", MATTE)
    return k.out()


def pole():
    """전봇대 (골목): 콘크리트 기둥 + 완철·애자 + 변압기 + 통신함"""
    k = K()
    k.rev([(0.17, 0), (0.115, 8.6), (0, 8.62)], "#a19d95", MATTE, 12)
    k.rev([(0.178, 0.35), (0.176, 0.75)], "#d8b21c", MATTE, 12)
    k.rev([(0.177, 0.75), (0.174, 1.15)], "#232323", MATTE, 12)
    k.rev([(0.175, 1.15), (0.172, 1.55)], "#d8b21c", MATTE, 12)
    for y in (8.15, 7.3):
        k.box((0, y, 0.13), (1.7, 0.09, 0.09), "#8d9296", METAL)
        for x in (-0.75, -0.35, 0.35, 0.75):
            k.rev([(0.03, 0), (0.055, 0.04), (0.03, 0.09), (0.055, 0.13), (0.02, 0.18)], "#e8e6e0", MATTE, 8, (x, y + 0.04, 0.13))
    k.rev([(0.24, 0), (0.26, 0.05), (0.26, 0.75), (0.2, 0.84), (0, 0.86)], "#8f9599", METAL, 14, (0.0, 6.0, 0.42))
    for x in (-0.12, 0.12):
        k.rev([(0.035, 0), (0.05, 0.05), (0.03, 0.1), (0.05, 0.15), (0.02, 0.22)], "#c9c4b8", MATTE, 8, (x, 6.83, 0.42))
    k.box((0.02, 5.0, -0.24), (0.36, 0.5, 0.2), "#c4c6c6", MATTE)
    k.box((0.0, 4.4, 0.22), (0.22, 0.3, 0.14), "#33363a", MATTE)
    k.tube([(0.13, 0.3, 0.1), (0.12, 4.9, 0.08)], 0.03, "#3f4246", MATTE, 6)
    # 매달린 보안등
    k.tube(arc((0, 5.6, 0.1), (0, 5.95, 0.5), (0, 5.85, 1.1), 5), 0.025, "#8d9296", METAL, 6)
    k.box((0, 5.8, 1.2), (0.17, 0.08, 0.42), "#d4d6d6", METAL, (0.8, 0.95))
    k.box((0, 5.752, 1.2), (0.13, 0.02, 0.32), "#fff1d0", LAMP)
    return k.out()


def bollard():
    k = K()
    k.rev([(0.14, 0), (0.14, 0.62), (0.125, 0.74), (0.08, 0.81), (0, 0.83)], "#b7b1a6", MATTE, 14)
    k.rev([(0.143, 0.5), (0.143, 0.58)], "#5f5b55", MATTE, 14)
    return k.out()


def bollard2():
    k = K()
    k.rev([(0.055, 0), (0.055, 0.86), (0.04, 0.9), (0, 0.91)], "#34373b", METAL, 10)
    for y in (0.62, 0.74):
        k.rev([(0.057, y), (0.057, y + 0.05)], "#e9e6da", MATTE, 10)
    return k.out()


def bench():
    k = K()
    for i in range(5):
        k.box((0, 0.44, -0.19 + i * 0.095), (1.7, 0.035, 0.08), "#8a6242", MATTE)
    for i in range(3):
        k.box((0, 0.58 + i * 0.11, -0.27 - i * 0.02), (1.7, 0.085, 0.03), "#8a6242", MATTE)
    for x in (-0.65, 0.65):
        k.box((x, 0.21, 0), (0.05, 0.42, 0.42), "#2f3236", METAL)
        k.box((x, 0.62, -0.28), (0.05, 0.46, 0.03), "#2f3236", METAL)
    return k.out()


def stonebench():
    """인사동 풍 돌 의자"""
    k = K()
    k.box((0, 0.21, 0), (1.5, 0.42, 0.46), "#aaa49a", MATTE, (0.97, 0.94))
    return k.out()


def bin_():
    k = K()
    for x, c in ((-0.27, "#5b6167"), (0.27, "#3f6b57")):
        k.box((x, 0.5, 0), (0.5, 0.92, 0.46), "#8f9498", METAL)
        k.box((x, 0.99, 0), (0.52, 0.07, 0.48), c, MATTE)
        k.box((x, 0.8, 0.232), (0.3, 0.12, 0.01), "#1a1c1e", MATTE)
    return k.out()


def cabinet():
    """보도 위 지상 변압기함"""
    k = K()
    k.box((0, 0.08, 0), (1.55, 0.16, 0.95), "#9a968e", MATTE)
    k.box((0, 0.82, 0), (1.42, 1.34, 0.84), "#8b978d", MATTE)
    k.box((0, 1.51, 0), (1.5, 0.05, 0.92), "#7b877d", MATTE)
    k.box((0, 0.82, 0.425), (0.012, 1.3, 0.006), "#3c423d", MATTE)
    k.box((0.4, 1.1, 0.424), (0.26, 0.16, 0.008), "#e0c22c", MATTE)
    return k.out()


def planter():
    k = K()
    k.box((0, 0.27, 0), (1.3, 0.54, 0.6), "#7b6b5c", MATTE, (1.05, 1.08))
    k.box((0, 0.53, 0), (1.22, 0.04, 0.54), "#4a3f34", MATTE)
    r = np.random.default_rng(2)
    for i in range(34):
        x, z = r.uniform(-0.55, 0.55), r.uniform(-0.22, 0.22)
        h = r.uniform(0.16, 0.42)
        k.box((x, 0.55 + h / 2, z), (r.uniform(0.1, 0.2), h, 0.02), "#ffffff", LEAF, (0.3, 1), 0, r.uniform(0, 3), r.uniform(-0.4, 0.4))
    return k.out()


def aframe():
    """입간판 (그림은 앱이 붙임: 앞뒤 판만)"""
    k = K()
    for s in (-1, 1):
        k.box((0, 0.5, s * 0.17), (0.56, 1.0, 0.03), "#2a2624", MATTE, None, 0, 0, s * -0.2)
        k.box((0, 0.53, s * 0.19), (0.46, 0.8, 0.012), "#f1ead8" if s > 0 else "#1f2a26", MATTE, None, 0, 0, s * -0.2)
        for i in range(5):
            k.box((-0.03 * (i % 2), 0.78 - i * 0.12, s * (0.2 - (0.78 - i * 0.12 - 0.53) * 0.2)), (0.34 - 0.06 * (i % 3), 0.045, 0.012), "#9a3a2c" if (i == 0 and s > 0) else ("#4a4038" if s > 0 else "#d8d4c4"), MATTE, None, 0, 0, s * -0.2)
    return k.out()


def ac():
    """벽에 단 실외기"""
    k = K()
    k.box((0, 0.35, 0), (0.86, 0.64, 0.34), "#dcdcd6", MATTE)
    k.rev([(0.25, 0), (0.25, 0.012), (0.05, 0.02), (0, 0.02)], "#3a3c3e", MATTE, 16)
    v, n, t, *r = k.p[-1]
    rot = lambda a: np.stack([a[:, 0], -a[:, 2], a[:, 1]], -1)
    k.p[-1] = (rot(v) + [-0.12, 0.35, 0.17], rot(n), t, *r)
    for i in range(6):
        k.box((-0.12, 0.13 + i * 0.088, 0.196), (0.5, 0.008, 0.006), "#c9c9c4", MATTE)
    for x in (-0.33, 0.33):
        k.box((x, 0.015, 0), (0.05, 0.05, 0.5), "#9ea2a4", METAL)
    return k.out()


def busstop():
    """버스 정류장 쉼터 (광고판 자리는 지어낸 색면)"""
    k = K()
    for x in (-2.1, 0, 2.1):
        k.box((x, 1.25, -0.62), (0.08, 2.5, 0.08), "#4a4e53", METAL)
        k.box((x, 2.5, 0.05), (0.08, 0.08, 1.5), "#4a4e53", METAL)
    k.box((0, 2.58, 0.05), (4.6, 0.07, 1.7), "#5a5f64", METAL)
    k.box((0, 2.535, 0.05), (4.0, 0.015, 0.12), "#fff6e0", LAMP)
    k.box((0, 1.3, -0.62), (4.1, 1.9, 0.015), "#2b3a40", GLASS)
    k.box((-0.7, 0.45, -0.3), (2.2, 0.05, 0.36), "#8a6242", MATTE)
    for x in (-1.5, 0.1):
        k.box((x, 0.22, -0.3), (0.06, 0.42, 0.3), "#4a4e53", METAL)
    k.box((2.1, 1.25, 0.05), (0.14, 1.9, 1.15), "#3a3e42", METAL)
    k.box((2.02, 1.3, 0.05), (0.01, 1.6, 0.98), "#b7552f", LAMP)
    k.box((2.015, 1.05, 0.05), (0.01, 0.5, 0.7), "#f0e4cc", LAMP)
    k.box((-1.55, 1.95, -0.58), (0.9, 0.5, 0.06), "#101418", MATTE)
    for i in range(3):
        k.box((-1.55, 2.1 - i * 0.13, -0.548), (0.76, 0.05, 0.005), "#e8862a", LAMP)
    k.rev([(0.045, 0), (0.045, 2.9), (0, 2.92)], "#4a4e53", METAL, 8, (-2.7, 0, 0.5))
    k.box((-2.7, 2.6, 0.5), (0.06, 0.55, 0.5), "#2a5caa", MATTE)
    return k.out()


def bike():
    """공공 자전거 (흰 몸통·초록 바퀴 덮개, 로고 없음)"""
    k = K()
    for z in (-0.52, 0.52):
        for s in (1, -1):
            P, T = [], []
            for i in range(20):
                a = i / 20 * 2 * np.pi
                for x, r in ((0.0, 0.33), (0.02, 0.315), (0.0, 0.295)):
                    P.append((x * s, 0.33 + r * np.cos(a), z + r * np.sin(a)))
            for i in range(20):
                j = (i + 1) % 20
                for q in range(2):
                    a, b, c, d = i * 3 + q, j * 3 + q, j * 3 + q + 1, i * 3 + q + 1
                    T += [(a, b, c), (a, c, d)] if s > 0 else [(a, c, b), (a, d, c)]
            k.add(P, T, "#1c1c1e", MATTE)
        for i in range(6):
            a = i / 6 * np.pi
            k.tube([(0, 0.33 + 0.3 * np.cos(a), z + 0.3 * np.sin(a)), (0, 0.33 - 0.3 * np.cos(a), z - 0.3 * np.sin(a))], 0.004, "#b9bcbe", METAL, 3)
    w = "#e9ece9"
    k.tube([(0, 0.36, 0.5), (0, 0.98, 0.34)], 0.022, w, PAINT, 6)
    k.tube([(0, 0.88, 0.36), (0, 0.38, 0.0), (0, 0.33, -0.5)], 0.03, w, PAINT, 6)
    k.tube([(0, 0.36, -0.02), (0, 0.86, -0.2)], 0.024, w, PAINT, 6)
    k.tube([(-0.28, 1.04, 0.26), (0, 1.02, 0.34), (0.28, 1.04, 0.26)], 0.014, "#2b2c2e", METAL, 6)
    k.box((0, 0.9, -0.21), (0.17, 0.06, 0.26), "#1c1c1e", MATTE)
    k.box((0, 0.6, -0.52), (0.06, 0.06, 0.5), "#3fa266", PAINT)
    k.box((0, 0.88, 0.52), (0.34, 0.24, 0.26), "#3a3d40", METAL, (1.15, 1.1))
    return k.out()


def taxisign():
    k = K()
    k.box((0, 0.075, 0), (0.62, 0.15, 0.2), "#fff3d0", LAMP, (0.86, 0.8))
    return k.out()


def rock():
    """인사동 물확·자연석 놓인 자리"""
    from sdf import ellipsoid, nets, decimate, grad, smin

    f = lambda P: smin(ellipsoid(P, (0, 0.18, 0), (0.55, 0.34, 0.4)), ellipsoid(P, (0.2, 0.3, 0.1), (0.3, 0.26, 0.26)), 0.1) + 0.03 * np.sin(P[..., 0] * 9 + 2 * np.sin(P[..., 1] * 7)) * np.sin(P[..., 2] * 11 + P[..., 1] * 5)
    v, t = nets(f, (-0.8, -0.1, -0.7), (0.8, 0.8, 0.7), 0.05)
    v, t = decimate(v, t, 260)
    n = grad(f, v)
    return [join([(v, n, t, "#8f8a80", 0, MATTE, np.clip(0.55 + v[:, 1], 0.5, 1), 0)])]


ALL = dict(lamp=lamp, lantern=lantern, signal=signal, pole=pole, bollard=bollard, bollard2=bollard2, bench=bench, stonebench=stonebench, bin=bin_, cabinet=cabinet, planter=planter, aframe=aframe, ac=ac, busstop=busstop, bike=bike, taxisign=taxisign, rock=rock)

if __name__ == "__main__":
    for n, f in ALL.items():
        L = f()
        print(n, len(L[0]["pos"]), len(L[0]["idx"]))
        np.savez(f"/tmp/c_{n}.npz", **{f"{k}0": v for k, v in L[0].items()})
