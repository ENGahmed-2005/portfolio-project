"use client";
import {useEffect,useRef,useState} from "react";
import type {Language} from "@/lib/portfolio";
import {authRequestPreview,createAuthLab,simulateAuth,methods,paths,bodies,headers,
 type AuthAction,type Outcome,type Body,type Header} from "@/lib/cityAuthLab";
import "./cityAuthLab.css";
import CityPernLab from "./CityPernLab";
import CityStockLab from "./CityStockLab";
import CityDashboardLab from "./CityDashboardLab";
import CityApiDebugLab from "./CityApiDebugLab";
export type PernLabTab="auth"|"pern"|"stock"|"dashboard"|"debug";
type Props={lang:Language;rewardEligible:boolean;alreadyCompleted:boolean;onComplete:()=>void;initialTab?:PernLabTab};
const labels=[
 ["1. Unauthenticated request","١. طلب دون تسجيل","GET /auth/me without Authorization → 401.","GET /auth/me دون ترويسة Authorization ← 401."],
 ["2. Sign in","٢. تسجيل الدخول","POST /auth/login with the valid demo body → 200.","POST /auth/login مع البيانات الوهمية الصحيحة ← 200."],
 ["3. Protected profile","٣. الملف المحمي","GET /auth/me with the mock session header → 200.","GET /auth/me مع رمز الجلسة الوهمي ← 200."],
 ["4. Role restriction","٤. حدود الصلاحية","GET /dashboard/admin as a learner → 403.","GET /dashboard/admin بصلاحية متعلّم ← 403."],
 ["5. Sign out","٥. تسجيل الخروج","POST /auth/logout with the session → 204.","POST /auth/logout مع الجلسة ← 204."],
 ["6. Verify revocation","٦. تحقّق من الإلغاء","GET /auth/me using the retained old session → 401.","GET /auth/me بالرمز القديم المحتفظ به ← 401."],
] as const;
const bodyNames:Record<Body,[string,string]>={missing:["Missing fields","حقول ناقصة"],incorrect:["Incorrect demo password","كلمة مرور تجريبية خاطئة"],valid:["Valid fictional account","حساب وهمي صحيح"]};
const headerNames:Record<Header,[string,string]>={none:["No authorization","دون ترويسة مصادقة"],session:["Use retained mock token","استخدم الرمز الوهمي المحفوظ"],invalid:["Invalid mock token","رمز وهمي غير صالح"]};
const explanation:Record<Outcome,[string,string]>={
 login:["The fictional server issued a mock session. The client holds it in memory.","أصدر الخادم الافتراضي رمز جلسة وهميًا. يحتفظ به العميل في الذاكرة."],
 profile:["The session is active, so this learner may read their own profile.","الجلسة فعّالة، لذلك يستطيع المتعلّم قراءة ملفه الخاص."],
 forbidden:["You are authenticated, but the learner role does not have administrator permissions. This is 403, not 401.","تمت المصادقة، لكن دور المتعلّم لا يملك صلاحية المدير. هذا خطأ 403 وليس 401."],
 revoked:["The server revoked the session. The old client copy remains only so you can test that it no longer works.","ألغى الخادم الجلسة. بقيت النسخة القديمة لدى العميل لتختبر أنها لم تعد صالحة."],
 dashboard:["A learner can read the regular dashboard using an active mock session.","يمكن للمتعلّم الوصول إلى لوحة المستخدم بجلسة وهمية فعّالة."],
 missing_body:["The fictional request lacks required email and password fields.","يفتقد الطلب الافتراضي حقلي البريد وكلمة المرور."],
 invalid_login:["The canned fictional credentials do not match. Try the valid demo body.","بيانات الدخول الوهمية لا تتطابق. جرّب البيانات التجريبية الصحيحة."],
 unauthorized:["The request lacks an active session. Missing, invalid, and revoked tokens cannot access protected data.","الطلب لا يحمل جلسة فعّالة. الرمز الناقص أو غير الصحيح أو الملغى لا يصل إلى بيانات محمية."],
 not_found:["The mock endpoint does not exist.","نقطة النهاية الوهمية غير موجودة."],
 wrong_method:["The endpoint exists, but the HTTP method is not accepted.","نقطة النهاية موجودة لكن طريقة HTTP غير مقبولة."],
};
function AuthExercise({lang,rewardEligible,alreadyCompleted,onComplete}:Props){
 const ar=lang==="ar",t=(en:string,a:string)=>ar?a:en;
 const [lab,setLab]=useState(createAuthLab),reward=useRef(false),req=lab.request,preview=authRequestPreview(lab);
 const res=lab.response,body=preview.body,active=Boolean(lab.activeToken);
 useEffect(()=>{if(lab.completed&&rewardEligible&&!alreadyCompleted&&!reward.current){reward.current=true;onComplete()}},[lab.completed,rewardEligible,alreadyCompleted,onComplete]);
 const act=(a:AuthAction)=>setLab(s=>simulateAuth(s,a));
 const authRequestText=[preview.method+" "+preview.path,...Object.entries(preview.headers).map(([k,v])=>k+": "+v),...(body?["",JSON.stringify(body,null,2)]:[])].join("\n");
 const phaseTitle=lab.completed?t("Lab complete","اكتمل المختبر"):t(labels[lab.phase][0],labels[lab.phase][1]);
 const phaseHint=lab.completed?t("You observed the full session lifecycle. Try another request or reset to practice.","شاهدت دورة حياة الجلسة بالكامل. جرّب طلبًا آخر أو أعد المثال للتدريب."):t(labels[lab.phase][2],labels[lab.phase][3]);
 return <section className="auth-lab" dir={ar?"rtl":"ltr"} aria-label={t("API authentication simulation","محاكاة المصادقة عبر API")} data-auth-phase={lab.phase} data-auth-complete={lab.completed?"yes":"no"}>
  <header className="al-head"><div><span className="al-kicker">AMK / REST LAB</span><h2>{t("Connect a frontend to authentication","اربط الواجهة بالمصادقة")}</h2><p>{t("Send fictional HTTP requests, inspect the response, and follow a session from sign-in to revocation.","أرسل طلبات HTTP افتراضية، افحص الاستجابة، وتابع الجلسة من تسجيل الدخول إلى إلغائها.")}</p></div><span className="al-safe">{t("LOCAL SIMULATION","محاكاة محلية")}</span></header>
  <div className="al-current" role="status"><div><strong>{phaseTitle}</strong><p>{phaseHint}</p></div><bdi>{lab.phase}/6</bdi></div>
  <ol className="al-steps">{labels.map((l,i)=><li key={i} data-state={i<lab.phase?"done":i===lab.phase?"current":"next"}><span aria-hidden="true">{i<lab.phase?"✓":i+1}</span><span>{t(l[0].slice(3),l[1].slice(3))}</span></li>)}</ol>
  <div className="al-workbench">
   <div className="al-panel"><h3>{t("Request builder","إنشاء الطلب")}</h3>
    <div className="al-fields">
     <label><span>{t("HTTP method","طريقة HTTP")}</span><select data-auth-method value={req.method} onChange={e=>act({type:"method",value:e.target.value as typeof req.method})}>{methods.map(m=><option key={m} value={m}>{m}</option>)}</select></label>
     <label><span>{t("Endpoint","نقطة النهاية")}</span><select data-auth-path value={req.path} onChange={e=>act({type:"path",value:e.target.value as typeof req.path})}>{paths.map(p=><option key={p} value={p}>{p}</option>)}</select></label>
    </div>
    <label className="al-field"><span>{t("Authorization","ترويسة المصادقة")}</span><select data-auth-header value={req.header} onChange={e=>act({type:"header",value:e.target.value as typeof req.header})}>{headers.map(h=><option key={h} value={h}>{t(...headerNames[h])}</option>)}</select></label>
    {req.method==="POST"&&req.path==="/auth/login"&&<label className="al-field"><span>{t("Fictional request body","بيانات الطلب الوهمية")}</span><select data-auth-body value={req.body} onChange={e=>act({type:"body",value:e.target.value as typeof req.body})}>{bodies.map(b=><option key={b} value={b}>{t(...bodyNames[b])}</option>)}</select><small>{t("Only supplied demo data is available. Never enter a real password.","تتاح فقط بيانات المثال المحددة. لا تدخل كلمة مرور حقيقية.")}</small></label>}
    <pre className="al-code" dir="ltr" aria-label={t("Request preview","معاينة الطلب")} data-auth-request>{authRequestText}</pre>
    <p className="al-action-hint">{phaseHint}</p>
    <button className="al-send" type="button" data-auth-send onClick={()=>act({type:"send"})}>{t("Send simulated request →","أرسل الطلب الافتراضي ←")}</button>
    {res&&<div className="al-quick-result"><span>{t("Latest response","آخر استجابة")}</span><bdi className={res.status<300?"al-good":res.status===403?"al-warn":"al-error"}>{res.status}</bdi><button type="button" onClick={e=>e.currentTarget.closest(".al-workbench")?.querySelector(".al-response")?.scrollIntoView({block:"start"})}>{t("View details","عرض التفاصيل")}</button></div>}
   </div>
   <div className="al-panel al-response"><div className="al-panel-title"><h3>{t("Server response","استجابة الخادم")}</h3>{res&&<bdi data-auth-status={res.status} className={res.status<300?"al-good":res.status===403?"al-warn":"al-error"}>{res.status}</bdi>}</div>
    {res?<><pre dir="ltr" className="al-code" data-auth-response>{res.body?JSON.stringify(res.body,null,2):"204 · No response body"}</pre><p role="status" data-auth-outcome={res.outcome}>{t(...explanation[res.outcome])}</p></>:<div className="al-empty"><span>↳</span><p>{t("Send a request to see what the simulated server returns.","أرسل طلبًا لترى استجابة الخادم المحاكى.")}</p></div>}
    <div className="al-session"><span>{t("Client memory","ذاكرة العميل")}</span><code dir="ltr" data-auth-client>{lab.clientToken??"—"}</code><span>{t("Server session","جلسة الخادم")}</span><b data-auth-active={active?"yes":"no"}>{active?t("Active","فعّالة"):lab.clientToken?t("Revoked","ملغاة"):t("No session","لا توجد جلسة")}</b></div>
   </div>
  </div>
  <details className="al-history"><summary>{t("Last six requests","آخر ستة طلبات")} <bdi>({lab.history.length})</bdi></summary>{lab.history.length?<ul>{[...lab.history].reverse().map((h,i)=><li key={i}><span dir="ltr"><b>{h.method}</b> {h.path}</span><bdi data-auth-log-status={h.status} className={h.status<300?"al-good":h.status===403?"al-warn":"al-error"}>{h.status}</bdi></li>)}</ul>:<p>{t("No requests sent.","لم تُرسل طلبات بعد.")}</p>}</details>
  <footer className="al-foot"><p>{t("The learner account and password are fictional. This lab uses only local state; no real API or authentication token is created.","حساب المتعلّم وكلمة المرور افتراضيان. يعمل هذا المختبر بحالة محلية فقط، ولا ينشئ API أو رمز مصادقة حقيقيًا.")} {lab.completed?(reward.current&&alreadyCompleted?t("Mission reward recorded once.","سُجّلت جائزة المهمة مرة واحدة."):alreadyCompleted||!rewardEligible?t("Practice complete; no extra story reward.","اكتمل التدريب دون جائزة قصة إضافية."):""):""}</p><button type="button" className="al-reset" data-auth-reset onClick={()=>act({type:"reset"})}>{t("Reset demo","إعادة المثال")}</button></footer>
 </section>
}

export default function CityAuthLab(props:Props){
 const initial=props.initialTab??"auth",[tab,setTab]=useState<PernLabTab>(initial),[opened,setOpened]=useState(initial==="pern"),[stockOpened,setStockOpened]=useState(initial==="stock"),[dashboardOpened,setDashboardOpened]=useState(initial==="dashboard"),[debugOpened,setDebugOpened]=useState(initial==="debug"),ar=props.lang==="ar";
 return <><nav className="pern-tabs" aria-label={ar?"مختبرات PERN":"PERN laboratories"}><button type="button" data-pern-tab="auth" aria-pressed={tab==="auth"} onClick={()=>setTab("auth")}>{ar?"المصادقة API":"Authentication API"}</button><button type="button" data-pern-tab="pern" aria-pressed={tab==="pern"} onClick={()=>{setOpened(true);setTab("pern")}}>{ar?"مختبر المنتجات CRUD":"Products CRUD lab"}</button><button type="button" data-pern-tab="stock" aria-pressed={tab==="stock"} onClick={()=>{setStockOpened(true);setTab("stock")}}>{ar?"تزامن المخزون":"Stock concurrency"}</button><button type="button" data-pern-tab="dashboard" aria-pressed={tab==="dashboard"} onClick={()=>{setDashboardOpened(true);setTab("dashboard")}}>{ar?"لوحة البيانات":"Dashboard analytics"}</button><button type="button" data-pern-tab="debug" aria-pressed={tab==="debug"} onClick={()=>{setDebugOpened(true);setTab("debug")}}>{ar?"تصحيح أخطاء API":"API debugging"}</button></nav><div hidden={tab!=="auth"}><AuthExercise {...props}/></div>{opened&&<div hidden={tab!=="pern"}><CityPernLab lang={props.lang}/></div>}{stockOpened&&<div hidden={tab!=="stock"}><CityStockLab lang={props.lang}/></div>}{dashboardOpened&&<div hidden={tab!=="dashboard"}><CityDashboardLab lang={props.lang}/></div>}{debugOpened&&<div hidden={tab!=="debug"}><CityApiDebugLab lang={props.lang}/></div>}</>
}
