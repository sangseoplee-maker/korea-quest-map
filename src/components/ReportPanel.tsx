"use client";

import { useState } from "react";
import type { Locale } from "@/lib/i18n";
import { BUSKING_GENRES, CROWD_ICON, REPORT_ICON, REPORT_KINDS, REPORT_XP, type LiveReport, type ReportDetail, type ReportKind } from "@/lib/reports";
import s from "./QuestMap.module.css";

export const RTX = {
  ko: {
    title: "지금 여기 제보", sub: "그 자리에 있는 사람만 아는 정보를 나눠 주세요. 제보자는 지도에 드러나지 않아요.",
    kinds: { busking: "버스킹·즉석공연", popup: "팝업·행사", crowd: "붐빔·줄", status: "영업 상태" } as Record<ReportKind, string>,
    hints: { busking: "지금 길거리 공연이 열리고 있어요", popup: "팝업스토어·이벤트를 발견했어요", crowd: "지금 얼마나 붐비나요?", status: "문을 열었나요, 닫았나요?" } as Record<ReportKind, string>,
    genres: { vocal: "노래", guitar: "기타·어쿠스틱", band: "밴드", dance: "댄스", kpop: "K-pop 커버", perform: "퍼포먼스·마술", other: "그 밖에" } as Record<string, string>,
    levels: ["한산", "보통", "붐빔", "줄 김"], wait: "대기", min: "분", open: "영업 중", closed: "문 닫음",
    phBusk: "어떤 공연인가요? (예: 어쿠스틱 듀오, 역 3번 출구 앞)", phPopup: "팝업·행사 이름", ends: "끝나는 날 (알면)",
    near: "근처 장소", send: "제보하기", needLoc: "📍 내 위치를 켜야 제보할 수 있어요. 지금 그 자리에 있는 사람만 제보해요.", locBtn: "내 위치 켜기",
    weak: "위치가 아직 정확하지 않아요. 잠시 뒤에 다시 해 주세요.", thanks: "제보 고마워요!", merged: "이미 올라온 제보예요. 확인해 줘서 고마워요!",
    agoMin: "분 전", agoNow: "방금", reported: "제보", stillOn: "👍 아직 해요", yes: "👍 맞아요", ended: "👎 끝났어요", no: "👎 아니에요",
    confirms: "확인", people: "명", until: "까지", voteNeedLoc: "📍 근처(300m)에 있어야 확인할 수 있어요", nearBusk: "앞에서 버스킹 중!", demo: "체험 모드: 위치 없이 제보해 볼 수 있어요 (실제로 저장되지 않음)",
    err: { slowdown: "제보가 너무 잦아요. 조금 뒤에 다시 해 주세요", already: "이미 이 제보에 참여했어요", outside: "서울 안에서만 제보할 수 있어요", far: "300m 안에 있어야 확인할 수 있어요", own: "내가 올린 제보예요", gone: "이미 끝난 제보예요", error: "잠시 후 다시 해 주세요" } as Record<string, string>,
  },
  en: {
    title: "Report what's here", sub: "Share what only people on the spot know. Reporters stay anonymous on the map.",
    kinds: { busking: "Busking · live show", popup: "Pop-up · event", crowd: "Crowd · line", status: "Open or closed" } as Record<ReportKind, string>,
    hints: { busking: "A street performance is on right now", popup: "Found a pop-up store or event", crowd: "How busy is it now?", status: "Is it open or closed?" } as Record<ReportKind, string>,
    genres: { vocal: "Singing", guitar: "Guitar · acoustic", band: "Band", dance: "Dance", kpop: "K-pop cover", perform: "Performance · magic", other: "Other" } as Record<string, string>,
    levels: ["Quiet", "Normal", "Busy", "Long line"], wait: "Wait", min: "min", open: "Open", closed: "Closed",
    phBusk: "What kind of show? (e.g. acoustic duo by exit 3)", phPopup: "Pop-up / event name", ends: "End date (if known)",
    near: "Nearby", send: "Report", needLoc: "📍 Turn on your location to report. Only people on the spot can report.", locBtn: "Turn on location",
    weak: "Your location isn't precise yet. Try again in a moment.", thanks: "Thanks for the report!", merged: "Already reported — thanks for confirming!",
    agoMin: "min ago", agoNow: "just now", reported: "reported", stillOn: "👍 Still on", yes: "👍 True", ended: "👎 Over", no: "👎 Not true",
    confirms: "confirmed by", people: "", until: "until", voteNeedLoc: "📍 You need to be nearby (300m) to confirm", nearBusk: "ahead: busking now!", demo: "Demo: report without location (nothing is saved)",
    err: { slowdown: "Too many reports. Try again later", already: "You already joined this report", outside: "Reports work only inside Seoul", far: "You need to be within 300m to confirm", own: "This is your report", gone: "This report has ended", error: "Please try again" } as Record<string, string>,
  },
  zh: {
    title: "现场报料", sub: "分享只有在现场才知道的信息。报料人不会显示在地图上。",
    kinds: { busking: "街头表演·快闪演出", popup: "快闪店·活动", crowd: "拥挤·排队", status: "营业状态" } as Record<ReportKind, string>,
    hints: { busking: "现在有街头表演", popup: "发现了快闪店或活动", crowd: "现在有多挤？", status: "开门还是关门？" } as Record<ReportKind, string>,
    genres: { vocal: "唱歌", guitar: "吉他·原声", band: "乐队", dance: "舞蹈", kpop: "K-pop翻跳", perform: "表演·魔术", other: "其他" } as Record<string, string>,
    levels: ["空闲", "一般", "拥挤", "排长队"], wait: "等待", min: "分钟", open: "营业中", closed: "已关门",
    phBusk: "什么表演？（如：原声二重唱，3号出口前）", phPopup: "快闪店·活动名称", ends: "结束日期（如果知道）",
    near: "附近地点", send: "报料", needLoc: "📍 需要打开定位才能报料。只有在现场的人才能报料。", locBtn: "打开定位",
    weak: "定位还不够准确，请稍后再试。", thanks: "谢谢报料！", merged: "已有人报料——谢谢确认！",
    agoMin: "分钟前", agoNow: "刚刚", reported: "报料", stillOn: "👍 还在演", yes: "👍 没错", ended: "👎 结束了", no: "👎 不对",
    confirms: "确认", people: "人", until: "截止", voteNeedLoc: "📍 需在附近（300米）才能确认", nearBusk: "前方正在街头表演！", demo: "体验模式：无需定位即可试试报料（不会保存）",
    err: { slowdown: "报料太频繁，请稍后再试", already: "你已参与过此报料", outside: "仅限首尔市内报料", far: "需在300米内才能确认", own: "这是你的报料", gone: "此报料已结束", error: "请稍后再试" } as Record<string, string>,
  },
  ja: {
    title: "今ここ投稿", sub: "その場にいる人だけが知っている情報をシェアしよう。投稿者は地図に表示されません。",
    kinds: { busking: "路上ライブ・即興公演", popup: "ポップアップ・イベント", crowd: "混雑・行列", status: "営業状況" } as Record<ReportKind, string>,
    hints: { busking: "今、路上パフォーマンス中", popup: "ポップアップストア・イベントを発見", crowd: "今どのくらい混んでる？", status: "開いてる？閉まってる？" } as Record<ReportKind, string>,
    genres: { vocal: "歌", guitar: "ギター・アコースティック", band: "バンド", dance: "ダンス", kpop: "K-popカバー", perform: "パフォーマンス・マジック", other: "その他" } as Record<string, string>,
    levels: ["空いている", "普通", "混雑", "長い行列"], wait: "待ち", min: "分", open: "営業中", closed: "閉まっている",
    phBusk: "どんな公演？（例：アコースティックデュオ、3番出口前）", phPopup: "ポップアップ・イベント名", ends: "終了日（わかれば）",
    near: "近くの場所", send: "投稿する", needLoc: "📍 位置情報をオンにすると投稿できます。その場にいる人だけが投稿できます。", locBtn: "位置情報をオン",
    weak: "位置がまだ正確ではありません。少し後でもう一度どうぞ。", thanks: "投稿ありがとう！", merged: "すでに投稿済みです — 確認ありがとう！",
    agoMin: "分前", agoNow: "たった今", reported: "投稿", stillOn: "👍 まだやってる", yes: "👍 本当", ended: "👎 終わった", no: "👎 違う",
    confirms: "確認", people: "人", until: "まで", voteNeedLoc: "📍 近く（300m）にいないと確認できません", nearBusk: "先で路上ライブ中！", demo: "体験モード：位置情報なしで投稿を試せます（保存されません）",
    err: { slowdown: "投稿が多すぎます。少し後でどうぞ", already: "この投稿にはすでに参加済みです", outside: "ソウル市内のみ投稿できます", far: "300m以内にいないと確認できません", own: "あなたの投稿です", gone: "この投稿は終了しました", error: "少し後でもう一度どうぞ" } as Record<string, string>,
  },
};
type RT = (typeof RTX)["ko"];

export function agoText(iso: string, T: RT) {
  const m = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  return m < 1 ? T.agoNow : `${m}${T.agoMin}`;
}

/** 지도 핀에 쓰는 짧은 글 */
export function reportLabel(r: LiveReport, T: RT) {
  const d = r.detail;
  if (r.kind === "busking") return d.genre ? T.genres[d.genre] ?? "" : T.kinds.busking;
  if (r.kind === "crowd") return `${T.levels[d.level ?? 1]}${d.wait ? ` · ${T.wait} ${d.wait}${T.min}` : ""}`;
  if (r.kind === "status") return d.open === false ? T.closed : T.open;
  return d.text || T.kinds.popup;
}
export function reportIcon(r: LiveReport) {
  if (r.kind === "crowd") return CROWD_ICON[r.detail.level ?? 1];
  if (r.kind === "status") return r.detail.open === false ? "⚫" : "🟢";
  return REPORT_ICON[r.kind];
}

export function ReportPanel({
  locale,
  canReport,
  weak,
  demo,
  nearPlace,
  onLocate,
  onSubmit,
  onClose,
}: {
  locale: Locale;
  canReport: boolean;
  weak: boolean;
  demo: boolean;
  nearPlace: string | null;
  onLocate: () => void;
  onSubmit: (kind: ReportKind, detail: ReportDetail) => Promise<boolean>;
  onClose: () => void;
}) {
  const T = RTX[locale];
  const [kind, setKind] = useState<ReportKind>("busking");
  const [genre, setGenre] = useState<string>("vocal");
  const [text, setText] = useState("");
  const [level, setLevel] = useState(2);
  const [wait, setWait] = useState("");
  const [open, setOpen] = useState(true);
  const [ends, setEnds] = useState("");
  const [busy, setBusy] = useState(false);
  const detail = (): ReportDetail =>
    kind === "busking"
      ? { genre, text: text.trim() || undefined }
      : kind === "popup"
        ? { text: text.trim() || undefined, ends: ends || undefined }
        : kind === "crowd"
          ? { level, wait: wait ? Math.min(180, Math.max(0, Number(wait) || 0)) : undefined }
          : { open };
  return (
    <section className={`${s.hud} ${s.reportPanel}`}>
      <header>
        <h4>📣 {T.title}</h4>
        <button onClick={onClose} aria-label="close">
          ✕
        </button>
      </header>
      <p className={s.meta}>{T.sub}</p>
      {demo && <p className={s.cmMsg}>🧪 {T.demo}</p>}
      {!canReport && !demo ? (
        <div className={s.cmGate}>
          <span>{T.needLoc}</span>
          <button className={s.primary} onClick={onLocate}>
            📍 {T.locBtn}
          </button>
        </div>
      ) : (
        <>
          <div className={s.rpKinds}>
            {REPORT_KINDS.map((k) => (
              <button key={k} className={kind === k ? s.on : ""} onClick={() => setKind(k)}>
                <span>{REPORT_ICON[k]}</span>
                <b>{T.kinds[k]}</b>
                <i>+{REPORT_XP[k]} XP</i>
              </button>
            ))}
          </div>
          <p className={s.rpHint}>{T.hints[kind]}</p>
          {nearPlace && (kind === "crowd" || kind === "status") && (
            <p className={s.meta}>
              📍 {T.near}: <b>{nearPlace}</b>
            </p>
          )}
          {kind === "busking" && (
            <>
              <div className={s.cmKinds}>
                {BUSKING_GENRES.map((g) => (
                  <button key={g} className={genre === g ? s.on : ""} onClick={() => setGenre(g)}>
                    {T.genres[g]}
                  </button>
                ))}
              </div>
              <input className={s.rpInput} value={text} maxLength={60} placeholder={T.phBusk} onChange={(e) => setText(e.target.value)} />
            </>
          )}
          {kind === "popup" && (
            <>
              <input className={s.rpInput} value={text} maxLength={60} placeholder={T.phPopup} onChange={(e) => setText(e.target.value)} />
              <label className={s.cmField}>
                {T.ends}
                <input className={s.rpInput} type="date" value={ends} onChange={(e) => setEnds(e.target.value)} />
              </label>
            </>
          )}
          {kind === "crowd" && (
            <>
              <div className={s.cmKinds}>
                {T.levels.map((l, i) => (
                  <button key={l} className={level === i ? s.on : ""} onClick={() => setLevel(i)}>
                    {CROWD_ICON[i]} {l}
                  </button>
                ))}
              </div>
              {level >= 2 && (
                <label className={s.cmCheck}>
                  {T.wait}
                  <input className={s.rpInput} style={{ width: 70 }} inputMode="numeric" value={wait} onChange={(e) => setWait(e.target.value.replace(/\D/g, "").slice(0, 3))} />
                  {T.min}
                </label>
              )}
            </>
          )}
          {kind === "status" && (
            <div className={s.cmKinds}>
              <button className={open ? s.on : ""} onClick={() => setOpen(true)}>
                🟢 {T.open}
              </button>
              <button className={!open ? s.on : ""} onClick={() => setOpen(false)}>
                ⚫ {T.closed}
              </button>
            </div>
          )}
          {weak && !demo && <p className={s.meta}>⚠️ {T.weak}</p>}
          <button
            className={`${s.primary} ${s.rpSend}`}
            disabled={busy || (weak && !demo)}
            onClick={async () => {
              setBusy(true);
              const ok = await onSubmit(kind, detail());
              setBusy(false);
              if (ok) onClose();
            }}
          >
            📣 {T.send} · +{REPORT_XP[kind]} XP
          </button>
        </>
      )}
    </section>
  );
}

export function ReportCard({
  locale,
  r,
  distance,
  onVote,
  onClose,
}: {
  locale: Locale;
  r: LiveReport;
  distance: number | null;
  onVote: (v: 1 | -1) => void;
  onClose: () => void;
}) {
  const T = RTX[locale];
  const live = r.kind === "busking";
  return (
    <section className={`${s.hud} ${s.reportCard} ${live ? s.reportLive : ""}`}>
      <button className={s.rcClose} onClick={onClose} aria-label="close">
        ✕
      </button>
      <h4>
        {reportIcon(r)} {T.kinds[r.kind]}
        {live && <span className={s.liveDot}>LIVE</span>}
      </h4>
      <p className={s.rcMain}>{reportLabel(r, T)}</p>
      {r.detail.text && r.kind === "busking" && <p>{r.detail.text}</p>}
      {r.detail.ends && (
        <p className={s.meta}>
          ~{r.detail.ends} {T.until}
        </p>
      )}
      <p className={s.meta}>
        🕒 {agoText(r.created_at, T)} {T.reported}
        {r.up > 0 && ` · ✅ ${T.confirms} ${r.up}${T.people}`}
        {distance != null && ` · 📍 ${distance < 1000 ? `${Math.round(distance)}m` : `${(distance / 1000).toFixed(1)}km`}`}
      </p>
      <div className={s.cmRow}>
        <button className={s.primary} onClick={() => onVote(1)}>
          {live ? T.stillOn : T.yes} +5 XP
        </button>
        <button onClick={() => onVote(-1)}>{live ? T.ended : T.no}</button>
      </div>
    </section>
  );
}
