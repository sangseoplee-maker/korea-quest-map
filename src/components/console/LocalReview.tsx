"use client";
// 관리자: 로컬 가이드 신청 확인 + 정보 기여자가 올린 동네 정보 확인 (migrations/…_local_guides.sql)
import { useCallback, useEffect, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { AREAS } from "@/lib/areas";
import { flag } from "@/lib/account";
import { TIP_ICON, type MyTip } from "@/lib/localTips";
import { LG_TX } from "../LocalGuide";
import c from "./console.module.css";

interface GuideRow {
  id: string;
  username: string | null;
  nickname: string | null;
  country: string | null;
  resident: string | null;
  home_areas: string[];
  guide_areas: string[];
  guide_intro: string | null;
  guide_status: "pending" | "approved" | "rejected";
  guide_note: string | null;
  guide_at: string | null;
  tips: number;
}
type TipRow = MyTip & { author: string; author_name: string; author_flag: string; reports: number };
const ST = { pending: "확인 기다림", approved: "승인", rejected: "돌려보냄" };
const areaKo = (id: string) => AREAS.find((a) => a.id === id)?.name.ko ?? id;
const day = (d: string | null) => (d ? new Date(d).toLocaleDateString("ko-KR") : "");

export default function LocalReview({ db, onChange }: { db: SupabaseClient; onChange: () => void }) {
  const [guides, setGuides] = useState<GuideRow[] | null>(null);
  const [tips, setTips] = useState<TipRow[] | null>(null);
  const [show, setShow] = useState<TipRow["status"]>("pending");
  const [msg, setMsg] = useState("");
  const load = useCallback(async () => {
    const [a, b] = await Promise.all([
      db.rpc("admin_guides"),
      db.from("local_tips").select("*").eq("status", show).order("created_at", { ascending: show === "pending" }).limit(100),
    ]);
    if (a.error || b.error) setMsg("동네 정보 표가 서버에 아직 없거나 권한이 없어요 (migrations의 local_guides 반영 필요)");
    setGuides((a.data as GuideRow[] | null) ?? []);
    setTips((b.data as TipRow[] | null) ?? []);
  }, [db, show]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 목록
    void load();
  }, [load]);
  const act = async (fn: string, args: Record<string, unknown>) => {
    setMsg("");
    const { error } = await db.rpc(fn, args);
    if (error) setMsg(error.message);
    void load();
    onChange();
  };
  const no = (fn: string, args: Record<string, unknown>) => {
    const why = window.prompt("돌려보내는 이유를 적어 주세요. 쓴 사람에게 그대로 보여요.");
    if (why !== null) void act(fn, { ...args, p_ok: false, p_reason: why.trim() || null });
  };
  return (
    <>
      <div className={c.card}>
        <p className={c.hint}>
          <b>로컬 가이드</b>로 승인하면 신청한 지역에 쓰는 글이 확인 없이 바로 실리고 이름 옆에 배지가 붙어요. <b>정보 기여자</b>의 글은 여기서 승인해야 보여요. 틀린 정보·광고·남의 글을 옮긴 것은 이유를 적어 돌려보내 주세요. 돌려보낸 글은 90일 뒤 지워져요.
        </p>
        {msg && <p className={`${c.hint} ${c.warn}`}>⚠️ {msg}</p>}
      </div>
      <h2>🧭 로컬 가이드 신청</h2>
      {guides?.length === 0 && <p className={c.hint}>신청이 없어요.</p>}
      {guides?.map((u) => (
        <div key={u.id} className={c.card}>
          <div className={c.split}>
            <div>
              <h3>
                {flag(u.country ?? "")} {u.nickname || u.username || "(이름 없음)"} <small>@{u.username ?? "?"}</small>
                <span className={`${c.badge} ${c[u.guide_status] ?? ""}`}>{ST[u.guide_status]}</span>
              </h3>
              <div className={c.meta}>
                신청 지역: {u.home_areas.map(areaKo).join(", ") || "없음"}
                {u.guide_areas.length > 0 && (
                  <>
                    <br />
                    승인된 지역: {u.guide_areas.map(areaKo).join(", ")}
                  </>
                )}
                <br />
                소개: {u.guide_intro || "(적지 않음)"}
                <br />
                {u.resident && `${u.resident === "local" ? "거주자" : "여행자"} · `}실린 글 {u.tips} · {day(u.guide_at)}
                {u.guide_note && ` · 이유: ${u.guide_note}`}
              </div>
            </div>
            <div className={c.row}>
              {u.guide_status !== "approved" && (
                <button className={c.btnPrimary} disabled={!u.home_areas.length} onClick={() => act("review_guide", { p_user: u.id, p_ok: true, p_reason: null })}>
                  승인
                </button>
              )}
              {u.guide_status !== "rejected" && (
                <button className={c.btnDanger} onClick={() => no("review_guide", { p_user: u.id })}>
                  {u.guide_status === "approved" ? "승인 취소" : "돌려보내기"}
                </button>
              )}
            </div>
          </div>
        </div>
      ))}
      <h2>🏡 동네 정보</h2>
      <div className={c.tabs}>
        {(["pending", "approved", "rejected"] as const).map((k) => (
          <button key={k} className={show === k ? c.on : ""} onClick={() => setShow(k)}>
            {ST[k]}
          </button>
        ))}
      </div>
      {tips?.length === 0 && <p className={c.hint}>글이 없어요.</p>}
      {tips?.map((t) => (
        <div key={t.id} className={c.card}>
          <div className={c.split}>
            <div>
              <h3>
                {TIP_ICON[t.kind]} {t.title}
                {t.hidden && <span className={`${c.badge} ${c.rejected}`}>신고로 가려짐</span>}
              </h3>
              <div className={c.meta} style={{ whiteSpace: "pre-line" }}>
                {t.body}
              </div>
              <div className={c.meta}>
                {LG_TX.ko.kinds[t.kind]} · {areaKo(t.area)}
                {t.place && ` · 📍 ${t.place}${t.place_id ? "" : " (직접 적음)"}`} · {flag(t.author_flag)} {t.author_name} · {t.lang} · {day(t.created_at)}
                {t.reports > 0 && ` · 신고 ${t.reports}`}
                {t.reject_reason && ` · 이유: ${t.reject_reason}`}
              </div>
            </div>
            <div className={c.row}>
              {t.status !== "approved" && (
                <button className={c.btnPrimary} onClick={() => act("review_tip", { p_id: t.id, p_ok: true, p_reason: null })}>
                  승인
                </button>
              )}
              {t.status !== "rejected" && (
                <button className={c.btnDanger} onClick={() => no("review_tip", { p_id: t.id })}>
                  돌려보내기
                </button>
              )}
            </div>
          </div>
        </div>
      ))}
    </>
  );
}
