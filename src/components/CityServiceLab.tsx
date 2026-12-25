"use client";
import {useState} from "react";
import {briefServices,briefScenarios,getBrief,validateBrief,completeBrief,briefText,type BriefService,type BriefScenario} from "@/lib/cityServiceBrief";
import "./cityServiceLab.css";
type Props={lang:"en"|"ar";rewardEligible:boolean;alreadyCompleted:boolean;onComplete:()=>void};
export default function CityServiceLab({lang,rewardEligible,alreadyCompleted,onComplete}:Props){
 const ar=lang==="ar",t=(en:string,a:string)=>ar?a:en;
 const [id,setId]=useState<BriefScenario>("restaurant"),[service,setService]=useState<BriefService|null>(null),[criteria,setCriteria]=useState<string[]>([]),[done,setDone]=useState<readonly BriefScenario[]>([]),[feedback,setFeedback]=useState<"service"|"criteria"|"count"|"ready"|null>(null),[text,setText]=useState<string|null>(null);
 const scenario=getBrief(id);
 function change(next:BriefScenario){setId(next);setService(null);setCriteria([]);setFeedback(null);setText(null)}
 function clearFeedback(){setFeedback(null);setText(null)}
 function toggle(c:string){setCriteria(prev=>prev.includes(c)?prev.filter(v=>v!==c):prev.length<3?[...prev,c]:prev);clearFeedback()}
 function submit(){const result=validateBrief(id,service,criteria);setFeedback(result);if(result!=="ready"||!service){setText(null);return}
  const next=completeBrief(done,id,service,criteria);setDone(next);setText(briefText(id,service,criteria,lang));
  if(next.length===3&&done.length<3&&rewardEligible&&!alreadyCompleted)onComplete()
 }
 function download(){if(!text)return;const url=URL.createObjectURL(new Blob([text],{type:"text/plain;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download="AMK-sample-brief-"+id+".txt";a.click();setTimeout(()=>URL.revokeObjectURL(url),5000)}
 const messages={service:t("Review the audience’s actual task before choosing the type of interface.","راجع مهمة الجمهور الفعلية قبل اختيار نوع الواجهة."),count:t("Choose exactly three acceptance checks.","اختر ثلاثة شروط قبول بالضبط."),criteria:t("Some checks do not address the stated need. Keep the scope purposeful and testable.","بعض الشروط لا تعالج الحاجة المحددة. اجعل النطاق هادفًا وقابلًا للاختبار."),ready:t("Scope ready for review. A sample brief is available below.","النطاق جاهز للمراجعة. الموجز التجريبي متاح أدناه.")};
 return <section className="city-service-lab" dir={ar?"rtl":"ltr"} aria-label={t("Client scope studio","مختبر تحديد النطاق")}>
  <header className="csl-head"><div><span>AMK / {t("CLIENT BRIEF","موجز العمل")}</span><h3>{t("Turn a need into a testable scope","حوّل الحاجة إلى نطاق قابل للاختبار")}</h3></div><b data-brief-progress={done.length}>{done.length}/3</b></header>
  <p>{t("Three fictional briefs. Match each need to a service and three measurable acceptance checks. Nothing is sent to a server.","ثلاثة أمثلة افتراضية. اربط كل حاجة بالخدمة وثلاثة شروط قبول قابلة للقياس. لا يُرسل شيء إلى الخادم.")}</p>
  <div className="csl-scenarios" aria-label={t("Choose a brief","اختر موجزًا")} role="group">{briefScenarios.map(s=><button type="button" key={s.id} data-brief-scenario={s.id} aria-pressed={id===s.id} onClick={()=>change(s.id)}>{done.includes(s.id)?"✓ ":""}{s.title[lang]}</button>)}</div>
  <div className="csl-problem"><small>{t("CLIENT NEED · FICTIONAL","حاجة العميل · افتراضية")}</small><strong>{scenario.title[lang]}</strong><p>{scenario.problem[lang]}</p></div>
  <div className="csl-decision"><fieldset><legend>1. {t("Which service fits?","ما الخدمة المناسبة؟")}</legend>{(Object.keys(briefServices) as BriefService[]).map(k=><label key={k}><input type="radio" name="csl-service" checked={service===k} onChange={()=>{setService(k);clearFeedback()}} data-brief-service={k}/><span>{briefServices[k][lang]}</span></label>)}</fieldset>
  <fieldset><legend>2. {t("Choose three acceptance checks","اختر ثلاثة شروط قبول")} <b>{criteria.length}/3</b></legend>{scenario.criteria.map(c=><label key={c.id}><input type="checkbox" checked={criteria.includes(c.id)} disabled={criteria.length>=3&&!criteria.includes(c.id)} onChange={()=>toggle(c.id)} data-brief-criterion={c.id}/><span>{c.label[lang]}</span></label>)}</fieldset></div>
  <button className="csl-check" data-brief-check onClick={submit} disabled={!service||criteria.length!==3}>{t("Review sample scope","راجع النطاق التجريبي")} ↗</button>
  {feedback&&<p className={feedback==="ready"?"csl-success":"csl-warning"} role="status" data-brief-feedback={feedback}>{messages[feedback]}</p>}
  {text&&<div className="csl-output"><h4>{t("Sample scope brief","موجز نطاق تجريبي")}</h4><div data-brief-output>{text.split("\n\n").map((s,i)=><p key={i}>{s}</p>)}</div><button data-brief-download onClick={download}>{t("Download TXT","تنزيل TXT")} ↓</button></div>}
  {done.length===3?<div className="csl-footer" data-brief-complete>{t("All three scopes reviewed.","تمت مراجعة النطاقات الثلاثة.")} {alreadyCompleted||rewardEligible?t("Mission completed; replay does not award again.","تمت المهمة؛ التكرار لا يمنح نقاطًا إضافية."):t("Practice complete. Finish the earlier chapters for the story reward.","اكتمل التدريب. أنهِ الفصول السابقة للحصول على مكافأة القصة.")}<button onClick={()=>{setDone([]);change("restaurant")}}>{t("Replay","إعادة التدريب")} ↺</button></div>:<p className="csl-footer">{alreadyCompleted?t("Story mission already completed.","مهمة القصة مكتملة سابقًا."):rewardEligible?t("Complete all three for +100 XP.","أكمل الثلاثة لتحصل على +100 XP."):t("Practice is available now; the story reward is locked.","التدريب متاح الآن؛ مكافأة القصة مقفلة.")}</p>}
 </section>
}
