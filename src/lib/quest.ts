import type { Language, ProjectSlug } from "./portfolio";

export type Point = readonly [number, number];
export type Direction = "up" | "down" | "left" | "right";
export type Level = {
  id: ProjectSlug; start: Point; exit: Point; terminal: Point; tokens: readonly Point[]; switches: readonly Point[]; gates: readonly {at:Point;switchIndex:number}[];
  walls: ReadonlySet<string>; palette: [string,string,string]; text: Record<Language,{name:string;mission:string;question:string;steps:string[];hint:string;link:string}>;
  order: number[];
};
export const COLS=15, ROWS=10, TILE=48;
export const key = (p:Point) => p.join(",");
export const equal = (a:Point,b:Point)=>a[0]===b[0]&&a[1]===b[1];
const wallSet = (extra:Point[]) => new Set([...Array.from({length:COLS},(_,i)=>[[i,0],[i,ROWS-1]] as Point[]).flat(),...Array.from({length:ROWS-2},(_,i)=>[[0,i+1],[COLS-1,i+1]] as Point[]).flat(),...extra].map(key));
const line = (x:number, ys:number[], except:number[]=[]):Point[]=>ys.filter(y=>!except.includes(y)).map(y=>[x,y]);
const row = (y:number, xs:number[], except:number[]=[]):Point[]=>xs.filter(x=>!except.includes(x)).map(x=>[x,y]);
const interior=[1,2,3,4,5,6,7,8];
export const levels: Level[]=[
  {
    id:"khotwa", start:[1,7], exit:[13,7], terminal:[12,2], tokens:[[2,1],[5,7],[11,6]], switches:[[5,2]], gates:[{at:[7,5],switchIndex:0}],
    walls:wallSet([...line(7,interior,[5]),...line(3,[2,3,4,5]),...row(6,[3,4]),...row(3,[9,10,11]),...line(10,[6,7,8])]),
    palette:["#233c38","#8fc7a7","#d7b47d"],
    text:{
      en:{name:"Design studio",mission:"Collect three interface modules, activate the switch, then assemble the design workflow at the terminal. Khotwa is an educational prototype shaped by special-education needs.",question:"Arrange the design workflow from first step to last.",steps:["Check readability on small screens","Understand the user's task","Organize the interface into clear components"],hint:"Begin with the person's needs. Build the layout, then test it.",link:"Explore Khotwa"},
      ar:{name:"استوديو التصميم",mission:"اجمع وحدات الواجهة الثلاث، فعّل المفتاح، ثم رتّب مراحل التصميم عند المحطة. الخطة مستوحاة من خطوة واحتياجات التربية الخاصة.",question:"رتّب خطوات تصميم الواجهة من البداية حتى النهاية.",steps:["اختبر وضوح الواجهة على الشاشات الصغيرة","افهم مهمة المستخدم","نظّم الواجهة إلى مكونات واضحة"],hint:"ابدأ باحتياجات الشخص، ثم ابنِ الواجهة واختبرها.",link:"استكشف خطوة"},
    },order:[1,2,0]
  },
  {
    id:"menupilot",start:[2,8],exit:[13,1],terminal:[2,2],tokens:[[4,6],[12,8],[11,2]],switches:[[12,6]],gates:[{at:[10,5],switchIndex:0}],
    walls:wallSet([...row(5,[1,2,3,4,5,6,7,8,9,10,11,12,13],[10]),...line(6,[6,7]),...line(8,[2,3]),...row(3,[3,4,5,6]),...line(12,[3,4])]),
    palette:["#26384b","#d9a26d","#e3bc85"],
    text:{
      en:{name:"Data district",mission:"Recover the three data packets and power the network gate. Assemble the API lifecycle at the terminal. Inspired by MenuPilot's ordering and staff interfaces.",question:"Arrange a typical frontend API request lifecycle.",steps:["Update the UI with the result","Read the API contract","Handle loading, errors and the response","Send the request"],hint:"Know the contract first; make the request; handle the response; render the result.",link:"Explore MenuPilot"},
      ar:{name:"حي البيانات",mission:"استعد حزم البيانات الثلاث وافتح بوابة الشبكة. رتّب دورة طلب API عند المحطة. المرحلة مستوحاة من واجهات الطلبات ولوحات التحكم في MenuPilot.",question:"رتّب دورة طلب API من الواجهة الأمامية.",steps:["حدّث الواجهة بالنتيجة","اقرأ عقد الـ API","عالج التحميل والأخطاء والاستجابة","أرسل الطلب"],hint:"افهم العقد أولًا، أرسل الطلب، عالج الاستجابة، ثم اعرض النتيجة.",link:"استكشف MenuPilot"},
    },order:[1,3,2,0]
  },
  {
    id:"rukza",start:[2,2],exit:[13,8],terminal:[12,3],tokens:[[2,6],[7,7],[13,1]],switches:[[3,7],[8,2]],gates:[{at:[5,3],switchIndex:0},{at:[10,6],switchIndex:1}],
    walls:wallSet([...line(5,interior,[3]),...line(10,interior,[6]),...row(4,[1,2,3]),...row(5,[7,8,9]),...line(12,[5,6,7])]),
    palette:["#353d35","#cdb77b","#d2c6a3"],
    text:{
      en:{name:"Launch lab",mission:"Activate two independent switches, recover all modules, and verify the release checklist. Rukza explores study sessions and focus tools.",question:"Arrange a responsible release checklist.",steps:["Publish the reviewed build","Verify the required behavior and edge cases","Prepare synthetic test data","Review the results and fix issues"],hint:"Use safe test data. Test first, review and fix, then publish.",link:"Explore Rukza"},
      ar:{name:"مختبر الإطلاق",mission:"فعّل مفتاحين مستقلين، اجمع كل الوحدات، ثم رتّب قائمة التحقق قبل النشر. المرحلة مستوحاة من رُكزة وتنظيم جلسات الدراسة.",question:"رتّب خطوات التحقق المسؤول قبل نشر إصدار.",steps:["انشر الإصدار الذي تمت مراجعته","اختبر السلوك المطلوب والحالات الخاصة","جهّز بيانات اختبار وهمية","راجع النتائج وأصلح المشكلات"],hint:"جهّز بيانات آمنة، اختبر، راجع وأصلح، ثم انشر.",link:"استكشف رُكزة"},
    },order:[2,1,3,0]
  }
];
export type QuestState={
  version:1; stage:number; pos:Point; collected:number[]; powered:number[]; solved:boolean; moves:number; mistakes:number; finished:boolean;
};
export const initialState=():QuestState=>({version:1,stage:0,pos:levels[0].start,collected:[],powered:[],solved:false,moves:0,mistakes:0,finished:false});
export const deltas:Record<Direction,Point>={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};
export function walkable(level:Level,pos:Point,powered:number[]){
  if(pos[0]<0||pos[0]>=COLS||pos[1]<0||pos[1]>=ROWS||level.walls.has(key(pos)))return false;
  return !level.gates.some(g=>equal(g.at,pos)&&!powered.includes(g.switchIndex));
}
export const readyForPuzzle=(s:QuestState)=>s.collected.length===levels[s.stage].tokens.length&&s.powered.length===levels[s.stage].switches.length;
export function move(s:QuestState,d:Direction):QuestState{
  if(s.finished)return s;
  const v=deltas[d],next:Point=[s.pos[0]+v[0],s.pos[1]+v[1]],lv=levels[s.stage];
  if(!walkable(lv,next,s.powered))return s;
  const token=lv.tokens.findIndex(p=>equal(p,next));
  return {...s,pos:next,moves:s.moves+1,collected:token>=0&&!s.collected.includes(token)?[...s.collected,token]:s.collected};
}
export function score(s:QuestState){
  const done=levels.slice(0,s.stage).reduce((n,l)=>n+l.tokens.length*50+l.switches.length*50+150,0);
  return done+s.collected.length*50+s.powered.length*50+(s.solved?100:0)+(s.finished?50:0);
}
export function restore(raw:string|null):QuestState|null{
  if(!raw)return null;
  try{
    const s=JSON.parse(raw) as QuestState;
    if(!s||s.version!==1||!Number.isInteger(s.stage)||s.stage<0||s.stage>=levels.length)return null;
    const lv=levels[s.stage];
    const valid=(v:unknown,n:number)=>Array.isArray(v)&&new Set(v).size===v.length&&v.every(x=>Number.isInteger(x)&&x>=0&&x<n);
    if(!Array.isArray(s.pos)||s.pos.length!==2||!s.pos.every(Number.isInteger)||!valid(s.collected,lv.tokens.length)||!valid(s.powered,lv.switches.length)||!walkable(lv,s.pos,s.powered)||!Number.isSafeInteger(s.moves)||s.moves<0||!Number.isSafeInteger(s.mistakes)||s.mistakes<0||typeof s.finished!=="boolean"||typeof s.solved!=="boolean")return null;
    if(s.solved&&!readyForPuzzle(s)||s.finished&&(!s.solved||s.stage!==levels.length-1||!equal(s.pos,lv.exit)))return null;
    return s;
  }catch{return null}
}
