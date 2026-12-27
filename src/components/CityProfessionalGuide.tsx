"use client";
import {useMemo,useRef,useState} from "react";
import {professionalZones,filterProfessionalContent,type DirectLabId,type ProfessionalZone} from "@/lib/cityProfessionalDistricts";
import {places,type CityId} from "@/lib/city";
import type {CityProgress} from "@/lib/cityProgress";
import type {Language} from "@/lib/portfolio";
import "./cityProfessionalGuide.css";

type Props={lang:Language;progress:CityProgress;mode:"map"|"world";disabled:boolean;highlight:string|null;
 onHighlight:(zone:string)=>void;onGuide:(id:CityId)=>void;onQuick:(id:CityId)=>void;
 onTry:(id:DirectLabId)=>void;onEvidence:()=>void;onEducation:()=>void;onSkills:()=>void};
export default function CityProfessionalGuide({lang,progress,mode,disabled,highlight,onHighlight,onGuide,onQuick,onTry,onEvidence,onEducation,onSkills}:Props){
 const ar=lang==="ar",t=(en:string,arabic:string)=>ar?arabic:en;
 const [query,setQuery]=useState("");const input=useRef<HTMLInputElement>(null);const found=useMemo(()=>filterProfessionalContent(query,places),[query]);
 const badge=(id:CityId)=>progress.completed.includes(id)?t("Completed","مكتملة"):progress.visited.includes(id)?t("Visited","مزارة"):t("Not visited","لم تُزر");
 const action=(z:ProfessionalZone)=>z.action==="education"?onEducation:z.action==="evidence"?onEvidence:onSkills;
 return <section data-city-professional-guide className="city-prof-guide" aria-label={t("Professional districts","المناطق المهنية")} dir={ar?"rtl":"ltr"}>
  <div className="city-prof-intro"><span>AMK / {t("PROFESSIONAL TRAIL","مسار مهني")}</span><h3>{t("Try the projects","جرّب المشاريع")}</h3><p>{t("Open a local simulation directly, without travel, points or a real account.","افتح محاكاة محلية مباشرة دون انتقال أو نقاط أو حساب حقيقي.")}</p></div>
  <label className="city-prof-search">{t("Find a project or skill","ابحث عن مشروع أو مهارة")}<input ref={input} type="search" data-prof-search value={query} maxLength={80} placeholder={t("MenuPilot, React, CV","خطوة، React، CV")} onChange={e=>setQuery(e.target.value)} onKeyDown={e=>{if(e.key==="Escape"&&query){e.preventDefault();e.stopPropagation();setQuery("")}}}/></label>
  {found.active&&<div className="city-prof-search-result"><small data-prof-results={found.count} role="status">{found.count?t("Results: ","النتائج: ")+found.count:t("No matches","لا نتائج")}</small><button type="button" data-prof-clear onClick={()=>{setQuery("");input.current?.focus()}}>{t("Clear","مسح")}</button></div>}
  <div className="city-prof-try">{found.labs.map(lab=><button type="button" key={lab.id} data-city-try-lab={lab.id} disabled={disabled} onClick={()=>onTry(lab.id)} aria-haspopup="dialog"><strong>{lab[lang]}</strong><small>{lab.hint[lang]}</small><span>{t("Try project","جرّب المشروع")} ↗</span></button>)}</div>
  <div className="city-prof-intro"><h3>{found.active?t("Matches","النتائج"):t("Seven professional areas","سبع مناطق مهنية")}</h3><p>{t("Numbered places match the map. Other links open content directly.","الأرقام تطابق الخريطة. الروابط الأخرى تفتح المحتوى مباشرة.")}</p></div>
  <div className="city-prof-zone-grid">{found.zones.map(({zone:z,stations,action:showAction,haa})=>{
   const i=professionalZones.indexOf(z);
   const count=z.stations.filter(id=>progress.visited.includes(id)||progress.completed.includes(id)).length;
   return <section key={z.id} data-prof-zone={z.id} className="city-prof-zone" data-highlight={highlight===z.id?"yes":"no"}>
    <div className="city-prof-zone-head"><div><small>{t("AREA","منطقة")} <bdi>{String(i+1).padStart(2,"0")}</bdi></small><strong>{z[lang]}</strong><p>{z.description[lang]}</p></div><button type="button" data-prof-highlight={z.id} aria-pressed={highlight===z.id} onClick={()=>onHighlight(z.id)} aria-label={t("Highlight "+z.en+" on map","حدّد "+z.ar+" على الخريطة")}>⌖</button></div>
    <small className="city-prof-state">{z.stations.length?<><bdi>{count}/{z.stations.length}</bdi> {t("visited","مزارة")}</>:t("Direct content","محتوى مباشر")}</small>
    {stations.map(id=>{const p=places.find(v=>v.id===id)!;return <div key={id} className="city-map-destination"><button className="city-map-row" data-city-map-guide={id} disabled={disabled} onClick={()=>onGuide(id)}><span className="city-index" style={{background:p.color}}>{p.district}</span><span>{p[lang]}<small className="city-prof-badge" data-discovery={progress.completed.includes(id)?"complete":progress.visited.includes(id)?"visited":"new"}>{badge(id)}</small></span><span aria-hidden="true">↗</span></button>{mode==="world"&&<button type="button" className="city-map-quick" disabled={disabled} onClick={()=>onQuick(id)} aria-label={t("Quick visit "+p.en,"انتقال سريع إلى "+p.ar)}>{t("Quick visit","انتقال سريع")}</button>}</div>})}
    {showAction&&<button className="city-prof-content" type="button" data-prof-action={z.action} disabled={disabled} onClick={action(z)}>{z.action==="education"?t("Education & training","الدراسة والتدريب"):z.action==="evidence"?t("Open achievement board","افتح مجلس الإنجازات"):t("Open skill experiments","افتح تجارب المهارات")} ↗</button>}{haa&&<button className="city-prof-content city-prof-extra" type="button" data-city-try-haa disabled={disabled} onClick={()=>onTry("haa")} aria-haspopup="dialog">{t("Super Haa Adventure · earlier work","مغامرة الهاء الخارقة · عمل سابق")} ↗</button>}
   </section>
  })}</div>
 </section>
}
