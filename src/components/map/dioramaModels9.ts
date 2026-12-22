import * as THREE from "three";
import { Batch, balustrade, eaveY, hall, lathe, makeKit, rng, roof, scaleUV, steps, tiledWall, windowTex, type Kit, type RoofOpt } from "./dioramaKit";
import { centered, ctex, sign, V, water, type DioModel } from "./dioramaModels";
import { bigTree, stoneMats, templeHall } from "./dioramaModels2";
import { lmGroup, lmInto } from "./landmarkGlb";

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
  let ledM: ReturnType<typeof ledMaterial> | undefined, ledP: ReturnType<typeof ledMaterial> | undefined;
  const { group, ready, oldModel } = lmGroup("shinsegae", night, [-43, -26, 64, 26, 67], shinsegaeMainOld, (g) => {
    // 셰이더 화면(곡면 LED·신관 LED 판)과 SHINSEGAE 글자는 three.js
    const kit = makeKit(night);
    const P = (x: number, z: number): P2 => [x - CX, z - CZ];
    const ledPath = smoothPath([[-5.5, -21.8], [24, -20], [27, -19], [29, -17], [44, 8]]);
    const led = ribbon(ledPath, 1.15, 6.4, 25.3);
    const back = ribbon(ledPath, 0.8, 6.0, 25.9);
    g.add(new THREE.Mesh(back.geo, kit.M("#1c1e22", undefined, { roughness: 0.6, side: THREE.DoubleSide })));
    ledM = ledMaterial(led.len / 17, night);
    g.add(new THREE.Mesh(led.geo, ledM.mat));
    const [ax, az] = P(-57, -26), [bx, bz] = P(-16, -23);
    const fl = Math.hypot(bx - ax, bz - az), fux = (bx - ax) / fl, fuz = (bz - az) / fl;
    const fnx = fuz, fnz = -fux;
    const onN = (s: number, out: number): [number, number] => [ax + fux * s + fnx * out, az + fuz * s + fnz * out];
    const [lx, lz] = onN(fl * 0.52, 0.7);
    ledP = ledMaterial(12 / 16, night);
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(12, 16), ledP.mat);
    panel.rotation.y = Math.atan2(fnx, fnz);
    panel.position.set(lx, 37, lz);
    g.add(panel);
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
    const [wx, wz] = onN(fl * 0.45, 0.45);
    word.position.set(wx, 60 - 3.2, wz);
    word.rotation.y = Math.atan2(fnx, fnz);
    g.add(word);
  }, ssMats(night));
  return {
    group,
    ready,
    off: [CX, CZ],
    keep: [56, 26],
    screen: true,
    walk: [[-58, -27, 50, -24, 0.12], [-7, -24, -4, 14, 0.12]],
    path: 0,
    cam: { yaw: 2.45, dist: 0.9, lift: 0.45 },
    noTree: (x, z) => x > -58 && x < 70 && z > -34 && z < 34,
    update: (t) => {
      const o = oldModel();
      if (o) return o.update?.(t);
      if (ledM) ledM.uni.uTime.value = t;
      if (ledP) ledP.uni.uTime.value = t + 7;
    },
  };
}

/** 신관 짙은 화강석 판 (큰 네모 판 + 세로 홈, 한 장 4.2m — glb UV는 4m 단위) */
function ssMats(night: boolean): Record<string, THREE.Material> {
  const kit = makeKit(night);
  const graniteT = ctex(256, 256, (x, w, h) => {
    x.fillStyle = "#55575b";
    x.fillRect(0, 0, w, h);
    const r = rng(17);
    for (let i = 0; i < 1400; i++) {
      const v = 70 + r() * 40;
      x.fillStyle = `rgba(${v},${v},${v + 4},0.18)`;
      x.fillRect(r() * w, r() * h, 2, 2);
    }
    x.fillStyle = "#3b3d41";
    x.fillRect(0, 0, w, 5);
    x.fillRect(0, 0, 5, h);
    x.fillStyle = "#2e3034";
    x.fillRect(w * 0.47, 0, w * 0.06, h);
  });
  return { GB_ssGranite: kit.M("#ffffff", graniteT, { roughness: 0.55, metalness: 0.15 }) };
}

/** 예전 three.js 모형 (glb를 받지 못할 때) */
function shinsegaeMainOld(night: boolean): DioModel {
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




// ═════════════════ 덕수궁 (관광공사 사진 + OSM 전각 자리) ═════════════════
// 핀(37.5658, 126.9751) 기준 [동, 남] m. 전각 자리·방향은 OpenStreetMap 윤곽(최소 사각형 가운데·긴 변 각도)에서.
// 궁 안 축이 북쪽에서 시계 방향으로 약 12° 돌아 있어 남향 전각은 앞이 남남서를 봄.

type Spot = [number, number, number]; // x, z, 긴 변 각도(도)
const DK = {
  junghwajeon: [-24.5, -0.4, 12] as Spot,
  junghwamun: [-38.1, 62.8, 14] as Spot,
  corner: [-7.8, 68.7, 12] as Spot, // 중화전 마당 남동쪽 남은 행각
  seogeodang: [6.2, -36.7, 10] as Spot,
  jeukjodang: [-10.9, -55.3, 11] as Spot,
  junmyeongdang: [-31.1, -61.2, 12] as Spot,
  deokhongjeon: [39.6, -18.1, 14] as Spot,
  hamnyeongjeon: [73.3, -19.7, 14] as Spot,
  jeonggwanheon: [48.5, -72.0, 4] as Spot,
  gwangmyeongmun: [64.8, 44.2, 13] as Spot,
  daehanmun: [127.9, 84.9, -79] as Spot,
};
const southRY = (deg: number) => (-deg * Math.PI) / 180;

/** 전각 하나를 제 Batch로 지어 자리·방향에 놓음 (재질별로 합친 덩어리가 궁 전체에 걸쳐 150m 넘지 않게) */
function placeBuilt(g: THREE.Group, x: number, z: number, ry: number, make: (b: Batch, gg: THREE.Group) => void) {
  const gg = new THREE.Group();
  const b = new Batch();
  make(b, gg);
  b.build(gg);
  gg.position.set(x, 0, z);
  gg.rotation.y = ry;
  g.add(gg);
  return gg;
}

/** 단청 없는 백골집 재질 (석어당) */
function plainKit(kit: Kit): Kit {
  const wood = kit.M("#7d5e45", undefined, { roughness: 0.85 });
  const dark = kit.M("#5b4535", undefined, { roughness: 0.9 });
  return { ...kit, m: { ...kit.m, column: wood, band: wood, bracket: dark, soffit: dark, gable: dark } };
}

/** 대문 (정면 3칸): 가운데 줄에 판문, 팔작 또는 우진각 */
function gateHouse(kit: Kit, b: Batch, gg: THREE.Group, o: { bays: number[]; d: number; colH: number; type: RoofOpt["type"]; name: string; doors: boolean; base?: number }) {
  const xs = centered(o.bays);
  const wx = xs[xs.length - 1], wz = o.d / 2;
  const base = o.base ?? 0.7;
  b.box(wx * 2 + 3.2, base, o.d + 3.4, kit.m.granite, 0, 0, 0, 0, [wx / 1.5, base]);
  steps(kit, b, 0, 0, wz + 1.7, base, xs[2] - xs[1] - 0.6, 1);
  steps(kit, b, 0, 0, -wz - 1.7, base, xs[2] - xs[1] - 0.6, -1);
  const top = hall(kit, b, { xs, zs: [-wz, wz], y: base, colH: o.colH, colR: 0.33, front: "open", back: "open", sides: "wall", bracketH: 0.95 });
  // 가운데 줄 기둥 + 판문
  for (const x of xs) {
    const c = new THREE.CylinderGeometry(0.3, 0.33, o.colH, 12);
    c.translate(x, base + o.colH / 2, 0);
    b.add(c, kit.m.column);
  }
  if (o.doors)
    for (let i = 0; i + 1 < xs.length; i++) b.box(xs[i + 1] - xs[i] - 0.66, o.colH * 0.86, 0.16, kit.m.door, (xs[i] + xs[i + 1]) / 2, base, 0);
  b.box(wx * 2, 0.5, 0.5, kit.m.band, 0, base + o.colH - 0.5, 0, 0, [wx / 2, 1]);
  const over = 2.7;
  const r: RoofOpt = { A: wx + over, B: wz + over, L: wx * (o.type === "hip" ? 0.5 : 0.62), H: 4.2, type: o.type, vg: 0.52, lift: 0.85, flare: 0.75, t: 0.5, rw: 0.5, japsang: 3 };
  roof(kit, b, r, [0, eaveY(r, wz, top), 0]);
  sign(gg, o.name, false, 2.7, 0, top - 0.75, wz + 0.55);
  return top;
}

/** 석조전 (1910, 신고전주의): 정면 54m·측면 30m, 앞·옆 이오니아 기둥 베란다, 가운데 박공 현관 */
function seokjojeon(kit: Kit, b: Batch, night: boolean) {
  const stoneO: WinOpt = { bg: "#e8e2d4", frame: "#d2c9b6", win: "#2d3542", lit: night ? "#ffd99a" : undefined, cols: 4, rows: 2, ww: 0.42, wh: 0.62, seed: 21 };
  const stone = kit.M("#ffffff", windowTex(stoneO), nightGlow(night, stoneO, 0.45));
  const plain = kit.M("#ebe6da", undefined, { roughness: 0.9 });
  const white = kit.M("#f5f2eb", undefined, { roughness: 0.75 });
  const roofM = kit.M("#5f6b68", undefined, { roughness: 0.7 });
  const W = 27.5, D = 15, base = 3.0, top = 16.6, vz = D - 3.4; // 베란다 기둥 줄 (앞)
  b.box(W * 2 + 1, base, D * 2 + 1, plain, 0, 0, 0, 0, [W / 3, 1]); // 반지하 기단층
  b.box(W * 2 - 7, top - base, D * 2 - 7, stone, 0, base, -1, 0, [W / 6, 1]); // 안쪽 벽 (베란다 뒤)
  const colG = new THREE.CylinderGeometry(0.38, 0.45, top - base - 1.0, 14);
  const capG = new THREE.BoxGeometry(1.3, 0.45, 1.3);
  const col = (x: number, z: number) => {
    b.add(colG.clone().translate(x, base + (top - base - 1.0) / 2, z), white);
    b.add(capG.clone().translate(x, top - 1.0 + 0.22, z), white);
  };
  for (let i = 0; i <= 16; i++) col(-W + 0.8 + (i * (2 * W - 1.6)) / 16, vz + 3.0);
  for (let i = 1; i <= 7; i++) for (const sx of [-1, 1]) col(sx * (W - 0.8), vz + 3.0 - i * 3.9);
  colG.dispose();
  capG.dispose();
  b.box(W * 2, 0.45, D * 2, plain, 0, 9.6, 0); // 2층 발코니 바닥
  b.box(W * 2 + 0.6, 1.3, D * 2 + 0.6, plain, 0, top - 0.6, 0); // 엔타블러처
  balustrade(kit, b, [V(-W, top + 0.7, D), V(W, top + 0.7, D), V(W, top + 0.7, -D), V(-W, top + 0.7, -D), V(-W, top + 0.7, D)], 0.9, 1.3);
  balustrade(kit, b, [V(-W + 0.4, 10.05, D - 0.2), V(W - 0.4, 10.05, D - 0.2)], 0.9, 1.3);
  // 지붕: 낮은 모임지붕 + 굴뚝
  const rg = new THREE.CylinderGeometry(1, 1, 1, 4, 1);
  rg.rotateY(Math.PI / 4);
  rg.scale((W - 1.5) * Math.SQRT2, 3.2, (D - 1.5) * Math.SQRT2);
  const rp = rg.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < rp.count; i++) if (rp.getY(i) > 0) { rp.setX(i, rp.getX(i) * 0.55); rp.setZ(i, rp.getZ(i) * 0.35); }
  rg.computeVertexNormals();
  b.add(rg.translate(0, top + 0.7 + 1.6, 0), roofM);
  for (const [x, z] of [[-17, -6], [17, -6], [-17, 6], [17, 6], [-6, -9], [6, -9]]) b.box(1.4, 2.4, 1.1, plain, x, top + 1.5, z);
  // 가운데 박공 현관: 기둥 6개 + 삼각 박공, 앞 큰 계단
  const pz = D + 1.2;
  for (let i = 0; i < 6; i++) col(-8 + i * 3.2, pz + 3.4);
  b.box(19, 1.4, 6, plain, 0, top - 0.6, pz + 1.6);
  const ped = new THREE.Shape();
  ped.moveTo(-9.8, 0);
  ped.lineTo(9.8, 0);
  ped.lineTo(0, 3.8);
  ped.lineTo(-9.8, 0);
  const pg = new THREE.ExtrudeGeometry(ped, { depth: 6, bevelEnabled: false });
  pg.translate(0, top + 0.8, pz - 1.3);
  b.add(pg, plain);
  b.box(18, base, 7, plain, 0, 0, pz + 2.2);
  steps(kit, b, 0, 0, pz + 5.7, base, 12, 1);
  return { stone, plain, white };
}

function deoksugungPalace(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const gold = { ...kit, m: { ...kit.m, lattice: kit.M("#f3c768", kit.T.lattice, night ? { emissive: new THREE.Color("#ffb45e"), emissiveMap: kit.T.lattice, emissiveIntensity: 0.8 } : {}) } };
  const masato = kit.M("#d9ccb0", undefined, { roughness: 1 });
  const lawn = kit.M("#79a85a", undefined, { roughness: 1 });
  const bronze = kit.M("#4f5a46", undefined, { roughness: 0.5, metalness: 0.45 });
  const clears: [number, number, number][] = [];
  const readies: (Promise<void> | undefined)[] = [];

  // ── 중화전 일곽: 박석 마당·삼도·품계석, 2단 월대(난간 없음), 정면 5칸 단층 팔작, 금빛 꽃살문 ──
  {
    const [x, z, a] = DK.junghwajeon;
    // 블렌더 모형 (scripts/blender/seoul_palaces.py) — 받지 못하면 아래 예전 모형
    const old = (b: Batch) => {
      b.box(62, 0.1, 50, kit.m.paving, 0, 0, 38, 0, [62 / 6, 50 / 6]);
      b.box(6.2, 0.13, 46, kit.m.stoneLight, 0, 0.08, 39);
      for (const sx of [-3.1, -1.05, 1.05, 3.1]) b.box(0.32, 0.18, 46, kit.m.granite, sx, 0.08, 39);
      for (let i = 0; i < 12; i++) for (const sx of [-1, 1]) b.box(0.5, 0.9, 0.34, kit.m.stoneLight, sx * 8.5, 0.1, 17 + i * 3.2);
      // 월대
      const tiers: [number, number, number, number][] = [[20.5, 14.5, 1.0, 2.2], [16.5, 11.5, 1.0, 1.0]];
      let y = 0;
      for (const [hx, hz, h, cz] of tiers) {
        b.box(hx * 2, h, hz * 2, kit.m.granite, 0, y, cz, 0, [hx / 1.5, h]);
        steps(kit, b, 0, y, cz + hz, h, 6.4, 1);
        b.box(2.2, h + 0.05, 2.6, kit.m.stoneLight, 0, y, cz + hz + 1.3); // 답도
        y += h;
      }
      for (const sx of [-1, 1]) steps(kit, b, sx * 12.5, 0, 2.2 + 14.5, 1.0, 3.2, 1);
      // 드므 (방화수 그릇)
      for (const sx of [-1, 1]) b.add(lathe([[0, 0.5], [0.15, 0.72], [0.9, 0.78], [0.95, 0.7]], 16).translate(sx * 13.5, y, 10.5), bronze);
      templeHall(gold, b, { xw: [4.0, 4.5, 5.0, 4.5, 4.0], zw: [3.2, 3.6, 3.6, 3.2], z: 0, y, colH: 5.0, roofH: 6.2, over: 3.3, type: "hipgable", plat: 0.55, bracket: 1.25, colR: 0.4, sides: "window" });
    };
    const gg = placeBuilt(g, x, z, southRY(a), () => undefined);
    readies.push(
      lmInto(gg, "deoksugung-junghwajeon", night, [-31, -12.4, 31, 63, 15.7], { GB_lattice: gold.m.lattice }, () => {
        const b = new Batch();
        old(b);
        b.build(gg);
      }),
    );
    sign(gg, "中和殿", false, 3.4, 0, 8.0, 7.6);
    clears.push([x, z, 18]);
  }
  // 중화문 (정면 3칸 팔작)
  {
    const [x, z, a] = DK.junghwamun;
    const gg = placeBuilt(g, x, z, southRY(a), () => undefined);
    readies.push(
      lmInto(gg, "deoksugung-junghwamun", night, [-10.9, -7.3, 10.9, 7.3, 10.9], undefined, () => {
        const b = new Batch();
        gateHouse(kit, b, new THREE.Group(), { bays: [4.2, 5.0, 4.2], d: 6.4, colH: 4.4, type: "hipgable", name: "中和門", doors: true });
        b.build(gg);
      }),
    );
    sign(gg, "中和門", false, 2.7, 0, 5.3, 3.75);
    clears.push([x, z, 11]);
  }
  // 마당 남동쪽에 남은 행각 (맞배)
  {
    const [x, z, a] = DK.corner;
    placeBuilt(g, x, z, southRY(a) + Math.PI / 2, (b) => {
      const len = 13.5;
      b.box(len + 0.8, 0.45, 5.6, kit.m.granite, 0, 0, 0);
      const top = hall(kit, b, { xs: centered(Array(4).fill(len / 4)), zs: [-2.3, 2.3], y: 0.45, colH: 3.0, colR: 0.22, front: "open", back: "wall", sides: "wall", bracketH: 0.3 });
      const r: RoofOpt = { A: len / 2 + 0.7, B: 3.5, L: 0, H: 2.4, type: "gable", t: 0.36, rw: 0.38 };
      roof(kit, b, r, [0, eaveY(r, 2.3, top), 0]);
    });
    clears.push([x, z, 9]);
  }
  // 석어당: 단청 없는 2층 (정면 8칸·측면 3칸), 층 사이 짧은 처마
  {
    const [x, z, a] = DK.seogeodang;
    const pk = plainKit(kit);
    placeBuilt(g, x, z, southRY(a), (b, gg) => {
      const xs = centered(Array(8).fill(2.45)), zs = centered([2.4, 2.7, 2.4]);
      const wx = xs[8], wz = zs[3];
      b.box(wx * 2 + 2.6, 0.75, wz * 2 + 2.6, kit.m.granite, 0, 0, 0, 0, [wx / 1.5, 0.75]);
      steps(kit, b, 0, 0, wz + 1.3, 0.75, 3, 1);
      const lowTop = hall(pk, b, { xs, zs, y: 0.75, colH: 3.1, colR: 0.25, front: "door", back: "wall", sides: "window", bracketH: 0.35 });
      const uw = wx * 0.96, uz = wz * 0.9;
      const lowR: RoofOpt = { A: wx + 1.5, B: wz + 1.5, L: 0, H: 1.6, type: "hip", lift: 0.3, flare: 0.3, t: 0.36 };
      lowR.vMax = 1 - (uz - 0.15) / lowR.B;
      lowR.L = lowR.A + (uw - 0.15 - lowR.A) / lowR.vMax;
      const ly = eaveY(lowR, wz, lowTop);
      roof(pk, b, lowR, [0, ly, 0]);
      const upTop = hall(pk, b, { xs: xs.map((v) => v * 0.96), zs: zs.map((v) => v * 0.9), y: ly + 0.45, colH: 2.6, colR: 0.23, front: "window", back: "window", sides: "window", bracketH: 0.45 });
      const r: RoofOpt = { A: uw + 2.3, B: uz + 2.3, L: uw * 0.66, H: 4.0, type: "hipgable", vg: 0.52, lift: 0.7, flare: 0.6, t: 0.45, rw: 0.45, japsang: 0 };
      roof(pk, b, r, [0, eaveY(r, uz, upTop), 0]);
      sign(gg, "昔御堂", false, 2.2, 0, upTop - 0.7, uz + 0.4);
    });
    clears.push([x, z, 12]);
  }
  // 즉조당 (정면 7칸) · 준명당 (정면 6칸)
  {
    const [x, z, a] = DK.jeukjodang;
    placeBuilt(g, x, z, southRY(a), (b, gg) => {
      const h = templeHall(kit, b, { xw: Array(7).fill(2.65), zw: [2.9, 3.1, 2.9], z: 0, y: 0.1, colH: 3.3, roofH: 4.2, over: 2.2, type: "hipgable", plat: 0.9, bracket: 0.6, colR: 0.27, sides: "window" });
      sign(gg, "卽阼堂", false, 2.1, 0, h.colTop - 0.55, h.front + 0.55);
    });
    clears.push([x, z, 12]);
  }
  {
    const [x, z, a] = DK.junmyeongdang;
    placeBuilt(g, x, z, southRY(a), (b, gg) => {
      const h = templeHall(kit, b, { xw: Array(6).fill(2.65), zw: [2.6, 2.8, 2.8, 2.6], z: 0, y: 0.1, colH: 3.3, roofH: 4.4, over: 2.2, type: "hipgable", plat: 1.2, bracket: 0.6, colR: 0.27, sides: "window" });
      // 앞 툇마루 난간 (덕혜옹주 유치원 때 단 것)
      balustrade(kit, b, [V(-7.6, 1.3 + 0.1, h.front + 0.9), V(7.6, 1.3 + 0.1, h.front + 0.9)], 0.75, 1.6);
      sign(gg, "浚明堂", false, 2.1, 0, h.colTop - 0.55, h.front + 0.55);
    });
    clears.push([x, z, 12]);
  }
  // 덕홍전 (정면 3칸·측면 4칸) · 함녕전 (정면 9칸, 서쪽 끝이 북쪽으로 꺾인 ㄱ자)
  {
    const [x, z, a] = DK.deokhongjeon;
    placeBuilt(g, x, z, southRY(a), (b, gg) => {
      const h = templeHall(kit, b, { xw: [3.8, 4.4, 3.8], zw: [2.8, 3.1, 3.1, 2.8], z: 0, y: 0.1, colH: 4.0, roofH: 5.0, over: 2.6, type: "hipgable", plat: 0.9, bracket: 0.9, colR: 0.3, sides: "window" });
      sign(gg, "德弘殿", false, 2.3, 0, h.colTop - 0.65, h.front + 0.6);
    });
    clears.push([x, z, 11]);
  }
  {
    const [x, z, a] = DK.hamnyeongjeon;
    const ry = southRY(a);
    placeBuilt(g, x, z, ry, (b, gg) => {
      const h = templeHall(kit, b, { xw: Array(9).fill(2.8), zw: [2.0, 2.3, 2.3, 2.0], x: 2.1, z: 3.6, y: 0.1, colH: 3.4, roofH: 4.4, over: 2.2, type: "hipgable", plat: 0.9, bracket: 0.6, colR: 0.27, sides: "window" });
      sign(gg, "咸寧殿", false, 2.3, 2.1, h.colTop - 0.6, h.front + 0.55);
    });
    // 서쪽 날개 (북쪽으로)
    const wv = new THREE.Vector3(-8.4, 0, -3.2).applyAxisAngle(new THREE.Vector3(0, 1, 0), ry);
    placeBuilt(g, x + wv.x, z + wv.z, ry + Math.PI / 2, (b) => {
      templeHall(kit, b, { xw: [2.5, 2.5, 2.5], zw: [2.2, 2.4, 2.2], z: 0, y: 0.1, colH: 3.3, roofH: 4.0, over: 2.0, type: "hipgable", plat: 0.9, bracket: 0.55, colR: 0.26, front: "window", sides: "wall" });
    });
    clears.push([x, z, 17]);
  }
  // 함녕전 남쪽 작은 행각·문 (맞배)
  for (const [x, z, len, dep] of [[34.3, 4.0, 9.6, 4.6], [24.6, 1.9, 8.6, 3.6], [43.8, 6.7, 8.4, 4.0]] as [number, number, number, number][]) {
    placeBuilt(g, x, z, southRY(13), (b) => {
      b.box(len + 0.6, 0.4, dep + 0.8, kit.m.granite, 0, 0, 0);
      const top = hall(kit, b, { xs: centered(Array(3).fill(len / 3)), zs: [-dep / 2, dep / 2], y: 0.4, colH: 2.8, colR: 0.2, front: "door", back: "wall", sides: "wall", bracketH: 0.25 });
      const r: RoofOpt = { A: len / 2 + 0.6, B: dep / 2 + 1.1, L: 0, H: 2.0, type: "gable", t: 0.34, rw: 0.36 };
      roof(kit, b, r, [0, eaveY(r, dep / 2, top), 0]);
    });
    clears.push([x, z, 6]);
  }
  // 정관헌 (1900, 서양식 정자): 둘레 가는 기둥 베란다·색 난간, 안쪽 붉은 벽돌 벽, 낮은 모임지붕
  {
    const [x, z, a] = DK.jeonggwanheon;
    placeBuilt(g, x, z, southRY(a), (b) => {
      const post = kit.M("#3e5e4f", undefined, { roughness: 0.7 });
      const brick = kit.M("#b5654a", undefined, { roughness: 0.9 });
      const roofM = kit.M("#4b5352", undefined, { roughness: 0.75 });
      const railT = ctex(256, 64, (c, w, h) => {
        c.fillStyle = "#e9e2cf";
        c.fillRect(0, 0, w, h);
        const cols = ["#c0392b", "#2e86c1", "#d4ac0d", "#239b56"];
        for (let i = 0; i < 8; i++) {
          c.fillStyle = cols[i % 4];
          c.beginPath();
          c.arc(16 + i * 32, h / 2, 9, 0, Math.PI * 2);
          c.fill();
        }
        c.strokeStyle = "#3e5e4f";
        c.lineWidth = 6;
        c.strokeRect(0, 0, w, h);
      });
      const rail = kit.M("#ffffff", railT);
      const HX = 10.2, HZ = 7.2, base = 0.9, ph = 3.6;
      b.box(HX * 2 + 1.4, base, HZ * 2 + 1.4, kit.m.granite, 0, 0, 0, 0, [HX / 1.5, base]);
      steps(kit, b, 0, 0, HZ + 0.7, base, 3.4, 1);
      b.box(HX * 2 - 5, ph + 0.6, HZ * 2 - 5, brick, 0, base, 0, 0, [4, 1]); // 안쪽 방
      for (const sx of [-1, 1]) b.box(1.2, ph * 0.7, 0.2, kit.m.dark, sx * 3, base + 0.4, HZ - 2.4);
      const n = 9, m = 6;
      for (let i = 0; i <= n; i++)
        for (const sz of [-1, 1]) b.box(0.22, ph, 0.22, post, -HX + (i * 2 * HX) / n, base, sz * HZ);
      for (let j = 1; j < m; j++) for (const sx of [-1, 1]) b.box(0.22, ph, 0.22, post, sx * HX, base, -HZ + (j * 2 * HZ) / m);
      // 난간 띠·기둥 머리 띠
      for (const sz of [-1, 1]) {
        b.box(HX * 2, 0.75, 0.1, rail, 0, base, sz * HZ, 0, [5, 1]);
        b.box(HX * 2 + 0.3, 0.35, 0.3, post, 0, base + ph - 0.35, sz * HZ);
      }
      for (const sx of [-1, 1]) {
        b.box(HZ * 2, 0.75, 0.1, rail, sx * HX, base, 0, Math.PI / 2, [3.5, 1]);
        b.box(HZ * 2 + 0.3, 0.35, 0.3, post, sx * HX, base + ph - 0.35, 0, Math.PI / 2);
      }
      // 베란다 지붕(낮은 차양) + 가운데 모임지붕
      const rg = new THREE.CylinderGeometry(1, 1, 1, 4, 1);
      rg.rotateY(Math.PI / 4);
      rg.scale((HX + 0.9) * Math.SQRT2, 2.6, (HZ + 0.9) * Math.SQRT2);
      const rp = rg.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < rp.count; i++) if (rp.getY(i) > 0) { rp.setX(i, rp.getX(i) * 0.42); rp.setZ(i, rp.getZ(i) * 0.18); }
      rg.computeVertexNormals();
      b.add(rg.translate(0, base + ph + 1.3, 0), roofM);
    });
    clears.push([x, z, 13]);
  }
  // 광명문 (정면 3칸 팔작, 문짝 없이 트임 — 안에 흥천사 종·자격루)
  {
    const [x, z, a] = DK.gwangmyeongmun;
    placeBuilt(g, x, z, southRY(a), (b, gg) => {
      gateHouse(kit, b, gg, { bays: [3.9, 4.6, 3.9], d: 5.2, colH: 4.2, type: "hipgable", name: "光明門", doors: false, base: 0.6 });
      b.add(lathe([[0, 0.9], [0.15, 1.05], [1.6, 0.85], [2.0, 0.7], [2.1, 0.25], [2.3, 0.01]], 20).translate(0, 0.9, 0), bronze); // 종
      b.box(1.6, 1.4, 1.0, kit.m.wood, -5.6, 0.6, 0); // 자격루 받침
      b.add(new THREE.CylinderGeometry(0.55, 0.45, 0.9, 12).translate(-5.6, 2.45, 0), bronze);
    });
    clears.push([x, z, 10]);
  }
  // 대한문 (정면 3칸 우진각, 동쪽 세종대로를 봄)
  {
    const [x, z] = DK.daehanmun;
    placeBuilt(g, x, z, Math.atan2(0.98, 0.19), (b, gg) => gateHouse(kit, b, gg, { bays: [4.3, 5.1, 4.3], d: 6.6, colH: 4.6, type: "hip", name: "大漢門", doors: true, base: 0.6 }));
    clears.push([x, z, 11]);
  }
  // 석조전 + 서관(국립현대미술관 덕수궁관) + 분수 정원
  {
    placeBuilt(g, -75.9, -66.8, 0, (b) => seokjojeon(kit, b, night));
    clears.push([-75.9, -63, 33]);
    placeBuilt(g, -119, -9.5, 0, (b) => {
      const sO: WinOpt = { bg: "#ddd6c7", frame: "#c8bfac", win: "#2d3542", lit: night ? "#ffd99a" : undefined, cols: 2, rows: 3, ww: 0.4, wh: 0.55, seed: 33 };
      const st = kit.M("#ffffff", windowTex(sO), nightGlow(night, sO, 0.4));
      const pl = kit.M("#e4ded1", undefined, { roughness: 0.9 });
      const wh = kit.M("#f2efe7", undefined, { roughness: 0.75 });
      b.box(12.5, 13.5, 80, st, -0.2, 0, 0.5, 0, [12.5 / 7, 80 / 7]);
      b.box(17, 14.5, 16, st, -1.3, 0, 0.5, 0, [17 / 7, 16 / 7]);
      b.box(13.3, 1.0, 80.8, pl, -0.2, 13.5, 0.5);
      b.box(17.8, 1.0, 16.8, pl, -1.3, 14.5, 0.5);
      // 동쪽 현관 이오니아 기둥 6
      for (let i = 0; i < 6; i++) b.add(new THREE.CylinderGeometry(0.42, 0.5, 10, 12).translate(8.6, 2.2 + 5, -6.2 + i * 2.5), wh);
      b.box(3.6, 2.2, 16, pl, 8.4, 0, 0.5);
      b.box(3.8, 1.4, 16.4, pl, 8.4, 12.2, 0.5);
      steps(kit, b, 0, 0, 0, 2.2, 10, 1, Math.PI / 2);
    });
    clears.push([-119, -30, 22], [-119, 10, 22]);
    // 분수 정원 (석조전 앞): 팔각 연못 + 가운데 분수대 + 청동 물개 넷, 둘레 잔디
    placeBuilt(g, -82, -17, 0, (b, gg) => {
      b.box(50, 0.06, 34, masato, 0, 0, 0);
      for (const [lx, lz, w, d] of [[-17, -9, 13, 12], [17, -9, 13, 12], [-17, 9, 13, 12], [17, 9, 13, 12]]) b.box(w, 0.12, d, lawn, lx, 0, lz);
      const pool = new THREE.Shape();
      const pw = 9, pd = 6, ch = 2.4;
      pool.moveTo(-pw + ch, -pd);
      pool.lineTo(pw - ch, -pd);
      pool.lineTo(pw, -pd + ch);
      pool.lineTo(pw, pd - ch);
      pool.lineTo(pw - ch, pd);
      pool.lineTo(-pw + ch, pd);
      pool.lineTo(-pw, pd - ch);
      pool.lineTo(-pw, -pd + ch);
      const white = kit.M("#f2efe7", undefined, { roughness: 0.75 });
      const rim = new THREE.ExtrudeGeometry(pool, { depth: 0.6, bevelEnabled: false });
      rim.rotateX(-Math.PI / 2);
      rim.scale(1.07, 1, 1.1);
      b.add(rim, white);
      const wg = new THREE.ShapeGeometry(pool);
      wg.rotateX(-Math.PI / 2);
      wg.translate(0, 0.62, 0);
      gg.add(new THREE.Mesh(wg, water(night)));
      b.add(lathe([[0, 2.0], [0.5, 2.0], [0.6, 0.45], [2.2, 0.4], [2.4, 1.4], [2.7, 1.3], [3.0, 0.28], [3.8, 0.18], [4.0, 0.5], [4.2, 0.01]], 24).translate(0, 0.6, 0), white);
      for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        const sg = new THREE.SphereGeometry(0.6, 10, 8);
        sg.scale(0.7, 1.4, 0.7);
        sg.translate(sx * 4.2, 1.4, sz * 2.2);
        b.add(sg, bronze);
      }
    });
    clears.push([-82, -17, 14]);
  }
  // 전각 사이 마사토 마당
  placeBuilt(g, -6, -50, southRY(11), (b) => b.box(62, 0.05, 34, masato, 0, 0, 0));
  placeBuilt(g, 58, -14, southRY(14), (b) => b.box(62, 0.05, 36, masato, 0, 0, 0));
  // 궁 담장 (OSM 궁 경계 = 돌담길 쪽 담): 아래 큰 돌 + 기와 얹은 담, 대한문 자리만 비움. 합친 덩어리가 150m 넘지 않게 나눠 지음
  {
    const WALL: P2[] = [[-122.4, 64.7], [-119.4, 69.2], [-116.9, 79.2], [-100.9, 105.7], [-90.9, 109.2], [-44.4, 105.7], [46.1, 93.2], [64.1, 91.7], [127.6, 100.2], [128.6, 94.7], [131.6, 95.2], [135.1, 76.7], [132.1, 75.2], [141.1, 77.2], [152.1, 32.7], [150.1, -81.3], [65.6, -80.8], [8.6, -92.3], [-29.9, -107.3], [-43.4, -125.3], [-73.9, -126.8], [-84.9, -154.3], [-93.9, -170.8], [-106.9, -182.8], [-153.9, -183.3], [-160.4, -178.8], [-137.4, -80.8], [-139.4, -10.8], [-139.4, 46.7], [-135.9, 53.2]];
    const [gx, gz] = DK.daehanmun;
    let chunk: [P2, P2][] = [];
    const flush = () => {
      if (!chunk.length) return;
      const segs = chunk;
      chunk = [];
      placeBuilt(g, 0, 0, 0, (b) => {
        for (const [a, c] of segs) {
          const len = Math.hypot(c[0] - a[0], c[1] - a[1]);
          const ry = Math.atan2(-(c[1] - a[1]), c[0] - a[0]);
          b.box(len + 0.4, 1.4, 1.0, kit.m.ashlar, (a[0] + c[0]) / 2, 0, (a[1] + c[1]) / 2, ry, [len / 2.4, 0.6]);
          tiledWall(kit, b, V(a[0], 1.4, a[1]), V(c[0], 1.4, c[1]), 1.6, 0.8, kit.m.granite);
        }
      });
    };
    let bx0 = Infinity, bx1 = -Infinity, bz0 = Infinity, bz1 = -Infinity;
    for (let i = 0; i < WALL.length; i++) {
      const a = WALL[i], c = WALL[(i + 1) % WALL.length];
      if (Math.hypot((a[0] + c[0]) / 2 - gx, (a[1] + c[1]) / 2 - gz) < 11.5) continue; // 대한문
      bx0 = Math.min(bx0, a[0], c[0]);
      bx1 = Math.max(bx1, a[0], c[0]);
      bz0 = Math.min(bz0, a[1], c[1]);
      bz1 = Math.max(bz1, a[1], c[1]);
      if (bx1 - bx0 > 120 || bz1 - bz0 > 120) {
        flush();
        bx0 = Math.min(a[0], c[0]);
        bx1 = Math.max(a[0], c[0]);
        bz0 = Math.min(a[1], c[1]);
        bz1 = Math.max(a[1], c[1]);
      }
      chunk.push([a, c]);
    }
    flush();
  }
  // 나무 (사진: 담 안쪽 둘레·대한문 쪽 마당·석어당 뒤 숲)
  {
    const sm = stoneMats(kit, night);
    const r = rng(77);
    const spots: P2[] = [];
    for (let x = -88; x <= 120; x += 15) spots.push([x, 86 - (x > 40 ? 0 : (40 - x) * 0.09)]);
    for (let z = -60; z <= 50; z += 14) spots.push([-133, z]);
    for (let x = -20; x <= 60; x += 13) spots.push([x, -86 - Math.max(0, -x) * 0.25]);
    spots.push([80, 55], [95, 62], [108, 50], [88, 30], [110, 20], [125, 40], [140, 0], [138, -40], [120, -65], [95, -70], [-60, 20], [-62, 40], [-64, 60], [-104, -36], [-56, -36], [-108, 4], [10, 30], [16, 50], [-100, 60]);
    placeBuilt(g, 0, 0, 0, (b) => {
      spots.forEach(([x, z], i) => {
        const jx = x + (r() - 0.5) * 4, jz = z + (r() - 0.5) * 4;
        if (clears.some(([cx, cz, rr]) => Math.hypot(jx - cx, jz - cz) < rr + 3)) return;
        if (Math.abs(jx + 26) < 33 && jz > 10 && jz < 66) return; // 중화전 마당
        bigTree(b, sm.bark, sm.leaf, jx, jz, 9 + r() * 5, 5 + r() * 2.5, 100 + i);
      });
    });
  }
  const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.22, 2.8, 8), new THREE.MeshStandardMaterial({ color: "#dff4ff", transparent: true, opacity: 0.55, roughness: 0.1 }));
  jet.position.set(-82, 5.6, -17);
  g.add(jet);
  const inBox = (x: number, z: number) => clears.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r + 2);
  return {
    group: g,
    ready: Promise.all(readies).then(() => undefined),
    keep: [140, 92],
    clears,
    walk: [[-40, 18, -14, 60, 0.12], [-12, -48, 20, -28, 0.07], [40, 30, 120, 40, 0.02], [-100, -30, -62, -4, 0.08]],
    path: 0,
    cam: { yaw: 0.35, dist: 0.62, lift: 0.55 },
    noTree: (x, z) => inBox(x, z) || (Math.abs(x + 26) < 34 && z > 8 && z < 64),
    update: (t) => jet.scale.set(1, 0.9 + 0.12 * Math.sin(t * 5), 1),
  };
}

// ═════════════════ DDP 동대문디자인플라자 (OSM 건물 윤곽 그대로) ═════════════════
// 핀(37.5665, 127.0092) 기준 [동, 남] m. 예전 모형은 콩팥 모양 덩어리를 핀에 놓아 실제 건물 자리와 어긋났음.
// 실제: 은빛 알루미늄 판으로 덮인 휘어진 한 덩어리(높이 약 20~29m), 벽이 둥글게 지붕으로 이어짐, 지붕 일부는 잔디.
const DDP: P2[] = [[-50.8, 21.5], [-50.8, 26.0], [-48.8, 36.0], [-43.3, 44.0], [-32.8, 55.0], [-20.3, 64.5], [-11.8, 69.5], [-2.8, 72.5], [1.7, 73.5], [11.2, 74.0], [23.7, 72.5], [31.2, 70.5], [45.7, 65.0], [114.7, 34.5], [129.7, 25.0], [133.7, 20.5], [134.2, 15.5], [132.7, 11.5], [127.7, 4.5], [123.2, 2.5], [17.7, 12.0], [15.7, 12.0], [14.7, 10.5], [14.7, 9.0], [16.2, 7.5], [68.2, -20.0], [74.7, -26.0], [80.7, -33.5], [85.2, -42.0], [88.2, -51.0], [89.7, -60.0], [90.7, -69.5], [90.7, -152.0], [79.7, -190.0], [77.7, -194.0], [74.7, -197.5], [70.2, -199.5], [65.7, -199.5], [61.2, -198.0], [57.2, -195.5], [54.2, -191.5], [47.7, -181.5], [42.2, -170.0], [19.2, -85.0], [19.2, -80.5], [20.7, -76.5], [23.7, -73.0], [32.7, -65.5], [33.7, -64.0], [33.2, -63.0], [32.2, -62.0], [28.7, -61.0], [10.7, -56.5], [2.2, -53.0], [-5.3, -48.5], [-12.8, -42.0], [-19.8, -35.0], [-35.8, -13.0], [-42.3, -3.5], [-49.3, 11.5]];

function inPoly(x: number, z: number, p: P2[]) {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [xi, zi] = p[i], [xj, zj] = p[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
}

/** DDP 알루미늄 판 (크기가 조금씩 다른 판 + 작은 구멍 점 무늬) */
function ddpPanelTex() {
  return ctex(256, 256, (x) => {
    const r = rng(21);
    for (let j = 0; j < 8; j++)
      for (let i = 0; i < 16; i++) {
        const l = 192 + r() * 34;
        x.fillStyle = `rgb(${l},${l + 2},${l + 6})`;
        x.fillRect(i * 16, j * 32, 15, 31);
        if (r() < 0.35) {
          x.fillStyle = "rgba(90,96,104,0.35)";
          for (let k = 0; k < 10; k++) x.fillRect(i * 16 + 2 + (k % 4) * 3.5, j * 32 + 4 + Math.floor(k / 4) * 8, 1.6, 1.6);
        }
      }
  });
}
/** DDP 밤에 판 사이로 새는 빛 */
function ddpLitTex() {
  return ctex(256, 256, (x, w, h) => {
    x.fillStyle = "#000";
    x.fillRect(0, 0, w, h);
    const r = rng(22);
    for (let j = 0; j < 8; j++)
      for (let i = 0; i < 16; i++)
        if (r() < 0.16) {
          x.fillStyle = "#fff1d0";
          x.fillRect(i * 16, j * 32, 15, 31);
        }
  });
}

function ddpReal(night: boolean): DioModel {
  const kit = makeKit(night);
  const panelT = ddpPanelTex();
  const alu = kit.M("#ffffff", panelT, { roughness: 0.3, metalness: 0.6, ...(night ? { emissive: new THREE.Color("#ffe9c4"), emissiveMap: ddpLitTex(), emissiveIntensity: 0.45 } : {}) });
  const { group, ready } = lmGroup("ddp", night, [-50.8, -199.5, 134.2, 74, 23.2], ddpOld, () => undefined, { GB_alu: alu });
  const clears: [number, number, number][] = [];
  for (let x = -40; x <= 130; x += 18) for (let z = -195; z <= 70; z += 18) if (inPoly(x, z, DDP)) clears.push([x, z, 16]);
  return {
    group,
    ready,
    keep: [100, 120],
    clears,
    walk: [[-60, 30, -54, 80, 0.1], [95, -150, 101, -60, 0.1], [20, 78, 110, 84, 0.1]],
    path: 0,
    cam: { yaw: 0.9, dist: 0.7, lift: 0.5 },
    noTree: (x, z) => inPoly(x, z, DDP) || Math.hypot(x - 40, z + 40) < 40,
  };
}

/** 예전 three.js 모형 (glb를 받지 못할 때) */
function ddpOld(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  // 알루미늄 판: 크기가 조금씩 다른 판 + 작은 구멍 점 무늬, 밤엔 판 사이로 새는 빛
  const panelT = ddpPanelTex();
  const litT = ddpLitTex();
  const alu = kit.M("#ffffff", panelT, { roughness: 0.3, metalness: 0.6, ...(night ? { emissive: new THREE.Color("#ffe9c4"), emissiveMap: litT, emissiveIntensity: 0.45 } : {}) });
  const grass = kit.M("#73a853", undefined, { roughness: 1 });
  const bev = 7.5, H = 24;
  const shape = new THREE.Shape(DDP.map(([x, z]) => new THREE.Vector2(x, -z)));
  const body = new THREE.ExtrudeGeometry(shape, { depth: H - bev * 2, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelOffset: -bev, bevelSegments: 6, curveSegments: 4 });
  body.rotateX(-Math.PI / 2);
  body.translate(0, bev * 0.55, 0);
  // 높이를 물결처럼: 가운데(남쪽 큰 덩어리)가 높고 끝으로 갈수록 낮아짐
  const bp = body.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < bp.count; i++) {
    const x = bp.getX(i), y = bp.getY(i), z = bp.getZ(i);
    if (y < 3) continue;
    const d = Math.hypot(x - 45, (z + 20) * 0.8);
    const k = 1.12 - 0.0028 * d + 0.04 * Math.sin(x / 23 + z / 31);
    bp.setY(i, 3 + (y - 3) * k);
  }
  body.computeVertexNormals();
  scaleUV(body, 1 / 7, 1 / 7);
  b.add(body, alu);
  // 지붕 잔디 (북쪽 긴 덩어리 위 걷는 언덕)
  const roofShape = new THREE.Shape([[66, -150], [84, -150], [84, -78], [72, -58], [58, -66], [52, -110]].map(([x, z]) => new THREE.Vector2(x, -z)));
  const rg = new THREE.ShapeGeometry(roofShape, 4);
  rg.rotateX(-Math.PI / 2);
  const rpos = rg.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < rpos.count; i++) rpos.setY(i, 0);
  rg.translate(0, 0, 0);
  const grassTop = new THREE.Mesh(rg, grass);
  // 지붕 높이에 맞춰 올림 (위 물결과 같은 식)
  const gp = grassTop.geometry.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < gp.count; i++) {
    const x = gp.getX(i), z = gp.getZ(i);
    const d = Math.hypot(x - 45, (z + 20) * 0.8);
    const k = 1.12 - 0.0028 * d + 0.04 * Math.sin(x / 23 + z / 31);
    gp.setY(i, 3 + (H + bev * 0.55 - 3) * k + 0.25);
  }
  grassTop.geometry.computeVertexNormals();
  g.add(grassTop);
  // 1층 유리 입구 (안쪽 오목한 면 두 곳)
  const glass = kit.M("#2c3a44", undefined, { roughness: 0.15, metalness: 0.5, ...(night ? { emissive: new THREE.Color("#ffd9a0"), emissiveIntensity: 0.5 } : {}) });
  b.box(16, 4.2, 0.6, glass, 2, 0, -50.5, 0.55);
  b.box(14, 4.2, 0.6, glass, 30, 0, 11.5, -0.1);
  b.build(g);
  const clears: [number, number, number][] = [];
  for (let x = -40; x <= 130; x += 18) for (let z = -195; z <= 70; z += 18) if (inPoly(x, z, DDP)) clears.push([x, z, 16]);
  return {
    group: g,
    keep: [100, 120],
    clears,
    walk: [[-60, 30, -54, 80, 0.1], [95, -150, 101, -60, 0.1], [20, 78, 110, 84, 0.1]],
    path: 0,
    cam: { yaw: 0.9, dist: 0.7, lift: 0.5 },
    noTree: (x, z) => inPoly(x, z, DDP) || Math.hypot(x - 40, z + 40) < 40,
  };
}

export const BUILD9: Record<string, (night: boolean) => DioModel> = {
  t132642: shinsegaeMain, // 신세계백화점 본점 (관광공사 장소)
  ddp: ddpReal, // DDP: OSM 윤곽 그대로 (예전 콩팥 덩어리 대신)
  deoksugung: deoksugungPalace, // 덕수궁: OSM 전각 자리대로 (예전 석조전 하나짜리 모형 대신)
};
