"use client";
// 내 정보 › 내 여행 스타일: 요약(내 정보 탭)과 고르는 화면(위로 열림). 고르는 대로 저장되고, 로그인했으면 계정에도 남음
import { Fragment, useState } from "react";
import { MAX_BIO, MAX_SUB, STYLE_TYPES, STYLE_WITH, useStyle, type StyleType, type TravelStyle } from "@/lib/travelStyle";
import type { MeLink } from "./links";
import { useSt } from "./styleText";
import u from "./ui.module.css";
import s from "./TravelStyle.module.css";

export function StyleCard({ me }: { me: MeLink }) {
  const T = useSt(), st = useStyle();
  const facts = st
    ? ([
        [T.spicyH, st.spicy === undefined ? "" : T.spicy[st.spicy]],
        [T.stepsH, st.steps === undefined ? "" : T.steps[st.steps]],
        [T.withH, st.with ? T.with[st.with] : ""],
      ].filter(([, x]) => x) as [string, string][])
    : [];
  const line = st?.bio?.trim() || (st?.type && T.type[st.type][1]);
  return (
    <section className={s.card} data-tstyle>
      <h2>{T.h}</h2>
      {st ? (
        <>
          {st.type && <p className={s.name}>{T.type[st.type][0]}</p>}
          {line && <p>{line}</p>}
          {st.sub && <p className={s.subs}>{st.sub.map((k) => T.type[k][0]).join(", ")}</p>}
          {facts.length > 0 && (
            <dl>
              {facts.map(([k, x]) => (
                <Fragment key={k}>
                  <dt>{k}</dt>
                  <dd>{x}</dd>
                </Fragment>
              ))}
            </dl>
          )}
        </>
      ) : (
        <p>{T.ask}</p>
      )}
      <button type="button" className={`${u.cta} ${u.line2} ${u.press}`} onClick={() => me.open("style")}>
        {st ? T.change : T.pick}
      </button>
    </section>
  );
}

export function StyleForm({ onChange, onDone }: { onChange: (s: TravelStyle) => void; onDone: () => void }) {
  const T = useSt(), saved = useStyle();
  const [st, setSt] = useState<TravelStyle>(() => saved ?? {}), [full, setFull] = useState(false);
  const put = (x: Partial<TravelStyle>) => {
    const n = { ...st, ...x };
    setSt(n);
    onChange(n);
  };
  const sub = st.sub ?? [];
  const main = (k: StyleType) => put({ type: st.type === k ? undefined : k, sub: sub.filter((x) => x !== k) });
  const also = (k: StyleType) => {
    const has = sub.includes(k);
    setFull(!has && sub.length >= MAX_SUB);
    if (has || sub.length < MAX_SUB) put({ sub: has ? sub.filter((x) => x !== k) : [...sub, k] });
  };
  /** 하나 고르기. 고른 것을 다시 누르면 지움 */
  const one = <V extends string | number>(h: string, items: readonly (readonly [V, string])[], at: V | undefined, set: (v?: V) => void) => (
    <div className={s.one} role="group" aria-label={h}>
      <h3>{h}</h3>
      {items.map(([k, n]) => (
        <button type="button" key={k} aria-pressed={k === at} onClick={() => set(k === at ? undefined : k)}>
          {n}
        </button>
      ))}
    </div>
  );
  return (
    <form
      className={s.form}
      onSubmit={(e) => {
        e.preventDefault();
        onDone();
      }}
    >
      <div>
        <h3>{T.typeH}</h3>
        <p role="status">{full ? T.subMax : T.typeP}</p>
        <ul>
          {STYLE_TYPES.map((k) => (
            <li key={k} data-on={st.type === k ? "main" : sub.includes(k) ? "sub" : undefined}>
              <button type="button" aria-pressed={st.type === k} onClick={() => main(k)}>
                <b>{T.type[k][0]}</b>
                <span>{T.type[k][1]}</span>
              </button>
              {st.type === k ? (
                <em>{T.main}</em>
              ) : (
                <button type="button" aria-pressed={sub.includes(k)} aria-label={`${T.sub}, ${T.type[k][0]}`} onClick={() => also(k)}>
                  {sub.includes(k) ? T.subOn : T.sub}
                </button>
              )}
            </li>
          ))}
        </ul>
      </div>
      {one(T.spicyH, T.spicy.map((n, i) => [i, n] as const), st.spicy, (spicy) => put({ spicy }))}
      {one(T.stepsH, T.steps.map((n, i) => [i, n] as const), st.steps, (steps) => put({ steps }))}
      {one(T.withH, STYLE_WITH.map((k) => [k, T.with[k]] as const), st.with, (w) => put({ with: w }))}
      <label>
        <h3>{T.bioH}</h3>
        <input value={st.bio ?? ""} maxLength={MAX_BIO} placeholder={T.bioPh} onChange={(e) => put({ bio: e.target.value })} />
      </label>
      <button className={`${u.cta} ${u.press}`}>{T.done}</button>
    </form>
  );
}
