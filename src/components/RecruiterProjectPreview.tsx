"use client";

import { useId, useState } from "react";
import type { Language } from "@/lib/portfolio";
import styles from "./Recruiter.module.css";

type Props = {
  lang: Language;
  project: string;
  image: string;
  width: number;
  height: number;
  alt: string;
  caption: string;
};

/** A screenshot is optional data: no image element or network request until the visitor asks. */
export default function RecruiterProjectPreview({lang, project, image, width, height, alt, caption}: Props) {
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);
  const id = useId();
  const ar = lang === "ar";
  const t = (en: string, arabic: string) => ar ? arabic : en;
  function toggle() {
    if (!open) setState("loading");
    setOpen(!open);
  }
  return <aside className={styles.preview} data-recruiter-preview={project}>
    <button className={styles.previewButton} type="button" aria-expanded={open} aria-controls={id} onClick={toggle}>
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m3 17 5-4 4 3 4-5 5 4"/></svg>
      {open ? t("Hide preview", "إخفاء المعاينة") : t("View project screenshot", "عرض صورة من المشروع")}
    </button>
    <figure id={id} hidden={!open} className={styles.previewFigure} data-preview-state={open ? state : "closed"}>
      {open && <>
        {state === "loading" && <p className={styles.previewNotice} role="status">{t("Loading screenshot…", "جارٍ تحميل الصورة…")}</p>}
        {state !== "error" && <img key={attempt} src={'/media/' + image} width={width} height={height} alt={alt} decoding="async" onLoad={() => setState("ready")} onError={() => setState("error")} className={styles.previewImage} data-preview-loaded={state === "ready" ? "yes" : "no"}/>}
        {state === "error" && <p className={styles.previewNotice} role="status">{t("Screenshot unavailable. You can still open the case study.", "تعذّر تحميل الصورة. يمكنك فتح دراسة الحالة.")} <button type="button" onClick={() => {setState("loading");setAttempt(n => n + 1);}}>{t("Retry", "أعد المحاولة")}</button></p>}
        <figcaption>{caption}</figcaption>
      </>}
    </figure>
  </aside>;
}
