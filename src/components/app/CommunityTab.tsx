"use client";
// 커뮤니티 탭: 리뷰·팁·같이 가요·질문 피드, 상세·댓글, 글쓰기 (더미데이터 + 내 글)
import { AuthorFace } from "./StoryAvatar";
import { useMemo, useState } from "react";
import { fmtAgo, KIND_COLOR, KIND_LABEL, SEED_POSTS, type PostKind, type ProtoPost } from "@/lib/protoData";
import { isScrapped, proto, useProto, type ProtoState } from "@/lib/protoStore";
import { PLACES } from "@/lib/places";
import { AREA_OPTS, areaName, findPlace, LoginSheet, postFocus, Stars, useLoginGate, type Focus } from "./shared";
import { postIndex, postsAbout, type PlaceRef } from "./links";
import { DirectionsChip } from "../Directions";
import a from "./App.module.css";

const KINDS: PostKind[] = ["review", "tip", "meetup", "question"];

/** 더미 글 + 내 글 + 내 좋아요·댓글을 합친 목록 */
export function usePosts(st: ProtoState): ProtoPost[] {
  return useMemo(
    () =>
      [...st.posts, ...SEED_POSTS].map((p) => ({
        ...p,
        likes: p.likes + (st.likes.includes(p.id) ? 1 : 0),
        joined: p.joined != null ? p.joined + (st.joined.includes(p.id) ? 1 : 0) : undefined,
        comments: [...p.comments, ...(st.comments[p.id] ?? [])],
      })),
    [st],
  );
}

export function KindBadge({ k }: { k: PostKind }) {
  const [fg, bg] = KIND_COLOR[k];
  return (
    <span className={a.kind} style={{ color: fg, background: bg }}>
      {KIND_LABEL[k]}
    </span>
  );
}

/** 글이 가리키는 장소 (지도·관광정보로 넘길 때) */
export function postRef(p: ProtoPost): PlaceRef {
  const f = postFocus(p);
  return f.kind === "area" ? { name: p.placeName ?? areaName(p.area), area: p.area } : { id: f.id, name: f.name ?? p.placeName ?? "", area: f.area, lat: f.lat, lon: f.lon };
}

export function PostCard({ p, st, onOpen, goMap }: { p: ProtoPost; st: ProtoState; onOpen: () => void; goMap?: (f: Focus) => void }) {
  return (
    <article className={a.card} onClick={onOpen} role="button" tabIndex={0} onKeyDown={(e) => e.key === "Enter" && onOpen()}>
      <div className={a.row}>
        <KindBadge k={p.kind} />
        <span className={a.muted}>
          {areaName(p.area)}
          {p.placeName && ` · ${p.placeName}`}
        </span>
        {goMap && (
          <>
            <span className={a.grow} />
            <button
              className={a.mapChip}
              onClick={(e) => {
                e.stopPropagation(); // 글을 열지 않고 지도로
                goMap(postFocus(p));
              }}
              aria-label={`${p.placeName ?? areaName(p.area)} 지도에서 보기`}
            >
              📍 지도
            </button>
          </>
        )}
      </div>
      <h4 className={a.title}>{p.title}</h4>
      {p.rating && <Stars n={p.rating} />}
      <p className={a.clamp}>{p.body}</p>
      {p.kind === "meetup" && p.cap && (
        <div className={a.meet}>
          <i style={{ width: `${Math.min(100, ((p.joined ?? 0) / p.cap) * 100)}%` }} />
          <span>
            👥 {p.joined}/{p.cap}명 {st.joined.includes(p.id) && "· 참여함"}
          </span>
        </div>
      )}
      <div className={`${a.row} ${a.foot}`}>
        <span>
          <AuthorFace name={p.author} mine={p.mine} />
          {p.flag} {p.author}
        </span>
        <span className={a.muted}>{fmtAgo(p.at)}</span>
        <span className={a.grow} />
        <span className={st.likes.includes(p.id) ? a.liked : ""}>♥ {p.likes}</span>
        <span>💬 {p.comments.length}</span>
        {isScrapped(st, "post", p.id) && <span>🔖</span>}
      </div>
    </article>
  );
}

function PostDetail({
  p,
  st,
  onBack,
  goMap,
  toast,
  openInfo,
  openAbout,
}: {
  p: ProtoPost;
  st: ProtoState;
  onBack: () => void;
  goMap: (f: Focus) => void;
  toast: (s: string) => void;
  openInfo?: (r: PlaceRef) => void;
  openAbout?: (r: PlaceRef) => void;
}) {
  const gate = useLoginGate(!!st.user);
  const [text, setText] = useState("");
  const liked = st.likes.includes(p.id);
  const scr = isScrapped(st, "post", p.id);
  const joined = st.joined.includes(p.id);
  return (
    <div className={a.page}>
      <header className={a.bar}>
        <button className={a.back} onClick={onBack} aria-label="뒤로">
          ‹
        </button>
        <KindBadge k={p.kind} />
        <span className={a.grow} />
        {p.mine && (
          <button
            className={a.ghost}
            onClick={() => {
              proto.removePost(p.id);
              toast("글을 지웠어요");
              onBack();
            }}
          >
            삭제
          </button>
        )}
      </header>
      <div className={a.scroll}>
        <div className={a.detail}>
          <h2 className={a.h2}>{p.title}</h2>
          <div className={a.row}>
            <span>
              <AuthorFace name={p.author} mine={p.mine} size={28} />
              {p.flag} <b>{p.author}</b>
            </span>
            <span className={a.muted}>· {fmtAgo(p.at)}</span>
          </div>
          {p.rating && <Stars n={p.rating} size={18} />}
          <p className={a.body}>{p.body}</p>
          <div className={a.placeRow}>
            <button className={a.placeChip} onClick={() => goMap(postFocus(p))}>
              📍 {p.placeName ?? areaName(p.area)} <b>지도 ›</b>
            </button>
            {(() => {
              const f = postFocus(p);
              return f.kind === "area" ? null : <DirectionsChip name={f.name ?? p.placeName ?? ""} lat={f.lat} lon={f.lon} />;
            })()}
          </div>
          {(openInfo || (openAbout && p.placeName)) && (
            <div className={a.placeRow}>
              {openAbout && p.placeName && (
                <button className={a.linkChip} onClick={() => openAbout(postRef(p))}>
                  💬 {p.placeName} 이야기 더 보기
                </button>
              )}
              {openInfo && (
                <button className={a.linkChip} onClick={() => openInfo(postRef(p))}>
                  ℹ️ 주변 관광정보
                </button>
              )}
            </div>
          )}
          {p.kind === "meetup" && p.cap && (
            <button
              className={joined ? a.secondary : a.primary}
              disabled={!joined && (p.joined ?? 0) >= p.cap}
              onClick={() =>
                gate.need("같이 가요에 참여하려면 로그인이 필요해요", () => {
                  proto.join(p.id);
                  toast(joined ? "참여를 취소했어요" : "참여했어요! 댓글로 인사해 보세요");
                })
              }
            >
              {joined ? `참여 취소 (${p.joined}/${p.cap})` : (p.joined ?? 0) >= p.cap ? "모집 마감" : `👥 참여하기 (${p.joined}/${p.cap})`}
            </button>
          )}
          <div className={a.actions}>
            <button className={liked ? a.on : ""} onClick={() => gate.need("좋아요는 로그인 후에 누를 수 있어요", () => proto.like(p.id))}>
              ♥ 좋아요 {p.likes}
            </button>
            <button
              className={scr ? a.on : ""}
              onClick={() =>
                gate.need("스크랩하려면 로그인이 필요해요", () => {
                  proto.scrap({ type: "post", id: p.id, title: p.title, sub: `${KIND_LABEL[p.kind]} · ${areaName(p.area)}`, area: p.area });
                  toast(scr ? "스크랩을 해제했어요" : "내 정보 › 스크랩에 담았어요");
                })
              }
            >
              🔖 {scr ? "스크랩됨" : "스크랩"}
            </button>
            <button
              onClick={() => {
                void navigator.clipboard?.writeText(`${location.origin}${location.pathname}#post-${p.id}`).catch(() => {});
                toast("링크를 복사했어요");
              }}
            >
              🔗 공유
            </button>
          </div>
        </div>
        <section className={a.comments}>
          <h5>댓글 {p.comments.length}</h5>
          {p.comments.length === 0 && <p className={a.muted}>첫 댓글을 남겨 보세요.</p>}
          {p.comments.map((c) => (
            <div key={c.id} className={a.cmt}>
              <b>
                <AuthorFace name={c.author} mine={c.mine} size={20} />
                {c.flag} {c.author}
                {c.mine && <em> 나</em>}
              </b>
              <p>{c.body}</p>
              <small>{fmtAgo(c.at)}</small>
            </div>
          ))}
        </section>
      </div>
      <form
        className={a.cmtBox}
        onSubmit={(e) => {
          e.preventDefault();
          const t = text.trim();
          if (!t) return;
          gate.need("댓글을 쓰려면 로그인이 필요해요", () => {
            proto.comment(p.id, t.slice(0, 300));
            setText("");
          });
        }}
      >
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder={st.user ? "댓글 달기…" : "로그인하고 댓글 달기"} maxLength={300} />
        <button disabled={!text.trim()}>등록</button>
      </form>
      {gate.sheet}
    </div>
  );
}

export function Compose({
  initKind = "review",
  initArea,
  initPlace,
  onClose,
  toast,
}: {
  initKind?: PostKind;
  initArea: string;
  initPlace?: PlaceRef | null;
  onClose: () => void;
  toast: (s: string) => void;
}) {
  const [kind, setKind] = useState<PostKind>(initKind);
  const [area, setArea] = useState(initPlace?.area ?? initArea);
  const [place, setPlace] = useState(initPlace?.name ?? "");
  // 장소 이름 고르기: 이 지역 큐레이션 장소 (적은 이름이 맞으면 장소 id도 같이 저장 → 지도 핀과 정확히 이어짐)
  const areaPlaces = useMemo(() => PLACES.filter((x) => x.area === area).map((x) => x.name.ko), [area]);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [rating, setRating] = useState(5);
  const [cap, setCap] = useState(4);
  const ok = title.trim().length >= 4 && body.trim().length >= 10;
  return (
    <div className={a.backdrop} onClick={onClose}>
      <form
        className={`${a.sheet} ${a.tall}`}
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault();
          if (!ok) return;
          const pn = place.trim();
          const from = initPlace && pn === initPlace.name && initPlace.area === area ? initPlace : null;
          const pl = pn ? findPlace(pn, area) : undefined;
          // 지도에서 고른 큐레이션 장소면 그 id, 아니면 이름이 꼭 맞는 장소의 id
          const placeId = from?.id && PLACES.some((x) => x.id === from.id) ? from.id : pl && pl.name.ko.replace(/\s/g, "") === pn.replace(/\s/g, "") ? pl.id : undefined;
          proto.post({
            kind,
            area,
            placeId,
            placeName: pn || undefined,
            title: title.trim(),
            body: body.trim(),
            rating: kind === "review" ? rating : undefined,
            cap: kind === "meetup" ? cap : undefined,
          });
          toast("글을 올렸어요");
          onClose();
        }}
      >
        <div className={a.grab} />
        <button type="button" className={a.sheetX} onClick={onClose} aria-label="닫기">
          ✕
        </button>
        <h3 className={a.h3}>글쓰기</h3>
        <div className={a.seg}>
          {KINDS.map((k) => (
            <button type="button" key={k} className={k === kind ? a.on : ""} onClick={() => setKind(k)}>
              {KIND_LABEL[k]}
            </button>
          ))}
        </div>
        <div className={a.two}>
          <label className={a.field}>
            <span>지역</span>
            <select value={area} onChange={(e) => setArea(e.target.value)}>
              {AREA_OPTS.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}
                </option>
              ))}
            </select>
          </label>
          <label className={a.field}>
            <span>장소 (선택)</span>
            <input value={place} onChange={(e) => setPlace(e.target.value)} placeholder="예: 경복궁" maxLength={30} list="kqm-compose-places" />
            <datalist id="kqm-compose-places">
              {areaPlaces.map((n) => (
                <option key={n} value={n} />
              ))}
            </datalist>
          </label>
        </div>
        {kind === "review" && (
          <div className={a.field}>
            <span>별점</span>
            <div className={a.rate}>
              {[1, 2, 3, 4, 5].map((n) => (
                <button type="button" key={n} onClick={() => setRating(n)} className={n <= rating ? a.on : ""} aria-label={`${n}점`}>
                  ★
                </button>
              ))}
            </div>
          </div>
        )}
        {kind === "meetup" && (
          <label className={a.field}>
            <span>모집 인원 {cap}명</span>
            <input type="range" min={2} max={10} value={cap} onChange={(e) => setCap(Number(e.target.value))} />
          </label>
        )}
        <label className={a.field}>
          <span>제목</span>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="4자 이상" maxLength={60} />
        </label>
        <label className={a.field}>
          <span>내용</span>
          <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={5} placeholder="10자 이상 — 팁, 시간, 가는 길 등을 적어 주세요" maxLength={1000} />
        </label>
        <button className={a.primary} disabled={!ok}>
          올리기
        </button>
      </form>
    </div>
  );
}

export default function CommunityTab({
  openId,
  setOpenId,
  goMap,
  toast,
  compose,
  setCompose,
  composePlace,
  about,
  setAbout,
  openInfo,
}: {
  openId: string | null;
  setOpenId: (id: string | null) => void;
  goMap: (f: Focus) => void;
  toast: (s: string) => void;
  compose: PostKind | null;
  setCompose: (k: PostKind | null) => void;
  /** 지도 장소 카드에서 '글쓰기' → 그 장소를 미리 채움 */
  composePlace?: PlaceRef | null;
  /** 지도 장소 카드에서 '이곳 이야기' → 이 장소 글만 */
  about?: PlaceRef | null;
  setAbout?: (r: PlaceRef | null) => void;
  /** 글 → 관광정보 탭(그 장소 주변) */
  openInfo?: (r: PlaceRef) => void;
}) {
  const st = useProto();
  const posts = usePosts(st);
  const gate = useLoginGate(!!st.user);
  const [kind, setKind] = useState<PostKind | "all">("all");
  const [area, setArea] = useState("all");
  const [sort, setSort] = useState<"new" | "hot">("new");
  const aboutIds = useMemo(() => (about ? postsAbout(postIndex(posts), about) : null), [about, posts]);
  const list = useMemo(() => {
    const l = posts.filter((p) => (aboutIds ? aboutIds.has(p.id) : (kind === "all" || p.kind === kind) && (area === "all" || p.area === area)));
    return sort === "hot" ? [...l].sort((x, y) => y.likes + y.comments.length * 2 - (x.likes + x.comments.length * 2)) : [...l].sort((x, y) => Date.parse(y.at) - Date.parse(x.at));
  }, [posts, kind, area, sort, aboutIds]);
  const hot = useMemo(() => [...posts].sort((x, y) => y.likes - x.likes).slice(0, 3), [posts]);
  const open = openId ? posts.find((p) => p.id === openId) : undefined;
  if (open)
    return (
      <PostDetail
        p={open}
        st={st}
        onBack={() => setOpenId(null)}
        goMap={goMap}
        toast={toast}
        openInfo={openInfo}
        openAbout={
          setAbout && !about
            ? (r) => {
                setAbout(r);
                setOpenId(null);
              }
            : undefined
        }
      />
    );

  return (
    <div className={a.page}>
      <div className={a.scroll}>
        <header className={a.head}>
          <h1 className={a.h1}>커뮤니티</h1>
          <span className={a.grow} />
          <select className={a.areaSel} value={area} onChange={(e) => setArea(e.target.value)} aria-label="지역">
            <option value="all">전체 지역 ▾</option>
            {AREA_OPTS.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
          </select>
        </header>
        {about && (
          <div className={a.aboutBar}>
            <b>📍 {about.name}</b>
            <span>이야기 {list.length}개</span>
            <span className={a.grow} />
            {about.lat != null && about.lon != null && (
              <button className={a.mini} onClick={() => goMap({ id: about.id ?? `ref-${about.name}`, area: about.area, lat: about.lat!, lon: about.lon!, name: about.name })}>
                🗺️ 지도
              </button>
            )}
            <button className={a.mini} onClick={() => setAbout?.(null)} aria-label="장소 거르기 풀기">
              전체 글 ✕
            </button>
          </div>
        )}
        {!about && (
        <div className={a.hot}>
          <b>🔥 지금 인기</b>
          {hot.map((p, i) => (
            <button key={p.id} onClick={() => setOpenId(p.id)}>
              <em>{i + 1}</em> {p.title}
            </button>
          ))}
        </div>
        )}
        {!about && (
        <div className={a.chips}>
          {(["all", ...KINDS] as const).map((k) => (
            <button key={k} className={k === kind ? a.on : ""} onClick={() => setKind(k)}>
              {k === "all" ? "전체" : KIND_LABEL[k]}
            </button>
          ))}
          <span className={a.grow} />
          <button className={a.sortBtn} onClick={() => setSort(sort === "new" ? "hot" : "new")}>
            {sort === "new" ? "최신순" : "인기순"} ⇅
          </button>
        </div>
        )}
        <div className={a.list}>
          {list.length === 0 && <p className={a.empty}>{about ? `${about.name} 이야기가 아직 없어요. 첫 글을 써 보세요!` : "아직 글이 없어요. 첫 글을 써 보세요!"}</p>}
          {list.map((p) => (
            <PostCard key={p.id} p={p} st={st} onOpen={() => setOpenId(p.id)} goMap={goMap} />
          ))}
        </div>
      </div>
      <button className={a.fab} onClick={() => gate.need("글을 쓰려면 로그인이 필요해요", () => setCompose(kind === "all" ? "review" : kind))}>
        ✏️ {about ? "이곳 글쓰기" : "글쓰기"}
      </button>
      {compose &&
        (st.user ? (
          <Compose initKind={compose} initArea={about?.area ?? (area === "all" ? "gyeongbok" : area)} initPlace={composePlace ?? about} onClose={() => setCompose(null)} toast={toast} />
        ) : (
          // 지도에서 바로 '글쓰기'를 눌렀는데 로그인 전이면 먼저 로그인 (닫으면 글쓰기도 취소)
          <LoginSheet why="글을 쓰려면 로그인이 필요해요" onClose={() => !proto.loggedIn() && setCompose(null)} />
        ))}
      {gate.sheet}
    </div>
  );
}
