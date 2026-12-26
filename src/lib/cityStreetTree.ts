/** Deterministic local visual-only ordinary street tree. The existing world
 * keeps its placement, camera query, collisions and licensed olive slots. */
export type TreeVector=readonly [number,number,number];
export type TreeBranch={from:TreeVector;to:TreeVector;base:number;tip:number;sides:number};
export type TreeCluster={center:TreeVector;axes:TreeVector;rotation:TreeVector;seed:number};
export type TreeCard={center:TreeVector;size:readonly [number,number];rotation:TreeVector;tile:0|1;shade:number};
const tau=Math.PI*2;
export function streetTreeScale(x:number,z:number){return .8+Math.abs(Math.sin(x*.7+z*.29))*.5}
export function streetTreeLicensedSlot(x:number,z:number){return Math.abs(x)<10&&z>56&&z<104}
export function streetTreeSeed(x:number,z:number){return (Math.imul(Math.round(x*100),73856093)^Math.imul(Math.round(z*100),19349663)^0x00c01751)>>>0}
export function streetTreeRandom(seed:number){let state=seed>>>0;return()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296}}
function polar(radius:number,y:number,angle:number):TreeVector{return [Math.cos(angle)*radius,y,Math.sin(angle)*radius]}
function between(a:TreeVector,b:TreeVector,t:number):TreeVector{return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]}
export function streetTreeSpec(x:number,z:number,quality:boolean){
 const seed=streetTreeSeed(x,z),random=streetTreeRandom(seed),spin=tau*random(),scale=streetTreeScale(x,z);
 const branches:TreeBranch[]=[],clusters:TreeCluster[]=[],cards:TreeCard[]=[];
 const root:TreeVector=[0,0,0],joint=polar(.044,1.04,spin),fork=polar(.10,1.60,spin+.5),crown=polar(.13,2.19,spin+.3);
 branches.push({from:root,to:joint,base:.145,tip:.111,sides:8},{from:joint,to:fork,base:.111,tip:.075,sides:7},{from:fork,to:crown,base:.075,tip:.027,sides:6});
 for(let i=0;i<4;i++){
  const angle=spin+i*tau/4+(random()-.5)*.34;
  const from=between(joint,fork,.54+random()*.40);
  const elbow=polar(.24+random()*.13,1.75+random()*.19,angle);
  const end=polar(.49+random()*.11,2.15+random()*.19,angle+(random()-.5)*.28);
  branches.push({from,to:elbow,base:.065,tip:.045,sides:6},{from:elbow,to:end,base:.045,tip:.016,sides:5});
  const twigEnd=polar(.55+random()*.08,2.35+random()*.14,angle+.5);
  branches.push({from:between(elbow,end,.55),to:twigEnd,base:.023,tip:.008,sides:4});
 }
 // Keep every cluster and card within the existing camera envelope (1.15
 // radius / 2.9 height) by using a conservative bounding-sphere limit.
 for(let i=0;i<6;i++){
  const angle=spin+i*2.399+(random()-.5)*.21,central=i===5;
  const radius=central?.08+.05*random():.33+.17*random();
  const axes:TreeVector=[.25+.085*random(),.22+.075*random(),.24+.08*random()];
  const y=central?2.46:2.09+.25*random();
  clusters.push({center:polar(radius,y,angle),axes,rotation:[(random()-.5)*.50,angle,(random()-.5)*.42],seed:Math.floor(random()*0xffffffff)});
 }
 const count=quality?56:42;
 for(let i=0;i<count;i++){
  const fraction=i/count,r= i%5===0? .30+.18*random(): .54+.18*random();
  const angle=spin+i*2.399+(random()-.5)*.55;
  const w=.53+.18*random(),h=.48+.17*random(),edge=Math.hypot(w,h)/2;
  const radius=Math.min(r,1.15-edge-.018);
  const peak=i%5===0?2.47:2.04+.39*random();
  const y=Math.min(peak,2.9-edge-.015);
  cards.push({center:polar(radius,y,angle),size:[w,h],rotation:[(random()-.5)*2.1,angle+Math.PI/2+(random()-.5)*.8,(random()-.5)*1.25],tile:(i%2) as 0|1,shade:.89+random()*.18+fraction*.025});
 }
 return {scale,branches,clusters,cards,licensedSlot:streetTreeLicensedSlot(x,z)};
}
