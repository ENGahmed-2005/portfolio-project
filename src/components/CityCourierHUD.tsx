"use client";

import { useId } from "react";
import "./cityCourierHUD.css";

export type CityCourierHUDProps = {
  lang: "ar" | "en";
  active: boolean;
  completed: boolean;
  /** Number of earned stamps in the current run (zero-based leg). */
  leg: number;
  total: number;
  targetName: string;
  /** Actual travel measured in the current leg by the game. */
  travelled: number;
  required: number;
  message?: string;
  onStart: () => void;
  onCancel: () => void;
  /** Provide only when route guidance is closed or needs resuming. */
  onNext?: () => void;
};

export default function CityCourierHUD({
  lang, active, completed, leg, total, targetName, travelled, required,
  message, onStart, onCancel, onNext,
}: CityCourierHUDProps) {
  const ar = lang === "ar";
  const t = (en: string, arabic: string) => ar ? arabic : en;
  const id = useId();
  const stampTotal = Number.isFinite(total) && total > 0 ? Math.max(1, Math.min(12, Math.floor(total))) : 3;
  const stamped = Number.isFinite(leg) ? Math.max(0, Math.min(stampTotal, Math.floor(leg))) : 0;
  const progress = Number.isFinite(travelled) ? Math.max(0, travelled) : 0;
  const goal = Number.isFinite(required) ? Math.max(0, required) : 0;
  const enough = goal > 0 && progress >= goal;
  const showStamps = active ? stamped : completed ? stampTotal : 0;
  const heading = t("Courier passport", "جواز جولة المراسل");
  return (
    <section className="city-courier-hud" dir={ar ? "rtl" : "ltr"} aria-labelledby={id}
      data-courier-state={active ? "active" : completed ? "completed" : "idle"}>
      <div className="cch-title">
        <span className="cch-kicker">{t("AMK CITY / OPTIONAL CHALLENGE", "مدينة AMK / تحدٍ اختياري")}</span>
        <h3 id={id}>{heading}</h3>
        {completed && <span className="cch-badge"><span aria-hidden="true">✓</span> {t("Passport earned", "تم الحصول على الجواز")}</span>}
      </div>
      <ol className="cch-stamps" aria-label={t("Passport stamps earned", "الأختام المكتسبة")}>
        {Array.from({length:stampTotal},(_,index)=>{
          const done = index < showStamps;
          const current = active && index === showStamps;
          return <li className={done?"cch-stamped":current?"cch-current":""} key={index}
            aria-current={current?"step":undefined} aria-label={`${t("Stamp", "ختم")} ${index+1}: ${done?t("earned","مكتسب"):current?t("next","التالي"):t("pending","قيد الانتظار")}`}>
            <span aria-hidden="true">{index+1}</span>{done&&<b aria-hidden="true">✓</b>}
          </li>;
        })}
      </ol>
      <div className="cch-content">
        {active ? <>
          <div className="cch-target">
            <span>{t("Next station", "المحطة التالية")} · <bdi>{Math.min(stamped+1,stampTotal)}/{stampTotal}</bdi></span>
            <strong>{targetName || t("Follow the route", "اتبع المسار")}</strong>
          </div>
          <div className="cch-travel">
            <span>{t("Travel this leg", "المسافة في هذه المرحلة")}</span>
            <bdi>{Math.floor(progress)}{goal>0?` / ${Math.ceil(goal)}`:""} {t("m","م")}</bdi>
          </div>
          {goal>0&&<progress value={Math.min(progress,goal)} max={goal} aria-label={t("Travel toward the current stamp", "المسافة نحو الختم الحالي")}/>}
          <p>{enough?t("Distance ready. Arrive on foot to stamp.","اكتملت المسافة. صِل مشياً لتحصل على الختم."):t("Follow the route and stamp on arrival on foot. Quick travel cancels this run.","اتبع المسار واحصل على الختم عند الوصول مشياً. التنقل السريع يلغي الجولة.")}</p>
        </> : <p>{completed
          ? t("All stamps earned. Replay for practice; the badge and XP are awarded once locally.", "جميع الأختام مكتسبة. أعد الجولة للتدرب؛ تُمنح الشارة والنقاط مرة واحدة محلياً.")
          : t(`Visit ${stampTotal} city stations and collect a stamp at each actual arrival on foot. No quick jumps.`, `زُر ${stampTotal} محطات في المدينة واحصل على ختم عند كل وصول فعلي مشياً. بدون تنقّل سريع.`)}</p>}
        {message && <p className="cch-message" role="status">{message}</p>}
      </div>
      <div className="cch-actions">
        {active ? <>{onNext && <button className="cch-primary" type="button" onClick={onNext}>{t("Resume route","استأنف المسار")}</button>}
          <button type="button" onClick={onCancel}>{t("Cancel challenge","ألغِ التحدي")}</button></>
          : <button className="cch-primary" type="button" onClick={onStart}>{completed?t("Replay practice","أعد الجولة"):t("Start passport","ابدأ الجولة")}</button>}
      </div>
    </section>
  );
}
