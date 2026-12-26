"use client";
import {useEffect,useRef,useState,type ComponentType} from "react";
import type {CityConversationProps} from "./CityConversation";
import "./cityConversation.css";
import "./cityConversationLoading.css";
let cached:ComponentType<CityConversationProps>|null=null;
/** Keeps the Map payload small. An optional dialog must remain cancellable
 * while its text bundle is loading or if that download is interrupted. */
export default function CityConversationLoader(props:CityConversationProps){
 const [view,setView]=useState<ComponentType<CityConversationProps>|null>(()=>cached),[failed,setFailed]=useState(false),[attempt,setAttempt]=useState(0);
 const dialog=useRef<HTMLDialogElement>(null);const ar=props.lang==="ar";
 useEffect(()=>{if(view)return;dialog.current?.showModal();},[view]);
 useEffect(()=>{if(view)return;let active=true;import("./CityConversation").then(module=>{cached=module.default;if(active)setView(()=>module.default)},()=>{if(active)setFailed(true)});return()=>{active=false}},[attempt,view]);
 if(view){const Conversation=view;return <Conversation {...props}/>}
 const t=(en:string,ar:string)=>props.lang==="ar"?ar:en;
 return <dialog ref={dialog} data-city-conversation-loading={failed?"error":"loading"} className="city-host-loading" dir={ar?"rtl":"ltr"} aria-labelledby="city-host-loading-title" onClose={props.onClose} onKeyDown={e=>e.stopPropagation()}><h2 id="city-host-loading-title">{props.host[props.lang]}</h2><p role="status">{failed?t("The conversation could not load. Retry or close to keep exploring.","تعذّر تحميل الحوار. أعد المحاولة أو أغلقه لمتابعة الاستكشاف."):t("Preparing the conversation…","جارٍ تجهيز الحوار…")}</p><div>{failed&&<button onClick={()=>{setFailed(false);setAttempt(v=>v+1)}} data-city-conversation-retry>{t("Retry","أعد المحاولة")}</button>}<button autoFocus onClick={()=>dialog.current?.close()} data-city-conversation-cancel>{t("Close","إغلاق")}</button></div></dialog>
}
