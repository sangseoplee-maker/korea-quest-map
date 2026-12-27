/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-expressions */
import * as THREE from "three";
import { buildScene, holdStreetLight, isJeju, lightScene } from "@/components/map/dioramaScene";
import { loadDioKit } from "@/components/map/street/assets";
import { loadNature } from "@/components/map/nature";
const w = window as any; w.net = 0; const F = window.fetch; window.fetch = async (...a) => { w.net++; try { const r = await F(...a); return new Response(await r.arrayBuffer(), { status: r.status, headers: r.headers }); } finally { w.net--; } };
/** 모형 하나를 바탕 없이 그림: opt.yaw(도, 여러 개면 돌려 가며), size, night, k(가까이), lift, up */
w.model = async (id: string, o: { yaw?: number[]; size?: [number, number]; night?: boolean; k?: number; lift?: number; up?: number; q?: number; label?: boolean; base?: string; fov?: number }) => {
  const names: string[] = [], night = !!o.night, [W, H] = o.size ?? [640, 640];
  const gl = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  gl.localClippingEnabled = true; gl.setPixelRatio(1); gl.setSize(W, H); gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap; gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = night ? 1.15 : 1.05; gl.setClearColor(0, 0);
  document.body.append(gl.domElement);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(o.fov ?? 24, W / H, 1, 30000);
  holdStreetLight(night);
  const kit = await loadDioKit(isJeju(id)).catch((e: Error) => (console.error("kit", e.message), null)), trees = kit ? null : await loadNature();
  const b = buildScene(id, night, "", "", trees, kit, gl); if (!b) return null;
  scene.add(b.root); lightScene(scene, b, night); scene.background = null; scene.fog = null;
  w.b = b;
  if (o.base) { const top = b.root.children[0] as THREE.Group; top.traverse((m: any) => { if (m.isMesh) { const bb = new THREE.Box3().setFromObject(m), t = bb.max.y - bb.min.y; names.push(`${m.geometry.type} ${m.material.type} ${!!m.material.map} ${!!m.material.transparent} ${bb.min.y.toFixed(1)}~${bb.max.y.toFixed(1)} ${m.count ?? ""}`); if (m.isInstancedMesh) m.visible = false; else if (!m.material.transparent) m.material = new THREE.MeshStandardMaterial({ color: o.base, roughness: 0.85 }); } }); }
  b.root.children.forEach((c) => names.push(`${c.name}|${c.type}|${c.children.length}`));
  const { R, H: h } = b, tall = h > R * 1.6, y = (b.cam?.at?.[2] ?? (tall ? h * 0.42 : Math.min(h * 0.3, R * 0.8) - R * 0.08)) + (o.up ?? 0) * R;
  const dist = Math.max(R * 4.9, h * (tall ? 2.9 : 2.5)) * (28 / (o.fov ?? 24)) * (o.k ?? 1), lift = o.lift ?? 0.5, out: string[] = [];
  // 모형·지도 조각은 나중에 받아 오므로 바뀜이 멎을 때까지 기다림
  const count = () => { let n = 0; b.root.traverse((o: any) => { if (o.geometry) n += (o.geometry.index?.count ?? o.geometry.attributes.position?.count ?? 0) * (o.count ?? 1); }); return n; };
  cam.position.set(dist, dist, dist); cam.lookAt(0, 0, 0);
  let last = -1, same = 0; const t9 = performance.now();
  while (same < 6 && performance.now() - t9 < 26000) { b.update(1, cam.position); const n = count() + (w.net ?? 0) * 1e9; if (n === last && !w.net) same++; else same = 0; last = n; await new Promise((r) => setTimeout(r, 250)); }
  const y0 = ((b.cam?.yaw ?? Math.PI / 4) * 180) / Math.PI;
  for (const a of o.yaw ?? [0]) {
    const t = ((y0 + a) * Math.PI) / 180, hr = dist * Math.sqrt(1 - lift * lift);
    cam.position.set(Math.sin(t) * hr, y + dist * lift, Math.cos(t) * hr); cam.lookAt(0, y, 0); cam.near = dist * 0.05; cam.far = dist * 5; cam.updateProjectionMatrix();
    b.update(1, cam.position); if (!out.length) gl.render(scene, cam);
    const grab = (c: number) => { gl.setClearColor(c, 1); gl.render(scene, cam); const k = document.createElement("canvas"); k.width = W; k.height = H; const x = k.getContext("2d")!; x.drawImage(gl.domElement, 0, 0); return [k, x.getImageData(0, 0, W, H)] as const; };
    const [, A] = grab(0x000000), [k2, Z] = grab(0xffffff), d = Z.data, e = A.data;
    for (let i = 0; i < d.length; i += 4) { const al = 255 - Math.max(d[i] - e[i], d[i + 1] - e[i + 1], d[i + 2] - e[i + 2], 0); d[i + 3] = al; for (let j = 0; j < 3; j++) d[i + j] = al ? Math.min(255, (e[i + j] * 255) / al) : 0; }
    k2.getContext("2d")!.putImageData(Z, 0, 0);
    out.push(k2.toDataURL("image/webp", o.q ?? 0.9));
    await new Promise((r) => setTimeout(r, 0));
  }
  gl.dispose(); gl.domElement.remove();
  return { out, R, h, names: names.slice(0, 20) };
};
w.ready = true;
