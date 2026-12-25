/** Original fictional AMK vehicle cosmetics. Selection never changes XP,
 * performance, cost or any other progression state. */
export const GARAGE_DEFAULT_PAINT="crimson" as const;
// Mirrors the current game's supported levels without importing cityProgress
// (which consumes this module when normalizing saved paint selections).
export const GARAGE_MAX_LEVEL=10;
export type GaragePaintId="crimson"|"olive"|"navy"|"bronze"|"teal";
type Requirement={readonly en:string;readonly ar:string};
export type GaragePaint={
 readonly id:GaragePaintId;
 readonly en:string;
 readonly ar:string;
 readonly color:string;
 readonly minLevel:number;
 readonly courierRequired:boolean;
 readonly requirement:Requirement;
};
export type GaragePaintOption=GaragePaint&{unlocked:boolean};

function paint(id:GaragePaintId,en:string,ar:string,color:string,minLevel:number,courierRequired=false):GaragePaint{
 const requirement:Requirement=courierRequired
   ?{en:"Complete the courier passport circuit",ar:"أكمل جولة جواز المدينة"}
   :minLevel>1
   ?{en:"Reach level "+minLevel,ar:"الوصول إلى المستوى "+minLevel}
   :{en:"Available from the start",ar:"متاح من البداية"};
 return Object.freeze({id,en,ar,color,minLevel,courierRequired,requirement:Object.freeze(requirement)});
}
export const garagePaints:readonly GaragePaint[]=Object.freeze([
 paint("crimson","Crimson Coast","قرمزي ساحلي","#9b2535",1),
 paint("olive","Olive Grove","أخضر الزيتون","#66754e",2),
 paint("navy","Midnight Marina","كحلي المرسى","#233d61",3),
 paint("bronze","Dune Bronze","برونزي الرمال","#b47d48",4),
 paint("teal","Passport Teal","فيروزي الجواز","#248986",1,true),
]);
// Compatible descriptive aliases for UI consumers.
export const GARAGE_PAINTS=garagePaints;
export const DEFAULT_GARAGE_PAINT=GARAGE_DEFAULT_PAINT;

const validLevel=(level:unknown):level is number=>
 typeof level==="number"&&Number.isInteger(level)&&level>=1&&level<=GARAGE_MAX_LEVEL;
function unlocked(option:GaragePaint,level:unknown,courierCompleted:unknown){
 if(option.id===GARAGE_DEFAULT_PAINT)return true;
 if(!validLevel(level))return false;
 return level>=option.minLevel&&(!option.courierRequired||courierCompleted===true);
}

/** Stable ordered list of paint swatches, with localized labels and reasons. */
export function getGarageOptions(level:unknown,courierCompleted:unknown):GaragePaintOption[]{
 return garagePaints.map(option=>({...option,unlocked:unlocked(option,level,courierCompleted)}));
}
/** Exact IDs only; malformed levels or truthy non-boolean badge values do not unlock cosmetics. */
export function canSelectGaragePaint(id:unknown,level:unknown,courierCompleted:unknown):id is GaragePaintId{
 if(typeof id!=="string")return false;
 const option=garagePaints.find(p=>p.id===id);
 return !!option&&unlocked(option,level,courierCompleted);
}
/** Reject stale, locked or malformed persisted values while keeping the free default available. */
export function normalizeGaragePaint(value:unknown,level:unknown,courierCompleted:unknown):GaragePaintId{
 return canSelectGaragePaint(value,level,courierCompleted)?value:GARAGE_DEFAULT_PAINT;
}
