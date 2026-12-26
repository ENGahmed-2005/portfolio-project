"use client";
import {useState} from "react";
import {demoMenu,emptyLab,orderBody,simulateMenuPilot,type ItemId,type LabOrderStatus,type LabRequest,type LabState} from "@/lib/menuPilotLab";
import type {Language} from "@/lib/portfolio";
import "./cityOrderLab.css";
import CityMenuRecoveryLab from "./CityMenuRecoveryLab";
type Props={lang:Language;rewardEligible:boolean;alreadyCompleted:boolean;onComplete:()=>void;visitorMode?:boolean};
const initialCart={wrap:0,lemonade:0,coffee:0};
const statuses:Record<LabOrderStatus,{en:string;ar:string}>={submitted:{en:"Received",ar:"وصل الطلب"},confirmed:{en:"Confirmed",ar:"تم التأكيد"},preparing:{en:"Preparing",ar:"قيد التحضير"},ready:{en:"Ready to collect",ar:"جاهز للاستلام"}};
const messages:Record<string,{en:string;ar:string}>={
 method_not_allowed:{en:"Use POST to create an order, PATCH to update its status.",ar:"استخدم POST لإنشاء الطلب وPATCH لتحديث حالته."},
 route_not_found:{en:"This route does not exist in the simulation. Check the path.",ar:"هذا المسار غير موجود في المحاكاة. تحقق من المسار."},
 invalid_order:{en:"The request needs table 4 and at least one item.",ar:"يحتاج الطلب إلى طاولة رقم ٤ وصنف واحد على الأقل."},
 invalid_item:{en:"Each menu item must have an integer quantity between 1 and 9.",ar:"يجب أن تكون كمية كل صنف عددًا صحيحًا بين ١ و٩."},
 ticket_mismatch:{en:"The cart does not match the customer ticket. Adjust item quantities.",ar:"السلة لا تطابق بطاقة الزبون. عدّل الكميات."},
 order_already_exists:{en:"This order already exists. Work on the staff queue instead.",ar:"هذا الطلب موجود مسبقًا. انتقل إلى لوحة الموظفين."},
 order_not_found:{en:"Create the order before changing its status.",ar:"أنشئ الطلب قبل تغيير حالته."},
 invalid_status:{en:"Choose a valid order status.",ar:"اختر حالة طلب صحيحة."},
 invalid_transition:{en:"Follow the order flow: confirm, prepare, then mark ready.",ar:"اتبع تسلسل الطلب: التأكيد، التحضير، ثم الجاهزية."},
 order_created:{en:"201 Created. The staff dashboard now has the order.",ar:"201 Created. وصل الطلب إلى لوحة الموظفين."},
 status_updated:{en:"200 OK. The guest view received the new status.",ar:"200 OK. وصلت الحالة الجديدة إلى شاشة الضيف."},
};
export default function CityOrderLab({lang,rewardEligible,alreadyCompleted,onComplete,visitorMode=false}:Props){
 const ar=lang==="ar",t=(en:string,arabic:string)=>ar?arabic:en;
 const [cart,setCart]=useState(initialCart),[state,setState]=useState<LabState>(emptyLab),[method,setMethod]=useState("GET"),[path,setPath]=useState("/demo/orders"),[showTrace,setShowTrace]=useState(false),[developerOpen,setDeveloperOpen]=useState(!visitorMode);
 const submitted=Boolean(state.order),last=state.log[0],body=orderBody(cart),total=demoMenu.reduce((v,i)=>v+i.price*cart[i.id],0);
 const act=(request:LabRequest)=>{
  const next=simulateMenuPilot(state,request);setState(next);
  if(next.completed&&!state.completed&&rewardEligible&&!alreadyCompleted)onComplete();
 };
 const reset=()=>{setCart(initialCart);setState(emptyLab);setMethod("GET");setPath("/demo/orders");setShowTrace(false)};
 return <section className="order-lab" aria-label={t("MenuPilot developer lab","مختبر MenuPilot البرمجي")} data-lab-complete={state.completed?"yes":"no"}>
  <div className="ol-head"><div><span>AMK / HANDS-ON LAB</span><h3>{t("Connect the counter","اربط شاشة الطلبات")}</h3></div><b>{state.completed?t("DONE","مكتمل"):submitted?t("02 / STATUS","٠٢ / الحالة"):t("01 / REQUEST","٠١ / الطلب")}</b></div>
  <p className="ol-note">{t("Interactive teaching simulation inspired by the portfolio project. No production API, real customer, payment or network request.","محاكاة تعليمية مستوحاة من المشروع. لا API إنتاجي ولا عميل أو دفع أو طلب شبكة حقيقي.")}</p>
  <div className="ol-grid" data-visitor-simple={visitorMode&&!developerOpen?"yes":"no"}>
   <div className="ol-card"><header><span>{t("GUEST / QR MENU","الضيف / قائمة QR")}</span><strong>{t("Table 4","طاولة ٤")}</strong></header>
    <div className="ol-ticket"><b>{t("Customer ticket","بطاقة الطلب")}</b><span>{t("1 falafel wrap + 2 mint lemonades","١ ساندويش فلافل + ٢ ليموناضة")}</span></div>
    {demoMenu.map(i=><div className="ol-item" key={i.id}><span className="ol-icon" aria-hidden="true">{i.icon}</span><div><b>{ar?i.ar:i.en}</b><small>{i.price} {t("demo units","وحدة تجريبية")}</small></div><div className="ol-stepper"><button aria-label={t("Remove "+i.en,"أنقص "+i.ar)} disabled={submitted||cart[i.id]===0} onClick={()=>setCart(c=>({...c,[i.id]:Math.max(0,c[i.id]-1)}))}>−</button><output data-item={i.id}>{cart[i.id]}</output><button aria-label={t("Add "+i.en,"أضف "+i.ar)} disabled={submitted||cart[i.id]>=9} onClick={()=>setCart(c=>({...c,[i.id]:Math.min(9,c[i.id]+1)}))}>+</button></div></div>)}
    <div className="ol-total"><span>{t("Demo total","الإجمالي التجريبي")}</span><b>{total}</b></div><div className="ol-guest-status" aria-live="polite"><small>{t("Guest sees","الضيف يرى")}</small><strong>{state.order?(ar?statuses[state.order.status].ar:statuses[state.order.status].en):visitorMode?t("No order yet","لا يوجد طلب بعد"):t("Waiting for the API","بانتظار API")}</strong></div>
    {visitorMode&&<div className="ol-visitor-actions"><button type="button" data-visitor-order className="ol-send" disabled={submitted} onClick={()=>act({method:"POST",path:"/demo/orders",body})}>{t("Send sample order","أرسل الطلب التجريبي")} ↗</button>{last&&!developerOpen&&<p role="status" className="ol-visitor-response"><bdi>{last.status}</bdi> · {messages[last.code]?.[lang]??last.code}</p>}<button type="button" data-visitor-workbench aria-expanded={developerOpen} onClick={()=>setDeveloperOpen(v=>!v)}>{developerOpen?t("Hide developer workbench","إخفاء أدوات المطوّر"):t("Show developer workbench","أظهر أدوات المطوّر")}</button></div>}
   </div>
   {developerOpen&&<div className="ol-card ol-console"><header><span>{t("REQUEST WORKBENCH","ورشة الطلب")}</span><strong>HTTP</strong></header><p>{submitted?t("The order was created. Continue in the staff dashboard.","تم إنشاء الطلب. تابع من لوحة الموظفين."):t("The request starts with the wrong method. Select the correct one and send the matching ticket.","يبدأ الطلب بطريقة خاطئة. صحّحها وأرسل السلة المطابقة للبطاقة.")}</p>
    <div className="ol-request-row"><label><span>{t("Method","الطريقة")}</span><select dir="ltr" aria-label={t("Request method","طريقة الطلب")} value={method} disabled={submitted} onChange={e=>setMethod(e.target.value)}>{["GET","POST","PATCH"].map(m=><option key={m}>{m}</option>)}</select></label><label><span>{t("Path","المسار")}</span><input dir="ltr" aria-label={t("Request path","مسار الطلب")} value={path} disabled={submitted} onChange={e=>setPath(e.target.value)} /></label></div>
    <div className="ol-code-label">Content-Type: application/json</div><pre dir="ltr" aria-label={t("Generated request JSON","JSON الطلب المولّد")}>{JSON.stringify(body,null,2)}</pre><button className="ol-send" disabled={submitted} onClick={()=>act({method,path:path.trim(),body})}>{t("Send simulated request","أرسل الطلب المحاكى")} ↗</button>
    <div className="ol-response" data-response-status={last?.status??0} aria-live="polite">{last?<><b><bdi>{last.status} {last.code}</bdi></b><span>{messages[last.code]?.[lang]??last.code}</span><pre dir="ltr">{JSON.stringify(last.body,null,2)}</pre></>:<span>{t("Waiting for your request","بانتظار طلبك")}</span>}</div>
   </div>}
  </div>
  <div className="ol-staff"><header><span>{t("STAFF DASHBOARD / REAL-TIME DEMO","لوحة الموظفين / محاكاة لحظية")}</span><b>{state.order?.id??"—"}</b></header>
   <div className="ol-flow">{(Object.keys(statuses) as LabOrderStatus[]).map(s=><div key={s} data-active={state.order?.status===s?"yes":"no"}>{ar?statuses[s].ar:statuses[s].en}</div>)}</div>
   <p>{submitted?t("Update the order in sequence. Invalid transitions are rejected and the guest stays in sync.","حدّث حالة الطلب بالتسلسل. يرفض النظام الانتقالات الخاطئة وتبقى شاشة الضيف متزامنة."):t("Create the order first to activate the staff queue.","أنشئ الطلب أولًا لتفعيل قائمة الموظفين.")}</p>
   <div className="ol-status-actions">{(["confirmed","preparing","ready"] as LabOrderStatus[]).map(s=><button key={s} disabled={!submitted||state.completed} onClick={()=>act({method:"PATCH",path:"/demo/orders/MP-DEMO-04/status",body:{status:s}})}>{t(s==="confirmed"?"Confirm":s==="preparing"?"Start preparing":"Mark ready",s==="confirmed"?"أكّد":s==="preparing"?"ابدأ التحضير":"جاهز")}</button>)}</div>
   {last&&<button className="ol-log-toggle" onClick={()=>setShowTrace(v=>!v)} aria-expanded={showTrace}>{t("Request history","سجل الطلبات")} ({state.log.length}) {showTrace?"−":"+"}</button>}
   {showTrace&&<ol className="ol-trace">{state.log.map((r,i)=><li key={i}><bdi>{r.status} · {r.method} {r.path}</bdi></li>)}</ol>}
  </div>
  <footer>{state.completed?<strong className="ol-win">✓ {t("Order complete. Guest and staff are in sync.","اكتمل الطلب، وشاشتا الضيف والموظف متزامنتان.")} {rewardEligible&&!alreadyCompleted?"+100 XP":""}</strong>:<span>{visitorMode?t("Visitor practice · no game points.","تدريب للزائر · دون نقاط."):rewardEligible?t("Complete this lab for +100 XP.","أكمل المختبر لتحصل على 100 نقطة خبرة."):alreadyCompleted?t("Practice replay — reward already earned.","إعادة تدريبية، حصلت على المكافأة مسبقًا."):t("Practice is open. Complete the earlier chapter to earn XP here.","التدريب متاح. أتمم الفصل السابق لتحصل على نقاط المهمة.")}</span>}<button className="ol-reset" onClick={reset}>{t("Reset lab","أعد المحاكاة")} ↺</button></footer>
  <CityMenuRecoveryLab lang={lang}/>
 </section>
}
