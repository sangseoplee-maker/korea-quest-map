"""부호 거리 함수(SDF)로 모양을 짓는 작은 도구: 격자에서 표면 뽑기(surface nets) → 블렌더로 삼각형 줄이기 → 법선·그늘은 SDF에서 직접.
사람(people.py)·차(cars.py)가 같이 씀. 좌표: x 옆, y 위, z 앞. 단위 m."""
import numpy as np


def length(a):
    return np.sqrt((a * a).sum(-1))


def smin(a, b, k):
    if k <= 0:
        return np.minimum(a, b)
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b * (1 - h) + a * h - k * h * (1 - h)


def smax(a, b, k):
    return -smin(-a, -b, k)


def sphere(P, c, r):
    return length(P - np.array(c)) - r


def ellipsoid(P, c, r):
    r = np.array(r, float)
    q = (P - np.array(c)) / r
    k0 = length(q)
    k1 = length(q / r)
    return k0 * (k0 - 1) / np.maximum(k1, 1e-6)


def cone(P, a, b, ra, rb, sx=1.0, sz=1.0):
    """둥근 끝의 원뿔 토막 (a→b), sx·sz로 옆·앞뒤 납작하게"""
    a, b = np.array(a, float), np.array(b, float)
    S = np.array([1 / sx, 1.0, 1 / sz])
    Q, a, b = P * S, a * S, b * S
    ab = b - a
    t = np.clip(((Q - a) @ ab) / (ab @ ab), 0, 1)
    d = length(Q - a - t[..., None] * ab) - (ra + (rb - ra) * t)
    return d * min(sx, sz, 1.0)


def box(P, c, h, r=0.0):
    q = np.abs(P - np.array(c)) - np.array(h) + r
    return length(np.maximum(q, 0)) + np.minimum(q.max(-1), 0) - r


def polygon2(X, Y, pts):
    """2차원 다각형 부호 거리 (안쪽 -)"""
    pts = np.array(pts, float)
    d = np.full(X.shape, 1e9)
    s = np.ones(X.shape)
    n = len(pts)
    for i in range(n):
        a, b = pts[i], pts[i - 1]
        ex, ey = b - a
        wx, wy = X - a[0], Y - a[1]
        t = np.clip((wx * ex + wy * ey) / (ex * ex + ey * ey + 1e-12), 0, 1)
        d = np.minimum(d, (wx - ex * t) ** 2 + (wy - ey * t) ** 2)
        c1, c2, c3 = Y >= a[1], Y < b[1], ex * wy > ey * wx
        flip = (c1 & c2 & c3) | (~c1 & ~c2 & ~c3)
        s = np.where(flip, -s, s)
    return s * np.sqrt(d)


def nets(f, lo, hi, h):
    """f(P)=0 표면 → (정점, 삼각형)"""
    lo, hi = np.array(lo, float), np.array(hi, float)
    n = np.maximum(3, np.ceil((hi - lo) / h).astype(int) + 1)
    ax = [lo[i] + np.arange(n[i]) * h for i in range(3)]
    V = np.empty(n, np.float32)
    for i in range(0, n[0], 24):  # 메모리 아끼려 얇게 나눠 계산
        G = np.stack(np.meshgrid(ax[0][i : i + 24], ax[1], ax[2], indexing="ij"), -1)
        V[i : i + 24] = f(G)
    neg = V < 0
    c = [neg[: n[0] - 1 + 0 or None, :, :]]
    corner = lambda a, dx, dy, dz: a[dx : n[0] - 1 + dx, dy : n[1] - 1 + dy, dz : n[2] - 1 + dz]
    cnt = sum(corner(neg, dx, dy, dz).astype(np.int8) for dx in (0, 1) for dy in (0, 1) for dz in (0, 1))
    act = (cnt > 0) & (cnt < 8)
    ids = np.full(act.shape, -1, np.int64)
    I = np.argwhere(act)
    ids[act] = np.arange(len(I))
    acc = np.zeros((len(I), 3))
    num = np.zeros(len(I))
    O = [(0, 0, 0), (1, 0, 0), (0, 1, 0), (1, 1, 0), (0, 0, 1), (1, 0, 1), (0, 1, 1), (1, 1, 1)]
    vals = [V[I[:, 0] + o[0], I[:, 1] + o[1], I[:, 2] + o[2]] for o in O]
    for a in range(8):
        for b in range(a + 1, 8):
            if sum(abs(O[a][k] - O[b][k]) for k in range(3)) != 1:
                continue
            va, vb = vals[a], vals[b]
            cr = (va < 0) != (vb < 0)
            t = np.where(cr, va / np.where(cr, va - vb, 1), 0)
            p = np.array(O[a]) + t[:, None] * (np.array(O[b]) - np.array(O[a]))
            acc += p * cr[:, None]
            num += cr
    verts = lo + (I + acc / num[:, None]) * h
    tris = []
    for ax_ in range(3):
        u, v = (ax_ + 1) % 3, (ax_ + 2) % 3
        sl0 = [slice(None)] * 3
        sl1 = [slice(None)] * 3
        sl0[ax_], sl1[ax_] = slice(0, n[ax_] - 1), slice(1, n[ax_])
        A, B = neg[tuple(sl0)], neg[tuple(sl1)]
        E = np.argwhere(A != B)
        E = E[(E[:, u] > 0) & (E[:, v] > 0) & (E[:, u] < n[u] - 1) & (E[:, v] < n[v] - 1)]
        if not len(E):
            continue
        s = A[E[:, 0], E[:, 1], E[:, 2]]

        def at(du, dv):
            q = E.copy()
            q[:, u] -= du
            q[:, v] -= dv
            return ids[q[:, 0], q[:, 1], q[:, 2]]

        a, b, c_, d = at(1, 1), at(0, 1), at(0, 0), at(1, 0)
        q = np.stack([a, b, c_, d], 1)
        q = np.where(s[:, None], q, q[:, ::-1])
        tris += [q[:, [0, 1, 2]], q[:, [0, 2, 3]]]
    return verts, np.concatenate(tris) if tris else np.zeros((0, 3), int)


def decimate(v, t, target):
    if len(t) <= target:
        return v, t
    import bpy

    me = bpy.data.meshes.new("d")
    me.from_pydata(v.tolist(), [], t.tolist())
    ob = bpy.data.objects.new("d", me)
    bpy.context.scene.collection.objects.link(ob)
    md = ob.modifiers.new("d", "DECIMATE")
    md.ratio = target / len(t)
    md.use_collapse_triangulate = True
    dg = bpy.context.evaluated_depsgraph_get()
    ev = ob.evaluated_get(dg).to_mesh()
    ev.calc_loop_triangles()
    V = np.empty(len(ev.vertices) * 3)
    ev.vertices.foreach_get("co", V)
    T = np.empty(len(ev.loop_triangles) * 3, int)
    ev.loop_triangles.foreach_get("vertices", T)
    bpy.data.objects.remove(ob)
    bpy.data.meshes.remove(me)
    return V.reshape(-1, 3), T.reshape(-1, 3)


def grad(f, P, e=0.004):
    g = np.stack([f(P + np.eye(3)[i] * e) - f(P - np.eye(3)[i] * e) for i in range(3)], -1)
    return g / np.maximum(length(g)[..., None], 1e-9)


def occl(f, P, N, ds=(0.03, 0.07, 0.14, 0.26), k=1.0):
    """전체 모양 f에서 둘레가 막힌 정도 → 0(막힘)~1(트임)"""
    o = np.zeros(len(P))
    w = 1.0
    for d in ds:
        o += w * np.clip((d - f(P + N * d)) / d, 0, 1)
        w *= 0.62
    return np.clip(1 - k * o / 2.2, 0.12, 1)
