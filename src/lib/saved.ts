/**
 * 찜한 곳 (이 기기 브라우저에만 저장). 같은 지역에서 찜한 곳은 순서대로 '내 코스'가 됨.
 * 카카오 실시간 장소는 정책상 좌표를 저장할 수 없어 찜 대상에서 뺌.
 */
export interface Saved {
  id: string;
  area: string;
  name: string; // 찜할 때 화면 언어의 이름
  nameKo: string;
  lat: number;
  lon: number;
}

const KEY = "kqm-saved";

export function loadSaved(): Saved[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]") as Saved[];
    return Array.isArray(v) ? v.filter((x) => x && x.id && Number.isFinite(x.lat)) : [];
  } catch {
    return [];
  }
}

export function storeSaved(list: Saved[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list.slice(0, 200)));
  } catch {
    /* 저장이 막힌 브라우저: 이번 방문 동안만 */
  }
}

/** 같은 지역 안에서 순서 바꾸기 (dir: -1 앞으로, 1 뒤로) */
export function moveSaved(list: Saved[], id: string, dir: -1 | 1): Saved[] {
  const i = list.findIndex((x) => x.id === id);
  if (i < 0) return list;
  const area = list[i].area;
  let j = i + dir;
  while (j >= 0 && j < list.length && list[j].area !== area) j += dir;
  if (j < 0 || j >= list.length) return list;
  const out = [...list];
  [out[i], out[j]] = [out[j], out[i]];
  return out;
}
