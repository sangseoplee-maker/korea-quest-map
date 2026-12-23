"""
청계천 다리 19곳 (모전교~비우당교)을 블렌더로 → public/models/lm/cheonggye.glb (노드 하나 = 다리 하나, 이름 = src/data/cheonggye.json 의 br.id)

실행: pip install bpy && python3 scripts/blender/cheonggye_bridges.py [--preview]

치수: 폭(w, 물길 방향)·연장(l)은 서울시설공단 청계천 누리집 '복원다리와 조형물'의 제원, 옹벽 사이 거리는 cheonggye.json 의 axis(OpenStreetMap 윤곽).
모양: 같은 누리집의 다리별 사진(공공누리 출처표시)을 보고 비례를 맞춤. 사진을 재질로 쓰지 않음. 높이·부재 굵기는 사진 비례로 잡은 어림값.

좌표: three.js 좌표(x = 하류, y = 위, z = 남쪽, 미터)로 짓고 y = 0 이 길 높이, 물 바닥 -4.8.
지도에서는 cheonggyeBridges.ts 가 실제 자리에 놓고 재질 이름마다 제 재질을 입힘. 아스팔트·차선은 three.js 쪽에서 그림.
꼭짓점 색 = 틈 그늘(주변 가림) 구운 값. 용량을 줄이려고 좌표는 16비트 정수(KHR_mesh_quantization)로 직접 씀.
"""
import json
import math
import os
import struct
import sys

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..", "..")
OUT = os.path.join(ROOT, "public", "models", "lm", "cheonggye.glb")
DATA = json.load(open(os.path.join(ROOT, "src", "data", "cheonggye.json"), encoding="utf-8"))
BED, PATH = -4.8, -3.9
TOP = 0.6  # 찻길 바로 아래 구조물 윗면
WALKY = 0.8  # 다리 위 보도


def walls(x):
    """그 자리 북쪽·남쪽 옹벽까지 거리"""
    A = DATA["axis"]
    for a, b in zip(A, A[1:]):
        if a[0] <= x <= b[0]:
            t = (x - a[0]) / (b[0] - a[0])
            return a[2] + (b[2] - a[2]) * t, a[3] + (b[3] - a[3]) * t
    raise ValueError(x)


class P:
    """재질별 면 모음. 점은 (x, y, z) three 좌표"""

    def __init__(self, name):
        self.name = name
        self.f = []  # (재질, 점들, 매끈?)

    def face(self, mat, pts, smooth=False):
        self.f.append((mat, [tuple(p) for p in pts], smooth))

    def box(self, mat, x0, x1, y0, y1, z0, z1, bottom=True, seg=0.0):
        """축에 맞춘 상자. seg > 0 이면 윗·밑·옆면을 그 길이로 나눔 (그늘이 부드럽게 구워지게)"""
        if x0 > x1:
            x0, x1 = x1, x0
        if z0 > z1:
            z0, z1 = z1, z0
        nx = max(1, round((x1 - x0) / seg)) if seg else 1
        nz = max(1, round((z1 - z0) / seg)) if seg else 1
        xs = [x0 + (x1 - x0) * i / nx for i in range(nx + 1)]
        zs = [z0 + (z1 - z0) * i / nz for i in range(nz + 1)]
        for i in range(nx):
            a, b = xs[i], xs[i + 1]
            for j in range(nz):
                c, d = zs[j], zs[j + 1]
                self.face(mat, [(a, y1, d), (b, y1, d), (b, y1, c), (a, y1, c)])
                if bottom:
                    self.face(mat, [(a, y0, c), (b, y0, c), (b, y0, d), (a, y0, d)])
            self.face(mat, [(a, y0, z1), (b, y0, z1), (b, y1, z1), (a, y1, z1)])
            self.face(mat, [(b, y0, z0), (a, y0, z0), (a, y1, z0), (b, y1, z0)])
        for j in range(nz):
            c, d = zs[j], zs[j + 1]
            self.face(mat, [(x1, y0, d), (x1, y0, c), (x1, y1, c), (x1, y1, d)])
            self.face(mat, [(x0, y0, c), (x0, y0, d), (x0, y1, d), (x0, y1, c)])

    def beam(self, mat, a, b, w, h=None):
        """a→b 네모 막대"""
        h = h or w
        a, b = Vector(a), Vector(b)
        d = (b - a).normalized()
        up = Vector((0, 1, 0)) if abs(d.y) < 0.95 else Vector((1, 0, 0))
        s = d.cross(up).normalized() * (w / 2)
        u = s.cross(d).normalized() * (h / 2)
        A = [a + s + u, a - s + u, a - s - u, a + s - u]
        B = [q + (b - a) for q in A]
        for i in range(4):
            j = (i + 1) % 4
            self.out(mat, [A[i], A[j], B[j], B[i]], (a + b) / 2)
        self.out(mat, A, b)
        self.out(mat, B, a)

    def out(self, mat, pts, center, smooth=False):
        """center 반대쪽을 앞면으로"""
        p = [Vector(q) for q in pts]
        n = (p[1] - p[0]).cross(p[2] - p[0])
        c = sum(p, Vector()) / len(p)
        if n.dot(c - Vector(center)) < 0:
            p.reverse()
        self.face(mat, p, smooth)

    def tube(self, mat, pts, r, n=6, caps=True):
        """점들을 잇는 둥근 관 (매끈)"""
        pts = [Vector(p) for p in pts]
        rings = []
        for i, p in enumerate(pts):
            d = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
            up = Vector((0, 1, 0)) if abs(d.y) < 0.9 else Vector((1, 0, 0))
            s = d.cross(up).normalized()
            u = s.cross(d).normalized()
            rr = r(i / (len(pts) - 1)) if callable(r) else r
            rings.append([p + (s * math.cos(k / n * math.tau) + u * math.sin(k / n * math.tau)) * rr for k in range(n)])
        for i in range(len(rings) - 1):
            for k in range(n):
                j = (k + 1) % n
                self.out(mat, [rings[i][k], rings[i][j], rings[i + 1][j], rings[i + 1][k]], (pts[i] + pts[i + 1]) / 2, True)
        if caps:
            self.out(mat, rings[0], pts[1])
            self.out(mat, rings[-1], pts[-2])

    def lathe(self, mat, x, z, prof, n=8, smooth=True):
        """(반지름, 높이) 줄을 돌림"""
        for (r0, y0), (r1, y1) in zip(prof, prof[1:]):
            for k in range(n):
                a, b = k / n * math.tau, (k + 1) / n * math.tau
                q = [(x + r0 * math.cos(a), y0, z + r0 * math.sin(a)), (x + r0 * math.cos(b), y0, z + r0 * math.sin(b)),
                     (x + r1 * math.cos(b), y1, z + r1 * math.sin(b)), (x + r1 * math.cos(a), y1, z + r1 * math.sin(a))]
                if r0 < 1e-4:
                    q = [q[0], q[2], q[3]]
                elif r1 < 1e-4:
                    q = [q[0], q[1], q[2]]
                self.out(mat, q, (x, (y0 + y1) / 2 - (0.001 if r1 < r0 else -0.001), z), smooth)

    def strip(self, mat, A, B, face, smooth=False):
        """점 줄 A·B 사이 띠. face = 앞면이 향할 쪽"""
        F = Vector(face)
        for i in range(len(A) - 1):
            q = [Vector(A[i]), Vector(A[i + 1]), Vector(B[i + 1]), Vector(B[i])]
            n = (q[2] - q[0]).cross(q[3] - q[1])
            if n.dot(F) < 0:
                q.reverse()
            self.face(mat, q, smooth)


# ───────────────────────── 공용 부재 ─────────────────────────
def slab(p, w, n, s, mat="conc", depth=0.9, girders=True, seg=4.0):
    """상판 + 밑면 거더. 옹벽 안으로 0.6m 물려 넣음"""
    p.box(mat, -w / 2 + 0.05, w / 2 - 0.05, TOP - 0.35, TOP, n - 0.6, s + 0.6, seg=seg)
    if girders:
        k = max(2, round(w / 3.4))
        for i in range(k):
            x = -w / 2 + 1.4 + (w - 2.8) * i / (k - 1)
            p.box("concD", x - 0.3, x + 0.3, TOP - depth, TOP - 0.35, n - 0.4, s + 0.4)


def sidewalks(p, w, n, s, wd=3.3, mat="deckS"):
    for sx in (-1, 1):
        p.box(mat, sx * (w / 2 - wd), sx * (w / 2), TOP - 0.05, WALKY, n - 0.5, s + 0.5, bottom=False)


def rail(p, x, z0, z1, y=WALKY, h=1.1, post="railG", glass="glassG", gap=2.2, top=None):
    """기둥 + 위아래 가로대 + 유리(또는 살) 난간 — z 방향"""
    k = max(1, round((z1 - z0) / gap))
    for i in range(k + 1):
        z = z0 + (z1 - z0) * i / k
        p.box(post, x - 0.04, x + 0.04, y, y + h, z - 0.05, z + 0.05, bottom=False)
    p.box(top or post, x - 0.06, x + 0.06, y + h - 0.02, y + h + 0.07, z0, z1)
    p.box(post, x - 0.03, x + 0.03, y + 0.1, y + 0.16, z0, z1)
    if glass:
        p.face(glass, [(x, y + 0.16, z0), (x, y + 0.16, z1), (x, y + h - 0.02, z1), (x, y + h - 0.02, z0)])


def bars(p, x, z0, z1, y=WALKY, h=1.05, mat="steelL", gap=0.6):
    k = max(1, round((z1 - z0) / gap))
    for i in range(k + 1):
        z = z0 + (z1 - z0) * i / k
        p.box(mat, x - 0.03, x + 0.03, y, y + h, z - 0.03, z + 0.03, bottom=False)
    for yy in (0.35, 0.7, h):
        p.box(mat, x - 0.035, x + 0.035, y + yy - 0.03, y + yy + 0.03, z0, z1)


LOTUS = [(0.2, 0.0), (0.2, 0.16), (0.13, 0.22), (0.21, 0.3), (0.24, 0.42), (0.19, 0.56), (0.08, 0.66), (0.0, 0.7)]


def trad_rail(p, x, z0, z1, y, mat="stoneP", gap=1.9, h=0.62, cap=1.0, yof=None, big=True):
    """전통 돌난간: 네모 기둥 + 연꽃 봉오리 머리, 팔각 돌란대, 가운데 하엽동자"""
    k = max(1, round((z1 - z0) / gap))
    f = yof or (lambda z: y)
    for i in range(k + 1):
        z = z0 + (z1 - z0) * i / k
        yy = f(z)
        g = 0.17 if not big or 0 < i < k else 0.24
        p.box(mat, x - g, x + g, yy, yy + h + 0.22, z - g, z + g, bottom=False)
        c = cap * (1.35 if big and i in (0, k) else 1)
        p.lathe(mat, x, z, [(r * c * 0.9, yy + h + 0.22 + v * c * 0.8) for r, v in LOTUS], 8)
        if i < k:
            zb = z0 + (z1 - z0) * (i + 1) / k
            zm = (z + zb) / 2
            for hh, t in ((h, 0.15), (0.06, 0.2)):
                p.beam(mat, (x, yy + hh, z), (x, f(zb) + hh, zb), t)
            ym = f(zm)
            p.box(mat, x - 0.1, x + 0.1, ym + 0.1, ym + h - 0.05, zm - 0.2, zm + 0.2, bottom=False)
            p.box(mat, x - 0.13, x + 0.13, ym + h - 0.22, ym + h - 0.06, zm - 0.32, zm + 0.32)


def arch_pts(a, rise, y0, n=24, z0=0.0):
    return [(z0 + a * math.cos(math.pi * (1 - i / n)), y0 + rise * math.sin(math.pi * i / n)) for i in range(n + 1)]


def stair_tower(p, x, z, dirz, w=1.5, mat="steelG"):
    """다리 옆 철제 계단 (길 → 산책로)"""
    n = 24
    for i in range(n):
        y = WALKY - (WALKY - PATH) * (i + 1) / n
        zz = z + dirz * i * 0.27
        p.box(mat, x - w / 2, x + w / 2, y - 0.05, y, zz, zz + dirz * 0.27)
    z1 = z + dirz * n * 0.27
    for sx in (-1, 1):
        p.beam(mat, (x + sx * w / 2, WALKY - 0.15, z), (x + sx * w / 2, PATH, z1), 0.08, 0.3)
        p.beam(mat, (x + sx * w / 2, WALKY + 1.0, z), (x + sx * w / 2, PATH + 1.0, z1), 0.06)
        for t in (0, 0.33, 0.66, 1):
            y = WALKY + (PATH - WALKY) * t
            p.beam(mat, (x + sx * w / 2, y, z + (z1 - z) * t), (x + sx * w / 2, y + 1.0, z + (z1 - z) * t), 0.05)


# ───────────────────────── 다리마다 ─────────────────────────
def mojeon(p, w, n, s):
    """낮은 돌 아치. 옆면은 다듬은 화강석, 난간은 가운데가 살짝 솟은 전통 돌난간"""
    a, rise, ys = (s - n) / 2 - 1.1, 2.95, -3.95
    zc = (n + s) / 2
    ys_ = lambda z: 0.72 + 0.3 * (1 - ((z - zc) / ((s - n) / 2)) ** 2)  # 윗선
    arc = arch_pts(a, rise, ys, 28, zc)
    for sx in (-1, 1):
        x = sx * w / 2
        lo = [(x, y, z) for z, y in arc]
        hi = [(x, ys_(z), z) for z, _ in arc]
        p.strip("stoneN", lo, hi, (sx, 0, 0))
        # 홍예석 띠 (아치 둘레 돌 한 줄, 조금 나옴)
        o = [(x + sx * 0.12, y, z) for z, y in arc]
        o2 = [(x + sx * 0.12, zc_y, z2) for z2, zc_y in arch_pts(a + 0.55, rise + 0.5, ys, 28, zc)]
        p.strip("stoneP", o, o2, (sx, 0, 0))
        p.strip("stoneP", o2, [(x, q[1], q[2]) for q in o2], (0, 1, 0))
        p.strip("stoneP", o, [(x, q[1], q[2]) for q in o], (0, -1, 0))
        for e, d in ((n - 0.6, zc - a), (zc + a, s + 0.6)):
            p.box("stoneN", x - sx * 0.6, x, BED, ys_(max(n, min(s, (e + d) / 2))) - 0.02, e, d)
        # 갓돌
        A = [(x + sx * 0.16, ys_(z), z) for z in np.linspace(n - 0.4, s + 0.4, 15)]
        B = [(x - sx * 0.5, q[1], q[2]) for q in A]
        p.strip("stoneP", A, B, (0, 1, 0))
        p.strip("stoneP", A, [(q[0], q[1] - 0.24, q[2]) for q in A], (sx, 0, 0))
        trad_rail(p, x - sx * 0.18, n + 0.1, s - 0.1, 0, yof=ys_)
    # 아치 밑: 안으로 갈수록 한 단씩 (사진의 겹 아치)
    for i in range(6):
        x0, x1 = -w / 2 + w * i / 6, -w / 2 + w * (i + 1) / 6
        d = 0.0 if i % 2 == 0 else 0.35
        ar = arch_pts(a - d, rise - d * 0.7, ys, 20, zc)
        p.strip("conc", [(x0, y, z) for z, y in ar], [(x1, y, z) for z, y in ar], (0, -1, 0), True)
    for z0, z1 in ((n - 0.6, zc - a), (zc + a, s + 0.6)):
        p.box("conc", -w / 2 + 0.5, w / 2 - 0.5, BED, -0.2, z0, z1)
    sidewalks(p, w, n, s, 3.3)


def gwangtong(p, w, n, s):
    """돌기둥 두 줄 위에 긴 돌판. 옛 돌(누런빛)과 새 돌(밝은빛)이 섞임"""
    span = s - n
    rows = [n + span * 0.36, n + span * 0.64]
    k = 7
    for zz in rows:
        for i in range(k):
            x = -w / 2 + 0.75 + (w - 1.5) * i / (k - 1)
            p.box("stoneP", x - 0.52, x + 0.52, BED, -2.9, zz - 0.52, zz + 0.52, bottom=False)
            p.box("stoneO", x - 0.48, x + 0.48, -2.9, -0.55, zz - 0.48, zz + 0.48, bottom=False)
        p.box("stoneO", -w / 2 - 0.15, w / 2 + 0.15, -0.55, -0.02, zz - 0.62, zz + 0.62)  # 멍에돌
    edges = [n - 0.5] + rows + [s + 0.5]
    for a, b in zip(edges, edges[1:]):
        m = 9
        for i in range(m):  # 긴 돌판
            x0 = -w / 2 + w * i / m
            p.box("stoneO" if i % 3 != 1 else "stoneP", x0 + 0.02, x0 + w / m - 0.02, -0.02, 0.5, a + 0.02, b - 0.02)
    p.box("deckS", -w / 2 - 0.12, w / 2 + 0.12, 0.5, 0.78, n - 0.6, s + 0.6)
    # 교대: 큰 돌 (아래 새 돌, 가운데 새김돌 줄)
    for z0, z1 in ((n - 0.6, n + 1.0), (s - 1.0, s + 0.6)):
        p.box("stoneO", -w / 2 - 0.6, w / 2 + 0.6, BED, -0.02, z0, z1)
        f = z1 if z0 < 0 else z0
        d = 0.09 if z0 < 0 else -0.09
        for i in range(8):  # 새김돌(신장석)
            x = -w / 2 + 1.0 + (w - 2.0) * i / 7
            p.box("stoneP", x - 0.5, x + 0.5, -2.7, -1.2, f, f + d)
    for sx in (-1, 1):
        x = sx * (w / 2 - 0.12)
        trad_rail(p, x, n + 0.2, s - 0.2, 0.78, gap=2.1, cap=1.15)
        for z in (n - 0.75, s + 0.75):  # 난간 끝 돌짐승
            p.lathe("stoneO", x, z, [(0.36, 0.78), (0.36, 1.35), (0.46, 1.42), (0.4, 1.55), (0.0, 1.56)], 10)
            q = 1 if z < 0 else -1
            p.lathe("stoneP", x, z, [(0.0, 1.5), (0.24, 1.56), (0.3, 1.8), (0.2, 2.02), (0.0, 2.06)], 8)
            p.lathe("stoneP", x, z - q * 0.32, [(0.0, 1.78), (0.17, 1.86), (0.2, 2.02), (0.12, 2.16), (0.0, 2.2)], 7)
            p.box("stoneP", x - 0.2, x + 0.2, 1.5, 1.66, z - 0.42, z + 0.34)


def plate_girder(p, w, n, s, mat, depth, stiff=2.0, slabmat="conc", flange=0.25):
    """옆이 강판 거더인 다리: 배·아래위 플랜지·보강재"""
    slab(p, w - 0.6, n, s, slabmat, depth * 0.9)
    for sx in (-1, 1):
        x = sx * w / 2
        p.box(mat, x - sx * 0.12, x, TOP - depth, TOP + 0.05, n - 0.5, s + 0.5)
        for y in (TOP - depth, TOP + 0.05):
            p.box(mat, x - sx * 0.35, x + sx * flange, y - 0.05, y + 0.06, n - 0.5, s + 0.5)
        k = round((s - n) / stiff)
        for i in range(1, k):
            z = n + (s - n) * i / k
            p.box(mat, x, x + sx * (flange - 0.03), TOP - depth, TOP, z - 0.04, z + 0.04)
    sidewalks(p, w, n, s)


def gwang(p, w, n, s):
    """주황빛 강판 거더 + 초록 유리 난간 + 가운데 교각"""
    plate_girder(p, w, n, s, "orange", 1.35, 2.3)
    z = (n + s) / 2 - 1.5
    for i in range(7):
        x = -w / 2 + 3 + (w - 6) * i / 6
        p.box("concD", x - 0.55, x + 0.55, BED, TOP - 1.2, z - 0.45, z + 0.45, bottom=False)
    p.box("concD", -w / 2 + 1.5, w / 2 - 1.5, TOP - 1.35, TOP - 0.9, z - 0.7, z + 0.7)
    for sx in (-1, 1):
        rail(p, sx * (w / 2 - 0.1), n - 0.2, s + 0.2, gap=2.3, post="railG")


def jangtong(p, w, n, s):
    """회색 콘크리트: 기둥 자리마다 튀어나온 계단꼴 받침 + 낮은 난간벽"""
    slab(p, w - 0.5, n, s, "conc", 0.9, seg=3.0)
    k = 8
    for sx in (-1, 1):
        x = sx * w / 2
        p.box("conc", x - sx * 0.3, x, -0.55, 0.95, n - 0.5, s + 0.5)
        p.box("conc", x - sx * 0.35, x + sx * 0.1, 0.62, 0.8, n - 0.5, s + 0.5)
        for i in range(k + 1):
            z = n + 0.2 + (s - n - 0.4) * i / k
            p.box("conc", x - sx * 0.35, x + sx * 0.16, -0.8, 1.75, z - 0.27, z + 0.27)
            p.box("conc", x - sx * 0.4, x + sx * 0.22, 1.75, 1.88, z - 0.34, z + 0.34)
            if i < k:  # 받침 사이 계단꼴 까치발
                zb = z + (s - n - 0.4) / k
                for a, h in ((0.75, 0.22), (0.5, 0.44)):
                    p.box("conc", x - sx * 0.3, x + sx * 0.06, -0.55 - h, -0.5, z, z + a)
                    p.box("conc", x - sx * 0.3, x + sx * 0.06, -0.55 - h, -0.5, zb - a, zb)
                zm = (z + zb) / 2
                p.box("conc", x - sx * 0.22, x - sx * 0.02, 1.42, 1.58, z, zb)
                p.box("conc", x - sx * 0.22, x - sx * 0.02, 0.95, 1.42, zm - 0.3, zm + 0.3)
    for z in (n + (s - n) * 0.3, n + (s - n) * 0.72):
        for x in (-w / 2 + 1.6, w / 2 - 1.6):
            p.lathe("concD", x, z, [(0.42, BED), (0.42, -0.3)], 10)
        p.box("concD", -w / 2 + 0.9, w / 2 - 0.9, -0.6, -0.1, z - 0.5, z + 0.5)
    p.box("deckS", -w / 2 + 0.4, w / 2 - 0.4, TOP, WALKY, n - 0.6, s + 0.6, bottom=False)


def samil(p, w, n, s):
    """은빛 둥근 거더 + 보도를 감싸는 반원통 유리 덮개(갈비 관)"""
    slab(p, w - 1.4, n, s, "conc", 1.1)
    sidewalks(p, w - 0.6, n, s)
    k = 10
    for sx in (-1, 1):
        x = sx * (w / 2 - 0.4)
        prof = [(x, 0.72), (x + sx * 0.38, 0.45), (x + sx * 0.5, 0.0), (x + sx * 0.36, -0.42), (x, -0.62), (x - sx * 0.6, -0.68)]
        for a, b in zip(prof, prof[1:]):
            p.strip("steelL", [(a[0], a[1], n - 0.4), (a[0], a[1], s + 0.4)], [(b[0], b[1], n - 0.4), (b[0], b[1], s + 0.4)], (sx * 0.9, 0.2 if a[1] > 0 else -0.5, 0), True)
        R, cy, cx = 1.55, 1.62, x - sx * 1.15
        ang = [math.radians(d) for d in range(-52, 151, 14)]
        ribs = [(cx + sx * R * math.cos(t), cy + R * math.sin(t)) for t in ang]
        for i in range(k + 1):
            z = n + 0.3 + (s - n - 0.6) * i / k
            p.tube("steelL", [(a, b, z) for a, b in ribs], 0.075, 5)
        for a, b in ribs[1::3]:
            p.tube("steelL", [(a, b, n + 0.3), (a, b, s - 0.3)], 0.045, 5)
        for a, b in zip(ribs, ribs[1:]):
            p.strip("glassC", [(a[0], a[1], n + 0.3), (a[0], a[1], s - 0.3)], [(b[0], b[1], n + 0.3), (b[0], b[1], s - 0.3)], (sx, 0.2, 0))
        p.face("glassG", [(x - sx * 0.1, WALKY, n), (x - sx * 0.1, WALKY, s), (x - sx * 0.1, 1.75, s), (x - sx * 0.1, 1.75, n)])
    stair = P("t")
    stair_tower(stair, -w / 2 - 1.0, n + 0.6, 1, 1.5, "wood")
    p.f += stair.f


def supyo(p, w, n, s):
    """짙은 갈색 나무빛 보다리. 가는 기둥 두 줄, 전통 난간"""
    p.box("timber", -w / 2, w / 2, 0.36, 0.78, n - 0.6, s + 0.6, seg=4)
    for sx in (-1, 0, 1):
        p.box("timber", sx * (w / 2 - 0.25) - 0.25, sx * (w / 2 - 0.25) + 0.25, -0.35, 0.4, n - 0.5, s + 0.5)
    for z in (n + (s - n) * 0.24, n + (s - n) * 0.8):
        for x in (-w / 2 + 0.8, w / 2 - 0.8):
            for d in (-0.42, 0.42):
                p.box("timber", x - 0.2, x + 0.2, BED, -0.35, z + d - 0.2, z + d + 0.2, bottom=False)
        p.box("timber", -w / 2 + 0.2, w / 2 - 0.2, -0.7, -0.33, z - 0.75, z + 0.75)
    for sx in (-1, 1):
        trad_rail(p, sx * (w / 2 - 0.2), n + 0.1, s - 0.1, 0.78, "timber", 2.15, 0.7, 1.05)


def gwansu(p, w, n, s):
    """배가 부른 은빛 금속 외장(칸칸이 이음매) + 위쪽 흰 뼈대 차양"""
    slab(p, w - 2.2, n, s, "concD", 1.2)
    sidewalks(p, w - 0.8, n, s)
    k = 14
    for sx in (-1, 1):
        x = sx * (w / 2 - 0.9)
        prof = [(x + sx * 0.9 * math.sin(math.radians(a)), -0.05 + 1.12 * math.cos(math.radians(a))) for a in range(0, 181, 18)]
        zs = [n - 0.2 + (s - n + 0.4) * i / k for i in range(k + 1)]
        end = lambda z: 1 - 0.75 * max(0, 1 - min(z - n + 0.2, s + 0.2 - z) / 1.3) ** 2  # 양 끝은 둥글게 오므림
        for i in range(k):
            for a, b in zip(prof, prof[1:]):
                q = []
                for (px, py), z in ((a, zs[i] + 0.03), (a, zs[i + 1] - 0.03), (b, zs[i + 1] - 0.03), (b, zs[i] + 0.03)):
                    q.append((x + (px - x) * end(z), py, z))
                p.strip("shell", [q[0], q[1]], [q[3], q[2]], (sx, (a[1] + b[1]) * 0.5 + 0.05, 0), True)
        p.box("steelD", x - sx * 0.35, x + sx * 0.5, -0.9, 0.9, n, s)
        # 난간·차양
        bars(p, x - sx * 0.1, n + 0.4, s - 0.4, 1.0, 0.9, "steelL", 1.3)
        zz = [n + 2 + (s - n - 4) * i / 6 for i in range(7)]
        for z in zz:
            p.beam("white", (x - sx * 1.6, WALKY, z), (x - sx * 1.6, 3.5, z), 0.09)
            p.beam("white", (x - sx * 1.6, 3.4, z), (x + sx * 0.2, 3.75, z), 0.07)
            p.beam("white", (x - sx * 1.6, 2.7, z), (x - sx * 0.4, 3.6, z), 0.05)
        for dx, y in ((-1.6, 3.5), (0.2, 3.78), (-0.7, 3.62)):
            p.beam("white", (x + sx * dx, y, zz[0] - 0.8), (x + sx * dx, y, zz[-1] + 0.8), 0.08)
        p.face("glassC", [(x - sx * 1.6, 3.55, zz[0] - 0.8), (x - sx * 1.6, 3.55, zz[-1] + 0.8), (x + sx * 0.2, 3.83, zz[-1] + 0.8), (x + sx * 0.2, 3.83, zz[0] - 0.8)])


def seun(p, w, n, s):
    """두 덩이로 나뉜 오목한 금속 껍질 외장, 사이는 움푹 들어간 어두운 틈"""
    slab(p, w - 2.4, n, s, "concD", 1.0)
    sidewalks(p, w - 1.0, n, s)
    L = s - n
    for sx in (-1, 1):
        x = sx * (w / 2 - 1.1)
        p.box("steelD", x - sx * 0.4, x + sx * 0.25, -0.55, 0.95, n, s)
        for z0, z1 in ((n - 0.2, n + L * 0.27), (n + L * 0.4, s + 0.2)):
            m = 7
            up = [(x + sx * (0.35 + 0.75 * math.sin(math.pi * (0.15 + 0.7 * i / m))), 1.55 + 0.12 * math.sin(math.pi * i / m), z0 + (z1 - z0) * i / m) for i in range(m + 1)]
            md = [(q[0] + sx * 0.12, 0.35, z0 + 0.12 + (z1 - z0 - 0.24) * i / m) for i, q in enumerate(up)]
            lo = [(x + sx * 0.15, -0.62, z0 + 0.7 + (z1 - z0 - 1.4) * i / m) for i in range(m + 1)]
            p.strip("shell", up, md, (sx, 0.05, 0), True)
            p.strip("shell", md, lo, (sx, -0.5, 0), True)
            p.strip("shell", up, [(x - sx * 0.15, q[1], q[2]) for q in up], (0, 1, 0))
            for a, b, c, d in ((up[0], md[0], lo[0], -1), (up[-1], md[-1], lo[-1], 1)):
                p.strip("shell", [a, b, c], [(x, a[1], a[2]), (x, b[1], b[2]), (x, c[1], c[2])], (0, 0, d))
    for z in (n + L * 0.3,):
        for i in range(8):
            x = -w / 2 + 4 + (w - 8) * i / 7
            p.box("concD", x - 0.5, x + 0.5, BED, -0.4, z - 0.4, z + 0.4, bottom=False)


def baeogae(p, w, n, s):
    """얇고 곧은 회색 거더 + 흰 난간"""
    plate_girder(p, w, n, s, "steelG", 0.95, 50, flange=0.12)
    for sx in (-1, 1):
        bars(p, sx * (w / 2 - 0.1), n - 0.2, s + 0.2, WALKY, 1.05, "white", 0.75)
        p.box("white", sx * (w / 2) - 0.1, sx * (w / 2) + 0.1, WALKY - 0.04, WALKY + 0.16, n - 0.2, s + 0.2)


def saebyeok(p, w, n, s):
    """활처럼 휜 하얀 뼈대 둘 + 흰 천막 지붕의 보행교"""
    slab(p, w, n, s, "steelG", 0.75, seg=3)
    p.box("wood", -w / 2 + 0.2, w / 2 - 0.2, TOP, WALKY, n - 0.6, s + 0.6, bottom=False)
    zc, a = (n + s) / 2, (s - n) / 2 - 0.8
    N = 16
    for sx in (-1, 1):
        rail(p, sx * (w / 2 - 0.15), n, s, gap=1.9)
        lo = [(sx * (w / 2 - 0.3 - 0.9 * math.sin(math.pi * i / N)), 0.8 + 4.3 * math.sin(math.pi * i / N), zc - a * math.cos(math.pi * i / N)) for i in range(N + 1)]
        up = [(q[0] - sx * 0.25, q[1] + 0.95 * math.sin(math.pi * i / N), q[2]) for i, q in enumerate(lo)]
        p.tube("white", lo, 0.13, 6)
        p.tube("white", up, 0.09, 6)
        for i in range(2, N - 1):
            p.beam("white", lo[i], up[i], 0.06)
            p.beam("white", lo[i], up[min(N, i + 1)], 0.05)
    # 천막: 두 활 사이, 가운데가 살짝 처진 말안장꼴
    Mx = 8
    grid = []
    for i in range(1, N):
        t = i / N
        y = 0.8 + 5.15 * math.sin(math.pi * t)
        half = w / 2 - 0.55 - 0.9 * math.sin(math.pi * t)
        ext = 1.5 * math.sin(math.pi * t)
        grid.append([((half + ext) * (-1 + 2 * j / Mx), y - 0.55 * (1 - (-1 + 2 * j / Mx) ** 2) - 0.3 * max(0, abs(-1 + 2 * j / Mx) - 0.8) * 5, zc - a * math.cos(math.pi * t)) for j in range(Mx + 1)])
    for g, h in zip(grid[2:-2], grid[3:-2]):
        p.strip("fabric", g, h, (0, 1, 0), True)


def majeon(p, w, n, s):
    """베이지색 둥근 보 + 붉은 벽돌 띠, 벽돌 기둥 사이 초록 난간, 양 끝 높은 기둥과 문살 등"""
    slab(p, w - 1, n, s, "conc", 1.1)
    sidewalks(p, w - 0.4, n, s)
    k = 7
    for sx in (-1, 1):
        x = sx * w / 2
        prof = [(x, 0.3), (x + sx * 0.3, 0.1), (x + sx * 0.34, -0.2), (x + sx * 0.1, -0.48), (x - sx * 0.7, -0.55)]
        zs = np.linspace(n - 0.4, s + 0.4, 9)
        for a, b in zip(prof, prof[1:]):
            p.strip("concB", [(a[0], a[1] + 0.14 * math.sin(math.pi * i / 8), z) for i, z in enumerate(zs)], [(b[0], b[1] + 0.14 * math.sin(math.pi * i / 8), z) for i, z in enumerate(zs)], (sx, -0.3, 0), True)
        p.box("brick", x - sx * 0.4, x + sx * 0.02, 0.2, 0.95, n - 0.5, s + 0.5)
        p.box("concB", x - sx * 0.45, x + sx * 0.08, 0.95, 1.04, n - 0.5, s + 0.5)
        for i in range(k + 1):
            z = n + 0.1 + (s - n - 0.2) * i / k
            e = i in (0, k)
            h, g = (3.3, 0.5) if e else (2.15, 0.24)
            p.box("brick", x - sx * (g * 1.5), x + sx * 0.06, 0.95, h, z - g, z + g, bottom=False)
            p.box("concB", x - sx * (g * 1.5 + 0.1), x + sx * 0.14, h, h + 0.12, z - g - 0.08, z + g + 0.08)
            if e:  # 기둥 위 문살 등
                for dx in (0.05, 0.75):
                    for dz in (-0.35, 0.35):
                        p.box("steelD", x - sx * dx - 0.05, x - sx * dx + 0.05, h + 0.12, h + 1.5, z + dz - 0.05, z + dz + 0.05)
                p.box("lamp", x - sx * 0.7, x - sx * 0.1, h + 0.25, h + 1.35, z - 0.28, z + 0.28)
                p.box("steelD", x - sx * 0.9, x + sx * 0.1, h + 1.5, h + 1.62, z - 0.5, z + 0.5)
            if i < k:
                rail(p, x - sx * 0.15, z + g, z + (s - n - 0.2) / k - 0.24, 1.04, 0.95, gap=1.5)


def twin_arch(p, w, n, s, rise, lean, r=0.32, k=9, mat="white", base=0.3, cross=False):
    """양옆 흰 관 아치 + 매단 줄. lean > 0 이면 위로 갈수록 바깥으로 벌어짐(나비 날개)"""
    zc, a = (n + s) / 2, (s - n) / 2 + 0.3
    N = 24
    for sx in (-1, 1):
        pts = [(sx * (w / 2 + base + lean * math.sin(math.pi * i / N)), 0.1 + rise * math.sin(math.pi * i / N), zc - a * math.cos(math.pi * i / N)) for i in range(N + 1)]
        p.tube(mat, pts, r, 8)
        for i in range(1, k + 1):
            z = zc - a * 0.86 + 1.72 * a * i / (k + 1)
            t = math.acos(max(-1, min(1, (zc - z) / a)))
            q = (sx * (w / 2 + base + lean * math.sin(t)), 0.1 + rise * math.sin(t), z)
            if cross:
                for d in (-1.6, 1.6):
                    p.beam("steelL", q, (sx * w / 2, WALKY - 0.1, z + d), 0.035)
            else:
                p.beam("steelL", q, (sx * w / 2, WALKY - 0.1, z), 0.045)


def narae(p, w, n, s):
    """나비 날개처럼 바깥으로 기운 흰 관 아치 둘 + 흰 갈비 보 + 초록 유리"""
    p.box("white", -w / 2, w / 2, 0.42, WALKY, n - 0.6, s + 0.6, seg=3)
    for sx in (-1, 1):
        p.tube("white", [(sx * (w / 2 + 0.05), 0.5, n - 0.4), (sx * (w / 2 + 0.05), 0.5, s + 0.4)], 0.24, 8)
        rail(p, sx * (w / 2 - 0.1), n, s, gap=1.8, post="white")
    for i in range(13):
        z = n + (s - n) * i / 12
        p.box("white", -w / 2 - 0.2, w / 2 + 0.2, 0.08, 0.42, z - 0.09, z + 0.09)
    twin_arch(p, w, n, s, 7.6, 2.6)


def beodeul(p, w, n, s):
    """둥글게 깎은 회색 보 + 초록 난간 + 보도 위 살 지붕(파골라)과 위로 솟은 기둥"""
    slab(p, w - 1.6, n, s, "concD", 1.0, girders=False)
    zc = (n + s) / 2
    prof = [(0, 0.72), (0.12, 0.35), (0.0, -0.1), (-0.5, -0.45), (-1.5, -0.62)]
    zs = np.linspace(n - 0.4, s + 0.4, 9)
    for sx in (-1, 1):
        x = sx * w / 2
        for a, b in zip(prof, prof[1:]):
            f = lambda q: [(x + sx * q[0], q[1] - (0.2 if q[1] < 0 else 0) * abs((z - zc) / (s - zc)) ** 2, z) for z in zs]
            p.strip("conc", f(a), f(b), (sx, -0.4 if b[1] < 0 else 0.1, 0), True)
        rail(p, x - sx * 0.1, n, s, gap=1.6, y=0.74)
        # 파골라
        for z in np.linspace(n + 2.2, s - 2.2, 7):
            p.box("steelL", x - sx * 1.6 - 0.09, x - sx * 1.6 + 0.09, 0.74, 5.1, z - 0.09, z + 0.09, bottom=False)
            p.beam("steelL", (x - sx * 2.7, 3.6, z), (x - sx * 0.2, 3.85, z), 0.1, 0.16)
        for i in range(9):
            t = i / 8
            q = (x - sx * (2.7 - 2.5 * t), 3.75 + 0.25 * t)
            p.box("steelG", q[0] - 0.12, q[0] + 0.12, q[1], q[1] + 0.05, n + 0.8, s - 0.8)
    sidewalks(p, w - 0.3, n, s, 2.9)
    p.strip("concD", [(-w / 2 + 1.5, -0.62, z) for z in zs], [(w / 2 - 1.5, -0.62, z) for z in zs], (0, -1, 0))


def ogansu(p, w, n, s):
    """넓고 곧은 거더 다리 + 금속 난간, 옆 계단"""
    plate_girder(p, w, n, s, "concB", 1.15, 50, flange=0.1)
    for sx in (-1, 1):
        bars(p, sx * (w / 2 - 0.1), n - 0.2, s + 0.2, WALKY, 1.05, "steelL", 1.1)
    for i in range(9):
        x = -w / 2 + 4 + (w - 8) * i / 8
        p.box("concD", x - 0.6, x + 0.6, BED, TOP - 1.0, n + (s - n) * 0.33 - 0.5, n + (s - n) * 0.33 + 0.5, bottom=False)


def malgeunnae(p, w, n, s):
    """한 겹으로 보이는 넓은 흰 아치 + 엇갈린 줄 + 초록 유리 난간의 보행교"""
    p.box("steelL", -w / 2, w / 2, 0.0, WALKY, n - 0.6, s + 0.6, seg=3.5)
    for i in range(12):
        z = n + (s - n) * i / 11
        p.box("steelG", -w / 2 + 0.3, w / 2 - 0.3, -0.25, 0.0, z - 0.1, z + 0.1)
    for sx in (-1, 1):
        rail(p, sx * (w / 2 - 0.1), n, s, gap=1.7, post="white")
    twin_arch(p, w, n, s, 7.4, -3.4, 0.3, 10, cross=True, base=0.25)


def dasan(p, w, n, s):
    """회색 거더 + 초록 난간 + 북쪽 풀잎 모양 흰 주탑에서 뻗은 줄"""
    plate_girder(p, w, n, s, "steelG", 1.25, 50, flange=0.14)
    for sx in (-1, 1):
        rail(p, sx * (w / 2 - 0.1), n - 0.2, s + 0.2, gap=2.0)
    for sx in (-1, 1):  # 주탑: 위로 갈수록 뾰족한 잎
        x = sx * (w / 2 - 3.6)
        N = 10
        lf = [(0.55 * max(0.0, math.sin(math.pi * (0.16 + 0.84 * i / N))) ** 0.8 + 0.06, WALKY + 13.5 * i / N, n + 0.6 - 2.3 * (i / N) ** 1.6) for i in range(N + 1)]
        for d in (-1, 1):
            p.strip("white", [(x + d * 0.2, y, z - h * 1.6) for h, y, z in lf], [(x + d * 0.2, y, z + h * 1.6) for h, y, z in lf], (d, 0, 0), True)
            p.strip("white", [(x - 0.2, y, z + d * h * 1.6) for h, y, z in lf], [(x + 0.2, y, z + d * h * 1.6) for h, y, z in lf], (0, 0, d), True)
        for i in range(6):
            t = 0.5 + 0.085 * i
            y, z = WALKY + 13.5 * t, n + 0.6 - 2.3 * t ** 1.6
            p.beam("steelL", (x, y, z), (x, WALKY, n + (s - n) * (0.36 + 0.115 * i)), 0.05)
    t = P("t")
    stair_tower(t, w / 2 + 1.0, s - 0.5, -1, 1.4)
    p.f += t.f


def yeongdo(p, w, n, s):
    """회색 콘크리트 거더 + 초록 난간 + 줄지어 선 가는 등기둥"""
    plate_girder(p, w, n, s, "conc", 1.3, 50, flange=0.16)
    for sx in (-1, 1):
        rail(p, sx * (w / 2 - 0.1), n - 0.2, s + 0.2, gap=2.0)
        for z in np.linspace(n + 2, s - 2, 6):
            p.beam("steelG", (sx * (w / 2 - 0.4), WALKY, z), (sx * (w / 2 - 0.4), 4.6, z), 0.1)
            p.box("lamp", sx * (w / 2 - 0.4) - 0.09, sx * (w / 2 - 0.4) + 0.09, 3.5, 4.5, z - 0.09, z + 0.09)


def hwanghak(p, w, n, s):
    """보랏빛 회색 철판과 초록 유리를 번갈아 세운 높은 난간벽, 가운데 굵은 교각, 옆 계단탑"""
    plate_girder(p, w, n, s, "steelL", 1.0, 3.2, flange=0.3)
    L = s - n
    for sx in (-1, 1):
        x = sx * w / 2
        k = 26
        for i in range(k):
            z0, z1 = n + L * i / k, n + L * (i + 1) / k
            if i % 3 == 2:
                p.face("glassG", [(x, 0.8, z0), (x, 0.8, z1), (x, 2.9, z1), (x, 2.9, z0)])
            else:
                p.box("panel", x - sx * 0.14, x + sx * 0.06, 0.75, 2.9, z0 + 0.06, z1 - 0.06)
                for y in (1.2, 1.7, 2.2):
                    p.box("steelD", x + sx * 0.05, x + sx * 0.08, y, y + 0.05, z0 + 0.08, z1 - 0.08)
        p.box("steelD", x - sx * 0.2, x + sx * 0.12, 2.9, 3.05, n - 0.2, s + 0.2)
        p.box("steelD", x - sx * 0.2, x + sx * 0.12, 0.66, 0.78, n - 0.2, s + 0.2)
    zc = (n + s) / 2
    p.box("conc", -w / 2 + 1.5, w / 2 - 1.5, BED, -0.4, zc - 0.7, zc + 0.7, seg=5)
    p.box("conc", -w / 2 + 0.6, w / 2 - 0.6, -0.75, -0.35, zc - 1.2, zc + 1.2)
    t = P("t")
    stair_tower(t, w / 2 + 1.2, n + 2.0, 1, 1.5, "steelL")
    p.f += t.f


def biudang(p, w, n, s):
    """흰 네모관 타이드아치 둘 + 매단 재, 강판 거더"""
    plate_girder(p, w, n, s, "steelG", 1.2, 2.6)
    zc, a = (n + s) / 2, (s - n) / 2 - 0.6
    N = 26
    for sx in (-1, 1):
        x = sx * (w / 2 - 3.9)
        q = [(0.7 + 6.6 * max(0.0, math.sin(math.pi * i / N)) ** 0.92, zc - a * math.cos(math.pi * i / N)) for i in range(N + 1)]
        up, lo = [(y + 0.35, z) for y, z in q], [(y - 0.35, z) for y, z in q]
        for d in (-1, 1):
            p.strip("white", [(x + d * 0.35, y, z) for y, z in up], [(x + d * 0.35, y, z) for y, z in lo], (d, 0, 0))
        p.strip("white", [(x - 0.35, y, z) for y, z in up], [(x + 0.35, y, z) for y, z in up], (0, 1, 0), True)
        p.strip("white", [(x - 0.35, y, z) for y, z in lo], [(x + 0.35, y, z) for y, z in lo], (0, -1, 0), True)
        p.box("white", x - 0.35, x + 0.35, TOP, 1.35, n, s)
        for i in range(4, N - 3, 2):
            p.beam("white", (x, 1.3, q[i][1]), (x, q[i][0] - 0.3, q[i][1]), 0.14)
        bars(p, sx * (w / 2 - 0.1), n - 0.2, s + 0.2, WALKY, 1.05, "steelL", 1.2)


FN = dict(mojeon=mojeon, gwangtong=gwangtong, gwang=gwang, jangtong=jangtong, samil=samil, supyo=supyo, gwansu=gwansu, seun=seun, baeogae=baeogae,
          saebyeok=saebyeok, majeon=majeon, narae=narae, beodeul=beodeul, ogansu=ogansu, malgeunnae=malgeunnae, dasan=dasan, yeongdo=yeongdo,
          hwanghak=hwanghak, biudang=biudang)


# ───────────────────────── 틈 그늘 굽기 + 내보내기 ─────────────────────────
def hemi(n):
    out = []
    for i in range(n):
        u = (i + 0.5) / n
        r, t = math.sqrt(u), i * 2.399963
        out.append(Vector((r * math.cos(t), r * math.sin(t), math.sqrt(1 - u))))
    return out


def bake(p, w, n, s, rays=20, far=5.0):
    """면마다 꼭짓점 → (재질별 좌표·법선·그늘·인덱스)"""
    NOAO = {"glassG", "glassC", "lamp"}
    vs, fs = [], []
    for mat, pts, _ in p.f:
        if mat in NOAO:
            continue
        i = len(vs)
        vs += pts
        fs.append(tuple(range(i, i + len(pts))))
    for q in ([(-w, BED, n), (w, BED, n), (w, BED, s), (-w, BED, s)], [(-w, BED, n), (w, BED, n), (w, TOP, n), (-w, TOP, n)], [(-w, BED, s), (w, BED, s), (w, TOP, s), (-w, TOP, s)],
              [(-w / 2 + 3, TOP, n), (w / 2 - 3, TOP, n), (w / 2 - 3, TOP, s), (-w / 2 + 3, TOP, s)]):
        i = len(vs)
        vs += q
        fs.append((i, i + 1, i + 2, i + 3))
    tree = BVHTree.FromPolygons([Vector(v) for v in vs], fs, all_triangles=False)
    H = hemi(rays)
    # 매끈한 면은 같은 자리 법선을 평균
    acc = {}
    norms = []
    for mat, pts, sm in p.f:
        a = [Vector(q) for q in pts]
        nn = Vector()
        for i in range(1, len(a) - 1):
            nn += (a[i] - a[0]).cross(a[i + 1] - a[0])
        nn = nn.normalized() if nn.length > 1e-9 else Vector((0, 1, 0))
        norms.append(nn)
        if sm:
            for q in pts:
                k = (mat, round(q[0], 3), round(q[1], 3), round(q[2], 3))
                acc[k] = acc.get(k, Vector()) + nn
    out, cache = {}, {}
    for (mat, pts, sm), nn in zip(p.f, norms):
        m = out.setdefault(mat, dict(v=[], n=[], c=[], i=[], key={}))
        ids = []
        for q in pts:
            nv = nn
            if sm:
                a = acc[(mat, round(q[0], 3), round(q[1], 3), round(q[2], 3))]
                if a.length > 1e-6 and a.normalized().dot(nn) > 0.3:
                    nv = a.normalized()
            k = (round(q[0], 3), round(q[1], 3), round(q[2], 3), round(nv.x, 2), round(nv.y, 2), round(nv.z, 2))
            if k in m["key"]:
                ids.append(m["key"][k])
                continue
            if mat in NOAO:
                ao = 1.0
            else:
                if k not in cache:
                    up = Vector((0, 0, 1)) if abs(nv.z) < 0.9 else Vector((1, 0, 0))
                    t = nv.cross(up).normalized()
                    b = nv.cross(t)
                    c = Vector((sum(z[0] for z in pts), sum(z[1] for z in pts), sum(z[2] for z in pts))) / len(pts)
                    o = Vector(q).lerp(c, 0.06) + nv * 0.03
                    hit = 0.0
                    for h in H:
                        d = tree.ray_cast(o, t * h.x + b * h.y + nv * h.z, far)
                        if d[0] is not None:
                            hit += 1 - 0.6 * (d[3] / far)
                    cache[k] = max(0.32, 1 - 0.78 * hit / rays)
                ao = cache[k]
            m["key"][k] = len(m["v"])
            ids.append(len(m["v"]))
            m["v"].append(q)
            m["n"].append(tuple(nv))
            m["c"].append(ao)
        for i in range(1, len(ids) - 1):
            m["i"] += [ids[0], ids[i], ids[i + 1]]
    return out


def write_glb(nodes):
    """좌표 int16·법선 int8·색 uint8 로 담는 작은 GLB"""
    buf, views, accs, meshes, gnodes, mats = bytearray(), [], [], [], [], {}

    def view(data, target):
        while len(buf) % 4:
            buf.append(0)
        views.append(dict(buffer=0, byteOffset=len(buf), byteLength=len(data), target=target))
        buf.extend(data)
        return len(views) - 1

    for name, parts in nodes:
        allv = np.concatenate([np.array(m["v"], dtype=np.float64) for m in parts.values()])
        lo, hi = allv.min(0), allv.max(0)
        c, sc = (lo + hi) / 2, float((hi - lo).max() / 2)
        prims = []
        for mat, m in parts.items():
            v = np.clip(np.round((np.array(m["v"]) - c) / sc * 32767), -32767, 32767).astype("<i2")
            nn = np.clip(np.round(np.array(m["n"]) * 127), -127, 127).astype("i1")
            cc = np.clip(np.round(np.array(m["c"]) * 255), 0, 255).astype("u1")
            k = len(v)
            pv = np.zeros((k, 4), "<i2")
            pv[:, :3] = v
            pn = np.zeros((k, 4), "i1")
            pn[:, :3] = nn
            pc = np.stack([cc, cc, cc, np.full(k, 255, "u1")], 1)
            ai = {}
            for key, arr, ct, ty, extra in (("POSITION", pv, 5122, "VEC3", dict(min=[int(q) for q in v.min(0)], max=[int(q) for q in v.max(0)])), ("NORMAL", pn, 5120, "VEC3", {}), ("COLOR_0", pc, 5121, "VEC4", {})):
                b = view(arr.tobytes(), 34962)
                views[b]["byteStride"] = arr.shape[1] * arr.itemsize
                accs.append(dict(bufferView=b, componentType=ct, normalized=True, count=k, type=ty, **extra))
                ai[key] = len(accs) - 1
            big = k > 65535
            b = view(np.array(m["i"], "<u4" if big else "<u2").tobytes(), 34963)
            accs.append(dict(bufferView=b, componentType=5125 if big else 5123, count=len(m["i"]), type="SCALAR"))
            prims.append(dict(attributes=ai, indices=len(accs) - 1, material=mats.setdefault(mat, len(mats))))
        meshes.append(dict(name=name, primitives=prims))
        gnodes.append(dict(name=name, mesh=len(meshes) - 1, translation=[float(q) for q in c], scale=[sc] * 3))
    doc = dict(asset=dict(version="2.0", generator="cheonggye_bridges.py (Blender bpy)"), extensionsUsed=["KHR_mesh_quantization"], extensionsRequired=["KHR_mesh_quantization"],
               scene=0, scenes=[dict(nodes=list(range(len(gnodes))))], nodes=gnodes, meshes=meshes, materials=[dict(name=k) for k in mats], accessors=accs, bufferViews=views, buffers=[dict(byteLength=len(buf))])
    js = json.dumps(doc, separators=(",", ":")).encode()
    js += b" " * (-len(js) % 4)
    buf.extend(b"\0" * (-len(buf) % 4))
    with open(OUT, "wb") as f:
        f.write(struct.pack("<III", 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(buf)))
        f.write(struct.pack("<II", len(js), 0x4E4F534A) + js)
        f.write(struct.pack("<II", len(buf), 0x004E4942) + bytes(buf))


def main():
    only = [a for a in sys.argv[1:] if a in FN]
    nodes, tot = [], 0
    for b in DATA["br"]:
        if only and b["id"] not in only:
            continue
        n, s = walls(b["x"])
        p = P(b["id"])
        FN[b["id"]](p, b["w"], n, s)
        parts = bake(p, b["w"], n, s)
        nv, nt = sum(len(m["v"]) for m in parts.values()), sum(len(m["i"]) // 3 for m in parts.values())
        tot += nt
        print(f"{b['id']:11s} 옹벽 사이 {s - n:5.1f}m  꼭짓점 {nv:6d} 삼각형 {nt:6d}")
        nodes.append((b["id"], parts))
    write_glb(nodes)
    print("saved", os.path.getsize(OUT), "bytes, triangles", tot, "bpy", bpy.app.version_string)


main()
