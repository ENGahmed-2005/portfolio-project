import {useEffect,useRef,useState} from "react";
import {pagePath,projects,copy,type Language} from "@/lib/portfolio";
import type {Host} from "@/lib/cityHosts";
import "./cityConversation.css";

export default function CityConversation({host,lang,completed,onClose}:{
 host:Host; lang:Language; completed:number; onClose:()=>void;
}){
 const dialog=useRef<HTMLDialogElement>(null);
 const [topic,setTopic]=useState(0);
 useEffect(()=>{dialog.current?.showModal()},[]);
 const t=(en:string,ar:string)=>lang==="ar"?ar:en;
 const wave=host.id==="wave";
 const slug=wave?"rukza":"menupilot";
 const project=projects[slug][lang];
 const recruiter=pagePath(lang)+"recruiter/";
 const topics=[
  [t("What does Ahmed build?","ماذا يبني أحمد؟"),[copy[lang].name,copy[lang].role,copy[lang].place].join(" · "),t("Recruiter Mode","وضع التوظيف"),recruiter],
  [project.name,project.role+" · "+project.summary,t("Read the case study","اقرأ دراسة الحالة"),pagePath(lang,slug)],
  [t("Where can I practise?","أين أجرّب؟"),wave?t("Choose React in the skill tree and start a focus session in Rukza.","اختر React من شجرة المهارات وابدأ جلسة تركيز في رُكزة."):t("Choose REST APIs to follow a simulated order from the guest to the café team.","اختر REST APIs لتتبع طلب محلي من الضيف إلى طاقم المقهى."),t("Open skill tree","افتح شجرة المهارات"),recruiter+"#skills"]
 ];
 return <dialog className="host-chat" ref={dialog} onClose={onClose} onKeyDown={e=>e.stopPropagation()} aria-labelledby="host-title">
   <header><span style={{background:host.color}} aria-hidden="true">•‿•</span>
    <h2 id="host-title">{host[lang]} · {t("Fictional guide","دليل خيالي")}</h2>
    <button data-host-close onClick={()=>dialog.current?.close()} aria-label={t("Close conversation","أغلق الحوار")}>×</button>
   </header>
   <p>{completed?t("Welcome back! Missions completed: ","أهلًا بعودتك! عدد المهام المكتملة: ")+completed:wave?t("Welcome to Gaza’s Creative City. What would you like to explore?","أهلًا بك في مدينة غزة الإبداعية. ماذا تودّ أن تستكشف؟"):t("Welcome to MenuPilot! Curious how an order reaches the team?","أهلًا بك في مقهى MenuPilot! كيف يصل الطلب إلى الفريق؟")}</p>
   <nav aria-label={t("Conversation topics","مواضيع الحوار")}>{topics.map(([label],i)=><button key={i} data-topic={i} aria-pressed={topic===i} onClick={()=>setTopic(i)}>{label}</button>)}</nav>
   <div aria-live="polite"><p>{topics[topic][1]}</p><a href={topics[topic][3]}>{topics[topic][2]}</a></div>
 </dialog>
}
