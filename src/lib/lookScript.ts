/** 첫 그림이 뜨기 전에 도는 짧은 스크립트: 고른 화면 디자인을 <html data-kqm-look>에 적음 (값은 lib/look.ts와 같게) */
export const lookScript = () => `try{var k=localStorage.getItem("kqm-look2")}catch(e){}document.documentElement.dataset.kqmLook=/^(mix|line|sky|basic)$/.test(k)?k:"clean";`;
