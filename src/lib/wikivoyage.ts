import { dataFetch } from "@/lib/offline";
/**
 * 외국인 여행자 시각의 장소 소개 — 영어 위키보야주 장소 목록 (scripts/build-wikivoyage.mjs → public/wikivoyage.json)
 * 글은 CC BY-SA 4.0: 문서 링크와 라이선스를 함께 보여 줌.
 */
export interface WvItem {
  n: string; // 영어 이름
  alt?: string; // 다른 이름 (한글 등)
  ko?: string; // 우리 장소와 짝지은 한글 이름
  k: "see" | "do" | "eat" | "drink" | "buy" | "go";
  lat: number;
  lon: number;
  c: string; // 설명 (영어)
  h?: string; // 영업시간
  p?: string; // 가격
  a: string; // 위키보야주 문서 제목
}
interface WvFile {
  items: WvItem[];
  areas: Record<string, string>;
}

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";
const VER = process.env.NEXT_PUBLIC_BUILD_ID || "";
let once: Promise<WvFile> | null = null;
export function loadWikivoyage(): Promise<WvFile> {
  return (once ??= dataFetch(`/wikivoyage.json?v=${VER}`)
    .then((r) => (r.ok ? r.json() : {}))
    .then((j: Partial<WvFile>) => ({ items: j.items ?? [], areas: j.areas ?? {} }))
    .catch(() => ({ items: [], areas: {} })));
}

export const wvUrl = (title: string) => `https://en.wikivoyage.org/wiki/${encodeURIComponent(title.replace(/ /g, "_")).replace(/%2F/g, "/")}`;

const nk = (x: string) => x.replace(/\s|\(.*?\)|[·.,'’-]/g, "").toLowerCase();
const same = (a?: string, b?: string) => {
  if (!a || !b) return false;
  const x = nk(a), y = nk(b);
  return !!x && !!y && (x === y || (Math.min(x.length, y.length) >= 3 && (x.includes(y) || y.includes(x))));
};
const dist = (a: { lat: number; lon: number }, b: { lat: number; lon: number }) => Math.hypot((a.lon - b.lon) * 88300, (a.lat - b.lat) * 110540);

/** 카드의 장소와 같은 위키보야주 항목 (200m 안, 한글 이름·다른 이름·영어 이름이 같은 곳) */
export function findWv(list: WvItem[], p: { name: string; nameKo: string; lat: number; lon: number }) {
  return list
    .filter((it) => dist(it, p) < 200 && (same(it.ko, p.nameKo) || same(it.alt, p.nameKo) || same(it.n, p.name)))
    .sort((a, b) => dist(a, p) - dist(b, p))[0];
}
