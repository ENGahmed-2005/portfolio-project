"use client";

import { useState, type KeyboardEvent } from "react";
import { copy, pagePath, projects, isProjectSlug, type Language } from "@/lib/portfolio";
import { sections, type StopId } from "@/lib/sections";
import { TrailDrawing, waypointStyle, waypoints } from "./JourneyArt";
import Image from "next/image";

const chapterCopy = {
  en: {
    chapters: "Five chapters, one journey", mapLabel: "Interactive career map", active: "Current chapter", read: "Explore this chapter", project: "View case study", next: "Next", previous: "Previous", overview: "All work", start: "Gaza, Palestine", conceptual: "An illustrated career map, not a geographic map.", hints: "Select a numbered stop to see the story behind it. Use Previous / Next or your keyboard to move between chapters.", route: "A route through education, craft and product work.", 
    experience: { label: "01 · The foundation", title: "Learning by building.", description: "Computer Systems Engineering at Al-Azhar University, Gaza, and practical frontend training. My React, Next.js, ECMAScript and REST API coursework is nearing completion.", role: "Engineering student & frontend developer", details: ["Frontend training", "React / Next.js", "Continuous learning"] },
    process: { label: "02 · The craft", title: "Make the interface clear.", description: "A hands-on look at how I approach multilingual interfaces: layout, reading direction, accessibility and purposeful components. Try the same order card in Arabic and English.", role: "Design decisions & implementation", details: ["RTL / LTR", "Responsive UI", "Human review"] },
    menupilot: { label: "03 · Working as a team", title: "MenuPilot", description: "Restaurant staff dashboards and QR-based ordering flows. I led frontend work during the TAQAT program, collaborating on product and interface decisions.", role: "Frontend team lead · TAQAT", details: ["React", "REST APIs", "Team project in development"] },
    khotwa: { label: "04 · Building for people", title: "Khotwa", description: "An Arabic educational prototype shaped by special-education needs. I presented Khotwa to teachers and specialists, gathered feedback, and designed a workflow for assessment, planning and follow-up with specialist review.", role: "Product & interface development", details: ["Flutter / Dart", "Arabic RTL", "Prototype in development"] },
    rukza: { label: "05 · Curiosity & craft", title: "Rukza", description: "A bilingual study workspace and browser-extension concept. An exploration of focus, session controls and how a student returns to a task after distraction.", role: "Product & frontend development", details: ["React / TypeScript", "Chrome extension", "In development"] },
  },
  ar: {
    chapters: "خمس محطات، رحلة واحدة", mapLabel: "خريطة المسار المهني التفاعلية", active: "المحطة الحالية", read: "استكشف هذه المحطة", project: "عرض دراسة الحالة", next: "التالي", previous: "السابق", overview: "جميع الأعمال", start: "غزة، فلسطين", conceptual: "خريطة تصوّرية لمساري المهني، وليست خريطة جغرافية.", hints: "اختر محطة مرقّمة لتكتشف قصتها. استخدم السابق والتالي أو لوحة المفاتيح للتنقل.", route: "من التعلّم إلى بناء الواجهات والمنتجات.",
    experience: { label: "٠١ · البداية", title: "أتعلّم بالتطبيق.", description: "أدرس هندسة أنظمة الحاسوب في جامعة الأزهر بغزة، وأتابع التدريب العملي في تطوير الواجهات. اقتربت من إنهاء دورات React وNext.js وECMAScript وREST API.", role: "طالب هندسة ومطوّر واجهات", details: ["تدريب الواجهات", "React / Next.js", "التعلّم المستمر"] },
    process: { label: "٠٢ · طريقة العمل", title: "أجعل الواجهة أكثر وضوحًا.", description: "تجربة عملية توضّح كيف أفكر في الواجهات متعددة اللغات: ترتيب المحتوى واتجاه القراءة وإمكانية الوصول والمكونات. جرّب بطاقة الطلب بالعربية والإنجليزية.", role: "قرارات التصميم والتنفيذ", details: ["RTL / LTR", "التجاوب", "المراجعة البشرية"] },
    menupilot: { label: "٠٣ · العمل ضمن فريق", title: "MenuPilot", description: "لوحات تحكم لطاقم المطعم وتجربة طلب عبر QR. قدت تطوير الواجهات الأمامية خلال برنامج طاقات، وتعاونت مع الفريق في قرارات المنتج والواجهة.", role: "قائد فريق الواجهات الأمامية · طاقات", details: ["React", "REST APIs", "مشروع جماعي قيد التطوير"] },
    khotwa: { label: "٠٤ · التقنية لخدمة الناس", title: "خطوة", description: "نموذج أولي تعليمي عربي ينطلق من احتياجات التربية الخاصة. عرضت خطوة على معلمين ومختصين واستفدت من ملاحظاتهم، وطوّرت مسارًا للتقييم والتخطيط والمتابعة مع مراجعة المختصة.", role: "تطوير المنتج والواجهات", details: ["Flutter / Dart", "العربية و RTL", "نموذج قيد التطوير"] },
    rukza: { label: "٠٥ · الفضول والتجربة", title: "رُكزة", description: "مساحة دراسة ثنائية اللغة وفكرة إضافة للمتصفح. أستكشف من خلالها تنظيم جلسات التركيز ومساعدة الطالب على العودة إلى مهمته بعد التشتّت.", role: "تطوير المنتج والواجهات الأمامية", details: ["React / TypeScript", "إضافة Chrome", "قيد التطوير"] },
  },
};

function Arrow({ back = false }: { back?: boolean }) {
  return <svg className={"journey-arrow" + (back ? " arrow-back" : "")} width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 12h15m-6-6 6 6-6 6" /></svg>;
}

function ChapterVisual({ lang, id }: { lang: Language; id: StopId }) {
  if (isProjectSlug(id)) {
    const item = projects[id];
    return <div className={"chapter-image chapter-" + id}>
      <Image src={"/media/" + item.images[0]} alt={item[lang].alt[0]} width={item.size[0][0]} height={item.size[0][1]} sizes="(max-width: 850px) 90vw, 360px" quality={80} />
      {id === "khotwa" && <Image src={"/media/" + item.images[1]} alt={item[lang].alt[1]} width={item.size[1][0]} height={item.size[1][1]} sizes="175px" quality={80} />}
    </div>;
  }
  if (id === "experience") return <div className="chapter-image experience-visual"><Image src="/media/ahmed.webp" width={720} height={720} alt={copy[lang].name} sizes="165px" quality={80} /><div><span>{lang === "ar" ? "غزة · فلسطين" : "GAZA · PALESTINE"}</span><strong>AK</strong><small>{lang === "ar" ? "تعلّم. تطبيق. تطوير." : "Learn. Build. Refine."}</small></div></div>;
  return <div className="chapter-image lab-visual" aria-hidden="true"><div className="lab-lines" dir="ltr"><span>&lt;Interface</span><span>  lang="ar"</span><span>  dir="rtl"</span><span>/&gt;</span></div><div className="lab-sample" dir="rtl"><small>طلب #01</small><b>واجهة عربية</b><span>RTL <i /></span></div></div>;
}

export function JourneyMap({ lang }: { lang: Language }) {
  const t = chapterCopy[lang];
  const [selected, setSelected] = useState(0);
  const point = waypoints[selected];
  const data = t[point.id];
  const name = (id: StopId) => isProjectSlug(id) ? projects[id][lang].name : sections[id][lang].name;
  const select = (index: number) => setSelected(Math.max(0, Math.min(waypoints.length-1, index)));
  function mapKeys(e: KeyboardEvent<HTMLButtonElement>, index: number) {
    const delta = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!delta && e.key !== "Home" && e.key !== "End") return;
    e.preventDefault();
    const next = e.key === "Home" ? 0 : e.key === "End" ? waypoints.length-1 : Math.max(0, Math.min(waypoints.length-1, index + delta));
    select(next);
    const board = e.currentTarget.closest(".journey-board");
    board?.querySelector<HTMLButtonElement>('[data-waypoint="' + next + '"]')?.focus({preventScroll: true});
  }
  return <section className="journey-experience" aria-label={t.chapters}>
    <div className="journey-layout">
      <div className="journey-map-sheet">
        <div className="journey-map-top"><span><i aria-hidden="true"/>{t.start}</span><bdi>AK / 2026</bdi></div>
        <div className="journey-board" dir="ltr" role="group" aria-label={t.mapLabel}>
          <TrailDrawing idPrefix="atlas" active={selected} />
          <span className="map-start" aria-hidden="true" style={waypointStyle(78,416)}><span>AK</span><small>{lang === "ar" ? "البداية" : "START"}</small></span>
          {waypoints.map((stop,index) => <button type="button" key={stop.id} className="map-waypoint" data-waypoint={index} aria-pressed={selected===index} aria-label={name(stop.id)} onClick={() => select(index)} onKeyDown={e => mapKeys(e,index)} style={waypointStyle(stop.x,stop.y)}>
            <span className="waypoint-dot" style={{"--station-color":stop.color} as React.CSSProperties}><span>{String(index+1).padStart(2,"0")}</span></span>
            <span className="waypoint-label" dir={lang === "ar" ? "rtl" : "ltr"}>{name(stop.id)}</span>
          </button>)}
          <span className="active-beacon" aria-hidden="true" style={waypointStyle(point.x,point.y)} />
        </div>
        <div className="journey-map-bottom"><div><strong>{t.route}</strong><p>{t.conceptual}</p></div><div className="journey-scale" aria-label={t.active}><bdi>{String(selected+1).padStart(2,"0")} / 05</bdi><span><i style={{width:(selected+1)*20+"%"}}/></span></div></div>
      </div>
      <aside className="chapter-inspector" aria-labelledby="chapter-heading">
        <ChapterVisual lang={lang} id={point.id} />
        <div className="chapter-content">
          <p className="overline chapter-kicker">{data.label}</p><h2 id="chapter-heading">{data.title}</h2>
          <p className="chapter-description">{data.description}</p>
          <div className="chapter-role"><span>{copy[lang].roleLabel}</span><strong>{data.role}</strong></div>
          <ul className="chapter-tags">{data.details.map(detail=><li key={detail}><bdi>{detail}</bdi></li>)}</ul>
          <a className="chapter-cta" href={pagePath(lang,point.id)}>{isProjectSlug(point.id) ? t.project : t.read}<Arrow /></a>
        </div>
      </aside>
    </div>
    <span className="sr" role="status">{t.active}: {name(point.id)}</span>
    <div className="journey-directory"><div className="journey-directory-top"><div><h2>{t.chapters}</h2><p>{t.hints}</p></div><div className="journey-stepper"><button type="button" disabled={!selected} onClick={()=>select(selected-1)} aria-label={t.previous}><Arrow back />{t.previous}</button><button type="button" disabled={selected===waypoints.length-1} onClick={()=>select(selected+1)} aria-label={t.next}>{t.next}<Arrow /></button></div></div>
      <ol aria-label={t.chapters}>{waypoints.map((stop,index)=><li key={stop.id}><button type="button" aria-pressed={selected===index} onClick={()=>select(index)}><bdi>{String(index+1).padStart(2,"0")}</bdi><strong>{name(stop.id)}</strong><span className="chapter-directory-label">{chapterCopy[lang][stop.id].label.split(" · ")[1]}</span></button><a href={pagePath(lang,stop.id)} aria-label={t.read + ": " + name(stop.id)}><Arrow /></a></li>)}</ol>
    </div>
    <div className="journey-home-link"><a href={pagePath(lang,"profile")+"#work"}>{t.overview}<Arrow /></a></div>
  </section>;
}
