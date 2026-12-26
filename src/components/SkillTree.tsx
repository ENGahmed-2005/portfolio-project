"use client";

import dynamic from "next/dynamic";
import { useRef, useState, useEffect } from "react";
import {CityLabBoundary} from "./CityLabBoundary";
import type {PernLabTab} from "./CityAuthLab";
import { createPortal } from "react-dom";
import { copy, pagePath, projects, projectSlugs, type Language } from "@/lib/portfolio";
import styles from "./SkillTree.module.css";

const loading = () => <p role="status">Loading… / جارٍ التحميل</p>;
const labs = {
  rest: dynamic(() => import("./CityOrderLab"), {loading}),
  rtl: dynamic(() => import("./CityStudioLab"), {loading}),
  react: dynamic(() => import("./CityRukzaLab"), {loading}),
};
type LabId = keyof typeof labs;
type ExampleId=LabId|PernLabTab;
const PernLab=dynamic(()=>import("./CityAuthLab"),{loading});
const isPern=(id:ExampleId):id is PernLabTab=>id==="auth"||id==="pern"||id==="stock"||id==="dashboard"||id==="debug";

export default function SkillTree({lang}: {lang: Language}) {
  const t = (en:string, ar:string) => lang === "ar" ? ar : en;
  const [active,setActive] = useState<ExampleId | null>(null);
  const [online,setOnline]=useState(true);useEffect(()=>{const sync=()=>setOnline(navigator.onLine);sync();window.addEventListener("online",sync);window.addEventListener("offline",sync);return()=>{window.removeEventListener("online",sync);window.removeEventListener("offline",sync)}},[]);
  const dialog = useRef<HTMLDialogElement>(null);
  const Lab = active&&!isPern(active) ? labs[active] : null;
  const examples:Record<ExampleId,[string,string]> = {
    rest: ["REST APIs", t("MenuPilot · Add a dish and follow the local HTTP request.", "MenuPilot · أضف صنفًا وتتبّع طلب HTTP المحلي.")],
    rtl: ["RTL", t("AMK Studio · Switch the layout direction and check the preview.", "استوديو AMK · بدّل اتجاه الواجهة وافحص المعاينة.")],
    react: ["React", t("Rukza · Start a focus session and watch its state change.", "رُكزة · ابدأ جلسة تركيز وراقب تغيّر حالتها.")],
    auth: [t("Authentication practice","تعلّم المصادقة"), t("Send a simulated request and inspect the response using fictional data.", "أرسل طلبًا تجريبيًا ببيانات خيالية وافحص الاستجابة.")],
    pern:[t("Products CRUD","عمليات المنتجات"),t("Practise local create, read, update and delete.","جرّب الإضافة والقراءة والتعديل والحذف محليًا.")],
    stock:[t("Stock concurrency","تزامن المخزون"),t("Inspect local update conflicts and version checks.","افحص تعارض التحديثات وفحص الإصدارات محليًا.")],
    dashboard:[t("Dashboard analytics","لوحة تحليلات"),t("Explore local filters, orders and summary cards.","استكشف الفلاتر والطلبات والمؤشرات المحلية.")],
    debug:[t("API debugging","تصحيح أخطاء API"),t("Inspect fictional HTTP errors and their appropriate handling.","افحص أخطاء HTTP الخيالية وكيفية التعامل معها.")],
  };
  function branch(id:LabId) {
    const [name,hint] = examples[id];
    return <li key={id}>
      <strong><bdi>{name}</bdi></strong>
      {projectSlugs.filter(slug=>projects[slug].tools.includes(name)).map(slug=>
        <a key={slug} href={pagePath(lang,slug)}>{projects[slug][lang].name}</a>)}
      <p>{hint}</p>
      <button data-example={id} onClick={()=>setActive(id)} aria-haspopup="dialog">
        {t("Try example","جرّب المثال")} · <bdi>{name}</bdi>
      </button>
    </li>;
  }
  return <aside className={styles.tree} id="skills" tabIndex={-1} aria-labelledby="skill-title">
    <h2 id="skill-title">{t("Skill tree","شجرة المهارات")}</h2>
    <p>{t("Open a project for evidence or try a local simulation. No XP required or awarded.","افتح المشروع للاطلاع على التطبيق الفعلي أو جرّب محاكاة محلية. التجربة لا تتطلب نقاطًا ولا تمنحها.")}</p>
    <h3>{t("PERN stack · follow the data","تقنيات PERN · تتبّع البيانات")}</h3>
    <p>{t("An illustrative request from React through Express on Node.js to PostgreSQL; the response returns in reverse. Open a local practice at any layer; these are local simulations using sample data, not a production backend.","رحلة طلب توضيحية من React عبر Express على Node.js إلى PostgreSQL، وتعود الاستجابة في الاتجاه المعاكس. افتح تدريبًا محليًا بأي طبقة؛ هي محاكاة محلية ببيانات افتراضية، وليست خادمًا منشورًا.")}</p>
    <ol className={styles.pipeline} aria-label={t("PERN data path","مسار بيانات PERN")}>
      {([{id:"ui",title:"React / Next.js",en:"Interface & state",ar:"الواجهة والحالة",examples:["dashboard"]},{id:"api",title:"Express.js / Node.js",en:"HTTP requests & authorization",ar:"طلبات HTTP والصلاحيات",examples:["auth","debug"]},{id:"data",title:"PostgreSQL",en:"Relational data & updates",ar:"البيانات العلائقية والتحديثات",examples:["pern","stock"]}] as {id:string;title:string;en:string;ar:string;examples:PernLabTab[]}[]).map((layer,i)=><li key={layer.id} data-pern-layer={layer.id}><small><bdi>0{i+1}</bdi> · {t(layer.en,layer.ar)}</small><strong><bdi>{layer.title}</bdi></strong><div className={styles.pipelineActions}>{layer.examples.map(example=><button type="button" key={example} data-example={example} aria-haspopup="dialog" onClick={()=>setActive(example)}>{examples[example][0]} ↗</button>)}</div></li>)}
    </ol><h3>{t("Used in projects","استخدمتها في المشاريع")}</h3>
    <ul>{branch("rest")}{branch("rtl")}{branch("react")}</ul>
    <h3>{t("Learning & practice","التعلّم والتدريب")}</h3>
    <ul><li><strong>{copy[lang].milestones[3][0]}</strong><p>{copy[lang].milestones[3][1]}</p></li></ul>
    {active && createPortal(
      <dialog className={styles.preview} aria-labelledby="example-title"
        ref={node=>{dialog.current=node;if(node&&!node.open)node.showModal()}}
        onClose={()=>setActive(null)}>
        <div className={styles.bar}>
          <strong id="example-title">{examples[active][0]}</strong>
          <button onClick={()=>dialog.current?.close()}>{t("Close","إغلاق")} ×</button>
        </div>
        <CityLabBoundary key={active} lang={lang} context="recruiter" online={online} onReload={()=>location.reload()}>{isPern(active)?<PernLab lang={lang} initialTab={active} rewardEligible={false} alreadyCompleted={false} onComplete={()=>{}}/>:Lab&&<Lab lang={lang} rewardEligible={false} alreadyCompleted={false} onComplete={()=>{}}/>}</CityLabBoundary>
      </dialog>, document.body)}
  </aside>;
}
