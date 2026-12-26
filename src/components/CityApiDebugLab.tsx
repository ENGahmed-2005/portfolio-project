"use client";
import {useState} from "react";
import type {Language} from "@/lib/portfolio";
import {apiIncidents,createApiDebug,selectIncident,respondToIncident} from "@/lib/cityApiDebug";
import "./cityPernLab.css";

export default function CityApiDebugLab({lang}:{lang:Language}){
 const [state,setState]=useState(createApiDebug),ar=lang==="ar",t=(en:string,a:string)=>ar?a:en;
 const incident=apiIncidents[state.active],solved=state.resolved.includes(incident.id),complete=state.resolved.length===apiIncidents.length;
 const feedback=state.last?.caseId===incident.id?incident.choices[state.last.choice].feedback:null;
 const next=apiIncidents.findIndex(i=>!state.resolved.includes(i.id));
 return <section className="pern-lab api-debug-lab" dir={ar?"rtl":"ltr"} data-api-debug-lab data-debug-count={state.resolved.length} data-debug-incident={incident.id} data-debug-solved={solved}>
  <header><span>AMK / PERN DEBUG DESK</span><h3>{t("Diagnose API failures","مختبر تصحيح أخطاء API")}</h3><p>{t("Six fictional frontend incidents. Choose the safe response to each failed HTTP request. All recovery responses are simulated, not real calls.","ست حالات افتراضية لمطوّر الواجهات. اختر الاستجابة المناسبة لكل طلب HTTP فاشل. كل نتائج التعافي محاكاة محلية، وليست طلبات حقيقية.")}</p></header>
  <div className="api-debug-progress" role="status"><strong>{t("Cases resolved","الحالات المحلولة")}: <bdi>{state.resolved.length}/{apiIncidents.length}</bdi></strong><progress aria-label={t("Cases resolved","الحالات المحلولة")} value={state.resolved.length} max={apiIncidents.length}/></div>
  <div className="api-debug-cases" role="group" aria-label={t("Incident cases","حالات المختبر")}>{apiIncidents.map((item,i)=><button type="button" key={item.id} data-debug-case={item.id} aria-pressed={i===state.active} onClick={()=>setState(s=>selectIncident(s,i))}><bdi>{item.status}</bdi> {state.resolved.includes(item.id)?"✓":"·"} {item.title[lang]}</button>)}</div>
  <div className="api-debug-grid">
   <div className="pern-code"><strong>{t("Failed request","الطلب الفاشل")}</strong><pre dir="ltr">{incident.request}</pre></div>
   <div className="pern-result"><strong data-debug-status>HTTP {incident.status}</strong><pre dir="ltr">{incident.error}</pre></div>
  </div>
  <h4>{t("How should the frontend respond?","كيف ينبغي أن تتصرّف الواجهة؟")}</h4>
  <div className="api-debug-actions">{incident.choices.map((choice,i)=><button type="button" key={i} data-debug-choice={i} disabled={solved} data-answer={solved&&choice.correct?"correct":state.last?.caseId===incident.id&&state.last.choice===i?"wrong":undefined} onClick={()=>setState(s=>respondToIncident(s,i))}>{solved&&choice.correct?"✓ ":state.last?.caseId===incident.id&&state.last.choice===i?"↺ ":""}{choice.label[lang]}</button>)}</div>
  {feedback&&<p role="status" className="api-debug-feedback" data-debug-feedback={state.last?.correct?"correct":"wrong"}>{state.last?.correct?"✓":"↺"} {feedback[lang]}</p>}
  {solved&&<div className="api-debug-recovery" data-debug-recovery><p><strong>{t("Illustrative recovery","التعافي التوضيحي")}</strong> · <bdi>HTTP {incident.recoveryStatus}</bdi></p><pre dir="ltr">{incident.recoveryRequest}{"\n\n"}{incident.recoveryBody}</pre><p data-debug-ui-state>{incident.state[lang]}</p></div>}
  {complete?<p className="pern-complete" role="status" data-debug-complete>{t("✓ All six fictional incidents resolved. Practice only; no additional story reward.","✓ حللت الحالات الافتراضية الست. تدريب فقط، دون نقاط قصة إضافية.")}</p>:solved&&<button type="button" data-debug-next onClick={()=>setState(s=>selectIncident(s,next))}>{t("Next unresolved case","انتقل إلى الحالة التالية")}</button>}
  <button type="button" data-debug-reset onClick={()=>setState(createApiDebug())}>{t("Reset practice","إعادة التدريب")}</button>
 </section>;
}
