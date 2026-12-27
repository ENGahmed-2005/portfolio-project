/** Optional scenic detail is never required for a playable city. Each
 * asset gets one initial attempt and at most one recovery attempt per world.
 * Failure is sticky until an explicit recovery signal; requests in flight
 * are never duplicated by a render, orbit, reconnect, or quality change. */
export type CityPropLoadPhase="idle"|"loading"|"failed"|"retry-ready"|"ready"|"exhausted";
type Entry={phase:CityPropLoadPhase;attempts:number};
export function createCityPropLoadLifecycle<K extends string>(kinds:readonly K[]){
 const entries=new Map<K,Entry>(kinds.map(k=>[k,{phase:"idle",attempts:0}]));
 return {
  start(kind:K,eligible:boolean){
   const e=entries.get(kind);
   if(!eligible||!e||(e.phase!=="idle"&&e.phase!=="retry-ready")||e.attempts>=2)return false;
   e.attempts++;e.phase="loading";return true;
  },
  ready(kind:K){const e=entries.get(kind);if(e?.phase==="loading")e.phase="ready"},
  fail(kind:K){const e=entries.get(kind);if(e?.phase==="loading")e.phase=e.attempts<2?"failed":"exhausted"},
  allowRecovery(eligible:boolean){
   if(!eligible)return false;
   let changed=false;
   for(const e of entries.values())if(e.phase==="failed"&&e.attempts<2){e.phase="retry-ready";changed=true}
   return changed;
  },
  snapshot(){return Object.fromEntries([...entries].map(([k,e])=>[k,{...e}])) as Record<K,Entry>}
 };
}
