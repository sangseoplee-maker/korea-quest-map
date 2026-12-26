/** 걸어보기: 쿠폰 나눠 주는 사람(street/giver.ts)의 말과 가위바위보, 줄 쿠폰이 없을 때의 행운 쪽지. AI·서버 호출 없음 */
import type { Locale } from "./i18n";

type T = Record<Locale, string>;
type TS = Record<Locale, string[]>;

/** 0 가위 1 바위 2 보 */
export const HANDS: { icon: string; name: T }[] = [
  { icon: "✌️", name: { ko: "가위", en: "Scissors", zh: "剪刀", ja: "チョキ" } },
  { icon: "✊", name: { ko: "바위", en: "Rock", zh: "石头", ja: "グー" } },
  { icon: "🖐️", name: { ko: "보", en: "Paper", zh: "布", ja: "パー" } },
];
/** 1 이김, 0 비김, -1 짐 */
export const judge = (me: number, you: number) => (me === you ? 0 : (me - you + 3) % 3 === 1 ? 1 : -1);

export const GIVER: Record<"who" | "game" | "call" | "later" | "you" | "place" | "thanks", T> = {
  who: { ko: "쿠폰 나눠 주는 사람", en: "Coupon giver", zh: "发优惠券的人", ja: "クーポンを配る人" },
  game: { ko: "가위바위보", en: "Play for it", zh: "石头剪刀布", ja: "じゃんけん" },
  call: { ko: "가위, 바위, 보!", en: "Rock, paper, scissors!", zh: "石头、剪刀、布！", ja: "じゃんけん、ぽん！" },
  later: { ko: "다음에요", en: "Maybe later", zh: "下次吧", ja: "また今度" },
  you: { ko: "나", en: "You", zh: "我", ja: "自分" },
  place: { ko: "오늘의 행운 장소", en: "Today's lucky place", zh: "今天的幸运地点", ja: "今日のラッキースポット" },
  thanks: { ko: "고마워요!", en: "Thank you!", zh: "谢谢！", ja: "ありがとう！" },
};
/** 팻말 두 줄 */
export const SIGN: Record<"coupon" | "luck" | "game", T> = {
  coupon: { ko: "쿠폰 드려요", en: "FREE COUPONS", zh: "送优惠券", ja: "クーポン配布" },
  luck: { ko: "행운 쪽지", en: "LUCKY NOTES", zh: "幸运签", ja: "おみくじ" },
  game: { ko: "가위바위보!", en: "Rock Paper Scissors!", zh: "石头剪刀布！", ja: "じゃんけん！" },
};
const PRIZE: Record<"coupon" | "luck", T> = {
  coupon: { ko: "쿠폰", en: "a coupon", zh: "优惠券", ja: "クーポン" },
  luck: { ko: "행운 쪽지", en: "a lucky note", zh: "幸运签", ja: "おみくじ" },
};
/** 손에 들어오는 쪽지에 적힌 글 */
export const NOTE: Record<"title" | "from", T> = {
  title: { ko: "행운 쪽지", en: "Lucky note", zh: "幸运签", ja: "おみくじ" },
  from: { ko: "오늘의 여행 운세", en: "Today's travel luck", zh: "今日旅行运势", ja: "今日の旅の運勢" },
};
const LINES: Record<"hello" | "draw" | "lose" | "last" | "win" | "pity" | "coupon" | "luck" | "again" | "bye", TS> = {
  hello: {
    ko: ["안녕하세요! 저랑 가위바위보 한 판 하실래요? 이기면 {g} 드려요!", "잠깐만요! 가위바위보로 저를 이기면 {g} 드립니다. 어때요?"],
    en: ["Hi! Up for rock, paper, scissors? Win and you get {g}!", "Wait, wait! Beat me at rock, paper, scissors and I'll give you {g}."],
    zh: ["你好！来玩一局石头剪刀布吧？赢了就送你{g}！", "等一下！石头剪刀布赢了我，就送你{g}，怎么样？"],
    ja: ["こんにちは！じゃんけんしませんか？勝ったら{g}をどうぞ！", "ちょっと待って！じゃんけんで私に勝ったら{g}を差し上げます。どうですか？"],
  },
  draw: { ko: ["어, 비겼네요! 한 번 더!", "또 같은 걸 냈네요! 다시!"], en: ["A draw! Again!", "Same again! One more!"], zh: ["平局！再来！", "又一样！再来一次！"], ja: ["あいこで、しょ！", "また同じ！もう一回！"] },
  lose: { ko: ["제가 이겼네요! 한 판 더 하실래요?", "아쉬워요! 한 번 더 해 봐요."], en: ["I win! Want another go?", "So close! Try again."], zh: ["我赢啦！再来一局？", "真可惜！再试一次吧。"], ja: ["私の勝ち！もう一回しますか？", "惜しい！もう一度どうぞ。"] },
  last: { ko: ["또 제가 이겼어요! 진짜 마지막 한 판!"], en: ["Me again! OK, one last round!"], zh: ["又是我赢！最后一局！"], ja: ["また私の勝ち！本当に最後の一回！"] },
  win: { ko: ["와, 이기셨어요! 약속대로 {g} 드릴게요.", "졌다! 여기 {g}, 축하드려요!"], en: ["Wow, you win! Here's {g}, as promised.", "You got me! Congratulations, {g} for you!"], zh: ["哇，你赢了！说好的，{g}给你。", "我输啦！恭喜你，{g}拿好！"], ja: ["わあ、勝ちましたね！約束の{g}をどうぞ。", "負けた！おめでとう、{g}です！"] },
  pity: { ko: ["오늘은 제 손이 좋네요. 그래도 그냥 보내면 섭섭하죠, {g} 받으세요!"], en: ["My lucky day! But I can't let you go empty-handed. Here's {g}!"], zh: ["今天我手气真好。不过不能让你空手走，{g}送你！"], ja: ["今日は私がついてますね。でも手ぶらじゃ寂しいので、{g}をどうぞ！"] },
  coupon: { ko: ["여기요! 맛있게 드시고 즐거운 여행 되세요!"], en: ["Here you go! Enjoy, and have a great trip!"], zh: ["给你！祝你玩得开心！"], ja: ["はい、どうぞ！楽しい旅を！"] },
  luck: { ko: ["여기요! 펴 보세요."], en: ["Here you go! Open it up."], zh: ["给你！打开看看。"], ja: ["はい、どうぞ！開いてみてください。"] },
  again: {
    ko: ["아까 그분이네요! 한 사람에 한 번만 드려요. 작은 지도의 🎈 자리에 제 친구가 있으니 가 보세요!"],
    en: ["Hello again! It's one per person, but my friend is at the 🎈 on the little map."],
    zh: ["又见面啦！每人只能领一次，小地图上🎈的地方还有我朋友，去找找看！"],
    ja: ["また会いましたね！お一人様一回までなんです。小さい地図の🎈のところに友だちがいますよ！"],
  },
  bye: { ko: ["네, 마음 바뀌면 또 오세요!"], en: ["Sure, come back if you change your mind!"], zh: ["好的，改变主意了随时来！"], ja: ["はい、気が変わったらまた来てくださいね！"] },
};
export function giftLine(k: keyof typeof LINES, l: Locale, n: number, prize: "coupon" | "luck" = "coupon") {
  const a = LINES[k][l];
  return a[Math.floor(n) % a.length].replace("{g}", PRIZE[prize][l]);
}

const LUCK: TS = {
  ko: [
    "골목 하나만 더 들어가 보세요. 뜻밖의 단골집을 만나요.",
    "오늘 사진은 세 번째로 찍은 것이 가장 잘 나와요.",
    "길을 잃으면 그 길이 오늘의 코스예요.",
    "따뜻한 국물이 행운을 부르는 날이에요.",
    "먼저 인사하면 덤이 따라와요.",
    "해 질 무렵 하늘을 한번 올려다보세요.",
    "계획에 없던 곳에서 가장 오래 웃게 돼요.",
    "편한 신발이 오늘의 행운을 가져와요.",
  ],
  en: [
    "Turn down one more alley. Your new favourite place is there.",
    "Your third photo today will be the best one.",
    "If you get lost, that road is today's route.",
    "A bowl of hot soup brings you luck today.",
    "Say hello first and something extra will follow.",
    "Look up at the sky around sunset.",
    "The place you didn't plan for will make you laugh the longest.",
    "Comfortable shoes are your lucky charm today.",
  ],
  zh: ["再多拐进一条小巷，会遇到意想不到的好店。", "今天拍的第三张照片最好看。", "迷路了，那条路就是今天的路线。", "今天一碗热汤会带来好运。", "先打招呼，就会有惊喜。", "傍晚时分，抬头看看天空。", "计划之外的地方，会让你笑得最久。", "一双舒服的鞋是今天的幸运物。"],
  ja: ["もう一本、路地に入ってみて。思いがけない名店に出会えます。", "今日の写真は、三枚目がいちばんよく撮れます。", "道に迷ったら、その道が今日のコースです。", "温かいスープが幸運を呼ぶ日です。", "先にあいさつすると、おまけがついてきます。", "夕暮れどきに空を見上げてみてください。", "予定になかった場所で、いちばん長く笑えます。", "歩きやすい靴が今日のお守りです。"],
};
export const luckOf = (l: Locale, n: number) => LUCK[l][Math.floor(n) % LUCK[l].length];
