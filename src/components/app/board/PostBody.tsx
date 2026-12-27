"use client";
// 글 자세히 (댓글·참여가 바로 반영되게 스스로 다시 읽음)
import { useState } from "react";
import type { AnyCourse } from "@/lib/courses";
import { boardOf } from "@/lib/boards";
import { photoOf } from "@/lib/photos";
import type { ProtoPost } from "@/lib/protoData";
import { isScrapped, proto, useProto } from "@/lib/protoStore";
import { DirectionsChip } from "../../Directions";
import { agoL, areaNameL, placeNameL } from "../appText";
import { useDetail } from "../Detail";
import { useName } from "../Gate";
import type { PlaceRef } from "../links";
import { Photo } from "../Photo";
import { isSample, postPhoto, postRef, usePosts } from "../posts";
import { Roll } from "../Seg";
import { findPlace, placeFocus, postFocus, type Focus } from "../shared";
import { areaHead, useUi } from "../uiText";
import { tripCourse, tripDeck } from "./decks";
import type { DeckReq } from "./Deck";
import { Face, Seats, Star, useWhere } from "./Rows";
import { useBt } from "./text";
import u from "../ui.module.css";
import s from "../Community.module.css";
import b from "./Board.module.css";

export interface PostActs {
  goMap: (f: Focus) => void;
  goRoute: (c: AnyCourse) => void;
  toast: (s: string) => void;
  openInfo?: (r: PlaceRef) => void;
  setAbout?: (r: PlaceRef) => void;
  /** 지도의 게시판 창 열기 */
  onMap: (p: ProtoPost) => void;
  flip: (d: DeckReq) => void;
}

export function PostBody({ id, live, photo, goMap, goRoute, toast, openInfo, setAbout, onMap, flip }: { id: string; live: ProtoPost[]; photo: boolean } & PostActs) {
  const { l, t, v } = useUi(), T = useBt(), where = useWhere();
  const st = useProto(), posts = usePosts(st, l, live), need = useName(), detail = useDetail();
  const [text, setText] = useState("");
  const p = posts.find((x) => x.id === id);
  if (!p) return null;
  const k = boardOf(p), f = postFocus(p), pn = placeNameL(p.placeName, l, p.area, p.placeId), sample = isSample(p.id), srv = !!p.srv;
  const joined = st.joined.includes(p.id), full = !joined && (p.joined ?? 0) >= (p.cap ?? 0), liked = st.likes.includes(p.id), kept = isScrapped(st, "post", p.id);
  // 같이 가요 예시는 진짜 모임이 아니니 신청을 받지 않음 (구경용 주소에서만 눌러 볼 수 있게)
  const canJoin = !sample || /\/demo\/?$/.test(location.pathname);
  const facts: [string, React.ReactNode][] = [];
  if (k === "food") {
    if (p.ate) facts.push([T.wAte, `${p.ate}${p.won ? `, ${T.won(p.won)}` : ""}`]);
    if (p.wait != null) facts.push([T.fWait, T.wait[p.wait]]);
    if (p.solo != null) facts.push([T.fSolo, T.solo[p.solo ? 0 : 1]]);
  } else if (k === "spot" && p.stay != null) facts.push([T.fStay, T.stay[p.stay]]);
  else if (k === "trip") {
    if (p.sub) facts.push([T.fWith, T.sub[p.sub]]);
    if (p.cost) facts.push([T.fCost, p.cost]);
  } else if (k === "meet") {
    if (p.when) facts.push([T.fWhen, T.date(p.when)]);
    if (p.meetAt) facts.push([T.fWhere, p.meetAt]);
  }
  const comments = p.comments.map((c, i) => ({ c, best: k === "ask" && i === p.ans })).sort((a, z) => Number(z.best) - Number(a.best));
  const many = (p.days?.length ?? 0) > 1;
  const drawFirst = () => {
    const c = tripCourse(p, 0);
    if (c) goRoute(c);
  };
  return (
    <>
      {photo && <h2>{p.title}</h2>}
      <div className={b.who}>
        <Face p={p} />
        <p>
          <b>
            {p.author} {p.flag}
          </b>
          <span>
            {sample ? v.sampleTag : srv && k === "meet" ? T.meta.meet.n : agoL(p.at, l)}, {where(p)}
          </span>
        </p>
        {p.rating ? <Star n={p.rating} /> : null}
      </div>
      {facts.length > 0 && (
        <dl className={b.facts}>
          {facts.map(([n, x]) => (
            <div key={n}>
              <dt>{n}</dt>
              <dd>{x}</dd>
            </div>
          ))}
        </dl>
      )}
      <p className={s.body}>{p.body}</p>

      {p.days?.map((day, i) => (
        <section key={i} className={b.day}>
          {many && <h3>{T.day(i + 1)}</h3>}
          <ol>
            {day.map((d, j) => {
              const pl = findPlace(d.name, undefined, d.id), name = placeNameL(d.name, l, pl?.area, d.id);
              return (
                <li key={j}>
                  <button type="button" disabled={!pl} onClick={() => pl && goMap(placeFocus(pl))}>
                    <Photo src={photoOf(pl?.id)} name={name} />
                    <span>
                      <b>{name}</b>
                      {d.note}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
          {many && tripCourse(p, i) && (
            <button type="button" className={u.text} onClick={() => goRoute(tripCourse(p, i)!)}>
              {T.drawTrip}
            </button>
          )}
        </section>
      ))}

      {k === "meet" && p.cap ? (
        <div className={s.join}>
          {canJoin && !srv && (
            <button
              type="button"
              className={`${u.cta} ${joined ? u.line2 : ""}`}
              disabled={full}
              onClick={() =>
                need(() => {
                  proto.join(p.id);
                  toast(joined ? t.joinOff : t.joinOn);
                })
              }
            >
              {joined ? v.joinOut : full ? t.full : v.joinIn}
            </button>
          )}
          {srv && (
            <button type="button" className={u.cta} onClick={() => onMap(p)}>
              {T.joinMap}
            </button>
          )}
          <span className={s.joinN}>
            <Seats n={p.joined ?? 0} cap={Math.min(12, p.cap)} me={joined} />
            <Roll v={v.seats(p.joined ?? 0, p.cap)} />
          </span>
        </div>
      ) : null}
      {k === "meet" && sample && <p className={u.fine}>{T.notReal}</p>}

      <div className={u.acts}>
        {p.days && (
          <button
            type="button"
            className={u.cta}
            onClick={() => flip(tripDeck(p, l, T, `${p.author}, ${sample ? v.sampleTag : agoL(p.at, l)}`, postPhoto(p), tripCourse(p, 0) ? { title: T.endPlan[0], text: T.endPlan[1], go: { n: T.endPlan[2], run: drawFirst } } : { title: T.endPlaces[0] }))}
          >
            {T.flip}
          </button>
        )}
        {p.days && !many && tripCourse(p, 0) ? (
          <button type="button" className={`${u.cta} ${u.line2}`} onClick={drawFirst}>
            {T.drawTrip}
          </button>
        ) : (
          !p.days && (
            <button type="button" className={`${u.cta} ${u.line2}`} onClick={() => goMap(f)}>
              {v.seeMap}
            </button>
          )
        )}
        {openInfo && !p.days && f.kind !== "area" && (
          <button type="button" className={`${u.cta} ${u.line2}`} onClick={() => openInfo(postRef(p))}>
            {v.nearInfo}
          </button>
        )}
      </div>
      {srv && k !== "meet" && (
        <div>
          <button type="button" className={u.text} onClick={() => onMap(p)}>
            {T.onMap}
          </button>
          <p className={u.fine}>{T.onMapP}</p>
        </div>
      )}
      <div className={s.small}>
        {!srv && (
          <button type="button" aria-pressed={liked} onClick={() => need(() => proto.like(p.id))}>
            {T.helped} {p.likes}
          </button>
        )}
        {!srv && (
          <button
            type="button"
            aria-pressed={kept}
            onClick={() =>
              need(() => {
                proto.scrap({ type: "post", id: p.id, title: p.title, sub: `${T.meta[k].n}, ${areaNameL(p.area, l)}`, area: p.area });
                toast(kept ? t.scrapOff : t.scrapOn);
              })
            }
          >
            {kept ? t.scrapped : t.scrap}
          </button>
        )}
        {f.kind !== "area" && <DirectionsChip name={f.name ?? p.placeName ?? ""} lat={f.lat} lon={f.lon} locale={l} plain />}
        {setAbout && p.placeName && (
          <button
            type="button"
            onClick={() => {
              detail.close();
              setAbout(postRef(p));
            }}
          >
            {v.moreTalk(pn)}
          </button>
        )}
        {p.mine && (
          <button
            type="button"
            onClick={() => {
              detail.drop();
              proto.removePost(p.id);
              toast(t.deleted);
            }}
          >
            {t.del}
          </button>
        )}
      </div>
      {!srv && (
        <section className={s.cms}>
          <h3>{k === "ask" ? (comments.length ? T.answers(comments.length) : T.noAnswer) : comments.length ? `${t.comments} ${comments.length}` : t.firstComment}</h3>
          {comments.map(({ c, best }) => (
            <div key={c.id} data-best={best ? "" : undefined}>
              {best && <em>{T.best}</em>}
              <b>
                {c.author} {c.flag}
              </b>
              <p>{c.body}</p>
            </div>
          ))}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const body = text.trim();
              if (body)
                need(() => {
                  proto.comment(p.id, body.slice(0, 300));
                  setText("");
                });
            }}
          >
            <input value={text} onChange={(e) => setText(e.target.value)} placeholder={k === "ask" ? T.answerPh : t.cmtPh} aria-label={k === "ask" ? T.answerPh : t.cmtPh} maxLength={300} />
            <button className={`${u.cta} ${u.dark}`} disabled={!text.trim()}>
              {t.send}
            </button>
          </form>
          {(sample || p.mine) && <p className={u.fine}>{T.onlyHere}</p>}
        </section>
      )}
    </>
  );
}
export const headOf = (area: string, l: Parameters<typeof areaNameL>[1]) => areaHead(areaNameL(area, l));
