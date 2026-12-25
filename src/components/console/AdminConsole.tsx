"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { Session, SupabaseClient } from "@supabase/supabase-js";
import { sb, signOut, watchSession } from "@/lib/account";
import { AREAS } from "@/lib/areas";
import { BIZ_CAT_LABEL, BIZ_ICON, bizCheck, type Coupon, type Merchant, type Txt } from "@/lib/biz";
import { distM, geocode, type LL, type PinCheck } from "@/lib/pinCheck";
import PinPicker from "./PinPicker";
import EmailLogin from "./EmailLogin";
import LocalReview from "./LocalReview";
import c from "./console.module.css";

type Tab = "merchants" | "coupons" | "notice" | "log" | "reports" | "local" | "users" | "audit";
const STATUS: Record<string, string> = { pending: "심사 중", approved: "승인", rejected: "반려", suspended: "정지", ended: "종료", sent: "발송됨", draft: "임시" };
const areaName = (id: string | null) => (id ? (AREAS.find((a) => a.id === id)?.name.ko ?? id) : "지도 밖");

interface NoticeRow {
  id: number;
  kind: "info" | "ad";
  area: string | null;
  title: Txt;
  body: Txt;
  status: string;
  send_after: string;
  sent_at: string | null;
  sent_count: number;
}

/** 운영자 페이지: 가맹점·쿠폰 심사, 정보성 소식 발송, 통계 */
export default function AdminConsole() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [admin, setAdmin] = useState<boolean | null>(null);
  const [role, setRole] = useState<"owner" | "admin" | null>(null);
  const [tab, setTab] = useState<Tab>("merchants");
  const [stats, setStats] = useState<Record<string, number> | null>(null);
  const [client, setClient] = useState<SupabaseClient | null>(null);

  useEffect(() => {
    let off: (() => void) | undefined;
    sb().then(setClient);
    watchSession(setSession).then((u) => (off = u));
    return () => off?.();
  }, []);
  const loadStats = useCallback(async () => {
    if (!client) return;
    const { data } = await client.rpc("admin_stats");
    setStats(data as Record<string, number>);
  }, [client]);
  useEffect(() => {
    if (!session || !client) return;
    client.rpc("is_admin").then(({ data }) => {
      setAdmin(!!data);
      if (data) {
        void loadStats();
        void client.rpc("my_account").then(({ data: a }) => setRole((a as { admin?: "owner" | "admin" } | null)?.admin ?? "admin"));
      }
    });
  }, [session, client, loadStats]);

  return (
    <main className={c.page}>
      <div className={c.wrap}>
        <div className={c.top}>
          <h1>🛠️ 관리자 · Seoul Quest Map</h1>
          <span>
            <Link href="/">← 지도로</Link>
            {session && (
              <>
                {" · "}
                <a href="#" onClick={(e) => (e.preventDefault(), signOut())}>
                  로그아웃
                </a>
              </>
            )}
          </span>
        </div>
        {session === undefined ? (
          <p className={c.hint}>불러오는 중…</p>
        ) : !session ? (
          <EmailLogin title="관리자 로그인" hint="관리자로 등록된 계정의 아이디와 비밀번호로 로그인하세요." allowSignup={false} />
        ) : admin === null ? (
          <p className={c.hint}>권한 확인 중…</p>
        ) : !admin ? (
          <div className={c.card}>
            <h2>관리자 권한이 없어요</h2>
            <p className={c.hint}>
              {session.user.email} 계정은 관리자가 아니에요. 운영자에게 이 계정을 관리자로 등록해 달라고 요청하세요.
              <br />
              계정 ID: <code>{session.user.id}</code>
            </p>
          </div>
        ) : (
          client && (
            <>
              {stats && (
                <div className={c.stats}>
                  <Stat n={stats.users} label="전체 회원" />
                  <Stat n={stats.users_user ?? 0} label="일반 회원" />
                  <Stat n={stats.users_merchant ?? 0} label="가맹점 회원" />
                  <Stat n={stats.new_users_7d ?? 0} label="최근 7일 가입" />
                  <Stat n={stats.subs_info} label="정보 알림 구독" />
                  <Stat n={stats.subs_ads} label="광고 알림 동의" />
                  <Stat n={stats.merchants_pending} label="가맹점 심사 대기" />
                  <Stat n={stats.locations_pending ?? 0} label="위치 변경 요청" />
                  <Stat n={stats.merchants_approved} label="승인된 가맹점" />
                  <Stat n={stats.coupons_pending} label="쿠폰 심사 대기" />
                  <Stat n={stats.presence_now} label="지금 공유 중인 여행자" />
                  <Stat n={stats.reports_open ?? 0} label="처리할 신고" />
                  <Stat n={stats.guides_pending ?? 0} label="가이드 신청" />
                  <Stat n={stats.tips_pending ?? 0} label="확인할 동네 정보" />
                  <Stat n={stats.posts_7d ?? 0} label="최근 7일 게시글" />
                  <Stat n={stats.live_reports_now ?? 0} label="지금 현장 제보" />
                </div>
              )}
              <div className={c.tabs}>
                {(
                  [
                    ["merchants", "🏪 가맹점 심사"],
                    ["coupons", "🎟️ 쿠폰 심사"],
                    ["notice", "📢 소식 보내기"],
                    ["log", "📜 발송 기록"],
                    ["reports", "🚩 커뮤니티 신고"],
                    ["local", "🏡 동네 정보·가이드"],
                    ["users", "👥 회원 관리"],
                    ["audit", "🗂️ 관리 기록"],
                  ] as [Tab, string][]
                ).map(([k, l]) => (
                  <button key={k} className={tab === k ? c.on : ""} onClick={() => setTab(k)}>
                    {l}
                  </button>
                ))}
              </div>
              {tab === "merchants" && <Merchants db={client} onChange={loadStats} />}
              {tab === "coupons" && <Coupons db={client} onChange={loadStats} />}
              {tab === "notice" && <NoticeForm db={client} onSent={() => setTab("log")} />}
              {tab === "log" && <NoticeLog db={client} />}
              {tab === "reports" && <Reports db={client} />}
              {tab === "local" && <LocalReview db={client} onChange={loadStats} />}
              {tab === "users" && <Users db={client} me={session.user.id} owner={role === "owner"} onChange={loadStats} />}
              {tab === "audit" && <Audit db={client} />}
            </>
          )
        )}
      </div>
    </main>
  );
}

function Stat({ n, label }: { n: number; label: string }) {
  return (
    <div className={c.stat}>
      <b>{n ?? 0}</b>
      <span>{label}</span>
    </div>
  );
}

const SRC_LABEL: Record<string, string> = { pin: "지도에서 직접", gps: "가게 안 GPS", link: "지도 링크", addr: "주소 검색" };

function Merchants({ db, onChange }: { db: SupabaseClient; onChange: () => void }) {
  const [filter, setFilter] = useState<"pending" | "loc" | "approved" | "rejected" | "all">("pending");
  const [rows, setRows] = useState<Merchant[]>([]);
  const [reason, setReason] = useState<Record<string, string>>({});
  const load = useCallback(async () => {
    let q = db.from("merchants").select("*").order("created_at", { ascending: false }).limit(200);
    if (filter === "loc") q = q.not("loc_req", "is", null);
    else if (filter !== "all") q = q.eq("status", filter);
    const { data } = await q;
    setRows((data as Merchant[]) ?? []);
  }, [db, filter]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 목록
    void load();
  }, [load]);
  const done = () => {
    void load();
    onChange();
  };
  return (
    <>
      <div className={c.tabs}>
        {(["pending", "loc", "approved", "rejected", "all"] as const).map((k) => (
          <button key={k} className={filter === k ? c.on : ""} onClick={() => setFilter(k)}>
            {k === "all" ? "전체" : k === "loc" ? "📍 위치 변경" : STATUS[k]}
          </button>
        ))}
      </div>
      {rows.length === 0 && <p className={c.hint}>없어요.</p>}
      {rows.map((m) => (
        <MerchantReview key={m.id} m={m} db={db} reason={reason[m.id] ?? ""} setReason={(v) => setReason({ ...reason, [m.id]: v })} onDone={done} reload={load} />
      ))}
    </>
  );
}

/** 가맹점 한 곳 심사: 정보 + 지도에서 위치 확인·바로잡기 */
function MerchantReview({
  m, db, reason, setReason, onDone, reload,
}: { m: Merchant; db: SupabaseClient; reason: string; setReason: (v: string) => void; onDone: () => void; reload: () => void }) {
  const req = m.loc_req;
  const start: LL = req ? [req.lat, req.lon] : [m.lat, m.lon];
  const [open, setOpen] = useState(false);
  const [ll, setLl] = useState<LL>(start);
  const [chk, setChk] = useState<PinCheck | null>(null);
  const [addrLL, setAddrLL] = useState<LL | null>(null);
  const [err, setErr] = useState("");
  const moved = Math.round(distM(ll, start));
  const info = req ? req.info : m.loc_info;
  const canApprove = open && !!chk?.areaId;

  const lookAddr = async () => {
    if (!m.address) return;
    const r = await geocode(m.address);
    if (r[0]) setAddrLL([r[0].lat, r[0].lon]);
    else setErr("주소 검색 결과가 없어요. 카카오맵·로드뷰로 대조해 주세요.");
  };
  const review = async (ok: boolean) => {
    setErr("");
    const { error } = await db.rpc("review_merchant", ok
      ? { p_id: m.id, p_approve: true, p_reason: null, p_lat: ll[0], p_lon: ll[1], p_area: chk?.areaId }
      : { p_id: m.id, p_approve: false, p_reason: reason || null });
    if (error) setErr(error.message);
    else onDone();
  };
  const reviewLoc = async (ok: boolean) => {
    setErr("");
    const { error } = await db.rpc("review_location", ok ? { p_id: m.id, p_ok: true, p_lat: ll[0], p_lon: ll[1], p_area: chk?.areaId } : { p_id: m.id, p_ok: false });
    if (error) setErr(error.message);
    else onDone();
  };

  return (
    <div className={c.card}>
      <h3>
        {BIZ_ICON[m.category]} {m.name.ko || m.biz_name} {m.name.en && <small>· {m.name.en}</small>}
        <span className={`${c.badge} ${c[m.status]}`}>{STATUS[m.status]}</span>
        {req && <span className={`${c.badge} ${c.pending}`}>📍 위치 변경 요청</span>}
      </h3>
      <div className={c.meta}>
        {BIZ_CAT_LABEL[m.category]} · {areaName(m.area)} · 상호 {m.biz_name} · 사업자 {m.biz_no}
        <br />
        사업자 확인:{" "}
        {m.biz_check
          ? m.biz_check.state === "active"
            ? "✅ 계속사업자"
            : m.biz_check.state === "unchecked"
              ? "⏳ 자동확인 키 미설정 — 직접 확인 필요"
              : `⚠️ ${m.biz_check.b_stt || m.biz_check.tax_type || m.biz_check.state}`
          : "아직 안 함"}{" "}
        <a href="#" onClick={(e) => (e.preventDefault(), bizCheck(m.id).then(reload))}>
          다시 확인
        </a>
        <br />
        {m.address} · {m.phone}
        <br />
        핀 근거: {info ? `${SRC_LABEL[info.src] ?? info.src}${info.gps_acc ? ` (GPS ±${info.gps_acc}m)` : ""} · ${info.in_building ? "관광지도 건물 안" : "관광지도 건물 윤곽 밖"}${info.geo_dist != null ? ` · 주소와 ${info.geo_dist}m` : ""}` : "기록 없음"}
        {m.loc_checked_at && ` · 위치 확인 ${new Date(m.loc_checked_at).toLocaleDateString("ko-KR")}`}
        {m.description.ko && (
          <>
            <br />
            {m.description.ko}
          </>
        )}
        {m.reject_reason && <span className={c.warn}> · 반려 사유: {m.reject_reason}</span>}
      </div>
      <div className={c.row}>
        <button className={open ? c.btnPrimary : c.btn} onClick={() => setOpen(!open)}>
          📍 지도에서 위치 확인 {open ? "접기" : ""}
        </button>
        {open && m.address && (
          <button className={c.btn} onClick={lookAddr}>
            🔎 주소 위치 겹쳐 보기
          </button>
        )}
        {open && moved > 0 && (
          <button className={c.btn} onClick={() => setLl(start)}>
            ↩ 사장님 핀으로 되돌리기 ({moved}m 옮김)
          </button>
        )}
      </div>
      {open && (
        <>
          <PinPicker value={ll} onChange={setLl} refs={{ addr: addrLL, old: req ? [m.lat, m.lon] : null }} onCheck={setChk} height={380} />
          <p className={c.hint}>
            로드뷰로 간판·입구를 확인하고, 다르면 핀을 끌어 바로잡은 뒤 승인하세요. 승인하면 지금 보이는 핀 좌표로 지도에 올라가요.
          </p>
        </>
      )}
      <div className={c.row}>
        {req ? (
          <>
            <button className={c.btnPrimary} disabled={!canApprove} onClick={() => reviewLoc(true)} title={canApprove ? "" : "지도에서 위치를 먼저 확인하세요"}>
              위치 변경 승인
            </button>
            <button className={c.btnDanger} onClick={() => reviewLoc(false)}>
              위치 변경 거절
            </button>
          </>
        ) : (
          m.status !== "approved" && (
            <button className={c.btnPrimary} disabled={!canApprove} onClick={() => review(true)} title={canApprove ? "" : "지도에서 위치를 먼저 확인하세요"}>
              승인{moved > 0 ? ` (핀 ${moved}m 바로잡아서)` : ""}
            </button>
          )
        )}
        <input className={c.btn} placeholder="반려·정지 사유" value={reason} onChange={(e) => setReason(e.target.value)} />
        <button className={c.btnDanger} onClick={() => review(false)}>
          {m.status === "approved" ? "승인 취소" : "반려"}
        </button>
      </div>
      {!open && !req && m.status !== "approved" && <p className={c.hint}>승인하려면 먼저 ‘지도에서 위치 확인’을 열어 핀을 확인하세요.</p>}
      {open && chk && !chk.areaId && <p className={`${c.hint} ${c.warn}`}>핀이 관광지도 지역 밖이라 승인해도 지도에 보이지 않아요.</p>}
      {err && <p className={`${c.hint} ${c.warn}`}>{err}</p>}
    </div>
  );
}

function Coupons({ db, onChange }: { db: SupabaseClient; onChange: () => void }) {
  const [rows, setRows] = useState<(Coupon & { merchants: Pick<Merchant, "biz_name" | "name" | "area" | "category"> })[]>([]);
  const [reason, setReason] = useState<Record<number, string>>({});
  const load = useCallback(async () => {
    const { data } = await db
      .from("coupons")
      .select("*, merchants(biz_name, name, area, category)")
      .eq("status", "pending")
      .order("created_at")
      .limit(100);
    setRows((data as typeof rows) ?? []);
  }, [db]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 목록
    void load();
  }, [load]);
  const review = async (id: number, ok: boolean) => {
    await db.rpc("review_coupon", { p_id: id, p_approve: ok, p_reason: reason[id] || null });
    void load();
    onChange();
  };
  return (
    <>
      {rows.length === 0 && <p className={c.hint}>심사할 쿠폰이 없어요.</p>}
      {rows.map((cp) => (
        <div key={cp.id} className={c.card}>
          <h3>
            🎟️ {cp.title.ko} {cp.title.en && <small>· {cp.title.en}</small>}
          </h3>
          <div className={c.meta}>
            {cp.merchants?.name?.ko || cp.merchants?.biz_name} · {areaName(cp.merchants?.area ?? null)} · {cp.valid_from} ~ {cp.valid_to}
            <br />
            {cp.body.ko} {cp.body.en && `/ ${cp.body.en}`}
            {cp.want_push && (
              <>
                <br />
                📣 광고 알림 요청 — 승인하면 이 지역의 광고 수신 동의자에게 낮 시간에 (광고) 표시로 발송돼요.
              </>
            )}
            {(cp.quantity ?? 0) > 0 && (
              <>
                <br />
                🎁 지도에 {cp.quantity}장 뿌리기 (가게 주변 {cp.drop_radius}m) — 승인하면 바로 지도에 선물 상자로 나타나요.
              </>
            )}
          </div>
          <div className={c.row}>
            <button className={c.btnPrimary} onClick={() => review(cp.id, true)}>
              승인{cp.want_push ? " + 알림 발송" : ""}
            </button>
            <input className={c.btn} placeholder="반려 사유" value={reason[cp.id] ?? ""} onChange={(e) => setReason({ ...reason, [cp.id]: e.target.value })} />
            <button className={c.btnDanger} onClick={() => review(cp.id, false)}>
              반려
            </button>
          </div>
        </div>
      ))}
    </>
  );
}

function NoticeForm({ db, onSent }: { db: SupabaseClient; onSent: () => void }) {
  const [f, setF] = useState({ area: "", ko: "", en: "", zh: "", ja: "", bko: "", ben: "", bzh: "", bja: "", url: "", when: "" });
  const [msg, setMsg] = useState("");
  const set = (p: Partial<typeof f>) => setF({ ...f, ...p });
  const pick = (a: Record<string, string>) => Object.fromEntries(Object.entries(a).filter(([, v]) => v.trim()));
  return (
    <div className={c.card}>
      <h2>📢 정보성 소식 보내기</h2>
      <p className={c.hint}>
        우리가 직접 만든 순수 정보만 보내요 (축제·날씨·교통·안전·추천 코스 등). 광고·쿠폰은 여기서 보내지 말고 가맹점 쿠폰 심사로만 보내요. 정보 알림을 켠 사람에게만 가요.
      </p>
      <div className={c.grid}>
        <label className={c.field}>
          대상 지역
          <select value={f.area} onChange={(e) => set({ area: e.target.value })}>
            <option value="">서울 전체</option>
            {AREAS.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name.ko}
              </option>
            ))}
          </select>
        </label>
        <label className={c.field}>
          보낼 시각 (비우면 바로, 15분 안에)
          <input type="datetime-local" value={f.when} onChange={(e) => set({ when: e.target.value })} />
        </label>
        <label className={c.field}>
          누르면 열 주소 (선택)
          <input value={f.url} onChange={(e) => set({ url: e.target.value })} placeholder="https://…" />
        </label>
      </div>
      <div className={c.grid} style={{ marginTop: 10 }}>
        {(["ko", "en", "zh", "ja"] as const).map((l) => (
          <div key={l}>
            <label className={c.field}>
              제목 ({l}){l === "ko" ? " *" : ""}
              <input value={f[l]} maxLength={60} onChange={(e) => set({ [l]: e.target.value })} />
            </label>
            <label className={c.field} style={{ marginTop: 6 }}>
              내용 ({l})
              <textarea
                value={f[`b${l}` as "bko"]}
                maxLength={160}
                onChange={(e) => set({ [`b${l}`]: e.target.value } as Partial<typeof f>)}
              />
            </label>
          </div>
        ))}
      </div>
      <p className={c.hint}>번역이 빈 언어는 영어(없으면 한국어)로 나가요.</p>
      <div className={c.row}>
        <button
          className={c.btnPrimary}
          disabled={!f.ko.trim()}
          onClick={async () => {
            const { error } = await db.from("notices").insert({
              kind: "info",
              area: f.area || null,
              title: pick({ ko: f.ko, en: f.en, zh: f.zh, ja: f.ja }),
              body: pick({ ko: f.bko, en: f.ben, zh: f.bzh, ja: f.bja }),
              url: f.url.trim() || null,
              status: "approved",
              send_after: f.when ? new Date(f.when).toISOString() : new Date().toISOString(),
            });
            if (error) setMsg(error.message);
            else onSent();
          }}
        >
          발송 예약
        </button>
      </div>
      {msg && <p className={`${c.hint} ${c.warn}`}>{msg}</p>}
    </div>
  );
}

function NoticeLog({ db }: { db: SupabaseClient }) {
  const [rows, setRows] = useState<NoticeRow[]>([]);
  const load = useCallback(async () => {
    const { data } = await db.from("notices").select("*").order("id", { ascending: false }).limit(50);
    setRows((data as NoticeRow[]) ?? []);
  }, [db]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 목록
    void load();
  }, [load]);
  return (
    <>
      {rows.length === 0 && <p className={c.hint}>아직 보낸 알림이 없어요.</p>}
      {rows.map((n) => (
        <div key={n.id} className={c.card}>
          <div className={c.split}>
            <div>
              <h3>
                {n.kind === "ad" ? "🎟️ (광고) " : "📢 "}
                {n.title.ko || n.title.en}
                <span className={`${c.badge} ${c[n.status] ?? ""}`}>{STATUS[n.status] ?? n.status}</span>
              </h3>
              <div className={c.meta}>
                {areaName(n.area) === "지도 밖" ? "서울 전체" : areaName(n.area)} · 예약 {new Date(n.send_after).toLocaleString("ko-KR")}
                {n.sent_at && ` · 발송 ${new Date(n.sent_at).toLocaleString("ko-KR")} · ${n.sent_count}명`}
                <br />
                {n.body.ko || n.body.en}
              </div>
            </div>
            {n.status === "approved" && (
              <button
                className={c.btnDanger}
                onClick={async () => {
                  await db.from("notices").update({ status: "rejected" }).eq("id", n.id);
                  void load();
                }}
              >
                발송 취소
              </button>
            )}
          </div>
        </div>
      ))}
    </>
  );
}

interface ReportRow {
  kind: "post" | "comment" | "activity" | "message" | "tip";
  target: number;
  n: number;
  reasons: string[] | null;
  preview: string | null;
  author: string | null;
  author_name: string | null;
  hidden: boolean | null;
  last_at: string;
}
const KIND_KO = { post: "게시글", comment: "댓글", activity: "모임", message: "대화 메시지", tip: "동네 정보" };

/** 커뮤니티 신고 처리: 3건이면 이미 자동으로 숨겨져 있음. 관리자가 숨김 유지/복구, 이용 정지 결정 */
function Reports({ db }: { db: SupabaseClient }) {
  const [rows, setRows] = useState<ReportRow[] | null>(null);
  const load = useCallback(async () => {
    const { data } = await db.rpc("mod_queue");
    setRows((data as ReportRow[]) ?? []);
  }, [db]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 목록
    void load();
  }, [load]);
  const decide = async (r: ReportRow, hide: boolean) => {
    await db.rpc("mod_decide", { p_kind: r.kind, p_target: r.target, p_hide: hide });
    void load();
  };
  return (
    <>
      <p className={c.hint}>
        신고가 3건 쌓이면 자동으로 숨겨져요. 내용을 보고 <b>숨김</b>(규칙 위반) 또는 <b>문제없음</b>(다시 보이기)을 골라 주세요. 반복 위반자는 <b>이용 정지</b>하면 글쓰기·참가·대화를 못 해요. 메시지는 신고된 것만 볼 수 있어요.
      </p>
      {rows && rows.length === 0 && <p className={c.hint}>처리할 신고가 없어요. 👍</p>}
      {rows?.map((r) => (
        <div key={`${r.kind}-${r.target}`} className={c.card}>
          <div className={c.split}>
            <div>
              <h3>
                🚩 {KIND_KO[r.kind]} #{r.target} · 신고 {r.n}건
                {r.hidden && <span className={`${c.badge} ${c.rejected ?? ""}`}>숨겨짐</span>}
              </h3>
              <div className={c.meta}>
                작성자: {r.author_name ?? "?"} · 최근 신고 {new Date(r.last_at).toLocaleString("ko-KR")}
                <br />
                <q>{r.preview ?? "(삭제됨)"}</q>
                {r.reasons?.length ? (
                  <>
                    <br />
                    신고 이유: {r.reasons.join(" / ")}
                  </>
                ) : null}
              </div>
            </div>
            <div className={c.row}>
              <button className={c.btnDanger} onClick={() => decide(r, true)}>
                숨김
              </button>
              <button className={c.btn} onClick={() => decide(r, false)}>
                문제없음
              </button>
              {r.author && (
                <button
                  className={c.btnDanger}
                  onClick={async () => {
                    const why = window.prompt(`${r.author_name} 님을 커뮤니티 이용 정지할까요? 이유를 적어 주세요.`);
                    if (why === null) return;
                    await db.rpc("mod_ban", { p_user: r.author, p_ban: true, p_reason: why });
                    await decide(r, true);
                  }}
                >
                  이용 정지
                </button>
              )}
            </div>
          </div>
        </div>
      ))}
    </>
  );
}

interface UserRow {
  id: string;
  username: string | null;
  nickname: string | null;
  account_type: "user" | "merchant";
  country: string | null;
  resident: string | null;
  created_at: string;
  last_sign_in_at: string | null;
  banned: boolean;
  admin_role: "owner" | "admin" | null;
  merchants: number;
  posts: number;
}
const TYPE_KO = { user: "일반", merchant: "가맹점" };
const ROLE_KO = { owner: "총괄 관리자", admin: "관리자" };
const ERR_KO: Record<string, string> = {
  forbidden: "권한이 없어요",
  last_owner: "마지막 총괄 관리자는 내릴 수 없어요. 먼저 다른 사람을 총괄 관리자로 정해 주세요",
  is_admin: "관리자 계정은 먼저 관리자에서 내린 뒤 지울 수 있어요",
};
const errKo = (m: string) => ERR_KO[Object.keys(ERR_KO).find((k) => m.includes(k)) ?? ""] ?? m;

/** 회원 관리: 일반·가맹점 구분, 계정 종류 바꾸기, 관리자 임명(총괄만), 이용 정지, 탈퇴 처리 */
function Users({ db, me, owner, onChange }: { db: SupabaseClient; me: string; owner: boolean; onChange: () => void }) {
  const [q, setQ] = useState("");
  const [type, setType] = useState<"" | "user" | "merchant">("");
  const [rows, setRows] = useState<UserRow[] | null>(null);
  const [msg, setMsg] = useState("");
  const load = useCallback(async () => {
    const { data, error } = await db.rpc("admin_users", { p_q: q.trim() || null, p_type: type || null, p_limit: 100, p_offset: 0 });
    if (error) setMsg(errKo(error.message));
    setRows((data as UserRow[]) ?? []);
  }, [db, q, type]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 목록
    void load();
  }, [load]);
  const act = async (fn: string, args: Record<string, unknown>) => {
    setMsg("");
    const { error } = await db.rpc(fn, args);
    if (error) setMsg(errKo(error.message));
    void load();
    onChange();
  };
  return (
    <>
      <div className={c.card}>
        <div className={c.row} style={{ marginTop: 0 }}>
          <input placeholder="아이디·이름 검색" value={q} onChange={(e) => setQ(e.target.value)} />
          {(["", "user", "merchant"] as const).map((t) => (
            <button key={t || "all"} className={type === t ? c.btnPrimary : c.btn} onClick={() => setType(t)}>
              {t ? TYPE_KO[t] : "전체"}
            </button>
          ))}
        </div>
        <p className={c.hint}>
          일반 회원은 지도 앱에서, 가맹점 회원은 사장님 페이지에서 가입해요. 가맹점 회원은 가게·쿠폰을 등록할 수 있고 커뮤니티 글쓰기는 못 해요. 관리자 임명·해제는 총괄 관리자만 할 수 있어요.
        </p>
        {msg && <p className={`${c.hint} ${c.warn}`}>⚠️ {msg}</p>}
      </div>
      {rows && rows.length === 0 && <p className={c.hint}>찾는 회원이 없어요.</p>}
      {rows?.map((u) => (
        <div key={u.id} className={c.card}>
          <div className={c.split}>
            <div>
              <h3>
                {u.nickname || u.username || "(이름 없음)"} <small>@{u.username ?? "?"}</small>
                <span className={c.badge}>{TYPE_KO[u.account_type]}</span>
                {u.admin_role && <span className={`${c.badge} ${c.approved}`}>{ROLE_KO[u.admin_role]}</span>}
                {u.banned && <span className={`${c.badge} ${c.rejected}`}>커뮤니티 정지</span>}
              </h3>
              <div className={c.meta}>
                가입 {new Date(u.created_at).toLocaleDateString("ko-KR")}
                {u.last_sign_in_at && ` · 최근 로그인 ${new Date(u.last_sign_in_at).toLocaleDateString("ko-KR")}`}
                {u.country && ` · ${u.country}`}
                {u.resident && ` · ${u.resident === "local" ? "거주자" : "여행자"}`} · 가게 {u.merchants} · 글 {u.posts}
              </div>
            </div>
            <div className={c.row}>
              {u.account_type === "user" ? (
                <button className={c.btn} onClick={() => act("admin_set_account_type", { p_user: u.id, p_type: "merchant" })}>
                  가맹점으로
                </button>
              ) : (
                <button
                  className={c.btn}
                  onClick={() => window.confirm("일반 회원으로 바꾸면 이 계정의 가게가 모두 정지돼요. 바꿀까요?") && act("admin_set_account_type", { p_user: u.id, p_type: "user" })}
                >
                  일반으로
                </button>
              )}
              <button
                className={u.banned ? c.btn : c.btnDanger}
                onClick={() => {
                  if (u.banned) return act("mod_ban", { p_user: u.id, p_ban: false, p_reason: null });
                  const why = window.prompt("커뮤니티 이용 정지 이유를 적어 주세요.");
                  if (why !== null) void act("mod_ban", { p_user: u.id, p_ban: true, p_reason: why });
                }}
              >
                {u.banned ? "정지 풀기" : "이용 정지"}
              </button>
              {owner && u.id !== me && (
                <select
                  value={u.admin_role ?? ""}
                  onChange={(e) => {
                    const r = e.target.value || null;
                    if (window.confirm(r ? `${ROLE_KO[r as "owner" | "admin"]}로 정할까요?` : "관리자에서 내릴까요?")) void act("admin_set_admin", { p_user: u.id, p_role: r, p_note: null });
                  }}
                >
                  <option value="">관리자 아님</option>
                  <option value="admin">관리자</option>
                  <option value="owner">총괄 관리자</option>
                </select>
              )}
              {!u.admin_role && (
                <button
                  className={c.btnDanger}
                  onClick={() => {
                    const why = window.prompt(`@${u.username} 계정을 지울까요? 되돌릴 수 없어요. 이유를 적어 주세요.`);
                    if (why !== null) void act("admin_delete_user", { p_user: u.id, p_reason: why });
                  }}
                >
                  탈퇴 처리
                </button>
              )}
            </div>
          </div>
        </div>
      ))}
    </>
  );
}

interface AuditRow {
  id: number;
  admin: string | null;
  action: string;
  target: string | null;
  detail: Record<string, unknown> | null;
  at: string;
}

/** 관리 기록: 관리자가 바꾼 것 (최근 100건) */
function Audit({ db }: { db: SupabaseClient }) {
  const [rows, setRows] = useState<AuditRow[] | null>(null);
  useEffect(() => {
    db.from("admin_log")
      .select("*")
      .order("id", { ascending: false })
      .limit(100)
      .then(({ data }) => setRows((data as AuditRow[]) ?? []));
  }, [db]);
  return (
    <>
      <p className={c.hint}>관리자가 승인·정지·삭제·권한 변경한 기록이에요. 2년 지나면 자동으로 지워져요.</p>
      {rows && rows.length === 0 && <p className={c.hint}>아직 기록이 없어요.</p>}
      {rows?.map((r) => (
        <div key={r.id} className={c.card}>
          <div className={c.meta}>
            {new Date(r.at).toLocaleString("ko-KR")} · <b>{r.action}</b> {r.target && `· ${r.target}`}
            {r.detail && (
              <>
                <br />
                <code>{JSON.stringify(r.detail)}</code>
              </>
            )}
          </div>
        </div>
      ))}
    </>
  );
}
