import {GARAGE_DEFAULT_PAINT,normalizeGaragePaint,type GaragePaintId} from "./cityGarage";
import {crates,fragments,places,type CityId} from "./city";

type CityStage={ids:readonly CityId[];en:string;ar:string};
export const cityStages:readonly CityStage[]=[
 {ids:["experience","khotwa"],en:"01 / Foundations",ar:"٠١ / الأساسيات"},
 {ids:["menupilot","rukza"],en:"02 / Product builder",ar:"٠٢ / بناء المنتجات"},
 {ids:["process","contact"],en:"03 / Launch",ar:"٠٣ / الإطلاق"},
 {ids:["archive","skills","services"],en:"04 / Portfolio district",ar:"٠٤ / حيّ معرض الأعمال"}
];

export const CITY_XP_PER_LEVEL=175;
export const CITY_MAX_LEVEL=10;
export const CITY_CRATE_XP=40;
export const CITY_COURIER_XP=150;
export type CityProgress={visited:CityId[];completed:CityId[];collected:string[];destroyed:string[];courierCompleted:boolean;garagePaint:GaragePaintId};
export const emptyProgress:CityProgress={visited:[],completed:[],collected:[],destroyed:[],courierCompleted:false,garagePaint:GARAGE_DEFAULT_PAINT};
function validate<T extends string>(value:unknown,allowed:readonly T[]):T[]{
 if(!Array.isArray(value))return [];
 const ids=new Set<string>(allowed);
 return [...new Set(value.filter((id:unknown):id is T=>typeof id==="string"&&ids.has(id)))];
}
export function normalizeProgress(value:unknown):CityProgress{
 const p=value&&typeof value==="object"?value as Partial<CityProgress>:{};
 const valid=places.map(x=>x.id);
 const completed=validate(p.completed,valid);
 const base:CityProgress={
  visited:[...new Set([...validate(p.visited,valid),...completed])],
  completed,
  collected:validate(p.collected,fragments.map(x=>x.id)),
  destroyed:validate(p.destroyed,crates.map(x=>x.id)),
  courierCompleted:p.courierCompleted===true,garagePaint:GARAGE_DEFAULT_PAINT,
 };
 return {...base,garagePaint:normalizeGaragePaint(p.garagePaint,levelFor(base),base.courierCompleted)};
}
export function xpFor(p:CityProgress){return p.visited.length*20+p.completed.length*100+p.collected.length*25+p.destroyed.length*CITY_CRATE_XP+(p.courierCompleted?CITY_COURIER_XP:0)}
export function stageFor(p:CityProgress){const i=cityStages.findIndex(s=>s.ids.some(id=>!p.completed.includes(id)));return i===-1?cityStages.length:i}
/** The same chapter gate the actual mission uses, without changing progress. */
export type StationMissionStatus="completed"|"available"|"later";
export function stationMissionStatus(p:CityProgress,id:CityId):StationMissionStatus{
 if(p.completed.includes(id))return "completed";
 return cityStages[stageFor(p)]?.ids.includes(id)?"available":"later";
}
export function levelFor(p:CityProgress){return Math.min(CITY_MAX_LEVEL,1+Math.floor(xpFor(p)/CITY_XP_PER_LEVEL))}
type TaskText={title:string;prompt:string;options:[string,string,string];correct:number;explanation:string};
type Task={en:TaskText;ar:TaskText};
export const cityTasks:Record<CityId,Task>={
 experience:{en:{title:"Developer foundations",prompt:"What should a frontend developer do first when building a new product?",options:["Pick animations","Understand the user's problem","Choose a random framework"],correct:1,explanation:"Understanding the problem gives visual and technical decisions a clear purpose."},ar:{title:"أساسيات المطوّر",prompt:"ما أول خطوة عند بناء منتج جديد؟",options:["اختيار الحركات","فهم مشكلة المستخدم","اختيار إطار عمل عشوائي"],correct:1,explanation:"فهم المشكلة يعطي قرارات التصميم والكود هدفًا واضحًا."}},
 khotwa:{en:{title:"Learning journey",prompt:"An AI suggests an individual support plan. What should happen before it is used?",options:["A specialist reviews and approves it","Apply the draft automatically","Treat it as a diagnosis"],correct:0,explanation:"A specialist reviews the suggested plan before it becomes usable. Khotwa is not a diagnostic tool."},ar:{title:"رحلة التعلّم",prompt:"يقترح الذكاء الاصطناعي خطة دعم فردية. ما الذي ينبغي أن يحدث قبل استخدامها؟",options:["يراجعها المختص ويعتمدها","تطبيق المسودة تلقائيًا","اعتبارها تشخيصًا"],correct:0,explanation:"يراجع المختص الخطة ويعتمدها أولاً. خطوة ليس أداة تشخيص."}},
 menupilot:{en:{title:"Order flow",prompt:"A restaurant receives a new QR order. Which workflow keeps staff and guests in sync?",options:["Hide updates until closing","Duplicate each order","Confirm, prepare, then show order status"],correct:2,explanation:"A clear order status keeps the guest and staff informed."},ar:{title:"تدفق الطلب",prompt:"وصل طلب من QR في المطعم. أي مسار يبقي الطاقم والضيف على اطلاع؟",options:["إخفاء التحديثات","تكرار الطلب","تأكيد الطلب ثم تحضيره وإظهار حالته"],correct:2,explanation:"حالة الطلب الواضحة تساعد الضيف والموظفين على المتابعة."}},
 rukza:{en:{title:"Focus recovery",prompt:"When a study user gets distracted, which feature helps them regain focus?",options:["A short actionable recovery task","A bigger list of distractions","An endless notification feed"],correct:0,explanation:"A short next action lowers the effort to return to the original goal."},ar:{title:"استعادة التركيز",prompt:"عند تشتت الطالب، أي ميزة تساعده على العودة للهدف؟",options:["مهمة قصيرة للعودة إلى الدراسة","قائمة مشتتات أكبر","إشعارات متواصلة"],correct:0,explanation:"خطوة عملية صغيرة تقلل الجهد للعودة إلى الهدف الأصلي."}},
 process:{en:{title:"Interface laboratory",prompt:"Which expression determines text direction for a bilingual React UI?",options:["Math.random()","lang === 'ar' ? 'rtl' : 'ltr'","Date.now()"],correct:1,explanation:"A stable direction based on the chosen language makes Arabic and English layouts predictable."},ar:{title:"مختبر الواجهات",prompt:"أي تعبير يحدد اتجاه الواجهة في React حسب اللغة؟",options:["Math.random()","lang === 'ar' ? 'rtl' : 'ltr'","Date.now()"],correct:1,explanation:"الاتجاه الثابت وفق اللغة المختارة يجعل التخطيط العربي والإنجليزي واضحًا."}},
 contact:{en:{title:"Ready to ship",prompt:"What makes a project ready for a real client review?",options:["Having a beautiful screenshot only","Adding more effects","Testing the main workflows, responsiveness and accessibility"],correct:2,explanation:"Verification matters more than a visual promise. You completed the launch challenge."},ar:{title:"جاهز للإطلاق",prompt:"ما الذي يجعل المشروع جاهزًا لمراجعة عميل فعلي؟",options:["صورة جميلة فقط","المزيد من المؤثرات","اختبار الوظائف والتجاوب وإمكانية الوصول"],correct:2,explanation:"التحقق أهم من مجرد وعد بصري. أتممت تحدي الإطلاق."}},
 archive:{en:{title:"Read the evidence",prompt:"What can you verify in the MenuPilot case study?",options:["The restaurant’s live sales figures","The QR menu and staff dashboard designs","The number of active paying restaurants"],correct:1,explanation:"The case study shows project screens and explains the frontend contribution. It does not claim production usage."},ar:{title:"اقرأ أدلّة المشروع",prompt:"ما الذي يمكنك التحقّق منه في دراسة حالة MenuPilot؟",options:["أرقام مبيعات المطعم الفعلية","تصميما قائمة QR ولوحة الموظفين","عدد المطاعم المشتركة فعليًا"],correct:1,explanation:"تعرض دراسة الحالة شاشات المشروع وتوضح المساهمة في تطوير الواجهات، ولا تدّعي أن المنتج يعمل في مطاعم فعلية."}},
 skills:{en:{title:"Spot the toolkit",prompt:"Which pair is listed in Ahmed’s frontend toolkit?",options:["Blender and Unreal Engine","Django and Laravel","React and TypeScript"],correct:2,explanation:"React and TypeScript are listed in the portfolio and were used in the Rukza study workspace."},ar:{title:"تعرّف إلى الأدوات",prompt:"أيّ زوج من الأدوات يظهر في مهارات أحمد لتطوير الواجهات؟",options:["Blender وUnreal Engine","Django وLaravel","React وTypeScript"],correct:2,explanation:"يظهر React وTypeScript في معرض الأعمال، واستخدمهما أحمد لبناء واجهة مساحة الدراسة في رُكزة."}},
 services:{en:{title:"Match the service",prompt:"A team needs a screen to see order status and monitor day-to-day work. Which service fits?",options:["A dashboard","A personal CV","A landing page for a campaign"],correct:0,explanation:"A dashboard brings workflow and status information together. The MenuPilot staff dashboard is one example."},ar:{title:"اختر الخدمة المناسبة",prompt:"يحتاج الفريق شاشةً تعرض حالة الطلبات وتساعده على متابعة العمل اليومي. أيّ خدمة تناسبه؟",options:["لوحة تحكم","سيرة ذاتية شخصية","صفحة هبوط لحملة تسويقية"],correct:0,explanation:"تجمع لوحة التحكم معلومات سير العمل وحالاته في شاشة واحدة. لوحة موظفي MenuPilot مثال على ذلك."}},
};
