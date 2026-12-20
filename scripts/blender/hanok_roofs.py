"""
한옥 지붕 부품 (Blender bpy) → public/models/hanok-roofs.glb

    pip install bpy && python3 scripts/blender/hanok_roofs.py

궁궐 전각·행각·북촌 한옥(OSM 전통건축 바닥)을 지도에 그릴 때 인스턴싱으로 되풀이해 씀(map/hanokKit.ts).
모두 처마 반깊이 B0 = 7.5m 기준으로 짓고, 지도는 건물 바닥 반깊이에 맞춰 통째로 줄이거나 키움(s = B / 7.5).
원점 y=0 = 기둥 머리(공포) 위, 지붕 밑이 그 바로 위에 오게.
- KitEnd: 팔작 끝 토막 (X 0 → B, 반대쪽 끝은 180° 돌려 씀): 추녀 솟음·안허리·합각 벽·내림마루·추녀마루·취두
- KitMid: 가운데 토막 (X -0.5 → 0.5, 앱이 길이만큼 늘이고 기와골 무늬 u도 그만큼 늘림)
- KitGable: 맞배 끝 토막 (X 0 = 끝 벽, 바깥으로 1.9m 내민 지붕·박공널·끝 벽 세모) — 행각·긴 집
- KitJapsang: 추녀마루 잡상 (궁궐 팔작만)
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402

from hanok import Mesh, Roof, roof_end, roof_mid, gable_end, setup, yv, kc, wv  # noqa: E402

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../public/models/hanok-roofs.glb")
B0 = 7.5
H0 = 0.62 * B0
E0 = 1.9
setup()
R = Roof(B0, H0, 0.0, t=0.42, lift=0.95, fl=0.55, vg=0.5, rw=0.5)
R.oy = 0.1 + R.t - H0 * yv(0.3)  # 벽 선(처마 안 0.3B)에서 지붕 밑이 원점 바로 위

m = Mesh("KitEnd")
roof_end(m, R, 1, 0.0, U=6, V=6, S=8, Vs=4, japsang=False, hipn=4, gn=5)
m.finish()

m = Mesh("KitMid")
roof_mid(m, R, -0.5, 0.5, U=1, V=6)
m.finish()

m = Mesh("KitGable")
gable_end(m, R, 1, 0.0, e=E0, U=1, V=6, wall_c=0.7 * B0)
m.finish()

# 잡상: roof_end의 추녀마루 위치 그대로 (vg 아래쪽)
m = Mesh("KitJapsang", uv=False)
B, vg, fl, rw = R.B, R.vg, R.fl, R.rw
for sz in (1, -1):
    for k in range(5):
        v = vg * (0.12 + 0.6 * k / 5)
        kk = kc(1) * wv(v)
        x = B * (1 - min(v, vg)) + fl * kk
        y = R.y(v, kk)
        z = sz * (B * (1 - v) + fl * kk)
        m.prism((x, y + rw * 0.8, z), (x, y + rw * 1.75, z), rw * 0.5, "HK_RidgeCap", h=rw * 0.5, smooth=False, caps=True)
m.finish()

os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.export_scene.gltf(
    filepath=os.path.abspath(OUT),
    export_format="GLB",
    export_yup=True,
    export_apply=True,
    export_normals=True,
    export_texcoords=True,
    export_materials="EXPORT",
    export_animations=False,
    export_cameras=False,
    export_lights=False,
)
print("saved", os.path.abspath(OUT), os.path.getsize(OUT))
for ob in bpy.data.objects:
    print(ob.name, len(ob.data.vertices))
print("oy", R.oy, "top", R.oy + R.H)
