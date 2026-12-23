"""걸어보기 가게 유리 너머로 보이는 실내 8가지 — 블렌더(bpy, Cycles)로 지어 찍음.

앱은 유리 뒤에 상자 방이 있는 것처럼(인테리어 매핑) 이 그림을 비춰 봄: 카메라를 유리에서 방 깊이만큼 떨어뜨려
뒷벽이 화면 절반 크기가 되게 찍는 것이 약속(앱 street/facade.ts와 같음).
  python3 scripts/street/interiors.py [번호 ...] → public/street/room.webp (512×512 칸 세로 띠)
"""
import bpy, math, os, random, sys
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "..", "public", "street")
TMP = "/tmp/rooms"
W, H, D = 4.5, 3.0, 4.5


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    s.cycles.samples = 72
    s.cycles.use_denoising = True
    s.cycles.max_bounces = 5
    s.render.resolution_x, s.render.resolution_y = 768, 512
    s.view_settings.view_transform = "AgX"
    s.view_settings.look = "AgX - Medium High Contrast"
    w = bpy.data.worlds.new("w")
    s.world = w
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (0.75, 0.85, 1, 1)
    w.node_tree.nodes["Background"].inputs[1].default_value = 0.35
    cam = bpy.data.cameras.new("c")
    o = bpy.data.objects.new("c", cam)
    s.collection.objects.link(o)
    s.camera = o
    o.location = (0, -D, H / 2)
    o.rotation_euler = (math.pi / 2, 0, 0)
    cam.sensor_fit = "HORIZONTAL"
    cam.angle = 2 * math.atan(W / 2 / D)


mats = {}


def mat(c, rough=0.6, emit=0.0, metal=0.0, noise=0.0):
    key = (c, rough, emit, metal, noise)
    if key in mats:
        return mats[key]
    m = bpy.data.materials.new(str(len(mats)))
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    lin = tuple((int(c[i : i + 2], 16) / 255) ** 2.2 for i in (1, 3, 5)) + (1,)
    b.inputs["Base Color"].default_value = lin
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if emit:
        b.inputs["Emission Color"].default_value = lin
        b.inputs["Emission Strength"].default_value = emit
    if noise:
        nt = m.node_tree
        n = nt.nodes.new("ShaderNodeTexNoise")
        n.inputs["Scale"].default_value = 6
        n.inputs["Detail"].default_value = 8
        mx = nt.nodes.new("ShaderNodeMix")
        mx.data_type = "RGBA"
        mx.inputs[6].default_value = lin
        mx.inputs[7].default_value = tuple(v * (1 - noise) for v in lin[:3]) + (1,)
        nt.links.new(n.outputs["Fac"], mx.inputs[0])
        nt.links.new(mx.outputs[2], b.inputs["Base Color"])
    mats[key] = m
    return m


def box(x, y, z, sx, sy, sz, m, rz=0, bevel=0.0):
    """x,y = 가운데, z = 바닥"""
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z + sz / 2), rotation=(0, 0, rz))
    o = bpy.context.object
    o.scale = (sx, sy, sz)
    o.data.materials.append(m)
    if bevel:
        bpy.ops.object.transform_apply(scale=True, location=False, rotation=False)
        md = o.modifiers.new("b", "BEVEL")
        md.width = bevel
        md.segments = 2
    return o


def cyl(x, y, z, r, h, m, r2=None, seg=20):
    bpy.ops.mesh.primitive_cone_add(vertices=seg, radius1=r, radius2=r if r2 is None else r2, depth=h, location=(x, y, z + h / 2))
    o = bpy.context.object
    o.data.materials.append(m)
    bpy.ops.object.shade_smooth_by_angle(angle=0.7)
    return o


def ball(x, y, z, r, m):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=18, ring_count=10, radius=r, location=(x, y, z))
    o = bpy.context.object
    o.data.materials.append(m)
    bpy.ops.object.shade_smooth()
    return o


def light(x, y, z, sx, sy, power, col=(1, 0.93, 0.82)):
    l = bpy.data.lights.new("l", "AREA")
    l.shape = "RECTANGLE"
    l.size, l.size_y = sx, sy
    l.energy = power
    l.color = col
    o = bpy.data.objects.new("l", l)
    o.location = (x, y, z)
    bpy.context.scene.collection.objects.link(o)


def shell(floor, wall, ceil, back=None, tint=(1, 0.93, 0.82), power=70, tiles=0.6):
    f = mat(floor, 0.35, noise=0.25)
    box(0, D / 2, -0.1, W, D, 0.1, f)
    if tiles:
        g = mat("#6b645a", 0.8)
        n = int(W / tiles)
        for i in range(1, n + 1):
            box(-W / 2 + i * tiles, D / 2, 0, 0.012, D, 0.001, g)
        for j in range(1, int(D / tiles) + 1):
            box(0, j * tiles, 0, W, 0.012, 0.001, g)
    wm = mat(wall, 0.8, noise=0.08)
    box(-W / 2 - 0.05, D / 2, 0, 0.1, D, H, wm)
    box(W / 2 + 0.05, D / 2, 0, 0.1, D, H, wm)
    box(0, D + 0.05, 0, W, 0.1, H, mat(back, 0.8, noise=0.1) if back else wm)
    box(0, D / 2, H, W, D, 0.1, mat(ceil, 0.9))
    for x in (-1.2, 1.2):
        for y in (1.1, 3.2):
            box(x, y, H - 0.03, 0.9, 0.16, 0.03, mat("#fff6e6", 0.5, 4.0))
            light(x, y, H - 0.06, 1.0, 0.4, power, tint)
    light(0, -0.4, 2.2, 4, 2, 40, (0.85, 0.92, 1))


def goods(rnd, x0, x1, y, z, depth, hmin, hmax, pal, wmin=0.05, wmax=0.14, gap=0.012, axis="x"):
    """선반 위 물건 줄"""
    x = x0
    while x < x1 - wmin:
        w = rnd.uniform(wmin, wmax)
        h = rnd.uniform(hmin, hmax)
        c = rnd.choice(pal)
        k = rnd.randint(1, 4)
        for _ in range(k):
            if x + w > x1:
                break
            if axis == "x":
                box(x + w / 2, y, z, w * 0.92, depth, h, mat(c, 0.45))
            else:
                box(y, x + w / 2, z, depth, w * 0.92, h, mat(c, 0.45))
            x += w + gap


def shelf(rnd, x, y, w, d, h, n, pal, frame, axis="x", hmin=0.12, hmax=0.26):
    fm = mat(frame, 0.5)
    sx, sy = (w, d) if axis == "x" else (d, w)
    box(x, y + (d / 2 - 0.01 if axis == "x" else 0), 0, sx if axis == "x" else 0.02, 0.02 if axis == "x" else sy, h, fm)
    for i in range(n + 1):
        z = 0.08 + (h - 0.12) * i / n
        box(x, y, z, sx, sy, 0.025, fm)
        if i < n:
            lim = (h - 0.12) / n - 0.05
            if axis == "x":
                goods(rnd, x - w / 2 + 0.03, x + w / 2 - 0.03, y - d * 0.1, z + 0.025, d * 0.6, min(hmin, lim * 0.6), min(hmax, lim), pal)
            else:
                goods(rnd, y - w / 2 + 0.03, y + w / 2 - 0.03, x, z + 0.025, d * 0.6, min(hmin, lim * 0.6), min(hmax, lim), pal, axis="y")


def table(x, y, r=0.35, top="#8a6444", leg="#2c2c2c", h=0.74):
    cyl(x, y, h - 0.03, r, 0.03, mat(top, 0.4))
    cyl(x, y, 0.02, 0.03, h - 0.05, mat(leg, 0.4))
    cyl(x, y, 0, 0.22, 0.02, mat(leg, 0.4))


def chair(x, y, rz, seat="#a67c52", leg="#2b2b2b"):
    c, s = math.cos(rz), math.sin(rz)
    P = lambda a, b: (x + a * c - b * s, y + a * s + b * c)
    box(x, y, 0.43, 0.4, 0.4, 0.04, mat(seat, 0.5), rz, 0.015)
    px, py = P(0, 0.19)
    box(px, py, 0.62, 0.4, 0.03, 0.26, mat(seat, 0.5), rz, 0.012)
    for a, b in ((-0.17, -0.17), (0.17, -0.17), (-0.17, 0.18), (0.17, 0.18)):
        qx, qy = P(a, b)
        box(qx, qy, 0, 0.025, 0.025, 0.86 if b > 0 else 0.44, mat(leg, 0.5), rz)


def pendant(x, y, z, col="#ffcf8a", shade="#22201e"):
    cyl(x, y, z + 0.16, 0.006, H - z - 0.16, mat("#111111"))
    cyl(x, y, z, 0.15, 0.16, mat(shade, 0.4), 0.05)
    ball(x, y, z, 0.05, mat(col, 0.5, 14))
    p = bpy.data.lights.new("p", "POINT")
    p.energy = 14
    p.color = (1, 0.8, 0.55)
    p.shadow_soft_size = 0.08
    o = bpy.data.objects.new("p", p)
    o.location = (x, y, z - 0.1)
    bpy.context.scene.collection.objects.link(o)


def plant(rnd, x, y, h=1.1):
    cyl(x, y, 0, 0.16, 0.3, mat("#d9d4c8", 0.7), 0.19)
    for i in range(26):
        a, r = rnd.uniform(0, 6.28), rnd.uniform(0.05, 0.3)
        o = ball(x + math.cos(a) * r, y + math.sin(a) * r, 0.4 + rnd.random() * (h - 0.4), 0.1, mat(rnd.choice(["#3f6b3a", "#557f45", "#2f5532"]), 0.6))
        o.scale = (1, 0.25, 1.4)
        o.rotation_euler = (rnd.uniform(-1, 1), rnd.uniform(-1, 1), a)


def person(x, y, rz, top, hair="#1d1917", sit=False):
    z = -0.38 if sit else 0
    cyl(x, y, z + 0.02, 0.13, 0.86, mat("#2c3038"), 0.15)
    cyl(x, y, z + 0.84, 0.17, 0.6, mat(top, 0.8), 0.13)
    ball(x, y, z + 1.58, 0.105, mat("#d9a884", 0.6))
    o = ball(x, y + 0.015, z + 1.62, 0.115, mat(hair, 0.5))
    for s in (-1, 1):
        q = cyl(x + s * 0.2, y - 0.04, z + 0.86, 0.045, 0.54, mat(top, 0.8))
        q.rotation_euler = (0.15, s * 0.1, 0)


# ───────── 가게들
def cafe(r):
    shell("#9a7d5e", "#e9e2d6", "#d9d4ca", "#6d4b3a", tiles=0.0, power=45)
    box(0.7, 3.5, 0, 2.6, 0.6, 1.05, mat("#3c3a38", 0.4), bevel=0.02)
    box(0.7, 3.48, 1.05, 2.7, 0.72, 0.04, mat("#d8c7a8", 0.3))
    box(0.2, 3.5, 1.09, 0.7, 0.45, 0.42, mat("#b9bcc0", 0.25, metal=1), bevel=0.03)
    box(1.4, 3.45, 1.09, 0.8, 0.4, 0.36, mat("#cfe0e6", 0.1))
    goods(r, 1.05, 1.75, 3.42, 1.12, 0.2, 0.06, 0.12, ["#b7793f", "#d8a15e", "#7b4a2b", "#e8c98a"])
    for i, z in enumerate((1.65, 2.1)):
        box(0.7, 4.3, z, 3.0, 0.3, 0.04, mat("#a57d52", 0.5))
        goods(r, -0.7, 2.1, 4.28, z + 0.04, 0.14, 0.1, 0.26, ["#e9e4d8", "#c9a87a", "#4c4a48", "#8a3f34", "#e8e8e8"], 0.06, 0.12, 0.05)
    box(-1.3, 4.44, 1.5, 1.3, 0.03, 0.9, mat("#1d1f1e", 0.8))
    for i in range(7):
        box(-1.55 + (i % 2) * 0.55, 4.42, 1.62 + (i // 2) * 0.2, 0.42, 0.01, 0.05, mat("#d9d9d2", 0.8))
    for x, y in ((-1.4, 1.3), (-1.3, 2.8), (0.9, 1.4)):
        table(x, y)
        chair(x - 0.55, y, math.pi / 2)
        chair(x + 0.55, y, -math.pi / 2)
        cyl(x, y, 0.75, 0.04, 0.09, mat("#f4f1ea"))
    for x in (-1.35, 0, 1.35):
        pendant(x, 2.1, 1.95)
    person(-1.95, 1.3, 0, "#7d8a94", sit=True)
    person(0.7, 3.95, 0, "#2d3a34")
    plant(r, 1.95, 0.6, 1.4)


def conv(r):
    shell("#d8d8d4", "#f2f2ee", "#f4f4f0", tint=(0.95, 1, 1), power=120, tiles=0.6)
    pal = ["#d8433c", "#2f77b8", "#f0c23a", "#3b9a58", "#f4f2ea", "#e98232", "#7b4aa0", "#e8a6b8"]
    for x in (-1.25, 0.35):
        shelf(r, x, 2.0, 2.4, 0.45, 1.5, 4, pal, "#e4e4e0", "y")
    shelf(r, -2.02, 2.4, 3.6, 0.36, 2.1, 5, pal, "#e4e4e0", "y")
    for i in range(5):
        x = -1.7 + i * 0.85
        box(x, 4.25, 0, 0.82, 0.4, 2.2, mat("#e9ecec", 0.4))
        box(x, 4.03, 0.25, 0.74, 0.01, 1.85, mat("#dfeef2", 0.2, 0.5))
        for k in range(5):
            goods(r, x - 0.35, x + 0.35, 4.02, 0.3 + k * 0.36, 0.02, 0.18, 0.28, pal, 0.05, 0.08, 0.008)
    box(1.75, 1.4, 0, 0.7, 1.8, 0.95, mat("#2d7a5f", 0.4))
    box(1.75, 1.4, 0.95, 0.76, 1.86, 0.04, mat("#f4f4f0", 0.3))
    box(1.7, 1.2, 0.99, 0.3, 0.35, 0.3, mat("#222222", 0.3))
    person(2.0, 1.7, 0, "#2d7a5f")


def craft(r):
    shell("#7d5a3c", "#e8dcc4", "#d8ccb4", "#c9b48e", power=48, tiles=0.0)
    pal = ["#6d8a7a", "#dcd2bc", "#8a5a3c", "#b9a27c", "#34495a", "#a83e34", "#e9e4d6"]
    shelf(r, -2.0, 2.3, 3.8, 0.4, 2.2, 5, pal, "#6b4a30", "y", 0.08, 0.24)
    shelf(r, 2.0, 2.3, 3.8, 0.4, 2.2, 5, pal, "#6b4a30", "y", 0.08, 0.24)
    shelf(r, 0, 4.25, 3.2, 0.4, 2.2, 5, pal, "#5a3e28", "x", 0.08, 0.24)
    for y in (1.0, 2.5):
        box(0, y, 0, 1.5, 0.75, 0.75, mat("#8a6444", 0.5), bevel=0.02)
        for i in range(9):
            x = -0.62 + i * 0.155
            k = r.random()
            c = r.choice(pal)
            if k < 0.5:
                cyl(x, y + r.uniform(-0.2, 0.2), 0.75, 0.05, r.uniform(0.08, 0.2), mat(c, 0.3), r.uniform(0.03, 0.07))
            else:
                ball(x, y + r.uniform(-0.2, 0.2), 0.82, 0.07, mat(c, 0.25))
    for i in range(6):
        x = -1.6 + i * 0.64
        cyl(x, 1.6 + (i % 2) * 0.9, 2.35, 0.13, 0.26, mat(["#e8b14a", "#d85a4a", "#f1e6c8"][i % 3], 0.6, 1.6), 0.13)
    person(0.9, 3.3, 0, "#8a7a66")


def food(r):
    shell("#8d857a", "#e4d9c4", "#cfc7b8", "#a8764c", power=75, tiles=0.45)
    for x, y in ((-1.35, 1.1), (0.5, 1.1), (-1.35, 2.7), (0.5, 2.7)):
        box(x, y, 0.70, 1.15, 0.72, 0.04, mat("#b5854f", 0.35), bevel=0.01)
        for a, b in ((-0.5, -0.3), (0.5, -0.3), (-0.5, 0.3), (0.5, 0.3)):
            box(x + a, y + b, 0, 0.04, 0.04, 0.7, mat("#333333"))
        for sx in (-0.75, 0.75):
            chair(x + sx, y, math.pi / 2 if sx < 0 else -math.pi / 2, "#5b4634")
        cyl(x + 0.1, y, 0.74, 0.12, 0.09, mat("#9aa0a4", 0.25, metal=1), 0.14)
        for k in range(4):
            cyl(x - 0.35 + k * 0.17, y + (k % 2) * 0.3 - 0.15, 0.74, 0.05, 0.03, mat("#f2efe6"), 0.06)
        cyl(x - 0.45, y + 0.2, 0.74, 0.04, 0.2, mat("#3f7a4a", 0.2))
    box(0, 4.42, 1.3, 3.6, 0.03, 1.1, mat("#f4ecd8", 0.7))
    for i in range(18):
        box(-1.55 + (i % 6) * 0.6, 4.4, 1.42 + (i // 6) * 0.32, 0.5, 0.01, 0.08, mat("#5a2a20" if i % 3 else "#b8382e", 0.8))
    box(1.85, 3.3, 0, 0.7, 2.0, 1.1, mat("#6b4a32", 0.5))
    person(-2.0, 1.1, 0, "#a04a44", sit=True)
    person(-0.72, 1.15, 0, "#e0d6c2", sit=True)
    person(1.25, 2.7, 0, "#3b5a7a", sit=True)
    person(1.75, 3.9, 0, "#f0f0ea")


def cloth(r):
    shell("#c8bfb0", "#f0ede6", "#eae7e0", power=70, tiles=0.0)
    pal = ["#2b2f38", "#8d8f92", "#c9b79c", "#6b2f34", "#3f5a4c", "#e8e2d6", "#46607e", "#b58a5a"]
    for sx in (-1, 1):
        cyl(sx * 1.85, 2.3, 1.72, 0.015, 0.01, mat("#222222"))
        box(sx * 1.85, 2.3, 1.7, 0.03, 3.4, 0.03, mat("#26282a", 0.3))
        y = 0.75
        while y < 3.95:
            box(sx * 1.85, y, 0.75 + r.uniform(0, 0.25), 0.46, 0.05, 0.9 - r.uniform(0, 0.2), mat(r.choice(pal), 0.9), r.uniform(-0.08, 0.08), 0.015)
            y += r.uniform(0.07, 0.12)
        box(sx * 1.95, 2.3, 2.2, 0.3, 3.4, 0.03, mat("#b08b5e", 0.5))
        goods(r, 0.8, 3.9, sx * 1.95, 2.23, 0.24, 0.06, 0.16, pal, 0.2, 0.32, 0.12, "y")
    box(0, 2.6, 0, 1.2, 0.8, 0.8, mat("#d9cbb4", 0.5), bevel=0.02)
    for i in range(6):
        for k in range(r.randint(2, 5)):
            box(-0.45 + (i % 3) * 0.45, 2.42 + (i // 3) * 0.36, 0.8 + k * 0.045, 0.34, 0.27, 0.04, mat(r.choice(pal), 0.9), 0, 0.012)
    for x in (-0.95, 0.95):
        cyl(x, 0.75, 0, 0.16, 0.02, mat("#222222"))
        cyl(x, 0.75, 0.05, 0.02, 0.85, mat("#222222"))
        c = r.choice(pal)
        cyl(x, 0.75, 0.55, 0.24, 0.5, mat(c, 0.9), 0.15)
        cyl(x, 0.75, 1.02, 0.15, 0.42, mat(c, 0.9), 0.19)
        cyl(x, 0.75, 1.44, 0.05, 0.12, mat("#e8e0d2"))
        ball(x, 0.75, 1.64, 0.1, mat("#e8e0d2"))
    box(0, 4.3, 0, 1.9, 0.4, 1.0, mat("#54402f", 0.5))
    box(0, 4.44, 1.5, 2.4, 0.02, 0.9, mat("#20201f", 0.6))


def gallery(r):
    shell("#8f8a82", "#f3f1ec", "#f3f1ec", power=62, tiles=0.0)
    arts = [("#b0553a", "#e7c07a"), ("#2f4f6b", "#c9d3d6"), ("#e8e2d2", "#2a2a2a"), ("#5e7a55", "#d9d2b0"), ("#7a2f3a", "#e6b8a0")]
    for i, (a, b) in enumerate(arts):
        w, h = r.uniform(0.7, 1.1), r.uniform(0.8, 1.2)
        if i < 3:
            x = -1.45 + i * 1.45
            box(x, 4.46, 1.0, w, 0.04, h, mat("#2a2622", 0.5))
            box(x, 4.43, 1.05, w - 0.1, 0.02, h - 0.1, mat(a, 0.8, noise=0.5))
            box(x + r.uniform(-0.1, 0.1), 4.415, 1.2, w * 0.45, 0.01, h * 0.45, mat(b, 0.8, noise=0.4))
        else:
            sx = -1 if i == 3 else 1
            box(sx * 2.21, 2.4, 1.0, 0.04, w, h, mat("#2a2622", 0.5))
            box(sx * 2.18, 2.4, 1.05, 0.02, w - 0.1, h - 0.1, mat(a, 0.8, noise=0.5))
            box(sx * 2.165, 2.45, 1.2, 0.01, w * 0.4, h * 0.45, mat(b, 0.8, noise=0.4))
    for x, y in ((-0.9, 1.7), (0.95, 2.4)):
        box(x, y, 0, 0.4, 0.4, 1.0, mat("#f6f4ef", 0.6))
        cyl(x, y, 1.0, 0.1, 0.18, mat("#dfe5df", 0.15), 0.15)
        ball(x, y, 1.3, 0.16, mat("#dfe5df", 0.15))
        cyl(x, y, 1.42, 0.05, 0.1, mat("#dfe5df", 0.15), 0.06)
    person(0.1, 3.3, 0, "#33353a")


def lobby(r):
    shell("#b9b2a6", "#cfc8bc", "#e6e3dc", "#8a7f70", power=85, tiles=0.9)
    box(0.6, 3.6, 0, 2.4, 0.6, 1.1, mat("#4a3c30", 0.25), bevel=0.02)
    box(0.6, 3.6, 1.1, 2.5, 0.7, 0.05, mat("#e4e0d8", 0.15))
    for i in range(12):
        box(-2.1 + i * 0.38, 4.4, 0, 0.05, 0.08, 3.0, mat("#6b523c", 0.5))
    for x in (-1.6, -0.9):
        box(x, 1.6, 0.16, 0.62, 0.66, 0.24, mat("#5a6068", 0.8), bevel=0.04)
        box(x, 1.9, 0.3, 0.62, 0.14, 0.5, mat("#5a6068", 0.8), bevel=0.04)
    plant(r, 1.9, 1.2, 1.7)
    plant(r, -1.95, 3.6, 1.7)
    person(0.5, 4.0, 0, "#22262e")
    person(1.3, 1.9, 0, "#5a5046")


def books(r):
    shell("#8a6a4a", "#ddd2bd", "#d5ccba", "#8a6a4a", power=52, tiles=0.0)
    pal = ["#7a3b32", "#2f4a5e", "#c9b382", "#e6dcc4", "#3f5a42", "#91623a", "#b8483c", "#50505a"]
    for sx in (-1, 1):
        shelf(r, sx * 2.02, 2.3, 4.0, 0.34, 2.4, 6, pal, "#5f432c", "y", 0.2, 0.3)
    shelf(r, 0, 4.28, 3.4, 0.34, 2.4, 6, pal, "#5f432c", "x", 0.2, 0.3)
    for y in (1.2, 2.7):
        box(0, y, 0, 1.6, 0.8, 0.72, mat("#7d5838", 0.5), bevel=0.02)
        for i in range(8):
            for k in range(r.randint(1, 5)):
                box(-0.66 + (i % 4) * 0.42, y - 0.18 + (i // 4) * 0.36, 0.72 + k * 0.035, 0.22, 0.3, 0.032, mat(r.choice(pal), 0.7), r.uniform(-0.1, 0.1))
    for x in (-0.9, 0.9):
        pendant(x, 2.0, 2.1)
    person(1.25, 2.2, 0, "#6a7a5c")


ROOMS = [cafe, conv, craft, food, cloth, gallery, lobby, books]

if __name__ == "__main__":
    from PIL import Image

    os.makedirs(TMP, exist_ok=True)
    want = [int(a) for a in sys.argv[1:]] or range(len(ROOMS))
    for i in want:
        reset()
        mats.clear()
        ROOMS[i](random.Random(100 + i))
        bpy.context.scene.render.filepath = f"{TMP}/{i}.png"
        bpy.ops.render.render(write_still=True)
    if all(os.path.exists(f"{TMP}/{i}.png") for i in range(len(ROOMS))):
        im = Image.new("RGB", (512, 512 * len(ROOMS)))
        for i in range(len(ROOMS)):
            im.paste(Image.open(f"{TMP}/{i}.png").convert("RGB").resize((512, 512), Image.LANCZOS), (0, 512 * i))
        im.save(os.path.join(OUT, "room.webp"), quality=84, method=6)
        print("room.webp", os.path.getsize(os.path.join(OUT, "room.webp")))
