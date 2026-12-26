"use client";
import {useEffect,useState} from "react";
import {copy,projects,type Language,type ProjectSlug} from "@/lib/portfolio";

/** Role and case-study text are local. The optional real image is fetched
 * only on an explicit expansion, not merely opening the destination. */
export default function CityProjectEvidence({id,lang,online}:{id:ProjectSlug;lang:Language;online:boolean}){
 const [open,setOpen]=useState(false),[failed,setFailed]=useState(false);
 const project=projects[id],info=project[lang],ar=lang==="ar";
 const t=(en:string,a:string)=>ar?a:en;
 useEffect(()=>{if(online)setFailed(false)},[online]);
 return <details className="city-project-evidence city-evidence-media" data-city-project-evidence={id} onToggle={e=>{const next=e.currentTarget.open;setOpen(next);if(next)setFailed(false)}}>
   <summary>{t("Actual "+info.name+" case-study evidence","دليل مشروع "+info.name+" الحقيقي")}</summary>
   {open&&<>{online&&!failed?<img data-city-evidence-img src={"/media/"+project.images[0]} alt={info.alt[0]} decoding="async" onError={()=>setFailed(true)}/>:<p className="city-media-note" data-city-evidence-placeholder={online?"error":"offline"} role="status">{online?t("The screenshot could not load. Close and reopen this section to retry.","تعذّر تحميل الصورة. أغلق القسم وافتحه مجددًا للمحاولة."):t("Screenshot needs a connection. The case-study text remains available.","تحتاج الصورة إلى اتصال؛ يبقى وصف دراسة الحالة متاحًا.")}</p>}
   <p><b>{copy[lang].roleLabel}: {info.role}</b></p><p>{info.brief}</p>
   <div>{project.tools.map(x=><span className="city-skill-tag" key={x}>{x}</span>)}</div></>}
 </details>
}
