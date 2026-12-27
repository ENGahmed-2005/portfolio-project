import EvidenceBoard from "./EvidenceBoard";
import SkillTree from "./SkillTree";
import RecruiterProjectPreview from "./RecruiterProjectPreview";
import { copy, cvPath, email, linkedWork, otherLanguage, pagePath, projects, projectSlugs, type Language } from "@/lib/portfolio";
import styles from "./Recruiter.module.css";

export default function Recruiter({lang}: {lang: Language}) {
  const c = copy[lang];
  const other = otherLanguage(lang);
  const t = (en:string, ar:string) => lang === "ar" ? ar : en;
  return <main className={styles.sheet}>
    <nav>
      <strong>AMK</strong>
      <a href={pagePath(lang)}>{t("Adventure Mode","وضع المغامرة")}</a>
      <a href={pagePath(lang,"profile")}>{t("Full portfolio","الملف الكامل")}</a>
      <a lang={other} href={pagePath(other)+"recruiter/"}>{t("العربية","English")}</a>
    </nav>
    <header>
      <small>{t("Recruiter Mode · 2 min","وضع التوظيف · دقيقتان")} / {c.place}</small>
      <h1>{c.name}</h1>
      <p>{c.role} · {c.available}</p>
      <div>
        <a href={cvPath} download>{c.cv} · {c.cvDetail}</a>
        <a dir="ltr" href={"mailto:"+email}>{email}</a>
        <a href="#evidence">{t("Achievement board","مجلس الإنجازات")}</a>
        <a href="#skills">{t("Skill tree · Try examples","شجرة المهارات · جرّب الأمثلة")}</a>
      </div>
    </header>
    <h2>{t("Selected work & skills","مشاريع مختارة ومهاراتي فيها")}</h2>
    <p className={styles.workNote}>{t("Project screenshots are optional. Open one to see the interface without loading images on entry.","صور المشاريع اختيارية. افتح صورة لمشاهدة الواجهة دون تحميل الصور عند الدخول.")}</p>
    <section>
      {projectSlugs.map((slug,i)=>{
        const project = projects[slug];
        const item = project[lang];
        return <article key={slug}>
          <small>0{i+1} / {item.field}</small>
          <h3>{item.name}</h3>
          <strong>{item.role}</strong>
          <p>{item.summary}</p>
          <div>{project.tools.map(tool=><bdi key={tool}>{tool}</bdi>)}</div>
          <RecruiterProjectPreview lang={lang} project={slug} image={project.images[0]} width={project.size[0][0]} height={project.size[0][1]} alt={item.alt[0]} caption={item.caption[0]}/>
          <a href={pagePath(lang,slug)}>{t("Case study","دراسة حالة")} · <bdi>{item.name}</bdi></a>
        </article>
      })}
    </section>
    <aside className={styles.demoArchive} aria-labelledby="earlier-demos">
      <h2 id="earlier-demos">{t("Earlier standalone web demos","تجارب ويب مستقلة سابقة")}</h2>
      <p>{t("Small published examples, separate from the in-development projects above.","أمثلة صغيرة منشورة، منفصلة عن المشاريع قيد التطوير أعلاه.")}</p>
      <ul>{linkedWork.slice(0,2).map(work=><li key={work.url}><strong>{work.name}</strong><p>{work[lang]}</p><a href={work.url}>{t("Open web demo","افتح تجربة الويب")}</a><a href={"code" in work?work.code:work.url}>{t("Source code","الكود المصدري")}</a></li>)}</ul>
    </aside>
    <SkillTree lang={lang}/>
    <EvidenceBoard lang={lang}/>
  </main>;
}
