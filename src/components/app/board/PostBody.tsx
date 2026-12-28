"use client";
// 글 자세히 (댓글·참여가 바로 반영되게 스스로 다시 읽음)
import { useCallback, useEffect, useState } from "react";
import type { AnyCourse } from "@/lib/courses";
import { flag } from "@/lib/account";
import { addAnswer, hideAuthor, isDemo, like, pick, publish, readThread, removeAnswer, removePost, reportTo, syncThread, useServerPosts } from "@/lib/boardFeed";
import { boardOf, onServer } from "@/lib/boards";
import type { Comment } from "@/lib/community";
import { translateUrl } from "@/lib/details";
import { useMe } from "@/lib/me";
import { photoOf } from "@/lib/photos";
import type { ProtoPost } from "@/lib/protoData";
import { isScrapped, proto, useProto } from "@/lib/protoStore";
import { DirectionsChip } from "../../Directions";
import { agoL, areaNameL, placeNameL } from "../appText";
import { useDetail } from "../Detail";
import { useGate } from "../Gate";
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
  /** 지도의 모임 창 열기 */
  onMap: (p: ProtoPost) => void;
  flip: (d: DeckReq) => void;
}

/** 신고 이유는 관리자가 읽으므로 한국어로 보냄 (고르는 말은 화면 언어, 차례가 같음) */
const WHY = ["광고나 도배", "욕설, 혐오", "사기, 위험한 만남", "개인 정보가 있음", "그 밖의 이유"];
/** 쓰다 만 답 (로그인하고 돌아와 글을 다시 열어도 남아 있게) */
const drafts = new Map<string, string>();

/** 서버 글의 답·댓글: 글을 열 때 한 번, 내가 쓰거나 지운 뒤에 다시 */
function useThread(p?: ProtoPost) {
  const id = p?.id, post = p?.srv?.post, me = useMe();
  const [got, setGot] = useState<Comment[] | "failed" | null>(null);
  const reload = useCallback(async () => {
    if (!post || !id) return;
    try {
      const list = await readThread(post);
      setGot(list);
      syncThread(id, list);
    } catch {
      setGot((x) => (Array.isArray(x) ? x : "failed"));
    }
  }, [id, post]);
  useEffect(() => {
    if (me.ready) void Promise.resolve().then(reload);
  }, [reload, me.ready, me.uid]);
  return { got, reload, uid: me.uid };
}

export function PostBody({ id, photo, goMap, goRoute, toast, openInfo, setAbout, onMap, flip }: { id: string; photo: boolean } & PostActs) {
  const { l, t, v } = useUi(), T = useBt(), where = useWhere();
  const st = useProto(), posts = usePosts(st, l, useServerPosts()), { need, ask, login } = useGate(), detail = useDetail();
  const [text, setText] = useState(() => drafts.get(id) ?? ""), [busy, setBusy] = useState(false);
  const p = posts.find((x) => x.id === id), thread = useThread(p);
  if (!p) return null;
  const k = boardOf(p), f = postFocus(p), pn = placeNameL(p.placeName, l, p.area, p.placeId), sample = isSample(p.id), srv = !!p.srv, demo = isDemo();
  // net = 서버에 쓰는 글, own = 이 기기에만 있는 내 글 (예전에 쓴 것)
  const net = !!p.srv?.post && !demo, own = !srv && !sample && !!p.mine && !demo;
  const joined = st.joined.includes(p.id), full = !joined && (p.joined ?? 0) >= (p.cap ?? 0), liked = net ? !!p.srv!.liked : st.likes.includes(p.id), kept = isScrapped(st, "post", p.id);
  // 같이 가요 예시는 진짜 모임이 아니니 신청을 받지 않음 (구경용 주소에서만 눌러 볼 수 있게)
  const canJoin = !sample || demo;
  /** 서버가 안 된다고 한 까닭을 알림 (로그인·닉네임이면 그 창으로) */
  const failed = (e: string | null | undefined) => {
    if (!e) return false;
    if (e === "login" || e === "nickname") login(e === "nickname");
    else toast(T.err[e] ?? T.err.error);
    return true;
  };
  const type = (x: string) => {
    setText(x);
    if (x) drafts.set(id, x);
    else drafts.delete(id);
  };
  const answer = (body: string) =>
    need(async () => {
      if (!net) {
        proto.comment(p.id, body);
        return type("");
      }
      setBusy(true);
      const e = await addAnswer(p.srv!.post!, body);
      setBusy(false);
      if (failed(e)) return;
      type("");
      void thread.reload();
    });
  const reportIt = (kind: "post" | "comment", target: number) =>
    need(() =>
      ask({
        title: T.reportH, text: T.reportP, choices: T.why, ok: T.reportOk,
        run: async (i) => {
          if (!failed(await reportTo(kind, target, WHY[i]))) toast(T.reported);
        },
      }),
    );
  const hideThem = () =>
    need(() =>
      ask({
        title: T.hideH(p.author), text: T.hideP, ok: T.hide,
        run: async () => {
          if (!p.srv?.author || failed(await hideAuthor(p.srv.author))) return;
          detail.drop();
          toast(T.hidden);
        },
      }),
    );
  const erase = () => {
    if (!net) {
      detail.drop();
      proto.removePost(p.id);
      return toast(t.deleted);
    }
    ask({
      title: T.delH, text: T.delP, ok: t.del,
      run: async () => {
        if (failed(await removePost(p))) return;
        detail.drop();
        toast(t.deleted);
      },
    });
  };
  const share = () =>
    need(async () => {
      setBusy(true);
      const r = await publish(p, l);
      setBusy(false);
      if (failed(r.error)) return;
      detail.drop();
      proto.removePost(p.id);
      toast(r.noStar ? T.sentNoStar : T.sent(T.meta[k].n));
    });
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
  const real = Array.isArray(thread.got) ? thread.got : [];
  const comments = [
    ...real.map((c) => ({ c: { id: `c-${c.id}`, author: c.author_name, flag: flag(c.author_flag), body: c.body, at: c.created_at }, n: c.id, mine: c.author === thread.uid, best: k === "ask" && c.id === p.srv?.best })),
    // 구경용 주소에서 서버 글에 단 답은 미리 보기 답(c-…)과 겹치지 않게 내 것만
    ...p.comments.filter((c) => !srv || !c.id.startsWith("c-")).map((c, i) => ({ c, n: 0, mine: false, best: k === "ask" && !srv && i === p.ans })),
  ].sort((a, z) => Number(z.best) - Number(a.best));
  const many = (p.days?.length ?? 0) > 1;
  const drawFirst = () => {
    const c = tripCourse(p, 0);
    if (c) goRoute(c);
  };
  return (
    <>
      {photo && <h2 data-long={p.title.length > 20 ? "" : undefined}>{p.title}</h2>}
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
      {own && onServer(k) && (
        <div className={b.mineOnly}>
          <p>{T.mineOnly}</p>
          <button type="button" className={u.cta} disabled={busy} onClick={share}>
            {busy ? T.sending : T.publish}
          </button>
        </div>
      )}
      <div className={s.small}>
        {(net || demo) && k !== "meet" && (
          <button type="button" aria-pressed={liked} onClick={() => need(async () => void (net ? failed(await like(p)) : proto.like(p.id)))}>
            {T.helped} {p.likes}
          </button>
        )}
        {k !== "meet" && !own && (
          <button
            type="button"
            aria-pressed={kept}
            onClick={() => {
              proto.scrap({ type: "post", id: p.id, title: p.title, sub: `${T.meta[k].n}, ${areaNameL(p.area, l)}`, area: p.area });
              toast(kept ? T.keptOff : T.keptOn);
            }}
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
        {srv && p.lang && p.lang !== l && (
          <a href={translateUrl(`${p.title}\n\n${p.body}`, l)} target="_blank" rel="noopener noreferrer">
            {T.translate}
          </a>
        )}
        {p.mine && (
          <button type="button" onClick={erase}>
            {t.del}
          </button>
        )}
        {net && !p.mine && (
          <>
            <button type="button" onClick={() => reportIt("post", p.srv!.post!)}>
              {T.report}
            </button>
            {p.srv!.author && (
              <button type="button" onClick={hideThem}>
                {T.hide}
              </button>
            )}
          </>
        )}
      </div>
      {(net || demo || comments.length > 0) && k !== "now" && !p.srv?.act && (
        <section className={s.cms}>
          <h3>{k === "ask" ? (comments.length ? T.answers(comments.length) : T.noAnswer) : comments.length ? `${t.comments} ${comments.length}` : t.firstComment}</h3>
          {thread.got === "failed" && (
            <p>
              {T.failed}{" "}
              <button type="button" className={u.text} onClick={() => void thread.reload()}>
                {T.retry}
              </button>
            </p>
          )}
          {comments.map(({ c, n, mine, best }) => (
            <div key={c.id} data-best={best ? "" : undefined}>
              {best && <em>{T.best}</em>}
              <b>
                {c.author} {c.flag}
              </b>
              <p>{c.body}</p>
              {net && n > 0 && (
                <span className={s.cAct}>
                  <small>{agoL(c.at, l)}</small>
                  {k === "ask" && p.mine && !mine && (
                    <button type="button" onClick={async () => !failed(await pick(p, best ? null : n)) && !best && toast(T.picked)}>
                      {best ? T.unpick : T.pick}
                    </button>
                  )}
                  {mine ? (
                    <button type="button" onClick={async () => !failed(await removeAnswer(n)) && void thread.reload()}>
                      {t.del}
                    </button>
                  ) : (
                    <button type="button" onClick={() => reportIt("comment", n)}>
                      {T.report}
                    </button>
                  )}
                </span>
              )}
            </div>
          ))}
          {(net || demo) && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const body = text.trim();
                if (body && !busy) answer(body.slice(0, 300));
              }}
            >
              <input value={text} onChange={(e) => type(e.target.value)} placeholder={k === "ask" ? T.answerPh : t.cmtPh} aria-label={k === "ask" ? T.answerPh : t.cmtPh} maxLength={300} />
              <button className={`${u.cta} ${u.dark}`} disabled={!text.trim() || busy}>
                {t.send}
              </button>
            </form>
          )}
          {demo && <p className={u.fine}>{T.onlyHere}</p>}
        </section>
      )}
    </>
  );
}
export const headOf = (area: string, l: Parameters<typeof areaNameL>[1]) => areaHead(areaNameL(area, l));
