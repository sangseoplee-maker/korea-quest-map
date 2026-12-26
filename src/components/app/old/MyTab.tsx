"use client";
// 내 정보 탭: 로그인 후 프로필, 스크랩(북마크)·내 글·내 리뷰·쿠폰함
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMemo, useState } from "react";
import { LOCALES, LOCALE_LABEL, type Locale } from "@/lib/i18n";
import { fmtAgo, ME, SEED_COUPONS } from "@/lib/protoData";
import { myProfile, proto, useProto, type Scrap } from "@/lib/protoStore";
import { SPICY, STEPS, TYPES } from "@/lib/storyAvatar";
import ProfileSheet from "./ProfileSheet";
import StoryAvatar from "../StoryAvatar";
import pf from "./Profile.module.css";
import { PostCard, usePosts } from "./CommunityTab";
import { areaCenter, areaName, LoginSheet, Stars, type Focus } from "./shared";
import a from "./App.module.css";

export type MySeg = "scrap" | "posts" | "reviews" | "coupons";
const SCRAP_ICON: Record<Scrap["type"], string> = { post: "📝", place: "📍", event: "🎤" };

export default function MyTab({
  locale,
  seg,
  setSeg,
  openPost,
  goMap,
  writeReview,
  toast,
  onBack,
}: {
  locale: Locale;
  seg: MySeg;
  setSeg: (s: MySeg) => void;
  openPost: (id: string) => void;
  goMap: (f: Focus) => void;
  writeReview: () => void;
  toast: (s: string) => void;
  onBack?: () => void;
}) {
  const st = useProto();
  const posts = usePosts(st);
  const [login, setLogin] = useState(false);
  const [showCode, setShowCode] = useState<string | null>(null);
  const mine = useMemo(() => posts.filter((p) => p.mine), [posts]);
  const reviews = mine.filter((p) => p.kind === "review");
  const myComments = Object.values(st.comments).flat().length;
  const u = st.user;
  const me = myProfile(st);
  const type = TYPES.find((t) => t.id === me.type) ?? TYPES[0];
  const subs = TYPES.filter((t) => me.sub.includes(t.id));
  const [edit, setEdit] = useState<"who" | "me" | null>(null);

  if (!u)
    return (
      <div className={a.page}>
        <div className={a.scroll}>
          <header className={a.head}>
            {onBack && (
              <button className={a.back} onClick={onBack} aria-label="뒤로">
                ‹
              </button>
            )}
            <h1 className={a.h1}>내 정보</h1>
          </header>
          <div className={a.hero}>
            <div className={a.heroIco}>🧭</div>
            <h2 className={a.h2}>나만의 서울 여행 기록</h2>
            <p className={a.muted}>로그인하면 마음에 드는 장소·행사·글을 스크랩하고, 리뷰를 남기고, 쇼핑 쿠폰을 모을 수 있어요.</p>
            <ul className={a.perks}>
              <li>🔖 장소·행사·게시글 스크랩</li>
              <li>✍️ 리뷰·팁·같이 가요 글쓰기</li>
              <li>🎟️ 동네 상점 쿠폰 받기</li>
            </ul>
            <button className={a.primary} onClick={() => setLogin(true)}>
              로그인 / 시작하기
            </button>
          </div>
          <Langs locale={locale} />
        </div>
        {login && <LoginSheet onClose={() => setLogin(false)} />}
      </div>
    );

  const segs: [MySeg, string, number][] = [
    ["scrap", "스크랩", st.scraps.length],
    ["posts", "내 글", mine.length],
    ["reviews", "내 리뷰", reviews.length],
    ["coupons", "쿠폰함", st.coupons.filter((c) => !c.used).length],
  ];
  const codeCoupon = showCode ? SEED_COUPONS.find((c) => c.id === showCode) : undefined;

  return (
    <div className={a.page}>
      <div className={a.scroll}>
        <header className={a.head}>
          {onBack && (
            <button className={a.back} onClick={onBack} aria-label="뒤로">
              ‹
            </button>
          )}
          <h1 className={a.h1}>내 정보</h1>
          <span className={a.grow} />
          <button className={a.ghost} onClick={() => (proto.logout(), toast("로그아웃했어요"))}>
            로그아웃
          </button>
        </header>
        <div className={pf.card}>
          <div className={pf.cardTop}>
            <button className={pf.avBtn} onClick={() => setEdit("who")} aria-label="아바타 꾸미기">
              <StoryAvatar look={me.look} size={84} />
            </button>
            <div className={pf.cardInfo}>
              <b className={a.pName}>
                {u.flag} {u.name}
              </b>
              <span className={pf.badge}>
                {type.emoji} {type.name}
              </span>
              {subs.length > 0 && (
                <div className={pf.subs}>
                  {subs.map((t) => (
                    <span key={t.id}>
                      부캐 {t.emoji} {t.name}
                    </span>
                  ))}
                </div>
              )}
              <small className={a.muted}>
                레벨 {ME.level} · 스탬프 {ME.stamps}개 · 댓글 {myComments}
              </small>
              <div className={a.xp}>
                <i style={{ width: `${ME.xp}%` }} />
              </div>
            </div>
          </div>
          <p className={pf.quote}>{me.bio ? `“${me.bio}”` : `“${type.line}”`}</p>
          <div className={pf.facts}>
            <span>🎂 {me.age}</span>
            <span>🙂 {me.gender}</span>
            <span>👥 {me.with}</span>
            <span title={SPICY[me.spicy]}>{"🌶️".repeat(me.spicy + 1)} {SPICY[me.spicy]}</span>
            <span>👟 {STEPS[me.steps]}</span>
          </div>
          <div className={pf.editRow}>
            <button onClick={() => setEdit("who")}>🎨 아바타 꾸미기</button>
            <button onClick={() => setEdit("me")}>✏️ 내 프로필 수정</button>
          </div>
        </div>
        <div className={a.stats}>
          {segs.map(([k, label, n]) => (
            <button key={k} className={k === seg ? a.statOn : ""} onClick={() => setSeg(k)}>
              <b>{n}</b>
              <span>{label}</span>
            </button>
          ))}
        </div>

        {seg === "scrap" && (
          <div className={a.list}>
            {st.scraps.length === 0 && <p className={a.empty}>아직 스크랩이 없어요. 관광정보·커뮤니티에서 🔖를 눌러 보세요.</p>}
            {st.scraps.map((x) => (
              <div key={`${x.type}-${x.id}`} className={a.scrap}>
                <span className={a.scrapIco}>{SCRAP_ICON[x.type]}</span>
                <button
                  className={a.scrapBody}
                  onClick={() => {
                    if (x.type === "post") openPost(x.id);
                    else if (x.lat && x.lon && x.area) goMap({ id: x.id, area: x.area, lat: x.lat, lon: x.lon, name: x.title });
                    else if (x.area) goMap(areaCenter(x.area));
                  }}
                >
                  <b>{x.title}</b>
                  <small className={a.muted}>
                    {x.sub} · {fmtAgo(x.at)} 저장
                  </small>
                </button>
                <button className={a.x} aria-label="스크랩 해제" onClick={() => proto.scrap(x)}>
                  ✕
                </button>
              </div>
            ))}
          </div>
        )}

        {seg === "posts" && (
          <div className={a.list}>
            {mine.length === 0 && <p className={a.empty}>아직 쓴 글이 없어요. 커뮤니티에서 첫 글을 남겨 보세요.</p>}
            {mine.map((p) => (
              <PostCard key={p.id} p={p} st={st} onOpen={() => openPost(p.id)} />
            ))}
          </div>
        )}

        {seg === "reviews" && (
          <div className={a.list}>
            <button className={a.secondary} onClick={writeReview}>
              ✍️ 리뷰 쓰기
            </button>
            {reviews.length === 0 && <p className={a.empty}>다녀온 곳의 리뷰를 남기면 여기에 모여요.</p>}
            {reviews.map((p) => (
              <button key={p.id} className={a.review} onClick={() => openPost(p.id)}>
                <div className={a.row}>
                  <b>{p.placeName ?? areaName(p.area)}</b>
                  <span className={a.grow} />
                  <Stars n={p.rating ?? 5} />
                </div>
                <span className={a.title}>{p.title}</span>
                <small className={a.muted}>
                  {areaName(p.area)} · {fmtAgo(p.at)} · ♥ {p.likes} · 💬 {p.comments.length}
                </small>
              </button>
            ))}
          </div>
        )}

        {seg === "coupons" && (
          <div className={a.list}>
            {st.coupons.length === 0 && <p className={a.empty}>받은 쿠폰이 없어요. 관광정보 탭에서 쿠폰을 받아 보세요.</p>}
            {st.coupons.map((m) => {
              const c = SEED_COUPONS.find((x) => x.id === m.id);
              if (!c) return null;
              return (
                <div key={m.id} className={`${a.coupon} ${a.couponWide} ${m.used ? a.used : ""}`}>
                  <div className={a.cpDeal}>{c.deal}</div>
                  <div className={a.cpBody}>
                    <b>{c.shop}</b>
                    <span>{c.title}</span>
                    <small className={a.muted}>
                      {areaName(c.area)} · {c.until}까지
                    </small>
                    <button className={m.used ? a.cpGot : a.cpGet} disabled={!!m.used} onClick={() => setShowCode(m.id)}>
                      {m.used ? `사용 완료 · ${fmtAgo(m.used)}` : "매장에서 사용하기 ›"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <Langs locale={locale} />
        <VariantSwitch locale={locale} />
        <button
          className={a.fineBtn}
          onClick={() => {
            proto.reset();
            toast("시연 데이터를 처음 상태로 되돌렸어요 (로그인 상태)");
          }}
        >
          시연 데이터 초기화
        </button>
      </div>

      {edit && <ProfileSheet init={me} start={edit} onClose={() => setEdit(null)} toast={toast} />}
      {codeCoupon && (
        <div className={a.backdrop} onClick={() => setShowCode(null)}>
          <div className={a.sheet} onClick={(e) => e.stopPropagation()}>
            <div className={a.grab} />
            <button type="button" className={a.sheetX} onClick={() => setShowCode(null)} aria-label="닫기">
              ✕
            </button>
            <h3 className={a.h3}>{codeCoupon.shop}</h3>
            <p className={a.body}>{codeCoupon.title}</p>
            <div className={a.code} aria-label="쿠폰 코드">
              {Array.from({ length: 28 }, (_, i) => (
                <i key={i} style={{ width: (i * 7 + codeCoupon.id.charCodeAt(1)) % 3 === 0 ? 4 : 2 }} />
              ))}
              <b>KQM-{codeCoupon.id.toUpperCase()}-{u.name.length}{codeCoupon.deal.length}7</b>
            </div>
            <p className={a.muted}>직원에게 이 화면을 보여 주세요. 사용 처리 후에는 되돌릴 수 없어요.</p>
            <button
              className={a.primary}
              onClick={() => {
                proto.use(codeCoupon.id);
                setShowCode(null);
                toast("쿠폰을 사용했어요");
              }}
            >
              직원 확인 — 사용 완료
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function Langs({ locale }: { locale: Locale }) {
  return (
    <div className={a.langs}>
      <span>🌐 언어</span>
      {LOCALES.map((l) => (
        <Link key={l} href={`/${l}/app/`} className={l === locale ? a.on : ""} prefetch={false}>
          {LOCALE_LABEL[l]}
        </Link>
      ))}
    </div>
  );
}

/** 시안 비교용: A(탭형) · B(친화형) · C(카드 퀘스트) */
export function VariantSwitch({ locale }: { locale: Locale }) {
  const here = usePathname() ?? "";
  const items: [string, string][] = [
    ["app", "A 탭형"],
    ["app-b", "B 친화형"],
    ["app-c", "C 카드 퀘스트"],
  ];
  return (
    <div className={a.langs}>
      <span>🧪 시안</span>
      {items.map(([k, label]) => (
        <Link key={k} href={`/${locale}/${k}/`} className={here.includes(`/${k}`) && !here.includes(`/${k}-`) ? a.on : ""} prefetch={false}>
          {label}
        </Link>
      ))}
    </div>
  );
}
