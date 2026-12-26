import {places,type CityId} from "./city";
import {pagePath,type Language} from "./portfolio";
/** Query value is an invitation, not an automatic visit or reward. */
export function parseSharedStation(search:string):CityId|null{
 const values=new URLSearchParams(search).getAll("station");return values.length===1?(places.find(p=>p.id===values[0])?.id??null):null
}
/** Always share the public portfolio, not a temporary private preview origin. */
export function cityStationShareUrl(lang:Language,id:CityId){const url=new URL(pagePath(lang),"https://ahmed-kahlout-portfolio.vercel.app");url.searchParams.set("station",id);return url.toString()}
