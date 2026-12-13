import * as THREE from "three";
import { DECO_COLORS, type ShopDeco } from "@/lib/shopDeco";
import { buildClassicAvatar } from "./avatar3d";

/**
 * 가맹점 꾸미기 모형 (앞 = +z). 크기는 실제보다 약간 크게 (폭 ~12m).
 * update(t, night): 풍선 흔들림, 깃발 펄럭임, 밤에 전구·간판 불빛.
 */
export interface ShopModel {
  group: THREE.Group;
  height: number;
  update: (t: number, night: boolean) => void;
}

const col = (i: number) => DECO_COLORS[(i + DECO_COLORS.length) % DECO_COLORS.length];
const mat = (c: string, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, flatShading: true, ...o });
function box(w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  o.position.set(x, y + h / 2, z);
  o.castShadow = true;
  o.receiveShadow = true;
  return o;
}

/** 간판 글자를 그린 텍스처 */
function signTexture(text: string, bg: string) {
  const cv = document.createElement("canvas");
  cv.width = 512;
  cv.height = 128;
  const g = cv.getContext("2d")!;
  g.fillStyle = bg;
  g.fillRect(0, 0, 512, 128);
  g.strokeStyle = "rgba(0,0,0,0.25)";
  g.lineWidth = 10;
  g.strokeRect(5, 5, 502, 118);
  const light = new THREE.Color(bg).getHSL({ h: 0, s: 0, l: 0 }).l > 0.6;
  g.fillStyle = light ? "#2b2118" : "#ffffff";
  g.textAlign = "center";
  g.textBaseline = "middle";
  let size = 78;
  g.font = `900 ${size}px system-ui, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif`;
  while (g.measureText(text).width > 470 && size > 30) {
    size -= 4;
    g.font = `900 ${size}px system-ui, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif`;
  }
  g.fillText(text, 256, 68);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildShop(d: ShopDeco): ShopModel {
  const g = new THREE.Group();
  const wall = mat(col(d.wall));
  const roof = mat(col(d.roof));
  const anims: ((t: number, night: boolean) => void)[] = [];
  let H = 8;
  let front = 4.6; // 앞면 z

  // ── 건물
  if (d.style === "shop" || d.style === "cafe") {
    g.add(box(11, 7, 9, wall));
    g.add(box(11.6, 0.8, 9.6, roof, 0, 7));
    // 유리창·문
    const glass = mat("#bfe3f5", { roughness: 0.2, metalness: 0.2, emissive: "#ffd98a", emissiveIntensity: 0 });
    g.add(box(6, 3.6, 0.2, glass, -1.8, 1, front), box(2.2, 4.4, 0.2, mat("#6d4c41"), 3.6, 0, front));
    anims.push((_, n) => (glass.emissiveIntensity = n ? 0.9 : 0));
    H = 8.5;
  } else if (d.style === "tower") {
    g.add(box(12, 13, 10, wall));
    g.add(box(12.6, 0.8, 10.6, roof, 0, 13));
    const glass = mat("#9fd3f0", { roughness: 0.15, metalness: 0.4, emissive: "#ffe0a0", emissiveIntensity: 0 });
    g.add(box(10.5, 3.5, 0.2, glass, 0, 1, 5.1), box(10.5, 3.5, 0.2, glass, 0, 7.5, 5.1));
    anims.push((_, n) => (glass.emissiveIntensity = n ? 0.8 : 0));
    front = 5.1;
    H = 14.5;
  } else if (d.style === "hanok") {
    g.add(box(11, 1, 8, mat("#cfc6b4")));
    g.add(box(10, 4.2, 7, wall, 0, 1));
    const r = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 7.6, 3.4, 4, 1), roof);
    r.rotation.y = Math.PI / 4;
    r.scale.set(1.25, 1, 0.85);
    r.position.y = 6.9;
    r.castShadow = true;
    g.add(r);
    for (const x of [-4.6, -1.5, 1.5, 4.6]) g.add(box(0.5, 4.2, 0.5, mat("#8b5a2b"), x, 1, 3.6));
    const door = mat("#f3e7cf", { emissive: "#ffcf7a", emissiveIntensity: 0 });
    g.add(box(2.6, 3.2, 0.2, door, 0, 1, 3.55));
    anims.push((_, n) => (door.emissiveIntensity = n ? 0.7 : 0));
    front = 3.6;
    H = 8.8;
  } else {
    // 포장마차: 천막 + 바 테이블
    g.add(box(10, 1.1, 3, mat("#9e7b5b"), 0, 0, 1.5));
    const tent = new THREE.Mesh(new THREE.CylinderGeometry(6, 6, 11, 16, 1, true, 0, Math.PI), mat(col(d.roof), { side: THREE.DoubleSide, transparent: true, opacity: 0.85, emissive: col(d.roof), emissiveIntensity: 0 }));
    tent.rotation.z = Math.PI / 2;
    tent.scale.set(1, 1, 0.65);
    tent.position.set(0, 1.2, 0);
    g.add(tent);
    const tm = tent.material as THREE.MeshStandardMaterial;
    anims.push((_, n) => (tm.emissiveIntensity = n ? 0.55 : 0));
    for (const x of [-3, 0, 3]) g.add(box(0.8, 1.8, 0.8, mat("#4a4a4a"), x, 0, 4.2));
    front = 3;
    H = 7.5;
  }

  // ── 차양 (줄무늬)
  if (d.awning >= 0 && d.style !== "stall" && d.style !== "hanok") {
    const stripes = 6, w = 10.5 / stripes;
    for (let i = 0; i < stripes; i++) {
      const s = box(w, 0.25, 2.4, mat(i % 2 ? "#ffffff" : col(d.awning)), -5.25 + w * (i + 0.5), 4.8, front + 1.1);
      s.rotation.x = 0.28;
      g.add(s);
    }
  }

  // ── 간판
  if (d.sign.trim()) {
    const tex = signTexture(d.sign.trim(), col(d.signColor));
    const sm = new THREE.MeshStandardMaterial({ map: tex, emissive: "#ffffff", emissiveMap: tex, emissiveIntensity: 0.15, roughness: 0.6 });
    const sign = new THREE.Mesh(new THREE.BoxGeometry(8.4, 2.1, 0.35), [mat(col(d.signColor)), mat(col(d.signColor)), mat(col(d.signColor)), mat(col(d.signColor)), sm, mat(col(d.signColor))]);
    const y = d.style === "tower" ? 11.2 : d.style === "hanok" ? 5.6 : d.style === "stall" ? 6.4 : 5.9;
    sign.position.set(0, y, front + (d.style === "stall" ? 0.5 : 0.25));
    sign.castShadow = true;
    g.add(sign);
    anims.push((_, n) => (sm.emissiveIntensity = n ? 0.9 : 0.15));
  }

  // ── 소품
  const has = (p: string) => d.props.includes(p as ShopDeco["props"][number]);
  if (has("plants")) {
    for (const x of [-5.6, 5.6]) {
      g.add(box(1.3, 1.1, 1.3, mat("#b5651d"), x, 0, front + 1.2));
      const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(1.1, 0), mat("#4cc76a"));
      leaf.position.set(x, 2, front + 1.2);
      leaf.castShadow = true;
      g.add(leaf);
    }
  }
  if (has("board")) {
    const b = box(1.6, 2.4, 0.2, mat("#2f3542"), -3.5, 0, front + 3);
    b.rotation.x = -0.15;
    g.add(b, box(1.3, 1.6, 0.05, mat("#fff4e0"), -3.5, 0.5, front + 3.15));
  }
  if (has("bench")) {
    g.add(box(3.2, 0.3, 1, mat("#8d6e63"), 3.2, 1, front + 3), box(0.3, 1, 0.8, mat("#5d4037"), 2, 0, front + 3), box(0.3, 1, 0.8, mat("#5d4037"), 4.4, 0, front + 3));
  }
  if (has("balloon")) {
    const bg = new THREE.Group();
    bg.position.set(5.8, 0, front + 1.5);
    const colors = ["#ff5a5f", "#ffe14d", "#4d96ff"];
    colors.forEach((cc, i) => {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.9, 14, 10), mat(cc, { flatShading: false, roughness: 0.3 }));
      b.position.set((i - 1) * 0.9, 9 + (i % 2) * 0.8, 0);
      b.scale.y = 1.2;
      const s = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 8.5, 3), mat("#888"));
      s.position.set((i - 1) * 0.45, 4.6, 0);
      s.rotation.z = (i - 1) * -0.1;
      bg.add(b, s);
    });
    g.add(bg);
    anims.push((t) => (bg.rotation.z = Math.sin(t * 1.4) * 0.06));
  }
  if (has("flag")) {
    const pole = box(0.25, 10, 0.25, mat("#cccccc"), -6.2, 0, front + 0.5);
    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(3, 1.8, 6, 1), mat(col(d.signColor), { side: THREE.DoubleSide, flatShading: false }));
    cloth.position.set(-4.65, 8.9, front + 0.5);
    g.add(pole, cloth);
    const pos = cloth.geometry.attributes.position;
    const base = Float32Array.from(pos.array as Float32Array);
    anims.push((t) => {
      for (let i = 0; i < pos.count; i++) {
        const x = base[i * 3];
        pos.setZ(i, Math.sin(t * 5 + x * 1.6) * 0.25 * ((x + 1.5) / 3));
      }
      pos.needsUpdate = true;
    });
  }
  if (has("lights")) {
    const N = 14;
    const bulbs: THREE.MeshStandardMaterial[] = [];
    for (let i = 0; i < N; i++) {
      const x = -5.5 + (11 * i) / (N - 1);
      const y = 5.2 - Math.sin((i / (N - 1)) * Math.PI) * 0.8 + (d.style === "tower" ? 1 : 0);
      const m = mat(["#ffd43b", "#ff8787", "#74c0fc", "#8ce99a"][i % 4], { emissive: ["#ffd43b", "#ff8787", "#74c0fc", "#8ce99a"][i % 4], emissiveIntensity: 0.1, flatShading: false });
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), m);
      b.position.set(x, y, front + 0.6);
      g.add(b);
      bulbs.push(m);
    }
    anims.push((t, n) => bulbs.forEach((m, i) => (m.emissiveIntensity = n ? 1.4 + Math.sin(t * 3 + i) * 0.5 : 0.1)));
  }

  // ── 마스코트
  if (d.mascot !== "none") {
    const a = buildClassicAvatar({
      name: "", skin: 1, hair: "short", hairColor: 0, eyes: "happy",
      outfit: d.mascot === "staff" ? "tee" : "tee", outfitColor: d.staffColor, hat: d.mascot === "staff" ? "cap" : "none",
      acc: "none", pet: d.mascot === "staff" ? "none" : d.mascot,
    });
    if (d.mascot !== "staff") a.group.children[0].visible = false; // 사람(몸)은 숨기고 반려동물만
    a.group.scale.setScalar(2.2);
    a.group.position.set(1.5, 0, front + 2.6);
    g.add(a.group);
    anims.push((t) => a.update(t, 0));
  }

  return {
    group: g,
    height: H,
    update: (t, night) => anims.forEach((f) => f(t, night)),
  };
}
