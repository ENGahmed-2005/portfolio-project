/**
 * A fictional exhibit assessment grounded in the existing case study evidence.
 * Opening an image is not proof of a real deployment, customer, or diagnosis.
 */
export const archiveProjects=["menupilot","khotwa","rukza"] as const;
export type ArchiveProject=(typeof archiveProjects)[number];
export type ArchiveState={seen:Record<ArchiveProject,number>;cleared:ArchiveProject[]};
type EvidenceText={options:readonly [string,string,string];explain:string};
export const archiveEvidence:Record<ArchiveProject,{correct:number;en:EvidenceText;ar:EvidenceText}>={
 menupilot:{correct:1,en:{options:["The screenshots verify real restaurant sales.","The project documents both a guest menu and a staff dashboard.","The product is serving a known number of paying restaurants."],explain:"The two case-study images show the guest and staff interfaces. They do not verify a live order, sales volume, or restaurant adoption."},ar:{options:["تثبت الصور مبيعات مطعم فعلية.","يوثّق المشروع قائمة للضيف ولوحة للموظفين.","يخدم المنتج عددًا معلومًا من المطاعم المشتركة."],explain:"تعرض الصورتان واجهتي الضيف والموظف، ولا تثبتان طلبًا مباشرًا أو حجم مبيعات أو اعتماد مطاعم."}},
 khotwa:{correct:2,en:{options:["The application diagnoses learning difficulties automatically.","The screens prove clinical effectiveness.","The prototype documents an Arabic educational workflow and sign-in."],explain:"The welcome and sign-in screens are prototype evidence. Khotwa is not a diagnostic tool; support plans require specialist review."},ar:{options:["يشخّص التطبيق صعوبات التعلّم تلقائيًا.","تثبت الشاشات الفعالية السريرية.","يوثّق النموذج مسارًا تعليميًا عربيًا وشاشة دخول."],explain:"شاشتا الترحيب والدخول دليل على النموذج. خطوة ليس أداة تشخيص، وخطط الدعم تحتاج مراجعة مختص."}},
 rukza:{correct:0,en:{options:["A study workspace and a browser popup design are shown.","The screenshots prove students study more hours.","A production extension is confirmed installed for every visitor."],explain:"The study workspace and popup design are shown. These images do not establish real study outcomes or installation."},ar:{options:["تظهر مساحة دراسة وتصميم لنافذة المتصفح المصغّرة.","تثبت الصور أن الطلاب يدرسون ساعات أكثر.","تؤكد الصور تثبيت إضافة إنتاجية لكل زائر."],explain:"تظهر مساحة الدراسة وتصميم النافذة المصغرة، ولا تثبتان نتائج دراسة حقيقية أو تثبيت الإضافة."}}
};
export function initialArchive():ArchiveState{return{seen:{menupilot:0,khotwa:0,rukza:0},cleared:[]}}
export function viewArchiveEvidence(s:ArchiveState,id:ArchiveProject,index:number):ArchiveState{
 if(!archiveProjects.includes(id)||(index!==0&&index!==1))return s;
 const seen=s.seen[id]|(1<<index);return seen===s.seen[id]?s:{...s,seen:{...s.seen,[id]:seen}};
}
export function evaluateArchive(s:ArchiveState,id:ArchiveProject,choice:number):{state:ArchiveState;result:"unseen"|"wrong"|"correct"|"invalid"}{
 if(!archiveProjects.includes(id)||!Number.isInteger(choice)||choice<0||choice>2)return{state:s,result:"invalid"};
 if(s.seen[id]!==3)return{state:s,result:"unseen"};
 if(choice!==archiveEvidence[id].correct)return{state:s,result:"wrong"};
 return{state:s.cleared.includes(id)?s:{...s,cleared:[...s.cleared,id]},result:"correct"};
}
export const archiveComplete=(s:ArchiveState)=>archiveProjects.every(id=>s.cleared.includes(id));
