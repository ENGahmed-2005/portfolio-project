import { pagePath, type Language } from "@/lib/portfolio";
import { sections, walkCopy } from "@/lib/sections";
import { Footer, Header, Icon, JsonLd } from "./Portfolio";
import { JourneyMap } from "./JourneyMap";
import "./walk.css";

export function Explore({ lang }: { lang: Language }) {
  const section = sections.explore[lang];
  const ar = lang === "ar";
  return <><Header lang={lang} slug="explore" /><main id="content" className="wrap walk-page" tabIndex={-1}>
    <div className="walk-intro">
      <div><p className="overline rule-label">{section.label} / AK</p><h1>{ar ? "من غزة،" : "From Gaza,"}<br/><em>{ar ? "أبني طريقي." : "building my way."}</em></h1><p>{walkCopy[lang].intro}</p></div>
      <a className="walk-back" href={pagePath(lang)+"#work"}>{ar ? "تصفح كل المشاريع" : "Browse all projects"}<Icon name="forward" /></a>
    </div>
    <JourneyMap lang={lang}/>
  </main><Footer lang={lang} /><JsonLd lang={lang} slug="explore" /></>;
}
