import { pagePath, type Language } from "@/lib/portfolio";
import { Footer, Header, Icon, JsonLd } from "./Portfolio";
import { CreativeCity } from "./CreativeCity";
export function Explore({lang}:{lang:Language}){
 const ar=lang==="ar";
 return <><Header lang={lang} slug="explore"/><main id="content" className="wrap city-page" tabIndex={-1}>
  <header className="city-intro"><div><p className="overline rule-label">AMK / {ar?"من غزة إلى العالم":"FROM GAZA TO THE WORLD"}</p><h1>{ar?"مدينة":"Creative"} <em>{ar?"AMK.":"City."}</em></h1><p>{ar?"رحلة ساحلية مستوحاة من غزة، تحمل قصة تعلّمي وبنائي للمنتجات. قد السيارة عبر الجسور، اكتشف طاولات المشاريع، وأنجز مراحل القصة أو تصفّح الأعمال مباشرةً.":"A coastal city inspired by Gaza, telling the story of how I learn, design and build. Drive across bridges, discover the project desks and complete story missions, or explore my actual work at your own pace."}</p></div><a href={pagePath(lang)+"#work"}>{ar?"تصفح المشاريع مباشرةً":"Browse projects instead"} <Icon name="forward"/></a></header>
  <CreativeCity lang={lang}/>
  <p className="city-classic">{ar?"تفضّل التحديات الأصلية؟":"Prefer the original challenges?"} <a href={ar?"/ar/quest/":"/quest/"}>{ar?"العب Build Quest":"Play Build Quest"}</a></p>
 </main><Footer lang={lang}/><JsonLd lang={lang} slug="explore"/></>;
}
