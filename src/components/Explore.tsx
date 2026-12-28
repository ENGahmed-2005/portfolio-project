import { pagePath, otherLanguage, type Language } from "@/lib/portfolio";
import { Footer, JsonLd } from "./Portfolio";
import { CreativeCity } from "./CreativeCity";
export function Explore({lang,home=false}:{lang:Language;home?:boolean}){
 const ar=lang==="ar";
 return <div className="city-page-shell" lang={lang}><a className="skip" href="#content">{ar?"تجاوز إلى المحتوى":"Skip to content"}</a><header className="game-top" id="top"><div className="game-top-inner"><a className="game-top-brand" href={pagePath(lang)}><img src="/icon.svg" width="35" height="35" alt="AMK"/><span>AMK CITY<small>{ar?"أحمد الكحلوت":"Ahmed Kahlout"}</small></span></a><nav className="game-top-links" aria-label={ar?"تنقل البورتفوليو":"Portfolio navigation"}><a href={pagePath(lang,"profile")}>{ar?"معرض الأعمال":"Portfolio"}</a><a href={pagePath(otherLanguage(lang),home?undefined:"explore")} lang={otherLanguage(lang)} hrefLang={otherLanguage(lang)}>{ar?"English":"العربية"}</a></nav></div></header><main id="content" className={home?"wrap city-page city-home":"wrap city-page"} tabIndex={-1}>
  <header className="city-intro"><div><p className="overline rule-label">AMK / {ar?"من غزة إلى العالم":"FROM GAZA TO THE WORLD"}</p><h1><bdi lang="en">AMK Creative <em>City</em></bdi></h1><p>{ar?"بورتفوليو تفاعلي لمطوّر PERN Stack أحمد الكحلوت من غزة، فلسطين. استكشف مشاريعي في مدينة ثلاثية الأبعاد.":"An interactive 3D portfolio by Ahmed Al-Kahlout, a PERN Stack developer from Gaza, Palestine. Explore my projects through the city."}</p></div></header>
  <CreativeCity lang={lang}/>
  <p className="city-classic">{ar?"تفضّل التحديات الأصلية؟":"Prefer the original challenges?"} <a href={ar?"/ar/quest/":"/quest/"}>{ar?"العب Build Quest":"Play Build Quest"}</a></p>
 </main><Footer lang={lang}/><JsonLd lang={lang} slug={home?undefined:"explore"}/></div>;
}
