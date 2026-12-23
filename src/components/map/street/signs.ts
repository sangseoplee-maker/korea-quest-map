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

const S = 2048, HW = 512, HH = 96, COLS = 4, ROWS = 14; // 가로 간판 56장
const VW = 96, VH = 512, VY = ROWS * HH; // 세로 간판 21장
const NC = 32; // 앞 32장은 일반, 뒤 24장은 공방 거리

export function signAtlas(aniso: number) {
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
    const name = craft ? CRAFT[(i - NC) % CRAFT.length] : CITY[i % CITY.length];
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
      x.fillText(craft ? EN2[(i * 5) % EN2.length] : EN[(i * 3) % EN.length], X + 415, Y + HH * 0.55, 170);
      x.globalAlpha = 1;
    }
  }
  for (let i = 0; i < 21; i++) {
    const craft = i >= 13;
    const [bg, fg] = craft ? CPAL[i % CPAL.length] : PAL[(i * 3 + 1) % PAL.length];
    const name = (craft ? CRAFT[(i * 3) % CRAFT.length] : CITY[(i * 5 + 2) % CITY.length]).replace(/ /g, "").slice(0, 6);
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
      const id = o.craft ? 13 + Math.floor(h(4) * 8) : Math.floor(h(4) * 13);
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
