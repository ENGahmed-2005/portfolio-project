/** Small visitor adaptation of Ahmed's earlier Super Haa game (gamePlay/index.html).
 * Words and categories are selected from the actual user-owned source. */
export const haaSource="https://github.com/ENGahmed-2005/gamePlay/blob/main/index.html";
export const haaOriginal="https://engahmed-2005.github.io/gamePlay/";
export type HaaCategory="first"|"middle"|"endConnected"|"endSeparate";
export type HaaLevel=1|2|3;
export type HaaQuestion={word:string;category:HaaCategory};
export const haaCategories:readonly {id:HaaCategory;ar:string;en:string}[]=[
 {id:"first",ar:"أول الكلمة",en:"Beginning"},
 {id:"middle",ar:"وسط الكلمة",en:"Middle"},
 {id:"endConnected",ar:"آخر متصل",en:"End · connected"},
 {id:"endSeparate",ar:"آخر منفصل",en:"End · separate"},
];
const words:Record<HaaCategory,readonly string[]>={
 first:["هلال","هندسة","هاتف","هدية","هواء","هروب","همس","هرم"],
 middle:["سهم","فهم","مهندس","مهنة","زهر","شهد","نهضة","جهد"],
 endConnected:["وجه","فقيه","نبيه","وجيه","شبيه","تنبيه","سفيه","نزيه"],
 endSeparate:["مياه","شفاه","اتجاه","رفاه","أفواه","أشباه","منتهاه","ذكراه"],
};
export const HAA_BEST_KEY="amk.haa-practice.v1";
export const haaLength:Record<HaaLevel,number>={1:4,2:6,3:8};
export const haaTime:Record<HaaLevel,number>={1:90,2:60,3:45};
export type HaaState={level:HaaLevel;questions:readonly HaaQuestion[];index:number;correct:number;wrong:number;answer:HaaCategory|null;remaining:number|null;finished:boolean};
export function createHaa(level:HaaLevel,timed:boolean,seed=1):HaaState{
 let n=Number.isFinite(seed)?seed>>>0:1;
 const rand=()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296};
 const start=haaCategories.map(c=>({word:words[c.id][Math.floor(rand()*words[c.id].length)],category:c.id}));
 const extra=haaCategories.map(c=>{const a=words[c.id].filter(w=>w!==start.find(q=>q.category===c.id)?.word);return {word:a[Math.floor(rand()*a.length)],category:c.id}});
 const selected=[...start,...extra.slice(0,haaLength[level]-4)];
 for(let i=selected.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[selected[i],selected[j]]=[selected[j],selected[i]]}
 return {level,questions:selected,index:0,correct:0,wrong:0,answer:null,remaining:timed?haaTime[level]:null,finished:false};
}
export function answerHaa(s:HaaState,option:HaaCategory):HaaState{
 if(s.finished||s.answer!==null||!haaCategories.some(c=>c.id===option)||!s.questions[s.index])return s;
 const ok=s.questions[s.index].category===option;return {...s,answer:option,correct:s.correct+Number(ok),wrong:s.wrong+Number(!ok)};
}
export function nextHaa(s:HaaState):HaaState{
 if(s.finished||s.answer===null)return s;
 return s.index+1>=s.questions.length?{...s,finished:true}:{...s,index:s.index+1,answer:null};
}
export function tickHaa(s:HaaState):HaaState{
 if(s.finished||s.remaining===null||s.answer!==null)return s;
 const remaining=Math.max(0,s.remaining-1);return {...s,remaining,finished:remaining===0};
}
export function normalizeHaaBest(value:unknown):Record<HaaLevel,number>{
 const input=(value&&typeof value==="object"?value:{}) as Record<string,unknown>;
 const safe=(key:HaaLevel)=>Number.isInteger(input[key])?Math.max(0,Math.min(haaLength[key],Number(input[key]))):0;
 return {1:safe(1),2:safe(2),3:safe(3)};
}
