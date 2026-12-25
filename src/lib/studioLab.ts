/** Deterministic, local layout checks for this fictional UI exercise only. */
export const viewports = [390, 768, 1280] as const;
export const directions = ["ltr", "rtl"] as const;
export type Viewport = typeof viewports[number];
export type Direction = typeof directions[number];
export type Fix = "logicalSpacing" | "responsiveGrid" | "visibleLabel" | "focusCue";
export type Checks = { columns: boolean; spacing: boolean; label: boolean; focus: boolean };
export type Feedback = "invalid_action" | "invalid_viewport" | "invalid_direction" | "check_failed" | "check_passed" | "complete";
export type TestKey = `${Viewport}-${Direction}`;
export type LabState = {
  viewport: Viewport; direction: Direction;
  fixes: Record<Fix, boolean>;
  tests: Partial<Record<TestKey, Checks>>;
  feedback: Feedback | null;
  completed: boolean;
};
export type LabAction =
  | { type: "viewport"; viewport: Viewport }
  | { type: "direction"; direction: Direction }
  | { type: "fix"; fix: Fix; value: boolean }
  | { type: "test" | "reset" };
const fixKeys: Fix[] = ["logicalSpacing", "responsiveGrid", "visibleLabel", "focusCue"];
export function createInitialStudioLab(): LabState {
  return { viewport:390, direction:"ltr", fixes:{logicalSpacing:false,responsiveGrid:false,visibleLabel:false,focusCue:false}, tests:{}, feedback:null, completed:false };
}
export function deriveStudioLayout(state: LabState) {
  const {viewport,direction,fixes}=state;
  const columns = fixes.responsiveGrid ? viewport<600 ? 1 : viewport<1000 ? 2 : 3 : 3;
  const padding=28, gap=16, innerWidth=viewport-padding*2;
  const cardWidth=(innerWidth-gap*(columns-1))/columns;
  const requiredCardWidth=150;
  return {
    columns,padding,gap,innerWidth,cardWidth,requiredCardWidth,
    leadingMargin: fixes.logicalSpacing || direction==="ltr" ? 24 : 0,
    trailingMargin: !fixes.logicalSpacing && direction==="rtl" ? 24 : 0,
  };
}
export function studioChecks(state:LabState):Checks {
  const layout=deriveStudioLayout(state);
  return {
    columns: layout.columns === (state.viewport<600?1:state.viewport<1000?2:3) && layout.cardWidth>=layout.requiredCardWidth,
    spacing: layout.leadingMargin===24 && layout.trailingMargin===0,
    label: state.fixes.visibleLabel,
    focus: state.fixes.focusCue,
  };
}
const pass=(checks:Checks|undefined)=>!!checks&&Object.values(checks).every(Boolean);
export function simulateStudio(state:LabState,action:LabAction):LabState {
  const fail=(feedback:Feedback):LabState=>({...state,feedback});
  if(action.type==="reset")return createInitialStudioLab();
  if(action.type==="viewport"){
    if(!viewports.includes(action.viewport))return fail("invalid_viewport");
    return {...state,viewport:action.viewport,feedback:null};
  }
  if(action.type==="direction"){
    if(!directions.includes(action.direction))return fail("invalid_direction");
    return {...state,direction:action.direction,feedback:null};
  }
  if(action.type==="fix"){
    if(!fixKeys.includes(action.fix)||typeof action.value!=="boolean")return fail("invalid_action");
    if(state.fixes[action.fix]===action.value)return state;
    return {...state,fixes:{...state.fixes,[action.fix]:action.value},tests:{},completed:false,feedback:null};
  }
  if(action.type==="test"){
    const checks=studioChecks(state);
    const key:TestKey=`${state.viewport}-${state.direction}`;
    const tests={...state.tests,[key]:checks};
    const completed=viewports.every(v=>directions.every(d=>pass(tests[`${v}-${d}`])));
    return {...state,tests,completed,feedback:completed?"complete":pass(checks)?"check_passed":"check_failed"};
  }
  return fail("invalid_action");
}
