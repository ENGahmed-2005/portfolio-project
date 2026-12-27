/** A tiny LRU for optional skinned residents. Physical sidewalk state is
 * owned separately and never removed by visual cache eviction. */
export const RESIDENT_CACHE_LIMIT=4;
export type ResidentCacheEntry={id:string,lastUsed:number};
export function residentCacheVictim(entries:readonly ResidentCacheEntry[],wanted:ReadonlySet<string>,limit=RESIDENT_CACHE_LIMIT):string|null {
 if(entries.length<limit)return null;
 let oldest:ResidentCacheEntry|undefined;
 for(const e of entries){
  if(wanted.has(e.id))continue;
  if(!oldest||e.lastUsed<oldest.lastUsed||e.lastUsed===oldest.lastUsed&&e.id<oldest.id)oldest=e;
 }
 return oldest?.id??null;
}
