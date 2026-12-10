/**
 * 요즘 이야기 (scripts/build-buzz.mjs 가 만든 public/buzz.json):
 * 네이버·다음 검색 API로 모은 블로그·카페·커뮤니티 글의 개수·자주 나오는 말·최근 글 링크.
 */
const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";
const VER = process.env.NEXT_PUBLIC_BUILD_ID || "";

export interface BuzzLink {
  t: string;
  u: string;
  d: string | null;
  s: string;
}
export interface Buzz {
  n7: number;
  n30: number;
  more?: 1;
  hot?: 1;
  warn?: 1;
  tags: string[];
  src: Record<string, number>;
  links: BuzzLink[];
}
export interface BuzzFile {
  updated: string;
  src: string[];
  places: Record<string, Buzz>;
}

let once: Promise<BuzzFile | null> | null = null;
export function loadBuzz(): Promise<BuzzFile | null> {
  return (once ??= fetch(`${BASE}/buzz.json?v=${VER}`)
    .then((r) => (r.ok ? (r.json() as Promise<BuzzFile>) : null))
    .catch(() => null));
}
