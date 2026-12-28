import type {CityId} from "./city";
// Fictional floating docents beside their stations. Keep roads and station bays clear.
export const hosts = [
 {id:"wave",station:"experience",en:"Wave",ar:"موج",x:7.5,z:83,color:"#0bbab0",zone:{en:"Arrival plaza",ar:"ساحة البداية"}},
 {id:"spark",station:"menupilot",en:"Spark",ar:"شرارة",x:7.7,z:-2.6,color:"#ff902e",zone:{en:"MenuPilot café",ar:"مطعم MenuPilot"}},
 {id:"nabta",station:"khotwa",en:"Nabta",ar:"نبتة",x:7,z:26.4,color:"#679a83",zone:{en:"Khotwa school",ar:"مدرسة خطوة"}},
 {id:"midad",station:"rukza",en:"Midad",ar:"مداد",x:-8,z:-7.6,color:"#789dad",zone:{en:"Rukza library",ar:"مكتبة رُكزة"}},
 {id:"vector",station:"skills",en:"Vector",ar:"متّجه",x:49.5,z:64.2,color:"#b9a873",zone:{en:"Skills academy",ar:"أكاديمية المهارات"}},
 {id:"wasl",station:"contact",en:"Wasl",ar:"وصل",x:9.5,z:-37.6,color:"#9b8064",zone:{en:"Contact tower",ar:"برج التواصل"}},
] as const;
export type Host = typeof hosts[number];
export function nearbyHost(x:number,z:number,walking:boolean){
 return walking ? hosts.find(h=>Math.hypot(h.x-x,h.z-z)<=4.2) : undefined;
}

/** Story characters are entirely fictional, never statements by real people.
 * These stable authored records also avoid rebuilding 10 objects on every
 * scene HUD snapshot. Each character's own question points to real work or a
 * clearly labeled local practice, not to invented clients or achievements. */
type Bilingual={en:string;ar:string};
type ResidentQuestion={label:Bilingual;answer:Bilingual;action:Bilingual;destination:"work"|"recruiter"|"skills"|"services"|"journey"|"process"|"menupilot"|"khotwa"|"rukza"};
export type ResidentHost={id:"resident";residentKey:string;station:CityId;en:string;ar:string;x:number;z:number;color:string;zone:Bilingual;role:Bilingual;greeting:Bilingual;question:ResidentQuestion};
export type ConversationHost=Host|ResidentHost;
const text=(en:string,ar:string):Bilingual=>({en,ar});
function local(id:string,name:Bilingual,station:CityId,zone:Bilingual,role:Bilingual,color:string,greeting:Bilingual,question:ResidentQuestion):ResidentHost{
 return {id:"resident",residentKey:id,...name,station,zone,role,color,greeting,question,x:0,z:0};
}
const question=(label:Bilingual,answer:Bilingual,action:Bilingual,destination:ResidentQuestion["destination"]):ResidentQuestion=>({label,answer,action,destination});
const residents:Readonly<Record<string,ResidentHost>>=Object.freeze({
 "central-west":local("central-west",text("Basil","باسل"),"experience",text("Central plaza","الساحة المركزية"),text("Plaza visitor","زائر الساحة"),"#b9ae89",
 text("I like to start in the plaza, where the city explains Ahmed's journey.","أحب البدء من الساحة؛ هنا تتعرّف على رحلة أحمد."),
 question(text("Where should I start?","من أين أبدأ؟"),text("Explore the portfolio's journey, then pick a project that interests you. You can follow the story or keep exploring freely.","تعرّف على المسيرة، ثم اختر المشروع الذي يهمك. يمكنك متابعة القصة أو الاستكشاف بحرية."),text("View the journey","اعرض المسيرة"),"journey")),
 "central-east":local("central-east",text("Sami","سامي"),"experience",text("Central plaza","الساحة المركزية"),text("City explorer","مستكشف المدينة"),"#a9aa8d",
 text("I explore the stations by walking. You need not complete every mission to read the portfolio.","أستكشف المحطات سيرًا. لست مضطرًا لإنهاء جميع المهام لقراءة الأعمال."),
 question(text("Only have two minutes?","لديك دقيقتان فقط؟"),text("Recruiter Mode brings the case studies, skills, CV and contact information together without loading a city.","وضع التوظيف يجمع دراسات الحالة والمهارات والسيرة الذاتية والتواصل دون تحميل المدينة."),text("Open Recruiter Mode","افتح وضع التوظيف"),"recruiter")),
 "market-west":local("market-west",text("Murad","مراد"),"menupilot",text("Coastal market","سوق الساحل"),text("Fictional café attendant","عامل مقهى في القصة"),"#c9a471",
 text("At this fictional café, we can follow an order from the menu to the team.","في مقهى المدينة الخيالي، يمكننا تتبع الطلب من القائمة إلى الطاقم."),
 question(text("How is an order tracked?","كيف نتابع الطلب؟"),text("Try the MenuPilot local exercise: select an item and observe the order state. It is a simulation, not a live restaurant order.","جرّب تمرين MenuPilot المحلي: اختر صنفًا وتابع حالة الطلب. هذه محاكاة، وليست طلبًا حقيقيًا لمطعم."),text("Read the MenuPilot case study","اقرأ دراسة حالة MenuPilot"),"menupilot")),
 "market-east":local("market-east",text("Zayd","زيد"),"menupilot",text("Coastal market","سوق الساحل"),text("Fictional menu visitor","زائر القائمة في القصة"),"#c3b08b",
 text("A digital menu should make it easy to find what you want. Let's explore that idea.","القائمة الرقمية يجب أن تسهّل العثور على ما تريد. لنتعرّف على هذه الفكرة."),
 question(text("What makes a menu clear?","ما الذي يجعل القائمة واضحة؟"),text("Categories, readable choices, visible prices and clear order feedback reduce confusion. See the actual MenuPilot case study for its design decisions.","التصنيفات والخيارات المقروءة والأسعار الواضحة وحالة الطلب تقلل الالتباس. راجع دراسة حالة MenuPilot لقرارات التصميم."),text("Explore MenuPilot","استكشف MenuPilot"),"menupilot")),
 harbour:local("harbour",text("Nader","نادر"),"archive",text("Harbour","الميناء"),text("Harbour storyteller","حكّاء الميناء"),"#b8a47a",
 text("From this fictional harbour, I point visitors towards the projects that tell Ahmed's story.","من هذا الميناء الخيالي، أدلّ الزوار على المشاريع التي تحكي رحلة أحمد."),
 question(text("Where are the projects?","أين أجد المشاريع؟"),text("The project archive connects the actual case studies, local demonstrations and available links. You can read them without earning game rewards.","معرض المشاريع يربط دراسات الحالة الحقيقية والتجارب المحلية والروابط المتاحة. يمكنك الاطلاع عليها دون جمع نقاط اللعبة."),text("Open the project archive","افتح معرض المشاريع"),"work")),
 "library-west":local("library-west",text("Yazan","يزن"),"rukza",text("Rukza library","مكتبة رُكزة"),text("Library reader","قارئ المكتبة"),"#a2b5ae",
 text("This library is a quiet place to explore ways of returning to focus.","هذه المكتبة مكان هادئ لاستكشاف طرق العودة إلى التركيز."),
 question(text("How can I regain focus?","كيف أستعيد تركيزي؟"),text("Rukza's local exercise asks you to name one goal and choose how to return after an interruption. It is practice, not a productivity measurement.","يطلب تمرين رُكزة المحلي تحديد هدف واحد واختيار طريقة العودة إليه بعد المقاطعة. هذا تدريب وليس قياسًا للإنتاجية."),text("Read Rukza's case study","اقرأ دراسة حالة رُكزة"),"rukza")),
 "studio-west":local("studio-west",text("Rami","رامي"),"process",text("Design studio","استوديو التصميم"),text("Studio visitor","زائر الاستوديو"),"#ad9fb8",
 text("I look at the layouts before the code. Arabic and English need equally clear interfaces.","أنظر إلى التخطيطات قبل الكود؛ العربية والإنجليزية تحتاجان إلى واجهات واضحة بنفس القدر."),
 question(text("How do layouts adapt?","كيف يتكيف التخطيط؟"),text("Try the studio exercise, where you choose hierarchy and responsive layout for a fictional interface. Test reading order as well as appearance.","جرّب تمرين الاستوديو عبر اختيار التسلسل البصري والتخطيط المتجاوب لواجهة خيالية. اختبر ترتيب القراءة أيضًا، لا الشكل فقط."),text("See the design process","اعرض منهج التصميم"),"process")),
 "academy-east":local("academy-east",text("Omar","عمر"),"skills",text("Developer academy","أكاديمية المهارات"),text("Code learner","متعلّم البرمجة"),"#a7b0bf",
 text("I am exploring how a frontend request reaches a database and comes back to the interface.","أستكشف كيف يصل طلب الواجهة إلى قاعدة البيانات ويعود إلى الشاشة."),
 question(text("How does PERN connect?","كيف تتصل تقنيات PERN؟"),text("Explore PostgreSQL, Express.js, React and Node.js in the skills academy. The examples demonstrate the request-response flow using fictional data.","استكشف PostgreSQL وExpress.js وReact وNode.js في أكاديمية المهارات. تعرض الأمثلة دورة الطلب والاستجابة ببيانات وهمية."),text("See the skill tree","اعرض شجرة المهارات"),"skills")),
 "archive-east":local("archive-east",text("Karim","كريم"),"archive",text("Project archive","معرض المشاريع"),text("Archive visitor","زائر المعرض"),"#b7aa8e",
 text("I read the case studies to learn what each project solves and what has been tested.","أقرأ دراسات الحالة لأفهم ما تعالجه المشاريع وما تم اختباره."),
 question(text("How are claims supported?","كيف تُدعَم المعلومات؟"),text("The case studies distinguish work in progress, demonstrated workflows and known limits. Khotwa's educational demo uses fictional data and requires human review.","تميّز دراسات الحالة بين قيد التطوير وسير العمل المعروض والحدود المعروفة. تستخدم تجربة خطوة التعليمية بيانات وهمية وتتطلب مراجعة بشرية."),text("View the Khotwa case study","اعرض دراسة حالة خطوة"),"khotwa")),
 "workshop-east":local("workshop-east",text("Fadi","فادي"),"services",text("Creative workshop","ورشة الخدمات"),text("Workshop visitor","زائر الورشة"),"#af9a78",
 text("This workshop is for turning an idea into a clear project brief.","هذه الورشة لتحويل الفكرة إلى وصف مشروع واضح."),
 question(text("How do I define a brief?","كيف أحدد نطاق العمل؟"),text("Start with the audience, goal, content and necessary actions. Then choose a landing page or dashboard scope that fits the real problem.","ابدأ بالجمهور والهدف والمحتوى والإجراءات الضرورية. ثم اختر نطاق صفحة هبوط أو لوحة تحكم يعالج المشكلة الفعلية."),text("View Ahmed’s services","اعرض خدمات أحمد"),"services"))
});
export function residentConversation(id:string|undefined|null):ResidentHost|undefined{
 return id&&Object.prototype.hasOwnProperty.call(residents,id)?residents[id]:undefined;
}
