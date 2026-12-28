"use client";
// 로그인이 있어야 하는 일(글·답·좋아요·신고) 앞에서 묻는 작은 창. 로그인은 내 정보 탭에서 하고, 하고 나면 '커뮤니티로 돌아가기'가 나옴
// 구경용 주소(/demo)는 서버에 쓰지 않으므로 묻지 않음
import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { isDemo } from "@/lib/boardFeed";
import { useMe, whoami } from "@/lib/me";
import { leave } from "./motion";
import { X } from "./Seg";
import { useUi } from "./uiText";
import u from "./ui.module.css";
import s from "./Community.module.css";

/** 작은 창 하나: 묻는 말과 (있으면) 고를 것들, 하겠다는 단추 */
export interface Ask {
  title: string;
  text?: string;
  /** 하나를 골라야 단추가 눌림 */
  choices?: string[];
  ok: string;
  run: (choice: number) => void;
}
interface GateApi {
  /** 로그인하고 닉네임도 있으면 바로, 아니면 로그인하러 가도록 물음 */
  need: (fn: () => void) => void;
  ask: (a: Ask) => void;
  /** 서버가 로그인·닉네임이 없다고 할 때 (nick = 닉네임만 없음) */
  login: (nick?: boolean) => void;
  /** 여기서 로그인하러 갔다가 마침 → 하던 커뮤니티로 돌아가는 단추를 보일 때 */
  back: boolean;
  clear: () => void;
}
const Ctx = createContext<GateApi>({ need: (fn) => fn(), ask: () => {}, login: () => {}, back: false, clear: () => {} });
export const useGate = () => useContext(Ctx);

/** toLogin: 내 정보의 로그인으로 */
export function Gate({ children, toLogin }: { children: ReactNode; toLogin: () => void }) {
  const { v } = useUi(), me = useMe();
  const [sheet, setSheet] = useState<Ask | null>(null), [gone, setGone] = useState(false); // gone = 로그인하러 감
  const login = useCallback(
    (nick?: boolean) =>
      setSheet({
        ...(nick ? { title: v.nickH, text: v.nickP, ok: v.nickOk } : { title: v.loginH, text: v.loginP, ok: v.loginOk }),
        run: () => {
          setGone(true);
          toLogin();
        },
      }),
    [v, toLogin],
  );
  const back = gone && !!me.uid && !!me.name;
  const api = useMemo<GateApi>(
    () => ({
      back,
      clear: () => setGone(false),
      ask: setSheet,
      login,
      need: (fn) => {
        const m = whoami();
        if (isDemo() || (m.uid && m.name !== "")) fn();
        else login(!!m.uid);
      },
    }),
    [login, back],
  );
  return (
    <Ctx.Provider value={api}>
      {children}
      {sheet && <Sheet key={sheet.title} a={sheet} onClose={() => setSheet(null)} />}
    </Ctx.Provider>
  );
}

function Sheet({ a, onClose }: { a: Ask; onClose: () => void }) {
  const { t } = useUi();
  const [at, setAt] = useState(-1);
  const back = useRef<HTMLDivElement>(null), busy = useRef(false);
  const shut = () => {
    const el = back.current;
    if (busy.current || !el) return;
    busy.current = true;
    el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, fill: "forwards" }).onfinish = onClose;
    leave(el.firstElementChild as HTMLElement, el.clientWidth >= 760);
  };
  return (
    <div ref={back} className={`${s.gate} ${u.ui}`} onClick={shut} onKeyDown={(e) => e.key === "Escape" && (e.stopPropagation(), shut())}>
      <form
        role="dialog"
        aria-modal="true"
        aria-label={a.title}
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault();
          if (busy.current || (a.choices && at < 0)) return;
          onClose();
          a.run(at);
        }}
      >
        <div className={u.row}>
          <h2>{a.title}</h2>
          <button type="button" className={`${u.close} ${u.press} ${s.gateX}`} onClick={shut} aria-label={t.close}>
            <X />
          </button>
        </div>
        {a.choices && (
          <div className={s.why} role="group" aria-label={a.title}>
            {a.choices.map((c, i) => (
              <button type="button" key={c} aria-pressed={i === at} onClick={() => setAt(i)}>
                {c}
              </button>
            ))}
          </div>
        )}
        {a.text && <p>{a.text}</p>}
        <button className={u.cta} autoFocus={!a.choices} disabled={!!a.choices && at < 0}>
          {a.ok}
        </button>
      </form>
    </div>
  );
}
