/**
 * 거리마다 다른 성격: 바닥·가로수·가로등·건물 재질. 좌표(위도·경도)와 반경으로 정하고, 정한 곳이 아니면 기본값.
 * 근거: 삼청로·효자로 = 은행나무와 경복궁 돌담(서울시 내 손안에 서울 2019918), 세종대로 7~9차로(같은 곳 2000609),
 *       북촌 = 경사진 한옥 골목. 바닥 색 등 세부는 흔한 모습으로 정한 것(현장 실측 아님).
 */
import { toLocal } from "@/lib/areas";
import { G } from "./assets";
import type { StreetField } from "./field";

/**
 * 건물 겉모습의 결 (facade.ts·roofs.ts에서 재질 비율을 정함)
 * villa 붉은 벽돌 빌라 / brick 벽돌 공장 / luxe 흰 벽·콘크리트·유리 매장 / glass 유리 고층 / pastel 색색의 달동네 / white 흰 벽 바닷가 마을
 * market 시장 / young 젊음의 거리 / old 오래된 도심 / china 붉은 차이나타운
 * village 강원 바닷가·들녘 마을 / jeju 제주 마을 (낮은 집, 비탈지붕) / choga 돌벽 초가
 */
export type Look = "village" | "jeju" | "choga" | "" | "villa" | "brick" | "luxe" | "glass" | "pastel" | "white" | "market" | "young" | "old" | "china";

export interface StreetZone {
  id: string;
  side: number; // 큰길 보도 바닥
  road: number; // 이면도로 바닥 (폭 6~8)
  alley: number; // 골목 바닥 (폭 5)
  lot: number; // 그 밖의 빈 땅
  tree: "ginkgo" | "zelkova" | "pine" | "palm" | "ever" | "none";
  lamp: "lamp" | "lantern";
  poles: boolean; // 전봇대·전선
  hanok: number; // 작은 저층 건물이 한옥일 확률
  craft: boolean; // 전통 공방·찻집 거리
  busy: number; // 사람 많기 (1 보통)
  look: Look;
  maxH: number; // 작은 건물(바닥 260㎡ 아래) 높이 한도 m (0 없음) — 지도 자료에 높이가 없는 집이 너무 높게 서지 않게
  nocar: boolean; // 사람만 다니는 거리
  // ── 강원·제주 (rural.ts)
  wild?: "field" | "citrus" | "meadow" | "wood"; // 지도에 안 적힌 들판의 모습
  fence?: 0; // 길가 담을 두르지 않음
  boats?: boolean; // 고깃배가 매인 항구
  haru?: boolean; // 돌하르방이 선 마을
  canola?: boolean; // 겨울에도 피는 유채밭
}
const DEF: StreetZone = { id: "city", side: G.paver, road: G.asphalt, alley: G.concrete, lot: G.concrete, tree: "zelkova", lamp: "lamp", poles: true, hanok: 0, craft: false, busy: 1, look: "", maxH: 0, nocar: false };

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

  // ───────── 서울 도심
  { p: [[37.56365, 126.9828], [37.56365, 126.9868]], r: 60, z: { id: "myeongdong", side: G.slab, road: G.slab, alley: G.paver, lot: G.slab, tree: "none", poles: false, busy: 3, look: "young", nocar: true } },
  { p: [[37.5633, 126.9852]], r: 215, z: { id: "myeongdong", side: G.slab, road: G.paver, alley: G.paver, lot: G.slab, tree: "none", poles: false, busy: 2.5, look: "young", nocar: true } },
  { p: [[37.5592, 126.9776]], r: 135, z: { id: "namdaemun", side: G.slab, road: G.paver, alley: G.concrete, lot: G.concrete, tree: "none", busy: 2.3, look: "market", nocar: true, maxH: 16 } },
  { p: [[37.5702, 126.978], [37.5703, 126.992], [37.5709, 127.01]], r: 30, z: { id: "jongno", side: G.slab, tree: "zelkova", poles: false, busy: 1.7 } },
  { p: [[37.5702, 126.9995]], r: 115, z: { id: "gwangjang", side: G.slab, road: G.paver, alley: G.concrete, tree: "none", busy: 2.4, look: "market", nocar: true, maxH: 14 } },
  { p: [[37.56915, 126.978], [37.5692, 126.995], [37.5695, 127.02]], r: 34, z: { id: "cheonggye", side: G.slab, lot: G.slab, tree: "zelkova", poles: false, busy: 1.5 } },
  { p: [[37.5664, 126.9915]], r: 170, z: { id: "euljiro", alley: G.concrete, tree: "none", busy: 1.4, look: "old", maxH: 15 } },
  { p: [[37.57262, 126.99334], [37.57403, 126.99243], [37.57526, 126.99157], [37.57598, 126.99142], [37.57705, 126.99183]], r: 26, z: { id: "sunra", road: G.flag, alley: G.flag, lot: G.flag, tree: "none", lamp: "lantern", poles: false, craft: true, busy: 1.3, maxH: 10 } },
  { p: [[37.5676, 127.0088]], r: 260, z: { id: "ddp", side: G.slab, lot: G.slab, tree: "zelkova", poles: false, busy: 1.8 } },
  { p: [[37.5727, 127.0163], [37.5662, 127.019]], r: 120, z: { id: "dongmyo", alley: G.concrete, tree: "none", busy: 1.9, look: "market", nocar: true, maxH: 13 } },
  { p: [[37.5793, 127.0072]], r: 150, z: { id: "ihwa", alley: G.concrete, lot: G.concrete, tree: "none", busy: 0.9, look: "white", maxH: 9 } },
  { p: [[37.5822, 127.002]], r: 230, z: { id: "daehak", side: G.brick, lot: G.brick, road: G.asphalt, tree: "zelkova", poles: false, busy: 1.8, look: "brick" } },
  // 홍대·연남·망원
  { p: [[37.5577, 126.925], [37.5607, 126.9233], [37.5645, 126.921], [37.5672, 126.918]], r: 26, z: { id: "yeontral", side: G.paver, lot: G.paver, tree: "ginkgo", poles: false, busy: 2, look: "young" } },
  { p: [[37.5563, 126.9237], [37.5535, 126.9223], [37.5508, 126.9213]], r: 120, z: { id: "hongdae", side: G.paver, road: G.paver, alley: G.paver, lot: G.paver, tree: "zelkova", poles: false, busy: 2.7, look: "young", nocar: true } },
  { p: [[37.5622, 126.9255]], r: 270, z: { id: "yeonnam", alley: G.concrete, tree: "none", busy: 1.5, look: "villa", maxH: 13 } },
  { p: [[37.549, 126.918]], r: 300, z: { id: "hapjeong", tree: "zelkova", busy: 1.4, look: "villa", maxH: 14 } },
  { p: [[37.5562, 126.906]], r: 85, z: { id: "mangwonmkt", road: G.paver, alley: G.paver, tree: "none", busy: 2.3, look: "market", nocar: true, maxH: 12 } },
  { p: [[37.5555, 126.9035]], r: 260, z: { id: "mangwon", tree: "none", busy: 1.3, look: "villa", maxH: 14 } },
  // 성수·서울숲
  { p: [[37.5427, 127.0545]], r: 330, z: { id: "seongsu", side: G.paver, lot: G.concrete, tree: "zelkova", busy: 2, look: "brick", maxH: 14 } },
  { p: [[37.5468, 127.0425]], r: 200, z: { id: "seoulforest", side: G.brick, alley: G.brick, tree: "zelkova", busy: 1.6, look: "villa", maxH: 13 } },
  // 여의도·용산·이태원·한남
  { p: [[37.5225, 126.9265], [37.5255, 126.9285]], r: 480, z: { id: "yeouido", side: G.slab, lot: G.slab, tree: "zelkova", poles: false, busy: 1.4, look: "glass" } },
  { p: [[37.5345, 126.9865], [37.5346, 126.9945], [37.5385, 127.001]], r: 38, z: { id: "itaewon", side: G.slab, tree: "zelkova", poles: false, busy: 2, look: "young" } },
  { p: [[37.5351, 126.9945]], r: 120, z: { id: "itaewon", road: G.paver, alley: G.paver, tree: "none", busy: 2.2, look: "young", nocar: true, maxH: 15 } },
  { p: [[37.5365, 127.001], [37.5385, 127.0015]], r: 180, z: { id: "hannam", side: G.slab, alley: G.concrete, tree: "none", busy: 1.4, look: "luxe", maxH: 15 } },
  { p: [[37.5395, 126.992], [37.5432, 126.9945]], r: 80, z: { id: "gyeongridan", tree: "none", busy: 1.3, look: "villa", maxH: 13 } },
  { p: [[37.542, 126.9868], [37.5465, 126.985]], r: 190, z: { id: "haebangchon", tree: "none", busy: 1.1, look: "villa", maxH: 12 } },
  { p: [[37.531, 126.9715]], r: 190, z: { id: "yongridan", tree: "none", busy: 1.5, look: "old", maxH: 13 } },
  { p: [[37.5239, 126.9803]], r: 330, z: { id: "museum", side: G.slab, lot: G.slab, tree: "pine", poles: false, busy: 1.3 } },
  // 강남
  { p: [[37.5178, 127.0232], [37.5237, 127.0226]], r: 32, z: { id: "garosu", side: G.slab, road: G.asphalt, tree: "ginkgo", poles: false, busy: 2.1, look: "luxe" } },
  { p: [[37.5205, 127.023]], r: 230, z: { id: "serosu", tree: "none", busy: 1.6, look: "luxe", maxH: 15 } },
  { p: [[37.5273, 127.0385], [37.5262, 127.045], [37.5245, 127.051]], r: 60, z: { id: "cheongdam", side: G.slab, lot: G.slab, tree: "zelkova", poles: false, busy: 1.3, look: "luxe" } },
  { p: [[37.5268, 127.0385], [37.5245, 127.0353]], r: 200, z: { id: "apgujeong", side: G.slab, tree: "none", busy: 1.6, look: "luxe", maxH: 17 } },
  { p: [[37.5045, 127.0475], [37.5088, 127.063]], r: 85, z: { id: "teheran", side: G.slab, lot: G.slab, tree: "zelkova", poles: false, busy: 1.6, look: "glass" } },
  { p: [[37.512, 127.059]], r: 330, z: { id: "coex", side: G.slab, lot: G.slab, tree: "zelkova", poles: false, busy: 1.7, look: "glass" } },
  { p: [[37.479, 127.0118]], r: 260, z: { id: "sac", side: G.slab, lot: G.slab, tree: "zelkova", poles: false, busy: 1.1 } },
  // 잠실·올림픽공원
  { p: [[37.5125, 127.1]], r: 300, z: { id: "lotte", side: G.slab, lot: G.slab, tree: "zelkova", poles: false, busy: 2, look: "glass" } },
  { p: [[37.5095, 127.1085]], r: 210, z: { id: "songridan", tree: "none", busy: 1.6, look: "villa", maxH: 14 } },
  { p: [[37.5148, 127.1118]], r: 190, z: { id: "bangi", tree: "none", busy: 1.6, look: "young", maxH: 17 } },
  // 은평한옥마을
  { p: [[37.641, 126.939]], r: 210, z: { id: "bukchon", road: G.asphalt, alley: G.flag, lot: G.flag, tree: "none", lamp: "lantern", poles: false, hanok: 0.95, busy: 0.8, maxH: 8 } },

  // ───────── 부산
  { p: [[35.1636, 129.1588], [35.159, 129.1602]], r: 34, z: { id: "gunam", side: G.slab, road: G.slab, alley: G.paver, lot: G.slab, tree: "none", poles: false, busy: 2.6, look: "young", nocar: true } },
  { p: [[35.1617, 129.1609]], r: 75, z: { id: "haeundaemkt", road: G.paver, alley: G.paver, tree: "none", poles: false, busy: 2.4, look: "market", nocar: true, maxH: 14 } },
  { p: [[35.1583, 129.153], [35.1586, 129.1605], [35.1602, 129.1665]], r: 60, z: { id: "haeundae", side: G.slab, lot: G.slab, tree: "pine", poles: false, busy: 2.2 } },
  { p: [[35.166, 129.1585]], r: 170, z: { id: "haeridan", tree: "none", busy: 1.4, look: "villa", maxH: 11 } },
  { p: [[35.1562, 129.1445]], r: 480, z: { id: "marine", side: G.slab, lot: G.slab, tree: "zelkova", poles: false, busy: 1.1, look: "glass" } },
  { p: [[35.1607, 129.1692]], r: 170, z: { id: "lct", side: G.slab, lot: G.slab, tree: "none", poles: false, busy: 1.3, look: "glass" } },
  { p: [[35.158, 129.173], [35.1602, 129.181], [35.1655, 129.187]], r: 120, z: { id: "dalmaji", side: G.paver, tree: "zelkova", poles: false, busy: 1, look: "luxe", maxH: 17 } },
  { p: [[35.1608, 129.1908]], r: 200, z: { id: "cheongsapo", alley: G.concrete, tree: "none", busy: 1, look: "white", maxH: 9 } },
  { p: [[35.1786, 129.1998]], r: 260, z: { id: "songjeong", side: G.paver, lot: G.paver, tree: "pine", poles: false, busy: 1.4, look: "luxe" } },
  { p: [[35.1935, 129.216]], r: 420, z: { id: "osiria", side: G.slab, lot: G.slab, tree: "zelkova", poles: false, busy: 1.2, look: "glass" } },
  { p: [[35.1475, 129.1145], [35.153, 129.1178], [35.1545, 129.123]], r: 75, z: { id: "gwangan", side: G.slab, lot: G.slab, tree: "none", poles: false, busy: 2.2, look: "luxe" } },
  { p: [[35.155, 129.1165]], r: 330, z: { id: "gwanganin", tree: "none", busy: 1.3, look: "villa", maxH: 14 } },
  { p: [[35.1705, 129.1305]], r: 560, z: { id: "centum", side: G.slab, lot: G.slab, tree: "zelkova", poles: false, busy: 1.3, look: "glass" } },
  { p: [[35.1553, 129.0595]], r: 230, z: { id: "seomyeon", side: G.slab, road: G.paver, alley: G.paver, tree: "none", poles: false, busy: 2.5, look: "young", nocar: true } },
  { p: [[35.1557, 129.0642]], r: 200, z: { id: "jeonpo", side: G.paver, alley: G.concrete, tree: "none", busy: 1.7, look: "old", maxH: 11 } },
  { p: [[35.1145, 129.0388]], r: 130, z: { id: "chinatown", road: G.paver, alley: G.paver, tree: "none", busy: 1.6, look: "china", maxH: 13 } },
  { p: [[35.1175, 129.035]], r: 210, z: { id: "ibagu", tree: "none", busy: 0.9, look: "pastel", maxH: 9 } },
  { p: [[35.0986, 129.0345], [35.099, 129.03], [35.0985, 129.0268]], r: 42, z: { id: "gwangbok", side: G.slab, road: G.slab, alley: G.paver, lot: G.slab, tree: "none", poles: false, busy: 2.6, look: "young", nocar: true } },
  { p: [[35.1015, 129.0283], [35.102, 129.0258]], r: 130, z: { id: "gukje", road: G.paver, alley: G.concrete, tree: "none", busy: 2.4, look: "market", nocar: true, maxH: 13 } },
  { p: [[35.0968, 129.0285], [35.0968, 129.032]], r: 95, z: { id: "jagalchi", road: G.concrete, alley: G.concrete, lot: G.concrete, tree: "none", busy: 2.2, look: "market", maxH: 15 } },
  { p: [[35.1037, 129.0265]], r: 90, z: { id: "bosu", alley: G.flag, tree: "none", busy: 1.3, look: "old", nocar: true, maxH: 11 } },
  { p: [[35.0972, 129.0105]], r: 360, z: { id: "gamcheon", alley: G.concrete, lot: G.concrete, tree: "none", busy: 1.2, look: "pastel", maxH: 7.5 } },
  { p: [[35.0995, 129.0135], [35.0925, 129.0145]], r: 260, z: { id: "ami", alley: G.concrete, tree: "none", busy: 0.6, look: "pastel", maxH: 9 } },
  { p: [[35.0755, 129.0172]], r: 260, z: { id: "songdo", side: G.slab, lot: G.slab, tree: "pine", poles: false, busy: 1.6 } },
  { p: [[35.0785, 129.0445]], r: 260, z: { id: "huinnyeoul", alley: G.concrete, lot: G.concrete, tree: "none", busy: 1.3, look: "white", maxH: 7.5 } },
  { p: [[35.2205, 129.0862]], r: 260, z: { id: "oncheon", side: G.paver, tree: "zelkova", busy: 1.5, look: "young", maxH: 20 } },
];

/** 강원 동해안·제주의 거리와 마을. 나머지 들판·마을은 AREA(지역마다의 바탕) */
const coast: [number, number, number, Partial<StreetZone> & { id: string }][] = [
  // 속초
  [38.2039, 128.5905, 120, { id: "sokchomkt", road: G.paver, alley: G.paver, tree: "none", busy: 2.3, look: "market", nocar: true, maxH: 13, fence: 0 }],
  [38.2055, 128.5915, 380, { id: "sokchotown", side: G.paver, tree: "none", busy: 1.4, look: "old", maxH: 14, fence: 0 }],
  [38.2007, 128.5949, 210, { id: "abai", alley: G.concrete, lot: G.concrete, tree: "none", busy: 1.4, look: "village", maxH: 7.5, boats: true }],
  [38.2112, 128.5993, 260, { id: "dongmyeong", lot: G.concrete, tree: "none", busy: 1.4, look: "market", maxH: 11, boats: true, fence: 0 }],
  [38.1749, 128.6068, 260, { id: "daepo", side: G.slab, lot: G.slab, tree: "none", busy: 1.7, look: "market", maxH: 14, boats: true, fence: 0 }],
  [38.1903, 128.602, 380, { id: "sokchobeach", side: G.paver, lot: G.paver, tree: "pine", poles: false, busy: 1.8, look: "luxe", fence: 0 }],
  [38.2736, 128.5577, 230, { id: "ayajin", tree: "none", busy: 1, look: "white", maxH: 9, boats: true }],
  [38.2606, 128.5607, 150, { id: "cheonjin", tree: "none", busy: 0.8, look: "village", maxH: 9, boats: true }],
  // 왕곡마을 (북방식 기와집과 초가)
  [38.3405, 128.4996, 260, { id: "wanggok", road: G.masato, alley: G.masato, lot: G.masato, side: G.masato, tree: "none", poles: false, busy: 0.8, hanok: 0.62, look: "choga", maxH: 5, nocar: true }],
  // 설악동·오색
  [38.1702, 128.4925, 420, { id: "seorak", side: G.slab, lot: G.slab, tree: "pine", poles: false, busy: 1.7, wild: "wood", fence: 0 }],
  // 양양·강릉
  [38.0163, 128.7215, 420, { id: "surf", lot: G.concrete, tree: "pine", busy: 1.3, look: "young", maxH: 10, fence: 0 }],
  [37.9706, 128.7615, 260, { id: "ingu", lot: G.concrete, tree: "none", busy: 1.4, look: "white", maxH: 10, boats: true }],
  [37.8905, 128.8285, 300, { id: "jumunjin", lot: G.concrete, tree: "none", busy: 1.9, look: "market", maxH: 12, boats: true, fence: 0 }],
  [37.7723, 128.9478, 210, { id: "anmok", side: G.slab, lot: G.slab, tree: "none", poles: false, busy: 2.1, look: "luxe", maxH: 15, boats: true, fence: 0 }],
  [37.7905, 128.9195, 420, { id: "chodang", tree: "pine", busy: 1.2, look: "village", maxH: 9 }],
  [37.8045, 128.9085, 330, { id: "gyeongpo", side: G.slab, lot: G.slab, tree: "pine", poles: false, busy: 1.8, look: "luxe", fence: 0 }],
  [37.754, 128.8985, 130, { id: "gangneungmkt", road: G.paver, alley: G.paver, tree: "none", busy: 2.3, look: "market", nocar: true, maxH: 13, fence: 0 }],
  [37.7562, 128.8965, 130, { id: "wolhwa", side: G.paver, road: G.paver, lot: G.paver, tree: "zelkova", poles: false, busy: 1.8, look: "young", maxH: 14, fence: 0 }],
  [37.7545, 128.896, 900, { id: "gangneung", tree: "zelkova", busy: 1.1, look: "old", maxH: 13, fence: 0 }],
  [37.6912, 129.0335, 260, { id: "jeongdongjin", side: G.paver, lot: G.concrete, tree: "pine", busy: 1.6, look: "market", maxH: 13, fence: 0 }],
  // 제주시
  [33.5119, 126.5277, 130, { id: "dongmun", road: G.paver, alley: G.paver, tree: "none", busy: 2.5, look: "market", nocar: true, maxH: 13, fence: 0 }],
  [33.514, 126.5258, 150, { id: "chilseong", side: G.slab, road: G.slab, alley: G.paver, tree: "none", poles: false, busy: 2, look: "young", nocar: true, maxH: 17, fence: 0 }],
  [33.5133, 126.5215, 130, { id: "gwandeok", side: G.flag, lot: G.flag, tree: "ever", poles: false, busy: 1.5, look: "old", haru: true, fence: 0 }],
  [33.518, 126.5245, 260, { id: "tapdong", side: G.slab, lot: G.slab, tree: "palm", poles: false, busy: 1.5, look: "luxe", fence: 0 }],
  [33.5188, 126.532, 330, { id: "jejuport", lot: G.concrete, tree: "none", busy: 0.9, look: "old", boats: true, fence: 0 }],
  [33.5155, 126.5121, 260, { id: "yongduam", side: G.paver, lot: G.concrete, tree: "palm", busy: 1.6, look: "luxe", maxH: 13, fence: 0 }],
  [33.51, 126.526, 1100, { id: "wondosim", tree: "ever", busy: 1.1, look: "old", maxH: 13, fence: 0 }],
  [33.5058, 126.4655, 260, { id: "dodu", tree: "none", busy: 1.1, look: "jeju", maxH: 10, boats: true }],
  [33.4974, 126.4531, 260, { id: "ihobeach", side: G.paver, lot: G.paver, tree: "palm", poles: false, busy: 1.4, fence: 0 }],
  // 서쪽
  [33.461, 126.3103, 240, { id: "handam", side: G.paver, lot: G.concrete, tree: "none", poles: false, busy: 1.9, look: "luxe", maxH: 10 }],
  [33.3937, 126.2394, 330, { id: "hyeopjae", side: G.paver, lot: G.concrete, tree: "palm", busy: 1.6, look: "jeju", maxH: 9 }],
  [33.4175, 126.2625, 330, { id: "hallim", lot: G.concrete, tree: "none", busy: 1.1, look: "old", maxH: 12, boats: true, fence: 0 }],
  [33.3395, 126.2671, 420, { id: "jeojiart", side: G.flag, lot: G.masato, tree: "ever", poles: false, busy: 0.8, look: "luxe", maxH: 8, wild: "wood", haru: true }],
  [33.3061, 126.2892, 260, { id: "osulloc", side: G.paver, lot: G.paver, tree: "ever", poles: false, busy: 1.8, look: "luxe", maxH: 9, fence: 0 }],
  [33.2405, 126.3135, 520, { id: "sanbang", lot: G.concrete, tree: "none", busy: 1.3, look: "jeju", maxH: 8, canola: true, wild: "field" }],
  [33.2273, 126.3015, 260, { id: "sagye", tree: "none", busy: 1, look: "jeju", maxH: 8, boats: true }],
  [33.2, 126.29, 700, { id: "songak", tree: "none", busy: 0.8, look: "jeju", maxH: 8, wild: "meadow" }],
  // 남쪽
  [33.2487, 126.4125, 750, { id: "jungmun", side: G.slab, lot: G.slab, tree: "palm", poles: false, busy: 1.3, look: "luxe", wild: "wood", fence: 0 }],
  [33.2455, 126.5645, 80, { id: "leejungseop", side: G.flag, road: G.flag, alley: G.flag, tree: "ever", poles: false, busy: 2, look: "white", craft: true, nocar: true, maxH: 10, fence: 0 }],
  [33.2501, 126.5632, 110, { id: "olle", road: G.paver, alley: G.paver, tree: "none", busy: 2.4, look: "market", nocar: true, maxH: 12, fence: 0 }],
  [33.2385, 126.5655, 260, { id: "seogwiport", lot: G.concrete, tree: "none", busy: 1.1, look: "old", maxH: 12, boats: true, fence: 0 }],
  [33.249, 126.564, 850, { id: "seogwipo", tree: "palm", busy: 1.2, look: "old", maxH: 13, fence: 0 }],
  [33.253, 126.6227, 200, { id: "soesokkak", lot: G.concrete, tree: "none", busy: 1.5, look: "jeju", maxH: 9 }],
  [33.2383, 126.6078, 260, { id: "bomok", tree: "none", busy: 0.9, look: "jeju", maxH: 8, boats: true, wild: "citrus" }],
  // 동쪽
  [33.3867, 126.8012, 330, { id: "seongeup", road: G.masato, alley: G.masato, lot: G.masato, side: G.masato, tree: "none", poles: false, busy: 1.1, look: "choga", maxH: 4.4, haru: true, nocar: true }],
  [33.3245, 126.8335, 330, { id: "pyoseon", tree: "palm", busy: 1.1, look: "jeju", maxH: 11 }],
  [33.4236, 126.9297, 720, { id: "seopji", lot: G.masato, tree: "none", poles: false, busy: 1.4, look: "luxe", wild: "meadow", canola: true, fence: 0 }],
  [33.4595, 126.9395, 420, { id: "ilchul", side: G.paver, lot: G.concrete, tree: "none", busy: 1.7, look: "luxe", maxH: 12, wild: "meadow", canola: true, haru: true, fence: 0 }],
  [33.4725, 126.9315, 330, { id: "seongsanport", lot: G.concrete, tree: "palm", busy: 1, look: "old", maxH: 12, boats: true, fence: 0 }],
  [33.4973, 126.9655, 330, { id: "udobong", tree: "none", poles: false, busy: 1.1, look: "jeju", maxH: 8, wild: "meadow" }],
  [33.4925, 126.9515, 230, { id: "udoport", tree: "none", busy: 1.4, look: "jeju", maxH: 9, boats: true }],
  [33.5563, 126.7955, 420, { id: "woljeong", side: G.paver, lot: G.concrete, tree: "none", busy: 1.9, look: "white", maxH: 8 }],
  [33.5253, 126.861, 260, { id: "sehwa", side: G.paver, tree: "none", busy: 1.2, look: "white", maxH: 9, boats: true }],
  [33.5428, 126.6695, 330, { id: "hamdeok", side: G.slab, lot: G.slab, tree: "palm", poles: false, busy: 1.8, look: "luxe", maxH: 16, fence: 0 }],
];
for (const [la, lo, r, z] of coast) Z.push({ p: [[la, lo]], r, z });
/** 지역마다의 바탕 (위에 적은 거리 밖) */
const AREA: Record<string, Partial<StreetZone>> = {
  ulsanbawi: { wild: "wood", tree: "pine", fence: 0 }, seorak: { wild: "wood", tree: "pine", fence: 0 }, gongryong: { wild: "wood", fence: 0 }, osaek: { wild: "wood", tree: "pine", fence: 0 },
  hwajinpo: { tree: "pine" }, naksan: { tree: "pine", busy: 1.1 }, gyeongpo: { tree: "pine" }, anmok: { tree: "pine" }, hajodae: { tree: "pine" }, jukdo: { tree: "pine" },
  hallasan: { wild: "wood", fence: 0 }, jeolmul: { wild: "wood" }, bijarim: { wild: "wood" }, bangju: { wild: "wood" }, songaksan: { wild: "field" }, udo: { wild: "field" }, sinchang: { wild: "field" }, suwolbong: { wild: "field" }, sehwa: { wild: "field" }, woljeong: { wild: "field" },
  namwon: { wild: "citrus" }, soesokkak: { wild: "citrus" }, seogwipo: { wild: "citrus" }, jungmun: { wild: "citrus", tree: "palm" }, hyeopjae: { tree: "palm" }, iho: { tree: "palm" }, pyoseon: { tree: "palm" }, hamdeok: { tree: "palm" },
};

type Seg = { ax: number; az: number; bx: number; bz: number; r: number; z: StreetZone };
let memo: { key: string; seg: Seg[]; use: StreetZone[] } | null = null;
export function zoneAt(x: number, z: number, f: StreetField): StreetZone {
  const o = f.origin, k = o.join();
  if (memo?.key !== k + f.opt.city) {
    const seg: Seg[] = [];
    const far = Math.hypot(f.hw, f.hd);
    for (const q of Z) {
      const P = q.p.map(([la, lo]) => toLocal(la, lo, o));
      for (let i = 0; i < Math.max(1, P.length - 1); i++) {
        const a = P[i], b = P[Math.min(i + 1, P.length - 1)];
        if (Math.min(Math.hypot(...a), Math.hypot(...b)) > far + q.r + 200) continue; // 다른 지역 거리
        seg.push({ ax: a[0], az: a[1], bx: b[0], bz: b[1], r: q.r, z: { ...DEF, ...q.z } });
      }
    }
    // 정한 거리가 아니면 토지 용도로: 모름·주거·상업·공업·학교
    const D = (z: Partial<StreetZone>): StreetZone => ({ ...DEF, ...z });
    const city = [D({}), D({ id: "home", busy: 0.6, look: "villa" }), D({ id: "shops", side: G.slab, lot: G.slab, busy: 1.5 }), D({ id: "works", busy: 0.5, look: "old" }), D({ id: "school", busy: 0.8, poles: false })];
    const c = f.opt.city;
    if (c === "gangwon" || c === "jeju") {
      const B: Partial<StreetZone> = { look: c === "jeju" ? "jeju" : "village", busy: 0.7, maxH: 9, tree: "none", ...AREA[f.opt.area ?? ""] };
      city.splice(0, 5, D({ id: "village", ...B }), D({ id: "home", ...B }), D({ id: "shops", ...B, look: "old", maxH: 13, busy: 1.1 }), D({ id: "works", ...B, look: "old", fence: 0 }), D({ id: "school", ...B, poles: false, fence: 0 }));
    }
    memo = { key: k + c, seg, use: f.opt.plain ? city.map(() => DEF) : city };
  }
  for (const s of memo.seg) {
    const dx = s.bx - s.ax, dz = s.bz - s.az, L2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / L2));
    if (Math.hypot(s.ax + dx * t - x, s.az + dz * t - z) < s.r) return s.z;
  }
  return memo.use[f.use(x, z)] ?? memo.use[0];
}
