export type BriefService="dashboard"|"landing"|"product";
export type BriefScenario="restaurant"|"education"|"study";
type Locale="en"|"ar";
type Bilingual={en:string;ar:string};
type Criterion={id:string;label:Bilingual};
type Scenario={id:BriefScenario;title:Bilingual;problem:Bilingual;service:BriefService;criteria:readonly Criterion[];required:readonly string[];outcome:Bilingual};
export const briefServices:Readonly<Record<BriefService,Bilingual>>={
 dashboard:{en:"Operational dashboard",ar:"لوحة تحكم تشغيلية"},
 landing:{en:"Landing page",ar:"صفحة هبوط"},
 product:{en:"Responsive product UI",ar:"واجهة منتج متجاوبة"},
};
export const briefScenarios:readonly Scenario[]=[
 {id:"restaurant",title:{en:"A restaurant team",ar:"فريق مطعم"},problem:{en:"Staff need to find current orders and understand what needs attention.",ar:"يحتاج الطاقم إلى العثور على الطلبات الحالية ومعرفة ما يحتاج إلى متابعة."},service:"dashboard",criteria:[
 {id:"statuses",label:{en:"Visible status, filtering and empty-state guidance",ar:"حالة الطلب والفلترة وإرشاد عند غياب البيانات"}},
 {id:"hero",label:{en:"A full-screen promotional hero video",ar:"فيديو ترويجي يملأ القسم الرئيسي"}},
 {id:"mobile",label:{en:"Readable table and controls on a small screen",ar:"جدول وأدوات تحكم مقروءة على الشاشة الصغيرة"}},
 {id:"auth",label:{en:"Handle loading, errors and authorized API states",ar:"التعامل مع التحميل والأخطاء وصلاحيات الـ API"}},
 {id:"guess",label:{en:"Estimate sales from the visual mockup",ar:"تقدير المبيعات اعتمادًا على النموذج البصري"}}],
 required:["statuses","mobile","auth"],outcome:{en:"A focused staff dashboard with clear and testable workflow states.",ar:"لوحة مركّزة للطاقم بحالات سير عمل واضحة وقابلة للاختبار."}},
 {id:"education",title:{en:"An educational initiative",ar:"مبادرة تعليمية"},problem:{en:"Visitors should quickly understand the initiative and know how to request information.",ar:"ينبغي للزائر فهم المبادرة بسرعة ومعرفة طريقة طلب المعلومات."},service:"landing",criteria:[
 {id:"claims",label:{en:"Use genuine evidence and explain the limits",ar:"عرض أدلة حقيقية وتوضيح الحدود"}},
 {id:"ranking",label:{en:"Display an unverified national ranking",ar:"عرض ترتيب وطني غير موثّق"}},
 {id:"cta",label:{en:"A clear value statement and one primary action",ar:"رسالة قيمة واضحة وإجراء أساسي واحد"}},
 {id:"autoplay",label:{en:"Force a large video with audio on entry",ar:"فرض تشغيل فيديو كبير بالصوت عند الدخول"}},
 {id:"speed",label:{en:"Mobile-first layout and keyboard-accessible navigation",ar:"تصميم يبدأ بالموبايل وتنقل يدعم الكيبورد"}}],
 required:["claims","cta","speed"],outcome:{en:"A fast, credible landing page with a clear path to the next step.",ar:"صفحة هبوط سريعة وموثوقة، تقود الزائر بوضوح للخطوة التالية."}},
 {id:"study",title:{en:"A bilingual study tool",ar:"أداة دراسة ثنائية اللغة"},problem:{en:"Students need to continue a study task and use the same interface in Arabic and English.",ar:"يحتاج الطلاب إلى متابعة مهمة دراسية واستخدام الواجهة بالعربية والإنجليزية."},service:"product",criteria:[
 {id:"rtl",label:{en:"Stable Arabic RTL and English LTR layout",ar:"تخطيط عربي RTL وإنجليزي LTR ثابت"}},
 {id:"density",label:{en:"Add all options to the first screen",ar:"حشر جميع الخيارات في أول شاشة"}},
 {id:"recovery",label:{en:"An understandable next action and recovery state",ar:"إجراء تالٍ واضح وحالة لاستعادة المهمة"}},
 {id:"privacy",label:{en:"Respect local preferences and data permissions",ar:"احترام التفضيلات المحلية وصلاحيات البيانات"}},
 {id:"upload",label:{en:"Upload private notes automatically without permission",ar:"رفع الملاحظات الخاصة تلقائيًا دون إذن"}}],
 required:["rtl","recovery","privacy"],outcome:{en:"A responsive bilingual interface that preserves context and supports recovery.",ar:"واجهة ثنائية اللغة ومتجاوبة تحافظ على السياق وتساعد على استعادة المهمة."}},
];
export function getBrief(id:BriefScenario){return briefScenarios.find(s=>s.id===id)!}
export function validateBrief(id:BriefScenario,service:BriefService|null,criteria:readonly string[]){
 const scenario=getBrief(id);
 if(service!==scenario.service)return "service";
 const unique=new Set(criteria);if(unique.size!==3||criteria.length!==3)return "count";
 if(!scenario.required.every(c=>unique.has(c)))return "criteria";
 return "ready";
}
export function completeBrief(done:readonly BriefScenario[],id:BriefScenario,service:BriefService|null,criteria:readonly string[]){
 return validateBrief(id,service,criteria)==="ready"&&!done.includes(id)?[...done,id]:done;
}
export function briefText(id:BriefScenario,service:BriefService,criteria:readonly string[],lang:Locale){
 if(validateBrief(id,service,criteria)!=="ready")return null;
 const s=getBrief(id);
 return [lang==="ar"?"AMK | موجز نطاق تجريبي":"AMK | Sample scope brief",s.title[lang],s.problem[lang],briefServices[service][lang],...s.criteria.filter(c=>criteria.includes(c.id)).map(c=>"• "+c.label[lang]),s.outcome[lang],lang==="ar"?"مثال تعليمي افتراضي. ليس عرض سعر أو التزامًا أو طلب عمل حقيقيًا.":"Fictional learning example. Not a quote, commitment or real work request."].join("\n\n");
}
