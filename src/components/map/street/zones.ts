/**
 * 거리마다 다른 성격: 바닥·가로수·가로등·건물 재질. 좌표(위도·경도)와 반경으로 정하고, 정한 곳이 아니면 기본값.
 * 근거: 삼청로·효자로 = 은행나무와 경복궁 돌담(서울시 내 손안에 서울 2019918), 세종대로 7~9차로(같은 곳 2000609),
 *       북촌 = 경사진 한옥 골목. 바닥 색 등 세부는 흔한 모습으로 정한 것(현장 실측 아님).
 */
import { toLocal } from "@/lib/areas";
import { G } from "./assets";

export interface StreetZone {
  id: string;
  side: number; // 큰길 보도 바닥
  road: number; // 이면도로 바닥 (폭 6~8)
  alley: number; // 골목 바닥 (폭 5)
  lot: number; // 그 밖의 빈 땅
  tree: "ginkgo" | "zelkova" | "pine" | "none";
  lamp: "lamp" | "lantern";
  poles: boolean; // 전봇대·전선
  hanok: number; // 작은 저층 건물이 한옥일 확률
  craft: boolean; // 전통 공방·찻집 거리
  busy: number; // 사람 많기 (1 보통)
}
const DEF: StreetZone = { id: "city", side: G.paver, road: G.asphalt, alley: G.concrete, lot: G.concrete, tree: "zelkova", lamp: "lamp", poles: true, hanok: 0, craft: false, busy: 1 };

const Z: { p: [number, number][]; r: number; z: Partial<StreetZone> & { id: string } }[] = [
  // 세종대로 (광화문 앞~청계광장)
  { p: [[37.5757, 126.9769], [37.5715, 126.9769], [37.567, 126.9774]], r: 75, z: { id: "sejong", side: G.slab, lot: G.slab, tree: "ginkgo", poles: false, busy: 1.4 } },
  // 효자로·삼청로·청와대로 (경복궁 돌담 둘레)
  { p: [[37.576, 126.9743], [37.5793, 126.9738], [37.5836, 126.9737]], r: 34, z: { id: "hyoja", tree: "ginkgo", lamp: "lantern", poles: false, busy: 0.8 } },
  { p: [[37.576, 126.9796], [37.5781, 126.9796], [37.5811, 126.9802], [37.5827, 126.9801], [37.5836, 126.9793], [37.5838, 126.9738]], r: 30, z: { id: "samcheong", tree: "ginkgo", lamp: "lantern", poles: false, busy: 0.9 } },
  // 인사동길
  { p: [[37.57549, 126.98301], [37.57399, 126.98511], [37.573, 126.98624], [37.57101, 126.98737]], r: 34, z: { id: "insadong", road: G.brick, alley: G.flag, lot: G.flag, side: G.flag, tree: "zelkova", lamp: "lantern", poles: false, craft: true, busy: 2.4 } },
  // 익선동
  { p: [[37.57327, 126.98975]], r: 85, z: { id: "ikseon", road: G.flag, alley: G.flag, lot: G.flag, tree: "none", lamp: "lantern", hanok: 0.9, craft: true, busy: 1.8 } },
  // 북촌 한옥 골목 (가회동 31·11·33번지, 계동, 원서동)
  { p: [[37.58304, 126.98307]], r: 140, z: { id: "bukchon", road: G.asphalt, alley: G.flag, lot: G.flag, tree: "none", lamp: "lantern", hanok: 0.94, busy: 1.2 } },
  { p: [[37.5822, 126.9862], [37.5808, 126.9867]], r: 105, z: { id: "bukchon", road: G.asphalt, alley: G.flag, lot: G.flag, tree: "none", lamp: "lantern", hanok: 0.82, busy: 1.0 } },
  { p: [[37.5798, 126.9837], [37.5786, 126.984]], r: 80, z: { id: "bukchon", alley: G.flag, lot: G.flag, tree: "none", lamp: "lantern", hanok: 0.5, craft: true, busy: 1.3 } },
  // 서촌 (체부동·통의동)
  { p: [[37.5785, 126.971]], r: 120, z: { id: "seochon", alley: G.flag, lot: G.concrete, tree: "none", hanok: 0.55, craft: true, busy: 1.2 } },
];

let memo: { key: string; seg: { ax: number; az: number; bx: number; bz: number; r: number; z: StreetZone }[] } | null = null;
export function zoneAt(x: number, z: number, o: [number, number]): StreetZone {
  const k = o.join();
  if (memo?.key !== k) {
    const seg: NonNullable<typeof memo>["seg"] = [];
    for (const q of Z) {
      const P = q.p.map(([la, lo]) => toLocal(la, lo, o));
      for (let i = 0; i < Math.max(1, P.length - 1); i++) {
        const a = P[i], b = P[Math.min(i + 1, P.length - 1)];
        seg.push({ ax: a[0], az: a[1], bx: b[0], bz: b[1], r: q.r, z: { ...DEF, ...q.z } });
      }
    }
    memo = { key: k, seg };
  }
  for (const s of memo.seg) {
    const dx = s.bx - s.ax, dz = s.bz - s.az, L2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / L2));
    if (Math.hypot(s.ax + dx * t - x, s.az + dz * t - z) < s.r) return s.z;
  }
  return DEF;
}
