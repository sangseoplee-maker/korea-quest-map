// 디오라마 모형 그림(public/looks/m, 돌려 보는 묶음은 public/looks/t)과 장소·지역마다의 색.
// 그림·비율·색은 src/data/models.json: 장소 id → [가로÷세로, 바탕색, 글자색, 돌려 볼 수 있으면 1]
import type { CSSProperties } from "react";
import data from "@/data/models.json";

export const MODEL = data as unknown as Record<string, [number, string, string, number?]>;
export const modelOf = (id?: string | null) => (id && MODEL[id] ? id : undefined);

/** 지역을 대표하는 모형 (없는 지역은 사진) */
const AREA: Record<string, string> = {
  gyeongbok: "gyeonghoeru", jongno: "cheonggye-plaza", myeongdong: "nseoultower", dongdaemun: "ddp", hongdae: "hongdae-street", seongsu: "seongsu-cafe", jamsil: "lotte-tower",
  yeouido: "thehyundai", olympic: "peace-gate", inwangsan: "seochon", banpo: "sebitseom", ttukseom: "jabeolle", mangwon: "mangwon-park", coex: "bongeunsa", haebangchon: "seoul-mosque",
  cheongdam: "garosugil", hannam: "hannam-leeum", haeundae: "haeundae-beach", dalmaji: "blueline-park", songjeong: "songjeong-beach", osiria: "yonggungsa", gwangalli: "gwangan-bridge",
  centum: "busan-cinema-center", igidae: "oryukdo-skywalk", seomyeon: "busan-citizens-park", busanstation: "busan-chinatown", nampo: "busan-tower", gamcheon: "gamcheon", songdo: "songdo-cablecar",
  yeongdo: "huinnyeoul", taejongdae: "taejongdae", dongnae: "dongnae-eupseong", beomeosa: "beomeosa", dadaepo: "dadaepo-beach", hwajinpo: "hwajinpo-castle", songjiho: "wanggok",
  cheonggan: "cheonggan-jeong", abai: "abai-village", sokcho: "sokcho-beach", ulsanbawi: "ulsanbawi", seorak: "sinheungsa", osaek: "jujeongol", naksan: "naksansa", hajodae: "hajodae",
  jukdo: "jukdo-beach", jumunjin: "jumunjin-market", gyeongpo: "gyeongpodae", anmok: "anmok-coffee", gangneung: "imyeonggwan", jeongdongjin: "jeongdongjin-station", "jeju-oldtown": "gwandeokjeong",
  iho: "iho-horse-lighthouse", sinchang: "sinchang-windmills", osulloc: "osulloc", bangju: "bangju-church", sanbang: "yongmeori", jungmun: "jusangjeolli", hallasan: "baengnokdam",
  seogwipo: "saeyeongyo", soesokkak: "soesokkak", seongeup: "seongeup-village", seopjikoji: "seopjikoji", seongsan: "seongsan-ilchulbong",
};
export const AREAS_MODEL = Object.values(AREA);
export const areaModel = (area: string) => modelOf(AREA[area]);

/** 모형이 없는 곳의 색 */
const REST: [string, string][] = [["#1a7560", "#fff"], ["#f2b705", "#000"], ["#4f5fe0", "#fff"], ["#ff9d8a", "#000"], ["#8c2f5a", "#fff"], ["#8fd0f5", "#000"], ["#cb3a24", "#fff"], ["#bcd04a", "#000"], ["#2f4a86", "#fff"], ["#c3a8f2", "#000"]];
const pick = (s: string) => REST[[...s].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 9973, 7) % REST.length];
const paint = ([c, t]: string[]) => ({ "--c": c, "--t": t }) as CSSProperties;
/** 장소(또는 지역)의 바탕색·글자색 */
export const toneOf = (id: string) => paint(MODEL[id] ? MODEL[id].slice(1, 3) as string[] : pick(id));
export const areaTone = (area: string) => toneOf(areaModel(area) ?? area);

/** 이름을 화면 너비에 맞출 때의 글자 수: 가장 긴 낱말 (로마자는 좁음) */
export const fitN = (s: string, least = 3) => Math.max(least, ...s.split(/\s+/).map((w) => [...w].reduce((n, c) => n + (/[\u1100-\u11ff\u3000-\u9fff\uac00-\ud7af\uff00-\uffef]/.test(c) ? 1 : /[mwMW]/.test(c) ? 0.86 : /[ilIjt.,'’]/.test(c) ? 0.36 : 0.64), 0)));
