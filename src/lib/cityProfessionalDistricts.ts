import type {CityId} from "./city";
export type DirectLabId="menupilot"|"khotwa"|"rukza"|"haa";
export type ProfessionalZone={
 id:string; ar:string;en:string;description:{ar:string;en:string};stations:readonly CityId[];
 /** Conceptual professional grouping, not a newly built physical landmark. */
 related?:readonly CityId[];action?:"education"|"evidence"|"skills";
};
export const professionalZones:readonly ProfessionalZone[]=[
 {id:"plaza",ar:"الساحة المركزية",en:"Central plaza",description:{ar:"بداية الرحلة والتعريف بأحمد",en:"Ahmed's introduction and journey"},stations:["experience"]},
 {id:"projects",ar:"سوق المشاريع",en:"Project market",description:{ar:"ثلاث تجارب ومُعرض أدلة المشاريع",en:"Three hands-on projects and the archive"},stations:["khotwa","menupilot","rukza","archive"]},
 {id:"workshop",ar:"ورشة المطوّر",en:"Developer workshop",description:{ar:"التصميم والمهارات وخدمات الواجهات",en:"Design, skills and frontend services"},stations:["process","skills","services"]},
 {id:"education",ar:"مكتبة التعليم",en:"Education library",description:{ar:"الدراسة والتدريب؛ منفصلة عن مكتبة رُكزة",en:"Education and training; separate from Rukza"},stations:[],related:["experience","skills"],action:"education"},
 {id:"achievements",ar:"مجلس الإنجازات",en:"Achievement council",description:{ar:"أدلة حقيقية وبطاقات الزائر الاختيارية",en:"Real evidence and optional visitor cards"},stations:[],related:["archive","experience"],action:"evidence"},
 {id:"contact",ar:"منطقة التواصل",en:"Contact district",description:{ar:"الفصل القادم والسيرة الذاتية والتواصل",en:"The next chapter, CV and contact"},stations:["contact"]},
 {id:"experiments",ar:"مختبرات التجارب",en:"Experiment labs",description:{ar:"تجارب برمجية مصغّرة لا تتطلب مراحل أو نقاطًا",en:"Small code experiences without stage or XP prerequisites"},stations:[],related:["process","skills"],action:"skills"},
];
export const directLabs:readonly {id:DirectLabId;en:string;ar:string;hint:{en:string;ar:string}}[]=[
 {id:"menupilot",en:"MenuPilot",ar:"MenuPilot",hint:{en:"A fictional guest order",ar:"جرّب طلبًا وهميًا في مطعم"}},
 {id:"khotwa",en:"Khotwa",ar:"خطوة",hint:{en:"A fictional learning plan",ar:"جرّب أدلة وخطة تعليمية وهمية"}},
 {id:"rukza",en:"Rukza",ar:"رُكزة",hint:{en:"A short focus exercise",ar:"جرّب جلسة تركيز قصيرة"}},
];
const emptyZone:readonly CityId[]=[];
export function zoneStations(id:string|null):readonly CityId[]{
 const z=professionalZones.find(z=>z.id===id);return z?(z.stations.length?z.stations:z.related??emptyZone):emptyZone;
}
