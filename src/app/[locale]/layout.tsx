import "./app.css";

/** 지도 앱 화면(지도·커뮤니티·관광정보·내 정보)이 같이 쓰는 틀. 약관·관리자 화면에는 적용되지 않음 */
export default function LocaleLayout({ children }: LayoutProps<"/[locale]">) {
  return children;
}
