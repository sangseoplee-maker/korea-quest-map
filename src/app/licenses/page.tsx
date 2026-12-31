import type { Metadata } from "next";
import LegalDoc, { type Sec } from "@/components/legal/LegalDoc";

export const metadata: Metadata = { title: "자료 출처와 오픈소스 · Sources and Licenses", description: "마이투어맵이 쓰는 지도 자료, 공공데이터, 글꼴, 오픈소스의 출처와 이용 조건" };

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";
const A = ({ to, children }: { to: string; children: React.ReactNode }) => (
  <a href={to} target="_blank" rel="noopener">
    {children}
  </a>
);
const ODBL = "https://opendatacommons.org/licenses/odbl/1-0/";
const OSM = "https://www.openstreetmap.org/copyright";
const SA = "https://creativecommons.org/licenses/by-sa/4.0/";

const ko: Sec[] = [
  {
    h: "지도 자료",
    body: (
      <ul>
        <li>
          길, 건물, 물, 녹지, 가게 위치: © <A to={OSM}>OpenStreetMap</A> 기여자, <A to={ODBL}>ODbL 1.0</A>. 이 자료로 만든 지도 데이터도 같은 조건으로 누구나 쓸 수 있어요. 앱 주소 아래 <code>/areas/</code>, <code>/signs/</code>, <code>/trails.json</code> 등에 있어요.
        </li>
        <li>땅의 높낮이: Mapzen · AWS Terrain Tiles (SRTM 등)</li>
        <li>건물 높이: 국토교통부 건축물대장</li>
      </ul>
    ),
  },
  {
    h: "관광, 행사, 가게, 날씨 정보",
    body: (
      <ul>
        <li>관광지, 음식점, 사진: 한국관광공사 TourAPI</li>
        <li>행사와 실시간 도시 정보: 서울특별시, 문화포털</li>
        <li>날씨와 공기: 기상청, 한국환경공단 에어코리아</li>
        <li>가게 정보: 소상공인시장진흥공단 상가(상권)정보</li>
        <li>
          외국인 여행자 시각의 소개글: 영어 <A to="https://en.wikivoyage.org/">위키보야주</A> 기여자, <A to={SA}>CC BY-SA 4.0</A> (장소마다 원문 링크가 있어요)
        </li>
        <li>자유 이용 사진: 위키미디어 공용. 만든 사람과 조건은 관광정보 탭 맨 아래에 있어요.</li>
      </ul>
    ),
  },
  {
    h: "글꼴과 3D 바탕 자료",
    body: (
      <ul>
        <li>
          Pretendard © 2021 Kil Hyung-jin, <a href={`${BASE}/fonts/pretendard/LICENSE.txt`}>SIL Open Font License 1.1</a>
        </li>
        <li>
          간판 글꼴 27종, <a href={`${BASE}/street/fonts/OFL.txt`}>SIL Open Font License 1.1</a>
        </li>
        <li>지도 나무: Kenney Nature Kit (CC0) · 사람의 바탕 모양: MakeHuman (CC0)</li>
      </ul>
    ),
  },
  {
    h: "오픈소스 프로그램",
    body: (
      <p>
        three.js, React, Next.js, Leaflet, Supabase, Capacitor 등을 씁니다. <a href={`${BASE}/oss-licenses.txt`}>저작권과 라이선스 전체 글</a>
      </p>
    ),
  },
  {
    h: "상표와 그 밖의 권리",
    body: <p>거리와 지도에 보이는 가게 이름과 상표는 각 회사의 것이며, 제휴나 보증을 뜻하지 않습니다. 위에 적은 것을 뺀 프로그램, 화면 디자인, 직접 만든 3D 모형과 그림, 글, 로고의 권리는 마이투어맵 운영자에게 있습니다.</p>,
  },
];

const en: Sec[] = [
  {
    h: "Map data",
    body: (
      <ul>
        <li>
          Roads, buildings, water, green areas and shop locations: © <A to={OSM}>OpenStreetMap</A> contributors, <A to={ODBL}>ODbL 1.0</A>. The map data we derive from it is available under the same license: see <code>/areas/</code>, <code>/signs/</code>, <code>/trails.json</code> and others at the app address.
        </li>
        <li>Terrain: Mapzen · AWS Terrain Tiles (SRTM etc.)</li>
        <li>Building heights: Building ledger, Ministry of Land, Infrastructure and Transport (Korea)</li>
      </ul>
    ),
  },
  {
    h: "Travel, event, shop and weather information",
    body: (
      <ul>
        <li>Places, food and photos: Korea Tourism Organization TourAPI</li>
        <li>Events and live city data: Seoul Metropolitan Government, Culture Portal</li>
        <li>Weather and air: Korea Meteorological Administration, AirKorea</li>
        <li>Shops: Small Enterprise and Market Service</li>
        <li>
          Traveler descriptions: English <A to="https://en.wikivoyage.org/">Wikivoyage</A> contributors, <A to={SA}>CC BY-SA 4.0</A>
        </li>
        <li>Freely licensed photos: Wikimedia Commons, credited at the bottom of the Travel info tab</li>
      </ul>
    ),
  },
  {
    h: "Fonts, base models and software",
    body: (
      <ul>
        <li>
          Pretendard © 2021 Kil Hyung-jin (<a href={`${BASE}/fonts/pretendard/LICENSE.txt`}>SIL OFL 1.1</a>) and 27 sign fonts (<a href={`${BASE}/street/fonts/OFL.txt`}>SIL OFL 1.1</a>)
        </li>
        <li>Map trees: Kenney Nature Kit (CC0) · Human base shape: MakeHuman (CC0)</li>
        <li>
          Open-source software: <a href={`${BASE}/oss-licenses.txt`}>full copyright and license notices</a>
        </li>
      </ul>
    ),
  },
  {
    h: "Trademarks and other rights",
    body: <p>Shop names and trademarks shown on the streets and the map belong to their owners and do not imply any partnership or endorsement. Everything not listed above, including the software, screen design, original 3D models, artwork, text and logo, belongs to the operator of Live Tourist Map.</p>,
  },
];

export default function LicensesPage() {
  return <LegalDoc title="자료 출처와 오픈소스" en="Sources and Licenses" ko={ko} enSecs={en} other={{ href: "/terms/", label: "이용약관 · Terms" }} />;
}
