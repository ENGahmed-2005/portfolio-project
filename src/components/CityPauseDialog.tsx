"use client";
import {useState,type RefObject} from "react";
import {pagePath,type Language} from "@/lib/portfolio";
import "./cityPauseDialog.css";
export default function CityPauseDialog({lang,pauseRef,resumePause,initialCalmMotion,onCalmMotion}:{lang:Language;pauseRef:RefObject<HTMLDialogElement|null>;resumePause:()=>void;initialCalmMotion:boolean;onCalmMotion:(value:boolean)=>void}){
 const ar=lang==="ar",t=(en:string,arabic:string)=>ar?arabic:en;
 const [calm,setCalm]=useState(initialCalmMotion);
 return <dialog ref={pauseRef} className="city-pause-dialog" data-city-pause-open aria-labelledby="city-pause-title" dir={ar?"rtl":"ltr"} onKeyDown={e=>e.stopPropagation()} onClose={resumePause}><header><span className="city-kicker">AMK / PAUSE</span><h2 id="city-pause-title">{t("Exploration paused","توقّف الاستكشاف")}</h2><p>{t("Your position is held. Resume when ready.","موقعك محفوظ في هذه اللحظة. استأنف عندما تكون جاهزًا.")}</p></header><dl><div><dt>WASD</dt><dd>{t("Move / steer","تحرّك ووجّه")}</dd></div><div><dt>Ctrl / Esc</dt><dd>{t("Release mouse","أظهر مؤشر الماوس")}</dd></div><div><dt>E / F / B</dt><dd>{t("Interact / car / door","تفاعل / سيارة / باب")}</dd></div><div><dt>Shift / Space</dt><dd>{t("Run / jump","ركض / قفز")}</dd></div></dl>
 <label className="city-calm-motion"><input type="checkbox" data-city-calm-motion checked={calm} aria-describedby="city-calm-motion-help" onChange={e=>{const value=e.target.checked;setCalm(value);onCalmMotion(value)}}/><span><strong>{t("Calm motion","حركة هادئة")}</strong><small id="city-calm-motion-help">{t("Reduce animated scenery for this visit. Controls still work. Your device’s reduced-motion setting is always respected.","خفّف حركة البيئة خلال هذه الزيارة. تبقى أدوات التحكم فعّالة. نحترم دائمًا إعداد تقليل الحركة في جهازك.")}</small></span></label>
 <button type="button" data-city-pause-resume autoFocus onClick={()=>pauseRef.current?.close()}>{t("Resume exploration","استأنف الاستكشاف")}</button><a href={pagePath(lang)+"recruiter/"}>{t("Open Recruiter Mode instead","افتح وضع التوظيف بدلًا من ذلك")}</a></dialog>;
}
