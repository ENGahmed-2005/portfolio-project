"use client";
import {useRef,useState} from "react";
import type {Language} from "@/lib/portfolio";
import type {Request} from "@/lib/cityPernLab";
import {pernRequestSnippet,type PernSnippetKind} from "@/lib/cityPernSnippet";
export default function CityPernSnippet({lang,request}:{lang:Language;request:Request}){
 const ar=lang==="ar",t=(en:string,a:string)=>ar?a:en;
 const [format,setFormat]=useState<PernSnippetKind>("fetch");
 const [notice,setNotice]=useState<{text:string;code:string}|null>(null);
 const field=useRef<HTMLTextAreaElement>(null);
 const code=pernRequestSnippet(request,format);
 const select=()=>{field.current?.focus();field.current?.select();setNotice({text:t("Code selected. Copy it manually.","تم تحديد الكود. انسخه يدويًا."),code})};
 async function copy(){
  try{if(!navigator.clipboard?.writeText)throw Error("Clipboard unavailable");await navigator.clipboard.writeText(code);setNotice({text:t("Code copied. No request sent.","نُسخ الكود. لم يُرسل أي طلب."),code})}
  catch{if(field.current?.value===code)select()}
 }
 return <details className="pern-snippets" data-pern-snippets>
  <summary>{t("Copy the current request as code","انسخ الطلب الحالي ككود")}</summary>
  <p>{t("These examples reflect the current form. Replace the example host with your own API. Copying does not run the request.","هذه الأمثلة تعكس النموذج الحالي. استبدل النطاق التوضيحي بعنوان API الخاص بك. النسخ لا ينفّذ الطلب.")}</p>
  <div className="pern-snippet-types" role="group" aria-label={t("Code format","صيغة الكود")}>
   {(["fetch","axios","curl"] as const).map(v=><button type="button" key={v} data-pern-snippet-format={v} aria-pressed={format===v} onClick={()=>{setFormat(v);setNotice(null)}}>{v==="fetch"?"Fetch":v==="axios"?"Axios":"cURL"}</button>)}
  </div>
  <label className="pern-snippet-label">{t("Example code, read only","كود توضيحي للقراءة فقط")}<textarea data-pern-snippet-code ref={field} dir="ltr" readOnly wrap="soft" value={code} rows={10}/></label>
  <div className="pern-snippet-actions"><button type="button" data-pern-snippet-copy onClick={copy}>{t("Copy code","نسخ الكود")}</button><button type="button" data-pern-snippet-select onClick={select}>{t("Select code","تحديد الكود")}</button></div>
  <p className="pern-snippet-status" data-pern-snippet-status role="status" aria-live="polite">{notice?.code===code?notice.text:""}</p>
 </details>
}
