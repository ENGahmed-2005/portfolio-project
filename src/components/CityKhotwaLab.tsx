"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { Language } from "@/lib/portfolio";
import {
  baseline, createInitialKhotwaLab, demoSessions, deriveKhotwaProgress, evidenceRows, simulateKhotwa,suggestKhotwaEvidence,
  type EvidenceId,type EvidenceSuggestionReason, type FeedbackCode, type LabAction, type LabPhase, type LabState,
} from "@/lib/khotwaLab";
import "./cityKhotwaLab.css";

type Props = { lang: Language; rewardEligible: boolean; alreadyCompleted: boolean; onComplete: () => void; visitorMode?: boolean };
const phaseOrder: LabPhase[] = ["evidence", "draft", "review", "sessions", "complete"];
const feedbackMessages: Record<FeedbackCode, Record<Language, string>> = {
  missing_evidence: { en: "Choose the documented sound-blending observation first.", ar: "اختر أولًا الملاحظة الموثقة لمهارة دمج الأصوات." },
  unknown_evidence: { en: "Use only the observations provided in the fictional sample.", ar: "استخدم الملاحظات الموجودة في النموذج الوهمي فقط." },
  inappropriate_evidence: { en: "Remove observations from another skill or an unattempted task. They cannot establish this baseline.", ar: "أزل الملاحظات المتعلقة بمهارة أخرى أو مهمة غير مجرَّبة؛ لا تصلح كنقطة بداية لهذه المهارة." },
  missing_independent_baseline: { en: "Include the independent sound-blending observation. The prompted result alone is not independent evidence.", ar: "أضف ملاحظة دمج الأصوات المستقلة. النتيجة مع التلميح وحدها ليست دليلًا على الأداء المستقل." },
  unattempted_missing: { en: "Record how the unattempted task should be treated.", ar: "حدّد كيف ينبغي التعامل مع المهمة التي لم تُجرَّب." },
  unattempted_is_not_failure: { en: "Not attempted means not observed, not zero correct or failure.", ar: "المهمة التي لم تُجرَّب تعني أن الأداء لم يُلاحظ؛ لا تعني صفر إجابات صحيحة أو إخفاقًا." },
  evidence_saved: { en: "Evidence recorded. Now prepare a measurable draft goal.", ar: "وُثِّقت الأدلة. جهّز الآن مسودة هدف قابل للمتابعة." },
  incorrect_phase: { en: "Complete the previous step before continuing.", ar: "أكمل الخطوة السابقة قبل المتابعة." },
  invalid_target: { en: "Choose a whole-number example target between 5 and 10 independent responses.", ar: "اختر هدفًا تجريبيًا صحيحًا بين ٥ و١٠ إجابات مستقلة." },
  invalid_review_after: { en: "Select a review point of 2 to 4 fictional sessions.", ar: "اختر نقطة مراجعة بعد جلستين إلى أربع جلسات افتراضية." },
  draft_saved: { en: "Draft saved, not approved. Check the evidence and wording before the demo review decision.", ar: "حُفظت المسودة دون اعتماد. راجع الأدلة والصياغة قبل قرار المراجعة التجريبي." },
  review_required: { en: "Check that you reviewed the selected evidence and draft goal.", ar: "أكّد أنك راجعت الأدلة المختارة وصياغة الهدف." },
  demo_ack_required: { en: "Acknowledge that this is a fictional exercise, not a real specialist's clinical decision.", ar: "أقرّ بأن هذه محاكاة وهمية، وليست قرارًا تشخيصيًا حقيقيًا لمختص." },
  plan_approved: { en: "Demo review recorded. The approved example is now locked for the two session records.", ar: "سُجّلت المراجعة التجريبية. ثُبِّت الهدف المثال لجلسَتَي المتابعة." },
  invalid_session_values: { en: "Enter a whole number of attempted items and correct responses, with correct responses no greater than attempts.", ar: "أدخل عددًا صحيحًا للمحاولات والإجابات الصحيحة، ولا تتجاوز الصحيحة عدد المحاولات." },
  session_mismatch: { en: "Copy the observation on the fictional session card as written. Do not change results to reach the target.", ar: "انقل الملاحظة من بطاقة الجلسة الوهمية كما هي، ولا تغيّر النتائج لتبلغ الهدف." },
  session_out_of_order: { en: "Record the next fictional session in sequence.", ar: "سجّل الجلسة الوهمية التالية بالتسلسل." },
  session_duplicate: { en: "This fictional session is already recorded.", ar: "هذه الجلسة الوهمية مسجلة مسبقًا." },
  session_saved: { en: "Session saved. The chart reflects the recorded example.", ar: "حُفظت الجلسة. يعرض الرسم النتيجة التجريبية المسجلة." },
  lab_complete: { en: "The complete example workflow is recorded. These two supplied results do not establish learning improvement.", ar: "اكتملت خطوات النموذج. هاتان النتيجتان المقدمتان لا تثبتان تحسن التعلم." },
  draft_unlocked: { en: "Back to editing. Review changes before approving the draft.", ar: "عدت إلى التعديل. راجع التغييرات قبل اعتماد المسودة." },
};

export default function CityKhotwaLab({ lang, rewardEligible, alreadyCompleted, onComplete, visitorMode=false }: Props) {
  const ar = lang === "ar";
  const t = (en: string, arabic: string) => ar ? arabic : en;
  const id = useId();
  const [lab, setLab] = useState<LabState>(createInitialKhotwaLab);
  const [selection, setSelection] = useState<EvidenceId[]>([]);
  const [suggestionVisible,setSuggestionVisible]=useState(false);
  const suggestion=suggestKhotwaEvidence();
  const suggestionLabels:Record<EvidenceSuggestionReason,string>={
   independent:t("Include: observed independent baseline","أدرج: نقطة بداية مستقلة موثقة"),
   "supported-context":t("Include as context only, not an independent score","أدرج للسياق فقط، لا كدرجة أداء مستقل"),
   "not-observed":t("Exclude: not attempted, no score","استبعد: لم تُجرّب، لا درجة"),
   "other-skill":t("Exclude: a different skill","استبعد: مهارة مختلفة"),
   insufficient:t("Insufficient clear independent evidence","أدلة مستقلة واضحة غير كافية")
  };

  const [unattempted, setUnattempted] = useState("");
  const [target, setTarget] = useState(6);
  const [reviewAfter, setReviewAfter] = useState(2);
  const [reviewed, setReviewed] = useState(false);
  const [fictionalOnly, setFictionalOnly] = useState(false);
  const [attempts, setAttempts] = useState("");
  const [correct, setCorrect] = useState("");
  const rewardIssued = useRef(false);
  const stageHeading = useRef<HTMLHeadingElement>(null);
  const previousPhase = useRef(lab.phase);
  const steps = [
    t("Evidence", "الأدلة"), t("Draft goal", "مسودة الهدف"),
    t("Human review", "المراجعة البشرية"), t("Sessions", "الجلسات"),
  ];
  const phaseIndex = Math.min(3, phaseOrder.indexOf(lab.phase));
  const progress = deriveKhotwaProgress(lab);
  const goal = lab.plan?.goal ?? lab.goal;
  const currentCard = demoSessions[lab.sessions.length];
  const feedback = lab.feedback;
  useEffect(() => {
    if (previousPhase.current !== lab.phase) {
      previousPhase.current = lab.phase;
      stageHeading.current?.focus({ preventScroll: true });
    }
  }, [lab.phase]);

  function act(action: LabAction) {
    const next = simulateKhotwa(lab, action);
    setLab(next);
    if (action.type === "recordSession" && next.feedback?.ok && next.sessions.length > lab.sessions.length) {
      setAttempts(""); setCorrect("");
    }
    if (next.completed && !lab.completed && rewardEligible && !alreadyCompleted && !rewardIssued.current) {
      rewardIssued.current = true;
      onComplete();
    }
  }
  function reset() {
    setLab(createInitialKhotwaLab()); setSelection([]); setUnattempted("");setSuggestionVisible(false);
    setTarget(6); setReviewAfter(2); setReviewed(false); setFictionalOnly(false);
    setAttempts(""); setCorrect("");
    // Do not reset rewardIssued: replaying the lab cannot grant duplicate XP.
  }
  function toggleEvidence(evidenceId: EvidenceId) {
    setSelection(prev => prev.includes(evidenceId) ? prev.filter(value => value !== evidenceId) : [...prev, evidenceId]);
  }
  function renderGoal() {
    if (!goal) return null;
    return <div className="kl-goal" aria-label={t("Example goal", "الهدف التجريبي")}>
      <span>{lab.plan ? t("Reviewed example — locked", "مثال تمت مراجعته وثُبّت") : t("Draft — not approved", "مسودة غير معتمدة")}</span>
      <strong>{t(
        `Independently blend sounds for ${goal.target} of 10 practice words under the documented example conditions; review after ${goal.reviewAfter} fictional sessions.`,
        `دمج أصوات الحروف بشكل مستقل لقراءة ${goal.target} من ١٠ كلمات تدريبية ضمن ظروف المثال الموثقة، ثم المراجعة بعد ${goal.reviewAfter} جلسات افتراضية.`,
      )}</strong>
      <small>{t("The goal and target are adjustable teaching examples, not a validated clinical standard.", "الهدف والمعيار أمثلة تعليمية قابلة للتعديل، وليسا معيارًا تشخيصيًا معتمدًا.")}</small>
    </div>;
  }
  function renderProgress() {
    return <section className="kl-chart" aria-labelledby={id + "-progress"}>
      <header><h4 id={id + "-progress"}>{t("Recorded example progress", "متابعة المثال المسجل")}</h4>
        {progress.targetPercent !== null && <span className="kl-target">{t("Example target", "الهدف التجريبي")} · {progress.targetPercent}%</span>}</header>
      <p>{t("Same fictional independent conditions for each shown observation; supported evidence is not combined with these values.", "شروط الاستقلالية الافتراضية نفسها لكل ملاحظة معروضة؛ لا تُجمع نتائج الدعم مع هذه القيم.")}</p>
      <ul className="kl-bars">
        {progress.observations.map(observation => <li key={observation.id}>
          <span>{observation.id === "baseline" ? t("Baseline", "نقطة البداية") : observation.id === "S1" ? t("Session 1", "الجلسة ١") : t("Session 2", "الجلسة ٢")}</span>
          <div className="kl-bar" aria-hidden="true"><div style={{ width: observation.percent + "%" }} />{progress.targetPercent !== null && <b style={{ insetInlineStart: progress.targetPercent + "%" }} />}</div>
          <bdi>{observation.independentCorrect}/{observation.attempted} · {observation.percent}%</bdi>
        </li>)}
      </ul>
      {lab.plan && <div className="kl-chart-summary" aria-live="polite">
        <span>{t("Example sessions at or above target", "الجلسات التجريبية عند الهدف أو أعلى منه")} · <bdi>{progress.exampleSessionsAtTarget}/{progress.sessionsLogged}</bdi></span>
        <span>{progress.reviewPointReached ? t("Example review point reached; review required.", "بلغت نقطة المراجعة التجريبية؛ يلزم التقييم من جديد.") : t(
          `Review point: ${progress.sessionsLogged}/${lab.plan.goal.reviewAfter} sessions.`,
          `نقطة المراجعة: ${progress.sessionsLogged}/${lab.plan.goal.reviewAfter} جلسات.`,
        )}</span>
      </div>}
      <small>{t("Descriptive example counts only. Two observations are not evidence of a real learning trend or effectiveness.", "أعداد وصفية وهمية فقط. لا تثبت ملاحظتان تطورًا تعليميًا أو فعالية فعلية.")}</small>
    </section>;
  }

  return <section className="khotwa-lab" dir={ar ? "rtl" : "ltr"} lang={lang}
    aria-label={t("Khotwa guided workflow lab", "مختبر خطوة لسير العمل")}
    data-lab-complete={lab.completed ? "yes" : "no"} data-lab-phase={lab.phase}>
    <div className="kl-head">
      <div><span>AMK / HANDS-ON LAB</span><h3>{t("From evidence to follow-up", "من الأدلة إلى المتابعة")}</h3></div>
      <b>{lab.completed ? t("DONE", "مكتمل") : <bdi>{phaseIndex + 1}/4</bdi>}</b>
    </div>
    <p className="kl-note">{t(
      "Local educational simulation inspired by Khotwa. The sample and its observations are completely fictional and anonymous. No diagnosis, validated assessment, AI model, real student, or network request.",
      "محاكاة تعليمية محلية مستوحاة من خطوة. المثال وملاحظاته مجهولة الهوية ووهمية بالكامل؛ لا تشخيص ولا تقييم مُعتمد علميًا ولا ذكاء اصطناعي أو طالب حقيقي أو اتصال بالشبكة.",
    )}</p>
    <ol className="kl-steps" aria-label={t("Workflow steps", "خطوات سير العمل")}>
      {steps.map((step, index) => <li key={step} data-active={index === phaseIndex && !lab.completed ? "yes" : "no"}
        data-done={lab.completed || index < phaseIndex ? "yes" : "no"}
        aria-current={index === phaseIndex && !lab.completed ? "step" : undefined}>
        <span aria-hidden="true">{lab.completed || index < phaseIndex ? "✓" : index + 1}</span> {step}
      </li>)}
    </ol>

    {lab.phase === "evidence" && <div className="kl-card">
      <header className="kl-card-head"><span>{t("FICTIONAL STUDENT SAMPLE · NO IDENTITY", "حالة طالب وهمية · بلا بيانات شخصية")}</span>
        <h4 tabIndex={-1} ref={stageHeading}>{t("Select documented evidence", "اختر الأدلة الموثقة")}</h4></header>
      <p>{t("Prepare a goal for sound blending only. Select the independent observation. You may also include the supported observation as context.", "جهّز هدفًا لدمج الأصوات فقط. اختر الملاحظة المستقلة، ويمكنك إضافة الملاحظة مع الدعم للسياق.")}</p>
      <div className="kl-suggestion">
        <button type="button" data-khotwa-suggest-evidence onClick={()=>{setSelection([...suggestion.selected]);setSuggestionVisible(true)}}>{t("Suggest evidence from this assessment","اقترح الأدلة من هذا التقييم")}</button>
        <small>{t("A transparent local rule, not an AI model. This fills the checkbox selection only: you can change it before saving.","قاعدة محلية واضحة، وليست نموذج ذكاء اصطناعي. تُعبّئ الاختيارات فقط، ويمكنك تغييرها قبل الحفظ.")}</small>
        {suggestionVisible&&<div data-khotwa-suggestion data-khotwa-suggestion-count={suggestion.selected.length}>
          <strong role="status">{suggestion.baseline?<>{t("Suggested independent baseline","نقطة البداية المستقلة المقترحة")}: <bdi>{suggestion.baseline.independentCorrect}/{suggestion.baseline.attempted}</bdi></>:t("Independent evidence is insufficient; review assessment first.","الأدلة المستقلة غير كافية؛ راجع التقييم أولًا.")}</strong>
          <ul>{suggestion.rows.map(row=><li key={row.id} data-suggestion-id={row.id} data-suggestion-reason={row.reason}><b>{evidenceRows.find(v=>v.id===row.id)?.[lang]}</b><small>{suggestionLabels[row.reason]}</small></li>)}</ul>
          <p>{t("Confirm how to record unattempted tasks yourself. No plan or approval has been created.","حدّد بنفسك كيفية تسجيل المهام غير المجرَّبة. لم تُنشأ خطة أو اعتماد.")}</p>
        </div>}
      </div>
      <fieldset className="kl-evidence-list">
        <legend>{t("Assessment observations", "ملاحظات التقييم")}</legend>
        {evidenceRows.map(row => <label key={row.id} className="kl-evidence" data-selection={selection.includes(row.id) ? "yes" : "no"}>
          <input type="checkbox" checked={selection.includes(row.id)} onChange={() => toggleEvidence(row.id)} />
          <div><strong>{row[lang]}</strong><small>{ar ? row.arNote : row.enNote}</small></div>
          <span className="kl-evidence-score">{row.attempted === 0 ? t("Not attempted", "لم تُجرَّب") : <><bdi>{row.independentCorrect ?? row.supportedCorrect}/{row.attempted}</bdi><small>{row.independentCorrect === null ? t("With cue", "مع تلميح") : t("Independent", "مستقل")}</small></>}</span>
        </label>)}
      </fieldset>
      <fieldset className="kl-choice">
        <legend>{t("How should the unattempted reading task be recorded?", "كيف تُسجَّل قراءة الكلمات التي لم تُجرَّب؟")}</legend>
        <label><input type="radio" name={id + "-unattempted"} checked={unattempted === "not-observed"} onChange={() => setUnattempted("not-observed")} /> {t("Not observed — no score", "لم يُلاحظ الأداء؛ لا توجد درجة")}</label>
        <label><input type="radio" name={id + "-unattempted"} checked={unattempted === "incorrect"} onChange={() => setUnattempted("incorrect")} /> {t("Record as incorrect / zero", "سجّلها كإخفاق أو درجة صفر")}</label>
      </fieldset>
      <button type="button" className="kl-primary" onClick={() => act({ type: "saveEvidence", ids: selection, classification: unattempted })}>{t("Save selected evidence", "احفظ الأدلة المختارة")}</button>
    </div>}

    {lab.phase === "draft" && <div className="kl-card">
      <header className="kl-card-head"><span>{t("DRAFT / MANUAL EXAMPLE", "مسودة · مثال يدوي")}</span><h4 tabIndex={-1} ref={stageHeading}>{t("Draft a measurable goal", "صِغ مسودة هدف قابل للقياس")}</h4></header>
      <div className="kl-baseline"><span>{t("Documented independent baseline", "نقطة البداية المستقلة الموثقة")}</span><bdi><b>{baseline.independentCorrect}/{baseline.attempted}</b> · 40%</bdi></div>
      <p>{t("Adjust the example target and review date in session counts. The independent response measure stays consistent with the selected evidence.", "عدّل هدف المثال ونقطة المراجعة بعدد الجلسات. يبقى قياس الأداء المستقل متسقًا مع الأدلة المختارة.")}</p>
      <div className="kl-fields">
        <label htmlFor={id + "-target"}><span>{t("Independent target (out of 10)", "هدف الإجابات المستقلة (من ١٠)")}</span>
          <select id={id + "-target"} value={target} onChange={e => setTarget(Number(e.target.value))}>{[5, 6, 7, 8, 9, 10].map(value => <option key={value} value={value}>{value}/10</option>)}</select>
        </label>
        <label htmlFor={id + "-review-after"}><span>{t("Review after (fictional sessions)", "المراجعة بعد (جلسات وهمية)")}</span>
          <select id={id + "-review-after"} value={reviewAfter} onChange={e => setReviewAfter(Number(e.target.value))}>{[2, 3, 4].map(value => <option key={value} value={value}>{value}</option>)}</select>
        </label>
      </div>
      <div className="kl-goal"><span>{t("Editable draft preview", "معاينة المسودة القابلة للتعديل")}</span>
        <strong>{t(`Blend sounds independently for ${target} of 10 practice words; review after ${reviewAfter} fictional sessions.`, `دمج أصوات الحروف بشكل مستقل لقراءة ${target} من ١٠ كلمات تدريبية؛ المراجعة بعد ${reviewAfter} جلسات افتراضية.`)}</strong>
        <small>{t("A manually authored demo goal, not a Gemini output or standard clinical target.", "هدف تجريبي يدوي، وليس ناتج Gemini أو معيارًا تشخيصيًا.")}</small></div>
      <div className="kl-actions">
        <button type="button" className="kl-secondary" onClick={() => act({ type: "editEvidence" })}>{t("Back to evidence", "العودة إلى الأدلة")}</button>
        <button type="button" className="kl-primary" onClick={() => { setReviewed(false); setFictionalOnly(false); act({ type: "saveDraft", target, reviewAfter }); }}>{t("Save draft for review", "احفظ المسودة للمراجعة")}</button>
      </div>
    </div>}

    {lab.phase === "review" && <div className="kl-card">
      <header className="kl-card-head"><span>{t("HUMAN REVIEW REQUIRED", "المراجعة البشرية مطلوبة")}</span><h4 tabIndex={-1} ref={stageHeading}>{t("Inspect and review the draft", "افحص المسودة وراجعها")}</h4></header>
      <ul className="kl-mini-evidence">{evidenceRows.filter(row => lab.evidence.includes(row.id)).map(row => <li key={row.id}><span>{row[lang]}</span> <bdi>{row.independentCorrect ?? row.supportedCorrect}/{row.attempted}</bdi></li>)}
        <li><span>{t("Unattempted word reading", "قراءة الكلمات غير المجرَّبة")}</span><b>{t("No score", "بلا درجة")}</b></li></ul>
      {renderGoal()}
      <p>{t("Act in the demo review role only. In real educational use, an appropriately qualified human reviews and approves the proposed plan.", "أدِّ دور المراجِع في المحاكاة فقط. في الاستخدام التعليمي الحقيقي يتولى المختص المؤهل مراجعة الخطة المقترحة واعتمادها.")}</p>
      <fieldset className="kl-choice">
        <legend>{t("Explicit demo review acknowledgments", "إقرارات المراجعة التجريبية الصريحة")}</legend>
        <label><input type="checkbox" checked={reviewed} onChange={e => setReviewed(e.target.checked)} /> {t("I checked the evidence, goal wording, independent baseline and target.", "راجعت الأدلة وصياغة الهدف ونقطة البداية المستقلة والمعيار.")}</label>
        <label><input type="checkbox" checked={fictionalOnly} onChange={e => setFictionalOnly(e.target.checked)} /> {t("I understand this review affects only a fictional learning exercise, not a real student or professional decision.", "أدرك أن المراجعة تخص محاكاة تعليمية وهمية فقط، ولا تتعلق بطالب حقيقي أو قرار مهني.")}</label>
      </fieldset>
      <div className="kl-actions"><button type="button" className="kl-secondary" onClick={() => { setReviewed(false); setFictionalOnly(false); act({ type: "editDraft" }); }}>{t("Edit draft", "عدّل المسودة")}</button>
        <button type="button" className="kl-primary" onClick={() => act({ type: "approve", reviewed, fictionalOnly })}>{t("Record demo approval", "سجّل الاعتماد التجريبي")}</button></div>
    </div>}

    {(lab.phase === "sessions" || lab.phase === "complete") && <div className="kl-card">
      <header className="kl-card-head"><span>{t("FOLLOW-UP / FICTIONAL MEASUREMENTS", "متابعة · قياسات وهمية")}</span><h4 tabIndex={-1} ref={stageHeading}>{lab.completed ? t("Example workflow complete", "اكتمل سير العمل للمثال") : t("Log an observed sample session", "سجّل ملاحظة جلسة تجريبية")}</h4></header>
      {renderGoal()}
      {currentCard && !lab.completed && <>
        <div className="kl-session-ticket" key={currentCard.id}><span>{currentCard.id === "S1" ? t("Fictional session 1", "الجلسة الوهمية ١") : t("Fictional session 2", "الجلسة الوهمية ٢")}</span>
          <strong>{t(`Observed ${currentCard.independentCorrect} of ${currentCard.attempted} attempted practice words blended independently.`, `ملاحظة مثال: دمج الأصوات بشكل مستقل في ${currentCard.independentCorrect} من ${currentCard.attempted} كلمات تدريبية جُرّبت.`)}</strong>
          <small>{t("Copy the supplied observation exactly. Do not invent results to reach the target.", "انقل الملاحظة المقدمة كما هي؛ لا تخترع نتائج لتبلغ الهدف.")}</small>
        </div>
        <div className="kl-fields">
          <label htmlFor={id + "-attempted"}><span>{t("Attempted words", "الكلمات التي جُرِّبت")}</span><input id={id + "-attempted"} type="number" min="1" max="10" step="1" inputMode="numeric" value={attempts} onChange={e => setAttempts(e.target.value)} placeholder="—" /></label>
          <label htmlFor={id + "-correct"}><span>{t("Correct independently", "صحيحة بشكل مستقل")}</span><input id={id + "-correct"} type="number" min="0" max="10" step="1" inputMode="numeric" value={correct} onChange={e => setCorrect(e.target.value)} placeholder="—" /></label>
        </div>
        <button type="button" className="kl-primary" onClick={() => act({
          type: "recordSession", cardId: currentCard.id, attempted: attempts.trim() ? Number(attempts) : NaN, independentCorrect: correct.trim() ? Number(correct) : NaN,
        })}>{t("Save fictional session", "احفظ الجلسة الوهمية")} <span aria-hidden="true">✓</span></button>
      </>}
      {renderProgress()}
      {lab.completed && <div className="kl-complete"><strong>✓ {t("Evidence, draft, review and two sample logs complete.", "اكتملت الأدلة والمسودة والمراجعة وتسجيل الجلستين.")}</strong>
        <p>{t("Completing this lab means documenting the workflow accurately. It does not mean diagnosing a learning difficulty, validating an assessment or proving that the goal was achieved.", "اكتمال المختبر يعني توثيق سير العمل بدقة؛ ولا يعني تشخيص صعوبة تعلم أو اعتماد صلاحية مقياس أو إثبات تحقيق الهدف.")}</p></div>}
    </div>}

    <p className="kl-feedback" role="status" aria-live="polite" data-feedback-ok={feedback ? (feedback.ok ? "yes" : "no") : undefined}>
      {feedback && <><span aria-hidden="true">{feedback.ok ? "✓ " : "! "}</span>{feedbackMessages[feedback.code][lang]}</>}
      {!feedback && t("Ready. The sample opens with documented observations.", "جاهز. يبدأ المثال بملاحظات موثقة.")}
    </p>
    <footer>
      <span>{lab.completed
        ? t("Workflow practice complete.", "اكتمل تدريب سير العمل.")
        : visitorMode ? t("Visitor practice · no game points.", "تدريب للزائر · دون نقاط.")
        : rewardEligible && !alreadyCompleted && !rewardIssued.current
          ? t("Complete the whole workflow for +100 XP.", "أكمل سير العمل كاملًا للحصول على 100 نقطة خبرة.")
          : alreadyCompleted || rewardIssued.current
            ? t("Practice replay — reward already earned.", "إعادة للتدريب؛ حصلت على المكافأة مسبقًا.")
            : t("Practice is open; complete the earlier chapter to earn XP here.", "التدريب متاح؛ أتمم الفصل السابق للحصول على المكافأة هنا.")}</span>
      <button type="button" className="kl-reset" onClick={reset}>{t("Reset lab", "أعد المختبر")} <span aria-hidden="true">↺</span></button>
    </footer>
  </section>;
}
