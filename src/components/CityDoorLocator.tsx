"use client";
import {useState} from "react";
import type {Language} from "@/lib/portfolio";
import {normalizeDoorNumber,findDoorPin,type CityDoorPin} from "@/lib/cityBuildingDoors";
import "./cityDoorLocator.css";
export default function CityDoorLocator({lang,mode,x,z,pin,onPin}:{lang:Language;mode:"world"|"map";x:number;z:number;pin:CityDoorPin|null;onPin:(pin:CityDoorPin|null)=>void}){
 const ar=lang==="ar",t=(en:string,a:string)=>ar?a:en;
 const [query,setQuery]=useState(pin?String(pin.number):""),[error,setError]=useState("");
 const mark=()=>{const number=normalizeDoorNumber(query);const next=findDoorPin(query);if(!next){setError(number===null?t("Enter a whole number from 1 to 138.","أدخل رقمًا صحيحًا من ١ إلى ١٣٨."):t("There is no intact entrance for that fictional number.","لا يوجد مدخل سليم لهذا الرقم الخيالي."));return}setError("");onPin(next)};
 return <section className="city-door-locator" data-city-door-locator dir={ar?"rtl":"ltr"}>
  <p>{t("Find one of the 128 intact fictional entrances by number. This marks its location; it does not create a navigable route or teleport the player.","ابحث عن أحد المداخل الخيالية السليمة الـ128 برقمه. يحدد موضعه فقط؛ لا يرسم مسارًا قابلاً للمشي ولا ينقل اللاعب.")}</p>
  <form onSubmit={e=>{e.preventDefault();mark()}}><label>{t("Door number","رقم المدخل")}<input data-city-door-search value={query} onChange={e=>{setQuery(e.target.value);setError("")}} inputMode="numeric" maxLength={5} placeholder="89" aria-invalid={Boolean(error)}/></label><button data-city-door-search-submit type="submit">{t("Mark on map","حدّد على الخريطة")}</button></form>
  {error&&<p role="alert" data-city-door-search-error>{error}</p>}
  {pin&&<div className="city-door-selected" data-city-door-selected={pin.number} role="status"><strong>{pin.kind==="home"?t("Fictional home","بيت خيالي"):t("Fictional shop","متجر خيالي")} <bdi>{pin.number}</bdi></strong>{mode==="world"&&<small><bdi data-city-door-distance>{Math.round(Math.hypot(pin.x-x,pin.z-z))}</bdi> {t("m straight-line · use available streets","م بخط مستقيم · اسلك الشوارع المتاحة")}</small>}<button data-city-door-clear type="button" onClick={()=>{onPin(null);setError("")}}>{t("Clear marker","أزل العلامة")}</button></div>}
 </section>
}
