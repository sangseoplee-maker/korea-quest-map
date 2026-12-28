// '가는 방법' 안내의 숫자: 요금(원)·걸리는 시간(분)·첫차와 막차·승차장. 네 언어 글이 모두 여기 값을 씀
// 확인한 날 2026-12-28. 고칠 때는 CHECKED도 같이 바꿀 것
// - 공항철도: airportrailroad.com 운임·시각표 (직통은 할인 운임, 역별 시간은 airport.kr 열차 안내)
// - 공항버스: airportlimousine.co.kr(6001~6016·N6000·N6002) · klimousine.com(6701~6705A·N6701·N6703), 걸리는 시간은 airport.kr 심야버스 안내
// - 택시: news.seoul.go.kr/traffic/archives/1659 구간요금(2026-10-14 고침), 승차장은 airport.kr
// - 공항에서 지방으로 가는 버스: airport.kr 버스 검색
// - KTX·고속버스: 예매 조회 값 (KTX는 2026-09 통합 뒤, 고속버스는 2026-10-01 인상 뒤). 정차역과 등급에 따라 달라 범위로 적음
// - 배: seaferry.co.kr 주간 시각표
export const CHECKED = "2026-12-28";

export type GoId = "airport" | "busan" | "east" | "jeju";
export const GO_IDS: GoId[] = ["airport", "busan", "east", "jeju"];
export const isGo = (x: string): x is GoId => (GO_IDS as string[]).includes(x);
/** 머리 사진과 색으로 쓰는 장소 (places.ts id) · 지도 열기가 갈 지역도 여기서 */
export const GO_PLACE: Record<GoId, string> = { airport: "gyeonghoeru", busan: "gwangan-bridge", east: "anmok-coffee", jeju: "iho-horse-lighthouse" };

export type Term = "t1" | "t2";
export const TERMS: Term[] = ["t1", "t2"];

/** 공항철도 */
export const RAIL = {
  express: { fare: 13000, child: 9500, n: 28, t1: { min: 43, first: "05:24", last: "22:48" }, t2: { min: 51, first: "05:16", last: "22:40" } },
  local: {
    t1: { first: "05:14", last: "23:38", dmc: "23:56" },
    t2: { first: "05:08", last: "23:32", dmc: "23:50" },
    /** 역까지 [분, 교통카드 어른 요금] */
    to: {
      gimpo: { t1: [38, 4350], t2: [44, 4950] },
      hongdae: { t1: [52, 4650], t2: [58, 5250] },
      gongdeok: { t1: [56, 4650], t2: [62, 5250] },
      seoul: { t1: [59, 4750], t2: [66, 5350] },
    } as Record<"gimpo" | "hongdae" | "gongdeok" | "seoul", Record<Term, [number, number]>>,
  },
  /** 서울역 → 김포공항 */
  seoulGimpo: [22, 1750] as [number, number],
};
export type Hub = keyof typeof RAIL.local.to;

/** 공항버스: 승차장·첫차·막차. k = K공항리무진(18,000원), 나머지는 공항리무진(17,000원) */
export interface Bus {
  no: string;
  k?: boolean;
  night?: boolean;
  t1: [string, string, string];
  t2: [string, string, string];
}
export const BUS: Bus[] = [
  { no: "6001", t1: ["5B", "05:29", "23:09"], t2: ["29", "05:39", "22:49"] },
  { no: "6002", t1: ["6A", "05:34", "23:29"], t2: ["30", "05:14", "23:09"] },
  { no: "6005", t1: ["5B", "07:29", "22:54"], t2: ["28", "07:09", "22:34"] },
  { no: "6007", t1: ["6B", "06:59", "22:54"], t2: ["27", "06:39", "22:34"] },
  { no: "6010", t1: ["5B", "06:09", "23:09"], t2: ["32", "05:49", "22:49"] },
  { no: "6011", t1: ["5B", "05:44", "23:14"], t2: ["31", "05:24", "22:54"] },
  { no: "6012", t1: ["6A", "07:14", "22:59"], t2: ["30", "06:54", "22:39"] },
  { no: "6015", t1: ["5B", "05:39", "23:19"], t2: ["28", "05:19", "22:59"] },
  { no: "6016", t1: ["6B", "06:49", "23:09"], t2: ["27", "06:29", "22:49"] },
  { no: "6701", k: true, t1: ["3B, 4A", "05:35", "22:25"], t2: ["18, 19", "05:15", "22:05"] },
  { no: "6702", k: true, t1: ["3B, 4A", "06:05", "23:05"], t2: ["18, 19", "05:45", "22:45"] },
  { no: "6703", k: true, t1: ["3B, 4A", "06:15", "22:55"], t2: ["18, 19", "05:55", "22:35"] },
  { no: "6705A", k: true, t1: ["3B, 4A", "05:20", "23:15"], t2: ["18, 19", "05:00", "22:55"] },
  { no: "N6000", night: true, t1: ["6A", "00:10", "04:20"], t2: ["28", "23:50", "04:00"] },
  { no: "N6002", night: true, t1: ["6A", "00:00", "04:40"], t2: ["30", "23:40", "04:20"] },
  { no: "N6701", k: true, night: true, t1: ["3B", "23:50", "04:40"], t2: ["18", "23:30", "04:20"] },
  { no: "N6703", k: true, night: true, t1: ["3B", "23:40", "04:50"], t2: ["19", "23:20", "04:30"] },
];
export const busOf = (no: string) => BUS.find((b) => b.no === no)!;
export const BUS_FARE = { al: 17000, k: 18000, child: 12000, nightChild: 10000 };
/** 밤에 막히지 않을 때 [가장 가까운 곳, 가장 먼 곳] 분. 제2터미널은 제1터미널을 들르느라 20분 더 */
export const BUS_MIN: Record<Term, [number, number]> = { t1: [45, 90], t2: [65, 110] };

/** 동네 → 갈아타는 철도역과 버스 */
export type Hood = "seoul" | "myeongdong" | "hongdae" | "jongno" | "bukchon" | "dongdaemun" | "itaewon" | "seongsu" | "yeouido" | "gangnam" | "jamsil" | "goto";
export const HOODS: { id: Hood; hub: Hub; bus: string[]; night?: string[] }[] = [
  { id: "seoul", hub: "seoul", bus: ["6001"], night: ["N6701"] },
  { id: "myeongdong", hub: "seoul", bus: ["6015", "6001", "6701"], night: ["N6701"] },
  { id: "hongdae", hub: "hongdae", bus: ["6002"], night: ["N6002"] },
  { id: "jongno", hub: "seoul", bus: ["6002", "6701"], night: ["N6002"] },
  { id: "bukchon", hub: "seoul", bus: ["6011"] },
  { id: "dongdaemun", hub: "seoul", bus: ["6002", "6702"], night: ["N6701", "N6002"] },
  { id: "itaewon", hub: "gongdeok", bus: ["6010"] },
  { id: "seongsu", hub: "hongdae", bus: ["6010"] },
  { id: "yeouido", hub: "gimpo", bus: ["6007"] },
  { id: "gangnam", hub: "gimpo", bus: ["6703"], night: ["N6703"] },
  { id: "jamsil", hub: "gimpo", bus: ["6705A"], night: ["N6703"] },
  { id: "goto", hub: "gimpo", bus: [], night: ["N6000"] },
];

/** 택시: 인터내셔널택시 구간요금 [중형, 대형·모범], 승차장 */
export const TAXI = {
  zone: { a: [70000, 100000], b: [75000, 110000], c: [85000, 120000], d: [90000, 130000], e: [95000, 140000] } as Record<"a" | "b" | "c" | "d" | "e", [number, number]>,
  t1: { intl: "4C", normal: "5C, 6C, 6D", big: "7C, 8C" },
  t2: { intl: "3C", normal: "7C", big: "7D" },
};
export type Zone = keyof typeof TAXI.zone;

/** 인천공항에서 바로 가는 지방 버스: 우등 요금·하루 횟수·걸리는 시간(분)·터미널별 첫차와 막차 */
export const COACH = {
  haeundae: { fare: 58400, n: 16, min: [328, 360] as [number, number], t1: ["06:30", "23:50"], t2: ["06:10", "23:30"] },
  gangneung: { fare: 41000, n: 9, min: 240, t1: ["07:40", "21:40"], t2: ["07:20", "21:10"] },
  sokcho: { fare: 39600, n: 4, min: 212, t1: ["07:30", "15:40"], t2: ["07:00", "15:10"] },
  jumunjin: { fare: 41000, n: 2, t1: ["08:25", "11:25"], t2: ["08:00", "11:00"] },
};

/** 기차: 걸리는 시간 [가장 빠름, 가장 느림], 요금 [낮음, 높음] */
export const TRAIN = {
  busan: { min: [138, 205], fare: [48000, 54400], first: "05:13", last: "22:28" },
  suseo: { min: [131, 183], fare: [47400, 52900], first: "05:30", last: "22:40" },
  eum: { min: [219, 233], fare: [53800, 53800], at: ["06:27", "11:20", "14:40", "19:00"] },
  itx: { min: [274, 316], fare: [42600, 42600] },
  mugunghwa: { min: [320, 376], fare: [28600, 28600] },
  gangneung: { min: [111, 131], fare: [27600, 27600], first: "05:06", last: "22:14" },
  gangneungCheong: { min: [91, 110], fare: [26000, 26000], first: "05:27", last: "22:34" },
  donghae: { min: [134, 143], fare: [29700, 29700] },
} as const;

/** 고속·시외버스: 걸리는 시간(분), 요금 [고속(일반), 우등, 프리미엄] */
export const EXBUS = {
  busan: { min: 240, fare: [29100, 43300, 56200], first: "06:00" },
  sokcho: { min: 140, fare: [18700, 24300, 31500], first: "06:00", last: "23:30" },
  sokchoDong: { min: 150, fare: [0, 22800, 29600], first: "07:00", last: "20:30" },
  yangyang: { min: 120, fare: [16700, 21700, 28200], first: "06:30", last: "23:30" },
  gangneung: { min: 165, fare: [0, 26800, 33100], first: "06:00", last: "23:00" },
  goseong: { min: 155, max: 179, fare: [25500, 0, 0], first: "06:49", last: "21:10" },
} as const;

/** 제주: 비행기(분), 배(분), 공항버스 */
export const JEJU = {
  fly: [70, 75] as [number, number],
  direct: "2027-03-27",
  ship: { mokpo: 270, jindo: 120, wando: 160 },
  bus600: { jungmun: 4500, seogwipo: 5500, first: "06:30", last: "22:20" },
  busRed: [2000, 3000] as [number, number],
};
export const FLY_BUSAN = 65;

/** 공식 안내 */
export type Site = "arex" | "limo" | "klimo" | "icn" | "taxi" | "korail" | "kobus" | "txbus" | "gmp" | "pus" | "cju" | "jejuair" | "sea" | "sokcho" | "lug";
export const SITE_URL: Record<Site, string> = {
  arex: "https://www.airportrailroad.com/",
  limo: "https://www.airportlimousine.co.kr/",
  klimo: "https://www.klimousine.com/",
  icn: "https://www.airport.kr/",
  taxi: "https://news.seoul.go.kr/traffic/archives/1659",
  korail: "https://www.korail.com/",
  kobus: "https://www.kobus.co.kr/",
  txbus: "https://txbus.t-money.co.kr/",
  gmp: "https://www.airport.co.kr/gimpo/index.do",
  pus: "https://www.airport.co.kr/gimhae/index.do",
  cju: "https://www.airport.co.kr/jeju/index.do",
  jejuair: "https://www.jejuair.net/",
  sea: "https://www.seaferry.co.kr/",
  sokcho: "https://sokcho-pti.kr/",
  lug: "https://tluggage.co.kr/",
};
