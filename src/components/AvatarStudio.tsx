"use client";
// 아바타 고르기: 걸어보기에 나오는 진짜 사람 모습 그대로 크게 보면서 얼굴·머리·옷·소품을 고름.
// 내 정보(AccountPanel extra)와 아바타 꾸미기(AvatarEditor)가 같이 씀.
import { useEffect, useRef, useState } from "react";
import {
  ACCS, DEFAULT_LOOK, EYES, FACES, HAIRS_OF, HATS, OPTION_LABEL, OUTFIT_COLORS, OUTFITS, PETS, REAL_HAIR, SKINS, faceOf, hairFor, wearFace,
  type AvatarLook,
} from "@/lib/avatar";
import type { Locale } from "@/lib/i18n";
import type { Portrait, View } from "./map/street/portrait";
import s from "./AvatarStudio.module.css";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const photo = (id: string) => `${BASE}/street/me/p-${id}.webp?v=${process.env.NEXT_PUBLIC_BUILD_ID ?? "1"}`;

type Tab = "face" | "hair" | "wear" | "item" | "map";
const TX: Record<Locale, Record<Tab | "title" | "sub" | "open" | "f" | "m" | "all" | "tone" | "hairColor" | "color" | "hat" | "acc" | "eyes" | "pet" | "mapNote" | "body" | "close" | "hint" | "loading" | "fail" | "man" | "woman" | "fold", string>> = {
  ko: {
    title: "내 아바타", sub: "걸어보기에서 이 모습으로 걸어요", open: "머리·옷 꾸미기", face: "얼굴", hair: "머리", wear: "옷", item: "모자·소품", map: "지도 캐릭터",
    all: "전체", f: "여", m: "남", tone: "피부 톤", hairColor: "머리색", color: "옷 색", hat: "모자", acc: "소품", eyes: "눈", pet: "반려동물", mapNote: "지도 위 작은 캐릭터에만 보여요.",
    body: "전신", close: "얼굴 보기", hint: "끌면 돌아가요", loading: "불러오는 중…", fail: "이 기기에서는 미리보기를 띄울 수 없어요. 고른 모습은 저장돼요.", man: "남자 얼굴", woman: "여자 얼굴", fold: "접기",
  },
  en: {
    title: "My avatar", sub: "This is who walks the streets in Walk mode", open: "Hair & outfit", face: "Face", hair: "Hair", wear: "Outfit", item: "Hat & items", map: "Map figure",
    all: "All", f: "Women", m: "Men", tone: "Skin tone", hairColor: "Hair colour", color: "Colour", hat: "Hat", acc: "Item", eyes: "Eyes", pet: "Pet", mapNote: "Only for the small figure on the map.",
    body: "Full body", close: "Close-up", hint: "Drag to turn", loading: "Loading…", fail: "Preview isn't available on this device. Your choice is still saved.", man: "Man, face", woman: "Woman, face", fold: "Collapse",
  },
  zh: {
    title: "我的形象", sub: "街景漫步时以这个形象行走", open: "发型和服装", face: "脸型", hair: "发型", wear: "服装", item: "帽子·配饰", map: "地图小人",
    all: "全部", f: "女", m: "男", tone: "肤色", hairColor: "发色", color: "颜色", hat: "帽子", acc: "配饰", eyes: "眼睛", pet: "宠物", mapNote: "仅用于地图上的小人。",
    body: "全身", close: "面部特写", hint: "拖动可旋转", loading: "加载中…", fail: "此设备无法显示预览，但您的选择会保存。", man: "男性面孔", woman: "女性面孔", fold: "收起",
  },
  ja: {
    title: "マイアバター", sub: "「歩いてみる」ではこの姿で歩きます", open: "髪型・服を選ぶ", face: "顔", hair: "髪型", wear: "服", item: "帽子・小物", map: "地図キャラ",
    all: "すべて", f: "女性", m: "男性", tone: "肌の色", hairColor: "髪の色", color: "服の色", hat: "帽子", acc: "小物", eyes: "目", pet: "ペット", mapNote: "地図上の小さなキャラクターだけに表示されます。",
    body: "全身", close: "顔を見る", hint: "ドラッグで回転", loading: "読み込み中…", fail: "この端末ではプレビューを表示できません。選んだ姿は保存されます。", man: "男性の顔", woman: "女性の顔", fold: "閉じる",
  },
};
const TABS: Tab[] = ["face", "hair", "wear", "item", "map"];
const VIEW: Record<Tab, View> = { face: "face", hair: "face", wear: "body", item: "face", map: "face" };

/** 마지막으로 꾸민 모습의 작은 사진 (이 기기에만) */
const PIC = "kqm-avatar-pic";
const picKey = (l: AvatarLook) => [faceOf(l).id, l.skin, l.hair, l.hairColor, l.outfit, l.outfitColor, l.hat, l.acc].join();
function loadPic(l: AvatarLook): string | null {
  try {
    const v = JSON.parse(localStorage.getItem(PIC) || "null") as { k: string; u: string } | null;
    return v && v.k === picKey(l) && v.u.startsWith("data:image/") ? v.u : null;
  } catch {
    return null;
  }
}

function Live({ look, view, locale, onTap }: { look: AvatarLook; view: View; locale: Locale; onTap: () => void }) {
  const host = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null);
  const api = useRef<Portrait | null>(null);
  const now = useRef(look), v = useRef(view);
  const [st, setSt] = useState<"load" | "ok" | "fail">("load");
  const T = TX[locale];
  const wear = useRef<() => void>(() => {});

  useEffect(() => {
    let dead = false, off = () => {}, pic = 0;
    import("./map/street/portrait")
      .then(({ Portrait }) => {
        const el = host.current, c = canvas.current;
        if (dead || !el || !c) return;
        const p = (api.current = new Portrait(c));
        p.view = v.current;
        if (matchMedia("(prefers-reduced-motion: reduce)").matches) p.sway = false;
        const fit = () => p.size(el.clientWidth || 300, el.clientHeight || 300, Math.min(window.devicePixelRatio || 1, 2));
        fit();
        const ro = new ResizeObserver(fit);
        ro.observe(el);
        // 안 보일 때는 그리지 않음
        const io = new IntersectionObserver(([e]) => (e.isIntersecting && !document.hidden ? p.start() : p.stop()));
        io.observe(el);
        const vis = () => (document.hidden ? p.stop() : p.start());
        document.addEventListener("visibilitychange", vis);
        wear.current = () => {
          const l = now.current;
          p.wear(l)
            .then((ok) => {
              if (!ok || dead) return;
              setSt("ok");
              window.clearTimeout(pic);
              pic = window.setTimeout(() => {
                try {
                  localStorage.setItem(PIC, JSON.stringify({ k: picKey(l), u: p.shoot(176) }));
                } catch {}
              }, 500);
            })
            .catch(() => !dead && setSt("fail"));
        };
        wear.current();
        off = () => {
          window.clearTimeout(pic);
          document.removeEventListener("visibilitychange", vis);
          ro.disconnect();
          io.disconnect();
          p.dispose();
        };
      })
      .catch(() => !dead && setSt("fail"));
    return () => {
      dead = true;
      off();
      api.current = null;
      wear.current = () => {};
    };
  }, []);
  const key = picKey(look);
  useEffect(() => {
    now.current = look;
    wear.current();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 겉모습이 바뀔 때만 다시 입힘 (이름·반려동물은 상관없음)
  }, [key]);
  useEffect(() => {
    v.current = view;
    if (api.current) api.current.view = view;
  }, [view]);

  const drag = useRef<{ x: number; moved: boolean } | null>(null);
  return (
    <div
      ref={host}
      className={s.live}
      onPointerDown={(e) => {
        drag.current = { x: e.clientX, moved: false };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d) return;
        const dx = e.clientX - d.x;
        if (!d.moved && Math.abs(dx) < 5) return;
        d.moved = true;
        d.x = e.clientX;
        api.current?.turn(dx * 0.012);
      }}
      onPointerUp={() => {
        if (drag.current && !drag.current.moved) onTap();
        drag.current = null;
      }}
      onPointerCancel={() => (drag.current = null)}
    >
      <canvas ref={canvas} aria-hidden style={{ opacity: st === "ok" ? 1 : 0 }} />
      {/* eslint-disable-next-line @next/next/no-img-element -- 정적 내보내기라 next/image 최적화가 없음 */}
      {st !== "ok" && <img src={photo(faceOf(look).id)} alt="" draggable={false} />}
      <small className={s.tip}>{st === "load" ? T.loading : st === "fail" ? T.fail : T.hint}</small>
    </div>
  );
}

export default function AvatarStudio({ look, locale, onChange, card }: { look: AvatarLook | null; locale: Locale; onChange: (l: AvatarLook) => void; card?: boolean }) {
  const T = TX[locale];
  const l = look ?? DEFAULT_LOOK, f = faceOf(look);
  const [open, setOpen] = useState(!card); // 내 정보에서는 사진만 있다가 고르기 시작하면 펼침
  const [tab, setTab] = useState<Tab>("face");
  const [view, setView] = useState<View>("face");
  const [sex, setSex] = useState<"" | "f" | "m">("");
  const [pic] = useState(() => (typeof window === "undefined" ? null : loadPic(l)));
  const set = (p: Partial<AvatarLook>) => onChange({ ...l, face: f.id, hair: hairFor(f, l.hair), ...p });
  const go = (t: Tab) => {
    setTab(t);
    setView(VIEW[t]);
  };
  const L = (k: string) => OPTION_LABEL[k]?.[locale] ?? k;
  const chips = <K extends "hair" | "outfit" | "hat" | "acc" | "eyes" | "pet">(k: K, list: readonly AvatarLook[K][], on: AvatarLook[K] = l[k]) => (
    <div className={s.chips}>
      {list.map((o) => (
        <button type="button" key={o} className={on === o ? s.on : ""} aria-pressed={on === o} onClick={() => set({ [k]: o } as Partial<AvatarLook>)}>
          {L(o)}
        </button>
      ))}
    </div>
  );
  const swatches = (k: "skin" | "hairColor" | "outfitColor", colors: string[], label: string) => (
    <div className={s.sw}>
      {colors.map((c, i) => (
        <button type="button" key={c} style={{ background: c }} className={l[k] === i ? s.swOn : ""} aria-label={`${label} ${i + 1}`} aria-pressed={l[k] === i} onClick={() => set({ [k]: i })} />
      ))}
    </div>
  );
  const faces = (
    <div className={s.faces} role="group" aria-label={T.face}>
      {FACES.filter((x) => !sex || x.sex === sex).map((x) => (
        <button
          type="button"
          key={x.id}
          className={x.id === f.id && look ? s.faceOn : ""}
          aria-pressed={x.id === f.id && !!look}
          aria-label={`${x.sex === "m" ? T.man : T.woman} ${FACES.filter((y) => y.sex === x.sex).indexOf(x) + 1}`}
          onClick={() => {
            onChange(wearFace(l, x));
            setOpen(true);
            setView("face");
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- 정적 내보내기라 next/image 최적화가 없음 */}
          <img src={photo(x.id)} alt="" width={120} height={120} loading="lazy" draggable={false} />
        </button>
      ))}
    </div>
  );
  const filter = (
    <div className={s.chips}>
      {(["", "f", "m"] as const).map((k) => (
        <button type="button" key={k} className={sex === k ? s.on : ""} aria-pressed={sex === k} onClick={() => setSex(k)}>
          {k ? T[k] : T.all}
        </button>
      ))}
    </div>
  );

  return (
    <div className={card ? s.card : s.bare}>
      {card && (
        <div className={s.head}>
          <h5>🧑 {T.title}</h5>
          {open && (
            <button type="button" className={s.fold} onClick={() => setOpen(false)}>
              {T.fold} ▴
            </button>
          )}
        </div>
      )}
      {open ? (
        <>
          <div className={s.stage}>
            <Live look={l} view={view} locale={locale} onTap={() => setView(view === "face" ? "body" : "face")} />
            <button type="button" className={s.zoom} onClick={() => setView(view === "face" ? "body" : "face")}>
              {view === "face" ? T.body : T.close}
            </button>
          </div>
          <div className={s.tabs} role="tablist">
            {TABS.map((k) => (
              <button type="button" key={k} role="tab" aria-selected={tab === k} className={tab === k ? s.tabOn : ""} onClick={() => go(k)}>
                {T[k]}
              </button>
            ))}
          </div>
          {tab === "face" && (
            <>
              {filter}
              {faces}
              <span className={s.lab}>{T.tone}</span>
              {swatches("skin", SKINS, T.tone)}
            </>
          )}
          {tab === "hair" && (
            <>
              {chips("hair", HAIRS_OF[f.sex], hairFor(f, l.hair))}
              <span className={s.lab}>{T.hairColor}</span>
              {swatches("hairColor", REAL_HAIR, T.hairColor)}
            </>
          )}
          {tab === "wear" && (
            <>
              {chips("outfit", f.sex === "m" ? OUTFITS.filter((o) => o !== "dress") : OUTFITS)}
              <span className={s.lab}>{T.color}</span>
              {swatches("outfitColor", OUTFIT_COLORS, T.color)}
            </>
          )}
          {tab === "item" && (
            <>
              <span className={s.lab}>{T.hat}</span>
              {chips("hat", HATS)}
              <span className={s.lab}>{T.acc}</span>
              {chips("acc", ACCS)}
            </>
          )}
          {tab === "map" && (
            <>
              <p className={s.sub}>{T.mapNote}</p>
              <span className={s.lab}>{T.eyes}</span>
              {chips("eyes", EYES)}
              <span className={s.lab}>{T.pet}</span>
              {chips("pet", PETS)}
            </>
          )}
        </>
      ) : (
        <>
          <button type="button" className={s.poster} onClick={() => (setOpen(true), go("hair"))}>
            {/* eslint-disable-next-line @next/next/no-img-element -- 정적 내보내기라 next/image 최적화가 없음 */}
            <img src={(look && pic) || photo(f.id)} alt="" width={176} height={176} draggable={false} />
            <span>
              <small>{T.sub}</small>
              <b>{T.open} ›</b>
            </span>
          </button>
          {faces}
        </>
      )}
    </div>
  );
}
