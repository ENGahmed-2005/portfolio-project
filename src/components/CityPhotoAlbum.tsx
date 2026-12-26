"use client";
import {useEffect,useRef,useState} from "react";
import {CITY_ALBUM_LIMIT,readCityAlbum,deleteCityAlbumPhoto,type CityAlbumPhoto} from "@/lib/cityPhotoAlbum";
import {cityLightModes} from "@/lib/cityLighting";
import {photoFilename} from "@/lib/cityPhoto";
import "./cityPhotoAlbum.css";

function PhotoCard({entry,lang,busy,confirm,onConfirm,onCancel,onDelete}:{entry:CityAlbumPhoto;lang:"ar"|"en";busy:boolean;confirm:boolean;onConfirm:()=>void;onCancel:()=>void;onDelete:()=>void}){
 const ar=lang==="ar",t=(en:string,a:string)=>ar?a:en;
 const [url,setUrl]=useState("");
 useEffect(()=>{const link=URL.createObjectURL(entry.blob);setUrl(link);return()=>URL.revokeObjectURL(link)},[entry.blob]);
 const light=cityLightModes.find(s=>s.id===entry.light),label=ar?entry.ar:entry.en;
 return <li className="city-album-card" data-album-id={entry.id}>
  <div className="city-album-figure">{url&&<img src={url} alt={t("Actual city photo: ","لقطة فعلية: ")+label}/>}</div>
  <div className="city-album-meta"><strong>{label}</strong><span>{light?(ar?light.ar:light.en):""} · {entry.subject==="car"?t("Car","السيارة"):t("Player","اللاعب")}</span><small><bdi>{new Intl.DateTimeFormat(ar?"ar":"en",{dateStyle:"medium",timeStyle:"short"}).format(entry.createdAt)}</bdi> · <bdi>{Math.round(entry.blob.size/1024)} KB</bdi></small></div>
  <div className="city-album-actions">{url&&<a data-album-download href={url} download={photoFilename(new Date(entry.createdAt))}>{t("Download PNG","تنزيل PNG")}</a>}
   {confirm?<><button type="button" data-album-confirm-delete disabled={busy} className="album-danger" onClick={onDelete}>{t("Confirm delete","تأكيد الحذف")}</button><button type="button" onClick={onCancel} disabled={busy}>{t("Cancel","إلغاء")}</button></>:<button type="button" disabled={busy} data-album-delete onClick={onConfirm}>{t("Delete","حذف")}</button>}
  </div>
 </li>
}
export default function CityPhotoAlbum({lang,onClose}:{lang:"ar"|"en";onClose:()=>void}){
 const ar=lang==="ar",t=(en:string,a:string)=>ar?a:en,dialog=useRef<HTMLDialogElement>(null),close=useRef<HTMLButtonElement>(null),[entries,setEntries]=useState<CityAlbumPhoto[]|null>(null),[error,setError]=useState(false),[confirm,setConfirm]=useState<string|null>(null),[busy,setBusy]=useState(false);
 useEffect(()=>{const el=dialog.current;if(!el)return;el.showModal();close.current?.focus();return()=>{if(el.open)el.close()}},[]);
 useEffect(()=>{let active=true;readCityAlbum().then(rows=>{if(active)setEntries(rows)},()=>{if(active){setError(true);setEntries([])}});return()=>{active=false}},[]);
 async function remove(id:string){if(busy)return;setBusy(true);try{await deleteCityAlbumPhoto(id);setEntries(e=>e?.filter(r=>r.id!==id)??null);setConfirm(null);close.current?.focus()}catch{setError(true)}finally{setBusy(false)}}
 return <dialog ref={dialog} className="city-photo-album" data-city-photo-album dir={ar?"rtl":"ltr"} aria-labelledby="city-album-title" onCancel={e=>{e.preventDefault();onClose()}} onKeyDown={e=>e.stopPropagation()}>
  <header><div><span className="city-album-eyebrow">AMK / {t("TRAVEL ALBUM","ألبوم المدينة")}</span><h2 id="city-album-title">{t("Your city photographs","صور رحلتك")}</h2><p>{t("Actual PNGs saved only in this browser. No uploads or game rewards.","لقطات PNG حقيقية محفوظة في هذا المتصفح فقط. لا رفع ولا مكافآت.")}</p></div><button type="button" ref={close} data-album-close aria-label={t("Close album","إغلاق الألبوم")} onClick={onClose}>×</button></header>
  <div className="city-album-count" role="status"><bdi>{entries?.length??"…"}/{CITY_ALBUM_LIMIT}</bdi> {t("photos saved","صور محفوظة")}</div>
  {error&&<p className="city-album-error" role="alert">{t("Local storage is unavailable or the operation failed. Your game is unchanged.","التخزين المحلي غير متاح أو تعذرت العملية. تقدم اللعبة لم يتغير.")}</p>}
  {!entries?<p role="status">{t("Opening local album…","جارٍ فتح الألبوم المحلي…")}</p>:entries.length===0&&!error?<div className="city-album-empty"><strong>{t("No photographs yet","لا توجد صور بعد")}</strong><p>{t("Return to the camera and choose Save to album.","عُد إلى التصوير واضغط حفظ في الألبوم.")}</p><button type="button" onClick={onClose}>{t("Return to camera","العودة للتصوير")}</button></div>:<ul className="city-album-grid">{entries.map(e=><PhotoCard key={e.id} entry={e} lang={lang} busy={busy} confirm={confirm===e.id} onConfirm={()=>setConfirm(e.id)} onCancel={()=>setConfirm(null)} onDelete={()=>void remove(e.id)}/>)}</ul>}
 </dialog>
}
