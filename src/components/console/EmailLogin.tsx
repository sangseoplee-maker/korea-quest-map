"use client";

import { useState } from "react";
import { sendLogin, verifyCode } from "@/lib/account";
import c from "./console.module.css";

/** 이메일 로그인 (링크 또는 6자리 코드). 처음이면 자동 가입 */
export default function EmailLogin({ title, hint }: { title: string; hint: string }) {
  const [mail, setMail] = useState("");
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <div className={c.card}>
      <h2>{title}</h2>
      <p className={c.hint}>{hint}</p>
      <label className={c.field}>
        이메일 / Email
        <input type="email" autoComplete="email" value={mail} onChange={(e) => setMail(e.target.value)} placeholder="you@example.com" />
      </label>
      <div className={c.row}>
        <button
          className={c.btnPrimary}
          disabled={busy || !/^\S+@\S+\.\S+$/.test(mail)}
          onClick={async () => {
            setBusy(true);
            const e = await sendLogin(mail.trim());
            setBusy(false);
            if (e) setMsg(e);
            else {
              setSent(true);
              setMsg("메일을 보냈어요. 링크를 누르거나 6자리 코드를 넣어 주세요.");
            }
          }}
        >
          ✉️ 로그인 메일 받기
        </button>
      </div>
      {sent && (
        <div className={c.row}>
          <input
            className={c.btn}
            inputMode="numeric"
            maxLength={8}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
            placeholder="6자리 코드"
          />
          <button
            className={c.btnPrimary}
            disabled={busy || code.length < 6}
            onClick={async () => {
              setBusy(true);
              const e = await verifyCode(mail.trim(), code);
              setBusy(false);
              if (e) setMsg(e);
            }}
          >
            확인
          </button>
        </div>
      )}
      {msg && <p className={c.hint}>{msg}</p>}
    </div>
  );
}
