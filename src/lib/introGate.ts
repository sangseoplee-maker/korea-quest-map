// 첫 방문 인트로를 띄울지 가리는 규칙 (서버에서 스크립트로도 심으므로 React 없이)
/** 바깥 이름을 쓰지 말 것: 첫 화면이 뜨기 전에 도는 짧은 스크립트로도 그대로 들어감(introScript) */
export function wantIntro(search: string, hash: string, store: Storage): boolean {
  try {
    if (store.getItem("kqm-intro-v1") || hash.length > 1) return false;
    return ![...new URLSearchParams(search).keys()].some((k) => !/^(utm_.*|fbclid|gclid|igsh|ref|source)$/.test(k));
  } catch {
    return false;
  }
}
/** 서버가 미리 만들어 둔 인트로를 스크립트가 다 받아지기 전부터 보이게 */
export const introScript = () => `try{(${wantIntro.toString()})(location.search,location.hash,localStorage)&&(document.documentElement.dataset.kqmIntro="1")}catch(e){}`;
