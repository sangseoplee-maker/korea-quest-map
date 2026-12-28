"use client";
// 게시판마다 읽기 좋은 줄: 여행기는 표지, 맛집·명소는 별과 사진, 질문은 고른 답, 같이 가요는 날짜, 지금 현지는 몇 분 전
import { faceOf, loadLook } from "@/lib/avatar";
import { TONE, boardOf, type BoardKey } from "@/lib/boards";
import type { ProtoPost } from "@/lib/protoData";
import type { LiveReport } from "@/lib/reports";
import { reportLabel, RTX } from "../../ReportPanel";
import { agoL, areaNameL, placeNameL } from "../appText";
import { faceFor, faceImg } from "../look/faces";
import { Photo } from "../Photo";
import { isSample, postPhoto } from "../posts";
import { areaHead, useUi } from "../uiText";
import { useNowMs } from "./live";
import { useBt } from "./text";
import b from "./Board.module.css";

export function Seats({ n, cap, me }: { n: number; cap: number; me: boolean }) {
  return (
    <span className={b.seats} aria-hidden="true">
      {Array.from({ length: cap }, (_, i) => (
        <i key={i} data-s={i >= n ? "" : me && i === n - 1 ? "me" : "on"} />
      ))}
    </span>
  );
}
export function Star({ n }: { n: number }) {
  const T = useBt();
  return (
    <span className={b.star} role="img" aria-label={T.star(n)}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 2.6l2.9 6.1 6.7.9-4.9 4.6 1.2 6.6L12 17.6l-5.9 3.2 1.2-6.6L2.4 9.6l6.7-.9z" />
      </svg>
      {n}
    </span>
  );
}
/** 글쓴이 그림. 진짜 회원에게는 얼굴을 지어 붙이지 않고 닉네임 첫 글자로 (내 글은 내가 고른 아바타, 예시 글은 아바타 얼굴) */
export const Face = ({ p, name, real = !!p?.srv }: { p?: ProtoPost; name?: string; real?: boolean }) => {
  const who = name ?? p!.author;
  if (real && !p?.mine)
    return (
      <span className={b.face} data-tint={[...who].reduce((n, c) => n + c.codePointAt(0)!, 0) % 5} aria-hidden="true">
        {([...who.trim()][0] ?? "?").toUpperCase()}
      </span>
    );
  return (
    <span className={b.face}>
      {/* eslint-disable-next-line @next/next/no-img-element -- 이미 작은 그림 */}
      <img src={faceImg(p?.mine ? faceOf(loadLook()).id : faceFor(who))} alt="" loading="lazy" decoding="async" />
    </span>
  );
};
/** 장소(없으면 지역) 이름 */
export function useWhere() {
  const { l } = useUi();
  return (p: ProtoPost) => placeNameL(p.placeName, l, p.area, p.placeId) || areaHead(areaNameL(p.area, l));
}

/** 제목 + 댓글 수 (마지막 낱말과 붙여, 숫자만 다음 줄로 떨어지지 않게) */
function Title({ s, n }: { s: string; n: number }) {
  if (!n) return s;
  const i = s.lastIndexOf(" ") + 1, last = s.slice(i);
  return (
    <>
      {last.length < 14 ? s.slice(0, i) : s}
      <span className={b.keep}>
        {last.length < 14 && last}
        <u>{n}</u>
      </span>
    </>
  );
}

export function Row({ p, board, open, tag }: { p: ProtoPost; board?: BoardKey; open: (p: ProtoPost, el: HTMLElement) => void; tag?: boolean }) {
  const { l, v } = useUi(), T = useBt(), where = useWhere();
  const k = board ?? boardOf(p), who = `${p.author}, ${isSample(p.id) ? v.sampleTag : k === "meet" && p.srv ? T.meta.meet.n : agoL(p.at, l)}`;
  const n = p.srv?.n ?? p.comments.length, img = postPhoto(p);
  const top = tag && (
    <em className={b.chip} style={{ "--c": TONE[k] } as React.CSSProperties}>
      {T.meta[k].n}
    </em>
  );
  const go = (e: React.MouseEvent<HTMLElement>) => open(p, e.currentTarget);
  if (k === "trip" && img && !tag)
    return (
      <button type="button" className={`${b.row} ${b.trip}`} onClick={go}>
        <span className={b.cover} data-pic>
          <Photo src={img} name={where(p)} />
          <strong>{p.title}</strong>
        </span>
        <small>
          {[p.sub && T.sub[p.sub], p.cost].filter(Boolean).join(", ")}
          {p.sub || p.cost ? ". " : ""}
          {who}
        </small>
      </button>
    );
  if (k === "meet") {
    const d = p.when ? new Date(Date.parse(p.when) + 9 * 3600e3) : null;
    return (
      <button type="button" className={`${b.row} ${b.meet}`} onClick={go}>
        {d && (
          <time dateTime={p.when}>
            <small>{T.mon(d.getUTCMonth() + 1)}</small>
            <b>{d.getUTCDate()}</b>
            <small>{T.dow[d.getUTCDay()]}</small>
          </time>
        )}
        <span>
          {top}
          <b>{p.title}</b>
          <small>
            {p.meetAt || where(p)}
            {isSample(p.id) ? `. ${v.sampleTag}` : ""}
          </small>
          {p.cap ? (
            <span className={b.facts1}>
              <Seats n={p.joined ?? 0} cap={Math.min(12, p.cap)} me={false} />
              {T.left(Math.max(0, p.cap - (p.joined ?? 0)))}
            </span>
          ) : null}
        </span>
      </button>
    );
  }
  if (k === "ask") {
    const a = p.comments[p.ans ?? 0];
    return (
      <button type="button" className={b.row} onClick={go}>
        {top}
        <b>
          <Title s={p.title} n={n} />
        </b>
        {a ? (
          <span className={b.answer}>
            <Face name={a.author} real={!!p.srv} />
            <span>{a.body}</span>
          </span>
        ) : (
          <span className={b.wanted}>{T.none}</span>
        )}
        <small>
          {where(p)}. {who}
        </small>
      </button>
    );
  }
  return (
    <button type="button" className={`${b.row} ${img ? b.withPic : ""}`} onClick={go}>
      <span>
        {top}
        <b>
          <Title s={p.title} n={n} />
        </b>
        {k === "food" || k === "spot" ? (
          <span className={b.facts1}>
            {p.rating ? <Star n={p.rating} /> : null}
            {k === "food" ? [p.ate, p.won ? T.won(p.won) : ""].filter(Boolean).join(", ") : p.stay != null ? T.stayed(T.stay[p.stay]) : ""}
          </span>
        ) : null}
        <small>
          {where(p)}. {who}
        </small>
      </span>
      {img && (
        <span className={b.pic} data-pic>
          <Photo src={img} name={where(p)} />
        </span>
      )}
    </button>
  );
}

/** 지금 현지 한 줄 */
export function NowRow({ r, area, onOpen }: { r: LiveReport; area: string; onOpen: () => void }) {
  const { l } = useUi(), T = useBt(), R = RTX[l] ?? RTX.ko;
  const now = useNowMs();
  const [n, unit] = T.min(Math.floor((now - Date.parse(r.created_at)) / 60000));
  return (
    <button type="button" className={`${b.row} ${b.now}`} onClick={onOpen}>
      <time dateTime={r.created_at}>
        <b>{n}</b>
        <small>{unit}</small>
      </time>
      <span>
        <b>{reportLabel(r, R).replace(" · ", ", ")}</b>
        <small>
          {R.kinds[r.kind].replace(/[·・]/g, ", ")}. {areaHead(areaNameL(area, l))}
        </small>
        <small>{T.yes(r.up)}</small>
      </span>
    </button>
  );
}
/** 소식이 없을 때 보여 주는 보기 */
export function NowSample({ p }: { p: ProtoPost }) {
  const T = useBt(), where = useWhere(), [n, unit] = T.min(p.id === "b-n1" ? 12 : 25);
  return (
    <div className={`${b.row} ${b.now} ${b.faint}`}>
      <time>
        <b>{n}</b>
        <small>{unit}</small>
      </time>
      <span>
        <b>{p.title}</b>
        <small>
          {where(p)}. {T.nowEx}
        </small>
      </span>
    </div>
  );
}
