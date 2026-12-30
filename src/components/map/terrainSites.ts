/**
 * 실제 지형 지역에서 20m 높이 격자로는 안 나오는 자리(산비탈에 닦은 터)를 촘촘히 다시 깎음 — 지역 지도를 열 때 한 번
 */
import * as THREE from "three";
import { CW_ORG, CW_TURN, CW_YARD, land } from "./cheongunLand";
import { COMFORT_AT, COMFORT_TURN, comfortLand } from "./comfortLand";
import { refineDem, type Dem } from "./terrain";

type Local = (lat: number, lon: number) => [number, number];

export function shapeSites(id: string, d: Dem, local: Local) {
  if (id === "inwangsan") {
    // 청운문학도서관: 한옥 마당(해발 115.8m)과 한 층 낮은 앞마당
    const [ox, oz] = local(...CW_ORG), a = (-CW_TURN * Math.PI) / 180, C = Math.cos(a), S = Math.sin(a);
    refineDem(d, ox - 34, oz - 40, ox + 46, oz + 38, 1.1, (x, z, y) => {
      const p = x - ox, q = z - oz, u = p * C - q * S, v = p * S + q * C, e = y - 0.55 - CW_YARD;
      // 둘레 9m 는 원래 땅으로 이음
      const w = Math.min(1, Math.max(0, Math.min(p + 34, 46 - p, q + 40, 38 - q) / 9));
      return y + (land(u, v, e) + CW_YARD + 0.55 - y) * w;
    });
  }
}

/** 둥근 언덕(남산)뿐인 지역에서, 단면도로 아는 집터만 언덕을 깎고 돋움 */
export interface HillSite {
  /** 언덕 높이 y 를 터에 맞춰 고침 */
  h: (x: number, z: number, y: number) => number;
  /** 깎은 땅의 겉면 (지도 좌표, 정점색 알파로 가장자리를 둘레 땅에 스미게) */
  skin: () => THREE.BufferGeometry;
}

export function hillSite(id: string, natural: (x: number, z: number) => number, local: Local): HillSite | null {
  if (id !== "myeongdong") return null;
  // 콤포트 서울: 두텁바위로(0)에서 소월로(15m)까지의 옹벽과 비탈
  const [ox, oz] = local(...COMFORT_AT), a = (-COMFORT_TURN * Math.PI) / 180, C = Math.cos(a), S = Math.sin(a);
  const U0 = -24, U1 = 52, V0 = -24, V1 = 38, EDGE = 11;
  const xz = (u: number, v: number): [number, number] => [ox + u * C + v * S, oz - u * S + v * C];
  const base = natural(...xz(-3.5, 7));
  const soft = (d: number) => {
    const t = Math.min(1, Math.max(0, d));
    return t * t * (3 - 2 * t);
  };
  const inset = (u: number, v: number) => Math.min(u - U0, U1 - u, v - V0, V1 - v);
  const h = (x: number, z: number, y: number) => {
    const u = (x - ox) * C - (z - oz) * S, v = (x - ox) * S + (z - oz) * C, q = inset(u, v);
    return q <= 0 ? y : y + (base + comfortLand(u, v, true) - y) * soft(q / EDGE);
  };
  const skin = () => {
    // 담·옹벽 자리에는 격자 선을 촘촘히
    const lines = (c0: number, c1: number, step: number, more: number[]) => {
      const L = [...more];
      for (let i = 0, n = Math.round((c1 - c0) / step); i <= n; i++) {
        const c = c0 + ((c1 - c0) * i) / n;
        if (!more.some((m) => Math.abs(m - c) < step * 0.3)) L.push(c);
      }
      return L.sort((p, q) => p - q);
    };
    const US = lines(U0, U1, 1.4, [-7.6, -1.8, -1.6, 1.3, 2.9, 20.7, 27.1, 27.3]), VS = lines(V0, V1, 1.4, [-1.15, -1.0, 15.25, 15.4]);
    const pos: number[] = [], col: number[] = [], idx: number[] = [], n = VS.length;
    US.forEach((u, i) => VS.forEach((v, j) => {
      const [x, z] = xz(u, v);
      pos.push(x, h(x, z, natural(x, z)) + 0.05, z);
      col.push(0.84, 0.84, 0.85, soft(inset(u, v) / 9)); // 둘레 평지는 언덕 그늘이라 조금 어두움
      if (i && j) idx.push((i - 1) * n + j - 1, (i - 1) * n + j, i * n + j, (i - 1) * n + j - 1, i * n + j, i * n + j - 1);
    }));
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 4));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  };
  return { h, skin };
}
