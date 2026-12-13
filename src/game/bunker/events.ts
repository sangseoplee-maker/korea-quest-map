// 벙커 연대기 — 저녁 사건 (웹툰 에피소드 + 선택지)
import { CHARS, NEAR, type CharId } from "./data";
import {
  N, SC, ST, T, TH, X, alive, bestSkill, chance, first, gain, j, log, members, moraleAdd, nm, pick, relAdd, ri, skillLv, stat,
  type Choice, type Episode, type G, type Panel,
} from "./state";

const free = (g: G, id: CharId) => id !== g.player && alive(g, id) && g.people[id].stage !== "gone" && g.people[id].stage !== "enemy";
const near = (g: G, id: CharId) => free(g, id) && g.people[id].stage !== "member";
const ME = (g: G) => g.player;

type Def = { id: string; day?: number; when?: (g: G) => boolean; build: (g: G) => Episode | null };

/* ============ 정해진 날의 이야기 ============ */
const STORY: Def[] = [
  {
    id: "jun_vent", day: 1, when: (g) => near(g, "jun") && g.people.jun.stage === "unknown",
    build: (g) => ({
      key: "jun_vent", title: "환기구의 아이", panels: [
        SC("vent", "첫날 저녁. 환기구 쪽에서 덜그럭거리는 소리가 났다."),
        { k: "sfx", text: "덜컥!", bg: "dark" },
        T("jun", "…배고파요.", "sad", "dark"),
        TH(ME(g), "아이? 환기구로 기어 들어왔다고…?", "shock"),
        T("jun", "엄마가 기다리랬는데… 아무도 안 와요.", "sad"),
      ],
      choices: [
        { label: "받아 준다", sub: "구성원으로 · 입이 하나 늘어남", run: (g2) => { g2.people.jun.met = true; g2.people.jun.stage = "member"; g2.ration.jun = 1; relAdd(g2, "jun", { affection: 25, trust: 20 }); moraleAdd(g2, 4); log(g2, "이준을 벙커에 받아들였다."); return [T("jun", "진짜요…? 고맙습니다!", "smile", "warm"), ST(["🏠 준이 합류 · 몸이 작아 환기구로 드나들 수 있다"], "good")]; } },
        { label: "먹을 것만 주고 보낸다", sub: "식량 −1", need: { food: 1 }, run: (g2) => { g2.people.jun.met = true; g2.people.jun.stage = "stranger"; g2.res.food -= 1; relAdd(g2, "jun", { affection: 18, trust: 12 }); g2.rep += 2; return [T("jun", "…또 와도 돼요?", "smile"), ST(["식량 −1 · 준 호감 +18"], "info")]; } },
        { label: "쫓아낸다", sub: "냉정하게", run: (g2) => { g2.people.jun.met = true; g2.people.jun.stage = "stranger"; relAdd(g2, "jun", { affection: -10, trust: -10 }); return [N("아이는 말없이 환기구 속으로 사라졌다.", "dark")]; } },
      ],
    }),
  },
  {
    id: "harin_knock", day: 2, when: (g) => near(g, "harin"),
    build: (g) => ({
      key: "harin", title: "보존식을 가진 여자", panels: [
        { k: "sfx", text: "똑. 똑.", bg: "door" },
        T("harin", "문 좀 열어 줘요. 해치려는 거 아니에요.", "neutral", "door"),
        T("harin", "동생을 찾고 있어요. 서하준. 연구단지 인턴이었어요. 소식 들으면 알려 줘요. 사례는… 보존식으로 할게요.", "sad", "pink"),
        TH(ME(g), "(보존식 한 달치를 가진 배우가 옆 벙커에 산다는 소문… 진짜였구나.)", "neutral"),
      ],
      choices: [
        { label: "찾아 주겠다고 약속한다", sub: "하린 호감·신뢰 + · 보존식 2", run: (g2) => { meetIf(g2, "harin"); g2.flags.brotherQuest = 1; relAdd(g2, "harin", { affection: 14, trust: 12 }); g2.ledger.push({ d: g2.day, who: "harin", t: "서하준 소식을 찾아 주기로 함", kind: "brother" }); return [T("harin", "…고마워요. 진심이에요.", "smile", "pink"), ST(gain(g2, { food: 2 }), "good")]; } },
        { label: "부품 2개와 보존식 4개를 바꾸자", sub: "거래", need: { parts: 2 }, run: (g2) => { meetIf(g2, "harin"); g2.res.parts -= 2; g2.people.harin.stock.food -= 4; g2.people.harin.stage = "trader"; relAdd(g2, "harin", { trust: 6 }); return [T("harin", "거래도 좋아요. 깔끔하네요.", "neutral"), ST(gain(g2, { food: 4 }), "good")]; } },
        { label: "문을 열지 않는다", run: (g2) => { meetIf(g2, "harin"); relAdd(g2, "harin", { affection: -6 }); return [N("발소리가 멀어졌다.", "dark")]; } },
      ],
    }),
  },
  {
    id: "taesan_injured", day: 3, when: (g) => near(g, "taesan"),
    build: (g) => ({
      key: "taesan", title: "소방관의 부탁", panels: [
        { k: "sfx", text: "쾅! 쾅!", bg: "door" },
        T("taesan", "옆 벙커 할아버지가 물렸어요! 약 있어요? 소독약이라도!", "angry", "red"),
        TH(ME(g), "(우리 약도 넉넉하지 않은데…)", "sad"),
      ],
      choices: [
        { label: "의약품 1을 준다", need: { meds: 1 }, run: (g2) => { meetIf(g2, "taesan"); g2.res.meds -= 1; relAdd(g2, "taesan", { affection: 18, trust: 18 }); g2.rep += 5; return [T("taesan", "이 은혜, 꼭 갚을게요.", "smile", "warm"), ST(["의약품 −1 · 태산 호감·신뢰 +18 · 평판 +5"], "good")]; } },
        { label: "직접 가서 응급처치", sub: "응급처치 1 이상", off: bestSkill(g, "firstaid") < 1 ? "응급처치 지식 없음" : undefined, run: (g2) => { meetIf(g2, "taesan"); relAdd(g2, "taesan", { affection: 22, trust: 20 }); g2.rep += 6; return [T(ME(g2), "지혈부터! 꽉 눌러요!", "angry", "red"), T("taesan", "…당신, 대단하네요.", "smile"), ST(["태산 호감 +22 · 신뢰 +20 · 평판 +6"], "good")]; } },
        { label: "우리도 모자라요", run: (g2) => { meetIf(g2, "taesan"); relAdd(g2, "taesan", { trust: -6 }); return [T("taesan", "…그래요. 이해해요.", "sad"), N("문 너머, 태산은 한참을 서 있었다.", "dark")]; } },
      ],
    }),
  },
  {
    id: "doyun_offer", day: 4, when: (g) => near(g, "doyun"),
    build: () => ({
      key: "doyun", title: "엔지니어의 제안", panels: [
        SC("door", "인터폰이 지직거렸다."),
        T("doyun", "제안 하나 하죠. 이 단지 잠금장치의 비밀, 알려 드릴게요. 대신 부품 2개.", "sly"),
      ],
      choices: [
        { label: "부품 2개를 준다", need: { parts: 2 }, run: (g2) => { meetIf(g2, "doyun"); g2.res.parts -= 2; g2.flags.keyRumor = 1; relAdd(g2, "doyun", { trust: 10, affection: 6 }); g2.people.doyun.stage = "trader"; return [T("doyun", "딥홈 경비팀, '하이가드'. 모든 문을 여는 마스터키가 있어요. 그리고 그들은 아직 살아 있죠.", "neutral"), ST(["🔑 마스터키 정보 · '잠금장치 교체'(통신 2)로 막을 수 있다"], "info")]; } },
        { label: "정보는 나눠야 다 산다", sub: "설득 (매력·협상)", run: (g2) => { meetIf(g2, "doyun"); const ok = stat(g2.player, "cha") + skillLv(g2, g2.player, "negotiate") * 2 + ri(g2, 0, 6) >= 11; if (ok) { g2.flags.keyRumor = 1; relAdd(g2, "doyun", { affection: 8, trust: 6 }); return [T("doyun", "…논리적이네요. 좋아요, 공짜로.", "smile"), ST(["🔑 마스터키 정보를 얻었다"], "good")]; } relAdd(g2, "doyun", { affection: -6 }); return [T("doyun", "감성은 사양할게요.", "sly"), ST(["설득 실패"], "bad")]; } },
        { label: "관심 없다", run: (g2) => { meetIf(g2, "doyun"); return [T("doyun", "후회할 텐데.", "sly")]; } },
      ],
    }),
  },
  {
    id: "eunbi_deal", day: 5, when: (g) => near(g, "eunbi"),
    build: (g) => ({
      key: "eunbi", title: "반짝이는 거래", panels: [
        T("eunbi", "이웃님~ 귀금속 2개에 식량 3개 어때? 세상 끝나도 금은 금이잖아?", "smile", "pink"),
        TH(ME(g), "(반지가… 너무 반짝이는데.)", "neutral"),
      ],
      choices: [
        { label: "받아들인다", sub: "식량 −3 · 귀금속 +2", need: { food: 3 }, run: (g2) => { meetIf(g2, "eunbi"); g2.res.food -= 3; g2.people.eunbi.stock.food += 3; relAdd(g2, "eunbi", { trust: 6 }); g2.people.eunbi.stage = "trader"; if (chance(g2, 0.5)) { g2.people.eunbi.clues.unshift(`[${g2.day}일] 은비가 준 금반지는 도금이었다.`); log(g2, "은비가 준 금반지… 다음 날 보니 도금이었다."); return [T("eunbi", "탁월한 선택!", "smile"), N("다음 날 아침, 반지의 금색이 손톱에 벗겨졌다.", "dark"), ST(["속았다 — 귀금속 +0"], "bad")]; } g2.res.gold += 2; return [T("eunbi", "탁월한 선택!", "smile"), ST(["귀금속 +2"], "good")]; } },
        { label: "그거 진짜 금이야?", sub: "지능·위조 판별", run: (g2) => { meetIf(g2, "eunbi"); const ok = stat(g2.player, "int") + skillLv(g2, g2.player, "forgery") * 3 + ri(g2, 0, 4) >= 9; if (ok) { relAdd(g2, "eunbi", { affection: 12, fear: 5 }); return [T("eunbi", "…눈치 빠르네? 마음에 들어.", "sly"), ST(["은비 호감 +12 (얕볼 수 없는 상대로 인정)"], "good")]; } return [T("eunbi", "어머 섭섭하다~ 진짜야!", "smile"), ST(["알 수 없었다"])]; } },
        { label: "거절", run: (g2) => { meetIf(g2, "eunbi"); return [T("eunbi", "아쉽네~ 다음에 봐.", "sly")]; } },
      ],
    }),
  },
  {
    id: "sera_clinic", day: 6, when: (g) => near(g, "sera"),
    build: () => ({
      key: "sera", title: "볼트의 의사", panels: [
        SC("lab", "12인용 '볼트' 벙커. 소독약 냄새."),
        T("sera", "윤세라예요. 의사였어요. 우리 볼트에 환자가 넷이에요. 손이 모자라서요.", "smile", "white"),
        T("sera", "도와주면 약을 나눠 줄게요. 잠 못 자는 분이 있으면, 진정제도요.", "smile", "white"),
      ],
      choices: [
        { label: "환자를 돌봐 준다", sub: "체력 −10 · 의약품 +2", run: (g2) => { meetIf(g2, "sera"); const p = g2.people[g2.player]; p.hp = Math.max(1, p.hp - 10); relAdd(g2, "sera", { trust: 12, affection: 8 }); g2.people.sera.stage = "trader"; return [N("환자들은 이상하리만치 조용했다. 모두 같은 약을 먹고 있었다.", "white"), ST(gain(g2, { meds: 2 }), "good")]; } },
        { label: "진정제만 받아 둔다", sub: "의약품 +1", run: (g2) => { meetIf(g2, "sera"); relAdd(g2, "sera", { affection: 4 }); g2.flags.sedative = 1; return [T("sera", "필요할 때 써요. 푹 잘 수 있을 거예요.", "sly"), ST(gain(g2, { meds: 1 }))]; } },
        { label: "사양한다", run: (g2) => { meetIf(g2, "sera"); return [T("sera", "언제든 와요.", "smile")]; } },
      ],
    }),
  },
  {
    id: "food_crisis", day: 7,
    build: (g) => {
      const n = members(g).length;
      const low = g.res.food < n * 2;
      const panels: Panel[] = [SC("storage", low ? `7일째. 창고 선반이 비어 간다. 남은 식량 ${Math.floor(g.res.food)}.` : "7일째. 기본 식량은 바닥났지만, 우리에겐 아직 여유가 있다.")];
      if (low) panels.push(TH(g.player, "혼자서는… 오래 못 버틴다.", "sad"));
      else panels.push(TH(g.player, "이웃들은 지금쯤 굶고 있겠지.", "neutral"));
      if (near(g, "taesan") && g.people.taesan.met) panels.push(T("taesan", "식량 모아서 같이 나눕시다. 혼자는 못 버텨요.", "neutral"));
      return {
        key: "crisis", title: "첫 고비", panels,
        choices: [
          { label: "공동 식사를 연다", sub: "식량 −1 · 사기 +8 · 이웃 호감 +", need: { food: 1 }, run: (g2) => { g2.res.food -= 1; moraleAdd(g2, 8); for (const id of NEAR) if (near(g2, id) && g2.people[id].met) relAdd(g2, id, { affection: 5 }); return [X("후루룩", "warm", "공동 식사"), N("오랜만에 웃음소리가 났다.", "warm"), ST(["사기 +8 · 만난 이웃 호감 +5"], "good")]; } },
          { label: "이를 악물고 버틴다", sub: "사기 −3 · 의지", run: (g2) => { moraleAdd(g2, -3); return [N("오늘부터 진짜 생존이다.", "dark")]; } },
        ],
      };
    },
  },
  {
    id: "radio_static", day: 8,
    build: (g) => {
      const speaker: CharId = g.player === "miran" ? "namgung" : "miran";
      g.flags.mapKnown = 1;
      return {
        key: "radio", title: "치지직, 들리세요?", panels: [
          SC("radio", "고장 난 줄 알았던 라디오에서 목소리가 흘러나왔다."),
          { k: "sfx", text: "치지직…", bg: "radio" },
          speaker === "miran"
            ? T("miran", "여기는 청림시 방송국 벙커. 생존자 여러분, 도심·연구단지·산업단지·농업지대·탄약고·항구… 구역마다 상황이 다릅니다.", "neutral", "radio")
            : T("namgung", "회색은 심판의 색입니다. 정화회는 굶주린 이를 받아들입니다.", "smile", "radio"),
          speaker === "miran" ? T("miran", "철거반을 조심하세요. 장거리 무전기가 있다면, 응답해 주세요.", "neutral", "radio") : N("소름 끼치는 평온한 목소리였다.", "dark"),
          ST(["🗺️ 청림시 6개 구역 정보 · '장거리 무전기'를 만들면 다른 구역 리더와 연락"], "info"),
        ],
      };
    },
  },
  {
    id: "demolition_demand", day: 10, when: (g) => !g.flags.tributeDue,
    build: () => ({
      key: "demand", title: "철거반", tag: "적 세력", panels: [
        SC("raid", "단지 입구에 굴착기가 멈춰 섰다."),
        { k: "sfx", text: "부르릉—", bg: "red" },
        T("mujeok", "이 단지는 이제 철거반 구역이다. 사흘 뒤, 식량 5, 연료 5.", "sly", "red"),
        T("mujeok", "안 내면? 문짝째 뜯어 간다.", "angry", "red"),
      ],
      choices: [
        { label: "내겠다고 약속한다", sub: "13일째까지 식량 5·연료 5", run: (g2) => { g2.flags.tributeDue = 13; g2.flags.tributePromised = 1; g2.ledger.push({ d: g2.day, t: "철거반에 식량 5·연료 5를 내기로 함", due: 13, kind: "tribute" }); return [T("mujeok", "말귀가 통하네.", "smile")]; } },
        { label: "거절한다", sub: "13일째 밤 습격", run: (g2) => { g2.flags.tributeDue = 13; moraleAdd(g2, 4); return [T(g2.player, "가져갈 거 없어. 돌아가.", "angry", "red"), T("mujeok", "…사흘. 기억해라.", "sly", "red"), ST(["13일째 밤 습격 예고 · 사기 +4"], "bad")]; } },
        { label: "흥정한다", sub: "매력·협상", run: (g2) => { const ok = stat(g2.player, "cha") + skillLv(g2, g2.player, "negotiate") * 3 + ri(g2, 0, 6) >= 13; if (ok) { g2.flags.tributeDue = 13; g2.flags.tributePromised = 1; g2.flags.tributeCut = 1; g2.ledger.push({ d: g2.day, t: "철거반에 식량 3·연료 2를 내기로 함", due: 13, kind: "tribute" }); return [T("mujeok", "…배짱 좋네. 식량 3, 연료 2.", "smile"), ST(["공물을 깎았다"], "good")]; } g2.flags.tributeDue = 12; return [T("mujeok", "흥정? 하루 당긴다.", "angry"), ST(["12일째 밤 습격!"], "bad")]; } },
      ],
    }),
  },
  {
    id: "tribute_day", when: (g) => g.flags.tributeDue === g.day && !g.flags.tributePaid,
    build: (g) => {
      const cut = g.flags.tributeCut;
      const need = cut ? { food: 3, fuel: 2 } : { food: 5, fuel: 5 };
      const allies = (Object.keys(g.people) as CharId[]).filter((id) => g.people[id].stage === "ally" && !CHARS[id].far);
      return {
        key: "tribute", title: "그들이 오는 밤", tag: "철거반", panels: [
          SC("raid", "해가 진다. 오늘 밤, 철거반이 온다."),
          ...(allies.length ? [T(allies[0], "약속대로 우리도 갈게요.", "angry")] : []),
        ],
        choices: [
          ...(g.flags.tributePromised ? [{ label: `공물을 낸다 (식량 ${need.food}·연료 ${need.fuel})`, need: { food: need.food, fuel: need.fuel }, run: (g2: G) => { g2.res.food -= need.food; g2.res.fuel -= need.fuel; g2.flags.tributePaid = 1; g2.rep -= 3; const l = g2.ledger.find((x) => x.kind === "tribute" && !x.done); if (l) l.done = true; if (g2.day < 22) { g2.flags.tributeDue2 = 1; } return [T("mujeok", "착하네. 또 보자.", "smile", "red"), ST(["공물을 냈다 · 평판 −3 (굴복했다는 소문)"], "bad")]; } } as Choice] : []),
          { label: "모두 보초를 세운다", sub: "오늘 밤 전원 보초", run: (g2) => { g2.night.guards = members(g2).filter((id) => alive(g2, id)); const l = g2.ledger.find((x) => x.kind === "tribute" && !x.done); if (l) l.done = true; return [N("총구 대신 쇠파이프를 쥐었다. 모두 문 앞에 섰다.", "night")]; } },
          { label: "식량 절반을 환기구에 숨긴다", run: (g2) => { const n = Math.floor(g2.res.food / 2); g2.res.food -= n; g2.flags.hidden = n; const l = g2.ledger.find((x) => x.kind === "tribute" && !x.done); if (l) l.done = true; return [SC("vent", `식량 ${n}개를 환기구 깊숙이 밀어 넣었다.`)]; } },
        ],
      };
    },
  },
  {
    id: "demolition_again", day: 22, when: (g) => !!g.flags.tributePaid && !g.flags.tribute2,
    build: (g) => {
      g.flags.tribute2 = 1;
      return {
        key: "demand2", title: "또 왔다", tag: "철거반", panels: [
          T("mujeok", "이번엔 식량 7, 연료 7. 한 번 낸 놈은 계속 내게 돼 있어.", "sly", "red"),
          TH(g.player, "(이대로면 끝이 없다.)", "angry"),
        ],
        choices: [
          { label: "또 낸다고 한다", sub: "25일째까지", run: (g2) => { g2.flags.tributePaid = 0; g2.flags.tributeCut = 0; g2.flags.tributeDue = 25; g2.flags.tributePromised = 1; g2.ledger.push({ d: g2.day, t: "철거반에 다시 공물", due: 25, kind: "tribute" }); return [ST(["25일째 공물"])]; } },
          { label: "이번엔 싸운다", run: (g2) => { g2.flags.tributePaid = 0; g2.flags.tributeDue = 25; g2.flags.tributePromised = 0; moraleAdd(g2, 6); return [T(g2.player, "이제 안 내.", "angry", "red"), ST(["25일째 밤 습격 · 사기 +6"], "bad")]; } },
        ],
      };
    },
  },
  {
    id: "purity_visit", day: 15,
    build: () => ({
      key: "purity", title: "흰 옷의 사람들", tag: "정화회", panels: [
        SC("door", "흰 옷을 입은 사람들이 문 앞에 줄지어 섰다."),
        T("namgung", "형제자매여. 회색은 심판입니다. 정화회에 오면 아무도 굶지 않습니다.", "smile", "white"),
        T("namgung", "이 문 안의 누군가는, 이미 제 말에 귀 기울이고 있군요.", "sly", "white"),
      ],
      choices: [
        { label: "식량을 받고 말을 들어 준다", sub: "식량 +2 · 구성원 흔들림", run: (g2) => { meetIf(g2, "namgung"); for (const id of members(g2)) if (id !== g2.player) g2.people[id].offer += 1.6; g2.flags.purityOffer = 1; return [ST([...gain(g2, { food: 2 }), "몇몇이 그의 말을 곱씹는다…"], "bad")]; } },
        { label: "쫓아낸다", sub: "적이 됨 · 26일째 밤 습격", run: (g2) => { meetIf(g2, "namgung"); g2.people.namgung.stage = "enemy"; g2.flags.purityRaid = 26; for (const id of members(g2)) if (id !== g2.player) g2.people[id].offer += 0.5; return [T(g2.player, "꺼져. 여긴 심판 같은 거 안 받아.", "angry"), T("namgung", "…기억하겠습니다.", "sly", "dark"), ST(["정화회가 적이 됐다 · 26일째 밤 습격 예고"], "bad")]; } },
        { label: "정중히 돌려보낸다", run: (g2) => { meetIf(g2, "namgung"); for (const id of members(g2)) if (id !== g2.player) g2.people[id].offer += 1; g2.flags.purityOffer = 1; return [T("namgung", "문은 늘 열려 있습니다.", "smile")]; } },
      ],
    }),
  },
  {
    id: "harin_brother", day: 17, when: (g) => free(g, "harin") && g.people.harin.met && (g.flags.brotherQuest || 0) < 2 && ["member", "ally", "trader"].includes(g.people.harin.stage),
    build: () => ({
      key: "brother", title: "동생의 사물함", panels: [
        T("harin", "연구단지 실험동… 하준이 사물함이 거기 있대요. 같이 가 줄래요?", "sad", "pink"),
        T("harin", "포자가 짙대요. 마스크 없으면 위험하고.", "sad", "pink"),
      ],
      choices: [
        { label: "5일 안에 가겠다고 약속", sub: "연구단지 탐사로 완료", run: (g2) => { g2.flags.brotherQuest = 1; relAdd(g2, "harin", { affection: 8 }); g2.ledger.push({ d: g2.day, who: "harin", t: "5일 안에 연구단지 실험동에 가기", due: g2.day + 5, kind: "brother" }); return [T("harin", "…약속이에요.", "smile", "pink")]; } },
        { label: "지금은 무리야", run: (g2) => { relAdd(g2, "harin", { affection: -8 }); return [T("harin", "그렇겠죠.", "sad")]; } },
      ],
    }),
  },
  {
    id: "fast_voids", day: 20,
    build: () => ({
      key: "fast", title: "빠른 것들", tag: "변이", panels: [
        SC("horde", "도심에서 달리는 공허체가 목격됐다."),
        { k: "sfx", text: "타다다닥—", bg: "red" },
        N("회색열이 진화한다. 이제 탐사에서 마주치는 녀석들이 더 빠르고 더 많다.", "dark"),
        ST(["⚠️ 탐사 조우 확률 상승 · 밤 공허체 습격 위험 상승"], "bad"),
      ],
    }),
  },
  {
    id: "sera_secret", day: 22, when: (g) => alive(g, "sera") && g.people.sera.met && g.player !== "sera" && g.people.sera.stage !== "gone",
    build: (g) => {
      const mem = g.people.sera.stage === "member";
      return {
        key: "sera2", title: "번호로 불리는 환자들", panels: [
          SC("lab", "볼트 벙커에서 환자 한 명이 숨졌다는 소식."),
          N("세라의 진료 기록에는 이름 대신 번호가 적혀 있었다. 그리고 낯익은 단어 하나 — '리제나'.", "white"),
          T("sera", "부작용이에요. 흔한 일이에요.", "smile", "white"),
        ],
        choices: [
          { label: "세라를 추궁한다", sub: "지능·심리 판정", run: (g2) => { const ok = stat(g2.player, "int") + bestSkill(g2, "psych") * 2 + (g2.flags.seraSuspect ? 4 : 0) + ri(g2, 0, 6) >= 13; g2.flags.seraSuspect = 1; if (ok) { g2.flags.seraTruth = 1; relAdd(g2, "sera", { fear: 30 }); return [T("sera", "…그래요. 리제나 임상, 내가 책임자였어요. 하지만 나만의 잘못은 아니에요.", "hurt", "dark"), ST(["🧪 재앙의 진실 일부를 알았다 (진실 공개 엔딩의 단서)"], "good")]; } relAdd(g2, "sera", { trust: -15 }); return [T("sera", "날 의심하는 거예요? …실망이네요.", "angry", "white"), ST(["추궁 실패 · 세라가 경계한다"], "bad")]; } },
          { label: mem ? "모른 척하고 지켜본다" : "거리를 둔다", run: (g2) => { g2.people.sera.clues.unshift(`[${g2.day}일] 진료 기록에 '리제나'.`); return [TH(g2.player, "(조용히 지켜보자.)", "neutral")]; } },
        ],
      };
    },
  },
  {
    id: "jun_parents", day: 24, when: (g) => free(g, "jun") && ["member", "ally", "trader"].includes(g.people.jun.stage) && !g.flags.junQuest,
    build: () => ({
      key: "junp", title: "7동 1203호", panels: [
        T("jun", "엄마 아빠 사진이에요. 도심 아파트 7동 1203호가 우리 집이에요.", "sad", "warm"),
        T("jun", "…혹시 쪽지라도 있을까요?", "sad", "warm"),
      ],
      choices: [
        { label: "도심에 가서 찾아보겠다 (5일 안)", run: (g2) => { g2.flags.junQuest = 1; relAdd(g2, "jun", { affection: 10 }); g2.ledger.push({ d: g2.day, who: "jun", t: "도심 7동 1203호에서 준이 부모 흔적 찾기", due: g2.day + 5, kind: "jun" }); return [T("jun", "약속이에요!", "smile", "warm")]; } },
        { label: "기대하지 말라고 한다", run: (g2) => { relAdd(g2, "jun", { affection: -6 }); moraleAdd(g2, -2); return [T("jun", "…알아요.", "sad")]; } },
      ],
    }),
  },
  {
    id: "purity_eve", when: (g) => g.flags.purityRaid === g.day,
    build: () => ({ key: "pe", title: "횃불", tag: "정화회", panels: [SC("door", "멀리서 찬송 같은 소리가 가까워진다."), N("오늘 밤, 정화회가 온다.", "night")] }),
  },
  {
    id: "horde28", day: 28,
    build: (g) => {
      g.flags.hordeDay = 28;
      return { key: "h28", title: "회색 밀물", tag: "변이", panels: [SC("horde", "도심 쪽 하늘이 회색으로 꿈틀댄다."), N("오늘 밤, 큰 무리가 이 단지를 지나간다. 문을 걸어 잠그고 보초를 세워야 한다.", "night"), ST(["⚠️ 오늘 밤 공허체 대이동"], "bad")] };
    },
  },
  {
    id: "chapter_end", day: 30,
    build: (g) => {
      const speaker: CharId = g.player === "miran" ? "marco" : "miran";
      return {
        key: "end2", title: "연합을 부르는 목소리", panels: [
          SC("radio", "30일째. 발전기 연료 눈금이 바닥을 긁는다."),
          { k: "sfx", text: "치지직…", bg: "radio" },
          T(speaker, "청림시의 생존자들. 혼자서는 겨울을 못 넘깁니다. 각 구역 리더들이 모입니다.", "neutral", "radio"),
          T(speaker, "연합에 응답할 분은, 무전기로 답해 주세요.", "neutral", "radio"),
        ],
        choices: [
          { label: "응답한다", sub: "장거리 무전기 필요", off: g.built.radio ? undefined : "무전기가 없다", run: (g2) => { g2.flags.alliance = 1; g2.rep += 10; return [T(g2.player, "여기는 딥홈 B단지. 우리도 함께합니다.", "angry", "radio"), ST(["📡 지역 연합에 이름을 올렸다 (3장으로 이어짐)"], "good")]; } },
          { label: "듣기만 한다", run: () => [TH(g.player, "(아직은… 우리끼리.)", "neutral")] },
        ],
      };
    },
  },
];

function meetIf(g: G, id: CharId) {
  const p = g.people[id];
  p.met = true;
  if (p.stage === "unknown") p.stage = "stranger";
}

/* ============ 상황에 따라 생기는 사건 ============ */
function caughtEvent(g: G): Episode | null {
  if (!g.flags.caught) return null;
  const id = (Object.keys(g.people) as CharId[])[g.flags.caughtWho || 0];
  g.flags.caught = 0;
  if (!id || g.people[id].stage !== "member") return null;
  return {
    key: "caught", title: "붙잡힌 밤", panels: [
      T(id, "…할 말 없어. 배고팠고, 무서웠어.", "sad", "dark"),
      TH(g.player, `${first(id)}… 어떻게 해야 하지.`, "neutral"),
    ],
    choices: [
      { label: "추방한다", sub: "적과 손잡을 수도", run: (g2) => { g2.people[id].stage = "gone"; if (g2.flags.purityOffer) g2.flags.defector = 1; moraleAdd(g2, -4); log(g2, `${nm(id)}을(를) 추방했다.`); return [N(`${first(id)}은(는) 말없이 어둠 속으로 걸어 나갔다.`, "dark"), ST(["추방 · 사기 −4"], "bad")]; } },
      { label: "감금한다", sub: "두려움 + · 행동 못 함 3일", run: (g2) => { relAdd(g2, id, { fear: 30, affection: -15 }); g2.people[id].injured = 3; return [X("철컥", "dark", "창고에 가뒀다"), ST([`${first(id)} 두려움 +30 · 3일간 행동 1칸`], "info")]; } },
      { label: "용서한다", sub: "호감 + · 사기 +", run: (g2) => { relAdd(g2, id, { affection: 18, trust: 12 }); g2.people[id].threshold += 10; moraleAdd(g2, 4); return [T(id, "…고마워. 다신 안 그래.", "sad", "warm"), ST([`${first(id)} 호감 +18 · 신뢰 +12 · 사기 +4`], "good")]; } },
    ],
  };
}

function begEvent(g: G): Episode | null {
  const cand = (Object.keys(g.people) as CharId[]).filter((id) => near(g, id) && g.people[id].met && g.people[id].hungry >= 2 && !CHARS[id].far && CHARS[id].arch !== "villain");
  if (!cand.length || !chance(g, 0.7)) return null;
  const id = pick(g, cand);
  const room = members(g).length < g.cap;
  return {
    key: "beg", title: "문 두드리는 소리", panels: [
      { k: "sfx", text: "…똑, 똑.", bg: "door" },
      T(id, `${g.people[id].hungry}일째 아무것도 못 먹었어요. 조금만… 제발.`, "sad", "dark"),
    ],
    choices: [
      { label: "식량 1을 나눈다", need: { food: 1 }, run: (g2) => { g2.res.food -= 1; g2.people[id].stock.food += 1; relAdd(g2, id, { affection: 20, trust: 12 }); g2.rep += 4; g2.stats.shares = (g2.stats.shares || 0) + 1; return [T(id, "…살았다. 고마워요.", "smile", "warm"), ST([`${first(id)} 호감 +20 · 신뢰 +12 · 평판 +4`], "good")]; } },
      ...(room ? [{ label: "들어와서 같이 살자", sub: "구성원 · 지식 합류", run: (g2: G) => { g2.people[id].stage = "member"; g2.ration[id] = 1; relAdd(g2, id, { affection: 25, trust: 15 }); for (const k of Object.keys(g2.people[id].stock) as (keyof G["res"])[]) { g2.res[k] += g2.people[id].stock[k]; g2.people[id].stock[k] = 0; } log(g2, `${nm(id)}이(가) 벙커에 합류했다.`); return [X("철컥", "warm", "문이 열렸다"), T(id, "이 은혜… 평생 갚을게요.", "sad", "warm"), ST([`🏠 ${first(id)} 합류`], "good")]; } } as Choice] : []),
      { label: "모른 척한다", run: (g2) => { relAdd(g2, id, { affection: -12, trust: -10 }); if (g2.people[id].hungry >= 3 && chance(g2, 0.4)) { g2.people[id].stage = "enemy"; return [N("발소리가 멀어졌다. 원망이 문틈에 남았다.", "dark"), ST([`${first(id)}이(가) 앙심을 품었다`], "bad")]; } return [N("발소리가 멀어졌다.", "dark")]; } },
    ],
  };
}

function hiddenReturn(g: G): Panel[] {
  if (!g.flags.hidden) return [];
  const n = g.flags.hidden;
  g.flags.hidden = 0;
  return [ST([`환기구에 숨긴 식량을 꺼냈다`, ...gain(g, { food: n })], "good")];
}

const RANDOM: Def[] = [
  {
    id: "quarrel", when: (g) => members(g).length >= 3,
    build: (g) => {
      const ms = members(g).filter((id) => id !== g.player);
      const a = pick(g, ms);
      const b = pick(g, ms.filter((x) => x !== a));
      return {
        key: "q", title: "다툼", panels: [
          { k: "duo", a, ea: "angry", b, eb: "angry", text: "왜 네 몫만 늘 많은데?!", who: "a", bg: "red" },
          T(b, "일은 내가 더 하잖아!", "angry", "red"),
        ],
        choices: [
          { label: "중재한다", sub: "심리·매력 판정", run: (g2) => { const ok = stat(g2.player, "cha") + bestSkill(g2, "psych") * 3 + ri(g2, 0, 6) >= 11; if (ok) { moraleAdd(g2, 4); relAdd(g2, a, { affection: 4 }); relAdd(g2, b, { affection: 4 }); return [T(g2.player, "둘 다 그만. 오늘 저녁은 내가 차린다.", "neutral", "warm"), ST(["화해 · 사기 +4"], "good")]; } moraleAdd(g2, -5); return [ST(["중재 실패 · 사기 −5"], "bad")]; } },
          { label: `${first(a)} 편을 든다`, run: (g2) => { relAdd(g2, a, { affection: 10 }); relAdd(g2, b, { affection: -12, trust: -6 }); g2.people[b].debt += 0.5; return [T(b, "…그래, 알겠어.", "sad"), ST([`${first(a)} 호감 + · ${first(b)} 호감 −`])]; } },
          { label: "못 본 척한다", run: (g2) => { moraleAdd(g2, -4); return [ST(["사기 −4"], "bad")]; } },
        ],
      };
    },
  },
  {
    id: "pipe", build: (g) => ({
      key: "pipe", title: "새는 파이프", panels: [{ k: "sfx", text: "쏴아아—", bg: "bunker" }, N("물탱크 배관이 터졌다!", "bunker")],
      choices: [
        { label: "부품 1로 고친다", need: { parts: 1 }, run: (g2) => { g2.res.parts -= 1; return [ST(["부품 −1 · 물을 지켰다"], "good")]; } },
        { label: "정비 지식으로 맨손 수리", off: bestSkill(g, "mechanic") < 1 ? "정비 지식 없음" : undefined, run: () => [ST(["멋지게 고쳤다"], "good")] },
        { label: "그냥 둔다", run: (g2) => [ST(gain(g2, { water: -3 }), "bad")] },
      ],
    }),
  },
  { id: "rats", when: (g) => g.res.food >= 2 && !g.built.trap, build: (g) => ({ key: "rats", title: "찍찍", panels: [{ k: "sfx", text: "찍찍찍", bg: "dark" }, SC("storage", "쥐가 식량 상자를 갉았다."), ST([...gain(g, { food: -1 }), "덫을 만들면 막을 수 있다"], "bad")] }) },
  {
    id: "birthday", when: (g) => members(g).length >= 2,
    build: (g) => {
      const who = pick(g, members(g).filter((x) => x !== g.player));
      return {
        key: "bd", title: "촛불 하나", panels: [T(who, "…오늘 내 생일이야. 별건 아니고.", "smile", "warm")],
        choices: [
          { label: "식량 1로 잔치를 연다", need: { food: 1 }, run: (g2) => { g2.res.food -= 1; moraleAdd(g2, 10); relAdd(g2, who, { affection: 15 }); return [X("생일 축하해!", "warm"), ST(["사기 +10", `${first(who)} 호감 +15`], "good")]; } },
          { label: "말로만 축하한다", run: (g2) => { relAdd(g2, who, { affection: 3 }); return [T(who, "고마워.", "smile")]; } },
        ],
      };
    },
  },
  {
    id: "stranger", build: () => ({
      key: "st", title: "이름 모를 생존자", panels: [{ k: "sfx", text: "똑똑", bg: "door" }, N("문 너머 낯선 남자: '물 3개에 부품 2개, 어때요?'", "door")],
      choices: [
        { label: "부품 2를 주고 물 3을 받는다", need: { parts: 2 }, run: (g2) => { g2.res.parts -= 2; g2.stats.trades = (g2.stats.trades || 0) + 1; return [ST(gain(g2, { water: 3 }), "good")]; } },
        { label: "물 3을 주고 부품 2를 받는다", need: { water: 3 }, run: (g2) => { g2.res.water -= 3; g2.stats.trades = (g2.stats.trades || 0) + 1; return [ST(gain(g2, { parts: 2 }), "good")]; } },
        { label: "문을 열고 빼앗는다", sub: "평판 −10", run: (g2) => { g2.rep -= 10; g2.stats.threats = (g2.stats.threats || 0) + 1; return [X("퍽!", "red"), ST([...gain(g2, { water: 3, parts: 1 }), "평판 −10"], "bad")]; } },
        { label: "무시한다", run: () => [N("발소리가 멀어졌다.", "dark")] },
      ],
    }),
  },
  { id: "music", when: (g) => !!g.built.radio || g.day > 8, build: (g) => { moraleAdd(g, 4); return { key: "mu", title: "라디오 음악", panels: [SC("radio", "방송국 벙커가 오래된 노래를 틀어 줬다."), N("누군가 작게 따라 불렀다.", "warm"), ST(["사기 +4"], "good")] }; } },
  {
    id: "gen", when: (g) => g.res.fuel > 3, build: (g) => ({
      key: "gen", title: "털털거리는 발전기", panels: [{ k: "sfx", text: "털털털…컥", bg: "bunker" }, SC("generator", "발전기가 연료를 헛먹는다.")],
      choices: [
        { label: "정비·발전 지식으로 손본다", off: bestSkill(g, "mechanic") + bestSkill(g, "power") < 1 ? "지식 없음" : undefined, run: () => [ST(["발전기 정상"], "good")] },
        { label: "그냥 돌린다", run: (g2) => [ST(gain(g2, { fuel: -2 }), "bad")] },
      ],
    }),
  },
  {
    id: "lonely", when: (g) => members(g).length === 1, build: (g) => ({
      key: "lo", title: "혼잣말", panels: [TH(g.player, "…오늘도 아무하고도 말 안 했네.", "sad", "dark")],
      choices: [
        { label: "일기를 쓴다", run: (g2) => { moraleAdd(g2, 3); return [N("「오늘도 살아 있음.」", "white"), ST(["사기 +3"], "good")]; } },
        { label: "그냥 잔다", run: (g2) => { moraleAdd(g2, -3); return [ST(["사기 −3"], "bad")]; } },
      ],
    }),
  },
  {
    id: "scratch", build: () => ({
      key: "sc", title: "문 밖의 손톱", panels: [{ k: "sfx", text: "드드득… 드드득…", bg: "night" }, N("누군가 바깥 문을 긁는다.", "night")],
      choices: [
        { label: "불을 끄고 숨죽인다", run: () => [N("한참 뒤, 소리가 멀어졌다.", "night")] },
        { label: "나가서 확인한다", sub: "힘 판정", run: (g2) => { const ok = stat(g2.player, "str") + g2.weapon * 2 + ri(g2, 0, 6) >= 10; if (ok) return [X("콱!", "red"), ST(["공허체 한 마리를 처리했다", ...gain(g2, { parts: 1 })], "good")]; const p = g2.people[g2.player]; p.hp = Math.max(1, p.hp - 20); p.injured = 2; return [X("크윽!", "red"), ST(["다쳤다 · 체력 −20"], "bad")]; } },
      ],
    }),
  },
  {
    id: "jun_vent_gift", when: (g) => g.people.jun.stage === "member" && g.player !== "jun",
    build: (g) => {
      const n = ri(g, 1, 2);
      return {
        key: "jvg", title: "환기구 탐험대", panels: [SC("vent", "준이가 환기구에서 먼지투성이로 기어 나왔다."), T("jun", "빈 벙커에서 찾았어요! 아무도 안 살아요, 거기.", "smile", "warm")],
        choices: [
          { label: "칭찬해 준다", run: (g2) => { relAdd(g2, "jun", { affection: 8 }); return [ST(gain(g2, { food: n, meds: chance(g2, 0.4) ? 1 : 0 }), "good")]; } },
          { label: "위험하니 그만두게 한다", run: (g2) => { relAdd(g2, "jun", { affection: -2, trust: 6 }); return [T("jun", "…네.", "sad"), ST(gain(g2, { food: n }))]; } },
        ],
      };
    },
  },
];

export function eveningEvents(g: G): Episode[] {
  const eps: Episode[] = [];
  const back = hiddenReturn(g);
  if (back.length) eps.push({ key: "hid", title: "숨겨 둔 식량", panels: back });
  const caught = caughtEvent(g);
  if (caught) eps.push(caught);
  let story = 0;
  for (const d of STORY) {
    const fires = d.day ? d.day === g.day : !!d.when;
    if (!fires) continue;
    if (d.when && !d.when(g)) continue;
    if (g.flags["ev_" + d.id] && d.day) continue;
    const ep = d.build(g);
    if (!ep) continue;
    g.flags["ev_" + d.id] = 1;
    eps.push(ep);
    story++;
  }
  const beg = begEvent(g);
  if (beg && story < 2) eps.push(beg);
  if (eps.length === 0 || (story === 0 && chance(g, 0.35)) || (story === 1 && chance(g, 0.12))) {
    const pool = RANDOM.filter((d) => (!d.when || d.when(g)) && g.flags["last_" + d.id] !== g.day - 1 && g.flags["last_" + d.id] !== g.day - 2);
    if (pool.length && chance(g, eps.length ? 1 : 0.75)) {
      const d = pick(g, pool);
      const ep = d.build(g);
      if (ep) { g.flags["last_" + d.id] = g.day; eps.push(ep); }
    }
  }
  // 약속 완료 처리
  for (const l of g.ledger) {
    if (l.done) continue;
    if (l.kind === "brother" && g.flags.brotherQuest === 2) l.done = true;
    if (l.kind === "jun" && g.flags.junQuest === 2) l.done = true;
  }
  for (const e of eps) e.title = `EP.${g.day} ${e.title}`;
  return eps;
}

export const _test = { STORY, RANDOM, j };
