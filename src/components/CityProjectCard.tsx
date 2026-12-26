"use client";
import {useEffect,useState} from "react";
import {projectSlugs,projects,type Language,type ProjectSlug} from "@/lib/portfolio";
import {evidenceKey,milestones,readCards,updateCards} from "@/lib/evidenceCards";
import "./cityProjectCard.css";
const ids=[...projectSlugs,...milestones];
/** Explicit local bookmark, not an automatic quest award or certificate. */
export default function CityProjectCard({lang,id,boardOpen,onView}:{lang:Language;id:ProjectSlug;boardOpen:boolean;onView:()=>void}){
 const t=(en:string,ar:string)=>lang==="ar"?ar:en,[saved,setSaved]=useState(false),[availability,setAvailability]=useState<"loading"|"ready"|"blocked">("loading");
 useEffect(()=>{const refresh=()=>{try{setSaved(readCards(localStorage.getItem(evidenceKey),ids).includes(id));setAvailability("ready")}catch{setAvailability("blocked")}};refresh();const onStorage=(e:StorageEvent)=>{if(!e.key||e.key===evidenceKey)refresh()};window.addEventListener("storage",onStorage);return()=>window.removeEventListener("storage",onStorage)},[id,boardOpen]);
 function save(){if(saved||availability!=="ready")return;try{const cards=updateCards(readCards(localStorage.getItem(evidenceKey),ids),id,true,ids);localStorage.setItem(evidenceKey,JSON.stringify(cards));setSaved(true)}catch{setAvailability("blocked")} }
 return <section className="city-project-card" data-city-project-card={id} aria-label={t("Project evidence card","بطاقة دليل المشروع")}><div><b>{projects[id][lang].name}</b><small>{t("Case-study bookmark · saved on this device, separate from story XP.","بطاقة دراسة الحالة · تُحفظ على جهازك، منفصلة عن نقاط القصة.")}</small></div><div className="city-project-card-actions"><button type="button" data-city-card-save={id} data-city-card-saved={saved?"yes":"no"} aria-disabled={saved||availability!=="ready"} onClick={save}>{saved?t("Saved locally ✓","محفوظة محليًا ✓"):t("Save project card","احفظ بطاقة المشروع")}</button><button type="button" aria-haspopup="dialog" data-city-card-collection onClick={onView}>{t("My collection","مجموعتي")}</button></div><p role="status">{availability==="blocked"?t("Local storage is unavailable; this card was not saved.","الحفظ المحلي غير متاح؛ لم تُحفظ البطاقة."):saved?t("Card belongs to your local collection, not a real-world qualification.","أُضيفت البطاقة إلى مجموعتك المحلية، وليست شهادة مهنية."):""}</p></section>
}
