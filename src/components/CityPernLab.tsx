"use client";
import {useState} from "react";
import type {Language} from "@/lib/portfolio";
import {createPernConsole,initialRequest,requestBody,queryString,sendPernRequest,inspectPernHistory,PERN_HISTORY_LIMIT,type Request,type Method} from "@/lib/cityPernLab";
import "./cityPernLab.css";
import CityPernSnippet from "./CityPernSnippet";
export default function CityPernLab({lang}:{lang:Language}){
 const ar=lang==="ar",t=(en:string,a:string)=>ar?a:en;
 const [consoleState,setConsoleState]=useState(createPernConsole),[request,setRequest]=useState<Request>(initialRequest),[snippetEpoch,setSnippetEpoch]=useState(0);
 const state=consoleState.simulation,inspected=consoleState.history.find(entry=>entry.sequence===consoleState.selected);
 const update=<K extends keyof Request>(k:K,v:Request[K])=>setRequest(old=>({...old,[k]:v}));
 const steps=[t("Read products","اقرأ المنتجات"),t("Create a product","أنشئ منتجًا"),t("Edit your new product","عدّل المنتج الجديد"),t("Delete your new product","احذف المنتج الجديد"),t("Confirm with GET","تحقق بطلب GET")];
 const path="/api/products"+(request.resource==="item"?"/"+request.id:"")+queryString(request);
 const body=requestBody(request);
 return <section className="pern-lab" data-pern-lab data-pern-phase={state.phase} dir={ar?"rtl":"ltr"}>
  <header><span>PERN / REST</span><h3>{t("From React to PostgreSQL","من React إلى PostgreSQL")}</h3><p>{t("A fictional local simulation. No network, database connection, or real user information.","محاكاة تعليمية محلية ببيانات وهمية. لا اتصال بخادم أو قاعدة بيانات حقيقية.")}</p></header>
  <div className="pern-pipeline"><span>React UI</span><b>→</b><span>Express / Node</span><b>→</b><span>PostgreSQL</span><b>→</b><span>JSON</span></div>
  <ol className="pern-steps">{steps.map((s,i)=><li key={s} data-done={i<state.phase}>{i<state.phase?"✓":i+1} {s}</li>)}</ol>
  <div className="pern-controls">
   <label>{t("HTTP method","طريقة الطلب")}<select data-pern-method value={request.method} onChange={e=>update("method",e.target.value as Method)}>{["GET","POST","PATCH","DELETE"].map(v=><option key={v}>{v}</option>)}</select></label>
   <label>{t("Endpoint","المسار")}<select data-pern-resource value={request.resource} onChange={e=>update("resource",e.target.value as Request["resource"])}><option value="collection">/api/products</option><option value="item">/api/products/:id</option></select></label>
   {request.resource==="item"&&<label>{t("Product ID","رقم المنتج")}<input data-pern-id type="number" min="1" value={request.id} onChange={e=>update("id",Math.max(1,Number(e.target.value)||1))}/></label>}
  </div>
  {request.method==="GET"&&request.resource==="collection"&&<details className="pern-query" data-pern-query><summary>{t("Search, filters, sorting and pagination","بحث وفلترة وترتيب وتقسيم الصفحات")}</summary><div className="pern-controls">
  <label>{t("Search name","بحث الاسم")}<input data-pern-query-field="q" value={request.q??""} onChange={e=>update("q",e.target.value)} placeholder="notebook" maxLength={60}/></label>
  <label>{t("Category","الفئة")}<select data-pern-query-field="filterCategory" value={request.filterCategory??""} onChange={e=>update("filterCategory",e.target.value)}><option value="">{t("All","الكل")}</option>{[...new Set(state.products.map(p=>p.category))].sort().map(c=><option key={c}>{c}</option>)}</select></label>
  <label>{t("Sort","ترتيب")}<select data-pern-query-field="sort" value={request.sort??""} onChange={e=>update("sort",e.target.value)}><option value="">{t("Default ID","رقم المنتج")}</option><option value="priceAsc">{t("Price: low to high","السعر: تصاعدي")}</option><option value="priceDesc">{t("Price: high to low","السعر: تنازلي")}</option><option value="nameAsc">{t("Name A–Z","الاسم A–Z")}</option></select></label>
  <label>{t("Page","الصفحة")}<input data-pern-query-field="page" type="number" min="1" max="1000" value={request.page??""} onChange={e=>update("page",e.target.value)} placeholder="1"/></label>
  <label>{t("Page size","حجم الصفحة")}<input data-pern-query-field="limit" type="number" min="1" max="20" value={request.limit??""} onChange={e=>update("limit",e.target.value)} placeholder="10"/></label>
  <button type="button" data-pern-clear-query onClick={()=>setRequest(r=>({...r,q:"",filterCategory:"",sort:"",page:"",limit:""}))}>{t("Clear query","مسح الفلاتر")}</button></div><small>{t("These parameters change a GET URL, not the stored product list.","هذه المعاملات تغيّر رابط GET فقط ولا تعدّل المنتجات المحفوظة.")}</small></details>}
  {(request.method==="POST"||request.method==="PATCH")&&<div className="pern-controls">
  {(["name","price","stock","category"] as const).map((key,i)=><label key={key}>{[t("Name","الاسم"),t("Price","السعر"),t("Stock","المخزون"),t("Category","الفئة")][i]}<input data-pern-field={key} type={key==="price"||key==="stock"?"number":"text"} step={key==="price"?"0.01":undefined} min="0" value={request[key]} onChange={e=>update(key,e.target.value)}/></label>)}
  <button type="button" onClick={()=>setRequest(r=>({...r,name:"Demo flash drive",price:"14.5",stock:"6",category:"electronics"}))}>{t("Fill sample values","املأ بيانات وهمية")}</button></div>}
  <div className="pern-code"><strong>{t("Request","الطلب")}</strong><pre dir="ltr">{request.method} {path}{body?"\n"+JSON.stringify(body,null,2):""}</pre></div>
  <CityPernSnippet key={snippetEpoch} lang={lang} request={request}/>
  <button type="button" data-pern-send onClick={()=>setConsoleState(s=>sendPernRequest(s,request))}>{t("Simulate request","نفّذ الطلب الوهمي")}</button>
  {state.response&&<div className="pern-result" aria-live="polite" data-pern-status={state.response.status}><strong>HTTP {state.response.status}</strong><pre dir="ltr">{state.response.body===null?"(no response body)":JSON.stringify(state.response.body,null,2)}</pre>{state.response.sql&&<><small>{t("Conceptual parameterized SQL (not executed)","SQL توضيحي بمعاملات منفصلة (لا يُنفّذ)")}</small><pre dir="ltr">{state.response.sql}{"\n"}{JSON.stringify(state.response.params)}</pre></>}</div>}
  <details className="pern-history" data-pern-history>
   <summary>{t("Request history","سجل الطلبات")} <bdi>{consoleState.history.length}/{PERN_HISTORY_LIMIT}</bdi></summary>
   <p>{t("Recent local requests only. Select one to inspect its original response without sending it again.","آخر الطلبات المحلية فقط. اختر طلبًا لمراجعة رده الأصلي دون إعادة إرساله.")}</p>
   {consoleState.history.length===0?<p data-pern-history-empty>{t("Send a simulated request to start the history.","نفّذ طلبًا وهميًا ليبدأ السجل.")}</p>:<ol className="pern-history-list">{consoleState.history.map(entry=><li key={entry.sequence}>
    <button type="button" data-pern-history-entry={entry.sequence} aria-pressed={consoleState.selected===entry.sequence} onClick={()=>setConsoleState(s=>inspectPernHistory(s,entry.sequence))}>
     <span className="pern-history-path" dir="ltr"><b>#{entry.sequence}</b> {entry.method} {entry.path}</span>
     <bdi className="pern-history-status" data-status={entry.status}>HTTP {entry.status}</bdi>
     <small>{t("Products","المنتجات")}: <bdi dir="ltr">{entry.beforeCount} → {entry.afterCount}</bdi></small>
    </button>
   </li>)}</ol>}
   {inspected&&<section className="pern-history-inspection" data-pern-history-inspection={inspected.sequence} aria-label={t("Recorded response, read only","الرد المسجّل للقراءة فقط")}>
    <strong>{t("Read-only snapshot","لقطة للقراءة فقط")} <bdi>#{inspected.sequence} · HTTP {inspected.status}</bdi></strong>
    <small>{t("Reviewing this record does not change current products.","مراجعة هذا السجل لا تغيّر المنتجات الحالية.")}</small>
    <div className="pern-history-payload">
     <div><b>{t("Original request","الطلب الأصلي")}</b><pre dir="ltr">{inspected.method} {inspected.path}{inspected.requestJson?"\n"+inspected.requestJson:""}</pre></div>
     <div><b>{t("Original response","الرد الأصلي")}</b><pre dir="ltr" data-pern-history-response>{inspected.responseJson??"(no response body)"}</pre></div>
    </div>
    {inspected.sql&&<><small>{t("Conceptual parameterized SQL (not executed)","SQL توضيحي بمعاملات منفصلة (لا يُنفّذ)")}</small><pre dir="ltr" data-pern-history-sql>{inspected.sql}{"\n"}{inspected.paramsJson}</pre></>}
   </section>}
  </details>
  <div className="pern-table"><table><caption>{t("Current fictional products","المنتجات الوهمية الحالية")}</caption><thead><tr><th>ID</th><th>{t("Name","الاسم")}</th><th>{t("Price","السعر")}</th><th>{t("Stock","المخزون")}</th><th>{t("Category","الفئة")}</th><th>{t("Select","اختيار")}</th></tr></thead><tbody>{state.products.map(p=><tr key={p.id}><td>{p.id}</td><td>{p.name}</td><td>{p.price}</td><td>{p.stock}</td><td>{p.category}</td><td><button type="button" data-pern-select={p.id} onClick={()=>setRequest(r=>({...r,resource:"item",id:p.id,name:p.name,price:String(p.price),stock:String(p.stock),category:p.category}))}>{t("Use","استخدم")}</button></td></tr>)}</tbody></table></div>
  {state.phase===5&&<p role="status" className="pern-complete">{t("✓ CRUD sequence completed in the local simulation.","✓ أكملت تسلسل CRUD في المحاكاة المحلية.")}</p>}
  <button type="button" data-pern-reset onClick={()=>{setConsoleState(createPernConsole());setRequest(initialRequest);setSnippetEpoch(v=>v+1)}}>{t("Reset demo","إعادة التجربة")}</button>
 </section>
}
