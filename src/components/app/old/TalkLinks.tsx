"use client";
// 관광정보 › 전 세계 한국여행 커뮤니티: 레딧·게시판·SNS 바깥 링크 (글은 가져오지 않음)
import { useState, type RefObject } from "react";
import { getArea } from "@/lib/areas";
import { cityOf } from "@/lib/cities";
import { TALK_LANGS, talkSites, type TalkLang } from "@/lib/communities";
import { useAppText } from "../appText";
import a from "./App.module.css";

const FEW = 4;

export function TalkLinks({ area, at }: { area: string; at?: RefObject<HTMLElement | null> }) {
  const { l, t } = useAppText();
  // 한국어 화면은 국내 게시판이 적으니 영어(레딧)부터
  const [lang, setLang] = useState<TalkLang>(l === "ko" ? "en" : l);
  const [all, setAll] = useState(false);
  const list = talkSites(lang, cityOf(getArea(area))), show = all ? list : list.slice(0, FEW);
  return (
    <section className={a.sec} ref={at}>
      <div className={a.secHead}>
        <h3 className={a.h3}>{t.wwH}</h3>
      </div>
      <p className={a.muted}>{t.wwSub}</p>
      <div className={a.chips}>
        {TALK_LANGS.map((g) => (
          <button
            key={g.id}
            className={g.id === lang ? a.on : ""}
            aria-pressed={g.id === lang}
            onClick={() => {
              setLang(g.id);
              setAll(false);
            }}
          >
            {g.label}
          </button>
        ))}
      </div>
      <div className={a.box}>
        {show.map((s) => (
          <a key={s.url} className={a.talkSite} href={s.url} target="_blank" rel="noopener noreferrer">
            <span className={a.talkTop}>
              <b>{s.name}</b>
              <i data-k={s.kind}>{t.wwKind[s.kind]}</i>
              <span className={a.grow} />
              <small className={a.muted}>{s.on === "Web" ? new URL(s.url).hostname.replace(/^(www|m|comm|forum)\./, "") : s.on} ↗</small>
            </span>
            <small>{s.d[l]}</small>
          </a>
        ))}
      </div>
      {list.length > FEW && (
        <button className={a.mini} style={{ alignSelf: "center" }} onClick={() => setAll(!all)}>
          {all ? t.wwLess : t.wwMore(list.length - FEW)}
        </button>
      )}
      <small className={a.muted}>{t.wwNote}</small>
    </section>
  );
}
