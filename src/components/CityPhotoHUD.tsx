"use client";
import {useState} from "react";
import {cityLightModes,type CityLightMode} from "@/lib/cityLighting";
import {CITY_PHOTO_DEFAULT,CITY_PHOTO_PORTRAIT,PHOTO_LIMITS,cityPhotoPresets,applyCityPhotoPreset,matchesCityPhotoPreset,type CityPhotoPose,type CityPhotoAxis} from "@/lib/cityPhoto";
import "./cityPhotoHUD.css";

type Props={
 lang:"ar"|"en";pose:CityPhotoPose;lightMode:CityLightMode;busy:boolean;message:string;
 onUseLite?:()=>void;onPose:(pose:CityPhotoPose)=>void;onTime:()=>void;onCapture:()=>void;onStory:()=>void;onSaveAlbum:()=>void;onOpenAlbum:()=>void;onClose:()=>void;
};
export default function CityPhotoHUD({lang,pose,lightMode,busy,message,onUseLite,onPose,onTime,onCapture,onStory,onSaveAlbum,onOpenAlbum,onClose}:Props){
 const [panel,setPanel]=useState(true),[grid,setGrid]=useState(true);
 const ar=lang==="ar",t=(en:string,a:string)=>ar?a:en;const light=cityLightModes.find(m=>m.id===lightMode)!;
 const labels:Record<CityPhotoAxis,[string,string,string]>={yaw:["Orbit","الزاوية","°"],distance:["Distance","المسافة","m"],height:["Height","الارتفاع","m"],fov:["Lens","العدسة","°"],exposure:["Exposure","التعريض"," EV"]};
 return <section className="city-photo-hud" aria-label={t("Photo camera","كاميرا التصوير")} dir={ar?"rtl":"ltr"}>
  <div className="cph-top"><div><span>AMK / {t("CITY CAMERA","كاميرا المدينة")}</span><strong>{t("Photo mode","وضع التصوير")}</strong><small>{t("World paused · PNG stays on your device","العالم متوقّف · الصورة تبقى على جهازك")}</small></div><button type="button" data-photo-close onClick={onClose} aria-label={t("Close photo mode","إغلاق وضع التصوير")}>×</button></div>
  {grid&&<div className="cph-grid" data-photo-composition-grid aria-hidden="true"/>}
  <div className="cph-bottom">
   {panel&&<div className="cph-panel"><div className="cph-subject" role="group" aria-label={t("Camera subject","موضوع الصورة")}><button type="button" data-photo-subject="player" disabled={busy} aria-pressed={pose.subject==="player"} onClick={()=>onPose({...pose,subject:"player"})}>{t("Player","اللاعب")}</button><button type="button" data-photo-portrait disabled={busy} onClick={()=>onPose({...CITY_PHOTO_PORTRAIT})}>{t("Portrait","بورتريه")}</button><button type="button" data-photo-subject="car" disabled={busy} aria-pressed={pose.subject==="car"} onClick={()=>onPose({...pose,subject:"car"})}>{t("Car","السيارة")}</button><button type="button" data-photo-light={lightMode} disabled={busy} aria-label={t("Change lighting: "+light.en,"غيّر الإضاءة: "+light.ar)} onClick={onTime}>{light.icon} {ar?light.ar:light.en}</button><button type="button" data-photo-reset disabled={busy} onClick={()=>onPose({...CITY_PHOTO_DEFAULT,subject:pose.subject})}>{t("Reset lens","إعادة العدسة")}</button></div>
    <div className="cph-presets" role="group" aria-label={t("Camera compositions","تكوين اللقطة")}><span>{t("Compositions","تكوين اللقطة")}</span>{cityPhotoPresets.map(p=><button type="button" key={p.id} data-photo-composition={p.id} disabled={busy} aria-pressed={matchesCityPhotoPreset(p.id,pose)} onClick={()=>onPose(applyCityPhotoPreset(p.id,pose))}>{p[lang]}</button>)}<button type="button" data-photo-grid aria-pressed={grid} onClick={()=>setGrid(v=>!v)}>{t("Grid","شبكة")}</button></div>
    <div className="cph-sliders">{(Object.keys(PHOTO_LIMITS) as CityPhotoAxis[]).map(axis=>{
     const l=labels[axis],limits=PHOTO_LIMITS[axis];
     return <label key={axis} className="cph-range"><span>{ar?l[1]:l[0]} <bdi>{pose[axis]}{l[2]}</bdi></span><input type="range" data-photo-axis={axis} disabled={busy} aria-label={ar?l[1]:l[0]} value={pose[axis]} min={limits.min} max={limits.max} step={limits.step} onChange={e=>onPose({...pose,[axis]:Number(e.currentTarget.value)})}/></label>
    })}</div><p>{t("Camera adjusts around obstacles. Exports the real rendered scene, without UI.","تتكيّف الكاميرا حول العوائق. تُحفظ اللقطة الحقيقية من المشهد دون الواجهة.")}</p></div>}
   <div className="cph-actions"><button type="button" data-photo-panel aria-expanded={panel} onClick={()=>setPanel(v=>!v)}>{panel?t("Hide controls","إخفاء التحكم"):t("Show controls","إظهار التحكم")}</button><button type="button" data-photo-capture disabled={busy} onClick={onCapture}><span aria-hidden="true">◎</span> {busy?t("Saving…","جارٍ الحفظ…"):t("Download PNG","حفظ PNG")}</button><button type="button" data-photo-story disabled={busy} onClick={onStory}>{t("Portrait card · 9:16","بطاقة عمودية · 9:16")}</button><button type="button" data-photo-save-album disabled={busy} onClick={onSaveAlbum}>{t("Save to album","حفظ في الألبوم")}</button><button type="button" data-photo-album-open disabled={busy} onClick={onOpenAlbum}>{t("Open album","فتح الألبوم")}</button></div>
   {message&&<div className="cph-message"><p role="status">{message}</p>{onUseLite&&<button type="button" data-photo-use-lite onClick={onUseLite}>{t("Use Lite graphics","استخدم الرسومات الخفيفة")}</button>}</div>}
  </div>
 </section>
}
