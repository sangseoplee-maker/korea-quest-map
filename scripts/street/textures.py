"""걸어보기(거리 높이) 바닥·벽 재질을 코드로 직접 그림 — 사진·로드뷰를 쓰지 않음 (numpy 잡음 + 무늬 계산).

만드는 것 (public/street/):
  ground-c.webp / ground-n.webp : 바닥 8가지를 세로로 이어 붙인 띠 (색 / 법선xy+거칠기)
  wall-c.webp / wall-n.webp     : 벽 10가지 띠
칸마다 512×512, 이음매 없이 반복. 실제 크기(m)는 SIZE_*와 앱 street/textures.ts의 표가 같아야 함.

쓰는 법: python3 scripts/street/textures.py [미리보기 폴더]
"""
import sys, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

N = 512
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "public", "street")
rng = np.random.default_rng(20261223)


# ───────── 이음매 없는 잡음
def spectral(beta=1.0, seed=0, lo=0, hi=1e9, n=N):
    r = np.random.default_rng(seed)
    f = np.fft.fft2(r.standard_normal((n, n)))
    k = np.hypot(np.fft.fftfreq(n)[:, None] * n, np.fft.fftfreq(n)[None, :] * n)
    k[0, 0] = 1
    a = k ** (-beta) * (k >= lo) * (k <= hi)
    a[0, 0] = 0
    x = np.real(np.fft.ifft2(f * a))
    return (x - x.mean()) / (x.std() + 1e-9)


def cells(nx, ny, seed=0, jitter=0.9, n=N):
    """보로노이: (가장 가까운 거리, 둘째 거리, 번호) — 거리 단위는 칸"""
    r = np.random.default_rng(seed)
    px = (np.arange(nx)[None, :] + 0.5 + (r.random((ny, nx)) - 0.5) * jitter)
    py = (np.arange(ny)[:, None] + 0.5 + (r.random((ny, nx)) - 0.5) * jitter)
    y, x = np.mgrid[0:n, 0:n]
    fx, fy = (x + 0.5) / n * nx, (y + 0.5) / n * ny
    ix, iy = fx.astype(int), fy.astype(int)
    d1 = np.full((n, n), 9.0)
    d2 = np.full((n, n), 9.0)
    idm = np.zeros((n, n), int)
    for oy in (-1, 0, 1):
        for ox in (-1, 0, 1):
            cx, cy = ix + ox, iy + oy
            wx, wy = cx % nx, cy % ny
            dx = px[wy, wx] + (cx - wx) - fx
            dy = py[wy, wx] + (cy - wy) - fy
            d = np.hypot(dx, dy)
            near = d < d1
            d2 = np.where(near, d1, np.minimum(d2, d))
            idm = np.where(near, wy * nx + wx, idm)
            d1 = np.where(near, d, d1)
    return d1, d2, idm


def blur(a, r):
    """이음매 없는 흐림 (FFT 가우시안)"""
    n = a.shape[0]
    k2 = (np.fft.fftfreq(n)[:, None] ** 2 + np.fft.fftfreq(n)[None, :] ** 2)
    return np.real(np.fft.ifft2(np.fft.fft2(a) * np.exp(-2 * (np.pi * r) ** 2 * k2)))


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def col(h):
    return np.array([int(h[i : i + 2], 16) / 255 for i in (1, 3, 5)])


def blocks(w, h, size, joint, bond=0.5, seed=0, wob=0.0, chamfer=0.006, offs=None):
    """반복 벽돌·블록. size = 타일 실제 크기(m). 반환: 줄눈에서 안쪽으로 거리(m, 0이면 줄눈), 블록 번호, 칸 안 좌표(u, v)"""
    y, x = np.mgrid[0:N, 0:N]
    X, Y = (x + 0.5) / N * size, (y + 0.5) / N * size
    if wob:
        X = X + spectral(1.6, seed + 91, 2, 60) * wob
        Y = Y + spectral(1.6, seed + 92, 2, 60) * wob
    rows = int(round(size / h))
    cols = int(round(size / w))
    h, w = size / rows, size / cols
    row = np.floor(Y / h)
    shift = (row * bond) % 1.0 if offs is None else np.asarray(offs)[row.astype(int) % len(offs)]
    cx = X / w + shift
    ci = np.floor(cx)
    u, v = (cx - ci) * w, Y - row * h
    d = np.minimum(np.minimum(u, w - u), np.minimum(v, h - v)) - joint / 2
    idm = ((row.astype(int) % rows) * 1000 + (ci.astype(int) % cols))
    return d, idm, u / w, v / h


def per(idm, seed, lo=0.0, hi=1.0):
    """블록마다 고른 난수"""
    r = np.random.default_rng(seed).random(200003)
    return lo + (hi - lo) * r[(idm * 7919 + seed * 31) % 200003]


# ───────── 재질: 함수마다 (색 HxWx3 0..1 sRGB, 높이 m, 거칠기, 타일 크기 m)
def asphalt():
    S = 3.0
    g = 0.335 + 0.012 * spectral(1.3, 1, 2, 30)
    fine = spectral(0.1, 2, 60)
    d1, d2, idm = cells(210, 210, 3)
    stone = per(idm, 4)
    chip = smooth(0.46, 0.25, d1)  # 골재 알
    tone = np.where(stone > 0.82, 0.13, np.where(stone > 0.6, 0.045, np.where(stone < 0.25, -0.055, 0.0)))
    g = g + chip * tone + 0.012 * fine
    c = np.stack([g * 1.0, g * 1.0, g * 1.012], -1)
    h = chip * 0.0016 * (0.4 + stone) + 0.0004 * fine + 0.0012 * spectral(1.6, 5, 2, 20)
    r = 0.93 - 0.1 * chip * (stone > 0.6)
    return c, h, r, S


def paver():
    """서울 보도블록: 30×15cm 회색 블록 세 톤 (엇갈려 깔기)"""
    S = 2.4
    d, idm, u, v = blocks(0.30, 0.15, S, 0.005, 0.5, 11)
    t = per(idm, 12)
    base = np.where((t > 0.78)[..., None], col("#928f8b"), np.where((t < 0.2)[..., None], col("#b9b5ac"), col("#a6a39d")))
    c = base * (1 + 0.09 * (per(idm, 13) - 0.5))[..., None]
    fine = spectral(0.2, 14, 40)
    grit = cells(256, 256, 15)[0]
    c = c * (1 + 0.035 * fine + 0.05 * (0.4 - grit))[..., None] * (1 + 0.03 * spectral(1.5, 16, 1, 8))[..., None]
    e = smooth(0.0, 0.006, d)
    j = smooth(-0.0005, 0.0015, d)
    joint = col("#5d5a52")
    c = c * (0.82 + 0.18 * e)[..., None]
    c = joint * (1 - j[..., None]) + c * j[..., None]
    h = e * 0.004 + (per(idm, 17) - 0.5) * 0.0015 + 0.0005 * fine + (u - 0.5) * (per(idm, 18) - 0.5) * 0.002
    return c, h, 0.86 + 0.06 * (1 - j), S


def granite_tex(seed, tone="#b9b5ae", k=1.0):
    """화강석 표면: 흰·검은·분홍 알갱이"""
    d1, _, idm = cells(230, 230, seed)
    s = per(idm, seed + 1)
    sp = smooth(0.7, 0.2, d1)
    g = np.where(s > 0.86, -0.27, np.where(s > 0.7, -0.1, np.where(s < 0.25, 0.09, 0.0))) * sp * k
    fine = spectral(0.3, seed + 2, 30)
    base = col(tone)
    pink = np.where((s > 0.25) & (s < 0.36), 1.0, 0.0) * sp
    c = base[None, None] * (1 + g + 0.025 * fine)[..., None]
    c = c + pink[..., None] * np.array([0.03, 0.0, -0.015])
    return c, fine


def slab():
    """화강석 판석 60×30cm (세종대로·광장 보도)"""
    S = 2.4
    d, idm, u, v = blocks(0.60, 0.30, S, 0.005, 0.5, 21)
    c, fine = granite_tex(22, "#b3afa8")
    c = c * (1 + 0.13 * (per(idm, 23) - 0.5))[..., None]
    c = c * (1 + 0.03 * spectral(1.6, 24, 1, 10))[..., None]
    e, j = smooth(0, 0.004, d), smooth(-0.001, 0.0012, d)
    c = c * (0.86 + 0.14 * e)[..., None]
    c = col("#6b675f") * (1 - j[..., None]) + c * j[..., None]
    h = e * 0.003 + (per(idm, 25) - 0.5) * 0.001 + 0.0005 * fine
    return c, h, 0.78 + 0.1 * (1 - j) - 0.04 * per(idm, 26), S


def dark_paver():
    """인사동 풍: 짙은 전돌 23×11.4cm + 결 다른 회색 돌"""
    S = 1.84
    d, idm, u, v = blocks(0.23, 0.115, S, 0.007, 0.5, 31, wob=0.0006)
    t = per(idm, 32)
    base = np.where((t > 0.7)[..., None], col("#6d6a66"), np.where((t < 0.25)[..., None], col("#4b4a4b"), col("#5b5957")))
    fine = spectral(0.35, 33, 20)
    c = base * (1 + 0.16 * (per(idm, 34) - 0.5) + 0.06 * fine)[..., None]
    wear = smooth(0.2, 1.6, spectral(1.4, 35, 1, 12))
    c = c * (1 + 0.14 * wear)[..., None]
    e, j = smooth(0, 0.008, d), smooth(-0.0015, 0.0015, d)
    c = c * (0.8 + 0.2 * e)[..., None]
    c = col("#7a7468") * (1 - j[..., None]) + c * j[..., None]
    h = e * 0.005 + (per(idm, 36) - 0.5) * 0.002 + 0.0007 * fine
    return c, h, 0.8 + 0.12 * (1 - j) - 0.12 * wear * j, S


def concrete():
    """골목 콘크리트 포장: 빗자루 자국·얼룩·실금"""
    S = 3.0
    big = spectral(1.7, 41, 1, 24)
    fine = spectral(0.2, 42, 50)
    broom = blur(np.random.default_rng(43).standard_normal((N, N)), 0.0)
    f = np.fft.fft2(broom)
    ky, kx = np.fft.fftfreq(N)[:, None] * N, np.fft.fftfreq(N)[None, :] * N
    broom = np.real(np.fft.ifft2(f * np.exp(-((kx / 6) ** 2)) * (np.abs(ky) > 20)))
    broom /= broom.std()
    g = 0.60 + 0.035 * big + 0.016 * fine + 0.012 * broom
    # 모래알 드러난 곳
    d1, _, idm = cells(180, 180, 44)
    worn = smooth(0.4, 1.5, spectral(1.5, 45, 1, 14))
    g = g + worn * smooth(0.4, 0.1, d1) * (per(idm, 46) - 0.55) * 0.3
    # 실금: 두 잡음의 0 근처
    cr = np.abs(spectral(1.9, 47, 1, 60))
    crack = smooth(0.012, 0.0, cr) * smooth(0.2, 1.0, spectral(1.6, 48, 1, 6))
    g = g * (1 - 0.5 * crack)
    c = np.stack([g * 1.0, g * 0.985, g * 0.95], -1)
    h = 0.0006 * broom + 0.0015 * big - 0.004 * crack + 0.0006 * fine
    return c, h, 0.9 + 0 * g, S


def flagstone():
    """북촌 골목 돌 포장: 크기 섞인 화강석 판돌"""
    S = 2.4
    d, idm, u, v = blocks(0.40, 0.20, S, 0.012, 0.5, 51, wob=0.0022, offs=[0, 0.37, 0.72, 0.18, 0.55, 0.9, 0.3, 0.66, 0.08, 0.45, 0.8, 0.22])
    c, fine = granite_tex(52, "#a8a196", 0.8)
    t = per(idm, 53)
    warm = np.where((t > 0.65)[..., None], col("#b0a692") / col("#a8a196"), np.where((t < 0.25)[..., None], col("#96938e") / col("#a8a196"), 1.0))
    c = c * warm * (1 + 0.16 * (per(idm, 54) - 0.5))[..., None]
    e, j = smooth(0, 0.014, d), smooth(-0.003, 0.002, d)
    c = c * (0.78 + 0.22 * e)[..., None]
    c = col("#716a5d") * (1 - j[..., None]) + c * j[..., None]
    rough = spectral(1.1, 55, 6, 90)
    h = e * 0.007 + (per(idm, 56) - 0.5) * 0.004 + 0.0012 * rough
    return c, h, 0.86 + 0.06 * (1 - j), S


def grass():
    """잔디 (색은 앱에서 계절로 물들임 — 여기선 밝기 위주)"""
    S = 2.0
    r = np.random.default_rng(61)
    img = Image.new("L", (N * 2, N * 2), 60)
    dr = ImageDraw.Draw(img)
    M = N * 2
    for i in range(26000):
        x, y = r.random(2) * M
        a = r.normal(-np.pi / 2, 0.9)
        L = r.uniform(10, 26)
        g = int(np.clip(r.normal(60 + 110 * i / 26000, 26), 20, 235))
        for ox in (-M, 0, M):
            for oy in (-M, 0, M):
                X, Y = x + ox, y + oy
                if -30 < X < M + 30 and -30 < Y < M + 30:
                    dr.line([X, Y, X + np.cos(a) * L, Y + np.sin(a) * L], fill=g, width=2)
    g = np.asarray(img.resize((N, N), Image.LANCZOS)).astype(float) / 255
    g = 0.42 + (g - g.mean()) * 0.85 + 0.03 * spectral(1.5, 62, 1, 10)
    c = np.stack([g, g, g], -1)
    return c, g * 0.012, 0.95 + 0 * g, S


def masato():
    """궁궐 마당 마사토: 굵은 모래·잔돌"""
    S = 2.4
    d1, _, idm = cells(150, 150, 71)
    s = per(idm, 72)
    fine = spectral(0.15, 73, 60)
    big = spectral(1.3, 74, 3, 24)
    peb = smooth(0.42, 0.15, d1) * (s > 0.72)
    g = 1 + 0.05 * fine + 0.05 * big + peb * (per(idm, 75) - 0.45) * 0.5
    c = col("#bfa987")[None, None] * g[..., None]
    c = c * (1 - 0.04 * smooth(0.5, 1.6, spectral(1.4, 76, 1, 8)))[..., None]
    return c, peb * 0.004 + 0.0008 * fine + 0.002 * big, 0.96 + 0 * g, S


# ───────── 벽
def brick(pal, jointc, seed, S=2.0, w=0.20, h=0.0667, joint=0.010, rough=0.85, stain=0.12):
    d, idm, u, v = blocks(w, h, S, joint, 0.5, seed, wob=0.0005)
    t = per(idm, seed + 1)
    pc = np.array([col(p) for p in pal])
    base = pc[(t * len(pal)).astype(int) % len(pal)]
    fine = spectral(0.5, seed + 2, 12)
    pits = cells(200, 200, seed + 3)
    c = base * (1 + 0.14 * (per(idm, seed + 4) - 0.5) + 0.05 * fine)[..., None]
    c = c * (1 - 0.12 * (smooth(0.3, 0.05, pits[0]) * (per(pits[2], seed + 5) > 0.7)))[..., None]
    e, j = smooth(0, 0.006, d), smooth(-0.001, 0.0015, d)
    jn = col(jointc)[None, None] * (1 + 0.06 * spectral(0.3, seed + 6, 40))[..., None]
    c = c * (0.85 + 0.15 * e)[..., None]
    c = jn * (1 - j[..., None]) + c * j[..., None]
    c = c * (1 - stain * smooth(0.3, 1.8, spectral(1.6, seed + 7, 1, 10)))[..., None]
    H = e * 0.006 + (per(idm, seed + 8) - 0.5) * 0.002 + 0.0006 * fine
    return c, H, rough + 0.05 * (1 - j), S


def stone_panel():
    """화강석 외장 판 120×60cm"""
    S = 2.4
    d, idm, u, v = blocks(1.2, 0.6, S, 0.008, 0.0, 111)
    c, fine = granite_tex(112, "#c2bbaf", 0.55)
    c = c * (1 + 0.07 * (per(idm, 113) - 0.5))[..., None]
    streak = spectral(1.2, 114, 1, 60)
    c = c * (1 - 0.05 * smooth(0.4, 2.0, streak))[..., None]
    j = smooth(-0.001, 0.002, d)
    c = col("#5f5b55") * (1 - j[..., None]) + c * j[..., None]
    return c, j * 0.006 + 0.0003 * fine, 0.62 + 0.25 * (1 - j), S


def exposed():
    """노출 콘크리트 180×90cm 거푸집, 콘 구멍"""
    S = 1.8
    d, idm, u, v = blocks(1.8, 0.9, S, 0.006, 0.0, 121)
    big, fine = spectral(1.7, 122, 1, 40), spectral(0.3, 123, 40)
    g = 0.66 + 0.025 * big + 0.01 * fine + 0.02 * (per(idm, 124) - 0.5)
    d1, _, i2 = cells(120, 120, 125)
    g = g - 0.12 * smooth(0.22, 0.08, d1) * (per(i2, 126) > 0.86)
    y, x = np.mgrid[0:N, 0:N]
    X, Y = (x + 0.5) / N * S, (y + 0.5) / N * S
    hole = np.zeros((N, N))
    for hx in (0.3, 0.9, 1.5):
        for hy in (0.225, 0.675, 1.125, 1.575):
            hole = np.maximum(hole, smooth(0.017, 0.013, np.hypot(X - hx, Y - hy)))
    g = g * (1 - 0.55 * hole)
    j = smooth(-0.001, 0.002, d)
    g = g * (0.72 + 0.28 * j)
    c = np.stack([g, g * 0.985, g * 0.955], -1)
    return c, -0.008 * hole + 0.003 * j + 0.0006 * fine + 0.001 * big, 0.74 + 0.1 * (1 - j), S


def stucco():
    S = 2.4
    f1, f2 = spectral(0.7, 131, 24, 220), spectral(1.8, 132, 1, 12)
    g = 0.86 + 0.012 * f1 + 0.018 * f2
    c = np.stack([g, g * 0.985, g * 0.95], -1)
    return c, 0.0011 * f1, 0.92 + 0 * g, S


def mosaic():
    """80~90년대 상가 외벽 타일 9.5×4.5cm"""
    S = 1.6
    d, idm, u, v = blocks(0.10, 0.05, S, 0.006, 0.0, 141)
    c = col("#cfc4ae") * (1 + 0.15 * (per(idm, 142) - 0.5))[..., None]
    c = c * (1 - 0.14 * smooth(0.2, 1.6, spectral(1.6, 143, 1, 8)))[..., None]
    e, j = smooth(0, 0.004, d), smooth(-0.0005, 0.001, d)
    c = col("#8f887b") * (1 - j[..., None]) + c * j[..., None]
    return c, e * 0.003 + (per(idm, 144) - 0.5) * 0.001, 0.38 + 0.5 * (1 - j), S


def palace_wall():
    """궁궐 담장: 사괴석(네모진 화강석) + 흰 회 줄눈"""
    S = 2.4
    d, idm, u, v = blocks(0.34, 0.30, S, 0.034, 0.5, 151, wob=0.0032, offs=[0.0, 0.52, 0.13, 0.61, 0.06, 0.47, 0.17, 0.57])
    c, fine = granite_tex(152, "#b5a894", 0.7)
    t = per(idm, 153)
    warm = np.where((t > 0.7)[..., None], col("#c3af93") / col("#b5a894"), np.where((t < 0.3)[..., None], col("#a39d94") / col("#b5a894"), 1.0))
    c = c * warm * (1 + 0.2 * (per(idm, 154) - 0.5))[..., None]
    rough = spectral(1.0, 155, 5, 80)
    c = c * (1 + 0.05 * rough)[..., None]
    e, j = smooth(0, 0.03, d), smooth(-0.003, 0.003, d)
    c = c * (0.8 + 0.2 * e)[..., None]
    lime = col("#ddd8cc")[None, None] * (1 + 0.04 * spectral(0.6, 156, 10))[..., None]
    c = lime * (1 - j[..., None]) + c * j[..., None]
    c = c * (1 - 0.1 * smooth(0.3, 1.8, spectral(1.5, 157, 1, 8)))[..., None]
    h = np.sqrt(np.clip(d, 0, 0.05) / 0.05) * 0.028 + 0.003 * rough * j + (per(idm, 158) - 0.5) * 0.008 * j
    return c, h, 0.88 + 0 * d, S


def hanok_brick():
    """한옥 담 전돌: 검회색 벽돌 + 굵은 흰 줄눈"""
    S = 2.0
    c, h, r, S = brick(["#4c4d50", "#56575a", "#434447", "#5d5c5b"], "#d9d5ca", 161, S, 0.25, 0.0833, 0.016, 0.86, 0.08)
    return c, h, r, S


def wood():
    """세로 나무 판 (15cm)"""
    S = 1.8
    y, x = np.mgrid[0:N, 0:N]
    X = (x + 0.5) / N * S
    n = 12
    w = S / n
    i = np.floor(X / w).astype(int)
    u = X - i * w
    d = np.minimum(u, w - u) - 0.003
    r = np.random.default_rng(171)
    f = np.fft.fft2(r.standard_normal((N, N)))
    ky, kx = np.fft.fftfreq(N)[:, None] * N, np.fft.fftfreq(N)[None, :] * N
    grain = np.real(np.fft.ifft2(f * np.exp(-((ky / 5) ** 2)) * np.maximum(np.abs(kx), 6) ** -0.5 * (np.abs(kx) > 4)))
    grain /= grain.std()
    t = per(i, 172)
    c = col("#7c5a3e") * (1 + 0.28 * (t - 0.5) + 0.09 * grain)[..., None]
    j = smooth(-0.001, 0.002, d)
    c = c * (0.25 + 0.75 * j)[..., None]
    return c, j * 0.006 + 0.0005 * grain, 0.66 + 0 * X, S


def plaster_wood():
    """검은 금속 골판 (요즘 상가·갤러리)"""
    S = 1.6
    y, x = np.mgrid[0:N, 0:N]
    X = (x + 0.5) / N * S
    w = 0.1
    u = (X / w) % 1.0
    prof = smooth(0.1, 0.25, u) * smooth(0.75, 0.6, u)
    fine = spectral(0.4, 181, 20)
    g = 0.235 + 0.01 * fine + 0.012 * spectral(1.6, 182, 1, 20)
    c = np.stack([g * 0.98, g, g * 1.03], -1)
    c = c * (0.86 + 0.14 * prof)[..., None]
    return c, prof * 0.012, 0.45 + 0.05 * fine, S


GROUND = [asphalt, paver, slab, dark_paver, concrete, flagstone, grass, masato]
WALL = [
    lambda: brick(["#8d4a38", "#9a5542", "#7f4132", "#a4634c"], "#a39d93", 81),
    lambda: brick(["#b9a78c", "#c4b59b", "#ab9a80", "#cbbda6"], "#8f887c", 91, rough=0.8),
    stone_panel,
    exposed,
    stucco,
    mosaic,
    palace_wall,
    hanok_brick,
    wood,
    plaster_wood,
]


def normal(h, S):
    px = S / N
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / (2 * px)
    gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) / (2 * px)
    n = np.stack([-gx, gy, np.ones_like(h)], -1)  # v는 위쪽이 + (이미지 아래로 갈수록 -)
    return n / np.linalg.norm(n, axis=-1, keepdims=True)


def strip(funcs, name, prev):
    cs, ns = [], []
    for i, f in enumerate(funcs):
        c, h, r, S = f()
        # 오목한 곳 그늘 (높이를 흐려 뺀 것)
        cav = np.clip((blur(h, 3) - h) / 0.006, 0, 1)
        c = np.clip(c * (1 - 0.35 * cav)[..., None], 0, 1)
        n = normal(h, S)
        nr = np.stack([n[..., 0] * 0.5 + 0.5, n[..., 1] * 0.5 + 0.5, np.clip(np.broadcast_to(r, h.shape), 0.05, 1)], -1)
        cs.append((c * 255 + 0.5).astype(np.uint8))
        ns.append((np.clip(nr, 0, 1) * 255 + 0.5).astype(np.uint8))
    C, Nn = np.concatenate(cs, 0), np.concatenate(ns, 0)
    os.makedirs(OUT, exist_ok=True)
    Image.fromarray(C).save(os.path.join(OUT, f"{name}-c.webp"), quality=88, method=6)
    Image.fromarray(Nn).save(os.path.join(OUT, f"{name}-n.webp"), quality=90, method=6)
    if prev:
        k = len(cs)
        w = Image.new("RGB", (N * min(5, k), N * ((k + 4) // 5)))
        for i, a in enumerate(cs):
            w.paste(Image.fromarray(a), ((i % 5) * N, (i // 5) * N))
        w.resize((w.width // 2, w.height // 2), Image.LANCZOS).save(os.path.join(prev, f"{name}.png"))


if __name__ == "__main__":
    prev = sys.argv[1] if len(sys.argv) > 1 else None
    if prev:
        os.makedirs(prev, exist_ok=True)
    strip(GROUND, "ground", prev)
    strip(WALL, "wall", prev)
    print({f: os.path.getsize(os.path.join(OUT, f)) for f in sorted(os.listdir(OUT))})
