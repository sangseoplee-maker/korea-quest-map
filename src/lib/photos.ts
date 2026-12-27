/**
 * 장소 사진
 * - 대부분: 한국관광공사 사진 주소 (src/data/spotPhotos.json — scripts/spot-photos.mjs가 짝지음, 사진 파일은 저장하지 않음)
 * - 관광공사에 없는 곳: 위키미디어 공용의 자유 이용 사진 (public/photos, 작가·라이선스는 src/data/photoExtra.json — scripts/photo-extra.py)
 * - 그 장소만 찍은 사진이 없으면 그 자리(건물·골목·이웃)나 그 음식 사진을 쓰고, 무엇을 찍은 것인지 `of`에 적어 자세히 화면에 보여 줌
 */
import paths from "@/data/spotPhotos.json";
import extra from "@/data/photoExtra.json";
import type { CultureEvent } from "./events";
import type { L10n } from "./i18n";
import { PLACES } from "./places";

export interface FreePhoto {
  /** 위키미디어 공용 파일 이름 */
  t: string;
  by: string;
  lic: string;
}
const P = paths as Record<string, string>;
const X = extra as unknown as { files: Record<string, FreePhoto>; spots: Record<string, string>; of: Record<string, L10n> };
const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";

export const hasPhoto = (id?: string) => !!id && !!(X.spots[id] || P[id]);
export const photoOf = (id?: string): string | undefined =>
  !id ? undefined : X.spots[id] ? `${BASE}/photos/${X.spots[id]}.webp` : P[id] ? `https://tong.visitkorea.or.kr/cms/${P[id]}` : undefined;

/** 사진 밑에 적을 것: 무엇을 찍은 사진인지(그 장소가 아닐 때), 자유 이용 사진이면 작가·라이선스 */
export interface PhotoNote {
  of?: L10n;
  free?: FreePhoto & { href: string };
}
const href = (f: FreePhoto) => `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(f.t.replaceAll(" ", "_"))}`;
export function photoNote(id?: string): PhotoNote | undefined {
  const f = id && X.spots[id] ? X.files[X.spots[id]] : undefined, of = id ? X.of[id] : undefined;
  return f || of ? { of, free: f && { ...f, href: href(f) } } : undefined;
}
/** 앱에 넣은 자유 이용 사진 모두 (작가 표기) */
export const FREE_PHOTOS = Object.values(X.files).map((f) => ({ ...f, href: href(f) }));

/** 그 지역 대표 사진 */
const areaId = (area: string) =>
  hasPhoto(`area:${area}`) ? `area:${area}` : PLACES.filter((x) => x.area === area && hasPhoto(x.id)).sort((a, b) => (a.tier ?? 9) - (b.tier ?? 9))[0]?.id;
export const areaPhoto = (area: string) => photoOf(areaId(area));

/** 포스터가 없거나 안 열리는 행사에 쓸 사진: 행사에 맞춘 사진 → 공연장 → 300m 안 장소 → 지역 */
export function eventPhoto(e: Pick<CultureEvent, "id" | "venue" | "lat" | "lon" | "area">): { img?: string; note?: PhotoNote } {
  const own = `ev:${e.id}`;
  if (hasPhoto(own)) return { img: photoOf(own), note: photoNote(own) };
  if (hasPhoto(e.venue)) return { img: photoOf(e.venue), note: photoNote(e.venue) };
  if (e.lat && e.lon) {
    const k = Math.cos((e.lat * Math.PI) / 180);
    const d = (p: { lat: number; lon: number }) => Math.hypot(p.lat - e.lat!, (p.lon - e.lon!) * k) * 111320;
    const p = PLACES.filter((x) => hasPhoto(x.id) && d(x) < 300).sort((a, b) => d(a) - d(b))[0];
    if (p) return { img: photoOf(p.id), note: { of: p.name, ...photoNote(p.id) } };
  }
  const id = e.area ? areaId(e.area) : undefined;
  return { img: photoOf(id), note: photoNote(id) };
}
