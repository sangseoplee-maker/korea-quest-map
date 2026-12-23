import * as THREE from "three";

/**
 * 축제 지도 연출 (서울윈터페스티벌 등)
 * - lanterns: 물길(청계천)을 따라 떠 있는 등불 줄 — 시작·끝 점을 잇는 선을 지도 물 위 가운데로 맞춤
 * - media: 건물 외벽 미디어 쇼 자리 (색이 돌며 바뀌는 빛 기둥·바닥 빛)
 * - rink: 스케이트장 (하늘색 얼음판) · bell: 종각 금빛 · tree: 크리스마스트리
 */
export interface FestFxSpec {
  lanterns?: { from: [number, number]; to: [number, number] };
  lights: { x: number; z: number; kind: "media" | "lantern" | "bell" | "rink" | "tree" }[];
}

type HeightAt = (x: number, z: number) => number;

const LANTERN_COLORS = ["#ff6b6b", "#ffa94d", "#ffd43b", "#ff8787", "#74c0fc", "#b197fc", "#ffc078"];

/** 선분 A→B를 따라 물 위 가운데 점들 (물 폴리곤과 수직선의 교차 구간 가운데) */
function waterCenterline(ax: number, az: number, bx: number, bz: number, water: number[][], step: number): [number, number][] {
  const len = Math.hypot(bx - ax, bz - az);
  if (len < 1) return [];
  const ux = (bx - ax) / len, uz = (bz - az) / len;
  const nx = -uz, nz = ux; // 수직 방향
  const out: [number, number][] = [];
  for (let d = 0; d <= len; d += step) {
    const px = ax + ux * d, pz = az + uz * d;
    const hits: number[] = [];
    for (const poly of water) {
      const n = poly.length / 2;
      for (let i = 0; i < n; i++) {
        const x1 = poly[i * 2], z1 = poly[i * 2 + 1];
        const x2 = poly[((i + 1) % n) * 2], z2 = poly[((i + 1) % n) * 2 + 1];
        // 선 P + t·N 과 선분 (x1,z1)-(x2,z2) 의 교차
        const ex = x2 - x1, ez = z2 - z1;
        const den = nx * ez - nz * ex;
        if (Math.abs(den) < 1e-9) continue;
        const t = ((x1 - px) * ez - (z1 - pz) * ex) / den;
        const s = ((x1 - px) * nz - (z1 - pz) * nx) / den;
        if (s >= 0 && s <= 1 && Math.abs(t) < 90) hits.push(t);
      }
    }
    if (hits.length < 2) continue;
    hits.sort((a, b) => a - b);
    // 물 안쪽 구간: 이웃한 교차점 사이 중 가운데가 기준선에 가장 가까운 곳
    let best: number | null = null;
    for (let i = 0; i + 1 < hits.length; i++) {
      const mid = (hits[i] + hits[i + 1]) / 2;
      const w = hits[i + 1] - hits[i];
      if (w < 2 || w > 80) continue;
      if (!inside(px + nx * mid, pz + nz * mid, water)) continue;
      if (best === null || Math.abs(mid) < Math.abs(best)) best = mid;
    }
    if (best !== null) out.push([px + nx * best, pz + nz * best]);
  }
  return out;
}

function inside(x: number, z: number, water: number[][]) {
  for (const poly of water) {
    let c = false;
    const n = poly.length / 2;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const xi = poly[i * 2], zi = poly[i * 2 + 1], xj = poly[j * 2], zj = poly[j * 2 + 1];
      if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
    }
    if (c) return true;
  }
  return false;
}

export function buildFestivalFx(spec: FestFxSpec, opt: { heightAt: HeightAt; water?: number[][]; night: boolean; inArea: (x: number, z: number) => boolean; /** 등불 크기 배수 (실제 물길 모형 안에서는 작게) */ lanternK?: number }) {
  const group = new THREE.Group();
  group.name = "festival";
  const ups: ((t: number) => void)[] = [];
  const glowK = opt.night ? 1 : 0.55;

  // ── 물길 등불
  if (spec.lanterns && opt.water?.length) {
    const [ax, az] = spec.lanterns.from, [bx, bz] = spec.lanterns.to;
    const line = waterCenterline(ax, az, bx, bz, opt.water, 7).filter(([x, z]) => opt.inArea(x, z));
    if (line.length) {
      const n = line.length;
      const geo = new THREE.SphereGeometry(1, 10, 8);
      const core = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ toneMapped: false }), n);
      const halo = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.3 * glowK + 0.06, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), n);
      const col = new THREE.Color();
      const base: { x: number; y: number; z: number; r: number; ph: number }[] = [];
      line.forEach(([x, z], i) => {
        const big = i < 3 || i % 9 === 0; // 시작점과 군데군데 큰 등
        const lk = opt.lanternK ?? 1;
        const r = (big ? 4.6 : 3) * lk;
        base.push({ x, y: opt.heightAt(x, z) + (big ? 6 : 4) * lk, z, r, ph: i * 0.7 });
        col.set(LANTERN_COLORS[i % LANTERN_COLORS.length]).multiplyScalar(opt.night ? 1.6 : 1.05);
        core.setColorAt(i, col);
        halo.setColorAt(i, col);
      });
      const m = new THREE.Matrix4();
      const set = (t: number) => {
        for (let i = 0; i < n; i++) {
          const b = base[i];
          const y = b.y + Math.sin(t * 1.3 + b.ph) * 0.6;
          m.makeScale(b.r, b.r * 1.2, b.r).setPosition(b.x, y, b.z);
          core.setMatrixAt(i, m);
          m.makeScale(b.r * 2.8, b.r * 2.8, b.r * 2.8).setPosition(b.x, y, b.z);
          halo.setMatrixAt(i, m);
        }
        core.instanceMatrix.needsUpdate = true;
        halo.instanceMatrix.needsUpdate = true;
      };
      set(0);
      core.frustumCulled = halo.frustumCulled = false;
      group.add(core, halo);
      ups.push(set);
    }
  }

  // ── 자리마다 빛
  for (const L of spec.lights) {
    if (!opt.inArea(L.x, L.z)) continue;
    const y0 = opt.heightAt(L.x, L.z);
    if (L.kind === "media") {
      // 미디어 쇼: 색이 돌아가는 바닥 빛 + 빛 기둥 셋
      const ring = new THREE.Mesh(
        new THREE.CircleGeometry(44, 40),
        new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.42 * glowK, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }),
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(L.x, y0 + 1.4, L.z);
      group.add(ring);
      const beams: THREE.Mesh[] = [];
      for (let k = 0; k < 5; k++) {
        const b = new THREE.Mesh(
          new THREE.CylinderGeometry(3, 8, 110, 10, 1, true),
          new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.3 * glowK + 0.06, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }),
        );
        const a = (k / 5) * Math.PI * 2;
        b.position.set(L.x + Math.cos(a) * 20, y0 + 55, L.z + Math.sin(a) * 20);
        group.add(b);
        beams.push(b);
      }
      const c = new THREE.Color();
      ups.push((t) => {
        c.setHSL((t * 0.08) % 1, 0.85, 0.6);
        (ring.material as THREE.MeshBasicMaterial).color.copy(c);
        beams.forEach((b, k) => {
          (b.material as THREE.MeshBasicMaterial).color.setHSL((t * 0.08 + k / 5) % 1, 0.9, 0.62);
          b.rotation.z = Math.sin(t * 0.7 + k * 2) * 0.22;
          b.rotation.x = Math.cos(t * 0.5 + k) * 0.15;
        });
        ring.scale.setScalar(1 + Math.sin(t * 1.6) * 0.06);
      });
    } else if (L.kind === "rink") {
      const ice = new THREE.Mesh(new THREE.CircleGeometry(1, 40), new THREE.MeshStandardMaterial({ color: "#d0ebff", roughness: 0.15, metalness: 0.2, emissive: "#a5d8ff", emissiveIntensity: opt.night ? 0.6 : 0.15 }));
      ice.scale.set(30, 18, 1);
      ice.rotation.x = -Math.PI / 2;
      ice.position.set(L.x, y0 + 0.9, L.z);
      const rim = new THREE.Mesh(new THREE.RingGeometry(0.94, 1, 48), new THREE.MeshBasicMaterial({ color: "#ffffff", side: THREE.DoubleSide }));
      rim.scale.set(30, 18, 1);
      rim.rotation.x = -Math.PI / 2;
      rim.position.set(L.x, y0 + 1, L.z);
      group.add(ice, rim);
    } else if (L.kind === "bell" || L.kind === "lantern") {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(14, 18, 40),
        new THREE.MeshBasicMaterial({ color: "#ffd43b", transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }),
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(L.x, y0 + 1.3, L.z);
      group.add(ring);
      ups.push((t) => {
        const p = (Math.sin(t * 2.2) + 1) / 2;
        ring.scale.setScalar(1 + p * 0.25);
        (ring.material as THREE.MeshBasicMaterial).opacity = (0.25 + p * 0.4) * (0.6 + 0.4 * glowK);
      });
    } else if (L.kind === "tree") {
      // 크리스마스트리: 원뿔 + 꼬마전구 + 별
      const tree = new THREE.Group();
      const cone = new THREE.Mesh(new THREE.ConeGeometry(8, 26, 12), new THREE.MeshStandardMaterial({ color: "#2b8a3e", roughness: 0.8, flatShading: true }));
      cone.position.y = 15;
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.6, 4, 8), new THREE.MeshStandardMaterial({ color: "#6f4e37" }));
      trunk.position.y = 2;
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(2.4), new THREE.MeshBasicMaterial({ color: "#ffe066", toneMapped: false }));
      star.position.y = 29.5;
      tree.add(cone, trunk, star);
      const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.7, 6, 5), new THREE.MeshBasicMaterial({ toneMapped: false }), 36);
      const m = new THREE.Matrix4(), c = new THREE.Color();
      for (let i = 0; i < 36; i++) {
        const h = 4 + (i / 36) * 22, r = 8 * (1 - (h - 2) / 26) + 0.4, a = i * 2.4;
        m.makeTranslation(Math.cos(a) * r, h, Math.sin(a) * r);
        bulbs.setMatrixAt(i, m);
        bulbs.setColorAt(i, c.set(LANTERN_COLORS[i % LANTERN_COLORS.length]).multiplyScalar(1.5));
      }
      tree.add(bulbs);
      tree.position.set(L.x, y0, L.z);
      group.add(tree);
      ups.push((t) => {
        star.rotation.y = t;
        (bulbs.material as THREE.MeshBasicMaterial).opacity = 1;
        bulbs.visible = Math.sin(t * 3) > -0.6;
      });
    }
  }
  if (!group.children.length) return null;
  return { group, update: (t: number) => ups.forEach((u) => u(t)) };
}
