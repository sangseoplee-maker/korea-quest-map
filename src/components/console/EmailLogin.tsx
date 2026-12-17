"use client";

import { useState } from "react";
import { ID_RE, idAvailable, signIn, signUp, type AccountType } from "@/lib/account";
import c from "./console.module.css";

const ERR: Record<string, string> = {
  wrong: "아이디 또는 비밀번호가 맞지 않아요",
  id_taken: "이미 쓰는 아이디예요",
  id_format: "아이디는 영어 소문자·숫자·_ 4~20자예요",
  pw_length: "비밀번호는 8자 이상이에요",
  pw_weak: "비밀번호에 아이디가 들어가거나 너무 쉬워요",
  slowdown: "잠시 후 다시 해 주세요",
  network: "인터넷 연결을 확인해 주세요",
  error: "잠시 후 다시 해 주세요",
};

/** 사장님·관리자 로그인: 아이디 + 비밀번호 (지도 앱과 같은 계정). 처음이면 여기서 바로 가입 */
export default function EmailLogin({ title, hint, allowSignup = true, accountType = "user" }: { title: string; hint: string; allowSignup?: boolean; accountType?: AccountType }) {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [id, setId] = useState("");
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [nick, setNick] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const idc = id.trim().toLowerCase();
  const run = async () => {
    setBusy(true);
    setMsg("");
    let e: string | null;
    if (mode === "login") e = await signIn(id, pw);
    else {
      if (pw !== pw2) e = "mismatch";
      else if ((await idAvailable(idc)) === false) e = "id_taken";
      else e = await signUp({ username: idc, password: pw, nickname: nick.trim() || idc, resident: null, country: "", interests: [], prefs: {}, account_type: accountType });
    }
    setBusy(false);
    if (e) setMsg(e === "mismatch" ? "비밀번호가 서로 달라요" : (ERR[e] ?? ERR.error));
  };
  return (
    <div className={c.card}>
      <h2>{title}</h2>
      <p className={c.hint}>{hint}</p>
      {allowSignup && (
        <div className={c.row}>
          <button className={mode === "login" ? c.btnPrimary : c.btn} onClick={() => setMode("login")}>
            로그인
          </button>
          <button className={mode === "signup" ? c.btnPrimary : c.btn} onClick={() => setMode("signup")}>
            처음이에요 (가입)
          </button>
        </div>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void run();
        }}
      >
        <label className={c.field}>
          {mode === "login" ? "아이디 (예전 이메일 계정은 이메일)" : "아이디 — 영어 소문자·숫자·_ 4~20자"}
          <input autoComplete="username" autoCapitalize="none" value={id} onChange={(e) => setId(e.target.value)} />
        </label>
        <label className={c.field}>
          비밀번호 {mode === "signup" && "— 8자 이상"}
          <input type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} value={pw} onChange={(e) => setPw(e.target.value)} />
        </label>
        {mode === "signup" && (
          <>
            <label className={c.field}>
              비밀번호 확인
              <input type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} />
            </label>
            <label className={c.field}>
              이름 (담당자 이름이나 별명)
              <input maxLength={20} value={nick} onChange={(e) => setNick(e.target.value)} />
            </label>
            <p className={c.hint}>⚠️ 이메일 없이 가입해서 비밀번호를 잊으면 찾을 수 없어요. 잘 기억해 주세요.</p>
          </>
        )}
        <div className={c.row}>
          <button className={c.btnPrimary} disabled={busy || !id.trim() || !pw || (mode === "signup" && (!ID_RE.test(idc) || pw.length < 8))}>
            {mode === "login" ? "로그인" : "가입하고 시작"}
          </button>
        </div>
      </form>
      {msg && <p className={c.hint}>⚠️ {msg}</p>}
    </div>
  );
}
