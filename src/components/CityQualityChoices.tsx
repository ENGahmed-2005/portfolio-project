"use client";

import { useId } from "react";
import "./cityQualityChoices.css";

type Tier = "lite" | "balanced" | "hd";
export type CityQualityChoicesProps = {
  lang: "ar" | "en";
  hydrated: boolean;
  mode: "ready" | "map";
  slow: boolean;
  onChoose: (tier: Tier) => void;
  onMap: () => void;
};

export default function CityQualityChoices({lang, hydrated, mode, slow, onChoose, onMap}: CityQualityChoicesProps) {
  const ar = lang === "ar";
  const t = (en: string, arabic: string) => ar ? arabic : en;
  const labelId = useId();
  const recommended: Tier = slow ? "lite" : "balanced";
  const cards = [
    { id:"lite" as const, name:t("Lightweight 3D","ثلاثي الأبعاد خفيف"), description:t("Stylized local models; no detailed model downloads.","مجسّمات مبسّطة محلية؛ بلا تنزيل نماذج تفصيلية."), tag:t("LITE","خفيف"), icon:"◇" },
    { id:"balanced" as const, name:t("Balanced 3D","ثلاثي الأبعاد متوازن"), description:t("Animated character model (~0.54 MB file); detailed car when entering or inspecting (~1.2 MB), plus engine. No HD textures or shadows.","ملف نموذج الشخصية المتحركة (~0.54 م.ب)، والسيارة عند الركوب أو المعاينة (~1.2 م.ب)، إضافة للمحرك. بلا خامات HD أو ظلال."),tag:t("BALANCED","متوازن"),icon:"◎" },
    { id:"hd" as const, name:t("Full graphics HD","رسومات عالية HD"),description:t("Full detailed world assets, textures and shadows. Higher data and device demands.","عالم مفصّل بخامات وظلال عالية؛ يتطلب بيانات وقدرة جهاز أكبر."),tag:t("HD","HD"),icon:"✦" },
  ];
  return (
    <section className="city-quality-choices" dir={ar?"rtl":"ltr"} aria-labelledby={labelId} data-quality-mode={mode}>
      <div id={labelId} className="cqc-heading">{mode==="ready"
        ? slow?t("Slow connection · Lite recommended","اتصال بطيء · ننصح بالخفيف"):t("Choose your graphics quality","اختر جودة الرسومات")
        :t("Map mode is available","وضع الخريطة متاح")}</div>
      <div className="cqc-grid">
        {mode==="ready"&&cards.map(card=><button type="button" key={card.id} data-city-start={card.id}
          className="cqc-card" data-recommended={recommended===card.id?"yes":"no"} disabled={!hydrated} onClick={()=>onChoose(card.id)}>
          <span className="cqc-meta"><span aria-hidden="true">{card.icon}</span><span>{card.tag}</span>{recommended===card.id&&<small>{t("Recommended","موصى به")}</small>}</span>
          <strong>{card.name}</strong>
          <span className="cqc-detail">{card.description}</span>
        </button>)}
        <button type="button" className="cqc-card cqc-map" data-city-start="map" disabled={!hydrated} onClick={onMap}>
          <span className="cqc-meta"><span aria-hidden="true">⊞</span><span>{t("MAP","خريطة")}</span></span>
          <strong>{t("Play on map","العب من الخريطة")}</strong>
          <span className="cqc-detail">{t("Story and projects without loading the 3D engine.","القصة والمشاريع دون تحميل محرك ثلاثي الأبعاد.")}</span>
        </button>
      </div>
      {!hydrated&&<span className="cqc-loading" role="status">{t("Preparing controls…","جارٍ تجهيز عناصر التحكم…")}</span>}
    </section>
  );
}
