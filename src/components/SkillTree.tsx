"use client";

import dynamic from "next/dynamic";
import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { copy, pagePath, projects, projectSlugs, type Language } from "@/lib/portfolio";
import styles from "./SkillTree.module.css";

const loading = () => <p role="status">Loading… / جارٍ التحميل</p>;
const labs = {
  rest: dynamic(() => import("./CityOrderLab"), {loading}),
  rtl: dynamic(() => import("./CityStudioLab"), {loading}),
  react: dynamic(() => import("./CityRukzaLab"), {loading}),
  auth: dynamic(() => import("./CityAuthLab"), {loading}),
};
type LabId = keyof typeof labs;

export default function SkillTree({lang}: {lang: Language}) {
  const t = (en:string, ar:string) => lang === "ar" ? ar : en;
  const [active,setActive] = useState<LabId | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const Lab = active && labs[active];
  const examples = {
    rest: ["REST APIs", t("MenuPilot · Add a dish and follow the local HTTP request.", "MenuPilot · أضف صنفًا وتتبّع طلب HTTP المحلي.")],
    rtl: ["RTL", t("AMK Studio · Switch the layout direction and check the preview.", "استوديو AMK · بدّل اتجاه الواجهة وافحص المعاينة.")],
    react: ["React", t("Rukza · Start a focus session and watch its state change.", "رُكزة · ابدأ جلسة تركيز وراقب تغيّر حالتها.")],
    auth: [t("Authentication practice","تعلّم المصادقة"), t("Send a simulated request and inspect the response using fictional data.", "أرسل طلبًا تجريبيًا ببيانات خيالية وافحص الاستجابة.")],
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
    <h3>{t("PERN stack","تقنيات PERN")}</h3><ul><li><strong>PostgreSQL · Express.js · React · Node.js</strong><p>{t("Relational data, REST endpoints, responsive interfaces and the server-side JavaScript runtime. Next.js complements the stack for web product interfaces.","قواعد بيانات علائقية، ونقاط REST، وواجهات متجاوبة، وبيئة JavaScript على الخادم. ويكمل Next.js المجموعة لبناء واجهات المنتجات.")}</p></li></ul><h3>{t("Used in projects","استخدمتها في المشاريع")}</h3>
    <ul>{branch("rest")}{branch("rtl")}{branch("react")}</ul>
    <h3>{t("Learning & practice","التعلّم والتدريب")}</h3>
    <ul>{branch("auth")}<li><strong>{copy[lang].milestones[3][0]}</strong><p>{copy[lang].milestones[3][1]}</p></li></ul>
    {active && Lab && createPortal(
      <dialog className={styles.preview} aria-labelledby="example-title"
        ref={node=>{dialog.current=node;if(node&&!node.open)node.showModal()}}
        onClose={()=>setActive(null)}>
        <div className={styles.bar}>
          <strong id="example-title">{examples[active][0]}</strong>
          <button onClick={()=>dialog.current?.close()}>{t("Close","إغلاق")} ×</button>
        </div>
        <Lab lang={lang} rewardEligible={false} alreadyCompleted={false} onComplete={()=>{}}/>
      </dialog>, document.body)}
  </aside>;
}
