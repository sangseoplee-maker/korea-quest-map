/**
 * 운영자 정보. 여기 빈칸만 채우면 약관·개인정보처리방침·'의견 보내기'가 한꺼번에 바뀜.
 * 비어 있는 동안 약관 화면에는 [대괄호]와 '초안' 안내가 나오고, 의견 보내기는 숨겨짐.
 */
export const OPERATOR = {
  /** 운영자 이름 또는 상호 */
  name: "",
  /** 문의·의견·권리 행사 요청을 받을 이메일 (누구나 보게 됨) */
  email: "",
  /** 개인정보·위치정보 보호책임자. 비우면 운영자 이름을 씀 */
  officer: "",
  /** 시행일, 예: "2027년 1월 5일" */
  from: "",
  /** 사업자등록번호, 주소 등 표시할 것 (없으면 빈칸) */
  biz: "",
  /** 위치기반서비스사업 신고 번호 (신고한 뒤) */
  lbs: "",
};

/** 약관과 방침을 내보여도 되는지 (이름·이메일·시행일이 있어야 확정) */
export const legalReady = () => !!(OPERATOR.name && OPERATOR.email && OPERATOR.from);

/** 의견 보내기: 어떤 화면에서 보냈는지 알 수 있게 언어·기기만 덧붙임 (위치·계정은 넣지 않음) */
export function feedbackHref(subject: string, ask: string): string | null {
  if (!OPERATOR.email) return null;
  const info = typeof navigator === "undefined" ? "" : `\n\n---\n${document.documentElement.lang} · ${window.innerWidth}x${window.innerHeight}\n${navigator.userAgent}`;
  return `mailto:${OPERATOR.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(`${ask}\n\n${info}`)}`;
}
