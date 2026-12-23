/**
 * 청계천 다리 19곳 (scripts/blender/cheonggye_bridges.py → public/models/lm/cheonggye.glb, 노드 하나 = 다리 하나)
 * 다리 모형 좌표: x = 하류 쪽, z = 남쪽, y = 0이 길 높이. 여기서 실제 자리·물길 방향으로 돌리고, 비스듬한 다리는 옆으로 밀어(k) 놓음.
 * 찻길 다리의 아스팔트·차선은 지도 찻길 색에 맞추려고 여기서 그림.
 */
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { CgMats } from "./cheonggyeMats";
import { stoneWall } from "./fx/stoneWall";
import { BR, pt, UP, type Frame, type Lay } from "./cheonggyeStream";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";
const VER = process.env.NEXT_PUBLIC_BUILD_ID || "";
type Part = { node: string; mat: string; pos: Float32Array; nor: Float32Array; col: Float32Array; idx: Uint32Array };
let load: Promise<Part[]> | null = null;

/** glb는 용량을 줄이려고 좌표를 정수로 담음(KHR_mesh_quantization) → 실수로 풀어 둠 */
function loadParts(): Promise<Part[]> {
  load ??= new GLTFLoader()
    .loadAsync(`${BASE}/models/lm/cheonggye.glb?v=${VER}`)
    .then((gltf) => {
      const out: Part[] = [], v = new THREE.Vector3();
      gltf.scene.updateMatrixWorld(true);
      gltf.scene.traverse((o) => {
        const me = o as THREE.Mesh;
        if (!me.isMesh) return;
        const g = me.geometry, p = g.getAttribute("position"), n = g.getAttribute("normal"), c = g.getAttribute("color");
        const pos = new Float32Array(p.count * 3), nor = new Float32Array(p.count * 3), col = new Float32Array(p.count * 3);
        for (let i = 0; i < p.count; i++) {
          v.fromBufferAttribute(p, i).applyMatrix4(me.matrixWorld).toArray(pos, i * 3);
          v.fromBufferAttribute(n, i).normalize().toArray(nor, i * 3);
          const a = c ? c.getX(i) : 1;
          col.fill(0.3 + 0.7 * a, i * 3, i * 3 + 3);
        }
        const q = Array.isArray(me.material) ? me.material[0] : me.material;
        let top: THREE.Object3D = me;
        while (top.parent && top.parent !== gltf.scene) top = top.parent;
        out.push({ node: top.name.replace(/_\d+$/, ""), mat: q.name, pos, nor, col, idx: Uint32Array.from(g.index!.array) });
      });
      return out;
    })
    .catch((e) => {
      load = null;
      throw e;
    });
  return load;
}

function bridgeMats(mats: CgMats) {
  const m = mats.m;
  const S = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
  const lamp = S({ color: "#fff4d8", roughness: 0.4, emissive: "#ffd99a", emissiveIntensity: 0 });
  const out: Record<string, THREE.Material> = {
    stoneN: mats.flat ? S({ color: "#d8d0c0" }) : stoneWall({ row: 0.55, len: 1.5, joint: 0.006, color: "#b7b2a7", jointColor: "#7d786d", vary: 0.14, rough: 0, damp: { from: -3.2, to: -4.6, k: 0.6 } }), // 모전교 다듬은 화강석
    stoneP: S({ color: "#bdb7aa", roughness: 0.92 }), // 민무늬 화강석 (난간·기둥)
    stoneO: mats.flat ? S({ color: "#b8a68c" }) : stoneWall({ row: 1.7, len: 2.4, joint: 0.012, color: "#978b78", jointColor: "#6a6154", vary: 0.3, rough: 0.7, warm: 0.12, damp: { from: -2.6, to: -4.4, k: 0.8 } }, { roughness: 0.97 }), // 광통교 옛 돌
    deckS: S({ map: m.gran.map, normalMap: m.gran.normalMap, color: "#f0ebe0", roughness: 0.95 }),
    conc: S({ color: "#c6c7c4", roughness: 0.9 }),
    concD: S({ color: "#8b8d8c", roughness: 0.92 }),
    concB: S({ color: "#d5c8b0", roughness: 0.85 }),
    orange: S({ color: "#f2602f", roughness: 0.6 }),
    steelG: S({ color: "#8f979c", roughness: 0.45, metalness: 0.35 }),
    steelL: S({ color: "#d6dbdd", roughness: 0.38, metalness: 0.2 }),
    steelD: S({ color: "#7c878e", roughness: 0.55, metalness: 0.3 }),
    shell: S({ color: "#9b9a93", roughness: 0.42, metalness: 0.4 }),
    white: S({ color: "#f1f2ef", roughness: 0.45, metalness: 0.05 }),
    fabric: S({ color: "#f3efe4", roughness: 0.8, side: THREE.DoubleSide }),
    timber: S({ color: "#4c3527", roughness: 0.8 }),
    wood: S({ color: "#7c553a", roughness: 0.85 }),
    brick: S({ color: "#9c4630", roughness: 0.92 }),
    railG: S({ color: "#5c8576", roughness: 0.55, metalness: 0.15 }),
    panel: S({ color: "#77727d", roughness: 0.55, metalness: 0.25 }),
    glassG: new THREE.MeshStandardMaterial({ color: "#7fc3ad", transparent: true, opacity: 0.45, roughness: 0.1, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false }),
    glassC: new THREE.MeshStandardMaterial({ color: "#d3e6ec", transparent: true, opacity: 0.42, roughness: 0.08, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false }),
    lamp,
  };
  return { out, lamp };
}

export function addBridges(o: { group: THREE.Group; lay: Lay; fr: Frame; mats: CgMats; brs: typeof BR; gA: number; road?: THREE.ColorRepresentation; wake: () => void }) {
  const { lay, fr, mats } = o;
  if (o.road) mats.m.asphalt.color.set(o.road);
  const { out: bm, lamp } = bridgeMats(mats);
  let night = false;
  // ── 다리 위 찻길·차선·횡단보도
  for (const b of o.brs) {
    if (!b.car) continue;
    const t = fr.at(b.x), s = Math.max(0, b.x - o.gA), hw = b.w / 2 - 3.3;
    const q = (key: "asphalt" | "line" | "lineY", a0: number, a1: number, o0: number, o1: number, y: number) =>
      lay.quad(key, s, [pt(t, o0, y, a0 + b.k * o0), pt(t, o0, y, a1 + b.k * o0), pt(t, o1, y, a1 + b.k * o1), pt(t, o1, y, a0 + b.k * o1)], [[a0, o0], [a1, o0], [a1, o1], [a0, o1]], [1, 1, 1, 1], UP);
    q("asphalt", -hw, hw, t.n - 7, t.so + 7, 0.645);
    const lanes = Math.max(2, Math.round(hw / 3.3)), lw = hw / lanes;
    q("lineY", -0.24, -0.1, t.n + 5, t.so - 5, 0.675);
    q("lineY", 0.1, 0.24, t.n + 5, t.so - 5, 0.675);
    for (const d of [-1, 1])
      for (let i = 1; i < lanes; i++) for (let z = t.n + 5.5; z < t.so - 7; z += 5) q("line", d * i * lw - 0.07, d * i * lw + 0.07, z, z + 2.4, 0.675);
    for (const [z0, z1] of [[t.n + 0.4, t.n + 3.6], [t.so - 3.6, t.so - 0.4]]) for (let a = -hw + 0.5; a < hw - 0.6; a += 0.95) q("line", a, a + 0.48, z0, z1, 0.675);
  }
  const ready = loadParts()
    .then((parts) => {
      const by = new Map<string, THREE.BufferGeometry[]>();
      const v = new THREE.Vector3(), nm = new THREE.Matrix3();
      for (const b of o.brs) {
        const t = fr.at(b.x), M = new THREE.Matrix4();
        M.set(t.tx, 0, -t.tz + b.k * t.tx, t.x, 0, 1, 0, 0, t.tz, 0, t.tx + b.k * t.tz, t.z, 0, 0, 0, 1);
        nm.getNormalMatrix(M);
        // 다리 셋씩 한 묶음으로 (그리기 횟수는 줄이고 화면 밖 다리는 건너뛰게)
        const grp = Math.floor(o.brs.indexOf(b) / 3);
        for (const p of parts) {
          if (p.node !== b.id) continue;
          const n = p.pos.length / 3, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
          for (let i = 0; i < n; i++) {
            const x = p.pos[i * 3], y = p.pos[i * 3 + 1], z = p.pos[i * 3 + 2], ax = Math.abs(p.nor[i * 3]), ay = Math.abs(p.nor[i * 3 + 1]), az = Math.abs(p.nor[i * 3 + 2]);
            // 무늬는 면이 보는 쪽으로 투영 (미터 단위)
            uv[i * 2] = ay > ax && ay > az ? x : ax > az ? z : x;
            uv[i * 2 + 1] = ay > ax && ay > az ? z : y;
            v.set(x, y, z).applyMatrix4(M).toArray(pos, i * 3);
            v.fromArray(p.nor, i * 3).applyMatrix3(nm).normalize().toArray(nor, i * 3);
          }
          const g = new THREE.BufferGeometry();
          g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
          g.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
          g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
          g.setAttribute("color", new THREE.BufferAttribute(p.col, 3));
          g.setIndex(new THREE.BufferAttribute(p.idx, 1));
          const k = p.mat + "|" + grp;
          by.set(k, [...(by.get(k) ?? []), g]);
        }
      }
      for (const [k, gs] of by) {
        const mt = bm[k.split("|")[0]] ?? bm.conc, g = gs.length > 1 ? mergeGeometries(gs) : gs[0];
        if (!g) continue;
        const me = new THREE.Mesh(g, mt);
        me.name = "bridge";
        me.castShadow = !mt.transparent;
        me.receiveShadow = true;
        if (mt.transparent) me.renderOrder = 2;
        o.group.add(me);
      }
      lamp.emissiveIntensity = night ? 1.8 : 0;
      o.wake();
    })
    .catch(() => undefined);
  return {
    ready,
    setNight(n: boolean) {
      night = n;
      lamp.emissiveIntensity = n ? 1.8 : 0;
    },
  };
}
