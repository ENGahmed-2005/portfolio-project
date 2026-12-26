import {places,fragments,crates,type CityId} from "./city";
import {cityStages,normalizeProgress,type CityProgress} from "./cityProgress";
export const CITY_PASSPORT_BYTES=16384;
export type CityPassportData=Pick<CityProgress,"visited"|"completed"|"collected"|"destroyed"|"courierCompleted">;
export const CITY_PASSPORT_FORMAT="amk-city-passport";
const fields=["visited","completed","collected","destroyed","courierCompleted"];
const object=(v:unknown):v is Record<string,unknown>=>Boolean(v)&&typeof v==="object"&&!Array.isArray(v);
const keys=(v:Record<string,unknown>,names:string[])=>Object.keys(v).length===names.length&&names.every(k=>Object.hasOwn(v,k));
function uniqueIds<T extends string>(v:unknown,allowed:readonly T[]):v is T[]{return Array.isArray(v)&&v.length<=allowed.length&&v.every(x=>typeof x==="string"&&allowed.includes(x as T))&&new Set(v).size===v.length}
const stationIds=places.map(p=>p.id),chipIds=fragments.map(p=>p.id),cacheIds=crates.map(p=>p.id);
/** Local game copy only: no credentials, personal data, journal, photos,
 * device settings, story text or evidence of real-world professional skills. */
export function createCityPassport(p:CityProgress){const progress:CityPassportData={visited:[...p.visited],completed:[...p.completed],collected:[...p.collected],destroyed:[...p.destroyed],courierCompleted:p.courierCompleted};return JSON.stringify({format:CITY_PASSPORT_FORMAT,version:1,progress},null,2)}
export function parseCityPassport(raw:string):{ok:true;progress:CityPassportData}|{ok:false;reason:"size"|"format"|"content"}{
 if(raw.length>CITY_PASSPORT_BYTES||new TextEncoder().encode(raw).length>CITY_PASSPORT_BYTES)return {ok:false,reason:"size"};let data:unknown;try{data=JSON.parse(raw)}catch{return {ok:false,reason:"format"}}
 if(!object(data)||!keys(data,["format","version","progress"])||data.format!==CITY_PASSPORT_FORMAT||data.version!==1||!object(data.progress)||!keys(data.progress,fields))return {ok:false,reason:"format"};
 const p=data.progress;if(!uniqueIds(p.visited,stationIds)||!uniqueIds(p.completed,stationIds)||!uniqueIds(p.collected,chipIds)||!uniqueIds(p.destroyed,cacheIds)||typeof p.courierCompleted!=="boolean")return {ok:false,reason:"content"};
 const completed=p.completed as CityId[];if(!completed.every(id=>(p.visited as CityId[]).includes(id)))return {ok:false,reason:"content"};
 let earlierIncomplete=false;for(const stage of cityStages){if(earlierIncomplete&&stage.ids.some(id=>completed.includes(id)))return {ok:false,reason:"content"};if(stage.ids.some(id=>!completed.includes(id)))earlierIncomplete=true}
 return {ok:true,progress:{visited:p.visited,completed:p.completed,collected:p.collected,destroyed:p.destroyed,courierCompleted:p.courierCompleted}}
}
/** Merge by stable unique IDs, never replace existing achievements or settings. */
export function mergeCityPassport(current:CityProgress,incoming:CityPassportData):CityProgress{
 const next=normalizeProgress({visited:[...current.visited,...incoming.visited],completed:[...current.completed,...incoming.completed],collected:[...current.collected,...incoming.collected],destroyed:[...current.destroyed,...incoming.destroyed],courierCompleted:current.courierCompleted||incoming.courierCompleted,garagePaint:current.garagePaint});
 if(next.visited.length===current.visited.length&&next.completed.length===current.completed.length&&next.collected.length===current.collected.length&&next.destroyed.length===current.destroyed.length&&next.courierCompleted===current.courierCompleted&&next.garagePaint===current.garagePaint)return current;
 return next;
}
