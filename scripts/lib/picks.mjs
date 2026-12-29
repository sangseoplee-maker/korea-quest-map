/**
 * 사람이 고른 이름난 집 명단(cafePicks·barPicks)과 공공자료의 가게 이름을 견주는 도구 (카페·술집 수집기가 같이 씀)
 *  - '이름@도로명주소' = 공공자료에 아직 안 올라온 새 가게. 자리는 상가정보에서 같은 건물(없으면 40m 안 옆 번지)의 좌표를 씀
 *  - 명단 한 줄 = "지역 id들: 이름, 이름=다른 이름, …" (술집은 "지역 id들 / 종류: …")
 */
import { inBox, nameKey } from "./shops.mjs";

export const parsePicks = (list) =>
  list
    .trim()
    .split("\n")
    .flatMap((line) => {
      const [head, rest] = [line.slice(0, line.indexOf(":")), line.slice(line.indexOf(":") + 1)];
      const [ids, kind] = head.split("/").map((x) => x.trim());
      return rest.split(",").map((x) => x.trim()).filter(Boolean).map((x) => {
        const [n, at] = x.split("@"); // '이름@도로명주소' = 공공자료에 아직 없는 새 가게
        return { names: n.split("=").map((y) => y.trim()), areas: ids.split(/\s+/), ...(kind ? { kind } : {}), ...(at ? { at: at.trim() } : {}) };
      });
    });

/** @param {{ id: string, bbox: number[] }[]} areas @param {{ picks: object[], strip: RegExp, tail?: RegExp }} opt strip = 이름 앞뒤에서 떼고 견줄 업종 말 */
export function picker(areas, { picks, strip, tail = /^(컴퍼니|코리아|커피|베이커리|주식회사)(?=.)/ }) {
  /** 지점 말('안국점')과 앞뒤의 업종 말('카페·커피')을 뗀 이름 */
  const ownName = (s) => nameKey(String(s).replace(/\s+\S*점$/, "")).replace(strip, "");
  const isPick = (n, pick) => pick.names.some((w) => {
    const a = nameKey(n), b = nameKey(w);
    // 긴 이름은 앞뒤에 동네·회사 이름이 붙어도 같은 집 ('런던베이글뮤지엄잠실', '행복한느림보이흥용과자점')
    const long = b.length >= (b.startsWith("카페") ? 6 : 4) && (a.startsWith(b) || (b.length >= 5 && a.includes(b)));
    return a === b || ownName(n) === ownName(w) || long || (a.startsWith(b) && b.length >= 2 && /^[가-힣a-z0-9]+점$/.test(a.slice(b.length)) && a.length - b.length <= (b.length > 2 ? 9 : 5));
  });
  const pickAreas = (p, pick) => areas.filter((a) => pick.areas.includes(a.id) && inBox(p, a.bbox)).map((a) => a.id);
  const pickOf = (n, p) => picks.find((k) => isPick(n, k) && pickAreas(p, k).length);
  /** 보여 줄 이름: 상가정보는 '어니언컴퍼니광장 시장점'처럼 붙어 있어 '명단 이름 + 지점'으로 다듬음 */
  const pickName = (n, pick) => {
    const a = nameKey(n), w = pick.names.filter((x) => a.includes(nameKey(x))).sort((x, y) => y.length - x.length)[0] ?? pick.names[0];
    const rest = a.slice(Math.max(0, a.indexOf(nameKey(w))) + nameKey(w).length).replace(tail, "");
    return /^[가-힣a-z0-9]+점$/.test(rest) && !/^(본점|직영점)$/.test(rest) ? `${w} ${rest}` : w;
  };
  return { ownName, isPick, pickAreas, pickOf, pickName };
}
