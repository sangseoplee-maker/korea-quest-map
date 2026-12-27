// 커뮤니티 글 목록과 글이 가리키는 장소 (화면 없이 자료만: 탭·상세·지도 연결이 같이 씀)
import { useMemo } from "react";
import { boardSeeds, isSeed } from "@/lib/boardSeed";
import { boardOf } from "@/lib/boards";
import type { Locale } from "@/lib/i18n";
import { areaPhoto, photoOf } from "@/lib/photos";
import type { ProtoPost } from "@/lib/protoData";
import type { ProtoState } from "@/lib/protoStore";
import type { PlaceRef } from "./links";
import { areaName, findPlace, postFocus } from "./shared";

const NONE: ProtoPost[] = [];
/** 내 글 + 지도에서 올라온 진짜 글(live) + 처음부터 있는 예시 글에, 내 좋아요·댓글을 합친 목록. 예시는 늘 맨 뒤 */
export function usePosts(st: ProtoState, l: Locale, live: ProtoPost[] = NONE): ProtoPost[] {
  return useMemo(
    () =>
      [...st.posts, ...live, ...boardSeeds(l)].map((p) => ({
        ...p,
        likes: p.likes + (st.likes.includes(p.id) ? 1 : 0),
        joined: p.joined != null ? p.joined + (st.joined.includes(p.id) ? 1 : 0) : undefined,
        comments: [...p.comments, ...(st.comments[p.id] ?? [])],
      })),
    [st, l, live],
  );
}
export const isSample = isSeed;

/** 글이 가리키는 장소 (지도·관광정보로 넘길 때) */
export function postRef(p: ProtoPost): PlaceRef {
  const f = postFocus(p);
  return f.kind === "area" ? { name: p.placeName || areaName(p.area), area: p.area } : { id: f.id, name: f.name ?? p.placeName ?? "", area: f.area, lat: f.lat, lon: f.lon };
}

/** 글에 붙일 사진: 적은 장소의 사진. 여행기는 없으면 그 지역 사진 */
export function postPhoto(p: ProtoPost): string | undefined {
  const b = boardOf(p);
  if (b !== "trip" && b !== "food" && b !== "spot") return undefined;
  const first = p.days?.flat().find((d) => photoOf(findPlace(d.name, undefined, d.id)?.id));
  return photoOf(findPlace(p.placeName, p.area, p.placeId)?.id) ?? (first ? photoOf(findPlace(first.name, undefined, first.id)?.id) : undefined) ?? (b === "trip" ? areaPhoto(p.area) : undefined);
}
