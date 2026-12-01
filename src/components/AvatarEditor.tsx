"use client";

import { useEffect, useRef } from "react";
import {
  ACCS, EYES, HAIR_COLORS, HAIRS, HATS, OPTION_LABEL, OUTFIT_COLORS, OUTFITS, PETS, SKINS, randomLook,
  type AvatarLook,
} from "@/lib/avatar";
import type { Locale } from "@/lib/i18n";
import s from "./QuestMap.module.css";

export interface AvatarLabels {
  title: string; name: string; skin: string; hair: string; hairColor: string; eyes: string; outfit: string;
  outfitColor: string; hat: string; acc: string; pet: string; random: string; done: string; myLoc: string;
  privacy: string; close: string; share: string; shareHint: string;
}

/** 아바타 꾸미기: 위에 빙글빙글 도는 미리보기, 아래에 고르기 */
export default function AvatarEditor({
  look, locale, labels, onChange, onClose, onLocate, share, onShare,
}: {
  share?: boolean; // undefined면 공유 기능 없음
  onShare: (on: boolean) => void;
  look: AvatarLook;
  locale: Locale;
  labels: AvatarLabels;
  onChange: (l: AvatarLook) => void;
  onClose: () => void;
  onLocate: () => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const api = useRef<{ set: (l: AvatarLook) => void; hop: () => void } | null>(null);
  const lookRef = useRef(look);

  // 미리보기 (three.js는 열 때만 불러옴)
  useEffect(() => {
    let raf = 0;
    let dead = false;
    let cleanup = () => {};
    Promise.all([import("three"), import("./map/avatar3d")]).then(([THREE, { buildAvatar }]) => {
      if (dead || !host.current) return;
      const W = 150, H = 150;
      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(W, H);
      renderer.toneMapping = THREE.NeutralToneMapping;
      host.current.appendChild(renderer.domElement);
      const scene = new THREE.Scene();
      scene.add(new THREE.HemisphereLight("#ffffff", "#c9b99a", 1.6));
      const sun = new THREE.DirectionalLight("#fff4e0", 2.2);
      sun.position.set(2, 4, 3);
      scene.add(sun);
      const cam = new THREE.PerspectiveCamera(30, W / H, 0.1, 50);
      cam.position.set(0, 1.6, 5.6);
      cam.lookAt(0, 1.05, 0);
      let model = buildAvatar(lookRef.current);
      scene.add(model.group);
      const dispose = (o: import("three").Object3D) =>
        o.traverse((m) => {
          const mesh = m as import("three").Mesh;
          if (!mesh.isMesh) return;
          mesh.geometry.dispose();
          (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).forEach((x) => x.dispose());
        });
      api.current = {
        set: (l) => {
          const rot = model.group.rotation.y;
          scene.remove(model.group);
          dispose(model.group);
          model = buildAvatar(l);
          model.group.rotation.y = rot;
          scene.add(model.group);
          model.hop();
        },
        hop: () => model.hop(),
      };
      const tick = (now: number) => {
        raf = requestAnimationFrame(tick);
        const t = now / 1000;
        model.group.rotation.y = Math.sin(t * 0.6) * 0.7;
        model.update(t, 0);
        renderer.render(scene, cam);
      };
      raf = requestAnimationFrame(tick);
      cleanup = () => {
        dispose(model.group);
        renderer.dispose();
        renderer.domElement.remove();
      };
    });
    return () => {
      dead = true;
      cancelAnimationFrame(raf);
      cleanup();
      api.current = null;
    };
  }, []);

  const set = (patch: Partial<AvatarLook>) => {
    const next = { ...look, ...patch };
    lookRef.current = next;
    api.current?.set(next);
    onChange(next);
  };

  const L = (k: string) => OPTION_LABEL[k]?.[locale] ?? k;
  const chips = <K extends keyof AvatarLook>(key: K, opts: readonly AvatarLook[K][]) => (
    <div className={s.avChips}>
      {opts.map((o) => (
        <button key={String(o)} className={look[key] === o ? s.on : ""} onClick={() => set({ [key]: o } as Partial<AvatarLook>)}>
          {L(String(o))}
        </button>
      ))}
    </div>
  );
  const swatches = (key: "skin" | "hairColor" | "outfitColor", colors: string[]) => (
    <div className={s.avSw}>
      {colors.map((c, i) => (
        <button
          key={c}
          aria-label={c}
          className={look[key] === i ? s.swOn : ""}
          style={{ background: c }}
          onClick={() => set({ [key]: i } as Partial<AvatarLook>)}
        />
      ))}
    </div>
  );

  return (
    <section className={`${s.hud} ${s.avatarPanel}`}>
      <button className={s.x} onClick={onClose} aria-label={labels.close}>
        ✕
      </button>
      <h4>🧑‍🎨 {labels.title}</h4>
      <div className={s.avTop}>
        <div ref={host} className={s.avPreview} onClick={() => api.current?.hop()} />
        <div className={s.avSide}>
          <label className={s.col}>
            <span>{labels.name}</span>
            <input value={look.name} maxLength={12} onChange={(e) => set({ name: e.target.value })} placeholder="🙂" />
          </label>
          <button className={s.wide} onClick={() => set(randomLook(look.name))}>
            🎲 {labels.random}
          </button>
          <button className={s.primary} onClick={onLocate}>
            📍 {labels.myLoc}
          </button>
        </div>
      </div>
      <div className={s.avRows}>
        <div><span>{labels.skin}</span>{swatches("skin", SKINS)}</div>
        <div><span>{labels.hair}</span>{chips("hair", HAIRS)}</div>
        <div><span>{labels.hairColor}</span>{swatches("hairColor", HAIR_COLORS)}</div>
        <div><span>{labels.eyes}</span>{chips("eyes", EYES)}</div>
        <div><span>{labels.outfit}</span>{chips("outfit", OUTFITS)}</div>
        <div><span>{labels.outfitColor}</span>{swatches("outfitColor", OUTFIT_COLORS)}</div>
        <div><span>{labels.hat}</span>{chips("hat", HATS)}</div>
        <div><span>{labels.acc}</span>{chips("acc", ACCS)}</div>
        <div><span>{labels.pet}</span>{chips("pet", PETS)}</div>
      </div>
      {share !== undefined && (
        <label className={s.shareRow}>
          <input type="checkbox" checked={share} onChange={(e) => onShare(e.target.checked)} />
          <span>
            {labels.share}
            <small>{labels.shareHint}</small>
          </span>
        </label>
      )}
      <small className={s.src}>🔒 {labels.privacy}</small>
      <button className={s.wide} onClick={onClose}>
        {labels.done}
      </button>
    </section>
  );
}
