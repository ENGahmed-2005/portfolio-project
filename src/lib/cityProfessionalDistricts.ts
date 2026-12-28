import type {CityId} from "./city";
export type DirectLabId="menupilot"|"khotwa"|"rukza"|"haa"|"auraspace";
export type ProfessionalZone={
 id:string; ar:string;en:string;description:{ar:string;en:string};stations:readonly CityId[];
 /** Conceptual professional grouping, not a newly built physical landmark. */
 related?:readonly CityId[];action?:"education"|"evidence"|"skills";
};
export const professionalZones:readonly ProfessionalZone[]=[
 {id:"plaza",ar:"الساحة المركزية",en:"Central plaza",description:{ar:"بداية الرحلة والتعريف بأحمد",en:"Ahmed's introduction and journey"},stations:["experience"]},
 {id:"projects",ar:"سوق المشاريع",en:"Project market",description:{ar:"أربع تجارب ومُعرض أدلة المشاريع",en:"Four hands-on projects and the archive"},stations:["khotwa","menupilot","rukza","archive"]},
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
 {id:"auraspace",en:"AuraSpace",ar:"AuraSpace",hint:{en:"Fictional destination discovery",ar:"استكشف وجهات افتراضية باستخدام الفلاتر"}},
];
const emptyZone:readonly CityId[]=[];
export function zoneStations(id:string|null):readonly CityId[]{
 const z=professionalZones.find(z=>z.id===id);return z?(z.stations.length?z.stations:z.related??emptyZone):emptyZone;
}

/** Local bilingual directory matching. No remote search, route or progress. */
const searchTerms:Record<string,string>={
 experience:"about أحمد تعريف",
 menupilot:"منيو بايلوت restaurant qr قائمة",
 khotwa:"step خطوة تعليم تقييم تربية خاصة",
 rukza:"تركيز focus study",
 archive:"portfolio case study أعمال أدلة",
 process:"design ui ux تصميم",
 skills:"pern postgresql express react next.js javascript node.js typescript api برمجة تقنيات",
 services:"frontend landing dashboard واجهات مواقع",
 contact:"cv resume السيرة الذاتية",
 education:"certificate university training شهادة جامعة تدريب",
 achievements:"evidence شهادات إنجازات",
 experiments:"pern api coding مختبر",
 haa:"super haa الهاء الخارقة",
 auraspace:"aura space أورا سبيس أوراسبيس استكشاف وجهات مفضلة travel destinations filters favorites",
};
const cleanSearch=(s:string)=>s.normalize("NFD").replace(/[\p{M}ـ]/gu,"").replace(/ى/g,"ي").toLowerCase().trim();
export function filterProfessionalContent(query:string,placeNames:readonly {id:CityId;ar:string;en:string}[]){
 const terms=cleanSearch(query).split(/\s+/).filter(Boolean);
 const match=(...fields:string[])=>{const s=cleanSearch(fields.join(" "));return terms.every(t=>s.includes(t))};
 const labelMatch=(id:CityId)=>{
  const p=placeNames.find(p=>p.id===id);
  return match(id,p?.ar??"",p?.en??"",searchTerms[id]??"");
 };
 const labs=directLabs.filter(x=>match(x.id,x.ar,x.en,x.hint.ar,x.hint.en,searchTerms[x.id]??""));
 const zones=professionalZones.flatMap(zone=>{
  const areaMatch=match(zone.id,zone.ar,zone.en,searchTerms[zone.id]??"");
  const stations=zone.stations.filter(id=>areaMatch||labelMatch(id));
  const haa=zone.id==="experiments"&&(match(zone.id,zone.ar,zone.en)||match("haa",searchTerms.haa??""));
  if(!areaMatch&&!stations.length&&!haa)return [];
  return [{zone,stations,action:areaMatch&&zone.action,haa}];
 });
 return {labs,zones,active:terms.length>0,count:labs.length+zones.reduce((n,x)=>n+x.stations.length+Number(Boolean(x.action))+Number(x.haa),0)};
}
