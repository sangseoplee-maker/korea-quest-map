"use client";

import Link from "next/link";
import { useState } from "react";
import { COUNTRIES, flag, forgotPassword, ID_RE, idAvailable, recoveryStatus, removeRecovery, resendRecovery, resetPassword, setRecovery, signIn, signUp, verifyRecovery, type RecoveryStatus, type Resident, type TravelPrefs } from "@/lib/account";
import { useEffect } from "react";
import type { Locale } from "@/lib/i18n";
import { PALACE } from "@/lib/icons";
import { isNative } from "@/lib/native";
import { NO_HELPER, saveHelper, tipsReady, type HelperPick } from "@/lib/localTips";
import { Ico } from "./Ico";
import { HelperFields, LG_TX } from "./LocalGuide";
import s from "./QuestMap.module.css";

/** 가입 때 '끌리는 것' → 지도 분류(관심사) + 세부 취향 */
const LIKES = [
  { id: "palace", icon: PALACE, cat: "culture" },
  { id: "street_food", icon: "🍜", cat: "food" },
  { id: "cafe", icon: "☕", cat: "food" },
  { id: "kbeauty", icon: "🛍️", cat: "shop" },
  { id: "kpop", icon: "🎤", cat: "show" },
  { id: "nature", icon: "🌳", cat: "nature" },
  { id: "night", icon: "🌃", cat: "view" },
  { id: "photo", icon: "📸", cat: "view" },
  { id: "market", icon: "🏮", cat: "shop" },
  { id: "activity", icon: "🎢", cat: "fun" },
] as const;

export const AUTH_TX = {
  ko: {
    okAge: "만 14세 이상이에요 (필수)", okTerms: "이용약관과 위치기반서비스 조건에 동의해요 (필수)", okPriv: "개인정보처리방침을 읽었고 동의해요 (필수)", see: "보기",
    login: "로그인", signup: "회원가입",
    recEmail: "복구용 이메일 (선택)", recHint: "비밀번호를 잊었을 때 재설정 코드를 받을 곳이에요. 인증한 주소로만 보내요.", forgot: "비밀번호를 잊었어요", forgotTitle: "비밀번호 찾기", sendCode: "코드 받기", codeSent: "등록·인증된 복구 이메일이 있으면 6자리 코드를 보냈어요.", codeSentTo: "으로 6자리 코드를 보냈어요.", code: "6자리 코드", newPw: "새 비밀번호", changePw: "비밀번호 바꾸기", toLogin: "로그인으로", noEmailHelp: "복구 이메일이 없다면 관리자에게 문의해 주세요.", recTitle: "복구 이메일", recNone: "아직 없어요. 등록해 두면 비밀번호를 잊어도 찾을 수 있어요.", recAdd: "등록", recChange: "변경", recRemove: "삭제", recVerified: "인증됨", recNeed: "인증 필요", recVerify: "인증", recResend: "코드 다시 보내기", recSentNote: "메일로 받은 6자리 코드를 넣어 주세요.", recDone: "인증했어요. 이제 비밀번호를 잊어도 찾을 수 있어요.", mailOff: "메일 발송을 준비 중이에요. 주소는 저장해 두었고, 준비되면 인증할 수 있어요.", id: "아이디", idOrEmail: "아이디 (예전 이메일 계정은 이메일)", pw: "비밀번호", pw2: "비밀번호 확인", nick: "닉네임 (지도·커뮤니티에 보이는 이름)",
    idRule: "영어 소문자·숫자·_ 4~20자", idOk: "쓸 수 있는 아이디예요", idTaken: "이미 쓰는 아이디예요", pwRule: "8자 이상, 아이디가 들어가지 않게",
    pwMismatch: "비밀번호가 서로 달라요", next: "다음", back: "이전", finish: "가입 완료", skip: "건너뛰기",
    steps: ["계정", "나는", "취향", "위치"],
    whoQ: "어떻게 서울에 계신가요?", local: "서울 사는 로컬", localHint: "동네 꿀팁을 나누고 여행자를 도와줘요", visitor: "여행 중인 관광객", visitorHint: "꼭 가볼 곳·지금 뜨는 곳을 먼저 알려 드려요",
    fromQ: "어디서 오셨나요?", krOther: "한국 (다른 지역)", stayQ: "서울에 며칠 머무르세요?", stay: { "1-2": "1~2일", "3-4": "3~4일", "5+": "5일 이상" },
    likeQ: "서울에서 뭐가 제일 끌리세요? (여러 개)", likes: { palace: "고궁·역사", street_food: "맛집·길거리 음식", cafe: "카페", kbeauty: "쇼핑·K뷰티", kpop: "K-pop·공연", nature: "자연·산책", night: "야경·전망", photo: "사진 명소", market: "전통시장", activity: "놀거리·체험" } as Record<string, string>,
    styleQ: "어떤 스타일로 다니세요?", style: { relaxed: "🐢 여유롭게 천천히", packed: "🏃 알차게 많이" },
    withQ: "누구와 함께예요?", with: { solo: "🙋 혼자", friends: "👯 친구", couple: "💑 연인", family: "👨‍👩‍👧 가족" },
    locTitle: "내 위치는 이렇게 쓸게요", locUse: "📍 앱을 열면 내 위치 켜기", locUseHint: "근처 명소 스탬프, 쿠폰 줍기, 바로 앞 버스킹 알림에 필요해요. 제보나 쿠폰을 확인할 때만 그 순간의 위치를 서버로 보내요.",
    share: "👋 주변 여행자에게 내 아바타 보이기", shareHint: "정확한 자리가 아니라 동네(약 500m) 단위로만 보여요.", later: "둘 다 언제든 ⚙️ 설정에서 바꿀 수 있어요.",
    noRecover: "⚠️ 이메일 없이 가입해서 비밀번호를 잊으면 찾을 수 없어요. 잘 기억해 주세요.", welcome: "가입 완료! 환영해요",
    err: { wrong: "아이디 또는 비밀번호가 맞지 않아요", id_taken: "이미 쓰는 아이디예요", id_format: "아이디는 영어 소문자·숫자·_ 4~20자예요", pw_length: "비밀번호는 8자 이상이에요", pw_weak: "비밀번호에 아이디가 들어가거나 너무 쉬워요", slowdown: "잠시 후 다시 해 주세요", network: "인터넷 연결을 확인해 주세요", error: "잠시 후 다시 해 주세요", code_wrong: "코드가 맞지 않아요", code_expired: "코드가 만료됐어요. 다시 받아 주세요", code_locked: "여러 번 틀려서 막혔어요. 코드를 다시 받아 주세요", email_format: "이메일 주소를 확인해 주세요", mail_off: "메일 발송을 준비 중이에요", } as Record<string, string>,
  },
  en: {
    okAge: "I am 14 or older (required)", okTerms: "I agree to the Terms of Use, including the location service terms (required)", okPriv: "I have read and agree to the Privacy Policy (required)", see: "View",
    login: "Sign in", signup: "Sign up",
    recEmail: "Recovery email (optional)", recHint: "Where we send a reset code if you forget your password. We only send to a verified address.", forgot: "Forgot password?", forgotTitle: "Reset password", sendCode: "Send code", codeSent: "If this ID has a verified recovery email, we sent a 6-digit code.", codeSentTo: ": we sent a 6-digit code.", code: "6-digit code", newPw: "New password", changePw: "Change password", toLogin: "Back to sign in", noEmailHelp: "No recovery email? Please contact support.", recTitle: "Recovery email", recNone: "None yet. Add one so you can recover a forgotten password.", recAdd: "Add", recChange: "Change", recRemove: "Remove", recVerified: "Verified", recNeed: "Needs verification", recVerify: "Verify", recResend: "Resend code", recSentNote: "Enter the 6-digit code from the email.", recDone: "Verified. You can now recover a forgotten password.", mailOff: "Email sending is being set up. Your address is saved and can be verified soon.", id: "User ID", idOrEmail: "User ID (or email for older accounts)", pw: "Password", pw2: "Confirm password", nick: "Nickname (shown on the map & community)",
    idRule: "4–20 lowercase letters, numbers or _", idOk: "Available", idTaken: "Already taken", pwRule: "8+ characters, not containing your ID",
    pwMismatch: "Passwords don't match", next: "Next", back: "Back", finish: "Create account", skip: "Skip",
    steps: ["Account", "About you", "Interests", "Location"],
    whoQ: "How are you in Seoul?", local: "I live in Seoul", localHint: "Share local tips and help travelers", visitor: "I'm visiting", visitorHint: "We'll show must-sees and what's hot first",
    fromQ: "Where are you from?", krOther: "Korea (another city)", stayQ: "How long are you staying?", stay: { "1-2": "1–2 days", "3-4": "3–4 days", "5+": "5+ days" },
    likeQ: "What excites you most in Seoul? (pick any)", likes: { palace: "Palaces & history", street_food: "Food & street food", cafe: "Cafés", kbeauty: "Shopping & K-beauty", kpop: "K-pop & shows", nature: "Nature & walks", night: "Night views", photo: "Photo spots", market: "Traditional markets", activity: "Fun & activities" } as Record<string, string>,
    styleQ: "Your travel style?", style: { relaxed: "🐢 Slow & easy", packed: "🏃 See it all" },
    withQ: "Who are you with?", with: { solo: "🙋 Solo", friends: "👯 Friends", couple: "💑 Partner", family: "👨‍👩‍👧 Family" },
    locTitle: "How we use your location", locUse: "📍 Turn on my location when the app opens", locUseHint: "Needed for nearby stamps, grabbing coupons and live busking alerts. Your location is sent to our server only at the moment you post a live report or pick up a coupon.",
    share: "👋 Show my avatar to nearby travelers", shareHint: "Only your neighborhood (~500m), never your exact spot.", later: "You can change both anytime in ⚙️ Settings.",
    noRecover: "⚠️ No email means a forgotten password can't be recovered. Please remember it.", welcome: "Welcome aboard!",
    err: { wrong: "Wrong ID or password", id_taken: "That ID is taken", id_format: "ID: 4–20 lowercase letters, numbers or _", pw_length: "Password must be 8+ characters", pw_weak: "Password is too easy or contains your ID", slowdown: "Please try again shortly", network: "Check your internet connection", error: "Please try again", code_wrong: "Wrong code", code_expired: "Code expired. Please request a new one", code_locked: "Too many tries. Please request a new code", email_format: "Please check the email address", mail_off: "Email sending is being set up", } as Record<string, string>,
  },
  zh: {
    okAge: "我已年满14周岁（必选）", okTerms: "同意使用条款及位置服务条件（必选）", okPriv: "已阅读并同意隐私政策（必选）", see: "查看",
    login: "登录", signup: "注册",
    recEmail: "恢复邮箱（可选）", recHint: "忘记密码时用于接收重置验证码。只发送到已验证的邮箱。", forgot: "忘记密码？", forgotTitle: "找回密码", sendCode: "获取验证码", codeSent: "如果该账号有已验证的恢复邮箱，我们已发送6位验证码。", codeSentTo: "：已发送6位验证码。", code: "6位验证码", newPw: "新密码", changePw: "修改密码", toLogin: "返回登录", noEmailHelp: "没有恢复邮箱？请联系客服。", recTitle: "恢复邮箱", recNone: "还没有。绑定后忘记密码也能找回。", recAdd: "绑定", recChange: "更改", recRemove: "删除", recVerified: "已验证", recNeed: "需要验证", recVerify: "验证", recResend: "重新发送", recSentNote: "请输入邮件中的6位验证码。", recDone: "验证成功。忘记密码时可以找回了。", mailOff: "邮件发送正在准备中。地址已保存，准备好后即可验证。", id: "账号", idOrEmail: "账号（旧邮箱账号请填邮箱）", pw: "密码", pw2: "确认密码", nick: "昵称（在地图和社区显示）",
    idRule: "4~20位小写字母、数字或 _", idOk: "可以使用", idTaken: "已被使用", pwRule: "8位以上，不能包含账号",
    pwMismatch: "两次密码不一致", next: "下一步", back: "上一步", finish: "完成注册", skip: "跳过",
    steps: ["账号", "关于你", "喜好", "位置"],
    whoQ: "你是怎样在首尔的？", local: "住在首尔的本地人", localHint: "分享本地攻略，帮助游客", visitor: "来旅游的游客", visitorHint: "优先告诉你必去景点和热门地点",
    fromQ: "你来自哪里？", krOther: "韩国（其他地区）", stayQ: "在首尔停留几天？", stay: { "1-2": "1~2天", "3-4": "3~4天", "5+": "5天以上" },
    likeQ: "首尔最吸引你的是什么？（可多选）", likes: { palace: "古宫·历史", street_food: "美食·街头小吃", cafe: "咖啡馆", kbeauty: "购物·韩妆", kpop: "K-pop·演出", nature: "自然·散步", night: "夜景·观景", photo: "拍照圣地", market: "传统市场", activity: "游玩·体验" } as Record<string, string>,
    styleQ: "你的旅行风格？", style: { relaxed: "🐢 悠闲慢游", packed: "🏃 行程满满" },
    withQ: "和谁一起？", with: { solo: "🙋 独自", friends: "👯 朋友", couple: "💑 恋人", family: "👨‍👩‍👧 家人" },
    locTitle: "我们这样使用你的位置", locUse: "📍 打开应用时开启我的位置", locUseHint: "用于附近景点打卡、捡优惠券和街头表演提醒。只有发布报料或领取优惠券的那一刻才会把位置发送到服务器。",
    share: "👋 向附近游客显示我的头像", shareHint: "只显示所在街区（约500米），不显示精确位置。", later: "两项都可随时在 ⚙️ 设置中更改。",
    noRecover: "⚠️ 未绑定邮箱，忘记密码将无法找回，请牢记。", welcome: "注册成功，欢迎！",
    err: { wrong: "账号或密码错误", id_taken: "账号已被使用", id_format: "账号为4~20位小写字母、数字或 _", pw_length: "密码至少8位", pw_weak: "密码太简单或包含账号", slowdown: "请稍后再试", network: "请检查网络连接", error: "请稍后再试", code_wrong: "验证码错误", code_expired: "验证码已过期，请重新获取", code_locked: "错误次数过多，请重新获取验证码", email_format: "请检查邮箱地址", mail_off: "邮件发送正在准备中", } as Record<string, string>,
  },
  ja: {
    okAge: "14歳以上です（必須）", okTerms: "利用規約と位置情報サービスの条件に同意します（必須）", okPriv: "プライバシーポリシーを読み、同意します（必須）", see: "見る",
    login: "ログイン", signup: "新規登録",
    recEmail: "復旧用メール（任意）", recHint: "パスワードを忘れたときに再設定コードを送る宛先です。認証済みのアドレスにだけ送ります。", forgot: "パスワードを忘れた", forgotTitle: "パスワード再設定", sendCode: "コードを受け取る", codeSent: "このIDに認証済みの復旧用メールがあれば、6桁のコードを送りました。", codeSentTo: "に6桁のコードを送りました。", code: "6桁のコード", newPw: "新しいパスワード", changePw: "パスワードを変更", toLogin: "ログインへ戻る", noEmailHelp: "復旧用メールがない場合はサポートにお問い合わせください。", recTitle: "復旧用メール", recNone: "まだありません。登録しておくとパスワードを忘れても再設定できます。", recAdd: "登録", recChange: "変更", recRemove: "削除", recVerified: "認証済み", recNeed: "認証が必要", recVerify: "認証", recResend: "コードを再送", recSentNote: "メールで届いた6桁のコードを入力してください。", recDone: "認証しました。パスワードを忘れても再設定できます。", mailOff: "メール送信を準備中です。アドレスは保存済みで、準備ができ次第認証できます。", id: "ID", idOrEmail: "ID（以前のメールアカウントはメール）", pw: "パスワード", pw2: "パスワード（確認）", nick: "ニックネーム（地図・コミュニティに表示）",
    idRule: "英小文字・数字・_ で4〜20文字", idOk: "使えるIDです", idTaken: "すでに使われています", pwRule: "8文字以上、IDを含めない",
    pwMismatch: "パスワードが一致しません", next: "次へ", back: "戻る", finish: "登録する", skip: "スキップ",
    steps: ["アカウント", "あなたは", "好み", "位置情報"],
    whoQ: "ソウルにはどんな立場でいますか？", local: "ソウルに住むローカル", localHint: "地元の情報をシェアして旅行者を助ける", visitor: "旅行中の観光客", visitorHint: "必見スポットと今話題の場所を先にお知らせ",
    fromQ: "どこから来ましたか？", krOther: "韓国（他の地域）", stayQ: "ソウルに何日滞在しますか？", stay: { "1-2": "1〜2日", "3-4": "3〜4日", "5+": "5日以上" },
    likeQ: "ソウルで一番惹かれるものは？（複数可）", likes: { palace: "王宮・歴史", street_food: "グルメ・屋台", cafe: "カフェ", kbeauty: "ショッピング・Kビューティー", kpop: "K-pop・公演", nature: "自然・散歩", night: "夜景・展望", photo: "写真スポット", market: "伝統市場", activity: "遊び・体験" } as Record<string, string>,
    styleQ: "旅のスタイルは？", style: { relaxed: "🐢 のんびり", packed: "🏃 たくさん回る" },
    withQ: "誰と一緒ですか？", with: { solo: "🙋 ひとり", friends: "👯 友だち", couple: "💑 恋人", family: "👨‍👩‍👧 家族" },
    locTitle: "位置情報の使い方", locUse: "📍 アプリを開いたら位置情報をオン", locUseHint: "近くのスタンプ、クーポン拾い、目の前の路上ライブのお知らせに必要です。速報の投稿やクーポンを拾うときだけ、その時の位置をサーバーに送ります。",
    share: "👋 近くの旅行者に自分のアバターを見せる", shareHint: "正確な場所ではなく、エリア（約500m）単位だけです。", later: "どちらもいつでも ⚙️ 設定で変更できます。",
    noRecover: "⚠️ メールなしで登録するため、パスワードを忘れると復旧できません。必ず覚えてください。", welcome: "登録完了！ようこそ",
    err: { wrong: "IDまたはパスワードが違います", id_taken: "そのIDは使われています", id_format: "IDは英小文字・数字・_ で4〜20文字です", pw_length: "パスワードは8文字以上です", pw_weak: "パスワードが簡単すぎるか、IDを含んでいます", slowdown: "少し後でもう一度どうぞ", network: "インターネット接続を確認してください", error: "少し後でもう一度どうぞ", code_wrong: "コードが違います", code_expired: "コードの期限が切れました。もう一度受け取ってください", code_locked: "間違いが多すぎます。コードを再取得してください", email_format: "メールアドレスを確認してください", mail_off: "メール送信を準備中です", } as Record<string, string>,
  },
};
type AT = (typeof AUTH_TX)["ko"];

export function LoginForm({ locale, onDone }: { locale: Locale; onDone?: () => void }) {
  const T = AUTH_TX[locale];
  const [forgot, setForgot] = useState(false);
  const [id, setId] = useState("");
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const go = async () => {
    if (!id.trim() || !pw) return;
    setBusy(true);
    const e = await signIn(id, pw);
    setBusy(false);
    if (e) setMsg(T.err[e] ?? T.err.error);
    else onDone?.();
  };
  if (forgot) return <ForgotForm locale={locale} initialId={id.includes("@") ? "" : id} onBack={() => setForgot(false)} onDone={onDone} />;
  return (
    <form
      className={s.authForm}
      onSubmit={(e) => {
        e.preventDefault();
        void go();
      }}
    >
      <label className={s.col}>
        <span>{T.idOrEmail}</span>
        <input className={s.field} autoComplete="username" autoCapitalize="none" value={id} onChange={(e) => setId(e.target.value)} />
      </label>
      <label className={s.col}>
        <span>{T.pw}</span>
        <input className={s.field} type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} />
      </label>
      {msg && <p className={s.warn}>{msg}</p>}
      <button className={s.primary} disabled={busy || !id.trim() || !pw}>
        {T.login}
      </button>
      <button type="button" className={s.linkBtn} onClick={() => setForgot(true)}>
        {T.forgot}
      </button>
    </form>
  );
}

/** 비밀번호 찾기: 아이디 → 복구 이메일로 코드 → 코드 + 새 비밀번호 → 바로 로그인 */
function ForgotForm({ locale, initialId, onBack, onDone }: { locale: Locale; initialId: string; onBack: () => void; onDone?: () => void }) {
  const T = AUTH_TX[locale];
  const [id, setId] = useState(initialId);
  const [sent, setSent] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const idc = id.trim().toLowerCase();
  return (
    <div className={s.authForm}>
      <b>🔑 {T.forgotTitle}</b>
      <label className={s.col}>
        <span>{T.id}</span>
        <input className={s.field} autoComplete="username" autoCapitalize="none" value={id} disabled={sent !== null} onChange={(e) => setId(e.target.value)} />
      </label>
      {sent === null ? (
        <button
          className={s.primary}
          disabled={busy || !ID_RE.test(idc)}
          onClick={async () => {
            setBusy(true);
            setMsg("");
            const r = await forgotPassword(idc, locale);
            setBusy(false);
            if (r.error) setMsg(T.err[r.error] ?? T.err.error);
            else setSent(r.to ?? "");
          }}
        >
          ✉️ {T.sendCode}
        </button>
      ) : (
        <>
          <p className={s.note}>{sent ? `📧 ${sent}${T.codeSentTo}` : T.codeSent}</p>
          <label className={s.col}>
            <span>{T.code}</span>
            <input className={s.field} inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} />
          </label>
          <label className={s.col}>
            <span>
              {T.newPw} <small className={s.note}>{T.pwRule}</small>
            </span>
            <input className={s.field} type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} />
          </label>
          <label className={s.col}>
            <span>{T.pw2}</span>
            <input className={s.field} type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} />
            {pw2 && pw !== pw2 && <small className={s.warn}>{T.pwMismatch}</small>}
          </label>
          <button
            className={s.primary}
            disabled={busy || code.length !== 6 || pw.length < 8 || pw !== pw2}
            onClick={async () => {
              setBusy(true);
              setMsg("");
              const e = await resetPassword(idc, code, pw);
              setBusy(false);
              if (e) setMsg(T.err[e] ?? T.err.error);
              else onDone?.();
            }}
          >
            {T.changePw}
          </button>
        </>
      )}
      {msg && <p className={s.warn}>{msg}</p>}
      <p className={s.note}>{T.noEmailHelp}</p>
      <button type="button" className={s.linkBtn} onClick={onBack}>
        ← {T.toLogin}
      </button>
    </div>
  );
}

/** 내 정보 화면의 복구 이메일 칸: 등록 → 인증 코드 → 인증됨 */
export function RecoveryBox({ locale, justSent }: { locale: Locale; justSent?: boolean }) {
  const T = AUTH_TX[locale];
  const [st, setSt] = useState<RecoveryStatus | null>(null);
  const [edit, setEdit] = useState(false);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(justSent ? T.recSentNote : "");
  const load = () => void recoveryStatus().then(setSt);
  // 가입 직후엔 로그인 정보가 막 바뀌는 중이라 첫 조회가 비어 있을 수 있어서, 비면 두 번까지 다시
  useEffect(() => {
    let stop = false;
    let tries = 0;
    const go = async () => {
      const r = await recoveryStatus();
      if (stop) return;
      if (r) setSt(r);
      else if (++tries < 3) window.setTimeout(go, 1200);
    };
    void go();
    return () => {
      stop = true;
    };
  }, []);
  const err = (e: string | null) => setMsg(e ? (T.err[e] ?? T.err.error) : "");
  if (!st) return null;
  const showForm = edit || !st.email;
  return (
    <div className={s.recBox}>
      <b>📧 {T.recTitle}</b>
      {st.email && !edit && (
        <p className={s.recLine}>
          <span>{st.email}</span>
          <i className={st.verified ? s.recOk : s.recNeed}>{st.verified ? `✅ ${T.recVerified}` : `⚠️ ${T.recNeed}`}</i>
        </p>
      )}
      {!st.email && !edit && <p className={s.note}>{T.recNone}</p>}
      {showForm && (
        <div className={s.codeRow}>
          <input className={s.field} type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
          <button
            className={s.primary}
            disabled={busy || !/^\S+@\S+\.\S+$/.test(email)}
            onClick={async () => {
              setBusy(true);
              const r = await setRecovery(email.trim(), locale);
              setBusy(false);
              setEdit(false);
              setEmail("");
              if (r.error === "mail_off") setMsg(T.mailOff);
              else if (r.error) err(r.error);
              else setMsg(r.sent ? T.recSentNote : T.err.error);
              load();
            }}
          >
            {st.email ? T.recChange : T.recAdd}
          </button>
        </div>
      )}
      {st.email && !st.verified && !edit && st.mail && (
        <div className={s.codeRow}>
          <input className={s.field} inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder={T.code} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} />
          <button
            className={s.primary}
            disabled={busy || code.length !== 6}
            onClick={async () => {
              setBusy(true);
              const e = await verifyRecovery(code);
              setBusy(false);
              if (e) err(e);
              else {
                setMsg(`🎉 ${T.recDone}`);
                setCode("");
                load();
              }
            }}
          >
            {T.recVerify}
          </button>
        </div>
      )}
      {st.email && !st.verified && !st.mail && <p className={s.note}>{T.mailOff}</p>}
      {(msg || (justSent && st.email && !st.verified && st.mail)) && <p className={s.note}>{msg || T.recSentNote}</p>}
      {st.email && !edit && (
        <div className={s.recActions}>
          {!st.verified && st.mail && (
            <button
              className={s.linkBtn}
              onClick={async () => {
                const e = await resendRecovery(locale);
                if (e) err(e);
                else setMsg(T.recSentNote);
              }}
            >
              {T.recResend}
            </button>
          )}
          <button className={s.linkBtn} onClick={() => setEdit(true)}>
            {T.recChange}
          </button>
          <button
            className={s.linkBtn}
            onClick={async () => {
              await removeRecovery();
              setMsg("");
              load();
            }}
          >
            {T.recRemove}
          </button>
        </div>
      )}
    </div>
  );
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" className={on ? s.on : ""} onClick={onClick}>
      {children}
    </button>
  );
}

/** 4단계 가입: 계정 → 로컬/관광객 → 취향 → 위치 */
export function SignupFlow({
  locale,
  onDone,
}: {
  locale: Locale;
  onDone: (r: { location: boolean; share: boolean; nickname: string; country: string; interests: string[]; recovery: "sent" | "saved" | null }) => void;
}) {
  const T = AUTH_TX[locale];
  const [step, setStep] = useState(0);
  const [id, setId] = useState("");
  const [idOk, setIdOk] = useState<boolean | null>(null);
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [nick, setNick] = useState("");
  const [recEmail, setRecEmail] = useState("");
  const [resident, setResident] = useState<Resident | null>(null);
  const [country, setCountry] = useState("");
  const [stay, setStay] = useState<TravelPrefs["stay"]>();
  const [helper, setHelper] = useState<HelperPick>(NO_HELPER); // 정보 기여자·로컬 가이드
  const [helperOn, setHelperOn] = useState(false); // 서버에 표가 있을 때만 보임
  useEffect(() => {
    let dead = false;
    void tipsReady().then((ok) => !dead && setHelperOn(ok));
    return () => {
      dead = true;
    };
  }, []);
  const [likes, setLikes] = useState<string[]>([]);
  const [style, setStyle] = useState<TravelPrefs["style"]>();
  const [withWho, setWithWho] = useState<TravelPrefs["with"]>();
  const [loc, setLoc] = useState(true);
  const [share, setShare] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [ok, setOk] = useState({ age: false, terms: false, priv: false }); // 가입 전에 꼭 받아야 하는 동의 (만 14세 미만은 법정대리인 동의가 필요해 받지 않음)
  const names = (() => {
    try {
      return new Intl.DisplayNames([locale], { type: "region" });
    } catch {
      return null;
    }
  })();

  const idClean = id.trim().toLowerCase();
  const pwErr = pw && (pw.length < 8 ? T.err.pw_length : pw.toLowerCase().includes(idClean) && idClean ? T.err.pw_weak : "");
  const recOk = !recEmail.trim() || /^\S+@\S+\.\S+$/.test(recEmail.trim());
  const step0ok = ID_RE.test(idClean) && idOk !== false && pw.length >= 8 && !pwErr && pw === pw2 && recOk && ok.age && ok.terms && ok.priv;

  const checkId = async () => {
    if (!ID_RE.test(idClean)) return setIdOk(null);
    setIdOk(await idAvailable(idClean));
  };

  const finish = async () => {
    setBusy(true);
    setMsg("");
    const interests = [...new Set(likes.map((l) => LIKES.find((x) => x.id === l)?.cat).filter(Boolean) as string[])];
    const e = await signUp({
      username: idClean,
      password: pw,
      nickname: nick.trim() || idClean,
      resident,
      country: resident === "local" ? "KR" : country,
      interests,
      prefs: { style, with: withWho, stay: resident === "visitor" ? stay : undefined, likes, location: loc, share },
    });
    setBusy(false);
    if (e) {
      setMsg(T.err[e] ?? T.err.error);
      if (e === "id_taken" || e === "id_format" || e === "pw_length" || e === "pw_weak") setStep(0);
      return;
    }
    if (helper.roles.length && helper.areas.length) await saveHelper(helper);
    // 복구 이메일을 적었으면 로그인된 상태로 등록 → 인증 코드 메일 (메일 준비 전이면 주소만 저장)
    let recovery: "sent" | "saved" | null = null;
    if (recEmail.trim()) {
      const r = await setRecovery(recEmail.trim(), locale);
      recovery = r.sent ? "sent" : "saved";
    }
    onDone({ location: loc, share, nickname: nick.trim() || idClean, country: resident === "local" ? "KR" : country, interests, recovery });
  };

  return (
    <div className={s.authForm}>
      <ol className={s.authSteps}>
        {T.steps.map((n, i) => (
          <li key={n} className={i === step ? s.stepOn : i < step ? s.stepDone : ""}>
            <i>{i < step ? "✓" : i + 1}</i>
            {n}
          </li>
        ))}
      </ol>

      {step === 0 && (
        <>
          <label className={s.col}>
            <span>
              {T.id} <small className={s.note}>{T.idRule}</small>
            </span>
            <input
              className={s.field}
              autoComplete="username"
              autoCapitalize="none"
              maxLength={20}
              value={id}
              onChange={(e) => {
                setId(e.target.value.replace(/[^a-zA-Z0-9_]/g, ""));
                setIdOk(null);
              }}
              onBlur={() => void checkId()}
            />
            {idOk === true && <small className={s.okText}>✅ {T.idOk}</small>}
            {idOk === false && <small className={s.warn}>❌ {T.idTaken}</small>}
          </label>
          <label className={s.col}>
            <span>
              {T.pw} <small className={s.note}>{T.pwRule}</small>
            </span>
            <input className={s.field} type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} />
            {pwErr && <small className={s.warn}>{pwErr}</small>}
          </label>
          <label className={s.col}>
            <span>{T.pw2}</span>
            <input className={s.field} type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} />
            {pw2 && pw !== pw2 && <small className={s.warn}>{T.pwMismatch}</small>}
          </label>
          <label className={s.col}>
            <span>{T.nick}</span>
            <input className={s.field} maxLength={20} value={nick} placeholder={idClean} onChange={(e) => setNick(e.target.value)} />
          </label>
          <label className={s.col}>
            <span>{T.recEmail}</span>
            <input className={s.field} type="email" autoComplete="email" placeholder="you@example.com" value={recEmail} onChange={(e) => setRecEmail(e.target.value)} />
            <small className={s.note}>{T.recHint}</small>
          </label>
          {!recEmail.trim() && <p className={s.note}>{T.noRecover}</p>}
          <div className={s.agree}>
            {(
              [
                ["age", T.okAge, ""],
                ["terms", T.okTerms, "/terms/"],
                ["priv", T.okPriv, "/privacy/"],
              ] as const
            ).map(([k, label, href]) => (
              <div key={k}>
                <label>
                  <input type="checkbox" checked={ok[k]} onChange={(e) => setOk({ ...ok, [k]: e.target.checked })} />
                  <span>{label}</span>
                </label>
                {href && (
                  <Link href={href} prefetch={false} target={isNative() ? undefined : "_blank"} aria-label={`${T.see}: ${label}`}>
                    {T.see}
                  </Link>
                )}
              </div>
            ))}
          </div>
        </>
      )}

      {step === 1 && (
        <>
          <b>{T.whoQ}</b>
          <div className={s.whoCards}>
            <button type="button" className={resident === "local" ? s.on : ""} onClick={() => setResident("local")}>
              <span>🏠</span>
              <b>{T.local}</b>
              <small>{T.localHint}</small>
            </button>
            <button type="button" className={resident === "visitor" ? s.on : ""} onClick={() => setResident("visitor")}>
              <span>🧳</span>
              <b>{T.visitor}</b>
              <small>{T.visitorHint}</small>
            </button>
          </div>
          {resident === "visitor" && (
            <>
              <label className={s.col}>
                <span>{T.fromQ}</span>
                <select className={s.field} value={country} onChange={(e) => setCountry(e.target.value)}>
                  <option value="">—</option>
                  {COUNTRIES.map((c) => (
                    <option key={c} value={c}>
                      {flag(c)} {c === "KR" ? T.krOther : (names?.of(c) ?? c)}
                    </option>
                  ))}
                  <option value="ZZ">🌐 …</option>
                </select>
              </label>
              <span>{T.stayQ}</span>
              <div className={s.avChips} style={{ flexWrap: "wrap" }}>
                {(["1-2", "3-4", "5+"] as const).map((k) => (
                  <Chip key={k} on={stay === k} onClick={() => setStay(k)}>
                    {T.stay[k]}
                  </Chip>
                ))}
              </div>
            </>
          )}
          {helperOn && (
            <>
              <b>🏡 {LG_TX[locale].title}</b>
              <p className={s.note}>{LG_TX[locale].why}</p>
              <HelperFields locale={locale} value={helper} onChange={setHelper} />
            </>
          )}
        </>
      )}

      {step === 2 && (
        <>
          <b>{T.likeQ}</b>
          <div className={s.avChips} style={{ flexWrap: "wrap" }}>
            {LIKES.map((l) => (
              <Chip key={l.id} on={likes.includes(l.id)} onClick={() => setLikes(likes.includes(l.id) ? likes.filter((x) => x !== l.id) : [...likes, l.id])}>
                <Ico i={l.icon} /> {T.likes[l.id]}
              </Chip>
            ))}
          </div>
          <b>{T.styleQ}</b>
          <div className={s.avChips} style={{ flexWrap: "wrap" }}>
            {(["relaxed", "packed"] as const).map((k) => (
              <Chip key={k} on={style === k} onClick={() => setStyle(k)}>
                {T.style[k]}
              </Chip>
            ))}
          </div>
          <b>{T.withQ}</b>
          <div className={s.avChips} style={{ flexWrap: "wrap" }}>
            {(["solo", "friends", "couple", "family"] as const).map((k) => (
              <Chip key={k} on={withWho === k} onClick={() => setWithWho(k)}>
                {T.with[k]}
              </Chip>
            ))}
          </div>
        </>
      )}

      {step === 3 && (
        <>
          <b>{T.locTitle}</b>
          <label className={s.optRow}>
            <input type="checkbox" checked={loc} onChange={(e) => setLoc(e.target.checked)} />
            <span>
              {T.locUse}
              <small>{T.locUseHint}</small>
            </span>
          </label>
          <label className={s.optRow}>
            <input type="checkbox" checked={share} onChange={(e) => setShare(e.target.checked)} />
            <span>
              {T.share}
              <small>{T.shareHint}</small>
            </span>
          </label>
          <p className={s.note}>{T.later}</p>
        </>
      )}

      {msg && <p className={s.warn}>{msg}</p>}
      <div className={s.actions}>
        {step > 0 && (
          <button type="button" className={s.alt} onClick={() => setStep(step - 1)}>
            {T.back}
          </button>
        )}
        {step === 1 || step === 2 ? (
          <button
            type="button"
            className={s.alt}
            onClick={() => {
              if (step === 1) setHelper(NO_HELPER);
              setStep(step + 1);
            }}
          >
            {T.skip}
          </button>
        ) : null}
        {step < 3 ? (
          <button type="button" className={s.primary} disabled={(step === 0 && !step0ok) || (step === 1 && helper.roles.length > 0 && !helper.areas.length)} onClick={() => setStep(step + 1)}>
            {T.next}
          </button>
        ) : (
          <button type="button" className={s.primary} disabled={busy} onClick={() => void finish()}>
            {T.finish}
          </button>
        )}
      </div>
    </div>
  );
}

export type { AT };
