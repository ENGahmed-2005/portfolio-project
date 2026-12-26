/**
 * Khotwa portfolio lab: a completely fictional, anonymous, local teaching
 * simulation of a human-reviewed educational support workflow.
 * It is NOT a diagnostic or validated assessment, real student data, medical
 * advice, an AI model, or a network request.
 */
export const evidenceRows = [
  {
    id: "blend-independent", skill: "sound-blending",
    en: "Blend sounds independently", ar: "دمج الأصوات دون تلميح",
    attempted: 10, independentCorrect: 4, supportedCorrect: null,
    enNote: "Observed. Use the independent result as the draft baseline.",
    arNote: "ملاحظة موثقة. تُستخدم النتيجة المستقلة كنقطة بداية للمسودة.",
  },
  {
    id: "blend-supported", skill: "sound-blending",
    en: "Blend sounds with a verbal cue", ar: "دمج الأصوات مع تلميح لفظي",
    attempted: 5, independentCorrect: null, supportedCorrect: 3,
    enNote: "Observed with support. Useful context, but not independent performance.",
    arNote: "ملاحظة مع دعم. سياق مفيد، وليست أداءً مستقلاً.",
  },
  {
    id: "letter-recognition", skill: "letter-recognition",
    en: "Recognize familiar letters", ar: "تمييز الحروف المألوفة",
    attempted: 5, independentCorrect: 5, supportedCorrect: null,
    enNote: "Observed strength in a different task. Not the sound-blending baseline.",
    arNote: "قدرة ملحوظة في مهمة مختلفة، وليست نقطة بداية لدمج الأصوات.",
  },
  {
    id: "word-reading", skill: "word-reading",
    en: "Read unfamiliar words", ar: "قراءة كلمات غير مألوفة",
    attempted: 0, independentCorrect: null, supportedCorrect: null,
    enNote: "Not attempted. No score and no conclusion about ability.",
    arNote: "لم تُجرَّب؛ لا توجد درجة ولا استنتاج عن القدرة.",
  },
] as const;
export type EvidenceId = typeof evidenceRows[number]["id"];

export type EvidenceObservation={
  id:EvidenceId;skill:string;attempted:number;independentCorrect:number|null;supportedCorrect:number|null;
};
export type EvidenceSuggestionReason="independent"|"supported-context"|"not-observed"|"other-skill"|"insufficient";
export type EvidenceSuggestion={
  selected:EvidenceId[];
  baseline:{attempted:number;independentCorrect:number}|null;
  rows:{id:EvidenceId;reason:EvidenceSuggestionReason}[];
};
/** Transparent local suggestion for a fictional target, not AI/diagnosis.
 * Exactly one clear independent observation is required; we do not average
 * ambiguous rows or convert missing/unattempted evidence into zero. */
export function suggestKhotwaEvidence(rows:readonly EvidenceObservation[]=evidenceRows,skill="sound-blending"):EvidenceSuggestion {
  const valid=(n:number|null,a:number)=>Number.isInteger(n)&&n!==null&&n>=0&&n<=a;
  const tagged=rows.map(row=>{
    let reason:EvidenceSuggestionReason="insufficient";
    if(row.attempted===0)reason="not-observed";
    else if(row.skill!==skill)reason="other-skill";
    else if(Number.isInteger(row.attempted)&&row.attempted>0){
      if(valid(row.independentCorrect,row.attempted)&&row.supportedCorrect===null)reason="independent";
      else if(valid(row.supportedCorrect,row.attempted)&&row.independentCorrect===null)reason="supported-context";
    }
    return {id:row.id,reason};
  });
  const independent=tagged.filter(r=>r.reason==="independent");
  if(independent.length!==1||new Set(rows.map(r=>r.id)).size!==rows.length)return {selected:[],baseline:null,rows:tagged.map(r=>r.reason==="independent"?{...r,reason:"insufficient"}:r)};
  const row=rows.find(r=>r.id===independent[0].id)!;
  return {selected:tagged.filter(r=>r.reason==="independent"||r.reason==="supported-context").map(r=>r.id),baseline:{attempted:row.attempted,independentCorrect:row.independentCorrect!},rows:tagged};
}

export const baseline = Object.freeze({ attempted: 10, independentCorrect: 4 });

export const demoSessions = [
  { id: "S1", attempted: 10, independentCorrect: 5, support: "independent" },
  { id: "S2", attempted: 10, independentCorrect: 6, support: "independent" },
] as const;
export type SessionId = typeof demoSessions[number]["id"];
export type SessionRecord = { id: SessionId; attempted: number; independentCorrect: number; support: "independent" };
export type LabPhase = "evidence" | "draft" | "review" | "sessions" | "complete";
export type SupportGoal = {
  skill: "sound-blending";
  measure: "independent-correct-out-of-ten";
  baseline: 4;
  target: number;
  reviewAfter: number;
};
export type ApprovedDemoPlan = {
  evidence: readonly EvidenceId[];
  unattempted: "not-observed";
  goal: Readonly<SupportGoal>;
  reviewedBy: "demo-review-role";
  fictionalOnly: true;
};
export type FeedbackCode =
  | "missing_evidence" | "unknown_evidence" | "inappropriate_evidence" | "missing_independent_baseline"
  | "unattempted_missing" | "unattempted_is_not_failure" | "evidence_saved" | "incorrect_phase"
  | "invalid_target" | "invalid_review_after" | "draft_saved" | "review_required" | "demo_ack_required"
  | "plan_approved" | "invalid_session_values" | "session_mismatch" | "session_out_of_order"
  | "session_duplicate" | "session_saved" | "lab_complete" | "draft_unlocked";

export type LabFeedback = { code: FeedbackCode; ok: boolean; serial: number };
export type LabState = {
  phase: LabPhase;
  evidence: EvidenceId[];
  unattempted: "not-observed" | null;
  goal: SupportGoal | null;
  plan: ApprovedDemoPlan | null;
  sessions: SessionRecord[];
  completed: boolean;
  feedback: LabFeedback | null;
};
export type LabAction =
  | { type: "saveEvidence"; ids: readonly string[]; classification: string }
  | { type: "saveDraft"; target: number; reviewAfter: number }
  | { type: "editEvidence" }
  | { type: "editDraft" }
  | { type: "approve"; reviewed: boolean; fictionalOnly: boolean }
  | { type: "recordSession"; cardId: string; attempted: number; independentCorrect: number }
  | { type: "reset" };

export const createInitialKhotwaLab = (): LabState => ({
  phase: "evidence", evidence: [], unattempted: null, goal: null, plan: null, sessions: [],
  completed: false, feedback: null,
});
const knownEvidence = new Set<string>(evidenceRows.map(row => row.id));
const supportedEvidence = new Set<string>(["blend-independent", "blend-supported"]);
const isInt = (value: unknown): value is number => typeof value === "number" && Number.isInteger(value);

function feedback(state: LabState, ok: boolean, code: FeedbackCode, changes: Partial<LabState> = {}): LabState {
  return { ...state, ...changes, feedback: { ok, code, serial: (state.feedback?.serial ?? 0) + 1 } };
}

/** Pure reducer. Rejects invalid actions without mutating accepted work. */
export function simulateKhotwa(state: LabState, action: LabAction): LabState {
  const reject = (code: FeedbackCode) => feedback(state, false, code);
  if (action.type === "reset") return createInitialKhotwaLab();

  if (action.type === "saveEvidence") {
    if (state.phase !== "evidence") return reject("incorrect_phase");
    if (!Array.isArray(action.ids) || action.ids.length === 0) return reject("missing_evidence");
    if (action.ids.some(id => !knownEvidence.has(id))) return reject("unknown_evidence");
    if (!action.classification) return reject("unattempted_missing");
    if (action.classification !== "not-observed") return reject("unattempted_is_not_failure");
    if (action.ids.some(id => !supportedEvidence.has(id))) return reject("inappropriate_evidence");
    // An assisted result does not establish an independent baseline.
    if (!action.ids.includes("blend-independent")) return reject("missing_independent_baseline");
    const ids = evidenceRows.map(row => row.id).filter(id => action.ids.includes(id));
    return feedback(state, true, "evidence_saved", {
      phase: "draft", evidence: ids, unattempted: "not-observed", goal: null, plan: null,
    });
  }
  if (action.type === "saveDraft") {
    if (state.phase !== "draft" || state.unattempted !== "not-observed") return reject("incorrect_phase");
    if (!isInt(action.target) || action.target < 5 || action.target > 10) return reject("invalid_target");
    if (!isInt(action.reviewAfter) || action.reviewAfter < 2 || action.reviewAfter > 4) return reject("invalid_review_after");
    const goal: SupportGoal = {
      skill: "sound-blending", measure: "independent-correct-out-of-ten",
      baseline: 4, target: action.target, reviewAfter: action.reviewAfter,
    };
    return feedback(state, true, "draft_saved", { phase: "review", goal });
  }
  if (action.type === "editEvidence") {
    if (state.phase !== "draft") return reject("incorrect_phase");
    return feedback(state, true, "draft_unlocked", { phase: "evidence", goal: null });
  }
  if (action.type === "editDraft") {
    if (state.phase !== "review") return reject("incorrect_phase");
    return feedback(state, true, "draft_unlocked", { phase: "draft" });
  }
  if (action.type === "approve") {
    if (state.phase !== "review" || !state.goal || state.unattempted !== "not-observed") return reject("incorrect_phase");
    if (action.reviewed !== true) return reject("review_required");
    if (action.fictionalOnly !== true) return reject("demo_ack_required");
    // Snapshot the explicitly reviewed plan. Later logs cannot change it.
    const plan: ApprovedDemoPlan = {
      evidence: [...state.evidence], unattempted: state.unattempted, goal: { ...state.goal },
      reviewedBy: "demo-review-role", fictionalOnly: true,
    };
    return feedback(state, true, "plan_approved", { plan, phase: "sessions" });
  }
  if (action.type === "recordSession") {
    if (state.sessions.some(session => session.id === action.cardId)) return reject("session_duplicate");
    if (state.phase !== "sessions" || !state.plan) return reject("incorrect_phase");
    const card = demoSessions[state.sessions.length];
    if (!card || card.id !== action.cardId) return reject("session_out_of_order");
    if (!isInt(action.attempted) || action.attempted < 1 || action.attempted > 10
      || !isInt(action.independentCorrect) || action.independentCorrect < 0
      || action.independentCorrect > action.attempted) return reject("invalid_session_values");
    // Copy the documented fictional observations, not invented or exaggerated
    // counts that would simply meet the goal target.
    if (action.attempted !== card.attempted || action.independentCorrect !== card.independentCorrect) {
      return reject("session_mismatch");
    }
    const sessions = [...state.sessions, {
      id: card.id, attempted: action.attempted, independentCorrect: action.independentCorrect, support: "independent" as const,
    }];
    const completed = sessions.length === demoSessions.length;
    return feedback(state, true, completed ? "lab_complete" : "session_saved", {
      sessions, completed, phase: completed ? "complete" : "sessions",
    });
  }
  return reject("incorrect_phase");
}
/** Descriptive arithmetic only. No trend, diagnosis, or real efficacy inference. */
export function deriveKhotwaProgress(state: LabState) {
  const percent = (correct: number, attempted: number) => attempted > 0 ? Math.round(correct * 100 / attempted) : null;
  const goal = state.plan?.goal ?? state.goal;
  const observations = [
    { id: "baseline", attempted: baseline.attempted, independentCorrect: baseline.independentCorrect, percent: percent(baseline.independentCorrect, baseline.attempted)! },
    ...state.sessions.map(session => ({
      id: session.id, attempted: session.attempted, independentCorrect: session.independentCorrect,
      percent: percent(session.independentCorrect, session.attempted)!,
    })),
  ];
  return {
    observations, sessionsLogged: state.sessions.length, targetPercent: goal ? goal.target * 10 : null,
    exampleSessionsAtTarget: goal ? state.sessions.filter(record => percent(record.independentCorrect, record.attempted)! >= goal.target * 10).length : 0,
    reviewPointReached: Boolean(goal && state.sessions.length >= goal.reviewAfter),
  };
}
