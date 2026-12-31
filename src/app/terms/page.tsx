import type { Metadata } from "next";
import LegalDoc, { type Sec } from "@/components/legal/LegalDoc";
import { legalReady, OPERATOR } from "@/lib/operator";

export const metadata: Metadata = { title: "이용약관 · Terms of Use", description: `마이투어맵 이용약관${legalReady() ? "" : " (초안)"}` };

// 운영자 이름·이메일·시행일은 lib/operator.ts 한 곳에서 채움. 비어 있으면 [대괄호]로 보임
const OP = OPERATOR.name || "[운영자 이름 또는 상호]";
const DATE = OPERATOR.from || "[2027년 1월 ○일]";
const MAIL = OPERATOR.email || "[문의용 이메일]";

const ko: Sec[] = [
  { h: "제1조 목적", body: <p>이 약관은 {OP}(이하 &lsquo;운영자&rsquo;)가 제공하는 마이투어맵(Live Tourist Map, 이하 &lsquo;앱&rsquo;)을 이용하는 데 필요한 운영자와 이용자의 권리·의무를 정합니다.</p> },
  { h: "제2조 약관의 효력과 변경", body: <p>이 약관은 앱 안에 게시해 효력이 생깁니다. 운영자는 관련 법령을 어기지 않는 범위에서 약관을 바꿀 수 있으며, 바꿀 때는 시행 7일 전(이용자에게 불리한 경우 30일 전)부터 앱 안에 알립니다. 바뀐 약관에 동의하지 않으면 이용을 멈추고 탈퇴할 수 있습니다.</p> },
  { h: "제3조 서비스 내용", body: <p>앱은 서울·부산 등의 관광 지도, 장소·행사·날씨 정보, 스탬프 모으기, 이용자 커뮤니티, 가게 쿠폰 알림 등을 무료로 제공합니다. 운영자는 서비스 내용을 바꾸거나 일부를 멈출 수 있으며, 중요한 변경은 미리 알립니다.</p> },
  { h: "제4조 회원 가입과 계정", body: <p>가입하지 않아도 지도와 관광정보를 쓸 수 있습니다. 가입은 아이디와 비밀번호로 하며, 이용자는 자기 계정을 직접 관리해야 합니다. 다른 사람의 정보를 쓰거나 계정을 넘겨서는 안 됩니다. 만 14세 미만은 가입할 수 없습니다.</p> },
  { h: "제5조 정보의 정확성", body: <p>장소·영업시간·행사·혼잡도 정보는 공공데이터와 공개 지도 자료 등을 바탕으로 하며 실제와 다를 수 있습니다. 방문 전에 해당 기관이나 가게에 확인해 주세요. 지도 자료 출처는 앱 안에 표시합니다.</p> },
  {
    h: "제6조 이용자가 지켜야 할 것",
    body: (
      <ul>
        <li>남을 비방하거나 괴롭히는 글, 음란물, 불법 정보, 광고·스팸을 올리지 않습니다.</li>
        <li>다른 사람의 개인정보나 위치를 동의 없이 올리지 않습니다.</li>
        <li>앱이나 서버를 방해하거나, 허락 없이 자료를 대량으로 가져가지 않습니다.</li>
        <li>스탬프는 실제로 그 장소에 가서 찍어야 하며, 위치를 속여 찍지 않습니다.</li>
      </ul>
    ),
  },
  { h: "제7조 게시물", body: <p>이용자가 올린 글의 권리는 이용자에게 있습니다. 운영자는 앱 안에서 보여 주는 데 필요한 범위에서만 씁니다. 제6조를 어기거나 신고된 게시물은 운영자가 가리거나 지울 수 있고, 반복되면 이용을 제한할 수 있습니다. 동네 정보는 직접 아는 내용만 올릴 수 있고, 운영자가 확인한 뒤 싣거나 돌려보낼 수 있습니다. &lsquo;정보 기여자&rsquo;와 &lsquo;로컬 가이드&rsquo;는 이 앱 안의 표시일 뿐, 돈을 받고 관광객을 안내할 수 있는 자격(관광통역안내사 등)을 뜻하지 않습니다.</p> },
  { h: "제8조 위치기반서비스", body: (
      <>
        <p>이 조는 「위치정보의 보호 및 이용 등에 관한 법률」에 따른 위치기반서비스 이용 조건입니다. 제공자는 {OP}이고 연락처는 {MAIL}입니다.</p>
        <ul>
          <li>서비스 내용: 내 위치를 지도에 보여 주기, 가까운 명소 스탬프와 알림, 실시간 제보, 쿠폰 줍기, &lsquo;주변 여행자&rsquo;에게 대략적인 위치 보이기.</li>
          <li>위치 사용과 &lsquo;주변 여행자&rsquo; 공유는 이용자가 직접 켤 때만 작동하고, 이용자는 설정에서 언제든 동의를 거두거나 일부만 쓸 수 있습니다.</li>
          <li>지도 표시와 스탬프는 기기 안에서 처리합니다. 실시간 제보를 올리거나 확인할 때, 쿠폰을 주울 때는 그 순간의 위치를 서버로 보내 확인합니다.</li>
          <li>보관: 제보 자리(약 20m 단위)는 제보가 끝난 뒤 30일, &lsquo;주변 여행자&rsquo; 위치(약 500m 단위)는 1시간이 지나면 지웁니다. 그 밖의 위치는 확인한 뒤 저장하지 않습니다.</li>
          <li>이용자는 자기 위치정보의 이용 내역을 알려 달라거나 틀린 것을 고쳐 달라고 요구할 수 있습니다.</li>
          <li>운영자는 이용자가 직접 켠 공유 말고는 개인 위치정보를 다른 사람에게 주지 않습니다.</li>
        </ul>
      </>
    ) },
  { h: "제9조 쿠폰", body: <p>쿠폰은 각 가게가 정하고 제공합니다. 쿠폰의 내용, 사용 조건, 상품·서비스에 대한 책임은 해당 가게에 있으며, 운영자는 쿠폰을 소개하는 역할만 합니다.</p> },
  { h: "제10조 탈퇴와 이용 제한", body: <p>이용자는 앱의 내 정보 화면에서 언제든 탈퇴할 수 있습니다. 탈퇴하면 계정과 기록은 바로 지워지고 되살릴 수 없습니다. 이용자가 이 약관을 크게 어기면 운영자는 이용을 제한하거나 계정을 해지할 수 있습니다.</p> },
  { h: "제11조 책임의 한계", body: <p>운영자는 천재지변, 통신 장애 등 운영자가 막을 수 없는 사유로 생긴 손해, 이용자의 잘못으로 생긴 손해, 이용자끼리 또는 이용자와 가게 사이에 생긴 다툼에 대해서는 고의나 중대한 과실이 없는 한 책임지지 않습니다. 다만 법이 정한 책임은 그대로 집니다.</p> },
  { h: "제12조 분쟁 해결", body: <p>이 약관은 대한민국 법을 따르며, 분쟁이 생기면 「민사소송법」에 따른 관할 법원에서 해결합니다.</p> },
  { h: "문의", body: <p>{[OP, MAIL, OPERATOR.biz].filter(Boolean).join(" · ")}</p> },
];

const en: Sec[] = [
  { h: "The service", body: <p>The app offers a free tourist map of Seoul, Busan and other areas, place, event and weather information, stamp collecting, a user community and coupon alerts from shops. You can use the map without an account.</p> },
  { h: "Information accuracy", body: <p>Place, opening-hour, event and crowd information comes from public data and open map sources and may differ from reality. Please check with the venue before you go.</p> },
  { h: "Your conduct", body: <p>Do not post abusive, illegal or spam content, share others&rsquo; personal data or location without consent, disrupt the service, or fake your location to collect stamps. Local tips must be your own knowledge and may be checked before they appear; &ldquo;contributor&rdquo; and &ldquo;local guide&rdquo; are badges in this app, not a license to guide tourists for pay. We may hide reported posts and restrict accounts that break these rules.</p> },
  { h: "Coupons and liability", body: <p>Coupons are offered and honoured by each shop. We are not liable for disputes between users or with shops, or for losses beyond our control, except as required by law.</p> },
  { h: "Account deletion and law", body: <p>You can delete your account at any time in the app. These terms are governed by the laws of the Republic of Korea. You must be 14 or older to create an account. Contact: {OPERATOR.email || "[contact email]"}.</p> },
];

export default function TermsPage() {
  return <LegalDoc title="이용약관" en="Terms of Use" date={DATE} ko={ko} enSecs={en} other={{ href: "/privacy/", label: "개인정보처리방침 · Privacy" }} />;
}
