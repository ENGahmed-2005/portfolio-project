"use client";
import {trainingSteps,trainingMetres,type CityTraining} from "@/lib/cityTraining";
import "./cityTrainingHUD.css";
export default function CityTrainingHUD({state,lang,onClose,onRestart}:{state:CityTraining;lang:"ar"|"en";onClose:()=>void;onRestart:()=>void}){
 const ar=lang==="ar",t=(en:string,a:string)=>ar?a:en;
 const titles={
 walk:t("Walk four metres","امشِ أربعة أمتار"),run:t("Run four metres","اركض أربعة أمتار"),jump:t("Jump and land","اقفز ثم اهبط"),
 enter:t("Enter the car","اركب السيارة"),drive:t("Drive five metres","قُد السيارة خمسة أمتار"),exit:t("Exit the car","انزل من السيارة"),
 complete:t("Control practice complete","اكتمل تدريب التحكم"),interrupted:t("Practice interrupted","توقف تدريب التحكم"),
 };
 const hints={
 walk:state.sample.walking?t("WASD or left joystick","WASD أو عصا الحركة"):t("Exit the car with F first","انزل من السيارة باستخدام F أولاً"),
 run:state.sample.walking?t("Hold Shift or Run while moving","استمر بالضغط على Shift أو ركض أثناء الحركة"):t("Exit the car with F first","انزل من السيارة باستخدام F أولاً"),
 jump:state.sample.walking?state.airborne?t("Wait for the landing","انتظر الهبوط"):t("Space or Jump","Space أو قفز"):t("Exit the car with F first","انزل من السيارة باستخدام F أولاً"),
 enter:state.sample.walking?t("F / call the car, then enter","F / استدعِ السيارة ثم اركبها"):t("Exit and enter again with F","انزل ثم اركب مجددًا باستخدام F"),
 drive:t("W/S or joystick · steer with A/D","W/S أو عصا الحركة · وجّه بـ A/D"),exit:t("F or Exit car","F أو انزل من السيارة"),
 complete:t("Ready to explore. No XP was awarded.","أصبحت جاهزًا للاستكشاف. لا تُمنح نقاط لهذا التدريب."),
 interrupted:t("Travelling quickly or resetting ends practice. Restart when ready.","الانتقال السريع أو إعادة العالم ينهي التدريب. أعده عندما تصبح جاهزًا."),
 };
 const stage=state.stage,terminal=stage==="complete"||stage==="interrupted",i=trainingSteps.indexOf(stage as typeof trainingSteps[number]);
 const target=stage==="walk"||stage==="run"||stage==="drive"?trainingMetres[stage]:null;
 const value=target===null?0:Math.min(state.distance,target);
 return <section className="city-training-hud" dir={ar?"rtl":"ltr"} aria-label={t("Control practice","تدريب التحكم")} data-training-stage={stage}>
  <div className="cth-head"><span>{t("CONTROL PRACTICE · NO XP","تدريب التحكم · بلا نقاط")}</span><button type="button" data-training-close onClick={onClose} aria-label={t("Close practice","إغلاق التدريب")}>×</button></div>
  <strong aria-live="polite">{terminal?titles[stage]:<><bdi dir="ltr">{i+1}/6</bdi> · {titles[stage]}</>}</strong>
  <p>{hints[stage]}</p>
  {target!==null&&<div className="cth-progress"><progress max={target} value={value} aria-label={t("Travelled metres","الأمتار المقطوعة")}/><bdi dir="ltr">{value.toFixed(1)} / {target} {t("m","م")}</bdi></div>}
  {terminal&&<button data-training-restart onClick={onRestart}>{t("Practice again","أعد التدريب")}</button>}
 </section>
}
