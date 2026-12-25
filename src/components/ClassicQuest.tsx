import { pagePath, type Language } from "@/lib/portfolio";
import { Footer, Header, Icon, JsonLd } from "./Portfolio";
import { BuildQuest } from "./BuildQuest";
import "./quest.css";

export function ClassicQuest({lang}:{lang:Language}){
 const ar=lang==="ar";
 return <><Header lang={lang} slug="explore"/><main id="content" className="wrap quest-page" tabIndex={-1}>
  <header className="quest-intro"><div><p className="overline rule-label">AMK / {ar?"تجربة تفاعلية":"PLAYABLE PORTFOLIO"}</p><h1>{ar?"رحلة بناء":"Build"} <em>{ar?"المنتج.":"Quest."}</em></h1><p>{ar?"من غزة، إلى عالم البرمجة. تحرّك في ثلاثة عوالم ثلاثية الأبعاد، اجمع المكونات وافتح البوابات وحل تحديات التصميم والـ API والاختبار لإطلاق المنتج.":"From Gaza to the world of software. Explore three 3D districts, collect modules, power gates, and solve interface, API and release challenges to launch a product."}</p></div><a href={pagePath(lang,"profile")+"#work"}>{ar?"تصفح المشاريع مباشرة":"Browse projects directly"}<Icon name="forward"/></a></header>
  <BuildQuest lang={lang}/>
 </main><Footer lang={lang}/><JsonLd lang={lang} slug="explore"/></>;
}
