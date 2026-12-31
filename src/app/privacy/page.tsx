import type { Metadata } from "next";
import LegalDoc, { type Sec } from "@/components/legal/LegalDoc";
import { legalReady, OPERATOR } from "@/lib/operator";

export const metadata: Metadata = { title: "개인정보처리방침 · Privacy Policy", description: `마이투어맵 개인정보처리방침${legalReady() ? "" : " (초안)"}` };

// 운영자 이름·이메일·시행일은 lib/operator.ts 한 곳에서 채움. 비어 있으면 [대괄호]로 보임
const OP = OPERATOR.name || "[운영자 이름 또는 상호]";
const DATE = OPERATOR.from || "[2027년 1월 ○일]";
const MAIL = OPERATOR.email || "[문의용 이메일]";

const ko: Sec[] = [
  {
    h: "1. 이 방침에 대해",
    body: (
      <p>
        {OP}(이하 &lsquo;운영자&rsquo;)는 마이투어맵(Live Tourist Map, 이하 &lsquo;앱&rsquo;)을 쓰는 분의 개인정보를 「개인정보 보호법」 등 관련 법령에 따라 처리합니다. 이 방침은 앱이 어떤 정보를 왜 받고, 얼마나 보관하며, 이용자가 어떻게 지우거나 고칠 수 있는지 알려 드립니다.
      </p>
    ),
  },
  {
    h: "2. 받는 정보와 쓰는 목적",
    body: (
      <ul>
        <li>
          <b>계정(가입한 경우만):</b> 아이디, 비밀번호(암호화되어 저장), 닉네임. 로그인과 기록 동기화에 씁니다. 가입하지 않아도 지도와 관광정보는 쓸 수 있어요.
        </li>
        <li>
          <b>선택 정보:</b> 국가, 관심사, 거주자·여행자 구분, 여행 취향(여행 스타일, 한 줄 소개), 아바타, 복구 이메일. 맞춤 추천, 아바타 표시, 비밀번호 찾기에 씁니다.
        </li>
        <li>
          <b>정보 기여자·로컬 가이드(신청한 경우만):</b> 내 동네·잘 아는 지역(5곳까지), 그 동네와의 인연을 적은 소개, 올린 동네 정보. 자격 확인과 글 보여 주기에 씁니다. 글에는 닉네임·국가·가이드 배지가 함께 보이고, 고른 지역 목록과 소개는 운영자만 봅니다.
        </li>
        <li>
          <b>이용 중 생기는 정보:</b> 스탬프 기록(장소·시각), 먹어 본 음식, 장소 좋아요, 게시글·댓글·메시지·모임 참여, 신고·차단 내역, 실시간 제보(내용, 자리, 기기에서 만든 임의 번호), 주운 쿠폰. 기능 제공과 다른 기기 동기화, 커뮤니티 운영과 신고 처리에 씁니다.
        </li>
        <li>
          <b>위치:</b> 위치 사용을 켜면 내 위치를 지도에 보여 주고 가까운 명소 스탬프를 안내하는 데 씁니다. 이때 거리는 기기 안에서 비교하고 위치를 서버로 보내지 않습니다. 실시간 제보를 올리거나 확인할 때, 쿠폰을 주울 때는 그 순간의 위치를 서버로 보냅니다. 제보는 약 20m 단위로 바꾼 자리를 저장해 지도에 보여 주고, 제보 확인과 쿠폰은 거리만 확인하고 위치를 저장하지 않습니다. &lsquo;주변 여행자&rsquo; 공유를 직접 켠 경우에는 약 500m 단위로 뭉갠 위치와 닉네임·아바타가 서버에 올라가 근처 이용자에게 보이고, 1시간 안에 지워집니다.
        </li>
        <li>
          <b>알림(켠 경우만):</b> 웹 푸시 구독 정보, 알림 설정, 광고 알림 동의 시각. 광고 알림에 동의하면 근처 가게 쿠폰을 보내기 위해 약 500m 단위 동네 칸을 받습니다.
        </li>
        <li>
          <b>가게 등록(사장님 페이지를 쓰는 경우만):</b> 가게 이름·주소·위치·연락처와 쿠폰 내용.
        </li>
        <li>
          <b>자동으로 남는 정보:</b> 서비스 서버에 접속 기록(IP 주소, 접속 시각 등)이 보안과 오류 확인을 위해 일정 기간 남을 수 있습니다. 가입과 비밀번호 찾기를 시도하면 되풀이해서 시도하는 것을 막기 위해 IP 주소와 시각을 남깁니다.
        </li>
      </ul>
    ),
  },
  {
    h: "3. 보관 기간과 파기",
    body: (
      <ul>
        <li>계정 정보와 이용 기록은 탈퇴할 때까지 보관하고, 탈퇴하면 바로 지웁니다. 앱의 내 정보 화면에서 직접 탈퇴할 수 있어요.</li>
        <li>주변 여행자 위치는 1시간, 쿠폰 알림용 동네 칸은 하루가 지나면 지웁니다. 비밀번호 찾기 인증 코드는 15분 동안만 쓸 수 있고 하루 뒤 지웁니다.</li>
        <li>실시간 제보는 끝난 뒤 30일, 가입·비밀번호 찾기 시도 기록(IP 주소)은 30일, 운영자가 돌려보낸 동네 정보는 90일 뒤 지웁니다.</li>
        <li>주운 쿠폰 기록은 쿠폰 기간이 끝나고 1년, 쓰지 않는 알림 구독은 1년, 운영 기록은 2년 뒤 지웁니다.</li>
        <li>법령에 따라 보관해야 하는 정보가 생기면 그 기간 동안만 따로 보관합니다. [유료 판매·결제가 생기면 전자상거래법 보관 기간 추가]</li>
        <li>전자 파일은 복구할 수 없는 방법으로 지웁니다.</li>
      </ul>
    ),
  },
  {
    h: "4. 다른 사람에게 주는 경우",
    body: (
      <p>
        운영자는 개인정보를 다른 회사나 사람에게 팔거나 넘기지 않습니다. 이용자가 직접 올린 게시글·댓글·동네 정보, 닉네임·국가·아바타, 그리고 &lsquo;주변 여행자&rsquo; 공유를 켠 경우의 대략적인 위치는 다른 이용자에게 보입니다. 법령에 따른 수사기관 요청 등 법이 정한 경우는 예외입니다.
      </p>
    ),
  },
  {
    h: "5. 처리를 맡기는 곳과 국외 이전",
    body: (
      <>
        <p>앱 운영을 위해 아래 서비스에 정보 처리를 맡깁니다.</p>
        <ul>
          <li>Supabase Inc. (미국 회사): 계정·기록·커뮤니티 데이터 저장. 데이터는 대한민국 서울 리전(ap-northeast-2) 서버에 저장됩니다.</li>
          <li>Resend (미국): 복구 이메일·인증 코드 메일 발송. 국외 이전 항목은 복구 이메일 주소와 인증 코드이고, 메일을 보낼 때마다 네트워크로 미국에 전송되며, 발송 기록은 Resend의 보관 기간 동안 남습니다. [Resend 보관 기간 확인 필요]</li>
          <li>GitHub Pages (GitHub Inc., 미국), Cloudflare (Cloudflare, Inc., 미국): 웹 화면 전송. 화면을 보내는 데 필요한 IP 주소와 접속 기록이 전달됩니다.</li>
          <li>Google 지도(Google LLC, 미국), 카카오맵((주)카카오): 평점과 장소 검색을 화면에 바로 불러올 때 IP 주소와 찾는 장소가 전달됩니다.</li>
          <li>브라우저·운영체제의 푸시 서비스(Google, Apple, Mozilla 등): 알림 전달</li>
        </ul>
        <p>지도 길찾기, 외부 지도, 예약·후기 링크를 누르면 해당 서비스(카카오맵, 구글 지도 등)로 이동하며, 그곳의 방침이 적용됩니다.</p>
      </>
    ),
  },
  {
    h: "6. 기기에 저장하는 정보",
    body: <p>앱은 쿠키 대신 브라우저 저장소(localStorage)에 언어, 설정, 스탬프 진행, 로그인 상태 등을 저장합니다. 브라우저나 앱 데이터를 지우면 사라집니다.</p>,
  },
  {
    h: "7. 이용자의 권리",
    body: <p>언제든 내 정보를 보고, 고치고, 지우고, 처리를 멈춰 달라고 요청할 수 있습니다. 대부분은 앱의 내 정보 화면에서 바로 할 수 있고, 그 밖의 요청은 아래 연락처로 보내 주세요. 위치 사용과 주변 여행자 공유, 알림은 설정에서 언제든 끌 수 있습니다.</p>,
  },
  {
    h: "8. 만 14세 미만",
    body: <p>만 14세 미만은 가입할 수 없습니다. 만 14세 미만인 것을 알게 되면 계정과 정보를 바로 지웁니다. 가입하지 않아도 지도와 관광정보는 볼 수 있습니다.</p>,
  },
  {
    h: "9. 안전 조치",
    body: <p>비밀번호는 암호화해 저장하고, 모든 통신은 HTTPS로 암호화합니다. 데이터베이스에는 접근 권한 규칙을 두어 다른 사람이 내 계정 정보를 바꿀 수 없게 합니다.</p>,
  },
  {
    h: "10. 개인정보·위치정보 보호책임자",
    body: (
      <ul>
        <li>책임자: {OPERATOR.officer || OPERATOR.name || "[이름]"}</li>
        <li>연락처: {MAIL}</li>
        {OPERATOR.lbs && <li>위치기반서비스사업 신고: {OPERATOR.lbs}</li>}
      </ul>
    ),
  },
  {
    h: "11. 바뀌는 경우",
    body: <p>이 방침이 바뀌면 시행 7일 전부터 앱 안에서 알립니다. 이용자에게 불리한 중요한 변경은 30일 전에 알립니다.</p>,
  },
];

const en: Sec[] = [
  { h: "What we collect", body: <p>If you sign up: user ID, password (stored encrypted) and nickname. Optional: country, interests, local/visitor status, travel preferences (travel style, one-line intro), avatar and a recovery email. If you apply as a contributor or local guide: the areas you know (up to 5), your short intro (seen only by the operator) and the local tips you post, which are shown with your nickname, country and guide badge. While you use the app: stamps, foods tried, likes, posts, comments, messages, group joins, reports and blocks. Server access logs (such as IP address) may be kept for a limited time for security.</p> },
  { h: "Location", body: <p>Showing you on the map and suggesting nearby stamps is done on your device. When you post or confirm a live report or pick up a coupon, your location at that moment is sent to our server: a report is stored and shown on the map to about 20 m, and for the rest we only check the distance and do not store it. If you turn on &ldquo;nearby travelers&rdquo;, a location rounded to about 500 m is sent with your nickname and avatar and deleted within 1 hour. If you allow ad notifications, a neighbourhood cell of about 500 m is used to send nearby coupons.</p> },
  { h: "How long we keep it", body: <p>Until you delete your account, which you can do yourself in the app. Nearby-traveler locations are deleted within 1 hour, recovery codes work for 15 minutes and are deleted after a day, live reports 30 days after they end, sign-up and recovery attempt records (IP address) after 30 days, and local tips returned by the operator after 90 days.</p> },
  { h: "Sharing and processors", body: <p>We do not sell or give your data to others. Posts, your nickname and avatar, and your rough location if you share it are visible to other users. We use Supabase (data storage, kept on servers in Seoul, Korea), Resend (recovery emails, USA), GitHub Pages and Cloudflare (hosting, USA), Google Maps and Kakao Map (ratings and place search shown in the app) and browser push services (notifications).</p> },
  { h: "Your rights and contact", body: <p>You can view, correct or delete your data in the app at any time, and turn off location, sharing and notifications in Settings. Contact: {OPERATOR.email || "[contact email]"}. You must be 14 or older to sign up.</p> },
];

export default function PrivacyPage() {
  return <LegalDoc title="개인정보처리방침" en="Privacy Policy" date={DATE} ko={ko} enSecs={en} other={{ href: "/terms/", label: "이용약관 · Terms" }} />;
}
