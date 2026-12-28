import type {Language} from "@/lib/portfolio";
import {pagePath} from "@/lib/portfolio";
import {boatCanDock} from "@/lib/cityBoating";
import {seaTourDirection,seaTourStops,type SeaTour,type SeaTourSample} from "@/lib/citySeaTour";
import "./citySeaTour.css";
type Props={lang:Language;tour:SeaTour|null;sample:SeaTourSample;onStart:()=>void;onCancel:()=>void};
export default function CitySeaTourHUD({lang,tour,sample,onStart,onCancel}:Props){
 const t=(en:string,ar:string)=>lang==="ar"?ar:en;
 const near=sample.aboard&&boatCanDock({x:sample.x,z:sample.z,yaw:sample.heading,speed:sample.speed});
 if(!sample.aboard)return null;
 if(tour?.status==="complete")return <section className="sea-tour" dir={lang==="ar"?"rtl":"ltr"} data-sea-tour-status="complete">
  <strong role="status">{t("PERN tour complete · 3/3","اكتملت جولة PERN · 3/3")}</strong>
  <small>{t("React → Express/Node.js → PostgreSQL → response. A fictional learning analogy, no story XP.","يبدأ الطلب من React، يمر بخادم Express/Node.js وقاعدة PostgreSQL، وتعود الاستجابة. تشبيه تعليمي بلا نقاط قصة.")}</small>
  <a href={pagePath(lang)+"recruiter/#skills"} data-sea-tour-skills>{t("Explore the skill tree","استكشف شجرة المهارات")}</a>
  {near&&<button type="button" data-sea-tour-start onClick={onStart}>{t("Replay tour","أعد الجولة")}</button>}
 </section>;
 if(tour?.status==="active"){
  const stop=seaTourStops[tour.step],dir=seaTourDirection(tour,sample);
  if(!stop||!dir)return null;
  const label=dir.direction==="ahead"?t("Ahead","أمامك"):dir.direction==="right"?t("Steer right","انعطف يمينًا"):t("Steer left","انعطف يسارًا");
  return <section className="sea-tour" dir={lang==="ar"?"rtl":"ltr"} data-sea-tour-status="active" data-sea-tour-step={tour.step} data-sea-tour-target={stop.id}>
   <div className="sea-tour-step" role="status"><span>{t("PERN sea tour","جولة PERN البحرية")} <bdi>{tour.step+1}/3</bdi></span><strong>{stop[lang]}</strong></div>
   <div className="sea-tour-direction" aria-label={label}>
    <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="currentColor" style={{transform:"rotate("+(-dir.angle*180/Math.PI).toFixed(1)+"deg)"}}><path d="M12 2 21 21l-9-4-9 4Z"/></svg>
    <span>{label} · <bdi>{Math.round(dir.distance)} {t("m","م")}</bdi></span>
   </div>
   <small>{stop.explanation[lang]}</small>
   {sample.blocked&&<small className="sea-tour-recover" role="status">{t("If blocked near shore, reverse a little, then steer.","إذا علق القارب قرب الشاطئ، ارجع قليلًا ثم انعطف.")}</small>}
   <button type="button" data-sea-tour-cancel className="sea-tour-quiet" onClick={onCancel}>{t("Cancel tour","ألغِ الجولة")}</button>
  </section>
 }
 if(tour?.status==="cancelled"&&!near)return <section className="sea-tour" dir={lang==="ar"?"rtl":"ltr"} data-sea-tour-status="cancelled"><small role="status">{t("Tour cancelled. Return to the pier to restart.","أُلغيت الجولة. عد إلى الرصيف لتبدأ من جديد.")}</small></section>;
 return near?<section className="sea-tour" dir={lang==="ar"?"rtl":"ltr"} data-sea-tour-status={tour?.status==="cancelled"?"cancelled":"available"}>
  <button type="button" data-sea-tour-start onClick={onStart}>{t("Start optional PERN tour","ابدأ جولة PERN الاختيارية")}</button>
  <small>{t("Sail through 3 learning markers. No story XP.","أبحر عبر ثلاث محطات تعليمية. بلا نقاط قصة.")}</small>
 </section>:null;
}
