"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { signOut, watchSession } from "@/lib/account";
import { AREAS } from "@/lib/areas";
import {
  areaOf, BIZ_CAT_LABEL, BIZ_CATS, couponsOf, deleteCoupon, myMerchants, NO_ADS, parseLatLon, reachEstimate, saveCoupon, saveMerchant, validBizNo,
  type BizCat, type Coupon, type Merchant,
} from "@/lib/biz";
import CrowdMap from "./CrowdMap";
import ShopDecorator from "./ShopDecorator";
import EmailLogin from "./EmailLogin";
import c from "./console.module.css";

const STATUS: Record<string, string> = { pending: "심사 중", approved: "승인됨", rejected: "반려", suspended: "정지", ended: "종료", sent: "발송됨" };
const areaName = (id: string | null) => (id ? (AREAS.find((a) => a.id === id)?.name.ko ?? id) : "지도 지역 밖");

const EMPTY: Partial<Merchant> = { biz_no: "", biz_name: "", category: "restaurant", name: {}, description: {}, address: "", phone: "", lat: 0, lon: 0 };

/** 사장님 페이지: 가게 등록 → 관리자 승인 → 쿠폰 등록(병원·약국 제외) */
export default function BizConsole() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [list, setList] = useState<Merchant[]>([]);
  const [edit, setEdit] = useState<Partial<Merchant> | null>(null);

  useEffect(() => {
    let off: (() => void) | undefined;
    watchSession(setSession).then((u) => (off = u));
    return () => off?.();
  }, []);
  const reload = useCallback(() => myMerchants().then(setList), []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 로그인 직후 목록 불러오기
    if (session) void reload();
  }, [session, reload]);

  return (
    <main className={c.page}>
      <div className={c.wrap}>
        <div className={c.top}>
          <h1>🏪 사장님 페이지 · Seoul Quest Map</h1>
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
          <EmailLogin
            title="가게 등록하려면 로그인하세요"
            hint="외국인 관광객이 보는 지도에 가게를 올리고, 쿠폰을 낼 수 있어요. 관리자 승인 후 지도에 표시돼요. 병원·약국은 위치만 표시돼요."
          />
        ) : edit ? (
          <MerchantForm
            init={edit}
            onDone={() => {
              setEdit(null);
              void reload();
            }}
          />
        ) : (
          <>
            <div className={c.card}>
              <div className={c.split}>
                <div>
                  <h2>내 가게</h2>
                  <p className={c.hint}>{session.user.email}</p>
                </div>
                <button className={c.btnPrimary} onClick={() => setEdit({ ...EMPTY })}>
                  + 가게 등록
                </button>
              </div>
              {list.length === 0 && <p className={c.hint}>아직 등록한 가게가 없어요.</p>}
            </div>
            {list.map((m) => (
              <MerchantCard key={m.id} m={m} onEdit={() => setEdit(m)} />
            ))}
          </>
        )}
      </div>
    </main>
  );
}

function MerchantCard({ m, onEdit }: { m: Merchant; onEdit: () => void }) {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [adding, setAdding] = useState(false);
  const [radius, setRadius] = useState(1000);
  const [drop, setDrop] = useState({ n: 30, r: 300 });
  const [decorate, setDecorate] = useState(false);
  const canAds = !NO_ADS.includes(m.category);
  const reload = useCallback(() => couponsOf(m.id).then(setCoupons), [m.id]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 쿠폰 목록
    if (m.status === "approved" && canAds) void reload();
  }, [m.status, canAds, reload]);
  return (
    <div className={c.card}>
      <div className={c.split}>
        <div>
          <h3>
            {m.name.ko || m.biz_name}
            <span className={`${c.badge} ${c[m.status]}`}>{STATUS[m.status]}</span>
          </h3>
          <div className={c.meta}>
            {BIZ_CAT_LABEL[m.category]} · {areaName(m.area)} · 사업자 {m.biz_no.replace(/(\d{3})(\d{2})(\d{5})/, "$1-$2-$3")}
            {m.biz_check && (
              <>
                {" · "}
                {m.biz_check.state === "active" ? "✅ 계속사업자 확인" : m.biz_check.state === "unchecked" ? "⏳ 사업자 확인 대기" : `⚠️ ${m.biz_check.b_stt || m.biz_check.tax_type || m.biz_check.state}`}
              </>
            )}
          </div>
          {m.status === "rejected" && m.reject_reason && <p className={`${c.hint} ${c.warn}`}>반려 사유: {m.reject_reason}</p>}
          {m.status === "pending" && <p className={c.hint}>관리자가 확인 중이에요. 보통 1~2일 걸려요.</p>}
        </div>
        <div className={c.row} style={{ marginTop: 0 }}>
          <button className={decorate ? c.btnPrimary : c.btn} onClick={() => setDecorate(!decorate)}>
            🎨 가게 꾸미기
          </button>
          <button className={c.btn} onClick={onEdit}>
            정보 수정
          </button>
        </div>
      </div>
      {decorate && <ShopDecorator m={m} onSaved={() => undefined} />}

      {m.status === "approved" && !canAds && <p className={c.hint}>병원·약국은 지도에 위치와 연락처만 표시되고, 쿠폰·광고는 올릴 수 없어요.</p>}
      {m.status === "approved" && <CrowdMap m={m} radius={radius} drop={adding ? drop : undefined} />}
      {m.status === "approved" && canAds && (
        <>
          <div className={c.row}>
            <b>🎟️ 쿠폰</b>
            <button className={c.btn} onClick={() => setAdding(!adding)}>
              {adding ? "닫기" : "+ 쿠폰 만들기"}
            </button>
          </div>
          {adding && (
            <CouponForm
              merchantId={m.id}
              radius={radius}
              onRadius={setRadius}
              drop={drop}
              onDrop={setDrop}
              onDone={() => {
                setAdding(false);
                void reload();
              }}
            />
          )}
          {coupons.map((cp) => (
            <div key={cp.id} className={c.meta} style={{ marginTop: 8 }}>
              <b>{cp.title.ko || cp.title.en}</b>
              <span className={`${c.badge} ${c[cp.status]}`}>{STATUS[cp.status]}</span>
              {cp.want_push && <span className={c.badge}>📣 알림 요청</span>}
              <br />
              {cp.valid_from} ~ {cp.valid_to} · 반경 {(cp.radius_m ?? 1000) >= 1000 ? `${(cp.radius_m ?? 1000) / 1000}km` : `${cp.radius_m}m`} · 👀 노출 {cp.views ?? 0} · 📲 알림으로 방문 {cp.opens ?? 0}
              {(cp.quantity ?? 0) > 0 && (
                <>
                  <br />
                  🎁 지도에 {cp.quantity}장 뿌림 (반경 {cp.drop_radius}m) · 🙌 주워 감 <b>{cp.claimed ?? 0}</b> · ✅ 가게에서 사용 <b>{cp.used ?? 0}</b>
                  {(cp.claimed ?? 0) >= (cp.quantity ?? 0) && " · 모두 소진"}
                </>
              )}
              {cp.reject_reason && <span className={c.warn}> · 반려: {cp.reject_reason}</span>}{" "}
              <a href="#" onClick={(e) => (e.preventDefault(), deleteCoupon(cp.id).then(reload))}>
                삭제
              </a>
            </div>
          ))}
        </>
      )}
    </div>
  );
}

function MerchantForm({ init, onDone }: { init: Partial<Merchant>; onDone: () => void }) {
  const [f, setF] = useState<Partial<Merchant>>(init);
  const [loc, setLoc] = useState(init.lat ? `${init.lat}, ${init.lon}` : "");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (p: Partial<Merchant>) => setF({ ...f, ...p });
  const ll = parseLatLon(loc);
  const bizOk = validBizNo(f.biz_no ?? "");
  const ready = bizOk && (f.biz_name ?? "").trim() && ll;

  return (
    <div className={c.card}>
      <h2>{init.id ? "가게 정보 수정" : "가게 등록"}</h2>
      <div className={c.grid}>
        <label className={c.field}>
          상호 (사업자등록증 기준)
          <input value={f.biz_name ?? ""} maxLength={60} onChange={(e) => set({ biz_name: e.target.value })} />
        </label>
        <label className={c.field}>
          사업자등록번호
          <input value={f.biz_no ?? ""} inputMode="numeric" maxLength={12} onChange={(e) => set({ biz_no: e.target.value.replace(/\D/g, "") })} placeholder="숫자 10자리" />
          {f.biz_no && !bizOk && <span className={`${c.hint} ${c.warn}`}>번호를 다시 확인해 주세요.</span>}
        </label>
        <label className={c.field}>
          업종
          <select value={f.category} onChange={(e) => set({ category: e.target.value as BizCat })}>
            {BIZ_CATS.map((k) => (
              <option key={k} value={k}>
                {BIZ_CAT_LABEL[k]}
              </option>
            ))}
          </select>
        </label>
        <label className={c.field}>
          전화
          <input value={f.phone ?? ""} maxLength={30} onChange={(e) => set({ phone: e.target.value })} />
        </label>
      </div>
      {f.category && NO_ADS.includes(f.category) && (
        <p className={c.hint}>병원·약국은 의료광고 심의 대상이라 지도에 위치·연락처만 표시하고, 쿠폰·광고 기능은 제공하지 않아요.</p>
      )}
      <div className={c.grid} style={{ marginTop: 10 }}>
        <label className={c.field}>
          지도에 보일 이름 (한국어)
          <input value={f.name?.ko ?? ""} onChange={(e) => set({ name: { ...f.name, ko: e.target.value } })} />
        </label>
        <label className={c.field}>
          English name
          <input value={f.name?.en ?? ""} onChange={(e) => set({ name: { ...f.name, en: e.target.value } })} />
        </label>
        <label className={c.field}>
          中文名 (선택)
          <input value={f.name?.zh ?? ""} onChange={(e) => set({ name: { ...f.name, zh: e.target.value } })} />
        </label>
        <label className={c.field}>
          日本語名 (선택)
          <input value={f.name?.ja ?? ""} onChange={(e) => set({ name: { ...f.name, ja: e.target.value } })} />
        </label>
      </div>
      <div className={c.grid} style={{ marginTop: 10 }}>
        <label className={c.field}>
          소개 (한국어)
          <textarea maxLength={300} value={f.description?.ko ?? ""} onChange={(e) => set({ description: { ...f.description, ko: e.target.value } })} />
        </label>
        <label className={c.field}>
          Description (English)
          <textarea maxLength={300} value={f.description?.en ?? ""} onChange={(e) => set({ description: { ...f.description, en: e.target.value } })} />
        </label>
      </div>
      <label className={c.field} style={{ marginTop: 10 }}>
        주소
        <input value={f.address ?? ""} maxLength={200} onChange={(e) => set({ address: e.target.value })} />
      </label>
      <label className={c.field} style={{ marginTop: 10 }}>
        위치 (지도 링크를 붙여 넣거나 위도, 경도)
        <input value={loc} onChange={(e) => setLoc(e.target.value)} placeholder="예: 37.5636, 126.9850  또는 구글지도 링크" />
        <span className={c.hint}>
          {ll ? `📍 ${ll[0].toFixed(5)}, ${ll[1].toFixed(5)} · ${areaName(areaOf(ll[0], ll[1]))}` : "가게 안에서 '현재 위치 사용'을 누르면 가장 정확해요."}
        </span>
      </label>
      <div className={c.row}>
        <button
          className={c.btn}
          onClick={() =>
            navigator.geolocation?.getCurrentPosition(
              (p) => setLoc(`${p.coords.latitude.toFixed(6)}, ${p.coords.longitude.toFixed(6)}`),
              () => setMsg("위치 권한이 필요해요."),
              { enableHighAccuracy: true },
            )
          }
        >
          📍 현재 위치 사용
        </button>
        {ll && (
          <a className={c.btn} href={`https://map.kakao.com/link/map/${encodeURIComponent(f.name?.ko || f.biz_name || "가게")},${ll[0]},${ll[1]}`} target="_blank" rel="noreferrer">
            카카오맵에서 확인
          </a>
        )}
      </div>
      <p className={c.hint}>등록·수정하면 관리자 심사를 거쳐요. 사업자번호나 업종을 바꾸면 다시 심사해요.</p>
      <div className={c.row}>
        <button
          className={c.btnPrimary}
          disabled={!ready || busy}
          onClick={async () => {
            if (!ll) return;
            setBusy(true);
            const r = await saveMerchant({ ...f, lat: ll[0], lon: ll[1], area: areaOf(ll[0], ll[1]) });
            setBusy(false);
            if (r.error) setMsg(r.error);
            else onDone();
          }}
        >
          {init.id ? "수정 요청" : "등록 신청"}
        </button>
        <button className={c.btn} onClick={onDone}>
          취소
        </button>
      </div>
      {msg && <p className={`${c.hint} ${c.warn}`}>{msg}</p>}
    </div>
  );
}

type Drop = { n: number; r: number };
function CouponForm({
  merchantId,
  radius,
  onRadius,
  drop,
  onDrop,
  onDone,
}: {
  merchantId: string;
  radius: number;
  onRadius: (r: number) => void;
  drop: Drop;
  onDrop: (d: Drop) => void;
  onDone: () => void;
}) {
  const [reach, setReach] = useState<number | null>(null);
  useEffect(() => {
    let stop = false;
    reachEstimate(merchantId, radius).then((n) => !stop && setReach(n));
    return () => {
      stop = true;
    };
  }, [merchantId, radius]);
  const [t, setT] = useState(() => {
    const day = (d: number) => new Date(Date.now() + 9 * 3600e3 + d * 864e5).toISOString().slice(0, 10);
    return { ko: "", en: "", bko: "", ben: "", from: day(0), to: day(14), push: false };
  });
  const [msg, setMsg] = useState("");
  return (
    <div className={c.card} style={{ background: "#fffdf5", marginTop: 8 }}>
      <div className={c.grid}>
        <label className={c.field}>
          쿠폰 제목 (한국어)
          <input maxLength={40} value={t.ko} onChange={(e) => setT({ ...t, ko: e.target.value })} placeholder="예: 아메리카노 1+1" />
        </label>
        <label className={c.field}>
          Coupon title (English)
          <input maxLength={60} value={t.en} onChange={(e) => setT({ ...t, en: e.target.value })} placeholder="e.g. Buy 1 get 1 Americano" />
        </label>
        <label className={c.field}>
          내용 (한국어)
          <textarea maxLength={200} value={t.bko} onChange={(e) => setT({ ...t, bko: e.target.value })} placeholder="사용 조건 등" />
        </label>
        <label className={c.field}>
          Details (English)
          <textarea maxLength={200} value={t.ben} onChange={(e) => setT({ ...t, ben: e.target.value })} />
        </label>
        <label className={c.field}>
          시작일
          <input type="date" value={t.from} onChange={(e) => setT({ ...t, from: e.target.value })} />
        </label>
        <label className={c.field}>
          종료일 (최대 90일)
          <input type="date" value={t.to} onChange={(e) => setT({ ...t, to: e.target.value })} />
        </label>
      </div>
      <div className={c.row}>
        <b>알림 반경</b>
        {[500, 1000, 2000].map((r) => (
          <button key={r} className={radius === r ? c.btnPrimary : c.btn} onClick={() => onRadius(r)}>
            {r >= 1000 ? `${r / 1000}km` : `${r}m`}
          </button>
        ))}
        <span className={c.hint}>
          {reach === null ? "" : reach > 0 ? `지금 보내면 약 ${reach}명이 받아요` : "지금은 반경 안에 받을 사람이 3명 미만이에요 (승인 후 하루 안에 발송)"}
        </span>
      </div>
      <div className={c.row}>
        <b>🎁 지도에 뿌리기</b>
        {[0, 10, 30, 50, 100].map((n) => (
          <button key={n} className={drop.n === n ? c.btnPrimary : c.btn} onClick={() => onDrop({ ...drop, n })}>
            {n === 0 ? "안 뿌림" : `${n}장`}
          </button>
        ))}
        <input
          type="number"
          min={0}
          max={200}
          value={drop.n}
          onChange={(e) => onDrop({ ...drop, n: Math.max(0, Math.min(200, Math.round(Number(e.target.value) || 0))) })}
          style={{ width: 72 }}
          aria-label="뿌릴 장수"
        />
      </div>
      {drop.n > 0 && (
        <div className={c.row}>
          <b>뿌릴 범위</b>
          {[100, 300, 600].map((r) => (
            <button key={r} className={drop.r === r ? c.btnPrimary : c.btn} onClick={() => onDrop({ ...drop, r })}>
              가게 주변 {r}m
            </button>
          ))}
          <span className={c.hint}>
            승인되면 쿠폰 {drop.n}장이 가게 주변 {drop.r}m 안 골목 곳곳에 선물 상자로 떨어져요. 여행자가 근처(약 100m)까지 와야 주울 수 있고, 한 사람은 한 장만 주울 수 있어요. 위 지도의 🎁는 배치 예시예요.
          </span>
        </div>
      )}
      <label className={c.row}>
        <input type="checkbox" checked={t.push} onChange={(e) => setT({ ...t, push: e.target.checked })} />
        <span>
          📣 근처 사용자에게 광고 알림으로도 보내기
          <span className={c.hint}> — 광고 수신에 동의하고 최근 이 반경 안에 있던 사람에게만, 제목에 (광고)가 붙어 낮 시간에 발송돼요. 가게당 하루 1번, 받는 사람당 하루 최대 3건.</span>
        </span>
      </label>
      <div className={c.row}>
        <button
          className={c.btnPrimary}
          disabled={!t.ko.trim()}
          onClick={async () => {
            const e = await saveCoupon({
              merchant_id: merchantId,
              title: { ko: t.ko.trim(), ...(t.en.trim() ? { en: t.en.trim() } : {}) },
              body: { ...(t.bko.trim() ? { ko: t.bko.trim() } : {}), ...(t.ben.trim() ? { en: t.ben.trim() } : {}) },
              valid_from: t.from,
              valid_to: t.to,
              want_push: t.push,
              radius_m: radius,
              quantity: drop.n,
              drop_radius: drop.r,
            });
            if (e) setMsg(/check/.test(e) ? "기간을 확인해 주세요 (최대 90일)." : e);
            else onDone();
          }}
        >
          심사 요청
        </button>
      </div>
      {msg && <p className={`${c.hint} ${c.warn}`}>{msg}</p>}
    </div>
  );
}
