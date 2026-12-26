"use client";
import type {RefObject} from "react";
import {pagePath,type Language} from "@/lib/portfolio";
import "./cityPauseDialog.css";
export default function CityPauseDialog({lang,pauseRef,resumePause}:{lang:Language;pauseRef:RefObject<HTMLDialogElement|null>;resumePause:()=>void}){
 const ar=lang==="ar",t=(en:string,ar:string)=>lang==="ar"?ar:en;
 return <dialog ref={pauseRef} className="city-pause-dialog" data-city-pause-open aria-labelledby="city-pause-title" dir={ar?"rtl":"ltr"} onKeyDown={e=>e.stopPropagation()} onClose={resumePause}><header><span className="city-kicker">AMK / PAUSE</span><h2 id="city-pause-title">{t("Exploration paused","توقّف الاستكشاف")}</h2><p>{t("Your position is held. Resume when ready.","موقعك محفوظ في هذه اللحظة. استأنف عندما تكون جاهزًا.")}</p></header><dl><div><dt>WASD</dt><dd>{t("Move / steer","تحرّك ووجّه")}</dd></div><div><dt>Ctrl / Esc</dt><dd>{t("Release mouse","أظهر مؤشر الماوس")}</dd></div><div><dt>E / F / B</dt><dd>{t("Interact / car / door","تفاعل / سيارة / باب")}</dd></div><div><dt>Shift / Space</dt><dd>{t("Run / jump","ركض / قفز")}</dd></div></dl><button type="button" data-city-pause-resume autoFocus onClick={()=>pauseRef.current?.close()}>{t("Resume exploration","استأنف الاستكشاف")}</button><a href={pagePath(lang)+"recruiter/"}>{t("Open Recruiter Mode instead","افتح وضع التوظيف بدلًا من ذلك")}</a></dialog>;
}
