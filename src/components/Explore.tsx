import { pagePath, type Language } from "@/lib/portfolio";
import { Footer, Header, Icon, JsonLd } from "./Portfolio";
import { CreativeCity } from "./CreativeCity";
export function Explore({lang,home=false}:{lang:Language;home?:boolean}){
 const ar=lang==="ar";
 return <div className="city-page-shell" lang={lang}><Header lang={lang} slug={home?undefined:"explore"}/><main id="content" className={home?"wrap city-page city-home":"wrap city-page"} tabIndex={-1}>
  <header className="city-intro"><div><p className="overline rule-label">AMK / {ar?"من غزة إلى العالم":"FROM GAZA TO THE WORLD"}</p><h1>{ar?"مدينة":"Creative"} <em>{ar?"AMK.":"City."}</em></h1><p>{ar?"أنا أحمد الكحلوت، مطوّر واجهات React وNext.js. هذا عالمي المفتوح: استكشف المدينة بمنظور الشخص الثالث، تنقّل بين المشاريع والمهارات، واجمع شظايا الكود أو افتح معرض الأعمال التقليدي مباشرةً.":"I’m Ahmed Kahlout, a React and Next.js frontend developer. Explore my third-person coastal open world, discover project districts and skills, and collect code fragments, or open the traditional portfolio directly."}</p></div><a href={pagePath(lang,"profile")}>{ar?"معرض الأعمال التقليدي":"Traditional portfolio"} <Icon name="forward"/></a></header>
  <CreativeCity lang={lang}/>
  <p className="city-classic">{ar?"تفضّل التحديات الأصلية؟":"Prefer the original challenges?"} <a href={ar?"/ar/quest/":"/quest/"}>{ar?"العب Build Quest":"Play Build Quest"}</a></p>
 </main><Footer lang={lang}/><JsonLd lang={lang} slug={home?undefined:"explore"}/></div>;
}
