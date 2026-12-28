/**
 * 실제 지형 지역에서 20m 높이 격자로는 안 나오는 자리(산비탈에 닦은 터)를 촘촘히 다시 깎음 — 지역 지도를 열 때 한 번
 */
import { CW_ORG, CW_TURN, CW_YARD, land } from "./cheongunLand";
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
