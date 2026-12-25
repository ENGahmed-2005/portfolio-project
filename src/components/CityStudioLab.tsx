"use client";
import {useEffect,useId,useRef,useState} from "react";
import type {Language} from "@/lib/portfolio";
import {createInitialStudioLab,simulateStudio,studioChecks,deriveStudioLayout,viewports,directions,
  type LabAction,type Fix,type Checks,type Feedback} from "@/lib/studioLab";
import "./cityStudioLab.css";
type Props={lang:Language;rewardEligible:boolean;alreadyCompleted:boolean;onComplete:()=>void};
const fixes:Record<Fix,[string,string,string,string]>={
  logicalSpacing:["Logical spacing","المسافات المنطقية","margin-inline-start, not margin-left","استخدم بداية السطر بدل الهامش الأيسر"],
  responsiveGrid:["Responsive grid","شبكة متجاوبة","1 / 2 / 3 columns for the selected widths","عمود / عمودان / ثلاثة حسب العرض"],
  visibleLabel:["Visible form label","تسمية الحقل المرئية","Keep the field purpose visible","أظهر الغرض من الحقل دائمًا"],
  focusCue:["Keyboard focus cue","مؤشر تركيز لوحة المفاتيح","Distinct outline for the simulated focus state","إطار واضح لحالة التركيز التجريبية"],
};
const checksText:Record<keyof Checks,[string,string]>={
  columns:["Layout fits the selected width","التخطيط يناسب العرض المحدد"],
  spacing:["Spacing follows reading direction","المسافة تتبع اتجاه القراءة"],
  label:["Visible field label","تسمية واضحة للحقل"],
  focus:["Visible focus cue","مؤشر التركيز مرئي"],
};
const feedbackText:Record<Feedback,[string,string]>={
  invalid_action:["Unknown edit.","تعديل غير معروف."],
  invalid_viewport:["Choose a supported viewport.","اختر عرضًا مدعومًا."],
  invalid_direction:["Choose LTR or RTL.","اختر اتجاهًا مدعومًا."],
  check_failed:["Some checks failed. Adjust the controls and test again.","لم تنجح بعض الفحوصات. عدّل الخيارات ثم اختبر مجددًا."],
  check_passed:["This viewport and direction passed the demo checks.","نجحت فحوصات العرض والاتجاه الحاليين."],
  complete:["All six preview configurations passed the demo checks.","نجحت فحوصات الإعدادات التجريبية الستة."],
};
export default function CityStudioLab({lang,rewardEligible,alreadyCompleted,onComplete}:Props){
  const ar=lang==="ar",t=(en:string,a:string)=>ar?a:en,id=useId();
  const [lab,setLab]=useState(createInitialStudioLab);
  const [previewWidth,setPreviewWidth]=useState(300);
  const previewHost=useRef<HTMLDivElement>(null),reward=useRef(false);
  const layout=deriveStudioLayout(lab),checks=studioChecks(lab);
  const scale=Math.min(1,previewWidth/lab.viewport);
  const previewRTL=lab.direction==="rtl";
  const pt=(en:string,a:string)=>previewRTL?a:en;
  const passed=viewports.flatMap(v=>directions.map(d=>lab.tests[`${v}-${d}`])).filter(c=>c&&Object.values(c).every(Boolean)).length;
  const tested=lab.tests[`${lab.viewport}-${lab.direction}`];
  useEffect(()=>{
    if(!previewHost.current)return;
    const node=previewHost.current;
    const observer=new ResizeObserver(entries=>setPreviewWidth(Math.max(1,entries[0]?.contentRect.width||node.clientWidth)));
    observer.observe(node);return()=>observer.disconnect();
  },[]);
  useEffect(()=>{if(lab.completed&&rewardEligible&&!alreadyCompleted&&!reward.current){reward.current=true;onComplete()}},[lab.completed,rewardEligible,alreadyCompleted,onComplete]);
  const act=(action:LabAction)=>setLab(s=>simulateStudio(s,action));
  const previewHeight=layout.columns===1?580:layout.columns===2?470:370;
  return <section className="studio-lab" aria-labelledby={id+"-title"} dir={ar?"rtl":"ltr"} data-lab-complete={lab.completed?"yes":"no"}>
    <header className="sl-header"><span>{t("AMK / DESIGN STUDIO","AMK / استوديو التصميم")}</span><h2 id={id+"-title"}>{t("Debug the interface","أصلح الواجهة")}</h2><p>{t("Repair a fictional project dashboard. Inspect the actual layout at three widths in both reading directions and run local checks.","أصلح لوحة مشاريع افتراضية. افحص التخطيط المعروض بثلاثة عروض واتجاهي قراءة ثم شغّل الفحوصات المحلية.")}</p></header>
    <div className="sl-controls"><fieldset><legend>{t("Preview width","عرض المعاينة")}</legend>{viewports.map(v=><button key={v} type="button" aria-pressed={lab.viewport===v} onClick={()=>act({type:"viewport",viewport:v})}>{v}px</button>)}</fieldset><fieldset><legend>{t("Preview direction","اتجاه المعاينة")}</legend>{directions.map(d=><button key={d} type="button" aria-pressed={lab.direction===d} onClick={()=>act({type:"direction",direction:d})}>{d.toUpperCase()}</button>)}</fieldset></div>
    <div className="sl-preview-header"><span>{t("Rendered component · scaled to fit","مكوّن معروض · مصغّر ليناسب المساحة")}</span><b>{layout.columns} {t("columns","أعمدة")}</b></div>
    <div ref={previewHost} className="sl-preview-host" style={{height:Math.ceil(previewHeight*scale)}} aria-label={t("Fictional component preview","معاينة المكوّن الافتراضي")}>
      <div className="sl-preview" dir={lab.direction} style={{width:lab.viewport,height:previewHeight,transform:`scale(${scale})`,transformOrigin:"top left",left:Math.max(0,(previewWidth-lab.viewport*scale)/2),right:"auto",padding:layout.padding}} data-viewport={lab.viewport} data-grid={layout.columns}>
        <div className="sl-sample-head"><small>AMK / {pt("Workspace","مساحة العمل")}</small><h3 style={{marginInlineStart:lab.fixes.logicalSpacing?24:undefined,marginLeft:lab.fixes.logicalSpacing?undefined:24}}>{pt("Projects","المشاريع")}</h3></div>
        <div className="sl-sample-grid" style={{gridTemplateColumns:`repeat(${layout.columns}, minmax(0, 1fr))`,gap:layout.gap}}>
          {[["Design","التصميم","03"],["Develop","التطوير","07"],["Review","المراجعة","02"]].map(([en,a,n])=><div key={en}><small>{pt(en,a)}</small><strong>{n}</strong><span>{pt("Demo tasks","مهام تجريبية")}</span></div>)}
        </div>
        <div className="sl-sample-form" aria-label={pt("Example form","نموذج تجريبي")}>
          {/* actual HTML input always has an accessible name. The exercise toggles the visible cue only. */}
          <label htmlFor={id+"-input"} className={lab.fixes.visibleLabel?"":"sl-hidden-label"}>{pt("Project name","اسم المشروع")}</label>
          <input id={id+"-input"} value={pt("Sample project","مشروع تجريبي")} readOnly className={lab.fixes.focusCue?"sl-focus-example":""}/>
          <small>{pt("Preview only, not submitted","معاينة فقط، لا تُرسل")}</small>
        </div>
      </div>
    </div>
    <div className="sl-workspace"><div className="sl-panel"><h3>{t("Apply fixes","طبّق الإصلاحات")}</h3>{(Object.keys(fixes) as Fix[]).map(key=><label className="sl-fix" key={key}><input type="checkbox" checked={lab.fixes[key]} onChange={e=>act({type:"fix",fix:key,value:e.target.checked})}/><span><strong>{t(fixes[key][0],fixes[key][1])}</strong><small>{t(fixes[key][2],fixes[key][3])}</small></span></label>)}</div>
      <div className="sl-panel"><h3>{t("Local checks","الفحوصات المحلية")}</h3><ul className="sl-checks">{(Object.keys(checks) as (keyof Checks)[]).map(key=><li key={key}><span className={checks[key]?"sl-ok":"sl-bad"}>{checks[key]?"✓":"!"}</span>{t(...checksText[key])}</li>)}</ul><button className="sl-primary" type="button" onClick={()=>act({type:"test"})}>{t("Test current preview","اختبر المعاينة الحالية")}</button><p>{tested?t("Latest result recorded for this preview.","سُجلت آخر نتيجة لهذه المعاينة."):t("Not tested since the latest change.","لم تُختبر منذ آخر تعديل.")}</p></div></div>
    <div className="sl-matrix"><strong>{passed}/6 {t("configurations passed","إعدادات اجتازت الفحص")}</strong><div className="sl-matrix-grid">{viewports.flatMap(v=>directions.map(d=>{const result=lab.tests[`${v}-${d}`],ok=result&&Object.values(result).every(Boolean);return <button key={v+d} type="button" onClick={()=>{act({type:"viewport",viewport:v});act({type:"direction",direction:d})}} aria-label={`${v}px ${d.toUpperCase()} — ${result?ok?t("Passed","نجح"):t("Failed","لم ينجح"):t("Not tested","لم يُختبر")}`} data-result={result?ok?"pass":"fail":"pending"}>{v} {d.toUpperCase()} <span aria-hidden> {result?ok?"✓":"!":"·"}</span></button>}))}</div></div>
    <footer className="sl-footer"><p role="status">{lab.feedback?t(...feedbackText[lab.feedback]):t("Edits invalidate previous tests. Checks verify this demo’s design rules, not external accessibility certification.","التعديلات تلغي الاختبارات السابقة. الفحوصات تتحقق من قواعد هذا المثال، وليست شهادة إتاحة خارجية.")}</p><button type="button" onClick={()=>act({type:"reset"})}>{t("Reset example","أعد المثال")}</button></footer>
  </section>
}
