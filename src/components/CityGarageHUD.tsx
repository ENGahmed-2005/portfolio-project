"use client";

import { useId } from "react";
import "./cityGarageHUD.css";

type GarageOption = {
  id: string;
  en: string;
  ar: string;
  color: string;
  requirementEn: string;
  requirementAr: string;
  unlocked: boolean;
};
export type CityGarageHUDProps = {
  lang: "ar" | "en";
  current: string;
  level: number;
  courierCompleted: boolean;
  options: readonly GarageOption[];
  onChoose: (id: string) => void;
  onClose: () => void;
};

export default function CityGarageHUD({lang,current,level,courierCompleted,options,onChoose,onClose}:CityGarageHUDProps) {
  const ar = lang==="ar";
  const t=(en:string,a:string)=>ar?a:en;
  const id=useId();
  const activePaint=options.find(option=>option.id===current);
  return (
    <section className="city-garage-hud" dir={ar?"rtl":"ltr"} aria-labelledby={id}>
      <header className="cgh-header">
        <div><span className="cgh-kicker">{t("AMK GARAGE / FREE COSMETICS","مرآب AMK / تخصيص مجاني")}</span>
        <h3 id={id}>{t("Paint workshop","ورشة ألوان السيارة")}</h3></div>
        <button type="button" className="cgh-close" aria-label={t("Close paint workshop","أغلق ورشة الألوان")} onClick={onClose}>×</button>
      </header>
      <div className="cgh-status">
        <span>{t("Level","المستوى")} <bdi>{level}</bdi>{courierCompleted?" · "+t("Passport earned","الجواز مكتسب"):""}</span>
        {activePaint&&<strong aria-live="polite">{t("Selected:","المحدد:")} {ar?activePaint.ar:activePaint.en}</strong>}
      </div>
      <ul className="cgh-options" aria-label={t("Car paint choices","خيارات ألوان السيارة")}>
        {options.map(option=>{
          const selected=option.id===current;
          const name=ar?option.ar:option.en;
          const requirement=ar?option.requirementAr:option.requirementEn;
          return <li key={option.id}><button type="button" className="cgh-paint"
            data-garage-paint={option.id} data-selected={selected?"yes":"no"}
            aria-pressed={selected} disabled={!option.unlocked}
            aria-label={[name,selected?t("selected","محدد"):"",!option.unlocked?t("Locked:","مقفل:")+" "+requirement:""].filter(Boolean).join(", ")}
            onClick={()=>onChoose(option.id)}>
              <span className="cgh-swatch" aria-hidden="true" style={{backgroundColor:option.color}}>{selected&&<span className="cgh-check">✓</span>}</span>
              <span className="cgh-name">{name}</span>
              {!option.unlocked&&<small className="cgh-requirement"><span aria-hidden="true">🔒 </span>{requirement}</small>}
              {option.unlocked&&!selected&&<small>{t("Available","متاح")}</small>}
            </button></li>;
        })}
      </ul>
      <small className="cgh-note">{t("Visual only · reversible · no purchases","تخصيص مرئي فقط · قابل للتغيير · بلا مشتريات")}</small>
    </section>
  );
}
