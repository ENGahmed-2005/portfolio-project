"use client";
import {useRef,useState} from "react";
import {cityStationShareUrl} from "@/lib/cityStationShare";
import type {CityId} from "@/lib/city";
import type {Language} from "@/lib/portfolio";
import "./cityStationShare.css";
export default function CityStationShare({lang,id}:{lang:Language;id:CityId}){
 const t=(en:string,ar:string)=>lang==="ar"?ar:en,url=cityStationShareUrl(lang,id),[shown,setShown]=useState(false),[copied,setCopied]=useState(false),field=useRef<HTMLInputElement>(null);
 async function copy(){setCopied(false);try{await navigator.clipboard.writeText(url);setCopied(true)}catch{setShown(true);requestAnimationFrame(()=>{field.current?.focus();field.current?.select()})}}
 return <section className="city-station-share" aria-label={t("Share station link","مشاركة رابط المحطة")}><button type="button" data-city-station-share={id} onClick={()=>void copy()}>{t("Copy station link","انسخ رابط المحطة")} ↗</button><button type="button" data-city-station-show-link aria-expanded={shown} onClick={()=>setShown(v=>!v)}>{shown?t("Hide link","أخفِ الرابط"):t("Show link","اعرض الرابط")}</button>{shown&&<label>{t("Public station invitation","رابط المحطة العام")}<input ref={field} data-city-station-url type="url" value={url} readOnly dir="ltr" onFocus={e=>e.target.select()}/></label>}<p role="status">{copied?t("Link copied. The visitor can choose to open this station without 3D.","نُسخ الرابط. يمكن للزائر اختيار فتح هذه المحطة دون تحميل 3D."):shown?t("Select and copy the link if the clipboard is unavailable.","حدّد الرابط وانسخه إذا لم تتوفر الحافظة."):""}</p></section>
}
