"use client";
import "./cityGraphicsAdvice.css";

/** A renderer-specific recommendation, never a forced quality change. */
export default function CityGraphicsAdvice({lang,onChoose,onKeep}:{lang:"ar"|"en";onChoose:(tier:"balanced"|"lite")=>void;onKeep:()=>void}){
 const t=(en:string,ar:string)=>lang==="ar"?ar:en;
 return <aside className="city-graphics-advice" data-city-graphics-advice="software" aria-label={t("Graphics recommendation","اقتراح جودة الرسومات")} dir={lang==="ar"?"rtl":"ltr"}>
   <div><strong>{t("HD · software renderer detected","HD · تم اكتشاف رسومات معالجة برمجيًا")}</strong><p>{t("HD may run slowly here. Balanced reduces effects; Lite uses lighter models. Your progress stays the same.","قد يكون HD بطيئًا هنا. المتوازن يقلّل المؤثرات، والخفيف يستخدم مجسّمات أخف. يبقى تقدمك كما هو.")}</p></div>
   <div className="city-graphics-advice-actions"><button type="button" data-city-quality-advice-choice="balanced" onClick={()=>onChoose("balanced")}>{t("Balanced","متوازن")}</button><button type="button" data-city-quality-advice-choice="lite" onClick={()=>onChoose("lite")}>{t("Lite","خفيف")}</button><button type="button" data-city-quality-advice-keep onClick={onKeep}>{t("Keep HD","ابقَ على HD")}</button></div>
 </aside>
}
