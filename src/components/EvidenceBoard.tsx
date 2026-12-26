"use client";
import {useEffect,useState} from "react";
import {copy,cvPath,pagePath,projectSlugs,projects,type Language} from "@/lib/portfolio";
import {evidenceKey,milestones,readCards,updateCards} from "@/lib/evidenceCards";
import styles from "./EvidenceBoard.module.css";

const ids = [...projectSlugs,...milestones];
const showcase = "https://taqat.academy/showcase/cmqqm72sv0001js04n8mkyqbz";
const read = ()=>readCards(localStorage.getItem(evidenceKey),ids);

export default function EvidenceBoard({lang,initialView="all"}:{lang:Language;initialView?:"all"|"education"|"mine"}){
  const [saved,setSaved]=useState<string[]>([]);
  const [view,setView]=useState<"all"|"education"|"mine">(initialView);const mine=view==="mine";
  const [temporary,setTemporary]=useState(false);
  const t=(en:string,ar:string)=>lang==="ar"?ar:en;
  useEffect(()=>{
    function sync(){
      try {setSaved(read())} catch {setTemporary(true)}
    }
    sync();
    const changed=(event:StorageEvent)=>{if(!event.key||event.key===evidenceKey)sync()};
    window.addEventListener("storage",changed);
    return ()=>window.removeEventListener("storage",changed);
  },[]);
  function change(id:string,add:boolean){
    let next=updateCards(saved,id,add,ids);
    if(!temporary)try{
      next=updateCards(read(),id,add,ids);
      localStorage.setItem(evidenceKey,JSON.stringify(next));
    }catch{setTemporary(true)}
    setSaved(next);
  }
  const cards=[
    ...projectSlugs.map(id=>{
      const project=projects[id][lang];
      return {id,name:project.name,description:project.role,kind:project.field,href:pagePath(lang,id)};
    }),
    ...milestones.map((id,index)=>{
      const [name,description]=copy[lang].milestones[index];
      return {id,name,description,kind:id==="advanced"?t("In progress","قيد الإكمال"):t("Education & training","الدراسة والتدريب"),href:cvPath};
    })
  ];
  return <aside className={styles.board} dir={lang==="ar"?"rtl":"ltr"} id="evidence" tabIndex={-1} aria-labelledby="board-heading">
    <h2 id="board-heading">{t("Ahmed’s achievement board","مجلس إنجازات أحمد")}</h2>
    <p>{t("Save cards on this device to revisit projects and training. Your collection is separate from game points and photos.","احفظ البطاقات على هذا الجهاز للرجوع إلى المشاريع والتدريب. مجموعتك مستقلة عن نقاط اللعبة والصور.")}</p>
    <div className={styles.controls}>
      <button aria-pressed={view==="all"} onClick={()=>setView("all")}>{t("All evidence","كل الأدلة")}</button>
      <button data-evidence-education aria-pressed={view==="education"} onClick={()=>setView("education")}>{t("Education & training","الدراسة والتدريب")}</button>
      <button data-collection aria-pressed={mine} onClick={()=>setView("mine")}>{t("My collection","مجموعتي")} <bdi aria-live="polite">{saved.length} / {ids.length}</bdi></button>
      <a href={cvPath} download>{copy[lang].cv}</a>
    </div>
    {temporary&&<p role="alert">{t("Storage unavailable. Changes last until you leave this board.","الحفظ غير متاح. تبقى التغييرات حتى مغادرة المجلس فقط.")}</p>}
    {mine&&!saved.length&&<p role="status">{t("Choose All evidence to save your first card.","اختر «كل الأدلة» لحفظ بطاقتك الأولى.")}</p>}
    <ul>{cards.filter(c=>mine?saved.includes(c.id):view==="education"?milestones.some(id=>id===c.id):true).map(({id,name,description,kind,href})=>{
      const has=saved.includes(id);
      const action=mine?t("Remove","إزالة"):has?t("Saved","محفوظة"):t("Save card","احفظ البطاقة");
      return <li key={id} data-card={id}>
        <small>{kind}</small>
        <strong>{name}</strong>
        <p>{description}</p>
        <footer>
          <a href={href} aria-label={name+" · "+(href===cvPath?copy[lang].cvDetail:t("Case study","دراسة الحالة"))}>{href===cvPath?copy[lang].cvDetail:t("Case study","دراسة الحالة")}</a>
          {id==="menupilot"&&<a href={showcase}>{t("TAQAT showcase","معرض طاقات")}</a>}
        </footer>
        <button aria-label={action+" · "+name} disabled={has&&!mine} onClick={()=>change(id,!mine)}>{action}</button>
      </li>;
    })}</ul>
  </aside>
}
