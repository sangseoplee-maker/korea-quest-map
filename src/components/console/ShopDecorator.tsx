"use client";

import { IcoText } from "../Ico";
import { useEffect, useRef, useState } from "react";
import { saveDeco, type Merchant } from "@/lib/biz";
import { OUTFIT_COLORS } from "@/lib/avatar";
import {
  cleanDeco, DECO_COLORS, decoFor, MASCOT_LABEL, SHOP_PROP_LABEL, SHOP_PROPS, SHOP_STYLE_LABEL, SHOP_STYLES,
  type ShopDeco, type ShopProp,
} from "@/lib/shopDeco";
import c from "./console.module.css";

/** 🎨 내 가게 꾸미기: 빙글빙글 도는 미리보기 + 고르기. 저장하면 지도에 바로 반영 */
export default function ShopDecorator({ m, onSaved }: { m: Merchant; onSaved: () => void }) {
  const [d, setD] = useState<ShopDeco>(() => cleanDeco(m.deco) ?? decoFor(m.category, m.name.ko || m.biz_name));
  const [night, setNight] = useState(false);
  const [msg, setMsg] = useState("");
  const host = useRef<HTMLDivElement>(null);
  const api = useRef<{ set: (x: ShopDeco) => void; night: (n: boolean) => void } | null>(null);
  const first = useRef(d);

  useEffect(() => {
    let raf = 0;
    let dead = false;
    let cleanup = () => {};
    Promise.all([import("three"), import("@/components/map/shop3d")]).then(([THREE, { buildShop }]) => {
      if (dead || !host.current) return;
      const W = Math.min(360, host.current.clientWidth || 360), H = 260;
      const r = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      r.setSize(W, H);
      r.toneMapping = THREE.NeutralToneMapping;
      r.shadowMap.enabled = true;
      host.current.appendChild(r.domElement);
      const scene = new THREE.Scene();
      const hemi = new THREE.HemisphereLight("#ffffff", "#b8a98c", 1.5);
      const sun = new THREE.DirectionalLight("#fff4e0", 2.4);
      sun.position.set(12, 25, 18);
      sun.castShadow = true;
      scene.add(hemi, sun);
      const ground = new THREE.Mesh(new THREE.CircleGeometry(16, 40), new THREE.MeshStandardMaterial({ color: "#e8dcc4" }));
      ground.rotation.x = -Math.PI / 2;
      ground.receiveShadow = true;
      scene.add(ground);
      const cam = new THREE.PerspectiveCamera(32, W / H, 0.5, 200);
      cam.position.set(16, 16, 30);
      cam.lookAt(0, 4.5, 0);
      let model = buildShop(first.current);
      const pivot = new THREE.Group();
      pivot.add(model.group);
      scene.add(pivot);
      let isNight = false;
      const dispose = (o: import("three").Object3D) =>
        o.traverse((x) => {
          const mesh = x as import("three").Mesh;
          if (!mesh.isMesh) return;
          mesh.geometry.dispose();
          (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).forEach((mm) => {
            (mm as import("three").MeshStandardMaterial).map?.dispose();
            mm.dispose();
          });
        });
      api.current = {
        set: (x) => {
          pivot.remove(model.group);
          dispose(model.group);
          model = buildShop(x);
          pivot.add(model.group);
        },
        night: (n) => {
          isNight = n;
          hemi.intensity = n ? 0.35 : 1.5;
          sun.intensity = n ? 0.25 : 2.4;
          scene.background = n ? new THREE.Color("#1b1f3a") : null;
        },
      };
      const tick = (now: number) => {
        raf = requestAnimationFrame(tick);
        const t = now / 1000;
        pivot.rotation.y = Math.sin(t * 0.4) * 0.6;
        model.update(t, isNight);
        r.render(scene, cam);
      };
      raf = requestAnimationFrame(tick);
      cleanup = () => {
        dispose(scene);
        r.dispose();
        r.domElement.remove();
      };
    });
    return () => {
      dead = true;
      cancelAnimationFrame(raf);
      cleanup();
      api.current = null;
    };
  }, []);

  const set = (p: Partial<ShopDeco>) => {
    const next = { ...d, ...p };
    setD(next);
    api.current?.set(next);
  };
  const toggleProp = (p: ShopProp) => set({ props: d.props.includes(p) ? d.props.filter((x) => x !== p) : [...d.props, p] });
  const sw = (key: "wall" | "roof" | "awning" | "signColor" | "staffColor", allowNone = false, colors: string[] = DECO_COLORS) => (
    <div className={c.row} style={{ marginTop: 4, gap: 5 }}>
      {allowNone && (
        <button className={c.btn} style={{ padding: "3px 8px", outline: d[key] === -1 ? "3px solid #ff6b6b" : undefined }} onClick={() => set({ [key]: -1 })}>
          없음
        </button>
      )}
      {colors.map((col, i) => (
        <button
          key={col}
          aria-label={col}
          onClick={() => set({ [key]: i })}
          style={{ width: 24, height: 24, borderRadius: "50%", background: col, border: "2px solid rgba(0,0,0,.15)", outline: d[key] === i ? "3px solid #ff6b6b" : undefined, outlineOffset: 1, cursor: "pointer" }}
        />
      ))}
    </div>
  );

  return (
    <div className={c.card} style={{ background: "#fffaf0", marginTop: 10 }}>
      <div className={c.split}>
        <b>🎨 내 가게 꾸미기</b>
        <button
          className={c.btn}
          onClick={() => {
            setNight(!night);
            api.current?.night(!night);
          }}
        >
          {night ? "☀️ 낮으로" : "🌙 밤에 보기"}
        </button>
      </div>
      <p className={c.hint}>지도 위에 이 모습으로 보여요. 저장하면 바로 반영돼요. 간판은 짧고 또렷하게 (최대 10자).</p>
      <div className={c.split} style={{ alignItems: "flex-start" }}>
        <div ref={host} style={{ width: 360, maxWidth: "100%", height: 260, borderRadius: 14, overflow: "hidden", background: "linear-gradient(#cfeaff,#fff6e3)" }} />
        <div style={{ flex: 1, minWidth: 240 }}>
          <div className={c.field}>
            건물 모양
            <div className={c.row} style={{ marginTop: 4, gap: 5 }}>
              {SHOP_STYLES.map((st) => (
                <button key={st} className={d.style === st ? c.btnPrimary : c.btn} onClick={() => set({ style: st })}>
                  <IcoText text={SHOP_STYLE_LABEL[st]} />
                </button>
              ))}
            </div>
          </div>
          <label className={c.field} style={{ marginTop: 8 }}>
            간판 글자
            <input value={d.sign} maxLength={10} onChange={(e) => set({ sign: e.target.value })} />
          </label>
        </div>
      </div>
      <div className={c.grid} style={{ marginTop: 10 }}>
        <div className={c.field}>
          벽 색{sw("wall")}
        </div>
        <div className={c.field}>
          지붕·천막 색{sw("roof")}
        </div>
        <div className={c.field}>
          차양{sw("awning", true)}
        </div>
        <div className={c.field}>
          간판·깃발 색{sw("signColor")}
        </div>
      </div>
      <div className={c.field} style={{ marginTop: 10 }}>
        가게 앞 소품
        <div className={c.row} style={{ marginTop: 4, gap: 5 }}>
          {SHOP_PROPS.map((p) => (
            <button key={p} className={d.props.includes(p) ? c.btnPrimary : c.btn} onClick={() => toggleProp(p)}>
              {SHOP_PROP_LABEL[p]}
            </button>
          ))}
        </div>
      </div>
      <div className={c.field} style={{ marginTop: 10 }}>
        마스코트
        <div className={c.row} style={{ marginTop: 4, gap: 5 }}>
          {(Object.keys(MASCOT_LABEL) as ShopDeco["mascot"][]).map((k) => (
            <button key={k} className={d.mascot === k ? c.btnPrimary : c.btn} onClick={() => set({ mascot: k })}>
              {MASCOT_LABEL[k]}
            </button>
          ))}
        </div>
        {d.mascot === "staff" && <div style={{ marginTop: 4 }}>직원 유니폼 색{sw("staffColor", false, OUTFIT_COLORS)}</div>}
      </div>
      <div className={c.row}>
        <button
          className={c.btnPrimary}
          onClick={async () => {
            const e = await saveDeco(m.id, d);
            setMsg(e ? `저장 실패: ${e}` : "✅ 저장했어요. 지도에 바로 반영돼요.");
            if (!e) onSaved();
          }}
        >
          저장
        </button>
        <button className={c.btn} onClick={() => set(decoFor(m.category, m.name.ko || m.biz_name))}>
          업종 추천 모습으로
        </button>
      </div>
      {msg && <p className={c.hint}>{msg}</p>}
    </div>
  );
}
