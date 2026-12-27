"use client";
// 글·댓글·참여에 보일 이름 정하기 (진짜 계정이 아님: 이 기기에만 저장). 이름이 있으면 바로 하고, 없으면 먼저 묻는다
import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { loadLook } from "@/lib/avatar";
import type { Locale } from "@/lib/i18n";
import { proto } from "@/lib/protoStore";
import { leave } from "./motion";
import { X } from "./Seg";
import { useUi } from "./uiText";
import u from "./ui.module.css";
import s from "./Community.module.css";

const Ctx = createContext<(fn: () => void) => void>((fn) => fn());
/** need(할 일): 이름이 있으면 바로, 없으면 이름을 정한 뒤에 */
export const useName = () => useContext(Ctx);

const FLAGS = ["🇰🇷", "🇺🇸", "🇯🇵", "🇨🇳", "🇹🇼", "🇬🇧", "🇫🇷", "🇩🇪", "🇨🇦", "🇦🇺", "🇻🇳", "🇹🇭"];
const HOME: Record<Locale, string> = { ko: "🇰🇷", en: "🇺🇸", zh: "🇨🇳", ja: "🇯🇵" };

export function NameGate({ children }: { children: ReactNode }) {
  const [todo, setTodo] = useState<{ fn: () => void } | null>(null);
  const need = useCallback((fn: () => void) => (proto.loggedIn() ? fn() : setTodo({ fn })), []);
  const done = useMemo(() => () => setTodo(null), []);
  return (
    <Ctx.Provider value={need}>
      {children}
      {todo && <NameSheet onClose={done} onOk={todo.fn} />}
    </Ctx.Provider>
  );
}

function NameSheet({ onClose, onOk }: { onClose: () => void; onOk: () => void }) {
  const { l, t, v } = useUi();
  const [name, setName] = useState(() => loadLook()?.name?.trim() ?? "");
  const [flag, setFlag] = useState(HOME[l]);
  const ok = name.trim().length >= 2;
  const back = useRef<HTMLDivElement>(null), busy = useRef(false);
  const shut = () => {
    const el = back.current;
    if (busy.current || !el) return;
    busy.current = true;
    const form = el.firstElementChild as HTMLElement;
    el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, fill: "forwards" }).onfinish = onClose;
    leave(form, el.clientWidth >= 760);
  };
  return (
    <div ref={back} className={`${s.gate} ${u.ui}`} onClick={shut} onKeyDown={(e) => e.key === "Escape" && (e.stopPropagation(), shut())}>
      <form
        role="dialog"
        aria-modal="true"
        aria-label={v.nameH}
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault();
          if (!ok) return;
          proto.login(name.trim().slice(0, 14), flag);
          onClose();
          onOk();
        }}
      >
        <div className={u.row}>
          <h2>{v.nameH}</h2>
          <button type="button" className={`${u.close} ${u.press} ${s.gateX}`} onClick={shut} aria-label={t.close}>
            <X />
          </button>
        </div>
        <label>
          {t.nick}
          <input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder={t.nickPh} maxLength={14} />
        </label>
        <fieldset>
          <legend>{t.from}</legend>
          <div className={s.flags}>
            {FLAGS.map((f) => (
              <button type="button" key={f} aria-pressed={f === flag} onClick={() => setFlag(f)}>
                {f}
              </button>
            ))}
          </div>
        </fieldset>
        <button className={u.cta} disabled={!ok}>
          {v.nameOk}
        </button>
        <p className={u.fine}>{v.nameNote}</p>
      </form>
    </div>
  );
}
