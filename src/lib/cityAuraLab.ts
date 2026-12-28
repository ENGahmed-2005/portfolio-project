/** Original fictional destination cards for a local discovery exercise.
 * These are not real places, availability, recommendations or travel advice. */
export const auraCategories=["nature","culture","cafe"] as const;
export const auraMoods=["calm","curious","social"] as const;
export type AuraCategory=typeof auraCategories[number];
export type AuraMood=typeof auraMoods[number];
export type AuraPlace={id:string;category:AuraCategory;mood:AuraMood;minutes:number;title:{en:string;ar:string};description:{en:string;ar:string};accent:string};
export const auraPlaces:readonly AuraPlace[]=[
 {id:"olive",category:"nature",mood:"calm",minutes:35,title:{en:"Olive Terrace",ar:"شرفة الزيتون"},description:{en:"A quiet fictional garden with shaded benches and a short walking loop.",ar:"حديقة افتراضية هادئة بمقاعد مظللة ومسار مشي قصير."},accent:"#456c61"},
 {id:"dunes",category:"nature",mood:"curious",minutes:75,title:{en:"Dune Trail",ar:"ممر الكثبان"},description:{en:"An imagined outdoor route for discovering landscape details.",ar:"مسار خارجي متخيّل لاستكشاف تفاصيل الطبيعة."},accent:"#ae7c4f"},
 {id:"gallery",category:"culture",mood:"curious",minutes:50,title:{en:"Makers’ Gallery",ar:"معرض الحرف"},description:{en:"A fictional collection of small creative objects and design stories.",ar:"مجموعة افتراضية من الأعمال الإبداعية وقصص التصميم."},accent:"#817254"},
 {id:"reading",category:"culture",mood:"calm",minutes:30,title:{en:"Harbour Reading Room",ar:"قاعة قراءة الميناء"},description:{en:"An imagined reading space for a short quiet break.",ar:"مساحة قراءة متخيّلة لاستراحة قصيرة وهادئة."},accent:"#4d747c"},
 {id:"courtyard",category:"cafe",mood:"social",minutes:55,title:{en:"Blue Courtyard",ar:"الساحة الزرقاء"},description:{en:"A fictional café around a lively courtyard.",ar:"مقهى افتراضي تحيط به ساحة نابضة بالحياة."},accent:"#587d83"},
 {id:"promenade",category:"nature",mood:"calm",minutes:45,title:{en:"Sunset Promenade",ar:"ممشى الغروب"},description:{en:"A fictional waterfront walk and a place to pause.",ar:"ممشى مائي افتراضي ومساحة للاستراحة."},accent:"#927c53"},
];
export type AuraFilters={query:string;category:AuraCategory|"all";mood:AuraMood|"all";short:boolean;savedOnly:boolean;sort:"featured"|"duration"};
export const defaultAuraFilters:AuraFilters={query:"",category:"all",mood:"all",short:false,savedOnly:false,sort:"featured"};
const normal=(s:string)=>s.normalize("NFD").replace(/[\p{M}ـ]/gu,"").replace(/ى/g,"ي").toLowerCase().trim();
export function filterAuraPlaces(filters:AuraFilters,saved:readonly string[]){
 const words=normal(filters.query).split(/\s+/).filter(Boolean);
 const list=auraPlaces.filter(p=>words.every(q=>normal(Object.values(p.title).concat(Object.values(p.description)).join(" ")).includes(q))&&(filters.category==="all"||p.category===filters.category)&&(filters.mood==="all"||p.mood===filters.mood)&&(!filters.short||p.minutes<=45)&&(!filters.savedOnly||saved.includes(p.id)));
 return filters.sort==="duration"?[...list].sort((a,b)=>a.minutes-b.minutes||a.id.localeCompare(b.id)):list;
}
export function toggleAuraFavorite(saved:readonly string[],id:string){
 const clean=[...new Set(saved.filter(x=>auraPlaces.some(p=>p.id===x)))];
 if(!auraPlaces.some(p=>p.id===id))return clean;
 return clean.includes(id)?clean.filter(x=>x!==id):[...clean,id];
}
export function auraGoal(saved:readonly string[]){return auraPlaces.some(p=>p.category==="nature"&&p.mood==="calm"&&p.minutes<=45&&saved.includes(p.id))}
