"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import type { Locale } from "@/lib/i18n";
import { buildDioramaAny as buildDiorama } from "./map/dioramaAll";
import type { DioModel } from "./map/dioramaModels";
import { loadNature, treeSet, type TreeModel } from "./map/nature";
import s from "./DioramaView.module.css";

/**
 * 랜드마크 디오라마: 카드에서 '디오라마로 보기'를 누르면 지도와 따로 열리는 작은 장면.
 * 흙 단면이 보이는 받침(잔디·흙·돌·나무 받침대) 위에 랜드마크 모형, 둘레에 나무·사람·가로등,
 * 위아래가 흐린 틸트시프트로 미니어처처럼. 끌어서 돌려 보고, 낮·밤을 바꾸고, 사진으로 저장.
 */

export const DIORAMA_TEXT = {
  open: { ko: "디오라마로 보기", en: "View as diorama", zh: "以微缩模型查看", ja: "ジオラマで見る" },
  hint: { ko: "끌어서 돌려 보기 · 두 손가락으로 확대", en: "Drag to turn · pinch to zoom", zh: "拖动旋转 · 双指缩放", ja: "ドラッグで回転・ピンチで拡大" },
  day: { ko: "낮", en: "Day", zh: "白天", ja: "昼" },
  night: { ko: "밤", en: "Night", zh: "夜晚", ja: "夜" },
  spin: { ko: "자동 회전", en: "Auto-spin", zh: "自动旋转", ja: "自動回転" },
  save: { ko: "사진 저장", en: "Save photo", zh: "保存图片", ja: "写真を保存" },
  close: { ko: "닫기", en: "Close", zh: "关闭", ja: "閉じる" },
  tag: { ko: "디오라마", en: "Diorama", zh: "微缩模型", ja: "ジオラマ" },
} satisfies Record<string, Record<Locale, string>>;

// 틸트시프트: 가운데 띠는 또렷, 위아래로 갈수록 흐림 (가로·세로 두 번)
const TiltShader = {
  uniforms: { tDiffuse: { value: null }, dir: { value: new THREE.Vector2() }, focus: { value: 0.47 }, band: { value: 0.14 }, amount: { value: 1 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform vec2 dir; uniform float focus; uniform float band; uniform float amount; varying vec2 vUv;
    void main(){
      float k = smoothstep(band, band + 0.32, abs(vUv.y - focus)) * amount;
      vec4 c = vec4(0.0); float tot = 0.0;
      for (int i = -5; i <= 5; i++) { float w = exp(-float(i * i) / 10.0); c += texture2D(tDiffuse, vUv + dir * float(i) * k) * w; tot += w; }
      gl_FragColor = c / tot;
    }`,
};

function rounded(w: number, r: number) {
  const h = w / 2;
  const sh = new THREE.Shape();
  sh.moveTo(-h + r, -h);
  sh.lineTo(h - r, -h);
  sh.quadraticCurveTo(h, -h, h, -h + r);
  sh.lineTo(h, h - r);
  sh.quadraticCurveTo(h, h, h - r, h);
  sh.lineTo(-h + r, h);
  sh.quadraticCurveTo(-h, h, -h, h - r);
  sh.lineTo(-h, -h + r);
  sh.quadraticCurveTo(-h, -h, -h + r, -h);
  return sh;
}

/** 위가 y=top 인 두께 t 판 (둥근 네모) */
function slab(w: number, r: number, t: number, top: number, color: string, bevel = 0) {
  const g = new THREE.ExtrudeGeometry(rounded(w, r), { depth: t - bevel * 2, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 6 });
  g.rotateX(-Math.PI / 2); // 모양은 x-z 평면, 두께는 +y
  g.translate(0, top - t + bevel, 0);
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 0.95, flatShading: true }));
  m.receiveShadow = true;
  m.castShadow = true;
  return m;
}

function labelTexture(text: string, sub: string) {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 160;
  const x = c.getContext("2d")!;
  x.fillStyle = "#2e1f14";
  x.fillRect(0, 0, c.width, c.height);
  x.strokeStyle = "#c9a35c";
  x.lineWidth = 6;
  x.strokeRect(10, 10, c.width - 20, c.height - 20);
  x.fillStyle = "#f3e2b8";
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.font = "700 64px Pretendard, 'Apple SD Gothic Neo', 'Noto Sans KR', sans-serif";
  x.fillText(text, c.width / 2, 68, c.width - 80);
  x.font = "500 30px Pretendard, 'Apple SD Gothic Neo', 'Noto Sans KR', sans-serif";
  x.fillStyle = "#c9a35c";
  x.fillText(sub, c.width / 2, 122);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function skyTexture(night: boolean) {
  const c = document.createElement("canvas");
  c.width = 4;
  c.height = 256;
  const x = c.getContext("2d")!;
  const g = x.createLinearGradient(0, 0, 0, 256);
  const stops: [number, string][] = night ? [[0, "#0d1530"], [0.6, "#25335e"], [1, "#3c3550"]] : [[0, "#9fd0f2"], [0.62, "#e9f2f4"], [1, "#f6ecd9"]];
  for (const [o, c] of stops) g.addColorStop(o, c);
  x.fillStyle = g;
  x.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function shadowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const x = c.getContext("2d")!;
  const g = x.createRadialGradient(64, 64, 10, 64, 64, 64);
  g.addColorStop(0, "rgba(0,0,0,0.42)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

// 작은 난수 (모형마다 같은 배치)
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Built {
  root: THREE.Group;
  R: number;
  H: number;
  top: number;
  cam?: DioModel["cam"];
  update: (t: number) => void;
}

function buildScene(placeId: string, night: boolean, name: string, sub: string, trees: TreeModel[] | null): Built | null {
  const root = new THREE.Group();
  const lm = buildDiorama(placeId, night);
  if (!lm) return null;
  lm.group.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = !o.userData.noCast; // 물처럼 비치는 것은 그림자를 만들지 않음
      o.receiveShadow = true;
    }
  });
  const bb = new THREE.Box3().setFromObject(lm.group);
  // 모형 바닥 둘레 (나무·가로등을 두지 않는 네모)
  const kx = lm.keep?.[0] ?? Math.max(-bb.min.x, bb.max.x) + 2;
  const kz = lm.keep?.[1] ?? Math.max(-bb.min.z, bb.max.z) + 2;
  const foot = Math.max(kx, kz, 8);
  const hill = !!lm.hill;
  const H0 = Math.max(bb.max.y, 10);
  const R = Math.max(foot * (hill ? 2.4 : 1.18), H0 * (hill ? 0.42 : 0.32), 30); // 받침 반 너비
  const mR = R * 0.86, rf = foot * 1.15, mH = hill ? R * 0.42 : 0;
  /** 받침 위 땅 높이 (언덕이면 꼭대기 평지 → 코사인 비탈) */
  const ground = (x: number, z: number) => {
    if (lm.ground) return lm.ground(x, z);
    if (!hill) return 0;
    const r = Math.hypot(x, z);
    return r <= rf ? mH : r >= mR ? 0 : (mH * (Math.cos((Math.PI * (r - rf)) / (mR - rf)) + 1)) / 2;
  };
  const H = H0 + mH;
  if (lm.clip) {
    const c = R * 0.965;
    const planes = [new THREE.Plane(new THREE.Vector3(-1, 0, 0), c), new THREE.Plane(new THREE.Vector3(1, 0, 0), c), new THREE.Plane(new THREE.Vector3(0, 0, -1), c), new THREE.Plane(new THREE.Vector3(0, 0, 1), c)];
    const cut = () =>
      lm.group.traverse((o) => {
        const mm = (o as THREE.Mesh).material;
        if (mm) for (const x of Array.isArray(mm) ? mm : [mm]) x.clippingPlanes = planes;
      });
    cut();
    lm.ready?.then(cut); // glb 모형은 나중에 받아 채우니 받은 뒤 한 번 더
  }
  const W = R * 2;
  const top = 0;
  const rnd = rng(placeId.length * 977 + Math.round(foot));

  // 받침: 잔디(얇게) · 흙 · 진한 흙 띠 · 돌 · 나무 받침대 — 옆에서 단면이 보이게
  const tGrass = R * 0.035, tSoil = R * 0.11, tDark = R * 0.04, tRock = R * 0.07, tWood = R * 0.06;
  let y = top;
  const base = new THREE.Group(), slim = lm.slim ?? 1; // 긴 받침이면 좌우만 줄임
  base.scale.x = slim;
  root.add(base);
  base.add(slab(W, R * 0.16, tGrass, y, "#7fb85e"));
  y -= tGrass;
  base.add(slab(W, R * 0.16, tSoil, y, "#9a6b45"));
  y -= tSoil;
  base.add(slab(W, R * 0.16, tDark, y, "#73503a"));
  y -= tDark;
  base.add(slab(W, R * 0.16, tRock, y, "#6f6a63"));
  y -= tRock;
  const plinth = slab(W * 1.08, R * 0.2, tWood, y, "#4a3222", R * 0.012);
  base.add(plinth);
  const bottom = y - tWood;
  // 흙 속 돌멩이 (앞·옆 단면에 박힌 작은 돌)
  const pebGeo = new THREE.DodecahedronGeometry(1, 0);
  const pebMat = new THREE.MeshStandardMaterial({ color: "#8d8478", roughness: 1, flatShading: true });
  const peb = new THREE.InstancedMesh(pebGeo, pebMat, 60);
  const mm = new THREE.Matrix4();
  for (let i = 0; i < 60; i++) {
    const side = i % 4, along = (rnd() - 0.5) * W * 0.9, depth = top - tGrass - rnd() * (tSoil + tDark);
    const e = R - 0.2;
    const p = side === 0 ? [along, depth, e] : side === 1 ? [along, depth, -e] : side === 2 ? [e, depth, along] : [-e, depth, along];
    const sc = R * (0.008 + rnd() * 0.012);
    mm.compose(new THREE.Vector3(p[0], p[1], p[2]), new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd() * 3, rnd() * 3, 0)), new THREE.Vector3(sc, sc * 0.8, sc));
    peb.setMatrixAt(i, mm);
  }
  base.add(peb);

  if (hill) {
    const prof: THREE.Vector2[] = [];
    for (let i = 0; i <= 24; i++) {
      const r = rf + ((mR - rf) * i) / 24;
      prof.push(new THREE.Vector2(r, ground(r, 0)));
    }
    prof.unshift(new THREE.Vector2(0, mH));
    const mound = new THREE.Mesh(new THREE.LatheGeometry(prof.reverse(), 40), new THREE.MeshStandardMaterial({ color: "#76ad55", roughness: 1, flatShading: true, side: THREE.DoubleSide }));
    mound.position.y = top;
    mound.receiveShadow = mound.castShadow = true;
    root.add(mound);
  }
  // 받침 앞으로 이어지는 길
  const pw = lm.path ?? 0;
  if (pw > 0 && !hill) {
    const z0 = bb.max.z;
    if (R - z0 > 1) {
      const path = new THREE.Mesh(new THREE.PlaneGeometry(pw, R - z0), new THREE.MeshStandardMaterial({ color: "#d9d1c2", roughness: 1 }));
      path.rotation.x = -Math.PI / 2;
      path.position.set(0, top + 0.03, (R + z0) / 2);
      path.receiveShadow = true;
      root.add(path);
    }
  }

  lm.group.position.y = mH;
  root.add(lm.group);

  // 이름판 (받침대 앞면)
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.5, W * 0.5 * (160 / 1024)), new THREE.MeshBasicMaterial({ map: labelTexture(name, sub) }));
  plate.position.set(0, bottom + tWood * 0.5 + R * 0.004, R * 1.08 + 0.3);
  plate.scale.setScalar(Math.min(1, slim * 1.6, (tWood * 0.9) / (W * 0.5 * (160 / 1024))));
  root.add(plate);

  // 바닥 그림자
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(W * 1.9, W * 1.9), new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false }));
  sh.rotation.x = -Math.PI / 2;
  sh.position.y = bottom - 0.5;
  base.add(sh);

  // 나무: 모형 둘레 밖 (가장자리는 촘촘히)
  const inYard = (x: number, z: number) => (lm.forest ? false : hill ? Math.hypot(x, z) < rf * 1.05 : Math.abs(x) < kx + 2 && Math.abs(z) < kz + 2);
  const onPath = (x: number, z: number) => pw > 0 && !hill && Math.abs(x) < pw / 2 + 2 && z > 0;
  const spots: [number, number, number][] = [];
  const ms = lm.mini ?? 1;
  const tN = lm.forest ? Math.round((R * R) / 30) : hill ? 70 : Math.round(30 + (R * R) / 90);
  for (let i = 0; i < 1500 && spots.length < tN; i++) {
    const x = (rnd() * 2 - 1) * R * 0.92, z = (rnd() * 2 - 1) * R * 0.92;
    if (inYard(x, z) || onPath(x, z) || lm.noTree?.(x, z) || spots.some(([a, b]) => Math.hypot(a - x, b - z) < 5.5 * ms)) continue;
    spots.push([x, z, (7 + rnd() * 5) * ms]);
  }
  const leafMat = new THREE.MeshStandardMaterial({ color: night ? "#3f6b48" : "#5f9e4f", roughness: 0.9, flatShading: true });
  const pineMat = new THREE.MeshStandardMaterial({ color: night ? "#2f5640" : "#3f7d4c", roughness: 0.9, flatShading: true });
  const trunkMat = new THREE.MeshStandardMaterial({ color: "#7a5a40", roughness: 1, flatShading: true });
  const set = trees ? treeSet(trees, "anime") : null;
  const kinds = set ? [...set.leaf.map((m) => [m, leafMat] as const), ...set.pine.map((m) => [m, pineMat] as const)] : [];
  if (kinds.length) {
    kinds.forEach(([m, mat], ki) => {
      const mine = spots.filter((_, i) => i % kinds.length === ki);
      if (!mine.length) return;
      const crown = new THREE.InstancedMesh(m.crown, mat, mine.length);
      const trunk = m.trunk ? new THREE.InstancedMesh(m.trunk, trunkMat, mine.length) : null;
      mine.forEach(([x, z, h], i) => {
        mm.compose(new THREE.Vector3(x, top + ground(x, z), z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rnd() * 6.28, 0)), new THREE.Vector3(h, h, h));
        crown.setMatrixAt(i, mm);
        trunk?.setMatrixAt(i, mm);
      });
      crown.castShadow = true;
      root.add(crown);
      if (trunk) {
        trunk.castShadow = true;
        root.add(trunk);
      }
    });
  } else {
    const cone = new THREE.InstancedMesh(new THREE.ConeGeometry(0.35, 0.8, 6).translate(0, 0.6, 0), leafMat, spots.length);
    spots.forEach(([x, z, h], i) => {
      mm.makeScale(h, h, h).setPosition(x, top + ground(x, z), z);
      cone.setMatrixAt(i, mm);
    });
    cone.castShadow = true;
    root.add(cone);
  }

  // 가로등 (밤엔 불 켜짐) — 실제 크기 4.5m
  const lampH = 4.5 * ms;
  const poleGeo = new THREE.CylinderGeometry(0.08, 0.11, lampH, 6).translate(0, lampH / 2, 0);
  const bulbGeo = new THREE.SphereGeometry(0.32 * ms, 10, 8).translate(0, lampH, 0);
  const poleMat = new THREE.MeshStandardMaterial({ color: "#3a3f46", roughness: 0.6 });
  const bulbMat = new THREE.MeshStandardMaterial({ color: "#fff3c4", emissive: night ? "#ffcf6e" : "#000000", emissiveIntensity: night ? 2.2 : 0 });
  const lampAt: [number, number][] = [];
  if (pw > 0 && !hill) for (const sgn of [-1, 1]) for (let k = 0; k < 3; k++) lampAt.push([sgn * (pw / 2 + 1.2), kz + 3 + (k * (R - kz - 3)) / 3]);
  for (const [cx, cz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) if (!lm.noTree?.(cx * (kx + 2.5), cz * (kz + 2.5))) lampAt.push([cx * (kx + 2.5), cz * (kz + 2.5)]);
  const poles = new THREE.InstancedMesh(poleGeo, poleMat, lampAt.length);
  const bulbs = new THREE.InstancedMesh(bulbGeo, bulbMat, lampAt.length);
  lampAt.forEach(([x, z], i) => {
    mm.makeTranslation(x, top + ground(x, z), z);
    poles.setMatrixAt(i, mm);
    bulbs.setMatrixAt(i, mm);
  });
  poles.castShadow = true;
  root.add(poles, bulbs);
  if (night) {
    const glow = new THREE.PointLight("#ffc874", 2.5, R * 2.2, 1.6);
    glow.position.set(0, H * 0.25, kz + 6);
    root.add(glow);
  }

  // 사람: 실제 크기(1.7m)로 마당·길을 오가는 작은 인형
  const pH = 1.75 * ms;
  const bodyGeo = new THREE.CylinderGeometry(pH * 0.15, pH * 0.19, pH * 0.62, 6).translate(0, pH * 0.31, 0);
  const headGeo = new THREE.SphereGeometry(pH * 0.13, 8, 6).translate(0, pH * 0.76, 0);
  const areas = lm.walk?.length ? lm.walk : [[-kx, kz, kx, kz + 6, 0] as [number, number, number, number, number]];
  const tot = areas.reduce((a, [x0, z0, x1, z1]) => a + Math.abs((x1 - x0) * (z1 - z0)), 0);
  const N = Math.min(140, Math.max(30, Math.round(tot / 40)));
  const body = new THREE.InstancedMesh(bodyGeo, new THREE.MeshStandardMaterial({ roughness: 0.8 }), N);
  const head = new THREE.InstancedMesh(headGeo, new THREE.MeshStandardMaterial({ color: "#f1c9a5", roughness: 0.8 }), N);
  const palette = ["#e8505b", "#f9a826", "#3c8dde", "#46b07a", "#8e6cd8", "#f6f1e7", "#2f3640", "#ff7eb6"];
  const pick = () => {
    let r = rnd() * tot;
    for (const a of areas) {
      r -= Math.abs((a[2] - a[0]) * (a[3] - a[1]));
      if (r <= 0) return a;
    }
    return areas[0];
  };
  const pt = (a: number[]) => [a[0] + rnd() * (a[2] - a[0]), a[1] + rnd() * (a[3] - a[1])];
  // 두 점 사이를 오가며 걷기 (속도 1.1~1.5 m/s의 1/3 — 미니어처라 느리게)
  const walkers = Array.from({ length: N }, () => {
    const a = pick();
    const [x0, z0] = pt(a), [x1, z1] = pt(a);
    const len = Math.max(1, Math.hypot(x1 - x0, z1 - z0));
    return { x0, z0, x1, z1, y: a[4], len, sp: (0.35 + rnd() * 0.2) * ms, ph: rnd() * len * 2, bob: rnd() * 6 };
  });
  walkers.forEach((_, i) => body.setColorAt(i, new THREE.Color(palette[i % palette.length])));
  body.castShadow = head.castShadow = true;
  root.add(body, head);
  const tmp = new THREE.Object3D();
  const placeWalkers = (t: number) => {
    walkers.forEach((w, i) => {
      const d = (w.ph + t * w.sp) % (w.len * 2);
      const back = d > w.len;
      const f = back ? 2 - d / w.len : d / w.len;
      const x = w.x0 + (w.x1 - w.x0) * f, z = w.z0 + (w.z1 - w.z0) * f;
      tmp.position.set(x, top + (lm.ground ? w.y || lm.ground(x, z) : mH + w.y) + Math.abs(Math.sin(t * 6 + w.bob)) * 0.06, z);
      tmp.rotation.set(0, Math.atan2(w.x1 - w.x0, w.z1 - w.z0) + (back ? Math.PI : 0), 0);
      tmp.updateMatrix();
      body.setMatrixAt(i, tmp.matrix);
      head.setMatrixAt(i, tmp.matrix);
    });
    body.instanceMatrix.needsUpdate = head.instanceMatrix.needsUpdate = true;
  };
  placeWalkers(0);

  return {
    root,
    R,
    H,
    top,
    cam: lm.cam,
    update: (t) => {
      lm.update?.(t);
      placeWalkers(t);
    },
  };
}

function disposeAll(o: THREE.Object3D) {
  o.traverse((x) => {
    const m = x as THREE.Mesh;
    m.geometry?.dispose();
    const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
    for (const mt of mats) {
      for (const v of Object.values(mt)) if (v instanceof THREE.Texture) v.dispose();
      mt.dispose();
    }
  });
}

export default function DioramaView({ placeId, name, nameKo, locale, initialNight, onClose }: { placeId: string; name: string; nameKo: string; locale: Locale; initialNight: boolean; onClose: () => void }) {
  const host = useRef<HTMLDivElement>(null);
  const [night, setNight] = useState(initialNight);
  const [spin, setSpin] = useState(() => !(typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches));
  const api = useRef<{ setSpin: (v: boolean) => void; snap: () => string } | null>(null);
  const T = (k: keyof typeof DIORAMA_TEXT) => DIORAMA_TEXT[k][locale];

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let alive = true;
    let raf = 0;
    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    renderer.localClippingEnabled = true;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = night ? 1.1 : 1.05;
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = skyTexture(night);
    const camera = new THREE.PerspectiveCamera(28, 1, 1, 20000);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.enablePan = false;
    controls.minPolarAngle = 0.25;
    controls.maxPolarAngle = 1.42;
    controls.autoRotate = spin;
    controls.autoRotateSpeed = 0.7;

    const composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    const tiltH = new ShaderPass(TiltShader);
    const tiltV = new ShaderPass(TiltShader);
    // 틸트시프트(위아래 흐림)는 끔 — 언제나 화면 전체가 또렷하게
    tiltH.enabled = tiltV.enabled = false;
    composer.addPass(tiltH);
    composer.addPass(tiltV);
    composer.addPass(new OutputPass());

    let built: Built | null = null;
    const resize = () => {
      const w = el.clientWidth, h = el.clientHeight;
      renderer.setSize(w, h);
      composer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      const px = 1 / (w * renderer.getPixelRatio());
      tiltH.uniforms.dir.value.set(px * 2.2 * renderer.getPixelRatio(), 0);
      tiltV.uniforms.dir.value.set(0, (px * 2.2 * renderer.getPixelRatio() * w) / h);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(el);

    loadNature().then((trees) => {
      if (!alive) return;
      const sub = `${nameKo !== name ? nameKo + " · " : ""}${DIORAMA_TEXT.tag[locale]}`;
      built = buildScene(placeId, night, name, sub, trees);
      if (!built) return;
      scene.add(built.root);
      const { R, H } = built;
      // 빛: 하늘·땅 + 해(그림자) / 밤엔 달빛
      scene.add(new THREE.HemisphereLight(night ? "#6d7cc0" : "#dff1ff", night ? "#33293a" : "#b59a74", night ? 1.35 : 1.15));
      const sun = new THREE.DirectionalLight(night ? "#9fb4ff" : "#fff1d6", night ? 1.0 : 2.4);
      sun.position.set(R * 1.4, Math.max(H, R) * 2.2, R * 1.1);
      sun.castShadow = true;
      sun.shadow.mapSize.set(2048, 2048);
      const span = Math.max(R, H * 0.6) * 1.5;
      Object.assign(sun.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 1, far: Math.max(H, R) * 6 });
      sun.shadow.bias = -0.0004;
      sun.shadow.normalBias = R * 0.002;
      scene.add(sun);
      const tall = H > R * 1.6;
      const tgtY = tall ? H * 0.42 : Math.min(H * 0.3, R * 0.8) - R * 0.08;
      controls.target.set(0, tgtY, 0);
      // 받침 전체(옆 단면까지)가 화면에 들어오게: 세로 화면이면 더 멀리
      const aspect = el.clientWidth / Math.max(1, el.clientHeight);
      const dist = Math.max(R * 4.9, H * (tall ? 2.9 : 2.5), (R * (aspect < 1 ? 6.3 : 5.6)) / Math.min(aspect, 1.13)); // 마지막 항: 좁은 화면에서도 받침 양옆이 들어오게
      // 높은 탑은 또렷한 띠를 넓게 (꼭대기가 뭉개지지 않게)
      tiltH.uniforms.band.value = tiltV.uniforms.band.value = tall ? 0.3 : 0.14;
      // 모형이 정한 첫 시점 (긴 다리처럼 옆에서 봐야 하는 것): 방위각·거리·높이 비율
      const cv = built.cam;
      const yaw = cv?.yaw ?? Math.PI / 4, cd = dist * (cv?.dist ?? 1), hr = cd * 0.877;
      camera.position.set(Math.sin(yaw) * hr, tgtY + cd * 0.5 * (cv?.lift ?? 1), Math.cos(yaw) * hr);
      controls.minDistance = dist * 0.35;
      controls.maxDistance = dist * 1.6;
      camera.near = dist * 0.01;
      camera.far = dist * 20;
      camera.updateProjectionMatrix();
      controls.update();
      resize();
    });

    const t0 = performance.now();
    const loop = () => {
      raf = requestAnimationFrame(loop);
      if (document.hidden) return;
      const t = (performance.now() - t0) / 1000;
      built?.update(t);
      controls.update();
      composer.render();
    };
    loop();

    api.current = {
      setSpin: (v) => {
        controls.autoRotate = v;
      },
      snap: () => {
        composer.render();
        return renderer.domElement.toDataURL("image/png");
      },
    };
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      controls.dispose();
      if (built) disposeAll(built.root);
      (scene.background as THREE.Texture | null)?.dispose();
      composer.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      api.current = null;
    };
    // 낮·밤을 바꾸면 장면을 새로 만듦 (자동 회전은 따로)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [placeId, night, name, nameKo, locale]);

  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);

  const save = () => {
    const url = api.current?.snap();
    if (!url) return;
    const a = document.createElement("a");
    a.href = url;
    a.download = `${nameKo.replace(/\s+/g, "_")}_diorama.png`;
    a.click();
  };

  return (
    <div className={s.wrap} role="dialog" aria-modal="true" aria-label={`${name} ${T("tag")}`}>
      <div ref={host} className={s.stage} />
      <div className={s.top}>
        <div className={s.title}>
          <b>{name}</b>
          <span>🏝️ {T("tag")}</span>
        </div>
        <button className={s.x} onClick={onClose} aria-label={T("close")}>
          ✕
        </button>
      </div>
      <div className={s.bar}>
        <div className={s.seg} role="group">
          <button className={!night ? s.on : ""} onClick={() => setNight(false)} aria-pressed={!night}>
            ☀️ {T("day")}
          </button>
          <button className={night ? s.on : ""} onClick={() => setNight(true)} aria-pressed={night}>
            🌙 {T("night")}
          </button>
        </div>
        <button
          className={spin ? s.on : ""}
          aria-pressed={spin}
          onClick={() => {
            setSpin(!spin);
            api.current?.setSpin(!spin);
          }}
        >
          🔄 {T("spin")}
        </button>
        <button onClick={save}>📷 {T("save")}</button>
      </div>
      <p className={s.hint}>{T("hint")}</p>
    </div>
  );
}
