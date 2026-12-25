import {fragments,places,type CityId} from "./city";
export const cityStages=[
 {ids:["experience","khotwa"] as CityId[],en:"01 / Foundations",ar:"٠١ / الأساسيات"},
 {ids:["menupilot","rukza"] as CityId[],en:"02 / Product builder",ar:"٠٢ / بناء المنتجات"},
 {ids:["process","contact"] as CityId[],en:"03 / Launch",ar:"٠٣ / الإطلاق"}
];
export type CityProgress={visited:CityId[];completed:CityId[];collected:string[]};
export const emptyProgress:CityProgress={visited:[],completed:[],collected:[]};
const validate=(value:unknown,allowed:string[])=>Array.isArray(value)?[...new Set(value.filter(x=>typeof x==="string"&&allowed.includes(x)))]:[];
export function normalizeProgress(value:unknown):CityProgress{
 const p=value&&typeof value==="object"?value as Partial<CityProgress>:{};
 const valid=places.map(x=>x.id);const completed=validate(p.completed,valid) as CityId[];
 return {visited:[...new Set([...(validate(p.visited,valid) as CityId[]),...completed])],completed,collected:validate(p.collected,fragments.map(x=>x.id))};
}
export function xpFor(p:CityProgress){return p.visited.length*20+p.completed.length*100+p.collected.length*25}
export function stageFor(p:CityProgress){const i=cityStages.findIndex(s=>s.ids.some(id=>!p.completed.includes(id)));return i===-1?3:i}
export function levelFor(p:CityProgress){return Math.min(6,1+Math.floor(xpFor(p)/175))}
type TaskText={title:string;prompt:string;options:[string,string,string];correct:number;explanation:string};
type Task={en:TaskText;ar:TaskText};
export const cityTasks:Record<CityId,Task>={
 experience:{en:{title:"Developer foundations",prompt:"What should a frontend developer do first when building a new product?",options:["Pick animations","Understand the user's problem","Choose a random framework"],correct:1,explanation:"Understanding the problem gives visual and technical decisions a clear purpose."},ar:{title:"أساسيات المطوّر",prompt:"ما أول خطوة عند بناء منتج جديد؟",options:["اختيار الحركات","فهم مشكلة المستخدم","اختيار إطار عمل عشوائي"],correct:1,explanation:"فهم المشكلة يعطي قرارات التصميم والكود هدفًا واضحًا."}},
 khotwa:{en:{title:"Learning journey",prompt:"An AI suggests an individual support plan. What should happen before it is used?",options:["A specialist reviews and approves it","Apply the draft automatically","Treat it as a diagnosis"],correct:0,explanation:"A specialist reviews the suggested plan before it becomes usable. Khotwa is not a diagnostic tool."},ar:{title:"رحلة التعلّم",prompt:"يقترح الذكاء الاصطناعي خطة دعم فردية. ما الذي ينبغي أن يحدث قبل استخدامها؟",options:["يراجعها المختص ويعتمدها","تطبيق المسودة تلقائيًا","اعتبارها تشخيصًا"],correct:0,explanation:"يراجع المختص الخطة ويعتمدها أولاً. خطوة ليس أداة تشخيص."}},
 menupilot:{en:{title:"Order flow",prompt:"A restaurant receives a new QR order. Which workflow keeps staff and guests in sync?",options:["Hide updates until closing","Duplicate each order","Confirm, prepare, then show order status"],correct:2,explanation:"A clear order status keeps the guest and staff informed."},ar:{title:"تدفق الطلب",prompt:"وصل طلب من QR في المطعم. أي مسار يبقي الطاقم والضيف على اطلاع؟",options:["إخفاء التحديثات","تكرار الطلب","تأكيد الطلب ثم تحضيره وإظهار حالته"],correct:2,explanation:"حالة الطلب الواضحة تساعد الضيف والموظفين على المتابعة."}},
 rukza:{en:{title:"Focus recovery",prompt:"When a study user gets distracted, which feature helps them regain focus?",options:["A short actionable recovery task","A bigger list of distractions","An endless notification feed"],correct:0,explanation:"A short next action lowers the effort to return to the original goal."},ar:{title:"استعادة التركيز",prompt:"عند تشتت الطالب، أي ميزة تساعده على العودة للهدف؟",options:["مهمة قصيرة للعودة إلى الدراسة","قائمة مشتتات أكبر","إشعارات متواصلة"],correct:0,explanation:"خطوة عملية صغيرة تقلل الجهد للعودة إلى الهدف الأصلي."}},
 process:{en:{title:"Interface laboratory",prompt:"Which expression determines text direction for a bilingual React UI?",options:["Math.random()","lang === 'ar' ? 'rtl' : 'ltr'","Date.now()"],correct:1,explanation:"A stable direction based on the chosen language makes Arabic and English layouts predictable."},ar:{title:"مختبر الواجهات",prompt:"أي تعبير يحدد اتجاه الواجهة في React حسب اللغة؟",options:["Math.random()","lang === 'ar' ? 'rtl' : 'ltr'","Date.now()"],correct:1,explanation:"الاتجاه الثابت وفق اللغة المختارة يجعل التخطيط العربي والإنجليزي واضحًا."}},
 contact:{en:{title:"Ready to ship",prompt:"What makes a project ready for a real client review?",options:["Having a beautiful screenshot only","Adding more effects","Testing the main workflows, responsiveness and accessibility"],correct:2,explanation:"Verification matters more than a visual promise. You completed the launch challenge."},ar:{title:"جاهز للإطلاق",prompt:"ما الذي يجعل المشروع جاهزًا لمراجعة عميل فعلي؟",options:["صورة جميلة فقط","المزيد من المؤثرات","اختبار الوظائف والتجاوب وإمكانية الوصول"],correct:2,explanation:"التحقق أهم من مجرد وعد بصري. أتممت تحدي الإطلاق."}},
};
