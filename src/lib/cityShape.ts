/** 도시 개략 그림 (지역 고르기·작은 위치 지도·지역 고르기 연출에서 같이 씀) */
import type { CityId } from "@/lib/areas";
import { HAN_PTS, SEOUL_H, SEOUL_PTS, SEOUL_W, seoulPx } from "@/lib/seoulShape";

export interface CityShape {
  w: number;
  h: number;
  px: (lat: number, lon: number) => [number, number];
  land: string[]; // 땅 다각형들 (svg points)
  water: string; // 강(서울) 또는 해안선(부산) 선 (svg points)
}

// 부산: 남포·영도·광안리·해운대·기장 해안을 둥글게 줄인 모양 (개략도, 정확한 경계 아님)
const B_LAT0 = 35.03, B_LAT1 = 35.24, B_LON0 = 128.95, B_LON1 = 129.27;
const B_W = 440;
const B_H = Math.round((B_W * ((B_LAT1 - B_LAT0) * 110540)) / ((B_LON1 - B_LON0) * 91200));
const busanPx = (lat: number, lon: number): [number, number] => [((lon - B_LON0) / (B_LON1 - B_LON0)) * B_W, ((B_LAT1 - lat) / (B_LAT1 - B_LAT0)) * B_H];
// 서쪽(다대포)에서 동쪽(기장)으로 가는 해안선
const B_COAST: [number, number][] = [
  [35.045, 128.95], [35.048, 128.972], [35.06, 128.99], [35.064, 129.008], [35.073, 129.018], [35.086, 129.025], [35.095, 129.03],
  [35.1, 129.037], [35.11, 129.042], [35.12, 129.052], [35.114, 129.072], [35.106, 129.093], [35.1, 129.118], [35.124, 129.122],
  [35.14, 129.118], [35.153, 129.118], [35.158, 129.131], [35.152, 129.142], [35.149, 129.152], [35.158, 129.161], [35.16, 129.176],
  [35.164, 129.194], [35.178, 129.204], [35.19, 129.224], [35.21, 129.236], [35.24, 129.248],
];
const B_YEONGDO: [number, number][] = [
  [35.094, 129.035], [35.096, 129.05], [35.09, 129.07], [35.075, 129.09], [35.055, 129.095], [35.045, 129.08], [35.05, 129.06], [35.065, 129.045], [35.08, 129.034],
];
const pts = (px: CityShape["px"], l: [number, number][]) => l.map(([la, lo]) => px(la, lo).map((v) => v.toFixed(1)).join(",")).join(" ");

const SHAPES: Record<CityId, CityShape> = {
  seoul: { w: SEOUL_W, h: SEOUL_H, px: seoulPx, land: [SEOUL_PTS], water: HAN_PTS },
  busan: {
    w: B_W,
    h: B_H,
    px: busanPx,
    // 해안선 위쪽(북쪽)이 땅: 해안선 + 그림 위 모서리 두 개
    land: [pts(busanPx, [...B_COAST, [B_LAT1, B_LON1], [B_LAT1, B_LON0]]), pts(busanPx, B_YEONGDO)],
    water: pts(busanPx, B_COAST),
  },
};

export const cityShape = (c: CityId): CityShape => SHAPES[c];
