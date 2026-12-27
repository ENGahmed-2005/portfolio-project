"use client";
import {useRef,useState,type CSSProperties,type PointerEvent} from "react";
import CityQualityChoices from "./CityQualityChoices";
import {pagePath,type Language} from "@/lib/portfolio";
import "./cityArrival.css";

export type ArrivalStage="engine"|"world"|"render"|"ready";
type Tier="lite"|"balanced"|"hd";
type Block={x:number;y:number;w:number;d:number;h:number;kind:string};
const blocks:readonly Block[]=[
 {x:94,y:18,w:44,d:37,h:38,kind:"cream"},
 {x:156,y:13,w:43,d:46,h:61,kind:"sage"},
 {x:238,y:18,w:44,d:39,h:48,kind:"cream"},
 {x:295,y:13,w:47,d:48,h:79,kind:"sand"},
 {x:98,y:78,w:39,d:48,h:29,kind:"sand"},
 {x:159,y:77,w:38,d:45,h:47,kind:"teal"},
 {x:240,y:79,w:43,d:42,h:66,kind:"cream"},
 {x:300,y:85,w:42,d:37,h:37,kind:"sage"},
 {x:99,y:183,w:37,d:43,h:41,kind:"sage"},
 {x:156,y:187,w:43,d:37,h:29,kind:"sand"},
 {x:239,y:181,w:45,d:46,h:57,kind:"teal"},
 {x:299,y:179,w:43,d:44,h:50,kind:"cream"},
 {x:96,y:236,w:43,d:28,h:20,kind:"cream"},
 {x:298,y:238,w:44,d:28,h:24,kind:"sand"},
];
function Block({b}:{b:Block}){const style={left:b.x,top:b.y,width:b.w,height:b.d,"--h":b.h+"px"} as CSSProperties;return <span className={"arrival-block arrival-"+b.kind} style={style}><i className="arrival-roof"/><i className="arrival-wall front"/><i className="arrival-wall back"/><i className="arrival-wall west"/><i className="arrival-wall east"/><i className="arrival-roof-detail"/></span>}
const clamp=(n:number,min:number,max:number)=>Math.min(max,Math.max(min,n));
function CityModel({lang,loading}:{lang:Language;loading:boolean}){
 const ar=lang==="ar",t=(en:string,arabic:string)=>ar?arabic:en;
 const [yaw,setYaw]=useState(-28),[pitch,setPitch]=useState(54);
 const drag=useRef<{id:number;x:number;y:number;yaw:number;pitch:number}|null>(null);
 const turn=(n:number)=>setYaw(y=>clamp(y+n,-145,145));
 const down=(e:PointerEvent<HTMLDivElement>)=>{if(e.button!==0||drag.current)return;drag.current={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,pitch};e.currentTarget.setPointerCapture(e.pointerId)};
 const move=(e:PointerEvent<HTMLDivElement>)=>{const d=drag.current;if(!d||d.id!==e.pointerId)return;setYaw(clamp(Math.round(d.yaw+(e.clientX-d.x)*.55),-145,145));setPitch(clamp(Math.round(d.pitch-(e.clientY-d.y)*.32),34,70))};
 const reset=()=>{setYaw(-28);setPitch(54)};
 return <div className="arrival-model" dir="ltr" data-arrival-model data-arrival-yaw={yaw} data-arrival-pitch={pitch}>
  <div className="arrival-model-caption"><span><i/> AMK / 01</span><span>{t("COASTAL CITY MODEL","مجسّم المدينة الساحلية")}</span></div>
  <div className="arrival-model-view" data-arrival-viewport role="group" aria-label={t("Interactive three-dimensional city miniature. Drag to rotate or use the buttons.","مجسّم مدينة ثلاثي الأبعاد تفاعلي. اسحب للتدوير أو استخدم الأزرار.")} onPointerDown={down} onPointerMove={move} onPointerUp={()=>drag.current=null} onPointerCancel={()=>drag.current=null} onLostPointerCapture={()=>drag.current=null}>
   <div className="arrival-world" style={{"--yaw":yaw+"deg","--pitch":pitch+"deg"} as CSSProperties} aria-hidden="true">
    <div className="arrival-plinth"><i className="plinth-front"/><i className="plinth-back"/><i className="plinth-west"/><i className="plinth-east"/></div>
    <div className="arrival-ground">
     <div className="arrival-sea"/><div className="arrival-shore"/><div className="arrival-coast-road"/><div className="arrival-avenue"/><div className="arrival-lane lane-a"/><div className="arrival-lane lane-b"/>
     <div className="arrival-canal"/><div className="arrival-bridge bridge-a"/><div className="arrival-bridge bridge-b"/>
     {blocks.map((b,i)=><Block b={b} key={i}/>)}
     {[{x:102,y:64},{x:187,y:64},{x:252,y:65},{x:324,y:67},{x:103,y:173},{x:182,y:170},{x:256,y:169},{x:327,y:171},{x:78,y:34},{x:77,y:95},{x:76,y:195},{x:76,y:252}].map((p,i)=><i key={i} className="arrival-tree" style={{left:p.x,top:p.y}}/>)}
     <span className="arrival-roadster"><i/></span><span className="arrival-project-marker marker-a"/><span className="arrival-project-marker marker-b"/><span className="arrival-project-marker marker-c"/>
     <span className="arrival-plate">AMK</span>
    </div>
   </div>
   <div className="arrival-model-coordinates" aria-hidden="true">GAZA INSPIRED <i/> <span> / </span> CONCEPT MODEL</div>
  </div>
  <div className="arrival-model-controls" dir={ar?"rtl":"ltr"}>
   <button type="button" data-arrival-turn="left" onClick={()=>turn(-18)} aria-label={t("Rotate model left","دوّر المجسّم إلى اليسار")}>↶</button>
   <button type="button" data-arrival-reset onClick={reset} aria-label={t("Reset view","إعادة المنظور")}>{t("Reset view","إعادة المنظور")}</button>
   <button type="button" data-arrival-turn="right" onClick={()=>turn(18)} aria-label={t("Rotate model right","دوّر المجسّم إلى اليمين")}>↷</button>
   <span>{loading?t("Explore while downloading","استكشف أثناء التحميل"):t("Drag to rotate","اسحب للتدوير")}</span>
  </div>
 </div>
}

export default function CityArrival({lang,mode,stage,slow,hydrated,checkpointLabel,resumeWanted,onResume,onChoose,onMap,onCancel,sharedStationLabel,onSharedStation}:{
 lang:Language;mode:"ready"|"loading";stage:ArrivalStage;slow:boolean;hydrated:boolean;
 checkpointLabel?:string|null;resumeWanted:boolean;onResume:(value:boolean)=>void;onChoose:(tier:Tier)=>void;onMap:()=>void;onCancel:()=>void;sharedStationLabel?:string;onSharedStation:()=>void;
}){
 const ar=lang==="ar",t=(en:string,arabic:string)=>ar?arabic:en,loading=mode==="loading";
 const step=stage==="engine"?1:stage==="world"?2:stage==="render"?3:4;
 const labels=[t("Download game engine","تحميل محرك اللعبة"),t("Build city geometry","تجهيز مجسمات المدينة"),t("Render the first view","رسم المشهد الأول"),t("Playable world","العالم جاهز")];
 return <div className="city-arrival" data-arrival-mode={mode} data-loading-stage={loading?stage:"idle"} dir={ar?"rtl":"ltr"}>
  <CityModel lang={lang} loading={loading}/>
  <div className="arrival-content">
   <div className="arrival-eyebrow"><span className="arrival-signal"/>{loading?t("ESTABLISHING SESSION","جارٍ تجهيز اللعبة"):t("THE INTERACTIVE PORTFOLIO","معرض أعمال تفاعلي")}</div>
   <h2>{loading?t("Your world is loading.","عالمك قيد التحميل."):t("Enter the city.","ادخل المدينة.")}</h2>
   <p>{loading?t("Rotate the city model while the playable world prepares. Detailed HD assets may continue loading after you enter.","دوّر مجسّم المدينة أثناء تجهيز العالم القابل للعب. قد يستمر تحميل تفاصيل HD بعد الدخول."):t("A coastal open world of projects, code and ideas. Explore Ahmed Kahlout’s story on foot, by car or on the map.","عالم ساحلي مفتوح من المشاريع والأكواد والأفكار. استكشف رحلة أحمد الكحلوت مشياً أو بالسيارة أو عبر الخريطة.")}</p>
   {loading?<div className="arrival-loading-detail">
    <div className="arrival-progress-heading"><span role="status" aria-live="polite" data-arrival-status>{labels[step-1]}</span><bdi>{String(step).padStart(2,"0")} / {String(labels.length).padStart(2,"0")}</bdi></div>
    <ol className="arrival-steps" aria-label={t("Actual loading stages","مراحل التحميل الفعلية")}>{labels.map((s,i)=><li key={i} data-step={i+1<step?"done":i+1===step?"active":"waiting"}><span aria-hidden="true"/><span>{s}</span></li>)}</ol>
    <button className="city-cancel-load arrival-cancel" type="button" onClick={onCancel}>{t("Cancel and play on map","إلغاء واستخدام الخريطة")}</button>
   </div>:<>{checkpointLabel&&<label className="arrival-checkpoint"><input type="checkbox" data-city-resume-checkpoint checked={resumeWanted} onChange={e=>onResume(e.target.checked)}/><span><strong>{t("Resume at","تابع من")} {checkpointLabel}</strong><small>{t("Last station opened in 3D on this device. Optional; no additional rewards.","آخر محطة فتحتها في العالم ثلاثي الأبعاد على هذا الجهاز. اختياري، دون مكافآت إضافية.")}</small></span></label>}{sharedStationLabel&&<div className="arrival-shared-station"><b>{t("A shared station","محطة تمت مشاركتها معك")}</b><button type="button" data-city-shared-open disabled={!hydrated} onClick={onSharedStation}>{t("Open on the light map:","افتح عبر الخريطة الخفيفة:")} {sharedStationLabel}</button><small>{t("Only opens after your choice; no 3D engine download required.","تُفتح فقط باختيارك، دون تنزيل محرّك 3D.")}</small></div>}<CityQualityChoices lang={lang} hydrated={hydrated} mode="ready" slow={slow} onChoose={onChoose} onMap={onMap}/></>}
   {loading&&<section className="arrival-control-guide" aria-label={t("Controls after loading","التحكم بعد التحميل")} data-arrival-control-guide>
    <h3>{t("Ready for your first move?","استعد لأول خطوة")}</h3>
    <ul className="arrival-keyboard-guide" data-arrival-input-hint="keyboard">
     <li><kbd dir="ltr">W A S D</kbd><span>{t("Move around","تحرّك في المدينة")}</span></li>
     <li><kbd dir="ltr">E / F</kbd><span>{t("Explore projects / car","تفاعل مع المشاريع / السيارة")}</span></li>
     <li><kbd dir="ltr">Ctrl</kbd><span>{t("Release the locked pointer","أظهر المؤشر عند قفله")}</span></li>
    </ul>
    <ul className="arrival-touch-guide" data-arrival-input-hint="touch">
     <li><b>{t("Joystick","عصا الحركة")}</b><span>{t("Walk or drive","تحرّك أو قد السيارة")}</span></li>
     <li><b>{t("Swipe","اسحب")}</b><span>{t("Look around","غيّر المنظور")}</span></li>
     <li><b dir="ltr">E / F</b><span>{t("Project / car buttons","أزرار المشروع / السيارة")}</span></li>
    </ul>
   </section>}
   {mode==="ready"&&<div><a className="arrival-profile" style={{fontSize:15,fontWeight:600,minHeight:36}} href={pagePath(lang)+"recruiter/"}>{t("Recruiter Mode · 2 min","وضع التوظيف · دقيقتان")}</a></div>}
   <a className="arrival-profile" href={pagePath(lang,"profile")}>{t("Skip the game · traditional portfolio","تجاوز اللعبة · معرض الأعمال التقليدي")}</a>
  </div>
 </div>
}
