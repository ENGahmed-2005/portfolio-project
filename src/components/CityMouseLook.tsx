import {useEffect,useRef,useState,type RefObject} from "react";
import type {Language} from "@/lib/portfolio";
import "./cityMouseLook.css";

export default function CityMouseLook({stage,lang,enabled}:{
 stage:RefObject<HTMLDivElement|null>;lang:Language;enabled:boolean;
}){
 const [locked,setLocked]=useState(false);
 const [failed,setFailed]=useState(false);
 const [supported,setSupported]=useState(false);
 const pending=useRef(false);
 const t=(en:string,ar:string)=>lang==="ar"?ar:en;
 useEffect(()=>{
  const shell=stage.current;
  const canvas=shell?.querySelector<HTMLCanvasElement>("canvas[data-city-canvas]");
  if(!canvas||!shell)return;
  setSupported(typeof canvas.requestPointerLock==="function"&&typeof document.exitPointerLock==="function");
  function release(){
   pending.current=false;
   if(document.pointerLockElement===canvas)document.exitPointerLock();
  }
  function changed(){
   const owns=document.pointerLockElement===canvas;
   if(owns&&(!enabled||document.hidden||document.activeElement!==shell)){release();return}
   pending.current=false;
   setLocked(owns);
   if(owns)setFailed(false);
  }
  function denied(){
   if(pending.current){pending.current=false;setFailed(true)}
  }
  function focusChanged(){if(document.activeElement!==shell)release()}
  function hide(){if(document.hidden)release()}
  function unlockKey(e:KeyboardEvent){
   if(document.pointerLockElement!==canvas)return;
   if(e.key==="Control"&&(e.code==="ControlLeft"||e.code==="ControlRight"))release();
   if(e.key==="Escape"){e.stopPropagation();release()}
  }
  document.addEventListener("pointerlockchange",changed);
  document.addEventListener("pointerlockerror",denied);
  document.addEventListener("visibilitychange",hide);
  document.addEventListener("focusin",focusChanged);
  document.addEventListener("keydown",unlockKey,true);
  window.addEventListener("blur",release);
  window.addEventListener("pagehide",release);
  changed();
  return ()=>{
   release();
   document.removeEventListener("pointerlockchange",changed);
   document.removeEventListener("pointerlockerror",denied);
   document.removeEventListener("visibilitychange",hide);
   document.removeEventListener("focusin",focusChanged);
   document.removeEventListener("keydown",unlockKey,true);
   window.removeEventListener("blur",release);
   window.removeEventListener("pagehide",release);
  };
 },[stage,enabled]);
 function capture(){
  const shell=stage.current;
  const canvas=shell?.querySelector<HTMLCanvasElement>("canvas[data-city-canvas]");
  if(!canvas||!shell||!enabled||pending.current||document.pointerLockElement)return;
  shell.focus({preventScroll:true});
  pending.current=true;
  try{
   const request=canvas.requestPointerLock();
   request?.catch(()=>{if(pending.current){pending.current=false;setFailed(true)}});
  }catch{pending.current=false;setFailed(true)}
 }
 if(!enabled)return null;
 return <div className="city-mouse-look" aria-live="polite">
  {locked?<b data-look-locked>{t("Ctrl / Esc · Release mouse | E · Interact | F · Car | M · Map","Ctrl أو Esc لتحرير المؤشر · E تفاعل · F سيارة · M خريطة")}</b>:<>
   {supported&&<button type="button" data-look-capture onClick={capture} title={t("Capture the pointer to look around without dragging. Ctrl or Esc releases it.","التقط المؤشر لتحريك المنظور دون سحب. حرّره بزر Ctrl أو Esc.")}>{t("Capture mouse","التقاط الماوس")} · Ctrl / Esc</button>}
   {(!supported||failed)&&<small data-look-fallback>{t("Mouse capture unavailable. Drag to look around.","تعذّر التقاط الماوس. اسحب لتحريك المنظور.")}</small>}
  </>}
 </div>;
}
