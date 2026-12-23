/**
 * 청계광장: 물길이 시작하는 두 단 폭포(4m)와 검은 돌 못·캔들분수, 조형물 '스프링', 팔석담
 * 근거: 서울시설공단 청계천 누리집 청계광장 설명(4m 2단 폭포·캔들분수·팔석담)과 사진. 폭포 못 자리·크기(약 13×9m)는 OpenStreetMap 물 윤곽.
 * 1/100 미니어처는 광장 안 정확한 자리를 자료로 확인하지 못해 넣지 않음.
 */
import * as THREE from "three";
import { rng } from "./dioramaKit";
import type { CgMats } from "./cheonggyeMats";
import { FALL_G, pt, UP, Y, type Frame, type Lay, type St } from "./cheonggyeStream";

/** 소용돌이 조형물 '스프링' (사진 대조): 높이 약 20m, 넓은 띠가 촘촘히 감긴 다슬기 모양, 바깥 파랑·안쪽 빨강, 아래에서 띠가 풀려 두 고리 */
export function springSculpture(): THREE.Group {
  const g = new THREE.Group(), H = 20, turns = 15, segs = 15 * 24;
  const ribbon = (dr: number) => {
    const pos: number[] = [], idx: number[] = [];
    for (let i = 0; i <= segs; i++) {
      const t = i / segs, a = t * turns * Math.PI * 2;
      const r = 3.3 * (1 - t) ** 0.9 + 0.15 + dr;
      const y = 2.6 + t * (H - 2.6);
      const bw = (H / turns) * 1.15 * (1 - t * 0.5);
      const tilt = 0.35 * bw;
      pos.push(Math.cos(a) * (r + tilt), y - bw * 0.5, Math.sin(a) * (r + tilt), Math.cos(a) * r, y + bw * 0.5, Math.sin(a) * r);
      if (i < segs) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return geo;
  };
  const blue = new THREE.MeshStandardMaterial({ color: "#3d57b8", roughness: 0.35, metalness: 0.15 });
  const red = new THREE.MeshStandardMaterial({ color: "#d8323a", roughness: 0.4, metalness: 0.1, side: THREE.BackSide });
  const add = (geo: THREE.BufferGeometry, m: THREE.Material) => {
    const q = new THREE.Mesh(geo, m);
    q.castShadow = q.receiveShadow = true;
    g.add(q);
  };
  add(ribbon(0.04), blue);
  add(ribbon(-0.02), red);
  for (const [ox, ry, rr] of [[-1.9, 0.5, 2.9], [2.1, -0.7, 2.4]] as const) {
    add(new THREE.CylinderGeometry(rr, rr, 1.1, 32, 1, true).rotateX(Math.PI / 2).rotateY(ry).translate(ox, rr + 0.1, 0.8), blue);
    add(new THREE.CylinderGeometry(rr - 0.04, rr - 0.04, 1.1, 32, 1, true).rotateX(Math.PI / 2).rotateY(ry).translate(ox, rr + 0.1, 0.8), red);
  }
  return g;
}

function streak() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const x = c.getContext("2d")!, r = rng(4);
  x.fillStyle = "rgba(190,212,226,0.55)";
  x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 420; i++) {
    const a = 0.12 + r() * 0.5;
    x.strokeStyle = r() < 0.75 ? `rgba(255,255,255,${a})` : `rgba(120,150,170,${a * 0.6})`;
    x.lineWidth = 0.6 + r() * 2.2;
    const px = r() * 256, py = r() * 256, l = 20 + r() * 90;
    for (const d of [0, -256]) {
      x.beginPath();
      x.moveTo(px, py + d);
      x.lineTo(px + (r() - 0.5) * 3, py + l + d);
      x.stroke();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function addPlaza(o: { group: THREE.Group; lay: Lay; fr: Frame; mats: CgMats; inArea: (x: number, z: number) => boolean }): { update: (t: number) => void; clears: { x: number; z: number; r: number }[] } {
  const { lay, fr, mats } = o, m = mats.m, r = rng(88);
  const F = fr.at(FALL_G), HW = 5; // 폭포 반너비
  const N = new THREE.Vector3(-F.tz, 0, F.tx), T = new THREE.Vector3(F.tx, 0, F.tz);
  const P = (a: number, off: number, y: number) => pt(F, off, y, a);
  const one = [1, 1, 1, 1];
  // ── 광장 바닥 (서쪽 끝은 둥긂)
  const L = 100, wn = -F.n + 1.5, ws = F.so + 1.5;
  const edge = (a: number) => (a < -L + 14 ? Math.sqrt(Math.max(0, 1 - ((-L + 14 - a) / 14) ** 2)) : 1);
  const BR = 10.5, BC = -12.6; // 못 반지름·가운데
  for (let a = -L; a < 0; a += 2) {
    const e0 = edge(a), e1 = edge(a + 2);
    if (e1 <= 0) continue;
    const t: St = fr.at(FALL_G + a);
    if (!o.inArea(t.x, t.z)) continue;
    lay.quad("plaza", 0, [P(a, -wn * e0, 0.7), P(a + 2, -wn * e1, 0.7), P(a + 2, ws * e1, 0.7), P(a, ws * e0, 0.7)], [[a, -wn * e0], [a + 2, -wn * e1], [a + 2, ws * e1], [a, ws * e0]], one, UP);
    for (const s of [-1, 1]) {
      const w = s < 0 ? wn : ws;
      lay.quad("cap", 0, [P(a, s * w * e0, 0.72), P(a + 2, s * w * e1, 0.72), P(a + 2, s * w * e1, 0.2), P(a, s * w * e0, 0.2)], [[a, 1], [a + 2, 1], [a + 2, 0], [a, 0]], one, N.clone().multiplyScalar(s));
    }
  }
  // 바닥 띠무늬 (조각보처럼 색 다른 돌 줄)
  for (let a = -84; a < -26; a += 7)
    lay.quad("cap", 0, [P(a, -wn + 0.6, 0.715), P(a + 0.5, -wn + 0.6, 0.715), P(a + 0.5, ws - 0.6, 0.715), P(a, ws - 0.6, 0.715)], [[0, 0], [1, 0], [1, 1], [0, 1]], [0.78, 0.78, 0.78, 0.78], UP);
  // ── 폭포 벽: 가운데 검은 돌, 양옆 화강석
  const wall = (k: "black" | "wallU", a: number, b: number) =>
    lay.quad(k, 0, [P(0, a, 0.98), P(0, b, 0.98), P(0, b, Y.bed), P(0, a, Y.bed)], [[a, 1], [b, 1], [b, Y.bed], [a, Y.bed]], [1, 1, 0.8, 0.8], T);
  wall("wallU", F.n, -HW - 1);
  wall("black", -HW - 1, HW + 1);
  wall("wallU", HW + 1, F.so);
  for (const [a, b] of [[F.n, -HW - 1], [HW + 1, F.so]] as const) {
    const c = P(-0.2, (a + b) / 2, 0.7);
    lay.box("cap", 0, c.x, c.y, c.z, 0.5, 0.28, b - a, F.tx, F.tz);
    const l = P(0, a, 2), q = P(0, b, 2);
    lay.quad("railW", 0, [l, q, q.clone().setY(0.98), l.clone().setY(0.98)], [[0, 1], [(b - a) / 2, 1], [(b - a) / 2, 0], [0, 0]], one, T);
  }
  for (const s of [-1, 1]) {
    const c = P(0.5, s * (HW + 0.55), Y.bed);
    lay.box("black", 0, c.x, c.y, c.z, 1.9, 6.1, 0.9, F.tx, F.tz); // 폭포 옆 검은 돌기둥
  }
  // ── 폭포 물막 (위 단 4m + 아래 단 턱)
  const st = streak();
  m.fall.map = st;
  const drop: [number, number][] = [[-0.3, 0.86], [0.25, 0.84], [0.55, 0.5], [0.78, -0.4], [0.98, -1.8], [1.1, -3.3], [1.14, -3.62]];
  for (let i = 0; i + 1 < drop.length; i++) {
    const [a, y] = drop[i], [b, z] = drop[i + 1];
    lay.quad("fall", 0, [P(a, -HW, y), P(a, HW, y), P(b, HW, z), P(b, -HW, z)], [[0, y / 4], [2.2, y / 4], [2.2, z / 4], [0, z / 4]], one, T);
  }
  // 위 못 (13×9m, 물 -3.6m) → 턱을 넘어 물길로
  const PW = 6.6, PL = 9.2, PY = -3.6;
  lay.quad("bed", 0, [P(0, -PW, PY - 0.35), P(PL, -PW, PY - 0.35), P(PL, PW, PY - 0.35), P(0, PW, PY - 0.35)], [[0, 0], [PL, 0], [PL, 13], [0, 13]], [0.8, 0.8, 0.8, 0.8], UP);
  lay.quad("water", 0, [P(0, -PW, PY), P(PL, -PW, PY), P(PL, PW, PY), P(0, PW, PY)], [[0, 0], [PL, 0], [PL, 13], [0, 13]], one, UP);
  lay.quad("fall", 0, [P(PL, -PW + 0.6, PY + 0.02), P(PL, PW - 0.6, PY + 0.02), P(PL + 0.3, PW - 0.6, Y.water), P(PL + 0.3, -PW + 0.6, Y.water)], [[0, 0.2], [2.6, 0.2], [2.6, 0], [0, 0]], one, T);
  lay.quad("foam", 0, [P(0.9, -HW - 0.3, PY + 0.05), P(2.9, -HW, PY + 0.05), P(2.9, HW, PY + 0.05), P(0.9, HW + 0.3, PY + 0.05)], [[0, 0], [1, 0], [1, 1], [0, 1]], one, UP);
  for (const s of [-1, 1]) {
    const c = P(PL / 2, s * (PW + 0.3), Y.bed);
    lay.box("cap", 0, c.x, c.y, c.z, PL, Y.path - Y.bed + 0.42, 0.6, F.tx, F.tz, 0.95);
    const g = P(PL / 2, s * (PW + 0.61), Y.path + 0.1);
    lay.box("strip", 0, g.x, g.y, g.z, PL, 0.06, 0.04, F.tx, F.tz);
    // 팔석담: 여덟 고장에서 온 돌 (양옆에 네 개씩)
    const tint = ["#b9a58c", "#8f9094", "#a98a78", "#c6c2b6", "#7d8580", "#b7a99c", "#9a9187", "#8a7f86"];
    for (let i = 0; i < 4; i++) {
      const q = P(1.4 + i * 2.2, s * (PW + 1.6), Y.path - 0.1);
      const b = new THREE.Mesh(new THREE.DodecahedronGeometry(0.85, 0).scale(1.05, 0.42, 0.85).rotateY(r() * 3), new THREE.MeshStandardMaterial({ color: tint[i + (s > 0 ? 4 : 0)], roughness: 0.9, flatShading: true }));
      b.position.copy(q);
      b.castShadow = b.receiveShadow = true;
      o.group.add(b);
    }
  }
  const pl = P(PL + 0.1, 0, Y.bed);
  lay.box("black", 0, pl.x, pl.y, pl.z, 0.35, PY - Y.bed - 0.03, PW * 2, F.tx, F.tz);
  // 북쪽 계단 (광장 → 물가, 폭포 바로 옆)
  {
    const n = 26, wd = 2.4, o1 = F.n + 0.05, o0 = F.n + wd;
    for (let i = 0; i < n; i++) {
      const a = 0.2 + i * 0.36, y = 0.7 - ((i + 1) * (0.7 - Y.path)) / n, c = P(a + 0.18, (o0 + o1) / 2, Y.path);
      if (y - Y.path > 0.02) lay.box("cap", 0, c.x, c.y, c.z, 0.36, y - Y.path, wd, F.tx, F.tz, i % 2 ? 0.94 : 1);
      const p0 = P(a, o0, y + 1.1), p1 = P(a + 0.36, o0, y + 0.92);
      lay.quad("railS", 0, [p0, p1, p1.clone().setY(y - 0.1), p0.clone().setY(y + 0.08)], [[a / 2, 1], [(a + 0.36) / 2, 1], [(a + 0.36) / 2, 0], [a / 2, 0]], one, N);
    }
  }
  // ── 검은 돌 못 + 캔들분수
  const ring = (r0: number, r1: number, y0: number, y1: number, seg = 48) => {
    const g = new THREE.LatheGeometry([[r0, y0], [r0, y1], [r1, y1], [r1, y0]].map(([a, b]) => new THREE.Vector2(a, b)), seg);
    return g;
  };
  const C = P(BC, 0, 0.7);
  const add = (g: THREE.BufferGeometry, mt: THREE.Material, y = 0, cast = true) => {
    const q = new THREE.Mesh(g, mt);
    q.position.set(C.x, C.y + y, C.z);
    q.castShadow = cast;
    q.receiveShadow = true;
    o.group.add(q);
    return q;
  };
  const blackD = m.black.clone();
  blackD.side = THREE.DoubleSide;
  add(ring(BR - 0.55, BR, 0, 0.5), blackD);
  add(new THREE.CircleGeometry(BR - 0.5, 48).rotateX(-Math.PI / 2), m.black, 0.06, false);
  const film = add(new THREE.CircleGeometry(BR - 0.55, 48).rotateX(-Math.PI / 2), m.water, 0.22, false);
  film.renderOrder = 1;
  // 못에서 폭포 턱까지 이어지는 검은 돌 바닥과 물 + 턱 위 네모 돌 넷
  lay.quad("black", 0, [P(-6, -HW, 0.8), P(0, -HW, 0.8), P(0, HW, 0.8), P(-6, HW, 0.8)], [[0, 0], [6, 0], [6, 9], [0, 9]], one, UP);
  lay.quad("water", 0, [P(-4, -HW, 0.88), P(0, -HW, 0.86), P(0, HW, 0.86), P(-4, HW, 0.88)], [[0, 0], [4, 0], [4, 9], [0, 9]], one, UP);
  for (const s of [-1, 1]) {
    const c = P(-2.4, s * (HW + 0.35), 0.7);
    lay.box("black", 0, c.x, c.y, c.z, 5, 0.62, 0.6, F.tx, F.tz);
  }
  for (let i = 0; i < 4; i++) {
    const c = P(-0.55, -3.3 + i * 2.2, 0.8);
    lay.box("black", 0, c.x, c.y, c.z, 0.75, 0.85, 0.75, F.tx, F.tz);
  }
  // 바닥 점조명 + 물줄기
  const dots: [number, number][] = [];
  for (let k = 0; k < 5; k++) for (let i = 0; i < 10 + k * 5; i++) {
    const a = (i / (10 + k * 5)) * Math.PI * 2, d = 3.6 + k * 1.35;
    dots.push([Math.cos(a) * d, Math.sin(a) * d]);
  }
  const M = new THREE.Matrix4();
  const dot = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.11, 0.11, 0.03, 8), m.strip, dots.length);
  dots.forEach(([a, b], i) => dot.setMatrixAt(i, M.makeTranslation(C.x + a, C.y + 0.24, C.z + b)));
  const jets: [number, number, number][] = [];
  for (const [n, d, h] of [[10, 1.7, 2.6], [18, 3.2, 1.7]] as const) for (let i = 0; i < n; i++) jets.push([Math.cos((i / n) * 6.283) * d, Math.sin((i / n) * 6.283) * d, h]);
  jets.push([0, 0, 3.6]);
  const jm = new THREE.MeshStandardMaterial({ color: "#ffffff", transparent: true, opacity: 0.6, roughness: 0.3, depthWrite: false });
  const jet = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.035, 0.12, 1, 6, 1, true).translate(0, 0.5, 0), jm, jets.length);
  jet.frustumCulled = false;
  o.group.add(dot, jet);
  // ── 조형물 '스프링' (광장 서쪽 끝)
  const S = fr.at(FALL_G - 92);
  const clears: { x: number; z: number; r: number }[] = [];
  if (o.inArea(S.x, S.z)) {
    const sp = springSculpture();
    const q = pt(F, 0, 0.7, -92);
    sp.position.copy(q);
    sp.rotation.y = Math.atan2(-F.tz, F.tx) + Math.PI / 2;
    o.group.add(sp);
    clears.push({ x: q.x, z: q.z, r: 6 });
  }
  const Q = new THREE.Quaternion(), V = new THREE.Vector3(), V2 = new THREE.Vector3();
  const update = (t: number) => {
    st.offset.y = (t * 0.55) % 1;
    jets.forEach(([a, b, h], i) => {
      const k = h * (0.72 + 0.28 * Math.sin(t * 2.1 + i * 0.7)) * (0.94 + 0.06 * Math.sin(t * 11 + i * 2));
      jet.setMatrixAt(i, M.compose(V.set(C.x + a, C.y + 0.2, C.z + b), Q, V2.set(1, k, 1)));
    });
    jet.instanceMatrix.needsUpdate = true;
  };
  update(0);
  return { update, clears };
}
