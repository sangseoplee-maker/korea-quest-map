"use client";
// 커뮤니티 글 목록(새 디자인 셋). 같은 뼈대에 모양만 다름: 추천 = 색 띠에 글쓴이가 서서 말함, 노선 = 글이 역, 하늘 = 글 쓴 시각의 하늘빛
import type { CSSProperties, ReactNode } from "react";
import type { Look } from "@/lib/look";
import type { ProtoPost } from "@/lib/protoData";
import { faceOf, loadLook } from "@/lib/avatar";
import { Photo } from "../Photo";
import { isSample } from "../posts";
import { useUi } from "../uiText";
import u from "../ui.module.css";
import { faceFor, faceImg } from "./faces";
import { areaTone, toneOf, modelOf } from "./models";
import { ground, inDay, sunOf } from "./sky";
import s from "./Talks.module.css";

const KIND: Record<ProtoPost["kind"], string> = { review: "#d9540a", tip: "#0a7f44", question: "#0a5cc0", meetup: "#8a4fb0" };
/** 글 쓴 때의 하늘빛 */
const tint = (at: string) => {
  const d = new Date(Date.parse(at) + 9 * 3600e3), sun = sunOf(d.getUTCMonth() + 1);
  return ground(inDay(d.getUTCHours() * 60 + d.getUTCMinutes(), sun), sun);
};

export function Talks({
  look,
  list,
  pics,
  where,
  when,
  liked,
  onLike,
  open,
  seats,
}: {
  look: Exclude<Look, "basic">;
  list: ProtoPost[];
  pics: Map<string, string>;
  where: (p: ProtoPost) => string;
  when: (p: ProtoPost) => string;
  liked: (id: string) => boolean;
  onLike: (id: string) => void;
  open: (p: ProtoPost, el: HTMLElement) => void;
  seats: (p: ProtoPost) => ReactNode;
}) {
  const { t, v } = useUi();
  return (
    <ol className={s.talks} data-look={look}>
      {list.map((p, i) => {
        const im = pics.get(p.id), w = where(p), face = p.mine ? faceOf(loadLook()).id : faceFor(p.author);
        const style = (look === "mix" ? (modelOf(p.placeId) ? toneOf(p.placeId!) : areaTone(p.area)) : look === "line" ? { "--k": KIND[p.kind] } : { background: `linear-gradient(${tint(p.at)}, ${tint(list[i + 1]?.at ?? p.at)})` }) as CSSProperties;
        return (
          <li key={p.id} style={style}>
            {look === "mix" && (
              <span className={s.body} aria-hidden="true">
                {/* eslint-disable-next-line @next/next/no-img-element -- 정적 내보내기라 next/image 최적화가 없음 */}
                <img src={faceImg(face, "b")} alt="" loading="lazy" decoding="async" />
              </span>
            )}
            {look === "line" && <i className={s.dot} aria-hidden="true" />}
            <div className={s.say}>
              <button type="button" className={`${s.main} ${u.press}`} onClick={(e) => open(p, e.currentTarget)}>
                <span className={s.at}>{w}</span>
                <b>{p.title}</b>
                {!im && <span className={s.txt}>{p.body}</span>}
                {im && (
                  <span className={s.im} data-pic>
                    <Photo src={im} name={w} />
                  </span>
                )}
                {p.kind === "meetup" && p.cap ? <span className={s.seats}>{seats(p)}</span> : null}
              </button>
              <div className={s.ft}>
                {look !== "mix" && (
                  // eslint-disable-next-line @next/next/no-img-element -- 위와 같음
                  <img src={faceImg(face)} alt="" loading="lazy" decoding="async" />
                )}
                <span>
                  <b>{p.author}</b>
                  <small>
                    {t.kind[p.kind]}, {isSample(p.id) ? v.sampleTag : when(p)}
                  </small>
                </span>
                <button type="button" aria-pressed={liked(p.id)} onClick={() => onLike(p.id)}>
                  {t.like} {p.likes}
                </button>
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
