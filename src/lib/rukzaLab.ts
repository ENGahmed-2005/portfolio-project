/** A local, accelerated Rukza demonstration. It never observes or blocks real tabs. */
export const sessionDuration = 24;
export const events = [
  { id: "message", at: 4 },
  { id: "unrelated-tab", at: 9 },
  { id: "fatigue", at: 14 },
  { id: "curiosity", at: 19 },
] as const;
export const workSteps = [
  { id: "outline", availableAt: 0 },
  { id: "example", availableAt: 6 },
  { id: "review", availableAt: 15 },
] as const;
export type EventId = typeof events[number]["id"];
export type WorkStep = typeof workSteps[number]["id"];
export type Decision = "dismiss" | "break" | "recovery";
export type RecoveryTask = "one-line" | "one-example" | "next-step";
export type Reflection = "continue" | "rest" | "smaller-goal";
export type Phase = "idle" | "running" | "paused" | "decision" | "break" | "recovery" | "reflection" | "complete";
export type FeedbackCode = "invalid_phase" | "invalid_time" | "invalid_event" | "invalid_decision" | "invalid_step" | "step_unavailable" | "step_recorded" | "invalid_recovery" | "recovery_needed" | "reflection_needed" | "finished";
type LogEntry = { event: EventId; decision: Decision; returned: boolean; recoveryTask?: RecoveryTask };
export type LabState = {
  phase: Phase;
  elapsed: number;
  activeEvent: EventId | null;
  decisions: LogEntry[];
  completedSteps: WorkStep[];
  recoveryTask: RecoveryTask | null;
  reflection: Reflection | null;
  feedback: FeedbackCode | null;
  completed: boolean;
};
export type LabAction =
  | { type: "start" | "pause" | "resume" | "return" | "reset" }
  | { type: "tick"; seconds: number }
  | { type: "choose"; event: EventId; decision: Decision }
  | { type: "work"; step: WorkStep }
  | { type: "recoveryTask"; task: RecoveryTask }
  | { type: "finish"; reflection: Reflection };

export function createInitialRukzaLab(): LabState {
  return { phase: "idle", elapsed: 0, activeEvent: null, decisions: [], completedSteps: [], recoveryTask: null, reflection: null, feedback: null, completed: false };
}
const decisions: Decision[] = ["dismiss", "break", "recovery"];
const recoveryTasks: RecoveryTask[] = ["one-line", "one-example", "next-step"];
const reflections: Reflection[] = ["continue", "rest", "smaller-goal"];

export function simulateRukza(state: LabState, action: LabAction): LabState {
  const error = (feedback: FeedbackCode): LabState => ({ ...state, feedback });
  if (action.type === "reset") return createInitialRukzaLab();
  if (action.type === "start") return state.phase === "idle" ? { ...state, phase: "running", feedback: null } : error("invalid_phase");
  if (action.type === "pause") return state.phase === "running" ? { ...state, phase: "paused", feedback: null } : error("invalid_phase");
  if (action.type === "resume") return state.phase === "paused" ? { ...state, phase: "running", feedback: null } : error("invalid_phase");
  if (action.type === "tick") {
    if (!Number.isFinite(action.seconds) || action.seconds <= 0) return error("invalid_time");
    if (state.phase !== "running") return state;
    const end = Math.min(sessionDuration, state.elapsed + Math.min(1, action.seconds));
    const event = events.find(item => !state.decisions.some(entry => entry.event === item.id) && item.at <= end);
    if (event) return { ...state, elapsed: event.at, phase: "decision", activeEvent: event.id, feedback: null };
    return { ...state, elapsed: end, phase: end >= sessionDuration ? "reflection" : "running" };
  }
  if (action.type === "choose") {
    if (state.phase !== "decision") return error("invalid_phase");
    if (action.event !== state.activeEvent || !events.some(item => item.id === action.event)) return error("invalid_event");
    if (!decisions.includes(action.decision)) return error("invalid_decision");
    const dismiss = action.decision === "dismiss";
    return {
      ...state, phase: action.decision === "dismiss" ? "running" : action.decision,
      activeEvent: dismiss ? null : action.event, recoveryTask: null, feedback: null,
      decisions: [...state.decisions, { event: action.event, decision: action.decision, returned: dismiss }],
    };
  }
  if (action.type === "recoveryTask") {
    if (state.phase !== "recovery") return error("invalid_phase");
    if (!recoveryTasks.includes(action.task)) return error("invalid_recovery");
    return { ...state, recoveryTask: action.task, feedback: null };
  }
  if (action.type === "return") {
    if (state.phase !== "break" && state.phase !== "recovery") return error("invalid_phase");
    if (state.phase === "recovery" && !state.recoveryTask) return error("recovery_needed");
    const log = state.decisions.map(entry => entry.event === state.activeEvent ? {
      ...entry, returned: true, ...(state.recoveryTask ? { recoveryTask: state.recoveryTask } : {}),
    } : entry);
    return { ...state, phase: "running", decisions: log, activeEvent: null, recoveryTask: null, feedback: null };
  }
  if (action.type === "work") {
    if (!["running", "paused", "reflection"].includes(state.phase)) return error("invalid_phase");
    const step = workSteps.find(item => item.id === action.step);
    if (!step) return error("invalid_step");
    if (state.elapsed < step.availableAt) return error("step_unavailable");
    if (state.completedSteps.includes(action.step)) return state;
    return { ...state, completedSteps: [...state.completedSteps, action.step], feedback: "step_recorded" };
  }
  if (action.type === "finish") {
    if (state.phase !== "reflection") return error("invalid_phase");
    if (!reflections.includes(action.reflection)) return error("reflection_needed");
    // Reward completion of the voluntary workflow, never number of tasks finished.
    if (state.decisions.length !== events.length || state.decisions.some(entry => !entry.returned)) return error("invalid_phase");
    return { ...state, phase: "complete", reflection: action.reflection, completed: true, feedback: "finished" };
  }
  return error("invalid_phase");
}
