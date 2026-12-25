"use client";
// 정보 기여자·로컬 가이드: 가입 화면의 체크박스·동네 고르기(HelperFields), 내 정보의 상자(HelperBox: 신청·글쓰기·내가 쓴 것),
// 올라온 글 보여 주기(TipList). 자료·권한은 lib/localTips.ts
import { useEffect, useRef, useState } from "react";
import { flag } from "@/lib/account";
import { AREAS, getArea } from "@/lib/areas";
import { CITIES, cityOf, type CityId } from "@/lib/cities";
import { report } from "@/lib/community";
import { translateUrl } from "@/lib/details";
import type { Locale } from "@/lib/i18n";
import {
  deleteTip, loadHelper, MAX_HOME, myTips, NO_HELPER, saveHelper, submitTip, TIP_ICON, TIP_KINDS,
  type Helper, type HelperPick, type HelperRole, type LocalTip, type MyTip, type TipKind,
} from "@/lib/localTips";
import { PLACES } from "@/lib/places";
import g from "./LocalGuide.module.css";

export const LG_TX = {
  ko: {
    title: "동네 정보 나누기", why: "사는 동네나 잘 아는 곳의 이야기를 여행자에게 들려주세요. 체크는 선택이에요.",
    roles: {
      contributor: ["정보 기여자", "맛집, 조용한 길, 조심할 것처럼 직접 아는 정보를 올려요. 확인한 뒤에 실려요."],
      guide: ["로컬 가이드", "한 동네를 속속들이 아는 분에게 드리는 배지예요. 확인되면 이름 옆에 배지가 붙고, 맡은 지역 글은 바로 실려요."],
    },
    areas: "내 동네·잘 아는 지역", max: `${MAX_HOME}곳까지`, find: "지역 이름으로 찾기", need: "지역을 한 곳 이상 골라 주세요.", none: "맞는 지역이 없어요",
    intro: "이 동네와 어떤 인연이 있나요?", introPh: "예: 망원동에서 12년째 살고 있어요", introHint: "가이드 확인에만 쓰고 다른 사람에게 보이지 않아요.",
    rules: "직접 아는 것만 적어 주세요. 광고, 링크, 남의 글 옮기기는 안 돼요. 글에는 닉네임과 나라가 함께 보여요. 로컬 가이드는 이 앱의 배지일 뿐, 돈을 받고 안내하는 자격(관광통역안내사)이 아니에요.",
    save: "저장", saved: "저장했어요", edit: "신청 내용 고치기", close: "접기",
    pending: "로컬 가이드 신청을 확인하고 있어요. 그동안 쓴 글은 확인한 뒤에 실려요.", pendingMore: "새로 더한 지역을 확인하고 있어요. 그 지역 글은 확인한 뒤에 실려요.", loginFirst: "로그인하거나 가입하면 동네 정보를 쓸 수 있어요. 가입할 때 정보 기여자나 로컬 가이드를 골라 주세요.", approved: "로컬 가이드예요. 맡은 지역:", rejected: "이번에는 승인하지 못했어요.", retry: "소개나 지역을 고쳐 저장하면 다시 확인해요.",
    write: "동네 정보 쓰기", kind: "어떤 이야기예요?", kinds: { food: "먹을 곳", spot: "가 볼 곳", walk: "걷기 좋은 길", shop: "가게·살 것", tip: "알아 두면 좋은 것", care: "조심할 것" } as Record<TipKind, string>,
    head: "제목", headPh: "예: 시장 안쪽 칼국수 골목", body: "내용", bodyPh: "언제 가면 좋은지, 무엇이 좋은지 아는 대로 적어 주세요 (10자 이상)", place: "장소 (선택)", placePh: "목록에서 고르면 지도에 이어져요",
    send: "올리기", sentOk: "올렸어요. 지금부터 보여요.", sentWait: "보냈어요. 확인한 뒤에 실려요.", mine: "내가 쓴 글",
    st: { pending: "확인 중", approved: "실림", rejected: "돌려보냄", hidden: "가려짐" } as Record<string, string>, del: "지우기", delSure: "이 글을 지울까요?",
    listH: "동네 사람이 알려 줘요", empty: (n: string) => `${n} 이야기가 아직 없어요. 이 동네를 잘 아신다면 첫 글을 남겨 주세요.`, more: (n: number) => `${n}개 더 보기`,
    tr: "번역해서 보기", map: "지도에서 보기", rep: "신고", repAsk: "무엇이 문제인가요? (틀린 정보, 광고 등)", repOk: "신고했어요. 확인할게요.", repLogin: "신고는 로그인한 뒤에 할 수 있어요.",
    err: { login: "먼저 로그인해 주세요", banned: "커뮤니티 이용이 멈춰 있어요", nickname: "닉네임을 먼저 정해 주세요", merchant_account: "가맹점 계정으로는 쓸 수 없어요", role: "먼저 정보 기여자나 로컬 가이드를 골라 저장해 주세요", area: "저장해 둔 내 동네의 글만 쓸 수 있어요", length: "제목은 2~60자, 내용은 10~600자로 적어 주세요", link: "링크는 넣을 수 없어요", slowdown: "오늘은 많이 쓰셨어요. 내일 다시 올려 주세요", error: "잠시 뒤 다시 해 주세요" } as Record<string, string>,
  },
  en: {
    title: "Share local knowledge", why: "Tell travelers about the neighborhood you live in or know well. This is optional.",
    roles: {
      contributor: ["Contributor", "Post what you know first-hand: places to eat, quiet walks, things to watch out for. Posts appear after a quick check."],
      guide: ["Local guide", "A badge for people who really know a neighborhood. Once confirmed, it shows next to your name and posts about your areas go live right away."],
    },
    areas: "My neighborhood / areas I know", max: `up to ${MAX_HOME}`, find: "Find an area", need: "Please pick at least one area.", none: "No matching area",
    intro: "How do you know this area?", introPh: "e.g. I've lived in Mangwon-dong for 12 years", introHint: "Used only to confirm local guides. Other users can't see it.",
    rules: "Please write only what you know yourself. No ads, links or copied text. Your nickname and country are shown with your posts. Local guide is a badge in this app. It is not a license to guide tourists for pay.",
    save: "Save", saved: "Saved", edit: "Edit my details", close: "Close",
    pending: "We're checking your local guide request. Until then, your posts appear after a check.", pendingMore: "We're checking the areas you added. Posts about them appear after a check.", loginFirst: "Sign in or sign up to write local tips. Choose contributor or local guide when you sign up.", approved: "You're a local guide for:", rejected: "We couldn't approve this request.", retry: "Edit your intro or areas and save to ask again.",
    write: "Write a local tip", kind: "What is it about?", kinds: { food: "Food", spot: "Place to see", walk: "Nice walk", shop: "Shops", tip: "Good to know", care: "Watch out" } as Record<TipKind, string>,
    head: "Title", headPh: "e.g. Noodle alley inside the market", body: "Details", bodyPh: "When to go, what's good about it (10+ characters)", place: "Place (optional)", placePh: "Pick from the list to link the map",
    send: "Post", sentOk: "Posted. It's visible now.", sentWait: "Sent. It will appear after a check.", mine: "My posts",
    st: { pending: "Being checked", approved: "Live", rejected: "Returned", hidden: "Hidden" } as Record<string, string>, del: "Delete", delSure: "Delete this post?",
    listH: "From people who know the area", empty: (n: string) => `No local tips for ${n} yet. If you know it well, be the first to share one.`, more: (n: number) => `Show ${n} more`,
    tr: "Translate", map: "Show on map", rep: "Report", repAsk: "What's wrong with it? (wrong info, ad, etc.)", repOk: "Reported. We'll take a look.", repLogin: "Please sign in to report.",
    err: { login: "Please sign in first", banned: "Your community access is paused", nickname: "Please set a nickname first", merchant_account: "Business accounts can't post tips", role: "Choose contributor or local guide and save first", area: "You can post only about the areas you saved", length: "Title: 2–60 characters. Details: 10–600", link: "Links aren't allowed", slowdown: "That's a lot for one day. Please come back tomorrow", error: "Please try again shortly" } as Record<string, string>,
  },
  zh: {
    title: "分享街区信息", why: "把你住的街区或熟悉的地方介绍给游客吧。可以不选。",
    roles: {
      contributor: ["信息贡献者", "分享亲自了解的信息：美食、安静的小路、需要注意的事。审核后显示。"],
      guide: ["本地向导", "颁给非常熟悉某个街区的人的徽章。确认后会显示在名字旁，你负责地区的内容会立即发布。"],
    },
    areas: "我的街区·熟悉的地区", max: `最多${MAX_HOME}个`, find: "按名称查找地区", need: "请至少选择一个地区。", none: "没有符合的地区",
    intro: "你和这个街区有什么缘分？", introPh: "例：在望远洞住了12年", introHint: "只用于确认向导资格，其他人看不到。",
    rules: "请只写自己了解的内容。不能发广告、链接或转载。昵称和国家会与内容一起显示。“本地向导”只是本应用的徽章，不是收费导游的资格。",
    save: "保存", saved: "已保存", edit: "修改申请内容", close: "收起",
    pending: "正在确认你的本地向导申请。在此期间，内容会在审核后显示。", pendingMore: "正在确认你新增的地区，这些地区的内容会在审核后显示。", loginFirst: "登录或注册后即可写街区信息。注册时请选择信息贡献者或本地向导。", approved: "你是本地向导，负责地区：", rejected: "这次未能通过。", retry: "修改介绍或地区并保存，我们会重新确认。",
    write: "写街区信息", kind: "是哪方面的内容？", kinds: { food: "美食", spot: "值得去", walk: "适合散步", shop: "店铺·购物", tip: "实用信息", care: "需要注意" } as Record<TipKind, string>,
    head: "标题", headPh: "例：市场里的刀削面小巷", body: "内容", bodyPh: "什么时候去好、好在哪里，请写下你知道的（10字以上）", place: "地点（可选）", placePh: "从列表中选择可连接地图",
    send: "发布", sentOk: "已发布，现在可以看到了。", sentWait: "已提交，审核后显示。", mine: "我写的内容",
    st: { pending: "审核中", approved: "已显示", rejected: "已退回", hidden: "已隐藏" } as Record<string, string>, del: "删除", delSure: "要删除这条内容吗？",
    listH: "本地人告诉你", empty: (n: string) => `还没有关于${n}的内容。如果你熟悉这里，欢迎写下第一条。`, more: (n: number) => `再看${n}条`,
    tr: "翻译查看", map: "在地图上看", rep: "举报", repAsk: "有什么问题？（信息错误、广告等）", repOk: "已举报，我们会确认。", repLogin: "登录后才能举报。",
    err: { login: "请先登录", banned: "你的社区功能已暂停", nickname: "请先设置昵称", merchant_account: "商家账号不能发布", role: "请先选择信息贡献者或本地向导并保存", area: "只能发布已保存地区的内容", length: "标题2~60字，内容10~600字", link: "不能包含链接", slowdown: "今天发布得很多了，请明天再来", error: "请稍后再试" } as Record<string, string>,
  },
  ja: {
    title: "地元の情報をシェア", why: "住んでいる街やよく知る場所を旅行者に教えてください。チェックは任意です。",
    roles: {
      contributor: ["情報提供者", "おいしい店、静かな道、気をつけることなど、自分で知っている情報を投稿できます。確認後に掲載されます。"],
      guide: ["ローカルガイド", "ある街をよく知る人に贈るバッジです。確認されると名前の横に表示され、担当エリアの投稿はすぐ掲載されます。"],
    },
    areas: "自分の街・よく知るエリア", max: `${MAX_HOME}か所まで`, find: "エリア名で探す", need: "エリアを1か所以上選んでください。", none: "該当するエリアがありません",
    intro: "この街とはどんなご縁ですか？", introPh: "例：望遠洞に12年住んでいます", introHint: "ガイドの確認だけに使い、ほかの人には見えません。",
    rules: "自分で知っていることだけを書いてください。広告、リンク、転載はできません。投稿にはニックネームと国が表示されます。ローカルガイドはこのアプリのバッジで、有料で案内する資格ではありません。",
    save: "保存", saved: "保存しました", edit: "申請内容を直す", close: "閉じる",
    pending: "ローカルガイドの申請を確認中です。それまでの投稿は確認後に掲載されます。", pendingMore: "追加したエリアを確認中です。そのエリアの投稿は確認後に掲載されます。", loginFirst: "ログインまたは登録すると地元情報を書けます。登録のときに情報提供者かローカルガイドを選んでください。", approved: "ローカルガイドです。担当エリア：", rejected: "今回は承認できませんでした。", retry: "紹介文やエリアを直して保存すると、もう一度確認します。",
    write: "地元情報を書く", kind: "どんな情報ですか？", kinds: { food: "食べる", spot: "見どころ", walk: "散歩道", shop: "お店・買い物", tip: "知っておくと便利", care: "気をつけること" } as Record<TipKind, string>,
    head: "タイトル", headPh: "例：市場の奥のカルグクス横丁", body: "内容", bodyPh: "いつ行くとよいか、何がよいかを書いてください（10文字以上）", place: "場所（任意）", placePh: "一覧から選ぶと地図につながります",
    send: "投稿する", sentOk: "投稿しました。もう表示されています。", sentWait: "送信しました。確認後に掲載されます。", mine: "自分の投稿",
    st: { pending: "確認中", approved: "掲載中", rejected: "差し戻し", hidden: "非表示" } as Record<string, string>, del: "削除", delSure: "この投稿を削除しますか？",
    listH: "地元の人が教えます", empty: (n: string) => `${n}の情報はまだありません。この街に詳しければ、最初の投稿をどうぞ。`, more: (n: number) => `あと${n}件を見る`,
    tr: "翻訳して見る", map: "地図で見る", rep: "通報", repAsk: "どんな問題ですか？（誤った情報、広告など）", repOk: "通報しました。確認します。", repLogin: "通報はログイン後にできます。",
    err: { login: "先にログインしてください", banned: "コミュニティの利用が停止中です", nickname: "先にニックネームを設定してください", merchant_account: "店舗アカウントでは投稿できません", role: "先に情報提供者かローカルガイドを選んで保存してください", area: "保存した自分のエリアの投稿だけ書けます", length: "タイトルは2〜60文字、内容は10〜600文字です", link: "リンクは入れられません", slowdown: "今日はたくさん投稿しました。また明日どうぞ", error: "少し後でもう一度どうぞ" } as Record<string, string>,
  },
};
type LT = (typeof LG_TX)["ko"];
const ROLE_ICON: Record<HelperRole, string> = { contributor: "✍️", guide: "🧭" };
/** '경복궁 · 서촌 · 북촌' → 짧게 앞 두 곳까지 */
const shortArea = (id: string, l: Locale) => getArea(id).name[l].split(/\s*[·・]\s*/).slice(0, 2).join("·");

/** 체크박스 두 개 + 동네 고르기 + 소개 (가입 화면·내 정보에서 같이 씀) */
export function HelperFields({ locale: l, value: v, onChange }: { locale: Locale; value: HelperPick; onChange: (p: HelperPick) => void }) {
  const T: LT = LG_TX[l];
  const [city, setCity] = useState<CityId>(() => cityOf(v.areas[0] ? getArea(v.areas[0]) : null));
  const [q, setQ] = useState("");
  const on = v.roles.length > 0;
  const toggle = (r: HelperRole) => onChange({ ...v, roles: v.roles.includes(r) ? v.roles.filter((x) => x !== r) : [...v.roles, r] });
  const pick = (id: string) => onChange({ ...v, areas: v.areas.includes(id) ? v.areas.filter((x) => x !== id) : [...v.areas, id].slice(0, MAX_HOME) });
  const key = q.trim().toLowerCase();
  const pool = AREAS.filter((a) => (key ? Object.values(a.name).some((n) => n.toLowerCase().includes(key)) : cityOf(a) === city));
  return (
    <div className={g.wrap}>
      {(["contributor", "guide"] as const).map((r) => (
        <label key={r} className={`${g.role} ${v.roles.includes(r) ? g.roleOn : ""}`}>
          <input type="checkbox" checked={v.roles.includes(r)} onChange={() => toggle(r)} />
          <span>
            {ROLE_ICON[r]} {T.roles[r][0]}
            <small>{T.roles[r][1]}</small>
          </span>
        </label>
      ))}
      {on && (
        <>
          <span className={g.label}>
            📍 {T.areas} <small className={g.hint}>({T.max})</small>
          </span>
          {v.areas.length > 0 ? (
            <div className={g.chips}>
              {v.areas.map((id) => (
                <button key={id} type="button" className={g.on} onClick={() => pick(id)}>
                  {shortArea(id, l)} ✕
                </button>
              ))}
            </div>
          ) : (
            <p className={g.hint}>{T.need}</p>
          )}
          <input className={g.field} type="search" value={q} placeholder={T.find} aria-label={T.find} onChange={(e) => setQ(e.target.value)} />
          {!key && (
            <div className={g.chips}>
              {CITIES.map((c) => (
                <button key={c.id} type="button" className={c.id === city ? g.on : ""} aria-pressed={c.id === city} onClick={() => setCity(c.id)}>
                  {c.name[l]}
                </button>
              ))}
            </div>
          )}
          <div className={`${g.chips} ${g.pool}`}>
            {pool.map((a) => (
              <button key={a.id} type="button" className={v.areas.includes(a.id) ? g.on : ""} aria-pressed={v.areas.includes(a.id)} disabled={!v.areas.includes(a.id) && v.areas.length >= MAX_HOME} onClick={() => pick(a.id)}>
                {shortArea(a.id, l)}
              </button>
            ))}
            {pool.length === 0 && <p className={g.hint}>{T.none}</p>}
          </div>
          {v.roles.includes("guide") && (
            <label className={g.wrap}>
              <span className={g.label}>{T.intro}</span>
              <input className={g.field} maxLength={200} value={v.intro} placeholder={T.introPh} onChange={(e) => onChange({ ...v, intro: e.target.value })} />
              <span className={g.hint}>{T.introHint}</span>
            </label>
          )}
          <p className={g.hint}>{T.rules}</p>
        </>
      )}
    </div>
  );
}

/** 내 정보의 '동네 정보 나누기': 신청·확인 상태, 글쓰기, 내가 쓴 글 */
export function HelperBox({ locale: l, focus }: { locale: Locale; focus?: boolean }) {
  const T: LT = LG_TX[l];
  const [h, setH] = useState<Helper | null>(null);
  const [draft, setDraft] = useState<HelperPick>(NO_HELPER);
  const [mine, setMine] = useState<MyTip[]>([]);
  const [open, setOpen] = useState<"" | "edit" | "write">("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const load = async () => {
    const [x, m] = await Promise.all([loadHelper(), myTips()]);
    if (x) {
      setH(x);
      setDraft({ roles: x.roles, areas: x.areas, intro: x.intro });
    }
    setMine(m);
    return x;
  };
  useEffect(() => {
    let dead = false;
    void Promise.all([loadHelper(), myTips()]).then(([x, m]) => {
      if (dead || !x) return;
      setH(x);
      setDraft({ roles: x.roles, areas: x.areas, intro: x.intro });
      setMine(m);
      if (focus) {
        if (x.roles.length && x.areas.length) setOpen("write");
        window.setTimeout(() => root.current?.scrollIntoView({ block: "start", behavior: "smooth" }), 60);
      }
    });
    return () => {
      dead = true;
    };
  }, [focus]);
  if (!h) return null;
  const joined = h.roles.length > 0 && h.areas.length > 0;
  const editing = !joined || open === "edit";
  return (
    <div className={`${g.box} ${g.wrap}`} ref={root}>
      <h5>🏡 {T.title}</h5>
      {!joined && <p className={g.hint}>{T.why}</p>}
      {joined && (
        <p className={g.hint}>
          {h.roles.map((r) => `${ROLE_ICON[r]} ${T.roles[r][0]}`).join(" · ")} · 📍 {h.areas.map((id) => shortArea(id, l)).join(", ")}
        </p>
      )}
      {h.guideAreas.length > 0 && (
        <p className={`${g.status} ${g.ok}`}>
          ✅ {T.approved} {h.guideAreas.map((id) => shortArea(id, l)).join(", ")}
        </p>
      )}
      {h.status === "pending" && <p className={g.status}>⏳ {h.guideAreas.length ? T.pendingMore : T.pending}</p>}
      {h.status === "rejected" && (
        <p className={`${g.status} ${g.bad}`}>
          {T.rejected} {h.note && `(${h.note}) `}
          {T.retry}
        </p>
      )}
      {editing && (
        <>
          <HelperFields locale={l} value={draft} onChange={setDraft} />
          {(draft.roles.length > 0 || h.roles.length > 0) && (
            <div className={g.row}>
              <button
                className={g.go}
                disabled={busy || (draft.roles.length > 0 && !draft.areas.length)}
                onClick={async () => {
                  setBusy(true);
                  const e = await saveHelper(draft);
                  if (!e) await load();
                  setBusy(false);
                  setOpen("");
                  setMsg(e ? T.err[e] : `✅ ${T.saved}`);
                }}
              >
                {T.save}
              </button>
              {joined && (
                <button className={g.ghost} onClick={() => (setOpen(""), setDraft({ roles: h.roles, areas: h.areas, intro: h.intro }))}>
                  {T.close}
                </button>
              )}
            </div>
          )}
        </>
      )}
      {joined && open === "" && (
        <div className={g.row}>
          <button className={g.go} onClick={() => (setOpen("write"), setMsg(""))}>
            ＋ {T.write}
          </button>
          <button className={g.ghost} onClick={() => (setOpen("edit"), setMsg(""))}>
            {T.edit}
          </button>
        </div>
      )}
      {joined && open === "write" && (
        <TipForm
          locale={l}
          areas={h.areas}
          onClose={() => setOpen("")}
          onSent={(st) => {
            setOpen("");
            setMsg(`🎉 ${st === "approved" ? T.sentOk : T.sentWait}`);
            void load();
          }}
        />
      )}
      {msg && (
        <p className={g.hint} role="status">
          {msg}
        </p>
      )}
      {mine.length > 0 && (
        <div>
          <span className={g.label}>
            {T.mine} ({mine.length})
          </span>
          {mine.map((t) => (
            <div key={t.id} className={g.tip}>
              <span className={g.kind}>
                {TIP_ICON[t.kind]} {shortArea(t.area, l)}
              </span>
              <b>{t.title}</b>
              {t.reject_reason && <p>↩️ {t.reject_reason}</p>}
              <div className={g.by}>
                <span>{T.st[t.hidden ? "hidden" : t.status]}</span>
                <span>{t.created_at.slice(0, 10)}</span>
                <button
                  onClick={async () => {
                    if (window.confirm(T.delSure) && (await deleteTip(t))) setMine((m) => m.filter((x) => x.id !== t.id));
                  }}
                >
                  {T.del}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function TipForm({ locale: l, areas, onClose, onSent }: { locale: Locale; areas: string[]; onClose: () => void; onSent: (st: "pending" | "approved") => void }) {
  const T: LT = LG_TX[l];
  const [area, setArea] = useState(areas[0]);
  const [kind, setKind] = useState<TipKind>("food");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [place, setPlace] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const list = PLACES.filter((p) => p.area === area);
  const send = async () => {
    setBusy(true);
    setMsg("");
    const p = list.find((x) => x.name[l] === place.trim());
    const r = await submitTip({ area, kind, title, body, lang: l, place: place.trim() ? { name: p ? p.name.ko : place.trim(), id: p?.id, lat: p?.lat, lon: p?.lon } : undefined });
    setBusy(false);
    if (r.status) onSent(r.status);
    else setMsg(T.err[r.error ?? "error"]);
  };
  return (
    <div className={g.wrap}>
      <div className={g.chips}>
        {areas.map((id) => (
          <button key={id} type="button" className={id === area ? g.on : ""} aria-pressed={id === area} onClick={() => (setArea(id), setPlace(""))}>
            📍 {shortArea(id, l)}
          </button>
        ))}
      </div>
      <span className={g.label}>{T.kind}</span>
      <div className={g.chips}>
        {TIP_KINDS.map((k) => (
          <button key={k} type="button" className={k === kind ? g.on : ""} aria-pressed={k === kind} onClick={() => setKind(k)}>
            {TIP_ICON[k]} {T.kinds[k]}
          </button>
        ))}
      </div>
      <label className={g.wrap}>
        <span className={g.label}>{T.head}</span>
        <input className={g.field} maxLength={60} value={title} placeholder={T.headPh} onChange={(e) => setTitle(e.target.value)} />
      </label>
      <label className={g.wrap}>
        <span className={g.label}>
          {T.body} <small className={g.hint}>{body.trim().length}/600</small>
        </span>
        <textarea className={g.field} maxLength={600} value={body} placeholder={T.bodyPh} onChange={(e) => setBody(e.target.value)} />
      </label>
      <label className={g.wrap}>
        <span className={g.label}>{T.place}</span>
        <input className={g.field} maxLength={80} value={place} placeholder={T.placePh} list="kqm-tip-places" onChange={(e) => setPlace(e.target.value)} />
        <datalist id="kqm-tip-places">
          {list.map((p) => (
            <option key={p.id} value={p.name[l]} />
          ))}
        </datalist>
      </label>
      {msg && <p className={`${g.status} ${g.bad}`}>{msg}</p>}
      <div className={g.row}>
        <button className={g.go} disabled={busy || title.trim().length < 2 || body.trim().length < 10} onClick={() => void send()}>
          {T.send}
        </button>
        <button className={g.ghost} onClick={onClose}>
          {T.close}
        </button>
      </div>
    </div>
  );
}

/** 올라온 동네 정보 */
export function TipList({ locale: l, tips, first = 4, onMap }: { locale: Locale; tips: LocalTip[]; first?: number; onMap?: (t: LocalTip) => void }) {
  const T: LT = LG_TX[l];
  const [all, setAll] = useState(false);
  const [gone, setGone] = useState<number[]>([]);
  const [msg, setMsg] = useState("");
  const list = tips.filter((t) => !gone.includes(t.id));
  const placeName = (t: LocalTip) => PLACES.find((p) => p.id === t.place_id)?.name[l] ?? t.place; // 우리 장소면 화면 말로
  return (
    <div>
      {(all ? list : list.slice(0, first)).map((t) => (
        <article key={t.id} className={g.tip}>
          <span className={g.kind}>
            {TIP_ICON[t.kind]} {T.kinds[t.kind]}
          </span>
          <br />
          <b lang={t.lang}>{t.title}</b>
          <p lang={t.lang}>{t.body}</p>
          <div className={g.by}>
            <span>
              {flag(t.flag)} {t.name}
            </span>
            {t.guide && <span className={g.badge}>🧭 {T.roles.guide[0]}</span>}
            {t.place && (t.lat == null || !onMap) && <span>📍 {placeName(t)}</span>}
            {t.place && t.lat != null && onMap && (
              <button onClick={() => onMap(t)} title={T.map}>
                📍 {placeName(t)}
              </button>
            )}
            {t.lang !== l && (
              <a href={translateUrl(`${t.title}\n${t.body}`, l)} target="_blank" rel="noopener noreferrer">
                {T.tr}
              </a>
            )}
            <button
              onClick={async () => {
                const why = window.prompt(T.repAsk);
                if (why === null) return;
                const e = await report("tip", t.id, why);
                setMsg(e ? T.repLogin : T.repOk);
                if (!e) setGone((x) => [...x, t.id]);
              }}
            >
              {T.rep}
            </button>
          </div>
        </article>
      ))}
      {!all && list.length > first && (
        <button className={g.ghost} onClick={() => setAll(true)}>
          {T.more(list.length - first)}
        </button>
      )}
      {msg && (
        <p className={g.hint} role="status">
          {msg}
        </p>
      )}
    </div>
  );
}
