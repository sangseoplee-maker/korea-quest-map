import type { Metadata } from "next";
import Link from "next/link";
import LegalDoc, { type Sec } from "@/components/legal/LegalDoc";

export const metadata: Metadata = { title: "이용약관 · Terms of Use", description: "마이투어맵 이용약관 (초안)" };

// 초안: [대괄호] 안은 출시 전에 운영자가 채워야 하는 곳
const OP = "[운영자 이름 또는 상호]";
const DATE = "[2027년 1월 ○일]";

const ko: Sec[] = [
  { h: "제1조 목적", body: <p>이 약관은 {OP}(이하 &lsquo;운영자&rsquo;)가 제공하는 마이투어맵(Live Tourist Map, 이하 &lsquo;앱&rsquo;)을 이용하는 데 필요한 운영자와 이용자의 권리·의무를 정합니다.</p> },
  { h: "제2조 약관의 효력과 변경", body: <p>이 약관은 앱 안에 게시해 효력이 생깁니다. 운영자는 관련 법령을 어기지 않는 범위에서 약관을 바꿀 수 있으며, 바꿀 때는 시행 7일 전(이용자에게 불리한 경우 30일 전)부터 앱 안에 알립니다. 바뀐 약관에 동의하지 않으면 이용을 멈추고 탈퇴할 수 있습니다.</p> },
  { h: "제3조 서비스 내용", body: <p>앱은 서울·부산 등의 관광 지도, 장소·행사·날씨 정보, 스탬프 모으기, 이용자 커뮤니티, 가게 쿠폰 알림 등을 무료로 제공합니다. 운영자는 서비스 내용을 바꾸거나 일부를 멈출 수 있으며, 중요한 변경은 미리 알립니다.</p> },
  { h: "제4조 회원 가입과 계정", body: <p>가입하지 않아도 지도와 관광정보를 쓸 수 있습니다. 가입은 아이디와 비밀번호로 하며, 이용자는 자기 계정을 직접 관리해야 합니다. 다른 사람의 정보를 쓰거나 계정을 넘겨서는 안 됩니다. [만 14세 미만 가입 정책 확정 필요]</p> },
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
  {
    h: "제8조 앱 자료의 권리",
    body: (
      <>
        <p>앱의 프로그램, 화면 디자인, 직접 만든 3D 모형과 그림, 직접 쓴 글, 이름과 로고의 권리는 운영자에게 있습니다. 운영자의 허락 없이 다음과 같이 할 수 없습니다.</p>
        <ul>
          <li>앱이나 그 일부를 복제하거나 고쳐서 다른 서비스로 내놓는 일</li>
          <li>3D 모형, 그림, 글을 따로 꺼내 쓰거나 나누어 주는 일</li>
          <li>프로그램 등 자동화된 방법으로 자료를 대량으로 모으거나, 인공지능 학습 자료나 비슷한 서비스를 만드는 재료로 쓰는 일</li>
          <li>앱 화면을 다른 사이트 안에 끼워 넣거나, 운영자의 서비스로 오해하게 하는 일</li>
        </ul>
        <p>여행 기록이나 후기에 앱 화면을 찍어 올리는 것은 괜찮습니다. OpenStreetMap에서 온 지도 자료, 공공데이터, 위키보야주 글, 자유 이용 사진, 글꼴, 오픈소스 프로그램은 각각의 이용 조건을 따르며, 이 조항은 그 조건이 허락하는 이용을 막지 않습니다. 목록은 <Link href="/licenses/">자료 출처와 오픈소스</Link>에 있습니다.</p>
      </>
    ),
  },
  { h: "제9조 위치 기반 기능", body: <p>위치 사용과 &lsquo;주변 여행자&rsquo; 공유는 이용자가 직접 켤 때만 작동하고, 설정에서 언제든 끌 수 있습니다. 위치정보 처리는 개인정보처리방침을 따릅니다. [위치기반서비스 이용약관 별도 작성·신고 여부 확인 필요]</p> },
  { h: "제10조 쿠폰", body: <p>쿠폰은 각 가게가 정하고 제공합니다. 쿠폰의 내용, 사용 조건, 상품·서비스에 대한 책임은 해당 가게에 있으며, 운영자는 쿠폰을 소개하는 역할만 합니다.</p> },
  { h: "제11조 탈퇴와 이용 제한", body: <p>이용자는 앱의 내 정보 화면에서 언제든 탈퇴할 수 있습니다. 탈퇴하면 계정과 기록은 바로 지워지고 되살릴 수 없습니다. 이용자가 이 약관을 크게 어기면 운영자는 이용을 제한하거나 계정을 해지할 수 있습니다.</p> },
  { h: "제12조 책임의 한계", body: <p>운영자는 천재지변, 통신 장애 등 운영자가 막을 수 없는 사유로 생긴 손해, 이용자의 잘못으로 생긴 손해, 이용자끼리 또는 이용자와 가게 사이에 생긴 다툼에 대해서는 고의나 중대한 과실이 없는 한 책임지지 않습니다. 다만 법이 정한 책임은 그대로 집니다.</p> },
  { h: "제13조 분쟁 해결", body: <p>이 약관은 대한민국 법을 따르며, 분쟁이 생기면 「민사소송법」에 따른 관할 법원에서 해결합니다.</p> },
  { h: "문의", body: <p>{OP} · [문의용 이메일] · [사업자등록번호, 주소 등 표시 사항 확인 필요]</p> },
];

const en: Sec[] = [
  { h: "The service", body: <p>The app offers a free tourist map of Seoul, Busan and other areas, place, event and weather information, stamp collecting, a user community and coupon alerts from shops. You can use the map without an account.</p> },
  { h: "Information accuracy", body: <p>Place, opening-hour, event and crowd information comes from public data and open map sources and may differ from reality. Please check with the venue before you go.</p> },
  { h: "Your conduct", body: <p>Do not post abusive, illegal or spam content, share others&rsquo; personal data or location without consent, disrupt the service, or fake your location to collect stamps. Local tips must be your own knowledge and may be checked before they appear; &ldquo;contributor&rdquo; and &ldquo;local guide&rdquo; are badges in this app, not a license to guide tourists for pay. We may hide reported posts and restrict accounts that break these rules.</p> },
  { h: "Rights in the app", body: <p>The software, screen design, original 3D models and artwork, original text, name and logo belong to the operator. Without permission you may not copy or adapt the app into another service, extract or redistribute its models, artwork or text, collect its content in bulk by automated means or use it as AI training data or as material for a similar service, or embed the app in another site. Sharing screenshots of your trip is fine. OpenStreetMap-based map data, public data, Wikivoyage text, freely licensed photos, fonts and open-source software stay under their own licenses, and nothing here limits what those licenses allow. See <Link href="/licenses/">Sources and licenses</Link>.</p> },
  { h: "Coupons and liability", body: <p>Coupons are offered and honoured by each shop. We are not liable for disputes between users or with shops, or for losses beyond our control, except as required by law.</p> },
  { h: "Account deletion and law", body: <p>You can delete your account at any time in the app. These terms are governed by the laws of the Republic of Korea. Contact: [contact email].</p> },
];

export default function TermsPage() {
  return <LegalDoc title="이용약관" en="Terms of Use" date={DATE} ko={ko} enSecs={en} other={{ href: "/privacy/", label: "개인정보처리방침 · Privacy" }} />;
}
