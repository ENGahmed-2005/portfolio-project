// A local travel diary, deliberately independent of missions, XP and the
// quiet neighbourhood. Quick visits remain useful but never record a route.
export const JOURNAL_KEY="amk-city-scenic-journal-v1";
export const journalDestinations=["garage","market","harborwalk","bridge","plaza","coast","overlook","commons","garden"] as const;
export type JournalDestination=typeof journalDestinations[number];
type Point={x:number;z:number};
export type JournalSample=Point&{epoch:number;distance:number;walking:boolean};
export type JournalLeg={id:JournalDestination;epoch:number;distance:number;start:Point;goal:Point};
export const isJournalDestination=(id:unknown):id is JournalDestination=>typeof id==="string"&&(journalDestinations as readonly string[]).includes(id);
const finitePoint=(p:Point)=>Number.isFinite(p.x)&&Number.isFinite(p.z);
const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.z-b.z);
const validSample=(s:JournalSample)=>finitePoint(s)&&Number.isFinite(s.epoch)&&s.epoch>=0&&Number.isFinite(s.distance)&&s.distance>=0;
export function normalizeJournal(raw:unknown):JournalDestination[]{
 return Array.isArray(raw)?Array.from(new Set(raw.filter(isJournalDestination))):[];
}
export function beginJournalLeg(id:unknown,goal:Point,s:JournalSample):JournalLeg|null{
 if(!isJournalDestination(id)||!finitePoint(goal)||!validSample(s)||distance(s,goal)<4)return null;
 return {id,epoch:s.epoch,distance:s.distance,start:{x:s.x,z:s.z},goal:{x:goal.x,z:goal.z}};
}
export function finishJournalLeg(leg:JournalLeg|null,id:unknown,s:JournalSample,arrived:boolean):JournalDestination|null{
 if(!leg||leg.id!==id||!arrived||!validSample(s)||!s.walking||s.epoch!==leg.epoch||s.distance-leg.distance<4||distance(s,leg.start)<2.5||distance(s,leg.goal)>2.2)return null;
 return leg.id;
}
