"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Locale } from "@/lib/i18n";
import {
  CHAT_ON,
  activityMembers,
  getPost,
  addComment,
  block,
  createActivity,
  createPost,
  deleteComment,
  deletePost,
  joinActivity,
  leaveActivity,
  listActivities,
  listComments,
  listPlacePosts,
  listPosts,
  loadMessages,
  markRead,
  myLikes,
  myRooms,
  onMessages,
  POST_ICON,
  POST_KINDS,
  report,
  sendMessage,
  setLike,
  startDm,
  type Activity,
  type Comment,
  type Member,
  type Message,
  type Post,
  type PostKind,
  type Room,
} from "@/lib/community";
import { flag } from "@/lib/account";
import s from "./QuestMap.module.css";

type Tab = "board" | "act" | "chat";
// ext: 외부(카카오) 실시간 장소 → 정책상 이름·좌표는 저장하지 않고 장소 id만
export type PlaceRef = { id: string; name: string; lat: number; lon: number; ext?: boolean; food?: boolean };
export type CommunityOpen = { tab?: Tab; post?: number; act?: number; room?: number; place?: PlaceRef };
type View =
  | { k: "list" }
  | { k: "post"; post: Post }
  | { k: "writePost" }
  | { k: "act"; act: Activity }
  | { k: "writeAct" }
  | { k: "room"; id: number; title: string; other?: string | null; activity?: number | null };

const TX = {
  ko: {
    title: "커뮤니티", board: "정보 공유", act: "같이 가요", chat: "대화", all: "전체",
    kinds: { tip: "꿀팁", ask: "질문", review: "후기", free: "자유" } as Record<PostKind, string>,
    write: "글쓰기", newAct: "모임 만들기", empty: "아직 글이 없어요. 이 동네 첫 꿀팁을 남겨 주세요!",
    emptyAct: "예정된 모임이 없어요. 함께 갈 사람을 모아 보세요!", emptyChat: "아직 대화가 없어요. 모임에 참가하거나 글쓴이에게 말을 걸어 보세요.",
    login: "로그인하면 글쓰기·모임 참가·대화를 할 수 있어요", loginBtn: "로그인 / 가입", nick: "커뮤니티를 쓰려면 닉네임을 먼저 정해 주세요", nickBtn: "닉네임 정하기",
    titleF: "제목", bodyF: "내용", attach: "지금 지도 가운데를 장소로 붙이기", placeF: "장소 이름 (예: 서울숲 정문)", post: "올리기", cancel: "취소", back: "← 목록",
    comments: "댓글", commentF: "댓글 달기…", send: "보내기", like: "좋아요", dm: "대화하기", report: "신고", blockU: "차단", del: "삭제",
    reportQ: "신고 이유를 적어 주세요 (스팸·욕설·사기·위험 등)", blockQ: "이 사람을 차단할까요? 서로의 글과 대화가 보이지 않게 돼요.", delQ: "삭제할까요?",
    reported: "신고했어요. 관리자가 확인할게요.", blocked: "차단했어요.", onMap: "지도에서 보기", translate: "번역",
    when: "언제", where: "만날 곳", cap: "정원", people: "명", host: "주최", members: "참가자", join: "참가하기", leave: "참가 취소", cancelAct: "모임 취소",
    full: "정원이 찼어요", openRoom: "모임 대화방", whereHint: "만날 곳은 지금 지도 가운데로 정해져요. 먼저 지도를 옮겨 주세요.",
    placeBoard: "장소 리뷰·질문", emptyPlace: "아직 글이 없어요. 이 장소의 첫 리뷰를 남겨 주세요!", stars: "별점", noStars: "별점 없음", reviewsN: "개 리뷰", allBoard: "동네 게시판 전체 보기", safety: "처음 만나는 사람과는 사람이 많은 공공장소에서 만나세요. 돈·개인 연락처를 요구하면 바로 신고해 주세요. 커뮤니티는 만 14세 이상 이용할 수 있어요.",
    typing: "메시지 입력…", system: "알림", now: "방금",
    err: { login: "로그인이 필요해요", nickname: "닉네임을 먼저 정해 주세요", banned: "커뮤니티 이용이 제한된 계정이에요", slowdown: "너무 빨라요. 잠시 후 다시 해 주세요",
      time: "모임 시간은 10분 뒤부터 30일 안으로 정해 주세요", full: "정원이 찼어요", closed: "끝났거나 취소된 모임이에요", blocked: "차단 관계라 할 수 없어요",
      forbidden: "권한이 없어요", rated: "이 장소엔 이미 별점을 남겼어요. 별점 없이 써 주세요", gone: "삭제된 글이에요", self: "나 자신과는 대화할 수 없어요", dup: "이미 했어요", link: "광고를 막으려고 링크는 받지 않아요", merchant_account: "가맹점 계정으로는 글을 쓸 수 없어요", error: "잠시 후 다시 해 주세요" } as Record<string, string>,
  },
  en: {
    title: "Community", board: "Tips & Q&A", act: "Meetups", chat: "Chats", all: "All",
    kinds: { tip: "Tip", ask: "Question", review: "Review", free: "Chat" } as Record<PostKind, string>,
    write: "Write", newAct: "Host a meetup", empty: "No posts yet. Leave the first tip for this area!",
    emptyAct: "No meetups planned. Gather people to go together!", emptyChat: "No chats yet. Join a meetup or message a poster.",
    login: "Sign in to post, join meetups and chat", loginBtn: "Sign in / Join", nick: "Set a nickname to use the community", nickBtn: "Set nickname",
    titleF: "Title", bodyF: "Write something…", attach: "Attach the map center as the place", placeF: "Place name (e.g. Seoul Forest gate)", post: "Post", cancel: "Cancel", back: "← Back",
    comments: "Comments", commentF: "Add a comment…", send: "Send", like: "Like", dm: "Message", report: "Report", blockU: "Block", del: "Delete",
    reportQ: "Why are you reporting this? (spam, abuse, scam, danger…)", blockQ: "Block this person? You won't see each other's posts or chats.", delQ: "Delete this?",
    reported: "Reported. Our team will review it.", blocked: "Blocked.", onMap: "Show on map", translate: "Translate",
    when: "When", where: "Meet at", cap: "Spots", people: "", host: "Host", members: "Going", join: "Join", leave: "Leave", cancelAct: "Cancel meetup",
    full: "Full", openRoom: "Group chat", whereHint: "The meeting point is the current map center. Move the map first.",
    placeBoard: "Reviews & questions", emptyPlace: "No posts yet. Be the first to review this place!", stars: "Rating", noStars: "No rating", reviewsN: " reviews", allBoard: "See the whole area board", safety: "Meet new people in busy public places. Report anyone asking for money or personal contacts. Community is for ages 14+.",
    typing: "Message…", system: "Notice", now: "now",
    err: { login: "Please sign in", nickname: "Set a nickname first", banned: "This account can't use the community", slowdown: "Too fast. Try again shortly",
      time: "Pick a time from 10 minutes to 30 days ahead", full: "This meetup is full", closed: "This meetup has ended or was cancelled", blocked: "Not possible: one of you blocked the other",
      forbidden: "Not allowed", rated: "You already rated this place. Post without stars", gone: "This post was removed", self: "You can't message yourself", dup: "Already done", link: "Links aren't allowed", merchant_account: "Shop accounts can't post here", error: "Please try again" } as Record<string, string>,
  },
  zh: {
    title: "社区", board: "信息分享", act: "一起去", chat: "聊天", all: "全部",
    kinds: { tip: "攻略", ask: "提问", review: "体验", free: "闲聊" } as Record<PostKind, string>,
    write: "发帖", newAct: "发起活动", empty: "还没有帖子，来分享这一带的第一条攻略吧！",
    emptyAct: "暂无活动，召集同伴一起去吧！", emptyChat: "还没有聊天。参加活动或给发帖人发消息吧。",
    login: "登录后可发帖、参加活动和聊天", loginBtn: "登录 / 注册", nick: "使用社区前请先设置昵称", nickBtn: "设置昵称",
    titleF: "标题", bodyF: "内容…", attach: "把地图中心作为地点", placeF: "地点名称（如：首尔林正门）", post: "发布", cancel: "取消", back: "← 返回",
    comments: "评论", commentF: "写评论…", send: "发送", like: "赞", dm: "私信", report: "举报", blockU: "屏蔽", del: "删除",
    reportQ: "请写下举报理由（垃圾信息、辱骂、诈骗、危险等）", blockQ: "确定屏蔽此人？双方将看不到彼此的帖子和聊天。", delQ: "确定删除？",
    reported: "已举报，管理员会处理。", blocked: "已屏蔽。", onMap: "在地图上查看", translate: "翻译",
    when: "时间", where: "集合地点", cap: "名额", people: "人", host: "发起人", members: "参加者", join: "参加", leave: "取消参加", cancelAct: "取消活动",
    full: "已满", openRoom: "活动群聊", whereHint: "集合地点为当前地图中心，请先移动地图。",
    placeBoard: "点评·提问", emptyPlace: "还没有帖子，来写下这里的第一条点评吧！", stars: "评分", noStars: "不评分", reviewsN: "条点评", allBoard: "查看整个地区的帖子", safety: "与陌生人见面请选择人多的公共场所。如有人索要钱财或私人联系方式，请立即举报。社区仅限14岁以上使用。",
    typing: "输入消息…", system: "通知", now: "刚刚",
    err: { login: "请先登录", nickname: "请先设置昵称", banned: "该账号已被限制使用社区", slowdown: "操作太快，请稍后再试",
      time: "请选择10分钟后到30天内的时间", full: "名额已满", closed: "活动已结束或已取消", blocked: "因屏蔽关系无法操作",
      forbidden: "没有权限", rated: "你已为这里评过分，请不选评分再发布", gone: "帖子已删除", self: "不能和自己聊天", dup: "已经操作过了", link: "为防止广告，不能发链接", merchant_account: "商家账号不能发帖", error: "请稍后再试" } as Record<string, string>,
  },
  ja: {
    title: "コミュニティ", board: "情報シェア", act: "一緒に行こう", chat: "トーク", all: "すべて",
    kinds: { tip: "お得情報", ask: "質問", review: "レビュー", free: "雑談" } as Record<PostKind, string>,
    write: "投稿", newAct: "集まりを作る", empty: "まだ投稿がありません。このエリア最初のお得情報をどうぞ！",
    emptyAct: "予定の集まりはありません。一緒に行く仲間を募集しよう！", emptyChat: "まだトークはありません。集まりに参加するか投稿者に話しかけてみよう。",
    login: "ログインすると投稿・参加・トークができます", loginBtn: "ログイン / 登録", nick: "コミュニティを使うにはニックネームを設定してください", nickBtn: "ニックネーム設定",
    titleF: "タイトル", bodyF: "内容…", attach: "地図の中心を場所として付ける", placeF: "場所の名前（例：ソウルの森 正門）", post: "投稿する", cancel: "キャンセル", back: "← 戻る",
    comments: "コメント", commentF: "コメントする…", send: "送信", like: "いいね", dm: "トーク", report: "通報", blockU: "ブロック", del: "削除",
    reportQ: "通報の理由を書いてください（スパム・暴言・詐欺・危険など）", blockQ: "この人をブロックしますか？お互いの投稿とトークが見えなくなります。", delQ: "削除しますか？",
    reported: "通報しました。管理者が確認します。", blocked: "ブロックしました。", onMap: "地図で見る", translate: "翻訳",
    when: "日時", where: "集合場所", cap: "定員", people: "人", host: "主催", members: "参加者", join: "参加する", leave: "参加をやめる", cancelAct: "集まりを中止",
    full: "満員", openRoom: "グループトーク", whereHint: "集合場所は今の地図の中心になります。先に地図を動かしてください。",
    placeBoard: "レビュー・質問", emptyPlace: "まだ投稿がありません。この場所の最初のレビューをどうぞ！", stars: "評価", noStars: "評価なし", reviewsN: "件のレビュー", allBoard: "エリアの掲示板をすべて見る", safety: "初めて会う人とは人の多い公共の場所で会いましょう。お金や個人連絡先を求められたらすぐ通報を。コミュニティは14歳以上が利用できます。",
    typing: "メッセージ…", system: "お知らせ", now: "たった今",
    err: { login: "ログインしてください", nickname: "先にニックネームを設定してください", banned: "このアカウントはコミュニティを利用できません", slowdown: "速すぎます。少し後でもう一度",
      time: "10分後から30日以内の時間を選んでください", full: "満員です", closed: "終了または中止された集まりです", blocked: "ブロック関係のためできません",
      forbidden: "権限がありません", rated: "この場所はすでに評価済みです。評価なしで投稿してください", gone: "削除された投稿です", self: "自分とはトークできません", dup: "すでに済んでいます", link: "広告防止のため、リンクは載せられません", merchant_account: "お店のアカウントでは投稿できません", error: "少し後でもう一度どうぞ" } as Record<string, string>,
  },
};

function ago(iso: string, l: Locale, nowWord: string) {
  const sec = (Date.now() - new Date(iso).getTime()) / 1000;
  if (sec < 60) return nowWord;
  const rtf = new Intl.RelativeTimeFormat(l, { numeric: "auto" });
  if (sec < 3600) return rtf.format(-Math.round(sec / 60), "minute");
  if (sec < 86400) return rtf.format(-Math.round(sec / 3600), "hour");
  return rtf.format(-Math.round(sec / 86400), "day");
}
function when(iso: string, l: Locale) {
  return new Date(iso).toLocaleString(l, { month: "short", day: "numeric", weekday: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Seoul" });
}
const trUrl = (text: string, l: Locale) => `https://translate.google.com/?sl=auto&tl=${l === "zh" ? "zh-CN" : l}&text=${encodeURIComponent(text.slice(0, 1500))}&op=translate`;

export default function CommunityPanel({
  locale,
  area,
  areaName,
  uid,
  nickname,
  open,
  center,
  onLogin,
  onFocus,
  onChanged,
  onUnread,
  onClose,
}: {
  locale: Locale;
  area: string;
  areaName: string;
  uid: string | null;
  nickname: string;
  open: CommunityOpen;
  center: () => { lat: number; lon: number } | null;
  onLogin: () => void;
  onFocus: (lat: number, lon: number) => void;
  onChanged: () => void; // 지도 핀 새로고침
  onUnread: (n: number) => void;
  onClose: () => void;
}) {
  const T = TX[locale];
  const [tab, setTab] = useState<Tab>(open.tab === "chat" && !CHAT_ON ? "board" : (open.tab ?? "board"));
  const [place, setPlace] = useState<PlaceRef | null>(open.place ?? null);
  const [view, setView] = useState<View>({ k: "list" });
  const [msg, setMsg] = useState("");
  const say = (m: string) => {
    setMsg(m);
    window.setTimeout(() => setMsg((x) => (x === m ? "" : x)), 3500);
  };
  const err = (c: string | null) => c && say(`⚠️ ${T.err[c] ?? T.err.error}`);
  const signed = !!uid;
  const canWrite = signed && !!nickname.trim();

  // 지도 핀에서 바로 열기
  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect -- 바깥에서 특정 글·모임·방을 열어 달라고 할 때 */
    if (open.tab && (CHAT_ON || open.tab !== "chat")) setTab(open.tab);
    setPlace(open.place ?? null);
    if (open.place) {
      setTab("board");
      setView({ k: "list" });
    } else if (open.post)
      void getPost(open.post).then((p) => {
        if (p) setView({ k: "post", post: p });
      });
    else if (open.act)
      void listActivities(area, signed).then((l) => {
        const a = l.find((x) => x.id === open.act);
        if (a) setView({ k: "act", act: a });
      });
    else setView({ k: "list" });
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [open, area, signed]);

  const gate = !signed ? (
    <div className={s.cmGate}>
      <span>{T.login}</span>
      <button className={s.primary} onClick={onLogin}>
        {T.loginBtn}
      </button>
    </div>
  ) : !nickname.trim() ? (
    <div className={s.cmGate}>
      <span>{T.nick}</span>
      <button className={s.primary} onClick={onLogin}>
        {T.nickBtn}
      </button>
    </div>
  ) : null;

  const askReport = async (kind: "post" | "comment" | "activity" | "message", id: number) => {
    if (!signed) return onLogin();
    const r = window.prompt(T.reportQ);
    if (r === null) return;
    const e = await report(kind, id, r);
    if (e) err(e);
    else say(`🚩 ${T.reported}`);
  };
  const askBlock = async (user: string) => {
    if (!signed) return onLogin();
    if (!window.confirm(T.blockQ)) return;
    const e = await block(user);
    if (e && e !== "dup") err(e);
    else {
      say(`🚫 ${T.blocked}`);
      setView({ k: "list" });
      onChanged();
    }
  };
  const openDm = async (user: string, name: string) => {
    if (!canWrite) return onLogin();
    const r = await startDm(user);
    if (r.error || !r.room) return err(r.error);
    setTab("chat");
    setView({ k: "room", id: r.room, title: name, other: user });
  };

  return (
    <section className={`${s.hud} ${s.community}`}>
      <header>
        {place ? (
          <h4>
            ⭐ {place.name} <small>· {T.placeBoard}</small>
          </h4>
        ) : (
          <h4>
            👥 {T.title} <small>· {areaName}</small>
          </h4>
        )}
        <button onClick={onClose} aria-label="close">
          ✕
        </button>
      </header>
      {!place && <div className={s.cmTabs}>
        {((CHAT_ON ? ["board", "act", "chat"] : ["board", "act"]) as Tab[]).map((k) => (
          <button
            key={k}
            className={tab === k ? s.on : ""}
            onClick={() => {
              setTab(k);
              setView({ k: "list" });
            }}
          >
            {k === "board" ? "📝" : k === "act" ? "🙋" : "💬"} {T[k]}
          </button>
        ))}
      </div>}
      {msg && <p className={s.cmMsg}>{msg}</p>}
      <div className={s.cmBody}>
        {place && view.k === "list" && (
          <PlaceBoard T={T} locale={locale} place={place} signed={signed} canWrite={canWrite} gate={gate} onOpen={(p) => setView({ k: "post", post: p })} onWrite={() => (canWrite ? setView({ k: "writePost" }) : onLogin())} onAll={() => setPlace(null)} />
        )}
        {!place && tab === "board" && view.k === "list" && (
          <Board T={T} locale={locale} area={area} signed={signed} canWrite={canWrite} gate={gate} onOpen={(p) => setView({ k: "post", post: p })} onWrite={() => (canWrite ? setView({ k: "writePost" }) : onLogin())} />
        )}
        {view.k === "writePost" && (
          <WritePost
            T={T}
            locale={locale}
            area={area}
            center={center}
            place={place}
            onDone={(p, e) => {
              if (e) return err(e);
              if (p) {
                setView({ k: "post", post: p });
                onChanged();
              }
            }}
            onCancel={() => setView({ k: "list" })}
          />
        )}
        {view.k === "post" && (
          <PostView
            T={T}
            locale={locale}
            post={view.post}
            uid={uid}
            canWrite={canWrite}
            onBack={() => setView({ k: "list" })}
            onFocus={onFocus}
            onDm={openDm}
            onReport={askReport}
            onBlock={askBlock}
            onLogin={onLogin}
            onErr={err}
            onDeleted={() => {
              setView({ k: "list" });
              onChanged();
            }}
          />
        )}
        {tab === "act" && view.k === "list" && (
          <Acts T={T} locale={locale} area={area} signed={signed} gate={gate} onOpen={(a) => setView({ k: "act", act: a })} onNew={() => (canWrite ? setView({ k: "writeAct" }) : onLogin())} />
        )}
        {view.k === "writeAct" && (
          <WriteAct
            T={T}
            area={area}
            center={center}
            onDone={(a, e) => {
              if (e) return err(e);
              if (a) {
                setView({ k: "act", act: a });
                onChanged();
              }
            }}
            onCancel={() => setView({ k: "list" })}
          />
        )}
        {view.k === "act" && (
          <ActView
            T={T}
            locale={locale}
            act={view.act}
            uid={uid}
            canWrite={canWrite}
            onBack={() => setView({ k: "list" })}
            onFocus={onFocus}
            onLogin={onLogin}
            onErr={err}
            onReport={askReport}
            onRoom={(id, title) => {
              setTab("chat");
              setView({ k: "room", id, title, activity: view.act.id });
            }}
            onChanged={onChanged}
          />
        )}
        {tab === "chat" && view.k === "list" && (signed ? <Rooms T={T} locale={locale} onOpen={(r) => setView({ k: "room", id: r.id, title: r.kind === "dm" ? `${flag(r.flag)} ${r.title ?? ""}` : `🙋 ${r.title ?? ""}`, other: r.other, activity: r.activity_id })} onUnread={onUnread} /> : gate)}
        {view.k === "room" && (
          <RoomView T={T} locale={locale} room={view} uid={uid!} onBack={() => setView({ k: "list" })} onReport={askReport} onBlock={askBlock} onErr={err} />
        )}
      </div>
    </section>
  );
}

type TT = (typeof TX)["ko"];

function Board({ T, locale, area, signed, canWrite, gate, onOpen, onWrite }: { T: TT; locale: Locale; area: string; signed: boolean; canWrite: boolean; gate: React.ReactNode; onOpen: (p: Post) => void; onWrite: () => void }) {
  const [kind, setKind] = useState<PostKind | null>(null);
  const [list, setList] = useState<Post[] | null>(null);
  useEffect(() => {
    let stop = false;
    void listPosts(area, kind ?? undefined, signed).then((l) => !stop && setList(l));
    return () => {
      stop = true;
    };
  }, [area, kind, signed]);
  return (
    <>
      <div className={s.cmKinds}>
        <button className={!kind ? s.on : ""} onClick={() => setKind(null)}>
          {T.all}
        </button>
        {POST_KINDS.map((k) => (
          <button key={k} className={kind === k ? s.on : ""} onClick={() => setKind(k)}>
            {POST_ICON[k]} {T.kinds[k]}
          </button>
        ))}
      </div>
      {!canWrite && gate}
      {canWrite && (
        <button className={`${s.primary} ${s.cmNew}`} onClick={onWrite}>
          ✏️ {T.write}
        </button>
      )}
      {list && !list.length && <p className={s.meta}>{T.empty}</p>}
      <ul className={s.cmList}>
        {list?.map((p) => (
          <li key={p.id} onClick={() => onOpen(p)}>
            <b>
              {POST_ICON[p.kind]} {p.title}
            </b>
            <small>
              {p.rating ? `${"★".repeat(p.rating)} · ` : ""}
              {flag(p.author_flag)} {p.author_name} · {ago(p.created_at, locale, T.now)}
              {p.place && ` · 📍${p.place}`} · ❤️ {p.likes} · 💬 {p.comments}
            </small>
          </li>
        ))}
      </ul>
    </>
  );
}

function PlaceBoard({ T, locale, place, signed, canWrite, gate, onOpen, onWrite, onAll }: { T: TT; locale: Locale; place: PlaceRef; signed: boolean; canWrite: boolean; gate: React.ReactNode; onOpen: (p: Post) => void; onWrite: () => void; onAll: () => void }) {
  const [list, setList] = useState<Post[] | null>(null);
  useEffect(() => {
    let stop = false;
    void listPlacePosts(place.id, signed).then((l) => !stop && setList(l));
    return () => {
      stop = true;
    };
  }, [place.id, signed]);
  const rated = (list ?? []).filter((p) => p.rating);
  const avg = rated.length ? rated.reduce((a, p) => a + (p.rating ?? 0), 0) / rated.length : 0;
  return (
    <>
      {rated.length > 0 && (
        <p className={s.placeAvg}>
          <b>★ {avg.toFixed(1)}</b> <small>· {rated.length}{T.reviewsN}</small>
        </p>
      )}
      {!canWrite && gate}
      {canWrite && (
        <button className={`${s.primary} ${s.cmNew}`} onClick={onWrite}>
          ✏️ {T.write}
        </button>
      )}
      {list && !list.length && <p className={s.meta}>{T.emptyPlace}</p>}
      <ul className={s.cmList}>
        {list?.map((p) => (
          <li key={p.id} onClick={() => onOpen(p)}>
            <b>
              {POST_ICON[p.kind]} {p.title}
            </b>
            <small>
              {p.rating ? `${"★".repeat(p.rating)} · ` : ""}
              {flag(p.author_flag)} {p.author_name} · {ago(p.created_at, locale, T.now)} · ❤️ {p.likes} · 💬 {p.comments}
            </small>
          </li>
        ))}
      </ul>
      <button className={s.cmBack} onClick={onAll}>
        📝 {T.allBoard} ›
      </button>
    </>
  );
}

function WritePost({ T, locale, area, center, place: fixed, onDone, onCancel }: { T: TT; locale: Locale; area: string; center: () => { lat: number; lon: number } | null; place?: PlaceRef | null; onDone: (p: Post | null, e: string | null) => void; onCancel: () => void }) {
  const [kind, setKind] = useState<PostKind>(fixed ? "review" : "tip");
  const [rating, setRating] = useState(0);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [attach, setAttach] = useState(false);
  const [place, setPlace] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <div className={s.cmForm}>
      <div className={s.cmKinds}>
        {POST_KINDS.map((k) => (
          <button key={k} className={kind === k ? s.on : ""} onClick={() => setKind(k)}>
            {POST_ICON[k]} {T.kinds[k]}
          </button>
        ))}
      </div>
      {fixed && kind === "review" && (
        <div className={s.stars} role="radiogroup" aria-label={T.stars}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" role="radio" aria-checked={rating === n} className={n <= rating ? s.on : ""} onClick={() => setRating(rating === n ? 0 : n)}>
              ★
            </button>
          ))}
          <small>{rating ? `${rating}/5` : T.noStars}</small>
        </div>
      )}
      <input value={title} maxLength={80} placeholder={T.titleF} onChange={(e) => setTitle(e.target.value)} />
      <textarea value={body} maxLength={2000} rows={6} placeholder={T.bodyF} onChange={(e) => setBody(e.target.value)} />
      {!fixed && (
        <label className={s.cmCheck}>
          <input type="checkbox" checked={attach} onChange={(e) => setAttach(e.target.checked)} /> 📍 {T.attach}
        </label>
      )}
      {!fixed && attach && <input value={place} maxLength={80} placeholder={T.placeF} onChange={(e) => setPlace(e.target.value)} />}
      <div className={s.cmRow}>
        <button onClick={onCancel}>{T.cancel}</button>
        <button
          className={s.primary}
          disabled={busy || !title.trim()}
          onClick={async () => {
            setBusy(true);
            const c = fixed ? (fixed.ext ? null : { lat: fixed.lat, lon: fixed.lon }) : attach ? center() : null;
            const name = fixed ? (fixed.ext ? null : fixed.name.slice(0, 80)) : c && place.trim() ? place.trim() : c ? "📍" : null;
            const r = await createPost({
              area, kind, title: title.trim(), body: body.trim(), place: name, lat: c?.lat ?? null, lon: c?.lon ?? null, lang: locale,
              ...(fixed ? { place_id: fixed.id, rating: kind === "review" && rating ? rating : null, ...(kind === "review" && fixed.food ? { board: "food" as const } : {}) } : {}),
            });
            setBusy(false);
            onDone(r.post, r.error);
          }}
        >
          {T.post}
        </button>
      </div>
    </div>
  );
}

function PostView({
  T, locale, post, uid, canWrite, onBack, onFocus, onDm, onReport, onBlock, onLogin, onErr, onDeleted,
}: {
  T: TT; locale: Locale; post: Post; uid: string | null; canWrite: boolean; onBack: () => void; onFocus: (lat: number, lon: number) => void;
  onDm: (u: string, n: string) => void; onReport: (k: "post" | "comment", id: number) => void; onBlock: (u: string) => void; onLogin: () => void;
  onErr: (e: string | null) => void; onDeleted: () => void;
}) {
  const [p, setP] = useState(post);
  const [cmts, setCmts] = useState<Comment[]>([]);
  const [liked, setLiked] = useState(false);
  const [text, setText] = useState("");
  const reload = useCallback(() => void (CHAT_ON ? listComments(post.id, !!uid).then(setCmts) : undefined), [post.id, uid]);
  useEffect(() => {
    reload();
    if (uid) void myLikes([post.id]).then((l) => setLiked(l.has(post.id)));
  }, [post.id, uid, reload]);
  const mine = uid === p.author;
  return (
    <div className={s.cmPost}>
      <button className={s.cmBack} onClick={onBack}>
        {T.back}
      </button>
      <h3>
        {POST_ICON[p.kind]} {p.title}
      </h3>
      <small className={s.meta}>
        {flag(p.author_flag)} {p.author_name} · {ago(p.created_at, locale, T.now)}
      </small>
      {p.rating ? <div className={s.starLine}>{"★".repeat(p.rating)}<span>{"★".repeat(5 - p.rating)}</span></div> : null}
      {p.body && <p className={s.cmText}>{p.body}</p>}
      <div className={s.cmRow}>
        {p.lat != null && p.lon != null && <button onClick={() => onFocus(p.lat!, p.lon!)}>📍 {p.place && p.place !== "📍" ? p.place : T.onMap}</button>}
        {p.lang !== locale && (
          <a href={trUrl(`${p.title}\n\n${p.body}`, locale)} target="_blank" rel="noopener noreferrer">
            🌐 {T.translate}
          </a>
        )}
      </div>
      <div className={s.cmRow}>
        <button
          className={liked ? s.on : ""}
          onClick={async () => {
            if (!uid) return onLogin();
            const on = !liked;
            setLiked(on);
            setP({ ...p, likes: p.likes + (on ? 1 : -1) });
            onErr(await setLike(p.id, on));
          }}
        >
          {liked ? "❤️" : "🤍"} {p.likes}
        </button>
        {CHAT_ON && !mine && <button onClick={() => onDm(p.author, `${flag(p.author_flag)} ${p.author_name}`)}>💬 {T.dm}</button>}
        {!mine && <button onClick={() => onReport("post", p.id)}>🚩 {T.report}</button>}
        {!mine && <button onClick={() => onBlock(p.author)}>🚫 {T.blockU}</button>}
        {mine && (
          <button
            onClick={async () => {
              if (!window.confirm(T.delQ)) return;
              const e = await deletePost(p.id);
              if (e) onErr(e);
              else onDeleted();
            }}
          >
            🗑️ {T.del}
          </button>
        )}
      </div>
      {CHAT_ON && <>
      <h5>
        💬 {T.comments} {cmts.length}
      </h5>
      <ul className={s.cmComments}>
        {cmts.map((c) => (
          <li key={c.id}>
            <b>
              {flag(c.author_flag)} {c.author_name}
            </b>{" "}
            <small>{ago(c.created_at, locale, T.now)}</small>
            <p>{c.body}</p>
            {uid === c.author ? (
              <button onClick={async () => (window.confirm(T.delQ) ? (onErr(await deleteComment(c.id)), reload()) : null)}>{T.del}</button>
            ) : (
              <button onClick={() => onReport("comment", c.id)}>🚩</button>
            )}
          </li>
        ))}
      </ul>
      {canWrite ? (
        <form
          className={s.cmSend}
          onSubmit={async (e) => {
            e.preventDefault();
            if (!text.trim()) return;
            const er = await addComment(p.id, text.trim());
            if (er) return onErr(er);
            setText("");
            reload();
          }}
        >
          <input value={text} maxLength={1000} placeholder={T.commentF} onChange={(e) => setText(e.target.value)} />
          <button className={s.primary}>{T.send}</button>
        </form>
      ) : (
        <button onClick={onLogin}>✏️ {T.commentF}</button>
      )}
      </>}
    </div>
  );
}

function Acts({ T, locale, area, signed, gate, onOpen, onNew }: { T: TT; locale: Locale; area: string; signed: boolean; gate: React.ReactNode; onOpen: (a: Activity) => void; onNew: () => void }) {
  const [list, setList] = useState<Activity[] | null>(null);
  useEffect(() => {
    let stop = false;
    void listActivities(area, signed).then((l) => !stop && setList(l));
    return () => {
      stop = true;
    };
  }, [area, signed]);
  return (
    <>
      {gate ?? (
        <button className={`${s.primary} ${s.cmNew}`} onClick={onNew}>
          🙋 {T.newAct}
        </button>
      )}
      {list && !list.length && <p className={s.meta}>{T.emptyAct}</p>}
      <ul className={s.cmList}>
        {list?.map((a) => (
          <li key={a.id} onClick={() => onOpen(a)} className={s.cmAct}>
            <b>🙋 {a.title}</b>
            <small>
              🕒 {when(a.starts_at, locale)} · 📍 {a.meet_place}
            </small>
            <small>
              {flag(a.host_flag)} {a.host_name} · 👥 {a.joined}/{a.capacity}
              {T.people} {a.joined >= a.capacity && `· ${T.full}`}
            </small>
          </li>
        ))}
      </ul>
      <p className={s.cmSafety}>🛡️ {T.safety}</p>
    </>
  );
}

function localInput(d: Date) {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

function WriteAct({ T, area, center, onDone, onCancel }: { T: TT; area: string; center: () => { lat: number; lon: number } | null; onDone: (a: Activity | null, e: string | null) => void; onCancel: () => void }) {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [at, setAt] = useState(() => {
    const d = new Date(Date.now() + 2 * 3600e3);
    d.setMinutes(0, 0, 0);
    return localInput(d);
  });
  const [where, setWhere] = useState("");
  const [cap, setCap] = useState(6);
  const [busy, setBusy] = useState(false);
  return (
    <div className={s.cmForm}>
      <input value={title} maxLength={80} placeholder={`${T.titleF} (예: 성수 카페 투어 / Seongsu café hop)`} onChange={(e) => setTitle(e.target.value)} />
      <textarea value={body} maxLength={1000} rows={4} placeholder={T.bodyF} onChange={(e) => setBody(e.target.value)} />
      <label className={s.cmField}>
        🕒 {T.when}
        <input type="datetime-local" value={at} onChange={(e) => setAt(e.target.value)} />
      </label>
      <label className={s.cmField}>
        📍 {T.where}
        <input value={where} maxLength={80} placeholder={T.placeF} onChange={(e) => setWhere(e.target.value)} />
      </label>
      <small className={s.meta}>{T.whereHint}</small>
      <label className={s.cmField}>
        👥 {T.cap}
        <select value={cap} onChange={(e) => setCap(Number(e.target.value))}>
          {[2, 3, 4, 5, 6, 8, 10, 12, 15, 20].map((n) => (
            <option key={n} value={n}>
              {n}
              {T.people}
            </option>
          ))}
        </select>
      </label>
      <p className={s.cmSafety}>🛡️ {T.safety}</p>
      <div className={s.cmRow}>
        <button onClick={onCancel}>{T.cancel}</button>
        <button
          className={s.primary}
          disabled={busy || !title.trim() || !where.trim()}
          onClick={async () => {
            const c = center();
            if (!c) return;
            setBusy(true);
            const r = await createActivity({ area, title: title.trim(), body: body.trim(), starts_at: new Date(at).toISOString(), meet_place: where.trim(), lat: c.lat, lon: c.lon, capacity: cap });
            setBusy(false);
            onDone(r.activity, r.error);
          }}
        >
          {T.post}
        </button>
      </div>
    </div>
  );
}

function ActView({
  T, locale, act, uid, canWrite, onBack, onFocus, onLogin, onErr, onReport, onRoom, onChanged,
}: {
  T: TT; locale: Locale; act: Activity; uid: string | null; canWrite: boolean; onBack: () => void; onFocus: (lat: number, lon: number) => void;
  onLogin: () => void; onErr: (e: string | null) => void; onReport: (k: "activity", id: number) => void; onRoom: (id: number, title: string) => void; onChanged: () => void;
}) {
  const [a, setA] = useState(act);
  const [members, setMembers] = useState<Member[]>([]);
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => {
    if (uid) void activityMembers(act.id).then(setMembers);
  }, [act.id, uid]);
  useEffect(load, [load]);
  const isHost = uid === a.host;
  const inIt = members.some((m) => m.user_id === uid);
  return (
    <div className={s.cmPost}>
      <button className={s.cmBack} onClick={onBack}>
        {T.back}
      </button>
      <h3>🙋 {a.title}</h3>
      <div className={s.cmFacts}>
        <span>
          🕒 <b>{when(a.starts_at, locale)}</b>
        </span>
        <span>
          📍 <b>{a.meet_place}</b> <button onClick={() => onFocus(a.lat, a.lon)}>{T.onMap}</button>
        </span>
        <span>
          👥 <b>
            {a.joined}/{a.capacity}
          </b>
          {T.people} · {T.host} {flag(a.host_flag)} {a.host_name}
        </span>
      </div>
      {a.body && <p className={s.cmText}>{a.body}</p>}
      {uid && members.length > 0 && (
        <div className={s.cmMembers}>
          <small>{T.members}</small>
          {members.map((m) => (
            <span key={m.user_id}>
              {flag(m.flag)} {m.name}
            </span>
          ))}
        </div>
      )}
      <div className={s.cmRow}>
        {!uid || !canWrite ? (
          <button className={s.primary} onClick={onLogin}>
            🙋 {T.join}
          </button>
        ) : inIt ? (
          <>
            {CHAT_ON && a.room_id && (
              <button className={s.primary} onClick={() => onRoom(a.room_id!, `🙋 ${a.title}`)}>
                💬 {T.openRoom}
              </button>
            )}
            <button
              disabled={busy}
              onClick={async () => {
                if (!window.confirm(isHost ? T.cancelAct : T.leave)) return;
                setBusy(true);
                const e = await leaveActivity(a.id);
                setBusy(false);
                if (e) return onErr(e);
                onChanged();
                if (isHost) onBack();
                else {
                  setA({ ...a, joined: a.joined - 1 });
                  load();
                }
              }}
            >
              {isHost ? `❌ ${T.cancelAct}` : T.leave}
            </button>
          </>
        ) : (
          <button
            className={s.primary}
            disabled={busy || a.joined >= a.capacity}
            onClick={async () => {
              setBusy(true);
              const r = await joinActivity(a.id);
              setBusy(false);
              if (r.error) return onErr(r.error);
              setA({ ...a, joined: a.joined + 1 });
              load();
              onChanged();
              if (CHAT_ON && r.room) onRoom(r.room, `🙋 ${a.title}`);
            }}
          >
            {a.joined >= a.capacity ? T.full : `🙋 ${T.join}`}
          </button>
        )}
        {!isHost && <button onClick={() => onReport("activity", a.id)}>🚩 {T.report}</button>}
      </div>
      <p className={s.cmSafety}>🛡️ {T.safety}</p>
    </div>
  );
}

function Rooms({ T, locale, onOpen, onUnread }: { T: TT; locale: Locale; onOpen: (r: Room) => void; onUnread: (n: number) => void }) {
  const [list, setList] = useState<Room[] | null>(null);
  useEffect(() => {
    let stop = false;
    let off: (() => void) | null = null;
    const load = () =>
      void myRooms().then((l) => {
        if (stop) return;
        setList(l);
        onUnread(l.reduce((n, r) => n + r.unread, 0));
      });
    load();
    void onMessages(load).then((f) => (stop ? f() : (off = f)));
    return () => {
      stop = true;
      off?.();
    };
  }, [onUnread]);
  if (list && !list.length) return <p className={s.meta}>{T.emptyChat}</p>;
  return (
    <ul className={s.cmList}>
      {list?.map((r) => (
        <li key={r.id} onClick={() => onOpen(r)} className={s.cmRoom}>
          <b>
            {r.kind === "dm" ? `${flag(r.flag)} ${r.title ?? ""}` : `🙋 ${r.title ?? ""}`}
            {r.unread > 0 && <i>{r.unread}</i>}
          </b>
          <small>
            {r.last_text ?? ""} {r.last_at && `· ${ago(r.last_at, locale, T.now)}`}
          </small>
        </li>
      ))}
    </ul>
  );
}

function RoomView({
  T, locale, room, uid, onBack, onReport, onBlock, onErr,
}: {
  T: TT; locale: Locale; room: { id: number; title: string; other?: string | null; activity?: number | null }; uid: string; onBack: () => void;
  onReport: (k: "message", id: number) => void; onBlock: (u: string) => void; onErr: (e: string | null) => void;
}) {
  const [msgs, setMsgs] = useState<Message[]>([]);
  const [text, setText] = useState("");
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let stop = false;
    let off: (() => void) | null = null;
    void loadMessages(room.id).then((l) => !stop && setMsgs(l));
    void markRead(room.id);
    void onMessages((m) => {
      setMsgs((l) => (l.some((x) => x.id === m.id) ? l : [...l, m]));
      void markRead(room.id);
    }, room.id).then((f) => (stop ? f() : (off = f)));
    // 실시간이 끊겨도 15초마다 맞춰 봄
    const poll = window.setInterval(() => void loadMessages(room.id).then((l) => !stop && setMsgs(l)), 15000);
    return () => {
      stop = true;
      off?.();
      window.clearInterval(poll);
    };
  }, [room.id]);
  useEffect(() => {
    box.current?.scrollTo({ top: box.current.scrollHeight });
  }, [msgs.length]);
  const grouped = useMemo(() => msgs, [msgs]);
  return (
    <div className={s.cmChat}>
      <div className={s.cmChatHead}>
        <button className={s.cmBack} onClick={onBack}>
          ←
        </button>
        <b>{room.title}</b>
        {room.other && <button onClick={() => onBlock(room.other!)}>🚫 {T.blockU}</button>}
      </div>
      <div className={s.cmMsgs} ref={box}>
        {grouped.map((m) =>
          m.system ? (
            <p key={m.id} className={s.cmSys}>
              {m.body}
            </p>
          ) : (
            <div key={m.id} className={m.author === uid ? s.cmMine : s.cmTheirs}>
              {m.author !== uid && (
                <small>
                  {flag(m.author_flag)} {m.author_name}
                </small>
              )}
              <p>{m.body}</p>
              <small>
                {ago(m.created_at, locale, T.now)}
                {m.author !== uid && (
                  <>
                    {" "}
                    <a href={trUrl(m.body, locale)} target="_blank" rel="noopener noreferrer">
                      🌐
                    </a>{" "}
                    <button onClick={() => onReport("message", m.id)}>🚩</button>
                  </>
                )}
              </small>
            </div>
          ),
        )}
      </div>
      <form
        className={s.cmSend}
        onSubmit={async (e) => {
          e.preventDefault();
          const b = text.trim();
          if (!b) return;
          setText("");
          const er = await sendMessage(room.id, b);
          if (er) {
            setText(b);
            onErr(er);
          } else void loadMessages(room.id).then(setMsgs);
        }}
      >
        <input value={text} maxLength={1000} placeholder={T.typing} onChange={(e) => setText(e.target.value)} />
        <button className={s.primary}>{T.send}</button>
      </form>
    </div>
  );
}
