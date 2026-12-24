/** 간판: 지어낸 가게 이름을 기기 글꼴로 한 장에 그려 두고(실제 상표 아님) 상자 간판마다 한 칸씩 씀 */
import * as THREE from "three";
import { hash } from "./field";
import { streetMaterial } from "./lit";
import type { ShopSpot } from "./facade";

const CITY = ["온기커피", "달보드레 카페", "모퉁이 빵집", "소담만두", "하루국수", "솔내음 한식", "누리편의점", "별마루 서점", "푸른약국", "늘봄안경", "구름분식", "바른치과", "도담 문구", "참숯골", "이음 미용실", "느린우체통", "담소 식당", "새벽꽃집", "두레 부동산", "해오름 세탁", "바삭 돈까스", "다락방 책방", "옥상달빛", "정다운 순대국", "맑은 한의원", "오롯이 커피", "길모퉁이 피자", "우리동네 과일"];
const CRAFT = ["달빛찻집", "한지공방 결", "여백 갤러리", "꽃담 도자기", "청자랑", "바람개비 공예", "다온 한복", "붓과 먹", "소반 전통찻집", "나비 매듭", "고운 부채", "옹기종기", "모시와 삼베", "은은 공방", "해달 화랑", "마당국시", "오래된 서랍", "사랑채 다과", "풍경소리", "가온 필방"];
const EN = ["COFFEE & TEA", "BAKERY", "SINCE 1987", "HANDMADE", "KOREAN FOOD", "GALLERY", "OPEN", "CRAFT SHOP", "BOOKS", "TEA HOUSE"];
const EN2 = ["SINCE 1987", "HANDMADE", "OPEN", "CRAFT SHOP", "INSADONG", "SEOUL"];
// [바탕, 글자]
const PAL: [string, string][] = [["#1d2124", "#f4f0e6"], ["#f3efe4", "#2a2522"], ["#7a2b22", "#f7ecd6"], ["#1f3f34", "#f0e6c8"], ["#22395a", "#ffffff"], ["#d9a52b", "#241c12"], ["#ffffff", "#c22f24"], ["#3a3430", "#e8c98a"], ["#e9e4d8", "#1f5a46"], ["#b7452c", "#ffffff"]];
const CPAL: [string, string][] = [["#4a3324", "#f3e7cc"], ["#efe6d2", "#33261c"], ["#2a241f", "#e9d7a8"], ["#5c4030", "#fbf2dd"], ["#e6dcc6", "#6b2a20"], ["#39453c", "#efe5cb"]];
const FONT = '"Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", system-ui, sans-serif';
const SERIF = '"Apple Myungjo", "Noto Serif KR", "Nanum Myeongjo", Batang, "Apple SD Gothic Neo", serif';

/**
 * 동네마다 다른 가게 이름 (모두 지어낸 이름). 지역 이름 → 묶음, 묶음에서 섞어 뽑음.
 */
const POOL: Record<string, string[]> = {
  young: ["네컷사진 찰칵", "코인노래방 별", "타로 달빛", "빈티지 서랍", "소품샵 콩콩", "마라탕 홍홍", "탕후루 반짝", "버블티 몽글", "떡볶이 연구소", "수제버거 두툼", "라멘 온", "이자카야 밤결", "포차 달밤", "안경점 또렷", "헤어 살롱 결", "방탈출 열쇠", "보드게임 주사위", "크로플 바삭", "치킨 공방", "곱창 이야기"],
  tour: ["K-뷰티 마루", "화장품 물빛", "면세 기념품", "환전 EXCHANGE", "명품 칼국수", "인삼·홍삼 가게", "김 선물세트", "양말 천국", "캐리어 백화점", "길거리 토스트", "비빔밥 한상", "삼계탕 마당", "숯불갈비 정원", "한류 굿즈", "호텔 다온", "면옥 하늘"],
  market: ["할매 빈대떡", "꼬마김밥 순이네", "만물상회", "은혜 수예", "삼거리 방앗간", "시장 손칼국수", "족발 골목집", "건어물 큰손", "그릇도매 한빛", "이불나라 포근", "청과 싱싱", "정육 한우마을", "반찬 엄마손", "떡집 보름달", "모자 도매", "원단 금실"],
  gangnam: ["편집숍 여백", "피부과 맑음", "성형외과 라인", "쥬얼리 온빛", "플라워 살롱", "브런치 테라스", "와인바 저녁", "오마카세 결", "필라테스 숨", "갤러리 흰벽", "향수 공방", "가죽 공방 손", "디저트 바 설탕", "커피 로스터 재", "네일 살롱 톡", "부티크 하루"],
  brick: ["수제화 구두골", "가죽시장 한일", "공장 커피", "로스터리 굴뚝", "베이커리 밀밭", "팝업 스토어", "철공소 옆 카페", "인쇄소 책방", "디자인 창고", "플랜트 숍 초록", "수제맥주 톱니", "감자탕 큰솥", "편집숍 붉은벽", "목공방 나이테"],
  office: ["직장인 백반", "김치찌개 점심", "국밥 든든", "샐러드 한그릇", "커피 스탠드", "문서복사 빠른", "은행 옆 카페", "제본 바로", "우동 한그릇", "초밥 정오", "회의실 대여", "약국 바른"],
  home: ["우리동네 마트", "세탁소 하얀", "태권도 용기", "피아노 도레미", "미술학원 물감", "수학학원 정답", "철물점 만능", "치킨 온동네", "부동산 우리집", "과일 가게 새벽", "반찬가게 오늘", "소아과 튼튼", "꽈배기 달인", "김밥 한줄", "문방구 삼총사", "이발관 단정"],
  busan: ["갈매기 돼지국밥", "동백 밀면", "파도소리 횟집", "오륙도 조개구이", "해무 커피", "등대 빵집", "씨앗호떡 고소", "어묵 공방 바다", "곰장어 불꽃", "부두 식당", "할매 재첩국", "완당 구름", "냉채족발 골목", "낙곱새 큰불", "영도다리 분식", "물떡 아지매", "부둣가 선술집", "아귀찜 갯마을", "고등어 백반", "사투리 책방"],
  beach: ["서핑스쿨 물결", "튜브·파라솔 대여", "오션뷰 카페 수평선", "조개찜 모래톱", "수상레저 바람", "펜션 바다창", "아이스크림 파도", "선셋 바", "해변 버거", "게스트하우스 돛단배", "회센터 갯바람", "대게 만선"],
  hill: ["골목 점방", "어린 화가 공방", "엽서 가게", "하늘 전망 카페", "계단집 국수", "지붕 위 책방", "사진관 옛날", "물고기 공예", "담벼락 갤러리", "고양이 찻집", "감자전 언덕", "스탬프 가게"],
  china: ["만리장성 반점", "홍등 만두", "향원 짜장", "월병 가게", "용문각 요리", "차이나 식료품", "오향장육 명가", "꽃빵 마당"],
  temple: ["산채비빔밥 솔숲", "산마을 막걸리", "파전 산마루", "등산용품 정상", "두부 요리 맷돌", "사찰음식 연꽃", "도토리묵 다람쥐", "염소불고기 산장", "약초 찻집", "칼국수 계곡"],
  gangwon: ["막국수 동치미", "초당 두부마을", "오징어순대 갯배", "물회 갯마을", "감자옹심이", "장칼국수 큰솥", "황태해장국 덕장", "섭국 바위섬", "명태회냉면", "감자전 할머니", "도루묵 구이", "곰치국 새벽", "닭강정 바삭", "수제맥주 동해", "솔향 커피", "로스터리 해송", "커피콩빵 가게", "건오징어 직판장", "설악 산나물", "동해 횟집"],
  jejueat: ["흑돼지 돌담집", "고기국수 올레", "갈치조림 포구", "보말칼국수", "해녀의 부엌", "전복죽 숨비소리", "돔베고기 오름", "몸국 할망집", "고등어회 바당", "성게국수", "오메기떡 곱닥", "한라봉 주스", "감귤 카페 노랑", "당근케이크 구좌", "우도 땅콩 간식", "빙떡 한입", "옥돔구이 정식", "딱새우 바다향", "해물라면 파도", "귤 체험농장"],
  jejushop: ["소품샵 돌하르방", "감귤모자 가게", "렌터카 바람", "스쿠터 대여", "스노클링 물빛", "서점 오름책방", "사진관 노을", "게스트하우스 돌담", "독채민박 귤꽃", "카페 현무암", "베이커리 바당", "수공예 동백", "향초 공방 숲", "플리마켓 바람", "올레길 쉼터"],
};
const THEME: Record<string, string> = {
  hwajinpo: "gangwon,beach", songjiho: "gangwon,beach", cheonggan: "gangwon,beach", abai: "gangwon,market,gangwon", sokcho: "gangwon,beach,tour", ulsanbawi: "temple,gangwon", seorak: "temple,gangwon", gongryong: "temple", osaek: "temple,gangwon", naksan: "gangwon,beach", hajodae: "beach,gangwon,young", jukdo: "beach,young,gangwon", jumunjin: "gangwon,market", gyeongpo: "gangwon,beach,tour", anmok: "gangwon,beach,young", gangneung: "gangwon,market,home", jeongdongjin: "gangwon,beach",
  "jeju-oldtown": "jejueat,market,jejushop,home", iho: "jejueat,jejushop,beach", aewol: "jejushop,jejueat", hyeopjae: "jejushop,jejueat,beach", sinchang: "jejueat,jejushop", suwolbong: "jejueat,jejushop", jeoji: "jejushop,jejueat", osulloc: "jejushop,jejueat", bangju: "jejushop,jejueat", sanbang: "jejueat,jejushop", songaksan: "jejueat,jejushop", jungmun: "jejueat,jejushop,tour", hallasan: "jejushop", seogwipo: "jejueat,market,jejushop,home", soesokkak: "jejueat,jejushop", namwon: "jejueat,jejushop", pyoseon: "jejueat,jejushop,home", seongeup: "jejueat,jejushop", seopjikoji: "jejushop,jejueat", seongsan: "jejueat,jejushop", udo: "jejueat,jejushop", sehwa: "jejushop,jejueat", woljeong: "jejushop,jejueat,beach", bijarim: "jejushop,jejueat", jeolmul: "jejushop,jejueat", hamdeok: "jejueat,jejushop,beach",
  jongno: "market,tour,office", myeongdong: "tour,tour,market,young", dongdaemun: "market,market,tour,home", hongdae: "young,young,brick,home", seongsu: "brick,brick,young,home", jamsil: "young,home,tour", yeouido: "office,office,home", yongsan: "office,young,home", sac: "gangnam,office,home", olympic: "home,young", inwangsan: "home,hill,market", bukhansan: "temple,home", eunpyeong: "temple,hill,home", banpo: "gangnam,home", ttukseom: "home,young", mangwon: "home,market,brick", coex: "gangnam,office,young", haebangchon: "hill,young,brick", cheongdam: "gangnam,gangnam,young", hannam: "gangnam,brick,young", jamwon: "gangnam,home", gwangnaru: "home", yanghwa: "home,brick", nanji: "home,office", gangseo: "home,office",
  haeundae: "busan,beach,tour", dalmaji: "busan,beach,gangnam", songjeong: "beach,busan", osiria: "busan,beach,tour", gwangalli: "beach,busan,young", centum: "office,busan,gangnam", igidae: "busan,home", seomyeon: "young,busan,tour", busanstation: "china,busan,market", nampo: "busan,market,tour", gamcheon: "hill,busan", songdo: "beach,busan", yeongdo: "hill,busan,beach", taejongdae: "beach,busan", dongnae: "busan,young,home", beomeosa: "temple,busan", dadaepo: "beach,busan,home",
};
/** 지역의 가게 이름 줄 (앞에서부터 씀) */
function namesOf(area: string) {
  const pick_ = (THEME[area] ?? "home,office").split(",").flatMap((k, j) => POOL[k].map((n, i) => ({ n, h: hash(i * 13 + j * 71 + area.length * 7 + area.charCodeAt(0)) + j * 0.12 })));
  const seen = new Set<string>();
  const out = [...pick_.sort((a, b) => a.h - b.h).map((q) => q.n), ...CITY].filter((n) => !seen.has(n) && !!seen.add(n));
  return out;
}

const S = 2048, HW = 512, HH = 96, COLS = 4, ROWS = 14; // 가로 간판 56장
const VW = 96, VH = 512, VY = ROWS * HH; // 세로 간판 21장
let NC = 32; // 앞 32장은 일반, 뒤 24장은 공방 거리 (경복궁 말고는 48장·8장)
let NV = 13; // 세로 간판도 같은 방식 (13·8장, 다른 곳은 17·4장)

export function signAtlas(aniso: number, area = "gyeongbok") {
  const home = area === "gyeongbok";
  NC = home ? 32 : 48;
  NV = home ? 13 : 17;
  const names = home ? CITY : namesOf(area);
  const SUB = home ? EN2 : [...EN2.filter((s) => s !== "INSADONG"), "TEA"];
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const x = c.getContext("2d")!;
  x.fillStyle = "#222";
  x.fillRect(0, 0, S, S);
  x.textBaseline = "middle";
  x.textAlign = "center";
  const board = (X: number, Y: number, w: number, h: number, bg: string, wood: boolean, seed: number) => {
    x.fillStyle = bg;
    x.fillRect(X, Y, w, h);
    if (wood) {
      x.globalAlpha = 0.12;
      for (let i = 0; i < 26; i++) {
        x.fillStyle = hash(seed * 97 + i) < 0.5 ? "#000" : "#fff";
        if (w > h) x.fillRect(X, Y + hash(seed * 31 + i) * h, w, 1 + hash(i + seed) * 2);
        else x.fillRect(X + hash(seed * 31 + i) * w, Y, 1 + hash(i + seed) * 2, h);
      }
      x.globalAlpha = 1;
    }
    const g = x.createLinearGradient(0, Y, 0, Y + h);
    g.addColorStop(0, "rgba(255,255,255,0.10)");
    g.addColorStop(0.5, "rgba(255,255,255,0)");
    g.addColorStop(1, "rgba(0,0,0,0.16)");
    x.fillStyle = g;
    x.fillRect(X, Y, w, h);
  };
  for (let i = 0; i < COLS * ROWS; i++) {
    const craft = i >= NC;
    const [bg, fg] = craft ? CPAL[i % CPAL.length] : PAL[(i * 7) % PAL.length];
    const name = craft ? CRAFT[(i - NC) % CRAFT.length] : names[i % names.length];
    const X = (i % COLS) * HW, Y = Math.floor(i / COLS) * HH;
    board(X, Y, HW, HH, bg, craft, i);
    x.fillStyle = fg;
    const sub = hash(i * 5 + 1) < 0.55;
    let fs = craft ? 60 : 62;
    const font = (n: number) => `${craft ? 700 : 800} ${n}px ${craft ? SERIF : FONT}`;
    x.font = font(fs);
    const max = sub ? 310 : 440;
    while (x.measureText(name).width > max && fs > 28) x.font = font((fs -= 3));
    const tx = X + (sub ? 180 : HW / 2);
    x.fillText(name, tx, Y + HH * 0.53);
    if (sub) {
      x.font = `600 22px ${FONT}`;
      x.globalAlpha = 0.85;
      x.fillText(craft ? SUB[(i * 5) % SUB.length] : EN[(i * 3) % EN.length], X + 415, Y + HH * 0.55, 170);
      x.globalAlpha = 1;
    }
  }
  for (let i = 0; i < 21; i++) {
    const craft = i >= NV;
    const [bg, fg] = craft ? CPAL[i % CPAL.length] : PAL[(i * 3 + 1) % PAL.length];
    const name = (craft ? CRAFT[(i * 3) % CRAFT.length] : names[(i * 5 + 2) % (home ? CITY.length : Math.min(48, names.length))]).replace(/ /g, "").slice(0, 6);
    const X = i * VW;
    board(X, VY, VW, VH, bg, craft, i + 60);
    x.fillStyle = fg;
    const fs = Math.min(70, 440 / name.length);
    x.font = `800 ${fs}px ${craft ? SERIF : FONT}`;
    [...name].forEach((ch, k) => x.fillText(ch, X + VW / 2, VY + VH / 2 + (k - (name.length - 1) / 2) * fs * 1.12));
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

export function signMaterial(atlas: THREE.Texture) {
  return streetMaterial({
    key: "sign",
    uniforms: { tSg: { value: atlas } },
    vertHead: "attribute vec4 iR; attribute vec4 iC; varying vec2 vQ; flat varying vec4 vR; flat varying vec4 vC4; varying vec3 vL;",
    vertEnd: "vQ = uv; vR = iR; vC4 = iC; vL = normal;",
    fragHead: "uniform sampler2D tSg; varying vec2 vQ; flat varying vec4 vR; flat varying vec4 vC4; varying vec3 vL;",
    frag: `
  bool face = vC4.w > 0.5 ? abs(vL.x) > 0.5 : vL.z > 0.5;
  vec3 c = vC4.rgb;
  if (face) c = texture2D(tSg, vec2(mix(vR.x, vR.z, vQ.x), mix(vR.y, vR.w, vQ.y))).rgb;
  float dirt = fbm(vW.xz * 1.3 + vW.y * 2.1);
  diffuseColor.rgb = c * (0.78 + 0.3 * dirt);
  sEmis = face ? c * uNight * 1.15 : vec3(0.0);
  sRough = 0.42; sSpec = 0.045; sAO = 0.9;`,
  });
}

/** 간판·차양을 한 InstancedMesh씩 */
export function buildSigns(shops: ShopSpot[], mat: THREE.Material, awnMat: THREE.Material): THREE.Object3D[] {
  if (!shops.length) return [];
  const N = shops.length;
  const box = new THREE.BoxGeometry(1, 1, 1);
  const mk = (n: number) => {
    const g = box.clone();
    const R = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), C = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4);
    g.setAttribute("iR", R);
    g.setAttribute("iC", C);
    const m = new THREE.InstancedMesh(g, mat, n);
    m.castShadow = m.receiveShadow = true;
    return { m, R, C };
  };
  const a = mk(N * 2);
  const awn = new THREE.InstancedMesh(awningGeo(), awnMat, N);
  awn.castShadow = awn.receiveShadow = true;
  const q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), M = new THREE.Matrix4(), p = new THREE.Vector3(), s = new THREE.Vector3();
  const awC = ["#6d2420", "#24433a", "#2b2c2e", "#8a5a2e", "#33475f", "#cfc6b2"].map((c) => new THREE.Color(c));
  let k = 0, w = 0;
  const lin = (hex: string) => new THREE.Color(hex);
  shops.forEach((o, i) => {
    const h = (j: number) => hash(Math.floor(o.seed * 1e6) + j * 101);
    const ry = Math.atan2(o.nx, o.nz);
    q.setFromAxisAngle(up, ry);
    const ux = o.nz, uz = -o.nx; // 간판 가로 방향 (앞에서 볼 때 오른쪽)
    if (h(1) < 0.9) {
      const id = o.craft ? NC + Math.floor(h(2) * (COLS * ROWS - NC)) : Math.floor(h(2) * NC);
      const cw = Math.min(o.w * 0.94, 5.4), ch = o.craft ? 0.52 : 0.58;
      // 글자가 늘어나지 않게 간판 비율(512:96)에 맞춰 너비 제한
      const sw = Math.min(cw, ch * 6.6);
      M.compose(p.set(o.x + o.nx * 0.11, o.y + 0.31, o.z + o.nz * 0.11), q, s.set(sw, ch, 0.16));
      a.m.setMatrixAt(k, M);
      const X = id % COLS, Y = Math.floor(id / COLS);
      a.R.setXYZW(k, (X * HW + 2) / S, 1 - ((Y + 1) * HH - 2) / S, ((X + 1) * HW - 2) / S, 1 - (Y * HH + 2) / S);
      const bc = lin(o.craft ? CPAL[id % CPAL.length][0] : PAL[(id * 7) % PAL.length][0]).multiplyScalar(0.7);
      a.C.setXYZW(k, bc.r, bc.g, bc.b, 0);
      k++;
    }
    if (h(3) < (o.craft ? 0.3 : 0.42) && o.H > 4.5) {
      // 돌출 간판 (세로)
      const id = o.craft ? NV + Math.floor(h(4) * (21 - NV)) : Math.floor(h(4) * NV);
      const ht = o.tall && h(5) < 0.6 ? 2.6 : 1.5;
      const off = (h(6) < 0.5 ? -1 : 1) * o.w * 0.46;
      const y = Math.min(o.y + 0.85 + ht / 2 + h(7) * 0.8, o.y + o.H - 4.2 + ht / 2);
      if (y > o.y + 0.6 + ht / 2 - 0.4) {
        M.compose(p.set(o.x + ux * off + o.nx * 0.42, y, o.z + uz * off + o.nz * 0.42), q, s.set(0.16, ht, (ht * VW) / VH + 0.05));
        a.m.setMatrixAt(k, M);
        a.R.setXYZW(k, (id * VW + 1) / S, 1 - (VY + VH - 2) / S, ((id + 1) * VW - 1) / S, 1 - (VY + 2) / S);
        a.C.setXYZW(k, 0.05, 0.05, 0.055, 1);
        k++;
      }
    }
    if (h(8) < (o.craft ? 0.22 : 0.3)) {
      M.compose(p.set(o.x + o.nx * 0.05, o.y + 0.0, o.z + o.nz * 0.05), q, s.set(o.w * 0.9, 1, 1));
      awn.setMatrixAt(w, M);
      awn.setColorAt(w, awC[Math.floor(h(9) * awC.length)]);
      w++;
    }
    void i;
  });
  a.m.count = k;
  awn.count = w;
  a.m.computeBoundingSphere();
  awn.computeBoundingSphere();
  return [a.m, awn];
}

function awningGeo() {
  // 비스듬한 천 + 앞 술 (너비 1)
  const P = [
    [-0.5, 0, 0], [0.5, 0, 0], [0.5, -0.38, 1.0], [-0.5, -0.38, 1.0],
    [-0.5, -0.38, 1.0], [0.5, -0.38, 1.0], [0.5, -0.56, 1.0], [-0.5, -0.56, 1.0],
  ];
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P.flat(), 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([...Array(4).fill([0, 0.93, 0.35]), ...Array(4).fill([0, 0, 1])].flat(), 3));
  g.setIndex([0, 3, 2, 0, 2, 1, 4, 7, 6, 4, 6, 5]);
  return g;
}
export function awningMaterial() {
  return streetMaterial(
    {
      key: "awning",
      vertHead: "varying vec3 vL;",
      vertEnd: "vL = position;",
      fragHead: "varying vec3 vL;",
      frag: `
  #ifdef USE_COLOR
    diffuseColor.rgb = vColor.rgb;
  #endif
  diffuseColor.rgb *= 0.8 + 0.35 * fbm(vW.xz * 2.0 + vW.y);
  sEmis = diffuseColor.rgb * (gl_FrontFacing ? 0.0 : 0.12) * (1.0 - uNight);
  sRough = 0.9; sAO = gl_FrontFacing ? 1.0 : 0.6;`,
    },
    { side: THREE.DoubleSide },
  );
}
