"use client";
import {useEffect,useMemo,useRef,useState} from "react";
import {auraCategories,auraMoods,defaultAuraFilters,filterAuraPlaces,toggleAuraFavorite,auraGoal,type AuraCategory,type AuraMood,type AuraFilters,type AuraPlace} from "@/lib/cityAuraLab";
import type {Language} from "@/lib/portfolio";
import "./cityAuraLab.css";

const categoryText={all:{en:"All destinations",ar:"كل الوجهات"},nature:{en:"Nature",ar:"طبيعة"},culture:{en:"Culture",ar:"ثقافة"},cafe:{en:"Cafés",ar:"مقاهٍ"}} as const;
const moodText={all:{en:"Any mood",ar:"كل الأجواء"},calm:{en:"Calm",ar:"هادئة"},curious:{en:"Curious",ar:"استكشاف"},social:{en:"Social",ar:"اجتماعية"}} as const;
function AuraArt({place}:{place:AuraPlace}){
 const nature=place.category==="nature",culture=place.category==="culture";
 return <svg viewBox="0 0 240 118" role="presentation" aria-hidden="true" className="aura-art" style={{background:place.accent}}>
  <rect x="6" y="6" width="228" height="106" rx="2" fill="none" stroke="#f5e8ca" opacity=".6"/>
  <circle cx="183" cy="34" r="18" fill="#efcb85"/>
  {nature?<><path d="M0 86 58 35 106 82 158 50 240 79V118H0Z" fill="#d7d2ab"/><path d="M0 101 63 66 126 95 201 70 240 99V118H0Z" fill="#344f43"/><path d="M0 106Q93 78 240 108" fill="none" stroke="#e4be7c" strokeWidth="4"/><path d="M48 85V56M48 58Q25 34 25 57Q34 71 48 69M48 58Q73 32 72 57Q63 71 48 70" stroke="#28443b" strokeWidth="4" fill="#91a98b"/></>:culture?<><path d="M43 101V45L70 26H169L197 45V101Z" fill="#d8caa1"/><path d="M56 101V55H184V101Z" fill="#53665d"/><path d="M77 101V61M101 101V61M139 101V61M163 101V61" stroke="#e7d8ae" strokeWidth="9"/><path d="M37 101H203" stroke="#e7d8ae" strokeWidth="6"/></>:<><path d="M32 102V42H208V102Z" fill="#d6c7a6"/><path d="M50 102V66Q50 42 71 42T92 66V102M105 102V66Q105 42 126 42T147 66V102M160 102V66Q160 42 181 42T202 66V102" fill="#3c676a"/><path d="M62 88H83M117 88H138M172 88H193" stroke="#f3d295" strokeWidth="4"/><path d="M28 104H212" stroke="#efdfb6" strokeWidth="5"/></>}
 </svg>;
}
export default function CityAuraLab({lang}:{lang:Language}){
 const ar=lang==="ar",t=(en:string,arabic:string)=>ar?arabic:en;
 const [filters,setFilters]=useState<AuraFilters>({...defaultAuraFilters}),[saved,setSaved]=useState<string[]>([]),[selected,setSelected]=useState<string|null>(null);
 const places=useMemo(()=>filterAuraPlaces(filters,saved),[filters,saved]),goal=auraGoal(saved);
 const active=places.find(p=>p.id===selected);
 const root=useRef<HTMLElement>(null),detailTitle=useRef<HTMLHeadingElement>(null);
 const activeId=active?.id;
 useEffect(()=>{if(activeId&&detailTitle.current){detailTitle.current.scrollIntoView({block:"nearest",behavior:"instant"});detailTitle.current.focus({preventScroll:true})}},[activeId]);
 const closeDetails=()=>{const id=selected;setSelected(null);if(id)requestAnimationFrame(()=>root.current?.querySelector<HTMLButtonElement>('[data-aura-detail="'+id+'"]')?.focus())};

 const change=<K extends keyof AuraFilters>(key:K,value:AuraFilters[K])=>setFilters(f=>({...f,[key]:value}));
 const toggle=(id:string)=>setSaved(old=>toggleAuraFavorite(old,id));
 return <section ref={root} className="aura-lab" data-aura-lab dir={ar?"rtl":"ltr"} aria-label={t("AuraSpace discovery simulation","محاكاة استكشاف AuraSpace")}>
  <header className="aura-editorial"><span className="aura-wordmark">AURA<span>SPACE</span></span><div><small>{t("DISCOVERY / LOCAL PRACTICE","استكشاف / تمرين محلي")}</small><h3>{t("Find a place for your mood.","اكتشف مكانًا يناسب مزاجك.")}</h3><p>{t("Inspired by Ahmed’s AuraSpace training project. All six destinations are fictional, not travel recommendations.","مستوحاة من مشروع أحمد AuraSpace التدريبي. جميع الوجهات الست وهمية، وليست توصيات سفر.")}</p></div></header>
  <div className="aura-task" role="status" aria-live="polite" data-aura-goal={goal?"yes":"no"}><span aria-hidden="true">{goal?"✓":"◎"}</span><div><strong>{goal?t("A fitting choice saved","حفظت وجهة مناسبة"):t("Optional discovery challenge","تحدي استكشاف اختياري")}</strong><p>{t("Find and save a calm nature destination taking 45 minutes or less. No XP or booking.","اعثر على وجهة طبيعية هادئة لا تتجاوز 45 دقيقة واحفظها. لا نقاط أو حجوزات.")}</p></div></div>
  <div className="aura-filters" role="group" aria-label={t("Destination filters","فلاتر الوجهات")}>
   <label>{t("Search","بحث")}<input data-aura-search type="search" value={filters.query} maxLength={80} onChange={e=>change("query",e.target.value)} placeholder={t("e.g. Olive","مثل: الزيتون")}/></label>
   <label>{t("Category","التصنيف")}<select data-aura-category value={filters.category} onChange={e=>change("category",e.target.value as AuraCategory|"all")}>{["all",...auraCategories].map(k=><option key={k} value={k}>{categoryText[k as keyof typeof categoryText][lang]}</option>)}</select></label>
   <label>{t("Mood","الأجواء")}<select data-aura-mood value={filters.mood} onChange={e=>change("mood",e.target.value as AuraMood|"all")}>{["all",...auraMoods].map(k=><option key={k} value={k}>{moodText[k as keyof typeof moodText][lang]}</option>)}</select></label>
   <label>{t("Sort","الترتيب")}<select data-aura-sort value={filters.sort} onChange={e=>change("sort",e.target.value as AuraFilters["sort"])}><option value="featured">{t("Featured","المميزة")}</option><option value="duration">{t("Shortest first","الأقصر أولًا")}</option></select></label>
   <div className="aura-filter-actions"><label><input type="checkbox" data-aura-short checked={filters.short} onChange={e=>change("short",e.target.checked)}/>{t("45 min or less","45 دقيقة أو أقل")}</label><button data-aura-saved-only type="button" aria-pressed={filters.savedOnly} onClick={()=>change("savedOnly",!filters.savedOnly)}>{t("Saved","المفضلة")} · <bdi>{saved.length}</bdi></button><button data-aura-clear type="button" onClick={()=>setFilters({...defaultAuraFilters})}>{t("Clear filters","مسح الفلاتر")}</button></div>
  </div>
  <p className="aura-result" data-aura-results={places.length} role="status">{t("Destinations found: ","الوجهات المطابقة: ")}<bdi>{places.length}</bdi></p>
  {places.length?<div className="aura-cards">{places.map(p=><div className="aura-card" data-aura-place={p.id} key={p.id}><AuraArt place={p}/><div><small>{categoryText[p.category][lang]} · {moodText[p.mood][lang]}</small><h4>{p.title[lang]}</h4><p><bdi>{p.minutes}</bdi> {t("min","دقيقة")}</p><div className="aura-card-actions"><button type="button" data-aura-detail={p.id} aria-pressed={selected===p.id} onClick={()=>setSelected(old=>old===p.id?null:p.id)}>{t("Details","التفاصيل")}</button><button type="button" data-aura-favorite={p.id} aria-label={saved.includes(p.id)?t("Remove "+p.title.en+" from favorites","إزالة "+p.title.ar+" من المفضلة"):t("Save "+p.title.en,"حفظ "+p.title.ar)} aria-pressed={saved.includes(p.id)} onClick={()=>toggle(p.id)}><span aria-hidden="true">{saved.includes(p.id)?"♥":"♡"}</span></button></div></div></div>)}</div>:<div className="aura-empty"><strong>{t("No matching destinations","لا توجد وجهات مطابقة")}</strong><p>{t("Try another mood or clear the filters.","جرّب أجواء مختلفة أو امسح الفلاتر.")}</p><button type="button" onClick={()=>setFilters({...defaultAuraFilters})}>{t("Show all destinations","اعرض كل الوجهات")}</button></div>}
  {active&&<section className="aura-detail" data-aura-selected={active.id} aria-label={t("Selected destination","الوجهة المحددة")}><AuraArt place={active}/><div><small>{t("Fictional destination","وجهة وهمية")}</small><h4 ref={detailTitle} tabIndex={-1}>{active.title[lang]}</h4><p>{active.description[lang]}</p><p>{t("Estimated sample duration: ","المدة الافتراضية: ")}<bdi>{active.minutes}</bdi> {t("min","دقيقة")}</p><div className="aura-detail-actions"><button type="button" data-aura-detail-favorite aria-pressed={saved.includes(active.id)} onClick={()=>toggle(active.id)}>{saved.includes(active.id)?t("Remove from favorites","إزالة من المفضلة"):t("Save destination","احفظ الوجهة")}</button><button type="button" data-aura-detail-close onClick={closeDetails}>{t("Close details","أغلق التفاصيل")}</button></div></div></section>}
  <p className="aura-foot">{t("Filters and favorites are local to this demo session. Nothing is saved to an account, and your city progress is unchanged.","الفلاتر والمفضلة لهذه التجربة المحلية فقط. لا تُحفظ في حساب ولا يتغيّر تقدّمك في المدينة.")}</p>
 </section>;
}
