import {useEffect,useRef,useState} from "react";
import {pagePath,projects,copy,cvPath,type Language} from "@/lib/portfolio";
import type {ConversationHost} from "@/lib/cityHosts";
import {stationMissionStatus,cityStages,stageFor,type CityProgress} from "@/lib/cityProgress";
import {places,type CityId} from "@/lib/city";
import "./cityConversation.css";

export type CityConversationProps={
 host:ConversationHost; lang:Language; progress:CityProgress; onClose:()=>void;onNavigate:(id:CityId)=>void;mode:"world"|"map";current:CityId|null;nextStation?:CityId;
};
function ResidentIcon(){return <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><circle cx="12" cy="7.2" r="3.3"/><path d="M5 20v-1.8a7 7 0 0 1 14 0V20"/></svg>}
function RouteArrow(){return <svg aria-hidden="true" focusable="false" className="host-route-arrow" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12 12 4M5 4h7v7"/></svg>}
export default function CityConversation({host,lang,progress,onClose,onNavigate,mode,current,nextStation}:CityConversationProps){
 const dialog=useRef<HTMLDialogElement>(null),pending=useRef<CityId|null>(null);
 const [topic,setTopic]=useState(0);
 useEffect(()=>{dialog.current?.showModal()},[]);
 const t=(en:string,ar:string)=>lang==="ar"?ar:en;
 const recruiter=pagePath(lang)+"recruiter/",skills=recruiter+"#skills",profile=pagePath(lang,"profile");
 const residentDestinations={work:profile+"#work",recruiter,skills,services:profile+"#services",journey:profile+"#journey",process:pagePath(lang,"process"),menupilot:pagePath(lang,"menupilot"),khotwa:pagePath(lang,"khotwa"),rukza:pagePath(lang,"rukza")};
 const station=places.find(v=>v.id===host.station)!;const next=nextStation&&nextStation!==host.station?places.find(v=>v.id===nextStation):undefined;
 const requestStation=(id:CityId)=>{pending.current=id;dialog.current?.close()};
 const closeDialog=()=>{const route=pending.current;pending.current=null;onClose();if(route)onNavigate(route)};
 const status=stationMissionStatus(progress,host.station),visited=progress.visited.includes(host.station);
 const chapter=cityStages[stageFor(progress)];
 const missionCopy={
  completed:[t("Mission completed","المهمة مكتملة"),t("You completed this station. Revisit its work or practice again without extra story points.","أنهيت مهمة هذه المحطة. يمكنك مراجعة العمل أو التجربة مرة أخرى دون نقاط قصة إضافية.")],
  available:[t("Mission available now","المهمة متاحة الآن"),t("Open this station and try the mission shown there when you are ready.","افتح المحطة وجرّب المهمة المعروضة فيها عندما تكون جاهزًا.")],
  later:[t("Mission in a later chapter","المهمة في فصل لاحق"),t("You can still explore the station and its project now. Story rewards unlock as you finish the current chapter.","يمكنك استكشاف المحطة ومشروعها الآن. تفتح نقاط القصة عند إنهاء الفصل الحالي.")]
 }[status];
 const stationAction=mode==="map"||current===host.station?t("Open station: ","افتح المحطة: "):t("Guide me to ","اتبع المسار إلى ");
 const defaultIntro=[t("What does Ahmed build?","ماذا يبني أحمد؟"),[copy[lang].name,copy[lang].role,copy[lang].place].join(" · "),t("Recruiter Mode","وضع التوظيف"),recruiter];
 const lab=(slug:"menupilot"|"khotwa"|"rukza")=>{const project=projects[slug][lang];return [project.name,project.role+" · "+project.summary,t("Read the case study","اقرأ دراسة الحالة"),pagePath(lang,slug)]};
 const practice=(description:string)=>[t("Where can I practise?","أين أجرّب؟"),description,t("Open skill tree","افتح شجرة المهارات"),skills];
 let greeting:string,topics:string[][];
 switch(host.id){
 case "wave":
  greeting=t("Welcome to Gaza’s Creative City. What would you like to explore?","أهلًا بك في مدينة غزة الإبداعية. ماذا تودّ أن تستكشف؟");
  topics=[defaultIntro,lab("rukza"),practice(t("Choose React in the skill tree and start a focus session in Rukza.","اختر React من شجرة المهارات وابدأ جلسة تركيز في رُكزة."))];break;
 case "spark":
  greeting=t("Welcome to MenuPilot! Curious how an order reaches the team?","أهلًا بك في مقهى MenuPilot! كيف يصل الطلب إلى الفريق؟");
  topics=[defaultIntro,lab("menupilot"),practice(t("Choose REST APIs to follow a simulated order from the guest to the café team.","اختر REST APIs لتتبع طلب محلي من الضيف إلى طاقم المقهى."))];break;
 case "nabta":
  greeting=t("Welcome to Khotwa’s fictional school. Let's look at the learning workflow.","أهلًا بك في مدرسة خطوة الخيالية. لنتعرّف على سير العمل التربوي.");
  topics=[defaultIntro,lab("khotwa"),[t("How does the demo work?","كيف تعمل التجربة؟"),t("Review the fictional assessment evidence, save a proposed plan, then explicitly approve it as a human decision. It is an educational demonstration, not a diagnosis or real student data.","راجع أدلة التقييم الوهمي واحفظ خطة مقترحة ثم اعتمدها بقرار بشري صريح. هذه تجربة تعليمية وليست تشخيصًا أو بيانات طالب حقيقي."),t("Read the Khotwa case study","اقرأ دراسة حالة خطوة"),pagePath(lang,"khotwa")]];break;
 case "midad":
  greeting=t("Welcome to Rukza. A distraction is a chance to choose the next step.","أهلًا بك في رُكزة. التشتّت فرصة لاختيار الخطوة التالية.");
  topics=[defaultIntro,lab("rukza"),practice(t("The local focus exercise asks you to set a goal, choose responses to interruptions and reflect. It neither measures real productivity nor sends data.","تتيح تجربة التركيز المحلية تحديد هدف واختيار الاستجابة للمقاطعات ثم المراجعة. لا تقيس الإنتاجية الحقيقية ولا ترسل بيانات."))];break;
 case "vector":
  greeting=t("Welcome to the skills academy. Explore how the tools connect.","أهلًا بك في أكاديمية المهارات. اكتشف كيف ترتبط الأدوات ببعضها.");
  topics=[defaultIntro,[t("Skills in context","المهارات في سياقها"),t("PERN connects PostgreSQL data, Express.js routes, React interfaces and the Node.js runtime. Next.js adds routing and rendering. Axios and REST APIs connect interfaces to data, and Zustand handles shared state. The skill tree distinguishes examples from training in progress.","تربط PERN بيانات PostgreSQL ومسارات Express.js وواجهات React وبيئة Node.js. وتضيف Next.js التوجيه والعرض. يربط Axios وREST API الواجهات بالبيانات، ويدير Zustand الحالة المشتركة. تفصل شجرة المهارات الأمثلة عن التدريب قيد الإكمال."),t("See the skill tree","اعرض شجرة المهارات"),skills],practice(t("Try the fictional authentication API workflow to see request, response, authorization and user-interface state.","جرّب مسار المصادقة الوهمي لترى الطلب والاستجابة والصلاحيات وحالة الواجهة."))];break;
 case "resident":
  greeting=t("Near ","بالقرب من ")+host.zone[lang]+t(". ",". ")+host.greeting[lang];
  topics=[defaultIntro,host.station==="menupilot"?lab("menupilot"):host.station==="archive"?lab("khotwa"):host.station==="skills"?practice(t("At the developer academy, practise PostgreSQL, Express.js, React and Node.js in local, fictional API and dashboard labs.","في أكاديمية المهارات، جرّب PostgreSQL وExpress.js وReact وNode.js عبر مختبرات API ولوحات تحكم محلية افتراضية.")):host.station==="services"?[t("What can I build here?","ماذا يمكنني أن أبني هنا؟"),t("Explore the workshop to turn a fictional client brief into a clear landing-page or dashboard scope, then read Ahmed's services.","استكشف الورشة لتحويل طلب عميل خيالي إلى نطاق واضح لصفحة هبوط أو لوحة تحكم، ثم تعرّف على خدمات أحمد."),t("View services","اعرض الخدمات"),pagePath(lang)+"profile/#services"]:host.station==="process"?practice(t("Try the design studio's bilingual interface practice and explore the skill tree.","جرّب تمرين الواجهة الثنائية اللغة داخل استوديو التصميم واستكشف شجرة المهارات.")):lab("rukza"),[host.question.label[lang],host.question.answer[lang],host.question.action[lang],residentDestinations[host.question.destination]]];break;
 case "wasl":
  greeting=t("Welcome to the contact tower. You can reach Ahmed without finishing the game.","أهلًا بك في برج التواصل. يمكنك التواصل مع أحمد دون إنهاء اللعبة.");
  topics=[defaultIntro,[t("Curriculum vitae","السيرة الذاتية"),t("The downloadable CV contains Ahmed’s professional information and verified project references.","تتضمن السيرة الذاتية القابلة للتنزيل معلومات أحمد المهنية ومراجع مشاريعه."),t("Open CV PDF","افتح السيرة الذاتية PDF"),cvPath],[t("Projects and contact","المشاريع والتواصل"),t("Recruiter Mode is a concise overview of work, skills and ways to contact Ahmed. You can open it without loading the 3D city.","وضع التوظيف يعرض الأعمال والمهارات وطرق التواصل باختصار. يمكنك فتحه دون تحميل المدينة ثلاثية الأبعاد."),t("Open Recruiter Mode","افتح وضع التوظيف"),recruiter]];break;
 }
 return <dialog className="host-chat" data-host-mode={mode} data-host-resident={host.id==="resident"?host.residentKey:undefined} dir={lang==="ar"?"rtl":"ltr"} ref={dialog} onClose={closeDialog} onKeyDown={e=>e.stopPropagation()} aria-labelledby="host-title">
   <header><span className={host.id==="resident"?"host-resident-badge":undefined} style={{background:host.color}} aria-hidden="true">{host.id==="resident"?<ResidentIcon/>:"•‿•"}</span>
    <h2 id="host-title">{host[lang]}{host.id==="resident"?<small className="host-resident-role">{host.role[lang]} · {t("Fictional resident","شخصية خيالية")}</small>:" · "+t("Fictional guide","دليل خيالي")}</h2>
    <button data-host-close onClick={()=>dialog.current?.close()} aria-label={t("Close conversation","أغلق الحوار")}>×</button>
   </header>
   <p>{greeting}</p>
   <section className="host-progress" data-host-progress={status} data-host-visited={visited?"yes":"no"} aria-label={t("Station and story progress","تقدم المحطة والقصة")}>
    <div className="host-progress-heading"><strong>{missionCopy[0]}</strong><small>{visited?t("Visited","تمت الزيارة"):t("Not visited yet","لم تُزر بعد")}</small></div>
    <p>{missionCopy[1]}</p>
    <div className="host-progress-chapter"><span>{chapter?chapter[lang]:t("All story chapters complete","اكتملت فصول القصة")}</span><bdi>{progress.completed.length}/{places.length} {t("missions","مهام")}</bdi></div>
   </section>
   <nav aria-label={t("Conversation topics","مواضيع الحوار")}>{topics.map(([label],i)=><button key={i} data-topic={i} aria-pressed={topic===i} onClick={()=>setTopic(i)}>{label}</button>)}</nav>
   <div aria-live="polite"><p>{topics[topic][1]}</p><a href={topics[topic][3]}>{topics[topic][2]}</a></div>
   <footer className="host-route-actions" aria-label={t("Explore with this guide","استكشف مع هذا الدليل")}>
    <button type="button" data-host-guide={host.station} onClick={()=>requestStation(host.station)}><span>{stationAction}{station[lang]}</span><RouteArrow/></button>
    {next&&<button type="button" data-host-next={next.id} onClick={()=>requestStation(next.id)}><span>{t("Next story mission: ","المهمة التالية: ")}{next[lang]}</span><RouteArrow/></button>}
    <small>{mode==="map"?t("Open the local station directory without loading 3D.","افتح المحطة محليًا دون تحميل العرض ثلاثي الأبعاد."):t("Guidance follows the existing route; it does not award mission points.","التوجيه يتبع المسار الموجود ولا يمنح نقاط المهمة تلقائيًا.")}</small>
   </footer>
 </dialog>
}
