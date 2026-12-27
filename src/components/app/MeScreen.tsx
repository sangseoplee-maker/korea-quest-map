"use client";
// 내 정보 탭: 전신 아바타를 옆으로 밀어 고르기 → 도장첩 → 가방 속 쿠폰 → 회원·일정·설정.
// 로그인·도장·쿠폰은 지도(QuestMap)가 갖고 있어, 지도가 이 화면을 탭 자리에 그려 넣음(createPortal)
import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { FACES, faceOf, wearFace, type AvatarLook } from "@/lib/avatar";
import type { Txt } from "@/lib/biz";
import type { KeptDrop, MyCoupon } from "@/lib/drops";
import { LOCALES, LOCALE_LABEL, type Locale } from "@/lib/i18n";
import { PLACES } from "@/lib/places";
import { CodeScreen, type WalletLabels } from "../CouponWallet";
import q from "../QuestMap.module.css";
import type { StampRow } from "../StampLog";
import { calm, leave } from "./motion";
import type { MeLink, MeSheet } from "./links";
import { Roll, X } from "./Seg";
import { GOALS, picOf, Stamp, stampFont, StampIcon } from "./stampArt";
import { useUi } from "./uiText";
import u from "./ui.module.css";
import s from "./Me.module.css";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const body = (id: string) => `${BASE}/street/me/b-${id}.webp?v=${process.env.NEXT_PUBLIC_BUILD_ID ?? "1"}`;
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
  sheets: Record<MeSheet, () => ReactNode>;
  onSettings: () => void;
  langHref: (l: Locale) => string;
}

export default function MeScreen(p: MeProps) {
  const { l, v } = useUi();
  const { me } = p;
  const [code, setCode] = useState<MyCoupon | null>(null);
  const title: Record<MeSheet, string> = { account: p.signedIn ? v.accountIn : v.accountH, helper: v.helper, look: v.dress, trip: v.trip };
  return (
    <>
      <div className={u.scroll} data-scroll inert={!!me.sheet || !!code}>
        <div className={s.me}>
          <Who {...p} />
          <Book {...p} />
          <Bag {...p} onCode={setCode} />
          <Rows {...p} />
        </div>
      </div>
      {me.sheet && (
        <Sheet key={me.sheet} title={title[me.sheet]} onClose={() => me.open(null)}>
          <div className={`${q.root} ${s.embed}`}>{p.sheets[me.sheet]()}</div>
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
function Who({ name, level, look, onLook, baseLook, me }: MeProps) {
  const { v } = useUi();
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
            <img src={body(f.id)} alt={v.face(i + 1)} width={241} height={900} loading={Math.abs(i - at) < 2 ? "eager" : "lazy"} decoding="async" draggable={false} />
          </div>
        ))}
      </div>
      <div className={s.dots}>
        {FACES.map((f, i) => (
          <button type="button" key={f.id} aria-label={v.face(i + 1)} aria-pressed={i === at} onClick={() => go(i)} />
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

const SEEN = "kqm-stamp-seen";
const readSeen = (): string[] | null => {
  try {
    return JSON.parse(localStorage.getItem(SEEN) || "null") as string[] | null;
  } catch {
    return null;
  }
};

/** 도장첩: 찍은 곳(최근 것 먼저) + 아직 빈 대표 장소. 지난번 뒤로 새로 찍은 도장은 이때 쿵 찍힘 */
function Book({ stamps, onStamp, onGoal, me }: MeProps) {
  const { l, v } = useUi();
  const [seen, setSeen] = useState<Set<string> | null>(() => {
    const x = readSeen();
    return x && new Set(x);
  });
  const [hit, setHit] = useState<Set<string>>(() => new Set());
  const [all, setAll] = useState(false);
  const [year] = useState(() => new Date().getFullYear());
  const fresh = seen ? stamps.filter((r) => !seen.has(r.id)) : [];
  const wait = fresh.length > 0 && fresh.length <= 6;
  const key = stamps.map((r) => r.id).join();
  useEffect(() => {
    if (!me.on || !key) return;
    const t = window.setTimeout(() => {
      const ids = key.split(",");
      setHit(wait ? new Set(ids.filter((id) => !seen?.has(id))) : new Set());
      setSeen(new Set(ids));
      try {
        localStorage.setItem(SEEN, JSON.stringify(ids));
      } catch {}
      if (wait) navigator.vibrate?.(18);
    }, wait && !calm() ? 520 : 1);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 탭을 볼 때·도장이 늘 때만
  }, [me.on, key]);

  const got = wait ? stamps.filter((r) => seen!.has(r.id)) : stamps;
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
          if (wait && !seen!.has(r.id)) return <Slot key={`w${r.id}`} pic={<StampIcon pic={pic} />} name={name} />;
          return (
            <button type="button" key={r.id} className={`${s.slot} ${s.got} ${u.press} ${hit.has(r.id) ? s.hit : ""}`} disabled={!r.areaId} onClick={() => onStamp(r)}>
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
  const { l, v } = useUi();
  const row = (n: string, go: () => void) => (
    <button type="button" onClick={go}>
      {n}
    </button>
  );
  return (
    <section className={s.list}>
      {row(signedIn ? v.accountIn : v.account, () => me.open("account"))}
      {row(v.trip, () => me.open("trip"))}
      {row(v.helper, () => me.open("helper"))}
      {row(v.settings, onSettings)}
      {row(v.replay, me.replay)}
      <nav aria-label={v.lang}>
        {LOCALES.map((x) => (
          <Link key={x} href={langHref(x)} prefetch={false} hrefLang={x} lang={x} aria-current={x === l ? "true" : undefined}>
            {LOCALE_LABEL[x]}
          </Link>
        ))}
      </nav>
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
