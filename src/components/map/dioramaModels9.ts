import * as THREE from "three";
import { Batch, makeKit, windowTex } from "./dioramaKit";
import { ctex, type DioModel } from "./dioramaModels";

/**
 * 디오라마 10차: 관광공사 사진으로 다시 그린 정밀 모형.
 * 신세계백화점 본점(관광공사 장소 t132642): 한국은행 앞 로터리를 보는 본관(1930년 석조, 정면 대각선 면과
 * 북쪽 면 일부를 감싼 대형 곡면 LED 화면), 골목(약 7m) 건너 서쪽 짙은 화강석 판의 신관
 * (북쪽 면 위 세로 LED 판·꼭대기 SHINSEGAE 글자·아래 큰 유리 입구, 동쪽 면 세로 창 띠).
 * 바닥 모양은 OpenStreetMap 건물 윤곽 그대로. 단위 m, +x 동, +z 남, 핀(관광공사 좌표) 기준.
 */

type P2 = [number, number];
// OSM 건물 윤곽 (핀 기준 [동, 남])
const MAIN: P2[] = [[-11, 10], [-9, -22], [24, -20], [27, -19], [29, -17], [44, 8], [42, 9], [42, 14]];
const ANNEX: P2[] = [[-63, 4], [-57, -26], [-16, -23], [-18, 9], [-30, 8], [-29, 1], [-49, -1], [-50, 5]];
const CX = -10, CZ = -6; // 모형 가운데 (두 건물 사이 골목 근처)

/** 바닥 윤곽 다각형을 y0~y1로 세움 (벽 UV는 미터 단위 → 재질 repeat로 창 크기) */
function prism(pts: P2[], y0: number, y1: number, grow = 0) {
  let cx = 0, cz = 0;
  for (const [x, z] of pts) {
    cx += x;
    cz += z;
  }
  cx /= pts.length;
  cz /= pts.length;
  const sh = new THREE.Shape(
    pts.map(([x, z]) => {
      const dx = x - cx, dz = z - cz, l = Math.hypot(dx, dz) || 1;
      return new THREE.Vector2(x - CX + (dx / l) * grow, -(z - CZ + (dz / l) * grow));
    }),
  );
  const g = new THREE.ExtrudeGeometry(sh, { depth: y1 - y0, bevelEnabled: false });
  g.rotateX(-Math.PI / 2);
  g.translate(0, y0, 0);
  return g;
}

/** 벽 재질: 캔버스 한 장 = tw × th 미터 */
function wallMat(tex: THREE.Texture, tw: number, th: number, o: THREE.MeshStandardMaterialParameters = {}) {
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1 / tw, 1 / th);
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, ...o });
}

/** 다각형 바깥 둘레를 따라가는 띠 (LED 화면): 점 줄, 바깥 쪽으로 off, y0~y1, UV u = 둘레 길이 비율 */
function ribbon(path: P2[], off: number, y0: number, y1: number) {
  const n = path.length;
  const pts = path.map(([x, z]) => [x - CX, z - CZ] as P2);
  const cum = [0];
  for (let i = 1; i < n; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const L = cum[n - 1];
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
    const tx = b[0] - a[0], tz = b[1] - a[1], tl = Math.hypot(tx, tz) || 1;
    // 둘레를 시계 방향(위에서 봐서 북→동)으로 가므로 바깥 = 진행 방향의 왼쪽(지도 좌표)
    const nx = tz / tl, nz = -tx / tl;
    const x = pts[i][0] + nx * off, z = pts[i][1] + nz * off;
    pos.push(x, y0, z, x, y1, z);
    uv.push(cum[i] / L, 0, cum[i] / L, 1);
    if (i < n - 1) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); // 앞면 = 바깥
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return { geo: g, len: L };
}

/** 둘레 점 줄을 고르게 잘게 (모서리는 둥글게 다듬음) */
function smoothPath(p: P2[], step = 1.5): P2[] {
  const out: P2[] = [];
  for (let i = 0; i < p.length - 1; i++) {
    const [x1, z1] = p[i], [x2, z2] = p[i + 1];
    const n = Math.max(1, Math.ceil(Math.hypot(x2 - x1, z2 - z1) / step));
    for (let k = 0; k < n; k++) out.push([x1 + ((x2 - x1) * k) / n, z1 + ((z2 - z1) * k) / n]);
  }
  out.push(p[p.length - 1]);
  // 이웃 평균으로 두 번 다듬음 (끝점은 그대로)
  for (let it = 0; it < 3; it++)
    for (let i = 1; i < out.length - 1; i++) out[i] = [(out[i - 1][0] + out[i][0] * 2 + out[i + 1][0]) / 4, (out[i - 1][1] + out[i][1] * 2 + out[i + 1][1]) / 4];
  return out;
}

/** 미디어 아트 화면: 깊은 밤하늘 → 흐르는 오로라 띠 + 떠오르는 빛 방울 + 눈송이 반짝임 (특정 작품·인물 없음) */
function ledMaterial(aspect: number, night: boolean) {
  const uni = { uTime: { value: 0 }, uAsp: { value: aspect }, uB: { value: night ? 0.85 : 1.05 } };
  const mat = new THREE.ShaderMaterial({
    uniforms: uni,
    vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      varying vec2 vUv; uniform float uTime, uAsp, uB;
      float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      vec3 pal(float t){ return 0.5 + 0.5 * cos(6.2832 * (vec3(0.0, 0.33, 0.67) + t)); }
      void main(){
        vec2 p = vec2(vUv.x * uAsp, vUv.y);
        float t = uTime;
        vec3 c = mix(vec3(0.02, 0.04, 0.16), vec3(0.10, 0.05, 0.28), vUv.y);
        for (int i = 0; i < 4; i++) {
          float fi = float(i);
          float y = 0.25 + 0.17 * fi + 0.09 * sin(p.x * (0.9 + 0.3 * fi) + t * (0.35 + 0.1 * fi) + fi * 1.7);
          float d = abs(vUv.y - y);
          c += pal(fi * 0.21 + t * 0.03 + p.x * 0.02) * (0.020 / (d + 0.02)) * 0.42;
        }
        // 떠오르는 빛 방울
        vec2 q = p * vec2(7.0, 5.0); q.y -= t * 0.35;
        vec2 id = floor(q); vec2 f = fract(q) - 0.5;
        float r = h21(id);
        float b = smoothstep(0.24, 0.0, length(f + 0.25 * vec2(sin(r * 40.0), cos(r * 23.0)))) * step(0.72, r);
        c += b * pal(r + t * 0.05) * 0.9;
        // 눈송이 반짝임
        vec2 s = p * 26.0; s.y += t * 1.2;
        float sn = h21(floor(s));
        c += step(0.985, sn) * (0.6 + 0.4 * sin(t * 6.0 + sn * 60.0)) * vec3(1.0);
        gl_FragColor = vec4(c * uB, 1.0);
      }`,
  });
  return { mat, uni };
}

type WinOpt = Parameters<typeof windowTex>[0];
/** 밤 발광 무늬: 같은 씨앗으로 불 켜진 창만 남김 (벽돌·돌은 빛나지 않게) */
const litOnly = (o: WinOpt) => windowTex({ ...o, bg: "#000", frame: o.frame && "#000", band: o.band && "#000", win: "#000" });
const nightGlow = (night: boolean, o: WinOpt, k: number): THREE.MeshStandardMaterialParameters =>
  night ? { emissive: new THREE.Color("#ffffff"), emissiveMap: litOnly(o), emissiveIntensity: k } : {};

function shinsegaeMain(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const P = (x: number, z: number): P2 => [x - CX, z - CZ];
  /** 뚜껑·벽 재질이 다른 기둥 (Batch는 재질 하나뿐이라 따로) */
  const wall = (geo: THREE.BufferGeometry, cap: THREE.Material, side: THREE.Material) => {
    const m = new THREE.Mesh(geo, [cap, side]);
    m.castShadow = m.receiveShadow = true;
    g.add(m);
  };

  // ── 바닥: 보도·골목 ──
  const [gx, gz] = P(-4, -6);
  b.box(124, 0.12, 64, kit.m.paving, gx, 0, gz, 0, [16, 8]);
  const [lnx, lnz] = P(-13.5, -6);
  b.box(7, 0.14, 40, kit.M("#6a6d72", undefined, { roughness: 0.95 }), lnx, 0, lnz);

  // ── 본관: 석조 5층 + 처마 돌림띠 + 옥상 난간·옥탑 ──
  const stoneO: WinOpt = { bg: "#cfc6b5", frame: "#b3a994", win: "#3b3f44", lit: night ? "#ffd59a" : undefined, cols: 4, rows: 4, ww: 0.42, wh: 0.62, band: "#bdb3a0", seed: 4 };
  const stoneT = windowTex(stoneO);
  const stoneG = nightGlow(night, stoneO, 0.45);
  if (stoneG.emissiveMap) stoneG.emissiveMap.wrapS = stoneG.emissiveMap.wrapT = THREE.RepeatWrapping;
  if (stoneG.emissiveMap) stoneG.emissiveMap.repeat.set(1 / 14.4, 1 / 18.4);
  const stone = wallMat(stoneT, 14.4, 18.4, stoneG); // 한 장 = 창 4칸 × 4개 층
  const shopT = ctex(256, 256, (x, w, h) => {
    x.fillStyle = "#c2b8a5";
    x.fillRect(0, 0, w, h);
    x.fillStyle = night ? "#ffe3b0" : "#5a6670";
    x.fillRect(24, 40, w - 48, h - 64);
    x.fillStyle = "#2b2f33";
    x.fillRect(24, 40, w - 48, 14);
    x.strokeStyle = "#8f8676";
    x.lineWidth = 6;
    x.strokeRect(24, 40, w - 48, h - 64);
  });
  const shopL = ctex(256, 256, (x, w, h) => {
    x.fillStyle = "#000";
    x.fillRect(0, 0, w, h);
    x.fillStyle = "#ffe3b0";
    x.fillRect(30, 60, w - 60, h - 90);
  });
  shopL.wrapS = shopL.wrapT = THREE.RepeatWrapping;
  shopL.repeat.set(1 / 6, 1 / 6);
  const shop = wallMat(shopT, 6, 6, night ? { emissive: new THREE.Color("#ffffff"), emissiveMap: shopL, emissiveIntensity: 0.55 } : {});
  const roof = kit.M("#8f8a80", undefined, { roughness: 0.95 });
  const corn = kit.M("#d9d1c1", undefined, { roughness: 0.8 });
  wall(prism(MAIN, 0, 6), roof, shop);
  wall(prism(MAIN, 6, 24.4), roof, stone);
  b.add(prism(MAIN, 5.6, 6.3, 0.35), corn); // 1층 위 띠
  b.add(prism(MAIN, 24.4, 25.6, 0.9), corn); // 처마 돌림띠
  b.add(prism(MAIN, 25.6, 27.2, -0.2), corn); // 옥상 난간
  b.add(prism(MAIN, 25.6, 25.8, -0.6), roof);
  // 옥탑 (정면 쪽은 둥근 지붕 단)
  const pent: P2[] = [[-2, 4], [-1, -14], [20, -13], [30, 2], [30, 6]];
  wall(prism(pent, 25.6, 31), roof, kit.M("#c4bba9", undefined, { roughness: 0.9 }));
  const [px, pz] = P(14, -4);
  b.add(new THREE.CylinderGeometry(9, 11, 3.2, 28, 1, false, 0, Math.PI * 2).scale(1, 1, 0.75).translate(px, 32.6, pz), kit.M("#9ea4a8", undefined, { roughness: 0.6, metalness: 0.2 }));

  // ── 본관 정면 대형 곡면 LED (북쪽 면 동쪽 → 둥근 모서리 → 로터리 쪽 대각선 면) ──
  const ledPath = smoothPath([[-5.5, -21.8], [24, -20], [27, -19], [29, -17], [44, 8]]);
  const led = ribbon(ledPath, 1.15, 6.4, 25.3); // 사진: 1층 가게 위부터 처마 끝까지 앞면 전체
  const back = ribbon(ledPath, 0.8, 6.0, 25.9);
  g.add(new THREE.Mesh(back.geo, kit.M("#1c1e22", undefined, { roughness: 0.6, side: THREE.DoubleSide })));
  const ledM = ledMaterial(led.len / 17, night);
  g.add(new THREE.Mesh(led.geo, ledM.mat));

  // ── 신관: 짙은 화강석 판(큰 네모 판 + 세로 홈), 높이 약 60m ──
  const graniteT = ctex(256, 256, (x, w, h) => {
    x.fillStyle = "#55575b";
    x.fillRect(0, 0, w, h);
    for (let i = 0; i < 1400; i++) {
      const v = 70 + Math.random() * 40;
      x.fillStyle = `rgba(${v},${v},${v + 4},0.18)`;
      x.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    }
    x.fillStyle = "#3b3d41";
    x.fillRect(0, 0, w, 5);
    x.fillRect(0, 0, 5, h);
    x.fillStyle = "#2e3034";
    x.fillRect(w * 0.47, 0, w * 0.06, h); // 세로 홈
  });
  const granite = wallMat(graniteT, 4.2, 4.2, { roughness: 0.55, metalness: 0.15 });
  const topM = kit.M("#6b6e73", undefined, { roughness: 0.7 });
  const H = 60;
  wall(prism(ANNEX, 0, H), topM, granite);
  b.add(prism(ANNEX, H, H + 1.6, 0.4), kit.M("#7a7d82", undefined, { roughness: 0.6 })); // 꼭대기 띠
  const mech: P2[] = [[-52, -18], [-22, -16], [-24, 0], [-50, -3]];
  b.add(prism(mech, H + 1.6, H + 6), topM);
  // 북쪽 면: 방향·바깥 법선
  const [ax, az] = P(-57, -26), [bx, bz] = P(-16, -23);
  const fl = Math.hypot(bx - ax, bz - az), fux = (bx - ax) / fl, fuz = (bz - az) / fl;
  const fnx = fuz, fnz = -fux; // 바깥(북)
  const fry = Math.atan2(-fuz, fux);
  const onN = (s: number, out: number): [number, number] => [ax + fux * s + fnx * out, az + fuz * s + fnz * out];
  // 세로 LED 판 (위쪽 가운데)
  const [lx, lz] = onN(fl * 0.52, 0.7);
  const ledP = ledMaterial(12 / 16, night);
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(12, 16), ledP.mat);
  panel.rotation.y = Math.atan2(fnx, fnz);
  panel.position.set(lx, 37, lz);
  g.add(panel);
  {
    const [x, z] = onN(fl * 0.52, 0.25);
    b.add(new THREE.BoxGeometry(13.2, 17.2, 0.6).rotateY(fry).translate(x, 37, z), kit.M("#1c1e22"));
  }
  // 꼭대기 SHINSEGAE 글자 (흰 글자, 밤엔 은은히)
  const txt = ctex(1024, 128, (x, w, h) => {
    x.clearRect(0, 0, w, h);
    x.fillStyle = "#f4f1ea";
    x.font = "700 92px 'Helvetica Neue', Arial, sans-serif";
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.fillText("SHINSEGAE", w / 2, h / 2 + 4);
  }, false);
  const txtM = new THREE.MeshStandardMaterial({ map: txt, transparent: true, roughness: 0.5, emissive: new THREE.Color(night ? "#ffffff" : "#000"), emissiveMap: txt, emissiveIntensity: night ? 0.6 : 0, depthWrite: false });
  const word = new THREE.Mesh(new THREE.PlaneGeometry(18, 2.25), txtM);
  const [wx, wz] = onN(fl * 0.45, 0.35);
  word.position.set(wx, H - 3.2, wz);
  word.rotation.y = Math.atan2(fnx, fnz);
  g.add(word);
  // 아래 큰 유리 입구 (북쪽 면 동쪽 부분, 3층 높이)
  const glassO: WinOpt = { bg: "#1d262d", frame: "#9aa4aa", win: "#6d8796", lit: night ? "#ffe0a6" : undefined, cols: 4, rows: 3, ww: 0.9, wh: 0.88, seed: 9 };
  const glassM = kit.M("#ffffff", windowTex(glassO), { roughness: 0.15, metalness: 0.4, ...nightGlow(night, glassO, 0.6) });
  {
    const [x, z] = onN(fl * 0.4, 0.3);
    b.add(new THREE.BoxGeometry(15, 14, 0.8).rotateY(fry).translate(x, 7, z), glassM);
    const [cx2, cz2] = onN(fl * 0.4, 1.6);
    b.add(new THREE.BoxGeometry(17, 0.6, 3).rotateY(fry).translate(cx2, 14.3, cz2), kit.M("#8f969b", undefined, { metalness: 0.5, roughness: 0.4 })); // 차양
  }
  // 동쪽 면(골목 쪽) 세로 창 띠
  {
    const [ex1, ez1] = P(-16, -23), [ex2, ez2] = P(-18, 9);
    const el = Math.hypot(ex2 - ex1, ez2 - ez1), eux = (ex2 - ex1) / el, euz = (ez2 - ez1) / el;
    const enx = euz, enz = -eux; // 바깥(동)
    const stripO: WinOpt = { bg: "#2a2f34", win: "#55707f", lit: night ? "#ffdca0" : undefined, cols: 1, rows: 12, ww: 0.86, wh: 0.7, band: "#6c7176", seed: 12 };
    const stripM = kit.M("#ffffff", windowTex(stripO), { roughness: 0.2, metalness: 0.35, ...nightGlow(night, stripO, 0.4) });
    const s = el * 0.18;
    b.add(new THREE.BoxGeometry(4.5, 44, 0.5).rotateY(Math.atan2(-euz, eux)).translate(ex1 + eux * s + enx * 0.3, 10 + 22, ez1 + euz * s + enz * 0.3), stripM);
  }
  b.build(g);
  return {
    group: g,
    off: [CX, CZ],
    keep: [56, 26],
    screen: true,
    walk: [[-58, -27, 50, -24, 0.12], [-7, -24, -4, 14, 0.12]],
    path: 0,
    cam: { yaw: 2.45, dist: 0.9, lift: 0.45 }, // 로터리(북동) 쪽에서 LED 화면을 보게
    noTree: (x, z) => x > -58 && x < 70 && z > -34 && z < 34,
    update: (t) => {
      ledM.uni.uTime.value = t;
      ledP.uni.uTime.value = t + 7;
    },
  };
}

export const BUILD9: Record<string, (night: boolean) => DioModel> = {
  t132642: shinsegaeMain, // 신세계백화점 본점 (관광공사 장소)
};
