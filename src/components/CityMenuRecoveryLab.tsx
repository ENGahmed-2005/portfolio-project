"use client";
import {useState} from "react";
import type {Language} from "@/lib/portfolio";
import {createRecovery,recoverOrder,type RecoveryScenario,type RecoveryAction,type RecoveryPhase} from "@/lib/menuPilotRecovery";
import MenuPilotResearchEvidence from "./MenuPilotResearchEvidence";
import "./cityMenuRecovery.css";
export default function CityMenuRecoveryLab({lang}:{lang:Language}){
 const ar=lang==="ar",t=(en:string,a:string)=>ar?a:en;
 const [s,setState]=useState(createRecovery),[open,setOpen]=useState(false);
 const act=(action:RecoveryAction)=>setState(old=>recoverOrder(old,action));
 const phaseText:Record<RecoveryPhase,string>={ready:t("Cart saved","السلة محفوظة"),offline:t("No response · offline","لا استجابة · غير متصل"),unconfirmed:t("Connected · order unconfirmed","متصل · الطلب غير مؤكد"),"retry-ready":t("No order found for this attempt","لم يوجد طلب لهذه المحاولة"),confirmed:t("Order confirmed","الطلب مؤكد")};
 return <details className="mp-recovery-wrapper" data-menu-recovery-shell onToggle={e=>{if(e.currentTarget.open)setOpen(true)}}>
  <summary>{t("Explore another journey: recover after connection loss","جرّب رحلة أخرى: استعادة الطلب بعد انقطاع الاتصال")}</summary>
  {open&&<section dir={ar?"rtl":"ltr"} className="mp-recovery" data-menu-recovery data-recovery-phase={s.phase}>
   <MenuPilotResearchEvidence lang={lang}/>
   <header><span>AMK / ORDER RECOVERY LAB</span><h3>{t("One attempt, one order","محاولة واحدة، طلب واحد")}</h3><p>{t("Try two fictional scenarios. No real orders or network requests. Duplicate prevention here is a teaching model, not a verified MenuPilot production feature.","جرّب حالتين افتراضيتين. لا طلبات حقيقية أو اتصال بالشبكة. منع التكرار هنا نموذج تعليمي، وليس ميزة إنتاجية مثبتة في MenuPilot.")}</p></header>
   <div className="mp-recovery-scenarios" role="group" aria-label={t("Choose interruption scenario","اختر حالة الانقطاع")}>
    {(["received","not-received"] as RecoveryScenario[]).map(v=><button type="button" key={v} data-recovery-scenario={v} aria-pressed={s.scenario===v} onClick={()=>setState(createRecovery(v))}>{v==="received"?t("Server received it; response was lost","الخادم استلم الطلب وفُقدت الاستجابة"):t("Request never reached the server","لم يصل الطلب إلى الخادم")}</button>)}
   </div>
   <div className="mp-recovery-status" role="status" data-recovery-status={s.phase}><span>{t("Guest view","شاشة الضيف")}</span><strong>{phaseText[s.phase]}</strong><p>{s.phase==="offline"||s.phase==="unconfirmed"?t("Keep your cart. Do not assume the order succeeded or send it again until its status is checked.","احتفظ بالسلة. لا تفترض نجاح الطلب أو تعِد إرساله قبل التحقق من حالته."):s.phase==="retry-ready"?t("A status check found no order in this simulated scenario. You can explicitly resubmit using the same attempt key.","تحققنا ولم نجد طلبًا في هذه الحالة المحاكاة. يمكنك إعادة الإرسال صراحة باستخدام المفتاح نفسه."):s.phase==="confirmed"?t("Confirmed by a simulated server response, not merely by a restored connection.","تأكّد الطلب باستجابة خادم محاكى، وليس بمجرد عودة الاتصال."):t("The saved demo cart will stay intact until confirmation.","ستبقى سلة المثال محفوظة حتى التأكيد.")}</p></div>
   <div className="mp-recovery-carts"><div><span>{t("Original cart","السلة الأصلية")}</span><strong data-recovery-cart>{s.phase==="confirmed"?t("Confirmed · moved to receipt","مؤكدة · انتقلت للإيصال"):t("1 falafel wrap + 2 mint lemonades","١ ساندويش فلافل + ٢ ليموناضة")}</strong></div><div><span>{t("Attempt key","مفتاح المحاولة")}</span><code dir="ltr" data-recovery-key>{s.attempt}</code></div></div>
   <div className="mp-recovery-actions">
    <button type="button" data-recovery-action="send" disabled={s.phase!=="ready"} onClick={()=>act("send")}>{t("Submit & simulate connection loss","أرسل وحاكِ انقطاع الاتصال")}</button>
    <button type="button" data-recovery-action="reconnect" disabled={s.phase!=="offline"} onClick={()=>act("reconnect")}>{t("Simulate reconnect","حاكِ عودة الاتصال")}</button>
    <button type="button" data-recovery-action="check" disabled={s.phase!=="unconfirmed"} onClick={()=>act("check")}>{t("Check previous attempt","تحقّق من المحاولة السابقة")}</button>
    <button type="button" data-recovery-action="retry" disabled={s.phase!=="retry-ready"} onClick={()=>act("retry")}>{t("Confirm retry with the same key","أكّد إعادة الإرسال بالمفتاح نفسه")}</button>
   </div>
   <div className="mp-recovery-console"><div><strong>{t("Last simulated request","آخر طلب محاكى")}</strong><pre dir="ltr" data-recovery-request>{s.lastRequest}</pre></div><div><strong>{t("Last simulated response","آخر استجابة محاكاة")}</strong><pre dir="ltr" data-recovery-response>{s.lastResponse}</pre></div></div>
   <details className="mp-recovery-server"><summary>{t("Developer view: fictional server state","رؤية المطوّر: حالة الخادم الوهمي")}</summary><dl><div><dt>{t("Orders created","طلبات منشأة")}</dt><dd data-recovery-orders>{s.serverOrders}</dd></div><div><dt>{t("POST attempts","محاولات POST")}</dt><dd data-recovery-writes>{s.writes}</dd></div><div><dt>{t("Status checks","مرات التحقق")}</dt><dd data-recovery-checks>{s.checks}</dd></div></dl></details>
   {s.phase==="confirmed"&&<p className="mp-recovery-done" role="status" data-recovery-complete>{t("✓ One simulated order confirmed. Practice only; no additional story reward.","✓ تأكّد طلب محاكى واحد. تدريب فقط، دون نقاط قصة إضافية.")}</p>}
   <button type="button" data-recovery-reset onClick={()=>setState(createRecovery(s.scenario))}>{t("Reset this simulation","إعادة هذه المحاكاة")}</button>
  </section>}
 </details>;
}
