"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { Language } from "@/lib/portfolio";
import { createInitialRukzaLab, simulateRukza, events, sessionDuration, workSteps,
  type LabAction, type LabState, type EventId, type Reflection, type FeedbackCode, type RecoveryTask, type Decision,
} from "@/lib/rukzaLab";
import "./cityRukzaLab.css";

type Props = { lang: Language; rewardEligible: boolean; alreadyCompleted: boolean; onComplete: () => void };
const eventText: Record<EventId, [string, string, string, string]> = {
  message: ["A message notification", "إشعار رسالة", "A simulated friend sends a non-urgent message.", "وصلك إشعار وهمي برسالة غير عاجلة."],
  "unrelated-tab": ["An unrelated tab", "تبويب خارج المهمة", "A simulated video recommendation appears during study.", "ظهر اقتراح فيديو وهمي أثناء الدراسة."],
  fatigue: ["Feeling tired", "شعور بالتعب", "Imagine noticing your attention drifting. A pause may help.", "تخيّل أنك لاحظت تشتّت انتباهك؛ قد تفيدك استراحة."],
  curiosity: ["A new idea", "فكرة جديدة", "A possible side project comes to mind while working.", "خطرت لك فكرة مشروع جانبي خلال المهمة."],
};
const choiceText: Record<Decision, [string, string, string, string]> = {
  dismiss: ["Return to task", "تابع المهمة", "Set this aside for now.", "ضعها جانبًا الآن."],
  break: ["Intentional break", "استراحة مقصودة", "Pause the timer until you choose to return.", "أوقف المؤقت حتى تختار الرجوع."],
  recovery: ["Recovery micro-task", "مهمة استعادة قصيرة", "Choose one small, manageable next action.", "اختر إجراءً صغيرًا يسهل البدء به."],
};
const stepText: Record<(typeof workSteps)[number]["id"], [string, string]> = {
  outline: ["Draft an outline", "اكتب مخططًا أوليًا"],
  example: ["Sketch one API example", "جهّز مثالًا واحدًا للواجهة البرمجية"],
  review: ["Note the next step", "دوّن الخطوة التالية"],
};
const recoveryText: Record<RecoveryTask, [string, string]> = {
  "one-line": ["Read one line of my outline", "اقرأ سطرًا من المخطط"],
  "one-example": ["Write one example request", "اكتب مثالًا واحدًا للطلب"],
  "next-step": ["Name the next small action", "حدّد الإجراء الصغير التالي"],
};
const reflectionText: Record<Reflection, [string, string]> = {
  continue: ["Continue later", "أكمل لاحقًا"],
  rest: ["Stop and rest", "أتوقف وأرتاح"],
  "smaller-goal": ["Choose a smaller goal next time", "أختار هدفًا أصغر في المرة المقبلة"],
};
const feedbackText: Record<FeedbackCode, [string,string]> = {
  invalid_phase: ["Complete the current step first.", "أكمل الخطوة الحالية أولًا."],
  invalid_time: ["The simulated timeline is unchanged.", "لم يتغيّر الزمن التجريبي."],
  invalid_event: ["Resolve the current event first.", "تعامل مع الحدث الحالي أولًا."],
  invalid_decision: ["Choose one of the available responses.", "اختر إحدى الاستجابات المتاحة."],
  invalid_step: ["Choose a listed task step.", "اختر خطوة من المهمة المعروضة."],
  step_unavailable: ["This simulated step is available later.", "تتاح هذه الخطوة التجريبية لاحقًا."],
  step_recorded: ["Example step marked done.", "سُجلت خطوة المثال كمكتملة."],
  invalid_recovery: ["Choose a listed recovery exercise.", "اختر تمرين استعادة من القائمة."],
  recovery_needed: ["Choose a small next action before returning.", "اختر إجراءً صغيرًا تاليًا قبل العودة."],
  reflection_needed: ["Choose how you want to continue.", "اختر كيف ترغب في المتابعة."],
  finished: ["Demo completed; no judgment about your real productivity.", "اكتملت المحاكاة دون إصدار حكم على إنتاجيتك الفعلية."],
};

export default function CityRukzaLab({lang,rewardEligible,alreadyCompleted,onComplete}: Props) {
  const ar=lang==="ar"; const t=(en:string, a:string)=>ar?a:en; const id=useId();
  const [lab,setLab]=useState<LabState>(createInitialRukzaLab);
  const [reflection,setReflection]=useState<Reflection|null>(null);
  const issued=useRef(false);
  const heading=useRef<HTMLHeadingElement>(null);
  const lastPhase=useRef(lab.phase);
  useEffect(()=>{
    if(lab.phase!=="running") return;
    const timer=window.setInterval(()=>setLab(s=>simulateRukza(s,{type:"tick",seconds:1})),1000);
    return ()=>window.clearInterval(timer);
  },[lab.phase]);
  useEffect(()=>{
    if(lastPhase.current!==lab.phase){ lastPhase.current=lab.phase; heading.current?.focus({preventScroll:true}); }
  },[lab.phase]);
  useEffect(()=>{
    if(lab.completed&&rewardEligible&&!alreadyCompleted&&!issued.current){issued.current=true;onComplete();}
  },[lab.completed,rewardEligible,alreadyCompleted,onComplete]);
  // Pause on hidden tabs. A hidden or closed tab is never treated as real work.
  useEffect(()=>{
    const pauseHidden=()=>{if(document.hidden)setLab(s=>s.phase==="running"?simulateRukza(s,{type:"pause"}):s)};
    document.addEventListener("visibilitychange",pauseHidden);
    return ()=>document.removeEventListener("visibilitychange",pauseHidden);
  },[]);
  function act(action:LabAction){setLab(s=>simulateRukza(s,action));}
  function reset(){setReflection(null);act({type:"reset"});}
  const current=lab.activeEvent&&eventText[lab.activeEvent];
  const canWork=["running","paused","reflection"].includes(lab.phase);
  const elapsed=lab.elapsed;
  return <section className="rukza-lab" aria-labelledby={id+"-heading"} data-lab-phase={lab.phase} data-lab-complete={lab.completed?"yes":"no"} dir={ar?"rtl":"ltr"}>
    <header className="rl-heading"><span className="rl-kicker">{t("RUKZA / FOCUS LAB","رُكزة / مختبر التركيز")}</span>
    <h2 id={id+"-heading"}>{t("Find your way back to the task","عُد إلى مهمتك بطريقتك")}</h2>
    <p>{t("Try a voluntary 24-second accelerated focus scenario for drafting a practice API note. All events and work are simulated. No real tracking or tab blocking.","جرّب جلسة تركيز طوعية مُسرّعة من ٢٤ ثانية لإعداد ملاحظة تدريبية عن API. جميع الأحداث والعمل محاكاة؛ لا تتبع حقيقي ولا حظر للتبويبات.")}</p></header>
    <div className="rl-timeline"><div><strong>{elapsed}/{sessionDuration} {t("simulated seconds","ثانية تجريبية")}</strong><span>{lab.decisions.length}/{events.length} {t("events addressed","أحداث تم التعامل معها")}</span></div><progress value={elapsed} max={sessionDuration} aria-label={t("Simulated session time","زمن الجلسة التجريبي")}/></div>
    <div className="rl-layout">
    <div className="rl-panel">
      {lab.phase==="idle"&&<><h3 tabIndex={-1} ref={heading}>{t("Start when you’re ready","ابدأ عندما تكون مستعدًا")}</h3><p>{t("The timer stops at each event. Choose what suits the moment, without a right or wrong response.","يتوقف المؤقت عند كل حدث. اختر ما يناسب اللحظة دون إجابة صحيحة أو خاطئة.")}</p><button className="rl-primary" onClick={()=>act({type:"start"})}>{t("Start focus session","ابدأ جلسة التركيز")}</button></>}
      {(lab.phase==="running"||lab.phase==="paused")&&<><h3 ref={heading} tabIndex={-1}>{lab.phase==="running"?t("Focus in progress","التركيز جارٍ"):t("Session paused","الجلسة متوقفة مؤقتًا")}</h3><p>{t("Mark an available example step only if you want to count it as done. You can pause at any time.","سجّل خطوة المثال المتاحة كمكتملة فقط إذا رغبت بذلك. بإمكانك التوقف في أي وقت.")}</p><button className="rl-primary" onClick={()=>act({type:lab.phase==="running"?"pause":"resume"})}>{lab.phase==="running"?t("Pause session","أوقف الجلسة مؤقتًا"):t("Resume session","استأنف الجلسة")}</button></>}
      {lab.phase==="decision"&&current&&<><span className="rl-kicker">{t("SIMULATED EVENT","حدث تجريبي")}</span><h3 ref={heading} tabIndex={-1}>{t(current[0],current[1])}</h3><p>{t(current[2],current[3])} {t("What would help right now?","ما الذي يساعدك الآن؟")}</p><div className="rl-choices">{(Object.keys(choiceText) as Decision[]).map(choice=><button key={choice} onClick={()=>act({type:"choose",event:lab.activeEvent!,decision:choice})}><strong>{t(choiceText[choice][0],choiceText[choice][1])}</strong><small>{t(choiceText[choice][2],choiceText[choice][3])}</small></button>)}</div></>}
      {lab.phase==="break"&&<><h3 ref={heading} tabIndex={-1}>{t("Take your time","خذ وقتك")}</h3><p>{t("The timeline is paused. Imagine taking a short break, without losing progress. Return when ready.","توقف الزمن التجريبي. تخيل أخذ استراحة قصيرة دون فقدان تقدمك، ثم عد حين تستعد.")}</p><button className="rl-primary" onClick={()=>act({type:"return"})}>{t("I’m ready to return","أنا مستعد للعودة")}</button></>}
      {lab.phase==="recovery"&&<><h3 ref={heading} tabIndex={-1}>{t("Two-minute recovery idea","فكرة استعادة بدقيقتين")}</h3><p>{t("Choose a tiny task you could do in two real minutes. This demo does not measure or enforce those minutes.","اختر مهمة صغيرة يمكنك إنجازها في دقيقتين فعليتين. المحاكاة لا تقيس هذه الدقائق ولا تفرضها.")}</p><fieldset className="rl-options"><legend>{t("My next action","إجرائي التالي")}</legend>{(Object.keys(recoveryText) as RecoveryTask[]).map(task=><label key={task}><input type="radio" name={id+"-recovery"} checked={lab.recoveryTask===task} onChange={()=>act({type:"recoveryTask",task})}/>{t(...recoveryText[task])}</label>)}</fieldset><button className="rl-primary" onClick={()=>act({type:"return"})} disabled={!lab.recoveryTask}>{t("Return with this plan","عُد بهذه الخطة")}</button></>}
      {lab.phase==="reflection"&&<><h3 ref={heading} tabIndex={-1}>{t("Review the session","راجع الجلسة")}</h3><p>{t("The example timeline is over. Unfinished work is not a failure. Choose what you would do next.","انتهى زمن المثال. بقاء خطوات دون إكمال ليس فشلًا. اختر ما ستفعله لاحقًا.")}</p><fieldset className="rl-options"><legend>{t("Next action","الإجراء التالي")}</legend>{(Object.keys(reflectionText) as Reflection[]).map(item=><label key={item}><input type="radio" name={id+"-reflection"} checked={reflection===item} onChange={()=>setReflection(item)}/>{t(...reflectionText[item])}</label>)}</fieldset><button className="rl-primary" disabled={!reflection} onClick={()=>reflection&&act({type:"finish",reflection})}>{t("Finish demo","أنه المحاكاة")}</button></>}
      {lab.phase==="complete"&&<><h3 ref={heading} tabIndex={-1}>{t("You completed the focus workflow","أكملت رحلة التركيز")}</h3><p>{t("You responded to every simulated event and selected your next action. This is not a productivity score.","تعاملت مع جميع الأحداث التجريبية واخترت خطوتك التالية. هذه ليست درجة إنتاجية.")}</p><p><strong>{lab.reflection&&t(...reflectionText[lab.reflection])}</strong></p><button className="rl-primary" onClick={reset}>{t("Try another approach","جرّب نهجًا آخر")}</button></>}
    </div>
    <aside className="rl-panel rl-work"><h3>{t("Example study task","مهمة دراسة تجريبية")}</h3><p>{t("Draft a short API practice note.","أعدّ ملاحظة قصيرة لتدريب API.")}</p>
    <div className="rl-work-list">{workSteps.map(s=><button type="button" key={s.id} aria-pressed={lab.completedSteps.includes(s.id)} disabled={!canWork||elapsed<s.availableAt||lab.completedSteps.includes(s.id)} onClick={()=>act({type:"work",step:s.id})}><span aria-hidden="true">{lab.completedSteps.includes(s.id)?"✓":elapsed<s.availableAt?"·":"○"}</span>{t(...stepText[s.id])}</button>)}</div>
    <p>{lab.completedSteps.length}/3 {t("example steps marked done","خطوات تجريبية مسجّلة كمكتملة")}</p>
    <h4>{t("Your choices","اختياراتك")}</h4>{lab.decisions.length===0?<p>{t("Your decisions will appear here.","ستظهر قراراتك هنا.")}</p>:<ul>{lab.decisions.map(entry=><li key={entry.event}>{t(eventText[entry.event][0],eventText[entry.event][1])}: {t(choiceText[entry.decision][0],choiceText[entry.decision][1])}{entry.returned?" ✓":""}</li>)}</ul>}</aside></div>
    <footer className="rl-footer"><p role="status">{lab.feedback?t(...feedbackText[lab.feedback]):t("A practice preview inspired by Rukza. Nothing is sent or saved outside this lab.","تجربة مستوحاة من رُكزة. لا تُرسل أو تُحفظ أي بيانات خارج هذا المختبر.")}</p>{lab.phase!=="idle"&&lab.phase!=="complete"&&<button onClick={reset}>{t("End and reset","إنهاء وإعادة البدء")}</button>}</footer>
  </section>;
}
