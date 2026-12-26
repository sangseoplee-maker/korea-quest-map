// 커뮤니티 글 목록과 글이 가리키는 장소 (화면 없이 자료만: 탭·상세·지도 연결이 같이 씀)
import { useMemo } from "react";
import { areaPhoto, photoOf } from "@/lib/photos";
import { SEED_POSTS, type ProtoPost } from "@/lib/protoData";
import type { ProtoState } from "@/lib/protoStore";
import type { PlaceRef } from "./links";
import { areaName, findPlace, postFocus } from "./shared";

/** 처음부터 있던 예시 글 + 내 글 + 내 좋아요·댓글을 합친 목록 */
export function usePosts(st: ProtoState): ProtoPost[] {
  return useMemo(
    () =>
      [...st.posts, ...SEED_POSTS].map((p) => ({
        ...p,
        likes: p.likes + (st.likes.includes(p.id) ? 1 : 0),
        joined: p.joined != null ? p.joined + (st.joined.includes(p.id) ? 1 : 0) : undefined,
        comments: [...p.comments, ...(st.comments[p.id] ?? [])],
      })),
    [st],
  );
}
export const isSample = (id: string) => SEED_POSTS.some((p) => p.id === id);

/** 글이 가리키는 장소 (지도·관광정보로 넘길 때) */
export function postRef(p: ProtoPost): PlaceRef {
  const f = postFocus(p);
  return f.kind === "area" ? { name: p.placeName ?? areaName(p.area), area: p.area } : { id: f.id, name: f.name ?? p.placeName ?? "", area: f.area, lat: f.lat, lon: f.lon };
}

/** 카드 사진: 글에 적은 장소의 사진, 없으면 그 지역 대표 사진(같은 사진이 되풀이되지 않게 한 번만) */
export function postPhotos(list: ProtoPost[]): Map<string, string> {
  const out = new Map<string, string>(), used = new Set<string>(), open = list.filter((p) => p.kind === "review" || p.kind === "tip");
  for (const p of open) {
    const im = photoOf(findPlace(p.placeName, p.area, p.placeId)?.id);
    if (im) {
      out.set(p.id, im);
      used.add(im);
    }
  }
  for (const p of open) {
    if (out.has(p.id)) continue;
    const im = areaPhoto(p.area);
    if (im && !used.has(im)) {
      out.set(p.id, im);
      used.add(im);
    }
  }
  return out;
}
