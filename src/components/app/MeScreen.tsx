"use client";
// 내 정보 탭: 전신 아바타를 옆으로 밀어 고르기 → 내 여행 스타일 → 내 여행(준비·여행 중·돌아와서) → 도장첩 → 가방 속 쿠폰 → 회원·일정·설정.
// 로그인·도장·쿠폰은 지도(QuestMap)가 갖고 있어, 지도가 이 화면을 탭 자리에 그려 넣음(createPortal)
import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { FACES, faceOf, wearFace, type AvatarLook } from "@/lib/avatar";
import type { Txt } from "@/lib/biz";
import type { KeptDrop, MyCoupon } from "@/lib/drops";
import { LOCALES, LOCALE_LABEL, type Locale } from "@/lib/i18n";
import { useLook } from "@/lib/look";
import { feedbackHref } from "@/lib/operator";
import { PLACES } from "@/lib/places";
import type { TravelStyle } from "@/lib/travelStyle";
import { CodeScreen, type WalletLabels } from "../CouponWallet";
import q from "../QuestMap.module.css";
import type { StampRow } from "../StampLog";
import { Journey, type TripLink } from "./Journey";
import { faceImg } from "./look/faces";
import { LookPick } from "./look/LookPick";
import { useLx } from "./look/text";
import { Net, Shelf, Week } from "./look/Trail";
import { calm, leave } from "./motion";
import type { MeLink, MeSheet } from "./links";
import { Roll, X } from "./Seg";
import { GOALS, picOf, Stamp, stampFont, StampIcon } from "./stampArt";
import { useSt } from "./styleText";
import { StyleCard, StyleForm } from "./TravelStyle";
import { useUi } from "./uiText";
import { useFresh } from "./useFresh";
import u from "./ui.module.css";
import s from "./Me.module.css";

const FOLD = 12;

export interface MeProps {
  me: MeLink;
  name: string;
  level: number;
  signedIn: boolean;
  look: AvatarLook | null;
  onLook: (l: AvatarLook) => void;
  /** 고르기 전 기본 모습 */
  baseLook: () => AvatarLook;
  stamps: StampRow[];
  onStamp: (r: StampRow) => void;
  /** 아직 못 가 본 대표 장소 → 지도 */
  onGoal: (placeId: string) => void;
  wallet: MyCoupon[];
  kept: KeptDrop[];
  canClaim: (k: KeptDrop) => boolean;
  onClaim: (k: KeptDrop) => void;
  onWhere: (k: KeptDrop) => void;
  onDiscard: (k: KeptDrop) => void;
  onUse: (c: MyCoupon) => Promise<string | null>;
  onShop: (c: MyCoupon) => void;
  walletLabels: WalletLabels;
  sheets: Record<Exclude<MeSheet, "style">, () => ReactNode>;
  /** 내 여행 스타일을 고침 (이 기기 + 로그인했으면 계정) */
  onStyle: (s: TravelStyle) => void;
  onSettings: () => void;
  /** 내 여행: 날마다 갈 곳을 고르는 재료와 지도로 가는 일 */
  trip: TripLink;
  langHref: (l: Locale) => string;
}

export default function MeScreen(p: MeProps) {
  const { l, v } = useUi(), look = useLook(), T = useSt();
  const { me } = p;
  const Trail = { mix: Shelf, line: Net, sky: Week, clean: Book, basic: Book }[look];
  const [code, setCode] = useState<MyCoupon | null>(null);
  const title: Record<MeSheet, string> = { account: p.signedIn ? v.accountIn : v.accountH, helper: v.helper, look: v.dress, trip: v.trip, style: T.h };
  return (
    <>
      <div className={u.scroll} data-scroll inert={!!me.sheet || !!code}>
        <div className={s.me}>
          <Who {...p} />
          <StyleCard me={me} />
          <Journey {...p} />
          <Trail {...p} />
          <Bag {...p} onCode={setCode} />
          <LookPick toast={me.toast} />
          <Rows {...p} />
        </div>
      </div>
      {me.sheet && (
        <Sheet key={me.sheet} title={title[me.sheet]} onClose={() => me.open(null)}>
          {me.sheet === "style" ? (
            <StyleForm
              onChange={p.onStyle}
              onDone={() => {
                me.toast(T.saved);
                me.open(null);
              }}
            />
          ) : (
            <div className={`${q.root} ${s.embed}`}>{p.sheets[me.sheet]()}</div>
          )}
        </Sheet>
      )}
      {code && (
        <div className={`${q.root} ${s.code}`}>
          <CodeScreen c={code} locale={l} labels={p.walletLabels} onUse={p.onUse} onClose={() => setCode(null)} />
        </div>
      )}
    </>
  );
}

/** 전신 아바타: 옆으로 밀어 보고 고름 */
function Who({ name, level, look, onLook, baseLook, me, stamps }: MeProps) {
  const { v } = useUi(), x = useLx(), design = useLook();
  const rail = useRef<HTMLDivElement>(null);
  const worn = look ? FACES.findIndex((f) => f.id === faceOf(look).id) : -1;
  const [at, setAt] = useState(Math.max(0, worn));
  // 처음엔 지금 내 모습부터. 다른 곳에서 얼굴을 바꿔도 따라감
  useLayoutEffect(() => {
    const el = rail.current;
    if (el && worn >= 0) el.scrollLeft = worn * el.clientWidth;
  }, [worn]);
  const go = (n: number) => rail.current?.scrollTo({ left: n * rail.current.clientWidth, behavior: calm() ? "auto" : "smooth" });
  return (
    <section className={s.who} aria-label={name || v.traveler}>
      <header>
        <h1>{name || v.traveler}</h1>
        <p>Lv.{level}</p>
        {design === "line" && <p>{x.passN(stamps.length)}</p>}
      </header>
      <div
        ref={rail}
        className={s.faces}
        tabIndex={0}
        onScroll={(e) => {
          const n = Math.round(e.currentTarget.scrollLeft / Math.max(1, e.currentTarget.clientWidth));
          if (n !== at && n >= 0 && n < FACES.length) setAt(n);
        }}
      >
        {FACES.map((f, i) => (
          <div key={f.id}>
            {/* eslint-disable-next-line @next/next/no-img-element -- 정적 내보내기라 next/image 최적화가 없음 */}
            <img src={faceImg(f.id, "b")} alt={v.face(i + 1)} width={241} height={900} loading={Math.abs(i - at) < 2 ? "eager" : "lazy"} decoding="async" draggable={false} />
          </div>
        ))}
      </div>
      <div className={s.dots}>
        {FACES.map((f, i) => (
          <button type="button" key={f.id} aria-label={v.face(i + 1)} aria-pressed={i === at} onClick={() => go(i)}>
            {/* eslint-disable-next-line @next/next/no-img-element -- 위와 같음 */}
            {design !== "basic" && <img src={faceImg(f.id)} alt="" loading="lazy" decoding="async" />}
          </button>
        ))}
      </div>
      <button
        type="button"
        className={`${s.wear} ${u.press}`}
        onClick={() => {
          if (at === worn) return me.open("look");
          onLook(wearFace(look ?? baseLook(), FACES[at]));
          me.toast(v.wore);
        }}
      >
        {at === worn ? v.dress : v.wearThis}
      </button>
    </section>
  );
}

/** 도장첩: 찍은 곳(최근 것 먼저) + 아직 빈 대표 장소. 지난번 뒤로 새로 찍은 도장은 이때 쿵 찍힘 */
function Book({ stamps, onStamp, onGoal, me }: MeProps) {
  const { l, v } = useUi();
  const { wait, hit } = useFresh(stamps, me.on);
  const [all, setAll] = useState(false);
  const [year] = useState(() => new Date().getFullYear());
  const got = stamps.filter((r) => !wait(r.id));
  const list = all ? stamps : stamps.slice(0, FOLD);
  const empty = GOALS.filter((g) => !stamps.some((r) => r.id === g.id)).slice(0, Math.max(3, FOLD - list.length));
  const date = (t?: number) => {
    if (!t) return "";
    const d = new Date(t);
    return `${d.getFullYear() === year ? "" : `${String(d.getFullYear()).slice(2)}.`}${d.getMonth() + 1}.${d.getDate()}`;
  };
  return (
    <section className={s.book}>
      <div className={s.bookH}>
        <h2>{v.bookH}</h2>
        <p>
          <Roll v={v.bookN(got.length)} />
        </p>
      </div>
      <div className={s.grid}>
        {list.map((r) => {
          const pl = PLACES.find((x) => x.id === r.id), g = GOALS.find((x) => x.id === r.id);
          const name = g ? g.n[l] : r.name, pic = picOf(r.id, pl?.name.ko ?? r.name, pl?.cat);
          if (wait(r.id)) return <Slot key={`w${r.id}`} pic={<StampIcon pic={pic} />} name={name} />;
          return (
            <button type="button" key={r.id} className={`${s.slot} ${s.got} ${u.press} ${hit(r.id) ? s.hit : ""}`} disabled={!r.areaId} onClick={() => onStamp(r)}>
              <span className={s.sp}>
                <Stamp pic={pic} name={name} date={date(r.at)} id={r.id} />
              </span>
              {!stampFont(name) && <span>{name}</span>}
            </button>
          );
        })}
        {empty.map((g) => (
          <button type="button" key={g.id} className={`${s.slot} ${u.press}`} aria-label={`${g.n[l]}, ${v.empty}`} onClick={() => onGoal(g.id)}>
            <span className={s.sp}>
              <StampIcon pic={g.pic} />
            </span>
            <span>{g.n[l]}</span>
          </button>
        ))}
      </div>
      {!all && stamps.length > FOLD && (
        <button type="button" className={u.text} onClick={() => setAll(true)}>
          {v.showAll(stamps.length)}
        </button>
      )}
      <p className={u.fine}>{v.bookTip}</p>
    </section>
  );
}
const Slot = ({ pic, name }: { pic: ReactNode; name: string }) => (
  <span className={s.slot}>
    <span className={s.sp}>{pic}</span>
    <span>{name}</span>
  </span>
);

/** 표 왼쪽에 크게 적을 말: 20%, 1+1, 3,000원… 없으면 '쿠폰' */
const big = (title: string, no: string) => title.match(/\d+\s?%|\d\s?\+\s?\d|[₩$]?\d[\d,]*\s?(원|won|韩元|ウォン)/i)?.[0].replace(/\s/g, "") ?? no;

function Bag({ wallet, kept, canClaim, onClaim, onWhere, onDiscard, onShop, onCode }: MeProps & { onCode: (c: MyCoupon) => void }) {
  const { l, v } = useUi();
  const [open, setOpen] = useState("");
  const tx = (t: Txt) => t[l] || t.en || t.ko || "";
  const list = [...wallet.filter((c) => !c.used_at), ...wallet.filter((c) => c.used_at)];
  const ticket = (id: string, title: string, shop: string, sub: string, more: ReactNode, off?: boolean) => (
    <div key={id} className={s.tick} data-off={off || undefined}>
      <button type="button" aria-expanded={open === id} onClick={() => setOpen(open === id ? "" : id)}>
        <em>{big(title, v.coupon)}</em>
        <b>{title}</b>
        <span>{[shop, sub].filter(Boolean).join(", ")}</span>
      </button>
      <div className={s.more} data-open={open === id || undefined} inert={open !== id}>
        <div>{more}</div>
      </div>
    </div>
  );
  return (
    <section className={s.bag}>
      <h2>{v.bagH}</h2>
      {!list.length && !kept.length && <p className={s.none}>{v.bagNone}</p>}
      {list.map((c) =>
        ticket(
          `c${c.id}`,
          tx(c.title),
          tx(c.shop),
          c.used_at ? v.used : v.validTo(c.valid_to),
          <>
            {tx(c.body) && <p>{tx(c.body)}</p>}
            <div className={u.acts}>
              {!c.used_at && (
                <button type="button" className={`${u.cta} ${u.dark}`} onClick={() => onCode(c)}>
                  {v.useNow}
                </button>
              )}
              <button type="button" className={`${u.cta} ${u.line2}`} onClick={() => onShop(c)}>
                {v.goShop}
              </button>
            </div>
          </>,
          !!c.used_at,
        ),
      )}
      {kept.map((k) =>
        ticket(
          `k${k.id}`,
          tx(k.title),
          tx(k.shop),
          "",
          <>
            <p>{v.bagWait}</p>
            <div className={u.acts}>
              {canClaim(k) ? (
                <button type="button" className={`${u.cta} ${u.dark}`} onClick={() => onClaim(k)}>
                  {v.bagGet}
                </button>
              ) : (
                <button type="button" className={`${u.cta} ${u.dark}`} onClick={() => onWhere(k)}>
                  {v.bagWhere}
                </button>
              )}
              <button type="button" className={`${u.cta} ${u.line2}`} onClick={() => onDiscard(k)}>
                {v.bagDrop}
              </button>
            </div>
          </>,
        ),
      )}
    </section>
  );
}

function Rows({ me, signedIn, onSettings, langHref }: MeProps) {
  const { l, v } = useUi(), x = useLx(), look = useLook();
  const [feedback] = useState(() => feedbackHref(v.feedbackSubject, v.feedbackAsk));
  const row = (n: string, go: () => void) => (
    <button type="button" onClick={go}>
      {n}
    </button>
  );
  return (
    <section className={s.list}>
      {row(signedIn ? v.accountIn : v.account, () => me.open("account"))}
      {row(v.helper, () => me.open("helper"))}
      {row(v.settings, onSettings)}
      {row(look === "basic" ? v.replay : x.replay, me.replay)}
      {feedback && <a href={feedback}>{v.feedback}</a>}
      <nav aria-label={v.lang}>
        {LOCALES.map((x) => (
          <Link key={x} href={langHref(x)} prefetch={false} hrefLang={x} lang={x} aria-current={x === l ? "true" : undefined}>
            {LOCALE_LABEL[x]}
          </Link>
        ))}
      </nav>
      <p className={s.legal}>
        <Link href="/terms/" prefetch={false}>
          {v.terms}
        </Link>
        <Link href="/privacy/" prefetch={false}>
          {v.privacy}
        </Link>
      </p>
    </section>
  );
}

/** 아래에서 올라오는 화면 */
function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const { t } = useUi();
  const x = useRef<HTMLButtonElement>(null), box = useRef<HTMLDivElement>(null), busy = useRef(false);
  // 들어온 쪽으로 나감 (휴대폰은 아래, 넓은 화면은 옆)
  const shut = () => {
    const el = box.current;
    if (busy.current || !el) return;
    busy.current = true;
    leave(el, el.offsetLeft > 0).onfinish = onClose;
  };
  const close = useRef(shut);
  useEffect(() => {
    close.current = shut;
  });
  useEffect(() => {
    x.current?.focus({ preventScroll: true });
    const k = (e: KeyboardEvent) => e.key === "Escape" && close.current();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, []);
  return (
    <div ref={box} className={s.sheet} role="dialog" aria-label={title}>
      <div className={s.sheetH}>
        <h2>{title}</h2>
        <button ref={x} type="button" className={`${u.close} ${u.press}`} onClick={shut} aria-label={t.close}>
          <X />
        </button>
      </div>
      <div className={s.sheetB}>{children}</div>
    </div>
  );
}
