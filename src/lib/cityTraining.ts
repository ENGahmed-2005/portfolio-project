/** An optional, repeatable real-control lesson. No score, persistent progress,
 * teleport, auto-walking, or reward is created by this state machine. */
export type TrainingStage="walk"|"run"|"jump"|"enter"|"drive"|"exit"|"complete"|"interrupted";
export type TrainingSample={epoch:number;distance:number;walking:boolean;speed:number;jumpHeight:number};
export type CityTraining={stage:TrainingStage;distance:number;airborne:boolean;sample:TrainingSample};
export const trainingSteps=["walk","run","jump","enter","drive","exit"] as const;
export const trainingMetres={walk:4,run:4,drive:5} as const;
function valid(s:TrainingSample){return Number.isFinite(s.epoch)&&Number.isFinite(s.distance)&&s.distance>=0&&Number.isFinite(s.speed)&&Number.isFinite(s.jumpHeight)&&s.jumpHeight>=0&&typeof s.walking==="boolean"}
export function startTraining(sample:TrainingSample):CityTraining|null {
 return valid(sample)?{stage:"walk",distance:0,airborne:false,sample:{...sample}}:null
}
export function advanceTraining(state:CityTraining,s:TrainingSample):CityTraining{
 if(state.stage==="complete"||state.stage==="interrupted")return state;
 if(!valid(s)||s.epoch!==state.sample.epoch||s.distance<state.sample.distance-.01)return {...state,stage:"interrupted"};
 const delta=Math.max(0,s.distance-state.sample.distance);
 let stage:TrainingStage=state.stage;let distance=state.distance,airborne=state.airborne;
 switch(stage){
  case "walk":
   if(s.walking&&state.sample.walking&&Math.abs(s.speed)>.1)distance+=delta;
   if(distance>=trainingMetres.walk){stage="run";distance=0}break;
  case "run":
   if(s.walking&&state.sample.walking&&s.speed>4.1&&state.sample.speed>4.1)distance+=delta;
   if(distance>=trainingMetres.run){stage="jump";distance=0}break;
  case "jump":
   if(!s.walking){airborne=false;break}
   if(s.jumpHeight>.25)airborne=true;
   if(airborne&&s.jumpHeight<=.03){stage="enter";airborne=false}break;
  case "enter":
   if(!s.walking&&state.sample.walking){stage="drive";distance=0}break;
  case "drive":
   if(s.walking){stage="enter";distance=0;break}
   if(!state.sample.walking&&Math.abs(s.speed)>.15)distance+=delta;
   if(distance>=trainingMetres.drive){stage="exit";distance=0}break;
  case "exit":
   if(s.walking&&!state.sample.walking)stage="complete";break;
 }
 return {stage,distance,airborne,sample:{...s}}
}
/** Only render when the visible stage, mobility hint or decimetre counter changes. */
export function trainingChanged(prev:CityTraining,next:CityTraining){
 return prev.stage!==next.stage||prev.sample.walking!==next.sample.walking||
  prev.airborne!==next.airborne||Math.floor(prev.distance*10)!==Math.floor(next.distance*10);
}
