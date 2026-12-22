import type { Locale } from "./i18n";

/**
 * 여행 필수 정보 카드 (외국인 여행자가 막히는 곳: 긴급 번호·교통카드·결제·택시·예약·길찾기)
 * 결제·교통 서비스는 자주 바뀌므로 "어떤 앱을 깔면 되는지"와 연락처만 짧게 쓰고, 확인한 날을 화면에 적음.
 *
 * 출처 (2026-12-22 확인)
 * - 112·119: 영국 외무부 여행 안내 South Korea › Getting help (gov.uk), 112 영어·중국어 통역 전국 시행(경찰청 발표, 아시아경제 2023-07-02),
 *   119 안전신고센터 웹·앱 영어·중국어·일본어 신고(소방청, 코리아타임스 2026-12-10)
 * - 1330 관광통역안내: 행정안전부 발표(디지털타임스 2026-07-29) "연중무휴 오전 7시~자정, 8개 언어, 카카오톡·라인 문자 상담",
 *   해외에서 +82-2-1330 (부산시 영문 안내 busan.go.kr/eng)
 * - 1345 외국인종합안내센터: 법무부(moj.go.kr) "09:00~22:00, 20개 언어, 18시 이후 한·영·중"
 * - 분실물: 서울경찰청 영문 안내(smpa.go.kr) — 가까운 경찰서·지구대, 경찰청 유실물 종합안내(LOST112)
 * - 티머니·와우패스·기후동행카드: 한국관광공사 VisitKorea 교통카드 안내(english.visitkorea.or.kr, vcontsId 140663)
 * - 알리페이·위챗페이: GS25 외국인 결제 자료(아시아경제 2026-01-29)
 * - k.ride·TABA: 한국관광공사 VisitKorea 택시 앱 안내(vcontsId 197907, 2025년 10월 갱신)
 * - 캐치테이블 글로벌: 한국관광공사 VisitKorea 식당 예약 안내(vcontsId 205615)
 */
export const ESSENTIALS_CHECKED = "2026-12-22";

export interface EssItem {
  /** 굵게 보일 이름 (번호·앱 이름) */
  b: string;
  t: string;
  /** 누르면 전화 */
  tel?: string;
  /** 누르면 열 주소 (공식 사이트만) */
  url?: string;
}
export interface EssSection {
  icon: string;
  title: string;
  items: EssItem[];
}

const LOST = "https://www.lost112.go.kr";

export const ESSENTIALS: Record<Locale, EssSection[]> = {
  ko: [
    {
      icon: "🆘",
      title: "긴급 전화",
      items: [
        { b: "112 경찰", t: "영어·중국어 통역이 연결돼요.", tel: "112" },
        { b: "119 화재·구급", t: "말하기 어려우면 119안전신고센터 웹·앱에서 영어·중국어·일본어로 신고할 수 있어요.", tel: "119" },
        { b: "1330 관광통역안내", t: "매일 오전 7시~자정, 8개 언어. 카카오톡·라인 문자 상담도 돼요. 해외에서는 +82-2-1330.", tel: "1330" },
        { b: "1345 외국인종합안내", t: "비자·출입국 문의. 오전 9시~오후 10시, 20개 언어(오후 6시 뒤엔 한·영·중).", tel: "1345" },
        { b: "물건을 잃어버렸을 때", t: "가까운 경찰서·지구대에 가거나 LOST112에서 찾아봐요.", url: LOST },
      ],
    },
    {
      icon: "🚇",
      title: "교통카드",
      items: [
        { b: "티머니", t: "편의점(GS25·CU·세븐일레븐)과 서울 지하철역 안내센터에서 3,000~5,000원에 사고, 역 충전기에서 충전해요. 지하철·버스·택시에 써요." },
        { b: "와우패스", t: "외국인 전용 카드. 여권으로 사고 키오스크에서 외화로 충전해 교통·결제에 같이 써요." },
        { b: "기후동행카드", t: "서울 버스·지하철 무제한 1~7일권. 서울 안에서만 되고, 현금이나 한국 카드로 충전해요." },
      ],
    },
    {
      icon: "💳",
      title: "결제",
      items: [
        { b: "알리페이·위챗페이", t: "GS25 같은 편의점 등에서 QR로 결제돼요." },
        { b: "와우패스", t: "해외 카드가 안 될 때 미리 충전해 두면 편해요. 남은 돈은 키오스크에서 원화로 찾아요." },
        { b: "현금", t: "시장·노점·교통카드 충전엔 현금이 필요할 때가 있어요." },
      ],
    },
    {
      icon: "🚕",
      title: "택시",
      items: [
        { b: "k.ride", t: "카카오의 외국인 전용 택시 앱. 카카오톡 가입 없이 해외 카드를 등록해 써요(영·일·중)." },
        { b: "TABA", t: "서울시가 지원하는 관광객용 택시 앱. 구글·애플 계정으로 가입해요." },
        { b: "기사님께 보여 주기", t: "장소 카드의 🆘 버튼을 누르면 한국어 이름·주소를 큰 글씨로 보여 줘요." },
      ],
    },
    {
      icon: "🍽️",
      title: "한국 번호 없이 예약",
      items: [{ b: "캐치테이블 글로벌", t: "구글·애플 계정으로 가입하고 해외 카드로 식당 예약·대기 줄을 걸어요(영·일·중)." }],
    },
    {
      icon: "🗺️",
      title: "길 찾기",
      items: [{ b: "네이버 지도·카카오맵", t: "영어 이름보다 한국어 이름으로 찾아야 잘 나와요. 장소 카드 🆘에서 한국어 이름을 복사해 붙여 넣어요." }],
    },
  ],
  en: [
    {
      icon: "🆘",
      title: "Emergency calls",
      items: [
        { b: "112 Police", t: "English and Chinese interpreters are available.", tel: "112" },
        { b: "119 Fire & ambulance", t: "If you can't speak, report in English, Chinese or Japanese on the 119 Safety Report Center website or app.", tel: "119" },
        { b: "1330 Korea Travel Hotline", t: "Daily 7 am to midnight, 8 languages. Text chat on KakaoTalk and LINE too. From abroad: +82-2-1330.", tel: "1330" },
        { b: "1345 Immigration Contact Center", t: "Visa and immigration help. 9 am to 10 pm, 20 languages (Korean, English, Chinese after 6 pm).", tel: "1345" },
        { b: "Lost something?", t: "Go to the nearest police station or search LOST112.", url: LOST },
      ],
    },
    {
      icon: "🚇",
      title: "Transit cards",
      items: [
        { b: "T-money", t: "Buy at convenience stores (GS25, CU, 7-Eleven) or Seoul subway information centers for ₩3,000–5,000, top up at station machines. Works on subways, buses and taxis." },
        { b: "WOWPASS", t: "A card for foreign visitors. Buy with your passport, load foreign currency at kiosks, use it for transit and shopping." },
        { b: "Climate Card", t: "Unlimited Seoul buses and subways for 1–7 days. Seoul only; top up with cash or a Korean card." },
      ],
    },
    {
      icon: "💳",
      title: "Paying",
      items: [
        { b: "Alipay & WeChat Pay", t: "QR payment works at convenience stores such as GS25 and other shops." },
        { b: "WOWPASS", t: "Handy when a foreign card is declined. Withdraw what's left as won at a kiosk." },
        { b: "Cash", t: "Markets, street stalls and transit-card top-ups may need cash." },
      ],
    },
    {
      icon: "🚕",
      title: "Taxis",
      items: [
        { b: "k.ride", t: "Kakao's taxi app for foreigners. No KakaoTalk account needed; register a foreign card (English, Japanese, Chinese)." },
        { b: "TABA", t: "A taxi app for tourists backed by the Seoul government. Sign up with Google or Apple." },
        { b: "Show the driver", t: "Tap 🆘 on a place card to show its Korean name and address in large text." },
      ],
    },
    {
      icon: "🍽️",
      title: "Booking without a Korean number",
      items: [{ b: "CATCH TABLE Global", t: "Sign up with Google or Apple and pay by foreign card to book or join waitlists (English, Japanese, Chinese)." }],
    },
    {
      icon: "🗺️",
      title: "Finding places",
      items: [{ b: "NAVER Map & KakaoMap", t: "Search with the Korean name, not the English one. Copy it from 🆘 on any place card." }],
    },
  ],
  zh: [
    {
      icon: "🆘",
      title: "紧急电话",
      items: [
        { b: "112 报警", t: "可接通英语、汉语翻译。", tel: "112" },
        { b: "119 火警·急救", t: "不方便说话时，可在119安全举报中心网站或App用英语、汉语、日语举报。", tel: "119" },
        { b: "1330 旅游咨询热线", t: "每天上午7点至午夜，8种语言，也可通过KakaoTalk、LINE文字咨询。海外拨打 +82-2-1330。", tel: "1330" },
        { b: "1345 外国人综合咨询中心", t: "签证·出入境咨询。上午9点至晚上10点，20种语言（下午6点后为韩·英·中）。", tel: "1345" },
        { b: "丢失物品", t: "请到附近派出所，或在LOST112查找。", url: LOST },
      ],
    },
    {
      icon: "🚇",
      title: "交通卡",
      items: [
        { b: "T-money", t: "在便利店（GS25、CU、7-Eleven）或首尔地铁站服务中心购买，3,000～5,000韩元，可在车站充值机充值。地铁、公交、出租车都能用。" },
        { b: "WOWPASS", t: "外国人专用卡。凭护照购买，在自助机用外币充值，交通、购物都能用。" },
        { b: "气候同行卡", t: "首尔公交、地铁1～7天无限乘坐。仅限首尔，需用现金或韩国银行卡充值。" },
      ],
    },
    {
      icon: "💳",
      title: "付款",
      items: [
        { b: "支付宝·微信支付", t: "GS25等便利店可扫码付款。" },
        { b: "WOWPASS", t: "海外卡刷不了时很方便。余额可在自助机取成韩元现金。" },
        { b: "现金", t: "市场、路边摊、交通卡充值有时需要现金。" },
      ],
    },
    {
      icon: "🚕",
      title: "出租车",
      items: [
        { b: "k.ride", t: "Kakao推出的外国人专用打车App，无需注册KakaoTalk，绑定海外卡即可（英·日·中）。" },
        { b: "TABA", t: "首尔市支持的游客打车App，可用Google、Apple账号注册。" },
        { b: "给司机看", t: "点地点卡片上的🆘，用大字显示韩文名称和地址。" },
      ],
    },
    {
      icon: "🍽️",
      title: "没有韩国号码也能预约",
      items: [{ b: "CATCH TABLE Global", t: "用Google、Apple账号注册，用海外卡预约餐厅或排队（英·日·中）。" }],
    },
    {
      icon: "🗺️",
      title: "找路",
      items: [{ b: "NAVER地图·KakaoMap", t: "用韩文名称搜索更准确。可在地点卡片的🆘里复制韩文名称。" }],
    },
  ],
  ja: [
    {
      icon: "🆘",
      title: "緊急電話",
      items: [
        { b: "112 警察", t: "英語・中国語の通訳につながります。", tel: "112" },
        { b: "119 火事・救急", t: "話せないときは119安全申告センターのWeb・アプリから英語・中国語・日本語で通報できます。", tel: "119" },
        { b: "1330 観光通訳案内", t: "毎日午前7時〜午前0時、8言語。カカオトーク・LINEのチャット相談も可。海外からは +82-2-1330。", tel: "1330" },
        { b: "1345 外国人総合案内センター", t: "ビザ・出入国の相談。午前9時〜午後10時、20言語（午後6時以降は韓・英・中）。", tel: "1345" },
        { b: "落とし物", t: "近くの警察署・交番へ行くか、LOST112で探せます。", url: LOST },
      ],
    },
    {
      icon: "🚇",
      title: "交通カード",
      items: [
        { b: "T-money", t: "コンビニ（GS25・CU・セブンイレブン）やソウル地下鉄駅の案内センターで3,000〜5,000ウォン。駅のチャージ機でチャージ。地下鉄・バス・タクシーで使えます。" },
        { b: "WOWPASS", t: "外国人専用カード。パスポートで購入し、キオスクで外貨チャージ。交通にも買い物にも使えます。" },
        { b: "気候同行カード", t: "ソウルのバス・地下鉄が1〜7日乗り放題。ソウル市内のみ、現金か韓国のカードでチャージ。" },
      ],
    },
    {
      icon: "💳",
      title: "支払い",
      items: [
        { b: "Alipay・WeChat Pay", t: "GS25などのコンビニでQR決済できます。" },
        { b: "WOWPASS", t: "海外カードが使えないときに便利。残高はキオスクでウォン現金に戻せます。" },
        { b: "現金", t: "市場・屋台・交通カードのチャージは現金が必要なことがあります。" },
      ],
    },
    {
      icon: "🚕",
      title: "タクシー",
      items: [
        { b: "k.ride", t: "カカオの外国人専用タクシーアプリ。カカオトーク不要、海外カードを登録して使えます（英・日・中）。" },
        { b: "TABA", t: "ソウル市が支援する観光客向けタクシーアプリ。Google・Appleアカウントで登録。" },
        { b: "運転手さんに見せる", t: "場所カードの🆘を押すと、韓国語の名前と住所を大きな文字で表示します。" },
      ],
    },
    {
      icon: "🍽️",
      title: "韓国の番号なしで予約",
      items: [{ b: "CATCH TABLE Global", t: "Google・Appleアカウントで登録し、海外カードでレストラン予約・順番待ち（英・日・中）。" }],
    },
    {
      icon: "🗺️",
      title: "道を探す",
      items: [{ b: "NAVERマップ・カカオマップ", t: "英語名より韓国語名で検索すると見つかります。場所カードの🆘で韓国語名をコピーできます。" }],
    },
  ],
};
