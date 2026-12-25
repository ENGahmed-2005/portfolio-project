"use client";

import { useId } from "react";
import "./cityRouteHUD.css";

export type CityRouteHUDProps = {
  lang: "ar" | "en";
  name: string;
  status: "planning" | "active" | "arrived" | "no-route";
  mode: "walk" | "drive";
  remaining: number | null;
  /** Relative bearing, clockwise from straight ahead. Positive radians are right turns. */
  angle: number | null;
  /** Completion fraction (0–1). */
  fraction: number;
  parking: boolean;
  missionLabel?: string;
  arrivalAction?: string;
  arrivalHelper?: string;
  parkingHelper?: string;
  onCancel: () => void;
  onRetry: () => void;
  onInteract: () => void;
};

export default function CityRouteHUD({
  lang, name, status, mode, remaining, angle, fraction, parking, missionLabel, arrivalAction, arrivalHelper, parkingHelper,
  onCancel, onRetry, onInteract,
}: CityRouteHUDProps) {
  const ar = lang === "ar";
  const t = (en: string, arabic: string) => ar ? arabic : en;
  const id = useId();
  const validAngle = typeof angle === "number" && Number.isFinite(angle);
  const bearing = validAngle ? Math.atan2(Math.sin(angle), Math.cos(angle)) : 0;
  const validDistance = typeof remaining === "number" && Number.isFinite(remaining) && remaining >= 0;
  const distance = validDistance ? Math.round(remaining) : null;
  const progress = Number.isFinite(fraction) ? Math.max(0, Math.min(1, fraction)) : 0;
  const arrived = status === "arrived";
  const active = status === "active";
  const direction = !validAngle ? t("Follow the marked route", "اتبع المسار المحدد")
    : Math.abs(bearing) < Math.PI / 6 ? t("Ahead", "إلى الأمام")
      : Math.abs(bearing) >= Math.PI * 5 / 6 ? t("Turn around", "استدر للخلف")
        : bearing > 0 ? t("To your right", "إلى يمينك") : t("To your left", "إلى يسارك");
  const label = status === "planning" ? t("Finding a route", "جارٍ تحديد المسار")
    : status === "no-route" ? t("No available route", "لا يوجد مسار متاح")
      : arrived ? (parking ? t("Parked near destination", "وصلت قرب الوجهة") : t("Destination reached", "وصلت إلى الوجهة"))
        : t("Route active", "المسار نشط");
  const helper = status === "planning" ? t("Planning your next turn…", "نحدد الطريق التالي…")
    : status === "no-route" ? t("Try again from a different position or travel mode.", "حاول مجددًا من موقع أو طريقة تنقّل مختلفة.")
      : arrived ? (parking ? (parkingHelper??t("Exit the car before visiting the station.", "انزل من السيارة أولًا لزيارة المحطة.")) : (arrivalHelper??t("You can now visit the station.", "يمكنك الآن زيارة المحطة.")))
        : direction;
  return (
    <section className="city-route-hud" dir={ar ? "rtl" : "ltr"} data-route-status={status} aria-labelledby={id}>
      <div className="crh-main">
        <div className="crh-bearing" aria-hidden="true" data-active={active && validAngle}>
          {active && validAngle ? (
            <svg viewBox="0 0 28 28" width="26" height="26" style={{transform: `rotate(${bearing}rad)`}}>
              <path d="M14 3.5 24 23 14 18.5 4 23Z" fill="currentColor" stroke="currentColor" strokeLinejoin="round"/>
            </svg>
          ) : <span>{arrived ? "✓" : status === "no-route" ? "!" : "·"}</span>}
        </div>
        <div className="crh-copy">
          <div className="crh-eyebrow"><span aria-live="polite" aria-atomic="true">{label}</span>{missionLabel&&<span className="crh-courier-label">{missionLabel}</span>}<span>{mode === "walk" ? t("Walking", "مشياً") : t("Driving", "قيادة")}</span></div>
          <strong id={id} title={name}>{name}</strong>
          <div className="crh-detail">
            <span>{helper}</span>
            {active && distance !== null && <bdi className="crh-distance">{distance >= 1000 ? (distance / 1000).toFixed(1) : distance} {distance >= 1000 ? t("km", "كم") : t("m", "م")}</bdi>}
          </div>
        </div>
        <div className="crh-actions">
          {arrived && <button type="button" className="crh-primary" onClick={onInteract}>{parking ? t("Exit car", "انزل") : (arrivalAction??t("Visit", "زيارة"))}</button>}
          {status === "no-route" && <button type="button" className="crh-primary" onClick={onRetry}>{t("Retry", "أعد المحاولة")}</button>}
          <button type="button" className="crh-cancel" onClick={onCancel} aria-label={t("Cancel route", "إلغاء المسار")} title={t("Cancel route", "إلغاء المسار")}>×</button>
        </div>
      </div>
      {(active || arrived) && (
        <progress className="crh-progress" max={100} value={arrived ? 100 : Math.round(progress * 100)} aria-label={t("Route progress", "تقدم المسار")}/>
      )}
    </section>
  );
}
