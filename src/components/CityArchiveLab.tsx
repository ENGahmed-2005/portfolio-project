"use client";
import {useRef,useState} from "react";
import {projects,pagePath,type Language} from "@/lib/portfolio";
import {archiveProjects,archiveEvidence,initialArchive,viewArchiveEvidence,evaluateArchive,archiveComplete,type ArchiveProject} from "@/lib/cityArchiveLab";
import "./cityArchiveLab.css";
type Props={lang:Language;rewardEligible:boolean;alreadyCompleted:boolean;onComplete:()=>void;onVisitProject:(id:ArchiveProject)=>void;onTryEarlier:()=>void};
export default function CityArchiveLab({lang,rewardEligible,alreadyCompleted,onComplete,onVisitProject,onTryEarlier}:Props){
 const ar=lang==="ar",t=(en:string,a:string)=>ar?a:en;
 const [project,setProject]=useState<ArchiveProject>("menupilot"),[index,setIndex]=useState(0),[state,setState]=useState(initialArchive);
 const [choice,setChoice]=useState<number|null>(null),[feedback,setFeedback]=useState<"correct"|"wrong"|"unseen"|"invalid"|null>(null),[loadError,setLoadError]=useState(false),[imageRevision,setImageRevision]=useState(0);
 const rewarded=useRef(false);const p=projects[project],pText=p[lang],e=archiveEvidence[project],complete=archiveComplete(state),verified=state.cleared.includes(project);
 const chooseProject=(id:ArchiveProject)=>{setProject(id);setIndex(0);setChoice(null);setFeedback(null);setLoadError(false)};
 const setView=(i:number)=>{setIndex(i);setLoadError(false)};
 const submit=()=>{if(choice===null)return;const r=evaluateArchive(state,project,choice);setState(r.state);setFeedback(r.result);
  if(archiveComplete(r.state)&&rewardEligible&&!alreadyCompleted&&!rewarded.current){rewarded.current=true;onComplete()}};
 const replay=()=>{setImageRevision(v=>v+1);setState(initialArchive());chooseProject("menupilot")};
 return <section className="archive-lab" data-archive-project={project} data-archive-complete={complete?"yes":"no"} data-archive-checked={state.cleared.length}>
  <div className="ca-head"><div><span>{t("PROJECT EVIDENCE","أدلّة المشاريع")}</span><h3>{t("The portfolio curator","أمين معرض الأعمال")}</h3></div><strong className="ca-score">{state.cleared.length}/3 {t("verified","موثّق")} {rewardEligible&&!alreadyCompleted? "· +100 XP":""}</strong></div>
  <p className="ca-intro">{t("Inspect the actual case-study images, then select the claim they support. No screenshot alone proves deployment, sales, or a learning outcome.","اطّلع على صور دراسات الحالة الفعلية ثم اختر الادّعاء الذي تدعمه. الصورة وحدها لا تثبت النشر أو المبيعات أو نتيجة تعليمية.")}</p>
  <div className="ca-arcade"><span className="ca-arcade-mark" aria-hidden="true">هـ</span><div><small>{t("EARLIER WORK · PLAYABLE","من الأرشيف · قابل للعب")}</small><h4>{t("Super Haa Adventure","مغامرة الهاء الخارقة")}</h4><p>{t("Try an earlier Arabic game. Your exhibit answers stay here; this practice earns no city XP.","جرّب لعبة عربية من أعمال أحمد السابقة. تبقى إجابات المعرض محفوظة هنا، والتمرين لا يمنح نقاط المدينة.")}</p></div><button type="button" data-archive-try-haa aria-haspopup="dialog" onClick={onTryEarlier}>{t("Play the earlier project","العب المشروع السابق")}</button></div>
  <nav className="ca-tabs" aria-label={t("Project exhibits","معروضات المشاريع")}>{archiveProjects.map(id=><button key={id} type="button" data-archive-tab={id} aria-pressed={project===id} onClick={()=>chooseProject(id)}><span>{projects[id][lang].name}</span>{state.cleared.includes(id)&&<span aria-label={t("Verified","موثّق")}>✓</span>}</button>)}</nav>
  <div className="ca-project"><div><span className="ca-field">{pText.field}</span><h4>{pText.name}</h4><p>{pText.summary}</p></div><div className="ca-links"><a href={pagePath(lang,project)}>{t("Full case study","دراسة الحالة كاملة")} ↗</a><button type="button" onClick={()=>onVisitProject(project)}>{t("Quick visit to project station","انتقال سريع لمحطة المشروع")} ↗</button></div></div>
  <div className="ca-evidence">
   <div className="ca-visual">
    <div className="ca-image" data-archive-image={p.images[index]}>
     <img key={project+":"+index+":"+imageRevision} src={"/media/"+p.images[index]} width={p.size[index][0]} height={p.size[index][1]} alt={pText.alt[index]} onLoad={()=>{setState(s=>viewArchiveEvidence(s,project,index));setLoadError(false)}} onError={()=>setLoadError(true)}/>
    </div>
    <div className="ca-views" aria-label={t("Evidence views","صور الدليل")}>{[0,1].map(i=><button key={i} type="button" data-archive-view={i} aria-pressed={index===i} onClick={()=>setView(i)}>{t("View","الصورة")} {i+1} {(state.seen[project]&(1<<i))!==0?"✓":""}</button>)}</div>
    <p className="ca-caption">{loadError?t("The image could not be loaded; the case-study link remains available.","تعذّر تحميل الصورة؛ رابط دراسة الحالة متاح."):pText.caption[index]}</p>
   </div>
   <div className="ca-context"><h4>{t("My contribution","مساهمتي")}</h4><b>{pText.role}</b><p>{pText.brief}</p><h4>{t("Interface decision","قرار الواجهة")}</h4><p>{pText.decision}</p><div>{p.tools.map(tool=><span key={tool} className="ca-tag"><bdi>{tool}</bdi></span>)}</div></div>
  </div>
  <div className="ca-question" data-archive-seen={state.seen[project]}><div className="ca-question-head"><h4>{t("Which claim is supported?","أي ادّعاء تدعمه الأدلة؟")}</h4><span>{(state.seen[project]&1?1:0)+(state.seen[project]&2?1:0)}/2 {t("images","صور")}</span></div>
   <fieldset><legend className="ca-hidden">{t("Choose supported claim","اختر الادّعاء المدعوم")}</legend>{e[lang].options.map((option,i)=><label key={i} className={choice===i?"ca-active":""}><input type="radio" name={"evidence-"+project} data-archive-choice={i} checked={choice===i} onChange={()=>{setChoice(i);setFeedback(null)}}/><span>{option}</span></label>)}</fieldset>
   {state.seen[project]!==3&&<p className="ca-hint">{t("View both evidence images before checking your answer.","اعرض صورتي الدليل قبل التحقّق من إجابتك.")}</p>}
   <button type="button" data-archive-check className="ca-check" disabled={state.seen[project]!==3||choice===null} onClick={submit}>{t("Check evidence","تحقّق من الدليل")}</button>
   {feedback&&<p role="status" className={feedback==="correct"?"ca-correct":"ca-wrong"}>{feedback==="correct"?"✓ "+e[lang].explain:t("This claim is not supported by the two images. Inspect the evidence and try again.","لا تدعم الصورتان هذا الادّعاء. راجع الدليل وحاول مجددًا.")}</p>}
   {verified&&!feedback&&<p className="ca-correct">{t("✓ Exhibit verified","✓ تم توثيق المعروض")}</p>}
  </div>
  {complete&&<div className="ca-finished" role="status"><strong>{t("All three exhibits verified!","وثّقت المعروضات الثلاثة!")}</strong><p>{rewardEligible?t("Exhibit mission complete. Reward is awarded once per journey.","أتممت مهمة المعرض. تُمنح المكافأة مرة واحدة في الرحلة."):t("Practice complete. Story rewards unlock in the active chapter.","أتممت التمرين. تُفتح مكافآت القصة في الفصل النشط.")}</p><button type="button" data-archive-replay onClick={replay}>{t("Replay exhibits","أعد التمرين")}</button></div>}
 </section>
}
