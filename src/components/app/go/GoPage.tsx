"use client";
// 따로 여는 안내 쪽 /[locale]/go/[to]/: 보내 준 주소로 앱을 거치지 않고 바로 읽음. 모양은 자세히 화면과 같음
import Link from "next/link";
import type { Locale } from "@/lib/i18n";
import { useLook } from "@/lib/look";
import { photoNote, photoOf } from "@/lib/photos";
import { PLACES } from "@/lib/places";
import { AppLocale } from "../appText";
import { FONT, Font } from "../look/fonts";
import { useSkin } from "../look/skin";
import { Photo } from "../Photo";
import { ShotNote } from "../ShotNote";
import u from "../ui.module.css";
import { GO_TEXT } from "./all";
import { GO_PLACE, type GoId } from "./facts";
import GuideBody from "./GuideBody";
import { GO_LIST, goPath } from "./list";
import g from "./Go.module.css";

export default function GoPage({ locale, id }: { locale: Locale; id: GoId }) {
  const look = useLook(), p = PLACES.find((x) => x.id === GO_PLACE[id])!, style = useSkin()(p.id).style, name = GO_LIST[locale].row[id][0];
  const app = `/${locale}/app/?area=${p.area}`;
  return (
    <AppLocale.Provider value={locale}>
      <Font q={FONT[look][locale]} />
      <div className={u.shell} lang={locale} data-shell>
        <main className={`${u.detail} ${u.ui}`} style={style} data-hue={style ? "" : undefined}>
          <div className={u.detailBg} />
          <div className={`${u.dt} ${g.page}`}>
            <div className={`${u.hero} ${u.heroShort}`}>
              <Photo src={photoOf(p.id)} name={name} alt={name} />
            </div>
            <div className={u.dtx}>
              <GuideBody
                id={id}
                map={(label) => (
                  <Link className={u.cta} href={app} prefetch={false}>
                    {label}
                  </Link>
                )}
                other={(k, className, inside) => (
                  <Link className={className} href={goPath(locale, k)}>
                    {inside}
                  </Link>
                )}
              />
              <ShotNote note={{ of: p.name, ...photoNote(p.id) }} />
            </div>
            <Link className={`${u.cta} ${g.home}`} href={app} prefetch={false}>
              {GO_TEXT[locale].ui.home}
            </Link>
          </div>
        </main>
      </div>
    </AppLocale.Provider>
  );
}
