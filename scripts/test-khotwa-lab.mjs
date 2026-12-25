import assert from "node:assert/strict";
import {
  baseline, createInitialKhotwaLab, demoSessions, deriveKhotwaProgress, simulateKhotwa,
} from "../src/lib/khotwaLab.ts";

let state = createInitialKhotwaLab();
function act(action, expected, ok = true) {
  const before = structuredClone(state);
  const original = state;
  state = simulateKhotwa(state, action);
  assert.deepEqual(original, before, "reducer must not mutate input");
  assert.equal(state.feedback?.code, expected);
  assert.equal(state.feedback?.ok, ok);
  if (!ok) assert.deepEqual({ ...state, feedback: null }, { ...before, feedback: null }, "invalid action cannot change accepted work");
}

act({ type: "approve", reviewed: true, fictionalOnly: true }, "incorrect_phase", false);
act({ type: "recordSession", cardId: "S1", attempted: 10, independentCorrect: 5 }, "incorrect_phase", false);
act({ type: "saveEvidence", ids: [], classification: "" }, "missing_evidence", false);
act({ type: "saveEvidence", ids: ["bogus"], classification: "not-observed" }, "unknown_evidence", false);
act({ type: "saveEvidence", ids: ["blend-independent"], classification: "" }, "unattempted_missing", false);
act({ type: "saveEvidence", ids: ["blend-independent", "word-reading"], classification: "not-observed" }, "inappropriate_evidence", false);
act({ type: "saveEvidence", ids: ["blend-independent", "letter-recognition"], classification: "not-observed" }, "inappropriate_evidence", false);
act({ type: "saveEvidence", ids: ["blend-supported"], classification: "not-observed" }, "missing_independent_baseline", false);
act({ type: "saveEvidence", ids: ["blend-independent"], classification: "incorrect" }, "unattempted_is_not_failure", false);
act({ type: "saveEvidence", ids: ["blend-independent", "blend-supported"], classification: "not-observed" }, "evidence_saved");
assert.equal(state.phase, "draft");
assert.deepEqual(baseline, { attempted: 10, independentCorrect: 4 });
assert.equal(deriveKhotwaProgress(state).observations[0].percent, 40);
act({ type: "saveDraft", target: 4, reviewAfter: 2 }, "invalid_target", false);
act({ type: "saveDraft", target: 7.5, reviewAfter: 2 }, "invalid_target", false);
act({ type: "saveDraft", target: 6, reviewAfter: 1 }, "invalid_review_after", false);
act({ type: "saveDraft", target: 6, reviewAfter: 3 }, "draft_saved");
assert.equal(state.phase, "review");
assert.equal(state.plan, null, "draft is not approved");
act({ type: "editDraft" }, "draft_unlocked");
act({ type: "saveDraft", target: 6, reviewAfter: 2 }, "draft_saved");
act({ type: "approve", reviewed: false, fictionalOnly: true }, "review_required", false);
act({ type: "approve", reviewed: true, fictionalOnly: false }, "demo_ack_required", false);
act({ type: "approve", reviewed: true, fictionalOnly: true }, "plan_approved");
assert.equal(state.phase, "sessions");
assert.equal(state.plan.reviewedBy, "demo-review-role");
assert.equal(state.plan.fictionalOnly, true);
assert.equal(state.plan.goal.baseline, 4);
assert.equal(state.plan.goal.target, 6);
const locked = structuredClone(state.plan);
act({ type: "editDraft" }, "incorrect_phase", false);
act({ type: "recordSession", cardId: "S2", attempted: 10, independentCorrect: 6 }, "session_out_of_order", false);
act({ type: "recordSession", cardId: "S1", attempted: 0, independentCorrect: 0 }, "invalid_session_values", false);
act({ type: "recordSession", cardId: "S1", attempted: 10, independentCorrect: 11 }, "invalid_session_values", false);
act({ type: "recordSession", cardId: "S1", attempted: 10, independentCorrect: 6 }, "session_mismatch", false);
act({ type: "recordSession", ...demoSessions[0], cardId: demoSessions[0].id }, "session_saved");
assert.equal(state.completed, false);
assert.deepEqual(deriveKhotwaProgress(state).observations.map(row => row.percent), [40, 50]);
assert.equal(deriveKhotwaProgress(state).exampleSessionsAtTarget, 0);
act({ type: "recordSession", cardId: "S1", attempted: 10, independentCorrect: 5 }, "session_duplicate", false);
act({ type: "recordSession", ...demoSessions[1], cardId: demoSessions[1].id }, "lab_complete");
assert.equal(state.completed, true);
assert.equal(state.phase, "complete");
assert.deepEqual(state.plan, locked, "logging sessions cannot alter an approved goal");
assert.deepEqual(deriveKhotwaProgress(state).observations.map(row => row.percent), [40, 50, 60]);
assert.equal(deriveKhotwaProgress(state).targetPercent, 60);
assert.equal(deriveKhotwaProgress(state).exampleSessionsAtTarget, 1);
assert.equal(deriveKhotwaProgress(state).reviewPointReached, true);
act({ type: "recordSession", cardId: "S2", attempted: 10, independentCorrect: 6 }, "session_duplicate", false);
assert.equal(state.sessions.length, 2);
const reset = simulateKhotwa(state, { type: "reset" });
assert.deepEqual(reset, createInitialKhotwaLab());
assert.equal(state.completed, true, "reset must return a new state");

let alternative = createInitialKhotwaLab();
for (const action of [
  { type: "saveEvidence", ids: ["blend-independent"], classification: "not-observed" },
  { type: "saveDraft", target: 8, reviewAfter: 4 },
  { type: "approve", reviewed: true, fictionalOnly: true },
  ...demoSessions.map(record => ({ type: "recordSession", cardId: record.id, attempted: record.attempted, independentCorrect: record.independentCorrect })),
]) alternative = simulateKhotwa(alternative, action);
assert.equal(alternative.completed, true, "accurate workflow completion does not require reaching the target");
assert.equal(deriveKhotwaProgress(alternative).exampleSessionsAtTarget, 0);
assert.equal(deriveKhotwaProgress(alternative).reviewPointReached, false);

console.log("Khotwa lab: all immutable evidence, unobserved-task, draft/review, approval, observed session logging, progress, alternative target and reset checks passed.");
